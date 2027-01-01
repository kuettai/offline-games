// Pip Star Crew town looks (RPG-RULES 3): each town has its own palette from its chapter theme. One tileSets entry per town, named after it; a room or
// town picks it with `look`. Light mode only. Owner: rpg-rules towns job.
// Each town has an outdoor set (its name) and an inside set (its name + 'In') for its shops and inns.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P;
  var A = root.RPGStarArt = root.RPGStarArt || {};
  A.tileSets = A.tileSets || {};
  // shared keys every set fills the same way (exit, doors, locks)
  function set(o) { return Object.assign({ exit: P.lime, door: P.lemon, gate: P.orange, crack: P.stone2, lock: P.orange, sheet: P.white }, o); }

  // ch1 Ember Dome: a round dome plaza of hot sand under two suns; terracotta rims, coral roofs, copper pipes.
  A.tileSets.ember = set({ floor: '#fbe4b4', floor2: '#f7d79a', wall: '#d39a6a', wallTop: '#ff9a5c', house: '#fff3df', roof: '#ff7a5c', well: P.sky,
    pipe: '#d4a373', fence: P.sand2, table: P.sand2, shelf: P.orange, bed: P.sky, wet: '#9fd8f0', tree: '#b5d96a', trunk: '#b07a4a', crate: '#e7ad6c' });
  A.tileSets.emberIn = set({ floor: '#f6cf9a', floor2: '#efc189', wall: '#c88a5c', wallTop: '#ffd9a8', house: '#fff3df', roof: '#ff7a5c', well: P.sky,
    shelf: '#ff9a5c', bed: '#ffb3a0', table: '#e3a66a', pipe: '#d4a373', fence: P.sand2, crate: '#e7ad6c', tree: '#b5d96a', trunk: '#b07a4a' });

  // ch2 Wellspring: an oasis on the Wind Road; a blue pool ringed by palms, pale sand, teal caravan awnings.
  A.tileSets.wellspring = set({ floor: '#fdf1d2', floor2: '#f7e5b9', wall: '#d8bd8e', wallTop: '#9ad56b', house: '#fffaf0', roof: '#3fc1c0', well: P.sky,
    pipe: P.stone2, fence: '#d9a55f', table: P.sand2, shelf: '#3fc1c0', bed: P.sky, wet: '#7fd3ea', tree: '#6cc45a', trunk: '#c08a52', crate: '#e3b778' });
  A.tileSets.wellspringIn = set({ floor: '#f8e3b6', floor2: '#f1d7a2', wall: '#c9a877', wallTop: '#c8ecd0', house: '#fffaf0', roof: '#3fc1c0', well: P.sky,
    shelf: '#3fc1c0', bed: '#9ad56b', table: '#e3b778', pipe: P.stone2, fence: '#d9a55f', crate: '#e3b778', tree: '#6cc45a', trunk: '#c08a52' });

  // ch3 Saltmarket: a wide open deck on stilts over the Salt Sea; white salt planks, pale blue brine and roofs.
  A.tileSets.saltmarket = set({ floor: '#fbfdfe', floor2: '#ecf5fa', wall: '#bcd3e2', wallTop: '#e3f2f9', house: '#ffffff', roof: '#8ecbed', well: P.sky,
    pipe: '#c9d9e4', fence: '#c9d9e4', table: '#dfe9ef', shelf: '#8ecbed', bed: '#bfe6f5', wet: '#c4e8f6', tree: '#a8dccf', trunk: '#c9bfae', crate: '#eee6d6' });
  A.tileSets.saltmarketIn = set({ floor: '#f3f0e8', floor2: '#e9e4d8', wall: '#b7cad8', wallTop: '#eef6fb', house: '#ffffff', roof: '#8ecbed', well: P.sky,
    shelf: '#8ecbed', bed: '#c4e8f6', table: '#dcd3c2', pipe: '#c9d9e4', fence: '#c9d9e4', crate: '#eee6d6', tree: '#a8dccf', trunk: '#c9bfae' });

  // ch4 Lab Camp: a dig camp on the sand over the Buried Lab; canvas tents, crates, and a pit that glows lab violet.
  A.tileSets.labcamp = set({ floor: '#f3e3c0', floor2: '#ead6a6', wall: '#b6bbec', wallTop: '#d6daf6', house: '#fff7e8', roof: '#ffa36b', well: P.sky,
    pipe: P.stone2, fence: P.sand2, table: P.sand2, shelf: P.orange, bed: P.peri, wet: '#cbc7f4', tree: '#a3c46a', trunk: '#9a7a52', crate: '#dcae6e' });
  A.tileSets.labcampIn = set({ floor: '#f1dcae', floor2: '#e8cf9a', wall: '#d2a872', wallTop: '#fff0cf', house: '#fff7e8', roof: '#ffa36b', well: P.sky,
    shelf: '#ffa36b', bed: '#c3c6f4', table: '#dcae6e', pipe: P.stone2, fence: P.sand2, crate: '#dcae6e', tree: '#a3c46a', trunk: '#9a7a52' });

  // ch5 Brindle Base: a moon base in the snow; snow lanes between drifts, white domes with sky roofs, green planters.
  A.tileSets.brindle = set({ floor: '#f5fafd', floor2: '#e6f2f9', wall: '#aebfd0', wallTop: '#d4e9f6', house: '#ffffff', roof: '#6fb6e8', well: '#9ad56b',
    pipe: P.stone2, fence: '#c6dcea', table: P.sand2, shelf: '#6fb6e8', bed: P.sky, wet: '#d2ecf8', tree: '#a9dcc6', trunk: '#8aa0b4', crate: '#dfecf5' });
  A.tileSets.brindleIn = set({ floor: '#eef3f8', floor2: '#e2eaf3', wall: '#a9b9cc', wallTop: '#ffffff', house: '#ffffff', roof: '#6fb6e8', well: '#9ad56b',
    shelf: '#ff9a7a', bed: '#ffc9a8', table: '#c9d6e2', pipe: P.stone2, fence: '#c6dcea', crate: '#dfecf5', tree: '#9ad56b', trunk: '#8aa0b4' });

  // ch6 Drift Dock: hull corridors of a ring station in the sky; pale steel, periwinkle trim, green roots in the core.
  A.tileSets.driftdock = set({ floor: '#e7ebf6', floor2: '#f2f4fb', wall: '#c3c9e0', wallTop: '#a9b0e6', house: '#ffffff', roof: P.peri, well: P.mint,
    pipe: '#b8c1de', fence: '#c3c9e0', table: '#d3d8ea', shelf: P.peri, bed: P.aqua, wet: '#cfe9ff', tree: '#7cbf59', trunk: '#8a6a4a', crate: '#d8def0' });
  A.tileSets.driftdockIn = set({ floor: '#eceaf8', floor2: '#e1def3', wall: '#b9bedb', wallTop: '#f4f2ff', house: '#ffffff', roof: P.peri, well: P.mint,
    shelf: '#a9b0e6', bed: '#bdf0ee', table: '#cfd4ea', pipe: '#b8c1de', fence: '#c3c9e0', crate: '#d8def0', tree: '#7cbf59', trunk: '#8a6a4a' });
})(typeof window !== 'undefined' ? window : globalThis);
