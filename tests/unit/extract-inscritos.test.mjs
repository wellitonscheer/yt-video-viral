// Proves: extractInscritosFromHtml reads the subscriber count of the channel that OWNS the page, from the
// page header only, in both header variants YouTube serves (text and icon) and in pt-BR and English.
// Every fixture also has, BEFORE the header (same order as the real page), a real featured-channel card and
// synthetic decoys (a video titled "100K Subscribers", a stray accessibilityLabel, an avatar label). v0.2.1
// read the featured card whenever the icon header came back (@kiwiidal 62.1K -> 3.8K): these must never win.

import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { loadChannelFetcher } from './load.mjs';

const FIX = join(dirname(fileURLToPath(import.meta.url)), '..', 'fixtures');
const read = (f) => readFileSync(join(FIX, f), 'utf8');

// Minimal ytInitialData with the header shape YouTube uses, for the edge cases below.
const headerData = (parts) => ({
  header: { pageHeaderRenderer: { content: { pageHeaderViewModel: { metadata: {
    contentMetadataViewModel: { metadataRows: [{ metadataParts: parts }] },
  } } } } },
});
const page = (data) => `<html><script>var ytInitialData = ${JSON.stringify(data)};</script></html>`;

export default function (t) {
  const { extractInscritosFromHtml, extractSubsFromInitialData, parseCountStr } = loadChannelFetcher();
  const num = (html) => parseCountStr(extractInscritosFromHtml(html));
  // pt-BR uses NBSP (U+00A0) between number and unit; normalize to compare text (the regex's `\s` matches NBSP).
  const norm = (s) => (s == null ? s : s.replace(/\s+/g, ' '));

  // Text header (@MrBeast): the visible text is the count
  t.eq(norm(extractInscritosFromHtml(read('channel-text-pt.html'))), '529 mi de inscritos', 'text header pt -> string');
  t.eq(num(read('channel-text-pt.html')), 529000000, 'text header pt -> 529M (not the featured 30,8 mi)');
  t.eq(norm(extractInscritosFromHtml(read('channel-text-en.html'))), '529M subscribers', 'text header en -> string');
  t.eq(num(read('channel-text-en.html')), 529000000, 'text header en -> 529M (not the featured 30.8M)');

  // Icon header (@kiwiidal): visible text "62,1 mil513" has no word, the count is in the accessibility label
  t.eq(norm(extractInscritosFromHtml(read('channel-icons-pt.html'))), '62,1 mil inscritos', 'icon header pt -> a11y label');
  t.eq(num(read('channel-icons-pt.html')), 62100, 'icon header pt -> 62.1K (not the featured 3,8 mil)');
  t.eq(norm(extractInscritosFromHtml(read('channel-icons-en.html'))), '62.1 thousand subscribers', 'icon header en -> a11y label');
  t.eq(num(read('channel-icons-en.html')), 62100, 'icon header en -> 62.1K (not the featured 3.8K)');

  // Header without a subscriber part (Topic/hub pages, hidden count) -> null, even with counts elsewhere
  const noSubs = { contents: { x: { gridChannelRenderer: { subscriberCountText: { simpleText: '3,8 mil inscritos' } } } },
    ...headerData([{ text: { content: '668 vídeos' } }]) };
  t.eq(extractInscritosFromHtml(page(noSubs)), null, 'header without subscribers -> null (featured card ignored)');

  // Singular
  t.eq(num(page(headerData([{ text: { content: '1 inscrito' } }]))), 1, 'pt singular "1 inscrito" -> 1');
  t.eq(num(page(headerData([{ text: { content: '1 subscriber' } }]))), 1, 'en singular "1 subscriber" -> 1');

  // The count must START the string: "kiwiidal @kiwiidal 62 mil inscritos" style captions never match
  t.eq(extractSubsFromInitialData(headerData([{ text: { content: '@OutroCanal • 247 inscritos' } }])), null,
    'caption "@canal • 247 inscritos" -> null');

  // v0.2.1-style snippet with no ytInitialData (a featured card's label) -> null
  const v021Snippet = '<template>subscriberCountText":{"accessibility":{"accessibilityData":{"label":"29.8 million subscribers"}},"simpleText":"29.8M subscribers"}</template>';
  t.eq(extractInscritosFromHtml(v021Snippet), null, 'no ytInitialData (featured card label only) -> null');

  // Broken input -> null, never a throw
  t.eq(extractInscritosFromHtml('<script>var ytInitialData = {"header": ;</script>'), null, 'broken JSON -> null');
  t.eq(extractInscritosFromHtml(''), null, 'empty string -> null');
  t.eq(extractInscritosFromHtml(null), null, 'null -> null');
  t.eq(extractSubsFromInitialData(null), null, 'extractSubsFromInitialData(null) -> null');
  t.eq(extractSubsFromInitialData({ header: { c4TabbedHeaderRenderer: {} } }), null, 'unknown header renderer -> null');
}
