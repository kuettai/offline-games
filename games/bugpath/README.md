# Bug Path

Tower defense on a paper sheet on a wood desk (Adventure). Bugs walk a fixed path to your store; build towers beside it. Hold every wave to win a stage; stages sit in worlds (v1.97.0). Design: `offline-apps-design/tower-defense/README.md`.

## Fix: Home tap sizes (v1.183.3)

The Worlds back button (`.mhead .wback`) and the marks chip (`.home .wmk`) are 48 px tall, up from exactly 44. Layout rounding sometimes made them 43.9 px, which failed the e2e 44 px tap check.

## Coloured bugs, stage themes, split paths, challenge key rows (v1.182.0)

Design `offline-apps-design/bug-path-2/combo-balance` (user: Storm Rod + Rain Barrel cleared every stage, 5 marks too).
- **Coloured bugs** (`data/themes.js` TINTS, TINT_BUGS): red (fire x¼: Torch hits, Candle and stove burns; White
  Heat, Torch row 4 c, gives full fire), yellow (lightning x¼: Rod bolts, Lamp sparks, Mirror bounces), blue (never
  Wet: `wetBug`). Only plain bugs (Ant, Mite, Beetle, Moth, Roach, Grub, Nurse Ant, Snail, Wasp); kids keep the
  colour. The body in its colour plus a glyph badge (`ui/board.js` tintBadge), a row a colour in the next-wave list
  (`.nw-tint`, aria words), the hit mark shows the factor, the Library's Coloured bugs card (Bugs tab, Garden row).
- **Stage themes** (THEMES: 18 stages, 3-5 of each world): parts `{ k, from, to, every, el }`; `themeUp` in queueOf
  marks 1 in `every` plain bugs (seeded per stage and wave, not every n-th: bugs take gates in turns) as a colour,
  a shield (the Shield Wall rule) or hidden; Flyers: flyer groups x1.3; from `el`, 1 Elite per 20 of the theme's
  bugs (`thEl`, real Elites, not in tierPlan). The stage card says "Theme: ...".
- **Split paths**: Pond Edge, Trunk Room, Car Bay, Skylight: two roads 6 squares apart (no square reaches both).
  Their Challenges keep the old roads and squares (`MAPS[m].chOld`, newGame `opts.ch`). A saved run's tower on a
  square that is road now pays back its gold.
- **Challenge key rows** (`challenge.js` CH_KEYS): 7 challenges have a theme from mid-run and a key box (Rod Sight,
  Storm Rod row 3; Dry Bolt, Storm Rod row 4 c, bolts x1.5 on bugs that are not Wet). They play with your rows of
  their kit towers (`chTree`; no Common); their plans are proven at gold with only the key box (`chPlay`). After a
  loss the sheet shows the tip and a free **Use it** switch. The other challenges stay tree off.
- **Tags**: Fire and Lightning on Pick your towers (`tags.js`).
- **Retune** (bands, 200 runs): 8 x1.2 (its Challenge keeps 1.25 x 0.79095), 16 x0.68, 19 x0.9, 23 x0.95, 27 x0.72,
  29 x0.97, 30 x0.92. The bot builds by both roads on Skylight (`tools/bugpath-sim.js` FAR).
- Sims: `tools/bugpath-core.js` (2-tower bots), `tools/bugpath-cores3.js`, `tools/bugpath-chsim.js`,
  `tools/bugpath-chtune.js`, `tools/bugpath-chrows.js`, `tools/bugpath-hpx.js`.

## Worlds and world maps (v1.170.0)

The user: "the world exploration is not as I expected. Can you review how Plants vs. Zombies 2 does its planet
selection? Also now our Bug Path starts with a random stage sequence too." Design (the PvZ2 review, what looked
shuffled in the v1.169.0 house, the redo): `offline-apps-design/bug-path-2/world-map/README.md`. No game numbers change.

- **Two screens on Home.** A world's map (Home opens on it) and Worlds (`< Worlds` on the map; Esc on the map goes
  there too). The Continue card stays on top when a run is saved.
- **Worlds** (`#wpick`): 6 cards (`.world.wc-N`, play order 1-6) in a sideways scroll-snap carousel (`#wcar`), one
  card in the middle (82%), the next one peeking; 1-6 dots under it. Each card: its room art (`ui/house.js` `room`),
  number, name, about, stars and bar, "Next: 3 Pond Edge". Locked: greyed art, a lock, "10 Garden stars to open" and
  n/10 (a tap shakes it and toasts what opens it). The world you are in has a ring. Arrows / Home / End move along the
  cards, Enter or a tap opens one.
- **A world's map** (`.wmap.wc-N`, one shown): `< Worlds`, the world's name, stars and crumbs left, the marks chip;
  the scene (`ui/house.js` `BugPathHouse`): its 5 stage buttons (`.mapb.stg`, the same labels) on one road in order,
  portrait top to bottom (stage 1 top left, the boss at the bottom), a wide scene left to right. The road is inked up
  to the last stage won in a row. The next stage glows, the boss node is bigger with a Boss tag. Under it the stage
  card (`.scard`, sticky at the bottom: the stage, stars, about, bans, Play), "Next world" when it is open, then the
  Next line, challenge line, tags and World rules.
- **The kid** walks the road to the stage you tap (320 px/s, 0.28-1 s, eased, facing its way) and the stage card shows
  it; a tap on its own stage or Play opens it (Leave? first with a run saved). Arrows walk it with focus; Home / End;
  Enter or Space opens at once. Reduced motion: it jumps, no glow, no fade. Its loop stops when it stands.
- **Save:** `hs` = the stage the kid stands on; its world is the map Home opens (else the saved run's stage, else the
  newest open stage not won). Opening a world from Worlds puts the kid on its `hs`, else its next stage. After a win
  that opened the next stage of the world, the kid walks on to it.
- Tests: `tests/e2e-bugpath-house.js`.

## Themed backgrounds and board squares (v1.165.0)

Item it_333a6a9b, every star pick of `offline-apps-design/bug-path-2/backgrounds/README.md` and `backgrounds/tiles/README.md`. Shots and PR.md: `offline-apps-design/bug-path-2/backgrounds/build/`.
- **Page (`ui/bg.js` `BugPathBG.page`, 12 KB):** one SVG in `#bpbg` behind the page, built by `ui/board.js` `pageBg()` when the stage or the size changes (and when the page grows, checked every 10 frames), never per frame. Each world has a tint and a few low-opacity props in the side margins and in the free strip under the tip text (starts 4 lines below the board, so never under words): Desk rulers and a note, Garden grass and daisies, Kitchen wall tiles and a jar, Attic beams, webs and boxes, Garage pegboard and a tyre, Roof sky, clouds, roof tiles and a chimney. Landscape puts the row in both side spaces. The Start bar takes the tint. Home shows none.
- **Boss touch (every stage 5):** Desk a red-pen test sheet, Garden mole mounds, Kitchen a pot boiling over, Attic a big web, Garage a hazard stripe, Roof a storm sky with page-only rain and a 0.25 s page brighten every 14 s (`BugPathBG.flash`; never the board, none under reduced motion).
- **Board ambient (`BugPathBG.amb`):** up to 18 bits drawn right after the ground, under rain, places, towers and bugs: a desk-lamp pool and motes, leaf shadows and seed fluff, steam, motes only in Lamp light (Attic), a pale window beam (Garage), cloud shadows drifting left with the wind (Roof). Only light bits or big soft shadows move, so nothing reads as a bug or as oil. Clock `UI.T` (real time: 1x at any game speed, still on Pause); reduced motion draws the rest frame. Sprites are made once; about 0.2 ms a frame on a 6x slowed CPU.
- **Squares (`ui/board.js`, painted once into the ground canvas):** only build squares get the grid (`tGrid`), in the world's joint colour; road and blocked squares (gutter, water) get none. Build squares: graph paper, mown stripes, glazed tiles, 2 planks with nails, one concrete slab each, 2 slate rows. Road (`tRoad`): a texture and a trim inside its outer edge (pencil line, edge pebbles, runner stripe, rug band, yellow lane line, crawl boards). The Roof gutter is a metal trough with brackets. Stage 5 variants: red-pen sheet, rougher lawn and dug road, rose diner checker, darker planks and a 4th web, hazard dashes on the lane, wet dark slates (no streaks). The Garage's dark stain ellipses are gone (they read as oil).
- Tests: `tests/logic-bugpath-bg.test.js` (every world, boss and size; boss touches; ambient bits, motion and still; flash; size; no stains), `tests/e2e-bugpath-bg.js` (390, 320, 844 x 390; built once per stage; reduced motion still; Pause; 3x keeps 1x; build squares open the build ring, the gutter does not; water, oil, rain and the dark stay strongest; offline).

## Rain explained, Wet marks, a Honey Pot that makes gold, the marks sheet, tree lines (v1.160.0)

Item it_25fa6729 (user questions on the Roof rain and the world marks chip, then 4 adds). Notes, sims and shots: `offline-apps-design/bug-path-2/rain-marks/` (PR.md, `sims/`, `shots/`).
- **Rain is a place:** `data/places.js` `rain` (last in `PLACES`, so the older `save.pt` bits keep their index): on every Roof stage (`m.rain`); `placeAt` gives `rain` for a road or build square in `s.wetSq` (rain zones and the road by the gutter). The text reads `STATUS.wet`, `COMBO.wetSpark` / `wetFire` / `rainAura` / `wetDrop`, the Strider's `rainSp`, and says what the gutter takes. So the Library Places tab (13), the first-time card before wave 1, the tap bubble and the build ring all have it. Library loop `placeAnim('rain')`: the board's rain drawer, a dry spark 1, a Wet spark x2.
- **Wet on the board:** status dots are 5.5 px at least (`tile x 0.15`, was 4 / 0.1); the Wet drop fills more of its dot and has a white glint. `hit()` marks a spark or bolt factor on a Wet bug with `wet: 1` (`mark(s, bug, v, wet)`); `ui/fx.js` draws it `MARK_WET` blue with a pop (x1.35 to x1 in its first fifth; under reduced motion it is still, like every mark). Never announced. The build ring adds `Wet bugs: x2` for a spark, bolt or Mirror tower from the Garden on (`wetLine`).
- **Honey Pot (feature):** `hold` is now more than all a level cost: 80 -> 120, Full Pot 220 (140 put in), Bee Hive 330 (230), Bee Keeper 310 (220): +40% to +57%. It still sells for half (`sellValue`). Its card: `20 a wave · Paid N/120 · Profit +40 · 6 waves left` and `Sell it once it has paid out: you keep half its cost (40)`; the Library card the same. `honeyPay` pushes `honeyOut` once a level (`t.outAt`); the wave-held toast becomes `Honey Pot paid out. Sell it?`. Roof sims (200 runs, bans on) before / after in `rain-marks/sims/`.
- **Marks chip:** `ui/home.js` `markChip`: a button `◆ Marks n/25` (or `Marks: win stage 5`); a tap opens `#mksheet` (`openMarks`): the 5 marks with this world's numbers (`markSay`), how to turn them on, Crumbs +20% a mark, the new-best pay (`markBest`), each stage's best. How to play says to tap it.
- **Tree lines:** every box's short line in `data/words.js` `TREE` says what it does (187 rewritten; the user's 6 Common lines as given). Common rows 1-4 had the pre-v1.158.0 numbers; a logic test now checks every short line's numbers are in its box text.
## World challenges, part 2: the Attic, the Garage and the Roof (v1.159.0)

Fifteen more challenges in `challenge.js` (stages 16-30), so every stage has one. Same rules and tools as part 1 (`offline-apps-design/bug-path-2/challenge/worlds/`, `PR-part2.md`). Kits: 1-2 of the world's own towers (the Attic, Garage and Roof bring few that answer threats), Magnifier plus the world's base (Coin Dish in the Attic, Heat Pad in the Garage). Several first-pick kits could not hold the early waves with 180 gold, so a screen (`screen.sh`: does a fair kit hold waves 1-N) picked the kit. Two stages had no fair kit that holds at gold, so their challenge plays softer bugs via `MAPS[m].chHp` (the normal stage is unchanged): Trunk Room 0.788 (x0.75 of its old challenge health; the wave-5 Queen Ant), Skylight 0.7384 (x0.8; wave 11). The search gained a boss look-ahead for any boss wave (not only the last) and plays at `chHp` and `chWaves` like the game (`s.ch`).

## Review balance part 2: gentler Switchback, Common rows, call early, mark bonus (v1.158.0)

Review fixes #10, #11, #12, #6 (`offline-apps-design/reviews/bug-path/README.md`); sims, shots and notes `offline-apps-design/bug-path-2/review-balance/` (PR.md, `sims/`).
- **Switchback (#10):** `W1S`, 12 waves, 7 bug kinds (Ant, Mite, Beetle, Roach, Moth, Grub, the Queen Ant), one boss on wave 12, no Shades (they start on Spiral). `W1` (20 waves) stays for Staple Run (`W5`) and the Switchback Challenge: `MAPS[1].chWaves`. `wavesOf(s)` is a run's list (a Challenge on a stage with `chWaves` uses it); `bossOf` / `newKinds` take a stage id or a run. `readSave` clamps an old best wave (an old 20-wave win stays a win). Health x2.76 (1.88594) keeps the empty band.
- **Challenges keep their health:** `chHp` on every stage retuned here (its v1.157.0 health); `queueOf` uses it in a Challenge, so every proven plan holds (all 15 win at gold, `chPlay`).
- **Common rows 1-4 (#11):** +80 start gold (was 10), +3 lives (1), 8 more a wave (2), first Pin 40 off (25), 2 lives a boss (1), +10% kill gold (5%), first upgrade 30 off (25). `costOf` and `upCost` never go below 0.
- **Call early (#12):** `canCall(s)`: a wave is on, its last bug is out (`s.outAt`), not the last wave. `callEarly(s)` pays the held wave now (`wavePay`: wave gold, Saver, Honey Pots, Sugar Cube refill; the board clear then pays only the last wave) plus `EARLY_GOLD` 1 a second of the `EARLY_T` 10 s window left, at most `EARLY_MAX` 10 (`earlyGold`; Lean Purse and lean waves cut it), and starts the next wave. Start reads 'Wave 8 +7' (counts down); Restart wave still goes back to the last wave started from a break. Bot sims: `EARLY=1`.
- **Mark bonus (#6):** each new best mark level on a stage pays `MARK_BEST_CR` 5 x the world once (`payMarks`, before `noteBest`; not in a Challenge). Old saves: `markBackPay` once (`save.mkBack`), with the star back pay toast. The win panel has a 'New best: 3 marks +N' line; the loadout's mark line says what a new best pays. All 150 levels pay 1,220 Crumbs, about half the Roof farm.
- **Health retunes** (bands with bans on, Desk empty on first play): 1 x2.76, 2 x0.99; 9 x1.35; 13 x0.9, 14 x1.55, 15 x1.08; 16 x1.2, 17 x1.14, 18 x1.05, 19 x1.075, 20 x1.02; 21 x1.09, 22 x1.12, 23 x1.13, 24 x1.15, 25 x0.854; 26 x1.16, 27 x1.06, 28 x1.13, 29 x1.09, 30 x1.04.

## World challenges, part 1: the Garden and the Kitchen (v1.157.0)

Design, kits, search and proofs: `offline-apps-design/bug-path-2/challenge/worlds/` (`PR.md`). Ten new challenges in `challenge.js` `CHALLENGES` (stages 6-15), same rules as the Desk ones: 6 set towers, tree off, 180 gold, 20 lives, a tower limit (`cap` 5-7), gold and silver flags, hints from the proven plan, open at 3 stars + owning the kit. Bans do not apply (`newChallenge` passes the kit; Hose Line bans the Slingshot, its challenge has one).
- **Kits:** as many of the world's own towers as a fair kit allows (Garden 3, Kitchen 1-2), the rest from any world. Fair = 2+ answers to every threat the stage sends (the kit-aid chip rules, plus the Magnifier, Snap Trap, Pepper Shaker and Candle for Hidden); no two kits alike in a world. Bases: Magnifier on all, the Cork Coaster in the Garden.
- **Plans:** `worlds/search.js` (the limit search with swaps and the spend pass, plus a retry pass, a look-ahead at the last boss wave and base+tower moves), pruned, proven at gold on v1.155.0's numbers (exact run + 200 late runs). A world plan builds 5 or 6 of its kit towers. `lean` from `worlds/lean.js` (100-300 gold left before the last wave; pay in 5% steps, Big Kitchen and Mole Hill from wave 13 at 5%).
- **UI:** the Home line counts each world's own challenges (`chCount(save, stages)`); a locked card names the world of the latest tower it needs; the sheet lists 1 or 2 bases; a base hint says what that base does.

## Anti-air, Glue Mark, tree adds as a share (v1.155.0)

Design and sims: `offline-apps-design/bug-path-2/anti-air/` (README, `sims/`); build notes `anti-air/build/PR.md`. Review fixes #8 and #9 (`offline-apps-design/reviews/bug-path/README.md`).
- **Pin on flyers:** `PIN_AIR` 0.67: in `hit()`, a point hit from a Pin (L0, Quick Pins, Triple Shot) on a flyer is x0.67. Big Needle (level 2, side a) is not cut; it keeps `NEEDLE_AIR` x1.5. Triple Shot every 0.625 s (was 0.5).
- **Slingshot, the anti-air tower:** hit 4 (Strong Band 5, Pebble Burst 5, Net Shot 5; was 3/4/4/4), splash 1.2 (was 0.5): flyers come in a line about 1 tile apart (median Moth gap 1.04), and 0.5 never reached the next one. Pebble Burst splash 1.7 (was 1.0). Wide Burst, Shrapnel and the burst picture need the Pebble Burst side (they read `splash >= 1`).
- **Glue Mark** (`GLUE_MARK`) +55% (was +75%; review #8 "about +50%": +50% lost 2 lives on the Soak and zap Challenge plan).
- **Point adds as a share (review #9):** Sky Pin `pinAir` x1.25 on flyers (was +0.5), Pinned `gluePin`, Static `lampStatic` and Lone Pin `pinLone` x1.5 (were +0.5), Steel Tack `tackHit` x1.25 (was +0.5). Ink Well: `WELL` 1, `WELL_MAX` 4: each hit on an Inked-Well bug gets +100% of the hit, at most +4 (was +2: a needle 1 -> 2, was 3; a Tack 2 -> 4; a Stamp 28 -> 32).
- **Mole Hill bans** the Ink Pot (Try Flytrap: "it eats shells") and the Glue (Try Factory); the Slingshot is no longer banned there (its Moth Mother had only the Pin).
- **Health retunes** (bands with bans on, Desk empty on first play): 1 x0.83, 4 x0.725, 5 x0.96; 7 x0.85, 8 x0.88, 9 x0.985, 10 x0.85; 13 x0.95; 16 x0.94, 18 x0.92, 19 x0.9; 21 x0.8, 22 x0.87, 23 x0.83, 25 x0.94; 26 x0.9064, 27 x0.93, 28 x0.93, 29 x0.87.

## Review fixes, part 2 (v1.152.0)

From the persona review (`offline-apps-design/reviews/bug-path/README.md`); build notes in `offline-apps-design/bug-path-2/review-ui/PR.md`.
- **Bottom bar (fix 5, bug 11):** `#pause` moved from the header into `.ctl` with Start and speed; `.ctl` is docked to the bottom at every height. `fit()` sets `.bp`'s bottom padding to the bar's height, so on a very short screen (320 x 460) the board's last row scrolls clear of the bar.
- **3x (fix 3):** the speed button (and key 2) cycles 1x, 2x, 3x; its text is the speed; the setting keeps 1, 2 or 3.
- **New-bug tips on short screens (fix 1):** at 760 px tall or less there is no room for the tip line, so before a wave with something new (`UI.nextTips`: new bugs, the boss, Elites, combos, hidden bugs) a "Wave N: new" card sits on the board (`#bnew`, `.pnew`'s look), once a wave; a board tap or Start closes it. `#next` stays in the page as `sr-only` (it was `hidden`, so screen readers lost it too).
- **Loss card (fix 4):** `s.bites` counts lives bitten by bug kind (saved as `bi`). `BP.lossTip(save, s)`: the top biter, its first `KIT_AID` threat, the owned, unbanned towers that answer it (`had` in the kit, `more` not; never the Mirror or a tower the world cannot hold) and a base. The loss panel shows "Most bites: Moths, 9 lives" and "Try ...".
- **Fill gaps (fix 13, bug 9):** `BP.fillGaps(save, map, pick, mk)` swaps in towers until no red kit-aid chip a pick could fix is left (fewest red, then most chips answered, add before swap). A button under the chips.
- **Accessibility (fix 7):** the board canvas is `role="application"`; arrows say the square ("Column 4, row 6: empty. Enter builds here."); lives lost are said at most every 1.5 s; How to play, the challenge sheet, Leave and Restart keep Tab inside them; low lives get a red frame and a "!".
- **Signals (fix 14):** unlit stars are outlines (\u2606); Oiled dots are diamonds, Wet drops, Inked blots, 4 px at least; no text under .7rem.
- **Ban reasons (bug 3):** each `why` in `BANS` is about its Try tower (Try towers unchanged, so no sim moves). **Restart stage (bug 7)** pays like leaving: best, Stats, Crumbs. **Update bar (bug 10):** hidden while a wave runs (`body.bp-wave`), then above the docked bar.

## How to play and the icon key (v1.151.0)

The user's ask: drop the tower lines from How to play (the Library has them) and say what each icon means. How to play (the ? sheet, `index.html`) keeps the core rules short: goal, build, upgrade and the A/B pick, waves (packs, hidden bugs), lives and stars, Crumbs and the tree, then one line and a button `#help-lib` to the Library (it closes the sheet first). The per-world bug, place, aura and combo paragraphs left too: the Library's Bugs, Places, Bases and Combos tabs have them; the Q key moved to the Keys line. Each tower's old line is now `DATA.ABOUT` in `data/towers.js`, the "What it does" box on its Library card (the Factory's joins its squad box). The icon key: each icon in `ui/icons.js` `I` has a `key` (2-4 words); `keyHTML()` draws the list for How to play (`#help-icons`, filled by `ui/home.js`) and the Library's sixth tab, Icons. `tests/logic-bugpath.test.js` fails if an icon the texts use (`data/words.js` and its upLine/towerLine) has no key. Shots: `offline-apps-design/bug-path-2/howto-icons/`.

Review fixes in the same release (`offline-apps-design/reviews/bug-path/README.md`, bugs 2, 4, 5, 6, 8, 12, 13): the Start button reads 'Wave 6 of 20' while a wave is on (it said 'Wave 6 coming'); the Library's Ink Well line reads `BP.WELL` (+2; it said +1); the moth and Moth Mother tips no longer say only Pins and Lamps hit flyers; the full tree is 4380 Crumbs; tree boxes renamed Cheap Vine (Flytrap `ftCost`, was Cheap Trap like the Snap Trap's) and Last Drop (Honey Pot `honJelly`, was Royal Jelly like the Hive Queen's aura); the app README's Bug Path row is current; the unused `UP_HINT` is gone. A logic test checks each.

## Elites from the Kitchen (v1.150.0)

The user's ask: a few Elites before the Roof. `MAPS[m].tiers` on stages 3-5 of three more worlds: Kitchen 13-15 `{ from: 8, per20: [1, 0] }`, Attic 18-20 `{ from: 7, per20: [2, 0] }`, Garage 23 and 25 `{ from: 6, per20: [2, 1] }`, Paint Shelf (24) `{ from: 11, per20: [2, 1] }` (from wave 6 its hidden Elites at waves 8-10 took the full tree to 0; no health fixed it, x0.25 gave 32.5). Stages 1-2, the Desk, the Garden and the Roof are unchanged; `TIER_HP/GOLD/CR` too. Elite Call (mark 4) adds from wave 6 on every stage, as its sheet line says (it used to start at the stage's `tiers.from`). Stage lines and world tags say it; the next-wave tip says "Elites from this wave" on the first tier wave; the Library's Elite and Leader button sits with the Kitchen bugs and its card has a Where box; bug cards say "Can come as an Elite" once the Kitchen is open. The first Elite wave a player meets shows a short toast once (`save.el`; not for players who reached Slate Cross). Tiers are hidden every 2nd (the hidden rule), so Stove's Hidden chip counts 22. Health: Chimney 19 x0.985, Car Bay 23 x0.9. Sims and PR: `offline-apps-design/bug-path-2/elites-mid/`.

## Trouble bugs (v1.149.0)

Design: `offline-apps-design/bug-path-2/disruptors/` (all picks: Q1 A, Q2 B, Q3 A, Q4 A with 2 riders). Bugs that hit your towers, one a world: Stink Bug (Garden), Click Beetle (Kitchen), Spider (Attic, as before), Termite (Garage), Bombardier Beetle (Roof). `data/bugs.js` has their numbers, `ELITE_DIS` (an Elite's or Leader's), `DIS_WORLD` and `RIDE_N`; `data/worlds.js` adds each one's groups to its world's templates.

- **Stops** (web, click jam, spray) share `t.webT` with `t.stopK` and go through `stopTower()`: at most a third of your towers (1 at least) are stopped at once (`STOP_CAP`), and a freed tower is safe for `GRACE` 2 s. A stopped support stops helping (as webs did). Clean Spring keeps a trap snapping only against webs; Smoke keeps only webs off. A wave's end frees every tower.
- **Stink Bug**: every 6 s (first at 3 s) a cloud where it stands (`s.stinks`), 1.8 wide, 5 s; towers in it have 40% less range (`stinkAt()` in `runStats()`, the Sniper's whole map stays). Clouds do not add up. A Wet one cannot puff (puddles, a Sprinkler's push, a Rain Barrel).
- **Click Beetle**: in `hit()`, a tower hit that leaves it alive jams that tower 1.2 s, once every 4 s. Damage over time and eating are not hits. Health 6.5, so a Stamp kills it through wave 12 in the Kitchen.
- **Termite**: every 5 s (first at 2.5 s) the nearest tower within 1.5 is gnawed (`t.gnawT` 4 s): `stats()` and `lv()` read one level lower; its real level, pick and upgrade price stay.
- **Bombardier**: when it dies (not Wet, not eaten) the 2 nearest towers within 1.2 stop 2 s (`spray()`).
- **Riders**: `ridesOf(map)` = every trouble bug of this world and the ones before; `queueOf()` puts `RIDE_N` (2) of each on the boss's road with every boss and its escort. `tierPlan()` counts them.
- **Kit aid**: 5 chips (Webs, Stink, Clicks, Gnaws, Spray), shown only on a stage that has the bug; green with a `DIS_AID` tower (the engine reason; tree boxes do not count). The Library's "Beat it with" shows the same towers with that reason, and a "Hits your towers" box with the caps.
- **UI**: the tower card's trouble line (`trouble()` in `ui/screens.js`, at 390 and 320), the ring timer for every stop, a dashed ring in a stink cloud, bite marks and a hollow level pip when gnawed, the clouds, the click jolt, the spray burst; the live line says what happened.
- Tests: `tests/logic-bugpath-dis.test.js` (rules, riders, 2+ answers on every stage with its bans) and the e2e section "trouble bugs". Retune (stage health): see `data/worlds.js` (v1.149.0 notes) and the design's `build/PR.md`.

## Trees v2 (v1.144.0)

Design: `offline-apps-design/bug-path-2/trees-v2/` (the user's picks). `data/tree.js` `ROWS2` adds tower rows 4-5 (Sugar Cube and Honey Pot: row 4 only) and Common rows 5-10: 94 new boxes, each a rule in `bugpath.js` (search `v1.144.0`) and a check in `tests/logic-bugpath-trees2.test.js`; icon lines in `data/words.js`. A row of 3 boxes is a 3-pick row (side `c`): row 5 of Pin, Ink Pot, Glue, Lamp, Stamp and Common row 5. `treeSideOk(br, row, side)` guards buy, pick and the save (`cleanTree`); `rowCost(br, i)` reads `ROW_COSTS` (a tower 10 / 20 / 30 / 50 / 80, Common 10 ... 100); a full tree is 4380 Crumbs (4190 before the Factory, v1.146.0), respec 70% back. Old saves keep every row. Most row 5 boxes need their fork side (A or B tag). The cut rules: Sky Glue sticks 1 flyer a shot at half glue (no flying boss); Kick moves only the stamped bug (a Quake: its main bug), never a boss. New run state: short zones (`s.pools`, `tmpInk`, `tmpOil`, `splinters`, `flashes`, `after`, `canOil`) end with each wave and are drawn by `ui/board.js` `zones2`; `s.moved` (Free Move) and `s.windUsed` (Second Wind) ride in the run save (`mv`, `wu`). Free Move: a Move button on a tower's card, then tap a free square (`BP.moveTower`). Aim All: `BP.aimOk(t)` lets any shooter aim. Storm Lamp: `lightR(t)` is half its range for light, sight and Glow. Tree screen: a 3-pick row is 3 columns with a "pick 1 of 3" tag. Bands (plan A): health unchanged; the "full" sim tree stays rows 1-3 + Common 1-4 (the bands); `tree=max` in `tools/bugpath-sim.js` adds every new row (`BOT_SIDES2`). Swarm mark sizes (`MARK_K`) retuned with tower bans: Desk 1.47, Garden 0.45, Kitchen 3, Garage 0.65, Roof 0.41 bring today's tree with all 5 marks on stage 5 back to the pre-bans spread; the Attic's 1.2 is set by the max tree + 5 marks band (30-70).

## Fix: challenge gold (v1.148.1)

The 5 Desk challenges ended with 569-1878 gold unspent before the last wave: the tower limit leaves nothing to buy late. Start gold could not drop (every plan spends all 180 on waves 1-2), and wave gold alone could not (kill gold is most of it). So each challenge has `lean: [wave, pay]` (`challenge.js`): from that wave on, bugs and waves pay `pay` of their gold (`s.lean`; `startWave` sets `s.mkGold`, which `earn()` already reads for the Lean Purse mark). Burn line from wave 2 90%, Soak and zap from 12 20%, Fire at the fork from 12 30%, The keeper from 5 40%, Hold the boss from 15 20%. The plans are unchanged and win at gold with 274 / 245 / 195 / 267 / 286 left before the last wave. The sheet shows "From wave 12: 20% gold"; the run says it when that wave starts. Design and proofs: `offline-apps-design/bug-path-2/challenge/gold/PR.md`.

## Floor tips (v1.148.0)

Design: `offline-apps-design/bug-path-2/floor-tips/` (the worker's design, the user let it decide). Build notes and shots: `floor-tips/build/PR.md`.

- **One source.** `data/places.js` (`BugPathData.PLACES`, moved out of `ui/library.js`): one entry a place kind (spilled ink, water, tall grass, tunnel, stove ring, stove top, high shelf, door switch, window light, bridge, wind vent, turning wind) with `name`, `road`, `on(map)`, `tw`, `text()` (the Library card's rule), `tip()` (one line) and, for build squares, `fx(tower, s)` (what that tower gets there, Map Smart counted). Numbers come from the engine at call time. `placesOn(map)`, `placeAt(s, c, r)` (the kind on a square: ink, ring, grass, a puddle or a bridge on the road; top, shelf, vent, window or water off it).
- **First-time card.** `UI.placeNew()` at a stage start (`begin`, `beginChallenge`): the kinds this stage has that `save.pt` (a bit per `PLACES` index, kept by `readSave`) has not shown yet, one row each (the Library's tile art + name + tip). It sits at the board's bottom or top, whichever misses the next-wave list, and clears the start toast. It never takes a tap (`pointer-events: none`): the first board tap (it goes on to the board) or the first wave closes it. Restart and Restart wave do not show it again.
- **Tip bubble.** A tap on a special road square with nothing to build on it (`UI.sel.tip`): a small card at the square (the popover's spot rules, clear of the next-wave list) with the icon and the tip; any next tap closes it.
- **Build ring.** On a special square the caption starts with the place's name and tip; with a tower picked, a green line says what it gets there (`Here: +25% fire rate`, `Here: +0.5 range, +40 gold`) or `Here: nothing for a Pin`. The old `SQ_SAY` list and the ring's "On water" line are gone (water's `fx` says it).
- The Library place card shows the tip in bold above the rule.

## The Factory (v1.146.0)

Design: `offline-apps-design/bug-path-2/factory/` (all picks; build notes in `factory/build/PR.md`). The 4th Garden tower (`TOWER_WORLD` 2, after the Flytrap in `ORDER`), not a must-take. `TOWERS.factory` (kind `squad`): cost 80, ring 2.2, 2 soldiers (`men`) of health 8 (`manHp`), each hits 2 every 1 s, back in 8 s (`respawn`); Drill Yard (60): 3 soldiers of health 10. The flag (`t.flag`, `t.rd`: where each ground road passes it) sits on the road square in the ring nearest the tower (`facUp`); Move flag on its card, then a blue road square in the ring (`BP.flagSquares`, `canFlag`, `moveFlag`; any time, the holds let go). `facMove` (in the move loop): a ground bug that reaches the flag stops `FAC_GAP` before it while a soldier holds it, one bug a soldier; with all busy it walks past; it bites its soldier its bite a second (a boss `FAC_BOSS` 5); a charge (Rhino charge, Stampede) knocks one soldier out (busy or not) and runs on. Flyers, bugs under ground or in a tunnel, and hops pass. `facTick`: a soldier hits the bug it holds (a free one: the nearest ground bug within `FAC_REACH` 0.7 of the flag) with a `melee` hit (through shells); a fallen soldier is back in `respawn` s; every soldier is back and healed at each wave start (`facFill`). A held bug is not healed and a held healer heals no one (`b.held`). Forks: A Mixer (90): every 8 s, with a ground bug within 3 of the flag, a mix on the road at the flag, then 1 square before it, for 10 s, 2 at most; the Mix chip on its card (`BP.setMix`, the "Shoot first" row's look) picks Water (a pool: 30% slower, Wet), Ink (`tmpInk`) or Oil (`tmpOil`), Water first. B Candy Press (90): every 8 s a mini Sugar Cube (6 bites; a `sugar` tower with `mini`, no upgrade, no card, gone at the wave end) on the road square 1 before the flag, 2 at most. Tree (`TREE.factory`, rows 4-5 in `ROWS2`): Tough Boots +3 health | Cheap Factory -15; Strong Mix +4 s | Big Candy +3 bites; Quick Drill back 3 s sooner | Sharp Spears hit 3; Brace (a charge: down 2 s, not out) | Fourth Man +1 soldier; Wide Spill (2 squares) | Sugar Rush (soldiers hit bugs chewing a cube within 1.5 of the flag x2). Kit aid: the Factory counts under Fast (`KIT_SLOW`) and Healers, not Flyers, Shells or Bosses. Bans: Mole Hill's Glue ban has the Try tower Factory ("it holds fast bugs"). Challenge kits are unchanged (no Factory). Library: its card says what it does, Soldiers / Back in, Good vs fast bugs and Nurses, Bad vs diggers, hops and charges, and its 5 tree rows. Board: the flag, the soldiers (at their bug when holding, a health bar when hurt), a blue back-in ring with the seconds on the Factory; e2e counters `flagsDrawn`, `soldiersDrawn`, `timersDrawn`, `flagMarks`, `miniDrawn`. Bot (`tools/bugpath-sim.js`): a ban whose Try tower is not in the kit fills a free slot (Mole Hill: the Factory takes Glue's builds), Mix by world (`MIX_AUTO`), tree sides `aaa` / `ba`; `TB=factory` puts it in a 7th slot (the design sims).

## Fix: counters and the hold cap (v1.147.1)

Design: `offline-apps-design/bug-path-2/counters/` (the audit; its picks 1a, 2a, 5). Build notes: `counters/build/PR.md`.

- **Lamp vs flying bosses (1a).** `hit()`: a spark (a Lamp's, or a Mirror's bounce of it) on a big bug does `LAMP_BIG` x0.5 only when the bug is on the ground (`flies(b)` false). The Moth Mother, the Hornet Queen and Crane Flies take it in full, so the Lamp is a 2nd answer to the flyer boss from the Desk on. `HITS.lamp` / `HITS.mirror` note "flyers x1" on Big and Bosses; the Library says "half on big ground bugs" and lists the Lamp under "Beat it with" for big flyers.
- **Ink stops healing (2a).** An Inked bug (`b.inkT > 0`, `STATUS.ink` 2 s) heals no one and is not healed (Nurse Ant, the Hive Queen's Royal Jelly), and an Inked Roach King does not Feast. `HITS.ink.notes.heal`; the Ink Pot's Good vs line; the Nurse and Hive tips.
- **Kit-aid chips (5).** 7 chips: Bosses split into **Ground boss** (as before: a level 1 hit of 6+ vs bosses, or Glue but not on Mole Hill) and **Flyer boss** (an air hit). Flyers and Flyer boss need a hit (`airHit`: not the Fan, not the Rain Barrel). Hidden counts the Pin (Big Needle sees) and, on the Roof, the Rain Barrel and the Sprinkler (rain shows a Wet bug). Healers count the Flytrap (eats Nurses) and the Ink Pot. Fast counts the Honey Pot only with the Sweet Smell box (`save.tree`). Stages 9, 14 and 24 have no flyer boss (grey chip).
- **The hold cap.** `holdCap()` in `step()`: no bug is held (`stunT > 0`) more than `HOLD_MAX` 5 s in any `HOLD_WIN` 10 s. Held time sits in 0.25 s slots (`b.hw`, a ring); past the cap a stun does nothing until old held time leaves the window, and the bug shows "free" once. Found while scanning issue #74: 4 Super Glues and no damage tower held a Grub for minutes (one stage: 553 s), so the wave never ended. Short stuns are unchanged. Tests can pin a bug with `b.noCap`.
- Retune (stage health, smart-bot sims): Rafters 17 x1.1, Old Rug 18 x1.135, Car Bay 23 x1.04 (`AH`, `XH`).
- Challenge Burn line (Switchback) adds `[20,'u',4,8]`: with Ink stopping her Royal Jelly the Hive Queen split sooner and 6 lives got out.

## Fix: the Sniper hits flyers; thrown shots hit when they land (v1.145.1)

User report: "Garage 5.1, Sniper doesn't seem to hit the last boss". Garage stage 1 (Oil Stain) ends with the Moth Mother and Horseflies, all flyers; the Sniper was ground only, so it never fired that wave. User ruling: the Sniper hits everything it sees, and is slower. `TOWERS.sniper`: `air: 1`, `rate` 6 (was 5; no up or fork sets its own); `snipeList` and the Pierce line take flyers; `HITS.sniper.fly` 1 (the kit aid Flyers chip and the Library count it). Tree v2 Sky Line (`snSky`, Pierce Shot) was "also hits flyers on its line"; now Pierce Shot hits flyers x1.5. Library hit table: a 0 reads "can't hit" (was a dash). The bug Library suggests the Sniper for every boss.

User report: "for the Ink tower, the bug is damaged, then the Ink animation flies out". Thrown shots now hit when they land: an Ink Pot blot, a Pin or Tack needle, a pebble, a pepper drop (`FLY_SP` tiles a second by kind, `FLY_T` 0.25 s at most). At the throw the tower rearms and pushes `s.shots` `{ t, tw, b, p, n }` (plain data: `cloneRun` copies it, a wave end clears it) and a `fly` event; the shot follows its bug, and `land()` runs the same hit code (`fire()`) when `t` runs out, with the tower's shot count `n` from the throw. Its bug dead: a Pin, Tack or pebble goes to the live bug nearest that spot (within 1), else it is lost; a blot or a cloud lands where the bug was. The UI draws `fly` (each tower's own look, to the live bug) and starts the landing events (`land: 1`) at their impact. Sniper, Torch, Storm Rod, Lamp and the rest stay instant. `s.instant` hits at the throw (the logic tests' mechanic scenes). Challenge Margin adds `[8,'u',1,8]` (a beetle got out at 1 health on wave 8), proven again at gold. Tests: logic (the Oil Stain wave 12 Moth Mother, every side and aim mode; the Sniper answers Flyers in kit aid; each thrown tower's hit comes with its landing, never before; a shot whose bug died), e2e (Library chips).

## Fix: See Far freezes flyers (v1.144.2, issue #74)

`step()` builds `s.lures` from level 3 side A Lamps. Side A was Moth Light (a `lure`: flyers slower in its light) until v1.126.0 made it See Far, which has no `lure`; `1 - undefined` made a flyer's speed NaN in its light, so the bug's `d` and `pos` went NaN: it never moved or leaked, no tower could reach it (drawn at the canvas origin, top left) and the wave never ended. A Lamp now joins `s.lures` only with a `lure` above 0. Saves hold no bugs (a run saves between waves), so a saved run replays the wave cleanly on Continue and on Restart wave. Tests: logic (Desk 2 waves 13-14, Desk 5 wave 11 with a See Far Lamp: every bug has a real place on the board, gets out or dies, the wave ends; the same after snap, restore and `cloneRun`).

## Challenge tower limit (v1.144.1)

Design: `offline-apps-design/bug-path-2/challenge/limit/` (the user's ruling: tighten the 5 Desk challenges with a tower limit). Each challenge has `cap` in `challenge.js` `CHALLENGES`: the most towers on the board at once (Switchback 13, Spiral 5, Two Gates 7, Margin 6, Staple Run 6). Bases do not count; a sell or an eaten Sugar Cube frees a slot. `BugPath.atCap(s)`: `build` refuses at `s.cap` (set by `newChallenge`; normal stages have none). UI: the intro sheet's rule chips say "Max 9 towers"; the bar shows a Towers box (`#cap-box`, "Towers 3/9", blue when full, only in a challenge); a build at the cap is refused with the toast "Tower limit 9/9. Sell one first." The plans were found again under each cap (the solver: swaps at the cap, a spend pass) and proven at gold (the exact run and 200 late runs); a cap 1 lower found no plan that builds all 6 kit towers (Margin at 5 holds without the Rain Barrel). A sell hint says "That frees a slot and gold." Tests: logic (each plan wins with 20 lives and never passes its cap, builds all 6 kit towers; a build at the cap is refused, a base is not, a sell frees a slot; a stage run has no limit), e2e (sheet chip, HUD, the toast at the cap, a sell frees it).

v1.205.3 bug fix (user report: "I built 6/6, when I sell 1, it still doesn't allow me to build one more tower until I sell the second one"): the limit counted `s.towers.length`, and a Candy Press (Factory fork B) puts its mini Sugar Cubes (`t.mini`) in `s.towers` mid-wave. Now `BugPath.towerCount(s)` counts placed towers only (not `t.mini`; bases live in `s.bases` and never counted) and `atCap`, the bar's Towers box and `tools/bugpath-chsim.js` use it. The proven plans act between waves, when no cube is out (`waveEnd2` drops them), so no plan changes: all 30 still win their exact run, and the 200 late runs of the 6 Candy Press challenges (8, 20, 21, 23, 24, 25) are the same before and after. Tests: logic-bugpath-factory (at the cap with 2 bases and 2 cubes out, sell one, a build goes in), e2e-bugpath (the HUD with cubes and a base).

## Taps on the menus (v1.205.3)

User report: "sometimes I have to press many many times for upgrade or build tower to function". Cause: mid-wave the gold moves and `UI.menuGold` rebuilt the build ring (`innerHTML`) whenever a buy button went poor or back. A finger that went down on one button came up on its new copy, so no click fired. Now `setMenu` (ui/screens.js) keeps the menu's nodes while the same menu stays open: it copies the new attributes and text onto them (only a part with no button, the caption, may be swapped whole); a new menu or a new set of buttons is built afresh. A safety net: a pointerup whose button was swapped anyway clicks its twin (same `data-f` or id) under the finger. Keyboard: unchanged (real buttons, focus kept). `tests/e2e-bugpath-taps.js`: a busy Roof wave, 12 towers, gold flipping every 100 ms, CPU 4x slower, 390 wide; 20 x each of a build square, the ring's tower (pick, build), a tower, Upgrade, real taps (down, 90 ms, up). Before: 179 ring misses (of 40 taps; most builds never landed). After: 0 misses. Frames at 4x CPU stay under about 120 ms p95; the time goes to painting, not to the game's code (PROFILE=1 prints the top functions).

## Tower bans (v1.143.0)

Design: `offline-apps-design/bug-path-2/bans/` (the user's picks, "build all"). Normal stages only (not Challenge mode): stage 1 of a world no ban, stages 2-3 one, stages 4-5 two, from `data/worlds.js` `BANS` (`[tower, try, why]`). The table never bans a world's must-take tower or the last answer to a threat on the stage; Lamp only from the Kitchen on; Pin never in the Garden or the Roof; Stamp never on Mole Hill; no tower on all of a world's stages 2-5; Glue is the 2nd ban on Mole Hill and Big Garage (no Try line). `bansOf(save, m)`: the relax rule, bans need `owned - bans >= KIT` (a new player with 5 towers has none; they reach Desk replays once the Garden opens, 8 owned). `kitOf(own, pick, wid, bans)`: banned towers are not owned for the stage; a saved pick's banned tower takes its Try tower's slot. `keepBanned`: the pick saved after a banned stage puts the banned tower back, so later stages still bring it. A saved run keeps its kit. Loadout (`ui/screens.js` `kitView`): a locked tile (stripes, dashed edge, grey icon, struck name, a lock, BANNED, `aria-disabled`, label "Pin: banned on this stage. Try Slingshot."), a tap shows the reason as a toast; a "Banned on this stage" box over the picks, one line a ban ("Pin. Try Slingshot: it hits flyers."); kit-aid chips count only the picks. Home: the next stage's line ends "Bans: Pin, Ink Pot", and each stage button's label says its bans. Kit aid: Glue counts for Bosses (Glue Mark), not on Mole Hill. Health retunes so the bands hold with bans on: 8 x0.97, 9 x1.1, 10 x0.9, 12 x1.1, 19 x1.15, 20 x1.06, 22 x1.1, 24 x1.5, 29 x1.04. Two Try towers differ from the design to bring stages into band: Hose Line bans Slingshot with Try Ink Pot (design: Pin), Paint Shelf bans Ink Pot with Try Sniper (design: Snap Trap). Sim: `BAN=1` (bans as swaps to the Try tower), `HPX=m:x` (tuning), `SWAP=a:b+c:d`.

## Restart wave (v1.140.2)

The user's request: a Restart wave button beside Restart stage, in the pause menu (during a wave) and on the loss panel, with the same ask-first sheet ("Restart this wave?"). Pressing Start (`ui/main.js` `start`) first saves the run (so the run save is this wave's start, for Continue) and keeps `UI.waveSnap` = a deep copy of the run (`BugPath.cloneRun`: shared parts stay shared, e.g. each tower's `mods`) and of the save. Restart wave puts both back: towers (levels, forks, targets), bases, gold, lives, marks, the wave number and its next-wave list; Crumbs, best, the combo banners seen and a challenge's tries and hints. You land before Start, so you can change towers or replay as it was; the engine is deterministic, so an unchanged wave plays the same. Allowed in challenges: a restarted wave is not a lost try (the try and its extra hint go back), and a win after it counts. Stats keep a loss once the loss panel showed it. Tests: logic (the copy equals the run; a replay from it, or from the run save, ends the same on 4 worlds), e2e (pause mid-wave and the loss panel, the save, a challenge).

## Library Combos match the board (v1.140.2)

The user: "Bug Path > Library > Combos: check animation and drawing too." Every combo in `COMBOS` has its own loop in `ui/library.js` (`comboAnim`, `comboAnim2`; `BugPathLib.hasLoop(id)`), with no blank fallback for a known combo. New: Oil + fire (a Roach on a Garage oil square takes the Torch's x2, a dry one beside it x1), Wet + fire (a Sprinkler spray washes the oil off, then the Torch does x½). Rain + aura now uses the Roof's own rain zone and the board's aura ring: dry, an Ant behind the Queen is in her March ring; Wet in the rain, the ring is half and the Ant is out. New shared drawers in `ui/board.js`: `drawPlace` kinds `oil` and `rain`, `drawAura` (the boss ring and its badge), `drawCloud` (a Pepper cloud); Library hooks `BugPathArt.aura` / `.cloud`. The Oil + Fan loop stands on the oil drawer, Glue + Pepper uses the board's cloud. Combo tiles are a canvas of the board's art (square, the bug with its status, the tower); the text chip (`.cmark`) is gone, the mark stays in the card title and the tile's `aria-label`. Reduced motion: each loop's `still` frame shows the hit and its mark. PR text and shots: `offline-apps-design/bug-path-2/build-combos-sync/`.

## Library Places match the board, Magnifier 30 (v1.140.1)

The user's ruling: the Magnifier base costs 30 (was 40); it sells like any base. The bot never builds it, so no stage re-sim; the 5 Challenge plans still win gold.

The user: "Library > Places is not in sync with the game UI, e.g. stove ring." Each special square has one drawer, `BugPathUI.drawPlace(g, kind, x0, y0, z, o)` in `ui/board.js` (Library hook `BugPathArt.place`): spilled ink, stove ring, stove top, high shelf, wind vent, window light, tall grass (back and front rows), a Garden puddle, a tunnel hole, bridge planks and a door-switch gate (shut: the grey cover and red bar). The board and every Library Places tile and loop call it; the old flat colour chips (`pmark`) are gone. The turning wind's loop uses the board's gust sweep; its tile is Roof slate with 2 white streaks. The Bottle Cap loop stands on a real puddle. Bases already shared `drawBase`. e2e: the board draws all 11 kinds through the drawer, each loop does too, and each plain tile matches the drawer pixel for pixel. PR text and shots: `offline-apps-design/bug-path-2/build-places-sync/`.

## Challenge mode (v1.140.0)

Design and proofs: `offline-apps-design/bug-path-2/challenge/` (README, `proofs/`), with the user's rulings. PR text and shots: `challenge/build/`.

- **What:** a puzzle on each Desk stage. 6 set towers (no Pin, Stamp or Lamp) and the Magnifier base, tree off, 180 gold, 20 lives, no marks. `challenge.js` holds `CHALLENGES` (name, kit, bases, a 2-word job a tower, the plan) and the rules.
- **Opens** (`chState`): 3 stars on the stage and every kit tower and base owned (`chNeed`). States: `stars`, `towers`, `open`, `silver`, `gold`.
- **Win:** any win = silver flag, +20 Crumbs once; a win with all 20 lives = gold flag, +20 more once (`payChallenge`; gold first pays 40). Stars, best and Stats are not touched; a challenge run is never saved (`saveRun` skips `s.ch`), and leaving one counts nothing.
- **Hints** (`chHints`, `chHint`): the plan's steps in order, 2 open, +1 after each lost try (`save.chal[m].l`). In a run the Hint button shows the next one: a faded tower (or base) on its square, its range ring, a sell X or an up arrow, and a caption over the toast. It goes when the step is done or the caption is tapped.
- **Save:** `save.chal = { map: { f: 0-2, l: lost tries } }`; `readSave` keeps Desk challenge stages only.
- **UI** (`ui/challenge.js`): a flag badge on each Desk stage button and a "Challenges" line on Home; the Challenge card on the loadout (locked: says why); the intro sheet (`#chsheet`, Esc = Back); the HUD flag (`#chhud`); the win panel's flag (NEW on a new tier).
- **Plans are tests:** `tests/logic-bugpath.test.js` plays each plan (`chPlay`) and asserts a 20-life win. A tune that breaks one fails: find a new plan with the design's `solver/search.js` (or swap a kit tower) and update `CHALLENGES`.

| Stage | Name | Kit | Steps |
|---|---|---|---|
| 1 Switchback | Burn line | Tack, Sugar Cube, Candle, Ink Pot, Sprinkler, Slingshot | 37 |
| 2 Spiral | Soak and zap | Rain Barrel, Storm Rod, Glue, Pepper Shaker, Snap Trap, Honey Pot | 18 |
| 3 Two Gates | Fire at the fork | Torch, Fan, Flytrap, Slingshot, Pepper Shaker, Ink Pot | 30 |
| 4 Margin | The keeper | Honey Pot, Tack, Snap Trap, Slingshot, Rain Barrel, Glue | 18 |
| 5 Staple Run | Hold the boss | Sugar Cube, Snap Trap, Ink Pot, Storm Rod, Pepper Shaker, Flytrap | 29 |

## Cheaper supports, packs, Glue Mark, the slow Stamp (v1.139.0)

Designs: `offline-apps-design/bug-path-2/support-clusters` and `boss-answers`, with the user's rulings. PR text and sims: `offline-apps-design/bug-path-2/build-v1390/`.

- **Support cost cuts** (build / level 2 / fork A / fork B): Glue 45/40/70/70, Sprinkler, Fan, Rain Barrel 55/40/70/70, Sugar Cube 30/30/55/55 (about 25% off); Candle, Mirror 50/45/70/70 (about 15%). Lamp, Honey Pot, Flytrap, Pepper Shaker unchanged.
- **Packs** (`packsOf`, `packList`, `PACK_FROM` 0.4): from 40% of a stage (wave 6 of 12, 9 of 20), not on the Desk, a wave's groups pair up (1+2, 3+4): a pair starts at one time, each group with its own gaps; the next group 1.5 s after the pack ends. A boss and the escort just before it never pair. Bugs in a pack carry `pk`; `waveList` rows of a pack sit together with `pack` = top / mid / end. The next-wave list draws a red bracket and a TOGETHER tag (`.nw-row.pk`, `.nw-pk`); the wave tip says "8 Moths and 6 Hoppers come together, in one pack."; How to play has a short Packs line.
- **Glue Mark** (`GLUE_MARK` 0.75; v1.155.0 0.55): a boss with a Glue blob on it (`glueT`) takes +75% (v1.155.0 +55%) from every `hit()` (one factor with the other marks; ticks are not hits). Glue card: Good vs bosses.
- **The slow Stamp** (the user's ruling): the same damage a second, half as often. Stamp hit 16 every 4 s (was 8 / 2 s), Heavy Stamp 28, Quake every 3.4 s, Big Boot 36 every 4.4 s; tree Hard Stamp +2, Quick Stamp 0.2 s. BIG_X and the boss bonuses multiply the new hit. A crowd of small bugs wastes most of a hit.
- **Mole Hill** stays a Stamp stage: its dig boss wave tip says "Dig boss: Stamp hits it when it pops up."
- **Health**: Garden x1.05 (support-clusters pick B), then Desk 1 x1.04, 2 x1.06, 3 x1.18, 5 x1.04; Margin wave 12 has 12 Moths (was 8; a health cliff: 88.5 at x1, 64 at x1.0025); Pond Edge x0.95, Hose Line x0.95, Mole Hill x1.05, Trunk Room x1.12, Spider Loft x1.2, Paint Shelf x1.1, Skylight x0.98.
- `tools/bugpath-sim.js` SWAP=stamp:X: the Stamp's slot and builds go to X (the no-Stamp and support-kit runs).

Bot sim, 200 runs, smart, empty / full: Desk 74.5 / 74 / 78 / 77.5 / 76 and 100 / 100 / 99.5 / 100 / 100; Garden 0 / 0 / 0 / 7 / 0 and 92.5 / 90 / 94.5 / 89 / 98; Kitchen 0 x5 and 97 / 98 / 100 / 93 / 94; Attic 1.5 / 2 / 0.5 / 2 / 1 and 77 / 81 / 79 / 89.5 / 76.5; Garage 0 / 0 / 0 / 0 / 1.5 and 64 / 80.5 / 85 / 79 / 65; Roof 0 / 1 / 0 / 0 / 0 and 75.5 / 65.5 / 69 / 70.5 / 71.

## Triple Shot hit 1 (v1.138.1)

The user's ruling: Pin > Triple Shot loses its +1. `FORKS.pin.b.dmg` 2 -> 1 (3 needles at 3 bugs, hit 1 each, every 0.5 s, range 2.7). Its fork card line has no `+1 {fist}` now; the sentence no longer says "sees hidden" (wrong since v1.126.0). PR text and sims: `offline-apps-design/bug-path-2/build-v1373/`.

Bot sim, 200 runs, smart, all 30 stages, empty + full: only the Desk empty tree moved (the bot takes Triple Shot on the Desk and in the Garden). Desk empty 76.5 / 73 / 72 / 75 / 74.5 -> 20.5 / 69.5 / 64 / 8.5 / 46.5 at the old health. Garden (0 empty, full 91.5 / 94 / 85 / 95.5 / 90) and stages 11-30 the same as v1.133.0.

Desk health x0.86 / x0.98 / x0.96 / x0.87 / x0.85: empty 76 / 75 / 75 / 87 / 75.5, full 100 x5. Off the band: Margin (4) empty 87 (band 72-78). It jumps from 87 at x0.87 to 49.5 at x0.8725 (losses at the wave 10 and 12 bosses), so health alone cannot fit it.

## Kit aid on the loadout (v1.136.0)

Design: `offline-apps-design/bug-path-2/kit-aid` and the user's rulings. Over the tower picks, a chip for each threat the stage sends: Flyers, Shells, Hidden, Fast, Healers, Bosses (no aura chip). `BugPath.kitAid(save, map, kit, marks)` reads the stage's real queue (`queueOf`, marks on) and the hit table (`HITS`), and returns each chip's count, who answers it and its state (`ok`, `no`, `off`).
- Green when a pick answers it: Flyers `HITS.fly` >= 1; Shells a real hit through the shell (or the Flytrap); Hidden a Lamp or the Magnifier base once its world is open (seeing upgrades do not count); Fast a Glue, Sprinkler, Fan, Sugar Cube, Rain Barrel, Honey Pot or Factory (v1.146.0); Healers a Pepper Shaker or the Factory; Bosses a hit of 6 or more.
- A tick, an '!' or a dash besides the colour; the count stays on the chip; the words are in aria-label. The row redraws on each pick. Not a lock: Start still works.

## Stat icons and short lines (v1.135.0)

Design: `offline-apps-design/bug-path-2/stat-icons`. Upgrade buttons, fork cards (one change a line, also at 320 px), tree boxes, the build ring caption, the Library tower card and the tiles say what changes as a number and an icon: `+9 {fist}`, `every 0.3 s {clock}`. `ui/icons.js` draws the icons; `data/words.js` holds the lines. The number before a damage, gold, health or Crumbs icon is bold in that icon's colour.
- The full sentence stays in each button's aria-label (or a `sr-only` span) and shows in a bubble (`.lpb`, role=status, 4 s) on a 0.5 s long press of anything with `data-long`; the tap that ends a long press does nothing.
- The Library has a Bases tab (5 tiles, a card with a 2 s loop each) and shorter tab names (`Towers 20`; the aria-label still says `20 of 20 seen`).
- The range preview (`UI.rangeBox` / `UI.drawRange`): Level 1 dashed, then Level 2, the first tree box, a Cork Coaster and a High shelf as rings. On the tower card and the Tower tree.
- The respec buttons show the Crumbs back with a crumb icon.

## Files (v1.120.0)

Plain scripts, no modules and no build step; `index.html` loads them in this order and `sw.js` precaches each one.
In Node (tests, `tools/bugpath-sim.js`) `require('games/bugpath/bugpath.js')` loads `data/` and `save.js` too and returns the same `BugPath` object.

| File | What |
|---|---|
| `data/towers.js` | `TOWERS` (16: the Slingshot v1.123.0, the Sniper v1.124.0), `BASES`, `WATER_T`, `FORKS` (+ `FORK_TODAY`, `FORK_VS`, the Big Needle numbers), `ORDER`. |
| `data/bugs.js` | `BUGS`. |
| `data/worlds.js` | Waves, `MAPS` (the stages), `MAP_IDS`, `WORLDS`, `TOWER_WORLD`, `KIT`, `REQUIRED`. |
| `data/tree.js` | `TREE`, `ROW_COST`, `RESPEC`, `BRANCHES`. |
| `data/words.js` | (v1.135.0) `BugPath.words`: the short icon lines (`TREE`, `BASES`, `PLACES`, `COMBOS`) and `upLine(k, lvl, side)` / `towerLine(k)`, worked out from the tower stats. |
| `logic/*.js` | The rules only, 6 parts in load order (v1.191.1; was bugpath.js): `core` (sizes, tree rows, stars, marks, kit, bans, path), `game` (new game, stats, build, bases, kit aid, upgrade, sell), `waves`, `bugs` (Elders, auras, light, hits, stops), `factory`, `step` (one tick, and the `BugPath` object). No DOM. Shared helpers: `BugPathData._p` (CODE-STRUCTURE.md). |
| `bugpath.js` | Node entry (tests, tools): loads `logic/` in order and returns `BugPath`. The page does not load it. |
| `challenge.js` | (v1.140.0) Challenge mode: `CHALLENGES` and its rules; wraps `readSave` for `save.chal`. |
| `save.js` | `og.bugpath.v2` in and out: `blankSave`, `snap` / `restore`, `readSave` (v1 too), Crumbs, open stages, best. |
| `ui/icons.js` | (v1.135.0) `window.BugPathIcons`: 20 stat icons (24 px SVG, role=img + a word); `render('+1 {fist}')`, `words()`. |
| `ui/place.js` | Where the tower menus go (v1.120.0): `cardSpot` (the popover), `ringSlots` (the build ring), `listSpot` (the next-wave list), `BUDGET`. Pure: Node tests load it too. |
| `ui/state.js` | Page handles, UI state, localStorage, Stats, the number helper `num` / `shown` / `tidy` (2 decimals at most on screen). |
| `ui/fx.js` | Effects and animations. |
| `ui/bg.js` | (v1.165.0) `window.BugPathBG`, no DOM: `page()` the SVG round the board per world (stage 5: its boss touch), `amb()` the board's ambient bits, `flash()` the Storm Roof page brighten. |
| `ui/board.js`, `board-worlds.js`, `board-bugs.js`, `board-draw.js` | (4 parts; shared names `window.BugPathBoard`) Layout, tower icons, world backgrounds and themed squares (v1.165.0 `tRoad`, `tGrid`, `pageBg`, `ambient`), the dark layer, bugs, `draw()`. |
| `ui/home.js` | Home (v1.103.0): its own page, the Continue card, the world cards and art strips, the lock tap, the ? sheet, 'Leave?'. |
| `ui/screens.js`, `screens-ring.js`, `screens-hud.js`, `screens-kit.js`, `screens-mode.js` | (5 parts; `window.BugPathScreens`) The menus on the board (build ring, quarter card, tower popover: upgrade, fork pick, aim, sell), HUD, toast, world select, tree, loadout, `setMode`, the next-wave list. |
| `ui/main.js` | Game flow, the frame loop, taps and keys, the start, `window.BugPathArt`, the test hooks `BugPath.ui`. |
| `ui/library.js`, `library-tabs.js`, `library-cards.js`, `library-anim.js` | The Library (4 parts; `window.BugPathLibParts`; the API is `window.BugPathLib`). |
| `ui/challenge.js` | (v1.140.0) Challenge flags, card, sheet, hints, win flag. |
| `css/base.css`, `home.css`, `menus.css`, `extras.css`, `index.html` | The page (styles linked in this order; was bugpath.css). Light only, like Pip Climb (`<html data-theme-only="light">`). |
| `tools/bugpath-sim.js` | Bot sim (not shipped): `node tools/bugpath-sim.js 200 1,2,3`. |

The ui/ files share one object, `window.BugPathUI` (`UI`): a value that changes is always read as `UI.name` (`UI.s`, `UI.tile`, `UI.mode`); a fixed one is copied at the top of each file.

Where to add things:
- **A tower:** `data/towers.js` (an entry, its 2 `FORKS` sides, `ORDER`), `data/worlds.js` (`TOWER_WORLD`, maybe `REQUIRED`), `data/tree.js` (a branch), its rule in `bugpath.js` if it is a new `kind`, its icon in `ui/board.js` `drawTower`, its menu words in `ui/screens.js` (`NOTE`, `forkSay`), its `ABOUT` line in `data/towers.js` (the Library card). The Library reads it by itself.
- **A bug:** `data/bugs.js`, its rule in `bugpath.js` `step()` if it does something new, its look in `ui/board.js` `drawBug` (and `SIZE`), a tip in `ui/screens.js` (`TIPS`), then put it in waves in `data/worlds.js`.
- **A stage:** waves and a `MAPS` entry in `data/worlds.js`, its id in `MAP_IDS` and in its world's `stages`; names in `js/menu/games.js` (Continue) and `js/stats.js`.
- **A world:** a `WORLDS` entry, its `REQUIRED` towers, its look in `ui/board.js` (a `*Base` painter), its tint in `bugpath.css` (`.wc-N`).

## Rules

- Board 7 x 11. Start with 180 gold and 20 lives. A bug that gets in bites off its Bite in lives.
- Gold: each kill pays the bug's gold; each wave held pays 25 + 5 x wave.
- A tower built between waves sells for all its gold until the next wave starts; after that (or built in a wave), 70%.
- Towers shoot the bug furthest along the path. Shells block Pins. Only Pin and Lamp hit flyers. Hidden bugs need a Lamp or a level 3 Pin, and a Lamp lets every tower in its light see them. Bosses feel half the Glue.
- Health grows 5% a wave, times the map's factor.

| Tower | Cost | Range | Hit | Every | Upgrade 1 | Upgrade 2 (v1.101.0: a fork, A / B; see below) |
|---|---|---|---|---|---|---|
| Pin | 50 | 2.2 | 1 (point) | 0.5 s | Quick Pins 45: 0.3 s | A Big Needle 70: hit 10, 2.0 s, x1.5 on flyers / B Triple Shot 70: 3 bugs, hit 1 (2 before v1.138.1), 0.5 s |
| Ink Pot | 90 | 2.0 | 2, splash 0.9 | 1.5 s | Big Blot 70: hit 3, splash 1.3 | Heavy Ink 130: hit 6, 1.3 s |
| Glue | 60 | 1.8 | 50% slow 2 s, 2 bugs | 1.0 s | Thick Glue 50: 65%, 3 bugs | Acid Glue 90: 2 a second |
| Lamp | 80 | 2.0 | 1, jumps to 3 | 0.8 s | Bright Lamp 60: range 2.8 | A Moth Light 100 / B Bright Arc 120: hit 2, jumps to 5 |
| Stamp | 120 | 1.5 | 8 | 2.0 s | Heavy Stamp 90: hit 14 | Quake 150: all within 0.8, 1.7 s |

Bugs: Ant, Mite (fast), Beetle (shell), Moth (flies), Shade (hidden), Roach (2 Ants), Grub (a Roach), Nurse Ant (heals), Snail (tough, a Beetle). Bosses at waves 5, 10, 15, 20: Queen Ant, Stag Beetle (shell), Moth Mother (flies), Hive Queen (heals).

## Maps

Each map has its own wave list. Map 1 opens map 2, map 2 opens map 3.

| Map | Path | Health factor |
|---|---|---|
| 1 Switchback | top gate, 3 bends down | 1 |
| 2 Spiral | left gate, winds in to the middle | 1.2 (more bugs too) |
| 3 Two Gates | two gates; bugs take turns | 0.76 (fewer bugs too) |

Bot sim, 200 runs a bot (`node tools/bugpath-sim.js 200`), win %:

| Bot | Map 1 | Map 2 | Map 3 |
|---|---|---|---|
| Smart | 74 | 74.5 | 72.5 |
| Random | 35.5 | 42 | 35.5 |
| Pins only | 0 | 0 | 0 |
| No upgrades | 0 | 0 | 0 |
| No Lamp | 0 | 8.5 | 0 |

## Home (v1.103.0)

Design: `offline-apps-design/bug-path-2/home/README.md` (mockups, `anim-home.html`). UI only: the rules, waves, save and bot sims are unchanged.

- **Its own page** (`section#home`, `ui/home.js`): `body.on-home` hides the stage page (`header.bar`, `main.bp`: HUD, Pause, board, Start, 2x, sheet). Top bar (sticky): Exit · Bug Path · **?**, then **Tower tree · N crumbs** and **Library**. The Tower tree and the loadout are pages of the same shell (the board's panel moved in) with **‹ Home** in place of Exit.
- **Continue card** first when a run is saved: '<World> <n> · <stage>', 'Wave N of W · lives · gold', **Continue**. The app opens here with a saved run (user Q1), not in the paused stage.
- **Ask before leaving** (Q2): a stage tap with a run saved asks 'Leave Margin? Wave 6 counts as a loss.' with **Leave** / **Keep** (Keep focused; Esc = Keep). Leave ends the run as before (best, Stats loss, Crumbs).
- **Where it opens** (Q3): the newest open world under the bar; with a saved run, the top (the Continue card).
- **World cards**: 6 (the Garage and the Roof are 'Coming soon', UI only, not in `BP.WORLDS`). Open: a 56 px art strip (painted once a card), number, name, about, ★ n/15 + bar, 5 stage buttons (won / next / locked), a 'Next:' line ('All 5 won. Replay for stars: ...', 'All 15 stars.'), tags. Locked: dashed, 40 px grey strip, lock badge, '10 Desk stars to open' + n/10 bar.
- **Motion** (anim-home): cards rise 10 px and fade in, 60 ms apart; on the first open and after a win the star counts and bars fill (critical damping, never past) and the stars pop; an ant walks each open strip for 6 s, then the loop stops. A locked tap: 4 shakes (6 px, decaying), ink ring, a toast ('3 more Garden stars open the Kitchen. Try 4 Hose Line.': the open stage with the most stars left). Reduced motion: the end state at once, no shake, no ant.
- **? sheet**: How to play and the keys (they left the stage page); also in the pause menu. 'Worlds' buttons say **Home**; after a win the next stage says 'Next: Spiral'.

## The tower menus (v1.120.0)

Design: `offline-apps-design/bug-path-2/tower-menu/README.md` (A for towers, B for building; the user's rulings).
The old sheet under the board and its build cards are gone: the menus sit on the board (`#tmenu`, a layer over the
canvas), so the page fits 390 x 844 and 320 x 568 with no scroll, and the board grows a little at 390 (51 px squares on 7 x 11).

- **A tower (A, a popover):** a card beside the tower with an arrow at it: name and level, a short stat line (390
  only), Shoot first on aimed towers, Upgrade (cost, what it adds) and Sell (the refund), the Library. At level 2 the
  A/B pick: 2 cards side by side, each one sentence and its 'vs' words (320: the 'vs' words only). One tap buys.
- **An empty square (B, a ring):** round 48 px buttons (icon + cost) round the square. The first tap picks one: the
  caption at the board's top (or the first row clear of the buttons) names it and says what it does; a second tap on
  it builds. Too little gold: the caption says how much more. After a build the ring closes. A road square (the
  Attic's Snap Trap) and a free quarter of a split square get a ring too; a split square first shows its 4 quarters
  in a card.
- **Where (`ui/place.js`):** the card tries above, then below, then right, then left: the first spot fully on the
  board that covers neither the tower square nor the next-wave list (it may slide sideways off the list; the arrow
  stays on the tower's row or column). The ring: 66 px out all round in the open; at an edge a half ring and in a
  corner a fan on the open side; what does not fit goes to a second row (120 px, then 174, 228), never off the board
  or on the list. Size budgets: 236 x 230 (390), 186 x 188 (320); the logic test checks every square of every stage.
- **Close:** tap off the menu, tap the tower or square again, or Esc (focus goes back to the board; the next Esc
  pauses). A tap on another tower moves the menu. The game keeps running.
- **Screen readers:** each menu is a `role="dialog"` named for what it is ('Pin, level 1 of 3', 'Build on this
  square'); focus goes to its first button; the caption and the buy news are `aria-live`. A tap opens a menu without
  the focus ring; keys show it.
- **Motion:** a menu pops out of the tower (0.16 s) and 3 coins fly from Gold to the tower on a buy. Reduced motion:
  no pop, no coins.

## The next-wave list (v1.116.0)

Design: `offline-apps-design/bug-path-2/next-wave/` option A, with the user's rulings (gates once at the top, no chips).

- **Rules:** `queueOf(s, w)` builds a wave's queue (kinds, times, roads, Elites and Leaders; `startWave` uses it, `tierUp(s, queue, w)`).
  `waveList(s)`: before a wave, the next wave's queue; during it, `s.queue` (still to come). `{ w, live, n, rows: [{ k, n, e, l, boss, fly }], gates: [{ g, n }] }`:
  a row a bug kind, boss rows last; `gates` only when 2 or more gates are used. Bugs a split or a call makes are not in it.
- **UI** (`ui/screens.js` `nextList`, CSS `.nwl`): a `div#nwl` on the board (`#wrap`), 70% see-through, `pointer-events: none` but the hide
  button (24 px, a 44 px tap via `::after`; `UI.nwMin`). A row: `12x`, a crown on a boss row, the bug's own drawing (`BugPathLib.icon`, as the
  Library), a small wing on flyers, a gold ring + star and the Elite count, a thick red ring with an L and the Leader count (no crown: only the
  boss has one). With gates, the header is `A 12 B 12`; else the total. `aria-label` says it all ('Next wave 11: 24 bugs (12 at gate A, 12 at
  gate B). 5 Snails, 2 Elites; ...').
- **Motion:** build time slides in (0.2 s); during the wave (`.live`): 55%, scale 0.82, rows count down (updated each frame) and drop off; a
  row whose count drops flashes gold once. Reduced motion: no slide, no flash, no transition.
- **Spot** (`spotOf`): bottom left, unless its box (the list's size in squares) holds a square where a road starts or ends (a gate or a store);
  then bottom right, left middle, right middle, top left, top right. Slate Cross and Storm Roof: left middle.
- **Gone:** the chips beside Start (`#wchips`, `waveChips`, `chipTip`, the boss sentence). The tip line under the sheet (`nextNote`) stays.
  Plurals: `UI.plural` and the Library's: Crane Flies, Roaches.

## Puddles make Wet, a fair Mole (v1.115.4)

- A ground bug on a Garden puddle is Wet (`STATUS.pudWet` 2 s, a fixed time like the Sprinkler; an Ant is still Wet 2 squares
  after it leaves). It uses `wetBug`, so Wet + spark, Wet + fire, Storm Rod jumps and the Wet dot all apply. Flyers are not
  wetted. The puddle still slows (30%).
- The Mole Cricket does not dig when it would come up (3 on, plus what it walks under) inside the last `DIG_END` 4 squares.
  On Hose Line (stage 9, a 17-square road) it could skip the towers by the exit. Weevils (they come up where they are) are not changed.
- Health retune (sim 200 runs, smart bot, empty / full tree, before -> after): Lawn x1.02, Flower Bed x1.03, Mole Hill x1.02.

| Stage | empty | full |
|---|---|---|
| 6 Lawn | 0.5 -> 0.5 | 98 -> 98 |
| 7 Flower Bed | 9.5 -> 9.5 | 89.5 -> 88 |
| 8 Pond Edge | 9 -> 10.5 | 70.5 -> 70.5 |
| 9 Hose Line | 0 -> 0 | 97 -> 97.5 (lives kept 4.8 -> 7.1) |
| 10 Mole Hill | 0 -> 0 | 97.5 -> 97.5 |

Pond Edge's health was kept: x1.02 takes empty to 10 but full to 60.

## Routes v2: new roads, tunnels, a bridge, door switches (v1.125.0)

Design: `offline-apps-design/bug-path-2/routes-v2/README.md` (picks marked; the user said build). Shots: `routes-v2/build/`.

| Stage | Road | Health factor (x world) |
|---|---|---|
| 6 Lawn | ring to a store in the middle | 1.01 |
| 7 Flower Bed | bottom gate, loop over its own road, store at the top | 1.713 |
| 8 Pond Edge | one gate, two stores round the pond (route graph) | 0.8313 |
| 9 Hose Line | tunnel: into the hose at (3, 10), out at (7, 1) | 0.7965 |
| 11 Counter | one straight lane, no short cut | 0.684 |
| 12 Sink | tunnel: down the drain (4, 5), out at (1, 8) | 0.744 |
| 13 Stove | loop round the stove; small bugs cut over the stove top | 0.935 |
| 14 Pantry | door switch: 2 gates, one a wave, A first | 0.644 |
| 16 Trunk Room | bottom gate, two stores at the top (route graph) | 0.51 |
| 17 Rafters | bridge at (2, 10): the first pass goes under | 0.675 |
| 18 Old Rug | ring round the edge, store by the gate | 0.5025 |
| 19 Chimney | tunnel: fireplace (2, 7) to (7, 2) | 0.5191 |
| 20 Spider Loft | bottom gate, up the middle over its own road twice | 0.8604 |

- **Tunnels** (`tunnels: [{ a, b, len, look }]`, a and b next to each other in a path): `buildPath` makes a segment of length `len` (3) with no road squares and a `hide` range. A bug inside is out of reach (`gone(b)`: no target, no hit, no splash, no chain, no web, no heal, no Leader aura); puddles, oil and rain under the line do nothing. Timers keep running (burn and acid keep hurting). No dig starts if it would end inside (`digHits`); a hop stops at the hole (`nextHide`); Fan and Sprinkler pushes stop at the exit (`pushTo`). Flyers take `s.air[road]`, a copy of the road whose tunnel segment is the straight line (in reach). Look: both holes the same colour and number, an arrow in or out, a hose (Garden) or dotted pipe; a bug inside is the digger's mound moving along the line.
- **Bridge** (`bridges: [[c, r]]`): the first pass through the square is a 1-tile hide; planks are drawn across it.
- **Door switch** (`swap: 1`, a 2-gate route graph): `turns(routes, wave - 1)`: every bug of a wave takes one gate, A, B, A... The shut gate has a grey cover and a red bar; the next-wave list names the open gate.
- Bot: `cover()` skips the flyers' copy and squares inside a tunnel. Logic tests for the mechanics that place towers by square keep the old roads of 6, 11 and 16 as fixtures (906, 911, 916).

Sim, 200 runs, smart bot, empty / full tree, win %:

| Stage | 6 | 7 | 8 | 9 | 11 | 12 | 13 | 14 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| empty | 0 | 0 | 9 | 2 | 0 | 0 | 0.5 | 2 | 1.5 | 1 | 2 | 0 | 0 |
| full | 94.5 | 98 | 71 | 85 | 100 | 100 | 100 | 98.5 | 71.5 | 79.5 | 63 | 84.5 | 66.5 |

Mole Hill (10) 0 / 95.5 and Big Kitchen (15) 0 / 99.5 are unchanged. Off the bands by a little: Pantry 2 / 98.5 (Kitchen 0-0.5 / 99.5-100: the doors make wins swing; x0.85 takes empty to 11.5, x0.95 full to 97.5) and Old Rug 2 / 63 (Attic 0-1.5 / 64.5-84.5; 0.5015 gives 2.5 / 67.5, 0.5035 gives 1 / 60.5).

## Respec one branch (v1.133.1)

PR text and shots: `offline-apps-design/bug-path-2/build-respec/`.

- The Tower tree has two buttons under the rows: **Respec <branch>** (the branch on screen, Common too) and **Respec all** (as before). Each asks first ("Tap again: +N crumbs"), then pays. Side by side; stacked under 330 px.
- `BP.branchSpent(tree, br)`, `BP.respecBranch(save, br)`: that branch's rows back, `floor(its row costs x RESPEC 70%)`; other branches kept. Off when the branch has nothing bought.
- Note: two branch respecs can pay a crumb less than one Respec all (each rounds down on its own).

## Support sides: Ink Well, Lens, Bee Keeper (v1.133.0)

PR text, shots, sims: `offline-apps-design/bug-path-2/build-supports/`. Side b of 3 towers is now a support side (old saves that took b get the new b; the fork is stored as a side, not a name).

- **Ink Pot B Ink Well** (110, hit 4, was Ink Pool): a bug its blot hits is marked for `STATUS.ink` (2) s (`b.wellT`); each `hit()` on it does +`WELL` (2) more, from any tower. Damage over time does not use `hit()`, so no burn grows. A plain Ink Pot blot inks but does not mark. Tree: Sticky Ink (B) is unchanged.
- **Mirror B Lens** (80, was Focus Glass): towers within `lensR` 1.5 get +`lens` 0.3 range (`lensAt` in `runStats`; not Mirrors, not itself; the best Lens counts, no stacking; a webbed Lens gives none; the Sniper's whole map is left alone). It still bounces sparks like any Mirror. Tree: Bright Bounce (B, it helped Focus Glass) is now **Wide Lens** (B): Lens reach +0.5.
- **Honey Pot B Bee Keeper** (80, pays 30 a wave up to 220, was Honey Trail): towers within `keeperR` 2 pay `keeper` 15% less for upgrades (`keeperAt` in `upCost`, rounded; not itself; the best one counts; webbed: none). Selling gives back from what was paid. Tree: Sticky Lid is now **Long Reach** (Bee Keeper reach +0.2), Wide Trail (B) is now **Head Keeper** (B): 20% off.
- The bot never takes side b of these 3 by default, so the stage bands do not move (all 30 re-simmed). Side sims: `FORK=ink:b`, `FORK=mirror:b`, `TB=honey FORK=honey:b`.

## Coin Dish credit, tower card loops, the Mole's dig (v1.132.2)

PR text and shots: `offline-apps-design/bug-path-2/build-v1321/`.

- **Coin Dish:** a kill is the tower's (`bug.killer`) when its hit kills (as before), and now also when its own status kills: Acid Glue and Slow Burn acid (`acidBy`), a Candle burn (`burnBy`; a stove ring burn is nobody's), a Pepper cloud (`cloud.by`), a Sour Cube's chew, a Silk Link share (`dot()`); a Mirror bounce is the Mirror's (`s.curT` during the bounce). Each paid kill pushes fx `coinPlus`: a gold "+1" (none under reduced motion). Before: Pepper, Acid Glue, Candle and Mirror on a dish paid 0.
- **Library tower cards:** the Sugar Cube, Candle, Flytrap and Honey Pot have a 2 s loop (chewing and the cube's health; a Pin shot through the flame and the burn; an Ant eaten whole, the digest ring, an Elite bitten; the pot fills and pays at the wave end). Their stat boxes say Eats / Health / Burn / Pays (not "Hit 0"), and their Good vs / Bad vs boxes are filled. The Level 2 line of the Sugar Cube and Honey Pot was empty (`changes()` now says health, pays, wet).
- **Mole Cricket:** digs every 8 s (was 6) and pops up `DIG_D` 2 squares on (was 3); her Dig Crew follows. The Weevil stays at 6 s and comes up where it is. Sim 200 runs: Hose Line 0 / 95.5, Mole Hill 0 / 90 (both as before), Mole Hill all 5 marks 18.5.

## Tower icons on the tree and the loadout; Big Garage and Old Rug (v1.131.1)

PR text, shots, sims: `offline-apps-design/bug-path-2/build-v1301/`.

- **Icons:** the Tower tree shows the picked tower's icon (the Library's drawing, `drawTower`) on top of its rows, with its name and world (`.trh`; none on Common). Each loadout pick shows its icon over its name (`.kitb .tic`).
- **Big Garage (25):** `escortAny`: there a boss's escort keeps its own gate turns (not the boss's road). Health `XH[4]` x1.5. Sim 200 runs: empty 13 -> 3.0, full 63.5 -> 65.5, all 5 marks 15.0. Tried first (the user's pick): one more Lamp for the Garage bot (`GLAMP=1`, now opt-in): empty 1.5 only at health x1.6, where full fell to 36, and it took Oil Stain / Car Bay full down 15-40; the Elder Dust only from wave 15 there: health alone still could not fit both.
- **Old Rug (18):** `AH[2]` x1.03: empty 3.5 -> 2.5, full 75.5 -> 70. 0-1.5 needs x1.15 (0.5), where full drops to 50.
- Garage 21-24 unchanged (21 0 / 66.5, 22 0 / 79.5, 23 0 / 78, 24 1 / 82).

## Boss escorts, auras, Elders, 7 new combos, a loop for each Place (v1.130.0)

Design: `offline-apps-design/bug-path-2/boss-combos/README.md` + `ANSWERS.md` (all picks as written; the user said build). Data: `AURAS`, `ELDER*`, `RAIN_AURA` in data/bugs.js; `COMBO`, `COMBOS` in data/effects.js. Shots, sims, PR text: `offline-apps-design/bug-path-2/build-boss-combos/`.

- **Escorts** (`queueOf`, pick A): a boss goes out first, at the start of the group listed just before it; that group (its escort) follows 1 s later, same gaps, all on the boss's road. A 2nd boss right after joins in the middle of the same escort. No wave list edits. Staple Run waves 10 / 15 / 20: the 2nd boss is swapped for its kids (6 Ants, 3 Beetles, 4 Moths): no 2-boss waves before the Attic (none exist after it today either).
- **Auras** (`auras()` once a step, `b.aur`): Queen Ant **March** r 1.5 +20% speed; Stag Beetle **Shield Wall** r 1.5, 1 shield (the next `hit()` does nothing; ticks skip it), easy once only, Elder back after 3 s; Moth Mother **Flyer March** r 1.5 flyers +20% (Elder: **Dust** r 1.25, bugs in it hidden); Hive Queen **Royal Jelly** (her heal, r 1.2 -> 1.5); Mole Cricket **Dig Crew** r 1.5, up to 4 ground bugs dig with her and come up 3 on (never in the last 4); Roach King **Feast** r 2, +4% health when a bug dies in it (not eaten, not in pepper), once every 2 s (Elder 1 s); Spider Mother **Silk Link** r 1.5, 30% of each hit on her goes to the nearest bug in it; Rhino **Stampede** r 1.5, ground bugs in it charge x1.5 with him, no slow holds them (cubes and stuns still do); Hornet Queen **War Cry** r 1.75, a bug that was in it bites +1.
- **Rules:** bosses buff bosses; different auras stack, one of each kind; Leader +10% vs March: the bigger; a boss under ground, in a tunnel or dead has no ring; split kids start with none; numbers do not grow with Swarm marks; no burn grows.
- **Elders** (`elderOn(map)`: the Attic on, and Big Kitchen): Stag, Moth Mother, Roach King only. Same health, speed and gold. A gold crown with a red gem, a double ring, "Elder" in the boss band, the banner and the next-wave list; a tip on their waves; a line on the Library boss card.
- **Look:** a ring under each boss (soft tint, dashed edge in the aura colour, its icon on the edge); a badge top right on each bug in a ring (an icon a kind; none on a bug still hidden). Shield blocked: "blocked"; Feast "+"; Silk Link a thread.
- **7 combos:** Ink + Lamp (a spark jumps 1.6 between Inked bugs, else 1.1; Mirror bounces too); Down + Flytrap (a netted or Wet-dropped flyer: digest x½); Sugar + Tack (point hits on a chewing bug x1.5); Burn glows (`seen()` while `burnT > 0`); Oil + Fan (an Oiled ground bug is pushed 0.5); Wet + pebble (a Slingshot hit on a Wet flyer: it walks 1 s, once every 4 s, not bosses); Rain + aura (the Roof: a Wet boss's ring is half). They open with their world. The first time each fires (`fx 'combo'`): a banner and a toast, once a save (`save.cb`, a bit per COMBOS index). The teaching stage's next-wave note tips it until found.
- **Library:** 12 combo tiles, a loop for each new combo; a boss card's Aura and Elder lines, its ring in the loop. **Places:** each of the 12 has its own loop with its tower (ink splash +0.3, water push 0.8 vs 0.5, grass hides until the Lamp, stove ring burn and +1 pepper, stove top fires more often, shelf +0.5 range and +40, vent push 0.7 vs 0.5, turning wind back then on (boss half), window +30% light, tunnel no hit while under, bridge under vs over, door switch A then B). Reduced motion: one still frame.
- **Health retune** (200 runs a cell, smart bot, 2 sims at a time): Desk hp x0.92 / x0.79 / x0.98 / x0.93 / x1.12; GH 6 x0.95, 8 x1.2; KH 11 x0.9, 12 x0.88, 14 x0.87; AH 16 x0.92, 17 x0.92, 18 x0.865, 19 x0.95; XH 22 x1.08, 23 x0.87, 25 x0.48; RH 26 x0.95, 27 x1.03, 28 x0.9, 29 x0.88, 30 x0.97. `MARK_K` 1: 3.2, 2: 0.7, 4: 0.6, 5: 0.9 (all 5 marks on each stage 5, full tree: 14.5 / 14.5 / 14 / 21 / 31 / 23.5).

| Stage | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| empty | 76.5 | 73 | 72 | 75 | 74.5 | 0 | 0 | 0 | 0 | 0 | 0 | 0.5 | 0 | 2.5 | 0 |
| full | 100 | 100 | 100 | 100 | 100 | 91.5 | 94 | 85 | 95.5 | 89.5 | 99.5 | 98.5 | 100 | 92 | 96 |

| Stage | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| empty | 0 | 0.5 | 3.5 | 0.5 | 0 | 0 | 0 | 0 | 1 | 13 | 0 | 1 | 0 | 0.5 | 0.5 |
| full | 69 | 83 | 75.5 | 61.5 | 78.5 | 66.5 | 79.5 | 78 | 82 | 63.5 | 71 | 60 | 67.5 | 70 | 64.5 |

Off the band: Big Garage (25) empty 13 (band 0-3). Its losses sit at wave 12, the Elder Moth Mother's Dust hiding her Horseflies, for both trees; health alone moves full far more than empty (x0.58: 10.5 / 55.5; x0.48: 13 / 63.5). A later knob: Dust only from wave 15 there, or a Lamp in the bot's Garage kit.

## Swarm marks and the Library's Places tab (v1.129.0)

Design: `offline-apps-design/bug-path-2/swarm/README.md` sections 1-3, 5, 7 with the user's picks: marks open in a world when its stage 5 is won (A); sizes per world; +20% Crumbs a mark. Numbers in data/worlds.js (`MARKS`, `MARK_K`, `MARK_CR`). Shots, sims, PR text: `offline-apps-design/bug-path-2/build-step6/`.

- **Marks** (bits in `s.mk`; `newGame(m, { mk })`): 1 **Thick Hide** bugs +8% health, bosses too (`queueOf` scale); 2 **Swarm** +10% of each non-boss group, rounded with the rest carried, the extras (`q.nog`) and their split kids pay no gold; 4 **Elite Call** a second `tierUp` pass from wave 6 (the Roof: on top of its own), at least 1 a wave, `q.plain`: plain gold, no tier Crumbs; 8 **Quick Feet** bugs walk 5% faster (`s.mkSp`, charges too); 16 **Lean Purse** 5% less gold from bugs and waves (`earn`, part gold kept in `s.gAcc`; not the Honey Pot). Sizes are the Garden's x `MARK_K[world]` (`markSize`): Desk 4, Garden 1, Kitchen 2, Attic 0.7, Garage 0.6, Roof 0.4 (tuned so all 5 marks on a world's stage 5, full tree, land in the design's 10-40%). Elite Call: `max(1, round(K))` Elites + `round(K)` Leaders per 20.
- **Burns do not grow with marks:** the stove ring and the Candle burn a flat amount a second; Thick Hide only adds health.
- **Crumbs:** `crumbsOf x (1 + 0.2 x marks)`, rounded once; stars are paid outside it, as before.
- **Unlock** (`marksOpen(save, world)`): the world's stage 5 won. Then every stage there opens the loadout (World 1 too), with a mark row each (icon, name, the world's numbers, +20%, a toggle; the whole 56 px row is the button, `aria-pressed`), a sum line (`role=status`) and "Start · n marks". The loadout keeps the last marks a world (`save.mkOn`).
- **Score:** `save.mk[map]` = the most marks on in a win (`noteBest`). Home: a diamond badge under each stage's stars (0 dashed, 5 dark red with a gold ring) and `◆ n/25` a world; "marks: win stage 5" before. HUD: `◆n` by the wave count. The win text names the marks and the Crumbs factor.
- **Save:** `mk`, `mkOn` (cleaned in `readSave`: won maps only, 1-5; known worlds, 1-31); run `mk`, `ga`.
- **Library Places tab** (`PLACES` in ui/library.js, numbers read from `ENVX`, `STATUS`, `WATER_BONUS`, `WIN_X`): Spilled ink, Water, Tall grass, Tunnel, Stove ring, Stove top, High shelf, Door switch, Window light, Bridge, Wind vent, Turning wind. A card each: the rule, its stages, its towers and a 2 s loop; a world not open shows '?' tiles. 4 tabs in one row.
- **Bot:** `MK=bits` in tools/bugpath-sim.js. Default 0: no change.
- **Heat Pad side run (v1.128.0, Car Bay full 0%):** the engine is right (rate / 1.15). The `TBB` plan buys the base before the first tower, so its 40 gold delays the opening: 40 runs: fast 0 at 40 gold also gives 0%, fast 0.15 at 0 gold gives 90%. A bot-plan effect, not a game bug.

## Towers and bases: Sugar Cube, Candle, Honey Pot, Flytrap, Cork, Heat Pad, Coin Dish (v1.128.0)

Design: `offline-apps-design/bug-path-2/towers-bases/README.md` section 2 with the user's picks. Numbers in data/towers.js (`TOWERS`, `FORKS`, `BASES`); worlds in data/worlds.js (`TOWER_WORLD`). Shots, sims, PR text: `offline-apps-design/bug-path-2/build-step5/`.

- **Flytrap** (World 2, kind `chomp`, 80): eats one non-boss ground bug whole within 1.4 (no split), then digests 4 s whatever the bug's size (the user's pick "fixed"; Quick Gut 3 s; a Warm Glow or Heat Pad shortens it as it does any rate). An Elite or Leader is too tough: a bite of 20. Starts on Strongest. A Twin Head eats 2; B Iron Jaw bites 40 and eats big bugs.
- **Sugar Cube** (World 3, kind `sugar`, 40): on a road square; ground bugs within 0.45 stop and chew it (1 a second, a boss 4); health 20 (Big Cube 35; A Rock Candy 70; B Sour Cube 30, sour). Eaten = gone. No limit on cubes. Sells by its health left. A health bar on the board.
- **Candle** (World 4, kind `candle`, 60): no shot. A Pin, Tack or Ink Pot shot whose line passes within 1.0 of the flame (Tall Candle 1.25) sets the bug it hits burning 1.5 a second for 2 s. Bosses take half; Wet halves a Candle burn; oil does not double it; a new burn resets the timer (it shares `burnT` with the stove ring, `burnC` marks a Candle burn). A Big Flame; B Wax Drip.
- **Honey Pot** (World 6, kind `honey`, 80, one a map): no attack; pays 20 at each wave end it is held until it has paid back its cost (Full Pot 30 to 140; A Bee Hive, B Honey Trail). Sells for half. The save keeps what it has paid (`run.ex`). Tree: Sticky Lid / Cheap Pot; Busy Bees / Wide Trail; Head Start / Sweet Smell (no extra gold, only the same total sooner).
- **Bases** (in `BASE_ORDER` with the Bottle Cap and Magnifier): **Cork Coaster** (World 2, 30) +0.3 range; **Coin Dish** (World 4, 30) +1 gold for each bug the tower on it kills (`bug.killer`); **Heat Pad** (World 5, 40) fires 15% faster. No base on a special square (stove top, shelf, vent, window). On land the build ring has a **Base** button that opens the base ring (with Back); on water the Bottle Cap shows directly.
- **Bot:** no change by default. `TB=flytrap|sugar|candle|honey|factory` adds the tower as a 7th kit slot; `TBB=cork|heat|coin|mag` adds a base step to the plan.

Health: Stove (13) x1.08, Storm Roof (30) x1.02. Bot sim, 200 runs, all 30 stages: as v1.127.0 except Stove empty 0.5 -> 0, Storm Roof empty 0 -> 0.5, full 67 -> 62. No band breaks. With `TB=candle`, Big Garage (25) empty 3.0 (band 3).

## Places: ink, stove ring and top, shelves, vents, the turning wind (v1.127.0)

Design: `offline-apps-design/bug-path-2/env-effects/README.md` with the user's picks (freezer and lit oil dropped). Numbers in `ENVX` (bugpath.js); squares in data/worlds.js (`MAPS[m].ink`, `ring`, `top`, `shelf`, `vent`, `wind`). Shots, sims, PR text: `offline-apps-design/bug-path-2/build-step4/`.

- **Spilled ink** (road, Desk 3-5, 2 squares): a ground bug on it is Inked `STATUS.ink` 2 s; an Ink Pot blot on a bug standing in it splashes +0.3.
- **Stove ring** (road, Kitchen 12 / 13 / 15, 2-3 squares): a ground bug that crosses it burns 0.5 a second for 3 s (`burnT`; one burn at a time; Wet bugs do not catch). A pepper cloud there +1 a second; fire hits there x1.5. Drawn as a coil with a flickering red rim; a burning bug gets the burn flames.
- **Build squares** (`s.bsq`, `t.sq`; the save knows them; no base on them): **stove top** (beside each ring) Pepper Shaker or Torch rate x0.8; **high shelf** (Kitchen 11 / 14, Garage 22 / 24) any whole-square tower +0.5 range, costs +40 (`buildCost`); **wind vent** (Roof 26-30) Fan push +0.2, Bellows reach +0.5. A corner chip on the tower box; the build ring's caption starts with the square's rule; shelf costs show +40.
- **The turning wind** (`s.wind`, the Roof): every 10 s (first at 5 s into a wave), every flyer 0.5 back, the next gust 0.5 on (bosses half); outside the 3-push cap. Streaks and 'Wind: back' / 'Wind: on'.
- **Squares moved for the routes v2 roads:** Kitchen 12 ring (7,6) -> (7,4) and top (6,5) -> (8,5); Stove tops (4,5), (5,5) -> (4,3), (5,3); Kitchen 11 shelves (7,4), (7,6) -> (3,6), (5,6) (the old squares no longer reach the road). The rest are the design's squares.

Bot sim, 200 runs, all 30 stages: as v1.126.0 except Two Gates empty 71.5 -> 76.5 (health x1.02), Staple Run empty 74.5 -> 78, Stove empty 0 -> 0.5 (x1.04), Roof full 61-70.5. No band breaks.

## Hidden bugs, the light tower, Magnifier, tall grass, window light (v1.126.0)

Design: `offline-apps-design/bug-path-2/hidden-lamp/README.md` (the "Final" column) and `env-effects/README.md` (tall grass, window light), `towers-bases/README.md` (Magnifier). Squares placed on the routes v2 roads (v1.125.0). Shots, sims and the PR text: `offline-apps-design/bug-path-2/build-step3/`.

- **Hidden tags** (`HIDE_FROM`, `hideUp` in `queueOf`): Kitchen from wave 5 every 10th non-boss bug, Attic from wave 1 every 6th, Garage from wave 5 every 10th, Roof from wave 4 every 8th; every 2nd Elite or Leader; the Spider Mother (`HIDE_BOSS`). Shades hide anyway (no tag). `q.hid` -> `bug.hid`; split kids keep it. `hiddenNow`: a tag, a Shade, or a ground bug (not a boss) on a **tall grass** road square (`MAPS[m].grass`, Garden 7-10).
- **Sight** (`seen`): a tower with `see` (Lamp, Big Needle, Sharp Eye Quick Pins, Rod Sight, Night Scope, any tower on a **Magnifier**), any Lamp's light (its range, + Bright Eye), within `MIRROR_SEE` 1.0 of a Mirror that sits in a Lamp's light, or a Wet bug on the Roof. Triple Shot no longer sees. Spark jumps and Mirror bounces go to seen bugs only. Area hits (splash, clouds, traps) still land.
- **The Attic dark** no longer cuts range or sight (merged into hidden bugs); the dark look stays, the light pools show where the Lamps see.
- **Lamp** (the light tower): range (= light) 2.0, Bright Lamp 2.4; A **See Far** (was Moth Light; no flyer slow) light 2.8; B Warm Glow light 2.8; sparks jump to 2 (was 3). Tree: Strong Lure -> **Farther Light** (See Far +0.2); Quick Eye -> **Sharp Eye**.
- **Magnifier** (`BASES.mag`, 30 since v1.140.1, was 40, the Kitchen): on land; the tower on it sees hidden bugs (`st.see`, `st.mag`).
- **Window light** (`MAPS[m].win`, Attic 16-20, 2 squares by the walls; `t.win`): a Lamp or Mirror there has +30% range (`WIN_X`).
- **Look:** hidden bugs faded with a dashed dark edge, a solid warm ring once seen; grass blades (a front row over the bugs, swaying; still under reduced motion); window panes with a sun pool; the next-wave list puts hidden bugs on their own row with a crossed eye, and the tip names them ("1 hidden Moth: a Lamp shows them").
- **Bot:** Big Needle from the Kitchen on (Triple Shot on the Desk and in the Garden); Sharp Eye in worlds 3-5.

## Sniper, water squares, Bottle Cap, Sprinkler wets flyers (v1.124.0)

Design: `offline-apps-design/bug-path-2/sniper-env/README.md` and `towers-bases/README.md` section 3, with the user's picks (Stamp on oil dropped). Shots and sim tables: `offline-apps-design/bug-path-2/build-step2/`.

- **Sniper** (`sniper`, World 5, kind `snipe`, `AIMED`): 150, every 5 s, range 99 (the whole map), hit 10 to one **ground** bug; not a point tower, so shells do not stop it; no hidden bugs (`snSee`). `rooms: [5, 6]`: `canBuild` refuses it on Desk to Attic stages even when it is carried; `one: 1`: one a map. `aim0: 's'`: built on Strongest. `snipeList` is its target list (the step and the aim line share it). Scope 90: hit 15. A Pierce Shot 130: hit 12 to every ground bug within 0.35 of its line (to 1.15x the target's distance). B Marker 130: hit 20, the bug takes +25% from every tower for 3 s (`snMarkT`, in `hit()`). Tree: Quick Bolt -0.5 s / Cheap Sniper -20; Wide Pierce +0.15 (A) / Long Mark +1.5 s (B); Night Scope / Head Shot (every 4th shot x2). Board: a red reload ring on it; in a wave a dashed red aim line and a cross on its next target. The ring shows it dimmed where it cannot go, and says why.
- **Water squares** (`waterSq`: a Garden puddle or a Roof gutter square that is not road): only the water towers (`WATER_T`: Sprinkler, Rain Barrel, Storm Rod) stand there; there `runStats` adds `WATER_BONUS`: Sprinkler push +0.3 (Jet 1.1; the 3-push cap holds), Barrel splash +0.3, Rod +1 jump to Wet bugs. A water tower picked in the build ring marks every water square it may use (white dashed ring + blue wave). A tap on a water square opens a ring of the water towers and the Bottle Cap.
- **Bases** (`BASES`, `BASE_ORDER`, `s.bases`, `canBase` / `placeBase` / `sellBase` / `ownedBases`): one a square, under the tower; selling the tower keeps it; it sells for 70% from an empty square (Sell base in the ring). **Bottle Cap** (20, the Garden): water squares only; then any tower stands there (a water tower gets its bonus). Save: run `bases: [[k, c, r, spent]]`, read before the towers. More bases slot in as `BASES` entries with their own rule.
- **Sprinkler wets flyers** (`landFlyers`): a spray slot not used on a ground bug wets a flyer; a Wet non-boss flyer walks `LAND_T` 1 s (`landT`: `flies()` is false), once a bug every `LAND_GAP` 4 s. Bosses are never picked.
- **Bot:** no change by default. `SN=1` builds a Sniper at plan step 24 (ups 6 and 12 later); `SN_DROP` gives up a kit tower (default none: a 7th slot, the Sniper on its own). The bot puts water towers on water squares when they cover the road best.

Bot sim, 200 runs, smart, all 30 stages, empty + full: the same as v1.123.0 but Pond Edge full 70.5 -> 71. No health retune. With a Sniper (SN=1, a 7th slot), Garage and Roof: empty 0-2.5, full 12-80.5 (the bot spends 370 gold on it at step 24, so most stages go down). Kit swaps move the bot more than the Sniper: Ink out (no Sniper) takes Tool Wall empty 0 -> 46.

## Slingshot, star Crumbs, Sell spot, Restart stage (v1.123.0)

Design: `offline-apps-design/bug-path-2/stars-air/README.md` (the user's picks: +5 a star, back pay, option B in the Garden, bonus outside a run multiplier). Shots and sim tables: `offline-apps-design/bug-path-2/build-step1/`.

- **Star Crumbs** (`STAR_CR` 5, `starCr`, `newStars`, `payStars` in save.js): a won run's new stars over the stage's old best (read before `noteBest`) pay `round(5 x n x world mult)` once. Not part of `crumbsOf`. **Old saves:** `starBackPay` pays every star already earned once (rounded per world) and sets `save.starBack = 1`; `readSave` keeps the flag; the Home toast says "Star bonus: +N crumbs for your S stars". Win panel: 3 big stars, new ones pop and get a NEW tag, a Crumbs box (Win / +n new stars / Crumbs); 3 crumbs fly from each new star to the total, which counts up (critical damping); reduced motion: the end state. Home: `+N` under a stage's stars, `+N crumbs left` under the world's, and the replay line names the total.
- **Slingshot** (`sling`, World 2, kind `sling`, hits flyers): 70, range 2.5, every 1.2 s; flyers first: hit 3 to the flyer and every flyer within 0.5; a ground bug takes 1 (`gnd`). Not a point tower: shells do not block it. Strong Band 55: hit 4, range 2.8. A Pebble Burst 90: hit 4 to every flyer within 1.0, every 1.1 s. B Net Shot 90: hit 4 every 1.6 s, the flyer is netted 1.5 s (`netT`; bosses half): `flies()` is false, so it walks and ground towers hit it. Tree: Long Band +0.3 / Cheap Sling -10; Wide Burst +0.2 (A) / Long Net +0.5 s (B); Sky Hunter +1 on flyers / Flat Stone full hit on ground. The Garden now has 7 towers, so its stages open the loadout (the Sprinkler stays required).
- **Tower card:** Sell is always the bottom row's right half (dashed, no fill, 46 px), whatever sits on the left (Upgrade, nothing at the fork pick, Fully upgraded); the Library `i` is in the title on every card. **Restart stage** (pause menu): asks "Restart this stage?", then the same stage from wave 1 with the same loadout; the run left pays no Crumbs and changes no best or Stats; Esc keeps the run. A CSS fix: `.pn-row .btn[hidden]` so the pause-only buttons no longer show on the win and lose panels.
- **Bot:** Garden kit Sprinkler + Slingshot, Pin, Ink, Lamp, Stamp (Glue out); one Slingshot to Pebble Burst after the first 14 builds; tree sides `aaa`. That kit made the full-tree Garden easier (Pond Edge 70.5 -> 94.5), so the Garden health was tuned back (`GH` x1.1 / x1.08 / x1.07 / x0.9 / x1.18). Worlds 1, 3-6 do not move.

Bot sim, 200 runs, smart, win % before (v1.122.0) -> after: Garden empty 0.5 / 9.5 / 10.5 / 0 / 0 -> 0 / 0 / 0 / 3.5 / 0; full 98 / 88 / 70.5 / 97.5 / 97.5 -> 96.5 / 87.5 / 70.5 / 96.5 / 95.5. Every other stage the same.

## Fire timing and the Pin sides (v1.107.0)

- **Timing fix** (`step`, `CD_EPS`, `rearm`): the game steps 0.05 s, and a gap such as 0.3 s ended a hair above 0 after 6 steps (float), so the tower fired on step 7. Every gap that is not a clean multiple came out one step long (0.3 -> 0.35, 0.4 -> 0.45, 0.5 -> 0.55, 0.6 -> 0.65, 2.5 -> 2.55, 4 -> 4.05). Now a cooldown within `CD_EPS` (1e-9) of 0 is done, and a tower that came due this step keeps the part of the step it overran (a Warm Glow gap such as 0.32 s fires every 0.32 s on average). A tower that sat idle starts its gap fresh from the shot. A logic test counts each tower's shots in 60 s, every level and side, against 60 / rate.
- **Pin sides** (the user's numbers): Big Needle hit 10 every 2.0 s, x1.5 on flyers (5 a second on ground, 7.5 on flyers). Triple Shot 3 needles, hit 1 each, every 0.5 s (2 a second on one bug, 6 on 3); hit 2 before v1.138.1 (the user's ruling).
- The fix made several towers faster, so stage health was tuned again (`MAPS[m].hp` and the world factor lists only; no tower numbers changed). Sim numbers are in the release notes.

## World 6 The Roof (v1.106.0)

Design: `offline-apps-design/bug-path-2/worlds-5-6/README.md` section 3; tiers and target modes from `elites-routes/README.md` sections 1 and 3 with the user's rulings (tier gold x1.5 / x2, Crumbs +0.2 / +0.4, tiers on Roof stages 3-5 only).

- **Rain** (`MAPS[m].rain`: rects) and the **gutter** (`MAPS[m].gutter`: row 12, no tower there): a bug on a rain square or a road square by the gutter is Wet `STATUS.wet` 3 s (flyers too). Sparks and Storm Rod bolts x2 on Wet; fire x0.5.
- **Storm Rod** (120, `bolt`, hits flyers; Wet x2, never the Lamp's big half): hit 6 on one bug every 2.5 s, range 2.4, the same hit jumps to up to 3 Wet bugs within 1.5. Tall Rod (90) hit 8 range 2.9. A Thunder Rod (140) hit 14 every 3 s, stun 0.3 (bosses half). B Chain Rod (130) hit 8, jumps to 4 bugs wet or not.
- **Rain Barrel** (70, `soak`, no damage): every 2 s every bug within 0.9 of the first one is Wet 4 s (flyers too). Big Barrel (55) 1.2, 5 s. A Downpour (90) every 1.4 s, 1.4. B Cold Water (90) Wet bugs in it 35% slower 2 s (bosses half). Required: Storm Rod + Rain Barrel.
- **Bugs:** Strider (6, 0.95): never Wet, x1.5 on wet squares. Crane Fly (14, 0.6, flies, big): while Wet it walks (`flies(b)`: every fly check reads it). Hornet Queen (boss, flies, 340): every 8 s 2 Wasps where she is (8 at most); splits into 3 Wasps.
- **Tiers** (`MAPS[m].tiers = { from: 6, per20: [e, l] }`: Slate Cross 4 + 2, Weather Vane 4 + 3, Storm Roof 4 + 4): `tierUp` spreads them through each wave's non-boss queue (seeded jitter); Elite x2 health, x1.5 gold, +0.2 Crumbs a kill; Leader x3, x2 gold, +0.4; bosses never, split children never. **Aura:** bugs within 1.5 of a live Leader (not under ground; Rinse: not while Wet) walk 10% faster, no stacking, not bosses. `tierPlan(map, wave)` gives the chip counts.
- **Target modes** (`AIMED`: Pin, Tack, Stamp, Lamp, Torch, Storm Rod; `setAim`): First (least road left on route maps, `d` elsewhere), Strongest (health now), Leader (Leaders, then Elites); ties keep First; Moth Light still puts flyers first. **Save:** run tower slot 9 `'s'` / `'l'` (First left out); slots 7 / 8 padded `-1` / `null` when it is written; the reader takes a `null` slot 8 as 'today' (no tower dropped) and a missing slot 9 as First.
- **Look:** slate tiles, a gutter channel, rain washes with streaks (12 moving streaks a zone, none under reduced motion); road edge `#232c33` (6.7:1 on the slate); Elite gold ring + star (soft pulse), Leader thick red ring + crown + a dashed aura ring; Storm Rod, Rain Barrel, Strider, Crane Fly (wings folded when landed), Hornet Queen; bolt, splash, call effects. Fork rings now carry a live arrow to the branch the next bug from that gate takes there (all route maps). Chips (v1.116.0: the list): Elite / Leader counts. Sheet: 'Shoot first' row. Library: Elite and Leader card, 'Can come as an Elite or a Leader' on bug cards.
- **Stage health:** 2.25 x `RH` [0.975, 0.36, 0.714, 0.447, 0.437] (Skylight's two apart roads split the bot's early towers, so it sits low).
- **Bot:** Roof kit Storm Rod, Rain Barrel + Pin Ink Lamp Stamp; extra Rods, Barrels and Pins; Rods scored by road cover x (1 + wet squares in range), Barrels near Rods; tree sides rod `abb`, barrel `abb`; the bot keeps First.

Bot sim, 200 runs, smart: the Roof empty 0 / 0.5 / 0 / 0 / 0.5; full 67.5 / 63.5 / 73.5 / 66 / 71 (stages 26-30). Worlds 1-5 the same as v1.105.0.

## World 5 The Garage (v1.105.0)

Design: `offline-apps-design/bug-path-2/worlds-5-6/README.md` section 2, routes from `elites-routes/README.md` section 4.

- **Route graphs:** `MAPS[m].roads = { nodes, edges: [from, to, bends] }`. `roadsOf` (data/worlds.js) turns every gate-to-store walk into a polyline (`paths`) and its names (`routes: { gate, exit }`); `posAt`, leaks, pushes and drawing are unchanged. **Turn rule** (`turns` in `startWave`): bug n takes gate n mod G, and each gate sends its bugs to its stores in turn, counted again each wave. **First** = least road left (`len - d`) on route maps only (W1-W4 keep `d`, so their bands do not move; the Kitchen lanes differ in length, a later item could switch them too).
- **Oil** (`MAPS[m].oil`, road squares only): a ground bug on one is Oiled for `STATUS.oil` 3 s (Thick Oil +2). Fire x2 on Oiled (Hot Oil x2.5), x0.5 on Wet (Rain Guard: no halving).
- **Torch** (100, `flame`, tag fire, ground only): hit 2 to the first bug and every ground bug within 0.5, every 0.7 s, range 1.5. Hot Torch (80): hit 3, range 1.7. A Blowtorch (120): hit 6, every 0.6 s, one bug (Slow Burn: burns 1 a second 2 s). B Drip Torch (110): hit 3, splash 0.7, oils each bug it hits.
- **Fan** (70, `blow`, flyers only): pushes up to 3 flyers 0.5 back every 2 s, range 1.8, bosses half, the shared `PUSH_MAX` cap. Wide Fan (55): range 2.3, 4 flyers. A Big Fan (90): push 0.9, every 1.6 s. B Bellows (90): no push; Torches within 1.5 hit x1.5 (Hot Bellows x1.75) with +0.3 range (`runStats`, one Bellows counts).
- **Bugs:** Pill Bug (7, 0.75, big): curls once at half health for 3 s, a shell (`curlT`: Pins clink) and x1.6 speed. Horsefly (5, 1.2, flies): when hit it dashes 1 on, once every 3 s. Rhino Beetle (boss, shell, 220; the design's 300 lost every full-tree run at the last wave): every 8 s a 1.5 s charge at x2.5 that no slow holds; splits into 2 Pill Bugs. The `big` tag adds the Pill Bug.
- **Stages 21-25** (2 x `XH` [0.99, 0.572, 0.704, 0.369, 0.397]): Oil Stain (1 road), Tool Wall (A long 27 / B short 18 -> X), Car Bay (fork: X 19, Y 16), Paint Shelf (A 29 / B 15 -> X, the Rhino last; the design's B was 11 tiles and the full tree could not hold it; waves x0.75), Big Garage (A forks to X / Y, B joins the Y arm; 20 waves x0.92). Required: Torch + Fan. Crumbs x2.
- **Look:** concrete, slab seams, faint oil stains, a pegboard band; the road edge `#34322d` (9.2:1 on the concrete); oil blots with a sheen; blue gate tags A / B, green store tags X / Y when there are 2, a white ring where a gate's road forks (shortcut: a still ring, no live arrow yet). Chips: one per gate ('A 6', 'B 6') in place of the count. Effects: flame cone, Fan wind, dash streak, curl ring, charge dust (stills under reduced motion).
- **Bot:** Garage kit Torch Fan + Pin Ink Lamp Stamp; extra builds Torch, Fan, more Pins (flyer waves and the Moth Mother are its wall); Torch squares scored by road cover x (1 + 2 x oil squares in range); tree sides Torch `abb`, Fan `aab`.

Bot sim, 200 runs, smart, the Garage: empty 0 / 0 / 0 / 0 / 3; full 76.5 / 79.5 / 75.5 / 80 / 62 (stages 21-25). Worlds 1-4 the same as v1.104.0.

## Combos and the hit table (v1.104.0)

Design: `offline-apps-design/bug-path-2/worlds-5-6/README.md` section 1. Data: `data/effects.js` (`STATUS`, `COMBO`, `COMBOS`, `BIG_X`, `HITS`, `TRAITS`).

- **Statuses** on a bug, counted down in `step`: `inkT` (an Ink Pot blot, 2 s), `wetT` (a Sprinkler spray or a Flood soak, 2 s; `wetBug` also clears `oilT`), `oilT` (no source until World 5), `glueT` (a Glue blob: Stuck; other slows do not count).
- **Combos** in `hit()`: spark on Wet x2; fire on Wet x0.5, on Oiled x2 (no fire tower until World 5); crush on an inked shell x1.5. In a pepper cloud a Stuck bug takes +1 a second. Big bugs: spark x`LAMP_BIG` (0.5), crush x`BIG_X.crush` (1.5). Tree boxes multiply with them (Brittle Shells + Ink + Stamp = x2.25 on a Beetle).
- **Marks:** a hit with a factor pushes fx `{k: 'mult', v}` (`x2`, `x1.5`, `x\u00bd`, `+1`): once a bug every 0.5 s, 8 on the board at most. Drawn dark orange `#8a3a00` (up) or grey `#3a3a3a` (down) with a white edge; reduced motion: no rise. Status dots under a bug (Wet blue drop, Ink navy blot, Oil black drop; 2 at most).
- **Hit table** `HITS[tower][trait]` (1 normal, 0 cannot, else the factor, plus notes): the Library tower card shows the cells that are not a plain hit, and the next-wave tip names your 2 best towers and 1 worst for the first 2 traits of the wave (shells, flyers, hidden, big). Tests check the table against the engine's rules.
- **Library:** a Combos tab (3/5 now; Oil + fire and Wet + fire are '?' tiles until The Garage), a card a combo with a 2 s loop, the rule and its towers; tower and bug cards link their combos.
- **Stage health** (ours, for the stronger Stamp): Desk 1.0525 / 1.33 / 0.735 / 0.975 / 0.94 (was 1.03 / 1.16 / 0.7 / 0.92 / 0.86); Garden `GH` [1, 1.058, 1.16, 1.18, 0.889]; Pantry `KH[3]` 0.7 (0.66); Attic `AH` [0.6, 0.587, 0.636, 0.56, 0.478]. Switchback sits on a step: 1.0516 gives 86.5%, 1.0525 gives 71%.

Bot sim, 200 runs a stage, smart bot, win % (no bot change):

| Tree | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Empty | 71 | 75.5 | 77.5 | 75 | 74 | 0.5 | 7.5 | 6.5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0.5 | 0 | 0 | 1 | 0 |
| Full | 100 | 100 | 100 | 100 | 100 | 96.5 | 89.5 | 92.5 | 92.5 | 94.5 | 100 | 100 | 100 | 100 | 98.5 | 66 | 75.5 | 70.5 | 73 | 71.5 |

Before tuning (combos on, old stage health): empty 91 94.5 93 94.5 93 | 0.5 15 29 16 0; full Garden 96.5 100 99 100 97.5, Attic 66 79 84.5 76.5 80.5. Stamp x1.5 on big moved the most (without it: Desk 76-86); Wet + spark and Glue + Pepper moved less than 1 point.

## The Lamp is support (v1.102.3)

- **Big bugs** (`BUGS[k].big`: Beetle, Snail, Grub, every boss) take `LAMP_BIG` x0.5 from Lamp sparks, Mirror bounces of them too. Lamps still hit flyers, see hidden bugs, and let every tower hit hidden bugs in their light.
- **Lamp fork A Moth Light** (100): flyers in its light 50% slower, sparks hit flyers first, hit 1 (no damage bump). **Fork B Warm Glow** (100, was Bright Arc): every other tower whose square is in its light fires `glow` 25% faster (`glowAt`: the best glow counts, never added up; a webbed Lamp gives none). The user's 15% was tuned to 25%: at 15% Warm Glow hardly moved a band. Old saves: a Bright Arc Lamp (side b, or a level 3 Lamp with no side) is a Warm Glow.
- **Tree:** row 2 b Moth Zap -> **Strong Lure** (`lampLure`: Moth Light slows 60%, A); row 3 b Cheap Arc -> **Warmer Glow** (`lampGlow`: Warm Glow x1.2, 25% -> 30%, B). Saves keep `'lamp:1': 'b'` etc., so a bought row is the new box.
- **Pins never hurt shells:** Shell Pin -> **Wide Triple** (`pinTriR`: Triple Shot range +0.2, B). Shells: Stamp, Ink, Steel Point, Big Boot (and Shell Tack for Tacks).
- **Look:** a warm ring on each tower in a Warm Glow (still under reduced motion). Sheet: 'in a Warm Glow: 25% faster', 'half on big bugs'. Library: Lamp bad vs big bugs; no Lamp in 'Beat it with' for big bugs. Chips: shells and bosses say Lamps do half.
- **Unlock text:** a locked world says '10 Desk stars to open · 6/10' (the world before it, stars so far), in world select and the Library's '?' tiles.
- **Bot:** places a Lamp near its towers (cover x (1 + 0.25 x towers within 2.8), `LAMP_NEAR`); in the Garden and Kitchen takes its first Lamp to Warm Glow at once (`FOCUS_W`); Lamp tree sides `bab` (Long Arc, Bright Eye, Warmer Glow).
- **Stage health** (ours, to bring every stage back to its band): Desk 1.03 / 1.16 (was 1.2) / 0.7 (0.76) / 0.92 (1) / 0.86 (0.9); Garden `GH` [1, 0.92, 1, 0.944, 0.872] (was [1, 0.97, 1, 1, 0.94]); Big Kitchen `KH[4]` 0.667 (0.7); Chimney `AH[3]` 0.554 (0.6).

Bot sim, 200 runs a stage, smart bot, win %:

| Tree | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Empty | 73.5 | 76 | 72.5 | 75.5 | 74.5 | 0 | 3 | 4.5 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Full | 100 | 100 | 100 | 100 | 100 | 88 | 90.5 | 97.5 | 89 | 88.5 | 99.5 | 100 | 84 | 100 | 88 | 63.5 | 76 | 76 | 75.5 | 62.5 |

## Library and coloured worlds (v1.102.0)

Design: `offline-apps-design/bug-path-2/forks/README.md` sections 4 and 5 (the world select part), mockups `lib-list`, `lib-pin`, `lib-bug`, `worlds`.

- `bugpath-lib.js` (now `ui/library.js`): the Library, a page over the game (`#lib`, a dialog; the game behind is `inert`). Ways in: **Library** at the top of world select, in the pause menu (`#libp`), and on the tower sheet (`#libt`: the run pauses, the card for that tower opens, Back goes straight back to the game). Esc or Back: a card goes back to the list, the list closes.
- Tabs **Towers N/10** and **Bugs N/22**, grouped by world. A world not open yet (`worldOpen`) shows its towers and bugs as striped `?` tiles ("The Attic · open it to see"); no new save field. A bug's world is the first world whose waves have it, or a bug that drops it.
- Tower card: world, small / big / road, a looping 2 s mini animation, Cost / Hit / Range / Every (kind-aware: Slow, Push, A second, Catch, Reset), Good vs / Bad vs (from the rules: flyers, shells, hidden, bosses, healers; names only from open worlds), the level 2 line, and the 2 fork cards from `BugPath.FORKS` (v1.101.0; without FORKS the level 3 line shows instead). Bug card: Health / Speed / Bite / Gold, what it does (the next-wave tip text), and "Beat it with" tower chips (fork sides included when FORKS has them), which open that tower.
- Every number and name is read from `TOWERS`, `FORKS`, `BUGS`, so a tune never leaves old text.
- Mini animations: the game's own drawing through `window.BugPathArt` (a small hook in `bugpath-ui.js`, now `ui/main.js`: `icon`, and `scene`, which swaps the canvas, tile size, state and clock for one call), so bugs walk, wobble in glue, fly, hide, dig and hop as on the board, and the shot, splash, glue, spark, thump, spray, web and pop effects are the game's. One animation at a time (the open card's canvas); none in the list. Reduced motion: one still frame ("still · reduced motion").
- World select: **Tower tree · N crumbs** (dark) and **Library** side by side above the world cards; each card tinted with its world colour and a 16 px strip (Desk planks, Garden grass, Kitchen tiles, Attic planks). Name / text / muted on each tint 7.0-15.8 : 1 (e2e checks >= 4.5 at 390 and 320).

## World 4 The Attic (v1.100.0)

Design: `offline-apps-design/bug-path-2/README.md` section 2, the Attic look in `maps/`.

- Opens with 10 stars from the Kitchen. Stages 16-20: Trunk Room, Rafters (a short cut), Old Rug, Chimney, Spider Loft (boss map, a short cut, the Spider Mother last). 9 x 13, quarters on Rafters, Chimney and Spider Loft. Stages 1-4 12 waves, Spider Loft 20. Health x1.75 times `AH` [0.6, 0.57, 0.6, 0.6, 0.46] (at x1.75 alone even the full tree won 0%: the dark, webs and Wasps add a lot); Crumbs x1.75.
- **The dark** (`MAPS[m].dark`, `runStats`): a tower outside every Lamp's range (`litAt`; with Lit Glass also 1.0 round a Mirror) has 30% less range (`DARK_CUT`) and no sight of hidden bugs. Lamps are always lit. The lights are worked out once a step (`s.lampsNow`). Look: planks + cobwebs, one dark layer at 36% with holes cut round each Lamp and a warm pool on top, cached and painted again only when a Lamp changes; the road is drawn over the dark (edge `#2e2216`: 3.3:1 against the darkest planks, e2e at 390 and 320; the mock's `#4a3824` gave 2.7).
- **Mirror** (60, small: fits a quarter or a whole square): no shot; a Lamp spark whose chain ends within `reach` 1.5 jumps to it and on as a fresh chain at full power from the Mirror (first jump within `range` 2.0); 2 Mirrors a spark at most (`MIRROR_MAX`). Wide Mirror (reach 2, range 2.5), Twin Mirror (+2 jumps).
- **Snap Trap** (80): built ON a road square (one a square; not on a split square, so never on a short cut: a lane runs through quarters and a trap there would catch only small bugs and block nothing): the first ground bug on it takes 30, then 4 s to reset. Steel Snap (50), Quick Spring (2.5 s). Tap a road square: the sheet offers the Snap Trap.
- **Spider** (6, 0.8): every 6 s webs the nearest tower within 2.5: it stops for `WEB_T` 3 s (the first web at 3 s). **Wasp** (4, 1.6, flies, bites 2). **Spider Mother** (boss, 260): webs 2 towers within 3; drops 3 Spiders. Look: threads on a webbed tower with a ring that empties as the 3 s run out, the web thread flying in, Wasp wings, the snap thump + 'SNAP', a gold flash on a Mirror bounce, towers in the dark shaded.
- Tree rows: Mirror (Wide Glass / Cheap Glass, Long Bounce / Lit Glass, Bright Bounce / Long Bounce Arc), Snap Trap (Hard Snap / Cheap Trap, Quick Reset / Bear Trap, Stuck Foot / Clean Spring).
- Chips: web (with the real 6 s / 3 s numbers) and the dark.

Bot sim, 200 runs a stage, smart bot (in the Attic it adds 2 Lamps early and takes the Kitchen's 6; it builds no Mirror or Snap Trap) win %:

| Tree | Trunk Room | Rafters | Old Rug | Chimney | Spider Loft |
|---|---|---|---|---|---|
| Empty | 2 | 0 | 0 | 0 | 0.5 |
| Half | 9.5 | 5 | 11 | 4 | 18 |
| Full | 77 | 69.5 | 74 | 68.5 | 71.5 |

Worlds 1-3 empty tree unchanged: 74 / 74.5 / 72.5 / 77 / 75.5, 1 / 1.5 / 2.5 / 6 / 0, 4 / 0 / 0 / 0 / 0.

## World 3 The Kitchen (v1.99.0)

Design: `offline-apps-design/bug-path-2/README.md` sections 2 and 5, the Kitchen look in `maps/` and `bp2-kitchen-v2`.

- Opens with 10 stars from the Garden. Stages 11-15: Counter, Sink, Stove, Pantry, Big Kitchen (boss map, 2 short cuts). 9 x 13. Stages 1-4 12 waves (Pantry ends with the Roach King), Big Kitchen 20 (the Roach King last). Health x1.5 times `KH` [0.76, 0.62, 0.85, 0.66, 0.7] (the short cuts, Weevils and Silverfish make these stages harder than the health alone: at x1.5 even the full tree won 0-19%); Crumbs x1.5.
- **Split squares** (`MAPS[m].split`, `s.split`): 2 x 2 quarters (q 0 top left, 1 top right, 2 bottom left, 3 bottom right). No whole tower on one. A free quarter takes one small tower (`TOWERS[k].small`: Pin, Tack); range from the quarter's centre (`towerPos`).
- **Short cut** (`MAPS[m].lanes[i]`, board units on quarter centres; `buildLane`): its quarters (`s.laneQ`) are path, no building. Small bugs (`BUGS[k].small`: Ant, Mite, Moth, Silverfish) spawn on the lane; big bugs on the road. Lanes run on road or split squares only (logic test). Desk and Garden maps have no lanes, so nothing changed there.
- **Tack** (30, small): 1 every 0.4 s, range 1.2, shells block it; Sharp Tack (hit 2), Tack Strip (0.3 s, range 1.4). **Pepper Shaker** (100): a cloud 0.8 wide on the first ground bug for 3 s, 1 a second, no healing inside (healers in it heal nothing, bugs in it are not healed); Hot Pepper (2 a second), Big Shake (cloud 1.2, every 2.5 s). Tree rows for both (3 each).
- **Silverfish** (small, 1.7 speed, half the glue). **Weevil**: under for 2 s every 6 s (nothing can hit it), comes up where it is (`digFor`, `digJump: 0`). **Roach King** (boss, 220): splits into 4 Silverfish.
- **Placement**: tap a split square: the sheet shows its 4 quarters (52 px; short cut quarters greyed 'path, no build'); tap a free quarter, then a small tower. Keyboard: arrows move by square, Q steps the quarters, Enter picks. The full rule played fine in the e2e at 320 (quarter buttons 52 px), so fall-back 1 (path-only quarters) was not needed.
- **Save**: a tower entry gets a 7th slot, its quarter 0-3; no 7th slot = a whole square, so old saves read as before.
- **Loadout**: the Kitchen makes 8 towers, so you pick 6 before each stage (`KIT`).
- Look: Kitchen floor tiles, crumbs, grout lines as the grid, split squares glazed green with a thin cross, the short cut as a light half lane with dashed edges and chevrons, a blue-grey rug road. Tack and Pepper Shaker icons, Silverfish wiggle, Weevil mound and clods, pepper clouds (brown puffs, red flecks), the Roach King's split burst. Chips: the short cut, diggers, Silverfish half glue.

Bot sim, 200 runs a stage, smart bot (in the Kitchen it takes Pin, Ink, Glue, Lamp, Stamp, Pepper Shaker on whole squares) win %:

| Tree | Counter | Sink | Stove | Pantry | Big Kitchen |
|---|---|---|---|---|---|
| Empty | 4 | 0 | 0 | 0 | 0 |
| Half | 30.5 | 41 | 2.5 | 9 | 7.5 |
| Full | 86 | 89 | 93.5 | 93 | 95 |

World 1 and 2 unchanged: empty 74 / 74.5 / 72.5 / 77 / 75.5 and 1 / 1.5 / 2.5 / 6 / 0.

## World 2 The Garden (v1.98.0)

Design: `offline-apps-design/bug-path-2/README.md` section 2 and `maps/` (the Garden look).

- Opens with 10 stars from the Desk. Stages 6-10: Lawn, Flower Bed, Pond Edge, Hose Line (2 gates), Mole Hill (the boss map). 9 x 13 (`MAPS[m].cols/rows`, `s.cols/s.rows`); the board fits the screen with 33 px squares at least (40 on 7 x 11). Stages 1-4 have 12 waves (bosses at 5, 10, 12; Hose Line ends with the Mole Cricket), Mole Hill 20 (the Mole Cricket last). Health x1.25 times `GH` [1, 0.97, 1, 1, 0.94]; Crumbs x1.25.
- **Puddles** (`MAPS[m].water`, `s.water`): no building on water (`canBuild`); a ground bug on a water square walks `WATER_SLOW` 30% slower and is Wet (`STATUS.pudWet` 2 s, still Wet ~2 squares after it leaves; v1.115.4), so Wet + spark and the other Wet combos work there. Flyers are not wetted.
- **Sprinkler** (70, World 2, `kind: 'push'`): no damage; every 2 s pushes up to 3 ground bugs 0.5 back along the path (bosses half). A bug is pushed `PUSH_MAX` 3 times at most, all Sprinklers together (without it, a slow Snail could be held forever and the wave never ended). Upgrades Wide Spray (55: range 2.1, 4 bugs), Jet (90: push 0.8, every 1.6 s). Tree branch: Wide Hose / Cheap Hose, Hard Jet / Fan Spray, Soak / Quick Spray.
- **Hopper** (4 health, 0.9 speed): every 5 s jumps `HOP_D` 2 on; a jump ends any glue. **Leafcutter** (5, 0.85): its first 2 hits do nothing (acid still burns). **Mole Cricket** (boss, 170, 0.4): every 6 s digs under for `DIG_T` 1.5 s (nothing can hit it), then pops up `DIG_D` 3 on, but never digs if it would come up in the last `DIG_END` 4 squares (v1.115.4: Hose Line's road is short); drops 2 Hoppers.
- Look: the Garden background (grass, pebbles, soil road, puddles) cached like the Desk; Hopper jump arc + landing dust, Sprinkler jets, Leafcutter leaf (torn after 1 hit, a leaf bit flies off a blocked hit), Mole Cricket soil mound and clods. Next-wave chips: Hopper, Leafcutter (and the boss's dig) with tips read from the rules.
- Loadout: the Garden gives you 6 towers, so the pick screen still stays hidden (it shows from 7). With 6 towers the build cards sit 3 x 2.

Bot sim, 200 runs a stage, smart bot (it also builds 2 Sprinklers in the Garden) win %:

| Tree | Lawn | Flower Bed | Pond Edge | Hose Line | Mole Hill |
|---|---|---|---|---|---|
| Empty | 1 | 1.5 | 2.5 | 6 | 0 |
| Half | 65.5 | 23 | 29 | 31.5 | 53 |
| Full | 98.5 | 94 | 97.5 | 96 | 94 |

World 1 unchanged: empty 74 / 74.5 / 72.5 / 77 / 75.5.

## Worlds, stars, Crumbs, the tower tree (v1.97.0)

Design: `offline-apps-design/bug-path-2/README.md` sections 2, 3, 6, 7.

- **Worlds** (`BP.WORLDS`): 1 The Desk (stages 1-5, playable), 2 The Garden, 3 The Kitchen, 4 The Attic (no stages yet: locked, 'Coming soon'). A world opens with 10 stars from the world before it (`worldOpen`). In a world, a stage opens when the one before it is won (`unlocked`).
- **World 1 stages**: 1-3 are the old maps (same ids, waves and best). 4 **Margin** (12 waves, bosses at 5, 10 and 12: Queen Ant, Stag Beetle, Moth Mother; health x1). 5 **Staple Run** (the boss map, 20 waves: map 1's waves with a 2nd boss at 10, 15 and 20; health x0.9). Stage length: the old maps keep 20 waves; stage 4 is 12; the boss stage is 20.
- **Stars** (`starsOf`): won 1, won with 10+ lives 2, with 20 or more 3. From the saved best, so old wins count at once.
- **Crumbs** (`crumbsOf`, `payCrumbs`): every run, win or lose: 1 a wave held + 10 for a win, x the world (1 for the Desk). Paid once, when a run ends or you leave it for another stage.
- **Tower tree** (`BP.TREE`, README section 3, Common + the 5 towers): rows of 2 boxes; buy a row (10 / 20 / 30 / 40 crumbs; rows open in order), pick a side, swap free between runs; respec 70% back. A run keeps the tree it began with (`s.tree` in the run save). Each box helps one tower; the values are about half the design's (the sim: the design's values took World 1 to 100% with one row each). The user accepted a full tree over 95% in World 1; the later worlds' bug health (and later Swarm marks) are the full tree's challenge.
- **Loadout** (`KIT` 6, `owned`, `kitOf`, `s.kit`): a stage takes 6 of the towers you own; the pick screen shows only when you own more than 6 (not yet: 5 towers).
- **Next-wave chips** (replaced by the next-wave list in v1.116.0): beside Start before each wave: bug count, flyers, hidden, shells, healers, fast (speed 1.5+), each boss; a tap shows a tip read from the rules (only Pins and Lamps hit flyers and Glue skips them; hidden bugs are hit only in a Lamp's range unless the tower sees; Pins do 0 to shells; healers mend within 1.2 squares; bosses feel half the glue).
- Not built: Swarm marks (later), worlds 2-4.

Bot sim, 200 runs a stage, smart bot win % (`node tools/bugpath-sim.js 200 1,2,3,4,5 smart <tree>`; half = rows 1-2 of every branch, full = every row, sides from `BOT_SIDES`):

| Tree | 1 Switchback | 2 Spiral | 3 Two Gates | 4 Margin | 5 Staple Run |
|---|---|---|---|---|---|
| Empty | 74 | 74.5 | 72.5 | 77 | 75.5 |
| Half | 99.5 | 100 | 100 | 98.5 | 100 |
| Full | 100 | 100 | 100 | 100 | 100 |

## Look (v1.96.0)

UI only (`bugpath-ui.js`); `bugpath.js`, the rules, the waves, the save and the bot sims are unchanged.

- **Desk background** (World 1, from `offline-apps-design/bug-path-2/maps`): wood, a paper sheet turned a little, pencil
  scribbles on free squares, an eraser and a pencil; the road is a pencil hatch on `#d6cfbd` with a 2 px `#4e4a40` edge
  (6.4:1 against the paper; the e2e checks >= 3:1), a 10% grid, IN and the store. `deskArt` paints it once per map, tile
  size and pixel ratio into an offscreen canvas; each frame draws that one image.
- **Effects** (smooth style, from `offline-apps-design/bug-path-2/anim` and the canvas-game-fx recipes): `harvest()`
  reads each engine `s.fx` event once (a WeakSet) and starts a UI effect with its own life; towers built or upgraded,
  bugs that come, die or leave the glue are found by comparing ids. Pin needle + star + damage, Ink lob + blot + stain,
  Glue blob, Lamp chain sparks, Stamp thump + 2 px shake, smooth boom on Heavy Ink and Quake, kill pop + a coin to Gold,
  shell cracks and a shell break, build pop + upgrade ring, boss banner + heavy steps, life lost red edge + the Lives box
  shakes, wave held confetti (`js/fx.js`). From the bug's state: walk cycle (legs from distance walked), glue wobble +
  strings + an ice shell (shards when it ends), Acid Glue burns, Moth shadow and bob, Shade fade (clear inside a Lamp's
  light, a dashed ring when seen) with the Lamp's light drawn while a Shade is out.
- **Reduced motion**: each effect is one still frame; no shake, no flying coins, no walk or wobble.
- **Budget**: 48 effects, 6 coins, 4 booms, 8 burning bugs drawn with flames; pixel ratio capped at 2; gradients are
  cached sprites (the Lamp's light is two flat discs: a big cached image gave 150 ms spikes). Headless Chromium,
  wave 19 with 11 bugs: about 0.2 ms a frame, 0.6-0.9 ms with the CPU slowed 4x.
- For later worlds: Hopper jump, Weevil dig, Spider web (their bugs are not in the game yet), poison bubbles.

## Forks and required towers (v1.101.0)

Design: `offline-apps-design/bug-path-2/forks/README.md` sections 1, 2, 3, 5.

- **Forks** (`FORKS`, a plain table the Library reads; `FORK_TODAY`): a tower's last upgrade (level 2 -> 3) is side A or B. `upgrade(s, t, side)` (no side: the today side), `upCost(t, s, side)`, `t.fork`. The pick is kept; selling is the undo. `TOWERS[k].ups[1]` is the today side.

| Tower | A | B |
|---|---|---|
| Pin | Big Needle 70: hit 10 (`NEEDLE_HIT`) every 2.0 s (`NEEDLE_RATE`; 1.5 before v1.107.0), x1.5 on flyers (`NEEDLE_AIR`), range 2.7, sees hidden, shells block it | Triple Shot 70: 3 needles at 3 bugs, hit 1 (2 before v1.138.1), 0.5 s (0.3 before v1.107.0), range 2.7, no sight since v1.126.0 |
| Ink Pot | Heavy Ink 130 (today) | Ink Pool 110: hit 4, the blot stays 3 s, ground bugs 40% slower |
| Glue | Acid Glue 90 (today) | Super Glue 90: each blob stops the bug 0.6 s (bosses half), sticks 2.5 s |
| Lamp | Moth Light 100: flyers in its light 50% slower (bosses 25%), sparks hit flyers first, hit 1.5 | Bright Arc 120 (today) |
| Stamp | Quake 150 (today) | Big Boot 150: hit 18, 2.2 s, +50% on bosses |
| Sprinkler | Jet 90 (today) | Flood 90: no push, soaks 6 ground bugs, 40% slower 2 s |
| Tack | Tack Strip 45 (today) | Steel Point 45: hit 2, 0.6 s, range 1.4, goes through shells |
| Pepper | Big Shake 120 (today) | Ghost Pepper 120: cloud 0.6, 4 a second |
| Mirror | Twin Mirror 80 (today) | Focus Glass 80: a bounced spark hits 1 bug for 3x |
| Snap Trap | Quick Spring 90 (today) | Bear Jaw 90: hit 90, holds 1 s, resets 4.5 s |

- **Tree**: boxes that help one side carry `fork: 'a' | 'b'` (an A / B tag on the box). Shell Pin: "Triple Shot needles hit shells for 1" (B only: Big Needle is the big-flyer side). Boss Glue: also the full 0.6 s Super Glue stop. Cheap Arc: Bright Arc 15 less.
- **Required towers** (`REQUIRED`, `required(wid, own)`, `kitOf(own, pick, wid)`): Garden Sprinkler, Kitchen Tack + Pepper Shaker, Attic Lamp + Mirror. They sit first in the loadout with a pin and cannot be taken off; the last pick fills the rest, extras drop off the end.
- **Sheet**: at level 2 the tower sheet shows the 2 fork cards (text read from the numbers), Sell, and "You keep your pick. Sell the tower to choose again."
- **Save**: run towers `[k, c, r, lvl, spent, fresh, q, side]`: slot 8 only on level 3 towers, then slot 7 is -1 for a whole square. Old level 3 towers take the today side (the old Sharp Eye Pin is a Big Needle); a bad side drops the tower.
- **Bot** (`tools/bugpath-sim.js`): `BOT_FORKS` (Pin: Triple Shot), `FORK=a|b|pin:a,...`, `FOCUS=<tower>` (that tower to level 3 at once), required towers first, Kitchen kit Tack Pepper + Pin Ink Lamp Stamp (extra Tacks), Attic kit Lamp Mirror + Pin Ink Stamp Glue (2 Mirrors, each within 2.5 of a Lamp).

Bot, 200 runs a stage, win % (stages 1-5 of each world):

| World | Empty tree | Full tree |
|---|---|---|
| The Desk | 85 74.5 73.5 80.5 80.5 | 100 x5 |
| The Garden | 1 1.5 2.5 6 0 | 98.5 94.5 98.5 96 93.5 |
| The Kitchen | 0 0 0 0 0 | 100 100 100 100 99 |
| The Attic | 0 0 6.5 0 0 | 78.5 87 90 81 78.5 |

## Save

`og.bugpath.v2` = `{ v: 2, best: { map: { won, wave, lives } }, crumbs, tree, kit, run }` (v1.97.0; `og.bugpath.v1`, `{ v: 1, best, run }`, is read once and written on as v2, and left as it was). The run (map, wave, lives, gold, towers with fresh marks) is saved between waves only: leaving in a wave starts it again from before it. `BugPath.readSave` mends any stored value. Speed: `og.bugpath.settings`. Stats `bugpath`: runs, maps held, most lives kept per map, waves held, bugs stopped.

**Pip Farm gifts** (v1.167.0, `js/mail.js`): on open the game takes `OGMail.take(localStorage, 'bugpath')` from the shared mailbox `og.mail.v1`, adds it to save.crumbs with its own save code and shows a toast "Pip Farm sent you N crumbs.". No mail: nothing changes. Design: `offline-apps-design/pip-farm-exchange/`.

## Tests

`tests/logic-bugpath.test.js`, `tests/e2e-bugpath.js`.

## Tag filter on Pick your towers (v1.176.0)

Design: `offline-apps-design/bug-path-2/tower-filter/` (the tag table and the picks). `tags.js` (no DOM, loaded after `bugpath.js`) adds `BP.TAGS` (id, word, icon, words to say, `has(k)`), `towerTags(k)` and `filterTags(list, picked)` (AND). Each tag comes from the data and the threat chips' rules (`KIT_AID`): Slow, Flyers, Bosses, Shells, Crowds, Hidden, Healers, Far, Wet, Gold. `tests/logic-bugpath-tags.test.js` pins the table. Loadout (`ui/screens.js` `tagRow`, `tagTap`, `tagIcs`): a chip row (aria-pressed) over the towers to take, only tags some tower there has; the Filter line counts ("2 of 19 towers · 4 picked hidden"); Clear; a 0 line with Clear; the live line reads the count. Must-take towers are not filtered; banned towers follow the filter and stay greyed. Each card shows its tag icons (12 px), a picked tag ringed, the words in an sr-only span. The filter is kept for the visit (`UI.kitTags`), not saved.
