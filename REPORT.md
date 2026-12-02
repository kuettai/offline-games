# Report: Offline Games PWA

## What was built

A static PWA that installs as **one** home-screen icon ("Offline Games") and
opens a menu with two games. Plain HTML/CSS/vanilla JS, no build step, no
external requests.

- `/index.html` menu with a card per game; footer shows "Ready to play offline" once the SW is active.
- `/manifest.webmanifest` (only manifest): `display: standalone`, `start_url` and `scope` `"./"`,
  icons 192/512 (`any`) and 192/512 (`maskable`). Game pages link to this root manifest; they have none of their own.
- `/sw.js` (only service worker): `CACHE_VERSION` constant, precaches all 20 app URLs on install,
  deletes old `offline-games-*` caches on activate, cache-first fetch (ignores query strings),
  runtime-caches other same-origin GETs, offline navigation fallback (`<dir>/index.html`, then the menu).
- `/js/app.js` registers the root SW from any page via `data-root`, so scope is always the app root.
- `/css/common.css` shared theme, light/dark by `prefers-color-scheme`, safe-area padding, reduced-motion.
- `/icons`: `icon.svg`, `icon-maskable.svg` (sources) and rendered PNGs 192/512 + maskable 192/512.
- **Sudoku** (`/games/sudoku/`): random full grid + cell removal that keeps a unique solution
  (bitmask backtracking solver, stops counting at 2). Easy 40 givens, medium 32, hard 24–27.
  Notes/pencil mode, mistake highlighting + counter, undo (multi-step), new game, difficulty select,
  row/column/box and same-digit highlighting, finished digits dimmed, win dialog,
  saved to `localStorage` (`og.sudoku.v1`). Touch (tap cell + number pad) and keyboard
  (arrows, 1–9, Backspace/Delete/0, N notes, U or Ctrl+Z undo).
- **2048** (`/games/2048/`): swipe (pointer events) + arrow keys/WASD, score + best score,
  undo once, new game, win (2048, keep going) and game-over dialogs, slide/pop/appear
  CSS animations, saved to `localStorage` (`og.2048.v1`, `og.2048.best`).
- `README.md`: run locally, deploy (GitHub Pages / any HTTPS host), bump `CACHE_VERSION` (semver `v<MAJOR>.<MINOR>.<BUG_FIX>`, see README and `CHANGELOG.md`), add a game.

## How it was verified

All serving was on `127.0.0.1` only. Nothing was deployed or published.

**Logic tests** — `node --test tests/logic.test.js`: **9/9 pass**.
- 90 generated puzzles (30 per difficulty, seeded): each has exactly 1 solution, the solver's
  solution equals the stored one, givens match the solution, solution grid is valid.
- Average givens easy > medium > hard; hard ≤ 30.
- Solver: empty grid has ≥2 solutions, conflicting grid has 0, known hard puzzle solves to the known answer.
- 2048: `[2,2,0,0]→[4,0,0,0]`, `[2,0,0,2]→[4,...]`, `[2,2,2,0]→[4,2]`, `[2,2,2,2]→[4,4]`,
  `[4,4,8,8]→[8,16]` (score 24), `[4,4,8]→[8,8]` (merge once per move), right/up/down,
  no-op move is not a move, `canMove` on a full locked board is false, `addRandom` places 2 or 4.

**Headless browser test** — `tests/e2e.js` with Playwright Chromium, phone viewport 390×844,
app served from a subfolder (`/offline-apps/`) like GitHub Pages: **35/35 checks pass**.
- SW registers, scope = app root, one cache `offline-games-v1`, all 20 precache entries cached,
  every precache entry exists on disk, every file the pages requested is precached.
- Manifest: standalone, `start_url`/`scope` `./`, 512 and maskable icons.
- No requests to any host other than the local server.
- Sudoku: 40 givens on easy; wrong digit highlighted and counted; undo removes it; notes add pencil marks;
  game restored after reload; hard has 24 givens; solving all cells via UI shows the win dialog; board fits 390 px.
- 2048: starts with 2 tiles; arrow keys and mouse-drag swipes move tiles; undo once then disabled;
  undo restores the previous board; board restored after reload; best ≥ score.
- **Offline**: the HTTP server was killed and the context set offline, then `./`, `./index.html`,
  `./games/sudoku/`, `./games/sudoku/index.html?x=1`, `./games/2048/` all loaded from cache;
  an unknown URL fell back to the menu.
- Dark mode applied (body `rgb(21, 23, 27)`); no page errors.
- Screenshots (light/dark, menu and both games) were reviewed by eye.

## Total size

- Shipped app (20 precache URLs, 17 unique files; `./` and `./games/x/` are the same files as their `index.html`):
  **90,627 bytes (~89 KB)**. Icons PNGs are 46 KB of that.
- HTML/CSS/JS/SVG gzipped: ~13.5 KB.
- Whole folder without `.git` (incl. tests, tools, docs): ~148 KB.

## Known gaps

- Difficulty is by number of givens, not by solving technique; a "hard" puzzle may sometimes feel medium.
  Hard stops at 24–27 givens depending on the grid.
- Swipe was tested with a mouse drag (pointer events), not on a real touch device; install prompt
  and home-screen icon were not tested on a real phone (iOS/Android).
- An update reaches users only after `CACHE_VERSION` is bumped (semver: `v1.1.1` fix, `v1.2.0` feature, `v2.0.0` breaking); there is no "update available" prompt.
- No timer, hints or statistics in Sudoku; 2048 undo is a single step by design.
- The e2e test needs Playwright from outside the repo (`NODE_PATH`); it is not a dependency of the app.
