// Pip Ember & Ribbon: the chapter 7 mid dungeon, Cinder Keep's low floors. Rooms (index kept for old saves): 0 the Low
// Halls (the locked servants' door at its top), 1 the Great Gate (the Twin Gate Knights, the mid boss), 2 the
// Servants' Passage (between the two), 3 the Laundry (the servants' key chest), 4 the Old Cellar (secret, behind the Low Halls' cracked
// wall). 'r' barrels, 'b' linen beds, '~' wash tubs. Beating them does not end the chapter (only the boss place's dungeon does).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it). The boss hint stands at the way in: Nessa, the keep
// maid from ch1 (c1_nessa), who has kept the servants' door open for Soren all this time.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_lowkeep.js',
    dungeons: {
      c7_lowkeep: { name: 'Cinder Keep, low floors', bg: 'keephall', look: 'c7_lowkeep', rooms: [
        { name: 'The Low Halls', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '####L####', '#.......#', '#.r.r.r.#', 'D.......#', '#.rr.rr.#', '#.......#', '#......XD', '#.r...r.#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 2, toAt: [2, 6] }, { at: [0, 4], to: 3, toAt: [5, 2] }, { at: [8, 7], to: 4, toAt: [1, 2] }],
          locks: [{ at: [4, 1], flag: 'c7_lk_servkey', hint: 'The servants\' door is locked. Nessa hid the key in the Laundry.' }],
          foes: [{ id: 'f1', group: 'c7_g_knight2', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c7_g_shade3', route: row(6, 1, 7), sight: 1 },
            { id: 'f3', group: 'c7_g_lanternknight', route: row(2, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'tea'], gold: 500 } },
          npcs: { nessa: { at: [6, 9], who: 'c1_nessa', lines: ['Prince! I kept the servants\' door open for you.', 'Two knights guard the great gate. One chain links them.',
            'Their Cross Cut needs both. Break one, it stops.', 'White: Sword and Frost. Black: Ember and Fan.', 'Undo one, and the other ties two Knots.',
            'The last one standing shuts the gate. Hit hard then.'] } } },
        { name: 'The Great Gate', start: [4, 9],
          tiles: ['#########', '#.......#', '#.r...r.#', '#.......#', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [2, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f4', group: 'c7_g_knightshade', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c7_g_twins', scene: 'c7_twins', after: 'c7_gateopen' },
          chests: { c2: { at: [1, 6], items: ['c7_dancesilk'], gold: 0, secret: true } } },
        { name: 'The Servants\' Passage', start: [2, 6],
          tiles: ['##D##', '#...#', '#r..#', '##.##', '#...#', '#..r#', '#...#', '##D##'],
          doors: [{ at: [2, 0], to: 1, toAt: [4, 9] }, { at: [2, 7], to: 0, toAt: [4, 1] }],
          chests: { c5: { at: [3, 1], items: ['salve'], gold: 60 } } },
        { name: 'The Laundry', start: [5, 2],
          tiles: ['#######', '#b.b..#', '#.....D', '#~...r#', '#..c..#', '#######'],
          doors: [{ at: [6, 2], to: 0, toAt: [1, 4] }],
          chests: { c3: { at: [1, 4], items: ['tea'], gold: 120, flag: 'c7_lk_servkey' } } },
        { name: 'The Old Cellar', start: [1, 2],
          tiles: ['######', '#r.r.#', 'D....#', '#.r..#', '######'],
          doors: [{ at: [0, 2], to: 0, toAt: [7, 7] }],
          chests: { c4: { at: [4, 3], items: ['bigsalve', 'wakeup'], gold: 110, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
