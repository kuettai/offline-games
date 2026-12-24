// Pip Climb rules, part 4: artifacts, foes, foe moves, statuses, traits and bosses. Pure logic (no DOM).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p;   // names shared between the rule parts (CODE-STRUCTURE.md)
  var L = priv.L, X = priv.X, addGrudge = priv.addGrudge, arms = priv.arms, cardOf = priv.cardOf, mix = priv.mix,
      stream = priv.stream;
  function fdOf() { return priv.fdOf.apply(this, arguments); }   // in a later part
  function heal() { return priv.heal.apply(this, arguments); }   // in a later part
  priv.firstHit = firstHit; priv.halfway = halfway; priv.has = has; priv.hit = hit; priv.ouch = ouch;
  priv.sigDone = sigDone; priv.tr = tr; priv.traitHurt = traitHurt; priv.ward = ward;
  // ---- artifacts: passive, no gear slot, up to 5. From elites, bosses and keyed chests. ----
  var ARTS = {
    rabbit:   { name: 'Rabbit Foot', text: 'Your first die each turn is 1 higher.' },
    boots:    { name: 'Thick Boots', text: 'Block 1 at the start of each turn.' },
    spare:    { name: 'Spare Die', text: 'A re-rolled die is never below ' + D.SPARE_MIN + ' (works at level 3 too).' },   // v1.39.0 (#8): was one more re-roll
    // v1.32.0: 'your weapon' (was: sword or bow): the Fire Sword's burn + hits, the Grudge Mace and the Shove Shield count too.
    wolf:     { name: 'Wolf Tooth', text: 'Heal 1 when your weapon deals 6 or more, once a turn.' },
    goldtooth: { name: 'Gold Tooth', text: '40% more gold from battles.' },
    spyglass: { name: 'Spyglass', text: 'See the foe\u2019s move after next.' },
    edge:     { name: 'Oiled Edge', text: 'Your sword or bow deals 1 more (a Fire Sword burns 1 more).' },
    lantern:  { name: 'Lantern', text: 'Torch takes a die one lower (4\u20136) and burns 1 more.' },
    iron:     { name: 'Iron Skin', text: 'Block 3 on the first turn of each fight.' },
    keyring:  { name: 'Key Ring', text: 'Gives 2 keys when you take it.' },
    campkit:  { name: 'Camp Kit', text: 'Sleeping at a camp heals 6 more.' },
    // v1.39.0 quest artifact (D.QUESTS Bellows Mastery; not in any draw).
    mastery:  { name: 'Bellows Mastery', quest: true, text: 'Attacks that add burn deal 1 more on each hit (no hit: they hit for 1).' },
    bone:     { name: 'Bone Charm', text: 'Once a run, a hit that would drop you to 0 leaves you at 1.' },
    // v1.25.0 class artifacts (not in D.ART_IDS, so the seeded draws stay the same): see D.CLASS_ART.
    drum:     { name: 'Battle Drum', cls: 'warrior', text: 'Fury hits twice as hard: each stack is +2 (up to +6).' },
    prism:    { name: 'Prism Quiver', cls: 'archer', text: 'Your aimed die can go 1 up or 1 down when you use it.' },
    // v1.37.0 (issue #7): only Archer runs (rules 3) draw it, in the Lantern's place (D.AART_IDS3). Design name Hunter's Eye
    // (a Borderlands 3 skill).
    lens:     { name: 'Scout\u2019s Lens', archer: true, text: 'Archer: your bow and Archer attack cards deal 1 more on each hit to a Dazed foe.' },
    // v1.26.0 Mage: its class artifact (D.CLASS_ART) and two artifacts only Mage runs draw (D.MART_IDS).
    gem:      { name: 'Mana Pearl', cls: 'mage', text: 'Up to 7 mana you did not use carries on to the next fight.' },
    ink:      { name: 'Spell Ink', mage: true, text: 'Your first spell in each fight costs 1 less.' },
    calm:     { name: 'Still Mind', mage: true, text: 'Your Aura can go up to 18, not 12.' },
    // v1.26.0 rules 3 only (D.ART_IDS3): a shared artifact for every class.
    brace:    { name: 'Brace', text: 'When you end your turn, each die you did not use gives 1 block for the foe\u2019s move (the Mage: 1 Aura for every 2).' },
    // v1.28.0 Guardian: its class artifact (D.CLASS_ART; design name Iron Heart, renamed: Marvel's Ironheart),
    // Bark Plate (only Guardian runs draw it, D.GART_IDS) and the Tower Shield's curse.
    // v1.58.0 Druid: the class artifact and the two draws (the Oiled Edge's and the Lantern's places).
    acorn:    { name: 'Pocket Acorn', cls: 'druid', text: 'Up to 6 Grove pips you did not use carry on to the next fight.' },
    moult:    { name: 'Moult Charm', druid: true, text: 'Grove resting: block 1 at the start of each of your turns.' },
    rainbowl: { name: 'Rain Bowl', druid: true, text: 'When the Grove opens again after its rest, heal 2.' },
    // v1.70.0 Magician: its class artifact and the two artifacts only Magician runs draw (D.KART_IDS3).
    chip:     { name: 'Worn Chip', cls: 'magician', text: '1 more re-roll each turn.' },
    glove:    { name: 'Felt Glove', magician: true, text: 'Your High Card and Pair hands deal 2 more.' },
    scarf:    { name: 'Silk Scarf', magician: true, text: 'Zone A also blocks 2.' },
    // v1.82.0 (the user): Five of a Kind works twice a fight. Rare: it shows in a dud artifact pick once Worn Chip is held (offer()).
    encore:   { name: 'Encore', magician: true, text: 'Five of a Kind works twice a fight, not once.' },
    heart:    { name: 'Old Scar', cls: 'guardian', text: 'Your Grudge can go up to 15, not 10, and half of it (round down) carries on to the next fight.' },
    bark:     { name: 'Bark Plate', guardian: true, text: 'Thorns +1 at the start of each of your turns.' },
    plate:    { name: 'Heavy Plate', curse: true, text: 'Curse: your attack cards deal 1 less on each hit. Comes with the Tower Shield.' },
    // A curse on every Storm Well run.
    blood:    { name: 'Blood Price', curse: true, text: 'Curse: each spell you cast costs 1 health (3 a turn at most). Comes with the Storm Well.' },
    // v1.23.1: a curse on every Crossbow run (any level).
    crank:    { name: 'Slow Crank', curse: true, text: 'Curse: you roll 1 fewer die on the first turn of each fight. Comes with the Crossbow.' },
    // v1.33.0 dice artifacts (D.ART_IDS3, D.MART_IDS3, D.GART_IDS3: every class, rules 3).
    pebble:   { name: 'Pebble Pouch', text: 'Roll one more d4 (1\u20134) each turn.' },
    early:    { name: 'Early Die', text: 'Roll one more d6 on the first turn of each fight.' },
    // v1.41.0 (rules 3, every class): status charms (D.WARDS), Oak Wedge, Trait Breaker, Sly Die, Snail Shell.
    // Design names after the name check: Clear Charm (Pokemon's Clear Amulet is 'Clear Charm' in Japanese), Loud Bell
    // (a Lost Odyssey item), Ward Knot (a Book of Travels item), Pry Bar (a Guild Wars 2 skill), Loaded Die (a Slay the
    // Spire board game relic), Turtle Shell (a Rogue Hex relic).
    steady:   { name: 'Steady Charm', text: 'You cannot get Weak or Clumsy (Hex Touch too).' },
    coal:     { name: 'Warm Coal', text: 'Your cards cannot be Frozen.' },
    bell:     { name: 'Clang Bell', text: 'You cannot be Muted or Hexed (the Witch\u2019s Hex: one die less).' },
    knot:     { name: 'Catch Knot', text: 'The first status put on you each fight does nothing.' },
    wedge:    { name: 'Oak Wedge', text: 'Each foe\u2019s guard is ' + D.WEDGE + ' less.' },
    breaker:  { name: 'Trait Breaker', text: 'Each foe\u2019s first trait does not work.' },
    sly:      { name: 'Sly Die', text: 'Once a fight, tap a die to turn it to its top face (6, or 4 on a d4).' },
    shell:    { name: 'Snail Shell', text: 'Up to ' + D.SHELL + ' block you did not use carries on to your next turn.' },
    // v1.59.0 (rules 3, every class): see D.restFace. Design names Fresh Toss (Fresh Pull, Long Toss are ours) and New Face
    // (adding faces is the main idea of dice-builder games) dropped.
    // Foe dice (level 2+ draws only, so levels 0-1 draw as before): a die dropped on a foe die counts 2 more, once a turn.
    lancet:   { name: 'Lancet', text: 'Once a turn, a die you drop on a foe die counts 2 more.' },
    // v1.95.0 (the user's idea; every rules 3 draw, last): once a fight, a die a foe takes or locks is yours again (freeDie).
    loose:    { name: 'Loose Knot', text: 'Once a fight, the first die a foe takes or locks (Dice Thief, Sticky, Doubles, Hex, Cobweb, Bone Splinter, Swift) is yours again.' },
    restless: { name: 'Restless Die', text: 'A re-rolled die never lands on the number it had (a d4 has 3 left, a d6 5).' }
  };
  D.ARTS = ARTS;
  D.ART_IDS = ['rabbit', 'boots', 'spare', 'wolf', 'goldtooth', 'spyglass', 'edge', 'lantern', 'iron', 'keyring', 'campkit', 'bone'];
  // v1.25.0: each class has one rare artifact, offered only to it (rules 2 codes), in place of an artifact
  // pick that would show as +5 health (one you already have, or the Lantern for the Archer). See offer().
  D.CLASS_ART = { warrior: 'drum', archer: 'prism', mage: 'gem', guardian: 'heart', druid: 'acorn', magician: 'chip' };
  // v1.26.0 Mage artifact draws: the same 12 places, the Lantern and the Oiled Edge (no use to a Mage) swapped
  // for Spell Ink and Still Mind. Wolf Tooth (sword or bow) is the Mage's +5-health pick, so it shows the Mana Pearl.
  D.MART_IDS = D.ART_IDS.map(function (id) { return id === 'lantern' ? 'ink' : id === 'edge' ? 'calm' : id; });
  // v1.26.0 rules 3 draws add Brace at the end (APPEND ONLY), so rules 1 and 2 codes draw as before.
  D.ART_IDS3 = D.ART_IDS.concat(['brace', 'pebble', 'early']);   // v1.33.0 + the dice artifacts
  D.MART_IDS3 = D.MART_IDS.concat(['brace', 'pebble', 'early']);
  // v1.37.0 Archer draws (rules 3): the Lantern (no Torch, a dud) swapped for Scout's Lens, so the draws keep their places.
  D.AART_IDS3 = D.ART_IDS3.map(function (id) { return id === 'lantern' ? 'lens' : id; });
  // v1.28.0 Guardian draws (always rules 3): the Lantern (no Torch) swapped for Bark Plate. Wolf Tooth and the
  // Oiled Edge (sword or bow) are its +5-health picks, so they show Old Scar until it is held.
  D.GART_IDS3 = D.ART_IDS.map(function (id) { return id === 'lantern' ? 'bark' : id; }).concat(['brace', 'pebble', 'early']);
  // v1.41.0: 8 more for every rules 3 draw (Mute and the Witch's Hex happen in all of them). The Mage gets no Snail
  // Shell (its Aura stays between turns already, and it has no block).
  D.ARTS41 = ['steady', 'coal', 'bell', 'knot', 'wedge', 'breaker', 'sly', 'shell'];
  // v1.58.0 Druid draws (always rules 3): the Oiled Edge -> Moult Charm, the Lantern -> Rain Bowl. Wolf Tooth (the Grove
  // deals nothing) is its +5-health pick, so it shows Pocket Acorn until it is held.
  D.DART_IDS3 = D.ART_IDS.map(function (id) { return id === 'lantern' ? 'rainbowl' : id === 'edge' ? 'moult' : id; }).concat(['brace', 'pebble', 'early']);
  [D.ART_IDS3, D.AART_IDS3, D.GART_IDS3, D.DART_IDS3].forEach(function (a) { a.push.apply(a, D.ARTS41); });
  D.MART_IDS3.push.apply(D.MART_IDS3, D.ARTS41.filter(function (id) { return id !== 'shell'; }));
  // v1.59.0: the Restless Die, last in every rules 3 draw (APPEND ONLY).
  [D.ART_IDS3, D.AART_IDS3, D.GART_IDS3, D.MART_IDS3, D.DART_IDS3].forEach(function (a) { a.push('restless'); });
  // v1.70.0 Magician draws (always rules 3): the Oiled Edge -> Felt Glove, the Lantern -> Silk Scarf; the rest as every class.
  // Brace, Pebble Pouch and Early Die do nothing for it (no unused dice, always 5): duds (kDud), like Wolf Tooth for the Druid.
  D.KART_IDS3 = D.ART_IDS3.map(function (id) { return id === 'lantern' ? 'scarf' : id === 'edge' ? 'glove' : id; });
  function kDud(id) { return id === 'brace' || id === 'pebble' || id === 'early'; }
  // v1.94.0 the Armsmaster: no die to gain or re-roll, no hands.
  function aDud(id) { return id === 'pebble' || id === 'early' || id === 'spare' || id === 'chip' || id === 'encore' || id === 'glove' || id === 'scarf'; }
  // Guardian duds: picks no use to it. v1.32.0: Wolf Tooth works with the Grudge Mace and the Shove Shield (they deal damage).
  function gDud(id, s) { return (id === 'wolf' && !(s && (s.weapon === 'mace' || s.weapon === 'bash'))) || id === 'edge'; }
  function has(s, id) { return !!(s.arts && s.arts.indexOf(id) >= 0); }
  D.has = has;
  // v1.69.0: an artifact that would do nothing in this run (every reward and Bold Detour ask here): one you hold, the
  // Pebble at the dice cap, the Lantern with no Torch in your gear (the Fire Sword's kit has the Ember Fan, which takes
  // any die already; a Torch a quest used up), Wolf Tooth for a weapon that deals nothing (Mage, Druid, a Guardian
  // without the Grudge Mace or Shove Shield), the Oiled Edge for a Guardian.
  D.artDud = function (s, id) {
    return has(s, id) || (id === 'pebble' && s.dice >= D.MAX_DICE) || (id === 'lantern' && !s.gear.some(function (g) { return g.id === 'torch'; })) ||
      (id === 'wolf' && (s.cls === 'mage' || s.cls === 'druid')) || (s.cls === 'guardian' && gDud(id, s)) || (s.cls === 'magician' && !arms(s) && kDud(id)) || (arms(s) && aDud(id));   // v1.70.0 the Magician: Brace, Pebble Pouch, Early Die
  };
  // What a card takes now (the Lantern lowers the Torch by one).
  D.needOf = function (s, c) {
    var g = s.gear[c], n = cardOf(g, s).need;   // v1.32.0: s for the trees (weapon tree, Big Shield)
    if (g.id === 'torch' && has(s, 'lantern')) return [n[0] - 1, 6];
    if (arms(s) && g.box != null && g.t && D.ARMS_NEED[g.id]) return D.ARMS_NEED[g.id][g.t - 1];   // v1.134.0
    return n;
  };
  // v1.76.0 reward hints (UI only, no rule reads it): the die faces card g takes in run s, and which of them the rest of
  // your gear of the same type takes too (a block card is held against your block cards: Buckler 4-6 on Twig Fence 1-3
  // fills 4-6). skip: a gear index left out (an event's own card, or the held card an upgrade replaces).
  // The Grove and the wells take any die (a sink), so they never cover a face. A two-dice card takes a face that can
  // make its pair with some other face. null: no strip (a spell takes no die, nor the Grove or a well itself; the
  // Magician has no gear).
  function takesOf(s, g, cd, n) {
    var need = cd.need, duo = cd.duo;
    if (g.id === 'torch' && has(s, 'lantern')) need = [need[0] - 1, 6];
    return function (v) {
      if (!D.fits(need, v)) return false;
      if (!duo) return true;
      for (var w = 1; w <= n; w++) if (D.duoFits(duo, v, w)) return true;
      return false;
    };
  }
  D.faceCover = function (s, g, skip) {
    if (s.cls === 'magician') return null;
    var cd = cardOf(g, s);
    if (!cd.need || cd.grove || cd.well) return null;
    var n = Math.max.apply(null, D.diceSides(s).concat([D.sides(s)])), me = takesOf(s, g, cd, n), rest = [], faces = [];
    s.gear.forEach(function (h, i) {
      var hc = cardOf(h, s);
      var same = hc.types.some(function (x) { return cd.types.indexOf(x) >= 0; });
      if (i !== skip && same && hc.need && !hc.grove && !hc.well) rest.push(takesOf(s, h, hc, n));
    });
    for (var v = 1; v <= n; v++) faces.push({ v: v, me: me(v), gear: rest.some(function (f) { return f(v); }) });
    return { n: n, duo: cd.duo ? cd.duo.k : '', faces: faces, fills: faces.filter(function (x) { return x.me && !x.gear; }).map(function (x) { return x.v; }) };
  };

  // ---- foes ----
  // Moves: hit n (x times), guard n (block until its next move), rage n (+n to every hit),
  // heal n, hex (you roll one die less next turn). Bosses: last foe of each floor.
  function hit(n, x, name) { return { k: 'hit', n: n, x: x || 1, name: name || 'Hit' }; }
  function guard(n) { return { k: 'guard', n: n, name: 'Guard' }; }
  // Foe dice: Revive (a small guard or hit) also brings back the last summon die you cleared (D.fdRevive).
  function rev(m) { m.rev = true; if (m.k === 'guard') m.name = 'Revive'; return m; }
  // Foe dice round 2: Plant (a Time Bomb with the move), Drink (your damage this turn splits, D.drinkSplit).
  function plant(m) { m.fd = 'bomb'; m.name = 'Plant'; return m; }
  function drink(m) { m.drink = true; return m; }
  var FOES = {
    rat:      { name: 'Bog Rat', hp: 14, moves: [hit(4, 1, 'Bite'), hit(3, 1, 'Bite'), hit(5, 1, 'Bite')] },
    slime:    { name: 'Mud Slime', hp: 18, moves: [hit(3, 1, 'Slap'), guard(4), hit(5, 1, 'Slap')] },
    bat:      { name: 'Cave Bat', hp: 11, moves: [hit(2, 2, 'Bite'), hit(4, 1, 'Bite'), hit(2, 2, 'Bite')] },
    goblin:   { name: 'Goblin', hp: 16, moves: [hit(5, 1, 'Stab'), guard(3), hit(4, 1, 'Stab')] },
    toad:     { name: 'Big Toad', hp: 38, boss: true, moves: [hit(6, 1, 'Tongue'), guard(6), hit(3, 2, 'Kick'), hit(9, 1, 'Belly flop')] },
    skeleton: { name: 'Skeleton', hp: 24, moves: [hit(6, 1, 'Slash'), guard(5), hit(7, 1, 'Slash')] },
    spider:   { name: 'Cave Spider', hp: 20, moves: [hit(3, 2, 'Bite'), hit(8, 1, 'Pounce'), guard(3)] },
    ghost:    { name: 'Ghost', hp: 22, moves: [guard(7), hit(7, 1, 'Wail'), guard(5), hit(6, 1, 'Wail')] },
    orc:      { name: 'Orc', hp: 28, moves: [hit(7, 1, 'Smash'), { k: 'rage', n: 2, name: 'Roar' }, hit(6, 1, 'Smash')] },
    golem:    { name: 'Stone Golem', hp: 60, boss: true, moves: [guard(9), hit(11, 1, 'Slam'), hit(5, 2, 'Punch'), hit(7, 1, 'Stomp')] },
    knight:   { name: 'Dark Knight', hp: 38, moves: [hit(9, 1, 'Slash'), guard(8), hit(10, 1, 'Slash')] },
    witch:    { name: 'Witch', hp: 32, moves: [{ k: 'hex', name: 'Hex' }, hit(8, 1, 'Zap'), { k: 'heal', n: 7, name: 'Brew' }, hit(7, 1, 'Zap')] },
    wolf:     { name: 'Grey Wolf', hp: 30, moves: [hit(5, 2, 'Bite'), { k: 'rage', n: 1, name: 'Howl' }, hit(5, 2, 'Bite')] },
    wyrm:     { name: 'Small Wyrm', hp: 40, moves: [hit(11, 1, 'Fire'), guard(6), hit(7, 1, 'Bite')] },
    king:     { name: 'Bone King', hp: 84, boss: true, moves: [hit(7, 2, 'Strike'), guard(10), { k: 'rage', n: 2, name: 'Raise' }, hit(14, 1, 'Crush')] },
    // Foe dice (design offline-apps-design/curse-dice, 'New foes'): new foes that bring foe dice (D.FD_MOVES), from level 2
    // (D.NEW_FOES: floorMap swaps some rooms on stream 20). elite: elite rooms only. The 15 foes above keep their moves.
    blob:     { name: 'Mire Blob', hp: 19, moves: [hit(3, 1, 'Splash'), hit(5, 1, 'Slap'), guard(3)] },
    wisp:     { name: 'Frost Wisp', hp: 23, moves: [hit(6, 1, 'Chill'), guard(5), hit(7, 1, 'Chill')] },
    beetle:   { name: 'Rust Beetle', hp: 26, moves: [hit(6, 1, 'Gnaw'), guard(5), hit(7, 1, 'Gnaw')] },
    weaver:   { name: 'Web Weaver', hp: 23, moves: [hit(3, 2, 'Spin'), hit(8, 1, 'Bite'), guard(3)] },
    moth:     { name: 'Pox Moth', hp: 35, moves: [hit(8, 1, 'Dust'), guard(6), hit(10, 1, 'Dust')] },
    picker:   { name: 'Bone Picker', hp: 37, moves: [hit(6, 2, 'Peck'), hit(10, 1, 'Jab'), guard(7)] },
    hag:      { name: 'Marsh Hag', hp: 35, moves: [hit(8, 1, 'Curse'), { k: 'call', n: 0, name: 'Bog Call' }, hit(7, 1, 'Curse')] },
    herald:   { name: 'Burrow Herald', hp: 24, elite: true, moves: [{ k: 'call', n: 0, name: 'Horn' }, hit(6, 1, 'Stab'), guard(3), rev(guard(3))] },
    fweaver:  { name: 'Frost Weaver', hp: 29, elite: true, moves: [hit(4, 2, 'Web Lash'), hit(7, 1, 'Rime'), guard(5)] },
    warden:   { name: 'Rust Warden', hp: 33, elite: true, moves: [hit(7, 1, 'Grind'), hit(10, 1, 'Slam'), guard(6)] },
    matron:   { name: 'Pox Matron', hp: 44, elite: true, moves: [hit(8, 1, 'Pox'), { k: 'call', n: 0, name: 'Brew' }, { k: 'fester', n: 1, name: 'Fester' }, rev(hit(4, 1, 'Revive'))] },
    queen:    { name: 'Wasp Queen', hp: 50, boss: true, moves: [{ k: 'call', n: 0, name: 'Call' }, hit(9, 1, 'Sting'), rev(guard(4)), hit(4, 2, 'Swarm')] },
    cairn:    { name: 'Cairn Mother', hp: 62, boss: true, moves: [guard(9), hit(11, 1, 'Slam'), hit(7, 1, 'Stomp'), hit(5, 2, 'Punch')] },
    caller:   { name: 'Grave Caller', hp: 92, boss: true, moves: [{ k: 'rage', n: 2, name: 'Raise' }, hit(8, 2, 'Strike'), rev(guard(4)), hit(15, 1, 'Crush')] },
    // Foe dice round 2 (design offline-apps-design/foe-dice-2): the secret floor 4 boss (level 3 with a threat; v1.89.0, was level 5). Waste Not
    // (startFight), Time Bombs (fd on a move), Drink (drink: your damage that turn splits, D.drinkSplit). moves2: after the get-up.
    // Tuned (tools/dice-sim.js, 124 full-tree L5 + all threats runs that reached it): 37-39% win it (design aim 20-40%).
    maw:      { name: 'Drain Maw', hp: 120, boss: true, deep: true, moves: [plant(guard(10)), drink(hit(12, 1, 'Lap')), hit(28, 1, 'Bite'), drink(hit(14, 2, 'Crush'))],
                moves2: [drink(hit(12, 1, 'Lap')), plant(guard(10)), drink(hit(14, 2, 'Crush')), hit(32, 1, 'Bite')] },
    // v1.93.0 bosses-3 (design offline-apps-design/bosses-3): one more boss a floor, each with its own trait (tr, startFight adds
    // it after the drawn ones, so Trait Breaker never breaks it). In the floor's pool from level B3_LV (D.floorMap, stream 24).
    // The Pale Hour (id doom): floor 4, half the runs (D.deepMap). It never attacks: Wane drains your max health; its moves
    // block (g: block on a move that is not a guard) and put statuses and foe dice on you.
    boar:     { name: 'Bramble Boar', hp: 40, boss: true, tr: ['scorn'], moves: [hit(7, 1, 'Gore'), hit(4, 2, 'Charge'), { k: 'guard', n: 6, name: 'Root' }, hit(9, 1, 'Stomp')] },
    tortoise: { name: 'Moss Tortoise', hp: 60, boss: true, tr: ['shrug'], moves: [{ k: 'guard', n: 8, name: 'Shell up' }, hit(10, 1, 'Snap'), hit(6, 1, 'Bite'), hit(4, 2, 'Claw')] },
    kiln:     { name: 'Kiln Giant', hp: 70, boss: true, tr: ['fuse'], moves: [hit(8, 1, 'Slam'), { k: 'guard', n: 10, name: 'Bank' }, hit(5, 2, 'Swipe'), hit(12, 1, 'Crush')] },
    doom:     { name: 'The Pale Hour', hp: 110, boss: true, deep: true, tr: ['wane'], moves: [{ k: 'guard', n: 14, name: 'Veil' }, { k: 'hex', name: 'Hush', g: 8 }, { k: 'guard', n: 10, name: 'Gloom' }, { k: 'heal', n: 10, name: 'Mend', g: 6 }] },
    // The practice fight only (never in a run).
    dummy:    { name: 'Straw Dummy', hp: 12, tut: true, moves: [hit(3, 1, 'Swing'), hit(2, 1, 'Swing')] }
  };
  D.FOES = FOES;
  // v1.21.0 (rules 2 only, codes with a weapon letter): some moves also leave you a status.
  // fx[i] goes with moves[i]; the move lists and their lengths are unchanged, so maps are too.
  // weak: your hits deal 1 less; clumsy: your cards block 1 less; freeze: one card frozen
  // next turn. The number is your turns it lasts.
  D.FX = {
    rat:      [null, null, { weak: 2 }],
    slime:    [{ clumsy: 2 }, null, null],
    bat:      [null, { weak: 2 }, null],
    goblin:   [null, null, { weak: 2 }],
    toad:     [{ freeze: 1 }, null, { weak: 2 }, null],
    skeleton: [{ clumsy: 2 }, null, { weak: 2 }],
    spider:   [{ weak: 2 }, null, null],
    orc:      [null, { weak: 2 }, null],
    ghost:    [null, { freeze: 1 }, null, null],
    golem:    [null, null, { weak: 2 }, { clumsy: 2 }],
    knight:   [{ weak: 2 }, null, null],
    witch:    [null, null, null, { freeze: 1 }],
    wolf:     [null, { weak: 2 }, null],
    wyrm:     [null, null, { clumsy: 2 }],
    king:     [{ weak: 2 }, null, null, { freeze: 1 }],
    boar:     [null, { clumsy: 2 }, null, null],
    tortoise: [null, { weak: 2 }, null, null],
    kiln:     [null, null, { clumsy: 2 }, { weak: 2 }],
    doom:     [null, { weak: 2 }, null, { freeze: 1 }]
  };
  // v1.26.0 rules 3 (Mage codes, and Warrior and Archer codes with N): some floor 2 and 3 foes also Mute you
  // (one turn), and so does an elite's first hit move. Added on top of D.FX; the move lists are unchanged.
  D.FX3 = {
    spider:   [null, { mute: 1 }, null],
    ghost:    [null, null, null, { mute: 1 }],
    orc:      [null, null, { mute: 1 }],
    knight:   [null, null, { mute: 1 }],
    witch:    [null, { mute: 1 }, null, null],
    wyrm:     [{ mute: 1 }, null, null]
  };
  D.STATUS = {
    weak:   { name: 'Weak', text: 'Your hits deal less each: Weak 1\u20132 \u22121, 3\u20134 \u22122, 5\u20136 \u22123. It adds up (6 at most) and drops 1 a turn.' },
    clumsy: { name: 'Clumsy', text: 'Your cards block 1 less.' },
    freeze: { name: 'Frozen', text: 'One card is frozen this turn (the Magician: 1 re-roll fewer this turn).' },
    mute:   { name: 'Mute', text: 'For a turn: the Warrior gets and uses no Fury, the Archer cannot Aim, the Mage\u2019s well gives half mana (round up), the Guardian gets and spends no Grudge, the Magician\u2019s zones put no Burn, Chill or Dazed on the foe.' }
  };
  // The status a foe move leaves (rules 2: D.FX; rules 3: + D.FX3 and the elite's Mute), or null.
  function firstHit(id) { var mv = FOES[id].moves; for (var i = 0; i < mv.length; i++) if (mv[i].k === 'hit') return i; return -1; }
  D.fxOf = function (f, i) {
    if (fdOf(f, i)) return null;   // foe dice: the foe die instead of the status
    var a = f.fx && D.FX[f.foe] && D.FX[f.foe][i];
    if (!f.r3) return a || null;
    var o = {}, k, b = D.FX3[f.foe] && D.FX3[f.foe][i], any = false;
    if (a) for (k in a) { o[k] = a[k]; any = true; }
    if (b) for (k in b) { o[k] = b[k]; any = true; }
    if (f.elite && i === firstHit(f.foe)) { o.mute = 1; any = true; }
    return any ? o : null;
  };
  // v1.41.0 status charms: the artifact that stops each status on you. hex: the Witch's Hex move (one die less next
  // turn); Hex Touch's Weak is Weak. Catch Knot stops the first status of a fight that no charm stopped. Bitter Crown
  // (threat): a boss's statuses get past every charm and the knot. Tired Legs (threat) is a rule of the run, not a
  // status a foe puts on you: no charm stops it.
  D.WARDS = { weak: 'steady', clumsy: 'steady', freeze: 'coal', mute: 'bell', hex: 'bell' };
  // The artifact that stops status sk now ('' = none; a Catch Knot is used up).
  function ward(s, f, sk) {
    if (f.immTo >= f.turn && (sk === 'weak' || sk === 'clumsy' || (sk === 'freeze' && f.noFreeze))) { (f.warded = f.warded || []).push({ s: sk, by: 'beast' }); return 'beast'; }   // v1.58.0 Run Down, Far Sight, Flame Burst
    if (f.imm5 && (f.imm5 === 'next' || f.imm5 === sk)) { f.imm5 = sk; (f.warded = f.warded || []).push({ s: sk, by: 'showman' }); return 'showman'; }   // v1.82.0 Showman: immune
    if (f.crown) return '';
    var a = D.WARDS[sk];
    var by = a && has(s, a) ? a : has(s, 'knot') && !f.knotUsed ? 'knot' : '';
    if (by === 'knot') f.knotUsed = true;
    if (by) (f.warded = f.warded || []).push({ s: sk, by: by });   // the page's 'blocked' chips (the last foe move)
    return by;
  }
  D.ward = ward;
  D.FLOOR_FOES = [['rat', 'slime', 'bat', 'goblin'], ['skeleton', 'spider', 'ghost', 'orc'], ['knight', 'witch', 'wolf', 'wyrm']];
  D.BOSSES = ['toad', 'golem', 'king'];

  // ---- foe guard and traits (v1.31.0, every code; drawn at the start of each fight on stream 13) ----
  // Guard: block a foe gets back at the start of each of its turns (your hits break it first; the Crossbow goes
  // through it). [min, max] by floor, for a fight, an elite and a boss.
  D.GUARD = { fight: [[0, 0], [0, 1], [0, 2], [0, 2]], elite: [[0, 1], [0, 2], [1, 3], [1, 3]], boss: [[0, 1], [1, 2], [1, 2], [1, 2]] };
  // Traits: the floor (stage) picks WHICH can show, the level HOW MANY. boss: a boss trait (bosses get one, always).
  // Shown names after the name check: Bitter End (design: Last Gasp, a Magic card), Nettle Skin (design: Mirror Skin,
  // a Diablo III rune). ids stay.
  D.TRAITS = {
    dull:    { stage: 1, name: 'Dull', text: 'Your dice that show 1 do 1 less.' },
    swift:   { stage: 1, name: 'Swift', text: 'Your first turn: you roll half your dice (round down, 1 at least). The Magician: 5 of the 10 are locked.' },   // v1.91.1 issue #16 (was: it moved once before your first turn)
    greedy:  { stage: 1, name: 'Greedy', text: 'Each hit that gets past your block steals 2 gold.' },
    spiked:  { stage: 1, name: 'Spiked', text: 'Hit it with a 6 and you lose 1 health.' },
    thick:   { stage: 2, name: 'Thick', text: 'Your block from dice is 1 less.' },
    hungry:  { stage: 2, name: 'Hungry', text: 'It heals 2 after a turn you did not hurt it.' },
    grows:   { stage: 2, name: 'Grows', text: 'Its hits deal 1 more every 2 turns.' },
    hextouch: { stage: 2, name: 'Hex Touch', text: 'The first hit that gets past your block makes you Weak 1.' },
    sticky:  { stage: 3, name: 'Sticky', text: 'One die is stuck each turn: you cannot use it.' },
    doubles: { stage: 3, name: 'Doubles', text: 'Roll a pair and one of the two is lost this turn.' },
    sting:   { stage: 3, name: 'Sting', text: 'Each die you leave unused at the end of your turn costs you 1 health.' },
    gasp:    { stage: 3, name: 'Bitter End', text: 'When it dies, you lose 3 health (never below 1).' },
    tide:    { stage: 1, boss: true, name: 'Rising Tide', text: 'Its guard goes up by 1 each turn, 2 more at most.' },
    mskin:   { stage: 1, boss: true, name: 'Nettle Skin', text: 'Your first card each turn also costs you 1 health.' },
    oddeven: { stage: 2, boss: true, name: 'Odd or Even', text: 'Odd turns: your odd dice block 1 less. Even turns: your even dice deal 1 less.' },
    help:    { stage: 2, boss: true, name: 'Call Help', text: 'At half health: 6 block once, and its hits deal 1 more.' },
    rage:    { stage: 2, boss: true, name: 'Rage', text: 'Each time one of your hits deals 8 or more, its hits deal 1 more.' },
    phase:   { stage: 3, boss: true, name: 'Two Phase', text: 'At half health: guard +2, and its hits deal 1 more.' },
    thief:   { stage: 3, boss: true, name: 'Dice Thief', text: 'Every 2nd turn it takes your highest die.' },
    // Foe dice round 2: only the Grave Caller (level 3; was 4+) and the Drain Maw have it (startFight); stage 9: never drawn.
    waste:   { stage: 9, boss: true, name: 'Waste Not', text: 'Each die you could have used and left at End turn becomes a Mote (a foe die at 2) next turn. Each Mote: Guard +1 and heal 1 at the foe\u2019s move.' }
  };
  // v1.93.0 bosses-3 (design offline-apps-design/bosses-3). Signature traits (stage 9: never drawn) of the new bosses (FOES[id].tr),
  // also drawn for elites from level 2 (D.ELITE_TR, stream 13 after the old draws). Slick Hide: a floor 2 boss trait from level 2
  // (lv; on floor 3 too it walled the Magician: 4-8% beat that boss). Wind-Up: a floor 2 boss trait from level 2 (on floor 3 it took
  // turns off the Dice Thief and Two Phase draws: the Druid beat floor 3 far more). Numbers: D.B3 (boss / elite).
  D.TRAITS.scorn = { stage: 9, boss: true, name: 'Scorn', text: 'Each block card you play this turn: its hits deal 1 more on its next move (5 at most; an elite 3). Back to 0 each turn. A card that blocks and also deals damage does not count.' };
  D.TRAITS.shrug = { stage: 9, boss: true, name: 'Shrug', text: 'Only your first 3 hits each turn hurt it (an elite: 2). Each hit of a card that hits twice counts. Later hits do nothing. Burn, Thorns and bombs are not hits.' };
  D.TRAITS.fuse = { stage: 9, boss: true, name: 'Fuse', text: 'Its fuse grows 2 at each of its moves (an elite: 1). When it falls, you take the fuse, past your block: it can kill you. A boss that gets up blows it then too, and the fuse keeps burning: when it falls again you take it all.' };
  D.TRAITS.wane = { stage: 9, boss: true, name: 'Wane', text: 'It never attacks. At each of its moves your max health drops 1 (health over it goes too); Fury and Grudge get 1. Once you are at 1 health, its every move is End: a hit of 99. Heals help only up to your max health now.' };
  D.TRAITS.slick = { stage: 2, lv: 2, boss: true, name: 'Slick Hide', text: 'Its first 3 hits each fight hurt it 1 at most (after its block). It gets 2 more when it gets up.' };
  D.TRAITS.windup = { stage: 2, lv: 2, boss: true, name: 'Wind-Up', text: 'Every 4th move it also winds up: its next move is a Blow (double its biggest hit). Deal 20 damage in your turn while it winds up (burn too) and it is stunned: no Blow.' };
  D.B3 = { scorn: [5, 3], shrug: [3, 2], fuse: [2, 1], fuseKeep: true, wane: 1, end: 99, touch: 4, slick: 3, slickUp: 2, windEvery: 4, windNeed: 20, windX: 2 };
  // Elite traits (one each, level 2+): floor 1 none, floor 2 Scorn, floor 3 Fuse or Shrug.
  D.ELITE_TR = { 1: [], 2: ['scorn'], 3: ['fuse', 'shrug'] };
  D.B3_LV = { boar: 1, tortoise: 2, kiln: 3 };   // the level each new boss joins its floor's pool
  D.B3_BOSS = { 1: 'boar', 2: 'tortoise', 3: 'kiln' };
  D.TRAIT_IDS = Object.keys(D.TRAITS);
  // Traits a fight, elite and boss get at levels 0-5 (0.5: half the fights get 1). A boss also gets 1 boss trait.
  D.TRAIT_N = { fight: [0, 0.5, 1, 2], elite: [1, 1, 1, 2], boss: [0, 0, 0, 2] };   // v1.89.0: level 3 has the old level 5's (was [.., 1, 1, 2], [.., 2, 2, 2], [.., 1, 1, 2])
  D.HELP = { block: 6, rage: 1 };      // Call Help (one foe at a time in this game: a one-time block and +1 hits)
  D.PHASE_T = { guard: 2, rage: 1 };   // Two Phase (design: guard +5, hits +2: the bot lost 70-100% of those fights)
  D.RAGE_AT = 8;                       // Rage: a hit this big
  D.GASP = 3;
  D.THIEF_EVERY = 2;                   // Dice Thief: on every 2nd turn (each turn: the bot lost 85-100% of these fights)
  D.TIDE_MAX = 2;                      // Rising Tide: guard +1 a turn, this much more at most (no cap: a fight never ended; 4: Short Bow,
                                       // Acid Bow and Rune Well fights with the Big Toad ran 50+ turns)
  D.HUNGRY = 2;
  D.GREEDY = 2;
  // A fight's guard and traits (the code's own stream 13; the threats add after the draws).
  D.foeTraits = function (s, kind) {
    var r = stream(mix(s.seed, 13, s.floor, s.at)), g = D.GUARD[kind][s.floor - 1], out = { guard: 0, traits: [] };
    out.guard = g[0] + Math.floor(r() * (g[1] - g[0] + 1)) + X(s, 'guard');
    var n = D.TRAIT_N[kind][L(s)];
    if (n === 0.5) n = r() < 0.5 ? 1 : 0;
    n += X(s, 'trait');
    function pick(boss) {
      var can = D.TRAIT_IDS.filter(function (id) { var x = D.TRAITS[id]; return (x.stages ? x.stages.indexOf(s.floor) >= 0 : x.stage === s.floor) && !(x.lv > L(s)) && !!x.boss === boss && out.traits.indexOf(id) < 0; });
      if (can.length) out.traits.push(can[Math.floor(r() * can.length)]);
    }
    if (kind === 'boss') pick(true);
    for (var i = 0; i < n; i++) pick(false);
    // v1.93.0 bosses-3: an elite's own trait (level 2+), drawn after the old draws.
    var et = kind === 'elite' && L(s) >= 2 ? D.ELITE_TR[s.floor] || [] : [];
    if (et.length) out.traits.push(et[Math.floor(r() * et.length)]);
    return out;
  };
  // v1.41.0 Trait Breaker: f.off is the trait it breaks (the foe's first): it shows, struck through, and does nothing.
  function tr(f, id) { return !!(f && f.traits && f.traits.indexOf(id) >= 0 && f.off !== id); }
  D.hasTrait = tr;
  // A trait that costs you health outside the foe's move (Spiked, Nettle Skin, Bitter End): never below 1.
  function traitHurt(s, n, id, ev) { var h = Math.max(0, Math.min(n, s.hp - 1)); s.hp -= h; ouch(s, h); ev.push({ k: 'trait', id: id, n: h }); }
  // v1.38.0: health lost on floor 1 or 2 (Thorn Oath's challenge).
  function ouch(s, n) { if (n > 0 && s.ach && s.floor <= 2) s.ach.hurt = 1; }
  // v1.87.0 signature box tasks (dice-meta.js M.SIGS): s.ach.sig[box id] once done in this run; s.sigNew: done since the
  // page last said so (dice-ui pops it). DiceMeta.achRun opens the box when the run ends. None in the tutorial or Zen.
  D.SIG_TASK = { grudge: 10, grudgeN: 3, hits: 8, spellHits: 5, forms: 2, heal: 10 };
  function sigDone(s, id) {
    if (!s.ach || s.tut || s.level === D.ZEN || (s.fight && s.fight.fixed)) return;
    s.ach.sig = s.ach.sig || {};
    if (s.ach.sig[id]) return;
    s.ach.sig[id] = 1; s.sigNew = (s.sigNew || []).concat(id);
  }
  D.sigDone = sigDone;
  D.grudgeAdd = function (s, n) { return addGrudge(s, s.fight, n); };   // for tests
  D.healBy = function (s, n) { return heal(s, n); };   // for tests
  // Call Help, Two Phase: once, when the foe drops to half health or less.
  function halfway(s, f, ev) {
    if (f.half || f.hp <= 0 || f.hp > f.max / 2) return;
    if (tr(f, 'help')) { f.half = true; f.block += D.HELP.block; f.rage += D.HELP.rage; ev.push({ k: 'trait', id: 'help', n: D.HELP.block }); }
    if (tr(f, 'phase')) { f.half = true; f.guard += D.PHASE_T.guard; f.rage += D.PHASE_T.rage; ev.push({ k: 'trait', id: 'phase', n: D.PHASE_T.guard }); }
  }

  priv.ARTS = ARTS; priv.FOES = FOES;
})(typeof window !== 'undefined' ? window : globalThis);
