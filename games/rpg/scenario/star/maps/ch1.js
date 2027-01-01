// Pip Star Crew data: the chapter 1 route map, Dry Wells (Ember Dome to the Old Pump Works). Owner: maps job.
// Fixed and hand-made. row 0 = bottom (start); x 0..1 across. Town, dungeon and boss are always shown; the rest are
// white circles until visited. kind: town | scene | event | fight | chest | trader | camp | spot | dungeon.
// Events are layered scenes; every one gives something set by hand or offers a fixed choice (no dead-end costs).
// main: the main story scenes every path must pass, in order (tests/logic-rpg-star.test.js walks every path).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch1.js',
    maps: {
      ch1: { name: 'Dry Wells', leg: 'Ember Dome to the Old Pump Works', start: 'p0', boss: 'p14', main: ['goggles'], chapter: 1, bg: 'sand',
        // the map's ground and props, placed by hand clear of every place and path (tests/logic-rpg-star.test.js)
        scenery: { look: 'desert', deco: [['dome', 0, 0.4], ['mill', 0.88, 0.3], ['mill', 0.98, 0.9], ['tuft', 0.12, 1.1], ['dune', 0.25, -0.4],
          ['tuft', 0.75, -0.4], ['plant', 0.05, 2.1], ['dune', 0.95, 2.1], ['plant', 0, 3.6], ['rock', 1, 3.6],
          ['dune', 0.3, 4.1], ['rock', 0.65, 4.1], ['tuft', 0, 4.6], ['glass', 0.4, 4.7], ['glass', 1, 5.6],
          ['rock', 0, 6.6], ['rock', 0.05, 7.1], ['pipe', 0.15, 7.6], ['ruin', 0.85, 7.3], ['ruin', 0.45, 8.1],
          ['pipe', 0.75, 8.1], ['rock', 0.95, 7.8]] },
        end: { title: 'Chapter 1 cleared!', text: 'The wells fill again. Thanks for trying! The Wind Road is open.' },
        places: {
          p0: { row: 0, x: 0.12, kind: 'town', name: 'Ember Dome', town: 'ember' },
          p1: { row: 0.9, x: 0.38, kind: 'scene', name: 'The dry well', scene: 'goggles' },
          p2: { row: 1.7, x: 0.2, kind: 'fight', name: 'Wind farm path', group: 'g_nib2' },
          p3: { row: 1.9, x: 0.62, kind: 'fight', name: 'Dune edge', group: 'g_moth2' },
          p4: { row: 2.9, x: 0.05, kind: 'chest', name: 'Old supply box', chest: { items: ['rustplate', 'mendgel'], gold: 20 } },
          p5: { row: 2.9, x: 0.38, kind: 'trader', name: 'Rova the trader', shop: 'trader1' },
          p6: { row: 2.9, x: 0.8, kind: 'fight', name: 'Old lamp post', group: 'g_moth3', job: 'nightlights' },
          p7: { row: 3.9, x: 0.85, kind: 'camp', name: 'Wind break camp' },
          p8: { row: 4.8, x: 0.58, kind: 'fight', name: 'Glass flats', group: 'g_crabnib' },
          p9: { row: 4.9, x: 1.0, kind: 'event', name: 'Loose sand', scene: 'dunes', job: 'tamcrate' },
          p10: { row: 5.8, x: 0.1, kind: 'fight', name: 'Beetle rocks', group: 'g_beetcrab' },
          p11: { row: 5.8, x: 0.8, kind: 'chest', name: 'Half-buried crate', chest: { items: ['grease', 'grease'], gold: 40 } },
          p12: { row: 5.8, x: 0.45, kind: 'event', name: 'Windmill shade', scene: 'shade', job: 'lostgoggles' },
          p13: { row: 6.7, x: 0.62, kind: 'fight', name: 'Pump Works gate', group: 'g_bigcrab' },
          p14: { row: 7.6, x: 0.3, kind: 'dungeon', name: 'Old Pump Works', dungeon: 'pumpworks' }
        },
        // a short winding road: it bends right, back left past the chest nook, right to the camp, then left up to the Works.
        // same-row links are side paths (the chest nook by Rova, the crate beside the windmill shade).
        links: [['p0', 'p1'], ['p1', 'p2'], ['p1', 'p3'], ['p2', 'p4'], ['p2', 'p5'], ['p3', 'p5'], ['p3', 'p6'],
          ['p4', 'p5'], ['p5', 'p7'], ['p6', 'p7'], ['p7', 'p8'], ['p7', 'p9'], ['p8', 'p10'], ['p8', 'p12'],
          ['p9', 'p11'], ['p11', 'p12'], ['p11', 'p13'], ['p10', 'p13'], ['p12', 'p13'], ['p13', 'p14']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
