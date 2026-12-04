// CONTENT-based extraction (not class names), resilient to YouTube redesigns.
// - videoAnchor: first <a href*="/watch"> inside the card.
// - channelAnchor: first <a> whose href starts with /@ /channel/ /user/ /c/ and that is NOT a
//   descendant of videoAnchor.
// - viewsText: first "leaf" element whose text matches the views pattern (pt-BR or en).
// - thumbnailContainer: videoAnchor itself (CSS forces a relative position).

var YTVV = (typeof YTVV !== 'undefined') ? YTVV : {};

YTVV.matchContext = function (cardEl) {
  var tag = cardEl.tagName.toLowerCase();
  // yt-lockup-view-model is both a root (sidebar, playlists, channel) and nested inside
  // ytd-rich-item-renderer (home) / ytd-video-renderer (search) / other wrappers. When
  // nested, we skip it: the wrapper will trigger processCard itself.
  if (tag === 'yt-lockup-view-model') {
    if (cardEl.parentElement && cardEl.parentElement.closest(YTVV.WRAPPER_SELECTORS_JOINED)) return null;
    return 'sidebar';
  }
  for (var name in YTVV.SELECTORS) {
    if (YTVV.SELECTORS[name].card === tag) return name;
  }
  return null;
};

// YTVV._missLogs = { home: 0, sidebar: 0, search: 0 };
//
// YTVV._logMiss = function (contextName, reason, cardEl) {
//   if (YTVV._missLogs[contextName] === undefined) YTVV._missLogs[contextName] = 0;
//   if (YTVV._missLogs[contextName] >= 3) return;
//   YTVV._missLogs[contextName]++;
//
//   var prefix = YTVV.CONSTANTS.LOG_PREFIX;
//   console.log(prefix, 'extractCard miss in', contextName + ':', reason);
//   if (cardEl && cardEl.outerHTML) {
//     console.log(prefix, 'outerHTML[0..300]:', cardEl.outerHTML.slice(0, 300));
//   }
// };

// Accepts plural and singular in both languages: "1.2M views" / "1 view" / "523 mil visualizações" / "1 visualização".
YTVV._VIEWS_PATTERN = /\b\d[\d.,]*\s*(?:thousand|million|billion|trillion|mil|mi|bi|milhões|milhão|K|M|B)?\s*(?:de\s+)?(?:views?|visualizaç(?:ões|ão))\b/i;

// The compact layout (e.g. a channel's Videos tab) shows only "548" on screen, but the <span> carries
// aria-label="548 visualizações" / "548 views". Anchored to the WHOLE label (^...$) so it doesn't pick up
// title/thumbnail aria-labels that merely contain the word (e.g. "Top 10 gols 548 visualizações").
YTVV._VIEWS_LABEL_PATTERN = /^\s*\d[\d.,]*\s*(?:thousand|million|billion|trillion|milhões|milhão|mil|mi|bi|K|M|B)?\s*(?:de\s+)?(?:views?|visualizaç(?:ões|ão))\s*$/i;

// YouTube's current compact layout omits the word "views/visualizações" and shows only the count
// ("70 mi • há 10 dias"). For the fallback (see extractCard), we recognize a BARE count (whole text =
// number+suffix, with a suffix or a separator, to reject stray integers) and a relative DATE (pt/en)
// that confirms the count sits in a video metadata line rather than being a stray number.
YTVV._BARE_COUNT_PATTERN = /^(\d[\d.,]*)\s*(thousand|million|billion|trillion|mil|mi|bi|milhões|milhão|K|M|B)?$/i;
YTVV._DATE_HINT_PATTERN = /(^|\s)há\s|\bago\b|atrás|transmitido|streamed|\b\d+\s*(?:dias?|semanas?|sem\.|meses|m[êe]s|anos?|horas?|minutos?|days?|weeks?|months?|years?|hours?|minutes?)\b/i;

// The title and the description snippet can also say "<n> views" ("I got 1 Billion Views", "Thanks for
// 100K views!"), and they come BEFORE the metadata line in the DOM. Text inside them is never the count.
YTVV._SKIP_TEXT_SELECTOR = 'h3, #video-title, #video-title-link, #description-text, .metadata-snippet-container, .metadata-snippet-text';

YTVV._inSkippedText = function (node, cardEl) {
  var skipped = node.closest ? node.closest(YTVV._SKIP_TEXT_SELECTOR) : null;
  return !!(skipped && cardEl.contains(skipped));
};

// A node that CONTAINS the title is skipped too: in lockup cards a short wrapper (h3 + metadata row, under
// 80 characters) is reached before its children, and its text "How I got 1M views… 9K views" would match
// the title's count first.
YTVV._holdsSkippedText = function (node) {
  return !!(node.querySelector && node.querySelector(YTVV._SKIP_TEXT_SELECTOR));
};

// A bare integer ("939") is a view count only when it OPENS a short metadata line and the rest of that
// line is ONLY a relative date with its own number ("939 há 58 min.", "944 59 min ago", "762 • 3y ago").
// This is how search and "Watch later" show videos with fewer than 1,000 views. The line is the leaf's
// parent or grandparent, never the card itself nor anything holding the title or the thumbnail: the
// playlist position "3" of a "Watch later" card must not read the card's "… 762 • 3y ago" as its date.
// It also keeps out the "2" of a "2 days ago" split into leaves, the "10" inside "há 10 dias" and video
// counts ("12 videos").
YTVV._opensDateLine = function (leaf, text, cardEl, videoAnchor) {
  var line = leaf.parentElement;
  for (var hops = 0; line && hops < 2; hops++, line = line.parentElement) {
    if (line === cardEl || !cardEl.contains(line)) return false;
    if (line.contains(videoAnchor) || line.querySelector(YTVV._SKIP_TEXT_SELECTOR)) return false;
    var lineText = (line.textContent || '').replace(/\s+/g, ' ').replace(/^[\s•·|]+/, '').trim();
    if (lineText.length > 60) return false;
    if (lineText.indexOf(text) !== 0) continue;
    var rest = lineText.slice(text.length).replace(/^[\s•·|]+/, '').replace(/[\s•·|]+$/, '');
    if (rest && rest.length <= 30 && /\d/.test(rest) && YTVV._DATE_HINT_PATTERN.test(rest)) return true;
  }
  return false;
};

YTVV.extractCard = function (cardEl) {
  var contextName = YTVV.matchContext(cardEl);
  if (!contextName) return null;

  // videoAnchor — any <a> pointing to /watch
  var videoAnchor = cardEl.querySelector('a[href*="/watch"]');
  if (!videoAnchor) return null; // shorts, channel, plain playlist — silently ignored
  var videoHref = videoAnchor.href || videoAnchor.getAttribute('href');

  // channelAnchor — channel prefix, skipping anchors nested inside videoAnchor.
  // May not exist (the watch sidebar uses only <div role="button"> + span);
  // in that case the background resolves it via oEmbed from videoHref.
  var channelAnchor = null;
  var candidates = cardEl.querySelectorAll(
    'a[href^="/@"], a[href^="/channel/"], a[href^="/user/"], a[href^="/c/"]'
  );
  for (var i = 0; i < candidates.length; i++) {
    if (videoAnchor.contains(candidates[i])) continue;
    channelAnchor = candidates[i];
    break;
  }
  var channelHref = channelAnchor ? (channelAnchor.href || channelAnchor.getAttribute('href')) : null;

  // viewsText — TreeWalker, first leaf (or near-leaf) node whose text matches the pattern
  var viewsText = null;
  var walker = document.createTreeWalker(cardEl, NodeFilter.SHOW_ELEMENT, null);
  var node;
  while ((node = walker.nextNode())) {
    if (node.children.length > 3) continue;
    var t = (node.textContent || '').trim();
    if (!t || t.length > 80) continue;
    if (YTVV._inSkippedText(node, cardEl) || YTVV._holdsSkippedText(node)) continue;
    var vm = t.match(YTVV._VIEWS_PATTERN);
    if (vm) {
      // Only the matched "33K views", never the whole node: on /gaming the node also holds the channel
      // name, and "Moldfish2278 33K views" would parse as 2278 M (2.278 billion views).
      viewsText = vm[0];
      break;
    }
  }
  // aria-label (additive — only runs if the visible text didn't include the word): covers counts < 1000
  // in the compact layout, which appear as a bare integer ("548") with the word only in the label.
  if (!viewsText) {
    var labeled = cardEl.querySelectorAll('[aria-label]');
    for (var li = 0; li < labeled.length; li++) {
      if (YTVV._inSkippedText(labeled[li], cardEl) || YTVV._holdsSkippedText(labeled[li])) continue;
      var label = labeled[li].getAttribute('aria-label');
      if (label && label.length <= 40 && YTVV._VIEWS_LABEL_PATTERN.test(label)) {
        viewsText = label.trim();
        break;
      }
    }
  }
  // Fallback (additive — only runs if the word-anchored path failed): current YouTube sometimes
  // shows the count WITHOUT "views/visualizações" (e.g. "70 mi • há 10 dias"). We look for a leaf whose
  // WHOLE text is a bare count (with a suffix OR a separator) and that sits next to a relative date
  // (a short ancestor with a date marker), confirming it is the video's metadata line.
  if (!viewsText) {
    var w2 = document.createTreeWalker(cardEl, NodeFilter.SHOW_ELEMENT, null);
    var leaf;
    while ((leaf = w2.nextNode())) {
      if (leaf.children.length > 0) continue; // real leaves only
      var lt = (leaf.textContent || '').trim();
      if (!lt || lt.length > 24) continue;
      if (YTVV._inSkippedText(leaf, cardEl)) continue;
      var bm = lt.match(YTVV._BARE_COUNT_PATTERN);
      if (!bm) continue;
      var hasSuffix = !!bm[2];
      var hasSep = /[.,]/.test(bm[1]);
      // a bare integer needs the stricter check (see _opensDateLine); counts with a suffix or a separator
      // only need a date nearby
      if (!hasSuffix && !hasSep) {
        if (YTVV._opensDateLine(leaf, lt, cardEl, videoAnchor)) { viewsText = lt; break; }
        continue;
      }
      // confirm the metadata context: some short ancestor contains a relative-date marker
      var anc = leaf.parentElement;
      var hops = 0;
      while (anc && hops < 4) {
        var at = (anc.textContent || '').trim();
        if (at.length <= 60 && YTVV._DATE_HINT_PATTERN.test(at)) { viewsText = lt; break; }
        anc = anc.parentElement;
        hops++;
      }
      if (viewsText) break;
    }
  }
  if (!viewsText) {
    // YTVV._logMiss(contextName, 'viewsEl not found (text search)', cardEl);
    return null;
  }

  return {
    context: contextName,
    videoHref: videoHref,
    channelHref: channelHref,
    viewsText: viewsText,
    thumbnailContainer: videoAnchor
  };
};

// Manual inspector: __YTVV_INSPECT() or __YTVV_INSPECT('ytd-compact-video-renderer')
// window.__YTVV_INSPECT = function (cardSelector) {
//   cardSelector = cardSelector || 'ytd-rich-item-renderer';
//   var cardEl = document.querySelector(cardSelector);
//   if (!cardEl) {
//     console.log('[YTVV/inspect] no card for', cardSelector);
//     return null;
//   }
//
//   var videoAnchor = cardEl.querySelector('a[href*="/watch"]');
//   var channelAnchors = Array.from(cardEl.querySelectorAll(
//     'a[href^="/@"], a[href^="/channel/"], a[href^="/user/"], a[href^="/c/"]'
//   ));
//   var data = YTVV.extractCard(cardEl);
//
//   console.table([
//     { campo: 'videoAnchor',                    ok: !!videoAnchor,                       valor: videoAnchor ? videoAnchor.href : '—' },
//     { campo: 'channelAnchors (total)',         ok: channelAnchors.length > 0,           valor: channelAnchors.length },
//     { campo: 'channelAnchor (selected)',       ok: !!(data && data.channelHref),        valor: data ? data.channelHref : '—' },
//     { campo: 'viewsText',                      ok: !!(data && data.viewsText),          valor: data ? data.viewsText : '—' },
//     { campo: 'extract() result',               ok: !!data,                              valor: data ? 'OK' : 'null' }
//   ]);
//   return data;
// };
