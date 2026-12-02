// «Реакція»: екран червоний — чекай; спалахнув зеленим — тисни першим.
// Час реакції міряє телефон кожного гравця від моменту, коли сам побачив сигнал, — так затримка мережі не заважає.
// Натиснув до сигналу — фальстарт, раунд програно. Гра до 3 виграних раундів.
const TO = 3, MIN_MS = 90, MAX_MS = 3000;

function newRound(s) {
  s.phase = 'wait';
  s.wait = 1.6 + Math.random() * 2.6; // скільки секунд горить червоне
  s.t = 0;
  s.ms = [null, null];
  s.early = [false, false];
  s.botMs = [null, null];
}
function create(firstSeat = 0) {
  const s = { realtime: true, first: firstSeat, wins: [0, 0], to: TO, round: 1, winner: null, last: null, lastRound: null, seq: 0 };
  s.phase = 'ready'; s.t = 0; s.wait = 0; s.ms = [null, null]; s.early = [false, false];
  return s;
}

function endRound(s, w, why) {
  if (w === 0 || w === 1) s.wins[w]++;
  s.lastRound = { round: s.round, ms: s.ms.slice(), early: s.early.slice(), w, why, n: ++s.seq };
  if ((w === 0 || w === 1) && s.wins[w] >= s.to) { s.winner = w; s.phase = 'over'; return; }
  s.round++;
  s.phase = 'pause'; s.t = 0; // коротко показуємо результат раунду
}

function tap(s, seat, ms) {
  if (s.winner !== null) return 'Гра вже закінчилась';
  if (s.phase === 'wait') {
    s.early[seat] = true;
    endRound(s, 1 - seat, 'early');
    return null;
  }
  if (s.phase !== 'go' || s.ms[seat] !== null) return null;
  ms = Math.round(+ms);
  if (!Number.isFinite(ms) || ms < MIN_MS) { s.early[seat] = true; endRound(s, 1 - seat, 'early'); return null; } // надто швидко — це вгадування, не реакція
  s.ms[seat] = Math.min(ms, MAX_MS);
  if (s.ms[0] !== null && s.ms[1] !== null) {
    const w = s.ms[0] === s.ms[1] ? 'draw' : s.ms[0] < s.ms[1] ? 0 : 1;
    endRound(s, w, 'time');
  }
  return null;
}

// повертає true, коли стан змінився так, що треба розіслати його всім
function tick(s, dt, bots = []) {
  if (s.winner !== null) return null;
  s.t += dt;
  if (s.phase === 'ready' && s.t > 1.2) { newRound(s); return 'update'; }
  if (s.phase === 'pause' && s.t > 2.2) { newRound(s); return 'update'; }
  if (s.phase === 'wait' && s.t >= s.wait) { s.phase = 'go'; s.t = 0; s.seqGo = ++s.seq; return 'update'; }
  if (s.phase === 'go') {
    for (const b of bots) {
      if (s.ms[b.seat] !== null) continue;
      s.botMs ||= [null, null];
      if (s.botMs[b.seat] === null) {
        const base = { easy: 430, normal: 320, hard: 245 }[b.level] || 320;
        s.botMs[b.seat] = Math.round(base + (Math.random() - 0.3) * base * 0.35);
      }
      if (s.t * 1000 >= s.botMs[b.seat]) { tap(s, b.seat, s.botMs[b.seat]); return 'update'; }
    }
    // хтось так і не натиснув — програв раунд (обидва — нічия)
    if (s.t * 1000 > MAX_MS + 600) {
      const a = s.ms[0] !== null, b = s.ms[1] !== null;
      endRound(s, a && !b ? 0 : b && !a ? 1 : 'draw', 'slow');
      return 'update';
    }
  }
  return null;
}

function move(s, seat, a) {
  if (!a || a.type !== 'tap') return 'Невідома дія';
  return tap(s, seat, a.ms);
}
function view(s) {
  return { realtime: true, phase: s.phase, round: s.round, wins: s.wins, to: s.to, ms: s.phase === 'go' ? s.ms.map(v => (v === null ? null : -1)) : s.ms, first: s.first, winner: s.winner, turn: null, last: s.last, lastRound: s.lastRound, go: s.seqGo || 0 };
}

module.exports = { create, move, view, tick };
