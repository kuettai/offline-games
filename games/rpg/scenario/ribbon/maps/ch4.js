// Pip Ember & Ribbon: the chapter 4 route map, the Shade Wood (the river bank to the Old Shrine). DESIGN 3 asks for a
// paper map (wide land, few stops); that style is not built (REVIEW B5), so this is today's one-board map with the
// paper look (art/ch4/places.js mapBg.c4paper). row 0 = bottom, x 0..1 across. Main scenes on every path, in order:
// c4_meet (the exile camp gate: Bram joins), c4_wood (the Shade whispers), c4_lullaby (the fire ring, an ink-wash
// memory). Two dungeons: the Stag glade (mid boss) and the Old Shrine (end boss). Two towns: the camp and the yard.
// Party (CONTRACT.md 6): Soren alone at Lv 11; Bram joins in c4_meet. Rows 1 fights are one foe (Soren alone).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch4.js',
    maps: {
      ch4: { name: 'The Shade Wood', leg: 'The cold river to the Old Shrine', start: 'c4_p0', boss: 'c4_p21', main: ['c4_meet', 'c4_wood', 'c4_lullaby'],
        chapter: 4, from: 'ch3', open: 'c4_intro', bg: 'c4wood', party: { only: ['soren'], lv: 11 },
        scenery: { look: 'c4paper', deco: [
          ['c4pine', 0.15, -0.1], ['c4stone', 0.85, 0.1], ['c4fern', 0.5, 1], ['c4tent', 0.05, 2.3], ['c4pine', 0.95, 2.6],
          ['c4pine', 0.25, 3.2], ['c4fern', 0.75, 3], ['c4mushroom', 0.5, 5.4], ['c4pine', 0.02, 6.2], ['c4fern', 0.98, 6.3],
          ['c4pine', 0.28, 7.6], ['c4mushroom', 0.72, 7.4], ['c4stone', 0.1, 8.8], ['c4pine', 0.9, 8.9], ['c4lantern', 0.25, 9.6],
          ['c4fern', 0.75, 9.7], ['c4mushroom', 0.5, 11.9], ['c4pine', 0.02, 12.8], ['c4lantern', 0.98, 12.6], ['c4stone', 0.1, 14.5],
          ['c4pine', 0.9, 14.2]] },
        end: { title: 'Chapter 4 cleared!', text: 'Soren holds his Shade calm. At dawn, a boat waits at the Old Ferry. Next: Lila in Bellmarch.' },
        places: {
          c4_p0: { row: 0, x: 0.5, kind: 'camp', name: 'Cold river bank' },
          c4_p1: { row: 0.9, x: 0.12, kind: 'fight', name: 'Pine road', group: 'c4_g_pike' },
          c4_p2: { row: 1.1, x: 0.88, kind: 'fight', name: 'Ridge trail', group: 'c4_g_hog' },
          c4_p3: { row: 2.1, x: 0.5, kind: 'scene', name: 'Camp gate', scene: 'c4_meet' },
          c4_p4: { row: 3.1, x: 0.5, kind: 'town', name: 'The Exile Camp', town: 'c4_camp' },
          c4_p5: { row: 4, x: 0.08, kind: 'fight', name: 'Thorn path', group: 'c4_g_pikehog2' },
          c4_p6: { row: 4.4, x: 0.5, kind: 'chest', name: 'Old supply cart', chest: { items: ['bigsalve', 'tea'], gold: 300 } },
          c4_p7: { row: 4.1, x: 0.92, kind: 'event', name: "Hunters' blind", scene: 'c4_blind' },
          c4_p8: { row: 5.4, x: 0.22, kind: 'fight', name: "Wood's edge", group: 'c4_g_snarehog' },
          c4_p9: { row: 5.2, x: 0.8, kind: 'fight', name: 'Root hollow', group: 'c4_g_snare2', job: 'c4_lostscout' },
          c4_p10: { row: 6.4, x: 0.5, kind: 'scene', name: 'The Shade Wood', scene: 'c4_wood' },
          c4_p11: { row: 7.3, x: 0.08, kind: 'fight', name: 'Gloom bog', group: 'c4_g_wisp3' },
          c4_p12: { row: 7.5, x: 0.92, kind: 'event', name: 'Fallen oak', scene: 'c4_oak', job: 'c4_herbs' },
          c4_p13: { row: 8.5, x: 0.5, kind: 'dungeon', name: 'Stag glade', dungeon: 'c4_glade' },
          c4_p14: { row: 9.5, x: 0.5, kind: 'scene', name: 'Fire ring', scene: 'c4_lullaby' },
          c4_p15: { row: 10.4, x: 0.08, kind: 'fight', name: 'Mossy steps', group: 'c4_g_snarewisp' },
          c4_p16: { row: 10.8, x: 0.5, kind: 'trader', name: 'Wood peddler', shop: 'c4_peddler' },
          c4_p17: { row: 10.4, x: 0.92, kind: 'event', name: 'Standing stones', scene: 'c4_stones' },
          c4_p18: { row: 11.8, x: 0.2, kind: 'fight', name: 'Lion steps', group: 'c4_g_lionwisp' },
          c4_p19: { row: 11.7, x: 0.8, kind: 'chest', name: 'Moss urn', chest: { items: ['bigsalve', 'wakeup'], gold: 400 } },
          c4_p20: { row: 12.8, x: 0.5, kind: 'town', name: 'Shrine Yard', town: 'c4_yard' },
          c4_p22: { row: 13.7, x: 0.35, kind: 'fight', name: 'Shrine road', group: 'c4_g_sergeant' },
          c4_p21: { row: 14.7, x: 0.55, kind: 'dungeon', name: 'The Old Shrine', dungeon: 'c4_shrine' }
        },
        links: [['c4_p0', 'c4_p1'], ['c4_p0', 'c4_p2'], ['c4_p1', 'c4_p3'], ['c4_p2', 'c4_p3'], ['c4_p3', 'c4_p4'],
          ['c4_p4', 'c4_p5'], ['c4_p4', 'c4_p6'], ['c4_p4', 'c4_p7'], ['c4_p5', 'c4_p8'], ['c4_p6', 'c4_p8'], ['c4_p6', 'c4_p9'], ['c4_p7', 'c4_p9'],
          ['c4_p8', 'c4_p10'], ['c4_p9', 'c4_p10'], ['c4_p10', 'c4_p11'], ['c4_p10', 'c4_p12'], ['c4_p11', 'c4_p13'], ['c4_p12', 'c4_p13'],
          ['c4_p13', 'c4_p14'], ['c4_p14', 'c4_p15'], ['c4_p14', 'c4_p16'], ['c4_p14', 'c4_p17'], ['c4_p15', 'c4_p18'], ['c4_p16', 'c4_p18'],
          ['c4_p16', 'c4_p19'], ['c4_p17', 'c4_p19'], ['c4_p18', 'c4_p20'], ['c4_p19', 'c4_p20'], ['c4_p20', 'c4_p22'], ['c4_p22', 'c4_p21']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
