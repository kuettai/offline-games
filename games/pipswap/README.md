# Pip Swap

A swap-and-match level puzzle (Quick play). Swap two sewing buttons side by side to make 3 or more in a line.
Lines of 4, 5 and L or T shapes make special pieces. Buttons fall, new ones drop in, and falling lines clear too.
Each level has a goal and a set number of moves. Design: `offline-apps-design/match3-game/README.md` (every star pick);
v1.181.0 worlds 3 and 4, swipe to fire, moves-left stars: `offline-apps-design/match3-game/world3/PR.md`.
v1.198.0 tiers (10 easy, 5 medium, 5 hard a world) and 14 bosses: `offline-apps-design/match3-game/tiers/PR.md`.

Light mode only, like Pip Climb and Bug Path (`<html data-theme-only="light">`): an art-led game keeps one palette.

## Files

| File | What |
|---|---|
| `pipswap.js` | The engine (`window.PipSwap`, also `require` in Node): board, swaps, lines, specials, combos, goals, blockers, shuffle, the bot (best swap, or human-like) and hint, worlds, Daily, save checks. No drawing. |
| `ps-fall.js` | The refill (`window.PSFall`, also `require` in Node), v1.184.0: straight falls, eyes, diagonal slides, new buttons only at column tops. No drawing. |
| `levels.js` | The 140 levels and 14 bosses (`window.PipSwapLevels`) in play order, 22 a world; `n` is the level's id (its stars are saved by it): 8 rows of text, goals, moves `m`, moves-left star marks `s`, `tip`, `bob`, `eyes`, `thread`, `cushion`, `hs`; bosses `boss`, `fixed`, `belt`, `moth`, `lid` |
| `ps-tiers.js` | v1.198.0 worlds, tiers, what is open, labels and the save (`readSave`, v 1 -> v 2) as an `(E, HK)` plug-in |
| `ps-belt.js`, `ps-moth.js`, `ps-lid.js` | v1.198.0 boss tricks (rules only, `(E, HK)` plug-ins): belts that turn, moths (holes that walk), glass lids |
| `ps-boss-ui.js`, `tiers.css` | The bosses on screen (`window.PSBossUI`): moth, belt arrows, lid glass, labels, steps; tier rings, the boss branch, card, play look and win panel |
| `ps-thread.js`, `ps-needle.js`, `ps-indigo.js` | v1.193.0 level types (rules only, also `require` in Node; each a function `(E, HK)` that plugs into the engine's hooks `PipSwap.HK`): thread paths, needle walk, indigo cloth and combo orders |
| `ps-types-ui.js` | Their art and words on screen (`window.PSTypesUI`): needle, pincushion, indigo, pin, form, thread path; goal chips, square labels, step looks, world cards |
| `ps-art.js` | Canvas art (`window.PSArt`): buttons (colour + shape + holes), Zip, Snap, Spool, felt, lint, knot, double knot, mildew, bobbin, needle eye, thimble, the cloth |
| `ui/core.js` ... `ui/panels.js` | The screens (v1.193.1, split from `pipswap-ui.js` by screen; one namespace `window.PipSwapUI`, changing values as `ui.S`, `ui.busy`, `ui.cell`): `core` the state, save, goal words, starting, the goals and stars over the board; `map` Worlds carousel, a world's road and the level card; `board` the board's size and the role="grid" over the canvas (touch, mouse, keys), a move and its words; `steps` the step player (motion) and drawing; `panels` the hint, the end panel and starting the page |
| `ui/map-path.js` | Map v2: each world's road in px (pure, also `require`; `tests/logic-pipswap-map.test.js`): levels 1-15 on the world's own shape, the fork at 15, 16-20 down one side, the gate, Boss 1 and Boss 2 down the other; walks along it |
| `ui/map-art.js` | Map v2 drawings (`window.PipSwapMapArt`): each world's scene and set pieces, its road style, the boss road, Pip, the gate, the ambient bits |
| `ui/map-live.js` | Map v2 live layer (`window.PipSwapMapLive`): one frame loop for Pip's walk, the ambient bits and the fx (Pip lands, the gate opens); sleeps when still, hidden or off screen |
| `map.css` | Map v2 layers: scene, ambient, stages, Pip, fx; the gate and its tag |
| `items.js` | Items (v1.184.0, `window.PipSwapItems`, also `require`): the item table, the bag (`readBag`), use, Pip Farm mail. No drawing. |
| `items-ui.js` | The item buttons by the goals, the level card's Bag line, Use on the Out of moves panel, the mail toast (`PSItemsUI(ctx)`) |
| `items.css` | Item buttons, Bag line, Use button |
| `pipswap.css` | Layout for 390 x 844, 320 x 568 and 844 x 390 |
| `tools/pipswap-sim.js` | (not shipped) the human-like bot plays every level; `--write` sets moves and star marks by tier (`--json` / `--apply` to run worlds side by side) |
| `tools/pipswap-boss.js` | (not shipped) the boss solver: a beam search finds a winning line on the fixed board and drops (`tests/data/pipswap-boss-lines.json`); `--tune --write` sets a boss's moves for the human-like bot at about 22% |

## Worlds

v1.198.0: each world is 1-10 easy (each brings one new thing; its `tip` is the first line you read), 11-15 medium (odd
board shapes), 16-20 hard (2-3 goals, moves set kindly), and Boss 1 and Boss 2. Winning level 10 opens the next world;
the rest of a world stays open to finish later. Levels open in play order; both bosses open when level 15 is won.
Shown numbers follow play order (world w, place p: level 20(w-1) + p). A v1 save keeps every star by id, keeps every
level it had open (`open`), and gets a world's bosses when its old level 15 was won.

Bosses (`boss: 1 | 2`, `fixed: <seed>`): the same board and the same drops every try (new buttons come from their own
stream, `S.dr`, so the k-th drop is the same whatever the moves). Each has its own trick: The Spool Wheel (the outer
ring turns), Moth Holes (two moths walk the heart), The Windmill (a turning ring carries thimbles past a hole), The
Knotted Lid, The Mildew Moth, The Jar Lid, The Twisted Eyes (eyes that flip left to right), The Treadle (two rows turn
like a belt), The Turning Hoop (knots ride across the thread), Two Hoops, The Needle Maze (with a moth in the hall), The
Merry-go-round (needles ride a ring), The Stirring Pot (two rings turn opposite ways), The Last Pot (two lids).

| World | Ids | Kinds | New here | First level of each (id) |
|---|---|---|---|---|
| 1 The Sewing Tin | 1-20 | 5 | lines of 3, Zip, Snap, Spool, felt | 3 Zip it, 4 Felt patch, 6 Snap it, 9 Spool it |
| 2 The Quilt Basket | 21-40 | 6 | 6 kinds, thimbles, lint, knots, combos | 21 The basket, 22 Thimble drop, 24 Lint, 25 Combo!, 26 Knots |
| 3 The Button Jar | 41-60 | 6 | orders, double knots, mildew | 41 Orders, 43 Double knots, 45 Mildew |
| 4 The Tailor’s Bench | 61-80 | 6 | bobbins, needle eyes | 61 Bobbins, 63 Needle eye |
| 5 The Embroidery Hoop | 81-100 | 6 | thread paths, mildew on a path | 81 First thread, 86 Damp path |
| 6 The Pincushion | 101-120 | 6 | needles, two needles | 101 Thread the needle, 110 Two needles |
| 7 The Dye Pot | 121-140 | 6 (5 on some) | indigo cloth, combo orders | 121 Indigo, 126 Sew a combo |

## Rules

- Board up to 8 x 8. Level text: `#` square, `.` hole, `f`/`F` felt (1/2 layers), `l`/`L` lint (1/2 layers), `k` knot,
  `K` knot on felt, `d` double knot, `t` a thimble, `m` mildew, `b` a bobbin, `z`/`v` row/column Zip, `s` Snap, `o` Spool
  at the start, `n` a needle, `y` indigo cloth. `eyes: [[r, c, r2, c2]]` needle eyes; `thread`, `cushion` below.
- Kinds: World 1 5 kinds; Worlds 2-7 6 kinds (a level can set `kinds`). Red round, yellow square, green flower, blue
  triangle, purple heart, brown star: each kind has its own colour, shape and holes.
- A swap must make a line, or be a combo (two specials, or a Spool with a button), or move a Zip or Snap (v1.181.0,
  swipe to fire: swapped with any button or a thimble, it fires on the square it lands on, line or not; one move). Else
  it slides back, no move spent. The hint, the bot, the no-swap shuffle check and the move count all treat it as a move.
- Specials: 4 in a row: row Zip (clears its row); 4 in a column: column Zip; L or T: Snap (3 x 3); 5 in a line: Spool
  (no kind; swap it with a button: every button of that kind). Made on the swapped square, else where the lines cross, else the middle.
- Combos: Zip + Zip a cross; Zip + Snap 3 rows and 3 columns; Snap + Snap 5 x 5; Spool + Zip or Snap: every button of
  that kind turns into one and all fire; Spool + Spool the whole board.
- Score: 20 a button, times the chain step (x2 on the first falling match, x3 next).
- Felt: a clear (or a cut knot) on the square takes a layer. It draws as a light patch with a near-black stitched
  edge (a second stitch on 2 layers), and a button on it draws 2 px smaller a side (`PSArt.feltScale`; draw only,
  taps still take the whole square), so felt shows round every colour (v1.205.2). Lint: fills its square, nothing falls through it; the
  squares under it fill by a slide from the side; a match next to it or a blast on it takes a layer. Knot: cannot be swapped, still matches;
  its first match or blast cuts it and the button stays. Thimble: falls, never matches, leaves from the lowest square of
  its column; more drop in until the goal's count is made.
- Orders (`make` goal, v1.181.0): make n Zips, Snaps or Spools (counted when made). Double knot: two knots, a match or
  blast cuts one at a time. Mildew: lint with one layer that grows: after a move that clears none, one patch spreads to
  a plain button next to it (the goal is all of it, the count grows with it). Bobbin: a button with a count (`bob`,
  default 10); each move takes 1 off; clear it (a match or blast) before 0, or the level is lost; more drop in until the
  goal's count. Needle eyes: a button at an eye's way in falls on into its way out, so buttons fall
  through to another column; an eye's way out drops in no new buttons of its own.
- Refill (v1.184.0, the Candy Crush way, `ps-fall.js`): new buttons drop in only at a column's top square (no square
  above it in its column, not an eye's way out). Holes and lint stop a straight fall. When nothing more falls straight,
  a button slides one square down-left or down-right into an empty square, rows top to bottom; the side tried first
  starts from the move count's parity and swaps after every slide, so neither side is favoured. Repeat until still.
  A square nothing can reach yet (under a full row of lint) gets a new button in place: no square stays empty.
  1.10 Hourglass fills its bottom through the 2-wide neck; 1.17 Two islands feeds its right side through 3 eyes from
  the foot of the left columns.
- Thread paths (v1.193.0, `ps-thread.js`, World 5): `thread: [[[r, c], ...]]`, each path from a pin to a gold button
  form, edge to edge. After each move (and after mildew grows) the thread runs forward over every path square with no
  lint, mildew or knot; something that lands on a square it ran (mildew, a knotted button) pushes it back to the square
  before. Goal `thread`: every thread at its form. The board gets a half-square frame for the pins and forms.
- Needles (`ps-needle.js`, World 6): `n` in the rows, `cushion: [r, c]`. A needle never matches, is never cleared
  (blasts pass over it) and never falls; buttons stop on it as on lint and the squares under it fill by slides. Swap it
  with any plain button next to it (not a knot, bobbin, special, thimble or lint): one move, no line needed; the button
  can make a line where the needle was. On the cushion it is put away and the square fills. Goal `needle`: all of them.
  Their star marks are set by hand (`hs: 1`, the sim leaves them): 2 stars at 30% of the spare moves (moves minus
  the walk), 3 at 55%.
- Indigo cloth (`ps-indigo.js`, World 7): `y` in the rows. A blue button cleared on it by a line, or any blast on it,
  dyes it; other lines do nothing; dye never fades. Goal `dye`: every square. Combo orders: goal `combo` n (`c`: `any`
  or one combo such as `zip+snap`) counts the special + special swaps you make.
- Win: every goal met. Stars (v1.181.0) come from the moves left at that point: 1 for the goal, 2 and 3 with at least
  `s[0]` / `s[1]` moves left. Then each move left becomes a Zip on a random button and fires (sewing finish): score
  only, never stars. Lose: moves run out, or a bobbin hits 0. Again is free; a new seed each try.
- No swap left: the board shuffles (not knots or thimbles) until a swap works and no line is ready.
- Hint: after 5 s with no touch, a swap glows in gold (Hints switch on the map): a special + special combo when one is
  ready, else the bot's best swap. H says it in words ("A combo is ready! Hint: swap ...").
- Daily: a level a day from the date (`PipSwap.daily(key)`): a cut shape, 1-2 goals, moves at the human-like bot's 70%
  mark over 12 seeds, star marks from its moves left. Streak of days won shows on the map.

## Items (v1.184.0)

Design: `offline-apps-design/pipswap-items/` (README, mock, PR.md). `PipSwapItems.ITEMS` (`items.js`) is the item table, one row an item:
`id, name, short, about, when, mail, use(S)` (the art is `PSItemsUI.ART[id]` in `items-ui.js`). A new item is one more row.

| Item | Does | When | From |
|---|---|---|---|
| +3 Moves (`moves3`) | 3 more moves in this level | `play`: the button by the goals, any time; `out`: the Out of moves panel brings the level back | Pip Farm Trade, 100M pips, 1 a day |

- Levels only, never the Daily. A bobbin that ran out is not saved by moves. A win cannot use one.
- **Stars count from the level's own moves**: `PipSwap.starLeft(S)` = moves left minus moves items added (`S.bought`),
  never below 0. So the same play wins the same stars with or without +3 Moves (tested), and the stars under the moves
  never go up when one is used. Saved stars are never lowered; `lf` keeps the counted moves.
- Out of moves with an item that fits: "Use +3 Moves (n left)" comes first. The loss goes to Stats only when you leave
  the panel (Map, Again, Esc, Back) without using one. Shortcut: a reload on that panel drops the lost game with no loss
  counted, as before items; if that matters, keep the lost game in the save until it is settled.
- With none: the button is faded, a tap says "Get more in Pip Farm"; the level card says "Bag empty. Get +3 Moves in
  Pip Farm." The panel says so too.
- Pip Farm posts to `og.mail.v1` box `pipswap` (js/mail.js). Pip Swap takes it on open (`PipSwapItems.takeMail`),
  saves and shows a toast. Pip Farm never writes `og.pipswap.v1`.

## Levels and the sim

`node tools/pipswap-sim.js 200 --write`: a human-like bot (`PipSwap.HUMAN`: it sees 60% of the swaps, 85% of those with
a special, and 8% of moves takes any swap it sees; no look-ahead) plays each level 200 seeds with up to 80 moves. World 1
(1-20) is played by a first-time bot instead (`PipSwap.CASUAL`, v1.183.2: it sees 35% of the swaps, 60% with a special,
25% of moves takes any swap it sees, and adds up to 8 points of noise to each swap's value). Moves are set to its win
rate per band (a level with a `tip` or 1-10: 85%; 11-20: 75%; 21-80: 55%; Worlds 5-7: a world's levels 2-5 70%, the rest 55%), and never fewer than a collect goal needs at
1.5 of its kind a move (1.25 with 6 kinds; a test checks it, and that every goal colour drops near 1 in K). The star
marks come from the moves it had left in its wins with those moves (2 stars: the middle win, 3 stars: the top quarter,
`PipSwap.starMarks`). Tables: `offline-apps-design/match3-game/world3/PR.md`, World 1 in
`offline-apps-design/match3-game/w1-9-fix/PR.md`.

## Screen, motion and access

Map (v1.181.0, the Bug Path way): Worlds, a sideways carousel of 7 world cards in play order (art, stars x/60, a lock
and "Win World N to open"), a Daily button, Hints and Effects, Play level N. Tap a world: its scene (map v2,
`offline-apps-design/match3-game/map-v2/`): a sewing tin with a tape-measure snake, a quilt with a zig-zag stitch, a
button jar with a curling string, a tailor's bench with a chalk seam, a hoop with a spiral, a pincushion with a thread
looped round pins, a dye pot with a river. Quiet motion in each (thread wisps, lint, a rolling button, a swinging
needle, stitches, thimbles, dye bubbles). Levels sit on the road in tier rings; at 15 the road forks: 16-20 go on, and
the boss road runs through a gate (shut until 15 is won, then it opens once with gold sparks) to Boss 1 and Boss 2.
Pip stands on your last stage (save `map.at`) and walks the road to the one you tap (0.3-1.2 s), then the card opens;
a second tap or a tap on the scene skips it; Enter opens at once; reduced motion jumps. After a win Pip walks on to
the next level. Back to Worlds (header Back, Esc). Tap a level: a card with its goals,
moves and star marks ("2 stars: 4 left, 3 stars: 8 left") and Play. Play: moves with the stars still in reach under
them (one goes grey and a tag says so when the moves drop below its mark), goals, the score and the next star mark, the
board, one live line. Motion follows `anim.html`: swap 0.36 s with a lift, match
swell and pop with bits, special made 0.5 s with a gold ring, falls with a small bounce, a Zip band, a shake on blasts,
Chain tags. Reduced motion or Effects off: each step lands at once; the words still say it.

The canvas is `aria-hidden`; a `role="grid"` of 64 cells sits over it. Each cell says what it holds ("Row 3, column 4:
red round button, on felt"). Arrow keys move, Space or Enter picks, an arrow then swaps, Esc drops it (Esc again: the
map). The header shows Back on the play screen and How to play (js/app.js `OGBack`), Exit on the map.

## Save

`og.pipswap.v1`: `{ v: 1, best: { n: { st, sc, lf } }, days: { date: { st, sc, lf } }, cur: <the game in play>, hint, tries, items: { moves3: n } }`
(`items` from v1.184.0, read by `PipSwapItems.readBag`: 1-999 each, unknown ids dropped; a game in play keeps `bought`, the moves items added)
(`lf`: the most moves left in a win, from v1.181.0). Map v2 adds `map: { at: { world: id Pip stands on }, gate: { world: 1 } }`
(`gate`: that world's boss gate was seen open, so its sparks play once); an id from another world is dropped.
`PipSwap.readSave` checks every part; another `v` starts fresh.
Saves from before v1.181.0 keep the stars they won (stars are only ever raised), keep their unlocks (levels keep
their numbers; World 2 opens when 1-20 are won), and a game in play gets its level's moves-left marks
(`PipSwap.upgradeGame`). Stats id `pipswap` (levels played and won, streak,
best chain, stars, Daily wins, leftover Zips).

## Tests

`tests/logic-pipswap-items.test.js` (the item table, the bag in the save, +3 Moves in a level and on the Out of moves
panel, the stars rule on real levels, Pip Farm trade -> mailbox -> bag) and `tests/e2e-pipswap-items.js` (Pip Farm row ->
Pip Swap toast and bag -> level card -> use in a level -> Out of moves -> the Daily has none; 390, 320, 844 wide).
`tests/logic-pipswap.test.js` (rules, swipe to fire, combos, each blocker, levels and worlds, the human-like bot in its
band on every level, Daily, save and old saves) and `tests/e2e-pipswap.js` (Worlds and a world's road, the level card,
touch, mouse, keys, swipe-fire, a combo and its hint, World 3 and 4 boards, win, loss, Again, 3 sizes, reduced motion,
offline requests).
