// Bug Path data: the tower tree (TREE: a branch a tower, rows of 2 boxes), row costs, respec and the branch order.
// A box's id is read by the rules in bugpath.js (s.mods[id]); a new box needs its rule there.
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};

  // ---- the tower tree (bug-path-2 README section 3). Pick-pairs: buy a row (rows open top to bottom), then
  // pick side a or b; swapping is free between runs. Each box helps one tower (Common: the run). Crumbs pay.
  // v = the box's number. save.tree = { 'branch:row': 'a' | 'b' }; a row is bought when its key is there.
  var ROW_COST = DATA.ROW_COST = [10, 20, 30, 40]; var RESPEC = DATA.RESPEC = 0.7;
  var TREE = DATA.TREE = {
    common: { name: 'Common', rows: [
      // Bug Path review fix 11: stronger rows 1-4 (were +10 start gold, +1 life, 2 a wave, 25 off the first Pin, 1 life a
      // boss, +5% kill gold, 25 off the first upgrade), so a half tree wins some from the Kitchen on.
      [{ id: 'startGold', name: 'Start gold', text: '+80 start gold', v: 80 }, { id: 'startLives', name: 'Lives', text: '+3 lives', v: 3 }],
      [{ id: 'waveGold', name: 'Wave gold', text: 'Each wave held pays 8 more', v: 8 }, { id: 'sell85', name: 'Sell back', text: 'Towers sell for 75%', v: 0.75 }],
      [{ id: 'freePin', name: 'First Pin', text: 'Your first Pin costs 40 less', v: 40 }, { id: 'bossLife', name: 'Boss life', text: 'A boss kill gives 2 lives', v: 2 }],
      [{ id: 'killGold', name: 'Kill gold', text: '+10% gold from kills', v: 0.1 }, { id: 'freeUp', name: 'First upgrade', text: 'Your first upgrade costs 30 less', v: 30 }]] },
    pin: { name: 'Pin', rows: [
      [{ id: 'pinRange', name: 'Long Pin', text: 'Range +0.1', v: 0.1 }, { id: 'pinCost', name: 'Cheap Pin', text: 'Costs 5 less', v: 5 }],
      [{ id: 'pinDouble', name: 'Double', text: 'Every 8th shot hits twice', v: 8 }, { id: 'pinTriR', name: 'Wide Triple', text: 'Triple Shot range +0.2', v: 0.2, fork: 'b' }],
      [{ id: 'pinSee', name: 'Sharp Eye', text: 'Quick Pins see hidden bugs' }, { id: 'pinAir', name: 'Sky Pin', text: 'Pins hit flyers 25% harder', v: 0.25, fork: 'a' }]] },
    ink: { name: 'Ink Pot', rows: [
      [{ id: 'inkSplash', name: 'Wide Blot', text: 'Splash +0.1', v: 0.1 }, { id: 'inkCost', name: 'Cheap Ink', text: 'Costs 5 less', v: 5 }],
      [{ id: 'inkSlow', name: 'Sticky Ink', text: 'Ink slows 10% for 0.5 s', v: 0.1, fork: 'b' }, { id: 'inkHit', name: 'Dark Ink', text: '+0.5 hit', v: 0.5, fork: 'a' }],
      [{ id: 'inkAir', name: 'High Blot', text: 'Every 8th blot hits flyers', v: 8 }, { id: 'inkBrittle', name: 'Soft Shell', text: 'Inked shells take +25% for 2 s', v: 0.25 }]] },
    glue: { name: 'Glue', rows: [
      [{ id: 'glueLong', name: 'Long Glue', text: 'Sticks 0.25 s longer', v: 0.25 }, { id: 'glueMulti', name: 'Wide Glue', text: '+1 bug', v: 1 }],
      [{ id: 'glueBoss', name: 'Boss Glue', text: 'Bosses feel full glue and stop the full 0.6 s', fork: 'b' }, { id: 'glueAcid', name: 'Early Acid', text: 'Acid at level 2 (0.5 a second)', v: 0.5, fork: 'a' }],
      [{ id: 'gluePin', name: 'Pinned', text: 'Stuck bugs take 50% more from Pins', v: 0.5 }, { id: 'glueRange', name: 'Long Squirt', text: 'Range +0.2', v: 0.2 }]] },
    lamp: { name: 'Lamp', rows: [
      [{ id: 'lampRange', name: 'Wide Light', text: 'Range +0.15', v: 0.15 }, { id: 'lampChain', name: 'Long Arc', text: '+1 jump', v: 1 }],
      [{ id: 'lampSee', name: 'Bright Eye', text: 'Light +0.5 for seeing', v: 0.5 }, { id: 'lampFar', name: 'Farther Light', text: 'See Far light +0.2', v: 0.2, fork: 'a' }],
      [{ id: 'lampStun', name: 'Stun', text: 'Every 4th spark stuns 0.15 s', v: 0.15 }, { id: 'lampGlow', name: 'Warmer Glow', text: 'Warm Glow +20% (25% -> 30% faster)', v: 0.2, fork: 'b' }]] },
    stamp: { name: 'Stamp', rows: [
      [{ id: 'stampHit', name: 'Hard Stamp', text: '+2 hit', v: 2 }, { id: 'stampCost', name: 'Cheap Stamp', text: 'Costs 10 less', v: 10 }],
      [{ id: 'stampBoss', name: 'Boss Stamp', text: '+20% on bosses', v: 0.2, fork: 'b' }, { id: 'stampFast', name: 'Quick Stamp', text: '0.2 s faster', v: 0.2 }],
      [{ id: 'stampSlow', name: 'Dent', text: 'Stamped bugs slow 15% for 0.5 s', v: 0.15 }, { id: 'stampQuake', name: 'Small Quake', text: 'A small Quake (0.4) at level 2', v: 0.4, fork: 'a' }]] }
  };
  TREE.sprinkler = { name: 'Sprinkler', rows: [
      [{ id: 'sprRange', name: 'Wide Hose', text: 'Range +0.2', v: 0.2 }, { id: 'sprCost', name: 'Cheap Hose', text: 'Costs 10 less', v: 10 }],
      [{ id: 'sprPush', name: 'Hard Jet', text: 'Pushes 0.2 further', v: 0.2, fork: 'a' }, { id: 'sprMulti', name: 'Fan Spray', text: '+1 bug', v: 1 }],
      [{ id: 'sprSoak', name: 'Soak', text: 'Pushed bugs slow 20% for 1 s', v: 0.2, fork: 'b' }, { id: 'sprFast', name: 'Quick Spray', text: '0.3 s faster', v: 0.3 }]] };
  TREE.tack = { name: 'Tack', rows: [
      [{ id: 'tackRange', name: 'Long Tack', text: 'Range +0.2', v: 0.2 }, { id: 'tackCost', name: 'Cheap Tack', text: 'Costs 5 less', v: 5 }],
      [{ id: 'tackFast', name: 'Quick Tack', text: '0.05 s faster', v: 0.05, fork: 'a' }, { id: 'tackAir', name: 'Sky Tack', text: 'Tacks hit flyers' }],
      [{ id: 'tackHit', name: 'Steel Tack', text: 'Tacks hit 25% harder', v: 0.25, fork: 'b' }, { id: 'tackShell', name: 'Shell Tack', text: 'Tacks hit shells for 1', v: 1 }]] };
  TREE.pepper = { name: 'Pepper Shaker', rows: [
      [{ id: 'pepLong', name: 'Long Cloud', text: 'The cloud lasts 1 s more', v: 1 }, { id: 'pepCost', name: 'Cheap Pepper', text: 'Costs 15 less', v: 15 }],
      [{ id: 'pepWide', name: 'Wide Cloud', text: 'Cloud +0.2', v: 0.2, fork: 'a' }, { id: 'pepHot', name: 'Hot Cloud', text: '+0.5 a second', v: 0.5, fork: 'b' }],
      [{ id: 'pepSlow', name: 'Sneeze', text: 'Bugs in the cloud walk 15% slower', v: 0.15 }, { id: 'pepFast', name: 'Quick Shake', text: '0.4 s faster', v: 0.4 }]] };
  TREE.mirror = { name: 'Mirror', rows: [
      [{ id: 'mirReach', name: 'Wide Glass', text: 'Catches sparks 0.3 further', v: 0.3 }, { id: 'mirCost', name: 'Cheap Glass', text: 'Costs 10 less', v: 10 }],
      [{ id: 'mirRange', name: 'Long Bounce', text: 'Bounce range +0.3', v: 0.3 }, { id: 'mirLit', name: 'Lit Glass', text: 'A Mirror lights its square like a small Lamp (1.0)', v: 1.0 }],
      [{ id: 'mirLens', name: 'Wide Lens', text: 'Lens reach +0.5', v: 0.5, fork: 'b' }, { id: 'mirChain', name: 'Long Bounce Arc', text: 'Bounced sparks +1 jump', v: 1, fork: 'a' }]] };
  TREE.trap = { name: 'Snap Trap', rows: [
      [{ id: 'trapHit', name: 'Hard Snap', text: '+5 hit', v: 5 }, { id: 'trapCost', name: 'Cheap Trap', text: 'Costs 10 less', v: 10 }],
      [{ id: 'trapFast', name: 'Quick Reset', text: 'Resets 0.5 s faster', v: 0.5, fork: 'a' }, { id: 'trapBoss', name: 'Bear Trap', text: '+50% on bosses', v: 0.5, fork: 'b' }],
      [{ id: 'trapStun', name: 'Stuck Foot', text: 'A snapped bug stops 0.5 s', v: 0.5 }, { id: 'trapWeb', name: 'Clean Spring', text: 'Webs do not stop a trap' }]] };
  // World 5 (v1.105.0)
  TREE.torch = { name: 'Torch', rows: [
      [{ id: 'torRange', name: 'Long Flame', text: 'Range +0.3', v: 0.3 }, { id: 'torCost', name: 'Cheap Torch', text: 'Costs 15 less', v: 15 }],
      [{ id: 'torBurn', name: 'Slow Burn', text: 'A Blowtorch hit burns 1 a second for 2 s', v: 1, fork: 'a' }, { id: 'torOil', name: 'Thick Oil', text: 'Oiled lasts 2 s longer', v: 2, fork: 'b' }],
      [{ id: 'torRain', name: 'Rain Guard', text: 'Wet does not halve fire' }, { id: 'torHot', name: 'Hot Oil', text: 'Fire on oiled bugs x2.5', v: 2.5 }]] };
  TREE.fan = { name: 'Fan', rows: [
      [{ id: 'fanPush', name: 'Strong Wind', text: 'Pushes 0.2 further', v: 0.2 }, { id: 'fanCost', name: 'Cheap Fan', text: 'Costs 10 less', v: 10 }],
      [{ id: 'fanGust', name: 'Gust', text: 'Every 3rd blow pushes twice as far', v: 3, fork: 'a' }, { id: 'fanBel', name: 'Hot Bellows', text: 'Bellows x1.75 instead of x1.5', v: 1.75, fork: 'b' }],
      [{ id: 'fanGround', name: 'Ground Breeze', text: 'Also pushes ground bugs 0.3', v: 0.3 }, { id: 'fanDizzy', name: 'Dizzy', text: 'Pushed flyers 20% slower for 1 s', v: 0.2 }]] };
  // World 6 (v1.106.0)
  TREE.rod = { name: 'Storm Rod', rows: [
      [{ id: 'rodRange', name: 'High Rod', text: 'Range +0.3', v: 0.3 }, { id: 'rodCost', name: 'Cheap Rod', text: 'Costs 20 less', v: 20 }],
      [{ id: 'rodStun', name: 'Long Stun', text: 'Thunder Rod stuns 0.5 s', v: 0.5, fork: 'a' }, { id: 'rodChain', name: 'Long Chain', text: '+1 jump', v: 1, fork: 'b' }],
      [{ id: 'rodSee', name: 'Rod Sight', text: 'Storm Rods see hidden bugs' }, { id: 'rodReach', name: 'Storm Jump', text: 'Jumps to Wet bugs reach 2.0', v: 2.0 }]] };
  TREE.barrel = { name: 'Rain Barrel', rows: [
      [{ id: 'barSplash', name: 'Wide Splash', text: 'Splash +0.2', v: 0.2 }, { id: 'barCost', name: 'Cheap Barrel', text: 'Costs 10 less', v: 10 }],
      [{ id: 'barFast', name: 'Quick Pour', text: '0.2 s faster', v: 0.2, fork: 'a' }, { id: 'barIce', name: 'Ice Water', text: 'Cold Water slows 45%', v: 0.45, fork: 'b' }],
      [{ id: 'barSoak', name: 'Soaked', text: 'Wet lasts 2 s longer', v: 2 }, { id: 'barRinse', name: 'Rinse', text: 'A Wet Leader gives no speed aura' }]] };
  // World 2 Slingshot (v1.123.0)
  TREE.sling = { name: 'Slingshot', rows: [
      [{ id: 'slRange', name: 'Long Band', text: 'Range +0.3', v: 0.3 }, { id: 'slCost', name: 'Cheap Sling', text: 'Costs 10 less', v: 10 }],
      [{ id: 'slSplash', name: 'Wide Burst', text: 'Pebble Burst +0.2', v: 0.2, fork: 'a' }, { id: 'slNet', name: 'Long Net', text: 'Nets hold 0.5 s longer', v: 0.5, fork: 'b' }],
      [{ id: 'slAir', name: 'Sky Hunter', text: '+1 hit on flyers', v: 1 }, { id: 'slGround', name: 'Flat Stone', text: 'Full hit on ground bugs' }]] };
  // World 5 Sniper (v1.124.0)
  TREE.sniper = { name: 'Sniper', rows: [
      [{ id: 'snFast', name: 'Quick Bolt', text: '0.5 s faster', v: 0.5 }, { id: 'snCost', name: 'Cheap Sniper', text: 'Costs 20 less', v: 20 }],
      [{ id: 'snLine', name: 'Wide Pierce', text: 'Pierce line +0.15', v: 0.15, fork: 'a' }, { id: 'snMarkL', name: 'Long Mark', text: 'The mark lasts 1.5 s more', v: 1.5, fork: 'b' }],
      [{ id: 'snSee', name: 'Night Scope', text: 'Sees hidden bugs' }, { id: 'snHead', name: 'Head Shot', text: 'Every 4th shot hits x2', v: 4 }]] };
  // v1.146.0 the Factory (design bug-path-2/factory section 3)
  TREE.factory = { name: 'Factory', rows: [
      [{ id: 'facHp', name: 'Tough Boots', text: 'Soldiers +3 health', v: 3 }, { id: 'facCost', name: 'Cheap Factory', text: 'Costs 15 less', v: 15 }],
      [{ id: 'facLife', name: 'Strong Mix', text: 'Mixer spills last 4 s more', v: 4, fork: 'a' }, { id: 'facMini', name: 'Big Candy', text: 'Mini cubes +3 bites', v: 3, fork: 'b' }],
      [{ id: 'facResp', name: 'Quick Drill', text: 'A fallen soldier is back 3 s sooner', v: 3 }, { id: 'facHit', name: 'Sharp Spears', text: 'Soldiers hit 3', v: 3 }]] };
  // v1.128.0 (towers-bases section 2; the Honey Pot's gold boxes swapped for boxes that pay no gold)
  TREE.flytrap = { name: 'Flytrap', rows: [
      [{ id: 'ftRange', name: 'Long Vine', text: 'Range +0.3', v: 0.3 }, { id: 'ftCost', name: 'Cheap Vine', text: 'Costs 15 less', v: 15 }],
      [{ id: 'ftGut', name: 'Quick Gut', text: 'Twin Head digests 1 s faster', v: 1, fork: 'a' }, { id: 'ftBig', name: 'Big Bite', text: 'Iron Jaw bites +20', v: 20, fork: 'b' }],
      [{ id: 'ftSee', name: 'Feelers', text: 'Sees hidden bugs' }, { id: 'ftSlow', name: 'Sticky Leaves', text: 'Bugs in reach walk 10% slower', v: 0.1 }]] };
  TREE.sugar = { name: 'Sugar Cube', rows: [
      [{ id: 'sugHp', name: 'Hard Cube', text: '+10 health', v: 10 }, { id: 'sugCost', name: 'Cheap Cube', text: 'Costs 10 less', v: 10 }],
      [{ id: 'sugBoss', name: 'Tough Cube', text: 'Rock Candy: bosses chew x3, not x4', v: 3, fork: 'a' }, { id: 'sugSour', name: 'Sourer', text: 'Sour Cube hurts 2 a second', v: 2, fork: 'b' }],
      [{ id: 'sugRefill', name: 'Sugar Bowl', text: 'Refills half at each wave end', v: 0.5 }, { id: 'sugSlow', name: 'Sticky Teeth', text: 'Chewers walk 20% slower for 1 s after', v: 0.2 }]] };
  TREE.candle = { name: 'Candle', rows: [
      [{ id: 'canR', name: 'Wide Flame', text: 'Flame +0.2', v: 0.2 }, { id: 'canCost', name: 'Cheap Candle', text: 'Costs 10 less', v: 10 }],
      [{ id: 'canHot', name: 'Hot Wax', text: 'Big Flame burns +0.5 a second', v: 0.5, fork: 'a' }, { id: 'canWax', name: 'Thick Wax', text: 'Wax Drip slows 30%', v: 0.3, fork: 'b' }],
      [{ id: 'canLong', name: 'Long Burn', text: 'The burn lasts 1 s more', v: 1 }, { id: 'canLight', name: 'Night Light', text: 'Its flame shows hidden bugs (1.5)', v: 1.5 }]] };
  TREE.honey = { name: 'Honey Pot', rows: [
      [{ id: 'honLid', name: 'Long Reach', text: 'Bee Keeper reach +0.2', v: 0.2 }, { id: 'honCost', name: 'Cheap Pot', text: 'Costs 15 less', v: 15 }],
      [{ id: 'honHive', name: 'Busy Bees', text: 'Bee Hive pays 50 a wave (same total)', v: 50, fork: 'a' }, { id: 'honTrail', name: 'Head Keeper', text: 'Bee Keeper: upgrades 20% off (not 15%)', v: 0.2, fork: 'b' }],
      [{ id: 'honFirst', name: 'Head Start', text: 'A new pot pays 10 at the next wave start (from what it holds)', v: 10 }, { id: 'honSmell', name: 'Sweet Smell', text: 'Ground bugs within 1.2 of a pot walk 10% slower', v: 0.1 }]] };
  // v1.144.0 trees v2 (design bug-path-2/trees-v2, the user's picks): tower rows 4-5 (Sugar Cube and Honey Pot: row 4
  // only), Common rows 5-10. Row 4: a new trick; row 5: the capstone (most tied to a fork). A row of 3 boxes is a
  // 3-pick row (side c): row 5 of Pin, Ink Pot, Glue, Lamp, Stamp and Common row 5. Old saves keep every row they had.
  // Row costs: a tower 10 / 20 / 30 / 50 / 80, Common 10 ... 100 (ROW_COSTS); the full tree is 4380 Crumbs (v1.146.0 the Factory's 5 rows).
  var ROWS2 = {
    common: [
      [{ id: 'cBuild', name: 'Builder', text: 'New towers cost 10% less', v: 0.1 },
       { id: 'cUp', name: 'Upgrader', text: 'Upgrades cost 10% less', v: 0.1 },
       { id: 'cSave', name: 'Saver', text: 'Each wave held: +5% of your gold (up to 15)', v: 0.05 }],
      [{ id: 'cWind', name: 'Second Wind', text: 'The first time you drop below 5 lives: +3 lives', v: 3 },
       { id: 'cSkin', name: 'Thick Skin', text: 'A boss that gets through bites 1 less', v: 1 }],
      [{ id: 'cMove', name: 'Free Move', text: 'Once a run, move a tower to a free square for free' },
       { id: 'cBase', name: 'Cheap Bases', text: 'Bases cost 20% less', v: 0.2 }],
      [{ id: 'cAim', name: 'Aim All', text: 'Every tower that shoots can aim (First, Strong, Elite)' },
       { id: 'cSpot', name: 'Spotter', text: 'A hidden bug one tower sees stays seen 1 s for all', v: 1 }],
      [{ id: 'cPlace', name: 'Map Smart', text: 'Places help your towers 25% more (window, shelf, vent, ink spill)', v: 0.25 },
       { id: 'cCombo', name: 'Long Combos', text: 'Wet and Oiled last 20% longer', v: 0.2 }],
      [{ id: 'cBossSlow', name: 'Slow Start', text: 'A boss walks 15% slower for its first 5 s', v: 0.15 },
       { id: 'cBossGold', name: 'Boss Bounty', text: 'A boss kill pays 25 more gold', v: 25 }]
    ],
    pin: [
      [{ id: 'pinPack', name: 'Pin Pack', text: 'A Pin within 1.2 of another Pin fires 10% faster', v: 0.1 },
       { id: 'pinLone', name: 'Lone Pin', text: 'A Pin with no tower within 1.5 hits 50% harder', v: 0.5 }],
      [{ id: 'pinDown', name: 'Pin Down', text: 'A Big Needle hit stops the bug 0.3 s (bosses 0.15 s)', v: 0.3, fork: 'a' },
       { id: 'pinFour', name: 'Four Shot', text: 'Triple Shot fires 4 pins', v: 4, fork: 'b' },
       { id: 'pinLast', name: 'Last Guard', text: 'Pins hit x2 on bugs with 3 squares of road left', v: 3 }]
    ],
    ink: [
      [{ id: 'inkTrail', name: 'Ink Trail', text: 'A blot leaves ink on the road for 2 s: bugs that walk in are Inked', v: 2 },
       { id: 'inkLong', name: 'Thick Ink', text: 'Ink lasts 2 s longer (Ink Well, Ink + Lamp, Ink + Stamp)', v: 2 }],
      [{ id: 'inkSplat', name: 'Splat', text: 'A Heavy Ink kill splashes 3 on bugs within 0.8', v: 3, fork: 'a' },
       { id: 'inkPass', name: 'Deep Well', text: 'An Ink Well bug that dies passes its Ink Well to bugs within 0.8', v: 0.8, fork: 'b' },
       { id: 'inkAim', name: 'Boss Blot', text: 'Every 4th blot lands on the boss (or the strongest bug) in range', v: 4 }]
    ],
    glue: [
      [{ id: 'glueSky', name: 'Sky Glue', text: 'Glue sticks 1 flyer a shot, half as much (not flying bosses)' },
       { id: 'glueSlick', name: 'Slick', text: 'Glued bugs cannot hop, dash or dig' }],
      [{ id: 'glueMelt', name: 'Melt', text: 'While Acid Glue burns a bug, its shell is off', fork: 'a' },
       { id: 'glueSet', name: 'Hard Set', text: 'The 3rd Super Glue on one bug stops it 1 s (bosses 0.5 s)', v: 1, fork: 'b' },
       { id: 'glueLock', name: 'Boss Lock', text: 'With a boss in range, every blob goes on the boss' }]
    ],
    lamp: [
      [{ id: 'lampFlash', name: 'Flash', text: 'Every 6th spark lights its whole range 2 s: hidden bugs show', v: 6 },
       { id: 'lampStatic', name: 'Static', text: 'A sparked bug takes 50% more from Pins and Tacks for 1 s', v: 0.5 }],
      [{ id: 'lampBeacon', name: 'Beacon', text: 'Towers in See Far light: range +0.3', v: 0.3, fork: 'a' },
       { id: 'lampHearth', name: 'Hearth', text: 'A tower in the Warm Glow that kills fires its next shot at once', fork: 'b' },
       { id: 'lampStorm', name: 'Storm Lamp', text: 'A level 3 Lamp: +2 jumps, but its light and Glow are half', v: 2 }]
    ],
    stamp: [
      [{ id: 'stampKick', name: 'Kick', text: 'The stamped bug is knocked back 0.2 (not bosses; a Quake: only its main bug)', v: 0.2 },
       { id: 'stampWind', name: 'Wind Up', text: 'After 3 s with no bug, the next stamp hits x1.5', v: 1.5 }],
      [{ id: 'stampAfter', name: 'Aftershock', text: 'A Quake hits the same spot again 1 s later for half', v: 0.5, fork: 'a' },
       { id: 'stampCrack', name: 'Crack', text: 'A Big Boot hit breaks a shell for good', fork: 'b' },
       { id: 'stampSwat', name: 'Swatter', text: 'Stamps hit flyers for half', v: 0.5 }]
    ],
    sprinkler: [
      [{ id: 'sprPile', name: 'Pile Up', text: 'A bug pushed into another: both stop 0.3 s', v: 0.3 },
       { id: 'sprPuddle', name: 'Puddle', text: 'Each spray leaves a puddle 2 s (slow 30%, Wet)', v: 2 }],
      [{ id: 'sprWall', name: 'Water Wall', text: 'A Jet push also pushes the bug behind it 0.3', v: 0.3, fork: 'a' },
       { id: 'sprSwamp', name: 'Swamp', text: 'A Flood-slowed bug that is Inked or glued stops 0.5 s (once)', v: 0.5, fork: 'b' }]
    ],
    sling: [
      [{ id: 'slBounce', name: 'Ricochet', text: 'A pebble that kills bounces to 1 more bug' },
       { id: 'slTwin', name: 'Twin Band', text: 'Shoots 2 flyers at once, 60% hit each', v: 0.6 }],
      [{ id: 'slShrap', name: 'Shrapnel', text: 'Pebble Burst also hits ground bugs in it for half', v: 0.5, fork: 'a' },
       { id: 'slBigNet', name: 'Big Net', text: 'A Net Shot catches 1 more flyer near it', v: 1, fork: 'b' }]
    ],
    flytrap: [
      [{ id: 'ftSpit', name: 'Spit', text: 'While it digests, it spits 2 hit a second at a bug in reach', v: 2 },
       { id: 'ftElite', name: 'Big Mouth', text: 'It eats level 2 Elites whole' }],
      [{ id: 'ftHydra', name: 'Hydra', text: 'Twin Head eats 3, but digests 1 s longer', v: 3, fork: 'a' },
       { id: 'ftLock', name: 'Lockjaw', text: 'An Iron Jaw bite stops a boss 0.5 s', v: 0.5, fork: 'b' }]
    ],
    tack: [
      [{ id: 'tackSpray', name: 'Spray', text: 'Every 3rd tack hits all bugs within 0.5 of its target', v: 3 },
       { id: 'tackSplinter', name: 'Splinter', text: 'A tack kill leaves a splinter: the next bug there takes 2', v: 2 }],
      [{ id: 'tackMat', name: 'Tack Mat', text: 'Tack Strip hits 2 bugs a shot', v: 2, fork: 'a' },
       { id: 'tackDrill', name: 'Drill', text: 'Steel Point goes through to the bug behind', v: 2, fork: 'b' }]
    ],
    pepper: [
      [{ id: 'pepDrift', name: 'Drift', text: 'The cloud drifts with the bugs (0.3 a second)', v: 0.3 },
       { id: 'pepSneeze', name: 'Sneeze Push', text: 'In the cloud, a bug sneezes back 0.2 every 2 s', v: 0.2 }],
      [{ id: 'pepDust', name: 'Dust Storm', text: 'Big Shake clouds also reach flyers', fork: 'a' },
       { id: 'pepStay', name: 'Lingering', text: 'Ghost Pepper clouds last twice as long, one at a time', v: 2, fork: 'b' }]
    ],
    sugar: [
      [{ id: 'sugCrumb', name: 'Crumble', text: 'An eaten cube leaves crumbs: bugs there walk 30% slower 3 s', v: 0.3 },
       { id: 'sugDecoy', name: 'Decoy', text: 'Flyers stop to chew too' }]
    ],
    mirror: [
      [{ id: 'mirPrism', name: 'Prism', text: 'A bounce splits into 2 chains at half hit', v: 0.5 },
       { id: 'mirSun', name: 'Sun Glass', text: 'With no Lamp near, it sparks on its own every 3 s (1 hit, 2 jumps)', v: 3 }],
      [{ id: 'mirMaze', name: 'Mirror Maze', text: 'A Twin Mirror bounce can bounce at 1 more Mirror', v: 1, fork: 'a' },
       { id: 'mirLensEye', name: 'Clear Lens', text: 'Towers under the Lens see hidden bugs', fork: 'b' }]
    ],
    trap: [
      [{ id: 'trapToss', name: 'Spring Toss', text: 'A snapped bug is thrown back 0.5 (not bosses)', v: 0.5 },
       { id: 'trapTwin', name: 'Twin Snap', text: 'It snaps 2 bugs on its square', v: 2 }],
      [{ id: 'trapHair', name: 'Hair Trigger', text: 'Quick Spring resets at once after a kill', fork: 'a' },
       { id: 'trapGrip', name: 'Iron Grip', text: 'Bear Jaw holds a boss 2 s, not 1', v: 2, fork: 'b' }]
    ],
    candle: [
      [{ id: 'canSpark', name: 'Flicker', text: 'Lamp sparks through the flame catch fire too' },
       { id: 'canSmoke', name: 'Smoke', text: 'Its flame hides your towers from webs (Spiders shoot past)' }],
      [{ id: 'canLine', name: 'Fire Line', text: 'Big Flame burns ground bugs that walk through it', fork: 'a' },
       { id: 'canCold', name: 'Cold Wax', text: 'The Wax Drip slow stays 2 s after the burn ends', v: 2, fork: 'b' }]
    ],
    torch: [
      [{ id: 'torHaze', name: 'Heat Haze', text: 'Flyers in its range fly 15% slower', v: 0.15 },
       { id: 'torCan', name: 'Oil Can', text: 'At each wave start, it pours oil on 1 road square in range', v: 1 },
       // combo-balance: the pick for red bugs (fire x1/4 on them)
       { id: 'torWhite', name: 'White Heat', text: 'Fire hits red bugs in full (not x\u00bc)' }],
      [{ id: 'torFocus', name: 'Focus Flame', text: 'Blowtorch on the same bug: 10% faster each puff (up to 30%)', v: 0.1, fork: 'a' },
       { id: 'torTrail', name: 'Fire Trail', text: 'Bugs oiled by a Drip Torch drip oil on the road (3 s)', v: 3, fork: 'b' }]
    ],
    fan: [
      [{ id: 'fanCross', name: 'Cross Wind', text: 'A pushed flyer pushes flyers within 0.4 of it too', v: 0.4 },
       { id: 'fanDrop', name: 'Updraft', text: 'A flyer pushed 3 times drops to the ground 1 s (not bosses)', v: 1 }],
      [{ id: 'fanWall', name: 'Wind Wall', text: 'Big Fan can push each bug 1 more time', v: 1, fork: 'a' },
       { id: 'fanForge', name: 'Forge', text: 'Fire towers in the Bellows blow fire 15% faster', v: 0.15, fork: 'b' }]
    ],
    sniper: [
      [{ id: 'snUnder', name: 'Long Shot', text: 'Hits bugs under bridges and in tunnels' },
       { id: 'snSteady', name: 'Steady Aim', text: 'The first shot of each wave hits x2', v: 2 }],
      [{ id: 'snSky', name: 'Sky Line', text: 'Pierce Shot hits flyers x1.5', v: 1.5, fork: 'a' },
       { id: 'snTwoMark', name: 'Two Marks', text: 'Marker marks 2 bugs', v: 2, fork: 'b' }]
    ],
    rod: [
      [{ id: 'rodLight', name: 'Lightning Rod', text: 'A Lamp spark that ends within 1.5 of a Rod jumps 2 more times', v: 2 },
       { id: 'rodRain', name: 'Rain Call', text: 'A bolt makes its first bug Wet for 2 s', v: 2 },
       // combo-balance (design bug-path-2/combo-balance part 2): the non-Wet pick, for blue bugs (never Wet)
       { id: 'rodDry', name: 'Dry Bolt', text: 'Bolts hit bugs that are not Wet x1.5', v: 1.5 }],
      [{ id: 'rodClap', name: 'Thunderclap', text: 'The Thunder Rod stun also hits bugs within 0.5 (half as long)', v: 0.5, fork: 'a' },
       { id: 'rodOver', name: 'Overload', text: 'The last bug of a Chain Rod chain takes x2', v: 2, fork: 'b' }]
    ],
    barrel: [
      [{ id: 'barPuddle', name: 'Rain Pool', text: 'A pour leaves a pool 3 s: like a Garden puddle (slow 30%, Wet)', v: 3 },
       { id: 'barDrum', name: 'Storm Drum', text: 'Every 4th pour wets every bug in range', v: 4 }],
      [{ id: 'barFlash', name: 'Flash Flood', text: 'A Downpour pours push bugs back 0.2', v: 0.2, fork: 'a' },
       { id: 'barFreeze', name: 'Freeze', text: 'A bug in Cold Water for 3 s stops 0.5 s (once; bosses 0.25 s)', v: 0.5, fork: 'b' }]
    ],
    factory: [   // v1.146.0
      [{ id: 'facBrace', name: 'Brace', text: 'A charge knocks a soldier down 2 s, not out', v: 2 },
       { id: 'facFour', name: 'Fourth Man', text: '+1 soldier', v: 1 }],
      [{ id: 'facWide', name: 'Wide Spill', text: 'Mixer spills cover 2 squares', fork: 'a' },
       { id: 'facRush', name: 'Sugar Rush', text: 'Soldiers hit bugs chewing a cube (within 1.5) x2', v: 2, fork: 'b' }]
    ],
    honey: [
      [{ id: 'honGuard', name: 'Bee Guard', text: 'Bees sting: 1 hit a second on a bug within 1.2', v: 1 },
       { id: 'honJelly', name: 'Last Drop', text: 'When a pot has paid all it holds: +1 life', v: 1 }]
    ]
  };
  Object.keys(ROWS2).forEach(function (br) { ROWS2[br].forEach(function (row) { TREE[br].rows.push(row); }); });
  DATA.ROW_COSTS = { tower: [10, 20, 30, 50, 80], common: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100] };
  var BRANCHES = DATA.BRANCHES = ['common', 'pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'sling', 'flytrap', 'factory', 'tack', 'pepper', 'sugar', 'mirror', 'trap', 'candle', 'torch', 'fan', 'sniper', 'rod', 'barrel', 'honey'];
})(typeof window !== 'undefined' ? window : globalThis);
