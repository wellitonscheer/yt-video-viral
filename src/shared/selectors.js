// Only the card root selector, per context.
// The sub-fields (videoAnchor, channelAnchor, viewsEl) are located in scanner.js
// by content search (URL prefix + text regex), not by class name.

var YTVV = (typeof YTVV !== 'undefined') ? YTVV : {};

// The sidebar (watch page) uses <yt-lockup-view-model> directly, with no wrapper.
// Careful: on the home page, lockups appear NESTED inside ytd-rich-item-renderer; the
// scanner discards those cases in matchContext so the badge is not duplicated.
// grid and playlist are LEGACY renderers that YouTube still serves in a few places:
// ytd-grid-video-renderer on /gaming; ytd-playlist-video-renderer in "Watch later" (WL) and the
// user's own editable playlists (all other playlists already use yt-lockup-view-model).
YTVV.SELECTORS = {
  home:     { card: 'ytd-rich-item-renderer' },
  sidebar:  { card: 'yt-lockup-view-model' },
  search:   { card: 'ytd-video-renderer' },
  grid:     { card: 'ytd-grid-video-renderer' },
  playlist: { card: 'ytd-playlist-video-renderer' }
};

YTVV.CARD_SELECTORS = Object.values(YTVV.SELECTORS).map(function (ctx) { return ctx.card; });
YTVV.CARD_SELECTORS_JOINED = YTVV.CARD_SELECTORS.join(',');
// Every card that can WRAP a yt-lockup-view-model (all of them except the lockup itself).
YTVV.WRAPPER_SELECTORS_JOINED = YTVV.CARD_SELECTORS.filter(function (s) {
  return s !== YTVV.SELECTORS.sidebar.card;
}).join(',');
