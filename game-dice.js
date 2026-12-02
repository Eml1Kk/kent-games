// Покер на кістках: 5 кубиків, у свій хід до трьох кидків — між кидками тапом залишаєш потрібні.
// Обидва по черзі збирають комбінацію, у кого старша — бере раунд. Гра до 3 виграних раундів.
const RANK_NAMES = ['Нічого', 'Пара', 'Дві пари', 'Трійка', 'Малий стріт', 'Великий стріт', 'Фул-хаус', 'Каре', 'Покер'];
const TO = 3;
const roll = () => 1 + Math.floor(Math.random() * 6);

// Сила руки: [ранг, ...тайбрейк] — порівнюємо лексикографічно
function score(d) {
  const cnt = Array(7).fill(0);
  d.forEach(v => cnt[v]++);
  const groups = [1, 2, 3, 4, 5, 6].filter(v => cnt[v]).sort((a, b) => cnt[b] - cnt[a] || b - a);
  const shape = groups.map(v => cnt[v]).join('');
  const sorted = d.slice().sort((a, b) => a - b).join('');
  if (shape === '5') return [8, groups[0]];
  if (shape === '41') return [7, ...groups];
  if (shape === '32') return [6, ...groups];
  if (sorted === '23456') return [5];
  if (sorted === '12345') return [4];
  if (shape === '311') return [3, ...groups];
  if (shape === '221') return [2, ...groups];
  if (shape === '2111') return [1, ...groups];
  return [0, ...groups];
}
function cmp(a, b) {
  for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] || 0, y = b[i] || 0; if (x !== y) return x > y ? 1 : -1; }
  return 0;
}

function freshHand(s, seat) { s.turn = seat; s.dice = [0, 0, 0, 0, 0]; s.held = [false, false, false, false, false]; s.rolls = 0; }

function create(firstSeat = 0) {
  const s = { round: 1, wins: [0, 0], to: TO, starter: firstSeat, first: firstSeat, hands: [null, null], winner: null, last: null, lastRound: null, seq: 0 };
  freshHand(s, firstSeat);
  return s;
}

function stand(s, seat) {
  s.hands[seat] = s.dice.slice();
  s.last = { seat, type: 'stand', n: ++s.seq };
  const other = 1 - seat;
  if (!s.hands[other]) { freshHand(s, other); return; }
  // обидва зіграли — підсумок раунду
  const sc = [score(s.hands[0]), score(s.hands[1])], c = cmp(sc[0], sc[1]);
  const w = c > 0 ? 0 : c < 0 ? 1 : 'draw';
  if (w !== 'draw') s.wins[w]++;
  s.lastRound = { round: s.round, hands: s.hands.slice(), ranks: [sc[0][0], sc[1][0]], w, n: s.seq };
  if (w !== 'draw' && s.wins[w] >= s.to) { s.winner = w; s.turn = null; return; }
  s.round++;
  s.hands = [null, null];
  s.starter = 1 - s.starter; // раунди починаємо по черзі
  freshHand(s, s.starter);
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз кидає суперник';
  if (!a) return 'Невідома дія';
  if (a.type === 'roll') {
    if (s.rolls >= 3) return 'Кидків більше нема';
    const hold = s.rolls ? (Array.isArray(a.hold) ? a.hold.slice(0, 5).map(Boolean) : s.held) : [false, false, false, false, false];
    if (s.rolls && hold.every(Boolean)) return 'Ти залишив усі кубики — тисни «Досить»';
    s.held = hold;
    s.dice = s.dice.map((v, i) => (hold[i] ? v : roll()));
    s.rolls++;
    s.last = { seat, type: 'roll', held: hold, n: ++s.seq };
    if (s.rolls === 3) stand(s, seat);
    return null;
  }
  if (a.type === 'stand') {
    if (!s.rolls) return 'Спершу кинь кубики';
    stand(s, seat);
    return null;
  }
  return 'Невідома дія';
}

function view(s) {
  return {
    round: s.round, wins: s.wins, to: s.to, turn: s.turn, first: s.first, winner: s.winner,
    dice: s.dice, held: s.held, rolls: s.rolls, hands: s.hands, last: s.last, lastRound: s.lastRound,
    names: RANK_NAMES,
  };
}

module.exports = { create, move, view, score, cmp, RANK_NAMES };
