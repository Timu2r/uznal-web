// Общий рейтинг «Узнал?»: Cloudflare Worker + база D1.
// Нужно в настройках воркера: привязка D1 с именем DB и секрет BOT_TOKEN (токен бота @uznal_game).
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET,POST,OPTIONS', 'access-control-allow-headers': 'content-type' };
const json = (o, s = 200, h = {}) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', ...CORS, ...h } });
const enc = new TextEncoder();
const hmac = async (key, msg) => new Uint8Array(await crypto.subtle.sign('HMAC', await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']), enc.encode(msg)));
const hex = (b) => [...b].map((x) => x.toString(16).padStart(2, '0')).join('');

// проверка, что данные пришли из Telegram и принадлежат этому игроку
async function tgUser(initData, token) {
  if (!initData || !token) return null;
  const p = new URLSearchParams(initData), hash = p.get('hash');
  if (!hash) return null;
  p.delete('hash');
  const dcs = [...p.entries()].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => k + '=' + v).join('\n');
  const secret = await hmac(enc.encode('WebAppData'), token);
  if (hex(await hmac(secret, dcs)) !== hash) return null;
  if (Date.now() / 1000 - Number(p.get('auth_date') || 0) > 30 * 86400) return null;
  try { return JSON.parse(p.get('user')); } catch { return null; }
}

const weekKey = () => { const d = new Date(); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
const num = (x) => Math.max(0, Math.min(1e9, Math.floor(Number(x) || 0)));
let ready = false;
async function setup(db) {
  if (ready) return;
  await db.prepare('CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, name TEXT, pts INTEGER DEFAULT 0, wpts INTEGER DEFAULT 0, wk TEXT, photo INTEGER DEFAULT 0, pcheck INTEGER DEFAULT 0, upd INTEGER)').run();
  ready = true;
}
const tg = (env, method, q) => fetch('https://api.telegram.org/bot' + env.BOT_TOKEN + '/' + method + '?' + new URLSearchParams(q)).then((r) => r.json());

async function checkPhoto(env, id) {
  try {
    const r = await tg(env, 'getUserProfilePhotos', { user_id: id, limit: 1 });
    await env.DB.prepare('UPDATE players SET photo=?, pcheck=? WHERE id=?').bind(r.ok && r.result.total_count > 0 ? 1 : 0, Date.now(), id).run();
  } catch {}
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url), path = url.pathname;
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    await setup(env.DB);

    if (path === '/' || path === '/ping') return json({ ok: true });

    // игрок присылает свои очки
    if (path === '/score' && req.method === 'POST') {
      const b = await req.json().catch(() => ({}));
      const u = await tgUser(b.initData, env.BOT_TOKEN);
      if (!u || !u.id) return json({ ok: false }, 403);
      const id = String(u.id);
      const name = String(b.name || u.first_name || 'Игрок').slice(0, 24);
      await env.DB.prepare('INSERT INTO players (id,name,pts,wpts,wk,upd) VALUES (?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name, pts=excluded.pts, wpts=excluded.wpts, wk=excluded.wk, upd=excluded.upd')
        .bind(id, name, num(b.pts), num(b.wpts), weekKey(), Date.now()).run();
      const row = await env.DB.prepare('SELECT pcheck FROM players WHERE id=?').bind(id).first();
      if (!row || Date.now() - (row.pcheck || 0) > 86400000) ctx.waitUntil(checkPhoto(env, id));
      return json({ ok: true, id });
    }

    // таблица: за всё время и за эту неделю
    if (path === '/top') {
      const all = await env.DB.prepare('SELECT id,name,pts,photo FROM players ORDER BY pts DESC LIMIT 100').all();
      const week = await env.DB.prepare('SELECT id,name,wpts AS pts,photo FROM players WHERE wk=? AND wpts>0 ORDER BY wpts DESC LIMIT 100').bind(weekKey()).all();
      return json({ all: all.results, week: week.results }, 200, { 'cache-control': 'max-age=15' });
    }

    // аватарка игрока через бота (токен наружу не уходит)
    const m = path.match(/^\/ava\/(\d{1,20})$/);
    if (m) {
      const cache = caches.default, key = new Request(url.origin + path);
      const hit = await cache.match(key);
      if (hit) return hit;
      const known = await env.DB.prepare('SELECT photo FROM players WHERE id=?').bind(m[1]).first();
      if (!known || !known.photo) return new Response('', { status: 404, headers: CORS });
      const r = await tg(env, 'getUserProfilePhotos', { user_id: m[1], limit: 1 });
      const sizes = r.ok && r.result.photos[0];
      if (!sizes || !sizes.length) return new Response('', { status: 404, headers: CORS });
      const f = await tg(env, 'getFile', { file_id: (sizes[1] || sizes[0]).file_id });
      if (!f.ok) return new Response('', { status: 404, headers: CORS });
      const img = await fetch('https://api.telegram.org/file/bot' + env.BOT_TOKEN + '/' + f.result.file_path);
      const res = new Response(img.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', ...CORS } });
      ctx.waitUntil(cache.put(key, res.clone()));
      return res;
    }
    return json({ ok: false }, 404);
  }
};
