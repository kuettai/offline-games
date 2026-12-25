# Pip Rails: Malaysia

A flip-and-draw rail game (v1.197.0; v1.199.0: the Paris gaps map, 1-stop corners, Library, tap-to-see score rows; v1.201.1: cards left, faded past lines, every start reaches all 4 shapes, teal flyover badges with a hop). One card is flipped for the table; each player draws one stretch of track on
their own map. Four rounds, four lines, four pencil colours. The rules follow Next Station: Paris (Blue Orange Games);
the name, the map of Peninsular Malaysia, the shapes and all the art are our own.

Design and research: `offline-apps-design/next-station/DESIGN-malaysia.md`.

## Phones

No link between phones, no code. Every phone has the same fixed map.

| This phone is | What it does |
|---|---|
| Solo | flips its own cards and plays; the score gets a band (Paris's 6 bands); "10 left · Express 1 / 5" under the card opens a tray of the 11 cards (flipped ones ticked) over the map |
| Host: flip only | shuffles, flips and shows the card big; the 11 cards of the round; the goals; "Round 2 over · Pass pencils" |
| Host: flip + play | flips, and plays a map too; tap the card to show it big; the same cards-left count and tray as Solo |
| Player | tap the card the host flipped (11 tiles, a used one greys out), then draw |

Each player picks a first pencil (Blue, Green, Orange, Purple). It sets the start stop of line 1; the next lines go
round Blue, Green, Orange, Purple. Two players may pick the same pencil.

## Rules (Paris)

- Cards: 6 Local (Durian, Ketupat, Wau, Bunga Raya, Jalan-Jalan, Simpang), 5 Express (the 4 shapes, Jalan-Jalan).
  The round ends after the 5th Express card (5 to 10 cards).
- The map (v1.199.0, map 2): 10 x 10 points, 52 stops + KL Sentral, 33 gaps and 11 sea points (44 empty, Paris's
  density on our own layout). Each corner district is one stop (Langkawi Ketupat, Kota Bharu Wau, Melaka Bunga Raya,
  Johor Bahru Durian). Every start stop reaches a stop of each of the 4 shapes (or a landmark) on its first stretch
  (tests/logic-piprails.test.js). 8 flyovers: 4 in a cell (its two diagonals may cross), 4 on a gap (the two guides through it).
- A stretch: from an end of this round's line along a dotted guide, in a straight line, to the next stop with the
  card's shape, straight through any gaps (sea stops a guide). Landmarks and KL Sentral take any card. No loop, no link
  twice, no crossing, at a gap too (flyovers excepted). KL Sentral: in once and out once a line.
- Jalan-Jalan (Paris Free Entry / Guided Tour): any stop; or to a landmark, then one more stretch from it to any stop
  (optional). Simpang: the next card may leave from any stop of the line.
- Line: districts x most stops in one district + 2 a landmark. Game: lines + flyovers (2 / 6) + junctions (2 / 5 / 9)
  + 10 a goal. Solo with goals: -10. Ties: best line.

Flyovers are teal bridge badges (a pill, not a round stop). A flyover used both ways draws the later track hopping over
the other (shadow, white gap; a short pop when placed); a Normal Click preview over one shows a 'Flyover' tag.

Lines from earlier rounds draw at 80% opacity; this round's line is full. A score highlight shows its lines full and
dims the rest.

## Settings

`og.piprails.settings.v1` `{ click: 'normal' | 'quick' }`: Normal (default) previews a stretch (dashed line, ring) and
places it on Confirm, a second tap on the stop, or Enter; a tap elsewhere or Esc cancels. Quick places it in one tap.
The game is saved in `og.piprails.v1` after every tap; bests in `og.piprails.best.v1`. A sheet carries `map: 2`; a game
saved on the v1.197.0 map (no `map`) is cleared on load and the home screen says "The map was updated" (a flip-only host
game has no map and goes on).

## Score highlight

Every row of the round-end and final score is a button (`aria-pressed`): it shows on a map what earned it, and says it
in words under the map (`aria-live`); a second tap clears. `R.highlight(sheet, row)` (logic/score.js) gives the data:
a line's districts, its top district and count, its landmarks; junction stops with their line counts; flyovers used;
each goal's parts.

## Files

| File | Job |
|---|---|
| `data/map.js` | the map: districts, shapes and gaps, diagonal guides, gap flyovers, landmarks, starts (tables) |
| `logic/map.js` | builds stops, links (straight through gaps), flyovers and crossing conflicts; the cards |
| `logic/rules.js` | a sheet: legal moves, Simpang, Jalan-Jalan, round end, undo, save; the host deck |
| `logic/score.js` | line and game scores, the 5 goals, solo bands, the score highlight data |
| `ui/*.js` | core (state, saves), mapview, setup, host, play, sheet (scores), library (the icon key), main (wiring) |
| `css/*.css` | base, cards, map, screens |

Tests: `tests/logic-piprails.test.js`, `tests/e2e-piprails.js`. Balance: `tools/piprails-sim.js`.
