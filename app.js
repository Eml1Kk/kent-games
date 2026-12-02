(() => {
  const tg = window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData ? window.Telegram.WebApp : null;
  const $app = document.getElementById('app');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const VS = '︎';

  if (tg) {
    tg.ready(); tg.expand();
    try { tg.setHeaderColor('#22124F'); tg.setBackgroundColor('#22124F'); tg.setBottomBarColor && tg.setBottomBarColor('#22124F'); } catch {}
    try { tg.disableVerticalSwipes && tg.disableVerticalSwipes(); } catch {}
  }
  // ---------- Звук: синтезуємо на льоту, без файлів ----------
  const sfx = (() => {
    let ac = null, on = (() => { try { return localStorage.getItem('kent.sound') !== '0'; } catch { return true; } })();
    const ctx = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } } if (ac.state === 'suspended') ac.resume(); return ac; };
    addEventListener('pointerdown', () => on && ctx(), { once: true });
    function tone(f1, f2, dur, type = 'sine', vol = .16, delay = 0) {
      const a = ctx(); if (!a) return;
      const t0 = a.currentTime + delay, o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.setValueAtTime(f1, t0); o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + .008); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
      o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + .02);
    }
    function noise(dur, freq, vol = .2, delay = 0) {
      const a = ctx(); if (!a) return;
      const t0 = a.currentTime + delay, len = Math.floor(a.sampleRate * dur), buf = a.createBuffer(1, len, a.sampleRate), d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
      const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = .8; g.gain.value = vol;
      s.buffer = buf; s.connect(f).connect(g).connect(a.destination); s.start(t0);
    }
    const P = {
      tap: () => tone(900, 520, .06, 'triangle', .1),
      place: () => { tone(260, 110, .12, 'triangle', .22); noise(.05, 1800, .08); },
      boom: () => { noise(.35, 420, .4); tone(120, 40, .3, 'sine', .3); },
      card: () => noise(.09, 3200, .14),
      tick: () => tone(1500, 1400, .018, 'square', .025),
      turn: () => { tone(660, 660, .09, 'sine', .1); tone(990, 990, .12, 'sine', .09, .09); },
      win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, f * 1.01, .22, 'triangle', .16, i * .1)),
      lose: () => [392, 330, 262].forEach((f, i) => tone(f, f * .97, .3, 'triangle', .14, i * .14)),
      nope: () => tone(160, 120, .16, 'square', .06),
    };
    return {
      play(k) { if (on && P[k]) try { P[k](); } catch {} },
      get on() { return on; },
      toggle() { on = !on; try { localStorage.setItem('kent.sound', on ? '1' : '0'); } catch {} if (on) { ctx(); P.turn(); } return on; },
    };
  })();
  // кожна вібрація має свій звук
  const HSND = { light: 'tap', medium: 'place', heavy: 'boom', rigid: 'place', soft: 'tap', success: 'win', warning: 'lose', error: 'nope' };
  const haptic = (kind, v) => {
    try { tg && tg.HapticFeedback[kind](v); } catch {}
    sfx.play(kind === 'selectionChanged' ? 'tick' : HSND[v]);
  };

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
    durak: { name: 'Дурак', desc: 'Підкидний або переводний', color: 'var(--tomato)', wide: true,
      art: A(`<g transform="rotate(-16 50 70)"><rect x="22" y="14" width="44" height="62" rx="7" fill="${CR}"/><text x="30" y="34" font-family="Unbounded" font-weight="800" font-size="13" fill="${K}" stroke="none">Т</text></g>
        <g transform="rotate(2 70 70)"><rect x="48" y="10" width="44" height="62" rx="7" fill="${CR}"/><path d="M70 50c-8-6-12-10-8-15 3-3 7-1 8 2 1-3 5-5 8-2 4 5 0 9-8 15z" fill="#FF5B4F"/></g>
        <g transform="rotate(18 90 70)"><rect x="76" y="14" width="44" height="62" rx="7" fill="${CR}"/><text x="84" y="34" font-family="Unbounded" font-weight="800" font-size="13" fill="${K}" stroke="none">К</text><path d="M98 44l-7 10h14z" fill="${K}"/></g>`, '0 0 140 110') },
    battleship: { name: 'Морський бій', desc: 'Влучив — стріляєш ще', color: 'var(--sky)',
      art: A(`<path d="M12 46h56l-8 14H22z" fill="${CR}"/><path d="M26 46V34h20v12M34 34v-8h8" fill="${CR}"/><path d="M50 30l12 6-12 6" fill="#FF5B4F"/><path d="M8 68c6-4 10-4 16 0s10 4 16 0 10-4 16 0 10 4 16 0"/>`) },
    chess: { name: 'Шахи', desc: 'Повні правила', color: 'var(--lilac)',
      art: A(`<g transform="translate(-3 -5) scale(2.1)" stroke-width="1.45"><path d="M13 31l1.2-7.6-3.6-3c-1.2-1-1.3-3.1-.1-4.3l5.8-6.4 1.6-5 3.6 3.9c5.4 1.1 8.7 5.6 8.4 12.6L29 31z" fill="${CR}"/><rect x="9.5" y="30.6" width="21" height="5" rx="2.5" fill="${CR}"/><circle cx="17.6" cy="13.4" r="1.5" fill="${K}" stroke="none"/></g>`) },
    twentyone: { name: '21', desc: 'Очко: добирай, але не перебери', color: 'var(--mint)',
      art: A(`<g transform="rotate(-12 34 44)"><rect x="14" y="16" width="36" height="50" rx="6" fill="${CR}"/><text x="20" y="34" font-family="Unbounded" font-weight="800" font-size="13" fill="${K}" stroke="none">Т</text></g><g transform="rotate(10 52 44)"><rect x="34" y="14" width="36" height="50" rx="6" fill="${CR}"/><text x="40" y="32" font-family="Unbounded" font-weight="800" font-size="13" fill="#FF5B4F" stroke="none">10</text><path d="M52 50c-5-4-8-7-5-10 2-2 4-1 5 1 1-2 3-3 5-1 3 3 0 6-5 10z" fill="#FF5B4F"/></g>`) },
    checkers: { name: 'Шашки', desc: 'Бити обов’язково', color: 'var(--sun)',
      art: A(`<ellipse cx="34" cy="52" rx="20" ry="9" fill="#FF5B4F"/><path d="M14 52v6c0 5 9 9 20 9s20-4 20-9v-6" fill="#FF5B4F"/><ellipse cx="48" cy="32" rx="20" ry="9" fill="${CR}"/><path d="M28 32v6c0 5 9 9 20 9s20-4 20-9v-6" fill="${CR}"/>`) },
    reaction: { name: 'Реакція', desc: 'Хто швидше тисне на зелене', color: 'var(--tomato)',
      art: A(`<circle cx="40" cy="42" r="26" fill="#34D9A6"/><circle cx="40" cy="42" r="15" fill="${CR}"/><path d="M40 30v12l8 5" stroke-width="4"/><path d="M14 16l8 8M66 16l-8 8M40 6v8" stroke-width="4"/>`) },
    tug: { name: 'Канат', desc: 'Тапай швидше — тягни на себе', color: 'var(--lilac)',
      art: A(`<path d="M6 44c10-4 18 4 28 0s18-4 28 0 12 2 12 2" stroke-width="5"/><path d="M6 44c10-4 18 4 28 0s18-4 28 0 12 2 12 2" stroke="#FFC83D" stroke-width="2" stroke-dasharray="4 5"/><circle cx="40" cy="43" r="7" fill="#FF5B4F"/><path d="M40 20v46" stroke-width="2" stroke-dasharray="3 4" opacity=".6"/>`) },
    corners: { name: 'Куточки', desc: 'Переведи шашки в чужий кут', color: 'var(--sky)',
      art: A(`<rect x="10" y="10" width="60" height="60" rx="8" fill="${CR}"/><path d="M10 50h20v20M70 30H50V10" stroke-width="3" opacity=".5"/><circle cx="17" cy="56" r="5" fill="#FF5B4F"/><circle cx="17" cy="65" r="5" fill="#FF5B4F"/><circle cx="26" cy="65" r="5" fill="#FF5B4F"/><circle cx="63" cy="15" r="5" fill="#4FA3FF"/><circle cx="54" cy="15" r="5" fill="#4FA3FF"/><circle cx="63" cy="24" r="5" fill="#4FA3FF"/><path d="M28 54q10-14 20-4" stroke-width="2.5" stroke-dasharray="3 4"/>`) },
    stop10: { name: 'Стоп на 10', desc: 'Зупини секундомір наосліп', color: 'var(--gum)',
      art: A(`<circle cx="40" cy="44" r="26" fill="${CR}"/><path d="M34 12h12M40 12v6M62 22l4-4" stroke-width="4"/><text x="40" y="45" text-anchor="middle" dominant-baseline="central" font-family="Unbounded" font-weight="800" font-size="19" fill="${K}" stroke="none">10</text>`) },
    bulls: { name: 'Бики і корови', short: 'Бики', desc: 'Вгадай чотири цифри кента', color: 'var(--sun)',
      art: A(`<rect x="10" y="22" width="14" height="20" rx="4" fill="${CR}"/><rect x="27" y="22" width="14" height="20" rx="4" fill="${CR}"/><rect x="44" y="22" width="14" height="20" rx="4" fill="#FFC83D"/><rect x="61" y="22" width="14" height="20" rx="4" fill="${CR}"/><text x="13" y="37" font-family="Unbounded" font-weight="800" font-size="12" fill="${K}" stroke="none">4</text><text x="30" y="37" font-family="Unbounded" font-weight="800" font-size="12" fill="${K}" stroke="none">7</text><text x="47" y="37" font-family="Unbounded" font-weight="800" font-size="12" fill="${K}" stroke="none">1</text><text x="64" y="37" font-family="Unbounded" font-weight="800" font-size="12" fill="${K}" stroke="none">9</text><circle cx="28" cy="58" r="9" fill="#FFC83D"/><text x="24" y="62" font-family="Unbounded" font-weight="800" font-size="10" fill="${K}" stroke="none">2</text><circle cx="52" cy="58" r="9" fill="#B69CFF"/><text x="48" y="62" font-family="Unbounded" font-weight="800" font-size="10" fill="${K}" stroke="none">1</text>`) },
    connect4: { name: '4 в ряд', desc: 'Кидай фішки згори', color: 'var(--mint)',
      art: A(`<rect x="10" y="14" width="60" height="54" rx="8" fill="#4FA3FF"/><circle cx="26" cy="30" r="7" fill="#22124F"/><circle cx="40" cy="30" r="7" fill="#22124F"/><circle cx="54" cy="30" r="7" fill="#FFC83D"/><circle cx="26" cy="50" r="7" fill="#FF5B4F"/><circle cx="40" cy="50" r="7" fill="#FFC83D"/><circle cx="54" cy="50" r="7" fill="#FF5B4F"/>`) },
    reversi: { name: 'Реверсі', desc: 'Затисни й переверни', color: 'var(--gum)',
      art: A(`<circle cx="30" cy="44" r="18" fill="${K}"/><circle cx="50" cy="36" r="18" fill="${CR}"/><path d="M58 60c6 4 12 2 14-4m0 0l-6 1m6-1l1 6"/>`) },
    dots: { name: 'Крапки', desc: 'Закрий більше квадратів', color: 'var(--tomato)',
      art: A(`<path d="M18 18h22v22H18z" fill="#4FA3FF"/><path d="M40 18h22M40 40v22M18 40v22"/><g fill="${CR}"><circle cx="18" cy="18" r="5"/><circle cx="40" cy="18" r="5"/><circle cx="62" cy="18" r="5"/><circle cx="18" cy="40" r="5"/><circle cx="40" cy="40" r="5"/><circle cx="62" cy="40" r="5"/><circle cx="18" cy="62" r="5"/><circle cx="40" cy="62" r="5"/><circle cx="62" cy="62" r="5"/></g>`) },
    rps: { name: 'Камінь, ножиці, папір', short: 'КНП', desc: 'До трьох перемог', color: 'var(--sun)',
      art: '' },
    gomoku: { name: 'П’ять у ряд', desc: 'Поле 15×15', color: 'var(--lilac)',
      art: A(`<path d="M12 20h56M12 34h56M12 48h56M12 62h56M20 12v56M34 12v56M48 12v56M62 12v56" stroke-width="2" opacity=".5"/><circle cx="20" cy="62" r="6" fill="#FF5B4F"/><circle cx="34" cy="48" r="6" fill="#FF5B4F"/><circle cx="48" cy="34" r="6" fill="#FF5B4F"/><circle cx="62" cy="20" r="6" fill="#FF5B4F"/><circle cx="48" cy="62" r="6" fill="#4FA3FF"/>`) },
    ttt: { name: 'Хрестики-нолики', short: 'Хрестики', desc: 'Три в ряд, на розминку', color: 'var(--mint)',
      art: A(`<path d='M30 10v60M50 10v60M10 30h60M10 50h60' stroke-width='4'/><path d='M14 14l12 12M26 14L14 26M54 54l12 12M66 54L54 66' stroke='#FF5B4F' stroke-width='5'/><circle cx='40' cy='40' r='7' stroke='#4FA3FF' stroke-width='5'/><circle cx='60' cy='20' r='7' stroke='#4FA3FF' stroke-width='5'/>`) },
    airhockey: { name: 'Аерохокей', desc: 'Наживо, до 7 голів', color: 'var(--sky)', wide: true,
      art: A(`<rect x="14" y="10" width="112" height="90" rx="16" fill="#E9F4FF"/><path d="M14 55h112" stroke-width="2.5" stroke="#4FA3FF"/><circle cx="70" cy="55" r="14" stroke="#4FA3FF" stroke-width="2.5"/><path d="M52 10h36M52 100h36" stroke-width="6"/>
        <circle cx="46" cy="78" r="13" fill="#FFC83D"/><circle cx="46" cy="78" r="5" fill="#FFF1D6"/><circle cx="96" cy="30" r="13" fill="#B69CFF"/><circle cx="96" cy="30" r="5" fill="#FFF1D6"/><circle cx="72" cy="62" r="7" fill="${K}"/><path d="M58 70l-8 6M60 66l-10 3" stroke-width="2" opacity=".5"/>`, '0 0 140 110') },
  };

  // ---------- Стан ----------
  let S = { screen: 'home', room: null, g: null, me: -1, name: tg ? (tg.initDataUnsafe.user?.first_name || '') : guestName };
  let ui = { sel: null, promo: null, resignArm: 0, joinCode: '', mode: store.get('kent.mode') || 'friend', level: store.get('kent.level') || 'normal', homeAnim: 'intro' };
  let prev = { g: null };
  let pendingRoom = (tg && tg.initDataUnsafe.start_param) || new URLSearchParams(location.search).get('room') || null;
  if (pendingRoom) pendingRoom = pendingRoom.toUpperCase().replace(/[^A-Z0-9]/g, '');

  // ---------- Зв'язок ----------
  let ws, wsReady = false, queue = [], retry = 0;
  function connect() {
    ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws');
    ws.onopen = () => {
      retry = 0; wsReady = true;
      ws.send(JSON.stringify({ t: 'hello', initData: tg ? tg.initData : '', guest: { id: guestId, name: guestName }, mascot: myMascot }));
      const rejoin = S.room ? S.room.id : pendingRoom;
      if (rejoin) ws.send(JSON.stringify({ t: 'join', room: rejoin }));
      queue.splice(0).forEach(m => ws.send(m));
    };
    ws.onmessage = e => onMsg(JSON.parse(e.data));
    ws.onclose = () => { wsReady = false; setTimeout(connect, Math.min(8000, 500 * 2 ** retry++)); if (S.screen === 'room') toast('Зв’язок пропав, підключаюсь знову'); };
  }
  function send(m) { const s = JSON.stringify(m); wsReady ? ws.send(s) : queue.push(s); }

  function onMsg(m) {
    if (m.t === 'hello') { S.name = m.name; const hi = S.screen === 'home' && $app.querySelector('.hero .hi'); if (hi) hi.innerHTML = helloText(); }
    else if (m.t === 'state') {
      if (ui.exiting) return;
      const before = S.g;
      const same = before && S.room && S.room.id === m.room.id && S.room.game === m.room.game;
      const wasMyTurn = same && before.turn === S.me;
      prev.g = same ? before : null;
      if (same && S.room.drawOffer === S.me && m.room.drawOffer === null && !m.room.end) toast(`${(m.room.players[1 - S.me] || {}).name || 'Суперник'} відмовився від нічиєї`);
      S.room = m.room; S.g = m.g; S.me = m.room.me; S.screen = 'room';
      pendingRoom = null;
      if (!prev.g || prev.g.winner !== S.g?.winner) ui.sel = null;
      if (same && S.g && S.g.turn === S.me && !wasMyTurn && !isOver()) haptic('impactOccurred', 'soft');
      // кент запропонував гру за столом
      const pr = m.room.proposal;
      if (pr && pr.by !== S.me && JSON.stringify(pr) !== JSON.stringify(ui.lastProposal)) { haptic('notificationOccurred', 'warning'); sfx.play('turn'); }
      ui.lastProposal = pr;
      if (prev.g && isOver() && (prev.g.winner === null || prev.g.winner === undefined)) {
        const won = S.g.winner === S.me;
        haptic('notificationOccurred', won ? 'success' : 'warning');
      }
      setUrl(m.room.id);
      renderSoon();
    }
    else if (m.t === 'pong') { const r = performance.now() - m.c; if (r > 0 && r < 3000) AH.rtt = AH.rtt ? AH.rtt * 0.7 + r * 0.3 : r; }
    else if (m.t === 'ah') { if (S.room && S.room.game === 'tug') tugFrame(m.f); else ahFrame(m.f); }
    else if (m.t === 'error') { toast(m.text); haptic('notificationOccurred', 'error'); if (S.screen === 'home') { $app.classList.remove('leaving'); $app.querySelector('.picked')?.classList.remove('picked'); } else render(); }
    else if (m.t === 'gone') { toast('Такої кімнати вже нема. Створи нову.'); ui.exiting = false; goHome(true); }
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
  const fresh_ = fresh;

  let toastT;
  function toast(t) {
    const el = document.getElementById('toast');
    el.textContent = t; el.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600);
  }

  function goHome(instant) {
    if (ui.exiting) return;
    if (S.room) send({ t: 'leave' });
    const done = () => {
      S = { ...S, screen: 'home', room: null, g: null, me: -1 };
      ui = { sel: null, promo: null, resignArm: 0, joinCode: '', mode: ui.mode, level: ui.level, homeAnim: 'back' };
      setUrl(null); lastRoomId = null; prev.g = null; scrollTo(0, 0);
      document.querySelectorAll('.endfx, .loupe').forEach(x => x.remove());
      render();
    };
    if (instant || S.screen !== 'room') return done();
    ui.exiting = true;
    const a = $app.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(48px) scale(.98)' }], { duration: 210, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' });
    a.onfinish = () => { ui.exiting = false; done(); a.cancel(); };
  }
  if (tg) tg.BackButton.onClick(() => (document.getElementById('sheet') ? closeHelp() : ui.promo ? (ui.promo = null, render()) : goHome()));

  // Перехід із меню в гру: даємо плитці дограти анімацію, а потім малюємо гру
  let renderT = null;
  function renderSoon() {
    if (renderT) return;
    const wait = ui.leaveT ? Math.max(0, ui.leaveT + 260 - Date.now()) : 0;
    ui.leaveT = 0;
    if (!wait) return render();
    renderT = setTimeout(() => { renderT = null; render(); }, wait);
  }

  // ---------- Конфеті ----------
  function confetti() {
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
    if (S.screen === 'home') return renderHome();
    if (!S.room.game) return renderTable();
    const sp = S.room.spin;
    if (sp && sp.game === S.room.game && ui.spinShown !== sp.t && Date.now() - sp.t < 6000) {
      ui.spinShown = sp.t;
      $app.classList.add('dim');
      return showRoulette(S.room.game, () => { $app.classList.remove('dim'); render(); });
    }
    if (document.querySelector('.roulette:not(.closing)')) return; // рулетка ще крутиться — гру покажемо після неї
    $app.style.setProperty('--c', GAMES[S.room.game].color);
    if (!S.room.players[1] || !S.room.players[0]) return renderLobby();
    renderGame();
  }


  // ---------- Іконки (власні, в стилі «товстий контур + плоска заливка») ----------
  const IK = 'stroke="#0F0828" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
  const svgI = (body, cls = '', vb = '0 0 32 32') => `<svg class="ico ${cls}" viewBox="${vb}" aria-hidden="true">${body}</svg>`;
  const ICON = {
    bot: svgI(`<path d="M16 3.5v4" ${IK} fill="none"/><circle cx="16" cy="3.6" r="2.1" fill="#FFC83D" ${IK}/><rect x="2.5" y="13" width="3.6" height="7" rx="1.6" fill="#B69CFF" ${IK}/><rect x="25.9" y="13" width="3.6" height="7" rx="1.6" fill="#B69CFF" ${IK}/><rect x="5.5" y="7.5" width="21" height="18" rx="6" fill="#B69CFF" ${IK}/><rect x="9" y="11.8" width="14" height="7.4" rx="3.7" fill="#0F0828"/><circle cx="12.9" cy="15.5" r="1.9" fill="#34D9A6"/><circle cx="19.1" cy="15.5" r="1.9" fill="#34D9A6"/><path d="M12.5 22.2h7" ${IK} fill="none"/>`, 'i-bot'),
    friend: svgI(`<circle cx="21.5" cy="10.5" r="4.6" fill="#4FA3FF" ${IK}/><path d="M14 27.5c0-5 3.3-8.2 7.5-8.2s7.5 3.2 7.5 8.2z" fill="#4FA3FF" ${IK}/><circle cx="12" cy="12" r="5.2" fill="#FFC83D" ${IK}/><path d="M3 29c0-5.8 3.9-9.4 9-9.4s9 3.6 9 9.4z" fill="#FFC83D" ${IK}/>`, 'i-friend'),
    level: n => svgI([0, 1, 2].map(i => `<rect x="${4 + i * 9}" y="${21 - i * 6}" width="6.4" height="${7 + i * 6}" rx="2" fill="${i < n ? 'currentColor' : 'none'}" ${IK} ${i < n ? '' : 'stroke-dasharray="2.4 2.6" opacity=".55"'}/>`).join(''), 'i-level'),
    trophy: svgI(`<path d="M9.5 8H5.6a3.6 3.6 0 0 0 4.2 6.6M22.5 8h3.9a3.6 3.6 0 0 1-4.2 6.6" fill="none" ${IK}/><path d="M9 4.5h14v8.2a7 7 0 0 1-14 0z" fill="#FFC83D" ${IK}/><path d="M16 8.2l1.1 2.2 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="#FFF1D6"/><path d="M14 19.6h4v4.2h-4z" fill="#FFC83D" ${IK}/><rect x="9.5" y="23.8" width="13" height="4.4" rx="1.6" fill="#FF5B4F" ${IK}/>`, 'i-trophy'),
    broken: svgI(`<path d="M9.5 8H5.6a3.6 3.6 0 0 0 4.2 6.6" fill="none" ${IK}/><path d="M9 4.5h6.6l-2 4 2.6 3-1.8 7.4A7 7 0 0 1 9 12.7z" fill="#8E86B0" ${IK}/><path d="M18.6 5.6h4.4v7.1a7 7 0 0 1-5.4 6.8l1.6-6.7-2.5-3.1z" fill="#8E86B0" ${IK} transform="rotate(14 20 12)"/><rect x="9.5" y="23.8" width="13" height="4.4" rx="1.6" fill="#5A4F80" ${IK}/><path d="M14 19.6h4v4.2h-4z" fill="#8E86B0" ${IK}/>`, 'i-broken'),
    draw: svgI(`<circle cx="11.5" cy="16" r="8.2" fill="#FFC83D" ${IK}/><circle cx="20.5" cy="16" r="8.2" fill="#4FA3FF" ${IK} fill-opacity=".92"/><path d="M12.5 13.6h7M12.5 18.4h7" ${IK} fill="none"/>`, 'i-draw'),
    ask: svgI(`<circle cx="16" cy="16" r="12" fill="#22124F" ${IK} stroke="#FFF1D6" stroke-opacity=".35"/><path d="M12.3 12.6a3.8 3.8 0 1 1 5.6 3.4c-1.2.6-1.9 1.4-1.9 2.7v.8" fill="none" stroke="#FFF1D6" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="23.2" r="1.6" fill="#FFF1D6"/>`, 'i-ask'),
    rock: svgI(`<path d="M5 21.5c-.6-6.4 4.2-12.6 10.6-13.1 6.6-.5 11.6 3.6 11.9 9.6.3 5.7-3.7 9-9.6 9H10.4C7.4 27 5.3 25 5 21.5z" fill="#9C93B8" ${IK}/><path d="M11.4 13.4c1.8-1.7 3.9-2.4 6.2-2.4" stroke="#FFF1D6" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M18 18.5l3.3 2.2M13.5 20.5l1.6 2.6" stroke="#0F0828" stroke-width="1.6" stroke-linecap="round" opacity=".45"/>`, 'i-rock'),
    paper: svgI(`<path d="M7.5 5.6a2 2 0 0 1 2-2h11.2l5 5v18.8a2 2 0 0 1-2 2H9.5a2 2 0 0 1-2-2z" fill="#FFF1D6" ${IK}/><path d="M20.7 3.6v5h5" fill="#E4D6F7" ${IK}/><path d="M11.5 14h10M11.5 18h10M11.5 22h6" stroke="#0F0828" stroke-width="1.7" stroke-linecap="round" opacity=".5"/>`, 'i-paper'),
    scissors: svgI(`<path d="M13.2 18.6L22.6 3.6l2.2 1.4-8.4 15.4zM18.8 18.6L9.4 3.6 7.2 5l8.4 15.4z" fill="#FFF1D6" ${IK}/><circle cx="10.3" cy="23.8" r="4.3" fill="#FF5B4F" ${IK}/><circle cx="21.7" cy="23.8" r="4.3" fill="#FF5B4F" ${IK}/><circle cx="10.3" cy="23.8" r="1.5" fill="#0F0828"/><circle cx="21.7" cy="23.8" r="1.5" fill="#0F0828"/><circle cx="16" cy="13.6" r="1.5" fill="#FFC83D" ${IK} stroke-width="1.4"/>`, 'i-scissors'),
    crown: svgI(`<path d="M3.5 18.5L5.5 7l5 5.6L14 4.5l3.5 8.1 5-5.6 2 11.5z" fill="#FFC83D" ${IK}/><rect x="3.5" y="18.5" width="21" height="4.2" rx="1.4" fill="#FFC83D" ${IK}/><circle cx="14" cy="20.6" r="1.4" fill="#FF5B4F"/><circle cx="8.5" cy="20.6" r="1" fill="#0F0828"/><circle cx="19.5" cy="20.6" r="1" fill="#0F0828"/>`, 'em', '0 0 28 26'),
    tiara: svgI(`<path d="M3.5 19.5C5 12.5 9 9.4 14 9.4s9 3.1 10.5 10.1z" fill="#FF7BC5" ${IK}/><circle cx="7.2" cy="12.4" r="2.2" fill="#FFF1D6" ${IK} stroke-width="1.6"/><circle cx="14" cy="6" r="2.6" fill="#FFF1D6" ${IK} stroke-width="1.6"/><circle cx="20.8" cy="12.4" r="2.2" fill="#FFF1D6" ${IK} stroke-width="1.6"/><rect x="3.5" y="19.5" width="21" height="3.8" rx="1.4" fill="#FF7BC5" ${IK}/><path d="M11.5 15.4h5" stroke="#0F0828" stroke-width="1.6" stroke-linecap="round"/>`, 'em', '0 0 28 26'),
    sound: svgI(`<path d="M5 12.5h4.5L16 7v18l-6.5-5.5H5z" fill="#FFF1D6" ${IK} stroke="#FFF1D6" stroke-opacity="0"/><path class="w1" d="M20.5 12.2a5 5 0 0 1 0 7.6M23.8 9a9.5 9.5 0 0 1 0 14" fill="none" stroke="#FFF1D6" stroke-width="2.4" stroke-linecap="round"/><path class="x1" d="M20.5 12.5l7 7M27.5 12.5l-7 7" stroke="#FF5B4F" stroke-width="2.6" stroke-linecap="round"/>`, 'i-sound'),
    cap: svgI(`<path d="M15.5 9.5C18 4 22.5 2.2 26 3.2 23.8 4.4 21 6.6 18.4 10.4z" fill="#FFF1D6" ${IK}/><path d="M3.5 17.5C3.5 11 8.4 8.6 14 8.6s10.5 2.4 10.5 8.9z" fill="#4FA3FF" ${IK}/><rect x="2.5" y="17.5" width="23" height="4" rx="1.6" fill="#4FA3FF" ${IK}/><circle cx="14" cy="8.8" r="1.6" fill="#FFC83D" ${IK} stroke-width="1.4"/>`, 'em', '0 0 28 26'),
  };
  const RPS_ICON = { rock: ICON.rock, paper: ICON.paper, scissors: ICON.scissors };
  GAMES.rps.art = `<span class="art rps-art" aria-hidden="true">${ICON.rock}${ICON.scissors}${ICON.paper}</span>`;

  const LEVELS = [['easy', ICON.level(1), 'Легко'], ['normal', ICON.level(2), 'Норм'], ['hard', ICON.level(3), 'Важко']];
  const LV_NAME = { easy: 'легко', normal: 'норм', hard: 'важко' };
  const helloText = () => (S.name ? `<b>${esc(S.name)}</b>, обирай гру.` : 'Обирай гру.');
  function renderHome() {
    $app.style.removeProperty('--c');
    const anim = ui.homeAnim; ui.homeAnim = null;
    $app.className = `home ${ui.mode === 'bot' ? 'm-bot' : 'm-friend'} ${anim ? 'intro' : ''} ${anim === 'back' ? 'ret' : ''}`;
    const lvIdx = Math.max(0, LEVELS.findIndex(l => l[0] === ui.level));
    $app.innerHTML = `
      <section class="hero">
        <button class="me-masc" data-act="mascot" aria-label="Твій маскот — змінити">${mascotSvg(myMascot)}</button>
        <h1>Пограємо?</h1>
        <p><span class="hi">${helloText()}</span> <span class="swap"><span class="t-friend">Створиш кімнату, кинеш кенту посилання — і погнали.</span><span class="t-bot">Бот уже чекає — тицяй гру і граєш.</span></span></p>
      </section>
      <div class="mode seg" role="radiogroup" aria-label="З ким граємо" style="--n:2;--idx:${ui.mode === 'bot' ? 1 : 0}">
        <span class="pill" aria-hidden="true"></span>
        <button role="radio" aria-checked="${ui.mode !== 'bot'}" class="${ui.mode !== 'bot' ? 'on' : ''}" data-act="mode" data-m="friend"><span class="mi">${ICON.friend}</span>З кентом</button>
        <button role="radio" aria-checked="${ui.mode === 'bot'}" class="${ui.mode === 'bot' ? 'on' : ''}" data-act="mode" data-m="bot"><span class="mi">${ICON.bot}</span>З ботом</button>
      </div>
      <div class="collapse bot-only"><div>
        <div class="level seg" role="radiogroup" aria-label="Складність бота" data-v="${ui.level}" style="--n:3;--idx:${lvIdx}">
          <span class="pill" aria-hidden="true"></span>
          ${LEVELS.map(([k, e, nm]) => `<button role="radio" aria-checked="${ui.level === k}" class="${ui.level === k ? 'on' : ''}" data-act="level" data-l="${k}"><span class="mi">${e}</span>${nm}</button>`).join('')}
        </div>
      </div></div>
      <button class="table-cta" data-act="new-table">
        <span class="tc-masc">${mascotSvg(myMascot)}${ui.mode === 'bot' ? mascotSvg({ c: 5, f: 4, h: 6 }) : '<span class="tc-empty">?</span>'}</span>
        <span class="tc-txt"><b>${ui.mode === 'bot' ? 'Серія з ботом' : 'Стіл на вечір'}</b><small>${ui.mode === 'bot' ? 'Різні ігри, спільний рахунок, рулетка' : 'Одне посилання — граєте що завгодно, рахунок спільний'}</small></span>
      </button>
      <ul class="games">
        ${Object.entries(GAMES).map(([k, g], i) => `
          <li class="${g.wide ? 'wide' : ''}" style="--i:${i}"><button class="tile" style="--tc:${g.color}" data-act="create" data-game="${k}">
            ${g.art}<span class="tname">${g.name}</span><span class="tdesc">${g.desc}</span>
          </button><button class="tile-help" data-act="help" data-game="${k}" aria-label="Як грати: ${g.name}">?</button></li>`).join('')}
      </ul>
      <div class="collapse friend-only"><div>
        <form class="join" data-form="join">
          <label for="code">Кент уже створив кімнату? Введи код</label>
          <div class="row">
            <input id="code" name="code" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" value="${esc(ui.joinCode)}" placeholder="K7F2QX">
            <button class="btn" type="submit">Зайти</button>
          </div>
        </form>
      </div></div>`;
  }
  // Перемикачі на головному екрані міняються на місці, без перемальовування — щоб повзунок плавно їхав
  function setSeg(seg, attr, val) {
    const btns = [...seg.querySelectorAll('button')];
    const idx = btns.findIndex(b => b.dataset[attr] === val);
    seg.style.setProperty('--idx', idx); seg.dataset.v = val;
    btns.forEach((b, i) => { b.classList.toggle('on', i === idx); b.setAttribute('aria-checked', i === idx); });
    btns[idx]?.querySelector('.mi')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45) rotate(-12deg)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.34,1.56,.64,1)' });
  }
  function setMode(m) {
    if (ui.mode === m) return;
    ui.mode = m; store.set('kent.mode', m); haptic('selectionChanged');
    $app.classList.toggle('m-bot', m === 'bot'); $app.classList.toggle('m-friend', m !== 'bot');
    setSeg($app.querySelector('.mode'), 'm', m);
  }
  function setLevel(l) {
    if (ui.level === l) return;
    ui.level = l; store.set('kent.level', l); haptic('selectionChanged');
    setSeg($app.querySelector('.level'), 'l', l);
  }
  function leaveHome(btn) {
    $app.classList.add('leaving');
    btn.closest('li')?.classList.add('picked');
    ui.leaveT = Date.now();
  }

  const BACK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>';
  function topBar() {
    return `<div class="top">
      <button class="back" data-act="home">${BACK}<span class="back-t">Меню</span></button>
      <span class="top-r"><button class="helpbtn snd ${sfx.on ? '' : 'off'}" data-act="sound" aria-label="Звук" aria-pressed="${sfx.on}">${ICON.sound}</button><button class="helpbtn" data-act="help" data-game="${S.room.game}" aria-label="Як грати">?</button><span class="gamechip">${esc(GAMES[S.room.game].short || GAMES[S.room.game].name)}</span></span>
    </div>`;
  }

  function renderLobby() {
    $app.className = ui.lobbyId === S.room.id ? '' : 'enter';
    ui.lobbyId = S.room.id;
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
      case 'corners': return seat === 0 ? 'var(--tomato)' : 'var(--sky)';
      default: return null;
    }
  }

  function avatar(p, seat) {
    const sw = swatch(seat);
    const m = seat === S.me ? myMascot : p && p.mascot;
    const inner = m ? mascotSvg(m) : p && p.bot ? `<span class="bot-ico">${ICON.bot}</span>` : esc((p?.name || '?').trim()[0] || '?').toUpperCase();
    return `<span class="ava ${m ? 'has-m' : ''}" style="background:${seat === S.me ? 'var(--sun)' : 'var(--lilac)'}">${inner}${sw ? `<span class="sw" style="background:${sw}"></span>` : ''}</span>`;
  }

  function versus() {
    const r = S.room, me = S.me, o = 1 - me;
    const turnSeat = S.room.game === 'rps' ? -1 : S.g.turn;
    const cls = i => ['pl', i === o ? 'right' : '', !isOver() && turnSeat === i ? 'turn' : '', r.players[i] && !r.players[i].online ? 'off' : ''].join(' ');
    const lv = r.players[o]?.bot && r.level ? `<span class="lvl" style="--lvc:${{ easy: 'var(--mint)', normal: 'var(--sun)', hard: 'var(--tomato)' }[r.level]}" title="Складність: ${LV_NAME[r.level]}">${(LEVELS.find(l => l[0] === r.level) || [])[1] || ''}</span>` : '';
    return `<div class="versus">
      <span class="tpill" aria-hidden="true"></span>
      <div class="${cls(me)}" data-seat="${me}">${avatar(r.players[me], me)}<span class="nm">Ти</span></div>
      <div class="score" aria-label="Рахунок партій"><b data-s="me">${r.scores[me]}</b><i>:</i><b data-s="opp">${r.scores[o]}</b></div>
      <div class="${cls(o)}" data-seat="${o}">${avatar(r.players[o], o)}<span class="nm">${esc(r.players[o]?.name)}</span>${lv}</div>
    </div>`;
  }

  const wasOver = g => g && g.winner !== null && g.winner !== undefined;
  function renderGame() {
    $app.className = '';
    const game = S.room.game;
    const R = { ttt: renderTTT, chess: renderChess, checkers: renderCheckers, durak: renderDurak, battleship: renderBattleship, connect4: renderC4, reversi: renderReversi, dots: renderDots, rps: renderRPS, gomoku: renderGomoku, airhockey: renderAirHockey, twentyone: renderBJ, bulls: renderBulls, reaction: renderReaction, tug: renderTug, corners: renderCorners, stop10: renderStop10 };
    const st = status();
    const sameRoom = lastRoomId === S.room.id;
    const fresh = sameRoom && !!prev.g && prev.g !== S.g; // це новий стан із сервера, а не локальне перемальовування
    ui.endedNow = fresh && isOver() && !wasOver(prev.g);
    // Результат не показуємо раніше за анімацію: поки летить фішка / б'ються кулаки / тоне корабель,
    // статус, рахунок і табличка лишаються старими, а міняються вже після анімації
    const hold = fresh ? holdFor(game) : 0;
    if (hold) ui.hold = { until: performance.now() + hold, title: ui.statusTitle, hint: ui.statusHint, score: ui.scoreKey };
    const before = sameRoom ? { cards: snapAttr('data-fid'), pieces: snapAttr('data-pk') } : null;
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
    if (!sameRoom) { scrollTo(0, 0); enterGame(); }
    lastRoomId = S.room.id;
    placeTurnPill(sameRoom ? ui.turnSeat : null);
    ui.turnSeat = isOver() || game === 'rps' ? -1 : S.g.turn;
    const holdLeft = ui.hold ? ui.hold.until - performance.now() : 0;
    if (holdLeft <= 0) ui.hold = null;
    animateStatus(st, sameRoom, holdLeft);
    animateScore(sameRoom, holdLeft);
    if (holdLeft > 0) $app.querySelector('.result')?.style.setProperty('--hold', Math.round(holdLeft) + 'ms');
    if (before) {
      if (game === 'durak') animateDurak(before.cards, fresh);
      if ((game === 'chess' || game === 'checkers') && fresh) animatePieces(before.pieces);
      if (game === 'battleship' && fresh) bsShotFx();
      if (game === 'corners' && fresh) cornersFx();
      if (game === 'rps' && fresh) rpsReveal();
    }
    if (ui.endedNow) setTimeout(endFx, Math.max(0, holdLeft) + 150);
    if (ui.dropGhost) { ui.dropGhost.remove(); ui.dropGhost = null; }
    prev.g = S.g; // наступне локальне перемальовування вже не вважатиметься новим ходом
  }

  // Вхід у гру: шапка, гравці, поле і кнопки з'являються по черзі
  function enterGame() {
    const E = 'cubic-bezier(.2,.8,.2,1)';
    const q = s => $app.querySelector(s);
    q('.top')?.animate([{ opacity: 0, transform: 'translateY(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: E, fill: 'backwards' });
    $app.querySelectorAll('.versus .pl').forEach((el, i) => el.animate([{ opacity: 0, transform: `translateX(${i ? 40 : -40}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 60, easing: 'cubic-bezier(.34,1.4,.64,1)', fill: 'backwards' }));
    q('.versus .tpill')?.animate([{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], { duration: 360, delay: 380, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
    q('.versus .score')?.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 380, delay: 140, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
    q('.status')?.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 160, easing: E, fill: 'backwards' });
    $app.querySelectorAll('.tray, .felt, .c4, .ttt, .bs-grids > .tray').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(26px) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 460, delay: 200 + i * 90, easing: 'cubic-bezier(.34,1.3,.64,1)', fill: 'backwards' }));
    $app.querySelectorAll('.my-hand .card').forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(60px) rotate(-14deg)' }, { opacity: 1, transform: getComputedStyle(el).transform === 'none' ? 'none' : getComputedStyle(el).transform }], { duration: 420, delay: 320 + i * 60, easing: E, fill: 'backwards' }));
    q('.actions, .result')?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 420, fill: 'backwards' });
  }

  // Плашка «чий хід» плавно переїжджає від одного гравця до іншого
  function placeTurnPill(prevSeat) {
    const vs = $app.querySelector('.versus'); if (!vs) return;
    const pill = vs.querySelector('.tpill'), cur = vs.querySelector('.pl.turn');
    // міряємо без урахування анімацій (offset*), щоб плашка не з'їжджала під час появи
    const box = el => ({ left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight });
    const put = b => Object.assign(pill.style, { left: b.left + 'px', top: b.top + 'px', width: b.width + 'px', height: b.height + 'px' });
    const old = prevSeat !== null && prevSeat >= 0 ? vs.querySelector(`.pl[data-seat="${prevSeat}"]`) : null;
    if (!cur) {
      pill.style.opacity = 0;
      if (old) { put(box(old)); pill.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.85)' }], { duration: 260, easing: 'ease-in' }); }
      return;
    }
    const b = box(cur); put(b); pill.style.opacity = 1;
    if (prevSeat === +cur.dataset.seat) return;
    if (old) {
      const o = box(old);
      // лише transform — на iPhone анімація left/width перераховує розкладку кожен кадр
      pill.style.transformOrigin = '0 50%';
      pill.animate([{ transform: `translateX(${o.left - b.left}px) scaleX(${o.width / b.width})` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.34,1.25,.64,1)' });
      cur.animate([{ color: '#FFF1D6' }, { color: '#0F0828' }], { duration: 260, delay: 160, easing: 'ease-out', fill: 'backwards' });
      old.animate([{ color: '#0F0828' }, { color: '#FFF1D6' }], { duration: 220, easing: 'ease-out' });
      cur.querySelector('.ava')?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 380, delay: 260, easing: 'ease-out' });
    } else if (prevSeat !== null) {
      pill.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
  }

  // Скільки тримати результат прихованим — до кінця фінальної анімації кожної гри (мс).
  // Здача й нічия за згодою — без анімації, показуємо одразу.
  const END_HOLD = { rps: 1750, ttt: 1000, connect4: 1250, gomoku: 1350, chess: 1250, checkers: 900, reversi: 1100, dots: 800, battleship: 1500, durak: 900, airhockey: 700, twentyone: 900, bulls: 900, reaction: 600, tug: 600, corners: 900, stop10: 700 };
  function holdFor(game) {
    const g = S.g, pg = prev.g;
    if (ui.endedNow) return S.room.end && (S.room.end.by === 'resign' || S.room.end.by === 'agreed') ? 0 : END_HOLD[game] || 800;
    // КНП: раунд зіграно — рахунок у підказці міняємо, коли кулаки вже розкрились
    if (game === 'rps' && pg && pg.rounds && pg.rounds.length < g.rounds.length) return 1350;
    return 0;
  }
  // Новий заголовок статусу виїжджає знизу, підказка проявляється слідом.
  // Якщо результат ще тримаємо (hold), спершу показуємо старий текст, а новий — коли мине hold.
  function animateStatus(st, sameRoom, hold = 0) {
    const key = (st.title || '') + '|' + (st.hint || '');
    const changed = sameRoom && ui.statusKey !== undefined && ui.statusKey !== key;
    const titleChanged = sameRoom && ui.statusTitle !== (st.title || '');
    ui.statusKey = key; ui.statusTitle = st.title || ''; ui.statusHint = st.hint || '';
    const h = $app.querySelector('.status h3'), p = $app.querySelector('.status .hint');
    if (hold > 0 && ui.hold) {
      const box = $app.querySelector('.status'), wasMine = box?.classList.contains('mine');
      if (h) h.textContent = ui.hold.title ?? h.textContent;
      if (p) p.innerHTML = ui.hold.hint ?? p.innerHTML;
      box?.classList.remove('mine');
      clearTimeout(ui.statusT);
      ui.statusT = setTimeout(() => {
        if (!h || !h.isConnected) return;
        h.innerHTML = st.title || ''; if (p) p.innerHTML = st.hint || '';
        box.classList.toggle('mine', !!wasMine);
        if (h.textContent !== (ui.hold?.title ?? '')) h.animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.34,1.3,.64,1)' });
        p?.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 80, easing: 'ease-out', fill: 'backwards' });
      }, hold);
      return;
    }
    if (!changed) return;
    if (titleChanged) h?.animate([{ transform: 'translateY(14px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.34,1.3,.64,1)' });
    p?.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: titleChanged ? 80 : 0, easing: 'ease-out', fill: 'backwards' });
    if (titleChanged && st.mine) sfx.play('turn');
    if (titleChanged && st.mine) $app.querySelector('.status .pulse')?.animate([{ transform: 'scale(.2)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
  }
  function animateScore(sameRoom, hold = 0) {
    const sc = S.room.scores.join(':');
    const old = hold > 0 && ui.hold && ui.hold.score ? ui.hold.score : ui.scoreKey;
    if (sameRoom && old && old !== sc) {
      const [a, b] = old.split(':').map(Number);
      const who = S.room.scores[0] !== a ? 0 : S.room.scores[1] !== b ? 1 : -1;
      const el = who >= 0 && $app.querySelector(`.score b[data-s="${who === S.me ? 'me' : 'opp'}"]`);
      if (el) {
        // поки триває hold — на табло стара цифра; нова з'являється разом із «підстрибуванням»
        if (hold > 0) { el.textContent = [a, b][who]; setTimeout(() => { if (el.isConnected) el.textContent = S.room.scores[who]; }, hold); }
        el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.9) rotate(-8deg)', color: '#FFC83D' }, { transform: 'scale(1)' }], { duration: 650, delay: Math.max(0, hold), easing: 'cubic-bezier(.34,1.56,.64,1)' });
      }
    }
    if (hold > 0) setTimeout(() => { ui.scoreKey = sc; }, hold); else ui.scoreKey = sc;
  }

  // Кінець партії: великий штамп на весь екран, конфеті при перемозі, трус при поразці
  function endFx() {
    if (S.screen !== 'room' || !isOver()) return;
    const w = S.g.winner, kind = w === 'draw' ? 'draw' : w === S.me ? 'win' : 'lose', durak = S.room.game === 'durak';
    const text = kind === 'draw' ? 'Нічия' : kind === 'win' ? (durak ? `${oppName()} — дурак!` : 'Перемога!') : (durak ? 'Ти — дурак' : 'Поразка');
    document.querySelectorAll('.endfx').forEach(x => x.remove());
    const el = document.createElement('div');
    el.className = 'endfx ' + kind;
    el.innerHTML = `<div class="rays"></div><div class="emo">${kind === 'win' ? ICON.trophy : kind === 'lose' ? ICON.broken : ICON.draw}</div><div class="big">${esc(text)}</div>`;
    document.body.appendChild(el);
    const close = () => { if (el.dataset.c) return; el.dataset.c = 1; el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).onfinish = () => el.remove(); };
    el.addEventListener('click', close);
    setTimeout(close, kind === 'win' ? 2300 : 1900);
    if (kind === 'win') confetti();
    if (kind === 'lose') $app.animate([{ transform: 'none' }, { transform: 'translateX(-10px) rotate(-1deg)' }, { transform: 'translateX(9px) rotate(1deg)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 520, delay: 250, easing: 'ease-out' });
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
      m.set(el.getAttribute(attr), { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth, h: el.offsetHeight, tf: baseTf(el), html: el.outerHTML, sig: el.className.replace(/\b(can|taken|fresh)\b/g, '').trim() + '|' + el.textContent });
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
  // Добір із колоди: карта сходить із колоди сорочкою догори, по дузі летить у руку
  // і на півдорозі перевертається лицем. До старту (затримка) лежить на колоді рубашкою.
  // Політ запам'ятовуємо: якщо екран перемалюється посеред польоту (бот відповів одразу),
  // нова карта продовжить той самий політ з того ж місця (від'ємна затримка), а не виринатиме лицем.
  const DEAL_MS = 560, DEAL_EASE = 'cubic-bezier(.33,.75,.35,1)', deals = {};
  function dealIn(el, from, delay) {
    // «Зменшити рух» у системі: без польоту, карта м'яко проявляється на своєму місці
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return void el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: Math.max(0, delay), fill: 'backwards' });
    const dur = DEAL_MS;
    deals[el.dataset.fid] = { from, at: performance.now() + delay, dur };
    const c = center(el), dx = from.x - c.x, dy = from.y - c.y;
    const s = from.w && el.offsetWidth ? from.w / el.offsetWidth : 1, base = baseTf(el), P = 'perspective(600px)';
    const cover = document.createElement('span');
    cover.className = 'cover';
    el.appendChild(cover);
    el.animate([
      { transform: `translate(${dx}px, ${dy}px) scale(${s}) ${P} rotateY(180deg)`, zIndex: 40 },
      { transform: `translate(${dx * 0.42}px, ${dy * 0.42 - 34}px) scale(${(s + 1) / 2 * 1.12}) ${P} rotateY(90deg) rotate(-4deg)`, zIndex: 40, offset: 0.5 },
      { transform: `${base} ${P} rotateY(0deg)`, zIndex: 40 },
    ], { duration: dur, delay, easing: DEAL_EASE, fill: 'backwards' });
    // той самий easing, що й у польоту, — інакше сорочка зникне не в момент, коли карта стає ребром
    cover.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0, offset: 0.5 }, { opacity: 0 }], { duration: dur, delay, easing: DEAL_EASE, fill: 'both' })
      .onfinish = () => cover.remove();
  }
  function animateDurak(before, fresh) {
    const g = S.g, pg = prev.g;
    const deck = $app.querySelector('.deck'), oppHand = $app.querySelector('.opp-hand'), pileEl = $app.querySelector('.bito');
    // карти беремо з верху колоди (сорочка), а не з козиря під нею
    const deckPt = deck && center(deck.querySelector('.card.back') || deck.querySelector('.trump, .suit-only') || deck), oppPt = oppHand && center(oppHand);
    const drop = ui.dropFrom || {}; ui.dropFrom = null;
    const now = new Set([...$app.querySelectorAll('[data-fid]')].map(e => e.dataset.fid));
    const takerIsOpp = fresh && g.log === 'take' && g.attacker === S.me && pg && pg.table.length && !g.table.length;
    const toPile = fresh && pg && pg.table.length && !g.table.length && !takerIsOpp && g.discard > (pg.discard || 0);
    // що зникло зі столу — летить у відбій або в руку суперника
    let gi = 0, gone = 0;
    if (fresh) for (const [id, v] of before) {
      if (now.has(id) || id[0] === 'b') continue;
      gone++;
      if (toPile && pileEl) {
        const pc = center(pileEl);
        ghost(v, pc, { rot: 160 + Math.random() * 60, delay: 60 * gi++, scale: 0.72, dur: 520, ease: 'cubic-bezier(.45,0,.3,1)', fade: false });
      } else ghost(v, oppPt || { x: innerWidth / 2, y: 0 }, { rot: -10, delay: 60 * gi++, scale: 0.7, dur: 460 });
    }
    const arriveAt = 460 + 60 * gi;
    if (toPile && pileEl) {
      pileEl.animate([{ transform: 'none' }, { transform: 'scale(1.22) rotate(-6deg)' }, { transform: 'none' }], { duration: 380, delay: arriveAt - 60, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      pileEl.querySelectorAll('.card').forEach((c, i, all) => { if (i >= Math.ceil((pg.discard || 0) / 3)) c.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1, delay: arriveAt - 80, fill: 'backwards' }); });
    }
    let deal = 0, oppDeal = 0;
    $app.querySelectorAll('[data-fid]').forEach(el => {
      const id = el.dataset.fid, dl = deals[id];
      if (dl) {
        const left = dl.at + dl.dur - performance.now();
        if (left > 0 && el.closest('.my-hand')) return dealIn(el, dl.from, dl.at - performance.now());
        delete deals[id];
      }
      if (drop[id]) return flyFrom(el, drop[id], { dur: 240 });
      const old = before.get(id);
      if (old) return flyFrom(el, old, { dur: fresh ? 420 : 200 });
      if (!fresh) return;
      if (id[0] === 'b') {
        // нова сорочка в руці суперника: або забрав зі столу, або добрав із колоди
        if (takerIsOpp) return el.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: arriveAt - 140, fill: 'backwards' });
        if (deckPt) return flyFrom(el, { ...deckPt, w: 50 }, { delay: 300 + 90 * oppDeal++ + (gone ? arriveAt - 300 : 0), rot: 90, dur: 440 });
        return;
      }
      if (el.closest('.my-hand') && deckPt) return dealIn(el, { ...deckPt, w: 50 }, 110 * deal++ + (gone ? arriveAt - 200 : 0));
      if (el.closest('.pairs') && oppPt) return flyFrom(el, { ...oppPt, w: 42 }, { rot: 14, dur: 420 });
    });
    if (deal || oppDeal || gone) sfx.play('card');
  }

  // Фігура піднімається, летить і сідає; збиту вибиває з іскрами
  function lift(el, from, dur) {
    const c = center(el), dx = from.x - c.x, dy = from.y - c.y, base = baseTf(el);
    el.style.zIndex = 6;
    if (Math.hypot(dx, dy) < 6) { // фігура вже долетіла заздалегідь — лише приземлення
      el.animate([{ transform: `scale(1.08) ${base}` }, { transform: `scale(.94) ${base}`, offset: 0.5 }, { transform: base || 'none' }], { duration: 160, easing: 'ease-out' }).onfinish = () => (el.style.zIndex = '');
      return true;
    }
    const a = el.animate([
      { transform: `translate(${dx}px, ${dy}px) ${base}` },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 10}px) scale(1.25) ${base}`, offset: 0.45 },
      { transform: `translate(0, -3px) scale(1.06) ${base}`, offset: 0.85 },
      { transform: base || 'none' }], { duration: dur, easing: 'cubic-bezier(.3,.7,.3,1)' });
    a.onfinish = () => (el.style.zIndex = '');
  }
  function knock(v, delay) {
    const dir = Math.random() < 0.5 ? -1 : 1;
    ghost(v, { x: v.x + dir * (30 + Math.random() * 30), y: v.y - 46 }, { rot: dir * (120 + Math.random() * 80), scale: 0.35, fade: true, dur: 480, delay, ease: 'cubic-bezier(.2,.7,.4,1)' });
    setTimeout(() => { burst(v.x, v.y, ['#FFC83D', '#FF5B4F', '#FFF1D6'], 12, 44); ring(v.x, v.y, v.w * 1.1, '#FFC83D'); haptic('impactOccurred', 'medium'); }, delay);
  }
  function animatePieces(before) {
    const g = S.g;
    if (!g.last) return;
    const key = x => (Array.isArray(x) ? x.join(',') : x);
    const from = key(g.last.from), to = key(g.last.to);
    const now = new Map([...$app.querySelectorAll('[data-pk]')].map(e => [e.dataset.pk, e]));
    const el = now.get(to), old = before.get(from), dur = 360;
    const landed = el && old ? lift(el, old, dur) : false;
    const victims = [];
    if (old && before.has(to) && to !== from) victims.push(before.get(to));
    const gone = [...before].filter(([k]) => k !== from && k !== to && !now.has(k));
    for (const [k, e2] of now) {
      if (k === to || before.has(k)) continue;
      const sig = e2.className.replace(/\b(can|taken|fresh)\b/g, '').trim() + '|' + e2.textContent;
      const i = gone.findIndex(([, v]) => v.sig === sig);
      if (i >= 0) lift(e2, gone.splice(i, 1)[0][1], dur); // рокіровка: тура їде разом з королем
    }
    gone.forEach(([, v]) => victims.push(v));
    victims.forEach((v, i) => knock(v, (landed ? 0 : dur * 0.55) + i * 90));
    if (ui.endedNow && S.room.game === 'chess') {
      const loser = g.winner === 'draw' ? null : (g.winner === g.white ? 'b' : 'w');
      if (loser) $app.querySelectorAll(`.piece.${loser}`).forEach(p => { if (p.classList.contains('pk-k')) p.classList.add('mated'); });
    }
  }

  // Іскри й кільце — для взяття, влучання, перемоги
  function burst(x, y, colors, n = 10, spread = 46) {
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'spark';
      p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.background = colors[i % colors.length];
      document.body.appendChild(p);
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5, d = spread * (0.55 + Math.random() * 0.6);
      p.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(.15)`, opacity: 0 }],
        { duration: 420 + Math.random() * 220, easing: 'cubic-bezier(.15,.8,.3,1)' }).onfinish = () => p.remove();
    }
  }
  function ring(x, y, size, color, delay = 0) {
    const r = document.createElement('i');
    r.className = 'ringfx';
    Object.assign(r.style, { left: x + 'px', top: y + 'px', width: size + 'px', height: size + 'px', borderColor: color });
    document.body.appendChild(r);
    r.animate([{ transform: 'translate(-50%,-50%) scale(.3)', opacity: 1 }, { transform: 'translate(-50%,-50%) scale(1.7)', opacity: 0 }], { duration: 520, delay, easing: 'ease-out', fill: 'backwards' }).onfinish = () => r.remove();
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
      case 'corners': {
        const left = 30 - g.count[S.me];
        if (mine) return { title: 'Твій хід', mine: true, hint: ui.sel ? 'Тапни підсвічену клітинку.' : left > 0 && left <= 8 ? `Виведи шашки з дому: лишилось ${left} ходів.` : 'Тапни шашку. Стрибати можна через будь-яку.' };
        return { ...T, hint: 'Веди шашки в протилежний кут.' };
      }
      case 'stop10': {
        const o = opp(), away = o && !o.bot && !o.online;
        if (away) return { title: 'Пауза', hint: `${n} вийшов — чекаємо.` };
        return { title: `Раунди ${g.wins[S.me]} : ${g.wins[1 - S.me]}`, mine: true, hint: `До ${g.to}. Цифри зникнуть через 3 секунди — рахуй сам.` };
      }
      case 'reaction': {
        const o = opp(), away = o && !o.bot && !o.online;
        if (away) return { title: 'Пауза', hint: `${n} вийшов — чекаємо.` };
        return { title: `Раунди ${g.wins[S.me]} : ${g.wins[1 - S.me]}`, mine: true, hint: `До ${g.to}. Тисни, щойно стане зеленим. Раніше — фальстарт.` };
      }
      case 'tug': {
        const o = opp(), away = o && !o.bot && !o.online;
        if (away) return { title: 'Пауза', hint: `${n} вийшов — чекаємо.` };
        return { title: `Раунди ${g.wins[S.me]} : ${g.wins[1 - S.me]}`, mine: true, hint: `До ${g.to}. Тапай кнопку якнайшвидше.` };
      }
      case 'twentyone': {
        const lr = g.lastRound;
        const fresh = lr && lr.round === g.round - 1 && g.hand.length === 2 && g.oppCount === 2 && !(g.last && g.last.n > lr.n);
        let pre = '';
        if (fresh) {
          const t = s => (lr.golden[s] ? 'золоте очко' : lr.totals[s] > 21 ? `${lr.totals[s]} (перебір)` : lr.totals[s]);
          pre = `Раунд ${lr.round}: у тебе ${t(S.me)}, у ${n} ${t(1 - S.me)} — ${lr.w === 'draw' ? 'нічия' : lr.w === S.me ? 'твій' : 'його'}. `;
        }
        const sc = `Раунди ${g.wins[S.me]} : ${g.wins[1 - S.me]}, до ${g.to}.`;
        if (mine) return { title: `У тебе ${g.golden ? 'золоте очко' : g.total}`, mine: true, hint: pre || 'Ще карту чи досить?' };
        return { ...T, title: g.done ? `У тебе ${g.total}. Бере ${n}` : `Бере ${n}`, hint: pre || sc };
      }
      case 'bulls': {
        if (g.phase === 'setup') return g.ready ? { title: `Чекаємо ${n}`, hint: `Твоє число ${g.mySecret}. ${n} ще загадує.` } : { title: 'Загадай число', mine: true, hint: '4 різні цифри. Його вгадуватиме суперник.' };
        if (g.lastChance && mine) return { title: 'Останній шанс!', mine: true, hint: `${n} уже вгадав. Вгадаєш і ти — нічия.` };
        if (mine) return { title: 'Твоя спроба', mine: true, hint: 'Набери 4 цифри й тисни «Перевірити».' };
        return { ...T, title: `Вгадує ${n}`, hint: g.last && g.last.seat !== S.me ? `Спробував ${g.last.g}: ${g.last.b} б., ${g.last.k} к.` : 'Дивись, що він пробує.' };
      }
      case 'airhockey': {
        const my = g.score[S.me], th = g.score[1 - S.me], o = opp();
        const away = o && !o.bot && !o.online;
        return { title: `Голи ${my} : ${th}`, mine: true, hint: away ? `${n} вийшов — гра на паузі.` : `До ${g.to} голів. Тягни биту пальцем.` };
      }
      case 'gomoku': return { ...T, hint: myTurn() ? (gSelValid() ? 'Тапни ще раз або «Поставити». Веди пальцем — підправиш.' : 'Тапни клітинку — покажу, куди ляже камінь.') : 'Збери п’ять підряд у будь-який бік.' };
      case 'rps': {
        if (!g.mine) return { title: g.oppPicked ? `${n} уже обрав` : 'Обирай!', mine: true, hint: `Рахунок ${g.wins[S.me]} : ${g.wins[1 - S.me]}, граємо до ${g.to}` };
        return { title: `Чекаємо ${n}`, hint: `Рахунок ${g.wins[S.me]} : ${g.wins[1 - S.me]}, граємо до ${g.to}` };
      }
      case 'battleship':
        if (g.phase === 'setup') {
          if (!g.ready[S.me]) return { title: 'Розстав флот', hint: 'Перетягуй кораблі або перемішай, потім «Готовий».', mine: true };
          return { title: `${n} ще розставляє`, hint: 'Як буде готовий — почнете.' };
        }
        return mine ? { title: 'Стріляй!', hint: g.arsenal ? 'Обери зброю під полем або стріляй як звичайно.' : 'Тицяй по морю суперника. Влучив — стріляєш ще.', mine: true } : { title: `Стріляє ${n}`, hint: 'Слідкуй за своїм морем внизу.' };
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
      ${game === 'twentyone' && myTurn() && !isOver() && opp() ? '<button class="btn go" data-act="bj" data-type="hit">Ще карту</button><button class="btn" data-act="bj" data-type="stand">Досить</button>' : ''}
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
    else if (game === 'corners') why = g.stall ? 'Хтось засидівся вдома після 30 ходів.' : w === 'draw' ? 'Обидва зайняли чужі кути за однакову кількість ходів.' : `Усі шашки в чужому куті за ${g.count[w]} ходів.`;
    else if (game === 'reaction' || game === 'tug' || game === 'stop10') why = `Раунди ${g.wins[S.me]} : ${g.wins[1 - S.me]}.`;
    else if (game === 'twentyone') why = `Раунди ${g.wins[S.me]} : ${g.wins[1 - S.me]}.`;
    else if (game === 'bulls') why = g.oppSecret ? `Число ${n}: ${g.oppSecret}. У тебе ${g.mine.length} ${g.mine.length === 1 ? 'спроба' : g.mine.length < 5 ? 'спроби' : 'спроб'}.` : '';
    else if (game === 'durak' && w === 'draw') why = 'Обидва скинули карти одночасно.';
    const mine = r.rematch[S.me], theirs = r.rematch[1 - S.me];
    const ser = r.series || {}, champ = ser.champion !== null && ser.champion !== undefined;
    const evening = ser.target ? `Рахунок вечора ${r.scores[S.me]} : ${r.scores[1 - S.me]}, граємо до ${ser.target}.` : '';
    let btns;
    if (champ) btns = `<button class="btn go" data-act="table">${ser.champion === S.me ? 'Забрати кубок' : 'До столу'}</button>`;
    else btns = `${ser.mix ? '<button class="btn go" data-act="spin">Далі: рулетка</button>' : ''}
        ${mine ? `<span class="muted">Чекаємо, поки ${n} погодиться</span>` : `<button class="btn ${ser.mix ? '' : 'go'}" data-act="rematch">${theirs ? 'Погнали!' : 'Ще раз'}</button>`}
        <button class="btn ghost" data-act="table">Інша гра</button>`;
    return `<div class="result">
      <div class="stamp ${cls}">${title}</div>
      ${why ? `<p class="why">${why}</p>` : ''}
      ${evening ? `<p class="why">${evening}</p>` : ''}
      ${champ ? `<p class="wait">${ser.champion === S.me ? 'Серію виграно!' : `Серію виграв ${n}`}</p>` : theirs && !mine ? `<p class="wait">${n} хоче реванш</p>` : ''}
      <div class="row">${btns}</div>
    </div>`;
  }

  // ---------- Маскоти ----------
  // Кент-боб: круглий персонаж із чорнильним контуром. Налаштовується колір, обличчя і шапка.
  const MC = ['#FF5B4F', '#4FA3FF', '#FFC83D', '#34D9A6', '#FF7BC5', '#B69CFF', '#FFF1D6', '#FF9447'];
  const MK = 'stroke="#0F0828" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  const FACES = [
    `<circle cx="24" cy="33" r="2.7" fill="#0F0828"/><circle cx="40" cy="33" r="2.7" fill="#0F0828"/><path d="M26.5 40c3.4 4 7.6 4 11 0" fill="none" ${MK}/>`,
    `<path d="M17.5 29h12.5v4.6a3.4 3.4 0 0 1-3.4 3.4h-5.7a3.4 3.4 0 0 1-3.4-3.4zM34 29h12.5v4.6a3.4 3.4 0 0 1-3.4 3.4h-5.7a3.4 3.4 0 0 1-3.4-3.4z" fill="#0F0828"/><path d="M30 30.5h4" ${MK}/><path d="M28 42.5c3.2 1.4 6.2.8 9-2" fill="none" ${MK}/>`,
    `<path d="M20.5 34c2.3 2.2 5 2.2 7 0M36.5 34c2.3 2.2 5 2.2 7 0" fill="none" ${MK}/><circle cx="32" cy="42.5" r="2.2" fill="#0F0828"/>`,
    `<path d="M19.5 27.5l8.5 3.3M44.5 27.5L36 30.8" fill="none" ${MK} stroke-width="2.8"/><circle cx="24.5" cy="34.5" r="2.4" fill="#0F0828"/><circle cx="39.5" cy="34.5" r="2.4" fill="#0F0828"/><path d="M27 44c3.4-3.2 6.6-3.2 10 0" fill="none" ${MK}/>`,
    `<rect x="16.5" y="27" width="31" height="12.5" rx="6.2" fill="#0F0828"/><circle cx="25" cy="33.2" r="2.7" fill="#34D9A6"/><circle cx="39" cy="33.2" r="2.7" fill="#34D9A6"/><path d="M28 45h8" ${MK}/>`,
  ];
  const HATS = [
    '',
    `<path d="M18 19c0-8.6 6-13.6 14-13.6S46 10.4 46 19z" fill="#4FA3FF" ${MK}/><path d="M31 17.6c8.6-2.6 16-2.2 23 1.4-6.6 2.6-14.4 3.4-23 2.2z" fill="#4FA3FF" ${MK}/><circle cx="32" cy="5.6" r="1.8" fill="#FFC83D" ${MK} stroke-width="1.6"/>`,
    `<path d="M19 18.5L20 5l6.6 6.6L32 2.6l5.4 9L44 5l1 13.5z" fill="#FFC83D" ${MK}/><circle cx="32" cy="13.6" r="2" fill="#FF5B4F"/>`,
    `<path d="M16.5 20c0-9.8 6.8-15 15.5-15s15.5 5.2 15.5 15z" fill="#FF5B4F" ${MK}/><rect x="15.5" y="16.6" width="33" height="5.4" rx="2.7" fill="#D9423A" ${MK}/><circle cx="32" cy="4.4" r="3.6" fill="#FFF1D6" ${MK}/>`,
    `<path d="M20.5 18c-5-4.6-5.6-10-3-14.4 2.8 4.4 5.8 7.4 8.6 9.2zM43.5 18c5-4.6 5.6-10 3-14.4-2.8 4.4-5.8 7.4-8.6 9.2z" fill="#FF5B4F" ${MK}/>`,
    `<path d="M12.5 33C12.5 18 20.6 9.5 32 9.5S51.5 18 51.5 33" fill="none" ${MK} stroke-width="3.4"/><rect x="7.5" y="27" width="9" height="14" rx="3.6" fill="#FF7BC5" ${MK}/><rect x="47.5" y="27" width="9" height="14" rx="3.6" fill="#FF7BC5" ${MK}/>`,
    `<path d="M32 13V4.6" ${MK}/><circle cx="32" cy="4.2" r="3.2" fill="#FFC83D" ${MK}/>`,
  ];
  const HAT_NAMES = ['Без шапки', 'Кепка', 'Корона', 'Шапка', 'Ріжки', 'Навушники', 'Антена'];
  const FACE_NAMES = ['Усмішка', 'Окуляри', 'Сонний', 'Сердитий', 'Екран'];
  const COLOR_NAMES = ['Томат', 'Небо', 'Сонце', 'М’ята', 'Жуйка', 'Бузок', 'Крем', 'Апельсин'];
  function mascotSvg(m, cls = '') {
    m = m || { c: 5, f: 0, h: 0 };
    const col = MC[m.c] || MC[5];
    return `<svg class="masc ${cls}" viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="23" cy="55.5" rx="6.2" ry="3.4" fill="#0F0828"/><ellipse cx="41" cy="55.5" rx="6.2" ry="3.4" fill="#0F0828"/>
      <path d="M32 12.5c12.6 0 21 8.8 21 21.6 0 12.8-8.6 21.4-21 21.4s-21-8.6-21-21.4C11 21.3 19.4 12.5 32 12.5z" fill="${col}" ${MK}/>
      <path d="M19.5 24.5c2-4.4 5.6-7 10-7.8" fill="none" stroke="#FFF" stroke-opacity=".55" stroke-width="2.6" stroke-linecap="round"/>
      <circle cx="20.5" cy="40.5" r="3.2" fill="#FF7BC5" opacity=".55"/><circle cx="43.5" cy="40.5" r="3.2" fill="#FF7BC5" opacity=".55"/>
      ${FACES[m.f] || FACES[0]}${HATS[m.h] || ''}
    </svg>`;
  }
  // Свій маскот живе в пам'яті телефона; при першому запуску — випадковий
  let myMascot = store.get('kent.mascot');
  try { myMascot = typeof myMascot === 'string' ? JSON.parse(myMascot) : myMascot; } catch { myMascot = null; }
  if (!myMascot || typeof myMascot.c !== 'number') { myMascot = { c: Math.floor(Math.random() * 8), f: Math.floor(Math.random() * 4), h: Math.floor(Math.random() * 6) }; store.set('kent.mascot', JSON.stringify(myMascot)); }
  function setMascot(part, v) {
    myMascot = { ...myMascot, [part]: v };
    store.set('kent.mascot', JSON.stringify(myMascot));
    if (S.room) send({ t: 'mascot', mascot: myMascot });
    const hero = document.querySelector('.hero .me-masc');
    if (hero) hero.innerHTML = mascotSvg(myMascot);
  }
  function openMascot() {
    document.getElementById('sheet')?.remove();
    const el = document.createElement('div');
    el.id = 'sheet';
    const row = (part, list, names, draw) => `<div class="mrow" role="radiogroup" aria-label="${{ c: 'Колір', f: 'Обличчя', h: 'Шапка' }[part]}">${list.map((_, i) => `<button role="radio" aria-checked="${myMascot[part] === i}" class="mopt ${myMascot[part] === i ? 'on' : ''}" data-mp="${part}" data-mv="${i}" aria-label="${names[i]}">${draw(i)}</button>`).join('')}</div>`;
    const paint = () => {
      el.querySelector('.mprev').innerHTML = mascotSvg(myMascot);
      el.querySelector('.mrows').innerHTML = `
        <h3>Колір</h3>${row('c', MC, COLOR_NAMES, i => `<span class="sw" style="background:${MC[i]}"></span>`)}
        <h3>Обличчя</h3>${row('f', FACES, FACE_NAMES, i => mascotSvg({ ...myMascot, f: i, h: 0 }))}
        <h3>Шапка</h3>${row('h', HATS, HAT_NAMES, i => mascotSvg({ ...myMascot, h: i }))}`;
    };
    el.innerHTML = `<div class="sh-bg"></div>
      <section class="sh masc-sh" role="dialog" aria-modal="true" aria-label="Твій маскот">
        <div class="sh-grab"></div>
        <header><h2>Твій маскот</h2></header>
        <div class="mprev"></div>
        <div class="mrows"></div>
        <button class="btn go" data-sh="close" style="--c:var(--sun)">Готово</button>
      </section>`;
    document.body.appendChild(el);
    paint();
    el.addEventListener('click', e => {
      const o = e.target.closest('[data-mp]');
      if (o) {
        setMascot(o.dataset.mp, +o.dataset.mv);
        paint();
        el.querySelector('.mprev .masc').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18) rotate(-6deg)' }, { transform: 'scale(1)' }], { duration: 360, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        haptic('selectionChanged');
        return;
      }
      if (e.target.closest('[data-sh="close"]') || e.target.classList.contains('sh-bg')) closeHelp();
    });
    el.querySelector('.sh-bg').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    el.querySelector('.sh').animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1.05)' });
    if (tg) tg.BackButton.show();
    haptic('impactOccurred', 'light');
  }

  // ---------- Варіанти правил ----------
  // Улюблені правила кожної гри пам'ятаємо на телефоні; перед стартом — коротке вікно вибору.
  const VARIANTS = {
    durak: [
      { k: 'transfer', label: 'Правила', opts: [[false, 'Підкидний', 'Підкидаєш карти тих самих номіналів, що на столі.'], [true, 'Переводний', 'Поки нічого не побито, можна перевести хід картою того ж номіналу — і відбивається вже суперник.']] },
      { k: 'deck', label: 'Колода', opts: [[36, '36 карт', 'Від шістки до туза — класика.'], [52, '52 карти', 'Від двійки до туза: партія довша, козирів більше.']] },
    ],
    battleship: [
      { k: 'mode', label: 'Режим', opts: [['classic', 'Класика', 'Звичайні постріли по одній клітинці.'], ['arsenal', 'Арсенал', 'Кожному по разу: бомба б’є квадрат 2×2, торпеда йде рядком до першого корабля, радар показує, скільки палуб у квадраті 3×3.']] },
    ],
  };
  let myOpts = store.get('kent.opts');
  try { myOpts = typeof myOpts === 'string' ? JSON.parse(myOpts) : myOpts; } catch { myOpts = null; }
  if (!myOpts || typeof myOpts !== 'object') myOpts = {};
  const optsFor = g => VARIANTS[g] ? Object.fromEntries(VARIANTS[g].map(r => [r.k, myOpts[g] && r.opts.some(o => o[0] === myOpts[g][r.k]) ? myOpts[g][r.k] : r.opts[0][0]])) : undefined;
  const allOpts = () => Object.fromEntries(Object.keys(VARIANTS).map(g => [g, optsFor(g)]));
  // коротка назва варіанта: лише те, що відрізняється від класики
  function variantLabel(g, o) {
    if (!VARIANTS[g] || !o) return '';
    return VARIANTS[g].map(r => { const i = r.opts.findIndex(x => x[0] === o[r.k]); return i > 0 ? r.opts[i][1] : ''; }).filter(Boolean).join(', ');
  }
  function openVariants(game, go) {
    document.getElementById('sheet')?.remove();
    const el = document.createElement('div');
    el.id = 'sheet';
    const paint = () => {
      const o = optsFor(game);
      el.querySelector('.vrows').innerHTML = VARIANTS[game].map(r => {
        const idx = r.opts.findIndex(x => x[0] === o[r.k]);
        return `<h3>${r.label}</h3><div class="seg" role="radiogroup" aria-label="${r.label}" style="--n:${r.opts.length};--idx:${idx}"><span class="pill"></span>${r.opts.map((x, i) => `<button role="radio" aria-checked="${i === idx}" class="${i === idx ? 'on' : ''}" data-vk="${r.k}" data-vi="${i}">${x[1]}</button>`).join('')}</div><p class="vdesc">${r.opts[idx][2]}</p>`;
      }).join('');
    };
    el.innerHTML = `<div class="sh-bg"></div>
      <section class="sh var-sh" role="dialog" aria-modal="true" aria-label="Правила: ${esc(GAMES[game].name)}">
        <div class="sh-grab"></div>
        <header><h2>${esc(GAMES[game].name)}</h2></header>
        <div class="vrows"></div>
        <button class="btn go" data-sh="go" style="--c:var(--sun)">Грати</button>
      </section>`;
    document.body.appendChild(el);
    paint();
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-vk]');
      if (b) {
        const row = VARIANTS[game].find(r => r.k === b.dataset.vk);
        myOpts = { ...myOpts, [game]: { ...optsFor(game), [row.k]: row.opts[+b.dataset.vi][0] } };
        store.set('kent.opts', JSON.stringify(myOpts));
        paint();
        haptic('selectionChanged');
        return;
      }
      if (e.target.closest('[data-sh="go"]')) { closeHelp(); go(optsFor(game)); return; }
      if (e.target.classList.contains('sh-bg')) closeHelp();
    });
    el.querySelector('.sh-bg').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    el.querySelector('.sh').animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1.05)' });
    if (tg) tg.BackButton.show();
    haptic('impactOccurred', 'light');
  }

  // ---------- Стіл на вечір ----------
  // Одне посилання — і граєте скільки завгодно: обираєте гру, рахунок вечора спільний.
  function renderTable() {
    const r = S.room, me = S.me, o = 1 - me, n = esc(oppName());
    const mp = r.players[me], op = r.players[o];
    const ser = r.series || { target: 0, mix: false, champion: null };
    const champ = ser.champion;
    const key = r.id + '|table';
    $app.className = 'table-screen' + (ui.tableKey === key ? '' : ' enter');
    ui.tableKey = key; lastRoomId = null; prev.g = null;
    $app.style.setProperty('--c', 'var(--sun)');
    const seat = (p, i, mine) => p
      ? `<div class="seat ${mine ? 'mine' : ''} ${!p.online ? 'off' : ''} ${champ === i ? 'champ' : champ !== null ? 'lost' : ''}">
          <button class="seat-masc" ${mine ? 'data-act="mascot" aria-label="Змінити маскота"' : 'tabindex="-1" aria-hidden="true"'}>${mascotSvg(mine ? myMascot : p.mascot)}${champ === i ? `<span class="champ-crown">${ICON.crown}</span>` : ''}</button>
          <span class="seat-nm">${mine ? 'Ти' : esc(p.name)}</span>
          ${!mine && !p.online && !p.bot ? '<span class="seat-st">не в мережі</span>' : ''}
        </div>`
      : `<div class="seat empty"><div class="seat-masc ghost-seat"><span>?</span></div><span class="seat-nm">Тут сяде кент</span></div>`;
    const target = ser.target ? `<span class="goal">граємо до ${ser.target}</span>` : '<span class="goal">вільна гра</span>';
    let center;
    if (champ !== null) {
      const iWon = champ === me;
      center = `<div class="champ-card ${iWon ? 'win' : 'lose'}"><h2>${iWon ? 'Ти — чемпіон вечора!' : `${n} — чемпіон вечора`}</h2>
        <p>Рахунок ${r.scores[me]} : ${r.scores[o]}. Реванш?</p><button class="btn go" data-act="new-series">Нова серія</button></div>`;
    } else if (!op) {
      center = `<div class="invite-card"><h2>Клич кента за стіл</h2><p>Одне посилання на весь вечір: ігри обираєте вже тут, нових посилань не треба.</p>
        <div class="code" aria-label="Код столу ${esc(r.id)}">${[...r.id].map(ch => `<span>${esc(ch)}</span>`).join('')}</div>
        <div class="row"><button class="btn go" data-act="share">Покликати кента</button><button class="btn ghost" data-act="copy">Скопіювати посилання</button></div></div>`;
    } else if (r.proposal) {
      const g = GAMES[r.proposal.game], vl = variantLabel(r.proposal.game, r.proposal.opts);
      const gname = esc(g.name) + (vl ? ` <span class="vl">(${esc(vl.toLowerCase())})</span>` : '');
      center = r.proposal.by === me
        ? `<div class="bubble mine"><p>Ти пропонуєш <b>${gname}</b>. Чекаємо, що скаже ${n}.</p><button class="btn ghost" data-act="decline">Скасувати</button></div>`
        : `<div class="bubble theirs" style="--c:${g.color}"><p>${n} хоче зіграти в <b>${gname}</b></p><div class="row"><button class="btn go" data-act="accept">Граємо</button><button class="btn ghost" data-act="decline">Іншу гру</button></div></div>`;
    } else center = '';
    const canPick = !!op && champ === null;
    const T = [[0, 'Вільна'], [3, 'До 3'], [5, 'До 5'], [7, 'До 7']];
    const tIdx = Math.max(0, T.findIndex(t => t[0] === ser.target));
    const hist = (r.history || []).map(h => `<span class="hchip ${h.w === 'draw' ? 'd' : h.w === me ? 'w' : 'l'}" title="${esc(GAMES[h.g]?.name || '')}">${esc(GAMES[h.g]?.name || '')}</span>`).join('');
    $app.innerHTML = `
      <div class="top">
        <button class="back" data-act="home">${BACK}<span class="back-t">Меню</span></button>
        <span class="top-r"><button class="helpbtn snd ${sfx.on ? '' : 'off'}" data-act="sound" aria-label="Звук" aria-pressed="${sfx.on}">${ICON.sound}</button><span class="gamechip" style="--c:var(--sun)">Стіл ${esc(r.id)}</span></span>
      </div>
      <section class="board-tablo" aria-label="Рахунок вечора">
        ${seat(mp, me, true)}
        <div class="tablo-score"><div class="score big"><b data-s="me">${r.scores[me]}</b><i>:</i><b data-s="opp">${r.scores[o]}</b></div>${target}</div>
        ${seat(op, o, false)}
      </section>
      ${center}
      ${champ === null ? `<section class="series">
        <div class="seg target" role="radiogroup" aria-label="До скількох перемог" style="--n:4;--idx:${tIdx}">
          <span class="pill" aria-hidden="true"></span>
          ${T.map(([v, nm]) => `<button role="radio" aria-checked="${ser.target === v}" class="${ser.target === v ? 'on' : ''}" data-act="target" data-v="${v}">${nm}</button>`).join('')}
        </div>
        <button class="mixbtn ${ser.mix ? 'on' : ''}" data-act="mix" aria-pressed="${ser.mix}"><span class="sw-dot"></span>Мікс: гру обирає рулетка</button>
      </section>` : ''}
      ${canPick && ser.mix && !r.proposal ? '<button class="btn go spinbtn" data-act="spin">Крутити рулетку</button>' : ''}
      ${canPick ? `<h3 class="pick-h">${ser.mix ? 'Або обери сам' : 'У що граємо?'}</h3>
      <ul class="games mini">${Object.entries(GAMES).map(([k, g], i) => `<li style="--i:${i}"><button class="tile ${r.proposal && r.proposal.game === k ? 'proposed' : ''}" style="--tc:${g.color}" data-act="pick" data-game="${k}">${g.art}<span class="tname">${g.name}</span></button></li>`).join('')}</ul>` : ''}
      ${hist ? `<section class="hist"><h3>Партії вечора</h3><div class="hchips">${hist}</div></section>` : ''}`;
  }

  // «Мікс»: перед грою — рулетка з назвами ігор, що зупиняється на випадковій
  function showRoulette(game, done) {
    const keys = Object.keys(GAMES);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const items = Array.from({ length: 16 }, (_, i) => keys[(i * 7 + Math.floor(Math.random() * keys.length)) % keys.length]).filter(k => k !== game);
    items.push(game);
    const el = document.createElement('div');
    el.className = 'roulette';
    el.innerHTML = `<div class="rl-win"><div class="rl-reel">${items.map(k => `<div class="rl-item" style="--tc:${GAMES[k].color}">${GAMES[k].art}<span>${GAMES[k].name}</span></div>`).join('')}</div></div><p class="rl-cap">Рулетка обирає гру…</p>`;
    document.body.appendChild(el);
    const H = 84, reel = el.querySelector('.rl-reel'), last = items.length - 1;
    const dur = reduce ? 1 : 1700;
    el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, fill: 'both' });
    reel.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${-last * H}px)` }], { duration: dur, easing: 'cubic-bezier(.12,.75,.2,1)', fill: 'forwards' });
    sfx.play && sfx.play('turn');
    setTimeout(() => {
      el.querySelector('.rl-cap').textContent = `Граємо в «${GAMES[game].name}»!`;
      el.querySelector('.rl-win').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.08)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      haptic('impactOccurred', 'heavy');
    }, dur);
    setTimeout(() => {
      // спершу позначаємо «закривається», щоб гра намалювалась одразу, а затемнення прибираємо таймером
      // (не onfinish — у фоновій вкладці анімація може не дограти, і шар завис би поверх гри)
      el.classList.add('closing');
      el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: 'forwards' });
      setTimeout(() => el.remove(), 220);
      done();
    }, dur + (reduce ? 300 : 650));
  }

  // ---------- Хрестики-нолики ----------
  const X_SVG = '<svg viewBox="0 0 100 100" class="x"><path d="M22 22L78 78"/><path d="M78 22L22 78"/></svg>';
  const O_SVG = '<svg viewBox="0 0 100 100" class="o"><circle cx="50" cy="50" r="31"/></svg>';
  function renderTTT() {
    const g = S.g, pb = prev.g && prev.g.board;
    const lineArr = g.line || [], line = new Set(lineArr);
    let strike = '';
    if (lineArr.length === 3) {
      const P = i => [(i % 3) * 100 + 50, Math.floor(i / 3) * 100 + 50];
      const [x1, y1] = P(lineArr[0]), [x2, y2] = P(lineArr[2]);
      const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ex = dx / L * 38, ey = dy / L * 38;
      strike = `<svg class="strike ${ui.endedNow ? 'draw' : ''}" viewBox="0 0 300 300" aria-hidden="true"><line x1="${x1 - ex}" y1="${y1 - ey}" x2="${x2 + ex}" y2="${y2 + ey}" pathLength="100"/></svg>`;
    }
    return `<div class="ttt">${g.board.map((v, i) => {
      const isNew = pb && pb[i] === null && v !== null;
      const mark = v === null ? '' : g.marks[v] === 'X' ? X_SVG : O_SVG;
      const cls = ['cell', v === null ? 'empty' : '', myTurn() ? 'can' : '', line.has(i) ? 'win' : '', line.has(i) && ui.endedNow ? 'winpop' : '', isNew ? 'fresh' : ''].join(' ');
      return `<button class="${cls}" style="--i:${lineArr.indexOf(i)};${isNew ? optStyle('t' + i) : ''}" data-act="ttt" data-i="${i}" aria-label="Клітинка ${i + 1}${v === null ? '' : g.marks[v] === 'X' ? ', хрестик' : ', нолик'}">${mark}</button>`;
    }).join('')}${strike}</div>`;
  }

  // ---------- Шахи ----------
  // Власні мінімалістичні фігури (SVG) — однакові на всіх телефонах, на відміну від символів ♞♛.
  // Прості геометричні силуети на спільній основі; деталь (очко коня, проріз слона) — контрастним кольором.
  const PIECE_PATH = {
    p: '<path class="pf" d="M14 31c.4-5.2 2.4-8.6 6-9.4 3.6.8 5.6 4.2 6 9.4z"/><circle class="pf" cx="20" cy="15.2" r="5.6"/>',
    r: '<path class="pf" d="M11.5 7.5h4v3h2.75v-3h3.5v3h2.75v-3h4V16H11.5z"/><path class="pf" d="M13.5 16h13v15h-13z"/>',
    b: '<path class="pf" d="M20 6.5c6 4.3 7.8 11.6 4.6 16.5L26.5 31h-13l1.9-8c-3.2-4.9-1.4-12.2 4.6-16.5z"/><circle class="pf" cx="20" cy="5" r="2.2"/><path class="pd" d="M22.6 11.8l-4.4 5"/>',
    n: '<path class="pf" d="M13 31l1.2-7.6-3.6-3c-1.2-1-1.3-3.1-.1-4.3l5.8-6.4 1.6-5 3.6 3.9c5.4 1.1 8.7 5.6 8.4 12.6L29 31z"/><circle class="pe" cx="17.6" cy="13.4" r="1.5"/>',
    q: '<path class="pf" d="M13 31l-2.2-17 5.4 6.4L20 10.6l3.8 9.8 5.4-6.4L27 31z"/><circle class="pf" cx="10.6" cy="11.6" r="2.3"/><circle class="pf" cx="20" cy="8.2" r="2.3"/><circle class="pf" cx="29.4" cy="11.6" r="2.3"/>',
    k: '<path class="pf" d="M13 31c.2-5.6-.8-10.4 1.4-14.6h11.2c2.2 4.2 1.2 9 1.4 14.6z"/><path class="pf" d="M15 13h10v3.4H15z"/><path class="pf" d="M18.6 2.4h2.8v3h3v2.8h-3V13h-2.8V8.2h-3V5.4h3z"/>',
  };
  const pieceSvg = (color, t) => `<svg viewBox="0 0 40 40" aria-hidden="true">${PIECE_PATH[t]}<rect class="pf" x="9.5" y="30.6" width="21" height="5" rx="2.5"/></svg>`;
  const pieceHtml = (color, t, attrs = '') => `<span class="piece ${color} pk-${t}" ${attrs}>${pieceSvg(color, t)}</span>`;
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
      html += `<button class="${cls}" data-act="chess" data-sq="${sq}" aria-label="${sq}">${p ? pieceHtml(p[0], p[1], `data-pk="${sq}"`) : ''}${coord}</button>`;
    }
    return `<div class="tray chess"><div class="board">${html}</div></div>
      <p class="moves">${g.history.length ? 'Останні ходи: ' + esc(g.history.join(' ')) : ''}</p>`;
  }
  function promoBox() {
    const c = S.me === S.g.white ? 'w' : 'b';
    return `<div class="promo"><div><h3>На кого міняємо пішака?</h3>
      ${['q', 'r', 'b', 'n'].map(p => `<button data-act="promo" data-p="${p}" aria-label="${{ q: 'Ферзь', r: 'Тура', b: 'Слон', n: 'Кінь' }[p]}">${pieceHtml(c, p)}</button>`).join('')}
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
        premove($app.querySelector(`[data-pk="${ui.sel}"]`), $app.querySelector(`[data-sq="${sq}"]`));
        send({ t: 'move', a: { from: ui.sel, to: sq } }); haptic('impactOccurred', 'light'); ui.sel = null; return;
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
      if (m) { premove($app.querySelector(`[data-pk="${ui.sel}"]`), $app.querySelector(`[data-k="${k}"]`)); send({ t: 'move', a: { from: ui.sel.split(',').map(Number), to: m.to } }); haptic('impactOccurred', m.cap ? 'medium' : 'light'); ui.sel = null; return; }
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
    const winArr = (g.line || []).map(x => x.join(',')), win = new Set(winArr);
    let cols = '';
    for (let c = 0; c < 7; c++) {
      let holes = '';
      for (let r = 0; r < 6; r++) {
        const v = g.b[r][c];
        const drop = isNew && g.last[0] === r && g.last[1] === c;
        holes += `<span class="hole">${v === null ? '' : `<span class="disc4 ${v === g.first ? 'p0' : 'p1'} ${win.has(r + ',' + c) ? 'win' : ''} ${win.has(r + ',' + c) && ui.endedNow ? 'winpop' : ''} ${drop ? 'drop' : ''}" style="--d:${r + 1};--i:${winArr.indexOf(r + ',' + c)};${drop ? optStyle('c' + r + ',' + c) : ''}"></span>`}</span>`;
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
    const flipped = new Set(isNew && prev.g ? (g.flipped || []).map(x => x.join(',')) : []);
    let html = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
      const k = r + ',' + c, v = g.b[r][c];
      const last = g.last && g.last[0] === r && g.last[1] === c;
      const dist = g.last ? Math.max(Math.abs(g.last[0] - r), Math.abs(g.last[1] - c)) : 0;
      const fl = flipped.has(k) ? ` style="--fd:${120 + dist * 90}ms;--from:${v === 0 ? 'var(--cream)' : 'var(--ink)'}"` : '';
      html += `<button class="sq ${hints.has(k) ? 'hint' : ''} ${last ? 'last' : ''}" data-act="rv" data-r="${r}" data-c="${c}" aria-label="${k}">${v === null ? '' : `<span class="disc c${v} ${flipped.has(k) ? 'flip' : ''} ${last && isNew && prev.g ? 'placed' : ''}"${fl || (last && isNew ? ` style="${optStyle('r' + k)}"` : '')}></span>`}</button>`;
    }
    return `<div class="tray reversi"><div class="board">${html}</div></div>`;
  }

  // ---------- Куточки ----------
  function renderCorners() {
    const g = S.g, me = S.me, N = 8, flip = me === 1;
    const mineTurn = myTurn() && !isOver();
    if (!mineTurn) ui.sel = null;
    if (ui.sel && !g.moves[ui.sel]) ui.sel = null;
    const targets = new Set(ui.sel ? g.moves[ui.sel] : []);
    const inHome = (seat, r, c) => seat === 0 ? r >= 5 && c <= 2 : r <= 2 && c >= 5;
    const last = g.last, isNew = prev.g && prev.g !== g && fresh_(prev.g.last, last);
    const pathSet = new Set(last ? last.path.map(p => p.join(',')) : []);
    let html = '';
    for (let dr = 0; dr < N; dr++) for (let dc = 0; dc < N; dc++) {
      const r = flip ? N - 1 - dr : dr, c = flip ? N - 1 - dc : dc, k = r + ',' + c, v = g.b[r][c];
      const zone = inHome(1 - me, r, c) ? 'goal' : inHome(me, r, c) ? 'home' : '';
      const end = last && last.path[last.path.length - 1].join(',') === k;
      const cls = ['sq', (r + c) % 2 ? 'dark' : '', zone, ui.sel === k ? 'sel' : '', targets.has(k) ? 'target' : '', mineTurn && g.moves[k] ? 'can' : '', last && pathSet.has(k) && !end ? 'trail' : ''].join(' ');
      html += `<button class="${cls}" data-act="cn" data-k="${k}" aria-label="${k}">${v !== null ? `<span class="cn-pc s${v} ${end && isNew ? 'arrive' : ''}" data-cn="${k}"></span>` : ''}</button>`;
    }
    return `<div class="tray corners"><div class="board">${html}</div></div>`;
  }
  // шашка проходить свій шлях клітинка за клітинкою
  function cornersFx() {
    const g = S.g, l = g.last;
    if (!l || !prev.g || !fresh_(prev.g.last, l)) return;
    const end = l.path[l.path.length - 1].join(','), pc = $app.querySelector(`[data-cn="${end}"]`);
    if (!pc) return;
    const cellOf = k => $app.querySelector(`.corners [data-k="${k}"]`)?.getBoundingClientRect();
    const e = cellOf(end); if (!e) return;
    const frames = l.path.map(p => { const b = cellOf(p.join(',')); return { transform: `translate(${b.left - e.left}px, ${b.top - e.top}px)${p === l.path[0] || p === l.path[l.path.length - 1] ? '' : ' scale(1.18)'}` }; });
    pc.animate(frames, { duration: Math.min(900, 200 + 170 * (l.path.length - 1)), easing: 'cubic-bezier(.45,.05,.35,1)' });
    haptic('impactOccurred', 'light');
  }

  // ---------- Стоп на 10 ----------
  const ST = { key: null, t0: 0, mine: null, raf: 0 };
  function renderStop10() {
    const g = S.g, n = esc(oppName()), lr = g.lastRound;
    const key = S.room.id + ':' + g.run;
    if (g.phase === 'run' && ST.key !== key) { ST.key = key; ST.t0 = performance.now(); ST.mine = null; }
    if (g.phase !== 'run') ST.mine = null;
    const pips = s => Array.from({ length: g.to }, (_, i) => `<i class="${i < g.wins[s] ? 'on' : ''}"></i>`).join('');
    const fmt = v => v === null ? '—' : (v / 1000).toFixed(2).replace('.', ',') + ' с';
    let big = '', small = '';
    if (g.phase === 'ready') { big = 'Приготуйся'; small = 'Секундомір зараз стартує'; }
    else if (g.phase === 'run') { big = ST.mine !== null ? fmt(ST.mine) : '0,00'; small = ST.mine !== null ? (g.ms[1 - S.me] !== null ? `${n} теж зупинив` : `Чекаємо ${n}`) : 'Тисни, коли буде рівно 10'; }
    else if (lr) {
      const d = s => lr.ms[s] === null ? 'не зупинив' : `${fmt(lr.ms[s])} (${lr.ms[s] >= 10000 ? '+' : '−'}${(Math.abs(lr.ms[s] - 10000) / 1000).toFixed(2).replace('.', ',')})`;
      big = lr.w === 'draw' ? 'Нічия' : lr.w === S.me ? 'Твій раунд!' : `Раунд у ${n}`;
      small = `Ти: ${d(S.me)}<br>${n}: ${d(1 - S.me)}`;
    }
    if (!ST.raf) ST.raf = requestAnimationFrame(stopTick);
    return `<div class="rx">
      <div class="dp-head"><span class="dp-w me">${pips(S.me)}</span><b>Раунд ${g.round}</b><span class="dp-w op">${pips(1 - S.me)}</span></div>
      <button class="rx-pad st-pad ph-${g.phase} ${g.phase === 'run' && ST.mine !== null ? 'tapped' : ''} ${lr && g.phase === 'pause' ? (lr.w === S.me ? 'won' : lr.w === 'draw' ? '' : 'lost') : ''}" data-st="1"><b class="st-time ${g.phase === 'run' ? 'num' : ''}">${big}</b><span>${small}</span></button>
    </div>`;
  }
  function stopTick() {
    ST.raf = 0;
    if (!S.room || S.room.game !== 'stop10' || !S.g) return;
    const el = $app.querySelector('.st-time');
    if (el && S.g.phase === 'run' && ST.mine === null) {
      const t = performance.now() - ST.t0;
      el.textContent = t < 3000 ? (t / 1000).toFixed(2).replace('.', ',') : '?,??';
      el.classList.toggle('hidden', t >= 3000);
    }
    ST.raf = requestAnimationFrame(stopTick);
  }
  $app.addEventListener('pointerdown', e => {
    if (!e.target.closest('.st-pad') || !S.room || S.room.game !== 'stop10' || isOver()) return;
    e.preventDefault();
    if (S.g.phase !== 'run' || ST.mine !== null) return;
    ST.mine = Math.round(performance.now() - ST.t0);
    send({ t: 'move', a: { type: 'stop', ms: ST.mine } });
    haptic('impactOccurred', 'medium');
    const pad = $app.querySelector('.st-pad'); if (pad) { pad.classList.add('tapped'); pad.querySelector('.st-time').textContent = '…'; pad.querySelector('span').textContent = 'Зупинив! Чекаємо результат'; }
  });

  // ---------- Реакція ----------
  // Час міряє сам телефон: від миті, коли намалював зелене, до дотику. Тому мережа не заважає.
  const RX = { goKey: null, goT: 0, tapped: null };
  function renderReaction() {
    const g = S.g, n = esc(oppName()), lr = g.lastRound;
    const goKey = S.room.id + ':' + g.go;
    if (g.phase === 'go' && RX.goKey !== goKey) { RX.goKey = goKey; RX.goT = performance.now(); RX.tapped = null; haptic('impactOccurred', 'heavy'); }
    if (g.phase !== 'go') RX.tapped = null;
    const pips = s => Array.from({ length: g.to }, (_, i) => `<i class="${i < g.wins[s] ? 'on' : ''}"></i>`).join('');
    const fmt = (s) => lr.early[s] ? 'фальстарт' : lr.ms[s] === null ? 'не натиснув' : lr.ms[s] + ' мс';
    let big = '', small = '';
    if (g.phase === 'ready') { big = 'Приготуйся'; small = 'Палець над екраном'; }
    else if (g.phase === 'wait') { big = 'Чекай…'; small = 'Тисни, коли стане зеленим'; }
    else if (g.phase === 'go') { big = RX.tapped !== null ? `${RX.tapped} мс` : 'Тисни!'; small = RX.tapped !== null ? (g.ms[1 - S.me] !== null ? `${n} теж натиснув` : `Чекаємо ${n}`) : ''; }
    else if (lr) {
      big = lr.w === 'draw' ? 'Нічия' : lr.w === S.me ? 'Твій раунд!' : `Раунд у ${n}`;
      small = `Ти: ${fmt(S.me)}. ${n}: ${fmt(1 - S.me)}`;
    }
    return `<div class="rx">
      <div class="dp-head"><span class="dp-w me">${pips(S.me)}</span><b>Раунд ${g.round}</b><span class="dp-w op">${pips(1 - S.me)}</span></div>
      <button class="rx-pad ph-${g.phase} ${g.phase === 'go' && RX.tapped !== null ? 'tapped' : ''} ${lr && g.phase === 'pause' ? (lr.w === S.me ? 'won' : lr.w === 'draw' ? '' : 'lost') : ''}" data-rx="1" aria-label="${big}"><b>${big}</b><span>${small}</span></button>
    </div>`;
  }
  $app.addEventListener('pointerdown', e => {
    if (!e.target.closest('.rx-pad') || !S.room || S.room.game !== 'reaction' || isOver()) return;
    e.preventDefault();
    const g = S.g;
    if (g.phase === 'wait') { send({ t: 'move', a: { type: 'tap', ms: 0 } }); haptic('notificationOccurred', 'error'); return; }
    if (g.phase !== 'go' || RX.tapped !== null) return;
    RX.tapped = Math.round(performance.now() - RX.goT);
    send({ t: 'move', a: { type: 'tap', ms: RX.tapped } });
    haptic('impactOccurred', 'medium');
    const pad = $app.querySelector('.rx-pad');
    if (pad) { pad.querySelector('b').textContent = RX.tapped + ' мс'; pad.classList.add('tapped'); }
  });

  // ---------- Канат ----------
  const TUG = { f: null };
  function tugFrame(fr) {
    TUG.f = fr;
    const knot = $app.querySelector('.tug-knot'), cnt = $app.querySelector('.tug-count');
    if (!knot || !S.g) return;
    const p = (S.me === 0 ? fr.pos : -fr.pos) / S.g.pull; // >0 — до мене
    knot.style.setProperty('--p', p);
    $app.querySelector('.tug-rope')?.style.setProperty('--p', p);
    if (cnt) cnt.textContent = fr.ph === 'count' ? Math.max(1, Math.ceil(3 - fr.t)) : '';
    const btn = $app.querySelector('.tug-btn');
    if (btn) btn.disabled = fr.ph !== 'play';
  }
  function renderTug() {
    const g = S.g, n = esc(oppName()), lr = g.lastRound;
    const pos = TUG.f && TUG.f.ph === g.phase ? TUG.f.pos : g.pos;
    const p = (S.me === 0 ? pos : -pos) / g.pull;
    const pips = s => Array.from({ length: g.to }, (_, i) => `<i class="${i < g.wins[s] ? 'on' : ''}"></i>`).join('');
    const note = g.phase === 'pause' && lr ? (lr.w === S.me ? 'Перетягнув!' : `${n} перетягнув`) : g.phase === 'count' ? 'Приготуйся…' : '';
    return `<div class="tug">
      <div class="dp-head"><span class="dp-w me">${pips(S.me)}</span><b>Раунд ${g.round}</b><span class="dp-w op">${pips(1 - S.me)}</span></div>
      <div class="tug-field" style="--p:${p}">
        <span class="tug-side me">Ти</span>
        <div class="tug-rope" style="--p:${p}"><i class="tug-line me"></i><i class="tug-line mid"></i><i class="tug-line op"></i><span class="tug-knot" style="--p:${p}"></span></div>
        <span class="tug-side op">${n}</span>
        <b class="tug-count">${g.phase === 'count' ? 3 : ''}</b>
      </div>
      <p class="tug-note">${note}</p>
      <button class="tug-btn" data-tug="1" ${g.phase === 'play' ? '' : 'disabled'}>Тягни!</button>
    </div>`;
  }
  $app.addEventListener('pointerdown', e => {
    const b = e.target.closest('.tug-btn');
    if (!b || b.disabled || !S.room || S.room.game !== 'tug' || isOver()) return;
    e.preventDefault();
    send({ t: 'rt' });
    haptic('impactOccurred', 'light');
    b.animate([{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 120 });
  });

  // ---------- 21 (очко) ----------
  function renderBJ() {
    const g = S.g, n = esc(oppName()), lr = g.lastRound;
    const fresh = prev.g && prev.g !== g;
    const newCard = fresh && g.last && g.last.type === 'hit' && fresh_(prev.g.last, g.last);
    const dealt = fresh && lr && fresh_(prev.g.lastRound, lr); // почався новий раунд — роздача
    const mine = g.hand.map((c, i) => cardHtml(c, `${(newCard && g.last.seat === S.me && i === g.hand.length - 1) || (dealt && i < 2) ? 'bj-in' : ''}`, `style="--i:${dealt ? i * 2 : 0}" tabindex="-1"`)).join('');
    const theirs = Array.from({ length: g.oppCount }, (_, i) => `<span class="card back ${(newCard && g.last.seat !== S.me && i === g.oppCount - 1) || (dealt && i < 2) ? 'bj-in' : ''}" style="--i:${dealt ? i * 2 + 1 : 0}"></span>`).join('');
    // минулий раунд — відкриті карти обох
    let reveal = '';
    if (lr && lr.round === g.round - 1 || (isOver() && lr)) {
      const side = s => `<div class="bj-rv ${lr.w === s ? 'won' : ''}"><span>${s === S.me ? 'Ти' : n}: ${lr.golden[s] ? 'золоте очко' : lr.totals[s]}${!lr.golden[s] && lr.totals[s] > 21 ? ' — перебір' : ''}</span><div class="bj-mini">${lr.hands[s].map(c => cardHtml(c, 'mini', 'tabindex="-1"')).join('')}</div></div>`;
      const both = !lr.golden[0] && !lr.golden[1] && lr.totals[0] > 21 && lr.totals[1] > 21;
      reveal = `<div class="bj-reveal ${dealt ? 'pop' : ''}"><b>Раунд ${lr.round}: ${both ? 'обидва перебрали — нічия' : lr.w === 'draw' ? 'порівну — нічия' : lr.w === S.me ? 'твій' : 'у ' + n}</b>${side(1 - S.me)}${side(S.me)}</div>`;
    }
    const pips = s => Array.from({ length: g.to }, (_, i) => `<i class="${i < g.wins[s] ? 'on' : ''}"></i>`).join('');
    return `<div class="felt bj">
      <div class="dp-head"><span class="dp-w me">${pips(S.me)}</span><b>Раунд ${g.round}</b><span class="dp-w op">${pips(1 - S.me)}</span></div>
      <div class="bj-row op"><div class="bj-cards">${theirs}</div><span class="bj-tag">${g.oppDone ? 'зупинився' : g.turn === 1 - S.me ? 'бере…' : ''}</span></div>
      ${reveal}
      <div class="bj-row me ${g.total > 21 ? 'busted' : ''} ${newCard && g.last.seat === S.me && g.total > 21 ? 'bust-now' : ''}"><div class="bj-cards">${mine}</div>${g.total > 21 ? '<span class="bj-stamp bust">Перебір!</span>' : g.golden ? '<span class="bj-stamp gold">Золоте очко!</span>' : g.total === 21 ? '<span class="bj-stamp gold">21!</span>' : ''}<span class="bj-total ${g.total > 21 ? 'bust' : g.total === 21 || g.golden ? 'hit21' : ''}">${g.golden ? 'Т+Т' : g.total}</span></div>
    </div>`;
  }

  // ---------- Бики і корови ----------
  function renderBulls() {
    const g = S.g, n = esc(oppName()), mine = myTurn() && !isOver();
    const typing = (g.phase === 'setup' && !g.ready) || (g.phase === 'play' && mine);
    if (!typing) ui.bcIn = '';
    const inp = ui.bcIn || '';
    const slots = Array.from({ length: 4 }, (_, i) => `<span class="bc-slot ${inp[i] ? 'on' : ''} ${i === inp.length && typing ? 'cur' : ''}">${inp[i] || ''}</span>`).join('');
    const keys = typing ? `<div class="bc-pad">${'1234567890'.split('').map(k => `<button class="bc-key" data-act="bc-key" data-k="${k}" ${inp.includes(k) || inp.length >= 4 ? 'disabled' : ''}>${k}</button>`).join('')}<button class="bc-key del" data-act="bc-del" aria-label="Стерти" ${inp ? '' : 'disabled'}>⌫</button>
      <button class="btn go bc-ok" data-act="bc-ok" ${inp.length === 4 ? '' : 'disabled'}>${g.phase === 'setup' ? 'Загадати' : 'Перевірити'}</button>
      ${g.phase === 'setup' ? '<button class="btn bc-rand" data-act="bc-rand">Навмання</button>' : ''}</div>` : '';
    const row = x => `<li class="${x.b === 4 ? 'win' : ''}"><span class="bc-g">${x.g}</span><span class="bc-b" aria-label="биків ${x.b}">${x.b}</span><span class="bc-k" aria-label="корів ${x.k}">${x.k}</span></li>`;
    const list = (arr, title, empty) => `<div class="bc-col"><h4>${title}</h4><ul>${arr.length ? arr.map(row).reverse().join('') : `<li class="empty">${empty}</li>`}</ul></div>`;
    const fresh = prev.g && prev.g !== g && g.last && fresh_(prev.g.last, g.last);
    return `<div class="bc">
      ${g.mySecret ? `<div class="bc-secret">Твоє число <b>${g.mySecret.split('').map(d => `<i>${d}</i>`).join('')}</b>${g.oppSecret ? ` · у ${n} <b>${g.oppSecret.split('').map(d => `<i>${d}</i>`).join('')}</b>` : ''}</div>` : ''}
      ${typing ? `<div class="bc-in">${slots}</div>${keys}` : ''}
      ${g.phase !== 'setup' ? `<div class="bc-legend"><span><span class="bc-b">Б</span> бик: цифра на своєму місці</span><span><span class="bc-k">К</span> корова: є, але деінде</span></div>
      <div class="bc-cols ${fresh ? 'fresh-' + (g.last.seat === S.me ? 'me' : 'op') : ''}">${list(g.mine, 'Мої спроби', 'Ще не вгадував')}${list(g.theirs, `Спроби ${n}`, 'Ще не вгадував')}</div>` : ''}
    </div>`;
  }
  function bullsKey(d) {
    const g = S.g;
    if (d.act === 'bc-key' && (ui.bcIn || '').length < 4 && !(ui.bcIn || '').includes(d.k)) ui.bcIn = (ui.bcIn || '') + d.k;
    else if (d.act === 'bc-del') ui.bcIn = (ui.bcIn || '').slice(0, -1);
    else if (d.act === 'bc-rand') { ui.bcIn = ''; mv({ type: 'secret', code: 'random' }); return; }
    else if (d.act === 'bc-ok' && (ui.bcIn || '').length === 4) {
      const code = ui.bcIn; ui.bcIn = '';
      if (g.phase === 'setup') mv({ type: 'secret', code });
      else if (g.mine.some(x => x.g === code)) { toast('Це число ти вже пробував'); ui.bcIn = code; }
      else mv({ type: 'guess', code }, 'medium');
      if (ui.bcIn) render();
      return;
    }
    haptic('selectionChanged');
    render();
  }

  // ---------- Аерохокей ----------
  // Сервер шле кадри ~30 разів/с; малюємо з невеликою затримкою і плавно між двома кадрами.
  // Свою биту малюємо одразу під пальцем — так немає відчуття «гуми».
  const AH = { frames: [], target: null, lastSend: 0, raf: 0, flash: 0, flashBy: -1, hitT: 0, rtt: 0 };
  // пінг раз на 2 с, поки йде гра наживо: шайбу малюємо там, де вона буде, коли наш рух дійде до сервера
  setInterval(() => { if (S.room && S.g && S.g.realtime && !isOver() && wsReady) send({ t: 'ping', c: performance.now() }); }, 2000);
  function ahFrame(fr) {
    if (!S.room || S.room.game !== 'airhockey') return;
    AH.frames.push({ t: performance.now(), f: fr });
    if (AH.frames.length > 4) AH.frames.shift();
    for (const e of fr.e || []) {
      if (e[0] === 'hit' && e[1] === S.me) { haptic('impactOccurred', e[2] > 0.5 ? 'medium' : 'light'); sfx.play('card'); AH.hitT = performance.now(); }
      if (e[0] === 'goal') { AH.flash = performance.now(); AH.flashBy = e[1]; haptic('notificationOccurred', e[1] === S.me ? 'success' : 'error'); sfx.play && sfx.play(e[1] === S.me ? 'win' : 'turn'); }
    }
    if (!AH.raf) AH.raf = requestAnimationFrame(ahDraw);
  }
  // таблиця ↔ екран: другий гравець бачить стіл перевернутим, свої ворота завжди внизу
  const ahFlip = (x, y, g) => (S.me === 1 ? [g.W - x, g.H - y] : [x, y]);
  function renderAirHockey() {
    const g = S.g;
    if (!AH.frames.length) AH.frames.push({ t: performance.now(), f: { p: g.p, m: g.m, ph: g.ph, u: g.u } });
    if (!AH.raf) AH.raf = requestAnimationFrame(ahDraw);
    return `<div class="ah-wrap"><canvas class="ah" aria-label="Стіл для аерохокею: тягни биту пальцем"></canvas></div>`;
  }
  function ahSize(cv) {
    const g = S.g, wrap = cv.parentElement;
    const maxW = wrap.clientWidth, maxH = Math.max(320, innerHeight - wrap.getBoundingClientRect().top - 90);
    const w = Math.floor(Math.min(maxW, maxH / (g.H / g.W))), h = Math.floor(w * g.H / g.W), dpr = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== w * dpr) { cv.width = w * dpr; cv.height = h * dpr; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    return { w, h, dpr };
  }
  function ahState() {
    // інтерполяція між двома останніми кадрами з затримкою ~45 мс
    const fs_ = AH.frames, now = performance.now() - 45;
    if (fs_.length < 2) return fs_[0] && fs_[0].f;
    let a = fs_[0], b = fs_[1];
    for (let i = 0; i < fs_.length - 1; i++) if (fs_[i + 1].t >= now) { a = fs_[i]; b = fs_[i + 1]; break; } else { a = fs_[i]; b = fs_[i + 1]; }
    const k = Math.max(0, Math.min(1.25, (now - a.t) / Math.max(1, b.t - a.t)));
    const L = (u, v) => u + (v - u) * k;
    // шайба: телефон сам рахує її рух (з бортами й ударом твоєю битою) і плавно підтягує до сервера —
    // без стрибків, коли кадри приходять нерівно, і без «прольоту» крізь биту до підтвердження удару
    const lf = fs_[fs_.length - 1], g = S.g;
    let pp = [L(a.f.p[0], b.f.p[0]), L(a.f.p[1], b.f.p[1])];
    if (lf.f.ph === 'play' && g && g.W) pp = ahSim(lf, g);
    else AH.sim = null;
    return { p: pp, m: [0, 1].map(i => [L(a.f.m[i][0], b.f.m[i][0]), L(a.f.m[i][1], b.f.m[i][1])]), ph: b.f.ph, u: b.f.u };
  }
  function ahSim(lf, g) {
    const now = performance.now();
    // куди сервер, найімовірніше, поставив шайбу зараз + пів пінгу
    const age = Math.min(0.3, (now - lf.t) / 1000 + (AH.rtt || 80) / 2000);
    const tgt = { x: lf.f.p[0] + lf.f.p[2] * age, y: lf.f.p[1] + lf.f.p[3] * age, vx: lf.f.p[2], vy: lf.f.p[3] };
    let sm = AH.sim;
    const dt = sm ? Math.min(0.05, (now - sm.t) / 1000) : 0;
    if (!sm) sm = AH.sim = { ...tgt, t: now, trustUntil: 0 };
    sm.t = now;
    // крок фізики
    const fr = Math.pow(0.72, dt);
    sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.vx *= fr; sm.vy *= fr;
    const mouth = Math.abs(sm.x - g.W / 2) < g.GOAL;
    if (sm.x < g.PR) { sm.x = g.PR; sm.vx = Math.abs(sm.vx) * 0.92; }
    if (sm.x > g.W - g.PR) { sm.x = g.W - g.PR; sm.vx = -Math.abs(sm.vx) * 0.92; }
    if (!mouth) { if (sm.y < g.PR) { sm.y = g.PR; sm.vy = Math.abs(sm.vy) * 0.92; } if (sm.y > g.H - g.PR) { sm.y = g.H - g.PR; sm.vy = -Math.abs(sm.vy) * 0.92; } }
    // удар твоєю битою (там, де вона на екрані), у координатах столу
    if (AH.target) {
      const [vx, vy] = AH.target.view, [mx, my] = ahFlip(vx, vy, g);
      const pm = AH.prevMal, mvx = pm && dt ? (mx - pm[0]) / dt : 0, mvy = pm && dt ? (my - pm[1]) / dt : 0;
      AH.prevMal = [mx, my];
      const dx = sm.x - mx, dy = sm.y - my, d = Math.hypot(dx, dy), R = g.PR + g.MR;
      if (d < R && d > 0) {
        const nx = dx / d, ny = dy / d; sm.x = mx + nx * R; sm.y = my + ny * R;
        const vn = (sm.vx - mvx) * nx + (sm.vy - mvy) * ny;
        if (vn < 0) { sm.vx -= 1.85 * vn * nx; sm.vy -= 1.85 * vn * ny; const sp = Math.hypot(sm.vx, sm.vy); if (sp > 2.1) { sm.vx *= 2.1 / sp; sm.vy *= 2.1 / sp; } sm.trustUntil = now + (AH.rtt || 80) + 120; }
      }
    } else AH.prevMal = null;
    // підтягування до сервера: після свого удару трохи довіряємо собі, поки сервер його не підтвердить
    const ex = tgt.x - sm.x, ey = tgt.y - sm.y, err = Math.hypot(ex, ey);
    if (err > 0.35) { Object.assign(sm, tgt); }
    else if (now > sm.trustUntil) { const k = Math.min(1, dt * 9); sm.x += ex * k; sm.y += ey * k; sm.vx += (tgt.vx - sm.vx) * k; sm.vy += (tgt.vy - sm.vy) * k; }
    return [sm.x, sm.y];
  }
  function ahDraw() {
    AH.raf = 0;
    if (!S.room || S.room.game !== 'airhockey' || !S.g) { AH.frames = []; AH.target = null; return; }
    const cv = $app.querySelector('canvas.ah');
    if (!cv) { AH.raf = requestAnimationFrame(ahDraw); return; }
    const g = S.g, { w, h, dpr } = ahSize(cv), ctx = cv.getContext('2d'), st = ahState();
    if (!st) { AH.raf = requestAnimationFrame(ahDraw); return; }
    const sc = w / g.W, X = v => v * sc;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // лід
    ctx.fillStyle = '#EAF5FF'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(79,163,255,.55)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(w / 2, h / 2, X(0.14), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,91,79,.45)';
    for (const y of [0, h]) { ctx.beginPath(); ctx.arc(w / 2, y, X(g.GOAL + 0.05), 0, Math.PI * 2); ctx.stroke(); }
    // рахунок на льоду
    ctx.fillStyle = 'rgba(15,8,40,.08)'; ctx.font = `800 ${Math.round(w * 0.2)}px Unbounded, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(g.score[1 - S.me], w / 2, h * 0.27); ctx.fillText(g.score[S.me], w / 2, h * 0.73);
    // ворота
    ctx.fillStyle = '#0F0828';
    ctx.fillRect(w / 2 - X(g.GOAL), 0, X(g.GOAL * 2), 7); ctx.fillRect(w / 2 - X(g.GOAL), h - 7, X(g.GOAL * 2), 7);
    // спалах після гола
    const fa = (performance.now() - AH.flash) / 700;
    if (fa < 1) { ctx.fillStyle = AH.flashBy === S.me ? `rgba(52,217,166,${0.45 * (1 - fa)})` : `rgba(255,91,79,${0.45 * (1 - fa)})`; ctx.fillRect(0, AH.flashBy === S.me ? 0 : h / 2, w, h / 2); }
    // шайба
    const [px, py] = ahFlip(st.p[0], st.p[1], g);
    ctx.fillStyle = 'rgba(15,8,40,.18)'; ctx.beginPath(); ctx.arc(X(px) + 2, X(py) + 3, X(g.PR), 0, 7); ctx.fill();
    ctx.fillStyle = '#0F0828'; ctx.beginPath(); ctx.arc(X(px), X(py), X(g.PR), 0, 7); ctx.fill();
    ctx.strokeStyle = '#FFC83D'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X(px), X(py), X(g.PR) * 0.55, 0, 7); ctx.stroke();
    // бити: своя — під пальцем
    for (const seat of [1 - S.me, S.me]) {
      let [mx, my] = ahFlip(st.m[seat][0], st.m[seat][1], g);
      if (seat === S.me && AH.target) [mx, my] = AH.target.view;
      const col = seat === S.me ? '#FFC83D' : '#B69CFF', r = X(g.MR);
      ctx.fillStyle = 'rgba(15,8,40,.2)'; ctx.beginPath(); ctx.arc(X(mx) + 2, X(my) + 4, r, 0, 7); ctx.fill();
      ctx.fillStyle = col; ctx.strokeStyle = '#0F0828'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(X(mx), X(my), r, 0, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFF1D6'; ctx.beginPath(); ctx.arc(X(mx), X(my), r * 0.42, 0, 7); ctx.fill(); ctx.stroke();
    }
    // відлік перед вкиданням
    if (st.ph === 'count' && !isOver()) {
      ctx.fillStyle = 'rgba(15,8,40,.75)'; ctx.font = `800 ${Math.round(w * 0.16)}px Unbounded, sans-serif`;
      ctx.fillText(Math.max(1, Math.ceil(st.u)), w / 2, h / 2);
    }
    AH.raf = requestAnimationFrame(ahDraw);
  }
  function ahInput(e) {
    const cv = e.target.closest && e.target.closest('canvas.ah');
    if (!cv || isOver()) return;
    const g = S.g, r = cv.getBoundingClientRect(), sc = r.width / g.W;
    let vx = (e.clientX - r.left) / sc, vy = (e.clientY - r.top) / sc;
    // свою биту тримаємо в нижній половині (на екрані)
    vx = Math.max(g.MR, Math.min(g.W - g.MR, vx)); vy = Math.max(g.H / 2 + g.MR * 0.6, Math.min(g.H - g.MR, vy - 0.03));
    AH.target = { view: [vx, vy] };
    const [tx, ty] = ahFlip(vx, vy, g);
    const now = performance.now();
    const out = { t: 'ah', x: Math.round(tx * 1000) / 1000, y: Math.round(ty * 1000) / 1000 };
    clearTimeout(AH.trail);
    if (now - AH.lastSend > 22) { AH.lastSend = now; send(out); }
    else AH.trail = setTimeout(() => { AH.lastSend = performance.now(); send(out); }, 24); // остання точка, коли палець зупинився, теж має дійти
  }
  $app.addEventListener('pointerdown', e => { if (e.target.closest('canvas.ah')) { e.preventDefault(); ahInput(e); } });
  $app.addEventListener('pointermove', e => { if (e.target.closest('canvas.ah') && (e.buttons || e.pointerType === 'touch')) ahInput(e); }, { passive: true });
  addEventListener('pointerup', () => { if (AH.target) { const t = AH.target; setTimeout(() => { if (AH.target === t) AH.target = null; }, 120); } });

  // ---------- П'ять у ряд ----------
  function renderGomoku() {
    const g = S.g, N = 15;
    const winArr = (g.line || []).map(x => x.join(',')), win = new Set(winArr);
    const isNew = !!prev.g && fresh(prev.g.last, g.last);
    let html = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const v = g.b[r][c];
      const edge = [c === 0 ? 'e-l' : '', c === N - 1 ? 'e-r' : '', r === 0 ? 'e-t' : '', r === N - 1 ? 'e-b' : ''].join(' ');
      const last = g.last && g.last[0] === r && g.last[1] === c;
      html += `<button class="sq ${edge}" data-act="gm" data-r="${r}" data-c="${c}" aria-label="${r + 1}:${c + 1}">${v === null ? '' : `<span class="stone ${v === g.first ? 's0' : 's1'} ${win.has(r + ',' + c) ? 'win' : ''} ${win.has(r + ',' + c) && ui.endedNow ? 'winpop' : ''} ${last ? 'lastmv' : ''} ${last && isNew ? 'placed' : ''}" style="--i:${winArr.indexOf(r + ',' + c)};${last && isNew ? optStyle('g' + r + ',' + c) : ''}"></span>`}</button>`;
    }
    const sel = gSelValid() ? ui.gSel : null;
    if (!sel) ui.gSel = null;
    return `<div class="tray gomoku"><div class="board ${myTurn() && !isOver() ? 'mine' : ''}"><i class="gx gx-r"></i><i class="gx gx-c"></i>${html}</div>
      <button class="gm-go" data-act="gm-go" aria-hidden="true" tabindex="-1">Поставити</button></div>`;
  }

  // ---------- П'ять у ряд: вибір клітинки + підтвердження ----------
  // Клітинка ~20px, палець накриває кілька — тому хід у два кроки:
  // тап показує «привид» каменя і хрест через увесь рядок і стовпець (видно з-під пальця),
  // другий тап по тій самій клітинці або кнопка «Поставити» — хід.
  // Якщо вести пальцем, вибір повзе повільніше за палець (як трекпад) — легко влучити точно.
  const gKey = () => S.room ? S.room.id + ':' + (S.room.history || []).length : '';
  function gSelValid() {
    const s = ui.gSel;
    return !!(s && S.g && s.key === gKey() && myTurn() && !isOver() && S.g.b[s.r] && S.g.b[s.r][s.c] === null);
  }
  function gPaint() {
    const board = $app.querySelector('.gomoku .board'), go = $app.querySelector('.gm-go');
    if (!board) return;
    board.querySelectorAll('.ghost').forEach(x => x.remove());
    board.querySelectorAll('.sq.aim').forEach(x => x.classList.remove('aim'));
    const s = gSelValid() ? ui.gSel : null;
    board.classList.toggle('sel', !!s);
    const hp = $app.querySelector('.status .hint');
    if (hp && myTurn()) hp.textContent = s ? 'Тапни ще раз або «Поставити». Веди пальцем — підправиш.' : 'Тапни клітинку — покажу, куди ляже камінь.';
    if (go) { go.classList.toggle('on', !!s); go.setAttribute('aria-hidden', s ? 'false' : 'true'); go.tabIndex = s ? 0 : -1; }
    if (!s) return;
    board.style.setProperty('--gr', s.r); board.style.setProperty('--gc', s.c);
    const sq = board.querySelector(`[data-r="${s.r}"][data-c="${s.c}"]`);
    if (sq) { sq.classList.add('aim'); sq.insertAdjacentHTML('beforeend', `<span class="stone ghost ${S.me === S.g.first ? 's0' : 's1'}"></span>`); }
    if (go) go.textContent = `Поставити · ${'ABCDEFGHJKLMNOP'[s.c]}${15 - s.r}`;
  }
  function gSelect(r, c) {
    if (S.g.b[r][c] !== null) { haptic('notificationOccurred', 'error'); return false; }
    const was = ui.gSel && ui.gSel.key === gKey() && ui.gSel.r === r && ui.gSel.c === c;
    ui.gSel = { r, c, key: gKey() };
    gPaint();
    if (!was) haptic('selectionChanged');
    return true;
  }
  function gPlace() {
    if (!gSelValid()) return;
    const { r, c } = ui.gSel; ui.gSel = null;
    gPaint();
    const sq = $app.querySelector(`.gomoku .board [data-r="${r}"][data-c="${c}"]`);
    if (sq) instant({ r, c, act: 'gm' }, sq);
    mv({ r, c }, 'medium');
  }
  // тап по вже вибраній клітинці — хід; по іншій — переносимо вибір
  function gTap(r, c) {
    if (!myTurn() || isOver()) return;
    if (gSelValid() && ui.gSel.r === r && ui.gSel.c === c) return gPlace();
    gSelect(r, c);
  }
  let gDrag = null, gPtrAt = 0;
  $app.addEventListener('pointerdown', e => {
    const board = e.target.closest('.gomoku .board');
    if (!board || !e.isPrimary || !myTurn() || isOver()) return;
    const rect = board.getBoundingClientRect(), cs = rect.width / 15;
    const r = Math.max(0, Math.min(14, Math.floor((e.clientY - rect.top) / cs))), c = Math.max(0, Math.min(14, Math.floor((e.clientX - rect.left) / cs)));
    const had = gSelValid() ? { r: ui.gSel.r, c: ui.gSel.c } : null;
    gDrag = { id: e.pointerId, x: e.clientX, y: e.clientY, cs, r0: r, c0: c, moved: false, had };
    // одразу показуємо, куди ляже — але хід лише по другому тапу
    if (!(had && had.r === r && had.c === c)) gSelect(r, c) || (gDrag.r0 = null);
  });
  addEventListener('pointermove', e => {
    const d = gDrag;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 8) return;
    d.moved = true;
    const base = d.r0 === null ? (d.had || { r: 7, c: 7 }) : { r: d.r0, c: d.c0 };
    const G = 0.6; // повільніше за палець — точніше
    const r = Math.max(0, Math.min(14, base.r + Math.round(dy * G / d.cs))), c = Math.max(0, Math.min(14, base.c + Math.round(dx * G / d.cs)));
    if (S.g.b[r][c] === null && (!ui.gSel || ui.gSel.r !== r || ui.gSel.c !== c)) gSelect(r, c);
  }, { passive: true });
  addEventListener('pointerup', e => {
    const d = gDrag;
    if (!d || e.pointerId !== d.id) return;
    gDrag = null; gPtrAt = Date.now(); suppressClick = Date.now();
    if (d.moved || !myTurn()) return;
    // другий тап по тій самій клітинці — ставимо
    if (d.had && d.r0 === d.had.r && d.c0 === d.had.c) gPlace();
  });
  addEventListener('pointercancel', () => { gDrag = null; });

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
      boxes += `<rect class="bx p${o} ${isNew ? 'new' : ''}" x="${x + 9}" y="${y + 9}" width="${step - 18}" height="${step - 18}" rx="10"/><text class="bxl ${isNew ? 'new' : ''}" x="${x + step / 2}" y="${y + step / 2}">${o === S.me ? 'Я' : esc((oppName() || '?')[0]).toUpperCase()}</text>`;
    }
    const line = (k, r, c, x1, y1, x2, y2) => {
      const v = (k === 'h' ? g.h : g.v)[r][c];
      const hit = v === null && mine ? `<line class="hit" data-act="dot" data-k="${k}" data-r="${r}" data-c="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>` : '';
      const isLast = lastK === k + r + ',' + c, drawNow = isLast && prev.g && fresh(prev.g.last, g.last);
      return `${hit}<line class="ln ${v !== null ? 'p' + v : ''} ${isLast ? 'lastln' + (drawNow ? ' draw' : '') : ''}" style="${drawNow ? optStyle('d' + k + r + ',' + c) : ''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" pointer-events="none"/>`;
    };
    for (let r = 0; r <= N; r++) for (let c = 0; c < N; c++) { const [x1, y1] = P(r, c), [x2, y2] = P(r, c + 1); lines += line('h', r, c, x1, y1, x2, y2); }
    for (let r = 0; r < N; r++) for (let c = 0; c <= N; c++) { const [x1, y1] = P(r, c), [x2, y2] = P(r + 1, c); lines += line('v', r, c, x1, y1, x2, y2); }
    for (let r = 0; r <= N; r++) for (let c = 0; c <= N; c++) { const [x, y] = P(r, c); dots += `<circle class="dot" cx="${x}" cy="${y}" r="7"/>`; }
    return `<div class="tray"><div class="dots"><svg viewBox="0 0 ${size} ${size}" role="img" aria-label="Поле з крапками">${boxes}${lines}${dots}</svg></div></div>`;
  }

  // ---------- Камінь-ножиці-папір ----------
  const RPS = { rock: [ICON.rock, 'Камінь'], scissors: [ICON.scissors, 'Ножиці'], paper: [ICON.paper, 'Папір'] };
  function renderRPS() {
    const g = S.g, me = S.me, n = esc(oppName());
    const last = g.rounds[g.rounds.length - 1];
    const newRound = !!prev.g && prev.g.rounds && prev.g.rounds.length < g.rounds.length && prev.g !== g;
    const picked = !!prev.g && !prev.g.mine && g.mine;
    let left, right, lc = '', rc = '', fin = '';
    if (g.mine) { left = RPS[g.mine][0]; right = g.oppPicked ? ICON.rock : ICON.ask; rc = g.oppPicked ? 'shake' : 'wait'; lc = picked ? 'chosen-in' : ''; }
    else if (last) {
      left = RPS[last.picks[me]][0]; right = RPS[last.picks[1 - me]][0];
      if (last.w !== 'draw') { lc = last.w === me ? 'win' : 'lose'; rc = last.w === me ? 'lose' : 'win'; }
      if (g.oppPicked && !isOver() && !newRound) rc += ' shake';
    } else { left = ICON.ask; right = g.oppPicked ? ICON.rock : ICON.ask; if (g.oppPicked) rc = 'shake'; }
    const roundMsg = !g.mine && last && !isOver() ? (last.w === 'draw' ? 'Нічия в раунді' : last.w === me ? 'Раунд твій' : `Раунд за ${n}`) : (isOver() ? '' : 'vs');
    if (newRound) {
      // спершу обидва кулаки «раз-два-три», потім відкриваємо — це робить rpsReveal
      ui.rpsFinal = { l: left, r: right };
      fin = ` data-fin="1" data-lc="${lc}" data-rc="${rc}" data-msg="${esc(roundMsg)}"`;
      left = right = ICON.rock; lc = rc = 'pump';
    }
    const log = g.rounds.map((x, i) => `<span class="${x.w === 'draw' ? '' : x.w === me ? 'w' : 'l'} ${newRound && i === g.rounds.length - 1 ? 'late' : ''}">${RPS[x.picks[me]][0]} ${RPS[x.picks[1 - me]][0]}</span>`).join('');
    return `<div class="tray">
      <div class="rps-arena"${fin}>
        <div class="rps-hand me ${lc}" style="${lc === 'chosen-in' ? optStyle('p' + g.mine) : ''}"><span class="e">${left}</span><span class="who">Ти</span></div>
        <div class="rps-vs">${newRound ? '' : esc(roundMsg).replace(' ', '<br>')}</div>
        <div class="rps-hand opp ${rc}"><span class="e">${right}</span><span class="who">${n}</span></div>
      </div>
      ${isOver() ? '' : `<div class="rps-pick">${Object.entries(RPS).map(([k, [e, nm]]) => `<button class="btn ${g.mine === k ? 'chosen' : ''}" style="${g.mine === k ? optStyle('p' + k) : ''}" data-act="rps" data-p="${k}" ${g.mine ? 'disabled' : ''}><span class="e">${e}</span>${nm}</button>`).join('')}</div>`}
      ${log ? `<div class="rps-log" aria-label="Історія раундів">${log}</div>` : ''}
    </div>`;
  }
  function rpsReveal() {
    const ar = $app.querySelector('.rps-arena[data-fin]');
    if (!ar) return;
    const d = ar.dataset;
    setTimeout(() => {
      if (!ar.isConnected) return;
      const L = ar.querySelector('.rps-hand.me'), Rh = ar.querySelector('.rps-hand.opp'), vs = ar.querySelector('.rps-vs');
      L.querySelector('.e').innerHTML = ui.rpsFinal.l; Rh.querySelector('.e').innerHTML = ui.rpsFinal.r;
      L.className = `rps-hand me reveal ${d.lc}`; Rh.className = `rps-hand opp reveal ${d.rc}`;
      vs.innerHTML = esc(d.msg).replace(' ', '<br>');
      vs.animate([{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], { duration: 320, delay: 120, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
      const winner = ar.querySelector('.rps-hand.win');
      if (winner) { const r = winner.getBoundingClientRect(); setTimeout(() => burst(r.left + r.width / 2, r.top + r.height / 2, ['#FFC83D', '#FFF1D6', '#34D9A6'], 14, 70), 180); }
      haptic('impactOccurred', 'heavy');
    }, 950);
  }

  // ---------- Морський бій ----------
  // Модель корабля: корпус із носом, палуба, рубка, башти. Рахуємо в одиницях «клітинка = 10»
  function shipSvg(len, ver, kind = '') {
    const L = len * 10, wreck = kind === 'wreck';
    const hull = wreck ? '#3B2F5E' : '#ECE4FF', deck = wreck ? '#271E45' : '#9C93C8', bridge = wreck ? '#7D2620' : '#FFC83D';
    const S = 'stroke="#0F0828" stroke-width=".7" stroke-linejoin="round"';
    let body = `<path d="M2 2.3H${L - 4.6}C${L - 1.6} 2.3 ${L - .5} 4 ${L - .3} 5C${L - .5} 6 ${L - 1.6} 7.7 ${L - 4.6} 7.7H2C1 7.7.6 7 .6 6V4C.6 3 1 2.3 2 2.3Z" fill="${hull}" ${S}/>`;
    if (len > 1) body += `<rect x="2.4" y="4.1" width="${L - 7.6}" height="1.8" rx=".9" fill="${deck}"/>`;
    body += `<rect x="${len > 1 ? 2.8 : 2.6}" y="3.2" width="${len > 1 ? 4.6 : 3.6}" height="3.6" rx=".9" fill="${bridge}" ${S}/>`;
    if (!wreck) {
      for (let x = 12.5; x <= L - 6; x += 9) body += `<path d="M${x} 5H${x + 3.6}" stroke="#0F0828" stroke-width=".9" stroke-linecap="round"/><circle cx="${x}" cy="5" r="1.7" fill="#FFF1D6" ${S}/>`;
      if (len === 4) body += `<path d="M5.1 3.2V.9M3.6 1.8h3" stroke="#0F0828" stroke-width=".7" stroke-linecap="round"/>`;
    } else body += `<path d="M${L * .35} 2.4l-1.2 2.4 1.6 1.2-1 2.3M${L * .7} 2.4l1 2-1.4 1.6.8 1.9" stroke="#FF5B4F" stroke-width=".8" fill="none" stroke-linecap="round"/>`;
    const vb = ver ? `0 0 10 ${L}` : `0 0 ${L} 10`;
    return `<svg viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true">${ver ? `<g transform="translate(10 0) rotate(90)">${body}</g>` : body}</svg>`;
  }
  // Корабель як окремий елемент поверх клітинок (grid-area охоплює всі його клітинки разом із проміжками)
  function shipEl(cells, kind = '', extra = '', style = '') {
    const rs = cells.map(x => x[0]), cs = cells.map(x => x[1]);
    const r0 = Math.min(...rs), c0 = Math.min(...cs), r1 = Math.max(...rs), c1 = Math.max(...cs);
    const ver = r1 > r0, len = cells.length;
    return `<i class="shipm ${ver ? 'v' : ''} ${kind} ${extra}" style="grid-area:${r0 + 1}/${c0 + 1}/${r1 + 2}/${c1 + 2};${style}">${shipSvg(len, ver, kind)}</i>`;
  }
  // Групуємо потоплені клітинки суперника в кораблі
  function groupCells(keys) {
    const left = new Set(keys), out = [];
    for (const k of keys) {
      if (!left.has(k)) continue;
      const comp = [], st = [k]; left.delete(k);
      while (st.length) {
        const cur = st.pop(); comp.push(cur.split(',').map(Number));
        const [r, c] = comp[comp.length - 1];
        for (const n of [[r + 1, c], [r - 1, c], [r, c + 1], [r, c - 1]].map(x => x.join(','))) if (left.has(n)) { left.delete(n); st.push(n); }
      }
      out.push(comp);
    }
    return out;
  }
  function sea(cells, { target = false, mini = false, edit = false, own = false, label = '' } = {}) {
    const grid = `<div class="sea ${target ? 'target' : ''} ${mini ? 'mini' : ''} ${edit ? 'edit' : ''} ${own ? 'own' : 'opp'}" aria-label="${esc(label)}">${cells}</div>`;
    if (mini) return grid;
    return `<div class="seawrap"><span></span><div class="sea-cols">${[...'АБВГДЕЖЗИК'].map(l => `<span>${l}</span>`).join('')}</div><div class="sea-rows">${Array.from({ length: 10 }, (_, i) => `<span>${i + 1}</span>`).join('')}</div>${grid}</div>`;
  }
  // «Арсенал»: зброя на одну партію
  const WEAP = {
    shot: { name: 'Постріл', icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="2.4" fill="currentColor"/></svg>' },
    bomb: { name: 'Бомба', tip: 'квадрат 2×2', icon: '<svg viewBox="0 0 24 24"><circle cx="11" cy="14" r="7" fill="currentColor"/><path d="M15 8l3-3" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><path d="M19 3.5l.8 1.6 1.7.4-1.4 1 .3 1.8-1.4-.9-1.6.7.4-1.7-1.2-1.2 1.8-.2z" fill="var(--sun)"/></svg>' },
    torpedo: { name: 'Торпеда', tip: 'увесь рядок', icon: '<svg viewBox="0 0 24 24"><rect x="3" y="9" width="15" height="6" rx="3" fill="currentColor"/><path d="M18 12l4-4v8z" fill="currentColor"/><path d="M1 12h2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>' },
    radar: { name: 'Радар', tip: 'зона 3×3', icon: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 12L19 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>' },
  };
  const bsWeapon = () => (S.g && S.g.arsenal && ui.bsW && S.g.ammo && S.g.ammo[ui.bsW] ? ui.bsW : 'shot');
  // клітинки, які зачепить зброя, якщо цілитись у (r, c)
  function weaponZone(w, r, c) {
    const out = [];
    if (w === 'bomb') { const r0 = Math.min(r, 8), c0 = Math.min(c, 8); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) out.push([r0 + i, c0 + j]); }
    else if (w === 'torpedo') for (let j = 0; j < 10; j++) out.push([r, j]);
    else if (w === 'radar') { const r0 = Math.max(0, Math.min(r - 1, 7)), c0 = Math.max(0, Math.min(c - 1, 7)); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) out.push([r0 + i, c0 + j]); }
    else out.push([r, c]);
    return out;
  }
  function arsenalBar(g, canShoot) {
    const w = bsWeapon();
    return `<div class="arsenal ${canShoot ? '' : 'off'}" role="radiogroup" aria-label="Зброя">${Object.entries(WEAP).map(([k, x]) => {
      const left = k === 'shot' ? null : g.ammo[k];
      const dis = !canShoot || (k !== 'shot' && !left);
      return `<button role="radio" aria-checked="${w === k}" class="wpn ${w === k ? 'on' : ''} ${k !== 'shot' && !left ? 'used' : ''}" data-act="wpn" data-w="${k}" ${dis ? 'disabled' : ''}><i>${x.icon}</i><span>${x.name}</span></button>`;
    }).join('')}</div>`;
  }
  function fleetHtml(alive) {
    const all = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1], left = [...alive];
    return `<div class="fleet">${all.map(len => { const i = left.indexOf(len); const ok = i >= 0; if (ok) left.splice(i, 1); return `<i class="${ok ? '' : 'dead'}">${shipSvg(len, false, ok ? '' : 'wreck')}</i>`; }).join('')}</div>`;
  }
  function renderBattleship() {
    const g = S.g, me = S.me, n = esc(oppName());
    const shipSet = new Set(g.myShips.flat().map(x => x.join(',')));
    const editing = g.phase === 'setup' && !g.ready[me] && !!opp() && !isOver();
    if (prev.g && prev.g !== g && g.phase === 'setup' && prev.g.myShips && JSON.stringify(prev.g.myShips) !== JSON.stringify(g.myShips)) ui.bsPlaced = { t: Date.now(), cells: [...shipSet], all: true };
    const placedAgo = ui.bsPlaced ? Date.now() - ui.bsPlaced.t : 1e9;
    const placed = placedAgo < (ui.bsPlaced && ui.bsPlaced.all ? 900 : 420) ? new Set(ui.bsPlaced.cells) : null;
    const lastFresh = prev.g && prev.g !== g && fresh(prev.g.last, g.last);
    const ga = (r, c) => `grid-area:${r + 1}/${c + 1}`;
    const mySea = (mini) => {
      let h = '';
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
        const k = r + ',' + c, shot = g.incoming[r][c];
        const cls = ['w', shipSet.has(k) ? 'ship' : '', shot === 1 ? 'miss' : shot === 2 ? 'hit' : shot === 3 ? 'sunk' : '', g.last && g.last.seat !== me && g.last.r === r && g.last.c === c ? 'lastshot' : ''].join(' ');
        h += `<span class="${cls}" data-r="${r}" data-c="${c}" style="${ga(r, c)}"></span>`;
      }
      g.myShips.forEach((cells, i) => {
        const dead = cells.every(([r, c]) => g.incoming[r][c] === 3);
        const isPl = placed && cells.some(([r, c]) => placed.has(r + ',' + c));
        const fr = dead && lastFresh && g.last.seat !== me && cells.some(([r, c]) => r === g.last.r && c === g.last.c);
        const delay = isPl ? `animation-delay:${(ui.bsPlaced.all ? i * 60 : 0) - placedAgo}ms;` : '';
        h += shipEl(cells, dead ? 'wreck' : '', `${isPl ? 'placed' : ''} ${fr ? 'sinking' : ''}`, delay).replace('<i class="shipm', `<i data-i="${i}" class="shipm`);
      });
      return sea(h, { mini, edit: editing && !mini, own: true, label: 'Твоє море' });
    };
    if (g.phase === 'setup') {
      return `<div class="tray"><div class="sea-label">Твій флот <small>${g.ready[1 - me] ? `${n} уже готовий` : `${n} розставляє`}</small></div>${mySea(false)}
        ${editing ? '<p class="bs-tip">Перетягни корабель пальцем. Тапни по ньому — повернеться.</p>' : ''}</div>`;
    }
    const canShoot = myTurn();
    if (!canShoot || !g.arsenal) ui.bsW = null;
    const wNow = bsWeapon();
    // зі зброєю можна цілитись і в уже обстріляну клітинку, якщо зона ще має вільні
    const zoneFree = (r, c) => weaponZone(wNow, r, c).some(([a, b]) => g.myShots[a][b] === 0) || wNow === 'radar';
    let h = '';
    const sunkKeys = [];
    for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) {
      const s = g.myShots[r][c];
      if (s === 3) sunkKeys.push(r + ',' + c);
      const last = g.last && g.last.seat === me && g.last.r === r && g.last.c === c;
      const cls = ['w', s === 0 ? 'free' : '', s === 1 ? 'miss' : s === 2 ? 'hit' : s === 3 ? 'sunk' : '', last ? 'lastshot' : ''].join(' ');
      h += canShoot && (s === 0 || (wNow !== 'shot' && zoneFree(r, c))) ? `<button class="${cls}" data-act="fire" data-r="${r}" data-c="${c}" style="${ga(r, c)}" aria-label="${'АБВГДЕЖЗИК'[c]}${r + 1}"></button>` : `<span class="${cls}" data-r="${r}" data-c="${c}" style="${ga(r, c)}"></span>`;
    }
    groupCells(sunkKeys).forEach(cells => {
      const fr = lastFresh && g.last.seat === me && cells.some(([r, c]) => r === g.last.r && c === g.last.c);
      h += shipEl(cells, 'wreck', fr ? 'sinking' : '');
    });
    // наприкінці показуємо, де стояли вцілілі кораблі суперника
    (g.oppShips || []).filter(cells => !cells.every(([r, c]) => g.myShots[r][c] === 3)).forEach((cells, i) => { h += shipEl(cells, 'ghost', ui.endedNow ? 'reveal' : '', `--i:${i}`); });
    // результати радара: рамка 3×3 і число цілих палуб, що там лишились на момент сканування
    (g.radar || []).forEach(z => { h += `<i class="radar-box ${z.n ? '' : 'zero'}" style="grid-area:${z.r + 1}/${z.c + 1}/span 3/span 3" aria-label="Радар: ${z.n} ${z.n === 1 ? 'палуба' : z.n > 1 && z.n < 5 ? 'палуби' : 'палуб'}"><b>${z.n}</b></i>`; });
    return `<div class="bs-grids">
      <div class="tray"><div class="sea-label">Море ${n} <small>лишилось кораблів: ${g.oppAlive.length}</small></div>${sea(h, { target: canShoot, label: 'Море суперника' })}${fleetHtml(g.oppAlive)}
        ${g.arsenal ? arsenalBar(g, canShoot) : ''}
        ${canShoot ? `<p class="bs-tip">${wNow === 'shot' ? 'Затисни палець — з’явиться приціл.' : `${WEAP[wNow].name}: ${WEAP[wNow].tip}. Тапни або затисни, щоб прицілитись.`}</p>` : ''}</div>
      <div class="tray"><div class="sea-label">Твоє море <small>живих: ${g.myAlive.length}</small></div>${mySea(true)}</div>
    </div>`;
  }
  function bsButtons() {
    const g = S.g;
    if (g.phase !== 'setup' || g.ready[S.me] || !opp()) return '';
    return '<button class="btn" data-act="bs" data-type="shuffle">Перемішати</button><button class="btn go" data-act="bs" data-type="ready">Готовий</button>';
  }

  // Постріл: снаряд падає в клітинку, далі вибух, кола на воді або «потоплено»
  function bsShotFx() {
    const g = S.g, pg = prev.g;
    if (!g.last || !pg || !fresh(pg.last, g.last) || g.phase !== 'play') return;
    const mine = g.last.seat === S.me, w = g.last.w;
    const seaEl = $app.querySelector(mine ? '.sea.opp' : '.sea.own');
    if (!seaEl) return;
    if (w === 'radar') return radarFx(seaEl, g.last.radar, mine);
    if (w) {
      const list = g.last.cells || [];
      const step = w === 'torpedo' ? 75 : 45;
      if (w === 'torpedo' && list.length) torpedoFx(seaEl, list, step);
      if (!mine) toast(`${esc(oppName())}: ${WEAP[w].name.toLowerCase()}!`);
      let sunkToast = false;
      list.forEach(([r, c], i) => {
        const cell = seaEl.querySelector(`[data-r="${r}"][data-c="${c}"]`);
        if (!cell) return;
        if (w === 'bomb') dropShell(cell, 300 + i * 40);
        cell.style.visibility = 'hidden';
        setTimeout(() => { cell.style.visibility = ''; cellFx(seaEl, cell, (mine ? g.myShots : g.incoming)[r][c], mine && !sunkToast && (sunkToast = true)); }, (w === 'bomb' ? 300 : 120) + i * step);
      });
      return;
    }
    const { r, c } = g.last;
    const cell = seaEl.querySelector(`[data-r="${r}"][data-c="${c}"]`);
    if (!cell) return;
    const val = (mine ? g.myShots : g.incoming)[r][c];
    const cr = cell.getBoundingClientRect(), x = cr.left + cr.width / 2, y = cr.top + cr.height / 2;
    // свій постріл снаряд уже почав ще при натисканні — лише дочекаємось удару
    const pre = mine && ui.shotT && ui.shotT.r === r && ui.shotT.c === c ? performance.now() - ui.shotT.t : -1;
    ui.shotT = null;
    if (pre < 0) dropShell(cell);
    const wait = pre < 0 ? 290 : Math.max(0, 290 - pre);
    cell.style.visibility = 'hidden';
    setTimeout(() => {
      cell.style.visibility = '';
      if (val >= 2) {
        cell.animate([{ transform: 'scale(1.7)', filter: 'brightness(2.2)' }, { transform: 'none', filter: 'none' }], { duration: 420, easing: 'ease-out' });
        burst(x, y, ['#FFC83D', '#FF5B4F', '#FFF1D6', '#0F0828'], 14, cr.width * 2.2);
        ring(x, y, cr.width * 1.6, '#FFC83D');
        seaEl.animate([{ transform: 'none' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'none' }], { duration: 260 });
        haptic('impactOccurred', 'heavy');
        if (val === 3) {
          const sunk = [...seaEl.querySelectorAll('.sunk')];
          sunk.forEach((el, i) => el.animate([{ transform: 'none' }, { transform: 'scale(.6) rotate(12deg)', filter: 'brightness(.4)' }, { transform: 'none' }], { duration: 480, delay: 200 + i * 70, easing: 'ease-in-out' }));
          if (mine) setTimeout(() => toast('Потопив!'), 300);
        }
      } else {
        ring(x, y, cr.width * 1.1, '#FFF1D6'); ring(x, y, cr.width * 1.1, '#FFF1D6', 160);
        cell.animate([{ transform: 'scale(.6)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.34,1.56,.64,1)' });
        haptic('impactOccurred', 'light');
      }
    }, wait);
  }

  // ефект у клітинці після удару зброї: вибух або кола на воді
  function cellFx(seaEl, cell, val, toastSunk) {
    const cr = cell.getBoundingClientRect(), x = cr.left + cr.width / 2, y = cr.top + cr.height / 2;
    if (val >= 2) {
      cell.animate([{ transform: 'scale(1.7)', filter: 'brightness(2.2)' }, { transform: 'none', filter: 'none' }], { duration: 420, easing: 'ease-out' });
      burst(x, y, ['#FFC83D', '#FF5B4F', '#FFF1D6', '#0F0828'], 10, cr.width * 2);
      ring(x, y, cr.width * 1.5, '#FFC83D');
      seaEl.animate([{ transform: 'none' }, { transform: 'translate(3px,-2px)' }, { transform: 'translate(-3px,2px)' }, { transform: 'none' }], { duration: 240 });
      haptic('impactOccurred', 'heavy');
      if (val === 3 && toastSunk) setTimeout(() => toast('Потопив!'), 300);
    } else {
      ring(x, y, cr.width * 1.1, '#FFF1D6');
      cell.animate([{ transform: 'scale(.6)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    }
  }
  // торпеда пливе рядком зліва до місця удару
  function torpedoFx(seaEl, list, step) {
    const a = seaEl.querySelector(`[data-r="${list[0][0]}"][data-c="0"]`), b = seaEl.querySelector(`[data-r="${list[list.length - 1][0]}"][data-c="${list[list.length - 1][1]}"]`);
    if (!a || !b) return;
    const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
    const t = document.createElement('i');
    t.className = 'torp';
    t.innerHTML = WEAP.torpedo.icon;
    Object.assign(t.style, { left: ar.left - ar.width + 'px', top: ar.top + 'px', width: ar.width * 1.2 + 'px', height: ar.height + 'px' });
    document.body.appendChild(t);
    const dx = br.left - ar.left + ar.width * 0.6;
    t.animate([{ transform: 'translateX(0)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateX(${dx}px)`, opacity: 1 }], { duration: 120 + list.length * step, easing: 'linear', fill: 'forwards' }).onfinish = () => t.remove();
  }
  function radarFx(seaEl, z, mine) {
    if (!z) return;
    const a = seaEl.querySelector(`[data-r="${z.r}"][data-c="${z.c}"]`), b = seaEl.querySelector(`[data-r="${z.r + 2}"][data-c="${z.c + 2}"]`);
    if (!a || !b) return;
    const ar = a.getBoundingClientRect(), br = b.getBoundingClientRect();
    const x = (ar.left + br.right) / 2, y = (ar.top + br.bottom) / 2;
    ring(x, y, (br.right - ar.left) * 0.9, '#34D9A6'); ring(x, y, (br.right - ar.left) * 0.9, '#34D9A6', 220);
    seaEl.querySelector('.radar-box:last-of-type')?.animate([{ opacity: 0, transform: 'scale(1.4)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 250, easing: 'cubic-bezier(.34,1.56,.64,1)', fill: 'backwards' });
    haptic('impactOccurred', 'medium');
    if (mine) setTimeout(() => toast(z.n ? `Радар: ${z.n} ${z.n === 1 ? 'палуба' : z.n < 5 ? 'палуби' : 'палуб'} у зоні` : 'Радар: у зоні пусто'), 450);
    else toast(`${esc(oppName())} просканував твоє море радаром`);
  }

  // ---------- Морський бій: ручна розстановка ----------
  const BS_FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
  function fleetOk(ships) {
    const own = Array.from({ length: 10 }, () => Array(10).fill(-1));
    for (let i = 0; i < ships.length; i++) {
      for (const [r, c] of ships[i]) {
        if (r < 0 || r > 9 || c < 0 || c > 9) return false;
        for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
          const rr = r + dr, cc = c + dc;
          if (rr >= 0 && rr < 10 && cc >= 0 && cc < 10 && own[rr][cc] !== -1 && own[rr][cc] !== i) return false;
        }
      }
      ships[i].forEach(([r, c]) => (own[r][c] = i));
    }
    return true;
  }
  let bsDrag = null;
  const seaCell = (seaEl, x, y) => {
    const r = seaEl.getBoundingClientRect();
    return [Math.floor((y - r.top) / (r.height / 10)), Math.floor((x - r.left) / (r.width / 10))];
  };
  function bsPreview(cells, ok, liftIdx) {
    const seaEl = $app.querySelector('.sea.edit'); if (!seaEl) return;
    seaEl.querySelectorAll('.pvm').forEach(x => x.remove());
    seaEl.querySelectorAll('.shipm.lift').forEach(x => x.classList.remove('lift'));
    if (liftIdx !== undefined) seaEl.querySelector(`.shipm[data-i="${liftIdx}"]`)?.classList.add('lift');
    const inside = cells && cells.filter(([r, c]) => r >= 0 && r < 10 && c >= 0 && c < 10);
    if (inside && inside.length) seaEl.insertAdjacentHTML('beforeend', shipEl(inside, '', `pvm ${ok ? 'ok' : 'bad'}`));
  }
  function bsApply(ships, idx) {
    S.g.myShips = ships;
    ui.bsPlaced = { t: Date.now(), cells: ships[idx].map(x => x.join(',')) };
    render();
    send({ t: 'move', a: { type: 'place', ships } });
    haptic('impactOccurred', 'medium');
  }
  function bsRotate(idx, pr, pc) {
    const ships = S.g.myShips.map(s => s.map(x => [...x]));
    const sh = ships[idx], n = sh.length;
    if (n === 1) return;
    const hor = sh[0][0] === sh[n - 1][0];
    const k0 = sh.findIndex(([r, c]) => r === pr && c === pc);
    // пробуємо повернути навколо натиснутої клітинки, потім — навколо інших
    const order = [k0, ...Array.from({ length: n }, (_, i) => i).filter(i => i !== k0)];
    for (const k of order) {
      const [ar, ac] = sh[k];
      const cand = Array.from({ length: n }, (_, i) => (hor ? [ar - k + i, ac] : [ar, ac - k + i]));
      ships[idx] = cand;
      if (fleetOk(ships)) return bsApply(ships, idx);
    }
    // На місці тісно — повернутий корабель ставимо на найближче вільне місце
    const [ar, ac] = sh[Math.max(0, k0)], rot = Array.from({ length: n }, (_, i) => (hor ? [ar - Math.max(0, k0) + i, ac] : [ar, ac - Math.max(0, k0) + i]));
    let best = null;
    for (let dr = -9; dr <= 9; dr++) for (let dc = -9; dc <= 9; dc++) {
      const d = dr * dr + dc * dc;
      if (best && d >= best.d) continue;
      ships[idx] = rot.map(([r, c]) => [r + dr, c + dc]);
      if (fleetOk(ships)) best = { d, cells: ships[idx] };
    }
    if (best) { ships[idx] = best.cells; return bsApply(ships, idx); }
    S.g.myShips[idx].forEach(([r, c]) => $app.querySelector(`.sea.edit [data-r="${r}"][data-c="${c}"]`)?.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }], { duration: 260 }));
    toast('Нема куди повернути — спершу посунь інші кораблі');
    haptic('notificationOccurred', 'error');
  }
  $app.addEventListener('pointerdown', e => {
    const cell = e.target.closest('.sea.edit .w');
    if (!cell || !S.g) return;
    const r = +cell.dataset.r, c = +cell.dataset.c;
    const idx = S.g.myShips.findIndex(sh => sh.some(([rr, cc]) => rr === r && cc === c));
    if (idx < 0) return;
    e.preventDefault();
    bsDrag = { idx, r0: r, c0: c, x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false };
  });
  function bsMove(e, d = bsDrag) {
    const seaEl = $app.querySelector('.sea.edit');
    if (!seaEl) return null;
    const [cr, cc] = seaCell(seaEl, e.clientX, e.clientY - 18); // трохи вище пальця, щоб корабель було видно
    const ships = S.g.myShips.map(s => s.map(x => [...x]));
    ships[d.idx] = ships[d.idx].map(([r, c]) => [r + cr - d.r0, c + cc - d.c0]);
    return { ships, ok: fleetOk(ships), cells: ships[d.idx] };
  }
  addEventListener('pointermove', e => {
    if (!bsDrag || e.pointerId !== bsDrag.id) return;
    if (!bsDrag.moved && Math.hypot(e.clientX - bsDrag.x0, e.clientY - bsDrag.y0) < 8) return;
    if (!bsDrag.moved) haptic('selectionChanged');
    bsDrag.moved = true;
    const m = bsMove(e);
    if (!m) return;
    const sig = m.cells.join('|');
    if (sig !== bsDrag.sig) { bsDrag.sig = sig; if (m.ok) haptic('selectionChanged'); }
    bsPreview(m.cells, m.ok, bsDrag.idx);
  }, { passive: true });
  addEventListener('pointerup', e => {
    if (!bsDrag || e.pointerId !== bsDrag.id) return;
    const d = bsDrag; bsDrag = null;
    suppressClick = Date.now();
    if (!d.moved) return bsRotate(d.idx, d.r0, d.c0);
    const m = bsMove(e, d);
    bsPreview(null);
    if (m && m.ok && m.cells.join() !== S.g.myShips[d.idx].join()) return bsApply(m.ships, d.idx);
    if (m && !m.ok) { toast('Кораблі не можуть торкатися навіть кутами'); haptic('notificationOccurred', 'error'); }
  });
  addEventListener('pointercancel', () => { if (bsDrag) { bsDrag = null; bsPreview(null); } });

  // ---------- Морський бій: приціл під пальцем ----------
  let aim = null;
  const COLS = 'АБВГДЕЖЗИК';
  $app.addEventListener('pointerdown', e => {
    const seaEl = e.target.closest('.sea.target');
    if (!seaEl || !myTurn()) return;
    aim = { id: e.pointerId, seaEl, x: e.clientX, y: e.clientY, active: false };
    aim.t = setTimeout(() => aim && startAim(), 230);
  });
  function startAim() {
    aim.active = true;
    document.querySelectorAll('.loupe').forEach(x => x.remove()); // попередня лупа могла ще не догаснути
    const rect = aim.seaEl.getBoundingClientRect();
    const lp = document.createElement('div');
    lp.className = 'loupe';
    const clone = aim.seaEl.cloneNode(true);
    clone.classList.remove('target');
    Object.assign(clone.style, { width: rect.width + 'px', height: rect.height + 'px' });
    lp.innerHTML = '<div class="lp-in"></div><i class="cross"></i><b class="lp-lbl"></b>';
    lp.querySelector('.lp-in').appendChild(clone);
    document.body.appendChild(lp);
    lp.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.34,1.56,.64,1)' });
    aim.lp = lp; aim.clone = clone; aim.rect = rect;
    haptic('impactOccurred', 'light');
    moveAim(aim.x, aim.y);
  }
  // Де поставити лупу: не на підписи А–К / 1–10 (по них звіряють координату),
  // не на палець і не під нього (там рука). Перший варіант, що влазить, — над пальцем,
  // далі збоку. Повертає лівий верхній кут.
  function placeLoupe(x, y, rect, S2) {
    const G = 14, labels = [
      { l: rect.left - 4, t: rect.top - 22, r: rect.right + 4, b: rect.top },   // літери над полем
      { l: rect.left - 24, t: rect.top - 4, r: rect.left, b: rect.bottom + 4 }, // цифри зліва
    ];
    const finger = { l: x - 30, t: y - 34, r: x + 30, b: innerHeight };
    const hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
    const fits = (l, t, s = S2) => {
      const box = { l, t, r: l + s, b: t + s };
      return l >= 6 && t >= 6 && box.r <= innerWidth - 6 && box.b <= innerHeight - 6 && !labels.some(z => hit(box, z)) && !hit(box, finger);
    };
    const side = x < innerWidth / 2 ? 1 : -1; // спершу в бік, де більше місця
    const cands = [
      [x - S2 / 2, y - S2 - 56], [x - S2 / 2 + side * S2 / 2, y - S2 - 56], [x - S2 / 2 - side * S2 / 2, y - S2 - 56],
      // верхні рядки: над рядком літер, у шапці над полем
      [x - S2 / 2, rect.top - 22 - S2 - 8],
      [x + side * 44 + (side < 0 ? -S2 : 0), y - S2 / 2 - 30], [x - side * 44 + (side > 0 ? -S2 : 0), y - S2 / 2 - 30],
      [x + side * 44 + (side < 0 ? -S2 : 0), y - 20], [x - side * 44 + (side > 0 ? -S2 : 0), y - 20],
    ];
    for (const [l, t] of cands) {
      // зсуваємо до краю екрана, але так, щоб не наїхати на підписи чи палець
      const l2 = Math.max(6, Math.min(innerWidth - S2 - 6, l)), t2 = Math.max(6, t);
      if (fits(l2, t2)) return [l2, t2, S2];
    }
    // жоден звичний варіант не влазить (поле під самим верхом екрана) — шукаємо будь-яке вільне
    // місце, найближче до пальця; якщо й так нема — лупа трохи менша
    for (const s of [S2, 112, 96]) {
      let best = null;
      const px = x - s / 2, py = y - s - 56;
      for (let t = 6; t <= innerHeight - s - 6; t += 8) for (let l = 6; l <= innerWidth - s - 6; l += 6) {
        if (!fits(l, t, s)) continue;
        const d = (l - px) ** 2 + (t - py) ** 2;
        if (!best || d < best[3]) best = [l, t, s, d];
      }
      if (best) return best.slice(0, 3);
    }
    return [Math.max(6, Math.min(innerWidth - S2 - 6, x - S2 / 2)), Math.max(6, y - S2 - 56), S2];
  }
  function moveAim(x, y) {
    const { rect, lp, clone, seaEl } = aim, Z = 2.6;
    const cs = rect.width / 10;
    const r = Math.max(0, Math.min(9, Math.floor((y - rect.top) / cs))), c = Math.max(0, Math.min(9, Math.floor((x - rect.left) / cs)));
    const [lx, ly, S2] = placeLoupe(x, y, rect, 140);
    Object.assign(lp.style, { left: lx + 'px', top: ly + 'px', width: S2 + 'px', height: S2 + 'px' });
    const cx = (c + 0.5) * cs, cy = (r + 0.5) * cs;
    clone.style.transform = `translate(${S2 / 2 - cx * Z}px, ${S2 / 2 - cy * Z}px) scale(${Z})`;
    if (aim.r !== r || aim.c !== c) {
      aim.r = r; aim.c = c;
      for (const el of [seaEl, clone]) {
        el.querySelectorAll('.aim, .aimline, .aimzone').forEach(x2 => x2.classList.remove('aim', 'aimline', 'aimzone'));
        el.querySelectorAll(`[data-r="${r}"], [data-c="${c}"]`).forEach(x2 => x2.classList.add('aimline'));
        el.querySelector(`[data-r="${r}"][data-c="${c}"]`)?.classList.add('aim');
        if (bsWeapon() !== 'shot') weaponZone(bsWeapon(), r, c).forEach(([a, b]) => el.querySelector(`[data-r="${a}"][data-c="${b}"]`)?.classList.add('aimzone'));
      }
      // підсвічуємо літеру стовпчика й цифру рядка на краях поля
      const wrap = seaEl.closest('.seawrap');
      wrap?.querySelectorAll('.sea-cols span, .sea-rows span').forEach(s => s.classList.remove('on'));
      wrap?.querySelector(`.sea-cols span:nth-child(${c + 1})`)?.classList.add('on');
      wrap?.querySelector(`.sea-rows span:nth-child(${r + 1})`)?.classList.add('on');
      const w = bsWeapon();
      const free = w === 'radar' || weaponZone(w, r, c).some(([a, b]) => S.g.myShots[a][b] === 0);
      lp.classList.toggle('no', !free);
      lp.querySelector('.lp-lbl').textContent = `${w === 'torpedo' ? 'Рядок ' + (r + 1) : COLS[c] + (r + 1)}${free ? '' : w === 'shot' ? ' · вже стріляв' : ' · тут уже все'}`;
      haptic('selectionChanged');
    }
  }
  addEventListener('pointermove', e => {
    if (!aim || e.pointerId !== aim.id) return;
    if (!aim.active && Math.hypot(e.clientX - aim.x, e.clientY - aim.y) > 10) { clearTimeout(aim.t); startAim(); }
    if (aim.active) moveAim(e.clientX, e.clientY);
  }, { passive: true });
  function endAim(e, cancel) {
    if (!aim || (e && e.pointerId !== aim.id)) return;
    const a = aim; aim = null;
    clearTimeout(a.t);
    if (!a.active) return;
    suppressClick = Date.now();
    a.seaEl.querySelectorAll('.aim, .aimline, .aimzone').forEach(x => x.classList.remove('aim', 'aimline', 'aimzone'));
    a.seaEl.closest('.seawrap')?.querySelectorAll('.on').forEach(s => s.classList.remove('on'));
    a.lp.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.6)' }], { duration: 160 }).onfinish = () => a.lp.remove();
    if (!cancel && myTurn() && (bsWeapon() === 'radar' || weaponZone(bsWeapon(), a.r, a.c).some(([x, y]) => S.g.myShots[x][y] === 0))) fire(a.r, a.c);
  }
  addEventListener('pointerup', e => endAim(e, false));
  addEventListener('pointercancel', e => endAim(e, true));
  function dropShell(cell, dur = 300) {
    const cr = cell.getBoundingClientRect(), x = cr.left + cr.width / 2, y = cr.top + cr.height / 2;
    const shell = document.createElement('i');
    shell.className = 'shell';
    Object.assign(shell.style, { left: x + 'px', top: y + 'px' });
    document.body.appendChild(shell);
    shell.animate([{ transform: 'translate(-50%, calc(-50% - 90px)) scale(2.4)', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'translate(-50%,-50%) scale(.5)', opacity: 1 }], { duration: dur, easing: 'cubic-bezier(.5,0,1,.6)' }).onfinish = () => shell.remove();
  }
  function fire(r, c) {
    const w = bsWeapon();
    if (w !== 'shot') { ui.bsW = null; mv({ type: 'fire', r, c, w }, 'heavy'); return; } // ефект зброї — коли відповість сервер
    const cell = $app.querySelector(`.sea.target [data-r="${r}"][data-c="${c}"]`);
    if (cell) { cell.classList.add('aimed'); dropShell(cell); ui.shotT = { r, c, t: performance.now() }; }
    mv({ type: 'fire', r, c }, 'medium');
  }

  // ---------- Дурак ----------
  const RN = { 11: 'В', 12: 'Д', 13: 'К', 14: 'Т' };
  const SU = { S: '♠', C: '♣', H: '♥', D: '♦' };
  const rank = c => parseInt(c, 10), suit = c => c.slice(-1);
  const red = c => suit(c) === 'H' || suit(c) === 'D';
  const beats = (d, a) => (suit(d) === suit(a) && rank(d) > rank(a)) || (suit(d) === S.g.trump && suit(a) !== S.g.trump);
  // Обличчя карти: великий кутовий індекс і велика масть або портрет
  const COURT = { 11: ['jack', 'cap', 'валет'], 12: ['queen', 'tiara', 'дама'], 13: ['king', 'crown', 'король'], 14: ['ace', null, 'туз'] };
  // Масті малюємо SVG — однаково на iPhone, Android і ПК (символи ♠♥ в різних шрифтах стрибали)
  const SUIT_PATH = {
    S: '<path d="M12 1.8C9.2 5.6 3.6 8.8 3.6 13.6c0 2.6 2 4.6 4.6 4.6 1.3 0 2.4-.5 3.1-1.3-.3 2-1.1 3.6-2.5 5.3h6.4c-1.4-1.7-2.2-3.3-2.5-5.3.7.8 1.8 1.3 3.1 1.3 2.6 0 4.6-2 4.6-4.6 0-4.8-5.6-8-8.4-11.8z"/>',
    H: '<path d="M12 21.6C5.2 16.4 2 12.6 2 8.6 2 5.5 4.3 3 7.3 3c2 0 3.7 1.1 4.7 2.8C13 4.1 14.7 3 16.7 3 19.7 3 22 5.5 22 8.6c0 4-3.2 7.8-10 13z"/>',
    D: '<path d="M12 1.4l8.2 10.6L12 22.6 3.8 12z"/>',
    C: '<circle cx="12" cy="6.8" r="4.6"/><circle cx="6.6" cy="13.6" r="4.6"/><circle cx="17.4" cy="13.6" r="4.6"/><path d="M10.4 12h3.2c.2 3.8 1.1 6.6 2.9 9.6H7.5c1.8-3 2.7-5.8 2.9-9.6z"/>',
  };
  const suitSvg = (su, cls = '') => `<svg class="su ${cls}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${SUIT_PATH[su]}</svg>`;
  // Мініатюрні фігури — двоголові погруддя, як на класичних картах, але пласкі й у палітрі гри
  const CI = '#0F0828', SKIN = '#FFD9B8';
  function courtSvg(kind, su) {
    const red = su === 'H' || su === 'D';
    const robe = red ? '#E8453A' : '#3B3482', robe2 = '#FFC83D', acc = red ? '#3B3482' : '#E8453A';
    const L = `stroke="${CI}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"`;
    const face = `<circle cx="20" cy="19.5" r="6.4" fill="${SKIN}" ${L}/><circle cx="17.7" cy="19.6" r=".85" fill="${CI}"/><circle cx="22.3" cy="19.6" r=".85" fill="${CI}"/><circle cx="16.4" cy="22" r="1.1" fill="#FF7BC5" opacity=".55"/><circle cx="23.6" cy="22" r="1.1" fill="#FF7BC5" opacity=".55"/>`;
    const body = (collar) => `<path d="M3.5 42C4.5 33.5 10.5 29.5 20 29.5s15.5 4 16.5 12.5z" fill="${robe}" ${L}/>${collar}`;
    let half = '';
    if (kind === 'king') half =
      `<path d="M31.5 5v26" ${L} stroke-width="2.2"/><path d="M28.6 9.5h5.8" ${L}/>` +
      body(`<path d="M9 33.5c3.5-2.6 7-3.6 11-3.6s7.5 1 11 3.6l-2.2 3.2c-2.8-1.8-5.6-2.6-8.8-2.6s-6 .8-8.8 2.6z" fill="#FFF1D6" ${L}/><circle cx="14" cy="34" r=".7" fill="${CI}"/><circle cx="20" cy="32.6" r=".7" fill="${CI}"/><circle cx="26" cy="34" r=".7" fill="${CI}"/>`) +
      face + `<path d="M14.2 21.6c1.6 7.6 10 7.6 11.6 0-2 1.6-4 2.2-5.8 2.2s-3.8-.6-5.8-2.2z" fill="#FFF1D6" ${L}/>` +
      `<path d="M12.6 14.2L13.4 6.2l3.4 3.6L20 4.4l3.2 5.4 3.4-3.6.8 8z" fill="${robe2}" ${L}/><circle cx="20" cy="11.4" r="1.1" fill="${acc}" ${L} stroke-width="1"/>`;
    else if (kind === 'queen') half =
      `<path d="M12.8 21c-1.6-10 16-10 14.4 0l1.6 9.5H11.2z" fill="#5B3A8C" ${L}/>` +
      body(`<path d="M13.5 30.2L20 36.5l6.5-6.3" fill="none" ${L}/><path d="M17 33.3l3 3.2 3-3.2" fill="${robe2}" ${L}/>`) +
      `<path d="M31.5 26v-8" ${L}/><circle cx="31.5" cy="16" r="3.2" fill="#FF7BC5" ${L}/><circle cx="31.5" cy="16" r="1.1" fill="${robe2}"/>` +
      face + `<path d="M14.6 14.2l1.4-4 2.2 2.4L20 8.4l1.8 4.2 2.2-2.4 1.4 4z" fill="${robe2}" ${L}/><path d="M13.6 17.5c2-3.4 10.8-3.4 12.8 0" fill="none" stroke="#5B3A8C" stroke-width="2.4"/>`;
    else half =
      `<path d="M7.5 3.5v28" ${L} stroke-width="2"/><path d="M7.5 3.5l3.8 3.2-3.8 3.2" fill="#CFC2E8" ${L}/>` +
      body(`<path d="M11.5 31.6c2 1.8 3.4 1.8 4.3 0 .9 1.8 3.3 1.8 4.2 0 .9 1.8 3.3 1.8 4.2 0 .9 1.8 2.3 1.8 4.3 0-1.4 3.4-4.4 5-8.5 5s-7.1-1.6-8.5-5z" fill="#FFF1D6" ${L}/><circle cx="20" cy="39.3" r="1.6" fill="${robe2}" ${L} stroke-width="1"/>`) +
      `<circle cx="13.6" cy="22" r="2.6" fill="#8A5530" ${L}/><circle cx="26.4" cy="22" r="2.6" fill="#8A5530" ${L}/>` + face +
      `<path d="M26.5 11.5c3-4.5 6-6.5 8.5-7-1 3.5-3.4 6.4-7 8.2z" fill="#FFF1D6" ${L}/><path d="M11.8 15.5c-.4-6.6 16.8-6.6 16.4 0z" fill="${acc}" ${L}/><path d="M11.4 15.5h17.2" ${L} stroke-width="2"/>`;
    const top = `<g transform="translate(20 42) scale(1.12) translate(-20 -42)">${half}</g>`;
    return `<svg class="fig-court" viewBox="0 0 40 84" aria-hidden="true"><g><g>${top}</g><g transform="rotate(180 20 42)">${top}</g></g></svg>`;
  }
  function cardFace(rk, su) {
    const r = RN[rk] || rk, s = suitSvg(su), ct = COURT[rk];
    const mid = !ct ? `<span class="pip">${s}</span>`
      : ct[1] ? courtSvg(ct[0], su)
      : `<span class="ace"><span class="ace-s">${s}</span></span>`;
    const ix = `<span class="ix"><b class="${String(r).length > 1 ? 'two' : ''}">${r}</b><i>${s}</i></span>`;
    return { cls: `${su === 'H' || su === 'D' ? 'red' : ''} ${ct ? 'court ' + ct[0] : ''}`, html: `${ix}<span class="mid">${mid}</span>`, label: `${ct ? ct[2] : r} ${({ S: 'піки', C: 'хрести', H: 'черви', D: 'бубни' })[su]}` };
  }
  function cardHtml(c, extra = '', attrs = '') {
    const f = cardFace(rank(c), suit(c));
    return `<button class="card ${f.cls} ${suit(c) === S.g.trump ? 'trumpy' : ''} ${extra}" ${attrs} aria-label="${f.label}">${f.html}</button>`;
  }
  // переводний: ще нічого не побито, усі карти на столі одного номіналу, у суперника вистачить карт
  function canTransfer(c) {
    const g = S.g;
    if (!g.transfer || isOver() || !opp() || g.attacker === S.me || g.phase !== 'attack' || !g.table.length) return false;
    if (g.table.some(p => p.d || rank(p.a) !== rank(c))) return false;
    return g.table.length + 1 <= Math.min(6, g.opp);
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
    return canTransfer(c) || g.table.some(p => !p.d && beats(c, p.a));
  }
  function durakStatus() {
    const g = S.g, n = esc(oppName());
    const open = g.table.some(p => !p.d), att = g.attacker === S.me;
    const pre = g.log === 'bito' && !g.table.length ? 'Бито. ' : g.log === 'take' && !g.table.length ? (att ? `${n} забрав карти. ` : 'Ти забрав карти. ') : '';
    if (att) {
      if (!g.table.length) return { title: 'Твій хід', hint: pre + 'Ходи будь-якою картою.', mine: true };
      if (g.phase === 'taking') return { title: `${n} бере`, hint: 'Підкинь ще або тисни «Пас».', mine: true };
      if (open) return { title: g.log === 'transfer' ? `Ти перевів на ${n}` : `${n} відбивається`, hint: 'Можеш підкинути карту того ж номіналу.' };
      return { title: `${n} відбився`, hint: 'Підкинь або тисни «Бито».', mine: true };
    }
    if (!g.table.length) return { title: `Ходить ${n}`, hint: pre };
    if (g.log === 'transfer' && open && g.phase === 'attack') return { title: `${n} перевів на тебе!`, hint: g.hand.some(canTransfer) ? 'Бий, переводь назад або «Беру».' : 'Відбивайся або тисни «Беру».', mine: true };
    if (g.phase === 'taking') return { title: 'Ти береш', hint: `${n} може ще підкинути.` };
    if (open) return { title: 'Відбивайся!', hint: g.hand.some(canTransfer) ? 'Бий, переводь або «Беру».' : 'Або тисни «Беру».', mine: true };
    return { title: 'Відбився', hint: `Чекаємо, що вирішить ${n}.` };
  }
  function durakButtons() {
    const g = S.g, att = g.attacker === S.me;
    if (!opp() || isOver()) return '';
    if (att && g.phase === 'taking') return '<button class="btn go" data-act="dk" data-type="done">Пас</button>';
    if (att && g.table.length && !g.table.some(p => !p.d)) return '<button class="btn go" data-act="dk" data-type="done">Бито</button>';
    if (!att && g.phase === 'attack' && g.table.some(p => !p.d)) return (ui.sel && canTransfer(ui.sel) ? '<button class="btn go" data-act="dk-tr" style="--c:var(--mint)">Перевести</button>' : '') + '<button class="btn go" data-act="dk" data-type="take">Беру</button>';
    return '';
  }
  function renderDurak() {
    const g = S.g;
    const backs = Array.from({ length: Math.min(g.opp, 12) }, (_, i) => `<span class="card back" data-fid="b${i}"></span>`).join('');
    const ROT = [-9, 7, -3, 12, -13, 4];
    const pile = `<div class="bito ${g.discard ? '' : 'empty'}" aria-label="Бито: ${g.discard}">${Array.from({ length: Math.min(6, Math.ceil(g.discard / 3)) }, (_, i) => `<span class="card back" style="--rot:${ROT[i]}deg"></span>`).join('')}<span class="cnt">${g.discard ? 'бито ' + g.discard : 'бито'}</span></div>`;
    const selTargets = ui.sel ? g.table.map((p, i) => (!p.d && beats(ui.sel, p.a) ? i : -1)).filter(i => i >= 0) : [];
    const pairs = g.table.length ? g.table.map((p, i) => `
      <div class="pair ${selTargets.includes(i) ? 'target-ok' : ''}" data-act="dk-target" data-i="${i}">
        ${cardHtml(p.a, '', `data-fid="${p.a}" data-act="dk-target" data-i="${i}" tabindex="${selTargets.includes(i) ? 0 : -1}"`)}
        ${p.d ? cardHtml(p.d, 'def', `data-fid="${p.d}" tabindex="-1"`) : ''}
      </div>`).join('') : `<span class="empty-table ${prev.g && prev.g !== S.g && prev.g.table && prev.g.table.length ? 'appear' : ''}">${g.attacker === S.me && !isOver() ? 'Ходи!' : 'Стіл чистий'}</span>`;
    const deck = g.deck
      ? `${g.trumpCard ? cardHtml(g.trumpCard, 'trump', `data-fid="${g.trumpCard}" tabindex="-1"`) : ''}${g.deck > 1 ? '<span class="card back"></span>' : ''}<span class="count">${g.deck} в колоді</span>`
      : `<div class="suit-only" style="color:${g.trump === 'H' || g.trump === 'D' ? '#FF5B4F' : 'var(--cream)'}" aria-label="Козир">${suitSvg(g.trump)}</div><span class="count" style="top:86px">козир</span>`;
    const canAct = g.hand.some(durakPlayable);
    const hand = g.hand.map(c => {
      const ok = durakPlayable(c);
      return cardHtml(c, `${ok ? 'playable' : canAct ? 'dim' : ''} ${ui.sel === c ? 'sel' : ''}`, `data-fid="${c}" data-act="dk-card" data-c="${c}"`);
    }).join('');
    const vl = variantLabel('durak', { transfer: !!g.transfer, deck: g.size || 36 });
    return `<div class="felt">
      ${vl ? `<span class="dk-var">${esc(vl)}</span>` : ''}
      ${pile}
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
    const toss = (target) => {
      const el = $app.querySelector(`.my-hand [data-c="${c}"]`), to = target !== undefined ? $app.querySelector(`.pair[data-i="${target}"]`) : $app.querySelector('.pairs');
      if (el && to) { const a = center(el), b = center(to); el.style.zIndex = 8; el.animate([{ transform: getComputedStyle(el).transform === 'none' ? 'none' : getComputedStyle(el).transform }, { transform: `translate(${(b.x - a.x) * 0.85}px, ${(b.y - a.y) * 0.85}px) rotate(${target !== undefined ? 10 : -4}deg)` }], { duration: 260, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }); }
    };
    if (g.attacker === S.me) { toss(); send({ t: 'move', a: { type: 'attack', card: c } }); haptic('impactOccurred', 'light'); ui.sel = null; return; }
    const targets = g.table.map((p, i) => (!p.d && beats(c, p.a) ? i : -1)).filter(i => i >= 0);
    if (canTransfer(c) && !targets.length) { toss(); send({ t: 'move', a: { type: 'transfer', card: c } }); haptic('impactOccurred', 'medium'); ui.sel = null; return; }
    if (canTransfer(c)) { ui.sel = ui.sel === c ? null : c; if (ui.sel) toast('Тицяй карту на столі, щоб побити, або «Перевести»'); render(); return; }
    if (targets.length === 1 && g.table.filter(p => !p.d).length === 1) { toss(targets[0]); send({ t: 'move', a: { type: 'defend', card: c, target: targets[0] } }); haptic('impactOccurred', 'light'); ui.sel = null; return; }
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
    return { attack: canTransfer(c), pairs: g.table.map((p, i) => (!p.d && beats(c, p.a) ? i : -1)).filter(i => i >= 0) };
  }
  $app.addEventListener('pointerdown', e => {
    const card = e.target.closest('.my-hand .card');
    if (!card || !S.room || S.room.game !== 'durak' || isOver() || e.button > 0) return;
    drag = { card, c: card.dataset.c, x0: e.clientX, y0: e.clientY, id: e.pointerId, moved: false };
    // затиснув і тримаєш — рука розкривається віялом великих карт
    const d = drag;
    d.holdT = setTimeout(() => { if (drag === d && !d.moved) openFan(d, e.clientX); }, 260);
  });

  // ---------- Віяло: зручний вибір карти, коли їх багато ----------
  function openFan(d, x) {
    const hand = S.g.hand;
    if (hand.length < 2) return;
    const W = Math.min(innerWidth, 560) - 56, cw = Math.min(78, Math.max(58, W / 4.4));
    const step = Math.min(cw * 0.78, (W - cw) / (hand.length - 1));
    const total = cw + step * (hand.length - 1), left0 = (innerWidth - total) / 2;
    const hr = $app.querySelector('.my-hand').getBoundingClientRect();
    const fan = document.createElement('div');
    fan.className = 'hand-fan';
    fan.innerHTML = `<div class="fan-bg"></div><div class="fan-row" style="--cw:${cw}px">${hand.map((c, i) => {
      const mid = (hand.length - 1) / 2, rot = (i - mid) * Math.min(5, 34 / hand.length), lift = Math.abs(i - mid) ** 2 * Math.min(2.4, 20 / hand.length);
      return cardHtml(c, durakPlayable(c) ? 'ok' : 'no', `data-c="${c}" style="--w:${cw}px;left:${left0 + i * step}px;--rot:${rot}deg;--lift:${lift}px;--i:${i}" tabindex="-1"`);
    }).join('')}</div><div class="fan-tip"></div>`;
    document.body.appendChild(fan);
    fan.style.setProperty('--base', (innerHeight - hr.bottom + 18) + 'px');
    d.fan = { el: fan, step, left0, cw, idx: -1 };
    d.card.closest('.my-hand').classList.add('fanned');
    haptic('impactOccurred', 'light');
    fanPick(d, x);
  }
  function fanPick(d, x) {
    const f = d.fan, n = S.g.hand.length;
    const i = Math.max(0, Math.min(n - 1, Math.floor((x - f.left0 - (f.cw - f.step) / 2) / f.step)));
    if (i === f.idx) return;
    f.idx = i;
    f.el.querySelectorAll('.card').forEach((c, j) => c.classList.toggle('hot', j === i));
    const c = S.g.hand[i], ok = durakPlayable(c);
    f.el.querySelector('.fan-tip').textContent = ok ? (S.g.attacker === S.me ? 'Відпусти — походити' : canTransfer(c) && !S.g.table.some(p => !p.d && beats(c, p.a)) ? 'Відпусти — перевести' : 'Відпусти — побити') : 'Цією зараз не можна';
    f.el.querySelector('.fan-tip').classList.toggle('no', !ok);
    haptic('selectionChanged');
  }
  function closeFan(d, chosen) {
    const f = d.fan; d.fan = null;
    $app.querySelector('.my-hand')?.classList.remove('fanned');
    f.el.classList.add('closing');
    setTimeout(() => f.el.remove(), 200);
    return chosen;
  }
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
    if (drag.fan) {
      fanPick(drag, e.clientX);
      // повів пальцем високо вгору — тягнемо обрану карту на стіл
      if (dy < -110) {
        const c = S.g.hand[drag.fan.idx], el = $app.querySelector(`.my-hand [data-c="${c}"]`);
        closeFan(drag);
        if (!el) return;
        const r = el.getBoundingClientRect();
        Object.assign(drag, { card: el, c, x0: r.left + r.width / 2, y0: r.top + r.height / 2 });
        startDrag(e);
      } else return;
    }
    if (!drag.moved) { if (Math.hypot(dx, dy) < 8) return; clearTimeout(drag.holdT); startDrag(e); }
    const rot = Math.max(-14, Math.min(14, dx / 14));
    drag.ghost.style.transform = `translate(${e.clientX - drag.offX}px, ${e.clientY - drag.offY}px) rotate(${rot}deg) scale(1.1)`;
    const hit = dropAt(e.clientX, e.clientY);
    $app.querySelectorAll('.drop-hover').forEach(x => x.classList.remove('drop-hover'));
    if (hit.type) { hit.el.classList.add('drop-hover'); if (drag.hover !== hit.el) haptic('selectionChanged'); drag.hover = hit.el; } else drag.hover = null;
  }, { passive: true });
  function endDrag(e, cancel) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    const d = drag; drag = null;
    clearTimeout(d.holdT);
    if (d.fan) {
      const c = S.g.hand[d.fan.idx];
      closeFan(d);
      suppressClick = Date.now();
      if (!cancel && c) clickDurakCard(c);
      return;
    }
    if (!d.moved) return;
    suppressClick = Date.now();
    $app.querySelectorAll('.drop-hover, .drop-ok, .drop-zone, .nope').forEach(x => x.classList.remove('drop-hover', 'drop-ok', 'drop-zone', 'nope'));
    const hit = cancel ? {} : dropAt(e.clientX, e.clientY, d);
    const gr = d.ghost.getBoundingClientRect();
    if (hit.type) {
      ui.dropFrom = { [d.c]: { x: gr.left + gr.width / 2, y: gr.top + gr.height / 2, w: d.ghost.offsetWidth * 1.1 } }; ui.sel = null;
      ui.dropGhost = d.ghost; // привид лишається на місці, поки не прийде відповідь сервера
      mv(hit.type === 'attack' ? { type: S.g.attacker === S.me ? 'attack' : 'transfer', card: d.c } : { type: 'defend', card: d.c, target: hit.target }, 'medium');
      return;
    }
    if (hit.el && hit.el.classList.contains('pair')) toast('Ця карта її не б’є');
    else if (hit.el && S.g.attacker === S.me && !d.t.attack) toast('Цю карту зараз не можна підкинути');
    const back = d.ghost.animate([{ transform: d.ghost.style.transform }, { transform: `translate(${d.rect.left}px, ${d.rect.top}px)` }], { duration: 260, easing: EASE, fill: 'forwards' });
    back.onfinish = () => { d.ghost.remove(); d.card.style.visibility = ''; };
  }
  addEventListener('pointerup', e => endDrag(e, false));
  addEventListener('pointercancel', e => endDrag(e, true));


  // ---------- Як грати ----------
  const mc = (rk, su, extra = '') => { const f = cardFace(rk, su); return `<span class="card ${f.cls} ${extra}" style="--w:52px">${f.html}</span>`; };
  const HELP = {
    durak: {
      fig: `<div class="demo dm-dk"><span class="dk-a">${mc(7, 'S')}</span><span class="dk-d">${mc(10, 'S')}</span><b class="dm-pop dk-bito">Бито!</b><i class="tap dk-t"></i></div><p class="fig-cap">Кладеш карту — суперник б’є старшою тієї ж масті або козирем</p><div class="fig-courts">${[[11, 'S'], [12, 'H'], [13, 'C'], [14, 'D']].map(([r, su]) => `<figure>${mc(r, su)}<figcaption>${COURT[r][2]}</figcaption></figure>`).join('')}</div>`,
      rules: [
        'Колода 36 карт: від шістки до туза. Фігури підписані літерою: В — валет, Д — дама, К — король, Т — туз.',
        'Кожному по 6 карт. Остання карта колоди лежить відкрита — її масть козирна.',
        'Хто ходить, кладе карту. Той, кого атакують, б’є її старшою картою тієї ж масті або козирем.',
        'Підкидати можна карти того ж номіналу, що вже є на столі: до 6 карт і не більше, ніж є в руці в того, хто відбивається.',
        'Відбився — «Бито», карти йдуть у відбій, і хід переходить до нього. Не можеш побити — «Беру»: забираєш усе зі столу.',
        'Після кожного ходу добираєте з колоди до 6 карт. Коли колода скінчилась, хто перший позбувся карт — виграв. Хто лишився з картами — дурак.',
        'Перетягни карту пальцем на стіл, щоб походити, або на конкретну карту, щоб її побити.',
        'Варіанти перед грою: колода 52 (від двійки) і переводний — поки нічого не побито, клади карту того ж номіналу, і тепер відбивається суперник. Перевести можна, лише якщо в нього вистачить карт.',
      ] },
    battleship: {
      fig: `<div class="fig-bs">
        <div class="sea fb-sea">${Array.from({ length: 25 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5; const cls = (r === 1 && (c === 1 || c === 2)) ? 'sunk' : (r === 3 && c === 3) ? 'hit fb-hit' : [[0, 0], [0, 3], [2, 1], [2, 2], [2, 3], [1, 0], [1, 3], [0, 1], [0, 2], [4, 1]].some(([a, b]) => a === r && b === c) ? 'miss' : ''; return `<span class="w ${cls}" style="grid-area:${r + 1}/${c + 1}"></span>`; }).join('')}${shipEl([[1, 1], [1, 2]], 'wreck')}<i class="fb-aim" style="grid-area:4/4"></i><i class="tap bs-t"></i></div>
        ${fleetHtml([4, 3, 3, 2, 2, 1, 1, 1, 1])}
      </div><small class="fig-cap">Затисни палець на морі — приціл; відпусти — постріл</small>`,
      rules: [
        'Флот: один корабель на 4 клітинки, два на 3, три на 2 і чотири на 1. Кораблі не торкаються навіть кутами.',
        'Розстановка: перетягни корабель пальцем, тапни по ньому — повернеться. Або тисни «Перемішати».',
        'По черзі стріляєте по морю суперника. Влучив — стріляєш ще. Мимо — хід переходить.',
        'Важко влучити пальцем? Затисни його на морі — з’явиться приціл зі збільшенням. Веди пальцем і відпусти, щоб вистрілити.',
        'Хто перший потопив увесь флот суперника — той виграв.',
        'Режим «Арсенал» (обирається перед грою): кожному по разу бомба — квадрат 2×2, торпеда — йде рядком зліва до першого корабля, і радар — показує, скільки цілих палуб у квадраті 3×3. Радар забирає хід, бомба й торпеда — як звичайний постріл: влучив — стріляєш ще.',
      ] },
    chess: {
      fig: `<div class="fig-board chess">${Array.from({ length: 25 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5; const L = [[0, 1], [0, 3], [1, 0], [1, 4], [3, 0], [3, 4], [4, 1], [4, 3]].some(([a, b]) => a === r && b === c); return `<span class="sq ${(r + c) % 2 ? 'dark' : ''} ${L ? 'target' : ''}" style="--i:${i % 8}">${i === 12 ? `${pieceHtml('w', 'n')}` : ''}</span>`; }).join('')}<i class="tap ch-t"></i></div><small class="fig-cap">Тапни фігуру — побачиш, куди можна. Кінь ходить буквою «Г»</small>`,
      rules: [
        'Мета — поставити мат: король суперника під ударом, і йому нікуди втекти.',
        'Король — на одну клітинку в будь-який бік. Ферзь — скільки завгодно по прямих і діагоналях. Тура — по прямих. Слон — по діагоналях.',
        'Кінь ходить буквою «Г» і єдиний перестрибує фігури. Пішак іде вперед на одну клітинку (з початкової — на дві), а б’є навскіс.',
        'Є рокіровка, взяття на проході й перетворення пішака на останньому рядку.',
        'Тицяй фігуру, потім клітинку. Точки показують, куди можна піти.',
      ] },
    checkers: {
      fig: `<div class="fig-board checkers ck4">${Array.from({ length: 16 }, (_, i) => { const r = Math.floor(i / 4), c = i % 4; return `<span class="sq ${(r + c) % 2 ? 'dark' : ''} ${r === 1 && c === 2 ? 'fig-land' : ''}">${r === 3 && c === 0 ? '<span class="chk w fig-jump"></span>' : r === 2 && c === 1 ? '<span class="chk b fig-taken"></span>' : ''}</span>`; }).join('')}<i class="tap ck-t"></i></div><small class="fig-cap">Перестрибуєш шашку суперника — вона знімається</small>`,
      rules: [
        'Шашки ходять навскіс уперед на одну клітинку, лише по темних полях.',
        'Бити обов’язково, і вперед, і назад: перестрибуєш шашку суперника на вільне поле за нею. Можна бити кілька поспіль.',
        'Дійшла до останнього ряду — стає дамкою (★): ходить і б’є навскіс на будь-яку відстань.',
        'Програє той, у кого не лишилось шашок або ходів.',
      ] },
    connect4: {
      fig: `<div class="c4 fig-c4"><div class="cols">${Array.from({ length: 5 }, (_, c) => `<span class="col">${Array.from({ length: 4 }, (_, r) => { const d = { '3,0': 'p0', '2,1': 'p0', '1,2': 'p0', '3,1': 'p1', '3,2': 'p1', '2,2': 'p1', '3,3': 'p1', '2,3': 'p0', '1,3': 'p1', '3,4': 'p0' }[r + ',' + c]; const w = ['3,0', '2,1', '1,2', '0,3'].includes(r + ',' + c); return `<span class="hole">${d ? `<span class="disc4 ${d} ${w ? 'win' : ''}"></span>` : r === 0 && c === 3 ? '<span class="disc4 p0 win fig-drop"></span>' : ''}</span>`; }).join('')}</span>`).join('')}</div><i class="tap c4-t"></i></div><small class="fig-cap">Тапни стовпчик — фішка впаде донизу. Збери 4 в ряд</small>`,
      rules: [
        'По черзі кидаєте фішки в стовпчики — вони падають на саме дно.',
        'Збери 4 свої фішки в ряд: по горизонталі, вертикалі або діагоналі.',
        'Якщо поле заповнилось, а четвірки нема — нічия.',
      ] },
    reversi: {
      fig: `<div class="fig-rv"><span class="disc c0"></span><span class="disc c1 f1"></span><span class="disc c1 f2"></span><span class="rv-slot"><span class="disc c0 fig-place"></span></span><i class="tap rv-t"></i></div><small class="fig-cap">Затиснув білі між своїми — вони стали твоїми</small>`,
      rules: [
        'Став фішку так, щоб між нею й іншою твоєю фішкою опинився ряд фішок суперника. Вони перевертаються на твій колір.',
        'Затискати можна по горизонталі, вертикалі й діагоналі, кілька напрямків одразу.',
        'Ходити можна лише туди, де щось перевернеться — такі місця позначені точками. Нема ходу — пропускаєш.',
        'Коли ходів нема в обох, рахуємо: у кого більше фішок, той виграв.',
      ] },
    dots: {
      fig: `<div class="fig-dots"><svg viewBox="0 0 160 160"><rect class="bx p0 fbx" x="29" y="29" width="42" height="42" rx="9"/><g class="lns"><line x1="20" y1="20" x2="80" y2="20" class="ln p0"/><line x1="20" y1="20" x2="20" y2="80" class="ln p1"/><line x1="80" y1="20" x2="80" y2="80" class="ln p1"/><line x1="20" y1="80" x2="80" y2="80" class="ln p0 fl"/><line x1="80" y1="20" x2="140" y2="20" class="ln p1"/><line x1="80" y1="80" x2="80" y2="140" class="ln p0"/></g>${[20, 80, 140].flatMap(y => [20, 80, 140].map(x => `<circle class="dot" cx="${x}" cy="${y}" r="7"/>`)).join('')}</svg><i class="tap dt-t"></i></div><small class="fig-cap">Четверта сторона — і квадрат твій</small>`,
      rules: [
        'По черзі проводите одну лінію між двома сусідніми крапками.',
        'Замкнув четверту сторону квадрата — він твій, і ти ходиш ще раз.',
        'Коли всі лінії проведено, у кого більше квадратів — той виграв.',
        'Порада: не став третю сторону квадрата — суперник його забере.',
      ] },
    rps: {
      fig: `<div class="fig-rps"><span class="e1">${ICON.rock}</span><span class="ar">б’є</span><span class="e2">${ICON.scissors}</span><span class="ar">б’ють</span><span class="e3">${ICON.paper}</span><span class="ar">б’є</span><span class="e1">${ICON.rock}</span></div><small class="fig-cap">Обидва обирають одночасно — побачите вибір разом. До трьох перемог</small>`,
      rules: [
        'Обидва потай обираєте: камінь, ножиці або папір.',
        'Камінь тупить ножиці, ножиці ріжуть папір, папір накриває камінь. Однакові — нічия в раунді.',
        'Граємо до трьох перемог у раундах.',
      ] },
    gomoku: {
      fig: `<div class="fig-board gomoku gm5">${Array.from({ length: 36 }, (_, i) => { const r = Math.floor(i / 6), c = i % 6; const k = [[5, 0], [4, 1], [3, 2], [2, 3], [1, 4]].findIndex(([a, b]) => a === r && b === c); const o = [[4, 2], [3, 3], [2, 2]].some(([a, b]) => a === r && b === c); return `<span class="sq ${c === 0 ? 'e-l' : ''} ${c === 5 ? 'e-r' : ''} ${r === 0 ? 'e-t' : ''} ${r === 5 ? 'e-b' : ''}">${k >= 0 ? `<span class="stone s0 win fig-five" style="--i:${k}"></span>` : o ? '<span class="stone s1"></span>' : ''}</span>`; }).join('')}<i class="tap gm-t"></i></div><small class="fig-cap">Тапни клітинку — з’явиться камінь, тапни ще раз — поставиш</small>`,
      rules: [
        'По черзі ставите камінці на поле 15×15.',
        'Перший, хто збере 5 своїх підряд — по горизонталі, вертикалі чи діагоналі, — виграв.',
        'Стеж за відкритими трійками й четвірками суперника: їх треба закривати одразу.',
      ] },
    corners: {
      fig: `<div class="demo dm-cn"><div class="cn-grid">${Array.from({ length: 25 }, (_, i) => { const r = Math.floor(i / 5), c = i % 5; return `<span class="${(r + c) % 2 ? 'd' : ''} ${r < 2 && c > 2 ? 'goal' : ''}"></span>`; }).join('')}</div><i class="cn-p b1"></i><i class="cn-p b2"></i><i class="cn-p mv"></i><i class="cn-dot d1"></i><i class="cn-dot d2"></i><i class="tap cn-t"></i></div><p class="fig-cap">Стрибай через будь-які шашки — хоч кілька разів за хід — до жовтого кута</p>`,
      rules: [
        'У кожного 9 шашок у своєму куті. Треба перевести всі в протилежний кут — туди, де стоять шашки суперника.',
        'Хід: на сусідню клітинку вгору, вниз, вліво чи вправо. Або стрибок через будь-яку шашку на вільну клітинку за нею — стрибків за хід може бути кілька.',
        'Бити не можна, шашки тільки переставляються.',
        'Хто першим заповнив чужий кут — виграв. Якщо це зробив той, хто починав, у другого ще один хід — встигне теж, тоді нічия.',
        'Після 30-го ходу ніхто не має лишатися вдома: хто засидівся — програв.',
      ] },
    stop10: {
      fig: `<div class="demo dm-st"><div class="st-mini"><i class="a">0,00</i><i class="b">1,00</i><i class="c">2,00</i><i class="d">3,00</i><i class="h">?,??</i><i class="r">9,96<small>−0,04</small></i></div><i class="tap st-t"></i></div><p class="fig-cap">Через 3 секунди цифри зникнуть — рахуй про себе і тисни на 10</p>`,
      rules: [
        'Після старту йде секундомір. Через 3 секунди цифри зникають.',
        'Натисни, коли, на твою думку, мине рівно 10 секунд.',
        'Хто ближче до 10,00 — бере раунд. Гра до 3 виграних раундів.',
        'Час рахує твій телефон, тож інтернет не заважає.',
      ] },
    reaction: {
      fig: `<div class="demo dm-rx"><div class="rx-mini"><i class="w">Чекай…</i><i class="g">Тисни!</i><i class="r">231 мс</i></div><i class="tap rx-t"></i></div><p class="fig-cap">Поки червоне — чекай. Зелене — тисни. Раніше — фальстарт</p>`,
      rules: [
        'Екран червоний — чекай. Щойно спалахне зеленим — тисни якнайшвидше.',
        'Хто швидше — бере раунд. Час рахує твій телефон, тож інтернет не заважає.',
        'Натиснув до зеленого — фальстарт, раунд програно.',
        'Гра до 3 виграних раундів.',
      ] },
    tug: {
      fig: `<div class="demo dm-tug"><span class="tg-l">Ти</span><div class="tg-rope"><i class="tg-line me"></i><i class="tg-line op"></i><b class="tg-knot"></b></div><span class="tg-r">Кент</span><span class="dm-btn tg-btn">Тягни!</span><i class="tap tg-t"></i></div><p class="fig-cap">Що частіше тапаєш — то швидше вузол їде до твоєї лінії</p>`,
      rules: [
        'Після відліку тапай кнопку «Тягни!» якнайшвидше — кожен тап тягне канат до тебе.',
        'Перетягнув вузол за свою лінію — раунд твій.',
        'Гра до 2 виграних раундів.',
      ] },
    twentyone: {
      fig: `<div class="demo dm-bj"><span class="bj-a">${mc(10, 'H')}</span><span class="bj-b">${mc(13, 'C')}</span><span class="bj-c">${mc(7, 'S')}</span><span class="bj-sum"><i class="s1">14</i><i class="s2">21</i></span><b class="dm-pop bj-ok">21!</b><span class="dm-btn bj-btn">Ще карту</span><i class="tap bj-t"></i></div><p class="fig-cap">10 + король (4) = 14 → ще карту → 7 → рівно 21</p>`,
      rules: [
        'Колода 36 карт. Валет — 2 очки, дама — 3, король — 4, туз — 11, решта — за номіналом.',
        'Кожному по дві карти. По черзі добираєте («Ще карту») або зупиняєтесь («Досить»).',
        'Чужих карт не видно, лише скільки їх. Відкриваються в кінці раунду.',
        'Більше 21 — перебір, раунд програно. Два тузи — золоте очко, б’є все.',
        'Хто ближче до 21 — бере раунд. Гра до 5 виграних раундів.',
      ] },
    bulls: {
      fig: `<div class="demo dm-bc"><div class="bc-dslots">${[1, 2, 3, 4].map((d, i) => `<span class="bc-slot on" style="--i:${i}"><i>${d}</i></span>`).join('')}</div><div class="dm-pop bc-res"><span class="bc-g">1234</span><span class="bc-b">1</span><span class="bc-k">2</span></div></div><p class="fig-cap">Загадано 1 5 4 3: «1» на місці — бик, «3» і «4» є, але не там — дві корови</p>`,
      rules: [
        'Кожен загадує число з 4 різних цифр (можна з нулем на початку).',
        'По черзі вгадуєте число суперника. На кожну спробу гра каже, скільки биків і корів.',
        'Бик — цифра є і стоїть на своєму місці. Корова — цифра є, але на іншому місці.',
        'Наприклад, загадано 1234, спроба 1543: бик — 1, корови — 4 і 3.',
        'Хто першим вгадав — виграв. Якщо вгадав той, хто починав, у другого ще одна спроба: вгадає — нічия.',
      ] },
    airhockey: {
      fig: `<div class="demo dm-ah"><div class="ah-rink"><i class="ah-goal top"></i><i class="ah-goal bot"></i><i class="ah-mid"></i><b class="ah-puck"></b><b class="ah-mal"></b><b class="dm-pop ah-gol">Гол!</b></div><i class="tap ah-t"></i></div><p class="fig-cap">Тягни свою биту пальцем і бий шайбу у ворота зверху</p>`,
      rules: [
        'Гра наживо: обидва водять своїми битами одночасно.',
        'Тягни биту пальцем по своїй (нижній) половині столу. Через центральну лінію заходити не можна.',
        'Відбивай шайбу у ворота суперника вгорі й захищай свої внизу. Сильніше махнеш — швидше полетить.',
        'Пропустив — шайба повертається до тебе, через секунду гра триває. Хто перший забив 7 — виграв.',
        'Якщо хтось вийшов із гри, стіл стає на паузу, поки він не повернеться.',
      ] },
    ttt: {
      fig: `<div class="ttt fig-ttt">${['X', 'O', '', '', 'X', 'O', '', '', 'X'].map(v => `<span class="cell ${v ? '' : 'empty'} ${v === 'X' ? 'win' : ''}">${v === 'X' ? X_SVG : v === 'O' ? O_SVG : ''}</span>`).join('')}<svg class="strike fig-strike" viewBox="0 0 300 300"><line x1="22" y1="22" x2="278" y2="278" pathLength="100"/></svg><i class="tap tt-t"></i></div><small class="fig-cap">Тапни клітинку. Три в ряд — перемога</small>`,
      rules: [
        'Поле 3×3. По черзі ставите хрестик і нолик.',
        'Три свої в ряд — по горизонталі, вертикалі чи діагоналі — і ти виграв.',
        'Поле заповнилось без трійки — нічия.',
      ] },
  };
  function openHelp(game) {
    document.getElementById('sheet')?.remove();
    const h = HELP[game], gm = GAMES[game];
    const el = document.createElement('div');
    el.id = 'sheet';
    el.innerHTML = `<div class="sh-bg"></div>
      <section class="sh" role="dialog" aria-modal="true" aria-label="Як грати: ${esc(gm.name)}" style="--c:${gm.color}">
        <div class="sh-grab"></div>
        <header><h2>Як грати</h2><span class="gamechip">${esc(gm.name)}</span></header>
        <div class="fig">${h.fig}</div>
        <ul class="rules">${h.rules.map((r, i) => `<li style="--i:${i}">${r}</li>`).join('')}</ul>
        <button class="btn go" data-sh="close">Зрозуміло</button>
      </section>`;
    document.body.appendChild(el);
    el.addEventListener('click', e => { if (e.target.closest('[data-sh="close"]') || e.target.classList.contains('sh-bg')) closeHelp(); });
    // свайп униз закриває
    const sh = el.querySelector('.sh');
    let y0 = null, dy = 0;
    sh.addEventListener('pointerdown', e => { if (sh.scrollTop <= 0) { y0 = e.clientY; dy = 0; } });
    sh.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translateY(${dy}px)`; });
    const up = () => { if (y0 === null) return; y0 = null; if (dy > 90) closeHelp(); else sh.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' }); sh.style.transform = ''; };
    sh.addEventListener('pointerup', up); sh.addEventListener('pointercancel', up);
    el.querySelector('.sh-bg').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    sh.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1.05)' });
    if (tg) tg.BackButton.show();
    haptic('impactOccurred', 'light');
  }
  function closeHelp() {
    const el = document.getElementById('sheet');
    if (!el || el.dataset.closing) return;
    el.dataset.closing = 1;
    const sh = el.querySelector('.sh');
    el.querySelector('.sh-bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'forwards' });
    sh.animate([{ transform: getComputedStyle(sh).transform === 'none' ? 'none' : getComputedStyle(sh).transform }, { transform: 'translateY(105%)' }], { duration: 240, easing: 'cubic-bezier(.5,0,.75,0)', fill: 'forwards' }).onfinish = () => el.remove();
    if (tg && S.screen !== 'room') tg.BackButton.hide();
  }

  // ---------- Миттєвий відгук: анімація починається в момент кліку ----------
  // Ключ ходу запам'ятовуємо; коли прийде відповідь сервера, та сама анімація продовжується з того ж моменту (--od)
  const opt = { key: null, t: 0 };
  function optSet(key) { opt.key = key; opt.t = performance.now(); }
  function optStyle(key) {
    if (opt.key !== key) return '';
    const ago = performance.now() - opt.t;
    return ago < 1500 ? `--od:${Math.round(ago)}ms;` : '';
  }
  function premove(pieceEl, targetEl) {
    if (!pieceEl || !targetEl) return;
    const a = center(pieceEl), b = center(targetEl);
    pieceEl.style.zIndex = 6;
    pieceEl.animate([{ transform: 'none' }, { transform: `translate(${(b.x - a.x) * 0.55}px, ${(b.y - a.y) * 0.55 - 10}px) scale(1.22)`, offset: 0.55 }, { transform: `translate(${b.x - a.x}px, ${b.y - a.y}px) scale(1.08)` }],
      { duration: 240, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' });
    $app.querySelectorAll('.sq.sel, .sq.target').forEach(x => x.classList.remove('sel', 'target'));
  }
  function instant(d, el) {
    const g = S.g, me = S.me;
    switch (d.act) {
      case 'ttt': {
        el.innerHTML = g.marks[me] === 'X' ? X_SVG : O_SVG;
        el.classList.add('fresh'); el.classList.remove('empty');
        optSet('t' + d.i); break;
      }
      case 'c4': {
        const col = +d.col; let r = -1;
        for (let i = 5; i >= 0; i--) if (g.b[i][col] === null) { r = i; break; }
        if (r < 0) return;
        el.children[r].innerHTML = `<span class="disc4 ${me === g.first ? 'p0' : 'p1'} drop" style="--d:${r + 1}"></span>`;
        optSet('c' + r + ',' + col); break;
      }
      case 'rv': {
        el.insertAdjacentHTML('beforeend', `<span class="disc c${me} placed"></span>`);
        $app.querySelectorAll('.sq.hint').forEach(x => x.classList.remove('hint'));
        optSet('r' + d.r + ',' + d.c); break;
      }
      case 'gm': {
        el.insertAdjacentHTML('beforeend', `<span class="stone ${me === g.first ? 's0' : 's1'} placed"></span>`);
        optSet('g' + d.r + ',' + d.c); break;
      }
      case 'dot': {
        const ln = el.nextElementSibling;
        if (ln) { ln.classList.add('p' + me, 'lastln', 'draw'); $app.querySelectorAll('.dots .lastln').forEach(x => x !== ln && x.classList.remove('lastln')); }
        el.remove();
        optSet('d' + d.k + d.r + ',' + d.c); break;
      }
      case 'rps': {
        const L = $app.querySelector('.rps-hand.me');
        if (L) { L.querySelector('.e').innerHTML = RPS[d.p][0]; L.className = 'rps-hand me chosen-in'; }
        el.classList.add('chosen');
        $app.querySelectorAll('.rps-pick .btn').forEach(b => (b.disabled = true));
        optSet('p' + d.p); break;
      }
    }
  }

  // ---------- Події ----------
  const mv = (a, h = 'light') => { send({ t: 'move', a }); haptic('impactOccurred', h); };
  // Швидкий тап: ігрові дії спрацьовують на відпусканні пальця, не чекаючи «click»
  // (на iPhone click приходить із затримкою, через що анімація стартувала пізно)
  const FAST = new Set(['ttt', 'chess', 'chk', 'c4', 'rv', 'dot', 'rps', 'fire', 'dk-card', 'dk-target', 'dk', 'bs']);
  let tapDown = null, fastTapAt = 0;
  $app.addEventListener('pointerdown', e => {
    const el = e.target.closest('[data-act]');
    tapDown = el && e.isPrimary && FAST.has(el.dataset.act) ? { el, x: e.clientX, y: e.clientY, t: Date.now(), id: e.pointerId } : null;
  }, true);
  document.addEventListener('click', e => {
    const el = e.target.closest('[data-act]');
    if (!el || !$app.contains(el)) return;
    if (Date.now() - fastTapAt < 700 && FAST.has(el.dataset.act)) return; // уже оброблено швидким тапом
    act(el);
  });
  function act(el) {
    const d = el.dataset;
    switch (d.act) {
      case 'create': {
        if ($app.classList.contains('leaving')) break;
        const start = opts => { leaveHome(el); send({ t: 'create', game: d.game, opts, vsBot: ui.mode === 'bot', level: ui.level }); haptic('impactOccurred', 'medium'); };
        if (VARIANTS[d.game]) openVariants(d.game, start); else start();
        break;
      }
      case 'mode': setMode(d.m); $app.querySelector('.table-cta') && renderHome(); break;
      case 'mascot': openMascot(); break;
      case 'new-table': if ($app.classList.contains('leaving')) break; leaveHome(el); send({ t: 'create', vsBot: ui.mode === 'bot', level: ui.level }); haptic('impactOccurred', 'medium'); break;
      case 'pick': {
        const p = S.room && S.room.proposal;
        // кент уже запропонував цю гру — погоджуємось на його правила без зайвих питань
        if (VARIANTS[d.game] && !(p && p.game === d.game && p.by !== S.room.me)) { openVariants(d.game, opts => { send({ t: 'pick', game: d.game, opts }); haptic('impactOccurred', 'light'); }); break; }
        send({ t: 'pick', game: d.game }); haptic('impactOccurred', 'light'); el.animate([{ transform: 'scale(1)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 220 }); break;
      }
      case 'accept': send({ t: 'accept' }); haptic('impactOccurred', 'medium'); break;
      case 'decline': send({ t: 'decline' }); break;
      case 'spin': send({ t: 'spin', opts: allOpts() }); haptic('impactOccurred', 'medium'); break;
      case 'table': send({ t: 'table' }); break;
      case 'target': send({ t: 'series', target: +d.v }); setSeg($app.querySelector('.seg.target'), 'v', d.v); haptic('selectionChanged'); break;
      case 'mix': send({ t: 'series', mix: !(S.room.series && S.room.series.mix) }); haptic('selectionChanged'); break;
      case 'new-series': send({ t: 'new-series' }); haptic('impactOccurred', 'medium'); break;
      case 'level': setLevel(d.l); break;
      case 'help': openHelp(d.game); break;
      case 'sound': { const on = sfx.toggle(); el.classList.toggle('off', !on); el.setAttribute('aria-pressed', on); toast(on ? 'Звук увімкнено' : 'Звук вимкнено'); break; }
      case 'home': goHome(); break;
      case 'share': share(); break;
      case 'copy': copy(S.room.invite); break;
      case 'ttt': if (myTurn() && S.g.board[+d.i] === null) { instant(d, el); mv({ cell: +d.i }); } break;
      case 'chess': clickChess(d.sq); break;
      case 'promo': send({ t: 'move', a: { ...ui.promo, promotion: d.p } }); ui.promo = null; ui.sel = null; render(); break;
      case 'chk': clickCheckers(d.k); break;
      case 'c4': if (myTurn() && S.g.b[0][+d.col] === null) { instant(d, el); mv({ col: +d.col }); } break;
      case 'rv': if (myTurn()) { if (S.g.moves.some(([r, c]) => r === +d.r && c === +d.c)) { instant(d, el); mv({ r: +d.r, c: +d.c }); } else if (S.g.b[+d.r][+d.c] === null) toast('Сюди не можна — тицяй на точки-підказки'); } break;
      case 'gm': if (Date.now() - gPtrAt > 700) gTap(+d.r, +d.c); break; // пальцем — обробляє pointer-логіка вище; тут клавіатура
      case 'gm-go': gPlace(); break;
      case 'dot': if (myTurn()) { instant(d, el); mv({ k: d.k, r: +d.r, c: +d.c }); } break;
      case 'rps': if (!S.g.mine && !isOver()) { instant(d, el); mv({ pick: d.p }, 'medium'); } break;
      case 'cn': {
        if (!myTurn() || isOver()) break;
        const k = d.k, g = S.g;
        if (ui.sel && g.moves[ui.sel] && g.moves[ui.sel].includes(k)) { const from = ui.sel.split(',').map(Number), to = k.split(',').map(Number); ui.sel = null; mv({ from, to }); break; }
        if (g.moves[k]) { ui.sel = ui.sel === k ? null : k; haptic('selectionChanged'); render(); }
        else if (ui.sel) { ui.sel = null; render(); }
        break;
      }
      case 'bj': if (myTurn()) mv({ type: d.type }, d.type === 'hit' ? 'light' : 'medium'); break;
      case 'bc-key': case 'bc-del': case 'bc-ok': case 'bc-rand': bullsKey(d); break;
      case 'wpn': { if (!myTurn()) break; ui.bsW = d.w === 'shot' || ui.bsW === d.w ? null : d.w; haptic('selectionChanged'); render(); break; }
      case 'fire': if (myTurn() && Date.now() - suppressClick > 400) fire(+d.r, +d.c); break;
      case 'bs': mv({ type: d.type }); break;
      case 'dk-card': if (Date.now() - suppressClick > 400) clickDurakCard(d.c); break;
      case 'dk-target': if (ui.sel) { const el2 = $app.querySelector(`.my-hand [data-c="${ui.sel}"]`); if (el2) { const a = center(el2), b = center(el); el2.style.zIndex = 8; el2.animate([{ transform: 'translateY(-22px)' }, { transform: `translate(${(b.x - a.x) * 0.85}px, ${(b.y - a.y) * 0.85}px) rotate(10deg)` }], { duration: 260, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }); } mv({ type: 'defend', card: ui.sel, target: +d.i }); ui.sel = null; } break;
      case 'dk': mv({ type: d.type }, 'medium'); break;
      case 'dk-tr': if (ui.sel && canTransfer(ui.sel)) { const c = ui.sel; ui.sel = null; const el2 = $app.querySelector(`.my-hand [data-c="${c}"]`), to = $app.querySelector('.pairs'); if (el2 && to) { const a = center(el2), b = center(to); el2.style.zIndex = 8; el2.animate([{ transform: 'translateY(-22px)' }, { transform: `translate(${(b.x - a.x) * 0.85}px, ${(b.y - a.y) * 0.85}px) rotate(-4deg)` }], { duration: 260, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'forwards' }); } mv({ type: 'transfer', card: c }, 'medium'); } break;
      case 'resign':
        if (ui.resignArm > Date.now()) { send({ t: 'resign' }); ui.resignArm = 0; }
        else { ui.resignArm = Date.now() + 3000; render(); setTimeout(() => { if (ui.resignArm && ui.resignArm <= Date.now()) { ui.resignArm = 0; S.screen === 'room' && render(); } }, 3100); }
        break;
      case 'draw-offer': send({ t: 'draw-offer' }); break;
      case 'draw-decline': send({ t: 'draw-decline' }); break;
      case 'rematch': send({ t: 'rematch' }); break;
    }
  }
  $app.addEventListener('submit', e => {
    e.preventDefault();
    const code = (e.target.code.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) return toast('Код — це 6 букв і цифр, як K7F2QX');
    send({ t: 'join', room: code });
  });
  $app.addEventListener('input', e => { if (e.target.id === 'code') ui.joinCode = e.target.value; });

  function share() {
    const link = S.room.invite;
    const text = S.room.game ? `Го в «${GAMES[S.room.game].name}»? Кімната ${S.room.id}` : `Сідай за стіл — граємо що захочемо. Стіл ${S.room.id}`;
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

  // реєструється останнім: інші обробники pointerup (перетягування, приціл) уже відпрацювали
  addEventListener('pointerup', e => {
    const d = tapDown; tapDown = null;
    if (!d || e.pointerId !== d.id) return;
    if (Date.now() - d.t > 600 || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) return;
    if (Date.now() - suppressClick < 60) return; // це був drag / приціл / поворот корабля
    if (!d.el.isConnected || !$app.contains(d.el)) return;
    fastTapAt = Date.now();
    act(d.el);
  });
  addEventListener('pointercancel', () => { tapDown = null; });

  render();
  connect();
})();
// build 11
