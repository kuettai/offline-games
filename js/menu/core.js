// The home menu, from one list. A new game adds ONE entry to GAMES below
// (and its Stats.register in js/stats.js); tests/logic.test.js fails if an
// entry has no group, or a Stats entry has no menu entry.
// v1.44.0: the home shows only the player's own list, My games (og.mygames.v1).
// A new entry shows up in Categories by itself, with a "New" mark, and is NOT
// put in My games: the player adds it. Do not add it to DEFAULT_MINE.
//   id:    folder under games/
//   group: one of GROUPS (Categories shows the groups in that order)
//   daily: true if the game has a daily puzzle (a calendar mark in Categories; the game opens it with ?daily)
//   stats: its Stats ids (default [id]); the daily mark goes when any of them solved today's daily
//   open(get): what "Continue" says about the saved game, or null when nothing is in progress.
//          get(key) returns that localStorage key, parsed.
// The menu page (index.html) draws it; js/app.js marks which game was open last (og.recent.v1).
//
// Part 1 of the menu (js/menu/, in load order; see CODE-STRUCTURE.md): save keys, My games defaults, GROUPS, the
// Continue helpers.
(function (root) {
  'use strict';
  var priv = {};   // names shared between the menu parts (CODE-STRUCTURE.md)
  if (typeof module !== 'undefined' && module.exports) module.exports = priv; else root.MenuParts = priv;
  priv.PipFmt = PipFmt; priv.hints = hints; priv.mmss = mmss; priv.timed = timed;
  var RECENT_KEY = 'og.recent.v1';
  // My games: { ids: [game ids, in the player's order], seen: [game ids the player has seen in Categories] }.
  // A game not in seen (and never opened) gets a "New" mark in Categories.
  var MINE_KEY = 'og.mygames.v1';
  var DEFAULT_MINE = ['sudoku', 'dice', 'word'];
  // Continue rows hidden with their x: { <game id>: <stamp of the save when hidden> }.
  // The row comes back by itself once that game's save changes (you play it again).
  var HIDE_KEY = 'og.continue.hidden.v1';

  var GROUPS = [
    { id: 'grids', name: 'Number grids' },
    { id: 'pics', name: 'Picture puzzles' },
    { id: 'maths', name: 'Maths puzzles' },
    { id: 'word', name: 'Word games' },
    { id: 'cards', name: 'Card games' },
    { id: 'quick', name: 'Quick play' },
    { id: 'adventure', name: 'Adventure' },
    { id: 'two', name: 'Two players' }
  ];

  // Pip Farm's short numbers (same as PipFarm.fmt): 999, 1.2K, 34.5K, 678K, 1.2M.
  function PipFmt(n) {
    n = Math.floor(+n || 0);
    var u = 0;
    while (n >= 1000 * Math.pow(1000, u) && u < 6) u++;
    if (!u) return String(Math.max(0, n));
    var v = n / Math.pow(1000, u);
    return (v < 100 ? Math.floor(v * 10 + 1e-9) / 10 : Math.floor(v + 1e-9)) + ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi'][u];
  }
  function mmss(ms) {
    var t = Math.floor((+ms || 0) / 1000), m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  // Sudoku-style save: { code, solved, elapsed, history }.
  function timed(key, more) {
    return function (get) {
      var s = get(key);
      if (!s || s.solved || !s.code || !((s.history && s.history.length) || s.elapsed >= 1000 || (more && more(s)))) return null;
      return { code: s.code, time: mmss(s.elapsed) };
    };
  }
  function hints(s) { return s.hints > 0; }


  priv.DEFAULT_MINE = DEFAULT_MINE; priv.GROUPS = GROUPS; priv.HIDE_KEY = HIDE_KEY; priv.MINE_KEY = MINE_KEY;
  priv.RECENT_KEY = RECENT_KEY;
})(typeof window !== 'undefined' ? window : globalThis);
