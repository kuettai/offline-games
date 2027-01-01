// Pip Ember & Ribbon: the chapter 2 route map, Pell Shore (the lantern pier up the cliffs to the Sea Cave). Today's
// one-board map (REVIEW B5): row 0 = bottom (the pier), x 0..1 across; bottom-up, beach to the lighthouse, as DESIGN 3.
// Main scenes on every path, in order: c2_stolen (the lantern is stolen), c2_cliffs (the cliff stair). Max 3 fights in
// a row; chests, two camps and a town (Pell). Events give something set by hand or a fixed choice. Lila alone at Lv 1
// (party: CONTRACT.md 6; Soren is away, gear and level kept). Scenery: art/ch2/places.js mapBg.c2shore (+ ch1's rock, cliff).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch2.js',
    maps: {
      ch2: { name: 'Pell Shore', leg: 'The lantern pier to the Sea Cave', start: 'q0', boss: 'q17', main: ['c2_stolen', 'c2_cliffs'], chapter: 2,
        from: 'ch1', open: 'c2_intro', bg: 'c2shore', party: { only: ['lila'], lv: 1 },
        scenery: { look: 'c2shore', deco: [
          ['c2wave', 0.6, 0.1], ['c2buoy', 0.9, 0.4], ['c2boat', 0.02, 1], ['c2shell', 0.98, 1.6], ['c2wave', 0.2, 2], ['c2kelp', 0.3, 3.5],
          ['c2boat', 0.1, 5.2], ['c2wave', 0.35, 5], ['rock', 0.98, 5.2], ['c2kelp', 0.15, 6.5], ['cliff', 0.98, 7.9], ['c2wave', 0.02, 8],
          ['c2boat', 0.3, 8.5], ['c2lamp', 0.98, 8.9], ['rock', 0.35, 9.8], ['c2wave', 0.05, 10], ['cliff', 1, 10.2]] },
        end: { title: 'Chapter 2 cleared!', text: 'The lantern is home. And a stranger lies on the beach. Next: the Coast Road.' },
        places: {
          q0: { row: 0, x: 0.2, kind: 'camp', name: 'Lantern pier' },
          q1: { row: 1, x: 0.4, kind: 'scene', name: 'The dark pier', scene: 'c2_stolen' },
          q2: { row: 2, x: 0.65, kind: 'town', name: 'Pell', town: 'c2_pell' },
          q3: { row: 3, x: 0.12, kind: 'fight', name: 'Tide flats', group: 'c2_g_snap2' },
          q4: { row: 3, x: 0.45, kind: 'event', name: 'Tide pool', scene: 'c2_tidepool' },
          q5: { row: 3, x: 0.8, kind: 'fight', name: 'Rock pools', group: 'c2_g_snapgull' },
          q6: { row: 4, x: 0.12, kind: 'chest', name: 'Old boat', chest: { items: ['c2_sailwrap', 'salve'], gold: 20 } },
          q7: { row: 4, x: 0.5, kind: 'fight', name: 'Beach path', group: 'c2_g_gull2' },
          q8: { row: 4, x: 0.86, kind: 'trader', name: 'Cliff peddler', shop: 'c2_trader' },
          q9: { row: 5, x: 0.72, kind: 'scene', name: 'Cliff stair', scene: 'c2_cliffs' },
          q10: { row: 6, x: 0.46, kind: 'fight', name: 'Net rocks', group: 'c2_g_eel2', job: 'c2_lostnet' },
          q11: { row: 6, x: 0.7, kind: 'event', name: 'Gull nest', scene: 'c2_gullnest', job: 'c2_gullthief' },
          q12: { row: 6, x: 0.94, kind: 'fight', name: 'Windy ledge', group: 'c2_g_eelgull' },
          q13: { row: 7, x: 0.56, kind: 'event', name: 'Old wreck', scene: 'c2_wreck' },
          q14: { row: 7, x: 0.86, kind: 'chest', name: 'Lighthouse store', chest: { items: ['c2_shellfan', 'tea'], gold: 40 } },
          q15: { row: 8, x: 0.75, kind: 'camp', name: 'Lighthouse' },
          q16: { row: 9, x: 0.6, kind: 'fight', name: 'Cave mouth', group: 'c2_g_crab' },
          q17: { row: 10, x: 0.82, kind: 'dungeon', name: 'The Sea Cave', dungeon: 'c2_seacave' }
        },
        links: [['q0', 'q1'], ['q1', 'q2'], ['q2', 'q3'], ['q2', 'q4'], ['q2', 'q5'], ['q3', 'q6'], ['q3', 'q7'], ['q4', 'q7'], ['q5', 'q7'],
          ['q5', 'q8'], ['q6', 'q9'], ['q7', 'q9'], ['q8', 'q9'], ['q9', 'q10'], ['q9', 'q11'], ['q9', 'q12'], ['q10', 'q13'], ['q11', 'q13'],
          ['q11', 'q14'], ['q12', 'q14'], ['q13', 'q15'], ['q14', 'q15'], ['q15', 'q16'], ['q16', 'q17'],
          // side paths (same row, walkable both ways)
          ['q3', 'q4'], ['q6', 'q7'], ['q10', 'q11'], ['q11', 'q12']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
