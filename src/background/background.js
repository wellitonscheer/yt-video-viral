import { getCached, setCached, dedupe, clearCache } from './cache.js';
import { fetchSubscribers } from './channel-fetcher.js';

const MSG_GET_SUBS = 'YTVV_GET_SUBS';
const LOG_PREFIX = '[YTVV/bg]';

// Caps how many network requests run at the same time (FIFO queue). Without it, a page with a cold
// cache fires 20-40 simultaneous downloads (channel page: ~64 KB compressed / 1-2 MB of HTML each)
// at the very moment YouTube is loading thumbnails and the player. Since the content script only asks
// for cards near the viewport, FIFO ≈ priority for what the user is looking at.
function createLimiter(max) {
  let active = 0;
  const queue = [];
  const next = () => {
    if (active >= max || queue.length === 0) return;
    active++;
    const { fn, resolve, reject } = queue.shift();
    Promise.resolve()
      .then(fn)
      .then(resolve, reject)
      .finally(() => {
        active--;
        next();
      });
  };
  return (fn) => new Promise((resolve, reject) => {
    queue.push({ fn, resolve, reject });
    next();
  });
}

const channelLimit = createLimiter(6);
const oembedLimit = createLimiter(8);

function channelKeyFromHref(channelHref) {
  if (!channelHref) return null;
  try {
    const url = new URL(channelHref, 'https://www.youtube.com');
    const path = url.pathname.replace(/^\/+|\/+$/g, '');
    const parts = path.split('/');
    if (parts[0]?.startsWith('@')) return parts[0];
    if (parts[0] === 'channel' && parts[1]) return 'channel/' + parts[1];
    if (parts[0] === 'user' && parts[1]) return 'user/' + parts[1];
    if (parts[0] === 'c' && parts[1]) return 'c/' + parts[1];
    return path || null;
  } catch {
    return null;
  }
}

function videoIdFromHref(videoHref) {
  if (!videoHref) return null;
  try {
    const url = new URL(videoHref, 'https://www.youtube.com');
    return url.searchParams.get('v');
  } catch {
    return null;
  }
}

// fetch with a timeout via AbortController. On timeout it throws AbortError — the callers (getChannelHref/
// getSubs) catch it and return null WITHOUT caching, so the handler never hangs and a transient failure
// is not cached for 24h. The timer starts when the request leaves the limiter queue, not when it enters.
async function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
  } finally {
    clearTimeout(timer);
  }
}

// The watch sidebar does not expose a channel anchor. oEmbed returns author_url
// (https://www.youtube.com/@handle), which we then pass to fetchSubscribers.
async function resolveChannelHrefViaOembed(videoHref) {
  const watchUrl = new URL(videoHref, 'https://www.youtube.com').toString();
  const url = 'https://www.youtube.com/oembed?url=' + encodeURIComponent(watchUrl) + '&format=json';
  const res = await fetchWithTimeout(url, {}, 6000);
  if (!res.ok) return null;
  const j = await res.json();
  return j.author_url || null;
}

async function getChannelHref({ channelHref, videoHref }) {
  if (channelHref) return channelHref;
  const videoId = videoIdFromHref(videoHref);
  if (!videoId) return null;

  const cacheKey = 'video:' + videoId;
  const cached = await getCached(cacheKey);
  if (cached !== undefined) return cached;

  return dedupe(cacheKey, async () => {
    try {
      const resolved = await oembedLimit(() => resolveChannelHrefViaOembed(videoHref));
      // Only cache an actual response (even null): a transient error stays out of the cache
      await setCached(cacheKey, resolved);
      return resolved;
    } catch (e) {
      console.warn(LOG_PREFIX, 'oembed failed for', videoHref, e);
      return null;
    }
  });
}

async function getSubs({ channelHref, videoHref }) {
  const resolvedHref = await getChannelHref({ channelHref, videoHref });
  const key = channelKeyFromHref(resolvedHref);
  if (!key) return null;

  const cached = await getCached(key);
  if (cached !== undefined) return cached;

  return dedupe(key, async () => {
    try {
      const subs = await channelLimit(() => fetchSubscribers(resolvedHref));
      // Only cache an actual response: a transient network error stays out of the cache
      await setCached(key, subs);
      return subs;
    } catch (e) {
      console.warn(LOG_PREFIX, 'fetch failed for', resolvedHref, e);
      return null;
    }
  });
}

// console.log(LOG_PREFIX, 'service worker started');

// After an update, drop the subscriber cache: values cached by an older version may be wrong (v0.2.1
// read a featured channel's count when YouTube served the icon header) and would otherwise stay for 24 h.
chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason === 'update') {
    clearCache().catch((e) => console.warn(LOG_PREFIX, 'cache clear on update failed', e));
  }
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // console.log(LOG_PREFIX, 'message received', msg, 'from tab', sender?.tab?.id);
  if (!msg || msg.type !== MSG_GET_SUBS) return false;

  getSubs({ channelHref: msg.channelHref, videoHref: msg.videoHref })
    .then((subs) => {
      // console.log(LOG_PREFIX, 'response', msg.channelHref || msg.videoHref, '->', subs);
      sendResponse({ ok: true, subs });
    })
    .catch((err) => {
      console.warn(LOG_PREFIX, 'getSubs error', err);
      sendResponse({ ok: false, error: String(err) });
    });

  return true; // async response
});
