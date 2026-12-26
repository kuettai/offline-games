# Changelog

Versions are `v<MAJOR>.<MINOR>.<BUG_FIX>` (the `CACHE_VERSION` in `sw.js`, shown
in the menu footer):

- **MAJOR**: breaking. Old puzzle codes stop working, or saved games are lost. Example `v2.0.0`.
- **MINOR**: a new feature or a new look. Example `v1.2.0`.
- **BUG_FIX**: a small fix. Example `v1.1.1`.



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
