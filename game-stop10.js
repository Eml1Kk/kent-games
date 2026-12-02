// «Стоп на 10»: секундомір стартує, через 3 секунди цифри ховаються — зупини його якомога ближче до 10,00 с.
// Час міряє телефон кожного (від миті, коли сам побачив старт), тож мережа не заважає. Ближче — бере раунд. До 3 перемог.
const TO = 3, GOAL = 10000, MAX = 20000;

function create(firstSeat = 0) {
  return { realtime: true, first: firstSeat, wins: [0, 0], to: TO, round: 1, winner: null, phase: 'ready', t: 0, ms: [null, null], last: null, lastRound: null, seq: 0, runSeq: 0, botMs: [null, null] };
}
function newRound(s) { s.phase = 'run'; s.t = 0; s.ms = [null, null]; s.runSeq = ++s.seq; s.botMs = [null, null]; }
function endRound(s) {
  const d = s.ms.map(v => (v === null ? Infinity : Math.abs(v - GOAL)));
  const w = d[0] === d[1] ? 'draw' : d[0] < d[1] ? 0 : 1;
  if (w !== 'draw') s.wins[w]++;
  s.lastRound = { round: s.round, ms: s.ms.slice(), w, n: ++s.seq };
  if (w !== 'draw' && s.wins[w] >= s.to) { s.winner = w; s.phase = 'over'; return; }
  s.round++; s.phase = 'pause'; s.t = 0;
}
function stop(s, seat, ms) {
  if (s.phase !== 'run' || s.ms[seat] !== null) return null;
  ms = Math.round(+ms);
  if (!Number.isFinite(ms) || ms < 0) return null;
  s.ms[seat] = Math.min(ms, MAX);
  if (s.ms[0] !== null && s.ms[1] !== null) endRound(s);
  return null;
}
function tick(s, dt, bots = []) {
  if (s.winner !== null) return null;
  s.t += dt;
  if (s.phase === 'ready' && s.t > 1.5) { newRound(s); return 'update'; }
  if (s.phase === 'pause' && s.t > 2.6) { newRound(s); return 'update'; }
  if (s.phase === 'run') {
    for (const b of bots) {
      if (s.ms[b.seat] !== null) continue;
      if (s.botMs[b.seat] === null) {
        const sd = { easy: 900, normal: 450, hard: 200 }[b.level] || 450;
        let g = 0; for (let i = 0; i < 6; i++) g += Math.random(); g = (g - 3) / 1.0; // ≈ нормальний розподіл
        s.botMs[b.seat] = Math.max(4000, Math.round(GOAL + g * sd));
      }
      if (s.t * 1000 >= s.botMs[b.seat]) { stop(s, b.seat, s.botMs[b.seat]); return 'update'; }
    }
    if (s.t * 1000 > MAX + 1000) { endRound(s); return 'update'; }
  }
  return null;
}
function move(s, seat, a) {
  if (!a || a.type !== 'stop') return 'Невідома дія';
  return stop(s, seat, a.ms);
}
function view(s, seat) {
  const me = seat < 0 ? 0 : seat;
  return { realtime: true, phase: s.phase, round: s.round, wins: s.wins, to: s.to, run: s.runSeq, ms: s.phase === 'run' ? s.ms.map((v, i) => (i === me ? v : v === null ? null : -1)) : s.ms, first: s.first, winner: s.winner, turn: null, last: s.last, lastRound: s.lastRound };
}
module.exports = { create, move, view, tick };
