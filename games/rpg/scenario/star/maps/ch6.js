// Pip Star Crew data: the chapter 6 route map, The Drift (the shuttle dock to the Ring Station). Owner: maps job.
// Fixed and hand-made. row 0 = bottom (start); x 0..1 across. Town and dungeon always shown; the rest are white
// circles until visited. main: the main story scenes every path passes, in order. Place ids carry the c6_ prefix.
// Root wall (c6_p12): a regrow group (beat all three in one round) guards the Root cache and its Dawn Fists.
// Post deck (c6_p6): the Last Letters job (scene c6_post sets c6_sent). Air leak (c6_p14): a fixed choice; the
// places after it are a camp and a chest. ending: the scenes after the last boss, in order; end.credits: the
// lines of the credits roll (REVIEW D; ENGINE NEEDS). No `from` names ch6, so there is no next chapter.
// scenery: polish 3 route-map props (art/ch6/places.js: mapBg.drift, mapDeco star / panel / antenna / vine / window).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch6.js',
    maps: {
      ch6: { name: 'The Drift', leg: 'Shuttle dock to the Ring Station', start: 'c6_p0', boss: 'c6_p21', main: ['c6_drift', 'c6_beam'],
        chapter: 6, from: 'ch5', open: 'c6_intro', bg: 'drift',
        scenery: { look: 'drift', deco: [['star', 0.1, -0.4], ['star', 0.9, -0.3], ['panel', 0.05, 1.5], ['antenna', 0.95, 1.5], ['star', 0.2, 2.6],
          ['star', 0.8, 2.6], ['window', 0, 4], ['panel', 1, 4], ['vine', 0.25, 5.4], ['vine', 0.75, 5.4],
          ['panel', 0.27, 7.3], ['window', 0.73, 7.3], ['vine', 0.3, 8.1], ['vine', 0.7, 8.1], ['star', 0, 9.6],
          ['star', 1, 9.6], ['antenna', 0.1, 10.4], ['antenna', 0.9, 10.4], ['star', 0, 6.9], ['star', 1, 6.9],
          ['window', 0.35, 10.4], ['window', 0.65, 10.4]] },
        end: { title: 'The End', text: 'The Hush is quiet now. It is the Gardener, and it shares.',
          credits: ['Pip Star Crew', 'Kip, Oda, Bex, Lumo and Rook-7', 'Made by the Offline Games crew', 'No ads. Plays with no internet.',
            'Thank you for playing!'] },
        ending: ['c6_calm', 'c6_wrestle', 'c6_end_kip', 'c6_end_oda', 'c6_end_bex', 'c6_end_lumo', 'c6_end_rook'],
        places: {
          c6_p0: { row: 0, x: 0.5, kind: 'camp', name: 'Shuttle dock' },
          c6_p1: { row: 0.9, x: 0.2, kind: 'fight', name: 'Outer ring', group: 'c6_g_drone3' },
          c6_p2: { row: 0.9, x: 0.8, kind: 'fight', name: 'Solar wing', group: 'c6_g_sproutmite' },
          c6_p3: { row: 1.8, x: 0.5, kind: 'scene', name: 'The Drift', scene: 'c6_drift' },
          c6_p4: { row: 2.7, x: 0.5, kind: 'town', name: 'Drift Dock', town: 'c6_dock' },
          c6_p5: { row: 3.6, x: 0.12, kind: 'fight', name: 'Cargo spoke', group: 'c6_g_sentry2' },
          c6_p6: { row: 3.7, x: 0.5, kind: 'event', name: 'Post deck', scene: 'c6_post', job: 'c6_letters' },
          c6_p7: { row: 3.6, x: 0.88, kind: 'fight', name: 'Garden spoke', group: 'c6_g_vinemite' },
          c6_p8: { row: 4.6, x: 0.1, kind: 'trader', name: 'Repair drone', shop: 'c6_repairdrone' },
          c6_p9: { row: 4.6, x: 0.5, kind: 'fight', name: 'Mirror field', group: 'c6_g_glow2' },
          c6_p10: { row: 4.6, x: 0.9, kind: 'chest', name: 'Lost locker', chest: { items: ['c6_stargel', 'c6_stargel', 'c6_lifedew'], gold: 300 } },
          c6_p11: { row: 5.5, x: 0.5, kind: 'scene', name: 'Falling beam', scene: 'c6_beam' },
          c6_p12: { row: 6.4, x: 0.15, kind: 'fight', name: 'Root wall', group: 'c6_g_rootwall' },
          c6_p13: { row: 6.5, x: 0.5, kind: 'fight', name: 'Hull road', group: 'c6_g_crawlmote' },
          c6_p14: { row: 6.4, x: 0.85, kind: 'event', name: 'Air leak', scene: 'c6_airleak' },
          c6_p15: { row: 8.1, x: 0.06, kind: 'chest', name: 'Root cache', chest: { items: ['c6_dawnfists'], gold: 0 } },
          c6_p16: { row: 7.5, x: 0.5, kind: 'camp', name: 'Garden deck' },
          c6_p17: { row: 8.1, x: 0.94, kind: 'chest', name: 'Spare parts', chest: { items: ['c6_ringcell', 'c6_stargel'], gold: 200 } },
          c6_p18: { row: 8.6, x: 0.5, kind: 'fight', name: 'Core bridge', group: 'c6_g_ringwarden' },
          c6_p19: { row: 9.5, x: 0.25, kind: 'event', name: 'Star window', scene: 'c6_window' },
          c6_p20: { row: 9.5, x: 0.75, kind: 'fight', name: 'Quiet stair', group: 'c6_g_keeperknot' },
          c6_p21: { row: 10.1, x: 0.5, kind: 'dungeon', name: 'Ring Station', dungeon: 'c6_ring' }
        },
        // a ring round the station: past the falling beam the road splits into a loop (the root side, left, and the air-leak
        // side, right) that circles the core and closes at the Ring Station on top; the hull road runs up the middle as a spoke.
        links: [['c6_p0', 'c6_p1'], ['c6_p0', 'c6_p2'], ['c6_p1', 'c6_p3'], ['c6_p2', 'c6_p3'], ['c6_p3', 'c6_p4'],
          ['c6_p4', 'c6_p5'], ['c6_p4', 'c6_p6'], ['c6_p4', 'c6_p7'], ['c6_p5', 'c6_p8'], ['c6_p5', 'c6_p9'], ['c6_p6', 'c6_p9'],
          ['c6_p7', 'c6_p9'], ['c6_p7', 'c6_p10'], ['c6_p8', 'c6_p11'], ['c6_p9', 'c6_p11'], ['c6_p10', 'c6_p11'],
          ['c6_p11', 'c6_p12'], ['c6_p11', 'c6_p13'], ['c6_p11', 'c6_p14'], ['c6_p12', 'c6_p15'], ['c6_p15', 'c6_p19'], ['c6_p13', 'c6_p16'],
          ['c6_p14', 'c6_p16'], ['c6_p14', 'c6_p17'], ['c6_p16', 'c6_p18'], ['c6_p16', 'c6_p19'], ['c6_p16', 'c6_p20'],
          ['c6_p17', 'c6_p20'], ['c6_p18', 'c6_p21'], ['c6_p19', 'c6_p21'], ['c6_p20', 'c6_p21']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
