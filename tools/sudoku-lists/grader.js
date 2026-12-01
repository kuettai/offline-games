// Copied from offline-apps-research/grader.js (DIFFICULTY-STUDY.md). Build-time only: NOT shipped, not in sw.js.
// Human-style Sudoku grader (prototype). No DOM; runs in the browser and in Node.
// It solves like a person: always the easiest technique that makes progress,
// and the grade is the hardest technique it had to use.
(function (root) {
  'use strict';

  var LEVELS = ['', 'easy', 'medium', 'hard', 'expert', 'master', 'extreme'];

  // technique -> level. Order inside TECHS is the order the solver tries them.
  var TECHS = [
    ['nakedSingle', 1], ['hiddenSingle', 1],
    ['lockedCandidates', 2], ['nakedPair', 2], ['hiddenPair', 2],
    ['nakedTriple', 3], ['hiddenTriple', 3], ['xWing', 3], ['turbotFish', 3], ['xyWing', 3],
    ['nakedQuad', 3], ['hiddenQuad', 3],
    ['swordfish', 4], ['xyzWing', 4], ['simpleColoring', 4], ['jellyfish', 4],
    ['xChain', 5], ['xyChain', 5]
  ];

  // ---- static tables -------------------------------------------------------
  var UNITS = [];              // 27 units x 9 cells: rows 0-8, cols 9-17, boxes 18-26
  for (var r = 0; r < 9; r++) { var u = []; for (var c = 0; c < 9; c++) u.push(r * 9 + c); UNITS.push(u); }
  for (c = 0; c < 9; c++) { u = []; for (r = 0; r < 9; r++) u.push(r * 9 + c); UNITS.push(u); }
  for (var b = 0; b < 9; b++) {
    u = [];
    for (var k = 0; k < 9; k++) u.push((((b / 3) | 0) * 3 + ((k / 3) | 0)) * 9 + (b % 3) * 3 + (k % 3));
    UNITS.push(u);
  }
  var ROW = [], COL = [], BOX = [], PEERS = [], SEES = [];
  for (var i = 0; i < 81; i++) {
    ROW[i] = (i / 9) | 0; COL[i] = i % 9; BOX[i] = ((ROW[i] / 3) | 0) * 3 + ((COL[i] / 3) | 0);
  }
  for (i = 0; i < 81; i++) {
    PEERS[i] = []; SEES[i] = new Uint8Array(81);
    for (var j = 0; j < 81; j++) {
      if (j !== i && (ROW[i] === ROW[j] || COL[i] === COL[j] || BOX[i] === BOX[j])) { PEERS[i].push(j); SEES[i][j] = 1; }
    }
  }
  var POP = new Uint8Array(1024);
  for (i = 1; i < 1024; i++) POP[i] = POP[i >> 1] + (i & 1);
  function lowDigit(m) { for (var d = 1; d <= 9; d++) if (m & (1 << d)) return d; return 0; }

  // all k-combinations of an index array
  function combos(arr, k, out, start, acc) {
    if (acc.length === k) { out.push(acc.slice()); return; }
    for (var x = start; x < arr.length; x++) { acc.push(arr[x]); combos(arr, k, out, x + 1, acc); acc.pop(); }
  }
  function combs(arr, k) { var out = []; if (arr.length >= k) combos(arr, k, out, 0, []); return out; }

  // ---- state ---------------------------------------------------------------
  function State(puzzle) {
    this.g = new Uint8Array(81);
    this.c = new Uint16Array(81);
    for (var i = 0; i < 81; i++) this.c[i] = 0x3FE;
    this.ok = true;
    for (i = 0; i < 81; i++) if (puzzle[i]) this.place(i, puzzle[i]);
  }
  State.prototype.place = function (i, d) {
    if (!(this.c[i] & (1 << d))) this.ok = false;
    this.g[i] = d; this.c[i] = 0;
    var p = PEERS[i], bit = ~(1 << d);
    for (var k = 0; k < p.length; k++) this.c[p[k]] &= bit;
  };
  // remove mask from cell i; returns true if something changed
  State.prototype.elim = function (i, mask) {
    if (this.g[i] || !(this.c[i] & mask)) return false;
    this.c[i] &= ~mask;
    if (!this.c[i]) this.ok = false;
    return true;
  };
  // cells of unit u that still have digit d
  State.prototype.where = function (u, d) {
    var out = [], bit = 1 << d, cells = UNITS[u];
    for (var k = 0; k < 9; k++) if (this.c[cells[k]] & bit) out.push(cells[k]);
    return out;
  };

  // ---- techniques: each returns true if it placed or eliminated something --
  var T = {};

  T.nakedSingle = function (s) {
    for (var i = 0; i < 81; i++) if (!s.g[i] && POP[s.c[i]] === 1) { s.place(i, lowDigit(s.c[i])); return true; }
    return false;
  };

  T.hiddenSingle = function (s) {
    for (var u = 0; u < 27; u++) for (var d = 1; d <= 9; d++) {
      var w = s.where(u, d);
      if (w.length === 1) { s.place(w[0], d); return true; }
    }
    return false;
  };

  // pointing (box -> line) and claiming (line -> box)
  T.lockedCandidates = function (s) {
    var hit = false;
    for (var u = 0; u < 27; u++) for (var d = 1; d <= 9; d++) {
      var w = s.where(u, d);
      if (w.length < 2) continue;
      var bit = 1 << d, targets = [];
      if (u >= 18) {
        if (w.every(function (x) { return ROW[x] === ROW[w[0]]; })) targets.push(ROW[w[0]]);
        if (w.every(function (x) { return COL[x] === COL[w[0]]; })) targets.push(9 + COL[w[0]]);
      } else if (w.every(function (x) { return BOX[x] === BOX[w[0]]; })) targets.push(18 + BOX[w[0]]);
      for (var t = 0; t < targets.length; t++) {
        var cells = UNITS[targets[t]];
        for (var k = 0; k < 9; k++) if (w.indexOf(cells[k]) < 0 && s.elim(cells[k], bit)) hit = true;
      }
      if (hit) return true;
    }
    return false;
  };

  function nakedSubset(s, n) {
    for (var u = 0; u < 27; u++) {
      var empty = UNITS[u].filter(function (x) { return !s.g[x] && POP[s.c[x]] <= n; });
      var cs = combs(empty, n);
      for (var q = 0; q < cs.length; q++) {
        var m = 0;
        for (var k = 0; k < n; k++) m |= s.c[cs[q][k]];
        if (POP[m] !== n) continue;
        var hit = false;
        for (k = 0; k < 9; k++) {
          var x = UNITS[u][k];
          if (cs[q].indexOf(x) < 0 && s.elim(x, m)) hit = true;
        }
        if (hit) return true;
      }
    }
    return false;
  }
  function hiddenSubset(s, n) {
    for (var u = 0; u < 27; u++) {
      var digits = [], pos = {};
      for (var d = 1; d <= 9; d++) {
        var w = s.where(u, d);
        if (w.length >= 1 && w.length <= n) { digits.push(d); pos[d] = w; }
      }
      var cs = combs(digits, n);
      for (var q = 0; q < cs.length; q++) {
        var cells = [], mask = 0;
        for (var k = 0; k < n; k++) {
          mask |= 1 << cs[q][k];
          pos[cs[q][k]].forEach(function (x) { if (cells.indexOf(x) < 0) cells.push(x); });
        }
        if (cells.length !== n) continue;
        var hit = false;
        for (k = 0; k < n; k++) if (s.elim(cells[k], ~mask & 0x3FE)) hit = true;
        if (hit) return true;
      }
    }
    return false;
  }
  T.nakedPair = function (s) { return nakedSubset(s, 2); };
  T.nakedTriple = function (s) { return nakedSubset(s, 3); };
  T.nakedQuad = function (s) { return nakedSubset(s, 4); };
  T.hiddenPair = function (s) { return hiddenSubset(s, 2); };
  T.hiddenTriple = function (s) { return hiddenSubset(s, 3); };
  T.hiddenQuad = function (s) { return hiddenSubset(s, 4); };

  // basic fish of size n (2 X-Wing, 3 Swordfish, 4 Jellyfish), rows and columns as base
  function fish(s, n) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d;
      for (var base = 0; base < 2; base++) {
        var lines = [], masks = {};
        for (var l = 0; l < 9; l++) {
          var w = s.where(base * 9 + l, d), m = 0;
          for (var k = 0; k < w.length; k++) m |= 1 << (base ? ROW[w[k]] : COL[w[k]]);
          if (w.length >= 2 && w.length <= n) { lines.push(l); masks[l] = m; }
        }
        var cs = combs(lines, n);
        for (var q = 0; q < cs.length; q++) {
          var cover = 0;
          for (k = 0; k < n; k++) cover |= masks[cs[q][k]];
          if (POP[cover] !== n) continue;
          var hit = false;
          for (var x = 0; x < 9; x++) {
            if (!(cover & (1 << x))) continue;
            var cells = UNITS[(1 - base) * 9 + x];
            for (k = 0; k < 9; k++) {
              var line = base ? COL[cells[k]] : ROW[cells[k]];
              if (cs[q].indexOf(line) < 0 && s.elim(cells[k], bit)) hit = true;
            }
          }
          if (hit) return true;
        }
      }
    }
    return false;
  }
  T.xWing = function (s) { return fish(s, 2); };
  T.swordfish = function (s) { return fish(s, 3); };
  T.jellyfish = function (s) { return fish(s, 4); };

  function elimCommon(s, cellsList, bit, skip) {
    var hit = false;
    for (var x = 0; x < 81; x++) {
      if (s.g[x] || !(s.c[x] & bit) || skip.indexOf(x) >= 0) continue;
      var all = true;
      for (var k = 0; k < cellsList.length; k++) if (!SEES[cellsList[k]][x]) { all = false; break; }
      if (all && s.elim(x, bit)) hit = true;
    }
    return hit;
  }

  T.xyWing = function (s) {
    for (var p = 0; p < 81; p++) {
      if (s.g[p] || POP[s.c[p]] !== 2) continue;
      var peers = PEERS[p].filter(function (x) { return !s.g[x] && POP[s.c[x]] === 2 && POP[s.c[x] & s.c[p]] === 1; });
      for (var a = 0; a < peers.length; a++) for (var b2 = a + 1; b2 < peers.length; b2++) {
        var A = s.c[peers[a]], B = s.c[peers[b2]];
        if ((A & s.c[p]) === (B & s.c[p])) continue;      // must use both pivot digits
        var z = A & B & ~s.c[p];
        if (POP[z] !== 1) continue;
        if (elimCommon(s, [peers[a], peers[b2]], z, [p])) return true;
      }
    }
    return false;
  };

  T.xyzWing = function (s) {
    for (var p = 0; p < 81; p++) {
      if (s.g[p] || POP[s.c[p]] !== 3) continue;
      var P = s.c[p];
      var peers = PEERS[p].filter(function (x) { return !s.g[x] && POP[s.c[x]] === 2 && (s.c[x] & ~P) === 0; });
      for (var a = 0; a < peers.length; a++) for (var b2 = a + 1; b2 < peers.length; b2++) {
        var A = s.c[peers[a]], B = s.c[peers[b2]];
        if (A === B) continue;
        var z = A & B;
        if (POP[z] !== 1) continue;
        if (elimCommon(s, [p, peers[a], peers[b2]], z, [])) return true;
      }
    }
    return false;
  };

  // strong links for digit d: pairs of cells that are the only two in some unit
  function strongLinks(s, d) {
    var adj = {};
    for (var u = 0; u < 27; u++) {
      var w = s.where(u, d);
      if (w.length !== 2) continue;
      (adj[w[0]] = adj[w[0]] || []).push(w[1]);
      (adj[w[1]] = adj[w[1]] || []).push(w[0]);
    }
    return adj;
  }

  // X-chain: alternating strong/weak links on one digit, starting and ending strong.
  // maxStrong = 2 gives Turbot fish family (Skyscraper, 2-String Kite, Turbot);
  // larger values give longer X-chains.
  function xChain(s, minStrong, maxStrong) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d, adj = strongLinks(s, d);
      var cells = [];
      for (var x = 0; x < 81; x++) if (s.c[x] & bit) cells.push(x);
      for (var si = 0; si < cells.length; si++) {
        var A = cells[si];
        if (!adj[A]) continue;
        // frontier of cells reached right after a strong link, with chain length and path
        var frontier = adj[A].map(function (y) { return { cell: y, n: 1, path: [A, y] }; });
        while (frontier.length) {
          var next = [];
          for (var f = 0; f < frontier.length; f++) {
            var st = frontier[f];
            if (st.n >= minStrong && st.cell !== A) {
              if (elimCommon(s, [A, st.cell], bit, st.path)) return true;
            }
            if (st.n >= maxStrong) continue;
            // weak link to any cell sharing a unit, then strong link out of it
            for (var k = 0; k < cells.length; k++) {
              var C = cells[k];
              if (!SEES[st.cell][C] || st.path.indexOf(C) >= 0 || !adj[C]) continue;
              for (var e = 0; e < adj[C].length; e++) {
                var D = adj[C][e];
                if (st.path.indexOf(D) >= 0) continue;
                next.push({ cell: D, n: st.n + 1, path: st.path.concat([C, D]) });
              }
            }
          }
          frontier = next;
          if (frontier.length > 4000) frontier.length = 4000;   // shortcut: cap search width; raise for rarer chains
        }
      }
    }
    return false;
  }
  T.turbotFish = function (s) { return xChain(s, 2, 2); };
  T.xChain = function (s) { return xChain(s, 3, 6); };

  // simple coloring: color wrap and color trap on conjugate pairs of one digit
  T.simpleColoring = function (s) {
    for (var d = 1; d <= 9; d++) {
      var bit = 1 << d, adj = strongLinks(s, d), color = {};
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
        // wrap: two cells of one color see each other -> that color is false
        for (var col = 0; col < 2; col++) {
          var same = comp.filter(function (z) { return color[z] === col; });
          var clash = false;
          for (var a = 0; a < same.length && !clash; a++)
            for (var b2 = a + 1; b2 < same.length; b2++) if (SEES[same[a]][same[b2]]) { clash = true; break; }
          if (clash) { same.forEach(function (z) { s.elim(z, bit); }); return true; }
        }
        // trap: uncolored cell sees both colors
        var hit = false;
        for (var y2 = 0; y2 < 81; y2++) {
          if (!(s.c[y2] & bit) || comp.indexOf(y2) >= 0) continue;
          var see0 = false, see1 = false;
          for (var q = 0; q < comp.length; q++) if (SEES[y2][comp[q]]) { if (color[comp[q]]) see1 = true; else see0 = true; }
          if (see0 && see1 && s.elim(y2, bit)) hit = true;
        }
        if (hit) return true;
      }
    }
    return false;
  };

  // XY-chain over bivalue cells: if A is not z then the chain forces z at the end.
  T.xyChain = function (s) {
    var bv = [];
    for (var x = 0; x < 81; x++) if (!s.g[x] && POP[s.c[x]] === 2) bv.push(x);
    for (var a = 0; a < bv.length; a++) {
      var A = bv[a];
      for (var zd = 1; zd <= 9; zd++) {
        var z = 1 << zd;
        if (!(s.c[A] & z)) continue;
        var frontier = [{ cell: A, on: s.c[A] & ~z, path: [A] }];
        for (var depth = 0; depth < 8 && frontier.length; depth++) {
          var next = [];
          for (var f = 0; f < frontier.length; f++) {
            var st = frontier[f];
            for (var k = 0; k < bv.length; k++) {
              var C = bv[k];
              if (!SEES[st.cell][C] || !(s.c[C] & st.on) || st.path.indexOf(C) >= 0) continue;
              var on = s.c[C] & ~st.on, path = st.path.concat([C]);
              if (on === z && path.length >= 4 && elimCommon(s, [A, C], z, path)) return true;
              next.push({ cell: C, on: on, path: path });
            }
          }
          frontier = next.length > 4000 ? next.slice(0, 4000) : next;  // shortcut: width cap
        }
      }
    }
    return false;
  };

  // ---- grader --------------------------------------------------------------
  // Returns { level 1-6, name, solved, counts, score, grid }.
  // level 6 (extreme) = valid unique puzzle this solver cannot finish without guessing.
  function grade(puzzle, opts) {
    opts = opts || {};
    var maxTech = opts.maxLevel || 5;
    var s = new State(puzzle);
    var level = 1, counts = {}, score = 0;
    for (;;) {
      if (!s.ok) return { level: 0, name: 'invalid', solved: false, counts: counts };
      var empty = 0;
      for (var i = 0; i < 81; i++) if (!s.g[i]) empty++;
      if (!empty) break;
      var moved = false;
      for (var t = 0; t < TECHS.length; t++) {
        if (TECHS[t][1] > maxTech) break;
        if (T[TECHS[t][0]](s)) {
          moved = true;
          counts[TECHS[t][0]] = (counts[TECHS[t][0]] || 0) + 1;
          score += TECHS[t][1] * TECHS[t][1];
          if (TECHS[t][1] > level) level = TECHS[t][1];
          break;
        }
      }
      if (!moved) return { level: 6, name: 'extreme', solved: false, counts: counts, score: score, grid: Array.from(s.g) };
    }
    return { level: level, name: LEVELS[level], solved: true, counts: counts, score: score, grid: Array.from(s.g) };
  }

  var api = { grade: grade, LEVELS: LEVELS, TECHS: TECHS };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SudokuGrader = api;
})(this);
