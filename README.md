# Offline Games

A small, ad-free game collection that installs as **one** home-screen app and
works fully offline. Plain HTML, CSS and JavaScript: no frameworks, no build
step, no external requests.

Games: **Sudoku** (easy / medium / hard, notes, undo, mistake highlighting)
and **2048** (swipe or arrow keys, best score, undo once).

```
index.html              menu (one card per game)
manifest.webmanifest    the ONE web app manifest
sw.js                   the ONE service worker (precache + cache-first)
css/common.css          shared styles, light/dark
js/app.js               registers the service worker, shows the update banner
icons/                  icon.svg (source) + 192/512 PNGs + maskable PNGs
games/sudoku/           index.html, sudoku.css, sudoku.js (logic), sudoku-ui.js
games/2048/             index.html, 2048.css, game2048.js (logic), 2048-ui.js
tests/                  node logic tests + headless browser test (not shipped)
tools/make-icons.js     renders icon PNGs from the SVGs (not shipped)
```

## Run locally

```sh
cd offline-apps
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765/>. Service workers need `localhost`/`127.0.0.1`
or HTTPS, so do not open the files with `file://`.

## Deploy

The app uses only relative paths, so it works at a domain root or in a
subfolder (for example `https://<user>.github.io/<repo>/`).

**GitHub Pages:** push these files to a repository (root of the branch, or a
`docs/` folder), then Settings → Pages → choose the branch and folder. Open the
Pages URL once while online; after that it works offline and can be installed
("Add to Home Screen" / "Install app").

**Any static host** (Netlify, Cloudflare Pages, S3 + CloudFront, nginx): upload
the folder as-is. It must be served over **HTTPS**. Serve `.webmanifest` as
`application/manifest+json` if the host lets you set types.

You can leave out `tests/`, `tools/`, `README.md` and `REPORT.md` when uploading.

## Ship an update (bump CACHE_VERSION)

The service worker serves files from its cache first. After you change any
file, open `sw.js` and bump the version:

```js
const CACHE_VERSION = 'v4';   // was 'v3'
```

How the update reaches users:

1. On the next online visit (or when the installed app comes back to the
   front), the browser sees the changed `sw.js` and installs the new worker.
   It downloads every `PRECACHE` file into a new `offline-games-<version>`
   cache. The old worker keeps serving the old files, so a game in progress
   never switches version under the player.
2. The new worker **waits**. Every page (menu and games) shows a small banner
   at the bottom: **New version ready - Reload** (the × hides it for now).
3. Tapping **Reload** tells the waiting worker to take over (`SKIP_WAITING`).
   It activates, deletes all older `offline-games-*` caches, and the page
   reloads once. Games are saved in `localStorage`, so they carry on.
4. If the user never taps, the new version starts the next time the app is
   fully closed and opened again.

`tests/e2e-update.js` proves this end to end, offline included.

## Add a new game

1. Create `games/<name>/index.html`. Copy the head and header from
   `games/2048/index.html`: link `../../manifest.webmanifest`,
   `../../css/common.css`, the back link `href="../../"`, and at the end
   `<script src="../../js/app.js" data-root="../../"></script>`.
   Do **not** add a manifest or service worker to the game.
2. Put its CSS/JS in the same folder. No CDN links or external fonts.
3. Add a card to the list in `/index.html`.
4. Add every new file to `PRECACHE` in `sw.js` (include both
   `./games/<name>/` and `./games/<name>/index.html`) and bump `CACHE_VERSION`.
5. Use a `localStorage` key starting with `og.<name>.` for saved state.
6. Run the tests below; the browser test fails if any loaded file is missing
   from `PRECACHE`.

## Tests

```sh
node --test tests/logic.test.js     # Sudoku uniqueness, 2048 merge rules
# Headless browser test (needs the Playwright package and its Chromium):
NODE_PATH=/path/to/node_modules node tests/e2e.js /tmp/e2e-shots
# Update path: serves a copy, bumps CACHE_VERSION, taps the banner:
NODE_PATH=/path/to/node_modules node tests/e2e-update.js /tmp/update-shots
```

The browser test serves the parent folder on 127.0.0.1 so the app runs from a
subfolder, checks SW registration and caching, plays both games, stops the
server, goes offline and reloads every page.

Icons: edit `icons/icon.svg` / `icons/icon-maskable.svg`, then
`NODE_PATH=/path/to/node_modules node tools/make-icons.js`.
