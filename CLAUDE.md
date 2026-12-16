# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Stack

Vanilla JS Chrome extension (Manifest V3). **No `package.json`, no bundler, no lint.** Each file is loaded directly by the browser as declared in `manifest.json`. Don't run `npm install` or expect to find build scripts.

There are tests in `tests/` (see `tests/README.md`), but **with no dependencies**: the unit tests run with `node tests/unit/run.mjs` (they load the code by reading the file as text + `eval`, no `package.json`); the DOM/badge tests are HTML pages driven by the Playwright MCP (`tests/browser/`). The real E2E with the extension loaded is still a **manual** step in `chrome://extensions`.

## Running locally

1. Open `chrome://extensions/` in Chrome/Brave/Edge.
2. Turn on **Developer mode** (top-right corner).
3. **Load unpacked** → point it at the root of this repository.
4. Open https://www.youtube.com and check the 🔥 badges over the thumbnails.

After editing **content scripts** (`src/content/`, `src/shared/`), click the **reload** button on the extension card and press F5 on the YouTube tab.

After editing the **service worker** (`src/background/`), click the **"service worker"** link on the extension card to open its dedicated DevTools, and click reload.

## Architecture — three layers

### `src/shared/` — loaded first by the content scripts
- `constants.js` creates the global `window.YTVV.CONSTANTS` (`CACHE_TTL_MS`, `RATIO_THRESHOLD`, `PROCESSED_ATTR`, `BADGE_CLASS`, `MSG_GET_SUBS`, `LOG_PREFIX`, `DEBUG`).
- `selectors.js` defines `YTVV.SELECTORS` per context (`home`, `sidebar`, `search`, and the legacy `grid`/`playlist`) and aggregates them into `YTVV.CARD_SELECTORS_JOINED`; `YTVV.WRAPPER_SELECTORS_JOINED` = all of them except `yt-lockup-view-model` (the ones that can wrap a lockup).

⚠️ **The service worker does NOT import `shared/`.** It has literal copies (`MSG_GET_SUBS` in `background.js:4`, `CACHE_TTL_MS` in `cache.js:10`). If you change an IPC protocol constant, **change it on both sides**, otherwise the handshake breaks silently (the handler ignores the message, the badge never shows up).

### `src/content/` — content scripts (order matters, see `manifest.json`)
- `parsers.js` — `YTVV.parseCount(text)` (text → absolute number, supports pt-BR `"1,2 mi"` and en `"1.2M"`) and `YTVV.extractChannelKey(href)`.
- `scanner.js` — `YTVV.extractCard(cardEl)` walks the card with a `TreeWalker` and finds `videoAnchor` (`a[href*="/watch"]`), `channelAnchor` (prefixes `/@`, `/channel/`, `/user/`, `/c/`) and `viewsText`. Text inside the **title or the description snippet** (`_SKIP_TEXT_SELECTOR`: `h3`, `#video-title`, `#description-text`, …) is never read: titles like "I got 1 Billion Views" and descriptions like "Thanks for 100K views!" come BEFORE the metadata line. For views there are **three paths**, in order: (1) anchored on the word via `_VIEWS_PATTERN`, keeping **only the matched substring** (on `/gaming` the node also holds the channel name, and "Moldfish2278 33K views" parsed as 2278 M); (2) an **`aria-label`** that is ONLY the count (`_VIEWS_LABEL_PATTERN`, anchored `^…$`) — covers counts < 1000 in the compact layout (a channel's Videos tab), which show on screen as `"548"` while the `<span>` has `aria-label="548 visualizações"`; (3) an **additive fallback** (`_BARE_COUNT_PATTERN` + `_DATE_HINT_PATTERN`) for YouTube's compact layout, which shows the count WITHOUT "views/visualizações" (e.g. `"70 mi • há 10 dias"`): a leaf whose whole text is a count with a suffix or a separator, next to a relative date; a **bare integer** (`"939 há 58 min."`, how search and "Watch later" show < 1000 views) only passes `_opensDateLine`: it must open a short line, inside the card but not holding the title or thumbnail, whose rest is only a date with its own number (this rejects the "Watch later" position number, a date split into leaves, "12 videos"). (2) and (3) only run if the previous paths failed. `matchContext(cardEl)` discards a `yt-lockup-view-model` nested in any wrapper (`WRAPPER_SELECTORS_JOINED`) to avoid a duplicate badge.
- `badge.js` — `YTVV.applyBadge(container, ratio)` creates/updates/removes a `<div class="ytvv-badge ytvv-badge--low|mid|high">`. Color thresholds: yellow `≥ 1x`, orange `≥ 2x`, red `≥ 5x`. `YTVV.formatRatio` follows the YouTube UI language (`<html lang>`): comma in Portuguese (`3,2x`), dot in every other language (`3.2x`); `≥ 10` (after rounding) becomes an integer.
- `content.js` — entry point. `MutationObserver(document.body)` (`childList` + `href`) schedules a **throttled full scan** (~200 ms) of `CARD_SELECTORS_JOINED` — covers new cards, cards filled in late, infinite scroll and **recycled** cards. Idempotency via the `data-ytvv-processed="<videoId>"` attribute (the video ID, not `"1"`) + a `WeakMap inFlight` card→videoId. An `IntersectionObserver` (`rootMargin: 800px`) only releases the request for cards near the viewport (hidden SPA pages never trigger a request). On a channel's **Videos/Live** tab, a card without a channel anchor uses the channel from the URL (`pageChannelHref`) instead of 1 oEmbed per video.

### `src/background/` — service worker (ES modules, `"type": "module"`)
- `background.js` — entry. `chrome.runtime.onMessage` listener for `MSG_GET_SUBS`. Orchestrates: `getChannelHref` → `getSubs` → response. `resolveChannelHrefViaOembed` covers the `/watch` sidebar case (no channel anchor in the DOM). `createLimiter` (FIFO queue) caps concurrent requests: 6 channel pages, 8 oEmbeds — the 6 s timeout only starts when the request leaves the queue.
- `cache.js` — `getCached`/`setCached`/`dedupe`/`clearCache`/`flush` over `chrome.storage.local['ytvv_channel_cache']`. Schema: `{ [key]: { subs, fetchedAt } }` (channel keys, and `video:<id>` → oEmbed href). TTL 24 h (1 h for `null`). Loads the object **once per SW activation** into an in-memory `Map`; `setCached` only updates memory and schedules `flush()` (1 s debounce), which prunes expired entries, caps at `MAX_ENTRIES` (5000, removing the oldest) and writes once. `flush` never rejects (failure → `console.warn`).
- `channel-fetcher.js` — `fetchSubscribers(channelHref)` `fetch`es the channel's HTML page (with a timeout via `AbortController`, ~6 s) and `extractInscritosFromHtml` reads the count **from the page header only**: it `JSON.parse`s the page's `ytInitialData` and `extractSubsFromInitialData` walks `header.pageHeaderRenderer.content.pageHeaderViewModel.metadata.contentMetadataViewModel.metadataRows[].metadataParts[]`, testing each part's `text.content` and then its `accessibilityLabel` against a regex anchored at the start (count + optional suffix + `inscritos?|subscribers?`). **Bilingual:** tolerates pt-BR abbreviations (`mi`, `mil`, `bi`, `milhões`) and English compact/long-form (`M`, `K`, `B`, `million`, `thousand`, `billion`). Anything else (no `ytInitialData`, broken JSON, header without a subscriber part) returns `null` — there is deliberately no fallback to the rest of the page (see Known pitfalls).

### `_locales/` — extension name and summary
- The manifest uses `__MSG_extName__` / `__MSG_extDescription__` and `default_locale: "en"`. The strings live in `_locales/en/messages.json` and `_locales/pt_BR/messages.json`.
- **They are the Chrome Web Store title and summary** (max. 75 and 132 characters). Changing them requires a new package.
- Each folder is a listing language in the dashboard, with its own description (`docs/STORE_LISTING.md` / `docs/STORE_LISTING.pt-BR.md`).
- There are no other UI strings: the badge is just `🔥 3,2x`.

### `docs/` — project site (GitHub Pages)
- Served from `main` / `docs` at https://wellitonscheer.github.io/yt-video-viral/ (English) and `/pt-BR` (Portuguese). A merge to `main` publishes it.
- `docs/index.html` and `docs/pt-BR.html` are plain HTML with no Jekyll front matter. They are translations of each other: **change both**. Styles, script, images and fonts are in `docs/assets/`.
- `site.js` runs the demo: the switch turns the badges on and off, and selecting a video shows its views and subscribers. The badges are HTML over screenshots, so the numbers, the colors (`.badge--low|mid|high`, copied from `src/content/badge.css`) and the decimal separator are written by hand in each page. Without JavaScript the badges just show.
- No analytics, external fonts or embeds on the page. Links to the store carry `utm_source=site`.
- `docs/PRIVACY.md` and `docs/PRIVACY.pt-BR.md` still use the default Pages theme. **Don't move or rename them:** the store listing points to their URLs.
- To preview: `python3 -m http.server` inside `docs/`, then open `/` and `/pt-BR.html`. The `pt-BR` and `PRIVACY` links without an extension only work on GitHub Pages.

## Request flow

```
content script               service worker
─────────────────            ──────────────────────────────
extractCard(cardEl)
  → { videoHref, channelHref, viewsText }
parseCount(viewsText)
  → views (number)
(only when the card is near the viewport — IntersectionObserver)
sendMessage({type: MSG_GET_SUBS, channelHref, videoHref})
  (channelHref missing on a channel's Videos tab → channel from the URL)
                             onMessage handler
                             → getSubs({channelHref, videoHref})
                                 ├── if channelHref missing: resolveChannelHrefViaOembed(videoHref)
                                 │     (fetch youtube.com/oembed)
                                 │     (oembedLimit: max. 8 concurrent)
                                 ├── channelKeyFromHref → cache get (memory)
                                 ├── miss? fetch channel page (channelLimit: max. 6)
                                 │     → extractInscritosFromHtml
                                 │     → parseCountStr
                                 └── cache set (memory + deferred flush) + respond {ok, subs}
sendResponse callback
  → card still shows the same video? otherwise discard (it was recycled)
  → setAttribute('data-ytvv-processed', videoId)
  → ratio = views/subs
  → ratio >= RATIO_THRESHOLD ? applyBadge() : nothing
```

## Known pitfalls

- **The MV3 SW is ephemeral.** Any module variable in `background/` is reset when Chrome terminates the worker (~30 s idle). `inFlight` and `cache.js`'s in-memory `Map` are correct **within** one activation (the `Map` is reloaded from storage on the next one); the only real persistence is `chrome.storage.local`, written by the debounced `flush`.
- **Duplicated parsers.** `YTVV.parseCount` in `src/content/parsers.js` and `parseCountStr` in `src/background/channel-fetcher.js` are identical code (same bilingual suffix alternation, same multipliers incl. `million`/`thousand`/`billion`/`trillion`). Keep them in sync when fixing parsing bugs — `tests/unit/parsers.test.mjs` asserts that both produce identical output.
- **Language (pt-BR + en).** Both `_VIEWS_PATTERN` (`scanner.js`) and `extractInscritosFromHtml` (background) are **bilingual**: anchors `(?:views?|visualizaç(?:ões|ão))` and `(?:inscritos|subscribers)`. ⚠️ **Suffix order matters:** `million`/`billion`/`thousand` come BEFORE `mil`/`mi`/`bi` in the alternation, otherwise `mil` would match as a prefix of `million` and return 1e3 instead of 1e6. For a third language, add the anchor + the long-form multipliers to both parsers.
- **Recycled cards.** YouTube reuses the SAME card element for another video: sort chips ("Em alta" (Popular) on the Videos tab), a new search via SPA, watch → watch. That's why `data-ytvv-processed` stores the **video ID**: if it differs from the card's current video, `processCard` removes the old badge and reprocesses; the SW response is discarded if the card switched videos while it was in flight. Don't go back to a boolean attribute — with it, "Em alta" showed 0 of 30 badges.
- **Channel shortcut only on uploads.** `pageChannelHref` only applies to `/{channel}/videos|streams` inside a visible `ytd-browse[page-subtype="channels"]`. The Home tab is left out (it mixes shelves with videos from other channels) and keeps using oEmbed.
- **Nested cards.** `yt-lockup-view-model` appears both standalone (sidebar, playlists, a channel's Home tab) and nested in `ytd-rich-item-renderer`/`ytd-video-renderer`. `matchContext` returns `null` when there is any wrapper (`WRAPPER_SELECTORS_JOINED`) above it, so the outer wrapper triggers `processCard` exactly once.
- **Legacy renderers.** Almost everything is `yt-lockup-view-model`/`ytd-rich-item-renderer` by now, but YouTube still serves old renderers in a few places: `ytd-playlist-video-renderer` in **"Assistir mais tarde"** (Watch later) (`/playlist?list=WL`, logged in; probably also the user's own editable playlists — `LL` and third-party playlists already use lockup) and `ytd-grid-video-renderer` on **`/gaming`**. Before removing a selector "nobody uses", probe it live while **logged in** — several pages (subscriptions, history, WL, You) only exist when logged in.
- **Out of scope (decided).** (1) The **playlist/mix side list on `/watch`** (`ytd-playlist-panel-video-renderer`) shows no views, neither in the DOM nor in the data (`playlistPanelVideoRenderer` has no `viewCount`); a badge would require downloading each item's `/watch` (~140 KB compressed / ~1.4 MB each) — the user chose to leave it without a badge. (2) The **video being played** also gets no badge (user decision). Lives/premieres (no view count) and Mix/playlist cards get no badge by nature.
- **A tab left open during an extension update shows no badges.** When the extension is reloaded/updated, the content script in open tabs is orphaned (`stop()`) and Chrome doesn't inject the new one until an **F5** — navigating via links inside YouTube (SPA) is not enough. Symptom: "it stopped working" on every page of that tab.
- **Channel header A/B test — read ONLY the header.** Since ~Dec 2026 YouTube serves two channel headers, drawn per request (the SW fetches without cookies, so every fetch is a new draw): the **text** header (`text.content: "529M subscribers"`) and the **icon** header (`text.content: "62,1 mil513"` = count + icon + video count with no word; the count with the word is only in `accessibilityLabel: "62,1 mil inscritos, 513 vídeos"`). v0.2.1 scanned the whole HTML with regexes: on the icon header it fell through to `"label":"…inscritos"`, which belongs to the **featured channels** listed on the page (@kiwiidal 62.1K read as kiwionline's 3.8K → false 🔥 on every video), and video titles in the tabs (which come BEFORE the header in the HTML) could match too. Never add a page-wide fallback again: a wrong badge is worse than none, and `null` is only cached for 1 h. `background.js` clears the cache on `onInstalled` with `reason === 'update'`, so wrong values cached by an older version don't survive an update.
- **Cache poisoning avoided.** `getChannelHref`/`getSubs` only call `setCached` on actual responses (even a definitive `null`). A fetch exception (incl. the `AbortController` timeout) → returns `null` **without** caching, avoiding 24 h without a badge after a transient failure. In addition, `null` entries (channel without a count OR parse failure) use the short TTL `NULL_TTL_MS` (1 h) in `cache.js`, not 24 h — a YouTube format change self-heals within 1 h. And `setCached`/`flush` never reject: the old design chained writes on a promise that, after ONE failure (e.g. quota), stayed rejected forever and made every new channel come back without a badge.

## Debug

- Global `DEBUG` flag in `src/shared/constants.js:11`. When `true`, the `log()` function in `content.js` emits `console.log` prefixed with `[YTVV]`. In production it stays `false`.
- The inspection helpers (`window.__YTVV_STATS`, `__YTVV_RESCAN`, `__YTVV_TEST_PARSE`, `__YTVV_INSPECT`, the `_logMiss` function) are **commented out with `//`** in `content.js` and `scanner.js`. Uncomment them locally to diagnose; **don't commit them enabled** (they are reachable by the YouTube page and by other extensions, and become a fingerprinting surface).
- Clear the cache manually: in the service worker console (chrome://extensions → service worker), `chrome.storage.local.remove('ytvv_channel_cache')`, **then reload the extension** (or turn it off and on). The SW keeps a copy in memory (`cache.js`), so while it is alive `getCached` still answers from that copy and the next flush writes it back. A reload also fires `onInstalled` (`update`), which runs `clearCache()`.

## Permissions — keep them to the absolute minimum

`manifest.json` declares only:
- `permissions: ["storage"]`
- `host_permissions: ["https://www.youtube.com/*"]`

Any fetch outside `youtube.com` requires a new `host_permission` (and a new Chrome Web Store review). Before adding one, consider whether the data can be inferred without the request.

## Versioning

The extension version is in `manifest.json:version`. Public releases follow semver and are reflected in GitHub Releases + the Chrome Web Store (https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim). `docs/PUBLISH_CHECKLIST.md` contains the release walkthrough. The ZIP carries `src/`, `icons/`, `_locales/` and `manifest.json`. Store texts and assets live in `docs/STORE_LISTING*.md` and `docs/store/`. Docs, comments, commits and PRs are written in English; `README.pt-BR.md`, `docs/PRIVACY.pt-BR.md` and `docs/STORE_LISTING.pt-BR.md` are the Portuguese translations.
