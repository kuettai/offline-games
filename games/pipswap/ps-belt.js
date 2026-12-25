// Pip Swap belts, a boss trick (v1.198.0, offline-apps-design/match3-game/tiers). Rules only; runs in the page (before
// pipswap.js, waiting in window.PSTypes) and in Node. def.belt: [{ path: [[r, c], ...], every: 1 }] loops of squares.
// After every move (every: n, after every n-th move) each belt turns one square along its path, the last square's
// piece going round to the first. Buttons, specials, knots, bobbins, thimbles and needles ride it; felt, indigo
// cloth and thread paths stay put under it. A square of lint or mildew on a belt is skipped (it stays, the rest turn).
// Lines the turn lines up clear like a chain. S.belts: [{ cells: [i...], every }].
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    HK.start.push(function (S, def) {
      if (!def.belt) return;
      S.belts = def.belt.map(function (b) { return { cells: b.path.map(function (q) { return q[0] * N + q[1]; }), every: b.every || 1 }; });
    });
    // Turn every belt whose turn it is. Returns the [from, to] squares of each piece that moved.
    function turn(S) {
      var out = [];
      S.belts.forEach(function (B) {
        if (S.used % B.every) return;
        var live = B.cells.filter(function (i) { return S.mask[i] && !S.lint[i]; }), v = live.map(function (i) { return S.p[i]; });
        for (var j = 0; j < live.length; j++) {
          var to = live[(j + 1) % live.length];
          S.p[to] = v[j]; if (v[j] >= 0) out.push([live[j], to]);
        }
      });
      return out;
    }
    HK.afterMove.push(function (S, steps) {
      if (!S.belts || S.over || E.met(S)) return;
      var mv = turn(S);
      if (!mv.length) return;
      steps.push(E.withBoard(S, { type: 'belt', moves: mv }));
      E.settle(S, steps); E.resolve(S, steps, 2, [], null);
    });
    E.beltTurn = turn;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
