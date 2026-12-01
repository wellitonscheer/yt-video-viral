# Tests — YT Video Viral

They prove the extension works in **pt-BR and English**, with no `package.json`, no bundler and no `npm install`
(consistent with the rules in `CLAUDE.md`). Three layers + a manual gate.

## Layers

| Layer | What it proves | How to run |
|---|---|---|
| **Unit (Node)** | Parsing of views/subscribers in pt-BR + en (incl. `29.8 million`), extraction against real channel HTML, channel href normalization, SW cache (memory, TTL, pruning/cap on flush, a write failure doesn't poison it) | `node tests/unit/run.mjs` |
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
  fixtures/        # real trimmed channel HTML (pt-BR/en) + synthetic legacy forms
  unit/            # zero-config Node tests (load.mjs, assert.mjs, run.mjs, *.test.mjs)
  browser/         # HTML harnesses + chrome-stub.js + assert-browser.js (driven by the Playwright MCP)
  playwright/      # RUNBOOK.md (exact sequence) + inject-and-extract.js (live smoke probe)
```

## Updating fixtures

The `channel-ptbr.html` / `channel-en.html` / `channel-en-label.html` fixtures are real trimmed windows
of `youtube.com/@MrBeast?hl=...`. If YouTube changes the format, recapture a window (~500 B) around the
inscritos/subscribers string, keeping the quotes/braces the regexes need, and adjust the expected
value in the test. The `channel-legacy-*.html` ones are synthetic (YouTube no longer serves those forms).
