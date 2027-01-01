# Pip Rails

A flip-and-draw rail game (v1.197.0; v1.199.0: the Paris gaps map, 1-stop corners, Library, tap-to-see score rows; v1.201.1: cards left, faded past lines, every start reaches all 4 shapes, teal flyover badges with a hop; v1.206.0: five maps, a big active-line chip, live bonus scores). One card is flipped for the table; each player draws one stretch of track on
their own map. Four rounds, four lines, four pencil colours. The rules follow Next Station: Paris (Blue Orange Games);
the name, the map of Peninsular Malaysia, the shapes and all the art are our own.

Design and research: `offline-apps-design/next-station/DESIGN-malaysia.md`.

## Pick where it connects from (v1.336.0)

The owner: when 2 ends of the line (or, after a Simpang, any stops of it) reach the same stop, the game picked the
source (`U.moveAt` took the source nearer the tap; keys and screen readers took the first). Now a tap on such a stop
asks: `R.fromChoices(S, to)` (logic/rules.js) lists one move a source; ui/play.js holds the pick (`pk`, never saved),
ui/mapview.js draws a pulsing ring and a number chip on each source with a dashed guide, ui/from.js paints the bar under
the map (a 44 px chip a source, Cancel), which stands in for Undo / Skip while it is open. A tap on a number or a chip:
Normal Click previews that stretch (Confirm places it), Quick Click places it. Cancel, Esc or a tap off the map change
nothing. Arrow keys step through the sources, Enter picks. One way to the stop: one tap, as before. `R.drawFrom(S, to,
from)` draws a chosen source. Tests: `tests/logic-piprails-from.test.js`, `tests/e2e-piprails-from.js` (a part of
`tests/e2e-piprails.js`). Design and mocks: `offline-apps-design/new-ideas/piprails-pick-from/`.

## Learn to play (gamer review RAIL-2)

A guided learner round (`logic/learn.js` steps, `ui/learn.js` bubble and ring, `css/learn.css`): Solo on Malaysia,
the purple pencil, three Local cards in a fixed order (Wau, Ketupat, Bunga Raya), 8 steps, each one bubble with one
thing to do ("Tap Flip to turn over a card.") and a ring on where to tap; it waits for the real tap (Normal Click's
preview included), follows Undo, and takes back a Skip. The end says "You're ready!" with the line score and **Play**
(Home, then New game, which asks first when a game is saved). Offered once on Home at a first open with no game
under way (`og.piprails.learn.v1`; never for `navigator.webdriver`); replay from **How to play** and the **Menu**.
The lesson game has `lesson: true` (`U.save` skips it) and `recorded: true` (no stats). Tests:
`tests/logic-piprails-learn.test.js`, `tests/e2e-piprails-learn.js` (a part of `tests/e2e-piprails.js`).

## Malaysia ver 4: the Paris board's balance (map check)

The owner's play-test of Malaysia found few ways into KL Sentral (11), starts without all 4 shapes one stretch away
(3 of 4) and 3 Wau in a row on row 0 with few ways out, while the deck has 2 Wau cards. Ver 4 (Day `my.js`, Night
`my-b.js`) lays the stop, landmark, flyover and start pattern of the Paris board (read from the owner's photo) on our
own districts and coast: Day turned and flipped (a photo point x, y goes to 9 - y, x), Night the other way (y, 9 - x);
6 stops that fell on the sea moved to land next to them; diagonals both ways in every cell (Paris); on Night one
landmark swapped with a stop next to a start (every Night start has a landmark one stretch away, the worlds' rule).
Numbers (Day / Night / Paris photo): 149 / 151 / 154 links, 5.5 / 5.58 / 5.69 links a stop, 12 / 12 / 12 hub exits,
every start 4 of 4 shapes one stretch away, no cluster. A saved game on ver 3 gets the "map was updated" note.

- `tools/piprails-mapcheck.js [--map id] [--file table.js] [--floor 12] [--json]`: a map's numbers (stops a shape,
  landmarks, flyovers, gaps, sea, links a stop, crossings, same-shape links, hub exits, each start's shapes one and two
  links away, landmarks a district) and 4 fails: a start without a stop of each shape one stretch away; a cluster (a
  shape stop where half its links or more go to its own shape, as many as the deck has cards of it: 2); hub exits under
  the floor (12); spread (v1.329.0): among the main districts, and among the corners, the most and fewest landmarks
  differ by more than 1 (a map rule's own landmarks, Banner Realms's 2 gates, do not count).
  Exit code 1 on a fail. Test: `tests/logic-piprails-mapcheck.test.js`. Drafts, the photo table and numbers:
  `offline-apps-design/next-station/malaysia-v4/`.
- `tools/piprails-sim.js` prints `deadPerGame` (shape cards with no move at all) and plays a draft table from
  `TABLE=<file.js>`.

## Every map passes the map check (world maps ver +1)

After Malaysia ver 4, the 10 world maps (Day and Night) were fixed to pass `tools/piprails-mapcheck.js` (12 hub exits,
all 4 shapes one stretch from every start, no cluster) with 2-7 small moves each, keeping every stop count, landmark,
flyover, coast and rule link: a cell gets both diagonals, two stops trade shapes, a stop moves to a gap (on a hub guide
that ran into the water, or next to a start), a start moves at most 2 points (a rule's own start stays). Each map file
lists its moves. Drafted with `offline-apps-design/next-station/maps-v2/fix.js` (greedy, seeded), pencil spread
picked by the sim. The bot mean rose on some maps, so their bands moved: Pebble Wilds +5, Sundered Shores +5,
Hollowmere Vale +5, Hollowmere Vale B +5, Kite Coast +10; Solo quests Good start / the second score quest: Pebble
Wilds 155 / 175 (150 / 170), Kite Coast 145 / 170 (140 / 160). Saves on the old versions get the "map was updated"
note. `tests/logic-piprails-mapcheck.test.js` holds all 12 maps to the check.

## Landmarks spread, one a district (v1.329.0)

The owner (Malaysia Day): Tioman, bottom right, had 2 landmarks and Johor next to it none. The map check's 4th fail,
spread, found the same on Malaysia Night (Selangor 2, Johor 2; Perak 0, Tioman 0) and Hollowmere Vale Day and Night
(Lantern Lane 2, Greenhouse Row 0). Each fix is a landmark trading spots with a shape stop, so no stop moves: the map
versions, stop and link ids stay, and saved games go on. Malaysia Day: Twin Towers 9,8 <-> Durian 5,8. Night: Kellie's
Castle 0,5 <-> Ketupat 5,2, Gunung Ledang 6,8 <-> Durian 8,8. Vale Day: Ring Stones 4,11 <-> Feather 0,4. Night: Wand
Shop 5,8 <-> Feather 3,3. Each of the 8 main districts of these 4 maps now holds one landmark.

## Kite Coast (v1.238.0, Linked games Phase 7.2)

The 6th world (`data/maps/kite.js`, Night `kite-b.js`, id `kite` / `kiteb`): an 8 x 12 coast with a bay on the east,
hub Kite Harbour, shapes Shell, Gull, Sun, Anchor, wild Sea Breeze, switch Tide Turn. **Wind lanes**: rows 3 and 8
(`D.lanes`) are wind lanes, a sky band with a kite at each end (`A.windKite`, ui/art-worlds.js; drawn in ui/mapview.js).
A link that runs along a lane row scores `D.lanePts` (+2) a square for its line (`R.laneSquares`, `R.mapBonus`,
logic/score.js); a link that only crosses a lane scores nothing. Quests (8, `R.QUESTS.kite`) add two lane stats,
`lanes` (squares in the game) and `laneLine` (the most on one line). Locks: `piprails.map.kite` (Day: 16 solo quests
in all, or 40 Pennies) and `piprails.map.kiteb` (Night: 4 Kite Coast quests, or 30 Pennies, needs Day), read by
ui/locks.js like the other worlds; Host only opens every map, a Player phone can draw any map. Long Trip counts it.
Drafted with `offline-apps-design/linked-games/phase7-2/kite/gen.js` (A) and `tools/piprails-mapb.js` (B); sims and
picks in `offline-apps-design/linked-games/phase7-2/kite/NOTES.md`. Tests: `tests/logic-piprails-kite.test.js`,
`tests/e2e-piprails-kite.js`.

## Long Trip (v1.234.0, Linked games Phase 7.1)

A gated Solo mode (`offline-apps-design/linked-games/phase7-1/NOTES.md`, `ui/trip.js`, `css/trip.css`): at New game step
2, a **Long Trip** button under Day / Night plays the world's Day map (leg 1), then its Night map (leg 2) with the same
pencil, for one score. Each leg is also a Solo game (quests, best, games). The end of leg 1 shows **Leg 2: Night**; the
end of leg 2 the trip score and the world's trip best (`og.piprails.trip.v1`, `R.tripRec` / `R.tripAdd` in
`logic/progress.js`). Needs the world's Day and Night maps open. Open by 4 quests on each of 2 worlds (this save,
Linked games off too), or claimed or bought (40 Pennies) in the Passport Collection. Solo only: Host only, Host + Play
and Player never change (Host only still opens every map).

## Five maps (v1.206.0)

New game has 3 steps: **This phone is** (a swipe carousel of 4 banners: Player, Host + Play, Solo, Host only; arrows, dots, arrow keys; the last pick is remembered), then the **world** (a carousel with a mini map, its name and rule), then the pencil. The world list: Malaysia (the classic Paris map; ver 4 has the Paris board's balance) first, then 4 worlds of our own,
each 8 x 12 (held upright) with one or two new rules. Every phone picks the same map; the host's screen shows the map
in play, and Continue names it. Design: `offline-apps-design/next-station/map2/DESIGN.md`; build notes, sims and the
IP check: `offline-apps-design/next-station/map2/build/README.md`.

| Map | Shapes | Wild / switch | Hub | Rule |
|---|---|---|---|---|
| Malaysia | Durian, Ketupat, Wau, Bunga Raya | Jalan-Jalan / Simpang | KL Sentral | none (Paris) |
| Pebble Wilds | Leaf, Flame, Drop, Spark | Lucky Map / Shortcut | Crossway City | **Arena run**: arenas numbered 1-8; the longest run of numbers in a row on a line (2+) scores +3 each |
| Sundered Shores | Horn, Anvil, Leaf, Moon | Scout's Map / Fork Trail | Freeport | **Strait**: no track crosses the water but the 3 bridges and Freeport; **toll**: a bridge carries one line (any link is drawn once) and pays +5 |
| Banner Realms | Shield, Crown, Tower, Horseshoe | Royal Pass / Side Road | Gullhaven | **Two gates**: only Hollow Gate and Ember Gate cross the Rimewall; each gate holds one line |
| Hollowmere Vale | Star, Potion, Feather, Key | Secret Passage / Side Door | Starcliff School | **Moving stairs**: 3 sets cross Glasswater Lake; one set is open a round, Sun, Moon, Star, Sun (or Random stairs at setup); +4 a stair |

- Data: one file a map, `data/maps/<id>.js` (tables only; `look` colours, `bands`, the rule's numbers).
  `R.use(id)` (logic/map.js) builds a map and fills `R.MAP` and `R.DATA` in place, so every file that keeps
  `var MAP = R.MAP` reads the map in play. The map rule's points are part of the line score (`R.mapBonus`).
- Random stairs: the host rolls the set each round and shows it (`Stairs: Moon open`); a Player phone shows Sun /
  Moon / Star buttons at the round start, and one tap mirrors the host (until the first stretch; Undo takes it back).
  Solo and Flip + play take the host's roll.
- Saves: the sheet carries `map` (an id) and `mv` (that map's version). Saves from v1.199.0-v1.203.0 (`map: 2`) load
  as Malaysia. A sheet on an older version of its map shows the "map was updated" note.
- Bands: each map has its own 6 bands (`D.bands`, the top of the first 5), tuned so the sim bot lands in each band
  about as often as on Malaysia.
- Play screen: this round's line is one big chip (colour, name, live score); the other 3 lines are small chips. Under
  it, the bonus so far: flyovers (once x 2, both ways x 6), junctions (2 / 5 / 9) and the map's rule; tap a row to light
  it on the map. Flyover badges are drawn over the track (lines pass under), with a small dot for each line using one.
- A tall map grows to fit the screen (`U.fitMap`), with every control still on it.
- Player phone: each Local tile shows how many of its kind are left this round (grey at 0), and the free cell under
  the switch card holds '9 left · Ex 1/5', which opens the same tray of 11 cards as Solo, with a count a kind on top
  (`R.sheetLeft`, from the cards tapped this round: right after Undo, a new round and a reload).


## Day and Night maps (v1.212.0)

Each world has 2 maps: **A** (day, the map above) and **B** (night, `data/maps/<id>-b.js`, id `<id>b`: `myb`,
`wildsb`, ...). A B table holds only what differs (`base: '<id>'`); `logic/map.js` fills the rest from A, so the
districts, names, hub, rule and its links (bridges, ferry, stairs, gates, strait) are the same. B moves every landmark
(within its district; the Rimewall gates stay), every start, the shapes (11 of each, at most 3 of one in a district)
and 5+ of the 8 flyovers (4+ on Malaysia and Vale). Drafts come from `tools/piprails-mapb.js`, which runs every rule
check of `tests/logic-piprails-worlds.test.js`; the kept draft had the lowest pencil spread in the sim.

- `R.MAP_IDS` stays the 5 worlds (the carousel); `R.B_IDS`, `R.ALL_IDS` (10 maps), `R.worldOf(id)`,
  `R.mapOf(world, side)`, `R.WORLD` and `R.SIDE` (the map in play). World art and quests read the world.
- Night look (`ui/art-night.js`, `D.night`): each day colour deepened to navy, light guides and names, a lamp
  (soft glow and a light disc) under each stop, lit windows, stars, a light casing under each track; faded parts at
  55% while a card is active. A map style only: the page stays light.
- New game step 2: under the world carousel, Day and Night buttons with a small map each (`#side-pick`); Choose
  reads 'Choose B \u00b7 Night'. The pick is kept (`og.piprails.settings.v1` `side`). A game saves its map id (`wildsb`).
- Quests: a world's 8 quests and their record are shared by A and B (`R.quests`, `R.questsAdd`, `R.questCount`).
- Bands: each B map has its own (sim, 600 games each: pencil spread 1.4-2.9%):

| Map B | Bot mean (A) | Bands |
|---|---|---|
| Malaysia B | 158 (154) | 100 120 140 160 180 |
| Pebble Wilds B | 163 (157) | 110 130 150 170 190 |
| Sundered Shores B | 149 (148); 156 since v1.222.0 | 100 120 140 160 180 (v1.222.0: +5) |
| Banner Realms B | 138 (142) | 85 105 125 145 165 |
| Hollowmere Vale B | 139 (141); 143 since v1.222.0; 149 at ver 3 | 95 115 135 155 175 (v1.222.0: +5; ver 3: +5) |

Sims and notes: `offline-apps-design/next-station/night/`.

## See the whole map (v1.220.0)

On the world step, **See the whole map** (`#b-mapview`, under Day / Night) opens a full-screen sheet (`#mapview`)
with the world's map on the side picked, drawn by `U.drawMap` (the board's own renderer), look only. An A / B switch
in the sheet changes the side shown, not the pick. Pinch or drag, + / -, or a mouse wheel (`U.panZoom`, ui/zoom.js,
shared with the board's Zoom); X, Esc, a tap outside or Back close it (it takes `OGBack` while open, then gives it
back to the screen's `U.backFn`). `ui/preview.js`, `css/preview.css`.

Each shape is spread over the map: 3 to 8 of its 11 stops on each half, west / east and north / south
(tests/logic-piprails-worlds.test.js). v1.220.0 fixed Malaysia B (Bunga Raya 10 of 11 in the east) and Banner
Realms B (Ketupat 9 of 11 in the east) with 4 shape swaps each (`ver: 2`).

## Card history, Simpang cue, start areas (v1.222.0)

- **Card history**: `R.history(H or S)` gives each round's cards in the order they came (a host's flips, or a Player's
  taps); sheets keep `S.past`, hosts `H.past`. Player, Flip + play and Solo: a row under the card (`#p-hist`, this
  round, the newest ringed) opens the Card history sheet (`#hist`). Host only: "Cards so far, in order" under Flip
  (`#h-hist`), the newest biggest, earlier rounds below. `ui/history.js`, `css/history.css`.
- **Simpang**: a dark banner says what to do (`#p-fork`, `#h-fork`), and the map puts a yellow Y on each stop of the
  line a stretch may leave from (`U.forkStops`, `opt.forks` of `U.drawMap`).
- **Start areas**: `tools/piprails-starts.js` audits every start (stops and shapes one and two links away, cards with a
  choice, second moves); `tests/logic-piprails-worlds.test.js` holds every start of the 10 maps to its bar. v1.222.0
  moved starts and swapped a few shapes on every map (each `ver` +1). Audit and sims:
  `offline-apps-design/rails-history-starts/`.

## Zoom and valid moves (v1.211.3)

- **Zoom**: a magnifier button first in the row under the map (`#p-zoom`, `aria-pressed`). One tap zooms the board
  (not the page) on the action: this line's open ends and the stops this card reaches, 1.2 points of margin, at least
  5 x 5 (`R.focusBox`, logic/rules.js). Only the SVG viewBox changes, so a tap still finds its stop through
  getScreenCTM. A tall map held upright takes the whole width when zoomed, at the height the whole map had. The view
  follows the line (eased about 260 ms; a jump with Effects off or reduced motion). Zoomed, a drag pans and a pinch
  zooms; a drag is never a tap. The pick is kept (`og.piprails.settings.v1` `zoom`). `ui/zoom.js`.
- **Pop**: while a card is active, each reachable stop is drawn again on top, 15% bigger, with a glow ring in the
  line colour (`.pop`, `.ring`) and a gentle pulse (none under reduced motion); the guide to it is tinted. Guides,
  gaps, other stops, flyover badges and past lines fade to 40% (`svg.act`, css/map.css).

## Solo quests (v1.20x)

8 quests a world, Solo only, kept for good (`og.piprails.quests.v1`): 1-2 easy, most "some tries", 1-2 hard ("No
shortcuts": a score without the wild card). The world chooser shows them in the world's Solo progress and a button opens the list; the final score
ticks the met ones (a pop on new ones). Logic `logic/quests.js`, UI `ui/quests.js`; tuned with
`tools/piprails-sim.js --casual [--nowild]`. Rates and the list: `offline-apps-design/next-station/quests/README.md`.
v1.255.1: a Night map asks its own number on 17 quests (`R.QUESTS_B`; `R.quests('<id>b')` gives them, words too), where
the casual bot met it far more or less often on Night than on Day; the record stays the world's. The Quests button
shows the side picked. Rates before and after: `offline-apps-design/next-station/quests/night/README.md`.

## Solo progress (v1.225.0)

In Solo, each world card on the chooser has a progress block (`ui/progress.js`, `css/progress.css`, numbers from
`R.worldProgress` in `logic/progress.js`), like Pip Swap's world cards: Quests as 8 segments and n/8; map A (Day) and
B (Night) each with the best Solo score and its band (6 pips, the map's own bands, `R.bandOf`); Solo games on the
world (A + B); a gold crown and rim when all 8 quests are done. The Day / Night buttons show that map's best. A
finished Solo game is kept a map in `og.piprails.solo.v1` `{ v: 1, maps: { mapId: { n, best } } }` (from v1.225.0;
older saves kept no score a map, so a world with quests but no games says "Best scores and games count from now on").
Mock and shots: `offline-apps-design/rails-progress/`.

## Phones

No link between phones, no code. Every phone picks the same map at New game.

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
- The map (v1.199.0, map 2; ver 4 the Paris board's pattern): 10 x 10 points, 52 stops + KL Sentral, 33 gaps and 11 sea points (44 empty, Paris's
  density). Each corner district is one stop (ver 4: Langkawi Wau, Kota Bharu Durian, Melaka Bunga Raya, Johor Bahru
  Ketupat). Every start stop reaches a stop of each of the 4 shapes on its first stretch (ver 4; landmarks not
  counted; tests/logic-piprails.test.js). 8 flyovers: 4 in a cell (its two diagonals may cross), 4 on a gap (the two guides through it).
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

## World cards and help (v1.209.0)

Step 2 of New game shows one card a world: the mini map, name and rule chip, then How it works (a small picture of
the rule and 3 short lines), then a (?) bar. The bar is a button of its own (not inside the banner), so it opens the
world's help sheet (how it works, how it scores, one example turn) without picking the world. Malaysia's sheet is
the classic rules. Every number is read from the map table. Flyovers are spread on every map: 1.5+ points apart,
1-3 in each quarter (tests/logic-piprails-worlds.test.js).

## Settings

`og.piprails.settings.v1` `{ click: 'normal' | 'quick' }`: Normal (default) previews a stretch (dashed line, ring) and
places it on Confirm, a second tap on the stop, or Enter; a tap elsewhere or Esc cancels. Quick places it in one tap.
The game is saved in `og.piprails.v1` after every tap; bests in `og.piprails.best.v1`; Solo games and bests a map in `og.piprails.solo.v1`. A sheet carries `map: 2`; a game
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
| `data/maps/*.js` | one map a file (my, wilds, shores, realms, vale; `*-b.js` the night maps, only what differs): districts, shapes and gaps, diagonal guides, gap flyovers, landmarks, starts, extra links (bridges, ferry, stairs), names, colours, bands (tables) |
| `logic/map.js` | the 5 maps, `R.use(id)`; builds stops, links (straight through gaps; sea, wall and strait stop them), flyovers and crossing conflicts; the cards |
| `logic/rules.js` | a sheet: legal moves (gates, stairs), Simpang, Jalan-Jalan, round end, undo, save (map id); the host deck and stairs |
| `logic/quests.js` | the 8 Solo quests a world: the numbers they read, met, saved, counted |
| `logic/progress.js` | Solo progress a world: games and best a map (the saved record), the band of a best, quests n/8 |
| `logic/score.js` | line and game scores (with the map rule's bonus), the 5 goals, each map's bands, the score highlight data |
| `ui/*.js` | core (state, saves, the stairs state), history (the card history row, sheet and Host only strip; the Simpang banner and Y badges), art-night (the night look), zoom (the board's Zoom, pan and pinch), art, art-worlds, art-setup and art-rules (drawings; art-rules: each rule's banner picture and example turn), mapview, carousel (the banner carousels), worldhelp (each world card's How it works and its (?) help sheet), setup (the 3 New game steps), host, play (active line, bonus panel), sheet (scores), library (the icon key), main (wiring), quests and progress (the world chooser's Solo progress block) |
| `css/*.css` | base, cards, map, screens, worldhelp, preview, history, progress |

Tests: `tests/logic-piprails.test.js`, `tests/logic-piprails-worlds.test.js`, `tests/logic-piprails-mapcheck.test.js`, `tests/logic-piprails-progress.test.js`, `tests/e2e-piprails.js` (+ `e2e-piprails-history.js`, `e2e-piprails-progress.js`, `e2e-piprails-worlds.js`, `e2e-piprails-zoom.js`, `e2e-piprails-night.js`, `e2e-piprails-setup.js`, `e2e-piprails-whelp.js`). Balance: `tools/piprails-sim.js --map <id>` (B: `--map wildsb`); B drafts: `tools/piprails-mapb.js`. Map check: `tools/piprails-mapcheck.js`. Start areas: `tools/piprails-starts.js` (audit), `tools/piprails-startfix.js`, `tools/piprails-startpick.js` (STARTS=... in `piprails-sim.js`).

## Solo quests -> Linked games (v1.226.0)

`ui/link.js` tells the Passport every Solo quest done (`Stats.link('piprails', 'q.<world>.<quest id>')`) on page load
and after a Solo game's end screen marks new ones (it wraps `U.questsAtEnd`). `js/link.js` pays each once: per world at
2, 4 and 8 quests (Pennies, stickers, a Passport frame; Sundered Shores 2 opens Pip Climb's Spark Well, Pebble Wilds 4
opens Bug Path's Spare Key), all 40: +25 and the Rail Pass. Reads `og.piprails.quests.v1` only.
