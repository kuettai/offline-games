# Pip Parade

A block-chain party game (Adventure, v1.138.0). Pip, Peg and Brew walk through the house at night and fight dust pests on their own; you tap hero-coloured blocks, or chains of 2 or 3, for their skills. The mechanics follow a 2015 block-chain party game; all names, words and art are our own. Design: `offline-apps-design/block-quest/README.md`.

## Files

Plain scripts, no modules and no build step. `index.html` loads them in this order and `sw.js` precaches each one.

| File | What |
|---|---|
| `pipparade.js` | The rules only. No DOM. `PQ.newRun(stage, charm, seed)`, `PQ.tick(S)` (0.1 s), `PQ.step(S, sec)`, `PQ.tap(S, i)`, `PQ.useCharm(S)`, `PQ.groups(lane)`, `PQ.valid`. Effects go to `S.fx` for the page. |
| `art.js` | `PQArt`: every picture as soft-3D SVG (shared gradients added once by `PQArt.defs()`). |
| `ui.js` | Home (stage, charm), the fight (scene, party, lane, charm), pause, end, How to play, save. Test hooks `window.PQUI`. |
| `pipparade.css`, `index.html` | The page. Light and dark from the app theme; reduced motion turns movement off. |

## Rules in short

| Part | Rule |
|---|---|
| Party | Pip (Knight, HP 200), Peg (Archer, 90), Brew (Healer, 100). Pip in front. Each hero hits a little on its own (6 / 5 / 3). |
| Lane | 8 slots. One block a second in a fight, colour from the heroes still up. Full lane: no new blocks. A fallen hero's blocks leave. |
| Chains | Same colour side by side join, up to 3, from the left. A tap fires the whole chain. Charm +1 / +2 / +5. |
| Skills | Pip: Bash 18 / Guard 28 + 20 shield all / Big Slam 55, stun 2.5 s, lid off. Peg: Shot 22 back foe / Twin Shot 18 x 2 back foes / Arrow Rain 4 x 14 all. Brew: Sip 25 most hurt / Bubble all +10 and 25 shield / Big Brew all +45, wakes one fallen hero at 30%. Shields last 6 s. |
| Charm | Pick 1 of 2. Full at 20. Night Light: 70 to every foe, stun 2 s. Warm Bottle: all +60, 30 shield. |
| Foes | Dust Bunny (melee 16), Pea Flicker (ranged 14, any hero), Lid Guard (18; half damage until a 3-chain or Big Slam), Sponge Medic (heals another foe 15), Dust King (boss 600 HP, 28 hits, Dust Storm 24 on all every 8 s warned 2 s ahead, calls a Bunny at 2/3 and 1/3). |
| Stages | Hallway, Kitchen, Bathroom, Stairs, Attic (boss). Each has a foe HP scale and hit scale (`STAGES[i].hp`, `.hit`). A wave over 30 s: foes hit +20% for each 30 s. |
| End | All three down: lost. All waves: won. Stars 1 win, 2 all three standing (a woken hero counts), 3 also 60% party HP. A win opens the next stage. |

## Save

`og.pipparade.v1` = `{ v: 1, run, stars, charm }`. `run` is the whole state (seeded random number kept in it), saved each second, on pause and when the page hides; `null` when the fight ends. `stars[stage]` = best stars. Stats id `pipparade` (level `s1`..`s5`; sums: stars, Dust King beaten).

## Balance

`node tools/pipparade-sim.js 200` (bot `tools/pipparade-bot.js`: looks every 0.5 s, heals when someone is under 40%, Guard when Pip is under half, fires 3-chains, the biggest chain when the lane is full, the charm when full). Targets: Hallway 85-95 %, Attic 40-60 %. v1.138.0, 200 runs:

| Stage | Night Light | Warm Bottle |
|---|---|---|
| 1 Hallway | 91.5 | 88.0 |
| 2 Kitchen | 83.5 | 78.5 |
| 3 Bathroom | 75.5 | 74.5 |
| 4 Stairs | 55.0 | 60.5 |
| 5 Attic | 53.5 | 42.5 |

## Tests

`tests/logic-pipparade.test.js` (chains, skills, lane, charm, foes, waves, stars, save, bot, art) and `tests/e2e-pipparade.js` (a won and a lost stage through the page's own buttons, resume from save, pause, keys, 390 and 320, light and dark, reduced motion, 0 outside requests, 0 console errors).
