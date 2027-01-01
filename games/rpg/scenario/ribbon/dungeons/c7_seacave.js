// Pip Ember & Ribbon: optional dungeon, the Pell Sea Cave's deep pool (Grandmother Shoal, bosses/c7_shoal.js). Lila's
// food ship sails there from the Pass trader in chapter 7 ("after ch6", foes/foes.md). Rooms (index kept for old saves):
// 0 the Sea Steps, 1 the Deep Pool (Shoal's island, over a locked tide bridge), 2 the Tide Cave (the switch that raises
// the bridge), 3 the Shell Nook, 4 the Pearl Grotto (secret, behind the Tide Cave's cracked wall). '~' deep water,
// 'r' coral. Its own layout and coral-and-pearl look, not the chapter 2 cave's. The hint stands at the way in: Nana Pim, who knows every Pell story. Not needed for the story.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/c7_seacave.js',
    dungeons: {
      c7_seacave: { name: 'Pell Sea Cave', bg: 'seacave', look: 'c7_seacave', rooms: [
        { name: 'The Sea Steps', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.~~.~~.#', '#.......#', 'D.~...~.#', '#.......#', '#~.~.~.~#', '#.......D', '#.~...~.#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }, { at: [0, 3], to: 2, toAt: [5, 3] }, { at: [8, 6], to: 3, toAt: [1, 2] }],
          foes: [{ id: 'f1', group: 'c7_g_shade2', route: row(4, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 9], items: ['bigsalve', 'bigsalve'], gold: 800 } },
          npcs: { pim: { at: [6, 9], who: 'pim', lines: ['Grandmother Shoal sleeps in the deep pool.', 'She is older than Pell. Be polite!',
            'Ember and Drum cut her Knots. Ten of them!', 'Her Tide Shell ties three more. Keep going.', 'Her Old Song binds one of you.'] } } },
        { name: 'The Deep Pool', start: [4, 9],
          tiles: ['#########', '#~.....~#', '#~~...~~#', '#~~...~~#', '#~~~L~~~#', '#.......#', '#.~~.~~.#', '#.......#', '#.~...~.#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }],
          locks: [{ at: [4, 4], flag: 'c7_sc_tide', hint: 'The tide covers the bridge to the island. A tide wheel in the Tide Cave lowers the water.' }],
          camp: [6, 7],
          boss: { at: [4, 1], group: 'c7_g_shoal', scene: 'c7_shoal', after: 'c7_shoalwon' } },
        { name: 'The Tide Cave', start: [5, 3],
          tiles: ['#######', '#~~...#', '#.....#', '#.~...D', '#.~.r.#', '#X....#', '#D#####'],
          doors: [{ at: [6, 3], to: 0, toAt: [1, 3] }, { at: [1, 6], to: 4, toAt: [1, 1] }],
          sw: { at: [3, 1], flag: 'c7_sc_tide', text: 'You turn the old tide wheel. Far off, the water drains off the bridge.' },
          chests: { c3: { at: [5, 1], items: ['tea', 'salve'], gold: 110 } } },
        { name: 'The Shell Nook', start: [1, 2],
          tiles: ['######', '#r..~#', 'D....#', '#~.r.#', '######'],
          doors: [{ at: [0, 2], to: 0, toAt: [7, 6] }],
          chests: { c4: { at: [3, 1], items: ['salve', 'wakeup'], gold: 90 } } },
        { name: 'The Pearl Grotto', start: [1, 1],
          tiles: ['#D####', '#...~#', '#~...#', '#.r..#', '######'],
          doors: [{ at: [1, 0], to: 2, toAt: [1, 5] }],
          chests: { c5: { at: [4, 3], items: ['bigsalve'], gold: 120, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
