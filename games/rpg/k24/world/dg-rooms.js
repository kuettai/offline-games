// Pip Knights24 dungeon room shapes (K4): tile grids shared by the dungeon files (engine/dungeon.js tiles, read-only).
// '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (opens with the room's switch), 'X' cracked wall (press A by it).
// Every room is 9 wide and 11 tall: enter at the bottom door (4, 10), leave by the top door (4, 0).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;
  RPG.k24Rooms = {
    // first room of a floor: the way out (E) at the bottom
    mouth: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#...#...#', '##.....##', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####E####'],
    // a gate across row 3 (switch in the room) and a cracked wall at (1, 5) with a pocket at (1, 6)
    gate: ['####D####', '#.......#', '#.......#', '###GGG###', '#.......#', '#X#.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
    // pillars, two lanes
    hall: ['####D####', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#..#.#..#', '#.......#', '####D####'],
    // a narrow stair; a cracked wall at (6, 4) hides a one-tile pocket at (7, 4)
    stair: ['####D####', '#.......#', '#.##.##.#', '#......##', '#.....X.#', '#.....###', '###.#####', '#.......#', '#.#.#.#.#', '#.......#', '####D####'],
    // boss room: no top door; the boss stands at (4, 1)
    boss: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
    // the first room AND the boss room of a short dungeon: exit at the bottom, a door up to the boss room
    short: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '##.#.#.##', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####E####']
  };
  // Door helpers: the bottom door of room n leads down to room n-1's top; the top door of room n to room n+1's bottom.
  RPG.k24Doors = function (n, last) {
    var d = [];
    if (n > 0) d.push({ at: [4, 10], to: n - 1, toAt: [4, 1] });
    if (!last) d.push({ at: [4, 0], to: n + 1, toAt: [4, 9] });
    return d;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
