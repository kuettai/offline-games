// Pip Ember & Ribbon: the chapter 7 route map, the King Road home (Thornfield to the top of Cinder Keep). Today's
// one-board map (REVIEW B5; DESIGN 3 wants linked boards bottom-up by keep floor, ENGINE-NEEDS). row 0 = bottom.
// Main scenes on every path, in order: c7_road (the hill road home), c7_gate (the great gate). Every path passes the
// town (Cinder Vale) and the low keep (the Twin Gate Knights, the mid boss). Max 3 fights in a row.
// Two dead-end side places hold the optional bosses ("after ch6", foes/foes.md): Pell Sea Cave (Grandmother Shoal,
// off the Pass trader: Lila's food ship sails there) and the Sealed Forge (The Old Kiln, off the inner yard). They are on
// no path to the boss, so the main road never needs them. ending: the scenes after the last boss, in order; end.credits:
// the credits roll (Star ch6 names, CONTRACT.md 6). No map names ch7 as `from`: there is no next chapter.
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch7.js',
    maps: {
      ch7: { name: 'The Last Stage', leg: 'The King Road to the top of Cinder Keep', start: 'c7_p0', boss: 'c7_p22', main: ['c7_road', 'c7_gate'],
        chapter: 7, from: 'ch6', open: 'c7_intro', bg: 'vale', party: { only: ['soren', 'lila', 'dob', 'bram'], lv: 21 },
        scenery: { look: 'keepvale', deco: [
          ['pine', 0.1, 0.2], ['lamp', 0.9, 0.2], ['wall', 0.05, 1.8], ['pine', 0.95, 1.8], ['lamp', 0.2, 2.6], ['tower', 0.8, 2.6],
          ['gatepost', 0.25, 5.3], ['banner', 0.75, 5.6], ['wall', 0.02, 6.2], ['lamp', 0.98, 6.6], ['tower', 0.28, 8.1],
          ['tower', 0.72, 8.1], ['banner', 0.02, 9.8], ['wall', 0.98, 10], ['lamp', 0.25, 10.4], ['gatepost', 0.75, 10.4]] },
        end: { title: 'The End', text: 'The Queen is awake. The storm is quiet. Cinder Vale dances.',
          credits: ['Pip Ember & Ribbon', 'Soren, Lila, Dob and Bram', 'With the Queen of Cinder Vale', 'Made by the Offline Games crew',
            'No ads. Plays with no internet.', 'Thank you for playing!'] },
        ending: ['c7_quiet', 'c7_forgive', 'c7_festival', 'c7_sill'],
        places: {
          c7_p0: { row: 0, x: 0.5, kind: 'camp', name: 'King Road' },
          c7_p1: { row: 1, x: 0.28, kind: 'fight', name: 'Mile stones', group: 'c7_g_shade2' },
          c7_p2: { row: 1, x: 0.72, kind: 'fight', name: 'Burnt farm', group: 'c7_g_lantern2' },
          c7_p3: { row: 2, x: 0.5, kind: 'scene', name: 'Hill road', scene: 'c7_road' },
          c7_p4: { row: 3, x: 0.5, kind: 'town', name: 'Cinder Vale', town: 'c7_cinder' },
          c7_p5: { row: 4, x: 0.15, kind: 'fight', name: 'Old orchard', group: 'c7_g_knightshade', job: 'c7_oldbanner' },
          c7_p6: { row: 4, x: 0.5, kind: 'event', name: 'Market lane', scene: 'c7_market' },
          c7_p7: { row: 4, x: 0.8, kind: 'trader', name: 'Pass trader', shop: 'c7_trader' },
          c7_p8: { row: 5, x: 0.96, kind: 'dungeon', name: 'Pell Sea Cave', dungeon: 'c7_seacave' },
          c7_p9: { row: 5, x: 0.5, kind: 'scene', name: 'The great gate', scene: 'c7_gate' },
          c7_p10: { row: 6.2, x: 0.5, kind: 'dungeon', name: 'Keep, low floors', dungeon: 'c7_lowkeep' },
          c7_p11: { row: 7.2, x: 0.22, kind: 'fight', name: 'Inner yard', group: 'c7_g_mirrorknight' },
          c7_p12: { row: 7.2, x: 0.5, kind: 'camp', name: 'Old chapel' },
          c7_p13: { row: 7.2, x: 0.78, kind: 'event', name: 'Bell tower', scene: 'c7_bells', job: 'c7_lostbells' },
          c7_p14: { row: 7.2, x: 0, kind: 'dungeon', name: 'Sealed Forge', dungeon: 'c7_forge' },
          c7_p15: { row: 8.2, x: 0.06, kind: 'fight', name: 'Wall walk', group: 'c7_g_lanternknight' },
          c7_p16: { row: 8.2, x: 0.5, kind: 'chest', name: 'Guard room', chest: { items: ['c7_ribbonfan', 'bigsalve'], gold: 600 } },
          c7_p17: { row: 8.2, x: 0.94, kind: 'event', name: 'Old study', scene: 'c7_letter' },
          c7_p18: { row: 9.2, x: 0.22, kind: 'fight', name: 'High stair', group: 'c7_g_captain' },
          c7_p19: { row: 9.2, x: 0.5, kind: 'fight', name: 'Lantern hall', group: 'c7_g_lanternshade' },
          c7_p20: { row: 9.2, x: 0.78, kind: 'fight', name: 'Mirror gallery', group: 'c7_g_mirror' },
          c7_p21: { row: 9.2, x: 1, kind: 'chest', name: 'Gallery chest', chest: { items: ['c7_thunderdrum'], gold: 0 } },
          c7_p22: { row: 10.2, x: 0.5, kind: 'dungeon', name: 'Keep, high floors', dungeon: 'c7_highkeep' }
        },
        links: [['c7_p0', 'c7_p1'], ['c7_p0', 'c7_p2'], ['c7_p1', 'c7_p3'], ['c7_p2', 'c7_p3'], ['c7_p3', 'c7_p4'],
          ['c7_p4', 'c7_p5'], ['c7_p4', 'c7_p6'], ['c7_p4', 'c7_p7'], ['c7_p7', 'c7_p8'],
          ['c7_p5', 'c7_p9'], ['c7_p6', 'c7_p9'], ['c7_p7', 'c7_p9'], ['c7_p9', 'c7_p10'],
          ['c7_p10', 'c7_p11'], ['c7_p10', 'c7_p12'], ['c7_p10', 'c7_p13'], ['c7_p11', 'c7_p14'],
          ['c7_p11', 'c7_p15'], ['c7_p12', 'c7_p15'], ['c7_p12', 'c7_p16'], ['c7_p13', 'c7_p16'], ['c7_p13', 'c7_p17'],
          ['c7_p15', 'c7_p18'], ['c7_p15', 'c7_p19'], ['c7_p16', 'c7_p19'], ['c7_p17', 'c7_p19'], ['c7_p17', 'c7_p20'], ['c7_p20', 'c7_p21'],
          ['c7_p18', 'c7_p22'], ['c7_p19', 'c7_p22'], ['c7_p20', 'c7_p22'],
          // side paths (same row, walkable both ways)
          ['c7_p11', 'c7_p12'], ['c7_p12', 'c7_p13'], ['c7_p18', 'c7_p19'], ['c7_p19', 'c7_p20']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
