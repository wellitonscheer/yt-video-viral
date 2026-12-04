// Fetches the channel page and extracts the subscriber count (inscritos/subscribers).
// Bilingual: pt-BR ("inscritos") and English ("subscribers"), compact ("498M") and long-form ("29.8 million").
//
// Only the page HEADER is read, because only the header belongs to the channel that owns the page. We
// parse the page's ytInitialData JSON and walk to
//   header.pageHeaderRenderer.content.pageHeaderViewModel.metadata.contentMetadataViewModel.metadataRows[].metadataParts[]
// In Dec 2026 YouTube serves two header variants, picked per request (an A/B test; the extension fetches
// without cookies, so every fetch is a new draw):
//  1. text header:  text.content "529M subscribers",  accessibilityLabel "529 million subscribers"
//  2. icon header:  text.content "62,1 mil513" (count + icon + video count, no word),
//                   accessibilityLabel "62,1 mil inscritos, 513 vídeos"
// So each part is tested on text.content first and then on accessibilityLabel.
//
// There is deliberately NO fallback to the rest of the page. The page also lists featured channels with
// their own counts ("label":"3,8 mil inscritos"), and v0.2.1 read the first of those whenever the icon
// header came back: @kiwiidal (62.1K) got 3.8K and a false 🔥 on every video. Video titles in the tabs
// (which come BEFORE the header in the HTML) can also look like "100K Subscribers". A wrong badge is worse
// than no badge: when the header can't be read we return null, which is cached for 1 h only (NULL_TTL_MS).

// Count at the START of the string, optional suffix, then "inscritos"/"subscribers" (singular too).
// Longer suffixes first (million before mil/mi, billion before bi). `\s` also matches the NBSP that pt-BR
// puts between number and unit; leading bidi marks are tolerated.
const SUBS_RE = /^[\s\u200e\u200f\u2066-\u2069]*(\d[\d.,]*(?:\s*(?:milh[õo]es|milh[ãa]o|thousand|million|billion|trillion|mil|mi|bi|M|K|B))?\s*(?:de\s+)?(?:inscritos?|subscribers?))/i;
// The page sets ytInitialData in an inline script. YouTube escapes "<" inside the JSON strings (\u003c),
// so the first "};</script>" after the assignment ends the object.
const INITIAL_DATA_RE = /(?:var ytInitialData|window\["ytInitialData"\])\s*=\s*(\{.+?\});\s*<\/script>/s;

export function parseCountStr(text) {
  if (!text || typeof text !== 'string') return null;
  // Accepts pt-BR ("milhões"/"milhão") and English long-form ("thousand"/"million"/"billion"/"trillion"),
  // both used in accessibility labels.
  // Important: longer alternatives come first — "million" BEFORE "mil"/"mi", otherwise "mil" would
  // match as a prefix of "million" and return 1e3 instead of 1e6 (same for "billion" before "bi").
  // Accepts multiple thousands separators (e.g. "1.234.567 inscritos" / "1,234,567 subscribers") via the `*` in the group
  const match = text.match(/([\d]+(?:[.,]\d+)*)\s*(milhões|milhão|thousand|million|billion|trillion|mil|mi|bi|M|K|B|m|k|b)?/i);
  if (!match) return null;

  const rawNum = match[1];
  const suffix = (match[2] || '').toLowerCase();

  const normalized = suffix
    ? rawNum.replace(/,/g, '.')
    : rawNum.replace(/[.,]/g, '');

  const num = parseFloat(normalized);
  if (isNaN(num)) return null;

  let multiplier = 1;
  if (suffix === 'k' || suffix === 'mil' || suffix === 'thousand') multiplier = 1e3;
  else if (suffix === 'm' || suffix === 'mi' || suffix === 'milhões' || suffix === 'milhão' || suffix === 'million') multiplier = 1e6;
  else if (suffix === 'b' || suffix === 'bi' || suffix === 'billion') multiplier = 1e9;
  else if (suffix === 'trillion') multiplier = 1e12;

  return Math.round(num * multiplier);
}

// Subscriber text of the channel that owns the page, from its parsed ytInitialData (null if the header
// has no subscriber part: hidden count, Topic/hub pages, or a header format we don't know yet).
function extractSubsFromInitialData(data) {
  const rows = data?.header?.pageHeaderRenderer?.content?.pageHeaderViewModel
    ?.metadata?.contentMetadataViewModel?.metadataRows;
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    for (const part of row?.metadataParts || []) {
      for (const text of [part?.text?.content, part?.accessibilityLabel]) {
        if (typeof text !== 'string') continue;
        const m = text.match(SUBS_RE);
        if (m) return m[1];
      }
    }
  }
  return null;
}

function extractInscritosFromHtml(html) {
  if (!html || typeof html !== 'string') return null;
  const m = html.match(INITIAL_DATA_RE);
  if (!m) return null;
  let data;
  try {
    data = JSON.parse(m[1]);
  } catch {
    return null;
  }
  return extractSubsFromInitialData(data);
}

// fetch with a timeout (see the same note in background.js). On timeout it throws and the caller doesn't cache.
async function fetchWithTimeout(url, options, timeoutMs) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    return await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchSubscribers(channelHref) {
  const url = normalizeChannelUrl(channelHref);
  // Accept-Language asks for pt-BR, but extraction is bilingual: if YouTube answers in English
  // (geo/IP often overrides the header on anonymous requests), we parse "subscribers" just the same.
  const res = await fetchWithTimeout(url, {
    credentials: 'omit',
    headers: { 'Accept-Language': 'pt-BR,pt;q=0.9,en;q=0.8' }
  }, 6000);
  if (!res.ok) return null;
  const html = await res.text();

  const text = extractInscritosFromHtml(html);
  if (!text) return null;
  return parseCountStr(text);
}

// Also exported for use in offline tests
export { extractInscritosFromHtml, extractSubsFromInitialData };

function normalizeChannelUrl(channelHref) {
  try {
    return new URL(channelHref, 'https://www.youtube.com').toString();
  } catch {
    return channelHref;
  }
}
