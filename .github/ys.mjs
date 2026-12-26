// Genshin: официальная карта Тейвата и снимки точек с неё (HoYoLAB, © HoYoverse). Снимки сундуков, телепортов и тайников
// сняты с земли: отсюда много ракурсов. Интерфейс с мини-картой по краям обрезаем, тёмные и пустые кадры не берём.
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const sharp = createRequire('/tmp/sharp/')('sharp');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const UA = { headers: { 'user-agent': 'uznal-game/1.0 (https://github.com/Timu2r/uznal-web)' } };
const API = 'https://sg-public-api-static.hoyolab.com/common/map_user/ys_obc/', Q = '?map_id=2&app_sn=ys_obc&lang=ru-ru';
const json = async (u) => { for (let i = 0; i < 4; i++) { try { const r = await fetch(API + u, UA); if (r.ok) { const j = await r.json(); if (j.retcode === 0) return j.data; } } catch {} await sleep(3000 * (i + 1)); } return null; };
const bin = async (u, n = 4) => { for (let i = 0; i < n; i++) { try { const r = await fetch(u, UA); if (r.ok) return Buffer.from(await r.arrayBuffer()); if (r.status === 404) return null; } catch {} await sleep(1500 * (i + 1)); } return null; };
const pool = async (l, n, f) => { const q = l.slice(); await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()); })); };
mkdirSync('gp', { recursive: true });
const j = JSON.parse(readFileSync('gplaces.json', 'utf8')), mi = j.maps.findIndex((m) => m.g === 'genshin'), M = j.maps[mi];
const src = existsSync('gp/sources.json') ? JSON.parse(readFileSync('gp/sources.json', 'utf8')) : {};
const skip = new Set(existsSync('.github/ys-skip.txt') ? readFileSync('.github/ys-skip.txt', 'utf8').split(/\s+/) : []);
const info = (await json('v3/map/info' + Q)).info.detail_v2, [OX, OY] = info.origin, [PX, PY] = info.padding, [CW, CH] = info.original_map_size, ver = info.map_version;
const fx = (x) => (OX + x - PX) / CW, fy = (y) => (OY + y - PY) / CH, R4 = (x) => Math.round(x * 1e5) / 1e5;
// ---------- карта: половина полного размера, этого хватает для любого приближения на телефоне
const key = ver.slice(0, 12), mf = 'gp/m-ys-' + key + '.webp', td = 'gp/t-ys-' + key, W = Math.floor(CW / 2), H = Math.floor(CH / 2);
if (!existsSync(mf) || !existsSync(td)) {
  const x0 = Math.floor(PX / 2), y0 = Math.floor(PY / 2), buf = Buffer.alloc(W * H * 3), jobs = [];
  for (let ty = Math.floor(y0 / 256); ty * 256 < y0 + H; ty++) for (let tx = Math.floor(x0 / 256); tx * 256 < x0 + W; tx++) jobs.push([tx, ty]);
  let miss = 0;
  await pool(jobs, 8, async ([tx, ty]) => {
    const b = await bin(`https://act-webstatic.hoyoverse.com/map_manage/map/2/${ver}/${tx}_${ty}_N1.webp`);
    if (!b) { miss++; return; }
    const { data, info: i } = await sharp(b).flatten({ background: '#0E1C26' }).raw().toBuffer({ resolveWithObject: true });
    for (let y = 0; y < i.height; y++) { const Y = ty * 256 + y - y0; if (Y < 0 || Y >= H) continue; const a = Math.max(0, x0 - tx * 256), e = Math.min(i.width, x0 + W - tx * 256); if (e > a) data.copy(buf, (Y * W + tx * 256 + a - x0) * 3, (y * i.width + a) * i.channels, (y * i.width + e) * i.channels); }
  });
  console.log('плиток', jobs.length, 'нет', miss, 'карта', W + 'x' + H);
  if (miss > jobs.length * 0.02) throw new Error('карта не собралась');
  const raw = { raw: { width: W, height: H, channels: 3 }, limitInputPixels: false };
  await sharp(buf, raw).resize({ width: 2048 }).webp({ quality: 82 }).toFile(mf);
  mkdirSync(td, { recursive: true });
  for (const z of [1, 2, 3]) {
    const k = 2 ** (z - 1), w = Math.ceil(W / k), h = Math.ceil(H / k), d = z === 1 ? buf : await sharp(buf, raw).resize({ width: w, height: h, fit: 'fill' }).raw().toBuffer();
    for (let y = 0; y * 512 < h; y++) for (let x = 0; x * 512 < w; x++) await sharp(d, { raw: { width: w, height: h, channels: 3 }, limitInputPixels: false }).extract({ left: x * 512, top: y * 512, width: Math.min(512, w - x * 512), height: Math.min(512, h - y * 512) }).webp({ quality: 78 }).toFile(`${td}/${z}-${x}-${y}.webp`);
  }
}
src[mf.slice(3)] = 'https://act.hoyolab.com/ys/app/interactive-map/';
// ---------- названия: самая маленькая область карты, куда попала точка
const areas = []; const walk = (l, up) => l.forEach((a) => { areas.push({ n: a.name, up, x0: Math.min(a.l_x, a.r_x), x1: Math.max(a.l_x, a.r_x), y0: Math.min(a.l_y, a.r_y), y1: Math.max(a.l_y, a.r_y) }); walk(a.children || [], a.name); });
walk((await json('v1/map/map_anchor/list' + Q)).list, '');
// места с вики: их карта мельче официальной и сдвинута. Масштаб и сдвиг находим по названиям, которые есть на обеих картах
if (!M.ys) {
  const nm = (x) => x.toLowerCase().replace(/ё/g, 'е').replace(/[«»"']/g, '').trim(), by = new Map(areas.map((a) => [nm(a.n), a])), P = [];
  for (const p of j.places) { const a = p[0] === mi && by.get(nm(p[1])); if (a) P.push([p[2] * M.w, p[3] * M.h, (a.x0 + a.x1) / 2, (a.y0 + a.y1) / 2]); }
  const fit = (u, v) => {
    let best = [];
    for (const a of P) for (const b of P) { if (b[u] - a[u] < 1500) continue; const k = (b[v] - a[v]) / (b[u] - a[u]); if (k < 1 || k > 4) continue; const t = a[v] - k * a[u], n = P.filter((p) => Math.abs(k * p[u] + t - p[v]) < 100); if (n.length > best.length) best = n; }
    const c = (i) => best.reduce((x, p) => x + p[i], 0) / best.length, mx = c(u), my = c(v), k = best.reduce((x, p) => x + (p[u] - mx) * (p[v] - my), 0) / best.reduce((x, p) => x + (p[u] - mx) ** 2, 0);
    return { n: best.length, k, t: my - k * mx };
  };
  const X = fit(0, 2), Y = fit(1, 3); console.log('привязка вики', P.length, X, Y);
  if (X.n < 120 || Y.n < 120 || Math.abs(X.k / Y.k - 1) > 0.02) throw new Error('карты не сошлись');
  for (const p of j.places) if (p[0] === mi) { p[2] = R4(fx(p[2] * M.w * X.k + X.t)); p[3] = R4(fy(p[3] * M.h * Y.k + Y.t)); }
  j.places = j.places.filter((p) => p[2] > 0 && p[2] < 1 && p[3] > 0 && p[3] < 1);
}
j.maps[mi] = { g: 'genshin', n: 'Тейват', img: mf, w: W, h: H, km: 0, s: 0.4, t: td, ys: ver };
const REG = { 1: 'Мондштадт', 2: 'Ли Юэ', 3: 'Инадзума', 4: 'Сумеру', 8: 'Фонтейн', 11: 'Натлан', 13: 'Нод-Край', 16: 'Снежная' };
const nameOf = (p) => {
  const x = p.x_pos, y = p.y_pos, size = (a) => (a.x1 - a.x0) * (a.y1 - a.y0), d = (a) => Math.hypot((a.x0 + a.x1) / 2 - x, (a.y0 + a.y1) / 2 - y);
  const a = areas.filter((k) => x >= k.x0 && x <= k.x1 && y >= k.y0 && y <= k.y1).sort((m, n) => size(m) - size(n))[0] || areas.filter((k) => d(k) < 500).sort((m, n) => d(m) - d(n))[0];
  const r = REG[p.area_id] || '';
  return a ? a.n + (r && r !== a.n ? ', ' + r : '') : r || 'Тейват';
};
// ---------- точки: сундуки всех видов и телепорты, поровну по регионам и не ближе 90 единиц друг к другу
const LAB = new Set([17, 44, 45, 46, 269, 838, 723, 366, 596, 3]), PER = 125, LIM = 750;
// неподходящие снимки запоминаем, чтобы не качать их каждую неделю
const no = new Set(existsSync('gp/ys-no.json') ? JSON.parse(readFileSync('gp/ys-no.json', 'utf8')) : []);
const list = (await json('v1/map/point/list' + Q)).point_list.filter((p) => LAB.has(p.label_id) && p.z_level === 0 && REG[p.area_id] && !skip.has(String(p.id)) && !no.has(p.id));
// порядок постоянный: одни и те же точки остаются в игре от недели к неделе
const h = (n) => { let x = (n * 2654435761) >>> 0; x ^= x >>> 15; return (x * 2246822519) >>> 0; };
list.sort((a, b) => h(a.id) - h(b.id));
const out = []; let asked = 0;
for (const reg of Object.keys(REG)) {
  const got = [], L = list.filter((p) => p.area_id === Number(reg)); let tried = 0;
  await pool(L, 5, async (p) => {
    if (got.length >= PER || tried >= LIM || got.some((k) => Math.hypot(k.x_pos - p.x_pos, k.y_pos - p.y_pos) < 90)) return;
    const f = 'ys-' + p.id + '.webp';
    if (!existsSync('gp/' + f)) {
      tried++; asked++;
      const i = (await json('v1/map/point/info' + Q + '&point_id=' + p.id))?.info; await sleep(120);
      if (!i?.img || !/^https:\/\/[a-z0-9.-]+\.(hoyoverse|mihoyo|hoyolab)\.com\//.test(i.img)) return;
      const b = (await bin(i.img + '?x-oss-process=image/resize,w_1800/quality,q_92/format,jpg', 2)) || (await bin(i.img, 2)); if (!b) return;
      try {
        const m = await sharp(b).metadata(), wide = m.width / m.height > 1.55; if (m.width < 900 || m.width / m.height < 1.2) { no.add(p.id); return; }
        const c = await sharp(b).extract(wide ? { left: Math.round(m.width * 0.165), top: Math.round(m.height * 0.07), width: Math.round(m.width * 0.67), height: Math.round(m.height * 0.83) } : { left: Math.round(m.width * 0.05), top: Math.round(m.height * 0.05), width: Math.round(m.width * 0.9), height: Math.round(m.height * 0.87) }).toBuffer();
        // тёмные, одноцветные и размытые кадры пропускаем
        const s = await sharp(c).greyscale().stats(), g = s.channels[0]; if (g.mean < 82 || g.mean > 215 || g.stdev < 30 || s.entropy < 6.7 || s.sharpness < 1.2) { no.add(p.id); return; }
        if (got.length >= PER || got.some((k) => Math.hypot(k.x_pos - p.x_pos, k.y_pos - p.y_pos) < 90)) return;
        await sharp(c).resize({ width: 1100, withoutEnlargement: true }).webp({ quality: 70 }).toFile('gp/' + f);
      } catch { return; }
    }
    got.push(p); src[f] = 'https://act.hoyolab.com/ys/app/interactive-map/#/map/2 точка ' + p.id;
  });
  console.log(REG[reg], 'точек', L.length, 'проверено', tried, 'взято', got.length);
  out.push(...got);
}
if (out.length < 300) throw new Error('мало снимков: ' + out.length);
j.places = j.places.filter((p) => !(p[0] === mi && /\/ys-/.test(p[4][0]))).concat(out.map((p) => [mi, nameOf(p), R4(fx(p.x_pos)), R4(fy(p.y_pos)), ['gp/ys-' + p.id + '.webp']]));
writeFileSync('gp/ys-no.json', JSON.stringify([...no]));
writeFileSync('gp/sources.json', JSON.stringify(src, null, 1));
writeFileSync('gplaces.json', JSON.stringify(j));
console.log('готово: снимков HoYoLAB', out.length, 'запросов', asked, 'всего мест', j.places.length);
