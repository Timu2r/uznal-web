// Аркады: Тетро, Блоки 8×8, 2048 и Сапёр. Рисуются на canvas, интернет не нужен.
// Грузится до основного скрипта, поэтому window.UZ берём только в момент игры.
(function () {
  'use strict';
  var W = window, D = document, U = function () { return W.UZ || {}; };
  var PAL = { t: '#2DD4BF', p: '#BF5AF2', y: '#FFD60A', r: '#FF375F', b: '#3B9EFF', o: '#FF9F0A', g: '#30D158' };
  var KEYS = ['t', 'p', 'y', 'r', 'b', 'o', 'g'];
  var GAMES = {
    tetris: { name: 'Тетро', sub: 'Собирай полные ряды', c: '#BF5AF2', a: '#4A2478', b: '#160B26' },
    blocks: { name: 'Блоки', sub: 'Заполняй поле 8×8', c: '#FF9F0A', a: '#7A4306', b: '#241302' },
    g2048: { name: '2048', sub: 'Складывай числа', c: '#FFD60A', a: '#6B530A', b: '#1F1804' },
    mines: { name: 'Сапёр', sub: 'Найди все мины', c: '#3B9EFF', a: '#124C80', b: '#06182A' }
  };
  var ORDER = ['tetris', 'blocks', 'g2048', 'mines'], TIME = [60, 90, 120];
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, lerp = function (a, b, k) { return a + (b - a) * k; };
  var out3 = function (k) { k = clamp(k, 0, 1); return 1 - Math.pow(1 - k, 3); }, back = function (k) { k = clamp(k, 0, 1); var c = 1.9; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
  var fmt = function (n) { return Math.floor(n).toLocaleString('ru-RU'); }, mmss = function (s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  var word = function (n, a, b, c) { var x = Math.abs(n) % 100, y = x % 10; return n + ' ' + (y === 1 && x !== 11 ? a : y > 1 && y < 5 && (x < 12 || x > 14) ? b : c); };
  // случайность с зерном: в батле у обоих выпадает одно и то же, а сохранённая партия продолжается честно
  function Rnd(s) { this.s = s >>> 0 || 1; }
  Rnd.prototype.n = function () { var t = (this.s = (this.s + 0x6D2B79F5) >>> 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  Rnd.prototype.i = function (k) { return Math.floor(this.n() * k); };
  var seed = function () { return Math.floor(Math.random() * 4294967295) + 1; };

  // ---------- звук
  var AC = null, BUF = {}, SND = ['move', 'turn', 'lock', 'drop', 'clear', 'big', 'pop', 'slide', 'over', 'boom', 'flag', 'record', 'tick'], VOL = { move: .35, turn: .5, lock: .55, drop: .7, slide: .5, tick: .8, flag: .7, pop: .8 };
  function audio() {
    if (!AC) { try { AC = new (W.AudioContext || W.webkitAudioContext)(); } catch (e) { return; } SND.forEach(function (k) { fetch('./arc/' + k + '.mp3').then(function (r) { return r.arrayBuffer(); }).then(function (b) { AC.decodeAudioData(b, function (x) { BUF[k] = x; }, function () {}); }).catch(function () {}); }); }
    if (AC.state === 'suspended') AC.resume().catch(function () {});
  }
  function snd(k, rate, vol) {
    var Z = U(); if (!AC || !BUF[k] || !Z.s || Z.s.settings.sound === false) return;
    var v = (Z.volume ? Z.volume() : 70) / 100 * .6 * (VOL[k] || 1) * (vol || 1); if (v <= 0) return;
    try { var s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[k]; s.playbackRate.value = rate || 1; g.gain.value = v; s.connect(g); g.connect(AC.destination); s.start(); } catch (e) { /* звук не должен ломать игру */ }
  }
  // Telegram бросает ошибку на незнакомый вид вибрации. Раньше из-за этого ход обрывался на середине и новые фигуры не выдавались
  var buzz = function (k) { try { var Z = U(), H = W.Telegram && W.Telegram.WebApp && W.Telegram.WebApp.HapticFeedback; if (k === 'medium') { if (H && Z.s && Z.s.settings.vibro) H.impactOccurred('medium'); } else if (Z.vibrate) Z.vibrate(k); } catch (e) { /* вибрация не должна ломать игру */ } };

  // ---------- кубик: плоская плитка с косым бликом, как полосы на карточках игры
  function hex(c) { return [1, 3, 5].map(function (i) { return parseInt(c.slice(i, i + 2), 16); }); }
  function mix(a, b, k) { var x = hex(a), y = hex(b); return '#' + x.map(function (v, i) { return Math.round(lerp(v, y[i], k)).toString(16).padStart(2, '0'); }).join(''); }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  var SPR = {};
  function sprite(col, s) {
    var S = Math.max(2, Math.round(s)), k = col + S; if (SPR[k]) return SPR[k];
    var v = D.createElement('canvas'), c = v.getContext('2d'); v.width = v.height = S; var g = Math.max(1, S * .035), z = S - g * 2, r = S * .2;
    rr(c, g, g, z, z, r); c.fillStyle = mix(col, '#000000', .42); c.fill();
    rr(c, g, g, z, z * .9, r); var l = c.createLinearGradient(0, g, 0, S); l.addColorStop(0, mix(col, '#FFFFFF', .2)); l.addColorStop(1, mix(col, '#000000', .1)); c.fillStyle = l; c.fill();
    c.save(); rr(c, g, g, z, z * .9, r); c.clip(); c.fillStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(S * .3, 0); c.lineTo(S * .56, 0); c.lineTo(S * .3, S); c.lineTo(S * .04, S); c.fill();
    c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(0, g, S, Math.max(1, S * .05)); c.restore();
    return (SPR[k] = v);
  }
  // всё рисуем в пикселях экрана, поэтому кубики резкие на любом телефоне
  function cube(c, col, x, y, s, a) { if (a !== undefined) { if (a <= 0) return; c.globalAlpha = a; } c.drawImage(sprite(col, s), Math.round(x), Math.round(y), Math.round(s), Math.round(s)); if (a !== undefined) c.globalAlpha = 1; }
  function hole(c, x, y, s) { var g = Math.max(1, s * .04); rr(c, x + g, y + g, s - g * 2, s - g * 2, s * .18); c.fill(); }
  function text(c, t, x, y, z, col, al) { c.font = 'italic 900 ' + z + 'px "Exo 2",sans-serif'; c.textAlign = al || 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, x, y); }

  // ---------- общая часть всех игр
  function Game(o) {
    this.o = o; this.host = o.host; this.id = o.id; this.battle = o.battle || null; this.rnd = new Rnd(o.seed || seed()); this.score = 0; this.shown = 0; this.over = false; this.paused = false; this.fx = []; this.fl = []; this.shake = 0; this.t = 0; this.sec = 0;
  }
  Game.prototype = {
    mount: function () {
      var h = this.host, me = this, c; h.innerHTML = '<div class="arc-st">' + this.stats().map(function (s) { return '<div><span>' + s[1] + '</span><b data-s="' + s[0] + '">' + (s[2] || 0) + '</b></div>'; }).join('') + '</div>' + (this.top ? this.top() : '') + '<div class="arc-cv"><canvas></canvas></div><div class="arc-ct">' + (this.ctrl ? this.ctrl() : '') + '</div>';
      this.box = h.querySelector('.arc-cv'); this.cv = c = h.querySelector('canvas'); this.c = c.getContext('2d'); c.setAttribute('role', 'img'); c.setAttribute('aria-label', GAMES[this.id].name);
      this.fit(); this.ro = W.ResizeObserver ? new ResizeObserver(function () { me.fit(); }) : null; if (this.ro) this.ro.observe(this.box);
      this.L = []; this.on(c, 'pointerdown', function (e) { audio(); if (me.live()) { try { c.setPointerCapture(e.pointerId); } catch (x) { /* палец уже поднят */ } me.down && me.down(me.pt(e), e); } e.preventDefault(); });
      this.on(c, 'pointermove', function (e) { me.move && me.move(me.pt(e), e); }); var up = function (e) { me.up && me.up(me.pt(e), e); }; this.on(c, 'pointerup', up); this.on(c, 'pointercancel', function (e) { me.drop0 ? me.drop0() : up(e); });
      this.on(c, 'contextmenu', function (e) { e.preventDefault(); }); this.on(W, 'keydown', function (e) { if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (me.live() && me.key && me.key(e.code, e.repeat)) { audio(); e.preventDefault(); } }); this.on(W, 'keyup', function (e) { me.keyup && me.keyup(e.code); });
      this.on(D, 'visibilitychange', function () { if (D.hidden && !me.battle && !me.over) { me.keep(); if (me.pausable && me.score) me.o.pause && me.o.pause(); } me.last = 0; });
      this.last = 0; this.dead = false; var loop = function (n) { if (me.dead) return; me.raf = requestAnimationFrame(loop); var dt = me.last ? Math.min(60, n - me.last) : 16; me.last = n; me.frame(dt); }; this.raf = requestAnimationFrame(loop); this.ui();
    },
    on: function (el, ev, f) { el.addEventListener(ev, f, { passive: false }); this.L.push([el, ev, f]); },
    destroy: function () { if (this.dead) return; this.dead = true; cancelAnimationFrame(this.raf); this.L.forEach(function (l) { l[0].removeEventListener(l[1], l[2]); }); if (this.ro) this.ro.disconnect(); clearInterval(this.rep); if (!this.over && !this.battle) this.keep(); },
    live: function () { return !this.over && !this.paused && !this.dead && !(this.ice > 0); },
    pt: function (e) { var r = this.cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * this.dpr, y: (e.clientY - r.top) * this.dpr, k: this.dpr }; },
    fit: function () { var w = this.box.clientWidth, h = this.box.clientHeight; if (!w || !h) return; this.dpr = Math.min(3, W.devicePixelRatio || 1); this.w = Math.round(w * this.dpr); this.h = Math.round(h * this.dpr); this.cv.width = this.w; this.cv.height = this.h; this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px'; this.lay(); },
    frame: function (dt) {
      if (!this.w) return; if (!this.paused) { this.t += dt; if (!this.over) this.sec += dt / 1000; if (this.ice > 0) this.ice -= dt; this.step(dt); this.clock(); }
      if (this.shown !== this.score) { this.shown += (this.score - this.shown) * Math.min(1, dt / 90); if (Math.abs(this.score - this.shown) < 1) this.shown = this.score; this.set('score', fmt(this.shown)); if (!this.battle && this.id !== 'mines' && this.shown > (this.best || 0)) this.set('best', fmt(this.shown)); }
      var c = this.c, s = this.shake > .3 ? this.shake * this.dpr : 0; this.shake *= Math.pow(.86, dt / 16); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.w, this.h); if (s) c.translate((Math.random() - .5) * s, (Math.random() - .5) * s); this.draw(c, dt); this.drawFx(c, dt);
    },
    // в батле время общее: считаем от начала раунда, а не от первого хода
    clock: function () {
      var b = this.battle; if (!b || this.over) return; var left = b.T - (Date.now() - b.t0) / 1000, n = Math.ceil(left);
      if (n !== this.lt) { this.lt = n; if (n <= 5 && n > 0) { snd('tick', 1 + (5 - n) * .06); buzz('light'); } } if (b.live) b.live(this.score); if (left <= 0) this.stop();
    },
    stop: function () { if (this.over) return; this.over = true; this.say('Время!', '#FFFFFF'); snd('big'); buzz('success'); this.o.done && this.o.done(this.score); },
    set: function (k, v) { var e = this.host.querySelector('[data-s="' + k + '"]'); if (e && e.textContent !== String(v)) { e.textContent = v; e.style.fontSize = String(v).length > 7 ? '16px' : ''; } },
    add: function (n, x, y, t, col) { this.score = Math.max(0, this.score + n); if (x !== undefined) this.fl.push({ x: x, y: y, t: 0, s: t || (n > 0 ? '+' + n : '−' + -n), c: col || '#FFFFFF' }); },
    say: function (t, col) { this.fl.push({ x: this.w / 2, y: this.h * .42, t: 0, s: t, c: col || '#FFFFFF', big: 1 }); },
    burst: function (x, y, s, col, n) { for (var i = 0; i < (n || 5) && this.fx.length < 260; i++) { var a = Math.random() * 6.28, v = (.08 + Math.random() * .3) * s / 10; this.fx.push({ x: x + (Math.random() - .5) * s * .7, y: y + (Math.random() - .5) * s * .7, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .1 * s / 10, r: s * (.1 + Math.random() * .16), c: col, t: 0, m: 380 + Math.random() * 380, a: a }); } },
    drawFx: function (c, dt) {
      var i, p, k; for (i = this.fx.length - 1; i >= 0; i--) { p = this.fx[i]; p.t += dt; if (p.t > p.m) { this.fx.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += .00065 * dt * this.dpr; k = 1 - p.t / p.m; c.save(); c.globalAlpha = Math.min(1, k * 1.6); c.translate(p.x, p.y); c.rotate(p.a + p.t * .006); c.fillStyle = p.c; c.fillRect(-p.r / 2, -p.r / 2, p.r, p.r); c.restore(); }
      for (i = this.fl.length - 1; i >= 0; i--) { p = this.fl[i]; p.t += dt; var m = p.big ? 1300 : 850; if (p.t > m) { this.fl.splice(i, 1); continue; } k = p.t / m; c.save(); c.globalAlpha = k > .7 ? (1 - k) / .3 : 1; var z = (p.big ? 40 : 21) * this.dpr, q = back(p.t / 200); c.translate(clamp(p.x, z * 1.4, this.w - z * 1.4), p.y - k * 34 * this.dpr); c.scale(.6 + .4 * q, .6 + .4 * q); c.font = 'italic 900 ' + z + 'px "Exo 2",sans-serif'; var tw = c.measureText(p.s).width; if (tw > this.w * .92) z *= this.w * .92 / tw; c.lineWidth = z * .24; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'italic 900 ' + z + 'px "Exo 2",sans-serif'; c.strokeText(p.s, 0, 0); text(c, p.s, 0, 0, z, p.c); c.restore(); }
    },
    end: function (x) { if (this.over) return; this.over = true; forget(this.id); if (!this.rev) this.was0 = rec(this.id).best; x = Object.assign({ help: this.rev || 0, paid: this.paid || 0, was0: this.was0 }, x); var me = this, r; try { r = finish(this.id, this.score, x); this.paid = (this.paid || 0) + r.pts; } catch (e) { r = Object.assign({ id: this.id, score: this.score, best: this.score, was: 0, rec: false, pts: 0 }, x); } setTimeout(function () { if (!me.dead) { me.ui(); snd(r.rec ? 'record' : 'over'); buzz(r.rec ? 'success' : 'error'); me.o.over && me.o.over(r); } }, x && x.wait || 700); },
    // второй шанс за подсказку: счёт остаётся, а поле каждая игра расчищает по-своему
    canRev: function () { return !this.battle && this.over && !this.won && (this.rev || 0) < 3; },
    revive: function () { if (!this.canRev()) return false; this.rev = (this.rev || 0) + 1; this.over = false; this.gone = 0; this.paused = false; this.fx = []; this.fl = []; this.shake = 8; this.again(); this.say('Второй шанс!', PAL.y); snd('big'); buzz('success'); this.ui(); this.keep(); return true; },
    keep: function () { if (this.over || this.battle) return; var d = this.dump && this.dump(); try { if (d) localStorage.setItem('uz-arc-' + this.id, JSON.stringify(Object.assign({ sc: this.score, sec: Math.round(this.sec), rs: this.rnd.s, rv: this.rev | 0, pd: this.paid | 0, w0: this.was0 | 0 }, d))); } catch (e) { /* память телефона полна */ } },
    load: function () { var d = saved(this.id); if (!d || this.battle) return false; try { this.score = this.shown = d.sc | 0; this.sec = d.sec || 0; this.rnd.s = d.rs; this.rev = d.rv | 0; this.paid = d.pd | 0; this.was0 = d.w0 | 0; this.restore(d); return true; } catch (e) { forget(this.id); return false; } },
    ui: function () { this.set('score', fmt(this.score)); }
  };
  var saved = function (id) { try { return JSON.parse(localStorage.getItem('uz-arc-' + id) || 'null'); } catch (e) { return null; } }, forget = function (id) { try { localStorage.removeItem('uz-arc-' + id); } catch (e) { /* нет доступа */ } };
  function make(F, p) { F.prototype = Object.assign(Object.create(Game.prototype), p); return F; }

  // ---------- рекорды и очки
  function store() { var s = U().s || {}; return s.arc || (s.arc = {}); }
  var DAY_MAX = 60;
  function rec(id) { var a = store(); return a[id] || (a[id] = { best: 0, n: 0 }); }
  function finish(id, score, x) {
    var Z = U(), r = rec(id), isRec = false, was = x.help ? x.was0 : r.best, paid = x.paid || 0; if (!x.help) r.n++;
    if (id === 'mines') { r.t = r.t || [0, 0, 0]; if (x.win) { r.w = (r.w || 0) + 1; was = r.t[x.lv]; if (!x.help && (!was || x.time < was)) { isRec = true; r.t[x.lv] = x.time; } } }
    else if (score > r.best) { isRec = score > 0 && was > 0 && score > was; r.best = score; }
    var a = store(), d = new Date().toISOString().slice(0, 10); if (a.day !== d) { a.day = d; a.got = 0; }
    var want = id === 'tetris' ? score / 400 : id === 'blocks' ? score / 1200 : id === 'g2048' ? score / 500 : x.win ? [4, 8, 14][x.lv] : 0, p = Math.max(0, Math.min(20 - paid, Math.floor(want) - paid, DAY_MAX - (a.got || 0)));
    a.got = (a.got || 0) + p; if (score > 0 || x.win) Z.touchStreak && Z.touchStreak(); if (p) Z.addPoints(p, 'Аркады', GAMES[id].name); else Z.save && Z.save();
    return Object.assign({ id: id, score: score, best: r.best, was: was, rec: isRec, pts: p, full: !p && Math.floor(want) > paid && a.got >= DAY_MAX }, x);
  }

  // ---------- 1. Тетро
  var SH = { I: ['....', '1111', '....', '....'], O: ['11', '11'], T: ['.1.', '111', '...'], S: ['.11', '11.', '...'], Z: ['11.', '.11', '...'], J: ['1..', '111', '...'], L: ['..1', '111', '...'] }, SC = { I: 'r', O: 't', T: 'o', S: 'b', Z: 'y', J: 'g', L: 'p' };
  var ROT = {}; Object.keys(SH).forEach(function (k) { var m = SH[k].map(function (r) { return r.split('').map(function (x) { return x === '1' ? 1 : 0; }); }); ROT[k] = [0, 1, 2, 3].map(function () { var q = m; m = m[0].map(function (_, i) { return m.map(function (r) { return r[i]; }).reverse(); }); return q; }); });
  var KJ = { 0: [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]], 1: [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]], 2: [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]], 3: [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]] }, KI = { 0: [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]], 1: [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]], 2: [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]], 3: [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]] };
  var CW = 10, CH = 20, HID = 2;
  // кнопки под полем: на телефоне сначала включены, на компьютере выключены, дальше как решит игрок
  var finger = function () { try { return W.matchMedia('(pointer: coarse)').matches; } catch (e) { return true; } }, keysOn = function () { var k = store().kb; return k === undefined ? finger() : !!k; };
  var Tetris = make(function (o) { Game.call(this, o); this.pausable = true; this.f = this.empty(); this.q = []; this.hold = ''; this.held = false; this.lines = 0; this.combo = -1; this.wipe = null; this.fall = []; if (!this.load()) this.next(); }, {
    empty: function () { var a = []; for (var i = 0; i < CH + HID; i++) a.push(new Array(CW).fill('')); return a; },
    stats: function () { this.best = rec('tetris').best; return this.battle ? [['score', 'Очки'], ['lines', 'Ряды']] : [['score', 'Очки'], ['best', 'Рекорд', fmt(this.best)], ['lines', 'Ряды'], ['lvl', 'Уровень', 1]]; },
    ctrl: function () { var B = function (k, l, d) { return '<button data-b="' + k + '" aria-label="' + l + '"' + (k === 'turn' ? ' class="m"' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg></button>'; }; return '<div class="arc-bt">' + B('left', 'Влево', 'M15 5l-7 7 7 7') + B('right', 'Вправо', 'M9 5l7 7-7 7') + B('soft', 'Быстрее вниз', 'M5 9l7 7 7-7') + B('hard', 'Бросить', 'M5 5l7 7 7-7M5 12l7 7 7-7') + B('turn', 'Повернуть', 'M20 4v6h-6M20 10a8 8 0 1 0 .3 5') + '</div>'; },
    mount: function () {
      Game.prototype.mount.call(this); var me = this; this.btns();
      this.host.querySelectorAll('[data-b]').forEach(function (b) {
        var k = b.dataset.b, off = function () { clearTimeout(me.dl); clearInterval(me.rep); if (k === 'soft') me.fast = false; };
        me.on(b, 'pointerdown', function (e) { e.preventDefault(); audio(); off(); if (!me.live()) return; try { b.setPointerCapture(e.pointerId); } catch (x) { /* */ } if (k === 'soft') { me.fast = true; return; } me.act(k); if (k === 'left' || k === 'right') me.dl = setTimeout(function () { me.rep = setInterval(function () { me.act(k); }, 42); }, 170); });
        me.on(b, 'pointerup', off); me.on(b, 'pointercancel', off); me.on(b, 'contextmenu', function (e) { e.preventDefault(); });
      });
    },
    btns: function (v) { if (v !== undefined) { store().kb = v ? 1 : 0; U().save && U().save(); } var c = this.host.querySelector('.arc-ct'); if (c) c.style.display = keysOn() ? '' : 'none'; },
    // клавиатура: стрелки, вверх или X по часовой, Z против, пробел бросает, C или Shift кладёт в запас
    key: function (c, rep) { var me = this, k = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'turn', KeyW: 'turn', KeyX: 'turn', KeyZ: 'back', Space: 'hard', KeyC: 'hold', ShiftLeft: 'hold', ShiftRight: 'hold' }[c]; if (c === 'ArrowDown' || c === 'KeyS') { this.fast = true; return true; } if (!k) return false; if (rep) return true; this.act(k); if (k === 'left' || k === 'right') { clearTimeout(this.dl); clearInterval(this.rep); this.kd = c; this.dl = setTimeout(function () { me.rep = setInterval(function () { me.act(k); }, 40); }, 160); } return true; },
    keyup: function (c) { if (c === 'ArrowDown' || c === 'KeyS') this.fast = false; if (c === this.kd) { clearTimeout(this.dl); clearInterval(this.rep); this.kd = ''; } },
    act: function (k) { if (!this.live() || !this.p || this.wipe) return; if (k === 'left' || k === 'right') { if (this.shift(k === 'left' ? -1 : 1, 0)) { snd('move'); } } else if (k === 'turn') this.turn(1); else if (k === 'back') this.turn(-1); else if (k === 'hard') this.hard(); else if (k === 'hold') this.swap(); },
    bag: function () { while (this.q.length < 6) { var b = Object.keys(SH), i, j, t; for (i = b.length - 1; i > 0; i--) { j = this.rnd.i(i + 1); t = b[i]; b[i] = b[j]; b[j] = t; } this.q = this.q.concat(b); } },
    next: function (k) {
      this.bag(); var n = k || this.q.shift(); this.bag(); this.p = { k: n, r: 0, x: n === 'O' ? 4 : 3, y: n === 'I' ? 0 : HID - 2, dy: 0 }; if (!k) this.held = false; this.g = 0; this.lk = 0; this.lr = 0;
      if (!this.ok(this.p.x, this.p.y, 0)) this.dead0(); else if (this.ok(this.p.x, this.p.y + 1, 0)) this.p.y++;
    },
    dead0: function () {
      this.p = null; if (this.battle) { var me = this; this.fall = []; this.f.forEach(function (r, y) { r.forEach(function (c, x) { if (c) me.burst(me.bx + (x + .5) * me.s, me.by + (y - HID + .5) * me.s, me.s, PAL[c], 2); }); }); this.f = this.empty(); this.combo = -1; this.shake = 14; this.add(-Math.min(200, this.score), this.bx + this.s * 5, this.h * .4, 'Завал! −200', '#FF6B81'); snd('boom'); buzz('error'); this.next(); return; }
      this.gone = this.t; this.shake = 12; snd('boom'); this.end({ lines: this.lines, wait: 1250 });
    },
    again: function () { var me = this; this.f.forEach(function (r, y) { r.forEach(function (c, x) { if (c) me.burst(me.bx + (x + .5) * me.s, me.by + (y - HID + .5) * me.s, me.s, PAL[c], 2); }); }); this.f = this.empty(); this.fall = []; this.wipe = null; this.combo = -1; this.fast = false; this.next(); },
    swap: function () { if (this.held || !this.p) return; var k = this.p.k, h = this.hold; this.hold = k; snd('flag'); this.next(h || undefined); this.held = true; },
    ok: function (x, y, r, k) { var m = ROT[k || this.p.k][r], i, j; for (j = 0; j < m.length; j++) for (i = 0; i < m.length; i++) if (m[j][i]) { var X = x + i, Y = y + j; if (X < 0 || X >= CW || Y >= CH + HID || (Y >= 0 && this.f[Y][X])) return false; } return true; },
    shift: function (dx, dy) { var p = this.p; if (!p || this.wipe || !this.ok(p.x + dx, p.y + dy, p.r)) return false; p.x += dx; p.y += dy; if (dx) { p.ax = -dx; p.at = this.t; } this.touch(); return true; },
    touch: function () { if (this.lk && this.lr < 14) { this.lk = 0; this.lr++; } },
    turn: function (dir) { var p = this.p; if (p.k === 'O') { snd('turn'); return; } var r = (p.r + dir + 4) % 4, K = (p.k === 'I' ? KI : KJ)[dir > 0 ? p.r : r], i; if (dir < 0) K = K.map(function (q) { return [-q[0], -q[1]]; }); for (i = 0; i < 5; i++) if (this.ok(p.x + K[i][0], p.y - K[i][1], r)) { p.x += K[i][0]; p.y -= K[i][1]; p.r = r; p.rt = this.t; this.touch(); snd('turn'); buzz('light'); return; } },
    ghost: function () { var y = this.p.y; while (this.ok(this.p.x, y + 1, this.p.r)) y++; return y; },
    hard: function () { var y = this.ghost(), n = y - this.p.y; this.trail = { x: this.p.x, y0: this.p.y, y1: y, k: this.p.k, r: this.p.r, t: this.t }; this.p.y = y; this.score += n * 2; this.shake = Math.max(this.shake, 3 + n * .2); snd('drop'); buzz('medium'); this.lock(); },
    lock: function () {
      var p = this.p, m = ROT[p.k][p.r], me = this, full = [], i, j; for (j = 0; j < m.length; j++) for (i = 0; i < m.length; i++) if (m[j][i] && p.y + j >= 0) this.f[p.y + j][p.x + i] = SC[p.k];
      this.put = { x: p.x, y: p.y, m: m, t: this.t }; this.p = null; this.f.forEach(function (r, y) { if (r.every(Boolean)) full.push(y); });
      if (!full.length) { this.combo = -1; if (!this.trail || this.trail.t !== this.t) snd('lock'); this.next(); return; }
      this.combo++; var n = full.length, lv = this.battle ? 1 : this.level(), v = [0, 100, 300, 500, 800][n] * lv + this.combo * 50 * lv, y = me.by + (full[0] - HID + .5) * me.s, left = this.f.some(function (r, q) { return full.indexOf(q) < 0 && r.some(Boolean); });
      this.lines += n; this.set('lines', this.lines); if (!left) v += 1000; this.add(v, this.bx + this.s * 5, y); if (!left) this.say('Чистое поле!', PAL.y); else if (n === 4) this.say('Тетро!', PAL.t); else if (this.combo > 1) this.say('Комбо ×' + this.combo, PAL.o);
      full.forEach(function (q) { me.f[q].forEach(function (c, x) { me.burst(me.bx + (x + .5) * me.s, me.by + (q - HID + .5) * me.s, me.s, PAL[c], n === 4 ? 5 : 3); }); }); this.wipe = { r: full, t: 0 }; this.shake = Math.max(this.shake, n * 3); snd(n === 4 ? 'big' : 'clear', 1 + Math.min(6, this.combo) * .08); buzz(n === 4 ? 'success' : 'medium'); this.set('lvl', this.level());
    },
    level: function () { return this.battle ? 3 + Math.floor((Date.now() - this.battle.t0) / 20000) : 1 + Math.floor(this.lines / 10); },
    step: function (dt) {
      if (this.wipe) { this.wipe.t += dt; if (this.wipe.t > 230) { var r = this.wipe.r, f = this.f, me = this, off = []; for (var y = CH + HID - 1, n = 0; y >= 0; y--) { if (r.indexOf(y) >= 0) { n++; continue; } off[y + n] = n; } this.f = f.filter(function (_, q) { return r.indexOf(q) < 0; }); while (this.f.length < CH + HID) this.f.unshift(new Array(CW).fill('')); this.fall = off; this.ft = this.t; this.wipe = null; this.next(); me.keep(); } return; }
      if (this.over || !this.p) return; var gap = Math.max(45, 800 * Math.pow(.82, this.level() - 1)); if (this.fast) gap = Math.min(gap, 45); this.g += dt;
      while (this.g >= gap && this.p) { this.g -= gap; if (this.ok(this.p.x, this.p.y + 1, this.p.r)) { this.p.y++; if (this.fast) this.score++; } else break; }
      if (this.p && !this.ok(this.p.x, this.p.y + 1, this.p.r)) { this.g = 0; this.lk += dt; if (this.lk > (this.fast ? 160 : 480)) this.lock(); } else this.lk = 0;
    },
    lay: function () { var d = this.dpr, side = 74 * d; this.s = Math.floor(Math.min((this.w - side - 10 * d) / CW, (this.h - 4 * d) / CH)); var bw = this.s * CW, all = bw + 10 * d + side; this.bx = Math.round((this.w - all) / 2); this.by = Math.round((this.h - this.s * CH) / 2); this.sx = this.bx + bw + 10 * d; this.sw = side; },
    draw: function (c) {
      var s = this.s, x0 = this.bx, y0 = this.by, d = this.dpr, me = this, x, y, i, j; rr(c, x0 - 4 * d, y0 - 4 * d, s * CW + 8 * d, s * CH + 8 * d, 14 * d); c.fillStyle = '#141416'; c.fill(); c.fillStyle = '#1D1D20'; for (y = 0; y < CH; y++) for (x = 0; x < CW; x++) hole(c, x0 + x * s, y0 + y * s, s);
      var fk = this.ft ? out3((this.t - this.ft) / 160) : 1, dk = this.gone ? (this.t - this.gone) / 1000 : -1;
      for (y = HID; y < CH + HID; y++) for (x = 0; x < CW; x++) { var q = this.f[y][x]; if (!q) continue; var wp = this.wipe && this.wipe.r.indexOf(y) >= 0, dy = this.fall[y] ? -(1 - fk) * this.fall[y] * s : 0, col = PAL[q]; if (dk >= 0 && (CH + HID - 1 - y) / CH < dk * 1.3) col = '#3A3A3E'; if (wp) { var k = this.wipe.t / 230, e = Math.abs(x - 4.5) / 5; if (k > e * .7 + .15) continue; cube(c, '#FFFFFF', x0 + x * s, y0 + (y - HID) * s, s); } else cube(c, col, x0 + x * s, y0 + (y - HID) * s + dy, s); }
      if (this.put && this.t - this.put.t < 170) { c.globalAlpha = .55 * (1 - (this.t - this.put.t) / 170); c.fillStyle = '#FFFFFF'; for (j = 0; j < this.put.m.length; j++) for (i = 0; i < this.put.m.length; i++) if (this.put.m[j][i] && this.put.y + j >= HID) hole(c, x0 + (this.put.x + i) * s, y0 + (this.put.y + j - HID) * s, s); c.globalAlpha = 1; }
      if (this.trail && this.t - this.trail.t < 200) { var T = this.trail, m = ROT[T.k][T.r], tk = 1 - (this.t - T.t) / 200; for (i = 0; i < m.length; i++) { var h = m.findIndex(function (r) { return r[i]; }); if (h < 0) continue; var ya = Math.max(0, T.y0 + h - HID) * s, yb = Math.max(0, T.y1 + h - HID) * s; if (yb <= ya) continue; var g = c.createLinearGradient(0, y0 + ya, 0, y0 + yb); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,' + .22 * tk + ')'); c.fillStyle = g; c.fillRect(x0 + (T.x + i) * s + 1, y0 + ya, s - 2, yb - ya); } }
      if (this.p) {
        var p = this.p, M = ROT[p.k][p.r], gy = this.ghost(), co = PAL[SC[p.k]], ax = p.at && this.t - p.at < 60 ? p.ax * (1 - (this.t - p.at) / 60) * s : 0;
        for (j = 0; j < M.length; j++) for (i = 0; i < M.length; i++) if (M[j][i]) { if (gy + j >= HID && gy !== p.y) { var zz = Math.max(1, s * .06); rr(c, x0 + (p.x + i) * s + zz, y0 + (gy + j - HID) * s + zz, s - zz * 2, s - zz * 2, s * .18); c.strokeStyle = co; c.globalAlpha = .6; c.lineWidth = Math.max(1, 1.5 * d); c.stroke(); c.globalAlpha = 1; } }
        for (j = 0; j < M.length; j++) for (i = 0; i < M.length; i++) if (M[j][i] && p.y + j >= HID) cube(c, co, x0 + (p.x + i) * s + ax, y0 + (p.y + j - HID) * s, s);
      }
      // справа: запас и что выпадет дальше
      var bh = 74 * d, bx = this.sx, u = 14.5 * d, card = function (yy, hh, t) { rr(c, bx, yy, me.sw, hh, 14 * d); c.fillStyle = '#1C1C1E'; c.fill(); c.font = '600 ' + 11 * d + 'px -apple-system,Inter,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = '#98989F'; c.fillText(t, bx + me.sw / 2, yy + 17 * d); }, mini = function (k, cx, cy, a) { var m = ROT[k][0], ys = m.map(function (r, q) { return r.some(Boolean) ? q : -1; }).filter(function (q) { return q >= 0; }), w = m.length * u, hh = ys.length * u; ys.forEach(function (q, n) { m[q].forEach(function (v, z) { if (v) cube(c, PAL[SC[k]], cx - w / 2 + z * u, cy - hh / 2 + n * u, u, a); }); }); };
      card(y0 - 4 * d, bh, 'Запас'); this.hb = { x: bx, y: y0 - 4 * d, w: this.sw, h: bh }; if (this.hold) mini(this.hold, bx + this.sw / 2, y0 + 41 * d, this.held ? .35 : 1); else { c.fillStyle = '#48484A'; c.font = '500 ' + 11 * d + 'px -apple-system,Inter,sans-serif'; c.fillText('нажми', bx + this.sw / 2, y0 + 44 * d); }
      card(y0 + bh + 4 * d, 122 * d, 'Дальше'); for (i = 0; i < 2; i++) if (this.q[i]) mini(this.q[i], bx + this.sw / 2, y0 + bh + (47 + i * 46) * d, i ? .75 : 1);
      // тумблер: играть с кнопками или только пальцем
      var ky = y0 + bh + 134 * d, on = keysOn(), kw = 42 * d, kx = bx + (this.sw - kw) / 2; card(ky, 62 * d, 'Кнопки'); this.kb = { x: bx, y: ky, w: this.sw, h: 62 * d }; this.kn = lerp(this.kn === undefined ? +on : this.kn, +on, .3); rr(c, kx, ky + 26 * d, kw, 24 * d, 12 * d); c.fillStyle = on ? '#2DD4BF' : '#48484A'; c.fill(); c.beginPath(); c.arc(kx + (12 + 18 * this.kn) * d, ky + 38 * d, 9.5 * d, 0, 7); c.fillStyle = '#FFFFFF'; c.fill();
      // первые игры: коротко, как управлять
      if (!this.battle && !this.over && rec('tetris').n < 3 && !this.lines && this.sec < 9) { var ha = Math.min(1, (9 - this.sec) / 1.5, this.sec * 2), hh = finger() ? ['Веди вбок: двигать', 'Тап: повернуть', 'Смахни вниз: бросить'] : ['Стрелки: двигать', 'Вверх: повернуть', 'Пробел: бросить']; c.globalAlpha = ha; hh.forEach(function (q, n) { text(c, q, x0 + s * 5, y0 + s * (9 + n * 1.35), s * .72, n ? '#D1D1D6' : '#FFFFFF'); }); c.globalAlpha = 1; }
    },
    down: function (p) { var h = this.hb; var q = this.kb; if (h && p.x > h.x - 6 && p.y < h.y + h.h + 8) { this.act('hold'); this.z = null; return; } if (q && p.x > q.x - 6 && p.y > q.y - 6 && p.y < q.y + q.h + 10) { this.z = null; this.btns(!keysOn()); snd('flag'); buzz('light'); return; } this.z = { x: p.x, y: p.y, cx: p.x, cy: p.y, t: performance.now(), mv: false, id: this.p, vy: 0, ly: p.y, lt: performance.now() }; },
    move: function (p) {
      var z = this.z; if (!z || !this.live() || !this.p) return; if (z.id !== this.p) { z.id = this.p; z.cx = p.x; z.cy = p.y; z.y = p.y; z.mv = true; } var st = this.s * .92, n = performance.now(); z.vy = lerp(z.vy, (p.y - z.ly) / Math.max(1, n - z.lt), .5); z.ly = p.y; z.lt = n;
      while (p.x - z.cx > st && !z.dn) { z.cx += st; z.mv = true; if (!this.shift(1, 0)) break; snd('move'); } while (z.cx - p.x > st && !z.dn) { z.cx -= st; z.mv = true; if (!this.shift(-1, 0)) break; snd('move'); }
      if (p.y - z.cy > this.s * 1.3 && Math.abs(p.y - z.y) > Math.abs(p.x - z.x) * 1.2) { z.dn = true; z.mv = true; z.cy += this.s * .9; if (this.shift(0, 1)) this.score++; }
    },
    up: function (p) { var z = this.z; this.z = null; if (!z || !this.live() || !this.p || z.id !== this.p) return; var dy = p.y - z.y, dx = p.x - z.x; if (dy > 40 * p.k && z.vy > .75 * p.k && Math.abs(dy) > Math.abs(dx)) { this.act('hard'); return; } if (dy < -46 * p.k && Math.abs(dy) > Math.abs(dx) * 1.3) { this.act('hold'); return; } if (!z.mv && Math.abs(dx) + Math.abs(dy) < 14 * p.k) this.act('turn'); },
    ui: function () { Game.prototype.ui.call(this); this.set('lines', this.lines); this.set('lvl', this.level()); },
    dump: function () { return this.score || this.lines ? { f: this.f.map(function (r) { return r.map(function (x) { return x || '.'; }).join(''); }), q: this.q, h: this.hold, l: this.lines, k: this.p && this.p.k } : null; },
    restore: function (d) { this.f = d.f.map(function (r) { return r.split('').map(function (x) { return x === '.' ? '' : x; }); }); this.q = d.q; this.hold = d.h; this.lines = d.l; this.next(d.k || undefined); }
  });

  // ---------- 2. Блоки 8×8
  var BS = (function () {
    var L = [], put = function (w, rows) { L.push({ w: w, m: rows.map(function (r) { return r.split('').map(function (x) { return x === '1' ? 1 : 0; }); }) }); }, turn = function (w, rows, n) { var m = rows; for (var i = 0; i < n; i++) { put(w, m); var q = m; m = q[0].split('').map(function (_, a) { return q.map(function (r) { return r[a]; }).reverse().join(''); }); } };
    put(2, ['1']); turn(3, ['11'], 2); turn(4, ['111'], 2); turn(4, ['1111'], 2); turn(3, ['11111'], 2); put(7, ['11', '11']); put(4, ['111', '111', '111']); turn(4, ['111', '111'], 2); turn(2, ['10', '11'], 4); turn(2, ['100', '100', '111'], 4); turn(2, ['10', '10', '11'], 4); turn(2, ['01', '01', '11'], 4); turn(2, ['010', '111'], 4); turn(2, ['011', '110'], 2); turn(2, ['110', '011'], 2);
    // дальше фигуры только для одиночной игры: по диагонали, они пролезают на тесном поле
    turn(1.4, ['10', '01'], 2); turn(1, ['100', '010', '001'], 2); return L;
  })(), BN0 = BS.length - 4, BW = BS.slice(0, BN0).reduce(function (a, x) { return a + x.w; }, 0), BN = 8;
  // до этого счёта (или до своего рекорда, если он выше) игра на стороне игрока
  // ---- раздача фигур для Блоков. Поле хранится строками по 8 бит, поэтому перебор быстрый
  // p от 0 до 1: 0 помогаем как можем, 1 почти не помогаем. Тройка собирается прямо на текущем поле,
  // поэтому её можно поставить целиком. Потом её «проигрывает» невнимательный игрок: чем легче должно быть, тем чаще он обязан выжить
  var PC = (function () { var a = [], i; for (i = 0; i < 256; i++) { var n = 0, v = i; while (v) { n += v & 1; v >>= 1; } a.push(n); } return a; })();
  var BP = BS.map(function (s) { var h = s.m.length, w = s.m[0].length, r = s.m.map(function (q) { return q.reduce(function (a, v, x) { return a | (v << x); }, 0); }), P = [], x, y; for (y = 0; y + h <= 8; y++) for (x = 0; x + w <= 8; x++) P.push([y, r.map(function (v) { return v << x; })]); return { P: P, n: r.reduce(function (a, v) { return a + PC[v]; }, 0), w: s.w, h: h }; });
  function bFit(b, q) { for (var i = 0, y = q[0], r = q[1]; i < r.length; i++) if (b[y + i] & r[i]) return false; return true; }
  function bPut(b, q) { var o = b.slice(), i, n = 0, c = 255, m = 0; for (i = 0; i < q[1].length; i++) o[q[0] + i] |= q[1][i]; for (i = 0; i < 8; i++) c &= o[i]; for (i = 0; i < 8; i++) if (o[i] === 255) m |= 1 << i; n = PC[c] + PC[m]; if (n) for (i = 0; i < 8; i++) o[i] = m & (1 << i) ? 0 : o[i] & ~c; o.n = n; return o; }
  // насколько поле удобное: меньше рваных краёв и занятых клеток
  function bVal(b) { var i, s = 0, f = 0; for (i = 0; i < 8; i++) { s += PC[(b[i] ^ (b[i] >> 1)) & 127]; f += PC[b[i]]; if (i) s += PC[b[i] ^ b[i - 1]]; } return -s - f * .55; }
  function bBest(b, i, R, noise) { var P = BP[i].P, k, r = null, rs = -1e9; for (k = 0; k < P.length; k++) if (bFit(b, P[k])) { var o = bPut(b, P[k]), s = bVal(o) + o.n * 9 + (noise ? R() * noise : 0); if (s > rs) { rs = s; r = o; } } return r; }
  function bWays(b, i) { var P = BP[i].P, k, n = 0, c = 0; for (k = 0; k < P.length; k++) if (bFit(b, P[k])) { n++; if (bPut(b, P[k]).n) c = 1; } return [n, c]; }
  // одна фигура, которая точно влезает сейчас: чем теснее, тем меньше, охотнее та, что закроет ряд
  function bPick(b, p, R, L) {
    var fill = 0, W = [], sum = 0, i, k; for (i = 0; i < 8; i++) fill += PC[b[i]]; fill /= 64;
    for (i = 0; i < BP.length; i++) {
      var a = bWays(b, i), w = 0, n = BP[i].n;
      if (a[0]) { w = BP[i].w * Math.pow(Math.min(1, a[0] / 8), 1.4 * (1 - p)); if (a[1]) w *= 1 + 5 * (1 - p); if (i >= BN0) w *= .25 + 2.6 * Math.max(0, fill - .35); w *= n === 1 ? .12 + 2.2 * Math.max(0, fill - .55) * (1 - p) : n < 4 ? .8 + fill * (1 - p) : n > 4 ? .75 + .9 * p + .5 * (1 - fill) : 1; if (L.indexOf(i) >= 0) w *= .35; }
      W.push(w); sum += w;
    }
    if (!sum) return -1; k = R() * sum; i = 0; while ((k -= W[i]) > 0 && i < W.length - 1) i++; return i;
  }
  // можно ли поставить все эти фигуры хоть в каком-то порядке
  function bSolve(b, L) { if (!L.length) return true; for (var k = 0; k < L.length; k++) { if (L.indexOf(L[k]) < k) continue; var P = BP[L[k]].P, q, rest = L.slice(0, k).concat(L.slice(k + 1)); for (q = 0; q < P.length; q++) if (bFit(b, P[q]) && (!rest.length || bSolve(bPut(b, P[q]), rest))) return true; } return false; }
  // поле стало тесным: меняем только те фигуры, из-за которых ходов не хватает. L со слотами, пустой слот -1
  function adapt(b, L, p, R) {
    var S = [0, 1, 2].filter(function (n) { return L[n] >= 0; }), get = function (A) { return A.map(function (n) { return L[n]; }); }, keep = S.slice(), out = L.slice(), ch = [], t; if (!S.length || bSolve(b, get(S))) return null;
    // оставляем самый большой набор, который ещё можно поставить
    var sub = S.length < 3 ? S.map(function (n) { return [n]; }) : S.map(function (n) { return S.filter(function (m) { return m !== n; }); }).concat(S.map(function (n) { return [n]; })); keep = [];
    for (t = 0; t < sub.length; t++) if (bSolve(b, get(sub[t]))) { keep = sub[t]; break; }
    var g = b, K = get(keep); S.forEach(function (n) { if (keep.indexOf(n) >= 0) return; var i = -1, q; for (q = 0; q < 14; q++) { i = bPick(b, p, R, K); if (i < 0 || bSolve(b, K.concat(i))) break; } if (i < 0) return; if (!bSolve(b, K.concat(i))) i = bPick(b, p, R, K); K.push(i); out[n] = i; ch.push(n); }); return ch.length ? { L: out, ch: ch } : null;
  }
  function dealFor(b0, p, R) {
    var best = null, bs = 1e9, want = 1 - .5 * p, T = 12, t, q, k, i;
    for (t = 0; t < T; t++) {
      var b = b0, L = [], ok = true;
      for (q = 0; q < 3 && ok; q++) {
i = bPick(b, p, R, L); if (i < 0) { ok = false; break; } L.push(i); b = bBest(b, i, R, 0); }
      if (!ok) continue;
      // невнимательный игрок: ставит в случайном порядке и не всегда в лучшее место
      var N = 16, live = 0; for (k = 0; k < N; k++) { var g = b0, o = L.slice(), z = true; while (o.length && z) { var j = Math.floor(R() * o.length), h = null, c; for (c = 0; c < o.length && !h; c++) h = bBest(g, o[(j + c) % o.length], R, 20); if (!h) z = false; else { o.splice((j + c - 1) % o.length, 1); g = h; } } if (z) live++; }
      var d = Math.abs(live / N - want) + (live ? 0 : .5); if (d < bs) { bs = d; best = L; } if (d < .02) break;
    }
    if (!best) return null; for (k = 2; k > 0; k--) { i = Math.floor(R() * (k + 1)); t = best[k]; best[k] = best[i]; best[i] = t; } return best;
  }
  // предела у игры нет. er: насколько плохо игрок ставит (0 идеально, наугад 6 и больше).
  // Ставит нормально: фигуры подстраиваются всегда. Сам забивает поле: помощь слабеет, и он проигрывает
  function sloppy(er) { return clamp((er - 6) / 7, 0, 1); }
  function pressure(score, er, n) { return clamp(.12 * score / (score + 20000) + .8 * sloppy(er) + .05 * Math.sin(n / 5), 0, .9); }
  var Blocks = make(function (o) { Game.call(this, o); this.dn = 0; this.er = 0; this.f = this.zero(); this.combo = 0; this.er = 0; this.idle = 0; this.tray = []; this.an = []; if (!this.load()) this.deal(); }, {
    zero: function () { return Array.from({ length: BN }, function () { return new Array(BN).fill(''); }); },
    stats: function () { this.best = rec('blocks').best; return this.battle ? [['score', 'Очки'], ['cmb', 'Комбо', '×1']] : [['score', 'Очки'], ['best', 'Рекорд', fmt(this.best)], ['cmb', 'Комбо', '×1']]; },
    pickOne: function () { var k = this.rnd.n() * BW, i = 0; while ((k -= BS[i].w) > 0) i++; return { i: i, c: KEYS[this.rnd.i(7)] }; },
    // в батле у обоих одно и то же, поэтому там раздаём просто по зерну; в одиночной игре тройка подстраивается под поле
    bits: function () { return this.f.map(function (r) { return r.reduce(function (a, v, x) { return v ? a | (1 << x) : a; }, 0); }); },
    deal: function () { var L = this.battle ? null : this.smart(pressure(this.score, this.er, this.dn)); this.tray = L || [this.pickOne(), this.pickOne(), this.pickOne()]; this.sw = {}; this.dealt = this.t; this.dn++; },
    smart: function (p) { var me = this, L = dealFor(this.bits(), p, function () { return me.rnd.n(); }); return L && L.map(function (i) { return { i: i, c: KEYS[me.rnd.i(7)] }; }); },
    // сравниваем ход игрока с лучшим местом для этой же фигуры
    judge: function (i, x, y) {
      var b = this.bits(), q = BP[i].P.filter(function (o) { return o[0] === y && o[1].every(function (v, k) { return v === BS[i].m[k].reduce(function (a, c, z) { return a | (c << (z + x)); }, 0); }); })[0]; if (!q) return;
      var z = bPut(b, q), t = bBest(b, i, Math.random, 0); this.er += (Math.min(40, Math.max(0, bVal(t) + t.n * 9 - bVal(z) - z.n * 9)) - this.er) * .06;
    },
    // пока ход есть, лишние большие фигуры меняем на те, что влезут. Хода нет совсем: ничего не меняем, будет окно с выбором
    fitUp: function () {
      if (this.battle || this.over || !this.any()) return; var me = this, h = sloppy(this.er); if (h && this.rnd.n() < h) return;
      var a = adapt(this.bits(), this.tray.map(function (t) { return t ? t.i : -1; }), pressure(this.score, this.er, this.dn), function () { return me.rnd.n(); }); if (!a) return;
      this.sw = this.sw || {}; a.ch.forEach(function (n) { me.tray[n] = { i: a.L[n], c: me.tray[n].c }; me.sw[n] = me.t; });
    },
    cells: function (i) { return BS[i].m.reduce(function (a, r) { return a + r.reduce(function (x, y) { return x + y; }, 0); }, 0); },
    can: function (f, i, x, y) { var m = BS[i].m, a, b; for (b = 0; b < m.length; b++) for (a = 0; a < m[0].length; a++) if (m[b][a] && (x + a < 0 || y + b < 0 || x + a >= BN || y + b >= BN || f[y + b][x + a])) return false; return true; },
    lay1: function (f, i, x, y, c) { BS[i].m.forEach(function (r, b) { r.forEach(function (v, a) { if (v) f[y + b][x + a] = c; }); }); },
    bestAt: function (f, i) { var x, y, r = null, rs = -1; for (y = 0; y < BN; y++) for (x = 0; x < BN; x++) if (this.can(f, i, x, y)) { var g = f.map(function (q) { return q.slice(); }); this.lay1(g, i, x, y, 'x'); var L = this.full(g), s = (L.r.length + L.c.length) * 20 + (x === 0 || y === 0 || x === BN - BS[i].m[0].length || y === BN - BS[i].m.length ? 2 : 0); if (s > rs) { rs = s; r = [x, y]; } } return r; },
    full: function (f) { var r = [], c = [], i, j; for (i = 0; i < BN; i++) { if (f[i].every(Boolean)) r.push(i); for (j = 0; j < BN && f[j][i]; j++); if (j === BN) c.push(i); } return { r: r, c: c }; },
    wipeOf: function (f, L) { L.r.forEach(function (y) { for (var x = 0; x < BN; x++) f[y][x] = ''; }); L.c.forEach(function (x) { for (var y = 0; y < BN; y++) f[y][x] = ''; }); },
    any: function () { var me = this; return this.tray.some(function (t) { if (!t) return false; for (var y = 0; y < BN; y++) for (var x = 0; x < BN; x++) if (me.can(me.f, t.i, x, y)) return true; return false; }); },
    jam: function () { var me = this; this.f.forEach(function (r, y) { r.forEach(function (c, x) { if (c) me.burst(me.bx + (x + .5) * me.s, me.by + (y + .5) * me.s, me.s, PAL[c], 3); }); }); this.f = this.zero(); this.combo = 0; this.shake = 14; this.add(-Math.min(100, this.score), this.w / 2, this.h * .35, 'Нет места! −100', '#FF6B81'); snd('boom'); buzz('error'); },
    lay: function () { var d = this.dpr; this.s = Math.floor(Math.min((this.w - 8 * d) / BN, (this.h - 8 * d) / (BN + 3.4))); this.bx = Math.round((this.w - this.s * BN) / 2); var free = this.h - this.s * BN; this.th = Math.min(free - 14 * d, this.s * 3.2); this.by = Math.round(Math.max(4 * d, (free - this.th) * .32)); this.ty = this.by + this.s * BN + Math.min(22 * d, (free - this.th) * .4) + 4 * d; },
    slot: function (n) { var w = this.w / 3; return { x: w * n, w: w, cx: w * (n + .5), cy: this.ty + this.th / 2 }; },
    pos: function (p) { var g = this.g, m = BS[this.tray[g.n].i].m, w = m[0].length * this.s, h = m.length * this.s, lift = g.touch ? 62 * this.dpr : 0; return { x: p.x - w / 2, y: p.y - h - lift + (g.touch ? 0 : h / 2) }; },
    down: function (p, e) { if (p.y < this.ty - 18 * this.dpr) return; var n = clamp(Math.floor(p.x / (this.w / 3)), 0, 2); if (!this.tray[n]) return; this.g = { n: n, t: this.t, touch: e.pointerType !== 'mouse', p: p }; snd('move'); buzz('light'); this.aim(p); },
    aim: function (p) { var g = this.g, q = this.pos(p), t = this.tray[g.n]; g.p = p; var x = Math.round((q.x - this.bx) / this.s), y = Math.round((q.y - this.by) / this.s), best = null, bd = 1.15, a, b; for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) if (this.can(this.f, t.i, x + a, y + b)) { var dd = Math.hypot((q.x - this.bx) / this.s - x - a, (q.y - this.by) / this.s - y - b); if (dd < bd) { bd = dd; best = [x + a, y + b]; } } var k = best && best.join(); if (k !== g.k) { g.k = k; g.at = best; g.L = null; if (best) { var f = this.f.map(function (r) { return r.slice(); }); this.lay1(f, t.i, best[0], best[1], 'x'); g.L = this.full(f); if (g.L.r.length + g.L.c.length) buzz('light'); } } },
    move: function (p) { if (this.g) this.aim(p); },
    drop0: function () { this.g = null; },
    up: function () { var g = this.g; if (!g) return; this.g = null; if (!g.at || !this.live()) { this.bk = { n: g.n, t: this.t, p: this.posOf(g) }; snd('slide', .8, .6); return; } this.place(g.n, g.at[0], g.at[1]); },
    posOf: function (g) { this.g = g; var q = this.pos(g.p); this.g = null; return q; },
    place: function (n, x, y) {
      var t = this.tray[n], me = this, c = this.cells(t.i), s = this.s; if (!this.battle) this.judge(t.i, x, y); this.lay1(this.f, t.i, x, y, t.c); this.tray[n] = null; this.pop = { i: t.i, x: x, y: y, t: this.t }; this.score += c; var L = this.full(this.f), k = L.r.length + L.c.length;
      if (k) {
        this.combo++; this.idle = 0; var v = Math.round([0, 80, 200, 360, 560, 800, 1100][Math.min(6, k)] * (1 + (this.combo - 1) * .5)); var cs = {}; L.r.forEach(function (q) { for (var i = 0; i < BN; i++) cs[i + ',' + q] = 1; }); L.c.forEach(function (q) { for (var i = 0; i < BN; i++) cs[q + ',' + i] = 1; });
        Object.keys(cs).forEach(function (q) { var a = q.split(','), X = +a[0], Y = +a[1]; me.an.push({ x: X, y: Y, c: me.f[Y][X], t: me.t + (Math.abs(X - x) + Math.abs(Y - y)) * 16 }); me.burst(me.bx + (X + .5) * s, me.by + (Y + .5) * s, s, PAL[me.f[Y][X]], 3); }); this.wipeOf(this.f, L);
        var clean = this.f.every(function (r) { return !r.some(Boolean); }); if (clean) v += 300; this.add(v, this.bx + (x + BS[t.i].m[0].length / 2) * s, this.by + y * s); this.shake = 3 + k * 3; snd(k > 2 ? 'big' : 'clear', 1 + Math.min(8, this.combo - 1) * .07); buzz(k > 1 ? 'success' : 'medium');
        if (clean) this.say('Чистое поле!', PAL.y); else if (k > 2) this.say('Мощно!', PAL.p); else if (this.combo > 1) this.say('Комбо ×' + this.combo, PAL.o);
      } else { snd('pop', .9); buzz('light'); if (++this.idle > 2) this.combo = 0; }
      this.set('cmb', '×' + Math.max(1, this.combo)); if (this.tray.every(function (q) { return !q; })) this.deal(); else this.fitUp(); this.keep();
    },
    step: function (dt) {
      var me = this; this.an = this.an.filter(function (a) { return me.t - a.t < 260; });
      // слоты пустые, а новой тройки нет: выдаём её в любом случае
      if (!this.over && this.tray.every(function (q) { return !q; })) { this.deal(); this.keep(); }
      // ходов нет: сначала показываем, какие фигуры выпали, и только потом решаем, что дальше
      if (this.over || this.any()) { this.stuck = 0; return; } this.stuck = (this.stuck || 0) + dt; if (this.stuck < 1100) return; this.g = null;
      if (this.battle) { this.stuck = 0; this.jam(); return; }
      if (this.stuck > 1200) this.lose();
    },
    again: function () { var me = this; this.f.forEach(function (r, y) { r.forEach(function (c, x) { if (c) me.burst(me.bx + (x + .5) * me.s, me.by + (y + .5) * me.s, me.s, PAL[c], 3); }); }); this.f = this.zero(); this.combo = 0; this.idle = 0; this.stuck = 0; this.g = null; this.deal(); },
    lose: function () { if (this.over) return; this.gone = this.t; this.shake = 10; snd('boom'); this.end({ wait: 900 }); },
    draw: function (c) {
      var s = this.s, x0 = this.bx, y0 = this.by, d = this.dpr, me = this, x, y; rr(c, x0 - 4 * d, y0 - 4 * d, s * BN + 8 * d, s * BN + 8 * d, 16 * d); c.fillStyle = '#141416'; c.fill(); c.fillStyle = '#1F1F23'; for (y = 0; y < BN; y++) for (x = 0; x < BN; x++) hole(c, x0 + x * s, y0 + y * s, s);
      var g = this.g, L = g && g.at && g.L, gc = g && PAL[this.tray[g.n].c], dk = this.gone ? (this.t - this.gone) / 900 : -1;
      for (y = 0; y < BN; y++) for (x = 0; x < BN; x++) { var q = this.f[y][x]; if (!q) continue; var hot = L && (L.r.indexOf(y) >= 0 || L.c.indexOf(x) >= 0), col = hot ? gc : PAL[q]; if (dk >= 0 && (x + y) / 15 < dk) col = '#3A3A3E'; cube(c, col, x0 + x * s, y0 + y * s, s); if (hot) { c.globalAlpha = .18 + .14 * Math.sin(this.t / 90); c.fillStyle = '#FFFFFF'; hole(c, x0 + x * s, y0 + y * s, s); c.globalAlpha = 1; } }
      if (this.pop && this.t - this.pop.t < 180) { c.globalAlpha = .5 * (1 - (this.t - this.pop.t) / 180); c.fillStyle = '#FFFFFF'; BS[this.pop.i].m.forEach(function (r, b) { r.forEach(function (v, a) { if (v && me.f[me.pop.y + b][me.pop.x + a]) hole(c, x0 + (me.pop.x + a) * s, y0 + (me.pop.y + b) * s, s); }); }); c.globalAlpha = 1; }
      this.an.forEach(function (a) { var k = clamp((me.t - a.t) / 260, 0, 1), z = s * (1 - k * k); cube(c, k < .25 ? '#FFFFFF' : PAL[a.c], x0 + (a.x + .5) * s - z / 2, y0 + (a.y + .5) * s - z / 2, z); });
      if (g && g.at) BS[this.tray[g.n].i].m.forEach(function (r, b) { r.forEach(function (v, a) { if (v) cube(c, gc, x0 + (g.at[0] + a) * s, y0 + (g.at[1] + b) * s, s, .42); }); });
      for (var n = 0; n < 3; n++) {
        var t = this.tray[n]; if (!t) continue; var m = BS[t.i].m, sl = this.slot(n), u = Math.min(s * .58, (sl.w - 18 * d) / Math.max(3, m[0].length), this.th / Math.max(3, m.length)), w = m[0].length * u, h = m.length * u, X = sl.cx - w / 2, Y = sl.cy - h / 2, z = u, al = 1, fit = this.over ? false : this.canAny(t.i), dt = clamp((this.t - (this.dealt || 0) - n * 60) / 220, 0, 1), sw = this.sw && this.sw[n]; if (sw !== undefined && this.t - sw < 260) dt = clamp((this.t - sw) / 260, 0, 1);
        if (g && g.n === n) { var pp = this.pos(g.p), kk = out3((this.t - g.t) / 110); X = lerp(X, pp.x, kk); Y = lerp(Y, pp.y, kk); z = lerp(u, s * .96, kk); }
        else if (this.bk && this.bk.n === n && this.t - this.bk.t < 180) { var kb = out3((this.t - this.bk.t) / 180); X = lerp(this.bk.p.x, X, kb); Y = lerp(this.bk.p.y, Y, kb); z = lerp(s, u, kb); }
        else { var e = back(dt); X += w / 2 * (1 - e); Y += h / 2 * (1 - e); z = u * e; al = fit ? 1 : .55; }
        if (z > 2) m.forEach(function (r, b) { r.forEach(function (v, a) { if (v) cube(c, al < 1 ? '#55555B' : PAL[t.c], X + a * z, Y + b * z, z, al); }); });
      }
    },
    canAny: function (i) { var k = i + '|' + this.f.map(function (r) { return r.map(function (x) { return x ? 1 : 0; }).join(''); }).join(''); this.cc = this.cc || {}; if (k in this.cc) return this.cc[k]; if (Object.keys(this.cc).length > 60) this.cc = {}; for (var y = 0; y < BN; y++) for (var x = 0; x < BN; x++) if (this.can(this.f, i, x, y)) return (this.cc[k] = true); return (this.cc[k] = false); },
    dump: function () { return this.score ? { f: this.f.map(function (r) { return r.map(function (x) { return x || '.'; }).join(''); }), tr: this.tray, cb: this.combo, id: this.idle, dn: this.dn, er: Math.round(this.er * 100) / 100 } : null; },
    restore: function (d) { this.f = d.f.map(function (r) { return r.split('').map(function (x) { return x === '.' ? '' : x; }); }); this.tray = d.tr; this.combo = d.cb; this.idle = d.id; this.dn = d.dn | 0; this.er = +d.er || 0; },
    ui: function () { Game.prototype.ui.call(this); this.set('cmb', '×' + Math.max(1, this.combo)); }
  });

  // ---------- 3. 2048
  var TC = { 2: ['#2C3438', '#FFFFFF'], 4: ['#1E4A4A', '#FFFFFF'], 8: ['#148F83', '#FFFFFF'], 16: ['#2DD4BF', '#062B26'], 32: ['#3B9EFF', '#FFFFFF'], 64: ['#6C6BFF', '#FFFFFF'], 128: ['#BF5AF2', '#FFFFFF'], 256: ['#FF375F', '#FFFFFF'], 512: ['#FF7A1A', '#FFFFFF'], 1024: ['#FFB20A', '#2A1B00'], 2048: ['#FFD60A', '#2A2000'], 4096: ['#F2F2F7', '#111111'] };
  var G2 = make(function (o) { Game.call(this, o); this.T = []; this.un = 3; this.hist = null; this.id2 = 0; if (!this.load()) { this.spawn(); this.spawn(); } }, {
    stats: function () { this.best = rec('g2048').best; return this.battle ? [['score', 'Очки'], ['max', 'Плитка', 2]] : [['score', 'Очки'], ['best', 'Рекорд', fmt(this.best)], ['max', 'Плитка', 2]]; },
    ctrl: function () { return this.battle ? '' : '<button class="arc-un" data-u><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/></svg>Отменить ход<i data-s="un">3</i></button>'; },
    mount: function () { Game.prototype.mount.call(this); var b = this.host.querySelector('[data-u]'), me = this; if (b) this.on(b, 'click', function () { audio(); me.undo(); }); },
    undo: function () { if (!this.hist || !this.un || !this.live()) { buzz('error'); return; } var h = this.hist, me = this; this.hist = null; this.un--; this.score = h.s; this.T = h.t.map(function (q) { return { v: q[0], x: q[1], y: q[2], fx: q[1], fy: q[2], b: me.t, id: ++me.id2 }; }); snd('slide', .8); buzz('light'); this.ui(); this.keep(); },
    at: function (x, y) { return this.T.find(function (t) { return !t.die && t.x === x && t.y === y; }); },
    spawn: function () { var E = [], x, y; for (y = 0; y < 4; y++) for (x = 0; x < 4; x++) if (!this.at(x, y)) E.push([x, y]); if (!E.length) return; var a = this.rnd.n(), b = this.rnd.n(), e = E[Math.floor(a * E.length)]; this.T.push({ v: b < .9 ? 2 : 4, x: e[0], y: e[1], fx: e[0], fy: e[1], b: this.t + (this.mt ? 80 : 0), id: ++this.id2 }); },
    go: function (dx, dy) {
      if (!this.live()) return; var me = this, moved = false, gain = 0, top = 0, was = { s: this.score, t: this.T.filter(function (t) { return !t.die; }).map(function (t) { return [t.v, t.x, t.y]; }) }, i, j; this.T = this.T.filter(function (t) { return !t.die; }); this.T.forEach(function (t) { t.fx = t.x; t.fy = t.y; t.m = 0; });
      for (i = 0; i < 4; i++) { var L = []; for (j = 0; j < 4; j++) { var x = dx ? (dx > 0 ? 3 - j : j) : i, y = dy ? (dy > 0 ? 3 - j : j) : i, t = this.at(x, y); if (t) L.push(t); } var at = 0, prev = null; L.forEach(function (t) { if (prev && prev.v === t.v && !prev.m) { prev.nv = t.v * 2; prev.m = 1; t.die = me.t; t.x = prev.x; t.y = prev.y; moved = true; gain += t.v * 2; top = Math.max(top, t.v * 2); prev = null; return; } var X = dx ? (dx > 0 ? 3 - at : at) : i, Y = dy ? (dy > 0 ? 3 - at : at) : i; if (t.x !== X || t.y !== Y) moved = true; t.x = X; t.y = Y; at++; prev = t; }); }
      if (!moved) { this.nud = { x: dx, y: dy, t: this.t }; return; }
      var big = this.max(); this.hist = was; this.mt = this.t; this.T.forEach(function (t) { if (t.m) { t.v = t.nv; t.pp = me.t + 90; } }); if (gain) { this.add(gain); this.fl.push({ x: this.w / 2, y: this.by - 6 * this.dpr, t: 0, s: '+' + gain, c: TC[Math.min(4096, top)][0] === '#2C3438' ? '#FFFFFF' : mix(TC[Math.min(4096, top)][0], '#FFFFFF', .25) }); snd('pop', .8 + Math.log2(top) * .06); buzz(top >= 128 ? 'medium' : 'light'); } else snd('slide', 1.1, .7);
      this.spawn(); if (this.max() > big && this.max() >= 128) { var m = this.max(); this.say(m + '!', TC[Math.min(4096, m)][0]); if (m >= 512) { snd('big'); buzz('success'); } } this.ui();
      if (!this.can()) { if (this.battle) { this.T = []; this.mt = 0; this.shake = 14; this.add(-Math.min(200, this.score), this.w / 2, this.h * .4, 'Застрял! −200', '#FF6B81'); snd('boom'); buzz('error'); this.spawn(); this.spawn(); } else { this.gone = this.t; snd('boom'); this.end({ max: this.max(), wait: 1200 }); } } else this.keep();
    },
    // остаются четыре самые большие плитки, мелочь убираем
    again: function () { this.T = this.T.filter(function (t) { return !t.die; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 4); this.hist = null; },
    max: function () { return this.T.reduce(function (a, t) { return Math.max(a, t.v); }, 0); },
    can: function () { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var t = this.at(x, y); if (!t) return true; var a = this.at(x + 1, y), b = this.at(x, y + 1); if ((a && a.v === t.v) || (b && b.v === t.v)) return true; } return false; },
    key: function (c) { var k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[c]; if (k) { this.go(k[0], k[1]); return true; } },
    down: function (p) { this.z = p; }, move: function (p) { var z = this.z; if (!z) return; var x = p.x - z.x, y = p.y - z.y; if (Math.max(Math.abs(x), Math.abs(y)) < 26 * p.k) return; this.z = null; if (Math.abs(x) > Math.abs(y)) this.go(Math.sign(x), 0); else this.go(0, Math.sign(y)); }, up: function () { this.z = null; }, step: function () {},
    lay: function () { var d = this.dpr, a = Math.min(this.w - 4 * d, this.h - 30 * d); this.a = a; this.gp = a * .026; this.s = (a - this.gp * 5) / 4; this.bx = (this.w - a) / 2; this.by = Math.max(28 * d, (this.h - a) * .42); },
    draw: function (c) {
      var me = this, s = this.s, g = this.gp, r = s * .17, X = function (x) { return me.bx + g + x * (s + g); }, Y = function (y) { return me.by + g + y * (s + g); }, x, y; c.save(); if (this.nud && this.t - this.nud.t < 140) { var k = Math.sin((this.t - this.nud.t) / 140 * Math.PI) * 5 * this.dpr; c.translate(this.nud.x * k, this.nud.y * k); }
      rr(c, this.bx, this.by, this.a, this.a, r + g); c.fillStyle = '#141416'; c.fill(); c.fillStyle = '#1F1F23'; for (y = 0; y < 4; y++) for (x = 0; x < 4; x++) { rr(c, X(x), Y(y), s, s, r); c.fill(); }
      var mk = out3((this.t - (this.mt || -999)) / 110), dk = this.gone ? clamp((this.t - this.gone) / 800, 0, 1) : 0; this.T = this.T.filter(function (t) { return !t.die || me.t - t.die < 110; });
      this.T.slice().sort(function (a, b) { return (b.die ? 1 : 0) - (a.die ? 1 : 0); }).forEach(function (t) {
        var px = lerp(X(t.fx), X(t.x), mk), py = lerp(Y(t.fy), Y(t.y), mk), z = 1, v = t.v; if (me.t < t.b) return; if (me.t - t.b < 150) z = back((me.t - t.b) / 150); if (t.pp) { if (me.t < t.pp) v = t.v / 2; else if (me.t - t.pp < 160) z = 1 + .14 * Math.sin((me.t - t.pp) / 160 * Math.PI); }
        var col = TC[Math.min(4096, v)], q = s * z, f = dk ? mix(col[0], '#2C2C2E', dk * .75) : col[0]; px += (s - q) / 2; py += (s - q) / 2; rr(c, px, py, q, q, r * z); c.fillStyle = mix(f, '#000000', .36); c.fill(); rr(c, px, py, q, q * .94, r * z); var l = c.createLinearGradient(0, py, 0, py + q); l.addColorStop(0, mix(f, '#FFFFFF', .12)); l.addColorStop(1, f); c.fillStyle = l; c.fill(); c.save(); rr(c, px, py, q, q * .94, r * z); c.clip(); c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(px + q * .52, py); c.lineTo(px + q * .8, py); c.lineTo(px + q * .56, py + q); c.lineTo(px + q * .28, py + q); c.fill(); c.restore();
        text(c, String(v), px + q * .485, py + q * .49, q * [.52, .5, .42, .34, .28, .24][String(v).length - 1], dk > .5 ? '#98989F' : col[1]);
      }); c.restore();
    },
    ui: function () { Game.prototype.ui.call(this); this.set('max', this.max()); this.set('un', this.un); },
    dump: function () { return this.score ? { t: this.T.filter(function (t) { return !t.die; }).map(function (t) { return [t.v, t.x, t.y]; }), un: this.un } : null; },
    restore: function (d) { var me = this; this.un = d.un; this.T = d.t.map(function (q) { return { v: q[0], x: q[1], y: q[2], fx: q[1], fy: q[2], b: 0, id: ++me.id2 }; }); }
  });

  // ---------- 4. Сапёр
  var LV = [[8, 10, 11], [9, 12, 20], [10, 14, 32]], NC = ['', '#3B9EFF', '#30D158', '#FF375F', '#BF5AF2', '#FF9F0A', '#2DD4BF', '#FFFFFF', '#98989F'];
  var Mines = make(function (o) { Game.call(this, o); this.lv = clamp(store().ml === undefined ? 0 : store().ml, 0, 2); this.pk = -1; this.wave = 0; if (!this.load()) this.fresh(); }, {
    stats: function () { return this.battle ? [['score', 'Очки'], ['left', 'Мины']] : [['left', 'Мины'], ['time', 'Время', '0:00'], ['best', 'Рекорд', '0:00']]; },
    // нажал на клетку: прямо над ней выбор, копать или поставить флажок
    pick: function (i) {
      var me = this, r = this.dpr, x = (this.X(i % this.cw) + this.s / 2) / r, y = this.Y(Math.floor(i / this.cw)) / r, z = this.s / r, W0 = this.w / r, w = 124, l = clamp(x - w / 2, 0, W0 - w), up = y > 40, e = D.createElement('div'), g = this.f[i].g; this.unpick(); this.pk = i;
      e.className = 'arc-pk' + (up ? '' : ' dn'); e.style.left = l + 'px'; e.style.top = (up ? y - 70 : y + z + 8) + 'px'; e.style.setProperty('--x', clamp(x - l, 18, w - 18) + 'px');
      e.innerHTML = '<button data-f aria-label="' + (g ? 'Убрать флажок' : 'Поставить флажок') + '"><svg viewBox="0 0 24 24" fill="#FFD60A" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4l12 5-12 5z" stroke="none"/><path d="M6 21V4"/>' + (g ? '<path d="M4 20L20 4" stroke="#FF375F"/>' : '') + '</svg></button><button data-d aria-label="Копать"' + (g ? ' disabled' : '') + '><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M14.500 9.500L4 20M9.500 4.500c4-1.500 9 .5 10 1 .5 1 2.500 6 1 10"/><path d="M9.500 4.500c3.500 1 9.500 7 11 11"/></svg></button>';
      var hit = function (q, f) { e.querySelector(q).addEventListener('pointerdown', function (v) { v.preventDefault(); v.stopPropagation(); if (!me.live()) return; me.unpick(); f(); }); }; hit('[data-f]', function () { me.mark(i); }); hit('[data-d]', function () { me.dig(i); }); this.box.appendChild(e); this.pe = e;
    },
    unpick: function () { if (this.pe) this.pe.remove(); this.pe = null; this.pk = -1; },
    reset: function () { this.unpick(); this.rev = 0; this.paid = 0; this.over = false; this.gone = 0; this.won = 0; this.sec = 0; this.score = this.shown = 0; this.fresh(); this.lay(); this.ui(); this.o.reset && this.o.reset(); },
    fresh: function () { var l = this.battle ? [9, 11, 16] : LV[this.lv]; this.cw = l[0]; this.ch = l[1]; this.mn = l[2]; this.f = []; for (var i = 0; i < this.cw * this.ch; i++) this.f.push({ m: 0, n: 0, o: 0, g: 0, at: 0 }); this.laid = false; this.born = this.t; if (this.battle) this.dig(Math.floor(this.cw / 2) + Math.floor(this.ch / 2) * this.cw, true); },
    nb: function (i) { var x = i % this.cw, y = Math.floor(i / this.cw), r = [], a, b; for (b = -1; b < 2; b++) for (a = -1; a < 2; a++) if ((a || b) && x + a >= 0 && y + b >= 0 && x + a < this.cw && y + b < this.ch) r.push(i + a + b * this.cw); return r; },
    // первая клетка и все вокруг неё всегда без мин
    lay2: function (i) { var free = this.nb(i).concat(i), P = [], me = this, q, j, t; for (q = 0; q < this.f.length; q++) if (free.indexOf(q) < 0) P.push(q); for (q = P.length - 1; q > 0; q--) { j = this.rnd.i(q + 1); t = P[q]; P[q] = P[j]; P[j] = t; } P.slice(0, this.mn).forEach(function (k) { me.f[k].m = 1; }); this.f.forEach(function (c, k) { c.n = me.nb(k).filter(function (z) { return me.f[z].m; }).length; }); this.laid = true; this.sec = 0; },
    dig: function (i, free) {
      var c = this.f[i], me = this; if (c.g) return; if (!this.laid) this.lay2(i); if (c.o) { var N = this.nb(i); if (c.n && N.filter(function (k) { return me.f[k].g || (me.f[k].o && me.f[k].m); }).length === c.n) { var any = false; N.forEach(function (k) { if (!me.f[k].o && !me.f[k].g) { any = true; if (!me.over) me.open(k); } }); if (any && !this.over) { snd('pop'); buzz('light'); this.check(); } } return; }
      if (c.m) { this.bang(i); return; } var n = this.open(i, free); if (!free) { snd('pop', n > 6 ? .8 : 1.1); buzz('light'); } this.check();
    },
    open: function (i, free) { var me = this, Q = [[i, 0]], n = 0; if (this.f[i].m) { this.bang(i); return 0; } while (Q.length) { var q = Q.shift(), c = this.f[q[0]]; if (c.o || c.m) continue; c.o = 1; c.g = 0; c.at = this.t + q[1] * 26; n++; if (!c.n) this.nb(q[0]).forEach(function (k) { if (!me.f[k].o) Q.push([k, q[1] + 1]); }); } if (this.battle && !free) this.add(n * 10, this.X(i % this.cw) + this.s / 2, this.Y(Math.floor(i / this.cw)), '+' + n * 10); return n; },
    bang: function (i) {
      var c = this.f[i], x = this.X(i % this.cw) + this.s / 2, y = this.Y(Math.floor(i / this.cw)) + this.s / 2, me = this; this.unpick(); c.o = 1; c.hit = 1; c.at = this.t; this.burst(x, y, this.s * 1.6, '#FF9F0A', 14); this.burst(x, y, this.s * 1.6, '#FF375F', 14); this.shake = 18; snd('boom'); buzz('error');
      if (this.battle) { this.add(-Math.min(50, this.score), x, y, 'Мина! −50', '#FF6B81'); this.ice = 1800; this.ui(); return; }
      this.gone = this.t; var k = 0; this.f.forEach(function (q, j) { if (q.m && j !== i && !q.g) { q.o = 1; q.at = me.t + 250 + (k++) * 45; q.bm = 1; } else if (q.g && !q.m) q.bad = 1; }); this.end({ win: false, lv: this.lv, time: Math.round(this.sec), wait: 1500 });
    },
    // рванувшая мина становится флажком, остальные снова спрятаны
    again: function () { this.f.forEach(function (c) { if (c.hit) { c.o = 0; c.hit = 0; c.g = 1; } else if (c.bm) { c.o = 0; c.bm = 0; } c.bad = 0; c.at = -999; }); this.ice = 0; },
    check: function () { if (this.over || this.f.some(function (c) { return !c.m && !c.o; })) { this.ui(); if (!this.over) this.keep(); return; } var me = this; this.f.forEach(function (c) { if (c.m && !c.o) c.g = 1; }); this.ui(); snd('big'); buzz('success'); this.f.forEach(function (c, i) { if (c.m) me.burst(me.X(i % me.cw) + me.s / 2, me.Y(Math.floor(i / me.cw)) + me.s / 2, me.s, PAL[KEYS[i % 7]], 6); }); if (this.battle) { this.add(300, this.w / 2, this.h * .4, 'Поле чистое! +300', PAL.y); this.fresh(); this.ui(); return; } this.won = this.t; this.say('Чисто!', PAL.t); this.end({ win: true, lv: this.lv, time: Math.max(1, Math.round(this.sec)), wait: 1300 }); },
    mark: function (i) { var c = this.f[i]; if (c.o || !this.laid) return; c.g = c.g ? 0 : 1; c.at = this.t; snd('flag', c.g ? 1 : .8); buzz('medium'); this.ui(); this.keep(); },
    X: function (x) { return this.bx + x * this.s; }, Y: function (y) { return this.by + y * this.s; },
    lay: function () { this.unpick(); var d = this.dpr; this.s = Math.floor(Math.min((this.w - 8 * d) / this.cw, (this.h - 10 * d) / this.ch, 48 * d)); this.bx = Math.round((this.w - this.s * this.cw) / 2); this.by = Math.round((this.h - this.s * this.ch) / 2); },
    cell: function (p) { var x = Math.floor((p.x - this.bx) / this.s), y = Math.floor((p.y - this.by) / this.s); return x < 0 || y < 0 || x >= this.cw || y >= this.ch ? -1 : x + y * this.cw; },
    down: function (p, e) { var i = this.cell(p), me = this; this.z = null; if (i < 0) return; if (e.button === 2) { this.mark(i); return; } this.z = { i: i, x: p.x, y: p.y, m: e.pointerType === 'mouse' }; clearTimeout(this.lp); this.lp = setTimeout(function () { var z = me.z; if (!z || !me.live()) return; me.z = null; me.unpick(); me.mark(z.i); }, 330); },
    move: function (p) { var z = this.z; if (z && Math.hypot(p.x - z.x, p.y - z.y) > 16 * p.k) { this.z = null; clearTimeout(this.lp); } }, drop0: function () { this.z = null; clearTimeout(this.lp); },
    // мышкой всё как обычно: левая копает, правая ставит флажок. Пальцем сначала спрашиваем
    up: function () { clearTimeout(this.lp); var z = this.z, was = this.pk; this.z = null; if (!z || !this.live()) return; this.unpick(); if (this.f[z.i].o || !this.laid || (z.m && !this.f[z.i].g)) { this.dig(z.i); return; } if (z.m) { this.mark(z.i); return; } if (was !== z.i) { this.pick(z.i); snd('move'); buzz('light'); } },
    step: function () { if (!this.battle && !this.over) { if (!this.laid) this.sec = 0; this.set('time', mmss(this.sec)); } },
    draw: function (c) {
      var s = this.s, d = this.dpr, me = this; rr(c, this.bx - 4 * d, this.by - 4 * d, s * this.cw + 8 * d, s * this.ch + 8 * d, 14 * d); c.fillStyle = '#141416'; c.fill();
      this.f.forEach(function (q, i) {
        var x = me.X(i % me.cw), y = me.Y(Math.floor(i / me.cw)), k = clamp((me.t - q.at) / 150, 0, 1), cx = x + s / 2, cy = y + s / 2, alt = (i % me.cw + Math.floor(i / me.cw)) % 2;
        if (q.o && me.t >= q.at) {
          c.fillStyle = q.hit ? '#7A1528' : alt ? '#1F1F23' : '#232328'; hole(c, x, y, s); if (k < 1) cube(c, alt ? '#2F6FB3' : '#2A64A3', cx - s * (1 - k) / 2, cy - s * (1 - k) / 2, s * (1 - k), 1 - k);
          if (q.m) { var z = s * .3 * back(k); c.fillStyle = '#F2F2F7'; c.strokeStyle = '#F2F2F7'; c.lineWidth = s * .07; c.lineCap = 'round'; for (var a = 0; a < 4; a++) { var an = a * Math.PI / 4 + .2; c.beginPath(); c.moveTo(cx - Math.cos(an) * z * 1.25, cy - Math.sin(an) * z * 1.25); c.lineTo(cx + Math.cos(an) * z * 1.25, cy + Math.sin(an) * z * 1.25); c.stroke(); } c.beginPath(); c.arc(cx, cy, Math.max(0, z), 0, 7); c.fill(); c.fillStyle = '#FF375F'; c.beginPath(); c.arc(cx, cy, Math.max(0, z * .38), 0, 7); c.fill(); }
          else if (q.n) text(c, String(q.n), cx - s * .02, cy + s * .03, s * .58 * (.6 + .4 * back(k)), NC[q.n]);
          return;
        }
        var pr = (me.z && me.z.i === i) || me.pk === i, col = alt ? '#2F6FB3' : '#2A64A3'; if (me.gone && me.t - me.gone > 200) col = mix(col, '#2C2C2E', .55); cube(c, col, x + (pr ? s * .04 : 0), y + (pr ? s * .04 : 0), pr ? s * .92 : s); if (me.pk === i) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 2.5 * d; rr(c, x + 2 * d, y + 2 * d, s - 4 * d, s - 4 * d, s * .2); c.stroke(); }
        if (q.g) { var zz = back((me.t - q.at) / 180), u = s * zz; c.save(); c.translate(cx, cy); c.strokeStyle = '#FFFFFF'; c.lineWidth = s * .07; c.lineCap = 'round'; c.beginPath(); c.moveTo(-u * .16, u * .26); c.lineTo(-u * .16, -u * .28); c.stroke(); c.fillStyle = q.bad ? '#8E8E93' : PAL.y; c.beginPath(); c.moveTo(-u * .14, -u * .3); c.lineTo(u * .28, -u * .12); c.lineTo(-u * .14, u * .07); c.fill(); if (q.bad) { c.strokeStyle = '#FF375F'; c.beginPath(); c.moveTo(-u * .28, -u * .28); c.lineTo(u * .28, u * .28); c.stroke(); } c.restore(); }
      });
      if (this.ice > 0) { rr(c, this.bx - 4 * d, this.by - 4 * d, s * this.cw + 8 * d, s * this.ch + 8 * d, 14 * d); c.fillStyle = 'rgba(0,0,0,' + .5 * Math.min(1, this.ice / 300) + ')'; c.fill(); text(c, 'Ждём ' + Math.ceil(this.ice / 1000), this.w / 2, this.by + s * this.ch * .7, 24 * d, '#FFFFFF'); }
      if (!this.laid && !this.over && !this.battle) text(c, 'Нажми на любую клетку', this.w / 2, this.by + s * this.ch / 2, 20 * d, '#FFFFFF');
    },
    ui: function () { Game.prototype.ui.call(this); var me = this; this.set('left', Math.max(0, this.mn - this.f.filter(function (c) { return c.g || (c.o && c.m); }).length)); if (!this.battle) { var b = (rec('mines').t || [])[this.lv]; this.set('best', b ? mmss(b) : 'нет'); } },
    dump: function () { return this.laid && !this.over ? { lv: this.lv, f: this.f.map(function (c) { return c.m + c.o * 2 + c.g * 4; }).join('') } : null; },
    restore: function (d) { this.lv = d.lv; this.fresh(); var me = this; if (d.f.length !== this.f.length) throw 0; d.f.split('').forEach(function (v, i) { me.f[i].m = v & 1; me.f[i].o = v & 2 ? 1 : 0; me.f[i].g = v & 4 ? 1 : 0; me.f[i].at = -999; }); this.f.forEach(function (c, k) { c.n = me.nb(k).filter(function (z) { return me.f[z].m; }).length; }); this.laid = true; }
  });
  var CLS = { tetris: Tetris, blocks: Blocks, g2048: G2, mines: Mines };

  // ---------- картинки для карточек: рисуем сами, поэтому они есть и без интернета
  var ART = {};
  function art(k) {
    if (ART[k]) return ART[k]; var v = D.createElement('canvas'), S = 480, c = v.getContext('2d'), s, i; v.width = v.height = S;
    var grid = function (rows, z, ox, oy) { rows.forEach(function (r, y) { r.split('').forEach(function (ch, x) { if (ch === ' ') return; if (ch === '.') { c.fillStyle = 'rgba(255,255,255,.07)'; hole(c, ox + x * z, oy + y * z, z); } else cube(c, PAL[ch], ox + x * z, oy + y * z, z); }); }); };
    if (k === 'tetris') grid(['..o....', '.ooo...', '.......', '....b..', 'r..bb.t', 'rppb.tt', 'rypppgt', 'ryyogpg'], 60, 30, 0);
    else if (k === 'blocks') grid(['bb......', 'bb..ooo.', '....o...', 'tttt.r..', '.y...rr.', '.yy..r.g', '.y.ppggg', '...pp...'], 58, 8, 8);
    else if (k === 'main') grid(['..bb..y', '.bb..yy', 't.....y', 'tt.rrrr', 't.p....', '..ppp.o', 'gg..ooo', 'gg.....'], 60, 30, 0);
    else if (k === 'g2048') [[2, 0, 0], [16, 1, 0], [128, 2, 0], [4, 0, 1], [512, 1, 1], [2048, 2, 1], [8, 0, 2], [64, 1, 2], [256, 2, 2]].forEach(function (t) { s = 148; var x = 12 + t[1] * 156, y = 12 + t[2] * 156, q = TC[t[0]]; rr(c, x, y, s, s, 26); c.fillStyle = mix(q[0], '#000000', .36); c.fill(); rr(c, x, y, s, s * .94, 26); c.fillStyle = q[0]; c.fill(); c.save(); rr(c, x, y, s, s * .94, 26); c.clip(); c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(x + 78, y); c.lineTo(x + 118, y); c.lineTo(x + 82, y + s); c.lineTo(x + 42, y + s); c.fill(); c.restore(); text(c, String(t[0]), x + s * .48, y + s * .49, s * [.52, .5, .42, .34][String(t[0]).length - 1], q[1]); });
    else {
      s = 78; var M = ['##12F#', '#F2.21', '##31..', '###F1.', '#*#31.', '###F1.']; M.forEach(function (r, y) { r.split('').forEach(function (h, x) { var X = 6 + x * s, Y = 6 + y * s, cx = X + s / 2, cy = Y + s / 2; if (h === '#' || h === 'F') { cube(c, (x + y) % 2 ? '#3B86D1' : '#3478BE', X, Y, s); if (h === 'F') { c.strokeStyle = '#FFFFFF'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx - 12, cy + 21); c.lineTo(cx - 12, cy - 22); c.stroke(); c.fillStyle = PAL.y; c.beginPath(); c.moveTo(cx - 10, cy - 24); c.lineTo(cx + 23, cy - 9); c.lineTo(cx - 10, cy + 6); c.fill(); } } else { c.fillStyle = '#16202B'; hole(c, X, Y, s); if (h === '*') { c.strokeStyle = c.fillStyle = '#F2F2F7'; c.lineWidth = 6; for (i = 0; i < 4; i++) { var a = i * Math.PI / 4 + .2; c.beginPath(); c.moveTo(cx - Math.cos(a) * 27, cy - Math.sin(a) * 27); c.lineTo(cx + Math.cos(a) * 27, cy + Math.sin(a) * 27); c.stroke(); } c.beginPath(); c.arc(cx, cy, 21, 0, 7); c.fill(); c.fillStyle = '#FF375F'; c.beginPath(); c.arc(cx, cy, 8, 0, 7); c.fill(); } else if (h !== '.') text(c, h, cx, cy + 2, 46, NC[+h]); } }); });
    }
    var url = v.toDataURL('image/png'); if (!D.fonts || D.fonts.check('italic 900 20px "Exo 2"')) ART[k] = url; return url;
  }

  // ---------- соперник, когда живых нет: набирает примерно как ты сам
  var AVG = { tetris: 1500, blocks: 700, g2048: 800, mines: 420 };
  function rival(g, level) {
    var Z = U(), my = [], T = TIME[level || 0] || 60; try { Z.B.recs().slice(0, 40).forEach(function (r) { if (r.mode && r.my.length && r.s[0] === 'ArcadeGame' && (r.g === g || r.mode === 'arcade-' + g)) my.push(r.my[0].p / (TIME[r.level] || 60) * 60); }); } catch (e) { /* истории нет */ }
    var base = my.length ? (my.reduce(function (a, b) { return a + b; }, 0) + AVG[g]) / (my.length + 1) : AVG[g], v = base * T / 60 * (.62 + Math.random() * .7); return g === 'g2048' ? Math.round(v / 4) * 4 : g === 'mines' ? Math.round(v / 10) * 10 : Math.round(v);
  }
  // счёт соперника растёт рывками, как у человека
  function climb(goal, k, g) { if (k >= 1) return goal; var n = 9, i = Math.floor(k * n), f = 0, r = new Rnd(goal + 7), S = [], j; for (j = 0; j < n; j++) S.push(.3 + r.n()); var sum = S.reduce(function (a, b) { return a + b; }, 0); for (j = 0; j < i; j++) f += S[j]; var v = goal * f / sum; return g === 'g2048' ? Math.round(v / 4) * 4 : g === 'mines' ? Math.round(v / 10) * 10 : Math.round(v); }

  W.UZA = {
    GAMES: GAMES, ORDER: ORDER, TIME: TIME, finger: finger, TNAME: ['1 минута', '1,5 минуты', '2 минуты'], art: art, saved: saved, forget: forget, rec: rec, fmt: fmt, mmss: mmss, word: word, rival: rival, climb: climb, level: function (n) { if (n !== undefined) { store().ml = n; U().save && U().save(); } return clamp(store().ml === undefined ? 0 : store().ml, 0, 2); }, audio: audio, snd: snd,
    // раунд батла: одна игра, у обоих одинаковое зерно
    pack: function (mode) { var g = String(mode).split('-')[1]; if (!CLS[g]) g = ORDER[Math.floor(Math.random() * 4)]; return [{ s: 'ArcadeGame', f: { k: 'arcade', g: g, n: GAMES[g].name, sd: seed() } }]; },
    okPack: function (b) { return !!b && !!CLS[b.g] && Number.isInteger(b.sd) && b.sd > 0 && b.sd < 4294967297; },
    cur: null,
    // приложение версии 0.2 ещё не знает про аркады и без связи закрыло бы их, поэтому открываем напрямую
    open: function (n, p) { var Z = U(); (Z.freeArc || !Z.go0 ? Z.go : Z.go0).call(Z, n, p || {}); },
    start: function (o) { if (this.cur) this.cur.destroy(); var g = new CLS[o.id](o); this.cur = g; g.mount(); return g; },
    kill: function (g) { if (g) g.destroy(); if (this.cur === g) this.cur = null; },
    // вышло время, а игра ещё идёт (телефон спал): сдаём то, что набрано
    end: function () { if (this.cur && this.cur.battle) this.cur.stop(); }
  };
  var css = D.createElement('style');
  css.textContent = '#uz-battle.arc-b .uz-b-sc{font-size:20px}#uz-battle.arc-b .uz-b-seg{display:none}.arc{flex:1;min-height:0;display:flex;flex-direction:column;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}.arc-st{display:flex;gap:8px;flex:none}.arc-st>div{flex:1;min-width:0;background:#1C1C1E;border-radius:16px;padding:7px 12px 8px}.arc-st span{display:block;font-size:12px;font-weight:600;color:#98989F}.arc-st b{display:block;margin-top:1px;font:italic 900 20px/1.1 "Exo 2",sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}' +
    '.arc-cv{flex:1;min-height:0;margin-top:12px;position:relative}.arc-cv canvas{position:absolute;left:0;top:0;touch-action:none;display:block}.arc-ct{flex:none;margin-top:12px}.arc-ct:empty{display:none}.arc-bt{display:grid;grid-template-columns:1fr 1fr 1fr 1fr 1.5fr;gap:8px}.arc-bt button{height:60px;border:0;border-radius:20px;background:#1C1C1E;color:#fff;display:flex;align-items:center;justify-content:center;touch-action:none;padding:0}.arc-bt svg{width:26px;height:26px}.arc-bt button:active{background:#3A3A3C}.arc-bt .m{background:#2DD4BF;color:#062B26}.arc-bt .m:active{background:#1FA596}' +
    '.arc-un{width:100%;height:52px;border:0;border-radius:26px;background:#1C1C1E;color:#fff;display:flex;align-items:center;justify-content:center;gap:9px;font:italic 900 15px "Exo 2",sans-serif;text-transform:uppercase}.arc-un svg{width:19px;height:19px}.arc-un i{min-width:24px;height:24px;border-radius:12px;background:#3A3A3C;display:flex;align-items:center;justify-content:center;font-size:13px}.arc-un:active{background:#2C2C2E}' +
    '.arc-pk{position:absolute;z-index:5;width:124px;height:60px;box-sizing:border-box;padding:5px;display:grid;grid-template-columns:1fr 1fr;gap:4px;border-radius:30px;background:#2C2C2E;box-shadow:0 10px 30px rgba(0,0,0,.65),inset 0 0 0 .5px rgba(255,255,255,.16);animation:arcpk .16s cubic-bezier(.3,1.5,.5,1) both;transform-origin:var(--x) calc(100% + 8px)}.arc-pk.dn{transform-origin:var(--x) -8px}.arc-pk:after{content:"";position:absolute;left:var(--x);bottom:-6px;width:14px;height:14px;margin-left:-7px;border-radius:3px;background:#2C2C2E;transform:rotate(45deg);z-index:-1}.arc-pk.dn:after{bottom:auto;top:-6px}.arc-pk button{height:50px;border:0;padding:0;border-radius:25px;background:rgba(120,120,128,.3);color:#062B26;display:flex;align-items:center;justify-content:center;touch-action:none}.arc-pk [data-d]{background:#2DD4BF}.arc-pk button:disabled{opacity:.3}.arc-pk svg{width:26px;height:26px}@keyframes arcpk{from{transform:scale(.5);opacity:0}}' +
    '.arc-lv{flex:none;margin-top:10px;display:grid;grid-template-columns:repeat(3,1fr);gap:2px;padding:2px;border-radius:20px;background:rgba(120,120,128,.24)}.arc-lv button{height:36px;border:0;border-radius:18px;background:transparent;color:#fff;font:italic 900 13px "Exo 2",sans-serif;text-transform:uppercase}.arc-lv .on{background:#636366}@media(max-height:700px){.arc-bt button{height:50px}.arc-cv,.arc-ct{margin-top:8px}.arc-md button,.arc-un{height:46px}}';
  (D.head || D.documentElement).appendChild(css);
})();
