// Content script entry point. Watches the DOM, processes cards near the viewport, applies badges.
//
// YouTube RECYCLES card elements: when the sort order changes (e.g. "Popular" on the Videos tab), a
// search is redone or you navigate watch → watch, the same <ytd-rich-item-renderer>/<yt-lockup-view-model>
// starts showing another video. That is why the processed attribute stores the VIDEO ID (not "1"): if
// the card now shows another video, the old badge is removed and the card is processed again.

// console.log('[YTVV] content.js loaded — URL:', location.href);

(function () {
  var C = YTVV.CONSTANTS;
  var log = function () {
    if (!C.DEBUG) return;
    var args = [C.LOG_PREFIX].concat(Array.prototype.slice.call(arguments));
    console.log.apply(console, args);
  };
  var warn = function () {
    var args = [C.LOG_PREFIX].concat(Array.prototype.slice.call(arguments));
    console.warn.apply(console, args);
  };

  var SCAN_THROTTLE_MS = 200;
  // Only request data for cards within ~1 screen above/below the visible area. Cards in hidden SPA pages
  // (display:none) never intersect, so they never trigger a request.
  var VIEWPORT_MARGIN = '800px 0px';
  // Channel tabs that only list the channel's own uploads. Their cards have no channel anchor, so
  // instead of 1 oEmbed per video we use the page's channel. The Home tab is NOT included: it mixes
  // shelves with videos from other channels.
  var CHANNEL_UPLOADS_PATH = /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/(?:videos|streams)(?:\/|$)/;

  var inFlight = new WeakMap();   // card -> videoId with a pending request
  var nearViewport = new WeakSet();
  var observed = new Set();       // cards in the IntersectionObserver (so disconnected ones can be unobserved)
  var stats = { seen: 0, extracted: 0, sent: 0, replied: 0, badged: 0, errors: 0 };
  // window.__YTVV_STATS = stats;

  function currentVideoId(cardEl) {
    var a = cardEl.querySelector('a[href*="/watch"]');
    if (!a) return null;
    var href = a.getAttribute('href') || '';
    try {
      return new URL(href, location.origin).searchParams.get('v') || href;
    } catch (e) {
      return href;
    }
  }

  function removeBadges(cardEl) {
    var old = cardEl.querySelectorAll('.' + C.BADGE_CLASS);
    for (var i = 0; i < old.length; i++) old[i].remove();
  }

  function pageChannelHref(cardEl) {
    var m = location.pathname.match(CHANNEL_UPLOADS_PATH);
    if (!m) return null;
    var browse = cardEl.closest('ytd-browse');
    if (!browse || browse.hasAttribute('hidden') || browse.getAttribute('page-subtype') !== 'channels') return null;
    return '/' + m[1];
  }

  var io = new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      if (e.isIntersecting) {
        nearViewport.add(e.target);
        processCard(e.target);
      } else {
        nearViewport.delete(e.target);
      }
    }
  }, { rootMargin: VIEWPORT_MARGIN });

  function watch(cardEl) {
    if (observed.has(cardEl)) return;
    observed.add(cardEl);
    io.observe(cardEl);
  }

  function unwatch(cardEl) {
    if (!observed.has(cardEl)) return;
    observed.delete(cardEl);
    io.unobserve(cardEl);
  }

  function processCard(cardEl) {
    if (!cardEl) return;
    // Cheap matchContext before anything else: drops nested lockups (the wrapper does the processing).
    if (!YTVV.matchContext(cardEl)) return;

    var videoId = currentVideoId(cardEl);
    if (!videoId) return; // shorts, playlist, card still empty

    var done = cardEl.getAttribute(C.PROCESSED_ATTR);
    if (done === videoId) return;
    if (inFlight.get(cardEl) === videoId) return;

    if (done !== null) {
      // Recycled card: YouTube reused the element for another video. Forget the known
      // position; the IO re-evaluates whether the card is near the viewport.
      log('card recycled:', done, '->', videoId);
      removeBadges(cardEl);
      cardEl.removeAttribute(C.PROCESSED_ATTR);
      nearViewport.delete(cardEl);
    }

    if (!nearViewport.has(cardEl)) {
      watch(cardEl); // the IO callback calls processCard once it gets near the viewport
      return;
    }

    stats.seen++;

    var data = YTVV.extractCard(cardEl);
    if (!data) {
      log('card skipped (extract returned null):', cardEl.tagName);
      return; // stays observed: the next scan tries again (metadata may arrive later)
    }
    stats.extracted++;

    var views = YTVV.parseCount(data.viewsText);
    if (views === null) {
      log('invalid views:', data.viewsText);
      return;
    }

    var channelHref = data.channelHref || pageChannelHref(cardEl);
    log('card ->', { context: data.context, viewsText: data.viewsText, views: views, channelHref: channelHref });

    inFlight.set(cardEl, videoId);
    unwatch(cardEl);
    stats.sent++;

    try {
      chrome.runtime.sendMessage(
        { type: C.MSG_GET_SUBS, channelHref: channelHref, videoHref: data.videoHref },
        function (response) {
          var lastError = chrome.runtime.lastError; // always read it, otherwise Chrome logs "Unchecked lastError"
          if (inFlight.get(cardEl) === videoId) inFlight.delete(cardEl);
          stats.replied++;

          // Recycled while the response was in flight: drop it; the scan handles the new video.
          if (currentVideoId(cardEl) !== videoId) {
            scheduleScan();
            return;
          }

          // Mark it even on error: otherwise a failing SW would turn into a resend on every scan.
          cardEl.setAttribute(C.PROCESSED_ATTR, videoId);

          if (lastError) {
            stats.errors++;
            warn('sendMessage error:', lastError.message);
            return;
          }
          if (!response || !response.ok) {
            warn('bad response:', response);
            return;
          }

          var subs = response.subs;
          log('response subs=', subs, 'for', channelHref);

          if (subs === null || subs === undefined || subs <= 0) return;

          var ratio = views / subs;
          log('ratio=', ratio.toFixed(2), 'views=', views, 'subs=', subs);

          if (ratio >= C.RATIO_THRESHOLD) {
            // YouTube may have re-rendered the thumbnail <a> (same video) while the response was in flight.
            var container = cardEl.contains(data.thumbnailContainer)
              ? data.thumbnailContainer
              : cardEl.querySelector('a[href*="/watch"]');
            YTVV.applyBadge(container, ratio);
            stats.badged++;
          }
        }
      );
    } catch (e) {
      // Typically "Extension context invalidated" (extension updated/reloaded while the tab was open).
      inFlight.delete(cardEl);
      cardEl.setAttribute(C.PROCESSED_ATTR, videoId);
      stats.errors++;
      warn('sendMessage threw:', e);
      if (!chrome.runtime || !chrome.runtime.id) stop();
    }
  }

  function scan() {
    observed.forEach(function (card) {
      if (!card.isConnected) unwatch(card);
    });
    var cards = document.querySelectorAll(YTVV.CARD_SELECTORS_JOINED);
    for (var i = 0; i < cards.length; i++) processCard(cards[i]);
  }

  // Throttled full scan: a single querySelectorAll per window instead of walking every added
  // node. Covers new cards, cards filled in after insertion, infinite scroll and recycled
  // cards (where only the inner content/href changes, not the card element).
  var scanTimer = null;
  function scheduleScan() {
    if (scanTimer) return;
    scanTimer = setTimeout(function () {
      scanTimer = null;
      scan();
    }, SCAN_THROTTLE_MS);
  }

  var observer = new MutationObserver(scheduleScan);

  // Orphaned content script (extension updated/reloaded): stop observing instead of failing in a loop.
  function stop() {
    observer.disconnect();
    io.disconnect();
    observed.clear();
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = null;
  }

  function start() {
    log('start() called — selectors:', YTVV.CARD_SELECTORS_JOINED);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['href']
    });
    scan();
    log('observer active');
  }

  if (document.body) {
    start();
  } else {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  }

  // Global shortcut for manual inspection
  // window.__YTVV_RESCAN = function () { scan(); console.log('[YTVV] manual rescan, stats:', stats); };
  // window.__YTVV_TEST_PARSE = YTVV.parseCount;
})();
