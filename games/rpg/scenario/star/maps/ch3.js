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
        scenery: { look: 'saltsea', deco: [['dune', 0.15, -0.4], ['saltcone', 0.85, -0.3], ['crack', 0.4, 1.4], ['saltcone', 0, 1.9], ['stilt', 1, 1.9],
          ['flag', 0.35, 2.8], ['stilt', 0.15, 3], ['stilt', 0.85, 3], ['crack', 0.42, 4.3], ['saltcone', 0.5, 4.9],
          ['crack', 0.58, 5.4], ['gull', 0, 6.2], ['buoy', 0.95, 6.3], ['reef', 0.15, 6.9], ['reef', 0.85, 6.9],
          ['buoy', 0.65, 9.6], ['gull', 0, 9.2], ['mast', 0.2, 9.8], ['mast', 0.8, 9.8], ['reef', 1, 9.3]] },
        end: { title: 'Chapter 3 cleared!', text: 'The Salt Skiff sails on. The Buried Lab is next.' },
        places: {
          q0: { row: 0, x: 0.5, kind: 'camp', name: 'Wind Road end' },
          q1: { row: 1, x: 0.15, kind: 'fight', name: 'Salt flats', group: 'c3_g_crab2' },
          q2: { row: 1, x: 0.85, kind: 'fight', name: 'Crust rocks', group: 'c3_g_gullimp' },
          q3: { row: 2, x: 0.3, kind: 'scene', name: 'Market stairs', scene: 'c3_market' },
          q4: { row: 2.5, x: 0.72, kind: 'town', name: 'Saltmarket', town: 'c3_saltmarket' },
          q5: { row: 3, x: 0.5, kind: 'scene', name: 'Library boat', scene: 'c3_reader' },
          q6: { row: 5.8, x: 0.75, kind: 'fight', name: 'Stilt rocks', group: 'c3_g_imp3', job: 'c3_thieves' },
          q7: { row: 4, x: 0.22, kind: 'fight', name: 'Spray shallows', group: 'c3_g_jelly3' },
          q8: { row: 4, x: 0.78, kind: 'event', name: 'Tide pool', scene: 'c3_tidepool' },
          q9: { row: 4.9, x: 0, kind: 'trader', name: 'Driftwood trader', shop: 'c3_trader' },
          q10: { row: 5.8, x: 0.25, kind: 'fight', name: 'Gull roost', group: 'c3_g_gull2' },
          q11: { row: 4.9, x: 1, kind: 'chest', name: 'Washed-up crate', chest: { items: ['c3_saltmail', 'c3_seagel'], gold: 120 } },
          q12: { row: 6.8, x: 0.5, kind: 'scene', name: 'Rail at dusk', scene: 'c3_drawing' },
          q13: { row: 7.8, x: 0.35, kind: 'fight', name: 'Reef edge', group: 'c3_g_eelsnail' },
          q14: { row: 7.8, x: 0.05, kind: 'scene', name: 'Star watch', scene: 'c3_stars' },
          q15: { row: 7.8, x: 0.65, kind: 'fight', name: 'Eel channel', group: 'c3_g_eel2' },
          q16: { row: 8.8, x: 0.22, kind: 'camp', name: 'Salt dune camp' },
          q17: { row: 7.8, x: 0.95, kind: 'chest', name: 'Old buoy', chest: { items: ['c3_tonic', 'c3_seagel'], gold: 100 } },
          q18: { row: 8.8, x: 0.7, kind: 'fight', name: 'Wreck reef', group: 'c3_g_anchor' },
          q19: { row: 9.8, x: 0.5, kind: 'dungeon', name: 'Wreck of the Gull', dungeon: 'c3_wreck' }
        },
        // wide and open: the crust loop at the start, the stairs then Saltmarket on the main way (fix round 1: every path
        // passes the town, so its shop, inn and 3 jobs are never lost), then a ring of stops round the
        // white salt flats (ring top: a side path), the reef plaza four across, and the dune camp beside the wreck reef.
        // same-row links are side paths.
        links: [['q0', 'q1'], ['q0', 'q2'], ['q1', 'q2'], ['q1', 'q3'], ['q2', 'q3'], ['q3', 'q4'], ['q4', 'q5'],
          ['q5', 'q7'], ['q5', 'q8'], ['q7', 'q9'], ['q7', 'q10'], ['q9', 'q10'], ['q8', 'q11'], ['q11', 'q6'], ['q10', 'q6'],
          ['q10', 'q12'], ['q6', 'q12'], ['q12', 'q13'], ['q12', 'q14'], ['q12', 'q15'], ['q12', 'q17'],
          ['q14', 'q13'], ['q13', 'q15'], ['q15', 'q17'], ['q13', 'q16'], ['q13', 'q18'], ['q14', 'q16'], ['q15', 'q18'], ['q17', 'q18'],
          ['q16', 'q18'], ['q16', 'q19'], ['q18', 'q19']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
