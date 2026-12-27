// Standoff 2 и Free Fire. «Угадай место»: карты Standoff 2 с русской вики на Fandom (CC BY-SA), у точек есть снимки.
// «Угадай по признакам»: оружие обеих игр. Запускается после games.mjs и more.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } };
const get = async (u, n = 5) => { for (let i = 0; i < n; i++) { try { const r = await fetch(u, UA); if (r.ok) return await r.json(); if (r.status === 404) return null; if (r.status === 429) await sleep(20000); } catch {} await sleep(2000 * (i + 1)); } return null; };
const RU = 'https://standoff-2.fandom.com/ru/api.php?format=json&', FF = 'https://freefire.fandom.com/api.php?format=json&';
const clean = (u) => (u || '').replace(/\/revision.*/, ''), ru = (u) => clean(u) + '#ru'; // #ru: у картинок русской вики в адресе нужен path-prefix
const chunk = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
const info = async (base, titles) => { const m = new Map(); for (const c of chunk(titles, 30)) { const j = await get(base + 'action=query&redirects=1&prop=imageinfo&iiprop=url|size&titles=' + encodeURIComponent(c.join('|'))); for (const p of Object.values(j?.query?.pages || {})) if (p.imageinfo?.[0]) m.set(p.title.replace(/^[^:]+:/, ''), p.imageinfo[0]); await sleep(300); } return m; };

if (process.argv[2] === 'places') {
  const j = JSON.parse(readFileSync('gplaces.json', 'utf8'));
  const drop = new Set(j.maps.map((m, i) => (m.g === 'standoff2' ? i : -1)).filter((i) => i >= 0));
  if (drop.size) { const old = j.maps, keep = old.filter((m, i) => !drop.has(i)); j.places = j.places.filter((x) => !drop.has(x[0])).map((x) => [keep.indexOf(old[x[0]]), ...x.slice(1)]); j.maps = keep; }
  // файлы на вики переименованы, а на картах остались старые имена: сводим оба к одному виду
  const nz = (s, m) => s.replace(/^Файл:/, '').replace(/_/g, ' ').replace(/\.(png|jpe?g)$/i, '').replace(/В-плент/, 'Точка Б').replace(/А-плент/, 'Точка А').replace(/ё/g, 'е').replace(/\b0\.\d+\.\d+/g, '').replace(new RegExp('^(Карта|Позиции —|Дополнительно —) ' + m + '( —|,)'), '').replace(/Позици[яи] /, '').replace(/["«»]/g, '').replace(/Строение у (.*) \((\d)-й этаж\)/, 'Локация у $1 ($2)').replace(/\s+/g, ' ').trim().toLowerCase();
  const JUNK = /пасхалка|яхта|магазин 6-ten|надпись|отсылка|^карта /i;
  let all = 0;
  for (const k of ['Sandstone', 'Rust', 'Arena 0.30.0', 'Breeze 0.23.2', 'Dune 0.28.3', 'Hanami 0.35.2', 'Hanari 0.35.2', 'Province 0.30.0', 'Sakura 0.26.0', 'Zone 7 0.29.0', 'Prison 0.38.0', 'Calypso 0.23.0', 'Lakeside 0.23.1', 'Favelas 0.33.0', 'Perimeter 0.38.0', 'Block 0.38.0']) {
    const n = k.replace(/ 0\.[\d.]+$/, ''), v = k.split(' ').pop();
    let img, P;
    if (k === 'Sandstone' || k === 'Rust') {
      // интерактивной карты нет: точки сняты с мини-карты, где места подписаны
      const X = k === 'Rust' ? [['Точка А', .643, .247, 'Карта Rust — Позиция "Точка А" 0.30.0.jpg'], ['Точка Б', .158, .738, 'Карта Rust — Позиция "Точка Б" 0.30.0.jpg'], ['Мид', .605, .501, 'Карта Rust — Позиция "Мид" 0.30.0.jpg'], ['Точка террористов', .842, .655, 'Карта Rust — Позиция "Точка террористов" 0.30.0.jpg'], ['Точка спецназа', .25, .326, 'Карта Rust — Позиция "Точка спецназа" 0.30.0.jpg']]
        : [['Точка А', .727, .221, 'Карта Sandstone — Позиция "Точка А" 0.27.0.png'], ['Точка Б', .596, .798, 'Карта Sandstone — Позиция "Точка Б" 0.27.0.png'], ['Мид', .498, .501, 'Карта Sandstone — Позиция "Мид" 0.27.0.png'], ['Точка террористов', .107, .54, 'Карта Sandstone — Позиция "Точка террористов" 0.27.0.png'], ['Точка спецназа', .79, .54, 'Карта Sandstone — Позиция "Точка спецназа" 0.27.0.jpg'], ['Длина', .445, .82, 'Карта Sandstone - позиция "Длина".png']];
      const mi = k === 'Rust' ? 'Мини-карта — Rust 0.30.0 (без обозначений).png' : 'Мини-карта — Sandstone 0.27.2 (без обозначений).png', I = await info(RU, [mi, ...X.map((x) => x[3])].map((x) => 'Файл:' + x));
      img = I.get(mi); P = X.map(([t, x, y, f]) => [t, x, y, I.get(f)]);
    } else {
      const r = await get(RU + 'action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent('Карта:' + k)), c = Object.values(r?.query?.pages || {})[0]?.revisions?.[0]?.slots?.main?.['*'];
      if (!c) { console.log('нет карты', k); continue; }
      const f = JSON.parse(c), [[x0, y0], [x1, y1]] = f.mapBounds, a = await get(RU + 'action=query&list=allimages&ailimit=500&aiprop=size|url&aiprefix=' + encodeURIComponent('Карта ' + n)), F = new Map();
      for (const q of (a?.query?.allimages || []).sort((p, q) => p.name.includes(v) - q.name.includes(v))) F.set(nz(q.name, n), q);
      img = (await info(RU, ['Файл:' + f.mapImage.replace(/^Файл:/, '')])).get(f.mapImage.replace(/^Файл:/, ''));
      P = f.markers.filter((x) => x.popup?.image && !JUNK.test(x.popup.title)).map((x) => [x.popup.title.trim().replace(/^Позиция без имени$/, 'Место без названия').replace(/^Точка КТ$/, 'Точка спецназа').replace(/^Точка Т$/, 'Точка террористов'), (x.position[0] - x0) / (x1 - x0), 1 - (x.position[1] - y0) / (y1 - y0), F.get(nz(x.popup.image, n))]);
    }
    if (!img) { console.log('нет картинки карты', k); continue; }
    const m = j.maps.push({ g: 'standoff2', n, img: ru(img.url), w: 2048, h: 2048, km: 0, s: 1 }) - 1; let c = 0; const seen = new Set();
    for (const [t, x, y, i] of P) { if (!i || i.width < 900 || seen.has(i.url)) { console.log('  без снимка', n, t); continue; } seen.add(i.url); c++; j.places.push([m, t, Math.round(x * 1e4) / 1e4, Math.round(y * 1e4) / 1e4, [ru(i.url)]]); }
    all += c; console.log('Standoff 2', n, 'мест', c); await sleep(400);
  }
  console.log('Standoff 2 всего', all);
  if (all > 150) writeFileSync('gplaces.json', JSON.stringify(j)); else process.exit(1);
}

if (process.argv[2] === 'guess') {
  const out = JSON.parse(readFileSync('guess.json', 'utf8'));
  const A = 'Автомат', P = 'Пистолет', S = 'Пистолет-пулемёт', D = 'Дробовик', N = 'Снайперка', M = 'Пулемёт';
  // ---------- Standoff 2: характеристики прямо со страниц оружия
  const L = 'AKR|AKR12|AWM|Akimbo Uzi|Berettas|Desert Eagle|FAMAS|FN FAL|Five-Seven|FabM|G22|M110|M16|M4|M40|M4A1|M60|MAC10|MP5|MP7|Mallard|P350|P90|SM1014|SPAS|TEC-9|UMP45|USP|VAL'.split('|'), so = [];
  const I = await info(RU, L.map((x) => `Файл:Превью — ${x}.png`)), CL = { 'Винтовки': A, 'Пистолеты': P, 'Пистолеты-пулемёты': S, 'Снайперские винтовки': N };
  for (const c of chunk(L, 15)) { const r = await get(RU + 'action=query&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(c.join('|')));
    for (const p of Object.values(r?.query?.pages || {})) {
      const t = (p.revisions?.[0]?.slots?.main?.['*'] || '').replace(/<!--[\s\S]*?-->/g, ''), f = (k) => (t.match(new RegExp('\\|\\s*' + k + '\\s*=\\s*([^\\n|]*)')) || [])[1]?.trim() || '', num = (k) => parseInt(f(k).replace(/\s/g, ''), 10);
      const v = [CL[f('Класс')] || (p.title === 'M60' ? M : D), { 'Т': 'Террористы', 'КТ': 'Спецназ' }[f('Доступность')] || 'Обе', num('Стоимость'), num('Магазин'), num('Урон'), num('Скорострельность')], i = I.get(`Превью — ${p.title}.png`);
      if (i && v.every((x) => x === 0 || x)) so.push({ n: p.title, v, img: ru(i.url) }); else console.log('нет данных', p.title, JSON.stringify(v), !!i);
    } }
  console.log('Standoff 2', so.length, JSON.stringify(so.slice(0, 2)));
  if (so.length > 20) out.standoff2 = { name: 'Standoff 2', what: 'оружие', cols: [['Тип', 'eq'], ['Сторона', 'eq'], ['Цена', 'num'], ['Магазин', 'num'], ['Урон', 'num'], ['Темп', 'num']], items: so };
  // ---------- Free Fire: таблица с вики, осень 2026
  const T = [['AK', A, 'AR', 61, 72, 30, 56], ['AN94', A, 'AR', 60, 76, 30, 59], ['AUG', A, 'AR', 56, 58, 35, 61], ['FAMAS', A, 'AR', 54, 64, 30, 72], ['G36', A, 'AR', 57, 57, 30, 61], ['GROZA', A, 'AR', 61, 77, 30, 58], ['KINGFISHER', A, 'AR', 52, 55, 22, 69], ['M14', A, 'AR', 75, 83, 24, 43], ['M4A1', A, 'AR', 54, 68, 30, 57], ['PARAFAL', A, 'AR', 69, 58, 30, 50], ['PLASMA', A, 'Без патронов', 57, 73, 30, 60], ['SCAR', A, 'AR', 54, 68, 48, 61], ['XM8', A, 'AR', 57, 60, 25, 61],
    ['BIZON', S, 'SMG', 29, 20, 42, 75], ['MAC10', S, 'SMG', 25, 25, 42, 75], ['MP40', S, 'SMG', 27, 22, 28, 83], ['MP5', S, 'SMG', 25, 27, 42, 76], ['P90', S, 'SMG', 30, 27, 65, 76], ['THOMPSON', S, 'SMG', 26, 24, 44, 78], ['UMP', S, 'SMG', 27, 24, 42, 74], ['VECTOR', S, 'SMG', 47, 33, 20, 81], ['VSS', S, 'SMG', 54, 72, 15, 46],
    ['M249', M, 'AR', 57, 76, 100, 59], ['M60', M, 'AR', 56, 65, 60, 56], ['AWM', N, 'Снайперские', 90, 91, 5, 27], ['SVD', N, 'AR', 89, 80, 10, 34], ['SPAS12', D, 'SG', 97, 14, 5, 42]];
  const J = await info(FF, T.map((x) => `File:${x[0]}.png`)), ff = T.map(([n, ...v]) => ({ n: n === 'THOMPSON' || n === 'VECTOR' || n === 'KINGFISHER' ? n[0] + n.slice(1).toLowerCase() : n, v, img: clean(J.get(n + '.png')?.url) })).filter((x) => x.img);
  console.log('Free Fire', ff.length, 'из', T.length);
  if (ff.length > 20) out.freefire = { name: 'Free Fire', what: 'оружие', cols: [['Тип', 'eq'], ['Патроны', 'eq'], ['Урон', 'num'], ['Дальность', 'num'], ['Магазин', 'num'], ['Темп', 'num']], items: ff };
  writeFileSync('guess.json', JSON.stringify(out));
}
