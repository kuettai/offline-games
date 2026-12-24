// Pip Climb meta, part 2: the weapon trees (one per starting weapon). Pure logic (no DOM).
(function (root) {
  'use strict';
  var M = typeof module !== 'undefined' && module.exports ? require('./trees.js') : root.DiceMeta;
  var priv = M._p;   // names shared between the meta parts (CODE-STRUCTURE.md)
  // ---- weapon trees (v1.32.0): one per starting weapon (16), a subtab of its class tab ----
  // tree: the weapon id. Two branches (A, B), each: tier 1, an exclusive pick of two (tier 2, pick '<weapon>-<br>'),
  // a capstone (tier 3, any of the two). Branches are independent (fill both if you like). fx: perks for runs with
  // that weapon only (dice.js reads them as W(s, key), the run's s.wt). Opens once the weapon was used in a run.
  // Node ids: <weapon>-<a|b><1|2|x|y|3>. v1.85.0: a branch whose number splits has a 2nd tier 1 box (<br>2, row 1; the
  // pick needs it): cut from the tier 1 box or the capstone (its 4th item, '1' or '3': old saves that own that box get
  // it free). Costs rise down a branch: M.WT_COST [tier 1, 2nd tier 1, pick, capstone]; a branch of 4 boxes: M.WT_COST4.
  M.WT_COST = [15, 25, 40, 65];
  M.WT_COST4 = [25, 40, 65];
  // [branch name, [tier 1], [X], [Y], [capstone], [2nd tier 1]?]; each node [name, fx, text].
  M.WT = {
    sword: [
      ['Flurry', ['Quick Hands', { per: 1, less: 8 }, 'The Sword takes a 2nd die a turn. Swings after the 1st deal 8 less.'],
        ['Even Pace', { less: -2 }, 'Later swings deal only 5 less.'], ['Guard Swing', { blk: 1 }, 'Every Sword swing also blocks 1.'],
        ['Spin Cut', { per: 1 }, 'The Sword takes a 3rd die a turn.'], ['Steady Hands', { less: -1 }, 'Later swings deal 1 more (7 less).', '1']],
      ['Heavy', ['Keen Edge I', { six: 1 }, 'A 6 on the Sword deals 1 more.'],
        ['Finisher', { low: 1 }, 'The Sword deals 1 more to a foe at half health or less.'], ['Guard Break', { pierce: 5 }, 'A 5 or 6 on the Sword goes through the foe\u2019s guard.'],
        ['Great Blow', { furyX: 0.5, six: 0 }, 'Fury on the Sword counts half again (round down).'], ['Keen Edge II', { six: 1 }, 'A 6 on the Sword deals 1 more again (2 in all).', '1']]
    ],
    dual: [
      ['Rend', ['Triple Cut I', { tri: 1 }, 'A 1 on the Dual Swords hits three times.'],
        ['Deep Cuts', { cor12: 1, corTo: 1 }, 'A 1 gives the foe Corrode 1 if it has none (every hit it takes +1).'], ['Blood Up', { fury: 1 }, 'Each use: Fury +1 for your next attack.'],
        ['Twin Storm', { low: 1 }, 'The Dual Swords deal 1 more to a foe at half health or less.'], ['Triple Cut II', { tri: 1 }, 'A 2 on the Dual Swords hits three times too.', '1']],
      // v1.39.0 (#10): the Heavy Hilt curse is gone; Light Hilt (no curse) became Blade Fence, Cross Guard blocks 1 (was 2).
      ['Fence', ['Blade Fence', { blk: 1 }, 'Every Dual Swords use also blocks 1 (any die they take: 1\u20134, more with Wide Grip).'],
        ['Cross Guard', { blk: 1 }, 'Each use also blocks 1 more.'], ['Wide Grip', { hi: 1 }, 'The Dual Swords take 1 more: 1\u20135 (++: 1\u20136). A 5 or 6: the 2nd hit deals 1 less.'],
        ['Parry', { parry: 1 }, 'Each foe hit you block (even in part) costs the foe 1.']]
    ],
    long: [
      // v1.32.1: Quick Return was tier 1 (every other turn a full dodge); now a pick, and its throw turn is a leap.
      ['Javelin', ['Heavy Tip I', { throw: 2 }, 'A throw deals 2 more (8, not 6).'],
        ['Quick Return', { back: -1, leap: 1 }, 'A thrown Long Sword is back 5 turns later, not 6. But it is a leap: each hit that turn still deals \u00bc (round up), and block does not help.'],
        ['Long Throw', { throw: 4 }, 'A throw deals 4 more again.'],
        ['Daze', { tweak: 3, throw: 3 }, 'A throw deals 3 more and leaves the foe Dazed 3: its hits deal 30% less.'], ['Heavy Tip II', { throw: 2 }, 'A throw deals 2 more again (10).', '1']],
      ['Stance', ['Wide Stance I', { tot: 1 }, 'Deal + block add up to 1 more.'],
        ['High Guard', { blk: 2, add: 2 }, 'The Long Sword blocks 2 more and deals 2 more.'], ['Low Cut', { add: 4 }, 'The Long Sword deals 4 more.'],
        ['Two Stances', { per: 1, add: 3 }, 'The Long Sword takes 2 dice a turn and deals 3 more.'], ['Wide Stance II', { tot: 1 }, 'Deal + block add up to 1 more again (2 in all).', '1']]
    ],
    fire: [
      ['Inferno', ['Dry Wood', { fireMax: 1 }, 'Burn goes up to 6, not 5.'],
        ['Blaze Up', { fireMax: 1 }, 'Burn goes up to 7.'], ['Deep Burn', { burnX: 0.2 }, 'Burn deals a fifth more when it ticks (round down).'],
        ['Embers', { embers: 1 }, 'A foe that dies burning passes a quarter of its burn to the next foe.']],
      ['Blaze', ['Flame Lick', { hit: 1 }, 'The Fire Sword also hits for 1.'],
        ['Flash Point', { spillX: 0.5 }, 'The hit past the burn cap deals half again as much (round down).'], ['Heat Ward', { blk: 1 }, 'The Fire Sword also blocks 1.'],
        ['Ember Guard', { blk: 1 }, 'The Fire Sword also blocks 1 more.']]
    ],
    short: [
      ['Volley', ['Pin Shot', { pin: 1, pinAt: 5 }, 'The 1st shot each turn, if a 5 or more, leaves the foe Dazed 1.'],
        ['Light Draw', { hi: 1, five: 2 }, 'The Short Bow takes a 5 too; it deals 1.'], ['Extra Arrow', { per: 1, blk1: 1 }, 'One more shot a turn, and the 1st shot each turn blocks 1.'],
        ['Rising Shots', { at: 6, atAdd: 1 }, 'A shot of 6 deals 1 more.']],
      ['Skirmish', ['Hit and Run', { blk1: 1, blk1Lo: 2 }, 'The 1st shot each turn, if a 1 or 2, also blocks 1.'],
        ['Barbs', { barbs: 50 }, 'A 1\u20132 shot: 50% to give the foe Corrode 1 (stacks).'], ['Sidestep', { duck4: 30 }, 'A 4 shot: 30% to Duck one hit of the next move.'],
        ['Calm Shot', { aim: 1 }, 'An aimed die on the Short Bow deals 1 more.']]
    ],
    longbow: [
      ['Big Draw', ['Heavy String', { full: 1 }, 'A 3-die shot deals 1 more.'],
        ['Full Draw', { full: 2 }, 'A 3-die shot deals 2 more again.'], ['Quick Draw', { single: 1 }, 'The 1st die of a shot deals 1 more.'],
        ['Through Shot', { pierce: 1 }, 'The 1st die of a Long Bow shot goes through the foe\u2019s guard.']],
      ['Hunter', ['Ready Nock', { nock: 1 }, 'Nock gives the Long Bow 1 more.'],
        ['Bleeding Arrow', { cor: 1, corTo: 1 }, 'A shot gives the foe Corrode 1 if it has none.'], ['Pinning Arrow', { weak10: 3 }, 'A shot of 8 or more leaves the foe Dazed 3.'],
        ['Quiver of Four', { per: 1 }, 'A shot takes 1 more die.']]
    ],
    cross: [
      ['Bolts', ['Oiled Crank', { nocrank: 1 }, 'No Slow Crank curse.'],
        ['Heavy Bolt', { six: 1 }, 'A 6 on the Crossbow deals 1 more.'], ['Light Bolt', { lo: 1, six: 1 }, 'The Crossbow takes 1 lower (3\u20136, +: 2\u20136), and a 6 deals 1 more.'],
        ['Second Bolt', { per: 1, perOff: 1, less: 10 }, 'Every other turn (turns 1, 3, 5...) the Crossbow takes 2 dice; the 2nd deals 10 less.']],
      ['Hunter', ['Steady Aim', { aim: 1 }, 'An aimed die on the Crossbow deals 1 more.'],
        ['Pinning Bolt', { pin: 1, pinAt: 1 }, 'The 1st bolt each turn leaves the foe Dazed 1.'], ['Barbed Bolt', { cor: 1, corTo: 1 }, 'A bolt gives the foe Corrode 1 if it has none.'],
        ['Last Bolt', { low: 1 }, 'The Crossbow deals 1 more again to a foe at half health or less (2 in all).'], ['Low Bolt', { low: 1 }, 'The Crossbow deals 1 more to a foe at half health or less.', '3']]
    ],
    acid: [
      ['Corrosion', ['Strong Acid I', { corMax: 1 }, 'Corrode goes up to 6, not 5.'],
        ['Eat Through', { pierce: 1, low: 0 }, 'Acid Bow shots go through the foe\u2019s guard.'], ['Acid Pool', { pool: 1 }, 'At the end of your turn the foe takes half its Corrode.'],
        ['Dissolve', { cor: 1, corFirst: 1 }, 'The 1st shot each turn gives Corrode +1 more.'], ['Strong Acid II', { corMax: 1 }, 'Corrode goes up to 7 (Etch Drip++: 9).', '1']],
      ['Venom', ['Sharp Tip', { at: 5, atAdd: 1 }, 'An Acid Bow shot of 5 or 6 deals 1 more.'],
        ['Weakening Acid', { weakC: 1, weakCAt: 5 }, 'A shot on a foe with Corrode 5+ leaves it Dazed 1.'], ['Fumes', { blk1: 1 }, 'The 1st shot each turn also blocks 1.'],
        ['Twin Vials', { per: 1, perOff: 1, less: 3 }, 'Every other turn (turns 1, 3, 5...) the Acid Bow takes 2 dice; the 2nd deals 3 less.']]
    ],
    oak: [
      ['Growth', ['Deep Roots I', { manaMax: 2 }, 'Mana goes up to 2 more.'],
        ['Sap Flow', { low12: 1 }, 'A 1 or 2 in the well gives 1 more mana.'], ['Oak Hide', { bark1: 2 }, 'A 1 in the well also gives 2 Aura.'],
        ['Old Growth', { mstart: 3 }, 'Start each fight with 3 more mana.'], ['Deep Roots II', { manaMax: 1 }, 'Mana goes up to 1 more again (3 in all).', '1']],
      ['Mixed', ['Frost Bark', { lanceCost: 2 }, 'Frost Lance costs 2 less.'],
        ['Deep Frost', { lanceChill: 2 }, 'Frost Lance gives Chill +3, not +1.'], ['Static Lance', { lanceShock: 1 }, 'Frost Lance also gives Shock +1.'],
        ['Storm Oak', { lanceChill: 1 }, 'Frost Lance gives Chill +1 more.']]
    ],
    firestaff: [
      ['Pyre', ['Hot Coals', { fireMax: 1 }, 'Burn goes up to 6, not 5.'],
        ['Big Fireball', { fbAdd: 3 }, 'Fireball deals 3 more.'], ['Quick Fireball', { fbNeed: 1 }, 'Fireball needs 1 less mana.'],
        ['Coal Bed', { fireMax: 1 }, 'Burn goes up to 1 more.']],
      ['Fire Coat', ['Thick Coat I', { coatAura: 2 }, 'Fire Coat gives 2 more Aura.'],
        ['Hot Coat', { coatBurn: 3, coatAura: 1 }, 'Fire Coat burns 3 more when the foe attacks and gives 1 more Aura.'], ['Ember Coat', { coatCost: 2 }, 'Fire Coat costs 2 less.'],
        ['Coat of Flames', { coatPer: 1 }, 'Fire Coat: 3 casts a turn.'], ['Thick Coat II', { coatAura: 1 }, 'Fire Coat gives 1 more Aura again (3 in all).', '1']]
    ],
    rune: [
      ['Frost', ['Deep Cold', { chillMax: 1 }, 'Chill goes up to 5.'],
        ['Cold Bite', { bite: 1 }, 'At the end of your turn the foe takes 1 for each 2 Chill.'], ['Cold Grip', { handChill: 3 }, 'Cold Hand gives Chill +4, not +1.'],
        ['Sharp Frost', { lancePer: 1 }, 'Frost Lance deals 1 more for each Chill.']],
      ['Runes', ['Rune Ward I', { wardAdd: 2 }, 'Ward gives 2 more Aura.'],
        ['Cheap Ward', { wardCost: 2, wardAdd: 1 }, 'Ward costs 2 less and gives 1 more Aura.'], ['Frost Skin', { wardChill: 3, wardAdd: 4 }, 'Ward also gives Chill +3 and 4 more Aura.'],
        ['Cold Aura', { auraChill: 2 }, 'A foe hit that meets your Aura gives it Chill +2 (once a turn).'], ['Rune Ward II', { wardAdd: 2 }, 'Ward gives 2 more Aura again (4 in all).', '1']]
    ],
    storm: [
      ['Lightning', ['Live Wire', { joltAdd: 1 }, 'Jolt deals 1 more.'],
        ['Held Charge', { keepShock: 1 }, 'A third of your Shock (round down) stays for next turn.'], ['Chain Arc', { arcHits: 1 }, 'At Shock 5 or more, Arc hits three times, not twice.'],
        ['Storm Ward', { wardAdd: 1 }, 'Ward gives 1 more Aura.']],
      ['Blood', ['Thick Blood', { bloodMax: 1 }, 'Blood Price: 2 a turn at most, not 3.'],
        ['Blood Rite', { bloodAura: 3 }, 'Each Blood Price you pay gives 3 Aura.'], ['Blood Mana', { bloodMana: 2 }, 'Each Blood Price you pay gives 2 mana.'],
        ['Blood Debt', { bloodHit: 1 }, 'Each Blood Price you pay hits the foe for 1 more (2 in all).'], ['Blood Sting', { bloodHit: 1 }, 'Each Blood Price you pay also hits the foe for 1.', '3']]
    ],
    tower: [
      ['Wall', ['Light Plate', { noplate: 1 }, 'No Heavy Plate curse.'],
        ['Bulwark', { blk: 1 }, 'The Tower Shield blocks 1 more.'], ['Spiked Wall', { thorns: 2, blk: 1 }, 'The Tower Shield gives Thorns +2 more and blocks 1 more.'],
        ['Fortress', { keep: 1 }, 'A turn you use it: block left after the foe\u2019s move stays (6 at most).']],
      ['Counter', ['Shield Edge', { hit: 1 }, 'The Tower Shield also hits for 1.'],
        ['Grudge Wall', { ghalf: 1 }, 'It also hits for a quarter of your Grudge (you keep it).'], ['Low Wall', { lo: 1, blk: 2 }, 'The Tower Shield takes 1 lower (3\u20136, +: 2\u20136) and blocks 2 more.'],
        ['Twin Walls', { per: 1, perOff: 1, less: 5 }, 'Every other turn (turns 1, 3, 5...) the Tower Shield takes 2 dice; the 2nd blocks 5 less.']]
    ],
    spiked: [
      ['Thorns', ['Long Spikes I', { thornsMax: 1 }, 'Thorns go up to 1 more.'],
        ['Deep Spikes', { thorns: 0, blk: 1 }, 'The Spiked Shield blocks 1 more.'], ['Sting Back', { thornsX: 1 }, 'The 1st foe hit each turn meets 1 more Thorn.'],
        ['Iron Briar', { noFadeT: 1 }, 'Thorns do not drop.'], ['Long Spikes II', { thornsMax: 1 }, 'Thorns go up to 1 more again (2 in all).', '1']],
      ['Guard', ['Wide Shield', { hi: 1 }, 'The Spiked Shield takes 1\u20134 (++: 1\u20135).'],
        ['Firm Stand', { blk: 1 }, 'The Spiked Shield blocks 1 more.'], ['Barbed Rim', { hit: 1, thorns: 1 }, 'The Spiked Shield also hits for 1 and gives Thorns +1 more.'],
        ['Double Spike', { per: 1 }, 'The Spiked Shield takes 2 dice a turn.']]
    ],
    mace: [
      ['Wrath', ['Long Grudge I', { grudgeMax: 2 }, 'Grudge goes up to 2 more.'],
        ['Keep Some', { keepHalf: 1 }, 'The Mace keeps half your Grudge (round down).'], ['Heavy Head', { gX: 1 }, 'The Mace deals 1 more for each 2 Grudge it spends.'],
        ['Rage Start', { gstart: 2 }, 'Start each fight with Grudge 2 more.'], ['Long Grudge II', { grudgeMax: 1 }, 'Grudge goes up to 1 more again (3 in all).', '1']],
      ['Bruiser', ['Iron Cap', { six: 1 }, 'A 6 on the Mace deals 1 more.'],
        ['Stun Blow', { weak12: 2 }, 'A Mace hit of 10 or more leaves the foe Dazed 2.'], ['Brace Swing', { blk: 1 }, 'The Mace also blocks 1.'],
        ['Second Swing', { per: 1, less: 4 }, 'The Mace takes 2 dice a turn; the 2nd deals 4 less.']]
    ],
    bash: [
      ['Shove', ['Hard Shove', { shove6: 1 }, 'A shove of 6 or more deals 1 more.'],
        ['Firm Grip', { spend: 0.15 }, 'Only 35% of your block is used up, not half.'], ['Spiked Edge', { thorns: 1 }, 'Each shove gives Thorns +1.'],
        ['Shield Rush', { shove6: 1 }, 'A shove of 6 or more deals 1 more again.']],
      ['Pile Up', ['Wide Shove', { hi: 1 }, 'The Shove Shield takes 1\u20134 (+: 1\u20135).'],
        ['Stack Up', { blk: 1 }, 'The Shove Shield blocks 1 more.'], ['Grudge Shove', { ghalf: 1 }, 'It also hits for a quarter of your Grudge (you keep it).'],
        ['Held Wall', { keep: 1 }, 'A turn you use it: block left after the foe\u2019s move stays (6 at most).']]
    ],
    // v1.58.0 Druid beasts. Keys: bAtk / bBlk (the boost deals / blocks more), restDie (the Grove takes that many dice while it
    // rests: the pips wait), rest1, owlRR, owlDice (the Owl's turn: more dice), firstX2 (the first Grove die each fight
    // counts double), emberG (each Grove die burns the foe), and the on-transform keys of D.PATHS (+ otBlk: block, otHeal: heal).
    bear: [
      ['Hide', ['Thick Pelt I', { bBlk: 1 }, 'Bear boosts block 1 more.'],
        ['Den Grove', { restDie: 1 }, 'The Grove takes 1 die a turn while it rests (its pips wait for it to open).'], ['Slow Heart', { otBlk: 4 }, 'When you transform, block 4.'],
        ['Waking Bear', { rest1: 1 }, 'The Grove rests 1 turn less.'], ['Thick Pelt II', { bBlk: 1 }, 'Bear boosts block 1 more again (2 in all).', '1']],
      ['Maul', ['Heavy Paw I', { bAtk: 1 }, 'Bear boosts deal 1 more.'],
        ['Big Paws', { bAtk: 1 }, 'Bear boosts deal 1 more again.'], ['Crush', { otWeak: 1 }, 'When you transform, the foe is Dazed 1.'],
        ['War Growl', { otWeak: 1 }, 'When you transform, the foe is Dazed 1 (it adds to Crush).'], ['Heavy Paw II', { bAtk: 1 }, 'Bear boosts deal 1 more (2 in all).', '1']]
    ],
    wolf: [
      ['Pack', ['Snap', { bAtk: 1 }, 'Wolf boosts deal 1 more a hit.'],
        ['Pack Call', { otBlk: 3 }, 'When you transform, block 3.'], ['Long Run', { rest1: 1 }, 'The Grove rests 1 turn less.'],
        ['Howl Back', { otDie: 1 }, 'When you transform, block 1 for each die put in the Grove.']],
      ['Hunt', ['Scent', { otCor: 1 }, 'When you transform, the foe gets Corrode 1.'],
        ['Red Trail', { otBurn: 2 }, 'When you transform, the foe burns 2.'], ['Lunge', { firstX2: 1 }, 'The first die you put in the Grove each fight counts double.'],
        ['Feast', { otHeal: 1 }, 'When you transform, heal 1 more (2 in all).'], ['Small Feast', { otHeal: 1 }, 'When you transform, heal 1.', '3']]
    ],
    wyvern: [
      ['Fire', ['Hot Scales', { fireMax: 1 }, 'Burn goes up to 4 (Breath++: 6).'],
        ['Fire Skin', { otImm: 1 }, 'When you transform, no Weak or Clumsy on you until the Grove opens.'], ['Hot Ash', { emberG: 1 }, 'Each die you put in the Grove burns the foe 1.'],
        ['Ember Grove', { otBurn: 1 }, 'When you transform, the foe burns 1 more (2 in all).'], ['Warm Grove', { otBurn: 1 }, 'When you transform, the foe burns 1.', '3']],
      ['Wing', ['Glide', { missFull: 1 }, 'A boosted block card makes the next foe hit miss, not deal half.'],
        ['Tail Lash', { otWeak: 2 }, 'When you transform, the foe is Dazed 2.'], ['Updraft', { bAtk: 1 }, 'Wyvern boosts deal 1 more.'],
        ['Sky Grove', { rest1: 1 }, 'The Grove rests 1 turn less.']]
    ],
    owl: [
      ['Sight', ['Clear Eye', { owlRR: 1 }, 'The Owl gets 1 more free re-roll a turn.'],
        ['Night Watch', { owlDie: 1 }, 'As the Owl, roll 1 more die a turn.'], ['Still Gaze', { otHeal: 3 }, 'When you become the Owl, heal 3.'],
        ['Quick Owl', { owlDice: 1 }, 'The turn you become the Owl, roll 1 more die again (2 in all).'], ['Early Wings', { owlDice: 1 }, 'The turn you become the Owl, roll 1 more die.', '3']],
      ['Talon', ['Silent Wing I', { otDie: 1 }, 'When you become the Owl, block 1 for each die put in the Grove.'],
        ['Swoop', { otCor: 2 }, 'When you become the Owl, the foe gets Corrode 2.'], ['Night Eyes', { otBurn: 3 }, 'When you become the Owl, the foe burns 3.'],
        ['Early Owl', { firstX2: 1 }, 'The first die you put in the Grove each fight counts double.'], ['Silent Wing II', { otDie: 1 }, 'Silent Wing blocks 1 more for each die (2 in all).', '1']]
    ],
    // v1.70.0 the Magician's one subclass (dice.js D.handEval reads these).
    hands: [
      ['Odds', ['Ember Odds', { oddX: 1 }, 'An odd Pair burns 1 more.'],
        ['Ash Card', { highBurn: 1 }, 'High Card also burns 1.'], ['Two Fires', { twoX: 1 }, 'Two Pair deals 1 more.'],
        ['Bonfire', { fireMax: 1 }, 'Burn goes up to 6.']],
      ['Evens', ['Iron Evens', { evenBlk: 1 }, 'Even Pairs and even Flushes block 1 more.'],
        ['Long Weak', { weakX: 1 }, 'An even Pair also makes the foe Dazed 1.'], ['Wall of Three', { threeBlk: 2 }, 'Three of a Kind also blocks 2.'],
        ['Grand Four', { fourHeal: 1 }, 'Four of a Kind also heals 1 more (2 in all).'], ['Small Four', { fourHeal: 1 }, 'Four of a Kind also heals 1.', '3']]
    ],
    // v1.94.0 the Armsmaster (secret Magician subclass; dice.js reads these as W(s, key)). README-v2.1 §6, as its own tree:
    // the Magician tree stays the Cardician's. uHit: every hit +1; uOpen: the fight's first hit; uSec: the 2nd hit a turn;
    // uWeak: the foe starts Weak; uGuard: block on turn 1; uTrap: the first foe hit of 5+ past block misses; uBlk: the first
    // block a turn; uFin: the Finale more; uCards: 1 more Temper pick in battle rewards.
    arms: [
      ['Strikes', ['Sharp Hands I', { uHit: 1 }, 'Every hit you deal is 1 more.'],
        ['Sharp Hands II', { uHit: 1 }, 'Every hit is 1 more again (2 in all).'], ['Grand Finale', { uFin: 2 }, 'The form that ends a box\u2019s cycle hits and blocks 2 more (Finale +5).'],
        ['Encore Hit', { uSec: 2 }, 'Your 2nd hit each turn deals 2 more.'], ['Opening Act', { uOpen: 3 }, 'Your first hit of each fight deals 3 more.', '1']],
      ['Cover', ['Guard Up', { uGuard: 3 }, 'Block 3 on turn 1 of each fight.'],
        ['Trapdoor', { uTrap: 1 }, 'Once a fight, the first foe hit of 5 or more past your block misses.'], ['Smoke Puff', { uBlk: 1 }, 'Your first block each turn is 1 more.'],
        ['Keen Eye', { uCards: 1 }, 'Battle rewards show 1 more Temper pick.'], ['Snare Net', { uWeak: 1 }, 'Each foe starts Dazed 1.', '1']]
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);
