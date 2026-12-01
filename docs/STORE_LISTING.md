# Chrome Web Store listing

> **Internal use.** Source material for the Chrome Web Store Developer Dashboard form. English is the listing's default language; the Portuguese texts are in [`STORE_LISTING.pt-BR.md`](STORE_LISTING.pt-BR.md).
>
> Store: https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim

---

## How the store builds the page

| Store field | Where it comes from | Limit |
|---|---|---|
| **Name** (title) | `_locales/<lang>/messages.json` → `extName` (the manifest uses `__MSG_extName__`) | 75 characters |
| **Summary** (line under the name) | `_locales/<lang>/messages.json` → `extDescription` | 132 characters |
| **Detailed description** | Dashboard → Store listing, one per language (text below) | 16,000 characters |
| **Screenshots, tile, marquee, video** | Dashboard → Store listing (global, the same for every language) | see "Assets" |

- **Name and summary only change with a new package.** The title typed in the dashboard doesn't show in the store: it uses the manifest's `name`.
- **Listing languages.** Each folder in `_locales/` becomes a language in the dashboard dropdown. `default_locale` is `en`, so English is what people see unless their Chrome is in Portuguese.

Current texts (`en`):

- **Name:** `YT Video Viral: Find Hidden Gems on YouTube` (43/75)
- **Summary:** `Spot hidden gems on YouTube: a 🔥 badge shows when a video has more views than its channel has subscribers.` (106/132)

**Other fields:**
- **Category:** Tools (Productivity)
- **Languages:** English (default) + Portuguese (Brazil)

---

## Detailed description (English)

Plain text; the store doesn't render Markdown. Copy the whole block.

```
Find the videos that broke out of their channel's audience.

YT Video Viral adds a small 🔥 badge to YouTube thumbnails when a video has more views than its channel has subscribers. The number shows by how much: 🔥 15x means 15 times more views than the channel has subscribers.

WHY IT'S USEFUL

• Hidden gems from small channels. A video with 30K views doesn't look like much, until you notice the channel has only 2K subscribers. That's 🔥 15x: people who don't even follow the channel watched it and shared it. The algorithm rarely puts these videos in front of you.
• What worked on a channel. On a channel's Videos tab, the 🔥 marks the videos that reached far beyond the usual audience.
• Ideas for creators. Spot the topics, titles and thumbnails that took off in your niche, right in the search results. No spreadsheets, no extra tabs.

HOW TO READ THE BADGE

• 🟡 1x–2x: more views than subscribers
• 🟠 2x–5x: clearly beyond the channel's audience
• 🔴 5x or more: went viral
• No badge: fewer views than subscribers

WHERE IT WORKS

Home, search, related videos, channel pages, playlists (including Watch Later and Liked videos), Subscriptions, History and Gaming. It doesn't show on Shorts, live streams or the playlist panel next to the player, because YouTube doesn't show view counts there.

PRIVATE BY DESIGN

• No account, no API key, nothing to set up.
• Collects nothing: no analytics, no tracking, no servers of our own.
• It only talks to youtube.com, from your browser, to read each channel's public subscriber count.
• Subscriber counts are cached on your device for 24 hours.
Privacy policy: https://wellitonscheer.github.io/yt-video-viral/PRIVACY

GOOD TO KNOW

• Works with YouTube in English or Portuguese.
• Channels that hide their subscriber count don't get a badge.
• Music channels ("Topic", VEVO) have few subscribers for the views they get, so their numbers run high.
• After the extension updates, reload YouTube tabs that were already open.

FREE AND OPEN SOURCE (MIT)
https://github.com/wellitonscheer/yt-video-viral
Bugs and ideas: https://github.com/wellitonscheer/yt-video-viral/issues
```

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
| Screenshot 3 | 1280×800 | `screenshot-3.png` | "Small channels worth a look": 4 thumbnails from different niches, all under 3,200 subscribers |
| Screenshot 4 | 1280×800 | `screenshot-4.png` | "Views ÷ subscribers = 🔥": the 3 colors with real examples (1.6x / 3.7x / 89x) and "no badge" |
| Screenshot 5 | 1280×800 | `screenshot-5.png` | "Free and open source": no account, no API key, collects nothing, MIT |
| Small promo tile | 440×280 | `promo-small-440x280.png` | icon + name + badges 1.7x / 3.2x / 22x |
| Marquee | 1400×560 | `marquee-1400x560.png` | icon + name + "Find hidden gems on YouTube" + badges |
| Promo video | YouTube | — | https://youtu.be/qM3x2G6szOE (28 s, with music and sound effects; `docs/demo.gif` is cut from it, without sound) |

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
- **"Featured" badge:** it can be requested through the dashboard's One Stop Support ("nominate for a Featured badge"). Requirements: English support, being public, no violations, and working without sign-in or payment. Requested on 2026-12-01 via Contact Us → "Other" → Email.
