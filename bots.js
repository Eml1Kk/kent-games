// Бот-суперник для всіх ігор. Сидить на місці 1 (seat), ходи вираховує на сервері.
const { Chess } = require('chess.js');

const clone = o => JSON.parse(JSON.stringify(o));
const pick = a => a[Math.floor(Math.random() * a.length)];
const over = s => s.winner !== null && s.winner !== undefined;

// ---------- Чи бот зараз має ходити ----------
function needsAct(game, s, seat, G) {
  if (over(s)) return false;
  switch (game) {
    case 'rps': return !s.picks[seat];
    case 'battleship': return s.phase === 'setup' ? !s.ready[seat] : s.turn === seat;
    case 'dots': return s.turn === seat;
    case 'durak': {
      const att = s.attacker === seat, open = s.table.some(p => !p.d);
      if (att) return s.phase === 'taking' || !s.table.length || !open;
      return s.phase === 'attack' && open;
    }
    default: return G.view(s, seat).turn === seat;
  }
}

// ---------- Хрестики-нолики: повний мінімакс ----------
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
function tttWin(b) { for (const l of LINES) if (b[l[0]] !== null && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return b[l[0]]; return null; }
function tttMM(b, me, turn) {
  const w = tttWin(b);
  if (w !== null) return { score: w === me ? 10 : -10 };
  const free = b.map((v, i) => (v === null ? i : -1)).filter(i => i >= 0);
  if (!free.length) return { score: 0 };
  let best = null;
  for (const i of free) {
    b[i] = turn;
    const r = tttMM(b, me, 1 - turn);
    b[i] = null;
    const sc = r.score * 0.9;
    if (!best || (turn === me ? sc > best.score : sc < best.score)) best = { score: sc, cell: i };
  }
  return best;
}
function ttt(s, seat) {
  if (s.board.every(v => v === null)) return { cell: pick([0, 2, 4, 6, 8]) };
  return { cell: tttMM(s.board.slice(), seat, seat).cell };
}

// ---------- Узагальнений негамакс на клонах стану ----------
function negamax(G, s, seat, depth, alpha, beta, movesOf, evalFn) {
  if (over(s)) return s.winner === 'draw' ? 0 : (s.winner === seat ? 1e6 + depth : -1e6 - depth);
  if (depth === 0) return evalFn(s, seat);
  const moves = movesOf(s);
  if (!moves.length) return evalFn(s, seat);
  const curSeat = G.view(s, seat).turn;
  const maximizing = curSeat === seat;
  let best = maximizing ? -Infinity : Infinity;
  for (const a of moves) {
    const c = clone(s);
    if (G.move(c, curSeat, a)) continue;
    const v = negamax(G, c, seat, depth - 1, alpha, beta, movesOf, evalFn);
    if (maximizing) { if (v > best) best = v; if (best > alpha) alpha = best; }
    else { if (v < best) best = v; if (best < beta) beta = best; }
    if (alpha >= beta) break;
  }
  return best;
}
function bestBy(G, s, seat, depth, movesOf, evalFn) {
  let best = -Infinity, choice = [];
  for (const a of movesOf(s)) {
    const c = clone(s);
    if (G.move(c, seat, a)) continue;
    const v = negamax(G, c, seat, depth - 1, -Infinity, Infinity, movesOf, evalFn) + Math.random() * 0.01;
    if (v > best) { best = v; choice = [a]; }
  }
  return choice[0];
}

// ---------- 4 в ряд ----------
function c4Eval(s, seat) {
  const b = s.b, R = 6, C = 7; let sc = 0;
  for (let r = 0; r < R; r++) if (b[r][3] === seat) sc += 3; else if (b[r][3] === 1 - seat) sc -= 3;
  const win = (cells) => {
    let m = 0, o = 0;
    for (const [r, c] of cells) { if (b[r][c] === seat) m++; else if (b[r][c] === 1 - seat) o++; }
    if (m && o) return 0;
    if (m === 3) return 5; if (m === 2) return 2;
    if (o === 3) return -6; if (o === 2) return -2;
    return 0;
  };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    const cells = [0,1,2,3].map(k => [r + dr * k, c + dc * k]);
    if (cells.every(([rr, cc]) => rr >= 0 && rr < R && cc >= 0 && cc < C)) sc += win(cells);
  }
  return sc;
}
const c4Moves = s => [3, 2, 4, 1, 5, 0, 6].filter(c => s.b[0][c] === null).map(col => ({ col }));

// ---------- Реверсі ----------
const RW = [
  [100,-20,10,5,5,10,-20,100],[-20,-50,-2,-2,-2,-2,-50,-20],[10,-2,1,1,1,1,-2,10],[5,-2,1,0,0,1,-2,5],
  [5,-2,1,0,0,1,-2,5],[10,-2,1,1,1,1,-2,10],[-20,-50,-2,-2,-2,-2,-50,-20],[100,-20,10,5,5,10,-20,100]];
function rvMobility(b, color) {
  let n = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    if (b[r][c] !== null) continue;
    outer: for (const [dr, dc] of [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]]) {
      let rr = r + dr, cc = c + dc, seen = false;
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr][cc] === 1 - color) { rr += dr; cc += dc; seen = true; }
      if (seen && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr][cc] === color) { n++; break outer; }
    }
  }
  return n;
}
function rvEval(s, seat) {
  const my = seat === s.black ? 0 : 1; let sc = 0, discs = 0, mine = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const v = s.b[r][c]; if (v === null) continue; discs++;
    if (v === my) { sc += RW[r][c]; mine++; } else sc -= RW[r][c];
  }
  if (discs > 52) return (2 * mine - discs) * 10 + sc; // ендшпіль: важать фішки
  return sc + 8 * (rvMobility(s.b, my) - rvMobility(s.b, 1 - my));
}

// ---------- Шашки ----------
function ckEval(s, seat) {
  const my = seat === s.white ? 0 : 1; let sc = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = s.b[r][c]; if (!p) continue;
    const adv = p.k ? 0 : (p.c === 0 ? 7 - r : r) * 0.05; // заохочуємо просування
    const v = (p.k ? 3 : 1) + adv;
    sc += p.c === my ? v : -v;
  }
  return sc;
}

// ---------- Шахи: альфа-бета з тихим пошуком ----------
const PV = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
function chessEval(g, color) {
  let sc = 0;
  const bd = g.board();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    const p = bd[r][c]; if (!p) continue;
    let v = PV[p.type];
    if (p.type === 'n' || p.type === 'b' || p.type === 'p') v += (3.5 - Math.abs(3.5 - c)) * 4 + (3.5 - Math.abs(3.5 - r)) * 3;
    if (p.type === 'p') v += (p.color === 'w' ? 6 - r : r - 1) * 6;
    sc += p.color === color ? v : -v;
  }
  return sc;
}
let deadline = 0;
function chessSearch(g, depth, alpha, beta, color, qdepth) {
  const toMove = g.turn();
  const sign = toMove === color ? 1 : -1;
  const moves = g.moves({ verbose: true });
  if (!moves.length) return g.inCheck() ? -1e6 - depth : 0;
  if (depth <= 0 || Date.now() > deadline) {
    const stand = sign * chessEval(g, color);
    if (qdepth <= 0 || Date.now() > deadline) return stand;
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    const caps = moves.filter(m => m.captured).sort((a, b) => PV[b.captured] - PV[a.captured]);
    for (const m of caps) {
      g.move(m);
      const v = -chessSearch(g, 0, -beta, -alpha, color === 'w' ? 'b' : 'w', qdepth - 1);
      g.undo();
      if (v >= beta) return v;
      if (v > alpha) alpha = v;
    }
    return alpha;
  }
  moves.sort((a, b) => (b.captured ? PV[b.captured] : 0) - (a.captured ? PV[a.captured] : 0));
  let best = -Infinity;
  for (const m of moves) {
    g.move(m);
    const v = -chessSearch(g, depth - 1, -beta, -alpha, color === 'w' ? 'b' : 'w', qdepth);
    g.undo();
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best;
}
function chess(s, seat, ms = 700) {
  const g = new Chess(s.fen);
  const color = g.turn();
  deadline = Date.now() + ms; // думаємо обмежений час, щоб не гальмувати сервер
  const moves = g.moves({ verbose: true }).sort((a, b) => (b.captured ? PV[b.captured] : 0) - (a.captured ? PV[a.captured] : 0));
  let best = -Infinity, choice = [];
  for (const m of moves) {
    g.move(m);
    const v = -chessSearch(g, 1, -Infinity, Infinity, color === 'w' ? 'b' : 'w', 2) + Math.random() * 8;
    g.undo();
    if (v > best) { best = v; choice = [m]; }
  }
  const m = choice[0] || pick(moves);
  return { from: m.from, to: m.to, promotion: m.promotion || 'q' };
}

// ---------- П'ять у ряд: евристика за шаблонами ----------
function gmScore(b, r, c, who) {
  const N = 15; let total = 0;
  for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
    let cnt = 1, open = 0;
    for (const s of [1, -1]) {
      let rr = r + dr * s, cc = c + dc * s;
      while (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === who) { cnt++; rr += dr * s; cc += dc * s; }
      if (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] === null) open++;
    }
    if (cnt >= 5) total += 1e6;
    else if (cnt === 4) total += open === 2 ? 5e4 : open === 1 ? 6000 : 0;
    else if (cnt === 3) total += open === 2 ? 3000 : open === 1 ? 300 : 0;
    else if (cnt === 2) total += open === 2 ? 120 : open === 1 ? 20 : 0;
    else total += open;
  }
  return total;
}
function gomoku(s, seat, noise = 1) {
  const b = s.b, N = 15;
  if (!s.count) return { r: 7, c: 7 };
  let best = -1, choice = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    if (b[r][c] !== null) continue;
    let near = false;
    for (let dr = -2; dr <= 2 && !near; dr++) for (let dc = -2; dc <= 2; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N && b[rr][cc] !== null) { near = true; break; } }
    if (!near) continue;
    const v = gmScore(b, r, c, seat) * 1.1 + gmScore(b, r, c, 1 - seat) + Math.random() * noise;
    if (v > best) { best = v; choice = [{ r, c }]; }
  }
  return choice[0];
}

// ---------- Крапки ----------
function dots(s, seat) {
  const N = 5;
  const lines = [];
  s.h.forEach((row, r) => row.forEach((v, c) => v === null && lines.push({ k: 'h', r, c })));
  s.v.forEach((row, r) => row.forEach((v, c) => v === null && lines.push({ k: 'v', r, c })));
  const sides = (r, c) => [s.h[r][c], s.h[r + 1][c], s.v[r][c], s.v[r][c + 1]].filter(x => x !== null).length;
  const boxesOf = l => (l.k === 'h' ? [[l.r - 1, l.c], [l.r, l.c]] : [[l.r, l.c - 1], [l.r, l.c]]).filter(([r, c]) => r >= 0 && c >= 0 && r < N && c < N);
  const completes = lines.filter(l => boxesOf(l).some(([r, c]) => sides(r, c) === 3));
  if (completes.length) return pick(completes);
  const safe = lines.filter(l => boxesOf(l).every(([r, c]) => sides(r, c) < 2));
  if (safe.length) return pick(safe);
  // віддаємо найменше: рахуємо, скільки квадратів суперник забере ланцюжком
  let best = Infinity, choice = lines[0];
  for (const l of lines) {
    const c = clone(s);
    (l.k === 'h' ? c.h : c.v)[l.r][l.c] = 1 - seat;
    let given = 0, progress = true;
    while (progress) {
      progress = false;
      for (let r = 0; r < N; r++) for (let cc = 0; cc < N; cc++) {
        const sd = [[c.h, r, cc], [c.h, r + 1, cc], [c.v, r, cc], [c.v, r, cc + 1]];
        const open = sd.filter(([a, rr, kk]) => a[rr][kk] === null);
        if (c.box[r][cc] === null && open.length === 1) { const [a, rr, kk] = open[0]; a[rr][kk] = 1 - seat; c.box[r][cc] = 1 - seat; given++; progress = true; }
      }
    }
    if (given < best) { best = given; choice = l; }
  }
  return choice;
}

// ---------- Морський бій: полювання й добивання ----------
function battleship(s, seat) {
  if (s.phase === 'setup') return { type: 'ready' };
  const sh = s.shots[seat], N = 10;
  const inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;
  const hits = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (sh[r][c] === 2) hits.push([r, c]);
  if (hits.length) {
    // якщо влучань у ряд кілька — продовжуємо лінію
    const cand = [];
    for (const [r, c] of hits) {
      const horiz = hits.some(([r2, c2]) => r2 === r && Math.abs(c2 - c) === 1);
      const vert = hits.some(([r2, c2]) => c2 === c && Math.abs(r2 - r) === 1);
      const dirs = horiz ? [[0, 1], [0, -1]] : vert ? [[1, 0], [-1, 0]] : [[0, 1], [0, -1], [1, 0], [-1, 0]];
      for (const [dr, dc] of dirs) { const rr = r + dr, cc = c + dc; if (inB(rr, cc) && !sh[rr][cc]) cand.push([rr, cc]); }
    }
    if (cand.length) { const [r, c] = pick(cand); return { type: 'fire', r, c }; }
  }
  // «Арсенал»: коли нікого не добиваємо — інколи торпеда в найпорожніший рядок або бомба в найпорожніший квадрат
  if (s.arsenal && s.ammo && s.ammo[seat]) {
    const am = s.ammo[seat];
    if (am.torpedo && Math.random() < 0.3) {
      let best = -1, rows = [];
      for (let r = 0; r < N; r++) { const k = sh[r].filter(x => !x).length; if (k > best) { best = k; rows = [r]; } else if (k === best) rows.push(r); }
      if (best > 0) return { type: 'fire', r: pick(rows), c: 0, w: 'torpedo' };
    }
    if (am.bomb && Math.random() < 0.3) {
      let best = -1, zs = [];
      for (let r = 0; r < N - 1; r++) for (let c = 0; c < N - 1; c++) { const k = [sh[r][c], sh[r][c + 1], sh[r + 1][c], sh[r + 1][c + 1]].filter(x => !x).length; if (k > best) { best = k; zs = [[r, c]]; } else if (k === best) zs.push([r, c]); }
      if (best > 0) { const [r, c] = pick(zs); return { type: 'fire', r, c, w: 'bomb' }; }
    }
  }
  const free = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!sh[r][c] && (r + c) % 2 === 0) free.push([r, c]);
  const any = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!sh[r][c]) any.push([r, c]);
  const [r, c] = pick(free.length ? free : any);
  return { type: 'fire', r, c };
}

// ---------- Дурак ----------
function durak(s, seat) {
  const rank = c => parseInt(c, 10), suit = c => c.slice(-1);
  const cost = c => rank(c) + (suit(c) === s.trump ? 20 : 0);
  const hand = s.hands[seat].slice().sort((a, b) => cost(a) - cost(b));
  const beats = (d, a) => (suit(d) === suit(a) && rank(d) > rank(a)) || (suit(d) === s.trump && suit(a) !== s.trump);
  if (s.attacker === seat) {
    if (!s.table.length) return { type: 'attack', card: hand[0] };
    const ranks = new Set(s.table.flatMap(p => [p.a, p.d].filter(Boolean).map(rank)));
    const open = s.table.filter(p => !p.d).length;
    const room = s.table.length < s.limit && (s.phase === 'taking' || open + 1 <= s.hands[1 - seat].length);
    if (room) {
      const lateGame = s.deck.length === 0;
      const t = hand.find(c => ranks.has(rank(c)) && (lateGame || (suit(c) !== s.trump && rank(c) <= 11)));
      if (t) return { type: 'attack', card: t };
    }
    return { type: 'done' };
  }
  // переводний: якщо ще нічого не побито і є карта того ж номіналу — переводимо (козир бережемо)
  if (s.transfer && s.phase === 'attack' && s.table.length && !s.table.some(p => p.d) && s.table.length + 1 <= Math.min(6, s.hands[1 - seat].length)) {
    const r0 = rank(s.table[0].a);
    if (s.table.every(p => rank(p.a) === r0)) {
      const t = hand.find(c => rank(c) === r0 && (suit(c) !== s.trump || s.deck.length === 0));
      if (t) return { type: 'transfer', card: t };
    }
  }
  // захист: перша неприкрита карта, найдешевшою, що б'є
  const i = s.table.findIndex(p => !p.d);
  const a = s.table[i].a;
  const opts = hand.filter(c => beats(c, a));
  if (!opts.length) return { type: 'take' };
  const card = opts[0];
  // не палимо старшого козиря на дрібницю на початку гри
  if (suit(card) === s.trump && rank(card) >= 13 && s.deck.length > 12 && suit(a) !== s.trump && s.table.length <= 1) return { type: 'take' };
  return { type: 'defend', card, target: i };
}

// ---------- 21 ----------
function twentyOne(s, seat, G, level) {
  const t = G.total(s.hands[seat]);
  const lim = { easy: 15, normal: 16, hard: 17 }[level] || 16;
  // другий хід: суперник зупинився з багатьма картами — у нього, мабуть, багато очок, ризикуємо трохи більше
  const extra = level === 'hard' && s.done[1 - seat] && s.hands[1 - seat].length >= 4 ? 1 : 0;
  return { type: t < lim + extra ? 'hit' : 'stand' };
}

// ---------- Бики і корови ----------
let ALL_CODES = null;
function bulls(s, seat, G, level) {
  if (s.phase === 'setup') return { type: 'secret', code: 'random' };
  if (!ALL_CODES) { ALL_CODES = []; for (let n = 0; n < 10000; n++) { const c = String(n).padStart(4, '0'); if (G.okCode(c)) ALL_CODES.push(c); } }
  const tried = new Set(s.guesses[seat].map(x => x.g));
  const fresh = ALL_CODES.filter(c => !tried.has(c));
  if (level === 'easy' && Math.random() < 0.45) return { type: 'guess', code: pick(fresh) };
  const cand = fresh.filter(c => s.guesses[seat].every(x => { const [b, k] = G.grade(c, x.g); return b === x.b && k === x.k; }));
  return { type: 'guess', code: pick(cand.length ? cand : fresh) };
}

// ---------- Куточки ----------
// Оцінка: сума відстаней шашок до чужого кута (дальні важать більше — щоб ніхто не відставав)
function cornersCost(b, seat) {
  // шашка вже в чужому куті — 0; інша — відстань до найближчої вільної клітинки кута (дальні важать більше)
  const tgt = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) tgt.push(seat === 0 ? [r, 7 - c] : [7 - r, c]);
  const inT = (r, c) => tgt.some(([a, b2]) => a === r && b2 === c);
  const free = tgt.filter(([r, c]) => b[r][c] !== seat);
  let sum = 0;
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) if (b[r][c] === seat && !inT(r, c)) {
    let d = 99; for (const [tr, tc] of free) d = Math.min(d, Math.abs(tr - r) + Math.abs(tc - c));
    sum += Math.pow(d + 1, 1.35);
  }
  return sum;
}
function corners(s, seat, G, level) {
  const ms = G.allMoves(s, seat), opts = [];
  for (const k in ms) for (const t of ms[k]) opts.push([k.split(',').map(Number), t.split(',').map(Number)]);
  if (!opts.length) return null;
  const noise = { easy: 6, normal: 1.5, hard: 0.2 }[level] || 1.5;
  const look = level !== 'easy';
  let best = Infinity, choice = opts[0];
  for (const [f, t] of opts) {
    const b = s.b.map(r => r.slice()); b[f[0]][f[1]] = null; b[t[0]][t[1]] = seat;
    let v = cornersCost(b, seat);
    if (look) { // подивитись свій наступний хід
      const st = { ...s, b }; const m2 = G.allMoves(st, seat); let b2 = v;
      for (const k in m2) for (const tt of m2[k]) { const [fr, fc] = k.split(',').map(Number), [tr, tc] = tt.split(',').map(Number); const bb = b.map(r => r.slice()); bb[fr][fc] = null; bb[tr][tc] = seat; b2 = Math.min(b2, cornersCost(bb, seat)); }
      v = v * 0.5 + b2 * 0.5;
    }
    v += Math.random() * noise;
    if (v < best) { best = v; choice = [f, t]; }
  }
  return { from: choice[0], to: choice[1] };
}

// ---------- Вибір ходу ----------
// Складність: easy — часто ходить навмання і думає неглибоко; normal — іноді помиляється; hard — на повну
const LEVEL = {
  easy: { blunder: 0.55, c4: 2, rv: 1, ck: 1, chessMs: 120, gmNoise: 4000, nrNoise: 60 },
  normal: { blunder: 0.15, c4: 4, rv: 3, ck: 3, chessMs: 450, gmNoise: 300, nrNoise: 12 },
  hard: { blunder: 0, c4: 6, rv: 4, ck: 5, chessMs: 1400, gmNoise: 1, nrNoise: 0 },
};
function decide(game, s, seat, G, level = 'normal') {
  const L = LEVEL[level] || LEVEL.normal;
  if (game !== 'rps' && !(game === 'battleship' && s.phase === 'setup') && Math.random() < L.blunder) {
    const r = randomMove(game, s, seat, G);
    if (r) return r;
  }
  switch (game) {
    case 'ttt': return level === 'easy' ? randomMove(game, s, seat, G) : ttt(s, seat);
    case 'rps': return { pick: pick(['rock', 'paper', 'scissors']) };
    case 'connect4': return bestBy(G, s, seat, L.c4, c4Moves, c4Eval);
    case 'reversi': return bestBy(G, s, seat, L.rv, st => G.view(st, seat).moves.map(([r, c]) => ({ r, c })), rvEval);
    case 'checkers': {
      const movesOf = st => { const v = G.view(st, seat); const out = []; for (const k in v.moves) for (const m of v.moves[k]) out.push({ from: k.split(',').map(Number), to: m.to }); return out; };
      return bestBy(G, s, seat, L.ck, movesOf, ckEval);
    }
    case 'chess': return chess(s, seat, L.chessMs);
    case 'gomoku': return gomoku(s, seat, L.gmNoise);
    case 'dots': return dots(s, seat);
    case 'battleship': return battleship(s, seat);
    case 'durak': return durak(s, seat);
    case 'twentyone': return twentyOne(s, seat, G, level);
    case 'bulls': return bulls(s, seat, G, level);
    case 'corners': return corners(s, seat, G, level);
  }
  return null;
}

// Будь-який дозволений хід навмання — для легкого рівня
function randomMove(game, s, seat, G) {
  const v = G.view(s, seat);
  switch (game) {
    case 'ttt': return { cell: pick(s.board.map((x, i) => (x === null ? i : -1)).filter(i => i >= 0)) };
    case 'connect4': return pick(c4Moves(s));
    case 'reversi': { if (!v.moves.length) return null; const [r, c] = pick(v.moves); return { r, c }; }
    case 'checkers': { const ks = Object.keys(v.moves); if (!ks.length) return null; const k = pick(ks); return { from: k.split(',').map(Number), to: pick(v.moves[k]).to }; }
    case 'chess': { const ks = Object.keys(v.moves); if (!ks.length) return null; const k = pick(ks); return { from: k, to: pick(v.moves[k]).to, promotion: 'q' }; }
    case 'gomoku': {
      const out = [];
      for (let r = 0; r < 15; r++) for (let c = 0; c < 15; c++) if (s.b[r][c] === null) {
        let near = !s.count;
        for (let dr = -1; dr <= 1 && !near; dr++) for (let dc = -1; dc <= 1; dc++) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < 15 && cc >= 0 && cc < 15 && s.b[rr][cc] !== null) { near = true; break; } }
        if (near) out.push({ r, c });
      }
      return out.length ? pick(out) : null;
    }
    case 'dots': {
      const out = [];
      s.h.forEach((row, r) => row.forEach((x, c) => x === null && out.push({ k: 'h', r, c })));
      s.v.forEach((row, r) => row.forEach((x, c) => x === null && out.push({ k: 'v', r, c })));
      return out.length ? pick(out) : null;
    }
    case 'battleship': {
      const out = [];
      for (let r = 0; r < 10; r++) for (let c = 0; c < 10; c++) if (!s.shots[seat][r][c]) out.push({ type: 'fire', r, c });
      return out.length ? pick(out) : null;
    }
    case 'durak': return null; // у дураку «навмання» легко зробити недозволений хід — лишаємо звичайну логіку
  }
  return null;
}

// Запасний варіант, якщо щось пішло не так: будь-який дозволений хід
function fallback(game, s, seat, G) {
  const v = G.view(s, seat);
  switch (game) {
    case 'ttt': return { cell: s.board.findIndex(x => x === null) };
    case 'connect4': return pick(c4Moves(s));
    case 'reversi': { const [r, c] = v.moves[0]; return { r, c }; }
    case 'checkers': { const k = Object.keys(v.moves)[0]; return { from: k.split(',').map(Number), to: v.moves[k][0].to }; }
    case 'chess': { const k = Object.keys(v.moves)[0]; return { from: k, to: v.moves[k][0].to, promotion: 'q' }; }
    case 'durak': return s.attacker === seat ? { type: 'done' } : { type: 'take' };
  }
  return null;
}

module.exports = { needsAct, decide, fallback };
