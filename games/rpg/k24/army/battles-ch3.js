// Pip Knights24 army data (K2): the ch3 army battle, the Fen Causeway (DESIGN 7.6: the triangle, plan arrows; deep).
// Shape (CONTRACT.md sec 4): { chapter, cols, rows, map, start, foes, turns, goal, hints } + title, place, lv (seat level
// when the save has none), squads (how many take the field), prep (the War Room's first suggestion), gold, flag, intro.
// Ground: . field, r road, m fen (costs 2), w wood (+1 def, costs 2), h hill (+1 def, Bow +1 range), ~ river (no
// crossing), = bridge, f fort (+2 def), W wall (+2 def), k keep (+2 def), X crag (no crossing).
// Foe squad: { id, name, who (people id), kind, troops, col, row, rule (army-ai.js), banner, cmd, guard, title, kin, wake, bound }.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  RPG.k24Add('army.battles', {
    ab_causeway: {
      chapter: 'ch3', place: 'fencauseway', title: 'The Fen Causeway', cols: 12, rows: 10, turns: 13, goal: 'banner', lv: 10, squads: 3,
      gold: 400, flag: 'c3_causeway',
      intro: 'Capt. Banwick holds the old fort at the end of the causeway. Break his banner.',
      map: [
        'mmw..mm~mmmm',
        'mww..mm~mhmm',
        '.....rr=rrhh',
        'rrrrrrm~mmhh',
        '..h..mm~rrfh',
        '.mm..mm~mmhh',
        '.ww..rr=rr..',
        '.....mm~mmw.',
        '..h..mm~mww.',
        '.mm..mm~mm..'
      ],
      start: [[1, 3], [1, 5], [2, 7], [0, 4]],
      prep: [['ewan', 'tansy', 'rook'], ['ottilie', 'clem'], ['wyn', 'hedda']],
      foes: [
        { id: 'banwick', name: 'Capt. Banwick', who: 'banwick', kind: 'foot', troops: 44, col: 10, row: 4, rule: 'hold', banner: true, cmd: true, guard: true, title: 'Banner Guard', kin: 'dunstan' },
        { id: 'brask', name: 'Sgt. Brask', who: 'brask', kind: 'horse', troops: 22, col: 9, row: 6, rule: 'rush', cmd: true, title: 'Commander', wake: 2 },
        { id: 'cf1', name: 'Clasp Foot', kind: 'foot', troops: 14, col: 8, row: 2, rule: 'bridge' },
        { id: 'cf2', name: 'Clasp Foot', kind: 'foot', troops: 14, col: 8, row: 6, rule: 'bridge' },
        { id: 'cb', name: 'Clasp Bow', kind: 'bow', troops: 11, col: 10, row: 1, rule: 'hill' },
        { id: 'cs', name: 'Clasp Spears', kind: 'foot', troops: 14, col: 9, row: 4, rule: 'hold' }
      ],
      hints: [
        'Ewan: "Brask\'s Horse comes over the south bridge on turn 2. Meet him with Foot: Foot beats Horse."',
        'Ewan: "Save Ember Volley for the fort. Banwick\'s Banner Guard can\'t stop fire, and it hits the spears beside him too."'
      ]
    }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
