// Pip Knights24 ch8 world (K4): the North Road (B strip, bottom-up climb to the Crag Pass). Main path: the Crag Caves
// (dungeon, Iron Wolves), Linnet's duel #3 at the crag foot, the Crag Pass battle (the front moves north a row) and the
// Chain Bell (end, 3 parts).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    b_northroad: { style: 'B', shape: 'serpent', shape: 'serpent', shape: 'serpent', shape: 'serpent', dir: 'up', place: 'northroad', chapter: 'ch8', name: 'North Road', start: 'northfoot', end: 'passtop', boss: 'bell', travel: 'northfoot',
      front: [['c8_linnet3', 5], ['c8_done', 11]],
      zones: [{ id: 'road', name: 'Pine Road', groups: ['northroad_g1', 'northroad_g2'], drops: ['iron'] },
        { id: 'snow', name: 'Snow Line', groups: ['northroad_g3'], drops: ['claspiron', 'runeshard'], only: 'Rune Shards fall from the snow line eagles.' }],
      stops: {
        northfoot: { x: 20, y: 92, zone: 'road', kind: 'camp', name: 'North Foot' },
        back: { x: 4, y: 78, zone: 'road', kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'north' } },
        n1: { x: 52, y: 92, zone: 'road', kind: 'fight', name: 'Hound Track', group: 'northroad_g1' },
        n2: { x: 84, y: 84, zone: 'road', kind: 'fight', name: 'Pine Gate', group: 'northroad_g2', clasp: { kind: 'camp', name: 'Pine Camp', group: null } },
        caves: { x: 24, y: 66, zone: 'road', kind: 'dungeon', name: 'Crag Caves', dungeon: 'd_cragcaves', main: true },
        cragfoot: { x: 60, y: 64, zone: 'road', kind: 'event', name: 'Crag Foot', seat: 'linnet', duel: 'du_linnet3', sets: 'c8_linnet3', main: true },
        n3: { x: 86, y: 44, zone: 'snow', kind: 'fight', name: 'Eagle Shelf', group: 'northroad_g3', clasp: { kind: 'camp', name: 'Shelf Camp', group: null } },
        passfield: { x: 46, y: 38, zone: 'snow', kind: 'army', name: 'Crag Pass', battle: 'ab_cragpass' },
        bell: { x: 14, y: 22, zone: 'snow', kind: 'boss', name: 'Chain Bell', group: 'b_northroad_boss', sets: 'c8_done', main: true },
        passtop: { x: 46, y: 5, zone: 'snow', kind: 'edge', name: 'Gallowcrag', to: { board: 'b_gallowcrag', stop: 'fieldcamp' }, main: true }
      },
      edges: [['northfoot', 'back'], ['northfoot', 'n1'], ['northfoot', 'n2'], ['n1', 'caves'], ['n1', 'cragfoot'], ['n2', 'cragfoot'],
        ['caves', 'cragfoot', { need: { flag: 'c8_wolves', hint: 'The Iron Wolves hold the pass. Clear the caves.', who: 'aled' } }],
        ['cragfoot', 'n3'], ['cragfoot', 'passfield'], ['n3', 'bell'], ['passfield', 'bell'],
        ['bell', 'passtop', { need: { flag: 'c8_done', hint: 'The Chain Bell bars the pass.', who: 'aled' } }]],
      looks: [['c8_linnet3', 'linnet'], ['c8_done', 'thaw']] }
  });

  RPG.k24Add('groups', {
    northroad_g1: G(['ironhound', 'ironhound'], ['claspbow']),
    northroad_g2: G(['claspknight', 'ironhound'], ['claspgunner']),
    northroad_g3: G(['crageagle', 'crageagle'], ['crageagle', 'claspmage']),
    b_northroad_boss: G(['chainbell'], ['chainguard', 'chainguard'], 'chainbell')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
