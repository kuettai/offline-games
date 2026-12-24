# Pip Farm

A calm idle dice game: tap to roll, every pip shown is a pip earned, grow the farm, even while away.

Folder `games/pipfarm/`, menu group **Quick play**. Back to the [main README](../../README.md).

The dice use the Pip Climb look (paper die, ink frame, ink pips), drawn by Pip Farm's own CSS and code; no code is shared with Pip Climb.

## How to play and rules

Tap the field, **Roll** or **Space** to roll every die (a short 350 ms rest between taps). A roll pays
`sum of (face + soil) x pair x lucky` over the dice, times `1 + bonus`, rounded.

**Shop** (each level costs more):

| Upgrade | Levels | Does | Cost of level l + 1 |
|---|---|---|---|
| More dice | 1 to 12 dice | one more die on the field | `10 x 3.6^l` |
| Auto-roller | 8 | rolls every 10, 8, 6, 5, 4, 3, 2.5, 2 s | `40 x 5^l` |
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
auto-roller, only while the page is open, visible and not paused: the first 3-6 minutes after opening, then every 6-10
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
Lucky step more), Rain (auto-roller 10% faster), Windy (events 1.5x, 2 acorns), Calm.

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
auto roll. Coming back, `PipFarm.away(s, now)` pays `floor(rolls x expected(s))` for the auto-roller's
rolls since then, at most 8 hours (10 or 12 with Deep roots). `expected(s)` is the exact average roll (sums over each face with the
Binomial count of the other dice; tested against 60,000 real rolls). A clock set back pays nothing. After
a minute or more away, a **Welcome back** panel says how long and how much. While open, a 250 ms check
rolls the auto-roller for real (a gap of 4 or more rolls is paid as time away).

**Pause** (button, P; Esc or Resume ends it): the farm rests, nothing grows, not even while closed; it
reopens resting. Exit and hiding the page only save, so time away counts. No notifications, no reminders.

**Numbers**: `PipFarm.fmt`: 999, 1.2K, 34.5K, 678K, 1.2M, B, T, Qa, Qi, then `4.2e21`; cut, never rounded up.

**Reduced motion**: the dice do not tumble and the auto-roller bar is not drawn (its text stays).

Saved in `og.pipfarm.v1`:
`{ v: 1, pips, field, life, best, rolls, faces, lv: { dice, auto, soil, weed, pair, lucky }, seeds, replants, goals, at, paused, tr: { day, done: [game ids] },
perk, bag, bags, gold, goldEver, spare, pk, guard: { scare, fence, barrel }, ev: { on, day, n, stops, covers, flatDay }, flat, acorns,
dq: { day, list, done, rr, chest, c, life0, goal, seen }, stamps }` (each part reads and mends its own fields: `PipFarm.addPart`)
(`PipFarm.readSave` mends bad values). Stats: one record per replant: replants, best field, seeds earned.

## Files

```
games/pipfarm/        index.html, pipfarm.css, pipfarm.js (core logic), pipfarm-ui.js (field, shop, panels, timer, hooks)
                      pf-seeds.js, pf-events.js, pf-quests.js (logic parts, no DOM; Node loads them with pipfarm.js)
                      pf-seeds-ui.js, pf-events-ui.js, pf-day-ui.js (UI per panel), pf-events.css, pf-panels.css
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-pipfarm.test.js  # number format, pay, weeding, exact average vs real rolls, shop, time away + 8 h cap, goals, replant, pacing, save/load, menu + precache, size
# Categories card, roll, shop, auto-roller, time away, pause + reload, replant + Stats, reduced motion, Exit, 390/320 px, dark, offline, 0 outside requests:
NODE_PATH=/path/to/node_modules E2E_PORTS=8600-8624 node tests/e2e-pipfarm.js <outDir>
node --test tests/logic-pipfarm-trade.test.js   # Trade: price, 1 a game a day, save field, mailbox send/take/bad boxes, precache
# Trade rows, the cap over a reload, a gift landing in Pip Climb (never opened), Bug Path and Pip Parade (a worlds save kept; a pre-worlds save still gets its dust through the v1.175.1 stars reset), claimed once, no mail no change:
NODE_PATH=/path/to/node_modules E2E_PORTS=8640-8649 node tests/e2e-pipfarm-trade.js <outDir>
node --test tests/logic-pipfarm-depth.test.js   # events (open time only, away never hurts, warn, tap, miss, 6 a day, off), guards, storm + Rebuild, bag + old saves, Gold, stall, packet, quests (date rollover, clock back, reroll, chest, stamps), weather, goals, files
# Events, guards, Rebuild, switch, a waiting event at Collect, full bag on Replant, stall, Today, an old save; panels at 390/320/844 light + dark, no overlap or cut text:
NODE_PATH=/path/to/node_modules E2E_PORTS=8660-8679 node tests/e2e-pipfarm-depth.js <outDir>
```
