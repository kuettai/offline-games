# Dot Lanes

Join each pair of matching dots with a lane; lanes never cross and every cell is used. 150 levels from 5 × 5 to 9 × 9, a Daily, Undo, Reset, Hint.

Folder `games/dotlanes/`, menu group **Picture puzzles**. Back to the [main README](../../README.md).

The idea is the old public puzzle where matching dots are joined by lines that fill the grid. The code,
levels, art and name are our own. Name check: "Link Up" was dropped (Link Up: 2248 Merge Puzzle on
Google Play, Link Up Game on iOS, Legendary Link Up).

## How to play and rules

`games/dotlanes/`: `dotlanes.js` (solver, level maker, levels, daily, lane rules, hint, win),
`dotlanes-levels.js` (the 150 levels), `dotlanes-ui.js` (play screen, one SVG board), `dotlanes.css`.
It borrows the status row, tools, pause cover, How to play and dialogs from `css/latin.css`.

- **Rules**: each dot has a twin with the same colour and number (1-13; the number means colour is
  never the only clue). Drag from a dot to its twin. Lanes step up, down, left or right, never share a
  cell and never pass another pair's dot. Win: every pair joined **and** every cell used. All pairs
  joined with cells left says "Now use every cell too".
- **Drawing**: drag back to shorten a lane; press on a lane cell to cut it there and go on; tap a dot to
  start its lane again. A lane stops at its twin. A fast drag that skips cells takes side steps (the
  bigger gap first) and stops at the first cell it may not enter.
- **Levels**: 10 per size, 5 × 5 (4-5 pairs), 6 × 6 (5-7), 7 × 7 (7-9), 8 × 8 (8-11), 9 × 9 (11-13), easiest
  first. Every level has exactly one answer. Prev / Next and the size menu pick a level; a solved level has
  a tick (`og.dotlanes.done.v1`). The size menu opens the last level played at that size, else the first
  not solved.
- **Old saves** (before v1.58 there were 30 a size, ids `L0`-`L149`): `DotLanes.migrate()` runs once
  (`lv: 2` in the settings marks it). Solved ticks and last-played levels keep only the 10 kept levels, under
  their new numbers (`DotLanes.OLD[j]` is level j's old index). A game on a dropped level is cleared and the
  size menu opens that size's first unsolved level, with a short note.
- **One answer**: `DotLanes.solve()` counts answers (stops at 2). It grows lanes from either end, always the
  end with the fewest ways on, and drops a branch when an empty cell has fewer than two ways in, a pair's
  ends can no longer meet, or an empty area touches no pair at both ends. `tests/logic-dotlanes.test.js`
  checks it against brute force on 300 small boards.
- **Making a board**: `DotLanes.make(n, seed)` joins single cells into lanes end to end at random (shortest
  first) until there are the size's least pairs, then while `solve()` finds a second answer it cuts a lane
  in two where the answers differ (one more pair). Lanes are 3 cells or more. `tools/dotlanes-levels.js`
  writes `dotlanes-levels.js` from it (60 boards per size, the 10 with the most solver steps, the same boards as the hardest 10 of the old 30). Each level is
  a string of `n × n` letters: the answer, a letter per cell (a = pair 1), upper case on the dots
  (3.2 KB for all 50). Rewriting the file changes what level numbers show (the test pins a hash).
- **Daily**: a 7 × 7 board made in the page from the local date (`D<yyyymmdd>`, FNV hash), about 20 ms.
  Do not change `mulberry32` or `make()`: the Daily would differ between versions (one is pinned).
- **Hint** (H): the first pair (cycling with each hint) whose lane is not its answer lane gets it; lanes in
  its way are cut back to before the shared cell. Undo takes a hint back too.
- **Undo** (U, up to 60 steps) and **Reset** (clears every lane; Undo brings them back).
- **Timer** (on by default; the Timer button hides it), Pause (also when hidden), save in `og.dotlanes.v1`
  (`{ id, label, daily, lanes, undo, elapsed, moves, hints, over, paused }`; `lanes[p]` is the cells of pair
  p's lane from the dot it started on), reopens paused; a broken save is dropped. Settings
  `og.dotlanes.settings.v1` (`{ size, last: { <n>: level }, timer, lv }`). Stats: played, solved, streak,
  best time per size (`s5` ... `s9`) and for the Daily (`daily`), hints used. Leaving a board with lines on
  it for another counts as a loss, as in the other puzzles.
- Keys: arrows move the cursor; Space or Enter picks up the dot or lane cell under it, arrows then draw,
  Space or Enter puts it down (reaching the twin does too). U undo, H hint, P pause, Esc resume.

## Files

```
games/dotlanes/         index.html, dotlanes.css, dotlanes.js (solver, maker, levels, daily, lanes, hint), dotlanes-levels.js, dotlanes-ui.js
tools/dotlanes-levels.js  writes dotlanes-levels.js (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-dotlanes.test.js   # neighbours, solver vs brute force (300 boards), 50 levels one answer each + pin, old saves move, make/daily seeding + pin, lane rules, fill check, hint, broken saves, size, daily timing
# Dot Lanes: menu card (Categories), draw / shorten / cut / no crossing / restart, Undo, Reset, Hint, save + reload paused, pause, win + tick + Next, all joined with cells left, size menu, daily + ?daily, timer, keys, 390 + 320 fit, dark, 0 outside requests, offline:
NODE_PATH=/path/to/node_modules E2E_PORT=8683 node tests/e2e-dotlanes.js <outDir> [shotsDir]
```
