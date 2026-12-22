// Bug Path data: the towers (TOWERS), their last-upgrade picks (FORKS, FORK_TODAY, FORK_VS, the Big Needle numbers)
// and the tower order. Plain data, no DOM; loaded before bugpath.js (index.html, or bugpath.js itself in Node).
// To add a tower: an entry here (kind, cost, range, rate, dmg, ups), its FORKS sides, ORDER; then TOWER_WORLD and
// maybe REQUIRED in data/worlds.js, a TREE branch in data/tree.js, drawTower in ui/board.js, its ABOUT line (the Library card).
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};

  // Towers. Upgrades go in order (level 0 -> 1 -> 2); each adds or replaces stats.
  // kind: point (Pin: shells block it), blast (splash), glue (slow), spark (chains), crush.
  var TOWERS = DATA.TOWERS = {
    pin:   { name: 'Pin', cost: 50, range: 2.2, rate: 0.5, dmg: 1, kind: 'point', air: 1,
             ups: [{ name: 'Quick Pins', cost: 45, rate: 0.3 }, null] },   // ups[1] = the fork side (FORKS)
    ink:   { name: 'Ink Pot', cost: 90, range: 2.0, rate: 1.5, dmg: 2, kind: 'blast', splash: 0.9,
             ups: [{ name: 'Big Blot', cost: 70, splash: 1.3, dmg: 3 }, { name: 'Heavy Ink', cost: 130, dmg: 6, rate: 1.3 }] },
    glue:  { name: 'Glue', cost: 45, range: 1.8, rate: 1.0, dmg: 0, kind: 'glue', slow: 0.5, slowT: 2, multi: 2,
             ups: [{ name: 'Thick Glue', cost: 40, slow: 0.65, multi: 3 }, { name: 'Acid Glue', cost: 90, acid: 2 }] },
    // v1.126.0 (hidden-lamp section 4): the light tower. Light (= range) 2.0 / Bright Lamp 2.4 / either pick 2.8; sparks jump to 2.
    lamp:  { name: 'Lamp', cost: 80, range: 2.0, rate: 0.8, dmg: 1, kind: 'spark', chain: 2, air: 1, see: 1,
             ups: [{ name: 'Bright Lamp', cost: 60, range: 2.4 }, null] },
    // v1.139.0 (the user's ruling): the same damage a second, half as often (every 4 s, hit 16; Heavy Stamp 28; both forks too).
    stamp: { name: 'Stamp', cost: 120, range: 1.5, rate: 4.0, dmg: 16, kind: 'crush',
             ups: [{ name: 'Heavy Stamp', cost: 90, dmg: 28 }, { name: 'Quake', cost: 150, splash: 0.8, rate: 3.4 }] },
    // v1.139.0 support cost cuts (design bug-path-2/support-clusters): Glue, Sprinkler, Fan, Rain Barrel, Sugar Cube about 25%,
  // Candle and Mirror about 15%, upgrades and forks too. Lamp, Honey Pot, Flytrap, Pepper Shaker unchanged.
  // World 2. No damage: pushes up to `multi` ground bugs `push` tiles back along the path (bosses half).
    sprinkler: { name: 'Sprinkler', cost: 55, range: 1.6, rate: 2.0, dmg: 0, kind: 'push', push: 0.5, multi: 3,
             ups: [{ name: 'Wide Spray', cost: 40, range: 2.1, multi: 4 }, { name: 'Jet', cost: 90, push: 0.8, rate: 1.6 }] },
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
  TOWERS.mirror = { name: 'Mirror', cost: 50, range: 2.0, reach: 1.5, rate: 0, dmg: 0, kind: 'mirror', small: 1,
                    ups: [{ name: 'Wide Mirror', cost: 45, range: 2.5, reach: 2.0 }, { name: 'Twin Mirror', cost: 80, bonus: 2 }] };
  TOWERS.trap = { name: 'Snap Trap', cost: 80, range: 0.45, rate: 4, dmg: 30, kind: 'trap', road: 1,
                  ups: [{ name: 'Steel Snap', cost: 70, dmg: 50 }, { name: 'Quick Spring', cost: 90, rate: 2.5 }] };
  // World 5 The Garage (v1.105.0, design worlds-5-6 section 2). Torch: fire (tag 'fire': x2 on Oiled bugs, x0.5 on
  // Wet ones); hits the first ground bug and every ground bug within `splash` of it. Fan: flyers only; pushes up to
  // `multi` flyers `push` back (bosses half; the same 3-push cap as the Sprinkler). Fork B Bellows: no push, it
  // makes Torches within `bellows` hit x`bellowsX` with +`bellowsR` range (one Bellows counts).
  TOWERS.torch = { name: 'Torch', cost: 100, range: 1.5, rate: 0.7, dmg: 2, kind: 'flame', splash: 0.5,
                   ups: [{ name: 'Hot Torch', cost: 80, dmg: 3, range: 1.7 }, null] };
  TOWERS.fan = { name: 'Fan', cost: 55, range: 1.8, rate: 2.0, dmg: 0, kind: 'blow', push: 0.5, multi: 3, air: 1,
                 ups: [{ name: 'Wide Fan', cost: 40, range: 2.3, multi: 4 }, null] };
  // World 6 The Roof (v1.106.0, design worlds-5-6 section 3). Storm Rod: a bolt (tag spark: x2 on Wet bugs, never the
  // Lamp's half on big ones) on one bug (its target mode), then the same hit jumps to up to `jumps` Wet bugs within
  // `reach`. Rain Barrel: no damage; splashes `splash` round the first bug, ground and flyers, Wet for `wet` s.
  TOWERS.rod = { name: 'Storm Rod', cost: 120, range: 2.4, rate: 2.5, dmg: 6, kind: 'bolt', air: 1, jumps: 3, reach: 1.5,
                 ups: [{ name: 'Tall Rod', cost: 90, range: 2.9, dmg: 8 }, null] };
  TOWERS.barrel = { name: 'Rain Barrel', cost: 55, range: 1.8, rate: 2.0, dmg: 0, kind: 'soak', air: 1, splash: 0.9, wet: 4,
                    ups: [{ name: 'Big Barrel', cost: 40, splash: 1.2, wet: 5 }, null] };
  // World 2 (v1.123.0, design bug-path-2/stars-air section 2, option B). Slingshot: anti-air. Shoots flyers first: hit
  // `dmg` on the flyer and every flyer within `splash` of it; a ground bug (no flyer in range) takes `gnd`. Not a
  // point tower, so shells do not block it. Fork A Pebble Burst: a wide burst. Fork B Net Shot: one flyer, netted
  // `net` s (bosses half): it walks (flies() is false), so ground towers hit it.
  // v1.155.0 (design bug-path-2/anti-air, the user's picks: the anti-air swarm tower): hit 4 (was 3), splash 1.2 (was 0.5:
  // flyers come in a line about 1 tile apart, so 0.5 never reached the next one), Strong Band 5, both forks 5.
  TOWERS.sling = { name: 'Slingshot', cost: 70, range: 2.5, rate: 1.2, dmg: 4, gnd: 1, splash: 1.2, kind: 'sling', air: 1,
                   ups: [{ name: 'Strong Band', cost: 55, dmg: 5, range: 2.8 }, null] };
  // World 5 (v1.124.0, design bug-path-2/sniper-env section 1, the user's picks). Sniper: the whole map (range 99),
  // hit 10; shells do not stop it, hidden bugs it does not see (tree row 3). v1.145.1 (user ruling, sniper-boss): it hits
  // flyers too (air), and every 6 s (was 5; no fork or up sets its own rate).
  // rooms: the worlds it may stand in (the Garage and the Roof; carried elsewhere it cannot be placed). one: one a map.
  // aim0: its starting target mode (Strongest).
  TOWERS.sniper = { name: 'Sniper', cost: 150, range: 99, rate: 6, dmg: 10, kind: 'snipe', air: 1, rooms: [5, 6], one: 1, aim0: 's',
                    ups: [{ name: 'Scope', cost: 90, dmg: 15 }, null] };
  // Water towers (v1.124.0, sniper-env section 2): they may stand on a water square off the road (a Garden puddle, the
  // Roof gutter) and there get WATER_BONUS (ui/screens.js says it on the card).
  DATA.WATER_T = { sprinkler: 1, barrel: 1, rod: 1 };
  DATA.WATER_BONUS = { push: 0.3, splash: 0.3, jumps: 1 };
  // Bases (v1.124.0, towers-bases section 3): a base goes on an empty square, a tower then goes on top. One a square;
  // selling the tower keeps it; a base sells for SELL (70%) from an empty square. water: water squares only, and any
  // tower may then stand there (a water tower gets its water bonus). world: the world that brings it. More bases
  // (Cork Coaster, Magnifier, Coin Dish, Heat Pad) slot in here with their own rule in bugpath.js.
  DATA.BASES = { cap: { name: 'Bottle Cap', cost: 20, water: 1, world: 2, text: 'Goes on a water square: then any tower can stand there.' },
    // v1.126.0 Magnifier (towers-bases section 3): on land; the tower on it sees hidden bugs in its range.
    // v1.140.1 the user's ruling: the Magnifier costs 30 (was 40); it sells like any base (spent x SELL)
    mag: { name: 'Magnifier', cost: 30, see: 1, world: 3, text: 'The tower on it sees hidden bugs in its range.' },
    // v1.128.0 Cork Coaster (+0.3 range), Heat Pad (15% faster; adds to a Warm Glow), Coin Dish (+1 gold for each kill by
    // the tower on it: its own hits only, a burn or acid kill pays nothing)
    cork: { name: 'Cork Coaster', cost: 30, range: 0.3, world: 2, text: 'The tower on it has 0.3 more range.' },
    coin: { name: 'Coin Dish', cost: 30, gold: 1, world: 4, text: 'Each bug the tower on it kills pays 1 more gold.' },
    heat: { name: 'Heat Pad', cost: 40, fast: 0.15, world: 5, text: 'The tower on it fires 15% faster.' } };
  DATA.BASE_ORDER = ['cap', 'cork', 'mag', 'coin', 'heat'];
  // v1.128.0 (design bug-path-2/towers-bases section 2, the user's picks). Sugar Cube (World 3): on a road square;
  // ground bugs stop and chew it (`chew` a second, a boss `bossChew`); `hp` health, eaten = gone; no limit on cubes.
  TOWERS.sugar = { name: 'Sugar Cube', cost: 30, range: 0.45, rate: 0, dmg: 0, kind: 'sugar', road: 1, hp: 20, chew: 1, bossChew: 4,
                   ups: [{ name: 'Big Cube', cost: 30, hp: 35 }, null] };
  // Candle (World 4): no shot. A Pin, Tack or Ink Pot shot whose line passes within `range` of the flame sets the bug
  // it hits burning `burn` a second for `burnT` s (bosses half; Wet halves; oil does not double it).
  TOWERS.candle = { name: 'Candle', cost: 50, range: 1.0, rate: 0, dmg: 0, kind: 'candle', burn: 1.5, burnT: 2,
                    ups: [{ name: 'Tall Candle', cost: 45, range: 1.25 }, null] };
  // Honey Pot (World 6): no attack. Pays `pay` at each wave held until it has paid `hold`, then stops. One a map.
  // v1.159.0 (bug-path-2/rain-marks, the user: a plain gold maker): each level pays back more than its whole cost (was
  // hold = cost): 80 -> 120, Full Pot 140 -> 220, Bee Hive 230 -> 330, Bee Keeper 220 -> 310 (+40% to +57%). It sells for half.
  TOWERS.honey = { name: 'Honey Pot', cost: 80, range: 0, rate: 0, dmg: 0, kind: 'honey', pay: 20, hold: 120, one: 1,
                   ups: [{ name: 'Full Pot', cost: 60, pay: 30, hold: 220 }, null] };
  // Flytrap (World 2): eats one non-boss ground bug whole (no split), then digests `rate` s (fixed). An Elite or a
  // Leader is too tough: a bite of `bite`. Starts on Strongest.
  TOWERS.flytrap = { name: 'Flytrap', cost: 80, range: 1.4, rate: 4, dmg: 0, kind: 'chomp', eat: 1, bite: 20, aim0: 's',
                     ups: [{ name: 'Quick Gut', cost: 60, rate: 3 }, null] };
  TOWERS.pin.small = 1;
  // FORKS (v1.101.0, design bug-path-2/forks section 1): the last upgrade (level 2 -> 3) is a pick, side a or b.
  // The pick is kept; selling the tower is the undo. FORK_TODAY = the side that was the one level 3 upgrade
  // before v1.101.0 (old saves take it; the old Sharp Eye Pin becomes Big Needle). vs = what the side is for.
  // Pin sides (the user's numbers, v1.107.0): Big Needle, the anti big flyer: hit 10 every 2.0 s, x1.5 on flyers, no
  // shell pierce. Triple Shot: 3 needles at 3 bugs, hit 1 each (2 before v1.138.1, the user's ruling), every 0.625 s (0.5 before v1.155.0).
  var NEEDLE_HIT = DATA.NEEDLE_HIT = 10; var NEEDLE_RATE = DATA.NEEDLE_RATE = 2.0; var NEEDLE_AIR = DATA.NEEDLE_AIR = 1.5;
  var FORKS = DATA.FORKS = {
    // v1.126.0: only Big Needle sees hidden bugs (Triple Shot is the crowd pick)
    pin:   { a: { name: 'Big Needle', cost: 70, dmg: NEEDLE_HIT, rate: NEEDLE_RATE, airX: NEEDLE_AIR, range: 2.7, see: 1 }, b: { name: 'Triple Shot', cost: 70, shots: 3, dmg: 1, rate: 0.625, range: 2.7 } },   // v1.155.0 every 0.625 s (was 0.5)
    // v1.133.0 the support sides (b): Ink Well (was Ink Pool), Lens (was Focus Glass), Bee Keeper (was Honey Trail). Old saves on b get the new b.
    ink:   { a: { name: 'Heavy Ink', cost: 130, dmg: 6, rate: 1.3 }, b: { name: 'Ink Well', cost: 110, dmg: 4, well: 1 } },
    glue:  { a: { name: 'Acid Glue', cost: 70, acid: 2 }, b: { name: 'Super Glue', cost: 70, slowT: 2.5, freeze: 0.6 } },
    // v1.126.0 the Lamp's pick: A See Far (was Moth Light: no flyer slow any more), light 2.8; B Warm Glow, light 2.8, towers in it fire 25% faster.
    lamp:  { a: { name: 'See Far', cost: 100, range: 2.8, far: 1 }, b: { name: 'Warm Glow', cost: 100, range: 2.8, glow: 0.25 } },
    stamp: { a: { name: 'Quake', cost: 150, splash: 0.8, rate: 3.4 }, b: { name: 'Big Boot', cost: 150, dmg: 36, rate: 4.4, bossX: 0.5 } },
    sprinkler: { a: { name: 'Jet', cost: 70, push: 0.8, rate: 1.6 }, b: { name: 'Flood', cost: 70, flood: 0.4, multi: 6 } },
    tack:  { a: { name: 'Tack Strip', cost: 45, rate: 0.3, range: 1.4 }, b: { name: 'Steel Point', cost: 45, dmg: 2, rate: 0.6, range: 1.4, pierce: 1 } },
    pepper: { a: { name: 'Big Shake', cost: 120, cloud: 1.2, rate: 2.5 }, b: { name: 'Ghost Pepper', cost: 120, dps: 4, cloud: 0.6 } },
    mirror: { a: { name: 'Twin Mirror', cost: 70, bonus: 2 }, b: { name: 'Lens', cost: 70, lens: 0.3, lensR: 1.5 } },
    trap:  { a: { name: 'Quick Spring', cost: 90, rate: 2.5 }, b: { name: 'Bear Jaw', cost: 90, dmg: 90, rate: 4.5, hold: 1 } },
    torch: { a: { name: 'Blowtorch', cost: 120, dmg: 6, rate: 0.6, splash: 0 }, b: { name: 'Drip Torch', cost: 110, dmg: 3, splash: 0.7, drip: 1 } },
    fan:   { a: { name: 'Big Fan', cost: 70, push: 0.9, rate: 1.6 }, b: { name: 'Bellows', cost: 70, push: 0, bellows: 1.5, bellowsX: 1.5, bellowsR: 0.3 } },
    rod:   { a: { name: 'Thunder Rod', cost: 140, dmg: 14, rate: 3.0, stun: 0.3 }, b: { name: 'Chain Rod', cost: 130, dmg: 8, jumps: 4, any: 1 } },
    barrel: { a: { name: 'Downpour', cost: 70, rate: 1.4, splash: 1.4 }, b: { name: 'Cold Water', cost: 70, cold: 0.35 } },
    sugar: { a: { name: 'Rock Candy', cost: 55, hp: 70 }, b: { name: 'Sour Cube', cost: 55, hp: 30, sour: 1 } },
    candle: { a: { name: 'Big Flame', cost: 70, range: 1.4, burn: 2 }, b: { name: 'Wax Drip', cost: 70, range: 1.25, wax: 0.2 } },
    honey: { a: { name: 'Bee Hive', cost: 90, pay: 40, hold: 330 }, b: { name: 'Bee Keeper', cost: 80, pay: 30, hold: 310, keeper: 0.15, keeperR: 2 } },
    flytrap: { a: { name: 'Twin Head', cost: 90, eat: 2 }, b: { name: 'Iron Jaw', cost: 90, bite: 40, big: 1 } },
    sniper: { a: { name: 'Pierce Shot', cost: 130, dmg: 12, line: 0.35 }, b: { name: 'Marker', cost: 130, dmg: 20, markS: 3, markX: 0.25 } },
    sling: { a: { name: 'Pebble Burst', cost: 90, splash: 1.7, dmg: 5, rate: 1.1 }, b: { name: 'Net Shot', cost: 90, dmg: 5, rate: 1.6, splash: 0, net: 1.5 } }
  };
  var FORK_TODAY = DATA.FORK_TODAY = { pin: 'a', ink: 'a', glue: 'a', lamp: 'b', stamp: 'a', sprinkler: 'a', tack: 'a', pepper: 'a', mirror: 'a', trap: 'a', torch: 'a', fan: 'a', rod: 'a', barrel: 'a', sling: 'a', sniper: 'a', sugar: 'a', candle: 'a', honey: 'a', flytrap: 'a' };
  var FORK_VS = { pin: ['big flyers', 'crowds'], ink: ['damage', 'team damage'], glue: ['damage', 'hold'], lamp: ['see far', 'towers near'],
    stamp: ['crowds', 'bosses'], sprinkler: ['hold a few', 'slow many'], tack: ['crowds', 'shells'], pepper: ['wide area', 'one spot'],
    mirror: ['crowds', 'towers near'], trap: ['many snaps', 'bosses'], torch: ['bosses', 'oil anywhere'], fan: ['flyers', 'fire'], rod: ['bosses', 'crowds'], barrel: ['wet more', 'slow'], sling: ['flyer swarms', 'ground them'], sniper: ['a line', 'one big bug'], sugar: ['hold long', 'crowds'], candle: ['more burn', 'slow'], honey: ['gold', 'cheap upgrades'], flytrap: ['crowds', 'bosses'] };
  // v1.146.0 the Factory (World 2; design bug-path-2/factory, all picks). A squad of `men` toy soldiers (manHp health
  // each) at its flag, a point on a road in its ring (range). One soldier holds one ground bug (it stops) and hits it
  // dmg every rate s (a melee hit: through shells); the bug bites back (its bite a second, a boss FAC_BOSS); a charge
  // tramples one soldier. A fallen soldier is back in `respawn` s; all are back at each wave start. Flyers, diggers
  // under ground and hops pass. Fork A Mixer: every `drop` s a mix (Water / Ink / Oil, the Mix chip) on the road at
  // the flag for `life` s, 2 at most. Fork B Candy Press: every `drop` s a mini Sugar Cube (`mini` bites) 1 square
  // before the flag, 2 at most.
  TOWERS.factory = { name: 'Factory', cost: 80, range: 2.2, rate: 1.0, dmg: 2, kind: 'squad', men: 2, manHp: 8, respawn: 8,
                     ups: [{ name: 'Drill Yard', cost: 60, men: 3, manHp: 10 }, null] };
  FORKS.factory = { a: { name: 'Mixer', cost: 90, drop: 8, life: 10, mix: 1 }, b: { name: 'Candy Press', cost: 90, drop: 8, mini: 6 } };
  FORK_TODAY.factory = 'a'; FORK_VS.factory = ['combos', 'hold'];
  Object.keys(FORKS).forEach(function (k) { FORKS[k].a.vs = FORK_VS[k][0]; FORKS[k].b.vs = FORK_VS[k][1]; TOWERS[k].ups[1] = FORKS[k][FORK_TODAY[k]]; });
  // v1.139.0 Glue Mark (design bug-path-2/boss-answers): a boss with a Glue blob on it (glueT) takes +GLUE_MARK from every hit.
  // v1.155.0 (review #8 "about +50%"): +55% (was +75%, a must-take; +50% loses 2 lives on Soak and zap, a Challenge plan).
  DATA.GLUE_MARK = 0.55;
  DATA.LAMP_BIG = 0.5;   // v1.102.3: Lamp sparks (and Mirror bounces of them) on big bugs (BUGS[k].big)
  var ORDER = DATA.ORDER = ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'sling', 'flytrap', 'factory', 'tack', 'pepper', 'sugar', 'mirror', 'trap', 'candle', 'torch', 'fan', 'sniper', 'rod', 'barrel', 'honey'];
  // v1.151.0 each tower's 'What it does' box in the Library (moved from How to play, which keeps only the core rules).
  DATA.ABOUT = {
    pin: 'Cheap and fast. Hits flyers for 2/3 (Big Needle: x1.5). Shells block it.',
    ink: 'Splashes a group and cracks shells. An inked bug cannot heal or be healed for 2 s.',
    glue: 'Slows bugs. Bosses feel half, but a glued boss takes +55% from every hit (Glue Mark).',
    lamp: 'The light tower. Every tower can hit a hidden bug in its light (2.0, Bright Lamp 2.4, 2.8 after the last pick). A small spark that jumps to 2 bugs; half on big ground bugs (Beetles, Snails, Grubs, ground bosses); full on big flyers (the Moth Mother, Crane Flies).',
    stamp: 'One big, slow hit: x1.5 on big bugs (Beetles, Snails, Grubs, bosses). Good on bosses; a crowd of small bugs gets past it.',
    sprinkler: 'No damage: pushes up to 3 ground bugs back half a square. Each bug can be pushed 3 times. A spray it does not need on the ground wets a flyer: a wet small flyer drops and walks for 1 s, so ground towers can hit it (once every 4 s a bug; bosses never fall).',
    sling: 'The anti-air tower: hits flyers first, 4 to the flyer and to every flyer within 1.2 (the next one in line); only 1 to a ground bug. Shells do not block it.',
    flytrap: 'Eats one ground bug whole (no bosses; an Elite or Leader only gets a bite of 20), then digests for 4 s. A Roach it eats leaves no Ants. Starts on Strongest.',
    factory: 'Flyers, diggers under ground and hops pass; a charge tramples one soldier. A held bug is not healed.',
    tack: 'Small and cheap: fits a quarter of a split tile. Shells block it.',
    pepper: 'A pepper cloud: hurts ground bugs inside for 3 s, and nothing heals in it.',
    sugar: 'Built on the road. Ground bugs stop to chew it (a boss chews x4) while your towers hit them. Eaten, it is gone. Flyers fly over it.',
    mirror: 'Small: fits a quarter. A Lamp spark that ends near it jumps to it, then on at full power.',
    trap: 'Built on the road (not on a short cut): snaps the first ground bug on it, then resets.',
    candle: 'No shot of its own: a Pin, Tack or Ink Pot shot that flies through its flame sets the bug burning, 1.5 a second for 2 s (bosses half; wet halves it).',
    torch: 'Fire: hits the first ground bug and bugs right by it. x2 on oiled bugs, half on wet ones. Fire gets past shells.',
    fan: 'No damage: blows up to 3 flyers back half a square. Its last pick Bellows makes Torches near it hotter.',
    sniper: 'The whole map: one bug at a time, flyers too; shells do not stop it. No hidden bugs. One a map, and only on Garage and Roof stages. It starts on Strongest.',
    rod: 'A bolt on one bug that jumps to wet bugs near it. x2 on wet bugs. Hits flyers.',
    barrel: 'No damage: splashes bugs round the first one, flyers too, and makes them wet.',
    honey: 'One a map. Pays gold at each wave held, more than it cost in all, then stops. It sells for half.'
  };
  // Target modes (v1.106.0, elites-routes section 3): towers that pick one bug have 'Shoot first': First | Strongest | Leader.
  DATA.AIMED = { pin: 1, tack: 1, stamp: 1, lamp: 1, torch: 1, rod: 1, sniper: 1, flytrap: 1 };
})(typeof window !== 'undefined' ? window : globalThis);
