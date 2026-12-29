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
    var nft = function (n) { return '<b><img class="fu" src="' + W.UZ.C.nftImg(n) + '" alt=""' + bad + '></b>'; }, pz = function (n, c) { return '<b style="background:' + c + '"><img src="./pz/' + n + '.webp" alt=""></b>'; };
    return '<span class="prl"><span>' + twice(pz('star', '#2E2408') + nft('plushpepe-11') + pz('hint3', '#2A2510') + pz('uz3', '#0B2C29') + nft('astralshard-222') + pz('ice1', '#10263A') + pz('prem', '#231847')) + '</span></span><span class="prm"></span>';
  }
  // свои ролики лентой, как в профиле
  function tape() { return '<span class="prl vd"><span>' + twice([1, 2, 3, 4, 5].map(function (n) { return '<b><img class="fu" src="./pr/v' + n + '.webp" alt=""><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="#fff"/></svg></b>'; }).join('')) + '</span></span>'; }
  var ring = function (n, s, x, y, d) { return '<i class="pfr" style="width:' + s + 'px;height:' + s + 'px;font-size:' + Math.round(s * .42) + 'px;right:' + x + 'px;top:' + y + ';--d:' + d + 's;background-image:url(./deco/' + n + '.svg)"><u>?</u></i>'; };
  function list() {
    var A = [{ a: '#0E2A2D', b: '#0A1416', t: 'Рулетка', s: 'Звёзды, NFT, подсказки', h: reel(), go: GO('Prizes') }];
    A.push({ a: '#000000', b: '#000000', t: 'ТикТок', s: 'Наши видео', h: tape(), go: link('tt') });
    A.push({ a: '#2A9FE0', b: '#1470AE', t: 'Канал', s: 'Новости игры в Телеграме', go: link('tg'), h: '<span class="ptg"><img src="./bot/menu.jpg" alt=""><b>Узнал?</b><u></u><u></u></span>' });
    if (!W.UzNative) A.push({ a: '#1E5B2B', b: '#07180B', t: 'Приложение', s: 'Android, работает без сети', go: function () { open('https://t.me/uznal_game?start=app'); }, h: '<span class="pp" style="right:98px;transform:rotate(-8deg)"><img src="./pr/s1.webp" alt=""></span><span class="pp" style="right:20px;transform:rotate(7deg)"><img src="./pr/s2.webp" alt=""></span>' });
    A.push({ a: '#3B1D66', b: '#120820', t: 'Магазин', s: 'Новые рамки и баннеры', go: GO('Shop'), h: '<i class="pbn" style="background-image:url(./deco/b-koi.svg)"></i>' + ring('f-lime', 46, 22, '12px', 0) + ring('f-cubes', 40, 84, '20px', -1.4) + ring('f-gems', 34, 138, '10px', -.7) });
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
  W.UZP = { make: make, open: open };
  var css = D.createElement('style');
  css.textContent = '.uz-pr{position:relative;height:100%}.prs{display:flex;gap:8px;height:100%;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;scrollbar-width:none;border-radius:16px;overscroll-behavior-x:contain}.prs::-webkit-scrollbar{display:none}' +
    '.prc{position:relative;flex:0 0 100%;scroll-snap-align:start;scroll-snap-stop:always;overflow:hidden;box-sizing:border-box;padding:0 14px 10px;border:0;border-radius:16px;background:linear-gradient(120deg,var(--a),var(--b));color:#fff;text-align:left;font-family:inherit;display:flex;flex-direction:column;justify-content:flex-end;cursor:pointer;isolation:isolate}' +
    '.prc strong{position:relative;font:italic 900 18px/1.05 "Exo 2",sans-serif;text-transform:uppercase;text-shadow:0 2px 10px rgba(0,0,0,.5)}.prc em{position:relative;margin-top:2px;max-width:50%;font:400 12px/1.25 Inter,system-ui,sans-serif;color:#D1D6D8;text-shadow:0 1px 6px rgba(0,0,0,.6)}' +
    '.pra{position:absolute;inset:0;z-index:-1;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(255,255,255,.13)}.pra img{-webkit-user-drag:none}' +
    '.prl{position:absolute;right:0;top:0;bottom:0;width:66%;overflow:hidden;display:flex;align-items:center;-webkit-mask-image:linear-gradient(90deg,transparent,#000 46%);mask-image:linear-gradient(90deg,transparent,#000 46%)}.prl>span{display:flex;animation:prl 26s linear infinite;will-change:transform}@keyframes prl{to{transform:translateX(-50%)}}.prl b{position:relative;flex:none;width:52px;height:52px;margin-right:6px;border-radius:13px;overflow:hidden;background:#1C1C1E}.prl img{position:absolute;left:-10%;top:-4%;width:120%;height:auto}.prl .fu{left:0;top:0;width:100%;height:100%;object-fit:cover}.vd b{width:52px;height:88px;border-radius:9px;box-shadow:0 0 0 1px rgba(255,255,255,.16)}.vd svg{position:absolute;left:50%;top:50%;width:20px;margin:-10px;filter:drop-shadow(0 1px 4px rgba(0,0,0,.8))}' +
    '.prm{position:absolute;right:30%;top:0;bottom:0;width:2px;background:#2DD4BF}.prm:before{content:"";position:absolute;left:-5px;top:0;border:6px solid transparent;border-bottom:0;border-top:7px solid #2DD4BF}.ptg{position:absolute;right:18px;top:7px;width:108px;height:110px;padding:4px;box-sizing:border-box;border-radius:13px 13px 0 0;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,.28);transform:rotate(-4deg)}.ptg img{display:block;width:100%;height:auto;border-radius:10px}.ptg b{display:block;margin:4px 5px 0;font:700 9px/1 Inter,system-ui,sans-serif;color:#1470AE}.ptg u{display:block;height:4px;margin:4px 5px 0;border-radius:2px;background:#D5DDE3}' +
    '.pp{position:absolute;top:9px;width:62px;height:126px;padding:3px;box-sizing:border-box;border-radius:12px;background:#0B0C0F;box-shadow:0 0 0 1.5px #4A4E55,0 8px 20px rgba(0,0,0,.5)}.pp img{display:block;width:100%;border-radius:9px}.pbn{position:absolute;right:0;top:0;bottom:0;width:62%;background-size:cover;background-position:center;-webkit-mask-image:linear-gradient(90deg,transparent,#000 60%);mask-image:linear-gradient(90deg,transparent,#000 60%)}.pfr{position:absolute;background-size:cover;border-radius:50%;animation:uzFloat 3.8s ease-in-out infinite alternate var(--d,0s)}.pfr u{position:absolute;inset:9%;border-radius:50%;background:#0F2E2A;color:#5EEAD4;font-family:"Exo 2",sans-serif;font-weight:900;font-style:italic;text-decoration:none;display:flex;align-items:center;justify-content:center}' +
    '.prd{position:absolute;left:0;right:0;bottom:-10px;justify-content:center;display:flex;gap:4px;pointer-events:none}.prd i{width:5px;height:5px;border-radius:3px;background:rgba(255,255,255,.35);transition:width .25s,background .25s}.prd .on{width:14px;background:#fff}html.uz-weak .pra *,html.uz-hide .pra *{animation-play-state:paused}@media(prefers-reduced-motion:reduce){.pra *{animation:none!important}}';
  D.head.appendChild(css);
})();
