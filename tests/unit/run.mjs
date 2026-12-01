// Zero-config runner for the unit tests. Run:  node tests/unit/run.mjs
// Exits with a non-zero code if any assertion fails (useful for CI / the manual gate).

import { createSuite } from './assert.mjs';
import parsers from './parsers.test.mjs';
import extractInscritos from './extract-inscritos.test.mjs';
import channelKey from './channel-key.test.mjs';
import cache from './cache.test.mjs';

const suites = [
  ['parsers (parseCount / parseCountStr)', parsers],
  ['extractInscritosFromHtml (real fixtures)', extractInscritos],
  ['extractChannelKey', channelKey],
  ['cache (memory + TTL + pruning flush)', cache],
];

let totalPass = 0;
let totalFail = 0;

for (const [name, fn] of suites) {
  const { t, cases } = createSuite();
  try {
    await fn(t);
  } catch (err) {
    cases.push({ ok: false, label: `suite threw: ${err && err.message}`, detail: String(err && err.stack || err) });
  }
  const pass = cases.filter((c) => c.ok).length;
  const fail = cases.length - pass;
  totalPass += pass;
  totalFail += fail;

  console.log(`\n## ${name} — ${pass}/${cases.length} ok${fail ? ` (${fail} FAILED)` : ''}`);
  for (const c of cases) {
    if (c.ok) console.log(`   ✓ ${c.label}`);
    else console.log(`   ✗ ${c.label} — ${c.detail}`);
  }
}

console.log(`\n=== TOTAL: ${totalPass} ok, ${totalFail} fail ===`);
process.exit(totalFail > 0 ? 1 : 0);
