// Pip Star Crew data: the chapter 3 route map, Salt Sea (the end of the Wind Road to the Wreck of the Gull). Owner: maps job.
// Fixed and hand-made. row 0 = bottom (start); x 0..1 across. Town and dungeon always shown; the rest are white
// circles until visited. main: the main story scenes every path passes, in order (the market stairs, the library
// boat, the old drawing). The Wreck sits on the dry salt flats, so it needs no Skiff: the Skiff Key (boss drop)
// is the ride to chapter 4. scenery: polish 3 map ground + props (art.mapBg.saltsea, art.mapDeco in art/ch3/places.js).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch3.js',
    maps: {
      ch3: { name: 'Salt Sea', leg: 'The Wind Road end to the Wreck of the Gull', start: 'q0', boss: 'q19',
        main: ['c3_market', 'c3_reader', 'c3_drawing'],
        chapter: 3, from: 'ch2', open: 'c3intro', bg: 'salt',
        scenery: { look: 'saltsea', deco: [['dune', 0.15, -0.4], ['saltcone', 0.85, -0.3], ['saltcone', 0.05, 1.2], ['crack', 0.5, 0.9],
          ['stilt', 0.2, 2.6], ['stilt', 0.8, 2.6], ['flag', 0.7, 3.2], ['stilt', 0.3, 3.6], ['buoy', 0.95, 4.4], ['crack', 0.03, 4.6],
          ['saltcone', 0.31, 5.9], ['gull', 0.71, 5.1], ['crack', 0.26, 6.8], ['buoy', 0.75, 6.8], ['reef', 0.0, 7.6], ['reef', 1.0, 7.4],
          ['saltcone', 0.62, 8.8], ['gull', 0.2, 9.5], ['reef', 0.1, 10.2], ['reef', 0.9, 10.1], ['mast', 0.25, 11.0], ['mast', 0.78, 11.1]] },
        end: { title: 'Chapter 3 cleared!', text: 'The Salt Skiff sails on. The Buried Lab is next.' },
        places: {
          q0: { row: 0, x: 0.5, kind: 'camp', name: 'Wind Road end' },
          q1: { row: 1, x: 0.28, kind: 'fight', name: 'Salt flats', group: 'c3_g_crab2' },
          q2: { row: 1, x: 0.72, kind: 'fight', name: 'Crust rocks', group: 'c3_g_gullimp' },
          q3: { row: 2, x: 0.5, kind: 'scene', name: 'Market stairs', scene: 'c3_market' },
          q4: { row: 3, x: 0.5, kind: 'town', name: 'Saltmarket', town: 'c3_saltmarket' },
          q5: { row: 4, x: 0.5, kind: 'scene', name: 'Library boat', scene: 'c3_reader' },
          q6: { row: 5, x: 0.15, kind: 'fight', name: 'Stilt rocks', group: 'c3_g_imp3', job: 'c3_thieves' },
          q7: { row: 5, x: 0.5, kind: 'fight', name: 'Spray shallows', group: 'c3_g_jelly3' },
          q8: { row: 5, x: 0.85, kind: 'event', name: 'Tide pool', scene: 'c3_tidepool' },
          q9: { row: 6, x: 0.12, kind: 'trader', name: 'Driftwood trader', shop: 'c3_trader' },
          q10: { row: 6, x: 0.5, kind: 'fight', name: 'Gull roost', group: 'c3_g_gull2' },
          q11: { row: 6, x: 0.88, kind: 'chest', name: 'Washed-up crate', chest: { items: ['c3_saltmail', 'c3_seagel'], gold: 120 } },
          q12: { row: 7, x: 0.5, kind: 'scene', name: 'Rail at dusk', scene: 'c3_drawing' },
          q13: { row: 8, x: 0.15, kind: 'fight', name: 'Reef edge', group: 'c3_g_eelsnail' },
          q14: { row: 8, x: 0.5, kind: 'scene', name: 'Star watch', scene: 'c3_stars' },
          q15: { row: 8, x: 0.85, kind: 'fight', name: 'Eel channel', group: 'c3_g_eel2' },
          q16: { row: 9, x: 0.4, kind: 'camp', name: 'Salt dune camp' },
          q17: { row: 9, x: 0.85, kind: 'chest', name: 'Old buoy', chest: { items: ['c3_tonic', 'c3_seagel'], gold: 100 } },
          q18: { row: 10, x: 0.5, kind: 'fight', name: 'Wreck reef', group: 'c3_g_anchor' },
          q19: { row: 11, x: 0.5, kind: 'dungeon', name: 'Wreck of the Gull', dungeon: 'c3_wreck' }
        },
        links: [['q0', 'q1'], ['q0', 'q2'], ['q1', 'q3'], ['q2', 'q3'], ['q3', 'q4'], ['q4', 'q5'], ['q5', 'q6'], ['q5', 'q7'], ['q5', 'q8'],
          ['q6', 'q9'], ['q6', 'q10'], ['q7', 'q10'], ['q7', 'q11'], ['q8', 'q11'], ['q9', 'q12'], ['q10', 'q12'], ['q11', 'q12'],
          ['q12', 'q13'], ['q12', 'q14'], ['q12', 'q15'], ['q13', 'q16'], ['q14', 'q16'], ['q14', 'q17'], ['q15', 'q17'],
          ['q16', 'q18'], ['q17', 'q18'], ['q18', 'q19']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
