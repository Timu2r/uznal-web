// Карусель на главной: рулетка, приложение, ТикТок, канал, магазин. Листается сама и пальцем, по кругу
(function () {
  'use strict';
  var W = window, D = document, GO = function (n) { return function () { W.UZ.go(n); }; };
  // адреса ТикТока и канала. Пока адреса нет, карточка не показывается
  var LINK = { tt: '', tg: '' };
  function open(u) { var T = W.Telegram && W.Telegram.WebApp; if (/^https:\/\/t\.me\//.test(u) && T && T.openTelegramLink && T.initData) T.openTelegramLink(u); else if (T && T.openLink && (T.initData || W.UzNative)) T.openLink(u); else W.open(u, '_blank'); }
  var ch = function (n, s, x, y, d, o) { return '<i class="pc" style="background-image:url(./pr/' + n + '.webp);width:' + s + 'px;height:' + s + 'px;right:' + x + 'px;top:' + y + 'px;--d:' + (d || 0) + 's;' + (o || '') + '"></i>'; };
  // рамка на кружке с буквой, как на аватарке
  var fr = function (n, s, o) { return '<i class="pfr' + (o ? ' pf' : '') + '" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * .42) + 'px;background-image:url(' + n + ');' + (o || '') + '"><u>?</u></i>'; }, fl = function (n, s, x, y, d) { return fr('./deco/' + n + '.svg', s, 'right:' + x + 'px;top:' + y + 'px;--d:' + d + 's'); };
  function reel() {
    var C = W.UZ.C, T = [['#4A3306,#1B1204', C.TG_STAR], ['#3A1B66,#150A28', './deco/f-comic.svg'], ['#0E5A50,#06201D', 0, 'cube'], ['#5B1230,#1F0610', './deco/f-gems.svg'], ['#143F6B,#071A2D', C.TG_PREMIUM], ['#4A3306,#1B1204', 0, 'chest']];
    var h = T.map(function (t) { return '<b style="background:linear-gradient(160deg,' + t[0] + ')">' + (t[1] ? (/deco/.test(t[1]) ? fr(t[1], 44) : '<img src="' + t[1] + '" alt="">') : '<i class="pc in" style="background-image:url(./pr/' + t[2] + '.webp)"></i>') + '</b>'; }).join('');
    return '<span class="prl"><span>' + h + h + '</span></span><span class="prm"></span>';
  }
  function list() {
    var A = [{ a: '#0E6356', b: '#06201D', t: 'Рулетка', s: 'Крути за узы, забирай призы', h: reel(), go: GO('Prizes') }];
    if (LINK.tt) A.push({ a: '#7A1440', b: '#1D0512', t: 'Мы в ТикТоке', s: 'Ролики про игру и мемы', go: function () { open(LINK.tt); }, h: '<span class="pv" style="right:112px;transform:rotate(-9deg) scale(.86);--c:#0E5A50">' + ch('frog', 54, -3, 14, -.5) + '</span><span class="pv" style="right:14px;transform:rotate(10deg) scale(.86);--c:#143F6B">' + ch('disc', 54, -3, 14, -1) + '</span><span class="pv" style="right:62px;--c:#5B1FA8">' + ch('cat', 60, -6, 12) + '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff"/></svg></span>' });
    if (LINK.tg) A.push({ a: '#155E9C', b: '#061B2E', t: 'Наш канал', s: 'Все новости игры в Телеграме', go: function () { open(LINK.tg); }, h: '<span class="pm" style="right:74px;top:16%;--d:0s">Новая игра!</span><span class="pm" style="right:98px;top:52%;--d:.9s">Уже в боте</span>' + ch('happy', 74, 8, 0) });
    if (!W.UzNative) A.push({ a: '#256B2F', b: '#08210D', t: 'Играй без сети', s: 'Приложение для Android', go: function () { open('https://t.me/uznal_game?start=app'); }, h: '<span class="pp"><i class="pc in" style="background-image:url(./pr/cube.webp)"></i><u></u></span>' + ch('tet', 62, 6, 22, -.6) + ch('chest', 54, 116, 24, -.2) });
    A.push({ a: '#5A2B96', b: '#1A0B30', t: 'Новое в магазине', s: 'Рамки, баннеры и смайлики', go: GO('Shop'), h: fl('f-lime', 62, 16, 8, 0) + fl('f-cubes', 50, 86, 26, -1.4) + fl('f-stars', 38, 140, 8, -.7) });
    return A;
  }
  // el живёт отдельно от разметки экрана, поэтому перерисовка главной его не трогает
  function make() {
    var S = list(), el = D.createElement('div'), n = S.length, i = 0, tm = 0, held = false; el.className = 'uz-pr';
    var card = function (s, k) { return '<button class="prc" data-k="' + k + '" style="--a:' + s.a + ';--b:' + s.b + '"' + (k >= n ? ' tabindex="-1" aria-hidden="true"' : '') + '><span class="pra" aria-hidden="true">' + s.h + '</span><strong>' + s.t + '</strong><em>' + s.s + '</em></button>'; };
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
  W.UZP = { make: make, open: open, link: LINK };
  var css = D.createElement('style');
  css.textContent = '.uz-pr{position:relative;height:100%}.prs{display:flex;gap:8px;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:20px;overscroll-behavior-x:contain}.prs::-webkit-scrollbar{display:none}' +
    '.prc{position:relative;flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;box-sizing:border-box;padding:0 14px 12px;border:0;border-radius:20px;background:linear-gradient(120deg,var(--a),var(--b));color:#fff;text-align:left;font-family:inherit;display:flex;flex-direction:column;justify-content:flex-end;cursor:pointer;isolation:isolate}' +
    '.prc:before{content:"";position:absolute;inset:0;z-index:-1;background:linear-gradient(105deg,transparent 46%,rgba(255,255,255,.08) 46.4% 66%,transparent 66.4% 70%,rgba(255,255,255,.05) 70.4%)}.prc strong{position:relative;font:italic 900 19px/1.05 "Exo 2",sans-serif;text-transform:uppercase;text-shadow:0 2px 10px rgba(0,0,0,.5)}.prc em{position:relative;margin-top:2px;max-width:56%;font:400 12px/1.25 Inter,system-ui,sans-serif;color:#D1D6D8;text-shadow:0 1px 6px rgba(0,0,0,.6)}' +
    '.pra{position:absolute;inset:0;z-index:-1}.pc,.pf{position:absolute}.pc{background-size:2400% 100%;background-repeat:no-repeat;animation:prc 2s steps(24,jump-none) infinite var(--d,0s)}@keyframes prc{to{background-position:100% 0}}.pc.in{position:static;display:block;width:46px;height:46px}.pf{animation:uzFloat 3.8s ease-in-out infinite alternate var(--d,0s)}' +
    '.prl{position:absolute;right:0;top:0;bottom:0;width:58%;overflow:hidden;display:flex;align-items:center;-webkit-mask-image:linear-gradient(90deg,transparent,#000 42%);mask-image:linear-gradient(90deg,transparent,#000 42%)}.prl>span{display:flex;gap:6px;animation:prl 14s linear infinite;will-change:transform}@keyframes prl{to{transform:translateX(-50%)}}.prl b{flex:none;width:58px;height:58px;border-radius:15px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}.prl b:last-child{margin-right:6px}.pfr{display:block;background-size:cover;border-radius:50%}.pfr u{position:absolute;inset:9%;border-radius:50%;background:#0F2E2A;color:#5EEAD4;font-family:"Exo 2",sans-serif;font-weight:900;font-style:italic;text-decoration:none;display:flex;align-items:center;justify-content:center}.prl .pfr{position:relative}.prl img{width:42px;height:42px;object-fit:contain}.prm{position:absolute;right:28%;top:0;bottom:0;width:2px;background:#2DD4BF}.prm:before{content:"";position:absolute;left:-6px;top:0;border:7px solid transparent;border-bottom:0;border-top:8px solid #2DD4BF}' +
    '.pv{position:absolute;top:8px;width:48px;height:68px;border-radius:11px;background:linear-gradient(160deg,var(--c),#0B0C0F);box-shadow:0 6px 16px rgba(0,0,0,.45),inset 0 0 0 1.5px rgba(255,255,255,.28)}.pv svg{position:absolute;right:4px;bottom:4px;width:15px}.pm{position:absolute;padding:6px 11px;border-radius:14px 14px 4px 14px;background:#fff;color:#0B2A45;font:italic 900 12px/1 "Exo 2",sans-serif;white-space:nowrap;animation:prm 4.5s ease infinite var(--d)}@keyframes prm{0%{transform:translateY(8px) scale(.7);opacity:0}8%,88%{transform:none;opacity:1}100%{opacity:0}}' +
    '.pp{position:absolute;right:62px;top:10px;width:58px;height:110px;border-radius:13px;background:#0B0C0F;box-shadow:0 0 0 2px #3B3E44,0 8px 20px rgba(0,0,0,.5);display:flex;flex-direction:column;align-items:center;padding-top:8px;transform:rotate(-7deg)}.pp u{width:36px;height:6px;margin-top:5px;border-radius:3px;background:#2DD4BF}' +
    '.prd{position:absolute;right:12px;bottom:8px;display:flex;gap:4px;pointer-events:none}.prd i{width:5px;height:5px;border-radius:3px;background:rgba(255,255,255,.35);transition:width .25s,background .25s}.prd .on{width:14px;background:#fff}html.uz-weak .pra *,html.uz-hide .pra *{animation-play-state:paused}@media(prefers-reduced-motion:reduce){.pra *{animation:none!important}}';
  D.head.appendChild(css);
})();
