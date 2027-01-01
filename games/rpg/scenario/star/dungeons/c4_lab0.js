// Pip Star Crew data: chapter 4's first dungeon, Lab 0 (the top floor of the Buried Lab). 6 rooms, no boss.
// Owner: dungeons job. Tiles: '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (opens with the room's switch),
// 'X' cracked wall (press A next to it), 'L' lock (opens from another room), 's' shelf, 'c' desk, 'r' crate, 'p' cable.
// look: tile colours (art/looks-dungeons.js tileSets.c4_lab0: dusty old offices); bg: fight stage.
// RPG-RULES 4: the way up to the Cold Store is locked (no power) until the lever in the Cable Closet (off Server Rows)
// is pulled. The Old Office is a side room off the Dusty Hall; a cracked panel in it hides the Dust Nook.
// The lock sits on the tile you land on when you come back down from the Cold Store, so an old save up there can
// always walk back out.
// Secrets: the cracked panel in Server Rows hides Joss's old goggle lens (Kip charm). The Sleepy Bot in the Cold
// Store hums a lullaby when Oda and Lumo talk to it: Nap Time goes in the Combo Book (npc `gives`, ENGINE NEEDS E10).
// After Lab 0 the party walks on to the Caretaker bay (a map scene: Rook-7 boots up).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c4_lab0.js',
    dungeons: {
      c4_lab0: { name: 'Lab 0', look: 'c4_lab0', bg: 'lab', rooms: [
        { name: 'Dusty Hall', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.ss.ss.#', '#.......#', 'D.......#', '#r.....r#', '#.......#', '#..c.c..#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 4], to: 4, toAt: [6, 3] }],
          npcs: { fay: { at: [6, 9], who: 'c4_fay', lines: ['I dig up here. Down there, old robots wake.', 'Lab machines hate Snap. Frost does very little.',
            'Lamp Bots flash and Daze. Keep a gel ready.', 'Past the pods, roots bang on the doors.', 'Hold the doors four rounds. You cannot lose there.',
            'Break a Root Tip and its Root Slam stops.'] } },
          foes: [{ id: 'z1', group: 'c4_g_l0a', route: row(6, 1, 7), sight: 1 },
            { id: 'z2', group: 'c4_g_l0b', route: row(3, 1, 7), sight: 1 },
            { id: 'z6', group: 'c4_g_l0c', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [7, 8], items: ['c4_labgel', 'c4_labgel'], gold: 90 } } },
        { name: 'Server Rows', start: [4, 9],
          tiles: ['####D####', '#s..L...#', '#.......#', '###GGG###', '#.......#', '#X#.....#', '#.#.....D', '###.s.s.#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [8, 6], to: 3, toAt: [1, 3] }],
          sw: { at: [7, 8], text: 'The servers blink. The gate hums open.' },
          locks: [{ at: [4, 1], flag: 'c4_lab0_power', hint: 'Locked. The door has no power. A lever in another room feeds it.' }],
          pad: [1, 9],
          foes: [{ id: 'z3', group: 'c4_g_l0c', route: row(5, 3, 7), sight: 1 },
            { id: 'z4', group: 'c4_g_l0d', route: row(2, 1, 7), sight: 1 }],
          chests: { c2: { at: [7, 1], items: ['c4_cell', 'c4_labgel'], gold: 0 },
            c3: { at: [1, 6], items: ['c4_dadlens'], gold: 0, secret: true } } },
        { name: 'Cold Store', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.rr.rr.#', '#.......#', '#s.....s#', '#.......#', '#.......#', '#.......#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'z5', group: 'c4_g_l0e', route: row(6, 3, 7), sight: 1 },
            { id: 'z7', group: 'c4_g_l0d', route: row(4, 1, 7), sight: 1 }],
          chests: { c4: { at: [7, 1], items: ['c4_labwrench'], gold: 0 }, c5: { at: [1, 1], items: ['c4_labgel'], gold: 160 } },
          npcs: { napbot: { at: [4, 1], who: 'c4_napbot', gives: { book: ['naptime'] },
            lines: ['Zzz... hum hum... zzz.', 'Oda pats it. Lumo hums along.', 'The bot hums a lullaby. Everyone yawns!'] } } },
        // ---- side rooms (RPG-RULES 4) ----
        { name: 'Cable Closet',
          tiles: ['#######', '#p.p.p#', '#.....#', 'D.....#', '#.r.r.#', '#.....#', '#######'],
          doors: [{ at: [0, 3], to: 1, toAt: [7, 6] }],
          levers: { power: { at: [3, 5], flag: 'c4_lab0_power', text: 'Clunk! Power hums up to the top rows. A lock clicks open.' } },
          chests: { c8: { at: [5, 5], items: ['c4_labgel', 'c4_rootbit'], gold: 60 } } },
        { name: 'Old Office',
          tiles: ['########', '#s.ss.s#', 'DX.....#', '#......D', '#.c..c.#', '#......#', '########'],
          doors: [{ at: [7, 3], to: 0, toAt: [1, 4] }, { at: [0, 2], to: 5, toAt: [4, 2] }],
          walls: [{ at: [1, 2], text: 'The old panel falls in. A dusty nook behind it!' }],
          chests: { c6: { at: [6, 5], items: ['c4_labgel', 'c4_cell'], gold: 70 } } },
        { name: 'Dust Nook',
          tiles: ['######', '#..r.#', '#....D', '#.r..#', '######'],
          doors: [{ at: [5, 2], to: 4, toAt: [2, 2] }],
          chests: { c7: { at: [1, 3], items: ['c4_cell', 'c4_rootbit'], gold: 90, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
