// Pip Knights24 dungeon kit (RPG-RULES 4, 2027-01-01): each dungeon is a small ROOM GRAPH, not a tile grid.
// map: { start, rooms: { id: { name, at: [col, row], kind, foes, chests, key?, lever?, camp?, boss? } },
//        doors: [[roomA, roomB, { lock?: keyId, lever?: leverId, secret?: leverId }]], keys: { id: name }, levers: { id: lever } }
// kind: 'mouth' (the way in and out), 'hall', 'side', 'dead' (a dead end, loot), 'secret' (hidden until a lever or
// search in ANOTHER room), 'camp' (one rest, rule 6), 'boss'. Doors join rooms next to each other on the grid.
// A lever is text, or { text, verb, set, order, wrong } (a set of valves turned in order; a wrong one resets the set).
// A chest: { items, gold, mats, secret?, was? } (was: the old save's chest key 'k1'..'k4', so old saves keep it taken).
// The pure rules (moving, taking, old saves) are in dgmap.js; world/check.js checks every map.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;
  // room(name, [col, row], kind, extra) -> a room
  RPG.k24Room = function (name, at, kind, o) {
    var r = { name: name, at: at, kind: kind, foes: [], chests: {} };
    Object.keys(o || {}).forEach(function (k) { r[k] = o[k]; });
    if (kind === 'camp') r.camp = true;
    return r;
  };
  // foe(id, group) -> a walking foe in a room (the save key is roomId + '.' + id)
  RPG.k24Foe = function (id, group) { return { id: id, group: group }; };
  // Each dungeon's palette (bg name), light mode: floor, wall, ink, accent (map boxes, doors, the current room).
  RPG.k24DgLook = {
    reeds: { floor: '#e7f0d4', wall: '#7f9a5a', ink: '#2f4a22', mark: '#c9962a' },
    ruin: { floor: '#e6ecef', wall: '#7f8f9c', ink: '#2c3a46', mark: '#3f7fa6' },
    mine: { floor: '#f1e4cf', wall: '#9a7650', ink: '#4a3018', mark: '#d07a2a' },
    mill: { floor: '#eef0e0', wall: '#8c8a5e', ink: '#3b3a1e', mark: '#4f8fb0' },
    sewer: { floor: '#e8eadb', wall: '#7c8466', ink: '#343a26', mark: '#b88a2a' },
    siege: { floor: '#f0e6df', wall: '#9c7467', ink: '#472a22', mark: '#b8392c' },
    cave: { floor: '#e9eef4', wall: '#7f8ea3', ink: '#27344a', mark: '#5a8fc4' },
    keep: { floor: '#ece7ee', wall: '#857593', ink: '#33283f', mark: '#8d4fa6' },
    void: { floor: '#f2f2f2', wall: '#9a9a9a', ink: '#333333', mark: '#6f5a4a' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
