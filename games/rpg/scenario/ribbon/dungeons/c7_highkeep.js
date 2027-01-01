// Pip Ember & Ribbon: the chapter 7 boss dungeon, Cinder Keep's high floors. Rooms (index kept for old saves): 0 the High
// Halls (the mirror lock up the stair), 1 the Mirror Stair, 2 the Crown Hall (Varek, then the Shade Storm on the roof:
// bosses/c7_varek.js forms), 3 the Mirror Gallery (the lever that opens the lock), 4 the Old Armory, 5 the Hidden
// Chapel (secret, behind the Mirror Stair's second cracked wall). Tiles as SCENARIO-KIT 3; '~' mirror pools, 't' palms.
// The boss hint stands at the way in: General Hask, who knows Varek's sword. Beating the Storm ends the game:
// boss.after is c7_quiet, the first of maps.ch7.ending (it sets c7done), then the ending scenes and the credits.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_highkeep.js',
    dungeons: {
      c7_highkeep: { name: 'Cinder Keep, high floors', bg: 'keeptop', look: 'c7_highkeep', rooms: [
        { name: 'The High Halls', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '###L#####', '#.......#', '#.......#', '#.~...~.D', '#.##.##.#', '#.......#', 'D.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 5], to: 3, toAt: [1, 3] }, { at: [0, 8], to: 4, toAt: [4, 3] }],
          locks: [{ at: [3, 2], flag: 'c7_hk_mirror', hint: 'A mirror door. It shows only you. A lever in the Mirror Gallery turns it.' }],
          foes: [{ id: 'f1', group: 'c7_g_lanternshade', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c7_g_mirrorknight', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [7, 1], items: ['bigsalve', 'wakeup'], gold: 600 } },
          npcs: { hask: { at: [6, 9], who: 'c6_hask', lines: ['I trained Varek too. His Ash Greatsword hits everyone.', 'Undo him before it falls, or raise a Wall.',
            'Sword and Gale cut his Knots.', 'His Black Ember feeds your Shade, prince. Surge less.', 'Hurt him, and he calls his captains.',
            'And then... I do not know. Something old wakes.'] } } },
        { name: 'The Mirror Stair', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.~#.#~.#', '#.......#', '#......XD', '##.....##', '##......#', '#.X.....#', '#.#.....#', '###.....#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [8, 4], to: 5, toAt: [1, 2] }],
          foes: [{ id: 'f3', group: 'c7_g_knightshade', route: row(3, 1, 7), sight: 1 },
            { id: 'f4', group: 'c7_g_lanternknight', route: row(6, 2, 7), sight: 1 }],
          chests: { c2: { at: [1, 8], items: ['c7_kingsword'], gold: 0, secret: true }, c3: { at: [7, 9], items: ['bigsalve', 'tea'], gold: 700 } } },
        { name: 'The Crown Hall', start: [4, 9],
          tiles: ['#########', '#.......#', '#.t...t.#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#t.....t#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f5', group: 'c7_g_captain', route: [[2, 5], [3, 5], [4, 5], [5, 5], [6, 5], [5, 5], [4, 5], [3, 5]], sight: 1 }],
          boss: { at: [4, 1], group: 'c7_g_varek', scene: 'c7_varek', after: 'c7_quiet' } },
        { name: 'The Mirror Gallery', start: [1, 3],
          tiles: ['########', '#~.~.~.#', '#......#', 'D......#', '#.r..r.#', '########'],
          doors: [{ at: [0, 3], to: 0, toAt: [7, 5] }],
          levers: { mirror: { at: [6, 1], flag: 'c7_hk_mirror', text: 'The mirrors all turn with a soft chime. Far off, a mirror door swings open.' } },
          chests: { c4: { at: [2, 1], items: ['tea', 'salve'], gold: 110 } } },
        { name: 'The Old Armory', start: [4, 3],
          tiles: ['######', '#rsr.#', '#....#', '#....D', '#r...#', '######'],
          doors: [{ at: [5, 3], to: 0, toAt: [1, 8] }],
          chests: { c5: { at: [4, 1], items: ['salve', 'wakeup'], gold: 100 } } },
        { name: 'The Hidden Chapel', start: [1, 2],
          tiles: ['#####', '#.t.#', 'D...#', '#.r.#', '#####'],
          doors: [{ at: [0, 2], to: 1, toAt: [7, 4] }],
          chests: { c6: { at: [3, 1], items: ['bigsalve', 'wakeup'], gold: 120, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
