// Pip Swap needle walk (v1.193.0, World 6 The Pincushion). Rules only; runs in the page (before pipswap.js, waiting in
// window.PSTypes) and in Node. 'n' in a level's rows is a needle; def.cushion [r, c] is the pincushion square.
// A needle is never matched or cleared (blasts pass over it) and does not fall: buttons above it stop on it, like on
// lint, and the squares under it fill by slides (ps-fall.js). Swipe it onto any plain button next to it: 1 move, no
// line needed; the button lands where the needle was and can make a line there. It cannot step onto lint, mildew, a
// knot, a bobbin, a special or a thimble. A needle that steps onto the cushion is put away and its square fills.
// Goal: { t: 'needle' } = every needle on the board at the start.
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N, EMPTY = E.EMPTY, NEEDLE = E.NEEDLE;
    E.GOAL_NAMES.needle = 'Needles';
    function stepOk(v) { return v >= 0 && E.kind(v) >= 0 && !E.special(v) && !E.knotted(v) && !E.bob(v); }
    // Steps from each square to the cushion over squares a needle could step on (the bot and the screen reader).
    function dist(S) {
      var d = [], q = [], i;
      for (i = 0; i < N * N; i++) d.push(1e9);
      if (!(S.cushion >= 0)) return d;
      d[S.cushion] = 0; q.push(S.cushion);
      while (q.length) {
        var x = q.shift();
        E.nbrs(S, x).forEach(function (j) { if (d[j] > d[x] + 1 && !S.lint[j] && (stepOk(S.p[j]) || E.isNeedle(S.p[j]))) { d[j] = d[x] + 1; q.push(j); } });
      }
      return d;
    }
    HK.start.push(function (S, def) {
      S.cushion = def.cushion ? def.cushion[0] * N + def.cushion[1] : -1;
      if (S.cushion < 0) return;
      S.ndl = [];
      def.rows.forEach(function (row, r) { for (var c = 0; c < N; c++) if (row[c] === 'n') S.ndl.push(r * N + c); });
      var g = E.goalOf(S, 'needle'); if (g) g.n = S.ndl.length;
    });
    HK.fillAt.push(function (S, i) { if (S.ndl && S.ndl.indexOf(i) >= 0) return NEEDLE; });
    HK.canSwap.push(function (S, a, b, x, y) {
      if (!E.isNeedle(x) && !E.isNeedle(y)) return undefined;
      return !(E.isNeedle(x) && E.isNeedle(y)) && stepOk(E.isNeedle(x) ? y : x);
    });
    HK.afterMove.push(function (S, steps) {
      if (!(S.cushion >= 0) || !E.isNeedle(S.p[S.cushion])) return;
      S.p[S.cushion] = EMPTY;
      var g = E.goalOf(S, 'needle'); if (g) g.got++;
      steps.push(E.withBoard(S, { type: 'needle', i: S.cushion }));
      E.settle(S, steps); E.resolve(S, steps, 2, [], null);
    });
    // the bot: a step nearer the cushion is worth a lot; breaking lint opens short cuts
    HK.value.push(function (S, ev, a, b, x, y) {
      if (!(S.cushion >= 0)) return 0;
      var g = E.goalOf(S, 'needle'); if (!g || g.got >= g.n) return 0;
      var v = 4 * ev.lint.length + 3 * ev.knots.length;
      if (E.isNeedle(x) || E.isNeedle(y)) {
        var D = dist(S), from = E.isNeedle(x) ? a : b, to = E.isNeedle(x) ? b : a;
        if (D[from] < 1e9) v += 12 * (D[from] - D[to]);
        if (to === S.cushion) v += 30;
      }
      return v;
    });
    E.needleDist = dist;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
