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

**Goals** (13, `PipFarm.GOALS`): each one done adds +5% to every roll, for good.
"All sixes with exactly 3 dice" needs 3 dice, no more (best early, or after a Replant, which starts with one die).
Time away pays pips and can finish pip or shop goals, never a roll goal like this one.
**Replant**: once this field has earned 1M pips, start again with one die and no upgrades for
`floor(sqrt(field pips / 1M))` seeds; each seed adds +10%, for good. Goals and seeds are kept. It asks first.

**Trade** (v1.167.0, `js/mail.js`; design `offline-apps-design/pip-farm-exchange/`): `PipFarm.TRADE_PRICE` 100M pips
from the wallet (not the field total) buys a gift in another game, once a game a local day (`OGMail.today`):
5 Pips in Pip Climb, 5 crumbs in Bug Path, 2 dust in Pip Parade, one +3 Moves item in Pip Swap (v1.184.0) (`PipFarm.TRADES`; `units` is the word for 2 or more). Pip Farm saves the trade first,
then posts the gift to the shared mailbox `og.mail.v1` = `{ v: 1, box: { dice, bugpath, pipparade, pipswap } }`; it never writes
another game's save. Each game takes its own number when it opens, adds it with its own save code and shows a toast;
a game never opened keeps the gift waiting. The row says Sent for the rest of the day and what still waits.

**Time away.** Nothing runs while the app is closed or hidden. The save keeps `at`, the time of the last
auto roll. Coming back, `PipFarm.away(s, now)` pays `floor(rolls x expected(s))` for the auto-roller's
rolls since then, at most 8 hours. `expected(s)` is the exact average roll (sums over each face with the
Binomial count of the other dice; tested against 60,000 real rolls). A clock set back pays nothing. After
a minute or more away, a **Welcome back** panel says how long and how much. While open, a 250 ms check
rolls the auto-roller for real (a gap of 4 or more rolls is paid as time away).

**Pause** (button, P; Esc or Resume ends it): the farm rests, nothing grows, not even while closed; it
reopens resting. Exit and hiding the page only save, so time away counts. No notifications, no reminders.

**Numbers**: `PipFarm.fmt`: 999, 1.2K, 34.5K, 678K, 1.2M, B, T, Qa, Qi, then `4.2e21`; cut, never rounded up.

**Reduced motion**: the dice do not tumble and the auto-roller bar is not drawn (its text stays).

Saved in `og.pipfarm.v1`:
`{ v: 1, pips, field, life, best, rolls, faces, lv: { dice, auto, soil, weed, pair, lucky }, seeds, replants, goals, at, paused, tr: { day, done: [game ids] } }`
(`PipFarm.readSave` mends bad values). Stats: one record per replant: replants, best field, seeds earned.

## Files

```
games/pipfarm/        index.html, pipfarm.css, pipfarm.js (logic), pipfarm-ui.js (field, shop, panels, timer)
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
```
