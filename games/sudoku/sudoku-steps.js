// Sudoku stepper (v1.244.0 Learn). Pure logic, no DOM: loaded by the page (window.SudokuSteps) and by tests and
// tools/sudoku-tutorial/build.js. It finds the next human solving move and RETURNS it, it never guesses:
//   Steps.next(g, c, opts) -> { trick, digit, cells, area, place: [cell, digit] | null, clear: [[cell, mask], ...] } or null
// g: 81 digits (0 = empty), c: 81 candidate masks (bit d = digit d may go there; 0 on a filled cell).
// The tricks of tools/sudoku-lists/grader.js are copied here with the same search order, so Steps.grade gives the
// grader's grades on the lists (tests/logic-sudoku-learn.test.js). grader.js itself stays as it is.
(function (root) {
  'use strict';
  var S = {};

  // ---- tables (as in grader.js) ----
  var UNITS = [];              // rows 0-8, cols 9-17, boxes 18-26
  var r, c, b, k, i, j;
  for (r = 0; r < 9; r++) { var u = []; for (c = 0; c < 9; c++) u.push(r * 9 + c); UNITS.push(u); }
  for (c = 0; c < 9; c++) { u = []; for (r = 0; r < 9; r++) u.push(r * 9 + c); UNITS.push(u); }
  for (b = 0; b < 9; b++) {
    u = [];
    for (k = 0; k < 9; k++) u.push((((b / 3) | 0) * 3 + ((k / 3) | 0)) * 9 + (b % 3) * 3 + (k % 3));
    UNITS.push(u);
  }
  var ROW = [], COL = [], BOX = [], PEERS = [], SEES = [];
  for (i = 0; i < 81; i++) { ROW[i] = (i / 9) | 0; COL[i] = i % 9; BOX[i] = ((ROW[i] / 3) | 0) * 3 + ((COL[i] / 3) | 0); }
  for (i = 0; i < 81; i++) {
    PEERS[i] = []; SEES[i] = new Uint8Array(81);
    for (j = 0; j < 81; j++) if (j !== i && (ROW[i] === ROW[j] || COL[i] === COL[j] || BOX[i] === BOX[j])) { PEERS[i].push(j); SEES[i][j] = 1; }
  }
  var POP = new Uint8Array(1024);
  for (i = 1; i < 1024; i++) POP[i] = POP[i >> 1] + (i & 1);
  function lowDigit(m) { for (var d = 1; d <= 9; d++) if (m & (1 << d)) return d; return 0; }
  function digitsOf(m) { var a = []; for (var d = 1; d <= 9; d++) if (m & (1 << d)) a.push(d); return a; }
  function combos(arr, n, out, start, acc) {
    if (acc.length === n) { out.push(acc.slice()); return; }
    for (var x = start; x < arr.length; x++) { acc.push(arr[x]); combos(arr, n, out, x + 1, acc); acc.pop(); }
  }
  function combs(arr, n) { var out = []; if (arr.length >= n) combos(arr, n, out, 0, []); return out; }
  // The Phistomefel sets: the 16 corner cells (2 x 2 in each corner) and the 16-cell ring round the middle box.
  var CORNERS = [], RING = [];
  for (i = 0; i < 81; i++) {
    var rr = ROW[i], cc = COL[i], edgeR = rr < 2 || rr > 6, edgeC = cc < 2 || cc > 6;
    if (edgeR && edgeC) CORNERS.push(i);
    if (rr >= 2 && rr <= 6 && cc >= 2 && cc <= 6 && !(rr >= 3 && rr <= 5 && cc >= 3 && cc <= 5)) RING.push(i);
  }

  // ---- a position ----
  // Candidates from the digits on the board only (the player's notes are never read).
  function fresh(values) {
    var g = new Uint8Array(81), cm = new Uint16Array(81);
    for (var x = 0; x < 81; x++) cm[x] = 0x3FE;
    for (x = 0; x < 81; x++) if (values[x]) place(g, cm, x, values[x]);
    return { g: g, c: cm };
  }
  function place(g, cm, x, d) {
    g[x] = d; cm[x] = 0;
    var p = PEERS[x], bit = ~(1 << d);
    for (var q = 0; q < p.length; q++) cm[p[q]] &= bit;
  }
  // Apply a move (changes g and c). Returns true if anything changed.
  function apply(g, cm, mv) {
    var hit = false;
    if (mv.place) { place(g, cm, mv.place[0], mv.place[1]); hit = true; }
    (mv.clear || []).forEach(function (e) { if (!g[e[0]] && (cm[e[0]] & e[1])) { cm[e[0]] &= ~e[1]; hit = true; } });
    return hit;
  }
  function where(g, cm, uu, d) {
    var out = [], bit = 1 << d, cells = UNITS[uu];
    for (var q = 0; q < 9; q++) if (cm[cells[q]] & bit) out.push(cells[q]);
    return out;
  }
  // Clears are gathered in a map, then listed in cell order.
  function Clr() { this.m = {}; this.n = 0; }
  Clr.prototype.add = function (g, cm, x, mask) {
    var hit = !g[x] && (cm[x] & mask) ? cm[x] & mask : 0;
    if (!hit) return false;
    if (!this.m[x]) this.n++;
    this.m[x] = (this.m[x] || 0) | hit;
    return true;
  };
  Clr.prototype.list = function () {
    var m = this.m;
    return Object.keys(m).map(Number).sort(function (a, z) { return a - z; }).map(function (x) { return [x, m[x]]; });
  };
  function mvClear(trick, d, cells, area, cl, extra) {
    var mv = { trick: trick, digit: d, cells: cells.slice(), area: area || [], place: null, clear: cl.list() };
    if (extra) Object.keys(extra).forEach(function (key) { mv[key] = extra[key]; });
    return mv;
  }
  function mvPlace(trick, x, d, cells, area) {
    return { trick: trick, digit: d, cells: cells || [x], area: area || [], place: [x, d], clear: [] };
  }
  // cells (not skipped) that see every cell of list and still have bit
  function commonClr(g, cm, list, bit, skip, cl) {
    for (var x = 0; x < 81; x++) {
      if (g[x] || !(cm[x] & bit) || skip.indexOf(x) >= 0) continue;
      var all = true;
      for (var q = 0; q < list.length; q++) if (!SEES[list[q]][x]) { all = false; break; }
      if (all) cl.add(g, cm, x, bit);
    }
    return cl.n > 0;
  }

  var T = {};

  // ---- singles ----
  T.lastCell = function (g, cm) {     // a row, column or box with one gap
    for (var uu = 0; uu < 27; uu++) {
      var gap = -1, n = 0, have = 0, cells = UNITS[uu];
      for (var q = 0; q < 9; q++) { if (g[cells[q]]) have |= 1 << g[cells[q]]; else { n++; gap = cells[q]; } }
      if (n === 1) { var d = lowDigit(~have & 0x3FE); if (d && (cm[gap] & (1 << d))) return mvPlace('lastCell', gap, d, [gap], [uu]); }
    }
    return null;
  };
  T.nakedSingle = function (g, cm) {
    for (var x = 0; x < 81; x++) if (!g[x] && POP[cm[x]] === 1) return mvPlace('nakedSingle', x, lowDigit(cm[x]), [x], [ROW[x], 9 + COL[x], 18 + BOX[x]]);
    return null;
  };
  function hidden(g, cm, from, to, name) {
    for (var uu = from; uu < to; uu++) for (var d = 1; d <= 9; d++) {
      var w = where(g, cm, uu, d);
      if (w.length === 1) return mvPlace(name, w[0], d, [w[0]], [uu]);
    }
    return null;
  }
  T.boxSingle = function (g, cm) { return hidden(g, cm, 18, 27, 'boxSingle'); };
  T.hiddenSingle = function (g, cm) { return hidden(g, cm, 0, 27, 'hiddenSingle'); };

  // ---- locked candidates: pointing (box -> line) and claiming (line -> box). from/to pick the base units. ----
  function locked(g, cm, from, to, name) {
    for (var uu = from; uu < to; uu++) for (var d = 1; d <= 9; d++) {
      var w = where(g, cm, uu, d);
      if (w.length < 2) continue;
      var bit = 1 << d, targets = [];
      if (uu >= 18) {
        if (w.every(function (x) { return ROW[x] === ROW[w[0]]; })) targets.push(ROW[w[0]]);
        if (w.every(function (x) { return COL[x] === COL[w[0]]; })) targets.push(9 + COL[w[0]]);
      } else if (w.every(function (x) { return BOX[x] === BOX[w[0]]; })) targets.push(18 + BOX[w[0]]);
      var cl = new Clr();
      for (var t = 0; t < targets.length; t++) {
        var cells = UNITS[targets[t]];
        for (var q = 0; q < 9; q++) if (w.indexOf(cells[q]) < 0) cl.add(g, cm, cells[q], bit);
      }
      if (cl.n) return mvClear(name || (uu >= 18 ? 'pointing' : 'claiming'), d, w, [uu].concat(targets), cl);
    }
    return null;
  }
  T.lockedCandidates = function (g, cm) { return locked(g, cm, 0, 27, ''); };
  T.pointing = function (g, cm) { return locked(g, cm, 18, 27, 'pointing'); };
  T.claiming = function (g, cm) { return locked(g, cm, 0, 18, 'claiming'); };

  // ---- subsets ----
  var SUB = ['', '', 'Pair', 'Triple', 'Quad'];
  function nakedSubset(g, cm, n) {
    for (var uu = 0; uu < 27; uu++) {
      var empty = UNITS[uu].filter(function (x) { return !g[x] && POP[cm[x]] <= n; });
      var cs = combs(empty, n);
      for (var q = 0; q < cs.length; q++) {
        var m = 0, t;
        for (t = 0; t < n; t++) m |= cm[cs[q][t]];
        if (POP[m] !== n) continue;
        var cl = new Clr();
        for (t = 0; t < 9; t++) { var x = UNITS[uu][t]; if (cs[q].indexOf(x) < 0) cl.add(g, cm, x, m); }
        if (cl.n) return mvClear('naked' + SUB[n], 0, cs[q], [uu], cl, { digits: digitsOf(m) });
      }
    }
    return null;
  }
  function hiddenSubset(g, cm, n) {
    for (var uu = 0; uu < 27; uu++) {
      var digits = [], pos = {};
      for (var d = 1; d <= 9; d++) {
        var w = where(g, cm, uu, d);
        if (w.length >= 1 && w.length <= n) { digits.push(d); pos[d] = w; }
      }
      var cs = combs(digits, n);
      for (var q = 0; q < cs.length; q++) {
        var cells = [], mask = 0, t;
        for (t = 0; t < n; t++) {
          mask |= 1 << cs[q][t];
          pos[cs[q][t]].forEach(function (x) { if (cells.indexOf(x) < 0) cells.push(x); });
        }
        if (cells.length !== n) continue;
        var cl = new Clr();
        for (t = 0; t < n; t++) cl.add(g, cm, cells[t], ~mask & 0x3FE);
        if (cl.n) return mvClear('hidden' + SUB[n], 0, cells.sort(function (a, z) { return a - z; }), [uu], cl, { digits: cs[q].slice() });
      }
    }
    return null;
  }
  T.nakedPair = function (g, cm) { return nakedSubset(g, cm, 2); };
  T.nakedTriple = function (g, cm) { return nakedSubset(g, cm, 3); };
  T.nakedQuad = function (g, cm) { return nakedSubset(g, cm, 4); };
  T.hiddenPair = function (g, cm) { return hiddenSubset(g, cm, 2); };
  T.hiddenTriple = function (g, cm) { return hiddenSubset(g, cm, 3); };
  T.hiddenQuad = function (g, cm) { return hiddenSubset(g, cm, 4); };

  // ---- basic fish: 2 X-Wing, 3 Swordfish, 4 Jellyfish (rows, then columns, as base) ----
  var FISH = ['', '', 'xWing', 'swordfish', 'jellyfish'];
  function fish(g, cm, n) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d;
      for (var base = 0; base < 2; base++) {
        var lines = [], masks = {}, l, t;
        for (l = 0; l < 9; l++) {
          var w = where(g, cm, base * 9 + l, d), m = 0;
          for (t = 0; t < w.length; t++) m |= 1 << (base ? ROW[w[t]] : COL[w[t]]);
          if (w.length >= 2 && w.length <= n) { lines.push(l); masks[l] = m; }
        }
        var cs = combs(lines, n);
        for (var q = 0; q < cs.length; q++) {
          var cover = 0;
          for (t = 0; t < n; t++) cover |= masks[cs[q][t]];
          if (POP[cover] !== n) continue;
          var cl = new Clr(), area = [];
          for (var x = 0; x < 9; x++) {
            if (!(cover & (1 << x))) continue;
            area.push((1 - base) * 9 + x);
            var cells = UNITS[(1 - base) * 9 + x];
            for (t = 0; t < 9; t++) {
              var line = base ? COL[cells[t]] : ROW[cells[t]];
              if (cs[q].indexOf(line) < 0) cl.add(g, cm, cells[t], bit);
            }
          }
          if (cl.n) {
            var pat = [];
            cs[q].forEach(function (ln) { pat = pat.concat(where(g, cm, base * 9 + ln, d)); });
            return mvClear(FISH[n], d, pat.sort(function (a, z) { return a - z; }), cs[q].map(function (ln) { return base * 9 + ln; }).concat(area), cl, { base: base ? 'col' : 'row' });
          }
        }
      }
    }
    return null;
  }
  T.xWing = function (g, cm) { return fish(g, cm, 2); };
  T.swordfish = function (g, cm) { return fish(g, cm, 3); };
  T.jellyfish = function (g, cm) { return fish(g, cm, 4); };

  // ---- wings ----
  // all: list every one (the XY-Wing finder in play, sudoku-xy.js) instead of the first.
  T.xyWing = function (g, cm, all) {
    var out = [];
    for (var p = 0; p < 81; p++) {
      if (g[p] || POP[cm[p]] !== 2) continue;
      var peers = PEERS[p].filter(function (x) { return !g[x] && POP[cm[x]] === 2 && POP[cm[x] & cm[p]] === 1; });
      for (var a = 0; a < peers.length; a++) for (var b2 = a + 1; b2 < peers.length; b2++) {
        var A = cm[peers[a]], B = cm[peers[b2]];
        if ((A & cm[p]) === (B & cm[p])) continue;
        var z = A & B & ~cm[p];
        if (POP[z] !== 1) continue;
        var cl = new Clr();
        if (!commonClr(g, cm, [peers[a], peers[b2]], z, [p], cl)) continue;
        var mv = mvClear('xyWing', lowDigit(z), [p, peers[a], peers[b2]], [], cl, { pivot: p });
        if (!all) return mv;
        out.push(mv);
      }
    }
    return all ? out : null;
  };
  T.xyzWing = function (g, cm) {
    for (var p = 0; p < 81; p++) {
      if (g[p] || POP[cm[p]] !== 3) continue;
      var P = cm[p];
      var peers = PEERS[p].filter(function (x) { return !g[x] && POP[cm[x]] === 2 && (cm[x] & ~P) === 0; });
      for (var a = 0; a < peers.length; a++) for (var b2 = a + 1; b2 < peers.length; b2++) {
        var A = cm[peers[a]], B = cm[peers[b2]];
        if (A === B) continue;
        var z = A & B;
        if (POP[z] !== 1) continue;
        var cl = new Clr();
        if (commonClr(g, cm, [p, peers[a], peers[b2]], z, [], cl)) return mvClear('xyzWing', lowDigit(z), [p, peers[a], peers[b2]], [], cl, { pivot: p });
      }
    }
    return null;
  };

  // ---- one-digit links ----
  function strongLinks(g, cm, d) {
    var adj = {};
    for (var uu = 0; uu < 27; uu++) {
      var w = where(g, cm, uu, d);
      if (w.length !== 2) continue;
      (adj[w[0]] = adj[w[0]] || []).push(w[1]);
      (adj[w[1]] = adj[w[1]] || []).push(w[0]);
    }
    return adj;
  }
  // X-chain as in grader.js: strong, weak, strong ... ; maxStrong 2 is the Turbot fish family.
  function xChain(g, cm, minStrong, maxStrong, name) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d, adj = strongLinks(g, cm, d), cells = [];
      for (var x = 0; x < 81; x++) if (cm[x] & bit) cells.push(x);
      for (var si = 0; si < cells.length; si++) {
        var A = cells[si];
        if (!adj[A]) continue;
        var frontier = adj[A].map(function (y) { return { cell: y, n: 1, path: [A, y] }; });
        while (frontier.length) {
          var next = [];
          for (var f = 0; f < frontier.length; f++) {
            var st = frontier[f];
            if (st.n >= minStrong && st.cell !== A) {
              var cl = new Clr();
              if (commonClr(g, cm, [A, st.cell], bit, st.path, cl)) return mvClear(name, d, st.path, [], cl, { chain: st.path.slice() });
            }
            if (st.n >= maxStrong) continue;
            for (var q = 0; q < cells.length; q++) {
              var C = cells[q];
              if (!SEES[st.cell][C] || st.path.indexOf(C) >= 0 || !adj[C]) continue;
              for (var e = 0; e < adj[C].length; e++) {
                var D = adj[C][e];
                if (st.path.indexOf(D) >= 0) continue;
                next.push({ cell: D, n: st.n + 1, path: st.path.concat([C, D]) });
              }
            }
          }
          frontier = next;
          if (frontier.length > 4000) frontier.length = 4000;   // shortcut: cap search width (as grader.js)
        }
      }
    }
    return null;
  }
  T.turbotFish = function (g, cm) { return xChain(g, cm, 2, 2, 'turbot'); };
  T.turbot = T.turbotFish;
  T.xChain = function (g, cm) { return xChain(g, cm, 3, 6, 'xChain'); };

  // Two lines (rows, or columns) with the digit in just two spots each, one spot shared by line: the free ends.
  // all: list every one (the Skyscraper finder in play, sudoku-sky.js). A line with the digit already placed is no link
  // (the player's notes can keep a stale note; the solver's never do).
  T.skyscraper = function (g, cm, all) {
    var out = [];
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d;
      for (var base = 0; base < 2; base++) {
        var ls = [];
        for (var l = 0; l < 9; l++) {
          var w = where(g, cm, base * 9 + l, d);
          if (w.length === 2 && !UNITS[base * 9 + l].some(function (x) { return g[x] === d; })) ls.push(w);
        }
        for (var a = 0; a < ls.length; a++) for (var z = a + 1; z < ls.length; z++) {
          var pos = function (x) { return base ? ROW[x] : COL[x]; };
          var A = ls[a], B = ls[z];
          for (var ia = 0; ia < 2; ia++) for (var ib = 0; ib < 2; ib++) {
            if (pos(A[ia]) !== pos(B[ib]) || pos(A[1 - ia]) === pos(B[1 - ib])) continue;
            var f1 = A[1 - ia], f2 = B[1 - ib], cl = new Clr();
            if (commonClr(g, cm, [f1, f2], bit, A.concat(B), cl)) {
              var mv = mvClear('skyscraper', d, [A[ia], f1, B[ib], f2].sort(function (p, q) { return p - q; }),
                [base * 9 + (base ? COL[A[0]] : ROW[A[0]]), base * 9 + (base ? COL[B[0]] : ROW[B[0]])], cl, { ends: [f1, f2], base: base ? 'col' : 'row' });
              if (!all) return mv;
              out.push(mv);
            }
          }
        }
      }
    }
    return all ? out : null;
  };
  // A row pair and a column pair joined in one box: the far ends' common cells lose the digit.
  T.kite = function (g, cm) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d, rows = [], cols = [], l;
      for (l = 0; l < 9; l++) { var w = where(g, cm, l, d); if (w.length === 2) rows.push(w); w = where(g, cm, 9 + l, d); if (w.length === 2) cols.push(w); }
      for (var a = 0; a < rows.length; a++) for (var z = 0; z < cols.length; z++) {
        var R = rows[a], C = cols[z];
        if (R.some(function (x) { return C.indexOf(x) >= 0; })) continue;
        for (var ir = 0; ir < 2; ir++) for (var ic = 0; ic < 2; ic++) {
          if (BOX[R[ir]] !== BOX[C[ic]] || BOX[R[1 - ir]] === BOX[R[ir]] || BOX[C[1 - ic]] === BOX[C[ic]]) continue;
          var e1 = R[1 - ir], e2 = C[1 - ic], cl = new Clr();
          if (commonClr(g, cm, [e1, e2], bit, R.concat(C), cl)) {
            return mvClear('kite', d, [R[ir], e1, C[ic], e2], [ROW[R[0]], 9 + COL[C[0]], 18 + BOX[R[ir]]], cl, { ends: [e1, e2] });
          }
        }
      }
    }
    return null;
  };

  // Simple coloring, as grader.js: a color wrap (two cells of one color see each other) or a trap.
  T.simpleColoring = function (g, cm) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d, adj = strongLinks(g, cm, d), color = {};
      for (var start in adj) {
        if (color[start] !== undefined) continue;
        var comp = [+start], stack = [+start];
        color[start] = 0;
        while (stack.length) {
          var x = stack.pop();
          adj[x].forEach(function (y) {
            if (color[y] === undefined) { color[y] = 1 - color[x]; comp.push(y); stack.push(y); }
          });
        }
        if (comp.length < 3) continue;
        var cols = { a: comp.filter(function (zz) { return color[zz] === 0; }), b: comp.filter(function (zz) { return color[zz] === 1; }) };
        for (var col = 0; col < 2; col++) {
          var same = col ? cols.b : cols.a, clash = false;
          for (var a = 0; a < same.length && !clash; a++)
            for (var b2 = a + 1; b2 < same.length; b2++) if (SEES[same[a]][same[b2]]) { clash = true; break; }
          if (clash) {
            var cw = new Clr();
            same.forEach(function (zz) { cw.add(g, cm, zz, bit); });
            return mvClear('simpleColoring', d, comp, [], cw, { colors: [cols.a, cols.b], wrap: col });
          }
        }
        var cl = new Clr();
        for (var y2 = 0; y2 < 81; y2++) {
          if (!(cm[y2] & bit) || comp.indexOf(y2) >= 0) continue;
          var see0 = false, see1 = false;
          for (var q = 0; q < comp.length; q++) if (SEES[y2][comp[q]]) { if (color[comp[q]]) see1 = true; else see0 = true; }
          if (see0 && see1) cl.add(g, cm, y2, bit);
        }
        if (cl.n) return mvClear('simpleColoring', d, comp, [], cl, { colors: [cols.a, cols.b] });
      }
    }
    return null;
  };

  // XY-chain, as grader.js: a chain of two-note cells; the end digit leaves cells seeing both ends.
  T.xyChain = function (g, cm) {
    var bv = [];
    for (var x = 0; x < 81; x++) if (!g[x] && POP[cm[x]] === 2) bv.push(x);
    for (var a = 0; a < bv.length; a++) {
      var A = bv[a];
      for (var zd = 1; zd <= 9; zd++) {
        var z = 1 << zd;
        if (!(cm[A] & z)) continue;
        var frontier = [{ cell: A, on: cm[A] & ~z, path: [A] }];
        for (var depth = 0; depth < 8 && frontier.length; depth++) {
          var next = [];
          for (var f = 0; f < frontier.length; f++) {
            var st = frontier[f];
            for (var q = 0; q < bv.length; q++) {
              var C = bv[q];
              if (!SEES[st.cell][C] || !(cm[C] & st.on) || st.path.indexOf(C) >= 0) continue;
              var on = cm[C] & ~st.on, path = st.path.concat([C]);
              if (on === z && path.length >= 4) {
                var cl = new Clr();
                if (commonClr(g, cm, [A, C], z, path, cl)) return mvClear('xyChain', zd, path, [], cl, { chain: path.slice() });
              }
              next.push({ cell: C, on: on, path: path });
            }
          }
          frontier = next.length > 4000 ? next.slice(0, 4000) : next;  // shortcut: width cap (as grader.js)
        }
      }
    }
    return null;
  };

  // W-Wing: two cells with the same two notes x y, joined by a two-spot line on x: y leaves cells seeing both.
  T.wWing = function (g, cm) {
    var bv = [];
    for (var x = 0; x < 81; x++) if (!g[x] && POP[cm[x]] === 2) bv.push(x);
    for (var a = 0; a < bv.length; a++) for (var z = a + 1; z < bv.length; z++) {
      var P = bv[a], Q = bv[z];
      if (cm[P] !== cm[Q] || SEES[P][Q]) continue;
      var ds = digitsOf(cm[P]);
      for (var t = 0; t < 2; t++) {
        var xd = ds[t], yd = ds[1 - t];
        for (var uu = 0; uu < 27; uu++) {
          var w = where(g, cm, uu, xd);
          if (w.length !== 2 || w.indexOf(P) >= 0 || w.indexOf(Q) >= 0) continue;
          var ok = (SEES[w[0]][P] && SEES[w[1]][Q]) || (SEES[w[1]][P] && SEES[w[0]][Q]);
          if (!ok) continue;
          var cl = new Clr();
          if (commonClr(g, cm, [P, Q], 1 << yd, [P, Q], cl)) return mvClear('wWing', yd, [P, Q, w[0], w[1]], [uu], cl, { link: xd, ends: [P, Q], digits: ds.slice() });
        }
      }
    }
    return null;
  };

  // Empty rectangle: in a box the digit's spots sit on one row R and one column C (an L or a cross). A two-spot
  // column X with one end on row R: the cell on column C and the other end's row loses the digit (and rows <-> columns).
  T.emptyRect = function (g, cm) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d;
      for (var bx = 0; bx < 9; bx++) {
        var w = where(g, cm, 18 + bx, d);
        if (w.length < 2) continue;
        if (w.every(function (x) { return ROW[x] === ROW[w[0]]; }) || w.every(function (x) { return COL[x] === COL[w[0]]; })) continue;
        var br = ((bx / 3) | 0) * 3, bc = (bx % 3) * 3;
        for (var R = br; R < br + 3; R++) for (var C = bc; C < bc + 3; C++) {
          if (!w.every(function (x) { return ROW[x] === R || COL[x] === C; })) continue;
          for (var X = 0; X < 9; X++) {
            // a column X outside the box with two spots, one on row R
            if (X < bc || X >= bc + 3) {
              var cw = where(g, cm, 9 + X, d);
              if (cw.length === 2) for (var e = 0; e < 2; e++) {
                var q = ROW[cw[1 - e]];
                if (ROW[cw[e]] !== R || (q >= br && q < br + 3)) continue;
                var tgt = q * 9 + C, cl = new Clr();
                if (cl.add(g, cm, tgt, bit)) return mvClear('emptyRect', d, w.concat(cw), [18 + bx, 9 + X], cl, { box: bx, line: 'col', link: cw.slice() });
              }
            }
            // a row X outside the box with two spots, one on column C
            if (X < br || X >= br + 3) {
              var rw = where(g, cm, X, d);
              if (rw.length === 2) for (var e2 = 0; e2 < 2; e2++) {
                var q2 = COL[rw[1 - e2]];
                if (COL[rw[e2]] !== C || (q2 >= bc && q2 < bc + 3)) continue;
                var tg2 = R * 9 + q2, cl2 = new Clr();
                if (cl2.add(g, cm, tg2, bit)) return mvClear('emptyRect', d, w.concat(rw), [18 + bx, X], cl2, { box: bx, line: 'row', link: rw.slice() });
              }
            }
          }
        }
      }
    }
    return null;
  };

  // Unique rectangle, type 1: four empty cells on two rows, two columns and two boxes; three hold just a b, so the
  // fourth cannot be a or b (else the puzzle would have two answers). Our puzzles have one answer.
  T.uniqueRect = function (g, cm) {
    for (var r1 = 0; r1 < 9; r1++) for (var r2 = r1 + 1; r2 < 9; r2++) for (var c1 = 0; c1 < 9; c1++) for (var c2 = c1 + 1; c2 < 9; c2++) {
      var sameBand = ((r1 / 3) | 0) === ((r2 / 3) | 0), sameStack = ((c1 / 3) | 0) === ((c2 / 3) | 0);
      if (sameBand === sameStack) continue;   // must span exactly two boxes
      var four = [r1 * 9 + c1, r1 * 9 + c2, r2 * 9 + c1, r2 * 9 + c2];
      if (four.some(function (x) { return g[x]; })) continue;
      for (var o = 0; o < 4; o++) {
        var rest = four.filter(function (x, n) { return n !== o; }), m = cm[rest[0]];
        if (POP[m] !== 2 || cm[rest[1]] !== m || cm[rest[2]] !== m) continue;
        var odd = four[o];
        if ((cm[odd] & m) !== m || POP[cm[odd]] <= 2) continue;
        var cl = new Clr();
        cl.add(g, cm, odd, m);
        return mvClear('uniqueRect', 0, four, [], cl, { digits: digitsOf(m), odd: odd });
      }
    }
    return null;
  };

  // Phistomefel ring: the 16 corner cells hold the same digits, same counts, as the 16-cell ring. When one side
  // already holds as many of a digit as the other side can still reach, every open spot on that side is the digit.
  function tally(g, cm, set, d) {
    var have = 0, open = [];
    set.forEach(function (x) { if (g[x] === d) have++; else if (!g[x] && (cm[x] & (1 << d))) open.push(x); });
    return { have: have, open: open };
  }
  T.ring = function (g, cm) {
    for (var d = 1; d <= 9; d++) {
      var A = tally(g, cm, CORNERS, d), B = tally(g, cm, RING, d);
      var mv = null;
      if (B.open.length && A.have >= B.have + B.open.length) { mv = mvPlace('ring', B.open[0], d, B.open.slice(), []); mv.side = 'ring'; }
      else if (A.open.length && B.have >= A.have + A.open.length) { mv = mvPlace('ring', A.open[0], d, A.open.slice(), []); mv.side = 'corners'; }
      if (mv) { mv.tally = [A.have, B.have]; return mv; }
    }
    return null;
  };
  // Per digit 1-9: [in the corners, in the ring] (the strip under the board).
  S.ringTally = function (values) {
    var out = [];
    for (var d = 1; d <= 9; d++) {
      var a = 0, z = 0;
      CORNERS.forEach(function (x) { if (values[x] === d) a++; });
      RING.forEach(function (x) { if (values[x] === d) z++; });
      out.push([a, z]);
    }
    return out;
  };

  // ---- trick list, in the order Learn teaches them (easiest first). lesson: the lesson id that teaches it. ----
  var ORDER = [
    ['lastCell', 'Last empty cell', 'last-cell'], ['boxSingle', 'Hidden single in a box', 'scanning'],
    ['nakedSingle', 'Naked single', 'naked-single'], ['hiddenSingle', 'Hidden single', 'hidden-single'],
    ['pointing', 'Pointing', 'pointing'], ['claiming', 'Claiming', 'claiming'],
    ['nakedPair', 'Naked pair', 'naked-pair'], ['hiddenPair', 'Hidden pair', 'hidden-pair'],
    ['nakedTriple', 'Naked triple', 'naked-triple'], ['hiddenTriple', 'Hidden triple', 'hidden-triple'],
    ['nakedQuad', 'Naked quad', 'quads'], ['hiddenQuad', 'Hidden quad', 'quads'],
    ['xWing', 'X-Wing', 'x-wing'], ['skyscraper', 'Skyscraper', 'skyscraper'], ['kite', '2-String Kite', 'kite'],
    ['turbot', 'Turbot fish', 'turbot'], ['swordfish', 'Swordfish', 'swordfish'], ['xyWing', 'XY-Wing', 'xy-wing'],
    ['xyzWing', 'XYZ-Wing', 'xyz-wing'], ['jellyfish', 'Jellyfish', 'jellyfish'],
    ['simpleColoring', 'Simple coloring', 'coloring'], ['wWing', 'W-Wing', 'w-wing'], ['emptyRect', 'Empty rectangle', 'empty-rect'],
    ['xChain', 'X-Chain', 'x-chain'], ['xyChain', 'XY-Chain', 'xy-chain'], ['uniqueRect', 'Unique rectangle', 'unique-rect'],
    ['ring', 'Phistomefel ring', 'ring']
  ];
  S.ORDER = ORDER.map(function (o) { return o[0]; });
  S.NAMES = {}; S.LESSON = {};
  ORDER.forEach(function (o) { S.NAMES[o[0]] = o[1]; S.LESSON[o[0]] = o[2]; });

  // The next move: the first trick in opts.order (default ORDER) that moves. opts.only: a list of tricks to try.
  S.next = function (g, cm, opts) {
    var list = (opts && (opts.only || opts.order)) || S.ORDER;
    for (var t = 0; t < list.length; t++) {
      var mv = T[list[t]](g, cm);
      if (mv) return mv;
    }
    return null;
  };
  S.find = function (trick, g, cm) { return T[trick] ? T[trick](g, cm) : null; };

  // ---- the grader's tricks in the grader's order: Steps.grade(puzzle) gives grader.js's { level, counts, solved } ----
  var GRADER = [
    ['nakedSingle', 1], ['hiddenSingle', 1], ['lockedCandidates', 2], ['nakedPair', 2], ['hiddenPair', 2],
    ['nakedTriple', 3], ['hiddenTriple', 3], ['xWing', 3], ['turbotFish', 3], ['xyWing', 3], ['nakedQuad', 3], ['hiddenQuad', 3],
    ['swordfish', 4], ['xyzWing', 4], ['simpleColoring', 4], ['jellyfish', 4], ['xChain', 5], ['xyChain', 5]
  ];
  S.GRADER = GRADER;
  S.grade = function (puzzle) {
    var st = fresh(puzzle), level = 1, counts = {};
    for (;;) {
      var empty = 0;
      for (var x = 0; x < 81; x++) if (!st.g[x]) empty++;
      if (!empty) break;
      var moved = false;
      for (var t = 0; t < GRADER.length; t++) {
        var mv = T[GRADER[t][0]](st.g, st.c);
        if (!mv) continue;
        apply(st.g, st.c, mv);
        counts[GRADER[t][0]] = (counts[GRADER[t][0]] || 0) + 1;
        if (GRADER[t][1] > level) level = GRADER[t][1];
        moved = true;
        break;
      }
      if (!moved) return { level: 6, solved: false, counts: counts };
    }
    return { level: level, solved: true, counts: counts };
  };

  // Walk a puzzle with the Learn order. Calls each(g, c, mv) before each move; returns { solved, steps }.
  S.walk = function (puzzle, each, opts) {
    var st = fresh(puzzle), steps = 0;
    for (;;) {
      var mv = S.next(st.g, st.c, opts);
      if (!mv) break;
      if (each && each(st.g, st.c, mv) === false) break;
      apply(st.g, st.c, mv); steps++;
    }
    var solved = true;
    for (var x = 0; x < 81; x++) if (!st.g[x]) solved = false;
    return { solved: solved, steps: steps, g: st.g, c: st.c };
  };

  // ---- notes as text: 81 cells x 2 base-32 chars (a 9-bit mask, bit 0 = digit 1) ----
  var B32 = '0123456789abcdefghijklmnopqrstuv';
  S.packNotes = function (cm) {
    var s = '';
    for (var x = 0; x < 81; x++) { var m = (cm[x] >> 1) & 511; s += B32[m >> 5] + B32[m & 31]; }
    return s;
  };
  S.unpackNotes = function (s) {
    var cm = new Uint16Array(81);
    for (var x = 0; x < 81; x++) cm[x] = ((B32.indexOf(s[2 * x]) << 5) | B32.indexOf(s[2 * x + 1])) << 1;
    return cm;
  };
  S.digits = function (s) { var a = new Uint8Array(81); for (var x = 0; x < 81; x++) a[x] = +s[x] || 0; return a; };

  // The player's notes as the tricks read them (the Skyscraper and XY-Wing finders in play): a filled cell has none; an
  // empty cell with no notes could be any digit (so a line through it has more spots), and is listed in bare so a
  // finder never lights it or clears it. Never solver candidates.
  S.playView = function (values, notes) {
    var g = new Uint8Array(81), c = new Uint16Array(81), bare = [];
    for (var x = 0; x < 81; x++) {
      g[x] = values[x] || 0;
      if (g[x]) continue;
      if (notes[x]) c[x] = notes[x] & 0x3FE; else { c[x] = 0x3FE; bare.push(x); }
    }
    return { g: g, c: c, bare: bare };
  };

  S.fresh = fresh; S.apply = apply; S.UNITS = UNITS; S.ROW = ROW; S.COL = COL; S.BOX = BOX; S.SEES = SEES; S.PEERS = PEERS;
  S.CORNERS = CORNERS; S.RING = RING; S.POP = POP; S.digitsOf = digitsOf; S.T = T;
  if (typeof module !== 'undefined' && module.exports) module.exports = S;
  else root.SudokuSteps = S;
})(typeof window !== 'undefined' ? window : globalThis);
