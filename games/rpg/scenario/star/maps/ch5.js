// Pip Star Crew data: the chapter 5 route map, Cold Moon (the shuttle pad on Brindle to the Ice Vents). Owner: maps job.
// Fixed and hand-made. row 0 = bottom (start); x 0..1 across. Town, dungeon and boss always shown; the rest are
// white circles until visited. main: the main story scenes every path passes, in order.
// Links with a third item { need: itemId } open only while the party holds that key item (the Drill Cart cuts the ice
// road; REVIEW D vehicle gate, same shape as ch3's Skiff). The cart comes from the main scene right below them.
// scenery (polish 3): the ground look and hand-placed props, kept to the map edges, clear of places and paths.
(function (root) {
  'use strict';
  var CART = { need: 'c5_drillcart' };
  var T = {
    file: 'maps/ch5.js',
    maps: {
      ch5: { name: 'Cold Moon', leg: 'Brindle shuttle pad to the Ice Vents', start: 'c5_p0', boss: 'c5_p23', main: ['c5_landing', 'c5_drill', 'c5_doorknows'],
        chapter: 5, from: 'ch4', open: 'c5_door', bg: 'moon',
        scenery: { look: 'coldmoon', deco: [['crater', 0, -0.6], ['icepeak', 0.9, -0.4], ['rock', 0, 1.6], ['vent', 1, 1.4], ['dome', 0.15, 3.1],
          ['dome', 0.9, 3.1], ['icepeak', 0, 4.6], ['crater', 1, 4.6], ['icepeak', 0, 6], ['vent', 1, 6.1],
          ['crystal', 0, 7.6], ['crater', 1, 8.2], ['icepeak', 0, 9.6], ['crystal', 1, 10.8], ['icepeak', 0, 11.6],
          ['crystal', 1, 11.6]] },
        end: { title: 'Chapter 5 cleared!', text: 'Oda keeps the first seed. Next stop: the Drift.' },
        places: {
          c5_p0: { row: 0, x: 0.1, kind: 'camp', name: 'Shuttle pad' },
          c5_p1: { row: 0.6, x: 0.55, kind: 'fight', name: 'Frost flats', group: 'c5_g_mite3' },
          c5_p2: { row: 1.3, x: 0.35, kind: 'fight', name: 'Vent rim', group: 'c5_g_batmite' },
          c5_p3: { row: 2.0, x: 0.9, kind: 'scene', name: 'Brindle sky', scene: 'c5_landing' },
          c5_p4: { row: 2.9, x: 0.75, kind: 'town', name: 'Brindle Base', town: 'c5_brindle' },
          c5_p5: { row: 3.7, x: 0.35, kind: 'fight', name: 'Ice road', group: 'c5_g_beetle2' },
          c5_p6: { row: 4.2, x: 0.6, kind: 'spot', name: 'Low echo', flag: 'c5_echo1', job: 'c5_choir',
            text: 'Lumo hums. The ice answers with a low note!', none: 'The ice still hums low.' },
          c5_p7: { row: 4.7, x: 0.85, kind: 'trader', name: 'Moon trader', shop: 'c5_trader' },
          c5_p8: { row: 4.9, x: 0.15, kind: 'camp', name: 'Rest hut' },
          c5_p9: { row: 5.4, x: 0.4, kind: 'fight', name: 'Rime field', group: 'c5_g_wispmite' },
          c5_p10: { row: 5.9, x: 0.65, kind: 'chest', name: 'Frozen crate', chest: { items: ['c5_thawgel', 'c5_furcoat'], gold: 200 } },
          c5_p11: { row: 6.6, x: 0.1, kind: 'scene', name: 'Old drill shed', scene: 'c5_drill' },
          c5_p12: { row: 8.0, x: 0.15, kind: 'fight', name: 'Drill tunnel', group: 'c5_g_drone2' },
          c5_p13: { row: 7.6, x: 0.38, kind: 'spot', name: 'Middle echo', flag: 'c5_echo2', job: 'c5_choir',
            text: 'Lumo sings. A middle note rings through the tunnel!', none: 'The tunnel still rings.' },
          c5_p14: { row: 7.2, x: 0.6, kind: 'event', name: 'Ice bridge', scene: 'c5_icebridge' },
          c5_p15: { row: 8.6, x: 0.4, kind: 'camp', name: 'Crater camp' },
          c5_p16: { row: 8.0, x: 0.85, kind: 'scene', name: 'Old survey cache', scene: 'c5_twogoggles' },
          c5_p17: { row: 9.5, x: 0.4, kind: 'fight', name: 'Crystal shelf', group: 'c5_g_crab2' },
          c5_p18: { row: 9.2, x: 0.7, kind: 'spot', name: 'High echo', flag: 'c5_echo3', job: 'c5_choir',
            text: 'Lumo reaches high. The crystals sing back!', none: 'The crystals still sparkle.' },
          c5_p19: { row: 8.9, x: 0.98, kind: 'scene', name: 'Star ridge', scene: 'c5_stars' },
          c5_p20: { row: 10.2, x: 0.92, kind: 'scene', name: 'Vault door', scene: 'c5_doorknows' },
          c5_p21: { row: 11.0, x: 0.2, kind: 'event', name: "Keeper's garden", scene: 'c5_garden' },
          c5_p22: { row: 11.2, x: 0.6, kind: 'fight', name: 'Vault guard', group: 'c5_g_guard' },
          c5_p23: { row: 12.1, x: 0.2, kind: 'dungeon', name: 'Ice Vents', dungeon: 'c5_icevents' }
        },
        // a zig-zag switchback up the snow: the road climbs right to Brindle Base, back left to the drill shed, right again
        // to the vault door and left up to the Ice Vents; each leg's stops sit across it in lanes.
        links: [['c5_p0', 'c5_p1'], ['c5_p0', 'c5_p2'], ['c5_p1', 'c5_p3'], ['c5_p2', 'c5_p3'], ['c5_p3', 'c5_p4'],
          ['c5_p4', 'c5_p5'], ['c5_p4', 'c5_p6'], ['c5_p4', 'c5_p7'], ['c5_p5', 'c5_p8'], ['c5_p5', 'c5_p9'], ['c5_p6', 'c5_p9'],
          ['c5_p7', 'c5_p9'], ['c5_p7', 'c5_p10'], ['c5_p8', 'c5_p11'], ['c5_p9', 'c5_p11'], ['c5_p10', 'c5_p11'],
          ['c5_p11', 'c5_p12', CART], ['c5_p11', 'c5_p13', CART], ['c5_p11', 'c5_p14', CART],
          ['c5_p12', 'c5_p15'], ['c5_p13', 'c5_p15'], ['c5_p14', 'c5_p15'], ['c5_p13', 'c5_p16'],
          ['c5_p15', 'c5_p17'], ['c5_p15', 'c5_p18'], ['c5_p16', 'c5_p18'], ['c5_p16', 'c5_p19'],
          ['c5_p17', 'c5_p20'], ['c5_p18', 'c5_p20'], ['c5_p19', 'c5_p20'], ['c5_p20', 'c5_p21'], ['c5_p20', 'c5_p22'],
          ['c5_p21', 'c5_p23'], ['c5_p22', 'c5_p23']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
