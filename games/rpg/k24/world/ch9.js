// Pip Knights24 ch9 world (K4): Gallowcrag (A: field, walls, yards, keep). Main path: the Gallowcrag Field battle, the
// walls, and the keep (dungeon: the Bound Marshal, then his Clasp Heart as form 2). Last Call rings at Ringmoot (K3/K6).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    b_gallowcrag: { style: 'A', shape: 'arrow', shape: 'arrow', shape: 'arrow', shape: 'arrow', dir: 'up', place: 'gallowcrag', chapter: 'ch9', name: 'Gallowcrag', start: 'fieldcamp', end: 'keep', boss: 'keep', travel: 'fieldcamp',
      front: [['c9_lastcall', 3], ['c9_done', 11]],
      stops: {
        fieldcamp: { x: 50, y: 92, kind: 'camp', name: 'Field Camp', scene: 'ch9_lastcall', sets: 'c9_lastcall' },
        back: { x: 14, y: 97, kind: 'edge', name: 'North Road', to: { board: 'b_northroad', stop: 'passtop' } },
        lastcall: { x: 86, y: 97, kind: 'edge', name: 'Last Call', to: { board: 'b_ringmootsiege', stop: 'hallgate' }, when: 'c9_lastcall' },
        field: { x: 50, y: 76, kind: 'army', name: 'Gallowcrag Field', battle: 'ab_gallowfield', main: true },
        wall1: { x: 8, y: 54, kind: 'fight', name: 'Gallow Wall', group: 'gallowcrag_g1', clasp: { kind: 'camp', name: 'Taken Wall', group: null } },
        wall2: { x: 92, y: 54, kind: 'fight', name: 'Bell Wall', group: 'gallowcrag_g2' },
        yards: { x: 50, y: 46, kind: 'chest', name: 'Chain Yards', loot: { items: ['downfeather', 'tonic'], mats: { claspiron: 3 } } },
        shades: { x: 26, y: 24, kind: 'fight', name: 'Shade Stair', group: 'gallowcrag_g3' },
        keep: { x: 50, y: 6, kind: 'dungeon', name: 'Gallow Keep', dungeon: 'd_gallowkeep', main: true }
      },
      edges: [['fieldcamp', 'back'], ['fieldcamp', 'lastcall'], ['fieldcamp', 'field'], ['field', 'wall1'], ['field', 'wall2'], ['wall1', 'yards'], ['wall2', 'yards'],
        ['yards', 'shades'], ['yards', 'keep', { need: { flag: 'c9_lastcall', hint: 'Clem rings the bell first: Last Call.', who: 'clem' } }], ['shades', 'keep',
          { need: { flag: 'c9_lastcall', hint: 'Clem rings the bell first: Last Call.', who: 'clem' } }]],
      looks: [['c9_lastcall', 'bells'], ['c9_done', 'bloom']] }
  });

  RPG.k24Add('groups', {
    gallowcrag_g1: G(['chainguard', 'chainguard'], ['claspgunner']),
    gallowcrag_g2: G(['claspknight', 'chainguard'], ['gallowshade', 'claspmage']),
    gallowcrag_g3: G(['gallowshade', 'gallowshade'], ['gallowshade'])
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
