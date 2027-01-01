// Pip Ember & Ribbon: the chapter 5 route map, Star of Bellmarch (the stage door to the Grand Stage, along the bay).
// DESIGN 3 asks for linked boards, sideways (districts along the bay); that style is not built (REVIEW B5), so this is
// today's one-board map with the bay look (art/ch5/places.js mapBg.c5bay). row 0 = bottom, x 0..1 across.
// Main scenes on every path, in order: c5_star (opening night), c5_secret (Ostra's office: ships for Varek's war),
// c5_letter (the gull letter). Two dungeons: Backstage (mid boss) and the Grand Stage (end boss).
// Party (CONTRACT.md 6): Lila and Dob at Lv 11; Soren and Bram are away. The open scene c5_intro gives gold 1500.
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch5.js',
    maps: {
      ch5: { name: 'Star of Bellmarch', leg: 'The stage door to the Grand Stage', start: 'c5_p0', boss: 'c5_p21', main: ['c5_star', 'c5_secret', 'c5_letter'],
        chapter: 5, from: 'ch4', open: 'c5_intro', bg: 'c5street', party: { only: ['lila', 'dob'], lv: 11 },
        scenery: { look: 'c5bay', deco: [
          ['c5lamp', 0.15, 0.3], ['c5boat', 0.95, 0.2], ['c5poster', 0.15, 1.6], ['c5gull', 0.9, 1.6], ['c5crate', 0.06, 4.3],
          ['c5gull', 0.98, 4.3], ['c5poster', 0.42, 5.1], ['c5poster', 0.06, 6.2], ['c5gull', 0.98, 6], ['c5lamp', 0.42, 7.1],
          ['c5crate', 0.06, 8.2], ['c5boat', 0.98, 8.6], ['c5gull', 0.42, 10.2], ['c5lamp', 0.06, 11.8], ['c5boat', 0.98, 11.8],
          ['c5crate', 0.15, 13], ['c5poster', 0.69, 13.1]] },
        end: { title: 'Chapter 5 cleared!', text: 'Lila dances for everyone now. At dawn her ship reaches the Old Ferry. Next: Thornfield.' },
        places: {
          c5_p0: { row: 0, x: 0.42, kind: 'camp', name: 'Stage door steps' },
          c5_p1: { row: 1, x: 0.42, kind: 'scene', name: 'Opening night', scene: 'c5_star' },
          c5_p2: { row: 2, x: 0.42, kind: 'town', name: 'Bellmarch', town: 'c5_bellmarch' },
          c5_p3: { row: 3, x: 0.12, kind: 'fight', name: 'Lantern lane', group: 'c5_g_propchorus3' },
          c5_p4: { row: 3, x: 0.42, kind: 'event', name: 'Back alley', scene: 'c5_alley', job: 'c5_costume' },
          c5_p5: { row: 3, x: 0.72, kind: 'fight', name: 'Fish market', group: 'c5_g_imp2' },
          c5_p6: { row: 4, x: 0.42, kind: 'scene', name: "Ostra's office", scene: 'c5_secret' },
          c5_p7: { row: 5, x: 0.19, kind: 'fight', name: 'Prop store', group: 'c5_g_chorus2' },
          c5_p8: { row: 5, x: 0.65, kind: 'chest', name: 'Costume trunk', chest: { items: ['bigsalve', 'tea'], gold: 300 } },
          c5_p10: { row: 6, x: 0.42, kind: 'dungeon', name: 'Backstage', dungeon: 'c5_backstage' },
          c5_p11: { row: 7, x: 0.19, kind: 'camp', name: 'Rooftop' },
          c5_p12: { row: 7, x: 0.65, kind: 'trader', name: 'Street peddler', shop: 'c5_trader' },
          c5_p13: { row: 8, x: 0.42, kind: 'scene', name: 'Gull roost', scene: 'c5_letter' },
          c5_p9: { row: 9, x: 0.12, kind: 'fight', name: 'Drum district', group: 'c5_g_bongle2', job: 'c5_parade' },
          c5_p14: { row: 9, x: 0.42, kind: 'event', name: 'Busker corner', scene: 'c5_busk' },
          c5_p15: { row: 9, x: 0.72, kind: 'fight', name: 'Bay walk', group: 'c5_g_bongleimp' },
          c5_p16: { row: 10, x: 0.23, kind: 'event', name: 'Wishing fountain', scene: 'c5_fountain' },
          c5_p17: { row: 10, x: 0.61, kind: 'fight', name: 'Gold gate', group: 'c5_g_guard2' },
          c5_p18: { row: 11, x: 0.65, kind: 'chest', name: 'Harbor crates', chest: { items: ['bigsalve', 'wakeup'], gold: 400 } },
          c5_p19: { row: 11, x: 0.19, kind: 'fight', name: 'Harbor road', group: 'c5_g_guardchorus' },
          c5_p20: { row: 12, x: 0.42, kind: 'fight', name: "Ostra's guards", group: 'c5_g_captain' },
          c5_p21: { row: 13, x: 0.42, kind: 'dungeon', name: 'The Grand Stage', dungeon: 'c5_grandstage' }
        },
        links: [['c5_p0', 'c5_p1'], ['c5_p1', 'c5_p2'], ['c5_p2', 'c5_p3'], ['c5_p2', 'c5_p4'], ['c5_p2', 'c5_p5'], ['c5_p3', 'c5_p6'], ['c5_p4', 'c5_p6'],
          ['c5_p5', 'c5_p6'], ['c5_p6', 'c5_p7'], ['c5_p6', 'c5_p8'], ['c5_p7', 'c5_p10'], ['c5_p8', 'c5_p10'], ['c5_p10', 'c5_p11'], ['c5_p10', 'c5_p12'],
          ['c5_p11', 'c5_p13'], ['c5_p12', 'c5_p13'], ['c5_p13', 'c5_p9'], ['c5_p13', 'c5_p14'], ['c5_p13', 'c5_p15'], ['c5_p9', 'c5_p16'], ['c5_p14', 'c5_p16'],
          ['c5_p14', 'c5_p17'], ['c5_p15', 'c5_p17'], ['c5_p16', 'c5_p18'], ['c5_p16', 'c5_p19'], ['c5_p17', 'c5_p18'], ['c5_p18', 'c5_p20'], ['c5_p19', 'c5_p20'],
          ['c5_p20', 'c5_p21'],
          // side paths (same row, walkable both ways)
          ['c5_p3', 'c5_p4'], ['c5_p4', 'c5_p5'], ['c5_p7', 'c5_p8'], ['c5_p11', 'c5_p12'], ['c5_p9', 'c5_p14'], ['c5_p14', 'c5_p15'], ['c5_p16', 'c5_p17'], ['c5_p19', 'c5_p18']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
