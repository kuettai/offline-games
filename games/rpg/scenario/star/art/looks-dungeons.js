// Pip Star Crew dungeon looks (RPG-RULES 4): each dungeon has its own look. One tileSets entry per dungeon, named after it; a room or
// dungeon picks it with `look`. Light mode only. Owner: rpg-rules dungeons job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P;
  var A = root.RPGStarArt = root.RPGStarArt || {};
  A.tileSets = A.tileSets || {};

  // ---- ch1-3 (dungeons job a) ----
  // ch1 Old Pump Works: pale concrete, teal tiled walls, copper pipes, clear sump water.
  A.tileSets.pumpworks = { floor: '#ebe6d8', floor2: '#ded8c5', wall: '#86a9ad', wallTop: '#5fcfcf', gate: P.orange, crack: P.stone2, lock: '#ff9e6b',
    exit: P.lime, door: P.lemon, pipe: '#e0955a', wet: '#a9def2', crate: '#d8b07a', shelf: P.orange, table: P.sand2, tree: '#9ad56b', trunk: '#b07a4a',
    house: '#ffffff', roof: P.pink, well: P.sky, bed: P.sky, sheet: P.white, fence: P.sand2 };
  // ch2 Moth Cave: warm sand floor, sandstone walls topped with lilac crystal, glow caps, sand-fall cracks.
  A.tileSets.mothcave = { floor: '#f3e0b8', floor2: '#ead2a3', wall: '#bb9f7e', wallTop: '#c7b2ff', gate: P.orange, crack: P.sand2, lock: P.pink,
    exit: P.lime, door: P.lemon, tree: '#d7c6ff', trunk: '#f4e6c8', crate: '#cdb48e', wet: '#bfeaf0', pipe: P.stone2, shelf: P.sand2, table: P.sand2,
    house: '#ffffff', roof: P.pink, well: P.sky, bed: P.sky, sheet: P.white, fence: P.sand2 };
  // ch3 Wreck of the Gull: sun-bleached deck planks, tarred brown hull, sail-blue rails, bilge water, cargo crates.
  A.tileSets.c3_wreck = { floor: '#f0d5a8', floor2: '#e5c795', wall: '#8e6e5a', wallTop: '#7fc3e8', gate: P.orange, crack: P.stone2, lock: P.red,
    exit: P.lime, door: P.lemon, wet: '#93d3ea', crate: '#d69d5a', table: P.sand2, shelf: P.orange, tree: '#8fd3a0', trunk: '#b07a4a', pipe: P.stone2,
    house: '#ffffff', roof: P.pink, well: P.sky, bed: P.sky, sheet: P.white, fence: P.sand2 };
  // (keep this gap)
  // (keep this gap)

  // ---- ch4-6 (dungeons job b) ----

})(typeof window !== 'undefined' ? window : globalThis);
