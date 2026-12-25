# Pip Climb

A dice roguelite: roll dice, put them on your gear, beat a foe a room, climb 3 floors; run codes, daily, a practice fight.

Folder `games/dice/`, menu group **Adventure**. Back to the [main README](../../README.md).

## How to play and rules

A dice roguelite for one player (v1.17.0; battles, levels and artifacts v1.19.0). Our own rules, names and drawings.

- **Run**: 3 floors. **Floor maps** (v1.40.0, Slay the Spire style; was one fixed shape: start, 2, 3, 2, boss):
  each floor's shape comes from the seed (`D.floorShape(seed, floor)`, stream 15; never the level). v1.47.0: 6 rows
  (was 5): the start (1 room, a fight), rows 1-4 of 2 or 3 rooms each (`D.MID`), the boss (1 room), so every way is
  6 rooms and a run is 18 rooms. Room ids go row by row, left to right (0 = start, the boss = `m.boss`, 9 to 13).
  Links: the start to every row 1 room, every row 4 room to the boss; between middle rows each room links to 1 or 2
  rooms, straight ahead or one step to the side (rows drawn centred: `|place difference| <= 1.5`), never crossing,
  every room with a way in (`D.LINKS`: 2844 shapes). A shape whose rows 1-4 fall into two lanes that never meet is
  drawn again (`D.oneLane`; 2576 shapes left). `D.floorMap` returns `rows, edges, boss, pos` (drawing places in the
  300 x 400 box, `D.ROW_Y`; v1.47.0, issue #12: each room a seeded -5..5 off its grid place on x and y, `D.MAP_JITTER`,
  stream 18; tap boxes 60 x 54 so they never overlap) with `types, foes, starts, keys, events`; `D.next(m, n)`, `D.prev(m, n)`, `D.atBoss(s)`.
  Room types are drawn again until some way up has 4 battles (`D.MAP_BATTLES`) and an event fits, so the boss door
  always fits. Saves carry `s.mapV` (`D.MAP_V` 4 from v1.173.0; a map-3 save keeps map 3, see the end); a save from an older map (none: v1.39; 2: the v1.40 5-row map)
  starts its floor again from the start room on the new map, with all it has (a boss already beaten keeps its
  reward; Retry fight after a lost run is dropped), and the start screen says so once.
  The bot (tools/dice-sim.js `pickRoom`) scores each next room by its own rank plus the best way on from it.
  Rooms: fight (the start room is always one), elite (a red skull, one a floor
  in rows 2-4), chest (needs a key; pick 1 of 3), camp (sleep: heal 40% of max (v1.35.0; v1.31.0 35%; level 2+ 20%; `D.CAMP_HEAL`)
  health, OR pay 20 gold to upgrade one of two cards; with under 20 gold or no card left to
  upgrade, Train: +3 max health), event (v1.47.0, below), boss. **Boss door** (v1.19.2 to v1.84): gone since v1.86.0
  (`D.GATE` all 0; was 3 / 4 / 4): every way up is open, only a locked chest is shut while another way is open (map
  layout unchanged, so codes make the same rooms). **XP** (v1.86.0) is the reason to fight now: see Weapon steps by XP. Each middle row has a
  battle, row 1 has no camp or event, rows 2-3 one camp at most, row 4 a camp.
  **Event rooms** (v1.47.0, a "?" icon): floor 1 has 1, floors 2-3 have 1 or 2, in rows 2-4, never two linked, one
  seeded order a run so no event comes twice (`D.eventRooms`, stream 17: the room types, fights and rewards stay).
  An event (`D.EVENTS`, phase `event`, `s.ev`) shows a scene and 2-3 lines (`D.eventLines`, `D.eventPick`); some
  pick a card next (then Back). It counts as a room like a chest (20 points), not a battle. Costs lean on gold,
  keys and the next fight (`s.nx`: block hole, foe hits, Swift (half dice on turn 1), Weak, foe Weak, a heavy pack, one more pick), not
  health. Bone Dice Game (roll: 4-6 15 gold, 1-3 the next fight starts at block -3), Mossy Shrine (swap a card for
  a + card of its type, or heal 5), Netted Goblin (a key, or 12 gold and the next foe hits +1), Rope Bridge (-4
  health and 1 more pick next reward, or the next foe is Swift: half your dice on turn 1), Blue Toadstools (+4 max health and Weak 1 next fight,
  or Herbs +1), Fallen Climber (a card, and the next 2 fights roll 1 die fewer on turn 1, or +2 max health), Still
  Pool (move a + from one card to another), Toll Gate (15 gold, 5 health, or fight a guard with elite hits for a key), Cold Forge (pay a fifth of your health, round down, for a notch; codes with notches; the
  health is paid on the cut), Shouting Cave (drop a card for +1 die, or the next foe starts Weak 2). The bot plays them (`pickEvent`).
  **Healing** (v1.35.0, issue #3; was: a new floor gives
  back a third of what you lost): a boss won heals you to full (level 3+: 80%; `D.BOSS_HEAL`; not the floor 3 boss), an
  elite won heals 10 (level 3+: 7; `D.ELITE_HEAL`), a fight heals nothing (+1 max health since v1.47.0, was +2; not healed: `D.WIN_HEAL` 0, was 2). **Herbs** is a potion,
  not a card (`D.HERB`): 2 uses a floor (`s.herbs`; Herbs+ `s.herbUp`: 3), filled at each new floor; a use heals 5 (Mage
  Herbal box +1), no die, on the map or in your turn (`D.useHerb`, `D.cantHerb`; the green leaf chip `#me-herb` /
  `#map-bag .herb`). The pools keep 'herbs' (same draws): that draw is Herbs+ (`{ t: 'herbsup' }`), or +5 health once you
  have it. An old save's Herbs card becomes the potion (`D.herbFix`, on `D.restore`, only a save with no `s.herbs`; in a fight it waits for the win: `s.herbConv`).
- **Battles pay**: gold (v1.31.0: fight 8, elite 20, boss 15; was 10 / 25 / 15), +1 max health (v1.47.0, was +2: `D.WIN_HP`), maybe a key
  (a key mark on the map: 2 fights in 5, every elite). An elite has 1.5× health and
  hits +2, and drops rare gear (already +), an artifact or +1 re-roll.
- **Re-roll**: tap Re-roll, pick dice, Roll; the rest stay. 2 a fight (by level),
  +1 from a reward, 3 at most. `Dice.roll(seed, floor, room, turn, die, 100 + n)` for
  the n-th re-roll of the fight.
- **Harder floors**: foe health ×`HP_MUL` (1.15, 1.2, 1.3; v1.47.0 floor 3 was 1.2), hits +`HIT_ADD` (1, 1, 2); a boss ×`D.BOSS_HP` 1.1 more (v1.47.0).
- **Danger levels** (cover, next to New run; `og.dice.level.v1` = { won, pick }):
  0 Normal (2 re-rolls); 1 foes +20% health; 2 camps heal half, 1 re-roll; 3 (v1.89.0: the old
  levels 3, 4 and 5 in one; 4 and 5 are gone) no re-rolls, every reward, elite, boss and keyed-chest
  pick shows `D.REWARD_PICKS` 2 (the first 2 of the 3 `offer()` makes, same draws; camps keep theirs),
  a boss heals to 80% and an elite 7, elites hit +2 more (`D.L3_ELITE_HIT`) and one more elite a
  floor, each boss gets up once at a quarter health (`D.PHASE2`), traits fights 2 / elites 2 /
  bosses 1 boss trait + 2 (`D.TRAIT_N`), the Mire Blob, the Cairn Mother's Time Bomb and the Grave
  Caller's Waste Not. 4 dice at every level. Each keeps the ones before; `D.levelSum(n)` lists all
  in effect (How to play `#howto-levels`, the glossary). Level N opens when N−1 is won;
  Zen (`RZ-`, n 6, `D.ZEN`) is always open: normal rules, you cannot lose, no score, not in Stats.
  Points ×1, 1.2, 1.4, 2. The code carries the level: `R3-48213`. `D.LEVELS` lists 0, 1, 2, 3, Zen
  (look one up by n with `D.lvl(n)`); `D.TOP` 3 is the top level. An old 4 or 5 (an `R5-` code, a
  saved run, a best level, a won mark, a Record stats run) reads as 3 (`D.lvFix`).
- **Artifacts** (12, passive, no gear slot, hold 5; from elites, bosses, keyed chests):
  Rabbit Foot (first die +1), Thick Boots (block 1 a turn), Spare Die (v1.39.0: a re-rolled die is never below 3,
  `D.SPARE_MIN`, also at level 5; was +1 re-roll), Wolf Tooth (Sword 6+: heal 1, v1.35.0 once a turn), Gold Tooth (+25% gold), Spyglass (the move
  after next), Oiled Edge (Sword +1), Lantern (Torch takes a 4), Iron Skin (block 3 on
  turn 1), Key Ring (2 keys), Camp Kit (sleep +6; v1.35.0, was +10; `D.CAMP_KIT`), Bone Charm (once: stay at 1).
  Rules 3 draws add more (v1.26.0 Brace, v1.33.0 Pebble Pouch and Early Die, v1.41.0 eight more: see v1.41.0 below).
- **Fight**: at the start of each turn you roll your dice (4 to start, 6 at
  most). Drag a die onto a gear card, or tap the die and then the card. A card
  takes one die a turn unless it says twice; some work once a fight. The foe
  shows its next move (hit, guard, rage, heal, hex). End turn: burn ticks (v1.26.0, rules 2 and 3: then
  drops by `D.BURN_FADE` 1, `f.torchB` cut to the burn left; rules 1 keeps it), then the foe moves, your
  Block soaks its hits, and you roll again.
- **Starting weapon** (v1.21.0, the Warrior's; cover, under the levels; `og.dice.level.v1` `wpn`): the first card. Sword (any:
  deal it; +1; ++ +2); Dual Swords (1-4: hit twice for the die; +: a 1-3 also blocks 2; ++ takes 1-5); Long Sword (v1.25.0:
  1-5, deal the die, block `tot` minus it, tot 5 / + 6 / ++ 7; a 1 is thrown instead: 6 damage, dodge every hit this turn,
  no block; v1.26.0: back `D.THROW_BACK` 3 turns later, `f.thrown[c]` = throw turn + 3, `D.thrownLeft`, "Back in N" on the card;
  a pre-v1.26 save's `true` stays gone for the fight; v1.88.1: the run's Long Sword card text carries its tree, `longText`: deal
  +add, block tot + Wide Stance + High Guard minus the die, throw + Heavy Tip / Long Throw / Daze + add); Fire Sword (even: burn half the die; +: any die, burn half +1; ++ half +2;
  the sword lifts burn to `D.FIRE_MAX` 5 at most, Torch burn goes on top; v1.26.0: what would go past the cap is a hit at once
  through `hitFoe`, event `dmg` with `spill`).
- **Weapon steps by XP** (v1.86.0, design `offline-apps-design/research-xp`, option A; the user's pick): each battle
  won gives XP (`D.XP`: fight 1, elite 3, boss 3; the start fight and the Toll guard too; not the practice fight).
  At `D.XP_AT` 8 and 17 XP the locked weapon goes one step (`D.xpAdd`, `D.wupStep`: '-' -> base -> +; Honed: base -> +
  -> ++). `s.xp`, `s.xpN` (marks passed). A boss gives no step by itself (Slow Bloom still lifts 2 at the floor 2
  boss). A step to + on a path weapon asks for the path (phase `path`) right after that battle, or after a ? room
  (`s.pathTo` 'map'; after the last boss 'stair'). Quests count XP, not battles, with the same numbers (Torch 9,
  Ember Fan 8, Knotted Arrow 14, Kept Ward 8, Sore Pride 12, Ripe Grove 10; `questEvent` e.n); Full Deck still counts
  hands. Three ? lines trade for it: Bone Dice Game **Watch them play** (+2 XP, `D.XP_EV`, instead of the roll),
  Mossy Shrine **Kneel and train** (+2 XP instead of the swap or heal; the Magician too), Fallen Climber **Read their
  notes** (your open XP quests +2, `D.XP_QUEST`, not XP). UI: `#map-xp` (map, over the gear chips) and `#me-xp` (fight,
  over the gear): weapon, a thin bar, `5 / 8 XP -> Sword+`; gone once no step is left. The line over the boss says
  `Sword+ at 3 more XP`; room labels and Go say `1 XP` / `3 XP`; the win line `+1 XP`. Old saves (`D.xpFix` on
  `D.restore`): XP = battles won, marks passed = bosses beaten (those steps were paid), so a step owed comes with the
  next XP. Bot (`pickRoom`): with a step still to come a fight ranks 0.4 better and an elite (when strong) 0.3
  (`XP_BOT`); `pickEvent` takes the XP lines when a step is near.
- **Locked weapon + boss upgrades** (v1.25.0, both classes; v1.86.0: by XP, above): `D.locked(s, 0)` = `s.gear[0]` is `s.weapon`. It stays first in
  `D.gearOrder`, `D.moveGear` refuses to move it or put a card above it, `D.take` refuses to drop it. `winFight` on the floor 1
  boss sets it + (`up: true`), on the floor 2 boss ++ (`up: 2`, `D.upLv`, the card's `up2` on top of `up`; `s.won.wup` drives the
  "Sword+ !" line). Camps never offer it: `restOffer` keeps it in the seeded draw (as v1.24 had it before you upgraded it) and
  skips a draw that hits it, so only those camps change. A v1.24 save past a boss gets its level on `D.restore`; one that dropped
  its weapon has no lock. ++ of the bows: Short Bow three times, die +1; Long Bow the same as +; Crossbow 3-6, +1; Acid Bow +1. Opens: Sword always, Dual Swords
  after a run won, Long Sword after level 1 won, Fire Sword after level 2 won (`D.WEAPONS[].open` vs the best level won).
  Oiled Edge and Wolf Tooth work on any starting sword (Dual: +1 on the first hit; Fire: +1 burn).
- **Classes** (v1.23.0; cover, above the weapons; `og.dice.level.v1` `cls`, the Warrior's pick `wpn`, the Archer's `bow`):
  `D.CLASSES` = Warrior (24 health; weapon + Shield, Cleaver, Torch; the v1.21 hero, plus Fury from v1.25.0) and Archer (20 health;
  bow + Duck, Trap, Step Back, Nock: 5 cards, one gear slot free; opens after a run won, `open: 0`). A typed code plays its
  class even if locked. The practice fight is the Warrior's; the first Archer fight says a tip (`og.dice.tipA.v1`).
  A third class adds an entry to `D.CLASSES` (its `weapons`, `kit`, `hp`), a letter to `CODE_RE`, and its cards.
- **Fury** (v1.25.0, the Warrior's class skill; rules 2 codes only, `D.hasFury`, so R- / R3- / RZ- codes play as before; not in the
  practice fight): in `D.endTurn` each foe hit that reaches you (v1.37.0, issue #5: blocked or not, `took`; a Duck or Mirror stops it) gives
  `f.fury` +1, at most `D.FURY_MAX` 3 (event `furyup`). `D.place` on a card whose types hold `atk` (the weapon, Hammer, Bomb, Fang,
  Thorn Shield...) moves it to `f.furyOn` and sets `f.fury` 0 (event `fury`); `hitFoe` / `pierceFoe` add it to the first hit (after
  Weak). A card with no hit of its own (Fire Sword) deals it as a hit. `f.fury` lives in the fight, so it is 0 at each fight start.
  The "Fury +N" chip sits by your health (`#me-fx .fury`) and pops when it rises; the preview adds "(Fury +N)".
- **Class artifacts** (v1.25.0, `D.CLASS_ART`, `ARTS[id].cls`; not in `D.ART_IDS`, so seeded draws are unchanged): in `offer()`, on a
  rules 2 code, an artifact pick that would show as +5 health (one you hold, or the Lantern for the Archer) shows the class artifact
  instead, if you do not hold it and have a free slot. **Battle Drum** (Warrior, `drum`): `D.furyDmg` = stacks x2. **Prism Quiver**
  (Archer, `prism`): aimed dice get `v0` at `startTurn`; `D.prismChoices` / `D.prismSet` let one be v0-1, v0 or v0+1 (1-6) until
  placed. UI: rainbow ring (`.die.prism`, high contrast dashed + a ± mark); lifted, `.prism-pick` shows 3 buttons above it.
  Fresh-run sample (200 codes, elites / keyed chests / bosses): Archer 135 of 1665 offers change (Lantern picks), Warrior 0 (only
  dupes in a real run). The bot (`tools/dice-sim.js` `prism`) sets each aimed die to the number whose best move gains most.
- **Archer** (v1.23.0): **Aim** (`D.aim` / `D.unaim` / `D.cantAim`): once a turn one unused die goes to the Aim slot
  (`die.on = D.AIM`, `f.aimV`); next turn it is pushed after the rolled dice (`aim: true`), so roll indexes never move; unused, it
  is lost. **Duck** (6; +: 5-6 and block 1): `f.evade`, one hit of the foe's next move misses (other hits of a multi-hit land;
  `D.DODGE_KEEP` false = gone after that move). **Trap** (1-2; +: 1-3): `f.fweak` 2, the foe's hits -1 for its next 2 moves.
  Duck and Trap rest after use: ready again `D.COOL` (3) turns later (`f.cd`, `D.coolLeft`; the card says "Ready in N").
  **Step Back** (1-3 block; +: 1-4). **Nock** (any; the next bow shot this turn deals the die more, up to 4; +: +1; `f.nock`; v1.198.0 the user's number, 2026-12-25; v1.173.0 was half, round up).
  Bows (`D.BOWS`): Short Bow (1-4, deal it (`D.BOW_PLUS` 0 from v1.25.0; v1.23.1 had +1), twice; +: three times), Long Bow (v1.24.0, `many`: 1 to `per` (3, v1.25.0) dice a
  turn make one shot, `f.lb[c]` = { k dice, shot, raw }; the first die deals itself (+ Oiled Edge, Nock), each more die adds `D.LB_MORE`
  [1, 2] (+: 2) straight to the foe; Weak, Corrode, Mark and Nock count once a shot, on the first die; Wolf Tooth once, when the raw shot
  reaches 6; preview "6 +1 +1 = 8"), Crossbow (4-6, through Guard; +: 3-6),
  Acid Bow (odd: ceil(die/2), then Corrode +1; +: any die, odd +2 / even +1). **Corrode** (`f.corrode`, cap `D.CORRODE_MAX` 5):
  +1 per stack on every hit the foe takes (not burn), the hit first, then the stack. Oiled Edge and Wolf Tooth work on bows;
  the Lantern is offered to the Archer as +5 health. Bows open like the Warrior's weapons but count Archer wins only
  (`og.dice.level.v1` `wonA`, the best level won as the Archer): Short Bow always, Long Bow after an Archer run won,
  Crossbow after Archer level 1 won, Acid Bow after Archer level 2 won (`D.BOWS[].open`). Warrior wins open no bow.
- **Mage** (v1.26.0, reworked v1.30.0; `D.CLASSES[2]`, `cls: 'mage'`, opens with a run won on level 2+, `open: 2`): 18 health,
  **5 dice of 1-4** (`dice: 5`, `sides: 4`, `D.sides(s)`; `D.roll` / `D.rollT` take `sides`: the same draw scaled to 4 faces),
  drawn as purple triangles (`triFace` in dice-ui.js, `.die.tri`: the same square tap and drag box). Purple icons (`--cls-mage`).
  **The well** (v1.30.0: staff and Mana Well in one card; ids kept: `oak`, `firestaff`, `rune`, `storm`; letters O/F/R/S):
  the locked first card (`D.locked`), any number of dice a turn (`well: true`, `per: 99`), + after the floor 1 boss, ++ after
  floor 2, never at a camp, never dropped for a reward. Each comes with its kit (`D.STAFFS[].kit`) and Ward: Oak (Arc, Frost
  Lance; each die +1 mana, +: a 4 gives +2, ++: +3), Fire (Fireball, Fire Coat; Fire Coat burns 1 more, +: Fireball at 13 mana,
  ++: 11, `D.FIRE_AT`), Rune (Cold Hand, Frost Lance; Chill up to 4, +: Sap +1 turn, ++: Cold Crack leaves 1 Chill), Storm (Jolt,
  Arc; they cost 1 less; **Blood Price** curse `blood`: 1 health a cast, never the last, 3 a turn at most `D.BLOOD_MAX`,
  `D.bloodCost`; +: free on a turn a 4 went in the well, ++: a 3+, `f.wellTop`). `D.wellLv(s, id)`: the run's well level or -1.
  **Mana** (`f.mana`, 0 each fight, cap `D.manaMax` 15, kept between turns; Mute: half, round up since v1.33.0; `D.wellGain`).
  **Spells** (`CARDS[id].spell`, `D.cast` / `D.cantCast` / `D.spellCost` / `D.costBox` / `D.castPreview`): tap to cast, no die;
  `per` = casts a turn (Jolt 2, Arc 4, Fire Coat 2, Fireball, Cold Crack, Overload, Recast 1; others as mana pays). Numbers in
  `D.SPELL` [base, +] and `CARDS[id].cost`. **Shock** (`f.shock`, 0 each turn; `bolt` spells): Jolt (3: Shock +1, deal 2; +: 3),
  Arc (4: Shock +1, then 2 hits of Shock; +: each +1; 1/2/3 Arcs = 2/6/12). **Burn** (cap `D.FIRE_MAX` 5, Torch on top; ticks at
  End turn, then drops 1): Fireball (`full`: needs full mana, `D.fireNeed`; spends all; deal 10 + burn 5; +: 14), Fire Coat
  (`flame`, 3: +1 Aura (+: 2); the foe burns now, then burn -1; `f.flame` casts this turn: burn +1 each (Fire Well +2,
  `D.flameBurn`) when the foe's move is an attack, in `D.endTurn`). **Chill** (`f.chill`, cap `D.chillMax` 3, Rune 4; each foe
  attack uses 1: one hit fewer, or 2 less on a single hit, in `D.intent`; a guard waits): Cold Hand (3, +: 2: Chill +1), Frost
  Lance (6: deal 4 (+: 6), Chill +1), Cold Crack (`shatter`, 6: deal 4 a Chill (+: 5), then Chill 0). Ward (4: +4 Aura; +: 6),
  Siphon (4: deal 3, heal 1; +: heal 2; v1.35.0, was 2 / 3), Sap (3: foe Weak 2; +: 3), Mirror, Overload (all mana, floor(1.5x); +: +3).
  **Fireball and Overload: one all-mana spell a turn** (`f.allT`). **Recast** (`half`): your last spell (`f.last`: card, level,
  mana spent `cost`, card index `c`) again for floor(cost / 2) (+: 1 less), once a turn, and it counts as a cast of that spell
  (its `per` holds; Jolt twice, then no Recast of Jolt). **Aura** (`f.aura`; no block for the Mage): soaks hits after block in
  `D.endTurn`, kept between turns, 0 each fight, cap `D.auraMax` (12; Still Mind 18). Block from a shared card is half Aura
  (`addBlock`); Thick Boots / Iron Skin give full Aura. Mage pools `D.MPOOL` (Cold Hand, Frost Lance, Arc, Fire Coat, Focus,
  Siphon, Herbs, Cold Crack, Jolt, Sap) / `D.MRARE` (Fireball, Mirror, Overload, Recast); artifact draw `D.MART_IDS` (Lantern ->
  Spell Ink `ink`, Oiled Edge -> Still Mind `calm`); Wolf Tooth is the Mage's +5-health pick, so it shows **Mana Pearl** (`gem`,
  `D.CLASS_ART.mage`; up to `D.PEARL_KEEP` 5 mana carried in `s.pearl`). First Mage fight tip `og.dice.tipM.v1`. Stats
  `win_mage`, `win_oak`, `win_firestaff`, `win_rune`, `win_storm`. Pre-alpha: v1.30.0 changed what Mage codes make (no new code mark).
- **Guardian** (v1.28.0; `D.CLASSES[3]`, `cls: 'guardian'`, opens with a run won as the Mage: `open: 0`, `openCls: 'mage'`,
  read from `wonM`): 28 health; weapon (locked first) + Shield, Taunt, Spite Strike (v1.37.0, issue #5: `sstrike`, 1-4, spend all Grudge, deal `D.GTUNE.sstrike` 2 each; + 1-5; was the Cleaver). Steel blue-grey icons (`--cls-guardian` #4a5b6c).
  The class def carries the numbers a later meta tree may change: `hp`, `grudgeStart` 0, `grudgeMax` 10, `thornsFade` 1,
  `thornsMax` 5 (v1.30.1; 4 before; v1.31.0: Hit Back 3 a Grudge, was 2). **Grudge** (`f.grudge`, 0 each fight; v1.30.1): +1 for each foe hit that reaches you (`D.GTUNE.grudgeHit`), +2 instead when it gets past block (`grudgePast`) in `D.endTurn`, cap
  `D.grudgeMax` (Old Scar 15); none from a Mute move, none spent while Mute (`grudgeUse`). **Thorns** (`f.thorns`): each foe hit
  that reaches you (blocked or not; not dodged or mirrored) costs the foe your Thorns; a kill stops the move before you lose any
  health; -`thornsFade` at the end of each turn (after the foe move). **Taunt** (`taunt`, 1-3, rests 2 turns, `D.COOL.taunt` 3):
  `f.taunt`; `D.intent` turns a non-attack move into the foe's first attack (`firstHit`), with no status; the step still
  advances. Weapons (`D.SHIELDS`, letters T/S/M/B, opened by Guardian wins `wonG`): Tower Shield (free; 4-6, v1.30.1: block the die -3 (1 at least),
  Thorns +2; + 3-6; ++ +1; carries the **Heavy Plate** curse `plate`: attack cards 1 less a hit, `f.plate` in `hitSize`),
  Spiked Shield (1-3, v1.30.1: block 1, Thorns the die +1; + the die +2; ++ 1-4), Grudge Mace (2-6, die + all Grudge; + any die; ++ +2),
  Shove Shield (`bash`; 1-3, block the die, deal your block, then half of it (round up) is used up, `D.GTUNE.shoveSpend`;
  + 1-4; ++ +2). Numbers in `D.GTUNE`. Pools `D.GPOOL` (Hide Coat, Hold Fast, Get Even, Herbs, Buckler) / `D.GRARE` (Hit Back,
  Bramble Wall, Unbreakable); artifact draw `D.GART_IDS3` (Lantern -> **Bark Plate** `bark`: Thorns +1 a turn; + Brace); Wolf
  Tooth and Oiled Edge are its +5-health picks, so they show **Old Scar** (`heart`, `D.CLASS_ART.guardian`; Grudge 15, half
  carried in `s.scar`). Hold Fast keeps up to 6 block for the next turn (`f.hold` / `f.keep`); Unbreakable (`f.unb`) caps each
  hit of the next move at 1. First fight tip `og.dice.tipG.v1`. Stats `win_guardian`, `win_tower`, `win_spiked`, `win_mace`,
  `win_bash`. Shown names after the name check (ids stay): Get Even (`spite`), Hit Back (`retaliate`), Shove Shield (`bash`),
  Old Scar (`heart`), Hide Coat (`hide`).
- **Druid** (v1.61.0; `D.CLASSES[4]`, `cls: 'druid'`, tag "a shapeshifter", opens with a run won as the Guardian: `open: 0`,
  `openCls: 'guardian'`, read from `wonG`; design: offline-apps-design/shapeshifter/round3.md): 22 health, 4 d6, always rules 3.
  Codes `H` + beast letter (`RHB-` Bear, `RHW-` Wolf, `RHY-` Wyvern, `RHO-` Owl; `R3HO-48213`), opened by Druid wins (`wonD`,
  page pick `beast`). One beast a run (`s.weapon`); its card is the **Grove** (`grove: true`, slot 1, locked): up to
  `D.GROVE_DICE` 2 dice a turn, any face; pips add up in `f.grove`; at `D.groveNeed(s)` (12; Feral Oath +4) `transform` runs at
  once. A transform gives every attack / block gear card (`D.boostable`) one use of the beast's **boost** (`f.boost[c]`; Long
  Shape: 2 uses); a card with one left gets none more (no stacking); spent on the card's next use (`f.bst` while it resolves:
  `atk` on its first hit, `x2` each hit twice, `blk` on its first block, `burn` after an attack, `miss` 1 = `f.evade`, 0.5 =
  `f.halfE`: the next foe hit deals half); boosts end with the fight. `D.BOOST` [`-`, base]: Bear +2/+2, +3 attack/+4 block (v1.178.1: 5 -> 3);
  Wolf +2, hits twice; Wyvern burn 1 + block 1, burn 2 + half hit (Glide: a full miss); Owl (no boosts, the rest of the fight,
  `f.owl`; Grove shut): 1 free re-roll a turn (`f.orr`), then +1 die and every card +1 die a turn. Then the Grove **rests**
  `D.groveRest(s)` turns (3; Root Memory, Waking Bear, Long Run, Sky Grove: 1 less each, 1 at least; `f.restTo`, `D.restLeft`)
  and opens empty (`groveOpened`: Rain Bowl heals 2). Paths (`D.PATHS` bear/wolf/wyvern/owl) and beast trees add on-transform
  perks: `otDie` (block per die put in since it opened, `f.gdice`), `otCor`, `otWeak`, `otBurn`, `otBlk`, `otHeal`, `otImm`
  (no Weak/Clumsy: `ward` returns `'beast'`), `otImmAtk`, `otCoal`; beast tree keys `bAtk`, `bBlk`, `restDie` (Den Grove: dice
  while it rests, the pips wait), `rest1`, `owlRR`, `owlDie`, `owlDice`, `firstX2`, `emberG`, `missFull`. Kit: Claw (4-6, deal;
  + 3-6), Twig Fence (1-3, block; + 1-4), Seed (quest item: +`D.SEED_ADD` 4 pips once a fight, not on turn 1; Spare Seed twice).
  Quest **Ripe Grove** (`D.CQ_WINS.ripe` 10 wins holding the Seed; `D.WMODS.ripe`: once a fight a Grove die counts double).
  Pools `D.DPOOL` (Root Tap, Stag Ram, Fern Wrap, Den Rest, Seed Pod, Nettle Lash, Green Mend, Thistle Dust, Shift Step +
  Herbs, Buckler, Heave, Twin Luck, Field Kit) / `D.DRARE` (Sudden Grove, Hoof Storm, Shape Strike, Burl Guard): many have a
  "Grove resting" or "Grove open" line (`D.resting`, `D.groveOpen`; `groveOpen` cards are refused while it rests).
  **Belt items** (v1.77.0, the user: Shift Step 'wasted a card slot badly'): Shift Step and Sudden Grove (`CARDS[id].item`,
  `D.BELT`) are no longer cards. They sit on the fight's belt after Herbs (`s.belt` `[{ id, up }]`, `#me-kbelt
  [data-item]`), take no gear slot and no die, and are tapped once a fight (`D.cantItem`, `D.useItem`, `f.bu`): Shift
  Step ends the Grove's rest, or adds 4 when open (+: 6); Sudden Grove fills an open Grove (+: block 4). The pools keep
  their ids (same draws): `D.offer` turns that draw into `{ t: 'item' }`, then `{ t: 'itemup' }` (a 2nd pick, the +),
  then +5 health; an elite's rare draw is the item at + at once. `classPool` (events, Rope Bridge) skips them. An old
  save's card moves to the belt with its + (`D.beltFix` on `D.restore` and after a fight: in a fight it waits; a notch on
  it is lost; a toast says so once). The bot (`itemPick`) uses one when the turn's look-ahead gains 0.5 or more. Artifact
  draw `D.DART_IDS3` (Oiled Edge -> **Moult Charm** `moult`: Grove resting, block 1 a turn; Lantern -> **Rain Bowl**
  `rainbowl`); Wolf Tooth is its +5-health pick, so it shows **Pocket Acorn** (`acorn`, `D.CLASS_ART.druid`: up to 4 Grove pips
  carried in `s.acorn`). **Feral Oath** (`p-feral`: each transform heals 3; the Grove needs 16; v1.87.0 a Druid signature box,
  opened by a Magician task; was a pact). Twin Bond fits the Druid. Hero tree: class tree (A Grove: First Bud, Long Shape, Moon
  Call, Wide Grove / Brim Over, Root Memory; B Wild: Tough Twigs, Soft Moss, Thick Fur, Spare Seed / Long Claw, Catch
  Breath) and 4 beast trees (`M.WT`). The tree screen groups the classes (option C): Common / Classes / Pacts, a class row
  (`#tr-cls`), then Class + weapon trees. Bot (`tools/dice-sim.js` `druid()`): pips 0.7 each (Owl 0.9), boosts held, the Owl,
  the half hit; `phase2` +60 (the L5 boss). Stats `win_druid`, `win_bear`, `win_wolf`, `win_wyvern`, `win_owl`. Names checked
  (web + every Pip Climb name): Wide Bowl -> Rain Bowl (a Crimson Desert item), Grove Sprout -> Ripe Grove (a Blockshock boss),
  Roar -> War Growl (the Orc's move), Blood Trail -> Red Trail, Flame Burst -> Fire Skin (a Pokemon move), Smolder -> Hot Ash
  (a League of Legends champion); round 2 dropped 16 more.
- **Magician** (v1.70.0; v1.82.0 **Magician 2**, design offline-apps-design/magician-2; `D.CLASSES[5]`, `cls: 'magician'`, tag
  "poker hands", opens with a run won as the Druid: `open: 0`, `openCls: 'druid'`, read from `wonD`): 13 health, **10 d10 a
  turn** (`dice: 10`, `sides: 10`, `D.KDICE`), always rules 3, **no gear**. Code letter `K`, no subclass letter (`RK-48213`,
  `R3K-48213`; `D.HANDS_W`: one subclass, **Hands** `hands`, locked in slot 1 and never shown as a card). A fight
  (`f.hands`): roll 10 (`handDeal`, stream 7, die index 0-9, re-roll k = 300 + n). A die placed in **Zone A** or **Zone B**
  (`x.z`, `D.kPlace`, `D.kSwap`; exactly `D.KSIZE` 5 each) is kept: `D.handReroll` rolls only the dice not placed, locked or
  Magic (`D.kFree`). `D.HAND.rr` **2 free re-rolls a turn, shared by both zones** (`f.hrr`, `D.handRR`: Worn Chip +1,
  Warm-Up +1 on the fight's first turn, Frozen / Heavy Dice / Heavy Wager -1 each), then the fight's spare ones (`f.rrLeft` /
  `f.trr`). `D.playHand` plays both (only when `D.cantPlay` is ''): the zone marked to clear a foe die first, then Zone A,
  then Zone B (`f.hn` 2); then End turn. A zone is the best its dice make in `D.HAND_IDS` order (`D.handRank`; straights 1-5
  .. 6-10, no wrap; a flush is all odd or all even); `D.handEval(s, vals, magic, zone, half)` gives its numbers (`D.HAND`,
  shares round down, 1 at least; v1.82.0 tuned: hits and blocks x0.8, statuses about half; v1.86.1 the hand ladder: each
  hand is worth more than the one below it, Two Pair one status, Three blocks, Full House hits on both numbers and heals,
  `tests/logic-magician.test.js` pins the order); `D.zoneNow`, `D.handText`, `D.handRules` (name, text, a 5-die example: How to play, the Hands lookup, the Library,
  the glossary), `D.handLook` (the lookup's marks: 'A' / 'B' / 'A B', 'can', '', 'used'). **Five of a Kind** (any number,
  the user): clear your Weak, Clumsy, Frozen and Mute, hit `fiveX` a third of the foe's max health (its block soaks first),
  heal `fiveH` 10; **once a fight** (`fiveOnce`, `f.fiveN`, `D.fiveMax`, `D.noFive`), after that (and with a Magic die) it
  plays as Four of a Kind. **Encore** (`encore`, the Magician only): twice a fight (the 2nd heals `encoreH` 0: sims); rare: a dud
  artifact pick or a Big / Small Die shows Worn Chip, then Encore once Worn Chip is held. Foe dice (option B, the user): no
  die goes on one (`D.cantFd`); before Play mark ONE zone (`D.kTrade`, `f.kt` / `f.ktj`): its top die (Stone Weight: top
  two added; Lancet +2) clears that foe die when as high, else chips it (`D.tradeVal`, `fdApply`; Bone Splinter: any, and a
  die is locked next turn); that zone plays at half (`D.HAND.trade`, round down). Locks (`x.lock`, `D.LOCK`): Hex, Cobweb,
  Bone Splinter and the traits Dice Thief, Sticky, Doubles lock a die (rolled, never re-rolled, still placed): always 10 dice.
  Paths (`D.PATHS.hands`): **Loaded** `kLo` (no 1s; ++ no 1-2) and **Wild** `kWild` (a Magic die once a turn, `D.magic`;
  ++ twice). Hands- (the start): Zone B hits `D.HAND.dn` 1 less. Rewards: a gear pick is **hone** (`{ t: 'hone', id, n }`,
  `s.hone[id]`, `D.HONE` +1 a level, `D.HONE_MAX` 2; elite: 2 levels; a hand at ++ shows +5 health), pools `D.KPOOL` /
  `D.KRARE`; camps hone for `D.upCost`. Statuses: Frozen 1 re-roll fewer (`f.frz`); Mute: no Burn, Chill or Weak from zones.
  Traits: Dull (a 1 in the zone), Odd or Even (by turn), Spiked (a 10 in a zone that hits), Nettle Skin; Sting and Brace
  never (all 10 placed). Artifact draw `D.KART_IDS3` (Oiled Edge -> **Felt Glove** `glove`: High Card and Pair +2; Lantern
  -> **Silk Scarf** `scarf`: Zone A blocks 2); Brace, Pebble Pouch and Early Die are duds (`kDud`), so they show **Worn
  Chip** (`chip`, `D.CLASS_ART.magician`: 1 more re-roll a turn), then Encore. Quest **Full Deck** (`D.QUESTS` deck, on from the
  run start: no gear; `s.deck` bits, `deckTick`): all 9 hands once a run (a Five past its once a fight ticks; a Magic Five does
  not) -> **Showman** (`s.showman`): the first play of each hand in a fight (`f.shown`) gets one of `D.SHOW` (`D.showRoll`,
  stream 23: deal / block `D.SHOW_N`, heal, move your status to the foe or with none `f.imm5` immunity in `ward`, a Magic die
  next turn `f.smag`); the bot values both (`kExtra`). No notches (`D.notchOn` false;
  Cold Forge, Still Pool, Fallen Climber's pack and Shouting Cave's drop are shut; Mossy Shrine hones a random hand). Trail
  Gifts: no Laden Pack or Thin Pack; Spare Throw is a spare re-roll at level 5 too. Pacts: Glass Heart, Cornered, Paid Rolls
  as written; Chain Roll (a 10 in the turn's roll: +1 re-roll; three 1s: 1 health); Heavy Dice (each die 1 higher, 1 re-roll
  a turn); **Heavy Wager** (`p-wager`: Three of a Kind or better deals half again, 1 re-roll a turn; challenge: a Straight,
  a Flush, a Full House and a Four of a Kind in one fight at level 2+, `s.ach.hands`). Hero tree: class tree (A Hands:
  Warm-Up, Sharp Pairs, Chip Call, Long Runs / Full Tables, Second Act: Zone B hits 1 more; B Stage: Top Hat, Tip Jar, Silk
  Lining, Quick Shuffle / Smoke Puff: Pair and Two Pair block 2, Catch Breath; Sharp Pairs: Pair and Two Pair deal 2 more) and the Hands tree (`M.WT.hands`). Page
  (dice-ui.js `renderHand`, `#hand`): `#kz-A` / `#kz-B` (Zone pick, Clear a foe die, live hand name "so far", effect line,
  the clear / chip), the dice not placed (`#hand-dice`), tap (to the picked zone), tap-tap swap, tap twice out, drag
  (pointer; a ghost), Re-roll N, Magic / Sly / Flip, Play both, End turn; the **Hands lookup** sheet (`#hand-sheet`,
  Escape closes). Every Magician die is a **d10 shape** (`DiceLib.D10`: a pentagonal trapezohedron face-on, the kite face
  with its side facets, the number in the kite; `.kdie`, the small `.kd10` in examples; art.js `d10()` on the cover). Bot
  (`tools/dice-sim.js` `magicianTurn`): every split of the 10 (126, both ways round) from a cache of zone hands; re-roll with
  the best of three keeps (the made dice, every number shown 2+ times, the two most common numbers) when 12 seeded rollouts
  beat playing now (a spare one for a gain of 3+, 6 with Paid Rolls); Sly / Flip / Magic where they lift the split; a zone
  clear when it saves more than the half zone costs. Fight fx (dice-fx.js): `pre` / `post`, `PF.banner` for Flush,
  Straight, Full House, Four and Five of a Kind. Stats `win_magician`. Names checked: Encore is used by no other Pip Climb
  name.
- **Armsmaster** (v1.94.0, design offline-apps-design/magician-umbrella/README-v2.1.md): a secret Magician subclass
  (`D.HANDS_W` id `arms`, letter A, code `RKA-48213`; `D.isArms`). The Hands subclass is called **Cardician** in UI text (id
  `hands`, `RK-` codes and saves unchanged). No rolled dice: every turn the values 1, 2, 3, 4 (`D.ARMS_DICE`;
  v1.132.2: always 4, `noGain` is true for it, so no reward, artifact, gift, Sling Stone or Chain Roll adds a die; Spare Throw
  makes turn 1's 1 a 4, design 5; `D.restore` no longer gives it the Cardician's 10 dice and mends saves that got them).
  v1.134.0 (offline-apps-design/arms-forms/README.md, the user's rulings): Temper is each form's own + / ++ (`D.ARMS_UP`
  texts, `armsForm` in dice.js), not +3 a step to every hit and block; the Finale +3 stays. Tempered Crossbow, Tower, Fire and
  Acid take more values (`D.ARMS_NEED`). Sword+ is ready again once a cycle (`f.usr`); Grudge Mace+ adds the health lost
  since your last turn (`f.uhurt`); Jolt++ a 4 stuns once a fight; Ward+ keeps up to 3 / 6 block; Cold Hand++ lifts the Chill
  cap by 1 this fight; Spiked++ stops Thorns fading. 12 health (`D.ARMS.hp` -1). Sims (500 codes, jobs 2, L3, bot counts
  Chill): empty tree 14 -> 3.4, full + all threats 27 -> 28.4.
  The 16 forms are its gear (`g.box` 0-3, `D.ARMS_BOX`: Sword, Bow, Shield, Spell; the Spell box is `ujolt`, `usap`,
  `uward`, `ucold`, no well). One value a box a turn (`f.ubox`); each form once a cycle (`f.ucyc[box][id]`); a box whose 4
  forms are used resets at the next turn start (a thrown Long Sword comes back). A value out of a form's range misfires:
  deal `D.ARMS.misfire` 1, no bonus, the form used. **Temper** (`g.t` 0-2, never `g.up`: the weapon cards' + are paths):
  each step +`D.ARMS.temper` 3 to the form's hits and blocks (`f.utmp`; Sap / Cold Hand +1 Weak / Chill, the Fire Sword +1
  burn). **Finale**: the use that completes a cycle +`D.ARMS.finale` 3. **Tower Guard** (always on, no value): block 2,
  Thorns +1 each turn (Mute: no Thorns; Thorns cap 5, fade 1). Gear picks and dice rewards are `{ t: 'temper', n }` (rare: 2
  steps; all ++: +5 health); camps and the Gold Camp sell one for `D.upCost`; re-roll picks and dud artifacts (`aDud`:
  Pebble, Early Die, Spare Die, Worn Chip, Encore, Felt Glove, Silk Scarf) are +5 health. Taking one opens phase `temper`
  (`s.tOffer`; `D.temperForm`, `D.temperBack`). Its own weapon tree `M.WT.arms` (W keys `uHit` every hit, `uOpen` first hit
  of a fight, `uFin`, `uSec` 2nd hit a turn, `uGuard`, `uWeak`, `uTrap` Trapdoor, `uBlk`, `uCards`); the Magician class tree
  stays the Cardician's (its health, gold, camp and Catch Breath boxes count for both). **Unlock**: `M.ARMS_NEED`, a won run
  (any level, Zen, never the tutorial) with each of the 16 Warrior, Archer, Guardian and Mage weapons (`st.won.w`, old saves
  via `M.winFill`); `M.armsCheck` writes `st.armsOpen = 1` (kept). `M.winFill` never gives an old Magician win to it. The
  cover shows a locked `?` card (won n/16; a tap lists the weapons still to win); an `RKA-` code does not start while
  locked; the Library's Show all keeps it hidden. UI (v1.108.0, the paged board): one page a box (`armsPage`, Swords, Bows, Shields,
  Spells; its 4 forms 2 x 2), a big Left / Right that wrap, a strip of 4 tabs (tap to jump; the value placed there this turn, 4
  cycle dots), ← → keys, the page name in a live region (`#apage-live`); a placed value goes on to the next page with a move
  (`armsNext`: in order, wrapping; none left: it stays), a new turn stays on the page, a new fight opens Swords; the page
  slides in 0.25 s (none with reduced motion or Speed Off); the last form of a cycle has a Finale +3 tag, used forms greyed with a tick, the Tower Guard card; no Re-roll button. Bot (`tools/dice-sim.js`
  `armsTurn`): every way to give the values to boxes, each scored by its gain less 0.5 of the best its form could do now;
  the top 4 played out; Temper by `TEMPER_RANK`. Golden rule (500 codes, jobs 2, level 3, on v1.93.0's bosses; W A M G D K + Armsmaster): empty 0 0 1 0.2 0 0 + 9.2; empty + all threats 0 0 0 0 0 0 + 0; full + all threats 22.6 13.8 11.4 16.4 29.8 21.6 + 24.6 (the others unchanged by this build: no shared numbers moved).
- **Freeing dice** (v1.95.0, the user's ideas): two shared cards that take any die and an artifact. **Shake Off**
  (`shake`, every class's common pool, `D.SHARED`): clear your statuses (`f.weak`, `f.clumsy`, `f.freeze`, `f.mute`; a card
  Frozen this turn, `f.frozen`, thaws), then heal `D.FREE.heal` (+: 1 more). **Slip Free** (`slip`, every rare pool: `D.RARE`,
  `D.ARARE`, `D.MRARE`, `D.GRARE`, `D.DRARE`): block `D.FREE.blk` (+: 1 more; the Mage: half as Aura, the shared-card rule),
  then `freeDie`: the highest die a trait holds (`die.stuck` thief / sticky / pair), else a die Hex, Cobweb, Bone Splinter or
  Swift took this turn (`f.took`, counted in `startTurn`; the die not rolled is rolled now, index `f.rolled + f.freed`, same
  seed), else the die put on it comes back rolled again (like the Lucky Coin, Restless Die too). **Loose Knot** (`loose`,
  last in every rules 3 artifact draw): once a fight (`f.looseUsed`), at a turn start, `freeDie` runs on the first die a foe
  takes or holds (`f.looseT`, `f.looseHow`: the turn's line, the bag's 'used'). The Magician (no cards): the Loose Knot
  unlocks its lowest die a foe locked (`D.LOCK`), so it can re-roll. The Armsmaster (no cards): a Hex or Cobweb takes the
  last value; the Loose Knot gives it back (a Hex's 4). Names: Clean Slate is the Pip shop item, Free Hand is Macromedia
  FreeHand (and near Hands, Cold Hand): Shake Off, Slip Free. Bot (`tools/dice-sim.js`): `statusV` in `value` (what your
  statuses still cost), Slip Free looks one move further (`UTIL2`: its block plus the best move with the freed die),
  `mageDice` rules for both, `ART_RANK.loose`. Golden rule (500 codes, jobs 2, level 3, legal tree;
  W A from rules 2 codes, unchanged, then the rules 3 SN ASN, M G D K + Armsmaster): empty 0 0 0.2 0 1.2 0.2 0 0 + 9.6;
  empty + all threats all 0; full + all threats 22.6 13.8 21 12.8 11.8 20.8 26 18.6 + 24.6. `tools/free-sim.js`: offers,
  picks and win % of runs that hold each new item.
- **Rules 3** (v1.26.0): **Mute** (`f.mute`, one turn, `D.STATUS.mute`): from `D.FX3` (one move each of Spider, Ghost, Orc,
  Dark Knight, Witch, Small Wyrm) and every elite's first hit move (`D.fxOf`). Warrior: the Mute hit gives no Fury and a muted
  turn uses none; Archer: `D.cantAim` refuses (a die aimed before is kept); Mage: half mana from the well; Guardian: no Grudge. **Brace**
  (`brace`, every class): at End turn each unused die is 1 block (Mage: 1 Aura per 2). Drawn from `D.ART_IDS3` /
  `D.MART_IDS3` (the old list + Brace at the end), so rules 1 and 2 artifact draws are unchanged.
- **Archer rewards** (v1.23.0): Archer runs draw from their own pools; Warrior runs keep `D.POOL` / `D.RARE`, so Warrior codes
  give the same rewards (pinned in logic-dice). `D.APOOL` (fights): Quick Shot (1-2: hit die+3 twice; +: 1-3), Cloak (4-5:
  block die+2, foe Weak 1 since v1.36.0; +: 3-5), Fire Arrow (even: ceil(die/2)+3, burn 2, burn cap `D.FIRE_MAX`; +: burn 3), Mark
  (v1.36.0: 4+, the next hit from any card deals double, `f.markX`; +: 3+), Herbs (shared), Split Arrow (any: the die back and a copy, then rests `D.COOL.split` 2,
  i.e. skips a turn; +: copy +1), Sling Stone (any: deal 1, a hit, so Mark and Corrode count; `f.sling`: 1 more die next
  turn only, never more than 1; +: deal 2). `D.ARARE` (elites, upgraded; keyed chests, not): Volley (two dice, same number:
  1st hits for itself, 2nd for itself +4, `f.vol`; +: +5), Smoke Bomb (v1.36.0: 1-2: every hit of the next move misses, `f.dodge`,
  rests 2; +: 1-3), Big Quiver (a gear card, not an artifact: any die comes back next turn, a 2nd Aim, `f.aimV2`; +: +1),
  Magic Quiver (any; `D.MAGIC`: 1-2 Steel Arrow 5 through Guard, 3-4 Fire Arrow ceil(die/2)+2 burn 2, 5-6 Acid Arrow 5
  Corrode +2; +: +1 damage each). Numbers in `D.TUNE` (tuned with the sim). None of these are bow shots (Nock, Oiled Edge,
  Wolf Tooth: bows only).
- **Class colours** and **light only** (v1.23.0): see DESIGN.md (Pip Climb). `D.cardCls(id)` says which class a card is.
- **Type marks** (v1.25.0): a 4px strip (`tyStrip`, no shapes) and a 12px coloured shape after the name (`tyMark`, `.tym`);
  fight cards with an 11+ letter name show the mark under the need tag (`.mk-r`). Long Sword is atk + def from its base.
- **Card types** (v1.24.0): `D.cardTypes(g)` = the card's `types` (its + may have its own `up.types`), else `[kind]`; the first is
  the main one (`kind`). `D.TYPES` names them (Attack, Defense, Utility), `D.typesText(g)` says them. Two-type cards: Thorn Shield
  def+atk, Fang atk+def, Sling Stone atk+util, Dual Swords+ and Long Sword+ atk+def (Duck+ dodges and blocks: both Defense, one type).
  Shown as a strip on fight cards, reward/camp picks, the Gear list, How to play (`th[data-card]`, tags added from the data) and the
  glossary. Colours and shapes: DESIGN.md (Pip Climb).
- **Gear order** (v1.24.0): `s.order` = indexes into `s.gear` in the order you see them; `D.gearOrder(s)` mends a missing or broken
  one; `D.moveGear(s, from, to)` (places, not indexes) works on the map, a reward, a chest or a camp (`D.cantMoveGear`), never in a
  fight. `s.gear` itself stays in the order you got the cards, so camp upgrade offers and the Frozen card (both picked from it) and
  the fight rules never depend on the order. `D.take` keeps it (a new card goes last; a dropped card's place closes). UI: a Gear
  button on the map and at a camp opens `#gearsheet` (drag by the dots, up / down buttons, Escape or Done to go back).
  Save `og.dice.v2` key, format `v` 3 (`D.SAVE_V`); a `v` 2 save restores with the order it had.
- **Heavy Hilt** (v1.23.0 to v1.38.0): the Dual Swords' curse, gone in v1.39.0 (issue #10; a save holding `hilt` drops it on load).
- **Slow Crank** (v1.23.1): a curse artifact (`D.ARTS.crank`). Every Crossbow run (RAX-, any level) holds it: turn 1 of
  each fight rolls 1 fewer die (never under 1); the dice it does roll are the same faces (`D.roll` is per die index).
  Archer codes are live from v1.23.0: never change what a code generates (maps, foes, rolls, reward offers); rule and number changes are fine.
- **Statuses** (v1.21.0, rules 2 only; `D.FX` beside each foe's moves, same length, so maps are unchanged): Weak (your
  card hits -1 each), Clumsy (card block -1 a use; not Thick Boots / Iron Skin), Frozen (next turn one usable card,
  `mix(seed, 9, floor, room, turn)`, takes no die; v1.30.1: never the locked slot-1 card, and `D.canAct` false lights End turn). The number is your turns. Shown in the red box ("+ Weak 2") and as
  chips by your health; a lifted die previews each card (`D.preview`: "4 ×2, Weak −1 each = 6").
- **Restart** (v1.21.0, Pause in a fight, with a confirm): Restart turn / Restart battle put back the run as it was when
  the turn / fight began (`s.snapTurn`, `s.snapFight`, JSON in the save, so it works after a reload; seeded rolls come
  back the same). Not after death (the run is over). `s.restarts` counts them: run-over screen, share text
  (`Restarts N`, read back by Paste), On this code. No score change. Time keeps running.
- **Gear** (16, each with an upgrade +): Sword (any: deal it), Shield (1-3: block),
  Cleaver (2+: cut in two), Torch (v1.39.0: 5-6, burn 3 `D.TORCH_BURN`, once a fight, no +; was 6, burn 2); rewards:
  Twin Daggers (1-3: deal it +2, Fury +1, twice; v1.36.0), Hammer (5+: +3), Spear (even: +2),
  Bow (odd: +2), Buckler (4+: block), Herbs (v1.31.0 card, any die, 2 a turn; a potion since v1.35.0, above;
  the card stays only for old saves, `D.herbsHeal`), Lucky Coin (1-3: roll
  again), Whetstone (1-5: +1), Net (5+: foe skips a move, once), Bomb (6: 12,
  once), Fang (4+: deal, heal 1; +: 2; v1.35.0, was 2 / 4), Thorn Shield (1-2: block and deal). Carry 6.
- **Foes**: floor 1 Bog Rat, Mud Slime, Cave Bat, Goblin, boss Big Toad;
  floor 2 Skeleton, Cave Spider, Ghost, Orc, boss Stone Golem; floor 3 Dark
  Knight, Witch, Grey Wolf, Small Wyrm, boss Bone King. Moves loop in order
  from a seeded start.
- **Guard and traits** (v1.31.0, every code; `D.foeTraits(s, kind)` draws both at the fight's start on stream 13
  (seed, floor, room); threats add after the code's draws). **Guard** (`f.guard`): the foe's block at the start and again
  at the start of each of its turns (`foeMove`: `f.block = f.guard`, a Guard move adds on top). `D.GUARD` [min, max] by floor:
  fight 0 / 0-1 / 0-2, elite 0-1 / 0-2 / 1-3, boss 0-1 / 1-2 / 2-3. The Crossbow and the Steel Arrow go through block.
  **Traits** (`f.traits`, `D.TRAITS`; the floor sets which (`stage`), `D.TRAIT_N` by level how many: fight 0 / half 1 / 1 /
  1 / 1 / 2, elite 1 / 1 / 1 / 2 / 2 / 2, boss foe traits 0 / 0 / 0 / 1 / 1 / 2 plus 1 boss trait always). Floor 1: Dull
  (a die showing 1 does 1 less: its first hit, block, mana or heal; `f.cutA`), Swift (v1.91.1, issue #16: turn 1 rolls half your dice, round down, 1 at
  least; was a free move before turn 1, `f.opening`), Greedy (2 gold a hit past block), Spiked (a 6 on an attack card costs 1). Floor 2: Thick (block from
  dice -1), Hungry (heals 2 after a turn it lost no health), Grows (hits +1 every 2nd turn), Hex Touch (the first hit past
  block: Weak 1). Floor 3: Sticky / Doubles (a die marked `stuck` at the turn start: no card, Aim or re-roll; Brace and
  Sting skip it), Sting (each unused die costs 1 at the end of your turn; it can kill), Bitter End (3 when it dies). Boss
  traits: floor 1 Rising Tide (guard +1 a turn, `D.TIDE_MAX` 4 more at most), Nettle Skin (your first card or spell a turn
  costs 1); floor 2 Odd or Even (odd turns: odd dice block 1 less, `f.cutB`; even turns: even dice deal 1 less, `f.cutD`),
  Call Help (one foe a fight in this game, so: at half health, once, block 6 and hits +1, `D.HELP`), Rage (a hit of 8+ makes
  its hits +1); floor 3 Two Phase (at half health: guard +5, hits +2, `D.PHASE_T`), Dice Thief (your highest die each turn).
  Trait health costs outside the foe's move (Spiked, Nettle Skin, Bitter End) never go below 1. The page shows guard as a small
  shield number and traits as small marks after the foe's name (a boss trait red); a tap opens `#foe-tip`. Shown names after
  the name check: Bitter End (design: Last Gasp, a Magic card), Nettle Skin (design: Mirror Skin, a Diablo III rune).
- **Rewards**: a fight gives 2 gear + 1 pick (+5 max health, a hot meal: heal 8 (v1.35.0, was 10; `D.MEAL`),
  or +1 re-roll); a boss gives an artifact, one more die, +5 health; an elite rare
  gear+, an artifact, +1 re-roll; a keyed chest gear, an artifact, health. Offers come only from the
  seed and the room; gear you already have shows as its upgrade.
- **Codes**: `R-` + 5 digits, Daily `R-yymmdd` (js/run.js); a level adds its mark (`R3-`, `RZ-`); a weapon adds its
  letter after the level (v1.21.0: `RS-` Sword, `RD-`, `RL-`, `RF-`; `R3D-48213`). A code with a letter plays rules 2
  (the status moves); a code with none is the Sword on rules 1, exactly as v1.20 (tests pin both). New run and Daily
  always add the letter. v1.23.0: the Archer is `A` + a bow letter after the level (`RAS-` Short Bow, `RAL-` Long Bow,
  `RAX-` Crossbow, `RAA-` Acid Bow; `R3AX-48213`); bow letters are read only after the `A`, so they never clash with S/D/L/F.
  Archer codes play rules 2. Parse/format live in `dice.js` (`CODE_RE`, `D.parseCode`, `withLevel`); `js/run.js` stays
  game-neutral (digits, daily, share, paste). Same map, foes and dice as the same number on any letter (tests).
  v1.26.0: the Mage is `M` + a staff letter (`RMO-` Oak, `RMF-` Fire, `RMR-` Rune, `RMS-` Storm; `R2MS-48213`), always rules 3.
  An `N` after a Warrior or Archer weapon letter is rules 3 (`RSN-48213`, `R3AXN-48213`); New run and Daily pass
  `D.RULES_NOW` (3) to `D.randomCode` / `D.dailyCode`, so new runs get it. `N` with no weapon, or on a Mage code, is refused.
  A code without the N plays rules 1 or 2 exactly as before (pinned: `PINNED`, `FINGERPRINT`, `V124_PRINT`, `offerPrint`;
  rules 3 vs rules 2 maps / foes / dice / offers equal but for Brace picks; Mage prints `MAGE_PRINT`).
  v1.28.0: the Guardian is `G` + a weapon letter (`RGT-` Tower, `RGS-` Spiked, `RGM-` Grudge Mace, `RGB-` Shove; `R3GM-48213`),
  always rules 3; `N` on it is refused. Guardian prints `GUARD_PRINT`.
  v1.19.0 changed what codes make once, before any were shared. The same code gives the
  same map, foes, offers and dice. A die is `Dice.roll(seed, floor, room, turn, die index)`,
  so extra dice or what you did earlier never shift a roll. NEVER change
  `Run.mix()`, `Run.stream()`, the foe and card tables or the draw order:
  shared codes depend on them (tests pin R-48213).
- **Score**: fight 100, elite 250, boss 300, chest or camp 20, 20 a fight won in
  3 turns or less, 10 per health left on a win; × the level. Share text (code, result, points, time, rooms);
  **Paste a result** reads one back into the **On this code** table
  (`og.dice.results.v1`).
- **Practice fight**: before the first run, a Straw Dummy with fixed dice
  walks through Roll, Sword, Shield, Torch, End turn, Re-roll, Cleaver. Skip any time;
  replay with How to play, Practice fight. Done is kept in `og.dice.tut.v1`.
- **Save**: `og.dice.v2` (format `v` 3 from v1.24.0, adds `order`) after every move; reload, Exit and a hidden page pause. A
  `og.dice.v1` run (v1.18 and before) is dropped once with a note on the cover.
  Stats `dice`: runs, runs won, streaks, best score, Best level won, rooms, foes, bosses, daily runs.
- **Motion**: hits, blocks and heals float up as numbers; the foe shakes, leans before
  it hits; the screen jolts; health bars drain with a red lag; a placed die flies in.
  Under 400 ms, off with Effects, no movement with reduced motion.
  v1.68.0 (`dice-fx.js`, `window.PF`): ink stamp numbers (`.pf-stamp`; block / guard soak grey with the number struck
  through, then the rest hits 300 ms later), a ghost bar that waits 380 ms then drains (green and leading for a heal),
  a pencil ring and pulse on a new status chip (`PF.snap` / `PF.rings` diff the chips), a red edge on a foe hit, a big
  stamp from 20 (`PF.BIG`) and a "Big hit!" banner from 30 (`PF.BANNER`). The foe's turn (`foeWords` fx list; a
  Swift fight opens with a 'Swift: half dice this turn' banner, v1.91.1) is `PF.seq`: one step each 350-400 ms at Normal (a block then hit 650 ms), bars step down from the
  start health, the tray dims, the dice roll in at the end. Input waits only then; a tap / Space / Enter / Esc skips to
  the end and that tap is swallowed. Fight speed `og.dice.speed.v1` (Pause): normal (default), fast (x0.5), off (no
  motion, stamps sit still then fade, no wait); reduced motion and Effects off act as off. UI only: D.place / D.endTurn
  events, rules, sim and bot are untouched; the message line (screen readers) is said once, as before.
  v1.166.0 (design offline-apps-design/pip-ux): **fight backdrop** (`fight-bg.js`, `window.PCBack`, no DOM in `build`):
  the floor's place behind the foe row in the map-art hues: sky wash, far skyline (hills, dunes, volcano, cave),
  mid props cut by the right edge, a ground strip the portrait stands on; floor 1-3 and the secret floor 4; a boss
  fight gets a darker wash, a crown flag and 8 faster bits. Up to 8 light bits (leaves and sand drift left, embers
  rise, gold glints; CSS, transform and opacity only). Built once per fight and on resize (`fightBg`, a key of floor,
  boss and size); no line in the HP band; still with Speed Off, Effects off or reduced motion. **Hit-stop**: the foe
  holds its knocked pose 40 / 70 / 120 ms (`PCBack.stopMs`: under 10 / 10-19 / 20+; not for burn ticks), and the
  bits hold too (`PCBack.hold`). **Tell**: the next-move chip flashes red as the foe leans in. The "blocked" stamp
  sits over your bar, so it never covers the hurt number by your health.
  v1.166.0 F8 (user report: "Short Bow shows [?] - 2, I put 3, it deal 5"): a bow shot's extras that the card face did not
  show (Opening Shot on the fight's first bow shot, Nock, Oiled Edge, the weapon tree's flat adds, Fury, a Deep notch,
  Light Draw, Quick Draw) are named by `D.bowParts(s, c, v)` (dice.js, read-only, the same rules as `bowShot`) and
  `D.bowSum`: the card gets a tag while no die is lifted ('+4 this shot', Short text '+4'; its label lists them), the lifted
  die's preview says 'Deal 5: 3 -2 +2 Opening Shot +2 Nock', and the hit line 'Short Bow hits for 5 (3 -2 +2 Opening
  Shot +2 Nock)'. Not for a Long Bow's 2nd+ die, a Spill Shot bounce or the Armsmaster. No rule changed.
- **Balance**: `node tools/dice-sim.js 500 [level] [weapon letter] [full | fullx] [all]` (a greedy bot, one move of lookahead;
  `full` = one box of each pick pair, `fullx` = both, `all` = every threat at its top rank).
  v1.21.0, 500 codes, runs won L0 / L3: old codes 32.4 / 8.4%; Sword 24.8 / 4.6; Dual Swords 36.4 / 10.8;
  Long Sword 22.6 / 4.6; Fire Sword 22.8 / 7.2.
  v1.23.0 (Dodge 6, rests 3, Step Back 1-3), 500 codes, L0 / L3: Short Bow 20.4 / 4.2%; Long Bow 24.6 / 4.8; Crossbow 30.8 / 6.6;
  Acid Bow 34.0 / 7.4; Dual Swords with Heavy Hilt 26.2 / 5.0 (was 36.4 / 10.8). Weapon arg `AS` `AL` `AX` `AA` for bows.
  v1.23.0 with the Archer reward pool (`D.TUNE` quick 3, fire 3, cloak 3, mark 4, sling 1, volley 4), 500 codes, L0 / L3:
  Short Bow 17.2 / 0.0%; Long Bow 26.0 / 1.6; Crossbow 33.6 / 4.8; Acid Bow 25.6 / 1.2 (Sword 24.8 / 4.6).
  v1.23.1 (Short Bow +1 a shot, `D.BOW_PLUS`; Crossbow carries Slow Crank), 500 codes, L0 / L3: Short Bow 37.8 / 0.8%;
  Crossbow 31.4 / 4.0 (Long Bow, Acid Bow unchanged; Sword 24.8 / 4.6).
  v1.24.0 (Long Bow any number of dice, `D.LB_MORE` [1, 2]), 500 codes, L0 / L3: Long Bow 40.4 / 5.6% (was 26.0 / 1.6); Sword 24.8 / 4.6.
  Not tuned further (15.6 points over Sword at L0; the user decides).
  v1.25.0 (locked weapon, + / ++ after bosses, Long Sword split, level 3 = 2 picks and 4 dice), 500 codes, runs won L0 / L3 / L4 / L5:
  Sword 35.4 / 11.2 / 8.8 / 2.2% (was 24.8 / 4.6 / 2.0 / 0); Dual 33.2 / 11.4 / 8.0 / 1.4; Long Sword 18.2 / 2.6 / 2.2 / 0.2;
  Fire 22.8 / 10.0 / 6.2 / 2.8; Short Bow 61.0 / 18.2 / 11.4 / 0; Long Bow 66.8 / 28.2 / 22.4 / 0; Crossbow 42.6 / 13.0 / 7.4 / 0;
  Acid Bow 38.2 / 11.2 / 8.0 / 0. Not tuned (REPORT-v1.25.0.md).
  v1.25.0 tuned (Short Bow no +1, Long Bow 3 dice, Fury, Battle Drum, Prism Quiver), 500 codes, L0 / L3 / L5: Sword 37.8 / 13.2 / 1.2;
  Dual 37.6 / 12.4 / 1.6; Long Sword 21.0 / 3.8 / 0; Fire 25.8 / 10.8 / 2.0; Short Bow 44.2 / 9.6 / 0; Long Bow 43.6 / 16.4 / 0;
  Crossbow 40.6 / 13.0 / 0; Acid Bow 38.2 / 11.4 / 0 (REPORT-v1.25.0-bows.md).
  v1.26.0 Mage (rules 3; the bot banks for Fireball when the next hit is small, casts Ward / Barrier / Cold Hand on a big hit;
  weapon arg `MO` `MF` `MR` `MS`, `SN` = Sword rules 3), 500 codes, L0 / L3 / L5: Oak 38.0 / 19.8 / 6.4; Fire 51.2 / 21.2 / 7.4;
  Rune 37.8 / 16.2 / 3.6; Storm 30.4 / 19.4 / 11.8; Sword rules 3 42.4 / 15.8 / 3.6 (REPORT-v1.26.0.md).
  v1.26.0 tuning (Fire Sword spill-over, burn fades 1 a turn, Herbs heals the die, thrown Long Sword back in 3; rules 2 and 3),
  500 codes, rules 3, L0 / L3 / L5: Sword 30.8 / 9.2 / 0 (was 42.4 / 15.8 / 3.6); Dual 29.8 / 7.6 / 0; Long Sword 37.8 / 15.8 / 0
  (was 24.2 / 4.8 / 0.6); Fire 32.0 / 14.6 / 3.4 (was 29.4 / 13.6 / 2.2); Short Bow 39.6 / 6.4 / 0; Long Bow 46.6 / 13.4 / 0;
  Crossbow 42.2 / 11.4 / 0; Acid Bow 38.2 / 10.0 / 0; Oak 37.4 / 20.0 / 6.4; Fire Staff 46.4 / 12.8 / 3.8; Rune 37.2 / 16.2 / 3.2;
  Storm 25.4 / 15.6 / 11.4 (REPORT-v1.26.0.md, Tuning).
  v1.30.0 Mage rework (d4, wells, Shock / Chill / Fireball at full mana; the bot looks 2 casts ahead), 500 codes, L0 / L3 / L5:
  Oak Well 43.4 / 28.2 / 22.0; Fire Well 43.6 / 18.2 / 15.2; Rune Well 42.2 / 26.2 / 14.4; Storm Well 39.4 / 14.2 / 4.8; Sword rules 3
  30.8 at L0, Long Sword 37.8 (REPORT-v1.30.0.md).
  v1.28.0 Guardian (weapon arg `GT` `GS` `GM` `GB`; the bot values Grudge, Thorns, Taunt, Hold Fast, Unbreakable and plays the
  Shove Shield last), 500 codes, L0 / L3 / L5: Tower 45.0 / 21.4 / 4.8; Spiked 31.2 / 12.2 / 2.6; Grudge Mace 44.0 / 31.2 / 7.2;
  Shove 44.2 / 29.6 / 5.6. The design numbers won 56-99% at L0 (REPORT-v1.28.0.md).
- **Stats** also count wins per weapon (`win_sword`, `win_dual`, `win_long`, `win_fire`), and from v1.23.0 per class and bow
  (`win_warrior`, `win_archer`, `win_short`, `win_longbow`, `win_cross`, `win_acid`), from v1.26.0 the Mage and staffs,
  from v1.28.0 the Guardian and its weapons.
- **Record stats** (v1.27.0; a switch under the game next to Effects, off by default; `games/dice/dice-stats.js`,
  `og.dice.rec.v1` = { v 1, on, player, runs, cur }). While on, each new run (from its start) is recorded: id (random, not the
  seeded dice), player, date, version, code, rules, class, weapon, level, daily, end (`won` / `lost` / `quit`: left for another
  code), floor, room, fights entered, killer (foe id), hp / maxHp, gold, score, deck (`id`, `id+`, `id++`), arts, restarts;
  `picks` [{ f, at: fight / elite / boss / chest / camp, o: offer keys, k: the key taken or null }] with keys `card:<id>`,
  `up:<id>`, `art:<id>`, `heart`, `meal`, `reroll`, `die`, `rest`, `train`; `fx` [{ foe, kind, f, turns, lost (health
  drops), won (true / false / null when left), plays { card id: dice put on it or casts } }]. A restart undoes that turn's or
  fight's plays and health lost. Recording only reads the run (no seeded draws, nothing written to the run or `og.dice.v2`);
  tested on bot runs. The last 500 runs are kept; a full storage drops the oldest 50 at a time, quietly.
- **Stats page** (the Stats button): runs and win % by class, weapon and level; cards, artifacts and other picks (Seen, Pick %,
  Win % of runs that took it, with that number); foes (fights, average turns and health lost, deaths). Rows under 5 are grey.
  Player name field and a Show (player) filter. **Export**: Save file (`pip-climb-stats-<player>-<date>.json`, a Blob download;
  in an iOS home-screen app the share sheet with a File) or Copy; the text is `{ app: 'pip-climb-stats', v: 1, exported,
  player, runs }`. **Import**: paste or pick a file; runs are merged by id (no duplicates), each checked field by field.
  **Clear stats** asks first. `node tools/dice-stats.js a.json b.json [--player NAME] [--all]` prints the same tables offline.

- **Pip Farm gifts** (v1.167.0, `js/mail.js`): at start dice-ui takes `OGMail.take(localStorage, 'dice')` from `og.mail.v1` and adds it to `st.pips` and `st.earned` (one `metaWrite`), toast "Pip Farm sent you N Pips.". At most 5 a day (Pip Farm's Trade); bots buy no Pips, so no KR sim moves. Design: `offline-apps-design/pip-farm-exchange/`.
- **Pips, Hero tree, threats** (v1.29.0, `games/dice/dice-meta.js` = `window.DiceMeta`, saved in `og.dice.meta.v1`
  = { pips, earned, own, played, threats }). Pips a run (win or lose): `M.EARN` fight 1, elite 2, boss 6 (v1.154.0; was 5), run won 10, times
  `M.MULT10` / 10 (L0 0.5, 0.7, 0.9, L3 1.5; v1.89.0), on L3 x(1 + `M.THREAT_PCT` 6% a threat point), round down; Zen 0. The tree opens with a run won
  (`lv.won >= 0`); a class tab once that class has played a run (`played`). Nodes (`M.NODES`, with `req` prerequisites,
  costs: Common 210; v1.32.0 class trees of 12 boxes, 100-105 Pips to fill each) add perks to the run (`M.apply` sets `s.tree`), read in dice.js by
  `T(s, key)`: hp, gold, shop (`D.upCost`), camp, block (turn 1), rr (`f.trr`, rolled by `D.rollT` on stream 11 after the
  fight's own re-rolls), cards (more gear after the code's own draws), wind (Up Again, after the Bone Charm), skillStart /
  skillMax (class defs `D.CLASSES[].skillStart`, `.skillMax`: Fury, mana; `D.furyMax`, `f.manaCap`), auraMax, wup (weapon
  starts +), art (the class artifact as an extra pick, stream 12, odds `D.TREE_ART_ODDS` 0.4), torch, freeAim (`f.aimF`),
  duck, trap; Guardian: grudgeStart, grudgeMax (added to the class def numbers), thornsSlow (Thorns drop every 2nd turn).
  Threats (`M.THREATS`, L3 only (v1.89.0; was L5), after a level 3 win; `s.thr`, `X(s, key)`): hp +10% a rank (3), hit +1 a rank
  (2, 2 pts), eblock 3, boss +20% a rank (2, 2 pts), camp -25%, gold -25%, weak 1 (2 pts), v1.31.0 guard +1 a rank (2),
  trait +1 on every foe (2 pts), v1.41.0 crown (Bitter Crown: a boss's statuses get past your charms, 1 pt); 21 points in all; shown as
  L3+N next to the code (`M.threatLabel`) and in the share title. No nodes and no threats: `s.tree` / `s.thr` null and the
  run plays as before (tests pin it). Respec gives back `M.REFUND` (70%, v1.85.0; was free) of `st.paid` (`M.respec`, `M.refund`).
- **v1.86.1 the Magician hand ladder** (the user: 'run both zones as 2 pairs then win; even Full House is weaker than Two
  Pair'): `D.HAND` so a bigger hand is worth more. Two Pair: only the higher pair's status (was each pair's), `twoX` 0.24
  (0.27), `twoB` 0.25 (0.34); High Card `highB` 0.25 (0.34); Three of a Kind `threeX` 0.8 (0.6) + block `threeB` 0.25 of the
  lowest other die (new); Flush `flushX` 0.14 (0.12); Straight `straightX` 0.22 (0.24); Full House `fullX` 0.5 of the three's
  AND the pair's numbers (was 0.6 of the three's) + heal `fullH` 0.34 of the pair's (0); Four of a Kind `fourX` 1.1 (0.8).
  Five of a Kind, Showman and Encore as they were. Value a zone (hit 1, block / heal 0.8, Burn 2, Chill / Weak 1.5), bot,
  empty L3, before -> after: High 5.1 -> 3.9, Pair 5.5 -> 5.3, Two Pair 8.9 -> 5.8, Three 4.7 -> 7.2, Flush 8.0 -> 8.5,
  Straight 10.2 -> 8.0, Full House 4.5 -> 9.5, Four 7.9 -> 10.2, Five 29 -> 28; Two Pair played by 39% of zones -> 10%
  (Full House 3 -> 19%, Four 8 -> 13%). With the full tree Pair stays strong (Sharp Pairs, Smoke Puff, the Hands tree's
  Pair boxes). Sims (200 codes, jobs 2, legal tree, v1.86.0 -> this): empty L3 3 -> 0, empty L5 0 -> 0, full L3 99 -> 97,
  full L5 + all threats 0 -> 0 (a known miss; the full L3 gap is the tree: no class tree 83, no Hands tree 89).
- **v1.86.0 weapon steps by XP** (design offline-apps-design/research-xp, option A; the user's pick): see Weapon steps by
  XP above. No boss door; quests count XP; 3 new ? lines; the XP bar (map, fight). Tune (weapon-only numbers): Long Sword
  throw back in 6 turns (`D.THROW_BACK`, was 4; Quick Return 5), Dual Swords- takes 1-2 (was 1-3). Bot: XP route weights
  (`XP_BOT`), the XP event lines, a fight past 150 turns is resigned (`STALL`; an all-block deck against a Hungry foe).
  Sims (200 codes, jobs 2, legal tree; v1.85.0 -> v1.86.0): empty L3 mean 1.8 -> 1.8, empty L5 0.2 -> 0.2 (Mage 1 -> 1,
  a known miss), full L5 + all threats mean 2.7 -> 3.3 (Mage 8.5 -> 8, Druid 7 -> 10.5; Warrior, Archer, Guardian,
  Magician 0-0.5 both: a known miss), one-path full L3 path A 93.5-100 -> 90.5-100, path B 70.5-100 -> 82.5-100.
  500 codes empty L3: Long Sword 8.4 -> 4.0, Dual Swords 4.6 -> 3.6, Grudge Mace 5.0 -> 7.4 (left: its - barely
  matters; tried need 4-6 and -1 a hit: no change). Long Sword full L3 one path 94 / 89 -> 82 / 78.5.
- **v1.85.0 split trees, shop, first win** (design offline-apps-design/research-tree, user answers 2026-12-11): every box is one
  small step (`row` in its branch, costs rise by `M.ROW_COST` [5, 10, 15, 20, 25, 30]; Common 22 boxes, 575 Pips; a class 16-20
  boxes; weapon branches with a number that splits get a 2nd tier 1 box: `M.WT_COST` [15, 25, 40, 65], else `M.WT_COST4`
  [25, 40, 65]). The full tree (first side of each pick, needs met: tools/dice-sim.js `TREES.full`) gives the v1.84.0 numbers;
  only the new class picks (camp +1 or 10 gold; the Magician camp +1 or a re-roll) add a little (tests/logic-dicetree2.test.js).
  Simmer I is a quarter of Fury, Simmer II half (`furyKeep` 1 / 2). Old saves (`st.tv` < `M.TV`): `M.SPLIT` gives the new
  parts free, `st.paid` = the old cost (`M.V1_COST`, `M.V1_WT`), so a reset never pays more than was spent. The screen lays a
  branch by row in 2 lanes (`layBranch`), Common by `TR_COMMON` (3 lanes, 8 rows). Pips: `M.THREAT_PCT` 6 (was 10).
  `M.FIRST_WIN` 50: the first won run with each weapon id (`st.fw`, `M.firstWin` in `M.earn`, `s.fwGot`; run over line, Stats
  'firstwin'). Pip shop: `D.SHOP` (7 items, `D.SHOP_N`), `st.kit` { id: units }, `M.KIT_TYPES` 2 (Packrat 3), `D.SHOP_MAX_N` 2;
  `M.shopBuy` / `M.shopBack` / `M.cantShop`; `M.carry` puts the kit on the new run's belt ({ id, n, shop }; not the
  tutorial or Zen); `D.useItem` spends a unit. Ember Oil: `f.oil`, `oilBurn` (attack cards, spells and hands that hit).
  Packrat (`p-pack`, fx pack, noHerb): `D.herbMax` 0, a Herbs reward is +5 max health, no Spare Pouch gift, Blue Toadstools
  'Pick them' greyed; its challenge: win L2+ as the Mage using 3 shop items (`s.ach.items`). Pacing: tools/dice-journey.js.
- **v1.87.0 pacts round 2: signature boxes, Sentry Oath d4** (design offline-apps-design/research-pacts/ROUND2.md c2, user:
  'pact all good'). `M.SIGS`: one locked box a class tree (branch `S`, 'Signature', `M.SIG_COST` 30 Pips, `sig: true`, `by`: the
  class whose task opens it). Wild Fury (Warrior, `p-wild`: Fury +4 a stack, max health -6) <- Guardian: fill Grudge to 10
  three times in a run (`addGrudge`, `s.ach.g10`); Thorn Oath (Guardian, `p-oath`: Thorns x`M.OATH_X` (3 since v1.132.0, was 4), blocks -1) <- Warrior: win a
  fight after 8+ foe hits, L3+ (`f.tookN`); Volley (Archer, `p-volley`: each hit after your first in a turn +4 (max health -4), `volleyOf` in
  `hitFoe` / `pierceFoe`) <- Mage: 5 spell hits in one turn, L3+ (`f.shN`, a 'dmg' event's `hits`); Lean Spells (Mage,
  `p-lean`, as before) <- Druid: transform twice in a fight; Feral Oath (Druid, `p-feral`, as before) <- Magician: heal 10+ in a
  fight, L2+ (`heal`, `f.healed`); Top Billing (Magician, `p-billing`, `kRank` 1.5: each hand hits +1.5 a step up `D.HAND_IDS`
  from High Card, round down; Five of a Kind as is) <- Archer: Aim on every turn of a boss fight but the last, L3+ (`D.aim`, `f.aimN`).
  `D.SIG_TASK` holds the numbers; `sigDone` sets `s.ach.sig[id]` and `s.sigNew` (dice-ui `sigPop`: the pop at the top, once);
  `M.ACH` has one entry a box (`sig: true`), so `M.achRun` opens it when the run ends and the ids are the old pact ids: a save that
  held one owns the box (paid 30), one that opened one has it open. The fx are pact keys (`M.pperks` adds the run class's box).
  The four moved out of `M.PACTS` lost their old challenges. Tree: a full-width panel under the branches (`sigPanel`: the box,
  a lock while shut, the task line); the sheet shows Up / But / Open; Library (Tree tab) Locked / Open + the task; Stats: the
  'Signature boxes: N of 6 open' table (`M.sigOpen`); How to play table `howto-sig-t`. Sims count the box in `full`.
  Sentry Oath: dice you gain are d4s (`D.d4Gain`: `D.addDie`, the turn's extra dice, Chain Roll dice); the Mage and the
  Magician never gain a die (`D.noGain`, the old rule). Bot: with Cornered above half health and safe, the Mage attacks
  (`mageCast`: `mageBest(..., atk)`) instead of casting Ward for ever (ROUND2 stall).
- **v1.88.0 won before** (user: 'an indicator showing that we completed it before'). The Pip save keeps `st.won` =
  { c: { class: { level key: pts } }, w: { weapon / beast / hands: { level key: pts } } }; keys '0'-'5', 'z' (Zen), '?' (won,
  level not known); pts = the most threat points of a level 5 win (`M.threatPts`). `M.winAdd` in `finish` (any won run but the
  tutorial; Zen counts here, nowhere else). Old saves (once, `st.wonV`): `M.winFill` reads Record stats runs (exact, with
  threats), each class's best level (`wonA`/`wonM`/`wonG`/`wonD`/`wonK`; the Warrior's only when `won` beats every other class),
  Stats `win_<class>` / `win_<weapon>` sums and `st.fw` (first wins). A class whose only known won subclass is one weapon
  (the Magician: always) gives it the class's best level; else the weapon gets '?'. Not back-filled: levels of a class won
  with 2+ weapons (no Record stats), threat points (Record stats only), Zen wins, the Warrior's level when another class
  won as high. Cover (`wonMark`, `.won-mk`): class and weapon picks show a pencil tick + 'L3' (the best level; 'Zen'; no
  level for '?'); the level picks tick each level won with the picked weapon (`.won-tk`), level 5 a flame + the points
  (`.won-thr`); aria-labels 'won at level 3' / 'won' / 'won with 7 threat points'. Stats: the 'Won before' table. Tests:
  logic-dicewon, e2e-dice `won` (390/320).
- **v1.88.2 pact switch** (user: 'There is currently no way to disable Pacts. We are forced to refund.'). `st.off`
  (`{ pact id: 1 }`, in the meta save): a held pact switched off does nothing and takes no slot (`M.pactOn`, `M.pactsOn`,
  `M.activeOwn`, `M.cantSwitch`, `M.pactSwitch`). Free, any time; `M.PACT_MAX` (2) counts the pacts on, so you can hold more
  than 2 (`M.cantBuy`: '2 pacts are on. Switch one off first.'). An old save has no `off`: every held pact on, as before;
  `M.clean` keeps held pact ids only and switches off any past the 2nd. Packrat off: 2 shop kinds (`M.kitTypes`); refused
  while 3 are packed. Respec drops the switch with the pacts. A new run gets `M.activeOwn` (dice-ui `applyMeta`), and
  `s.pact` / `s.perkOwn` stay what it started with. UI: the tree sheet of a held pact shows the switch `#tsh-sw`
  (aria-pressed, 'Use in runs', On / Off) in place of Buy, greyed with the hint when 2 are on; the node shows a dashed
  'Off'; the Pacts header 'on N/2 · held M'; Your perks (start screen) lists every held pact that fits with a switch
  (`.psw`, `data-psw`). Signature boxes are class tree boxes (`n.sig`, no slot): no switch. e2e `pactsw` (390, 320).
- **v1.93.0 bosses-3** (design offline-apps-design/bosses-3; the user's answers: The Pale Hour, drain 1, Shrug, Fuse; Scorn
  resets each turn; Deep Sleep dropped; Slick Hide as a stage boss trait). One more boss a floor, each with its own trait
  (`FOES[id].tr`, pushed after the drawn traits; Trait Breaker never breaks it): the **Bramble Boar** (`boar`, floor 1, level
  1+, 40 health, **Scorn**: each block card you play this turn, a play with block or Aura and no `dmg`/`burn`/`zap` event
  (`scornOf` in `afterHits`), makes its hits +1 on its next move, 5 at most (an elite 3), 0 again at your turn), the **Moss
  Tortoise** (`tortoise`, floor 2, level 2+, 60 health, **Shrug**: only the first 3 hits a turn land (an elite 2; each hit of a
  multi-hit counts; a Long Bow shot is 1 hit; a shrugged hit leaves its block), the **Kiln Giant** (`kiln`, floor 3, level 3,
  70 health, **Fuse**: +2 at each of its moves (an elite +1); when it falls you take the fuse past block (`fuseBlow`, it can
  kill: `lost`); at level 3 it also blows at the get-up and keeps burning (`D.B3.fuseKeep`), so the last blow is all of it).
  Pools (`D.floorMap`, its own stream 24 after every draw): from `D.B3_LV`, 1 in as many bosses as the floor has at that
  level (level 1: 1 in 2 on floor 1; level 3: 1 in 3). Floor 4 (`D.deepBoss`, stream 24): the Drain Maw or **The Pale Hour**
  (`doom`, 110 health, **Wane**): it never attacks; at each of its moves your max health -1 (`D.B3.wane`, the user's number;
  health over max goes too) and Fury / Grudge +1; its moves block (Veil 14 + a Vesicle, Hush: Hex + block 8 + Weak 2, Gloom 10
  + a Vesicle, Mend: heal 10 + block 6 + Frozen); once you are at 1 health (`f.doomEnd`) every move is End: a hit of 99
  (Duck, Mirror, a thrown Long Sword stop one). Taunt makes it Touch 4. Heals only refill up to the max you have now. New
  boss traits from level 2 (`lv`), floor 2 only: **Slick Hide** (its first 3 hits a fight hurt it 1 at most, after its block;
  2 more at the get-up) and **Wind-Up** (every 4th move is its move and a wind-up; the next is a Blow, double its biggest hit;
  20 damage in your turn, burn too, stuns it). On floor 3 Wind-Up took draws off Dice Thief and Two Phase (the Druid beat
  floor 3 far more); Slick Hide there walled the Magician (Five of a Kind hits 1). Elite traits (`D.ELITE_TR`, level 2+, one,
  stream 13 after the old draws): floor 2 Scorn, floor 3 Fuse or Shrug. Not built: Deep Sleep (no pre-fight set-up here).
  Page: foe chips (Scorn +N, Shrug N/3, Fuse N, Slick N, Wind-Up N/20 or Stunned!), your Wane chip and End 99 warning, card
  previews (Scorn +1, Shrugged, Slick Hide), BOOM and Max -1 stamps, 4 portraits, Library (foes, Floor 4, a Foe traits
  group), How to play. Bot (tools/dice-sim.js): Scorn's +1s and Slick Hide's hits left cost value, a stunned Blow is worth
  the hit; a get-up worth 60+ health back counts that + 30 (the bot left The Pale Hour at 1). tools/b3-sim.js forces bosses
  and traits. Tuning (Druid first went 43.2% at 500 codes, main 26.4): Wind-Up's wind-up move is its move too (it was an
  empty move) and Wind-Up moved to floor 2; the fuse keeps burning after the get-up blow (the Druid's long tank fights beat
  the Kiln Giant 70%); Kiln Giant 96 -> 70 health, Moss Tortoise 60. Golden rule (legal tree, first weapon a class, W A M G
  D K): empty L3 (200) 0 0 1 0.5 0 0; empty L3 + all threats 0 all; full L3 + all threats (500) 22.6 13.8 11.4 16.4 29.8
  21.6 (main v1.92.0 at 500: D 26.4, G 16.2). Beat % with every run meeting the new boss (200 codes, full L3 + all threats):
  Bramble Boar 91 73 83 96 94 100, Moss Tortoise 72 52 42 84 88 61, Kiln Giant 37 4.3 15.5 24.5 37.5 25.6 (Archer and Mage
  flagged, n 70 / 58), The Pale Hour 100 100 100 34 91 100 (drain 1: the strong classes always win the race). Slick Hide
  on every floor 2 boss: 67 68 61 89 86 34; Wind-Up on every floor 2 boss: 78 75 57 83 88 74 (both with the Tortoise at 56).
- **v1.92.0 foe Weak 30%** (the user: 'make it deal 30% less damage on foe. On player, keep it as -1'). Each hit of a
  Weak foe deals `D.FOE_WEAK` 30% less (`D.foeWeakCut`: the cut rounded to the nearest, a half up, 1 at least on a hit of
  2+, a 1 stays 1: 2-4 -1, 5-8 -2, 9-11 -3, 10 -> 7). It replaces the bands for foes (`D.intent`); the foe's Weak number is
  only the moves it lasts (still -1 after each foe move, `D.WEAK_MAX` 6, every source adds). Your Weak keeps the bands
  (`D.weakCut`, 1-2 -1). Texts: `D.preview` / card lines '(hits −30%)' (`D.foeWeakSay`), the foe chip, Library
  Statuses, How to play, Archer Weak cards, Sap, Trap, Cloak, Magician hands. Bot: `weakV` values foe Weak as its moves
  x the cut of the foe's mean hit. Tuned (full L3 + all threats was Magician 79.5, Archer 36, Druid 33.5): Magician
  `D.HAND` pairWeak / flushWeak / fourWeak 1 -> 0 and fourX 1.1 -> 1.35 (Four stays above Full House; with Four Weak 1 it was 71%; Two Pair's even high pair and Long Weak still give Weak), Archer
  Knotted Arrow quest `D.CQ_WINS.knotted` 14 -> 24 XP, Druid Bear War Growl `otWeak` 2 -> 1. Golden rule (200 codes,
  jobs 2, legal tree, first weapon a class, before = v1.91.1 numbers, same code at 05dd9ae), W A M G D K: empty L3 before
  0 0 1.5 0.5 0 0, after 0 0 1.5 0.5 0 0 (<= 5); empty L3 + all threats 0 all, after 0 all (= 0); full L3 + all threats before
  8 20 15.5 15 16.5 24, after 14 23.5 15.5 15.5 24 22 (5-30). Archer bows full L3 (S L X A) before 99 87.5 98 100, after 100 90 98.5 99.5 (above 90 before too).
- **v1.91.1 Swift, issue #16** (was: the foe moved once before your first turn, a free hit that could end a run).
  Now Swift takes half your dice on turn 1 (`startTurn`: `n = max(1, floor(n / 2))`, counted after every other change:
  Early Die, Spare Throw, gear dice, the heavy pack, Hex, Cobweb). The last dice go: extra dice past your own (`s.ds`)
  first, then your own from the end; the kept ones roll the same faces. The Mage: half its d4s (5 -> 2); wells, mana and
  spells as usual. The Druid: half its dice; the Grove, its pips and the beasts as usual. The Magician keeps 10 dice: half
  of the ones not locked yet lock, round up (`D.LOCK.swift`, 5 of 10; like Hex they still play, never re-roll). Turn 2 on
  is normal. Rope Bridge's 'Climb down' says it. The page: a 'Swift: half dice this turn' banner and line on turn 1.
  The bot plays the dice it has. Burn cap unchanged. Golden rule (200 codes, jobs 2, legal tree, first weapon a class, before = v1.90.1
  a2f35e4), W A M G D K: empty L3 before 0 0 1 0 0 0, after 0 0 1.5 0.5 0 0 (<= 5); empty L3 + all threats 0 all, after 0 all
  (= 0); full L3 + all threats before 7 9.5 12.5 14 16.5 12.5, after 8 20 15.5 15 16.5 24 (5-30). No numbers tuned.
- **v1.89.0 levels 0-3 and Zen** (user approved: 'levels 0, 1, 2, 3 and Zen only'). Level 3 = the old levels 3, 4 and 5:
  2 picks and the 80% / 7 heals (old 3); elites +2 more (`D.L3_ELITE_HIT`, was `D.L4_ELITE_HIT`), one more elite a floor,
  the Mire Blob (`D.NEW_LV.blob` 3), the Cairn Mother's Time Bomb (`D.FD_MOVES.cairn[3].lv` 3) and the Grave Caller's Waste
  Not (old 4); no re-rolls (`rr` 0), bosses get up once (`D.PHASE2`), traits fights 2 / elites 2 / bosses +2 (`D.TRAIT_N`
  [0, 0.5, 1, 2] / [1, 1, 1, 2] / [0, 0, 0, 2]), no re-roll pick (a heart), Spare Throw's turn-1 die (old 5). Score x2,
  Pips x1.5 (`M.MULT10` [5, 7, 9, 15]): level 3 pays what level 5 did. Levels 0-2 play as before (same runs, checked code by
  code), and level 3 plays exactly as the old level 5 (an `R5-` code is the same run as `R3-`). Moved to level 3: threats
  (pick them on level 3 after a level 3 win, `M.threatsOpen` won >= `D.TOP`, the threat Pip bonus, `L3+N`), the secret
  floor 4 (`D.deepOk`: level 3 + a threat point), Glass Heart (win level 3, was 4+), Heavy Dice (level 3 + 2 points), the
  won-before flame (level 3), Stats' Won before table, Library, How to play, the glossary. The burn cap does not change
  with threats (`f.fireCap`: the tree only; a test pins it). Old saves (`D.lvFix`: 4 or 5 -> 3): an `R4-` / `R5-` code; a
  saved run at 4 or 5 plays on as level 3 (`D.restore`, its code gets the 3 mark); `og.dice.level.v1` best levels
  (`won`, `wonA` ...) and the pick (dice-ui `lvRead`); won marks '4' / '5' -> '3' with the most threat points
  (`M.cleanWon`); Record stats runs (dice-stats `clean`, `byLevel`); Pips of an old run. `D.LEVELS` = 0, 1, 2, 3, Zen (Zen
  keeps n 6), `D.lvl(n)` looks one up, `D.TOP` 3. The cover die shows 0-3 (the Mage's two-d4 L5 is gone). Golden rule
  (500 codes, jobs 2, legal tree, first weapon a class; before = old L3 / L5 at 41132d0, after = new L3), W A M G D K:
  empty L3 (no threats) before 1.6 0.6 1.2 2.2 2.4 1.0, after 0 0 1 0 0 0 (<= 5); empty L3 + all threats 0 all (= 0);
  full L3 + all threats 8.4 11.6 16.2 12.8 16.8 12.2 (5-30; the old full L5 + all, the same runs); one path, full L3 no
  threats, path A before 99.4 99.8 97 100 99.4 100, after 95.6 98.6 86.2 95.4 94.2 97.8; path B before 99.6 99.4 87.6 100
  77.4 99.8, after 96.8 96.8 72.2 99.4 72.4 96.6 (70-90: no class left it; the Mage's path A came in). No numbers tuned.
  Tests: logic-dicelevels (new), level tests across the logic files, e2e-dice levels / threats / won / coverdie / r4.
- **Hero tree screen** (v1.34.0, dice-ui.js `renderTree` / `openTreeSheet`): a node map from the approved mock: branches side
  by side (`layBranch`: root, the pick of two with an `or` mark, a rounded-square capstone, extra tier-1 boxes in a side lane;
  Common hand-placed in `TR_COMMON`), 4 states (owned / can / locked / taken, from `M.owns`, `M.takenBy`, `M.cantBuy`), a key,
  tab counts owned/all (a class tab counts its class tree + open weapon trees) and a red dot when a box there can be bought.
  A tap opens the buy sheet (`#tsheet`); only its Buy buys. Logic unchanged.
- **Issue #2** (v1.34.0): Short text (`og.dice.short.v1`, the pause screen; `shortOf` keeps the first clause) for fight cards,
  rewards, the gear order and the drop step; full text on a long press (fight) or on the picked card. The artifact sheet
  (`#asheet`, tap the artifact row) and a list on the pause screen. The gear order and the drop step are 2 a row, as `#gear`.
  Boards carry `.no-zoom` (css/common.css + js/app.js stop double-tap and pinch zoom).
- **Weapon trees and 12-node class trees** (v1.32.0, `dice-meta.js`). Nodes carry `br` (branch A / B), `tier` (1-3), `pick`
  (an exclusive pair: owning one shuts the other, `M.takenBy`; `M.clean` keeps the first of a pair) and `any` (a capstone
  needs either pick). Class trees: the v1.29.0 nodes are tier 1 (re-costed), plus 7 new (`M.BRANCHES`: A the class skill,
  B survival + kit; perks furyBlk, furyBlock, furyKeep, shieldHi, cleave, winHeal, aimUp, aim2, first, duckCool, trapCool,
  ink, overflow, turnInk, auraStart, herb, gblock, gthorns, tauntCool). Weapon trees: `M.WT` (16, built into `M.NODES` with ids
  `<weapon>-<a|b><1|x|y|3>`, costs `M.WT_COST` 15 / 30 / 50), a subtab of the class tab (`#tr-sub`). A weapon tree opens with a
  run using that weapon (`st.used`, set by `M.earn`). `M.apply` puts its perks on `s.wt` (only for the run's weapon; none:
  no key), read in dice.js by `W(s, key)`: per / lo / hi (`cardOf`, the run's weapon only), the use hooks `wtAdd` (add, six,
  low, less, ramp, aim) and `wtAfter` (blk, blk1, weak, pin, weakC, cor, cor12, fury, thorns, evade4, keep, hit, ghalf), and
  weapon or spell numbers in place (tri, back, throw, throwAt, tweak, tot, fireMax `f.fireCap`, burnX, embers `s.embers`,
  spillX, more, full, single, pierce, nock, weak10, corMax `f.corCap`, pool, manaMax, low12, bark1, mstart, the spell cost
  cuts `D.SPELL_CUT`, lanceChill, lanceShock, lancePer, fbAdd, fbNeed, noFade, coatAura, coatBurn, coatPer, chillMax, bite,
  handChill, wardAdd, wardChill, auraChill, joltAdd, keepShock, arcHits, bloodMax, bloodAura, bloodMana, thornsMax
  `f.thornsCap`, thornsX, noFadeT, bark, grudgeMax, keepHalf, gX, gstart, weak12, spend, parry). A curse node (nohilt, nocrank,
  noplate, noBlood) takes the weapon's curse off `s.arts`. Wolf Tooth (v1.32.0): "your weapon"; the Fire Sword's burn added +
  its hits, the Grudge Mace and the Shove Shield count, and a thrown Long Sword; it is no Guardian dud with the Mace or the
  Shove Shield. Balance: `node tools/dice-wsim.js weapons|classes [codes] [levels] [jobs]` (REPORT-v1.32.0.md).
- **v1.33.0 mechanics** (save v4; a v3 save plays on with `s.old`, the old weapon levels).
  - **Weapon-**: `newRun` puts `dn: true` on the locked weapon (`CARDS[id].dn`: its changes, `D.MINUS` in words); `upLv` reads it as 0
    and `cardOf` names it `Sword-`. Each boss beaten: `D.wupStep` (- -> base -> + -> ++). The `wup` boxes delete `dn` (start at base).
    The wells' side effects read `wellLv` (-1 at `-`, but the Storm Well keeps Blood Price; `D.spellCost` gives Jolt only its cut).
  - **Dice sides**: `s.ds` (sides of each die; `s.dice` = its length; `D.diceSides` fills it for an old save), `D.addDie(s, 4|6)`,
    cap `D.MAX_DICE` 6 (as before). A rolled die carries `s: 4` when it differs from the class's sides; `D.dieSides(s, die)`; dice made from a
    die (Cleaver, Coin, Whetstone, Split Arrow) keep its sides; Aim keeps it (`f.aimS`). Offers `die4` (Small Die: fights, chests,
    `D.SMALL_ODDS`) and `die` (Big Die, the boss); artifacts Pebble Pouch (+1 d4) and Early Die (turn 1 +1 d6) in the rules 3 draws.
    The page draws a d4 as the triangle (`isTri`: a d4 at 1-4).
  - **Two-dice cards** (`CARDS[id].duo`: `{ k: 'sum', lo, hi }`, `'pair'`, `'run'`): the 1st die waits (`f.wait[c]`, `D.waiting`,
    `D.unwait`), the 2nd must make it (`D.duoFits`, words `D.duoWords`, box `D.duoText`). The bot tries every pair (`best` d2).
  - **Split cards** (`CARDS[id].lines`, `D.splitLine(id, v)`): two lines on the card, the picked one lit.
  - **Pacts** (`M.PACTS`, tree `pact` in `M.NODES`, `M.PACT_COST` 30, `M.PACT_MAX` 2, `M.pactFits` by `cls` / `weapons`):
    `M.apply` puts the fitting ones on `s.pact`, read in dice.js by `P(s, key)` (hit `f.glass`, hpCut, chain, heavy / fewer, rr /
    rrHurt, gold, camp, bond / bondCut `f.bcut`, small, spellCut / wellPer, thornsX / blockCut, fury). The Pacts tab's respec drops
    pacts only. Balance: `node tools/dice-msim.js [codes] [levels] [jobs] [empty,full] [weapons] [pacts]` (REPORT-v1.33.0.md).
  - **Pact challenges** (v1.38.0, `M.ACH`: one a pact, `need`, `lbl`, `text`, `test(s, s.ach)`): a pact is locked
    (`M.cantBuy` 'Locked: ...') until `st.ach[id] >= need`; then it costs Pips as before. dice.js keeps what a run did in
    `s.ach` (die, hurt on floor 1-2, sleep, chest, buy, spells a turn, bossT, low); `M.achRun` counts a run once when it
    ends (page `finish()`, toast on done; Retry fight: `M.achUndo`). Zen, the tutorial and runs from before v1.38.0 count
    for none. `st.ach` lives in `og.dice.meta.v1` (so in the Stats export's `meta`). A pact held from before stays held.
    Glass Heart's "no reward route": no chest room. Paid Rolls' "shop": a camp upgrade paid in gold. `M.CHAIN_TURNS` 1.
  - **Split conversions** (`D.SPLIT_OLD`, numbers `D.SPLIT`, `splitFx`): Mark (one line again in v1.36.0), Hammer, Nock, Hold Fast, Bramble Wall, Focus,
    Taunt, Spear, Bow, Get Even, Trap (SPLIT-REVIEW.md top 10).
  - **Small asks**: Retry fight on the loss screen (`D.retryFight`, `s.lostSnap`, no limit, counts as a restart); All to Well
    (`D.allToWell` / `D.canAllWell`, Mage only); one Mirror at a time (`D.cantCast`); Resign run in Pause (`D.resign`, cause
    `resigned`, GitHub issue #1); a Muted well rounds up (`D.wellGain`).
- **v1.35.0 healing** (GitHub issue #3; numbers above under Run): Herbs potion, boss / elite heal, camp 40%. Other heals
  cut so healing is not the plan: Siphon heal 1 (+: 2), Fang heal 1 (+: 2), Field Kit odd heals half of the die round up
  (+: +1), Wolf Tooth once a turn (`wolfOk`, `f.wolfT`), Catch Breath 1 a battle, Warm Fire +3, Camp Kit +6, Up Again 40%,
  Hot meal 8. The bot (tools/dice-sim.js) uses Herbs at 40% health or less in a fight and before the boss, and counts camp
  sleeps (`camps`, `rests`, `restPct`).
- **v1.35.0 Short text fix** (GitHub issue #6: on and off looked the same). The starting cards are one short clause, so
  `shortOf` changed nothing, and split cards, the artifact lists and the tree sheet never read it. Now: `shortOf` also drops
  asides in brackets; a split card shows one line (the lit one, or the first); `artItems` and `#tsh-text` use `brief`; CSS
  puts the artifact lists, `#tsh-text`, the tree box names and split lines on one line; the pause button applies it at once.
  Also: the Hero tree opened from the cover with a paused run no longer sits under the pause screen (`show`).
- **v1.36.0 near-twins** (GitHub issue #4; review: offline-apps-design/dedupe-v1.36/REVIEW.md). Cards that can be in one run
  with the same die range and the same job now differ: Hide Coat (odd: block die +1, Grudge +1; +: +2), Smoke Bomb (1-2;
  +: 1-3), Mark (4+: the next hit deals double, `f.markX`, `markX()` in `hitFoe` / `pierceFoe`; +: 3+; one line again, not in
  `D.SPLIT_OLD`), High Arrow (total 9+: hit `D.DUO.high` 4 three times), Forked Arrow (odd: deal die +3 through Guard),
  Moon Charm (1-4: deal die, Shock +1 for Arc this turn; +: +1), Twin Daggers (1-3: deal die +2, Fury +1, twice a turn),
  Bramble Wall (5-6: block die, Thorns stop fading, `f.tkeep`; was Thorns +1). Never-meet twin with flavour: Cloak (block die +2, foe Weak 1).
- **v1.37.0** (GitHub issues #5 and #7). **Fury**: +1 for every foe hit that reaches you, blocked or not (`took` in
  `foeMove`; a Duck, Mirror, stun or Mute move gives none), max 3 as before. **Guardian kit**: Spite Strike (`sstrike`) in place
  of the Cleaver (1-4: spend all Grudge, deal `D.GTUNE.sstrike` 2 each; +: 1-5); Hit Back stays the rare 3 each. **Foe Weak
  stacks** in turns (`addWeak` / `weakFoe`, `D.WEAK_MAX` 6; every source adds, it was the longer of two), still 1 less a hit,
  -1 after each foe move, the `Weak N` chip. Archer pool (`D.APOOL`, appended): Snag Shot (`snag`, 1-3: Weak +2; +: +3), Prey
  Shot (`prey`, 4-6: deal die, +2 if Weak; +: 3-6), Wear Down (`wear`, any: deal 1 a Weak turn, then Weak -2; +: +2), Burr Arrow
  (`burr`, 1-2: Weak +1, `f.pin`: the next attack hits once fewer, 1 at least, so it is no Duck twin; +: 1-3; `Burr` chip).
  Scout's Lens (`lens`, Archer rules 3 draws `D.AART_IDS3`, in the Lantern's place): the bow and Archer attack cards +1 a hit
  to a Weak foe (`f.lens` in `hitSize`). Archer tree B tier 2: First Snare (`a-qd`, was Deep Duck; `startWeak` 1). Name check:
  Hamstring (WoW) -> Snag Shot, Bleed Out (Flesh and Blood) -> Wear Down, Pin Down (Divinity, Guild Wars) -> Burr Arrow,
  Hunter's Eye (Borderlands 3) -> Scout's Lens. Hex Touch makes YOU Weak (player Weak does not stack), so it is not a source.
  Tuning (bot, 200 codes): with Weak alone the four cards were duds for the bot (Archer L0 empty 44 -> 34 on average), so
  each hits too (`D.TUNE` snagAdd 1, preyAdd 2 / prey 3, wear 2 a Weak turn + the die, burrAdd 1; average 42). Spite Strike
  made the Tower and Spiked Shield much stronger and the Grudge Mace the weakest Guardian weapon, so the Mace deals its Grudge
  x1.5 (`D.GTUNE.maceX` 0.5, round down).
- **v1.39.0** (issues #8, #10, #11 and the Torch rework):
  - Spare Die: a re-rolled die is never below `D.SPARE_MIN` 3 (every re-roll: the fight's, Lucky Roll's; with Heavy Dice
    the +1 first). No extra re-roll any more (the +1 re-roll reward is the one that adds).
  - Dual Swords: no Heavy Hilt curse; Dual Swords+ blocks `D.DUAL_BLK` 1 on a 1-3 (was 2); tree Cross Guard blocks 1 (was 2);
    tier 1 Light Hilt (no curse) is now **Blade Fence** (`dual-b1`, fx `blk` 1: every use blocks 1, so it follows Wide Grip's
    wider range). Branch name Fence.
  - Reward or open chest skipped: `D.PASS_GOLD` 5 gold ('Take 5 gold instead'; `D.passGold`). A camp and a locked chest: none.
  - **Quests** (`D.QUESTS`, data): needs (gear = the quest item; weapon / notWeapon / cls = whose quest), on (`{ ev: 'win',
    count: 8 }`: battles won while the item is held, any kind; `kind` would narrow it), reward (kinds consume, mod, art,
    gold). `s.quests` { id: count | 'done' | 'failed' }, `s.wmod` (weapon mods, `D.WMODS`). `D.questCheck` after any gear
    change starts a quest (item held) or fails it (item gone before the count); `D.questEvent` from `winFight` counts and
    pays. A quest item (`CARDS[id].quest`: Torch, Ember Fan) has no + (`upLv` 0, never a camp or reward upgrade; an old
    Torch+ loads plain). Cards show 'Quest 3/8: ...' / 'Quest failed' (`D.cardExtra`, `.qline`); Pause lists the quests.
    Kindle Steel: Torch, not the Fire Sword -> Torch used up, weapon Lit (v1.42.0: see below; was foe Burn 1 a use).
    Bellows Mastery: Ember Fan with the Fire Sword -> fan used up, artifact `mastery` (a card or spell that adds burn deals
    `D.MASTERY` 1 more a hit, 1 hit if it has none; Fire Coat 1 a cast when its burn lands).
  - **Ember Fan** (`fan`, the Fire Sword's kit in place of the Torch, `D.WEAPONS` fire `kit`): any die, any number a turn,
    each deals `D.FAN_HIT` 1 through block and guard; only while the foe burns ('Needs burn'). No +.
  - Pips: + gold left / `M.GOLD_PIP` 20 (round down), after the level multiplier (`M.goldPips`); run-over line 'Gold 47 -> 2 Pips'.
    v1.65.1: only gold won counts (`M.goldWon` = gold left minus the start gold, `M.startGold` = perk gold in `s.tree`),
    and a run with no battle fought (`M.fought`: none won, none it ended in) pays 0 Pips; line 'Gold won 47 -> 2 Pips'.
  - Short text: fight cards are rows (die slot with the need badge inside, left; icon, name, short text right; two-dice,
    Volley, Cleaver and Long Bow slots stacked on a slant).
  - Bot (`tools/dice-sim.js`): `meta.swap` lets it swap a weak card out for new gear (never an open quest's item); off by
    default so pinned runs stay. Names checked: Bellows (Slay the Spire 2 relic) -> Ember Fan; Light the Blade (Destiny perk)
    -> Kindle Steel; Bellows Mastery, Blade Fence: no clash found.
- **v1.41.0** 8 artifacts (rules 3 draws, every class: `D.ARTS41`, appended to `D.ART_IDS3`, `D.AART_IDS3`, `D.GART_IDS3`;
  `D.MART_IDS3` without Snail Shell) and the level 5 threat Bitter Crown:
  - Status charms (`D.WARDS` { weak, clumsy: `steady`; freeze: `coal`; mute, hex: `bell` }, `ward(s, f, sk)`): Steady Charm
    (Weak, Clumsy; Hex Touch's Weak is Weak), Warm Coal (Frozen), Clang Bell (Mute, and the Witch's Hex move: one die less),
    Catch Knot (`knot`: the first status of a fight no charm stopped; `f.knotUsed`). A stopped status is an event `blocked`
    { s, by, trait } and a chip ('Weak blocked', `f.warded`: the last foe move). Tired Legs (threat) is a rule, not a foe's
    status: no charm stops it. The bell is in every rules 3 draw because Mute (rules 3 foes, every elite's first hit) and
    the Witch's Hex happen in all of them.
  - Oak Wedge (`wedge`): foe guard `D.WEDGE` 1 less (0 at least; Rising Tide and Two Phase add on top). Trait Breaker
    (`breaker`): `f.off` = the foe's first trait (a boss: its boss trait); `D.hasTrait` is false for it; the mark shows struck
    through. Sly Die (`sly`, `D.cantSly` / `D.sly`): once a fight an unused die goes to its top face (`f.slyUsed`, `die.sly`;
    the Sly slot by the tray: lift a die, tap Sly). Snail Shell (`shell`): after the foe move, up to `D.SHELL` 3 block left
    (past Hold Fast's) carries to the next turn (`f.shell`, chip 'Shell +3'); not for the Mage (Aura).
  - Bitter Crown (`crown`, 1 point, `M.THREATS`, `D.THREAT_PTS`): `f.crown` on a boss fight; `ward` then stops nothing.
    Elites and fights are still stopped. The boss shows a 'Bitter Crown' mark.
  - Bot: `slyPick` (the die whose top face makes the turn's play best, look-ahead, gain 0.5+), Snail Shell block in `value`,
    `ART_RANK` for artifact picks.
  - Names checked: Clear Charm (Pokemon) -> Steady Charm; Loud Bell (Lost Odyssey) -> Clang Bell; Ward Knot (Book of Travels)
    -> Catch Knot; Pry Bar (Guild Wars 2 skill) -> Oak Wedge; Loaded Die (Slay the Spire board game) -> Sly Die; Turtle
    Shell (Rogue Hex relic) -> Snail Shell; Boss Curse (Megabonk, Yu-Gi-Oh! Rogue Duelist) -> Bitter Crown. Warm Coal, Trait
    Breaker: kept.
- **v1.42.0** Kindle Steel's reward: Lit (`D.WMODS.lit.brk` = `D.LIT_BREAK` 2) no longer burns. In `D.place`, before the
  card's effect, each use of the starting weapon takes up to 2 off the foe's block (`f.block`: its guard back this turn,
  a Guard move, an elite's threat block; the 'Guard' chip), event `lit` { n, left }. Once a use (Dual Swords: once, not
  each hit; a two-dice card: on its 2nd die). No block: nothing. `f.guard` is not touched, so nothing carries over. Oak
  Wedge cuts the guard first. The Torch quest is `D.KINDLE_WINS` 9 wins (v1.65.0; v1.42.0 12, was 8: Warrior empty L3 9.8% -> 4.5%,
  REPORT-v1.42.0.md). Bot: no new code (its look-ahead plays the engine, so the break shows in the hits). Names kept.
- **v1.62.0** notches (design `offline-apps-design/mechanics-v2/etchings.md`, "Etchings"; `D.NOTCHES`, `g.n` on the gear
  object, `s.notchN`; rules 3 codes, `D.notchOn`):
  - One a card, `D.NOTCH_MAX` 3 a run (the count stays when a notched card is dropped; the notch goes with the card).
    Never on a quest item. The starting weapon takes any but Twice and Again; a notch adding dice keeps it at
    `D.NOTCH_PER` 3 a turn; it stays through the weapon's + steps (and any path: it sits on the gear object).
    Paths (v1.56.0): a notch works on top of the path and the weapon tree (`cardOf` reads it last); the caps hold (3 dice
    a turn on the weapon, numbers 1-6). Deep adds to a path's hit, Wide to a path's range; Odd Twin on Swing Again is 3.
  - Where: the elite's 3rd pick is `{ t: 'notch' }` (was +1 re-roll; no seed draw changes), so level 3+ cuts it with the
    re-roll (2 picks): an empty tree at level 3+ gets none (the golden rule). A camp sells one for `D.NOTCH_GOLD` 25
    (`D.notchCost`, Haggle 23) with the Common box **Notch Knife** (`knife`, 20 Pips, after Haggle, perk `notch`), after
    all the seeded picks. Taking it opens phase `notch` (`s.nOffer` { list, from, cost }); `D.cutNotch` pays and leaves
    the room, `D.notchBack` goes back. Draws: `D.notchDraw`, stream 16 (an elite 2 plain + 1 twisted, a camp 2 plain, no Twice).
  - Plain: Deep (`deep`: Dull's `f.cutA` the other way: the first hit, block, mana or heal +1), Wide (`wide`), Twice
    (`per`), Padded (`blk`), Spark (`hit`), Ember (`burn`), Lift (`lift`: a 1-2 counts as 3, before the traits), Again
    (`again`: once a fight the die comes back). Fit rules: `D.notchWhy` (`D.NUMLESS`: no number for Deep).
  - Twisted (`tw`; attack cards; only in an elite's pick): Fever Edge (`hot`: +2 via `f.furyOn`, one more number, 1
    health a use, never the last), Glass Bite (`glass`: `f.gx` makes each hit double and through guard, `f.nGlass`
    broken after 3 uses a fight), Odd Twin (`echo`: +1 die a turn, +1, odd dice only), Lead Hilt (`grip`: +3, block 2,
    `f.grip` 1 fewer die next turn), Blood Sip (`thirsty`: heal 1, +1, not on odd turns). Hooks: `notchPre`,
    `notchAfter`, `notchStop` (in `D.why` and `D.cantCast`); spells use them too.
  - UI: the pick screen reused (notches in `#picks`, cards in `#drop-list` with `#drop-h`; a card that does not fit is
    greyed and says why), chip `.qline.notch` (twisted: `.tw`), card text `D.notchLine`, event words, preview words.
  - Bot: `pickNotch` (notch value x the card's gain a fight), elite notch rank 0.85, camp 1.5 with the gold.
  - Names checked: Hot Blade (a Saints Row weapon), Glass Edge (a Nights of Azure item), Echo (a Minecraft Dungeons
    enchantment: an extra attack), Heavy Grip (Destiny 2, XDefiant, Persona), Thirsty (an enchantment in Voxlpedia;
    Outward's Thirst) dropped. Fever Edge, Glass Bite, Odd Twin, Lead Hilt, Blood Sip, Notch Knife: no game clash found.
    Design names changed in-game: Guard -> Padded (the foe's Guard), Floor -> Lift (map floors), Echo -> Again (the
    twisted one took the name, then lost it).
- **v1.43.0** class quests (`D.QUESTS` rows `knotted`, `kept`, `pride`; `needs.cls`; counts `D.CQ_WINS`):
  - Archer, Trap (kit), 10 wins -> **Knotted Arrow** (`D.WMODS.knotted`, `bweak` `D.KNOT_WEAK` 1): the first bow shot each
    turn (`f.knotT`; a Long Bow shot once, on its first die) also gives the foe Weak 1 after the hit (`weakFoe`, `D.WEAK_MAX`
    6; event `trap` with `knotted`, words 'Knotted Arrow!', preview 'foe Weak +1').
  - Mage, Ward (every well's kit), 8 wins -> **Kept Ward** (`kept`, `aura` `D.KEPT_AURA` 4): each fight starts with Aura 4
    (`addAura` after Aura Start: the cap 12, Still Mind 18).
  - Guardian, Taunt (kit), 12 wins -> **Sore Pride** (`pride`, `grudge` `D.PRIDE_GRUDGE` 3): each fight starts with Grudge 3
    (in the `addGrudge` sum with Old Grudge, Rage Start and Old Scar's carry: the cap 10, Old Scar 15).
  - Each item is used up when done (`consume`, slot freed). The rewards are weapon mods (`s.wmod`, saved; the chip on the
    weapon card). Trap, Ward and Taunt are quest items (`CARDS[id].quest`): no + (their `up` is gone; an old + loads plain),
    so camps never offer them. Counts: 8 each broke the empty L3 rule for the Archer (5.0) and the Guardian (8.0), 500 codes.
  - Names checked: Hobble Shot (Hobbling Shot: Massive Chalice, Daggerheart), Hamper Shot (Hampering Shot: Starfinder),
    Woven Ward (a WoW raid object), Dawn Ward (a LoL ward skin), Old Feud (a SAGA scenario) dropped; Knotted Arrow, Kept
    Ward, Sore Pride: no game clash found.
- **v1.56.0** weapon paths (`D.PATHS`, design `mechanics-v2/weapon-paths.md`, option A): the boss step that makes the
  starting weapon + (`D.wupStep` base -> +) sends the run to phase `path` before the reward: two cards side by side
  (`D.pathChoices`, the pick screen), `D.pickPath(s, 'A' | 'B')` sets `g.path` and goes on to the reward. ++ keeps the
  path. Path A follows the weapon tree's branch A theme, Path B branch B (`M.branchName`). Each path has `up` / `up2`
  (card fields: need, per, add, tot, types, text) and `fx` (perks read by `W(s, key)` with the weapon tree's, `D.pathFx`);
  the 16 weapons' old flat `up` / `up2` are gone. `cardOf` caps a path's dice a turn at 3 (with the tree too) and keeps
  need in 1-6; the card text leads with the path's name. A path's fx keys never use a key of its weapon tree's exclusive
  pair (test). An old save's + with no `g.path` plays `D.OLD_PATH` (Dual Swords, Long Sword, Storm Well: B) or A; a
  bad `g.path` is dropped; phase `path` with nothing to pick loads as the reward.
  - Warrior (numbers): Sword **Swing Again** (2 dice a turn, the 2nd -1; ++ in full) / **Six Smash** (a 6 +3; ++ +4); Dual
    Swords **Keen Pair** (a 1-2: the 2nd hit +1; ++ the 1st hit +1) / **Low Guard** (a 1-3 blocks 2, ++ 3); Long Sword **Long Toss** (a throw deals 9;
    ++ 10; v1.61.0 issue #14, was Weak 1 / ++ throw 7) / **Square Stance** (deal +1; ++ block 6-X); Fire Sword **Wide Flame** (any die, half; ++ round up)
    / **Singe Cut** (also hits 1; ++ 2).
  - Archer: Short Bow **Spill Shot** (`bounce`: takes a 6 too, 2 hits of 3; ++ a 5, round up) / **Fresh Pull** (`back12`: a 1-2
    shot gives the die back, re-rolled); Long Bow **Weighted Draw** (`moreHalf`: each more die adds half itself) /
    **Stall Shot** (`snare`: once a fight a shot of 8+, ++ 7+, holds the foe's next move: `f.held`, the step waits);
    Crossbow **Spare Bolt** (`reload`: a 6 gives a new die 3, ++ 4) / **Nick Bolt** (`bleed`: Bleed 1, ++ 2 max;
    the foe takes it each attack, event `bled`); Acid Bow **Etch Drip** (`drip`: any die, an even one is Corrode +2) /
    **Dull Sting** (`numb`: a 5, ++ 3+, makes the next attack deal `D.NUMB` 2 less a hit).
  - Mage: Oak Well **Slow Root** (`root`: the 1st die's mana again next turn) / **Ice Sprout** (`seed4`: a 4 gives
    Chill +1); Fire Well **Low Embers** (`kindle`: a 1, ++ 1-2, burns 1) / **Scald Skin** (`heat`: Aura a hit takes
    burns the foe); Rune Well **Rime Bite** (`frost`: each attack Chill stops costs the foe 2, ++ 3) / **Rune Hoard**
    (`store`: end of turn 1 Aura per 3 mana kept, ++ 2); Storm Well **Echo Jolt** (`echo`: the 1st Jolt a turn strikes
    again for half) / **Blood Static** (`bpHit`: the 1st Blood Price a turn hits 1 through guard; ++ 2). The Fire Well's
    Fireball at 13 / 11, the Rune Well's Sap +1 and Cold Crack's 1 Chill, the Storm Well's 4 / 3+ rule are gone.
  - Guardian: Tower **Wall Back** (`wallBack`: block left after the foe's move hits it, 1 per 4, ++ 3) / **Root Thorns**
    (`gthorn`: a move that gives Grudge gives Thorns +1 after the fade); Spiked **Thorn Store** (`tstore`: half the Thorns past
    the cap become block, ++ and Grudge) / **Set Shield** (`brace`: a 1 blocks 3, ++ a 1-2 blocks 5, no Thorns); Mace **Spite
    Mend** (`gheal`) / **Grudge Guard** (`gblk`); Shove **Spike Shove** (`shoveT`) / **Shove Stack** (`stack`,
    `D.STACK_MAX`).
  - Kept Ward (v1.43.0 quest) adds the weapon tree's Ward perks: Aura `wardAdd` and Frost Skin's Chill `wardChill`, so
    the Rune tree still pays off after the Ward is used up.
  - Bot (`tools/dice-sim.js` `pickPath`): plays the next floor on 2 copies per path with other seeds, takes the better;
    `meta.path` forces one; `sim` counts `pathA` / `pathN`. Value terms: Bleed, Wall Back, Rime Bite, Rune Hoard.
  - Names checked (dropped: Two Swings, Heavy Edge, Far Throw, Firm Stance, Hungry Flame, Flame Edge, Bounce Shot,
    Quick Step, Heavy Draw, Snare Shot, Bleeding Bolt, Acid Drip, Numbing Dart, Taproot, Frost Seed, Kindling, Heat
    Shield, Frostbite, Rune Store, Blood Spark, Shove Back, Pile On and others: REPORT-v1.56.0.md).
- **v1.56.1** fix (issue #13): the Dual Swords and Quick Shot previews (`D.preview`) show each real hit, from the hit
  event's `parts` (set by `D.place`): Triple Cut is `1 ×3 = 3`, an Edge or Keen hit `2 +1, 2, 2 = 7`, Weak said once,
  then any extra hit; the total is what `D.place` deals (before the foe's guard, as every preview). Was always `v ×2`.
- **v1.59.0** Restless Die (`restless`, rules 3, every class: last in `D.ART_IDS3`, `D.AART_IDS3`, `D.MART_IDS3`,
  `D.GART_IDS3`, APPEND ONLY; drawn like the other shared artifacts, from elites, bosses and keyed chests): a re-rolled
  die never lands on the face it had. `D.restFace(u, sides, old, lo)` picks evenly from the faces lo..sides but old,
  with u the roll's own seeded draw (same code, same face); lo is the Spare Die's `D.SPARE_MIN` and Heavy Dice's 2,
  so with both artifacts a die lands 3+ and not on its old face (a d4: 3 -> 4, 4 -> 3). No face left (never with a
  d4 or d6) returns null and the plain roll stays. Every re-roll: Re-roll and Lucky Roll (`D.reroll`), Lucky Coin,
  Fresh Pull; not the turn's first roll, not the practice fight. Bot: holds it like any artifact; the Mage re-rolls
  2s too while holding it. Sims: `meta.arts` adds artifacts at the start.
  - Names checked: Fresh Toss (Fresh Pull and Long Toss are our paths), New Face (adding faces is the main idea of
    dice-builder games) dropped; Restless Die: no game item found.
- **v1.63.0** Trail Gifts (design id `omen`: offline-apps-design/mechanics-v2/omens.md, option A):
  - Opened by the Common box **Trail Luck** (`trail`, 25 Pips, perk `gifts`); no box: no gift phase, a run plays as before.
  - At the start of floors 2 and 3 (`D.GIFT_FLOORS`), before the first room, phase `gift` (`nextFloor`): pick 1 of 3
    (`s.giftOffer`, `D.giftDraw`: stream 18, seed + floor; 1 safe, 1 strong, 1 safe or odd; never two the same, never one
    held, never one whose `key` matches a held pact perk: Sharp Mood `hit` / Glass Heart, Spare Throw `rr` / Paid Rolls,
    Laden Pack `small` / Small Change; Slow Bloom floor 2 only). `D.takeGift`; held in `s.gifts` (saved; unknown dropped,
    a broken offer drawn again on load).
  - `D.GIFTS` (11): Thick Shawl +5 max health, heal 5; Spare Pouch Herbs +1 use a floor (`D.herbMax`); Key Pair +2 keys;
    Spare Throw +1 re-roll a fight (level 5: turn 1 +1 die); Sharp Mood hits +1 (`f.glass`), max health -8; Laden Pack
    +1 die, foes +10% health (`D.foeHpOf`); Grim Purse double battle gold, camp sleep half; Bold Detour an artifact from
    each elite (`roadArt`, stream 19), one more elite this floor (`D.floorMap(.., road)`: a row 2-3 fight, own stream 19,
    after the map's draws), elites hit +1; Flip Coin a die to 7 minus it (d4: 5; `D.flip`), then it rests `D.FLIP_REST` 1 turn (v1.69.0; was
    once a turn); the flip spot is its tag in `#me-gifts` (lit for a lifted die; tap, drop or Enter), no tray slot; Slow Bloom weapon 1 step down now, the next boss 2 more steps (`s.bloom`); Fog Path +1 key, the floor's first
    chest free (`s.freeChest`, `D.chestOpen`), rooms not next to you shown as ? (`D.fogHid`, UI only).
  - Thin Pack (`thin`, odd): a free plain notch on the starting weapon (`D.thinNotch`: the first of `D.NOTCH_IDS` that fits;
    counts in `s.notchN`), then 5 cards at most (`D.maxGear`). Offered only with notches on (codes with N, Mage, Guardian,
    Druid), a notch left, no notch on the weapon and 5 cards or fewer (no drop screen needed).
  - Druid: every gift works; Bold Detour's artifact comes from `D.DART_IDS3` (never the Wolf Tooth).
  - Gifts never take away a threat or a curse; no threat points (Bitter Crown still on).
  - UI: gift screen (`#gift`, cards with Safe / Strong / Odd, up, "But:" down), tags with a bow in their own row
    (`#map-gifts`, `#me-gifts`), "Gifts" in the artifact sheet and in Pause. Bot: `pickGift` (`GIFT_RANK`, `meta.gift`),
    `flipPick`.
  - Names checked: Warm Cloak (a WoW item), Key Bundle (FFXI item), Steady Hand (Back 4 Blood, FFXIV), Glass Edge (Nights
    of Azure item), Glass Bite (the v1.62.0 notch's name: Sharp Mood instead), Heavy Load (a perk), Blood Gold (a roguelite relic), Hard Road, Fog Walk (games),
    Trail Map (Oregon Trail item, Ski Lines: Trail Map), Rocky Way, Thorn Road, Grim Road, Fog Trail, Steep Path, Mist
    Path, Green Pocket (Slice & Dice) dropped. Shipped names: no game clash found.
- **v1.66.0** balance tune (REPORT-v1.66.0.md). Bot: `value()` counts a level 5 boss knocked down once (`f.phase2`,
  +60) for every class (was the Mage and the Druid only; the others left L5 bosses at 1 health and stalled). Game:
  Torch quest `D.KINDLE_WINS` 9; `D.THROW_BACK` 4 (v1.86.0: 6; Quick Return `back` -1: 3, now 5); Long Toss `pthrow` 3 / ++ 1 (9 / 10,
  no Weak; issue #14); Old Wounds `gbig` 3 (a foe hit of `D.GBIG_AT` 12+ gives 3 more Grudge); Owl transform: `f.uses`
  cleared, Weak, Clumsy, Frozen, Mute and Hex off; Rage Guard `furyBlk` 1; Wide Grip: a 5 or 6, the 2nd hit -1; Hit and
  Run `blk1` 1; Thick Coat `coatAura` 2, Ember Coat `coatCost` 2; Chain Arc from Shock `D.CHAIN_AT` 5; Spiked Shield
  Wide Shield and Barbed Rim no block; `D.GTUNE.towerThorns` 1; Opening Shot `first` 2.
- **v1.67.0** follow-up tune (REPORT-v1.67.0.md): Mirror rests `D.MIRROR_REST` 1 turn after it sends a hit back
  (`f.mirT`; the Bone King's Raise grew the hit Mirror sent back each cycle: every no-tree Mage win at L5 held Mirror+);
  Hit and Run (Short Bow tree) blocks only on a 1st shot of 1 or 2 (`blk1Lo` 2).
- **v1.69.0** phone feedback fixes. Quest freeze: a win that finishes a quest uses its item up (`questReward` splices
  `s.gear`), and the UI's `place()` read `s.gear[c]` after `D.place` for its words; a card after the item was then
  another card or gone, `D.card(undefined)` threw and `won()` never ran (a reload showed the reward). `place()` now reads
  the card before `D.place`. Notch and drop lists: the v1.63.0 gift card styles (bare `.gcard`) also matched
  `.eq.gcard` and squeezed card names into a 52px column; now `.gpicks .gcard`. Path pick with Short text: texts wrap
  (`minmax(0, 1fr)` columns). Fight: `#me-belt` puts artifacts left and Trail Gifts right on one row; `#foe-where`
  (Boss / Elite / Floor) sits under the portrait (`.foe-pic`), the marks wrap under the name. `#st-short`: a square
  Short text switch by Pause (same `og.dice.short.v1`; the Pause row stays). Flip Coin: `D.FLIP_REST` 1, the tag is the
  flip spot (see Trail Gifts). Short text no longer cuts the tree sheet (`#tsh-text`), the tree box names or the
  artifact lists to one line (they keep the short words). Respec per tab: `#tr-respec` calls `M.respec(st,
  shownTree())` ("Respec Dual Swords: 40 Pips back", "Respec Warrior class: ..."), `#tr-reset` (Reset all trees, a
  confirm) `M.respec(st, null)`; no node's req or any is in another tree (a logic test holds it), so a tab's respec
  never strands another tab's box. Path texts: Wide Flame says "Any die, burn half" (its + is the need), Root Thorns ++ "Thorns
  +2" (was the + text). Artifact duds: one rule `D.artDud` for rewards and Bold Detour; the Lantern is a dud with no
  Torch in gear (Fire Sword runs, a Torch a quest used up), so those runs get the class artifact or +5 health instead.
  e2e section `uifix`.
- **v1.71.0** Fire Sword burn cards: Fire Sword runs (rules 3) draw from `D.FPOOL` (`D.warPool`: `D.POOL` + 3, append
  only; rewards, chests and event cards), so Bellows Mastery has more to boost after the Ember Fan is gone. Coal Spill
  (1-2: burn 2, +: 3), Flare Cut (5-6: deal the die, burn 1, +: the die +1), Hot Guard (odd: burn 1, block 1, +: block
  2); numbers in `D.FTUNE`. Burn through `arrowBurn` (the fight's cap, the Torch on top); all three are attack cards
  (Fury, Mute, Bellows Mastery); Coal Spill is in `D.NUMLESS` (no Deep). Other weapons and older codes keep `D.POOL`.
  Names checked: Hot Coals (a Fire Well tree box), Ember Strike (a Steam game), Kindling (dropped before), Hot Ash (a
  Wyvern tree box), Coal Toss (a Monster Sanctuary skill), Live Coals (a Pokemon attack), Smoke Guard (a brand).
- **v1.72.0** The path pick (phase `path`) shows each path's ++ under its + on the same card: a small line
  '++ after floor N:' (the next boss; none after the last floor) with only the sentences the ++ changes
  (`plusPlus` in dice-ui.js), also in the card's aria-label. Short text on or off, it wraps in full. e2e `paths`, `uifix`.
- **v1.73.0** Issue #15: Heave takes any 2 dice (`duo: { k: 'any' }`, cost box "any 2"; was a 7+ total) and deals the
  total +1 (+: +3). Dead Eight is a cool card (`D.COOL.eight = 2`): after it hits it rests 1 turn, so every other turn;
  the card says "2 dice, then rests 1 turn", greys with "Ready in 1", and its preview says it rests. The bot reads both
  through `D.why`. 200 codes (S, AS, GT, HB) empty L3 / L5 and full L5 + all threats moved 0.5 at most. No new names.
- **v1.74.0** Honed: one Common box (`honed`, 40 Pips, `req: ['guard']`, fx `wup`), placed under Guard Up (Up Again
  moved left in `TR_COMMON`). The six class 'starts plain' boxes are gone (`M.OLD_WUP`: w-wup Honed Edge, a-wup Strung
  Bow, m-wup Tuned Well, g-wup Braced Shield, d-wup Rooted Grove, k-wup Practised Hands); `M.clean` adds 10 Pips for
  each one a save owns (once: the id is dropped, so the next save has none; `st.wupBack`, a toast at load). Their
  slots: Camp Stew (`w-stew`, camp 2), Spare String (`a-string`, rr 1), Faint Glow (`m-glow`, auraStart 1), Firm
  Footing (`g-foot`, block 1), Soft Moss (`d-moss`, camp 2), Tip Jar (`k-tip`, gold 10): 10 Pips, same req, so every
  class tree keeps 12 boxes and its cost. Names: no game clash found. Your perks (`M.perkList`, `#psheet`): Common,
  the class, that weapon's (beast's, Hands') tree, the pacts that fit, each box with its line, and the totals that add
  (`M.PERK_SUMS`: max health with pact cuts, start gold, re-rolls, turn 1 block, camp heal, heal a win). From the start
  screen (the class and weapon picked) and Pause (the boxes the run started with, `s.perkOwn`). e2e `perks`.
- **v1.75.0** Fight screen rework (design `offline-apps-design/you-row/mock2.html`, light only). The You row is You +
  status chips (Mana and Grudge are chips now; their bars are gone); block (Aura) is a hatched part of your health bar
  (`#me-blk`) with a shield + number (`#me-block`, faint at 0); the foe's block now (Guard) the same on its bar
  (`#foe-blk`, `#foe-bk`; the Guard chip is gone, the Guard trait mark stays); no "Health" word. The kit row
  (`#me-belt`): the bag (`#me-bag`, count = artifacts + gifts, opens the sheet; tap-to-use items say where they are),
  the use-now items (`#me-use`: Sly Die 1x / used, moved out of the tray; Flip Coin; lit for a lifted die, tap, drop or
  Enter), the belt (`#me-kbelt`: Herbs + 2 empty slots, 1 at 360 px and under). The win moment (`winMoment`, PF.seq):
  stamp + bar to 0, pencil X + grey, "Beaten!" / "Boss down!", one tally line, rewards slide up; 1.2 s Normal, half
  Fast, none at Off / reduced motion, a tap skips. Shift Step text: "Grove resting: end the rest now. Grove open: add 4
  to it" (Short text "Rest: end it. Open: +4"), the line it does now is lit, the preview says which. Ripe Grove / Early
  Owl: the Grove preview says "Grove: add 6 x2 = 12. At 12: the Bear" (`D.preview`), the count reads 12/12 a moment
  after it fills, a "x2 ready / used" tag (`D.groveX2`). Rules, sim and bot untouched. e2e `fightui` (390, 320).
- **v1.76.0** Hints on each card offer (rewards, chests, camps, event card lines; `hints` in dice-ui.js): the type in
  words in the fight's type colours, a die strip (1-6, or 1-4 for the Mage's d4; `D.faceCover`: green = only this card
  takes the face among your gear of the same type, grey = one of them takes it too, dashed = not taken; "2 dice" on a
  two-dice card; the Grove, wells and spells never count) with "fills 4–6", and the class hook: the Druid beast's
  boost ("Bear boost", the `D.boostable` rule, only where that beast's boost does something; not the Owl) or the
  Warrior's Fury on attack cards. All of it in the aria-label too. UI only: no rule, sim or bot reads it. Logic
  `logic-hints`, e2e `hints` (Druid Bear, Warrior, Mage at 390 and 320, Short text off and on).
- **v1.78.0** Foe dice (design offline-apps-design/curse-dice): `D.FDICE` (7 curse dice, 5 summon dice), `f.fd` ([{ id, v, c }]: the
  "On you" row, never among `f.dice`, so indexes and rolls stay), `D.FD_MOVES` (new foes only: move index -> foe die; the 15 old
  foes and 3 bosses are as before), new foes `D.NEW_FOES` (7 fights, 4 elites with `elite: true`, 3 bosses; `D.NEW_LV`, `D.NEW_ODDS`:
  `floorMap` swaps battle rooms (not the start) on stream 20 after all its draws, level 2+, bosses 3+), move kinds `call`
  (only the foe die) and `fester` (curse dice +1), `rev` moves (Revive: a small guard or hit, then `D.fdRevive` brings back the last
  cleared summon, `f.fdGone`, once each; shown in the intent), `D.fdHit(s, d, j)`
  (die >= number: gone; lower: it drops by the die; Stone Weight: the first die only chips it; Bone Splinter: any die, 1 die fewer
  next turn; `die.on = D.FDON`; v1.82.0 the Magician clears with a marked zone instead, `D.kTrade`), `D.cantFd`, `D.addFd` (3 at most, `D.FD_MAX`; a 4th:
  +1 on the lowest; Catch Knot stops the first curse die, not with Bitter Crown on a boss), curse ticks at the end of your turn
  before the foe moves (Vesicle -1 health, Ooze splits), summon ticks at the start of the foe's move (Leech heals, Pup grows and
  bites at your top face, Hatchling hits 1, Gravel Imp guard +2, Bugler calls `D.FD_CALL`). Effects: Hoarfrost (highest die -1 at
  the roll, `die.frost`), Rust Flake (block -2 a turn, `f.rustU`), Cobweb (1 die fewer), Ooze (cards block 1 less), Stone Weight
  (hits -1, `hitSize`), Bone Splinter (a frozen card; Warm Coal stops it). Rolled on stream 20 (19 is Bold Detour's), scaled
  `D.fdCap` (size x sides / 6, round up). Levels 0-1: none (bot results pinned in tests/logic-foedice.test.js); 2+: the new foes (by `D.NEW_LV`). Counters: Lancet (artifact, level 2+ draws only, last: `D.FDT.lancet`), Clean Hands (Common tree: `fdLow` 1 lower, `fdStop` the first curse die of a fight, `fdBlk` a clear blocks 3), threat Foe
  Dice (2 points: a curse die of the floor from the start, `D.FD_FLOOR`; summons +1). Page: `#fdwrap` (strip + `#fd-tip`), tap or drop
  a die on a tile, the Magician marks a zone (Clear a foe die) and taps a tile to aim it; foe-turn words (`fdWords`) and dice-fx.js `PF.fdTick` / `PF.fdGone`.
  Bot: `fdCost` in `value` / `mageValue`, `best` tries each die on each foe die, the Mage `fdPick`, the Magician's zone clear in `kPlay`.
- **v1.79.0** Cover art per pick: `DiceArt.cover(svg, weaponId, fade)` (art.js `PICK`, 21 sketches: the door, the ground
  and a die stay, a d4 for the Mage and five d10 for the Magician (v1.82.0: drawn as real d10s); the pick on the right). `#art-cover` `data-art` = the
  weapon id and an aria-label to match. A new pick draws a new layer (`g.art-l`) that fades in over the old one in 200 ms
  (none with reduced motion), then the old layer goes. `COVER_LINE` (dice-ui.js): the line under it per class; `#cover-intro`
  keeps two lines of room so nothing moves. Locked picks already fall back (`clsPick`, `wpPick`). e2e `coverart` (390, 320).
- **v1.83.0** Foe dice round 2 (design `offline-apps-design/foe-dice-2`) and Weak bands.
  **Weak bands** (both sides): Weak N takes N/2 round up off each hit (`D.weakCut`: 1-2 -1, 3-4 -2, 5-6 -3), adds up to
  `D.WEAK_MAX` 6 (your Weak too: `youWeak`, was the longer of the two), drops 1 a turn (foe: each foe move; you: each of your
  turns). Previews say `Weak -N`; the status chips show the cut. Tuned for it: the Magician's Four of a Kind Weak 3 -> 1, even
  Pair and Flush Weak 2 -> 1. Hunt the Weak (the Wolf fix) not built: with Weak bands the Wolf's path A at full L5 + all threats
  is 12.5% (200 codes, was 6), past the 10% bar.
  **Time Bomb** (`D.FDICE.bomb`, kind `bomb`): a d4 for every class (`D.fdCap` 4, stream 19), only an exact die clears it
  (`bombOk`: the die, or with the Lancet's +2; an exact die keeps the Lancet), counts down `D.FDT.bombT` 3 at the end of your
  turns (`fdCurseTick`), then blows 3 x its number past block (`fdboom`). A 1 is a Damp Bomb (`damp`): it never counts down.
  2 at most (a 3rd: Guard 3); the 4th-foe-die +1 never lands on a bomb; Clean Hands makes them 1 lower (more Damp); Catch Knot and
  Clean Hands' first-die stop do not stop it; it stays at the L5 get-up. From Cairn Mother at level 4+ (`D.FD_MOVES.cairn[3]`
  with `as`: Punch 5 x 2 becomes Plant: Punch 5 + a Time Bomb) and the Drain Maw's Plant (`plant()`, `mv.fd`).
  **Waste Not** (trait `waste`, stage 9: never drawn; the Grave Caller at level 4+ and the Drain Maw, `startFight`): at End turn
  `D.wasted(s)` counts the dice you could still use (a card, Aim, a foe die; not used, not stuck; the Sentry Die only with a foe
  die; the Magician: each High Card, `f.wasteK`), and each becomes a **Mote** (summon die at 2, `D.FDT.mote`; Clean Hands 1)
  after the foe's move. Each Mote: Guard +1 and heal 1 at the foe's move; past the 3 cap they are lost.
  **Drink** (`drink()` moves, the Drain Maw only; `o.drink` in the intent: 'Drink: your hits split'): on that turn the foe
  takes no damage (`foeTake` puts it in `f.drk.x`), and at End turn (after burn and zaps) `D.drinkSplit(x)` gives thirds of 6
  at most: back at you (past block), it heals, its block at its move (`f.drinkG`); the rest gets through. A chip shows it live.
  **Secret floor 4** (`D.DEEP`): after the floor 3 boss at level 5 with any threat (`D.deepOk`), phase `stair` ('A dark stair',
  on the event screen; `D.stair(s, down)`). `D.deepMap`: Gold Camp (`gold`: phase `rest` with `s.gc`, `goldOffer`: every
  upgrade, notch or hone you can pay for, each buy stays open, Walk on) -> Camp -> the **Drain Maw** (120 at level 0,
  `D.HP_MUL[3]`; `moves2` after the get-up; tuned to 37-39% of the full-tree L5 + all threats runs that reach it). Win:
  `s.deepWon`, `over.deep` 'won', +15 base Pips (`M.EARN.deep`), a score row, a Deep mark (dice-stats `deep`, a stair in
  Stats). Lose: the run still counts as won (`over.deep` 'lost', no retry). The map is dark ink paper with the line as stairs.
  **Sentry Die**: the Guardian tree box `g-sentry` (branch B after Firm Footing, 15 Pips). From level 2: its own d4 each turn
  (`f.sd`, stream 21, `D.SD` as the die index), foe dice only (cards refuse it), re-rolls with your re-rolls; tap it, then a
  foe die. **Sentry Oath** (pact `p-sentry`, every class but the Guardian; opens when you own the `g-sentry` box, `M.ACH` box):
  the Sentry Die; v1.87.0: dice you gain are d4s, and the Mage and the Magician never gain a die (`noDie` with `D.noGain`:
  `D.addDie`, die offers greyed, the turn's extra dice, Chain Roll, Laden Pack and Spare Throw L5 gifts, the Magician's Worn
  Chip and Chain Roll re-roll; `D.d4Gain` for the others). Bot: bombs and Motes in `fdCost`, `roundTwo`
  (Drink, Waste Not), the Sentry Die in `best` / `fdPick` / `kFd`, always goes down the stair. Library: floor 4, Time Bomb, Mote,
  Cairn and Caller lines; How to play: foe dice table, Drink, floor 4, Sentry Die. e2e `foedice2` (390, 320).
- **v1.84.1** Tools only: `tools/dice-sim.js` tree `full` is now a tree a player can own: of each pick pair
  (`M.takenBy`) only the first box (as `tools/dice-journey.js` buys). The old `full` (both boxes of each pair) is `fullx`.
  `TREES` is exported; logic test in `tests/logic-dicepar.test.js` (never both boxes of a pair). No game rule change.
- **v1.83.1** Spiked Shield path B **Set Shield** ++ (the user's pick): a 1 or 2 blocks 5 instead of 3, no Thorns
  (`up2` fx `braceBlk` +2 on top of the + 3; + stays a 1 blocks 3). The card text, Library and path preview read
  `D.PATHS`. Logic test in the Guardian paths test (++: a 1 or 2 blocks 5, no Thorns; a 3 as normal).
- **v1.81.0** The cover die shows the picked level: `DiceArt.cover(svg, id, fade, level)`, `DiceArt.faces(id, level)`.
  d6: Zen and L0 6, L1-L5 1-5. Mage d4: Zen and L0 4, L1-L4, L5 two d4 (4 and 1). Magician: the front-left d10 shows 10 or
  the level as a number, the other four keep their dot. The die is `g.art-die` (its own seeds, so the pick looks the same),
  each die a `g.art-d` with `data-face` and its pips in `g.art-pips`; `#art-cover` `data-face` (`4+1`). A new level redraws
  only the die, with a 250 ms tumble (`.tumble`, none with reduced motion); the aria-label does not change. The Sword is a
  short blade (60% of the Long Sword) and the Short Bow points right, so they read apart from the Long Sword and Long Bow.
  e2e `coverdie` (390, 320).
- **v1.82.0** The cover door frame takes the class colour (the user: 'the white door frame (not the shade area), to have a
  theme color'): Warrior red, Archer green, Guardian silver, Mage ice-blue, Druid brown, Magician a soft rainbow gradient
  (art.js `FRAME`, `CLS`; `DiceArt.frames`, `DiceArt.classOf`). The band between the two arches is a plain svg path
  (`.art-frame`, evenodd) under the pencil lines, with a darker shade of the same colour on its lower right
  (`.art-shade`, a gradient, as if light falls from the top left). The hatched inside, the lines, the die and the pick
  stay. Gradient ids are `artf<n>`, new per drawing, so two fading layers never share one. `#art-cover` `data-frame` =
  the class. It changes with the pick and its fade. The Library does not draw the cover. e2e `coverart` (390, 320).
- **v1.82.1** The Pause buttons in one column (the user: 'the PipClimb Pause screen, buttons are all over the place'):
  every button is the same width (up to 300 px) and 44 px high, in groups with a thin line between (`.pz-col`,
  `.pz-g`): Resume (filled); Restart turn and Restart battle with their note; Your perks, Library, Short text and
  Fight speed; then Start screen and Resign run last, in red, with its Yes (red) / No ask. The Artifacts, Gifts and
  Quests lists come after the buttons. Same ids, same behaviour; Tab order = the order you see. The pressed Fight
  speed and Short text are pencil on paper now (the pressed Off was blue on black). Escape on Pause closes the Resign
  ask if it is open, else resumes (P still works). e2e `pausecol` (390, 320).
  Reward cards fit the screen (user screenshot, Guardian after an elite, Short text on): the one-line Short text
  (with ...) pushed the `.picks` grid wider than the screen, so every card lost its right edge. `.picks` and `.pick` use
  `minmax(0, 1fr)` now; at 320 the kind label (RARE GEAR) sits on its own line above a long name. e2e `rewardfit`
  (gear, artifact, hone, belt item, gift, elite; Short text on and off; 390, 320).
- **v1.38.0** Pact challenges: each of the 10 pacts is locked until its challenge is done (`M.ACH`, see Pacts above);
  the buy sheet's Open row shows the challenge and progress, How to play and the glossary list them. No new names.

## Library (v1.80.0)

The user: 'the How to play section is not helpful as we grow'. **Library** (`#lib`, `games/dice/dice-lib.js`): from the
start screen (`#lib-open`, under How to play, which stays) and Pause (`#pz-lib`). Eight tabs: Basics, Classes (each
class, its weapons / beasts / hands with -, base, Path A / Path B + and ++, kit, class artifact, quests; the Magician's
hands), Cards (each gear card once, under its class or Shared, with type, + text, uses and pools; belt items; Herbs),
Artifacts & Gifts (Tap to use: Sly Die, Flip Coin), Statuses (one line each and where they come from), Foes (per floor:
health, elite health, moves; the foe dice), Pacts & Threats (up, down, fits, challenge; ranks and points), Tree (every
box of the Common, class and weapon trees: cost, branch, needs, effect). `L.build` reads only the game's tables
(`D.CLASSES`, `D.PATHS`, `D.CARDS` + pools, `D.ARTS`, `D.GIFTS`, `D.QUESTS`, `D.FOES`, `D.FDICE`, `M.PACTS`,
`M.THREATS`, `M.treeNodes`), so nothing is a hand copy. Search (`#lib-q`) filters across tabs, a heading per tab.
**Spoilers**: a class or weapon not open (the start screen's `clsOpen` / `wpOpen`; its trees too), or a card, artifact,
gift, foe or foe die never met, is a grey '?' tile with no text and no search text. Met = offered or held (gear, belt,
offers, artifacts, gifts held or offered) or fought (the foe and its foe dice), `L.mark` after each save; kept in the
meta save as `seen` `{ c, a, g, f, d: { id: 1 } }` (`M.clean` keeps known ids). Back-filled at load from the saved run
and the Record stats runs (deck, artifacts, offers, foes). **Show all** (`libAll` in the meta save) shows everything.
Short text shortens each line. The clock stops while the Library is open. Tests: `tests/logic-library.test.js`, e2e
section `lib` (390 and 320).

**v1.107.1 Statuses & tags** (the user: 'enrich to include Notch effects, quest tags (Lit), and Scorn'). The Statuses
tab is now **Statuses & tags** (still 8 tabs) with every tag, chip and keyword the game can show: On you (plus the fight
chips: Block -N `D.BONE.hole`, Blocked (the charms of `D.WARDS`, Catch Knot, Showman), Immune, Shell, Nock, Mark x2, Duck
ready, Mirror, Hold, Unbreakable, Flame; keys `s:hole` ...), On the foe (plus Burr, Drink `D.FDT.drinkCap`), **Foe traits**
(moved here from the Foes tab, keys `r:<id>`; the bosses-3 rows add their fight chip with `D.B3` numbers), **Notches**
(`D.NOTCH_IDS` + `D.TWIST_IDS`, keys `x:<id>`: text, the cards each fits from `D.notchWhy`'s rules, where from: elites
levels 0-2, Cold Forge, a camp `D.NOTCH_GOLD` with the Notch Knife box), **Quest tags** (`q:open` Quest n/m, failed, done;
each `D.WMODS` weapon mod `m:<id>` with its class and quest goal: Lit for the Warrior's Kindle Steel; Bellows Mastery
`q:mastery`), **Card tags** (`D.TYPES` `y:atk/def/util`, Ready in N, Thrown, Needs burn, Used) and **Armsmaster and
Magician words** (`z:`: Misfire, Finale, Cycle, Temper, Tower Guard from `D.ARMS`; Magic die, Locked, Zones; '?' until
open). Every row has a From: line. **Tap a chip**: each fight chip (`.st-chip`, `.fx-chip`) carries `data-lib` (dice-ui.js
`lb(key)`, role button, Enter / Space) and opens the Library at its row (`libAt`: its tab, the row marked `.lb-hit`,
scrolled into view and focused); Back or Esc returns to the fight. The foe tip (a trait mark, the guard, the Bitter
Crown) has a 44 px Library button. Coverage tests (`tests/logic-library.test.js`): every id in `D.TRAITS`, `D.STATUS`,
`D.NOTCHES`, `D.WMODS`, `D.TYPES`, `D.FDICE`, `D.ARTS`, `D.GIFTS`, `D.SHOP_IDS`, `M.PACTS`, `M.THREATS` and every quest
reward has a row, and every chip line in dice-ui.js has an `lb('key')` naming an open row. No rule change. e2e section
`lib107` (390, 320; `LIB_SHOTS` for the shots).

**v1.108.0 the Armsmaster's paged board** (the user: 'one BIG LEFT and one BIG RIGHT, one screen still showing 4 cards,
but all within same category'; design `offline-apps-design/arms-pages/`). One page a box, Swords, Bows, Shields, Spells
(`armsPage`; the small arrows and `armsSel` are gone). A 52 px Left / Right (they say the page they go to, wrap), the page
name in the class colour ('Page n/4 · k of 4 used', also said in `#apage-live`), a strip of 4 tabs (tap to jump; the value
placed this turn, 4 cycle dots; `aria-current` on the open one), ← → keys. A placed value goes on to the next page with a
move (`armsNext`: in order, wrapping; none left: it stays); a new turn stays on the page; a new fight opens Swords. The form
holding this turn's value is not greyed; the last form of a cycle has a Finale +3 tag. The page slides in (0.25 s), at once
with reduced motion or Speed Off. Buttons only, no swipe. The fight hello for the Armsmaster no longer uses the Cardician's
zone words. No rule change: dice.js untouched. e2e section `arms` (390, 320).

**v1.115.2 the Trap quest at 18 XP** (the user's pick; analysis `offline-apps-design/pip-quests/TRAP.md`). Knotted Arrow
`D.CQ_WINS.knotted` 24 -> 18 XP: done by floor 2 in ~87% of full-tree runs, so floor 3 uses the Weak (at 24 it ended on
the last fight). The win moment keeps the fight's cards, and their quest line was one win behind until the next fight: now
`qBump` (dice-ui.js) sets each open quest line (`data-q`, `data-n`) to the count after the win, with a small 'Quest +N' tag
(the last one: 'Quest done'); the card's label follows. Pause and the next fight read the same state. Bot sim (200 codes,
2 jobs, L3 full tree): Short Bow 100, Long Bow 93 (was 86). How to play says 18.

**v1.132.0 Weapon balance pass** (KR: 70-90% full-tree L3 per weapon; design `offline-apps-design/pip-weapons-v1071/`,
build notes `BUILD.md` and `RULES.md` there). Two rules: **Corrode fades** `D.CORRODE_FADE` (1) at the end of each turn,
after the foe's move, every class and source (the Trap's timed share `f.tcor` drops first; event `corrodefade`); **Spiked
Shield Thorns once a turn** (`D.SPIKED_ONCE`): only the first Spiked Shield die a turn that gives Thorns gives them (its
tree's Thorns too, `f.spkT` / `f.spkLate`); later ones give only their block. The Armsmaster's Spiked form keeps the old
rule (`D.ARMS_KEEP.spikedEvery`). Retune for them: `D.BOW_PLUS.acid` -1 (an odd die deals half, round down), Dissolve the
1st shot a turn (`corFirst`), Weakening Acid at Corrode 5+ (`weakCAt`), Twin Vials every other turn and 3 less
(`perOff`: uses fewer on even turns); `D.GTUNE.spiked` -1 (Thorns the die -1). Numbers only, two small rule widenings (Great Blow `furyX` is now "half again" per 0.5,
1 = x2 as before; Pin Shot reads `pinAt`, default 4). No tree box or path step at 0 power. Warrior: Quick Hands later
swings 8 less (Steady Hands -1, Even Pace -2), Finisher +1, Great Blow Fury half again and no 6 bonus, Swing Again 2nd die
-2 (++ -1), Six Smash +1 (++ +2); Deep Cuts on a 1, Twin Storm +1, Keen Pair on a 1, Low Guard 1-2 blocks 1 (++ 2).
Archer: `D.BOW_PLUS.short` -2 (ruling it_337dc434), Pin Shot on a 5+, Light Draw 5 deals 1 (`five` 2), Rising Shots a 6 +1, Spill Shot spills on a 6
(++ round down); Second Bolt 8 less, Last Bolt +1 (2 in all); Strong Acid I / II +1 / +1, Eat Through no low bonus,
Twin Vials (see above), `D.NUMB` 1. Mage: 18 -> 20 health, `D.SPELL` Jolt 3/4, Frost Lance 5/8, Fireball 12/17, Fire Coat
Aura 2/4; Frost Bark Lance -2, Ice Sprout twice a turn (++ 3), Low Embers 1-2 (++ 1-3), Thick Coat I +2, Big Fireball +3,
Rune Hoard 1 Aura a 2 mana (++ a 1), Blood Static 2 (++ 3). Guardian: Twin Walls 5 less; `D.GTUNE.spiked` 0 and
`spikedBlock` 0 (Spiked Shield: no block; Thorns see above), Deep Spikes no Thorns, Set Shield 2 (++ stays 5, the user's
v1.83.1 pick); `D.GTUNE.maceX` 0.25 (Grudge x1.25), Rage Start 2, Spite Mend a 5 (++ a 4); Spike Shove a 3 (++ a 2).
Kept at v1.107 (a 0 would leave no power): Steady Hands, Keen Edge II, Triple Cut II, Heavy Bolt, Dissolve, Sharp Tip,
Bulwark, Long Spikes I / II. Thorn Oath is `M.OATH_X` (Thorns x3 since v1.132.0, the default until the user picks (was x4); fx `thornsX` = `M.OATH_X - 1`, its text reads
it: x3 or x2 is a one-line change). The Armsmaster's Short Bow, Spiked Shield and Mace forms keep their v1.107 numbers
(`D.ARMS_KEEP`, `D.ARMS_TEXT`): no Magician change. Druid, Magician, burn caps untouched.
Band tune (it_b1f3034b): **Crossbow** `D.BOW_PLUS.cross` -1, Second Bolt every other turn (`perOff`); **Tower Shield**
`D.GTUNE.tower` -4 (1 at least), Thorns +1 on a 6 only (`towerThornsAt`), Twin Walls every other turn. The Armsmaster's
Crossbow and Tower forms keep their old numbers (`D.ARMS_KEEP.tower`, `D.ARMS_TEXT`).

**v1.115.3 Armsmaster fixes** (review: `offline-apps-design/arms-forms/README.md`). The Crossbow hits through Guard
(`pierceFoe`), and the Armsmaster's hit bonuses lived in `hitFoe` only, so its Temper (+3 a step), the Finale, Sharp Hands
and Opening Act did nothing on it: Crossbow++ on a 4 dealt 4. Now `armsHit` adds them for both (Crossbow++ on a 4: 10, the
foe's block untouched). The Fire Sword's Temper is burn +1 a step (its card and How to play); its hit past the burn cap
also got the +3 a step, which no card said: gone (`f.utmp` has no Temper for the Fire Sword; the Finale stays). Sim bot:
`armsChill` (tools/dice-sim.js) counts Chill (2 a stack left), so the bot plays Cold Hand and the Spell box resets (it
played it about once in 180 turns, so the box stopped after Jolt, Sap and Ward). No other rule change.

## Files

```
games/dice/             index.html (markup and icon symbols), dice-lib.js (the Library), art.js (Rough.js sketches), dice-stats.js (Record stats: record, tables, export / import),
                        dice-icons.js, dice-words.js (Icon text, generated), dice-fx.js, fight-bg.js, event-art.js, map-art.js (motion and drawings)
games/dice/logic/       the rules, 17 parts in load order (v1.188.1; was dice.js): core (numbers, mix, levels, weapons, classes, codes), cards, card-text, foes,
                        foe-dice, map, events, fight, items, hits, hands, place, spells, quests, turn, rewards, save (score, share, practice, D.restore)
games/dice/dice.js      node entry: loads logic/ in order, returns Dice (tests and tools require it; the page does not load it)
games/dice/meta/        Pips, hero trees, weapon trees, pacts, threats, player state: trees, weapon-trees, pacts, player (was dice-meta.js)
games/dice/dice-meta.js node entry for meta/ (DiceMeta)
games/dice/ui/          the screens, 13 parts (was dice-ui.js): base (storage, stats, clock, helpers, motion), screens (and cover), map, perks,
                        foe-dice, fight, hands, play, pick, tree, over (run over, practice, Stats, Library), input (pause, drag, taps), start
games/dice/css/         the styles, 5 parts linked in order (was dice.css): base, screens, classes, fight, extras
tools/dice-stats.js     Pip Climb: prints the Stats tables from exported stats files (not shipped)
js/run.js               shared run codes (letter + 5 digits, Daily yymmdd), seeded hash, share text, pasted results, the On this code table
tools/dice-sim.js       Pip Climb balance: a greedy bot plays many codes (not shipped)
tools/dice-msim.js      Pip Climb v1.33.0 balance matrix: every weapon, empty and full tree, levels, pacts (not shipped)
tools/dice-glossary.js  writes games/dice/glossary.html, a local list of classes, weapons, gear, artifacts, statuses, foes, levels, codes from dice.js; run: node tools/dice-glossary.js (output gitignored, not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-dice.test.js   # Pip Climb + js/run.js: codes (old + weapon codes), pinned seeds, weapons, statuses, restart, thorn kill, maps for 200 seeds, roll independence, every card and foe move, rewards, score, share/paste, practice script, save, bot balance (100 codes)
# Pip Climb: practice fight (drag + tap-tap), map, a fight, reward, reload + resume, pause, Exit + Continue, same code = same dice, Daily, run over, share + paste, Stats, 320 px, offline, Record stats (off by default, records when on, export + import, Stats page at 390 and 320):
NODE_PATH=/path/to/node_modules node tests/e2e-dice.js /tmp/dice-out /tmp/dice-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```

## Icon text (v1.137.0)

Design: offline-apps-design/pip-wording/README.md (the user's answers: Q1 a die with ?, Q2 class-only lines, Q3 foe Weak
is Dazed). `tools/dice-words.js` lists every player text in the game's tables and joins it with its short line in
`tools/dice-words.txt` (key `sec|id|field`); it writes `games/dice/dice-words.js` ({ long text: short line }; run it after
any text change, `--check` in tests/logic-dicewords.test.js). `dice-icons.js` draws a short line: `{icon}` tokens as 24 px SVG
with a word each for screen readers, `{v}` the die (a ? until a die is on the card, then its number), `{d5}` a face,
`{d4-6}` a range, `1×/turn` tags, `[Class: ...]` only for that class, a number and its icon in one nowrap span. The page
(dice-ui.js `wH` / `bH`) shows it on cards, rewards, the replace step, gifts, events, the shop, Pause lists, the tree sheet,
the cover's weapon line and above each Library row; the long text stays in the title, the aria-label, How to play and the
Library. A text with no short line shows long (v1.137.1: built texts have one, below). Pause: Icon text on / off
(`og.dice.icons.v1`, on unless 'off'); the e2e suite turns it off for the old text checks, its icons and iconsall sections
turn it on. Foe Weak reads Dazed in every text (the field stays `fweak`, so saves load as they are). Spiked Shield: a later
die a turn blocks `D.GTUNE.spikedLate` (1; was 0).

v1.137.1: the lookup is `DiceIcons.find(DiceWords, text)`. It tries the text (X read as `{v}`); then the same words with
other numbers (Long Trap's Dazed 3, the Long Sword with its tree, Quest 2/18, Grove +6, a +1 arrow): the short line of that
text with the numbers moved over, by order of use, or no line when the counts differ (never a wrong number); then the
longest head with a line plus each sentence after it (a card + its quest, weapon mod and notch lines from `D.cardExtra`);
then the reward wrappers. `tools/dice-words.js` adds the built lines' base forms (`Quest 0/N: ...`, `<mod>: ...`,
`Notch <name>: ...`, the thrown card, Shift Step's and the quiver's rows). The Magician's zones use `D.handShort`; a quest
done toast uses the quest's done line with your weapon's name. Long Trap also edits the Trap's split lines (the fight card
said Dazed 2). Layout: Library rows sit in one `minmax(0, 1fr)` column and long "Only: ..." tags wrap (pact rows were 441 px
at 390); the gear list's card column no longer grows to its head, and at 360 px and below the need badge goes under the name.

v1.137.2: three more built lines show icons. The foe's next move uses `D.intentShort(f)` (`Next: 4 {fist} ×2 + {weak}2`; End,
Blow and Stunned stay long). A foe die's sheet shows what it does (its `dice-words.js` line) and how it clears (a short
line with the die's numbers). The tree sheet's Up and But rows for a pact split its line at ▼ (`DiceIcons.ud`); a class
part keeps its class name (`Magician: 1 {reroll} a turn, not 2`). A built line shows only when it keeps every number of
its long text (`DiceIcons.fits`), else the long text shows. The long text is in an sr-only span and the title; a tap on the
next move says it in the message line.

## Review fixes (v1.153.0)

From the persona review (`offline-apps-design/reviews/pip-climb/README.md`, ranks 1-7 and 9-12, bug 10; build notes in
`reviews/pip-climb/fix-1/PR.md`).

- **Hint in the dice row.** `#msg` (the step hint and the red "why" line) is the first line of the sticky `.trayrow`, so it
  is always in view (it was under the tray at 390x844). It shows 3 lines and scrolls past that. The Magician has no dice
  row: the hint goes above the hand (`renderFight`). (v1.153.0 to v1.168.1: a second Pause, `#tpause`, sat beside it; v1.168.2 keeps only the top one.)
- **Compact fight** (`@media (max-height: 600px)`): a 2-line hint with Re-roll and Pause on its line, then the dice (one
  row that scrolls sideways) and End turn; a smaller foe head, no XP bar, tighter cards. At 320x568 a full gear row shows.
- **How to play tables** Notches, Twisted notches, Foe dice, Quests and Foe traits wrap (`wrap2`); e2e checks every table fits.
- **Next level.** A first win at a level below the top sets `s.lvUp` and picks the next level on the cover; the win
  screen says "Level N is open." once and shows **Play level N** (`#ov-next`). It used to repeat on every win (bug 3).
- **Focus** (bug 7): after a DOM change, a keyboard user's focus goes back to the same control (its id, or the same
  `data-*` in the same box), else the next die / the box's first button, else the screen's heading (`fkBack`, a
  MutationObserver; touch and mouse users are left alone).
- **Words.** The foe's next move keeps its name in the icon line (`Bite 3 {fist}`, `Guard 4 {guard}, blocks your hits`);
  the foe chip says Dazed (was Weak, heard Dazed); Hot meal / Stonic, Net, Rally Horn, Field Kit and Tough I-IV have a
  verb; a two-dice reward drops the doubled `any 2:` (bug 4); the first fight says once why the start weapon has a −
  and that 8 XP lifts it (`og.dice.tipminus.v1`); hints say "a card that fits" and "the foe's Next line" (no colour words).
- **Offers** (bug 2): after the map step, a second copy of the same artifact in one offer is +5 health. The map / reward
  chip counts every re-roll a fight starts with (`D.fightRR`: level, Paid Rolls, Spare Throw, Lucky Roll); the Magician
  reads "2 re-rolls a turn + N a fight" (bug 5).
- **Screen readers and taps** (rank 11): a card's label says "fits the 4" or "does not fit the 4: <why>" while a die is
  lifted. Contrast: a resting card's "Ready in N" at full strength, `.nofit` cards at 0.7, `--ty-atk` `#a65300`. 44 px:
  level boxes (5 columns), threat steppers, and an invisible 44 px ring on status chips and the 40 px dice at 360 px and below.
- **First run** (rank 9): the practice fight shows a key of the 4 main icons (die, damage, block, health); the practice-done
  screen is 3 short lines; a loss before the first win says "Most first runs end at the first boss. Your Pips are kept".
- **Zen** (rank 10): its rule says a Zen win opens nothing.
- **Commuter** (rank 12): Resume is the last Pause button; after each boss a "Floor N cleared" banner and a "Saved: you can
  stop now" toast. A tapped map room is kept for the run, floor and step (`og.dice.mapsel.v1`, bug 10).

Not done here: the update banner's 36 px Dismiss (shared `js/app.js`), the Library sub-line contrast (4.03:1), map label
px fonts. Tests: e2e-dice `review153` (390x844, 320x568).

## Your progress (v1.154.0)

Review rank 14 (`offline-apps-design/reviews/pip-climb/fix-2/PR.md`). A cover button, **Your progress** (its line:
`3 of 341 boxes · 2 weapons won`), opens the Stats page at a **Your progress** block, built from the Pip save and the On
this code results, so it shows with Record stats off:

- Hero tree boxes owned of all 341 (`Mt.NODES`), Pips spent (`Mt.spentOn`) and Pips to spend, weapons won of 22
  (`Mt.wonOf(st, 'w', id).any`, Zen wins too), signature tasks of 6 (`Mt.sigOpen`).
- **Best level by class**: Level N, Zen only, or locked / none yet.
- **Daily, last 7 days**: each day's best try on this phone (`og.dice.results.v1`, the codes with a date), or not played.

**Record stats** is on for a new player: no Pip Climb save at all (`og.dice.rec.v1`, meta, level, practice and run keys
all missing). A phone that played before keeps its switch as it was.

**Pips**: a boss pays 6 base Pips (`M.EARN.boss`, was 5). The journey bot (`tools/dice-journey.js`, 2 seeds x 200 runs)
earned 32.5 Pips a run on runs 51-100 against 36.4 on runs 21-50; with 6 it is 35.7 (runs 101-200 move about 1).

## Max-threat tune (v1.156.0)

Review rank 8 (`offline-apps-design/reviews/pip-climb/fix-3/PR.md`). A Wyvern run's burn cap is 2 lower
(`D.WYV_BURN_CUT`): 3, Hot Scales 4, Breath++ 5. It is a fixed cut, the same with any threats or marks. Full tree,
level 3, every threat: Wyvern 53% -> 31.5% (full level 3 97.5 -> 94, empty 0). The 5 weapons at 1-2.5% with every
threat (Tower Shield, Short Bow, Crossbow, Shove Shield, Long Bow) are not changed: every lever simmed lifted their
full level 3 win % (84-88.5 now) more than their max-threat one, out of the 70-90 band. Rank 13 (3 reward picks on
level 3) was simmed and dropped: Oak Well's empty-tree level 3 went to 6.5%.

## Item balance pass (v1.161.0)

Every gear card, artifact and notch was valued (`offline-apps-design/pip-items/README.md`): damage, block and heal
for each die face, and the bot holding each item from the start (200 codes, level 1, empty tree, the same codes with
and without it). Items that rarely helped got a small number change; a few that won far more than the rest got a
small cut. Old codes play the new numbers (the pinned bot runs moved).

- Cards: Bomb deals 15 (was 12); Net takes 4-6 (+: 3-6); Buckler blocks the die +1; Lucky Coin takes 1-4 (+: 1-5);
  Whetstone adds 2 (+: 3); Shake Off heals 2 (`D.FREE.heal`, +: 3); Unbreakable takes 4-6 (+: 3-6); Coal Spill also
  deals 2 (`D.FTUNE.coalHit`; Deep fits it now); Hot Guard blocks the die (+: the die +1); Seed Pod adds both dice +1 (+: +3); Green Mend heals 3
  (+: 4). Cuts: Fork Axe odd deals the die +2 (+: +3); Nettle Lash deals the die (+: +1); Mirror costs 5 mana (+: 4).
- Artifacts: Rabbit Foot lifts your first die every turn (was each fight); Lantern's Torch also burns 1 more; Gold
  Tooth 40% (was 25%); Mana Pearl keeps 7 (`D.PEARL_KEEP`); Pocket Acorn keeps 6 (`D.ACORN_KEEP`).
- Notches: Lift makes a 1, 2 or 3 count as 4; Again works twice a fight; Fever Edge +3 damage; Blood Sip +2 damage;
  Lead Hilt +2 damage (was +3).
- Not changed: the Magician's hands and artifacts (the user's design), the two-dice cards (Heave, Stair Cut, Ladder
  Shot, Hoof Storm, Twin Luck test as fair or strong), Quick Shot, Ladder Shot, Snag Shot, Burr Arrow and Sling Stone (the bows' full-tree level 3 sits at 89-91
  with 500 codes; a Snag / Burr / Sling buff lifted them), and cards the bot cannot judge (Mark, Split Arrow, Big Quiver, Smoke Bomb, Hit Back, Spyglass, Spare Die,
  Restless Die, Camp Kit).
- Issue #94: the run's weapon card shows its real caps (`capText`): Corrode (Strong Acid I + II add to Etch Drip++,
  up to 9; the card said 7), the Fire Sword's and the Wyvern's burn, and the Rune Well's Chill. The caps always added
  up; only the text was wrong. Strong Acid II and Hot Scales say what they reach with the ++ path.


## Weapon band fix (v1.161.1)

Item it_e5eda82b, `offline-apps-design/pip-weapons-band/PR.md`. Full-tree level 3 bot win %, before -> after (500
codes; a "before" threats number is 200 codes); the threats row is full level 3 with every threat at its top rank.

- Long Bow: `D.BOW_PLUS.longbow` -1: the first die of a shot deals itself -1 (6, 1, 1 -> 5 +1 +1 = 7). Full L3 90 -> 85.8,
  threats 2.5 -> 1.4. The Armsmaster's Bow form keeps its own numbers (`D.ARMS_KEEP`).
- Crossbow tree: Second Bolt's 2nd bolt deals 10 less (was 8); Pinning Bolt leaves the foe Dazed 1 on the 1st bolt
  each turn only (`{ pin: 1, pinAt: 1 }`, was every bolt). Full L3 90.6 -> 87.8, threats 2 -> 2.2.
- Spiked Shield: each foe hit your Thorns meet uses up 4 of them (`D.GTUNE.spikedUse`; a Spiked Shield run only, the
  Armsmaster and Tower Shield keep theirs). Full L3 100 (200 codes) -> 84, threats 26.5 -> 2.8. Guardian mean on the threats row
  5.55 (Tower 1.6, Spiked 2.8, Mace 14.8, Shove 3): over the 5 floor. Thorn Oath, Long Spikes and Iron Briar unchanged.
- Acid Bow: not changed (96.5). Its threats row carries the Archer mean (24.2 of 7.25); every lever simmed
  (shot -2, Twin Vials 5 less, no Corrode on turn 1, and the v1.137.0 list) cut the threats row two times or more
  as hard as level 3.

## Tree off (v1.168.0)

User: 'on run, can choose to disable common or class or subclass tree. Instead of refund (Reason: to simulate run)'.
Design and shots: `offline-apps-design/pip-tree-off/` (README, star picks).

- `st.toff` (`{ tree id: 1 }`, in the meta save): 'common', a class id or a weapon id; `M.treeKind` ('common' / 'class' /
  'sub', null for pacts), `M.treeOn`, `M.treeSwitch`. Per tree: the Warrior off leaves the Mage on. Free, any time, kept.
  An old save has none: every tree on; `M.clean` keeps known tree ids only.
- A new run gets `M.runOwn(st)` (`M.activeOwn` without the trees off, via `M.dropTrees`): the boxes stay bought, no
  refund. A class's signature box sits in its tree and goes off with it. `s.toff` = `M.offKinds` (the kinds the run lost
  boxes from), `s.perkOwn` what it started with; a mid-run switch changes the next run only. Threats and pacts as before.
- Same Pips, gold Pips, first-win bonus, XP, quests, pact tasks, Won before marks and levels opened (never more).
  `M.winAdd` counts `st.toffWins` (Your progress 'Wins with a tree off'); Record stats keeps `toff` on the run.
- UI: Your perks (start screen) puts an On/Off switch (`.psw`, `data-tsw`) in each tree header; off = `N · off`, grey
  boxes, the totals without them. The Your perks button: '6 of 9 boxes · 1 tree off' (`#perks-toff`). Run: a dashed tag
  `#toff-tag` by the code ('Off: Class', 'Off: Common+Class', 'Off: all trees'; the aria label names the trees);
  run end `#ov-toff` and the line `#ov-toffl`.
- Sims: `node tools/dice-sim.js 200 3 S full-class` (`full-common`, `full-sub`, `full-all`, joined with `+`).
  `full-all` = no tree. Tests: `tests/logic-dicetreeoff.test.js`, e2e `treeoff` (390, 320).

## Short Bow 1 at least (v1.168.1)

Item it_f091cdc6, `offline-apps-design/pip-shortbow/PR.md`. The Short Bow's own number is 1 at least:
`bowShot` deals `max(1, die - 2 + bow extras)`, and Weak, the foe's guard and Shrug cut after, so only they take a shot
to 0 (a 1 with Weak 1 deals 0). `D.bowParts` uses the same floor (`floor: true` when it lifts the shot) and
`D.bowSum` adds ", at least 1". Card: "Deal {v}-2, at least 1, twice a turn". 200 codes, Short Bow: full L3 89 -> 90,
empty L3 / L5 0 / 0, full L5 max threats 1 -> 1; Fresh Pull path 72 -> 77, Spill Shot 91.5 -> 92.5. No tree perk changed.

## Fight fit (v1.168.2)

Item it_f182b9d7, `offline-apps-design/pip-layout/` (PR.md, before / after shots). Layout only: no game numbers change.

- **No page scroll in a fight** at 390x844, 320x568 and 844x390. In a fight (not the practice fight) the page header is
  hidden (`body.pc-fight`); its Exit is in Pause (`#pz-exit`, "Exit to menu (the run is kept)", fight only; `js/app.js`
  wires every `a[data-exit]`). `.dd.fighting` drops its bottom padding.
- **Fit steps** (`fitFight` in `dice-ui.js`): after a render, a resize, or when `#fight` / `#trayrow` change size
  (ResizeObserver), while the page is taller than the screen it adds `.fit1`, `.fit2`, `.fit3` on `#dd` (only up within a
  fight; a resize or leaving the fight starts at 0). fit1: tighter cards. fit2: each card a row, CSS only (same DOM):
  the slot left, the need box on the slot's bottom edge, the name and words right; at 360 px and less the card icon sits by
  the need box; a long name (`.mk-r`) puts its mark under the name. fit3: You and your bar on one line, the foe's health
  on its name line, a smaller hint, the short-screen dice row (hint + Re-roll, then dice + End turn; the dice wrap, never
  scroll, so the Prism Quiver pick shows).
- **Phone on its side** (`orientation: landscape` and height 500 px or less): the foe and you on the left, the gear on
  the right, the dice row under both on one line (hint, dice, Re-roll, End turn).
- **One Pause**: the dice row Pause (`#tpause`, v1.153.0) is gone; the status row Pause stays (P key, `aria-label`).
- **The hint** (`#msg`) wraps in full: no `max-height`, no inner scroll.
- Tests: e2e `fightfit` (3 sizes x 4 / 6 cards x short / long hint: no page scroll, every card above the dice row, one
  Pause, the hint wraps; P opens Pause, Exit to menu keeps the run; the Magician; the practice fight keeps the header).

## Back at the top, a real switch (v1.169.1)

Item it_0aaac5a5, `offline-apps-design/back-button/` (PR.md, before / after shots). Two user reports.

- **Back at the top.** On Stats (and Your progress), the Library, the Hero tree and the Pip shop, the header's Exit reads
  "Back" (`js/app.js` `OGBack`, set in `show()`): it runs the screen's own Back / Done (`closeStats`, `closeLib`,
  `toCover`). Esc and the phone's or browser's back do the same. Every other screen keeps Exit; a fight has no header
  (Exit is in Pause, v1.168.2). The bottom Back / Done buttons stay: these pages are long.
- **The On | Off switch** (Your perks tree switches, the pact switches, the tree sheet's "Use in runs"): a framed button
  with both words, the part in use filled (On blue, Off dark grey), 44 px, a 3 px focus ring (`.psw`, `.psw-seg`).
  aria-pressed carries the state; the words are aria-hidden as before. Light mode only.

## Short Bow new-player pass: Nock is the big shot (v1.169.2)

Item it_84c2660a, `offline-apps-design/pip-shortbow-2/PR.md` (sim tables). User: a fresh Archer took forever on the
first monster, the Short Bow went dead once better gear came, Nock was the first card swapped out, Sidestep was too
strong next to Barbs.

- **Nock** (`nock`, no longer a split card, out of `D.SPLIT_OLD`): any die; your next bow shot **this turn** deals the
  die more (`f.nock = { n: v + cd.add, until: f.turn }`); +: the die +1. Unused, it is gone at the end of the turn.
  Ready Nock (Long Bow tree, `nock` 1) still adds 1. The Short Bow card is unchanged (1-4, the die -2, at least 1,
  twice a turn), so its 1, 2 and 4 rules (Barbs, Fresh Pull, Hit and Run, Sidestep) keep their dice.
- **Spill Shot** (path A): a 6 spills into hits of 1 and 2 (`bounceAdd` -1; the 1st hit 1 at least, like a shot).
- **Sidestep** (the user's numbers, `duck4` 30): each 4 shot has a 30% chance to Duck one hit of the next move (no
  cap a fight). **Barbs** (`barbs` 50): each 1-2 shot has a 50% chance to give Corrode +1, stacking to the cap. Rolls:
  `wRoll` (stream 27 on the run seed, the floor, the room and the fight's roll count): the same code rolls the same.
  The hit line says "Sidestep!" / "Barbs: Corrode N".
- Bot (`tools/dice-sim.js`): a Nock counts while a bow can still start a shot this turn (`nockLive`). New sim fields:
  `f1Len` (turns a won floor-1 fight takes), `fight1Len`, `atk1Pct` (first reward with an attack card), `nockDropPct`
  (runs that swapped Nock out, `meta.swap`), `wShare` (the starting weapon's share of placed damage, floors 1-3).

## ? event pictures (v1.171.0)

Item it_876a2ffb, `offline-apps-design/pip-event-art/PR.md` (mock, pick, shots). User: "for the ? event, can we add
some graphics to enrich player imagination?"

- **`event-art.js`** (`window.PCEvent`, 14 KB, 5 KB gzip): one pencil sketch per event in `D.EVENTS` (Bone Dice Game,
  Mossy Shrine, Netted Goblin, Rope Bridge, Blue Toadstools, Fallen Climber, Still Pool, Toll Gate, Cold Forge,
  Shouting Cave) and the dark stair, drawn with Rough.js like `art.js` (fixed seeds), in a 300 x 110 box on a wash of
  the floor's colours (`PCBack.ST`: grass, desert, volcano, gold cave). `PCEvent.draw(svg, id, floor)`; same id +
  floor: no work. `PCEvent.alt[id]`: the picture's alt text (`role="img"`, `aria-label`).
- The event card (`#ev-artbox` / `#ev-art`, above `#ev-banner`): `renderEvent` and `renderStair` call `evArt(id)`; a
  card step (the shrine's bowl, the pool, the cave) keeps the picture. Width `min(100%, 420px, 82vh)`, so a phone on
  its side keeps the choices on screen.
- One small idle part a picture (`.ev-sway`: the net, the bridge, the rope; `.ev-bob`: the bone dice; `.ev-glow`: the
  toadstools, the torch, the pool, a glint). `prefers-reduced-motion: reduce`: still. Light mode only.
- No game numbers change. Tests: `tests/logic-diceevart.test.js` (every event has a picture and its own alt text,
  16 KB budget, script order, precached, no outside requests), e2e-dice `evart` (390 x 844, 320 x 568, 844 x 390:
  each event and the stair, alt text, at the top, fits, idle moves / reduced motion still, no outside requests).

## Richer map forks: map 4 (v1.173.0)

Item it_b1b01157, `offline-apps-design/pip-map-forks/` (README: rules, ★ picks, mocks; PR.md: sims). The review found
thin forks (36% of rooms led to more than one room). Same 6 rows, same room kinds, the boss fixed.

- **Shape** (`shape4`, stream 30): each pair of rows takes a link set with the most links (`D.LINKS_MAX`: x + y - 1),
  redrawn until at least `D.FORK_MIN` (60%) of the rooms in rows 1-3 lead to 2 rooms (`D.forkShare`; 67% on average,
  was 39%). Places as before (`placeRooms`, stream 18).
- **Types** (`types4`, stream 31; foes, keys and starts on the same stream after): map 3's kinds and row rules, then the
  events, then the elite, drawn up to 40 times, keeping the draw with fewest faults (`D.mapFaults`): a fork whose
  next rooms are all one kind; on floor 1 a way that opens with 3 battles (a row-2 room after a row-1 fight is a chest
  or camp; no elite there); no safe lane (a way up with a camp and no elite). The first elite is the **risk lane**: a
  fight or chest in row 2 or 3 with a chest right after it (the elite's key opens it). Level 3's 2nd elite never takes
  that chest. 1,200 floors: 93% of forks show 2 kinds (was 87.5%), risk lane 97%, safe lane 99%.
- **Saves**: `D.floorMap(seed, floor, level, road, v)`; `D.mapOf` passes 3 for a map-3 save (`s.mapV` 3), which keeps
  its map to the end of the run (`D.restore` no longer starts its floor again). New runs: map 4.
- **Balance** (sims in PR.md): richer forks let a full tree route to chests and camps (the bot's chests a run 1.1 -> 2.4),
  so map 4 also has: no way up with more than `D.CHESTS_A_WAY` (1) chest a floor (a fault), fewer chests in the draw
  (`D.MAP4_P`), and elites with 20% more health (`D.ELITE_HP4`, `D.foeHpOf`; map 3 runs and floor 4 as before).
  Fight keys stay 2 in 5 (`D.KEY4`).
- Bot: `pickRoom` unchanged.
- **Nock** (the user, same release): half the die, round up (a 6: +3; Nock+: +4), was the die.


## Goal check: Grudge Mace x1.75 (v1.196.2)

Key results on v1.196.1 (bot, 200 codes, `--jobs 2`; notes in `offline-apps-design/pip-goal-check/`). L5 is L3 in the sim
(`D.TOP = 3`); "L5 + max threats" = full tree, L3, every threat at top rank (`node tools/dice-sim.js 200 3 <w> full all`).
- Empty L3 per class (first weapon): Sword 0, Short Bow 0, Oak 3, Tower 0, Bear 0, Cardician 0. With all threats: Oak 0.5, rest 0.
- Full L3 + all threats, class means: Warrior 9.0, Archer 6.75, Mage 16.6, **Guardian 3.5** (Tower 1.5, Spiked 0, Mace 12,
  Shove 0.5), Druid 16.9, Magician 18.75.
- Full L3 in 70-90: 15 of 16 (Acid Bow 96 is out; cutting it drops the Archer mean under 5, see `pip-kr-v137`).

Fix: `D.GTUNE.maceX` 0.25 -> 0.75 (the Grudge Mace deals the die + Grudge x1.75, round down; the Armsmaster keeps
`D.ARMS_KEEP.maceX` 0.5). Grudge Mace full L3 83 -> 88.5 (500 codes: 89.2), with all threats 12 -> 25 (500 codes: 20.2),
so the Guardian mean is about 5.5. Tried first: `spikedUse` 3 (Spiked 86 / 1) and 2 (95.5 / 2.5), `maceX` 0.5 (86.5 / 18.5;
500 codes 16.2, mean 4.6). Final 500-code full L3 table: 15 of 16 in 70-90 (Acid Bow 96).

## True L3 key results: Nock the die, Mirror rests 2, Wyvern burn 2 (v1.203.0)

it_51d395e6 (`offline-apps-design/pip-l5/README.md`). There is no level 5 since v1.89.0: L3 plays as the old L5, so the
goal's "L5" is L3 with every threat. Bot, 200 codes, `--jobs 2` (full L3: 500).
- **Nock** (the user, 2026-12-25): the full die, up to +4 (`D.NOCK = { div: 1, add: 0, cap: 4 }`; Nock+ +1 more), was half
  the die, round up. Full L3 Short Bow 86 -> 89, L3 + all threats 0 -> 0.5; Acid 26.5 -> 28.
- **Mirror** rests 2 turns (`D.MIRROR_REST` 1 -> 2): Oak Well empty L3 3 -> 1.5, empty L3 + all threats 0.5 -> 0; full L3
  Mage wells flat (77.5 / 71 / 70 / 71). Mirror once a fight gets Oak to 0 empty, but full-tree wells to 65-73.
- **Wyvern** burn cap 3 lower (`D.WYV_BURN_CUT` 2 -> 3: 2, Hot Scales 3, Breath++ 4): full L3 + all threats 40.5 -> 27.5,
  full L3 94 -> 93.5. A fixed cut, never more with threats.
- Sword, Short Bow, Tower at L3 + all threats stay under 5 (4, 0.5, 1.5): their full L3 is 85-89, and a buff pushes it
  out of 70-90. Sidestep 30%, Barbs 50%, Five of a Kind and the burn cap rule unchanged.

## Sidestep 25% (it_98214902)

The user unlocked Sidestep (was the user's 30%). Short Bow, full L3, forced picks (`offline-apps-design/pip-sidestep/`):

| Sidestep | Sidestep path full L3 (200 / 500) | Barbs path = free pick (200 / 500) | Gap (500) | Sidestep path L3 + all threats |
|---|---|---|---|---|
| 20% | 86 / - | 89 / 85.2 | - | 0.5 |
| **25%** | **87.5 / 87.2** | 89 / 85.2 | **2.0** | **1** |
| 30% | 87.5 / 87.8 | 89 / 85.2 | 2.6 | 1.5 |

The bot's free pick is Barbs, so the free pick and the Archer max-threat mean (7.25) do not move. Barbs 50% unchanged.
