// Картинки «Угадай по признакам» лежат рядом с игрой (папка gi), чтобы грузились на любом телефоне и в любой сети.
// Берём с вики на Fandom, ужимаем в webp 200 px. Уже скачанное второй раз не качаем.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const sharp = createRequire('/tmp/sharp/')('sharp');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const load = async (u) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(u, { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } }); if (r.ok && /image/.test(r.headers.get('content-type') || '')) return Buffer.from(await r.arrayBuffer()); } catch (e) {} await sleep(800 * (i + 1)); } return null; };
const id = (u) => createHash('sha1').update(u).digest('hex').slice(0, 12);
const src = (u) => !/fandom\.com|wikia\.nocookie/.test(u) ? u : /Special:FilePath/.test(u) ? u + '?width=256' : u + '/revision/latest/scale-to-width-down/256';
const j = JSON.parse(readFileSync('guess.json', 'utf8'));
mkdirSync('gi', { recursive: true });
let bad = 0, all = 0;
for (const k of Object.keys(j)) {
  const set = j[k]; if (!set || !Array.isArray(set.items)) continue;
  const q = set.items.filter((x) => /^https/.test(x.img || ''));
  await Promise.all(Array.from({ length: 6 }, async () => { while (q.length) { const x = q.shift(); all++; const f = 'gi/' + id(x.img) + '.webp';
    if (!existsSync(f)) { const b = await load(src(x.img)); if (!b) { bad++; console.log('нет', x.n, x.img); continue; } try { await sharp(b).resize({ width: 200, height: 200, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 }, withoutEnlargement: true }).webp({ quality: 80 }).toFile(f); } catch (e) { bad++; console.log('нет', x.n, e.message); continue; } }
    x.img = f; } }));
}
console.log('картинок', all, 'не скачалось', bad);
writeFileSync('guess.json', JSON.stringify(j));
