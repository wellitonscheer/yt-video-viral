# YT Video Viral

English | [Português](README.pt-BR.md)

> Don't miss the small-channel YouTube videos that took off. This browser extension puts a 🔥 on thumbnails when a video has **more views than its channel has subscribers**, and the number says how many times more (88K views on a 989-subscriber channel showed 🔥 89x).

[**Get it on the Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim)

![Demo: 🔥 89x on a YouTube search result (88K views on a 989-subscriber channel), then 🔥 badges showing up in the recommendations next to a video](docs/demo.gif)

[Demo video (28 s) on YouTube](https://youtu.be/qM3x2G6szOE)

## What it does

As you browse YouTube (home, search, recommendations, channels, playlists), a 🔥 badge appears on thumbnails where `views ÷ subscribers ≥ 1`. What that's good for:

- **Picking what to watch:** YouTube's video cards show views but not the channel's subscribers, so a small channel's hit looks like any other result. Channels of any size can get a 🔥, and the biggest numbers often come from small channels.
- **Seeing what worked on a channel:** on its Videos tab, the 🔥 marks the uploads with more views than the channel has subscribers.
- **Researching a niche:** if you make videos, search your topic and see which videos took off for their channel's size, right in the results.

The number compares views with subscribers, so it says nothing about a video's quality.

The color tells you how far the video went:

- 🟡 **Yellow:** `1× to 2×`, more views than subscribers
- 🟠 **Orange:** `2× to 5×`, well beyond the channel's subscribers
- 🔴 **Red:** `5× or more`, an outlier for its channel

The number is the rounded multiple: `🔥 3.2x`, or `🔥 3,2x` when YouTube is in Portuguese.

## Install

### Option 1: Chrome Web Store (recommended)

[**YT Video Viral on the Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim). It installs and updates by itself.

### Option 2: Sideload a GitHub release

1. Download the `.zip` from the latest [release](../../releases).
2. Unzip it to any folder.
3. Open `chrome://extensions/` in Chrome, Brave or Edge.
4. Turn on **Developer mode** (top right).
5. Click **Load unpacked** and pick the unzipped folder.

### Option 3: Sideload from a clone

```bash
git clone https://github.com/wellitonscheer/yt-video-viral.git
```

Then go to `chrome://extensions/`, turn on **Developer mode**, click **Load unpacked** and pick the `yt-video-viral/` folder.

## How it works

The extension watches YouTube's page with a `MutationObserver` and reads each video card's link, channel link and view count. A service worker fetches the channel's public page to get its subscriber count, and caches it locally for 24 hours. When `views ÷ subscribers` crosses the threshold, the badge is drawn on the thumbnail.

## Where it works

- ✅ YouTube home (`/`)
- ✅ Search results (`/results`)
- ✅ Recommendations on the watch page (`/watch`), including below a playlist or mix
- ✅ Channel pages (Home, Videos and Live tabs, and search inside a channel)
- ✅ Playlists (`/playlist`), including Watch Later and Liked videos
- ✅ Subscriptions, History, "You" and Gaming
- ❌ Shorts
- ❌ The playlist/mix panel on `/watch` (YouTube doesn't show view counts there) and the video that's playing
- ❌ Live streams and premieres (no view count), and Mix/playlist cards

## Privacy

- **Nothing is collected.** There's no server behind the extension, and it has no analytics or tracking.
- Its only network requests go to `https://www.youtube.com/`: YouTube's oEmbed endpoint and the channel's public page. They leave from your browser, the same as when you browse.
- The subscriber count of each channel is cached in your browser's `chrome.storage.local`. Entries expire after 24 hours (1 hour when a channel hides its count) and are deleted when you uninstall.

Full policy: [`docs/PRIVACY.md`](docs/PRIVACY.md).

## Known limitations

- Parsing relies on YouTube's current HTML in **English or Portuguese**; other languages aren't recognized yet. A YouTube redesign can break the subscriber extraction until an update ships.
- Channels that hide their subscriber count get no badge.
- The first visit to a channel needs one fetch of its page, which takes a few seconds. After that the cache answers.
- After you install or update the extension, press **F5** on YouTube tabs that were already open. Until they reload, they show no badges.

## Contributing

Issues and PRs are welcome. If you use **Claude Code** or another AI assistant to contribute, read [`CLAUDE.md`](CLAUDE.md) first. It covers the architecture, the known pitfalls (MV3 service worker, duplicated parsers, English + Portuguese support) and how to run the extension locally.

To report a bug or ask for a feature, open an [issue](../../issues).

## License

[MIT](LICENSE) © Welliton Scheer
