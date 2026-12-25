# Pip Rails: Malaysia

A flip-and-draw rail game (v1.197.0). One card is flipped for the table; each player draws one stretch of track on
their own map. Four rounds, four lines, four pencil colours. The rules follow Next Station: Paris (Blue Orange Games);
the name, the map of Peninsular Malaysia, the shapes and all the art are our own.

Design and research: `offline-apps-design/next-station/DESIGN-malaysia.md`.

## Phones

No link between phones, no code. Every phone has the same fixed map.

| This phone is | What it does |
|---|---|
| Solo | flips its own cards and plays; the score gets a band (Paris's 6 bands) |
| Host: flip only | shuffles, flips and shows the card big; the 11 cards of the round; the goals; "Round 2 over · Pass pencils" |
| Host: flip + play | flips, and plays a map too; tap the card to show it big |
| Player | tap the card the host flipped (11 tiles, a used one greys out), then draw |

Each player picks a first pencil (Blue, Green, Orange, Purple). It sets the start stop of line 1; the next lines go
round Blue, Green, Orange, Purple. Two players may pick the same pencil.

## Rules (Paris)

- Cards: 6 Local (Durian, Ketupat, Wau, Bunga Raya, Jalan-Jalan, Simpang), 5 Express (the 4 shapes, Jalan-Jalan).
  The round ends after the 5th Express card (5 to 10 cards).
- A stretch: from an end of this round's line along a dotted link to the next stop with the card's shape. Landmarks
  and KL Sentral take any card. No loop, no link twice, no crossing (a flyover's two diagonals may cross).
  KL Sentral: in once and out once a line.
- Jalan-Jalan: any stop; to a landmark, one more stretch from it to any stop. Simpang: the next card may leave from
  any stop of the line.
- Line: districts x most stops in one district + 2 a landmark. Game: lines + flyovers (2 / 6) + junctions (2 / 5 / 9)
  + 10 a goal. Solo with goals: -10. Ties: best line.

## Settings

`og.piprails.settings.v1` `{ click: 'normal' | 'quick' }`: Normal (default) previews a stretch (dashed line, ring) and
places it on Confirm, a second tap on the stop, or Enter; a tap elsewhere or Esc cancels. Quick places it in one tap.
The game is saved in `og.piprails.v1` after every tap; bests in `og.piprails.best.v1`.

## Files

| File | Job |
|---|---|
| `data/map.js` | the map: districts, shapes, diagonals, landmarks, starts (tables) |
| `logic/map.js` | builds stops, links, flyovers and crossing conflicts; the cards |
| `logic/rules.js` | a sheet: legal moves, Simpang, Jalan-Jalan, round end, undo, save; the host deck |
| `logic/score.js` | line and game scores, the 5 goals, solo bands |
| `ui/*.js` | core (state, saves), mapview, setup, host, play, sheet (scores), main (wiring) |
| `css/*.css` | base, cards, map, screens |

Tests: `tests/logic-piprails.test.js`, `tests/e2e-piprails.js`. Balance: `tools/piprails-sim.js`.
