// Pip Swap lids, a boss trick (v1.198.0, offline-apps-design/match3-game/tiers). Rules only; runs in the page (before
// pipswap.js, waiting in window.PSTypes) and in Node. def.lid: [{ at: [r0, c0, r1, c1], key: [goal, count] }].
// A lid is glass over a block of squares. Buttons under it play as ever, but the felt, lint, mildew, knots and indigo
// cloth under it cannot be hit (pipswap.js hitStep reads S.lid) until its key is met: goal number 'goal' (0 first)
// has 'count' done (0: all of it; a score goal: its score). Then the lid lifts for good. Lids open in any order.
// S.lid: one number a square (0 none, k + 1 under lid k); S.lids: [{ cells: [i...], key, open }].
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    HK.start.push(function (S, def) {
      if (!def.lid) return;
      S.lid = []; for (var i = 0; i < N * N; i++) S.lid.push(0);
      S.lids = def.lid.map(function (L, k) {
        var cells = [], r, c;
        for (r = L.at[0]; r <= L.at[2]; r++) for (c = L.at[1]; c <= L.at[3]; c++) if (S.mask[r * N + c]) { cells.push(r * N + c); S.lid[r * N + c] = k + 1; }
        return { cells: cells, key: L.key, open: 0 };
      });
    });
    function keyMet(S, L) {
      var g = S.goals[L.key[0]]; if (!g) return true;
      var need = L.key[1] || g.n;
      return (g.t === 'score' ? S.score : g.got) >= need;
    }
    function lift(S) {
      var out = [];
      S.lids.forEach(function (L, k) {
        if (L.open || !keyMet(S, L)) return;
        L.open = 1; L.cells.forEach(function (i) { S.lid[i] = 0; }); out.push(k);
      });
      return out;
    }
    HK.afterMove.push(function (S, steps) {
      if (!S.lids || S.over) return;
      var o = lift(S);
      if (o.length) steps.push(E.withBoard(S, { type: 'lid', lids: o }));
    });
    HK.clone.push(function (S, C) { if (S.lid) C.lid = S.lid; });
    HK.snap.push(function (S, o) { if (S.lid) o.lid = S.lid.slice(); });
    // the bot: a move toward a shut lid's key is worth more
    HK.value.push(function (S, ev) {
      if (!S.lids) return 0;
      var v = 0;
      S.lids.forEach(function (L) {
        if (L.open) return;
        var g = S.goals[L.key[0]]; if (!g) return;
        if (g.t === 'knot') v += 3 * ev.knots.length; else if (g.t === 'make') v += 4 * ev.made.length; else if (g.t === 'felt') v += 2 * ev.felt.length;
      });
      return v;
    });
    E.lidLift = lift;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
