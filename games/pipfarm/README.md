# Pip Farm

A calm idle dice game: tap a plot for a chore (+1 on its die), a harvest every minute, every pip shown is a pip earned, grow the farm, even while away.

Folder `games/pipfarm/`, menu group **Quick play**. Back to the [main README](../../README.md).

The dice use the Pip Climb look (paper die, ink frame, ink pips), drawn by Pip Farm's own CSS and code; no code is shared with Pip Climb.

**Light only** (v1.205.0, house rule for art-led games): `<html data-theme-only="light">`; the app's Dark choice does not change this page.

## Bold Pop look (art restyle, 2026-12-30)

Design, mocks and shots `offline-apps-design/new-ideas/art-restyle/pipfarm/` (DESIGN.md, mock-3styles.html, anim-pick.html,
REPORT.md, gen-symbols.js). Isometric Mono, Bold Pop and Ink Sketch were mocked on the same farm screen; Bold Pop was picked
(crop stages read by size and colour, thick lines hold at 320 wide, static SVG). Art only: no rule, number, save field,
layout or tap target changed.

- **Look**: one navy ink `#1f1c4d` on every shape, a solid navy offset stepped down-right, flat bright fills (pink, lemon,
  orange, lime, mint, aqua, sky, violet), navy hatch for shade and a navy dot texture on the sky, headland and field.
- **SVG symbols** in `index.html` (crops, buildings, guards, pickets, bunting, stone) are drawn by `gen-symbols.js` in the
  design folder; the farm props are recoloured by it. `pf-hatch` is the shared hatch pattern.
- **Canvas** (`ui/art.js`): the sky is one flat colour per time of day with dots, no gradient; clouds, hills, trees, crows,
  the mole, weeds, the storm, coins, pops, rings, the tarp and the farmer use `ink()` (fill, outline, optional offset).
- **CSS**: palette variables in `css/scene.css` (`--navy`, `--pop-*`, `--pop-dots`); plots are tan to deep soil (Rich soil
  0-3) with navy furrows and a navy offset; labels, the Tend button, tags and the event sign get the navy edge and offset.
- Style ideas (not code or images) came from the `illustration-bold-pop` skill in MengTo/Skills (MIT).

## Tend +1 and the farm props (v1.221.0)

Design, sims and shots `offline-apps-design/pipfarm-accessories/` (DESIGN.md, tap-hour.txt, shots/). User: 'each tend should
just increase the dice value instead of randomise ... some accessories added to the UI when we improve our upgrades'.

- **Tend adds 1** (`PipFarm.chore(s, i, now)`, no rng): a 4 becomes a 5, never a roll. Pay at once, the Tended mark and the
  12 s rest stay. A die Tend takes to 6 locks and is kept (the gold lock). Before Harvest Lv 1 nothing locks, so a Tended 6
  starts a new crop at 1 (1 to 6 in turn pays 3.5 a tap, the same as a roll). `TEND_X` 1.2 and `CHORE_REST` 12 s unchanged:
  `tap-hour.js` gives casual x1.25-1.39 and heavy x1.29-1.44 an open hour on days 1/7/30; idle pay is the same to the pip.
  The die bumps, its new pips pop in gold and a +1 floats up (`ui/plots.js`, `css/harvest.css`); reduced motion: the words only.
- **Farm props** (`pf-props.js` table, `ui/props.js`, `css/props.css`, SVG symbols in `index.html`): every shop row adds a
  thing at some levels. More dice: wheelbarrow (Lv 3), with seedlings (7), a flag on the Barn (11). Harvest size: a basket (1),
  two (3), a pumpkin crate (5), a hand cart (7), full (8). Rich soil, at the Stall: a sack (1), compost heap (5), bin (10),
  blooming bin (15). Weeding: a rake, then a tool rack. Twin rows: bunting, then double. Lucky 6: a horseshoe on the Barn (1),
  clovers at the Board (3), a gold horseshoe (5). Scarecrow: a crow-proof coat (2), a second scarecrow (3). Fence: a gate sign
  (2), a stone wall (3). Rain barrel: a second barrel (2), a windmill pump (3). `swap` replaces the thing before it. Levels
  only: nothing new is saved, so old saves show their things. Nothing takes a tap or sits on a plot (e2e checks at 390 and 320).
  A buy that puts a thing out says 'New on the farm: ...' and pops it once the farm is on screen; reduced motion: no pop.

## The harvest and chores (v1.207.0)

Design and sims `offline-apps-design/pipfarm-harvest/` (DESIGN.md: the numbers, every per-roll rule and how it stays equal).

- **One harvest a minute** (`PipFarm.harvest(s, rng)`): the field is rolled `harvestRolls(s)` times for real and the harvest
  pays the sum. `HARVEST[l] = 6, 7.5, 10, 12, 15, 20, 24, 30` rolls is 60 / the old auto-roller's seconds a roll, so an hour
  pays the same and sees the same rolls (goals, quests, best roll, Twin rows, Lucky 6). Rain: 10% more rolls. The part roll
  left over carries to the next harvest (`hc`, saved). The field shows the best roll of the harvest.
- **Harvest size** is the old Auto-roller row: the same 8 levels and prices, the same save field `lv.auto`, so an old save
  keeps its level and income.
- **Chores** (`PipFarm.chore(s, i, now)`): a tap on plot i rolls that die (v1.221.0: adds 1 to it instead) and pays its share of the field right away.
  The plot is **Tended**: +20% (`TEND_X`) on its share of every roll of the next harvest. Then it rests 12 s (`CHORE_REST`;
  none before the first Harvest size level) while a watering can fills. **Tend**, Space and Enter work on the next ready
  plot. Event taps (crows, mole, weeds, Cover) come first and never rest a plot. Tuned with a human-like tapper
  (`tap-hour.js`): about +21-28% an open hour for a casual tapper, at most about x1.5 for a heavy one.
- **Motion**: a calm wave once a minute (crops sway in turn), one pop and one ring set on the best roll's pairs and Lucky 6s;
  a countdown ring (one 60 s CSS animation, no timer of its own); a chore sends the one Pip farmer (hoe, water or pick by
  face). Reduced motion: no wave, no ring, no farmer, only the numbers. Hidden: nothing runs.

## The 6 lock and the guards' headland (v1.209.0)

Design, sims and mocks `offline-apps-design/pipfarm-lock/` (DESIGN.md, tap-hour.txt, sim-days.txt, mock.html, anim.html).

- **6 lock** (`PipFarm.locked`, `kept`): once there is a harvest, a plot that shows a 6 is locked till the next harvest: no
  chore rerolls it, Tend / Space skip it, a tap says how long is left. A 6 a chore rolls is also **kept** (gold lock and glow):
  in the next harvest that die is a 6 in the first 5 rolls (`KEEP_ROLLS`), then it rolls. The 6s a harvest leaves on show
  are paid already, so they only lock: idle pay is the same to the pip. The harvest, time away and a reload clear the kept
  marks (`s.keep` is not saved). Before Harvest Lv 1 nothing locks (chores are the only pay then).
- **Tuning** (`tap-hour.js`, Tended +20% and the 12 s rest unchanged): casual x1.21-1.31, heavy x1.26-1.39 an open hour.
  A kept 6 in every roll was x1.6-2.1; lock only (no keep) was x1.13-1.20.
- **Farm scene**: plots are 4:3 (wider than tall), so the field is smaller; the headland is 64 px (56 at 320) and holds a big
  Scarecrow (left) and the Rain barrel with its bucket (right); the Fence is a picket strip under the field (`data-fence`:
  0 none, 1 posts and rails, 2 pickets, 3 white pickets) with side posts. A guarded event plays on its guard: crows fly at
  the Scarecrow and turn away (`shoo`), a mole digs up at the fence and bonks it (`bonk`), the barrel throws water over the
  field (`water`).

## The farm scene (v1.205.0, UI only)

Design `offline-apps-design/pipfarm-ui/` (DESIGN.md, static and animated mocks, PR.md). No rule, number or save field changed.

- **Yard**: a sky canvas (`ui/art.js` `sky`: dawn 5-8, day 8-17, dusk 17-20, night 20-5 from the clock; the day's weather) drawn
  only when the band, the weather or the size changes. Four buildings are buttons: Board (Today, done/3), Barn (Shop, a dot
  when a row can be bought), Stall (Seed stall, Gold count), Mail (Trade, the flag is up while a trade can be bought). Each
  scrolls to its panel and focuses its heading.
- **Field looks** (v1.346.0, `offline-apps-design/new-ideas/pipfarm-field-plants/`): each look (the `lk-field-<id>` class
  on `<html>`) has its own sky backdrop (`ui/scenery-art.js` `PipFarmArt.backdrop`, Meadow stays in `ui/art.js`), ground
  and plot touch (`css/scenery.css`) and an edge strip of border plants under the fence (`ui/scenery.js`, canvas `#edge`).
  Art only: crops, dice, soil colour, rings and tags stay the same; drawn once per look and size. The headland stays in
  `css/looks9.css`.
- **Field**: the fence (v1.209.0: a picket strip under the field) follows the Fence level (`data-fence` 0-3); the headland shows the Scarecrow (a bare post at Lv 0,
  once events can start) and the Rain barrel (from Lv 1, a pipe at Lv 3), sized by level. Each plot is tilled soil (Rich soil
  Lv 0 / 1-4 / 5-9 / 10+ is `data-soil` 0-3) with a crop by face (1 sprout ... 6 pumpkin, SVG symbols in `index.html`) and
  the die in its corner. Empty plots are grass, flat plots pressed soil, resting plots pale.
- **Events**: a dashed ring on each plot that still needs a tap, the tag with the seconds left at its top; crows, the mole, weeds
  and the storm cloud are drawn on the fx canvas over the plot (`pointer-events: none`, so a tap on a crow is a tap on its
  plot). A storm adds a big **Cover the field** button on the field. Stopped: crows fly off, dirt or leaves fly, a tarp sweeps.
- **Fx** (`ui/fx.js`): one `requestAnimationFrame` loop; fx events `{ type, x, y, t, life }` (payout pop, rings on pair and
  Lucky dice, crows leaving, puffs, tarp; at most 40). It sleeps when nothing moves, while hidden or resting (Pause, a panel),
  and draws every 2nd frame while only critters move. **Reduced motion**: no tumble, no crop pop, no pop or rings, no ring
  pulse; critters are drawn still once per change and the loop never runs.

## How to play and rules

Tap a plot, **Tend** or **Space** for a chore on one die (a short 350 ms rest between taps); the harvest rolls every die. A roll pays
`sum of (face + soil) x pair x lucky` over the dice, times `1 + bonus`, rounded.

**Shop** (each level costs more):

| Upgrade | Levels | Does | Cost of level l + 1 |
|---|---|---|---|
| More dice | 1 to 12 dice | one more die on the field | `10 x 3.6^l` |
| Harvest size | 8 | a harvest a minute of 6, 7.5, 10, 12, 15, 20, 24, 30 rolls | `40 x 5^l` |
| Rich soil | 15 | each die pays +1 a level | `25 x 2.3^l` |
| Weeding | 2 | a 1 (then 1 and 2) rolls once more | 150, 20K |
| Twin rows | 2 | dice in a pair pay x2; then three or more of a face x3 | 400, 150K |
| Lucky 6 | 5 | a 6 pays x(1 + level) | `250 x 6^l` |

**Goals** (19, `PipFarm.GOALS`; 6 added in v1.189.0: stop 25 events, fill the seed bag, a Gold seed, 7 stamps, cover a storm, all 3 guards): each one done adds +5% to every roll, for good.
"All sixes with exactly 3 dice" needs 3 dice, no more (best early, or after a Replant, which starts with one die).
Time away pays pips and can finish pip or shop goals, never a roll goal like this one.
**Replant**: once this field has earned 1M pips, start again with one die and no upgrades for
`floor(sqrt(field pips / 1M))` seeds; each seed adds +10%, for good. Goals and seeds are kept. It asks first.
Seeds go into the **seed bag** (v1.189.0, `pf-seeds.js`): it holds 60 (a Bigger bag adds 10, for 3, 4, 5 ... Gold seeds).
Seeds that do not fit are extra: 20 extra = 1 **Gold seed**. Gold seeds also come from 10 acorns and 7 diary stamps,
and buy perks at the **Seed stall** (each once): Deep roots I/II (time away up to 10/12 h), Lucky 6 Lv 6/7, Twin rows III
(four or more of a face x4), Spare reroll. The **seed packet**: 1 seed a day for 60 minutes of pay (at least 1M) while the bag has room.
An old save keeps every seed: the bag is sized up to fit, rounded up to 10.

**Farm events** (v1.189.0, `pf-events.js`; design `offline-apps-design/pipfarm-depth/DESIGN.md`): from 4 dice and the
harvest (Harvest size Lv 1+), only while the page is open, visible and not paused: the first 3-6 minutes after opening, then every 6-10
(1.5x as often on a Windy day), at most 6 a local day. Crows (40%, tap the plot, 20 s), Mole (25%, tap twice, 30 s),
Weeds (25%, tap both plots, 45 s), Storm (10%, tap Cover, 60 s). Stopped or guarded: 3 minutes of pay and an acorn
(2 when Windy). Missed: 5 / 8 / 4 minutes of pay from the wallet (never below 0) and the plot rests 10 minutes of open
time (weeds: 40% less); a storm flattens 1 die a day with 5+ dice, Rebuild at half the More dice price. Closing the
page drops the warning and heals every plot. After 2 h or more away, one event may wait (50%), warning from Collect.
Guards (kept through Replant): Scarecrow (crows), Fence (mole), Rain barrel (storm), 40 / 60 / 80%; Weeding Lv 2 pulls
half the weeds. Farm events On/Off in How to play.

**Today** (v1.189.0, `pf-quests.js`): 3 quests a local day from 11 that fit the farm, picked from the date; a clock set
back keeps the set. Each pays 15 minutes of pay; all 3: a chest (30 minutes) and a diary stamp; 7 stamps = 1 Gold seed;
a missed day keeps the stamps. 1 reroll a day (2 with Spare reroll). **Weather** from the date: Sunny (a 6 pays one
Lucky step more), Rain (harvests 10% bigger), Windy (events 1.5x, 2 acorns), Calm.

**Trade** (v1.167.0, `js/mail.js`; design `offline-apps-design/pip-farm-exchange/`): pips
from the wallet (not the field total) buy a gift in another game, once a game a local day (`OGMail.today`).
v1.189.0: today's first trade costs `PipFarm.TRADE_PRICE` 100M and each more trade that day `TRADE_STEP` 5 times the one
before (100M, 500M, 2.5B, 12.5B), so a casual farm buys about 2 of 4 a day at day 60 (sim `offline-apps-design/pipfarm-depth/sim2.js`).
A new gift is one row in `PipFarm.TRADES` (`OGMail` takes any game id); the game takes it with `OGMail.take(localStorage, id)`.
The gifts:
5 Pips in Pip Climb, 5 crumbs in Bug Path, 2 dust in Pip Parade, one +3 Moves item in Pip Swap (v1.184.0) (`PipFarm.TRADES`; `units` is the word for 2 or more). Pip Farm saves the trade first,
then posts the gift to the shared mailbox `og.mail.v1` = `{ v: 1, box: { dice, bugpath, pipparade, pipswap } }`; it never writes
another game's save. Each game takes its own number when it opens, adds it with its own save code and shows a toast;
a game never opened keeps the gift waiting. The row says Sent for the rest of the day and what still waits.

**Time away.** Nothing runs while the app is closed or hidden. The save keeps `at`, the time of the last
harvest. Coming back, `PipFarm.away(s, now)` pays `floor(rolls x expected(s))` for the harvests (whole minutes) since then, at most 8 hours (10 or 12 with Deep roots). `expected(s)` is the exact average roll (sums over each face with the
Binomial count of the other dice; tested against 60,000 real rolls). A clock set back pays nothing. After
a minute or more away, a **Welcome back** panel says how long and how much. While open, a 250 ms check
brings in the harvest for real once a minute (a gap of 2 minutes or more is paid as time away).

**Pause** (button, P; Esc or Resume ends it): the farm rests, nothing grows, not even while closed; it
reopens resting. Exit and hiding the page only save, so time away counts. No notifications, no reminders.

**Numbers**: `PipFarm.fmt`: 999, 1.2K, 34.5K, 678K, 1.2M, B, T, Qa, Qi, then `4.2e21`; cut, never rounded up.

**Reduced motion**: the dice do not tumble, no harvest wave, no countdown ring (its text stays), no farmer; the farm scene is still (see above).

Saved in `og.pipfarm.v1`:
`{ v: 1, pips, field, life, best, rolls, faces, hc, chores, lv: { dice, auto, soil, weed, pair, lucky }, seeds, replants, goals, at, paused, tr: { day, done: [game ids] },
perk, bag, bags, gold, goldEver, spare, pk, guard: { scare, fence, barrel }, ev: { on, day, n, stops, covers, flatDay }, flat, acorns,
dq: { day, list, done, rr, chest, c, life0, goal, seen }, stamps }` (each part reads and mends its own fields: `PipFarm.addPart`)
(`PipFarm.readSave` mends bad values). Stats: one record per replant: replants, best field, seeds earned.

## Files

```
games/pipfarm/        index.html, pipfarm.css, pipfarm.js (core logic), pipfarm-ui.js (field, shop, panels, timer, hooks)
                      pf-seeds.js, pf-events.js, pf-quests.js (logic parts, no DOM; Node loads them with pipfarm.js)
                      pf-seeds-ui.js, pf-events-ui.js, pf-day-ui.js (UI per panel), pf-events.css, pf-panels.css
  ui/                 art.js (canvas drawings), plots.js (plot markup, soil band, plot boxes), scene.js (sky, buildings,
                      guards, fence, Cover), fx.js (the one frame loop, fx events, critters)   (v1.205.0)
  css/                scene.css (light-only palette, yard, headland, fence, Cover, sign), plots.css (soil, crops, tags)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-pipfarm.test.js  # number format, pay, weeding, exact average vs real rolls, shop, time away + 8 h cap, goals, replant, pacing, save/load, menu + precache, size
# Categories card, chores at 390/320/844 (farmer, pay, Tended into the harvest, the can rest, event taps), shop, the harvest and its ring, time away, pause + reload, replant + Stats, reduced motion, Exit, 390/320 px, light only, the scene (pop, loop asleep, buildings jump), offline, 0 outside requests:
NODE_PATH=/path/to/node_modules E2E_PORTS=8600-8624 node tests/e2e-pipfarm.js <outDir>
node --test tests/logic-pipfarm-trade.test.js   # Trade: price, 1 a game a day, save field, mailbox send/take/bad boxes, precache
# Trade rows, the cap over a reload, a gift landing in Pip Climb (never opened), Bug Path and Pip Parade (a worlds save kept; a pre-worlds save still gets its dust through the v1.175.1 stars reset), claimed once, no mail no change:
NODE_PATH=/path/to/node_modules E2E_PORTS=8640-8649 node tests/e2e-pipfarm-trade.js <outDir>
node --test tests/logic-pipfarm-depth.test.js   # events (open time only, away never hurts, warn, tap, miss, 6 a day, off), guards, storm + Rebuild, bag + old saves, Gold, stall, packet, quests (date rollover, clock back, reroll, chest, stamps), weather, goals, files
# Events, guards, Rebuild, switch, a waiting event at Collect, full bag on Replant, stall, Today, an old save; real taps in the scene, the Cover button; panels at 390/320/844 (light only), no overlap or cut text, 44 px taps:
NODE_PATH=/path/to/node_modules E2E_PORTS=8660-8679 node tests/e2e-pipfarm-depth.js <outDir>
```
