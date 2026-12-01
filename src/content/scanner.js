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
    if (YTVV._VIEWS_PATTERN.test(t)) {
      viewsText = t;
      break;
    }
  }
  // aria-label (additive — only runs if the visible text didn't include the word): covers counts < 1000
  // in the compact layout, which appear as a bare integer ("548") that the fallback below rejects on purpose.
  if (!viewsText) {
    var labeled = cardEl.querySelectorAll('[aria-label]');
    for (var li = 0; li < labeled.length; li++) {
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
      var bm = lt.match(YTVV._BARE_COUNT_PATTERN);
      if (!bm) continue;
      var hasSuffix = !!bm[2];
      var hasSep = /[.,]/.test(bm[1]);
      if (!hasSuffix && !hasSep) continue; // reject short stray integers (e.g. the "10" of a date)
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
