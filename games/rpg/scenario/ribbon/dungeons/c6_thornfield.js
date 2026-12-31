// Pip Ember & Ribbon: the chapter 6 mid dungeon, Thornfield (a trampled wheat field with siege lines). 2 rooms:
// the Wheat Maze and the Siege Lines (the Siege Tortoise, the mid boss). Beating it does not end the chapter: only the
// boss place's dungeon does (engine/party.js chapterDone). Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it).
// The boss hint stands at the way in (Ivy the scout), on a floor tile next to the start.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c6_thornfield.js',
    dungeons: {
      c6_thornfield: { name: 'Thornfield', bg: 'field', rooms: [
        { name: 'Wheat Maze', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '##.#.#.##', '#.......#', '#.......#', '#.##.##.#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c6_g_waspmole', route: row(3, 1, 7), sight: 1 },
            { id: 'f2', group: 'c6_g_maw2', route: row(6, 1, 7), sight: 1 },
            { id: 'f3', group: 'c6_g_wasp2', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'tea'], gold: 300 } },
          npcs: { ivy: { at: [6, 9], who: 'c6_ivy', lines: ['The Siege Tortoise is up ahead. Huge!', 'Its Catapult throws stones at your back row.',
            'Break the Catapult, and the stones stop.', 'Drum and Frost cut the Shell\'s Knots.', 'Half hurt, it hides its head: four more Knots.'] } } },
        { name: 'The Siege Lines', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f4', group: 'c6_g_pike2', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c6_g_tortoise', scene: 'c6_tortoise', after: 'c6_shellbroke' },
          chests: { c2: { at: [1, 6], items: ['c6_stormdrum'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
