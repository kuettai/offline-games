// Pip Climb rules, part 3: weapon paths, card pools and the words on a card. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var CARDS = priv.CARDS, P = priv.P, T = priv.T, W = priv.W, isBeast = priv.isBeast, isBow = priv.isBow,
      isHands = priv.isHands, isShield = priv.isShield, wOn = priv.wOn;
  function has() { return priv.has.apply(this, arguments); }   // in a later part
  // ---- v1.56.0 weapon paths: the base -> + step of a starting weapon is a pick of two paths (D.pickPath). ----
  // Path A follows the weapon tree's branch A theme, Path B its branch B (dice-meta.js M.WT). The run's g.path ('A' or
  // 'B'; none: the weapon's old path, CARDS[id].oldPath or 'A') picks up / up2 below in place of the card's old up / up2.
  // up / up2: card fields (need, per, add, tot, types, text) and fx: perks read with W(s, key) like the weapon tree's
  // (they add to it). ++ is up + up2. Caps: per never past 3 dice a turn from a path; need stays in 1-6 (cardOf); a
  // path's fx keys never use a key of its weapon tree's exclusive pair (tests/logic-dice.test.js).
  D.PATHS = {
    sword: { A: { name: 'Swing Again', up: { per: 2, fx: { swing2: 2 }, text: 'Deal {v}. A 2nd die a turn: deal it \u22122' }, up2: { fx: { swing2: -1 }, text: 'Deal {v}. A 2nd die a turn: deal it \u22121' } },
             B: { name: 'Six Smash', up: { fx: { six: 1 }, text: 'Deal {v}. A 6 deals 1 more' }, up2: { fx: { six: 1 }, text: 'Deal {v}. A 6 deals 2 more' } } },
    dual: { A: { name: 'Keen Pair', up: { fx: { keen: 1 }, text: 'Hit {v} twice. A 1: the 2nd hit +1' }, up2: { fx: { add: 1 }, text: 'Hit {v}+1, then {v}. A 1: the 2nd hit +1' } },   // v1.132.0: ++ keeps its +1 (every path step changes something)
            B: { name: 'Low Guard', up: { types: ['atk', 'def'], fx: { dlowAt: 2, dlowBlk: 1 }, text: 'Hit {v} twice. A 1 or 2 also blocks 1' }, up2: { fx: { dlowBlk: 1 }, text: 'Hit {v} twice. A 1 or 2 also blocks 2' } } },   // v1.132.0: ++ keeps its +1 block
    // v1.61.0 (issue #14): Long Toss throws harder (was: foe Weak 1, which the throw's dodge made useless).
    long: { A: { name: 'Long Toss', up: { fx: { pthrow: 3 }, text: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 9, dodge all hits, back in 6 turns' }, up2: { fx: { pthrow: 1 }, text: 'Deal {v}, block 5\u2212{v}. A 1: throw it for 10, dodge all hits, back in 6 turns' } },
            B: { name: 'Square Stance', up: { add: 1, text: 'Deal {v}+1, block 5\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' }, up2: { tot: 6, text: 'Deal {v}+1, block 6\u2212{v}. A 1: throw it for 6, dodge all hits, back in 6 turns' } } },
    // v1.69.0: Wide Flame's + is the need (any die, not even only), so its text says so (it read like the base card).
    fire: { A: { name: 'Wide Flame', up: { need: [1, 6], text: 'Any die, burn half of {v}; past 5, hits instead' }, up2: { fx: { fireUp: 1 }, text: 'Any die, burn half of {v}, round up; past 5, hits instead' } },
            B: { name: 'Singe Cut', up: { fx: { hit: 1 }, text: 'Burn half of {v} and hit 1; past 5, hits instead' }, up2: { fx: { hit: 1 }, text: 'Burn half of {v} and hit 2; past 5, hits instead' } } },
    // Archer, Mage, Guardian: each path is a new way to use dice or a new effect.
    short: { A: { name: 'Spill Shot', up: { need: [1, 2, 3, 4, 6], fx: { bounce: 6, bounceAdd: -1 }, text: 'Deal {v}\u22122, at least 1, twice a turn. Takes a 6 too: it spills, hits of 1 and 2' }, up2: { need: [1, 6], fx: { bounceUp: 0 }, text: 'Deal {v}\u22122, at least 1, twice a turn. Takes a 5 too. A 6 spills: hits of 1 and 2' } },   // it_84c2660a: hits of 1 and 3 -> 1 and 2 (bounceAdd -1)
             B: { name: 'Fresh Pull', up: { fx: { back12: 1 }, text: 'Deal {v}\u22122, at least 1, twice a turn. A 1 or 2 shot gives the die back, rolled again (once a turn)' }, up2: { fx: { back12: 1 }, text: 'Deal {v}\u22122, at least 1, twice a turn. A 1 or 2 shot gives the die back, rolled again (twice a turn)' } } },
    longbow: { A: { name: 'Weighted Draw', up: { fx: { moreHalf: 1 }, text: 'Deal {v}\u22121. Up to 2 more dice: each adds half itself (1 at least)' }, up2: { fx: { moreUp: 1 }, text: 'Deal {v}\u22121. Up to 2 more dice: each adds half itself, round up' } },
               B: { name: 'Stall Shot', up: { fx: { snare: 8 }, text: 'Deal {v}\u22121. Up to 2 more dice: +1 each. Once a fight, a shot of 8+ holds the foe\u2019s next move a turn' }, up2: { fx: { snare: -1 }, text: 'Deal {v}\u22121. Up to 2 more dice: +1 each. Once a fight, a shot of 7+ holds the foe\u2019s next move a turn' } } },
    cross: { A: { name: 'Spare Bolt', up: { fx: { reload: 3 }, text: 'Deal {v}\u22121, through Guard. A 6 gives you a 3 back (a new die, once a turn)' }, up2: { fx: { reload: 1 }, text: 'Deal {v}\u22121, through Guard. A 6 gives you a 4 back (a new die, once a turn)' } },
             B: { name: 'Nick Bolt', up: { fx: { bleed: 1, bleedMax: 1 }, text: 'Deal {v}\u22121, through Guard. Bleed 1: the foe takes its Bleed each time it attacks' }, up2: { fx: { bleedMax: 1 }, text: 'Deal {v}\u22121, through Guard. Bleed +1 (2 at most): the foe takes its Bleed each time it attacks' } } },
    acid: { A: { name: 'Etch Drip', up: { need: [1, 6], fx: { drip: 2 }, text: 'Odd: deal half of {v}, round down, Corrode +1. Even: Corrode +2' }, up2: { fx: { corMax: 2 }, text: 'Odd: deal half of {v}, round down, Corrode +1. Even: Corrode +2. Corrode up to 7' } },
            B: { name: 'Dull Sting', up: { fx: { numb: 5 }, text: 'Deal half of {v}, round down, Corrode +1. A 5: the foe\u2019s next attack deals 1 less a hit' }, up2: { fx: { numb: -2 }, text: 'Deal half of {v}, round down, Corrode +1. A 3 or 5: the foe\u2019s next attack deals 1 less a hit' } } },   // v1.132.0: ++ keeps the 3
    oak: { A: { name: 'Slow Root', up: { fx: { root: 1 }, text: 'Add {v}+1 as mana. The 1st die each turn gives its number as mana again next turn' }, up2: { fx: { rootAdd: 1 }, text: 'Add {v}+1 as mana. The 1st die each turn gives its number +1 as mana again next turn' } },
           B: { name: 'Ice Sprout', up: { fx: { seed4: 2 }, text: 'Add {v}+1 as mana. A 4 also gives the foe Chill +1 (twice a turn)' }, up2: { fx: { seed4: 1 }, text: 'Add {v}+1 as mana. A 4 also gives the foe Chill +1 (3 times a turn)' } } },
    firestaff: { A: { name: 'Low Embers', up: { fx: { kindle: 2 }, text: 'Add {v} as mana. Fire Coat burns 1 more. A 1 or 2 also burns the foe 1' }, up2: { fx: { kindle: 1 }, text: 'Add {v} as mana. Fire Coat burns 1 more. A 1, 2 or 3 also burns the foe 1' } },
                 B: { name: 'Scald Skin', up: { fx: { heat: 2 }, text: 'Add {v} as mana. Fire Coat burns 1 more. Aura a hit takes burns the foe: 1 for each 2' }, up2: { fx: { heat: -1 }, text: 'Add {v} as mana. Fire Coat burns 1 more. Aura a hit takes burns the foe: 1 for each 1' } } },
    rune: { A: { name: 'Rime Bite', up: { fx: { frost: 2 }, text: 'Add {v} as mana. Chill up to 4. Each attack Chill stops costs the foe 2' }, up2: { fx: { frost: 1 }, text: 'Add {v} as mana. Chill up to 4. Each attack Chill stops costs the foe 3' } },
            B: { name: 'Rune Hoard', up: { fx: { store: 2 }, text: 'Add {v} as mana. Chill up to 4. At the end of your turn, 1 Aura for each 2 mana you kept' }, up2: { fx: { store: -1 }, text: 'Add {v} as mana. Chill up to 4. At the end of your turn, 1 Aura for each mana you kept' } } },
    storm: { A: { name: 'Echo Jolt', up: { fx: { echo: 1 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Jolt each turn strikes again for half. Blood Price' }, up2: { fx: { echoUp: 1 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Jolt each turn strikes again for half, round up. Blood Price' } },
             B: { name: 'Blood Static', up: { fx: { bpHit: 2 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Blood Price each turn also hits the foe for 2. Blood Price' }, up2: { fx: { bpHit: 1 }, text: 'Add {v} as mana. Jolt and Arc cost 1 less. The 1st Blood Price each turn also hits the foe for 3. Blood Price' } } },
    tower: { A: { name: 'Wall Back', up: { fx: { wallBack: 4 }, text: 'Block {v}\u22124. A 6: Thorns +1. Block left after the foe\u2019s move hits it: 1 for each 4' }, up2: { fx: { wallBack: -1 }, text: 'Block {v}\u22124. A 6: Thorns +1. Block left after the foe\u2019s move hits it: 1 for each 3' } },
             B: { name: 'Root Thorns', up: { fx: { gthorn: 1 }, text: 'Block {v}\u22124. A 6: Thorns +1. A foe move that gives you Grudge also gives Thorns +1' }, up2: { fx: { gthorn: 1 }, text: 'Block {v}\u22124. A 6: Thorns +1. A foe move that gives you Grudge also gives Thorns +2' } } },   // v1.69.0: ++ said +1 (gthorn 1 + 1)
    spiked: { A: { name: 'Thorn Store', up: { fx: { tstore: 1 }, text: 'Thorns {v}\u22121 (the 1st a turn). Thorns past the cap: half of them (round up) become block' }, up2: { fx: { tstoreG: 1 }, text: 'Thorns {v}\u22121 (the 1st a turn). Thorns past the cap: half of them (round up) become block and Grudge' } },
              B: { name: 'Set Shield', up: { fx: { brace: 1, braceBlk: 2 }, text: 'Thorns {v}\u22121 (the 1st a turn). A 1 blocks 2 instead (no Thorns)' }, up2: { fx: { brace: 1, braceBlk: 3 }, text: 'Thorns {v}\u22121 (the 1st a turn). A 1 or 2 blocks 5 instead (no Thorns)' } } },   // v1.132.0: + blocks 2 (was 3); ++ stays 5 (the user's v1.83.1 pick): braceBlk 2 + 3
    mace: { A: { name: 'Spite Mend', up: { fx: { gheal: 5 }, text: 'Deal {v} + your Grudge \u00d71.25. Heal 1 for each 5 Grudge it spends' }, up2: { fx: { gheal: -1 }, text: 'Deal {v} + your Grudge \u00d71.25. Heal 1 for each 4 Grudge it spends' } },
            B: { name: 'Grudge Guard', up: { fx: { gblk: 3 }, text: 'Deal {v} + your Grudge \u00d71.25. Block 1 for each 3 Grudge it spends' }, up2: { fx: { gblk: -1 }, text: 'Deal {v} + your Grudge \u00d71.25. Block 1 for each 2 Grudge it spends' } } },
    bash: { A: { name: 'Spike Shove', up: { fx: { shoveT: 3 }, text: 'Block {v}, then deal your block. Half of it is used up: Thorns 1 for each 3 used' }, up2: { fx: { shoveT: -1 }, text: 'Block {v}, then deal your block. Half of it is used up: Thorns 1 for each 2 used' } },
            B: { name: 'Shove Stack', up: { fx: { stack: 1 }, text: 'Block {v}, then deal your block. Half of it is used up. Each shove: later shoves this fight +1 (5 at most)' }, up2: { fx: { stack: 1 }, text: 'Block {v}, then deal your block. Half of it is used up. Each shove: later shoves this fight +2 (6 at most)' } } },
    // v1.58.0 Druid beasts: each path adds an on-transform effect (read when you transform, D.transform).
    // otDie: block for each die put in the Grove since it opened; otCor / otWeak / otBurn: the foe's Corrode / Weak / burn;
    // otImm: no Weak or Clumsy on you (1: until the Grove opens again, 2: the rest of the fight); otImmAtk: attacks +n then.
    bear: { A: { name: 'Fur Wall', up: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Bear, and block 1 for each die put in' }, up2: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Bear, and block 2 for each die put in' } },
            B: { name: 'Mauler', up: { fx: { otCor: 3 }, text: 'Grove: add {v}. At 12: the Bear, and the foe gets Corrode 3' }, up2: { fx: { otCor: 1 }, text: 'Grove: add {v}. At 12: the Bear, and the foe gets Corrode 4' } } },
    wolf: { A: { name: 'Pack Bite', up: { fx: { otWeak: 3 }, text: 'Grove: add {v}. At 12: the Wolf, and the foe is Dazed 3' }, up2: { fx: { otWeak: 2 }, text: 'Grove: add {v}. At 12: the Wolf, and the foe is Dazed 5' } },
            B: { name: 'Run Down', up: { fx: { otImm: 1 }, text: 'Grove: add {v}. At 12: the Wolf; no Weak or Clumsy on you until the Grove opens' }, up2: { fx: { otImmAtk: 1 }, text: 'Grove: add {v}. At 12: the Wolf; until the Grove opens, no Weak or Clumsy and attacks +1' } } },
    wyvern: { A: { name: 'Breath', up: { fx: { otBurn: 3 }, text: 'Grove: add {v}. At 12: the Wyvern, and the foe burns 3' }, up2: { fx: { otBurn: 2, fireMax: 2 }, text: 'Grove: add {v}. At 12: the Wyvern, and the foe burns 5 (burn up to 5)' } },
              B: { name: 'Dive', up: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Wyvern, and block 1 for each die put in' }, up2: { fx: { otDie: 1 }, text: 'Grove: add {v}. At 12: the Wyvern, and block 2 for each die put in' } } },
    owl: { A: { name: 'Far Sight', up: { fx: { otImm: 2 }, text: 'Grove: add {v}. At 12: the Owl; no Weak or Clumsy on you this fight' }, up2: { fx: { otCoal: 1 }, text: 'Grove: add {v}. At 12: the Owl; no Weak, Clumsy or Frozen on you this fight' } },
           B: { name: 'Night Hunt', up: { fx: { otWeak: 3 }, text: 'Grove: add {v}. At 12: the Owl, and the foe is Dazed 3' }, up2: { fx: { otWeak: 2 }, text: 'Grove: add {v}. At 12: the Owl, and the foe is Dazed 5' } } },
    // v1.70.0 Magician (user): Loaded, your dice never roll a 1 (++: 1 or 2); Wild, once a turn a Magic die of any face (++: twice).
    hands: { A: { name: 'Loaded', up: { fx: { kLo: 1 }, text: 'Two zones of 5 a turn. Your dice never roll a 1' }, up2: { fx: { kLo: 1 }, text: 'Two zones of 5 a turn. Your dice never roll a 1 or 2' } },
             B: { name: 'Wild', up: { fx: { kWild: 1 }, text: 'Two zones of 5 a turn. Once a turn, set one die to any number (a Magic die)' }, up2: { fx: { kWild: 1 }, text: 'Two zones of 5 a turn. Twice a turn, set one die to any number (a Magic die)' } } }
  };
  D.STACK_MAX = [0, 5, 6];   // Shove Stack: the most a shove gets (+, ++)
  D.NUMB = 1;                // Dull Sting: each hit of the next attack deals this much less
  // The old + of these weapons is closest to their Path B (an old save's + / ++ with no g.path plays B).
  D.OLD_PATH = { dual: 'B', long: 'B' };
  Object.keys(D.PATHS).forEach(function (id) {
    CARDS[id].paths = D.PATHS[id];
    delete CARDS[id].up; delete CARDS[id].up2;   // the old flat + / ++ are gone
    ['A', 'B'].forEach(function (k) {
      var p = D.PATHS[id][k], f1 = p.up.fx || {}, f2 = {}, x;
      for (x in f1) f2[x] = f1[x];
      for (x in (p.up2.fx || {})) f2[x] = (f2[x] || 0) + p.up2.fx[x];
      p.fx1 = f1; p.fx2 = f2;
    });
  });
  // The path a starting weapon plays ('A' / 'B'), or null (no + yet, not a path weapon).
  function pathOf(g) { var c = CARDS[g.id]; return c.paths && g.up && !g.dn ? (g.path === 'A' || g.path === 'B' ? g.path : D.OLD_PATH[g.id] || 'A') : null; }
  D.pathOf = pathOf;
  // The path perks of the run's weapon now (null: none).
  function pfx(s) {
    var g = s && s.gear && s.gear[0];
    if (!g || g.id !== s.weapon) return null;
    var k = pathOf(g);
    return k ? (upLv(g) === 2 ? CARDS[g.id].paths[k].fx2 : CARDS[g.id].paths[k].fx1) : null;
  }
  D.pathFx = pfx;
  D.START_GEAR = ['sword', 'shield', 'cleaver', 'torch'];
  // Reward pool, in this order for every code (APPEND ONLY).
  D.POOL = ['daggers', 'hammer', 'spear', 'bow', 'buckler', 'herbs', 'coin', 'stone', 'net', 'bomb', 'fang', 'thorns', 'blow2', 'luck2', 'fieldkit', 'stair', 'forkaxe', 'horn'];   // v1.33.0: + two-dice and split cards
  // v1.71.0 Fire Sword runs (rules 3) draw from the Warrior pool plus its three burn cards (APPEND ONLY). Other
  // Warrior weapons and older codes keep D.POOL. D.FTUNE: Coal Spill's burn, Flare Cut's burn, Hot Guard's burn and block.
  D.FPOOL = D.POOL.concat(['coalspill', 'flarecut', 'hotguard']);
  D.FTUNE = { coal: 2, coalHit: 2, flare: 1, gburn: 1, gblk: 0 };
  D.warPool = function (s) { return s.weapon === 'fire' && (s.rules || 1) >= 3 ? D.FPOOL : D.POOL; };
  // Rare gear: what an elite drops, already upgraded (+).
  D.RARE = ['daggers', 'hammer', 'bomb', 'fang', 'net', 'thorns', 'eight'];
  // Archer runs (v1.23.0) draw from their own pools instead (APPEND ONLY). A keyed chest gives
  // the Archer rare gear (not upgraded); an elite gives it upgraded. Warrior runs are unchanged.
  // Archer reward numbers (tuned with tools/dice-sim.js): extra damage a hit (Quick Shot, Fire Arrow),
  // extra block (Cloak), Mark's bonus, Sling Stone's damage.
  D.TUNE = { quick: 3, fire: 3, cloak: 2, mark: 4, sling: 1, volley: 4, dagger: 2, moon: 0, snag: 2, snagAdd: 1, prey: 3, preyAdd: 2, wear: 2, wearCut: 2, burrAdd: 1, lens: 1 };   // v1.36.0 dagger: Twin Daggers' +; moon: Moon Charm's hit +
  // v1.37.0 Weak cards (issue #7): Snag Shot Weak +snag, deals the die +snagAdd; Prey Shot the die +preyAdd, +prey more on a Weak foe; Wear Down
  // the die + wear a Weak turn, then Weak -wearCut; Burr Arrow the die +burrAdd. Bot tuning (200 codes): with Weak alone (the design) the
  // four were duds for the bot and the Archer fell 7-17 points (L0 empty), so each one hits too.
  D.WEAK_MAX = 6;           // v1.37.0: foe Weak stacks in turns up to this
  // Weak bands (your Weak): Weak N takes N/2 (round up) off each of your hits: 1-2 -1, 3-4 -2, 5-6 -3. It adds up, D.WEAK_MAX at most.
  D.weakCut = function (n) { return n > 0 ? Math.ceil(Math.min(n, D.WEAK_MAX) / 2) : 0; };
  // v1.92.0 foe Weak (the user's rule): each hit of a Weak foe deals D.FOE_WEAK % less, the cut rounded to the nearest
  // (a half rounds up), 1 at least on a hit of 2 or more (a 1 stays 1). Its Weak number is only the moves it lasts (D.WEAK_MAX at most).
  D.FOE_WEAK = 30;
  D.foeWeakCut = function (n) { return n >= 2 ? Math.max(1, Math.round(n * D.FOE_WEAK / 100)) : 0; };
  D.foeWeakSay = ' (hits \u2212' + D.FOE_WEAK + '%)';   // the previews' words for it
  // Your Weak: adds up to D.WEAK_MAX (was: the longer of the two).
  function youWeak(f, n) { f.weak = Math.min(D.WEAK_MAX, (f.weak || 0) + n); }
  D.APOOL = ['quick', 'cloak', 'firearrow', 'mark', 'herbs', 'split', 'sling', 'blow2', 'luck2', 'fieldkit', 'ladder', 'forked', 'snag', 'prey', 'wear', 'burr'];   // v1.37.0: + the Weak cards
  D.ARARE = ['volley', 'smoke', 'quiver', 'magic', 'higharrow'];
  // Mage runs (v1.26.0, APPEND ONLY): their own pools, like the Archer's (a keyed chest: rare, not upgraded).
  // v1.30.0: Barrier gone, Fire Coat and Cold Crack in; Jolt and Sap too (each well starts with other spells).
  D.MPOOL = ['chill', 'lance', 'arc', 'flame', 'focus', 'siphon', 'herbs', 'shatter', 'spark', 'hex', 'luck2', 'fieldkit', 'sigil', 'moon'];   // v1.33.0: no Heave (d4: a 7+ total is rare)
  D.MRARE = ['fireball', 'mirror', 'overload', 'echo'];
  // Guardian runs (v1.28.0, APPEND ONLY): their own pools (a keyed chest: rare, not upgraded). Buckler is shared.
  D.GPOOL = ['hide', 'hold', 'spite', 'herbs', 'buckler', 'blow2', 'luck2', 'fieldkit', 'lowwall', 'spikebash'];
  D.GRARE = ['retaliate', 'bramble', 'unbreak'];
  // v1.58.0 Druid runs (APPEND ONLY): their own pools (a keyed chest: rare, not upgraded). Buckler is shared.
  D.DPOOL = ['roottap', 'stagram', 'fernwrap', 'denrest', 'seedpod', 'nettle', 'greenmend', 'thistle', 'shiftstep', 'herbs', 'buckler', 'blow2', 'luck2', 'fieldkit'];
  D.DRARE = ['suddengrove', 'hoofstorm', 'shapestrike', 'burlguard'];
  // Which class a card belongs to (v1.23.0, for the icon tint): '' = shared (Herbs).
  // v1.33.0: shared cards (every class's pool), shown untinted like Herbs.
  D.SHARED = ['herbs', 'blow2', 'luck2', 'fieldkit', 'shake', 'slip'];
  D.cardCls = function (id) {
    if (D.SHARED.indexOf(id) >= 0 || !CARDS[id]) return '';
    if (id === 'eight' || id === 'stair' || id === 'forkaxe' || id === 'horn') return 'warrior';
    if (isHands(id)) return 'magician';
    if (isBeast(id) || D.CLASSES[4].kit.indexOf(id) >= 0 || D.DPOOL.indexOf(id) >= 0 && id !== 'buckler' || D.DRARE.indexOf(id) >= 0) return 'druid';
    if (isShield(id) || id === 'taunt' || id === 'sstrike' || D.GPOOL.indexOf(id) >= 0 && id !== 'buckler' || D.GRARE.indexOf(id) >= 0) return 'guardian';
    if (id === 'sigil' || id === 'moon') return 'mage';
    if (isBow(id) || D.CLASSES[1].kit.indexOf(id) >= 0 || D.APOOL.indexOf(id) >= 0 || D.ARARE.indexOf(id) >= 0) return 'archer';
    if (CARDS[id].spell || CARDS[id].well || id === 'focus') return 'mage';
    return 'warrior';
  };

  // g.up: false, true (+) or 2 (++, v1.25.0: only a starting weapon, after the floor 2 boss).
  // v1.33.0 g.dn: the starting weapon's '-' (Sword-): CARDS[id].dn changes, level 0. A boss beaten lifts it to base.
  function upLv(g) { return g.dn || CARDS[g.id].quest ? 0 : g.up === 2 && (CARDS[g.id].up2 || CARDS[g.id].paths) ? 2 : g.up ? 1 : 0; }
  D.upLv = upLv;
  // s (optional): the run, for the hero tree's card text.
  function cardOf(g, s) {
    var c = CARDS[g.id], lv = upLv(g), u = {}, k, dn = !!(g.dn && c.dn);
    if (dn) for (k in c.dn) u[k] = c.dn[k];
    // v1.56.0: a path weapon's + and ++ come from its path (D.PATHS), not c.up / c.up2.
    var pk = lv ? pathOf(g) : null, pth = pk ? c.paths[pk] : null, per0 = u.per || c.per || 1;
    if (lv) for (k in (pth ? pth.up : c.up)) if (k !== 'fx') u[k] = (pth ? pth.up : c.up)[k];
    if (lv === 2) for (k in (pth ? pth.up2 : c.up2)) if (k !== 'fx') u[k] = k === 'add' && pth ? (u.add || 0) + pth.up2.add : (pth ? pth.up2 : c.up2)[k];
    var need = u.need || c.need, per = u.per || c.per || (c.spell ? 99 : 1);
    if (pth && per > per0) per = Math.max(per0, Math.min(3, per));   // a path never makes more than 3 dice a turn (with the tree: below)
    // v1.32.0 trees: the weapon tree widens the run's weapon (lo, hi) and adds uses a turn (per); Quick Draw caps a
    // Long Bow shot at 2 dice; Coat of Flames; Big Shield (class tree).
    if (wOn(s) && g.id === s.weapon) {
      if (Array.isArray(need) && need.length === 2) need = [Math.max(1, need[0] - W(s, 'lo')), Math.min(6, need[1] + W(s, 'hi'))];
      per += W(s, 'per') - (W(s, 'perOff') && s.fight && s.fight.turn % 2 === 0 ? W(s, 'perOff') : 0);   // v1.132.0 perOff: that many uses fewer on even turns (Twin Vials: every other turn)
      if (pth && per > per0 + W(s, 'per')) per = Math.max(per0 + W(s, 'per'), Math.min(3, per));   // v1.56.0 cap: 3 dice a turn
    }
    if (s && g.id === 'flame') per += W(s, 'coatPer');
    // v1.58.0 Druid: Wide Grove (the Grove takes 1 more die a turn), the Owl (every card 1 more die a turn), Long Claw.
    if (s && isBeast(g.id)) per = D.GROVE_DICE + T(s, 'gdice');
    else if (s && s.fight && s.fight.owl && s.phase === 'fight' && !c.spell) per += D.boostOf(s).per || 0;
    if (s && g.id === 'claw' && T(s, 'claw3')) need = [Math.max(1, need[0] - 1), need[1]];
    if (s && g.id === 'shield' && T(s, 'shieldHi')) need = [need[0], Math.min(6, need[1] + T(s, 'shieldHi'))];
    if (s && c.well && P(s, 'wellPer')) per = Math.min(per, P(s, 'wellPer'));   // v1.33.0 Lean Spells: the well takes 2 dice a turn
    // v1.62.0 notches (D.NOTCHES, g.n): Wide / Fever Edge take one more number (low end -1, or high end +1 when the low end
    // is 1; never past 1-6); Twice / Odd Twin one more die a turn (a starting weapon: 3 dice a turn at most).
    var nt = g.n && D.NOTCHES[g.n] ? D.NOTCHES[g.n] : null;
    if (nt && nt.wide && Array.isArray(need) && need.length === 2) need = need[0] > 1 ? [need[0] - 1, need[1]] : [need[0], Math.min(6, need[1] + 1)];
    if (nt && nt.per && per < 99) per = D.weapon(g.id) ? Math.max(per, Math.min(per + nt.per, D.NOTCH_PER)) : per + nt.per;
    var lines = u.lines || c.lines, text = u.text || c.text || (lines ? lines.join('. ') : '');
    if (lines && g.id === 'trap' && T(s, 'trap')) lines = lines.map(function (l) { return treeText('trap', lv, s, l); });   // v1.137.1 Long Trap: the fight card's line said Dazed 2
    if (g.id === 'long' && wOn(s) && g.id === s.weapon) text = longText(s, text, u.add || 0);
    if (wOn(s) && g.id === s.weapon) text = capText(s, text, pth ? (lv === 2 ? pth.fx2 : pth.fx1) : null);   // v1.161.0 (#94): the real caps (tree + this card's path add up)
    if (pth) text = pth.name + ': ' + text.charAt(0).toLowerCase() + text.slice(1);   // v1.56.0: the path's name leads the text
    return { id: g.id, up: !!g.up && !dn && !c.quest, dn: dn, low: !!u.low, lv: lv, path: pk, pathName: pth ? pth.name : '', name: c.name + (dn ? '-' : lv === 2 ? '++' : lv ? '+' : ''), duo: u.duo || c.duo || null, lines: lines || null, icon: c.icon, kind: c.kind, types: (u.types || c.types || [c.kind]).slice(),
      need: need, per: per, once: !!c.once, add: u.add || 0, tot: u.tot || c.tot || 0, two: !!c.two, many: !!c.many, cool: c.cool ? D.COOL[g.id] - coolCut(s, g.id) : 0,
      rest: c.cool ? (c.rest || D.COOL[g.id] - 1) - coolCut(s, g.id) : 0,   // shown 'rests N': the turns it cannot be used (cool 3 = rests 2)
      // v1.26.0 Mage: a spell (cost, all: all mana), the well. v1.30.0: bolt (lightning), full (Fireball), half (Recast).
      grove: !!c.grove, groveOpen: !!c.groveOpen, spell: !!c.spell, cost: u.cost != null ? u.cost : c.cost || 0, all: !!c.all, well: !!c.well, bolt: !!c.bolt, full: !!c.full, half: !!c.half, sp: spellNums(g.id, lv),
      notch: nt ? g.n : null,   // v1.62.0
      text: treeText(g.id, lv, s, spellText(g.id, lv, text)) };
  }
  // v1.88.1: the run's Long Sword text with its tree in it (the card said 'block 5-X' with a full tree that blocks 9-X):
  // deal +add (High Guard, Low Cut, Two Stances; Square Stance's own +1), block + tot + blk (Wide Stance, High Guard),
  // throw + throw (Heavy Tip, Long Throw, Daze) + the tree's add. The same sums as the Long Sword in D.place.
  function longText(s, t, add) {
    var a = add + W(s, 'add'), b = W(s, 'tot') + W(s, 'blk'), th = W(s, 'throw') + W(s, 'add');   // the tree's add is on the throw too (edge)
    return t.replace(/eal \{v\}(\+\d+)?/, 'eal {v}' + (a ? '+' + a : ''))
      .replace(/block (\d+)\u2212\{v\}/, function (m, n) { return 'block ' + (+n + b) + '\u2212{v}'; })
      .replace(/throw it for (\d+)/, function (m, n) { return 'throw it for ' + (+n + th); });
  }
  // v1.161.0 issue #94: the weapon card said its path's cap ('Corrode up to 7') while the tree's boxes add to it (Strong
  // Acid I + II and Etch Drip++: 9). The run's weapon shows the cap it really has: Corrode, burn (Fire Sword 'past N',
  // the Wyvern's 'burn up to N') and Chill. The same sums as startFight (corCap, fireCap) and D.chillMax.
  // pf: the path perks of the card shown (a ++ preview at + shows the ++ cap), not the run's weapon now.
  function capText(s, t, pf) {
    var wt = s.wt || {}, pv = function (k) { return (wt[k] || 0) + ((pf && pf[k]) || 0); };
    var cor = D.CORRODE_MAX + pv('corMax'), fire = D.FIRE_MAX + pv('fireMax'), chill = D.chillMax(s) - W(s, 'chillMax') + pv('chillMax');
    if (s.weapon === 'wyvern') fire = Math.max(1, fire - D.WYV_BURN_CUT);
    return t.replace(/Corrode up to \d+/, 'Corrode up to ' + cor).replace(/burn up to \d+/, 'burn up to ' + fire)
      .replace(/past \d+, hits/, 'past ' + fire + ', hits').replace(/Chill up to \d+/, 'Chill up to ' + chill);
  }
  // v1.32.0 class trees: Quick Duck, Quick Trap, Quick Taunt rest 1 turn less.
  function coolCut(s, id) { return id === 'dodge' ? T(s, 'duckCool') : id === 'trap' ? T(s, 'trapCool') : id === 'taunt' ? T(s, 'tauntCool') : 0; }
  // v1.29.0: card text with the run's hero tree perks in it (Hot Torch, Long Trap, Low Duck).
  function treeText(id, lv, s, t) {
    if (!s || (!s.tree && !(id === 'torch' && has(s, 'lantern')))) return t;
    if (id === 'torch' && (T(s, 'torch') || has(s, 'lantern'))) return 'Burn ' + (D.TORCH_BURN + T(s, 'torch') + (has(s, 'lantern') ? 1 : 0));   // v1.161.0 Lantern +1
    if (id === 'trap' && T(s, 'trap')) return t.replace('Dazed 2', 'Dazed ' + (2 + T(s, 'trap')));
    if (id === 'dodge' && T(s, 'duck')) return 'Dodge one hit of the next move, block ' + ((lv ? 1 : 0) + T(s, 'duck'));
    return t;
  }
  function spellNums(id, lv) { var n = D.SPELL[id]; return n ? n[lv ? 1 : 0] : null; }
  function spellText(id, lv, t) {
    var n = spellNums(id, lv);
    if (n == null) return t;
    return t.replace(/\{a\}/g, String(Array.isArray(n) ? n[0] : n)).replace(/\{b\}/g, String(Array.isArray(n) ? n[1] : ''));
  }
  D.card = cardOf;
  // Herbs (v1.31.0): what die v heals as the n-th die on it this turn (1: half, round up, + its add; 2: 1).
  D.herbsHeal = function (cd, v, n) { return n === 1 ? Math.ceil(v / 2) + cd.add : 1; };
  // Card types (v1.24.0): the strip and tags on every gear card. A card can be two.
  D.TYPES = { atk: { name: 'Attack' }, def: { name: 'Defense' }, util: { name: 'Utility' } };
  D.cardTypes = function (g) { return cardOf(typeof g === 'string' ? { id: g } : g).types; };
  D.typesText = function (g) { return D.cardTypes(g).map(function (t) { return D.TYPES[t].name; }).join(' and '); };
  D.needText = function (need) {
    if (!need) return '';   // a spell (v1.26.0) takes no die
    if (Array.isArray(need) && need.length > 2) return need[0] === 1 && need[1] === 3 ? '1,3+' : need.join() === '1,2,3,4,6' ? '1\u20134,6' : need.join(',');   // v1.56.0 Spill Shot
    if (need === 'odd') return 'odd';
    if (need === 'even') return 'even';
    if (need === 'even4') return '4,6';   // v1.33.0 Fire Sword-
    if (need[0] === 1 && need[1] === 6) return 'any';
    if (need[0] === need[1]) return String(need[0]);
    if (need[1] === 6) return need[0] + '+';
    return need[0] + '\u2013' + need[1];
  };
  D.fits = function (need, v) {
    if (!need) return false;
    if (need === 'odd') return v % 2 === 1;
    if (need === 'even') return v % 2 === 0;
    if (need === 'even4') return v === 4 || v === 6;
    if (Array.isArray(need) && need.length > 2) return need.indexOf(v) >= 0;
    return v >= need[0] && v <= need[1];
  };
  // What a card says now: {v} becomes the die on it, or stays as the letter.
  D.cardText = function (g, v, s) {
    var c = cardOf(g, s), t = c.text.replace(/\{v\}/g, v == null ? 'X' : String(v));
    return t + (s && s.gear && s.gear.indexOf(g) >= 0 ? D.cardExtra(s, g) : '');
  };
  // v1.39.0: a held card's quest line ('. Quest: Floor 2 elite: lights your weapon', or '. Quest failed') and, on the
  // starting weapon, its weapon mods ('. Lit: each use first breaks 2 of the foe\u2019s guard').
  D.cardExtra = function (s, g) {
    var out = '', q = D.questOfGear(s, g.id);
    if (q) out += '. ' + D.questLine(q);
    if (g === s.gear[0] && D.locked(s, 0)) (s.wmod || []).forEach(function (m) { if (D.WMODS[m]) out += '. ' + D.WMODS[m].name + ': ' + D.WMODS[m].text.charAt(0).toLowerCase() + D.WMODS[m].text.slice(1); });
    if (g.n && D.NOTCHES[g.n]) out += '. ' + D.notchLine(g.n);   // v1.62.0
    return out;
  };
  // v1.33.0 split cards: the two short lines ({v}: X), or null.
  D.cardLines = function (g, s) {
    var c = cardOf(g, s);
    return c.lines ? c.lines.map(function (t) { return t.replace(/\{v\}/g, 'X'); }) : null;
  };
  // v1.33.0: what a weapon's '-' takes away, in words (How to play, the glossary).
  D.MINUS = { bear: 'Boosts +2, not +3 / +4.', wolf: 'Boosts: attacks +2, not twice.', wyvern: 'Boosts: burn 1; a block card blocks 1 more (no half hit).', owl: 'The Owl: 1 free re-roll a turn only.', sword: 'Deals the die \u22121.', dual: 'Takes 1\u20132, not 1\u20134.', long: 'Takes 1\u20134; blocks 4 minus the die.', fire: 'Takes 4 or 6 (no 2).',
    short: 'Takes 1\u20133, not 1\u20134.', longbow: 'Up to 2 dice a shot, not 3.', cross: 'Takes 5+, not 4+.', acid: 'Deals half, round down, \u22121.',
    oak: 'No +1 mana a die.', firestaff: 'Fire Coat burns no more.', rune: 'Chill up to 3, not 4.', storm: 'Only Jolt costs 1 less (not Arc).',
    tower: 'Takes 5\u20136, not 4\u20136.', spiked: 'Thorns the die \u22122, not \u22121.', mace: 'Takes 3\u20136, not 2\u20136.', bash: 'Deals your block \u22121.', hands: 'Zone B hits 1 less.' };
  D.minusText = function (id) { return D.MINUS[id] || ''; };
  // Which line of split card id a die v uses (0: the 1st, 1: the 2nd).
  // sx: 'odd' (odd: line 1) or [lo, hi] (in it: line 1). g: a card or its id.
  D.splitLine = function (g, v) { var x = CARDS[typeof g === 'string' ? g : g.id].sx; return (x === 'odd' ? v % 2 === 1 : v >= x[0] && v <= x[1]) ? 0 : 1; };
  // The run's dice in words: '4 dice', or '4 d6 + 1 d4' once they differ.
  D.diceWords = function (s) {
    var ds = D.diceSides(s), n4 = ds.filter(function (x) { return x === 4; }).length, n6 = ds.length - n4;
    if (!n4 || !n6) return ds.length + (ds.length === 1 ? ' die' : ' dice') + (n4 && D.sides(s) !== 4 ? ' (d4)' : '');
    return n6 + ' d6 + ' + n4 + ' d4';
  };
  // v1.33.0 two-dice cards: the cost box ('9+ total', 'pair', 'in a row', '8 total', '5\u2212 total', 'any 2').
  D.duoText = function (duo) {
    if (!duo) return '';
    if (duo.k === 'pair') return 'pair';
    if (duo.k === 'run') return 'in a row';
    if (duo.k === 'any') return 'any 2';
    if (duo.lo === duo.hi) return duo.lo + ' total';
    if (duo.hi >= 12) return duo.lo + '+ total';
    if (duo.lo <= 2) return duo.hi + '\u2212 total';
    return duo.lo + '\u2013' + duo.hi + ' total';
  };
  // Do dice a and b make two-dice condition duo?
  D.duoWords = function (duo) {
    if (duo.k === 'pair') return 'a pair (two of the same)';
    if (duo.k === 'run') return 'two in a row (like 3 and 4)';
    if (duo.k === 'any') return 'any two dice';
    if (duo.lo === duo.hi) return 'a total of ' + duo.lo;
    if (duo.hi >= 12) return 'a total of ' + duo.lo + ' or more';
    if (duo.lo <= 2) return 'a total of ' + duo.hi + ' or less';
    return 'a total of ' + duo.lo + ' to ' + duo.hi;
  };
  // Take back the die waiting on two-dice card c (v1.33.0). Returns the die index, or -1.
  D.unwait = function (s, c) {
    var f = s.fight, d = f && f.wait ? f.wait[c] : null;
    if (d == null || !f.dice[d]) return -1;
    f.dice[d].on = -1; delete f.wait[c];
    return d;
  };
  D.waiting = function (f, c) { return f && f.wait && f.wait[c] != null ? f.wait[c] : -1; };
  D.duoFits = function (duo, a, b) {
    if (duo.k === 'pair') return a === b;
    if (duo.k === 'run') return Math.abs(a - b) === 1;
    if (duo.k === 'any') return true;   // v1.73.0 Heave
    return a + b >= duo.lo && a + b <= duo.hi;
  };


  priv.cardOf = cardOf; priv.pfx = pfx; priv.upLv = upLv; priv.youWeak = youWeak;
})(typeof window !== 'undefined' ? window : globalThis);
