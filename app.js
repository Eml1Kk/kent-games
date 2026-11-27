(() => {
  const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData ? window.Telegram.WebApp : null;
  const $app = document.getElementById('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VS = '︎';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (tg) {
    tg.ready(); tg.expand();
    try { tg.setHeaderColor('#22124F'); tg.setBackgroundColor('#22124F'); tg.setBottomBarColor && tg.setBottomBarColor('#22124F'); } catch {}
    try { tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch {}
  }
  const haptic = (kind, v) => { try { tg && tg.HapticFeedback[kind](v); } catch {} };

  // ---------- Хто я ----------
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };
  let guestId = store.get('kent.id');
  if (!guestId) { guestId = Math.random().toString(36).slice(2) + Date.now().toString(36); store.set('kent.id', guestId); }
  let guestName = store.get('kent.name');
  if (!guestName) { guestName = 'Гість ' + Math.floor(10 + Math.random() * 90); store.set('kent.name', guestName); }

  // ---------- Ігри ----------
  const K = '#0F0828', CR = '#FFF1D6';
  const A = (body, vb = '0 0 80 80') => `<svg class="art" viewBox="${vb}" fill="none" stroke="${K}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${body}</svg>`;
  const GAMES = {
    durak: { name: 'Дурак', desc: 'Підкидний на двох, 36 карт', color: 'var(--tomato)', wide: true,
      art: A(`<g transform="rotate(-16 50 70)"><rect x="22" y="14" width="44" height="62" rx="7" fill="${CR}"/><text x="30" y="34" font-family="Unbounded" font-weight="800" font-size="13" fill="${K}" stroke="none">Т</text></g>
        <g transform="rotate(2 70 70)"><rect x="48" y="10" width="44" height="62" rx="7" fill="${CR}"/><path d="M70 50c-8-6-12-10-8-15 3-3 7-1 8 2 1-3 5-5 8-2 4 5 0 9-8 15z" fill="#FF5B4F"/></g>
        <g transform="rotate(18 90 70)"><rect x="76" y="14" width="44" height="62" rx="7" fill="${CR}"/><text x="84" y="34" font-family="Unbounded" font-weight="800" font-size="13" fill="${K}" stroke="none">К</text><path d="M98 44l-7 10h14z" fill="${K}"/></g>`, '0 0 140 110') },
    battleship: { name: 'Морський бій', desc: 'Влучив — стріляєш ще', color: 'var(--sky)',
      art: A(`<path d="M12 46h56l-8 14H22z" fill="${CR}"/><path d="M26 46V34h20v12M34 34v-8h8" fill="${CR}"/><path d="M50 30l12 6-12 6" fill="#FF5B4F"/><path d="M8 68c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 16 0"/>`) },
    chess: { name: 'Шахи', desc: 'Повні правила', color: 'var(--lilac)',
      art: A(`<path d="M24 68h34M28 62h26c-1-10-2-16 0-24-6-2-10-4-14-2l-6 8-6-2 4-12c2-8 8-14 18-14 10 2 14 12 12 26-1 8-2 14-2 20" fill="${CR}"/><circle cx="44" cy="24" r="2" fill="${K}"/>`) },
    checkers: { name: 'Шашки', desc: 'Бити обов’язково', color: 'var(--sun)',
      art: A(`<ellipse cx="34" cy="52" rx="20" ry="9" fill="#FF5B4F"/><path d="M14 52v6c0 5 9 9 20 9s20-4 20-9v-6" fill="#FF5B4F"/><ellipse cx="48" cy="32" rx="20" ry="9" fill="${CR}"/><path d="M28 32v6c0 5 9 9 20 9s20-4 20-9v-6" fill="${CR}"/>`) },
    connect4: { name: '4 в ряд', desc: 'Кидай фішки згори', color: 'var(--mint)',
      art: A(`<rect x="10" y="14" width="60" height="54" rx="8" fill="#4FA3FF"/><circle cx="26" cy="30" r="7" fill="#22124F"/><circle cx="40" cy="30" r="7" fill="#22124F"/><circle cx="54" cy="30" r="7" fill="#FFC83D"/><circle cx="26" cy="50" r="7" fill="#FF5B4F"/><circle cx="40" cy="50" r="7" fill="#FFC83D"/><circle cx="54" cy="50" r="7" fill="#FF5B4F"/>`) },
    reversi: { name: 'Реверсі', desc: 'Затисни й переверни', color: 'var(--gum)',
      art: A(`<circle cx="30" cy="44" r="18" fill="${K}"/><circle cx="50" cy="36" r="18" fill="${CR}"/><path d="M58 60c6 4 12 2 14-4m0 0l-6 1m6-1l1 6"/>`) },
    dots: { name: 'Крапки', desc: 'Закрий більше квадратів', color: 'var(--tomato)',
      art: A(`<path d="M18 18h22v22H18z" fill="#4FA3FF"/><path d="M40 18h22M40 40v22M18 40v22"/><g fill="${CR}"><circle cx="18" cy="18" r="5"/><circle cx="40" cy="18" r="5"/><circle cx="62" cy="18" r="5"/><circle cx="18" cy="40" r="5"/><circle cx="40" cy="40" r="5"/><circle cx="62" cy="40" r="5"/><circle cx="18" cy="62" r="5"/><circle cx="40" cy="62" r="5"/><circle cx="62" cy="62" r="5"/></g>`) },
    rps: { name: 'Камінь, ножиці, папір', desc: 'До трьох перемог', color: 'var(--sun)',
      art: `<svg class="art" viewBox="0 0 80 80" aria-hidden="true"><text x="40" y="54" font-size="40" text-anchor="middle">✌️</text></svg>` },
    gomoku: { name: 'П’ять у ряд', desc: 'Поле 15×15', color: 'var(--lilac)',
      art: A(`<path d="M12 20h56M12 34h56M12 48h56M12 62h56M20 12v56M34 12v56M48 12v56M62 12v56" stroke-width="2" opacity=".5"/><circle cx="20" cy="62" r="6" fill="#FF5B4F"/><circle cx="34" cy="48" r="6" fill="#FF5B4F"/><circle cx="48" cy="34" r="6" fill="#FF5B4F"/><circle cx="62" cy="20" r="6" fill="#FF5B4F"/><circle cx="48" cy="62" r="6" fill="#4FA3FF"/>`) },
    ttt: { name: 'Хрестики-нолики', desc: 'Три в ряд, на розминку', color: 'var(--mint)', wide: true,
      art: A(`<path d="M50 14v82M90 14v82M14 42h112M14 72h112" stroke-width="5"/><path d="M22 20l16 16M38 20L22 36M100 50l16 16M116 50l-16 16" stroke="#FF5B4F" stroke-width="7"/><circle cx="70" cy="57" r="10" stroke="#4FA3FF" stroke-width="7"/><circle cx="30" cy="86" r="9" stroke="#4FA3FF" stroke-width="7"/>`, '0 0 140 110') },
  };

  // ---------- Стан ----------
  let S = { screen: 'home', room: null, g: null, me: -1, name: tg ? (tg.initDataUnsafe.user?.first_name || '') : guestName };
  let ui = { sel: null, promo: null, resignArm: 0, joinCode: '', mode: store.get('kent.mode') || 'friend' };
  let prev = { g: null };
  let firstHome = true;
  let pendingRoom = (tg && tg.initDataUnsafe.start_param) || new URLSearchParams(location.search).get('room') || null;
  if (pendingRoom) pendingRoom = pendingRoom.toUpperCase().replace(/[^A-Z0-9]/g, '');

  // ---------- Зв'язок ----------
  let ws, wsReady = false, queue = [], retry = 0;
  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => {
      retry = 0; wsReady = true;
      ws.send(JSON.stringify({ t: 'hello', initData: tg ? tg.initData : '', guest: { id: guestId, name: guestName } }));
      const rejoin = S.room ? S.room.id : pendingRoom;
      if (rejoin) ws.send(JSON.stringify({ t: 'join', room: rejoin }));
      queue.splice(0).forEach(m => ws.send(m));
    };
    ws.onmessage = e => onMsg(JSON.parse(e.data));
    ws.onclose = () => { wsReady = false; setTimeout(connect, Math.min(8000, 500 * 2 ** retry++)); if (S.screen === 'room') toast('Зв’язок пропав, підключаюсь знову'); };
  }
  function send(m) { const s = JSON.stringify(m); wsReady ? ws.send(s) : queue.push(s); }

  function onMsg(m) {
    if (m.t === 'hello') { S.name = m.name; if (S.screen === 'home') render(); }
    else if (m.t === 'state') {
      const before = S.g;
      const same = before && S.room && S.room.id === m.room.id && S.room.game === m.room.game;
      const wasMyTurn = same && before.turn === S.me;
      prev.g = same ? before : null;
      if (same && S.room.drawOffer === S.me && m.room.drawOffer === null && !m.room.end) toast(`${(m.room.players[1 - S.me] || {}).name || 'Суперник'} відмовився від нічиєї`);
      S.room = m.room; S.g = m.g; S.me = m.room.me; S.screen = 'room';
      pendingRoom = null;
      if (!prev.g || prev.g.winner !== S.g.winner) ui.sel = null;
      if (same && S.g.turn === S.me && !wasMyTurn && !isOver()) haptic('impactOccurred', 'soft');
      if (prev.g && isOver() && (prev.g.winner === null || prev.g.winner === undefined)) {
        const won = S.g.winner === S.me;
        haptic('notificationOccurred', won ? 'success' : 'warning');
        if (won) confetti();
      }
      setUrl(m.room.id);
      render();
    }
    else if (m.t === 'error') { toast(m.text); haptic('notificationOccurred', 'error'); render(); }
    else if (m.t === 'gone') { toast('Такої кімнати вже нема. Створи нову.'); goHome(); }
  }

  function setUrl(id) {
    if (tg) return;
    const u = new URL(location.href);
    if (id) u.searchParams.set('room', id); else u.searchParams.delete('room');
    history.replaceState(null, '', u);
  }

  // ---------- Помічники ----------
  const opp = () => (S.room && S.room.players[1 - S.me]) || null;
  const oppName = () => (opp() ? opp().name : 'суперник');
  const isOver = () => S.g && S.g.winner !== null && S.g.winner !== undefined;
  const myTurn = () => S.g && !isOver() && S.g.turn === S.me && !!opp() && opp().online !== undefined;
  const fresh = (a, b) => JSON.stringify(a) !== JSON.stringify(b);

  let toastT;
  function toast(t) {
    const el = document.getElementById('toast');
    el.textContent = t; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
  }

  function goHome() {
    if (S.room) send({ t: 'leave' });
    S = { ...S, screen: 'home', room: null, g: null, me: -1 };
    ui = { sel: null, promo: null, resignArm: 0, joinCode: '', mode: ui.mode };
    setUrl(null); lastRoomId = null;
    render();
  }
  if (tg) tg.BackButton.onClick(() => (ui.promo ? (ui.promo = null, render()) : goHome()));

  // ---------- Конфеті ----------
  function confetti() {
    if (reduced) return;
    const cv = document.getElementById('confetti'), ctx = cv.getContext('2d');
    const dpr = devicePixelRatio || 1;
    cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; ctx.scale(dpr, dpr);
    const cols = ['#FF5B4F', '#4FA3FF', '#FFC83D', '#34D9A6', '#FF7BC5', '#B69CFF', '#FFF1D6'];
    const ps = Array.from({ length: 140 }, (_, i) => ({
      x: innerWidth / 2 + (Math.random() - .5) * 60, y: innerHeight * .45,
      vx: (Math.random() - .5) * 14, vy: -Math.random() * 15 - 5,
      r: Math.random() * Math.PI, vr: (Math.random() - .5) * .4,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, c: cols[i % cols.length],
    }));
    let t = 0;
    (function step() {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of ps) {
        p.vy += .38; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      }
      if (t++ < 160) requestAnimationFrame(step); else ctx.clearRect(0, 0, innerWidth, innerHeight);
    })();
  }

  // ---------- Рендер ----------
  function render() {
    if (tg) S.screen === 'room' ? tg.BackButton.show() : tg.BackButton.hide();
    if (S.screen === 'home') { renderHome(); firstHome = false; return; }
    $app.style.setProperty('--c', GAMES[S.room.game].color);
    if (!S.room.players[1] || !S.room.players[0]) return renderLobby();
    renderGame();
  }

  function renderHome() {
    $app.style.removeProperty('--c');
    $app.className = firstHome ? 'intro' : '';
    $app.innerHTML = `
      <section class="hero">
        <h1>Пограємо?</h1>
        <p>${S.name ? `<b>${esc(S.name)}</b>, обирай гру.` : 'Обирай гру.'} ${ui.mode === 'bot' ? 'Бот уже чекає — тицяй гру і граєш.' : 'Створиш кімнату, кинеш кенту посилання — і погнали.'}</p>
      </section>
      <div class="mode" role="radiogroup" aria-label="З ким граємо">
        <button role="radio" aria-checked="${ui.mode !== 'bot'}" class="${ui.mode !== 'bot' ? 'on' : ''}" data-act="mode" data-m="friend"><span class="mi">👥</span>З кентом</button>
        <button role="radio" aria-checked="${ui.mode === 'bot'}" class="${ui.mode === 'bot' ? 'on' : ''}" data-act="mode" data-m="bot"><span class="mi">🤖</span>З ботом</button>
      </div>
      <ul class="games">
        ${Object.entries(GAMES).map(([k, g], i) => `
          <li class="${g.wide ? 'wide' : ''}" style="--i:${i}"><button class="tile" style="--tc:${g.color}" data-act="create" data-game="${k}">
            ${g.art}<span class="tname">${g.name}</span><span class="tdesc">${g.desc}</span>
          </button></li>`).join('')}
      </ul>
      ${ui.mode === 'bot' ? '' : `<form class="join" data-form="join">
        <label for="code">Кент уже створив кімнату? Введи код</label>
        <div class="row">
          <input id="code" name="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(ui.joinCode)}" placeholder="K7F2QX">
          <button class="btn" type="submit">Зайти</button>
        </div>
      </form>`}`;
  }

  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  function topBar() {
    return `<div class="top">
      <button class="back" data-act="home">${BACK}Меню</button>
      <span class="gamechip">${esc(GAMES[S.room.game].name)}</span>
    </div>`;
  }

  function renderLobby() {
    $app.className = '';
    const g = GAMES[S.room.game];
    const bigArt = g.art.replace('class="art"', 'class="art-big"');
    $app.innerHTML = `
      ${topBar()}
      <section class="lobby">
        ${bigArt}
        <h2>Чекаємо кента<span class="dots-anim"><span>.</span><span>.</span><span>.</span></span></h2>
        <p>Скинь запрошення. Як тільки він зайде, гра почнеться сама.</p>
        <div class="code" aria-label="Код кімнати ${esc(S.room.id)}">${[...S.room.id].map(ch => `<span>${esc(ch)}</span>`).join('')}</div>
        <div class="row" style="flex-direction:column">
          <button class="btn go" data-act="share">Покликати кента</button>
          <button class="btn ghost" data-act="copy">Скопіювати посилання</button>
        </div>
      </section>`;
  }

  // Колір фішки гравця в кожній грі
  function swatch(seat) {
    const g = S.g, game = S.room.game;
    switch (game) {
      case 'ttt': return g.marks[seat] === 'X' ? 'var(--tomato)' : 'var(--sky)';
      case 'chess': return seat === g.white ? '#FFFFFF' : '#0F0828';
      case 'checkers': return seat === g.white ? 'var(--cream)' : 'var(--tomato)';
      case 'connect4': return seat === g.first ? 'var(--tomato)' : 'var(--sun)';
      case 'gomoku': return seat === g.first ? 'var(--tomato)' : 'var(--sky)';
      case 'reversi': return seat === g.black ? '#0F0828' : 'var(--cream)';
      case 'dots': return seat === 0 ? 'var(--tomato)' : 'var(--sky)';
      default: return null;
    }
  }

  function avatar(p, seat) {
    const sw = swatch(seat);
    const inner = p && p.bot ? '<span class="bot-ico">🤖</span>' : p && p.photo ? `<img src="${esc(p.photo)}" alt="">` : esc((p?.name || '?').trim()[0] || '?').toUpperCase();
    return `<span class="ava" style="background:${seat === S.me ? 'var(--sun)' : 'var(--lilac)'}">${inner}${sw ? `<span class="sw" style="background:${sw}"></span>` : ''}</span>`;
  }

  function versus() {
    const r = S.room, me = S.me, o = 1 - me;
    const turnSeat = S.room.game === 'rps' ? -1 : S.g.turn;
    const cls = i => ['pl', i === o ? 'right' : '', !isOver() && turnSeat === i ? 'turn' : '', r.players[i] && !r.players[i].online ? 'off' : ''].join(' ');
    return `<div class="versus">
      <div class="${cls(me)}">${avatar(r.players[me], me)}<span class="nm">Ти</span></div>
      <div class="score" aria-label="Рахунок партій">${r.scores[me]}<i>:</i>${r.scores[o]}</div>
      <div class="${cls(o)}">${avatar(r.players[o], o)}<span class="nm">${esc(r.players[o]?.name)}</span></div>
    </div>`;
  }

  function renderGame() {
    $app.className = '';
    const game = S.room.game;
    const R = { ttt: renderTTT, chess: renderChess, checkers: renderCheckers, durak: renderDurak, battleship: renderBattleship, connect4: renderC4, reversi: renderReversi, dots: renderDots, rps: renderRPS, gomoku: renderGomoku };
    const st = status();
    const sameRoom = lastRoomId === S.room.id;
    const fresh = !!prev.g && prev.g !== S.g; // це новий стан із сервера, а не локальне перемальовування
    const before = !reduced && sameRoom ? { cards: snapAttr('data-fid'), pieces: snapAttr('data-pk') } : null;
    syncPhases();
    $app.innerHTML = `
      ${topBar()}
      ${versus()}
      <div class="status ${st.mine ? 'mine' : ''}"><span class="pulse"></span><div class="st-text"><h3>${st.title || ''}</h3><p class="hint">${st.hint || ''}</p></div></div>
      ${R[game]()}
      ${offerBox()}
      ${isOver() ? resultBox() : actionsBox()}
      ${ui.promo ? promoBox() : ''}`;
    if (game === 'durak') fitHand();
    if (!sameRoom && !reduced) $app.querySelectorAll('.versus, .status, .tray, .felt, .c4, .bs-grids, .ttt, .my-hand, .actions').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: i * 50, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' }));
    lastRoomId = S.room.id;
    if (before) {
      if (game === 'durak') animateDurak(before.cards, fresh);
      if ((game === 'chess' || game === 'checkers') && fresh) animatePieces(before.pieces);
      if (fresh && st.mine && prev.g.turn !== S.g.turn) $app.querySelector('.status h3')?.animate([{ transform: 'translateY(5px)', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 240, easing: 'ease-out' });
    }
    if (ui.dropGhost) { ui.dropGhost.remove(); ui.dropGhost = null; }
    prev.g = S.g; // наступне локальне перемальовування вже не вважатиметься новим ходом
  }

  // Нескінченні анімації не починаються з нуля після кожного перемальовування
  function syncPhases() {
    const now = performance.now(), root = document.documentElement.style;
    for (const d of [600, 1000, 1200, 1400, 2400]) root.setProperty(`--ph${d}`, `-${Math.round(now % d)}ms`);
  }

  // ---------- Анімації (FLIP) ----------
  let lastRoomId = null;
  const EASE = 'cubic-bezier(.2,.8,.2,1)';
  // Запам'ятовуємо центр, справжній (неповернутий) розмір і поворот кожного елемента
  function snapAttr(attr) {
    const m = new Map();
    $app.querySelectorAll(`[${attr}]`).forEach(el => {
      const r = el.getBoundingClientRect();
      m.set(el.getAttribute(attr), { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth, h: el.offsetHeight, tf: baseTf(el), html: el.outerHTML });
    });
    return m;
  }
  const center = el => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
  const baseTf = el => { const t = getComputedStyle(el).transform; return t && t !== 'none' ? t : ''; };
  // from: { x, y, w, tf? } — звідки летить (центр, ширина, поворот)
  function flyFrom(el, from, opts = {}) {
    const c = center(el), dx = from.x - c.x, dy = from.y - c.y;
    const s = from.w && el.offsetWidth ? from.w / el.offsetWidth : 1;
    if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5 && Math.abs(s - 1) < 0.01 && (from.tf || '') === baseTf(el)) return;
    const base = baseTf(el), startTf = from.tf !== undefined ? from.tf : base;
    el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s}) rotate(${opts.rot || 0}deg) ${startTf}` }, { transform: base || 'none' }],
      { duration: opts.dur || 380, delay: opts.delay || 0, easing: EASE, fill: 'backwards' });
  }
  function ghost(v, toPoint, opts = {}) {
    const wrap = document.createElement('div');
    wrap.innerHTML = v.html;
    const g = wrap.firstElementChild;
    Object.assign(g.style, { position: 'fixed', left: (v.x - v.w / 2) + 'px', top: (v.y - v.h / 2) + 'px', width: v.w + 'px', height: v.h + 'px', margin: 0, zIndex: 45, pointerEvents: 'none', transition: 'none', transform: v.tf || 'none' });
    g.style.setProperty('--w', v.w + 'px');
    document.body.appendChild(g);
    const dx = toPoint ? toPoint.x - v.x : 0, dy = toPoint ? toPoint.y - v.y : 0;
    const anim = g.animate([{ transform: v.tf || 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px) rotate(${opts.rot || 0}deg) scale(${opts.scale ?? 0.7}) ${v.tf || ''}`, opacity: opts.fade ? 0 : 1 }],
      { duration: opts.dur || 450, delay: opts.delay || 0, easing: opts.ease || 'cubic-bezier(.5,0,.75,0)', fill: 'both' });
    anim.onfinish = () => g.remove();
  }
  function animateDurak(before, fresh) {
    const g = S.g;
    const deck = $app.querySelector('.deck'), oppHand = $app.querySelector('.opp-hand');
    const deckPt = deck && center(deck.querySelector('.card.back, .trump, .suit-only') || deck), oppPt = oppHand && center(oppHand);
    const drop = ui.dropFrom || {}; ui.dropFrom = null;
    let deal = 0;
    $app.querySelectorAll('[data-fid]').forEach(el => {
      const id = el.dataset.fid;
      if (drop[id]) return flyFrom(el, drop[id], { dur: 240 });
      const old = before.get(id);
      if (old) return flyFrom(el, old, { dur: fresh ? 380 : 180 });
      if (!fresh) return;
      if (el.closest('.my-hand') && deckPt) return flyFrom(el, { ...deckPt, w: 50 }, { delay: 80 * deal++, rot: -12, dur: 420 });
      if (el.closest('.pairs') && oppPt) return flyFrom(el, { ...oppPt, w: 42 }, { rot: 10, dur: 380 });
    });
    if (!fresh) return;
    // карти, що зникли зі столу: «бито» — відлітають вбік, «беру» суперником — до нього в руку
    const now = new Set([...$app.querySelectorAll('[data-fid]')].map(e => e.dataset.fid));
    const takerIsOpp = g.log === 'take' && g.attacker === S.me;
    let i = 0;
    for (const [id, v] of before) {
      if (now.has(id)) continue;
      const to = takerIsOpp && oppPt ? oppPt : { x: innerWidth + 90, y: v.y - 30 };
      ghost(v, to, { rot: takerIsOpp ? -8 : 30, delay: 45 * i++, scale: takerIsOpp ? 0.65 : 0.9, dur: 420 });
    }
  }
  function animatePieces(before) {
    const g = S.g;
    if (!g.last) return;
    const key = x => (Array.isArray(x) ? x.join(',') : x);
    const from = key(g.last.from), to = key(g.last.to);
    const el = $app.querySelector(`[data-pk="${to}"]`), old = before.get(from);
    if (el && old) flyFrom(el, { x: old.x, y: old.y, w: old.w }, { dur: 280 });
    if (old && before.has(to) && to !== from) ghost(before.get(to), null, { scale: 0.4, fade: true, dur: 200, delay: 170, ease: 'ease-in' }); // збита фігура зникає, коли нападник доїде
    const now = new Set([...$app.querySelectorAll('[data-pk]')].map(e => e.dataset.pk));
    for (const [k, v] of before) {
      if (k === from || k === to || now.has(k)) continue;
      ghost(v, null, { scale: 0.3, fade: true, dur: 300, delay: 160, ease: 'ease-in' }); // взяття в шашках, на проході, рокіровка
    }
  }

  // ---------- Статус ----------
  function status() {
    if (isOver()) return {};
    const o = opp(), n = esc(oppName()), g = S.g, game = S.room.game;
    if (o && !o.online) return { title: `${n} вийшов`, hint: 'Як повернеться — продовжите з того ж місця.' };
    const mine = myTurn();
    const T = mine ? { title: 'Твій хід', mine: true } : { title: o && o.bot ? 'Бот думає…' : `Ходить ${n}` };
    switch (game) {
      case 'durak': return durakStatus();
      case 'checkers':
        if (mine && g.chain) return { title: 'Бий далі!', mine: true };
        if (mine && Object.values(g.moves).some(a => a[0] && a[0].cap)) return { title: 'Треба бити', hint: 'Шашки, які можуть взяти, підстрибують.', mine: true };
        return T;
      case 'chess':
        if (g.check && mine) return { title: 'Тобі шах!', mine: true };
        if (g.check) return { title: `${n} під шахом`, hint: 'Чекаємо, як він викрутиться.' };
        return T;
      case 'reversi': {
        const hint = `Фішок у тебе ${g.counts[S.me]}, у ${n} ${g.counts[1 - S.me]}`;
        if (g.passed === 1 - S.me && mine) return { title: `${n} пропускає — ходи ще`, hint, mine: true };
        if (g.passed === S.me && !mine) return { title: `Тобі нема куди ходити`, hint: `Ходить ${n}. ` + hint };
        return { ...T, hint };
      }
      case 'dots': return { ...T, hint: `Квадратів: ти ${g.score[S.me]}, ${n} ${g.score[1 - S.me]}` };
      case 'connect4': return { ...T, hint: mine ? 'Тицяй на стовпчик.' : '' };
      case 'gomoku': return { ...T, hint: 'Збери п’ять підряд у будь-який бік.' };
      case 'rps': {
        if (!g.mine) return { title: g.oppPicked ? `${n} уже обрав` : 'Обирай!', mine: true, hint: `Рахунок ${g.wins[S.me]} : ${g.wins[1 - S.me]}, граємо до ${g.to}` };
        return { title: `Чекаємо ${n}`, hint: `Рахунок ${g.wins[S.me]} : ${g.wins[1 - S.me]}, граємо до ${g.to}` };
      }
      case 'battleship':
        if (g.phase === 'setup') {
          if (!g.ready[S.me]) return { title: 'Розстав флот', hint: 'Перемішуй, поки сподобається, і тисни «Готовий».', mine: true };
          return { title: `${n} ще розставляє`, hint: 'Як буде готовий — почнете.' };
        }
        return mine ? { title: 'Стріляй!', hint: 'Тицяй по морю суперника. Влучив — стріляєш ще.', mine: true } : { title: `Стріляє ${n}`, hint: 'Слідкуй за своїм морем внизу.' };
    }
    return T;
  }

  function offerBox() {
    const r = S.room;
    if (isOver() || r.drawOffer === null || r.drawOffer === undefined) return '';
    if (r.drawOffer === S.me) return `<div class="offer">Ти запропонував нічию. Чекаємо відповіді.</div>`;
    return `<div class="offer"><span style="flex:1">${esc(oppName())} пропонує нічию</span>
      <button class="btn go" data-act="draw-offer">Згоден</button>
      <button class="btn ghost" data-act="draw-decline">Граємо далі</button></div>`;
  }

  function actionsBox() {
    const game = S.room.game;
    const canDraw = ['chess', 'checkers', 'gomoku', 'reversi'].includes(game);
    return `<div class="actions">
      ${game === 'durak' ? durakButtons() : ''}
      ${game === 'battleship' ? bsButtons() : ''}
      <span class="sp"></span>
      ${canDraw && S.room.drawOffer !== S.me && opp() ? '<button class="btn ghost" data-act="draw-offer">Нічия?</button>' : ''}
      ${opp() ? `<button class="btn ghost" data-act="resign">${ui.resignArm > Date.now() ? 'Точно здатися?' : 'Здатися'}</button>` : ''}
    </div>`;
  }

  function resultBox() {
    const g = S.g, r = S.room, game = r.game, w = g.winner, n = esc(oppName());
    let title, cls;
    if (w === 'draw') { title = 'Нічия'; cls = 'draw'; }
    else if (game === 'durak') { title = w === S.me ? `${n} — дурак!` : 'Ти — дурак'; cls = w === S.me ? '' : 'lose'; }
    else { title = w === S.me ? 'Перемога!' : `${n} виграв`; cls = w === S.me ? '' : 'lose'; }
    let why = '';
    if (r.end && r.end.by === 'resign') why = r.end.seat === S.me ? 'Ти здався.' : `${n} здався.`;
    else if (r.end && r.end.by === 'agreed') why = 'Домовились на нічию.';
    else if (game === 'chess' && g.reason) why = g.reason[0].toUpperCase() + g.reason.slice(1) + '.';
    else if (game === 'checkers') why = w === 'draw' ? '15 ходів лише дамками без взяття.' : w === S.me ? 'У суперника не лишилось ходів.' : 'У тебе не лишилось ходів.';
    else if (game === 'reversi') why = `Фішок: ${g.counts[S.me]} у тебе, ${g.counts[1 - S.me]} у ${n}.`;
    else if (game === 'dots') why = `Квадратів: ${g.score[S.me]} у тебе, ${g.score[1 - S.me]} у ${n}.`;
    else if (game === 'rps') why = `Рахунок ${g.wins[S.me]} : ${g.wins[1 - S.me]}.`;
    else if (game === 'battleship') why = w === S.me ? 'Весь флот суперника на дні.' : 'Твій флот на дні.';
    else if (game === 'durak' && w === 'draw') why = 'Обидва скинули карти одночасно.';
    const mine = r.rematch[S.me], theirs = r.rematch[1 - S.me];
    return `<div class="result">
      <div class="stamp ${cls}">${title}</div>
      ${why ? `<p class="why">${why}</p>` : ''}
      ${theirs && !mine ? `<p class="wait">${n} хоче реванш</p>` : ''}
      <div class="row">
        ${mine ? `<span class="muted">Чекаємо, поки ${n} погодиться</span>` : `<button class="btn go" data-act="rematch">${theirs ? 'Погнали!' : 'Ще раз'}</button>`}
        <button class="btn ghost" data-act="home">До меню</button>
      </div>
    </div>`;
  }

  // ---------- Хрестики-нолики ----------
  const X_SVG = '<svg viewBox="0 0 100 100" class="x"><path d="M22 22L78 78M78 22L22 78"/></svg>';
  const O_SVG = '<svg viewBox="0 0 100 100" class="o"><circle cx="50" cy="50" r="31"/></svg>';
  function renderTTT() {
    const g = S.g, pb = prev.g && prev.g.board;
    const line = new Set(g.line || []);
    return `<div class="ttt">${g.board.map((v, i) => {
      const isNew = pb && pb[i] === null && v !== null;
      const mark = v === null ? '' : g.marks[v] === 'X' ? X_SVG : O_SVG;
      const cls = ['cell', v === null ? 'empty' : '', myTurn() ? 'can' : '', line.has(i) ? 'win' : '', isNew ? 'fresh' : ''].join(' ');
      return `<button class="${cls}" data-act="ttt" data-i="${i}" aria-label="Клітинка ${i + 1}${v === null ? '' : g.marks[v] === 'X' ? ', хрестик' : ', нолик'}">${mark}</button>`;
    }).join('')}</div>`;
  }

  // ---------- Шахи ----------
  const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  const FILES = 'abcdefgh';
  function renderChess() {
    const g = S.g, flip = S.me !== g.white;
    const targets = ui.sel && g.moves[ui.sel] ? g.moves[ui.sel].map(m => m.to) : [];
    const turnColor = g.turn === g.white ? 'w' : 'b';
    let html = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const br = flip ? 7 - r : r, bc = flip ? 7 - c : c;
      const sq = FILES[bc] + (8 - br), p = g.board[br][bc];
      const cls = ['sq', (br + bc) % 2 ? 'dark' : '', g.last && (g.last.from === sq || g.last.to === sq) ? 'last' : '', ui.sel === sq ? 'sel' : '',
        targets.includes(sq) ? 'target' : '', targets.includes(sq) && p ? 'occupied' : '', g.check && p === turnColor + 'k' ? 'check' : ''].join(' ');
      const coord = (r === 7 ? `<span class="coord f">${FILES[bc]}</span>` : '') + (c === 0 ? `<span class="coord r">${8 - br}</span>` : '');
      html += `<button class="${cls}" data-act="chess" data-sq="${sq}" aria-label="${sq}">${p ? `<span class="piece ${p[0]}" data-pk="${sq}">${GLYPH[p[1]]}${VS}</span>` : ''}${coord}</button>`;
    }
    return `<div class="tray chess"><div class="board">${html}</div></div>
      <p class="moves">${g.history.length ? 'Останні ходи: ' + esc(g.history.join(' ')) : ''}</p>`;
  }
  function promoBox() {
    const c = S.me === S.g.white ? 'w' : 'b';
    return `<div class="promo"><div><h3>На кого міняємо пішака?</h3>
      ${['q', 'r', 'b', 'n'].map(p => `<button data-act="promo" data-p="${p}" aria-label="${{ q: 'Ферзь', r: 'Тура', b: 'Слон', n: 'Кінь' }[p]}"><span class="piece ${c}">${GLYPH[p]}${VS}</span></button>`).join('')}
    </div></div>`;
  }
  function clickChess(sq) {
    const g = S.g;
    if (!myTurn()) return;
    const myColor = S.me === g.white ? 'w' : 'b';
    if (ui.sel && g.moves[ui.sel]) {
      const m = g.moves[ui.sel].find(x => x.to === sq);
      if (m) {
        if (m.promo) { ui.promo = { from: ui.sel, to: sq }; return render(); }
        send({ t: 'move', a: { from: ui.sel, to: sq } }); haptic('impactOccurred', 'light'); ui.sel = null; return render();
      }
    }
    const p = g.board[8 - +sq[1]][FILES.indexOf(sq[0])];
    ui.sel = p && p[0] === myColor && g.moves[sq] ? (ui.sel === sq ? null : sq) : null;
    render();
  }

  // ---------- Шашки ----------
  function renderCheckers() {
    const g = S.g, myColor = S.me === g.white ? 0 : 1, flip = myColor === 1, mine = myTurn();
    if (mine && g.chain) ui.sel = g.chain.pos.join(',');
    const mustCap = mine && Object.values(g.moves).some(a => a[0] && a[0].cap);
    const targets = ui.sel && g.moves[ui.sel] ? g.moves[ui.sel].map(m => m.to.join(',')) : [];
    const taken = new Set((g.chain ? g.chain.captured : []).map(x => x.join(',')));
    const eq = (a, k) => a && a.join(',') === k;
    let html = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const br = flip ? 7 - r : r, bc = flip ? 7 - c : c;
      const k = br + ',' + bc, p = g.b[br][bc], dark = (br + bc) % 2 === 1;
      const cls = ['sq', dark ? 'dark' : '', g.last && (eq(g.last.from, k) || eq(g.last.to, k)) ? 'last' : '', ui.sel === k ? 'sel' : '', targets.includes(k) ? 'target' : ''].join(' ');
      const pc = p ? `<span data-pk="${k}" class="chk ${p.c === 0 ? 'w' : 'b'} ${p.k ? 'k' : ''} ${taken.has(k) ? 'taken' : ''} ${mustCap && g.moves[k] && !ui.sel ? 'can' : ''}"></span>` : '';
      html += dark ? `<button class="${cls}" data-act="chk" data-k="${k}" aria-label="поле ${k}">${pc}</button>` : `<div class="${cls}"></div>`;
    }
    return `<div class="tray checkers"><div class="board">${html}</div></div>`;
  }
  function clickCheckers(k) {
    const g = S.g;
    if (!myTurn()) return;
    if (ui.sel && g.moves[ui.sel]) {
      const m = g.moves[ui.sel].find(x => x.to.join(',') === k);
      if (m) { send({ t: 'move', a: { from: ui.sel.split(',').map(Number), to: m.to } }); haptic('impactOccurred', m.cap ? 'medium' : 'light'); ui.sel = null; return; }
    }
    if (g.chain) return;
    if (g.moves[k]) ui.sel = ui.sel === k ? null : k;
    else {
      const [r, c] = k.split(',').map(Number), p = g.b[r][c];
      if (p && p.c === (S.me === g.white ? 0 : 1)) toast(Object.values(g.moves).some(a => a[0] && a[0].cap) ? 'Треба бити — обери шашку, яка може взяти' : 'Ця шашка не може ходити');
      ui.sel = null;
    }
    render();
  }

  // ---------- 4 в ряд ----------
  function renderC4() {
    const g = S.g, mine = myTurn();
    const isNew = g.last && (!prev.g || fresh(prev.g.last, g.last));
    const win = new Set((g.line || []).map(x => x.join(',')));
    let cols = '';
    for (let c = 0; c < 7; c++) {
      let holes = '';
      for (let r = 0; r < 6; r++) {
        const v = g.b[r][c];
        const drop = isNew && g.last[0] === r && g.last[1] === c;
        holes += `<span class="hole">${v === null ? '' : `<span class="disc4 ${v === g.first ? 'p0' : 'p1'} ${win.has(r + ',' + c) ? 'win' : ''} ${drop ? 'drop' : ''}" style="--d:${r + 1}"></span>`}</span>`;
      }
      const full = g.b[0][c] !== null;
      cols += `<button class="col ${mine && !full ? 'can' : ''}" data-act="c4" data-col="${c}" aria-label="Стовпчик ${c + 1}">${holes}</button>`;
    }
    return `<div class="c4"><div class="cols">${cols}</div></div>`;
  }

  // ---------- Реверсі ----------
  function renderReversi() {
    const g = S.g, mine = myTurn();
    const hints = new Set(mine ? g.moves.map(x => x.join(',')) : []);
    const isNew = !prev.g || fresh(prev.g.last, g.last);
    const flipped = new Set(isNew ? (g.flipped || []).map(x => x.join(',')) : []);
    let html = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const k = r + ',' + c, v = g.b[r][c];
      const last = g.last && g.last[0] === r && g.last[1] === c;
      html += `<button class="sq ${hints.has(k) ? 'hint' : ''} ${last ? 'last' : ''}" data-act="rv" data-r="${r}" data-c="${c}" aria-label="${k}">${v === null ? '' : `<span class="disc c${v} ${flipped.has(k) ? 'flip' : ''} ${last && isNew ? 'fresh' : ''}"></span>`}</button>`;
    }
    return `<div class="tray reversi"><div class="board">${html}</div></div>`;
  }

  // ---------- П'ять у ряд ----------
  function renderGomoku() {
    const g = S.g, N = 15;
    const win = new Set((g.line || []).map(x => x.join(',')));
    const isNew = !prev.g || fresh(prev.g.last, g.last);
    let html = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const v = g.b[r][c];
      const edge = [c === 0 ? 'e-l' : '', c === N - 1 ? 'e-r' : '', r === 0 ? 'e-t' : '', r === N - 1 ? 'e-b' : ''].join(' ');
      const last = g.last && g.last[0] === r && g.last[1] === c;
      html += `<button class="sq ${edge}" data-act="gm" data-r="${r}" data-c="${c}" aria-label="${r + 1}:${c + 1}">${v === null ? '' : `<span class="stone ${v === g.first ? 's0' : 's1'} ${win.has(r + ',' + c) ? 'win' : ''} ${last ? 'lastmv' : ''} ${last && isNew ? 'fresh' : ''}"></span>`}</button>`;
    }
    return `<div class="tray gomoku"><div class="board">${html}</div></div>`;
  }

  // ---------- Крапки ----------
  function renderDots() {
    const g = S.g, N = g.n, step = 60, pad = 14, size = N * step + pad * 2;
    const P = (r, c) => [pad + c * step, pad + r * step];
    const mine = myTurn();
    const lastK = g.last ? `${g.last.k}${g.last.r},${g.last.c}` : '';
    const prevBox = prev.g ? prev.g.box : null;
    let boxes = '', lines = '', dots = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const o = g.box[r][c];
      if (o === null) continue;
      const [x, y] = P(r, c);
      const isNew = prevBox && prevBox[r][c] === null;
      boxes += `<rect class="bx p${o} ${isNew ? 'new' : ''}" x="${x + 9}" y="${y + 9}" width="${step - 18}" height="${step - 18}" rx="10"/><text class="bxl" x="${x + step / 2}" y="${y + step / 2}">${o === S.me ? 'Я' : esc((oppName() || '?')[0]).toUpperCase()}</text>`;
    }
    const line = (k, r, c, x1, y1, x2, y2) => {
      const v = (k === 'h' ? g.h : g.v)[r][c];
      const hit = v === null && mine ? `<line class="hit" data-act="dot" data-k="${k}" data-r="${r}" data-c="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` : '';
      return `${hit}<line class="ln ${v !== null ? 'p' + v : ''} ${lastK === k + r + ',' + c ? 'lastln' + (prev.g && fresh(prev.g.last, g.last) ? ' draw' : '') : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pointer-events="none"/>`;
    };
    for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) { const [x1, y1] = P(r, c), [x2, y2] = P(r, c + 1); lines += line('h', r, c, x1, y1, x2, y2); }
    for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) { const [x1, y1] = P(r, c), [x2, y2] = P(r + 1, c); lines += line('v', r, c, x1, y1, x2, y2); }
    for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) { const [x, y] = P(r, c); dots += `<circle class="dot" cx="${x}" cy="${y}" r="7"/>`; }
    return `<div class="tray"><div class="dots"><svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Поле з крапками">${boxes}${lines}${dots}</svg></div></div>`;
  }

  // ---------- Камінь-ножиці-папір ----------
  const RPS = { rock: ['✊', 'Камінь'], scissors: ['✌️', 'Ножиці'], paper: ['✋', 'Папір'] };
  function renderRPS() {
    const g = S.g, me = S.me, n = esc(oppName());
    const last = g.rounds[g.rounds.length - 1];
    let left, right, lc = '', rc = '';
    if (g.mine) { left = RPS[g.mine][0]; right = '✊'; rc = 'shake'; }
    else if (last && !isOver() || last && isOver()) {
      left = RPS[last.picks[me]][0]; right = RPS[last.picks[1 - me]][0];
      if (last.w !== 'draw') { lc = last.w === me ? 'win' : 'lose'; rc = last.w === me ? 'lose' : 'win'; }
      if (g.oppPicked && !isOver()) rc += ' shake';
    } else { left = '❔'; right = g.oppPicked ? '✊' : '❔'; if (g.oppPicked) rc = 'shake'; }
    const roundMsg = !g.mine && last && !isOver() ? (last.w === 'draw' ? 'Нічия в раунді' : last.w === me ? 'Раунд твій' : `Раунд за ${n}`) : '';
    const log = g.rounds.map(x => `<span class="${x.w === 'draw' ? '' : x.w === me ? 'w' : 'l'}">${RPS[x.picks[me]][0]} ${RPS[x.picks[1 - me]][0]}</span>`).join('');
    return `<div class="tray">
      <div class="rps-arena">
        <div class="rps-hand ${lc}">${left}<span class="who">Ти</span></div>
        <div class="rps-vs">${roundMsg ? esc(roundMsg).replace(' ', '<br>') : 'vs'}</div>
        <div class="rps-hand ${rc}">${right}<span class="who">${n}</span></div>
      </div>
      ${isOver() ? '' : `<div class="rps-pick">${Object.entries(RPS).map(([k, [e, nm]]) => `<button class="btn ${g.mine === k ? 'chosen' : ''}" data-act="rps" data-p="${k}" ${g.mine ? 'disabled' : ''}><span class="e">${e}</span>${nm}</button>`).join('')}</div>`}
      ${log ? `<div class="rps-log" aria-label="Історія раундів">${log}</div>` : ''}
    </div>`;
  }

  // ---------- Морський бій ----------
  function sea(cells, { target = false, mini = false, label = '' } = {}) {
    return `<div class="sea ${target ? 'target' : ''} ${mini ? 'mini' : ''}" aria-label="${esc(label)}">${cells}</div>`;
  }
  function fleetHtml(alive) {
    const all = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1], left = [...alive];
    return `<div class="fleet">${all.map(len => { const i = left.indexOf(len); const ok = i >= 0; if (ok) left.splice(i, 1); return `<i class="${ok ? '' : 'dead'}">${'<b></b>'.repeat(len)}</i>`; }).join('')}</div>`;
  }
  function renderBattleship() {
    const g = S.g, me = S.me, n = esc(oppName());
    const shipSet = new Set(g.myShips.flat().map(x => x.join(',')));
    const mySea = (mini) => {
      let h = '';
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
        const k = r + ',' + c, shot = g.incoming[r][c];
        const last = g.last && g.last.seat !== me && g.last.r === r && g.last.c === c;
        const was = prev.g && prev.g.incoming ? prev.g.incoming[r][c] : shot;
        const cls = ['w', shipSet.has(k) ? 'ship' : '', shot === 1 ? 'miss' : shot === 2 ? 'hit' : shot === 3 ? 'sunk' : '', last ? 'lastshot' : '', last && shot >= 2 && was < 2 ? 'fresh-hit' : '', last && shot === 1 && was === 0 ? 'splash' : ''].join(' ');
        h += `<span class="${cls}"></span>`;
      }
      return sea(h, { mini, label: 'Твоє море' });
    };
    if (g.phase === 'setup') {
      return `<div class="tray"><div class="sea-label">Твій флот <small>${g.ready[1 - me] ? `${n} уже готовий` : `${n} розставляє`}</small></div>${mySea(false)}</div>`;
    }
    const oppShips = new Set((g.oppShips || []).flat().map(x => x.join(',')));
    let h = '';
    const canShoot = myTurn();
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
      const s = g.myShots[r][c];
      const last = g.last && g.last.seat === me && g.last.r === r && g.last.c === c;
      const newHit = last && s >= 2 && prev.g && prev.g.myShots && prev.g.myShots[r][c] < 2;
      const newMiss = last && s === 1 && prev.g && prev.g.myShots && prev.g.myShots[r][c] === 0;
      const cls = ['w', s === 0 ? 'free' : '', s === 1 ? 'miss' : s === 2 ? 'hit' : s === 3 ? 'sunk' : '', s === 0 && oppShips.has(r + ',' + c) ? 'ship' : '', last ? 'lastshot' : '', newHit ? 'fresh-hit' : '', newMiss ? 'splash' : ''].join(' ');
      h += s === 0 && canShoot ? `<button class="${cls}" data-act="fire" data-r="${r}" data-c="${c}" aria-label="${'АБВГДЕЖЗИК'[c]}${r + 1}"></button>` : `<span class="${cls}"></span>`;
    }
    return `<div class="bs-grids">
      <div class="tray"><div class="sea-label">Море ${n} <small>лишилось кораблів: ${g.oppAlive.length}</small></div>${sea(h, { target: canShoot, label: 'Море суперника' })}${fleetHtml(g.oppAlive)}</div>
      <div class="tray"><div class="sea-label">Твоє море <small>живих: ${g.myAlive.length}</small></div>${mySea(true)}</div>
    </div>`;
  }
  function bsButtons() {
    const g = S.g;
    if (g.phase !== 'setup' || g.ready[S.me] || !opp()) return '';
    return '<button class="btn" data-act="bs" data-type="shuffle">Перемішати</button><button class="btn go" data-act="bs" data-type="ready">Готовий</button>';
  }

  // ---------- Дурак ----------
  const RN = { 11: 'В', 12: 'Д', 13: 'К', 14: 'Т' };
  const SU = { S: '♠', C: '♣', H: '♥', D: '♦' };
  const rank = c => parseInt(c, 10), suit = c => c.slice(-1);
  const red = c => suit(c) === 'H' || suit(c) === 'D';
  const beats = (d, a) => (suit(d) === suit(a) && rank(d) > rank(a)) || (suit(d) === S.g.trump && suit(a) !== S.g.trump);
  function cardHtml(c, extra = '', attrs = '') {
    const r = RN[rank(c)] || rank(c), s = SU[suit(c)] + VS;
    return `<button class="card ${red(c) ? 'red' : ''} ${suit(c) === S.g.trump ? 'trumpy' : ''} ${extra}" ${attrs} aria-label="${r}${SU[suit(c)]}"><span class="r">${r}<small>${s}</small></span><span class="big">${s}</span></button>`;
  }
  function durakPlayable(c) {
    const g = S.g;
    if (isOver() || !opp()) return false;
    const open = g.table.filter(p => !p.d).length;
    if (g.attacker === S.me) {
      if (g.table.length >= g.limit) return false;
      if (g.table.length) {
        const ranks = new Set(g.table.flatMap(p => [p.a, p.d].filter(Boolean).map(rank)));
        if (!ranks.has(rank(c))) return false;
      }
      if (g.phase === 'attack' && open + 1 > g.opp) return false;
      return true;
    }
    if (g.phase !== 'attack') return false;
    return g.table.some(p => !p.d && beats(c, p.a));
  }
  function durakStatus() {
    const g = S.g, n = esc(oppName());
    const open = g.table.some(p => !p.d), att = g.attacker === S.me;
    const pre = g.log === 'bito' && !g.table.length ? 'Бито. ' : g.log === 'take' && !g.table.length ? (att ? `${n} забрав карти. ` : 'Ти забрав карти. ') : '';
    if (att) {
      if (!g.table.length) return { title: 'Твій хід', hint: pre + 'Ходи будь-якою картою.', mine: true };
      if (g.phase === 'taking') return { title: `${n} бере`, hint: 'Підкинь ще або тисни «Пас».', mine: true };
      if (open) return { title: `${n} відбивається`, hint: 'Можеш підкинути карту того ж номіналу.' };
      return { title: `${n} відбився`, hint: 'Підкинь або тисни «Бито».', mine: true };
    }
    if (!g.table.length) return { title: `Ходить ${n}`, hint: pre };
    if (g.phase === 'taking') return { title: 'Ти береш', hint: `${n} може ще підкинути.` };
    if (open) return { title: 'Відбивайся!', hint: 'Або тисни «Беру».', mine: true };
    return { title: 'Відбився', hint: `Чекаємо, що вирішить ${n}.` };
  }
  function durakButtons() {
    const g = S.g, att = g.attacker === S.me;
    if (!opp() || isOver()) return '';
    if (att && g.phase === 'taking') return '<button class="btn go" data-act="dk" data-type="done">Пас</button>';
    if (att && g.table.length && !g.table.some(p => !p.d)) return '<button class="btn go" data-act="dk" data-type="done">Бито</button>';
    if (!att && g.phase === 'attack' && g.table.some(p => !p.d)) return '<button class="btn go" data-act="dk" data-type="take">Беру</button>';
    return '';
  }
  function renderDurak() {
    const g = S.g;
    const backs = Array.from({ length: Math.min(g.opp, 12) }, () => '<span class="card back"></span>').join('');
    const selTargets = ui.sel ? g.table.map((p, i) => (!p.d && beats(ui.sel, p.a) ? i : -1)).filter(i => i >= 0) : [];
    const pairs = g.table.length ? g.table.map((p, i) => `
      <div class="pair ${selTargets.includes(i) ? 'target-ok' : ''}" data-act="dk-target" data-i="${i}">
        ${cardHtml(p.a, '', `data-fid="${p.a}" data-act="dk-target" data-i="${i}" tabindex="${selTargets.includes(i) ? 0 : -1}"`)}
        ${p.d ? cardHtml(p.d, 'def', `data-fid="${p.d}" tabindex="-1"`) : ''}
      </div>`).join('') : `<span class="empty-table ${prev.g && prev.g !== S.g && prev.g.table && prev.g.table.length ? 'appear' : ''}">${g.attacker === S.me && !isOver() ? 'Ходи!' : 'Стіл чистий'}</span>`;
    const deck = g.deck
      ? `${g.trumpCard ? cardHtml(g.trumpCard, 'trump', `data-fid="${g.trumpCard}" tabindex="-1"`) : ''}${g.deck > 1 ? '<span class="card back"></span>' : ''}<span class="count">${g.deck} в колоді</span>`
      : `<div class="suit-only" style="color:${g.trump === 'H' || g.trump === 'D' ? '#FF5B4F' : 'var(--cream)'}" aria-label="Козир">${SU[g.trump]}${VS}</div><span class="count" style="top:86px">козир</span>`;
    const canAct = g.hand.some(durakPlayable);
    const hand = g.hand.map(c => {
      const ok = durakPlayable(c);
      return cardHtml(c, `${ok ? 'playable' : canAct ? 'dim' : ''} ${ui.sel === c ? 'sel' : ''}`, `data-fid="${c}" data-act="dk-card" data-c="${c}"`);
    }).join('');
    return `<div class="felt">
      <div class="opp-hand" aria-label="Карт у суперника: ${g.opp}">${backs}</div>
      <div class="table-zone"><div class="deck">${deck}</div><div class="pairs">${pairs}</div></div>
    </div>
    <div class="my-hand" aria-label="Твої карти">${hand}</div>`;
  }
  function fitHand() {
    const el = $app.querySelector('.my-hand');
    if (!el) return;
    const n = el.children.length, w = 64, avail = el.clientWidth;
    el.style.setProperty('--overlap', (n > 1 ? Math.min(-4, (avail - w * n) / (n - 1)) : 0) + 'px');
  }
  addEventListener('resize', () => S.room && S.room.game === 'durak' && fitHand());
  function clickDurakCard(c) {
    const g = S.g;
    if (!durakPlayable(c)) {
      if (g.attacker === S.me && g.table.length && g.table.length < g.limit) toast('Підкидати можна лише такі ж номінали, як на столі');
      else if (g.attacker !== S.me && g.table.some(p => !p.d)) toast('Ця карта нічого не б’є');
      return;
    }
    if (g.attacker === S.me) { send({ t: 'move', a: { type: 'attack', card: c } }); haptic('impactOccurred', 'light'); ui.sel = null; return; }
    const targets = g.table.map((p, i) => (!p.d && beats(c, p.a) ? i : -1)).filter(i => i >= 0);
    if (targets.length === 1 && g.table.filter(p => !p.d).length === 1) { send({ t: 'move', a: { type: 'defend', card: c, target: targets[0] } }); haptic('impactOccurred', 'light'); ui.sel = null; return; }
    ui.sel = ui.sel === c ? null : c;
    if (ui.sel) toast('Тицяй карту на столі, яку б’єш, або просто перетягни');
    render();
  }

  // ---------- Перетягування карт у дураку ----------
  let drag = null, suppressClick = 0;
  function dropTargets(c) {
    const g = S.g;
    if (g.attacker === S.me) return durakPlayable(c) ? { attack: true, pairs: [] } : { attack: false, pairs: [] };
    if (g.phase !== 'attack') return { attack: false, pairs: [] };
    return { attack: false, pairs: g.table.map((p, i) => (!p.d && beats(c, p.a) ? i : -1)).filter(i => i >= 0) };
  }
  $app.addEventListener('pointerdown', e => {
    const card = e.target.closest('.my-hand .card');
    if (!card || !S.room || S.room.game !== 'durak' || isOver() || e.button > 0) return;
    drag = { card, c: card.dataset.c, x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false };
  });
  function startDrag(e) {
    const r = drag.card.getBoundingClientRect();
    const gh = drag.card.cloneNode(true);
    gh.classList.remove('playable', 'sel', 'dim');
    gh.classList.add('dragging');
    Object.assign(gh.style, { position: 'fixed', left: 0, top: 0, width: r.width + 'px', height: r.height + 'px', margin: 0, zIndex: 50, pointerEvents: 'none' });
    gh.style.setProperty('--w', r.width + 'px');
    document.body.appendChild(gh);
    drag.ghost = gh; drag.offX = drag.x0 - r.left; drag.offY = drag.y0 - r.top; drag.rect = r;
    drag.card.style.visibility = 'hidden';
    drag.t = dropTargets(drag.c);
    const felt = $app.querySelector('.felt');
    if (drag.t.attack && felt) felt.classList.add('drop-zone');
    drag.t.pairs.forEach(i => $app.querySelector(`.pair[data-i="${i}"]`)?.classList.add('drop-ok'));
    if (!drag.t.attack && !drag.t.pairs.length) drag.card.classList.add('nope');
    drag.moved = true;
    haptic('selectionChanged');
  }
  function dropAt(x, y, d = drag) {
    const el = document.elementFromPoint(x, y);
    const pair = el && el.closest('.pair');
    if (pair && d.t.pairs.includes(+pair.dataset.i)) return { type: 'defend', target: +pair.dataset.i, el: pair };
    if (d.t.attack && el && el.closest('.felt')) return { type: 'attack', el: $app.querySelector('.felt') };
    return { el: pair || (el && el.closest('.felt')) };
  }
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved) { if (Math.hypot(dx, dy) < 8) return; startDrag(e); }
    const rot = Math.max(-14, Math.min(14, dx / 14));
    drag.ghost.style.transform = `translate(${e.clientX - drag.offX}px, ${e.clientY - drag.offY}px) rotate(${rot}deg) scale(1.1)`;
    const hit = dropAt(e.clientX, e.clientY);
    $app.querySelectorAll('.drop-hover').forEach(x => x.classList.remove('drop-hover'));
    if (hit.type) { hit.el.classList.add('drop-hover'); if (drag.hover !== hit.el) haptic('selectionChanged'); drag.hover = hit.el; } else drag.hover = null;
  }, { passive: true });
  function endDrag(e, cancel) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    if (!d.moved) return;
    suppressClick = Date.now();
    $app.querySelectorAll('.drop-hover, .drop-ok, .drop-zone, .nope').forEach(x => x.classList.remove('drop-hover', 'drop-ok', 'drop-zone', 'nope'));
    const hit = cancel ? {} : dropAt(e.clientX, e.clientY, d);
    const gr = d.ghost.getBoundingClientRect();
    if (hit.type) {
      ui.dropFrom = { [d.c]: { x: gr.left + gr.width / 2, y: gr.top + gr.height / 2, w: d.ghost.offsetWidth * 1.1 } }; ui.sel = null;
      ui.dropGhost = d.ghost; // привид лишається на місці, поки не прийде відповідь сервера
      mv(hit.type === 'attack' ? { type: 'attack', card: d.c } : { type: 'defend', card: d.c, target: hit.target }, 'medium');
      return;
    }
    if (hit.el && hit.el.classList.contains('pair')) toast('Ця карта її не б’є');
    else if (hit.el && S.g.attacker === S.me && !d.t.attack) toast('Цю карту зараз не можна підкинути');
    const back = d.ghost.animate([{ transform: d.ghost.style.transform }, { transform: `translate(${d.rect.left}px, ${d.rect.top}px)` }], { duration: 260, easing: EASE, fill: 'forwards' });
    back.onfinish = () => { d.ghost.remove(); d.card.style.visibility = ''; };
  }
  addEventListener('pointerup', e => endDrag(e, false));
  addEventListener('pointercancel', e => endDrag(e, true));

  // ---------- Події ----------
  const mv = (a, h = 'light') => { send({ t: 'move', a }); haptic('impactOccurred', h); };
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || !$app.contains(el)) return;
    const d = el.dataset;
    switch (d.act) {
      case 'create': send({ t: 'create', game: d.game, vsBot: ui.mode === 'bot' }); haptic('impactOccurred', 'medium'); break;
      case 'mode': ui.mode = d.m; store.set('kent.mode', d.m); haptic('selectionChanged'); render(); break;
      case 'home': goHome(); break;
      case 'share': share(); break;
      case 'copy': copy(S.room.invite); break;
      case 'ttt': if (myTurn() && S.g.board[+d.i] === null) mv({ cell: +d.i }); break;
      case 'chess': clickChess(d.sq); break;
      case 'promo': send({ t: 'move', a: { ...ui.promo, promotion: d.p } }); ui.promo = null; ui.sel = null; render(); break;
      case 'chk': clickCheckers(d.k); break;
      case 'c4': if (myTurn()) mv({ col: +d.col }); break;
      case 'rv': if (myTurn()) { if (S.g.moves.some(([r, c]) => r === +d.r && c === +d.c)) mv({ r: +d.r, c: +d.c }); else if (S.g.b[+d.r][+d.c] === null) toast('Сюди не можна — тицяй на точки-підказки'); } break;
      case 'gm': if (myTurn() && S.g.b[+d.r][+d.c] === null) mv({ r: +d.r, c: +d.c }); break;
      case 'dot': if (myTurn()) mv({ k: d.k, r: +d.r, c: +d.c }); break;
      case 'rps': if (!S.g.mine && !isOver()) mv({ pick: d.p }, 'medium'); break;
      case 'fire': if (myTurn()) mv({ type: 'fire', r: +d.r, c: +d.c }, 'medium'); break;
      case 'bs': mv({ type: d.type }); break;
      case 'dk-card': if (Date.now() - suppressClick > 400) clickDurakCard(d.c); break;
      case 'dk-target': if (ui.sel) { mv({ type: 'defend', card: ui.sel, target: +d.i }); ui.sel = null; } break;
      case 'dk': mv({ type: d.type }, 'medium'); break;
      case 'resign':
        if (ui.resignArm > Date.now()) { send({ t: 'resign' }); ui.resignArm = 0; }
        else { ui.resignArm = Date.now() + 3000; render(); setTimeout(() => { if (ui.resignArm && ui.resignArm <= Date.now()) { ui.resignArm = 0; S.screen === 'room' && render(); } }, 3100); }
        break;
      case 'draw-offer': send({ t: 'draw-offer' }); break;
      case 'draw-decline': send({ t: 'draw-decline' }); break;
      case 'rematch': send({ t: 'rematch' }); break;
    }
  });
  $app.addEventListener('submit', e => {
    e.preventDefault();
    const code = (e.target.code.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) return toast('Код — це 6 букв і цифр, як K7F2QX');
    send({ t: 'join', room: code });
  });
  $app.addEventListener('input', e => { if (e.target.id === 'code') ui.joinCode = e.target.value; });

  function share() {
    const link = S.room.invite;
    const text = `Го в «${GAMES[S.room.game].name}»? Кімната ${S.room.id}`;
    if (tg) return tg.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`);
    if (navigator.share) return navigator.share({ title: 'Пограємо?', text, url: link }).catch(() => {});
    copy(link);
  }
  function copy(text) {
    const done = () => toast('Посилання скопійовано');
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
    function fallback() {
      const t = document.createElement('textarea'); t.value = text; document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); done(); } catch { toast(text); }
      t.remove();
    }
  }

  render();
  connect();
})();
// build 7
