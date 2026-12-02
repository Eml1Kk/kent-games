// Аерохокей у реальному часі. Фізику рахує сервер (tick ~60 разів/с), клієнти лише шлють, куди тягнуть биту.
// Стіл W×H, гравець 0 захищає нижні ворота (y = H), гравець 1 — верхні (y = 0). Гра до 7 голів.
const W = 1, H = 1.6, PR = 0.042, MR = 0.068, GOAL = 0.23; // GOAL — половина ширини воріт
const MAX_PUCK = 2.1, MAX_MALLET = 9, TO = 7; // біта людини ледь не миттєво йде за пальцем — щоб збігалась із тим, що на екрані

function create(firstSeat = 0) {
  const s = {
    realtime: true, to: TO, score: [0, 0], first: firstSeat, winner: null,
    puck: { x: W / 2, y: H / 2, vx: 0, vy: 0 },
    mallets: [{ x: W / 2, y: H - 0.18, vx: 0, vy: 0 }, { x: W / 2, y: 0.18, vx: 0, vy: 0 }],
    target: [{ x: W / 2, y: H - 0.18 }, { x: W / 2, y: 0.18 }],
    phase: 'count', until: 2.2, serveTo: firstSeat, // відлік перед вкиданням; шайба їде до того, хто «подає»
    t: 0, events: [], seq: 0, last: null,
  };
  return s;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function bounds(seat) {
  return seat === 0 ? { x0: MR, x1: W - MR, y0: H / 2 + MR * 0.6, y1: H - MR } : { x0: MR, x1: W - MR, y0: MR, y1: H / 2 - MR * 0.6 };
}
// гравець тягне биту в точку (x, y) — у своїх межах
function aim(s, seat, x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  const b = bounds(seat);
  s.target[seat] = { x: clamp(x, b.x0, b.x1), y: clamp(y, b.y0, b.y1) };
}

function serve(s, toSeat) {
  s.puck = { x: W / 2, y: H / 2 + (toSeat === 0 ? 0.12 : -0.12), vx: 0, vy: 0 };
  s.phase = 'count'; s.until = 1.2; s.serveTo = toSeat;
}

// Бот: коли шайба на його половині — заходить з-за неї по лінії на чужі ворота і б'є крізь неї,
// після удару коротко відкочується; інакше стоїть перед своїми воротами навпроти шайби.
function botAim(s, seat, level, dt) {
  const p = s.puck, m = s.mallets[seat], dir = seat === 0 ? 1 : -1; // dir — у бік моїх воріт
  const L = { easy: { v: 1.1, err: 0.1, cd: 0.7 }, normal: { v: 1.7, err: 0.05, cd: 0.45 }, hard: { v: 2.6, err: 0.02, cd: 0.3 } }[level] || { v: 1.7, err: 0.05, cd: 0.45 };
  s.bot ||= [{ cd: 0, err: 0 }, { cd: 0, err: 0 }];
  const B = s.bot[seat];
  if (Math.random() < 0.02) B.err = (Math.random() - 0.5) * 2 * L.err;
  const goalY = seat === 0 ? H - MR : MR, oppGoal = { x: W / 2 + B.err * 3, y: seat === 0 ? 0 : H };
  const mineHalf = seat === 0 ? p.y > H / 2 - 0.02 : p.y < H / 2 + 0.02;
  let tx, ty;
  if (B.cd > 0 || !mineHalf || s.phase !== 'play') {
    tx = W / 2 + (p.x - W / 2) * 0.5; ty = goalY - dir * 0.1;
  } else {
    let ux = p.x - oppGoal.x, uy = p.y - oppGoal.y; const ul = Math.hypot(ux, uy) || 1; ux /= ul; uy /= ul; // від чужих воріт крізь шайбу
    const bx = p.x + ux * (PR + MR + 0.03), by = p.y + uy * (PR + MR + 0.03);
    const behind = (m.x - p.x) * ux + (m.y - p.y) * uy > (PR + MR) * 0.5; // бита з правильного боку
    if (!behind || Math.hypot(m.x - bx, m.y - by) > 0.06) { tx = bx; ty = by; }
    else { tx = p.x - ux * 0.3; ty = p.y - uy * 0.3; } // удар
  }
  // бот не швидший за свій рівень: ціль зсувається від біти не далі, ніж v·dt
  const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), maxD = L.v * dt * 1.5;
  const k = d > maxD ? maxD / d : 1;
  aim(s, seat, m.x + dx * k, m.y + dy * k);
  B.cdMax = L.cd;
}

function step(s, dt) {
  // бити рухаються до цілі з обмеженою швидкістю
  for (const seat of [0, 1]) {
    const m = s.mallets[seat], t = s.target[seat];
    const dx = t.x - m.x, dy = t.y - m.y, d = Math.hypot(dx, dy), maxD = MAX_MALLET * dt;
    const k = d > maxD ? maxD / d : 1;
    const nx = m.x + dx * k, ny = m.y + dy * k;
    m.vx = (nx - m.x) / dt; m.vy = (ny - m.y) / dt; m.x = nx; m.y = ny;
  }
  if (s.phase !== 'play') return null;
  const p = s.puck;
  p.x += p.vx * dt; p.y += p.vy * dt;
  const fr = Math.pow(0.72, dt); p.vx *= fr; p.vy *= fr;
  // удар битою
  for (const seat of [0, 1]) {
    const m = s.mallets[seat];
    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy), R = PR + MR;
    if (d >= R || d === 0) continue;
    const nx = dx / d, ny = dy / d;
    p.x = m.x + nx * R; p.y = m.y + ny * R;
    const rvx = p.vx - m.vx, rvy = p.vy - m.vy, vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      p.vx -= 1.85 * vn * nx; p.vy -= 1.85 * vn * ny;
      if (-vn > 0.15) s.events.push(['hit', seat, Math.min(1, -vn / 2)]);
      if (s.bot && s.bot[seat]) s.bot[seat].cd = s.bot[seat].cdMax || 0.4;
    }
  }
  // борти (після удару — щоб шайба, притиснута до борту, не тремтіла)
  if (p.x < PR) { p.x = PR; p.vx = Math.abs(p.vx) * 0.92; s.events.push(['wall']); }
  if (p.x > W - PR) { p.x = W - PR; p.vx = -Math.abs(p.vx) * 0.92; s.events.push(['wall']); }
  const inMouth = Math.abs(p.x - W / 2) < GOAL - PR * 0.3;
  if (!inMouth) {
    if (p.y < PR) { p.y = PR; p.vy = Math.abs(p.vy) * 0.92; s.events.push(['wall']); }
    if (p.y > H - PR) { p.y = H - PR; p.vy = -Math.abs(p.vy) * 0.92; s.events.push(['wall']); }
  } else {
    // кути воріт — штанги
    for (const gx of [W / 2 - GOAL, W / 2 + GOAL]) for (const gy of [0, H]) {
      const dx = p.x - gx, dy = p.y - gy, d = Math.hypot(dx, dy);
      if (d < PR && d > 0) { const nx = dx / d, ny = dy / d, vn = p.vx * nx + p.vy * ny; p.x = gx + nx * PR; p.y = gy + ny * PR; if (vn < 0) { p.vx -= 1.9 * vn * nx; p.vy -= 1.9 * vn * ny; } }
    }
    if (p.y < -PR) return goal(s, 0);
    if (p.y > H + PR) return goal(s, 1);
  }
  // шайба затиснута між битою й бортом: борт виштовхнув її назад у биту — тоді відсуваємо биту, а не шайбу
  for (const seat of [0, 1]) {
    const m = s.mallets[seat], dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy), R = PR + MR;
    if (d < R && d > 0) { const b = bounds(seat); m.x = clamp(p.x + dx / d * R, b.x0, b.x1); m.y = clamp(p.y + dy / d * R, b.y0, b.y1); }
  }
  const sp = Math.hypot(p.vx, p.vy);
  if (sp > MAX_PUCK) { p.vx *= MAX_PUCK / sp; p.vy *= MAX_PUCK / sp; }
  // шайба «заснула» в кутку — легенько штовхаємо до центру
  if (sp < 0.02 && (p.x < 0.1 || p.x > W - 0.1)) p.vx += (W / 2 - p.x) * 0.5 * dt * 10;
  if (sp < 0.05 && (p.y < 0.09 || p.y > H - 0.09)) p.vy += (H / 2 - p.y) * 0.3 * dt * 10;
  return null;
}
function goal(s, scorer) {
  s.score[scorer]++;
  s.events.push(['goal', scorer]);
  s.last = { goal: scorer, n: ++s.seq };
  if (s.score[scorer] >= s.to) { s.winner = scorer; s.phase = 'over'; return 'over'; }
  serve(s, 1 - scorer); // подає той, хто пропустив
  return 'goal';
}

// dt у секундах; bots — [{seat, level}]
function tick(s, dt, bots = []) {
  if (s.winner !== null) return null;
  for (const b of bots) botAim(s, b.seat, b.level, dt);
  s.t += dt;
  if (s.bot) for (const B of s.bot) if (B.cd > 0) B.cd -= dt;
  if (s.phase === 'count') {
    s.until -= dt;
    step(s, dt);
    if (s.until <= 0) { s.phase = 'play'; const dir = s.serveTo === 0 ? 1 : -1; s.puck.vy = 0.25 * dir; s.puck.vx = (Math.random() - 0.5) * 0.2; }
    return null;
  }
  // підкроки: за один крок ні біта, ні шайба не зсуваються більше ніж на 0.02 — інакше швидка біта «перестрибує» шайбу
  let move = Math.hypot(s.puck.vx, s.puck.vy) * dt;
  for (const seat of [0, 1]) { const m = s.mallets[seat], t = s.target[seat]; move = Math.max(move, Math.min(Math.hypot(t.x - m.x, t.y - m.y), MAX_MALLET * dt)); }
  const n = Math.max(2, Math.min(30, Math.ceil(move / 0.02)));
  let r = null;
  for (let i = 0; i < n && !r; i++) r = step(s, dt / n);
  return r;
}

// короткий кадр для частих розсилок
function frame(s) {
  const r = v => Math.round(v * 1000) / 1000;
  const ev = s.events; s.events = [];
  return { p: [r(s.puck.x), r(s.puck.y), r(s.puck.vx), r(s.puck.vy)], m: s.mallets.map(m => [r(m.x), r(m.y)]), ph: s.phase, u: r(s.until), e: ev };
}

function move(s, seat, a) {
  if (a && a.type === 'aim') { aim(s, seat, +a.x, +a.y); return null; }
  return 'Невідома дія';
}
function view(s) {
  return { realtime: true, W, H, PR, MR, GOAL, to: s.to, score: s.score, first: s.first, winner: s.winner, turn: null, last: s.last, ...frame({ ...s, events: [] }) };
}

module.exports = { create, move, view, tick, frame, aim, W, H };
