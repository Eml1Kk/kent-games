// Шашки за класичними (російськими) правилами:
// бити обов'язково, прості б'ють і назад, дамка "літає", турецький удар заборонений
// (збиті шашки знімаються після завершення ходу), шашка, що дійшла до краю під час бою, б'є далі як дамка.
// Колір 0 = білі (знизу, ходять першими), 1 = чорні.

const DIRS = [[-1,-1],[-1,1],[1,-1],[1,1]];
const inB = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;
const key = (r, c) => r + ',' + c;

function create(firstSeat = 0) {
  const b = Array.from({ length: 8 }, () => Array(8).fill(null));
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if ((r + c) % 2 !== 1) continue;
    if (r < 3) b[r][c] = { c: 1, k: false };
    if (r > 4) b[r][c] = { c: 0, k: false };
  }
  return { b, white: firstSeat, turn: 0, chain: null, winner: null, last: null, quiet: 0 };
}

const promoRow = color => (color === 0 ? 0 : 7);
const isCap = (chain, r, c) => !!chain && chain.captured.some(([a, b]) => a === r && b === c);

function rawCaptures(b, r, c, p, chain) {
  const out = [];
  for (const [dr, dc] of DIRS) {
    if (!p.k) {
      const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
      if (!inB(r2, c2)) continue;
      const m = b[r1][c1];
      if (m && m.c !== p.c && !isCap(chain, r1, c1) && !b[r2][c2]) out.push({ to: [r2, c2], cap: [r1, c1] });
    } else {
      let r1 = r + dr, c1 = c + dc;
      while (inB(r1, c1) && !b[r1][c1]) { r1 += dr; c1 += dc; }
      if (!inB(r1, c1)) continue;
      const m = b[r1][c1];
      if (m.c === p.c || isCap(chain, r1, c1)) continue;
      let r2 = r1 + dr, c2 = c1 + dc;
      while (inB(r2, c2) && !b[r2][c2]) { out.push({ to: [r2, c2], cap: [r1, c1] }); r2 += dr; c2 += dc; }
    }
  }
  return out;
}

// Для дамки: якщо після взяття з якогось поля можна бити далі — треба ставати саме туди.
function captures(b, r, c, p, chain) {
  const raw = rawCaptures(b, r, c, p, chain);
  const groups = {};
  for (const m of raw) (groups[key(...m.cap)] ||= []).push(m);
  const out = [];
  for (const g of Object.values(groups)) {
    const cont = g.filter(m => {
      const np = { c: p.c, k: p.k || m.to[0] === promoRow(p.c) };
      const nb = b.map(row => row.slice());
      nb[r][c] = null; nb[m.to[0]][m.to[1]] = np;
      const ch = { captured: [...(chain ? chain.captured : []), m.cap] };
      return rawCaptures(nb, m.to[0], m.to[1], np, ch).length > 0;
    });
    out.push(...(cont.length ? cont : g));
  }
  return out;
}

function simpleMoves(b, r, c, p) {
  const out = [];
  for (const [dr, dc] of DIRS) {
    if (!p.k) {
      if (dr !== (p.c === 0 ? -1 : 1)) continue;
      const r1 = r + dr, c1 = c + dc;
      if (inB(r1, c1) && !b[r1][c1]) out.push({ to: [r1, c1] });
    } else {
      let r1 = r + dr, c1 = c + dc;
      while (inB(r1, c1) && !b[r1][c1]) { out.push({ to: [r1, c1] }); r1 += dr; c1 += dc; }
    }
  }
  return out;
}

function legal(s, color) {
  const res = {};
  if (s.chain) {
    const [r, c] = s.chain.pos;
    res[key(r, c)] = captures(s.b, r, c, s.b[r][c], s.chain);
    return res;
  }
  let anyCap = false;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = s.b[r][c];
    if (!p || p.c !== color) continue;
    const caps = captures(s.b, r, c, p, null);
    if (caps.length) { if (!anyCap) { anyCap = true; for (const k in res) delete res[k]; } res[key(r, c)] = caps; }
    else if (!anyCap) { const sm = simpleMoves(s.b, r, c, p); if (sm.length) res[key(r, c)] = sm; }
  }
  return res;
}

const colorOf = (s, seat) => (seat === s.white ? 0 : 1);

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  const color = colorOf(s, seat);
  if (s.turn !== color) return 'Зараз не твій хід';
  const L = legal(s, color);
  const opts = L[key(...a.from)];
  if (!opts) return Object.values(L)[0]?.[0]?.cap ? 'Треба бити' : 'Цією шашкою не можна ходити';
  const m = opts.find(o => o.to[0] === a.to[0] && o.to[1] === a.to[1]);
  if (!m) return 'Так ходити не можна';
  const [fr, fc] = a.from, [tr, tc] = m.to;
  const p = s.b[fr][fc];
  s.b[fr][fc] = null;
  s.b[tr][tc] = p;
  if (tr === promoRow(p.c)) p.k = true;
  s.last = { from: a.from, to: m.to };
  if (m.cap) {
    s.chain = { pos: [tr, tc], captured: [...(s.chain ? s.chain.captured : []), m.cap] };
    if (captures(s.b, tr, tc, p, s.chain).length) return null; // бий далі
    for (const [r, c] of s.chain.captured) s.b[r][c] = null;
    s.chain = null;
    s.quiet = 0;
  } else {
    s.quiet = p.k ? s.quiet + 1 : 0;
  }
  s.turn = 1 - color;
  const opp = Object.keys(legal(s, s.turn)).length;
  if (!opp) s.winner = seat;
  else if (s.quiet >= 30) s.winner = 'draw'; // 15 ходів кожного лише дамками без взяття
  return null;
}

function view(s) {
  const moves = s.winner === null ? legal(s, s.turn) : {};
  return {
    b: s.b, white: s.white, turn: s.turn === 0 ? s.white : 1 - s.white,
    chain: s.chain, moves, last: s.last, winner: s.winner,
  };
}

module.exports = { create, move, view };
