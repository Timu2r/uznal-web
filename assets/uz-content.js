// База игры от админа: добавленное и скрытое лежит в content.json (и на сервере бота, там свежее).
// Скрипт обычный, не модуль: он загружается раньше игры и подменяет ответы на запросы файлов базы,
// поэтому сами guess.json, memes.txt и другие файлы и их сборщики не меняются.
// Ещё здесь: раз в минуту «я в игре» для настоящего онлайна, подарки от админа и экран блокировки.
(function () {
  var W = window, F = W.fetch.bind(W), CK = 'uz-content', DK = 'uz-gifts-done';
  var empty = { ts: 0, hide: { memes: [], games: [], guess: {}, gsnd: [], places: [] }, guess: {}, gsnd: [], places: [] };
  function norm(c) {
    if (!c || typeof c !== 'object') return null;
    var h = c.hide && typeof c.hide === 'object' ? c.hide : {};
    return { ts: Number(c.ts) || 0, hide: { memes: h.memes || [], games: h.games || [], guess: h.guess || {}, gsnd: h.gsnd || [], places: h.places || [] }, guess: c.guess || {}, gsnd: c.gsnd || [], places: c.places || [] };
  }
  var cache = null;
  try { cache = norm(JSON.parse(localStorage.getItem(CK) || 'null')); } catch (e) { cache = null; }
  function take(c) { c = norm(c); if (c && (!cache || c.ts > cache.ts)) { cache = c; try { localStorage.setItem(CK, JSON.stringify(c)); } catch (e) {} } return cache; }
  var got = F('./content.json?t=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }).then(take);
  // сервер бота отдаёт правки сразу, сайт обновляется через пару минут
  var fromApi = new Promise(function (ok) {
    var n = 0;
    (function wait() {
      var UZ = W.UZ;
      if (UZ && UZ.apiBase) UZ.apiBase().then(function (u) { return u ? F(u + '/content').then(function (r) { return r.ok ? r.json() : null; }) : null; }).then(take).catch(function () {}).then(ok);
      else if (++n < 100) setTimeout(wait, 50); else ok();
    })();
  });
  function ready() { return Promise.race([Promise.all([got, fromApi]), new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { return cache || empty; }); }
  W.UZcontent = { get: function () { return cache || empty; }, take: take, ready: ready };

  function set(a) { var s = {}; (a || []).forEach(function (x) { s[String(x)] = 1; }); return s; }
  function patch(name, text, c) {
    var H = c.hide;
    if (name === 'guess.json') {
      var o = JSON.parse(text);
      Object.keys(o).forEach(function (g) {
        if (!o[g] || !Array.isArray(o[g].items)) return;
        var hid = set(H.guess[g]), add = Array.isArray(c.guess[g]) ? c.guess[g] : [], names = set(add.map(function (x) { return x.n; }));
        o[g].items = o[g].items.filter(function (x) { return !hid[x.n] && !names[x.n]; }).concat(add.filter(function (x) { return !hid[x.n] && x && x.n && Array.isArray(x.v); }));
      });
      return JSON.stringify(o);
    }
    if (name === 'games.txt') { var hg = set(H.games); return text.split('\n').filter(function (l) { return !hg[l.split('|')[0]]; }).join('\n'); }
    if (name === 'games.json') { var hj = set(H.games); return JSON.stringify(JSON.parse(text).filter(function (x) { return !hj[x.id]; })); }
    if (name === 'community.json') {
      var d = JSON.parse(text), hc = set(H.games), hm = set(H.memes);
      if (Array.isArray(d.games)) d.games = d.games.filter(function (x) { return !hc[x.appid]; });
      if (Array.isArray(d.memes)) d.memes = d.memes.filter(function (x) { return !hm[x.name]; });
      return JSON.stringify(d);
    }
    if (name === 'memes.txt') {
      var hx = set(H.memes);
      return text.split('\n').filter(function (l) { var p = l.split('|'); return !(/^[isv]$/.test(p[0]) && hx[p[2]]); }).join('\n');
    }
    if (name === 'gsnd.json') {
      var hs = set(H.gsnd), L = JSON.parse(text).filter(function (x) { return !hs[x.u]; });
      return JSON.stringify(L.concat((c.gsnd || []).filter(function (x) { return x && x.u && !hs[x.u]; })));
    }
    if (name === 'gplaces.json') {
      var g = JSON.parse(text), hp = set(H.places), idx = {};
      (g.maps || []).forEach(function (m, i) { idx[m.img] = i; });
      g.places = (g.places || []).filter(function (p) { return !hp[(p[4] || [])[0]]; });
      (c.places || []).forEach(function (p) { if (p && idx[p.m] !== undefined && !hp[p.imgs[0]]) g.places.push([idx[p.m], p.n, p.x, p.y, p.imgs]); });
      return JSON.stringify(g);
    }
    return text;
  }
  var RE = /^(?:\.\/|\/uznal-web\/)?(guess\.json|games\.json|games\.txt|community\.json|memes\.txt|gsnd\.json|gplaces\.json)(\?|$)/;
  W.fetch = function (input, init) {
    if (init && init.uzRaw) { var i2 = {}; for (var k in init) if (k !== 'uzRaw') i2[k] = init[k]; return F(input, i2); }
    var url = typeof input === 'string' ? input : (input && input.url) || '', m = url.match(RE);
    if (!m) return F(input, init);
    return F(input, init).then(function (res) {
      if (!res.ok) return res;
      return ready().then(function (c) {
        if (!c || !c.ts) return res;
        return res.clone().text().then(function (t) {
          try { return new Response(patch(m[1], t, c), { status: 200, headers: { 'Content-Type': /\.json$/.test(m[1]) ? 'application/json' : 'text/plain' } }); }
          catch (e) { return res; }
        });
      });
    });
  };

  // ---------- онлайн, подарки от админа, блокировка
  var acks = [], done = [];
  try { done = JSON.parse(localStorage.getItem(DK) || '[]'); } catch (e) { done = []; }
  function toast(t) {
    var d = document.createElement('div');
    d.setAttribute('role', 'status');
    d.textContent = t;
    d.style.cssText = 'position:fixed;left:50%;top:calc(14px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9999;max-width:calc(100% - 40px);padding:11px 16px;border-radius:14px;background:#FFFFFF;color:#000000;font:600 13px Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5)';
    document.body.appendChild(d);
    setTimeout(function () { d.remove(); }, 3200);
  }
  function banScreen() {
    if (document.getElementById('uz-ban')) return;
    var d = document.createElement('div');
    d.id = 'uz-ban';
    d.style.cssText = 'position:fixed;inset:0;z-index:10000;background:#000000;color:#FFFFFF;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;font-family:Inter,system-ui,sans-serif';
    d.innerHTML = '<div style="font-family:\'Exo 2\',sans-serif;font-style:italic;font-weight:900;font-size:26px;text-transform:uppercase">Доступ закрыт</div><div style="font-size:15px;color:#98989F;max-width:300px;line-height:1.4">Тебя заблокировали в «Узнал?». Если это ошибка, напиши в поддержку игры.</div>';
    document.body.appendChild(d);
  }
  var NAMES = { points: 'очков', stars: 'Stars', uzy: 'узов' };
  function apply(L) {
    var UZ = W.UZ; if (!UZ || !UZ.s) return;
    var S = UZ.s, msg = [], refresh = false;
    L.forEach(function (g) {
      if (!g || !g.g) return;
      if (done.indexOf(g.g) >= 0) { acks.push(g.g); return; }
      var add = g.op !== 'take', n = Math.max(0, Math.floor(Number(g.n) || 0)), refs = g.refs || (g.ref ? [g.ref] : []), many = refs.length > 1 ? ' (' + refs.length + ')' : '';
      // сервер уже положил это в профиль, а профиль пришёл с сервера: второй раз не применяем, только показываем
      S.gdone = Array.isArray(S.gdone) ? S.gdone : [];
      var was = S.gdone.indexOf(g.g) >= 0;
      try {
        if (g.what === 'frame' || g.what === 'banner') {
          S.owned = Object.assign({}, S.owned);
          var list = g.what === 'frame' ? UZ.C.FRAMES : UZ.C.BANNERS, pr = S.profile || {};
          if (!was) refs.forEach(function (ref) {
            if (add) { S.owned[ref] = true; return; }
            delete S.owned[ref];
            var at = list.findIndex(function (x) { return x.id === ref; });
            if (at >= 0 && pr[g.what] === at) pr[g.what] = 0;
          });
          msg.push((add ? 'Тебе выдали ' : 'Убрали ') + (many ? (g.what === 'frame' ? 'рамки' : 'баннеры') + many : g.what === 'frame' ? 'рамку' : 'баннер'));
        } else if (g.what === 'ach') {
          S.ach = S.ach || { c: {}, got: {} };
          if (!was) {
            S.ach.got = S.ach.got || {}; S.ach.c = S.ach.c || {};
            refs.forEach(function (ref) { if (add) S.ach.got[ref] = S.ach.got[ref] || Date.now(); else delete S.ach.got[ref]; });
            if (!add && g.cap) Object.keys(g.cap).forEach(function (k) { if ((S.ach.c[k] || 0) > g.cap[k]) S.ach.c[k] = g.cap[k]; });
          }
          msg.push(many ? (add ? 'Новые достижения от админа' : 'Админ убрал достижения') + many : add ? 'Новое достижение от админа' : 'Админ убрал достижение');
        } else if (g.what === 'points') {
          // сначала отмечаем номер, потом меняем очки: счёт уходит на сервер вместе с отметкой
          if (!was) { S.gdone.push(g.g); was = true; if (UZ.addPoints) UZ.addPoints(add ? n : -n, 'Админ', add ? 'начислено' : 'списано'); }
          msg.push((add ? '+' : '−') + n + ' ' + NAMES.points);
        } else if ((g.what === 'stars' || g.what === 'uzy') && g.srv) {
          // узы и звёзды уже на сервере, просто обновляем кошелёк
          refresh = true;
          msg.push((add ? '+' : '−') + n + ' ' + NAMES[g.what]);
        } else if (g.what === 'stars') {
          var st0 = S.stars || 0; S.stars = add ? st0 + n : Math.max(0, st0 - n);
          if (UZ.starsLog) UZ.starsLog(S.stars - st0, add ? 'Начислено админом' : 'Списано админом');
          msg.push((add ? '+' : '−') + n + ' ' + NAMES.stars);
        } else if (g.what === 'uzy') {
          // узы: если игра уже умеет их считать, через неё, иначе просто баланс
          if (typeof UZ.uzyAdd === 'function') UZ.uzyAdd(add ? n : -n, add ? 'Начислено админом' : 'Списано админом');
          else S.uzy = add ? (S.uzy || 0) + n : Math.max(0, (S.uzy || 0) - n);
          msg.push((add ? '+' : '−') + n + ' ' + NAMES.uzy);
        } else if (g.what === 'nick' && g.t) {
          if (!was) { S.profile = S.profile || {}; S.profile.nick = String(g.t).slice(0, 24); }
          msg.push('Админ поменял тебе имя');
        }
      } catch (e) { return; }
      if (S.gdone.indexOf(g.g) < 0) S.gdone.push(g.g);
      S.gdone = S.gdone.slice(-200);
      done.push(g.g); acks.push(g.g);
    });
    done = done.slice(-300);
    try { localStorage.setItem(DK, JSON.stringify(done)); } catch (e) {}
    if (refresh && UZ.eco && UZ.eco.refresh) try { UZ.eco.refresh(); } catch (e) {}
    if (msg.length) { if (UZ.save) UZ.save(); if (UZ.ping) try { UZ.ping(); } catch (e) {} toast(msg.join(', ')); }
  }
  // заместитель админа: права приходят с сервера, он же их проверяет при каждом действии
  var AK = 'uz-adm';
  function role(p, main) {
    var UZ = W.UZ; if (!UZ) return;
    var a = Array.isArray(p) ? { p: p, main: !!main } : null, was = JSON.stringify(UZ.adm || null);
    UZ.adm = a;
    try { if (a) localStorage.setItem(AK, JSON.stringify(a)); else localStorage.removeItem(AK); } catch (e) {}
    if (!UZ._isAdm0) { UZ._isAdm0 = UZ.isAdmin; UZ.isAdmin = function () { return UZ._isAdm0.call(UZ) || !!UZ.adm; }; }
    if (was !== JSON.stringify(a) && UZ.current === 'Profile' && UZ.go) try { UZ.go('Profile', UZ.params || {}); } catch (e) {}
  }
  (function early() { if (W.UZ && W.UZ.isAdmin) { var a = null; try { a = JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) {} role(a && a.p, a && a.main); } else setTimeout(early, 40); })();
  var busy = false;
  function hb() {
    var UZ = W.UZ;
    if (busy || document.hidden || !UZ || !UZ.apiBase || !UZ.initData || !UZ.initData()) return Promise.resolve();
    busy = true;
    return UZ.apiBase().then(function (u) {
      if (!u) return;
      var a = acks.slice();
      return F(u + '/hb', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ initData: UZ.initData(), ack: a }) })
        .then(function (r) { return r.json(); })
        .then(function (j) { if (j && j.ok) role(j.adm, j.main); acks = acks.filter(function (x) { return a.indexOf(x) < 0; }); if (j && j.banned) banScreen(); else if (j && Array.isArray(j.gifts) && j.gifts.length) { apply(j.gifts); if (acks.length) setTimeout(hb, 800); } });
    }).catch(function () {}).then(function () { busy = false; });
  }
  W.UZhb = hb;
  (function start() { if (W.UZ && W.UZ.s && W.UZ.apiBase) { setTimeout(hb, 1500); setInterval(hb, 45000); document.addEventListener('visibilitychange', function () { if (!document.hidden) hb(); }); } else setTimeout(start, 200); })();
})();
