// Pip Knights24 road rules (RPG-RULES.md 6 and 7, 2027-01-01). Pure and node-testable.
// Rule 6, no free full-heal loop: a camp (board camp, dungeon camp) heals once, then needs a recharge. It is ready again
//   after the party wins tune.campWins fights, or when the story moves on to a new chapter. Inns cost gold (town.js).
// Rule 7, monster stops: a fight stop is a must-fight the first time. Once won, each later pass starts a fight only
//   tune.passFight of the time (30%). The board draws a fought mark on it.
// Save part: st.rest = { wins: n, used: { campKey: { wins, ch } } }. Old saves have none: every camp starts ready.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./world.js') : root.RPG;
  function R(st) { var r = st.rest = st.rest || {}; r.wins = r.wins || 0; r.used = r.used || {}; return r; }
  RPG.k24RestState = R;
  // a fight won anywhere (engine/levels.js k24FinishFight calls this)
  RPG.k24CountWin = function (st) { R(st).wins++; };
  RPG.k24CampKey = function (board, stop) { return board + '.' + stop; };
  // k24CampReady(D, st, key) -> { ok, left }: left = wins still needed (0 when ready)
  RPG.k24CampReady = function (D, st, key) {
    var r = R(st), u = r.used[key], need = RPG.k24Tune.campWins;
    if (!u) return { ok: true, left: 0 };
    if ((st.ch || null) !== (u.ch || null)) return { ok: true, left: 0 };
    var left = Math.max(0, need - (r.wins - u.wins));
    return { ok: left === 0, left: left };
  };
  // k24CampUse(D, st, key) -> { ok, left }: rests the party (full HP) when ready and marks the camp used
  RPG.k24CampUse = function (D, st, key) {
    var c = RPG.k24CampReady(D, st, key);
    if (!c.ok) return c;
    RPG.k24Rest(D, st);
    R(st).used[key] = { wins: R(st).wins, ch: st.ch || null };
    return { ok: true, left: RPG.k24Tune.campWins };
  };
  // words for the camp card and toast
  RPG.k24CampLine = function (D, st, key) {
    var c = RPG.k24CampReady(D, st, key);
    if (c.ok) return 'Ready: rest once for full HP.';
    return 'Used. Ready again after ' + c.left + ' more won fight' + (c.left === 1 ? '' : 's') + ', or next chapter.';
  };

  // ---- rule 7: fight stops ----
  RPG.k24Fought = function (st, board, stop) { var W = RPG.k24World(st); return !!(W.won[board] && W.won[board][stop]); };
  // k24PassFight(D, st, board, stop, roll) -> true when walking onto the stop starts its fight.
  // roll is a number in [0, 1) (the page passes Math.random()); first time (not won) is always a fight.
  RPG.k24PassFight = function (D, st, board, stop, roll) {
    if (!RPG.k24Fought(st, board, stop)) return true;
    return roll < RPG.k24Tune.passFight;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
