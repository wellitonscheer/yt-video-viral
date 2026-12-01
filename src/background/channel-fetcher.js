// Fetches the channel page and extracts the subscriber count (inscritos/subscribers).
// Bilingual: pt-BR ("inscritos") and English ("subscribers"), compact ("498M") and long-form ("29.8 million").
// Cascading strategy, based on what YouTube currently returns:
//  1. pageHeaderRenderer:   pt "content":"20,7 mi de inscritos"  | en "content":"498M subscribers"
//  2. accessibility label:  pt "label":"2,42 milhões de inscritos" | en "label":"29.8 million subscribers"
//  3. simpleText (legacy form)
//  4. runs (legacy form)
//  5. <meta name="description"> (fallback)
//
// RELIABILITY: strategy 1 (pageHeaderRenderer "content") is the only one guaranteed to belong to the
// channel that owns the page, in both languages. Strategy 2 ("label") is best-effort: channel pages list
// featured channels with their own labels, and .match() returns the FIRST one — which may belong to a
// featured channel, not the owner. That is why 1 comes first; 2-5 are rare fallbacks.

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

function extractInscritosFromHtml(html) {
  // 1) pageHeaderRenderer: pt "content":"X mi de inscritos" | en "content":"498M subscribers"
  //    Anchor: number + optional suffix immediately before "inscritos"/"subscribers", with no prefix.
  //    Since it requires a digit right after the quote, it won't capture "@OutroCanal • 247 inscritos" from related cards.
  //    Bilingual suffix, longer alternatives first (million before mi/mil; billion before bi).
  let m = html.match(/"content":"(\d[\d.,]*(?:\s*(?:milh[õo]es|milh[ãa]o|thousand|million|billion|trillion|mil|mi|bi|M|K|B))?\s*(?:de\s+)?(?:inscritos|subscribers))"/i);
  if (m) return m[1];

  // 2) accessibility label — same anchor (best-effort, see the reliability note above)
  m = html.match(/"label":"(\d[\d.,]*(?:\s*(?:milh[õo]es|milh[ãa]o|thousand|million|billion|trillion|mil|mi|bi|M|K|B))?\s*(?:de\s+)?(?:inscritos|subscribers))"/i);
  if (m) return m[1];

  // 3) simpleText (legacy form)
  m = html.match(/"subscriberCountText"\s*:\s*\{\s*"simpleText"\s*:\s*"([^"]+)"/);
  if (m) return m[1];

  // 4) runs (legacy form)
  // [\s\S]*? crosses sub-objects (e.g. "accessibility":{...}) before reaching "runs"
  m = html.match(/"subscriberCountText"\s*:\s*\{[\s\S]*?"runs"\s*:\s*\[([^\]]+)\]/);
  if (m) {
    const parts = [...m[1].matchAll(/"text"\s*:\s*"([^"]+)"/g)].map(x => x[1]);
    if (parts.length) return parts.join('');
  }

  // 5) meta description fallback (rare)
  m = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
  if (m) {
    const sub = m[1].match(/[\d.,]+\s*[mMkKbB][iI]?\s*(?:subscribers|inscritos)/i);
    if (sub) return sub[0];
  }

  return null;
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
export { extractInscritosFromHtml };

function normalizeChannelUrl(channelHref) {
  try {
    return new URL(channelHref, 'https://www.youtube.com').toString();
  } catch {
    return channelHref;
  }
}
