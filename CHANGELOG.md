# Changelog

Versions are `v<MAJOR>.<MINOR>.<BUG_FIX>` (the `CACHE_VERSION` in `sw.js`, shown
in the menu footer):

- **MAJOR**: breaking. Old puzzle codes stop working, or saved games are lost. Example `v2.0.0`.
- **MINOR**: a new feature or a new look. Example `v1.2.0`.
- **BUG_FIX**: a small fix. Example `v1.1.1`.



## v1.362.0

- Pip Climb: Mage notch and heal picks (it_7f2fd122; hand-over: offline-apps-design/new-ideas/F-climb-mage-offers/).
  A drawn notch that fits no card you hold is swapped for one of its kind that fits (same stream, after the draws;
  `D.notchDraw`). Wide also fits a spell of 3+ mana: 1 less (`D.wideCost`, used by `D.spellCost` and `D.costText`).
  A 2nd +5 health in one pick is an unheld class card (stream 28; the Magician: a hand to hone). Mage notches that fit:
  62 -> 95% (L1), 64 -> 100% (L3); twin +5 health a run 2.53 -> 0. Sims in band (Magician full L5 max threats 23 -> 17.5).
  `tests/logic-dicemageoffer.test.js`, e2e-dice notch section; `tools/dice-offer-count.js`.

## v1.361.0

- Pip Star Crew: chapter frames (it_5c7cdd29; design, mocks, shots and hand-overs: offline-apps-design/new-ideas/atlas-ideas-mocks/B-frames-bursts/).
  Each of the 6 chapters has its own frame, palette and faint page tile (ch1 Ember Dome copper pipe, ch2 Wellspring
  pool ripple and palm leaves, ch3 Saltmarket salt crystals, ch4 Lab Camp tent canvas and lab-violet glow, ch5 Brindle
  Base cut-corner hull, ch6 Drift Dock ring hull and root sprouts), as SVG data URIs in CSS `border-image`
  (`games/rpg/scenario/star/css/frames.css`, made by `tools/rpg-star-frames.js`; `frames-base.css` maps them onto the
  engine's own classes). `games/pipstarcrew/frames.js` sets `#rp[data-frame]` on town, shop, talk, dungeon, route, Book
  and Skiff screens; fights, loot, scenes, Gear and Order stay plain. Panels rise in (a tap ends it); still with reduced
  motion or Effects off. Text 4.5:1 or more on every frame, also over the tile. No shared RPG engine file changed.
  `tests/logic-rpg-star-frames.test.js`, `tests/e2e-rpg-star-frames.js`; `tests/e2e-rpg-star-ch3.js` taps `.lt-stage`.

## v1.360.0

- Chinese Chess: Openings (it_f5997dd1; design, mocks, shots and hand-overs: offline-apps-design/new-ideas/xiangqi-openings/).
  A fourth mode in the New game box (the four now sit two by two) opens `games/xiangqi/openings.html`: tabs Red · first
  先手 (Central Cannon, Pawn, Elephant, Horse openings) and Black · second 後手 (Screen Horses, Sandwiched Horses,
  Same- and Opposite-direction Cannons, Cannon Below the Pawn). Each opening walks 3-6 steps that light its pieces, draw
  can-take / guards / can-go arrows (a horse's bends through its leg) and mark points; Try it plays your side's moves
  against the book line (Show me, a move off the line slides back; no help = seen, `og.xiangqi.openings`); Play from
  here opens the game with `?from=<id>&level=<l>`, a vs computer game with the line played. Every line and mark is
  checked with the game's rules (`xiangqi-openings.js` `check`, `tests/logic-xiangqi-openings.test.js`);
  `tests/e2e-xiangqi-openings.js`. The page does its own Back (js/app.js knows only index and puzzles as game pages).

## v1.359.0

- Sudoku: Skyscraper finder and XY-Wing finder (it_c9ec1435; hand-over: offline-apps-design/new-ideas/F-sudoku-sky-xy/).
  Earned in the Skyscraper and XY-Wing Learn lessons, like the UR finder: locked, the More button names the lesson and
  opens it; open, a toggle with a one-time note. Find UR, Find Sky and Find XY share one Find row under the keys,
  shown only in Simulate with notes on the board ("Add notes to use Find." without), and light one pattern from the
  player's own notes per tap; Submit or Reset clears the lights; never change the board, never mark the game helped,
  off in a Challenge. Find UR now works only in Simulate too. `sudoku-sky.js`, `sudoku-xy.js` (list mode of the `sudoku-steps.js` tricks),
  `sudoku-helpers-ui.js`.

## v1.358.0

- Star Crew route boards (it_b3c6189f; design, mocks and hand-over: offline-apps-design/new-ideas/star-route-boards/;
  play check it_a8528787 passed). Game-only (`games/rpg`: Pip Star Crew; the engine is shared, Ribbon and Knights24
  unchanged). Chapter 4 is two boards: Lab Road (a switchback up to Lab 0) and Under Lab (a descent to Lab 1), same
  place ids, a gate link `c4_p10`-`c4_p11` walkable both ways (`map.boards`, `place.board` + `at`; `row` still drives
  walking). Fog on every Star map (`rules.fog`): only visited places and their links show, the goal and town as
  silhouettes; a taken job's spot gets a ring once in view; the Lamp lights 2 links out, once a board (old `lit: true`
  saves keep seeing everything). The Skiff (`rules.travel`, `engine/travel.js`, `ui/travel.js`): a Skiff post in each
  town from ch2 takes you to past towns (town only, free ride, inns at this chapter's price, nothing heals on the ride);
  a taken job whose spot is on the old board gets a side trip. The Book lists Jobs first (`ui/journal.js`). Reveal fx
  (`ui/route-fx.js`): new places pop, fog holes grow, rings draw in, a new board slides in; off with Effects off and
  reduced motion. Fixes: a `{ won }` job counts only on its own map (ch2 and ch3 both have `q7`); a lost fight in a
  town re-enters the town. Old saves: `RPG.saveFix`. Tests: `tests/logic-rpg-star-boards.test.js`,
  `tests/e2e-rpg-star-boards.js`.

## v1.357.0

- RPG after-battle loot variety (it_5d0116de; design + hand-over: offline-apps-design/new-ideas/rpg-loot-variety/;
  play checks it_006b1f85 (round 1 fail, fixed) and it_a8ef8aef passed). Game-only (`games/rpg`: Pip Ember & Ribbon,
  Pip Star Crew). Shared code once: `engine/loot-look.js` (`RPG.lootTier`, `lootFightKind`, `lootMoments`, `lootLook`),
  `art/loot-art.js` (chests, leftovers, town stage), `ui/loot-fx.js` (one canvas), `css/loot.css`, `ui/loot.js`.
  The strip shows where you won: the fight's own stage (a town job: that town's look), a banner with the place name
  (sign, plaque, crown, tag, roll), a chest by fight kind (pouch, crate, chest, boss chest, parcel), the front heroes
  and leftovers from the drops. Only new gear, level ups and the boss chest move (one at a time, max 3); potions,
  junk, gold and key items are plain lines. Effects off / reduced motion: one still frame. Switches `rules.lootStage`
  and `rules.lootMoves`, on when missing (SCENARIO-KIT 3j). Data: `left:` on 38 drop items. Tests:
  `tests/logic-rpg-loot.test.js`, `tests/e2e-rpg-loot.js` (390x844 and 320x568: centre, whole, no word covered,
  contrast).

## v1.356.0

- RPG shops: Sell all (it_2f8afeea; hand-over: offline-apps-design/new-ideas/F-rpg-sellall/HANDOVER.md; play check
  it_66095559 passed). Game-only (`games/rpg`: Pip Ember & Ribbon, Pip Star Crew). Shared code once: `engine/gear.js`
  (`RPG.sellAll`, `RPG.junkTotal`, `RPG.sellJunk`, `RPG.sellAllOn`, `RPG.jobWants`) and the Sell tab in `ui/town.js`:
  "Sell all junk +N g" on top (every `junk: true` stack, hidden when none), "Sell all +N g" on each stack of 2+, then
  "Sold n items, +N g.". Key items and items a not-done job needs are never sold by Sell all. Scenario switch
  `rules.enableJunkSellAll`, on when missing; Knights24 sets false (no Sell tab). Data: `junk: true` on 27 Star Crew
  and 33 Ribbon sell-only items. SCENARIO-KIT 3i. Tests: `tests/logic-rpg-sellall.test.js`, `tests/e2e-rpg-sellall.js`.

## v1.355.0

- RPG fights honour the app's Effects switch (night review F, it_64efe1c3; hand-over:
  offline-apps-design/new-ideas/night-review-2027-01-02/F-rpg-fxoff/HANDOVER.md). Game-only (`games/rpg`: Pip Ember &
  Ribbon, Pip Star Crew, Pip Knights24). Cause: nothing in the RPG pages set `html.fx-off` from the saved Effects
  setting (`og.fx.v1` `{ on: false }`, js/fx.js), and Knights24's `calm()` only read reduced motion and its own Calm
  switch, so fight fx kept playing with Effects off. Now `games/rpg/ui/shell.js` (`RPGUI.fxSync`) and
  `games/rpg/k24/ui/core.js` (`K24UI.fxSync`) set `html.fx-off` on load, on a `storage` change (Configuration in
  another tab), on `pageshow` and (Ribbon / Star Crew) after an in-page Effects toggle; `K24UI.calm()` and the army
  `calm()` honour it; the reduced-motion CSS rules in `games/rpg/css/` and `games/rpg/k24/css/` get `html.fx-off`
  twins. Calm fights: one still frame a move, no shake, damage numbers still show. Test: `tests/e2e-rpg-fxoff.js`.

## v1.354.0

- Animal Chess: no TypeError when a new game starts while a winning move still slides (night review F, it_5aeb6b1c; hand-over:
  offline-apps-design/new-ideas/night-review-2027-01-02/F-animalchess-den/HANDOVER.md). `play()` in
  `games/animalchess/animalchess-ui.js` queued the win banner for after the slide (240/620 ms) and read `st.result` when it
  fired; New game (or Learn, or Undo) in that gap set `st.result` to null and `winLine(st.result.winner)` threw. The banner
  now keeps the win it was queued for and skips itself when `st.result` is no longer that win (the same guard `finish()`
  uses for the overlay). Test: `tests/e2e-animalchess.js` "den win, then a new game before the slide ends".

## v1.353.0

- Pip Farm: Tend (`#roll`) stays on the first screen on short phones (night review F2, it_e1fbc086; hand-over:
  offline-apps-design/new-ideas/night-review-2027-01-02/F2-farm-tend/HANDOVER.md). Under `max-height: 700px` / `600px`
  (`games/pipfarm/css/scene.css`): tighter gaps, 3:2 plots (44 px floor), lower sky, headland, edge strip and buildings;
  the event sign floats over the top of the sky (`pf-events-ui.js` sets its top from `#wrap`; hidden under Paused).
  On v1.352.0 Tend ended at 575 (plain) to 661 (fence + sign) at 320x568; now 491 to 507. 390x664: 632-718 -> 589-605.
  390x844 unchanged. Tests: `tests/e2e-pipfarm.js` (Tend, Pips, Bonus, Pause on screen and uncovered: plain, fence,
  sign, both x 5 looks x 4 times of day), `tests/e2e-smallscreen.js` KEYS gets `pipfarm`.

## v1.352.0

- Pip Ember & Ribbon: each hero move plays its own effect (it_46cc29e3; hand-over:
  offline-apps-design/new-ideas/ribbon-fx-ergo/PORT-HANDOVER.md, play check PORT-CHECK.md). Game-only:
  `games/pipribbon/fx/` (kit.js, moves-0..5.js, play.js), `games/pipribbon/index.html` tags, sw.js precache; tests
  `tests/e2e-rpg-ribbon-movefx.js`, `tests/logic-rpg-ribbon-movefx.test.js`.
  - 43 drawings: the owner-approved Ergo batches B1-B10 (40) copied unchanged, plus the Opus samples Ember Edge,
    Gust, Ice Chorus. State layers: weak hit, Bind, Burn, Soot, Shade Surge. The Undone sample is not used (the game
    has its own Undone moment).
  - Ribbon page only: fx/play.js wraps RPG.actLook, RPGUI.anim.play/skip and RPGUI.fx.play at load; no shared file
    changed. One drawing a cast; foe moves, items and other cheers keep the shared looks. Calm: one still, 0.5 s.

## v1.351.0

- RPG fight fits short phones (night review F1, it_3253adf2; hand-over:
  offline-apps-design/new-ideas/night-review-2027-01-02/F1-fight-fit/HANDOVER.md). Game-only (`games/rpg`, Pip Ember &
  Ribbon and Pip Star Crew). On a short phone (`@media (max-height: 700px)` / `600px` in `games/rpg/css/fight.css`):
  lower stage with capped boss art (Ribbon, with its Steps row, lower than Star Crew: `fg-steps-on`), tighter top bar,
  one-line party card lines with a fixed status line (a Down hero or a status never grows the cards), tighter strip,
  Steps and Surge on one row, a sticky Repeat / Clear / GO row, smaller side parts on 3-part bosses, a slimmer big-move
  badge. GO bottom at 320x568 / 390x664: Ribbon 694 -> 558 / 828 -> 632, Star Crew 736 -> 552 / 759 -> 607. The
  first-fight tip moves off the art onto the cards and strip (taps go through it); on a tall phone it stays in the stage,
  pixel-identical to before. `games/rpg/ui/fight.js`: `.fg-mid` wrapper, tip placement by `matchMedia`, empty `.tgs`.
  Tests: `tests/e2e-rpg-fit.js` (new helper: round 1 and a late round with 2 heroes Down, at 320x568 and 390x664) in
  `tests/e2e-rpg-ribbon.js` and `tests/e2e-rpg-star.js`; `tests/e2e-rpg-ribbon-plates.js` tip check by screen height.

## v1.350.0

- Looks sheet (skins plan steps 0-3, it_f08a7d3d; hand-over: offline-apps-design/new-ideas/skins-plan/L1-sheet/HANDOVER.md).
  All 18 looks games: a Looks button in the top bar (the empty end slot, or a 44 px icon before the bar's own control;
  Exit never moves) opens a sheet under the bar, over the board (`js/look-row.js`, `data-look-sheet`). X, Esc or a tap
  outside closes it; `oglooks` {open} pauses Sudoku, Klondike, Spider, Mine Sweep clocks and Bug Path, Pip Parade.
  Container class `.lk` is now `.lk-box`; Ready/Try gold are `--lk-gold`/`--lk-gold-t`. Pip Farm's v1.343.0 note toast
  is gone (the message waits in the sheet). Pip Delve drops its unused look includes.
- Looks as CSS variables (Chess, Gomoku, Mancala, Chinese Chess, Word, Sudoku): same pixels; `html[data-contrast="more"]`
  and forced colours show each look's default. New `LOOKS-RULES.md`, `tests/logic-looks-contrast.test.js`,
  `tests/e2e-looks-sheet.js`, `tests/e2e-looks-util.js`.

## v1.349.0

- Home festival dress (skins plan step 11, it_493da6d3; hand-over:
  offline-apps-design/new-ideas/skins-plan/L3-festival/HANDOVER.md). In each festival week (`FESTS` via `festAt`: Chinese
  New Year, Kite, Rain, Lantern, Snow) Home shows a string of festival pieces under the top bar (`#fsg`) and a faint sky
  canvas (`#fss`) behind the cards, plus the old top-bar drawing; art in the new `js/fest-dress-art.js`. Both sit behind
  the page (z-index -1, no taps, no room taken). The dress shows with Linked games off; the banner still needs it.
  Off switch: the banner's X and Configuration row `#fd-toggle` save `og.festdress.v1` (in backups); off stays off until
  turned back on. Clock set back: hidden. Reduced motion or Effects off: one still frame; the sky runs 14 s then rests.
  Tests: `tests/e2e-festdress.js` (new), `tests/e2e-link8.js` (Linked games off keeps the drawing).

## v1.348.0

- Configuration: "What's new after an update" switch (it_044e7e47; hand-over:
  offline-apps-design/new-ideas/whatsnew-off/HANDOVER.md). `index.html` #cfg-sheet row `#wn-toggle` (aria-pressed,
  On by default); `js/whatsnew-card.js` wires it and saves `og.whatsnew.card.v1` = 'off'. Off: the card never shows
  after an update and `og.whatsnew.seen` is set to the new version; turning it off also closes a showing card.
  whatsnew/, the menu's What's new link and per-game news stay. The menu's "N new" mark counts new games, not versions,
  so it is not touched. Backup: every og. key is backed up, so the new key rides along. Test: `tests/e2e-whatsnew.js`.

## v1.347.0

- Sudoku: Assist shading is not cheating (it_f1cddbea; hand-over: offline-apps-design/new-ideas/sudoku-assist/HANDOVER.md).
  `games/sudoku/` (sudoku-ui.js, sudoku.js, sudoku-trick-ui.js, sudoku-helpers-ui.js, index.html, README), shared
  `js/stats.js` (labels only), tests `tests/e2e-sudoku.js`, `tests/e2e-sudoku-learn.js`, `tests/logic.test.js`,
  `tests/logic-link2.test.js`.
  - The owner: "Sudoku, Assists mode should not count as cheating."
  - A win with Assist shading on is a plain win (plain best, plain result text). Next trick and Pip hints set the new
    `S.helped`: own best `<level>-assist` (old key, old bests kept), "with hints", Stats `extra.assist` as before.
    Stats labels: column "Helped", sum "Solved with hints". Challenge and Marked Deck rules unchanged.

## v1.346.0

- Pip Farm: each field look changes the farm's plants and scenery, not just the grass. Orchard: apple trees with
  blossom, fallen petals, a blossom hedge and a small stake by each crop. Paddy Field: stepped terraces, water between
  the plots with green bunds, water in the furrows, reeds. Seaside: the sea with a sail, palms, sand with shells, a
  shell and starfish beach. Mandarin Grove: mandarin trees, a red lantern string, gold coins, potted mandarin shrubs.
  Meadow keeps today's look and gets a wildflower strip. New `games/pipfarm/ui/scenery-art.js`, `ui/scenery.js`,
  `css/scenery.css` (precached); `ui/art.js` `sky()` takes the look. Crops, rules, prices and saves do not change; the
  shared looks files are not touched. Design and mocks: `offline-apps-design/new-ideas/pipfarm-field-plants/`.

## v1.345.0

- Pip Climb weapon fx (it_f8f63f13; design and mock: offline-apps-design/new-ideas/pipclimb-weapon-fx/, hand-over
  HANDOVER.md there). One short drawn effect a play on a canvas over the fight (`games/dice/ui/wfx.js` engine and the
  card-to-look map, `ui/wfx-draw.js` helpers, `ui/wfx-looks.js` Warrior/Ranger/Mage, `ui/wfx-looks2.js` Guardian,
  Druid, Magician, Bomb, heal, block, Burn, poison look, the foe's hit). Each ends in its own mark. Other attack cards
  use their family's look; a Druid Claw follows the beast; the Armsmaster's form plays its own look. Owl Transform
  850 ms (owner: 0.4 s longer than the mock). Hooks: `ui/play.js` place(), cast(), foeWords(); `ui/foe-dice.js`
  Time Bomb and Vesicle; `ui/hands.js` handPlay(). The number stamps land at the effect's hit. Speed (og.dice.speed.v1):
  Fast half, Off none; reduced motion = Off; a tap off the dice and cards, or Esc, skips. UI only: logic/, the sims and
  the bot unchanged. Test `tests/e2e-dice.js` weapon fx section.

## v1.344.0

- Pip Ember & Ribbon party order (RPG-RULES 8, it_7ca6a7fc; hand-over: offline-apps-design/new-ideas/rpg-party-order-all/RIBBON-HANDOVER.md).
  `rules.lineup` on for Ribbon (Star Crew's engine/party.js as is), the shared Party order screen on the Ribbon page, an
  Order icon button in the map, town and dungeon bars (`ui/shell.js` ui.tools; Star Crew's button is now the same icon
  as Knights24's). New `tests/e2e-rpg-ribbon-order.js`; `tests/logic-rpg-lineup.test.js` covers Ribbon.

## v1.343.0

- Pip Farm: the Looks (skin) row moves from the bottom of the page to the top, under the bar and above the
  scores and farm scene (games/pipfarm/index.html). games/pipfarm/pipfarm.css drops its top margin; the row's message
  line (a locked look, Try it once) is a toast over the farm sky (games/pipfarm/ui/looks-note.js): taps pass through,
  it hides after 3 s, on a tap outside the row or on Escape, and nothing below moves. Farm still fits on screen at
  320x568 and 390x844; tests/e2e-pipfarm.js checks it. Hand-over:
  offline-apps-design/new-ideas/pipfarm-looks-top/HANDOVER.md.

## v1.341.0

- Pip Ember & Ribbon polish: Knots, Undone and Steps read like a break-and-boost system (it_3112e532; play-test and
  hand-over: offline-apps-design/new-ideas/ribbon-polish/). Ribbon-only UI: `games/rpg/ui/fight-steps.js`,
  `games/rpg/css/fight-steps.css`, new `games/rpg/ui/fight-knots.js` (loaded only by `games/pipribbon/`), kind icons
  in `games/rpg/scenario/ribbon/art/places.js`, words in `scenario/ribbon/text.js`. Shared `games/rpg/ui/fight.js`
  and `ui/fight-fx.js` only call those hooks when present (Star Crew loads neither: no change there).
  - Under each foe: a rope badge with the Knot count (ticks down live), weak kinds as icons (? until found, flips in).
  - Undone: rope snap burst, short shake, the foe greys and slumps, UNDONE x2 tag, "Skips!" on its turn; a boss's big
    move badge says it is off while he is Undone.
  - Moves show their kinds (Hit: the weapon; techs: arm + element); while picking a target, foes known weak say Weak!.
  - Steps: pips on each hero card; the Boost picker (+1..+3) with a live preview for Hit and on each tech; Surge words.
  - First fight: a 4-line tip (Knots, ?, Undone, Steps), Got it closes it for good (saved flag).
  - 3-4 heroes: compact cards; short phones: lower stage. Title no longer says Try-out; help text updated.
  - Engine unchanged: Ribbon, Star Crew and Knights24 sims are byte-identical before/after.
  - Short phones (up to 640 tall): lower stages, boss art height caps so every Knot plate stays in; the first-fight tip
    sits on the stage and goes away on the first tap (new e2e-rpg-ribbon-plates: 15 boss groups, 3 sizes, 2/4 heroes).

## v1.340.0

- Pip Star Crew element resist (it_97f02d45; hand-over: offline-apps-design/new-ideas/starcrew-elem-resist/HANDOVER.md).
  The owner: "Maybe a few charms or armor can has elemental resistance on certain element?"
  - Foe moves can carry `el` (Star only: 36 themed moves, e.g. Cold Sting and Spray = Frost, Zap = Snap, Steam Jet =
    Spark, Grit Wind = Gust; plain hits stay plain; boss big moves stay plain). Engine: `RPG.gearResist` (engine/gear.js)
    scales a foe move's hit by the worn gear's `resist` table; the best cut counts (no stacking), times the worst raise.
    No `el` on a move: the same damage and events as before (Ribbon and Knights24 sims match byte for byte).
  - Six new pieces: Sand Scarf (ch2, Gust), Kelp Wrap + Eel Skin Charm (ch3, Frost / Snap), Heater Coat (ch5, Frost,
    Spark +25%) + Warm Stone (ch5, Frost), Insul Suit (ch6, Snap). Item text, shop notes, a Gear page Resist row, a
    battle tag ("Frost -50%") and a log line ("Frost cut by gear."). Scan adds "Attacks: Frost".
  - Fix round 1: Frost Breath (Frost Titan body), Brine Spit (Salt Wyrm head) and Ice Shield Bash (Frost Guard) are
    Frost now. Boss big moves stay plain, so four got plain names: Avalanche -> Titan Quake, Steam Burst -> Pipe Burst,
    Brine Wave -> Tide Wave, Twin Beam -> Twin Glare. Scan's card says it shows attack elements.
  - Tests: `tests/logic-rpg-star-resist.test.js`, `tests/e2e-rpg-star-resist.js`; sims: `STAR_RESIST=1` mode
    (`tools/rpg-star-resist.js`).

## v1.339.0

- Pip Star Crew combo effects (it_e1b01e88; hand-over: offline-apps-design/new-ideas/starcrew-combo-fx/HANDOVER.md).
  Game-only: new `games/rpg/ui/combo-fx.js` (player, Book setting), `games/rpg/scenario/star/combo-fx.js` (13 drawings),
  `games/rpg/css/combo-fx.css`; `games/rpg/ui/fight-fx.js` (guarded hook), `games/rpg/ui/cuts.js` (burst default),
  `games/pipstarcrew/index.html`; new tests `tests/logic-rpg-star-combofx.test.js`, `tests/e2e-rpg-star-combofx.js`.
  - The owner: the big combo cut-in "looks cool once". Now every combo plays its own 0.8-1.2 s effect on the battle
    stage each time it fires: Thunder Drop (a bolt on each foe), Ice Gale (a 70% opacity blue tornado with spinning ice
    shards), Freeze Lock (a 50% opacity ice cube in front of the foe), Heat Hammer (a fiery hammer swings in from the
    left), and Arc Rush, Sun Lance, Rust Breaker, Comet Cannon, Nap Time, Star Fall, Safe Haven, Green Shield, Dawn Break.
  - The cut-in now plays the first time only by default ("Combo scenes: Always" in the Book still plays it every time).
    New Book setting "Combo effects: On / Off". Tap the stage to skip; reduced motion or Effects off shows one still.
  - During a round, a tap anywhere on the fight screen (stage, a foe or hero card, menus) skips the animations and does
    nothing else (`games/rpg/ui/fight.js`, Ribbon too). Rust Breaker with no machine on the field shows "No machines
    here" and no combo mark, not "Combo ready".
  - Visual only: rules, saves and the bot sims are unchanged. Ribbon and Knights24 do not load the effects.

## v1.338.0

- Party order for Knights24 + Star Crew copy fix (it_f41f6e41; RPG-RULES 8; hand-over:
  offline-apps-design/new-ideas/rpg-party-order-all/HANDOVER.md). Ribbon comes later, in its own item.
  - Knights24: new `games/rpg/k24/engine/lineup.js` (RPG.k24SetLineup, k24LineupNote, k24LineupApply; st.lineup +
    st.lineupRow, set only by the player), new `games/rpg/k24/ui/order.js` + `css/order.css` (Party order screen:
    rows as the fight shows them, a card per knight with To back / To front and up / down, tap two to swap; row sizes
    front 3, back 2), an Order button beside Book (ui/book.js topBook, ui/board.js), ui/flow.js join and ui/muster.js
    Add keep the saved order, play.html, engine/ui files.js, css/k24.css import. Tests `tests/logic-k24-lineup.test.js`,
    `tests/e2e-k24-order.js`. Old saves and the bots: no change.
  - Star Crew: the Order screen said an in-fight swap lasts "for one round"; it lasts the whole fight. Words only
    (`games/rpg/ui/order.js`), checked in `tests/e2e-rpg-star-order.js`.

## v1.337.0

- Pip Star Crew party order (it_22d4e8bc; hand-over: offline-apps-design/new-ideas/starcrew-party-order/HANDOVER.md).
  Star Crew only: `games/rpg/engine/party.js` (rules.lineup: RPG.lineupOn, setLineup, lineupSwap, lineupMove,
  lineupApply after scene and chapter party changes), new `games/rpg/ui/order.js` + `games/rpg/css/order.css`, an
  Order button in `ui.tools` (ui/shell.js) wired in ui/route.js, ui/town.js, ui/dungeon.js, `rules.lineup: true` in
  scenario/star/skills.js, games/pipstarcrew/index.html. New tests `tests/logic-rpg-lineup.test.js`, `tests/e2e-rpg-star-order.js`.
  - The owner: "decide starting position of each party member (e.g: i always want Lumo in Ch3 to start first, next to Kip)".
  - The Party order screen: the fight line from behind, a card per hero with up / down arrows, tap two to swap.
    Saved at once (`st.lineup`, per hero, so away heroes keep their place); every fight starts in that order.
    Old saves keep today's order. Ribbon and Knights24 do not turn it on.

## v1.336.0

- Pip Rails pick from (it_4bbf9a57; hand-over: offline-apps-design/new-ideas/piprails-pick-from/HANDOVER.md).
  Game-only: `games/piprails/` (logic/rules.js, ui/play.js, ui/mapview.js, new ui/from.js, ui/main.js, css/map.css,
  index.html), new tests `tests/logic-piprails-from.test.js`, `tests/e2e-piprails-from.js`.
  - The owner: when 2 line ends (or, after a Simpang, any stops of the line) reach the same stop, the game picked the
    source for the player (the one nearer the tap; keys and screen readers always took the first).
  - Now a tap on such a stop asks: each source pulses with a number chip, a bar lists them with Cancel. Normal Click
    previews the stretch picked, then Confirm; Quick Click places it. One way to the stop: one tap, as before.
    Cancel, Esc or a tap off the map change nothing. Saves and the sim are unchanged (the pick is not saved).

## v1.335.0

- Pip Knights24 preview: walk maps (DESIGN 15.22, it_144cd863; hand-over:
  offline-apps-design/new-ideas/rpg3-knights/walk-build/HANDOVER.md). Game-only: `games/rpg/k24/`,
  `games/pipknights24/play.html`, their precache entries and k24 tests. Home stays Coming soon. Shared RPG engine not touched.
  - Ink tiles in 3/4 view. Tap a tile to walk there, or use the pad and A; the pad choice is saved.
  - Every town (9), dungeon (10, one 10 x 9 room per screen, drawn from the room graph), ruin (3) and the castle
    yard has its own layout, palette and props. Towns wear a night look from 20:00 to 04:00 (phone clock).
  - Foes stand on the floor: a must-fight the first time, then 30% per pass (each save rolls in its own order).
    Keys, levers and chests sit in the rooms; a lock still opens only from another room. The Book button is on every
    walk screen. Continue after a reload comes back into the walk map.
  - Route boards unchanged. Old saves load. Sims unchanged.

## v1.334.0

- Pip Star Crew + Pip Ember & Ribbon: the owner's RPG play-test rules (it_e64c4f0f; report:
  offline-apps-design/new-ideas/rpg-rules-fix/HANDOVER-SC.md; rules: offline-apps-design/new-ideas/RPG-RULES.md).
  Game-only: `games/rpg/` engine, ui, css and both scenarios (not `games/rpg/k24/`), the two game pages, their
  precache entries, tools and tests.
  - Engine `rules.js`: a full-heal spot (route camp, dungeon camp, refill pad) heals once, then after 3 won fights or
    a new chapter; inns cost 10 gold x chapter; a won route fight stop starts again on 30% of later passes (seeded,
    shown as a 30% tag); fight items show a short line and a ? card; Book button in dungeons, towns and place panels.
  - Dungeons: 'L' locks opened by a lever, switch or key chest in another room (rpg-check enforces it); every dungeon
    has new small rooms, a secret room and its own look. Towns: new layouts and palettes per chapter. Boards: a
    different shape per chapter (same-row side paths for plazas and loops).
  - Balance by the casual bots: Ribbon Hunter Thorne HP 2200 -> 2400 and lighter ch1-2 bonus chests.
  - Fix round 1 (CHECK-SC.md): Gear + Book sit in a bar under the title on every board, town, dungeon and place
    panel (on screen at 320 x 568; e2e-rpg-book checks 434 screens at both sizes). A lost fight costs 20% gold but at
    least the inn price, else the crew wakes at half HP; a lost Challenge duel gives no heal. Star Cave Mouth, Hull
    Breach and Bridge Three got their own shapes; Saltmarket is on every ch3 path.

## v1.333.0

- Pip Knights24 preview: the owner's RPG rules (RPG-RULES.md, it_83f4fe78; report:
  offline-apps-design/new-ideas/rpg-rules-fix/HANDOVER-K24.md). Game-only: `games/rpg/k24/`, `games/pipknights24/play.html`,
  their precache entries, `tools/rpg-k24-sim.js` and k24 tests. Home stays Coming soon. Shared RPG engine not touched.
  - Book button on every board, dungeon and town (Quest, Seats, Duel Book, Bag).
  - Items say what they do in battle and in the Book bag; an i button shows the full text.
  - Each town has its own layout and palette; each route board its own shape (no two alike).
  - Dungeons are room-graph maps: ch1-3 have 10-12 small rooms with keys, levers and secret rooms opened from
    another room; ch4-9 and the Void have 5 rooms with one such lock.
  - Camps rest once, then need 3 won fights or a new chapter. A won fight stop starts a fight on 30% of later passes
    and shows a fought mark.
  - Sims unchanged: bosses 71-82% first try, chapters 97-99% by day and night.

## v1.332.0

- Pip Tints: five huge pictures (it_e026d02a; hand-over: offline-apps-design/new-ideas/piptints-big2/HANDOVER.md).
  Game-only (`games/piptints/`) plus tests and release files. The eight older pictures are unchanged (tests pin them).
  - Snow Town (533 spots, `data/pictures-6.js`): a winter street, brick and board houses, pines, a snowman, lights.
  - Camp Night (536, `data/pictures-7.js`): tents by a lake under the stars, a campfire, a canoe, fireflies.
  - Market Day (543, `data/pictures-8.js`): fruit, greens and bread stalls under striped awnings, cobbles, a cat.
  - Space Trip (835, `data/pictures-9.js`): a ringed planet, the Earth, a rocket, a satellite, a moon base.
  - Rose Window (895, `data/pictures-10.js`): a round stained-glass window with an eight-point star.
  - Zoom stays 16x: on the new five a 2 x 2 cell block (48 px at 320 wide) fits inside every spot; a test checks it.
  - Tests: the logic test pins 13 pictures and hashes the old eight; `e2e-piptints` colours every spot of all eight
    big pictures by Hint and a real tap at 320 (Garden Day and Rose Window at 390 too).

## v1.329.0

- Pip Rails landmarks spread (it_999c7c6b; hand-over: offline-apps-design/new-ideas/piprails/HANDOVER-LANDMARKS.md).
  Game-only: `games/piprails/data/maps/` (my, my-b, vale, vale-b), `tools/piprails-mapcheck.js`, its test.
  - The owner: Malaysia Day's Tioman had 2 landmarks, Johor next to it none. The map check gets a 4th fail, spread
    (main districts, and corners, differ by 1 landmark at most; a rule's own landmarks, the gates, not counted).
  - It found Malaysia Night and Hollowmere Vale Day and Night too. 6 landmarks trade spots with a shape stop; no stop
    moves, so map versions, stop and link ids and saved games stay. All 12 maps pass.

## v1.328.0

- Pip Knights24 preview, joined (it_52d0291f; report: offline-apps-design/new-ideas/rpg3-knights/build/KI-HANDOVER.md).
  Game-only: `games/rpg/k24/` (engine, army, story, world, data, ui), `games/pipknights24/play.html` + `play-hooks.js`,
  their precache entries, `tools/rpg-k24-*.js` and tests. Home stays Coming soon (`status.js` not changed).
  - The 6 lines (engine, army, story, world, data, screens) joined: one id set, the seat rule and the board lookup
    split, story stops on the real boards, the story flow (duels, bosses, recruits, jobs, army battles, chapter starts,
    a dungeon room list, choices, endings).
  - Balance by the casual bot: bosses 71-82% first try, chapters 96-99% clear, army 72-81% with powers and 22-34%
    without, duels won by reading tells and lost by guessing.

## v1.327.0

- Pip Knights24 placeholder (it_dfa318a4; report: offline-apps-design/new-ideas/rpg3-knights/placeholder/REPORT.md).
  Every shared entry in its final form now, so chapter releases touch only `games/pipknights24/`,
  `games/rpg/scenario/knights24/`, the version and the changelogs (gate picker: GAME or ENTRIES, never FULL).
  - Menu entry (Adventure), search words, icon (the Round Oak, 24 seats), Stats, Linked games line.
  - New menu state: an entry with `status: true` reads `games/<id>/status.js` (`OGGameStatus[id]`: `soon`, `sub`,
    `open`). Home loads it before `js/menu/games.js`. A `soon` game shows a "Soon" tag, no New mark, no Continue, is
    not in Recently played and not in a new phone's first Home list.
  - Passport (owner ruling): `js/link-data.js` `STATUS` games count only once their status.js says playable. While
    soon, `js/link.js` leaves Knights24 out of `GAMES`, `BY_ID`, `BY_STATS` and `PAGE_OF`, so no stamp, page total,
    Pip Town lot or Book line; a full Adventure page stays full. Every page with the Passport loads
    `games/pipknights24/status.js` before `js/link-data.js` (a shell file in `sw-files.json`).
  - `games/pipknights24/`: a light-mode Coming soon page (walnut ink, parchment, the Round Oak), Back to Home,
    "Chapter 1 coming soon" from `status.js`. Loads the same Stats and Linked games tags as the RPG pages.
  - Tests: `tests/logic-pipknights24.test.js` (status, Soon state, Passport left out, a full Adventure page stays
    full, the later playable flip, the GAME lane for that flip); menu, board, town and Book lists; the sw-delta
    Save-Data check reads the manifest's shell.

## v1.326.0

- Pip Rails: every world map passes the map check (it_a6cfd849; report:
  offline-apps-design/next-station/malaysia-v4/REPORT.md, part 2). Game-only (`games/piprails/data/maps/`, the Solo
  quests of 2 worlds in `games/piprails/logic/quests.js`, README) plus tests.
  - The 10 world maps (Day and Night: Pebble Wilds, Sundered Shores, Banner Realms, Hollowmere Vale, Kite Coast) now
    have 12 hub exits (9-11 on 8 of them), all 4 shapes one stretch from every start (2-3 of 4 before) and no
    cluster, with 2-7 small moves each (both diagonals in a cell, two stops trading shapes, a stop to a gap, a start
    at most 2 points); stops, landmarks, flyovers, coasts and rule links stay. Each map's `ver` +1: older saves get
    the "map was updated" note.
  - Bands: Pebble Wilds, Sundered Shores, Hollowmere Vale and Vale B +5, Kite Coast +10 (the bot mean rose 5-12).
    Quests: Pebble Wilds Good start 155 / Champion 175, Kite Coast Good start 145 / High flyer 170.
  - `tests/logic-piprails-mapcheck.test.js` holds all 12 maps to the check and keeps Malaysia ver 3 as the failing
    example.

## v1.325.0

- Pip Ember & Ribbon chapter 7, The Last Stage, the last chapter (it_056deb8c; report: offline-apps-design/new-ideas/rpg2-prince-dancer/ch3-7/REPORT.md).
  Game-only (`games/pipribbon/index.html`, `games/rpg/scenario/ribbon/`) plus tests, tools and release files.
  - Chapter 6's end leads on to chapter 7: all four at Lv 21, Cinder Vale, the Twin Gate Knights in the low keep (a
    mid-boss dungeon, linked: one Undone, the other ties Knots; the last one standing shuts the gate), the high keep,
    Varek and then the Shade Storm (form 2: its scene plays mid-fight and the Queen joins). Then the ending scenes, The
    End and the credits. Keep playing goes back to the chapter 7 map: Grandmother Shoal and the Old Kiln stay open.
  - Tuned with `tools/rpg-ribbon-chapters-sim.js`: both Twin Knights ATK 36 (42), Cross Cut 40% (45%), Gate Shut 55%
    (70%); Varek HP 4400 (5200), ATK 39 (46); the Shade Storm HP 4200 (5000), ATK 43 (50), Storm Wing 50% (55%).
  - Tests: `e2e-rpg-ribbon` through the credits, the page test for 7 chapters, ch7 band test with the tuned sizes.

## v1.324.0

- Pip Rails: Malaysia map ver 4, the Paris board's balance (it_a6cfd849; report:
  offline-apps-design/next-station/malaysia-v4/REPORT.md). Game-only (`games/piprails/data/maps/my.js`, `my-b.js`,
  README) plus tests, tools and release files.
  - The owner's play-test: few ways into KL Sentral, starts without all 4 shapes, 3 Wau in a row on row 0. Day and
    Night now lay the Paris board's stop, landmark, flyover and start pattern (from the owner's photo, turned and
    flipped) on our own districts and coast, with diagonals both ways in every cell: 12 hub exits (11), 149 / 151
    links (128), every start 4 of 4 shapes one stretch away (3 of 4), no cluster. A ver 3 save gets the "map was
    updated" note.
  - New `tools/piprails-mapcheck.js` (+ `tests/logic-piprails-mapcheck.test.js`): a map's balance numbers and the 3
    fails, on all 12 maps. `tools/piprails-sim.js` counts dead ends (`deadPerGame`) and plays a draft (`TABLE=`).

## v1.323.0

- Pip Tints: three big pictures (it_00cba789; report: offline-apps-design/new-ideas/color-by-number/big-pictures/REPORT.md).
  Game-only (`games/piptints/`) plus tests and release files. The five first pictures are unchanged (a test pins them).
  - Balloon Day (240 spots, `data/pictures-3.js`): hot-air balloons over farm fields, a farm, sheep, a fence, flowers.
  - Harbour Town (300 spots, `data/pictures-4.js`): two rows of houses, a church, the quay, boats, buoys, ripples.
  - Garden Day (362 spots, `data/pictures-5.js`): two flower beds (sunflowers, tulips, daisies), a picket fence, a path,
    butterflies and a bee.
  - Zoom: a picture may set `zoom` (its most zoom); the big three zoom to 16x (the old five keep 10x), so even the
    smallest spot is a 44 px square or more and its number 18 px or more at 320 wide. Hint already finds the next spot.
  - Tests: the logic test pins 8 pictures and the old five's shapes (hash), and checks every big-picture spot at 320;
    `e2e-piptints` colours every spot of the big three by Hint and a real tap at 320 (Garden Day at 390 too).

## v1.322.0

- Pip Ember & Ribbon chapter 6, War Drums (it_056deb8c; report: offline-apps-design/new-ideas/rpg2-prince-dancer/ch3-7/REPORT.md).
  Game-only (`games/pipribbon/index.html`, `games/rpg/scenario/ribbon/`) plus tests, tools and release files.
  - Chapter 5's end leads on to chapter 6: all four together at Lv 16, Thornfield Camp, the War Tortoise at
    Thornfield (a mid-boss dungeon: winning goes back to the map), the Valley Front and General Hask (a calmed win).
    Chapter 6's end says "More chapters soon!".
  - Tuned with `tools/rpg-ribbon-chapters-sim.js` (both bosses were too easy): War Tortoise Shell HP 4300 (3000), ATK 48
    (36), Catapult HP 950 (600), ATK 38 (30), its shot 43% (40%); General Hask HP 4300 (4000), ATK 41 (40).
  - Tests: `e2e-rpg-ribbon` through chapter 6, the page test for 6 chapters, ch6 band test with the tuned sizes.

## v1.321.0

- Pip Ember & Ribbon chapter 5, Star of Bellmarch (it_056deb8c; report: offline-apps-design/new-ideas/rpg2-prince-dancer/ch3-7/REPORT.md).
  Game-only (`games/pipribbon/index.html`, `games/rpg/scenario/ribbon/`) plus tests, tools and release files.
  - Chapter 4's end leads on to chapter 5: Lila and Dob at Lv 11 (Soren and Bram away), Ostra's signing fee (+1500
    gold), Bellmarch, Backstage and the Runaway Stagehand (a mid-boss dungeon: winning goes back to the map), the Grand
    Stage and the Gilded Puppet. Chapter 5's end says "More chapters soon!".
  - Tuned with `tools/rpg-ribbon-chapters-sim.js`: every plain ch5 foe ATK about 3 lower (two heroes meet groups of
    three), the Glass Imp HP 160 (180); the Gilded Puppet HP 1500 (2000), ATK 24 (33), Ostra's Cue 38% (60%).
  - Tests: `e2e-rpg-ribbon` through chapter 5, the page test for 5 chapters, ch5 band test with the tuned sizes.

## v1.320.0

- Pip Ember & Ribbon chapter 4, The Shade Wood (it_056deb8c; report: offline-apps-design/new-ideas/rpg2-prince-dancer/ch3-7/REPORT.md).
  Game-only (`games/pipribbon/index.html`, `games/rpg/scenario/ribbon/`) plus tests, tools and release files.
  - Chapter 3's end leads on to chapter 4: Soren alone at Lv 11, Bram joins at the exile camp, the Lantern Stag in
    its own glade (a mid boss: winning goes back to the map), the Shrine Yard, The Shade at the old shrine (mirror,
    feed, calm cuts, a calmed win). Chapter 4's end says "More chapters soon!".
  - Tuned with `tools/rpg-ribbon-chapters-sim.js` (now walks mid-boss dungeons): Lantern Stag HP 2300 (1900), ATK 34
    (30); The Shade HP 1850 (2600), ATK 26 (34), Eclipse 41% (50%).
  - Tests: `e2e-rpg-ribbon` through chapter 4, the page test for 4 chapters, ch4 band test with the tuned sizes.

## v1.319.0

- Pip Ember & Ribbon chapter 3, The Coast Road (it_056deb8c; report: offline-apps-design/new-ideas/rpg2-prince-dancer/ch3-7/REPORT.md).
  Game-only (`games/pipribbon/index.html`, `games/rpg/scenario/ribbon/`) plus tests, tools and release files.
  - Chapter 2's end leads on to chapter 3: Soren and Lila at Lv 6, Dob joins on the road, Bellmarch, Big Moss (the
    mid boss on the route map: winning goes back to the map), Stage Alley and Hunter Thorne, then the split. Chapter
    3's end says "More chapters soon!".
  - Tuned with `tools/rpg-ribbon-chapters-sim.js` (was `-ch12-sim.js`; now every chapter, mid bosses too): Big Moss
    HP 900 (1100), ATK 18 (22), Tree Swing 31% (35%); Hunter Thorne HP 2200 (1400), ATK 37 (26), Pack Hunt 42% (40%);
    his hounds HP 400 (260), ATK 25 (18).
  - Tests: `e2e-rpg-ribbon` through chapter 3, the page test for 3 chapters, ch3 band test with the tuned sizes.

## v1.318.0

- New game: Pip Ember & Ribbon (`games/pipribbon/`, Home id `pipribbon`), the second story on the shared RPG engine,
  chapters 1-2 playable (it_3b56843d engine 4a + it_f22168c0 shell 4b; reports: offline-apps-design/new-ideas/
  rpg2-prince-dancer/engine-4a/REPORT.md and shell-4b/REPORT.md). Light mode only, the dusk look (`<html class="rpg2">`).
  - Engine (scenario switches, Star Crew unchanged: same sims, same art): Knots and Undone (`engine/knots.js`), Steps,
    Shade Surge, Shaded, Calm and Pass (`engine/steps.js`), cheer helpers (`engine/cheer.js`), town moves Read,
    Challenge, Charm, Show (`engine/moves.js`), the chapter start party, mid bosses that do not end a chapter, art
    hooks (`RPGArt.theme`, `RPGPortrait.theme`), the cut player's ink. UI: `ui/fight-steps.js`, `ui/moves.js`.
  - Chapters 3-7 data are in the repo; the page loads chapters 1-2, and chapter 2's end says "More chapters soon!".
  - Tuned with `tools/rpg-ribbon-ch12-sim.js`: the Lantern Eel HP 340, ATK 11, Lure Light 33%, Lure 80 HP.
  - Home: games, alias, icon, Stats, What's new; Linked games: one `js/link-data.js` GAMES line and the standard link
    scripts on the page (like every game). No Passport change.

## v1.317.0

- New game: Reversi (`games/reversi`, Two players; it_9c6a5db1; report:
  offline-apps-design/new-ideas/reversi/REPORT.md). 8 x 8, trap and flip discs, most discs wins.
  - Name: "Reversi" is the plain genre name; the boxed game's brand name is never used.
  - Rules: `reversi.js` (pure): flips in 8 directions, passes, the end and count, undo, replay, resign.
    Computer: `reversi-ai.js` (pure, no clock): Easy (beginner-like, makes mistakes), Medium (square values +
    mobility, 2 ahead), Hard (alpha-beta 5 ahead, perfect end at 10 empty squares).
  - Page: `reversi-ui.js` (legal-move dots, last-move dot, pass banner, Undo / Resign / New, Pause, Face-to-face,
    keys), `reversi-fx.js` (drop-in and edge-turn flip wave; off with Effects / reduced motion), `reversi.css`,
    `reversi-board.css`. Light and dark theme; iPad sideways layout.
  - App hooks: menu (Two players, icon, tags, Continue), aliases, Stats `reversi`, linked games (GAMES line),
    What's new v1.315.0, poster strip (icon), sw precache + sw-files.json.
  - Tuning: `tools/reversi-sim.js` (bot matches, a casual human-like bot).
  - Tests: `logic-reversi` (11), `e2e-reversi` (light + dark, 390 + 320, offline, 0 outside requests).

## v1.316.0

- On-screen controller pad for the games that move by 4 directions (it_47314e1a; report:
  offline-apps-design/new-ideas/controller/REPORT.md). Shared files: `js/pad.js`, `css/pad.css` (new), `sw.js`.
  - Two modes: **X-Pad** (one card cut into 4 triangles by its diagonals; a tap anywhere in a triangle moves that way,
    a small dead dot in the middle) and **2x2** (4 big squares, clockwise up, right / left, down). **Off** keeps only
    the small switch. One app-wide setting `og.pad.v1`; default X-Pad on touch screens (`pointer: coarse`), Off with a mouse.
  - Pointer events with the hit test in `Pad.hit` (pure, `tests/logic-pad.test.js`); keyboard: Tab to a zone, Enter.
    Hold-to-repeat where a game asks (Roll Brick, 260 ms). No haptics, keys and swipes untouched, reduced motion safe.
  - Wired: Snake, Roll Brick (its own 4 arrow buttons are gone; Undo and Reset sit under the pad), 2048, Pip Burrow
    (up Go, left / right turn, down Round; Mark and Travel stay; Off shows the old 6 buttons).
  - Tests: `tests/e2e-pad.js` (new, 4 games at 390 and 320), `tests/e2e-pad-util.js` (helper), e2e-rollbrick taps
    the pad, e2e-pipburrow starts with the pad Off.

## v1.315.0

- New game: Pip Suds (`games/pipsuds`, Quick play; it_931ffc89; report: offline-apps-design/new-ideas/bubble-shooter/REPORT.md).
  A bubble shooter in a tiled bath. "Bubble Shooter" is a trademark (Ilyon), so the game has its own name; "bubble
  shooter" is a search alias only.
  - Rules (`logic/grid.js`, `logic/shot.js`, `logic/game.js`, pure): hex grid 8 / 7 across, 12 rows to the line;
    shots bounce off the side walls and snap to the nearest free joined cell; 3+ of a colour pop, unjoined bubbles
    drop; k shots that pop nothing bring the sponge bar down a row (Endless: a new row pushes in); hand colours come
    from the board; swap any time. Score 10 a pop, 20 a drop, +50 for a drop of 5+, +200 a clear; stars by shots.
  - Levels (`data/levels.js`): 30 in 4 bands (Rinse, Lather, Scrub, Soak), tuned with a human-like bot
    (`tools/pipsuds-sim.js`: about 3 degrees of aim error, few bank shots, no look-ahead). Endless with a best.
  - Page: `ui/play.js` (one canvas loop, drag to aim / release to shoot, keys), `ui/levels.js` (level grid),
    `ui/art.js` (bubbles with a white mark each, wall, sponge, pump, duck), `ui/fx.js` (pops, drops, banner, shake;
    off with Effects and reduced motion), `css/pipsuds.css`, `css/levels.css`. Light mode only. Save `og.pipsuds.v1`.
  - App hooks: menu (Quick play, icon, tags, Continue), aliases, Stats `pipsuds`, Passport (link-data GAMES), What's
    new, README, sw.js precache, sw-files.json.
  - Tests: `logic-pipsuds` (new), `e2e-pipsuds` (new); logic.test quick list, e2e-dice boards, e2e-smallscreen, e2e-ipad.

## v1.314.0

- New game: Pip Tints (`games/piptints`, Pictures; it_386c572d). Colour by number with our own name, words and art.
  - Name: Pip Tints (no app or game of that name found; "Pip Paints" and "Pip Palette" are taken).
  - Rules: `logic/piptints.js` (pure): shape helpers (`PipTints.S`), the layout (each shape painted on a 1-unit grid by
    scanlines; a chamfer distance gives each region's widest spot for its number and its size; a region under
    `MIN_AREA` cells on top would be free), fill only with the matching number, hints (the smallest spot left of the
    chosen number), save as the fill order, done.
  - Pictures (`data/pictures-1.js`, `data/pictures-2.js`): Red Apple 19 spots, Sail Away 37, Nap Time 64, Dusk Light 85,
    Reef Day 120; drawn in code from polygons, no images, about 15 KB for all five.
  - Page: `ui/view.js` (one SVG, zoom and pan by viewBox so lines stay sharp; tap fills, drag from a grey spot paints,
    other drags pan, two fingers zoom, wheel zooms; numbers too small to read hide until you zoom; the colour pours out
    from your finger), `ui/picker.js` (cards with the picture so far), `ui/play.js` (palette pots with a progress ring,
    Hint, Start over, the done replay in fill order, confetti, Next picture). Light only.
  - Save `og.piptints.v1` after every fill; a picture in progress opens again; the menu's Continue shows it.
  - App hooks: menu (Pictures, icon, tags, Continue), aliases (color by number, paint by number, coloring book), Stats
    `piptints` (pictures done, best time per level, new pictures, hints), Passport stamp (link-data GAMES, pics page),
    What's new v1.314.0, poster strip (icon only), README, sw.js precache, sw-files.json.
  - Tests: `logic-piptints` (pictures, layout, fill, hint, save, done); `e2e-piptints` (390 + 320, pick, fill, drag
    paint, zoom, hint, reload, finish, 0 outside requests, no errors).

## v1.313.0

- New game: Pip Bricks (`games/pipbricks`, Quick play; it_43151de0; report:
  offline-apps-design/new-ideas/paddle-breaker/REPORT.md). A ball-and-paddle brick breaker, two modes.
  - Name: the working title "Paddle Breaker" is taken by other games (itch.io, the Offgrid site, "Alien Paddle
    Breaker"), so Pip Bricks; Brick Breaker, Paddle Breaker, Breakout, Arkanoid, DX-Ball are search aliases only.
  - Rules: `logic/engine.js` (pure): sub-stepped ball moves, circle-box hits, bat angle by hit spot (60° at the
    edge, never under 22° from flat), 1-3 hit, gift and steel blocks, 6 power-ups, 3 lives, stars, Rising rows
    and the red line, a no-hit nudge, JSON saves. `data/levels.js`: 30 levels.
  - Page: `ui/play.js` (drag or keys, tap or Space to launch, Pause / P, Continue), `ui/art.js` (toy blocks, Pip,
    a wooden bat on a pale sky), `ui/fx.js` (shards, rings, words, red edge, confetti; off with Effects / reduced
    motion), `css/pipbricks.css`. Light mode only.
  - App hooks: menu (Quick play, icon, tags, Continue), aliases, Stats `pipbricks`, linked games (GAMES line, Quick
    page stamp), What's new v1.313.0, poster strip (pipbricks shows its icon), sw precache + sw-files.json.
  - Tuning: `tools/pipbricks-bot.js` (human-like) + `tools/pipbricks-sim.js`.
  - Tests: `logic-pipbricks` (14), `e2e-pipbricks` (390 + 320, offline, 0 outside requests).

## v1.312.0

- Pip Star Crew chapter 6, The Drift, the last chapter (it_2f87b6ef; report: offline-apps-design/new-ideas/star-rpg/integrate-ch6/REPORT.md).
  Game-only (`games/rpg/`, `games/pipstarcrew/index.html`) plus tests, tools and release files.
  - Chapter 5's end leads on to chapter 6 (old saves too). Drift Dock (4 rooms, 2 jobs), the route map, the Ring
    Station (3 floors, 12 rooms, 3 bridge switches, the Quiet Deck speakers that teach Bex Iron Stance) and the Hush
    Core in three forms in a row. Rook-7 comes back as form 2 starts. Ending scenes one by one, then The End and credits.
  - Engine (`engine/forms.js` new): boss forms (`forms`, `between`, `join`, `en`), regrow unless all fall in one round,
    a calmed win; a shield held by several parts (the Eyes) that a combo with `effect: 'unshield'` drops; combo
    `power` and `all`; `plainMult`; Iron Stance (cover all); gear `guard` blocks a status; ordered switches with a
    scene, a switch flag; a scene that teaches (`gives.learn`); a hero back from away starts at `heroes.X.back`.
  - Ui: Form n/3 in the fight header, regrow tip, "goes quiet" words, floor label, the ending chain and a credits roll.
  - Cut-scenes: Hush Core reveal and Frost Titan reveal (anime), the Gardener ending (ink wash), Dawn Break burst.
  - Tock the caretaker bot in the Core Chamber gives the Hush Core tips.
  - Balance (ch6 only): Hush Core 21,600 HP -> 5,600 / 6,400 / 2,400 by form, EN +15 as forms 2 and 3 start.

## v1.311.0

- New game: Pip Naps (`games/pipnaps`, Number grids, daily; it_5c7cc37a). A one-star region puzzle (the Star
  Battle / LinkedIn Queens family, as in cat apps like Meowdoku; our own name, art, boards and words). One cat a row,
  column and patch, no two touching (corners too). Easy 5 x 5, Medium 7 x 7, Hard 9 x 9; codes E-/M-/H-, daily.
  - Name: built by cykhoo0108 as "Cat Naps" (PR #237); renamed Pip Naps (id `pipnaps`) before release because
    "Cat Nap" is already a live app title for this same puzzle. "cat naps" stays a search alias.
  - Rules: `logic/pipnaps.js` (pure): solver `count` (row by row, column / patch masks, stops at a limit), logical
    steps `deduce` (one cell left; k patches in k rows / columns and back, k <= 4; a cat here empties a unit),
    board draw (cats, patches grown from them, border moves that never add answers until one is left; kept only
    when unique and solved by `deduce` with no guessing), 3 hearts (a wrong cat = a locked red X), Hint (a wrong X
    first, then the next step with its reason), save `og.pipnaps.v1`.
  - Controls: tap for an X, tap again to clear; a tap on a cat clears it. Double-tap or press and hold (~450 ms)
    places a cat, without first flashing an X or counting as two taps. Keyboard X / C / Space / Enter keep working.
  - Page: `ui/play.js`, `ui/art.js` (our sleeping-cat drawing), `css/pipnaps.css` (9 patch tints, light and dark;
    thick ink walls between patches so colour is never the only cue). Dots on cells a cat already rules out.
  - App hooks: menu (Number grids, icon, tags, Continue), aliases (Meowdoku, Queens, Star Battle), Stats `pipnaps`,
    Passport stamp (link-data GAMES, grids page), What's new v1.311.0, poster strip (pipnaps shows its icon),
    README row, sw.js precache, sw-files.json. A shared `FX.clear()` stops a won board's confetti when a new one
    starts, and a first win on a level reads "Fastest yet!".
  - Tests: `logic-pipnaps` (one answer + no guessing, tap / clear, hearts, hints, save); `e2e-pipnaps` (390 + 320,
    tap / double-tap / long-press, keys, offline, 0 errors); logic.test grids list; e2e-dice boards, e2e-ipad,
    e2e-smallscreen lists.

## v1.310.0

- Pip Star Crew chapter 5, Cold Moon (it_bb32d235; report: offline-apps-design/new-ideas/star-rpg/integrate-ch5/REPORT.md).
  Game-only (`games/rpg/`, `games/pipstarcrew/index.html`) plus tests, tools and release files.
  - Chapter 4's end leads on to chapter 5 (old saves too). Rook-7 stays behind with his gear and level; Joss joins as a
    guest. Brindle Base (4 rooms, 3 jobs), the route map with the Drill Cart gate, the Ice Vents (Frost III ice wall,
    the Star Room) and the Frost Titan (sealed Ice Heart weak point, Avalanche, two phases). Joss flies home at the
    end; "More chapters are coming" moves to the end of ch5.
  - Engine: a hero away (`gives.away`; combos he is needed for show as locked); a weak point (`opens`: sealed until a
    listed part breaks, then x2); the Green Shield combo effect (`renew`); gear `combo` bonus (Sunstone); route links
    with a key item; walls that need a tech; chests that teach a tech; Survey (`scout`) shows hidden spots; field techs
    that also work in fights stay in the fight menu (Frost III, Survey).
  - Ui: Sealed / Weak x2 tags, Combo Book lock line, Survey spots, ice wall hint, "learned" note on a chest; boss hint
    people Old Quill (Brindle Base) and Kes (Ice Vents door).
  - Combo bursts for Star Fall and Green Shield (`A.cutCombos`). Sunleaf now raises a fallen hero (it did nothing).
  - Balance (ch5 only): Frost Titan Body 6,500 -> 7,400 HP, ATK 76 -> 78 (Lv 21 at the Titan on the main path).

## v1.309.0

- Pip Star Crew chapter 4, Buried Lab (it_b73207ed; report: offline-apps-design/new-ideas/star-rpg/integrate-ch4/REPORT.md).
  Game-only (`games/rpg/`, `games/pipstarcrew/index.html`) plus tests, tools and release files.
  - Chapter 3's end leads on to chapter 4 (old saves too). Rook-7 joins (5 heroes); Lab Camp (2 rooms, 3 jobs), Lab 0,
    the hold-out at the Pod Hall doors (it cannot be lost), Lab 1 and the Hush Warden (shield core, regrowing arms,
    Quiet Pulse + Hush). Kip finds his dad. "More chapters are coming" moves to the end of ch4.
  - Engine: machine targets; Hush (no techs); Scan, Shutdown, Shield Wall; Safe Haven, Nap Time, Rust Breaker and
    Comet Cannon combo effects; boss shield / regrow / survive and untouchable parts (`engine/parts.js`); a fight key
    item (the Caretaker Pass); Lamp on the route map; people who appear on a flag or give once; jobs that open on a flag.
  - Ui: Hushed Tech button, Shielded tag, hold-out countdown and scene, scanned HP, 5 heroes at 320, field techs no
    longer in the fight menu; boss hint people at the Lab 0 and Lab 1 doors (Fay, Bram) and a Warden tip from Gil.
  - Combo bursts (v1.308.0 cut-scenes) for Safe Haven, Rust Breaker, Comet Cannon and Nap Time (`A.cutCombos`).
  - Balance (ch4 only): ch4 foe EXP set to about 70% of the curve (Lv 18 at the Warden), Hush Warden Body 4,600 HP,
    ATK 58; Root Tips 700 EXP, Gate Guard 2,500 EXP.

## v1.308.0

- Pip Star Crew visuals (it_e2be7cee; report: offline-apps-design/new-ideas/star-rpg/visuals-build/REPORT.md).
  Game-only (`games/rpg/`, `games/pipstarcrew/index.html`) plus tests and release files. No engine change.
  - Cut-scenes: `ui/cut-player.js` (the rpg-cutscenes skill's player, 8.9 KB) and `ui/cuts.js` (navy overlay, skip by
    tap / Enter / Space / Escape, reduced motion = stills, seen flag `S.cuts`). A story scene's `cut:` plays first:
    Pump Golem, Dust Queen and Salt Wyrm reveals (anime), the goggles flashback (paper theatre), Old Orla's drawing
    (ink wash). Each combo has a manga burst (`combo_<id>`): on unlock and, by default, on every use; Book > Settings >
    Combo scenes: Always / First time only (a preference, `<save key>.prefs`).
  - Portraits: Kip, Oda, Bex, Lumo and Rook-7 in the Sharp style (`art/portrait.js` + `scenario/star/art/portraits.js`,
    `RPGStarArt.portrait`), on a bigger Gear card and as story actors; new face `mad`. Guests, people, walk and fight
    sprites unchanged.

## v1.307.0

- Pip Star Crew chapter 3, Salt Sea (it_532c3723; report: offline-apps-design/new-ideas/star-rpg/integrate-ch3/REPORT.md).
  Game-only (`games/rpg/`, `games/pipstarcrew/index.html`) plus tests and release files.
  - Chapter 2's end leads on to chapter 3 (old saves too). Lumo joins; Saltmarket (5 rooms, 3 jobs), the Wreck of the
    Gull and the Salt Wyrm (crust, tail counter, dive, Brine Wave). "More chapters are coming" moves to the end of ch3.
  - Engine: `engine/effects.js` (Chill, cures, debuffs, Ward II cut, Haste, Raise, Lull, Way Back) and
    `engine/parts.js` (one boss-parts system: shells, counters, ground, dive, phases, big move, spawn); every-foe /
    every-hero techs; area, pierce, status and debuff combos; scrolls; jobs that need items and play a scene;
    learnAdd techs from their chapter on. Combos are a scenario switch (`rules.combos`, Star on).
  - Ui: shop gear preview on each hero with Buy + equip; fight intro (tap skips); encounter flash; the win screen
    plays in with level-up gains; gear icons, no rarity tags; boss rows keep the core centred with helpers;
    Steam Puff log line and tip; boss hint people at the Pump Works and Wreck doors.

## v1.306.0

- Pip Star Crew polish 3 (it_5ab0f89b; report: offline-apps-design/new-ideas/star-rpg/polish3/REPORT.md). Game-only
  (`games/rpg/`, `games/pipstarcrew/` unchanged) plus tests and release files.
  - Gear page: each hero has Gear | Skills | Techs tabs (Skills: Hit, Guard and the skills; Techs: the EN techs);
    tap a move for its card as before. A picked bag item stays picked across tabs.
  - Walking heroes face the way they move: back going up, front going down, side views left and right
    (`art.walk[id](dir)`; kit `frontBody/frontHead/sideBody/sideHead/faceLeft`), for Kip, Oda, Bex and Mara.
  - Story bubbles sit over their speaker and the tail is placed right above them, centred on the bubble's edge; the
    untyped rest of a line sits in a hidden span so a bubble does not grow while it types. New
    `tests/e2e-rpg-star-bubbles.js` checks every line of every ch1 + ch2 scene at 390 and 320.
  - Route maps get ground bands and hand-placed props (`maps.X.scenery`; art `mapBg` / `mapDeco`): Dry Wells sand,
    dunes and Pump Works ruins; Wind Road dunes, the Wellspring oasis, the Kite cliffs and the cave stone.
  - Ember Dome and Wellspring are each 4 rooms joined by doors: Market Ring / Caravan Square (the way in and out),
    a shop and an inn you walk into, and the Pipe Yard / Ranch Road through the side gate. `RPG.townPeople`.
  - Dust Queen is grounded at 30% HP (boss `ground`: both Wings fall, Sand Spiral stops); Wild Swing hits a set 70%
    (tech `hit`, shown on its card).

## v1.305.0

- Pip Star Crew chapter 2, Wind Road (it_c9803c74; report: offline-apps-design/new-ideas/star-rpg/ch2/REPORT.md). Game-only
  (`games/rpg/`, `games/pipstarcrew/`).
  - Data in `scenario/star/ch2/`, `maps/ch2.js`, `dungeons/mothcave.js`, `scenes/ch2.js`, `towns/wellspring.js`,
    `bosses/dustqueen.js`, art in `art/ch2/` + `art/bosses/dustqueen.js`; ids in `ids.js` after `/* ch2 */`.
  - Bex joins (Charge, Wild Swing, Roar on every foe, Cover takes the hits); guest Captain Mara (fixed gear, no EXP,
    no combo) leaves at the end. Arc Rush (Snap + Charge). Kip learns Frost II at Lv 9.
  - Wellspring (walkable, 7 people, its own Job Board), 3 side jobs (Water, Sand Ranch job boss, The Kite), the
    Sand slide event, the Moth Cave (4 rooms, a secret pocket), the Dust Queen (Queen + 2 Wings, Sand Spiral countdown
    that either Wing stops, a Dust Moth a round).
  - Engine: `engine/party.js` (join, guest, leave, next chapter, end words per chapter), big move `needs` list,
    target `foes`, buff `cover`, fight background from the map / dungeon `bg`, a town's own Job Board, a number
    `base` is no longer read as a tech tier. Fight ui: a 3-part boss row, swap across a fast-foe pin, 4-hero strip.

## v1.304.0

- Pip Star Crew chapter 1 v2 (it_7e03750d; report: offline-apps-design/new-ideas/star-rpg/ch1-v2/REPORT.md). Game-only
  (`games/rpg/`, `games/pipstarcrew/`).
  - Walkable Ember Dome (`towns` table, `people`): Coach Bo (fights), Old Ivy (combos), Tess (gear + shop),
    Nurse Nan (EN + rest), the Job Board; job clients take and turn in jobs by talk (`engine/town.js`, `ui/talk.js`).
  - Route events instead of the trap: Loose sand (a fixed choice: dig, -10% HP, for Tam's Crate + 25 gold, or walk
    round) and Windmill shade (the Lost Goggles). Event scenes are layered like story scenes; job pins on the map.
  - Side jobs: Tam's Crate, The Wind-Farm Riddle (3 questions, answers in town talk; Wind Charm).
  - Fights: a battle log that stays (`RPG.logLine`, tap for all), HP bars drain to each event's HP with colour bands,
    EN use animates, attack / tech / skill / heal / shield / combo looks on one canvas (`ui/fight-anim.js`), hurt
    shake + flash (a crit shakes more, a miss does not), tap skips, reduced motion = still flash.
  - Gear page: tap Hit, Guard or any move for its card (`RPG.techInfo`).

## v1.303.0

- Pinch zoom (map-zoom, 4ca59d1c) and top Back one level up (back-audit, d75017a5), shipped together by the owner's call
  (report: offline-apps-design/reviews/ship-zoom-back-1231/REPORT.md). Shared files: `js/grid-zoom.js`, `css/grid-zoom.css`,
  `js/app.js` (OGBack.set: no double push after a same-tick clear).
  - Zoom: Pip Rails (rings >= 44 px), Pip Hatchery, Pip Atlas (a pinch places nothing), Gomoku, Hem In, Codewords;
    `tests/e2e-mapzoom.js`.
  - Back: one level up in 14 games (Bug Path, Pip Climb, Kingdoms, Pip Atlas, Pip Burrow, Pip Defenders, Pip Hatchery,
    Pip Parade, Pip Rails, Pip Rows, Pip Swirl, Porch, Sea Battle, Tile); `tests/e2e-back*.js`.

## v1.302.0

- Pip Climb balance 5 (it_9e497d05; report: offline-apps-design/reviews/pipclimb-tune5-2026-12-31/REPORT.md). Game-only.
  - Threat-run max health (`fx.hpThr`, as Calm Shot / Quiver of Four / Last Bolt) on three more capstones: Double Spike
    (`spiked-b3`) 1.5 a point (+34 at every threat), Held Wall (`bash-b3`) 1 (+23), Twin Vials (`acid-b3`) 0.34 (+7).
    `M.apply` now rounds `hpThr` x points down. No threats: no change. Bot, full L3 + all threats (500 codes):
    Spiked Shield 0.6 -> 13.2, Shove Shield 1 -> 14.4, Acid Bow 5.4 -> 15.8. Text: tree boxes, icon text, What's new;
    test in `logic-dicetree2`.

## v1.301.0

- New game, a try-out: Pip Star Crew, chapter 1 (it_008180bf; design offline-apps-design/new-ideas/star-rpg/; report
  star-rpg/build-ch1/REPORT.md). Shared files: menu entry + icon + tags, Stats, Passport, What's new, sw.js.
  - Code: `games/rpg/` (engine, ui, art kit, css; names nothing from a scenario) and `games/rpg/scenario/star/`
    (one data or art file per job, ids in `ids.js`, `tools/rpg-check.js`; how-to in `games/rpg/SCENARIO-KIT.md`).
    Page `games/pipstarcrew/`.
  - Chapter 1: route map (15 fixed places, white circles until visited, replay won fights), Kip + Oda, trader, camp,
    chests, trap, quiet spot, Job Board (Lost Goggles, Night Lights), Old Pump Works (3 rooms, walking foes with sight
    rings, switch gate, cracked wall, refill pad, camp), Pump Golem (Body + Valve Arm, Steam Burst countdown,
    Steam Puffs), Freeze Lock combo, 4 layered story scenes, gear, loot, save + Continue, end screen.
  - Bot (500 runs, main path, no farming): level 5 at the boss; see the report for clear and boss win %.

## v1.300.0

- Pip Climb balance 4 (it_89cdea3f; report: offline-apps-design/reviews/pipclimb-tune4-2026-12-31/REPORT.md). Game-only.
  - Long Bow tree, Quiver of Four (`longbow-b3`), and Crossbow tree, Last Bolt (`cross-b3`): also +1 max health for
    each threat point (`fx.hpThr`, as Calm Shot in v1.299.0; 23 at every threat). No threats: no change. Bot, full L3
    + all threats (200 codes): Long Bow 0 -> 7, Crossbow 0.5 -> 14. Text: tree boxes, icon text, What's new; test in
    `logic-dicetree2`.

## v1.299.0

- Pip Climb balance 3 (it_6c10035c; report: offline-apps-design/reviews/pipclimb-tune3-2026-12-31/REPORT.md). Game-only.
  - Short Bow tree, Calm Shot (`short-b3`): also +1 max health for each threat point (`fx.hpThr`, `M.apply`; 23 at
    every threat). No threats: no change. Bot, Short Bow full L3 + all threats 0.5 -> 14.5 (200 codes); full L3 and
    empty tree unchanged. Text: tree box, icon text, What's new; test in `logic-dicetree2`.

## v1.298.0

- Pip Climb balance 2 (it_56f9106d; report: offline-apps-design/reviews/pipclimb-tune2-2026-12-31/REPORT.md). Game-only.
  - Tower Shield: Bulwark blocks 2 more (was 1); Fortress keeps up to 14 block (was 6; `keepMax`); both path ++ take a 3
    and add nothing else (were Wall Back 1 for each 3, Root Thorns +2). Bot, full L3 + all threats 1.5 -> 7.5 (200 codes);
    full L3 85.8 -> 89.6 (500).
  - Oak Well- at level 3: each die gives 2 less mana, 0 at least (`D.OAK_DN`; the card says so). Empty tree L3 1.5 -> 0.
  - Short Bow unchanged (no lever kept full L3 in 70-90). Text: Tree, path cards, How to play, icon text; tests.

## v1.297.0

- Pip Climb balance (it_1906acf6; report: offline-apps-design/reviews/pipclimb-tune-2026-12-30/REPORT.md). Game-only.
  - Acid Bow tree box Dissolve: Corrode goes up to 8 (Etch Drip++: 10); was the 1st shot each turn gives Corrode +1 more.
    Bot, full tree L3, 500 codes: Acid Bow 96.6 -> 86.8; 16 of 16 weapons in 70-90 (was 15). L3 + all threats 28 -> 5.
  - Icon text (`tools/dice-words.txt`), `tests/logic-wtree.test.js`.

## v1.296.0

Art restyle (it_c9e33396, soft pass it_45ddb084; design, mocks and shots: offline-apps-design/new-ideas/art-restyle/
pip-town/). Shared files: ships in the night batch.

- Pip (`js/town-art.js`, Outlined Cartoon, soft pass): a warm-brown line `#5b3b2c` (body 1.9, feet and hats 1.5), round
  dark button eyes with a big and a small white shine, no brows, rosy cheeks, a small open smile with a tongue, white
  shine slivers on the body and every hat, an inked waving arm with finger splits. (A first pass with white eyes, heavy
  lids, thick brows and teeth read as scary; see PIP-SOFT-REPORT.md.) Same body, colours and look slots.
  The small Pips in the welcome card, Explore icons and the Link Book icon follow.
- Pip Town (`js/town-pop-art.js`, new, Bold Pop): the 8 building kinds and the lot, lamp, flowers and flag in one navy
  `#1f1c4d` line with navy blocks stepped down-right, bright roofs, hatching on the right band (cut to each shape, no SVG
  ids), aqua or lit lemon windows; a new sky. Street signs, lot boxes and the Climb Yard box in `css/town.css`,
  `css/town-climb.css`, `css/town-card.css` match; Climb Mastery art lines go navy.

Night batch 2026-12-30 (it_42fabc6e; report offline-apps-design/reviews/night-batch-2026-12-30/REPORT.md) also holds:

- Passport Collection "Ready to claim" (it_1297034b): every claimable item in a strip at the top with its own Claim, the
  tab count from the same list (`js/collect-ui.js`, `js/link-collect.js`, `css/collect.css`); two places with no tile
  get one. Tests: `tests/logic-collect-claim.test.js`, `tests/e2e-collect-claim.js`.
- "You got" card Open Passport fix (it_6d0c35be): `js/link-toast.js` card() reads the site root from its own script src
  before it builds the first card, so a late daily win no longer sends Open Passport to `games/<id>/passport/` (a 404).
  Test: `tests/e2e-passport404.js`.
- Home search hidden aliases: `js/menu/aliases.js` (new, search only, never shown) + the matcher in `js/menu/lists.js`
  (initials, one typo for 5+ letter words, joined/dashed words, & = and, 3+ letters). Ranks: name start 4, word start 3,
  an alias typed in full or by its initials 2.5 (so 'ToS' puts Pip Swirl above Futoshiki), inside a name 2, sub line
  and tags 1, own name with a typo 0.75, part of an alias 0.25. Test: `tests/logic-search.test.js`, `tests/e2e-menu.js`.
- CalcuDoku, Futoshiki, Skyscrapers Show mistakes (CAL-02/FUT-02/SKY-02, `js/latin-ui.js`): off by default on 6 x 6 and
  up (wrong numbers not marked or counted, nothing judged); a button in More, saved in `og.<id>.settings.v1`. Rule breaks
  always show. Test: `tests/e2e-latin.js`.
- Spot the Difference: `js/stats.js` and the game's STATS list a best time for each of the 7 looks; Home Continue shows
  'Park 12 Flat' for a theme in another look, not 'park-0012-fl' (`js/menu/games.js`).
- Pip Farm field looks Orchard, Paddy, Seaside, Mandarin (`css/looks9.css`) in Bold Pop: navy edge, flat bright fills,
  navy rings and dots, to match the live Pip Farm.
- `tests/e2e-facetoface.js`: since v1.285.0 a Five Moves card tap opens the big card; the hint toast is now checked on a
  board tap (it failed on v1.290.0).

## v1.295.0

- Bug Path start (it_08047fd1; gamer review 2026-12-30 BUG-1, BUG-2; report: offline-apps-design/new-ideas/bugpath-start/). Game-only.
  - Starter help (BUG-1): on a Desk or Garden stage (worlds 1-2, not a Challenge or Pantry Raid) the first towers are
    loaners: free to build, sold back for their upgrades only (a fresh one sold gives the loan back). 2 with an empty
    tree, 1 less for each 100 Crumbs in the tree. The ring shows Free; the start toast says it, with a first build.
    Logic: `loanOf`, `loanOk`, `opts.loan` (only the UI asks: tests, sims, Challenges get none); run save `ln`.
  - Pause while building (BUG-2): a wave waits while a build ring, tower card or Move square is open; a
    "Paused while you build" tag on the board. On by default; a switch in the pause menu (settings `hold`).
  - Sim: `CASUAL=2` (a first-time player), `LOAN=n|auto`. Empty tree, CASUAL=2, 200 runs, stages 1-5:
    72 / 68.5 / 45.5 / 98.5 / 72.5 -> 96 / 95 / 64 / 99 / 88; Garden 6-10: 3.5 / 0.5 / 0.5 / 0 / 1.5 -> 11.5 / 8.5 / 1.5 / 0.5 / 6.

## v1.294.0

- Solo play (it_20b06439; report: offline-apps-design/new-ideas/solo-play/REPORT.md). Game-only.
  - Map Rivals (KING-1): new-game box Players: 2 players / vs Computer: Easy / Normal. `kingdoms-ai.js` (pure, no fog
    cheating). No pass cover vs computer; its visible steps play 420 ms apart, input locked. Casual bot wins: Easy 70.0 %,
    Normal 42.0 % (400 games each, Small map).
  - Cup Cover (ST-1) and Five Moves (FM-2): More > 2 players / vs Computer: Easy / Normal. `stacktac-ai.js`,
    `fivemoves-ai.js` (negamax with per-level mistakes). Casual bot wins: Cup Cover 3x3 69.5 / 40.0 %, 4x4 70 / 33 %;
    Five Moves 70-71.5 / 41-41.5 %.
  - Pip Defenders (DEF-1): Quick Duel, stage I only with per-hero HP and scheme (`QUICK` in data/cards.js); bot wins
    57.5-73 % in 5.2-6.8 rounds. Mode labels Quick ~5 / Standard ~15 / Expert ~15 min. Standard and Expert unchanged.
  - Saves: `cpu` in settings and game saves (none = 2 players, as before). Vs-computer stats go to `cpuEasy`,
    `cpuEasyWin`, `cpuNormal`, `cpuNormalWin` (not shown until js/stats.js registers them).
  - tests/e2e-facetoface.js: the Five Moves hint check taps a pawn (a card tap opens the close-up since FM-1; it was red on main).

## v1.292.0

- Spot the Difference: the puzzle picker moved to the top (it_543e5134; report: offline-apps-design/new-ideas/spotdiff-picker-top/).
  Game-only. v1.291.0 is kept for the night batch.
  - The name box in the top bar is now the Puzzles button (look, theme and picture, with a down arrow). It opens a
    Puzzles sheet that drops over the pictures, so the board never moves: look chips, the current puzzle's 8
    pictures, the 16 themed puzzle cards and the code row.
  - The start panel has Pick a puzzle, which opens the same sheet. The old Pictures box under the board is gone.
  - Opening the sheet in play pauses. Esc, the X or a tap outside closes it; focus goes back to the button.

## v1.290.0

- Pip Picnic small trays (it_0597dbf1; report: offline-apps-design/new-ideas/picnic/v3-tray-trim/). Game-only.
  - No numbers on tray tiles (open or closed), no "N of 3 used" or "N tiles left". The tile in a slot still counts down.
  - Tray size rule: 5x5; only walled levels (rocks + holes >= 30%) are bigger, 6 wide and 8-10 rows. 19 levels 5x5,
    5 walled (9, 11, 18, 21, 24). All 24 re-authored (`tools/pippicnic-plan.js`), casual-bot bands kept.
  - Tray cells 47-60 px (52 on short screens): tiles 44 px or more at 320 wide.
  - Save gets `tray: 2`; an older v3 save keeps clears and stars, the level in play restarts.

## v1.288.0

- Pip Farm Bold Pop look (it_65707594; design, mocks, shots and report: offline-apps-design/new-ideas/art-restyle/pipfarm/).
  Game-only, art only: no rule, number, save field, layout or tap target changed.
  - Isometric Mono, Bold Pop and Ink Sketch mocked on the same farm screen; Bold Pop picked (crop stages read by size
    and colour, thick lines hold at 320 wide, static SVG, no slower frames).
  - One navy ink on every shape, a solid navy offset down-right, flat bright fills, navy hatch and dots. SVG symbols
    redrawn (`gen-symbols.js` in the design folder), canvas art (`ui/art.js`) on one `ink()` helper, CSS palette vars.
  - Style ideas (not code or images) from MengTo/Skills `illustration-bold-pop` (MIT), credited in the game README.

## v1.287.0

- Pip Picnic v3 (it_58f39d1e; design, mocks and report: offline-apps-design/new-ideas/picnic/v3/). Game-only.
  - Grid tray: one 8x8 to 10x10 grid with cut shapes. A tile is open in the top row, or next to an empty cell linked to
    the top through empty cells; taking it opens the tiles behind (`logic/grid.js`). Closed tiles show colour and ants.
  - Tray parts: rock, mystery `?`, ice (thaws after 2 neighbours are taken), lock + key, linked pair (one tap, two
    slots), extra slot (a blanket tile: one more active slot, needs none; at most 2 a level, never above 6).
  - 24 levels in 4 Worlds of 6 (Meadow, Beach, Forest, Night picnic), 16 new pictures (`tools/pippicnic-art2.js`),
    built by `tools/pippicnic-levels.js` from `tools/pippicnic-plan.js`; each level keeps a win line for Hint.
    Worlds screen (`ui/worlds.js`); a World opens after 4 clears of the one before; stars 3/2/1 by Hints used.
  - One fixed 13-colour palette (`tools/pippicnic-colors.js`), any two CIEDE2000 >= 20 (closest Blue-Purple 21.2),
    at most 9 a level; tan / light brown dropped.
  - Save `og.pippicnic.v3`; a v2 (or v1) save moves over: clears to their new places with 3 stars, the level in play
    restarts.
  - Tests: `tests/logic-pippicnic.test.js` (21), `tests/e2e-pippicnic.js` (94).

## v1.286.0

- Sudoku helpers earned in Learn (it_0b387dd8; report: offline-apps-design/new-ideas/sudoku-ring-count/REPORT.md).
  - Fix: the Phistomefel ring lesson tally had Corners beside the digit row and no label on the ring row. The label
    column now has a blank by the digits, then Corners, then Ring (`sudoku-ring.js` builds the strip for both screens).
  - Ring count (after lesson 28): a More toggle for a strip under the board, each digit's count in the corner boxes
    and the ring, columns lit where they differ with cells open. Fits 320 x 568 with the keys on screen.
  - UR finder (after the Unique rectangle lesson): a More toggle for Find UR, which lights a type 1 unique rectangle
    in the player's own notes and cycles through them; never changes the board. `sudoku-ur.js`, `sudoku-helpers-ui.js`.
  - Tests: `tests/logic-sudoku-ring.test.js`, `tests/logic-sudoku-ur.test.js`, `tests/e2e-sudoku-ring.js`.

## v1.285.0

Gamer review 2026-12-30, small fixes A (it_8e0e47b3). Game-only: no shared file changes.

- Mancala MA-3: Computer **Medium** (`ai(st, 'medium')`: the Hard search at depth 3, a random pit 1 move in 5).
  Self-play, 100 seeded games with Medium as Player 1: it beats Easy 93, Hard 25 (as Player 2: Easy 87, Hard 0). New box and the mode row show it.
- Five Moves FM-1: the hand cards' move picture fills the card on phones (35 -> 59 px at 320 wide, 66 px max). A tap on
  the spare or the other player's card (it only showed a toast before), or a long-press on any card, opens it big
  (`#zoom`), drawn as its holder sees it, with the moves in words.
- Chinese Chess XQ-1: **Big pieces** in the View row, open from the start (Traditional look): characters x1.32, weight
  900, Black a solid dark disc (sides differ by fill too); `big` in `og.xiangqi.settings`.
- Pip Rows PR-01: a host check word. The host (and Host + Play) keeps a secret salt; each roll shows a 3-letter word
  from 32 (`PipRowsTable.word(salt, n)`), and the dice are `keyRoll(seed, n, word)`. A Player phone types the word
  before Show the roll; a word not on the list is refused. Saves from before keep the old dice (no salt / ck).
- Pip Parade PARA-1: **Calm speed** toggle above Start: the fight clock runs at half rate (blocks, foe clocks, heroes and
  the walk alike), same fights and rewards; `og.pipparade.slow`.
- Pip Farm FARM-1: the first 3 chores of a farm pick **Tend** (+1), **Water** (roll again) or **Weed** (pay twice);
  `PipFarm.chore(s, i, now, kind, rng)`, `canPick`, `FIRST_PICKS = 3`. Later chores are Tend as before.
- Pip Climb DICE-1: on phones up to 360 wide the 40 px dice sit 8 px apart (was 6), the invisible hit edge is 4 px
  (was 2; no longer blanks the sly / aim tag), and a tap in the gap picks the nearest die within 6 px (`pickDie`). No
  rule or number changes, so bot win rates are the same.

## v1.276.0

- Pip Picnic v2 (it_39cd9d37; design and mocks: offline-apps-design/new-ideas/picnic/v2/): the owner's rules. A tray of
  tiles in columns (a tile = colour + ants) and 2-6 active slots a level. Tap a column's front tile: it takes a free
  slot. Every active tile, slot by slot, sends one ant to eat its colour's open block nearest the ant hill (open =
  touching the cloth rim or an eaten cell), and the board is checked again after every single eat, so a tile whose
  blocks were walled in starts the moment one opens (White behind Red). A tile at 0 leaves its slot. Tile numbers add
  up to the blocks exactly. Stuck: every slot waits and no tile can be placed (the Slots are full card, waiting tiles
  shake, Undo / Retry). Taps made while ants walk wait their turn; reduced motion / Effects off eats at once.
  - `logic/picnic.js` rewritten (pick, settle, open, solve, hint, random / casual / careful bots); `data/levels.js` 8
    levels (Ice cream, Toadstool, Cherries, Melon, Big toadstool, Cupcake, Donut, Basket; Melon, Donut, Basket new);
    `ui/tray.js` (slots + tray DOM, the tile flies to its slot), `ui/fx.js` (one ant per eat, never through a block
    still on show), `ui/art.js` (ant hill, open-block ring, tile ant), `ui/play.js`, `css/tray.css`.
  - Save `og.pippicnic.v2` `{ at, done, cur, moves }`; a v1 save moves over once: cleared pictures keep their tick
    (old 4 Big toadstool -> 5, old 5 Cupcake -> 6), the next level opens, the level in play restarts, v1 is removed.
  - Casual human-like bot win % (`node tools/pippicnic-sim.js`, 1000 games): 100, 100, 100, 80, 59, 61, 45, 42.
  - Tests: `tests/logic-pippicnic.test.js` (the owner's example, jam, capacity, partial wait, check, bands, hint line)
    and `tests/e2e-pippicnic.js` (390 / 320 / iPad, wait then eat, jam card, Undo / Retry / Hint, keys, reload, v1
    migration, reduced motion, all 8 levels, offline).

## v1.275.2

- Bug Path Stamp aim flake (it_5f393238; gate: offline-apps-design/reviews/release-check-v1.275.1.md): the cause was
  the shared reduced-motion rule in `css/common.css`. `transition-duration: 1ms !important` on every element, and
  `transition-property` defaults to `all`, so every size change ran a one-frame transition. Bug Path's board kept its
  old width (301 px, the 7-wide start fit) for a frame after Start on a 9-wide Garden stage, so a tap in that frame
  (e2e-bugpath's Stamp tap, 3 runs in 12) picked square (4,6), a road tip, not the Stamp at (3,6), and the aim buttons
  never showed. Reduced motion now sets transitions to 0s (animations keep 1ms, so Sudoku Learn's animationend still
  fires; no code listens for transitionend). e2e-bugpath checks the board's box matches its size right after Start.

## v1.275.1

- Release gate fixes for v1.275.0 (it_ff28bfa2; offline-apps-design/reviews/release-check-v1.275.0.md):
  - Grid Zoom tip (`css/grid-zoom.css`, `js/grid-zoom.js` `tipFit`): the one-time "Small squares?" tip is its own line
    under the board (was absolute over the top of it and took the taps meant for the squares: e2e-link2, e2e-link4,
    e2e-sudoku-learn). As wide as the board, never wider; the words wrap before the buttons; 52 px. It shows only when
    the number keys (`#pad`, or `keys`) still end on the first screen with it, so on 320 x 568 Sudoku, Futoshiki and
    Skyscrapers show just the Zoom button (they show the tip at 320 x 640; Hidden Sums, keys above the sheet, at both).
    Once shown, closing it (a board tap, Zoom in, No thanks) keeps its room for the visit (`.gz-spent`), so the keys
    never jump. Sudoku Learn's lesson board has no Zoom and no tip.
  - Grid Zoom scroll (`js/grid-zoom.js`): 700 ms after a smooth scroll to the selected square, a last check lands it
    at once. A cut-short smooth scroll (the cell's own focus scroll in `js/latin-ui.js`, a busy phone) had left the
    square half out of view (gate: Futoshiki dark 320 stopped at 23, 7).
  - Exit over first-visit boxes (`css/common.css` `.overlay[data-keep-exit]`): Pip Delve's Easy or Normal box (v1.272.0)
    and Mancala's Who plays? box (v1.271.0) covered the header Exit, so a new player could not leave; Exit now stays on
    top of those two boxes (e2e-exit).
  - Tests: e2e-gridzoom checks the tip at 320 x 640 (under the board, keys on screen, first square takes a tap, keys
    still after a tap and Zoom) and no tip without room at 320 x 568; e2e.js pause at 320 allows
    the puzzle code line the Zoom adds (info row 68 px; panel, Resume and Pause fit as before).

## v1.275.0

- Phone Zoom and pan for the number-grid games, from the gamer review (it_c8d42991; offline-apps-design/reviews/gamer-review-2026-12-30/FIX-grid-zoom.md):
  SUD-01 Sudoku, CAL-01 CalcuDoku, FUT-01 Futoshiki, SKY-01 Skyscrapers, HID-02 Hidden Sums.
  - One shared helper, `js/grid-zoom.js` + `css/grid-zoom.css` (`GridZoom.mount({ id, content, sel, cell, apply? })`), linked by
    the 5 game pages; hooks in `js/latin-ui.js` (after each board build), `games/sudoku/sudoku-ui.js` and
    `games/hidden/hidden-ui.js` (its `fit()` swaps `--cw` to 46 px).
  - A Zoom button (44 px, `aria-pressed`) first in the timer row, only when squares would be under 44 px. Zoomed squares
    are 46 px; the board keeps its own place and size on the page and pans inside it (native scroll: drag, two fingers,
    wheel), so the number keys and tools never move. On phones of 430 px or less the puzzle code takes its own line
    while Zoom shows, so it is never cut.
  - Under 34 px, a one-time tip over the board: Zoom in / No thanks (never forced; a tap on the board hides it for the
    visit). The choice is kept per game in `og.gridzoom.v1`.
  - The selected square scrolls into view after every change (taps, arrow keys, hints, Undo, Fill notes); smooth, or
    at once with reduced motion.
  - Simulate: the button rides in the Simulating bar (Submit reads "Submit" there on phones), the dashed violet edge is
    on the zoomed view; Fill notes works zoomed. iPad landscape and roomy boards show no button.
  - Squares at 320 x 568 before -> zoomed: Sudoku 29.3 -> 46.4, CalcuDoku 7x7 37.7 -> 46.3, Futoshiki 7x7 27.2 -> 47.1,
    Skyscrapers 7x7 32.5 -> 46.0, Hidden Sums L4 29 -> 46. No change to puzzles, scoring, rules or saves.
  - tests/e2e-gridzoom.js (144 checks: 5 games, light and dark, tip, place kept, pan, keys, Simulate, Fill notes,
    reload, No thanks, iPad landscape, reduced motion, no outside requests).

## v1.274.0

- Kid-safe words and math/word text from the gamer review (it_2c791a8b; offline-apps-design/reviews/gamer-review-2026-12-30/FIX-kid-safe-words.md):
  - CW-1 Codewords: `tools/codewords/unsafe.txt` (weapons, abuse, death, drink and drugs, adult and crude words);
    a grid holding one is retired (`games/codewords/retired.js`, `node tools/codewords/retire.js`): never a new game,
    never a daily after 2026-12-30 (`KEEP_DAY`, that day takes the next safe entry). Lists stay append-only; a saved
    game or past daily still opens, a typed code or `?p=` link says 'no longer played'. Handed out per 300: Q8 259,
    Q4 261, Q9 283, Q1 272, Q2 277, Q3 257.
  - CW-3/CW-4: 'You cracked an Easy ...'; 226 Easy clues rewritten in plain words (no '(pl.)'/'(past)' tags, BOOKS
    'Sets of bound pages to read'), kept in `tools/codewords/curated-clues.txt`.
  - W-1 Word: 53 answers in `tools/word-lists/deny.txt` (ABUSE, BLOOD, DEATH, DRUNK, NAKED, SHOOT, SMOKE, VODKA ...)
    are `retired` in `words.js` (build.js writes it): never a new game or a daily after 2026-12-30; still accepted
    guesses; codes keep their place. Days up to 2026-12-30 keep their word (streaks safe); a retired day takes the
    word half a cycle away, so no word repeats within 300 days.
  - LET-1 Letter Sums: How to play with the three rules (first letter can't be 0) and SEND + MORE = MONEY worked
    out; the line under the sum says no number starts with 0.
  - BM-2 Bar Models: P6 hint 'Adults are 1 of 4 equal parts (25%); children are 3.'; '1 unit' / '2 units' (and
    is/are) in every hint and line. BM-1: Steps by keyboard (names, parts, braces are buttons; Enter/Space; brace
    start then end; focus kept).
  - FR-1 Fraction Pieces: P6 ratio bar stripes the red group, names Red and Blue (counts once solved); the figure's
    label names ratio, cut and amounts.
- Tests: `tests/logic-kidsafe.test.js` (new: every Easy grid handed out and Q8 clue, retired never random/daily,
  past dailies unchanged, Bar Models plurals); e2e checks in codewords, games (Word), letters, barmodels (keyboard
  build), fractions (ratio figure).

## v1.273.0

- Bug Path weak last picks (it_c0ac08a2; offline-apps-design/bug-path-2/tower-dps/REPORT.md, Surprises 4-6, 8):
  - Sniper **Pierce Shot** hits its bug 16 (was 12, under Scope's 15) and every other bug on its line 12 as before
    (`FORKS.sniper.a.lineDmg`, `logic/step.js`). Card: 'Hit 16 to its bug and 12 to every other bug on its line'.
  - Slingshot **Net Shot** hit 8 (was 5). 7 was enough on paper but cost the Counter challenge plan a life.
  - Flytrap **Spit** keeps its 0.5 s pace across meals (`spitT` no longer reset at each eat), so Twin Head spits as
    often as Quick Gut.
  - Storm Rod text: Library box, build note and Thunder Rod pick say it jumps only to Wet bugs (Rain Barrel); the
    Library box and Dry Bolt point a lone Rod to Dry Bolt or Chain Rod. A lone Rod is not dead (World 6 full tree,
    Rain Barrel swapped for a Pin: 60.1% mean vs 63.8% with it; no Rod at all 23.6%), so no buff.
  - `upLine` adds 'same {fist}' to a level that adds no damage (Lamp L2/See Far/Warm Glow, Mixer, Candy Press, every
    Honey Pot level); Lamp, Factory and Honey pick texts say so too.
  - Challenge 21 'Sugar and scope' plan retuned (any stronger Pierce kept its Sugar Cube alive past the tower cap):
    sell the cube before wave 9, Drill the new Factory then; a Slingshot replaces the wave 11 Snap Trap (gold, 20 lives).
- DPS (dps.js, full tree, 240 s), before -> after: Pierce Shot single 2.75 -> 3.67 (Scope 3.44), crowd 22.0 -> 22.9,
  air crowd 33.0 -> 34.4; Net Shot single 3.13 -> 5.00 (Strong Band 4.17), air 3.75 -> 5.63; Flytrap spit 1.75 /
  1.67 / 1.50 / 1.67 -> 1.98 / 1.97 / 1.95 / 1.97; Storm Rod, Lamp, Factory, Honey Pot unchanged.
- Sims (casual bot, 200 runs, 36 maps, trees max and empty): every map identical before and after (the bot builds none
  of the changed picks). Opt-in Sniper bot (SN=1, maps 21-30 full): 29 Weather Vane 76 -> 84.5, 30 Storm Roof 94 -> 98.5,
  others within 3.
- Tests: `tests/logic-bugpath-picks.test.js` (new; fails on v1.272.0), `tests/logic-bugpath.test.js` Sniper and Net Shot numbers.

## v1.272.0

- Pip Delve and Pip Swirl fixes from the gamer review (it_6dfb4a6b). Normal Pip Delve rules unchanged.
  - DELVE-2 Pip Delve: the first deal ever asks Easy (marked New players) or Normal before any card is dealt (a
    `?p=` link waits for the pick); the pick is saved. Easy moved out of More to a Mode button in the info row (44 px
    hit box); a switch mid-deal shows 'Easy next' until the next deal. Daily stays Normal.
  - DELVE-1 Pip Delve Easy: 28 health, monster Kings and Aces out (40 cards); was 25 health, Aces out. Bots, 500
    deals (`tools/pipdelve-sim.js`): casual 12.4% -> 51.0%, careful 40.4% -> 86.0%, beginner 1.2% -> 16.4%; Normal
    0.0 / 0.4 / 2.4% unchanged.
  - DELVE-3 Pip Delve: a loss records no score in Stats, so Best score is the best win; with none the end panel says
    'No win yet' (was e.g. -151). The loss breakdown still shows.
  - SW-1 Pip Swirl: a new save starts in Calm (was Timer 5 s); a saved pick stays.
  - SW-2 Pip Swirl: every fight control has a 44 px hit box (invisible `::after` into the gaps, never over the board):
    Exit, Pause, Rush, hero cards, Timer / Calm / Tap, Undo, Go. Same look and layout height.
  - Tests: logic-pipdelve (Easy casual 40-60% over 200 deals), logic-pipswirl (new save Calm), e2e-pipdelve (the ask,
    remembered pick, Mode switch, No win yet), e2e-pipswirl (first fight Calm, 44 px boxes at 3 sizes, board edge free).

## v1.271.0

- Small-game polish from the gamer review (it_1747d319). No rule changes.
  - SN-02 Snake: a 3-2-1 countdown before every start and resume (700 ms a number); until the first apple each
    step takes 1.4x (`Snake.pace`, `Snake.WARM`); new players start on Slow.
  - HI-01 Middle Letter: Hints is one tap, beside Pause (no longer under More); this hive's level (Easy / Classic)
    shows beside its code.
  - PO-01 Porch: level steps get a 44 px tall hit area (same 6 px bar; face-to-face strip 64 -> 140 px wide); the
    name x button and category chips are 44 px.
  - PF-01 Pip Flip: Person / Bot buttons at least 44 px wide (Bot was 35); round line, deck count, bot tag, status
    tags and score lines 12-13 px -> 14 px.
  - PR-03 Pip Rows: Sun row numbers in a darker ink (`--sun-ink` #8f5e00), 4.0:1 -> 5.2:1; fill, border and mark
    unchanged.
  - MA-1 Mancala: New (and New game at the end) opens a choice: 2 players / Computer: Easy / Computer: Hard; it also
    opens on a first visit. A game in progress still reopens paused.
  - GO-2 Gomoku: a One tap switch in the New game box (applies at once).
  - XQ-3 Chinese Chess: the turn line says '1 piece can be taken' instead of '! 1 free'.
  - Tests: new checks in e2e-games (snake), e2e-words (hive), e2e-porch, e2e-pipflip, e2e-piprows, e2e-gomoku,
    e2e-mancala, e2e-xiangqi; logic test for the snake's gentle start.

## v1.270.0

- Card tap fixes from the gamer review (it_37d40f10). No rule changes; light and dark.
  - KLD-01, GLF-01: Klondike and Golf at 400 px and under run the board edge to edge (2 px gaps, no side border);
    each card's hit area reaches 1 px into the gap. Narrowest column lane 38 -> 44 px at 320, 48 -> 54 px at 390.
  - SP-01, SS-01: new shared move tray (`js/move-tray.js`, `css/move-tray.css`). When a column is under 44 px
    (Spider at 320/390, Free Cells at 320/390), a tap opens a bar at the foot with that column's (or free cell's)
    movable cards, 48 x 60 px each; a tap there plays the game's own tap move. Drag and keys move at once; Escape
    closes. No tray at 1024.
  - WH-01: Word Hunt's clock starts on the first tile or letter and holds while How to play is open.
  - E8-01: Crazy Eights New game: saved choices in one line, a Quick game button, the five choice groups under
    Change rules.
  - Tests: new `tests/e2e-cardtaps.js`; e2e-eights and e2e-words gain checks; Spider, Red & Black and Free Cells
    e2e play a tap through the tray at phone width.

## v1.269.0

- Every game works offline after the first visit (gamer review HO-01; Configuration said '12 of 57 games work
  offline', and a More game never opened failed offline). After the shell and My games, `js/app.js` sends
  `CACHE_ALL` when the page is idle (not on Save-Data, not offline; again on every load, so a cut run goes on).
  - `sw.js` `cacheAll()`: one shared run (a second ask joins it and gets progress), game by game, low priority
    (`priority: 'low'`, 3 at a time). It keeps the `{ all: true }` state, so updates keep every game (unchanged files
    copied, changed ones downloaded). `OFFLINE_INFO` adds `busy: [done, total]`.
  - Configuration > Offline (`js/offline-ui.js`): 'N of 57 games ready offline.', '... Saving the rest…' with the
    progress bar while it runs, then '57 of 57 games ready offline.'. The button stays for Save-Data or a stopped run.
  - Size: core (shell + 12 My games) 335 files, 1700 KB gzip; the other 45 games 458 files, 2162 KB gzip, in the
    background after first paint. `tests/e2e-sw-delta.js` rewritten: fresh profile, Home once, offline, Gomoku,
    Xiangqi and Futoshiki (never opened) load, 0 outside requests.

## v1.268.6

- Pip Climb text audit (it_d4b2b9b2; the owner: "items where text does not fit the description when we straight away
  get a new gear - upgraded version"). Text only, no rule change. Every gear card at base, +, ++ and each path, each
  die it takes, read against `D.place` (`tests/logic-dicetext.test.js`, which fails on v1.268.5); spells, belt items,
  artifacts, Trail Gifts and shop items checked by hand. Table: offline-apps-design/pip-ux/text-audit/REPORT.md.
  - Card text: Big Quiver+ 'Keep X+1 for next turn (a 2nd Aim, 6 at most)' (was ', +1'); Volley 'Deal X. A 2nd die of
    the same number: deal it +4' (+: +5; the 1st die's hit was not said); Nock+ 'deals the die +1 more, up to 5';
    Split Arrow+ and Whetstone '(6 at most)'; Tower Shield and its 4 path forms 'Block X−4, at least 1' (a 4 blocks 1);
    Wide Flame+ 'burn half of X, round down'. Icon text lines to match (`tools/dice-words.txt`).
  - `D.offerText` upgrade: the whole + rule after what changed ('Takes 1–4 now, not just 1–3: Block that much.',
    'Costs 2 mana now, not 3: Chill +1.'), from the held card; was only the change (Duck+ lost 'block 1').
  - Pick screen (`ui/pick.js`): an offer you cannot take (an upgrade with too little gold) still shows its rule and
    Now / Then; why not goes under it (`.ono`, `css/offer.css`); the screen reader hears both.
  - `D.fullText` (Magic Quiver's 3 arrows) on the Library card rows (`dice-lib.js`), the drop list and event card picks.
  - Events: Moss Bowl, Fallen Climber and Still Pool results name the new card's whole rule.

## v1.268.5

- Bug Path fix: Stamp tree box **Wind Up** now does what its text says (it_239466f3). `logic/step.js` `windUp(t)`:
  `t.quiet` counts time with no bug the Stamp could hit in its range (flyers too with Swatter) and resets while one is
  in range; after 3 s quiet the Stamp is wound (`t.wound`) and its next stamp hits x1.5, once. Before, it checked 3 s
  since the last stamp, and every Stamp gap is 3.2 s or more, so every stamp was x1.5. Box text: "After 3 s with no bug
  in range, the next stamp hits x1.5".
- DPS (offline-apps-design/bug-path-2/tower-dps/dps.js, full tree, still dummies that never leave range), before ->
  after: Stamp 7.1 -> 4.7, Heavy Stamp 11.8 -> 7.9 (crowd 94.5 -> 63.0), Quake 21.1 -> 14.1 (crowd 168.8 -> 112.5),
  Big Boot 13.8 -> 9.2 (crowd 110.2 -> 73.5); best row 4 is now Kick there.
- Sims (casual bot, 200 runs, 36 maps): bot trees full and max take Kick, so their bands are unchanged (full maps 1-5
  identical). A max tree with Wind Up: mean 80.1% -> 79.0% (Kick tree 77.4%), so Wind Up stays the better row-4 pick;
  biggest drops map 9 70.5 -> 60.5, 14 82 -> 76, 24 76.5 -> 65.5. No buff.
- Tests: `tests/logic-bugpath-trees2.test.js` (3 s quiet: x1.5; 2.5 s: not; a bug that stays: only the first stamp).

## v1.268.4

- Pip Climb Slow Bloom (Trail Gift, floor 2; it_0b80d04a; issue: "my weapon was already ++ ... serves no purpose"):
  - Offered only while the starting weapon is plain or - (`bloomOk` in `logic/rewards.js`): at + or ++ the boss's
    steps were ones XP pays anyway, so the floor draws another gift. `D.takeGift` refuses it there too.
  - Now: the weapon goes 1 step down (plain -> -; - stays -). The floor 2 boss: `D.BLOOM_STEPS` = 3 steps up (was 2).
  - A step past ++ (`D.bloomOver`): the first is a free notch on the weapon (the first plain notch that fits, in
    `D.NOTCH_IDS` order; counts toward `D.NOTCH_MAX`); a step no notch can take (one a card, none left, a code with
    no notches) is `D.NOTCH_GOLD` (25) gold. The boss win screen says the notch (`ui/pick.js`); gold adds to the loot.
  - Fix: a path weapon that the boss lifts past + in one go (- or plain -> ++) still gets its path pick
    (`logic/quests.js`). Before, it reached ++ with no path, which made Slow Bloom a trap for the Druid.
  - Gift text: 'Now: weapon 1 step down.' / 'Floor 2 boss: 3 steps up; any step past ++ is a free notch.'; the Trail
    Gifts how-to updated.
  - Casual bot, level 3, full tree, 200 codes, first weapon of each class, win % with no Slow Bloom / Slow Bloom
    forced when offered (before, main): warrior 45/44.5, archer 29/18.5, mage 40/46.5, guardian 24/20.5,
    druid 67.5/44.5. After: warrior 44.5/45.5, archer 29/27, mage 39.5/41.5, guardian 23/22.5, druid 67/67.
    The codes that took it (31-54 of 200), wins none -> forced: warrior 15 -> 17, mage 16 -> 20, druid 19 -> 19,
    archer 9 -> 5 (an honest choice: the weak floor 2 costs the Archer).
  - `tests/logic-dicegifts.test.js`.

## v1.268.3

- Pip Climb fight and pick screens, UI only (no rule change: the bot sims match main;
  offline-apps-design/pip-ux/fix-v1.268.3 has before / after shots at 320, 362, 390 and 844 x 390; it_029cf424):
  - Foe head (`css/foehead.css`, `.foe-main` in `index.html`): the portrait on the left; beside it one wrapping row:
    the name (one line, ... at the end) with its health, the marks (guard, traits) in a row, the statuses in their own
    row, the bar, the Next line (`h2` and `.hpline` are `display: contents`). Elite / Floor stay inside the portrait's
    width. The old fit3 grid that put the health beside the name and let the name and the marks spill over the
    portrait is gone (`css/extras.css`). Worst case Cairn Mother (5 marks, 3 statuses, -10): head 214 -> 148 px.
  - Foe bar: deep red with a pale red trail (was black); its guard on the bar is 8 px at least (was a sliver).
  - Short text: a fight card's line wraps to 2 lines at a word, with ... only at the end (was cut mid-word:
    'Acid Bow- ... (round dowr'). On the pick screens (offers, Drop one card) lines wrap in full (`css/offer.css`).
  - Dull: a 1 it cuts says so. The card preview: 'heal 1 − 1 Dull = 0' (hit, block, mana: '(Dull −1)'); the log:
    'Dull: your 1 lost 1.' The rules are as before: `logic/hits.js` marks the cut (`f.dullC`, `f.dullU`, cleared
    after each die, never saved), `D.place` and the Magician's hand add a `trait` event, `D.preview` replays the die
    with no Dull to say what it took. The Dull tag: 'A die showing 1 gives 1 less.'
  - Offers (`ui/offer.js`, `D.fullText` and `D.magicText` in `logic/card-text.js`): a card offer shows its whole rule:
    Magic Quiver(+) its 3 arrows with the + in them (deal 6 through Guard / half +3, burn 2 / deal 3, Corrode +2), a
    quest item its quest. An upgrade (camp, shop, belt item) shows Now and Then, the changed words marked. A notch
    shows the picked card Now and Then. Camps (a quiet camp, Gold Camp) show HP now; Sleep, Hot meal, +5 health and
    Train show what HP becomes (played on a copy of the run).
  - Artifact and gift sheet: Short text made every span in a row a block, so each icon took its own line (Oiled
    Edge: 'Sword or bow / +1 / (Fire Sword / +1 / )'); only the row is a block now (`css/screens.css`). A gift's But:
    has its own line. Icon text: Warm Coal 'can't be [frozen] Frozen', Restless Die 'A re-rolled die [reroll] never
    lands on the same number' (`tools/dice-words.txt`).
  - `tools/dice-glossary.js` runs again (a weapon with no card or paths: the Magician's hands). The glossary
    (generated, not shipped) had stale die ranges; rebuilt from `logic/cards.js`: Smoke Bomb 1–2 / + 1–3 (was 5+ /
    4+), Torch 5+ (was 6), Lucky Coin 1–4 / + 1–5 (was 1–3 / 1–4), Net 4+ / + 3+ (was 5+ / 4+), Mark 4+ / + 3+ (was
    any), Hide Coat odd (was 4+ / 3+).
  - Tests: `tests/logic-dicedull.test.js`; `tests/e2e-dice-ux.js` (the foe head at 4 sizes for an elite and a boss,
    Dull preview and log, the bag sheet has no line of only an icon or ')', camp HP, Sleep, an upgrade's Now / Then,
    Magic Quiver's arrows, no cut card line). Known: at 320 x 568 4 dice and Aim still take 2 rows, so that short
    screen scrolls a little (73 px for the boss, was 102), as before.

## v1.268.2

- Release-gate fixes for v1.251.5..v1.268.1 (release-check-v1.268.1.md):
  - Bug Path page backdrop (v1.251.6 regression, 468f7b77): the `ResizeObserver` that rebuilds the page SVG watched
    `#bp`'s content box, but the foot that grows after the first build is `#bp`'s `padding-bottom` (the tower bar's
    height, `ui/board.js`). So on a phone held sideways (844 x 390, Garden) the backdrop stopped 57 px short of the
    page's foot. It now watches the border box (`games/bugpath/ui/board-draw.js`). e2e-bugpath-bg green.
  - Pip Delve (v1.267.0): its board (`#board`) gets `.no-zoom`, so a pinch or double tap on the cards does not zoom
    the page, as on every other game board; `tests/e2e-dice.js` lists its board.
  - `tests/e2e-xiangqi.js` tablet check knows the v1.262.0 side panel (`css/wide.css`), as v1.262.1 did for chess and
    gomoku: board >= 90% of min(width left of the panel x 10/9, height under its top), board and buttons on screen.
  - `tests/e2e.js`: since v1.259.0 a new player's My games (`DEFAULT_MINE`, 12 games) holds 2048, so Home has a
    2048 card in My games (hidden while Categories shows) and one in Categories. Not a Home bug: one card a view.
    The test clicks the Categories card.
  - Every e2e suite honors `E2E_CHROME` (17 suites called `chromium.launch()` bare and wanted Playwright's own
    Chromium build).
  - e2e-bugpath (`.aimb[data-aim="s"]` timeout) and e2e-pipatlas (`#b-start` flow): not reproduced on be92c604 or
    on this commit (normal, and bugpath pinned to one CPU); no game change since v1.251.4 explains them.

## v1.268.1

- Pip Swap Replay new boards (it_3bff7da1): v1.264.0 kept old stars on the 20 levels it put on a new board. A
  "Replay new boards" button by Hints and Effects (Worlds screen, 44 px, light only as the game) shows while one of
  them has stars; a sheet lists them and asks (Esc, No or a tap off it: nothing changes). `E.replayNew` (`ps-tiers.js`)
  clears `best` for those ids only. Since what is open is read from wins, every level open before goes in `sv.open`,
  so next levels, worlds and bosses stay open. `sv.was` keeps the ids that were won, and `js/link-collect.js` `swapOf`
  counts it, so Collection boss routes (Wood Toggles: World 1 boss 141; Calm Swap: World 2 boss 143) never re-lock,
  claimed or not. A win again pays as any replay: boss milestones (`js/link.js` marks) and stamps are once a key.
  Other stars, Daily days, bag, map, boss tries, the game in play, Pennies, stamps and History are untouched.
  `ui/replay.js`; `tests/logic-pipswap-replay.test.js`, `tests/e2e-pipswap-replay.js` (390 x 844, 320 x 568).

## v1.268.0

- Bug Path extra maps (it_8d08cc63; design offline-apps-design/new-ideas/bugpath-maps, the one-file mock
  bugpath-maps-single.html): 5 new maps, ids 32-36 in `games/bugpath/data/extra.js`. Each sits in a world
  (`world`: its look, rules, health x, Crumbs x, must-take towers) but in none of its 5 stages, so world stars, the
  world map, Swarm totals and Challenges do not change. `after`: the map whose win opens it. `tip`: one line on the
  first play (the start toast for 5 s, or inside the floor tips card when that shows).
  - Two Doors Down (Garden, after Pond Edge): the user's map on the 9-wide board. Gates A1 and A9 meet at A5, hole
    A5 -> M1, up to G1, hole G1 -> G4, stairs H4 H5 I5 I6 J6 J7 K7 K8 K9.
  - Twin Spiral: In (Kitchen, after Stove): 2 outer gates, 1 store in the middle. Twin Spiral: Out (after In): the same
    arms reversed, 1 gate in the middle, 2 outer stores. Two map entries, so each has its own stars.
  - Over and Under (Attic, after Old Rug): 2 roads cross twice. A bridge `[c, r, i]` hides road i only (logic/core.js
    buildPath; an old `[c, r]` bridge still hides the first pass of every road).
  - Swap Lanes (Garage, after Car Bay): each hole comes up at the far wall (F4 -> H9, F6 -> H1), the user's change.
  - Flyers: `tunAll` on Two Doors Down and Swap Lanes. Flyers go through the holes like every bug (no straight
    flight over the board), so there is one road to build for. Older tunnel maps keep their flyer copy.
- Home: an Extra maps row under the stage card on a world's map (`ui/extra.js`, `css/xmaps.css`): name, stars, one
  line, or what opens it (a locked tap says so). A win that opens one says so on the end panel; Next goes from In
  to Out. The next-wave list keeps clear of an extra map's tunnel holes.
- Saves: `save.js` keeps best and marks for the extra maps (`EXTRA_IDS`); old saves load as before.
- Tuning (casual bot, 200 runs, `CASUAL=1 tools/bugpath-sim.js`), full tree / empty tree: Two Doors Down 77.5 / 3,
  Twin Spiral: In 73 / 1, Twin Spiral: Out 73.5 / 0, Over and Under 66 / 3, Swap Lanes 28.5 / 0 (the world's own
  stages 3-4: Garden 23-82 / 0-1.5, Kitchen 34-99 / 0-15, Attic 45-84 / 0-1.5, Garage 0.5-34 / 0).
- Tests: `tests/logic-bugpath-extra.test.js` (roads whole, holes, bridges, unlocks, saves, flyers),
  `tests/e2e-bugpath-extra.js` (the row at 390, 320 and iPad sideways, each map plays, the tip, a win opens Out).

## v1.267.0

- New game: **Pip Delve** (`games/pipdelve`, Card games, Daily; it_b30a5ac4). A solo dungeon in one 44-card deck, on the
  rules of Scoundrel by Zach Gage and Kurt Bieg (credited on the credits page; our own name, words and drawings).
  Rooms of 4, pick 3, the 4th carries on; monsters bare-handed or with a weapon that only fights lower than its last
  kill; one potion a room heals; run past a room, never two in a row. Score as the rules give it (30 best; a loss is
  health minus the monsters left). Daily deal, deal codes (`D-01234`, `?p=`), Share, Easy (25 health, no monster Aces).
- Files: `logic/core.js` (pure), `ui/art.js` (cards drawn in code), `ui/fx.js`, `ui/play.js`, `css/base|cards|play.css`.
  Follows the app theme, light and dark; a stone-brick board with two torches.
- Balance (`tools/pipdelve-bot.js`, `tools/pipdelve-sim.js`, 500 deals): Normal casual 0.4%, careful 2.4%; Easy casual
  12.4%, careful 40.4%.
- Sounds: a new soft `heal` in `js/sfx.js`. A win with a new best shows the big-win card.
- App hooks: menu (Card games, daily, icon, tags), Stats `pipdelve` (best per mode), Passport stamp and Card vest,
  Explore (Card Table, Roguelike Lover), What's new, poster, credits, README rows.
- Tests: `tests/logic-pipdelve.test.js`, `tests/e2e-pipdelve.js`; card-game lists in logic, logic-cats and e2e-menu.
- Design and mocks: `offline-apps-design/new-ideas/dungeon-deck/` (DESIGN.md, static and animated single-file mocks).

## v1.266.0

- Sudoku Learn: a Turbot fish lesson (lesson 17, chapter 4, right after 2-String Kite; the lessons after it move up
  one number). Show: a strong link (a row, column or box with the digit in just two spots), two of them joined by a
  weak link (the inner ends see each other), so one far end is the digit and cells that see both far ends lose it.
  The last frame says Skyscraper and 2-String Kite are Turbot fish too and an X-Chain is the longer form, with link
  buttons to those 3 lessons (`see` on a frame in `games/sudoku/data/lesson-text.js`, `#l-see`, `sudoku-learn-lesson.js`).
- 5 positions (Show, Try it, 3 practice) from `tools/sudoku-tutorial/build.js`, real puzzle K-0009. All 5 use a box
  link, so no Skyscraper or Kite moves there. The other lessons' positions are unchanged byte for byte.
- The Next trick hint's "Turbot fish" now has "Learn it" (`St.LESSON.turbot`).
- Progress saves (`og.sudoku.learn`) are kept by lesson id: old stars stay. Cross's chapter 4 route keeps its
  v1.244.0 list of 7 lessons, so an open Cross stays open. Its task now reads "Learn 7 chapter 4 tricks in Sudoku
  Learn" (was "every trick", no longer true) (`js/collect-data.js`).
- Tests: `tests/logic-sudoku-learn.test.js` checks each Turbot position (4 cells, strong + weak + strong on one digit,
  every cleared cell sees both far ends and is not the answer, no Skyscraper or Kite there) and an old save;
  `tests/e2e-sudoku-learn.js` runs 390 and 320 in light and dark, opens the lesson, its see-also links and the hint's
  Learn it. `tests/e2e-sudoku.js` and `tests/e2e-sudoku-learn.js` use `E2E_CHROME`.

## v1.265.0

- New game: Pip Picnic (`games/pippicnic`, Picture puzzles; it_410886dc; design and mocks in
  `offline-apps-design/new-ideas/picnic/`). Tap an ant nest: its ants walk from the nest along the cloth, through
  empty cells and their own colour, and eat every pixel of that colour they can reach. One swarm a nest; a tap that
  reaches nothing is refused for free; crumbs left walled in strand the board (Stuck, with Undo and Retry). Hint gives
  the first tap of a winning order. No timer. Light only.
- 5 test levels, pictures from Nonogram coloured by part: Ice cream (N10-0020), Toadstool (N10-0007), Cherries
  (N10-0019), Big toadstool (N15-0010), Cupcake (N15-0011). The solver (`P.solve`) wins every level; levels 1-2
  cannot be lost; 3-5 have losing orders (a random tapper wins 52%, 33%, 26%).
- Files: `logic/picnic.js` (pure), `data/levels.js`, `ui/{art,fx,play}.js`, `css/{base,board}.css`. Ants follow the
  real path the rules found; Effects off or reduced motion eat at once.
- App hooks: menu (Picture puzzles, icon, tags, Continue), Stats `pippicnic`, Passport stamp (link-data GAMES),
  Explore (3-Minute Break), What's new (v1.256.0 moved to changelog-old), README rows.
- Tests: `tests/logic-pippicnic.test.js`, `tests/e2e-pippicnic.js`.

## v1.264.0

- Pip Swap boards (it_04e27ec7; design, mocks and answers: `offline-apps-design/new-ideas/swap-layouts/` NOTES.md,
  PICKS.md, BUILD.md): 7 board rules and a shape pack, used on 20 levels in place of the plain grid. Level ids,
  numbers, stars and progress stay; a game in play saved on a level's old board is dropped (`lay`, ps-tiers.js).
  - Rules, each its own plug-in (`(E, HK)`, node-tested in `tests/logic-pipswap-boards.test.js`): `ps-turn.js` The
    Turntable (the whole tin turns a quarter right every 3 moves) and The Bobbin Core (the middle 3 x 3 turns every move;
    the thread waits while the stitch stands up); `ps-gravity.js` The Tilt Table (falls follow the arrow, which turns every
    3 moves; thimbles leave by the down edge) and The Seesaw (left half down, right half up), both by a frame that maps the
    board so `ps-fall.js` falls unchanged; `ps-tape.js` The Tape Feed (a row slides right to the shears, what is cut
    counts); `ps-sleeve.js` The Sleeve (column 8 joins column 1: swaps, lines, neighbours, needles); `ps-dust.js` Dust
    Sheets (hide a square; a match next to it or a blast lifts it; goal `sheet`). Engine hooks: `fall`, `exits`, `grav`,
    `runs`, `cover`, `coverNear`; `adjacent(a, b, S)`.
  - Levels: World 1 Boss 1 The Turntable (was The Spool Wheel), World 2 Boss 1 The Tilt Table (was The Windmill), World 4
    Boss 2 The Tape Feed (was The Treadle), World 5 Boss 1 The Bobbin Core (was The Turning Hoop), World 8 Boss 2 Dust
    Sheets (was Moths in the Attic); 33 Bridge, 53 The Seesaw, 54 Crescent, 58 Seesaw thimbles, 73 Spool, 76 Tape run,
    93 The core, 114 The Sleeve, 118 Round the sleeve, 133 Pouring pot (tilt), 137 Stirring tin (turntable), 152 Dust
    sheets, 157 Under the sheets, World 1 12 Crossed pins and 14 Diamond. World 1 levels 1-11 stay plain.
  - Tuned for the casual bot (`tools/pipswap-boards-sim.js`, 200 runs): levels 80-86%, bosses 55-58%; boss lines from
    `tools/pipswap-boss.js` in `tests/data/pipswap-boss-lines.json`.
  - Screen (`ps-boards-ui.js`, `boards.css`): the words over the board (Turns in 2, Falls left, 6 sheets left), the
    board's art (core frame, seam, tape and shears, joined edges, sheets), the Turntable turns the drawing 0.8 s, the core
    turns its pieces on an arc, falls and exits follow the way down; reduced motion and Effects off land each step at
    once. A new board's one-screen tip the first time (`ui/boards-tip.js`, kept in `og.pipswap.tips.v1`). How to play:
    Boards that move. Square words: under a dust sheet, on the tape, falls up, joins column 1.
  - Tests: `tests/logic-pipswap-boards.test.js`, `tests/e2e-pipswap-boards.js`; the human-bot band tests skip `lay` levels.


## v1.263.0

- Simulate (it_3d0662de) in Sudoku (every level, Daily, Challenge, Cross), CalcuDoku, Futoshiki, Skyscrapers, Hidden Sums
  and Letter Sums. Design, static and animated mocks: `offline-apps-design/new-ideas/simulate/` (DESIGN.md,
  static.html, animated.html, shots/). Left out: Fraction Pieces, Target Sums, Bar Models, Angle Hunt, Shape Area (no
  digit grid to copy), Codewords (letters), Sudoku Learn (a lesson).
- A Simulate button left of the timer copies the board (entries and notes). The info row turns into a violet
  Simulating bar with Reset the clone and Submit to board; the board gets a dashed violet edge; digits the clone
  changed are violet italic. In Simulate: any digit anywhere (Sudoku's Erase-first rule and Assist locks off), no
  mistakes, no red, no clash, broken-cage, sign or Skyscrapers clue marks, no Assist shading, no win, no effects or
  sounds for right digits; Check, Hint, Reveal, No solution, Pip hint and Next trick are off. Undo works on the clone.
- Reset the clone: the real board and its Undo steps come back. Submit to board: every changed box goes on the board
  as if typed now (Sudoku and the Latin games count a mistake for each wrong new digit and a Challenge can end; Hidden
  Sums and Letter Sums run their normal full-board check; a full right board wins), as one Undo step. Assist keeps a
  locked right Sudoku digit.
- The clone and the real board are saved with the game (`S.sim`); a reload opens paused, still simulating.
- Fill notes (user scope add): in Simulate, More > Fill notes gives every empty square of the clone every digit not
  yet in its row and column (and its 3 x 3 box in Sudoku). Plain elimination, no cage, sign or clue logic. One Undo
  step; Submit keeps the notes, Reset drops them. Hidden Sums and Letter Sums have no notes, so no button.
- Not cheating (user ruling): Simulate and Fill notes never mark a game as Assist or hinted. A win after them records
  and pays the same as a plain win (tested).
- Files: `js/simulate.js` (pure: enter, reset, submit changes, save check, fillNotes), `js/simulate-ui.js` (button,
  bar, Fill notes), `css/simulate.css` (light and dark, 320 short labels), hooks in `js/latin-ui.js`,
  `games/sudoku/sudoku-ui.js`, `games/hidden/hidden-ui.js`, `games/letters/letters-ui.js`,
  `games/skyscrapers/skyscrapers-ui.js`. Tests: `tests/logic-simulate.test.js`, `tests/e2e-simulate.js`.
## v1.262.1

- Release-gate fixes for the v1.251.5 .. v1.262.0 batch (offline-apps-design/reviews/release-check-v1.262.0.md).
- `tests/e2e-gomoku.js`, `tests/e2e-chess.js`: the v1.218.1 tablet check knows the v1.262.0 side panel. When the
  buttons sit right of the board (1180 x 820, 1024 x 768), the board must take 90% of the smaller of the height under
  its top and the width left of the panel, and stay on screen. The game was right (board fully visible, buttons on
  screen, no scroll); the old formula assumed the buttons sit under the board.
- `tests/e2e-bugpath.js`: the 390 x 844 world rules check waits for Home's slide-in (`hIn`, .32 s) before it measures.
  Mid-move the summary box reads 43.99994 px, so `>= 44` failed when the machine was busy. No app change.
- `tests/e2e-seabattle.js`, `tests/e2e-seabattle-defenses.js`: use `E2E_CHROME` like the other suites.
- CHANGELOG.md: add the missing v1.255.1, v1.251.6 and v1.251.5 sections.

## v1.262.0

- iPad sideways (it_4583c765): new `css/wide.css`, linked last on 30 game pages. On a landscape screen at least
  900 x 600 the page becomes two columns: the board on the left at the size the height allows (its own ratio), the
  rest in a side panel; the top bar widens to match. Phones (320 x 568, 390 x 664, 568 x 320) and portrait iPads keep
  the one-column page. Opt-in per game: `wide-2` on `<main>`, `wide-board` on the board part, a block in wide.css.
- Mine Sweep, Dot Lanes and Nonogram size their cells from the board column when `<main>` is that grid.
- Mancala stays one column and grows to 860 px wide.
- New `tests/e2e-ipad.js`: 19 key boards at 1024 x 768, 1180 x 820, 1366 x 1024 keep their ratio, sit on screen,
  beat the 440 px column, keep their keys on screen; phones keep the one-column page.
- Review: `offline-apps-design/reviews/ipad-landscape.md` (before / after shots of every game; the welcome, big-win
  and Bug Path Pantry loadout screens checked at iPad sizes, no change).

## v1.261.0

- Looks rows for Pip Parade, Pip Farm, Pip Swap and Bug Path (it_c271a83e; the job Phase 8 left). Design, mock and shots:
  `offline-apps-design/new-ideas/looks-4/` (NOTES.md, static-390/320.png, build/). Cosmetic only, drawn in code.
- Pip Parade Garland (on Home, under Keepsakes; light and dark): None, Paper Bunting (5 wins, 15 Pennies), Fairy Lights
  (20, 20), Paper Stars (40, 25), Kite String (Kite Week). It hangs across the top of the fight scene, after the floor
  and before the units (`games/pipparade/looks.js`).
- Pip Farm Field (light only, `css/looks9.css`): Meadow, Orchard (2 replants, 15), Paddy Field (5 replants or Pip Rails 8
  quests on Malaysia, 20), Seaside (8 replants, 25), Mandarin Grove (Chinese New Year). Grass, the farm edge and the
  headland only: soil levels, weeds and warnings look the same. New route `{ played: game, n }` (Stats games: a replant).
- Pip Swap Buttons (light only, under the map): Classic, Wood Toggles (World 1 boss, 15), Seashell (40 wins, 20), Sweet
  Shop (World 3 boss, 25), Raindrops (Rain Week). Each set keeps the 6 hues and shapes, so names and shape play stay
  true; `ps-art.js` reads the set from `<html>` and draws grain, pearl, stripe or a raindrop shine (`ui/looks.js` redraws).
- Bug Path Towers (light only, on Home): Card, Picnic Cloth (world 1, 15), Paper Crane (world 3, 20), Pale Stone (40
  wins, 25), Frost (Snow Week). Only the box under each tower changes (`ui/looks.js`, one call in `ui/board-draw.js`).
- Festivals: Kite, Rain, Snow and Chinese New Year get a 3rd piece. A festival done before (Snow Week 2026) makes its
  new piece Ready to claim; nothing owned changes. Lantern Week keeps 2 pieces.
- Data: `js/collect-looks.js` (loads right after `js/collect-data.js` on all 60 pages, in the OGLink unit of
  `tools/defer-meta.js`; node: collect-data.js adds it). Art and tables: `js/collect-art9.js`. `js/looks-auto.js` sends
  `oglook` after a pick. The Collection lists the 4 games under Looks (no places there) and says "a light-only game".
- Tests: `tests/logic-looks4.test.js`, `tests/e2e-looks4.js` (row, claim, wear, saved, reload, drawn, Frost claim,
  Collection buy, 390 and 320); route, festival and kind lists updated in logic-link5, link8, link9, linkbook.

## v1.260.0

- Pip Climb dice tumble (it_4eab1c85): `games/dice/dice-roll3d.js` drops rolled dice as 3D cubes on a plain canvas;
  they fall, turn and land on their real face in about 0.5 s (half at Fast). A tap or key ends it. Speed Off,
  Effects off or reduced motion show the plain face; the Mage's triangle d4 keeps its CSS drop. It reads the tray,
  never the rules.
- Penny spill: `js/penny-fx.js` on every Penny-paying page. A win that pays Pip Pennies spills coins that fly into the
  Pennies row of the You got card (`js/link-toast.js`), whose You have N counts up to the Passport total (no card: a
  small chip). Reduced motion: the count only. It waits for the big-win card; the coin sound plays as the first coin
  lands (`js/sfx.js` leaves its own out).
- New `tests/e2e-roll3d.js`: timings, skip, calm modes, frame cost at 4x CPU, sound and big-win order.

## v1.259.0

- Home holds 12 games (it_7382f1a3; critic 2026-12-29 product 1). `og.mygames.v1.ids` is Home, at most `HOME_MAX` 12, in
  the player's order; new `more` is "Your other games" (the player's own, in order). An older list over 12 keeps its
  first 12 on Home and moves the rest to `more`, nothing lost. A new player starts with 12 (Sudoku, Pip Climb, Word,
  Klondike, Chess, 2048, Mine Sweep, Nonogram, Mancala, Pip Flip, Bug Path, Hidden Sums) after any game already
  played; first install caches about 1.1 MB gzip of games (was 0.6 MB). Pin goes last; on a full Home it goes first
  and the 12th moves to the top of `more` (a toast says so). Unpin (Edit cross, Categories, the info sheet) moves a
  game to the top of `more`. Categories buttons say Pin / Unpin; the info star says Pin to Home / On Home.
- Home: "My games 8 of 12" and one More games button with the count of the rest (was All games). More games is
  Categories with "Your other games" on top of All. Explore and the welcome leave out Home and Your other games.
- Home cards ripple in once a page load (`js/menu/ripple.js`): WAAPI, a spring sampled into CSS `linear()`, 600 ms,
  delay by grid distance from the top middle (at most 330 ms), `fill: backwards`. Off under reduced motion and with
  Effects off. Mocks: `offline-apps-design/new-ideas/home-12/`.
- Tests: logic.test (pin, unpin, More, migration), e2e-menu (migration of 15, pin when full, unpin, reload, More list,
  ripple on / reduced motion / Effects off, taps during the ripple), e2e-explore, e2e-sw-delta (12 cached on first
  install), e2e-chess, e2e-tiptoe, e2e-nonogram.


## v1.258.0

- Gomoku Renju rules (it_2d4bdc51): a Rules row in New game, Free (default, as before) or Renju. Under Renju Black may
  not make a double three, a double four or six in a row (five first, 4-3 allowed, false threes left out); White has
  no limits and White's six wins. New pure `games/gomoku/renju.js`; a small grey cross on each forbidden point, a tap
  gives a one-line reason. The computer keeps to Renju as Black and uses forbidden blocks a little as White.
  New `tests/logic-renju.test.js` (23 known positions and computer checks); `tests/e2e-gomoku.js` covers the Rules
  row, marks, tap reason, the computer as Black, and the New game box at 320 x 568 (now below the top bar).

## v1.257.0

- One reward loop (it_140867c6; design and mocks in `offline-apps-design/new-ideas/reward-loop/`; critic 2026-12-29
  product 2): win -> one card -> Pennies -> spend in Pip Town -> History.
- The "You got" card (`js/link-toast.js`, rewritten): one card after a win lists every gain, at most 4 rows (stamp,
  full page, Pennies and the balance, Snap / Spool, a link opened, Tour task, look, missed daily, free Town stage,
  festival sticker, red packet; more: "+N more"). A spend line when the balance pays for a Pip Town stage ("Enough to
  build Word's lot (30)"). One button, to the same places the old toast went, else Build in Town, See stamp or See
  History. Now on all 57 game pages that load the Passport files (29 had no toast: `link-ui.js`, `link-toast.js`,
  `css/rewards.css` added; `tools/defer-meta.js` order).
- Hub bar (`css/hub.css`): Stamps | Collection | Links | History | Town on the Passport (tabs) and on Pip Town
  (links, light only). 44 px, one row at 320.
- Stamps in 1 tap: Home's coin chip opens `passport/#stamps`; the stamp book now sits right under the bar, before
  Weekly Tour, Day streak and Missed dailies.
- History tab (`js/history.js` pure logic, `js/history-ui.js`, `css/history.css`): dated rows newest first by day, a
  game filter, Before history. Days from og.link.v1 `stamps`, `pages`, `own`, `looks`, `open`, `fs`, the Link Book's
  `f`, og.stats.v1 `best[level].at` (new: written on a new best on a win) and two new og.link.v1 fields:
  `hx` (Town builds and stages, Tour all done, 7-day streak, late win, free stage, festival, early buy; 300 kept) and
  `hm` (Pennies earned 50-10000 and spent 50-5000). Migration on the first read: milestones already passed are 'b'
  (Before history), the old 40-line log's builds copy into `hx` with their day; stamps, Pennies and items untouched.
- Dark mode: the Passport's gold notes, History and the card follow the theme (Town stays light only).
- Tests: `tests/logic-history.test.js` (old save migrated with nothing lost, run twice, new days, bad fields, the
  timeline and filter, pages), `tests/e2e-history.js` (chip -> stamp book on screen at 320 x 568, hub bars, History,
  Town -> History, Klondike win card with spend line; 390 / 320, light / dark, 0 outside requests);
  `tests/e2e-link10.js` now expects 4 tabs. The card waits until a big-win moment (`js/bigwin.js`) has gone, so it
  is never under that tap; `tests/e2e-bigwin.js` waits for the Big win row, since an earlier win's card may be up.
## v1.256.0

- Sea Battle vs computer (it_f2c60137): New game has Play against (A friend, default; The computer) and three
  levels, Easy / Fair / Sharp, each a casual player with habits (`games/seabattle/seabattle-bot.js`, pure, node
  tested). Classic shots only (Classic + 5 × 5, all four turn rules; Special greyed out). The computer hides a random
  legal fleet on Ready, thinks 0.65-1.5 s a shot, sees only what a person would. No cover between turns. New
  screen part `seabattle-ui-cpu.js`. `cfg.cpu` (save v4 unchanged). Stats sums `cpuEasy`/`cpuEasyWin`, Fair, Sharp.
- `tools/seabattle-sim.js`: 1000 games, 10 × 10, casual person firing first wins 76% vs Easy (65.9 shots),
  51% vs Fair (54.7), 32% vs Sharp (47.2). New `tests/logic-seabattle-bot.test.js`, `tests/e2e-seabattle-cpu.js`.

## v1.255.1

- Pip Swap retunes, set by `tools/pipswap-sim.js` (it_cec8182a): level 7 (id 9, Spool it) also asks a 2 x 2 felt
  goal, 16 moves (casual bot 94.6% -> 88.6%); level 81 (First thread) has 3 lint, 7 moves (human bot 96.4% -> 92.4%,
  casual 86.6% -> 74.2%).
- Pip Rails Night (B) maps ask their own numbers on 17 quests (`R.QUESTS_B`, `logic/quests.js`), so the casual bot
  meets each about as often as on Day. The Quests list shows the side picked and ticks Night games (record keyed by
  world). Logic and e2e tests (`tests/logic-piprails-quests.test.js`, `tests/e2e-piprails-quests.js`).

## v1.255.0

- Bug Path Pantry Raid (it_59b9561b; design `offline-apps-design/new-ideas/pantry-raid/`): no must-take towers. Map 31
  had `world: 3`, so the Kitchen's Tack and Pepper were pinned to its loadout; it now has `freeKit: 1` and
  `BP.kitWorld(31)` is 0 for every loadout caller (kitOf, required, Fill gaps). Stages unchanged.
- 5 Pantry challenges (data/pantry.js `PANTRY_CH`, logic/pantry.js `pchApply`): Rush Hour (bugs x1.3 speed, goal 14),
  Small Shelf (max 7 towers, 14), Thin Purse (half gold, 13), One Jar (1 tower kind, 9), Boss Rush (a boss every 2
  waves, 14). A Run list on the Pantry loadout; each has its own best and runs in `og.bugpath.pantry.v1` `ch`, and a jar
  (a look on the Pantry card) once its goal is held. No Crumbs, no Pennies, no power.
- Casual bot (tools/bugpath-pantry-sim.js `PCH=<id>`, 100 runs, full tree) goal held: 91 / 85 / 72 / 43 / 20 percent.

## v1.254.0

- Big-win moment (it_f40721de; design offline-apps-design/new-ideas/big-win): new shared `js/bigwin.js` +
  `css/bigwin.css` (`BigWin.show({ title, sub, art, stars, calm })`): a ~1.9 s card over the win panel (springs in,
  gold rays, a crown or 3 stars pop, FX confetti over it), tap / Esc / Enter / Space skips (the tap never reaches a
  button under it), reduced motion or Pip Climb Speed Off: no movement, Effects off: none; aria-hidden (the panel says
  it). Pip Climb (`ui/over.js`): every run won ('Run won!', 'New best!' at a level not won before, 'Deep win!'), not
  the Echo Tower; boss beats keep 'Boss down!'. Pip Parade (`ui-end.js`): a world's boss won the first time ('World N
  cleared!') and a stage's first 3 stars. Both pages now load `js/link-ui.js` + `js/link-toast.js` + `css/rewards.css`,
  so the shared 5.1 'Big win! A free Town stage' toast shows there. No change to rewards or balance. New
  `tests/e2e-bigwin.js` (390 / 320, Pip Parade light + dark).

## v1.253.1

- Renames (it_6fdd33d5): Minesweeper is now **Mine Sweep** and FreeCell is now **Free Cells** wherever a player
  sees them (menu cards, Explore, Stats, Passport and Collection tasks, page title and h1, share text). Ids
  (`tiptoe`, `suitsort`), URLs and save keys are unchanged. Search still finds `minesweeper` and `freecell`;
  `tools/changelog-tag.js` takes the old names as aliases. Older What's new lines keep the old words.
- Pip Rows setup: the three mode boxes are now one slim switch on top (At a table / Vs computer / Pass phone,
  44 px taps, `#pick-*` ids kept); only the picked mode's box shows. Start moves from 853 px to 388 px down at
  390 x 844. Screenshots: `offline-apps-design/new-ideas/rows/banner/`.

## v1.253.0

- Sound effects (it_98bd6236; mock in `offline-apps-design/new-ideas/sound/`): new `js/sfx.js`, made by code with the
  Web Audio API (oscillators, one noise buffer, gain envelopes, a compressor). No audio files, no library, 9 KB.
  `SFX.play(name, { delay, combo })` never throws; false when off, hidden, not yet unlocked, rate-limited or unknown.
  Sounds: tap, error, coin, win, lose, clear, flip, place, match (combo 1-5 up a pentatonic scale), dice, hit, crit,
  block, shoot, squish. Busy ones are rate-limited (shoot 90 ms, squish 60, hit 50, place/flip 40, dice 120).
- Setting `og.sfx.v1` `{ on, vol }`, on by default at 0.7. Configuration: Sound effects switch and Volume slider
  (`data-sfx-toggle`, `data-sfx-vol`, 44 px). No AudioContext until the first tap or key with sound on, none at all
  while off; suspended while the page is hidden; `navigator.audioSession.type = 'ambient'` (iPhone silent switch).
  The 'oglink' event with coins plays the coin.
- Wired: Pip Climb (dice roll and re-roll, hit / crit at 20+, block, win / lose once), Bug Path (tower shot, bug
  squish, wave held, stage won), Pip Swap (each cascade step a note higher, win), Pip Parade (hit, crit on a big hit,
  win in all three modes), Sudoku (place, wrong digit and refused entry, win), Klondike (stock flip, place, face-up
  flip, win). `js/sfx.js` loads on Home and those 6 pages and is precached with the shell.
- Tests: `tests/logic-sfx.test.js` (switch persists, off = no AudioContext and no audio calls, no AudioContext in the
  browser, hidden page, rate limit, Penny coin, size), `tests/e2e-sfx.js` (Configuration at 390 / 320, light / dark,
  saved; off in a game; each game starts sound on its first tap; a Bug Path wave; Klondike stock; no errors, no
  outside requests).

## v1.252.0

- First-visit welcome (it_627496f3): a new player (no localStorage key but theme, Effects and `og.welcome.v1`) gets one
  full-screen question, "What do you like?" (the 8 Explore profiles, plus Skip), then the first 4 games of that
  profile not on Home, each with + Home and Play, then Go to Home. Shown once (`og.welcome.v1` open / wait / done; a
  closed tab shows it again; a first visit to a deep link waits for plain Home). Existing players never see it.
  Configuration › Welcome › Show the welcome again replays it. Files: `js/menu/welcome.js` (pure, node-tested),
  `js/menu/welcome-ui.js`, `js/menu/welcome-fx.js` (dot burst), `css/welcome.css`; loads before `js/menu/draw.js`,
  Home redrawn by a hashchange event (draw.js unchanged). Off under `navigator.webdriver` unless open, so other
  suites see plain Home. New `tests/logic-welcome.test.js`, `tests/e2e-welcome.js` (390 x 844 and 320 x 568, light
  and dark, fit, 44 px, 12 px, offline, no outside requests).

## v1.251.6

- Bug Path tap freeze (it_93268cb3): the HUD writes only changed values and reads no layout each frame (page
  background `clientWidth` and the page foot now update on resize). The live bugs-left list updates at most 4 times a
  second and never while a finger is down; its Hide button is never rebuilt; no kill coins appear under a finger. A
  quiet busy wave went from 333 to 30 DOM changes a second.
- Live bug counter switch in the pause menu (`og.bugpath.settings` `live`, on by default). Off: the bugs-left list
  shows between waves only.
- `tests/e2e-bugpath-taps.js` measures tap-to-response, DOM churn and the switch.

## v1.251.5

- Tap floor at 44 px (it_e5dea6d5; critic 2026-12-29 UX 4): Pip Defenders library tabs (were 38 px), Pip Parade
  errand buttons (36 px) and the 568 x 320 world row and Start (40 px), Pip Climb Clear a foe die (32 px), Bug Path
  tower filter chips (34-36 px). `tests/e2e-smallscreen.js` measures them.

## v1.251.1

- Tests (it_a1602d7a; critic 2026-12-29, CTO point 3): every e2e suite green on main again, a smoke e2e for every
  page, and a release gate. `tests/TESTING.md` rewritten.
- New `tests/e2e-smoke.js`: every page (Home, Passport, Stats, Town, What's new, Credits and each game in the app's own
  list, `MenuParts.GAMES`) at 390 x 664 and 320 x 568, light, and dark unless the page is light only. Fails on a
  console error, an uncaught error, a failed or 400+ request, or a request off 127.0.0.1. 224 loads, about 35 s.
- New `tools/release-check.js`: the logic suite, then the smoke e2e; exit 0 only when both pass.
- App fixes: `.no-zoom` on the boards of Pip Atlas, Pip Hatchery, Pip Rows and Pip Porch (issue #2); the shared top
  bar keeps 44 px buttons on short phones (v1.251.0 had 40); Pip Atlas and Pip Hatchery header buttons were 48 px
  (Exit sat lower than in every other game); Pip Climb's class won mark clears the name at 12 px; Bug Path's 320 tower
  card hides its aim heading (the row keeps its aria-label) to fit its 186 x 188 budget; Pip Parade: slot names,
  TRICK and the Home buttons fit with 12 px text.
- Stale tests updated: Stats checks open `stats/#stats-<id>` (v1.211.0); Continue shows 2 rows + "N more" (v1.204.0);
  Pip Town lots and light-only pages are read from the app, not listed; Kite Coast is the 5th locked world; races
  fixed in e2e-link (Passport scripts), e2e-pipswirl (live line), e2e-bugpath-taps (first-open caching since
  v1.250.0); the Pip Parade clash check clips boxes to their scroll area.

## v1.251.0

- Small screens (it_ae54d292; critic 2026-12-29, UX points 1, 2 and 4). Design and mock:
  `offline-apps-design/new-ideas/small-screen/`.
- Fit: on 320 x 568 and 390 x 664 the board and the keys for every move fit with no scroll in every grid and keypad
  game (Sudoku, CalcuDoku, Futoshiki, Skyscrapers, Codewords, Nonogram, Word, Word Hunt, Middle Letter, Letter Sums,
  Hidden Sums, Target Sums, Angle Hunt, Bar Models, Fraction Pieces, Shape Area, Dot Lanes, Five Moves). Under
  700 px tall the top bar is tighter; Codewords hides the number key strip and the letter guide and sizes the grid by
  the height; Hidden Sums, Letter Sums and the 4 maths games keep their pad in a bottom `.key-dock` (sticky) while a
  tall sum scrolls. Codewords' number key is 9 a row at 320 (keys 30 px+, were 23 px).
- More sheet (`js/more.js`, styles in `css/common.css`): at most 4 buttons under a board, More last. A page marks a
  button `data-more="<slot>"` and the row `data-more-row`; the button is moved into one shared bottom sheet, in the
  same order everywhere (New, Restart, Daily, Enter #, Random, Share, the game's options, Learn, Effects). 30 games.
  Esc, the dim area or Close shut it; a toggle keeps it open; focus stays inside and goes back to More.
  Chess, Chinese Chess and Gomoku give the View row's height back to the board (`--keep`).
- Text floor: tokens `--fs-min` (12 px), `--fs-sm`, `--fs-play` (14 px) in `css/common.css`; 438 sizes under 12 px
  became `var(--fs-min)` (Passport's weekly trail "+10" was 9 px). `tests/logic-fontfloor.test.js` fails on a new
  one; SVG text in user units opts out with `/* fs-ok: why */` (15 lines).
- Pip Rails: "New game" no longer wraps at 320.
- Tests: `tests/e2e-smallscreen.js` (keys on screen at both sizes, More sheet light and dark, 371 checks);
  `tests/e2e-more.js` lets older suites click a moved button by id (it opens and closes the sheet).

## v1.250.0

- Service worker: delta updates and lazy games (it_7adb488c; critic 2026-12-29, CTO points 1 and 2).
- `tools/sw-files.js` (run at release) writes `sw-files.json`: hash (16 hex of SHA-256), size, games and gzip size of
  each precached file. `sw-plan.js` is the worker's pure plan (node tested, `tests/logic-sw.test.js`).
- Install copies each file whose hash did not change from the old cache (it hashes the cached bytes) and downloads
  only the rest; the old cache stays until the new one is complete. A stale manifest is never trusted.
- `./x/` and `./x/index.html` are one entry and one download (59 doubles gone); the fetch handler maps `/x/` to
  `/x/index.html`. Runtime caching keeps a known file only when its bytes match the manifest.
- First install = shell (110 files) + My games; other games are cached when first opened (`CACHE_GAMES` from
  `js/app.js`); a game page goes in after its files. Offline, a game never opened goes to `offline.html`.
- Configuration > Offline: "Make all games work offline" (`js/offline-ui.js`, `css/offline.css`), with a progress bar
  and the gzip size of the rest; later updates keep every game. The Configuration sheet scrolls on short phones.
- Measured (`tests/e2e-sw-delta.js`, local server with ETag): a one-file update was 776 downloads, 3858 KB gzip;
  now 4 downloads (sw.js, sw-plan.js, sw-files.json, the file), 31 KB gzip. First install was 3858 KB gzip; now
  1099 KB gzip (shell 469 KB + default My games 596 KB, Pip Climb most of it).

## v1.249.0

- Pip Porch v2 (it_0e2e8f07; design note, static and animated mocks in `offline-apps-design/new-ideas/porch/v2/`).
- Cards 186 to 601: each card is `[text, tags, category]`, ids unchanged. Per level Family 133-135, Adults 197-207
  (Soft Family 112-119). New Adults categories Love & Romance and Intimacy (tasteful, never graphic); many cultures.
- Categories picker in setup (13, opt-out, saved in `og.porch.v1` `set.off`); a level with under 20 / 20 / 12 cards on
  takes back safe topics (Fun, Everyday, Childhood, Dreams, Culture) that are off, and says so.
- Play style for Pass the phone: Group (one reads, everyone answers round the table, the reader last unless the card is
  about them; then the next reader) or Pairs. Group for 3+ until picked. Group-only Wilds; Pairs-only Swap and Both answer.
  Tests: `logic-porch` (categories, Family never Adults, Group order), `e2e-porch` (picker, Group, 390/320 light and dark).

## v1.248.0

- Chess puzzles (it_20467ad7; design, mocks and shots in `offline-apps-design/new-ideas/chess-puzzles/`).
- New page `games/chess/puzzles.html`, opened from the New game box's third choice, Puzzles: a daily puzzle with a
  streak, Mate in 1 / 2 / 3 / 4-5 and Stop the mate, tiles, hints (the piece lights up), Retry, Show answer, stars, a
  promotion box, wrong moves shaken and answered by the computer, then taken back.
- 230 puzzles (m1 48, m2 60, m3 48, m4-5 30, Stop the mate 44), every one proved by our own solver
  (`chess-mate.js`, stalemate never counts): 81 from our computer's own games (`tools/chess-mine.js`), 149 positions
  from a slice of the Lichess puzzle database (CC0, credits). Build: `tools/chess-puzzles.js`.
- The user's notes on Chinese Chess puzzles, fixed up front: Mate in 1 has 14 kinds of mate (`ChessMate.pattern`),
  at most 4 of a kind, never the same kind twice in a row, named on the solved card; the list's Back opens the Chess
  New game box (`games/chess/?new`), plus a "Play a game of Chess" row.
- Stats `chess-puzzle` (a solved puzzle stamps Chess and counts as a play day), Weekly Tour task t6.
  Tests `logic-chess-puzzles` (re-proves every puzzle, the pattern mix), `e2e-chess-puzzles`.

## v1.247.0

- Explore games (it_016154f2; design, static and animated mocks and build shots in `offline-apps-design/new-ideas/explore/`).
- New home view `#explore`: an Explore games button next to All games and a menu row. 8 profiles, each a fixed, ranked list
  of 15 games with a why line (`js/menu/explore-data.js`, data only). Shows the first 4 not in My games
  (`js/menu/explore.js`, pure), with Add and Play (`js/menu/explore-ui.js`, `css/explore.css`). Last profile in `og.explore.v1`.
- Tests `logic-explore` (15 real ids a list, no dupes, Home filter, top-4 order, precache), `e2e-explore` (390/320,
  light/dark: open, pick, filter, add refresh, few/all notes, remembered, menu, 0 outside requests).

## v1.246.1

- Chinese Chess puzzles fix (it_2e2c0bd5, user report). Mate in 1 was mostly chariot slides (18 of 36). Now each mate
  kind (`X.matePattern`: piece, move shape, discovered or double check) has at most 4 puzzles and each mating piece at
  most 9; near-copies (same kind and key move) are gone. 25 kept (ids kept), 11 new from our own games, each proved
  (`tools/xiangqi-mine.js --m1`, `tools/xiangqi-m1-mix.js`). Chariot 9, horse 9, cannon 9, soldier 9. Daily unchanged.
- The puzzle list's header button is Back (Esc and the phone's back too): to the Chinese Chess page with the New
  game box open (`?new`). Tests: the mix test in `logic-xiangqi-puzzles`, Back in `e2e-xiangqi-puzzles`.

## v1.246.0

- Chinese Chess puzzles (it_efce271e; design, mocks and shots in `offline-apps-design/new-ideas/xiangqi-puzzles/`).
- New page `games/xiangqi/puzzles.html`, opened from the New game box's third mode, Puzzles: a daily puzzle with a streak,
  Mate in 1 / 2 / 3 / 4-5 and Defend, tiles, hints, Retry, Show answer, stars, wrong moves answered by the computer.
- 186 puzzles, every one proved by our own solver (`xiangqi-mate.js`): 160 from our computer's own games
  (`tools/xiangqi-mine.js`), 26 from wukong-xiangqi positions (MIT, credits). Build: `tools/xiangqi-puzzles.js`.
- Stats `xiangqi-puzzle` (a solved puzzle stamps Chinese Chess and counts as a play day), Weekly Tour task t5.
  Tests `logic-xiangqi-puzzles` (re-proves every puzzle), `e2e-xiangqi-puzzles`.

## v1.244.0

- Sudoku Learn (it_dabeaf1f; design, static and animated mocks in `offline-apps-design/new-ideas/sudoku-tutorial/`).
- 27 lessons in 6 chapters (Show, Try it, Check, Practice, A real puzzle). A Learn button next to Challenge; progress in
  `og.sudoku.learn` (marks: tried, star after 3 practice). No Pennies, no Stats.
- New stepper `games/sudoku/sudoku-steps.js`: the grader's tricks returning the move, plus last cell, pointing/claiming,
  skyscraper/kite, W-Wing, empty rectangle, unique rectangle (type 1) and the Phistomefel ring. Gives the grader's grade on
  all 1200 list puzzles (`grader.js` unchanged).
- Lesson positions made by `tools/sudoku-tutorial/build.js` into `games/sudoku/data/lesson-grids.js`, words in
  `data/lesson-text.js`; checked by `tests/logic-sudoku-learn.test.js`. UI: `sudoku-learn-board.js`, `-list.js`,
  `-lesson.js`, `sudoku-learn.css`.
- Next trick hint (`sudoku-trick-ui.js`): free, counts as Assist (`extra.tricks`). Off in a daily, Challenge and Cross.
- Passport: Chalk board paper (learn 10 tricks), a new Cross route (every chapter 4 trick tried).

## v1.243.1

- Pip Climb Warrior vs threats (it_ea29772a): Deep Rage (`w-max`) also gives 1 more Fury for each foe hit of
  `D.FURY_BIG_AT` (5) or more past your block, on threat runs only (`furyThr`, `logic/turn.js`). No-threat runs unchanged.

## v1.233.0

- Linked games Phase 7, gated modes (it_ade46087; notes, mocks in `offline-apps-design/linked-games/phase7/`).
- Chess Shuffled start: gated (5 wins vs the computer). Sudoku Cross: new (diagonals, C- codes, `games/sudoku/sudoku-cross.js`).
  Nonogram Pip pack: new (10 pictures, P codes, `games/nonogram/pip-pack.js`). Each opens in its own game; links and Pennies sooner.
- Collection: a Gated modes block under Modes (early modes now "Early modes"). New `js/mode-gate.js`, `js/collect-art7.js`;
  tests `logic-link7`, `e2e-link7`.

## v1.228.0

- Linked games Phase 4 (it_c404e3d1; notes, static and animated mocks in `offline-apps-design/linked-games/phase4/`).
- Pip Town (`town/`, light only): a lot for every game, Build 30 with its stamp, Light up 40 after 5 play days, Flag 60 after 12. Home card.
- The Pip avatar: 6 hats, 5 coats, 5 badges. 4 in the shop, 12 earned in other games (play days, dailies, stamps, a full page, the Banner Realms keepsake). Looks only.
- Missed dailies: 3 Pennies, 1 a day, a day in the last 7, in Sudoku, CalcuDoku, Futoshiki, Skyscrapers and Target Sums. A late stick, no daily tick.
- New `js/link-town.js`, `js/town-art.js`, `js/town-ui.js`, `js/menu/town-card.js`, `js/passport-late.js`, `js/link-late.js`; tests `logic-link4`, `e2e-link4`.

## v1.227.0

- Linked games Phase 3 (it_dbec24a6; notes, static and animated mocks in `offline-apps-design/linked-games/phase3/`).
- Hub part 2 `js/link-week.js` (pure; `OGLink._p` hooks in `js/link.js` `clean`, `note`): `og.link.v1` gains `tour`, `streak`, `hint`, `t.hbuy`. Weekly Tour (`D.TOUR`, 32 tasks, 4 a page; 5 a week from the ISO week key; +2 each, +10 all 5, outside the cap; `reroll` 4 once a week), day streak (any win or `end`; +5 each 7th day, in the cap; `buyFreeze` 8, hold 2, used at the next win), Pip hints (`buyHint` 2, 3 a day, hold 9; `useHint`), `setOn` pauses the streak.
- Passport: Weekly Tour card (trail, tasks with Go and swap), Day streak card (count, last 7 days, freezes, Freeze 8), shop tile Pip hint, log rows, How it works lines (`js/passport-week.js`, `css/passport-week.css`). Toast "Tour task done: +2" on the `js/link-toast.js` pages.
- Sudoku, CalcuDoku, Futoshiki, Skyscrapers: Pip hint button (`js/link-hint.js`, `css/link-hint.css`; `tools/latin-pages.js` updated and now matches the pages again: link scripts, `no-zoom`). Not in a daily or Challenge, hidden when off. Sudoku: a hint turns Assist on for the game, `extra.hints`; Latin: level `s<n>-h` (Stats "Pip hint" column), `extra.hints`. Stats sums "Pip hints used".
- Every page with `js/link.js` loads `js/link-week.js`. What's new entry; posters: Sudoku feature poster `sudoku-v1.227.0`.
- Tests: `logic-link3` (week keys, pick, ticks, near misses, re-roll, streak, freeze, off pause, hints, clean, page tags), `e2e-link3` at 390 and 320; `logic-link` counts Phase 1 pays apart from Tour pays.

## v1.226.0

- Linked games Phase 2 (it_dcf3e081; design `offline-apps-design/linked-games/DESIGN.md` section 4, mock and shots in `offline-apps-design/linked-games/phase2/`). The user's only-way links: some things open ONLY with a task in another game.
- Hub (`js/link.js`, `js/link-data.js`): `og.link.v1` gains `open` (opens other games read), `looks`, `marks`, `rails`, `prog.carpark`, `t.trade`. `OGLink.note` opens, on a won record: Short Temper (Medium or Hard win in Chess, Chinese Chess, Animal Chess, Gomoku), Steady Draw (Word in 4 guesses or fewer), Late Bloom (any 10 x 10 Nonogram picture), Marked Deck (a clean Sudoku Challenge), Last Grudge (5 different Car Park levels, Medium or harder; Car Park passes `link: lv.id`), Tally (Hard Target Sums), Ruler (P6 or Challenge Angle Hunt or Shape Area). `OGLink.mark` via `Stats.link(game, key)`: Pip Rails solo quests a world (prizes at 2 / 4 / 8: Pennies, stickers, KL Sentral frame, Spark Well, Spare Key; all 40: +25, Rail Pass), milestones once each (Pip Swap and Pip Parade bosses +3, a Bug Path world +5, a Pip Climb class +3), Pip Farm's Trade row 2 Pennies once a day. One-time pays are outside the 20 a day cap. Switch off: nothing new opens; what is open stays.
- Pip Climb: 6 linked pacts, one a class (`M.LINKED`, Pacts tab "Linked pacts" panel, sheet "Unlock: ..." with Go to the game; `M.linkSync` copies opens into `st.ach` so they stay): Short Temper (Warrior: Fury 2 at the start, Fury -1 after every foe move; the design's "-1 when a move misses you" barely cost anything, Sword full L3 97), Steady Draw (Archer: Aim die +1, 1 re-roll less a fight), Spark Well (Mage: 1st spell a turn -1 mana, Ward -2 Aura), Last Grudge (Guardian: Spite Strike 3 a Grudge, Grudge max -3), Late Bloom (Druid: boosts +1 use, Grove shut on turn 1), Marked Deck (Magician: High Card plays as One Pair, max health -3). Two design names clashed in game (Bitter End is a foe trait, Long Shape a Druid box): renamed Last Grudge and Late Bloom. Five of a Kind, Barbs 50%, Sidestep unchanged. KR sims in `offline-apps-design/linked-games/phase2/SIMS.md`.
- Sudoku: Challenge button (`Sudoku.challengeDeal`, `challengeState`): a Master or Extreme list puzzle freshly shuffled, no code, Assist off and locked, Mistakes n of 2, a 3rd mistake ends the try (saved, so a reload does not reset it), leaving it loses it, the next try is a new deal. A clean win records `extra.challenge: true`.
- Bug Path: Common row 11 "Pen Pals" (110 crumbs, pick 1 of 3): Tally (+4 gold a wave with no life lost), Ruler (towers next to a road bend: range +0.1), Spare Key (the first bug through in a stage bites 0). A box stays locked (dashed, its task) until the Passport opens it (`save.link`). Challenges never use Common rows: unchanged.
- Passport: Linked unlocks (9 rows, task and progress or Open since, Go), Keepsakes, Pip Rails quests n of 40; Rewards and log rows for opens, keepsakes and milestones. The open toast ("Short Temper is open", Open) on the task games' pages. Pip Farm: the Pip Passport row (hidden while Linked games is off; pips back if the Passport pays nothing).
- Tests: `logic-link2` (every open and near miss, Car Park distinct levels, once and switch off, Rails prizes, milestones, Trade row, strict save, Sudoku Challenge deal and rules, the 6 pacts locked and what each does), `e2e-link2` at 390 and 320; `logic-bugpath`, `logic-dicesig`, `logic-pipfarm-trade` updated.

## v1.225.1

- Save backup and restore (iPhone: each Add to Home Screen icon has its own storage, so the new Pip Games icon started empty). ☰ > Configuration > Saves: Back up saves, Restore saves, help line "Moving to a new icon or phone? Back up here, then restore in the new one."
- Rules (`js/backup.js`, pure): every `og.` localStorage key (not our own `og.backup.*`) into `{ app: 'pip-games', format: 1, version, date, n, sum, keys }`; FNV-1a checksum over sorted keys and values; code text `PG1.` + base64 of the JSON, or `PG1z.` + base64 deflate-raw where CompressionStream exists. Check: app, format, only `og.` keys, string values, count and checksum. Replace all writes an undo copy (`og.backup.undo.v1`) first, then swaps every save; a full phone puts the old saves back; Undo restore; the undo copy goes after 7 days. No IndexedDB in the app.
- Screens (`js/backup-ui.js`, `css/backup.css`, `#bk-sheet`): Back up shows the games and save count, Share file (navigator.share with a File) or Download file, Copy code (clipboard, else select), the code box; Restore: Pick file or paste the code, the summary ("Pip Climb, Pip Swap, ... · 214 saves · backed up 27 Dec 2026"), Replace all / Cancel, then reload with a "Saves restored" toast and Undo. Nothing leaves the phone.
- Tests: `logic-backup` (round trip file / plain / packed, base64, checksum, unknown keys, replace + undo, full phone, 7-day tidy), `e2e-backup` (390 and 320: back up, wipe, restore from code and from file, saves back, undo, bad code, 0 outside requests).

## v1.225.0

- Pip Rails: Solo progress on the world chooser, like Pip Swap's world cards. In Solo each world card has a block: Quests as 8 segments and n/8 (the list still opens from "Solo quests on this world"), map A (Day) and B (Night) with the best Solo score and its band (6 pips, that map's own bands), Solo games on the world, and a gold crown and rim at 8/8. The Day / Night buttons show that map's best. Logic `logic/progress.js` (`R.soloRec`, `R.soloAdd`, `R.bandOf`, `R.worldProgress`), UI `ui/progress.js`, `css/progress.css`.
- New save `og.piprails.solo.v1` `{ v: 1, maps: { mapId: { n, best } } }`: a finished Solo game counts on its map from this version on. Older saves kept no score a map (only one Solo best overall), so a world with quests done but no games kept shows "-" and "Best scores and games count from now on". Mock and before/after shots at 390, 320 and 844: `offline-apps-design/rails-progress/`.
- Tests: logic-piprails-progress (record, bands per map, world sums, crown, old saves); e2e-piprails-progress at 390/320/844 (Player hides it, fresh, old save, a Night game by the real round-end path, the Night button, screen reader words, crown, fits); e2e-piprails-quests reads the count from the block. Poster piprails-v1.225.0.

## v1.224.0

- Bug Path: world progress at a glance, Pip Swap style (user: see how much of each world is done: stages, stars, Swarm, challenges, a crown). Mock and before/after shots at 390 and 320: `offline-apps-design/bugpath-progress/`. Light only.
- `BugPath.worldProgress(save, world)` (`games/bugpath/progress.js`, no DOM): stages won, stars, Swarm (stages won with 1+ marks, open after stage 5), marks, challenges won (silver or gold) and gold; `done` = every star, Swarm won on every stage, every challenge gold. All read from what the save already keeps (`best`, `mk`, `chal`): nothing new is saved, so old saves show their progress at once.
- World cards (`ui/progress.js`, `css/progress.css`): Stages, Swarm and Challenges rows, a bar of 5 segments each (Swarm and Challenges by stage; challenge segments silver or gold) with n/5; "win stage 5" while Swarm is shut; a gold crown and gold edge when done; the card's label says it all. World map: a green tick on each won stage, the star pill only under won stages (gold stars, outlines still to get); chips for stages and challenges won beside the marks chip.
- Tests: logic-bugpath-progress (blank, old save, Swarm shut/open, silver vs gold, crown); e2e-bugpath-progress at 390 and 320 (rows, counts, crown, ticks, pills, no side-scroll, offline).

## v1.223.0

- Linked games Phase 1 (user: "make most games related to each other"; rulings: one coin Pip Penny, Phase 1 = Passport + Rewards box + Maths dailies -> Snap / Spool, Claim on items, x only hides the card for now). Design, static and animated mocks, before/after shots: `offline-apps-design/linked-games/`.
- Hub (`js/link.js` pure logic, `js/link-data.js` tables, key `og.link.v1`): `js/stats.js` hands every `Stats.record` to `OGLink.note` (no game talks to another). First win of the day in a game +1, a daily +1 more, 3 dailies in one page +3, cap 20 a day; a first win ever: stamp +5; a full page +15 (on top of the cap). Clock set back pays nothing. Maths: the first daily of the day 1 Snap, the 3rd different Maths game 1 Spool (Rewards box `wait`); Claim posts to `og.mail.v1` boxes `pipswapsnap` / `pipswapspool` (a failed save takes the mail back). Shop: Snap 4, Spool 6, +3 Moves 5, 3 a day. Every page that loads `js/stats.js` now loads `js/mail.js`, `js/link-data.js`, `js/link.js` first (52 pages, script tags only).
- Home (`js/menu/rewards.js`, `js/link-ui.js`, `css/rewards.css`): coin chip left of Search with a red badge (items to claim only), a Passport row in ☰ with the same badge, the Rewards card under Continue (only when items wait; items Claim, Pennies and stamps Added, Claim all, newest first, 4 rows then + N more). x hides it for now (`OGLink.hide`): back with a new item or the next day; chip / ☰ open the Passport with Rewards at the top. Configuration: Linked games On / Off (Off hides chip, badge, row, card; nothing new comes in; you keep what you have).
- Passport (`passport/`, `js/passport-ui.js`, `css/passport.css`, app theme): balance and today's cap, a tab and stamp page a Home group (4 columns, daily day tags, a gold edge when full), Maths today, shop, log, How it works. A new stamp thumps in once (press, ink ring); reduced motion or Effects off: shown.
- Maths pages (`js/link-toast.js`): "+1 Snap for Pip Swap" toast with Open.
- Pip Swap (light only): items Snap and Spool (`items.js` rows with `place`, `canPlace`, `place`, `bossFirst`, `sv.bt`, `sv.iused`); tap one by the goals, then a plain button (blue dashed rings mark where it can go; Esc or a second tap stops). Not on a boss's first try. A placed one never counts to a Make order. The level card shows a bag row (+3 Moves, Snap, Spool, counts, New until first use). Opening Pip Swap claims what waits for it, then takes the mail ("From your Passport: 1 Snap and 1 Spool"). Pip Farm's +3 Moves mail is unchanged.
- Tests: `logic-link` (caps, stamps, pages, Maths Snap/Spool and same-day Spool, clock back, switch off, claim and failed post, auto-claim on Pip Swap open, x hide/reshow, shop, bad saves, the Stats hook, page tags), `logic-pipswap-items` (rows, place rules, Make orders, boss first try), `e2e-link` at 390 and 320 (Home chip, badge, card, x, Passport, toast, Claim, Pip Swap auto-claim and bag, placing, next-day reshow, switch off, 0 outside requests), `e2e-pipswap-items` bag check updated.

## v1.222.0

- Pip Rails: card history, Host only history, the Simpang cue, start areas (user: "every play mode needs a way to look back at the cards already flipped", "Host only view has lots of empty space", "Fork / Simpang card: the visual cue is easy to miss, especially in Host + Play", "the area around the starting stop and its +1 neighbours is often a dead zone"). Mock, audit, sims and shots `offline-apps-design/rails-history-starts/`.
- Card history (`R.history`, logic/rules.js; `ui/history.js`, `css/history.css`): a sheet keeps each round's cards in order (`S.past`, in the undo snapshots and the save; a bad one is dropped), a host too (`H.past`). Player, Flip + play and Solo: a row under the card with this round's cards (newest ringed, a fixed height so the map never moves) opens the Card history sheet, a round a row. Host only: "Cards so far, in order" under Flip, numbered, the newest biggest, earlier rounds below; the big card is a little smaller upright so it fits.
- Simpang: a dark banner with the Simpang card ("Simpang! Leave from any stop of your line: the ones with a Y"; Player: "Tap the next card"; Host only: "Everyone: ..."), the next card ringed in yellow on the host; on the map a pulsing yellow Y on each stop of the line a stretch may leave from (`U.forkStops`; no pulse under reduced motion).
- Start areas (`tools/piprails-starts.js` audit, `tools/piprails-startfix.js`, `tools/piprails-startpick.js`): every start of all 10 maps clears a bar (4+ stops one stretch away, 2+ real shapes and 4+ kinds there, 3+ shape cards with 2+ first moves, 7+ stops two links away, all 4 shapes within two links, 2.5+ second moves on average; Banner Realms B's start north of the Rimewall and a start on a bridge or stair end are held to the one-stretch part: they keep the map rule in play). Before: 24 of 40 starts fell short. Fixed with start moves and a few shape swaps (corners, landmarks, flyovers, rules unchanged); every map's `ver` +1, so a saved game on it shows the map was updated note. Shores B and Vale B bands +5 (careful bot mean 149 -> 156, 137 -> 143). Sims: 600 games, casual and careful bot, per map: pencil spread 0.8-5.1%, rule quests in play.
- Tests: logic-piprails-worlds "no dead start" on all 10 maps, saves on Malaysia ver 3; logic-piprails card history; e2e-piprails-history at 390/320/844 (every role, the sheet, Esc, Undo, reload, Simpang banners and Y badges, Flip on screen). Poster piprails-v1.222.0.

## v1.221.1

- Pip Swap: nothing reads as a hair on the screen (user: on a phone the How to play needle thread looked like a real hair and he tried to swipe it away). Background deco (`ui/core.js`): the loose 1.6 px red strand is a short 5 px red thread with white stitches; pins 2.6 px; How to play dims the deco to 45% (`body.on-how`, `pipswap.css`). Map (`ui/map-art.js`, `map.css`): drifting 2 px thread curls (Sewing Tin, Pincushion) are 5 px stitched snips; the swinging needle hangs on a 4 px stitched red thread (was 1 px grey); Tailor’s Bench wood grain 3 px at 7% (was 1 px at 12%); map pins 2.4 px. Light only. Before/after shots at 390 and 320: `offline-apps-design/pipswap-hair/`.

## v1.221.0

- Pip Farm: Tend adds 1 and farm props (user: "each tend should just increase the dice value instead of randomise", "Can we have some accessories added to the UI when we improve our upgrades on each level?"). Design, sims and shots `offline-apps-design/pipfarm-accessories/`.
- Tend (`PipFarm.chore(s, i, now)`, no rng): +1 on the plot's die, never a roll; pay at once, Tended +20% and the 12 s rest kept. A die Tend takes to 6 locks and is kept (gold lock, a 6 in the first 5 harvest rolls). Before Harvest Lv 1 nothing locks, so a Tended 6 starts again at 1 (3.5 a tap, as a roll paid). The die bumps, its new pips pop in gold and a +1 floats up; reduced motion: words only ("Tended 4 → 5"). How to play updated.
- Tuning (`tap-hour.js`, 200 farms a day, 2 open hours): idle unchanged; casual x1.39 / x1.25 / x1.32 and heavy x1.44 / x1.29 / x1.38 on days 1 / 7 / 30 (was x1.31-1.21-1.26 / x1.39-1.26-1.33). TEND_X 1.2 and the rest stay.
- Farm props (`pf-props.js` table, `ui/props.js`, `css/props.css`, SVG symbols in `index.html`): 26 things over all 9 shop rows (wheelbarrow, baskets to a full hand cart, soil sack to a blooming compost bin, rake and tool rack, bunting, horseshoe, clovers, gold horseshoe, crow-proof coat, second scarecrow, gate sign, stone wall, second barrel, windmill pump, a flag on the Barn). Levels only, no save field: old saves show theirs. Never on a plot, no taps taken, the buildings still take theirs. A buy pops the new thing once the farm is on screen and says "New on the farm: ..."; reduced motion: no pop.
- Tests: logic-pipfarm-props (4), logic-pipfarm-harvest Tend +1 and the 6 lock; e2e-pipfarm: Tend +1 and the gold lock at 390/320/844, props at low/mid/max at 390 and 320 (clear of plots, no tap, no sideways scroll), the pop, reduced motion. Pip Farm size cap 240 KB. Poster pipfarm-v1.221.0.

## v1.220.0

- Pip Rails: **See the whole map** (user: "add a way for us to see the actual map when we select World and A/B side"). On the world step, under Day / Night, a button opens a full-screen sheet with the world's real map (`U.drawMap`, the board's renderer), Day or Night (an A / B switch in the sheet, look only). Pinch or drag (the board's Zoom gestures, now `U.panZoom` in `ui/zoom.js`), + / - buttons, a mouse wheel; X, Esc, a tap outside or Back close it. `ui/preview.js`, `css/preview.css`.
- Pip Rails: Malaysia B was "left full of blue, right full of red" (user). It was the shape layout: 10 of the 11 Bunga Raya (red) were east of the middle and 8 of the 11 Wau (teal kites) west (A: 6 / 5 each). 4 shape swaps spread every shape (west 5-6 of 11, north 5-6). Banner Realms B had 9 of 11 Ketupat in the east: 4 swaps too. Both maps `ver: 2` (a game in progress on the old layout gets the "map was updated" note). Bot sim, 600 games: Malaysia B mean 156.3 -> 158.2, pencil spread 1.4% -> 0.8%; Banner Realms B 135.0 -> 138.1, 2.7% -> 2.4%; bands unchanged.
- Tests: logic-piprails-worlds "each shape is spread over both halves (3-8 of 11 on each side)" on all 10 maps (fails on the old B layouts); e2e-piprails-preview (open, both sides, zoom, close by X / Esc / Back, fits 390 / 320). `tools/piprails-sim.js` waits for a child's message to send before it exits (600-game runs printed nothing). Shots: `offline-apps-design/rails-map-preview/`.

## v1.219.0

- Pip Swap progress (user: "need a way for me to `restart this stage`, or `leave this stage` > go to stage selection", "hard to see if i completed that stage ... how many stars", "Easy: 10/10, Medium: 5/5, Hard: 3/5, (BossA), (BossB)", "if i have many moves left, it takes quite a while"). Mocks and shots: `offline-apps-design/pipswap-progress/`.
- Menu in play (`ui/menu.js`): a Menu button on the level line above the board; Resume, Restart level (asks; a fresh try through the same path as Again, `ui.again`; a boss keeps its fixed board and drops), Leave to the map (that world's map; the try stays saved for Go on with). Esc and a tap off the panel resume; focus stays in the panel.
- World cards (`ui/progress.js`, `progress.css`, `E.tierWon` in `ps-tiers.js`): Easy / Medium / Hard rows with a segment a level in the tier colours and won/total (green when full), Boss 1 / Boss 2 chips (plum and gold when beaten), the world's stars, a gold crown and edge when all 22 are won. Segment bars because they show which and how many at once and match the map's tier rings; the numbers give the exact count. Screen readers get it in words.
- Stage map: a won stage has a green tick and a pill of 3 stars under it (gold = got, outline = still to get), bosses too; open-not-won has neither; locked stays grey.
- Moves-left bonus: from the first finish step every step left shares what is left of 1.5 s (sped up, several steps a frame, fx scaled); a tap, Enter, Space or Esc lands it all and opens the panel at once. Same steps, same score. Reduced motion as before (lands at once).
- Tests: `tierWon` in logic-pipswap-tiers; e2e-pipswap: card counts and words, stage marks, Menu Restart / Leave at 390 and 320, boss restart same board, bonus 39 moves timing and skip with the full score; e2e-pipswap-tiers checks the star pill never sits on another stage.

## v1.218.1

- Gomoku, Chess, Chinese Chess (both looks): the board fills a tablet (user: "on iPad, chessboard can leverage entire width? a lot of padding left-right"). The 460 px cap and the 560 px `main` cap are gone; `--board` is the largest board that fits `100vw - 8px` (24px from 600 px wide) and `100dvh - --keep - safe areas` (Chinese Chess: x 0.9, the board is 10/9 tall). `--keep` is the bar, trays, status, buttons and View (and Pieces) rows: 231 / 291 / 341 px, +42 px with Face-to-face's top line. Phones keep the 300 / 296 px floor, so 390 and 320 are as before or bigger. 820 x 1180: 796 / 796 / 755 px (was 460); 1180 x 820: 589 / 529 / 431, with the buttons on screen (Chinese Chess scrolled before). The control rows grow to 560 px; chess coordinates scale with the board. Everything else on the board was already in % or cells.
- Gomoku: **Hints** On / Off switch (`role="switch"`) in New game and the ! sheet; Off shows no threat marks for either side in both modes (and no "to block", no threat words for screen readers). Default On, `og.gomoku.settings.hints`; an old `threat: 'off'` reads as Off. The sheet's Threats row is Mine | Both.
- Gomoku board gets `.no-zoom` (missed in v1.213.0; e2e-dice #2 boards now lists it).
- Tests: e2e-gomoku (Hints in both states, both modes, setup, saved, old save; tablet board size), e2e-chess and e2e-xiangqi (tablet board size at 820 x 1180, 1180 x 820, 768 x 1024, 1024 x 768; board >= 90% of min(width, free height), buttons on screen). e2e-chess "not in My games" looks in My games only (`#mine-list`), not the Recently updated strip. Shots: `offline-apps-design/ipad-board/`.

## v1.218.0

- Chinese Chess Modern board scenery: a meadow camp (lawn stripes, grass tufts, bushes, a full-width river with a plank bridge and reeds, two palace flags a side in team colours), night colours in dark mode, a short river shimmer and flag wave that stop under reduced motion. `games/xiangqi/xiangqi-scene.js` (the SVG, into the board's `.mod` group) and `xiangqi-scene.css`; `xiangqi-modern.css` board colours moved to the meadow. Traditional unchanged. Mocks: `offline-apps-design/xiangqi-modern/scenery/`. Tests: `tests/logic-xiangqi-scene.test.js` (every drawing 7+ from every point, out of the palaces), scenery checks in `tests/e2e-xiangqi.js` (Modern only, all 90 points on top, reduced motion still).
## v1.214.0

- Chinese Chess: Modern pieces and board, **Pieces: Traditional | Modern** in the New game box and in a row under the board, kept in `og.xiangqi.settings` as `look` ('trad' default, 'modern'). `games/xiangqi/xiangqi-art.js`: our own SVG units seen from above (one `<symbol>` sprite, inline styles on `--xu` / `--xd`), `parseLook`; `xiangqi-modern.css`: sand board, blue river band, tinted palaces, cream token with team ring, light and dark. Every disc holds both looks; CSS picks one, so effects, threat marks and trays work unchanged. How to play lists which unit is which piece. Mocks: `offline-apps-design/xiangqi-modern/`. Tests: `tests/logic-xiangqi-art.test.js`, Modern pass in `tests/e2e-xiangqi.js` (fake clock, 390 light and 320 dark); the e2e Stats check now opens `#stats-xiangqi` on the home page (v1.211.0 move).
## v1.208.0

- Pip Rails Solo quests: 8 a world (40), easy to hard, tuned with a casual sim bot; kept for good; world chooser shows Quests n / 8 and the list; the final score ticks met quests with a pop and a toast.
## v1.206.0

- Pip Rails: 4 worlds of our own on 8 x 12 maps, each with its own rule (arena runs, bridges with a toll, two gates, moving stairs fixed or random), own card names, art and score bands; Malaysia stays classic. New game in 3 steps: phone-role banner carousel (Player, Host + Play, Solo, Host only), world carousel, pencil. Flyover badges over the track; active line chip; live bonus panel; Player phone cards-left counts. Saves carry a map id; old saves load as Malaysia.
## v1.32.0

- Pip Climb weapon trees: one per starting weapon (16), a subtab row under each class tab of the Hero tree. A tree opens once that weapon was used in a run; its boxes only change runs with that weapon. Two branches each: tier 1, an exclusive pick of two (owning one shuts the other, shown "Taken: X"; respec frees it), a capstone that needs either.
- Class trees grow to 12 boxes (the v1.29.0 five, re-costed, plus seven): branch A the class skill, branch B health and kit, each with a pick of two and a capstone. Common tree unchanged.
- Wolf Tooth: "your weapon deals 6 or more". The Fire Sword counts the burn it adds plus its hits; the Grudge Mace and Shove Shield count (no longer a Guardian dud with them); a thrown Long Sword counts.
- Caps that trees change are per fight now (burn, Corrode, Thorns, mana); numbers live in `DiceMeta.WT`. `tools/dice-wsim.js` runs the balance matrix.

## v1.31.0

- Pip Climb is harder (every code: pre-alpha, codes now play the new rules). **Foe guard**: block a foe gets back at the start of each of its turns, drawn at the fight's start (fights 0 / 0-1 / 0-2 by floor, elites 0-1 / 0-2 / 1-3, bosses 0-1 / 1-2 / 1-2). The Crossbow goes through it. A small shield number by the foe's name.
- **Traits**: the floor sets which can show, the level how many (fight 0 / half 1 / 1 / 1 / 1 / 2 at L0-L5, elite 1 / 1 / 1 / 2 / 2 / 2, boss 1 boss trait plus 0 / 0 / 0 / 1 / 1 / 2). Floor 1 Dull, Swift, Greedy, Spiked; floor 2 Thick, Hungry, Grows, Hex Touch; floor 3 Sticky, Doubles, Sting, Bitter End. Boss traits: Rising Tide, Nettle Skin; Odd or Even, Call Help, Rage; Two Phase, Dice Thief. Small marks by the name; tap for the tip.
- **Herbs** (shared): any die, 2 a turn; the 1st heals half of it (round up; Herbs+ +1), the 2nd heals 1.
- Basics: camps heal 35% (was 40%), gold a fight 8 (was 10), an elite 20 (was 25). Guardian: Thorns up to 5 (was 4), Hit Back 3 a Grudge (was 2). Hero tree: Coin Purse 20 gold, Warm Fire +5, Guard Up 3, Lucky Roll 2 re-rolls, Up Again 50%; Spark Start 1 mana, Deep Well +1, Thick Aura +1, Old Grudge 1.
- Threats: Foe Guard (+1 guard a rank, 2 ranks, 1 point each), More Traits (+1 trait on every foe, 2 points). All threats: L5+20.
- Names checked: Last Gasp is Bitter End (a Magic card), Mirror Skin is Nettle Skin (a Diablo III rune).
- **Map art** (`games/dice/map-art.js`, 27.6 KB, Rough.js like `art.js`): each floor has its own stage drawn behind the map. Floor 1 Grassland -> Forest (log fort gate), floor 2 Oasis -> Desert (sand temple), floor 3 Ash -> Volcano (black fortress, lava glow). Drawn once a floor, fixed seeds, static, light only, no taps (pointer-events none); labels get a paper edge, paths a pale line; the door face hides once the boss room is reached.

## v1.29.0

- Pip Climb meta-progression (`games/dice/dice-meta.js`): Pips (fight 1, elite 2, boss 5, run won 10; x level 0.5-1.5; L5 +10% a threat point; round down; Zen none), shown on the run-end screen.
- Hero tree (opens with a run won): Common (Tough I-III, Coin Purse, Haggle, Warm Fire, Guard Up, Lucky Roll, Second Look, Up Again) and one per class: Warrior, Archer, Mage, Guardian (opens once played). Free respec. Stored in `og.dice.meta.v1`.
- Foe threats (after a level 5 win, level 5 runs only, L5+N): Hardy Foes, Sharp Teeth, Elite Guard, Stout Bosses, Cold Camps, Thin Purse, Tired Legs. Foe numbers only.
- Codes unchanged: no nodes and no threats play exactly as before; the tree re-roll, extra reward card and class artifact pick use their own seeded streams.

## v1.28.0

- **Pip Climb: the Guardian**, a fourth class. Opens when you win a run as the Mage. 28 health; starts with a shield or mace (locked first card), Shield, Taunt and Cleaver. Steel blue-grey icons. Guardian codes are G + weapon letter (RGT-, RGS-, RGM-, RGB-) and always play rules 3.
- **Grudge**: +1 for each foe hit that gets past your block, 10 at most, 0 each fight (a grey meter under your health). The Grudge Mace and Hit Back spend it; Get Even adds half of it and keeps it. Mute: no Grudge gained or spent that turn, and none from the Mute move.
- **Thorns**: each foe hit (blocked or not) costs the foe your Thorns; 4 at most; -1 at the end of each turn. A kill by Thorns stops the move.
- **Taunt** (kit, 1-3, rests 2 turns): a Guard, Roar, Brew or Hex becomes the foe's first attack (no status); Thorns +1.
- **Weapons**: Tower Shield (4-6: block the die, Thorns +1; comes with the Heavy Plate curse: attack cards -1 a hit), Spiked Shield (1-3: block, Thorns +2), Grudge Mace (2-6: the die + all Grudge), Shove Shield (1-3: block, then deal your block; half of it is used up). + after the floor 1 boss, ++ after floor 2.
- **Rewards**: Hide Coat, Hold Fast, Get Even, Herbs, Buckler; rare Hit Back, Bramble Wall, Unbreakable. Artifacts: Old Scar (class: Grudge 15, half carries over), Bark Plate (Thorns +1 a turn).
- Names checked against well-known games: Spite is Get Even, Retaliate is Hit Back, Bash Shield is Shove Shield, Iron Heart is Old Scar, the Iron Skin card is Hide Coat.
- Old codes play exactly as before (maps, foes and dice of every code are unchanged).

## v1.27.0

- **Pip Climb: Record stats** (a switch under the game, next to Effects; off by default). While on, each new run is kept on this phone: date, version, code, rules, class, weapon, level, how far you got, won or lost, what beat you, final health, gold, cards and artifacts; every reward, chest and camp offer and what you took (or nothing); each fight's foe, turns, health lost and cards played. Recording only reads the run: codes play the same, saves are unchanged. The last 500 runs are kept; a full storage drops the oldest quietly.
- **Stats page** (the Stats button): runs and win % by class, weapon and level; each card and artifact's times seen, pick % and win % of runs that took it (rows under 5 are grey); foes (fights, turns, health lost, deaths). A player name and a player filter tell merged data apart.
- **Export / Import**: Save file (a JSON file; on an iPhone home-screen app, the share sheet) or Copy (the same text). Import pastes text or picks a file and adds runs it does not have yet (each run has a random id). Clear stats asks first. Nothing is ever sent anywhere. `tools/dice-stats.js` prints the same tables from saved files.

## v1.26.0

- **Pip Climb: the Mage**, a third class. Opens when you win a run on level 2 or higher. 18 health; starts with a staff (locked first card), the Mana Well, Jolt, Ward and Sap. Purple icons.
- **Mana.** Dice in the **Mana Well** (any die, as many as you like a turn) add their number as mana. Mana shows under your health, stays between turns (15 at most) and is 0 at the start of each fight. **Spells** take no die: tap one to cast it, as often as your mana pays (Recast: once a turn). A spell you cannot cast is grey and says why. Cards that take dice (Herbs, Focus) still work.
- **Aura** (the Mage has no block): soaks up hits like block but stays between turns, 12 at most, 0 each fight; shown where Block shows, in a dashed purple box. Block a Mage would get from a shared card is half as much Aura.
- **Spells**: Jolt (3 mana: deal 3), Ward (4: +4 Aura), Sap (3: foe Weak 2 moves), Fireball (9: deal 6). Rewards: Cold Hand (3: the next attack hits once fewer, or a single hit 2 less), Frost Lance (5: deal 5), Arc (4: deal 2 twice), Barrier (5: +7 Aura), Focus (a die: the die +2 mana), Siphon (4: deal 3, heal 2), Herbs. Rare: Fireball, Mirror (4: the next hit goes back at the foe), Overload (all mana: deal 1.5× it), Recast (2: your last spell again, free). Every card has a +.
- **Staffs** (+ after the floor 1 boss, ++ after floor 2; Mage wins open them): **Oak** (always; each Mana Well die +1 mana; + a 6 gives 2 more, ++ 3 more), **Fire** (a Mage win; starts with Fireball, not Sap; Fireball also burns 2; + costs 5; ++ costs 5, burns 3), **Rune** (a Mage win on level 1+; Sap and Cold Hand last 1 longer; + they cost 2; ++ also 2 longer), **Storm** (a Mage win on level 2+; spells cost 1 less, with the curse **Blood Price**: 1 health a cast, never your last; + not on a turn a 6 went in the Mana Well; ++ a 4 or more).
- **Mage artifacts**: **Mana Pearl** (the Mage's rare one: up to 5 unused mana carries to the next fight; shows in place of a Wolf Tooth or a repeat), **Spell Ink** (first spell each fight 1 less), **Still Mind** (Aura up to 18).
- **New status: Mute** (one turn; a dashed chip, and "+ Mute" in the foe's move): the Warrior gets and uses no Fury, the Archer cannot Aim (a die aimed before is kept), the Mana Well gives half mana. Spider, Ghost, Orc, Dark Knight, Witch and Small Wyrm each have one Mute move, and every elite's first hit Mutes.
- **New artifact: Brace** (every class): when you end your turn, each unused die is 1 block for the foe's move (Mage: 1 Aura for every 2).
- **Codes: rules 3.** Mute and Brace are only in **new runs**: the page now makes Warrior and Archer codes with an **N** after the weapon (RSN-48213, R3AXN-48213); Mage codes (RMO-, RMF-, RMR-, RMS-) always play rules 3. A code without the N (R-, RS-, RAX-, ...) plays exactly as before: same map, foes, dice and offers.
- **Balance** (bot, 500 codes, level 0): spell costs were tuned up from the first design (Jolt 2→3, Ward 3→4, Fireball 6 for 10 → 9 for 6, Frost Lance 4→5, Arc 3→4, Siphon 3→4).
- `sw.js` `CACHE_VERSION` v1.26.0.

## v1.25.0

- **Pip Climb: slimmer type marks.** The wide strip with a shape box is now a thin 4 px coloured line down the card's left side (split in two for a two-type card), and the type shape is a small 12 px mark after the card name (orange spike Attack, blue shield Defense, grey ring Utility). Cards are back to about their v1.23 size at 320 and 390 px. High contrast: ink line and ink marks; the shapes tell the types apart.
- **Pip Climb Warrior: Long Sword reworked.** Takes 1–5. The die and the block add up to 5: put a 4 on it to deal 4 and block 1; a 5 deals 5 and blocks 0. A **1 always throws it**: deal 6 and dodge every hit this turn, then it is gone for the fight (no block on a throw; this was the + power, now every Long Sword has it). Long Sword+ adds up to 6, Long Sword++ to 7 (still takes 1–5). The card says "Deal 4, block 1" before you drop the die.
- **Pip Climb: your starting weapon is locked in.** It is always your first card: it cannot be moved in the Gear list (a lock shows), dropped, swapped or replaced. **It grows with you**: beat the floor 1 boss and it becomes + ("Sword+ !"), beat the floor 2 boss and it becomes ++. Camps no longer offer it. ++ forms: Sword deal +2; Dual Swords take 1–5; Long Sword adds up to 7; Fire Sword burns half +2; Short Bow three times, the die +1; Long Bow the same as +; Crossbow 3–6 and +1; Acid Bow +1 damage.
- **Pip Climb Warrior: Fury.** Each foe hit that gets past your block gives +1 Fury, up to 3 (a move that hits twice can give 2). Your next attack card (any card with the Attack type: the sword, Hammer, Bomb, Thorn Shield...) deals that much more, then Fury is 0. A "Fury +N" chip shows by your health and pops when it rises. It starts at 0 each fight. Codes with no weapon letter (R-48213, rules 1) have no Fury.
- **Pip Climb: one rare artifact per class.** **Battle Drum** (Warrior): each Fury stack deals 2, not 1 (up to +6). **Prism Quiver** (Archer): your aimed die gets a rainbow ring; lift it to make it 1 lower, the same or 1 higher (1–6), then place it. Each shows only to its class, on codes with a weapon letter, at an elite, boss or keyed chest, in place of a pick that would have been +5 health (an artifact you already hold, or the Lantern for the Archer). It takes an artifact slot.
- **Pip Climb Archer: bows toned down.** **Short Bow** deals the die again (no +1): twice a turn; + three times; ++ three times and the die +1. **Long Bow** takes 1 to 3 dice a shot (the first + 2 more); Long Bow++ is the same as + (each more die +2; the first-die +1 is gone).
- **Pip Climb: Danger level 3 changed.** You keep 4 dice at every level. Instead, at level 3 and up, every reward (fights, elites, bosses, keyed chests) shows 2 picks, not 3: the first 2 of the 3 the code makes. Camps keep their choices.
- **Pip Climb: Danger levels table** in How to play and the glossary: each level's own rule, everything in effect (the levels add up), the points, plus elites (×1.5 health, hits +2; level 4: +2 more and one more elite a floor), the level 5 boss (gets up with a quarter of its health, hits +1) and the boss door (2 / 3 / 3 fights).
- Same code, same map, foes, rolls and reward offers as v1.24.0, except: at a camp, a seeded upgrade pick that would have been your starting weapon is skipped and the next seeded pick shows instead (1205 of 2661 camps in a 600-code sample show one different upgrade); level 3+ rewards show the first 2 of the same 3. Saves carry on (a v1.24 run already past a boss gets its + or ++ on load).
- `sw.js` `CACHE_VERSION` v1.25.0.

## v1.24.0

- **Pip Climb: card types.** Every gear card (in fights, rewards, camps, the new Gear list, How to play and the glossary) has a strip down its left side with a tag shape: **Attack** orange with a spike (damage, burn), **Defense** blue with a shield (block, dodge, heal, slow the foe), **Utility** grey with a ring (change or keep dice, boost the next hit). A card that does two kinds splits the strip and shows both: Thorn Shield (Defense and Attack), Fang (Attack and Defense), Sling Stone (Attack and Utility), Dual Swords+ and Long Sword+ (Attack and Defense). In high contrast the strips turn ink and the shapes stay. Screen readers hear the type with the card name. The old coloured top rule on fight cards is gone.
- **Pip Climb: change the order of your gear.** A **Gear** button on the map and at a camp opens a list of your cards: drag one by its dots, or use its up and down arrows (keyboard and screen reader friendly; a status line says where it went). Fights, the map and the drop list show your cards in that order. Not during a fight. The order is saved with the run (save format v3; a run saved by v1.23 carries on in the order it had). Camp upgrade offers and the Frozen card still come from the order you got the cards, so an order change never changes what a code offers or rolls.
- **Pip Climb Archer: the Long Bow takes any number of dice.** All the dice you put on it in a turn make one shot: the first die deals its full number, each more die adds 1 (Long Bow+: each more adds 2). 6, 1, 1 make 6 +1 +1 = 8; the card shows the dice and says so before you drop one. Weak, Corrode, Mark and Nock count once a shot, on the first die; Oiled Edge adds 1 to the shot; Wolf Tooth heals once when the shot reaches 6. Before: one die dealt the die −1 and a 2nd die made half the sum +1.
- Same code, same map, foes, rolls and reward offers as v1.23.1 (pinned for 200 RAL- codes). What a Long Bow run (RAL-) plays out to changes, because shots hit harder. All other codes play as before.
- `sw.js` `CACHE_VERSION` v1.24.0.

## v1.23.1

- **Pip Climb, Archer balance and text.** **Short Bow** deals 1 more on every shot: takes 1–4, deal it +1, twice a turn (Short Bow+: three times, each +1). **Split Arrow** says "then rests 1 turn": used this turn, not usable next turn, ready the turn after (the rule did not change; only the words were off).
- **Slow Crank**, a new curse (marked ✕): every Crossbow run starts with it (RAX- codes, any level). On the first turn of each fight you roll 1 fewer die. It takes 1 of the 5 artifact slots and stays all run. Like Heavy Hilt, it is never offered.
- **Full card names.** At 320 and 390 px long names (Magic Quiver+, Split Arrow+) wrapped into "Magic Qui…"; they now wrap to a second line.
- **Dodge is now called Duck** (shown name only; saves and codes are unchanged).
- Same code, same map, foes, rolls and reward offers as v1.23.0 (the dice a Crossbow does roll on turn 1 are the same faces, one fewer). What a run plays out to can change: Short Bow shots hit harder (RAS-); Crossbow runs (RAX-) roll 1 fewer die on turn 1, and with the curse in a slot a 5th artifact offer turns into a heart one artifact sooner. A Crossbow run saved under v1.23.0 keeps going without the curse.
- `sw.js` `CACHE_VERSION` v1.23.1.

## v1.23.0

- **Pip Climb: a new class, the Archer.** The hero you know is now the **Warrior** (24 health, a sword, Shield, Cleaver, Torch; unchanged). The **Archer** opens when you win a run (any level, any weapon); pick the class on the start screen, then its weapon. A typed code plays its class and weapon even if they are not open on your phone.
- **The Archer** has 20 health and five cards: a bow, **Dodge**, **Trap**, **Step Back** and **Nock** (one gear slot left free). **Aim**: once a turn, put one unused die in the Aim box; it comes back next turn with the same number, and must be used then or it is lost. **Dodge** takes a 6: one hit of the foe's next move misses you ("Dodged!"; a move that hits twice still lands once). **Trap** takes 1–2: the foe is Weak for its next 2 moves (each of its hits deals 1 less). Dodge and Trap then rest: ready again 3 turns later (the card counts down). **Step Back** takes 1–3 and blocks it. **Nock** takes any die: your next bow shot, this turn or next, deals 1 more. Pluses at camp: Dodge+ takes 5–6 and blocks 1; Trap+ takes 1–3; Step Back+ takes 1–4; Nock+ adds 2.
- **Four bows** (pick one; + at camp): **Short Bow** takes 1–4, deal it, twice a turn (+: three times). **Long Bow** takes one die (deal it −1) or two dice in the same turn (half the sum, rounded up, +1: 4 + 5 → 6); +: one die deals it all, two dice half +2. **Crossbow** takes 4–6 and shoots straight through the foe's Guard (+: 3–6). **Acid Bow** takes odd dice: deal half (rounded up), then the foe gets **Corrode** +1 (+: any die; odd +2, even +1). Corrode stays all fight, 5 stacks at most: each stack adds 1 to every hit the foe takes (the hit lands before the new stack; burn is not a hit). Oiled Edge and Wolf Tooth work on bows; the Archer is never offered the Lantern (it shows as +5 health). Cards show what a die would do ("Long Bow: 4+5 → 6").
- **Dual Swords now start with Heavy Hilt**, a curse artifact (marked ✕): every block you gain is 1 less (Shield, Thorn Shield, the Dual Swords+ block, Thick Boots, Iron Skin). It takes one of the 5 artifact slots and stays all run. The 1–4 range did not change; maps, foes and dice of RD- codes did not change.
- **Codes:** an Archer code has an A and the bow letter after the level: RAS- Short Bow, RAL- Long Bow, RAX- Crossbow, RAA- Acid Bow (R3AX-48213 is level 3 with the Crossbow). Same map, foes and dice as the same number on any other code. Warrior codes (R-, RS-, RD-, RL-, RF-) read and play as before; only RD- gains the Heavy Hilt.
- The practice fight stays the Warrior's; the Archer's first fight gives a short tip. Stats shows wins per class and per bow (from now on).
- **How to play follows the class you picked.** The basics (dice, re-rolls, map, boss door, camp, chests, levels, artifacts, Weak/Clumsy/Frozen, restarts, codes) always show; below them only the Warrior part (24 health, Shield, Cleaver, Torch, the four swords, Heavy Hilt) or only the Archer part (20 health, Aim, bows, Dodge, Trap, Step Back, Nock, Corrode). In a run it follows the run's class. A link ("Show the Archer too" / "Show the Warrior too") opens the other part; while the Archer is locked it says the Archer opens after a win.
- **Archer rewards.** Archer runs now offer their own cards (Warrior runs and codes are unchanged). Fights: **Quick Shot** (1–2: hit the die +3, twice), **Cloak** (4–5: block the die +3), **Fire Arrow** (even: half +3, burn 2), **Mark** (any: your next hit deals 4 more), **Herbs**, **Split Arrow** (any: the die back and a copy; then it skips a turn), **Sling Stone** (any: deal 1, and roll 1 more die next turn). Keyed chests and elites: **Volley** (two dice of the same number: the 2nd hits +4), **Smoke Bomb** (5–6: every hit of the next move misses), **Big Quiver** (a 2nd Aim), **Magic Quiver** (the die picks the arrow: 1–2 Steel 5 through Guard, 3–4 Fire half +2 and burn 2, 5–6 Acid 5 and Corrode +2; the row the die picks lights up).
- **Bows open like the Warrior's weapons**, with Archer wins only: Short Bow always; Long Bow after a run won as the Archer; Crossbow after level 1 won as the Archer; Acid Bow after level 2 won as the Archer. A typed code still plays any bow.
- **Class colours:** Warrior icons are brick red, Archer icons forest green (on cards, chips, rewards and the class pick). Text stays ink; high contrast keeps ink.
- **Pip Climb is light only** now, even when the app is set to Dark. Other games keep Dark.

## v1.22.0

- **Face-to-face is on by default in Chinese Chess, Cup Cover and Five Moves.** Lay the phone flat between you: Player 1 sits at the bottom, Player 2 at the top. Player 2's side is turned round for them: their turn line, their cups or captured pieces, their move cards, and in Chinese Chess the characters on Black's pieces. The board stays where it is. If you saved a view before (Face-to-face off, or Rotate each turn), your choice is kept; tap **Face-to-face** to turn it off, and it stays off on this phone.
- **Messages for both players.** Face-to-face, a short message ("Not a legal move.", "Black to move.") shows twice: at the bottom, and upside down at the top. The end of a game ("Red wins. Checkmate.") shows in both turn lines and above the end box, upside down; the Checkmate or win banner shows twice too. The buttons and menus (Pause, New, How to play, Exit) stay facing Player 1.
- **Five Moves face-to-face:** the turn line sits at the top facing Player 2 and again under Player 1's cards; the hint line shows for both. The spare card faces the player who takes it next. Rules, deal codes and saves did not change in any of the three games.

## v1.21.0

- **Pip Climb: pick your starting weapon** on the start screen, under the levels. **Sword** (any die, deal it) is always open. **Dual Swords** (1–4, hit twice for the die: a 4 hits 4 + 4) open when you win a run; **Long Sword** (3+, deal it) when you win level 1; **Fire Sword** (even dice, the foe burns half the die each turn) when you win level 2. Each has a + at camp: Dual Swords+ also blocks 2 on a 1–3; Long Sword+ also takes a 1 and is thrown: 6 damage, you dodge every hit that turn, and it is gone for the rest of the fight; Fire Sword+ takes any die and burns half +1. The Fire Sword lifts burn to 5 at most (the Torch can add on top).
- **New ways foes hurt you: Weak, Clumsy and Frozen.** Weak: each hit you deal is 1 less (Dual Swords lose 1 on each of their two hits). Clumsy: each card blocks 1 less. Frozen: next turn one card is frozen and takes no die. Some foe moves add them; the red box says so ("Bite 4 × 2 + Weak 2"), and they show with an icon and turns left next to your health. A lifted die shows what a card would do ("4 ×2, Weak −1 each = 6").
- **Restart turn and Restart battle** (in Pause, during a fight): back to the start of this turn or this fight, with the same dice. Not once you are out of health. Restarts are counted and shown on the run-over screen, in the share text ("Restarts 2") and in On this code. No points are taken.
- **Codes:** the weapon is a letter after the level: RS-48213 (Sword), RD- (Dual Swords), RL- (Long Sword), RF- (Fire Sword); R3D-48213 is level 3 with Dual Swords. New runs and the Daily now carry the letter and play the new foe moves. **Every older code (no letter, like R-48213 or R3-48213) plays exactly as before**: the Sword, the same map, foes, moves, dice and rewards. A typed code plays its weapon even if it is not open on your phone, so you can race any code.
- Stats shows wins per weapon (from now on; older wins count only in Runs won).

## v1.20.1

- **Pip Climb: a Thorn Shield kill no longer freezes the screen.** When Thorn Shield's damage beat a foe, the page tried to show your block after the fight had already ended, hit an error and stopped: no reward screen (Pause and Resume fixed it), and on the Bone King the run was not saved or recorded. Now a kill from any card, or from burn, ends the fight the same way, and the last boss records the win (Stats, On this code, Daily). Codes did not change.

## v1.20.0

- **Sudoku: no more slips over a number you wrote.** Tapping a number on a square that already holds your number does nothing now; a short line says "Erase first: tap Erase, or press and hold the square." It says the same for a right or a wrong number, so it gives nothing away in a race. **Press and hold a square** (about half a second) to clear it. Notes work as before, and Undo still works.
- **Sudoku Assist locks right numbers.** With Assist on, a right number has a small lock and cannot be changed or erased ("Assist: this digit is right, so it stays."). A wrong number works as in normal play.
- **Sudoku: a square counts once for a combo.** Before, you could write a right number, erase it (or Undo) and write it again, 3 times in 10 seconds, and get "Combo x3" and its effects on one square. Now each square counts the first time it gets its right number. There are no points in Sudoku, so only the combo badge and effects were farmed.
- **Sudoku: Assist has its own best times.** A game won with Assist on (at any time in that game) keeps its best time apart. Stats shows a Normal and an Assist column per level, and "Solved with Assist". Old best times stay in Normal: no old record says if Assist was used. Nothing is lost.
- **Tile Crawler is harder.** A Sapper can throw a bomb every turn (it rested 2 turns, so every other turn), and a bomb costs 2 hearts (was 1). The guide still spares your last hearts. Codes give the same floors, foes and gifts. A simple bot over 500 codes now wins 46.4% (was 83.0%); floors 1-3 are still always reached.
- **Sea Battle: Sub strike is weaker.** Each of its 3 shots goes at most 4 squares, the square it starts on included (before, it ran to the edge). Hits on a first use on a fresh 10 × 10 sea: 1.18 (was 1.52) with no defenses. Seeds and saves are the same; a game saved before v1.20.0 keeps the old rule to its end.

## v1.19.2

- **Pip Climb: fights are the way up.** A player could reach each boss after only the start fight (chest, then camp). Now the **boss lets you in after 2 battles won on floor 1, 3 on floors 2 and 3** (the start fight and elites count). The map says "Boss: win N more fights"; a next room whose way up has too few battles left is shut (dashed, tap it: it says why). Every floor of every code and level has enough battles on some way (checked on 500 codes a level), and a run saved before v1.19.2 is never stuck: if no way is left it lets you on.
- **A locked chest is shut** while you have no key and another way is open (before, you could walk through it to skip a fight). If every open way is a locked chest, you still walk past it, as before.
- **A camp always has two real picks.** With under 20 gold (or no card left to upgrade) a camp also offers **Train: +3 max health, heal 3**, free. Upgrades still show their price and your gold, dashed, with the reason.
- **Codes did not change**: the same maps, foes, keys, rolls and reward/chest/camp offers as v1.19.1 (Train is added after them). Only which next room you may take changed. Bot over 500 codes, Normal: runs won 32.4% (was 36.8%), floor 2 cleared 75.8% (79.4%).

## v1.19.1

- **New names** (shown text only, after a name check before going public). Folders, menu ids, save keys, Stats keys, code letters and everything a code makes stay the same, so old saves, Stats, Continue and shared codes keep working.
  - Dice Dungeon → **Pip Climb**; Tiny Kingdoms → **Map Rivals**; Stack Tac Toe → **Cup Cover**; Word Hive → **Middle Letter**.
  - Map Rivals: Warrior / Archer / Rider / Defender → **Spear / Bow / Horse / Shield**; Boat → **Raft**; stars → **coins** (a coin icon); fruit / animals / ore → **berries / deer / stone** (fish stays). Same numbers and rules.
  - Tile Crawler: Footman → **Brute**, Bomber → **Sapper**, Warden → **Keeper** (Archer stays); stab → **sweep**, lunge → **charge**, Leap → **Jump**, Throw (the spear) → **Toss** (the javelin), Bash → **Shove**; gifts Long/Quick/Shock **Jump**, Homing **Javelin**, Far **Toss**, Quick **Shove**.
  - Five Moves: master / student / temple → **leader / pawn / home square**. No card move changed (codes stay the same).
- **Credits** page (`credits.html`, linked from the menu footer, precached): the Rough.js MIT notice, the WordNet 3.0 licence, the 12dicts credit and the claudedraw note from `LICENSES.md`.
- `manifest.webmanifest` description no longer says only "Sudoku and 2048".
- Past entries below keep the old names.

## v1.19.0

- **Dice Dungeon: battles are worth it, and harder.** No codes were shared yet, so this once the rules (and what every `R-` code makes) changed. Codes from v1.17/v1.18 now give other maps and dice; a run saved before v1.19.0 cannot carry on (the cover says so once; play its code again from the start).
  - **Gold** only from battles (fight 10, elite 25, boss 15). Spend 20 at a camp to upgrade a card. A **camp** is sleep (heal) **or** one upgrade, not both.
  - **Keys** only from battles: some foes carry one (a key mark on the map), an elite always does. A **chest needs a key**; with none it stays shut, so the path you pick matters.
  - **Elites** (a red skull room, one a floor in row 2 or 3): 1.5× health, hits +2; win 25 gold, a key, rare gear that comes upgraded (+), an artifact or +1 re-roll.
  - Every battle won: **+2 max health**. Points: fight 100, elite 250, boss 300, chest or camp 20, fast fight 20, health left 10 each on a win. Racing on a code rewards fighting.
  - **Re-roll** with a limit: tap Re-roll, pick the dice, Roll; the rest stay. 2 a fight on Normal; a reward can add one (up to 3). Seeded by (seed, floor, room, turn, die, re-roll number), so both racers on a code get the same faces. Lucky Coin now takes only a 1–3 (Lucky Coin+ 1–4).
  - **Harder floors**: foe health ×1.15 / ×1.2 / ×1.2 and hits +1 / +1 / +2 on floors 1–3. Bot over 500 codes (Normal, with artifacts): floor 1 cleared 94.2% (was 99.6%), floor 2 79.4% (was 90%), runs won 36.8% (was 56%). Levels 1-5: 20.2, 16.8, 9.2, 5.4, 1.4% won.
  - **Danger levels** on the cover, next to New run. Win level N−1 to open level N (this phone). Each keeps the rules before it and adds one: 1 foes +20% health; 2 camps heal half, 1 re-roll; 3 start with 3 dice; 4 elites hit 2 harder and one more elite a floor; 5 no re-rolls, each boss gets up once more with a quarter of its health. Points ×1.2 … ×2. **Zen**: normal rules, you cannot lose, no score, not in Stats. The code carries the level: `R3-48213`, `RZ-261204` (`R-48213` is level 0). The Daily is level 0 unless you pick a level. Share text names the level; On this code compares the same code and level. Stats: **Best level won**.
  - **Artifacts**: 12 passive items that take no gear slot (hold up to 5), from elites, bosses and keyed chests: Rabbit Foot, Thick Boots, Spare Die (works at level 5 too), Wolf Tooth, Gold Tooth, Spyglass, Oiled Edge, Lantern, Iron Skin, Key Ring, Camp Kit, Bone Charm. A row of icons under your health; tap one to read it.
  - **Motion** (short, under 400 ms; off with Effects; no movement with reduced motion): your hit shakes the foe, a red −5 floats up and the health bar drains with a red lag; a foe hit leans in, jolts the screen and flashes your bar red; a block pops the shield with a blue "−3 blocked"; a heal rises in green; a placed die flies into its card and clicks in; re-rolled dice spin.
  - The practice fight has a re-roll step; How to play explains re-rolls, gold, keys, elites, artifacts and danger levels.
- Save `og.dice.v2` (was `og.dice.v1`); the menu's Continue reads the new key. `js/stats.js` gets a small `maxes` field (Best level won).
- `tests/logic-dice.test.js` 21 tests (pinned codes incl. `R3-48213`, `R5-12345`, `RZ-48213`), `tests/e2e-dice.js` 114 checks.

## v1.18.0

- **New game: Tile Crawler** (in the **Adventure** group, after Dice Dungeon). A one-player hex-board roguelite; our own rules, names and art.
  - A run is 8 floors on a hex board of 61 tiles with pits, rocks and stairs. Each turn you step one tile (or use a skill), then every foe acts. 4 hearts.
  - Fight by moving: **stab** (step from next to a foe to another tile next to it) and **lunge** (step straight at a foe 2 tiles away). Skills: Leap (jump 2), Throw (the spear; pick it up again), Bash (push 1 tile; into a pit it falls), each with a rest.
  - Foes: Footman (hits the 6 tiles around it), Archer (a straight line, 2-6 tiles), Bomber (a bomb with a 2-turn fuse, 7 tiles), more of them deeper; the Warden on floor 8 (3 blows, calls Footmen). Every tile you would be hit on is red (hatched with a red edge).
  - Tap a tile to see what the step does ("Lunge: kills", "−1 heart", "Safe"), tap again to go. A tap goes to the nearest tile you can act on within one hex, so taps work at 320 px.
  - On the stairs pick 1 of 3 gifts (extra heart, Long / Quick / Shock Leap, Homing Spear, Far Throw, Quick Bash) or heal 1.
  - Seeded runs: `P-` + 5 digits, Daily `P-yymmdd`, through `js/run.js`. The same code gives the same floors, foes and gifts, and foes always choose the same way. Every floor is checked fair (stairs reachable, no hit on the first step).
  - Score: 100 a floor, 30 a foe, 50 a floor with no hit, 40 a quick floor, 300 for the Warden. Share text with the code; **Paste a result** fills **On this code**.
  - A guided first floor before the first run (step, stab, lunge, the Archer, the stairs); skip any time, replay from How to play. How to play has small pictures.
  - Save and resume mid-run (Continue), Pause, Exit, Effects; Stats entry `tile` (runs, runs to the bottom, best score, floors, foes, daily runs); the Daily is in the menu's Today.
- `tests/logic-tile.test.js` (19 tests incl. 500 codes x 8 floors fair and a bot balance check), `tests/e2e-tile.js`; menu, exit and games tests count 20 games and 13 Today chips.

## v1.17.0

- **New game: Dice Dungeon** (new **Adventure** group, between Quick play and Two players). A one-player dice roguelite; our own rules, names and art.
  - A run is 3 floors. Each floor is a map of 9 rooms on fixed paths (start, 2, 3, 2, boss); every path is 5 rooms. Rooms: fight, chest (pick 1 of 3), camp (heal 40% or upgrade a card), boss. The room types and foes come from the seed (each row has a fight, no camp in row 1, a camp in row 3).
  - Fights: roll your dice (4 to start, up to 6), drag a die onto a gear card or tap the die and then the card. Start gear Sword (any: deal it), Shield (1-3: block it), Cleaver (2+: cut in two), Torch (6: burn 2 a turn, once a fight). 12 more in the reward pool (Twin Daggers, Hammer, Spear, Bow, Buckler, Herbs, Lucky Coin, Whetstone, Net, Bomb, Fang, Thorn Shield); every card has an upgrade (+). Carry up to 6 cards.
  - Foes show their next move (hit, guard, rage, heal, hex). 12 foes (4 a floor) and 3 bosses (Big Toad, Stone Golem, Bone King). A new floor gives back a third of lost health.
  - Seeded runs: `R-` + 5 digits, Daily `R-yymmdd`. The same code gives the same map, foes, reward offers and dice. A roll is tied to (seed, floor, room, turn, die index), not to how many dice were rolled before, so a race on one code is fair. Reward offers never depend on your gear (gear you have shows as its upgrade).
  - Score: 50 a room, 60 a foe, 20 a fight won in 3 turns or less, 20 per health left on a win. Share text with the code; **Paste a result** fills the **On this code** table.
  - A guided practice fight (Straw Dummy, fixed dice) before the first run: Roll, Sword, Shield, Torch, End turn, Cleaver. Skip any time; replay from How to play.
  - Save and resume mid-fight (Continue on the menu), Pause, Exit, Effects; Stats entry `dice` (runs, runs won, best score, rooms, foes, bosses, daily runs); the Daily is in the menu's Today.
- **`js/run.js`** (new, shared): run codes (letter + 5 digits, Daily yymmdd), the seeded hash and stream, share text, parsing a pasted result, and the On this code table (`og.<game>.results.v1`). Game-neutral, for Dice Dungeon now and Tile Crawler next.
- `tests/logic-dice.test.js` (16 tests incl. a 100-code bot balance check), `tests/e2e-dice.js` (66 checks), `tools/dice-sim.js` (the bot); menu, exit and games tests count 19 games and 7 groups.

## v1.16.1

- **Sea Battle: Random places defenses with sense.** Guard sea mines go 1-3 squares to the left of a ship, in the same row, so a Torpedo from the left edge meets the mine first; each guard on a different ship (a ship at column A has no left spot and is skipped). With 3 mines, the third is a decoy in open water, away from ships and their left lanes. AA turrets take the 2-row band that covers the most ship squares (random among the bands within 1 of the best). Still random each time; only the Random button changed (`SB.randomDefs`), saved games and seeds are the same.
- **Tiny Kingdoms: the mini-map no longer covers your capital.** It takes the first corner (bottom left, top left, top right) where it covers neither the current player's capital nor the selected unit or city, after every draw (turn start, camera moves, taps). Map codes and seeds unchanged.
- `tests/logic-seabattle.test.js` 43 tests (3 new: left-side guards, decoy, turret cover vs plain random over 1,000 fleets); `tests/e2e-kingdoms.js` 79 checks (12 new: the mini-map clear of each player's capital at the start and of the selected unit, light / dark, 390 / 320); `tests/e2e-seabattle.js` offline weapon check now accepts a Sub strike draw.

## v1.16.0

- **New game: Tiny Kingdoms** (Two players group, after Sea Battle). A small turn-based strategy game for two players passing one phone; our own rules, names and art.
  - Seeded maps, Small 11 × 11 (default) or Medium 14 × 14, codes `Y11-` / `Y14-`; field, forest, mountain, shallow water, ocean; fruit, animals, fish, ore; 6-12 villages; two capitals placed fairly (point-symmetric spots, the same starter kit, a land path, resources, land and villages checked; 200 seeds per size tested).
  - A canvas map you can drag, pinch, zoom (+ / −, wheel) and double tap to centre, with a mini-map; Rough.js ink sketches (fixed seeds, `js/vendor/rough.min.js`), player colour + marker on units and city flags, light and dark.
  - Fog of war per player (seen squares stay as last seen, dimmed); the pass-the-phone cover between turns with nothing of the map in the page; Pause, Exit, hidden page and reload all land on the cover.
  - Warrior, Archer, Rider, Defender, and Boats on water; one move and one attack a turn; a deterministic fight with strike back and a damage preview; 9 techs in 3 branches (Woods, Hills, Water) whose cost grows with your cities.
  - Stars from cities; gather resources to grow cities; a reward each level (+1 star a turn, a free Warrior or a wall); train units; capture villages and enemy cities; win by the capital, all cities, or the score after 20 / 30 / 50 turns (or no limit). Undo of the last move when it showed nothing new.
  - Stats: games, Player 1 / 2 wins, draws, turns, wins by capital, biggest empire per size.
- `tests/logic-kingdoms.test.js` (12 tests), `tests/e2e-kingdoms.js` (66 checks); menu, exit and games tests count 18 games.

## v1.15.0

- **Sea Battle: Defenses** (Special weapons; setup option **Defenses: On / Off**, on by default; counts on the New game screen: sea mines 0-3, AA turrets 0-2, default 2 + 1 on 10 × 10, 1 + 1 on 8 × 8, the same for both players). After the ships, each player hides them on empty water of their own sea (not on a ship or another defense; they may touch). The other player sees one only when it goes off or is destroyed.
  - **Sea mine**: the first Underwater attack that reaches it is stopped (a Torpedo just before it; a Depth charge with it in its 3 × 3 and a Sub strike with it in its 3 squares fire at nothing; one Sub strike shot stops at it). Shown to both, used up.
  - **AA turret**: guards its row and the row below (hatched on the owner's sea). The first Air attack with a square in those rows fires at nothing; shown, used up.
  - A shot or any other square fired at on a defense destroys it (a miss). Radar and Sonar ignore defenses.
  - Messages: "Your Torpedo hit a sea mine at F2 and was stopped", "Your Air strike was shot down by an AA turret at A4", "Mine destroyed at F6"; the defender is told too and sees it on their own sea. Effects: a flak burst, an underwater blast.
- **Attack types** with a small mark on each weapon (picker, loadout, How to play): Air, Underwater, Gun, Scan; a table in How to play says what stops each.
- **New attacks** (weapon pool v2, new games only; old games and saves keep their draw): **Bomber** (Carrier, Air: 3 random new squares of a 2 × 3 or 3 × 2), **Torpedo bomber** (Carrier, Air + Underwater: a Torpedo dropped by a plane; an AA turret on its row stops it first, else a mine on its path), **Atomic bomb** (Carrier, Air, rare: about 1 game in 4; every square of a 3 × 3), **Dive bomb** (Battleship, Air: one square; a miss next to a ship square not hit yet hits that square, looking up, right, down, left), **Sub strike** (Submarine, Underwater: 3 squares across, then from each a shot runs up or down, drawn from the seed, to the first ship square not hit yet, mine, turret or edge).
- Save format v4 (`defs`, `cfg.pool`, `cfg.defenses`, `cfg.mines`, `cfg.aa`); v3 saves load with pool v1 and Defenses off. Stats: uses of the new attacks, games with defenses, defenses set off, attacks stopped, defenses destroyed.

## v1.14.0

- **Sea Battle ships are sketches.** Each ship type is a hand-drawn ink drawing over exactly its squares, across or down: Carrier (deck, island, 3 planes), Battleship (turrets fore and aft), Cruiser (one turret), Submarine (conning tower), Destroyer (sharp bow). Drawn with Rough.js and a fixed seed per type, so they look the same every time; strokes are the page ink, so light and dark both work.
  - Shown on setup (the ship tray and the drag preview too), your own fleet (hits are red X marks on a red burn), the enemy sea **only once a ship is sunk** (faded, struck through, a "sunk" tag) and Reveal both boards. Misses keep their ink dot.
  - **Ship style: Sketch / Simple** (on the New game screen and on setup; Sketch is the default; saved). Windows high contrast always uses Simple.
- Files: `games/seabattle/sketch.js` (7 KB), `js/vendor/rough.min.js` (Rough.js 4.6.6, 28 KB, 9 KB gzipped, MIT; see LICENSES.md). `CACHE_VERSION` v1.14.0.
- Tests: 1 logic test (`logic-seabattle.test.js`, 24 in all), 22 e2e checks (`e2e-seabattle.js`, 161 in all).

## v1.13.0

- **Nonogram is harder if you want it.**
  - **Level: Normal / Hard.** Hard gives random puzzles with new `L` codes (`L10-` to `L25-`). Each still has one answer and needs no guessing, but needs many rounds of line logic: at least 6 rounds at 10 × 10, 8 at 15 × 15, 9 at 20 × 20, 10 at 25 × 25 (Normal puzzles take 3-6), with at most a quarter of the squares known after the first round and at most one line you can fill whole at the start. New, Random and Daily follow the Level (Daily Hard: an L code from the date).
  - **20 × 20** (4 of our own pictures, Rocket, Cat, Lighthouse, Turtle, and random) and **25 × 25** (random; its Daily is a random pattern from the date).
  - **Zoom**: when squares would be under 22 px (20 × 20 and 25 × 25 on a phone, 15 × 15 at 320 px), Zoom gives 30 px squares in a strip that pans; the clues stay in view. **Move** (shown when zoomed) lets a finger drag the grid instead of painting.
  - **Grey finished clues** (on, as before): turn it off for a harder feel.
  - Old N and R codes draw the same pictures.
- **Word Hive is friendlier.**
  - A hive is scored and ranked on its **common** words only (`games/hive/common.js`, 15,470 words). Any other real word that fits is a **bonus word**: kept and shown apart, no points.
  - **Lower ranks**: Brilliant (puzzle done) at 55% of the points (was 70%); Great 26%, Superb 38%.
  - **Hints**: a grid of the words left by first letter and length (with totals), the first-two-letters list, **Show first letter** (a word's first letter and length; 1 hint) and Reveal a word (1 hint).
  - **Easy hives** (`B-` codes): 12-25 common words. New players start on Easy; Easy / Classic is chosen under the found words (New and Daily follow it).
  - Old `V-` codes keep their letters and centre, but fewer words count, so an old share's rank may differ.
- **Codewords has clues.**
  - Tap a word to see its clue (1 hint for each new word's clue). **Clues: Off / On tap (default) / All clues** (a crossword-style list, Across and Down; 1 hint once; tap a clue to pick its word).
  - Clues come from our own text for the Easy words, a small names set (countries, ASEAN members, capitals: "Country in ASEAN") and Princeton WordNet 3.0 definitions, shortened to 40 characters, never holding the answer. 8,786 clues cover 96% of all grid words; every word in the new lists has one.
  - **New lists with clues**: Easy `Q8-` and Medium `Q9-` (300 each), every word clued, names allowed. Easy and Medium now play these; old Q1-Q7 codes play as before.
  - The word helper is now **Pattern helper**, off by default.
- **What's new**: a page listing every version in short words, newest first. The version in the menu footer opens it. After an update the menu shows a small "What's new in v1.13.0" card once, with See all and Close.
- Stats: Nonogram best times for 20 × 20, 25 × 25 and each Hard size; Hard puzzles solved.
- Files: `games/hive/common.js` (107 KB), `games/codewords/clues.js` (349 KB); tools `tools/words/hive-common.js`, `tools/codewords/{wordnet-clues,clues-lib,names}.js`, `tools/codewords/curated-clues.txt`, `tools/tune-shots.js`.
- Tests: `tests/logic-tune.test.js` (12), a fixture of v1.12.0 codes (`tests/fixtures/codes-v1.12.0.json`), e2e checks in `e2e-nonogram.js`, `e2e-words.js`, `e2e-codewords.js`.

## v1.12.0

- **Sea Battle: New game screen.** Two big cards, Classic and Special weapons. Special is picked for a first game, then the last choice. The rules sit under them, each with one line.
  - Fleet (10 × 10 or Small 8 × 8) and Ships may touch.
  - **Turn rule**, pick one: Normal (one action a turn), Salvo, Hit = shoot again, or the new **Pity**. They no longer mix. An old game with Salvo and Hit = shoot again both on resumes as Salvo.
  - **Weapon draw** (Special): Same for both (fair, the default) or Each player own.
- **Two weapons per ship, one drawn at random each game** (from the game's seed):
  - Carrier: Air strike (3 in a line) or **Scout plane** (a row or column: yes or no, is a ship square not hit yet there). 1 use.
  - Battleship: Cross bomb (a + of 5) or **Big gun** (a 2 × 2 square). 1 use.
  - Cruiser (no weapon before): **Twin shot** (two single shots) or **X bomb** (the centre and 4 diagonals). 1 use.
  - Submarine: Radar (3 × 3 count) or **Sonar** (a column count). 2 uses.
  - Destroyer: Torpedo or **Depth charge** (3 random new squares of a 3 × 3). 1 use.
  - The setup screen lists your ships with their weapon, icon and uses. The Small fleet has no Carrier, so no Carrier weapon.
  - The weapons sit in a framed bar right above Fire. It scrolls sideways if a phone is too narrow.
  - Scans show on the sea (a ring, a square or a tick/dash) and in a line under it.
- **Pity**: when one or more of your ships were sunk on the other player's turn, your next turn has 2 shots (a weapon counts as one). A banner in your colour says "Pity: 2 shots this turn"; the cover says so too.
- How to play: a picture for every weapon, by ship, and a Turn rule section.
- Stats: Hit = shoot again games, Pity games and uses of every weapon.
- Saved games: format v3. Games saved before still resume as they were (v2 Special games keep their old weapons).
- Tests: tests/logic-seabattle.test.js (23), tests/e2e-seabattle.js.

### Exit in every game, and hide a Continue row

- **Exit**: every game has the same Exit button at the top left of its header (an icon and the word Exit). It replaces the old "Menu" link.
  - Tapping it saves the game and pauses it, as when you switch apps. Then it opens the menu. Nothing is lost, so there is no question first.
  - Sea Battle: the cover screen has the same Exit. Leaving in a battle opens on a cover next time; the boards never show.
  - Esc still pauses and resumes.
  - One shared helper (`js/app.js`) wires it, and adds it to a game page that has none.
- **Continue**: every game in progress now has its own row, the latest first (the ink bar). "Also in progress" is gone.
  - Each row has a small × that hides that row only. The saved game stays.
  - The row comes back by itself when you play that game again. An Undo shows for 4 seconds.
  - After the last row hides, the Continue area goes.
- Tests: tests/e2e-exit.js (new), Exit and hidden-row checks in tests/logic.test.js, tests/e2e-menu.js for rows.

## v1.11.0

- Three new games for two players on one phone, in the Two players group after Chinese Chess.
  - **Stack Tac Toe**: tic-tac-toe with cups in three sizes, two of each.
    - A bigger cup covers a smaller one, yours or theirs. Covered cups show again when the top cup moves.
    - Three in a row wins. If lifting a cup shows the other player's row, they win, unless that cup lands on the row.
    - The same position three times is a draw. A 4 × 4 variant: three of each size, four in a row.
  - **Five Moves**: a 5 × 5 board, a master and four students each, and five move cards from our own deck of 16.
    - Play one of your two cards to move a piece, then swap it for the spare.
    - Win by taking the other master or by reaching their temple. Pass when no piece can move.
    - Deal codes U-01234, Enter #, links. Undo, offer draw, resign.
  - **Sea Battle**: hide your ships, pass the phone, take turns firing.
    - Classic 10 × 10 (5, 4, 3, 3, 2) or Small 8 × 8 (4, 3, 3, 2). Options: ships may touch, hit = shoot again.
    - A full-screen cover hides both boards between turns. Hold to show yours. No board is in the page while it is up.
    - Win banner, then both boards shown. No undo.
    - **Special weapons** mode (Player 1 picks it, like the other rules). Each weapon rides on a ship and is lost when that ship sinks.
      - Radar (Submarine, 2 uses): a 3 × 3 area shows how many ship squares are not hit yet. No places shown.
      - Cross bomb (Battleship, 1 use): a + of 5 squares.
      - Torpedo (Destroyer, 1 use): runs along a row from the left or right. It stops at the first ship. Squares it crosses are misses.
      - Air strike (Carrier, 1 use): 3 squares in a line, across or down. The Small fleet has no Carrier, so no Air strike.
      - Pick a weapon, see the squares it covers, then tap again to use it. You see the other player's weapons left by their ships.
    - **Salvo** option (both modes): one shot for each ship still afloat, placed first, fired together. A weapon counts as one shot. Hit = shoot again is off with Salvo.
    - Short effects for the radar sweep, blast, torpedo trail, splash, hit and sink. Off with Effects; no movement with reduced motion.
    - Stats: Special weapons games, Salvo games, and weapon uses. A game saved before this still resumes.
- One look for the three: Player 1 is blue with a circle, Player 2 is red with a triangle. A turn band across the page says whose turn it is, in their colour.
- All three: saved games (open paused, or on the cover), pause (also when you leave the app), Rotate each turn or Face-to-face (Stack Tac Toe, Five Moves), resign, effects and stats (games, Player 1 wins, Player 2 wins, draws or best accuracy).
- Tests: tests/logic-stacktac.test.js, tests/logic-fivemoves.test.js, tests/logic-seabattle.test.js, tests/e2e-stacktac.js, tests/e2e-fivemoves.js, tests/e2e-seabattle.js.

### Codewords is easier

- New **Easy** level, the default for new players: 9 × 9, short everyday words (3-6 letters), 8-9 letters given, every word crosses others. Codes Q4-0000 to Q4-0299.
- Levels are now Easy, Medium (9 × 9), Hard (11 × 11), Expert (13 × 13), with more letters given: Medium 6, Hard 5, Expert 4. Codes Q5, Q6, Q7.
- Old codes Q1, Q2, Q3 still give the same puzzles as before, with the letters they gave then.
- Check shows each wrong letter in red in the grid, the number key and the letter keys. Each one is a mistake.
- Hint is smarter: it shows the letter that fills the most squares and finishes the most words.
- Word helper (on for Easy): tap a word to see common words that fit it. They are ideas only and never fill in.
- Letter guide: English letters, most used first. Letters you have used are dim.
- Bigger numbers: at least 11px. A 13 × 13 grid on a small phone pans sideways; the keys stay put.
- Tests: tests/e2e-codewords.js; logic tests for Easy, old codes, smart hint, word helper.

## v1.10.0

- Three new word games, in the Word group with Word. Each has a daily puzzle in Today.
  - **Word Hive**: seven letters in a honeycomb. Make words of 4 or more letters, always with the centre letter. Letters can repeat.
    - Longer words score more. A word with all seven letters scores 7 extra.
    - Ranks from Starter to Brilliant (the puzzle is done) and Full hive (every word).
    - Hints: how many words are left, by their first two letters. Or reveal a word (no points).
  - **Codewords**: a crossword with no clues. Each number is one letter.
    - Three sizes: 9 × 9, 11 × 11, 13 × 13. A few letters are given.
    - Check marks wrong letters in red. Hint shows one letter.
    - Every puzzle has exactly one answer.
  - **Word Hunt**: trace words on a 4 × 4 or 5 × 5 letter grid. Drag, tap or type.
    - 2 minutes, 3 minutes, or relaxed with no clock.
    - At the end you see every word in the grid.
- All three: codes to share (V-01234, Q2-0123, G4-01234), Enter #, links, timer, pause (also when you leave the app), saved games, effects and stats.
- One shared word list (about 87,000 words) from the public-domain 12dicts lists. Rude words and slurs are left out.
- BACKLOG.md: a list of ideas for later.

## v1.9.0

- New game: **Nonogram**, in a new group, Picture puzzles. Fill squares so each row and column matches its number clues, and a hidden picture appears.
  - 80 pictures of our own: 20 small (5 × 5), 40 medium (10 × 10), 20 large (15 × 15). The picture shows in colour, with its name, when you solve it.
  - Random patterns too, as many as you like.
  - Every puzzle can be solved by reasoning alone, with no guessing.
  - Tap to fill. Drag to fill a line. Hold a square, or use Mark X, to mark it empty. Undo, Clear, Check.
  - A clue goes grey when its line matches. Show mistakes (off at first) marks wrong squares as you go.
  - Codes like N10-0007 (a picture) and R10-01234 (random), Enter #, links, Share, and a daily picture per size. It is in Today on the menu.
  - Timer, pause, saved games, stats, and a gallery of the pictures you solved.

## v1.8.0

- A tidier home menu. From the top:
  - Continue: the game you had open last, if it is not finished (any game, not only Sudoku). Other games in progress are listed under it.
  - Today: one button per daily puzzle (Sudoku, CalcuDoku, Futoshiki, Skyscrapers, Hidden Sums, Letter Sums, Word). It opens today's puzzle. A tick shows when you solved it today.
    - Done ones move to the end, small and grey with a tick, so the ones left come first. You can still tap them.
    - "2 of 7" beside the heading counts what you did today.
    - All done: one quiet line, "All 7 done today". Tap it to see them again.
  - Games in groups: Number grids, Maths puzzles, Word, Quick play, Two players. Two games per row on a phone.
  - Tap a group's heading to fold it away. The menu remembers.
  - A small bar at the bottom: Stats, Effects, Auto / Light / Dark, the version and Check for updates.
- A game's card shows its day streak when you have one.
- Any game page opens today's daily with `?daily` in its address.
- Offline, an unknown address now goes to the menu's own address, so the menu draws fully.

## v1.7.1

- Skyscrapers is easier to read. Edge clues and tower heights no longer look the same:
  - A clue is a small grey number in a ring, with an arrow pointing into its row or column.
  - A height is a big number with a little stack of floors beside it, so taller towers look taller. Turn this off with Tower view (on by default, remembered).
- Tap a clue (or focus it and press Enter) to light its row or column and see what it sees so far: "sees 2 of 3", "incomplete" while the line has gaps, a tick when a full line matches, red when it does not. It only counts what you entered.
- How to play now says it plainly: the number is the tower's height in floors, bigger number = taller tower. It shows one row, 2 4 1 3, seen from the left (2 and 4, clue 2) and from the right (3 and 4, clue 2).

## v1.7.0

- Three new puzzles on a Latin square (every row and column holds each number once), 4 × 4 to 7 × 7:
  - CalcuDoku: cages with a target and + − × ÷.
  - Futoshiki: < and > signs between cells.
  - Skyscrapers: numbers at the edge say how many towers you see.
- Every puzzle is made on the phone from a seed and checked by a solver to have exactly one answer.
- Tap a cell, then a number; notes, undo, erase, arrows and digit keys. A wrong number is red and struck through and counts a mistake; a number twice in a row or column, and a broken cage, sign or edge clue, show in red.
- Puzzle codes (C5-01234, F5-01234, T5-01234), Enter #, links, a daily puzzle per game and size, Share, timer, pause, saved and reopened paused. How to play with a small solved example.
- Effects like Sudoku: a pop on a right number, combos, a sweep on a finished row or column, confetti on a win. Stats per game: played, solved, best time per size, mistakes, streak.
- Theme switch in the menu footer: Auto (follows the phone, as before), Light or Dark, for every page. Set before the page is drawn, so it never flashes.

## v1.6.0

- Hidden Sums: a new game. A whole worked long division or long multiplication, set out the school way, with most digits hidden in boxes and a few printed as clues. Fill in every box. Digits can repeat; no number starts with 0.
- Two tabs, Division and Multiplication, each with its own saved game. Four levels each, from 4-digit / 1-digit division and 2 x 2 multiplication to 7-digit / 2-digit and 4 x 3. Every puzzle is checked by a solver to have exactly one answer.
- Tap a box, then a digit (or arrows and 0-9). Undo, Clear, Check (says how many boxes are wrong, not which), auto-check when all are filled.
- Hints: one step of the working ("7 x ? = 42", "7 x ? ends in 2"), or reveal one box. Hints used show in the result and in Stats.
- Puzzle codes (D2-01234, M3-00042), Enter #, links, a daily puzzle per tab and level, Share, timer, pause, saved and reopened paused. A small pop when a number's boxes are all filled, confetti on a win.
- Stats: Division and Multiplication are kept apart (played, solved, best time per level, hints, streak).

## v1.5.0

- Letter Sums: a new game. Crack the digits of an addition written in letters (like SEND + MORE = MONEY), set out as a school worksheet. Each letter is a different digit; no number starts with 0.
- Four levels, from 2 rows and 4-5 letters to 3 rows and up to 10 letters. Every puzzle is checked by a solver to have exactly one answer.
- Tap a letter, then a digit; used digits show which letter has them. Undo, Clear, Check (says how many letters are wrong, not which), auto-check when all are filled.
- Hints: a column-logic hint for where you are, or reveal one letter. Hints used show in the result and in Stats.
- No-solution twist (off by default): about 1 in 6 puzzles has no answer; press No solution to win.
- Puzzle codes (S2-01234), Enter #, links, a daily puzzle per level, Share, timer, pause, saved and reopened paused. Confetti on a win.

## v1.4.0

- Effects: small celebrations in every game, in the Newsprint look (ink, pencil, one red). One **Effects** switch in the menu footer (on by default) and an optional **Vibrate** (off by default). With "reduce motion" on, nothing moves and there is no confetti.
- Sudoku: a pop on each correct digit; **Combo** for 3+ correct digits within 10 seconds (Combo x3, x4...); a sweep when a row, column or box is done; confetti when solved.
- Sudoku **Assist** (off by default): shades each finished row, column and box, and, for the chosen digit, every row, column and box that already has it, so the open cells stand out. An "Assist" tag shows in the status line and the game is marked in Stats.
- 2048: merged tiles glow, a cheer at your first 512, 1024 and 2048, Best flashes when you pass it.
- Word: tiles flip, the winning row hops, the result shows your streak.
- Snake: flecks on each apple, Best flashes when you pass it.
- Chinese Chess: a puff on a capture, the checked general pulses, a Checkmate banner.

## v1.3.0

- Chinese Chess (象棋): a new game for two players on one phone, taking turns. Full move rules (palace, river, elephant eye, horse leg, cannon screen, flying general, no move into check), check, checkmate, stalemate (a loss for the side that cannot move), draw on the same position three times.
- Tap a piece to see where it can go (dots, rings for captures); last move marked; captured pieces beside each player; "Red to move".
- Undo as far back as you like, Offer draw, Resign, New, Pause. Saved after every move and reopened paused.
- Rotate each turn, or Face-to-face (the top player's pieces drawn upside down).
- Stats: played, Red wins, Black wins, draws, longest game.

## v1.2.1

- Word: **Enter word #** button. Type `W-123` or just `123`. A bad code gets a clear message; a code from a newer version says to update the app. Works offline.
- Word, light mode: the yellow "in the word" tiles are darker, so they stand out from the page (3.2:1, was 1.9:1).
- Word, dark mode: grey "not in the word" tiles are lighter, so they no longer look like empty tiles (3.2:1 against the empty tile's edge, was 1.2:1). Used-up keys stay dim.

## v1.2.0

- Stats page (from the menu): played, wins, win %, day streaks and bests for every game, Reset per game. Old Sudoku best times and the 2048 best score carry over.
- Word: a new five-letter word game. Six tries, colour plus shape hints, screen and real keyboard, hard mode, word codes `W-<n>` and links, a daily word, share without spoilers. Public-domain word lists (12dicts).
- Snake: swipe or arrow keys / WASD, Slow / Normal / Fast, an optional speed-up as it grows, walls or wrap, Pause (P, Esc, and when the app is hidden). Best score per speed.
- Menu: Sudoku line now says six levels; cards for Word and Snake.

## v1.1.0

- Sudoku Pause / Resume: saved, a game opens paused mid-game, `P` / `Esc`.
- Newsprint look: paper, ink and pencil colors; serif givens, pencil entries.
- Readable 2048 tiles.
- Real dark mode.
- SVG icons.

## v1.0.0

First public release (was cache `v5`).

- Menu: one home-screen app for all games, works offline.
- Sudoku: 6 levels, shareable puzzle codes, daily puzzle, timer.
- 2048.
- Update bar: "New version ready - Reload".
- "Check for updates" button and version in the menu footer.
