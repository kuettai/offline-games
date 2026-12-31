// Pip Ember & Ribbon: the chapter 5 end dungeon, the Grand Stage. 2 rooms: the Wings and the Grand Stage (the Gilded
// Puppet). Tiles as SCENARIO-KIT 3 ('X' cracked wall). The boss hint stands at the way in (Fenn, next to the start).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c5_grandstage.js',
    dungeons: {
      c5_grandstage: { name: 'The Grand Stage', bg: 'c5stage', rooms: [
        { name: 'The Wings', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.#...#.#', '#.......#', '#.......#', '##.....##', '#.......#', '#.#...#.#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c5_g_guard2', route: row(3, 1, 7), sight: 1 },
            { id: 'f2', group: 'c5_g_bongleimp', route: row(6, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 1], items: ['bigsalve', 'wakeup'], gold: 400 } },
          npcs: { fenn: { at: [6, 9], who: 'fenn', lines: ['Ostra climbed into her giant Gilded Puppet!', "She works it from a box on its back. Ostra's Box.",
            'When she cues, the Puppet hits very hard.', 'Break the Box, and there is no cue.', 'Or cut its six Knots first. Gale and Frost cut it.',
            'Fans and Drums cut its Hand. Go, my star!'] } } },
        { name: 'Grand Stage', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.....X.#', '#.....#.#', '#.....###', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'f3', group: 'c5_g_propimp', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c5_g_puppet', scene: 'c5_puppet', after: 'c5_free' },
          chests: { c2: { at: [7, 6], items: ['c5_bandcoat'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
