// Крапки й квадратики: поле 5×5 клітинок. Закрив квадрат — ходиш ще раз.
const N = 5;

function create(firstSeat = 0) {
  return {
    h: Array.from({ length: N + 1 }, () => Array(N).fill(null)), // горизонтальні лінії
    v: Array.from({ length: N }, () => Array(N + 1).fill(null)), // вертикальні лінії
    box: Array.from({ length: N }, () => Array(N).fill(null)),
    turn: firstSeat, winner: null, score: [0, 0], last: null,
  };
}

const closed = (s, r, c) => s.h[r][c] !== null && s.h[r + 1][c] !== null && s.v[r][c] !== null && s.v[r][c + 1] !== null;

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз не твій хід';
  const { k, r, c } = a || {};
  const arr = k === 'h' ? s.h : k === 'v' ? s.v : null;
  if (!arr || !arr[r] || arr[r][c] === undefined) return 'Не та лінія';
  if (arr[r][c] !== null) return 'Ця лінія вже є';
  arr[r][c] = seat;
  s.last = { k, r, c };
  const cand = k === 'h' ? [[r - 1, c], [r, c]] : [[r, c - 1], [r, c]];
  let got = 0;
  for (const [br, bc] of cand) {
    if (br < 0 || bc < 0 || br >= N || bc >= N || s.box[br][bc] !== null) continue;
    if (closed(s, br, bc)) { s.box[br][bc] = seat; s.score[seat]++; got++; }
  }
  if (s.score[0] + s.score[1] === N * N) {
    s.winner = s.score[0] === s.score[1] ? 'draw' : s.score[0] > s.score[1] ? 0 : 1;
    return null;
  }
  if (!got) s.turn = 1 - seat;
  return null;
}

const view = s => ({ h: s.h, v: s.v, box: s.box, turn: s.turn, winner: s.winner, score: s.score, last: s.last, n: N });

module.exports = { create, move, view };
