// Куточки на полі 8×8. У кожного 9 шашок у своєму куті (3×3), мета — перевести всі в кут суперника.
// Хід: на сусідню клітинку (вгору/вниз/вліво/вправо) або стрибками через будь-яку шашку на вільну клітинку
// (стрибків за хід може бути кілька поспіль). Бити не можна.
// Хто перший зайняв увесь чужий кут — виграв; якщо це зробив той, хто ходив першим, у другого є ще хід — тоді нічия.
// Щоб не відсиджуватись: після 30-го свого ходу шашки в рідному куті — поразка.
const N = 8, K = 3, STALL = 30;
const inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
const home = seat => { const out = []; for (let r = 0; r < K; r++) for (let c = 0; c < K; c++) out.push(seat === 0 ? [N - 1 - r, c] : [r, N - 1 - c]); return out; };
const target = seat => home(1 - seat);

function create(firstSeat = 0) {
  const b = Array.from({ length: N }, () => Array(N).fill(null));
  for (const seat of [0, 1]) for (const [r, c] of home(seat)) b[r][c] = seat;
  return { b, turn: firstSeat, first: firstSeat, moves: [0, 0], winner: null, last: null, done: [false, false], seq: 0 };
}

// усі клітинки, куди можна піти з (r, c): крок або ланцюжок стрибків
function reach(b, r, c) {
  const out = new Map();
  for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && b[rr][cc] === null) out.set(rr + ',' + cc, [[r, c], [rr, cc]]); }
  const seen = new Set([r + ',' + c]), q = [[[r, c]]];
  while (q.length) {
    const path = q.shift(), [pr, pc] = path[path.length - 1];
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const mr = pr + dr, mc = pc + dc, tr = pr + 2 * dr, tc = pc + 2 * dc;
      if (!inB(tr, tc) || b[mr][mc] === null || b[tr][tc] !== null) continue;
      const k = tr + ',' + tc;
      if (seen.has(k)) continue;
      seen.add(k);
      const np = [...path, [tr, tc]];
      if (!out.has(k)) out.set(k, np);
      q.push(np);
    }
  }
  out.delete(r + ',' + c);
  return out;
}
function allMoves(s, seat) {
  const res = {};
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (s.b[r][c] === seat) {
    const m = reach(s.b, r, c);
    if (m.size) res[r + ',' + c] = [...m.keys()];
  }
  return res;
}
const filled = (s, seat) => target(seat).every(([r, c]) => s.b[r][c] === seat);
const stalled = (s, seat) => home(seat).some(([r, c]) => s.b[r][c] === seat);

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз ходить суперник';
  const from = a && a.from, to = a && a.to;
  if (!Array.isArray(from) || !Array.isArray(to)) return 'Невідомий хід';
  const [fr, fc] = from.map(Number), [tr, tc] = to.map(Number);
  if (!inB(fr, fc) || !inB(tr, tc) || s.b[fr][fc] !== seat) return 'Це не твоя шашка';
  const path = reach(s.b, fr, fc).get(tr + ',' + tc);
  if (!path) return 'Туди не дістати';
  s.b[fr][fc] = null; s.b[tr][tc] = seat;
  s.moves[seat]++;
  s.last = { seat, path, n: ++s.seq };
  const other = 1 - seat;
  if (filled(s, seat)) s.done[seat] = true;
  // підсумок після рівної кількості ходів
  if (seat !== s.first) {
    if (s.done[0] || s.done[1]) { s.winner = s.done[0] && s.done[1] ? 'draw' : s.done[0] ? 0 : 1; return null; }
    if (s.moves[seat] >= STALL) {
      const st = [stalled(s, 0), stalled(s, 1)];
      if (st[0] || st[1]) { s.winner = st[0] && st[1] ? 'draw' : st[0] ? 1 : 0; s.stall = true; return null; }
    }
  }
  s.turn = other;
  if (!Object.keys(allMoves(s, other)).length) s.turn = seat; // заблокований — пропускає (рідкість)
  return null;
}

function view(s, seat) {
  const me = seat < 0 ? 0 : seat;
  return { b: s.b, turn: s.turn, first: s.first, winner: s.winner, last: s.last, moves: s.turn === me && s.winner === null ? allMoves(s, me) : {}, count: s.moves, done: s.done, stall: !!s.stall, N, K };
}

module.exports = { create, move, view, allMoves, home, target, reach };
