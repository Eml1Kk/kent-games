// Збереження столів між перезапусками сервера.
// Працює через Upstash Redis REST (безкоштовний план), без жодних залежностей — лише fetch.
// Якщо змінних UPSTASH_REDIS_REST_URL і UPSTASH_REDIS_REST_TOKEN нема — нічого не зберігає
// (столи живуть лише в пам'яті, як раніше).
const URL_ = (process.env.UPSTASH_REDIS_REST_URL || '').replace(/\/$/, '');
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || '';
const enabled = !!(URL_ && TOKEN);
const PREFIX = 'kent:table:';
const TTL = 14 * 24 * 3600; // стіл без гри два тижні — зникає сам

async function cmd(...args) {
  const res = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  if (!res.ok) throw new Error(`Upstash ${res.status}`);
  return (await res.json()).result;
}

// Те, що не треба зберігати: таймери бота і службові поля
const pack = room => JSON.stringify(room, (k, v) => (k === 'botTimer' || k === 'nudgeT' || k === 'saveT' ? undefined : v));

function save(room) {
  if (!enabled) return;
  clearTimeout(room.saveT);
  // кілька ходів поспіль пишемо одним записом
  room.saveT = setTimeout(() => { cmd('SET', PREFIX + room.id, pack(room), 'EX', String(TTL)).catch(e => console.error('Не зберіг стіл', room.id, e.message)); }, 800);
}

function remove(id) { if (enabled) cmd('DEL', PREFIX + id).catch(() => {}); }

async function loadAll() {
  if (!enabled) return [];
  try {
    const keys = await cmd('KEYS', PREFIX + '*');
    if (!keys || !keys.length) return [];
    const vals = await cmd('MGET', ...keys);
    return vals.filter(Boolean).map(v => { try { return JSON.parse(v); } catch { return null; } }).filter(Boolean);
  } catch (e) { console.error('Не прочитав столи:', e.message); return []; }
}

module.exports = { enabled, save, remove, loadAll };
