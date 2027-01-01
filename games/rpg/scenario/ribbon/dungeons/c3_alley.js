// Pip Ember & Ribbon: the chapter 3 dungeon, Stage Alley on audition night. Rooms 0 the Alley (way in), 1 the Rooftop
// (the boss, behind a hatch lock), 2 Costume Shed (west, loot, a cracked wall), 3 Back Stairs (east: the hatch switch),
// 4 Prop Attic (above the stairs, loot), 5 Hidden Dressing Room (secret, behind the shed's cracked wall).
// Tiles as SCENARIO-KIT 3 ('X' cracked wall: press A next to it). foes: a fixed route, one step per party step.
// The boss hint stands at the way in (Lark the stagehand), on a floor tile next to the start.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c3_alley.js',
    dungeons: {
      c3_alley: { name: 'Stage Alley', bg: 'c3alley', look: 'c3_alley', rooms: [
        { name: 'The Alley', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', 'D.......#', '#..r.r..#', '#.......#', '#.......#', '#.pp.pp.#', '#.......#', '#.......D', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 2], to: 2, toAt: [5, 2] }, { at: [8, 8], to: 3, toAt: [1, 5] }],
          foes: [{ id: 'f1', group: 'c3_g_bandit3', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'c3_g_wickconf', route: row(1, 1, 7), sight: 1 },
            { id: 'f4', group: 'c3_g_brutesnatch', route: row(7, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['bigsalve', 'tea'], gold: 60 } },
          npcs: { lark: { at: [6, 9], who: 'c3_lark', lines: ['Psst! A hunter is on the roof. Two hounds too.', 'His Pack Hunt needs the hounds. Break one first.',
            'Or cut all six of his Knots before it.', 'Fans and frost cut his Knots. Swords and fire cut the hounds.', 'Flurry plus three Steps is six cuts!',
            'At half HP he reloads and ties two more.'] } } },
        { name: 'The Rooftop', start: [4, 9],
          tiles: ['#########', '#.......#', '#.r...r.#', '#.......#', '##.....##', '#.X.....#', '#.##L####', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 6], flag: 'c3_alley_hatch', hint: 'Locked. The roof hatch is bolted. A switch on the back stairs works it.' }],
          camp: [6, 7],
          foes: [{ id: 'f3', group: 'c3_g_snatchconf', route: [[3, 8], [4, 8], [5, 8], [6, 8], [5, 8], [4, 8]], sight: 1 }],
          boss: { at: [4, 1], group: 'c3_g_grell', scene: 'c3_grell', after: 'c3_split' },
          chests: { c2: { at: [1, 6], items: ['c3_tidesword'], gold: 0, secret: true } } },
        { name: 'Costume Shed',
          tiles: ['#######', '#s...s#', '#.....D', '#.c.c.#', 'DX....#', '#######'],
          doors: [{ at: [6, 2], to: 0, toAt: [1, 2] }, { at: [0, 4], to: 5, toAt: [3, 2] }],
          chests: { c3: { at: [3, 1], items: ['tea'], gold: 60 } } },
        { name: 'Back Stairs',
          tiles: ['###D##', '#....#', '#.pp.#', '#....#', '#.r..#', 'D....#', '#..r.#', '######'],
          doors: [{ at: [0, 5], to: 0, toAt: [7, 8] }, { at: [3, 0], to: 4, toAt: [3, 3] }],
          sw: { at: [4, 6], flag: 'c3_alley_hatch', text: 'Click. Up on the roof, the hatch bolt slides back.' } },
        { name: 'Prop Attic',
          tiles: ['#######', '#r.r.r#', '#.....#', '#r...r#', '###D###'],
          doors: [{ at: [3, 4], to: 3, toAt: [3, 1] }],
          chests: { c5: { at: [2, 1], items: ['bigsalve', 'tea'], gold: 60 } } },
        { name: 'Hidden Dressing Room',
          tiles: ['#####', '#b..#', '#...D', '#..c#', '#####'],
          doors: [{ at: [4, 2], to: 2, toAt: [1, 4] }],
          chests: { c4: { at: [1, 3], items: ['bigsalve'], gold: 70, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
