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
  // ---------- Формула-1: победители гонок и нынешние пилоты, данные Jolpica (jolpica-f1). Вместо фото значок: флаг и фамилия
  const F = 'https://api.jolpi.ca/ergast/f1/', page = async (u, pick) => { const l = []; for (let i = 0; i < 40; i++) { const j = await get(`${F}${u}.json?limit=100&offset=${i * 100}`); const M = j?.MRData; if (!M) break; l.push(...pick(M)); if ((i + 1) * 100 >= Number(M.total)) break; await sleep(1100); } return l; };
  const wins = await page('results/1', (m) => m.RaceTable.Races.filter((r) => !/Indianapolis 500/i.test(r.raceName)).map((r) => ({ d: r.Results[0].Driver, t: r.Results[0].Constructor.name })));
  const cur = await get(F + 'current/driverStandings.json?limit=100'), year = Number(cur?.MRData?.StandingsTable?.season) || new Date().getFullYear();
  // чемпионы по годам: одним запросом за все сезоны сервер их не отдаёт
  const champ = []; for (let y = 1950; y < year; y++) { const q = (await get(`${F}${y}/driverStandings/1.json`))?.MRData?.StandingsTable?.StandingsLists?.[0]; if (q) champ.push({ y, id: q.DriverStandings[0].Driver.driverId }); await sleep(1100); }
  console.log('чемпионов', champ.length, 'из', year - 1950);
  const DR = new Map(); const add = (d) => { if (!DR.has(d.driverId)) DR.set(d.driverId, { d, w: 0, t: new Map() }); return DR.get(d.driverId); };
  for (const x of wins) { const r = add(x.d); r.w++; r.t.set(x.t, (r.t.get(x.t) || 0) + 1); }
  for (const x of cur?.MRData?.StandingsTable?.StandingsLists?.[0]?.DriverStandings || []) { const r = add(x.Driver); for (const c of x.Constructors.slice(-1)) if (!r.t.size) r.t.set(c.name, 1); }
  const CN = { British: ['Великобритания', 'h#012169,#FFFFFF,#C8102E'], German: ['Германия', 'h#000000,#DD0000,#FFCC00'], Finnish: ['Финляндия', 'v#FFFFFF,#003580,#FFFFFF'], Brazilian: ['Бразилия', 'h#009C3B,#FFDF00,#002776'], French: ['Франция', 'v#0055A4,#FFFFFF,#EF4135'], Italian: ['Италия', 'v#009246,#FFFFFF,#CE2B37'], Austrian: ['Австрия', 'h#ED2939,#FFFFFF,#ED2939'], Australian: ['Австралия', 'h#00008B,#FFFFFF,#E4002B'], Argentine: ['Аргентина', 'h#74ACDF,#FFFFFF,#74ACDF'], Dutch: ['Нидерланды', 'h#AE1C28,#FFFFFF,#21468B'], American: ['США', 'h#B22234,#FFFFFF,#3C3B6E'], Canadian: ['Канада', 'v#FF0000,#FFFFFF,#FF0000'], Spanish: ['Испания', 'h#AA151B,#F1BF00,#AA151B'], Swedish: ['Швеция', 'h#006AA7,#FECC00,#006AA7'], 'New Zealander': ['Новая Зеландия', 'h#00247D,#FFFFFF,#CC142B'], Belgian: ['Бельгия', 'v#000000,#FDDA24,#EF3340'], Swiss: ['Швейцария', 'h#DA291C,#FFFFFF,#DA291C'], 'South African': ['ЮАР', 'h#E03C31,#007749,#001489'], Colombian: ['Колумбия', 'h#FCD116,#003893,#CE1126'], Venezuelan: ['Венесуэла', 'h#FFCC00,#00247D,#CF142B'], Polish: ['Польша', 'h#FFFFFF,#DC143C'], Mexican: ['Мексика', 'v#006847,#FFFFFF,#CE1126'], Monegasque: ['Монако', 'h#CE1126,#FFFFFF'], Thai: ['Таиланд', 'h#A51931,#FFFFFF,#2D2A4A'], Japanese: ['Япония', 'h#FFFFFF,#BC002D,#FFFFFF'], Chinese: ['Китай', 'h#DE2910,#FFDE00'], Danish: ['Дания', 'h#C60C30,#FFFFFF,#C60C30'] };
  const RU = { senna: 'Айртон Сенна', michael_schumacher: 'Михаэль Шумахер', hamilton: 'Льюис Хэмилтон', max_verstappen: 'Макс Ферстаппен', vettel: 'Себастьян Феттель', alonso: 'Фернандо Алонсо', prost: 'Ален Прост', raikkonen: 'Кими Райкконен', lauda: 'Ники Лауда', rosberg: 'Нико Росберг', keke_rosberg: 'Кеке Росберг', hakkinen: 'Мика Хаккинен', button: 'Дженсон Баттон', leclerc: 'Шарль Леклер', norris: 'Ландо Норрис', russell: 'Джордж Расселл', piastri: 'Оскар Пиастри', sainz: 'Карлос Сайнс', perez: 'Серхио Перес', bottas: 'Валттери Боттас', ricciardo: 'Даниэль Риккардо', webber: 'Марк Уэббер', massa: 'Фелипе Масса', barrichello: 'Рубенс Баррикелло', coulthard: 'Дэвид Култхард', damon_hill: 'Деймон Хилл', hill: 'Грэм Хилл', villeneuve: 'Жак Вильнёв', gilles_villeneuve: 'Жиль Вильнёв', mansell: 'Найджел Мэнселл', piquet: 'Нельсон Пике', emerson_fittipaldi: 'Эмерсон Фиттипальди', fangio: 'Хуан Мануэль Фанхио', clark: 'Джим Кларк', stewart: 'Джеки Стюарт', brabham: 'Джек Брэбем', hunt: 'Джеймс Хант', andretti: 'Марио Андретти', ascari: 'Альберто Аскари', surtees: 'Джон Сёртис', moss: 'Стирлинг Мосс', berger: 'Герхард Бергер', montoya: 'Хуан Пабло Монтойя', ralf_schumacher: 'Ральф Шумахер', kubica: 'Роберт Кубица', gasly: 'Пьер Гасли', ocon: 'Эстебан Окон', albon: 'Александр Албон', stroll: 'Лэнс Стролл', hulkenberg: 'Нико Хюлькенберг', tsunoda: 'Юки Цунода', antonelli: 'Андреа Кими Антонелли', bearman: 'Оливер Берман', hadjar: 'Исак Хаджар', lawson: 'Лиам Лоусон', colapinto: 'Франко Колапинто', bortoleto: 'Габриэл Бортолето', lindblad: 'Арвид Линдблад', fisichella: 'Джанкарло Физикелла', trulli: 'Ярно Трулли', irvine: 'Эдди Ирвайн', alesi: 'Жан Алези', patrese: 'Риккардо Патрезе', alan_jones: 'Алан Джонс', scheckter: 'Джоди Шектер', rindt: 'Йохен Риндт', hulme: 'Денни Халм', phil_hill: 'Фил Хилл', hawthorn: 'Майк Хоторн', farina: 'Джузеппе Фарина', mclaren: 'Брюс Макларен', peterson: 'Ронни Петерсон', arnoux: 'Рене Арну', kovalainen: 'Хейкки Ковалайнен', maldonado: 'Пастор Мальдонадо', frentzen: 'Хайнц-Харальд Френтцен', herbert: 'Джонни Херберт', panis: 'Оливье Панис', reutemann: 'Карлос Ройтеман', regazzoni: 'Клей Регаццони', ickx: 'Жаки Икс', gurney: 'Дэн Герни', laffite: 'Жак Лаффит', pironi: 'Дидье Пирони', cevert: 'Франсуа Север', depailler: 'Патрик Депайе', watson: 'Джон Уотсон', boutsen: 'Тьерри Бутсен', nannini: 'Алессандро Наннини', alboreto: 'Микеле Альборето', tambay: 'Патрик Тамбе', angelis: 'Элио де Анджелис' };
  mkdirSync('gi', { recursive: true });
  const items = [];
  for (const [id, r] of DR) {
    const S0 = (await get(`${F}drivers/${id}/seasons.json?limit=100`))?.MRData?.SeasonTable?.Seasons?.map((x) => Number(x.season)) || []; await sleep(1100);
    const c = CN[r.d.nationality]; if (!S0.length || !c) { console.log('пропуск F1', id, r.d.nationality, S0.length); continue; }
    const last = Math.max(...S0), tt = [...r.t].sort((p, q) => q[1] - p[1]).slice(0, 2).map((x) => x[0]);
    const code = r.d.familyName.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase(), [dir, cols] = [c[1][0], c[1].slice(1).split(',')], k = 200 / cols.length;
    const f = 'gi/f1-' + id.replace(/[^a-z0-9_]/gi, '') + '.svg';
    writeFileSync(f, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><clipPath id="c"><rect x="8" y="8" width="184" height="184" rx="30"/></clipPath></defs><g clip-path="url(#c)">${cols.map((x, i) => `<rect ${dir === 'h' ? `x="0" y="${(i * k).toFixed(1)}" width="200" height="${(k + 1).toFixed(1)}"` : `y="0" x="${(i * k).toFixed(1)}" height="200" width="${(k + 1).toFixed(1)}"`} fill="${x}"/>`).join('')}<path d="M0 104L200 88V150L0 166Z" fill="#0B0D0E"/></g><text x="100" y="146" transform="rotate(-4.5 100 127)" font-family="Exo 2,Arial Black,Arial,sans-serif" font-style="italic" font-weight="900" font-size="52" text-anchor="middle" fill="#FFFFFF">${code}</text></svg>`);
    items.push({ n: RU[id] || `${r.d.givenName} ${r.d.familyName}`, en: `${r.d.givenName} ${r.d.familyName}`, v: [c[0], tt, champ.filter((x) => x.id === id && x.y < year).length, r.w, Math.min(...S0), last >= year ? year : last], img: f });
  }
  const top = (x) => x.v[2] * 100 + x.v[3] + (x.v[5] >= year ? 500 : 0); items.sort((p, q) => top(q) - top(p));
  console.log('F1 пилотов', items.length, 'сезон', year, JSON.stringify(items.slice(0, 3)), 'не по-русски:', items.filter((x) => !/[а-я]/i.test(x.n)).length);
  if (items.length > 60 && champ.length > 60) out.f1 = { name: 'Формула-1', what: 'пилота', cols: [['Страна', 'eq'], ['Команда', 'set'], ['Титулы', 'num'], ['Победы', 'num'], ['Дебют', 'num'], ['Посл. сезон', 'num']], items };
  writeFileSync('guess.json', JSON.stringify(out));
}

if (what === 'places') {
  const sharp = createRequire('/tmp/sharp/')('sharp');
  const j = JSON.parse(readFileSync('gplaces.json', 'utf8'));
  const PH = JSON.parse(readFileSync('.github/f1-photos.json', 'utf8')); // снимки отобраны вручную
  const cm = (q) => get('https://commons.wikimedia.org/w/api.php?format=json&' + q);
  const T = [['Монако', 43.7347, 7.4206, 'Circuit de Monaco Grand Prix'], ['Монца, Италия', 45.6156, 9.2811, 'Autodromo Nazionale Monza Formula One'], ['Сильверстоун, Великобритания', 52.0786, -1.0169, 'Silverstone Circuit Formula One'], ['Спа-Франкоршам, Бельгия', 50.4372, 5.9714, 'Circuit de Spa-Francorchamps Eau Rouge'], ['Сузука, Япония', 34.8431, 136.541, 'Suzuka Circuit Formula One'], ['Интерлагос, Бразилия', -23.7036, -46.6997, 'Autódromo José Carlos Pace Interlagos'], ['Альберт-Парк, Австралия', -37.8497, 144.968, 'Albert Park Circuit Australian Grand Prix'], ['Марина-Бэй, Сингапур', 1.2914, 103.864, 'Marina Bay Street Circuit Singapore Grand Prix'], ['Яс Марина, Абу-Даби', 24.4672, 54.6031, 'Yas Marina Circuit'], ['Сахир, Бахрейн', 26.0325, 50.5106, 'Bahrain International Circuit'], ['Джидда, Саудовская Аравия', 21.6319, 39.1044, 'Jeddah Corniche Circuit'], ['Баку, Азербайджан', 40.3725, 49.8533, 'Baku City Circuit Azerbaijan Grand Prix'], ['Хунгароринг, Венгрия', 47.5789, 19.2486, 'Hungaroring Formula One'], ['Ред Булл Ринг, Австрия', 47.2197, 14.7647, 'Red Bull Ring Spielberg'], ['Зандворт, Нидерланды', 52.3888, 4.5409, 'Circuit Zandvoort Dutch Grand Prix'], ['Барселона, Испания', 41.57, 2.2611, 'Circuit de Barcelona-Catalunya Formula One'], ['Остин, США', 30.1328, -97.6411, 'Circuit of the Americas'], ['Майами, США', 25.9581, -80.2389, 'Miami International Autodrome Grand Prix'], ['Лас-Вегас, США', 36.1147, -115.173, 'Las Vegas Grand Prix Strip Circuit'], ['Монреаль, Канада', 45.5, -73.5228, 'Circuit Gilles Villeneuve'], ['Мехико, Мексика', 19.4042, -99.0907, 'Autódromo Hermanos Rodríguez Grand Prix'], ['Шанхай, Китай', 31.3389, 121.22, 'Shanghai International Circuit'], ['Имола, Италия', 44.3439, 11.7167, 'Autodromo Enzo e Dino Ferrari Imola'], ['Лусаил, Катар', 25.49, 51.4542, 'Lusail International Circuit'], ['Нюрбургринг, Германия', 50.3356, 6.9475, 'Nürburgring Grand Prix track'], ['Хоккенхаймринг, Германия', 49.3278, 8.5658, 'Hockenheimring'], ['Сочи, Россия', 43.4057, 39.9578, 'Sochi Autodrom'], ['Сепанг, Малайзия', 2.7608, 101.738, 'Sepang International Circuit'], ['Истанбул-Парк, Турция', 40.9517, 29.405, 'Istanbul Park Circuit'], ['Портимао, Португалия', 37.227, -8.6267, 'Algarve International Circuit Portimão'], ['Индианаполис, США', 39.795, -86.2347, 'Indianapolis Motor Speedway'], ['Кьялами, ЮАР', -25.9894, 28.0767, 'Kyalami circuit'], ['Поль-Рикар, Франция', 43.2506, 5.7917, 'Circuit Paul Ricard']];
  mkdirSync('gp', { recursive: true });
  const id = (u) => createHash('sha1').update(u).digest('hex').slice(0, 12);
  const load = async (u) => { for (let i = 0; i < 5; i++) { try { const r = await fetch(u, UA); if (r.ok && /image/.test(r.headers.get('content-type') || '')) return Buffer.from(await r.arrayBuffer()); if (r.status === 404) return null; } catch {} await sleep(2500 * (i + 1)); } return null; };
  // карта мира: снимок NASA (общественное достояние), равнопромежуточная проекция
  const W = 'gp/m-f1-world.webp';
  if (!existsSync(W)) for (const f of ['Land shallow topo 2048.jpg', 'Whole world - land and oceans.jpg', 'Blue Marble Next Generation + topography + bathymetry.jpg', 'Land ocean ice 2048.jpg', 'Equirectangular projection SW.jpg']) {
    const p = Object.values((await cm('action=query&prop=imageinfo&iiprop=url|size&iiurlwidth=2048&titles=' + encodeURIComponent('File:' + f)))?.query?.pages || {})[0]?.imageinfo?.[0]; if (!p || Math.abs(p.width / p.height - 2) > 0.02) { console.log('карта мира: нет', f, p?.width, p?.height); continue; }
    const b = await load(p.thumburl || p.url); if (!b) continue; await sharp(b).resize({ width: 2048, height: 1024, fit: 'fill' }).modulate({ brightness: 1.15 }).webp({ quality: 82 }).toFile(W); console.log('карта мира', f); break;
  }
  if (!existsSync(W)) throw new Error('нет карты мира');
  j.maps = j.maps.filter((m) => m.g !== 'f1'); const mi = j.maps.push({ g: 'f1', n: 'Весь мир', img: W, w: 2048, h: 1024, km: 0, s: 1, geo: 1 }) - 1;
  let all = 0;
  for (const [n, la, lo, q] of T) {
    const want = PH[n.split(',')[0]]; if (!want) { console.log('нет списка F1', n); continue; }
    const p = await cm('action=query&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280&titles=' + encodeURIComponent(want.map((x) => 'File:' + x).join('|')));
    const L = Object.values(p?.query?.pages || {}).filter((x) => x.imageinfo?.[0] && /CC|public domain|PD/i.test(x.imageinfo[0].extmetadata?.LicenseShortName?.value || ''));
    if (L.length < want.length) console.log('не нашлось', n, want.length - L.length);
    const im = [], cr = [];
    for (const x of L) { if (im.length >= 5) break; const i = x.imageinfo[0], f = 'gp/f1-' + id(x.title) + '.webp'; if (!existsSync(f)) { const b = await load(i.thumburl || i.url); await sleep(500); if (!b) continue; try { await sharp(b).resize({ width: 1280, height: 1280, fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toFile(f); } catch { continue; } } im.push(f); cr.push(((i.extmetadata?.Artist?.value || 'Викисклад').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, 40) || 'Викисклад') + ', ' + i.extmetadata.LicenseShortName.value); console.log(n, '|', f, '|', x.title); }
    if (im.length) { j.places.push([mi, n, Math.round((lo + 180) / 360 * 1e4) / 1e4, Math.round((90 - la) / 180 * 1e4) / 1e4, im, cr]); all += im.length; } else console.log('нет снимков F1', n);
    await sleep(600);
  }
  const live = new Set(j.places.flatMap((x) => x[4])); for (const f of readdirSync('gp')) if (f.startsWith('f1-') && !live.has('gp/' + f)) rmSync('gp/' + f);
  writeFileSync('gplaces.json', JSON.stringify(j)); console.log('трасс', j.places.filter((x) => x[0] === mi).length, 'снимков', all);
}
