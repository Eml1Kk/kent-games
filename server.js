require('./env');
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const { WebSocketServer } = require('ws');

const AI = require('./bots');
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

function createRoom(game) {
  let id; do id = newId(); while (rooms.has(id));
  const room = { id, game, seats: [null, null], state: GAMES[game].create(0), starter: 0, scores: [0, 0], rematch: [false, false], drawOffer: null, end: null, scored: false, touched: Date.now() };
  rooms.set(id, room);
  return room;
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
  const w = room.state.winner;
  if (w === null || w === undefined || room.scored) return;
  room.scored = true;
  if (w === 0 || w === 1) room.scores[w]++;
  room.drawOffer = null;
}

function broadcast(room) {
  room.touched = Date.now();
  for (const ws of sockets(room)) {
    const me = seatOf(room, ws.pid);
    ws.send(JSON.stringify({
      t: 'state',
      room: {
        id: room.id, game: room.game, me, invite: inviteLink(room.id),
        players: room.seats.map((s, i) => s ? { name: s.name, photo: s.photo, online: online(room, i), bot: !!s.bot } : null),
        scores: room.scores, rematch: room.rematch, drawOffer: room.drawOffer, end: room.end, level: room.level || null,
      },
      g: GAMES[room.game].view(room.state, me),
    }));
  }
  scheduleBot(room);
}

// ---------- Бот-суперник ----------
const isOver = room => room.state.winner !== null && room.state.winner !== undefined;
function doRematch(room, seat) {
  room.rematch[seat] = true;
  if (room.rematch[0] && room.rematch[1]) {
    room.starter = 1 - room.starter;
    room.state = GAMES[room.game].create(room.starter);
    room.rematch = [false, false];
    room.end = null; room.scored = false; room.drawOffer = null;
  }
}
function scheduleBot(room) {
  const bs = room.seats.findIndex(s => s && s.bot);
  if (bs < 0 || room.botTimer) return;
  const G = GAMES[room.game];
  let act = null;
  if (isOver(room)) { if (room.rematch[1 - bs] && !room.rematch[bs]) act = () => doRematch(room, bs); }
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
  const quick = room.game === 'rps' || (room.game === 'battleship' && room.state.phase === 'setup');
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
    ws.send(JSON.stringify({ t: 'hello', name: ws.name }));
    return;
  }
  if (!ws.pid) return err(ws, 'Спершу підключись');

  if (msg.t === 'create') {
    if (!GAMES[msg.game]) return err(ws, 'Такої гри нема');
    const room = createRoom(msg.game);
    room.seats[0] = { pid: ws.pid, name: ws.name, photo: ws.photo };
    if (msg.vsBot) { room.seats[1] = { pid: 'bot', name: 'Бот', photo: null, bot: true }; room.level = ['easy', 'normal', 'hard'].includes(msg.level) ? msg.level : 'normal'; }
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
      room.seats[seat] = { pid: ws.pid, name: ws.name, photo: ws.photo };
    }
    ws.roomId = room.id;
    return broadcast(room);
  }

  const room = rooms.get(ws.roomId);
  if (!room) return ws.send(JSON.stringify({ t: 'gone' }));
  const seat = seatOf(room, ws.pid);
  if (seat < 0) return;
  const over = room.state.winner !== null && room.state.winner !== undefined;

  switch (msg.t) {
    case 'move': {
      if (!room.seats[1]) return err(ws, 'Чекаємо на суперника');
      const e = GAMES[room.game].move(room.state, seat, msg.a || {});
      if (e) return err(ws, e);
      if (room.state.winner !== null && room.state.winner !== undefined) room.end ||= { by: 'game' };
      room.drawOffer = null;
      finishIfOver(room);
      return broadcast(room);
    }
    case 'resign': {
      if (over || !room.seats[1]) return;
      room.state.winner = 1 - seat;
      room.end = { by: 'resign', seat };
      finishIfOver(room);
      return broadcast(room);
    }
    case 'draw-offer': {
      if (over || !room.seats[1]) return;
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
      if (!over) return;
      doRematch(room, seat);
      return broadcast(room);
    }
    case 'leave': {
      ws.roomId = null;
      return broadcast(room);
    }
  }
}

// ---------- HTTP ----------
const app = express();
if (BOT_TOKEN) require('./bot')({ app, token: BOT_TOKEN, publicUrl: PUBLIC_URL, onUsername: u => { if (!BOT_USERNAME) BOT_USERNAME = u; } });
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
  for (const [id, r] of rooms) if (now - r.touched > 6 * 3600e3 && !sockets(r).length) rooms.delete(id);
}, 30000);

server.listen(PORT, () => console.log(`Гра запущена: ${PUBLIC_URL}  (порт ${PORT})`));

// Безкоштовний Render засинає через 15 хв без вхідного трафіку, і перший вхід потім триває ~хвилину.
// Раз на 10 хв стукаємо самі собі через публічну адресу — це рахується як вхідний запит.
if (process.env.RENDER_EXTERNAL_URL && !process.env.NO_KEEPALIVE) {
  setInterval(() => { fetch(`${PUBLIC_URL}/health`).catch(() => {}); }, 10 * 60 * 1000).unref();
}

// ---------- Бот ----------
if (!BOT_TOKEN) {
  console.log('BOT_TOKEN не задано — працює лише веб-версія (зручно для тестів у браузері).');
}
