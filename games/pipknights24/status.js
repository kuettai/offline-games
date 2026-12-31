// Pip Knights24 status: the one place that says how the game shows on Home (js/menu/games.js reads it, the entry
// has status: true). A chapter release edits only this file and the game's own folder, so tools/gate-pick.js gives
// it the GAME or ENTRIES lane, never FULL.
//   soon:     true while no chapter is out: Home marks it "Soon", gives it no New mark, Continue or Recently played.
//   chapters: how many chapters are out (0 = none yet). The page reads it too.
//   sub:      the line under the name on Home.
//   open(get): the Continue line once a chapter is out ({ code, time } or null), as in the other menu entries.
(function (root) {
  'use strict';
  var S = {
    soon: true,
    chapters: 0,
    sub: 'Chapter 1 coming soon. 24 seats at the Round Oak.',
    open: null
  };
  (root.OGGameStatus = root.OGGameStatus || {}).pipknights24 = S;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
})(typeof window !== 'undefined' ? window : globalThis);
