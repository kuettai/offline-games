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
        // Two boards (star-route-boards DESIGN 1): A, Lab Road, a switchback up the dunes to Lab 0; B, Under Lab, a
        // descent from the Caretaker bay down to Lab 1. Gate link c4_p10 - c4_p11 (walk it both ways).
        // at: [x, y] on the board (0..1); gates: where the other board's end of a gate link is drawn; deco: [kind, x, y].
        boards: {
          a: { name: 'Lab Road', shape: 'switchback', h: 560, goal: 'c4_p10', ground: '#fbe7bf',
            gates: { c4_p11: { at: [0.84, 0.09], text: 'Down: Under Lab' } },
            deco: [['dune', 0.06, 0.99], ['tuft', 0.62, 0.99], ['rock', 0.95, 0.93], ['dune', 0.93, 0.74], ['glass', 0.08, 0.76],
              ['ruin', 0.96, 0.4], ['tuft', 0.62, 0.38], ['glass', 0.26, 0.25], ['rock', 0.06, 0.18], ['pipe', 0.82, 0.24], ['ruin', 0.3, 0.06], ['dune', 0.72, 0.02]] },
          b: { name: 'Under Lab', shape: 'descent', h: 660, goal: 'c4_p24', ground: '#dfe3f7',
            gates: { c4_p10: { at: [0.2, 0.025], text: 'Up: Lab Road' } },
            deco: [['pipe', 0.05, 0.3], ['pipe', 0.95, 0.3], ['crystal', 0.3, 0.27], ['glass', 0.72, 0.36], ['pipe', 0.04, 0.46], ['crystal', 0.96, 0.47],
              ['rock', 0.6, 0.63], ['ruin', 0.04, 0.72], ['crystal', 0.88, 0.84], ['pipe', 0.3, 0.92], ['rock', 0.72, 0.95], ['crystal', 0.5, 0.74]] }
        },
        end: { title: 'Chapter 4 cleared!', text: 'Kip has his dad back. The first seed waits. The cold moon is next.' },
        places: {
          c4_p0: { row: 0, x: 0.5, board: 'a', at: [0.14, 0.92], kind: 'camp', name: 'Skiff landing' },
          c4_p1: { row: 1, x: 0.28, board: 'a', at: [0.38, 0.8], kind: 'fight', name: 'Glass flats', group: 'c4_g_flats' },
          c4_p2: { row: 1, x: 0.72, board: 'a', at: [0.4, 0.95], kind: 'fight', name: 'Shore rocks', group: 'c4_g_rocks' },
          c4_p3: { row: 2, x: 0.5, board: 'a', at: [0.72, 0.86], kind: 'town', name: 'Lab Camp', town: 'c4_labcamp' },
          c4_p4: { row: 2.9, x: 0.1, board: 'a', at: [0.66, 0.68], kind: 'fight', name: 'Dig road', group: 'c4_g_road' },
          c4_p5: { row: 3.4, x: 0.5, board: 'a', at: [0.5, 0.6], kind: 'spot', name: 'Survey stake', flag: 'c4_notes', item: 'c4_notes', job: 'c4_notes',
            text: 'A notebook, tied to the stake. It says JOSS.', none: 'The old stake leans in the wind.' },
          c4_p6: { row: 2.9, x: 0.9, board: 'a', at: [0.8, 0.52], kind: 'trader', name: 'Scrap cart', shop: 'c4_scrap' },
          c4_p7: { row: 3.9, x: 0.08, board: 'a', at: [0.3, 0.66], kind: 'fight', name: 'Sunk hut', group: 'c4_g_hut' },
          c4_p8: { row: 3.9, x: 0.92, board: 'a', at: [0.42, 0.46], kind: 'chest', name: 'Dig cache', chest: { items: ['c4_labgel', 'c4_cell'], gold: 120 } },
          c4_p9: { row: 4.9, x: 0.5, board: 'a', at: [0.15, 0.4], kind: 'scene', name: 'The lab door', scene: 'c4_door' },
          c4_p10: { row: 5.8, x: 0.5, board: 'a', at: [0.54, 0.17], kind: 'dungeon', name: 'Lab 0', dungeon: 'c4_lab0' },
          c4_p11: { row: 6.7, x: 0.5, board: 'b', at: [0.5, 0.08], kind: 'scene', name: 'Caretaker bay', scene: 'c4_boot' },
          c4_p12: { row: 7.6, x: 0.15, board: 'b', at: [0.18, 0.19], kind: 'fight', name: 'Store room', group: 'c4_g_store' },
          c4_p13: { row: 7.6, x: 0.5, board: 'b', at: [0.5, 0.2], kind: 'event', name: 'Old console', scene: 'c4_console' },
          c4_p14: { row: 7.6, x: 0.85, board: 'b', at: [0.82, 0.19], kind: 'chest', name: 'Supply locker', chest: { items: ['c4_labcoat', 'c4_labgel'], gold: 150 } },
          c4_p15: { row: 8.5, x: 0.5, board: 'b', at: [0.5, 0.31], kind: 'scene', name: 'The pod', scene: 'c4_pod' },
          c4_p16: { row: 9.4, x: 0.5, board: 'b', at: [0.5, 0.41], kind: 'fight', name: 'Pod Hall doors', group: 'c4_g_hold' },
          c4_p17: { row: 10.3, x: 0.5, board: 'b', at: [0.5, 0.51], kind: 'scene', name: 'Sealed hall', scene: 'c4_arm' },
          c4_p18: { row: 11.3, x: 0.0, board: 'b', at: [0.13, 0.6], kind: 'fight', name: 'Quiet Room', group: 'c4_g_sentry', job: 'c4_quiet' },
          c4_p19: { row: 12.3, x: 0.12, board: 'b', at: [0.31, 0.69], kind: 'fight', name: 'Root tunnel', group: 'c4_g_tunnel' },
          c4_p20: { row: 11.3, x: 0.92, board: 'b', at: [0.86, 0.61], kind: 'camp', name: 'Cold pipes camp' },
          c4_p21: { row: 13.4, x: 0.1, board: 'b', at: [0.17, 0.82], kind: 'spot', name: 'Pod rows', flag: 'c4_pods', job: 'c4_podcheck',
            text: 'Four pods, four green lights. You press each switch.', none: 'Four green lights glow. All asleep and safe.' },
          c4_p22: { row: 12.3, x: 0.88, board: 'b', at: [0.7, 0.73], kind: 'fight', name: 'Rust kennel', group: 'c4_g_kennel' },
          c4_p23: { row: 14.5, x: 0.5, board: 'b', at: [0.5, 0.85], kind: 'fight', name: 'Root gate', group: 'c4_g_gate' },
          c4_p24: { row: 15.5, x: 0.5, board: 'b', at: [0.5, 0.95], kind: 'dungeon', name: 'Lab 1', dungeon: 'c4_lab1' }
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
