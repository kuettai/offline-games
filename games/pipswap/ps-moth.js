// Pip Swap moths, a boss trick (v1.198.0, offline-apps-design/match3-game/tiers). Rules only; runs in the page (before
// pipswap.js, waiting in window.PSTypes) and in Node. def.moth: [{ path: [[r, c], ...], every: 1, mold: 0 }].
// A moth is a hole that walks: it sits on a square, is never matched, cleared or swapped (blasts pass over it), and
// nothing falls through it (ps-fall.js treats it like a needle). The felt, lint or cloth under it cannot be hit.
// After every move (every n-th move with every: n) it steps to the next square of its loop and the piece there moves
// back into the square it left. It waits when the next square holds lint, mildew, a needle or another moth.
// mold: k (a mildew moth): every k-th step it leaves mildew on the square it left, when a plain button is there.
// S.moths: [{ cells: [i...], at, every, mold, steps }].
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N, MOTH = E.MOTH, EMPTY = E.EMPTY;
    HK.start.push(function (S, def) {
      if (!def.moth) return;
      S.moths = def.moth.map(function (m) { return { cells: m.path.map(function (q) { return q[0] * N + q[1]; }), at: 0, every: m.every || 1, mold: m.mold || 0, steps: 0 }; });
    });
    HK.fillAt.push(function (S, i) { if (S.moths && S.moths.some(function (m) { return m.cells[m.at] === i; })) return MOTH; });
    HK.canSwap.push(function (S, a, b, x, y) { if (x === MOTH || y === MOTH) return false; });
    function plain(v) { return E.kind(v) >= 0 && !E.special(v) && !E.knotted(v) && !E.bob(v); }
    function walk(S) {
      var mv = [], molds = [];
      S.moths.forEach(function (m) {
        if (S.used % m.every) return;
        var from = m.cells[m.at], to = m.cells[(m.at + 1) % m.cells.length], v = S.p[to];
        if (S.lint[to] || E.fixed(v) || S.p[from] !== MOTH) return;
        S.p[to] = MOTH; S.p[from] = v; m.at = (m.at + 1) % m.cells.length; m.steps++;
        mv.push([from, to]);
        if (m.mold && m.steps % m.mold === 0 && plain(v)) {
          S.p[from] = EMPTY; S.lint[from] = 1; S.mold[from] = 1; molds.push(from);
          var g = E.goalOf(S, 'mold'); if (g) g.n++;
        }
      });
      return { moves: mv, molds: molds };
    }
    HK.afterMove.push(function (S, steps) {
      if (!S.moths || S.over || E.met(S)) return;
      var o = walk(S);
      if (!o.moves.length) return;
      steps.push(E.withBoard(S, { type: 'moth', moves: o.moves, molds: o.molds }));
      E.settle(S, steps); E.resolve(S, steps, 2, [], null);
    });
    E.mothWalk = walk;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
