// Новые рамки и баннеры (рисунки в deco/*.svg). Подключается из uz-perf.js.
// Вставляет их сразу после встроенных, перед своими рамками админа (custom),
// и следит, чтобы у игрока осталась надетой та же рамка и тот же баннер, что до вставки.
// Легендарные (r: 4) продаются только за звёзды: у них есть stars и нет price.
(function () {
  var W = window, V = './deco/';
  var fr = function (id, name, r, more, bg) {
    return Object.assign({ id: id, name: name, r: r, fresh: true, w: 5, ring: 'url(' + V + id + '.svg) center/100% 100% no-repeat,' + bg }, more);
  };
  var bn = function (id, name, r, more, bg) {
    return Object.assign({ id: id, name: name, r: r, fresh: true, bg: 'url(' + V + id + '.svg) center/cover no-repeat,' + bg }, more);
  };
  var FR = [
    { id: 'f-hazard', name: 'Осторожно', r: 1, price: 15, w: 4, spin: true, fresh: true,
      ring: 'repeating-conic-gradient(from var(--uzr,0deg),#FACC15 0 9deg,#18181B 9deg 18deg)' },
    fr('f-pizza', 'Пицца', 2, { price: 30 }, '#C2410C'),
    fr('f-donut', 'Пончик', 2, { price: 30 }, '#F472B6'),
    fr('f-web', 'Паутина', 3, { price: 40, glow: '0 0 10px rgba(226,232,240,.22)' }, '#0D1117'),
    fr('f-comic', 'Бабах', 3, { price: 40 }, '#FDE047'),
    fr('f-glitch', 'Глитч', 4, { stars: 50, glow: '0 0 14px rgba(168,85,247,.45)' }, '#05060A'),
    fr('f-garland', 'Гирлянда', 4, { stars: 50, glow: '0 0 14px rgba(251,191,36,.35)' }, '#071A14'),
    fr('f-rope', 'Канат', 1, { nw: 1, price: 15 }, '#CF9A55'),
    fr('f-lime', 'Лайм', 2, { nw: 1, price: 30 }, '#97D42C'),
    fr('f-cubes', 'Кубики', 2, { nw: 1, price: 30 }, '#0E0E11'),
    fr('f-gear', 'Шестерёнка', 2, { nw: 1, price: 30 }, '#48535F'),
    fr('f-scale', 'Чешуя', 3, { nw: 1, price: 60, glow: '0 0 12px rgba(34,197,139,.3)' }, '#052E22'),
    fr('f-frost', 'Иней', 3, { nw: 1, price: 60, glow: '0 0 12px rgba(143,208,245,.32)' }, '#1B79B8'),
    fr('f-stars', 'Звездопад', 4, { nw: 1, stars: 50, glow: '0 0 14px rgba(120,110,255,.42)' }, '#1B2468'),
    fr('f-gems', 'Самоцветы', 4, { nw: 1, stars: 50, glow: '0 0 14px rgba(224,165,38,.4)' }, '#8A5A10')
  ];
  var BN = [
    bn('b-loading', 'Загрузка 99%', 1, { price: 15 }, '#0A0F0D'),
    bn('b-pizza', 'Пицца-дождь', 2, { price: 25 }, '#7F1D1D'),
    bn('b-pixel', '8 бит', 2, { price: 30 }, '#3B82F6'),
    bn('b-web', 'Паутина', 3, { price: 40 }, '#0B1022'),
    bn('b-comic', 'Бабах!', 3, { price: 40 }, '#FACC15'),
    bn('b-glitch', 'Глитч', 4, { stars: 75 }, '#05060A'),
    bn('b-garland', 'Гирлянда', 4, { stars: 75 }, '#0B1130'),
    bn('b-dunes', 'Пустыня', 1, { nw: 1, price: 15 }, '#E0634A'),
    bn('b-light', 'Маяк', 2, { nw: 1, price: 30 }, '#23407F'),
    bn('b-cubes', 'Кубики', 2, { nw: 1, price: 30 }, '#120B22'),
    bn('b-village', 'Снежная деревня', 3, { nw: 1, price: 60 }, '#26407F'),
    bn('b-planet', 'Планета', 3, { nw: 1, price: 60 }, '#241050'),
    bn('b-koi', 'Карпы', 3, { nw: 1, price: 60 }, '#0A4A58'),
    bn('b-gems', 'Самоцветы', 4, { nw: 1, stars: 75 }, '#3A1466'),
    bn('b-road', 'Ночная трасса', 4, { nw: 1, stars: 75 }, '#4A1766')
  ];
  // пока в магазине нет покупки за звёзды, легендарные скрыты (иначе показались бы бесплатными);
  // магазин со звёздами снимет это, выставив UZ.starsShop = true
  function ready(f, n) {
    n = n || 0;
    var U = W.UZ;
    if (U && U.C && U.C.FRAMES && U.C.BANNERS && U.s && U.s.profile && (U.adminCfg || n > 40)) f(U);
    else setTimeout(function () { ready(f, n + 1); }, 40);
  }
  ready(function (UZ) {
    var F = UZ.C.FRAMES, B = UZ.C.BANNERS, p = UZ.s.profile;
    var idOf = function (L, i) { return L[i] && L[i].id; };
    // что надето сейчас, по id: после вставки индексы своих рамок админа сдвинутся
    var want = { f: idOf(F, p.frame), b: idOf(B, p.banner) };
    function put(L, items) {
      var at = L.findIndex(function (x) { return x.custom; });
      if (at < 0) at = L.length;
      var add = items.filter(function (x) { return !L.some(function (y) { return y.id === x.id; }); });
      if (!add.length) return;
      if (!UZ.starsShop) add = add.map(function (x) { return x.stars && !x.price ? Object.assign({}, x, { hidden: true }) : x; });
      L.splice.apply(L, [at, 0].concat(add));
    }
    put(F, FR); put(B, BN);
    function fix() {
      var q = UZ.s.profile, ch = false;
      if (want.f && idOf(F, q.frame) !== want.f) { var i = F.findIndex(function (x) { return x.id === want.f; }); if (i >= 0) { q.frame = i; ch = true; } }
      if (want.b && idOf(B, q.banner) !== want.b) { var j = B.findIndex(function (x) { return x.id === want.b; }); if (j >= 0) { q.banner = j; ch = true; } }
      return ch;
    }
    if (fix()) UZ.save();
    UZ.decoExtra = { frames: FR, banners: BN };
  });
})();
