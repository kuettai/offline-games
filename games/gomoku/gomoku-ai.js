// Gomoku computer player. Pure logic (no DOM, no clock): it counts its work in nodes, so it plays the
// same on every machine and the tests need no clock. Loaded by the page, gomoku-worker.js and
// tests/logic-gomoku.test.js. GomokuAI.think(st, { level, rand }) -> { i, why, nodes }.
//   easy:   a casual player. Takes a five 90% of the time, blocks a four only 60% and an open three 35%, wide noise.
//   medium: always takes a five and blocks a four; blocks an open three 80%; small noise.
//   hard:   five, block four, open four, block open three (the block that helps it most),
//           a four-chain search (VCF) for itself and against you, then a 3-ply search. No noise.
(function (root) {
  'use strict';
  var G = root.Gomoku || (typeof require === 'function' ? require('./gomoku.js') : null);
  var S = G.SHAPE, N = G.N;
  var A = {};
  // What one point is worth to a side, from its 4 line shapes.
  var VAL = [0, 12, 70, 90, 900, 1200, 60000, 1000000];
  function worth(sh) {
    var n4 = 0, n3 = 0, sum = 0, k;
    for (k = 0; k < 4; k++) {
      var x = sh[k];
      if (x === S.five) return 1000000;
      if (x === S.open4) return 60000;
      if (x === S.four) n4++;
      if (x === S.open3) n3++;
      sum += VAL[x];
    }
    if (n4 >= 2) return 50000;          // double four: wins next move
    if (n4 && n3) return 20000;         // four + open three
    if (n3 >= 2) return 8000;           // double open three
    return sum;
  }
  A.worth = worth;
  function best(sh) { return Math.max(sh[0], sh[1], sh[2], sh[3]); }

  // Every candidate point with its worth for each side: [{ i, me, op, meMax, opMax }].
  function scan(board, mv, ov) {
    return G.near(board, 2).map(function (i) {
      var a = G.shapes(board, i, mv), b = G.shapes(board, i, ov);
      return { i: i, me: worth(a), op: worth(b), meMax: best(a), opMax: best(b), meFours: a.filter(function (x) { return x === S.four || x === S.open4; }).length };
    });
  }
  // Order: attack plus most of the defence; ties to the centre, then by point (stable).
  function rank(list, def) {
    return list.map(function (c) {
      var r = Math.floor(c.i / N), cc = c.i % N;
      c.v = c.me + c.op * def - (Math.abs(r - 7) + Math.abs(cc - 7)) * 0.01;
      return c;
    }).sort(function (x, y) { return y.v - x.v || x.i - y.i; });
  }

  // Four-chain search (VCF): can side v win by making a four every move (the other side must
  // block each one)? Returns the first point, or -1. Bounded by a node budget.
  function vcf(board, v, depth, ctx) {
    if (depth <= 0 || ctx.nodes > ctx.max) return -1;
    var o = 3 - v, list = G.near(board, 2), k, i, j;
    for (k = 0; k < list.length; k++) {
      i = list[k];
      var sh = G.shapes(board, i, v), m = best(sh);
      ctx.nodes++;
      if (m === S.five || m === S.open4) return i;
      if (worth(sh) >= 50000) return i;
    }
    // The other side's five points come first: if it can win, a four of ours that does not
    // also stop it is no use. Keep it simple: give up when the other side has a five point.
    for (k = 0; k < list.length; k++) if (best(G.shapes(board, list[k], o)) === S.five) return -1;
    for (k = 0; k < list.length; k++) {
      i = list[k];
      if (best(G.shapes(board, i, v)) !== S.four) continue;
      board[i] = v;
      // The one point that makes our five: the other side must take it.
      var blk = -1, l2 = G.near(board, 1);
      for (j = 0; j < l2.length; j++) if (best(G.shapes(board, l2[j], v)) === S.five) { blk = l2[j]; break; }
      var ok = false;
      if (blk >= 0) {
        board[blk] = o;
        // Our four was blocked; if that block made the other side a five, stop this line.
        ok = !G.fiveAt(board, blk) && vcf(board, v, depth - 1, ctx) >= 0;
        board[blk] = 0;
      }
      board[i] = 0;
      if (ok) return i;
      if (ctx.nodes > ctx.max) break;
    }
    return -1;
  }
  A.vcf = function (board, side, depth, max) { return vcf(board.slice(), G.SIDE[side], depth || 10, { nodes: 0, max: max || 3000 }); };

  // Static score for side v to move: its best point against the other side's best point.
  function evalBoard(board, v, ctx) {
    var o = 3 - v, list = G.near(board, 2), bm = 0, bo = 0, so = 0, k;
    for (k = 0; k < list.length; k++) {
      ctx.nodes++;
      var a = worth(G.shapes(board, list[k], v)), b = worth(G.shapes(board, list[k], o));
      if (a > bm) bm = a;
      if (b > bo) bo = b;
      so += b;
    }
    if (bm >= 1000000) return 1e7;
    if (bo >= 1000000 && bm < 1000000) {
      // We must block its five; count our next best after that only roughly.
      return -bo * 0.5;
    }
    return bm * 1.2 - bo - so * 0.02;
  }
  function search(board, v, depth, alpha, beta, ctx) {
    if (depth === 0 || ctx.nodes > ctx.max) return evalBoard(board, v, ctx);
    var list = rank(scan(board, v, 3 - v), 0.9).slice(0, 8);
    if (!list.length) return 0;
    for (var k = 0; k < list.length; k++) {
      var i = list[k].i, val;
      if (list[k].me >= 1000000) return 1e7 + depth;
      board[i] = v;
      val = -search(board, 3 - v, depth - 1, -beta, -alpha, ctx);
      board[i] = 0;
      if (val > alpha) { alpha = val; if (depth === ctx.top) ctx.best = i; }
      if (alpha >= beta) break;
    }
    return alpha;
  }

  // A pick from the top `n` points, weighted towards the best, by rand().
  function noisy(list, n, rand) {
    var top = list.slice(0, Math.max(1, Math.min(n, list.length))), w = top.map(function (c, k) { return 1 / (k + 1); });
    var sum = w.reduce(function (a, b) { return a + b; }, 0), x = rand() * sum;
    for (var k = 0; k < top.length; k++) { x -= w[k]; if (x <= 0) return top[k]; }
    return top[top.length - 1];
  }

  A.LEVELS = {
    easy: { win: 0.9, block4: 0.6, block3: 0.35, def: 0.6, top: 6 },
    medium: { win: 1, block4: 1, block3: 0.8, def: 0.85, top: 3 },
    hard: { win: 1, block4: 1, block3: 1, def: 0.9, top: 1, vcf: true, deep: 3 }
  };

  A.think = function (st, opts) {
    opts = opts || {};
    var L = A.LEVELS[opts.level] || A.LEVELS.medium, rand = opts.rand || Math.random;
    if (st.result) return null;
    var board = st.board.slice(), v = G.SIDE[st.turn], o = 3 - v, ctx = { nodes: 0, max: 40000 };
    var out = function (i, why) { return { i: i, why: why, nodes: ctx.nodes }; };
    if (!st.moves.length) return out(G.at(7, 7), 'open');
    var list = scan(board, v, o);
    if (!list.length) return null;
    var ranked = rank(list.slice(), L.def);
    var mine5 = list.filter(function (c) { return c.meMax === S.five; });
    var their5 = list.filter(function (c) { return c.opMax === S.five; });
    // 1. Five. A miss (Easy) means it did not see it: those points leave its list.
    var blind = {};
    if (mine5.length) {
      if (rand() < L.win) return out(mine5[0].i, 'five');
      mine5.forEach(function (c) { blind[c.i] = 1; });
    }
    // 2. Block a four (when there are two, block one: the game is lost anyway).
    if (their5.length) {
      if (rand() < L.block4) return out(rank(their5, L.def)[0].i, 'block4');
      their5.forEach(function (c) { blind[c.i] = 1; });
      their5 = [];
    }
    var seen = ranked.filter(function (c) { return !blind[c.i]; });
    if (seen.length) ranked = seen;
    if (L.vcf || L.block3) {
      // 3. Our own open four (or double four / four + three): wins next move.
      var win2 = ranked.filter(function (c) { return c.me >= 20000; });
      if (!their5.length && win2.length && (L.vcf || rand() < L.block3)) return out(win2[0].i, 'open4');
    }
    // 4. Hard: a four-chain win for us.
    if (L.vcf && !their5.length) {
      var w = vcf(board, v, 10, { nodes: 0, max: 3000 });
      if (w >= 0) return out(w, 'vcf');
    }
    // 5. Block an open three (the other side would make an open four). Choices: its open-four
    // points, or a four of our own (it must answer that). Pick the one worth most to us.
    var their4 = list.filter(function (c) { return c.op >= 20000; });
    if (!their5.length && their4.length && rand() < L.block3) {
      var pts = list.filter(function (c) { return c.op >= 20000 || c.meFours > 0; });
      // A block that leaves it another open four is no block: prefer points that cut them all.
      var cut = pts.map(function (c) {
        board[c.i] = v;
        var left = 0;
        G.near(board, 1).forEach(function (i) { if (!board[i] && worth(G.shapes(board, i, o)) >= 20000) left++; });
        board[c.i] = 0;
        return { c: c, left: left };
      });
      cut.sort(function (a, b) { return a.left - b.left || (b.c.me + b.c.op) - (a.c.me + a.c.op) || a.c.i - b.c.i; });
      return out(cut[0].c.i, 'block3');
    }
    // 6. Hard: stop the other side's four-chain win when there is one.
    if (L.vcf && !their5.length) {
      var lose = vcf(board, o, 8, { nodes: 0, max: 2000 });
      if (lose >= 0) return out(lose, 'stopvcf');
    }
    // 7. Hard: a short search over the best points. Others: a weighted pick from the top few.
    if (L.deep) {
      ctx.top = L.deep; ctx.best = ranked[0].i;
      search(board, v, L.deep, -Infinity, Infinity, ctx);
      return out(ctx.best, 'search');
    }
    return out(noisy(ranked, L.top, rand).i, 'pick');
  };

  // Score for side s (draw offers): positive is good for s.
  A.score = function (st, s) {
    var board = st.board, v = G.SIDE[s];
    var a = evalBoard(board, v, { nodes: 0 }), b = evalBoard(board, 3 - v, { nodes: 0 });
    return (a - b) / 2;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.GomokuAI = A;
})(typeof window !== 'undefined' ? window : globalThis);
