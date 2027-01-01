// Pip Knights24 land map (K4): Brindmarch on parchment, our C board style (DESIGN 4b.2 C). Travel between lands, by
// road or by boat. Each land stop opens its boards (`boards`, the first is where you land). A land shows once found
// (`when`). The sea lane to the Gull Rocks opens only with Mags's boat (a route that only a recruit opens); Seal Skerry
// is a secret edge the Mapmaker's rune shows. War map: each land is Clasp ground (red ink) until the front passes its
// row after an army battle, then it gets its colour (`clasp` patch: { ink: 'ours' }).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;
  var OURS = { ink: 'ours' };
  function land(x, y, row, name, boards, when, more) {
    var S = { x: x, y: y, row: row, kind: 'land', name: name, boards: boards, to: { board: boards[0] }, ink: 'clasp', clasp: OURS };
    if (when) S.when = when;
    Object.keys(more || {}).forEach(function (k) { S[k] = more[k]; });
    return S;
  }

  RPG.k24Add('boards', {
    b_landmap: { style: 'C', shape: 'map', shape: 'map', shape: 'map', shape: 'map', dir: 'map', place: 'brindmarch', chapter: 'ch2', name: 'Brindmarch', start: 'fen', end: 'fen',
      front: [['c3_causeway', 3], ['c5_done', 5], ['c6_done', 6], ['c7_done', 7], ['c8_done', 9], ['c9_done', 11]],
      stops: {
        fen: land(30, 88, 1, 'The Fen', ['b_ringmoot', 'b_lowferry', 'b_fenedge', 'b_mistfen']),
        steps: land(18, 70, 2, 'Copper Steps', ['b_coppersteps'], 'c2_done'),
        causeway: land(44, 72, 2, 'Fen Causeway', ['b_fencauseway'], 'c2_done'),
        downs: land(62, 62, 3, 'Millwhistle', ['b_milldowns'], 'c3_done'),
        tallow: land(82, 50, 4, 'Tallowmarket', ['b_tallowmarket'], 'c4_done'),
        gull: land(94, 74, 4, 'Gull Rocks', ['b_gullrocks'], 'c5_docks', { sea: true }),
        skerry: land(96, 92, 4, 'Seal Skerry', ['b_gullrocks'], 'c5_docks', { sea: true, hidden: true, preview: 'not in preview: the Grey Ruins' }),
        mines: land(56, 40, 5, 'Bind Mines', ['b_mineroad'], 'c5_done'),
        ringmoot: land(36, 80, 6, 'Ringmoot', ['b_ringmootsiege', 'b_ringmoot'], 'c6_done'),
        north: land(48, 22, 8, 'North Road', ['b_northroad'], 'c7_done'),
        gallow: land(50, 6, 10, 'Gallowcrag', ['b_gallowcrag'], 'c8_done')
      },
      edges: [['fen', 'steps'], ['fen', 'causeway'], ['steps', 'causeway'], ['fen', 'ringmoot'], ['causeway', 'downs'], ['downs', 'tallow'],
        ['tallow', 'gull', { need: { seat: 'mags', hint: "Mags's boat can sail here.", who: 'mags' } }],
        ['gull', 'skerry', { hidden: true, need: { seat: 'mags', hint: "Mags's boat can sail here.", who: 'mags' } }],
        ['downs', 'mines'], ['tallow', 'mines'], ['mines', 'north'], ['ringmoot', 'north'], ['north', 'gallow']],
      looks: [['c7_siege', 'march'], ['c9_done', 'free']] }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
