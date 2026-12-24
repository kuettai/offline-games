// Pip Swap thread paths (v1.193.0, World 5 The Embroidery Hoop). Rules only; runs in the page (before pipswap.js,
// waiting in window.PSTypes) and in Node (pipswap.js requires it). A level's def.thread is a list of paths, each a list
// of [r, c] squares from the pin end (at the board's edge) to the button form end (also at the edge).
// After each move the thread runs forward over every path square with no lint, mildew or knot on it (buttons and felt
// do not stop it). Something that lands on a square the thread has run (mildew growing, a knotted button falling)
// pushes it back to the square before. A thread that reaches its form is done. Goal: { t: 'thread' } = every thread.
// S.thr: [{ cells: [i...], front: last square reached (-1: none yet), done: 0 | 1 }]; S.back: push-backs (for the sim).
(function (root) {
  'use strict';
  function T(E, HK) {
    var N = E.N;
    E.GOAL_NAMES.thread = 'Threads';
    function open(S, i) { return !S.lint[i] && !E.knotted(S.p[i]) && !E.isNeedle(S.p[i]); }
    // Run every thread as far as it goes. Returns the squares newly reached and the threads just done.
    function run(S) {
      var out = { reached: [], done: [], back: [] };
      (S.thr || []).forEach(function (P, k) {
        if (P.done) return;
        for (var j = 0; j <= P.front; j++) if (!open(S, P.cells[j])) { out.back.push(P.cells[j]); S.back = (S.back || 0) + 1; P.front = j - 1; break; }
        while (P.front + 1 < P.cells.length && open(S, P.cells[P.front + 1])) { P.front++; out.reached.push(P.cells[P.front]); }
        if (P.front === P.cells.length - 1) { P.done = 1; out.done.push(k); var g = E.goalOf(S, 'thread'); if (g) g.got++; }
      });
      return out;
    }
    function step(S, steps) {
      if (!S.thr || !S.thr.length) return;
      var o = run(S);
      if (o.reached.length || o.done.length || o.back.length) steps.push(E.withBoard(S, { type: 'thread', reached: o.reached, done: o.done, back: o.back }));
    }
    HK.start.push(function (S, def) {
      if (!def.thread) return;
      S.thr = def.thread.map(function (P) { return { cells: P.map(function (q) { return q[0] * N + q[1]; }), front: -1, done: 0 }; });
      S.back = 0;
      var g = E.goalOf(S, 'thread'); if (g) g.n = S.thr.length;
    });
    HK.afterMove.push(step);
    HK.afterGrow.push(step);
    HK.snap.push(function (S, o) { if (S.thr) o.thr = S.thr.map(function (P) { return P.done ? P.cells.length : P.front; }); });
    // the bot: clearing what blocks an unfinished path is worth a lot, the nearer the thread's front the more
    HK.value.push(function (S, ev) {
      if (!S.thr) return 0;
      var v = 0;
      S.thr.forEach(function (P) {
        if (P.done) return;
        var next = P.front + 1;
        ev.lint.concat(ev.mold, ev.knots).forEach(function (j) { var at = P.cells.indexOf(j); if (at >= 0) v += at === next ? 12 : 6; });
      });
      return v;
    });
    HK.ready.push(function (S) { if (S.thr) run(S); });   // the first run, once the board is filled
    E.threadRun = run;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
