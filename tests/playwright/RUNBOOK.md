# RUNBOOK — running the tests via the Playwright MCP

Verified sequence of Playwright MCP calls. The MCP **blocks `file://`**, so the browser harnesses
are served by a local static server (that is also the path you'd need to test `fetchSubscribers` as an
ES module in the browser).

## 0. Start the static server (once)

```
Bash (background): python3 -m http.server 8765 --directory /home/caie/projects/yt-video-viral
```

Everything below uses `http://localhost:8765/...`. Kill the server when you're done.

## 1. Unit (Node) — run it first, it's the fastest signal

```
Bash: node tests/unit/run.mjs
```
Expect `=== TOTAL: 114 ok, 0 fail ===` and exit code 0. Covers parseCount/parseCountStr (pt-BR + en,
incl. `29.8 million`), extractInscritosFromHtml (header-only, both header variants, decoys before the header), extractChannelKey and the SW cache.

## 2. Browser — extractCard, badge, e2e

For each harness: navigate, read `window.__YTVV_RESULTS__`, assert `failed === 0`.

⚠️ The Playwright profile is persistent and `http.server` sends no `Cache-Control`: the browser may serve
**stale** harnesses/scripts from cache (symptom: fewer cases than expected). Before running,
clear the cache via `browser_run_code_unsafe`: `const s = await page.context().newCDPSession(page);
await s.send('Network.clearBrowserCache'); await s.send('Network.setCacheDisabled', { cacheDisabled: true });`

### 2a. extractCard
```
browser_navigate  http://localhost:8765/tests/browser/harness-extract.html
browser_evaluate  () => window.__YTVV_RESULTS__          # expect passed:56, failed:0
```

### 2b. badge / formatRatio / intensityClass
```
browser_navigate  http://localhost:8765/tests/browser/harness-badge.html
browser_evaluate  () => window.__YTVV_RESULTS__          # expect passed:24, failed:0
```

### 2c. e2e (content.js + chrome stub) — asynchronous
```
browser_navigate       http://localhost:8765/tests/browser/harness-e2e.html
browser_wait_for       text: "🔥"                         # content.js replies via microtask + throttled scan
browser_evaluate       () => window.__YTVV_RESULTS__       # asynchronous (~2 s: recycling, scroll, channel tab); expect passed:16, failed:0
browser_take_screenshot  filename: ytvv-e2e-badge.png      # visual proof: 🔥 3,0x on the viral card (already recycled), nothing on the low card
```

### Console sanity check (any harness)
```
browser_console_messages  level: error
```
The only acceptable error: `404 favicon.ico` (the server has no favicon). Any other error = regression.

## 3. Live smoke (informational, allow-failure)

Checks that the SELECTORS still match current YouTube, in both languages. Read-only: injects the globals
and runs extractCard on the real cards; it does **not** load the extension or apply badges.

```
browser_navigate  https://www.youtube.com/results?search_query=mrbeast&hl=en
browser_evaluate  <contents of tests/playwright/inject-and-extract.js>   # returns a sample of extractCard
# repeat with &hl=pt-BR
```
Expected flakiness (must not block the suite): layout A/B tests (root tags change), cookie consent
screen, lazy-loaded cards (may require scrolling), login wall, rate limiting. If it comes back empty, run it
again or scroll the page before the evaluate.

## 4. Manual E2E (final gate — NOT automatable via MCP)

The MCP doesn't allow `--load-extension`, and the real SW↔content-script handshake + the real `fetch` of the
channel page only run with the extension installed. Manual step:
1. `chrome://extensions` → Developer mode → Load unpacked → repo root.
2. Open `https://www.youtube.com` (pt-BR) and `https://www.youtube.com/?hl=en` (English).
3. Confirm 🔥 badges over thumbnails of videos with more views than subscribers, in BOTH languages.
4. Clear the cache if needed: reload the extension on its card in `chrome://extensions` (this fires `onInstalled` with `update`, which clears memory and storage). Removing the storage key from the service worker console alone is not enough while the SW is alive: its in-memory copy is written back on the next flush.
