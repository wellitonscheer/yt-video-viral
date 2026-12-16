# Publishing checklist — YT Video Viral

Walkthrough of the manual steps to publish the first version (v0.1.0) on GitHub and the Chrome Web Store. Each item is a concrete action with the exact command or URL.

> **Status (2026-11-30):** v0.1.0 was approved and is public at https://chromewebstore.google.com/detail/kcjjkbkmbcddldnmgcgeahdjbkcgleim (Parts 1–8 done). For later versions, use the **"Subsequent releases"** section at the end of this file.

---

## Part 1 — Initialize the Git repository

```bash
cd /home/caie/projects/yt-video-viral
git init
git add -A
git status   # review what goes in — must exclude logs/* except .gitkeep
git commit -m "feat: initial public release v0.1.0"
```

Check that `.git/` was created and the commit exists:

```bash
git log --oneline
```

---

## Part 2 — Create the public GitHub repository

Prerequisite: the `gh` CLI is authenticated (`gh auth status`).

```bash
cd /home/caie/projects/yt-video-viral
gh repo create yt-video-viral \
  --public \
  --source=. \
  --remote=origin \
  --push \
  --description "Destaca vídeos do YouTube com mais visualizações do que inscritos do canal"
```

After the push, open the repository in the browser:

```bash
gh repo view --web
```

Replace the `SEU-USUARIO` placeholders in the following files:

- [x] `README.md` — `git clone` URL
- [x] `docs/PRIVACY.md` — GitHub Issues URL
- [x] `docs/STORE_LISTING.pt-BR.md` — GitHub URL and PRIVACY.md URL

```bash
git add README.md docs/
git commit -m "docs: replace SEU-USUARIO placeholders"
git push
```

---

## Part 3 — Take screenshots

> Superseded: the current store screenshots live in `docs/store/` and are described in `docs/STORE_LISTING.md` ("Assets"). The steps below are kept for history.

1. Load the extension in dev mode (`chrome://extensions/` → "Load unpacked").
2. Open `https://www.youtube.com/` while logged in.
3. Wait for it to load and take 1–3 screenshots at **1280×800** (the aspect ratio the Web Store expects) with a tool such as `gnome-screenshot -a` on Linux or `flameshot gui`.
4. Save them as `docs/screenshot-home.png`, `docs/screenshot-busca.png`, `docs/screenshot-watch.png`.
5. Update `README.md` to point to the real screenshot:

   ```markdown
   ![Badges in action on the YouTube home page](docs/screenshot-home.png)
   ```

6. Commit + push:

   ```bash
   git add docs/screenshot-*.png README.md
   git commit -m "docs: add real screenshots"
   git push
   ```

---

## Part 4 — Publicly accessible privacy policy

The Chrome Web Store requires a public URL. **In use: Option B** (`https://wellitonscheer.github.io/yt-video-viral/PRIVACY`). Option A was rejected by the store on 2026-11-27 ("Privacy policy link is not reachable": the `/blob/` URL returned 503 to anonymous requests).

### Option A — use the GitHub blob directly (simplest)

The final URL will be:

```
https://github.com/wellitonscheer/yt-video-viral/blob/main/docs/PRIVACY.md
```

It works and is stable; **the repo just needs to be public**.

### Option B — GitHub Pages (more professional)

```bash
# In GitHub Settings → Pages → Source: Deploy from branch → main / docs / Save
```

Final URL:

```
https://wellitonscheer.github.io/yt-video-viral/PRIVACY
```

---

## Part 5 — Chrome Web Store developer account

1. Go to https://chrome.google.com/webstore/devconsole/.
2. Accept the developer terms.
3. Pay the one-time fee of **USD 5.00** (an international card is required).
4. Set the contact email for reviews.

---

## Part 6 — Build the submission ZIP

```bash
cd /home/caie/projects/yt-video-viral
zip -r yt-video-viral-v0.1.0.zip src icons manifest.json
```

Check the contents:

```bash
unzip -l yt-video-viral-v0.1.0.zip
```

**The ZIP must contain exactly:** `src/`, `icons/`, `_locales/` (from v0.2.0 on), `manifest.json`. Nothing else. Do not include `docs/`, `CLAUDE.md`, `README.md`, `LICENSE`, `.gitignore`, `.git/`, `logs/`.

---

## Part 7 — Submit to the Chrome Web Store

1. In the Developer Dashboard, click **"New item"** and upload `yt-video-viral-v0.1.0.zip`.
2. Fill in the form using the ready-made text in `docs/STORE_LISTING.pt-BR.md`:
   - Name, short description, detailed description
   - Category: Productivity
   - Language: Portuguese (Brazil)
   - Upload the screenshots from `docs/screenshot-*.png`
   - Privacy policy: the URL from Part 4
   - Permission justifications (storage + host)
   - Single purpose description
3. **Visibility**: Public.
4. **Distribution**: All regions (or a specific selection).
5. Click **"Submit for review"**.

Average review time: 1 to 7 business days. A new account's first submission may take longer.

---

## Part 8 — After Chrome Web Store approval ✅ (done on 2026-11-30)

1. Note the **Item ID** (in the URL `chrome.google.com/webstore/detail/<NAME>/<ITEM_ID>`).
2. Update `README.md`, replacing `[Chrome Web Store — link em breve](#)` with the real URL.
3. Create the GitHub Release `v0.1.0`:

   ```bash
   cd /home/caie/projects/yt-video-viral
   git tag v0.1.0
   git push --tags
   gh release create v0.1.0 \
     --title "v0.1.0 — primeira release pública" \
     --notes "Primeira release pública. Disponível também na Chrome Web Store: <URL>." \
     yt-video-viral-v0.1.0.zip
   ```

4. Commit the updated README:

   ```bash
   git add README.md
   git commit -m "docs: link to Chrome Web Store"
   git push
   ```

---

## Subsequent releases (v0.2.0+, after this first one)

1. Apply the changes.
2. Bump `manifest.json:version` (the Web Store rejects a version lower than or equal to the published one).
3. Commit + tag:

   ```bash
   git commit -am "feat: ..."
   git tag v0.2.0
   git push && git push --tags
   ```

4. Build a new ZIP with tracked files only:

   ```bash
   git ls-files src icons _locales manifest.json | zip -q -X yt-video-viral-v0.2.0.zip -@
   unzip -l yt-video-viral-v0.2.0.zip   # check _locales/en and _locales/pt_BR
   ```

5. Upload the ZIP in the Web Store Dashboard (existing item → "Package" → upload new).
6. If the listing changed, update it in the dashboard (Store listing), **in both languages** (English and Portuguese):
   - the description: EN in `docs/STORE_LISTING.md`, pt-BR in `docs/STORE_LISTING.pt-BR.md`;
   - screenshots, tile and marquee: in `docs/store/`.

   Name and summary come from `_locales/*/messages.json` and only change with the package.

   If the opening or the tone changed, bring the GitHub texts in line too: `README.md`, `README.pt-BR.md`, `docs/index.html` and `docs/pt-BR.html` (the Pages site) and the repository's About (`gh repo edit --description`).
7. Submit for review.
8. Create the GitHub Release with `gh release create v0.2.0 ... yt-video-viral-v0.2.0.zip`.
9. Once published, check the public page (name, summary, version). There is no Featured badge to request anymore: the program was discontinued in 2026 and the rating is now the store's quality signal.
