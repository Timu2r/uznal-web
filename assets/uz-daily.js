// Ежедневный подарок: 7 дней по кругу. День, награду и время до следующей считает сервер по Москве, часы телефона не участвуют
(function () {
  'use strict';
  var W = window, D = document, EX = 'italic 900 ', FF = '"Exo 2",sans-serif', end = 0, lastW = null, shown = false, busy = false, won = null;
  var E = function () { return W.UZ && W.UZ.eco; }, V = function () { var e = E(); return e && e.w && e.w.daily; };
  var LOOK = { h: ['#8A6A0C', '#2B2106'], f: ['#2474B0', '#0B2338'], uz: ['#0F8577', '#052B27'], d: ['#7A35B8', '#230E3A'] };
  var hintW = function (n) { return n === 1 ? 'подсказка' : 'подсказки'; };
  function label(t, n) { return t === 'h' ? n + ' ' + hintW(n) : t === 'f' ? 'Заморозка' : t === 'uz' ? n + ' уз' : 'Украшение'; }
  function art(t, n) {
    if (t === 'd') return '<i class="uzd-fr" style="background-image:url(./deco/f-cubes.svg)"><u>?</u></i>';
    return '<img src="./pz/' + (t === 'h' ? 'hint' + Math.min(3, n) : t === 'f' ? 'ice1' : 'uz' + (n < 20 ? 1 : 3)) + '.webp" alt="">';
  }
  function clock() { var s = Math.max(0, Math.round((end - performance.now()) / 1000)), z = function (x) { return (x < 10 ? '0' : '') + x; }; return Math.floor(s / 3600) + ':' + z(Math.floor(s / 60) % 60) + ':' + z(s % 60); }
  function html(sheet) {
    var v = V(); if (!v) return '';
    var cells = v.list.map(function (x, i) {
      var d = i + 1, done = d < v.n || (d === v.n && v.got), now = d === v.n && !v.got, big = d === 7, L = LOOK[x[0]];
      return '<div class="uzd-c' + (big ? ' big' : '') + (done ? ' done' : '') + (now ? ' now' : '') + '" style="background:linear-gradient(160deg,' + L[0] + ',' + L[1] + ')" aria-label="День ' + d + ', ' + label(x[0], x[1]) + (done ? ', получено' : now ? ', можно забрать' : '') + '">'
        + '<span class="uzd-a" aria-hidden="true">' + (big && W.UZP && W.UZP.rain ? W.UZP.rain(14, 104, 1) : art(x[0], x[1])) + '</span><b>' + (big ? '7-й день' : d) + '</b>' + (big ? '<strong>35<s>?</s></strong><em>Крутка рулетки</em>' : '<em>' + label(x[0], x[1]) + '</em>')
        + (done ? '<svg class="uzd-ok" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.500 12.500l5 5 10-11"/></svg>' : '') + '</div>';
    }).join('');
    var x = v.list[v.n - 1];
    return '<div class="uzd-h"><div>Подарок<br>дня</div><span>' + (v.got ? 'Следующий через<b data-uzd-t>' + clock() + '</b>' : 'День<b>' + v.n + ' из 7</b>') + '</span></div>'
      + '<div class="uzd-g">' + cells + '</div>'
      + (v.got ? (sheet ? '<button class="uzd-b off" data-uzd-x>' + (won ? 'Отлично' : 'Закрыть') + '</button>' : '') : '<button class="uzd-b" data-uzd-go' + (busy ? ' disabled' : '') + '>' + (busy ? 'Секунду…' : 'Забрать: ' + (x[0] === 'd' ? 'украшение' : x[0] === 'f' ? 'заморозку' : x[0] === 'h' && x[1] === 1 ? '1 подсказку' : label(x[0], x[1]))) + '</button>')
      + '<div class="uzd-n">' + (won && sheet ? won : v.got ? 'Новый подарок каждую ночь в 00:00 по Москве' : 'Пропустишь день, начнёшь с первого') + '</div>';
  }
  var views = new Set();
  function draw() { views.forEach(function (f) { f(); }); }
  function decoName(id) { var C = W.UZ.C || {}, f = (C.FRAMES || []).find(function (x) { return x.id === id; }), b = !f && (C.BANNERS || []).find(function (x) { return x.id === id; }); return f ? 'Рамка «' + f.name + '»' : b ? 'Баннер «' + b.name + '»' : 'Украшение'; }
  async function claim() {
    if (busy) return; busy = true; draw();
    var j = await E().daily(); busy = false;
    if (!j.ok) { if (W.UZ.vibrate) W.UZ.vibrate('error'); if (W.uzToast) W.uzToast(j.error || 'Не получилось, попробуй ещё раз'); return draw(); }
    if (j.gift) {
      if (W.UZ.vibrate) W.UZ.vibrate('success'); var g = j.gift;
      won = g.t === 'd' ? decoName(g.deco) + ' уже у тебя, надеть можно в профиле' : g.t === 'f' ? 'Заморозка спасёт серию, если пропустишь день игры' : '+' + label(g.t, g.n) + (g.t === 'uz' && g.n === 35 ? ', беги крутить рулетку' : '');
      if (W.uzToast && !D.getElementById('uz-daily')) W.uzToast(won);
    }
    draw();
  }
  function mount(el, sheet) {
    var last = '', f = function () { if (!el.isConnected) return views.delete(f); var h = html(sheet), k = h.replace(/<b data-uzd-t>[^<]*/, ''); if (k !== last) { last = k; el.innerHTML = h; } };
    el.classList.add('uzd'); el.addEventListener('click', function (e) { if (e.target.closest('[data-uzd-go]')) claim(); });
    views.add(f); f();
  }
  function open() {
    if (!V() || D.getElementById('uz-daily')) return; won = null;
    var box = D.createElement('div'); box.id = 'uz-daily'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Подарок дня');
    box.innerHTML = '<div class="uzd-s"><button class="uzd-x" data-uzd-x aria-label="Закрыть"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button><div></div></div>';
    D.body.append(box); mount(box.firstChild.lastChild, true);
    box.addEventListener('click', function (e) { if (e.target === box || e.target.closest('[data-uzd-x]')) box.remove(); });
  }
  W.UZD = { mount: mount, open: open };
  // сам открывается один раз за вход, когда игрок спокойно стоит на главной и подарок ещё не забран
  var calm = 0;
  setInterval(function () {
    var e = E(), v = V();
    if (v && e.w !== lastW) { lastW = e.w; end = performance.now() + v.left; draw(); }
    D.querySelectorAll('[data-uzd-t]').forEach(function (x) { x.textContent = clock(); });
    if (v && end && performance.now() > end + 1500) { end = performance.now() + 60000; e.refresh(); }
    var ok = v && !v.got && !shown && !D.hidden && W.UZ.s.played > 0 && D.querySelector('[data-uz-root="Main"]') && !D.querySelector('[aria-modal="true"]');
    calm = ok ? calm + 1 : 0;
    if (calm === 2) { shown = true; open(); }
  }, 1000);
  var css = D.createElement('style');
  css.textContent = '#uz-daily{position:fixed;inset:0;z-index:99990;background:rgba(3,5,6,.78);display:flex;align-items:flex-end;justify-content:center;animation:uzdF .2s}.uzd-s{position:relative;width:100%;max-width:430px;box-sizing:border-box;border-radius:30px 30px 0 0;background:#141416;padding:22px 18px calc(18px + var(--tg-safe-area-inset-bottom,0px));animation:uzdU .32s cubic-bezier(.2,.8,.2,1)}@keyframes uzdF{from{opacity:0}}@keyframes uzdU{from{transform:translateY(60%)}}' +
    '.uzd-x{position:absolute;right:16px;top:-52px;width:40px;height:40px;border-radius:50%;border:0;padding:0;background:#2C2C2E;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}' +
    '.uzd{color:#fff;font-family:-apple-system,Inter,system-ui,sans-serif}.uzd-h{display:flex;align-items:flex-end;justify-content:space-between}.uzd-h div{font:' + EX + '30px/.98 ' + FF + ';text-transform:uppercase}.uzd-h span{text-align:right;font-size:13px;color:#A6A6AD}.uzd-h b{display:block;margin-top:2px;font:' + EX + '21px/1 ' + FF + ';color:#fff;font-variant-numeric:tabular-nums}' +
    '.uzd-g{margin-top:14px;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}.uzd-c{position:relative;height:104px;border-radius:20px;overflow:hidden;isolation:isolate}.uzd-c.big{grid-column:span 2}.uzd-c>b{position:absolute;left:10px;top:9px;font:' + EX + '15px/1 ' + FF + ';text-transform:uppercase}.uzd-c>em{position:absolute;left:4px;right:4px;bottom:9px;text-align:center;font:600 min(11px,2.8vw)/1.1 -apple-system,Inter,system-ui,sans-serif;white-space:nowrap}.uzd-c.big>em{left:12px;text-align:left;font-size:13px}' +
    '.uzd-c strong{position:absolute;left:11px;bottom:27px;font:' + EX + '44px/.9 ' + FF + '}.uzd-c s{text-decoration:none;color:#2DD4BF}.uzd-a{position:absolute;inset:0;z-index:-1}.uzd-a img{position:absolute;left:50%;top:3px;width:104px;height:auto;transform:translateX(-50%)}.uzd-fr{position:absolute;left:50%;top:46%;width:54px;height:54px;margin:-27px;background-size:cover;border-radius:50%}.uzd-fr u{position:absolute;inset:9%;border-radius:50%;background:#1D0B31;display:flex;align-items:center;justify-content:center;font:' + EX + '24px/1 ' + FF + ';text-decoration:none;color:#fff}' +
    '.uzd-c.now{box-shadow:0 0 0 3px #fff}.uzd-c.done .uzd-a,.uzd-c.done strong{opacity:.22}.uzd-c.done{filter:saturate(.55)}.uzd-ok{position:absolute;left:50%;top:45%;margin:-13px}' +
    '.uzd-b{margin-top:14px;width:100%;height:56px;border:0;border-radius:28px;background:#2DD4BF;color:#03211D;font:' + EX + '17px/1 ' + FF + ';text-transform:uppercase;cursor:pointer}.uzd-b.off{background:#2C2C2E;color:#fff}.uzd-b:active{transform:scale(.98)}.uzd-n{margin-top:11px;text-align:center;font-size:13px;line-height:1.35;color:#A6A6AD}@media(prefers-reduced-motion:reduce){#uz-daily,.uzd-s{animation:none}}';
  D.head.appendChild(css);
})();
