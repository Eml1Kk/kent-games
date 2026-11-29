// Дурак на двох: підкидний або переводний, колода 36 (6–туз) або 52 (2–туз).
const SUITS = ['S', 'C', 'H', 'D'];
const RANKS36 = [6, 7, 8, 9, 10, 11, 12, 13, 14];
const RANKS52 = [2, 3, 4, 5, ...RANKS36];

const rank = c => parseInt(c, 10);
const suit = c => c.slice(-1);

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function create(firstSeat = 0, opts = {}) {
  const ranks = opts.deck === 52 ? RANKS52 : RANKS36;
  const deck = shuffle(SUITS.flatMap(s => ranks.map(r => r + s)));
  const hands = [deck.splice(-6), deck.splice(-6)];
  const trumpCard = deck[0]; // лежить під колодою, береться останньою
  const trump = suit(trumpCard);
  const low = h => Math.min(...h.filter(c => suit(c) === trump).map(rank), 99);
  const attacker = low(hands[1]) < low(hands[0]) ? 1 : 0;
  const s = { deck, trump, trumpCard, hands, table: [], attacker, phase: 'attack', limit: 0, discard: 0, winner: null, log: null, transfer: !!opts.transfer, size: ranks.length * 4 };
  s.limit = Math.min(6, hands[1 - attacker].length);
  sortAll(s);
  return s;
}

function sortAll(s) {
  for (const h of s.hands) h.sort((a, b) => (suit(a) === s.trump) - (suit(b) === s.trump) || SUITS.indexOf(suit(a)) - SUITS.indexOf(suit(b)) || rank(a) - rank(b));
}

const beats = (s, d, a) => (suit(d) === suit(a) && rank(d) > rank(a)) || (suit(d) === s.trump && suit(a) !== s.trump);

function draw(s, seat) {
  while (s.hands[seat].length < 6 && s.deck.length) s.hands[seat].push(s.deck.pop());
}

function endRound(s, defenderTook) {
  const att = s.attacker, def = 1 - att;
  if (defenderTook) {
    for (const p of s.table) { s.hands[def].push(p.a); if (p.d) s.hands[def].push(p.d); }
  } else {
    s.discard += s.table.reduce((n, p) => n + 1 + (p.d ? 1 : 0), 0);
  }
  s.table = [];
  draw(s, att); draw(s, def);
  s.log = defenderTook ? 'take' : 'bito';
  if (!defenderTook) s.attacker = def;
  s.phase = 'attack';
  s.limit = Math.min(6, s.hands[1 - s.attacker].length);
  sortAll(s);
  checkEnd(s);
}

function checkEnd(s) {
  if (s.deck.length) return;
  const e0 = !s.hands[0].length, e1 = !s.hands[1].length;
  if (e0 && e1) s.winner = 'draw';
  else if (e0) s.winner = 0;
  else if (e1) s.winner = 1;
}

// Колода скінчилась і хтось без карт, а все побито — раунд закінчується сам.
function autoResolve(s) {
  if (s.deck.length || s.phase !== 'attack') return;
  const allBeaten = s.table.length && s.table.every(p => p.d);
  if (!allBeaten) return;
  const def = 1 - s.attacker;
  if (!s.hands[def].length || !s.hands[s.attacker].length) endRound(s, false);
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  const att = s.attacker, def = 1 - att;
  const hand = s.hands[seat];
  switch (a.type) {
    case 'attack': {
      if (seat !== att) return 'Зараз ти відбиваєшся';
      if (!hand.includes(a.card)) return 'Такої карти нема';
      if (s.table.length >= s.limit) return 'Більше підкидати не можна';
      if (s.table.length) {
        const ranks = new Set(s.table.flatMap(p => [p.a, p.d].filter(Boolean).map(rank)));
        if (!ranks.has(rank(a.card))) return 'Підкидати можна лише карти тих самих номіналів';
      }
      if (s.phase === 'attack') {
        const open = s.table.filter(p => !p.d).length;
        if (open + 1 > s.hands[def].length) return 'У суперника не вистачить карт';
      }
      hand.splice(hand.indexOf(a.card), 1);
      s.table.push({ a: a.card, d: null });
      s.log = null;
      return null;
    }
    case 'defend': {
      if (seat !== def) return 'Зараз ти атакуєш';
      if (s.phase !== 'attack') return 'Ти вже береш';
      if (!hand.includes(a.card)) return 'Такої карти нема';
      const slot = s.table[a.target];
      if (!slot || slot.d) return 'Оберіть неприкриту карту';
      if (!beats(s, a.card, slot.a)) return 'Ця карта не б’є';
      hand.splice(hand.indexOf(a.card), 1);
      slot.d = a.card;
      autoResolve(s);
      return null;
    }
    case 'transfer': { // переводний: поклав карту того ж номіналу — тепер відбивається суперник
      if (!s.transfer) return 'У цій грі переводити не можна';
      if (seat !== def) return 'Переводить той, хто відбивається';
      if (s.phase !== 'attack' || !s.table.length) return 'Нема що переводити';
      if (s.table.some(p => p.d)) return 'Після того як відбився — переводити вже не можна';
      if (!hand.includes(a.card)) return 'Такої карти нема';
      if (s.table.some(p => rank(p.a) !== rank(a.card))) return 'Переводити можна лише картою того ж номіналу';
      if (s.table.length + 1 > s.hands[att].length) return 'У суперника не вистачить карт, щоб відбитись';
      if (s.table.length + 1 > 6) return 'Більше шести карт на столі не буває';
      hand.splice(hand.indexOf(a.card), 1);
      s.table.push({ a: a.card, d: null });
      s.attacker = def;
      s.limit = Math.min(6, s.hands[att].length);
      s.log = 'transfer';
      return null;
    }
    case 'take': {
      if (seat !== def) return 'Брати може лише той, хто відбивається';
      if (!s.table.some(p => !p.d)) return 'Все вже побито';
      s.phase = 'taking';
      if (!s.hands[att].length) endRound(s, true);
      return null;
    }
    case 'done': {
      if (seat !== att) return 'Це робить той, хто атакує';
      if (s.phase === 'taking') { endRound(s, true); return null; }
      if (!s.table.length) return 'Спершу походи';
      if (s.table.some(p => !p.d)) return 'Ще не все побито';
      endRound(s, false);
      return null;
    }
  }
  return 'Невідома дія';
}

function view(s, seat) {
  const att = s.attacker;
  const open = s.table.some(p => !p.d);
  let turn = att;
  if (s.phase === 'attack' && open) turn = 1 - att;
  return {
    hand: s.hands[seat] || [], opp: s.hands[1 - seat]?.length ?? 0,
    deck: s.deck.length, trump: s.trump, trumpCard: s.deck.length ? s.trumpCard : null,
    table: s.table, attacker: att, phase: s.phase, limit: s.limit,
    discard: s.discard, winner: s.winner, turn, log: s.log, transfer: !!s.transfer, size: s.size || 36,
  };
}

module.exports = { create, move, view, beats };
