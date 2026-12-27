// Игры для «Узнал?»: кадры и ролики из Steam (games.json), саундтреки (gsnd.json), места на картах PUBG, Fortnite и Genshin (gplaces.json).
// Снимки мест и координаты: вики на Fandom (CC BY-SA). Запускается раз в неделю и вручную.
import { writeFileSync, existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } };
const get = async (u, n = 4) => { for (let i = 0; i < n; i++) { try { const r = await fetch(u, UA); if (r.ok) return await r.json(); if (r.status === 429 || r.status === 403) await sleep(20000); } catch {} await sleep(2500); } return null; };
const only = process.argv[2] || 'all', want = (k) => only === 'all' || only === k;
// ---------- Steam
const IDS = '730,570,271590,578080,252490,1172470,1245620,292030,1174180,489830,377160,105600,413150,620,220,550,440,4000,945360,252950,739630,1966720,1086940,990080,814380,374320,367520,504230,268910,1145360,892970,264710,242760,1326470,412020,1643320,4500,668580,1030840,1222140,391540,2358720,1623730,230410,238960,1085660,227300,2050650,2124490,2215430,1593500,1817070,1888930,782330,1716740,275850,322170,291550,322330,108600,648800,1426210,1332010,238320,319510,1721470,3164500,3241660,2669320,2651280,438100,251570,359550,1203220,2357570,1665460,1943950,1771300,1030830,8930,289070,394360,281990,1158310,255710,1091500,1517290,1938090,236390,444090,1599340,2073850,2767030,1144200,581320,466560,362890,70,400,440900,221100,346110,1063730,526870,427520,294100,457140,548430,632360,588650,646570,960090,1794680,2379780,1057090,261570,387290,3527290,2246340,582010,601150,1364780,1778820,389730,637650,39210,2420110,883710,952060,418370,1196590,203160,391220,750920,750,1313140,1462040,2183900,55230,206420,240760,1328670,1238810,1238840,2807960,2208920,812140,582160,311210,1547000,12210,12120,12110,12100,20920,200260,208650,209000,601430,1237970,1782210,1868140,1172380,1774580'.split(',');
const pic = async (u) => { try { return (await fetch(u, { method: 'HEAD', ...UA })).ok; } catch { return false; } };
// общая реклама подписки (EA Play) и ролики про скидки не подходят; ролики с геймплеем идут первыми
const movies = (l) => l.filter((m) => m.hls_h264 && !/ea play|game ?pass|xbox|\bsale\b|subscri|soundtrack|accolade|dev(eloper)? (diary|update)|livestream/i.test(m.name || '')).sort((a, b) => /gameplay|геймпле/i.test(b.name || '') - /gameplay|геймпле/i.test(a.name || '')).slice(0, 3).map((m) => m.hls_h264.split('?')[0]);
if (want('steam')) {
  const out = [];
  for (const id of IDS) {
    const j = await get(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=us&l=english`), d = j?.[id]?.data;
    await sleep(1600);
    if (!d || (d.screenshots || []).length < 4) { console.log('нет', id); continue; }
    const cut = (u) => u.split('?')[0].replace(/^.*\/apps\/\d+\//, '');
    const lib = `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`;
    out.push({ id: Number(id), n: d.name.replace(/[™®©]/g, '').trim(), s: d.screenshots.slice(0, 16).map((x) => cut(x.path_full)), v: movies(d.movies || []), c: (await pic(lib)) ? lib : (d.header_image || '').split('?')[0] });
  }
  if (out.length > 60) writeFileSync('games.json', JSON.stringify(out));
  console.log('игр', out.length, 'кадров', out.reduce((a, x) => a + x.s.length, 0), 'роликов', out.reduce((a, x) => a + x.v.length, 0));
}
// ---------- саундтреки: [steam id или 0, название, запрос, исполнитель должен содержать, трек должен содержать]
const SND = [
  [271590, 'GTA V', 'Welcome to Los Santos Oh No Alchemist', 'oh no', 'los santos'], [292030, 'Ведьмак 3', 'Witcher 3 Geralt of Rivia Przybylowicz', 'przyby', ''], [292030, 'Ведьмак 3', 'Witcher 3 Silver for Monsters', 'przyby|percival', ''], [1091500, 'Cyberpunk 2077', 'The Rebel Path P.T. Adamczyk', 'adamczyk', 'rebel'], [620, 'Portal 2', 'Want You Gone Aperture Science', 'aperture', 'want you'], [400, 'Portal', 'Still Alive Aperture Science', 'aperture', 'still alive'],
  [413150, 'Stardew Valley', 'Stardew Valley Overture ConcernedApe', 'concernedape', 'overture'], [1172470, 'Apex Legends', 'Apex Legends Main Theme Stephen Barton', 'barton', 'main'], [489830, 'Skyrim', 'Skyrim Dragonborn Jeremy Soule', 'soule', 'dragonborn'], [377160, 'Fallout 4', 'Fallout 4 Main Theme Inon Zur', 'zur', 'main'], [220, 'Half-Life 2', 'Triage at Dawn Valve', 'valve', 'triage'], [1174180, 'Red Dead Redemption 2', "Unshaken D'Angelo Red Dead", 'angelo', 'unshaken'],
  [1086940, "Baldur's Gate 3", "Baldur's Gate 3 Down by the River Borislav Slavov", 'slavov', 'river'], [367520, 'Hollow Knight', 'Hollow Knight Christopher Larkin', 'larkin', ''], [504230, 'Celeste', 'Celeste Lena Raine First Steps', 'raine', 'first'], [268910, 'Cuphead', 'Cuphead Floral Fury Kristofer Maddigan', 'maddigan', 'floral'], [1145360, 'Hades', 'Hades Good Riddance Darren Korb', 'korb', ''], [892970, 'Valheim', 'Welcome To Valheim Menu Theme', 'jarlestam', 'welcome'], [264710, 'Subnautica', 'Abandon Ship Simon Chylinski', 'chylinski', 'abandon'], [412020, 'Metro Exodus', 'Metro Exodus Race Against Fate', 'metro', ''],
  [668580, 'Atomic Heart', 'Atomic Heart Mick Gordon Plyusch', 'gordon', ''], [1030840, 'Mafia', 'Main Theme from Mafia Definitive Edition Rich Douglas', 'douglas', ''], [1222140, 'Detroit: Become Human', 'Kara Main Theme Philip Sheppard Detroit', 'sheppard', 'kara'], [391540, 'Undertale', 'Megalovania Toby Fox', 'toby fox', 'megalovania'], [1085660, 'Destiny 2', 'Destiny 2 Journey Skye Lewin Kronos Quartet', 'lewin', 'journey'], [2050650, 'Resident Evil 4', 'Resident Evil 4 Serenity Remake Version Kota Suzuki', 'suzuki', 'serenity'], [2124490, 'Silent Hill 2', 'Theme of Laura Akira Yamaoka', '^akira yamaoka', 'laura'], [2215430, 'Призрак Цусимы', 'The Way of the Ghost Ilan Eshkeri', 'eshkeri', 'ghost'],
  [1593500, 'God of War', 'God of War Bear McCreary', 'mccreary', 'god of war'], [1817070, 'Человек-паук', "Marvel's Spider-Man John Paesano", 'paesano', 'spider'], [1888930, 'The Last of Us', 'The Last of Us Gustavo Santaolalla', 'santaolalla', 'last of us'], [322170, 'Geometry Dash', 'Stereo Madness Forever Bound', 'forever', 'stereo'], [1332010, 'Stray', 'Stray Yann van der Cruyssen Secret Lab', 'cruys', ''], [319510, "Five Nights at Freddy's", "Five Nights at Freddy's The Living Tombstone", 'tombstone', 'five nights'], [2651280, 'Человек-паук 2', "Greater Together John Paesano Spider-Man 2", 'paesano', 'greater'], [359550, 'Rainbow Six Siege', 'Rainbow Six Siege Main Theme Paul Haslinger', 'haslinger', 'main'],
  [1771300, 'Kingdom Come: Deliverance', 'Kingdom Come Deliverance Skalitz 1403 Jan Valta', 'valta', ''], [289070, 'Civilization VI', 'Sogno di Volare Christopher Tin', 'tin', 'sogno'], [281990, 'Stellaris', 'Stellaris Faster Than Light Paradox', 'paradox', 'faster'], [1158310, 'Crusader Kings III', 'Crusader Kings III Main Theme', '', 'main'], [990080, 'Хогвартс. Наследие', 'Hogwarts Legacy Overture to the Unwritten', 'myers|murphy', ''], [33230, "Assassin's Creed II", "Ezio's Family Jesper Kyd", 'kyd', 'ezio'], [582160, "Assassin's Creed: Истоки", "Assassin's Creed Origins Main Theme Sarah Schachner", 'schachner', 'main|origins'], [12120, 'GTA: San Andreas', 'Grand Theft Auto San Andreas Theme Michael Hunter', 'hunter', 'san andreas'], [12210, 'GTA IV', 'Soviet Connection Michael Hunter', 'hunter', 'soviet'], [601150, 'Devil May Cry 5', 'Devil Trigger Casey Edwards', 'edwards', 'devil trigger'], [782330, 'DOOM Eternal', 'The Only Thing They Fear Is You Mick Gordon', 'gordon', 'fear'], [782330, 'DOOM', 'BFG Division Mick Gordon', 'gordon', 'bfg'],
  [1716740, 'Starfield', 'Starfield Suite Inon Zur', 'zur', ''], [275850, "No Man's Sky", "65daysofstatic Supermoon No Man's Sky", '65days', ''], [105600, 'Terraria', 'Terraria Overworld Day Scott Lloyd Shelly', 'shelly|re-logic|resonance', ''], [588650, 'Dead Cells', "Dead Cells Prisoner's Awakening Yoann Laulan", 'laulan', ''], [646570, 'Slay the Spire', 'Slay the Spire Clark Aboud', 'aboud', ''], [1057090, 'Ori and the Will of the Wisps', 'Ori and the Will of the Wisps Gareth Coker', 'coker', ''], [387290, 'Ori and the Blind Forest', 'Ori Blind Forest Gareth Coker Light of Nibel', 'coker', ''], [1328670, 'Mass Effect', 'Mass Effect Suicide Mission Jack Wall', 'wall', 'suicide'], [2379780, 'Balatro', 'Balatro Main Theme LouisF', 'louis', ''], [1245620, 'Elden Ring', 'Elden Ring Tsukasa Saitoh Main Theme', 'saitoh|fromsoftware|kitamura', ''],
  [0, 'Minecraft', 'Sweden C418 Minecraft', 'c418', 'sweden'], [0, 'Minecraft', 'Subwoofer Lullaby C418', 'c418', 'subwoofer'], [0, 'Minecraft', 'Pigstep Lena Raine', 'raine', 'pigstep'], [0, 'Genshin Impact', 'Genshin Impact Main Theme Yu-Peng Chen HOYO-MiX', 'yu-peng|hoyo', ''], [0, 'Genshin Impact', 'Rapid as Wildfires Yu-Peng Chen', 'yu-peng|hoyo', 'wildfire'], [0, 'Honkai: Star Rail', 'Honkai Star Rail HOYO-MiX Interstellar Journey', 'hoyo', ''], [3590, 'Plants vs. Zombies', 'Plants vs Zombies Laura Shigihara Grasswalk', 'shigihara', ''], [0, 'Angry Birds', 'Angry Birds Theme Ari Pulkkinen', 'pulkkinen|rovio|balanced breakfast', 'angry'], [0, 'League of Legends', 'Warriors Imagine Dragons', 'imagine', 'warriors'], [0, 'League of Legends', 'Legends Never Die Against the Current League', 'league|against', 'legends never'],
  [0, 'World of Tanks', 'World of Tanks Andrey Kulik', 'kulik|wargaming|world of tanks', ''], [0, 'Герои Меча и Магии III', 'Heroes of Might and Magic III Paul Romero', 'romero|king', ''], [0, 'Diablo', 'Diablo Tristram Matt Uelmen', 'uelmen', 'tristram'], [976730, 'Halo', "Halo Theme Mjolnir Mix Martin O'Donnell", 'donnell', 'halo'], [1659420, 'Uncharted', "Nate's Theme Greg Edmonson", 'edmonson', 'nate'], [0, 'Tetris', 'Korobeiniki Tetris Theme', '', 'tetris|korobeiniki'], [235460, 'Metal Gear Rising', 'It Has to Be This Way Jamie Christopherson', 'christopherson', 'has to be'], [235460, 'Metal Gear Rising', 'The Only Thing I Know for Real Tyson Yen', '', 'only thing i know'], [219150, 'Hotline Miami', 'Hydrogen M.O.O.N. Hotline Miami', 'm.o.o.n|moon', 'hydrogen'], [460950, 'Katana ZERO', 'Katana ZERO Bill Kiley Sneaky Driver', 'kiley', ''],
  [0, 'Overwatch', 'Overwatch Theme Blizzard Victory', 'blizzard|derek', ''], [0, 'Friday Night Funkin', 'Friday Night Funkin Kawai Sprite Pico', 'kawai', ''], [1671210, 'Deltarune', 'BIG SHOT Toby Fox', 'toby', 'big shot'], [1671210, 'Deltarune', 'Rude Buster Toby Fox', 'toby', 'rude'], [0, 'Need for Speed: Most Wanted', 'Styles of Beyond Nine Thou', 'styles', 'nine thou'], [0, 'Need for Speed: Underground', 'Get Low Lil Jon', 'lil jon', 'get low'], [0, 'Need for Speed: Underground 2', 'Riders on the Storm Snoop Dogg Fredwreck', 'doors|snoop', 'riders'], [1326470, 'Sons Of The Forest', 'Sons of the Forest Gabe Castro', 'castro', ''], [0, 'Mortal Kombat', 'Techno Syndrome Mortal Kombat The Immortals', 'immortals', 'techno'], [0, 'Super Mario', 'Super Mario Bros Theme Koji Kondo', 'kondo|nintendo', ''], [0, 'Sonic', 'Live and Learn Crush 40 Sonic', 'crush', 'live'], [0, 'S.T.A.L.K.E.R.', 'Fighting Unknown FireLake Stalker Dirge for the Planet', 'firelake', ''], [524220, 'NieR: Automata', 'Weight of the World NieR Automata', 'okabe|monaca|emi|j', 'weight'], [1850570, 'Death Stranding', "Don't Be So Serious Low Roar", 'low roar', 'serious'], [753640, 'Outer Wilds', 'Outer Wilds Andrew Prahlow', 'prahlow', ''], [1687950, 'Persona 5', 'Last Surprise Persona 5 Lyn', 'atlus|lyn|meguro', 'last surprise'], [1462040, 'Final Fantasy VII', "One-Winged Angel Nobuo Uematsu", 'uematsu', 'one-winged'], [218620, 'Payday 2', 'Razormind Simon Viklund', 'viklund', 'razormind'], [622650, 'Bendy and the Ink Machine', 'Build Our Machine DAGames', 'dagames', 'build our'], [0, 'Poppy Playtime', 'Poppy Playtime Its Playtime Zachary Preciado', 'preciado|mob', '']
];
if (want('snd')) {
  const steam = existsSync('games.json') ? new Map(JSON.parse(readFileSync('games.json', 'utf8')).map((g) => [g.id, g])) : new Map(), out = [];
  for (const [id, name, q, who, what] of SND) {
    const r = (await get(`https://itunes.apple.com/search?entity=song&limit=15&country=us&term=${encodeURIComponent(q)}`))?.results || [];
    await sleep(1400);
    const t = r.find((x) => x.previewUrl && new RegExp(who || '.', 'i').test(x.artistName) && new RegExp(what || '.', 'i').test(x.trackName) && !/cover|karaoke|tribute|remix|piano version/i.test(x.trackName + x.collectionName));
    if (!t) { console.log('нет трека', name, '|', q, '|', r.slice(0, 2).map((x) => x.artistName + ' - ' + x.trackName).join('; ')); continue; }
    out.push({ n: name, t: t.trackName, a: t.artistName, u: t.previewUrl, c: steam.get(id)?.c || (id && (await pic(`https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg`)) ? `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${id}/library_600x900.jpg` : t.artworkUrl100.replace('100x100bb', '600x600bb')) });
  }
  if (out.length > 20) writeFileSync('gsnd.json', JSON.stringify(out));
  console.log('саундтреков', out.length, 'игр', new Set(out.map((x) => x.n)).size);
}
// ---------- места на картах
const api = (w, q) => get(`https://${w}.fandom.com/api.php?format=json&${q}`);
const getmap = async (w, n) => { const j = await api(w, 'action=getmap&name=' + encodeURIComponent(n)); let c = j?.content; if (typeof c === 'string') c = JSON.parse(c); return c || null; };
const clean = (u) => (u || '').replace(/\/revision.*/, '');
const chunk = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
if (want('places')) {
  const maps = [], places = [];
  const PW = 'https://static.wikia.nocookie.net/battlegrounds_gamepedia_en/images/';
  const P = {
    'Эрангель': ['4/48/Erangel_2000x2000.png', 8, `Георгополь|215|300|4/48/Erangel_Georgopol.png,2/2f/Erangel_Georgopol_2.png,7/71/Erangel_Georgopol_3.png;Ясная Поляна|665|290|9/91/Erangel_Yasnaya_Polyana.png;Гатка|265|485|e/e1/Erangel_Gatka.png;Жарки|140|155|8/82/Erangel-Zharki.png;Северный|468|150|4/4f/Erangel_Severny.png;Рожок|495|350|c/c7/Erangel_Rozhok.png,9/99/Erangel_Rozhok_2.png;Приморск|195|745|4/4f/Erangel_Primorsk.png;Починки|445|495|a/a3/Erangel_Pochinki.png;Новорепное|745|740|1/16/Erangel_Novorepnoye.png;Липовка|865|400|e/e9/Erangel_Lipovka.png;Сталбер|705|155|f/fc/Erangel_Stalber.png;Камешки|810|120|3/31/Erangel_Kameshki.png;Госпиталь|185|385|0/06/Erangel-Landmark-Hospital.png;Карьер|215|655|1/1d/Erangel-Landmark-Quarry.png;Болото|175|525|1/1d/Erangel-Landmark-Swamp.png;Паромный причал|345|695|6/6e/Erangel_Ferry_Pier.png;Школа|520|405|f/ff/Erangel_Landmark_School.png;Военная база Сосновка|560|790|3/3e/Erangel_Military_Base.png,4/41/Erangel_Remastered_Sosnovka_Military_Base.png;Мыльта|745|585|9/9d/Erangel_Mylta.png;Электростанция Мыльта|890|530|e/e0/Erangel_Remastered_Mylta_Nuclear_power_plant.png;Особняк|760|385|d/dc/Erangel_Remastered_Mansion.png`],
    'Мирамар': ['6/68/Miramar_2000x2000.png', 8, `Лос-Игос|155|945|8/86/Miramar_Los_Higos.png;Эль-Асаар|790|315|6/6b/Miramar_El_Azahar.png;Эль-Посо|210|355|1/10/Miramar_El_Pozo.png,9/98/Miramar_El_Pozo_2.png,d/d9/Miramar_El_Pozo_3.png;Импала|780|575|7/7c/Miramar_Impala.png;Ла-Кобрерия|310|160|9/9c/Miramar_La_Cobreria.png;Монте-Нуэво|240|490|c/cf/Miramar_Monte_Nuevo.png;Сан-Мартин|465|360|7/7a/Miramar_San_Martin.png,1/10/Miramar_San_Martin_2.png;Водоочистка|530|230|5/51/Miramar_San_Martin_Landmark_Water_treatment.png;Тьерра-Бронка|810|160|a/a7/Miramar_Tierra_Bronca.png;Торре-Аумада|325|250|9/98/Miramar_Torre_Ahumada.png;Валье-дель-Мар|170|735|2/28/Miramar_Valle_del_Mar.png;Пекадо|455|530|5/51/Miramar-Pecado.png,4/4e/Miramar-Pecado-casino.png,f/f7/Miramar-Pecado-motel.png;Крус-дель-Валье|675|170|1/11/Miramar_Cruz_del_Valle.png`],
    'Санок': ['a/a2/Sanhok_Minimap.jpg', 4, `Лагерь (Bootcamp)|480|480|0/06/Sanhok_Landmark_Bootcamp.jpg;Бхан|720|490|a/a0/Sanhok_Landmark_Bhan.jpg;Пещера|650|750|6/6d/Sanhok_Landmark_Cave.jpg;Доки|810|850|b/be/Sanhok_Landmark_Docks.jpg;Лакави|860|550|4/41/Sanhok_Landmark_Lakawi.jpg;Монгнай|775|190|3/34/Sanhok_Landmark_Mongnai.jpg;На Кхам|280|810|9/9f/Sanhok_Landmark_Na_Kham.jpg;Карьер|665|620|3/3c/Sanhok_Landmark_Quarry.jpg;Курорт Парадайз|615|335|3/33/Sanhok_Landmark_Resort.jpg;Тамбанг|195|710|b/b2/Sanhok_Landmark_Tambang.jpg;Руины|300|630|b/bf/Sanhok_Ruins_Reworked.jpg`]
  };
  for (const [n, [img, km, l]] of Object.entries(P)) { const m = maps.push({ g: 'pubg', n, img: PW + img, w: 1000, h: 1000, km, s: 1 }) - 1; for (const x of l.split(';')) { const [name, a, b, u] = x.split('|'); places.push([m, name, a / 1000, b / 1000, u.split(',').map((y) => PW + y)]); } }
  // PUBG: у мест Эрангеля, Мирамара и Санока больше снимков. Страницу места на вики узнаём по снимку, который уже есть, и берём с неё остальные широкие кадры
  for (const [pre, mi] of [['Erangel/', 0], ['Miramar/', 1], ['Sanhok/', 2]]) {
    const pages = ((await api('pubg', 'action=query&list=allpages&aplimit=500&apprefix=' + encodeURIComponent(pre)))?.query?.allpages || []).map((p) => p.title);
    const fl = new Map();
    for (const c of chunk(pages, 40)) { const j = await api('pubg', 'action=query&prop=images&imlimit=500&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) fl.set(p.title, (p.images || []).map((i) => i.title)); await sleep(400); }
    const own = (u) => 'File:' + decodeURIComponent(u.split('/').pop()).replace(/_/g, ' ');
    const want = new Map();
    for (const pl of places.filter((x) => x[0] === mi)) { const mine = new Set(pl[4].map(own)); for (const l of fl.values()) if (l.some((t) => mine.has(t))) for (const t of l) if (!mine.has(t) && !/icon|logo|minimap|emblem|badge|map|\.gif$|\.svg$/i.test(t)) { if (!want.has(pl)) want.set(pl, new Set()); want.get(pl).add(t); } }
    const info = new Map();
    for (const c of chunk([...new Set([...want.values()].flatMap((x) => [...x]))], 40)) { const j = await api('pubg', 'action=query&prop=imageinfo&iiprop=url|size&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) { const i = p.imageinfo?.[0]; if (i && i.width >= 900 && i.width > i.height * 1.2) info.set(p.title, clean(i.url)); } await sleep(400); }
    let k2 = 0; for (const [pl, l] of want) { const u = [...l].map((t) => info.get(t)).filter(Boolean); for (const x of u) if (pl[4].length < 6 && !pl[4].includes(x)) { pl[4].push(x); k2++; } }
    console.log('PUBG снимков добавлено', pre, k2);
  }
  // PUBG: остальные карты берём с интерактивных карт вики (города и ориентиры), снимки со страниц этих мест
  for (const [title, n, km] of [['Vikendi', 'Викенди', 6], ['Karakin', 'Каракин', 2], ['Taego', 'Тэго', 8], ['Deston', 'Дестон', 8], ['Paramo', 'Парамо', 3], ['Haven', 'Хейвен', 1]]) {
    const f = await getmap('pubg', title); if (!f) { console.log('нет карты PUBG', title); continue; }
    const [[x0, y0], [x1, y1]] = f.mapBounds, cats = new Set(f.categories.filter((c) => /cit|town|landmark|location|place|village/i.test(c.name)).map((c) => c.id));
    const L = f.markers.filter((k) => cats.has(k.categoryId) && k.popup?.link?.url); if (L.length < 5) { console.log('мало мест PUBG', title, L.length); continue; }
    const files = new Map(), info = new Map();
    for (const c of chunk(L.map((k) => k.popup.link.url), 40)) { const j = await api('pubg', 'action=query&redirects=1&prop=images&imlimit=500&titles=' + encodeURIComponent(c.join('|'))); const back = new Map((j?.query?.redirects || []).map((r) => [r.to, r.from])); for (const p of Object.values(j?.query?.pages || {})) { const l = (p.images || []).map((i) => i.title).filter((t) => !/icon|logo|minimap|emblem|badge|\.gif$|\.svg$/i.test(t)); files.set(p.title, l); if (back.has(p.title)) files.set(back.get(p.title), l); } await sleep(400); }
    for (const c of chunk([...new Set([...files.values()].flat())], 40)) { const j = await api('pubg', 'action=query&prop=imageinfo&iiprop=url|size&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) { const i = p.imageinfo?.[0]; if (i && i.width >= 900 && i.width > i.height * 1.2) info.set(p.title, clean(i.url)); } await sleep(400); }
    const ii = await api('pubg', 'action=query&prop=imageinfo&iiprop=url&titles=' + encodeURIComponent('File:' + f.mapImage)), url = Object.values(ii?.query?.pages || {})[0]?.imageinfo?.[0]?.url;
    if (!url) { console.log('нет картинки карты PUBG', title); continue; }
    const m = maps.push({ g: 'pubg', n, img: clean(url), w: 2048, h: 2048, km, s: 1 }) - 1; let k2 = 0;
    for (const k of L) { const u = (files.get(k.popup.link.url) || []).map((t) => info.get(t)).filter(Boolean).slice(0, 3); if (!u.length) continue; k2++; places.push([m, k.popup.title, (k.position[0] - x0) / (x1 - x0), 1 - (k.position[1] - y0) / (y1 - y0), u]); }
    if (!k2) maps.pop();
    console.log('PUBG', n, k2);
  }
  // Genshin: весь Тейват
  const t = await getmap('genshin-impact', 'Teyvat');
  if (t) {
    const [[x0, y0], [x1, y1]] = t.mapBounds, ii = await api('genshin-impact', 'action=query&prop=imageinfo&iiprop=url&titles=' + encodeURIComponent('File:' + t.mapImage));
    const m = maps.push({ g: 'genshin', n: 'Тейват', img: clean(Object.values(ii.query.pages)[0].imageinfo[0].url), w: x1 - x0, h: y1 - y0, km: 0, s: 0.4 }) - 1;
    const L = t.markers.filter((k) => (k.categoryId === '3' || k.categoryId === '2') && k.popup?.image?.url && (k.popup.image.width || 1920) >= 900), ru = new Map();
    // русское название стоит в шаблоне «Other Languages» на странице места
    const key = (k) => { let x = k.popup.link?.url || k.popup.title; try { x = decodeURIComponent(x); } catch {} return x.replace(/_/g, ' ').replace(/#.*$/, '').trim(); };
    for (const c of chunk([...new Set(L.map(key))], 25)) {
      const j = await api('genshin-impact', 'action=query&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(c.join('|')));
      const back = new Map((j?.query?.redirects || []).map((r) => [r.to, r.from]));
      for (const p of Object.values(j?.query?.pages || {})) { const w = p.revisions?.[0]?.slots?.main?.['*'] || p.revisions?.[0]?.['*'] || '', r = /\|\s*ru\s*=\s*([^\n|]+)/.exec(w); if (r) { const n = r[1].split('}}')[0].replace(/<[^>]*>|\[\[|\]\]|\{\{.*?\}\}|'''?/g, '').trim(); if (n) { ru.set(p.title, n); if (back.has(p.title)) ru.set(back.get(p.title), n); } } }
      await sleep(400);
    }
    for (const k of L) places.push([m, (ru.get(key(k)) || k.popup.title).replace(/\s*\(.*\)$/, ''), (k.position[0] - x0) / (x1 - x0), 1 - (k.position[1] - y0) / (y1 - y0), [clean(k.popup.image.url)]]);
    console.log('Genshin', L.length, 'по-русски', ru.size);
  }
  // Fortnite: по карте из каждой главы
  for (const [title, n] of [['Season 5 (5.0)', 'Глава 1, сезон 5'], ['Season 8 (8.00)', 'Глава 1, сезон 8'], ['Chapter 2: Season 2 (12.00)', 'Глава 2'], ['Chapter 3: Season 1 (19.00)', 'Глава 3'], ['Chapter 4: Season 1 (23.00)', 'Глава 4'], ['Chapter 5: Season 1 (28.00)', 'Глава 5'], ['Chapter 6: Season 1 (33.00)', 'Глава 6'], ['Chapter 7: Season 4 (42.00)', 'Глава 7']]) {
    const f = await getmap('fortnite', title); if (!f) { console.log('нет карты', title); continue; }
    const [[x0, y0], [x1, y1]] = f.mapBounds, cats = new Set(f.categories.filter((c) => /named location|landmark/i.test(c.name) && !/unnamed/i.test(c.name)).map((c) => c.id));
    const ii = await api('fortnite', 'action=query&prop=imageinfo&iiprop=url&titles=' + encodeURIComponent('File:' + f.mapImage)), url = Object.values(ii?.query?.pages || {})[0]?.imageinfo?.[0]?.url;
    if (!url) continue;
    const L = f.markers.filter((k) => cats.has(k.categoryId) && k.popup?.title), im = new Map();
    for (const c of chunk(L.filter((k) => !k.popup.image).map((k) => k.popup.link?.url || k.popup.title), 40)) { const j = await api('fortnite', 'action=query&redirects=1&prop=pageimages&piprop=original&pilimit=50&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) if (p.original?.width >= 900) im.set(p.title, p.original.source); await sleep(400); }
    const m = maps.push({ g: 'fortnite', n, img: clean(url), w: 2048, h: 2048, km: 2.6, s: 1 }) - 1; let k2 = 0;
    for (const k of L) { const u = k.popup.image?.url || im.get(k.popup.link?.url) || im.get(k.popup.title); if (!u || /minimap|icon/i.test(u)) continue; k2++; places.push([m, k.popup.title, (k.position[0] - x0) / (x1 - x0), 1 - (k.position[1] - y0) / (y1 - y0), [clean(u)]]); }
    console.log('Fortnite', n, k2);
  }
  const R = (x) => Math.round(x * 1e4) / 1e4;
  const seen = new Set(), uniq = places.filter((p) => { const k = p[0] + '|' + p[1]; if (seen.has(k)) return false; seen.add(k); return true; });
  writeFileSync('gplaces.json', JSON.stringify({ maps, places: uniq.map((p) => [p[0], p[1], R(p[2]), R(p[3]), p[4]]) }));
  console.log('мест', places.length, 'карт', maps.length);
}

// ---------- «Угадай по признакам»: оружие PUBG Mobile, персонажи Genshin, оружие Fortnite (guess.json)
// PUBG Mobile: список оружия с вики PUBG Mobile на Fandom, магазин и режимы огня с вики PUBG на Fandom (CC BY-SA), записано 26.12.2026
const PUBGM = [
  ['AKM','Штурмовая винтовка','7.62mm',30,'Одиночный,Авто','AKM.png'],
  ['M16A4','Штурмовая винтовка','5.56mm',30,'Одиночный,Очередь','icon_weapon_M16A4.png'],
  ['SCAR-L','Штурмовая винтовка','5.56mm',30,'Одиночный,Авто','icon_weapon_SCAR-L.png'],
  ['M416','Штурмовая винтовка','5.56mm',30,'Одиночный,Авто','Icon_weapon_HK416.png'],
  ['Groza','Штурмовая винтовка','7.62mm',30,'Одиночный,Авто','icon_weapon_Groza.png'],
  ['AUG A3','Штурмовая винтовка','5.56mm',30,'Одиночный,Авто','Icon weapon AUG A3.png'],
  ['QBZ','Штурмовая винтовка','5.56mm',30,'Одиночный,Авто','Icon_weapon_QBZ95.png'],
  ['M762','Штурмовая винтовка','7.62mm',30,'Одиночный,Очередь,Авто','Icon_weapon_M762.png'],
  ['Mk47 Mutant','Штурмовая винтовка','7.62mm',20,'Одиночный,Очередь','Icon weapon Mk47Mutant.png'],
  ['G36C','Штурмовая винтовка','5.56mm',30,'Одиночный,Авто','Icon weapon G36C.png'],
  ['ACE32','Штурмовая винтовка','7.62mm',30,'Одиночный,Авто','Icon_weapon_ACE32.png'],
  ['Kar98k','Снайперская винтовка','7.62mm',5,'Затвор','icon_weapon_Kar98k.png'],
  ['M24','Снайперская винтовка','7.62mm',5,'Затвор','icon_weapon_M24.png'],
  ['AWM','Снайперская винтовка','.300 Magnum',5,'Затвор','icon_weapon_AWM.png'],
  ['Win94','Снайперская винтовка','.45 ACP',8,'Рычаг','Icon weapon Win94 2021.png'],
  ['AMR','Снайперская винтовка','.50',10,'Одиночный','icon_weapon_Lynx AMR.png'],
  ['SKS','Марксманская винтовка','7.62mm',10,'Одиночный','Icon weapon SKS.png'],
  ['VSS','Марксманская винтовка','9mm',10,'Одиночный,Авто','Icon weapon VSS.png'],
  ['Mini 14','Марксманская винтовка','5.56mm',20,'Одиночный','icon_weapon_Mini14.png'],
  ['Mk14','Марксманская винтовка','7.62mm',10,'Одиночный,Авто','Icon weapon Mk14.png'],
  ['SLR','Марксманская винтовка','7.62mm',10,'Одиночный','Icon weapon SLR.png'],
  ['QBU','Марксманская винтовка','5.56mm',10,'Одиночный','Icon_weapon_QBU88.png'],
  ['Mk12','Марксманская винтовка','5.56mm',20,'Одиночный','Icon weapon Mk12.png'],
  ['UZI','Пистолет-пулемёт','9mm',25,'Одиночный,Авто','icon_weapon_UZI.png'],
  ['UMP45','Пистолет-пулемёт','.45 ACP',25,'Одиночный,Очередь,Авто','icon_weapon_UMP.png'],
  ['Vector','Пистолет-пулемёт','9mm',19,'Одиночный,Очередь,Авто','icon_weapon_Vector_01.png'],
  ['Thompson','Пистолет-пулемёт','.45 ACP',30,'Одиночный,Авто','icon_weapon_Thompson.png'],
  ['PP-19 Bizon','Пистолет-пулемёт','9mm',53,'Одиночный,Авто','Icon weapon PP-19 Bizon.png'],
  ['MP5K','Пистолет-пулемёт','9mm',30,'Одиночный,Очередь,Авто','Icon weapon MP5K.png'],
  ['P90','Пистолет-пулемёт','5.7mm',50,'Авто','icon_weapon_P90.png'],
  ['S686','Дробовик','12 Gauge',2,'Одиночный','icon_weapon_Berreta686.png'],
  ['S1897','Дробовик','12 Gauge',5,'Помпа','icon_weapon_Winchester.png'],
  ['S12K','Дробовик','12 Gauge',5,'Одиночный','icon_weapon_Saiga12.png'],
  ['DBS','Дробовик','12 Gauge',14,'Помпа','icon_weapon_DBS.png'],
  ['M249','Пулемёт','5.56mm',75,'Авто','icon_weapon_M249.png'],
  ['DP-28','Пулемёт','7.62mm',47,'Авто','Icon weapon DP 28.png'],
  ['P92','Пистолет','9mm',15,'Одиночный','icon_weapon_M9.png'],
  ['P1911','Пистолет','.45 ACP',7,'Одиночный','icon_weapon_M1911.png'],
  ['R1895','Пистолет','7.62mm',7,'Одиночный','icon_weapon_NagantM1895.png'],
  ['P18C','Пистолет','9mm',17,'Одиночный,Авто','icon_weapon_P18C.png'],
  ['R45','Пистолет','.45 ACP',6,'Одиночный','Icon weapon R45.png'],
  ['Desert Eagle','Пистолет','.45 ACP',7,'Одиночный','icon_weapon_Deagle.png'],
  ['Sawed-off','Пистолет','12 Gauge',2,'Одиночный','icon_weapon_Sawed-off.png'],
  ['Skorpion','Пистолет','9mm',20,'Одиночный,Авто','icon_weapon_Skorpion.png'],
  ['MG3','Пулемёт','7.62mm',75,'Авто','Icon weapon MG3.png'],
  ['Crossbow','Другое','Болт',1,'Одиночный','icon_weapon_Crossbow.png']
];
if (want('guess')) {
  const out = { v: 1 };
  const DB = { pubg: 'battlegrounds_gamepedia_en' };
  const fp = (w, f) => { let n = f.replace(/ /g, '_'); n = n[0].toUpperCase() + n.slice(1); const h = createHash('md5').update(n).digest('hex'); return `https://static.wikia.nocookie.net/${DB[w] || w}/images/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(n)}`; };
  out.pubg = { name: 'PUBG Mobile', what: 'оружие', cols: [['Тип', 'eq'], ['Патроны', 'eq'], ['Магазин', 'num'], ['Режимы огня', 'set']], items: PUBGM.map(([n, t, a, m, f, i]) => ({ n, v: [t, a, m, f.split(',')], img: fp('pubg', i) })) };
  // Genshin: играбельные персонажи, поля из карточки персонажа и русское имя из «Other Languages»
  {
    const EL = { Anemo: 'Анемо', Geo: 'Гео', Electro: 'Электро', Dendro: 'Дендро', Hydro: 'Гидро', Pyro: 'Пиро', Cryo: 'Крио' };
    const WP = { Sword: 'Одноручный меч', Claymore: 'Двуручный меч', Polearm: 'Копьё', Catalyst: 'Катализатор', Bow: 'Лук' };
    const RG = { Mondstadt: 'Мондштадт', Liyue: 'Ли Юэ', Inazuma: 'Инадзума', Sumeru: 'Сумеру', Fontaine: 'Фонтейн', Natlan: 'Натлан', 'Nod-Krai': 'Нод-Край', Snezhnaya: 'Снежная' };
    const BD = { 'Tall Male': 'Высокий парень', 'Tall Female': 'Высокая девушка', 'Medium Male': 'Парень', 'Medium Female': 'Девушка', 'Short Female': 'Невысокая девочка' };
    const cm = async (c) => { const l = []; let k = ''; for (let i = 0; i < 6; i++) { const j = await api('genshin-impact', 'action=query&list=categorymembers&cmlimit=500&cmnamespace=0&cmtitle=' + encodeURIComponent('Category:' + c) + (k ? '&cmcontinue=' + encodeURIComponent(k) : '')); l.push(...(j?.query?.categorymembers || []).map((x) => x.title)); k = j?.continue?.cmcontinue; if (!k) break; await sleep(300); } return l; };
    const names = (await cm('Playable Characters')).filter((t) => !/^(Traveler|Aether|Lumine|Wonderland Manekin)$/.test(t));
    const body = new Map(); for (const b of Object.keys(BD)) { for (const t of await cm(b + ' Characters')) body.set(t, BD[b]); await sleep(300); }
    const items = [], files = new Map();
    for (const c of chunk(names, 20)) {
      const j = await api('genshin-impact', 'action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(c.join('|')));
      for (const p of Object.values(j?.query?.pages || {})) {
        const w = p.revisions?.[0]?.slots?.main?.['*'] || p.revisions?.[0]?.['*'] || '', g = (k) => (new RegExp('\\|\\s*' + k + '\\s*=\\s*([^\\n|}]*)').exec(w) || [])[1]?.trim() || '';
        if (/^#REDIRECT/i.test(w) || (g('type') && !/playable/i.test(g('type')))) continue;
        const q = Number(g('quality')), el = EL[g('element')], wp = WP[g('weapon')], rg = RG[g('region')] || 'Без региона', yr = Number((/(20\d\d)/.exec(g('releaseDate')) || [])[1]);
        if (!q || !el || !wp || !yr) { console.log('пропуск Genshin', p.title); continue; }
        let ru = (/\|\s*ru\s*=\s*([^\n|]+)/.exec(w) || [])[1] || ''; ru = ru.split('}}')[0].replace(/<[^>]*>|\[\[|\]\]|\{\{.*?\}\}|'{2,3}/g, '').trim();
        items.push({ n: ru || p.title, en: p.title, v: [el, wp, rg, q + '★', body.get(p.title) || '—', yr] }); files.set(p.title, 'File:' + p.title + ' Icon.png');
      }
      await sleep(400);
    }
    const url = new Map();
    for (const c of chunk([...files.values()], 40)) { const j = await api('genshin-impact', 'action=query&prop=imageinfo&iiprop=url&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) { const u = p.imageinfo?.[0]?.url; if (u) url.set(p.title, clean(u)); } await sleep(400); }
    const ok = items.map((x) => ({ ...x, img: url.get(files.get(x.en)) || '' })).filter((x) => x.img);
    if (ok.length > 40) out.genshin = { name: 'Genshin Impact', what: 'персонажа', cols: [['Элемент', 'eq'], ['Оружие', 'eq'], ['Регион', 'eq'], ['Редкость', 'eq'], ['Телосложение', 'eq'], ['Год', 'num']], items: ok };
    console.log('Genshin персонажей', ok.length, 'из', names.length);
  }
  // Fortnite: оружие из категорий вики, поля из карточки оружия
  {
    const AM = { 'Light Bullets': 'Лёгкие', 'Medium Bullets': 'Средние', 'Heavy Bullets': 'Тяжёлые', Shells: 'Дробь', Rockets: 'Ракеты', 'Energy Cells': 'Энергия', Arrows: 'Стрелы' };
    const RR = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic', 'Exotic'], RRU = ['Обычное', 'Необычное', 'Редкое', 'Эпическое', 'Легендарное', 'Мифическое', 'Экзотическое'];
    const CL = { 'Assault Weapon': 'Автомат', 'Assault Rifle': 'Автомат', 'Submachine Gun': 'Пистолет-пулемёт', Shotgun: 'Дробовик', 'Sniper Rifle': 'Снайперка', Pistol: 'Пистолет', 'Marksman Rifle': 'Марксманка', DMR: 'Марксманка', 'Light Machine Gun': 'Пулемёт', 'Rocket Launcher': 'Взрывное', Explosive: 'Взрывное', 'Explosive Weapon': 'Взрывное', Bow: 'Лук' };
    const cm = async (c) => { const j = await api('fortnite', 'action=query&list=categorymembers&cmlimit=500&cmnamespace=0&cmtitle=' + encodeURIComponent('Category:' + c)); return (j?.query?.categorymembers || []).map((x) => x.title); };
    const names = new Set(); for (const c of ['Assault Weapons', 'Submachine Guns', 'Shotguns', 'Sniper Rifles', 'Pistols', 'Marksman Rifles', 'Light Machine Guns', 'Explosive Weapons', 'Bows']) { for (const t of await cm(c)) if (!/\//.test(t)) names.add(t); await sleep(300); }
    const items = [], files = new Map();
    for (const c of chunk([...names], 20)) {
      const j = await api('fortnite', 'action=query&prop=revisions&rvprop=content&rvslots=main&rvsection=0&titles=' + encodeURIComponent(c.join('|')));
      for (const p of Object.values(j?.query?.pages || {})) {
        const w = p.revisions?.[0]?.slots?.main?.['*'] || p.revisions?.[0]?.['*'] || '', g = (k) => (new RegExp('\\|\\s*' + k + '\\s*=\\s*([^\\n|}]*)', 'i').exec(w) || [])[1]?.trim() || '';
        if (!/Infobox[ _]Weaponry/i.test(w)) continue;
        const cl = CL[g('weapon_class').replace(/\[\[|\]\]/g, '').split('|').pop().replace(/s$/, '')] || '', am = AM[g('ammo_type').replace(/\[\[|\]\]/g, '').split('|').pop()] || '', mg = Number((/\d+/.exec(g('magazine_size')) || [])[0]), dm = Number((/[\d.]+/.exec(g('damage')) || [])[0]);
        const ri = RR.findIndex((r) => g('rarity').toLowerCase().startsWith(r.toLowerCase())), yr = Number((/(20\d\d)/.exec(g('date')) || [])[1]);
        let im = g('image'); if (!im) im = (/\n([^|\n]+\.(?:png|jpe?g|webp))\|/i.exec(w) || [])[1] || '';
        if (!cl || !am || !mg || !dm || ri < 0 || !yr || !im) continue;
        items.push({ n: p.title, v: [cl, am, RRU[ri], mg, Math.round(dm), yr] }); files.set(p.title, 'File:' + im.replace(/^File:/i, '').trim());
      }
      await sleep(400);
    }
    const url = new Map();
    for (const c of chunk([...new Set(files.values())], 40)) { const j = await api('fortnite', 'action=query&prop=imageinfo&iiprop=url&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) { const u = p.imageinfo?.[0]?.url; if (u) url.set(p.title.replace(/_/g, ' '), clean(u)); } await sleep(400); }
    const ok = items.map((x) => ({ ...x, img: url.get(files.get(x.n).replace(/_/g, ' ')) || '' })).filter((x) => x.img);
    if (ok.length > 30) out.fortnite = { name: 'Fortnite', what: 'оружие', cols: [['Класс', 'eq'], ['Патроны', 'eq'], ['Редкость от', 'eq'], ['Магазин', 'num'], ['Урон', 'num'], ['Год', 'num']], items: ok };
    console.log('Fortnite оружия', ok.length, 'из', names.size);
  }
  // Rust: огнестрел и луки из категории Ranged Weapon, поля из Infobox-Item
  {
    const FM = (x) => /full|auto/i.test(x) && !/semi/i.test(x) ? 'Автомат' : /semi/i.test(x) ? 'Полуавтомат' : /burst/i.test(x) ? 'Очередь' : /bolt|single|pump|break|manual/i.test(x) ? 'Одиночный' : x ? 'Другой' : '';
    const RC = { low: 'Низкая', medium: 'Средняя', high: 'Высокая', 'very high': 'Очень высокая', none: 'Нет' };
    const AM = (x) => /5\.56/.test(x) ? '5.56' : /pistol/i.test(x) ? 'Пистолетные' : /gauge|shell|buckshot|slug/i.test(x) ? 'Дробь' : /arrow/i.test(x) ? 'Стрелы' : /rocket/i.test(x) ? 'Ракеты' : /40mm|grenade/i.test(x) ? 'Гранаты' : /nail/i.test(x) ? 'Гвозди' : /bolt/i.test(x) ? 'Болты' : x ? 'Другие' : '';
    const names = []; let k = '';
    for (let i = 0; i < 4; i++) { const j = await api('rust', 'action=query&list=categorymembers&cmlimit=500&cmnamespace=0&cmtitle=' + encodeURIComponent('Category:Ranged Weapon') + (k ? '&cmcontinue=' + encodeURIComponent(k) : '')); names.push(...(j?.query?.categorymembers || []).map((x) => x.title)); k = j?.continue?.cmcontinue; if (!k) break; await sleep(300); }
    const items = [];
    for (const c of chunk(names, 20)) {
      const j = await api('rust', 'action=query&prop=revisions|pageimages&piprop=original&rvprop=content&rvslots=main&rvsection=0&titles=' + encodeURIComponent(c.join('|')));
      for (const p of Object.values(j?.query?.pages || {})) {
        const w = p.revisions?.[0]?.slots?.main?.['*'] || p.revisions?.[0]?.['*'] || '', g = (k) => (new RegExp('\\|\\s*' + k + '\\s*=\\s*([^|}\\n]*)', 'i').exec(w) || [])[1]?.trim() || '';
        if (!/Infobox-Item/i.test(w)) continue;
        const am = AM((/\|\s*ammunition\s*=\s*(?:\{\{ItemCount\|)?([^|}\n]+)/i.exec(w) || [])[1] || ''), fm = FM(g('firemode')), cap = Number((/\d+/.exec(g('capacity')) || [])[0]), dm = Number((/\d+/.exec(g('dmgchest')) || [])[0]), rc = RC[g('recoil').toLowerCase()] || '';
        let img = clean(p.original?.source || '');
        if (!img || /missing/i.test(img)) { const ims = (await api('rust', 'action=query&prop=images&imlimit=100&titles=' + encodeURIComponent(p.title)))?.query?.pages || {}; const f = Object.values(ims).flatMap((q) => q.images || []).map((x) => x.title.replace(/^File:/, '')).find((t) => /\.(png|jpe?g|webp)$/i.test(t) && !/missing|icon_?blank/i.test(t)); if (f) { const n = f.replace(/ /g, '_'), h = createHash('md5').update(n).digest('hex'); img = `https://static.wikia.nocookie.net/play-rust/images/${h[0]}/${h.slice(0, 2)}/${encodeURIComponent(n)}`; } else img = ''; }
        if (!am || !fm || !cap || !dm || !img) { console.log('пропуск Rust', p.title); continue; }
        items.push({ n: p.title, v: [am, fm, rc || '—', cap, dm], img });
      }
      await sleep(400);
    }
    if (items.length > 10) out.rust = { name: 'Rust', what: 'оружие', cols: [['Патроны', 'eq'], ['Режимы огня', 'eq'], ['Отдача', 'eq'], ['Магазин', 'num'], ['Урон', 'num']], items };
    console.log('Rust оружия', items.length, 'из', names.length);
  }
  writeFileSync('guess.json', JSON.stringify(out));
  console.log('guess.json', Object.keys(out).join(','));
}
