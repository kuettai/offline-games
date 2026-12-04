# Tile Crawler

A hex-board roguelite: one step a turn, beat foes by moving, see every blow coming, find the stairs down 8 floors; run codes, daily, a guided first floor.

Folder `games/tile/`, menu group **Adventure**. Back to the [main README](../../README.md).

## How to play and rules

A hex-board roguelite for one player (v1.18.0). Our own rules, names and drawings.

- **Board**: hexes of radius 4 (61 tiles). Pits (only Jump gets over), rocks (block
  walking, arrows and javelins), the stairs (a thick ink hex). 8 floors; floor 8 has no
  stairs and the Keeper instead.
- **Turn**: you act once (step to a tile next to you, Jump, Toss or Shove), then every
  foe acts. Foes act in a fixed order: bombs tick (a bomb at 0 blows up its 7 tiles,
  foes too), then every foe that can reach you hits (all from where they stand), then
  the rest move. You have 4 hearts.
- **Fight by moving**: **sweep** = step from a tile next to a foe to another tile next
  to it; **charge** = step straight at a foe 2 tiles away. Both beat it at once.
- **Foes**: Brute (hits the 6 tiles around it, walks to you), Archer (a straight line
  2-6 tiles; only rocks stop it; keeps about 3 away), Sapper (throws a bomb next to
  you, fuse 2; rests 1 turn, so it can throw every turn; a bomb costs 2 hearts, since v1.20.0), Keeper (floor 8: hits around it, 3 blows, skips its turn
  after a blow, calls a Brute every 5 turns). Foes start 4+ tiles from you.
  Mixes per floor are in `MIXES` (2 foes on floor 1 up to 9 on floor 7).
- **Red tiles**: a tile is red (hatched, red edge) when ending your turn there gets you
  hit, from foes as they stand now. Tap a tile: the board shows what that step does
  ("Charge: kills", "−1 heart", "Stairs", "Safe"); tap it again to do it. The preview
  runs the real rules (`Tile.act`), so it is exact.
- **Taps at 320 px**: hexes are about 32 px. A tap goes to the nearest tile you can act
  on within one hex width of its centre, so each step has a target about twice the
  hex; a wrong first tap only previews. Keys: arrows pick, Enter goes, Esc clears, P pauses.
- **Skills**: Jump (jump 2, over pits and rocks; rests 4 turns), Toss (the javelin flies
  4 tiles, beats the first foe; walk over it to pick it up; into a pit it is gone for
  the floor), Shove (push a foe or bomb 1 tile; the foe skips its turn, into a pit it
  falls; rests 3 turns).
- **Stairs**: pick 1 of 3 gifts (Extra heart up to 6, Long Jump, Quick Jump, Shock Jump,
  Homing Javelin, Far Toss, Quick Shove), or heal 1. Then a ladder of the 8 floors and
  what the next one holds.
- **Score**: 100 a floor, 30 a foe, 50 a floor with no hit, 40 a floor in under 25 steps,
  300 for the Keeper.
- **Codes**: `P-` + 5 digits, Daily `P-yymmdd` (js/run.js). A floor is drawn from
  `Run.stream(Run.mix(seed, daily, 1, floor))`, gifts from `(seed, daily, 2, floor)`.
  A floor is redrawn until it is fair: stairs reachable and 6+ away, no foe can hit the
  start, 3+ safe first steps (tested over 500 codes x 8 floors). Foes choose by fixed
  rules, so the same code and the same taps give the same run. NEVER change `MIXES`,
  the draw order or the foe rules once shipped (tests pin P-30517 and P-261204).
- **Share / compare**: share text from `Run.shareText` (code, Won / Lost on floor N,
  points, time, steps, a depth bar); **Paste a result** for the same code fills
  **On this code** (`og.tile.results.v1`), once per result.
- **Guided floor**: the first run starts with a fixed practice floor (5 steps: tap to
  preview and step, sweep, charge, the Archer's line, the stairs). Foes sleep until their
  step; you cannot lose there. Skip any time; replay from How to play. Done is kept
  in `og.tile.guide.v1`.
- **Save**: `og.tile.v1` after every turn; the cover's Continue (and the menu's) resumes.
  Your runs (today's Daily, deepest floor, runs to the bottom): `og.tile.runs.v1`.
  Stats `tile`: runs, runs to the bottom, streaks, best score, floors, foes, daily runs.
- **Balance**: a one-move-deep bot (`Tile.botRun`) over 120 codes reaches floor 8 in
  95% and wins 83% (`tests/logic-tile.test.js` prints it). The bot sees every blow,
  as a careful player does; a first-time player will lose more.

## Files

```
games/tile/             index.html, tile.css, tile.js (rules: board, floors, foes, skills, gifts, score, guide, bot), tile-ui.js (screens, SVG board)
js/run.js               shared run codes (letter + 5 digits, Daily yymmdd), seeded hash, share text, pasted results, the On this code table
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-tile.test.js   # Tile Crawler: board, codes, same code = same run, 500 codes x 8 floors fair, sweep, charge, each foe's reach, bombs, Jump/Toss/Shove, Keeper, gifts, share/paste, guide, save, bot balance
# Tile Crawler: cover, guided floor (tap to preview, tap to step), wide hit area, red tiles, Charge preview, Jump/Toss/Shove, stairs gift + going down, reload + Continue, Pause, Exit, a lost run, share + paste, Same code again, guide replay + Skip, ?daily, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-tile.js /tmp/tile-out /tmp/tile-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
