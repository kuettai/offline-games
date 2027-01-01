// Pip Knights24 ch7 world (K4): the Siege of Ringmoot (A, the castle under attack). Main path: the walls, the siege
// battle, the Siege Tower (dungeon) and Warden Hask at the keep gate (end). Horne's late path walks in here; from the
// end of ch7 Sorrel's late path waits in the castle garden (no night needed).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;

  RPG.k24Add('boards', {
    b_ringmootsiege: { style: 'A', shape: 'rings', shape: 'rings', shape: 'rings', shape: 'rings', dir: 'wide', place: 'ringmoot', chapter: 'ch7', name: 'Siege of Ringmoot', start: 'hallgate', end: 'road', boss: 'keepgate', travel: 'hallgate',
      stops: {
        hallgate: { x: 50, y: 94, kind: 'camp', name: 'Hall Gate' },
        walls1: { x: 14, y: 80, kind: 'fight', name: 'West Wall', group: 'ringmootsiege_g1' },
        walls2: { x: 86, y: 80, kind: 'fight', name: 'East Wall', group: 'ringmootsiege_g2' },
        yard: { x: 50, y: 66, kind: 'army', name: 'Siege Yard', battle: 'ab_siege', sets: 'c7_siege', main: true },
        hornewalk: { x: 94, y: 48, kind: 'npc', name: 'Yield Banner', seat: 'horne', when: [{ flag: 'c7_siege' }, { noSeat: 'horne' }] },
        garden: { x: 6, y: 46, kind: 'npc', name: 'Castle Garden', seat: 'sorrel', when: 'c7_done' },
        tower: { x: 24, y: 24, kind: 'dungeon', name: 'Siege Tower', dungeon: 'd_ringmootwalls', main: true },
        moatcamp: { x: 76, y: 24, kind: 'fight', name: 'Moat Camp', group: 'ringmootsiege_g3', clasp: { kind: 'camp', name: 'Moat Camp', group: null } },
        keepgate: { x: 50, y: 46, kind: 'boss', name: 'Keep Gate', group: 'b_ringmootsiege_boss', duel: 'du_hask', sets: 'c7_done', main: true },
        road: { x: 92, y: 8, kind: 'edge', name: 'Land Map', to: { board: 'b_landmap', stop: 'ringmoot' } }
      },
      front: [['c7_siege', 4], ['c7_done', 11]],
      edges: [['hallgate', 'walls1'], ['hallgate', 'walls2'], ['walls1', 'yard'], ['walls2', 'yard'], ['yard', 'hornewalk'], ['walls2', 'hornewalk'],
        ['walls1', 'garden'], ['yard', 'tower', { need: { flag: 'c7_siege', hint: 'Hold the yard first.', who: 'aled' } }],
        ['yard', 'moatcamp', { need: { flag: 'c7_siege', hint: 'Hold the yard first.', who: 'aled' } }], ['tower', 'keepgate'], ['moatcamp', 'keepgate'],
        ['keepgate', 'road'], ['hallgate', 'road', { when: 'c7_done' }]],
      looks: [['c7_siege', 'smoke'], ['c7_done', 'restored']] }
  });

  RPG.k24Add('groups', {
    ringmootsiege_g1: G(['siegeram', 'claspknight'], ['claspbow']),
    ringmootsiege_g2: G(['claspknight', 'claspspear'], ['claspgunner', 'claspmage']),
    ringmootsiege_g3: G(['claspknight', 'claspknight'], ['claspgunner']),
    b_ringmootsiege_boss: G(['hask', 'claspknight'], ['claspmage'], 'hask')
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
