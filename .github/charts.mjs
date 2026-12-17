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
// исполнители: по местам в чарте и альбомах
const score = new Map();
lists.chart.forEach((id, i) => { const t = T.get(id); score.set(t.aid, (score.get(t.aid) || 0) + (100 - i)); });
albums.forEach((a, i) => { const t = T.get(a.t[0]); score.set(t.aid, (score.get(t.aid) || 0) + (50 - i)); });
const top = [...score.entries()].sort((x, y) => y[1] - x[1]).slice(0, 24).map((x) => x[0]);
const artists = [];
for (const aid of top) {
  const r = (await get(`https://itunes.apple.com/lookup?id=${aid}&entity=song&limit=60&country=${CC}`))?.results || [];
  await sleep(1300);
  const name = r.find((x) => x.wrapperType === 'artist')?.artistName || T.get([...T.values()].find((t) => t.aid === aid)?.id + '')?.a;
  const tr = r.filter((x) => x.artistId === aid).map(add).filter(Boolean);
  if (tr.length >= 8) { const first = T.get(lists.chart.find((id) => T.get(id).aid === aid) || tr[0]); artists.push({ id: aid, name: name || first.a, cv: first.cv, t: tr }); }
}
const data = { updated: new Date().toISOString(), source: 'Apple Music', tracks: Object.fromEntries(T), lists, albums, artists };
const prev = existsSync('charts.json') ? readFileSync('charts.json', 'utf8') : '';
const next = JSON.stringify(data);
const strip = (s) => s.replace(/"updated":"[^"]*",/, '');
if (strip(prev) === strip(next)) { console.log('без изменений'); process.exit(0); }
writeFileSync('charts.json', next);
console.log('треков', T.size, 'списки', Object.entries(lists).map(([k, v]) => k + ':' + v.length).join(' '), 'альбомы', albums.length, 'артисты', artists.map((a) => a.name).join(', '));
