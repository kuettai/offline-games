// Pip Star Crew data: the chapter 1 dungeon, the Old Pump Works. 1 floor, 7 rooms. Owner: dungeons job.
// Tiles: '#' wall, '.' floor, 'D' door, 'E' exit to the route map, 'G' gate (opens with the room's switch),
// 'X' cracked wall (press A next to it), 'L' lock (opens from another room), 'p' pipe, '~' water, 'r' crate.
// Things (solid): chests, sw (switch), levers, camp, pad (heals once, then recharges), boss.
// foes: a fixed route, one step per party step; sight = how near (in tiles, any way) they see you.
// Way (RPG-RULES 4): Intake Hall -> Valve Room (switch gate) -> Boss Hall, whose valve lock opens with the lever in
// the Pipe Gallery (a side room east of the Valve Room). Side rooms: Bilge Nook (west of the Intake Hall, holds the
// loft key), Gauge Loft (locked, north of the Pipe Gallery), Sump Pit (secret, behind the Pipe Gallery's crack).
// Rooms 0-2 keep their index and things (old saves); new rooms are appended. look: art/looks-dungeons.js.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/pumpworks.js',
    dungeons: {
      pumpworks: { name: 'Old Pump Works', bg: 'pumps', look: 'pumpworks', rooms: [
        { name: 'Intake Hall', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.p...p.#', '#..#.#..#', '#.......#', '#~~...~~#', 'D.##.##.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 6], to: 3, toAt: [4, 3] }],
          foes: [{ id: 'f1', group: 'g_mothnib', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'g_crab2', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['mendgel', 'mendgel'], gold: 30 } },
          // a boss hint at the way in
          npcs: { gus: { at: [6, 9], who: 'gus', lines: ['I ran these pumps for years. Listen up!', 'The Golem\'s Steam Burst? Break its Valve Arm first.', 'Frost slows it. Freeze Lock stops it cold.', 'Steam Puffs fall fast, but they come back.', 'They puff out while the Body is under half.'] } } },
        { name: 'Valve Room', start: [4, 9],
          tiles: ['####D####', '#.......#', '###GGG###', '#.p...p.#', '#.......#', '#.#...#.#', '#.......#', '#.......D', '#.r...r.#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }, { at: [8, 7], to: 4, toAt: [1, 4] }],
          sw: { at: [7, 9], text: 'The gate grinds open.' },
          pad: [1, 9],
          foes: [{ id: 'f3', group: 'g_beetmoth', route: row(4, 1, 7), sight: 1 },
            { id: 'f4', group: 'g_crab2nib', route: [[3, 7], [4, 7], [5, 7], [5, 6], [4, 6], [3, 6]], sight: 1 }],
          chests: { c2: { at: [1, 1], items: ['coil'], gold: 0 } } },
        { name: 'Boss Hall', start: [4, 9],
          tiles: ['#########', '#.......#', '#.p...p.#', '####L####', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          locks: [{ at: [4, 3], flag: 'c1_pump_valve', hint: 'A valve door, shut tight. A lever somewhere in the Works opens it.' }],
          camp: [3, 5],
          boss: { at: [4, 1], group: 'g_golem', scene: 'roots', after: 'hush' },
          chests: { c3: { at: [1, 6], items: ['frostlens'], gold: 0, secret: true } } },
        // 3: a dead end west of the Intake Hall: wet floor, a crate, the loft key
        { name: 'Bilge Nook',
          tiles: ['######', '#~~..#', '#r...#', '#....D', '#.~..#', '######'],
          doors: [{ at: [5, 3], to: 0, toAt: [1, 6] }],
          chests: { p1: { at: [1, 3], items: ['mendgel', 'grit'], gold: 30, flag: 'c1_pump_loft' } } },
        // 4: a side room east of the Valve Room: the valve lever for the Boss Hall, a locked loft, a cracked wall
        { name: 'Pipe Gallery',
          tiles: ['####D###', '#...L..#', '#.p..p.#', '#......#', 'D......#', '#.pp...#', '#.....XD', '########'],
          doors: [{ at: [0, 4], to: 1, toAt: [7, 7] }, { at: [4, 0], to: 5, toAt: [3, 4] }, { at: [7, 6], to: 6, toAt: [1, 2] }],
          locks: [{ at: [4, 1], flag: 'c1_pump_loft', hint: 'Locked. The key is somewhere wet and low.' }],
          levers: { valve: { at: [1, 6], flag: 'c1_pump_valve', text: 'Clank! Far off, a big valve door swings open.' } },
          foes: [{ id: 'f5', group: 'g_mothnib', route: row(3, 1, 6), sight: 1 }] },
        // 5: behind the Pipe Gallery's lock: an old gauge loft, a dead end with loot
        { name: 'Gauge Loft',
          tiles: ['######', '#r..r#', '#....#', '#.p..#', '#....#', '###D##'],
          doors: [{ at: [3, 5], to: 4, toAt: [4, 1] }],
          chests: { p2: { at: [2, 2], items: ['grease', 'scrap'], gold: 40 } } },
        // 6: secret, behind the Pipe Gallery's cracked wall
        { name: 'Sump Pit',
          tiles: ['#####', '#~~.#', 'D...#', '#.~.#', '#####'],
          doors: [{ at: [0, 2], to: 4, toAt: [6, 6] }],
          chests: { p3: { at: [3, 1], items: ['mendgel', 'mendgel', 'shard'], gold: 50, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
