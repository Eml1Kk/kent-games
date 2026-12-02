// Бики і корови. Кожен загадує число з 4 різних цифр, далі по черзі вгадуєте число суперника.
// На кожну спробу — підказка: «бик» — цифра на своєму місці, «корова» — є в числі, але деінде.
// Хто першим вгадав, виграв; якщо вгадав той, хто ходив першим, другий має ще одну спробу — тоді нічия.
const LEN = 4;
const okCode = c => typeof c === 'string' && /^\d{4}$/.test(c) && new Set(c).size === LEN;
function grade(secret, guess) {
  let b = 0, k = 0;
  for (let i = 0; i < LEN; i++) { if (guess[i] === secret[i]) b++; else if (secret.includes(guess[i])) k++; }
  return [b, k];
}
function randomCode() {
  const d = '0123456789'.split('');
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d.slice(0, LEN).join('');
}

function create(firstSeat = 0) {
  return { phase: 'setup', secret: [null, null], guesses: [[], []], turn: firstSeat, first: firstSeat, winner: null, solved: [false, false], last: null, seq: 0 };
}

function move(s, seat, a) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (!a) return 'Невідома дія';
  if (s.phase === 'setup') {
    if (a.type !== 'secret') return 'Спершу загадай число';
    if (s.secret[seat]) return 'Ти вже загадав';
    const c = a.code === 'random' ? randomCode() : String(a.code || '');
    if (!okCode(c)) return 'Потрібно 4 різні цифри';
    s.secret[seat] = c;
    if (s.secret[0] && s.secret[1]) { s.phase = 'play'; s.turn = s.first; }
    return null;
  }
  if (a.type !== 'guess') return 'Вгадуй число суперника';
  if (s.turn !== seat) return 'Зараз вгадує суперник';
  const g = String(a.code || '');
  if (!okCode(g)) return 'Потрібно 4 різні цифри';
  if (s.guesses[seat].some(x => x.g === g)) return 'Це число ти вже пробував';
  const [b, k] = grade(s.secret[1 - seat], g);
  s.guesses[seat].push({ g, b, k });
  s.last = { seat, g, b, k, n: ++s.seq };
  if (b === LEN) s.solved[seat] = true;
  const other = 1 - seat;
  // рівні спроби: перший вгадав — другий ще має свою спробу
  if (seat === s.first) {
    if (s.solved[seat]) {
      s.turn = other; // останній шанс
    } else s.turn = other;
  } else {
    if (s.solved[0] || s.solved[1]) {
      s.winner = s.solved[0] && s.solved[1] ? 'draw' : s.solved[seat] ? seat : other;
      s.turn = null; s.phase = 'over';
      return null;
    }
    s.turn = other;
  }
  // перший вгадав, а другий уже не може вирівняти (лише для розбору нижче — тут не потрібно)
  return null;
}

function view(s, seat) {
  const me = seat < 0 ? 0 : seat, op = 1 - me;
  return {
    phase: s.phase, turn: s.phase === 'setup' ? (s.secret[me] ? null : me) : s.turn, first: s.first, winner: s.winner,
    mySecret: s.secret[me], oppReady: !!s.secret[op], ready: !!s.secret[me],
    mine: s.guesses[me], theirs: s.guesses[op], solved: s.solved,
    oppSecret: s.winner !== null ? s.secret[op] : null,
    lastChance: s.phase === 'play' && s.solved[s.first] && s.turn !== s.first,
    last: s.last,
  };
}

module.exports = { create, move, view, grade, okCode, randomCode };
