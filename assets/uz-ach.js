// Окно достижения: за что его дают, сколько осталось и приз. Приз всегда один, но очень щедрый.
(function () {
  var W = window, THX = [
    'Прямо от души. В магазине не принимают, но ты держись.', 'Целое, не надкусанное. Не трать всё сразу.', 'Можешь распечатать, повесить на стену и показывать гостям.',
    'Хлеб на него не купишь, зато какой почёт.', 'Мы посоветовались и решили: ты заслужил ровно одно спасибо.', 'Ручная работа. Возврату и обмену не подлежит.',
    'Курьер уже никуда не выехал. Обнимаем.', 'В кредит не даём, в рассрочку тоже. Только сразу и целиком.', 'Бухгалтерия плакала, но подписала.', 'Премию выписали. В виде этой надписи.'];
  var WAIT = ['Уже напечатали, лежит на складе. Осталось заслужить.', 'Ждёт тебя. Очередь за ним, кстати, небольшая.', 'Выдадим сразу, как сделаешь. Мы щедрые.', 'Берегём для тебя. Пыль протираем каждый день.'];
  var pick = function (a, id) { var h = 7; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return a[h % a.length]; };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  function css() {
    if (document.getElementById('uz-ach-css')) return;
    var s = document.createElement('style'); s.id = 'uz-ach-css';
    s.textContent = '#uz-ach{position:fixed;inset:0;z-index:99990;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;animation:uzAchF .18s ease both;color:#FFFFFF;font-family:-apple-system,Inter,system-ui,sans-serif}'
      + '#uz-ach .c{position:relative;width:100%;max-width:358px;max-height:100%;overflow-y:auto;box-sizing:border-box;border-radius:30px;background:#1C1C1E;padding:22px 18px 16px;text-align:center;animation:uzAchC .26s cubic-bezier(.2,.8,.2,1) both}'
      + '#uz-ach .x{position:absolute;top:10px;right:10px;width:40px;height:40px;padding:0;border:0;border-radius:50%;background:#2C2C2E;color:#D1D1D6;display:flex;align-items:center;justify-content:center;cursor:pointer}'
      + '#uz-ach img{display:block;width:132px;height:132px;margin:0 auto}'
      + '#uz-ach .t{margin-top:8px;font-size:13px;font-weight:600}#uz-ach h2{margin:4px 0 0;font:italic 900 25px/1.05 "Exo 2",sans-serif;text-transform:uppercase}'
      + '#uz-ach .d{margin-top:8px;font-size:15px;line-height:1.4;color:#D1D1D6}'
      + '#uz-ach .b{margin-top:14px;height:6px;border-radius:3px;background:#3A3A3C;overflow:hidden}#uz-ach .b i{display:block;height:6px;border-radius:3px}'
      + '#uz-ach .n{margin-top:6px;display:flex;justify-content:space-between;font-size:13px;color:#98989F}#uz-ach .n b{color:#FFFFFF;font-weight:600}'
      + '#uz-ach .p{margin-top:16px;border-radius:20px;background:#2C2C2E;padding:14px;text-align:left}#uz-ach .p span{display:block;font-size:13px;color:#98989F}'
      + '#uz-ach .p strong{display:block;margin-top:3px;font:italic 900 20px/1.1 "Exo 2",sans-serif;text-transform:uppercase}#uz-ach .p em{display:block;margin-top:6px;font-style:normal;font-size:14px;line-height:1.4;color:#D1D1D6}'
      + '#uz-ach .g{margin-top:12px;width:100%;height:50px;border:0;border-radius:25px;font:italic 900 16px/1 "Exo 2",sans-serif;text-transform:uppercase;cursor:pointer}'
      + '@keyframes uzAchF{from{opacity:0}}@keyframes uzAchC{from{opacity:0;transform:translateY(14px) scale(.97)}}@media (prefers-reduced-motion:reduce){#uz-ach,#uz-ach .c{animation:none}}';
    document.head.appendChild(s);
  }
  // a: строка из UZ.C.achList
  function open(a) {
    var UZ = W.UZ; if (!a || !UZ) return;
    var old = document.getElementById('uz-ach'); if (old) old.remove();
    css(); if (UZ.vibrate) UZ.vibrate('light');
    var T = UZ.C.ACH_TIERS[a.tier] || [], col = a.done ? T[3] : '#98989F', left = Math.max(0, a.need - a.have);
    var day = a.done && a.when ? new Date(a.when).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
    var box = document.createElement('div'); box.id = 'uz-ach'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', a.title);
    box.innerHTML = '<div class="c"><button class="x" aria-label="Закрыть"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>'
      + '<img src="' + esc(a.art) + '" alt="" style="opacity:' + (a.done ? 1 : 0.6) + '"><div class="t" style="color:' + col + '">' + (a.secret ? 'Скрытое' : esc(T[0])) + '</div><h2>' + esc(a.title) + '</h2>'
      + '<div class="d">' + (a.secret ? 'Что нужно сделать, не скажем. Играй, и однажды оно само выпадет.' : esc(a.desc) + '.') + '</div>'
      + (a.secret ? '' : '<div class="b"><i style="width:' + (a.done ? 100 : a.pct) + '%;background:' + (a.done ? col : '#2DD4BF') + '"></i></div><div class="n"><b>' + (a.done ? 'Получено' : a.have + ' из ' + a.need) + '</b><span>' + (a.done ? day : 'осталось ' + left) + '</span></div>')
      + '<div class="p"><span>Приз</span><strong>Огромное спасибо</strong><em>' + pick(a.done ? THX : WAIT, a.id) + '</em></div>'
      + '<button class="g" style="background:' + (a.done ? '#2DD4BF;color:#062B26' : '#3A3A3C;color:#FFFFFF') + '">' + (a.done ? 'Забрать спасибо' : 'Пойду заслужу') + '</button></div>';
    var close = function () { box.remove(); document.removeEventListener('keydown', key); }, key = function (e) { if (e.key === 'Escape') close(); };
    box.addEventListener('click', function (e) {
      if (e.target === box || e.target.closest('.x')) return close();
      var g = e.target.closest('.g'); if (!g) return;
      if (!a.done || g.dataset.ok) return close();
      g.dataset.ok = '1'; g.textContent = 'Не за что'; g.style.background = '#3A3A3C'; g.style.color = '#FFFFFF'; if (UZ.vibrate) UZ.vibrate('success'); setTimeout(close, 900);
    });
    document.addEventListener('keydown', key); document.body.appendChild(box); box.querySelector('.g').focus({ preventScroll: true });
  }
  (function wait() { if (W.UZ) W.UZ.achOpen = open; else setTimeout(wait, 40); })();
})();
