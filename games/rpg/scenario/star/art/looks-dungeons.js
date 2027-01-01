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
  // ch4 Lab 0, the top floor: dusty old offices. Warm dust floor, lavender-grey walls, wooden shelves and desks.
  A.tileSets.c4_lab0 = { floor: '#f3eee4', floor2: '#e9e1d2', wall: '#a99cc6', wallTop: '#8679b8', house: '#ffffff', roof: P.peri, well: P.sky,
    exit: P.lime, door: P.lemon, gate: P.orange, crack: P.stone2, lock: P.orange, shelf: '#d2b88e', bed: '#c9c2e2', sheet: '#ffffff',
    table: '#dcc49a', pipe: '#b7acd6', fence: P.stone2, wet: '#c6e8f2', tree: '#b5dc98', trunk: '#a87b52', crate: '#dfc79c' };
  // ch4 Lab 1, deep under the Pod Hall: roots have grown through it. Pale green ground, mossy walls, orange pipes.
  A.tileSets.c4_lab1 = { floor: '#e8f3e1', floor2: '#dbebd2', wall: '#86a877', wallTop: '#5f8d58', house: '#ffffff', roof: P.mint, well: P.sky,
    exit: P.lime, door: P.lemon, gate: P.orange, crack: '#b9a07a', lock: P.pink, shelf: '#c8b08a', bed: '#cfe3c2', sheet: '#ffffff',
    table: '#cdb58c', pipe: P.orange, fence: '#a88c66', wet: '#c6ecb0', tree: '#8fd06c', trunk: '#9a6b45', crate: '#c9b48f' };
  // ch5 Ice Vents: white snow floor, pale blue ice walls, frozen rocks and slush pools, warm steam pipes.
  A.tileSets.c5_icevents = { floor: '#f5fafd', floor2: '#e6f2f9', wall: '#a6c6dd', wallTop: '#72a7d2', house: '#ffffff', roof: P.sky, well: P.aqua,
    exit: P.lime, door: P.lemon, gate: P.aqua, crack: '#d6ecf8', lock: P.peri, shelf: '#c9dcea', bed: '#d8e8f4', sheet: '#ffffff',
    table: '#cfe1ee', pipe: P.orange, fence: '#b3c3d2', wet: '#bfe4f6', tree: '#bfe6d8', trunk: '#9db4c6', crate: '#d3ebf8' };
  // ch6 Ring Station: pale steel decks, periwinkle hull walls, mint pipes, white sleep pods and little garden plants.
  A.tileSets.c6_ring = { floor: '#eff1f7', floor2: '#e3e7f2', wall: '#959dc0', wallTop: P.peri, house: '#ffffff', roof: P.peri, well: P.mint,
    exit: P.lime, door: P.lemon, gate: P.orange, crack: '#c6ccdf', lock: P.pink, shelf: '#c8cee2', bed: '#bfeee2', sheet: '#ffffff',
    table: '#d5daea', pipe: P.mint, fence: '#aab1cc', wet: '#bde8f2', tree: '#9ee07a', trunk: '#a87b52', crate: '#d7dcea' };

})(typeof window !== 'undefined' ? window : globalThis);
