# Tests — YT Video Viral

They prove the extension works in **pt-BR and English**, with no `package.json`, no bundler and no `npm install`
(consistent with the rules in `CLAUDE.md`). Three layers + a manual gate.

## Layers

| Layer | What it proves | How to run |
|---|---|---|
| **Unit (Node)** | Parsing of views/subscribers in pt-BR + en (incl. `29.8 million`), extraction of the owner's count from the page header (both header variants, with featured-channel cards and decoys before the header), channel href normalization, SW cache (memory, TTL, pruning/cap on flush, a write failure doesn't poison it) | `node tests/unit/run.mjs` |
| **Browser** | `extractCard` in the home/sidebar/search contexts + legacy renderers (/gaming grid, "Watch later" playlist) + nested + `aria-label` (count < 1000); `applyBadge`/`formatRatio`/`intensityClass`; `content.js` e2e pipeline with stubbed IPC: badge, recycled card, viewport first, hidden page, channel Videos tab shortcut | Playwright MCP → `tests/playwright/RUNBOOK.md` |
| **Live smoke** | The selectors still match current YouTube (hl=en and hl=pt-BR) | Playwright MCP (informational, allow-failure) |
| **Manual E2E** | Real SW↔content handshake + real channel `fetch`, extension installed | `chrome://extensions` (see RUNBOOK §4) |

## Why no `package.json`

`channel-fetcher.js` is an ES module (`export`). Without a `package.json {"type":"module"}`, Node parses `.js`
as CommonJS and the `import` breaks. Instead of adding that file (forbidden by CLAUDE.md), the
loaders in `tests/unit/load.mjs` read the source as **text**, strip the `export`s and evaluate it in a
`new Function`. The content scripts (global `var YTVV` pattern) are concatenated in manifest order and
evaluated the same way. Only pure functions run in Node; whatever touches the DOM runs in the browser.

## Layout

```
tests/
  fixtures/        # channel pages with ytInitialData: real trimmed header (text/icon, pt/en) + featured card + decoys
  unit/            # zero-config Node tests (load.mjs, assert.mjs, run.mjs, *.test.mjs)
  browser/         # HTML harnesses + chrome-stub.js + assert-browser.js (driven by the Playwright MCP)
  playwright/      # RUNBOOK.md (exact sequence) + inject-and-extract.js (live smoke probe)
```

## Updating fixtures

`channel-{text,icons}-{pt,en}.html` are small pages with `<script>var ytInitialData = {…};</script>`. The JSON keeps the
real page's key order: `contents` first, `header` last. Inside it:
- **real, trimmed from captures of 2026-12-04:** the header's `metadataRows` (@MrBeast with the text header,
  @kiwiidal with the icon header) and the first featured-channel card (`gridChannelRenderer`);
- **synthetic decoys** placed before the header: a video titled "100K Subscribers", a stray `accessibilityLabel`
  with a count, and an avatar label. The extractor must only ever return the header's count.

If YouTube changes the header, fetch the channel page the way the service worker does (no cookies,
`Accept-Language: pt-BR,pt;q=0.9,en;q=0.8`). Then `JSON.parse` the `ytInitialData` and copy
`header.pageHeaderRenderer.content.pageHeaderViewModel.metadata` into a new fixture with the same shape, and adjust
the expected values in `tests/unit/extract-inscritos.test.mjs`.
