// Pip Ember & Ribbon data: the four heroes (stat curve, techs by level, starting gear, town-move ranks, Soren's Surge)
// and the new-game start. Owner: the skeleton. Stats at level L = base + grow * (L - 1), rounded down.
// Field names beyond SCENARIO-KIT 3 are frozen in build-plan/CONTRACT.md: `moves` (rank by level for each town
// move the hero owns), `surge` (Shade Surge), `join` (level a hero joins at). A later chapter adds techs with learnAdd.
(function (root) {
  'use strict';
  var RANKS = [[1, 1], [5, 2], [10, 3], [15, 4], [20, 5]];   // CONTRACT 5: rank 1 at Lv 1, +1 every 5 levels
  var T = {
    file: 'heroes.js',
    heroes: {
      soren: { name: 'Soren', role: 'Prince', color: '#ff7a3c',
        base: { hp: 44, atk: 10, def: 4, aim: 12, dodge: 8, will: 2, en: 9 },
        grow: { hp: 6.5, atk: 2.2, def: 1.2, aim: 1, dodge: 0.8, will: 0.4, en: 1.2 },
        learn: [[1, 'embercut'], [1, 'emberedge'], [2, 'breath'], [8, 'cleave'], [12, 'emberarc'], [18, 'cinderfall']],
        gear: { weapon: 'oldsword', armor: 'princecoat' },
        moves: { read: RANKS, challenge: RANKS },
        surge: { hpPct: 10, bar: 5, rounds: 2, mult: 1.5, cut: 2 } },
      lila: { name: 'Lila', role: 'Dancer', color: '#ff5fa8', join: 1,
        base: { hp: 34, atk: 8, def: 3, aim: 13, dodge: 12, will: 3, en: 11 },
        grow: { hp: 5, atk: 1.8, def: 0.9, aim: 1.1, dodge: 1.1, will: 0.5, en: 1.5 },
        learn: [[1, 'gust'], [1, 'flurry'], [2, 'mendstep'], [6, 'passbeat'], [7, 'calmstep'], [9, 'galespin'], [14, 'encore'], [20, 'whirlwind']],
        gear: { weapon: 'reedfan', armor: 'dancewrap' },
        moves: { charm: RANKS, show: RANKS } },
      dob: { name: 'Dob', role: 'Drummer', color: '#ffb547', join: 6,
        base: { hp: 40, atk: 8, def: 4, aim: 11, dodge: 9, will: 3, en: 10 },
        grow: { hp: 5.5, atk: 1.7, def: 1.1, aim: 0.9, dodge: 0.9, will: 0.5, en: 1.4 },
        learn: [[1, 'frostnote'], [1, 'drumroll'], [6, 'quickbeat'], [10, 'icechorus'], [16, 'bigboom'], [22, 'frostfinale']],
        gear: { weapon: 'tindrum', armor: 'drumvest' } },
      bram: { name: 'Bram', role: 'Shield Knight', color: '#5bb8f7', join: 11,
        base: { hp: 52, atk: 9, def: 7, aim: 10, dodge: 5, will: 4, en: 8 },
        grow: { hp: 7.5, atk: 1.8, def: 1.8, aim: 0.8, dodge: 0.5, will: 0.6, en: 1 },
        learn: [[1, 'shieldbash'], [1, 'holdfast'], [1, 'cover'], [11, 'oathstrike'], [15, 'wallup'], [21, 'lastwall']],
        gear: { weapon: 'oldblade', armor: 'oldmail' } }
    },
    start: { chapter: 1, map: 'ch1', party: ['soren'], level: 1, gold: 40, items: { salve: 3 }, scene: 'c1_intro' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGRibbonParts = root.RPGRibbonParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
