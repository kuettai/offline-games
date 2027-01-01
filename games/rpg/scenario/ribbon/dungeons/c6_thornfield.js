// Pip Ember & Ribbon: the chapter 6 mid dungeon, Thornfield (a trampled wheat field with siege lines). Rooms (index
// kept for old saves): 0 the Wheat Maze, 1 the Siege Lines (the War Tortoise, the mid boss, behind the siege gate
// lock), 2 the Scarecrow Hut (the gate bolt lever), 3 the Haystack Store, 4 the Dry Ditch (secret, behind the
// Haystack Store's cracked wall). 't' thorn bushes, 'r' hay bales, '~' ditch water. Beating it does not end the chapter: only the
// boss place's dungeon does (engine/party.js chapterDone). Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it).
// The boss hint stands at the way in (Kit the scout), on a floor tile next to the start.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c6_thornfield.js',
    dungeons: {
      c6_thornfield: { name: 'Thornfield', bg: 'field', look: 'c6_thornfield', rooms: [
        { name: 'Wheat Maze', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.tt.tt.#', '#.......#', 'D.......#', 'tt.t.t.tt', '#.......#', '#.......D', '#.tt.tt.#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 4], to: 2, toAt: [4, 2] }, { at: [8, 7], to: 3, toAt: [1, 3] }],
          foes: [{ id: 'f1', group: 'c6_g_waspmole', route: row(3, 1, 7), sight: 1 },
            { id: 'f2', group: 'c6_g_maw2', route: row(6, 1, 7), sight: 1 },
            { id: 'f3', group: 'c6_g_wasp3', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'tea'], gold: 300 } },
          npcs: { ivy: { at: [6, 9], who: 'c6_ivy', lines: ['The War Tortoise is up ahead. Huge!', 'Its Catapult throws stones at your back row.',
            'Break the Catapult, and the stones stop.', 'Drum and Frost cut the Shell\'s Knots.', 'Half hurt, it hides its head: four more Knots.'] } } },
        { name: 'The Siege Lines', start: [4, 9],
          tiles: ['#########', '#.......#', '#r.....r#', '#.......#', '####L####', '#.X.....#', '#.#.....#', '###.....#', '#r......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 4], flag: 'c6_tf_bolt', hint: 'The siege gate is bolted from the far side. A rope to the bolt runs back to the Scarecrow Hut.' }],
          camp: [6, 7],
          foes: [{ id: 'f4', group: 'c6_g_pike3', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c6_g_tortoise', scene: 'c6_tortoise', after: 'c6_shellbroke' },
          chests: { c2: { at: [1, 6], items: ['c6_stormdrum'], gold: 0, secret: true } } },
        { name: 'The Scarecrow Hut', start: [4, 2],
          tiles: ['######', '#r..r#', '#....D', '#.r..#', '#....#', '######'],
          doors: [{ at: [5, 2], to: 0, toAt: [1, 4] }],
          levers: { bolt: { at: [1, 4], flag: 'c6_tf_bolt', text: 'You pull the old rope. Thunk! Far off, the siege gate bolt slides back.' } },
          chests: { c3: { at: [3, 1], items: ['tea', 'salve'], gold: 90 } } },
        { name: 'The Haystack Store', start: [1, 3],
          tiles: ['#######', '#rr..r#', '#.....#', 'D..r..#', '#.....#', '#r...XD', '#######'],
          doors: [{ at: [0, 3], to: 0, toAt: [7, 7] }, { at: [6, 5], to: 4, toAt: [1, 2] }],
          chests: { c4: { at: [1, 2], items: ['salve', 'wakeup'], gold: 70 } } },
        { name: 'The Dry Ditch', start: [1, 2],
          tiles: ['######', '#~~~.#', 'D....#', '#.~~.#', '######'],
          doors: [{ at: [0, 2], to: 3, toAt: [5, 5] }],
          chests: { c5: { at: [4, 1], items: ['bigsalve'], gold: 100, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
