# Pip Swirl

A turn-based orb puzzle with a hero team. Drag one orb around a 6 x 5 board: every orb it passes swaps with it. Let go,
and every line of 3 or more of one kind pops; the orbs above fall, new ones drop in and new lines pop too. Each set is
one combo, and the combo count makes every hit bigger. Your 4 heroes hit for the sets of their own kind; foes strike
when their dial reaches 0.

Folder `games/pipswirl/`, menu group **Adventure**. Back to the [main README](../../README.md).
Design, mocks and sims: `offline-apps-design/orb-game/` (README, `foe-art/`, `progression/`). Our own name, orbs,
heroes, foes, maths, rules text and art (style B, ink + wash). **Light mode only** (`data-theme-only="light"`), like
Pip Climb and Bug Path. Offline: everything is drawn on canvas; nothing comes from outside.

## Files

| File | What |
|---|---|
| `pipswirl.js` | Engine, no DOM: orbs, board, sets, cascades, the drag path, damage, dials, foe tricks, 15 heroes (leaders, skills), 8 stages, 8 places, Moon Gate rules, 18 quests and the quest of the day. A fight state is plain JSON with its own random numbers (mulberry32 in `st.r`), so a saved fight plays on the same. |
| `ps-steep.js` | Steep paths (v1.185.0), no DOM: the per-stage numbers (`SET`) and the builder the engine calls (`PS.STEEP`). Loaded before `pipswirl.js`; Node requires it. |
| `ps-climb.js` | Long Climb (v1.188.0), no DOM: the place (joins `PS.PLACES`), each wave's foes from the local date, growth, rests, one try a day, rewards, the save part (`prog.climb`). |
| `ps-helper.js` | Helper (v1.188.0), no DOM: losses in a row per place (`prog.lost`), which friend is offered. |
| `ps-climb-ui.js`, `ps-climb.css` | The Long Climb card (20-wave ladder), its end card, the Pause Leave line; the Helper card style. |
| `ps-kin.js` | Kin (v1.191.0), no DOM: Fur / Wing / Hardy for each hero, the 3 kin bonds, `bondOf`. Loaded before `pipswirl.js`; the engine reads a bond like a team skill. |
| `ps-duo.js` | Duo moves (v1.191.0), no DOM: the 5 partner pairs, `ready`, `use` (both skills + a bonus on the fight state). |
| `ps-team.css` | The Duo star between two team cards, Duo and kin lines. |
| `ps-bloom.js` | Bloom (Lv 4), no DOM: the 15 passives, the Bloom fight (place `bloom` in `PS.EXTRA`), cost, pay / win, the save part (`prog.bloom`). |
| `ps-bloom-ui.js` | The Bloom part of a hero card and the end card of a Bloom fight. |
| `ps-rush.js` | Swirl Rush, no DOM: the meter, groups, pop (fall, refill with no ready line), the bonus. Off by default: then no Rush state at all. |
| `ps-rush-ui.js`, `ps-rush.css` | The camp switch, the fight's Rush button and meter, the calm intro, taps, keys and the gold rings. |
| `ps-prog.js` | Progress, no DOM: shards and Crests, first clears, stars, the daily first win (local date), +1 repeats, the 8+ combo bonus, building, recruits, levels, the team, quest rewards, the Monday Moon Gate week, the save (`load` / `fix`). |
| `ps-art.js` | Orbs with glyphs, the day hill, tray, hedges, hidden orbs, dials, foes and 15 heroes in style B, shards, the Crest, camp places. Each foe and hero is drawn once per size into a sprite (and a white one for the hit flash). |
| `ps-board.js` | The fight screen: scene, team cards, HP, readout, board, the drag (mouse, touch, Calm, Tap path, keyboard) and the show of a turn. |
| `ps-text.js` | How to play and the Library (heroes, foes, orbs, places, Moon Gate weeks), built from the engine tables. |
| `ps-ui.js` | Camp, hill, places, build, heroes, Notice Board, cards, the fight, win / loss, pause, save, stats. |
| `../../tools/pipswirl-bot.js`, `../../tools/pipswirl-sim.js` | Dev only: the human-like player (tunes the stages), the route bot (quests) and the balance sim. |

## The drag

| Rule | |
|---|---|
| Pick up | Press any orb (not a hedge or a hidden orb). Nothing counts yet. |
| Move | 8 ways (the Straight Maze: 4). Entering a cell swaps the orb there. A fast finger that skips cells walks through them. |
| Timer 5 s | Starts at the **first swap**. Let go, or the time runs out. Sprout leads: +2 s (Lv 3: +3 s). Still Air: +3 s once. |
| Calm | No clock, 20 steps (Sprout leads +5 / +8, Still Air +8), then the orb drops. |
| Tap path | Tap an orb, then cells next to it; numbers on the board; Undo; Go. 20 steps. |
| Keyboard | Arrows move the cursor; Space or Enter picks up; arrows and Q E Z C move the orb; Space or Enter drops; Backspace undoes (Calm, Tap); Escape before a swap puts it back. |
| No swap | Not a turn: the foes do not count down. |

## Sets, combos, damage

- A line is 3+ of one kind in a row or column. Touching lines of one kind join (4-way) into one set. Each set is a combo. Sets from the drop count. Stone (`X`) and hedges (`#`) never match.
- **hit = attack x (sum of set sizes / 3) x combo x element x leaders**, rounded. combo = 1 + 0.25 x (combos - 1) (Lumen leads: 0.3 / 0.35).
- Element: Ember > Leaf > Wave > Ember (x2; x1/2 the other way); Sun and Moon beat each other (x2). A set of **5+** of a hero's kind hits every foe.
- **Gleam** (v1.185.0): in a fight, a set of 5+ leaves one Gleam orb of its kind on its last cell (lowest, then rightmost). A Gleam counts as 2
  orbs in a set, for hits and heals (`s.gm`). It moves and falls with its orb (`b.g`; an older saved board without it gets zeros). Quests make none.
- **Smart aim** (v1.185.0, `PipSwirl.smartAim`): with no foe tapped, every single hit (3-4 sets) of a turn goes to one foe: a foe this turn
  beats (most max HP first), else the lowest dial, else the one the turn hurts most; a foe the turn cannot hurt (Prism, Bubble) is skipped.
  A tapped foe wins (`st.aimSet`); tap it again for smart aim; a new wave goes back to smart aim. Skill blasts with no tap pick the foe they hurt most.
  The fight shows the pick with a dashed ring and an Auto tag; a tapped foe has a solid ring.
- **Danger** (`PipSwirl.danger`): when the foes at dial 1 together (after guard leaders and team skills) would knock the team out, their dials
  get a cracked red heart, the HP bar turns red with the word Danger, and the turn's words say so.
- Heart sets heal 40 x (sizes / 3) x combo (Ripple leads x1.5 / x2). Trials have no Heart orbs: their element's sets heal.
- Worked example (tests): Cinder 30, Ripple 28, Sprout 26, Dusk 32; 7 combos (x2.5) on Puddle Toad (Wave, 900): 130 + 160 + 70 + 38 = 398, the Toad goes to 502; +100 HP.
- Thorn Snail Shell: x1/2 under 5 combos. Glare Wasp: 3 Stone for one drag. Shade Bat: heals another foe 15%. Old Gloom: every 2nd strike hides 6 orbs for the next drag. Bosses hit 15% harder each strike.
- New in v1.185.0 (Steep paths): **Burr Beetle** (Leaf) each strike puts a burr on 2 orbs (`b.f` = 2): moving onto one ends the drag there
  (that swap counts), a burr orb cannot be picked up, it goes when it pops, Brine's Wash clears it. **Prism Crab** (Wave): drags hurt it only on
  a turn with sets of 3+ kinds (Hearts do not count); skills always do. **Foam Frog** (Ember): the first 4 hits pop its bubble and do 0.
  **Tick Cricket** (Sun): while it stands, drags are 1 s shorter (never under 3 s; Calm, Tap: 4 steps fewer, never under 8).

## Heroes (15, earned, never rolled)

Each has a leader skill (the first hero of the team; tier 2 at Lv 3) and a board skill (turns at Lv 1; Lv 2 -1, Lv 3 -1 more, never below 2). Levels never change attack or HP. Start: Cinder, Ripple, Sprout. Recruit Coalby (40 Ember) and Misty (40 Wave). The rest from first clears: Glint (Meadow), Dusk (Brook), Moss (Bramble), Goldie (Lantern Path), Sable (Moon Pool), Brine (Wave Trial), Flint (Ember Trial), Tansy (Straight Maze), Hollow (Boss Rush), Lumen (all 18 quests). Lv 2: 10 shards of the hero's kind (Sun and Moon: Glow), Lv 3: 20 + 1 Crest.

The Library and the hero card show Lv 1 / Lv 2 / Lv 3 side by side (skill turns, leader value and tier, cost), mark the
level you have, and the next level's cost (`PS.levels(id)`, `PSText.lvTable`).

## Team skills (`PS.TEAM_SKILLS`)

Small bonuses for heroes that fight together, on for the whole fight. At most 2 are on: the first ones in this list.
They only help a good drag: none of them hits for you. Shown on the team screen, the stage card and the Library (Teams).

| Team skill | Needs | Does |
|---|---|---|
| Hearth | Cinder + Coalby | Team HP +5% |
| Tide Pool | Ripple + Brine | Foe hits ×0.95 |
| Deep Roots | Sprout + Moss | Shell foes take full damage from 4 combos (not 5) |
| Pack | 3 heroes of one element | Those 3 hit ×1.05 on drags |
| Twilight | Sun + Moon | A turn with 5+ combos counts 1 more (once a turn) |
| Rainbow | 4 different elements | A turn with sets of 4+ kinds: all hit ×1.1 |
| Steam | Ember + Wave | +1 s drag (Calm, Tap: +2 steps) |
| Rain Garden | Wave + Leaf | Heart heals ×1.1 |
| Wildfire | Ember + Leaf | Ember orbs drop a bit more (6 of 31 refills, from 5 of 30) |

Fresh boards never change; only refills lean. In a Trial only the heroes that may fight there count.

## Steep paths (`PS.STEEP`, `ps-steep.js`, v1.185.0)

Each hill stage has a Steep path (`s1h` ... `s8h`), opened by 3 stars on the stage: a toggle on the stage card, Easy path | Steep path.
6 orb kinds, 3 waves, foe HP x and hit x per stage (`PS.STEEP_SET`), and one trick foe joins wave 2: Meadow and Mill Burr Beetle, Brook and
Cloud Steps Foam Frog, Bramble and Moon Pool Prism Crab, Lantern Path and Sun Peak Tick Cricket. No stars; par = stage par + 2. First clear:
1 Crest. First win today: +4 of the stage's shard (later wins +1). Saves keep them in `first`, `today` and `best` like any place.

## Long Climb (`ps-climb.js`, v1.188.0)

A place to build after Sun Peak (20 Ember + 20 Glow). Once a day by the device's local date: 20 waves; waves 1-3 one foe, 4-10 two,
11-20 three, each from Ash Moth, Puddle Toad, Thorn Snail, Glare Wasp and Shade Bat, picked from the date (`PSClimb.pick`: the same all day,
new each day). Base `hpf` 0.18, `hitf` 1.8; each wave foes +10% HP and +6% hit (`grow`). Team HP carries over; after waves 5, 10 and 15
the team heals 30% (`P.rest`, shown as "Rest: +N HP"). Starting uses today's try (`prog.climb = { day, done, last, best }`); a loss or
Leave (Pause) ends it and keeps what you earned: every 5 waves cleared +3 shards of the reward pick, all 20 +1 Crest. Camp keeps a climb for
Continue. The camp map has 8 spots, so Long Climb shows in Places and Build, not on the map.

Lean pass (200 dates, `tools/pipswirl-sim.js 200 climb <lv> <team>`): casual Lv 2 Cinder Ripple Sprout Glint reaches wave 5 on 88.5%, 10 on
6.5% (mean 6.8); casual Lv 2 Glint Goldie Dusk Sable 98 / 55 (9.3); good Lv 2 same team 15+ 18.5%, all 20 1%; good Lv 3 15+ 37.5%,
all 20 5.5% (14.3).

## Helper (`ps-helper.js`, v1.188.0)

After 2 losses in a row at one place (Give up counts), the next stage or place card offers a friend: the first of Dusk, Moss, Ripple, Brine,
Sprout that is not the team's leader. Go with them: only their leader skill joins at tier 1, as one more leader (`st.helper`,
`PS.helperLead`); they do not fight and add no HP of their own (Moss's HP x and Ripple's +10% still apply to the team). Stars and drops are
the same. A win ends the offer (`prog.lost`); never in quests or the Long Climb. Casual Lv 1 with Dusk, 200 runs: Brook start team 90 → 99.5,
Bramble 89 → 97, Cloud Steps 58.5 → 94, Sun Peak 36.5 → 75. The 200-run stage numbers without a Helper are the same as in v1.185.0.

## Duo moves (`ps-duo.js`, v1.191.0)

Two partners side by side on the team (either order), both skills ready: a star shows between their cards (fight). Tap it, then Use:
both skills fire (the first partner's first), plus a bonus, and both count their full skill turns again (`WAIT` 0: with 1 extra turn a
Duo was worth no more than 2 skills). Using either skill alone still works.

| Duo | Partners | Bonus |
|---|---|---|
| Forge | Cinder + Coalby | Ember heroes hit x1.5 this turn (`st.boost`) |
| Tide Wall | Ripple + Brine | Foe hits x0.7 for 2 turns (`st.ward`) |
| Old Grove | Sprout + Moss | Leaf heroes x1.3 and Shell foes take full damage this turn (`st.shellOff`) |
| Dawn | Glint + Goldie | Sun heroes hit x1.5 this turn |
| Moonrise | Dusk + Sable | Foe hits x0.7 for 2 turns |

The bots use a Duo when one is ready, and hold a skill 1 turn when its partner is 1 turn away (`DUO=0` turns this off in the sim).
Casual Lv 1, 200 runs, off → on: Sun Peak (Glint, Goldie, Cinder, Ripple) 37.5 → 48 (good 97 → 97); Ember Trial (Cinder, Coalby, Flint)
42 → 43.5; Wave Trial (Ripple, Brine, Misty) 77.5 → 77.5; Leaf Trial (Sprout, Moss) 19 → 18; Moon Pool (Dusk, Sable, Cinder, Ripple)
86 → 84.5. Short fights end before a Duo lines up; it pays in long ones.

## Kin (`ps-kin.js`, v1.191.0)

Every hero is Fur (Cinder, Coalby, Ripple, Goldie, Sable, Hollow), Wing (Misty, Glint, Lumen, Dusk) or Hardy (Flint, Brine, Tansy, Moss,
Sprout). 3 of one kin on the team turn on its bond, on top of the 2 team skills (1 bond at most; with 4, the kin with more): Warm Coats
(Fur) team HP +5%, Flock (Wing) +1 s drag (Calm, Tap: +2 steps), Hard Hides (Hardy) foe hits x0.95. Shown on the team screen and stage
card ("Kin bond: ..."), in the Library (Teams: kin bonds and Duo moves; Heroes: each hero's kin and Duo partner).
The start team + Glint has no bond, so stages 1-5 do not change. Casual Lv 1, off → on: Cloud Steps (Goldie, Cinder, Coalby, Ripple: Warm
Coats) 73.5 → 77.5; Glow Trial (Glint, Goldie, Lumen, Dusk: Flock) 55.5 → 55.5 (the bots do not model time); Leaf Trial (Tansy, Moss,
Sprout: Hard Hides) 100 → 100.

## Bloom (`ps-bloom.js`, Lv 4)

A hero at Lv 3 can Bloom (hero card): pay 30 shards of its kind (Sun and Moon: Glow) and 2 Crests (`prog.bloom[id]` = paid), then win the
Bloom fight alone: just that hero, 3 waves (1, 2, 2 foes) of the foes its element beats (no Shell or Prism: one hero has one kind of set).
Every Bloom foe has the same numbers (900 HP x `hpf` 0.22 x `FIT[hero]` x (1 + 0.2 a wave), hit 55, dial 3), so no hero meets harder foes;
`FIT` evens out the heroes. A loss keeps the payment. A win sets the hero to Lv 4: Lv 3 skill turns, attack, HP and leader skill, plus one
passive while the hero is on the team (`st.bp`, read like a team skill; `own` = this hero hits x, `hold` = once a fight a knockout hit leaves
1 HP).

| Hero | Passive | Hero | Passive | Hero | Passive |
|---|---|---|---|---|---|
| Cinder | Ember orbs drop more | Coalby | hits x1.15 | Flint | hits x1.15 |
| Ripple | Heart heals x1.15 | Brine | Hold Fast | Misty | Wave orbs drop more |
| Sprout | +1 s drag | Tansy | Leaf orbs drop more | Moss | Team HP x1.08 |
| Glint | 5+ combos count 1 more | Goldie | hits x1.15 | Lumen | +1 s drag |
| Dusk | foe hits x0.93 | Sable | Moon orbs drop more | Hollow | hits x1.15 |

Bloom fight, Lv 3, 200 runs: good 73-95% for every hero (Hollow 73, Flint 76.5, Lumen 78 ... Moss 95.5), casual 26-73% (Sprout 26 ... Tansy
73.5). Lv 4 teams: Sun Peak casual (Glint, Goldie, Cinder, Ripple) Lv 3 79 → Lv 4 86; Boss Rush good (Glint, Goldie, Dusk, Sable) 79.5 → 87;
Long Climb good Lv 4 15+ 59%, all 20 17.5%; Sun Peak Steep good Lv 4 87. Stage numbers at Lv 1 do not change (Sun Peak casual Lv 1 48).

## Swirl Rush (`ps-rush.js`, opt-in)

A camp switch: **Off** (the default), **On** (8 s) or **No clock** (6 taps). With Off nothing in a fight changes: no Rush state at all,
seeded fights play the same (test). With it on, each turn's combos past 3 fill a meter (6). When it is full, a ⚡ Rush button lights up by
Pause. The first time, a calm card explains it and nothing runs until Start. In a Rush you do not drag: tap a group of 3+ touching orbs of
one kind (4-way; not Stone or hidden orbs) to pop it. A gold ring marks every group you can pop. The orbs above fall, and new ones drop
in with no ready line. Each pop adds 5% to your next drag's hits, up to +50% (`st.rushX`, gone after that drag). Twice a fight. On: 8 s
from your first tap (Done ends it early). No clock: 6 taps, no timer. With reduced motion, On plays as No clock. Keys: arrows move the
cursor, Space or Enter pops the group under it. Words for screen readers on every pop.

Tuning (the design's 2% a pop and a meter of 8 changed nothing): now 5% and 6. The bots pop the biggest groups: casual 4 in 8 s, good 8,
both 6 with No clock. 200 runs, Off / On / No clock: Sun Peak casual 48 / 52 / 50, good 97 / 95.5 / 96; Moon Pool casual 54 / 53.5 /
54.5; Boss Rush good Lv 3 79.5 / 78.5 / 79.5; Sun Peak Steep good Lv 2 52 / 52 / 53.5. A Rush comes 0.4 times a fight for a casual player,
1 for a good one. Stages 1-5 with it on: Meadow 100, Brook 100 (start team 90.5), Mill 95, Bramble 89, Lantern Path 76.5, the same.
It is an extra for fun, not a must: slow and fast players come out about the same.

## Progress

| Part | Rule |
|---|---|
| Shards | Ember, Wave, Leaf, Glow. Each stage drops one kind. |
| First clear | Once a place: a stage +20 of its shard, plus a hero, Crests or a plot (see `STAGES` / `PLACES`). |
| Stars | 1 win, 2 within par turns, 3 also HP 50%+. Each new star +2. |
| Daily | Each place's first win on the device's local date: the full drop (6-12); later wins that day +1. An 8+ combo turn in today's first win +2. A loss gives nothing and keeps today's first win. |
| Help | A place card says what its foes are weak to (`PipSwirl.weakTo`: the elements that beat them, most foe HP first). A lost fight shows one tip (`PipSwirl.tip`): under 3 combos a drag, make more sets; else the element that beats the foes, if no hero (or the leader) has it; else dials, Hearts and skills. Foe bars show the HP left. |
| Build | Leaf Trial 25 Leaf, Wave Trial 25 Wave, Notice Board 15 Leaf + 15 Wave, Ember Trial 25 Ember, Straight Maze 20 Wave + 20 Leaf, Glow Trial 25 Glow, Moon Gate 20 each, Boss Rush 30 Ember + 30 Glow, Long Climb 20 Ember + 20 Glow (350 in all). A plot opens with a stage's first clear. |
| Trials | One element only (Glow: Sun and Moon), 1-4 heroes, no Heart orbs. |
| Moon Gate | A rule per Monday-to-Sunday week, in turn: Stone Rain, Small Board (5 x 4, foes 70% HP), Fog Week, Mirror, Big Sets (4+ only, foes a quarter of their HP), Two Leaders. 10 shards of your pick a day, 2 Crests for the week's first win. |
| Notice Board | 18 quests in 3 packs: one drag on a fixed board, no new orbs drop in (every set is yours). First clear +4, a finished pack +1 Crest, all 18: Lumen. Quest of the day (board and goal from the date): +5. |
| Never | No energy, no timer on screen but the drag, no pay, no ads, no gacha, no random loot. |

Save `og.pipswirl.v1` = `{ v: 1, prog, mode, run }`. `PSProg.load` cleans every field (unknown heroes and places dropped,
numbers clamped, a team with a hero not owned goes back to the start team); a newer `v` or a broken save starts again;
a saved fight is kept only if `PipSwirl.valid` passes. The menu's Continue reads `run`.

## Balance (tools/pipswirl-sim.js)

The stages are tuned for a **human-like player** (`playHuman` in `tools/pipswirl-bot.js`), not a solver. A person with
a finger and 5 s picks up an orb that looks good, pushes it a few steps, each step the one that makes the most sets right
now, and lets go once they see enough. Casual: tries 3 starts, up to 10 steps, stops at 2-3 sets, 13% of steps slip to a
wrong neighbour, ignores colours. Good: 6 starts, 14 steps, stops at 3-4 sets, 10% slips, prefers the team's kinds.
Both use skills when ready. Assumption (pinned in the tests): on a random 6 x 5 board a casual drag makes about 2-3
combos with drops (2.83 measured), a good one about 3-4 (3.77). The old route bot (K sets, beam search) stays for quests.

Win %, 100 runs, team Cinder (lead), Ripple, Sprout, Glint (stage 1: the first 3), `node tools/pipswirl-sim.js 100 <place> <lv> <team>`:

| Place | casual Lv 1 | casual Lv 2 | good Lv 1 |
|---|---|---|---|
| 1 Meadow | 100 | 100 | 100 |
| 2 Brook | 98 | 99 | 100 |
| 2 Brook, the 3 start heroes (v1.185.0: foe hits 2.0 → 1.6) | 90 (was 61.5) | | |
| 3 Mill | 95 | 99 | 100 |
| 4 Bramble | 83 | 93 | 100 |
| 5 Lantern Path | 75 | 64 | 99 |
| 6 Cloud Steps | 43 | 56 | 95 |
| 7 Moon Pool | 48 | 46 | 97 |
| 8 Sun Peak, start team | 2 | | 63 |
| 8 Sun Peak, earned: Glint, Goldie, Cinder, Ripple | 29 | 42 | 90 |
| 8 Sun Peak, earned: Dusk, Glint, Goldie, Sable | | 76 | |
| Leaf Trial (Sprout, Moss) | 21 | 23 | 69 |
| Wave Trial (Ripple, Misty, Brine) | 76 | 85 | 91 |
| Ember Trial (Cinder, Coalby, Flint) | 37 | 48 | 82 |
| Glow Trial (Glint, Goldie, Dusk, Sable) | 35 | 36 | 85 |
| Straight Maze (Dusk, Glint, Cinder, Ripple) | 26 | 38 | 79 |
| Moon Gate, Stone Rain (same team) | 18 | 16 | 74 (Lv 2: 80) |
| Boss Rush (Glint, Goldie, Dusk, Sable) | 0 | 0 | 25 (Lv 3: 57) |

v1.185.0 (smart aim, Gleam, the Brook / Cloud Steps / Moon Pool retune), casual Lv 1, 200 runs, before → after: Meadow 100 → 100,
Brook 98.5 → 100, Mill 97.5 → 95, Bramble 85.5 → 89, Lantern Path 76.5 → 76.5, Cloud Steps 52.5 → 58.5 (hpf 0.15 → 0.17),
Moon Pool 53.5 → 54 (hpf 0.22 → 0.23), Sun Peak 31.5 → 36.5; good Sun Peak 92 → 93, good Boss Rush 32.5 → 39.
Steep paths, good Lv 1 (Cinder, Ripple, Sprout, Glint): Meadow 59, Brook 66, Mill 72, Bramble 61.5, Lantern Path 65.5, Cloud Steps 58,
Moon Pool 64.5; Sun Peak (Glint, Goldie, Dusk, Sable) good Lv 2 52, casual Lv 3 13; casual Lv 2 Brook 9, Bramble 6.
The human bots see burrs (casual on 60% of turns, good 90%) and use 80% of their steps while Tick Cricket stands.

Moon Gate by rule, good Lv 2: Stone Rain 80, Small Board 69, Fog 76, Mirror 90, Big Sets 70, Two Leaders 95.
Stage par is about a casual player's turns, so 2-3 stars come with a good drag. Pace with these rates (daily player,
4 plays a day): a casual player has all 15 heroes on 76% of saves by day 35 and 99% by day 42; a good one 84% / 99%
(`offline-apps-design/orb-game/difficulty/`).

## Tests

`tests/logic-pipswirl.test.js` (board, drag, sets, cascades, the worked example, elements, Hearts, dials and tricks,
skills, leaders, levels, drops by date, build, Trials, Moon Gate, quests solved by the bot, the save, a balance check) and
`tests/e2e-pipswirl.js` (3 sizes, mouse and touch drags, Calm, Tap path, keyboard, a win and a loss, the rewards card,
build, team pick, recruit and level, a Trial, a quest, How to play, Library, reduced motion, 0 outside requests).
