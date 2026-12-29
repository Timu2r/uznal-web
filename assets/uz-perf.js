// Плавность: слабые устройства, пауза анимаций при прокрутке, заранее загруженные экраны
(() => {
  const html = document.documentElement;
  const mem = navigator.deviceMemory || 8, cores = navigator.hardwareConcurrency || 8;
  // iPhone и iPad занижают число ядер для приватности, поэтому их не считаем слабыми:
  // иначе на iPhone пропадало стекло нижней панели и размытие
  const tgp = window.Telegram && Telegram.WebApp && Telegram.WebApp.platform;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) || tgp === 'ios';
  if (!ios && (mem <= 4 || cores <= 4)) html.classList.add('uz-weak');

  const css = document.createElement('style');
  css.textContent = [
    // анимация входа экрана не должна оставаться на нём: иначе окна с position:fixed встают посреди длинной страницы
    '#root>[data-uz-root]{animation-fill-mode:backwards!important}',
    '.uz-sheet,.uz-modal{will-change:transform,opacity;backface-visibility:hidden}',
    // пока открыто окно, страница под ним не листается; само окно не передаёт прокрутку странице
    'html.uz-lock #root,html.uz-lock #root>[data-uz-root]{overflow:hidden!important}',
    '.uz-sheet,.uz-modal{overscroll-behavior:contain}',
    // окна не залезают под кнопки Telegram сверху и под полоску снизу
    ':root{--uzST:0px;--uzSB:var(--tg-safe-area-inset-bottom,env(safe-area-inset-bottom,0px));--uzVH:var(--uz-h,var(--tg-viewport-stable-height,100vh))}',
    'html.uz-full{--uzST:calc(var(--tg-safe-area-inset-top,0px) + var(--tg-content-safe-area-inset-top,0px))}',
    '.uz-modal{top:calc(var(--uz-top,0px) + var(--uzST) + (var(--uzVH) - var(--uzST) - var(--uzSB)) / 2)!important;max-height:calc(var(--uzVH) - var(--uzST) - var(--uzSB) - 24px)!important}',
    '.uz-sheet{max-height:calc(var(--uzVH) - var(--uzST) - 12px)!important}',
    '.uz-backdrop{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
    '#root>[data-uz-root]{overscroll-behavior-y:contain;-webkit-overflow-scrolling:touch}',
    // название игры стоит между кнопками Telegram, а подсказка и счёт прижаты к краям
    'html.uz-full.uz-tgb:not(.uz-battle-on) #root .uz-tt{position:fixed;z-index:6;left:50%;top:var(--tg-safe-area-inset-top,0px);height:max(40px,var(--tg-content-safe-area-inset-top,46px));width:max-content;max-width:calc(100vw - 210px);transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;justify-content:center}',
    'html.uz-full.uz-tgb:not(.uz-battle-on) #root .uz-tt>button{max-width:100%;white-space:nowrap}',
    'html.uz-full.uz-tgb:not(.uz-battle-on) #root .uz-tt+*{margin-left:auto}',
    'html.uz-full.uz-tgb:not(.uz-battle-on) #root :is([aria-label=Выйти],[aria-label="Выйти из игры"]):has(~.uz-tt){display:none!important}',
    'html.uz-full.uz-tgb:not(.uz-battle-on) #root [aria-label=Громкость]{margin-right:0!important}',
    'html.uz-full.uz-tgb:not(.uz-battle-on) #root .uz-hd0{height:0;margin:0!important}html.uz-full.uz-tgb:not(.uz-battle-on) #root .uz-hd0>:not(.uz-tt){display:none!important}',
    '#root nav{transform:translateZ(0)}',
    'html.uz-weak #root nav{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:rgba(22,26,28,.97)!important}',
    'html.uz-weak .g{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background:rgba(12,16,18,.9)!important}',
    'html.uz-weak.uz-scroll #root *,html.uz-weak.uz-scroll #root *:before{animation-play-state:paused!important}'
  ].join('');
  document.head.appendChild(css);

  // пока листают, на слабых телефонах вечные анимации стоят на паузе
  let t = 0;
  document.addEventListener('scroll', () => {
    if (!html.classList.contains('uz-weak')) return;
    if (!t) html.classList.add('uz-scroll');
    clearTimeout(t);
    t = setTimeout(() => { t = 0; html.classList.remove('uz-scroll'); }, 160);
  }, { capture: true, passive: true });

  // экраны грузим заранее по одному, когда телефон свободен, чтобы панели открывались сразу
  const list = ['Arena', 'Arcade', 'ArcadeGame', 'Profile', 'Shop', 'Top', 'Prizes', 'Wordle', 'MusicHub', 'Settings', 'Achievements', 'ProfileEdit', 'Round', 'RoundMusic', 'RoundVideo', 'MemeSound', 'Rebus', 'Emoji', 'Spin', 'Result', 'PlacesSetup', 'Places', 'Author', 'MusicBattle'];
  const idle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 2500 }) : setTimeout(fn, 400));
  const next = () => {
    const UZ = window.UZ;
    if (!UZ || !UZ.prefetch) return setTimeout(next, 500);
    const name = list.shift();
    if (!name) return;
    Promise.resolve(UZ.prefetch(name)).catch(() => {}).then(() => idle(next));
  };
  setTimeout(() => idle(next), 1200);
})();

// новые рамки и баннеры лежат отдельным файлом
import('./uz-deco.js?v=' + (window.UZ_BUILD || '') + '-1').catch(() => {});

// вибрация во всей игре: незнакомый вид не должен ронять действие, после которого она вызвана
(() => {
  const go = () => {
    const U = window.UZ; if (!U || !U.vibrate) return void setTimeout(go, 60); if (U._vb) return; U._vb = 1; const v = U.vibrate;
    U.vibrate = function (k) { try { if (['medium', 'heavy', 'soft', 'rigid'].includes(k)) { const H = window.Telegram && Telegram.WebApp && Telegram.WebApp.HapticFeedback; if (H && U.s.settings.vibro) H.impactOccurred(k); return; } return v.call(U, k); } catch { /* старый Telegram */ } };
  };
  go();
})();
