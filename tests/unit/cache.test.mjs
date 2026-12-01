// Proves: cache.js serves from memory, honors the TTL (24 h / 1 h for null), prunes and caps on flush,
// and a storage write failure doesn't break the cache (it used to poison every subsequent write).

import { loadCache } from './load.mjs';

function makeStorage(initial) {
  const data = initial ? JSON.parse(JSON.stringify(initial)) : {};
  const calls = { get: 0, set: 0 };
  let failNextSet = false;
  return {
    data,
    calls,
    failNextSet() { failNextSet = true; },
    chrome: {
      storage: {
        local: {
          async get(k) { calls.get++; return { [k]: data[k] && JSON.parse(JSON.stringify(data[k])) }; },
          async set(o) {
            calls.set++;
            if (failNextSet) { failNextSet = false; throw new Error('QUOTA_BYTES quota exceeded'); }
            Object.assign(data, JSON.parse(JSON.stringify(o)));
          },
          async remove(k) { delete data[k]; },
        },
      },
    },
  };
}

export default async function (t) {
  const HOUR = 60 * 60 * 1000;
  const now = Date.now();
  const origWarn = console.warn;
  console.warn = () => {}; // a failing flush logs a warning on purpose

  try {
    // empty
    {
      const s = makeStorage();
      const c = loadCache(s.chrome);
      t.eq(await c.getCached('@x'), undefined, 'get on an empty cache → undefined');
    }

    // set/get number and null; lookups don't re-read storage
    {
      const s = makeStorage();
      const c = loadCache(s.chrome);
      await c.setCached('@a', 1234);
      await c.setCached('@b', null);
      t.eq(await c.getCached('@a'), 1234, 'set/get number');
      t.eq(await c.getCached('@b'), null, 'set/get null (channel without a count)');
      await c.getCached('@a');
      await c.getCached('@zzz');
      t.eq(s.calls.get, 1, 'storage.local.get called once per activation (lookups come from memory)');
      t.eq(s.calls.set, 0, 'set does not write immediately (debounced flush)');
    }

    // load from existing storage (v0.1.0 schema) + TTL
    {
      const s = makeStorage({ ytvv_channel_cache: {
        '@fresh': { subs: 500, fetchedAt: now - HOUR },
        '@stale': { subs: 500, fetchedAt: now - 25 * HOUR },
        '@nullOld': { subs: null, fetchedAt: now - 2 * HOUR },
        '@nullNew': { subs: null, fetchedAt: now - 30 * 60 * 1000 },
        'video:abc': { subs: 'https://www.youtube.com/@a', fetchedAt: now - HOUR },
      } });
      const c = loadCache(s.chrome);
      t.eq(await c.getCached('@fresh'), 500, 'v0.1.0 entry, 1 h old → valid');
      t.eq(await c.getCached('@stale'), undefined, 'number, 25 h old → expired');
      t.eq(await c.getCached('@nullOld'), undefined, 'null, 2 h old → expired (short 1 h TTL)');
      t.eq(await c.getCached('@nullNew'), null, 'null, 30 min old → still valid');
      t.eq(await c.getCached('video:abc'), 'https://www.youtube.com/@a', 'video→channel (string) preserved');

      await c.flush();
      const saved = s.data.ytvv_channel_cache;
      t.ok(saved && !('@stale' in saved) && !('@nullOld' in saved), 'flush prunes expired entries');
      t.ok(saved && '@fresh' in saved && '@nullNew' in saved && 'video:abc' in saved, 'flush keeps valid entries');
    }

    // entry cap: keeps the newest
    {
      const initial = {};
      const N = 5010;
      for (let i = 0; i < N; i++) initial['@c' + i] = { subs: i, fetchedAt: now - (N - i) * 1000 }; // @c0 = oldest
      const s = makeStorage({ ytvv_channel_cache: initial });
      const c = loadCache(s.chrome);
      await c.flush();
      const saved = s.data.ytvv_channel_cache;
      t.eq(Object.keys(saved).length, c.MAX_ENTRIES, 'flush caps at MAX_ENTRIES');
      t.ok(!('@c0' in saved) && !('@c9' in saved) && '@c10' in saved && ('@c' + (N - 1)) in saved,
        'the cap removes the entries with the oldest fetchedAt');
    }

    // a write failure doesn't poison the cache
    {
      const s = makeStorage();
      const c = loadCache(s.chrome);
      await c.setCached('@a', 10);
      s.failNextSet();
      let threw = false;
      try { await c.flush(); } catch { threw = true; }
      t.ok(!threw, 'flush with a failing storage.set does not throw');
      t.eq(await c.getCached('@a'), 10, 'after a write failure, memory keeps serving');
      await c.setCached('@b', 20);
      await c.flush();
      t.eq(s.data.ytvv_channel_cache && s.data.ytvv_channel_cache['@b'] && s.data.ytvv_channel_cache['@b'].subs, 20,
        'the next flush writes normally (no poisoned chain)');
      t.ok(s.data.ytvv_channel_cache && '@a' in s.data.ytvv_channel_cache, 'the entry from the failed attempt is also written later');
    }

    // debounce: setCached schedules 1 flush
    {
      const s = makeStorage();
      const timers = [];
      const c = loadCache(s.chrome, (fn) => { timers.push(fn); return timers.length; });
      await c.setCached('@a', 1);
      await c.setCached('@b', 2);
      t.eq(timers.length, 1, 'several setCached calls schedule a single flush');
      timers[0]();
      await new Promise((r) => setTimeout(r, 0));
      await new Promise((r) => setTimeout(r, 0));
      t.eq(s.calls.set, 1, 'the debounce timer writes once');
    }

    // clearCache clears memory and storage
    {
      const s = makeStorage({ ytvv_channel_cache: { '@a': { subs: 1, fetchedAt: now } } });
      const c = loadCache(s.chrome);
      t.eq(await c.getCached('@a'), 1, 'precondition: entry loaded');
      await c.clearCache();
      t.eq(await c.getCached('@a'), undefined, 'clearCache clears memory');
      t.ok(!('ytvv_channel_cache' in s.data), 'clearCache removes it from storage');
    }

    // dedupe
    {
      const s = makeStorage();
      const c = loadCache(s.chrome);
      let calls = 0;
      let release;
      const gate = new Promise((r) => { release = r; });
      const factory = () => { calls++; return gate.then(() => 42); };
      const p1 = c.dedupe('@x', factory);
      const p2 = c.dedupe('@x', factory);
      release();
      const [r1, r2] = await Promise.all([p1, p2]);
      t.eq(calls, 1, 'dedupe: factory called once for concurrent requests for the same key');
      t.ok(r1 === 42 && r2 === 42, 'dedupe: both get the same result');
      await c.dedupe('@x', factory);
      t.eq(calls, 2, 'dedupe: once resolved, a new call runs the factory again');
    }
  } finally {
    console.warn = origWarn;
  }
}
