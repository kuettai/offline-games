// Pip Ember & Ribbon: Cinder Vale, the chapter 7 town, the old town under the keep (home). Three walkable rooms:
// the Market Square (way in and out), the Ember Inn (rest) and the Town Hall (old friends: Hask, Nana Pim, Old Hale).
// Tiles as SCENARIO-KIT 3. npcs: { at, who, lines (under 12 words a bubble), does, shop, job, moves } (CONTRACT.md 5).
// All four move owners are here; ranks 4-5 (Lv 20-25 gives rank 5). Teaching: the riddle answers (ch7/jobs.js).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/c7_cinder.js',
    towns: {
      c7_cinder: { name: 'Cinder Vale', look: 'cinderVale', rooms: [
        { name: 'Market Square', start: [5, 8], exit: [5, 9],
          // the old town under the keep: the keep wall closes the north-east corner, the Town Hall faces the keep road,
          // the Ember Inn on the west lane, the old lamp well, market carts and ember maples
          tiles: ['###########', '#t.HHH.####', '#..HDH..HH#', '#.......HH#', '#HH.w.....#', '#DH...rr..#', '#.........#', '#t.f...f.t#', '#tt......t#', '#####E#####'],
          doors: [{ at: [1, 5], to: 1, toAt: [4, 4] }, { at: [4, 2], to: 2, toAt: [4, 4] }],
          npcs: {
            board: { at: [2, 1], who: 'board', does: 'jobs', lines: ['Jobs from Cinder Vale folk. Talk to them to start.'] },
            rowan: { at: [8, 5], who: 'c7_rowan', does: 'shop', shop: 'c7_cinder',
              lines: ['Prince Soren! Sword and Drum crack a mirror. Old smith\'s rule.', 'The keep is full of husks now. Buy well.'],
              moves: { read: { rank: 5, text: 'He wears the old vault key on his belt.', gives: { shop: 'c7_vault', flags: ['c7_rowanread'] } } } },
            jory: { at: [6, 2], who: 'c7_jory', job: 'c7_lostbells', lines: ['I ring the bells. Well, I did. Before.'] },
            tilly: { at: [2, 7], who: 'c7_tilly', job: 'c7_oldbanner', lines: ['Flowers for the dancer? Every colour!'],
              moves: { charm: { rank: 4, text: 'Hettie giggles and hands Lila her whole basket.', gives: { items: ['bigsalve', 'tea', 'tea', 'wakeup'], flags: ['c7_tilly'] } } } },
            maud: { at: [6, 6], who: 'c7_maud', job: 'c7_riddle', lines: ['The Shade is an old guard spirit of your family.', 'Anger feeds it. Calm holds it.'],
              moves: { show: { rank: 4, text: 'Old Maud taps her stick in time and drops a coin purse.', gives: { gold: 2000 } } } },
            garrick: { at: [8, 8], who: 'c7_garrick', lines: ['Two knights guard the great gate, linked by one chain.', 'Prove you are the prince. Spar with old Garrick.'],
              moves: { challenge: { rank: 5, group: 'c7_g_duel', text: 'Garrick bows low. "Welcome home, my prince."', gives: { items: ['c7_gatecharm'], flags: ['c7_garrickwon'] } } } }
          } },
        { name: 'The Ember Inn', look: 'cinderValeIn',
          tiles: ['#########', '#bb...bb#', '#.......#', '#s.c.c.s#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [1, 6] }],
          npcs: {
            bettany: { at: [4, 1], who: 'c7_bettany', does: 'rest',
              lines: ['Home at last, prince. Your old room is ready.', 'Rest here for full HP and EN?'] }
          } },
        { name: 'The Town Hall', look: 'cinderValeIn',
          tiles: ['#########', '#s.sss.s#', '#.......#', '#...ccc.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [4, 3] }],
          npcs: {
            hask: { at: [2, 2], who: 'c6_hask', lines: ['My soldiers wait outside the walls. No spears.', 'Varek is not cruel, prince. He is afraid.'] },
            pim: { at: [6, 2], who: 'pim', lines: ['Lila! I came on the food ship. For the festival!', 'Dance for them, little one. Like at home.'] },
            hale: { at: [2, 4], who: 'hale', lines: ['The crown hall is at the very top.', 'Stay calm up there, Soren. Stay kind.'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
