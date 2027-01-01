// Pip Ember & Ribbon: the chapter 6 route map, the Thornfield valley (the Old Ferry up to the Valley Front). Today's
// one-board map (REVIEW B5; DESIGN 3 wants a long bottom-up strip, ENGINE-NEEDS). row 0 = bottom, x 0..1 across.
// Main scenes on every path, in order: c6_drums (Drum hill: the two armies), c6_bram (Bram's tale of Hask). Every path
// passes Thornfield Camp (the town) and the Thornfield dungeon (the War Tortoise, the mid boss). Max 3 fights in a row.
// All four heroes from the start (CONTRACT.md 6: only all four, Lv 16). Opens with c6_intro (the reunion at the Old Ferry).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch6.js',
    maps: {
      ch6: { name: 'Thornfield', leg: 'The Old Ferry to the Valley Front', start: 'c6_p0', boss: 'c6_p19', main: ['c6_drums', 'c6_bram'], chapter: 6,
        from: 'ch5', open: 'c6_intro', bg: 'thorn', party: { only: ['soren', 'lila', 'dob', 'bram'], lv: 16 },
        scenery: { look: 'valley', deco: [
          ['rock', 0.4, 0], ['pine', 0.75, 0.3], ['thorn', 1, 1.2], ['tent', 0.7, 1.6], ['pine', 0.05, 2.3], ['banner', 0.2, 3],
          ['tent', 0.95, 2.8], ['thorn', 0.1, 4.4], ['catapult', 0.3, 5.3], ['rock', 0.05, 5.8], ['tent', 0.95, 6], ['banner', 0.3, 6.4],
          ['thorn', 0.28, 7.5], ['thorn', 0.72, 7.5], ['catapult', 0.05, 10], ['banner', 0.95, 10], ['pine', 0.25, 10.3],
          ['tent', 0.75, 10.3]] },
        end: { title: 'Chapter 6 cleared!', text: 'Two armies put down their spears. Next: home, to Cinder Vale.' },
        places: {
          c6_p0: { row: 0, x: 0.08, kind: 'camp', name: 'Old Ferry' },
          c6_p1: { row: 1, x: 0.12, kind: 'fight', name: 'River road', group: 'c6_g_pike3' },
          c6_p2: { row: 1, x: 0.4, kind: 'fight', name: 'Reed bank', group: 'c6_g_wasp3' },
          c6_p3: { row: 2, x: 0.45, kind: 'scene', name: 'Drum hill', scene: 'c6_drums' },
          c6_p4: { row: 3, x: 0.62, kind: 'town', name: 'Thornfield Camp', town: 'c6_camp' },
          c6_p5: { row: 4, x: 0.45, kind: 'fight', name: 'Wheat rows', group: 'c6_g_mawwasp' },
          c6_p6: { row: 4, x: 0.7, kind: 'event', name: 'Old well', scene: 'c6_well' },
          c6_p7: { row: 4, x: 0.95, kind: 'trader', name: 'Road peddler', shop: 'c6_trader' },
          c6_p8: { row: 5, x: 0.8, kind: 'dungeon', name: 'Thornfield', dungeon: 'c6_thornfield' },
          c6_p9: { row: 6, x: 0.6, kind: 'scene', name: 'Night fire', scene: 'c6_bram' },
          c6_p10: { row: 7, x: 0.06, kind: 'fight', name: 'Mole field', group: 'c6_g_mole2', job: 'c6_lostskin' },
          c6_p11: { row: 7, x: 0.5, kind: 'event', name: 'Post wagon', scene: 'c6_supply', job: 'c6_post' },
          c6_p12: { row: 7, x: 0.94, kind: 'chest', name: 'Burnt cart', chest: { items: ['bigsalve', 'tea', 'tea'], gold: 400 } },
          c6_p13: { row: 8, x: 0.1, kind: 'fight', name: 'Pike line', group: 'c6_g_pikemole' },
          c6_p14: { row: 8, x: 0.5, kind: 'camp', name: 'Hill camp' },
          c6_p15: { row: 8, x: 0.9, kind: 'event', name: 'Torn banner', scene: 'c6_banner' },
          c6_p16: { row: 9, x: 0.2, kind: 'fight', name: "Captain's post", group: 'c6_g_captain' },
          c6_p17: { row: 9, x: 0.55, kind: 'fight', name: 'Spear gap', group: 'c6_g_pikemaw' },
          c6_p18: { row: 9, x: 0.88, kind: 'chest', name: 'Lookout cache', chest: { items: ['c6_dawnblade'], gold: 0 } },
          c6_p19: { row: 10, x: 0.5, kind: 'dungeon', name: 'The Valley Front', dungeon: 'c6_front' }
        },
        links: [['c6_p0', 'c6_p1'], ['c6_p0', 'c6_p2'], ['c6_p1', 'c6_p3'], ['c6_p2', 'c6_p3'], ['c6_p3', 'c6_p4'],
          ['c6_p4', 'c6_p5'], ['c6_p4', 'c6_p6'], ['c6_p4', 'c6_p7'], ['c6_p5', 'c6_p8'], ['c6_p6', 'c6_p8'], ['c6_p7', 'c6_p8'],
          ['c6_p8', 'c6_p9'], ['c6_p9', 'c6_p10'], ['c6_p9', 'c6_p11'], ['c6_p9', 'c6_p12'],
          ['c6_p10', 'c6_p13'], ['c6_p10', 'c6_p14'], ['c6_p11', 'c6_p14'], ['c6_p12', 'c6_p14'], ['c6_p12', 'c6_p15'],
          ['c6_p13', 'c6_p16'], ['c6_p14', 'c6_p16'], ['c6_p14', 'c6_p17'], ['c6_p15', 'c6_p17'], ['c6_p15', 'c6_p18'],
          ['c6_p16', 'c6_p19'], ['c6_p17', 'c6_p19'], ['c6_p18', 'c6_p19'],
          // side paths (same row, walkable both ways)
          ['c6_p13', 'c6_p14'], ['c6_p14', 'c6_p15']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
