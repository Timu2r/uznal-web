// Дополнение к games.mjs. «Угадай по признакам»: CS2, Valorant, GTA V, пилоты Формулы-1 (guess.json).
// «Угадай место»: трассы Формулы-1 (gplaces.json), снимки с Викисклада со свободными лицензиями, автор указан у каждого.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } };
const get = async (u, n = 5) => { for (let i = 0; i < n; i++) { try { const r = await fetch(u, UA); if (r.ok) return await r.json(); if (r.status === 404) return null; if (r.status === 429) await sleep(20000); } catch {} await sleep(2000 * (i + 1)); } return null; };
const api = (w, q) => get(`https://${w}.fandom.com/api.php?format=json&${q}`);
const clean = (u) => (u || '').replace(/\/revision.*/, '');
const chunk = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
const what = process.argv[2];
// главная картинка страницы на вики
const pics = async (w, titles) => { const out = new Map(); for (const c of chunk(titles, 40)) { const j = await api(w, 'action=query&redirects=1&prop=pageimages&piprop=original&pilimit=50&titles=' + encodeURIComponent(c.join('|'))); const back = new Map(); for (const k of ['normalized', 'redirects']) for (const r of j?.query?.[k] || []) back.set(r.to, back.get(r.from) || r.from); for (const p of Object.values(j?.query?.pages || {})) if (p.original?.source) out.set(back.get(p.title) || p.title, clean(p.original.source)); await sleep(400); } return out; };

if (what === 'guess') {
  const out = JSON.parse(readFileSync('guess.json', 'utf8'));
  // ---------- CS2: цены и магазины на осень 2026. Пустая сторона = обе
  const A = 'Автомат', P = 'Пистолет', S = 'Пистолет-пулемёт', D = 'Дробовик', N = 'Снайперка', M = 'Пулемёт', a = 'Автоматический', o = 'Одиночный';
  const CS = [['Glock-18', P, 'T', 200, 20, o], ['USP-S', P, 'CT', 200, 12, o], ['P2000', P, 'CT', 200, 13, o], ['P250', P, '', 300, 13, o], ['Dual Berettas', P, '', 300, 30, o], ['Five-SeveN', P, 'CT', 500, 20, o], ['Tec-9', P, 'T', 500, 18, o], ['CZ75-Auto', P, '', 500, 12, a], ['Desert Eagle', P, '', 700, 7, o], ['R8 Revolver', P, '', 600, 8, o],
    ['MAC-10', S, 'T', 1050, 30, a], ['MP9', S, 'CT', 1250, 30, a], ['MP7', S, '', 1400, 30, a], ['MP5-SD', S, '', 1400, 30, a], ['UMP-45', S, '', 1200, 25, a], ['P90', S, '', 2350, 50, a], ['PP-Bizon', S, '', 1300, 64, a],
    ['Nova', D, '', 1050, 8, 'Помпа'], ['XM1014', D, '', 2000, 7, o], ['Sawed-Off', D, 'T', 1100, 7, 'Помпа'], ['MAG-7', D, 'CT', 1300, 5, 'Помпа'], ['M249', M, '', 5200, 100, a], ['Negev', M, '', 1700, 150, a],
    ['Galil AR', A, 'T', 1800, 35, a], ['FAMAS', A, 'CT', 1950, 25, a], ['AK-47', A, 'T', 2700, 30, a], ['M4A4', A, 'CT', 2900, 30, a], ['M4A1-S', A, 'CT', 2900, 20, a], ['SG 553', A, 'T', 3000, 30, a], ['AUG', A, 'CT', 3300, 30, a],
    ['SSG 08', N, '', 1700, 10, 'Затвор'], ['AWP', N, '', 4750, 5, 'Затвор'], ['G3SG1', N, 'T', 5000, 20, o], ['SCAR-20', N, 'CT', 5000, 20, o]];
  const bw = await get('https://bymykel.github.io/CSGO-API/api/en/base_weapons.json') || await get('https://raw.githubusercontent.com/ByMykel/CSGO-API/main/public/api/en/base_weapons.json') || [];
  const norm = (x) => String(x).toLowerCase().replace(/[^a-z0-9]/g, ''), im = new Map(bw.map((x) => [norm(x.name), x.image]));
  const cs = CS.map(([n, t, s, c, m, f]) => ({ n, v: [t, s === 'T' ? 'Террористы' : s === 'CT' ? 'Спецназ' : 'Обе', c, m, f], img: im.get(norm(n)) || '' }));
  console.log('CS2', cs.length, 'без картинки:', cs.filter((x) => !x.img).map((x) => x.n).join(', '), '| в базе:', bw.length, bw.slice(0, 2).map((x) => x.name).join());
  out.cs2 = { name: 'CS2', what: 'оружие', cols: [['Тип', 'eq'], ['Сторона', 'eq'], ['Цена', 'num'], ['Магазин', 'num'], ['Огонь', 'eq']], items: cs.filter((x) => x.img) };
  // ---------- Valorant
  const va = (await get('https://valorant-api.com/v1/weapons'))?.data || [];
  const VT = { Sidearms: P, SMGs: S, Shotguns: D, Rifles: A, 'Sniper Rifles': N, 'Machine Guns': M, Heavy: M, 'Heavy Weapons': M, 'Assault Rifles': A, 'Submachine Guns': S }, WP = { Low: 'Слабое', Medium: 'Среднее', High: 'Сильное' };
  const vl = va.filter((x) => x.weaponStats && x.shopData).map((x) => ({ n: x.displayName, v: [VT[x.shopData.categoryText] || x.shopData.categoryText, x.shopData.cost, x.weaponStats.magazineSize, Math.round(x.weaponStats.damageRanges?.[0]?.headDamage || 0), WP[(x.weaponStats.wallPenetration || '').split('::').pop()] || '—'], img: x.displayIcon }));
  console.log('Valorant', vl.length, JSON.stringify(vl.slice(0, 3)), [...new Set(va.map((x) => x.shopData?.categoryText))].join());
  if (vl.length > 12) out.valorant = { name: 'Valorant', what: 'оружие', cols: [['Тип', 'eq'], ['Цена', 'num'], ['Магазин', 'num'], ['В голову', 'num'], ['Прострел', 'eq']], items: vl };
  // ---------- GTA V: класс, магазин без улучшений, огонь, было ли на старте игры
  const G = 'Гранатомёты', GT = [['Pistol', P, 12, o, 1], ['Combat Pistol', P, 12, o, 1], ['AP Pistol', P, 18, a, 1], ['Pistol .50', P, 9, o, 1], ['SNS Pistol', P, 6, o, 0], ['Heavy Pistol', P, 18, o, 0], ['Vintage Pistol', P, 7, o, 0], ['Marksman Pistol', P, 1, o, 0], ['Heavy Revolver', P, 6, o, 0],
    ['Micro SMG', S, 16, a, 1], ['SMG', S, 30, a, 1], ['Assault SMG', S, 30, a, 1], ['Combat PDW', S, 30, a, 0], ['Machine Pistol', S, 12, a, 0], ['Mini SMG', S, 20, a, 0], ['MG', M, 54, a, 1], ['Combat MG', M, 100, a, 1], ['Gusenberg Sweeper', M, 30, a, 0],
    ['Assault Rifle', A, 30, a, 1], ['Carbine Rifle', A, 30, a, 1], ['Advanced Rifle', A, 30, a, 1], ['Special Carbine', A, 30, a, 0], ['Bullpup Rifle', A, 30, a, 0], ['Compact Rifle', A, 30, a, 0],
    ['Pump Shotgun', D, 8, 'Помпа', 1], ['Sawed-Off Shotgun', D, 8, 'Помпа', 1], ['Assault Shotgun', D, 8, a, 1], ['Bullpup Shotgun', D, 14, o, 1], ['Heavy Shotgun', D, 6, o, 0], ['Double Barrel Shotgun', D, 2, o, 0], ['Sweeper Shotgun', D, 10, o, 0], ['Musket', D, 1, o, 0],
    ['Sniper Rifle', N, 10, 'Затвор', 1], ['Heavy Sniper', N, 6, o, 1], ['Marksman Rifle', N, 8, o, 0], ['Grenade Launcher', G, 10, o, 1], ['RPG', G, 1, o, 1], ['Homing Launcher', G, 1, o, 0], ['Firework Launcher', G, 1, o, 0], ['Railgun', G, 1, o, 1]];
  const gi = await pics('gta', GT.map((x) => x[0]));
  const gt = GT.map(([n, t, m, f, b]) => ({ n, v: [t, m, f, b ? 'Да' : 'Нет'], img: gi.get(n) || '' }));
  console.log('GTA', gt.length, 'без картинки:', gt.filter((x) => !x.img).map((x) => x.n).join(', '));
  out.gta5 = { name: 'GTA V', what: 'оружие', cols: [['Тип', 'eq'], ['Магазин', 'num'], ['Огонь', 'eq'], ['На старте', 'eq']], items: gt.filter((x) => x.img) };
  // ---------- Dota 2: герои из OpenDota
  const dh = Object.values(await get('https://api.opendota.com/api/constants/heroes') || {}), AT = { str: 'Сила', agi: 'Ловкость', int: 'Интеллект', all: 'Универсал' };
  const RL = { Carry: 'Керри', Support: 'Поддержка', Nuker: 'Нюкер', Disabler: 'Контроль', Initiator: 'Инициатор', Durable: 'Танк', Escape: 'Побег', Pusher: 'Пушер' };
  const dt = dh.filter((x) => x.localized_name && AT[x.primary_attr] && x.img).map((x) => ({ n: x.localized_name, v: [AT[x.primary_attr], x.attack_type === 'Melee' ? 'Ближний' : 'Дальний', x.roles.filter((r) => RL[r]).slice(0, 3).map((r) => RL[r]), x.attack_range, x.move_speed], img: 'https://cdn.cloudflare.steamstatic.com' + x.img.replace(/\?$/, '') })).sort((p, q) => p.n.localeCompare(q.n));
  console.log('Dota 2', dt.length, JSON.stringify(dt.slice(0, 2)));
  if (dt.length > 100) out.dota2 = { name: 'Dota 2', what: 'героя', cols: [['Атрибут', 'eq'], ['Бой', 'eq'], ['Роли', 'set'], ['Дальность', 'num'], ['Скорость', 'num']], items: dt };
  // ---------- Формула-1: пилоты по данным Jolpica (jolpica-f1, наследник Ergast). Оставляем узнаваемых: нынешний состав, чемпионов с 1970-х, легенд и тех, кто заметно гонялся с 1990 года.
  // Команды берём из каждой гонки, где пилот стартовал, поэтому видны и переходы посреди сезона. Фото: главная картинка статьи Википедии со свободной лицензией.
  const F = 'https://api.jolpi.ca/ergast/f1/', page = async (u, pick) => { const l = []; for (let i = 0; i < 40; i++) { const j = await get(`${F}${u}.json?limit=100&offset=${i * 100}`); const M = j?.MRData; if (!M) break; l.push(...pick(M)); if ((i + 1) * 100 >= Number(M.total)) break; await sleep(1100); } return l; };
  const TN = (n) => { const s = String(n || '').replace(/ F1 Team$/, '').replace(/^Team /, '').split('-')[0].trim(); return { RB: 'Racing Bulls', 'Manor Marussia': 'Marussia' }[s] || s; };
  const wins = await page('results/1', (m) => m.RaceTable.Races.filter((r) => !/Indianapolis 500/i.test(r.raceName)).map((r) => ({ d: r.Results[0].Driver, t: TN(r.Results[0].Constructor.name) })));
  const cur = await get(F + 'current/driverStandings.json?limit=100'), year = Number(cur?.MRData?.StandingsTable?.season) || new Date().getFullYear();
  // если последняя гонка сезона уже прошла, чемпион этого года тоже считается
  const sch = (await get(F + 'current.json?limit=100'))?.MRData?.RaceTable?.Races || [], done = sch.length > 0 && new Date(sch[sch.length - 1].date + 'T23:00:00Z') < new Date();
  const champ = []; for (let y = 1950; y < (done ? year + 1 : year); y++) { const q = (await get(`${F}${y}/driverStandings/1.json`))?.MRData?.StandingsTable?.StandingsLists?.[0]; if (q) champ.push({ y, id: q.DriverStandings[0].Driver.driverId }); await sleep(1100); }
  console.log('чемпионов', champ.length, 'сезон', year, done ? 'окончен' : 'идёт', 'гонок', sch.length);
  const DR = new Map(); const add = (d) => { if (!DR.has(d.driverId)) DR.set(d.driverId, { d, w: 0 }); return DR.get(d.driverId); };
  for (const x of wins) add(x.d).w++;
  for (const x of cur?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings || []) { const r = add(x.Driver); r.now = 1; }
  // известные пилоты без побед
  for (const id of 'grosjean,kevin_magnussen,kvyat,petrov,sirotkin,mazepin,mick_schumacher,kobayashi,giovinazzi,latifi,zhou,sargeant,de_vries,heidfeld,sato,resta,ericsson,vandoorne,brendon_hartley,rosa,wurz,verstappen,sutil,glock,liuzzi,doohan,salo'.split(',')) {
    if (DR.has(id)) continue; const d = (await get(`${F}drivers/${id}.json`))?.MRData?.DriverTable?.Drivers?.[0]; await sleep(1100); if (d) add(d); else console.log('нет пилота F1', id);
  }
  // составы 2026 сверены с итоговой таблицей на formula1.com (27.12.2026): кого там нет, тому 2026 год не засчитываем
  const NOW = year === 2026 ? new Set('antonelli,max_verstappen,russell,norris,hamilton,leclerc,piastri,hadjar,lawson,gasly,arvid_lindblad,colapinto,bearman,bortoleto,hulkenberg,sainz,ocon,alonso,albon,tsunoda,ryo_hirakawa,stroll,bottas,perez,rafael_camara'.split(',')) : null;
  const ICON = new Set(['fangio', 'moss', 'clark', 'stewart', 'hill', 'jack_brabham', 'mario_andretti', 'gilles_villeneuve', 'petrov']);
  const CN = { Russian: ['Россия', 'h#FFFFFF,#0039A6,#D52B1E'], Indian: ['Индия', 'h#FF9933,#FFFFFF,#138808'], British: ['Великобритания', 'h#012169,#FFFFFF,#C8102E'], German: ['Германия', 'h#000000,#DD0000,#FFCC00'], Finnish: ['Финляндия', 'v#FFFFFF,#003580,#FFFFFF'], Brazilian: ['Бразилия', 'h#009C3B,#FFDF00,#002776'], French: ['Франция', 'v#0055A4,#FFFFFF,#EF4135'], Italian: ['Италия', 'v#009246,#FFFFFF,#CE2B37'], Austrian: ['Австрия', 'h#ED2939,#FFFFFF,#ED2939'], Australian: ['Австралия', 'h#00008B,#FFFFFF,#E4002B'], Argentine: ['Аргентина', 'h#74ACDF,#FFFFFF,#74ACDF'], Dutch: ['Нидерланды', 'h#AE1C28,#FFFFFF,#21468B'], American: ['США', 'h#B22234,#FFFFFF,#3C3B6E'], Canadian: ['Канада', 'v#FF0000,#FFFFFF,#FF0000'], Spanish: ['Испания', 'h#AA151B,#F1BF00,#AA151B'], Swedish: ['Швеция', 'h#006AA7,#FECC00,#006AA7'], 'New Zealander': ['Новая Зеландия', 'h#00247D,#FFFFFF,#CC142B'], Belgian: ['Бельгия', 'v#000000,#FDDA24,#EF3340'], Swiss: ['Швейцария', 'h#DA291C,#FFFFFF,#DA291C'], 'South African': ['ЮАР', 'h#E03C31,#007749,#001489'], Colombian: ['Колумбия', 'h#FCD116,#003893,#CE1126'], Venezuelan: ['Венесуэла', 'h#FFCC00,#00247D,#CF142B'], Polish: ['Польша', 'h#FFFFFF,#DC143C'], Mexican: ['Мексика', 'v#006847,#FFFFFF,#CE1126'], Monegasque: ['Монако', 'h#CE1126,#FFFFFF'], Thai: ['Таиланд', 'h#A51931,#FFFFFF,#2D2A4A'], Japanese: ['Япония', 'h#FFFFFF,#BC002D,#FFFFFF'], Chinese: ['Китай', 'h#DE2910,#FFDE00'], Danish: ['Дания', 'h#C60C30,#FFFFFF,#C60C30'] };
  const RU = { arvid_lindblad: 'Арвид Линдблад', ryo_hirakawa: 'Рё Хиракава', rafael_camara: 'Рафаэл Камара', jack_brabham: 'Джек Брэбем', mario_andretti: 'Марио Андретти', jones: 'Алан Джонс', brooks: 'Тони Брукс', collins: 'Питер Коллинз', gonzalez: 'Хосе Фройлан Гонсалес', trintignant: 'Морис Трентиньян', trips: 'Вольфганг фон Трипс', rodriguez: 'Педро Родригес', siffert: 'Жо Зифферт', revson: 'Питер Ревсон', jabouille: 'Жан-Пьер Жабуй', taruffi: 'Пьеро Таруффи', bonnier: 'Йо Бонниер', baghetti: 'Джанкарло Багетти', ireland: 'Иннес Айрленд', bandini: 'Лоренцо Бандини', ginther: 'Ричи Гинтер', scarfiotti: 'Лудовико Скарфиотти', gethin: 'Питер Гетин', beltoise: 'Жан-Пьер Бельтуаз', pace: 'Карлос Пасе', mass: 'Йохен Масс', brambilla: 'Витторио Брамбилла', nilsson: 'Гуннар Нильссон', grosjean: 'Ромен Грожан', kevin_magnussen: 'Кевин Магнуссен', kvyat: 'Даниил Квят', petrov: 'Виталий Петров', sirotkin: 'Сергей Сироткин', mazepin: 'Никита Мазепин', mick_schumacher: 'Мик Шумахер', kobayashi: 'Камуи Кобаяси', giovinazzi: 'Антонио Джовинацци', latifi: 'Николас Латифи', zhou: 'Чжоу Гуаньюй', sargeant: 'Логан Сарджент', de_vries: 'Ник де Врис', heidfeld: 'Ник Хайдфельд', sato: 'Такума Сато', resta: 'Пол ди Реста', vergne: 'Жан-Эрик Вернь', buemi: 'Себастьен Буэми', alguersuari: 'Хайме Альгерсуари', wehrlein: 'Паскаль Верляйн', ericsson: 'Маркус Эрикссон', nasr: 'Фелипе Наср', jolyon_palmer: 'Джолион Палмер', vandoorne: 'Стоффель Вандорн', brendon_hartley: 'Брендон Хартли', rosa: 'Педро де ла Роса', wurz: 'Александр Вурц', badoer: 'Лука Бадоер', salo: 'Мика Сало', verstappen: 'Йос Ферстаппен', brundle: 'Мартин Брандл', blundell: 'Марк Бланделл', warwick: 'Дерек Уорик', cesaris: 'Андреа де Чезарис', satoru_nakajima: 'Сатору Накадзима', katayama: 'Укё Катаяма', zanardi: 'Алессандро Дзанарди', liuzzi: 'Витантонио Льюцци', klien: 'Кристиан Клин', karthikeyan: 'Нараин Картикеян', chandhok: 'Карун Чандхок', bruno_senna: 'Бруно Сенна', sutil: 'Адриан Сутиль', doornbos: 'Роберт Дорнбос', glock: 'Тимо Глок', nakajima: 'Кадзуки Накадзима', piquet_jr: 'Нельсон Пике-младший', bourdais: 'Себастьен Бурдэ', speed: 'Скотт Спид', doohan: 'Джек Дуэн', senna: 'Айртон Сенна', michael_schumacher: 'Михаэль Шумахер', hamilton: 'Льюис Хэмилтон', max_verstappen: 'Макс Ферстаппен', vettel: 'Себастьян Феттель', alonso: 'Фернандо Алонсо', prost: 'Ален Прост', raikkonen: 'Кими Райкконен', lauda: 'Ники Лауда', rosberg: 'Нико Росберг', keke_rosberg: 'Кеке Росберг', hakkinen: 'Мика Хаккинен', button: 'Дженсон Баттон', leclerc: 'Шарль Леклер', norris: 'Ландо Норрис', russell: 'Джордж Расселл', piastri: 'Оскар Пиастри', sainz: 'Карлос Сайнс', perez: 'Серхио Перес', bottas: 'Валттери Боттас', ricciardo: 'Даниэль Риккардо', webber: 'Марк Уэббер', massa: 'Фелипе Масса', barrichello: 'Рубенс Баррикелло', coulthard: 'Дэвид Култхард', damon_hill: 'Деймон Хилл', hill: 'Грэм Хилл', villeneuve: 'Жак Вильнёв', gilles_villeneuve: 'Жиль Вильнёв', mansell: 'Найджел Мэнселл', piquet: 'Нельсон Пике', emerson_fittipaldi: 'Эмерсон Фиттипальди', fangio: 'Хуан Мануэль Фанхио', clark: 'Джим Кларк', stewart: 'Джеки Стюарт', brabham: 'Джек Брэбем', hunt: 'Джеймс Хант', andretti: 'Марио Андретти', ascari: 'Альберто Аскари', surtees: 'Джон Сёртис', moss: 'Стирлинг Мосс', berger: 'Герхард Бергер', montoya: 'Хуан Пабло Монтойя', ralf_schumacher: 'Ральф Шумахер', kubica: 'Роберт Кубица', gasly: 'Пьер Гасли', ocon: 'Эстебан Окон', albon: 'Александр Албон', stroll: 'Лэнс Стролл', hulkenberg: 'Нико Хюлькенберг', tsunoda: 'Юки Цунода', antonelli: 'Андреа Кими Антонелли', bearman: 'Оливер Берман', hadjar: 'Исак Хаджар', lawson: 'Лиам Лоусон', colapinto: 'Франко Колапинто', bortoleto: 'Габриэл Бортолето', lindblad: 'Арвид Линдблад', fisichella: 'Джанкарло Физикелла', trulli: 'Ярно Трулли', irvine: 'Эдди Ирвайн', alesi: 'Жан Алези', patrese: 'Риккардо Патрезе', alan_jones: 'Алан Джонс', scheckter: 'Джоди Шектер', rindt: 'Йохен Риндт', hulme: 'Денни Халм', phil_hill: 'Фил Хилл', hawthorn: 'Майк Хоторн', farina: 'Джузеппе Фарина', mclaren: 'Брюс Макларен', peterson: 'Ронни Петерсон', arnoux: 'Рене Арну', kovalainen: 'Хейкки Ковалайнен', maldonado: 'Пастор Мальдонадо', frentzen: 'Хайнц-Харальд Френтцен', herbert: 'Джонни Херберт', panis: 'Оливье Панис', reutemann: 'Карлос Ройтеман', regazzoni: 'Клей Регаццони', ickx: 'Жаки Икс', gurney: 'Дэн Герни', laffite: 'Жак Лаффит', pironi: 'Дидье Пирони', cevert: 'Франсуа Север', depailler: 'Патрик Депайе', watson: 'Джон Уотсон', boutsen: 'Тьерри Бутсен', nannini: 'Алессандро Наннини', alboreto: 'Микеле Альборето', tambay: 'Патрик Тамбе', angelis: 'Элио де Анджелис' };
  mkdirSync('gi', { recursive: true });
  // портреты нынешних пилотов прислал автор игры
  const PF = (id) => ({ arvid_lindblad: 'lindblad', rafael_camara: 'camara' })[id] || id;
  const items = [], keep = [];
  for (const [id, r] of DR) {
    const S0 = (await get(`${F}drivers/${id}/seasons.json?limit=100`))?.MRData?.SeasonTable?.Seasons?.map((x) => Number(x.season)).filter((y) => !NOW || y < year || NOW.has(id)) || []; await sleep(1100); if (NOW && !NOW.has(id)) r.now = 0;
    const c = CN[r.d.nationality]; if (!S0.length || !c) { console.log('пропуск F1', id, r.d.nationality, S0.length); continue; }
    const first = Math.min(...S0), last = Math.max(...S0), ns = S0.length, T = champ.filter((x) => x.id === id).length;
    if (!(r.now || last >= year || ICON.has(id) || (T && first >= 1970) || last >= 2018 || (last >= 2000 && (r.w || ns >= 4)) || (last >= 1990 && (r.w >= 3 || (r.w && ns >= 8))))) { console.log('убран F1', id, first, last, r.w); continue; }
    keep.push({ id, r, c, first, last, T });
  }
  // фото из Википедии
  const wt = (u) => { try { return decodeURIComponent(String(u).split('/wiki/')[1] || '').replace(/_/g, ' '); } catch { return ''; } }, WIK = new Map();
  for (const ch of chunk(keep.map((k) => wt(k.r.d.url)).filter(Boolean), 40)) {
    const j = await get('https://en.wikipedia.org/w/api.php?format=json&action=query&redirects=1&prop=pageimages&piprop=thumbnail&pithumbsize=500&pilicense=free&pilimit=50&titles=' + encodeURIComponent(ch.join('|')));
    const back = new Map(); for (const k of ['normalized', 'redirects']) for (const x of j?.query?.[k] || []) back.set(x.to, back.get(x.from) || x.from);
    for (const p of Object.values(j?.query?.pages || {})) if (p.thumbnail?.source) WIK.set(back.get(p.title) || p.title, p.thumbnail.source);
    await sleep(500);
  }
  console.log('фото из Википедии', WIK.size, 'из', keep.length);
  for (const { id, r, c, first, last, T } of keep) {
    // команда в каждой гонке по порядку
    const rs = await page(`drivers/${id}/results`, (m) => m.RaceTable.Races.map((z) => ({ y: Number(z.season), t: TN(z.Results[0].Constructor.name) })).filter((z) => !NOW || z.y < year || NOW.has(id))); await sleep(1100);
    const sp = new Map(); for (const z of rs) { const q = sp.get(z.t); if (q) q[2] = z.y; else sp.set(z.t, [z.t, z.y, z.y]); }
    const ty = [...sp.values()], tm = ({ michael_schumacher: 'Ferrari' })[id] || (rs.length ? rs[rs.length - 1].t : ''), tt = ty.slice().sort((p, q) => q[2] - p[2] || q[1] - p[1]).map((x) => x[0]);
    if (!tt.length) { console.log('нет гонок F1', id); continue; }
    const [dir, cols] = [c[1][0], c[1].slice(1).split(',')], f = 'gi/f1h-' + id.replace(/[^a-z0-9_]/gi, '') + '.svg', num = r.d.permanentNumber || '', hh = [...id].reduce((q, z) => (q * 31 + z.charCodeAt(0)) >>> 0, 7), sw = hh % 3;
    // свой рисунок на случай, если фото нет: шлем в цветах флага
    const band = cols.map((x, i) => (sw === 0 ? `<path d="M${20 + i * 22} 200 L${70 + i * 22} 0 h24 L${44 + i * 22} 200z" fill="${x}"/>` : sw === 1 ? `<path d="M0 ${22 + i * 15} Q100 ${-8 + i * 15} 200 ${40 + i * 15} v17 Q100 ${9 + i * 15} 0 ${39 + i * 15}z" fill="${x}"/>` : `<path d="M${100 - i * 16} 0 L${128 - i * 16} 0 L${70 - i * 16} 200 L${42 - i * 16} 200z M0 ${146 + i * 12} h200 v12 h-200z" fill="${x}"/>`)).join('');
    writeFileSync(f, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><clipPath id="c"><path d="M22 116C18 62 52 24 104 24c50 0 80 34 82 78 1 14-2 24-6 32l-4 26c-1 8-7 13-15 13H62c-10 0-17-5-21-14z"/></clipPath><linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5B7C8A"/><stop offset=".45" stop-color="#16232A"/><stop offset="1" stop-color="#05090B"/></linearGradient><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".34"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient></defs><g clip-path="url(#c)"><rect width="200" height="200" fill="${sw === 1 ? cols[cols.length - 1] === '#FFFFFF' ? '#1E2A38' : '#F2F2F4' : '#1B1D22'}"/>${band}<rect width="200" height="200" fill="url(#s)"/></g><path d="M96 74h84c5 8 7 18 6 28l-3 22c-26 6-58 5-84-3-9-3-14-9-14-18V86c0-7 4-12 11-12z" fill="#0A0D10"/><path d="M99 80h77c3 7 5 15 4 23l-2 16c-24 5-52 4-75-3-7-2-10-6-10-12V87c0-4 2-7 6-7z" fill="url(#v)"/><path d="M104 86h34l-10 22-26-4z" fill="#fff" opacity=".22"/><path d="M128 142h44l-3 16h-38z" fill="#0A0D10" opacity=".75"/>${num ? `<text x="60" y="118" text-anchor="middle" font-family="'Exo 2',Arial,sans-serif" font-weight="900" font-style="italic" font-size="44" fill="#fff" stroke="#0A0D10" stroke-width="7" paint-order="stroke">${num}</text>` : ''}</svg>`);
    const own = 'gi/f1p-' + PF(id) + '.webp', wp = WIK.get(wt(r.d.url));
    items.push({ n: RU[id] || `${r.d.givenName} ${r.d.familyName}`, en: `${r.d.givenName} ${r.d.familyName}`, v: [c[0], tt, T, r.w, first, last], img: existsSync(own) ? own : wp || f, tm, ty, no: num });
  }
  const top = (x) => x.v[2] * 100 + x.v[3] + (x.v[5] >= year ? 500 : 0); items.sort((p, q) => top(q) - top(p));
  console.log('F1 пилотов', items.length, 'сезон', year, JSON.stringify(items.slice(0, 3)), 'не по-русски:', items.filter((x) => !/[а-я]/i.test(x.n)).length, 'без фото:', items.filter((x) => /\.svg$/.test(x.img)).map((x) => x.en).join(', '));
  // допуски для жёлтого: титулы ±1, победы ±3 или ±20%, годы ±2
  if (items.length > 60 && champ.length > 60) out.f1 = { name: 'Формула-1', what: 'пилота', cols: [['Страна', 'eq'], ['Команда', 'set'], ['Титулы', 'num', 1], ['Победы', 'num', 3, 0.2], ['Дебют', 'num', 2], ['Посл. сезон', 'num', 2]], items };
  writeFileSync('guess.json', JSON.stringify(out));
}

if (what === 'places') {
  const j = JSON.parse(readFileSync('gplaces.json', 'utf8'));
  const drop = new Set(j.maps.map((m, i) => (['f1', 'cs2', 'valorant', 'gta5'].includes(m.g) ? i : -1)).filter((i) => i >= 0));
  if (drop.size) { const old = j.maps, keep = old.filter((m, i) => !drop.has(i)); j.places = j.places.filter((x) => !drop.has(x[0])).map((x) => [keep.indexOf(old[x[0]]), ...x.slice(1)]); j.maps = keep; }
  // ---------- PUBG Mobile: крупные места Мирамара, которых не было; координаты сняты с карты, где они подписаны
  const mm = j.maps.findIndex((m) => m.g === 'pubg' && m.n === 'Мирамар');
  if (mm >= 0) {
    const X = [['Лос-Леонес', 0.585, 0.67, 'Miramar-3.jpg'], ['Чумасера', 0.325, 0.65, 'Miramar-5.jpg'], ['Пуэрто-Параисо', 0.76, 0.775, 'Miramar-4.jpg'], ['Тюрьма', 0.15, 0.865, 'Miramar-2.jpg']];
    const r = await api('pubg', 'action=query&prop=imageinfo&iiprop=url&titles=' + encodeURIComponent(X.map((x) => 'File:' + x[3]).join('|'))), U = new Map(Object.values(r?.query?.pages || {}).map((p) => [p.title.slice(5), clean(p.imageinfo?.[0]?.url)]));
    for (const [n, x, y, f] of X) if (U.get(f) && !j.places.some((q) => q[0] === mm && q[1] === n)) j.places.push([mm, n, x, y, [U.get(f)]]);
  }
  // ---------- CS2, Valorant, GTA V: интерактивные карты вики на Fandom (CC BY-SA), у точек есть снимки
  const no = new Set(existsSync('.github/places-skip.txt') ? readFileSync('.github/places-skip.txt', 'utf8').split('\n').map((x) => x.trim()).filter(Boolean) : []);
  const SRC = [
    ['cs2', 'counterstrike', { 'Dust 2': 'Dust II', Mirage: 'Mirage', Inferno: 'Inferno', Ancient: 'Ancient', Anubis: 'Anubis', Overpass: 'Overpass', Cache: 'Cache', 'Vertigo Upper': 'Vertigo, верх', 'Vertigo Lower': 'Vertigo, низ' }],
    ['valorant', 'valorant', { Ascent: 'Ascent', Bind: 'Bind', Haven: 'Haven', Split: 'Split', Icebox: 'Icebox', Breeze: 'Breeze', Fracture: 'Fracture', Pearl: 'Pearl', Lotus: 'Lotus', Sunset: 'Sunset', Abyss: 'Abyss', Corrode: 'Corrode' }],
    ['gta5', 'gta', { 'GTA V Places of Interest': 'Лос-Сантос и Блэйн' }]
  ];
  const JUNK = /orb|dossier|email|radio|loudspeaker|announc|message|laptop|switch|panel|glass|tablet/i;
  for (const [g, w, L] of SRC) for (const [t, n] of Object.entries(L)) {
    const r = await api(w, 'action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent('Map:' + t)), v = Object.values(r?.query?.pages || {})[0]?.revisions?.[0], c = v?.slots?.main?.['*'] || v?.['*'];
    if (!c) { console.log('нет карты', w, t); continue; }
    const f = JSON.parse(c), [[x0, y0], [x1, y1]] = f.mapBounds, seen = new Set();
    const K = f.markers.filter((k) => { const u = k.popup?.image; if (!u || no.has(u) || seen.has(u) || JUNK.test(k.popup.title || '') || JUNK.test(u)) return false; seen.add(u); return true; });
    const T = [...new Set(['File:' + f.mapImage.replace(/^File:/, ''), ...K.map((k) => k.popup.image)])], I = new Map();
    for (const c of chunk(T, 40)) { const q = await api(w, 'action=query&prop=imageinfo&iiprop=url|size&titles=' + encodeURIComponent(c.join('|'))); const nb = new Map((q?.query?.normalized || []).map((z) => [z.to, z.from])); for (const p of Object.values(q?.query?.pages || {})) { const i = p.imageinfo?.[0]; if (i) { I.set(p.title, i); if (nb.has(p.title)) I.set(nb.get(p.title), i); } } await sleep(300); }
    const mi = I.get(T[0]); if (!mi) { console.log('нет картинки карты', w, t, T[0]); continue; }
    const m = j.maps.push({ g, n, img: clean(mi.url), w: 2048, h: 2048, km: g === 'gta5' ? 9.6 : 0, s: 1 }) - 1; let k2 = 0;
    for (const k of K) { const i = I.get(k.popup.image); if (!i || i.width < 900 || i.width < i.height * 1.15) continue; k2++; j.places.push([m, k.popup.title, Math.round((k.position[0] - x0) / (x1 - x0) * 1e4) / 1e4, Math.round((1 - (k.position[1] - y0) / (y1 - y0)) * 1e4) / 1e4, [clean(i.url)]]); }
    if (k2 < 4) { j.maps.pop(); j.places = j.places.filter((x) => x[0] !== m); }
    console.log(g, n, 'мест', k2, 'карта', mi.width);
  }
  writeFileSync('gplaces.json', JSON.stringify(j));
}
