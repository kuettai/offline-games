# Car Park

Slide the cars and trucks to get the red car out of a 6 × 6 car park; 200 levels in 4 bands, a Daily, par and stars, Undo, Reset, Hint.

Folder `games/carpark/`, menu group **Quick play**. Back to the [main README](../../README.md).

## How to play and rules

Our own code, drawings and levels. The idea is the old sliding-block "get the red car out" puzzle; no code,
art, levels or names were copied. The name was checked (v1.51.0): "Car Park" is a plain phrase that many such games share
(*Car Park Puzzle*, *Car Parking Game for Kids*); no app found is titled just "Car Park", so it is kept.

- **Lot**: 6 × 6 squares, walls all round with a gap on the right of row 3. Cars are 2 long, trucks 3 long.
  The red car (with a white arrow) lies across row 3.
- **Moves**: a car slides only along its own line (across: left and right; up-down: up and down), as far as the
  way is clear. One slide is one move, however far. Sliding the same car again right away is still the same move,
  and sliding it back to where it was takes the move away.
- **Win**: the red car reaches the gap (its left end on column 5) and drives out.
- **Input**: drag a car; or tap a car (pencil outline), then tap a square on its line: it slides there, or as far
  as it can. Tap it again to let go. Keys on the lot: Space / Enter picks the next car, arrows slide it one square,
  Esc lets go. U undo, R reset, H hint, P pause.
- **Par** = the fewest moves, from the solver (`CarPark.solve`, breadth-first over every position). 3 stars at par,
  2 stars up to `twoStar(par)` = par + max(2, round(0.4 × par)), 1 star for any finish. A Hint means 2 stars at most.
- **Hint**: the solver's next move from where you are (that car dashed, a dashed spot where it goes, "N moves to go").
- **Undo**: as many as you like. **Reset**: every car back to the start (hints used still count).
- **Levels** (`levels.js`): 200, 50 a band by par: Easy 3-8 (the levels: 4-8), Medium 9-15, Hard 16-23, Expert 24+ (up to 49), easiest first.
  Each is 36 letters (row by row, `.` empty, `A` red) and its par: 38 bytes a level. NEVER reorder or change them
  once shipped: saves and stars use the level number.
- **Daily**: `D-yymmdd`, drawn by `CarPark.generate(seed, 10, 22)` from the date (random lots until one has a
  position 10-22 moves from out; the farthest such position). Same date, same lot for everyone. NEVER change the
  draw once shipped (a test pins D-261208).
- **Save**: `og.carpark.v1` after every move (level id, moves, hints, time); a game in progress opens paused; the
  menu's Continue shows it. Last level played: `og.carpark.set.v1`. Best per level (fewest moves, most stars):
  `og.carpark.best.v1` as `{ L12: { m, s } }`. Stats `carpark`: lots cleared, streaks, best time per band and Daily,
  stars won, hints used, Daily lots.

## Making the levels

```sh
node tools/carpark/build.js --climbs 200     # writes games/carpark/levels.js (about 12 min, one thread)
```

Each climb starts from a seeded random lot and changes it one car at a time (take one out, put one in, or both),
keeping a change when the hardest position it can reach (`CarPark.reach`) is at least as hard. Each climb gives at
most one level a band (`CarPark.pick`: the farthest position in the band, cars the shortest way never moves taken
out when that keeps the par, at least 4 cars in play). Then 50 a band, spread over the band's pars.

## Files

```
games/carpark/          index.html, carpark.css, levels.js (the 200 levels), carpark.js (rules: boards, moves, solver, generator, Daily, stars, save),
                        carpark-ui.js (SVG lot, drag and taps, picker, save, Pause)
tools/carpark/build.js  writes levels.js (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-carpark.test.js   # boards, moves and the same-car rule, solver par, all 200 levels solvable at par and in band, Daily draw (pinned), Hint, stars, save/load
# play through: drag, tap-then-tap, Undo, Reset, Hint, wins (3 and 2 stars), Pause, reload, Exit + Continue, Levels, keys, Daily, ?daily, 390 + 320 px, 0 outside requests, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8600-8624 node tests/e2e-carpark.js <outDir> [shotsDir]
```
