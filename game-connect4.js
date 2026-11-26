// 4 в ряд: 6 рядів × 7 стовпців, фішки падають вниз.
const R = 6, C = 7;

function create(firstSeat = 0) {
  return { b: Array.from({ length: R }, () => Array(C).fill(null)), turn: firstSeat, first: firstSeat, winner: null, line: null, last: null };
}

function findLine(b, r, c, seat) {
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    const cells = [[r, c]];
    for (const s of [1, -1]) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < R && cc >= 0 && cc < C && b[rr][cc] === seat) { cells.push([rr, cc]); rr += dr * s; cc += dc * s; }
    }
    if (cells.length >= 4) return cells;
  }
  return null;
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз не твій хід';
  const c = a && a.col;
  if (!Number.isInteger(c) || c < 0 || c >= C) return 'Обери стовпчик';
  let r = R - 1;
  while (r >= 0 && s.b[r][c] !== null) r--;
  if (r < 0) return 'Цей стовпчик уже повний';
  s.b[r][c] = seat;
  s.last = [r, c];
  const line = findLine(s.b, r, c, seat);
  if (line) { s.winner = seat; s.line = line; return null; }
  if (s.b[0].every(x => x !== null)) { s.winner = 'draw'; return null; }
  s.turn = 1 - seat;
  return null;
}

const view = s => ({ b: s.b, turn: s.turn, first: s.first, winner: s.winner, line: s.line, last: s.last });

module.exports = { create, move, view };
