// Батл: соперники, когда живых сейчас нет, смайлики, предупреждения за выходы и показатели в профиле.
(function () {
  const UZ = window.UZ; if (!UZ || !UZ.B) return;
  const rnd = (a, b) => a + Math.random() * (b - a), any = (a) => a[Math.floor(Math.random() * a.length)];
  const $ = (q, r) => (r || document).querySelector(q);
  const POOL = [['dead inside', 1], ['Лёха 557', 2], ['1000-7', 3], ['кот без вайфая', 4], ['енот_полоскун', 5], ['Саня Moto', 6], ['капибарыч', 7], ['D1ma_msk', 8], ['куда я жмал', 9], ['shiba228', 10], ['ночной дожор', 11], ['Кирюха', 12], ['ГУСЬ', 13], ['aurora', 14], ['pug life', 15], ['vitek_r6', 16], ['жаба с нижнего', 17], ['не беспокоить', 18], ['xX_Mrak_Xx', 19], ['Хома 2007', 20], ['Белый', 21], ['не такса', 22], ['Rusya 30', 23], ['алё гараж', 24], ['мурчалка', 25], ['Pandos', 26], ['гроссмейстер 3го разряда', 27], ['сын маминой подруги', 28], ['туман', 29], ['Sasha strings', 30], ['ДимасАкула', 31], ['колючий', 32], ['Арсен 95', 33], ['zxc гуль', 34], ['роза ветров', 35], ['space bar', 36], ['Лев 13', 37], ['ZeuS', 38], ['Настюша'], ['Ильдар'], ['полина не в сети'], ['tapok'], ['Миша К'], ['спать хочу'], ['попугай кеша', 39], ['snezhok', 40], ['коала в запое', 41], ['чёрная овечка', 42], ['Грей', 44], ['volk_odinochka', 45], ['nochka', 46], ['Рекс 98', 47], ['ротвейлер саня', 48], ['бублик', 49], ['булкин', 50], ['Stepan', 51], ['лысый кот', 52], ['мамин сфинкс', 53], ['сиамский шпион', 54], ['kotleta', 55], ['пуговка', 56], ['Ктулху', 57], ['medyza', 58], ['тортик', 59], ['не змея', 60], ['бабочка на ставке', 61], ['скорпион по жизни', 62], ['Марат AMG', 63], ['e190 forever', 64], ['R8 в кредит', 65], ['Тимоха quattro', 66], ['911_turbo', 67], ['supra bro', 68], ['Нива Паша', 69], ['дальнобой 77', 70], ['to the moon', 71], ['ночной велик', 72], ['сломал доску', 73], ['волна', 74], ['майами', 75], ['песок в кедах', 76], ['aquafina', 77], ['берёзка', 78], ['закат 05', 79], ['неон', 80], ['tag_king', 81], ['гори оно всё', 82], ['свечка', 83], ['шторм', 84], ['левый хук', 85], ['теннисист', 86], ['страйк', 87], ['Бильярд Иваныч', 88], ['покерфейс', 89], ['мышка на столе', 90], ['игровой автомат', 91], ['сисадмин Витя', 92], ['наушники сели', 93], ['фотограф от бога', 94], ['пицца 4 сыра', 95], ['бигмак', 96], ['кофе без сахара', 97], ['пончик', 98], ['клубничка', 99], ['подсолнух', 100], ['кактус Гена', 101], ['надпись', 102], ['самурай без меча', 103], ['обезьяна с гранатой', 43], ['Артём'], ['Дианка'], ['fsociety'], ['Рус'], ['Кристина 🦋'], ['Mr. Nobody'], ['Элина'], ['жека'], ['Ф'], ['q1w2e3'], ['Самира'], ['Алихан'], ['даня ушёл спать'], ['Полина'], ['К'], ['Марк'], ['vanya_pro100'], ['Амина'], ['no name'], ['Ярик'], ['Глеб'], ['лена из соседнего подъезда'], ['Тоха'], ['ВиталяTV'], ['ку'], ['Рома'], ['Саида'], ['ЯЖЕМАТЬ'], ['MakSim'], ['Islam'], ['оля оля'], ['timon'], ['просто Дима']];
  UZ.short = (n) => {
    n = Math.floor(Number(n) || 0); const cut = (d) => { const v = n / d; return (v >= 100 ? Math.floor(v) : Math.floor(v * 10) / 10).toString().replace('.', ','); };
    return n < 1e4 ? n.toLocaleString('ru-RU') : n < 1e6 ? cut(1e3) + 'К' : n < 1e9 ? cut(1e6) + 'М' : cut(1e9) + 'Млрд';
  };
  // сокращённое число (10К) показываем целиком: мышкой по наведению, на телефоне по нажатию
  let fullEl = null, fullT = 0;
  function fullHide() {
    clearTimeout(fullT); const e = fullEl; fullEl = null; const tip = $('#uz-full'); if (tip) tip.remove(); if (!e) return;
    const n = $('[data-num]', e); if (n && n.firstChild && e._was && n.firstChild.nodeValue === e.dataset.full) n.firstChild.nodeValue = e._was;
    const h = e.parentElement && $('[data-ttl]', e.parentElement); if (h) h.classList.remove('uz-sm');
  }
  function fullShow(e, ms) {
    if (fullEl === e) return; fullHide(); const n = $('[data-num]', e); if (!n || !n.firstChild) return;
    fullEl = e; e._was = n.firstChild.nodeValue;
    // до 99 999 хватает места прямо в кнопке, дальше подсказка снизу
    if (e.dataset.full.length <= 6) { n.firstChild.nodeValue = e.dataset.full; const h = $('[data-ttl]', e.parentElement); if (h) h.classList.add('uz-sm'); }
    else {
      const d = document.createElement('div'), r = e.getBoundingClientRect(); d.id = 'uz-full'; d.setAttribute('role', 'tooltip'); d.textContent = e.dataset.full + ' ' + (e.dataset.unit || '');
      document.body.append(d); const w = d.offsetWidth, l = Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2));
      d.style.left = l + 'px'; d.style.top = r.bottom + 9 + 'px'; d.style.setProperty('--x', r.left + r.width / 2 - l + 'px');
    }
    if (ms) fullT = setTimeout(fullHide, ms);
  }
  const cutEl = (t) => { const e = t && t.closest && t.closest('[data-full]'), n = e && $('[data-num]', e); return e && (e === fullEl || (n && /[КМд]$/.test(n.textContent))) ? e : null; };
  let touch = false;
  document.addEventListener('pointerdown', (ev) => { touch = ev.pointerType !== 'mouse'; if (fullEl && !fullEl.contains(ev.target)) fullHide(); }, true);
  document.addEventListener('pointerover', (ev) => { if (ev.pointerType !== 'mouse') return; const e = cutEl(ev.target); if (e) fullShow(e); else if (fullEl) fullHide(); }, true);
  document.addEventListener('click', (ev) => {
    if (!touch) return; const e = cutEl(ev.target); if (!e || ev.target.closest('[data-plus]') || e === fullEl) { fullHide(); return; }
    ev.preventDefault(); ev.stopPropagation(); fullShow(e, 3000); UZ.vibrate && UZ.vibrate('light');
  }, true);
  const BX = UZ.BX = {
    // сколько ищем живого соперника: каждый раз по-разному
    wait() { const k = Math.random(); return Math.round(k < .35 ? rnd(3000, 6000) : k < .8 ? rnd(6000, 11000) : rnd(11000, 17000)); },
    pick() {
      const last = BX.last || (BX.last = []); let p;
      do p = any(POOL); while (last.includes(p[0]));
      last.push(p[0]); if (last.length > 40) last.shift();
      return { name: p[0], photo: p[1] ? new URL('./av/' + String(p[1]).padStart(2, '0') + '.jpg', document.baseURI).href : '' };
    },
    rematch(b) {
      const quick = b.opp.re;
      setTimeout(() => {
        if (UZ.B.cur !== b || !b.re || b.opp.left) return;
        if (quick || Math.random() < .72) UZ.B.reBot(); else { b.opp.left = true; b.re = false; UZ.B.ping(); }
      }, quick ? 500 : rnd(1400, 5200));
    }
  };

  // с кем сейчас играем: батл, угадайка вдвоём или Вордли вдвоём
  const live = () => UZ.B.cur || (UZ.K && UZ.K.cur) || (UZ.D && UZ.D.cur) || null, mateOf = (b) => b && (b.opp || b.mate);

  // ---------- сила соперника: он играет примерно как ты сам, поэтому сильному попадается сильный, слабому слабый
  // обычные показатели раунда: шанс угадать, очки за попадание, секунды, потолок очков, самое быстрое время
  const BASE = { Round: [.62, 4.2, 10, 6, 2], MemeSound: [.6, 2.3, 11, 3, 3], RoundMusic: [.55, 3.4, 26, 6, 5], Wordle: [.6, 4, 75, 7, 22], Guess: [.6, 3, 70, 6, 15], GamePlaces: [.62, 3.4, 22, 6, 6], Places: [.62, 3.2, 38, 6, 9] };
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / .5;
  function skill(s, level) {
    const B = BASE[s] || BASE.Round, a = { n: 0, h: 0, p: 0, t: 0 }; let all = 0, hit = 0;
    for (const r of UZ.B.recs().slice(0, 40)) r.my.forEach((x, i) => { all++; hit += x.ok ? 1 : 0; if (r.s[i] !== s) return; const w = r.level === level ? 1 : .5; a.n += w; a.h += x.ok ? w : 0; a.p += x.ok ? x.p * w : 0; a.t += x.t * w; });
    // пока раундов такого вида мало, судим по остальным батлам и по общей точности
    const V = UZ.view(), g = all >= 5 ? hit / all : V.played >= 8 ? Math.min(.9, (+V.acc || 60) / 100 * .85) : B[0], k = a.n / (a.n + 3), pr = B[0] * .4 + g * .6;
    return { h: pr * (1 - k) + (a.n ? a.h / a.n : 0) * k, p: a.h ? B[1] * (1 - k) + a.p / a.h * k : B[1] * (.7 + g * .45), t: B[2] * (1 - k) + (a.n ? a.t / a.n : 0) * k };
  }
  // форма на этот батл: чуть лучше или хуже игрока; после серии побед соперник попадается сильнее, после поражений слабее
  function form() {
    let d = 0; UZ.B.recs().filter((r) => r.out === 'win' || r.out === 'lose').slice(0, 5).forEach((r, i) => { if (r.my.length >= r.n) d += (r.out === 'win' ? 1 : -1) * (i < 3 ? .055 : .025); });
    return Math.max(.6, Math.min(1.5, .96 + d + gauss() * .13));
  }
  BX.res = (b, s) => {
    if (s === 'ArcadeGame') { const A = window.UZA, g = (b.pack && b.pack[0] && b.pack[0].f.g) || String(b.mode || '').split('-')[1] || 'tetris', T = A.TIME[b.level || 0]; return { p: A.rival(g, b.level || 0), ok: 1, t: T }; }
    const B = BASE[s] || BASE.Round, f = b.bm || (b.bm = form()), k = skill(s, b.level), ok = Math.random() < Math.max(.12, Math.min(.97, 1 - (1 - k.h) / Math.pow(f, 1.6)));
    const top = s === 'MemeSound' ? 3 : B[3], p = ok ? Math.max(1, Math.min(top, Math.round(k.p * Math.pow(f, .6) + gauss() * .8))) : 0;
    let t = Math.max(B[4], k.t / Math.pow(f, .5) * rnd(.72, 1.35));
    if (s === 'Round') t = ok ? (6 - p) * [5, 4, 3][b.level || 0] + rnd(1.6, 4.5) : rnd(6, 20); // очки за картинку тают со временем
    if (s === 'Places') t = Math.min(t, [150, 55, 28][b.level || 0]);
    return { p, ok: ok ? 1 : 0, t: Math.round(t) };
  };

  // ---------- смайлики
  // номер смайлика в этом списке уходит сопернику, поэтому новые дописывать только в конец
  const EM = '1f602 1f60e 1f44d 1f525 1f62d 1f621 1f921 1f480 1f92f 1f634 1f92c 1f624 1f92e 1f62b 1f971 1f911 1f973 1f4aa 1f60f 1f929 1f92a 1f643 1f925 1f974 1f4a9 1f98a 1f40d 1f438 1f984 1f996 1f648 1f649 1f64a 1f412 1f40c 26c4 1f381 1f389 1f37e 2744 2764 1f970 1f618 1f60d 1f494 1f47b 1f47d 1f916 1f608 1f383 1f44f 1f64f 1f44a 1f91d 1f44e 1f3c6 1f451 1f48e 26a1 1f680 1f914 1f9d0 1f913 1f978 1f607 1f97a 1f622 1f633 1f976 1f637 u01 u02 u03 u04 u05 u06 u07 u08 u09 u10 u11 u12 u13 u14 u15 u16 u17 u18 u19 u20 u21 u22 u23 u24 u25 u26 u27 u28 u29 u30 u31 u32 u33 u34 u35 u36 u37 u38 u39 u40 u41 u42 u43 u44 u45 u46 u47 u48 u49 u50'.split(' ');
  // обычные бесплатны для всех, в магазине только свои, нарисованные для игры
  const FREE = 70;
  const PACKS = [{ id: 'e-q', name: 'Вопросик', l: [70, 71, 72, 73, 74] }, { id: 'e-cat', name: 'Коты', l: [75, 76, 77, 78, 79] }, { id: 'e-meme', name: 'Мемы', l: [80, 81, 82, 83, 84] }, { id: 'e-game', name: 'Катка', l: [85, 86, 87, 88, 89] }, { id: 'e-say', name: 'Кричалки', l: [90, 91, 92, 93, 94] }, { id: 'e-mus', name: 'Музыка', l: [95, 96, 97, 98, 99] }, { id: 'e-dog', nw: 1, name: 'Псы', l: [100, 101, 102, 103, 104] }, { id: 'e-food', nw: 1, name: 'Еда', l: [105, 106, 107, 108, 109] }, { id: 'e-ny', nw: 1, name: 'Новый год', l: [110, 111, 112, 113, 114] }, { id: 'e-arc', nw: 1, name: 'Аркады', l: [115, 116, 117, 118, 119] }];
  const MAX = 10;
  const NAME = ['Смеюсь', 'Крутой', 'Класс', 'Огонь', 'Плачу', 'Злюсь', 'Клоун', 'Умер', 'В шоке', 'Сплю'];
  ['Ну-ну', 'Ржу', 'Рыдаю', 'Бешусь', 'Понял', 'Глаза навыкат', 'Крутой кот', 'Кот плачет', 'Кот бьёт лапой', 'Кот-батон', 'Грустный хомяк', 'Гусь: га!', 'Жаба и муха', 'Капибара', 'Мозг кипит', 'Сломал геймпад', 'Хедшот', 'Аирдроп', 'Сковородка', 'Сундук', 'GG', 'Изи', 'Лаг', 'AFK', 'Мимо', 'Пластинка', 'Магнитофон', 'Кассета', 'Картошка в наушниках', 'Время вышло', 'Довольный пёс', 'Гав!', 'Грустный щенок', 'Пёс в очках', 'Влюблённый пёс', 'Лапша', 'Арбуз', 'Пельмень спит', 'Бургер', 'Кофе +100', 'Снеговик', 'Ёлка', 'Мандарин', 'Подарок', 'Хлопушка', 'Фигура', '64 и 128', 'Бомба', 'Привидение', 'Джойстик'].forEach((n, i) => { NAME[70 + i] = n; });
  const MS = [1770, 2190, 1100, 1000, 1800, 2700, 1860, 3600, 2610, 1800, 2251, 1350, 3481, 1530, 2130, 2160, 1620, 1410, 1800, 1800, 1650, 1590, 1740, 1620, 2160, 1890, 2940, 3660, 3427, 1410, 2160, 2070, 2250, 1410, 2430, 2550, 2130, 1380, 2250, 4050, 1800, 1470, 1590, 1560, 2970, 2160, 2738, 2464, 3150, 2581, 660, 750, 570, 1080, 780, 2040, 1711, 1200, 1260, 600, 1800, 3060, 2711, 3327, 3090, 3090, 1650, 1800, 1830, 1841, 2400, 1300, 2000, 2200, 2200, 2200, 2600, 2400, 2000, 3200, 3200, 2200, 2400, 3400, 2000, 2200, 2200, 2800, 2000, 2600, 1800, 2000, 1700, 2400, 2000, 2000, 1500, 2000, 1700, 2200, 1600, 1700, 2600, 2600, 2200, 2600, 1800, 2800, 2200, 2400, 2400, 2600, 1700, 2800, 2200, 1500, 2200, 1800, 2400, 2000]; // сколько длится каждая картинка
  const pic = (k) => 'background-image:url(' + src(k) + ');animation-duration:' + MS[k] + 'ms' + (k >= FREE ? ';background-size:3200% 100%;animation-name:uzEmo2;animation-timing-function:steps(32)' : '');
  const src = (k) => './em/' + EM[k] + '.webp';
  const css = document.createElement('style');
  css.textContent = `
#uz-duo .uz-b-r .uz-b-ava,.uz-call i{background:#0F2E2A;color:#2DD4BF}#uz-duo.op [data-op]{box-shadow:inset 0 0 0 1.5px rgba(45,212,191,.85)}#uz-duo.op [data-op] .uz-b-s{color:#2DD4BF}.uz-ph #uz-duo.op [data-op] .uz-b-ava{outline-color:#2DD4BF}.gpk-mate{--k:#38BDF8}
#uz-full{position:fixed;z-index:70;padding:9px 13px;border-radius:14px;background:#f2f2f7;color:#000;font:italic 900 16px/1 'Exo 2',sans-serif;white-space:nowrap;box-shadow:0 10px 28px rgba(0,0,0,.5);animation:uzEmoIn .2s ease both;pointer-events:none}#uz-full:before{content:'';position:absolute;left:var(--x);top:-5px;width:12px;height:12px;margin-left:-6px;border-radius:3px;background:inherit;transform:rotate(45deg)}
.uz-sm{font-size:20px!important}
[data-mq]{white-space:nowrap!important;overflow:hidden!important;text-overflow:clip!important}
.uz-em-i{display:block;background-size:2200% 100%;animation:uzEmo 1.5s steps(22) infinite}
@keyframes uzEmo{to{background-position:104.7619% 0}}@keyframes uzEmo2{to{background-position:103.2258% 0}}
@keyframes uzEmoIn{0%{transform:scale(.2);opacity:0}60%{transform:scale(1.14)}100%{transform:scale(1);opacity:1}}
@keyframes uzEmoOut{to{transform:scale(.4);opacity:0}}
#uz-battle [data-me],#uz-duo [data-me]{position:relative;cursor:pointer;-webkit-tap-highlight-color:transparent}
#uz-battle .uz-b-in,#uz-duo .uz-b-in{min-width:0;overflow:hidden}#uz-battle .uz-b-n,#uz-duo .uz-b-n{display:block;max-width:100%;overflow:hidden;text-overflow:clip;white-space:nowrap;padding-right:3px;box-sizing:border-box}
#uz-emb{position:absolute;left:27px;bottom:-9px;width:28px;height:28px;padding:0;border:2.5px solid #000;border-radius:50%;background:#2dd4bf;color:#062b26;display:flex;align-items:center;justify-content:center;z-index:2;box-sizing:content-box;margin:-2.5px}
#uz-emb svg{width:18px;height:18px}
.uz-emo{position:fixed;z-index:60;width:92px;height:92px;pointer-events:none;border-radius:30px;background:#1c1c1e;box-shadow:0 10px 30px rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;animation:uzEmoIn .34s cubic-bezier(.2,.9,.25,1) both}
.uz-emo .uz-em-i{width:72px;height:72px}.uz-emo.off{animation:uzEmoOut .22s ease both}
#uz-emp{position:fixed;z-index:61;box-sizing:border-box;width:min(330px,calc(100vw - 24px));padding:10px;border-radius:26px;background:#1c1c1e;box-shadow:0 18px 50px rgba(0,0,0,.6);animation:uzEmoIn .28s cubic-bezier(.2,.9,.25,1) both;transform-origin:20px 0}
#uz-emp div{display:grid;grid-template-columns:repeat(5,1fr);gap:4px}
#uz-emp div button{height:58px;border:0;border-radius:18px;background:none;padding:0;display:flex;align-items:center;justify-content:center;cursor:pointer;-webkit-tap-highlight-color:transparent}
#uz-emp div button:active{background:#2c2c2e}#uz-emp .uz-em-i{width:46px;height:46px}
#uz-emp p{display:flex;gap:6px;margin:6px 0 0}#uz-emp p button{flex:1;height:38px;border:0;border-radius:14px;background:#2c2c2e;color:#d1d1d6;font:600 14px -apple-system,Inter,system-ui,sans-serif;cursor:pointer}
#uz-embg{position:fixed;inset:0;z-index:60}
#uz-emf{position:fixed;z-index:31;width:46px;height:46px;border:0;border-radius:50%;padding:0;background:#1c1c1e;color:#2dd4bf;display:flex;align-items:center;justify-content:center;cursor:pointer}#uz-emf svg{width:25px;height:25px}
#uz-emed .uz-lv{padding:22px 14px 14px;display:flex;flex-direction:column;max-height:min(640px,86vh)}#uz-emed .uz-lv p{margin:8px 0 6px}
#uz-emed .uz-lv>button{flex:none}
#uz-emed .b{overflow-y:auto;scrollbar-width:none;margin:0 -2px 12px;padding:0 2px;text-align:left;-webkit-overflow-scrolling:touch}
#uz-emed h4{display:flex;align-items:center;justify-content:space-between;margin:14px 4px 6px;font:600 14px -apple-system,Inter,system-ui,sans-serif;color:#98989f}
#uz-emed h4 button{width:auto;height:28px;padding:0 12px;margin:0;border-radius:14px;background:#2c2c2e;color:#2dd4bf;font:600 13px -apple-system,Inter,system-ui,sans-serif;text-transform:none}
#uz-emed .g{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}
#uz-emed .g button{width:auto;height:60px;margin:0;padding:0;border-radius:18px;background:#2c2c2e;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 0 2px transparent;opacity:.55}
#uz-emed .g .on{opacity:1;background:#123f39;box-shadow:inset 0 0 0 2px #2dd4bf}#uz-emed .g .lk{opacity:.4;background:#232325}#uz-emed .uz-em-i{width:42px;height:42px}
.uz-ec{content-visibility:auto;contain-intrinsic-size:auto 150px}
@media (prefers-reduced-motion:reduce){.uz-em-i{animation:none}}`;
  document.head.append(css);
  const FACE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M7 13.5c1 2.3 2.8 3.5 5 3.5s4-1.2 5-3.5M8.5 8.6v.6M15.5 8.6v.6"/></svg>';
  const FACE2 = FACE.replace('<path', '<circle cx="12" cy="12" r="9.5"/><path');
  // какие смайлики у игрока под рукой: свои 10 и купленные, всего не больше 10
  const owned = (k) => k < FREE || !!(UZ.s.owned || {})[PACKS[Math.floor((k - FREE) / 5)].id];
  const mine = () => { const L = (Array.isArray(UZ.s.emo) ? UZ.s.emo : [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).filter((k, i, a) => k >= 0 && k < EM.length && owned(k) && a.indexOf(k) === i).slice(0, MAX); return L.length ? L : [0]; };
  BX.packs = PACKS; BX.emoPic = pic; BX.emoMine = mine; BX.emoMax = MAX;
  BX.emoAdd = (id) => { const p = PACKS.find((x) => x.id === id); if (!p) return; const L = mine(); for (const k of p.l) if (L.length < MAX && !L.includes(k)) L.push(k); if (!p.l.some((k) => L.includes(k))) L.splice(MAX - 1, 1, p.l[0]); UZ.s.emo = L; UZ.save(); };
  const warmed = new Set();
  const warm = () => mine().forEach((k) => { if (warmed.has(k)) return; warmed.add(k); new Image().src = src(k); });
  // выбор смайликов: из профиля, магазина и прямо из батла
  BX.emoEdit = (done) => {
    const old = $('#uz-emed'); if (old) old.remove();
    const w = document.createElement('div'); w.id = 'uz-emed'; let L = mine();
    const row = (t, l, lock, lazy) => '<h4>' + t + (lock ? '<button data-shop="' + lock + '">В магазин</button>' : '') + '</h4><div class="g">' + l.map((k) => { const on = L.includes(k); return '<button data-k="' + k + '" aria-pressed="' + on + '" aria-label="' + (NAME[k] || t) + '" class="' + (lock ? 'lk' : on ? 'on' : '') + '"' + (lock ? ' disabled' : '') + '><i class="uz-em-i"' + (lazy ? ' data-z="' + k + '"' : ' style="' + pic(k) + (lock ? ';animation:none;background-position:51.6129% 0' : '') + '"') + '></i></button>'; }).join('') + '</div>';
    const draw = () => {
      const have = PACKS.filter((p) => owned(p.l[0])), no = PACKS.filter((p) => !owned(p.l[0]));
      $('.b', w).innerHTML = row('Обычные', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) + have.map((p) => row(p.name, p.l)).join('') + no.map((p) => row(p.name, p.l, p.id)).join('') + row('Ещё обычные', EM.map((_, k) => k).slice(10, FREE), '', 1);
      // длинный список грузим по мере прокрутки
      const io = new IntersectionObserver((L) => L.forEach((x) => { if (x.isIntersecting) { io.unobserve(x.target); x.target.style.cssText = pic(+x.target.dataset.z); } }), { root: $('.b', w), rootMargin: '80px' });
      w.querySelectorAll('[data-z]').forEach((x) => io.observe(x));
      $('.n', w).textContent = 'Выбрано ' + L.length + ' из ' + MAX;
    };
    w.innerHTML = '<div data-x class="uz-lv-bg"></div><div role="dialog" aria-modal="true" aria-label="Мои смайлики" class="uz-lv"><b>Мои смайлики</b><p class="n"></p><div class="b"></div><button data-ok>Готово</button></div>';
    const bye = () => { UZ.s.emo = L; UZ.save(); w.remove(); window.__uzLock && window.__uzLock(); done && done(); };
    w.onclick = (e) => {
      const x = e.target.closest('button,[data-x]'); if (!x) return;
      if ('x' in x.dataset || 'ok' in x.dataset) { bye(); return; }
      if (x.dataset.shop) { bye(); UZ.go('Shop', { sel: x.dataset.shop }); return; }
      const k = +x.dataset.k, i = L.indexOf(k), n = $('.n', w);
      if (i >= 0) { if (L.length < 2) { n.textContent = 'Оставь хотя бы один'; return; } L.splice(i, 1); }
      else if (L.length >= MAX) { n.textContent = 'Уже ' + MAX + ', сначала убери какой-нибудь'; UZ.vibrate && UZ.vibrate('error'); return; } else L.push(k);
      UZ.vibrate && UZ.vibrate('light'); x.classList.toggle('on', i < 0); x.setAttribute('aria-pressed', i < 0); n.textContent = 'Выбрано ' + L.length + ' из ' + MAX;
    };
    document.body.append(w); draw(); window.__uzLock && window.__uzLock();
  };
  const box = (me) => {
    const a = $('#uz-battle [data-' + (me ? 'me' : 'op') + '] .uz-b-ava,#uz-duo [data-' + (me ? 'me' : 'op') + '] .uz-b-ava') || [...document.querySelectorAll('[data-uzav]')].find((e) => e.dataset.uzav === (me ? 'me' : 'op'));
    const w = innerWidth; if (!a) return { l: me ? 16 : w - 108, t: 110 };
    const r = a.getBoundingClientRect(); return { l: Math.max(10, Math.min(w - 102, r.left + r.width / 2 - 46)), t: r.bottom + 10 };
  };
  function show(k, me) {
    if (!(k >= 0 && k < EM.length)) return;
    const id = me ? 'uz-emo-me' : 'uz-emo-op', old = document.getElementById(id); if (old) old.remove();
    const e = document.createElement('div'), p = box(me); e.id = id; e.className = 'uz-emo'; e.setAttribute('role', 'status'); e.setAttribute('aria-label', (me ? 'Ты: ' : 'Соперник: ') + (NAME[k] || 'смайлик'));
    e.style.left = p.l + 'px'; e.style.top = p.t + 'px'; e.innerHTML = '<i class="uz-em-i" style="' + pic(k) + '"></i>';
    document.body.append(e); if (!me && UZ.vibrate) UZ.vibrate('light');
    setTimeout(() => { e.classList.add('off'); setTimeout(() => e.remove(), 240); }, 2600);
  }
  let lastMe = 0, lastBot = 0;
  function send(k) {
    const b = live(); if (!b || !mateOf(b) || Date.now() - lastMe < 1200) return;
    lastMe = Date.now(); show(k, true); UZ.vibrate && UZ.vibrate('light');
    b.em = { k, n: ((b.em && b.em.n) || 0) + 1 };
    if (mateOf(b).bot) { if (Math.random() < .5) botSay(any([[0, 0, 7], [6, 5], [2, 0], [2, 3], [0, 2, 1], [0, 5, 6], [6, 5, 0], [0, 7], [0, 8], [0, 9]][k] || [0, 1, 2, 6, 8]), rnd(900, 3200), 1); }
    else if (b === UZ.B.cur && UZ.B.pushNow) UZ.B.pushNow();
  }
  BX.showMe = (k) => show(k, true);
  // смайлик соперника пришёл с сервера
  BX.got = (e, b) => { if (!e || !(e.n > (b.emS || 0))) return; b.emS = e.n; if (!UZ.s.emOff) show(e.k | 0, false); };
  function botSay(k, ms, force) {
    const b = live(); setTimeout(() => { const c = live(); if (!c || c !== b || !mateOf(c) || mateOf(c).left || UZ.s.emOff || document.hidden || (Date.now() - lastBot < (force ? 1500 : 7000))) return; lastBot = Date.now(); show(Math.random() < .2 ? 10 + Math.floor(Math.random() * (EM.length - 10)) : k, false); }, ms);
  }
  function close() { ['uz-emp', 'uz-embg'].forEach((i) => { const e = document.getElementById(i); if (e) e.remove(); }); }
  function open(anchor) {
    if ($('#uz-emp')) { close(); return; }
    warm(); UZ.vibrate && UZ.vibrate('light');
    const r = anchor.getBoundingClientRect(), bg = document.createElement('div'), p = document.createElement('div');
    bg.id = 'uz-embg'; bg.onclick = close; p.id = 'uz-emp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Смайлики');
    const W = Math.min(330, innerWidth - 24); p.style.left = Math.max(12, Math.min(innerWidth - W - 12, r.left - 4)) + 'px';
    if (r.top > innerHeight / 2) p.style.bottom = innerHeight - r.top + 12 + 'px'; else p.style.top = r.bottom + 14 + 'px';
    p.innerHTML = '<div>' + mine().map((k) => '<button data-k="' + k + '" aria-label="' + (NAME[k] || 'Смайлик') + '"><i class="uz-em-i" style="' + pic(k) + '"></i></button>').join('') + '</div><p><button data-off>' + (UZ.s.emOff ? 'Включить чужие' : 'Скрыть чужие') + '</button><button data-ed>Настроить</button></p>';
    p.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if ('off' in t.dataset) { UZ.s.emOff = !UZ.s.emOff; UZ.save(); } else if ('ed' in t.dataset) { close(); BX.emoEdit(); return; } else send(+t.dataset.k); close(); };
    document.body.append(bg, p);
  }
  // кнопка у своей аватарки в полосе батла, а после батла в углу экрана итогов
  let seen = {}, finKey = '';
  function tick() {
    const b = UZ.B.cur, hud = $('#uz-battle') || $('#uz-duo');
    if (hud && !$('#uz-emb')) {
      const me = $('[data-me]', hud), x = document.createElement('button'); x.id = 'uz-emb'; x.setAttribute('aria-label', 'Смайлики'); x.innerHTML = FACE; me.append(x);
      me.onclick = () => open(me); warm();
    }
    const fin = b && b.phase === 'final' && b.opp && !b.opp.left && b.key && UZ.current === 'Battle'; let f = $('#uz-emf');
    if (fin && !f) { f = document.createElement('button'); f.id = 'uz-emf'; f.setAttribute('aria-label', 'Смайлики'); f.innerHTML = FACE2; f.onclick = () => open(f); document.body.append(f); }
    if (fin && f) { const h = $('#root'), r = h.getBoundingClientRect(), t = parseFloat(getComputedStyle(h).paddingTop) || 0; f.style.right = Math.max(16, innerWidth - r.right + 16) + 'px'; f.style.top = Math.max(16, r.top + t + 16) + 'px'; }
    if (!fin && f) { f.remove(); if (!hud) close(); }
    if (!live()) close();
    // соперник без живого человека тоже реагирует, но не каждый раз
    if (b && b.opp && b.opp.bot && b.key) {
      if (seen.k !== b.key) { seen = { k: b.key, n: b.opp.res.length }; if (Math.random() < .3) botSay(any([2, 1, 0]), rnd(1200, 4500)); }
      if (b.opp.res.length > seen.n) {
        seen.n = b.opp.res.length; const x = b.opp.res[seen.n - 1], lead = UZ.B.score(b.opp.res) > UZ.B.score(b.res);
        if (Math.random() < .27) botSay(x.ok ? any(lead ? [1, 3, 0] : [2, 3]) : any([4, 8, 7]), rnd(300, 1500));
      }
      const o = b.phase === 'final' && UZ.B.outcome();
      if (o && finKey !== b.key) {
        finKey = b.key; if (Math.random() < .5) botSay(o === 'lose' ? any([1, 0, 2]) : any([4, 5, 2, 8]), rnd(800, 2600), 1);
        const k = b.key; if (Math.random() < .28) setTimeout(() => { const c = UZ.B.cur; if (c && c.key === k && c.phase === 'final' && !c.re && !c.opp.left) { c.opp.re = true; UZ.B.ping(); } }, rnd(2200, 5000));
        else if (Math.random() < .5) setTimeout(() => { const c = UZ.B.cur; if (c && c.key === k && c.phase === 'final' && !c.re && !c.opp.re) { c.opp.left = true; UZ.B.ping(); } }, rnd(16000, 45000));
      }
    }
  }
  setInterval(tick, 250);
  // длинный ник не обрезаем, а плавно прокручиваем туда и обратно
  const SEL = '#uz-battle .uz-b-n,#uz-duo .uz-b-n,[data-mq]';
  function marquee() {
    document.querySelectorAll(SEL).forEach((e) => {
      const key = e.textContent + '|' + e.clientWidth; if (e._mq === key || !e.clientWidth) return; e._mq = key;
      if (e._mqa) { e._mqa.cancel(); e._mqa = null; }
      const over = e.scrollWidth - e.clientWidth; if (over < 3 || !e.animate) { e.style.textAlign = ''; return; }
      e.style.textAlign = 'left'; const go = Math.max(900, over * 34), all = go * 2 + 2800, a = 1400 / all, b = (1400 + go) / all, c = (2800 + go) / all, x = -(over + 4) + 'px';
      e._mqa = e.animate([{ textIndent: '0px', offset: 0 }, { textIndent: '0px', offset: a }, { textIndent: x, offset: b }, { textIndent: x, offset: c }, { textIndent: '0px', offset: 1 }], { duration: all, iterations: Infinity });
    });
  }
  setInterval(marquee, 400);

  // ---------- выходы из батла с незнакомыми: 3 предупреждения, потом пауза
  const DAY = 864e5, PAUSE = [15, 60, 360];
  const boss = () => !!UZ.adm || !!(UZ.isAdmin && UZ.isAdmin());
  const bt = () => {
    let t = UZ.s.bt;
    if (!t) { const L = UZ.B.recs(); t = UZ.s.bt = { f: L.filter((r) => r.my.length >= r.n).length, l: 0, w: [], row: 0, till: 0, lv: 0, lvAt: 0, done: [] }; }
    t.w = t.w.filter((x) => Date.now() - x < DAY); if (boss()) { t.w = []; t.till = 0; t.lv = 0; } return t;
  };
  const min = (ms) => { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60), w = (n, a, b, c) => (n % 10 === 1 && n % 100 !== 11 ? a : n % 10 > 1 && n % 10 < 5 && (n % 100 < 12 || n % 100 > 14) ? b : c); return h ? h + ' ' + w(h, 'час', 'часа', 'часов') + (m % 60 ? ' ' + (m % 60) + ' мин' : '') : m + ' ' + w(m, 'минуту', 'минуты', 'минут'); };
  function sheet(title, text, dots, btn, alt) {
    const old = $('#uz-warn'); if (old) old.remove();
    const w = document.createElement('div'); w.id = 'uz-warn';
    w.innerHTML = '<div data-x class="uz-lv-bg"></div><div role="dialog" aria-modal="true" class="uz-lv">' + (dots >= 0 ? '<div style="display:flex;justify-content:center;gap:8px;margin-bottom:16px">' + [0, 1, 2].map((i) => '<span style="width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font:italic 900 19px \'Exo 2\',sans-serif;background:' + (i < dots ? '#FF9F0A;color:#2A1305' : '#2C2C2E;color:#636366') + '">!</span>').join('') + '</div>' : '') + '<b></b><p></p><button data-ok></button>' + (alt ? '<button data-alt style="background:#2C2C2E;color:#fff"></button>' : '') + '</div>';
    $('b', w).textContent = title; $('p', w).textContent = text; $('[data-ok]', w).textContent = btn;
    const bye = () => { w.remove(); window.__uzLock && window.__uzLock(); };
    $('[data-x]', w).onclick = bye; $('[data-ok]', w).onclick = bye; if (alt) { $('[data-alt]', w).textContent = alt[0]; $('[data-alt]', w).onclick = () => { bye(); alt[1](); }; }
    document.body.append(w); window.__uzLock && window.__uzLock();
  }
  BX.ask = (what, from, img, yes) => {
    sheet('Ответить «' + what + '»?', from + ' советует этот вариант. Попытка потратится, даже если он ошибся.', -1, 'Да, отвечаю', ['Нет, подумаю', () => {}]);
    const w = $('#uz-warn'), ok = $('[data-ok]', w), was = ok.onclick; ok.onclick = () => { was(); yes(); };
    if (img) { const i = new Image(); i.alt = ''; i.style.cssText = 'display:block;height:84px;max-width:70%;object-fit:contain;margin:0 auto 14px;border-radius:14px'; i.src = img; i.onerror = () => i.remove(); $('.uz-lv', w).prepend(i); }
  };
  // совет живёт один ход: сменился ход или номер раунда, и старый совет стирается у обоих
  const once = (O, key, wipe) => {
    if (!O || !O.ping) return; const ping = O.ping;
    O.ping = function () { const c = O.cur; if (c && c.phase === 'play') { const k = key(c); if (k && c._tk !== k) { if (c._tk) wipe(c); c._tk = k; } } return ping.apply(this, arguments); };
  };
  once(UZ.K, (c) => (/^games-signs/.test(c.mode) ? [c.r, c.ev.length, c.turn].join() : ''), (c) => { c.draft = ''; });
  once(UZ.D, (c) => [c.r, c.rows.length, c.turn].join(), (c) => { c.adv = ''; });
  BX.left = (key) => {
    const t = bt(); if (boss() || !key || t.done.includes(key)) return; t.done = [key, ...t.done].slice(0, 20);
    t.l++; t.row = 0; t.w.push(Date.now());
    const n = t.w.length; let a;
    if (n >= 3) {
      if (Date.now() - t.lvAt > 3 * DAY) t.lv = 0;
      const m = PAUSE[Math.min(t.lv, PAUSE.length - 1)]; t.lv++; t.lvAt = Date.now(); t.till = Date.now() + m * 6e4; t.w = [];
      a = ['Пауза на ' + min(m * 6e4), 'Ты третий раз бросил соперника посреди батла. Батлы с незнакомыми пока закрыты, а с друзьями можно играть.', 3, 'Понятно'];
    } else a = ['Предупреждение ' + n + ' из 3', 'Ты вышел посреди батла, и соперник остался один. ' + (n === 1 ? 'После трёх выходов батлы с незнакомыми закроются на время.' : 'Ещё один выход, и батлы с незнакомыми закроются на время.') + ' Доиграй 3 батла подряд, и одно предупреждение сгорит.', n, 'Понятно'];
    UZ.save(); setTimeout(() => sheet(...a), 500);
  };
  BX.fin = () => { const t = bt(); t.f++; t.row++; if (t.row >= 3 && t.w.length) { t.w.shift(); t.row = 0; } UZ.save(); };
  const start = UZ.B.start;
  UZ.B.start = function (mode, level, how, id) {
    const t = bt();
    if (how === 'find' && t.till > Date.now()) { sheet('Батлы на паузе', 'Осталось ' + min(t.till - Date.now()) + '. Это из-за выходов посреди игры. С друзьями играть можно и сейчас.', -1, 'Понятно', ['Позвать друга', () => UZ.B.start(mode, level, 'friend')]); return Promise.resolve(); }
    return start.call(UZ.B, mode, level, how, id);
  };
  const ask = UZ.B.askLeave;
  UZ.B.askLeave = function () {
    ask.call(UZ.B); const b = UZ.B.cur, p = $('#uz-leave p'); if (!p || !b || b.how !== 'find' || b.out || boss()) return;
    const n = bt().w.length + 1; p.textContent = 'Победа достанется сопернику, а тебе ' + (n >= 3 ? 'закроют батлы с незнакомыми на время: это третий выход.' : 'прилетит предупреждение ' + n + ' из 3.');
  };
  BX.info = (i) => {
    const s = BX.stats(), T = [
      ['Оценка игрока', s.mark ? 'От 1 до 10. Больше всего на неё влияет, сколько ты угадываешь, потом победы в батлах и доигранные до конца игры.' : 'Сыграй хотя бы 5 раундов, и здесь появится оценка от 1 до 10.'],
      ['Победы', 'Сколько батлов из всех ты выиграл.'],
      ['Доигрывает', 'Как часто ты остаёшься до конца батла с незнакомыми. Выходы посреди игры снижают процент.'],
      ['Предупреждения', s.pause ? 'Батлы с незнакомыми закрыты ещё на ' + s.pause + '. С друзьями играть можно.' : 'Дают за выход посреди батла с незнакомым. Три за сутки, и такие батлы закроются на время. Доиграй 3 батла подряд, и одно сгорит. Батлы с друзьями не считаются.']][i];
    sheet(T[0], T[1], i === 3 && !s.pause ? s.warn : -1, 'Понятно');
  };
  // для профиля: победы, доигрывает ли до конца, предупреждения и общая оценка
  BX.stats = () => {
    const t = bt(), b = UZ.s.battle || { w: 0, l: 0, d: 0 }, all = b.w + b.l + b.d, V = UZ.view();
    const win = all ? Math.round(b.w / all * 100) : -1, fin = t.f + t.l > 2 ? Math.round(t.f / (t.f + t.l) * 100) : -1, acc = V.played ? +V.acc || 0 : 0;
    // оценка от 1 до 10: половина за точность, треть за победы, остальное за доигранные батлы
    const mark = V.played < 5 ? 0 : Math.max(1, Math.min(10, (acc * .5 + (all >= 3 ? win : acc * .7) * .33 + (fin < 0 ? 85 : fin) * .17) / 10));
    return { win, fin, warn: t.w.length, pause: t.till > Date.now() ? min(t.till - Date.now()) : '', mark };
  };
})();
