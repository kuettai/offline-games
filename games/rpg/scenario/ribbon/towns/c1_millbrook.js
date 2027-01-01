// Pip Ember & Ribbon: Millbrook, the chapter 1 town, a mill village in Ember Pass. Three walkable rooms.
// The Square (way in and out) has house doors to Old Hale's house and the Kettle Inn. Tiles as SCENARIO-KIT 3.
// npcs: { at, who, lines (under 12 words a bubble), does, shop, job, moves } (moves: CONTRACT.md 5, Soren's only here).
// Teaching: Hale (Knots, Steps, Surge), Marta (rest, Knots), Sella (gear, Steps), Brin (Challenge), Tobb + Wick (Read).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c1_millbrook.js',
    towns: {
      c1_millbrook: { name: 'Millbrook', look: 'millbrook', rooms: [
        { name: 'Millbrook Square', start: [5, 8], exit: [5, 9],
          // the mill stream runs down the square; the plank bridge (row 5) is the only way over to the Kettle Inn side
          tiles: ['###########', '#HHH.t~HHH#', '#HDH..~HDH#', '#.....~...#', '#.w...~..t#', '#.........#', '#t....~.ff#', '#t....~...#', '#f....~...#', '#####E~####'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [4, 4] }],
          npcs: {
            board: { at: [4, 1], who: 'board', does: 'jobs', lines: ['Jobs from Millbrook folk. Talk to them to start.'] },
            tobb: { at: [1, 4], who: 'c1_tobb', job: 'c1_lostpick', lines: ['Mind the Ember Bridge, lad. It hangs over the gorge.'],
              moves: { read: { rank: 1, text: 'His boots are black with coal dust. His den is close.', gives: { flags: ['c1_tobbread'], items: ['tea'] } } } },
            sella: { at: [8, 5], who: 'c1_sella', does: 'shop', shop: 'c1_millbrook',
              lines: ['Spend up to three Steps on one move, they say.', 'A good sword makes every Step count. Look here.'],
              moves: { read: { rank: 2, text: 'She keeps glancing at a back door.', gives: { shop: 'c1_backroom' } } } },
            wick: { at: [2, 6], who: 'c1_wick', job: 'c1_crowbell', lines: ['Hi! Are you a knight? You have a sword!'],
              moves: { read: { rank: 1, text: 'He keeps looking up at the ridge. Crows?', gives: { flags: ['c1_wickread'] } } } },
            brin: { at: [8, 8], who: 'c1_brin', lines: ['Nobody passes my spear without a fair fight.', 'Challenge me, stranger, if you dare.'],
              moves: { challenge: { rank: 1, group: 'c1_g_duel', text: 'Brin lowers his spear and bows.', gives: { items: ['c1_guardcharm'], flags: ['c1_brinwon'] } } } }
          } },
        { name: "Old Hale's House", look: 'millbrookIn',
          tiles: ['#########', '#ss.s.ss#', '#.......#', '#.c..r..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: {
            hale: { at: [4, 2], who: 'hale', job: 'c1_riddle',
              lines: ['Soren? My prince! Come in, quick.', 'Foes tie Knots. See the rope pips?', 'Hit what they are weak to. Each hit cuts one.',
                'No Knots left: Undone. They lose a move and take double.', 'You gain a Step each round. Save them, then spend.',
                'That ember in your hand... Use it, but stay calm.'] }
          } },
        { name: 'The Kettle Inn', look: 'millbrookIn',
          tiles: ['#########', '#b.b.b.b#', '#.......#', '#.c...c.#', '#r.....r#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [8, 3] }],
          npcs: {
            marta: { at: [4, 1], who: 'c1_marta', does: 'rest',
              lines: ['You look cold, dear. Sit by the fire.', 'Old Hale says only a weak hit cuts a Knot.', 'Rest here for full HP and EN. Stay the night?'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
