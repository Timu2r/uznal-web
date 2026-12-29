// Наборы улиц для игры без интернета: круговые снимки Mapillary (CC BY-SA 4.0), имя автора сохраняем рядом
import fs from 'fs'; import sharp from '/tmp/sharp/node_modules/sharp/lib/index.js';
const T = process.env.MLY, M = process.env.MAIN, OUT = '/tmp/panos', PART = 75, PARTS = 4;
fs.mkdirSync(OUT, { recursive: true });
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), rnd = (a) => a[Math.floor(Math.random() * a.length)], mix = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((x) => x[1]);
const J = async (u, o = {}) => { for (let k = 0; k < 3; k++) { try { const r = await fetch(u, { signal: AbortSignal.timeout(25000), ...o }); if (r.ok) return await r.json(); if (r.status === 400 || r.status === 404) return null; } catch {} await zz(1500); } return null; };
const F = 'id,thumb_original_url,computed_compass_angle,compass_angle,computed_geometry,geometry,width,height,creator,is_pano,quality_score,captured_at';
const G = 'https://graph.mapillary.com/';
const GEO = JSON.parse(fs.readFileSync('packs/geo.json')), SI = JSON.parse(fs.readFileSync(M + '/geo/sights.json')), CC = JSON.parse(fs.readFileSync(M + '/geo/codes.json'));
const good = (x) => x && x.is_pano && x.thumb_original_url && x.width >= 4000 && Math.abs(x.width / x.height - 2) < 0.05 && (x.computed_geometry || x.geometry) && (x.quality_score == null || x.quality_score > 0.35);
const near = async (lat, lng, d = 0.012) => { const j = await J(`${G}images?access_token=${encodeURIComponent(T)}&is_pano=true&fields=${F}&limit=40&bbox=${[lng - d, lat - d, lng + d, lat + d].map((x) => x.toFixed(6))}`); const l = (j?.data || []).filter(good).sort((a, b) => (b.quality_score || 0.5) - (a.quality_score || 0.5)); return l.length ? rnd(l.slice(0, Math.max(3, Math.ceil(l.length / 3)))) : null; };
const brg = (a, b, c, d) => { const r = Math.PI / 180, y = Math.sin((d - b) * r) * Math.cos(c * r), x = Math.cos(a * r) * Math.sin(c * r) - Math.sin(a * r) * Math.cos(c * r) * Math.cos((d - b) * r); return Math.round((Math.atan2(y, x) / r + 360) % 360); };
const have = new Set(), done = [];
async function add(x, m) {
  if (!x || have.has(x.id)) return false; have.add(x.id);
  try {
    const b = Buffer.from(await (await fetch(x.thumb_original_url, { signal: AbortSignal.timeout(60000) })).arrayBuffer());
    const st = await sharp(b).resize(64, 32).greyscale().stats(); if (st.channels[0].mean < 45 || st.channels[0].stdev < 18) return false; // ночь и туман не берём
    const f = await sharp(b).resize(4096, 2048, { fit: 'fill' }).webp({ quality: 68, effort: 5 }).toBuffer();
    if (f.length > 1500000) return false;
    const c = (x.computed_geometry || x.geometry).coordinates; fs.writeFileSync(`${OUT}/${x.id}.webp`, f);
    done.push({ id: String(x.id), ...m, a: +c[1].toFixed(6), b: +c[0].toFixed(6), k: Math.round(x.computed_compass_angle ?? x.compass_angle ?? 0), by: x.creator?.username || '', y: x.captured_at ? new Date(x.captured_at).getFullYear() : 0, sz: f.length });
    return true;
  } catch { return false; }
}
const pool = async (list, n, fn) => { await Promise.all(Array.from({ length: n }, async () => { while (list.length) await fn(list.shift()); })); };
// 1) известные места
await pool(mix(SI), 4, async (s) => { for (const [id, a, b] of mix(s.p)) { const x = await J(`${G}${id}?access_token=${encodeURIComponent(T)}&fields=${F}`); if (good(x) && await add(x, { n: s.n, c: s.c, s: 1, l: 0, d: brg(a, b, s.a, s.b) })) return; } });
const nS = done.length; console.log('места', nS);
// 2) города: крупные для лёгкого и среднего
const cities = Object.entries(GEO).flatMap(([c, l]) => l.map((x) => [c, x])), RU = cities.filter((x) => x[0] === 'Россия'), cand = mix([...cities, ...RU, ...RU, ...RU, ...RU]);
const need = PART * PARTS, town = Math.round(need * 0.25), city = need - town - Math.min(nS, 90);
let nc = 0; await pool(cand, 5, async ([c, x]) => { if (nc >= city) return; for (let k = 0; k < 4; k++) { const r = x[3] * 0.7 * Math.sqrt(Math.random()), a = Math.random() * 6.283; const p = await near(x[1] + r / 111 * Math.cos(a), x[2] + r / 111 / Math.cos(x[1] * Math.PI / 180) * Math.sin(a)); if (p && await add(p, { n: x[0], c, l: x[4] >= 3 ? 1 : 0 })) { nc++; return; } } });
console.log('города', nc);
// 3) небольшие города и посёлки для сложного
let nt = 0; const cs = Object.keys(GEO), tl = Array.from({ length: 1400 }, () => rnd(Math.random() < 0.14 ? ['Россия'] : cs));
await pool(tl, 6, async (c) => { if (nt >= town) return; const f = `${M}/geo/${CC[c]}.txt`; if (!CC[c] || !fs.existsSync(f)) return; const l = fs.readFileSync(f, 'utf8').split('\n').map((x) => x.split(';').map(Number)).filter((x) => x.length === 3 && x[2] < 40); if (!l.length) return; const t = rnd(l), p = await near(t[0], t[1]); if (p && await add(p, { n: '', c, l: 2 })) nt++; });
console.log('посёлки', nt, 'всего', done.length);
// адреса для подсказок: один запрос в секунду, как просит OpenStreetMap
for (const p of done) { const d = await J(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${p.a}&lon=${p.b}&accept-language=ru&zoom=18`, { headers: { 'User-Agent': 'uznal-game-packs/1.0 (t.me/uznal_game)' } }); const A = d?.address || {}; p.ad = { country: A.country || p.c, city: A.city || A.town || A.village || A.municipality || p.n || '', street: A.road || '', state: A.state || '', district: A.suburb || A.city_district || '' }; if (!p.n) p.n = p.ad.city; await zz(1100); }
// раскладываем поровну: в каждой части есть и известные места, и города, и посёлки
const parts = Array.from({ length: PARTS }, () => []); const by = [0, 1, 2].map((k) => mix(done.filter((p) => (p.s ? 0 : p.l === 2 ? 2 : 1) === k)));
let z = 0; for (const l of by) for (const p of l) { parts[z % PARTS].push(p); z++; }
fs.mkdirSync('/tmp/zip', { recursive: true });
parts.forEach((l, i) => { const d = `/tmp/z${i + 1}/panos`; fs.mkdirSync(d, { recursive: true }); for (const p of l) { fs.copyFileSync(`${OUT}/${p.id}.webp`, `${d}/${p.id}.webp`); delete p.sz; } fs.writeFileSync(`${d}/p${i + 1}.json`, JSON.stringify(l)); });
fs.writeFileSync('/tmp/panos.json', JSON.stringify(parts.map((l) => l.length)));
const C = {}; for (const p of done) C[p.c] = (C[p.c] || 0) + 1; console.log(JSON.stringify(C));
