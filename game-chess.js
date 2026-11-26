// Шахи на chess.js. Seat 0 = білі, seat 1 = чорні (на старті кімнати; при реванші міняються).
const { Chess } = require('chess.js');

function create(firstSeat = 0) {
  return { fen: new Chess().fen(), white: firstSeat, winner: null, reason: null, last: null, history: [] };
}

function colorOf(s, seat) { return seat === s.white ? 'w' : 'b'; }

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  const g = new Chess(s.fen);
  if (g.turn() !== colorOf(s, seat)) return 'Зараз не твій хід';
  let m;
  try { m = g.move({ from: a.from, to: a.to, promotion: a.promotion || 'q' }); } catch (e) { m = null; }
  if (!m) return 'Так ходити не можна';
  s.fen = g.fen();
  s.last = { from: m.from, to: m.to };
  s.history.push(m.san);
  if (g.isCheckmate()) { s.winner = seat; s.reason = 'мат'; }
  else if (g.isStalemate()) { s.winner = 'draw'; s.reason = 'пат'; }
  else if (g.isThreefoldRepetition()) { s.winner = 'draw'; s.reason = 'триразове повторення'; }
  else if (g.isInsufficientMaterial()) { s.winner = 'draw'; s.reason = 'мало фігур для мату'; }
  else if (g.isDraw()) { s.winner = 'draw'; s.reason = 'правило 50 ходів'; }
  return null;
}

function view(s) {
  const g = new Chess(s.fen);
  const moves = {};
  if (s.winner === null) for (const m of g.moves({ verbose: true })) (moves[m.from] ||= []).push({ to: m.to, promo: !!m.promotion });
  const turnColor = g.turn();
  return {
    board: g.board().map(r => r.map(p => p ? p.color + p.type : null)),
    white: s.white,
    turn: turnColor === 'w' ? s.white : 1 - s.white,
    check: g.inCheck(),
    moves, last: s.last, winner: s.winner, reason: s.reason,
    history: s.history.slice(-12),
  };
}

module.exports = { create, move, view };
