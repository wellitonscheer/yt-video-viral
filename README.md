# YT Video Viral

English | [Português](README.pt-BR.md)

See which small channels have a popular video, and follow them while they're still small.

For example, one channel had 765 subscribers and a video with 188K views. Next to the thumbnail, YouTube shows the 188K but not the 765, so the video looks like any other. With YT Video Viral, a free browser extension, the thumbnail also shows 246x, because the video has 246 times more views than the channel has subscribers.

[**Get it on the Chrome Web Store**](https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim)

![Demo: the YouTube home page scrolls by, then goes back to one video, and 246x shows up on its thumbnail (188K views on a 765-subscriber channel)](docs/demo.gif)

[Demo video (28 s) on YouTube](https://youtu.be/SYdtLswPCwk)

[Project site](https://wellitonscheer.github.io/yt-video-viral/), with a demo where you turn the extension on and off

## What it does

As you browse YouTube, a number appears on the thumbnails of videos that have more views than their channel has subscribers. It shows up on big channels too, and it doesn't tell you if the video is good.

If you make videos, you can also open a channel's Videos tab, or search for your topic, and see which videos got more views than the channel has subscribers.

The number is yellow from 1x, orange from 2x and red from 5x. It's rounded, and it follows YouTube's language: `3.2x` in English, `3,2x` in Portuguese.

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

The extension watches YouTube's page with a `MutationObserver` and reads each video card's link, channel link and view count. A service worker fetches the channel's public page to get its subscriber count, and caches it locally for 24 hours. When a video has at least as many views as the channel has subscribers, the number is drawn on the thumbnail.

## Where it works

It works on:

- the home page and search results
- the recommendations next to a video, including below a playlist or mix
- channel pages (Home, Videos and Live tabs, and search inside a channel)
- playlists, including Watch Later and Liked videos
- Subscriptions, History, "You" and Gaming

It doesn't work on:

- Shorts
- live streams and premieres, which have no view count
- the playlist panel next to a video, where YouTube doesn't show views
- the video that's playing, and Mix or playlist cards

## Privacy

The extension collects nothing. It only connects to youtube.com, to find a video's channel and read the channel's public subscriber count. It keeps the answers in your browser, where they expire after 24 hours and are deleted when you uninstall.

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
