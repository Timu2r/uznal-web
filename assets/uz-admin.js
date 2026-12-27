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
    // достижения: стандартные можно скрыть, свои добавляются в конец; исходный список запоминаем один раз
    var ACH0 = null;
    UZ.achBase = function () { return ACH0 || UZ.C.ACH.slice(); };
    function applyAch() {
      var A = UZ.C.ACH; if (!A) return;
      if (!ACH0) ACH0 = A.filter(function (a) { return !a.custom; });
      var hide = {}; (cfg.achHide || []).forEach(function (id) { hide[id] = 1; });
      var icon0 = (ACH0[0] && ACH0[0].icon) || '';
      var list = ACH0.filter(function (a) { return !hide[a.id]; }).concat((cfg.ach || []).map(function (a) {
        return { id: a.id, name: a.name, desc: a.desc || '', key: a.key, need: Math.max(1, Number(a.need) || 1), tier: Math.max(0, Math.min(3, Number(a.tier) || 0)), hue: a.hue || '#2DD4BF', icon: a.icon || icon0, hidden: !!a.hidden, custom: true };
      }));
      A.length = 0; list.forEach(function (a) { A.push(a); });
    }
    function apply() {
      try { applyAch(); } catch (e) {}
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
    // файл для базы: картинка, звук или видео уходит на сервер бота, он кладёт его на сайт
    UZ.adminUpload = function (file, to) {
      function send(blob) {
        return UZ.apiBase(true).then(function (u) {
          if (!u) throw new Error('Сервер бота не отвечает. Проверь, что он запущен');
          if (!UZ.initData()) throw new Error('Открой игру в Telegram');
          if (blob.size > 20 * 1024 * 1024) throw new Error('Файл больше 20 МБ');
          return fetch(u + '/admin-media' + (to === 'community' ? '?to=community' : ''), { method: 'POST', headers: { 'Content-Type': blob.type || 'application/octet-stream', 'X-Init-Data': UZ.initData() }, body: blob })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || !j.ok) throw new Error(j.error || ('Ошибка ' + r.status)); return j; }); });
        });
      }
      // большие картинки уменьшаем до 1600 точек, чтобы игра грузилась быстро
      if (/^image\/(jpeg|png|webp)$/.test(file.type) && file.size > 1.5 * 1024 * 1024) {
        return new Promise(function (ok) {
          var im = new Image(), url = URL.createObjectURL(file);
          im.onload = function () { var k = Math.min(1, 1600 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); c.toBlob(function (b) { ok(b || file); }, 'image/webp', 0.88); };
          im.onerror = function () { URL.revokeObjectURL(url); ok(file); };
          im.src = url;
        }).then(send);
      }
      return send(file);
    };
    UZ.adminSaveCfg = function (c) {
      return UZ.adminPost('/admin-cfg', { cfg: c }).then(function (j) { take(j.cfg); return j; });
    };
  });
})();
