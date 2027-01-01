// Pip Ember & Ribbon dungeon looks (RPG-RULES 4): each dungeon has its own look. One tileSets entry per dungeon, named after it; a room or
// dungeon picks it with `look`. Light mode only. Owner: rpg-rules dungeons job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.tileSets = A.tileSets || {};

  // ---- ch1-5 backstage (dungeons job a) ----
  function set(o) { var b = { house: '#e8c9a8', roof: P.orange, well: P.sky, sheet: P.white, gate: P.orange, exit: P.lime, door: P.lemon, lock: P.lemon }; for (var k in o) b[k] = o[k]; return b; }
  // Ember Bridge: warm ash stone, ember-orange wall tops, glowing cinder pools.
  A.tileSets.c1_bridge = set({ floor: '#f3dfca', floor2: '#ead0b6', wall: '#c99a7e', wallTop: '#e8794a', crack: '#a9775c', lock: '#ffb46b',
    shelf: '#c98f63', bed: '#e3a98a', table: '#c98f63', pipe: '#b98a74', fence: '#b07a5a', wet: '#ffc27a', tree: '#e3b25a', trunk: '#9c6a48', crate: '#d69a62' });
  // Sea Cave: pale sand, sea-glass walls, tide pools.
  A.tileSets.c2_seacave = set({ floor: '#eef3e6', floor2: '#e1ead8', wall: '#8fc3c8', wallTop: '#4fa7b3', crack: '#6f9ea5', door: '#ffe9a8', lock: '#ffd36e',
    shelf: '#a7c7b5', bed: '#c8e3dc', table: '#b5d3c5', pipe: '#86b8b8', fence: '#9cb8a2', wet: '#9fdcf0', tree: '#7fcfa8', trunk: '#6f9a86', crate: '#d9c39a' });
  // Stage Alley: pink brick, lamp-lemon light, crates and pipes.
  A.tileSets.c3_alley = set({ floor: '#f6e2e2', floor2: '#efd3d6', wall: '#d48e96', wallTop: '#9b5c86', crack: '#b47380', door: '#ffe36e', lock: '#ffd06b',
    shelf: '#c88a6c', bed: '#f0b7c8', table: '#d9a57a', pipe: '#9aa6b8', fence: '#a9798a', wet: '#b9d9f0', tree: '#9fcf7a', trunk: '#8f6a58', crate: '#deb27a' });
  // Stag glade: mossy pale green, leaf walls, blue lantern lock.
  A.tileSets.c4_glade = set({ floor: '#eef5de', floor2: '#e0ecc9', wall: '#93b56b', wallTop: '#5f8f4a', crack: '#7a9a5a', door: '#fff0a0', lock: '#9fd3ff',
    shelf: '#b59a6a', bed: '#cfe0a8', table: '#b9a070', pipe: '#8fa87a', fence: '#a58a5a', wet: '#a8def2', tree: '#7cc86a', trunk: '#9a7048', crate: '#c9ab74' });
  // Old Shrine: lavender stone, gold trim, candle tables.
  A.tileSets.c4_shrine = set({ floor: '#f1ecf6', floor2: '#e6def0', wall: '#b3a3cc', wallTop: '#8e78ad', crack: '#9486ab', door: '#f3d27a', lock: '#e3a93f',
    shelf: '#c7a86e', bed: '#dccbe8', table: '#e3c78a', pipe: '#a99cc0', fence: '#b2a08a', wet: '#c5e3f3', tree: '#a9d39a', trunk: '#8a7260', crate: '#d7bf90' });
  // Backstage: cream boards, velvet walls, rig pipes and prop crates.
  A.tileSets.c5_backstage = set({ floor: '#fbefdc', floor2: '#f3e1c7', wall: '#c77e8e', wallTop: '#9b2f4a', crack: '#a8606e', door: '#ffe36e', lock: '#ffb547',
    shelf: '#b98a62', bed: '#f3b5c4', table: '#d7a46a', pipe: '#a0a3b5', fence: '#a87a60', wet: '#b6dcf2', tree: '#a6d47c', trunk: '#8f6a4f', crate: '#e0b070' });
  // (keep this gap)
  // (keep this gap)

  // ---- ch5 grand stage-ch7 (dungeons job b) ----
  // The Grand Stage: honey stage boards, gilt walls, rose curtain tops, prop crates.
  A.tileSets.c5_grandstage = { floor: '#f4dfae', floor2: '#ebd096', wall: '#d6a85e', wallTop: '#f07e98', gate: P.orange, crack: '#b5874a', lock: '#ff9fbd',
    exit: P.lime, door: P.lemon, crate: '#e0b070', shelf: '#c98fd8', bed: '#ffc2d4', sheet: P.white, table: P.sand2, wet: '#ffd9a8', tree: '#9fdc8a', trunk: '#b07a4a' };
  // Thornfield: pale trampled wheat, straw walls, green hedge tops, thorn bushes, hay bales, a blue ditch.
  A.tileSets.c6_thornfield = { floor: '#f3e8b4', floor2: '#ecdc98', wall: '#cfae66', wallTop: '#9ccc62', gate: P.orange, crack: '#a88848', lock: '#e9b85a',
    exit: P.lime, door: P.lemon, tree: '#7cbf5a', trunk: '#9a6a3e', crate: '#f0cf6a', wet: '#a8dcef' };
  // The Valley Front: pale trench clay, sandbag walls, banner-red tops, khaki crates.
  A.tileSets.c6_front = { floor: '#eadac0', floor2: '#dfcba9', wall: '#b59a78', wallTop: '#ee7a66', gate: P.orange, crack: '#8f7558', lock: '#f2a85c',
    exit: P.lime, door: P.lemon, crate: '#cdb98a', table: '#c8a774', shelf: '#b9c48e', bed: '#c9d9a8', sheet: P.white, wet: '#b6dce8' };
  // The Sealed Forge: pale ash stone, warm clay walls, ember-orange tops, glowing slag, copper pipes.
  A.tileSets.c7_forge = { floor: '#f1e2d6', floor2: '#e7d2c2', wall: '#c2a08e', wallTop: '#ffa268', gate: P.orange, crack: '#9a7866', lock: '#ffc46b',
    exit: P.lime, door: P.lemon, wet: '#ffbf80', pipe: '#d98a5a', crate: '#b8a6a0', tree: '#c9b27a', trunk: '#8a6a4e' };
  // Cinder Keep, low floors: scrubbed flagstones, grey walls, slate-blue tops, barrels, linen, wash tubs.
  A.tileSets.c7_lowkeep = { floor: '#ebe6dc', floor2: '#e0d9cc', wall: '#aca399', wallTop: '#86a3d2', gate: P.orange, crack: '#877d72', lock: '#9fc0ea',
    exit: P.lime, door: P.lemon, crate: '#c99a6a', bed: '#cfe0f4', sheet: P.white, table: '#d4b98e', wet: '#bfe6f4', shelf: '#b49a7a' };
  // Cinder Keep, high floors: pale marble, lilac walls, violet tops, mirror pools, palms in pots.
  A.tileSets.c7_highkeep = { floor: '#f4f0fa', floor2: '#e9e3f4', wall: '#bbaed2', wallTop: '#b08cff', gate: P.orange, crack: '#8f82a8', lock: '#d6c2ff',
    exit: P.lime, door: P.lemon, wet: '#cfe9ff', tree: '#8fd3a0', trunk: '#b68a5a', crate: '#d8c6a0', shelf: '#c7a0e8' };
  // Pell Sea Cave, deep pool: pearl sand, coral-pink rock, sea-green tops, deep aqua water, coral heads.
  A.tileSets.c7_seacave = { floor: '#f8ebe2', floor2: '#f0ddd0', wall: '#d4ac9c', wallTop: '#72cdb8', gate: P.orange, crack: '#a8837a', lock: '#ffb3a0',
    exit: P.lime, door: P.lemon, wet: '#86d2ea', crate: '#ff9f8c', tree: '#8ad7b0', trunk: '#c49478' };

})(typeof window !== 'undefined' ? window : globalThis);
