// Карусель на главной: рулетка, приложение, ТикТок, канал, магазин. Листается сама и пальцем, по кругу
(function () {
  'use strict';
  var W = window, D = document, GO = function (n) { return function () { W.UZ.go(n); }; };
  // адреса ТикТока и канала Тимур вписывает сам: админка, вкладка «Карусель»
  function link(k) { return function () { var U = W.UZ, L = (U.adminCfg && U.adminCfg().links) || {}, u = L[k]; if (u) return open(u); if (U.isAdmin && U.isAdmin()) return U.go('Admin', { tab: 9 }); if (W.uzToast) W.uzToast('Скоро откроем'); }; }
  function open(u) { var T = W.Telegram && W.Telegram.WebApp; if (/^https:\/\/t\.me\//.test(u) && T && T.openTelegramLink && T.initData) T.openTelegramLink(u); else if (T && T.openLink && (T.initData || W.UzNative)) T.openLink(u); else W.open(u, '_blank'); }
  // лента рулетки: те же плитки призов, что и в самой рулетке
  var twice = function (h) { return h + h; }, bad = ' onerror="this.parentNode.remove()"';
  function reel() {
    var pz = function (n, c) { return '<b style="background:' + c + '"><img src="./pz/' + n + '.webp" alt=""></b>'; };
    return '<span class="prl"><span>' + twice(pz('star', '#2E2408') + pz('uz3', '#0B2C29') + pz('hint3', '#2A2510') + pz('star', '#2E2408') + pz('ice1', '#10263A') + pz('uz1', '#0B2C29') + pz('hint1', '#2A2510')) + '</span></span><span class="prm"></span>';
  }
  // логотип площадки Тимур загружает в админке, рядом всегда стоит наш. Первые две загрузки были нашим же логотипом, их пропускаем
  function pair(k) {
    var U = W.UZ, L = (U.adminCfg && U.adminCfg().links) || {}, p = L[k + 'Img']; if (/my9624to8l6|my962a4dfw2/.test(p || '')) p = '';
    return '<span class="plg">' + (p ? '<img src="./' + p + '" alt="" onerror="this.nextSibling.remove();this.remove()"><s>×</s>' : '') + '<b>У<u>?</u></b></span>';
  }
  function nick(k, d) { var U = W.UZ, L = (U.adminCfg && U.adminCfg().links) || {}, m = /(?:tiktok\.com\/@|t\.me\/)([\w.]{2,40})/i.exec(L[k] || ''); return m ? '@' + m[1] : d; }
  var ring = function (n, s, x, y, d) { return '<i class="pfr" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * .42) + 'px;right:' + x + 'px;top:' + y + ';--d:' + d + 's;background-image:url(./deco/' + n + '.svg)"><u>?</u></i>'; };
  // Новый год: 1 января в 00:00 по Москве новый сезон, 31 декабря и 1 января звёзды выпадают чаще (economy.ts, LUCK)
  var NY = Date.UTC(2026, 11, 31, 21), DAY = 86400000;
  function clock() { var s = Math.max(0, Math.floor((NY - Date.now()) / 1000)), z = function (n) { return (n < 10 ? '0' : '') + n; }; return s ? [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map(function (v) { return '<b>' + z(v) + '</b>'; }).join('<i>:</i>') : '<b>2027</b>'; }
  setInterval(function () { if (D.hidden) return; D.querySelectorAll('.pny').forEach(function (e) { var h = clock(); if (e.innerHTML !== h) e.innerHTML = h; }); }, 1000);
  var snow = Array.from({ length: 16 }, function (_, i) { return '<u style="left:' + (i * 61 % 100) + '%;width:' + (2 + i % 3) + 'px;height:' + (2 + i % 3) + 'px;opacity:' + (.35 + i % 4 * .15) + ';animation-duration:' + (5 + i % 5) + 's;animation-delay:-' + (i * 1.7 % 9).toFixed(1) + 's"></u>'; }).join('');
  function list() {
    var A = [{ a: '#0E2A2D', b: '#0A1416', t: 'Рулетка', s: 'Звёзды, рамки, подсказки', h: reel(), go: GO('Prizes') }];
    var now = Date.now();
    if (now < NY + DAY) A.unshift({ a: '#173C86', b: '#070F2B', t: now < NY ? 'Новый год' : 'С Новым годом', s: now < NY - DAY ? 'С 31 декабря звёзды выпадают чаще' : 'Звёзды в рулетке выпадают чаще', h: '<span class="psn">' + snow + '</span><span class="pny">' + clock() + '</span>', go: GO('Prizes') });
    // задания прячем, когда всё выполнено
    var E = W.UZ.eco, K = E && E.w && E.w.tasks; if (!W.UzNative || K) if (!K || !(K.tgOk && K.ttOk && K.n >= K.ref.length)) A.push({ a: '#0F5C52', b: '#071A17', t: 'Задания', s: 'Узы на рулетку бесплатно', h: '<span class="ptk"><b>35</b><b>50</b><b>200</b></span>', go: GO('Tasks') });
    A.push({ a: '#000000', b: '#000000', t: 'ТикТок', s: nick('tt', 'Наши видео'), big: 1, h: pair('tt'), go: link('tt') });
    A.push({ a: '#2A9FE0', b: '#1470AE', t: 'Телеграм', s: nick('tg', 'Наш канал'), big: 1, go: link('tg'), h: pair('tg') });
    if (!W.UzNative) A.push({ a: '#1E5B2B', b: '#07180B', t: 'Приложение', s: 'Android, работает без сети', go: function () { open('https://t.me/uznal_game?start=app'); }, h: '<span class="pp" style="right:98px;transform:rotate(-8deg)"><img src="./pr/s1.webp" alt=""></span><span class="pp" style="right:20px;transform:rotate(7deg)"><img src="./pr/s2.webp" alt=""></span>' });
    A.push({ a: '#3B1D66', b: '#120820', t: 'Магазин', s: 'Подарки Телеграма, рамки, баннеры', go: GO('Shop'), h: '<i class="pbn" style="background-image:url(./deco/b-koi.svg)"></i>' + '<img class="pgf" src="./gifts/bear.webp" alt="" style="right:14px;top:9px">' + ring('f-cubes', 40, 80, '16px', -1.4) + '<img class="pgf" src="./gifts/heart.webp" alt="" style="right:128px;top:12px;width:42px;height:42px">' });
    return A;
  }
  // el живёт отдельно от разметки экрана, поэтому перерисовка главной его не трогает
  function make() {
    var S = list(), el = D.createElement('div'), n = S.length, i = 0, tm = 0, held = false; el.className = 'uz-pr';
    var card = function (s, k) { return '<button class="prc' + (s.big ? ' prb' : '') + '" data-k="' + k + '" style="--a:' + s.a + ';--b:' + s.b + '"' + (k >= n ? ' tabindex="-1" aria-hidden="true"' : '') + '><span class="pra" aria-hidden="true">' + s.h + '</span><strong>' + s.t + '</strong>' + (s.s ? '<em>' + s.s + '</em>' : '') + '</button>'; };
    el.innerHTML = '<div class="prs">' + S.concat(n > 1 ? [S[0]] : []).map(card).join('') + '</div><div class="prd" aria-hidden="true">' + S.map(function () { return '<i></i>'; }).join('') + '</div>';
    var sc = el.firstChild, dots = el.lastChild.children, w = function () { return sc.clientWidth + 8; };
    var mark = function () { for (var q = 0; q < n; q++) dots[q].className = q === i % n ? 'on' : ''; };
    var to = function (k, smooth) { sc.scrollTo({ left: k * w(), behavior: smooth ? 'smooth' : 'instant' }); };
    var plan = function () { clearTimeout(tm); if (n < 2) return; tm = setTimeout(function () { if (el.isConnected && !held && !D.hidden && !D.documentElement.classList.contains('uz-lock')) to(i + 1, true); plan(); }, 4500); };
    sc.addEventListener('scroll', function () { var k = Math.round(sc.scrollLeft / w()); if (sc.scrollLeft >= n * w() - 1) { to(0); k = 0; } if (k !== i) { i = k; mark(); } }, { passive: true });
    var hold = function (v) { return function () { held = v; if (!v) plan(); }; };
    sc.addEventListener('touchstart', hold(true), { passive: true }); sc.addEventListener('touchend', hold(false), { passive: true }); sc.addEventListener('touchcancel', hold(false), { passive: true });
    sc.addEventListener('click', function (e) { var b = e.target.closest('[data-k]'); if (!b) return; if (W.UZ.vibrate) W.UZ.vibrate(); S[+b.dataset.k % n].go(); });
    el.back = function () { to(i); mark(); plan(); }; el.stop = function () { clearTimeout(tm); }; mark(); return el;
  }
  W.UZP = { make: make, open: open };
  var css = D.createElement('style');
  css.textContent = '.uz-pr{position:relative;height:100%}.prs{display:flex;gap:8px;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:16px;overscroll-behavior-x:contain}.prs::-webkit-scrollbar{display:none}' +
    '.prc{position:relative;flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;box-sizing:border-box;padding:0 14px 10px;border:0;border-radius:16px;background:linear-gradient(120deg,var(--a),var(--b));color:#fff;text-align:left;font-family:inherit;display:flex;flex-direction:column;justify-content:flex-end;cursor:pointer;isolation:isolate}' +
    '.prc strong{position:relative;font:italic 900 18px/1.05 "Exo 2",sans-serif;text-transform:uppercase;text-shadow:0 2px 10px rgba(0,0,0,.5)}.prc em{position:relative;margin-top:2px;max-width:50%;font:400 12px/1.25 Inter,system-ui,sans-serif;color:#D1D6D8;text-shadow:0 1px 6px rgba(0,0,0,.6)}' +
    '.prc.prb{justify-content:center;padding-bottom:0}.prb strong{font-size:26px}' +
    '.pra{position:absolute;inset:0;z-index:-1;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.13)}.pra img{-webkit-user-drag:none}' +
    '.prl{position:absolute;right:0;top:0;bottom:0;width:66%;overflow:hidden;display:flex;align-items:center;-webkit-mask-image:linear-gradient(90deg,transparent,#000 46%);mask-image:linear-gradient(90deg,transparent,#000 46%)}.prl>span{display:flex;animation:prl 26s linear infinite;will-change:transform}@keyframes prl{to{transform:translateX(-50%)}}.prl b{position:relative;flex:none;width:52px;height:52px;margin-right:6px;border-radius:13px;overflow:hidden;background:#1C1C1E}.prl img{position:absolute;left:-10%;top:-4%;width:120%;height:auto}.prl .fu{left:0;top:0;width:100%;height:100%;object-fit:cover}' +
    '.prm{position:absolute;right:30%;top:0;bottom:0;width:2px;background:#2DD4BF}.prm:before{content:"";position:absolute;left:-5px;top:0;border:6px solid transparent;border-bottom:0;border-top:7px solid #2DD4BF}.plg{position:absolute;right:12px;top:0;bottom:0;display:flex;align-items:center;gap:8px}.plg img,.plg b{width:54px;height:54px;border-radius:16px;box-sizing:border-box}.plg img{object-fit:cover}.plg s{text-decoration:none;font:italic 900 20px/1 "Exo 2",sans-serif;color:rgba(255,255,255,.7)}.plg b{background:#07090A;box-shadow:0 0 0 1.5px rgba(255,255,255,.2),0 6px 16px rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font:italic 900 32px/1 "Exo 2",sans-serif;letter-spacing:-1.5px;color:#fff}.plg u{color:#2DD4BF;text-decoration:none}.prb em{font-size:14px;color:rgba(255,255,255,.82);text-shadow:none;margin-top:3px}' +
    '.pgf{position:absolute;width:56px;height:56px}.pny{position:absolute;right:14px;top:0;bottom:0;display:flex;align-items:center;font:italic 900 27px/1 "Exo 2",sans-serif;color:#fff;font-variant-numeric:tabular-nums}.pny b{font:inherit;min-width:1.24em;text-align:center}.pny i{font-style:normal;opacity:.55;padding:0 1px}.psn u{position:absolute;top:-6px;border-radius:50%;background:#fff;animation:psn 7s linear infinite}@keyframes psn{to{transform:translateY(96px)}}' +
    '.ptk{position:absolute;right:14px;top:0;bottom:0;display:flex;align-items:flex-end;gap:5px;padding-bottom:12px}.ptk b{width:38px;border-radius:11px;background:rgba(255,255,255,.14);font:italic 900 15px/1 "Exo 2",sans-serif;color:#fff;display:flex;align-items:center;justify-content:center;height:24px}.ptk b:nth-child(2){height:38px}.ptk b:nth-child(3){height:54px;background:#2DD4BF;color:#062B26}' +
    '.pp{position:absolute;top:9px;width:62px;height:126px;padding:3px;box-sizing:border-box;border-radius:12px;background:#0B0C0F;box-shadow:0 0 0 1.5px #4A4E55,0 8px 20px rgba(0,0,0,.5)}.pp img{display:block;width:100%;border-radius:9px}.pbn{position:absolute;right:0;top:0;bottom:0;width:62%;background-size:cover;background-position:center;-webkit-mask-image:linear-gradient(90deg,transparent,#000 60%);mask-image:linear-gradient(90deg,transparent,#000 60%)}.pfr{position:absolute;background-size:cover;border-radius:50%;animation:uzFloat 3.8s ease-in-out infinite alternate var(--d,0s)}.pfr u{position:absolute;inset:9%;border-radius:50%;background:#0F2E2A;color:#5EEAD4;font-family:"Exo 2",sans-serif;font-weight:900;font-style:italic;text-decoration:none;display:flex;align-items:center;justify-content:center}' +
    '.prd{position:absolute;left:0;right:0;bottom:-10px;justify-content:center;display:flex;gap:4px;pointer-events:none}.prd i{width:5px;height:5px;border-radius:3px;background:rgba(255,255,255,.35);transition:width .25s,background .25s}.prd .on{width:14px;background:#fff}html.uz-weak .pra *,html.uz-hide .pra *{animation-play-state:paused}@media(prefers-reduced-motion:reduce){.pra *{animation:none!important}}';
  D.head.appendChild(css);
})();
