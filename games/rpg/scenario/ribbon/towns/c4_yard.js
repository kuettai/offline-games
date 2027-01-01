// Pip Ember & Ribbon: the Shrine Yard, the small chapter 4 town at the Old Shrine's gate. One walkable room.
// Mira the shrine maid stands here with a locked move: Charm rank 2, Lila's (CONTRACT.md 5, frozen id c4_shrinemaid).
// In ch4 she shows the "Lila's move" badge; nothing on the main path or in a job needs her. The ch6-7 line puts her in
// the ch6 town (who: 'c4_shrinemaid', when: { flag: 'c5done' }) with this same move, open with all four heroes.
// Read rank 4 on the keeper: a reason to come back after a level or two (no story needs it).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c4_yard.js',
    towns: {
      c4_yard: { name: 'Shrine Yard', look: 'shrineYard', rooms: [
        { name: 'Shrine Yard', start: [5, 7], exit: [5, 9],
          // the shrine's red-roofed hall at the top, stone lanterns, two still ponds, a stone basin and blossom trees
          tiles: ['###########', '#t.HHHHH.t#', '#t.HHHHH.t#', '#...r.r...#', '#~~.....~~#', '#~~~.r.~~~#', '#tw.......#', '#..f...f..#', '#t.......t#', '#####E#####'],
          npcs: {
            keeper: { at: [2, 3], who: 'c4_keeper', does: 'rest',
              lines: ['The shrine wakes at night. Rest here first.', 'Sleep by the stone. Full HP and EN.'],
              moves: { read: { rank: 4, text: 'She knows you. She held you as a baby, here.', gives: { items: ['bigsalve', 'bigsalve'], gold: 500, flags: ['c4_keeperread'] } } } },
            tilly: { at: [8, 3], who: 'c4_tilly', does: 'shop', shop: 'c4_yard', lines: ['Bells and salves! Bells keep the gloom away.'] },
            mira: { at: [7, 6], who: 'c4_shrinemaid', lines: ['I only open the old garden for a dancer.', 'Bring someone who dances. Then I will follow.'],
              moves: { charm: { rank: 2, text: 'Mira smiles and opens the old garden gate.', gives: { flags: ['c4_maidcharmed'], items: ['c4_wispcharm', 'bigsalve'] } } } }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
