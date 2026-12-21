// Bug Path data: statuses, combos and the hit table (v1.104.0, design offline-apps-design/bug-path-2/worlds-5-6
// section 1). Plain data, no DOM; loaded after data/towers.js and before bugpath.js.
// The engine reads STATUS, COMBO and BIG_X (in hit() and step()); the Library and the tips read HITS and COMBOS.
// To add a tower: a HITS row (tests check it against the engine's own rules).
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};

  // How long a status lasts (seconds). Oiled: from a Garage oil square or a Drip Torch (World 5);
  // Wet: a Sprinkler spray (any level, Flood too), a Garden puddle (pudWet, v1.115.4); Roof rain and the Rain Barrel later; Inked: an Ink Pot blot.
  // Stuck = a Glue blob (its own glueT, not other slows).
  DATA.STATUS = { oil: 3, wet: 3, sprWet: 2, pudWet: 2, ink: 2 };   // pudWet (v1.115.4): a Garden puddle, 2 s after the bug leaves it

  // The 5 combos (one rule each). x = the hit factor; pep = extra damage a second.
  DATA.COMBO = { oilFire: 2, wetSpark: 2, wetFire: 0.5, inkStamp: 1.5, gluePep: 1,
    // v1.130.0 (design bug-path-2/boss-combos section 1a): spark reach between Inked bugs; a downed flyer's digest; point
    // hits on a chewing bug; an Oiled ground bug's Fan push; a Wet flyer's drop (s) after a pebble; a Wet boss's ring on the Roof
    inkLamp: 1.6, sparkReach: 1.1, downTrap: 0.5, sugarTack: 1.5, oilFan: 0.5, wetDrop: 1, rainAura: 0.5 };
  var COMBOS = DATA.COMBOS = [
    { id: 'oilFire', name: 'Oil + fire', status: 'oil', x: 2, text: 'Fire hits on an Oiled bug x2. Garage oil squares and Drip Torches oil bugs for 3 s.', world: 5, towers: ['torch'] },
    { id: 'wetSpark', name: 'Wet + spark', status: 'wet', x: 2, text: 'Lamp sparks and Mirror bounces on a Wet bug x2. A Sprinkler spray makes bugs Wet for 2 s, and so does a Garden puddle (2 s after the bug leaves it); Roof rain, the gutter and Rain Barrels do too. Storm Rods hit Wet bugs x2.', world: 2, towers: ['sprinkler', 'lamp', 'mirror', 'rod', 'barrel'] },
    { id: 'wetFire', name: 'Wet + fire', status: 'wet', x: 0.5, text: 'Fire hits on a Wet bug x\u00bd. Wet washes oil off.', world: 5, towers: ['torch', 'sprinkler', 'barrel'] },
    { id: 'inkStamp', name: 'Ink + Stamp', status: 'ink', x: 1.5, text: 'Stamp hits on an Inked shell x1.5: the shell cracks. Ink lasts 2 s.', world: 1, towers: ['ink', 'stamp'] },
    { id: 'gluePep', name: 'Glue + Pepper', status: 'stuck', pep: 1, text: 'A glued bug in a pepper cloud takes +1 a second.', world: 3, towers: ['glue', 'pepper'] },
    // v1.130.0: mk = the mark shown on the board and the tile; stage = the stage whose next-wave list tips it once.
    { id: 'inkLamp', name: 'Ink + Lamp', status: 'ink', mk: '1.6', text: 'A Lamp spark jumps from an Inked bug to another Inked bug up to 1.6 away (else 1.1). Mirror bounces too.', world: 1, towers: ['ink', 'lamp', 'mirror'], stage: 3, tip: 'Try: ink near a Lamp. Sparks jump further between Inked bugs.' },
    { id: 'downTrap', name: 'Down + Flytrap', status: 'down', mk: 'x\u00bd', text: 'A flyer that is down (netted, or dropped Wet) can be eaten. A light meal: the Flytrap digests in half the time.', world: 2, towers: ['flytrap', 'sling', 'sprinkler'], stage: 7, tip: 'Try: a Flytrap by a Sprinkler or Net Shot. A downed flyer is a quick meal.' },
    { id: 'sugarTack', name: 'Sugar + Tack', status: 'chew', x: 1.5, text: 'Pin and Tack hits on a bug chewing a Sugar Cube x1.5. Shells still stop them.', world: 3, towers: ['sugar', 'tack', 'pin'], stage: 11, tip: 'Try: Tacks by a Sugar Cube. A chewing bug takes x1.5.' },
    { id: 'burnGlow', name: 'Burn glows', status: 'burn', mk: 'seen', text: 'A burning bug glows: every tower sees it while it burns, even a hidden one.', world: 4, towers: ['candle'], stage: 16, tip: 'Try: a Candle by your Pins. A burning bug cannot hide.' },
    { id: 'oilFan', name: 'Oil + Fan', status: 'oil', mk: 'slide', text: 'An Oiled ground bug slides: the Fan pushes it back like a flyer.', world: 5, towers: ['fan', 'torch'], stage: 21, tip: 'Try: a Fan by an oil square. Oiled bugs slide back.' },
    { id: 'wetDrop', name: 'Wet + pebble', status: 'wet', mk: 'drop', text: 'A Slingshot hit on a Wet flyer drops it: it walks 1 s (not bosses; once every 4 s).', world: 6, towers: ['sling', 'barrel'], stage: 26, tip: 'Try: a Slingshot in the rain. Wet flyers drop to the ground.' },
    { id: 'rainAura', name: 'Rain + aura', status: 'wet', mk: '\u00bd ring', text: 'On the Roof a Wet boss\u2019s aura ring is half size.', world: 6, towers: ['barrel'], stage: 26, tip: 'Rain shrinks a Wet boss\u2019s aura ring by half.' }
  ];

  // Big bugs (BUGS[k].big, v1.102.3): Lamp sparks x LAMP_BIG (towers.js), Stamp hits x BIG_X.crush.
  DATA.BIG_X = { crush: 1.5 };

  // The hit table: tower x bug trait. 1 = a normal hit, 0 = it cannot hit that bug, else the factor.
  // note: the fork or tree exception, shown beside the number.
  var T = ['shell', 'fly', 'hide', 'big', 'small', 'heal', 'dig', 'boss'];
  function row(v, notes) { var o = {}; T.forEach(function (t, i) { o[t] = v[i]; }); o.notes = notes || {}; return o; }
  DATA.TRAITS = T;
  DATA.TRAIT_NAME = { shell: 'Shells', fly: 'Flyers', hide: 'Hidden', big: 'Big', small: 'Small', heal: 'Healers', dig: 'Diggers (under)', boss: 'Bosses' };
  DATA.HITS = {
    pin:    row([0, 1, 0, 1, 1, 1, 0, 1], { fly: 'Big Needle x1.5', hide: 'Big Needle sees' }),
    ink:    row([1, 0, 0, 1, 1, 1, 0, 1], { heal: 'inked: no healing' }),   // v1.147.1
    glue:   row([1, 0, 0, 1, 1, 1, 0, 0.5], { small: 'Silverfish x\u00bd' }),
    lamp:   row([1, 1, 1, 0.5, 1, 1, 0, 0.5], { big: 'flyers x1', boss: 'flyers x1' }),   // v1.147.1 full on big flyers
    stamp:  row([1, 0, 0, 1.5, 1, 1, 0, 1.5], { shell: 'inked x1.5', boss: 'Big Boot more' }),
    sprinkler: row([1, 0, 0, 1, 1, 1, 0, 0.5], { fly: 'wets: small ones drop 1 s' }),
    tack:   row([0, 0, 0, 1, 1, 1, 0, 1], { shell: 'Steel Point x1' }),
    pepper: row([1, 0, 1, 1, 1, 1, 0, 1], { heal: 'no healing' }),
    mirror: row([1, 1, 1, 0.5, 1, 1, 0, 0.5], { big: 'flyers x1', boss: 'flyers x1' }),
    trap:   row([1, 0, 1, 1, 1, 1, 0, 1], { boss: 'Bear Trap x1.5' }),
    torch:  row([1, 0, 0, 1, 1, 1, 0, 1], { shell: 'fire gets past shells' }),
    fan:    row([0, 1, 0, 1, 1, 0, 0, 0.5]),
    rod:    row([1, 1, 0, 1, 1, 1, 0, 1], { fly: 'Wet x2' }),
    barrel: row([1, 1, 0, 1, 1, 1, 0, 1], { shell: 'wets, no damage' }),
    sugar:  row([1, 0, 1, 1, 1, 1, 0, 1], { fly: 'fly over it', dig: 'go under', boss: 'chews x4' }),   // v1.128.0 (stops, no damage)
    candle: row([1, 0, 0, 1, 1, 1, 0, 0.5], { shell: 'not through a shell', boss: 'burn half' }),
    honey:  row([0, 0, 0, 0, 0, 0, 0, 0], { shell: 'gold, no attack' }),
    flytrap: row([1, 0, 0, 1, 1, 1, 0, 0], { boss: 'Iron Jaw bites', big: 'eats any size' }),
    sniper: row([1, 1, 0, 1, 1, 1, 0, 1], { shell: 'gets past shells', hide: 'Night Scope sees' }),   // v1.124.0 (v1.145.1: flyers too)
    factory: row([1, 0, 0, 1, 1, 1, 0, 1], { fly: 'flyers pass', dig: 'go under', boss: 'tramples faster' }),   // v1.146.0
    sling:  row([1, 1, 0, 1, 1, 1, 0, 1], { fly: 'flyers first, splash', shell: 'ground bugs: hit 1' })   // v1.123.0
  };
})(typeof window !== 'undefined' ? window : globalThis);
