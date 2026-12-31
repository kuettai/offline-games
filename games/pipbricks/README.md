# Pip Bricks

A brick breaker: drag the bat, bounce Pip the ball, break the toy blocks. Two modes: 30 Levels with stars, and
Rising (endless: new rows slide down). Six power-ups. Light mode only (art-led).

Folder `games/pipbricks/`, menu group **Quick play**. Back to the [main README](../../README.md).

## Name

Our own name, code, art and levels. The genre is the classic ball-and-paddle brick game. "Paddle Breaker" (the working
title) is already the title of other games (an itch.io game, the Offgrid site's game, the app "Alien Paddle Breaker"),
so the game is **Pip Bricks**. Brick Breaker, Paddle Breaker, Breakout, Arkanoid and DX-Ball are search aliases only.

## How to play and rules

- **Board**: 320 × 480 units, 10 columns of blocks. The bat slides along the bottom; Pip waits on it at the start
  and after a lost ball.
- **Controls**: drag anywhere on the board, the bat follows your finger's x; a tap launches. Mouse: move to steer,
  click to launch. Keys: Left / Right (or A / D), Space launches, P pauses, Esc resumes.
- **Bounce**: off the bat, the angle depends on where Pip lands (centre = straight up, edge = 60°). Never flatter than
  22° from the horizontal, so no endless side-to-side loops; a ball that hits nothing for 10 s gets a small nudge.
  Each bat hit speeds Pip up 1.2%, up to the level's cap.
- **Blocks**: `1`-`3` hits (dice pips show the hits left), **gift** (a bow: 1 hit, always drops a power-up),
  **steel** (rivets: never breaks, not needed to clear). 10 points a hit-point of the block.
- **Power-ups** (12% from a plain block, at most 2 falling): Wide (bat 1.5× for 15 s), Triple (2 more balls), Slow
  (balls at 68% for 10 s), Catch (Pip sticks to the bat; tap to launch; 15 s), Fire (through blocks for 6 s), Life
  (+1, up to 5). A lost life ends every power-up.
- **Levels**: 3 lives. Clear every breakable block; +50 a life left. Stars: 3 with no life lost, 2 with one, else 1.
  Clear a level to open the next. Ball speed and bat width change slowly from level 1 (slow ball, wide bat, plain
  blocks only for 1-3) to 30 (`PipBricks.tune`).
- **Rising**: 3 lives, 4 rows to start; a new row slides in every 8.5 s while Pip is in play (not while it waits on
  the bat), 2.5% sooner each time (3.6 s at least). Later rows hold more tough blocks. A block reaching the red line,
  or the last life lost, ends the run. Best score is kept.

## Files

| File | Job |
|---|---|
| `index.html` | Markup only. |
| `logic/engine.js` | Rules (pure, node-tested): world, step, collisions, blocks, power-ups, Rising rows, score, save. |
| `data/levels.js` | The 30 levels as rows of 10 chars. |
| `ui/art.js` | Drawings: sky, blocks, bat, Pip, tokens, the red line. |
| `ui/fx.js` | Shards, rings, power-up words, the red edge, confetti, a small shake. Off with Effects or reduced motion. |
| `ui/play.js` | The play screen: loop, input, panels, modes, level grid, save, Stats. |
| `css/pipbricks.css` | Styles. |

Save `og.pipbricks.v1`: `{ v: 1, mode, at, best: { level: stars }, top, rise, cur }` (`cur` is a paused world; Home's
Continue reads it). Stats `pipbricks`: Levels = a win a level cleared (best = highest level), a loss when out of
lives; Rising = an `end` with its score. Linked games: Quick page, stamp.

## Tests and tuning

- `tests/logic-pipbricks.test.js`: levels, collisions, bat angles, hits and steel, lives, stars, each power-up,
  gift drops, Rising rows and the red line, same seed = same game, saves, bot ease.
- `tests/e2e-pipbricks.js`: menu card, Start, tap, drag, keys, a break, Pause / P, reload + Continue, a clear (stars,
  Stats, next level), a loss, Rising, 390 and 320 px, offline, 0 outside requests.
- `tools/pipbricks-bot.js`: a human-like bot (late reactions 0.12-0.24 s, a finger-speed bat, landing guess errors that
  grow with distance and wall bounces, short lapses, sometimes angles a shot). `tools/pipbricks-sim.js` plays each
  level: `node tools/pipbricks-sim.js --n 20 --skill 0.5`, `--rise` for Rising.
