# Tiptoe Field

Find the hidden hazards on a square or hex field; every board is no-guess. Easy, Medium, Hard, codes, daily.

Folder `games/tiptoe/`, menu group **Number grids**. Back to the [main README](../../README.md).

The idea is the old public grid puzzle where numbers count hidden hazards. The code, art and name are our own.

## How to play and rules

`games/tiptoe/`: `tiptoe.js` (neighbours, the no-guess solver, boards, codes,
daily, open / chord / win), `tiptoe-ui.js` (play screen), `tiptoe.css`. It
borrows the status row, tools, pause cover, How to play and dialogs from `css/latin.css`.

- **Rules**: some cells hide a hazard. An open cell shows how many hazards touch it.
  Open every safe cell to win. Stepping on a hazard loses (Try again plays the same board).
- **Square** fields: 8 neighbours. **Hex** fields: 6 neighbours, pointy-top hexes, odd rows
  half a cell to the right.
- **Levels** (shown hazard share): Square Easy 9 × 9 / 10, Medium 12 × 14 / 32, Hard 14 × 20 / 58.
  Hex Easy 8 × 9 / 10, Medium 11 × 13 / 27, Hard 13 × 18 / 48. All fit 320 px with no zoom or pan
  (cells 22 px and up); the cell size also fits the screen height.
- **Start**: the ringed cell. It and all its neighbours are safe, so the first tap opens an area.
  A first tap anywhere else opens nothing and says so. The start is part of the board, so a code is
  the same board on every phone.
- **No guessing**: `Tiptoe.make()` places hazards from the seed, then `Tiptoe.solve()` plays the
  board from the start using only what a player sees (open numbers, the hazard total). Rules:
  (1) a number with all its hazards found frees the rest, a number with as many hidden cells as
  hazards left flags them; (2) two numbers that share cells; (3) every way the hazards can lie
  along each edge part (up to 28 cells), with the total count. If it cannot open every safe cell,
  the next attempt from the same seed is tried (median 1-3 tries, p95 under 6 ms here at Hard).
  `tests/logic-tiptoe.test.js` checks the solver against brute force on 300 small boards.
- **Play**: tap opens. Hold a cell (420 ms), right-click, or Flag mode marks a hazard. Tap an
  open number with all its flags to open the rest around it. Hazards left = hazards − flags.
- **Codes**: `W<level><6 for hex>-<nnnnn>`, like `WE-01234` or `WH6-00042` (W is used by no
  other game). Enter # takes `wh6 42`; `?p=` links open them, offline too. **Daily**: a seed from
  the local date (FNV hash), per level and shape. Do not change `mulberry32`, `make()` or the
  solver rules: shared codes would change (six are pinned).
- **Timer** (on by default; the Timer button hides it, time is still kept for bests), Pause
  (also when hidden), save in `og.tiptoe.v1` (`{ code, daily, cells, elapsed, moves, over, boom, paused }`,
  cells 0 hidden, 1 open, 2 flagged), reopens paused. Settings `og.tiptoe.settings.v1`
  (`{ level, hex, flag, timer }`). Stats: played, cleared, streak, best time per level and
  shape (`sE` ... `hH`), hex fields cleared.
- Keys: arrows move, Space or Enter opens, F flags, P pause, Esc resume.

## Files

```
games/tiptoe/           index.html, tiptoe.css, tiptoe.js (neighbours, solver, boards, codes, daily), tiptoe-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-tiptoe.test.js   # neighbours (square, hex), solver sound vs brute force, 120 seeds per level and shape no-guess, first tap safe, fit 320 px, codes + pins, daily, open/chord/win, save shape, timing
# Tiptoe Field: menu card, start ring, first tap, hold/right-click/Flag mode, chord, save + reload paused, pause, win, loss + Try again, codes, links, hex 6 neighbours on screen, daily, timer, keys, 390 + 320 fit, 0 outside requests, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-tiptoe.js /tmp/tiptoe-out [/tmp/tiptoe-shots]
```
