# Cat Naps

One sleeping cat in every row, every column and every coloured patch, and no two cats touch, not even at a corner.
Easy 5 × 5, Medium 7 × 7, Hard 9 × 9; board codes, daily, 3 hearts, Hint with a reason.

Folder `games/catnaps/`, menu group **Number grids**. Back to the [main README](../../README.md).

## How to play and rules

Our own code, name, rules text, cat drawings and boards. The idea is the region-placement puzzle known as
Star Battle (one star) or LinkedIn Queens, also played as cat apps such as *Meowdoku*; nothing is taken from those apps.

- **Board**: n × n cells cut into n patches (each in one piece). Put n cats: one a row, one a column, one a patch.
  No two cats touch, sides or corners.
- **Taps**: tap a cell for an X, tap it again to clear; a tap on a cat clears it too. Double-tap a cell, or press and
  hold for about half a second, to place a cat. Cells a cat already rules out (its row, column, patch and the
  8 around it) show a small dot. Keys: arrows move the focus, X, C, Space / Enter (the tap rule), Delete, H hint,
  N new, P pause.
- **Hearts**: a cat on a cell that is not in the answer costs a heart, and the cell keeps a red X (it cannot be
  changed). 3 hearts a board; the third mistake loses. An X on an answer cell costs nothing, and you can tap it off
  (a Hint also takes it off).
- **Win**: all n cats placed (every placed cat is right, so n cats = solved).
- **Hint** (`CatNaps.hint`): first an X on a cell the answer needs (taken off); else the next logical step, played
  and explained: (1) a row, column or patch with one cell left gets its cat; (2) k patches that fit only in k rows
  (columns) rule out the rest of those rows, and k rows (columns) that fit only in k patches rule out the rest of
  those patches (k ≤ 4); (3) a cat here would leave some row, column or patch with no room. Hints never cost a heart.
- **Clear X** takes off your Xs; red ones stay.
- **Codes**: `E-` / `M-` / `H-` + 5 digits; Daily `E-yymmdd` (and M-, H-). A board is drawn from
  `Run.stream(Run.mix(seed, level, 1, try))`: cats one a row and column, never touching; patches grown from the cats
  one cell at a time; then border cells move between patches (never a cat's cell, never cutting a patch) while that
  does not add answers, until one answer is left. A try is kept only when the solver (`CatNaps.count`) finds exactly
  one answer and the logical steps (`CatNaps.logicSolve`) reach it with no guessing. NEVER change the draw once
  shipped (tests pin E-30517 and H-261231). Time to draw (node, 40 codes): Easy ~1 ms, Medium ~3 ms, Hard ~50 ms
  (worst ~200 ms).
- **Save**: `og.catnaps.v1` after every tap (code, marks, red Xs, mistakes, hints, taps, time); a game in progress opens
  paused; the menu's Continue shows it. Level: `og.catnaps.set.v1`. Fastest win per level: `og.catnaps.best.v1`.
  Stats `catnaps`: played, solved, streaks, best time per level, hints, mistakes, daily boards.

## Files

```
games/catnaps/   index.html
  logic/catnaps.js   rules: codes, clashes, solver, logical steps, board draw, taps, hearts, hints, save (no DOM)
  ui/art.js          the sleeping cat, X, dot and heart drawings
  ui/play.js         the page: SVG board, taps, keys, Pause, save, Stats
  css/catnaps.css    patch colours (light and dark), board, tools
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-catnaps.test.js   # codes, rule clashes, solver counts, same code = same board (pinned), one answer + no guessing on 260 boards, steps always right, tap X clear, cat clear, double-tap cat, hearts, lose, hints to a win, save/load
# play through: menu card, code, X / clear, double-tap cat, long press, a wrong cat, Hint, Clear X, keys, Pause, reload, Exit + Continue, a win, a loss, Same board again, Medium, Hard, Daily, ?daily, a bad code, 390 + 320 px, 0 outside requests, offline, no errors:
NODE_PATH=/path/to/node_modules E2E_PORTS=8600-8624 node tests/e2e-catnaps.js <outDir> [shotsDir]
```
