// Reversi computer. Pure logic (no DOM, no clock: work is counted in nodes, so it plays the same on any phone).
// RAI.pick(board, p, level, rnd) -> a square. rnd: a 0..1 random function (Math.random by default; tests pass a seeded one).
//   easy   plays like a beginner: grabs the most flips, with noise; 45% of moves are any legal square;
//          takes a free corner only 40% of the time and walks next to empty corners.
//   medium a square-value table plus mobility, 2 moves ahead, a little noise.
//   hard   alpha-beta 5 moves ahead (table, mobility, corners, frontier), a perfect end search at 10 empty squares.
(function (root) {
  'use strict';
  var R = root.Reversi || (typeof require === 'function' ? require('./reversi.js') : null);
  var RAI = {};
  var CORNERS = [0, 7, 56, 63];
  // Square values: corners best, the squares touching a corner worst (they hand the corner over).
  var W = (function () {
    var q = [100, -25, 10, 5, -25, -45, -3, -3, 10, -3, 2, 1, 5, -3, 1, 0];   // 4 x 4 top-left quarter
    var w = [];
    for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
      var qx = x < 4 ? x : 7 - x, qy = y < 4 ? y : 7 - y;
      w.push(q[qy * 4 + qx]);
    }
    return w;
  })();
  RAI.W = W;
  // The X and C squares next to each corner: only bad while that corner is empty.
  var NEAR = { 0: [1, 8, 9], 7: [6, 15, 14], 56: [57, 48, 49], 63: [62, 55, 54] };

  function weights(b) {
    var w = W.slice();
    CORNERS.forEach(function (c) { if (b[c]) NEAR[c].forEach(function (s) { w[s] = 4; }); });
    return w;
  }
  // Score for p (higher is better for p).
  function evaluate(b, p) {
    var o = 3 - p, w = weights(b), pos = 0, mine = 0, theirs = 0, empty = 0, front = 0;
    for (var i = 0; i < 64; i++) {
      var v = b[i];
      if (!v) { empty++; continue; }
      if (v === p) { pos += w[i]; mine++; } else { pos -= w[i]; theirs++; }
      // frontier: a disc next to an empty square is easy to flip
      var x = i % 8, y = (i - x) / 8, edge = false;
      for (var dy = -1; dy <= 1 && !edge; dy++) for (var dx = -1; dx <= 1; dx++) {
        var xx = x + dx, yy = y + dy;
        if ((dx || dy) && xx >= 0 && xx < 8 && yy >= 0 && yy < 8 && !b[yy * 8 + xx]) { edge = true; break; }
      }
      if (edge) front += v === p ? -1 : 1;
    }
    var mp = R.movesFor(b, p).length, mo = R.movesFor(b, o).length;
    var mob = mp + mo ? 100 * (mp - mo) / (mp + mo + 2) : 0;
    var disc = empty < 14 ? (mine - theirs) * (14 - empty) : 0;   // discs only count late
    return pos * 2 + mob + front * 4 + disc;
  }
  RAI.evaluate = evaluate;

  function play(b, i, p) { var c = b.slice(); R.place(c, i, p); return c; }
  function finalScore(b, p) { var c = R.count(b); return (c[p] - c[3 - p]) * 1000; }

  // Negamax with alpha-beta. nodes: { n, max } shared budget (counts work, no clock).
  function search(b, p, depth, alpha, beta, nodes, exact) {
    nodes.n++;
    var ms = R.movesFor(b, p);
    if (!ms.length) {
      if (!R.movesFor(b, 3 - p).length) return finalScore(b, p);
      return -search(b, 3 - p, depth, -beta, -alpha, nodes, exact);   // a pass costs no depth
    }
    if ((!exact && depth <= 0) || nodes.n > nodes.max) return evaluate(b, p);   // out of budget: best guess
    order(ms, b);
    var best = -Infinity;
    for (var k = 0; k < ms.length; k++) {
      var v = -search(play(b, ms[k], p), 3 - p, depth - 1, -beta, -alpha, nodes, exact);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }
  function order(ms, b) { var w = weights(b); ms.sort(function (a, c) { return w[c] - w[a]; }); }

  function best(b, p, depth, exact, max) {
    var ms = R.movesFor(b, p);
    order(ms, b);
    var nodes = { n: 0, max: max }, top = ms[0], tv = -Infinity, alpha = -Infinity;
    for (var k = 0; k < ms.length; k++) {
      var v = -search(play(b, ms[k], p), 3 - p, depth - 1, -Infinity, -alpha, nodes, exact);
      if (v > tv) { tv = v; top = ms[k]; }
      if (v > alpha) alpha = v;
    }
    return top;
  }

  RAI.pick = function (b, p, level, rnd) {
    rnd = rnd || Math.random;
    var ms = R.movesFor(b, p);
    if (!ms.length) return -1;
    if (ms.length === 1) return ms[0];
    if (level === 'easy') {
      if (rnd() < 0.45) return ms[Math.floor(rnd() * ms.length)];
      var corner = ms.filter(function (i) { return CORNERS.indexOf(i) >= 0; });
      if (corner.length && rnd() < 0.4) return corner[0];
      var sc = ms.map(function (i) { return { i: i, v: R.flips(b, i, p).length + rnd() * 3 }; });
      sc.sort(function (a, c) { return c.v - a.v; });
      return sc[0].i;
    }
    var empty = 0;
    for (var i = 0; i < 64; i++) if (!b[i]) empty++;
    if (level === 'medium') {
      var nodes = { n: 0, max: 1e9 };
      var sm = ms.map(function (i) {
        return { i: i, v: -search(play(b, i, p), 3 - p, 1, -Infinity, Infinity, nodes, false) + rnd() * 30 };
      });
      sm.sort(function (a, c) { return c.v - a.v; });
      return sm[0].i;
    }
    // hard
    if (empty <= 10) return best(b, p, 64, true, 300000);
    return best(b, p, 5, false, 150000);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RAI;
  else root.ReversiAI = RAI;
})(typeof window !== 'undefined' ? window : globalThis);
