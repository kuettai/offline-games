// Pip Ember & Ribbon: the chapter 1 route map, Ember Pass (Cinder Keep to the Ember Bridge). Today's one-board map
// (REVIEW B5): row 0 = bottom (the back stair of the keep), x 0..1 across. Main scenes on every path, in order:
// c1_flee (the servants' door), c1_ember (the Cold ledge: the Shade first glows). Max 3 fights in a row; a chest,
// a camp and a town (Millbrook). Events give something set by hand or a fixed choice. Scenery: art/places.js mapBg.pass.
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch1.js',
    maps: {
      ch1: { name: 'Ember Pass', leg: 'Cinder Keep to the Ember Bridge', start: 'p0', boss: 'p17', main: ['c1_flee', 'c1_ember'], chapter: 1,
        bg: 'pass', party: { only: ['soren'], lv: 1 },
        scenery: { look: 'pass', deco: [
          ['pine', 0.75, 0.2], ['rock', 1, 0.9], ['tower', 0.02, 2], ['cliff', 0.7, 4.1], ['banner', 0.98, 4.1], ['mill', 0.48, 4],
          ['pine', 0.02, 5.5], ['ember', 0.2, 6], ['rock', 0.5, 6.1], ['pine', 0.98, 7], ['tower', 0.75, 8.3], ['banner', 1, 9],
          ['ember', 0.12, 9.5], ['cliff', 0.02, 10.4], ['mill', 0.98, 10.3], ['rock', 0.45, 10.5]] },
        end: { title: 'Chapter 1 cleared!', text: 'The river carries Soren south, to the sea. Next: Lila of Pell.' },
        places: {
          p0: { row: 0, x: 0.1, kind: 'camp', name: 'Back stair' },
          p1: { row: 1, x: 0.3, kind: 'scene', name: "Servants' door", scene: 'c1_flee' },
          p2: { row: 2, x: 0.55, kind: 'fight', name: 'Guard hall', group: 'c1_g_husk2' },
          p3: { row: 2, x: 0.88, kind: 'fight', name: 'Banner gallery', group: 'c1_g_wraithhusk' },
          p4: { row: 3, x: 0.2, kind: 'chest', name: 'Armory rack', chest: { items: ['c1_keepmail', 'salve'], gold: 20 } },
          p5: { row: 3, x: 0.5, kind: 'fight', name: 'Keep yard', group: 'c1_g_wraith2' },
          p6: { row: 3, x: 0.82, kind: 'event', name: 'Old shrine', scene: 'c1_shrine' },
          p7: { row: 4, x: 0.22, kind: 'town', name: 'Millbrook', town: 'c1_millbrook' },
          p8: { row: 5, x: 0.3, kind: 'fight', name: 'Ash slope', group: 'c1_g_mite2' },
          p9: { row: 5, x: 0.55, kind: 'trader', name: 'Pass peddler', shop: 'c1_trader' },
          p10: { row: 5, x: 0.9, kind: 'event', name: 'Mine cart', scene: 'c1_cart' },
          p11: { row: 6, x: 0.9, kind: 'scene', name: 'Cold ledge', scene: 'c1_ember' },
          p12: { row: 7.2, x: 0.12, kind: 'fight', name: 'Coal den', group: 'c1_g_pup2', job: 'c1_lostpick' },
          p13: { row: 7.2, x: 0.45, kind: 'event', name: 'Crow ridge', scene: 'c1_crows', job: 'c1_crowbell' },
          p14: { row: 7.2, x: 0.72, kind: 'chest', name: 'Ledge cache', chest: { items: ['salve', 'tea'], gold: 40 } },
          p15: { row: 8.2, x: 0.1, kind: 'camp', name: 'Pass hut' },
          p16: { row: 9.2, x: 0.4, kind: 'fight', name: 'Bridge road', group: 'c1_g_captain' },
          p17: { row: 10.2, x: 0.72, kind: 'dungeon', name: 'The Ember Bridge', dungeon: 'c1_bridge' }
        },
        links: [['p0', 'p1'], ['p1', 'p2'], ['p1', 'p3'], ['p2', 'p4'], ['p2', 'p5'], ['p3', 'p5'], ['p3', 'p6'],
          ['p4', 'p7'], ['p5', 'p7'], ['p6', 'p7'], ['p7', 'p8'], ['p7', 'p9'], ['p7', 'p10'], ['p8', 'p11'], ['p9', 'p11'],
          ['p10', 'p11'], ['p11', 'p12'], ['p11', 'p13'], ['p11', 'p14'], ['p12', 'p15'], ['p13', 'p15'], ['p14', 'p15'],
          ['p15', 'p16'], ['p16', 'p17'],
          // side paths (same row, walkable both ways)
          ['p2', 'p3'], ['p4', 'p5'], ['p5', 'p6'], ['p8', 'p9'], ['p9', 'p10'], ['p12', 'p13'], ['p13', 'p14']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
