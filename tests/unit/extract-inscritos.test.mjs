// Proves: extractInscritosFromHtml extracts the channel's count from REAL YouTube HTML,
// in pt-BR ("inscritos") AND English ("subscribers"), across the first 4 strategies of the cascade,
// and does NOT capture mentions of related channels (no digit after the quote).

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadChannelFetcher } from './load.mjs';

const FIX = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');
const read = (f) => readFileSync(join(FIX, f), 'utf8');

export default function (t) {
  const { extractInscritosFromHtml, parseCountStr } = loadChannelFetcher();
  const num = (html) => parseCountStr(extractInscritosFromHtml(html));
  // pt-BR uses NBSP (U+00A0) between number and unit; normalize to compare text (the `\s` regex already matches NBSP).
  const norm = (s) => (s == null ? s : s.replace(/\s+/g, ' '));

  // Strategy 1 — pageHeaderRenderer "content" (the reliable one, from the owning channel), both languages
  t.eq(norm(extractInscritosFromHtml(read('channel-ptbr.html'))), '498 mi de inscritos', 'pt content -> string');
  t.eq(num(read('channel-ptbr.html')), 498000000, 'pt content -> 498M');
  t.eq(norm(extractInscritosFromHtml(read('channel-en.html'))), '498M subscribers', 'en content -> string');
  t.eq(num(read('channel-en.html')), 498000000, 'en content -> 498M');

  // Strategy 2 — accessibility label in English long-form ("29.8 million subscribers")
  t.eq(num(read('channel-en-label.html')), 29800000, 'en long-form label -> 29.8M');

  // Strategy 3 — legacy simpleText
  t.eq(num(read('channel-legacy-simpletext.html')), 1200000, 'legacy simpleText -> 1.2M');

  // Strategy 4 — legacy runs (pt-BR)
  t.eq(num(read('channel-legacy-runs.html')), 523000, 'legacy runs -> 523k');

  // Decoy: related card "@Canal • 247 inscritos" must NOT match (content/label require a leading digit)
  const decoy = '<template>...,{"text":{"content":"@OutroCanal • 247 inscritos"}},...</template>';
  t.eq(extractInscritosFromHtml(decoy), null, 'decoy @canal • 247 inscritos -> null');

  // No subscriber count -> null
  t.eq(extractInscritosFromHtml(''), null, 'empty string -> null');
  t.eq(extractInscritosFromHtml('<html><body>sem contagem aqui</body></html>'), null, 'no subs -> null');
}
