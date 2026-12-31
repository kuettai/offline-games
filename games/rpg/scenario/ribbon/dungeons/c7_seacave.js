// Pip Ember & Ribbon: optional dungeon, the Pell Sea Cave's deep pool (Grandmother Shoal, bosses/c7_shoal.js). Lila's
// food ship sails there from the Pass trader in chapter 7 ("after ch6", foes/foes.md). 2 rooms: the Sea Steps and the
// Deep Pool. The hint stands at the way in: Nana Pim, who knows every Pell story. Not needed for the story.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_seacave.js',
    dungeons: {
      c7_seacave: { name: 'Pell Sea Cave', bg: 'seacave', rooms: [
        { name: 'The Sea Steps', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'c7_g_shade2', route: row(4, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'bigsalve'], gold: 800 } },
          npcs: { pim: { at: [6, 9], who: 'pim', lines: ['Grandmother Shoal sleeps in the deep pool.', 'She is older than Pell. Be polite!',
            'Ember and Drum cut her Knots. Ten of them!', 'Her Tide Shell ties three more. Keep going.', 'Her Old Song binds one of you.'] } } },
        { name: 'The Deep Pool', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          camp: [6, 7],
          boss: { at: [4, 1], group: 'c7_g_shoal', scene: 'c7_shoal', after: 'c7_shoalwon' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
