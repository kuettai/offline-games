// Pip Ember & Ribbon: the chapter 3 dungeon, Stage Alley on audition night. 2 rooms: the Alley and the Rooftop (the boss).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it). foes: a fixed route, one step per party step.
// The boss hint stands at the way in (Lark the stagehand), on a floor tile next to the start.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c3_alley.js',
    dungeons: {
      c3_alley: { name: 'Stage Alley', bg: 'c3alley', rooms: [
        { name: 'The Alley', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#..#.#..#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c3_g_bandit3', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c3_g_wickconf', route: row(1, 1, 7), sight: 1 },
            { id: 'f4', group: 'c3_g_brutesnatch', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['bigsalve', 'tea'], gold: 60 } },
          npcs: { lark: { at: [6, 9], who: 'c3_lark', lines: ['Psst! A hunter is on the roof. Two hounds too.', 'His Pack Hunt needs the hounds. Break one first.',
            'Or cut all six of his Knots before it.', 'Fans and frost cut his Knots. Swords and fire cut the hounds.', 'Flurry plus three Steps is six cuts!',
            'At half HP he reloads and ties two more.'] } } },
        { name: 'The Rooftop', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c3_g_snatchconf', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c3_g_grell', scene: 'c3_grell', after: 'c3_split' },
          chests: { c2: { at: [1, 6], items: ['c3_tidesword'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
