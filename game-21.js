// Очко (21) на двох, колода 36 карт. Валет — 2, дама — 3, король — 4, туз — 11, решта — за номіналом.
// Раунд: кожному по дві карти; по черзі добираєте («Ще») або зупиняєтесь («Досить»).
// Перебір (понад 21) — програв раунд; два тузи — «золоте очко», б'є все. Чужих карт не видно до кінця раунду.
// Гра до 5 виграних раундів; хто починає раунд — по черзі.
const SUITS = ['S', 'C', 'H', 'D'];
const RANKS = [6, 7, 8, 9, 10, 11, 12, 13, 14];
const VAL = { 11: 2, 12: 3, 13: 4, 14: 11 };
const TO = 5;
const rank = c => parseInt(c, 10);
const val = c => VAL[rank(c)] || rank(c);

function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const total = h => h.reduce((n, c) => n + val(c), 0);
const golden = h => h.length === 2 && h.every(c => rank(c) === 14);

function deal(s) {
  s.deck = shuffle(SUITS.flatMap(su => RANKS.map(r => r + su)));
  s.hands = [[s.deck.pop(), s.deck.pop()], [s.deck.pop(), s.deck.pop()]];
  s.done = [false, false];
  s.turn = s.starter;
  for (const seat of [s.starter, 1 - s.starter]) autoStop(s, seat);
  if (s.done[s.turn]) s.turn = 1 - s.turn;
  if (s.done[0] && s.done[1]) finishRound(s);
}
function autoStop(s, seat) {
  const t = total(s.hands[seat]);
  if (t >= 21 || golden(s.hands[seat])) s.done[seat] = true;
}

function create(firstSeat = 0) {
  const s = { starter: firstSeat, first: firstSeat, wins: [0, 0], to: TO, round: 1, winner: null, last: null, lastRound: null, seq: 0 };
  deal(s);
  return s;
}

function score(h) { if (golden(h)) return 100; const t = total(h); return t > 21 ? -1 : t; }
function finishRound(s) {
  const sc = [score(s.hands[0]), score(s.hands[1])];
  const w = sc[0] === sc[1] ? 'draw' : sc[0] > sc[1] ? 0 : 1;
  if (w !== 'draw') s.wins[w]++;
  s.lastRound = { round: s.round, hands: s.hands.map(h => h.slice()), totals: s.hands.map(total), golden: s.hands.map(golden), w, n: ++s.seq };
  if (w !== 'draw' && s.wins[w] >= s.to) { s.winner = w; s.turn = null; return; }
  s.round++;
  s.starter = 1 - s.starter;
  deal(s);
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.turn !== seat) return 'Зараз ходить суперник';
  if (!a) return 'Невідома дія';
  if (a.type === 'hit') {
    s.hands[seat].push(s.deck.pop());
    s.last = { seat, type: 'hit', n: ++s.seq };
    autoStop(s, seat);
  } else if (a.type === 'stand') {
    s.done[seat] = true;
    s.last = { seat, type: 'stand', n: ++s.seq };
  } else return 'Невідома дія';
  if (s.done[seat]) {
    if (!s.done[1 - seat]) s.turn = 1 - seat;
    else finishRound(s);
  }
  return null;
}

function view(s, seat) {
  const me = seat < 0 ? 0 : seat, op = 1 - me;
  return {
    hand: s.hands[me], total: total(s.hands[me]), golden: golden(s.hands[me]),
    oppCount: s.hands[op].length, oppDone: s.done[op], done: s.done[me],
    turn: s.turn, first: s.first, wins: s.wins, to: s.to, round: s.round, winner: s.winner,
    last: s.last, lastRound: s.lastRound, deck: s.deck.length,
  };
}

module.exports = { create, move, view, total, golden, val };
