// Реверсі (Отелло) 8×8. Чорні ходять першими. Якщо ходів нема — хід переходить автоматично.
const DIRS = [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

function create(firstSeat = 0) {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  b[3][3] = 1; b[4][4] = 1; b[3][4] = 0; b[4][3] = 0; // колір 0 = чорні, 1 = білі
  return { b, black: firstSeat, turn: 0, winner: null, last: null, passed: null, flipped: [] };
}

function flips(b, r, c, color) {
  if (b[r][c] !== null) return [];
  const out = [];
  for (const [dr, dc] of DIRS) {
    const line = [];
    let rr = r + dr, cc = c + dc;
    while (inB(rr, cc) && b[rr][cc] === 1 - color) { line.push([rr, cc]); rr += dr; cc += dc; }
    if (line.length && inB(rr, cc) && b[rr][cc] === color) out.push(...line);
  }
  return out;
}

function legal(b, color) {
  const out = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (flips(b, r, c, color).length) out.push([r, c]);
  return out;
}

const colorOf = (s, seat) => (seat === s.black ? 0 : 1);
const seatOf = (s, color) => (color === 0 ? s.black : 1 - s.black);
const count = (b, color) => b.flat().filter(x => x === color).length;

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  const color = colorOf(s, seat);
  if (s.turn !== color) return 'Зараз не твій хід';
  const { r, c } = a || {};
  if (!inB(r, c)) return 'Не та клітинка';
  const f = flips(s.b, r, c, color);
  if (!f.length) return 'Сюди не можна — треба перевернути хоч одну фішку';
  s.b[r][c] = color;
  for (const [rr, cc] of f) s.b[rr][cc] = color;
  s.last = [r, c]; s.flipped = f; s.passed = null;
  if (legal(s.b, 1 - color).length) s.turn = 1 - color;
  else if (legal(s.b, color).length) s.passed = seatOf(s, 1 - color);
  else {
    const me = count(s.b, color), op = count(s.b, 1 - color);
    s.winner = me === op ? 'draw' : me > op ? seat : 1 - seat;
  }
  return null;
}

function view(s) {
  return {
    b: s.b, black: s.black, turn: seatOf(s, s.turn), winner: s.winner, last: s.last, flipped: s.flipped,
    passed: s.passed, moves: s.winner === null ? legal(s.b, s.turn) : [],
    counts: [count(s.b, colorOf(s, 0)), count(s.b, colorOf(s, 1))],
  };
}

module.exports = { create, move, view };
