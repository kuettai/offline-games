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
  DATA.COMBO = { oilFire: 2, wetSpark: 2, wetFire: 0.5, inkStamp: 1.5, gluePep: 1 };
  var COMBOS = DATA.COMBOS = [
    { id: 'oilFire', name: 'Oil + fire', status: 'oil', x: 2, text: 'Fire hits on an Oiled bug x2. Garage oil squares and Drip Torches oil bugs for 3 s.', world: 5, towers: ['torch'] },
    { id: 'wetSpark', name: 'Wet + spark', status: 'wet', x: 2, text: 'Lamp sparks and Mirror bounces on a Wet bug x2. A Sprinkler spray makes bugs Wet for 2 s, and so does a Garden puddle (2 s after the bug leaves it); Roof rain, the gutter and Rain Barrels do too. Storm Rods hit Wet bugs x2.', world: 2, towers: ['sprinkler', 'lamp', 'mirror', 'rod', 'barrel'] },
    { id: 'wetFire', name: 'Wet + fire', status: 'wet', x: 0.5, text: 'Fire hits on a Wet bug x\u00bd. Wet washes oil off.', world: 5, towers: ['torch', 'sprinkler', 'barrel'] },
    { id: 'inkStamp', name: 'Ink + Stamp', status: 'ink', x: 1.5, text: 'Stamp hits on an Inked shell x1.5: the shell cracks. Ink lasts 2 s.', world: 1, towers: ['ink', 'stamp'] },
    { id: 'gluePep', name: 'Glue + Pepper', status: 'stuck', pep: 1, text: 'A glued bug in a pepper cloud takes +1 a second.', world: 3, towers: ['glue', 'pepper'] }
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
    ink:    row([1, 0, 0, 1, 1, 1, 0, 1]),
    glue:   row([1, 0, 0, 1, 1, 1, 0, 0.5], { small: 'Silverfish x\u00bd' }),
    lamp:   row([1, 1, 1, 0.5, 1, 1, 0, 0.5]),
    stamp:  row([1, 0, 0, 1.5, 1, 1, 0, 1.5], { shell: 'inked x1.5', boss: 'Big Boot more' }),
    sprinkler: row([1, 0, 0, 1, 1, 1, 0, 0.5], { fly: 'wets: small ones drop 1 s' }),
    tack:   row([0, 0, 0, 1, 1, 1, 0, 1], { shell: 'Steel Point x1' }),
    pepper: row([1, 0, 1, 1, 1, 1, 0, 1], { heal: 'no healing' }),
    mirror: row([1, 1, 1, 0.5, 1, 1, 0, 0.5]),
    trap:   row([1, 0, 1, 1, 1, 1, 0, 1], { boss: 'Bear Trap x1.5' }),
    torch:  row([1, 0, 0, 1, 1, 1, 0, 1], { shell: 'fire gets past shells' }),
    fan:    row([0, 1, 0, 1, 1, 0, 0, 0.5]),
    rod:    row([1, 1, 0, 1, 1, 1, 0, 1], { fly: 'Wet x2' }),
    barrel: row([1, 1, 0, 1, 1, 1, 0, 1], { shell: 'wets, no damage' }),
    sugar:  row([1, 0, 1, 1, 1, 1, 0, 1], { fly: 'fly over it', dig: 'go under', boss: 'chews x4' }),   // v1.128.0 (stops, no damage)
    candle: row([1, 0, 0, 1, 1, 1, 0, 0.5], { shell: 'not through a shell', boss: 'burn half' }),
    honey:  row([0, 0, 0, 0, 0, 0, 0, 0], { shell: 'gold, no attack' }),
    flytrap: row([1, 0, 0, 1, 1, 1, 0, 0], { boss: 'Iron Jaw bites', big: 'eats any size' }),
    sniper: row([1, 0, 0, 1, 1, 1, 0, 1], { shell: 'gets past shells', fly: 'ground only', hide: 'Night Scope sees' }),   // v1.124.0
    sling:  row([1, 1, 0, 1, 1, 1, 0, 1], { fly: 'flyers first, splash', shell: 'ground bugs: hit 1' })   // v1.123.0
  };
})(typeof window !== 'undefined' ? window : globalThis);
