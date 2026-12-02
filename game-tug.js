// «Канат»: обидва якнайшвидше тапають, кожен тап тягне канат на себе.
// Хто перетягнув вузол за свою лінію — бере раунд. Гра до 2 виграних раундів.
const TO = 2, PULL = 32; // на скільки тапів треба переважити суперника
const MAX_RATE = 16;      // більше тапів за секунду не рахуємо — від автоклікерів

function create(firstSeat = 0) {
  return { realtime: true, first: firstSeat, wins: [0, 0], to: TO, round: 1, winner: null, phase: 'count', t: 0, pos: 0, taps: [0, 0], win: [[], []], last: null, lastRound: null, seq: 0, botAcc: 0 };
}
function newRound(s) { s.phase = 'count'; s.t = 0; s.pos = 0; s.taps = [0, 0]; s.win = [[], []]; s.botAcc = 0; }

function pull(s, seat, now) {
  if (s.phase !== 'play') return false;
  const w = s.win[seat];
  while (w.length && now - w[0] > 1) w.shift();
  if (w.length >= MAX_RATE) return false;
  w.push(now);
  s.taps[seat]++;
  s.pos += seat === 0 ? 1 : -1; // >0 — до гравця 0
  if (Math.abs(s.pos) >= PULL) {
    const w2 = s.pos > 0 ? 0 : 1;
    s.wins[w2]++;
    s.lastRound = { round: s.round, w: w2, taps: s.taps.slice(), time: Math.round(s.t * 10) / 10, n: ++s.seq };
    if (s.wins[w2] >= s.to) { s.winner = w2; s.phase = 'over'; }
    else { s.round++; s.phase = 'pause'; s.t = 0; }
    return 'update';
  }
  return true;
}

function tick(s, dt, bots = []) {
  if (s.winner !== null) return null;
  s.t += dt;
  if (s.phase === 'count' && s.t >= 3) { s.phase = 'play'; s.t = 0; return 'update'; }
  if (s.phase === 'pause' && s.t >= 2.2) { newRound(s); return 'update'; }
  // рівні сили — через 25 с раунд бере той, у чий бік вузол
  if (s.phase === 'play' && s.t > 25 && s.pos !== 0) { s.pos = s.pos > 0 ? PULL - 1 : -(PULL - 1); return pull(s, s.pos > 0 ? 0 : 1, s.t) === 'update' ? 'update' : null; }
  if (s.phase === 'play') {
    for (const b of bots) {
      const rate = { easy: 5.2, normal: 7, hard: 9 }[b.level] || 7;
      s.botAcc += dt * rate * (0.8 + Math.random() * 0.4);
      while (s.botAcc >= 1) { s.botAcc--; const r = pull(s, b.seat, s.t); if (r === 'update') return 'update'; }
    }
  }
  return null;
}

// швидкий ввід (без повної розсилки): лише тап
function input(s, seat) { const r = pull(s, seat, s.t); return r === 'update' ? 'update' : null; }
function frame(s) { return { pos: s.pos, ph: s.phase, t: Math.round(s.t * 10) / 10, taps: s.taps }; }

function move(s, seat, a) {
  if (!a || a.type !== 'tap') return 'Невідома дія';
  input(s, seat);
  return null;
}
function view(s) {
  return { realtime: true, phase: s.phase, round: s.round, wins: s.wins, to: s.to, pos: s.pos, pull: PULL, taps: s.taps, first: s.first, winner: s.winner, turn: null, last: s.last, lastRound: s.lastRound, t: s.t };
}

module.exports = { create, move, view, tick, input, frame };
