// Морський бій 10×10, класичний флот: 4, 3,3, 2,2,2, 1,1,1,1. Кораблі не торкаються навіть кутами.
// Влучив — стріляєш ще раз. Кораблі можна перемішати або розставити руками до натискання «Готовий».
// Режим «Арсенал»: кожному на партію по одній бомбі (2×2), торпеді (йде рядком зліва до першого корабля)
// і радару (каже, скільки цілих палуб у квадраті 3×3; радар забирає хід).
const N = 10;
const FLEET = [4, 3, 3, 2, 2, 2, 1, 1, 1, 1];
const inB = (r, c) => r >= 0 && r < N && c >= 0 && c < N;

function randomFleet() {
  for (;;) {
    const occ = Array.from({ length: N }, () => Array(N).fill(false));
    const ships = [];
    let ok = true;
    for (const len of FLEET) {
      let placed = false;
      for (let t = 0; t < 300 && !placed; t++) {
        const hor = Math.random() < 0.5;
        const r = Math.floor(Math.random() * (hor ? N : N - len + 1));
        const c = Math.floor(Math.random() * (hor ? N - len + 1 : N));
        const cells = Array.from({ length: len }, (_, i) => (hor ? [r, c + i] : [r + i, c]));
        const clash = cells.some(([rr, cc]) => {
          for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inB(rr + dr, cc + dc) && occ[rr + dr][cc + dc]) return true;
          return false;
        });
        if (clash) continue;
        cells.forEach(([rr, cc]) => (occ[rr][cc] = true));
        ships.push({ cells, hits: 0 });
        placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return ships;
  }
}

// Перевірка ручної розстановки: ті самі довжини, прямі кораблі, не торкаються навіть кутами
function validFleet(ships) {
  if (!Array.isArray(ships) || ships.length !== FLEET.length) return null;
  const lens = ships.map(s => (Array.isArray(s) ? s.length : 0)).sort((a, b) => b - a);
  if (lens.join() !== FLEET.join()) return null;
  const owner = Array.from({ length: N }, () => Array(N).fill(-1));
  const out = [];
  for (let i = 0; i < ships.length; i++) {
    const cells = ships[i].map(x => [x[0] | 0, x[1] | 0]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (!cells.every(([r, c]) => inB(r, c))) return null;
    const hor = cells.every(([r]) => r === cells[0][0]), ver = cells.every(([, c]) => c === cells[0][1]);
    if (!hor && !ver) return null;
    for (let j = 1; j < cells.length; j++) if ((hor ? cells[j][1] - cells[j - 1][1] : cells[j][0] - cells[j - 1][0]) !== 1) return null;
    for (const [r, c] of cells) {
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr, cc = c + dc;
        if (inB(rr, cc) && owner[rr][cc] !== -1 && owner[rr][cc] !== i) return null;
      }
    }
    cells.forEach(([r, c]) => (owner[r][c] = i));
    out.push({ cells, hits: 0 });
  }
  return out;
}

const grid = () => Array.from({ length: N }, () => Array(N).fill(0)); // 0 нічого, 1 мимо, 2 влучив, 3 потопив

const AMMO = () => ({ bomb: 1, torpedo: 1, radar: 1 });
function create(firstSeat = 0, opts = {}) {
  const s = { phase: 'setup', fleets: [randomFleet(), randomFleet()], ready: [false, false], shots: [grid(), grid()], turn: firstSeat, first: firstSeat, winner: null, last: null, seq: 0 };
  if (opts.mode === 'arsenal') { s.arsenal = true; s.ammo = [AMMO(), AMMO()]; s.radar = [[], []]; }
  return s;
}

// Один постріл у клітинку: 'miss' | 'hit' | 'sunk' | null (сюди вже стріляли)
function shoot(s, seat, r, c) {
  const shots = s.shots[seat];
  if (shots[r][c]) return null;
  const ship = s.fleets[1 - seat].find(sh => sh.cells.some(([rr, cc]) => rr === r && cc === c));
  if (!ship) { shots[r][c] = 1; return 'miss'; }
  ship.hits++;
  shots[r][c] = 2;
  if (ship.hits < ship.cells.length) return 'hit';
  for (const [rr, cc] of ship.cells) {
    shots[rr][cc] = 3;
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inB(rr + dr, cc + dc) && !shots[rr + dr][cc + dc]) shots[rr + dr][cc + dc] = 1;
  }
  return 'sunk';
}
const shipAt = (s, seat, r, c) => s.fleets[1 - seat].some(sh => sh.cells.some(([rr, cc]) => rr === r && cc === c));
const area = (r, c, h, w) => { const out = []; for (let i = 0; i < h; i++) for (let j = 0; j < w; j++) if (inB(r + i, c + j)) out.push([r + i, c + j]); return out; };

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.phase === 'setup') {
    if (a.type === 'shuffle') { if (s.ready[seat]) return 'Ти вже готовий'; s.fleets[seat] = randomFleet(); return null; }
    if (a.type === 'place') { if (s.ready[seat]) return 'Ти вже готовий'; const f = validFleet(a.ships); if (!f) return 'Кораблі не можуть торкатися'; s.fleets[seat] = f; return null; }
    if (a.type === 'ready') { s.ready[seat] = true; if (s.ready[0] && s.ready[1]) { s.phase = 'play'; s.turn = s.first; } return null; }
    return 'Спершу розстав кораблі';
  }
  if (a.type !== 'fire') return 'Стріляй по полю суперника';
  if (s.turn !== seat) return 'Зараз стріляє суперник';
  const r = a.r | 0, c = a.c | 0, w = a.w || null;
  if (!inB(r, c)) return 'Не та клітинка';
  const shots = s.shots[seat];
  if (w) {
    if (!s.arsenal) return 'У класичному режимі зброї нема';
    if (!['bomb', 'torpedo', 'radar'].includes(w)) return 'Нема такої зброї';
    if (!s.ammo[seat][w]) return 'Цю зброю ти вже використав';
  }
  let cells; // [r, c, результат] — для анімації
  if (!w) {
    if (shots[r][c]) return 'Сюди вже стріляв';
    cells = [[r, c, shoot(s, seat, r, c)]];
  } else if (w === 'bomb') {
    const r0 = Math.min(r, N - 2), c0 = Math.min(c, N - 2), zone = area(r0, c0, 2, 2);
    if (zone.every(([rr, cc]) => shots[rr][cc])) return 'Тут уже все обстріляно';
    cells = zone.map(([rr, cc]) => [rr, cc, shoot(s, seat, rr, cc)]).filter(x => x[2]);
  } else if (w === 'torpedo') {
    if (shots[r].every(x => x)) return 'У цьому рядку вже все обстріляно';
    cells = [];
    for (let cc = 0; cc < N; cc++) {
      if (shots[r][cc]) continue; // уламки й перевірені клітинки торпеда проходить
      const ship = shipAt(s, seat, r, cc);
      cells.push([r, cc, shoot(s, seat, r, cc)]);
      if (ship) break;
    }
  } else { // radar
    const r0 = Math.max(0, Math.min(r - 1, N - 3)), c0 = Math.max(0, Math.min(c - 1, N - 3));
    let n = 0;
    for (const [rr, cc] of area(r0, c0, 3, 3)) if (shipAt(s, seat, rr, cc) && shots[rr][cc] < 2) n++;
    s.radar[seat].push({ r: r0, c: c0, n });
    cells = [];
  }
  if (w) s.ammo[seat][w]--;
  const hitAny = cells.some(x => x[2] === 'hit' || x[2] === 'sunk');
  const key = cells.find(x => x[2] !== 'miss') || cells[cells.length - 1] || [r, c];
  s.last = { seat, r: key[0], c: key[1], w, cells: cells.map(x => [x[0], x[1]]), n: ++s.seq };
  if (w === 'radar') s.last.radar = s.radar[seat][s.radar[seat].length - 1];
  if (s.fleets[1 - seat].every(sh => sh.hits === sh.cells.length)) s.winner = seat;
  else if (!hitAny) s.turn = 1 - seat;
  return null;
}

function alive(fleet) { return fleet.filter(sh => sh.hits < sh.cells.length).map(sh => sh.cells.length).sort((a, b) => b - a); }

function view(s, seat) {
  const me = seat < 0 ? 0 : seat;
  const ships = s.fleets[me].map(sh => sh.cells);
  return {
    phase: s.phase, ready: s.ready, turn: s.phase === 'setup' ? (s.ready[me] ? 1 - me : me) : s.turn,
    winner: s.winner, n: N,
    myShips: ships, incoming: s.shots[1 - me], myShots: s.shots[me],
    oppAlive: alive(s.fleets[1 - me]), myAlive: alive(s.fleets[me]),
    oppShips: s.winner !== null ? s.fleets[1 - me].map(sh => sh.cells) : null,
    arsenal: !!s.arsenal, ammo: s.arsenal ? s.ammo[me] : null, oppAmmo: s.arsenal ? s.ammo[1 - me] : null,
    radar: s.arsenal ? s.radar[me] : [],
    // чужий радар — лише сам факт (без числа)
    last: s.last && s.last.radar && s.last.seat !== me ? { ...s.last, radar: { r: s.last.radar.r, c: s.last.radar.c } } : s.last,
  };
}

module.exports = { create, move, view, validFleet };
