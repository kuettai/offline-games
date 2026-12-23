# Pip Parade

A block-chain party game (Adventure, v1.138.0; themed backdrops v1.164.0; heroes, skills, levels and wind-ups v1.141.0; Library v1.145.0; Captain and Ultimates v1.147.0; fight feel v1.162.0). Pip, Peg and Brew walk through the house at night and fight dust pests on their own; you tap hero-coloured blocks, or chains of 2 or 3, for their skills. The mechanics follow a 2015 block-chain party game; all names, words and art are our own. Design: `offline-apps-design/block-quest/README.md`.

## Files

Plain scripts, no modules and no build step. `index.html` loads them in this order and `sw.js` precaches each one.

| File | What |
|---|---|
| `pipparade.js` | The rules only. No DOM. `PQ.newRun(stage, charm, seed, party, lv, sk, cap)`, `PQ.tick(S)` (0.1 s), `PQ.step(S, sec)`, `PQ.tap(S, i)`, `PQ.useCharm(S)`, `PQ.groups(lane)`, `PQ.valid`. Effects go to `S.fx` for the page. |
| `feel.js` | `PQFeel` (v1.162.0): no DOM, no state. `PQFeel.plan(events, ctx)` turns one batch of `S.fx` into timed shows (a hero's move, then one `imp` per hit, hurt or heal, with its hit-stop, knock-back and shake). Design: `offline-apps-design/block-quest/battle-feel/README.md`. |
| `gear.js` | `PQGear` (v1.163.0): gear and loot rules, no DOM. 22 items (`ITEMS`), drops (`DROP`, `PITY`, `award`), dust (`give`, `UP_COST`, `upgrade`), wearing (`wear`, `why`, `EPIC_MAX`), the local day (`today`, `newDay`), `fix` for old saves, `stats` for `PQ.newRun`'s 8th argument. |
| `art.js` | `PQArt`: every picture as soft-3D SVG (shared gradients added once by `PQArt.defs()`). |
| `library.js` | `PQLib` (v1.145.0): builds the short How to play and the Library pages as HTML from the PQ tables. No state, no clicks. |
| `bg.js`, `bg.css` | `PQBack` (v1.164.0): each room's backdrop as inline SVG, no DOM (`build(stage, { theme, w, h, n, boss, id })`: far, mid, floor, ambient bits, the HP band). `bg.css`: the ambient motion. Design: `offline-apps-design/block-quest/backgrounds/README.md`. |
| `gearui.js` | `PQGearUI` (v1.163.0): item art and tiles, the Home gear row and stage tags, the gear sheet (slot, compare, bag), the win panel's loot card, the fight mark. |
| `ui.js` | Home (stage, party, skills, charm), the fight (scene, party, lane, charm), pause, end, How to play, Library views and clicks, save. Test hooks `window.PQUI`. |
| `pipparade.css`, `gear.css`, `index.html` | The page. Light and dark from the app theme; reduced motion turns movement off. |

## Rules in short (v1.141.0)

| Part | Rule |
|---|---|
| Party | Pick 3 of 6 before a stage: Tuff (Tank, HP 200), Pip (Knight, 190), Nip (Rogue, 110), Peg (Archer, 100), Zap (Mage, 95), Brew (Healer, 110). Pip, Peg and Brew from the start; Zap opens at 3 stars in all, Nip at 6, Tuff at 9 (`PQ.UNLOCK`). Each hero hits a little on its own. |
| Front | The hero with the most HP + shield right now takes melee hits (`PQ.frontHero`); Tuff's Taunt holds the front. |
| Skills | Each hero knows 3 skills and brings 1 (`HEROES[id].sk`, `S.sk`). Skill 2 opens at level 2, skill 3 at level 4 (`PQ.SK_LV`). Every block of the hero fires it; a chain of 1 / 2 / 3 multiplies its numbers by 1 / 2.2 / 3.6 (`PQ.MUL`), a 3-chain adds the skill's bonus. Full table: the Library's hero cards, or `PQ.skillText(id, k)`. |
| Guard | Pip Guard, Tuff Wall and Taunt, Brew Bubble are guard skills: fired while a big attack winds up, it lands at 25% (`PQ.BLOCKED`). A stun only holds the wind-up. |
| Lane | 8 slots. One block a second in a fight, colour from the heroes still up. Blocks slide in from the right and slide left to close gaps; a new chain flashes. Full lane: no new blocks. A fallen hero's blocks leave. |
| Chains | Same colour side by side join, up to 3, from the left. A tap fires the whole chain. Charm +1 / +2 / +5. |
| Charm | Pick 1 of 2. Full at 20. Night Light: 70 to every foe, stun 2 s. Warm Bottle: all +60, 30 shield. |
| Foes | Dust Bunny (melee 16), Pea Flicker (ranged 14, any hero), Lid Guard (18; half damage until a lid-off skill; winds up Big Bonk 40 on the front hero every 9 s), Sponge Medic (heals another foe 15), Dust King (boss 600 HP, 28 hits, winds up Dust Storm 60 on all every 7 s, calls a Bunny at 2/3 and 1/3). Wind-ups show a 2.5 s bar. |
| Stages | Hallway, Kitchen, Bathroom, Stairs, Attic (boss), each with a foe HP and hit scale (`STAGES[i].hp`, `.hit`). After each wave the party rests: +20% max HP (`PQ.TUNE.rest`). A wave over 30 s: foes hit +20% for each 30 s. |
| Levels | XP to every hero in the party at the end of a stage (win 12 + 6 x stage + 3 x stars, loss 5 + 3 x stage). Levels 1-5 at 0 / 30 / 80 / 150 / 250 XP; each level +4% HP and damage. |
| End | All three down: lost. All waves: won. Stars 1 win, 2 all three standing (a woken hero counts), 3 also 60% party HP. A win opens the next stage. |
| Landscape | `(orientation: landscape) and (max-height: 500px)` (v1.142.0): in a fight the app bar hides (Exit is in the pause panel), hero chips sit in the top bar, the room is full width with units at their portrait px spots, and the next wave waits faded past a door (landscape only). Lane along the bottom, charm at the right edge. Home: stage and party left, skills, charm and Start right (Start sticks to the bottom). |
| How to play | 6 short lines with icons (win, tap, chains, red bar + guard, charm, stars), numbers from `PQ.MUL`, `BLOCKED`, `METER`, `STAR_HP`, and a Library button. |
| Library | v1.145.0 (design `offline-apps-design/block-quest/library`). From Home (with a seen count, `15/18`), How to play, the pause panel and the menu sheet; Back returns where it came from (a fight comes back paused, its panel open; Escape too). Tabs: **Heroes** (card: HP each level, XP, 3 skills as 1/2/3-block numbers and the 3-chain bonus, shut skills dim; tab note: XP, skill levels, the rest heal), **Foes** (the Dust King with a gold boss tag; card: weak spot, answer, big hit, rooms), **Big hits** (Big Bonk, Dust Storm: who it hits, the bar, guard answer `n x BLOCKED`, every guard skill), **Blocks**, **Charms**. A hero is `?` until its stars, a foe and its big hit until a stage with it is open (no new save field). Lid answers come from the skills' `lid: 1` flag. Landscape: the app bar hides, one top row, list and card side by side. |
| Captain | v1.147.0 (design `offline-apps-design/block-quest/ultimate`). On Home, under Party, tap 1 party hero at Lv 3+ for the crown (`PQ.CAP.lv`; tap again: no Captain). Its blocks are 35% of the spawns, the other two share the rest (`PQ.CAP.share`; even again while it is down). Each Captain block used lights 1 of 5 gold pips on its card (landscape: its top-bar chip); a 3-chain lights 3. At 5 a **gold block** (`'*' + id` in `S.lane`) drops in: it takes a slot, waits while the lane is full, never chains and does not fill the charm; one at a time (the bar holds at 5 while it waits). It fires only in a fight; a fallen Captain's gold block leaves with its blocks. |
| Ultimates | `PQ.ULT` (damage at Lv 1, +4% a level): Tuff **Iron Hug**, only while a big attack winds up: it lands at 0, no damage 0.5 s. Pip **Thimble Charge** 35 to the front foe, lid off, stun 1.5 s. Nip **Shadow Dance** 3 x 14 on the weakest foe, x2 under half HP. Peg **Clothesline** 35 to every foe, lids off. Zap **Static Storm** 15 to every foe each second for 3 s, every wind-up starts over. Brew **Full Pot** all heal 5%, a fallen hero wakes at 25%. A gold banner names it. |
| Backdrops | v1.164.0 (design `offline-apps-design/block-quest/backgrounds`). Each room: a far layer (the wall strip: Hallway wallpaper, door, arch window, frames and sconce; Kitchen cabinets, tiles, clock, window, stove and kettle, fridge; Bathroom tiles, towel, mirror, window, tub; Stairs flights, photos, round window; Attic rafters, round windows, bulbs, boxes), a mid layer (edge props) and a floor pattern, built once per stage, theme, size and boss swap (SVG patterns for tiles). Each wave stands at its own spot: the walk scrolls every layer **left**, far 30%, mid 60%, floor 100% (Web Animations, transform only). Up to 10 ambient bits (dust motes, lamp glow, steam, bubbles, a drip, a moonbeam, a swaying bulb) move by transform and opacity in `bg.css` and hold in a hit-stop. The HP bar rows stay free of lines. A shake moves far 25% and mid 50% of the units. The Attic's wave 3 (the Dust King) turns on its walk: darker, the moon clouded, the bulb flickers, a haze that rises with the Dust Storm bar; there far and mid shake 50% / 75%, and the King's hits shake 1.5x (cap 7 px). Reduced motion: no scroll, no ambient motion, no shake. |
| Gear | v1.163.0 (design `offline-apps-design/block-quest/gear`, option C). Each hero has a **Tool** and a **Trinket** slot. 22 items (`PQGear.ITEMS`): 6 Common (green circle), 7 Rare (blue diamond), 9 Epic (purple star). Small numbers: 2-10% of one number each. The 6 Epic Tools fit one hero each and give its skill's 2-chain a taste of the 3-chain bonus (Bash: a 2-chain stuns 1 s). A party wears **1 Epic** (`EPIC_MAX`; `stats` counts only the first if a save has more). Home: a Gear row under Captain (3 party heroes x 2 slots); a tap opens the sheet: the slot's items with a chip each (the first number that changes, On, On Peg, Peg only, 1 Epic, Needs Bash), Wear, Compare (HP, the skill 1 block and 3-chain, auto hit, old and new) and Bag (all 22, `?` until found, +0/+1/+2, Make it +1). In a fight: one rarity mark on the hero card (`S.gm`), an Epic glows under its hero. |
| Loot | A stage's **first win of the local day** always drops 1 item: Common / Rare / Epic 62 / 30 / 8 %, 50 / 38 / 12 on 3 stars, 0 / 75 / 25 in the Attic. Pity: a Rare or better by the 4th fresh drop, an Epic by the 10th. Later wins of that stage that day: **+1 XP** each hero and a 10% chance of a Common; a stage's first play today gets full XP, later losses +1. A double melts into dust (Common 1, Rare 3, Epic 8); dust makes an item +1 (4) and +2 (8). Day = `PQGear.today()`, the device's local date: a new date resets `won` and `played`. No clock check, no timers. Stage cards show Loot or +1 XP; the win panel shows the loot card, the double (+dust) or Played today. Library: a Gear tab (22). |
| Feel | v1.162.0. The engine deals each hit at the tap; the page shows it on a show clock: the tapped blocks fly to the hero, the hero winds up and moves, then the impact (`PQFeel.impactAt`: about 200 / 220 / 270 ms for Pip by chain size) shows the number, the flinch and the bar. Moves: Pip dash and slash, Tuff leap, Nip blink behind the foe, Peg arrow, Zap bolt, Brew hop and bubble; Ultimates grow and glow gold for 380 ms, then a gold flash. Chain 1 / 2 / 3: hit-stop 40 / 70 / 120 ms (game and drawing both freeze), knock-back 10 / 16 / 26 px, shake 0 / 2 / 4 px. Foes: tell 260 ms then hop in (melee), puff then a pea (ranged); every hit flashes and knocks them back; a beaten foe stays for its last hit, then pops, and the walk waits. Big attacks: the foe grows, glows, trembles in the last 0.5 s, dust gathers and the room dims; Dust Storm sweeps the party front to back, hit-stop 80 ms, shake 5. Autos: 4 px nudge, small grey numbers, no stop. Numbers sit above the head, outlined, pop in the stop, rise. Bars (fight, hero cards, landscape chips) drop at the hit and leave a pale trail that drains 260 ms after; heals show a green lead. Bodies breathe. Sparks, arrows, bolts and dust are drawn on a canvas inside the scene. Fast taps: one show per engine event (a tapped hero waits for its last impact, at most 0.5 s), so no hit is lost or doubled. The end panel waits for the last swing (at most 1.4 s). Reduced motion: every show at once, no transform, shake, stop or breathing; numbers sit still; bars jump. Test hook `PQUI.feel()`. |

## Save

`og.pipparade.v1` = `{ v: 1, run, stars, charm, heroes: { id: { xp } }, party: [3 ids], skills: { id: 0-2 }, captain: id | null, gear }`. `gear` (v1.163.0) = `{ own: { id: 0-2 }, on: { hero: [tool, trinket] }, dust, pity: [rare, epic], day: 'YYYY-MM-DD', won: [stage], played: [stage] }`; `PQGear.fix` gives a save without it (or with junk) an empty bag and keeps everything else. A run keeps `S.g` (gear stats at its start) and `S.gm` (card marks); `PQ.fix` gives an old run no gear. `captain` (v1.147.0) is missing in older saves: no Captain; it clears when that hero leaves the party. A run keeps `cap`, `star`, `ults`, `safe`, `storm`; `PQ.fix` gives an old run no Captain. A save from before v1.141.0 keeps its stars and charm and gets heroes at level 1, the party Pip, Peg, Brew and each hero's first skill; an old run in progress plays on (`PQ.fix`). `run` is the whole state (seeded random number kept in it), saved each second, on pause and when the page hides; `null` when the fight ends. Stats id `pipparade` (level `s1`..`s5`; sums: stars, Dust King beaten).

**Pip Farm gifts** (v1.167.0, `js/mail.js`): on open the game takes `OGMail.take(localStorage, 'pipparade')` from the shared mailbox `og.mail.v1`, adds it to save.gear.dust with its own save code and shows a toast "Pip Farm sent you N dust.". No mail: nothing changes. Design: `offline-apps-design/pip-farm-exchange/`.

## Balance

`node tools/pipparade-sim.js 200 [pip:0,peg:0,brew:0 | best | search] [level]` (bot `tools/pipparade-bot.js`: guards wind-ups with a guard skill and keeps guard blocks for them, heals under 40%, fires 3-chains, the biggest chain when the lane is full, the charm when full). Targets at level 1: the first party wins the Hallway 85-95 %; the best party + skill set wins the Attic 40-60 %; no set over ~75 % there. v1.141.0, 200 runs (Night Light / Warm Bottle):

| Stage | First party, first skills | Best pick |
|---|---|---|
| 1 Hallway | 91.5 / 91.5 | 100 |
| 2 Kitchen | 72 / 70.5 | 98.5 |
| 3 Bathroom | 77.5 / 86 | 100 |
| 4 Stairs | 64 / 74 | 100 |
| 5 Attic | 0 / 0 (no guard skill) | 59 / 36.5 (Pip Guard, Nip Shadow, Brew Sip) |

Attic, all 540 party + skill sets (100 runs): 0 over 75 %, top 63 %, median 0 %.

Captain (v1.147.0): `CAP=peg node tools/pipparade-sim.js 200 pip:1,peg:0,brew:0 3` crowns one; `CAP=each` prints none and each Captain. First party (Pip Guard, Peg Shot, Brew Sip), Lv 3, Night Light, 200 runs:

| Stage | None | Pip | Peg | Brew |
|---|---|---|---|---|
| 1 Hallway | 94 | 95 | 94 | 97 |
| 2 Kitchen | 86 | 89 | 97 | 92 |
| 3 Bathroom | 92 | 98 | 98 | 95 |
| 4 Stairs | 91 | 90 | 93 | 92 |
| 5 Attic | 64 | 80 | 76 | 93 |

Gear (v1.163.0): `node tools/pipparade-gear-sim.js 200 3` plays the design's sets (items at +2) through `PQGear.stats`. Pip Guard, Peg Shot, Brew Sip, Lv 3, Night Light, 200 runs:

| Gear | Hallway | Kitchen | Bathroom | Stairs | Attic |
|---|---|---|---|---|---|
| none | 94 | 86 | 92 | 90.5 | 64 |
| best, 0 Epic | 96 | 95 | 91 | 99.5 | 76 |
| best, 1 Epic | 97.5 | 97.5 | 93.5 | 99.5 | 83 |
| 3 Epics worn (1 counts) | 96 | 98 | 92 | 99 | 76.5 |

The best set with 1 Epic is worth about one level (Lv 4 with no gear: 82 in the Attic). Gear never wins the Attic without a guard skill (Lv 1 first party: 0).

## Tests

`tests/logic-pipparade-bg.test.js` and `tests/e2e-pipparade-bg.js` (v1.164.0: every room, theme and size builds clean SVG, the HP band, the walk scrolls left (mid 2x far), layered and boss shakes, the hit-stop hold, the boss room on the wave-3 walk, reduced motion, 844 x 390, 0 outside requests). `tests/logic-pipparade-gear.test.js` (v1.163.0: 22 items and their words, the drop weights, pity, dust and upgrades, wearing and the 1-Epic cap, the daily rule, old saves, every engine hook) and `tests/e2e-pipparade-gear.js` (an old save gets an empty bag, stage tags, a won stage drops gear and Wear it puts it on, a repeat win and a 2nd loss give +1 XP, a double melts, the Epic cap in the sheet, compare, upgrade, the fight mark, a new date, the Library Gear tab, 390 / 320 / 844 x 390, light and dark, 0 outside requests, 0 console errors).

`tests/logic-pipparade.test.js` (fight feel: numbers at the impact, stop 40/70/120, fast taps one show per hit, quiet autos, foe tells, Dust Storm sweep, Ultimate build-up, reduced motion; Captain: crown rules, 35% share, the bar, the gold block in the lane, each Ultimate, old saves; chains and multipliers, skills and bonuses, guard, front, levels, lane, charm, foes, waves, stars, save and old saves, bot, art, lid flags, Library counts and numbers) and `tests/e2e-pipparade.js` (fight feel, light and dark: a flinch after the foe has attacked, numbers wait for the impact, hit-stop 40 and 120, 6 fast taps all shown and bars end on the engine's HP, the killing tap plays its swing, reduced motion has no transform; Captain: the crown pick, pips filling, the gold block, a full lane waiting, every Ultimate fired from the page, 390/320/844/568, light and dark; Library tabs, `?` tiles, a hero card, pause -> Library -> back to the same fight, landscape 844x390 and 568x320; party and skill pick, unlocks, an old save, a wind-up blocked on the page, the lane slide, a won and a lost stage through the page's own buttons, resume from save, pause, keys, 390 and 320, light and dark, reduced motion, 0 outside requests, 0 console errors).
