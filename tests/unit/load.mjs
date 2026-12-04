// ZERO-CONFIG loaders (no package.json, no npm install).
//
// The extension code uses two styles: content scripts with the global `var YTVV` pattern (classic
// script) and the service worker as ES modules. To test them in Node without a package.json
// {"type":"module"}, we read the file as TEXT, strip the `export`s and evaluate it via `new Function`
// in an isolated scope. The parsers/extractors are pure (string in, string/number out), so they run
// in Node; whatever touches the DOM (extractCard, applyBadge) is tested in the browser via Playwright.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

// channel-fetcher.js is an ES module: strip `export` and return the pure functions.
export function loadChannelFetcher() {
  let src = readFileSync(join(ROOT, 'src/background/channel-fetcher.js'), 'utf8');
  src = src
    .replace(/^export\s+(async\s+)?function/gm, '$1function') // export [async] function -> [async] function
    .replace(/^export\s*\{[^}]*\};?\s*$/gm, '');              // remove `export { ... };`
  const factory = new Function(src + '\nreturn { parseCountStr, extractInscritosFromHtml, extractSubsFromInitialData };');
  const mod = factory();
  if (typeof mod.parseCountStr !== 'function' || typeof mod.extractInscritosFromHtml !== 'function'
      || typeof mod.extractSubsFromInitialData !== 'function') {
    throw new Error('load.mjs: export strip failed — parseCountStr/extractInscritosFromHtml/extractSubsFromInitialData missing');
  }
  return mod; // { parseCountStr, extractInscritosFromHtml, extractSubsFromInitialData }
}

// Concatenates the content globals in manifest ORDER and returns the resulting YTVV object.
// (Only the pure helpers are called in the Node tests — the `var YTVV = ... || {}` idiom makes the
// concatenation safe, and no file touches document/window at module top level.)
export function loadContentGlobals() {
  const files = [
    'src/shared/constants.js',
    'src/shared/selectors.js',
    'src/content/parsers.js',
    'src/content/badge.js',
    'src/content/scanner.js',
  ];
  const src = files.map((f) => readFileSync(join(ROOT, f), 'utf8')).join('\n');
  const factory = new Function(src + '\nreturn YTVV;');
  const YTVV = factory();
  if (!YTVV || typeof YTVV.parseCount !== 'function' || typeof YTVV.extractChannelKey !== 'function') {
    throw new Error('load.mjs: content globals did not load (YTVV.parseCount/extractChannelKey missing)');
  }
  return YTVV;
}

// cache.js is an ES module and uses the `chrome` global + setTimeout: strip the `export`s and inject stubs
// as parameters (they shadow the globals). Each call returns a NEW module instance (empty memory),
// simulating a fresh service worker activation.
export function loadCache(chromeStub, setTimeoutStub) {
  let src = readFileSync(join(ROOT, 'src/background/cache.js'), 'utf8');
  src = src.replace(/^export\s+(async\s+)?function/gm, '$1function');
  const factory = new Function('chrome', 'setTimeout',
    src + '\nreturn { getCached, setCached, dedupe, clearCache, flush, MAX_ENTRIES, CACHE_TTL_MS, NULL_TTL_MS, STORAGE_KEY };');
  const mod = factory(chromeStub, setTimeoutStub || (() => 0));
  if (typeof mod.getCached !== 'function' || typeof mod.flush !== 'function') {
    throw new Error('load.mjs: export strip failed — getCached/flush missing in cache.js');
  }
  return mod;
}
