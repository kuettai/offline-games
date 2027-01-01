// Pip Star Crew data: the chapter 4 route map, Buried Lab (the far salt shore down to the Root Heart). Owner: maps job.
// Fixed and hand-made. row 0 = bottom (start); x 0..1 across. Town, dungeons and boss always shown; the rest are
// white circles until visited. main: the main story scenes every path passes, in order.
// Rows with one place (the Lab door, Lab 0, the Caretaker bay, the pod, the hold-out, the sealed hall, Lab 1) are on
// every path. The hold-out (c4_p16) is a fight place whose group is a survive boss (ENGINE NEEDS E2).
// scenery: polish 3 ground look + props (existing prop kinds only), placed clear of places and paths.
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch4.js',
    maps: {
      ch4: { name: 'Buried Lab', leg: 'The far salt shore to the Root Heart', start: 'c4_p0', boss: 'c4_p24',
        main: ['c4_door', 'c4_boot', 'c4_pod', 'c4_arm'], chapter: 4, from: 'ch3', open: 'c4_intro', bg: 'lab',
        scenery: { look: 'buriedlab', deco: [['dune', 0.1, -0.4], ['tuft', 0.9, -0.4], ['dune', 0.05, 1], ['tuft', 0.95, 1], ['ruin', 0.15, 2],
          ['rock', 0.85, 2], ['glass', 0.6, 2.7], ['pipe', 0.5, 4.1], ['dune', 0, 4.9], ['ruin', 1, 4.9],
          ['pipe', 0.2, 5.8], ['glass', 0.8, 5.8], ['ruin', 0.1, 6.7], ['pipe', 0.9, 6.7], ['glass', 0, 8.5],
          ['rock', 1, 8.5], ['pipe', 0.2, 9.4], ['ruin', 0.8, 9.4], ['pipe', 0.1, 10.3], ['glass', 0.9, 10.3],
          ['crystal', 0.5, 11.6], ['pipe', 0.5, 12.7], ['crystal', 0.5, 13.3], ['rock', 0.9, 13.6], ['pipe', 0, 14.5],
          ['crystal', 1, 14.5], ['rock', 0.2, 15.5], ['pipe', 0.8, 15.5]] },
        end: { title: 'Chapter 4 cleared!', text: 'Kip has his dad back. The first seed waits. The cold moon is next.' },
        places: {
          c4_p0: { row: 0, x: 0.5, kind: 'camp', name: 'Skiff landing' },
          c4_p1: { row: 1, x: 0.28, kind: 'fight', name: 'Glass flats', group: 'c4_g_flats' },
          c4_p2: { row: 1, x: 0.72, kind: 'fight', name: 'Shore rocks', group: 'c4_g_rocks' },
          c4_p3: { row: 2, x: 0.5, kind: 'town', name: 'Lab Camp', town: 'c4_labcamp' },
          c4_p4: { row: 2.9, x: 0.1, kind: 'fight', name: 'Dig road', group: 'c4_g_road' },
          c4_p5: { row: 3.4, x: 0.5, kind: 'spot', name: 'Survey stake', flag: 'c4_notes', item: 'c4_notes', job: 'c4_notes',
            text: 'A notebook, tied to the stake. It says JOSS.', none: 'The old stake leans in the wind.' },
          c4_p6: { row: 2.9, x: 0.9, kind: 'trader', name: 'Scrap cart', shop: 'c4_scrap' },
          c4_p7: { row: 3.9, x: 0.08, kind: 'fight', name: 'Sunk hut', group: 'c4_g_hut' },
          c4_p8: { row: 3.9, x: 0.92, kind: 'chest', name: 'Dig cache', chest: { items: ['c4_labgel', 'c4_cell'], gold: 120 } },
          c4_p9: { row: 4.9, x: 0.5, kind: 'scene', name: 'The lab door', scene: 'c4_door' },
          c4_p10: { row: 5.8, x: 0.5, kind: 'dungeon', name: 'Lab 0', dungeon: 'c4_lab0' },
          c4_p11: { row: 6.7, x: 0.5, kind: 'scene', name: 'Caretaker bay', scene: 'c4_boot' },
          c4_p12: { row: 7.6, x: 0.15, kind: 'fight', name: 'Store room', group: 'c4_g_store' },
          c4_p13: { row: 7.6, x: 0.5, kind: 'event', name: 'Old console', scene: 'c4_console' },
          c4_p14: { row: 7.6, x: 0.85, kind: 'chest', name: 'Supply locker', chest: { items: ['c4_labcoat', 'c4_labgel'], gold: 150 } },
          c4_p15: { row: 8.5, x: 0.5, kind: 'scene', name: 'The pod', scene: 'c4_pod' },
          c4_p16: { row: 9.4, x: 0.5, kind: 'fight', name: 'Pod Hall doors', group: 'c4_g_hold' },
          c4_p17: { row: 10.3, x: 0.5, kind: 'scene', name: 'Sealed hall', scene: 'c4_arm' },
          c4_p18: { row: 11.3, x: 0.0, kind: 'fight', name: 'Quiet Room', group: 'c4_g_sentry', job: 'c4_quiet' },
          c4_p19: { row: 12.3, x: 0.12, kind: 'fight', name: 'Root tunnel', group: 'c4_g_tunnel' },
          c4_p20: { row: 11.3, x: 0.92, kind: 'camp', name: 'Cold pipes camp' },
          c4_p21: { row: 13.4, x: 0.1, kind: 'spot', name: 'Pod rows', flag: 'c4_pods', job: 'c4_podcheck',
            text: 'Four pods, four green lights. You press each switch.', none: 'Four green lights glow. All asleep and safe.' },
          c4_p22: { row: 12.3, x: 0.88, kind: 'fight', name: 'Rust kennel', group: 'c4_g_kennel' },
          c4_p23: { row: 14.5, x: 0.5, kind: 'fight', name: 'Root gate', group: 'c4_g_gate' },
          c4_p24: { row: 15.5, x: 0.5, kind: 'dungeon', name: 'Lab 1', dungeon: 'c4_lab1' }
        },
        // a fork that splits and rejoins: past Lab Camp the dig road and the scrap track run as two lanes (the survey stake
        // between them) and meet at the lab door; past the sealed hall the tunnels split into two long branches, the root
        // tunnel side and the cold pipes side, with one rope bridge across (a same-row side path), and rejoin at the Root gate.
        links: [['c4_p0', 'c4_p1'], ['c4_p0', 'c4_p2'], ['c4_p1', 'c4_p3'], ['c4_p2', 'c4_p3'], ['c4_p3', 'c4_p4'], ['c4_p3', 'c4_p5'], ['c4_p3', 'c4_p6'],
          ['c4_p4', 'c4_p7'], ['c4_p5', 'c4_p7'], ['c4_p5', 'c4_p8'], ['c4_p6', 'c4_p8'], ['c4_p7', 'c4_p9'], ['c4_p8', 'c4_p9'], ['c4_p9', 'c4_p10'],
          ['c4_p10', 'c4_p11'], ['c4_p11', 'c4_p12'], ['c4_p11', 'c4_p13'], ['c4_p11', 'c4_p14'], ['c4_p12', 'c4_p15'], ['c4_p13', 'c4_p15'],
          ['c4_p14', 'c4_p15'], ['c4_p15', 'c4_p16'], ['c4_p16', 'c4_p17'], ['c4_p17', 'c4_p18'], ['c4_p17', 'c4_p19'], ['c4_p17', 'c4_p20'],
          ['c4_p18', 'c4_p19'], ['c4_p19', 'c4_p21'], ['c4_p21', 'c4_p23'], ['c4_p20', 'c4_p22'], ['c4_p19', 'c4_p22'], ['c4_p22', 'c4_p23'],
          ['c4_p23', 'c4_p24']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
