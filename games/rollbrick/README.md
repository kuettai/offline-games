# Roll Brick

Tip a 1 × 1 × 2 brick around a tile floor and stand it up on the hole. 60 levels, a Daily, Undo, Reset, par and stars.

Folder `games/rollbrick/`, menu group **Quick play**. Back to the [main README](../../README.md).

The idea is the old public "roll a block into the hole" puzzle. The code, levels, art and name are our
own. Name check (Dec 2026): no app or game is called exactly "Roll Brick". Near names are plain words for
other kinds of games (Brick Roll, a 2013 iOS maze game; Rolling Brick, a small itch.io dodge game), so the
name stays.

## How to play and rules

- **The brick** stands on one tile or lies on two. Swipe on the board, tap the on-screen pad (hold to tip again every 260 ms), or use the arrow
  keys / WASD to tip it one way. A standing brick lies down beside itself; a lying brick stands up past its
  end, or rolls on its side.
  The pad (`js/pad.js`, v1.315.0) replaced the old 4 arrow buttons; Undo and Reset sit under it.
- **Falls**: if any part of the brick is over a gap, it falls. The move does not count; **Undo** puts it
  back, **Reset** starts the level again.
- **Finish**: stand the brick up on the hole. Lying over it does not count.
- **Cracked tiles** (`F`) break under a standing brick (a fall). Lying on them is fine.
- **Switches** open a bridge with the same number (1 or 2), and each press toggles it: press again and it
  closes. A **round** switch works with any part of the brick; a **cross** switch needs the brick standing
  on it. Order inside one move: the brick lands (gap or closed bridge: fall; standing on a cracked tile:
  fall), then the switches under it work, then a bridge that just closed under it drops it.
- **Par** is the fewest moves (`RollBrick.solve`, a breadth-first search over place, pose and bridges).
  Stars: par or fewer 3, up to par + half par (rounded up) 2, else 1. The best stars and fewest moves
  per level are kept. Clearing a level opens the next.

## Levels

`tools/rollbrick-levels.js` writes `rollbrick-levels.js` (about 4 KB) once from fixed seeds:
10 levels per idea, one new idea at a time (`RollBrick.PLAN`): plain floor (pars 6-21), cracked tiles
(13-25), round switches (11-27), cross switches (13-30), two bridges (17-34), all at once (22-39). Each
band grows in size (5 × 4 up to 10 × 7) and par, easiest first. The first level of a band says what is
new on its start box.

`RollBrick.make(seed, spec)` builds one: islands split by gap columns, each gap with a 1-2 tile bridge and
its switch on the island before it; start on the first island, the hole on the last. A hill climb then
removes, adds and cracks tiles and moves the start, hole and switches, keeping a change when the par
goes up (or stays the same with fewer tiles). For cracked-tile levels the par must be longer than with
the cracks as plain floor. Tiles no brick can reach are removed and the board is cropped.

**Daily**: made from the local date (FNV of `rollbrick yyyy-mm-dd` picks the idea and seed), par 12-34,
about 40 ms to make (it tries seeds until one fits). The menu's Today chip opens it (`?daily`).

## Save and stats

`og.rollbrick.v1`: `{ v: 1, best: { <level>: stars }, moves: { <level>: fewest }, days: { <date>: stars },
cur: { lv: <n> | 'daily', day, path: 'RRDL…', t, falls }, at, paused }`. `RollBrick.readSave` checks
it and replays the path (a path that falls, wins or is locked is dropped; stars are kept). The game
reopens paused. Pause: the button, **P** or **Esc**, and on its own when the page is hidden or on Exit.

Stats: one record per level cleared (a fall is not a loss): levels cleared, streak, highest level,
moves, falls, Daily clears, and a stars chart.

**Reduced motion** (the phone setting): the brick jumps to its new place, does not drop on a fall, and
the board does not shake.

## Files

```
games/rollbrick/        index.html, rollbrick.css, rollbrick.js (rules, solver, maker, save),
                        rollbrick-levels.js (the 60 levels), rollbrick-ui.js (canvas, input, flow)
tools/rollbrick-levels.js  writes rollbrick-levels.js (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-rollbrick.test.js  # tipping, falls, hole, cracked tiles, switches + bridges, solver vs a plain search, 60 levels in par, Daily, stars, save/load, menu + precache + size
# Categories card, play by arrows / keys / swipes, fall + Undo, Reset, switch + bridge, pause + reload, levels, Daily, reduced motion, Exit, 390/320 px, dark, offline, 0 outside requests:
NODE_PATH=/path/to/node_modules E2E_PORTS=8675-8699 node tests/e2e-rollbrick.js /tmp/rollbrick-out
```
