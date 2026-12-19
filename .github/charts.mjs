// Музыка для «Узнал?»: чарты Apple Music (Россия, жанры, мир), топ-альбомы и исполнители из чарта.
// Пишет charts.json: tracks (словарь треков) и списки id. Запускается каждый день из GitHub Actions.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const CC = 'ru';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const get = async (u) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u); if (r.ok) return await r.json(); } catch {} await sleep(2500); } return null; };
const feed = async (cc, kind, n) => ((await get(`https://rss.applemarketingtools.com/api/v2/${cc}/music/most-played/${n}/${kind}.json`))?.feed?.results || []).map((x) => String(x.id));
// жанровые чарты из старой ленты iTunes (там есть жанры)
const genre = async (g, n = 50) => ((await get(`https://itunes.apple.com/${CC}/rss/topsongs/limit=${n}/genre=${g}/json`))?.feed?.entry || []).map((e) => String(e.id?.attributes?.['im:id'] || '')).filter(Boolean);
const T = new Map();
const ok = (t) => t.kind === 'song' && t.previewUrl && t.trackName && (t.trackTimeMillis || 0) > 60000;
const clean = (s) => (s || '').replace(/\s*[\(\[](feat|ft|prod|explicit)[^\)\]]*[\)\]]/gi, '').trim();
const add = (t) => { if (!ok(t)) return null; const id = String(t.trackId); if (!T.has(id)) T.set(id, { id: t.trackId, title: clean(t.trackCensoredName || t.trackName), preview: t.previewUrl, a: t.artistName, aid: t.artistId, cv: (t.artworkUrl100 || '').replace(/\/\d+x\d+bb\./, '/600x600bb.'), alb: t.collectionId, rel: (t.releaseDate || '').slice(0, 10) }); return id; };
const lookup = async (ids, extra = '', cc = CC) => {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const j = await get(`https://itunes.apple.com/lookup?id=${ids.slice(i, i + 50).join(',')}&country=${cc}${extra}`);
    out.push(...(j?.results || []));
    await sleep(1300);
  }
  return out;
};
const listOf = async (ids, cc = CC) => { const r = await lookup(ids, '', cc); const byId = new Map(r.map((t) => [String(t.trackId), t])); return ids.map((id) => byId.get(id)).filter(Boolean).map(add).filter(Boolean); };

const lists = {};
lists.chart = await listOf(await feed(CC, 'songs', 100));
if (lists.chart.length < 30) throw new Error('мало треков в чарте: ' + lists.chart.length);
// топ-альбомы: целиком, это новые релизы
const albIds = await feed(CC, 'albums', 50);
const albRaw = await lookup(albIds, '&entity=song&limit=200');
const albums = [];
for (const aid of albIds) {
  const meta = albRaw.find((x) => String(x.collectionId) === aid && x.wrapperType === 'collection');
  const tr = albRaw.filter((x) => String(x.collectionId) === aid).map(add).filter(Boolean);
  if (meta && tr.length >= 5) albums.push({ id: Number(aid), name: clean(meta.collectionName).replace(/\s*-\s*(Single|EP)$/i, ''), a: meta.artistName, cv: (meta.artworkUrl100 || '').replace(/\/\d+x\d+bb\./, '/600x600bb.'), rel: (meta.releaseDate || '').slice(0, 10), t: tr });
}
const inChart = new Set(lists.chart);
lists.fresh = albums.flatMap((a) => a.t).filter((id) => !inChart.has(id));
// жанры
const G = [['hiphop', 18], ['pop', 14], ['dance', 17], ['rock', 21], ['alt', 20], ['rnb', 15]];
for (const [k, g] of G) { const ids = await genre(g); if (ids.length >= 15) { const l = await listOf(ids); if (l.length >= 15) lists[k] = l; } }
// мировой топ
const world = await listOf(await feed('us', 'songs', 100), 'us');
if (world.length >= 30) lists.world = world;
// исполнители: сначала все, кто есть в чартах (Россия, жанры, мир), потом большой список известных артистов
const score = new Map();
const bump = (id, v) => { const t = T.get(id); if (t && t.aid) score.set(t.aid, (score.get(t.aid) || 0) + v); };
lists.chart.forEach((id, i) => bump(id, 300 - i));
albums.forEach((a, i) => bump(a.t[0], 150 - i));
for (const k of Object.keys(lists)) if (k !== 'chart' && k !== 'fresh') lists[k].forEach((id, i) => bump(id, 60 - i / 2));
const fromCharts = [...score.entries()].sort((x, y) => y[1] - x[1]).map((x) => x[0]).slice(0, 90);
const MUST = [
  'Miyagi & Andy Panda', 'MACAN', 'Zivert', 'Баста', 'Скриптонит', 'INSTASAMKA', 'Xcho', 'JONY', 'HammAli & Navai', 'Егор Крид', 'Клава Кока', 'ANNA ASTI',
  'Artik & Asti', 'Мари Краймбрери', 'NILETTO', 'Dabro', 'Kizaru', 'Big Baby Tape', 'Oxxxymiron', 'MORGENSHTERN', 'SHAMAN', 'Мот', 'Элджей', 'FEDUK',
  'Rauf & Faik', 'Тимати', 'Polina Gagarina', 'Дима Билан', 'Ани Лорак', 'Валерий Меладзе', 'Леонид Агутин', 'Сергей Лазарев', 'Монеточка', 'Земфира',
  'Кино', 'Король и Шут', 'Би-2', 'Звери', 'Сплин', 'Пикник', 'Ленинград', 'Руки Вверх!', 'Boulevard Depo', 'Pharaoh', 'Платина', 'Mayot', 'OG Buda',
  'Мэйби Бэйби', 'Ваня Дмитриенко', 'Tanir & Tyomcha', 'Andro', "Ramil'", 'The Limba', 'Кравц', 'Ицык Цыпер', 'Тима Белорусских', 'Ёлка', 'Нервы', 'Макс Корж',
  'The Weeknd', 'Taylor Swift', 'Drake', 'Billie Eilish', 'Ed Sheeran', 'Dua Lipa', 'Eminem', 'Imagine Dragons', 'Coldplay', 'Rihanna', 'Bruno Mars',
  'Ariana Grande', 'Post Malone', 'Travis Scott', 'Lady Gaga', 'Michael Jackson', 'Queen', 'Linkin Park', 'Arctic Monkeys', 'Sabrina Carpenter',
  'Doja Cat', 'SZA', 'Bad Bunny', 'Kendrick Lamar', 'Harry Styles', 'Olivia Rodrigo', 'Adele', 'Shakira', 'Rammstein', 'Daft Punk', 'Lana Del Rey',
  'Justin Bieber', 'Beyoncé', 'Maroon 5', 'Metallica', 'Nirvana', 'The Beatles', 'Twenty One Pilots', 'Kanye West', 'Måneskin', 'Tones and I'
];
const ids = [...fromCharts];
for (const name of MUST) {
  const r = (await get(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=musicArtist&limit=3&country=${CC}`))?.results || [];
  await sleep(1300);
  const low = name.toLowerCase();
  const hit = r.find((x) => (x.artistName || '').toLowerCase() === low) || r[0];
  if (hit && !ids.includes(hit.artistId)) ids.push(hit.artistId);
}
const artists = [];
for (const aid of ids) {
  const r = (await get(`https://itunes.apple.com/lookup?id=${aid}&entity=song&limit=40&country=${CC}`))?.results || [];
  await sleep(1300);
  const name = r.find((x) => x.wrapperType === 'artist')?.artistName;
  const tr = r.filter((x) => x.artistId === aid).map(add).filter(Boolean).slice(0, 25);
  // не артисты, а фоновые звуки, колыбельные и сборники
  if (/шум|для детей|колыбел|сказк|white noise|lullab|sleep|relax|academy|звуки природы/i.test(name || '')) continue;
  if (tr.length >= 8) { const first = T.get(lists.chart.find((id) => T.get(id).aid === aid) || tr[0]); artists.push({ id: aid, name: name || first.a, cv: first.cv, t: tr }); }
}
const data = { updated: new Date().toISOString(), source: 'Apple Music', tracks: Object.fromEntries(T), lists, albums, artists };
const prev = existsSync('charts.json') ? readFileSync('charts.json', 'utf8') : '';
const next = JSON.stringify(data);
const strip = (s) => s.replace(/"updated":"[^"]*",/, '');
if (strip(prev) === strip(next)) { console.log('без изменений'); process.exit(0); }
writeFileSync('charts.json', next);
console.log('треков', T.size, 'списки', Object.entries(lists).map(([k, v]) => k + ':' + v.length).join(' '), 'альбомы', albums.length, 'артисты', artists.map((a) => a.name).join(', '));
