// Морський бій 10×10, класичний флот: 4, 3,3, 2,2,2, 1,1,1,1. Кораблі не торкаються навіть кутами.
// Влучив — стріляєш ще раз. Розстановка випадкова, її можна перемішувати до натискання «Готовий».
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

const grid = () => Array.from({ length: N }, () => Array(N).fill(0)); // 0 нічого, 1 мимо, 2 влучив, 3 потопив

function create(firstSeat = 0) {
  return { phase: 'setup', fleets: [randomFleet(), randomFleet()], ready: [false, false], shots: [grid(), grid()], turn: firstSeat, first: firstSeat, winner: null, last: null };
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.phase === 'setup') {
    if (a.type === 'shuffle') { if (s.ready[seat]) return 'Ти вже готовий'; s.fleets[seat] = randomFleet(); return null; }
    if (a.type === 'ready') { s.ready[seat] = true; if (s.ready[0] && s.ready[1]) { s.phase = 'play'; s.turn = s.first; } return null; }
    return 'Спершу розстав кораблі';
  }
  if (a.type !== 'fire') return 'Стріляй по полю суперника';
  if (s.turn !== seat) return 'Зараз стріляє суперник';
  const { r, c } = a;
  if (!inB(r, c)) return 'Не та клітинка';
  const shots = s.shots[seat];
  if (shots[r][c]) return 'Сюди вже стріляв';
  const ship = s.fleets[1 - seat].find(sh => sh.cells.some(([rr, cc]) => rr === r && cc === c));
  s.last = { seat, r, c };
  if (!ship) { shots[r][c] = 1; s.turn = 1 - seat; return null; }
  ship.hits++;
  shots[r][c] = 2;
  if (ship.hits === ship.cells.length) {
    for (const [rr, cc] of ship.cells) {
      shots[rr][cc] = 3;
      for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) if (inB(rr + dr, cc + dc) && !shots[rr + dr][cc + dc]) shots[rr + dr][cc + dc] = 1;
    }
    if (s.fleets[1 - seat].every(sh => sh.hits === sh.cells.length)) s.winner = seat;
  }
  return null;
}

function alive(fleet) { return fleet.filter(sh => sh.hits < sh.cells.length).map(sh => sh.cells.length).sort((a, b) => b - a); }

function view(s, seat) {
  const me = seat < 0 ? 0 : seat;
  const ships = s.fleets[me].map(sh => sh.cells);
  return {
    phase: s.phase, ready: s.ready, turn: s.phase === 'setup' ? (s.ready[me] ? 1 - me : me) : s.turn,
    winner: s.winner, last: s.last, n: N,
    myShips: ships, incoming: s.shots[1 - me], myShots: s.shots[me],
    oppAlive: alive(s.fleets[1 - me]), myAlive: alive(s.fleets[me]),
    oppShips: s.winner !== null ? s.fleets[1 - me].map(sh => sh.cells) : null,
  };
}

module.exports = { create, move, view };
