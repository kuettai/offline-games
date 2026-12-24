// Pip Swap indigo cloth and combo orders (v1.193.0, World 7 The Dye Pot). Rules only; runs in the page (before
// pipswap.js, waiting in window.PSTypes) and in Node.
// Indigo cloth: 'y' in a level's rows. A cloth square is dyed when a blue button is cleared on it by a line, or when
// any blast (Zip, Snap, Spool, combo) hits it. Other lines do nothing. Dye never fades. Goal { t: 'dye' }: every square.
// S.dye: one number a square, 0 no cloth, 1 cloth, 2 dyed.
// Combo orders: goal { t: 'combo', n, c } counts the special + special swaps the player makes (c: 'any', default, or one
// kind such as 'zip+snap'). Combos the sewing finish makes do not count (it fires Zips one at a time).
(function (root) {
  'use strict';
  var BLUE = 3;
  function T(E, HK) {
    E.GOAL_NAMES.dye = 'Indigo';
    E.GOAL_NAMES.combo = 'Combos';
    HK.start.push(function (S, def) {
      if (!def.rows.some(function (r) { return r.indexOf('y') >= 0; })) return;
      S.dye = [];
      def.rows.forEach(function (row) { for (var c = 0; c < E.N; c++) S.dye.push(row[c] === 'y' ? 1 : 0); });
      var g = E.goalOf(S, 'dye'); if (g) g.n = S.dye.filter(function (x) { return x; }).length;
    });
    HK.start.push(function (S) { S.goals.forEach(function (g) { if (g.t === 'combo' && !g.c) g.c = 'any'; }); });
    HK.hit.push(function (S, i, v, ev, line) {
      if (!S.dye || S.dye[i] !== 1) return;
      if (line && E.kind(v) !== BLUE) return;
      S.dye[i] = 2; (ev.dye = ev.dye || []).push(i);
    });
    HK.count.push(function (S, ev, g) {
      if (g.t === 'dye' && ev.dye) g.got += ev.dye.length;
    });
    HK.combo.push(function (S, ev) { S.goals.forEach(function (g) { if (g.t === 'combo' && (g.c === 'any' || g.c === ev.combo)) g.got++; }); });
    HK.clone.push(function (S, C) { if (S.dye) C.dye = S.dye.slice(); });
    HK.snap.push(function (S, o) { if (S.dye) o.dye = S.dye.slice(); });
    HK.value.push(function (S, ev) {
      var v = 0;
      S.goals.forEach(function (g) {
        if (g.got >= g.n) return;
        if (g.t === 'dye' && ev.dye) v += 3 * ev.dye.length;
        if (g.t === 'combo' && ev.combo && (g.c === 'any' || g.c === ev.combo)) v += 25;
      });
      return v;
    });
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
