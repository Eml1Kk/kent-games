require('./env');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');

const AI = require('./bots');
const store = require('./store');
const GAMES = {
  ttt: require('./game-ttt'),
  checkers: require('./game-checkers'),
  chess: require('./game-chess'),
  durak: require('./game-durak'),
  battleship: require('./game-battleship'),
  connect4: require('./game-connect4'),
  reversi: require('./game-reversi'),
  dots: require('./game-dots'),
  rps: require('./game-rps'),
  gomoku: require('./game-gomoku'),
  airhockey: require('./game-airhockey'),
  twentyone: require('./game-21'),
  bulls: require('./game-bulls'),
  reaction: require('./game-reaction'),
  tug: require('./game-tug'),
  corners: require('./game-corners'),
  stop10: require('./game-stop10'),
};

const PORT = process.env.PORT || 3000;
const BOT_TOKEN = process.env.BOT_TOKEN || '';
// На Render адреса підставляється сама (RENDER_EXTERNAL_URL)
const PUBLIC_URL = (process.env.PUBLIC_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
let BOT_USERNAME = process.env.BOT_USERNAME || '';
const APP_NAME = process.env.APP_NAME || ''; // short name з BotFather /newapp (необов'язково)

// ---------- Telegram initData ----------
function checkInitData(initData) {
  if (!BOT_TOKEN || !initData) return null;
  try {
    const p = new URLSearchParams(initData);
    const hash = p.get('hash');
    p.delete('hash');
    const dcs = [...p.entries()].map(([k, v]) => `${k}=${v}`).sort().join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const calc = crypto.createHmac('sha256', secret).update(dcs).digest('hex');
    if (calc !== hash) return null;
    const user = JSON.parse(p.get('user') || 'null');
    return user ? { id: 'tg' + user.id, name: user.first_name || user.username || 'Гравець', photo: user.photo_url || null } : null;
  } catch { return null; }
}

// ---------- Кімнати ----------
const rooms = new Map();
const newId = () => crypto.randomBytes(4).toString('base64url').replace(/[-_]/g, 'x').slice(0, 6).toUpperCase();

function inviteLink(id) {
  if (BOT_USERNAME && APP_NAME) return `https://t.me/${BOT_USERNAME}/${APP_NAME}?startapp=${id}`;
  if (BOT_USERNAME) return `https://t.me/${BOT_USERNAME}?start=${id}`;
  return `${PUBLIC_URL}/?room=${id}`;
}

// Кімната = стіл на вечір. На столі може й не бути гри (game === null): тоді гравці
// обирають, у що грати далі. Рахунок і історія партій накопичуються за весь вечір.
// Варіанти правил: лише відомі ключі й значення, решта — за замовчуванням
function cleanOpts(game, o) {
  o = o && typeof o === 'object' ? o : {};
  if (game === 'durak') return { deck: +o.deck === 52 ? 52 : 36, transfer: !!o.transfer };
  if (game === 'battleship') return { mode: o.mode === 'arsenal' ? 'arsenal' : 'classic' };
  return {};
}
function createRoom(game, opts) {
  let id; do id = newId(); while (rooms.has(id));
  const gopts = game ? cleanOpts(game, opts) : {};
  const room = {
    id, game: game || null, gopts, seats: [null, null], state: game ? GAMES[game].create(0, gopts) : null, starter: 0,
    scores: [0, 0], rematch: [false, false], drawOffer: null, end: null, scored: false, touched: Date.now(),
    series: { target: 0, mix: false, champion: null }, // target 0 — вільна гра; 3/5/7 — до стількох перемог
    proposal: null, history: [], spin: null,
  };
  rooms.set(id, room);
  return room;
}
function startGame(room, game, spun, opts) {
  room.game = game;
  room.gopts = cleanOpts(game, opts);
  room.starter = room.history.length % 2; // першим ходить по черзі
  room.state = GAMES[game].create(room.starter, room.gopts);
  room.rematch = [false, false]; room.end = null; room.scored = false; room.drawOffer = null;
  room.proposal = null;
  room.spin = spun ? { game, t: Date.now() } : null;
}
function toTable(room) {
  room.game = null; room.state = null; room.proposal = null; room.gopts = {};
  room.rematch = [false, false]; room.end = null; room.scored = false; room.drawOffer = null; room.spin = null;
}
// Маскот гравця: колір, обличчя, шапка — лише числа в межах
const MASCOT_N = { c: 8, f: 5, h: 7 };
function cleanMascot(m) {
  if (!m || typeof m !== 'object') return null;
  const out = {};
  for (const k in MASCOT_N) { const v = Math.floor(+m[k]); out[k] = v >= 0 && v < MASCOT_N[k] ? v : 0; }
  return out;
}

function seatOf(room, pid) { return room.seats.findIndex(s => s && s.pid === pid); }

function sockets(room) {
  const out = [];
  for (const ws of wss.clients) if (ws.roomId === room.id) out.push(ws);
  return out;
}

function online(room, seat) {
  const s = room.seats[seat];
  if (s && s.bot) return true;
  return !!s && sockets(room).some(ws => ws.pid === s.pid);
}

function finishIfOver(room) {
  const w = room.state && room.state.winner;
  if (w === null || w === undefined || room.scored) return;
  room.scored = true;
  if (w === 0 || w === 1) room.scores[w]++;
  room.drawOffer = null;
  room.history.push({ g: room.game, w });
  if (room.history.length > 60) room.history.shift();
  const t = room.series.target;
  if (t && (w === 0 || w === 1) && room.scores[w] >= t && room.series.champion === null) room.series.champion = w;
}

function broadcast(room) {
  room.touched = Date.now();
  for (const ws of sockets(room)) {
    const me = seatOf(room, ws.pid);
    ws.send(JSON.stringify({
      t: 'state',
      room: {
        id: room.id, game: room.game, opts: room.gopts || {}, me, invite: inviteLink(room.id),
        players: room.seats.map((s, i) => s ? { name: s.name, photo: s.photo, online: online(room, i), bot: !!s.bot, mascot: s.mascot || null } : null),
        scores: room.scores, rematch: room.rematch, drawOffer: room.drawOffer, end: room.end, level: room.level || null,
        series: room.series, proposal: room.proposal, history: room.history.slice(-24), spin: room.spin,
      },
      g: room.game ? GAMES[room.game].view(room.state, me) : null,
    }));
  }
  scheduleBot(room);
  scheduleNudges(room);
  store.save(room);
}

// ---------- Нагадування в Telegram ----------
// Якщо від гравця чекають ходу (чи він потрібен за столом), а його нема онлайн — через 25 с бот пише в Telegram.
// Одне нагадування на одну відсутність: лічильник скидається, щойно гравець знову зайшов.
let tgBot = null;
const GAME_NAMES = { airhockey: 'Аерохокей', twentyone: '21', bulls: 'Бики і корови', reaction: 'Реакція', tug: 'Канат', corners: 'Куточки', stop10: 'Стоп на 10', durak: 'Дурак', battleship: 'Морський бій', chess: 'Шахи', checkers: 'Шашки', connect4: '4 в ряд', reversi: 'Реверсі', dots: 'Крапки', rps: 'Камінь, ножиці, папір', gomoku: 'П’ять у ряд', ttt: 'Хрестики-нолики' };
const NUDGE_MS = +process.env.NUDGE_MS || 25000;
// для локальної перевірки без Telegram: NUDGE_LOG=1 — нагадування пишуться в консоль, і для гостей теж
const NUDGE_LOG = process.env.NUDGE_LOG === '1';
function nudgeText(room, seat) {
  const other = room.seats[1 - seat];
  if (!other || other.bot) return null;
  const who = other.name || 'Кент';
  if (room.game && !isOver(room)) {
    const G = GAMES[room.game];
    let need = false;
    try { need = AI.needsAct(room.game, room.state, seat, G); } catch { need = false; }
    return need ? `${who} чекає на тебе: «${GAME_NAMES[room.game] || room.game}», твій хід!` : null;
  }
  if (room.proposal && room.proposal.by !== seat && room.series.champion === null) return `${who} кличе зіграти в «${GAME_NAMES[room.proposal.game] || room.proposal.game}». Заходь за стіл!`;
  if (isOver(room) && room.rematch[1 - seat] && !room.rematch[seat]) return `${who} хоче реванш у «${GAME_NAMES[room.game] || room.game}»`;
  return null;
}
function scheduleNudges(room) {
  room.nudged ||= [0, 0]; room.nudgeT ||= [null, null];
  for (const seat of [0, 1]) {
    const s = room.seats[seat];
    if (!s || s.bot || !(String(s.pid).startsWith('tg') || NUDGE_LOG)) continue;
    if (online(room, seat)) { room.nudged[seat] = 0; clearTimeout(room.nudgeT[seat]); room.nudgeT[seat] = null; continue; }
    if (!tgBot || room.nudged[seat] || room.nudgeT[seat] || !nudgeText(room, seat)) continue;
    room.nudgeT[seat] = setTimeout(async () => {
      room.nudgeT[seat] = null;
      if (!rooms.has(room.id) || online(room, seat) || room.nudged[seat]) return;
      const text = nudgeText(room, seat);
      if (!text) return;
      room.nudged[seat] = Date.now();
      await tgBot.notify(String(s.pid).slice(2), text, room.id);
    }, NUDGE_MS);
  }
}

// ---------- Бот-суперник ----------
const isOver = room => !!room.state && room.state.winner !== null && room.state.winner !== undefined;
function doRematch(room, seat) {
  room.rematch[seat] = true;
  if (room.rematch[0] && room.rematch[1]) {
    room.starter = 1 - room.starter;
    room.state = GAMES[room.game].create(room.starter, room.gopts || {});
    room.rematch = [false, false];
    room.end = null; room.scored = false; room.drawOffer = null;
  }
}
function scheduleBot(room) {
  const bs = room.seats.findIndex(s => s && s.bot);
  if (bs < 0 || room.botTimer) return;
  let act = null;
  const G = room.game && GAMES[room.game];
  // за столом бот погоджується на будь-яку гру, яку запропонували
  if (!G) { if (room.proposal && room.proposal.by !== bs) act = () => startGame(room, room.proposal.game, false, room.proposal.opts); }
  else if (isOver(room)) { if (room.rematch[1 - bs] && !room.rematch[bs]) act = () => doRematch(room, bs); }
  else if (room.drawOffer === 1 - bs) act = () => { room.drawOffer = null; }; // бот від нічиєї відмовляється
  else if (AI.needsAct(room.game, room.state, bs, G)) act = () => {
    let a = null;
    try { a = AI.decide(room.game, room.state, bs, G, room.level); } catch (e) { console.error('bot', e); }
    let e = a ? G.move(room.state, bs, a) : 'no move';
    if (e) { const f = AI.fallback(room.game, room.state, bs, G); e = f ? G.move(room.state, bs, f) : e; }
    if (e) { console.error('Бот не зміг сходити:', room.game, e); room.state.winner = 1 - bs; room.end = { by: 'resign', seat: bs }; }
    if (isOver(room)) room.end ||= { by: 'game' };
    finishIfOver(room);
  };
  if (!act) return;
  const quick = !room.game || room.game === 'rps' || (room.game === 'battleship' && room.state.phase === 'setup');
  const delay = quick ? 700 + Math.random() * 400 : room.game === 'durak' ? 450 + Math.random() * 350 : 300 + Math.random() * 300;
  room.botTimer = setTimeout(() => {
    room.botTimer = null;
    if (!rooms.has(room.id)) return;
    act();
    broadcast(room);
  }, delay);
}

const err = (ws, text) => ws.send(JSON.stringify({ t: 'error', text }));

function handle(ws, msg) {
  if (msg.t === 'hello') {
    const tg = checkInitData(msg.initData);
    const guest = msg.guest || {};
    ws.pid = tg ? tg.id : 'g' + String(guest.id || crypto.randomUUID()).slice(0, 40);
    ws.name = tg ? tg.name : String(guest.name || 'Гість').slice(0, 24);
    ws.photo = tg ? tg.photo : null;
    ws.mascot = cleanMascot(msg.mascot);
    ws.send(JSON.stringify({ t: 'hello', name: ws.name }));
    return;
  }
  if (msg.t === 'ping') return ws.send(JSON.stringify({ t: 'pong', c: msg.c })); // для оцінки затримки в іграх наживо
  if (!ws.pid) return err(ws, 'Спершу підключись');

  if (msg.t === 'create') {
    if (msg.game && !GAMES[msg.game]) return err(ws, 'Такої гри нема');
    const room = createRoom(msg.game || null, msg.opts); // без гри — просто стіл, гру оберете разом
    room.seats[0] = { pid: ws.pid, name: ws.name, photo: ws.photo, mascot: ws.mascot };
    if (msg.vsBot) { room.seats[1] = { pid: 'bot', name: 'Бот', photo: null, bot: true, mascot: { c: 5, f: 4, h: 6 } }; room.level = ['easy', 'normal', 'hard'].includes(msg.level) ? msg.level : 'normal'; }
    ws.roomId = room.id;
    return broadcast(room);
  }
  if (msg.t === 'join') {
    const room = rooms.get(String(msg.room || '').toUpperCase());
    if (!room) return ws.send(JSON.stringify({ t: 'gone' }));
    let seat = seatOf(room, ws.pid);
    if (seat < 0) {
      seat = room.seats.findIndex(s => !s);
      if (seat < 0) return err(ws, 'У цій кімнаті вже двоє гравців');
      room.seats[seat] = { pid: ws.pid, name: ws.name, photo: ws.photo, mascot: ws.mascot };
    } else if (ws.mascot) room.seats[seat].mascot = ws.mascot; // маскот міг змінитись між візитами
    ws.roomId = room.id;
    return broadcast(room);
  }

  const room = rooms.get(ws.roomId);
  if (!room) return ws.send(JSON.stringify({ t: 'gone' }));
  const seat = seatOf(room, ws.pid);
  if (seat < 0) return;
  const over = isOver(room);
  const atTable = !room.game || over; // можна обирати наступну гру

  // аерохокей: куди тягне биту — без повної розсилки стану, фізика сама розішле кадр
  // інші ігри наживо: швидкий ввід (тап) без повної розсилки — кадр розішле цикл
  if (msg.t === 'rt') {
    const G = room.game && GAMES[room.game];
    if (G && G.input && !over && room.seats[1 - seat] && online(room, 1 - seat)) {
      const r = G.input(room.state, seat, msg);
      if (r) { if (isOver(room)) room.end ||= { by: 'game' }; finishIfOver(room); broadcast(room); }
    }
    return;
  }
  if (msg.t === 'ah') { if (room.game === 'airhockey' && !over) GAMES.airhockey.aim(room.state, seat, +msg.x, +msg.y); return; }

  switch (msg.t) {
    // ---- стіл: вибір гри, формат вечора, маскот ----
    case 'pick': {
      if (!GAMES[msg.game]) return err(ws, 'Такої гри нема');
      if (!atTable) return err(ws, 'Спершу дограйте партію');
      if (room.series.champion !== null) return err(ws, 'Серію завершено — почніть нову');
      if (!room.seats[1 - seat]) return err(ws, 'Чекаємо кента — поклич його за стіл');
      const other = room.seats[1 - seat];
      if (room.proposal && room.proposal.by !== seat && room.proposal.game === msg.game) startGame(room, msg.game, false, room.proposal.opts);
      else if (other.bot) startGame(room, msg.game, false, msg.opts);
      else room.proposal = { game: msg.game, by: seat, opts: cleanOpts(msg.game, msg.opts) };
      return broadcast(room);
    }
    case 'accept': {
      if (!atTable || !room.proposal || room.proposal.by === seat) return;
      startGame(room, room.proposal.game, false, room.proposal.opts);
      return broadcast(room);
    }
    case 'decline': {
      if (room.proposal) room.proposal = null;
      return broadcast(room);
    }
    case 'spin': { // «Мікс»: випадкова гра, не та сама, що щойно
      if (!atTable || room.series.champion !== null) return;
      if (!room.seats[1 - seat]) return err(ws, 'Чекаємо кента — поклич його за стіл');
      const last = room.history.length ? room.history[room.history.length - 1].g : room.game;
      const pool = Object.keys(GAMES).filter(g => g !== last);
      const g = pool[Math.floor(Math.random() * pool.length)];
      startGame(room, g, true, msg.opts && msg.opts[g]); // кожен має свої улюблені правила — беремо того, хто крутив
      return broadcast(room);
    }
    case 'table': {
      if (room.game && !over) return err(ws, 'Партія ще йде — дограй або здайся');
      toTable(room);
      return broadcast(room);
    }
    case 'series': {
      const t = [0, 3, 5, 7].includes(+msg.target) ? +msg.target : room.series.target;
      room.series.target = t;
      if (typeof msg.mix === 'boolean') room.series.mix = msg.mix;
      // переможець серії рахується заново під новий поріг
      const w = t ? [0, 1].find(i => room.scores[i] >= t) : undefined;
      room.series.champion = w === undefined ? null : w;
      return broadcast(room);
    }
    case 'new-series': {
      if (room.game && !over) return;
      room.scores = [0, 0]; room.history = []; room.series.champion = null;
      toTable(room);
      return broadcast(room);
    }
    case 'mascot': {
      ws.mascot = cleanMascot(msg.mascot);
      room.seats[seat].mascot = ws.mascot;
      return broadcast(room);
    }
    case 'move': {
      if (!room.game) return;
      if (!room.seats[1]) return err(ws, 'Чекаємо на суперника');
      const e = GAMES[room.game].move(room.state, seat, msg.a || {});
      if (e) return err(ws, e);
      if (room.state.winner !== null && room.state.winner !== undefined) room.end ||= { by: 'game' };
      room.drawOffer = null;
      finishIfOver(room);
      return broadcast(room);
    }
    case 'resign': {
      if (!room.game || over || !room.seats[1]) return;
      room.state.winner = 1 - seat;
      room.end = { by: 'resign', seat };
      finishIfOver(room);
      return broadcast(room);
    }
    case 'draw-offer': {
      if (!room.game || over || !room.seats[1]) return;
      if (room.drawOffer === 1 - seat) {
        room.state.winner = 'draw';
        room.end = { by: 'agreed' };
        finishIfOver(room);
      } else room.drawOffer = seat;
      return broadcast(room);
    }
    case 'draw-decline': {
      if (room.drawOffer === 1 - seat) room.drawOffer = null;
      return broadcast(room);
    }
    case 'rematch': {
      if (!over || room.series.champion !== null) return;
      doRematch(room, seat);
      return broadcast(room);
    }
    case 'leave': {
      ws.roomId = null;
      return broadcast(room);
    }
  }
}

// ---------- Ігри в реальному часі (аерохокей) ----------
// Один спільний цикл: ~60 кроків фізики на секунду, кадр гравцям — кожен другий крок (~30 разів/с).
// Якщо хтось вийшов — стіл на паузі.
let rtN = 0;
setInterval(() => {
  const now = Date.now();
  rtN++;
  for (const room of rooms.values()) {
    const G = room.game && GAMES[room.game];
    if (!G || !G.tick || !room.state || isOver(room)) { room.rtLast = 0; continue; }
    if (!room.seats[0] || !room.seats[1] || !online(room, 0) || !online(room, 1)) { room.rtLast = 0; continue; }
    if (!room.rtLast) room.rtLast = now - 16;
    const dt = Math.min(0.05, (now - room.rtLast) / 1000);
    room.rtLast = now;
    const bots = room.seats.map((st, i) => (st && st.bot ? { seat: i, level: room.level || 'normal' } : null)).filter(Boolean);
    const r = G.tick(room.state, dt, bots);
    if (r) {
      if (isOver(room)) room.end ||= { by: 'game' };
      finishIfOver(room);
      broadcast(room);
    }
    if (G.frame && (rtN % 2 === 0 || r)) {
      const msg = JSON.stringify({ t: 'ah', f: G.frame(room.state) });
      for (const ws of sockets(room)) ws.send(msg);
    }
  }
}, 16);

// ---------- HTTP ----------
const app = express();
if (NUDGE_LOG) tgBot = { notify: async (chat, text, room) => { console.log('NUDGE', chat, room, text); return true; } };
if (BOT_TOKEN) tgBot = require('./bot')({ app, token: BOT_TOKEN, publicUrl: PUBLIC_URL, onUsername: u => { if (!BOT_USERNAME) BOT_USERNAME = u; } });
app.get('/config.js', (_, res) => {
  res.type('js').send(`window.KENT_CONFIG=${JSON.stringify({ bot: BOT_USERNAME, app: APP_NAME })};`);
});
const PUBLIC_FILES = { '/': 'index.html', '/index.html': 'index.html', '/app.js': 'app.js', '/style.css': 'style.css' };
for (const [route, file] of Object.entries(PUBLIC_FILES)) app.get(route, (_, res) => res.sendFile(path.join(__dirname, file)));
app.get('/health', (_, res) => res.send('ok'));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', ws => {
  ws.isAlive = true;
  ws.on('pong', () => (ws.isAlive = true));
  ws.on('message', raw => {
    let msg; try { msg = JSON.parse(raw); } catch { return; }
    try { handle(ws, msg); } catch (e) { console.error(e); err(ws, 'Щось зламалось на сервері'); }
  });
  ws.on('close', () => { const r = rooms.get(ws.roomId); if (r) setTimeout(() => broadcast(r), 50); });
});

setInterval(() => {
  for (const ws of wss.clients) { if (!ws.isAlive) ws.terminate(); else { ws.isAlive = false; ws.ping(); } }
  const now = Date.now();
  const idle = store.enabled ? 14 * 24 * 3600e3 : 6 * 3600e3;
  for (const [id, r] of rooms) if (now - r.touched > idle && !sockets(r).length) { rooms.delete(id); store.remove(id); }
}, 30000);

// Столи, збережені до перезапуску, повертаємо в пам'ять
store.loadAll().then(list => {
  for (const r of list) {
    if (!r || !r.id || rooms.has(r.id)) continue;
    r.series ||= { target: 0, mix: false, champion: null }; r.history ||= []; r.proposal ||= null; r.spin = null; r.gopts ||= {};
    // гру прибрали з каталогу — повертаємо стіл до вибору гри
    if (r.game && !GAMES[r.game]) { r.game = null; r.state = null; r.rematch = [false, false]; r.end = null; r.scored = false; r.drawOffer = null; }
    if (r.proposal && !GAMES[r.proposal.game]) r.proposal = null;
    if (r.game && !GAMES[r.game]) toTable(r);
    rooms.set(r.id, r);
  }
  if (list.length) console.log(`Повернув столів: ${list.length}`);
});
server.listen(PORT, () => console.log(`Гра запущена: ${PUBLIC_URL}  (порт ${PORT})${store.enabled ? ', столи зберігаються' : ''}`));

// Безкоштовний Render засинає через 15 хв без вхідного трафіку, і перший вхід потім триває ~хвилину.
// Раз на 10 хв стукаємо самі собі через публічну адресу — це рахується як вхідний запит.
if (process.env.RENDER_EXTERNAL_URL && !process.env.NO_KEEPALIVE) {
  setInterval(() => { fetch(`${PUBLIC_URL}/health`).catch(() => {}); }, 10 * 60 * 1000).unref();
}

// ---------- Бот ----------
if (!BOT_TOKEN) {
  console.log('BOT_TOKEN не задано — працює лише веб-версія (зручно для тестів у браузері).');
}
