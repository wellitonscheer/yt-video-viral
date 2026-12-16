# Chrome Web Store listing

> **Internal use.** Source material for the Chrome Web Store Developer Dashboard form. English is the listing's default language; the Portuguese texts are in [`STORE_LISTING.pt-BR.md`](STORE_LISTING.pt-BR.md).
>
> Store: https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim

---

## How the store builds the page

| Store field | Where it comes from | Limit |
|---|---|---|
| **Name** (title) | `_locales/<lang>/messages.json` → `extName` (the manifest uses `__MSG_extName__`) | 75 characters |
| **Summary** | `_locales/<lang>/messages.json` → `extDescription` | 132 characters |
| **Detailed description** | Dashboard → Store listing, one per language (text below) | 16,000 characters |
| **Screenshots, tile, marquee, video** | Dashboard → Store listing (global, the same for every language) | see "Assets" |

- **Where the summary shows up:** under the name on search, category and "You might also like" cards (cut to one line in windows narrower than 1080 px, so the first ~50 characters carry it); as the first line of the item page's Overview, right above the detailed description; as the page's `meta description` and `og:description` (link previews); and in `chrome://extensions`.
- **Name and summary only change with a new package.** The title typed in the dashboard doesn't show in the store: it uses the manifest's `name`.
- **Listing languages.** Each folder in `_locales/` becomes a language in the dashboard dropdown. `default_locale` is `en`, so English is what people see unless their Chrome is in Portuguese.

Current texts (`en`):

- **Name:** `YT Video Viral: Spot YouTube Outliers (Views vs. Subscribers)` (61/75)
- **Summary:** `Don't miss the small-channel videos that took off. A badge on YouTube thumbnails shows when views beat subscribers, and by how much.` (132/132)

Name and summary since v0.2.5 (2026-12-14). The reasons are in "Lead with what the reader gets", below. **Keep the word "YouTube" in the English name and summary:** store search seems to weigh it (see v0.2.3). History:
- v0.2.4: never published; its review was cancelled on 2026-12-14 and v0.2.5 went in its place. It had the current name, and the summary said "A 🔥 on YouTube thumbnails shows when views exceed subscribers…". v0.2.5 dropped the emoji ("beat" instead of "exceed" only because of the 132-character limit).
- v0.2.3: "Spot Outlier Videos (Views vs. Subscribers)", and "A 🔥 on the thumbnail shows when…" in the summary. Neither text had the word "YouTube". On 2026-12-14 the item ranked 13th in store search for "outlier videos" but 44th of 49 for "youtube outlier", where it was the only result without "YouTube" in its name or summary. "Spot YouTube Outlier Videos" was tested too and scored the lowest trust (it repeats "Video" and reads like keywords).
- v0.2.1 to v0.2.2: "Spot Outlier Videos on YouTube", with a summary that only described the mechanism ("A 🔥 badge on YouTube thumbnails shows when…"). In blind reading tests that name scored the lowest clarity ("Outlier" alone reads as statistics jargon), and the summary scored the lowest interest.
- v0.1.0 to v0.2.0: "Find Hidden Gems on YouTube". Dropped because the badge marks videos YouTube is already showing; it doesn't find hidden ones.

**Other fields:**
- **Category:** Tools (Productivity)
- **Languages:** English (default) + Portuguese (Brazil)
- **Additional metrics:** Google Analytics 4 is on for the store page since 2026-12-16 (Store listing → Additional metrics). It counts visits and installs per `utm_campaign` on that page only; the extension itself has no analytics.

---

## Detailed description (English)

Plain text; the store doesn't render Markdown. Copy the whole block.

```
See which small channels have a popular video, and follow them while they're still small.

For example, one channel had 289 subscribers and a piano tutorial with 51K views. Next to the thumbnail, YouTube shows the 51K but not the 289, so the video looks like any other and it's easy to scroll past. With the extension, the thumbnail also shows 176x, because the video has 176 times more views than the channel has subscribers.

If you make videos, you can also open a channel's Videos tab, or search for your topic, and see which videos got more views than the channel has subscribers.

The number shows up on big channels too. It's yellow from 1x, orange from 2x and red from 5x. It doesn't tell you if the video is good, and music channels and long compilations often get high numbers.

It's free and you don't need an account. It works on the home page, search, recommendations, channel and playlist pages, Subscriptions, History and Gaming, but not on Shorts or live streams.

If you don't see any numbers on the thumbnails:
- Reload the YouTube tabs that were already open when you installed or updated the extension.
- Check YouTube's language. The extension works in English and Portuguese.
- Some videos don't get one: the ones with fewer views than subscribers, and the ones from channels that hide their subscriber count.

Chrome asks for access to youtube.com because the extension reads the views on the page and each channel's public subscriber count. It doesn't connect to any other site, collects nothing, and keeps the counts on your device for 24 hours.
Privacy policy: https://wellitonscheer.github.io/yt-video-viral/PRIVACY

The code is open source (MIT): https://github.com/wellitonscheer/yt-video-viral
Bugs and ideas: https://github.com/wellitonscheer/yt-video-viral/issues
```

---

## Positioning (2026-12-01)

The badge appears on videos YouTube is already showing (home, search, recommendations). So the copy says what it does: among the videos you're seeing, it shows which ones got far more views than their channel has subscribers, and by how much.

- **Words the market uses:** "outlier", "outperform", the "Nx" multiple (vidIQ, 1of10, ViewStats, TubeBuddy). Most of them compare with the channel's average views; ours compares with **subscribers**, so always name the baseline.
- **Verbs:** spot, see, flag, notice. Not find, discover or surface, which suggest search.
- **Don't write:** "hidden gems", anything about what "the algorithm" shows (unprovable, and YouTube says it does recommend small channels), "shared" (a guess), "went viral" for 5x (500 views on a 100-subscriber channel isn't viral), "predict"/"before they trend".
- Chrome Web Store policy: "Descriptions of your product must directly state the functionality" ([troubleshooting](https://developer.chrome.com/docs/webstore/troubleshooting)), with no misleading claims or superlatives.

### Lead with what the reader gets (2026-12-08)

The 2026-12-01 rewrite fixed honesty but left every opening line describing the mechanism ("A 🔥 badge on YouTube thumbnails shows when…"). Google calls the summary "the main description of your item users see from the homepage, category pages and in search results" ([best listing](https://developer.chrome.com/docs/webstore/best-listing)), and 16 of the 17 YouTube extensions with 100K+ users open it with what the user gets.

Rules, from blind reading tests of ~40 candidate lines (simulated readers, 2 to 5 per line; they catch misreadings, they don't predict installs):

- **The first words say what the reader gets.** The mechanism comes second, in the same summary. The old mechanism-only line scored the lowest interest in every round.
- **"Don't miss" works.** "Don't miss the small-channel videos that took off" scored the highest interest of all lines tested, and no reader took it as a search tool.
- **No quality words: "good", "great", "amazing", "worth a look".** Every reader then expected the extension to judge quality, and trust dropped. "Find amazing videos from small channels" scored the lowest trust of all (readers took it as a search tool and as hype).
- **"Took off" describes reach without promising quality.** Use it instead of quality words.
- **"Small-channel" makes readers think only small channels get a 🔥.** About half of the badges land on channels with 100K+ subscribers, so the description says it: "The number shows up on big channels too."
- **Examples are dated.** Channels grow: the 989-subscriber channel behind 🔥 89x showed 1.06K on 2026-12-08, so write "had" and "showed".
- **New public copy goes through a blind reading test before it ships.**

### Say why, in plain words (2026-12-14)

Rules for the description, since v0.2.5:

- **Open with why someone would want it,** in one direct sentence: what they see and what it's good for ("…and follow them while they're still small"). Saying only what the extension does leaves the reader asking "why would I want to know that?".
- **Then one real example,** with both numbers (51K views, 289 subscribers). It was the opening that test readers most wanted to keep reading.
- **Ordinary words.** No brochure tone, and no staged conversation ("You know the feeling of…").
- **Plain layout:** short paragraphs and one short list. No emoji, no ALL-CAPS headings, no slogans such as "Private by design". Google's [listing guide](https://developer.chrome.com/docs/webstore/best-listing) asks for an overview paragraph and a short list, without "symbols that commonly distract the user".
- **Say what to do when nothing shows up.** "It doesn't work" is the most common complaint in reviews of similar extensions, and YouTube tabs opened before the install show no badge until they reload.

---

## Single purpose description (required dashboard field)

The dashboard still holds the Portuguese text sent with v0.1.0 (see [`STORE_LISTING.pt-BR.md`](STORE_LISTING.pt-BR.md)). Use this English version the next time the field is edited:

```
Visually highlight, in YouTube's page, videos whose view count is higher than the subscriber count of their channel.
```

---

## Justification for each permission (required dashboard field)

Same note: the dashboard has the Portuguese texts; these are the English versions for the next edit.

### `storage`

```
Store a local cache of subscriber counts per channel, expiring after 24 hours. This keeps the extension from fetching the channel page again for every visible video card, which cuts traffic and makes the badge show up faster.
```

### `host_permissions` for `https://www.youtube.com/*`

```
Needed to fetch the channel's public page (and YouTube's oEmbed endpoint when the channel link isn't available in the watch-page sidebar). Without it there is no way to get the subscriber count to compare with the views shown. No other host is accessed.
```

### Why there is NO `remote code` justification

The extension doesn't run remotely downloaded code. All JavaScript is static in the package. Only data (the channel's HTML and the oEmbed JSON) is read from network requests.

---

## Privacy policy URL

```
https://wellitonscheer.github.io/yt-video-viral/PRIVACY
```

*Served by GitHub Pages (`main` / `docs`). Don't use the `github.com/.../blob/...` link: on 2026-11-27 it returned 503 to anonymous visitors and the store rejected it with "Privacy policy link is not reachable". The Portuguese version is at `/PRIVACY.pt-BR`.*

---

## Assets (in `docs/store/`)

The store shrinks screenshots to 640×400. That's why each one has a large caption and a zoomed-in crop of YouTube: the 🔥 must stay readable at that size.

| Asset | Size | File | Content |
|---|---|---|---|
| Icon | 128×128 | `icons/128.png` | comes from the package |
| Screenshot 1 | 1280×800 | `screenshot-1.png` | "989 subscribers. 88K views." + 🔥 89x: search *new motorcycle rider mistakes*, card highlighted |
| Screenshot 2 | 1280×800 | `screenshot-2.png` | "Next to the video you're watching": recommendations column, Carol of the Bells 🔥 176x (289 subscribers, 51K views) |
| Screenshot 3 | 1280×800 | `screenshot-3.png` | "Small channels that took off": 4 thumbnails from different niches, all under 3,200 subscribers (until 2026-12-11 the caption was "Small channels worth a look", which breaks the no-quality-words rule) |
| Screenshot 4 | 1280×800 | `screenshot-4.png` | "Views ÷ subscribers = 🔥": the 3 colors with real examples (1.6x / 3.7x / 89x) and "no badge" |
| Screenshot 5 | 1280×800 | `screenshot-5.png` | "Free and open source": no account, no API key, collects nothing, MIT |
| Small promo tile | 440×280 | `promo-small-440x280.png` | icon + name + badges 1.7x / 3.2x / 22x |
| Marquee | 1400×560 | `marquee-1400x560.png` | icon + name + "Spot outlier videos on YouTube" + badges |
| Promo video | YouTube | — | https://youtu.be/SYdtLswPCwk (28 s, with music and sound effects, since 2026-12-16; `docs/demo.gif` is its first 16 s, without sound) |

**How they were made (2026-12-01):**
- **Recording:** real YouTube in English, signed out, with the extension loaded. Chrome for Testing + CDP, `--lang=en-US`; DPR 2 for the screenshots and a 1920×1080 screencast for the video.
- **Examples:** topics taken from the author's YouTube home page, measured signed out. No account data appears.
- **Screenshot style:** YouTube blurred and darkened, with only the card sharp under a "spotlight". Type is Anton (the thumbnail typeface) and Roboto (YouTube's UI).
- **Video:** built in HyperFrames (HTML rendered frame by frame). On the `/watch` page only the recommendations column is shown, because the player was showing a third-party ad.
- **Sound:** music "Ramp It Up" (Mixkit, free license, no attribution required), cut so the beat drops after the title and the song's real ending lands on the logo. Effects only where something happens on screen: whooshes on cuts, a zoom on the punch-in, mouse-wheel clicks following the real scroll, pops when a 🔥 appears, one riser and hit on the logo (Mixkit and Kenney CC0). Mastered to −14 LUFS, true peak ≤ −1 dBTP.
- **Languages:** tiles, screenshots and video are global, so they stay in English for every language.

---

## Dashboard checklist when shipping a version

- [ ] Package: upload the ZIP (`src/`, `icons/`, `_locales/`, `manifest.json`)
- [ ] Store listing → **English**: description from this file
- [ ] Store listing → **Português (Brasil)**: description from `STORE_LISTING.pt-BR.md`
- [ ] Screenshots 1–5, 440×280 tile, 1400×560 marquee and video URL (if they changed)
- [ ] Privacy: justifications and single purpose (if they changed)
- [ ] Check the preview in both languages → **Submit for review**

---

## Notes

- When bumping the version, update `manifest.json:version` **before** building the ZIP. The store rejects a package whose version is lower than or equal to the published one.
- **"Featured" badge:** discontinued. Self-nominations closed on 2026-08-20 and the badge goes away by the end of 2026 ([announcement](https://developer.chrome.com/blog/cws-review-updates-2026#rating_and_extension_badging)); a nomination sent on 2026-12-01 was declined for that reason. The store's quality signal is now the rating, which weighs recent reviews more.
