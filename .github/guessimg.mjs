// Картинки «Угадай по признакам» лежат рядом с игрой (папка gi), чтобы грузились на любом телефоне и в любой сети.
// Берём с вики на Fandom, ужимаем в webp 200 px. Уже скачанное второй раз не качаем.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const sharp = createRequire('/tmp/sharp/')('sharp');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = async (u) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(u, { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } }); if (r.ok && /image/.test(r.headers.get('content-type') || '')) return Buffer.from(await r.arrayBuffer()); } catch (e) {} await sleep(800 * (i + 1)); } return null; };
const id = (u) => createHash('sha1').update(u).digest('hex').slice(0, 12);
const src = (u) => !/fandom\.com|wikia\.nocookie/.test(u) ? u : /#ru$/.test(u) ? u.slice(0, -3) + '/revision/latest/scale-to-width-down/512?path-prefix=ru' : /nocookie\.net\/freefire\//.test(u) ? u + '/revision/latest' : /Special:FilePath/.test(u) ? u + '?width=256' : u + '/revision/latest/scale-to-width-down/256';
const j = JSON.parse(readFileSync('guess.json', 'utf8'));
mkdirSync('gi', { recursive: true });
// однотонный фон снимка убираем заливкой от краёв: цвет берём из углов, мягкий край на границе
async function cut(b) {
  const { data: d, info: { width: W, height: H } } = await sharp(b).resize({ width: 512, withoutEnlargement: true }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  if (d[3] < 200) return b;
  const N = W * H, bg = new Uint8Array(N), q = [], at = (p) => [d[p * 4], d[p * 4 + 1], d[p * 4 + 2]], df = (p, r) => { const c = at(p); return Math.max(Math.abs(c[0] - r[0]), Math.abs(c[1] - r[1]), Math.abs(c[2] - r[2])); };
  const push = (p, r) => { if (!bg[p] && df(p, r) < 14) { bg[p] = 1; q.push(p); } };
  const cr = [0, W - 1, N - W, N - 1].map(at), near = (p) => cr.reduce((m, r) => (df(p, r) < df(p, m) ? r : m), cr[0]);
  for (let x = 0; x < W; x++) for (const p of [x, N - W + x]) if (df(p, near(p)) < 40) { bg[p] = 1; q.push(p); }
  for (let y = 0; y < H; y++) for (const p of [y * W, y * W + W - 1]) if (!bg[p] && df(p, near(p)) < 40) { bg[p] = 1; q.push(p); }
  while (q.length) { const p = q.pop(), x = p % W, r = at(p); if (df(p, near(p)) > 60) continue; if (x) push(p - 1, r); if (x < W - 1) push(p + 1, r); if (p >= W) push(p - W, r); if (p < N - W) push(p + W, r); }
  // дырки внутри (скоба, приклад) того же цвета, что фон
  const seen = new Uint8Array(N); for (let s = 0; s < N; s++) { if (bg[s] || seen[s] || df(s, near(s)) > 22) continue; const l = [s]; seen[s] = 1; for (let i = 0; i < l.length; i++) { const p = l[i], x = p % W; for (const n of [x ? p - 1 : -1, x < W - 1 ? p + 1 : -1, p - W, p + W]) if (n >= 0 && n < N && !seen[n] && !bg[n] && df(n, near(n)) <= 22) { seen[n] = 1; l.push(n); } } if (l.length > 20) for (const p of l) bg[p] = 1; }
  for (let p = 0; p < N; p++) { if (bg[p]) { d[p * 4 + 3] = 0; continue; } const x = p % W; let k = 0; for (const n of [x ? p - 1 : p, x < W - 1 ? p + 1 : p, p >= W ? p - W : p, p < N - W ? p + W : p]) k += bg[n]; if (k) d[p * 4 + 3] = k > 1 ? 90 : 170; }
  return sharp(d, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer();
}
// у картинок Standoff 2 полупрозрачная серая подложка с тенью: оставляем только само оружие
async function bare(b) {
  const { data: d, info: { width: W, height: H } } = await sharp(b).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let p = 3; p < d.length; p += 4) d[p] = Math.max(0, Math.min(255, (d[p] - 185) * 3.7));
  return sharp(d, { raw: { width: W, height: H, channels: 4 } }).trim({ threshold: 1 }).png().toBuffer();
}
let bad = 0, all = 0;
for (const k of Object.keys(j)) {
  const set = j[k]; if (!set || !Array.isArray(set.items)) continue;
  const q = set.items.filter((x) => /^https/.test(x.img || ''));
  await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { const x = q.shift(); all++; const f = 'gi/' + (k === 'f1' ? 'f1w-' : '') + id((k === 'gta5' ? 'cut2' : k === 'freefire' ? 'trim' : '') + x.img) + '.webp';
    if (!existsSync(f)) { const b = await load(src(x.img)); if (!b) { bad++; console.log('нет', x.n, x.img); continue; } try { await (k === 'f1' ? sharp(b).resize({ width: 200, height: 250, fit: 'cover', position: sharp.strategy.attention }) : sharp(k === 'gta5' ? await cut(b) : k === 'standoff2' ? await bare(b) : k === 'freefire' ? await sharp(b).trim({ threshold: 8 }).png().toBuffer() : b).resize({ width: 200, height: 200, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, withoutEnlargement: true })).webp({ quality: 82 }).toFile(f); } catch (e) { bad++; console.log('нет', x.n, e.message); continue; } }
    x.img = f; } }));
}
console.log('картинок', all, 'не скачалось', bad);
writeFileSync('guess.json', JSON.stringify(j));
