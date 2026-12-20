// Жидкое стекло: нижняя панель и кнопки, пружинка и подсветка под пальцем при нажатии.
// Отдельный файл, ничего не меняет в разметке экранов: только стили и анимации поверх.
(() => {
  const html = document.documentElement;
  const NEUTRAL = ['#121618', '#181D20', '#232A2E', '#161B1E', '#0F1315', '#0E1214', '#1E2427', 'rgba(18,22,24,.85)', 'rgb(18, 22, 24)', 'rgb(24, 29, 32)'];
  const glassBg = 'linear-gradient(180deg,rgba(255,255,255,.10),rgba(255,255,255,.035)),rgba(16,20,22,.55)';
  // в «Достижениях» и в окне «История» стекла нет
  const B = '#root:not([data-screen="Achievements"]) button:not([role="dialog"][aria-label="История"] *)';
  const css = [
    // нижняя панель как таб-бар Telegram на iOS: почти прозрачное стекло, под ним видно ленту,
    // светлый ободок по краю, лёгкое размытие (маленький радиус дешевле для телефона)
    '#root nav{background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02)),rgba(24,28,31,.30)!important;backdrop-filter:blur(6px) saturate(180%) brightness(1.15)!important;-webkit-backdrop-filter:blur(6px) saturate(180%) brightness(1.15)!important;border:none!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.17),inset 0 1.5px 1px -.5px rgba(255,255,255,.5),inset 0 -1px 1px rgba(255,255,255,.14),inset 0 0 18px 2px rgba(255,255,255,.08),0 10px 30px rgba(0,0,0,.45)!important}',
    // выбранная вкладка: тёмная стеклянная капсула с ободком, как в Telegram
    '#root nav>div[aria-hidden]{background:rgba(0,0,0,.34)!important;box-shadow:inset 0 0 0 .5px rgba(255,255,255,.22),inset 0 1px 1px rgba(255,255,255,.18),inset 0 0 12px rgba(255,255,255,.05)!important}',
    // невыбранные вкладки белые, как в Telegram
    '#root nav a[style*="color:#B9C2C4"]{color:#F4F6F6!important}',
    '#root nav a{text-shadow:0 1px 2px rgba(0,0,0,.5)}',
    // тёмные кнопки становятся стеклянными
    NEUTRAL.map((c) => B + '[style*="background:' + c + '"]').join(',') + '{background:' + glassBg + '!important;border-color:rgba(255,255,255,.09)!important}',
    // светлая линия сверху и мягкий блик у всех непрозрачных кнопок без своей тени
    B + '[style*="background:"]:not([style*="background:transparent"]):not([style*="box-shadow"]){box-shadow:inset 0 1px 0 rgba(255,255,255,.2),inset 0 0 0 .5px rgba(255,255,255,.06),inset 0 14px 16px -12px rgba(255,255,255,.12),inset 0 -1px 0 rgba(0,0,0,.25)}',
    // цветные кнопки: блик ярче
    B + '[style*="background:#2DD4BF"]:not([style*="box-shadow"]),' + B + '[style*="background:rgb(45, 212, 191)"]:not([style*="box-shadow"]){box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 14px 18px -12px rgba(255,255,255,.4),inset 0 -2px 6px rgba(0,0,0,.14),0 6px 18px rgba(45,212,191,.18)}',
    '#root button,#root a,#root [data-uz-click]{-webkit-tap-highlight-color:transparent}',
    '.uz-glow{position:fixed;left:0;top:0;pointer-events:none;z-index:2147483000;opacity:0;transition:opacity .25s ease;overflow:hidden}',
    '.uz-glow.on{opacity:1;transition:opacity .08s ease}'
  ].join('');
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  if (matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const canAnim = typeof Element !== 'undefined' && Element.prototype.animate;

  // подсветка под пальцем: один слой поверх экрана, разметку не трогаем
  const glow = document.createElement('div'); glow.className = 'uz-glow';
  const addGlow = () => document.body && !glow.isConnected && document.body.appendChild(glow);

  const SEL = 'button, a[href], [role="button"], [role="tab"], [data-uz-click]';
  const pick = (t) => {
    const el = t && t.closest && t.closest(SEL);
    if (!el || !el.closest('#root') || el.closest('#root[data-screen="Achievements"],[role="dialog"][aria-label="История"]') || el.closest('[data-rng],[data-uz-gesture],.leaflet-container,.mapillary-js')) return null;
    if (el.classList.contains('uz-backdrop') || el.disabled || el.getAttribute('aria-disabled') === 'true') return null;
    const r = el.getBoundingClientRect();
    if (!r.width || r.height > 260 || r.width * r.height > innerWidth * 220) return null;
    return el;
  };

  // пружина: v += (to - x) * k - v * d, раскладываем в кадры для Web Animations
  const spring = (from, to, k, d) => {
    const x = from.slice(), v = from.map(() => 0), out = [];
    for (let i = 0; i < 90; i++) {
      let moving = false;
      for (let j = 0; j < x.length; j++) { v[j] += (to[j] - x[j]) * k - v[j] * d; x[j] += v[j]; if (Math.abs(v[j]) > 0.0004 || Math.abs(to[j] - x[j]) > 0.0004) moving = true; }
      out.push(x.slice()); if (!moving) break;
    }
    out[out.length - 1] = to.slice();
    return out;
  };
  const S = new WeakMap();
  const run = (el, to, k, d) => {
    const s = S.get(el) || { v: [1, 0, 0] };
    let from = s.v;
    if (s.a && s.frames) { // где сейчас анимация
      const p = Math.min(1, (s.a.currentTime || 0) / (s.dur || 1)); from = s.frames[Math.min(s.frames.length - 1, Math.round(p * (s.frames.length - 1)))]; s.a.cancel();
    }
    const frames = [from].concat(spring(from, to, k, d));
    const dur = frames.length * 16.7;
    try {
      s.a = el.animate(frames.map((f) => ({ scale: String(f[0]), translate: f[1].toFixed(2) + 'px ' + f[2].toFixed(2) + 'px' })), { duration: dur, easing: 'linear', fill: 'forwards' });
    } catch (_) { return; }
    s.frames = frames; s.dur = dur; s.v = to; S.set(el, s);
    if (to[0] === 1 && !to[1] && !to[2]) s.a.onfinish = () => { if (S.get(el) === s && s.v === to) { s.a.cancel(); s.a = null; s.frames = null; s.v = [1, 0, 0]; } };
  };

  let cur = null, raf = 0, px = 0, py = 0;
  const paint = () => {
    raf = 0; if (!cur) return;
    const r = cur.el.getBoundingClientRect();
    const br = getComputedStyle(cur.el).borderRadius;
    glow.style.cssText = 'width:' + r.width + 'px;height:' + r.height + 'px;transform:translate(' + r.left + 'px,' + r.top + 'px);border-radius:' + br + ';background:radial-gradient(circle at ' + (px - r.left) + 'px ' + (py - r.top) + 'px,rgba(255,255,255,.16),rgba(255,255,255,.04) 45%,rgba(255,255,255,0) 72%)';
  };
  const target = (x, y) => {
    const { r, el } = cur, w = r.width, h = r.height;
    const grow = Math.min(0.12, 9 / Math.max(w, h)); // маленькие кнопки растут сильнее, большие чуть-чуть
    const reach = Math.min(6, w * 0.05), reachY = Math.min(4, h * 0.06);
    const tx = Math.tanh((x - (r.left + w / 2)) / (w / 2)) * reach;
    const ty = Math.tanh((y - (r.top + h / 2)) / (h / 2)) * reachY;
    return [1 + grow, tx, ty];
  };
  const down = (e) => {
    if (e.button > 0 || cur) return;
    const el = pick(e.target); if (!el) return;
    addGlow();
    cur = { el, id: e.pointerId, r: el.getBoundingClientRect(), x0: e.clientX, y0: e.clientY };
    px = e.clientX; py = e.clientY;
    if (canAnim) run(el, target(px, py), 0.2, 0.3);
    glow.classList.add('on'); if (!raf) raf = requestAnimationFrame(paint);
  };
  const move = (e) => {
    if (!cur || e.pointerId !== cur.id) return;
    px = e.clientX; py = e.clientY;
    // палец уехал далеко: это прокрутка, отпускаем
    if (Math.abs(py - cur.y0) > 14 && e.pointerType === 'touch') return up();
    if (canAnim) { const s = S.get(cur.el); const t = target(px, py); if (s && s.a && s.v) { s.v = t; try { s.a.effect.setKeyframes([{ scale: String(t[0]), translate: t[1].toFixed(2) + 'px ' + t[2].toFixed(2) + 'px' }]); s.frames = [t]; } catch (_) {} } }
    if (!raf) raf = requestAnimationFrame(paint);
  };
  const up = () => {
    if (!cur) return;
    const el = cur.el; cur = null;
    glow.classList.remove('on');
    if (canAnim) run(el, [1, 0, 0], 0.16, 0.22); // отпускание с лёгким перелётом
  };
  document.addEventListener('pointerdown', down, { capture: true, passive: true });
  window.addEventListener('pointermove', move, { capture: true, passive: true });
  window.addEventListener('pointerup', up, { capture: true, passive: true });
  window.addEventListener('pointercancel', up, { capture: true, passive: true });
  window.addEventListener('blur', up);
})();
