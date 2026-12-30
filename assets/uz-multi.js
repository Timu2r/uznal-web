// Несколько круток сразу: 3, 5 или 10 лент друг под другом. Все призы уже выданы сервером, здесь только показ
(function () {
  'use strict';
  var W = window, D = document, EX = 'italic 900 ', FF = '"Exo 2",sans-serif', RK = { 'Обычный': 1, 'Редкий': 2, 'Эпический': 3, 'Легендарный': 4 };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  // плитка приза: те же картинки, что в обычной ленте. w и h в пикселях, cap: место под подпись
  function face(d, w, h, cap) {
    var cy = (h - cap) / 2, pic = d.dPat === 'block' ? d.pat : '', ih = w * 1.164, s = Math.min(58, (h - cap) * .72);
    return (pic ? '<img src="' + esc(pic) + '" alt="" style="left:0;width:' + w + 'px;height:' + ih + 'px;top:' + Math.round(cy - ih * .365) + 'px">' : '')
      + (d.dFull === 'block' ? '<img src="' + esc(d.full) + '" alt="" style="inset:0;width:100%;height:100%;object-fit:cover">' : '')
      + (d.dImg === 'block' ? '<img src="' + esc(d.img) + '" alt="" style="left:50%;top:' + cy + 'px;width:' + s * .8 + 'px;height:' + s * .8 + 'px;transform:translate(-50%,-50%)">' : '')
      + (d.dRing === 'block' ? '<i style="left:50%;top:' + cy + 'px;width:' + s + 'px;height:' + s + 'px;margin:-' + s / 2 + 'px"><span style="display:block;width:' + s + 'px;height:' + s + 'px;box-sizing:border-box;border-radius:50%;background:' + esc(d.ring) + ';padding:' + Math.max(3, Math.round(s * .07)) + 'px"><b style="background:' + esc(d.avBg) + '">' + esc(d.av) + '</b></span></i>' : '')
      + (d.dBan === 'block' ? '<i style="left:50%;top:' + cy + 'px;width:' + s * 1.4 + 'px;height:' + s * .74 + 'px;margin:-' + s * .37 + 'px -' + s * .7 + 'px;border-radius:' + s * .2 + 'px;background:' + esc(d.banBg) + ';box-shadow:0 0 0 2px #000"></i>' : '');
  }
  var tile = function (d, w, h, cap, cls) { return '<div class="uzm-t ' + (cls || '') + '" style="width:' + w + 'px;height:' + h + 'px;background:' + esc(d.bg) + '">' + face(d, w, h, cap) + (cap ? '<em style="height:' + cap + 'px">' + esc(d.name) + '</em>' : '') + (d.n > 1 ? '<u>×' + d.n + '</u>' : '') + '</div>'; };
  // o: rows [{win, fill}], price, again() или null, done()
  function run(o) {
    var N = o.rows.length, box = D.createElement('div'), alive = true, anims = [], timers = [], left = N, shown = false;
    box.id = 'uz-multi'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Крутим ' + N + ' раз');
    var full = innerHeight, vw = Math.min(innerWidth, 430), safe = 118, gap = N > 5 ? 6 : 10, h = Math.min(116, Math.floor((full - safe - 96 - gap * (N - 1)) / N)), w = Math.round(Math.max(76, Math.min(104, h * 1.25))), st = w + 8, weak = !!(W.UZ.weakDevice && W.UZ.weakDevice()), K = weak ? 26 : N > 5 ? 38 : 46, at = K - 4;
    box.innerHTML = '<div class="uzm-r" style="gap:' + gap + 'px;padding-top:' + (safe - 14) + 'px">' + o.rows.map(function (r) {
      var L = Array.from({ length: K }, function (_, i) { return r.fill[i % r.fill.length]; }); L[at] = r.win;
      return '<div class="uzm-l" style="height:' + h + 'px"><div>' + L.map(function (d, i) { return tile(d, w, h, 0, i === at ? 'win' : ''); }).join('') + '</div></div>';
    }).join('') + '<span class="uzm-m"></span></div><button class="uzm-s">Пропустить</button>';
    D.body.append(box); D.documentElement.classList.add('uz-lock');
    var close = function (again) { if (!alive) return; alive = false; anims.forEach(function (a) { a.cancel(); }); timers.forEach(clearTimeout); box.remove(); D.documentElement.classList.remove('uz-lock'); if (again) o.again(); else o.done(); };
    function summary() {
      if (shown || !alive) return; shown = true; timers.forEach(clearTimeout);
      var G = []; o.rows.forEach(function (r) { var q = G.find(function (x) { return x.name === r.win.name; }); if (q) q.n++; else G.push(Object.assign({}, r.win, { n: 1 })); });
      G.sort(function (a, b) { return (RK[b.rarity] || 1) - (RK[a.rarity] || 1) || b.n - a.n; });
      var cols = G.length > 9 ? 4 : G.length > 1 ? 3 : 1, tw = cols === 1 ? 150 : Math.floor((vw - 40 - 8 * (cols - 1)) / cols), th = Math.round(tw * 1.2), top = RK[G[0].rarity] || 1;
      box.innerHTML = '<div class="uzm-e"><div class="uzm-h">' + (top === 4 ? 'Легендарно!' : top === 3 ? 'Вот это улов!' : 'Твой улов') + '</div><div class="uzm-g">' + G.map(function (d, i) { return tile(d, tw, th, 38, 'pop' + (RK[d.rarity] === 4 ? ' leg' : '')).replace('style="', 'style="animation-delay:' + i * 50 + 'ms;'); }).join('') + '</div>'
        + '<div class="uzm-b"><button data-ok>Забрать</button>' + (o.again ? '<button data-again>' + esc(o.againT) + '</button>' : '') + '</div></div>';
      if (W.UZ.vibrate) W.UZ.vibrate('success');
      var ok = box.querySelector('[data-ok]'), ag = box.querySelector('[data-again]'); ok.addEventListener('click', function () { close(false); }); if (ag) ag.addEventListener('click', function () { close(true); });
    }
    if (W.matchMedia('(prefers-reduced-motion:reduce)').matches) { summary(); return; }
    box.querySelector('.uzm-s').addEventListener('click', summary);
    var mid = innerWidth / 2;
    box.querySelectorAll('.uzm-l').forEach(function (row, i) {
      var t = row.firstChild, x0 = mid - w / 2 - 2.4 * st, x1 = mid - w / 2 - at * st + Math.round((Math.random() - .5) * w * .5), dur = 5000 + i * (N > 5 ? 450 : 900);
      t.style.transform = 'translate3d(' + x0 + 'px,0,0)';
      var a = t.animate([{ transform: 'translate3d(' + x0 + 'px,0,0)' }, { transform: 'translate3d(' + x1 + 'px,0,0)' }], { duration: dur, easing: 'cubic-bezier(.2,.55,.12,1)', fill: 'forwards' }); anims.push(a);
      // шаг ленты к концу почти стоит, поэтому приз показываем чуть раньше полной остановки
      timers.push(setTimeout(function () { if (shown || !alive) return; row.classList.add('ok'); var r = RK[o.rows[i].win.rarity] || 1; if (r > 2) row.classList.add('r' + r); if (W.UZ.vibrate) W.UZ.vibrate(r === 4 ? 'success' : r === 3 ? 'heavy' : 'light'); if (!--left) timers.push(setTimeout(summary, 1100)); }, dur * .9));
    });
  }
  W.UZM = { run: run };
  var css = D.createElement('style');
  css.textContent = '#uz-multi{position:fixed;inset:0;z-index:99980;background:#000;color:#fff;font-family:-apple-system,Inter,system-ui,sans-serif;overflow:hidden;animation:uzmF .18s}@keyframes uzmF{from{opacity:0}}.uzm-r{position:relative;display:flex;flex-direction:column}.uzm-l{position:relative;overflow:hidden;background:rgba(120,120,128,.14)}.uzm-l>div{display:flex;gap:8px;will-change:transform}' +
    '.uzm-t{position:relative;flex:none;overflow:hidden;border-radius:18px;isolation:isolate;transition:opacity .25s,box-shadow .25s}.uzm-t img,.uzm-t i{position:absolute;box-sizing:border-box}.uzm-t i b{display:flex;width:100%;height:100%;box-sizing:border-box;border-radius:50%;border:2px solid #000;align-items:center;justify-content:center;color:#5EEAD4;font:' + EX + '18px/1 ' + FF + '}' +
    '.uzm-l.ok .uzm-t{opacity:.22}.uzm-l.ok .win{opacity:1;box-shadow:inset 0 0 0 3px #fff}.uzm-l.r3 .win{box-shadow:inset 0 0 0 3px #BF5AF2}.uzm-l.r4 .win{box-shadow:inset 0 0 0 4px #FFD60A}.uzm-l.r4{background:rgba(255,214,10,.28)}.uzm-m{position:absolute;left:50%;top:92px;bottom:-12px;width:2px;margin-left:-1px;background:#2DD4BF;pointer-events:none}' +
    '.uzm-s{position:absolute;left:50%;bottom:calc(22px + var(--tg-safe-area-inset-bottom,0px));transform:translateX(-50%);height:44px;padding:0 22px;border:0;border-radius:22px;background:#1C1C1E;color:#fff;font-size:15px;font-weight:600;cursor:pointer}' +
    '.uzm-e{height:100%;max-width:430px;margin:0 auto;box-sizing:border-box;padding:112px 20px calc(20px + var(--tg-safe-area-inset-bottom,0px));display:flex;flex-direction:column}.uzm-h{font:' + EX + '34px/1 ' + FF + ';text-transform:uppercase;text-align:center}.uzm-g{flex:1;min-height:0;overflow-y:auto;scrollbar-width:none;margin-top:20px;display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-content:center}' +
    '.uzm-t em{position:absolute;left:4px;right:4px;bottom:0;display:flex;align-items:center;justify-content:center;text-align:center;font:600 11px/1.15 -apple-system,Inter,system-ui,sans-serif}.uzm-t u{position:absolute;right:7px;top:7px;padding:4px 7px;border-radius:10px;background:#fff;color:#000;text-decoration:none;font:' + EX + '14px/1 ' + FF + '}.uzm-t.pop{animation:uzmP .36s cubic-bezier(.2,1.4,.4,1) backwards}.uzm-t.leg{box-shadow:inset 0 0 0 3px #FFD60A}@keyframes uzmP{from{opacity:0;transform:scale(.6)}}' +
    '.uzm-b{margin-top:18px;display:flex;flex-direction:column;gap:8px}.uzm-b button{height:56px;border:0;border-radius:28px;background:#1C1C1E;color:#fff;font:' + EX + '17px/1 ' + FF + ';text-transform:uppercase;cursor:pointer}.uzm-b [data-ok]{background:#2DD4BF;color:#062B26}';
  D.head.appendChild(css);
})();
