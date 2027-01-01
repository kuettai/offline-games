// Pip Ember & Ribbon: the chapter 2 dungeon, the Sea Cave. Rooms 0 Wet Tunnel (way in), 1 the Pool (the boss, behind a
// shell lock), 2 Tide Pool (east: the shell key chest), 3 Crab Nook (west, loot, a cracked wall), 4 Pearl Grotto (secret).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it). foes: a fixed route, one step per party step.
// The boss hint stands at the way in (Old Sal, a retired diver), on a floor tile next to the start.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c2_seacave.js',
    dungeons: {
      c2_seacave: { name: 'The Sea Cave', bg: 'c2cave', look: 'c2_seacave', rooms: [
        { name: 'Wet Tunnel', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#.~...~.#', '#.......#', '#.......D', '#..~.~..#', '#.......#', 'D.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 5], to: 2, toAt: [1, 3] }, { at: [0, 8], to: 3, toAt: [4, 2] }],
          foes: [{ id: 'f1', group: 'c2_g_kelpeel', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c2_g_eelgull', route: row(1, 1, 7), sight: 1 },
            { id: 'f4', group: 'c2_g_kelp2', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [7, 8], items: ['salve', 'c2_biscuit'], gold: 30 } },
          npcs: { sal: { at: [2, 9], who: 'c2_sal', lines: ['Lila? The Lantern Eel lives in the pool ahead.', 'Its Lure Light binds you. Break the Lure first.',
            'Or cut all five Knots before it shines.', 'Fan Flurry hits three times. Steps add more.', 'Save two Steps for Flurry. Five cuts!',
            'Gust is wind. Wind cuts the Lure.', 'At half HP it dives, then ties two more.'] } } },
        { name: 'The Pool', start: [4, 9],
          tiles: ['#########', '#.......#', '#.~...~.#', '###~L~###', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 3], flag: 'c2_cave_shell', hint: 'Locked. A shell-shaped keyhole. The key is in a tide pool room.' }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c2_g_kelpeel', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c2_g_lantern', scene: 'c2_eel', after: 'c2_found' },
          chests: { c2: { at: [1, 6], items: ['c2_gullfan'], gold: 0, secret: true } } },
        { name: 'Tide Pool',
          tiles: ['########', '#..~~..#', '#.~~~~.#', 'D......#', '#.~~~~.#', '#......#', '########'],
          doors: [{ at: [0, 3], to: 0, toAt: [7, 5] }],
          chests: { c3: { at: [6, 1], items: ['c2_biscuit'], gold: 45, flag: 'c2_cave_shell' } } },
        { name: 'Crab Nook',
          tiles: ['##D###', '##X..#', '#r...D', '#..r.#', '#....#', '######'],
          doors: [{ at: [5, 2], to: 0, toAt: [1, 8] }, { at: [2, 0], to: 4, toAt: [2, 3] }],
          chests: { c5: { at: [1, 4], items: ['salve'], gold: 40 } } },
        { name: 'Pearl Grotto',
          tiles: ['#####', '#~.~#', '#...#', '#...#', '##D##'],
          doors: [{ at: [2, 4], to: 3, toAt: [2, 1] }],
          chests: { c4: { at: [2, 1], items: ['salve', 'c2_biscuit'], gold: 50, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
