# Pip Rails

A flip-and-draw rail game (v1.197.0; v1.199.0: the Paris gaps map, 1-stop corners, Library, tap-to-see score rows; v1.201.1: cards left, faded past lines, every start reaches all 4 shapes, teal flyover badges with a hop; v1.206.0: five maps, a big active-line chip, live bonus scores). One card is flipped for the table; each player draws one stretch of track on
their own map. Four rounds, four lines, four pencil colours. The rules follow Next Station: Paris (Blue Orange Games);
the name, the map of Peninsular Malaysia, the shapes and all the art are our own.

Design and research: `offline-apps-design/next-station/DESIGN-malaysia.md`.

## Five maps (v1.206.0)

New game has 3 steps: **This phone is** (a swipe carousel of 4 banners: Player, Host + Play, Solo, Host only; arrows, dots, arrow keys; the last pick is remembered), then the **world** (a carousel with a mini map, its name and rule), then the pencil. The world list: Malaysia (the classic Paris map, unchanged) first, then 4 worlds of our own,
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
| Malaysia B | 155 (154) | 100 120 140 160 180 |
| Pebble Wilds B | 163 (157) | 110 130 150 170 190 |
| Sundered Shores B | 149 (148) | 95 115 135 155 175 |
| Banner Realms B | 135 (142) | 85 105 125 145 165 |
| Hollowmere Vale B | 139 (141) | 85 105 125 145 165 |

Sims and notes: `offline-apps-design/next-station/night/`.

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
shortcuts": a score without the wild card). The world chooser shows "Quests n / 8" and the list; the final score ticks
the met ones (a pop on new ones). Logic `logic/quests.js`, UI `ui/quests.js`; tuned with
`tools/piprails-sim.js --casual [--nowild]`. Rates and the list: `offline-apps-design/next-station/quests/README.md`.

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

## World cards and help (v1.209.0)

Step 2 of New game shows one card a world: the mini map, name and rule chip, then How it works (a small picture of
the rule and 3 short lines), then a (?) bar. The bar is a button of its own (not inside the banner), so it opens the
world's help sheet (how it works, how it scores, one example turn) without picking the world. Malaysia's sheet is
the classic rules. Every number is read from the map table. Flyovers are spread on every map: 1.5+ points apart,
1-3 in each quarter (tests/logic-piprails-worlds.test.js).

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
| `data/maps/*.js` | one map a file (my, wilds, shores, realms, vale; `*-b.js` the night maps, only what differs): districts, shapes and gaps, diagonal guides, gap flyovers, landmarks, starts, extra links (bridges, ferry, stairs), names, colours, bands (tables) |
| `logic/map.js` | the 5 maps, `R.use(id)`; builds stops, links (straight through gaps; sea, wall and strait stop them), flyovers and crossing conflicts; the cards |
| `logic/rules.js` | a sheet: legal moves (gates, stairs), Simpang, Jalan-Jalan, round end, undo, save (map id); the host deck and stairs |
| `logic/quests.js` | the 8 Solo quests a world: the numbers they read, met, saved, counted |
| `logic/score.js` | line and game scores (with the map rule's bonus), the 5 goals, each map's bands, the score highlight data |
| `ui/*.js` | core (state, saves, the stairs state), art-night (the night look), zoom (the board's Zoom, pan and pinch), art, art-worlds, art-setup and art-rules (drawings; art-rules: each rule's banner picture and example turn), mapview, carousel (the banner carousels), worldhelp (each world card's How it works and its (?) help sheet), setup (the 3 New game steps), host, play (active line, bonus panel), sheet (scores), library (the icon key), main (wiring) |
| `css/*.css` | base, cards, map, screens, worldhelp |

Tests: `tests/logic-piprails.test.js`, `tests/logic-piprails-worlds.test.js`, `tests/e2e-piprails.js` (+ `e2e-piprails-worlds.js`, `e2e-piprails-zoom.js`, `e2e-piprails-night.js`, `e2e-piprails-setup.js`, `e2e-piprails-whelp.js`). Balance: `tools/piprails-sim.js --map <id>` (B: `--map wildsb`); B drafts: `tools/piprails-mapb.js`.
