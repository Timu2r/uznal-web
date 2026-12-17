// Чарт для «Угадай музыку»: топ Apple Music России + треки из топ-альбомов (там новые релизы).
// Пишет charts.json в корень сайта в формате, похожем на Deezer, чтобы игра брала его как обычный плейлист.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
const CC = 'ru';
const get = async (u) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u); if (r.ok) return await r.json(); } catch {} await new Promise((r) => setTimeout(r, 2000)); } throw new Error('fetch ' + u); };
const feed = (kind, n) => get(`https://rss.applemarketingtools.com/api/v2/${CC}/music/most-played/${n}/${kind}.json`).then((j) => j.feed?.results || []);
const lookup = async (ids, extra = '') => {
  const out = [];
  for (let i = 0; i < ids.length; i += 50) {
    const j = await get(`https://itunes.apple.com/lookup?id=${ids.slice(i, i + 50).join(',')}&country=${CC}${extra}`);
    out.push(...(j.results || []));
    await new Promise((r) => setTimeout(r, 1200));
  }
  return out;
};
const big = (u) => (u || '').replace(/\/\d+x\d+bb\./, '/600x600bb.');
const clean = (s) => (s || '').replace(/\s*[\(\[](feat|ft|prod|explicit)[^\)\]]*[\)\]]/gi, '').trim();
const toT = (t) => ({ id: t.trackId, title: t.trackName, title_short: clean(t.trackCensoredName || t.trackName), preview: t.previewUrl, duration: Math.round((t.trackTimeMillis || 0) / 1000), artist: { id: t.artistId, name: t.artistName }, album: { cover_small: (t.artworkUrl100 || '').replace('100x100', '120x120'), cover_big: big(t.artworkUrl100) }, rel: (t.releaseDate || '').slice(0, 10) });
const ok = (t) => t.kind === 'song' && t.previewUrl && t.trackName && (t.trackTimeMillis || 0) > 60000;

const songs = await feed('songs', 100);
const chart = (await lookup(songs.map((s) => s.id))).filter(ok);
const order = new Map(songs.map((s, i) => [String(s.id), i]));
chart.sort((a, b) => (order.get(String(a.trackId)) ?? 999) - (order.get(String(b.trackId)) ?? 999));
const albums = await feed('albums', 50);
const albumTracks = (await lookup(albums.map((a) => a.id), '&entity=song&limit=200')).filter(ok);
const inChart = new Set(chart.map((t) => t.trackId));
const fresh = albumTracks.filter((t) => !inChart.has(t.trackId));
const data = { updated: new Date().toISOString(), source: 'Apple Music ' + CC.toUpperCase(), chart: chart.map(toT), fresh: fresh.map(toT) };
if (data.chart.length < 30) throw new Error('слишком мало треков: ' + data.chart.length);
const prev = existsSync('charts.json') ? readFileSync('charts.json', 'utf8') : '';
const next = JSON.stringify(data);
const strip = (s) => s.replace(/"updated":"[^"]*",/, '');
if (strip(prev) === strip(next)) { console.log('без изменений'); process.exit(0); }
writeFileSync('charts.json', next);
console.log('чарт', data.chart.length, 'свежие', data.fresh.length, 'первые:', data.chart.slice(0, 5).map((t) => t.artist.name + ' - ' + t.title).join(' | '));
