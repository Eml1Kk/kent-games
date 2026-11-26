// П'ять у ряд (гомоку) на полі 15×15.
const N = 15;

function create(firstSeat = 0) {
  return { b: Array.from({ length: N }, () => Array(N).fill(null)), turn: firstSeat, first: firstSeat, winner: null, line: null, last: null, count: 0 };
}

function findLine(b, r, c, seat) {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [[r, c]];
    for (const s of [1, -1]) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === seat) { cells.push([rr, cc]); rr += dr * s; cc += dc * s; }
    }
    if (cells.length >= 5) return cells;
  }
  return null;
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз не твій хід';
  const { r, c } = a || {};
  if (!Number.isInteger(r) || !Number.isInteger(c) || r < 0 || r >= N || c < 0 || c >= N) return 'Не та клітинка';
  if (s.b[r][c] !== null) return 'Тут уже зайнято';
  s.b[r][c] = seat; s.last = [r, c]; s.count++;
  const line = findLine(s.b, r, c, seat);
  if (line) { s.winner = seat; s.line = line; return null; }
  if (s.count === N * N) { s.winner = 'draw'; return null; }
  s.turn = 1 - seat;
  return null;
}

const view = s => ({ b: s.b, turn: s.turn, first: s.first, winner: s.winner, line: s.line, last: s.last });

module.exports = { create, move, view };
