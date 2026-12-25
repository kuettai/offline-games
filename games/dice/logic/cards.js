// Pip Climb rules, part 2: the gear cards table (CARDS). Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = {
    sword:    { name: 'Sword', icon: 'sword', kind: 'atk', need: [1, 6], text: 'Deal {v} damage', dn: { add: -1, text: 'Deal {v}\u22121 damage' },  up: { add: 1, text: 'Deal {v}+1 damage' }, up2: { add: 2, text: 'Deal {v}+2 damage' } },
    shield:   { name: 'Shield', icon: 'shield', kind: 'def', need: [1, 3], text: 'Block that much', up: { need: [1, 4] } },
    cleaver:  { name: 'Cleaver', icon: 'split', kind: 'util', need: [2, 6], text: 'Cut a die in two', up: { per: 2, text: 'Cut a die in two, twice a turn' } },
    // v1.39.0: the Fire Sword's kit has the Ember Fan in place of the Torch (its quest: Bellows Mastery, D.QUESTS).
    // Any number of dice a turn, any value: each deals D.FAN_HIT through block and guard, only while the foe burns.
    // quest: a quest item (D.QUESTS): no + (never upgraded: camp, rewards; upLv reads it as plain).
    fan:      { name: 'Ember Fan', icon: 'fan', kind: 'atk', quest: true, need: [1, 6], per: 99, text: 'Foe burning: each die deals 1 through block' },
    torch:    { name: 'Torch', icon: 'fire', kind: 'atk', quest: true, need: [5, 6], once: true, text: 'Burn 3' },   // v1.39.0: was 6 (+: 5-6), Burn 2; a quest item, no +
    // v1.36.0 (#4): not 'deal double' (the Dual Swords' twin): deal it +2 and Fury +1 (Warrior rules 2+).
    daggers:  { name: 'Twin Daggers', icon: 'daggers', kind: 'atk', need: [1, 3], per: 2, text: 'Deal {v}+2, Fury +1, twice a turn', up: { need: [1, 4] } },
    hammer:   { name: 'Hammer', icon: 'hammer', kind: 'atk', need: [5, 6], sx: [1, 5], lines: ['A 5: deal {v}+3', 'A 6: deal 6, foe Dazed 2'], up: { need: [4, 6], lines: ['4\u20135: deal {v}+3', 'A 6: deal 6, foe Dazed 2'] } },
    spear:    { name: 'Spear', icon: 'spear', kind: 'atk', types: ['atk', 'def'], need: 'even', sx: [4, 6], lines: ['4 or 6: deal {v}+2', 'A 2: block 2'], up: { add: 2, lines: ['4 or 6: deal {v}+4', 'A 2: block 4'] } },
    bow:      { name: 'Bow', icon: 'bow', kind: 'atk', types: ['atk', 'def'], need: 'odd', sx: [3, 6], lines: ['3 or 5: deal {v}+2', 'A 1: foe Dazed 1'], up: { add: 2, lines: ['3 or 5: deal {v}+4', 'A 1: foe Dazed 2'] } },
    buckler:  { name: 'Buckler', icon: 'buckler', kind: 'def', need: [4, 6], text: 'Block {v}+1', up: { need: [3, 6] } },
    // v1.31.0: the 1st die a turn (any) heals half of it, round up (Herbs+: +1); a 2nd die heals 1. Every code.
    herbs:    { name: 'Herbs', icon: 'leaf', kind: 'def', need: [1, 6], per: 2, text: 'Heal half of {v}, round up. A 2nd die: heal 1', up: { add: 1, text: 'Heal half of {v}, round up, +1. A 2nd die: heal 1' } },
    coin:     { name: 'Lucky Coin', icon: 'coin', kind: 'util', need: [1, 4], text: 'Roll a low die again', up: { need: [1, 5] } },
    stone:    { name: 'Whetstone', icon: 'stone', kind: 'util', need: [1, 5], text: 'Add 2 to the die', up: { add: 1, text: 'Add 3 to the die' } },
    net:      { name: 'Net', icon: 'net', kind: 'def', need: [4, 6], once: true, text: 'Foe skips its next move', up: { need: [3, 6] } },
    bomb:     { name: 'Bomb', icon: 'bomb', kind: 'atk', need: [6, 6], once: true, text: 'Deal 15 damage', up: { need: [5, 6] } },
    fang:     { name: 'Fang', icon: 'fang', kind: 'atk', types: ['atk', 'def'], need: [4, 6], text: 'Deal {v}, heal 1', up: { add: 1, text: 'Deal {v}, heal 2' } },   // v1.35.0: heal 2 / 4 -> 1 / 2
    thorns:   { name: 'Thorn Shield', icon: 'thorns', kind: 'def', types: ['def', 'atk'], need: [1, 2], text: 'Block {v} and deal {v}', up: { need: [1, 3] } },
    // Starting weapons (v1.21.0), never in the reward pool. A need of 3+ numbers is a list.
    // v1.25.0: the starting weapon is locked in slot 1 and goes + after the floor 1 boss, ++ after the
    // floor 2 boss (up2: the ++'s changes, on top of up). Camps never offer it.
    dual:     { name: 'Dual Swords', icon: 'dual', kind: 'atk', need: [1, 4], text: 'Hit {v} twice', dn: { need: [1, 2] },  up: { types: ['atk', 'def'], text: 'Hit {v} twice. A 1\u20133 also blocks 1' }, up2: { need: [1, 5] } },
    // v1.25.0 Long Sword: the die and the block add up to tot (5; +: 6; ++: 7). A 1 is thrown instead (no block).
    // v1.26.0 tuning: the thrown sword is back 3 turns later (D.THROW_BACK; v1.65.0: 4; v1.86.0: 6, empty L3 with XP 11 -> 3.5).
    long:     { name: 'Long Sword', icon: 'long', kind: 'atk', types: ['atk', 'def'], need: [1, 5], tot: 5, text: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns', dn: { need: [1, 4], tot: 4, text: 'Deal {v}, block 4\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' }, 
      up: { tot: 6, text: 'Deal {v}, block 6\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' }, up2: { tot: 7, text: 'Deal {v}, block 7\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' } },
    fire:     { name: 'Fire Sword', icon: 'firesword', kind: 'atk', need: 'even', text: 'Burn half of {v}; past 5, hits instead', dn: { need: 'even4' },  up: { need: [1, 6], text: 'Burn half of {v} +1; past 5, hits instead' }, up2: { text: 'Burn half of {v} +2; past 5, hits instead' } },
    // Archer (v1.23.0): the bows and the two kit cards, never in the reward pool.
    short:    { name: 'Short Bow', icon: 'shortbow', kind: 'atk', need: [1, 4], per: 2, text: 'Deal {v}\u22122, at least 1, twice a turn', dn: { need: [1, 3] },  up: { per: 3, text: 'Deal {v}\u22122, at least 1, three times a turn' }, up2: { add: 1, text: 'Deal {v}\u22121, at least 1, three times a turn' } },   // v1.132.0: D.BOW_PLUS.short -1; it_f091cdc6: at least 1
    // v1.24.0 Long Bow: dice the same turn make one shot (many). See D.LB_MORE. v1.25.0: 3 dice at most (per),
    // and ++ is the same as + (the v1.25.0 first-die +1 was cut: too strong).
    longbow:  { name: 'Long Bow', icon: 'longbow', kind: 'atk', need: [1, 6], per: 3, many: true, text: 'Deal {v}\u22121. Up to 2 more dice: +1 each', dn: { per: 2, text: 'Deal {v}\u22121. 1 more die: +1' },  up: { text: 'Deal {v}\u22121. Up to 2 more dice: +2 each' }, up2: { text: 'Deal {v}\u22121. Up to 2 more dice: +2 each' } },
    cross:    { name: 'Crossbow', icon: 'crossbow', kind: 'atk', need: [4, 6], text: 'Deal {v}\u22121, through Guard', dn: { need: [5, 6] },  up: { need: [3, 6] }, up2: { add: 1, text: 'Deal {v}, through Guard' } },
    acid:     { name: 'Acid Bow', icon: 'acidbow', kind: 'atk', need: 'odd', text: 'Deal half of {v}, round down. Corrode +1', dn: { low: true, text: 'Deal half of {v}, round down, \u22121. Corrode +1' },  up: { need: [1, 6], text: 'Deal half of {v}. Corrode +2 (odd) or +1 (even)' }, up2: { add: 1, text: 'Deal half of {v} +1. Corrode +2 (odd) or +1 (even)' } },
    dodge:    { name: 'Duck', icon: 'dodge', kind: 'def', need: [6, 6], cool: true, text: 'Dodge one hit of the next move', up: { need: [5, 6], text: 'Dodge one hit of the next move, block 1' } },
    // v1.43.0: Trap, Ward and Taunt are quest items (D.QUESTS Knotted Arrow, Kept Ward, Sore Pride): no + any more.
    trap:     { name: 'Trap', icon: 'trap', kind: 'def', quest: true, need: [1, 2], cool: true, sx: [1, 1], lines: ['A 1: foe Dazed 2 (its hits deal 30% less)', 'A 2: foe Dazed 1, Corrode +1 for 2 turns; rests 1 turn more'] },
    step:     { name: 'Step Back', icon: 'step', kind: 'def', need: [1, 3], text: 'Block that much', up: { need: [1, 4] } },
    // it_84c2660a: Nock is the big one-shot hit (was a split card: odd +1 this turn or next, even +2 now or +1 next turn).
    nock:     { name: 'Nock', icon: 'nock', kind: 'util', need: [1, 6], text: 'Your next bow shot this turn deals the die more, up to 4', up: { add: 1, text: 'Your next bow shot this turn deals the die more, up to 4, +1' } },   // v1.198.0 (the user, 2026-12-25: the full die, capped at +4; v1.173.0 was half, round up)
    // Archer rewards (v1.23.0): only in Archer runs (D.APOOL, D.ARARE). Not bow shots (Nock, Oiled Edge: bows only).
    quick:    { name: 'Quick Shot', icon: 'quick', kind: 'atk', need: [1, 2], text: 'Hit {v}+3 twice', up: { need: [1, 3] } },
    cloak:    { name: 'Cloak', icon: 'cloak', kind: 'def', need: [4, 5], text: 'Block {v}+2, foe Dazed 1', up: { need: [3, 5] } },   // v1.36.0 (#4): +3 -> +2, foe Weak 1
    firearrow: { name: 'Fire Arrow', icon: 'firearrow', kind: 'atk', need: 'even', text: 'Deal half of {v} +3, burn 2', up: { add: 1, text: 'Deal half of {v} +3, burn 3' } },
    mark:     { name: 'Mark', icon: 'mark', kind: 'util', need: [4, 6], text: 'Your next hit deals double', up: { need: [3, 6] } },   // v1.36.0 (#4): was Nock's twin (next hit +4 / +2 +2)
    split:    { name: 'Split Arrow', icon: 'splitarrow', kind: 'util', need: [1, 6], cool: true, rest: 1, text: 'Get {v} back, and a copy', up: { add: 1, text: 'Get {v} back, and a copy +1' } },
    sling:    { name: 'Sling Stone', icon: 'sling', kind: 'atk', types: ['atk', 'util'], need: [1, 6], text: 'Deal 1. +1 die next turn', up: { add: 1, text: 'Deal 2. +1 die next turn' } },
    volley:   { name: 'Volley', icon: 'volley', kind: 'atk', need: [1, 6], per: 2, two: true, text: '2 dice, same number: the 2nd hits +4', up: { add: 1, text: '2 dice, same number: the 2nd hits +5' } },
    smoke:    { name: 'Smoke Bomb', icon: 'smoke', kind: 'def', need: [1, 2], cool: true, text: 'Dodge every hit of the next move', up: { need: [1, 3] } },   // v1.36.0 (#4): 5-6 -> 1-2 (Duck takes the 6)
    quiver:   { name: 'Big Quiver', icon: 'quiver', kind: 'util', need: [1, 6], text: 'Keep {v} for next turn (a 2nd Aim)', up: { add: 1, text: 'Keep {v} for next turn, +1' } },
    magic:    { name: 'Magic Quiver', icon: 'magic', kind: 'atk', need: [1, 6], text: 'The die picks the arrow', up: { add: 1, text: 'The die picks the arrow, +1 damage' } },
    // ---- Mage (v1.26.0; v1.30.0 rework) ----
    // The well (v1.30.0: staff and Mana Well in one): the Mage's locked first card. Takes any number of dice a
    // turn (per 99), each adds its number as mana. + after the floor 1 boss, ++ after floor 2. Never at a camp.
    oak:      { name: 'Oak Well', icon: 'oakstaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v}+1 as mana', dn: { text: 'Add {v} as mana' }, 
      up: { text: 'Add {v}+1 as mana; a 4: +2' }, up2: { text: 'Add {v}+1 as mana; a 4: +3' } },
    firestaff: { name: 'Fire Well', icon: 'firestaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v} as mana. Fire Coat burns 1 more', dn: { text: 'Add {v} as mana' }, 
      up: { text: 'Add {v} as mana. Fire Coat burns 1 more. Fireball at 13 mana' }, up2: { text: 'Add {v} as mana. Fire Coat burns 1 more. Fireball at 11 mana' } },
    rune:     { name: 'Rune Well', icon: 'runestaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v} as mana. Chill up to 4', dn: { text: 'Add {v} as mana' }, 
      up: { text: 'Add {v} as mana. Chill up to 4. Sap 1 turn longer' }, up2: { text: 'Add {v} as mana. Chill up to 4. Sap 1 turn longer. Cold Crack leaves 1 Chill' } },
    storm:    { name: 'Storm Well', icon: 'stormstaff', kind: 'util', need: [1, 6], per: 99, well: true, text: 'Add {v} as mana. Jolt and Arc cost 1 less. Blood Price', dn: { text: 'Add {v} as mana. Jolt costs 1 less. Blood Price' }, 
      up: { text: 'Add {v} as mana. Jolt and Arc cost 1 less. No Blood Price on a turn a 4 went in' }, up2: { text: 'Add {v} as mana. Jolt and Arc cost 1 less. No Blood Price on a turn a 3+ went in' } },
    focus:    { name: 'Focus', icon: 'focus', kind: 'util', types: ['util', 'def'], need: [1, 6], sx: [1, 2], lines: ['1\u20132: add {v}+2 as mana', '3\u20134: add {v}+1 as mana, Aura 1'], up: { lines: ['1\u20132: add {v}+3 as mana', '3\u20134: add {v}+2 as mana, Aura 1'] } },
    // Spells (spell: true): tap to cast, no die. per: casts a turn (none: as often as mana pays). Recast counts too.
    // cost (up.cost: the +'s); {a} {b}: numbers from D.SPELL [base, +]. bolt: a lightning spell (Shock, Storm Well).
    // all: spends all your mana (Overload, Fireball; one of the two a turn).
    spark:    { name: 'Jolt', icon: 'spark', kind: 'atk', spell: true, bolt: true, cost: 3, per: 2, text: 'Shock +1, deal {a}' },
    arc:      { name: 'Arc', icon: 'arc', kind: 'atk', spell: true, bolt: true, cost: 4, per: 4, text: 'Shock +1, then hit twice for your Shock', up: { text: 'Shock +1, then hit twice for your Shock +1' } },
    hex:      { name: 'Sap', icon: 'sap', kind: 'def', spell: true, cost: 3, text: 'Foe Dazed +{a}: its hits deal 30% less' },
    ward:     { name: 'Ward', icon: 'ward', kind: 'def', quest: true, spell: true, cost: 4, text: '+{a} Aura' },
    fireball: { name: 'Fireball', icon: 'fireball', kind: 'atk', spell: true, cost: 0, all: true, full: true, per: 1, text: 'At full mana: spend it all. Deal {a}, burn 5' },
    flame:    { name: 'Fire Coat', icon: 'flameshield', kind: 'def', types: ['def', 'atk'], spell: true, cost: 3, per: 2, text: '+{a} Aura. The foe burns now. If it attacks: burn +1' },
    chill:    { name: 'Cold Hand', icon: 'chill', kind: 'def', spell: true, cost: 3, text: 'Chill +1', up: { cost: 2 } },
    lance:    { name: 'Frost Lance', icon: 'lance', kind: 'atk', spell: true, cost: 6, text: 'Deal {a}, Chill +1' },   // v1.30.0 tuning: 6 (design 5)
    shatter:  { name: 'Cold Crack', icon: 'shatter', kind: 'atk', spell: true, cost: 6, per: 1, text: 'Deal {a} per Chill, then clear Chill' },
    siphon:   { name: 'Siphon', icon: 'siphon', kind: 'atk', types: ['atk', 'def'], spell: true, cost: 4, text: 'Deal {a}, heal {b}' },
    mirror:   { name: 'Mirror', icon: 'mirror', kind: 'def', spell: true, cost: 5, text: 'The foe\u2019s next hit is sent back at it. Then it rests 2 turns', up: { cost: 4 } },   // v1.198.0 rests 2 (D.MIRROR_REST, was 1)
    overload: { name: 'Overload', icon: 'overload', kind: 'atk', spell: true, cost: 0, all: true, per: 1, text: 'Spend all mana: deal 1.5\u00d7 it', up: { text: 'Spend all mana: deal 1.5\u00d7 it +{a}' } },
    echo:     { name: 'Recast', icon: 'echo', kind: 'util', spell: true, cost: 0, half: true, per: 1, text: 'Cast your last spell again for half its mana', up: { text: 'Cast your last spell again for half its mana \u22121' } },
    // ---- Guardian (v1.28.0) ----
    // Weapons: locked first, + after the floor 1 boss, ++ after floor 2 (tuned with tools/dice-sim.js).
    tower:    { name: 'Tower Shield', icon: 'tower', kind: 'def', types: ['def', 'atk'], need: [4, 6], text: 'Block {v}\u22124. A 6: Thorns +1', dn: { need: [5, 6] },  up: { need: [3, 6] }, up2: { add: 1, text: 'Block {v}\u22123. A 6: Thorns +1' } },
    spiked:   { name: 'Spiked Shield', icon: 'spiked', kind: 'def', types: ['def', 'atk'], need: [1, 3], text: 'Thorns {v}\u22121 (the 1st a turn)', dn: { add: -1, text: 'Thorns {v}\u22122 (the 1st a turn)' },  up: { add: 1, text: 'Thorns {v} (the 1st a turn)' }, up2: { need: [1, 4] } },
    mace:     { name: 'Grudge Mace', icon: 'mace', kind: 'atk', need: [2, 6], text: 'Deal {v} + your Grudge \u00d71.75', dn: { need: [3, 6] },  up: { need: [1, 6] }, up2: { add: 2, text: 'Deal {v}+2 + your Grudge \u00d71.75' } },
    bash:     { name: 'Shove Shield', icon: 'bash', kind: 'atk', types: ['atk', 'def'], need: [1, 3], text: 'Block {v}, then deal your block. Half of it is used up', dn: { add: -1, text: 'Block {v}, then deal your block \u22121. Half of it is used up' },  up: { need: [1, 4] }, up2: { add: 2, text: 'Block {v}, then deal your block +2. Half of it is used up' } },
    // Taunt (kit): the foe's next move is an attack. A Guard, Roar, Brew or Hex turns into its first attack (no status).
    // Rests 2 turns (D.COOL): a Taunt every turn made the Guardian win 80-90% (tools/dice-sim.js).
    taunt:    { name: 'Taunt', icon: 'taunt', kind: 'def', types: ['def', 'atk'], quest: true, need: [1, 3], cool: true, sx: [1, 2], lines: ['1\u20132: the foe must attack next, Thorns +1', 'A 3: the foe must attack next, Grudge +1'] },
    // Guardian rewards (D.GPOOL, D.GRARE). Shown names after the name check: Hide Coat (design: Iron Skin, our own
    // artifact's name), Get Even (design: Spite), Hit Back (design: Retaliate).
    hide:     { name: 'Hide Coat', icon: 'hide', kind: 'def', need: 'odd', text: 'Block {v}+1, Grudge +1', up: { add: 1, text: 'Block {v}+2, Grudge +1' } },   // v1.36.0 (#4): was Buckler's twin (4-6: block +1)
    hold:     { name: 'Hold Fast', icon: 'hold', kind: 'def', need: [4, 6], sx: [1, 5], lines: ['4\u20135: block 3; up to 6 block you keep stays', 'A 6: block 5; up to 3 block you keep stays'], up: { need: [3, 6], lines: ['3\u20135: block 3; up to 6 block you keep stays', 'A 6: block 5; up to 3 block you keep stays'] } },
    spite:    { name: 'Get Even', icon: 'spite', kind: 'atk', need: [1, 4], sx: [1, 2], lines: ['1\u20132: deal {v} + half your Grudge (you keep it)', '3\u20134: deal {v}+2, Grudge +2'], up: { add: 1, lines: ['1\u20132: deal {v}+1 + half your Grudge (you keep it)', '3\u20134: deal {v}+3, Grudge +2'] } },
    // v1.37.0 (issue #5): Spite Strike, the Guardian's kit spender in place of the Cleaver (Hit Back stays the rarer, stronger one).
    sstrike:  { name: 'Spite Strike', icon: 'sstrike', kind: 'atk', need: [1, 4], text: 'Spend all Grudge: deal 2 for each', up: { need: [1, 5] } },
    // v1.37.0 (issue #7) Archer Weak cards. Shown names after the name check: Snag Shot (design: Hamstring, a WoW
    // skill), Wear Down (design: Bleed Out, a Flesh and Blood card), Burr Arrow (design: Pin Down, a Divinity and Guild Wars skill).
    snag:     { name: 'Snag Shot', icon: 'snag', kind: 'atk', types: ['atk', 'def'], need: [1, 3], text: 'Deal {v}+1, foe Dazed +2', up: { add: 1, text: 'Deal {v}+1, foe Dazed +3' } },
    prey:     { name: 'Prey Shot', icon: 'prey', kind: 'atk', need: [4, 6], text: 'Deal {v}+2, 3 more if the foe is Dazed', up: { need: [3, 6] } },
    wear:     { name: 'Wear Down', icon: 'wear', kind: 'atk', need: [1, 6], text: 'Deal {v} + 2 for each foe Dazed, then Dazed \u22122', up: { add: 2, text: 'Deal {v}+2 + 2 for each foe Dazed, then Dazed \u22122' } },
    burr:     { name: 'Burr Arrow', icon: 'burr', kind: 'atk', types: ['atk', 'def'], need: [1, 2], text: 'Deal {v}+1, foe Dazed +1, its next attack hits once fewer', up: { need: [1, 3] } },
    retaliate: { name: 'Hit Back', icon: 'retaliate', kind: 'atk', need: [1, 3], text: 'Spend all Grudge: deal 3 for each', up: { need: [1, 6] } },
    bramble:  { name: 'Bramble Wall', icon: 'bramble', kind: 'def', types: ['def', 'atk'], need: [3, 6], sx: [1, 4], lines: ['3\u20134: block {v}, Thorns +3', '5\u20136: block {v}, Thorns stop fading'], up: { add: 1, lines: ['3\u20134: block {v}, Thorns +4', '5\u20136: block {v}+1, Thorns stop fading'] } },   // v1.36.0 (#4): 5-6 was block it, Thorns +1 (Tower's twin)
    unbreak:  { name: 'Unbreakable', icon: 'unbreak', kind: 'def', need: [4, 6], once: true, text: 'Each hit of the next move deals 1 at most', up: { need: [3, 6] } },
    // ---- v1.33.0 two-dice cards (duo): the 1st die waits on the card, the 2nd must make the pair with it; then the card
    // works with both (a: the 1st, b: the 2nd; {t}: their total). duo k: 'sum' (lo..hi total), 'pair' (same number),
    // 'run' (two in a row). One pair a turn. Shared ones (D.SHARED) are in every class's pool.
    blow2:    { name: 'Heave', icon: 'blow2', kind: 'atk', need: [1, 6], duo: { k: 'any' }, text: 'Any 2 dice: deal the total +1', up: { add: 2, text: 'Any 2 dice: deal the total +3' } },   // v1.73.0 (#15): any total (was 7+)
    luck2:    { name: 'Twin Luck', icon: 'luck2', kind: 'def', need: [1, 6], duo: { k: 'pair' }, text: 'A pair: block the total', up: { add: 1, text: 'A pair: block the total +1, heal 1' } },
    eight:    { name: 'Dead Eight', icon: 'eight', kind: 'atk', need: [1, 6], duo: { k: 'sum', lo: 8, hi: 8 }, cool: true, text: 'Total 8 exactly: deal 15', up: { duo: { k: 'sum', lo: 7, hi: 8 }, text: 'Total 7 or 8: deal 15' } },   // v1.73.0 (#15): then rests 1 turn (D.COOL)
    stair:    { name: 'Stair Cut', icon: 'stair', kind: 'atk', need: [1, 6], duo: { k: 'run' }, text: 'Two in a row: hit the higher +1, twice', up: { add: 1, text: 'Two in a row: hit the higher +2, twice' } },
    ladder:   { name: 'Ladder Shot', icon: 'ladder', kind: 'atk', need: [1, 6], duo: { k: 'run' }, text: 'Two in a row: deal the total +2, through Guard', up: { add: 2, text: 'Two in a row: deal the total +4, through Guard' } },
    higharrow: { name: 'High Arrow', icon: 'higharrow', kind: 'atk', need: [1, 6], duo: { k: 'sum', lo: 9, hi: 12 }, text: 'Total 9+: hit 4, three times', up: { duo: { k: 'sum', lo: 8, hi: 12 }, text: 'Total 8+: hit 4, three times' } },   // v1.36.0 (#4): was Heave's twin (deal the total)
    sigil:    { name: 'Twin Sigil', icon: 'sigil', kind: 'util', need: [1, 6], duo: { k: 'pair' }, text: 'A pair: mana the total \u00d72, Aura 2', up: { add: 2, text: 'A pair: mana the total \u00d72, Aura 4' } },
    lowwall:  { name: 'Low Hedge', icon: 'lowwall', kind: 'def', types: ['def', 'atk'], need: [1, 6], duo: { k: 'sum', lo: 2, hi: 5 }, text: 'Total 5 or less: block 5, Thorns +2', up: { duo: { k: 'sum', lo: 2, hi: 6 }, text: 'Total 6 or less: block 5, Thorns +2' } },
    // ---- v1.58.0 Druid. The Grove card (one id a beast: the run's weapon). grove: takes up to 2 dice a turn, any face;
    // their pips add up (f.grove); at D.groveNeed(s) you transform (D.transform). dn: the '-' beast (weaker boost, D.BOOST).
    bear:     { name: 'Bear', icon: 'bear', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Bear', dn: { text: 'Grove: add {v}. At 12: the Bear-' } },
    wolf:     { name: 'Wolf', icon: 'wolfb', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Wolf', dn: { text: 'Grove: add {v}. At 12: the Wolf-' } },
    wyvern:   { name: 'Wyvern', icon: 'wyvern', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Wyvern', dn: { text: 'Grove: add {v}. At 12: the Wyvern-' } },
    owl:      { name: 'Owl', icon: 'owl', kind: 'util', need: [1, 6], per: 2, grove: true, text: 'Grove: add {v}. At 12: the Owl', dn: { text: 'Grove: add {v}. At 12: the Owl-' } },
    // v1.70.0 Magician: the run's weapon card (never placed: the fight is two zones a turn, D.playHand). dn: Hands- (v1.82.0: Zone B hits 1 less).
    hands:    { name: 'Hands', icon: 'hands', kind: 'atk', need: [1, 6], per: 0, text: 'Two zones of 5 a turn', dn: { text: 'Two zones of 5 a turn; Zone B hits 1 less' } },
    // v1.94.0 the Armsmaster: its card (never placed) and the Spell box (no well, no mana).
    arms:  { name: 'Armsmaster', icon: 'long', kind: 'atk', need: [1, 6], per: 0, text: 'Four boxes of four forms' },
    ujolt: { name: 'Jolt', icon: 'spark', kind: 'atk', need: [1, 6], text: 'Deal {v}+1' },
    usap:  { name: 'Sap', icon: 'sap', kind: 'def', types: ['def', 'atk'], need: [1, 6], text: '1\u20132: foe Dazed 1; 3\u20134: foe Dazed 2' },
    uward: { name: 'Ward', icon: 'ward', kind: 'def', need: [1, 6], text: 'Block {v}+2' },
    ucold: { name: 'Cold Hand', icon: 'chill', kind: 'def', need: [1, 6], text: 'Chill +1 (a 4: +2)' },
    // Druid kit. Seed: a quest item (Ripe Grove), so no +.
    claw:     { name: 'Claw', icon: 'claw', kind: 'atk', need: [4, 6], text: 'Deal {v}', up: { need: [3, 6] } },
    twig:     { name: 'Twig Fence', icon: 'twig', kind: 'def', need: [1, 3], text: 'Block {v}', up: { need: [1, 4] } },
    seed:     { name: 'Seed', icon: 'seed', kind: 'util', need: [1, 6], once: true, quest: true, groveOpen: true, text: 'Add 4 to the Grove (not on turn 1)' },
    // Druid pool (D.DPOOL / D.DRARE). rest: more while the Grove rests; groveOpen: only while it is open.
    roottap:  { name: 'Root Tap', icon: 'roottap', kind: 'atk', need: [1, 3], text: 'Deal {v}+1. Grove open: also add {v} to it', up: { need: [1, 4] } },
    stagram:  { name: 'Stag Ram', icon: 'stagram', kind: 'atk', need: [5, 6], text: 'Deal {v}+2. Grove resting: 2 more', up: { add: 1, text: 'Deal {v}+3. Grove resting: 2 more' } },
    fernwrap: { name: 'Fern Wrap', icon: 'fernwrap', kind: 'def', need: 'odd', text: 'Block {v}+1. Grove resting: 2 more', up: { add: 1, text: 'Block {v}+2. Grove resting: 2 more' } },
    denrest:  { name: 'Den Rest', icon: 'denrest', kind: 'def', need: [1, 3], text: 'Block {v}+2. Grove resting: it opens 1 turn sooner', up: { add: 1, text: 'Block {v}+3. Grove resting: it opens 1 turn sooner' } },
    seedpod:  { name: 'Seed Pod', icon: 'seedpod', kind: 'util', need: [1, 6], duo: { k: 'sum', lo: 2, hi: 12 }, groveOpen: true, text: 'Add both dice +1 to the Grove', up: { add: 2, text: 'Add both dice +3 to the Grove' } },
    nettle:   { name: 'Nettle Lash', icon: 'nettle', kind: 'atk', need: 'even', text: 'Deal {v}, burn 1. Grove resting: burn 2', up: { add: 1, text: 'Deal {v}+1, burn 1. Grove resting: burn 2' } },
    greenmend: { name: 'Green Mend', icon: 'greenmend', kind: 'def', need: [1, 4], groveOpen: true, text: 'Take 3 pips from the Grove: heal 3', up: { add: 1, text: 'Take 3 pips from the Grove: heal 4' } },
    thistle:  { name: 'Thistle Dust', icon: 'thistle', kind: 'def', need: [1, 2], text: 'Foe Dazed 2', up: { add: 1, text: 'Foe Dazed 3' } },
    // v1.77.0 belt items (D.BELT): no gear slot, no die; tap once a fight (D.useItem). The rest is the old card's text.
    shiftstep: { name: 'Shift Step', icon: 'shiftstep', kind: 'util', need: [1, 6], once: true, item: true, text: 'Grove resting: end the rest now. Grove open: add 4 to it', up: { add: 2, text: 'Grove resting: end the rest now. Grove open: add 6 to it' } },
    suddengrove: { name: 'Sudden Grove', icon: 'suddengrove', kind: 'util', need: [1, 6], once: true, item: true, groveOpen: true, text: 'The Grove fills now: transform', up: { add: 4, text: 'The Grove fills now: transform, block 4' } },
    hoofstorm: { name: 'Hoof Storm', icon: 'hoofstorm', kind: 'atk', need: [1, 6], duo: { k: 'run' }, text: 'Two in a row: deal the total +2', up: { add: 2, text: 'Two in a row: deal the total +4' } },
    shapestrike: { name: 'Shape Strike', icon: 'shapestrike', kind: 'atk', need: [1, 6], text: 'Grove open: add {v} to it. Resting: deal {v}+2', up: { add: 1, text: 'Grove open: add {v}+1 to it. Resting: deal {v}+3' } },
    burlguard: { name: 'Burl Guard', icon: 'burlguard', kind: 'def', need: [5, 6], text: 'Block {v}+1. Grove resting: up to 4 block you keep stays', up: { add: 1, text: 'Block {v}+2. Grove resting: up to 4 block you keep stays' } },
    // ---- v1.33.0 split cards: one die, two effects by its value (lines: the two short lines the card shows) ----
    forkaxe:  { name: 'Fork Axe', icon: 'forkaxe', kind: 'atk', types: ['atk', 'def'], need: [1, 4], sx: 'odd', lines: ['Odd: deal {v}+2', 'Even: block {v}+2'], up: { add: 1, lines: ['Odd: deal {v}+3', 'Even: block {v}+3'] } },
    horn:     { name: 'Rally Horn', icon: 'horn', kind: 'util', types: ['util', 'def'], need: [1, 4], sx: [4, 4], lines: ['A 4: Fury +2', '1\u20133: block 3'], up: { add: 1, lines: ['A 4: Fury +3', '1\u20133: block 4'] } },
    // v1.71.0 Fire Sword burn cards (D.FPOOL: only Fire Sword runs, rules 3, draw them). Design names Hot Coals, Ember
    // Strike, Kindling: taken (Hot Coals: a Fire Well tree box; Ember Strike: a Steam game; Kindling: dropped twice).
    // Burn goes through arrowBurn (the fight's cap, the Torch on top); attack cards, so Fury, Mute and Bellows Mastery apply.
    coalspill: { name: 'Coal Spill', icon: 'coals', kind: 'atk', need: [1, 2], text: 'Burn 2, deal 2', up: { add: 1, text: 'Burn 3, deal 2' } },
    flarecut:  { name: 'Flare Cut', icon: 'flarecut', kind: 'atk', need: [5, 6], text: 'Deal {v}, burn 1', up: { add: 1, text: 'Deal {v}+1, burn 1' } },
    hotguard:  { name: 'Hot Guard', icon: 'hotguard', kind: 'atk', types: ['atk', 'def'], need: 'odd', text: 'Burn 1, block {v}', up: { add: 1, text: 'Burn 1, block {v}+1' } },
    forked:   { name: 'Forked Arrow', icon: 'forked', kind: 'atk', need: [1, 4], sx: 'odd', lines: ['Odd: deal {v}+3, through Guard', 'Even: deal {v}, foe Dazed 1'], up: { add: 1, lines: ['Odd: deal {v}+4, through Guard', 'Even: deal {v}+1, foe Dazed 1'] } },   // v1.36.0 (#4): odd was +2, Corrode +1 (the Acid Bow's twin)
    // v1.36.0 (#4): was Focus's twin (odd: mana +2) and Ward's (even: Aura +2). Now one line: deal the die, Shock +1 (bot check: 'make it a 4' was only mana, ~0; Aura or Chill each turn, +20 or more).
    moon:     { name: 'Moon Charm', icon: 'moon', kind: 'atk', need: [1, 4], text: 'Deal {v}, Shock +1', up: { add: 1, text: 'Deal {v}+1, Shock +1' } },
    spikebash: { name: 'Spike Bash', icon: 'spikebash', kind: 'atk', types: ['atk', 'def'], need: [1, 4], sx: [4, 4], lines: ['A 4: deal 4 + your Thorns', '1\u20133: Thorns {v}+1'], up: { add: 1, lines: ['A 4: deal 5 + your Thorns', '1\u20133: Thorns {v}+2'] } },
    // v1.95.0 (the user's ideas): two shared cards that take any die. Shake Off clears your statuses (Weak, Clumsy, Frozen,
    // Mute: the Clean Slate's four, and a card Frozen this turn thaws) and heals D.FREE.heal. Slip Free blocks D.FREE.blk
    // and frees 1 die a foe took or locked (freeDie); none: the die you put on it comes back, rolled again.
    // Design names Clean Slate (the Pip shop item) and Free Hand (Macromedia FreeHand; near Hands, Cold Hand) renamed.
    shake:    { name: 'Shake Off', icon: 'shake', kind: 'def', types: ['def', 'util'], need: [1, 6], text: 'Clear your statuses, heal ' + D.FREE.heal, up: { add: 1, text: 'Clear your statuses, heal ' + (D.FREE.heal + 1) } },
    slip:     { name: 'Slip Free', icon: 'slip', kind: 'def', types: ['def', 'util'], need: [1, 6], text: 'Block ' + D.FREE.blk + '. Free a held die, or roll this one again', up: { add: 1, text: 'Block ' + (D.FREE.blk + 1) + '. Free a held die, or roll this one again' } },
    fieldkit: { name: 'Field Kit', icon: 'fieldkit', kind: 'def', need: [1, 4], sx: 'odd', lines: ['Odd: heal half of {v}, round up', 'Even: block {v}+1'], up: { add: 1, lines: ['Odd: heal half of {v}, round up, +1', 'Even: block {v}+2'] } }   // v1.35.0: heal {v} -> half
  };
  // Mage spell numbers [base, +] (tools/dice-sim.js tunes them). siphon: [deal, heal] each.
  // v1.30.0 tuning (bot, 500 codes, L0): the design's Frost Lance 5 mana put the Oak Well at 56%: 6 now; Blood Price
  // 1 a cast with no cap left the Storm Well 8% at L3: 3 a turn at most now (D.BLOOD_MAX).
  // v1.30.0 Mage rework: Jolt 2 (Shock), Fireball 10 at full mana (+ burn 5), Fire Coat Aura, Frost Lance 4,
  // Cold Crack 4 a Chill, Siphon heal 2 (+: 3).
  D.SPELL = { spark: [3, 4], hex: [2, 3], ward: [4, 6], fireball: [12, 17], lance: [5, 8], flame: [2, 4], shatter: [4, 5],
    siphon: [[3, 1], [3, 2]],   // v1.35.0: heal 2 / 3 -> 1 / 2
    focus: [2, 3], overload: [0, 3] };
  D.CHILL_MAX = 3;          // Chill on a foe (the Rune Well: 4)
  D.FIREBALL_BURN = 5;      // Fireball's burn (the cap D.FIRE_MAX holds it)
  D.FIRE_AT = [0, 13, 11];  // Fire Well + / ++: Fireball at this much mana (base: full mana)
  // Magic Quiver: the die picks the arrow. dmg: base damage (null = half the die, round up).
  D.MAGIC = [
    { lo: 1, hi: 2, name: 'Steel Arrow', dmg: 5, text: 'Deal 5 through Guard' },
    { lo: 3, hi: 4, name: 'Fire Arrow', dmg: null, plus: 2, burn: 2, text: 'Deal half +2, burn 2' },
    { lo: 5, hi: 6, name: 'Acid Arrow', dmg: 2, corrode: 2, text: 'Deal 2, Corrode +2' }   // v1.33.0: deal 5 -> 2 (too strong)
  ];
  // v1.33.0 two-dice card numbers (tools/dice-sim.js tunes them): Dead Eight's hit, Low Hedge's block, Twin Luck's heal.
  D.DUO = { eight: 15, lowwall: 5, luckHeal: 0, high: 4 };   // v1.36.0 high: High Arrow's 3 hits   // bot check: Low Hedge 7 and Twin Luck heal 2 lifted empty-tree L0 wins ~3 pts
  D.magicRow = function (v) { for (var i = 0; i < D.MAGIC.length; i++) if (v >= D.MAGIC[i].lo && v <= D.MAGIC[i].hi) return i; return -1; };
  D.CARDS = CARDS;

  priv.CARDS = CARDS;
})(typeof window !== 'undefined' ? window : globalThis);
