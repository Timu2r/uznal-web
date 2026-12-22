// Игры с друзьями поверх основной сборки:
// 1) в «Вордли вдвоём» окно «Друг вышел»: доиграть одному или выйти;
// 2) приглашение друга показывается и после возврата в игру (например, по кнопке в боте, когда игра была свёрнута);
// 3) пока друзья в сети, приглашения проверяются чаще, чтобы плашка появлялась быстрее.
(() => {
  const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
  const ready = () => window.UZ && UZ.D && UZ.F && UZ.B && document.body;
  const wait = () => (ready() ? start() : setTimeout(wait, 400));

  function modal(title, text, okLbl, noLbl, onNo) {
    if (document.getElementById('uz-left')) return;
    const box = document.createElement('div');
    box.id = 'uz-left';
    box.innerHTML = '<div data-x class="uz-lv-bg"></div><div role="dialog" aria-modal="true" aria-label="' + esc(title) + '" class="uz-lv"><b>' + esc(title) + '</b><p>' + esc(text) + '</p><button data-ok>' + esc(okLbl) + '</button><button data-no>' + esc(noLbl) + '</button></div>';
    document.body.appendChild(box);
    const close = () => { box.remove(); window.__uzLock && window.__uzLock(); };
    box.querySelector('[data-x]').onclick = close;
    box.querySelector('[data-ok]').onclick = close;
    box.querySelector('[data-no]').onclick = () => { close(); onNo(); };
    window.__uzLock && window.__uzLock();
    try { UZ.vibrate && UZ.vibrate('warning'); } catch (_) {}
  }

  function toast(v) {
    if (document.querySelector('.uz-call')) return;
    const t = document.createElement('div');
    t.className = 'uz-call'; t.setAttribute('role', 'alert'); t.dataset.room = v.room;
    const what = v.kind === 'd' ? 'зовёт угадывать Вордли вместе' : 'зовёт на батл' + (v.mode ? ': ' + v.mode : '');
    t.innerHTML = '<i>' + esc((v.from.name[0] || 'И').toUpperCase()) + '</i><div><b>' + esc(v.from.name) + '</b><span>' + esc(what) + '</span></div><button data-ok>Играть</button><button data-x aria-label="Скрыть"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg></button>';
    if (v.from.photo) { const im = new Image(); im.alt = ''; im.onload = () => { const i = t.querySelector('i'); i.textContent = ''; i.appendChild(im); }; im.src = v.from.photo; }
    const hide = () => { clearTimeout(tm); t.remove(); };
    t.querySelector('[data-x]').onclick = hide;
    t.querySelector('[data-ok]').onclick = () => { hide(); v.kind === 'd' ? UZ.D.start(UZ.s && UZ.s.wordleLang || 'ru', 1, 'join', v.room) : UZ.B.start('random', 1, 'join', v.room); };
    document.body.appendChild(t);
    try { UZ.vibrate && UZ.vibrate('success'); } catch (_) {}
    const tm = setTimeout(hide, 45000);
  }

  function start() {
    // 1) друг вышел из «Вордли вдвоём»
    let leftShown = '';
    setInterval(() => {
      const d = UZ.D.cur;
      if (!d || d.phase !== 'play' || !d.id || !d.mate || d.mate.bot || !d.mate.left) return;
      if (UZ.D.over && UZ.D.over()) return;
      if (leftShown === d.id) return;
      leftShown = d.id;
      modal('Друг вышел', (d.mate.name || 'Напарник') + ' покинул игру. Можно доиграть это слово одному или выйти в меню.', 'Продолжить одному', 'Выйти', () => { UZ.D.stop(); UZ._bGo = true; UZ.go('Main'); });
    }, 700);

    // 2) вернулся в игру: если тебя ждёт открытое приглашение, показываем его снова
    const inRoom = (room) => (UZ.D.cur && UZ.D.cur.id === room) || (UZ.B.cur && UZ.B.cur.id === room);
    const check = async () => {
      if (document.hidden || UZ.B.active() || UZ.D.active()) return;
      try { await UZ.F.load(); } catch (_) { return; }
      const inv = ((UZ.F.data && UZ.F.data.inv) || []).filter((x) => !inRoom(x.room));
      if (inv.length) toast(inv[inv.length - 1]);
    };
    document.addEventListener('visibilitychange', () => { if (!document.hidden) setTimeout(check, 800); });

    // 3) пока кто-то из друзей в сети, проверяем приглашения раз в 7 секунд (обычно раз в 15)
    setInterval(() => {
      if (document.hidden || UZ.B.active() || UZ.D.active()) return;
      if (UZ.F.state === 'ok' && UZ.F.online() > 0) UZ.F.load().catch(() => {});
    }, 7000);
  }
  wait();
})();
