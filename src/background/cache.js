// Subscriber cache (and video→channel via oEmbed) with TTL + dedup of in-flight promises.
// Persisted schema: chrome.storage.local[STORAGE_KEY] = { [key]: { subs: number|string|null, fetchedAt: epoch_ms } }
//
// Design (performance): the object is loaded ONCE per service worker activation into an in-memory
// Map; lookups never touch storage. Writes update memory and schedule a debounced flush, which
// prunes expired entries, caps the total at MAX_ENTRIES and writes the object a single time.
// Previously every get read the whole object and every set rewrote it — a cost that grew without bound,
// because nothing was ever pruned (every `video:<id>` stayed forever).

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
// Short TTL for null responses (channel without a count OR parse failure). Keeping them for 24h
// would cause a badge "blackout" whenever YouTube changes its HTML format (or, before the i18n
// fix, on English pages): extraction fails, null is stored and the badge is gone for 24h. With 1h it
// self-heals quickly. It also migrates users who already have nulls cached from pre-fix English pages.
const NULL_TTL_MS = 60 * 60 * 1000;
const STORAGE_KEY = 'ytvv_channel_cache';
// Cap on persisted entries (~100 B each → ~500 KB, well below storage.local's 10 MB quota).
const MAX_ENTRIES = 5000;
// An MV3 SW is only terminated after ~30 s idle, so a 1 s debounce doesn't lose writes in practice;
// if it does, the only cost is redoing the fetch.
const FLUSH_DELAY_MS = 1000;

const inFlight = new Map(); // key -> Promise<subs|null>

let mem = null;        // Map<key, {subs, fetchedAt}> — source of truth during the SW activation
let loading = null;    // Promise<Map> of the initial load
let flushTimer = null;

function isFresh(entry, now) {
  if (!entry || typeof entry.fetchedAt !== 'number') return false;
  const ttl = entry.subs === null ? NULL_TTL_MS : CACHE_TTL_MS;
  return now - entry.fetchedAt <= ttl;
}

function load() {
  if (mem) return Promise.resolve(mem);
  if (!loading) {
    loading = chrome.storage.local.get(STORAGE_KEY)
      .then((obj) => new Map(Object.entries((obj && obj[STORAGE_KEY]) || {})))
      .catch((e) => {
        console.warn('[YTVV/bg] cache load failed', e);
        return new Map();
      })
      .then((m) => {
        mem = m;
        return m;
      });
  }
  return loading;
}

function prune(m, now) {
  for (const [k, e] of m) {
    if (!isFresh(e, now)) m.delete(k);
  }
  const excess = m.size - MAX_ENTRIES;
  if (excess > 0) {
    const oldest = [...m].sort((a, b) => a[1].fetchedAt - b[1].fetchedAt).slice(0, excess);
    for (const [k] of oldest) m.delete(k);
  }
}

function scheduleFlush() {
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flush();
  }, FLUSH_DELAY_MS);
}

// Prune + write. Never rejects: a write failure (e.g. quota) only logs a warning and memory keeps
// serving; the next flush tries again. (The previous design chained writes on a promise that, after
// ONE failure, stayed rejected forever and made every new channel come back without a badge.)
export async function flush() {
  const m = await load();
  prune(m, Date.now());
  try {
    await chrome.storage.local.set({ [STORAGE_KEY]: Object.fromEntries(m) });
  } catch (e) {
    console.warn('[YTVV/bg] cache flush failed', e);
  }
}

export async function getCached(key) {
  const m = await load();
  const entry = m.get(key);
  if (!isFresh(entry, Date.now())) return undefined;
  return entry.subs; // number, string (resolved href) or null
}

export async function setCached(key, subs) {
  const m = await load();
  m.set(key, { subs: subs, fetchedAt: Date.now() });
  scheduleFlush();
}

// Ensures a single concurrent operation per key.
export function dedupe(key, factory) {
  if (inFlight.has(key)) return inFlight.get(key);
  const p = factory().finally(() => inFlight.delete(key));
  inFlight.set(key, p);
  return p;
}

export async function clearCache() {
  // Wait for a load in progress: otherwise it would resolve after the remove and bring the old entries
  // back into memory (and the next flush would write them again).
  const m = await load();
  m.clear();
  await chrome.storage.local.remove(STORAGE_KEY);
}
