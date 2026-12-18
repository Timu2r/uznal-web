// Настройки админа для всех игроков: шансы рулетки, свои рамки и баннеры.
// Берутся из admin.json на сайте и с сервера бота (что новее), админ сохраняет их через сервер бота.
(function () {
  var W = window, KEY = 'uznal-admin-cfg';
  function ready(f) { if (W.UZ && W.UZ.C && W.UZ.C.FRAMES) f(W.UZ); else setTimeout(function () { ready(f); }, 40); }
  ready(function (UZ) {
    var cfg = { ts: 0, odds: {}, frames: [], banners: [] };
    try { var c0 = JSON.parse(localStorage.getItem(KEY) || 'null'); if (c0 && c0.ts) cfg = c0; } catch (e) {}
    var weak = null;
    // слабый телефон: мало памяти или ядер, тогда тяжёлые анимации выключаются
    UZ.weakDevice = function () {
      if (weak === null) { var n = navigator, m = n.deviceMemory || 8, c = n.hardwareConcurrency || 8; weak = m <= 4 || c <= 4; }
      return weak;
    };
    function rgba(h, a) { return 'rgba(' + [1, 3, 5].map(function (k) { return parseInt(h.slice(k, k + 2), 16); }).join(',') + ',' + a + ')'; }
    function img(d) { return 'url(./' + d.img + ') ' + d.x + '% ' + d.y + '%/' + d.scale + '% auto no-repeat'; }
    UZ.frameOf = function (d) {
      return { id: d.id, name: d.name, r: d.r, price: d.price || undefined, free: !d.price, hidden: d.hidden, custom: true, w: d.w,
        ring: d.img ? img(d) + ',' + d.c1 : 'conic-gradient(from 200deg,' + d.c1 + ',' + d.c2 + ',' + d.c1 + ')',
        glow: d.glow ? '0 0 14px ' + rgba(d.c1, 0.45) : undefined, spin: d.spin };
    };
    UZ.bannerOf = function (d) {
      return { id: d.id, name: d.name, r: d.r, price: d.price || undefined, free: !d.price, hidden: d.hidden, custom: true, tile: d.c1,
        bg: d.img ? img(d) + ',' + d.c2 : 'linear-gradient(120deg,' + d.c1 + ',' + d.c2 + ')' };
    };
    function apply() {
      var F = UZ.C.FRAMES, B = UZ.C.BANNERS, i;
      for (i = F.length - 1; i >= 0; i--) if (F[i].custom) F.splice(i, 1);
      for (i = B.length - 1; i >= 0; i--) if (B[i].custom) B.splice(i, 1);
      (cfg.frames || []).forEach(function (d) { F.push(UZ.frameOf(d)); });
      (cfg.banners || []).forEach(function (d) { B.push(UZ.bannerOf(d)); });
    }
    function take(c) {
      if (!c || !c.ts || c.ts <= (cfg.ts || 0)) return false;
      cfg = c; try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
      apply(); return true;
    }
    UZ.adminCfg = function () { return cfg; };
    // шансы рулетки админа хранятся только на его телефоне и действуют только у него
    var OK = 'uznal-admin-odds';
    UZ.localOdds = function (o) {
      if (o === undefined) { try { return JSON.parse(localStorage.getItem(OK) || 'null'); } catch (e) { return null; } }
      try { if (o) localStorage.setItem(OK, JSON.stringify(o)); else localStorage.removeItem(OK); } catch (e) {}
      return o;
    };
    UZ.oddsNow = function () { return UZ.localOdds() || cfg.odds || {}; };
    apply();
    fetch('./admin.json', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).then(take).catch(function () {});
    UZ.apiBase().then(function (u) { return u ? fetch(u + '/admin-cfg').then(function (r) { return r.ok ? r.json() : null; }) : null; }).then(take).catch(function () {});
    // запрос админа к серверу бота
    UZ.adminPost = function (path, body) {
      return UZ.apiBase(true).then(function (u) {
        if (!u) throw new Error('Сервер бота не отвечает. Проверь, что он запущен');
        if (!UZ.initData()) throw new Error('Открой игру в Telegram');
        body.initData = UZ.initData();
        return fetch(u + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ('Ошибка ' + r.status)); return j; }); });
      });
    };
    UZ.adminSaveCfg = function (c) {
      return UZ.adminPost('/admin-cfg', { cfg: c }).then(function (j) { take(j.cfg); return j; });
    };
  });
})();
