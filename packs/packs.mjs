// Остальные наборы: снимки «Угадай место» по играм, трассы Ф-1 и списки ссылок (мемы, кадры игр), которые телефон качает сам
import fs from 'fs'; import { execSync } from 'child_process';
const M = process.env.MAIN, TAG = process.env.TAG, U = `https://github.com/Timu2r/uznal-web/releases/download/${TAG}/`;
const sh = (c, cwd) => execSync(c, { cwd, stdio: 'pipe', maxBuffer: 1e9 }), out = [], Z = '/tmp/zip'; fs.mkdirSync(Z, { recursive: true });
const zip = (id, dir) => { sh(`rm -f ${Z}/${id}.zip && zip -q -0 -r ${Z}/${id}.zip .`, dir); return fs.statSync(`${Z}/${id}.zip`).size; };
const G = JSON.parse(fs.readFileSync(M + '/gplaces.json')), NAME = { pubg: 'PUBG Mobile', genshin: 'Genshin Impact', fortnite: 'Fortnite', cs2: 'CS2', valorant: 'Valorant', gta5: 'GTA V', standoff2: 'Standoff 2' };
for (const g of Object.keys(NAME)) {
  const f = new Set(), d = `/tmp/g-${g}`; let n = 0;
  G.maps.forEach((m, i) => { if (m.g !== g) return; f.add(m.img); if (m.t) f.add(m.t); G.places.filter((p) => p[0] === i).forEach((p) => { n++; p[4].forEach((u) => f.add(u)); }); });
  for (const x of f) if (!/^https/.test(x) && fs.existsSync(`${M}/${x}`)) { fs.mkdirSync(`${d}/${x}`.replace(/\/[^/]*$/, ''), { recursive: true }); sh(`cp -r "${M}/${x}" "${d}/${x}"`); }
  out.push({ id: 'gp-' + g, g: 'places', name: NAME[g], n, size: zip('gp-' + g, d), url: `${U}gp-${g}.zip` });
}
{ const d = '/tmp/g-f1/f1'; fs.mkdirSync(d, { recursive: true }); sh(`cp ${M}/f1/* ${d}/`); out.push({ id: 'f1', g: 'places', name: 'Трассы Формулы-1', n: JSON.parse(fs.readFileSync(M + '/f1tracks.json')).length, size: zip('f1', '/tmp/g-f1'), url: `${U}f1.zip` }); }
if (fs.existsSync('/tmp/panos.json')) JSON.parse(fs.readFileSync('/tmp/panos.json')).forEach((n, i) => out.push({ id: 'panos-' + (i + 1), g: 'panos', name: 'Улицы мира, часть ' + (i + 1), n, size: zip('panos-' + (i + 1), `/tmp/z${i + 1}`), url: `${U}panos-${i + 1}.zip` }));
else { const old = JSON.parse(fs.readFileSync(process.env.OLD || '/dev/null', 'utf8') || '{"packs":[]}'); out.push(...old.packs.filter((p) => p.g === 'panos')); }
// списки ссылок: размер узнаём у серверов, битые ссылки выкидываем
const len = async (u) => { for (let k = 0; k < 2; k++) try { const r = await fetch(u, { method: 'HEAD', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/130 Mobile' } }); if (r.ok) { let n = Number(r.headers.get('content-length') || 0); if (!n) n = (await (await fetch(u, { signal: AbortSignal.timeout(20000) })).arrayBuffer()).byteLength; return n; } if (r.status === 404) return 0; } catch {} return 0; };
const lst = async (id, g, name, L, extra = {}) => { const q = L.slice(), ok = []; let size = 0, bad = 0; await Promise.all(Array.from({ length: 12 }, async () => { while (q.length) { const x = q.shift(), n = await len(x.d || x.u); if (n) { ok.push(x); size += n; } else bad++; } })); fs.writeFileSync(`${Z}/${id}.json`, JSON.stringify(ok)); console.log(id, ok.length, 'битых', bad, size); out.push({ id, g, name, n: ok.length, size, list: `${U}${id}.json`, ...extra }); };
const me = fs.readFileSync(M + '/memes.txt', 'utf8').split('\n').filter((l) => l && l[0] !== '#').map((l) => l.trim().split('|'));
const im = (u) => u[0] === '@' ? 'https://i.imgflip.com/' + u.slice(1) : u[0] === '~' ? 'https://memepedia.world/wp-content/uploads/' + encodeURI(u.slice(1)) : u[0] === '^' ? 'https://image.zeh.media/i/' + u.slice(1) + '/860.jpg' : u;
await lst('memes', 'memes', 'Мемы: картинки и звуки', [...me.filter((p) => p[0] === 'i').map((p) => ({ u: im(p[3] || '') })), ...me.filter((p) => p[0] === 's').map((p) => ({ u: 'https://www.myinstants.com/media/sounds/' + p[3] }))].filter((x) => /^https/.test(x.u)));
await lst('memes-v', 'memes', 'Видео-мемы', me.filter((p) => p[0] === 'v' && p[3][0] === '!').map((p) => ({ u: 'https://i.imgflip.com/' + p[3].slice(1) + '.mp4' })));
const B = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/', gj = JSON.parse(fs.readFileSync(M + '/games.json'));
await lst('shots', 'games', 'Кадры из игр', gj.filter((x) => (x.s || []).length > 3).flatMap((x) => x.s.slice(0, 4).map((k) => ({ u: B + x.id + '/' + k, d: B + x.id + '/' + k.replace('.1920x1080', '.600x338') }))));
fs.writeFileSync(`${Z}/packs.json`, JSON.stringify({ v: 1, packs: out }));
console.log(JSON.stringify(out.map((p) => [p.id, p.n, (p.size / 1e6).toFixed(1)])));
