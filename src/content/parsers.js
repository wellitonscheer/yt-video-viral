// parseCount("1,2 mi de visualizações") -> 1200000
// parseCount("523 mil") -> 523000
// parseCount("15K views") -> 15000
// parseCount(null|undefined|"") -> null
// parseCount("no number here") -> null

var YTVV = (typeof YTVV !== 'undefined') ? YTVV : {};

YTVV.parseCount = function (text) {
  if (!text || typeof text !== 'string') return null;

  // Captures the first number (with an optional , or . decimal), optionally followed by a suffix.
  // pt-BR: "1,2 mi", "523 mil", "1,2 bi", "2,42 milhões"
  // en:    "1.2M", "523K", "1.2B", "29.8 million"
  // Longer alternatives first — million/billion BEFORE mil/mi/bi, otherwise "mil" would match
  // as a prefix of "million" and return 1e3 instead of 1e6.
  // Accepts multiple thousands separators (e.g. "1.234.567" / "1,234,567") via the `*` in the group
  var match = text.match(/([\d]+(?:[.,]\d+)*)\s*(milhões|milhão|thousand|million|billion|trillion|mil|mi|bi|M|K|B|m|k|b)?/i);
  if (!match) return null;

  var rawNum = match[1];
  var suffix = (match[2] || '').toLowerCase();

  // pt-BR uses a decimal comma. "1.234" (en) or "1,234" (pt-BR thousands) with no suffix is
  // ambiguous. Heuristic: with a suffix, comma = decimal; without one, comma = thousands separator.
  var normalized;
  if (suffix) {
    // With a suffix, the fractional part is treated as such (replace , with .)
    normalized = rawNum.replace(/,/g, '.');
  } else {
    // No suffix: strip thousands separators (both . and ,) — view count "1.234" = 1234
    normalized = rawNum.replace(/[.,]/g, '');
  }

  var num = parseFloat(normalized);
  if (isNaN(num)) return null;

  var multiplier = 1;
  if (suffix === 'k' || suffix === 'mil' || suffix === 'thousand') multiplier = 1e3;
  else if (suffix === 'm' || suffix === 'mi' || suffix === 'milhões' || suffix === 'milhão' || suffix === 'million') multiplier = 1e6;
  else if (suffix === 'b' || suffix === 'bi' || suffix === 'billion') multiplier = 1e9;
  else if (suffix === 'trillion') multiplier = 1e12;

  return Math.round(num * multiplier);
};

// Extracts the channel handle from the URL: https://www.youtube.com/@name -> @name
//                                            https://www.youtube.com/channel/UCxxx -> UCxxx
//                                            https://www.youtube.com/user/foo -> user/foo
YTVV.extractChannelKey = function (channelHref) {
  if (!channelHref) return null;
  try {
    var url = new URL(channelHref, 'https://www.youtube.com');
    var path = url.pathname.replace(/^\/+|\/+$/g, '');
    // Cases: "@handle", "channel/UCxxx", "user/foo", "c/foo"
    var parts = path.split('/');
    if (parts[0].startsWith('@')) return parts[0];
    if (parts[0] === 'channel' && parts[1]) return 'channel/' + parts[1];
    if (parts[0] === 'user' && parts[1]) return 'user/' + parts[1];
    if (parts[0] === 'c' && parts[1]) return 'c/' + parts[1];
    return path || null;
  } catch (e) {
    return null;
  }
};
