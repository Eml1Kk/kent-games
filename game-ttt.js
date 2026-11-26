// Хрестики-нолики. Seat 0 = X, seat 1 = O.
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

function create(firstSeat = 0) {
  return { board: Array(9).fill(null), turn: firstSeat, winner: null, line: null, marks: firstSeat === 0 ? ['X', 'O'] : ['O', 'X'] };
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз не твій хід';
  const i = a && a.cell;
  if (!Number.isInteger(i) || i < 0 || i > 8 || s.board[i] !== null) return 'Ця клітинка зайнята';
  s.board[i] = seat;
  for (const l of LINES) {
    if (l.every(k => s.board[k] === seat)) { s.winner = seat; s.line = l; return null; }
  }
  if (s.board.every(c => c !== null)) { s.winner = 'draw'; return null; }
  s.turn = 1 - seat;
  return null;
}

function view(s) {
  return { board: s.board, turn: s.turn, winner: s.winner, line: s.line, marks: s.marks };
}

module.exports = { create, move, view };
