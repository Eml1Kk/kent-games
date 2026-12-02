// Довгі нарди на двох. 24 лунки, у кожного 15 шашок, усі стартують із «голови».
// Обидва ходять в один бік, бити не можна: на лунку із чужою шашкою ставати не можна.
// Кожен гравець рахує лунки «по-своєму»: 0 — голова, 18–23 — дім. Голова суперника — навпроти (зсув на 12).
// З голови за хід знімається одна шашка; виняток — перший хід із дублем 6-6, 4-4 чи 3-3: дві.
// Не можна будувати «паркан» із 6 лунок підряд, якщо попереду нього немає жодної шашки суперника.
// Треба використати якомога більше кубиків; якщо можна лише один — більший.
const N = 24;

const absOf = (seat, p) => (seat === 0 ? p : (p + 12) % N);
const ownOf = (seat, abs) => (seat === 0 ? abs : (abs + 12) % N);
const roll = () => 1 + Math.floor(Math.random() * 6);

function create(firstSeat = 0) {
  const c = [Array(N).fill(0), Array(N).fill(0)];
  c[0][0] = 15; c[1][0] = 15;
  const s = { c, off: [0, 0], turn: firstSeat, first: firstSeat, turns: [0, 0], dice: null, left: [], head: 0, winner: null, last: null, seq: 0, pass: null };
  startTurn(s, firstSeat);
  return s;
}

function ownerAt(s, abs) {
  if (s.c[0][ownOf(0, abs)]) return 0;
  if (s.c[1][ownOf(1, abs)]) return 1;
  return -1;
}
const allHome = (s, seat) => s.c[seat].slice(0, 18).every(x => !x);
function headLimit(s, seat) {
  const d = s.dice;
  return s.turns[seat] === 0 && d && d[0] === d[1] && [6, 4, 3].includes(d[0]) ? 2 : 1;
}

// «Паркан»: 6 лунок підряд мої, а попереду (по шляху суперника) — жодної його шашки
function primeViolation(s, seat) {
  const opp = 1 - seat;
  for (let q = 0; q + 5 < N; q++) {
    let ok = true;
    for (let k = q; k < q + 6 && ok; k++) if (!s.c[seat][ownOf(seat, absOf(opp, k))]) ok = false;
    if (!ok) continue;
    let ahead = false;
    for (let k = q + 6; k < N && !ahead; k++) if (s.c[opp][k]) ahead = true;
    if (!ahead) return true;
  }
  return false;
}

// Один крок кубиком d із лунки from (свої координати). to = 24 — викинув з дошки.
function stepOk(s, seat, from, d) {
  const c = s.c[seat];
  if (!c[from]) return null;
  if (from === 0 && s.head >= headLimit(s, seat)) return null;
  let to = from + d;
  if (to < N) {
    if (ownerAt(s, absOf(seat, to)) === 1 - seat) return null;
  } else {
    if (!allHome(s, seat)) return null;
    if (to > N) for (let p = 18; p < from; p++) if (c[p]) return null; // більшим кубиком — лише з найдальшої
    to = N;
  }
  return to;
}
function apply(s, seat, from, to, d) {
  s.c[seat][from]--;
  if (to >= N) s.off[seat]++; else s.c[seat][to]++;
  if (from === 0) s.head++;
  s.left.splice(s.left.indexOf(d), 1);
}
const clone = s => ({ ...s, c: [s.c[0].slice(), s.c[1].slice()], off: s.off.slice(), left: s.left.slice(), turns: s.turns.slice() });

// Усі одиничні кроки без урахування «використай максимум»
function rawMoves(s, seat) {
  const out = [];
  for (const d of new Set(s.left)) for (let p = 0; p < N; p++) {
    const to = stepOk(s, seat, p, d);
    if (to === null) continue;
    const t = clone(s);
    apply(t, seat, p, to, d);
    if (to < N && primeViolation(t, seat)) continue;
    out.push({ from: p, to, die: d, next: t });
  }
  return out;
}
// Скільки кубиків максимум можна зіграти з цього стану
function maxUse(s, seat, memo = new Map()) {
  if (!s.left.length) return 0;
  const key = s.c[seat].join(',') + '|' + s.off[seat] + '|' + s.left.join('') + '|' + s.head;
  if (memo.has(key)) return memo.get(key);
  let best = 0;
  for (const m of rawMoves(s, seat)) {
    best = Math.max(best, 1 + maxUse(m.next, seat, memo));
    if (best === s.left.length) break;
  }
  memo.set(key, best);
  return best;
}
// Дозволені ходи з урахуванням правил «максимум кубиків» і «якщо один — більший»
function legalMoves(s, seat) {
  if (s.winner !== null || s.turn !== seat || !s.left.length) return [];
  const memo = new Map();
  const total = maxUse(s, seat, memo);
  if (!total) return [];
  let ms = rawMoves(s, seat).filter(m => 1 + maxUse(m.next, seat, memo) === total);
  if (total === 1 && s.left.length === 2 && s.left[0] !== s.left[1]) {
    const big = Math.max(...s.left);
    if (ms.some(m => m.die === big)) ms = ms.filter(m => m.die === big);
  }
  return ms;
}

function startTurn(s, seat) {
  // кидаємо кубики; якщо ходити нічим — хід переходить (на практиці — рідко і ненадовго)
  for (let i = 0; i < 12; i++) {
    s.turn = seat; s.head = 0;
    const a = roll(), b = roll();
    s.dice = [a, b];
    s.left = a === b ? [a, a, a, a] : [a, b];
    if (legalMoves(s, seat).length) return;
    s.pass = { seat, dice: [a, b], n: ++s.seq };
    s.turns[seat]++;
    seat = 1 - seat;
  }
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз ходить суперник';
  if (!a || a.type !== 'move') return 'Невідома дія';
  const from = a.from | 0, die = a.die | 0;
  const m = legalMoves(s, seat).find(x => x.from === from && x.die === die);
  if (!m) {
    if (!s.c[seat][from]) return 'Тут нема твоїх шашок';
    if (from === 0 && s.head >= headLimit(s, seat)) return 'З голови — лише одна шашка за хід';
    return 'Так ходити не можна';
  }
  apply(s, seat, from, m.to, die);
  s.last = { seat, from, to: m.to, die, n: ++s.seq };
  s.pass = null;
  if (s.off[seat] === 15) { s.winner = seat; s.left = []; return null; }
  if (!s.left.length || !legalMoves(s, seat).length) { s.turns[seat]++; startTurn(s, 1 - seat); }
  return null;
}

function view(s, seat) {
  const me = seat < 0 ? 0 : seat;
  return {
    c: s.c, off: s.off, turn: s.turn, first: s.first, dice: s.dice, left: s.left, winner: s.winner, last: s.last, pass: s.pass,
    head: s.head, moves: s.turn === me ? legalMoves(s, me).map(m => ({ from: m.from, to: m.to, die: m.die })) : [],
  };
}

module.exports = { create, move, view, legalMoves, absOf, ownOf };
