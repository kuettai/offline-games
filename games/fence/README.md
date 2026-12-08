# Hem In

Fence the runner in before it gets out: one fence a turn on an 11 × 11 hex board; board codes, daily, Easy and Hard, one Undo.

Folder `games/fence/`, menu group **Quick play**. Back to the [main README](../../README.md).

## How to play and rules

Our own code, rules text and drawings. The idea is the old "circle the runner" hex puzzle; the name was
checked (v1.45.0): "Fence In" was dropped, since a 2025 Steam game is called *Fenced In*.

- **Board**: 11 × 11 hexes, odd rows half a hex to the right (`Fence.nb`). The outer ring is the edge
  (shaded, dotted ring). The runner starts in the middle (row 5, column 5).
- **Turn**: tap an empty hex to fence it. Then the runner takes one step on a shortest way to the edge
  (`Fence.distances`: steps over open hexes to the nearest edge hex).
- **Win**: after your fence the runner has no open hex next to it. **Lose**: it steps onto an edge hex.
- **Easy**: 13 start fences. The runner takes any shortest step. Fenced in with no way out, it wanders.
- **Hard**: 9 start fences. Of the shortest steps it takes the one with the most shortest ways out
  (`ways`), so one fence cannot shut them all. Fenced in, it walks to the biggest open space.
- **Ties**: a seeded draw from `Run.mix(seed, level, 2, turn)`, so Undo, a reload and the same taps give the same game.
- **Codes**: `E-` (Easy) or `H-` (Hard) + 5 digits; Daily `E-yymmdd` / `H-yymmdd`. Start fences come from
  `Run.stream(Run.mix(seed, level, 1, try))`. A board is drawn again until it is fair: the middle has 3+ open
  sides, the runner has a way out, and the bot (`Fence.botPlay`, one move deep) fences it in. So every
  board can be won. About 1 in 5 Easy and 3 in 4 Hard first draws are drawn again (200 codes).
  NEVER change the draw, the tie draw or the runner rules once shipped (tests pin E-30517 and H-261208).
- **Undo**: once a game, while it is going: takes back your last fence and the runner's step.
- **Save**: `og.fence.v1` after every turn (code, start fences, your fences, Undo used, time); a game in
  progress opens paused; the menu's Continue shows it. Level: `og.fence.set.v1`. Fewest fences on a win,
  per level: `og.fence.best.v1`. Stats `fence`: played, won, streaks, best time per level, fences placed, daily boards.
- **Keys**: arrows move the focus hex, Enter fences it, U undo, N new, P pause.
- **Balance** (the bot, 150 codes a level, `tests/logic-fence.test.js`): wins every board, about 25 fences on
  Easy and 29 on Hard. On the same fences the Hard runner beats the bot more often than the Easy one.

## Files

```
games/fence/            index.html, fence.css, fence.js (rules: board, codes, runner, Undo, save, bot), fence-ui.js (SVG board, taps, save, Pause)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-fence.test.js   # codes, neighbours, same code = same board (pinned), shortest step, Hard ways, win, lose, Undo once, save/load, every board won by the bot
# play through: a fence + step, Undo once, Pause, reload, Exit + Continue, a win, a loss, Same board again, Hard, Daily, ?daily, a bad code, 390 + 320 px, 0 outside requests, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8600-8624 node tests/e2e-fence.js <outDir> [shotsDir]
```
