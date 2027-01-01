// Pip Ember & Ribbon town looks (RPG-RULES 3): each town has its own palette from its chapter theme. One tileSets entry per town, named after it; a room or
// town picks it with `look`. Light mode only. Owner: rpg-rules towns job.
// Each town has an outside set (the walkable square) and an inside set (its houses, inns and tents), so no two towns share colours.
(function (root) {
  'use strict';
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.tileSets = A.tileSets || {};
  var EXIT = '#a3b45a', DOOR = '#f3bf55', STONE = '#a88d7c';
  // Fill the keys a set leaves out (gate, crack, lock, sheet, pipe) so every tile draws in the town's own colours.
  function set(o) {
    o.exit = o.exit || EXIT; o.door = o.door || DOOR; o.wall = o.wall || STONE; o.sheet = o.sheet || '#fffaf2';
    o.gate = o.gate || o.crate; o.crack = o.crack || o.wall; o.lock = o.lock || o.door; o.pipe = o.pipe || o.wall;
    o.shelf = o.shelf || o.crate; o.bed = o.bed || o.roof; o.table = o.table || o.crate; o.fence = o.fence || o.trunk;
    return o;
  }

  // ch1 Millbrook: a mill village in Ember Pass. Wheat-coloured lanes, mossy walls, red-brown roofs, a clear mill stream,
  // hay-bale crates, autumn-green trees.
  A.tileSets.millbrook = set({ floor: '#eed9b2', floor2: '#e4cc9f', wall: '#b59a80', wallTop: '#a9c46a', house: '#fff3dc', roof: '#d86a4a',
    well: '#8fc7e8', wet: '#9ed0e6', tree: '#9cc760', trunk: '#a8744a', crate: '#e8c16a', fence: '#c99a62', table: '#d9a86c' });
  A.tileSets.millbrookIn = set({ floor: '#e8c49a', floor2: '#dfb78a', wall: '#a88d7c', wallTop: '#fff1d6', house: '#fff3dc', roof: '#d86a4a',
    well: '#8fc7e8', wet: '#9ed0e6', tree: '#9cc760', trunk: '#a8744a', crate: '#d9a86c', shelf: '#e8934a', bed: '#e47a6a', table: '#c98f5a' });

  // ch2 Pell: Lila's harbour. Pale sand, whitewashed houses, sea-blue roofs, a wide sea at the quay, barrels and rope.
  A.tileSets.pell = set({ floor: '#f3e6cc', floor2: '#eadbbd', wall: '#a9b8bf', wallTop: '#8fd9e0', house: '#ffffff', roof: '#4f8fb0',
    well: '#8fd9e0', wet: '#7cc4dd', tree: '#8ccf9a', trunk: '#b08a5e', crate: '#c79a66', fence: '#d8b98a' });
  A.tileSets.pellIn = set({ floor: '#eadcc2', floor2: '#e0cfb0', wall: '#9fb2ba', wallTop: '#f4fbfc', house: '#ffffff', roof: '#4f8fb0',
    well: '#8fd9e0', wet: '#7cc4dd', tree: '#8ccf9a', trunk: '#b08a5e', crate: '#c79a66', shelf: '#6fb4c8', bed: '#8fd9e0', table: '#d8b98a', fence: '#d8b98a' });

  // ch3 Bellmarch (first visit): the stage city's market. Pink-grey cobbles, velvet roofs, a fountain, gold stall awnings.
  A.tileSets.bellmarch = set({ floor: '#e9dcd0', floor2: '#ddcdbf', wall: '#a88d7c', wallTop: '#9b2f4a', house: '#fbeedd', roof: '#b8455f',
    well: '#7fc0e0', wet: '#7fc0e0', tree: '#86b85a', trunk: '#8f6a58', crate: '#f0b860', fence: '#b9a98a' });
  A.tileSets.bellmarchIn = set({ floor: '#e7c9b8', floor2: '#ddbba8', wall: '#9b7f86', wallTop: '#fbe7ea', house: '#fbeedd', roof: '#b8455f',
    well: '#7fc0e0', wet: '#7fc0e0', tree: '#86b85a', trunk: '#8f6a58', crate: '#e3a93f', shelf: '#9b2f4a', bed: '#c86b84', table: '#e3a93f', fence: '#b9a98a' });

  // ch4 Exile Camp: the Queen's old guards in the pines. Needle-brown ground, dark pine walls, canvas tents with blue banners,
  // a campfire ring of logs.
  A.tileSets.exileCamp = set({ floor: '#dcd2b2', floor2: '#d2c6a2', wall: '#7f7a5c', wallTop: '#5f7f52', house: '#f4ecd4', roof: '#7aa7c9',
    well: '#ff9a52', wet: '#9cc9d6', tree: '#6e9a5a', trunk: '#8a6644', crate: '#b98a5a', fence: '#9a7650' });
  A.tileSets.exileCampIn = set({ floor: '#e6dcc0', floor2: '#ddd1b0', wall: '#9c8f72', wallTop: '#f2ead2', house: '#f4ecd4', roof: '#7aa7c9',
    well: '#ff9a52', wet: '#9cc9d6', tree: '#6e9a5a', trunk: '#8a6644', crate: '#b98a5a', shelf: '#7aa7c9', bed: '#8fa86a', table: '#b98a5a', fence: '#9a7650' });

  // ch4 Shrine Yard: the Old Shrine's gate. Pale temple stone, lilac wall tops, a vermilion shrine roof, a still pond,
  // blossom trees and stone lanterns.
  A.tileSets.shrineYard = set({ floor: '#ece6dc', floor2: '#e2dace', wall: '#a99a9a', wallTop: '#c9a6d8', house: '#fbf5ec', roof: '#e0654f',
    well: '#8fd0e6', wet: '#a9d8e4', tree: '#f2a6c2', trunk: '#8f6a58', crate: '#c8bfae', fence: '#d2b48c' });

  // ch5 Bellmarch (the return): festival week. Cream paving, sky-blue wall tops, gold roofs, pink bunting rails, lantern trees,
  // the stage built of red planks, a canal with two bridges.
  A.tileSets.bellmarchFest = set({ floor: '#f4e4c8', floor2: '#ecd8b6', wall: '#a88d7c', wallTop: '#8fb3d4', house: '#fffaf2', roof: '#f2a64a',
    well: '#8ccde8', wet: '#8ccde8', tree: '#f3bf55', trunk: '#9a6a4a', crate: '#c46a4a', fence: '#e45c7c' });
  A.tileSets.bellmarchFestIn = set({ floor: '#f0cfa8', floor2: '#e8c39a', wall: '#a88d7c', wallTop: '#fff4e0', house: '#fffaf2', roof: '#f2a64a',
    well: '#8ccde8', wet: '#8ccde8', tree: '#f3bf55', trunk: '#9a6a4a', crate: '#e3a93f', shelf: '#e45c7c', bed: '#ff9fb5', table: '#e3a93f', fence: '#e45c7c' });
  // The harbor district: tarred planks, deep bay water, cargo crates.
  A.tileSets.bellmarchHarbor = set({ floor: '#e6d1ad', floor2: '#dcc49c', wall: '#8f9aa0', wallTop: '#5f93a8', house: '#fffaf2', roof: '#d9534a',
    well: '#6fb2d0', wet: '#6fb2d0', tree: '#86b85a', trunk: '#8f6a58', crate: '#b98558', fence: '#8f6a58' });

  // ch6 Thornfield Camp: an army camp in dry thorn fields. Straw ground, olive tents, a stake palisade round the drill yard,
  // thorn bushes, supply crates.
  A.tileSets.thornfield = set({ floor: '#e9ddb0', floor2: '#dfd09d', wall: '#9a8a68', wallTop: '#b8a06a', house: '#f1e6c8', roof: '#8a9a5b',
    well: '#8fc7e8', wet: '#9cc9d6', tree: '#7e9a5c', trunk: '#8a5a3a', crate: '#c7995e', fence: '#a97c50' });
  A.tileSets.thornfieldIn = set({ floor: '#e2d3a8', floor2: '#d8c898', wall: '#8f8462', wallTop: '#f3ecd2', house: '#f1e6c8', roof: '#8a9a5b',
    well: '#8fc7e8', wet: '#9cc9d6', tree: '#7e9a5c', trunk: '#8a5a3a', crate: '#c7995e', shelf: '#8a9a5b', bed: '#b8a06a', table: '#a97c50', fence: '#a97c50' });

  // ch7 Cinder Vale: the old town under the keep, home. Pale ash stone, ember wall tops, deep red roofs, lamp-lit windows,
  // ember maples.
  A.tileSets.cinderVale = set({ floor: '#ece2da', floor2: '#e1d4ca', wall: '#a48878', wallTop: '#ff8a4c', house: '#fff0e0', roof: '#c94f3c',
    well: '#ffd27a', wet: '#9ccbe0', tree: '#f08a4b', trunk: '#7d5a48', crate: '#c9a27c', fence: '#b48a6a' });
  A.tileSets.cinderValeIn = set({ floor: '#ecc7a4', floor2: '#e2b994', wall: '#9a7a6a', wallTop: '#fff0e0', house: '#fff0e0', roof: '#c94f3c',
    well: '#ffd27a', wet: '#9ccbe0', tree: '#f08a4b', trunk: '#7d5a48', crate: '#c9a27c', shelf: '#e3a93f', bed: '#c94f3c', table: '#b48a6a', fence: '#b48a6a' });
})(typeof window !== 'undefined' ? window : globalThis);
