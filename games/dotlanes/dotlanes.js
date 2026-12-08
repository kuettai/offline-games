// Dot Lanes logic: the solver, the level maker, levels, daily, paths and the win check.
// Loads in the page (window.DotLanes) and in node (module.exports) for tests.
//
// A board is n x n cells, row by row (index r * n + c). It has k pairs of dots,
// pair p (0 .. k-1) shown as colour p with the number p + 1. Join each pair with a lane
// (a line through side-by-side cells), lanes never share a cell, and every cell is used.
//
// Every board has ONE answer: solve() counts answers (up to 2) by growing lanes from
// either end, always the end with the fewest ways on, and cuts dead branches early
// (a cell with fewer than two ways in, a pair that can no longer meet, a walled-off
// area no pair can fill). make() builds a random answer first (cells joined into
// lanes), then keeps it only when solve() finds no second answer.
//
// The 50 levels (10 a size) are stored in dotlanes-levels.js (written by tools/dotlanes-levels.js
// from make()); the Daily is made here from the date. Do not change mulberry32,
// make() or DAILY: today's board would change on some phones and not others.
(function (root) {
  'use strict';
  // Sizes and how many pairs a made board has.
  var SIZES = {
    5: { min: 4, max: 6 },
    6: { min: 5, max: 7 },
    7: { min: 6, max: 9 },
    8: { min: 7, max: 11 },
    9: { min: 9, max: 13 }
  };
  var DAILY = 7;            // the Daily is 7 x 7
  var NODE_CAP = 200000;    // a search that takes longer is treated as "not proven unique"

  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fnv(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h;
  }

  // ---- grid ----
  var nbCache = {};
  // The side neighbours of every cell: up, left, right, down.
  function neighbours(n) {
    if (nbCache[n]) return nbCache[n];
    var out = [];
    for (var i = 0; i < n * n; i++) {
      var r = (i / n) | 0, c = i % n, l = [];
      if (r > 0) l.push(i - n);
      if (c > 0) l.push(i - 1);
      if (c < n - 1) l.push(i + 1);
      if (r < n - 1) l.push(i + n);
      out.push(l);
    }
    nbCache[n] = out;
    return out;
  }
  function adjacent(n, a, b) {
    var d = Math.abs(a - b);
    return d === n || (d === 1 && ((a / n) | 0) === ((b / n) | 0));
  }

  // ---- the solver ----
  // dots: [[a, b], ...] cell pairs. Returns { count, nodes, capped, answer } where count is
  // 0, 1 or 2 (2 = "two or more"), and answer (when count >= 1) is the first answer found:
  // an array of n * n pair numbers.
  function solve(n, dots, limit, cap) {
    limit = limit || 2;
    cap = cap || NODE_CAP;
    var N = n * n, nb = neighbours(n), k = dots.length;
    var g = new Int8Array(N).fill(-1);
    var endA = new Int16Array(k), endB = new Int16Array(k), done = new Uint8Array(k);
    var p, i;
    for (p = 0; p < k; p++) {
      endA[p] = dots[p][0]; endB[p] = dots[p][1];
      g[dots[p][0]] = p; g[dots[p][1]] = p;
    }
    var left = k, empty = 0;
    for (i = 0; i < N; i++) if (g[i] < 0) empty++;
    var count = 0, nodes = 0, capped = false, answer = null, second = null;
    var isEnd = new Int16Array(N).fill(-1);   // pair number when the cell is an open end
    for (p = 0; p < k; p++) { isEnd[endA[p]] = p; isEnd[endB[p]] = p; }
    var comp = new Int32Array(N), stack = new Int32Array(N), mark = 0;
    var seen = new Int32Array(N);

    // A dead state: an empty cell with fewer than 2 ways in, an end with no way on,
    // a pair whose ends cannot meet, or an empty area no pair can fill.
    function dead() {
      var c, j, q, x;
      for (c = 0; c < N; c++) {
        if (g[c] >= 0) continue;
        var ways = 0, l = nb[c];
        for (j = 0; j < l.length; j++) { x = l[j]; if (g[x] < 0 || isEnd[x] >= 0) ways++; }
        if (ways < 2) return true;
      }
      // Empty areas: number them.
      mark++;
      var areas = 0;
      for (c = 0; c < N; c++) {
        if (g[c] >= 0 || seen[c] === mark) continue;
        areas++;
        var top = 0;
        stack[top++] = c; seen[c] = mark; comp[c] = areas;
        while (top) {
          var y = stack[--top], ly = nb[y];
          for (j = 0; j < ly.length; j++) {
            x = ly[j];
            if (g[x] < 0 && seen[x] !== mark) { seen[x] = mark; comp[x] = areas; stack[top++] = x; }
          }
        }
      }
      // Each open pair: its ends touch, or both touch one area. Each area: some pair touches it at both ends.
      var filled = areas ? new Uint8Array(areas + 1) : null;
      for (q = 0; q < k; q++) {
        if (done[q]) continue;
        var a = endA[q], b = endB[q], la = nb[a], lb = nb[b], meet = adjacent(n, a, b);
        for (j = 0; j < la.length; j++) {
          x = la[j];
          if (g[x] >= 0) continue;
          var area = comp[x];
          for (var t = 0; t < lb.length; t++) {
            var z = lb[t];
            if (g[z] < 0 && comp[z] === area) { meet = true; filled[area] = 1; break; }
          }
        }
        if (!meet) return true;
      }
      for (q = 1; q <= areas; q++) if (!filled[q]) return true;
      return false;
    }

    function go() {
      if (count >= limit || capped) return;
      if (++nodes > cap) { capped = true; return; }
      if (!left) {
        if (!empty) {
          count++;
          if (!answer) answer = Array.prototype.slice.call(g);
          else if (!second) second = Array.prototype.slice.call(g);
        }
        return;
      }
      if (dead()) return;
      // The open end with the fewest ways on.
      var best = -1, bestSide = 0, bestN = 99, q, j, x;
      for (q = 0; q < k && bestN > 1; q++) {
        if (done[q]) continue;
        for (var side = 0; side < 2; side++) {
          var e = side ? endB[q] : endA[q], o = side ? endA[q] : endB[q], l = nb[e], m = 0;
          for (j = 0; j < l.length; j++) { x = l[j]; if (g[x] < 0 || x === o) m++; }
          if (m === 0) return;
          if (m < bestN) { bestN = m; best = q; bestSide = side; }
        }
      }
      q = best;
      var from = bestSide ? endB[q] : endA[q], other = bestSide ? endA[q] : endB[q], lf = nb[from];
      for (j = 0; j < lf.length; j++) {
        x = lf[j];
        if (x === other) {
          done[q] = 1; left--;
          isEnd[from] = -1; isEnd[other] = -1;
          go();
          done[q] = 0; left++;
          isEnd[from] = q; isEnd[other] = q;
        } else if (g[x] < 0) {
          g[x] = q; empty--;
          isEnd[from] = -1; isEnd[x] = q;
          if (bestSide) endB[q] = x; else endA[q] = x;
          go();
          if (bestSide) endB[q] = from; else endA[q] = from;
          isEnd[x] = -1; isEnd[from] = q;
          g[x] = -1; empty++;
        }
        if (count >= limit || capped) return;
      }
    }
    go();
    return { count: count, nodes: nodes, capped: capped, answer: answer, second: second };
  }

  // ---- making a board ----
  // 1. Every cell starts as its own lane. Lanes are joined end to end at random, the
  //    shortest first, until there are about k lanes. 2. Every lane must be 3 cells or more.
  // 3. solve() must find this answer only. Else the next try from the same seed.
  function cover(n, k, rng) {
    var N = n * n, nb = neighbours(n);
    var lane = [], of = new Int32Array(N);
    for (var i = 0; i < N; i++) { lane.push([i]); of[i] = i; }
    var count = N, stuck = 0;
    while (count > k && stuck < 4) {
      // The live lanes, shortest first (ties at random).
      var ids = [];
      for (i = 0; i < lane.length; i++) if (lane[i]) ids.push(i);
      for (i = ids.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
      ids.sort(function (a, b) { return lane[a].length - lane[b].length; });
      var joined = false;
      for (var q = 0; q < ids.length && !joined; q++) {
        var L = lane[ids[q]];
        if (!L) continue;
        var ends = L.length === 1 ? [L[0]] : (rng() < 0.5 ? [L[0], L[L.length - 1]] : [L[L.length - 1], L[0]]);
        for (var e = 0; e < ends.length && !joined; e++) {
          var u = ends[e], opts = [];
          for (var m = 0; m < nb[u].length; m++) {
            var v = nb[u][m], M = lane[of[v]];
            if (of[v] !== ids[q] && (M[0] === v || M[M.length - 1] === v)) opts.push(v);
          }
          if (!opts.length) continue;
          var w = opts[Math.floor(rng() * opts.length)], W = lane[of[w]], wid = of[w];
          // Join: L ... u + w ... W
          var A = u === L[L.length - 1] ? L : L.slice().reverse();
          var B = w === W[0] ? W : W.slice().reverse();
          var J = A.concat(B);
          lane[ids[q]] = J; lane[wid] = null;
          for (m = 0; m < B.length; m++) of[B[m]] = ids[q];
          count--;
          joined = true;
        }
      }
      stuck = joined ? 0 : stuck + 1;
      if (!joined) break;
    }
    return lane.filter(Boolean);
  }

  // { n, dots: [[a, b], ...], answer: [pair per cell], tries }
  // 3. While solve() finds a second answer, a lane that runs through a cell where the two
  //    answers differ is cut in two there (one more pair), so that answer is ruled out.
  function make(n, seed) {
    var S = SIZES[n], rng = mulberry32((Math.imul(seed + 1, 2654435761) ^ fnv('lanes' + n)) >>> 0);
    for (var t = 1; t <= 4000; t++) {
      var lanes = cover(n, S.min, rng), i;
      if (lanes.length > S.max) continue;
      var ok = true;
      for (i = 0; i < lanes.length; i++) if (lanes[i].length < 3) { ok = false; break; }
      if (!ok) continue;
      while (lanes.length <= S.max) {
        var dots = lanes.map(function (L) { var a = L[0], b = L[L.length - 1]; return a < b ? [a, b] : [b, a]; });
        var res = solve(n, dots, 2);
        if (res.capped || !res.count) break;
        if (res.count === 1) {
          if (lanes.length < S.min) break;
          // Number the pairs in reading order of their first dot.
          var order = dots.map(function (d, p) { return p; }).sort(function (x, y) { return dots[x][0] - dots[y][0]; });
          var re = []; order.forEach(function (p, j) { re[p] = j; });
          return { n: n, dots: order.map(function (p) { return dots[p]; }), answer: res.answer.map(function (p) { return re[p]; }),
            tries: t, nodes: res.nodes };
        }
        // Where does another answer differ from ours? Cut a long enough lane there.
        var mine = new Int8Array(n * n);
        lanes.forEach(function (L, p) { L.forEach(function (x) { mine[x] = p; }); });
        var alt = res.answer.some(function (p, x) { return p !== mine[x]; }) ? res.answer : res.second;
        var cuts = [];
        for (var x = 0; x < n * n; x++) {
          if (alt[x] === mine[x]) continue;
          var L = lanes[mine[x]], at = L.indexOf(x);
          for (var c = at - 1; c <= at + 1; c++) if (c >= 3 && L.length - c >= 3) cuts.push([mine[x], c]);
        }
        if (!cuts.length) break;
        var cut = cuts[Math.floor(rng() * cuts.length)], P = lanes[cut[0]];
        lanes.splice(cut[0], 1, P.slice(0, cut[1]), P.slice(cut[1]));
      }
    }
    throw new Error('no board for ' + n + ' ' + seed);
  }

  // ---- stored levels ----
  // A level is a string of n * n letters: the answer, one letter per cell (a = pair 1),
  // upper case on the two dots of each pair. n comes from the length.
  function encode(b) {
    var s = '', isDot = {};
    b.dots.forEach(function (d) { isDot[d[0]] = 1; isDot[d[1]] = 1; });
    for (var i = 0; i < b.answer.length; i++) {
      var ch = String.fromCharCode(97 + b.answer[i]);
      s += isDot[i] ? ch.toUpperCase() : ch;
    }
    return s;
  }
  // any: allow sizes outside SIZES (the How to play board).
  function decode(s, any) {
    var N = s.length, n = Math.round(Math.sqrt(N));
    if (n * n !== N || !(SIZES[n] || any)) return null;
    var dots = [], answer = [];
    for (var i = 0; i < N; i++) {
      var ch = s.charAt(i), lo = ch.toLowerCase(), p = lo.charCodeAt(0) - 97;
      if (p < 0 || p > 25) return null;
      answer.push(p);
      if (ch !== lo) { (dots[p] = dots[p] || []).push(i); }
    }
    for (i = 0; i < dots.length; i++) if (!dots[i] || dots[i].length !== 2) return null;
    return { n: n, dots: dots, answer: answer };
  }
  // The answer lane of pair p, from its first dot to its second.
  // A lane can touch itself, so this walks every way through the pair's cells until one
  // uses them all (lanes are short: this is quick).
  function answerLane(b, p) {
    var nb = neighbours(b.n), a = b.dots[p][0], z = b.dots[p][1], size = 0, on = {}, out = [a];
    for (var i = 0; i < b.answer.length; i++) if (b.answer[i] === p) size++;
    on[a] = 1;
    function go(cur) {
      if (cur === z) return out.length === size;
      for (var j = 0; j < nb[cur].length; j++) {
        var x = nb[cur][j];
        if (b.answer[x] !== p || on[x]) continue;
        on[x] = 1; out.push(x);
        if (go(x)) return true;
        on[x] = 0; out.pop();
      }
      return false;
    }
    return go(a) ? out : null;
  }

  var LIST = (root && root.DotLanesLevels) || null;
  if (!LIST && typeof require === 'function') {
    try { LIST = require('./dotlanes-levels.js'); } catch (e) { LIST = null; }
  }
  // Bands: the levels of each size, in order. A level id is "L<index>" (0-based in LIST).
  function bands() {
    var out = {};
    (LIST || []).forEach(function (s, i) {
      var n = Math.round(Math.sqrt(s.length));
      (out[n] = out[n] || []).push(i);
    });
    return out;
  }
  function pad(x, w) { x = String(x); while (x.length < w) x = '0' + x; return x; }
  function dateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  var cache = {};
  // id "L12" (a stored level) or "D20261208" (that day's board). Returns
  // { id, n, dots, answer, k, level (index or -1), daily (date key or null) } or null.
  function board(id) {
    id = String(id == null ? '' : id);
    if (cache[id]) return cache[id];
    var m = /^L(\d{1,3})$/.exec(id), d = /^D(\d{8})$/.exec(id), b = null;
    if (m && LIST && +m[1] < LIST.length) {
      b = decode(LIST[+m[1]]);
      if (b) { b.level = +m[1]; b.daily = null; }
    } else if (d) {
      var made = make(DAILY, fnv('D' + d[1]) % 1000000);
      b = { n: made.n, dots: made.dots, answer: made.answer, level: -1, daily: d[1] };
    }
    if (!b) return null;
    b.id = id;
    b.k = b.dots.length;
    cache[id] = b;
    return b;
  }
  function dailyId(date) { return 'D' + dateKey(date); }

  // ---- old saves ----
  // Before v1.58 there were 30 levels a size (150, ids L0-L149); now 10, the hardest 10
  // of those 30. OLD[j] is the old index of level j (pinned in tests against the old list).
  var OLD = [20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 49, 51, 52, 53, 54, 55, 56, 57, 58, 59,
    80, 81, 82, 83, 84, 85, 86, 87, 88, 89, 110, 111, 112, 113, 114, 115, 116, 117, 118, 119,
    140, 141, 142, 143, 144, 145, 146, 147, 148, 149];
  var LEVELS_V = 2;
  function oldId(id) {
    var m = /^L(\d{1,3})$/.exec(String(id == null ? '' : id));
    return m ? OLD.indexOf(+m[1]) : -2;   // new index, -1 gone, -2 not a level id
  }
  // Moves pre-v1.58 progress onto the new level numbers, once (set.lv marks it done).
  // set: og.dotlanes.settings.v1, done: og.dotlanes.done.v1, game: og.dotlanes.v1 (any of
  // them may be null or broken). Solved levels and "last played" keep only levels that are
  // still here; a game on a level that is gone is dropped and its size picked instead.
  // Returns { set, done, game, changed, gone } (gone: the size of a dropped game, else 0).
  function migrate(set, done, game) {
    set = set && typeof set === 'object' && !Array.isArray(set) ? set : {};
    done = done && typeof done === 'object' && !Array.isArray(done) ? done : {};
    var out = { set: set, done: done, game: game, changed: false, gone: 0 };
    if (set.lv === LEVELS_V) return out;
    out.changed = true;
    var nd = {};
    Object.keys(done).forEach(function (k) { var j = oldId(k); if (j >= 0 && done[k]) nd['L' + j] = 1; });
    out.done = nd;
    if (set.last && typeof set.last === 'object') {
      var nl = {};
      Object.keys(set.last).forEach(function (n) { var j = oldId('L' + set.last[n]); if (j >= 0) nl[n] = j; });
      set.last = nl;
    } else delete set.last;
    if (game && typeof game === 'object' && /^L/.test(String(game.id))) {
      var g = oldId(game.id), i = +String(game.id).slice(1);
      if (g >= 0) game.id = 'L' + g;
      else {
        out.game = null;
        if (i < 150) { out.gone = 5 + Math.floor(i / 30); set.size = out.gone; }
      }
    }
    set.lv = LEVELS_V;
    return out;
  }

  // ---- play ----
  // lanes[p]: the cells of pair p's lane as drawn, starting on one of its dots ([] = none).
  // A lane is joined when it ends on the other dot.
  function joined(b, lane, p) {
    if (!lane || lane.length < 2) return false;
    var a = b.dots[p][0], z = b.dots[p][1], s = lane[0], e = lane[lane.length - 1];
    return (s === a && e === z) || (s === z && e === a);
  }
  // Checks a set of lanes is legal: each starts on its dot, steps to side neighbours, uses
  // empty cells or its own other dot (only as the last cell), and no two lanes share a cell.
  function valid(b, lanes) {
    if (!Array.isArray(lanes) || lanes.length !== b.k) return false;
    var N = b.n * b.n, used = new Int8Array(N).fill(-1), dotOf = new Int8Array(N).fill(-1), p, i;
    for (p = 0; p < b.k; p++) { dotOf[b.dots[p][0]] = p; dotOf[b.dots[p][1]] = p; }
    for (p = 0; p < b.k; p++) {
      var L = lanes[p];
      if (!Array.isArray(L)) return false;
      if (!L.length) continue;
      if (dotOf[L[0]] !== p) return false;
      for (i = 0; i < L.length; i++) {
        var x = L[i];
        if (typeof x !== 'number' || x !== (x | 0) || x < 0 || x >= N) return false;
        if (used[x] >= 0) return false;
        if (dotOf[x] >= 0 && dotOf[x] !== p) return false;
        if (i > 0 && dotOf[x] === p && i !== L.length - 1) return false;
        if (i > 0 && !adjacent(b.n, L[i - 1], x)) return false;
        used[x] = p;
      }
    }
    return true;
  }
  // { joined: pairs joined, filled: cells used (dots count), total: n * n, won }
  function progress(b, lanes) {
    var N = b.n * b.n, used = new Uint8Array(N), j = 0, p, i;
    for (p = 0; p < b.k; p++) { used[b.dots[p][0]] = 1; used[b.dots[p][1]] = 1; }
    for (p = 0; p < b.k; p++) {
      var L = lanes[p] || [];
      for (i = 0; i < L.length; i++) used[L[i]] = 1;
      if (joined(b, L, p)) j++;
    }
    var f = 0;
    for (i = 0; i < N; i++) f += used[i];
    return { joined: j, filled: f, total: N, won: j === b.k && f === N };
  }
  function owner(lanes, x) {
    for (var p = 0; p < lanes.length; p++) if (lanes[p].indexOf(x) >= 0) return p;
    return -1;
  }
  // One drag step: pair p's lane (its last cell is the pen) moves to cell x.
  // Back onto the cell before: the lane gets one shorter. Onto an earlier cell of its own lane:
  // cut back to it. Onto an empty cell next to the pen: grow. Onto its other dot: grow and stop.
  // Anything else (another lane, another dot, a cell not beside the pen, a joined lane) is refused.
  // Returns true when the lane changed.
  function step(b, lanes, p, x) {
    var L = lanes[p];
    if (!L.length) return false;
    var at = L.indexOf(x);
    if (at >= 0) {
      if (at === L.length - 1) return false;
      L.length = at + 1;
      return true;
    }
    if (joined(b, L, p)) return false;
    var pen = L[L.length - 1];
    if (!adjacent(b.n, pen, x)) return false;
    var a = b.dots[p][0], z = b.dots[p][1], other = L[0] === a ? z : a;
    var dotOwner = -1;
    for (var q = 0; q < b.k; q++) if (b.dots[q][0] === x || b.dots[q][1] === x) dotOwner = q;
    if (dotOwner >= 0 && (dotOwner !== p || x !== other)) return false;
    if (owner(lanes, x) >= 0) return false;
    L.push(x);
    return true;
  }
  // Pen down on cell x: on a dot, that pair's lane starts again from it; on a lane cell,
  // the lane is cut back to it. Returns the pair being drawn, or -1.
  function grab(b, lanes, x) {
    for (var p = 0; p < b.k; p++) {
      if (b.dots[p][0] === x || b.dots[p][1] === x) {
        var L = lanes[p];
        // The lane starts again from this dot.
        if (L.length && L[0] === x) L.length = 1;
        else lanes[p] = [x];
        return p;
      }
    }
    var o = owner(lanes, x);
    if (o < 0) return -1;
    lanes[o].length = lanes[o].indexOf(x) + 1;
    return o;
  }
  // Moves the pen from its cell toward x, one side step at a time (a fast drag skips
  // cells): the bigger gap first. Stops at the first refused step.
  function drag(b, lanes, p, x) {
    var n = b.n, changed = false, guard = 0;
    while (guard++ < 2 * n) {
      var L = lanes[p], pen = L[L.length - 1];
      if (pen === x || L.indexOf(x) >= 0) { if (step(b, lanes, p, x)) changed = true; break; }
      var pr = (pen / n) | 0, pc = pen % n, xr = (x / n) | 0, xc = x % n, nx;
      if (Math.abs(xr - pr) >= Math.abs(xc - pc)) nx = pen + (xr > pr ? n : -n);
      else nx = pen + (xc > pc ? 1 : -1);
      if (!step(b, lanes, p, nx)) break;
      changed = true;
      if (joined(b, lanes[p], p)) break;
    }
    return changed;
  }
  // Hint: one pair whose drawn lane is not its answer lane gets the answer lane.
  // Other lanes in its way are cut back to before the first shared cell.
  // Returns the pair, or -1 when every lane is already right.
  function hint(b, lanes, pick) {
    var wrong = [];
    for (var p = 0; p < b.k; p++) {
      var A = answerLane(b, p), L = lanes[p];
      var same = L.length === A.length && (L.every(function (x, i) { return x === A[i]; }) ||
        L.every(function (x, i) { return x === A[A.length - 1 - i]; }));
      if (!same) wrong.push(p);
    }
    if (!wrong.length) return -1;
    var q = wrong[pick == null ? 0 : pick % wrong.length], lane = answerLane(b, q), on = {};
    lane.forEach(function (x) { on[x] = 1; });
    for (p = 0; p < b.k; p++) {
      if (p === q) continue;
      var M = lanes[p];
      for (var i = 0; i < M.length; i++) if (on[M[i]]) { M.length = i; break; }
    }
    lanes[q] = lane;
    return q;
  }
  function emptyLanes(b) { var out = []; for (var p = 0; p < b.k; p++) out.push([]); return out; }

  // How to play: a solved 4 x 4 board (pairs 1-3).
  var EXAMPLE = 'AaaaBbbacCbAcCbB';

  var DotLanes = {
    SIZES: SIZES, DAILY: DAILY, EXAMPLE: EXAMPLE,
    mulberry32: mulberry32, fnv: fnv, neighbours: neighbours, adjacent: adjacent,
    solve: solve, cover: cover, make: make, encode: encode, decode: decode, answerLane: answerLane,
    levels: function () { return LIST || []; }, bands: bands, board: board, dateKey: dateKey, dailyId: dailyId,
    OLD: OLD, LEVELS_V: LEVELS_V, migrate: migrate,
    joined: joined, valid: valid, progress: progress, owner: owner, step: step, grab: grab, drag: drag,
    hint: hint, emptyLanes: emptyLanes
  };
  if (typeof module === 'object' && module.exports) module.exports = DotLanes;
  else root.DotLanes = DotLanes;
})(this);
