// Pip Knights24 army data (K2): squad kinds, seat features, the 24 seats' army roles and base troops, and the
// army's own numbers. Data only. Shapes: CONTRACT.md sec 4 (army.roles = { role, troops }).
// Troops of a seat = troops (base) + floor(level / 4). A seat after the leader adds half its troops and its feature.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  // Kinds. beats: x1.5 on that kind. support: cannot lead a squad. area: hits a square + its 4 neighbours.
  RPG.k24Add('army.kinds', {
    foot: { name: 'Foot', move: 3, range: [1, 1], beats: 'horse' },
    horse: { name: 'Horse', move: 5, range: [1, 1], beats: 'bow', x2: 'rune' },
    bow: { name: 'Bow', move: 3, range: [2, 3], beats: 'foot', hillRange: 1 },
    rune: { name: 'Rune', move: 3, range: [2, 2], beats: null, area: true },
    supply: { name: 'Supply', support: true },
    scout: { name: 'Scout', support: true },
    works: { name: 'Works', support: true },
    bell: { name: 'Bell', support: true },
    // battle-only kinds (never a seat): the miners' cart (escort) and a gate (Market Gate; noPower: powers cannot hit it)
    cart: { name: 'Cart', move: 2, range: [0, 0], beats: null, still: false },
    gate: { name: 'Gate', move: 0, range: [0, 0], beats: null, noPower: true }
  });
  // What a seat gives when it is NOT the leader. Same feature twice stacks.
  RPG.k24Add('army.feats', {
    foot: { id: 'shields', name: 'Shields', text: '+1 def', def: 1 },
    horse: { id: 'riders', name: 'Riders', text: '+1 move', move: 1 },
    bow: { id: 'archers', name: 'Archers', text: '+2 attack', atk: 2 },
    rune: { id: 'spark', name: 'Rune spark', text: '+1 on every hit', spark: 1 },
    supply: { id: 'mend', name: 'Mend', text: '+3 troops each turn', mend: 3 },
    scout: { id: 'path', name: 'Pathfinder', text: 'wood and fen cost 1, +1 move', move: 1, path: 1 },
    works: { id: 'sappers', name: 'Sappers', text: 'x2 on gates, +1 def', sap: 1, def: 1 },
    bell: { id: 'rally', name: 'Rally', text: '+1 move, +2 attack', move: 1, atk: 2 }
  });
  RPG.k24Add('army.roles', {
    hedda: { role: 'rune', troops: 8, look: { skin: '#f3d2b6', hair: '#c2552f', coat: '#b8392c' } },
    ewan: { role: 'foot', troops: 14, look: { skin: '#f0c9a6', hair: '#6b4a2b', coat: '#4b6b8c' } },
    tansy: { role: 'supply', troops: 6, look: { skin: '#f3d2b6', hair: '#d8a43a', coat: '#5f8a3a' } },
    rook: { role: 'scout', troops: 8, look: { skin: '#e8bf98', hair: '#2f2a26', coat: '#5f696f' } },
    ottilie: { role: 'foot', troops: 13, look: { skin: '#d9a77f', hair: '#3e3022', coat: '#842519' } },
    wat: { role: 'works', troops: 7, look: { skin: '#e8bf98', hair: '#9a7a52', coat: '#7a6450' } },
    wyn: { role: 'bow', troops: 10, look: { skin: '#f0c9a6', hair: '#5a4632', coat: '#3f6125' } },
    clem: { role: 'bell', troops: 5, look: { skin: '#f3d2b6', hair: '#e0d8c4', coat: '#33506d' } },
    marta: { role: 'scout', troops: 6, look: { skin: '#f0c9a6', hair: '#3b2617', coat: '#7f9bb8' } },
    dunstan: { role: 'foot', troops: 14, look: { skin: '#e8bf98', hair: '#5a4632', coat: '#33506d' } },
    bee: { role: 'supply', troops: 6, look: { skin: '#c68660', hair: '#2f2a26', coat: '#d8a43a' } },
    kit: { role: 'scout', troops: 5, look: { skin: '#f3d2b6', hair: '#a8743a', coat: '#8fb46a' } },
    mags: { role: 'works', troops: 8, look: { skin: '#d9a77f', hair: '#7a6450', coat: '#4b6b8c' } },
    iolo: { role: 'rune', troops: 8, look: { skin: '#f0c9a6', hair: '#e0d8c4', coat: '#4b6b8c' } },
    rosamund: { role: 'supply', troops: 6, look: { skin: '#f3d2b6', hair: '#d8a43a', coat: '#842519' } },
    ned: { role: 'horse', troops: 12, look: { skin: '#c68660', hair: '#3e3022', coat: '#7a6450' } },
    sorrel: { role: 'bow', troops: 10, look: { skin: '#f3d2b6', hair: '#9a3b22', coat: '#5f8a3a' } },
    nell: { role: 'works', troops: 9, look: { skin: '#e8bf98', hair: '#2f2a26', coat: '#9aa3a8' } },
    anselm: { role: 'rune', troops: 8, look: { skin: '#d9a77f', hair: '#7a6450', coat: '#7a6450' } },
    horne: { role: 'horse', troops: 13, look: { skin: '#f0c9a6', hair: '#a8743a', coat: '#3f6125' } },
    wilda: { role: 'scout', troops: 6, look: { skin: '#c68660', hair: '#5a2a1d', coat: '#d8a43a' } },
    tam: { role: 'foot', troops: 12, look: { skin: '#e8bf98', hair: '#c2a070', coat: '#5f8a3a' } },
    saffi: { role: 'rune', troops: 9, look: { skin: '#f3d2b6', hair: '#2a2040', coat: '#33506d' } },
    linnet: { role: 'horse', troops: 13, look: { skin: '#f3d2b6', hair: '#d8a43a', coat: '#b8392c' } }
  });
  // The army's own numbers (only K2 reads them; not shared, so not in tune.js).
  // def: every squad's base def. ground: def bonus and move cost per ground letter (see battles-*.js).
  // smithy / runehall: castle-room bonuses (DESIGN 7.3) when the room is built. cmdDef: a foe commander's def.
  RPG.k24Add('army.tune', { rules: {
    def: 3, minDef: 1, maxSeats: 3, cmdDef: 1, smithy: 2, runehall: 1, gateSap: 2, hintAfter: 2,
    ground: {
      '.': { name: 'field', def: 0, cost: 1 }, r: { name: 'road', def: 0, cost: 1 },
      w: { name: 'wood', def: 1, cost: 2, path: 1 }, m: { name: 'fen', def: 0, cost: 2, path: 1 },
      h: { name: 'hill', def: 1, cost: 1 }, f: { name: 'fort', def: 2, cost: 1 },
      W: { name: 'wall', def: 2, cost: 1 }, k: { name: 'keep', def: 2, cost: 1 },
      '=': { name: 'bridge', def: 0, cost: 1 }, '~': { name: 'river', def: 0, cost: 99 },
      X: { name: 'crag', def: 0, cost: 99 }
    },
    gold: { win: 1, rosamund: 0.25 }
  } });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
