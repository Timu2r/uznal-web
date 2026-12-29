// Музыка для «Узнал?»: чарты Apple Music (Россия, жанры, мир), топ-альбомы и исполнители из чарта.
// Пишет charts.json: tracks (словарь треков) и списки id. Запускается каждый день из GitHub Actions.
import { writeFileSync, mkdirSync, rmSync } from 'node:fs';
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
// подборки: лучшие песни известных исполнителей. Лежат отдельными файлами, игра качает их только по нажатию
const nm = (s) => (s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^a-zа-я0-9]/g, '');
const pack = (t) => ({ id: t.trackId, title: clean(t.trackCensoredName || t.trackName), preview: t.previewUrl, a: t.artistName, aid: t.artistId, cv: (t.artworkUrl100 || '').replace(/\/\d+x\d+bb\./, '/600x600bb.') });
const songs = new Map();
const songsOf = async (name, cc = CC) => {
  if (!songs.has(name)) {
    const r = (await get(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=song&attribute=artistTerm&limit=60&country=${cc}`))?.results || [];
    await sleep(1300);
    const seen = new Set(), n = nm(name);
    songs.set(name, r.filter((t) => ok(t) && nm(t.artistName).includes(n)).map(pack).filter((t) => { const k = nm(t.title.replace(/[([].*/, '')); if (!k || seen.has(k) || /remix|karaoke|караоке|live|instrumental|sped up|slowed/i.test(t.title)) return false; seen.add(k); return true; }));
  }
  return songs.get(name);
};
const GROUPS = [
  ['rurap', 'Русский рэп', 12, ['MORGENSHTERN', 'MACAN', 'Miyagi & Andy Panda', 'Скриптонит', 'Баста', 'Oxxxymiron', 'Big Baby Tape', 'kizaru', 'OG Buda', 'MAYOT', 'Платина', 'PHARAOH', 'Boulevard Depo', 'Toxi$', 'Элджей', 'FEDUK', 'Noize MC', 'Каста', 'Guf', 'Тимати', 'Хаски', 'Markul', 'Макс Корж', 'Кравц', 'Soda Luv']],
  ['ru00', 'Русские 2000-е', 10, ['Звери', 'Руки Вверх', 'ВИА Гра', 'Дима Билан', 'Фабрика', 'Серебро', 'Юлия Савичева', 'Максим', 'Город 312', 'Винтаж', 'Ранетки', 'Уматурман', 'Жуки', 'Глюкоза', 'Блестящие', 'Дискотека Авария', 'Корни', 'Сергей Лазарев', 'Банд’Эрос', 't.A.T.u.', 'Валерий Меладзе', 'Полина Гагарина', 'БиС']],
  ['ru90', 'Дискотека 90-х', 10, ['Руки Вверх', 'Иванушки International', 'Технология', 'Мираж', 'Ласковый май', 'Кар-Мэн', 'На-На', 'Татьяна Буланова', 'Наташа Королёва', 'Hi-Fi', 'Демо', 'Вирус', 'Ace of Base', 'Dr. Alban', 'Haddaway', 'Corona', '2 Unlimited', 'Snap!', 'Scooter', 'Eiffel 65', 'Vengaboys', 'Aqua', 'La Bouche']],
  ['rurock', 'Русский рок', 12, ['Кино', 'Король и Шут', 'ДДТ', 'Би-2', 'Сплин', 'Земфира', 'Мумий Тролль', 'Наутилус Помпилиус', 'Агата Кристи', 'Пикник', 'Чайф', 'Алиса', 'Ария', 'Аквариум', 'Ленинград', 'Нервы', 'Lumen', 'Порнофильмы', 'Сектор Газа', 'Танцы Минус', 'Ночные Снайперы', 'Чиж & Co']],
  ['ru10', 'Русские 2010-е', 10, ['Ёлка', 'Егор Крид', 'МОТ', 'Время и Стекло', 'IOWA', 'Quest Pistols', 'Нюша', 'Тима Белорусских', 'Rauf & Faik', 'HammAli & Navai', 'ARTIK & ASTI', 'Bahh Tee', 'Грибы', 'Монеточка', 'Клава Кока', 'Интонация', 'L\'One', 'Джиган', 'Пицца', 'Monatik', 'Потап и Настя', 'Zivert', 'NILETTO']],
  ['cauc', 'Кавказ и Восток', 12, ['HammAli & Navai', 'JONY', 'Andro', 'Xcho', 'Miyagi', 'MATRANG', 'ELMAN', 'Ramil\'', 'Gafur', 'Тимур Муцураев', 'Мурат Тхагалегов', 'Shami', 'Идрис & Леос', 'NAVAI', 'Rauf & Faik', 'Мохито', 'Jah Khalib', 'Zomb', 'Эльбрус Джанмирзоев']],
  ['uzb', 'Узбекские хиты', 14, ['Shahzoda', 'Yulduz Usmonova', 'Ozodbek Nazarbekov', 'Ulugbek Rahmatullayev', 'Lola Yuldasheva', 'Rayhon', 'Munisa Rizayeva', 'Jaloliddin Ahmadaliyev', 'Xamdam Sobirov', 'Sevinch Mo\'minova', 'Benom', 'Ummon', 'Bojalar', 'Konsta', 'Alisher Fayz', 'Shohruhxon', 'Doxxim', 'Sardor Tairov', 'Yamin']],
  ['kaz', 'Казахские хиты', 14, ['Ninety One', 'Dimash Qudaibergen', 'Скриптонит', 'Jah Khalib', 'Раим', 'Truwer', 'Кайрат Нуртас', 'ALPHA', 'Dequine', 'Ирина Кайратовна', 'Ayau', 'Sadraddin', 'The Limba', 'Moldanazar', 'Адам', 'Hiro', 'Qarakesek', 'Шал']],
  ['ussr', 'Советские песни', 10, ['Алла Пугачёва', 'Муслим Магомаев', 'Иосиф Кобзон', 'Валерий Леонтьев', 'София Ротару', 'Анна Герман', 'Лев Лещенко', 'Эдита Пьеха', 'Юрий Антонов', 'Песняры', 'Земляне', 'Весёлые ребята', 'Михаил Боярский', 'Владимир Высоцкий', 'Самоцветы', 'Людмила Гурченко', 'Машина времени']],
  ['w80', 'Мировые 80-е', 10, ['Michael Jackson', 'Madonna', 'Queen', 'a-ha', 'Modern Talking', 'Depeche Mode', 'ABBA', 'Eurythmics', 'Wham!', 'Bon Jovi', 'Europe', 'Pet Shop Boys', 'Cyndi Lauper', 'Toto', 'The Police', 'Alphaville', 'Sandra', 'C.C. Catch', 'Bad Boys Blue', 'Duran Duran']],
  ['w00', 'Мировые 2000-е', 10, ['Rihanna', 'Britney Spears', 'Beyoncé', '50 Cent', 'Eminem', 'Black Eyed Peas', 'Akon', 'Nelly Furtado', 'Justin Timberlake', 'Shakira', 'P!nk', 'Avril Lavigne', 'Lady Gaga', 'Coldplay', 'Usher', 'Timbaland', 'Gorillaz', 'Katy Perry', 'Christina Aguilera', 'Evanescence']],
  ['w10', 'Мировые 2010-е', 10, ['Bruno Mars', 'Ed Sheeran', 'Adele', 'Imagine Dragons', 'Maroon 5', 'Sia', 'The Weeknd', 'Ariana Grande', 'Justin Bieber', 'Drake', 'Taylor Swift', 'OneRepublic', 'Twenty One Pilots', 'The Chainsmokers', 'Major Lazer', 'David Guetta', 'Calvin Harris', 'Hozier', 'Lorde', 'Lana Del Rey']],
  ['usrap', 'Мировой рэп', 10, ['Eminem', 'Drake', 'Kanye West', 'Travis Scott', 'Kendrick Lamar', '50 Cent', 'Snoop Dogg', 'Dr. Dre', '2Pac', 'The Notorious B.I.G.', 'JAY-Z', 'Lil Wayne', 'Future', '21 Savage', 'A$AP Rocky', 'Post Malone', 'Playboi Carti', 'Lil Uzi Vert', 'Juice WRLD', 'XXXTENTACION', 'Tyler, The Creator', 'Cardi B', 'Nicki Minaj']],
  ['rock', 'Рок-легенды', 10, ['Queen', 'The Beatles', 'Nirvana', 'Metallica', 'Linkin Park', 'AC/DC', 'Guns N\' Roses', 'Rammstein', 'Red Hot Chili Peppers', 'System Of A Down', 'Led Zeppelin', 'Pink Floyd', 'The Rolling Stones', 'Scorpions', 'Green Day', 'Muse', 'Radiohead', 'Aerosmith', 'Arctic Monkeys', 'Slipknot', 'Korn']],
  ['edm', 'Клубная', 10, ['Avicii', 'David Guetta', 'Calvin Harris', 'Tiësto', 'Swedish House Mafia', 'Daft Punk', 'Martin Garrix', 'The Prodigy', 'Skrillex', 'Marshmello', 'Alan Walker', 'Kygo', 'Robin Schulz', 'Zedd', 'deadmau5', 'Fatboy Slim', 'Basshunter', 'Imanbek', 'Gesaffelstein', 'Fred again..']],
  ['kpop', 'K-pop', 14, ['BTS', 'BLACKPINK', 'Stray Kids', 'TWICE', 'NewJeans', 'LE SSERAFIM', 'aespa', 'IVE', 'TOMORROW X TOGETHER', 'SEVENTEEN', 'EXO', 'Red Velvet', '(G)I-DLE', 'ITZY', 'PSY', 'ENHYPEN', 'JENNIE', 'ROSÉ', 'LISA']],
  ['phonk', 'Фонк', 14, ['KORDHELL', 'DVRST', 'INTERWORLD', 'Ghostface Playa', 'Hensonn', 'MoonDeity', 'Kaito Shoma', 'PlayaPhonk', 'Pharmacist', 'VØJ', 'Eternxlkz', 'S3BZS', 'LXNGVX', 'KUTE', 'ONIMXRU', 'Dxrk ダーク', 'Freddie Dredd', 'Slowboy']]
];
const files = [];
// Новый год: только в сезон
const mon = new Date().getUTCMonth(), dayN = new Date().getUTCDate();
if (mon === 11 || (mon === 0 && dayN < 16)) {
  const hol = (await lookup(await genre(8, 100))).filter(ok).map(pack);
  const NY = ['Дискотека Авария Новый год', 'Последний час декабря Иванушки', 'Верка Сердючка Новогодняя', 'Валерий Меладзе Салют Вера', 'Новый год к нам мчится', 'Снежинка Чародеи', 'Три белых коня', 'Пять минут Гурченко', 'Белый снег серый лед', 'Снегопад Нани Брегвадзе', 'Кабы не было зимы', 'Last Christmas Wham', 'All I Want for Christmas Is You Mariah Carey', 'Jingle Bell Rock Bobby Helms', 'Happy New Year ABBA', 'Feliz Navidad Jose Feliciano', 'Let It Snow Dean Martin', 'Rockin Around the Christmas Tree Brenda Lee', 'Santa Tell Me Ariana Grande', 'Snowman Sia', 'Driving Home for Christmas Chris Rea', 'Underneath the Tree Kelly Clarkson', 'Holly Jolly Christmas Burl Ives', 'Carol of the Bells', 'Расскажи Снегурочка', 'Замела метель', 'Песня про пять минут', 'Holidays Are Coming'];
  for (const q of NY) { const r = (await get(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=3&country=${CC}`))?.results || []; await sleep(1300); const t = r.find(ok); if (t) hol.push(pack(t)); }
  const seen = new Set(), t = hol.filter((x) => { const k = nm(x.title.replace(/[([].*/, '')); if (seen.has(k) || /karaoke|instrumental|шум|relax|sleep/i.test(x.title + x.a)) return false; seen.add(k); return true; });
  if (t.length >= 20) files.push({ k: 'ny', name: 'Новогодние', t });
}
for (const [k, name, per, names] of GROUPS) {
  const t = [], seen = new Set();
  for (const a of names) for (const x of (await songsOf(a)).slice(0, per)) if (!seen.has(x.id)) { seen.add(x.id); t.push(x); }
  console.log('подборка', name, t.length, 'пусто:', names.filter((a) => !songs.get(a).length).join(', '));
  if (t.length >= 30) files.push({ k, name, t });
}
// клипы для режима «Трек по клипу»: отрывки по 30 секунд
const clips = [], cs = new Set();
for (const name of [...new Set([...artists.slice(0, 40).map((a) => a.name), ...GROUPS.flatMap((g) => g[3].slice(0, 14)), ...MUST])]) {
  const r = (await get(`https://itunes.apple.com/search?term=${encodeURIComponent(name)}&entity=musicVideo&attribute=artistTerm&limit=12&country=${CC}`))?.results || [];
  await sleep(1300);
  let n = 0;
  for (const t of r) {
    const ti = clean(t.trackName).replace(/\s*[([](official|music|video|клип|lyric)[^)\]]*[)\]]/gi, ''), k = nm(name + ti);
    if (!t.previewUrl || !nm(t.artistName).includes(nm(name)) || cs.has(k) || /live|lyric|karaoke|teaser|behind|making|трейлер|интервью/i.test(t.trackName)) continue;
    cs.add(k); clips.push({ a: t.artistName, t: ti, u: t.previewUrl }); if (++n >= 5) break;
  }
}
console.log('клипы', clips.length);
if (files.length) {
  rmSync('music', { recursive: true, force: true }); mkdirSync('music');
  if (clips.length > 40) writeFileSync('music/clips.json', JSON.stringify(clips));
  for (const f of files) writeFileSync(`music/${f.k}.json`, JSON.stringify({ name: f.name, t: f.t }));
}
const more = files.map((f) => ({ k: f.k, name: f.name, n: f.t.length, cv: f.t[0].cv }));
const data = { updated: new Date().toISOString(), source: 'Apple Music', tracks: Object.fromEntries(T), lists, albums, artists, more };
writeFileSync('charts.json', JSON.stringify(data));
console.log('треков', T.size, 'списки', Object.entries(lists).map(([k, v]) => k + ':' + v.length).join(' '), 'альбомы', albums.length, 'артисты', artists.map((a) => a.name).join(', '));
