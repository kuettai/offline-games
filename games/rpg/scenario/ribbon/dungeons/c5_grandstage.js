// Pip Ember & Ribbon: the chapter 5 end dungeon, the Grand Stage. Rooms (index kept for old saves): 0 the Wings,
// 1 the Grand Stage (the Gilded Puppet), 2 the Prop Loft (the curtain winch), 3 the Dressing Room, 4 the Trap Cellar
// (secret, behind the Dressing Room's cracked wall). The Wings' curtain lock opens from the Prop Loft's winch.
// Tiles as SCENARIO-KIT 3 ('X' cracked wall, 'L' lock, 'r' prop crates). The boss hint stands at the way in (Fenn).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c5_grandstage.js',
    dungeons: {
      c5_grandstage: { name: 'The Grand Stage', bg: 'c5stage', look: 'c5_grandstage', rooms: [
        { name: 'The Wings', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.....r.#', '####L####', '#.......#', '#.......D', '##r...r##', '#.......#', 'D.......#', '#.r...r.#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [8, 4], to: 2, toAt: [1, 2] }, { at: [0, 7], to: 3, toAt: [4, 3] }],
          locks: [{ at: [4, 2], flag: 'c5_gs_winch', hint: 'The stage curtain is down and pinned. A winch up in the Prop Loft lifts it.' }],
          foes: [{ id: 'f1', group: 'c5_g_guard2', route: row(3, 1, 7), sight: 1 },
            { id: 'f2', group: 'c5_g_bongleimp', route: row(6, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 1], items: ['bigsalve', 'wakeup'], gold: 400 } },
          npcs: { fenn: { at: [6, 9], who: 'fenn', lines: ['Ostra climbed into her giant Gilded Puppet!', "She works it from a box on its back. Ostra's Box.",
            'When she cues, the Puppet hits very hard.', 'Break the Box, and there is no cue.', 'Or cut its six Knots first. Gale and Frost cut it.',
            'Fans and Drums cut its Hand. Go, my star!'] } } },
        { name: 'Grand Stage', start: [4, 9],
          tiles: ['#########', '#.......#', '#.r...r.#', '#.......#', '##.....##', '#.....X.#', '#.....#.#', '#.....###', '#.......#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'f3', group: 'c5_g_propimp', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c5_g_puppet', scene: 'c5_puppet', after: 'c5_free' },
          chests: { c2: { at: [7, 6], items: ['c5_bandcoat'], gold: 0, secret: true } } },
        { name: 'The Prop Loft', start: [1, 2],
          tiles: ['#######', '#r.r..#', 'D.....#', '#..r..#', '#r...r#', '#######'],
          doors: [{ at: [0, 2], to: 0, toAt: [7, 4] }],
          levers: { winch: { at: [5, 1], flag: 'c5_gs_winch', text: 'Clank, clank! Far off, the stage curtain rolls up.' } },
          chests: { c3: { at: [2, 4], items: ['tea', 'salve'], gold: 80 } } },
        { name: 'The Dressing Room', start: [4, 3],
          tiles: ['######', '#b.s.#', '#....#', '#....D', '#.c..#', '#X...#', '#D####'],
          doors: [{ at: [5, 3], to: 0, toAt: [1, 7] }, { at: [1, 6], to: 4, toAt: [2, 1] }],
          chests: { c4: { at: [4, 1], items: ['salve', 'wakeup'], gold: 60 } } },
        { name: 'The Trap Cellar', start: [2, 1],
          tiles: ['##D##', '#...#', '#.r.#', '#...#', '#####'],
          doors: [{ at: [2, 0], to: 3, toAt: [1, 5] }],
          chests: { c5: { at: [2, 3], items: ['bigsalve'], gold: 100, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
