# Pip Swap

A swap-and-match level puzzle (Quick play). Swap two sewing buttons side by side to make 3 or more in a line.
Lines of 4, 5 and L or T shapes make special pieces. Buttons fall, new ones drop in, and falling lines clear too.
Each level has a goal and a set number of moves. Design: `offline-apps-design/match3-game/README.md` (every star pick).

Light mode only, like Pip Climb and Bug Path (`<html data-theme-only="light">`): an art-led game keeps one palette.

## Files

| File | What |
|---|---|
| `pipswap.js` | The engine (`window.PipSwap`, also `require` in Node): board, swaps, lines, specials, combos, gravity, goals, shuffle, the greedy bot and hint, Daily, save checks. No drawing. |
| `levels.js` | The 40 levels (`window.PipSwapLevels`): 8 rows of text, goals, moves `m`, star marks `s` |
| `ps-art.js` | Canvas art (`window.PSArt`): buttons (colour + shape + holes), Zip, Snap, Spool, felt, lint, knot, thimble, the cloth |
| `pipswap-ui.js` | Map, play screen, the role="grid" over the canvas, the step player (motion), end panel, How to play, save, stats |
| `pipswap.css` | Layout for 390 x 844, 320 x 568 and 844 x 390 |
| `tools/pipswap-sim.js` | (not shipped) the bot plays every level; `--write` sets moves and star marks |

## Rules

- Board up to 8 x 8. Level text: `#` square, `.` hole, `f`/`F` felt (1/2 layers), `l`/`L` lint (1/2 layers), `k` knot, `K` knot on felt, `t` a thimble at the start.
- Kinds: World 1 (The Sewing Tin, 1-20) 5 kinds; World 2 (The Quilt Basket, 21-40) 6 kinds. Red round, yellow square,
  green flower, blue triangle, purple heart, brown star: each kind has its own colour, shape and holes.
- A swap must make a line, or be a combo (two specials, or a Spool with a button). Else it slides back, no move spent.
- Specials: 4 in a row: row Zip (clears its row); 4 in a column: column Zip; L or T: Snap (3 x 3); 5 in a line: Spool
  (no kind; swap it with a button: every button of that kind). Made on the swapped square, else where the lines cross, else the middle.
- Combos: Zip + Zip a cross; Zip + Snap 3 rows and 3 columns; Snap + Snap 5 x 5; Spool + Zip or Snap: every button of
  that kind turns into one and all fire; Spool + Spool the whole board.
- Score: 20 a button, times the chain step (x2 on the first falling match, x3 next).
- Felt: a clear (or a cut knot) on the square takes a layer. Lint: fills its square, nothing falls through it; new
  buttons appear under it; a match next to it or a blast on it takes a layer. Knot: cannot be swapped, still matches;
  its first match or blast cuts it and the button stays. Thimble: falls, never matches, leaves from the lowest square of
  its column; more drop in until the goal's count is made.
- Win: every goal met. Each move left becomes a Zip on a random button and fires (sewing finish). Stars: 1 for the
  goal, 2 and 3 at the level's score marks. Lose: moves run out. Again is free; a new seed each try.
- No swap left: the board shuffles (not knots or thimbles) until a swap works and no line is ready.
- Hint: after 5 s with no touch, the bot's swap glows in gold (Hints switch on the map). H says it in words.
- Daily: a level a day from the date (`PipSwap.daily(key)`): a cut shape, 1-2 goals, moves at the bot's 70% mark
  over 12 seeds. Streak of days won shows on the map.

## Levels and the sim

`node tools/pipswap-sim.js 200 --write`: the bot plays each level 200 seeds with up to 80 moves, then moves are set to
its win rate per band (1-10: 90%, 11-20: 70%, 21-40: 55%), and the marks from its scores with those moves (2 stars:
median, 3 stars: 85th). The table is in the build PR (`offline-apps-design/match3-game/build/PR.md`).

## Screen, motion and access

Map: two worlds of 20 levels on a tape measure, a Daily button, Hints and Effects, Play level N. Play: moves, goals,
the score bar with 3 star marks, the board, one live line. Motion follows `anim.html`: swap 0.36 s with a lift, match
swell and pop with bits, special made 0.5 s with a gold ring, falls with a small bounce, a Zip band, a shake on blasts,
Chain tags. Reduced motion or Effects off: each step lands at once; the words still say it.

The canvas is `aria-hidden`; a `role="grid"` of 64 cells sits over it. Each cell says what it holds ("Row 3, column 4:
red round button, on felt"). Arrow keys move, Space or Enter picks, an arrow then swaps, Esc drops it (Esc again: the
map). The header shows Back on the play screen and How to play (js/app.js `OGBack`), Exit on the map.

## Save

`og.pipswap.v1`: `{ v: 1, best: { n: { st, sc } }, days: { date: { st, sc } }, cur: <the game in play>, hint, tries }`.
`PipSwap.readSave` checks every part; another `v` starts fresh. Stats id `pipswap` (levels played and won, streak,
best chain, stars, Daily wins, leftover Zips).

## Tests

`tests/logic-pipswap.test.js` (rules, levels, bot rate, Daily, save) and `tests/e2e-pipswap.js` (touch, mouse, keys,
win, loss, Again, hint, 3 sizes, reduced motion, offline requests).
