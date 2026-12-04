# Nonogram

Paint the hidden picture from row and column clues; 80 of our own pictures plus endless random patterns, 5 × 5 to 15 × 15.

Folder `games/nonogram/`, menu group **Picture puzzles**. Back to the [main README](../../README.md).

## How to play and rules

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

## Files

```
games/nonogram/         index.html, nonogram.css, nonogram.js (clues, line solver, difficulty, random, Hard), pictures.js (APPEND-ONLY), nonogram-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-nonogram.test.js   # Nonogram line solver vs brute force, every picture line-solvable, 100 random seeds per size, codes, daily, timing
node --test tests/logic-tune.test.js    # v1.13.0: Nonogram Hard (100 seeds per size unique + difficulty floor), 20/25 sizes, old N/R codes; Hive common band, bonus, B codes, old V letters; Codewords clues for every Q8/Q9 word, none holds its answer, Q8/Q9 unique, old Q4-Q7 codes
# Nonogram: taps solve + colour reveal, drag a run, X, hold for X, clue greys, Check, Show mistakes, keys, pause/save, codes, daily, stats, gallery, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-nonogram.js /tmp/nonogram-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
