// Bug Path rules (no DOM). Bugs walk a fixed path to your store; towers beside the path stop them.
// Hold every wave of a map to win it. Units: tiles and seconds. Board 7 x 11 tiles, a tile centre
// is (c + 0.5, r + 0.5). From the design in offline-apps-design/tower-defense (core.js).
// Used by bugpath-ui.js, tests/logic-bugpath.test.js and tools/bugpath-sim.js.
(function (root) {
  'use strict';
  var COLS = 7, ROWS = 11, LIVES = 20, GOLD = 180;

  // Towers. Upgrades go in order (level 0 -> 1 -> 2); each adds or replaces stats.
  // kind: point (Pin: shells block it), blast (splash), glue (slow), spark (chains), crush.
  var TOWERS = {
    pin:   { name: 'Pin', cost: 50, range: 2.2, rate: 0.5, dmg: 1, kind: 'point', air: 1,
             ups: [{ name: 'Quick Pins', cost: 45, rate: 0.3 }, null] },   // ups[1] = the fork side (FORKS)
    ink:   { name: 'Ink Pot', cost: 90, range: 2.0, rate: 1.5, dmg: 2, kind: 'blast', splash: 0.9,
             ups: [{ name: 'Big Blot', cost: 70, splash: 1.3, dmg: 3 }, { name: 'Heavy Ink', cost: 130, dmg: 6, rate: 1.3 }] },
    glue:  { name: 'Glue', cost: 60, range: 1.8, rate: 1.0, dmg: 0, kind: 'glue', slow: 0.5, slowT: 2, multi: 2,
             ups: [{ name: 'Thick Glue', cost: 50, slow: 0.65, multi: 3 }, { name: 'Acid Glue', cost: 90, acid: 2 }] },
    lamp:  { name: 'Lamp', cost: 80, range: 2.0, rate: 0.8, dmg: 1, kind: 'spark', chain: 3, air: 1, see: 1,
             ups: [{ name: 'Bright Lamp', cost: 60, range: 2.8 }, null] },
    stamp: { name: 'Stamp', cost: 120, range: 1.5, rate: 2.0, dmg: 8, kind: 'crush',
             ups: [{ name: 'Heavy Stamp', cost: 90, dmg: 14 }, { name: 'Quake', cost: 150, splash: 0.8, rate: 1.7 }] },
    // World 2. No damage: pushes up to `multi` ground bugs `push` tiles back along the path (bosses half).
    sprinkler: { name: 'Sprinkler', cost: 70, range: 1.6, rate: 2.0, dmg: 0, kind: 'push', push: 0.5, multi: 3,
             ups: [{ name: 'Wide Spray', cost: 55, range: 2.1, multi: 4 }, { name: 'Jet', cost: 90, push: 0.8, rate: 1.6 }] },
    // World 3. small: fits a quarter of a split square (the Pin is small too). Tack: a cheap point (shells block it).
    tack:   { name: 'Tack', cost: 30, range: 1.2, rate: 0.4, dmg: 1, kind: 'point', small: 1,
             ups: [{ name: 'Sharp Tack', cost: 30, dmg: 2 }, { name: 'Tack Strip', cost: 45, rate: 0.3, range: 1.4 }] },
    // Pepper Shaker: a cloud on the bug for `last` s, `dps` a second to ground bugs inside; no healing in it.
    pepper: { name: 'Pepper Shaker', cost: 100, range: 1.8, rate: 3.0, dmg: 0, kind: 'cloud', dps: 1, last: 3, cloud: 0.8,
             ups: [{ name: 'Hot Pepper', cost: 90, dps: 2 }, { name: 'Big Shake', cost: 120, cloud: 1.2, rate: 2.5 }] }
  };
  // World 4. Mirror: small, no shot of its own; a Lamp spark that ends within `reach` of it jumps to it and on,
  // a fresh chain at full power from the Mirror (range: its first jump). Snap Trap: built ON a road square;
  // a ground bug on it gets `dmg`, then the trap resets for `rate` s.
  TOWERS.mirror = { name: 'Mirror', cost: 60, range: 2.0, reach: 1.5, rate: 0, dmg: 0, kind: 'mirror', small: 1,
                    ups: [{ name: 'Wide Mirror', cost: 50, range: 2.5, reach: 2.0 }, { name: 'Twin Mirror', cost: 80, bonus: 2 }] };
  TOWERS.trap = { name: 'Snap Trap', cost: 80, range: 0.45, rate: 4, dmg: 30, kind: 'trap', road: 1,
                  ups: [{ name: 'Steel Snap', cost: 70, dmg: 50 }, { name: 'Quick Spring', cost: 90, rate: 2.5 }] };
  TOWERS.pin.small = 1;
  // FORKS (v1.101.0, design bug-path-2/forks section 1): the last upgrade (level 2 -> 3) is a pick, side a or b.
  // The pick is kept; selling the tower is the undo. FORK_TODAY = the side that was the one level 3 upgrade
  // before v1.101.0 (old saves take it; the old Sharp Eye Pin becomes Big Needle). vs = what the side is for.
  // Big Needle (the user's numbers): the anti big flyer. Hit 10 every 1.5 s, x1.5 on flyers; no shell pierce.
  var NEEDLE_HIT = 10, NEEDLE_RATE = 1.5, NEEDLE_AIR = 1.5;
  var FORKS = {
    pin:   { a: { name: 'Big Needle', cost: 70, dmg: NEEDLE_HIT, rate: NEEDLE_RATE, airX: NEEDLE_AIR, range: 2.7, see: 1 }, b: { name: 'Triple Shot', cost: 70, shots: 3, dmg: 2, range: 2.7, see: 1 } },
    ink:   { a: { name: 'Heavy Ink', cost: 130, dmg: 6, rate: 1.3 }, b: { name: 'Ink Pool', cost: 110, dmg: 4, pool: 0.4, poolT: 3 } },
    glue:  { a: { name: 'Acid Glue', cost: 90, acid: 2 }, b: { name: 'Super Glue', cost: 90, slowT: 2.5, freeze: 0.6 } },
    lamp:  { a: { name: 'Moth Light', cost: 100, lure: 0.5, dmg: 1.5 }, b: { name: 'Bright Arc', cost: 120, dmg: 2, chain: 5 } },
    stamp: { a: { name: 'Quake', cost: 150, splash: 0.8, rate: 1.7 }, b: { name: 'Big Boot', cost: 150, dmg: 18, rate: 2.2, bossX: 0.5 } },
    sprinkler: { a: { name: 'Jet', cost: 90, push: 0.8, rate: 1.6 }, b: { name: 'Flood', cost: 90, flood: 0.4, multi: 6 } },
    tack:  { a: { name: 'Tack Strip', cost: 45, rate: 0.3, range: 1.4 }, b: { name: 'Steel Point', cost: 45, dmg: 2, rate: 0.6, range: 1.4, pierce: 1 } },
    pepper: { a: { name: 'Big Shake', cost: 120, cloud: 1.2, rate: 2.5 }, b: { name: 'Ghost Pepper', cost: 120, dps: 4, cloud: 0.6 } },
    mirror: { a: { name: 'Twin Mirror', cost: 80, bonus: 2 }, b: { name: 'Focus Glass', cost: 80, focus: 3 } },
    trap:  { a: { name: 'Quick Spring', cost: 90, rate: 2.5 }, b: { name: 'Bear Jaw', cost: 90, dmg: 90, rate: 4.5, hold: 1 } }
  };
  var FORK_TODAY = { pin: 'a', ink: 'a', glue: 'a', lamp: 'b', stamp: 'a', sprinkler: 'a', tack: 'a', pepper: 'a', mirror: 'a', trap: 'a' };
  var FORK_VS = { pin: ['big flyers', 'crowds'], ink: ['damage', 'slow a crowd'], glue: ['damage', 'hold'], lamp: ['flyers', 'crowds'],
    stamp: ['crowds', 'bosses'], sprinkler: ['hold a few', 'slow many'], tack: ['crowds', 'shells'], pepper: ['wide area', 'one spot'],
    mirror: ['crowds', 'one big bug'], trap: ['many snaps', 'bosses'] };
  Object.keys(FORKS).forEach(function (k) { FORKS[k].a.vs = FORK_VS[k][0]; FORKS[k].b.vs = FORK_VS[k][1]; TOWERS[k].ups[1] = FORKS[k][FORK_TODAY[k]]; });
  function sideOk(v) { return v === 'a' || v === 'b'; }
  // The upgrade a tower takes at step i; step 1 (the last) is its fork side (side: the one to price before a pick).
  function upAt(t, i, side) { if (i === 1 && FORKS[t.k]) return FORKS[t.k][sideOk(side) ? side : t.fork || FORK_TODAY[t.k]]; return TOWERS[t.k].ups[i]; }
  var ORDER = ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'tack', 'pepper', 'mirror', 'trap'];
  var DARK_CUT = 0.3, WEB_T = 3, MIRROR_MAX = 2;   // the Attic's dark: -30% range outside Lamp light; a web stops a tower 3 s
  var SELL = 0.7;

  // Bugs. sp = tiles a second. bite = lives lost if it gets out. split = what it breaks into.
  var BUGS = {
    ant:    { name: 'Ant', hp: 2, sp: 1.0, gold: 2, bite: 1 },
    mite:   { name: 'Mite', hp: 1, sp: 1.9, gold: 2, bite: 1 },
    beetle: { name: 'Beetle', hp: 5, sp: 0.8, gold: 5, bite: 2, shell: 1 },
    moth:   { name: 'Moth', hp: 3, sp: 1.3, gold: 3, bite: 1, fly: 1 },
    shade:  { name: 'Shade', hp: 3, sp: 1.2, gold: 3, bite: 1, hide: 1 },
    roach:  { name: 'Roach', hp: 5, sp: 0.9, gold: 3, bite: 2, split: ['ant', 'ant'] },
    grub:   { name: 'Grub', hp: 8, sp: 0.7, gold: 4, bite: 3, split: ['roach'] },
    nurse:  { name: 'Nurse Ant', hp: 6, sp: 0.8, gold: 5, bite: 2, heal: 1.5 },
    snail:  { name: 'Snail', hp: 26, sp: 0.55, gold: 8, bite: 4, split: ['beetle'] },
    queen:  { name: 'Queen Ant', hp: 50, sp: 0.45, gold: 25, bite: 10, boss: 1, split: ['ant', 'ant', 'ant', 'ant', 'ant', 'ant'] },
    stag:   { name: 'Stag Beetle', hp: 95, sp: 0.4, gold: 40, bite: 15, boss: 1, shell: 1, split: ['beetle', 'beetle', 'beetle'] },
    mother: { name: 'Moth Mother', hp: 130, sp: 0.5, gold: 50, bite: 15, boss: 1, fly: 1, split: ['moth', 'moth', 'moth', 'moth'] },
    hive:   { name: 'Hive Queen', hp: 400, sp: 0.33, gold: 0, bite: 20, boss: 1, heal: 3, split: ['snail', 'snail', 'nurse', 'nurse'] },
    // World 2. hop: every `hop` s it jumps HOP_D tiles on and out of any glue. leaf: its first `leaf` hits do nothing.
    // dig: every `dig` s it goes under for DIG_T s (nothing can hit it), then pops up DIG_D tiles on.
    hopper: { name: 'Hopper', hp: 4, sp: 0.9, gold: 4, bite: 1, hop: 5 },
    leaf:   { name: 'Leafcutter', hp: 5, sp: 0.85, gold: 4, bite: 1, leaf: 2 },
    mole:   { name: 'Mole Cricket', hp: 170, sp: 0.4, gold: 50, bite: 15, boss: 1, dig: 6, split: ['hopper', 'hopper'] },
    // World 3. small: takes a short cut lane where the map has one. halfGlue: feels half the glue.
    // Weevil: digs under for digFor s every `dig` s and comes up where it is (digJump 0).
    silver: { name: 'Silverfish', hp: 3, sp: 1.7, gold: 3, bite: 1, small: 1, halfGlue: 1 },
    weevil: { name: 'Weevil', hp: 7, sp: 0.7, gold: 5, bite: 2, dig: 6, digFor: 2, digJump: 0 },
    king:   { name: 'Roach King', hp: 220, sp: 0.4, gold: 60, bite: 15, boss: 1, split: ['silver', 'silver', 'silver', 'silver'] },
    // World 4. web: every `web` s it webs the `webs` nearest towers within `webR` (they stop for WEB_T s).
    spider: { name: 'Spider', hp: 6, sp: 0.8, gold: 5, bite: 1, web: 6, webs: 1, webR: 2.5 },
    wasp:   { name: 'Wasp', hp: 4, sp: 1.6, gold: 4, bite: 2, fly: 1 },
    smother: { name: 'Spider Mother', hp: 260, sp: 0.38, gold: 70, bite: 20, boss: 1, web: 6, webs: 2, webR: 3, split: ['spider', 'spider', 'spider'] }
  };
  // Small bugs take a short cut (the Garden and Desk maps have none, so nothing changes there).
  ['ant', 'mite', 'moth'].forEach(function (k) { BUGS[k].small = 1; });
  var HOP_D = 2, DIG_T = 1.5, DIG_D = 3, WATER_SLOW = 0.3, PUSH_MAX = 3;

  // Map 1 waves: [bug, count, gap seconds]; groups run one after another, 1.5 s apart.
  var W1 = [
    [['ant', 8, 1.2]],
    [['ant', 12, 0.9]],
    [['ant', 10, 0.8], ['mite', 6, 0.6]],
    [['ant', 8, 0.8], ['beetle', 4, 1.4]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['roach', 6, 1.4], ['mite', 10, 0.5]],
    [['ant', 10, 0.7], ['moth', 8, 1.0]],
    [['beetle', 6, 1.2], ['shade', 6, 1.0]],
    [['grub', 4, 2.0], ['nurse', 3, 1.5], ['ant', 12, 0.6]],
    [['beetle', 6, 1.0], ['stag', 1, 1]],
    [['roach', 10, 1.0], ['moth', 6, 0.9]],
    [['nurse', 3, 1.2], ['snail', 4, 2.5], ['mite', 12, 0.4]],
    [['shade', 10, 0.8], ['mite', 10, 0.4], ['beetle', 6, 1.0]],
    [['grub', 6, 1.6], ['moth', 10, 0.8]],
    [['moth', 8, 0.8], ['mother', 1, 1]],
    [['snail', 8, 2.0], ['nurse', 4, 1.0], ['shade', 8, 0.7]],
    [['beetle', 15, 0.8], ['shade', 8, 0.6], ['moth', 8, 0.6]],
    [['grub', 10, 1.2], ['nurse', 6, 0.9], ['moth', 10, 0.6]],
    [['snail', 6, 1.8], ['roach', 10, 0.8], ['shade', 10, 0.6], ['moth', 8, 0.6]],
    [['nurse', 4, 1.0], ['snail', 4, 2.0], ['hive', 1, 1]]
  ];
  // Map 2 (Spiral, easy to cover): more bugs, tighter gaps. Map 3 (Two Gates): bugs alternate
  // between the gates, so fewer and slower groups. Tuned with tools/bugpath-sim.js.
  var W2 = [
    [['ant', 10, 1.0]],
    [['ant', 14, 0.8]],
    [['ant', 12, 0.7], ['mite', 8, 0.5]],
    [['ant', 10, 0.7], ['beetle', 6, 1.2]],
    [['ant', 10, 0.7], ['queen', 1, 1]],
    [['roach', 8, 1.2], ['mite', 12, 0.45]],
    [['ant', 12, 0.6], ['moth', 10, 0.9]],
    [['beetle', 8, 1.0], ['shade', 8, 0.9]],
    [['grub', 5, 1.8], ['nurse', 4, 1.3], ['ant', 14, 0.5]],
    [['beetle', 8, 0.9], ['stag', 1, 1]],
    [['roach', 12, 0.9], ['moth', 8, 0.8]],
    [['nurse', 4, 1.1], ['snail', 5, 2.2], ['mite', 14, 0.35]],
    [['shade', 12, 0.7], ['mite', 12, 0.35], ['beetle', 8, 0.9]],
    [['grub', 8, 1.4], ['moth', 12, 0.7]],
    [['moth', 10, 0.7], ['mother', 1, 1]],
    [['snail', 10, 1.8], ['nurse', 5, 0.9], ['shade', 10, 0.6]],
    [['beetle', 18, 0.7], ['shade', 10, 0.5], ['moth', 10, 0.5]],
    [['grub', 12, 1.1], ['nurse', 7, 0.8], ['moth', 12, 0.5]],
    [['snail', 8, 1.6], ['roach', 12, 0.7], ['shade', 12, 0.5], ['moth', 10, 0.5]],
    [['nurse', 5, 0.9], ['snail', 5, 1.8], ['hive', 1, 1]]
  ];
  var W3 = [
    [['ant', 8, 1.2]],
    [['ant', 10, 1.0]],
    [['ant', 10, 0.9], ['mite', 6, 0.7]],
    [['ant', 8, 0.9], ['beetle', 4, 1.5]],
    [['ant', 6, 0.9], ['queen', 1, 1]],
    [['roach', 6, 1.5], ['mite', 8, 0.6]],
    [['ant', 10, 0.8], ['moth', 6, 1.1]],
    [['beetle', 5, 1.3], ['shade', 6, 1.1]],
    [['grub', 3, 2.2], ['nurse', 3, 1.6], ['ant', 10, 0.7]],
    [['beetle', 5, 1.1], ['stag', 1, 1]],
    [['roach', 8, 1.1], ['moth', 6, 1.0]],
    [['nurse', 3, 1.3], ['snail', 3, 2.6], ['mite', 10, 0.5]],
    [['shade', 8, 0.9], ['mite', 8, 0.5], ['beetle', 5, 1.1]],
    [['grub', 5, 1.7], ['moth', 8, 0.9]],
    [['moth', 6, 0.9], ['mother', 1, 1]],
    [['snail', 6, 2.1], ['nurse', 3, 1.1], ['shade', 6, 0.8]],
    [['beetle', 12, 0.9], ['shade', 6, 0.7], ['moth', 6, 0.7]],
    [['grub', 8, 1.3], ['nurse', 5, 1.0], ['moth', 8, 0.7]],
    [['snail', 5, 1.9], ['roach', 8, 0.9], ['shade', 8, 0.7], ['moth', 6, 0.7]],
    [['nurse', 3, 1.1], ['snail', 3, 2.1], ['hive', 1, 1]]
  ];

  // Stage 4 Margin: 12 waves, bosses at 5, 10 and 12 (the last wave). Stage 5 Staple Run, the World 1
  // boss map: 20 waves, two bosses at 10, 15 and 20.
  var W4 = [
    [['ant', 10, 1.0]],
    [['ant', 10, 0.8], ['mite', 8, 0.6]],
    [['beetle', 5, 1.3], ['ant', 8, 0.8]],
    [['roach', 6, 1.3], ['moth', 6, 1.0]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['shade', 8, 0.9], ['mite', 10, 0.5]],
    [['grub', 4, 1.8], ['nurse', 3, 1.4], ['moth', 8, 0.9]],
    [['snail', 4, 2.2], ['beetle', 8, 1.0]],
    [['roach', 10, 0.9], ['shade', 8, 0.8]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 6, 1.8], ['nurse', 4, 1.0], ['moth', 10, 0.7]],
    [['moth', 8, 0.8], ['mother', 1, 1]]
  ];
  // Garden stage health factors (times the world's 1.25), tuned with tools/bugpath-sim.js.
  var GH = [1, 0.97, 1, 1, 0.94];
  var W5 = W1.map(function (w, i) {
    var x = w.map(function (g) { return g.slice(); });
    if (i === 9) x.push(['queen', 1, 1]);
    if (i === 14) x.push(['stag', 1, 1]);
    if (i === 19) x.push(['mother', 1, 1]);
    return x;
  });

  // World 2 The Garden: stages 1-4 have 12 waves (bosses at 5, 10 and 12), stage 5 has 20 (the Mole Cricket last).
  // Each stage's counts are the template's times its own factor (rounded, 1 at least).
  var G12 = [
    [['ant', 10, 1.0], ['hopper', 3, 1.6]],
    [['ant', 10, 0.8], ['leaf', 4, 1.2]],
    [['mite', 10, 0.5], ['hopper', 5, 1.2]],
    [['beetle', 5, 1.3], ['leaf', 6, 1.0]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['moth', 8, 0.9], ['hopper', 6, 1.0]],
    [['shade', 8, 0.9], ['leaf', 6, 0.9]],
    [['roach', 6, 1.2], ['hopper', 8, 0.8]],
    [['grub', 4, 1.6], ['nurse', 3, 1.3], ['leaf', 8, 0.8]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['hopper', 10, 0.7], ['moth', 8, 0.7]],
    [['leaf', 8, 0.8], ['mother', 1, 1]]
  ];
  var G20 = G12.concat([
    [['snail', 6, 1.6], ['leaf', 10, 0.7]],
    [['shade', 10, 0.7], ['hopper', 10, 0.6]],
    [['moth', 10, 0.7], ['mother', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['leaf', 10, 0.6]],
    [['beetle', 14, 0.8], ['hopper', 12, 0.5]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['shade', 8, 0.6]],
    [['snail', 8, 1.5], ['leaf', 12, 0.6], ['nurse', 5, 0.9]],
    [['hopper', 10, 0.7], ['mole', 1, 1], ['nurse', 3, 1]]
  ]);
  function waves(base, k, last) {
    return base.map(function (w, i) {
      return w.map(function (g) { return BUGS[g[0]].boss ? (i === base.length - 1 && last ? [last, 1, 1] : g.slice()) : [g[0], Math.max(1, Math.round(g[1] * k)), g[2]]; });
    });
  }

  // World 3 The Kitchen: stages 1-4 have 12 waves, stage 5 has 20 (the Roach King last; stage 4 ends with him too).
  var K12 = [
    [['ant', 10, 0.9], ['silver', 6, 0.8]],
    [['silver', 10, 0.6], ['beetle', 4, 1.3]],
    [['weevil', 4, 1.5], ['ant', 10, 0.7]],
    [['mite', 10, 0.5], ['silver', 8, 0.6]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['weevil', 6, 1.2], ['moth', 8, 0.8]],
    [['roach', 6, 1.2], ['silver', 10, 0.5]],
    [['nurse', 3, 1.3], ['weevil', 6, 1.0], ['shade', 6, 0.9]],
    [['grub', 4, 1.6], ['silver', 12, 0.5]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['weevil', 8, 0.8], ['silver', 10, 0.5]],
    [['silver', 10, 0.6], ['mother', 1, 1]]
  ];
  var K20 = K12.concat([
    [['snail', 6, 1.6], ['silver', 14, 0.4]],
    [['weevil', 10, 0.8], ['shade', 8, 0.7]],
    [['moth', 10, 0.7], ['queen', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['silver', 12, 0.4]],
    [['beetle', 14, 0.8], ['weevil', 8, 0.7]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['silver', 12, 0.4]],
    [['snail', 8, 1.5], ['weevil', 10, 0.7], ['nurse', 5, 0.9]],
    [['silver', 12, 0.5], ['king', 1, 1], ['nurse', 3, 1]]
  ]);
  var KH = [0.76, 0.62, 0.85, 0.66, 0.7];
  // World 4 The Attic: stages 1-4 have 12 waves, stage 5 has 20 (the Spider Mother last; stage 4 ends with her too).
  var A12 = [
    [['ant', 10, 0.9], ['spider', 2, 2.0]],
    [['wasp', 6, 0.9], ['ant', 10, 0.7]],
    [['shade', 6, 1.0], ['spider', 3, 1.6]],
    [['beetle', 5, 1.3], ['wasp', 8, 0.7]],
    [['ant', 8, 0.8], ['queen', 1, 1]],
    [['moth', 8, 0.8], ['spider', 4, 1.3]],
    [['shade', 10, 0.8], ['wasp', 8, 0.7]],
    [['nurse', 3, 1.3], ['spider', 5, 1.1], ['roach', 6, 1.2]],
    [['grub', 4, 1.6], ['wasp', 10, 0.6], ['shade', 6, 0.8]],
    [['beetle', 8, 1.0], ['stag', 1, 1]],
    [['snail', 5, 1.8], ['spider', 6, 1.0], ['wasp', 10, 0.6]],
    [['shade', 10, 0.6], ['mother', 1, 1]]
  ];
  var A20 = A12.concat([
    [['snail', 6, 1.6], ['wasp', 12, 0.5]],
    [['spider', 8, 0.9], ['shade', 10, 0.6]],
    [['moth', 10, 0.7], ['queen', 1, 1]],
    [['grub', 8, 1.2], ['nurse', 5, 0.9], ['spider', 6, 0.9]],
    [['beetle', 14, 0.8], ['wasp', 12, 0.5]],
    [['roach', 12, 0.8], ['moth', 10, 0.6], ['shade', 12, 0.5]],
    [['snail', 8, 1.5], ['spider', 8, 0.8], ['nurse', 5, 0.9]],
    [['wasp', 12, 0.5], ['smother', 1, 1], ['nurse', 3, 1]]
  ]);
  var AH = [0.6, 0.57, 0.6, 0.6, 0.46];   // Attic stage health factors (times the world's 1.75), tuned with tools/bugpath-sim.js   // Kitchen stage health factors (times the world's 1.5), tuned with tools/bugpath-sim.js

  // Maps: one or more paths of waypoints (tile coords; off-board ends are the gates).
  // hp: the map's bug health factor on top of the wave growth.
  var MAPS = {
    1: { name: 'Switchback', hp: 1, waves: W1, about: 'Three bends from the top gate down to your store.',
         paths: [[[1, -1], [1, 3], [5, 3], [5, 6], [1, 6], [1, 9], [5, 9], [5, 11]]] },
    2: { name: 'Spiral', hp: 1.2, waves: W2, about: 'The path winds in to a store in the middle.',
         paths: [[[-1, 1], [5, 1], [5, 9], [1, 9], [1, 4], [3, 4], [3, 6]]] },
    3: { name: 'Two Gates', hp: 0.76, waves: W3, about: 'Two gates at the top. The roads meet, then run out.',
         paths: [[[1, -1], [1, 5], [3, 5], [3, 8], [7, 8]], [[5, -1], [5, 5], [3, 5], [3, 8], [7, 8]]] },
    4: { name: 'Margin', hp: 1, waves: W4, about: 'Down the margin, up the middle, out the far side. 12 waves.',
         paths: [[[0, -1], [0, 9], [3, 9], [3, 1], [6, 1], [6, 11]]] },
    5: { name: 'Staple Run', hp: 0.9, waves: W5, about: 'The boss map: two bosses come together.',
         paths: [[[3, -1], [3, 2], [1, 2], [1, 5], [5, 5], [5, 8], [3, 8], [3, 11]]] },
    // World 2 The Garden: 9 x 13, puddles (water: bugs on it walk 30% slower; no building on it), health x1.25.
    6: { name: 'Lawn', hp: 1.25 * GH[0], waves: waves(G12, 1), cols: 9, rows: 13, about: 'Grass, soil and a few puddles.',
         paths: [[[2, -1], [2, 3], [6, 3], [6, 6], [2, 6], [2, 9], [6, 9], [6, 13]]], water: [[6, 4], [2, 8], [4, 1], [0, 7], [8, 11], [7, 7]] },
    7: { name: 'Flower Bed', hp: 1.25 * GH[1], waves: waves(G12, 1.1), cols: 9, rows: 13, about: 'Round the beds and out the side.',
         paths: [[[-1, 2], [7, 2], [7, 6], [1, 6], [1, 10], [9, 10]]], water: [[4, 2], [1, 8], [3, 4], [5, 8], [8, 4], [4, 12]] },
    8: { name: 'Pond Edge', hp: 1.25 * GH[2], waves: waves(G12, 1.15), cols: 9, rows: 13, about: 'A pond in the middle: build round it.',
         paths: [[[4, -1], [4, 4], [1, 4], [1, 9], [7, 9], [7, 13]]], water: [[3, 6], [4, 6], [5, 6], [3, 7], [4, 7], [5, 7], [1, 6], [7, 11], [6, 2]] },
    9: { name: 'Hose Line', hp: 1.25 * GH[3], waves: waves(G12, 0.85, 'mole'), cols: 9, rows: 13, about: 'Two gates; the hose road joins them.',
         paths: [[[1, -1], [1, 6], [4, 6], [4, 13]], [[7, -1], [7, 6], [4, 6], [4, 13]]], water: [[4, 9], [2, 3], [6, 3], [4, 2], [1, 4]] },
    10: { name: 'Mole Hill', hp: 1.25 * GH[4], waves: waves(G20, 1), cols: 9, rows: 13, about: 'The boss map: the Mole Cricket digs up the lawn.',
         paths: [[[-1, 1], [7, 1], [7, 4], [1, 4], [1, 7], [7, 7], [7, 10], [4, 10], [4, 13]]], water: [[3, 1], [4, 7], [2, 10], [6, 5], [0, 9]] },
    // World 3 The Kitchen: 9 x 13, split squares (`split`: 2 x 2 quarters) and a short cut: `lanes[i]` is the route
    // small bugs take instead of road i, in board units (a lane point on x.25 / x.75 sits on quarter centres).
    11: { name: 'Counter', hp: 1.5 * KH[0], waves: waves(K12, 1), cols: 9, rows: 13, about: 'A short cut through the split tiles.',
          paths: [[[6, -1], [6, 3], [1, 3], [1, 7], [6, 7], [6, 13]]],
          split: [[3, 4], [4, 4], [3, 5], [4, 5], [3, 6], [4, 6]],
          lanes: [[[6.5, -0.5], [6.5, 3.5], [3.75, 3.5], [3.75, 7.5], [6.5, 7.5], [6.5, 13.5]]] },
    12: { name: 'Sink', hp: 1.5 * KH[1], waves: waves(K12, 1.05), cols: 9, rows: 13, about: 'Round the sink; small bugs cut down the middle.',
          paths: [[[-1, 2], [7, 2], [7, 10], [1, 10], [1, 13]]],
          split: [[4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [4, 8], [4, 9], [5, 5], [5, 6]],
          lanes: [[[-0.5, 2.5], [4.25, 2.5], [4.25, 10.5], [1.5, 10.5], [1.5, 13.5]]] },
    13: { name: 'Stove', hp: 1.5 * KH[2], waves: waves(K12, 1.1), cols: 9, rows: 13, about: 'Out and back round the stove.',
          paths: [[[2, -1], [2, 4], [6, 4], [6, 8], [2, 8], [2, 13]]],
          split: [[2, 5], [2, 6], [2, 7], [3, 5], [3, 6], [3, 7]],
          lanes: [[[2.5, -0.5], [2.5, 4.5], [2.75, 4.5], [2.75, 8.5], [2.5, 8.5], [2.5, 13.5]]] },
    14: { name: 'Pantry', hp: 1.5 * KH[3], waves: waves(K12, 0.9, 'king'), cols: 9, rows: 13, about: 'Shelves to the left; the King comes last.',
          paths: [[[4, -1], [4, 2], [0, 2], [0, 9], [4, 9], [4, 13]]],
          split: [[4, 3], [4, 4], [4, 5], [4, 6], [4, 7], [4, 8], [5, 4], [5, 7]],
          lanes: [[[4.5, -0.5], [4.5, 2.5], [4.25, 2.5], [4.25, 9.5], [4.5, 9.5], [4.5, 13.5]]] },
    15: { name: 'Big Kitchen', hp: 1.5 * KH[4], waves: waves(K20, 1), cols: 9, rows: 13, about: 'The boss map: two short cuts, then the Roach King.',
          paths: [[[-1, 1], [7, 1], [7, 5], [1, 5], [1, 9], [7, 9], [7, 13]]],
          split: [[4, 2], [4, 3], [4, 4], [4, 6], [4, 7], [4, 8], [3, 3], [3, 7]],
          lanes: [[[-0.5, 1.5], [4.75, 1.5], [4.75, 5.5], [4.25, 5.5], [4.25, 9.5], [7.5, 9.5], [7.5, 13.5]]] },
    // World 4 The Attic: 9 x 13, dark (`dark`: towers outside Lamp light lose 30% range and see no hidden bugs),
    // split squares and short cuts on 3 maps.
    16: { name: 'Trunk Room', hp: 1.75 * AH[0], waves: waves(A12, 1), cols: 9, rows: 13, dark: 1, about: 'Dark between the trunks: build Lamps first.',
          paths: [[[1, -1], [1, 4], [7, 4], [7, 8], [2, 8], [2, 11], [9, 11]]] },
    17: { name: 'Rafters', hp: 1.75 * AH[1], waves: waves(A12, 1.05), cols: 9, rows: 13, dark: 1, about: 'Along the beams; a short cut for small bugs.',
          paths: [[[-1, 2], [6, 2], [6, 6], [2, 6], [2, 10], [6, 10], [6, 13]]],
          split: [[3, 3], [3, 4], [3, 5], [4, 7], [4, 8], [4, 9], [5, 8]],
          lanes: [[[-0.5, 2.5], [3.25, 2.5], [3.25, 6.5], [4.25, 6.5], [4.25, 10.5], [6.5, 10.5], [6.5, 13.5]]] },
    18: { name: 'Old Rug', hp: 1.75 * AH[2], waves: waves(A12, 1.1), cols: 9, rows: 13, dark: 1, about: 'An old rug road, round and round.',
          paths: [[[4, -1], [4, 2], [1, 2], [1, 6], [7, 6], [7, 10], [4, 10], [4, 13]]] },
    19: { name: 'Chimney', hp: 1.75 * AH[3], waves: waves(A12, 0.9), cols: 9, rows: 13, dark: 1, about: 'Back and forth by the chimney, in the dark.',
          paths: [[[1, -1], [1, 3], [7, 3], [7, 6], [1, 6], [1, 9], [7, 9], [7, 13]]],
          split: [[3, 4], [4, 4], [3, 7], [4, 7]] },
    20: { name: 'Spider Loft', hp: 1.75 * AH[4], waves: waves(A20, 1), cols: 9, rows: 13, dark: 1, about: 'The boss map: webs everywhere, then the Spider Mother.',
          paths: [[[-1, 1], [7, 1], [7, 5], [1, 5], [1, 9], [7, 9], [7, 13]]],
          split: [[4, 2], [4, 3], [4, 4], [4, 6], [4, 7], [4, 8], [3, 3], [3, 7]],
          lanes: [[[-0.5, 1.5], [4.75, 1.5], [4.75, 5.5], [4.25, 5.5], [4.25, 9.5], [7.5, 9.5], [7.5, 13.5]]] }
  };
  var MAP_IDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20];
  // Worlds. Only The Desk has its stages today; the others show locked ('Coming soon').
  // A world opens with STARS_TO_OPEN stars from the world before it. mult: Crumbs and (later) bug health.
  var STARS_TO_OPEN = 10;
  var WORLDS = [
    { id: 1, name: 'The Desk', about: 'A paper sheet on a desk. The 3 maps you know, plus 2.', stages: [1, 2, 3, 4, 5], mult: 1, tags: ['7 x 11', 'classic'] },
    { id: 2, name: 'The Garden', about: 'Bigger lawns. Puddles slow bugs.', stages: [6, 7, 8, 9, 10], mult: 1.25, tags: ['9 x 13', 'Sprinkler', 'Hopper'] },
    { id: 3, name: 'The Kitchen', about: 'Floor tiles split in 4. Small towers.', stages: [11, 12, 13, 14, 15], mult: 1.5, tags: ['quarter squares', 'Tack', 'Silverfish'] },
    { id: 4, name: 'The Attic', about: 'Dark. Only lamp light shows bugs.', stages: [16, 17, 18, 19, 20], mult: 1.75, tags: ['9 x 13', 'dark', 'Spider'] }
  ];
  function worldOf(m) { for (var i = 0; i < WORLDS.length; i++) if (WORLDS[i].stages.indexOf(m) >= 0) return WORLDS[i]; return WORLDS[0]; }
  // The towers each world brings (World 1: the 5 we have). A stage takes KIT of the towers you own.
  var TOWER_WORLD = { pin: 1, ink: 1, glue: 1, lamp: 1, stamp: 1, sprinkler: 2, tack: 3, pepper: 3, mirror: 4, trap: 4 };
  var KIT = 6;
  var HP_STEP = 0.05; // bug health grows 5% a wave (bosses too)

  function waveBonus(w) { return 25 + 5 * w; } // w = 1-based wave just cleared

  // ---- the tower tree (bug-path-2 README section 3). Pick-pairs: buy a row (rows open top to bottom), then
  // pick side a or b; swapping is free between runs. Each box helps one tower (Common: the run). Crumbs pay.
  // v = the box's number. save.tree = { 'branch:row': 'a' | 'b' }; a row is bought when its key is there.
  var ROW_COST = [10, 20, 30, 40], RESPEC = 0.7;
  var TREE = {
    common: { name: 'Common', rows: [
      [{ id: 'startGold', name: 'Start gold', text: '+10 start gold', v: 10 }, { id: 'startLives', name: 'Lives', text: '+1 life', v: 1 }],
      [{ id: 'waveGold', name: 'Wave gold', text: 'Each wave held pays 2 more', v: 2 }, { id: 'sell85', name: 'Sell back', text: 'Towers sell for 75%', v: 0.75 }],
      [{ id: 'freePin', name: 'First Pin', text: 'Your first Pin costs 25 less', v: 25 }, { id: 'bossLife', name: 'Boss life', text: 'A boss kill gives 1 life', v: 1 }],
      [{ id: 'killGold', name: 'Kill gold', text: '+5% gold from kills', v: 0.05 }, { id: 'freeUp', name: 'First upgrade', text: 'Your first upgrade costs 25 less', v: 25 }]] },
    pin: { name: 'Pin', rows: [
      [{ id: 'pinRange', name: 'Long Pin', text: 'Range +0.1', v: 0.1 }, { id: 'pinCost', name: 'Cheap Pin', text: 'Costs 5 less', v: 5 }],
      [{ id: 'pinDouble', name: 'Double', text: 'Every 8th shot hits twice', v: 8 }, { id: 'pinShell', name: 'Shell Pin', text: 'Triple Shot needles hit shells for 1', v: 1, fork: 'b' }],
      [{ id: 'pinSee', name: 'Quick Eye', text: 'Quick Pins see hidden bugs' }, { id: 'pinAir', name: 'Sky Pin', text: '+0.5 hit on flyers', v: 0.5, fork: 'a' }]] },
    ink: { name: 'Ink Pot', rows: [
      [{ id: 'inkSplash', name: 'Wide Blot', text: 'Splash +0.1', v: 0.1 }, { id: 'inkCost', name: 'Cheap Ink', text: 'Costs 5 less', v: 5 }],
      [{ id: 'inkSlow', name: 'Sticky Ink', text: 'Ink slows 10% for 0.5 s', v: 0.1, fork: 'b' }, { id: 'inkHit', name: 'Dark Ink', text: '+0.5 hit', v: 0.5, fork: 'a' }],
      [{ id: 'inkAir', name: 'High Blot', text: 'Every 8th blot hits flyers', v: 8 }, { id: 'inkBrittle', name: 'Soft Shell', text: 'Inked shells take +25% for 2 s', v: 0.25 }]] },
    glue: { name: 'Glue', rows: [
      [{ id: 'glueLong', name: 'Long Glue', text: 'Sticks 0.25 s longer', v: 0.25 }, { id: 'glueMulti', name: 'Wide Glue', text: '+1 bug', v: 1 }],
      [{ id: 'glueBoss', name: 'Boss Glue', text: 'Bosses feel full glue and stop the full 0.6 s', fork: 'b' }, { id: 'glueAcid', name: 'Early Acid', text: 'Acid at level 2 (0.5 a second)', v: 0.5, fork: 'a' }],
      [{ id: 'gluePin', name: 'Pinned', text: 'Stuck bugs take +0.5 from Pins', v: 0.5 }, { id: 'glueRange', name: 'Long Squirt', text: 'Range +0.2', v: 0.2 }]] },
    lamp: { name: 'Lamp', rows: [
      [{ id: 'lampRange', name: 'Wide Light', text: 'Range +0.15', v: 0.15 }, { id: 'lampChain', name: 'Long Arc', text: '+1 jump', v: 1 }],
      [{ id: 'lampSee', name: 'Bright Eye', text: 'Light +0.5 for seeing', v: 0.5 }, { id: 'lampAir', name: 'Moth Zap', text: '+0.5 hit on flyers', v: 0.5, fork: 'a' }],
      [{ id: 'lampStun', name: 'Stun', text: 'Every 4th spark stuns 0.15 s', v: 0.15 }, { id: 'lampArc', name: 'Cheap Arc', text: 'Bright Arc costs 15 less', v: 15, fork: 'b' }]] },
    stamp: { name: 'Stamp', rows: [
      [{ id: 'stampHit', name: 'Hard Stamp', text: '+1 hit', v: 1 }, { id: 'stampCost', name: 'Cheap Stamp', text: 'Costs 10 less', v: 10 }],
      [{ id: 'stampBoss', name: 'Boss Stamp', text: '+20% on bosses', v: 0.2, fork: 'b' }, { id: 'stampFast', name: 'Quick Stamp', text: '0.1 s faster', v: 0.1 }],
      [{ id: 'stampSlow', name: 'Dent', text: 'Stamped bugs slow 15% for 0.5 s', v: 0.15 }, { id: 'stampQuake', name: 'Small Quake', text: 'A small Quake (0.4) at level 2', v: 0.4, fork: 'a' }]] }
  };
  TREE.sprinkler = { name: 'Sprinkler', rows: [
      [{ id: 'sprRange', name: 'Wide Hose', text: 'Range +0.2', v: 0.2 }, { id: 'sprCost', name: 'Cheap Hose', text: 'Costs 10 less', v: 10 }],
      [{ id: 'sprPush', name: 'Hard Jet', text: 'Pushes 0.2 further', v: 0.2, fork: 'a' }, { id: 'sprMulti', name: 'Fan Spray', text: '+1 bug', v: 1 }],
      [{ id: 'sprSoak', name: 'Soak', text: 'Pushed bugs slow 20% for 1 s', v: 0.2, fork: 'b' }, { id: 'sprFast', name: 'Quick Spray', text: '0.3 s faster', v: 0.3 }]] };
  TREE.tack = { name: 'Tack', rows: [
      [{ id: 'tackRange', name: 'Long Tack', text: 'Range +0.2', v: 0.2 }, { id: 'tackCost', name: 'Cheap Tack', text: 'Costs 5 less', v: 5 }],
      [{ id: 'tackFast', name: 'Quick Tack', text: '0.05 s faster', v: 0.05, fork: 'a' }, { id: 'tackAir', name: 'Sky Tack', text: 'Tacks hit flyers' }],
      [{ id: 'tackHit', name: 'Steel Tack', text: '+0.5 hit', v: 0.5, fork: 'b' }, { id: 'tackShell', name: 'Shell Tack', text: 'Tacks hit shells for 1', v: 1 }]] };
  TREE.pepper = { name: 'Pepper Shaker', rows: [
      [{ id: 'pepLong', name: 'Long Cloud', text: 'The cloud lasts 1 s more', v: 1 }, { id: 'pepCost', name: 'Cheap Pepper', text: 'Costs 15 less', v: 15 }],
      [{ id: 'pepWide', name: 'Wide Cloud', text: 'Cloud +0.2', v: 0.2, fork: 'a' }, { id: 'pepHot', name: 'Hot Cloud', text: '+0.5 a second', v: 0.5, fork: 'b' }],
      [{ id: 'pepSlow', name: 'Sneeze', text: 'Bugs in the cloud walk 15% slower', v: 0.15 }, { id: 'pepFast', name: 'Quick Shake', text: '0.4 s faster', v: 0.4 }]] };
  TREE.mirror = { name: 'Mirror', rows: [
      [{ id: 'mirReach', name: 'Wide Glass', text: 'Catches sparks 0.3 further', v: 0.3 }, { id: 'mirCost', name: 'Cheap Glass', text: 'Costs 10 less', v: 10 }],
      [{ id: 'mirRange', name: 'Long Bounce', text: 'Bounce range +0.3', v: 0.3 }, { id: 'mirLit', name: 'Lit Glass', text: 'A Mirror lights its square like a small Lamp (1.0)', v: 1.0 }],
      [{ id: 'mirHit', name: 'Bright Bounce', text: 'Bounced sparks +0.5 hit (x3 with Focus Glass)', v: 0.5, fork: 'b' }, { id: 'mirChain', name: 'Long Bounce Arc', text: 'Bounced sparks +1 jump', v: 1, fork: 'a' }]] };
  TREE.trap = { name: 'Snap Trap', rows: [
      [{ id: 'trapHit', name: 'Hard Snap', text: '+5 hit', v: 5 }, { id: 'trapCost', name: 'Cheap Trap', text: 'Costs 10 less', v: 10 }],
      [{ id: 'trapFast', name: 'Quick Reset', text: 'Resets 0.5 s faster', v: 0.5, fork: 'a' }, { id: 'trapBoss', name: 'Bear Trap', text: '+50% on bosses', v: 0.5, fork: 'b' }],
      [{ id: 'trapStun', name: 'Stuck Foot', text: 'A snapped bug stops 0.5 s', v: 0.5 }, { id: 'trapWeb', name: 'Clean Spring', text: 'Webs do not stop a trap' }]] };
  var BRANCHES = ['common', 'pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'tack', 'pepper', 'mirror', 'trap'];
  function treeKey(br, row) { return br + ':' + row; }
  // The run's boxes: { id: v } for every bought row's picked side.
  function treeMods(tree) {
    var m = {};
    if (!tree) return m;
    BRANCHES.forEach(function (br) { TREE[br].rows.forEach(function (row, i) {
      var side = tree[treeKey(br, i)]; if (side !== 'a' && side !== 'b') return;
      var box = row[side === 'a' ? 0 : 1]; m[box.id] = box.v == null ? 1 : box.v;
    }); });
    return m;
  }
  function treeSpent(tree) {
    var n = 0;
    BRANCHES.forEach(function (br) { TREE[br].rows.forEach(function (row, i) { if (tree && tree[treeKey(br, i)]) n += ROW_COST[i]; }); });
    return n;
  }
  function canBuyRow(save, br, row) {
    return !!(TREE[br] && TREE[br].rows[row]) && !save.tree[treeKey(br, row)] && (row === 0 || !!save.tree[treeKey(br, row - 1)]) && save.crumbs >= ROW_COST[row];
  }
  function buyRow(save, br, row, side) {
    if (!canBuyRow(save, br, row)) return false;
    save.crumbs -= ROW_COST[row]; save.tree[treeKey(br, row)] = side === 'b' ? 'b' : 'a'; return true;
  }
  function pickSide(save, br, row, side) {
    var k = treeKey(br, row); if (!save.tree[k] || (side !== 'a' && side !== 'b')) return false;
    save.tree[k] = side; return true;
  }
  // Respec: every row back, 70% of the Crumbs spent (rounded down).
  function respec(save) { var back = Math.floor(treeSpent(save.tree) * RESPEC); save.crumbs += back; save.tree = {}; return back; }

  // Stars of a stage best: won 1, won with 10+ lives 2, with all 20 lives (or more) 3.
  function starsOf(b) { return !b || !b.won ? 0 : b.lives >= LIVES ? 3 : b.lives >= 10 ? 2 : 1; }
  function worldStars(save, w) { return w.stages.reduce(function (n, m) { return n + starsOf(save.best[m]); }, 0); }
  // A world opens when it has stages and the world before it has 10 stars.
  function worldOpen(save, wid) {
    var i = wid - 1, w = WORLDS[i];
    if (!w || !w.stages.length) return false;
    return i === 0 || worldStars(save, WORLDS[i - 1]) >= STARS_TO_OPEN;
  }
  // Crumbs for a run, win or lose: 1 a wave held, +10 for a win, times the world.
  function heldWaves(s) { return s.won ? s.waves : Math.max(0, s.wave - (s.over || s.running ? 1 : 0)); }
  function crumbsOf(s) { return Math.round((heldWaves(s) + (s.won ? 10 : 0)) * worldOf(s.map).mult); }
  // The towers you own (their world is open), and a stage's kit: KIT of them (all when you own KIT or fewer).
  function owned(save) { return ORDER.filter(function (k) { return worldOpen(save, TOWER_WORLD[k] || 1); }); }
  // Required towers (v1.101.0, forks section 5): a world's own towers always come and sit first in the kit.
  var REQUIRED = { 1: [], 2: ['sprinkler'], 3: ['tack', 'pepper'], 4: ['lamp', 'mirror'] };
  function required(wid, own) { return (REQUIRED[wid] || []).filter(function (k) { return !own || own.indexOf(k) >= 0; }); }
  // wid: the stage's world (its required towers go first; extra picks drop off the end).
  function kitOf(own, pick, wid) {
    var req = required(wid, own);
    if (own.length <= KIT) return own.slice();   // no pick: all come, in their order
    var rest = own.filter(function (x) { return req.indexOf(x) < 0; });
    var k = Array.isArray(pick) ? rest.filter(function (x) { return pick.indexOf(x) >= 0; }) : [];
    if (!Array.isArray(pick) || (!req.length && !k.length)) k = rest;
    return req.concat(k).slice(0, KIT);
  }

  // ---- geometry
  function buildPath(wps, cols, rows) {
    cols = cols || COLS; rows = rows || ROWS;
    var pts = wps.map(function (p) { return [p[0] + 0.5, p[1] + 0.5]; });
    var seg = [], len = 0, tiles = {};
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      seg.push({ a: a, b: b, at: len, l: l }); len += l;
      var dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
      for (var k = 0; k <= l; k++) {
        var c = Math.floor(a[0] + dx * k), r = Math.floor(a[1] + dy * k);
        if (c >= 0 && c < cols && r >= 0 && r < rows) tiles[c + ',' + r] = 1;
      }
    }
    return { seg: seg, len: len, tiles: tiles };
  }
  // A short cut lane, in board units: its quarters on split squares ('c,r,q', q = 0 top left, 1 top right,
  // 2 bottom left, 3 bottom right) are path, the rest of a split square is free for small towers.
  function buildLane(pts, split) {
    var seg = [], len = 0, quarters = {};
    for (var i = 0; i + 1 < pts.length; i++) {
      var a = pts[i], b = pts[i + 1], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]);
      seg.push({ a: a, b: b, at: len, l: l }); len += l;
      for (var k = 0; k <= l * 8; k++) {
        var x = a[0] + (b[0] - a[0]) * k / (l * 8 || 1), y = a[1] + (b[1] - a[1]) * k / (l * 8 || 1), c = Math.floor(x), r = Math.floor(y);
        if (split[c + ',' + r]) quarters[c + ',' + r + ',' + ((x - c >= 0.5 ? 1 : 0) + (y - r >= 0.5 ? 2 : 0))] = 1;
      }
    }
    return { seg: seg, len: len, tiles: {}, quarters: quarters, lane: 1 };
  }
  function quarterXY(c, r, q) { return [c + (q & 1 ? 0.75 : 0.25), r + (q & 2 ? 0.75 : 0.25)]; }
  function towerPos(t) { return t.q == null ? [t.c + 0.5, t.r + 0.5] : quarterXY(t.c, t.r, t.q); }
  function posAt(path, d) {
    for (var i = 0; i < path.seg.length; i++) {
      var s = path.seg[i];
      if (d <= s.at + s.l || i === path.seg.length - 1) {
        var t = Math.max(0, Math.min(1, (d - s.at) / s.l));
        return [s.a[0] + (s.b[0] - s.a[0]) * t, s.a[1] + (s.b[1] - s.a[1]) * t];
      }
    }
  }
  function dist(a, b) { var x = a[0] - b[0], y = a[1] - b[1]; return Math.sqrt(x * x + y * y); }

  // ---- game
  function newGame(mapId, opts) {
    opts = opts || {};
    var m = MAPS[mapId], cols = m.cols || COLS, rows = m.rows || ROWS, tiles = {}, water = {};
    var paths = m.paths.map(function (p) { return buildPath(p, cols, rows); });
    (m.water || []).forEach(function (q) { water[q[0] + ',' + q[1]] = 1; });
    var split = {}, laneQ = {}, lanes = [];
    (m.split || []).forEach(function (q) { split[q[0] + ',' + q[1]] = 1; });
    (m.lanes || []).forEach(function (L, i) { if (!L) return; var lp = buildLane(L, split); lp.road = i; lanes[i] = paths.length; paths.push(lp); for (var k in lp.quarters) laneQ[k] = 1; });
    paths.forEach(function (p) { for (var k in p.tiles) tiles[k] = 1; });
    var tree = {}, x; for (x in (opts.tree || {})) tree[x] = opts.tree[x];
    var mods = treeMods(tree);
    return { map: mapId, dark: !!m.dark, paths: paths, pathTiles: tiles, water: water, split: split, laneQ: laneQ, lanes: lanes, roads: m.paths.length, cols: cols, rows: rows, waves: opts.waves || m.waves.length,
             gold: opts.gold != null ? opts.gold : GOLD + (mods.startGold || 0), lives: opts.lives != null ? opts.lives : LIVES + (mods.startLives || 0),
             wave: 0, running: false, over: false, won: false, time: 0, waveTime: 0,
             towers: [], bugs: [], queue: [], fx: [], nextId: 1, leaked: 0, kills: 0,
             tree: tree, mods: mods, kit: Array.isArray(opts.kit) ? opts.kit.slice() : ORDER.slice(0, KIT),
             pinFree: mods.freePin ? 1 : 0, upFree: mods.freeUp ? 1 : 0, killAcc: 0 };
  }
  // A tower's stats: its base, its upgrades, then the run's tree boxes for its kind (t.mods).
  function stats(t) {
    var base = TOWERS[t.k], s = {}, m = t.mods || {};
    for (var k in base) if (k !== 'ups') s[k] = base[k];
    for (var i = 0; i < t.lvl; i++) { var uu = upAt(t, i); for (var j in uu) if (j !== 'name' && j !== 'cost') s[j] = uu[j]; }
    if (t.k === 'pin') { if (m.pinRange) s.range += m.pinRange; if (m.pinSee && t.lvl >= 1) s.see = 1; }
    else if (t.k === 'ink') { if (m.inkSplash) s.splash += m.inkSplash; if (m.inkHit) s.dmg += m.inkHit; }
    else if (t.k === 'glue') {
      if (m.glueLong) s.slowT += m.glueLong; if (m.glueMulti) s.multi += m.glueMulti; if (m.glueRange) s.range += m.glueRange;
      if (m.glueAcid && t.lvl >= 1) s.acid = Math.max(s.acid || 0, m.glueAcid);
    } else if (t.k === 'lamp') { if (m.lampRange) s.range += m.lampRange; if (m.lampChain) s.chain += m.lampChain; }
    else if (t.k === 'tack') {
      if (m.tackRange) s.range += m.tackRange; if (m.tackHit) s.dmg += m.tackHit; if (m.tackAir) s.air = 1;
      if (m.tackFast) s.rate = Math.round((s.rate - m.tackFast) * 100) / 100;
    } else if (t.k === 'pepper') {
      if (m.pepLong) s.last += m.pepLong; if (m.pepWide) s.cloud += m.pepWide; if (m.pepHot) s.dps += m.pepHot;
      if (m.pepFast) s.rate = Math.round((s.rate - m.pepFast) * 100) / 100;
    } else if (t.k === 'mirror') {
      if (m.mirReach) s.reach += m.mirReach; if (m.mirRange) s.range += m.mirRange;
    } else if (t.k === 'trap') {
      if (m.trapHit) s.dmg += m.trapHit; if (m.trapFast) s.rate = Math.round((s.rate - m.trapFast) * 100) / 100;
    } else if (t.k === 'sprinkler') {
      if (m.sprRange) s.range += m.sprRange; if (m.sprPush) s.push += m.sprPush; if (m.sprMulti) s.multi += m.sprMulti;
      if (m.sprFast) s.rate = Math.round((s.rate - m.sprFast) * 100) / 100;
    } else if (t.k === 'stamp') {
      if (m.stampHit) s.dmg += m.stampHit; if (m.stampFast) s.rate = Math.round((s.rate - m.stampFast) * 100) / 100;
      if (m.stampQuake && t.lvl >= 1 && !s.splash) s.splash = m.stampQuake;
    }
    return s;
  }
  // What a tower costs in this run (tree discounts; the first Pin free with that box).
  function costOf(s, k) {
    var m = s.mods || {}, c = TOWERS[k].cost;
    if (k === 'pin' && s.pinFree) c -= m.freePin;
    c -= (k === 'pin' && m.pinCost) || (k === 'ink' && m.inkCost) || (k === 'stamp' && m.stampCost) || (k === 'sprinkler' && m.sprCost) || (k === 'tack' && m.tackCost) || (k === 'pepper' && m.pepCost) || (k === 'mirror' && m.mirCost) || (k === 'trap' && m.trapCost) || 0;
    return c;
  }
  // The tower on a square (any quarter of it when q is left out), or on one quarter.
  function towerAt(s, c, r, q) {
    for (var i = 0; i < s.towers.length; i++) { var t = s.towers[i]; if (t.c === c && t.r === r && (q == null || t.q == null || t.q === q)) return t; }
    return null;
  }
  // Not on the path, not on water (a puddle), not on a tower, inside the map's grid. A split square takes no
  // whole tower; its free quarters (not short cut lane) take small towers, one each (q 0-3).
  function canBuild(s, c, r, q, k) {
    var key = c + ',' + r, cols = s.cols || COLS, rows = s.rows || ROWS;
    if (k && TOWERS[k].road) return q == null && c >= 0 && c < cols && r >= 0 && r < rows && !!s.pathTiles[key] && !(s.water && s.water[key]) && !(s.split && s.split[key]) && !towerAt(s, c, r);
    if (!(c >= 0 && c < cols && r >= 0 && r < rows) || s.pathTiles[key] || (s.water && s.water[key])) return false;
    if (q == null) return !(s.split && s.split[key]) && !towerAt(s, c, r);
    return !!(s.split && s.split[key]) && q >= 0 && q <= 3 && !s.laneQ[key + ',' + q] && !towerAt(s, c, r, q) && (!k || !!TOWERS[k].small);
  }
  function onWater(s, b) { return !!(s.water && s.water[Math.floor(b.pos[0]) + ',' + Math.floor(b.pos[1])]); }
  function inKit(s, k) { return !s.kit || s.kit.indexOf(k) >= 0; }
  // A tower built between waves is fresh: it sells for all its gold until the next wave starts.
  function build(s, k, c, r, q) {
    if (!TOWERS[k] || !inKit(s, k)) return null;
    var cost = costOf(s, k);
    if (s.over || !canBuild(s, c, r, q, k) || s.gold < cost) return null;
    s.gold -= cost;
    if (k === 'pin' && s.pinFree) s.pinFree = 0;
    var t = { k: k, c: c, r: r, lvl: 0, cd: 0, spent: cost, id: s.nextId++, fresh: !s.running, mods: s.mods, n: 0 };
    if (q != null) t.q = q;
    s.towers.push(t); return t;
  }
  // The next upgrade's price; with s, the run's free upgrade counts (0).
  // side: at level 2, the fork side to price (none: the tower's side, or its 'today' side).
  function upCost(t, s, side) {
    var u = upAt(t, t.lvl, side); if (!u) return null;
    var sd = side || t.fork || FORK_TODAY[t.k];
    return u.cost - (t.k === 'lamp' && t.lvl === 1 && sd === 'b' && t.mods && t.mods.lampArc || 0) - (s && s.upFree ? s.mods.freeUp : 0);
  }
  // The last upgrade takes a side ('a' | 'b'; none: the 'today' side). It is kept: sell to choose again.
  function upgrade(s, t, side) {
    var sd = t.lvl === 1 ? (sideOk(side) ? side : FORK_TODAY[t.k]) : null;
    var c = upCost(t, s, sd);
    if (s.over || c == null || s.gold < c) return false;
    s.upFree = 0;
    if (sd) t.fork = sd;
    s.gold -= c; t.spent += c; t.lvl++; return true;
  }
  function sellValue(t) { return t.fresh ? t.spent : Math.floor(t.spent * ((t.mods && t.mods.sell85) || SELL)); }
  function sell(s, t) { var i = s.towers.indexOf(t); if (i < 0 || s.over) return 0; s.towers.splice(i, 1); var v = sellValue(t); s.gold += v; return v; }

  function startWave(s) {
    if (s.running || s.over || s.wave >= s.waves) return false;
    s.wave++; s.running = true; s.waveTime = 0;
    s.towers.forEach(function (t) { t.fresh = false; });
    var m = MAPS[s.map], at = 0, groups = m.waves[s.wave - 1], scale = m.hp * (1 + HP_STEP * (s.wave - 1)), np = s.roads || s.paths.length, n = 0;
    groups.forEach(function (g) {
      for (var i = 0; i < g[1]; i++) {
        var road = n++ % np, lane = BUGS[g[0]].small && s.lanes ? s.lanes[road] : null;
        s.queue.push({ t: g[0], at: at, scale: scale, path: lane != null ? lane : road }); at += g[2];
      }
      at += 1.5;
    });
    return true;
  }
  function addBug(s, type, d, scale, path) {
    var b = BUGS[type], hp = Math.round(b.hp * scale * 10) / 10;
    var bug = { id: s.nextId++, t: type, hp: hp, max: hp, d: d, path: path, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: scale, stunT: 0, brT: 0 };
    if (b.hop) bug.hopT = b.hop;
    if (b.leaf) bug.leaf = b.leaf;
    if (b.dig) { bug.digT = b.dig; bug.under = 0; }
    bug.pos = posAt(s.paths[path], Math.max(0, d));
    s.bugs.push(bug); return bug;
  }

  // The Attic's dark: a square is lit inside any Lamp's range (and, with Lit Glass, 1.0 round a Mirror).
  function litAt(s, p) {
    if (s.lampsNow) { for (var j = 0; j < s.lampsNow.length; j++) if (dist(p, s.lampsNow[j][0]) <= s.lampsNow[j][1]) return true; return false; }
    for (var i = 0; i < s.towers.length; i++) {
      var t = s.towers[i];
      if (t.k === 'lamp' && dist(p, towerPos(t)) <= stats(t).range) return true;
      if (t.k === 'mirror' && s.mods && s.mods.mirLit && dist(p, towerPos(t)) <= s.mods.mirLit) return true;
    }
    return false;
  }
  function lit(s, t) { return !s.dark || t.k === 'lamp' || litAt(s, towerPos(t)); }
  // A tower's stats in this run: in the dark, outside Lamp light, 30% less range and no sight of hidden bugs.
  function runStats(s, t) {
    var st = stats(t);
    if (s.dark && !lit(s, t)) { st.range = Math.round(st.range * (1 - DARK_CUT) * 100) / 100; st.see = 0; st.dark = 1; }
    return st;
  }
  // A hidden bug is seen by a tower that sees (Lamp, a level 3 Pin), or inside any Lamp's light.
  function seen(s, bug, see) {
    if (!BUGS[bug.t].hide || see) return true;
    for (var i = 0; i < s.towers.length; i++) {
      var t = s.towers[i]; if (t.k !== 'lamp') continue;
      if (dist(bug.pos, towerPos(t)) <= stats(t).range + ((s.mods && s.mods.lampSee) || 0)) return true;
    }
    return false;
  }
  // A tree box's slow (Sticky Ink, Dent): it never weakens a stronger slow already on the bug.
  function slowBy(b, f, t) { if (b.slowT > 0 && b.slowF > f) return; b.slowF = f; b.slowT = Math.max(b.slowT, t); }
  function hit(s, bug, dmg, kind, lvl, small, pierce, fork) {
    if (dmg <= 0 || bug.hp <= 0) return 0;
    var B = BUGS[bug.t], m = s.mods || {};
    if (bug.under > 0) return 0;                                    // a digging Mole Cricket
    if (bug.leaf > 0) { bug.leaf--; s.fx.push({ k: 'leaf', x: bug.pos[0], y: bug.pos[1], t: 0.35, left: bug.leaf }); return 0; }
    if (kind === 'point') {
      if (m.pinAir && B.fly && !small) dmg += m.pinAir;
      if (m.gluePin && bug.slowT > 0 && !small) dmg += m.gluePin;
      if (B.shell && pierce) dmg *= pierce;
      if (B.shell && !pierce) {
        if (!(m.pinShell && lvl >= 2 && fork === 'b' && !small) && !(m.tackShell && small)) { s.fx.push({ k: 'clink', x: bug.pos[0], y: bug.pos[1], t: 0.3 }); return 0; }
        dmg = small ? m.tackShell : m.pinShell;
      }
    }
    if (kind === 'spark' && m.lampAir && B.fly) dmg += m.lampAir;
    if (kind === 'crush' && m.stampBoss && B.boss) dmg = Math.round(dmg * (1 + m.stampBoss));
    if (bug.brT > 0 && B.shell) dmg *= 1 + m.inkBrittle;
    bug.hp -= dmg; return dmg;
  }

  // One step of dt seconds. Returns nothing; the UI reads s (wave end: running goes false).
  function step(s, dt) {
    if (s.over) return;
    s.time += dt;
    for (var f = s.fx.length - 1; f >= 0; f--) { s.fx[f].t -= dt; if (s.fx[f].t <= 0) s.fx.splice(f, 1); }
    if (!s.running) return;
    s.waveTime += dt;
    // spawn
    while (s.queue.length && s.queue[0].at <= s.waveTime) { var q = s.queue.shift(); addBug(s, q.t, 0, q.scale, q.path); }
    s.lures = []; s.towers.forEach(function (t) { if (t.k === 'lamp' && t.fork === 'a' && t.lvl >= 2 && !(t.webT > 0)) { var ls = runStats(s, t); s.lures.push([towerPos(t), ls.range, ls.lure]); } });
    // move, acid, leak
    for (var i = s.bugs.length - 1; i >= 0; i--) {
      var b = s.bugs[i], B = BUGS[b.t];
      var sf = b.slowT > 0 ? ((B.boss && !(s.mods && s.mods.glueBoss)) || B.halfGlue ? b.slowF / 2 : b.slowF) : 0; // bosses (and Silverfish) feel half the glue
      var sp = b.stunT > 0 ? 0 : B.sp * (1 - sf);
      if (!B.fly && s.water && onWater(s, b)) sp *= 1 - WATER_SLOW;  // a puddle
      if (B.fly && s.lures) for (var li = 0; li < s.lures.length; li++) if (dist(b.pos, s.lures[li][0]) <= s.lures[li][1]) { sp *= 1 - s.lures[li][2] * (B.boss ? 0.5 : 1); break; }
      if (b.slowT > 0) b.slowT -= dt;
      if (b.stunT > 0) b.stunT -= dt;
      if (b.brT > 0) b.brT -= dt;
      if (b.acidT > 0) { b.acidT -= dt; b.hp -= b.acid * dt; }
      b.d += sp * dt;
      if (B.hop && b.stunT <= 0) {                                    // Hopper: a jump, out of any glue
        b.hopT -= dt;
        if (b.hopT <= 0) {
          var hp0 = b.pos; b.hopT = B.hop; b.d += HOP_D; b.slowT = 0;
          var hp1 = posAt(s.paths[b.path], Math.min(s.paths[b.path].len, b.d));
          s.fx.push({ k: 'hop', x: hp0[0], y: hp0[1], tx: hp1[0], ty: hp1[1], t: 0.4 });
        }
      }
      if (B.dig) {                                                    // Mole Cricket (up 3 on), Weevil (up where it is)
        if (b.under > 0) {
          b.under -= dt;
          if (b.under <= 0) { b.d += B.digJump != null ? B.digJump : DIG_D; var up = posAt(s.paths[b.path], Math.min(s.paths[b.path].len, b.d)); s.fx.push({ k: 'popup', x: up[0], y: up[1], t: 0.5, boss: B.boss }); }
        } else if ((b.digT -= dt) <= 0) { b.digT = B.dig; b.under = B.digFor || DIG_T; s.fx.push({ k: 'dig', x: b.pos[0], y: b.pos[1], t: 0.5, boss: B.boss }); }
      }
      var p = s.paths[b.path];
      if (b.d >= p.len) { s.lives -= B.bite; s.leaked += B.bite; s.bugs.splice(i, 1); s.fx.push({ k: 'bite', t: 0.5 }); continue; }
      b.pos = posAt(p, Math.max(0, b.d));
    }
    // webs: a Spider (and the Spider Mother) webs its nearest towers every `web` s; they stop for WEB_T s
    s.bugs.forEach(function (b) {
      var B = BUGS[b.t]; if (!B.web || b.hp <= 0 || b.under > 0) return;
      b.webT = (b.webT == null ? B.web * 0.5 : b.webT) - dt;
      if (b.webT > 0) return;
      b.webT = B.web;
      var near = s.towers.filter(function (t) { return !(t.webT > 0) && dist(b.pos, towerPos(t)) <= B.webR; })
        .sort(function (a, c) { return dist(b.pos, towerPos(a)) - dist(b.pos, towerPos(c)); }).slice(0, B.webs);
      near.forEach(function (t) { t.webT = WEB_T; var tq = towerPos(t); s.fx.push({ k: 'web', x: tq[0], y: tq[1], fx: b.pos[0], fy: b.pos[1], t: 0.5 }); });
    });
    // pepper clouds: dps to ground bugs inside (not under ground), and no healing there
    if (s.clouds && s.clouds.length) {
      for (var ci = s.clouds.length - 1; ci >= 0; ci--) { var cl = s.clouds[ci]; cl.t -= dt; if (cl.t <= 0) s.clouds.splice(ci, 1); }
      s.bugs.forEach(function (b) {
        b.peppered = false;
        if (BUGS[b.t].fly || b.under > 0 || b.hp <= 0) return;
        var hot = 0; for (var cj = 0; cj < s.clouds.length; cj++) { var c2 = s.clouds[cj]; if (dist(b.pos, [c2.x, c2.y]) <= c2.r) { if (c2.slow) slowBy(b, c2.slow, 0.2); if (c2.dps > 0 && !hot) { hot = 1; b.hp -= c2.dps * dt; b.peppered = true; } } }
      });
    } else s.bugs.forEach(function (b) { b.peppered = false; });
    // healers (not inside a pepper cloud, and they mend no bug inside one)
    s.bugs.forEach(function (h) {
      var H = BUGS[h.t]; if (!H.heal || h.hp <= 0 || h.peppered) return;
      s.bugs.forEach(function (o) { if (o !== h && o.hp > 0 && !o.peppered && dist(o.pos, h.pos) <= 1.2) o.hp = Math.min(o.max, o.hp + H.heal * dt); });
    });
    // towers (in the dark: this step's lights, worked out once)
    s.lampsNow = null;
    if (s.dark) {
      var L0 = [];
      s.towers.forEach(function (t) {
        if (t.k === 'lamp') L0.push([towerPos(t), stats(t).range]);
        else if (t.k === 'mirror' && s.mods && s.mods.mirLit) L0.push([towerPos(t), s.mods.mirLit]);
      });
      s.lampsNow = L0;
    }
    s.towers.forEach(function (t) {
      if (t.fire > 0) t.fire -= dt;
      if (t.webT > 0 && !(t.k === 'trap' && s.mods && s.mods.trapWeb)) { t.webT -= dt; return; }   // webbed: it stops
      if (t.webT > 0) t.webT -= dt;
      if (t.k === 'mirror') return;                                  // a Mirror only bounces Lamp sparks
      t.cd -= dt; if (t.cd > 0) return;
      var st = runStats(s, t), tp = towerPos(t), M = s.mods || {};
      var air = st.air || (st.kind === 'blast' && M.inkAir && (t.n + 1) % M.inkAir === 0);
      var cands = s.bugs.filter(function (b) {
        var B = BUGS[b.t];
        return b.hp > 0 && b.d >= 0 && !(b.under > 0) && (!B.fly || air) && dist(b.pos, tp) <= st.range && seen(s, b, st.see);
      });
      if (!cands.length) return;
      cands.sort(function (a, b) { return b.d - a.d; }); // first along the path
      if (st.lure) cands.sort(function (a, b) { return (BUGS[b.t].fly ? 1 : 0) - (BUGS[a.t].fly ? 1 : 0); });
      var tg = cands[0];
      if (st.kind === 'trap') {                                       // Snap Trap: the first ground bug on its square
        var on = s.bugs.filter(function (b) { return b.hp > 0 && !BUGS[b.t].fly && !(b.under > 0) && dist(b.pos, tp) <= st.range; });
        if (!on.length) { t.cd = 0; return; }
        var v = on[0]; hit(s, v, BUGS[v.t].boss && M.trapBoss ? Math.round(st.dmg * (1 + M.trapBoss)) : st.dmg, 'trap');
        if (M.trapStun) v.stunT = Math.max(v.stunT, M.trapStun);
        if (st.hold) v.stunT = Math.max(v.stunT, st.hold);
        s.fx.push({ k: 'snap', x: tp[0], y: tp[1], t: 0.35 }); t.fire = 0.12; t.cd = st.rate; t.n = (t.n || 0) + 1;
        return;
      }
      if (st.kind === 'cloud') {                                      // Pepper Shaker: a cloud on the first bug
        var gr = cands.filter(function (b) { return !BUGS[b.t].fly; });
        if (!gr.length) return;
        s.clouds = s.clouds || [];
        s.clouds.push({ x: gr[0].pos[0], y: gr[0].pos[1], r: st.cloud, dps: st.dps, t: st.last, life: st.last, slow: M.pepSlow || 0 });
        s.fx.push({ k: 'cloud', x: gr[0].pos[0], y: gr[0].pos[1], fx: tp[0], fy: tp[1], r: st.cloud, t: 0.4 });
      } else if (st.kind === 'push' && st.flood) {
        var soak = cands.filter(function (b) { return !BUGS[b.t].fly; }).slice(0, st.multi);
        if (!soak.length) return;
        soak.forEach(function (b) { slowBy(b, st.flood, 2); });
        s.fx.push({ k: 'spray', x: tp[0], y: tp[1], pts: soak.map(function (b) { return b.pos.slice(); }), t: 0.5 });
      } else if (st.kind === 'push') {                                       // Sprinkler: ground bugs back along the path
        // A bug is pushed PUSH_MAX times at most (all Sprinklers together), so a wave always ends.
        var wet = cands.filter(function (b) { return !BUGS[b.t].fly && (b.pushed || 0) < PUSH_MAX; }).slice(0, st.multi);
        if (!wet.length) return;
        wet.forEach(function (b) {
          b.pushed = (b.pushed || 0) + 1;
          b.d = Math.max(0, b.d - st.push * (BUGS[b.t].boss ? 0.5 : 1)); b.pos = posAt(s.paths[b.path], b.d);
          if (M.sprSoak) slowBy(b, M.sprSoak, 1);
        });
        s.fx.push({ k: 'spray', x: tp[0], y: tp[1], pts: wet.map(function (b) { return b.pos.slice(); }), t: 0.5 });
      } else if (st.kind === 'glue') {
        var fresh = cands.filter(function (b) { return b.slowT <= 0.3; });
        var pick = (fresh.length ? fresh : cands).slice(0, st.multi);
        pick.forEach(function (b) {
          b.slowT = st.slowT; b.slowF = st.slow;
          if (st.acid) { b.acid = st.acid; b.acidT = st.slowT; }
          if (st.freeze) b.stunT = Math.max(b.stunT, st.freeze * (BUGS[b.t].boss && !M.glueBoss ? 0.5 : 1));
          s.fx.push({ k: 'glue', x: b.pos[0], y: b.pos[1], t: 0.4 });
        });
      } else if (st.kind === 'blast' || (st.kind === 'crush' && st.splash)) {
        s.bugs.forEach(function (b) {
          if (b.hp > 0 && !(b.under > 0) && (!BUGS[b.t].fly || air) && dist(b.pos, tg.pos) <= st.splash) {
            hit(s, b, st.dmg, st.kind);
            if (st.kind === 'blast' && M.inkSlow) slowBy(b, M.inkSlow, 0.5);
            if (st.kind === 'blast' && M.inkBrittle && BUGS[b.t].shell) b.brT = 2;
            if (st.kind === 'crush' && M.stampSlow) slowBy(b, M.stampSlow, 0.5);
          }
        });
        if (st.pool) { s.clouds = s.clouds || []; s.clouds.push({ x: tg.pos[0], y: tg.pos[1], r: st.splash, dps: 0, t: st.poolT, life: st.poolT, slow: st.pool, ink: 1 }); }
        s.fx.push({ k: st.kind, x: tg.pos[0], y: tg.pos[1], r: st.splash, t: 0.35, fx: tp[0], fy: tp[1] });
      } else if (st.kind === 'spark') {
        var hitList = [tg], last = tg;
        hit(s, tg, st.dmg, 'spark');
        for (var n = 1; n < st.chain; n++) {
          var nx = null, nd = 1.1;
          s.bugs.forEach(function (b) { if (b.hp > 0 && !(b.under > 0) && hitList.indexOf(b) < 0) { var dd = dist(b.pos, last.pos); if (dd <= nd) { nd = dd; nx = b; } } });
          if (!nx) break; hit(s, nx, st.dmg, 'spark'); hitList.push(nx); last = nx;
        }
        if (M.lampStun && (t.n + 1) % 4 === 0) hitList.forEach(function (b) { b.stunT = M.lampStun; });
        var pts = [tp].concat(hitList.map(function (b) { return b.pos.slice(); })), used = [];
        // Mirrors: a spark that ends within a Mirror's reach jumps to it, then on as a fresh chain at full power.
        for (var mb = 0; mb < MIRROR_MAX; mb++) {
          var end = last.pos, mi = null, md = 1e9;
          s.towers.forEach(function (m2) {
            if (m2.k !== 'mirror' || used.indexOf(m2) >= 0 || m2.webT > 0) return;
            var ms = stats(m2), dd = dist(end, towerPos(m2)); if (dd <= ms.reach && dd < md) { md = dd; mi = m2; }
          });
          if (!mi) break;
          used.push(mi); var mp = towerPos(mi), mst = stats(mi); pts.push(mp); s.fx.push({ k: 'mirror', x: mp[0], y: mp[1], t: 0.3 });
          var first = null, fd = mst.range;
          s.bugs.forEach(function (b) { if (b.hp > 0 && !(b.under > 0) && hitList.indexOf(b) < 0 && seen(s, b, 1)) { var dd = dist(b.pos, mp); if (dd <= fd) { fd = dd; first = b; } } });
          if (!first) break;
          var bdmg = (st.dmg + (M.mirHit || 0)) * (mst.focus || 1), blen = mst.focus ? 1 : st.chain + (mst.bonus || 0) + (M.mirChain || 0);
          hit(s, first, bdmg, 'spark'); hitList.push(first); pts.push(first.pos.slice()); last = first;
          for (var bn = 1; bn < blen; bn++) {
            var nx2 = null, nd2 = 1.1;
            s.bugs.forEach(function (b) { if (b.hp > 0 && !(b.under > 0) && hitList.indexOf(b) < 0) { var dd = dist(b.pos, last.pos); if (dd <= nd2) { nd2 = dd; nx2 = b; } } });
            if (!nx2) break; hit(s, nx2, bdmg, 'spark'); hitList.push(nx2); pts.push(nx2.pos.slice()); last = nx2;
          }
        }
        s.fx.push({ k: 'spark', pts: pts, t: 0.2 });
      } else {
        if (st.shots) for (var si = 1; si < st.shots && si < cands.length; si++) { hit(s, cands[si], st.dmg, st.kind, t.lvl, t.k === 'tack', 0, t.fork); s.fx.push({ k: st.kind, x: cands[si].pos[0], y: cands[si].pos[1], fx: tp[0], fy: tp[1], t: 0.15 }); }
        hit(s, tg, st.kind === 'crush' && st.bossX && BUGS[tg.t].boss ? Math.round(st.dmg * (1 + st.bossX)) : st.airX && BUGS[tg.t].fly ? st.dmg * st.airX : st.dmg, st.kind, t.lvl, t.k === 'tack', st.pierce, t.fork);
        if (st.kind === 'point' && t.k === 'pin' && M.pinDouble && (t.n + 1) % M.pinDouble === 0) hit(s, tg, st.dmg, st.kind, t.lvl, false, 0, t.fork);
        if (st.kind === 'crush' && M.stampSlow) slowBy(tg, M.stampSlow, 0.5);
        s.fx.push({ k: st.kind, x: tg.pos[0], y: tg.pos[1], fx: tp[0], fy: tp[1], t: 0.15 });
      }
      t.n = (t.n || 0) + 1;
      t.fire = 0.12;
      t.cd = st.rate;
    });
    // deaths and splits
    for (var j = s.bugs.length - 1; j >= 0; j--) {
      var d = s.bugs[j]; if (d.hp > 0) continue;
      var D = BUGS[d.t]; s.bugs.splice(j, 1); s.gold += D.gold; s.kills++;
      if (s.mods && s.mods.killGold) { s.killAcc += D.gold * s.mods.killGold; var kg = Math.floor(s.killAcc); s.gold += kg; s.killAcc -= kg; }
      if (D.boss && s.mods && s.mods.bossLife) s.lives += s.mods.bossLife;
      s.fx.push({ k: 'pop', x: d.pos[0], y: d.pos[1], t: 0.3, boss: D.boss });
      (D.split || []).forEach(function (c, ci) { addBug(s, c, d.d - 0.18 * ci, d.scale, d.path); });
    }
    if (s.lives <= 0) { s.lives = 0; s.over = true; s.running = false; return; }
    if (!s.queue.length && !s.bugs.length) {
      s.running = false; s.gold += waveGold(s, s.wave);
      if (s.wave >= s.waves) { s.over = true; s.won = true; }
    }
  }

  function waveGold(s, w) { return waveBonus(w) + ((s.mods && s.mods.waveGold) || 0); }
  // The boss of a wave (1-based), or null.
  function bossOf(mapId, w) {
    var g = (MAPS[mapId].waves[w - 1] || []).filter(function (x) { return BUGS[x[0]].boss; })[0];
    return g ? g[0] : null;
  }
  // Bug kinds that are new in wave w of a map (for the "New" note before a wave).
  function newKinds(mapId, w) {
    var seenK = {}, ws = MAPS[mapId].waves;
    for (var i = 0; i < w - 1; i++) ws[i].forEach(function (g) { seenK[g[0]] = 1; });
    return (ws[w - 1] || []).map(function (g) { return g[0]; }).filter(function (k) { return !seenK[k]; });
  }

  // ---- save: og.bugpath.v2 = { v: 2, best: { map: { won, lives, wave } }, crumbs, tree: { 'branch:row': 'a'|'b' },
  //   run: null | { map, wave, lives, gold, towers: [[k, c, r, lvl, spent, fresh]], leaked, kills, tree, kit, pf, uf, ka } }.
  // og.bugpath.v1 (v1.90.0-v1.96.0: { v: 1, best, run }) is read by the same readSave: its best and run are kept,
  // crumbs 0, no tree. Stars come from best (starsOf), so old wins are stars at once.
  // A run is saved between waves only: reopening mid-wave starts that wave again. It keeps the tree it began
  // with, so changing the tree changes the next run only.
  function blankSave() { return { v: 2, best: {}, run: null, crumbs: 0, tree: {} }; }
  function snap(s) {
    return { map: s.map, wave: s.wave, lives: s.lives, gold: s.gold, leaked: s.leaked, kills: s.kills,
             tree: s.tree || {}, kit: s.kit, pf: s.pinFree ? 1 : 0, uf: s.upFree ? 1 : 0, ka: s.killAcc || 0,
             towers: s.towers.map(function (t) { var a = [t.k, t.c, t.r, t.lvl, t.spent, t.fresh ? 1 : 0]; if (t.q != null || (t.lvl >= 2 && t.fork)) a.push(t.q != null ? t.q : -1); if (t.lvl >= 2 && t.fork) a.push(t.fork); return a; }) };
  }
  function int(v, lo, hi) { v = Math.floor(+v); return v >= lo && v <= hi ? v : null; }
  function cleanTree(o) {
    var out = {};
    if (!o || typeof o !== 'object') return out;
    BRANCHES.forEach(function (br) {
      for (var i = 0; i < TREE[br].rows.length; i++) {
        var v = o[treeKey(br, i)]; if (v !== 'a' && v !== 'b') break;   // rows open in order: a gap ends the branch
        out[treeKey(br, i)] = v;
      }
    });
    return out;
  }
  function restore(run) {
    if (!run || !MAPS[run.map]) return null;
    var kit = Array.isArray(run.kit) ? run.kit.filter(function (k) { return !!TOWERS[k]; }).slice(0, KIT) : null;
    var s = newGame(run.map, { tree: cleanTree(run.tree), kit: kit && kit.length ? kit : null }), w = int(run.wave, 0, s.waves - 1), lives = int(run.lives, 1, 999), gold = int(run.gold, 0, 1e7);
    if (w == null || lives == null || gold == null || !Array.isArray(run.towers)) return null;
    s.wave = w; s.lives = lives; s.gold = gold; s.leaked = int(run.leaked, 0, 1e6) || 0; s.kills = int(run.kills, 0, 1e7) || 0;
    if (run.pf != null) s.pinFree = s.pinFree && run.pf ? 1 : 0;
    if (run.uf != null) s.upFree = s.upFree && run.uf ? 1 : 0;
    s.killAcc = +run.ka >= 0 && +run.ka < 1 ? +run.ka : 0;
    for (var i = 0; i < run.towers.length; i++) {
      var a = run.towers[i];
      if (!Array.isArray(a) || !TOWERS[a[0]]) continue;
      var c = int(a[1], 0, s.cols - 1), r = int(a[2], 0, s.rows - 1), lvl = int(a[3], 0, 2);
      var q = a.length > 6 && a[6] !== -1 ? int(a[6], 0, 3) : null;   // a 7th slot: a quarter (v1.99.0); none or -1: the whole square
      if (a.length > 6 && a[6] !== -1 && q == null) continue;
      var fork = lvl === 2 ? (a.length > 7 ? a[7] : FORK_TODAY[a[0]]) : null;   // an 8th slot: the fork side (v1.101.0); old level 3: 'today'
      if (lvl === 2 && !sideOk(fork)) continue;
      if (c == null || r == null || lvl == null || !canBuild(s, c, r, q, a[0])) continue;   // (a Snap Trap: a road square)
      var min = 0;   // tree discounts and the free Pin can make spent less than the list price
      var full = TOWERS[a[0]].cost;
      for (var u = 0; u < lvl; u++) full += upAt({ k: a[0], fork: fork }, u).cost;
      var spent = int(a[4], min, 1e6);
      var nt = { k: a[0], c: c, r: r, lvl: lvl, cd: 0, spent: spent == null ? full : Math.min(spent, full), id: s.nextId++, fresh: !!a[5], mods: s.mods, n: 0 };
      if (q != null) nt.q = q;
      if (fork) nt.fork = fork;
      s.towers.push(nt);
    }
    return s;
  }
  // Any stored value (a v1 or a v2 save) -> a clean v2 save (bad parts dropped, never thrown).
  function readSave(raw) {
    var o = raw;
    if (typeof raw === 'string') { try { o = JSON.parse(raw); } catch (e) { o = null; } }
    var out = blankSave();
    if (!o || typeof o !== 'object') return out;
    if (o.best && typeof o.best === 'object') {
      MAP_IDS.forEach(function (m) {
        var b = o.best[m];
        if (!b || typeof b !== 'object') return;
        var wave = int(b.wave, 0, MAPS[m].waves.length), lives = int(b.lives, 0, 999);
        if (wave == null) return;
        out.best[m] = { won: !!b.won && wave === MAPS[m].waves.length, wave: wave, lives: b.won ? (lives || 0) : 0 };
      });
    }
    if (o.v === 2) {
      out.crumbs = int(o.crumbs, 0, 1e7) || 0; out.tree = cleanTree(o.tree);
      if (Array.isArray(o.kit)) out.kit = o.kit.filter(function (k) { return typeof k === 'string'; }).slice(0, KIT);   // towers of later worlds stay
    }
    if (o.run && restore(o.run) && unlocked(out, o.run.map)) out.run = snap(restore(o.run));
    return out;
  }
  // Pay a finished or left run's Crumbs into the save (once: s.paid).
  function payCrumbs(save, s) { if (s.paid) return 0; var n = crumbsOf(s); s.paid = 1; save.crumbs += n; return n; }
  // Map 1 is open; each map after it opens when the one before is won.
  function unlocked(save, m) {
    var w = worldOf(m);
    if (!MAPS[m] || !worldOpen(save, w.id)) return false;
    var i = w.stages.indexOf(m);
    return i === 0 || !!(save.best[w.stages[i - 1]] && save.best[w.stages[i - 1]].won);
  }
  // Keep the best result of a finished (or abandoned) run: a win beats a loss, then more lives, then more waves.
  function noteBest(save, s) {
    var held = s.won ? s.waves : Math.max(0, s.wave - (s.over ? 1 : 0));
    var b = save.best[s.map], now = { won: !!s.won, wave: held, lives: s.won ? s.lives : 0 };
    var better = !b || (now.won && !b.won) || (now.won && b.won && now.lives > b.lives) || (!now.won && !b.won && now.wave > b.wave);
    if (better) save.best[s.map] = now;
    return better;
  }

  var BugPath = {
    quarterXY: quarterXY, towerPos: towerPos, runStats: runStats, lit: lit, litAt: litAt, DARK_CUT: DARK_CUT, WEB_T: WEB_T, COLS: COLS, ROWS: ROWS, HOP_D: HOP_D, PUSH_MAX: PUSH_MAX, DIG_T: DIG_T, DIG_D: DIG_D, WATER_SLOW: WATER_SLOW, canBuildOn: canBuild, onWater: onWater, LIVES: LIVES, GOLD: GOLD, TOWERS: TOWERS, FORKS: FORKS, FORK_TODAY: FORK_TODAY, NEEDLE_HIT: NEEDLE_HIT, NEEDLE_RATE: NEEDLE_RATE, NEEDLE_AIR: NEEDLE_AIR, ORDER: ORDER, BUGS: BUGS, MAPS: MAPS, MAP_IDS: MAP_IDS,
    SELL: SELL, HP_STEP: HP_STEP,
    WORLDS: WORLDS, TREE: TREE, BRANCHES: BRANCHES, ROW_COST: ROW_COST, RESPEC: RESPEC, STARS_TO_OPEN: STARS_TO_OPEN,
    TOWER_WORLD: TOWER_WORLD, KIT: KIT, REQUIRED: REQUIRED, required: required,
    worldOf: worldOf, worldOpen: worldOpen, worldStars: worldStars, starsOf: starsOf, crumbsOf: crumbsOf, heldWaves: heldWaves,
    payCrumbs: payCrumbs, treeMods: treeMods, treeSpent: treeSpent, treeKey: treeKey, canBuyRow: canBuyRow, buyRow: buyRow,
    pickSide: pickSide, respec: respec, owned: owned, kitOf: kitOf, costOf: costOf, inKit: inKit, waveGold: waveGold,
    newGame: newGame, stats: stats, towerAt: towerAt, canBuild: canBuild, build: build, upCost: upCost,
    upgrade: upgrade, sellValue: sellValue, sell: sell, startWave: startWave, step: step, posAt: posAt,
    dist: dist, seen: seen, waveBonus: waveBonus, bossOf: bossOf, newKinds: newKinds,
    blankSave: blankSave, snap: snap, restore: restore, readSave: readSave, unlocked: unlocked, noteBest: noteBest
  };
  root.BugPath = BugPath;
  if (typeof module !== 'undefined' && module.exports) module.exports = BugPath;
})(typeof window !== 'undefined' ? window : globalThis);
