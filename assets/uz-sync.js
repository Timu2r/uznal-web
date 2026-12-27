// Один профиль на всех устройствах: очки, уровень, серия, рамки, цвет ника, достижения и покупки
// хранятся на сервере по Telegram id. При первом входе прогресс с устройства и с сервера объединяется,
// ничего не теряется; дальше берётся более новое состояние.
(() => {
  const ready = () => window.UZ && UZ.s && UZ.save && UZ.initData && UZ.initData() && UZ.apiBase;
  let tries = 0;
  const wait = () => { if (ready()) return start(); if (++tries < 60) setTimeout(wait, 500); };

  const num = (x) => Number(x) || 0;
  const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  const uniq = (a, key) => { const m = new Map(); for (const x of a) { const k = key(x); if (!m.has(k)) m.set(k, x); } return [...m.values()]; };
  const maxMap = (a, b) => { const o = { ...obj(a) }; for (const [k, v] of Object.entries(obj(b))) o[k] = typeof v === 'number' && typeof o[k] === 'number' ? Math.max(o[k], v) : (o[k] ?? v); return o; };
  const orMap = (a, b) => { const o = { ...obj(a) }; for (const [k, v] of Object.entries(obj(b))) if (v && !o[k]) o[k] = v; return o; };

  // первое объединение: прогресс складываем по максимуму, коллекции объединяем
  function merge(L, R) {
    const main = num(R.points) > num(L.points) ? R : L; // внешний вид берём с устройства, где больше очков
    const o = { ...R, ...L, ...main };
    o.points = Math.max(num(L.points), num(R.points));
    o.played = Math.max(num(L.played), num(R.played));
    o.won = Math.max(num(L.won), num(R.won));
    o.stars = Math.max(num(L.stars), num(R.stars));
    o.bonusHints = Math.max(num(L.bonusHints), num(R.bonusHints));
    o.since = Math.min(num(L.since) || Date.now(), num(R.since) || Date.now());
    o.history = uniq([...(L.history || []), ...(R.history || [])], (h) => (h.ts || '') + '|' + h.t + '|' + h.v).sort((a, b) => num(b.ts) - num(a.ts)).slice(0, 100);
    const sl = obj(L.streak), sr = obj(R.streak), sn = String(sl.last || '') >= String(sr.last || '') ? sl : sr;
    o.streak = { ...sn, best: Math.max(num(sl.best), num(sr.best), num(sn.count)), freeze: Math.max(num(sl.freeze), num(sr.freeze)) };
    o.gdone = [...new Set([...(L.gdone || []), ...(R.gdone || [])])].slice(-200);
    o.owned = orMap(L.owned, R.owned);
    o.prizes = uniq([...(L.prizes || []), ...(R.prizes || [])], (x) => JSON.stringify(x));
    const al = obj(L.ach), ar = obj(R.ach);
    o.ach = { ...ar, ...al, c: maxMap(al.c, ar.c), got: orMap(al.got, ar.got), geo: uniq([...(al.geo || []), ...(ar.geo || [])], (x) => JSON.stringify(x)), dayN: Math.max(num(al.dayN), num(ar.dayN)), day: String(al.day || '') >= String(ar.day || '') ? al.day : ar.day };
    o.wordleDone = String(L.wordleDone || '') >= String(R.wordleDone || '') ? L.wordleDone : R.wordleDone;
    o.settings = L.settings || R.settings; // звук и прочее остаются как на этом телефоне
    o.profile = { ...obj(L.profile === main.profile ? R.profile : L.profile), ...obj(main.profile) };
    return o;
  }

  function start() {
    const KEY = 'uznal-sync:' + (UZ.tgId ? UZ.tgId() : '');
    const meta = (() => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { return {}; } })();
    const keepMeta = () => { try { localStorage.setItem(KEY, JSON.stringify(meta)); } catch (_) {} };
    let base = '', busy = false, pend = false, t = 0, on = false;
    const call = async (body) => {
      base = base || (await UZ.apiBase());
      if (!base) return null;
      const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 10000);
      try { const r = await fetch(base + '/profile', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData: UZ.initData(), ...body }), signal: ac.signal }); return r.ok ? await r.json() : null; }
      catch (_) { return null; } finally { clearTimeout(tm); }
    };
    const apply = (s) => {
      UZ.s = Object.assign(UZ.s, s); orig.call(UZ);
      // перерисовываем только меню и профиль, игру посреди раунда не трогаем
      if (['Main', 'Profile', 'Shop', 'Top', 'Settings', 'Achievements'].includes(UZ.current)) try { UZ.go(UZ.current, UZ.params || {}); } catch (_) {}
    };
    const push = async () => {
      if (!on) return;
      if (busy) { pend = true; return; }
      busy = true;
      const at = meta.mod || Date.now();
      const r = await call({ act: 'put', s: UZ.s, at });
      busy = false;
      if (r && r.ok) {
        if (r.stale && r.s && r.at > (meta.mod || 0)) { meta.mod = r.at; meta.sync = r.at; keepMeta(); apply(r.s); }
        else { meta.sync = r.at; keepMeta(); }
      }
      if (pend) { pend = false; push(); }
    };
    const orig = UZ.save;
    UZ.save = function () { orig.call(UZ); meta.mod = Date.now(); keepMeta(); clearTimeout(t); t = setTimeout(push, 2500); };

    const pull = async () => {
      const r = await call({ act: 'get' });
      if (!r || !r.ok) return false;
      on = true;
      if (!r.s) { meta.mod = meta.mod || Date.now(); keepMeta(); push(); return true; }
      if (!meta.sync) { // первый раз на этом устройстве: объединяем
        apply(merge(UZ.s, r.s)); meta.mod = Date.now(); keepMeta(); push();
      } else if (r.at > (meta.mod || 0)) { // на другом устройстве новее
        apply({ ...r.s, settings: UZ.s.settings }); meta.mod = r.at; meta.sync = r.at; keepMeta();
      } else if ((meta.mod || 0) > r.at) push();
      return true;
    };
    const first = () => pull().then((ok) => { if (!ok) setTimeout(first, 12000); });
    first();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { clearTimeout(t); push(); } else pull(); });
  }
  wait();
})();
