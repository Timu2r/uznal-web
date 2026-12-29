// Сезоны и узы. Рейтинг живёт 2 недели, потом очки сезона превращаются в узы (10 очков = 1 уз) и рейтинг начинается с нуля.
// Узы, звёзды, рулетку и покупки считает только сервер: здесь лишь запросы к нему и показ результата.
// UZ.s.points теперь очки текущего сезона, UZ.s.sn номер сезона, в котором они набраны.
(() => {
  const ready = () => window.UZ && UZ.s && UZ.save && UZ.initData && UZ.apiBase;
  let tries = 0;
  // магазин со звёздами включён: новые легендарные рамки и баннеры (uz-deco.js) не прячем, их цена в звёздах
  const early = () => { if (window.UZ) { UZ.starsShop = true; unhide(); } else setTimeout(early, 30); };
  function unhide() {
    const C = UZ.C; if (!C || !C.FRAMES) return setTimeout(unhide, 200);
    let n = 0;
    for (const L of [C.FRAMES, C.BANNERS]) for (const x of L) if (x && x.stars && !x.price) { x.price = x.stars; if (x.hidden && !x.custom) x.hidden = false; n++; }
    if (!UZ.decoExtra && ++unhide.k < 50) setTimeout(unhide, 200);
  }
  unhide.k = 0;
  early();
  const wait = () => { if (ready()) return start(); if (++tries < 80) setTimeout(wait, 400); };

  // значок узов: вопросительный знак, как в названии «Узнал?»
  const ICON = (s = 16, c = '#2DD4BF') => '<span aria-hidden="true" style="display:inline-flex;align-items:center;justify-content:center;width:' + s + 'px;height:' + s + 'px;border-radius:' + Math.round(s * 0.32) + 'px;background:' + c + ';color:#062B26;font-family:\'Exo 2\',sans-serif;font-style:italic;font-weight:900;font-size:' + Math.round(s * 0.78) + 'px;line-height:1;flex:none">?</span>';

  window.uzToast = (t) => toast(t);
  function toast(text) {
    const el = document.createElement('div');
    el.setAttribute('role', 'status');
    el.style.cssText = 'position:fixed;left:50%;top:calc(var(--tg-content-safe-area-inset-top,0px) + var(--tg-safe-area-inset-top,0px) + 14px);transform:translate(-50%,-12px);opacity:0;z-index:99999;max-width:340px;width:calc(100% - 40px);box-sizing:border-box;padding:12px 16px;border-radius:18px;background:#1C1C1E;color:#FFFFFF;font:600 14px/1.35 -apple-system,Inter,system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);display:flex;gap:10px;align-items:center;transition:opacity .25s,transform .25s';
    el.innerHTML = ICON(22) + '<span></span>';
    el.lastChild.textContent = text;
    document.body.append(el);
    requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translate(-50%,0)'; });
    setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translate(-50%,-12px)'; setTimeout(() => el.remove(), 300); }, 5200);
  }

  let base = '';
  async function call(path, body) {
    const init = UZ.initData && UZ.initData();
    if (!init) return { ok: false, error: 'Открой игру в Telegram', off: true };
    base = base || (await UZ.apiBase()) || '';
    if (!base) return { ok: false, error: 'Сервер сейчас недоступен', off: true };
    try {
      const r = await fetch(base + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData: init, ...body }) });
      const j = await r.json().catch(() => ({}));
      if (j && typeof j.uz === 'number') apply(j);
      return r.ok ? j : { ...j, ok: false, error: j.error || 'Не получилось, попробуй ещё раз' };
    } catch (e) { base = ''; return { ok: false, error: 'Нет связи с сервером', off: true }; }
  }

  const num = (x) => Number(x) || 0;
  // ответ сервера: баланс, украшения, бонусы, сезон
  function apply(w) {
    const E = UZ.eco;
    E.w = w; E.uz = num(w.uz); E.st = num(w.st); E.ok = true;
    const s = UZ.s;
    let ch = false;
    if (Array.isArray(w.own)) { const o = Object.assign({}, s.owned); for (const id of w.own) if (!o[id]) { o[id] = true; ch = true; } if (ch) s.owned = o; }
    // бонусы из магазина выдаём один раз
    const done = s.buysDone || (s.buysDone = []);
    for (const b of w.buys || []) {
      if (done.includes(b.id)) continue;
      done.unshift(b.id); ch = true;
      if (b.k === 'h1') s.bonusHints = num(s.bonusHints) + 5;
      if (b.k === 'h2') s.streak.freeze = num(s.streak.freeze) + 1;
      if (b.k === 'h3') s.noAds = Math.max(num(s.noAds), Date.now()) + 30 * 86400000;
    }
    s.buysDone = done.slice(0, 80);
    // новый сезон: очки сезона с нуля (с сервера, если уже играл в нём на другом устройстве)
    // rv: сервер обнулил очки сезона (например, исправление), телефон тоже берёт очки с сервера
    const rv = (w.season && w.season.rv) || 0;
    if (w.season && (s.sn !== w.season.n || (s.srv || 0) !== rv)) {
      const had = num(s.points), was = s.sn === w.season.n ? 0 : s.sn;
      s.sn = w.season.n; s.srv = rv; s.points = num(w.sp); ch = true;
      // правки админа уже внутри этих очков
      if (Array.isArray(w.gd) && w.gd.length) s.gdone = [...new Set([...(s.gdone || []), ...w.gd])].slice(-200);
      if (was && w.last && w.last.n === was && w.last.uz) setTimeout(() => toast('Сезон ' + was + ' закончился: ' + w.last.sp + ' очков стали ' + w.last.uz + ' уз' + (w.last.place ? ', ты ' + w.last.place + '-й' : '')), 600);
      else if (!was && had && !w.mig) { /* очки уже были переведены на другом устройстве */ }
    }
    if (w.mig) setTimeout(() => toast('Теперь есть сезоны! Твои очки стали ' + w.mig + ' уз. Крути за них рулетку'), 800);
    if (ch) UZ.save();
    for (const f of E.subs) try { f(); } catch (e) {}
  }

  // рейтинг: вместе со списками берём сезон и то, включил ли себя в него главный админ
  UZ.topLoad = async function () {
    try {
      const u = await UZ.topBase(); if (!u) return null;
      const r = await fetch(u + '/top', { cache: 'no-cache' }); if (!r.ok) return null;
      const j = await r.json(); return { url: u, all: j.all || [], week: j.week || [], season: j.season || null, show: !!j.show };
    } catch (e) { return null; }
  };
  UZ.eco = {
    w: null, uz: 0, st: 0, ok: false, subs: new Set(), ICON,
    // сколько до конца сезона: «13 дн. 4 ч»
    left() { const w = this.w; if (!w || !w.season) return ''; const ms = Math.max(0, w.season.end - Date.now()), d = Math.floor(ms / 86400000), h = Math.floor(ms / 3600000) % 24, m = Math.floor(ms / 60000) % 60; return d ? d + ' дн. ' + h + ' ч' : h ? h + ' ч ' + m + ' мин' : m + ' мин'; },
    endDate() { const w = this.w; return w && w.season ? new Date(w.season.end - 1).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' }) : ''; },
    on(f) { this.subs.add(f); return () => this.subs.delete(f); },
    refresh() { return call('/wallet', { pts: num(UZ.s.points) }); },
    spin() { return call('/spin', { own: Object.keys(UZ.s.owned || {}), price: UZ.eco.w ? UZ.eco.w.price : 0 }); },
    buy(id, cur) { return call('/buy', { id, cur: cur || 'uz' }); },
    // окно пополнения: пакеты звёзд, оплата Telegram
    topupSheet(need) {
      const old = document.getElementById('uz-topup'); if (old) old.remove();
      const packs = (this.w && this.w.topup) || [50, 100, 250, 500, 1000];
      const box = document.createElement('div');
      box.id = 'uz-topup'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Пополнить звёзды');
      box.style.cssText = 'position:fixed;inset:0;z-index:99998;background:rgba(5,6,7,.82);display:flex;align-items:flex-end;justify-content:center';
      const best = need > 0 ? (packs.find((n) => n >= need) || packs[packs.length - 1]) : 0;
      box.innerHTML = '<div style="width:100%;max-width:430px;box-sizing:border-box;border-radius:28px 28px 0 0;background:#1C1C1E;padding:20px 20px calc(24px + var(--tg-safe-area-inset-bottom,0px));color:#FFFFFF;font-family:-apple-system,Inter,system-ui,sans-serif">'
        + '<div style="font-family:\'Exo 2\',sans-serif;font-style:italic;font-weight:900;font-size:24px;text-transform:uppercase">Пополнить звёзды</div>'
        + '<div style="margin-top:6px;font-size:14px;line-height:1.4;color:#98989F">Сейчас у тебя ' + this.st + ' ⭐. Оплата через Telegram Stars, звёзды сразу придут на баланс в игре.' + (need > 0 ? ' Не хватает ' + need + ' ⭐.' : '') + '</div>'
        + '<div style="margin-top:16px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">'
        + packs.map((n) => '<button data-n="' + n + '" style="height:56px;border-radius:20px;border:' + (n === best ? '2px solid #FFD60A' : '0') + ';background:#2C2C2E;color:#FFFFFF;font-family:\'Exo 2\',sans-serif;font-style:italic;font-weight:900;font-size:18px;cursor:pointer">' + n + ' ⭐</button>').join('')
        + '</div><div data-msg style="margin-top:12px;min-height:18px;text-align:center;font-size:13px;color:#FF9F0A"></div>'
        + '<button data-x style="margin-top:6px;width:100%;height:48px;border-radius:24px;border:0;background:transparent;color:#98989F;font-size:15px;font-weight:600;cursor:pointer">Закрыть</button></div>';
      const close = () => box.remove();
      box.addEventListener('click', async (e) => {
        if (e.target === box || e.target.closest('[data-x]')) return close();
        const b = e.target.closest('[data-n]'); if (!b) return;
        b.disabled = true;
        const r = await this.topup(Number(b.dataset.n));
        b.disabled = false;
        if (r.ok) { close(); toast('Оплата прошла, звёзды появятся на балансе через пару секунд'); }
        else if (r.status !== 'cancelled') box.querySelector('[data-msg]').textContent = r.error || (r.status === 'failed' ? 'Оплата не прошла' : '');
      });
      document.body.append(box);
    },
    price(id) { const t = this.w && this.w.shop && this.w.shop[id]; return t ? { c: t[0], p: t[1] } : null; },
    // пополнение звёзд: счёт Telegram прямо в игре
    async topup(n) {
      const j = await call('/pay/link', { n });
      if (!j.ok || !j.url) return { ok: false, error: j.error || 'Не получилось открыть оплату' };
      const tg = window.Telegram && Telegram.WebApp;
      if (!tg || !tg.openInvoice) { location.href = j.url; return { ok: true }; }
      return await new Promise((res) => tg.openInvoice(j.url, (st) => {
        if (st === 'paid') { let k = 0; const poll = () => this.refresh().then(() => { if (++k < 6) setTimeout(poll, 1500); }); setTimeout(poll, 800); }
        res({ ok: st === 'paid', status: st });
      }));
    }
  };

  function start() {
    // рейтинг: отправляем очки сезона вместе с номером сезона, и только после первого ответа кошелька
    const push0 = UZ.topPush.bind(UZ);
    let first = null;
    UZ.topPush = async function () {
      await first;
      try {
        const i = await this.topBase(), o = this.initData();
        if (!i || !o) return push0();
        return (await fetch(i + '/score', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ initData: o, pts: num(this.s.points), sp: num(this.s.points), sn: this.s.sn || 0, srv: this.s.srv || 0, ga: (this.s.gdone || []).slice(-60), wpts: this.topWeek(), name: (this.s.profile && this.s.profile.nick) || '' }) })).ok;
      } catch (e) { return false; }
    };
    first = UZ.eco.refresh().catch(() => {});
    first.then(() => UZ.topSend && UZ.topSend());
    // проверяем сезон и баланс, когда игру снова открыли, и раз в 10 минут
    document.addEventListener('visibilitychange', () => { if (!document.hidden) UZ.eco.refresh(); });
    setInterval(() => { if (!document.hidden) UZ.eco.refresh(); }, 10 * 60000);
  }
  wait();
})();
