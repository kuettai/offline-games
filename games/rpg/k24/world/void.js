// Pip Knights24 Void (K4): framing D, the Escape (15.14). Corve casts the Void on the party after the first big win over
// Odrec. Inside: a halftone board (void/board.html), stops that are Paper or Ink (a fight there starts in that round,
// DESIGN 4c.1), a red Wake stop at each camp that leaves and keeps progress, and Corve at the Grey Gate (the edge).
// skin: 'halftone' tells the screens to switch the style (data-style="halftone"); the rules are the same board rules.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG, G = RPG.k24Group;
  var WAKE = { board: 'return' };   // 'return': back to the board and stop the party entered the Void from

  RPG.k24Add('boards', {
    b_void: { style: 'A', shape: 'drift', shape: 'drift', shape: 'drift', shape: 'drift', dir: 'side', skin: 'halftone', place: 'voidland', chapter: 'void', name: 'The Void', start: 'whiteshore', end: 'greygate', boss: 'greygate', travel: 'whiteshore',
      enter: 'v_enter', done: 'v_done',
      stops: {
        whiteshore: { x: 6, y: 60, kind: 'camp', name: 'White Shore', tone: 'paper' },
        wake1: { x: 6, y: 86, kind: 'wake', name: 'Wake', to: WAKE, accent: true },
        speckweir: { x: 22, y: 40, kind: 'fight', name: 'Speck Weir', group: 'voidland_g1', tone: 'ink' },
        stillmill: { x: 38, y: 70, kind: 'chest', name: 'Still Mill', tone: 'paper', loot: { items: ['tonic', 'eyewash'] } },
        houndoak: { x: 50, y: 34, kind: 'fight', name: 'Hound Oak', group: 'voidland_g2', tone: 'paper' },
        inkpool: { x: 64, y: 62, kind: 'camp', name: 'Ink Pool', tone: 'ink' },
        wake2: { x: 64, y: 88, kind: 'wake', name: 'Wake', to: WAKE, accent: true },
        dotfield: { x: 78, y: 36, kind: 'fight', name: 'Dot Field', group: 'voidland_g3', tone: 'ink' },
        hidden: { x: 86, y: 82, kind: 'chest', name: 'Blank Page', hidden: true, tone: 'paper', loot: { runes: ['lamp'], gold: 300 } },
        greygate: { x: 94, y: 52, kind: 'dungeon', name: 'Grey Gate', dungeon: 'd_voidedge', tone: 'ink', main: true }
      },
      edges: [['whiteshore', 'wake1'], ['whiteshore', 'speckweir'], ['speckweir', 'stillmill'], ['speckweir', 'houndoak'], ['stillmill', 'houndoak'],
        ['houndoak', 'inkpool'], ['stillmill', 'inkpool'], ['inkpool', 'wake2'], ['inkpool', 'dotfield'], ['inkpool', 'hidden', { hidden: true }],
        ['dotfield', 'greygate'], ['houndoak', 'dotfield']],
      looks: [['v_done', 'colour']], look: 'halftone' }
  });

  RPG.k24Add('groups', {
    voidland_g1: G(['inkblot', 'inkblot']),
    voidland_g2: G(['greytile', 'inkblot'], ['greytile']),
    voidland_g3: G(['inkblot', 'greytile', 'inkblot'], ['greytile'])
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
