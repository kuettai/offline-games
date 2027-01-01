// Pip Ember & Ribbon: the chapter 3 route map, The Coast Road (Pell gate up the coast to Bellmarch's Stage Alley).
// Today's one-board map (REVIEW B5): row 0 = bottom, x 0..1 across; the road first, then the city rows from Bellmarch up.
// Main scenes on every path, in order: c3_dob (Dob catches up and joins), c3_moss (the bandit camp), c3_gates (after the
// mid boss), c3_audition (the Grand Stage). The mid boss Big Moss is a boss group on a map fight place (s11), between
// two main scenes (bosses/c3_bigmoss.js says why). The end boss, Hunter Thorne, is in the Stage Alley dungeon.
// Party (CONTRACT.md 6): Soren and Lila, both at least Lv 6; Dob joins at Lv 6 in c3_dob. Scenery: art/ch3/places.js.
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch3.js',
    maps: {
      ch3: { name: 'The Coast Road', leg: 'Pell gate to Bellmarch', start: 's0', boss: 's22', main: ['c3_dob', 'c3_moss', 'c3_gates', 'c3_audition'], chapter: 3,
        from: 'ch2', open: 'c3_intro', bg: 'c3coast', party: { only: ['soren', 'lila'], lv: 6 },
        scenery: { look: 'c3coast', deco: [
          ['c2wave', 0.5, 0.1], ['c3stone', 0.95, 0.6], ['c3tree', 0.02, 1.8], ['c2wave', 0.9, 1.9], ['rock', 0.05, 3.4],
          ['c3tree', 0.25, 4.6], ['c3stone', 0.02, 5.2], ['c3tent', 0.4, 5.6], ['c2wave', 0.98, 6.4], ['c3tree', 0.02, 7.2],
          ['c3sign', 0.75, 7.6], ['c3tent', 0.55, 8.5], ['c3mast', 0.02, 9.4], ['c3lamp', 0.85, 9.6], ['c3roof', 0.15, 10],
          ['c3roof', 0.98, 10.2], ['c3lamp', 0.3, 11.7], ['c3roof', 0.75, 12], ['c3roof', 0.02, 12.2], ['c3mast', 0.98, 12.5],
          ['c3lamp', 0.25, 14.2], ['c3roof', 0.78, 14.4], ['c3roof', 0.05, 15], ['c3mast', 0.95, 15.2]] },
        end: { title: 'Chapter 3 cleared!', text: 'Soren walks away in the night. Two roads now. Next: the Shade Wood.' },
        places: {
          s0: { row: 0, x: 0.15, kind: 'camp', name: 'Pell gate' },
          s1: { row: 1, x: 0.3, kind: 'scene', name: 'The coast road', scene: 'c3_dob' },
          s2: { row: 2, x: 0.25, kind: 'fight', name: 'Cliff road', group: 'c3_g_bandit2' },
          s3: { row: 2, x: 0.55, kind: 'fight', name: 'Lantern lane', group: 'c3_g_wick2' },
          s4: { row: 3, x: 0.35, kind: 'chest', name: 'Fallen cart', chest: { items: ['c3_roadcoat', 'bigsalve'], gold: 80 } },
          s5: { row: 3, x: 0.6, kind: 'event', name: 'Old milestone', scene: 'c3_milestone' },
          s6: { row: 3, x: 0.85, kind: 'trader', name: 'Road peddler', shop: 'c3_trader' },
          s7: { row: 4, x: 0.55, kind: 'fight', name: 'Toll bridge', group: 'c3_g_toll', job: 'c3_tollbridge' },
          s8: { row: 4, x: 0.82, kind: 'fight', name: 'Lamp hollow', group: 'c3_g_banditwick', job: 'c3_lamps' },
          s9: { row: 5, x: 0.8, kind: 'fight', name: 'Sea cliff', group: 'c3_g_bandit3' },
          s23: { row: 6, x: 0.62, kind: 'camp', name: 'Sea cliff camp' },
          s10: { row: 7, x: 0.42, kind: 'scene', name: 'The bandit camp', scene: 'c3_moss' },
          s11: { row: 8, x: 0.25, kind: 'fight', name: 'Big Moss', group: 'c3_g_moss' },
          s12: { row: 9, x: 0.35, kind: 'scene', name: 'Bellmarch gates', scene: 'c3_gates' },
          s13: { row: 10, x: 0.55, kind: 'town', name: 'Bellmarch', town: 'c3_bellmarch' },
          s14: { row: 11, x: 0.15, kind: 'fight', name: 'Dock row', group: 'c3_g_brutesnatch' },
          s15: { row: 11, x: 0.5, kind: 'event', name: 'Street show', scene: 'c3_street' },
          s16: { row: 11, x: 0.85, kind: 'fight', name: 'Market alley', group: 'c3_g_snatchconf' },
          s17: { row: 12, x: 0.5, kind: 'scene', name: 'The Grand Stage', scene: 'c3_audition' },
          s18: { row: 13, x: 0.15, kind: 'chest', name: 'Prop room', chest: { items: ['c3_starfan', 'tea'], gold: 100 } },
          s19: { row: 13, x: 0.5, kind: 'fight', name: 'Rooftops', group: 'c3_g_conf2' },
          s20: { row: 13, x: 0.85, kind: 'fight', name: 'Harbour wall', group: 'c3_g_brute' },
          s21: { row: 14, x: 0.5, kind: 'camp', name: 'Gull Inn roof' },
          s22: { row: 15, x: 0.5, kind: 'dungeon', name: 'Stage Alley', dungeon: 'c3_alley' }
        },
        links: [['s0', 's1'], ['s1', 's2'], ['s1', 's3'], ['s2', 's4'], ['s2', 's5'], ['s3', 's5'], ['s3', 's6'], ['s4', 's7'], ['s5', 's7'], ['s5', 's8'],
          ['s6', 's8'], ['s7', 's9'], ['s8', 's9'], ['s9', 's23'], ['s23', 's10'], ['s10', 's11'], ['s11', 's12'], ['s12', 's13'], ['s13', 's14'], ['s13', 's15'],
          ['s13', 's16'], ['s14', 's17'], ['s15', 's17'], ['s16', 's17'], ['s17', 's18'], ['s17', 's19'], ['s17', 's20'], ['s18', 's21'], ['s19', 's21'],
          ['s20', 's21'], ['s21', 's22'],
          // side paths (same row, walkable both ways)
          ['s14', 's15'], ['s15', 's16']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
