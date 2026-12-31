# Pip Suds

A bubble shooter in a tiled bath (Quick play, light mode only). Soap bubbles in up to six colours hang from a
sponge bar. Aim the pump, shoot, match 3 or more of a colour to pop them; bubbles no longer joined to the sponge bar
drop. Shots that pop nothing bring the sponge bar down. Clear the wall before a bubble passes the red line.

Name: "Bubble Shooter" is a trademark (Ilyon Dynamics, from Absolutist), so the game has its own name. The words
"bubble shooter" are a search alias only. No terms from Puzzle Bobble / Bust-a-Move.

## Play

- **Aim**: press and drag on the board; the dotted line runs to the first wall bounce and a short stub after.
  Let go to shoot (above the pump only). Mouse: move to aim, click to shoot.
- **Bounce**: shots bounce off both side walls, any number of times.
- **Swap**: tap the small *next* bubble (or Swap, or S) to switch it with the one in the pump. Free.
- **Drop in**: dots under the score. A shot that pops nothing takes one off; at 0 the sponge bar comes down a row
  (Levels) or a new row pushes in from the top (Endless). A pop does not refill it.
- **Colour marks**: every colour has a white mark (red dot, orange ring, green triangle, blue square, purple star,
  pink heart), so colour is never the only cue.
- **Ghost**: levels 1-5 show a dashed ring where the shot will stick.
- Keys: Left / Right aim (Shift: 6 degrees), Space or Up shoots, S swaps, R restarts.

## Modes

- **Levels**: 30 fixed boards in 4 bands (Rinse 1-5, Lather 6-12, Scrub 13-20, Soak 21-30). A clear opens the next
  level. Stars by shots: 3 at par (start bubbles / 2.4) or fewer, 2 up to 1.5 x par, else 1.
- **Endless**: 5 rows of 4 colours; a new row every 6 misses; 5 colours from 1,500 points, 6 from 4,000.
  If the board is ever empty, 3 rows come in. Best score kept.

Score: 10 a popped bubble, 20 a dropped one, +50 for a drop of 5 or more, +200 for a clear.

## Files

| File | Job |
|---|---|
| `logic/grid.js` (`SudsGrid`) | Hex cells (8 / 7 across), neighbours, centres, flood fill, floating check, Endless row push. Pure. |
| `logic/shot.js` (`SudsShot`) | Shot path with wall bounces, touch test, snap to the nearest free joined cell, aim line. Pure. |
| `logic/game.js` (`PipSuds`) | Level maker (patterns, clumps, seeded), shoot / pop / drop / ceiling / win / lose, score, stars. Pure. |
| `data/levels.js` (`SudsLevels`) | The level table, bands and Endless settings. Data only. |
| `ui/art.js` | Bubble sprites, wall, sponge bar, line, pump, duck, suds. |
| `ui/fx.js` | Pop rings, falling drops, score floats, banner, shake. Off with Effects and reduced motion. |
| `ui/levels.js` | Start screen level grid. |
| `ui/play.js` | Screens, canvas loop, input, HUD, save (`og.pipsuds.v1`), end panel, Stats. |
| `css/pipsuds.css`, `css/levels.css` | Board page, start screen. |

Save `og.pipsuds.v1`: `{ v: 1, open, stars: { n }, best: { n }, endBest, cur }` (`cur` is the game in play; the page
reopens on it). Stats `pipsuds`: a Levels clear is a win (best = highest level cleared), past the line a loss; an
Endless end records its score.

## Tests and sims

- `node --test tests/logic-pipsuds.test.js`
- `node tests/e2e-pipsuds.js [outDir] [shotsDir]`
- `node tools/pipsuds-sim.js [runs] [from-to]` and `node tools/pipsuds-sim.js [runs] --endless`: the human-like bot
  (about 3 degrees of aim error, 5 on a bank shot, sees a bank shot 25% of turns, 12% so-so picks, no look-ahead).
