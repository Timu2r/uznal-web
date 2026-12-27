// Снимки и карты «Угадай место» лежат рядом с игрой (папка gp), чтобы грузились на любом телефоне и в любой сети.
// Берём оригиналы с вики на Fandom, ужимаем в webp. Уже скачанное второй раз не качаем. Откуда что взято: gp/sources.json.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const sharp = createRequire('/tmp/sharp/')('sharp');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = async (u) => { for (let i = 0; i < 5; i++) { try { const r = await fetch(u, { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } }); if (r.ok && /image/.test(r.headers.get('content-type') || '')) return Buffer.from(await r.arrayBuffer()); if (r.status === 404) return null; } catch {} await sleep(2500 * (i + 1)); } return null; };
// картинки русской вики: адрес с пометкой #ru
const at = (u, q) => { const [b, l] = u.split('#'), x = b + '/revision/latest' + q; return l ? x + (q.includes('?') ? '&' : '?') + 'path-prefix=' + l : x; };
const id = (u) => createHash('sha1').update(u).digest('hex').slice(0, 12);
const j = JSON.parse(readFileSync('gplaces.json', 'utf8'));
const src = existsSync('gp/sources.json') ? JSON.parse(readFileSync('gp/sources.json', 'utf8')) : {};
mkdirSync('gp', { recursive: true });
const seen = new Map(), used = new Set(['sources.json', 'ys-no.json']);
// карты
for (const m of j.maps) {
  if (!/^https/.test(m.img)) { used.add(m.img.slice(3)); if (m.t) used.add(m.t.slice(3)); continue; }
  const u = m.img, f = 'm-' + id(u) + '.webp', dir = 't-' + id(u), big = m.g === 'genshin';
  if (!existsSync('gp/' + f) || (big && !existsSync('gp/' + dir))) {
    const b = await load(at(u, '?format=original'));
    if (!b) throw new Error('карта не скачалась: ' + m.n);
    const s = () => sharp(b, { limitInputPixels: false });
    const meta = await s().metadata();
    console.log('карта', m.n, meta.width + 'x' + meta.height);
    if (meta.width < (m.g === 'standoff2' ? 500 : ['cs2', 'valorant'].includes(m.g) ? 900 : 1500)) throw new Error('вместо карты заглушка: ' + m.n);
    await s().resize(m.g === 'standoff2' ? { width: 1024, kernel: 'lanczos3' } : { width: 2048, withoutEnlargement: true }).webp({ quality: 80 }).toFile('gp/' + f);
    if (big) {
      // крупный план плитками: уровень 1 в полном размере, 2 и 3 вдвое и вчетверо мельче
      if (meta.width !== m.w || meta.height !== m.h) throw new Error('размер карты не сошёлся');
      mkdirSync('gp/' + dir, { recursive: true });
      for (const z of [1, 2, 3]) {
        const k = 2 ** (z - 1), W = Math.ceil(m.w / k), H = Math.ceil(m.h / k);
        const { data, info } = await s().removeAlpha().resize({ width: W, height: H, fit: 'fill' }).raw().toBuffer({ resolveWithObject: true });
        for (let y = 0; y * 512 < H; y++) for (let x = 0; x * 512 < W; x++) await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 }, limitInputPixels: false }).extract({ left: x * 512, top: y * 512, width: Math.min(512, W - x * 512), height: Math.min(512, H - y * 512) }).webp({ quality: 78 }).toFile(`gp/${dir}/${z}-${x}-${y}.webp`);
      }
    }
  }
  src[f] = u; used.add(f); m.img = 'gp/' + f;
  if (big) { used.add(dir); m.t = 'gp/' + dir; }
}
// снимки
const urls = [...new Set(j.places.flatMap((p) => p[4]))].filter((u) => /^https/.test(u));
let bad = 0, n = 0;
const one = async (u) => {
  const f = id(u) + '.webp';
  if (!existsSync('gp/' + f)) {
    const b = await load(at(u, '/scale-to-width-down/1600'));
    if (!b) { bad++; console.log('нет', u); return; }
    try {
      const meta = await sharp(b).metadata();
      if (meta.width < 700) throw new Error('мелкий ' + meta.width);
      await sharp(b).resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile('gp/' + f);
    } catch (e) { bad++; console.log('нет', u, e.message); return; }
  }
  src[f] = u; seen.set(u, 'gp/' + f); if (++n % 100 === 0) console.log('снимков', n);
};
const q = urls.slice();
await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) await one(q.shift()); }));
if (bad > urls.length * 0.1) throw new Error('не скачалось слишком много: ' + bad);
// место без снимка в игру не попадает
j.places = j.places.map((p) => [p[0], p[1], p[2], p[3], p[4].map((u) => (/^https/.test(u) ? seen.get(u) : u)).filter(Boolean), ...p.slice(5)]).filter((p) => p[4].length);
for (const p of j.places) for (const u of p[4]) used.add(u.slice(3));
for (const f of readdirSync('gp')) if (!used.has(f)) { rmSync('gp/' + f, { recursive: true }); delete src[f]; }
writeFileSync('gp/sources.json', JSON.stringify(src, null, 1));
writeFileSync('gplaces.json', JSON.stringify(j));
console.log('готово: снимков', n, 'не вышло', bad, 'мест', j.places.length);
