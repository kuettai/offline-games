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
      [{ id: 'startGold', name: 'Start gold', text: '+10 start gold', v: 10 }, { id: 'startLives', name: 'Lives', text: '+1 life', v: 1 }],
      [{ id: 'waveGold', name: 'Wave gold', text: 'Each wave held pays 2 more', v: 2 }, { id: 'sell85', name: 'Sell back', text: 'Towers sell for 75%', v: 0.75 }],
      [{ id: 'freePin', name: 'First Pin', text: 'Your first Pin costs 25 less', v: 25 }, { id: 'bossLife', name: 'Boss life', text: 'A boss kill gives 1 life', v: 1 }],
      [{ id: 'killGold', name: 'Kill gold', text: '+5% gold from kills', v: 0.05 }, { id: 'freeUp', name: 'First upgrade', text: 'Your first upgrade costs 25 less', v: 25 }]] },
    pin: { name: 'Pin', rows: [
      [{ id: 'pinRange', name: 'Long Pin', text: 'Range +0.1', v: 0.1 }, { id: 'pinCost', name: 'Cheap Pin', text: 'Costs 5 less', v: 5 }],
      [{ id: 'pinDouble', name: 'Double', text: 'Every 8th shot hits twice', v: 8 }, { id: 'pinTriR', name: 'Wide Triple', text: 'Triple Shot range +0.2', v: 0.2, fork: 'b' }],
      [{ id: 'pinSee', name: 'Sharp Eye', text: 'Quick Pins see hidden bugs' }, { id: 'pinAir', name: 'Sky Pin', text: '+0.5 hit on flyers', v: 0.5, fork: 'a' }]] },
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
      [{ id: 'lampSee', name: 'Bright Eye', text: 'Light +0.5 for seeing', v: 0.5 }, { id: 'lampFar', name: 'Farther Light', text: 'See Far light +0.2', v: 0.2, fork: 'a' }],
      [{ id: 'lampStun', name: 'Stun', text: 'Every 4th spark stuns 0.15 s', v: 0.15 }, { id: 'lampGlow', name: 'Warmer Glow', text: 'Warm Glow +20% (25% -> 30% faster)', v: 0.2, fork: 'b' }]] },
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
  // v1.128.0 (towers-bases section 2; the Honey Pot's gold boxes swapped for boxes that pay no gold)
  TREE.flytrap = { name: 'Flytrap', rows: [
      [{ id: 'ftRange', name: 'Long Vine', text: 'Range +0.3', v: 0.3 }, { id: 'ftCost', name: 'Cheap Trap', text: 'Costs 15 less', v: 15 }],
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
      [{ id: 'honLid', name: 'Sticky Lid', text: 'Honey Trail reach +0.2', v: 0.2 }, { id: 'honCost', name: 'Cheap Pot', text: 'Costs 15 less', v: 15 }],
      [{ id: 'honHive', name: 'Busy Bees', text: 'Bee Hive pays 50 a wave (same total)', v: 50, fork: 'a' }, { id: 'honTrail', name: 'Wide Trail', text: 'Honey Trail reach 1.6', v: 1.6, fork: 'b' }],
      [{ id: 'honFirst', name: 'Head Start', text: 'A new pot pays 10 at the next wave start (from what it holds)', v: 10 }, { id: 'honSmell', name: 'Sweet Smell', text: 'Ground bugs within 1.2 of a pot walk 10% slower', v: 0.1 }]] };
  var BRANCHES = DATA.BRANCHES = ['common', 'pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'sling', 'flytrap', 'tack', 'pepper', 'sugar', 'mirror', 'trap', 'candle', 'torch', 'fan', 'sniper', 'rod', 'barrel', 'honey'];
})(typeof window !== 'undefined' ? window : globalThis);
