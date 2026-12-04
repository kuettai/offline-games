# Offline Games

A small, ad-free game collection that installs as **one** home-screen app and
works fully offline. Plain HTML, CSS and JavaScript: no frameworks, no build
step, no external requests.

**Play it:** <https://kuettai.github.io/offline-games/>. Open it once, then use
your browser's "Add to Home Screen" or "Install app" to keep it offline.

Games: **Sudoku** (Easy, Medium, Hard, Expert, Master, Extreme and Classic hard;
notes, undo, mistake highlighting, puzzle codes, daily puzzle, timer, pause, best times)
**2048** (swipe or arrow keys, best score, undo once), **Word** (find a
five-letter word in six tries; word codes, daily word, hard mode, share) and
**Snake** (swipe or keys, three speeds, walls or wrap, pause) and
**Chinese Chess** 象棋 (two players taking turns on one phone; full move rules, undo, rotate or face-to-face view) and
**Letter Sums** (crack the digits of a letter addition; four levels, hints, codes, daily, an optional no-solution twist) and
**Hidden Sums** (fill in a long division or multiplication) and three Latin-square puzzles,
**CalcuDoku** (cages with a target and + − × ÷), **Futoshiki** (< and > signs) and
**Skyscrapers** (edge clues count the towers you see), each 4 × 4 to 7 × 7 with notes, codes, daily, timer and pause, and
**Nonogram** (paint the hidden picture from row and column clues; 80 of our own pictures plus endless random patterns, 5 × 5 to 15 × 15), and three more word games:
**Middle Letter** (make words from seven letters, always using the centre one; ranks, hints),
**Codewords** (a crossword with no clues: each number is one letter; 9 × 9 to 13 × 13) and
**Word Hunt** (trace words on a 4 × 4 or 5 × 5 letter grid; 2 or 3 minutes, or relaxed).
Three more games for two players on one phone, next to Chinese Chess:
**Cup Cover** (tic-tac-toe with cups; a bigger cup covers a smaller one; 3 × 3 or 4 × 4),
**Five Moves** (a 5 × 5 board where five move cards say how pieces may move) and
**Sea Battle** (hide your ships, pass the phone, take turns firing) and
**Map Rivals** (a small turn-based strategy game: grow cities, explore a fogged map, take the other capital).
Two games for one player in the **Adventure** group:
**Pip Climb** (a dice roguelite: roll dice, put them on your gear, beat a foe a room, climb 3 floors; run codes, daily, a practice fight) and
**Tile Crawler** (a hex-board roguelite: one step a turn, beat foes by moving, see every blow coming, find the stairs down 8 floors; run codes, daily, a guided first floor).
A **Stats** page shows played, wins, streaks and bests for every game.
Ideas for later are in [BACKLOG.md](BACKLOG.md).
The menu footer has an **Auto / Light / Dark** theme switch for the whole app.

```
index.html              menu (one card per game)
manifest.webmanifest    the ONE web app manifest
sw.js                   the ONE service worker (precache + cache-first)
css/common.css          shared styles, light/dark (dark under html[data-theme="dark"])
css/latin.css           the play screen of CalcuDoku, Futoshiki and Skyscrapers
css/wordgames.css       the play screen of Middle Letter, Codewords and Word Hunt
js/theme.js             Auto / Light / Dark: sets data-theme on <html> before first paint (load it in <head>)
js/latin.js             shared Latin-square solver, random squares, codes and daily seeds
js/latin-ui.js          shared play screen for the three Latin-square games
js/app.js               registers the service worker, shows the update banner, wires each game's Exit
js/stats.js             shared stats for every game (Stats.record) + the list of registered games
js/words/               words-data.js (the shared dictionary), dict.js (lookups, seeded random, dates), kit.js (clock, Share, Enter #)
js/fx.js                shared effects (pop, glow, sweep, flip, bounce, pulse, burst, confetti, badge) + the Effects setting
stats/                  the Stats page: one section per game, Reset per game
icons/                  icon.svg (source) + 192/512 PNGs + maskable PNGs
games/sudoku/           index.html, sudoku.css, sudoku.js (logic), sudoku-ui.js
games/sudoku/lists/     pre-made puzzle lists for Hard, Expert, Master, Extreme (APPEND-ONLY)
games/2048/             index.html, 2048.css, game2048.js (logic), 2048-ui.js
games/word/             index.html, word.css, words.js (lists, APPEND-ONLY), word.js (logic), word-ui.js
games/snake/            index.html, snake.css, snake.js (logic), snake-ui.js (canvas, loop, input)
games/xiangqi/          index.html, xiangqi.css, xiangqi.js (rules), xiangqi-ui.js (board, view, save)
games/stacktac/         index.html, stacktac.css, stacktac.js (rules), stacktac-ui.js
games/fivemoves/        index.html, fivemoves.css, fivemoves.js (logic), fivemoves-ui.js
games/seabattle/        index.html, seabattle.css, seabattle.js (rules), seabattle-ui.js (setup, cover, battle)
games/kingdoms/         index.html, kingdoms.css, kingdoms.js (rules, map generator), art.js (Rough.js sketches), kingdoms-ui.js (canvas map, panels, cover)
games/dice/             index.html, dice.css, dice.js (rules, maps, foes, gear, rewards, score), art.js (Rough.js sketches), dice-ui.js
games/tile/             index.html, tile.css, tile.js (rules: board, floors, foes, skills, gifts, score, guide, bot), tile-ui.js (screens, SVG board)
js/run.js               shared run codes (letter + 5 digits, Daily yymmdd), seeded hash, share text, pasted results, the On this code table
games/letters/          index.html, letters.css, letters.js (solver, generator, codes, hints), letters-ui.js
games/hidden/           index.html, hidden.css, hidden.js (solver, generator, codes, hints), hidden-ui.js
games/calcudoku/        index.html, calcudoku.js (cages, generator), calcudoku-ui.js (board drawing)
games/futoshiki/        index.html, futoshiki.js (signs, generator), futoshiki-ui.js
games/skyscrapers/      index.html, skyscrapers.js (edge clues, generator), skyscrapers-ui.js
games/nonogram/         index.html, nonogram.css, nonogram.js (clues, line solver, difficulty, random, Hard), pictures.js (APPEND-ONLY), nonogram-ui.js
games/hive/             index.html, hive.css, hive.js (puzzles, checks, ranks, hints), common.js (the common band), hive-ui.js
games/codewords/        index.html, codewords.css, codewords.js (solver, numbers, codes), lists.js (APPEND-ONLY), clues.js, codewords-ui.js
games/wordhunt/         index.html, wordhunt.css, wordhunt.js (dice, solver, scores), wordhunt-ui.js
tests/                  node logic tests + headless browser test (not shipped)
tools/latin-pages.js    writes the three Latin-square index.html pages from one template (not shipped)
tools/latin-shots.js    screenshots of the three Latin-square games (not shipped)
tools/make-icons.js     renders icon PNGs from the SVGs (not shipped)
tools/sudoku-lists/     grader + list builder for the Sudoku lists (not shipped)
tools/word-lists/       builds games/word/words.js from the 12dicts lists (not shipped)
tools/words/            builds js/words/words-data.js from the 12dicts lists; block.txt; hive-common.js builds games/hive/common.js (not shipped)
tools/codewords/        builds games/codewords/lists.js and clues.js (WordNet + curated-clues.txt + names.js) (not shipped)
tools/tune-shots.js     screenshots of the v1.13.0 Nonogram, Middle Letter and Codewords changes (not shipped)
tools/dice-sim.js       Pip Climb balance: a greedy bot plays many codes (not shipped)
tools/word-shots.js     screenshots of the three word games (not shipped)
BACKLOG.md              ideas for later
LICENSES.md             where the word lists come from, and their licence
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

You can leave out `tests/`, `tools/`, `README.md`, `CHANGELOG.md` and `REPORT.md` when uploading. Keep `LICENSES.md` with the app.

## Ship an update (new version number)

The service worker serves files from its cache first. After you change any
file, open `sw.js` and give `CACHE_VERSION` a new version number. Versions use
semver, `v<MAJOR>.<MINOR>.<BUG_FIX>`:

| Change | Bump | Example from `v1.1.0` |
|--------|------|-----------------------|
| Small fix | BUG_FIX | `v1.1.1` |
| New feature or new look | MINOR (BUG_FIX back to 0) | `v1.2.0` |
| Breaking: old puzzle codes stop working, or saved games are lost | MAJOR (others back to 0) | `v2.0.0` |

```js
const CACHE_VERSION = 'v1.1.1';   // was 'v1.1.0': a small fix
```

**Releasing** (since v1.13.0): add a section for it in `CHANGELOG.md` (for
developers) **and** an entry at the top of `js/changelog.js`
(`{ version, date, items }`: 1-5 short lines for players, no file names, commit
ids or test counts). `tests/logic-changelog.test.js` fails when `CACHE_VERSION`
has no entry there, or when the list is not newest first. That list is the
**What's new** page (`whatsnew/`, opened by the version link in the menu
footer), and after an update the menu shows a small "What's new in vX" card
once (`js/whatsnew-card.js`; Close or See all stores the version in
`og.whatsnew.seen`; a first visit with no saved games shows no card).

The version is only used as text (the
cache name `offline-games-<version>` and the footer), never compared as a
number, so any new string works; the rule is for people. The old `v1`..`v7`
builds count as history: live `v5` is `v1.0.0`.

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

**Check by hand.** The menu footer shows the version that is really cached
(for example `Version v1.1.0`; the service worker answers a `GET_VERSION`
message). Tap **Check for updates** to look for a new version now. It shows
`Checking…`, then `New version found` (the banner appears; tap **Reload**),
`You have the latest version`, or `You're offline. Try again when online.`
The check calls `registration.update()`, which fetches `sw.js` past the HTTP
cache (the default `updateViaCache: 'imports'`), so a fresh deploy is seen
even though GitHub Pages lets browsers cache `sw.js` for up to 10 minutes.

`tests/e2e-update.js` proves this end to end, offline included.

## Add a new game

1. Create `games/<name>/index.html`. Copy the head and header from
   `games/2048/index.html`: link `../../manifest.webmanifest`,
   `../../css/common.css`, `<script src="../../js/theme.js"></script>` in the
   `<head>` before the stylesheets (so the theme is set before first paint; dark
   colours go under `:root[data-theme="dark"]`, never `prefers-color-scheme`),
   the Exit link, and at the end
   `<script src="../../js/app.js" data-root="../../"></script>`.
   Do **not** add a manifest or service worker to the game.
   **Exit** is the first thing in `<header class="bar">`, the same markup in every game:
   `<a class="btn back exit" href="../../" aria-label="Exit to menu" data-exit>` + the exit icon + ` Exit</a>`
   (copy it from `games/2048/index.html`). `js/app.js` wires every `a[data-exit]`, and adds one to a header
   that has none. Tapping it fires `og:exit` on `document`, then opens the menu. Save and pause there,
   the same way as when the page is hidden:
   ```js
   document.addEventListener('og:exit', function () { stopClock(); save(); });
   ```
   `tests/logic.test.js` fails if a game page has no Exit link; `tests/e2e-exit.js` checks it sits at the
   same spot in every game and returns to the menu with the game saved.
2. Put its CSS/JS in the same folder. No CDN links or external fonts.
3. Add one entry to `GAMES` in `js/menu.js`: `id` (the folder), `name`, a short
   `sub`title, its `group` (one of `GROUPS`), `daily: true` if it has a Daily
   button, `stats` if its Stats ids are not just `[id]`, an `open(get)` that
   says what Continue shows for its saved game, and its icon in `ICONS` (an
   inline 64 x 64 SVG). The menu draws the card, the Today chip and Continue from
   it; `tests/logic.test.js` fails if a game has no group or no entry.
4. Add every new file to `PRECACHE` in `sw.js` (include both
   `./games/<name>/` and `./games/<name>/index.html`) and bump `CACHE_VERSION` (MINOR: a new game is a new feature).
5. Use a `localStorage` key starting with `og.<name>.` for saved state.
6. **Stats (required).** Load `../../js/stats.js` in the game page and call
   `Stats.record('<name>', { result, score, timeMs, level, extra })` once per
   finished game. `result` is `'win'`, `'loss'` or `'end'` (no winner, like
   2048 or Snake). Then register the game at the bottom of `js/stats.js`:
   ```js
   register({
     id: '<name>', name: 'My game', href: 'games/<name>/',
     fields: ['played', 'winPct', 'streak', 'bestStreak'],  // which totals to show
     best: 'score',                                         // or 'time', or null
     levels: [{ id: 'easy', label: 'Easy' }],               // best per level
     sums: [{ key: 'apples', label: 'Apples eaten' }],      // totals of extra.apples
     dist: { key: 'guesses', max: 6, label: 'Guesses' }     // a chart of extra.guesses on wins
   });
   ```
   The Stats page shows it with no other change. `tests/logic.test.js` fails
   if a game in the menu is not registered or never calls `Stats.record`.
   One game can register more than one entry (Hidden Sums: `hidden-div` and
   `hidden-mul`); each entry's `href` points into the game's folder, and may
   carry a query such as `games/hidden/?mode=M`.
7. Run the tests below; the browser test fails if any loaded file is missing
   from `PRECACHE`.

## Continue rows and Exit

The menu shows one Continue row per game in progress, the one opened last
first. Each row has an × (`Hide Continue for <game>`). It hides that row only;
the saved game stays.

The hidden rows live in `localStorage['og.continue.hidden.v1']`:
`{ "<game id>": "<stamp>" }`. The stamp is a short hash of the raw saved
text that the game's `open()` read (its `og.<game>.*` keys), not counting the
`paused` flag, since opening a game pauses it. While the save is the same, the
row stays hidden. Play the game again and the save changes, so the row comes
back. Undo (4 s) removes the entry.

Exit (top left in every game) fires `og:exit`, the game saves and pauses, and
the menu opens. See step 1 of Add a new game.

## Stats

`js/stats.js` keeps every game's numbers in one key, `og.stats.v1`
(`{ v: 1, games: { <id>: { played, won, streak, bestStreak, lastDay, best, sums, dist } } }`).
Win % is won / played. The streak counts days in a row (local date) with a win,
or a finished game for games with no win; a loss ends it, and it shows 0 once a
whole day passes without one. Best score is the highest, best time the lowest
(wins only), per level. A game passes `daily: true` when it wins today's daily
puzzle; that stores `dailyDay`, and `Stats.dailyDone(id)` gives the menu's Today tick.

Older builds kept their own bests in `og.sudoku.best` and `og.2048.best`. Those
games still write them, and Stats merges them in on every read (best of both),
so no old best is lost. **Reset** on the Stats page asks first, then clears that
game's stats and its old best key.

## Effects

`js/fx.js` (about 10 KB, no libraries, no images or sounds) draws small celebrations:
a pop and a pencil glow, a sweep along a row, tile flips, a row hop, a pulse,
short flecks of ink and pencil (one shared canvas), paper confetti, and a small
badge or banner.

- **Effects** (menu footer, and the Sudoku settings row): on by default, saved in
  `og.fx.v1` as `{ on, haptic }`. Off means no effects at all: no nodes added, no animations.
- **Vibrate** (menu footer, only where the phone supports `navigator.vibrate`): off by
  default. A short buzz on a combo, a win, a check or a new best. Needs Effects on.
- **Reduced motion** (the phone's "reduce motion" setting): nothing moves and there are no
  flecks or confetti. Pops become a short fade, sweeps run all at once, badges only fade in.
- Effects never block a tap (`pointer-events: none`), run after the move is made and
  saved, and never change game rules or timing. The Sudoku timer and the Snake step
  are untouched. Word waits for its flips before the result opens, and Chinese chess
  shows its Checkmate banner before the dialog; both only when Effects is on.
- Everything cleans itself up: the canvas is removed when the last fleck fades, and
  each badge is removed after it fades.

| Game | Effect |
|---|---|
| Sudoku | correct digit: pop + glow. Combo: flecks + "Combo xN" badge by the timer. Full row/column/box: a sweep. Solved: confetti, then the dialog |
| 2048 | merged tile: glow (the pop was already there). First 512, 1024, 2048 tile in a game: "512!" banner + flecks (2048 also confetti). Passing the best you started with: Best flashes once |
| Word | tiles flip one by one; a win makes the row hop; the result shows the win streak with a flame |
| Snake | flecks where the apple was; Best flashes once when this game passes it |
| Chinese chess | capture: a small puff; the checked general pulses; checkmate: a banner |

### Sudoku combo rule

A **combo** is 3 or more correct entries within any 10 seconds, with no wrong entry
in between.

- "Correct" means the digit you put in matches the solution. Wrong entries keep the
  red strike-through and get no effect.
- The window slides: the combo number is how many correct entries you made in the
  last 10 seconds (an entry exactly 10 s old has dropped out). 3 shows "Combo x3",
  a 4th inside the window shows "Combo x4", and so on, each a little bigger. If you
  slow down, older entries drop out and the next quick entries start again.
- A wrong entry resets it to nothing.
- Notes, erases and undo do not count and do not reset it.
- **Each cell counts once** (v1.20.0): only the first time a cell gets its right digit.
  Putting the same right digit back after an erase or undo adds nothing and resets
  nothing (`Sudoku.countEntry`, saved as `counted` in `og.sudoku.v1`; an older save
  marks the right digits already on the board as counted).
- Wall-clock time (`Date.now()`), not the game timer. The combo is not saved.
- Code: `Sudoku.comboStep()` in `games/sudoku/sudoku.js`; tests in `tests/logic.test.js`.

### Sudoku Assist

**Assist** (Sudoku settings row, under the number pad): off by default, saved in
`og.sudoku.settings`. Two kinds of shading:

1. **Done (darker paper):** a whole row, column or 3x3 box is shaded once all 9 of its
   cells hold the right digit (givens plus your entries). A wrong digit keeps it
   unshaded. A part-filled row is not shaded.
2. **Where the digit cannot go (pale pencil wash with fine hatching):** the chosen
   digit is the selected cell's digit, or, on an empty cell, the last digit you
   tapped or typed (its pad key is underlined). Every row, column and box that
   already has that digit on the board is shaded. The clear cells left are where it
   can go.

Overlaps do not get darker: done wins over the wash, and the same-digit highlight and
the selected cell win over both. The wash is lighter than done and also hatched, so the
two differ by more than colour. With Assist on, the status line shows an **Assist** tag,
so a friend comparing times can see it, and the finished game is recorded in Stats with
`extra: { assist: true }` (counted as `sums.assist`, shown as "Solved with Assist"). Code: `Sudoku.assistShade()`.

v1.20.0: with Assist on, a **right digit is locked** (a small padlock): it cannot be changed
or erased, and tapping a number on it says "Assist: this digit is right, so it stays."
A wrong digit works as in normal play. A game that had Assist on at any time keeps its
**own best time**, as level `<level>-assist` (`Sudoku.bestKey`) in `og.sudoku.best` and Stats;
the Stats page shows Normal and Assist columns. Bests from before v1.20.0 stay Normal
(no old record says whether Assist was used).

### Sudoku: no overwrite (v1.20.0)

A digit never replaces another one you wrote. Tapping or typing a number on a cell
that holds your digit does nothing and shows "Erase first: tap Erase, or press and hold
the square." for 2.5 s. The words are the same for a right or a wrong digit, so it never
tells. **Press and hold** a cell (550 ms, under 12 px of movement) to clear it, like Erase.
Notes and Undo work as before. Code: `Sudoku.blockEntry()`.

## Sudoku pause

The **Pause** button next to the timer (or the **P** key) stops the clock and
covers the board with a **Paused** panel: puzzle code, level, time and
mistakes, and a big **Resume** button (**P** or **Esc** also resume). The
number pad is hidden, and digits, erase, notes and undo do nothing while paused.

The pause is saved with the game (`paused` in `og.sudoku.v1`), so a reload or
reopening the app stays paused at the same time. Opening the app with an
unsolved game always starts paused, so the clock waits for the player.
Leaving the page (tab switch, screen off) still only stops the clock: coming
back resumes it unless the player had pressed Pause.

While a game is in progress, the menu's Sudoku card shows
`Continue: <code> <mm:ss>`.

## Sudoku levels and puzzle codes

| Level | Code | How the puzzle is made |
|---|---|---|
| Easy | `E-48213` | live, from the seed (40 givens) |
| Medium | `M-48213` | live, from the seed (32 givens) |
| Hard | `K-0212` | list `games/sudoku/lists/hard.js`, index 212 |
| Expert | `X-0212` | list `expert.js` |
| Master | `S-0212` | list `master.js` |
| Extreme | `Z-0212` | list `extreme.js` |
| Classic hard | `H-48213` | live, from the seed (24 givens): the old Hard, kept so old links work |

List levels are graded by the hardest solving technique a person needs
(see `tools/sudoku-lists/grader.js`). Each list has 300 puzzles, each checked
for one solution and its grade. The daily for a list level is
`D-YYYYMMDD-X`: puzzle `day % 300` of the list, with digits, rows and columns
shuffled by the date, so it is the same for everyone that day.

**The lists are append-only. Never reorder, remove or edit an entry**: a code
is an index, so that would change every shared code and the daily. To add
puzzles, run `node tools/sudoku-lists/build.js 400` (the new size). It keeps
every entry and appends new ones (it continues the seed walk saved in
`tools/sudoku-lists/seeds.json`). Then bump `CACHE_VERSION` (MINOR). A code past the
end of an older app's list shows "not in this version, update the app".

Do not change `generate()`, `DIFFICULTIES`, `shuffle`, `mulberry32` or
`solve()` in `sudoku.js`: the E, M and H codes would build other puzzles.
`tests/fixtures/main-codes.json` pins them.
Breaking old codes on purpose is a MAJOR bump (for example `v2.0.0`).

## Word

Five letters, six tries. After each guess every letter shows two cues, so it
works without colour: **green square** = right letter, right place; **yellow
circle** = in the word, other place; **flat grey** = not in the word. A letter
typed twice only gets as many hints as the word has. The keys repeat the hint
(with a small square or dot mark). Type on the screen keys or a keyboard
(letters, Enter, Backspace). **Hard** (before the first guess): every hint so
far must be used. Each key press is saved, so leaving the app never loses a game.

Codes are `W-<n>`: answer number `n` in `games/word/words.js`. A link
`./games/word/?p=W-123` opens that word, offline too. So does **Enter word #**
(type `W-123` or just `123`); a code past the end of the list says to update
the app. The **daily** word comes
from the local date: day `d` since 2026-01-01 is answer `d % 1972` (1972 = the
v1.2.0 list size, fixed in `word.js` as `DAILY_N`), so it is the same for
everyone and never changes when words are added. **Share** gives the emoji grid
and the code, never the letters (`Word W-123 4/6`, `*` for hard mode).
Stats: played, win %, streak and a guesses chart. Starting another word mid-game counts as a loss.

Word lists: 1,972 answers (common words from 3 ESL dictionaries that at least
3 of 12 dictionaries list) and 2,984 more accepted guesses, all from the
public-domain **12dicts** lists by Alan Beale (see `LICENSES.md`). A few
answers are left out on purpose (`tools/word-lists/deny.txt`). `words.js` is
25 KB, 13.7 KB gzipped.

**The answer list is append-only**, like the Sudoku lists: never reorder,
remove or edit an answer, or every `W-` code changes. To add answers, download
the three source files (URLs in `tools/word-lists/build.js`) and run
`node tools/word-lists/build.js <folder>`: it keeps every answer in place and
appends new ones. Removing an answer is a MAJOR bump.

## Snake

A 17 x 17 board on a canvas. Steer with a swipe (it turns as soon as the
finger has moved 18 px), the arrow keys or WASD; two quick turns are queued.
**Speed**: Slow (150 ms a step), Normal (100 ms), Fast (65 ms). **Speeds up**:
each apple makes it 3% faster, down to half the step time. **Edges**: walls end
the game, or wrap around. Settings are saved (`og.snake.settings`); changing
one starts a new game.

The loop is `requestAnimationFrame` with a fixed step: time adds up and the
snake moves once per step time, so the speed is the same at 60 or 120 Hz.
**Pause**: the button, **P** or **Esc**; it also pauses by itself when the page
is hidden or loses focus. A paused game is saved (`og.snake.v1`) and comes back
paused. Stats: played, best score per speed, apples eaten in total.

## Chinese Chess

Xiangqi for two players on the same device, taking turns. No computer
opponent and no network. A 9 x 10 board with the river and both palaces;
round paper pieces with the traditional characters (Red 帥仕相俥傌炮兵 in the
red ink, Black 將士象車馬砲卒 in black ink). Tap a piece, then a marked point:
a dot is an empty point, a dashed ring is a capture. The last move has
corner marks on both points. A general in check gets a red ring and the turn
line says **Check**.

Rules (`xiangqi.js`, no DOM, tested in `tests/logic.test.js`): general and
advisors stay in the palace; the elephant moves two diagonally, cannot cross
the river and is blocked by a piece on its "eye"; the horse is blocked by a
piece on its "leg"; the chariot slides; the cannon slides and captures only by
jumping exactly one piece; the soldier goes forward, and also sideways once
across the river; the two generals may not face each other on an open file;
no move may leave your own general in check. The game ends on **checkmate**,
or **stalemate**, which is a loss for the side that cannot move (Asian
rules). It is a **draw** when the same position, with the same side to move,
comes up for the third time, or when one player offers a draw and the other
accepts. **Not implemented:** the full Asian rules on perpetual check and
perpetual chase (who must vary a repeating sequence); three repetitions are
simply a draw.

**View:** fixed (Red at the bottom), **Rotate each turn** (the board turns
round so the player to move sees it from their side), or **Face-to-face**
(phone flat between two players: the board stays put and Black's pieces, tray
and turn line are drawn upside down for the player opposite). Only one of
the two is on at a time; both are off by default (`og.xiangqi.settings`).

**Undo** takes back one move each tap, as far as the start. **Offer draw**
and **Resign** ask the other player / the player to move to confirm. **New**
asks first while a game is in progress. **Pause** (button, **P**, **Esc** to
resume) covers the board. The game is saved after every move as its move list
(`og.xiangqi.v1`) and replayed on open; a game in progress always opens
paused. Stats: games played, Red wins, Black wins, draws and the longest
game. A move is one player's move (one piece moved). A game left with **New**
is not counted.

Characters use system fonts only: Kaiti / Songti / PingFang on iOS and macOS,
Noto CJK on Android, JhengHei / YaHei on Windows. All 14 piece characters
are in those fonts; a desktop with no CJK font shows boxes.

## Two-player games: one look

Chinese Chess, Cup Cover, Five Moves, Sea Battle and Map Rivals are played by two
people on one phone. The v1.11.0 games and Map Rivals share one player look:
**Player 1** is pencil blue with a **circle**, **Player 2** is the spot red
with a **triangle** (never colour alone). A full-width **turn band** under the
masthead says "Player 1’s turn" in the mover's colour, with their marker.
Each saves its game after every move, opens a game in progress paused, and
pauses on P / Esc and when the page is hidden.

## Cup Cover

Tic-tac-toe with cups. Each player has two small, two medium and two large
cups. On your turn, put a cup from your tray on an empty square or on a
smaller cup (yours or theirs), or move one of your top cups. Covered cups show
again when the top cup leaves. Three in a row wins. If lifting a cup shows the
other player's row, they win, unless the same cup lands on that row. The same
position three times is a draw. **4 × 4** variant: three of each size, four in
a row. Rotate each turn or Face-to-face view, undo, resign
(`og.stacktac.v1`, `og.stacktac.settings`). Stats: games, Player 1 wins,
Player 2 wins, draws, longest game.

## Five Moves

A 5 × 5 board. Each player has a leader and four pawns, and holds two of
five move cards from our own deck of 16. Play a card to move a piece the way
the card shows, then swap that card for the spare. Win by taking the other
leader or by moving your leader onto their home square. With no legal move you
pass and still swap a card. Deal codes `U-nnnnn` (Enter # or a link), undo,
offer draw, resign, Rotate each turn or Face-to-face (`og.fivemoves.v1`,
`og.fivemoves.settings`). Stats: games, Player 1 wins, Player 2 wins, draws,
longest game.

## Sea Battle

Hidden ships for two players passing one phone. Classic 10 × 10 fleet
(5, 4, 3, 3, 2) or Small 8 × 8 (4, 3, 3, 2). Options: ships may touch, hit =
shoot again (both off by default). Each player places ships (tap or drag,
Rotate, Random, Clear, Ready). Between turns a full-screen cover hides both
boards: hold the button (or tap twice) to show yours. Tap a square on the
other sea, then tap again or press Fire. No undo (hidden information). The
game is saved after every change (`og.seabattle.v1`) and always reopens on a
cover. Stats: games, Player 1 wins, Player 2 wins, best accuracy per fleet.

New game opens a screen with two big cards, **Classic** and **Special weapons**
(Special for a first game, then the last choice), and the rules with one line
each: fleet, Ships may touch, **Turn rule** (one of Normal, Salvo, Hit = shoot
again, Pity; they never mix) and, for Special, **Weapon draw** (Same for both,
or Each player own).

Special weapons: each ship carries one of two weapons, drawn at random from
the game's seed and shown on the setup screen. Carrier: Air strike (3 in a
line) or Scout plane (a row or column: yes/no, is a ship square not hit yet
there). Battleship: Cross bomb (a + of 5) or Big gun (2 × 2). Cruiser: Twin
shot (two single shots) or X bomb (centre + 4 diagonals). Submarine: Radar
(2 uses, a 3 × 3 count) or Sonar (2 uses, a column count). Destroyer: Torpedo
(along a row, stops at the first ship square not hit yet) or Depth charge
(3 random new squares of a 3 × 3). Radar, Sonar and Scout only tell. A weapon
is lost when its ship sinks; the Small fleet has no Carrier.

Turn rules: Salvo = shots a turn equal to your ships afloat, fired together.
Hit = shoot again = a hit gives another go. Pity = when your ship is sunk, your
next turn has 2 shots (never more), with a banner in your colour. Save format
v3; v2 saves resume with their v1.11.0 weapons (Salvo + hit-again read as
Salvo), v1 saves as Classic. Stats add Special, Salvo, Hit = shoot again and
Pity games and uses of each weapon; best accuracy counts Classic-mode games only.

v1.15.0 adds **Defenses** (Special weapons, on by default: sea mines 0-3 and AA
turrets 0-2 per player, hidden on empty water after the ships; a mine stops the
first Underwater attack that reaches it, a turret the first Air attack on its 2
rows; a shot destroys either) and **attack types** (Air, Underwater, Gun, Scan).
New games draw from weapon pool v2, which adds Bomber, Torpedo bomber and the
rare Atomic bomb (Carrier), Dive bomb (Battleship) and Sub strike (Submarine).
Save format v4; v3 saves keep pool v1 with Defenses off.

v1.20.0: in a new game each Sub strike shot walks **at most 4 squares**, the start square
included (`cfg.subWalk = 4`, `SeaBattle.SUB_WALK`). A game saved before v1.20.0 has no
`subWalk`, so its shots still run to the edge until it ends. Hits on a first use on a fresh
10 × 10 sea: 1.18 (was 1.52).

## Map Rivals

A small turn-based strategy game for two players passing one phone (v1.16.0).
Our own rules, names and drawings. Each player starts with a capital and a
Spear on a seeded map; take the other capital (or all their cities) to win,
or have the higher score after the turn limit (20, 30 by default, 50, or none).

- **Map**: Small 11 × 11 (default) or Medium 14 × 14 squares of field, forest,
  mountain, shallow water and ocean, with berries, deer, fish and stone, 6-12
  neutral villages. Codes `Y11-<seed>` / `Y14-<seed>` (Y: the free code letter;
  `mulberry32(seed)`). The map is a canvas inside the play area: drag to pan,
  pinch, the wheel or + / − to zoom (down to the whole map), double tap to
  centre, a mini-map bottom left (tap to jump; it moves to the top while the
  selected square is under it). About 10 squares across at the default zoom
  (32 px at 320). The still map is painted into one layer and copied while
  panning.
- **Fair maps**: the capitals sit on point-symmetric spots (the same distance
  to the middle and the edges, 6+ apart), on a field with land all round, each
  with the same starter kit (2 berries, 1 deer). A map is kept only when there
  is a land path between the capitals, resources within 2 squares match per
  kind within 1, land within 3 squares within 4, the nearest village within 1,
  villages per side within 1, and each capital reaches 2+ villages on foot;
  otherwise the same random stream builds the next try (`unfair()` in
  `kingdoms.js`; tested for 200 seeds per size).
- **Fog**: you see 2 squares round your units and cities (3 from a mountain).
  Squares seen before stay as last seen (cities, resources), dimmed and hatched;
  units are only shown when in view.
- **Pass and play**: End turn puts up the cover ("Pass the phone to Player 2",
  hold or tap twice). The map, panels and canvas are removed from the page
  under it. It also comes up on Pause (P), Exit and when the page is hidden;
  a reload opens on it.
- **Units** (cost / health / attack / defence / move / range): Spear 2/10/2/2/1/1,
  Bow 3/10/2/1/1/2 (Archery), Horse 3/10/2/1/2/1 (Riding), Shield 3/15/1/3/1/1
  (Shieldcraft). On water any unit is a **Raft** (attack 1, defence 1, move 2,
  range 2) and keeps its health. One move and one attack a turn: move then
  attack, or attack only; an attack ends the unit's turn. Forest, mountains and
  going on or off the water stop a move, and so does stepping next to an enemy.
  New units wait a turn; a unit that does nothing heals 2 (4 in its own city).
- **Combat** (deterministic, previewed before you attack): strength =
  stat × (1 + health ÷ full) ÷ 2; defence × 1.5 in a forest, on a mountain or in
  its own city, × 2.5 behind a wall. Hit = round(8 × A ÷ (A + D)), at least 1.
  If the defender lives and the attacker is in its range: back =
  round(4 × D′ ÷ (A + D′)) with its new health. The attacker stays where it is.
- **Techs** (9 in 3 branches; cost = tier × (cities + 2) + 2 coins):
  Woods: Trapping (deer) → Archery, Riding. Hills: Climbing (mountains) →
  Mining (stone), Shieldcraft. Water: Fishing (fish) → Sailing (shallow water as
  Rafts) → Navigation (ocean).
- **Cities**: coins at the start of your turn = each city's level + 1 (+1 for
  the capital, +1 per coin reward). Gather on your own land (the 8 squares round
  a city): berries 2 coins (no tech), deer 2, fish 2, stone 5 (+2 population).
  A city grows a level at level + 1 population and its player picks one reward:
  +1 coin a turn, a free Spear, or a city wall (once). A city keeps level + 1
  units; train on an empty city square.
- **Capture**: a land unit that starts its turn on a village or an enemy city
  presses Capture (its whole turn). A village becomes a level 1 city.
- **Score**: 20 a city, 5 a population, 10 a tech, 3 a unit (shown in the header).
- **Undo**: only your last move, and only when it showed nothing new.
- **Save**: `og.kingdoms.v1` after every change; settings `og.kingdoms.settings`.
  Stats `kingdoms`: games, Player 1 / 2 wins, draws, turns (average on the end
  screen), wins by capital, biggest empire (cities) per size.

## Pip Climb

A dice roguelite for one player (v1.17.0; battles, levels and artifacts v1.19.0). Our own rules, names and drawings.

- **Run**: 3 floors. Each floor is a map of 9 rooms on fixed paths
  (start, 2, 3, 2, boss), so every path is 5 rooms and a run is 15 rooms.
  Rooms: fight (the start room is always one), elite (a red skull, one a floor
  in row 2 or 3), chest (needs a key; pick 1 of 3), camp (sleep: heal 40% of max
  health, OR pay 20 gold to upgrade one of two cards; with under 20 gold or no card left to
  upgrade, Train: +3 max health), boss. **Boss door** (v1.19.2): the boss lets you in after
  2 battles won on floor 1, 3 on floors 2-3 (start fight and elites count; `D.GATE`); a next
  room whose way up has too few battles is shut, and a locked chest is shut while another
  way is open (map layout unchanged, so codes make the same rooms). Each row has a
  battle, row 1 has no camp, row 3 has a camp. A new floor gives back a third
  of the health you lost.
- **Battles pay**: gold (fight 10, elite 25, boss 15), +2 max health, maybe a key
  (a key mark on the map: 2 fights in 5, every elite). An elite has 1.5× health and
  hits +2, and drops rare gear (already +), an artifact or +1 re-roll.
- **Re-roll**: tap Re-roll, pick dice, Roll; the rest stay. 2 a fight (by level),
  +1 from a reward, 3 at most. `Dice.roll(seed, floor, room, turn, die, 100 + n)` for
  the n-th re-roll of the fight.
- **Harder floors**: foe health ×`HP_MUL` (1.15, 1.2, 1.2), hits +`HIT_ADD` (1, 1, 2).
- **Danger levels** (cover, next to New run; `og.dice.level.v1` = { won, pick }):
  0 Normal (2 re-rolls); 1 foes +20% health; 2 camps heal half, 1 re-roll; 3 start with
  3 dice; 4 elites hit +2 more, one more elite a floor; 5 no re-rolls, each boss gets up
  once at a quarter health. Each keeps the ones before. Level N opens when N−1 is won;
  Zen (`RZ-`) is always open: normal rules, you cannot lose, no score, not in Stats.
  Points ×1, 1.2, 1.4, 1.6, 1.8, 2. The code carries the level: `R3-48213`.
- **Artifacts** (12, passive, no gear slot, hold 5; from elites, bosses, keyed chests):
  Rabbit Foot (first die +1), Thick Boots (block 1 a turn), Spare Die (+1 re-roll, also
  at level 5), Wolf Tooth (Sword 6+: heal 1), Gold Tooth (+25% gold), Spyglass (the move
  after next), Oiled Edge (Sword +1), Lantern (Torch takes a 5), Iron Skin (block 3 on
  turn 1), Key Ring (2 keys), Camp Kit (sleep +10), Bone Charm (once: stay at 1).
- **Fight**: at the start of each turn you roll your dice (4 to start, 6 at
  most). Drag a die onto a gear card, or tap the die and then the card. A card
  takes one die a turn unless it says twice; some work once a fight. The foe
  shows its next move (hit, guard, rage, heal, hex). End turn: burn ticks, then
  the foe moves, your Block soaks its hits, and you roll again.
- **Gear** (16, each with an upgrade +): Sword (any: deal it), Shield (1-3: block),
  Cleaver (2+: cut in two), Torch (6: burn 2 a turn, once a fight); rewards:
  Twin Daggers (1-3: double, twice), Hammer (5+: +3), Spear (even: +2),
  Bow (odd: +2), Buckler (4+: block), Herbs (1-3: heal +1), Lucky Coin (1-3: roll
  again), Whetstone (1-5: +1), Net (5+: foe skips a move, once), Bomb (6: 12,
  once), Fang (4+: deal, heal 2), Thorn Shield (1-2: block and deal). Carry 6.
- **Foes**: floor 1 Bog Rat, Mud Slime, Cave Bat, Goblin, boss Big Toad;
  floor 2 Skeleton, Cave Spider, Ghost, Orc, boss Stone Golem; floor 3 Dark
  Knight, Witch, Grey Wolf, Small Wyrm, boss Bone King. Moves loop in order
  from a seeded start.
- **Rewards**: a fight gives 2 gear + 1 pick (+5 max health, a hot meal: heal 10,
  or +1 re-roll); a boss gives an artifact, one more die, +5 health; an elite rare
  gear+, an artifact, +1 re-roll; a keyed chest gear, an artifact, health. Offers come only from the
  seed and the room; gear you already have shows as its upgrade.
- **Codes**: `R-` + 5 digits, Daily `R-yymmdd` (js/run.js); a level adds its mark (`R3-`, `RZ-`).
  v1.19.0 changed what codes make once, before any were shared. The same code gives the
  same map, foes, offers and dice. A die is `Dice.roll(seed, floor, room, turn, die index)`,
  so extra dice or what you did earlier never shift a roll. NEVER change
  `Run.mix()`, `Run.stream()`, the foe and card tables or the draw order:
  shared codes depend on them (tests pin R-48213).
- **Score**: fight 100, elite 250, boss 300, chest or camp 20, 20 a fight won in
  3 turns or less, 10 per health left on a win; × the level. Share text (code, result, points, time, rooms);
  **Paste a result** reads one back into the **On this code** table
  (`og.dice.results.v1`).
- **Practice fight**: before the first run, a Straw Dummy with fixed dice
  walks through Roll, Sword, Shield, Torch, End turn, Re-roll, Cleaver. Skip any time;
  replay with How to play, Practice fight. Done is kept in `og.dice.tut.v1`.
- **Save**: `og.dice.v2` after every move; reload, Exit and a hidden page pause. A
  `og.dice.v1` run (v1.18 and before) is dropped once with a note on the cover.
  Stats `dice`: runs, runs won, streaks, best score, Best level won, rooms, foes, bosses, daily runs.
- **Motion**: hits, blocks and heals float up as numbers; the foe shakes, leans before
  it hits; the screen jolts; health bars drain with a red lag; a placed die flies in.
  Under 400 ms, off with Effects, no movement with reduced motion.
- **Balance**: `node tools/dice-sim.js 500 [level]` (a greedy bot, one move of lookahead).

## Tile Crawler

A hex-board roguelite for one player (v1.18.0). Our own rules, names and drawings.

- **Board**: hexes of radius 4 (61 tiles). Pits (only Jump gets over), rocks (block
  walking, arrows and javelins), the stairs (a thick ink hex). 8 floors; floor 8 has no
  stairs and the Keeper instead.
- **Turn**: you act once (step to a tile next to you, Jump, Toss or Shove), then every
  foe acts. Foes act in a fixed order: bombs tick (a bomb at 0 blows up its 7 tiles,
  foes too), then every foe that can reach you hits (all from where they stand), then
  the rest move. You have 4 hearts.
- **Fight by moving**: **sweep** = step from a tile next to a foe to another tile next
  to it; **charge** = step straight at a foe 2 tiles away. Both beat it at once.
- **Foes**: Brute (hits the 6 tiles around it, walks to you), Archer (a straight line
  2-6 tiles; only rocks stop it; keeps about 3 away), Sapper (throws a bomb next to
  you, fuse 2; rests 1 turn, so it can throw every turn; a bomb costs 2 hearts, since v1.20.0), Keeper (floor 8: hits around it, 3 blows, skips its turn
  after a blow, calls a Brute every 5 turns). Foes start 4+ tiles from you.
  Mixes per floor are in `MIXES` (2 foes on floor 1 up to 9 on floor 7).
- **Red tiles**: a tile is red (hatched, red edge) when ending your turn there gets you
  hit, from foes as they stand now. Tap a tile: the board shows what that step does
  ("Charge: kills", "−1 heart", "Stairs", "Safe"); tap it again to do it. The preview
  runs the real rules (`Tile.act`), so it is exact.
- **Taps at 320 px**: hexes are about 32 px. A tap goes to the nearest tile you can act
  on within one hex width of its centre, so each step has a target about twice the
  hex; a wrong first tap only previews. Keys: arrows pick, Enter goes, Esc clears, P pauses.
- **Skills**: Jump (jump 2, over pits and rocks; rests 4 turns), Toss (the javelin flies
  4 tiles, beats the first foe; walk over it to pick it up; into a pit it is gone for
  the floor), Shove (push a foe or bomb 1 tile; the foe skips its turn, into a pit it
  falls; rests 3 turns).
- **Stairs**: pick 1 of 3 gifts (Extra heart up to 6, Long Jump, Quick Jump, Shock Jump,
  Homing Javelin, Far Toss, Quick Shove), or heal 1. Then a ladder of the 8 floors and
  what the next one holds.
- **Score**: 100 a floor, 30 a foe, 50 a floor with no hit, 40 a floor in under 25 steps,
  300 for the Keeper.
- **Codes**: `P-` + 5 digits, Daily `P-yymmdd` (js/run.js). A floor is drawn from
  `Run.stream(Run.mix(seed, daily, 1, floor))`, gifts from `(seed, daily, 2, floor)`.
  A floor is redrawn until it is fair: stairs reachable and 6+ away, no foe can hit the
  start, 3+ safe first steps (tested over 500 codes x 8 floors). Foes choose by fixed
  rules, so the same code and the same taps give the same run. NEVER change `MIXES`,
  the draw order or the foe rules once shipped (tests pin P-30517 and P-261204).
- **Share / compare**: share text from `Run.shareText` (code, Won / Lost on floor N,
  points, time, steps, a depth bar); **Paste a result** for the same code fills
  **On this code** (`og.tile.results.v1`), once per result.
- **Guided floor**: the first run starts with a fixed practice floor (5 steps: tap to
  preview and step, sweep, charge, the Archer's line, the stairs). Foes sleep until their
  step; you cannot lose there. Skip any time; replay from How to play. Done is kept
  in `og.tile.guide.v1`.
- **Save**: `og.tile.v1` after every turn; the cover's Continue (and the menu's) resumes.
  Your runs (today's Daily, deepest floor, runs to the bottom): `og.tile.runs.v1`.
  Stats `tile`: runs, runs to the bottom, streaks, best score, floors, foes, daily runs.
- **Balance**: a one-move-deep bot (`Tile.botRun`) over 120 codes reaches floor 8 in
  95% and wins 83% (`tests/logic-tile.test.js` prints it). The bot sees every blow,
  as a careful player does; a first-time player will lose more.

## Letter Sums

A cryptarithm: an addition written in letters, like a school worksheet.

```
   SEND
 + MORE
 ------
  MONEY
```

Each letter is a different digit, the same letter is always the same digit,
and no number starts with 0. Tap a letter key, then a digit (or type A-J, then
0-9; Backspace clears; Enter checks). A digit another letter holds is grey with
that letter on it; tapping it moves the digit to the selected letter. **Undo**
takes back a step. Only addition ships; the solver is written so subtraction
(A - B = C is C + B = A), multiplication and long division can be added later.

**Every puzzle has exactly one answer.** `letters.js` picks real numbers from a
small set of digits, adds them, maps the digits to random letters A-J, then the
solver must find exactly one answer, or the puzzle is thrown away and the next
is tried. The solver goes column by column from the right with the carry: it
tries digits only for the letters on top, and the letter below is then fixed
(`(sum + carry) % 10`), so it never tries all 10! maps. Everything comes from
a seeded `mulberry32`, so a code always builds the same puzzle.

| Level | Rows added | Digits per number | Letters |
|---|---|---|---|
| 1 | 2 | 3-4 | 4-5 |
| 2 | 2 | 4-5 | 6-7 |
| 3 | 2 | 5-6 | 8-9 |
| 4 | 3 | 4-5 | 8-10 |

More letters means fewer repeats to lean on, longer numbers mean more columns,
and three rows give carries up to 2, so each level asks more.

**Generation time** (node on the build host, 100 codes per level, twist on):
p95 is under 20 ms at every level (see `REPORT-v1.5.0.md`); a phone 3-5x slower
is under 100 ms, so nothing is precomputed.

**Check** says how many of the letters you have filled are wrong, never which
ones; a wrong Check is a mistake. When every letter is filled it checks by
itself (free). **Hint** gives one column-logic hint for where you are, such as
"The answer is one digit longer than the numbers you add, so its first letter,
M, must be 1" or "Look at the tens column: E can only be 2, 5 or 7". The hint
comes from the solver: each letter starts with 0-9 (1-9 if it leads), each
column keeps only values that can add up with some carry, a letter left with
one digit takes it from the others, repeat. That only removes values no answer
can use, so a hint never contradicts the answer. **Reveal** shows one letter's
digit and locks it (Undo cannot go back past it). Both count as hints, shown in
the status line, the result and Stats. The same hint twice is counted once.

**No-solution twist** (setting, off by default, `og.letters.settings`): about 1
in 6 new puzzles has NO answer. The generator makes one by changing a single
letter of a real puzzle to another letter it already has, and keeps it only if
the solver proves there is no answer. Press **No solution**: right is a win,
wrong is a mistake and play goes on. Twist codes carry an `N` (`S2N-01234`) so a
friend gets the same puzzle whatever their setting. With the twist, Check counts
columns that do not add up (and only when every letter is filled), because
"wrong letters" means nothing when there is no answer. Reveal on a no-answer
puzzle says so (a hint). The daily never has the twist.

**Codes:** `S<level>-<seed>`, like `S2-01234` (S = sum). Enter # takes `S2-01234`,
`s2 1234` or `S21234`. `?p=S2-01234` links open it, offline too. **Daily**: one
puzzle per level from the local date (FNV hash, like Sudoku). **Share**: the code
and a link; the result share has time and hints, no letters or digits.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.letters.v1`
(the code and your letters; the puzzle is rebuilt from the code) and reopened
paused. Effects: a small pop on the digits of a column when it becomes fully
filled (right or wrong, so it tells nothing), confetti on a win. Stats: played,
solved, best time per level, hints used, streak.

## Hidden Sums

Skeleton sums: a whole worked long division or long multiplication, set out
the school way and right-aligned, with most digits hidden in boxes and a few
printed as clues. Two tabs, **Division** and **Multiplication**; each keeps its
own game, so switching tabs never loses one (an unfinished game opens paused).

```
     1 2 3 6            # # 7
 7 ) 8 6 5 3          x   # #
     7                -------
     -                # # # #
     1 6            # # # 2
     1 4            ---------
     ---            # # # # #
       2 5
       2 1
       ---
         4 3
         4 2
         ---
           1
```

Each box is one digit, and digits can repeat (unlike Letter Sums). No number
of two or more digits starts with 0. The shape is part of the puzzle: how long
every row is and where it sits. Division: quotient on top, divisor left of the
bracket, dividend under the bar; each step's product under the current number,
a rule, then the difference with the next digit brought down; the last row is
the remainder. Multiplication: top x bottom, one partial product row per bottom
digit (each shifted one place left), a rule, the sum. Every quotient digit and
every bottom digit is 1-9, so there is always a row per digit (the standard
layout).

Tap a box (or use the arrow keys), then a digit (or type 0-9); Backspace or
**Clear** empties it; **Undo** takes back a step.

**Every puzzle has exactly one answer.** `hidden.js` picks two numbers from a
seeded `mulberry32`, works the sum, and starts with every box hidden. While the
solver finds another pair of numbers that fits the shape and clues, it prints
one digit where that other pair differs (a seeded pick, preferring rows with no
clue yet), which rules it out. Level 4 and Multiplication Level 1 then drop
every clue the answer does not need. The solver never tries every dividend:
for each divisor it keeps only the quotient digits whose product row has the
right length and clues, picks the remainder, then builds the quotient from its
last digit up. With the lower quotient digits and the remainder known, the
difference above them is fixed, so each partial row and each dividend digit is
checked as soon as its quotient digit is chosen. Multiplication: for each top
number, each bottom digit's row is checked on its own, then the rows are
combined, with answer clues checked from the right as rows are added.
`tests/logic.test.js` checks the solver against brute force on the small levels.

| Level | Division | Multiplication | Clues |
|---|---|---|---|
| 1 | 4-digit / 1-digit | 2-digit x 2-digit | M1: only those needed |
| 2 | 5-digit / 1-digit | 3-digit x 2-digit | as added |
| 3 | 5-6 digit / 2-digit | 4-digit x 2-digit | as added |
| 4 | 6-7 digit / 2-digit | 3-4 digit x 3-digit | only those needed |

Multiplication Level 1 is 2 x 2, not 3 x 1: a 3 x 1 sum needs about half its
digits printed before only one answer fits, so little is left to do. A 3-digit
divisor was tried for Division Level 4: p95 684 ms and up to 40 s in node, too
slow to make on a phone, so Level 4 stays at 2 digits.

**Generation time** (node on the build host, 100 codes per level): p95 is
20 ms or less at every level (Division 0.2 / 0.3 / 3.2 / 5.6 ms, Multiplication
0.2 / 0.7 / 9.4 / 19.5 ms; see `REPORT-v1.6.0.md`). A phone 3-5x slower stays
under 100 ms, so nothing is precomputed.

**Check** says how many filled boxes are wrong, never which; a wrong Check is a
mistake. When every box is filled it checks by itself (free). **Hint** gives one
step of the working for the first box (in working order) still empty or wrong,
with that box as `?`: "Step 2: 7 x ? = 42", "Step 3: 25 - 21 = 4, then bring down
the 3: ?", "Last digit, row 1: 4 x ? ends in 2. So ? is 3 or 8.", "Add the rows: 2289 +
13080 = ?". It is built from the answer, so it never contradicts it. **Reveal**
fills one box (the selected one if it is not right yet, else the hinted one)
and locks it. Both count as hints; the same hint twice is counted once.

**Codes:** `D<level>-<seed>` (division) and `M<level>-<seed>` (multiplication),
like `D2-01234`. Enter # takes `D2-01234`, `d2 1234` or `D201234`. `?p=D2-01234`
links open it on the right tab, offline too; `?mode=M` opens the Multiplication
tab. **Daily**: one puzzle per mode and level from the local date. **Share**: the
code and a link; the result share has the time and hints, no digits.

Timer, **Pause** (button, P, Esc), pause when the page is hidden, saved in
`og.hidden.D.v1` / `og.hidden.M.v1` (the code and your digits; the puzzle is
rebuilt from the code) and reopened paused; the tab is in `og.hidden.settings`.
Effects: a small pop on a number's boxes when the last of them is filled (right
or wrong, so it tells nothing), confetti on a win. Stats: two entries,
`hidden-div` and `hidden-mul`, so the modes keep their own played, solved,
best time per level, hints used and streak.

## CalcuDoku, Futoshiki, Skyscrapers

Three Latin-square puzzles: an n × n grid where every row and every column
holds 1 to n once. Sizes 4 × 4 to 7 × 7 (the size menu is the level).

- **CalcuDoku**: thick ink lines split the grid into cages. A cage's numbers
  make its target with its sign (+ − × ÷; a cage with no sign is just that
  number). − and ÷ only on two cells, in either order. × targets stay at 999 or
  less so a label fits a 7 × 7 cell at 320 px.
- **Futoshiki**: a sign between two cells points at the smaller one. Some
  puzzles also print a few numbers.
- **Skyscrapers**: each cell is a tower 1 to n tall; a number at the edge says
  how many towers you see from there (a taller one hides those behind it). Some
  7 × 7 puzzles also print a few towers. Clues are small grey numbers in a ring
  with an arrow into their line; heights are big numbers with a stack of floors
  beside them (Tower view, on by default, `og.skyscrapers.tower.v1`; a solid bar
  on 6 × 6 and 7 × 7). Tap a clue to light its line and see "sees 2 of 3" so far
  (`Skyscrapers.seenSoFar`: counts up to the first empty cell), a tick when a
  full line matches, red when it does not.

**Every puzzle has exactly one answer.** `js/latin.js` has one solver for all
three: each cell keeps a bitmask of the digits still possible; it repeats
"a fixed digit leaves its row and column", "a digit with one place in a line
goes there" and each game's own pruning (cage tuples, sign bounds, the line
permutations that fit an edge clue), then branches on the cell with the fewest
digits. The generator (all from a seeded `mulberry32`): a random Latin square,
then every clue (CalcuDoku: random cages; Futoshiki: every sign; Skyscrapers:
every edge clue). While the solver finds a second answer, a clue is added where
the two differ (a cage is cut there, or a number is printed). Then clues are
taken away in a random order while the answer stays unique, down to the
size's floor; a removal is kept only if the puzzle with that clue turned
around (the other sign, another count, another digit) has no answer at all.

| Size | CalcuDoku cages (singles) | Futoshiki signs (givens) | Skyscrapers edge clues (givens) |
|---|---|---|---|
| 4 × 4 | 7.7 (1.9) | 6.1 (0.9) | 10.0 (0.6) |
| 5 × 5 | 10.6 (2.0) | 9.9 (0.5) | 11.0 (0.8) |
| 6 × 6 | 13.8 (1.5) | 15.4 (1.3) | 12.0 (2.4) |
| 7 × 7 | 18.1 (1.6) | 22.3 (2.2) | 14.1 (5.1) |

Averages over 100 codes per size. Floors in `LEVELS` of each game's file.

**Generation time** (node on the build host, p95 of 100 codes): at most 12 ms
(CalcuDoku 7 × 7), 26 ms (Futoshiki 7 × 7) and 39 ms (Skyscrapers 7 × 7); a
phone 3-5x slower stays under 200 ms, so nothing is precomputed. The logic test
fails if any size's p95 passes 60 ms.

**Codes:** `<letter><size>-<seed>`: `C5-01234` CalcuDoku, `F5-01234` Futoshiki,
`T5-01234` Skyscrapers (T for towers: K is Sudoku's Hard). Enter # takes
`C5-01234`, `c5 1234` or `C501234`; `?p=` links open them, offline too. **Daily**:
one per game and size from the local date (FNV hash). Do not change
`mulberry32`, `shuffle`, `randomSquare`, `solve()` in `js/latin.js` or any
`generate()`/`LEVELS`: old codes would build other puzzles
(`tests/logic-latin.test.js` pins six).

**Play** (`js/latin-ui.js`, the same as Sudoku): tap a cell, then a number (or
arrows and digits), Notes (N), Undo (U), Erase (Backspace). A digit that is not
the answer is red and struck through and counts a mistake; the same digit twice
in a row or column puts a red ring on both; a broken cage, sign or edge clue
turns red (struck through for cages and clues). Timer, **Pause** (button, P,
Esc), pause when hidden, saved in `og.<game>.v1` (the code and your digits) and
reopened paused. Effects as in Sudoku: pop + glow on a right digit, combo
(3+ right in 10 s), a sweep along a finished row or column, confetti on a win.
**How to play** opens a short text with a solved 3 × 3 example. Stats per game:
played, solved, best time per size, mistakes, streak.

## Nonogram

`games/nonogram/`: `nonogram.js` (clues, line solver, random patterns, codes,
daily), `pictures.js` (the picture list), `nonogram-ui.js` (play screen),
`nonogram.css`. It borrows the status row, tools, pause cover and dialogs from
`css/latin.css`.

- **Rules**: each row and column clue lists its runs of filled squares, in order.
- **Pictures**: 20 at 5 × 5, 40 at 10 × 10, 20 at 15 × 15, 4 at 20 × 20 (v1.13.0), all our own pixel
  art, drawn as rows of colour letters in `pictures.js` (`.` is empty; colours
  are `Nonogram.PALETTE`). The list is **append-only**: `N10-0007` is the 7th
  10 × 10 picture, so add new ones at the end of their size and never edit or
  reorder one (`tests/logic-nonogram.test.js` pins a hash of the first 80).
- **Fair**: every puzzle is solved by line logic alone (`Nonogram.solve`: for
  each line, the squares that are the same in every placement of its runs that
  fits what is known; rows and columns again until nothing changes). If that
  fills the whole grid the answer is the only one. `node tools/nonogram-check.js --fix`
  lists any picture that fails (or whose row clues are too wide to fit 320 px:
  more than 4 numbers at 15 × 15) and prints a nearby picture that passes.
- **Random** (`R` codes): seeded noise (mulberry32), mirrored left-right, both
  ways or turned half round, smoothed twice into blobs; tried again until it is
  35-66% filled, fits, and solves by line logic. p95 under 1 ms here at 15 × 15.
  Do not change `mulberry32`, `blob()` or `randomGrid()`: shared R codes would
  draw other pictures (three are pinned).
- **Hard** (v1.13.0, `L<size>-<nnnnn>`, sizes 10-25): plain noise, half filled,
  smoothed once (no mirror), tried again until it is 40-65% filled, its clues fit
  (`HARD_RUNS`: 5, 6, 7, 8 numbers), line logic solves it (one answer, no guessing)
  and `Nonogram.difficulty()` says it is hard. **The metric**: line logic in
  *rounds*; each round solves every row and column once using only what was
  known when the round began, so rounds = how many times you must go back over the
  grid, each pass building on the last. Hard needs at least `HARD_ROUNDS` (6 at
  10 × 10, 8 at 15, 9 at 20, 10 at 25), at most 25% of squares known after round 1
  and at most 1 line solved whole in round 1 (full, empty or exactly filled).
  Measured over 100 seeds: Hard means 7.3 / 10.2 / 12.4 / 16.4 rounds; Normal R
  puzzles median 3 / 4 / 6 (10 / 15 / 20). p95 generation 6 / 10 / 21 / 37 ms here
  (phone estimate x5: up to ~185 ms at 25 × 25). Do not change `roughBlob()`,
  `hardGrid()` or `difficulty()`: L codes would change.
- **Level** (Normal / Hard, kept in `og.nonogram.settings.v1`): New, Random and
  Daily follow it. With Hard at 5 × 5 they use 10 × 10. **Daily Hard**: an L code
  from the local date (FNV hash).
- **Codes**: `N<size>-<nnnn>` a list picture, `R<size>-<nnnnn>` a random one,
  `L<size>-<nnnnn>` a Hard one (N, R and L are used by no other game). Enter # takes `n10 7`, `R15-01234`;
  `?p=` links open them, offline too. **Daily**: one list picture per size from
  the local date (FNV hash), so it changes only when pictures are added.
- **Play**: tap fills, tap again empties; Mark X mode, or hold a square
  (450 ms), marks X. Drag paints a run along the row or column you started on,
  in one undo step (pointer events: touch, pen, mouse). The row and column
  under your finger light up; a clue goes grey when its line matches. Check
  counts and marks wrong squares; Show mistakes (off by default) marks them as
  you go. Keys: arrows, Space fill, X mark, Backspace, C check, U undo, P pause.
- **Win**: the picture fades in, in colour, top left first (no delay with
  reduced motion), its title under the grid, confetti. Random patterns take one
  colour from their seed.
- Timer, Pause (pauses when hidden too), save in `og.nonogram.v1`, reopens
  paused. Pictures you solved: `og.nonogram.pics.v1`, shown in the Pictures
  gallery on the game page (tap one to play it). Stats: played, solved, streak,
  best time per size, pictures collected, random solved, checks used.
- **Fit**: the row clue track is measured, the squares share the rest. At
  320 px a 15 × 15 grid has 18 px squares with 12 px clues.
- **20 × 20 and 25 × 25** (v1.13.0): 20 × 20 has pictures and random patterns,
  25 × 25 random only (its Daily is a random pattern from the date). When squares
  would be under 22 px, a **Zoom** button gives 30 px squares in a strip that
  pans (row and column clues are sticky, so they stay in view); **Move** then lets a
  finger drag the grid instead of painting. Zoom is kept in the settings.
- **Grey finished clues** (v1.13.0, on by default): a matched line's clue goes
  grey. Off: clues stay ink, for a harder feel.

## Middle Letter, Codewords, Word Hunt: the shared dictionary

`js/words/words-data.js` (754 KB, 311 KB gzipped) is built by
`node tools/words/build.js <folder>` from four public-domain 12dicts files
(sources and licence in `LICENSES.md`). Two lists, each one sorted string per
word length, looked up by binary search (`js/words/dict.js`), so nothing is
split at load:

- **common** (36,877 words, 3-15 letters): words in 3 ESL dictionaries that at
  least 3 of 12 dictionaries list, plus their plain inflections (plays, played,
  playing) when the word is in 4+ dictionaries and the form is in `2of4brif`.
  These are the answers: Hive sets, Codewords grids, the Word Hunt "every word" list.
- **extra** (50,324 more): every other lower-case word in the files. Accepted
  when you type it (Word Hunt scores it; Hive says it is not in this hive's list).
- **Blocked**: `tools/words/block.txt`. `!word` (slurs, insults, crude words) is
  in neither list, so it is never accepted. A plain `word` (fine to type, but
  not wanted as an answer: bodies, death, drugs, religion) is in extra only.
  Each entry also blocks its usual endings (-s, -es, -ed, -ing, -er, -y ...).
  `tests/logic-words.test.js` checks both.

Hive and Word Hunt codes are seeds that run over this dictionary, so **rebuilding
it changes what those codes show**: treat a rebuild as a MAJOR bump. Codewords
grids are stored whole, so they never change. The Word game keeps its own
`games/word/words.js`.

## Middle Letter

Seven letters in a honeycomb. Make words of 4 or more letters from them; every
word uses the centre letter; letters can repeat. Tap the cells or type;
Delete, Shuffle (Space), Enter.

- **Score**: 4 letters = 1, longer = 1 a letter, a pangram (all seven letters) 7 more.
- **Common words only** (v1.13.0): a hive is scored and ranked on its answers in
  the common band (`games/hive/common.js`, 15,470 words, built by
  `tools/words/hive-common.js`): a base word in 3esl, listed by all 12
  dictionaries in 2of12full and either used in a multi-word entry there or at most
  5 letters, with its plain forms; or a base word tagged 10+ times in WordNet's
  sense-tagged texts. Pangrams always score. A V hive with fewer than 10 such words
  is topped up with its shortest other answers. Any other valid word that fits is a
  **bonus word**: kept (`bonus` in the save), listed apart, no points.
- **Ranks** (share of the puzzle's common-word total; v1.13.0, lower): Starter 0,
  Warming up 2%, Busy 5%, Good 8%, Strong 12%, Sharp 18%, Great 26%, Superb 38%,
  Brilliant 55%, Full hive 100%. Old V shares keep their letters, but their rank may
  differ (fewer words count, lower thresholds).
  Brilliant finishes the puzzle (Stats records it then: a win, its time and
  score, pangrams, hints); Full hive is every word.
- **Easy hives** (v1.13.0): `B-<seed>`. A pangram from the common band, its letters
  tried as the centre in a seeded order until the hive has 12-25 common words.
  The default for a new player; **Easy / Classic** under the found words picks what
  New and Daily give (`og.hive.prefs`). p95 3 ms here.
- **Puzzles**: `V-<seed>` (00000-99999). The seed picks a common word of 7+ letters
  with exactly 7 different letters (no S, so no plain plurals), then tries its
  letters as the centre in a seeded order until the answer set (every common
  word that fits) has 20-60 words. p95 under 1 ms here; the word table is built
  once per page (14 ms). **Daily**: a seed from the local date (FNV hash).
- **Hints**: a grid of the words left by first letter and length, with totals
  (v1.13.0), and a table by their first two letters (opening it counts one hint
  per puzzle). **Show first letter** gives the first letter and length of the
  shortest word left not shown yet (a hint). **Reveal a word** shows the shortest
  one left, for no points, and counts a hint.
- Effects: a pop on the score and the word, a burst and "Pangram!" banner on a
  pangram, a rank badge when you go up, confetti at Brilliant and Full hive.
- Timer, Pause (button; Esc; P when P is not a letter; also when the page is
  hidden), save in `og.hive.v1`, reopens paused. Share gives the code, rank,
  score and word count, never the words. Leaving a hive before Brilliant counts
  as a loss.

## Codewords

A crossword where each number is a letter, with clues (v1.13.0). Each number stands for one letter, and no two
numbers share a letter. A few letters are given; every run of 2+ white squares,
across and down, is a common word.

- **Levels** (v1.11.0; Easy is the default for a new player):

  | Level | Code | Grid | Letters given | Words |
  |---|---|---|---|---|
  | Easy | `Q8-<n>` (v1.13.0) | 9 × 9 | 8-9 | as Q4, every word clued; names of 4-6 letters allowed |
  | Medium | `Q9-<n>` (v1.13.0) | 9 × 9 | 6+ | common, 3-9 letters, every word clued; names allowed |
  | (v1.11.0 Easy) | `Q4-<n>` | 9 × 9 | 8-9 | 3-6 letters, very common (`tools/codewords/easy-words.txt`), each word crosses 2+ others (3-letter words 1+) |
  | (v1.11.0 Medium) | `Q5-<n>` | 9 × 9 | 6+ | common, 3-9 letters |
  | Hard | `Q6-<n>` | 11 × 11 | 5 | common, 3-11 letters |
  | Expert | `Q7-<n>` | 13 × 13 | 4 | common, 3-13 letters |
  | (v1.10.0) | `Q1-<n>`, `Q2-<n>`, `Q3-<n>` | 9, 11, 13 | 4+, 3+, 2+ | as Medium, Hard, Expert |

  Q5/Q6/Q7 entry n is the SAME grid, numbers and answer as Q1/Q2/Q3 entry n,
  with more letters given (the most frequent hidden letters). Old Q1-Q3 codes
  still play exactly the v1.10.0 puzzle and show as Medium, Hard, Expert.
  Stats best times: `l4` Easy, `l1` Medium, `l2` Hard, `l3` Expert (Q1 and Q5 share `l1`).
- **Easy band**: 12dicts has no frequency list, so "very common" is a word in
  3esl.txt, listed by all 12 dictionaries in 2of12full.txt and used in 2+ of its
  multi-word entries ("ball" in "beach ball"), plus its -s/-es/-ed/-d forms in
  the common list: 2,063 words of 3-6 letters, made once by build.js.
- **Lists**: `games/codewords/lists.js`, 300 grids per level, built by
  `node tools/codewords/build.js <count> [12dicts dir]`: words from the common list are placed
  so they cross (a new letter may not touch another word side-on), until the
  grid has enough different letters (18 / 22 / 25) and white squares (50-52%).
  Then the solver (`Codewords.solve`, over the whole accepted list, common and
  extra) adds given letters until it finds exactly one answer. **APPEND-ONLY**:
  a code `Q<level>-<n>` is entry n; add grids by running the tool with a bigger
  count (it continues from `tools/codewords/seeds.json`). Numbers are given to
  letters in an order fixed by the level and entry.
- **Play**: tap a square or a number in the key, then a letter (or type it).
  Every square with that number fills in. A letter already used moves. Undo,
  Clear, Check (wrong letters go red in the grid, the number key and the letter
  keys, and the line names them; each counts a mistake), Hint (smart: the
  number not yet right with the most gain, 10 per word it finishes + 3 per word
  it touches + 1 per square; it is locked and counts a hint).
- **Clues** (v1.13.0): `games/codewords/clues.js`, one clue per grid word (8,786 of
  9,179 words in all lists; every word in Q8 and Q9). Made by
  `node tools/codewords/build.js <count> --wordnet <WordNet 3.0 dict dir>`: our own
  clue (`tools/codewords/curated-clues.txt`, all Easy-band base words, and the same
  clue put in the word's form: CATS "Purring pets", WALKED "Went on foot"), else a
  name's category clue (`tools/codewords/names.js`: "Country in ASEAN", "Capital of
  Peru"), else WordNet: the most-used sense (SemCor tag counts, then WordNet's
  order), its gloss up to the first ';', cut at a clause edge to 40 characters, or
  its synonyms; senses with crude or offensive words, slang or a capitalised name
  are skipped; a clue never holds the answer or its stem (tested). Words with no
  good clue are left out of new grids. **Clue mode** (`og.codewords.prefs.clue`):
  Off, **On tap** (default: tap a word in the grid, its clue shows under the grid;
  1 hint for each new word's clue; picking a number shows none) or **All clues**
  (Across and Down lists with the word's pattern; 1 hint once per puzzle; tap a clue
  to pick its word). Old grids show "No clue" for the 4% of words without one.
  Names (Q8, Q9) are also accepted by the solver that proves one answer.
- **Pattern helper** (the v1.11.0 word helper; off by default since v1.13.0, kept
  per level in `og.codewords.prefs.pattern`): tap a square to light up its word (tap again for the
  other way); the line under the grid lists up to 8 common words that fit the
  word's numbers and your letters (`Codewords.fits`), then "and N more". Plain
  text: it never fills the grid. **Letter guide**: E T A O I N S H R D L C U M W
  F G Y P B V K J X Q Z, letters in your key dimmed.
- **Readable at 320 px**: squares are at least 26px, so numbers are 11px or
  more. A grid wider than the screen (13 × 13 below ~360px) pans sideways inside
  its own strip and scrolls to the selected square; the keys never move. Squares
  under 34px put the letter bottom right, clear of the number. Arrows move,
  Enter checks, Esc pauses (P is a letter here).
- Daily (per level, Easy to Expert): entry (day × 37 + level × 11) mod 300 for the local date. Stats: best
  time per level, mistakes, hints. Save in `og.codewords.v1`, reopens paused.

## Word Hunt

A 4 × 4 or 5 × 5 grid of letters. Make words of 3+ letters by joining tiles that
touch (across, down or corner to corner), each tile once; Qu is one tile.

- **Input**: drag across the tiles and let go; or tap tiles one by one and tap
  the last again (or Enter); or type the word (one path that spells it lights up).
  Only the middle of a tile counts while dragging, so corners are easy to cut.
- **Score**: 3 letters 1, 4 letters 2, 5 letters 4, 6 letters 6, 7 letters 9,
  8 letters 12, then 3 more a letter. Any accepted word counts (common or extra).
- **Modes** (for the next grid): 2 min, 3 min (the timer counts down, red in the
  last 15 s) or Relaxed (no clock; Finish ends it). At the end you see every
  common word in the grid, yours in pencil, plus any rarer ones you found.
- **Grids**: `G4-<seed>`, `G5-<seed>`. Our own dice (16, plus 9 more for 5 × 5),
  letters weighted by how often English uses them; the seed shuffles and rolls
  them, again until the grid holds 40 (4 × 4) or 90 (5 × 5) common words.
  The solver tests every dictionary word against the grid's letter counts and
  path-searches only the few that pass: p95 12 ms (4 × 4) and 39 ms (5 × 5) here.
- Pause (button, P unless the grid has a P, Esc; also when the page is hidden:
  the timed clock stops and the grid is covered). Save in `og.wordhunt.v1`,
  reopens paused. Stats: best score per size and mode, words found; a finished
  grid with a word is a win (and ticks Today for the daily).

## Theme: Auto / Light / Dark

The menu footer has a three-way switch. **Auto** (the default) follows the
phone's light or dark setting, live. **Light** and **Dark** force it on every
page. The choice is in `og.theme.v1` (`light` or `dark`; nothing saved means
Auto).

`js/theme.js` runs in each page's `<head>` before the stylesheets (a normal,
blocking script, so there is no flash). It sets `data-theme="light"` or
`"dark"` on `<html>` and both `theme-color` metas to the page colour. Every
dark colour in the CSS sits under `:root[data-theme="dark"]`; no stylesheet
uses `prefers-color-scheme`. Pages that draw on a canvas listen for the
`themechange` event (Snake redraws); effects read the colours when they run.

## Tests

```sh
node --test tests/logic.test.js     # Sudoku, 2048, Word, Snake, Chinese chess, Letter Sums, Hidden Sums rules, stats math, migration, every menu game registered
node --test tests/logic-latin.test.js   # Latin-square solver, 100 codes per size unique, pinned codes, daily, broken clues, timing
node --test tests/logic-nonogram.test.js   # Nonogram line solver vs brute force, every picture line-solvable, 100 random seeds per size, codes, daily, timing
node --test tests/logic-stacktac.test.js   # cover rules, reveal rule, repetition draw, 4 x 4, undo, replay
node --test tests/logic-fivemoves.test.js  # every card for both players, captures, both wins, swap, pass, pinned deals, 300 random games
node --test tests/logic-seabattle.test.js  # placement, 500 random seeds x 4 rule sets, shots, sunk, win, all 10 weapons' squares at edges, radar/sonar/scout, twin, depth charge from the seed, the draw, turn rules, Pity, salvo, save v1/v2/v3
node --test tests/logic-tune.test.js    # v1.13.0: Nonogram Hard (100 seeds per size unique + difficulty floor), 20/25 sizes, old N/R codes; Hive common band, bonus, B codes, old V letters; Codewords clues for every Q8/Q9 word, none holds its answer, Q8/Q9 unique, old Q4-Q7 codes
node --test tests/logic-kingdoms.test.js   # Map Rivals: map generator same + fair for 200 seeds per size, codes, movement + tech gates, combat + strike back, capture, techs, growth + rewards, turns + score, fog, save/load
node --test tests/logic-dice.test.js   # Pip Climb + js/run.js: codes, pinned seeds, maps for 200 seeds, roll independence, every card and foe move, rewards, score, share/paste, practice script, save, bot balance (100 codes)
node --test tests/logic-tile.test.js   # Tile Crawler: board, codes, same code = same run, 500 codes x 8 floors fair, sweep, charge, each foe's reach, bombs, Jump/Toss/Shove, Keeper, gifts, share/paste, guide, save, bot balance
node --test tests/logic-changelog.test.js  # What's new: CACHE_VERSION has an entry, newest first, short items
node --test tests/logic-words.test.js   # dictionary + blocklist, 100 hives, every Codewords grid valid and 50 per level unique, Easy band + crossings, v1.10.0 codes unchanged, smart hint, word helper, Word Hunt solver vs brute force, codes, daily, timing
# Headless browser test (needs the Playwright package and its Chromium):
NODE_PATH=/path/to/node_modules node tests/e2e.js /tmp/e2e-shots
# Stats page, stats from each game, new games, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-games.js /tmp/games-shots
# Chinese chess: moves, illegal move refused, undo, rotate, face-to-face, save + paused, stats, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-xiangqi.js /tmp/xiangqi-shots
# Effects: setting, reduced motion, Sudoku combo + Assist, one effect per game, clean-up:
NODE_PATH=/path/to/node_modules node tests/e2e-fx.js /tmp/fx-shots
# Sudoku v1.20.0: Erase first, press and hold, Assist lock, combo once, Assist bests + Stats, old save:
NODE_PATH=/path/to/node_modules node tests/e2e-sudoku.js /tmp/sudoku-shots
# Letter Sums: solve, check, taken digits, hint, reveal, twist, pause/save, codes, daily, stats, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-letters.js /tmp/letters-shots
# Hidden Sums: both tabs, solve, check, hint, reveal, keys, row pop, pause/save, codes, daily, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-hidden.js /tmp/hidden-shots
# CalcuDoku, Futoshiki, Skyscrapers: solve, wrong entry, clash, broken clue, notes, undo, pause/save, codes, daily, stats, 320 px, offline,
# Skyscrapers clue tags, Tower view, tap-a-clue count, How to play row:
NODE_PATH=/path/to/node_modules node tests/e2e-latin.js /tmp/latin-shots
# Theme switch: each choice on every page, after navigation and reload, Auto follows the system, no flash, keyboard, 320 px:
NODE_PATH=/path/to/node_modules node tests/e2e-theme.js /tmp/theme-shots
# What's new: footer link, current version first, card once after an update, Close remembers, 320 px dark, keyboard, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-whatsnew.js /tmp/whatsnew-shots
# Home menu: groups in order, fold saved, Today chips open each daily and tick after a solve, Continue picks the latest game, 320 px:
NODE_PATH=/path/to/node_modules node tests/e2e-menu.js /tmp/menu-shots
# Nonogram: taps solve + colour reveal, drag a run, X, hold for X, clue greys, Check, Show mistakes, keys, pause/save, codes, daily, stats, gallery, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-nonogram.js /tmp/nonogram-shots
# Middle Letter, Codewords, Word Hunt: menu cards + Today chips, play to the end, wrong words, pause/save, codes, daily, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-words.js /tmp/words-shots
# Codewords easier: Easy by default, word helper, red Check, smart hint, solve, old codes, 11px numbers at 320, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-codewords.js /tmp/codewords-out
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-stacktac.js /tmp/stacktac-out /tmp/stacktac-shots
NODE_PATH=/path/to/node_modules node tests/e2e-fivemoves.js /tmp/fivemoves-out /tmp/fivemoves-shots
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle.js /tmp/seabattle-out /tmp/seabattle-shots
# Sea Battle Defenses + new attacks (placement, hidden after the cover, each trigger and message, stats, offline):
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle-defenses.js /tmp/seabattle-def-out /tmp/seabattle-def-shots
# Map Rivals: new game + code, pan/zoom/mini-map, move + undo, research, gather + reward, train, capture, attack preview, cover, Exit, a game to a capital win, stats, 14 x 14 frame time, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-kingdoms.js /tmp/kingdoms-out /tmp/kingdoms-shots
# Pip Climb: practice fight (drag + tap-tap), map, a fight, reward, reload + resume, pause, Exit + Continue, same code = same dice, Daily, run over, share + paste, Stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-dice.js /tmp/dice-out /tmp/dice-shots
# Tile Crawler: cover, guided floor (tap to preview, tap to step), wide hit area, red tiles, Charge preview, Jump/Toss/Shove, stairs gift + going down, reload + Continue, Pause, Exit, a lost run, share + paste, Same code again, guide replay + Skip, ?daily, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-tile.js /tmp/tile-out /tmp/tile-shots
# Exit in every game (same spot, saves, menu) and the x on Continue rows (hide, reload, Undo, comes back when played):
NODE_PATH=/path/to/node_modules node tests/e2e-exit.js /tmp/exit-out [/tmp/exit-shots]
# Update path: serves a copy, bumps CACHE_VERSION, taps the banner:
NODE_PATH=/path/to/node_modules node tests/e2e-update.js /tmp/update-shots
```

The browser test serves the parent folder on 127.0.0.1 so the app runs from a
subfolder, checks SW registration and caching, plays both games, stops the
server, goes offline and reloads every page.

Icons: edit `icons/icon.svg` / `icons/icon-maskable.svg`, then
`NODE_PATH=/path/to/node_modules node tools/make-icons.js`.
