// Камінь-ножиці-папір до трьох перемог. Обидва обирають одночасно, вибір суперника видно лише після відкриття.
const BEATS = { rock: 'scissors', scissors: 'paper', paper: 'rock' };
const TO = 3;

function create() {
  return { picks: [null, null], wins: [0, 0], rounds: [], winner: null, turn: -1 };
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  const p = a && a.pick;
  if (!BEATS[p]) return 'Обери камінь, ножиці або папір';
  if (s.picks[seat]) return 'Ти вже обрав, чекаємо суперника';
  s.picks[seat] = p;
  if (s.picks[0] && s.picks[1]) {
    const [x, y] = s.picks;
    const w = x === y ? 'draw' : BEATS[x] === y ? 0 : 1;
    if (w !== 'draw') s.wins[w]++;
    s.rounds.push({ picks: [x, y], w });
    s.picks = [null, null];
    if (s.wins[0] >= TO) s.winner = 0;
    else if (s.wins[1] >= TO) s.winner = 1;
  }
  return null;
}

function view(s, seat) {
  return {
    mine: s.picks[seat] || null, oppPicked: !!s.picks[1 - seat],
    wins: s.wins, rounds: s.rounds.slice(-8), winner: s.winner, to: TO,
    turn: s.picks[seat] ? 1 - seat : seat, // поки не обрав — "твій хід"
  };
}

module.exports = { create, move, view };
