// Дополнительные снимки трасс Формулы-1 с Викисклада по списку f1-add.json: ["трасса", "файл"]. Кладём в f1/ и дописываем f1tracks.json
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
const sharp = createRequire('/tmp/sharp/')('sharp'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } };
const get = async (u, j) => { for (let i = 0; i < 6; i++) { try { const r = await fetch(u, UA); if (r.ok) return j ? await r.json() : Buffer.from(await r.arrayBuffer()); } catch {} await sleep(3000 * (i + 1)); } return null; };
const T = JSON.parse(readFileSync('f1tracks.json', 'utf8')); let n = 0;
for (const [tr, t] of JSON.parse(readFileSync('.github/f1-add.json', 'utf8'))) {
  const k = T.find((x) => x.n === tr), f = 'f1/' + createHash('sha1').update('File:' + t).digest('hex').slice(0, 12) + '.webp';
  if (!k || k.ph.some((p) => p[0] === f)) continue;
  const j = await get('https://commons.wikimedia.org/w/api.php?format=json&action=query&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=1280&titles=' + encodeURIComponent('File:' + t), 1), i = Object.values(j?.query?.pages || {})[0]?.imageinfo?.[0];
  if (!i || !/CC|public|PD/i.test(i.extmetadata?.LicenseShortName?.value || '')) { console.log('нет', t); continue; }
  if (!existsSync(f)) { const b = await get(i.thumburl); if (!b) { console.log('не скачался', t); continue; } await sharp(b).resize({ width: 1280, withoutEnlargement: true }).webp({ quality: 74 }).toFile(f); await sleep(500); }
  k.ph.push([f, (i.extmetadata.Artist?.value || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim().slice(0, 60) + ', ' + i.extmetadata.LicenseShortName.value]); n++;
}
writeFileSync('f1tracks.json', JSON.stringify(T)); console.log('добавлено', n, 'всего', T.reduce((a, x) => a + x.ph.length, 0));
