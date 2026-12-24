// Shared logic for the Latin-square puzzles (CalcuDoku, Futoshiki, Skyscrapers).
// An n x n grid where every row and column holds 1..n once. No DOM here, so it
// runs in the browser (window.Latin) and in Node (require).
//
// The solver keeps a bitmask of possible digits per cell (bit d = digit d) and
// repeats until nothing changes: a cell with one digit removes it from its row
// and column, a digit with one place in a row or column goes there, and each
// game's constraints prune what they rule out. Then it branches on the cell
// with the fewest digits left. A constraint is { cells: [i...], prune(dom, n) }:
// prune narrows dom[i] for its cells and returns false on a contradiction.
//
// Do not change mulberry32, shuffle, randomSquare or solve(): every shared
// puzzle code is rebuilt from them, so a change would change old codes.
(function (root) {
  'use strict';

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

  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  var BITS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (var bn = 0; bn <= 10; bn++) BITS[bn] = ((1 << (bn + 1)) - 1) & ~1;  // digits 1..bn
  function popcount(m) { var c = 0; while (m) { m &= m - 1; c++; } return c; }
  function lowDigit(m) { for (var d = 1; d < 31; d++) if (m & (1 << d)) return d; return 0; }
  function highDigit(m) { for (var d = 30; d > 0; d--) if (m & (1 << d)) return d; return 0; }
  function digits(m) { var out = []; for (var d = 1; d < 31; d++) if (m & (1 << d)) out.push(d); return out; }

  // Rows and columns as lists of cell indexes.
  var LINES = {};
  function lines(n) {
    if (LINES[n]) return LINES[n];
    var out = [];
    for (var r = 0; r < n; r++) { var row = []; for (var c = 0; c < n; c++) row.push(r * n + c); out.push(row); }
    for (var c2 = 0; c2 < n; c2++) { var col = []; for (var r2 = 0; r2 < n; r2++) col.push(r2 * n + c2); out.push(col); }
    return (LINES[n] = out);
  }

  // Work done, for the speed test (tests/logic-latin.test.js): line checks plus constraint cells pruned. It only
  // counts; it never changes a result.
  var WORK = { u: 0 };
  // Narrow dom until nothing changes. Returns false on a contradiction.
  function propagate(dom, n, cons) {
    var L = lines(n), full = BITS[n], changed = true;
    while (changed) {
      changed = false; WORK.u += L.length;
      for (var li = 0; li < L.length; li++) {
        var line = L[li], fixed = 0, k, m;
        // Singles: a fixed digit leaves every other cell of the line.
        for (k = 0; k < n; k++) {
          m = dom[line[k]];
          if (!m) return false;
          if (!(m & (m - 1))) {
            if (fixed & m) return false;
            fixed |= m;
          }
        }
        if (fixed) {
          for (k = 0; k < n; k++) {
            m = dom[line[k]];
            if (m & (m - 1) && m & fixed) {
              m &= ~fixed;
              if (!m) return false;
              dom[line[k]] = m; changed = true;
            }
          }
        }
        // Hidden singles: a digit with one place left in the line goes there.
        var once = 0, twice = 0;
        for (k = 0; k < n; k++) { m = dom[line[k]]; twice |= once & m; once |= m; }
        if ((once & full) !== full) return false;
        var only = once & ~twice;
        if (only) {
          for (k = 0; k < n; k++) {
            m = dom[line[k]];
            var h = m & only;
            if (h && m !== h) {
              if (h & (h - 1)) return false;  // two digits that each need this one cell
              dom[line[k]] = h; changed = true;
            }
          }
        }
      }
      if (changed) continue;
      for (var ci = 0; ci < cons.length; ci++) {
        var c = cons[ci], before = 0, j; WORK.u += c.cells.length;
        for (j = 0; j < c.cells.length; j++) before += dom[c.cells[j]];
        if (c.prune(dom, n) === false) return false;
        var after = 0;
        for (j = 0; j < c.cells.length; j++) { if (!dom[c.cells[j]]) return false; after += dom[c.cells[j]]; }
        if (after !== before) changed = true;
      }
    }
    return true;
  }

  // Count solutions up to opts.limit (default 2). givens: array n*n, 0 = empty.
  // opts.rng shuffles the digit order (used to build random squares).
  // Returns { count, solution, nodes }.
  function solve(n, givens, cons, opts) {
    opts = opts || {};
    var limit = opts.limit || 2, rng = opts.rng || null, maxNodes = opts.maxNodes || 0;
    cons = cons || [];
    var N = n * n, dom = new Array(N), count = 0, solution = null, nodes = 0, aborted = false;
    for (var i = 0; i < N; i++) {
      var g = givens ? givens[i] : 0;
      dom[i] = g ? (1 << g) : BITS[n];
    }
    function search(d) {
      if (maxNodes && ++nodes > maxNodes) { aborted = true; return true; }
      if (!propagate(d, n, cons)) return false;
      var best = -1, bestN = 99;
      for (var i = 0; i < N; i++) {
        var m = d[i];
        if (m & (m - 1)) {
          var c = popcount(m);
          if (c < bestN) { bestN = c; best = i; if (c === 2) break; }
        }
      }
      if (best < 0) {
        count++;
        if (!solution) solution = d.map(lowDigit);
        return count >= limit;
      }
      var ds = digits(d[best]);
      if (rng) shuffle(ds, rng);
      for (var k = 0; k < ds.length; k++) {
        var e = d.slice();
        e[best] = 1 << ds[k];
        if (search(e)) return true;
      }
      return false;
    }
    search(dom);
    return { count: aborted ? -1 : count, solution: solution, nodes: nodes };
  }

  function randomSquare(n, rng) {
    return solve(n, null, [], { limit: 1, rng: rng }).solution;
  }

  function isLatin(n, grid) {
    if (!grid || grid.length !== n * n) return false;
    var L = lines(n);
    for (var li = 0; li < L.length; li++) {
      var seen = 0;
      for (var k = 0; k < n; k++) {
        var v = grid[L[li][k]];
        if (!(v >= 1 && v <= n) || seen & (1 << v)) return false;
        seen |= 1 << v;
      }
    }
    return true;
  }

  // A constraint from a list of allowed tuples (one digit per cell, in order).
  // prune keeps only the digits some tuple still allows.
  function tupleConstraint(cells, tuples, extra) {
    var k = cells.length, lastIn = new Array(k).fill(-1), lastOut = new Array(k);
    var c = {
      cells: cells,
      prune: function (dom) {
        var sup = new Array(k).fill(0), j, t, ok, same = true;
        // Same domains as last time: same answer (prune is a pure function of them).
        for (j = 0; j < k; j++) if (dom[cells[j]] !== lastIn[j]) { same = false; break; }
        if (same) {
          for (j = 0; j < k; j++) { if (!lastOut[j]) return false; dom[cells[j]] = lastOut[j]; }
          return true;
        }
        for (j = 0; j < k; j++) lastIn[j] = dom[cells[j]];
        for (var ti = 0; ti < tuples.length; ti++) {
          t = tuples[ti]; ok = true;
          for (j = 0; j < k; j++) if (!(dom[cells[j]] & (1 << t[j]))) { ok = false; break; }
          if (ok) for (j = 0; j < k; j++) sup[j] |= 1 << t[j];
        }
        var bad = false;
        for (j = 0; j < k; j++) {
          var m = dom[cells[j]] & sup[j];
          lastOut[j] = m;
          if (!m) bad = true;
          else dom[cells[j]] = m;
        }
        return !bad;
      }
    };
    if (extra) for (var x in extra) c[x] = extra[x];
    return c;
  }

  // ---- codes and daily ----
  // A code is <letter><size>-<seed>, like C5-01234. The seed is 0..99999.
  var MAX_SEED = 100000;
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function formatCode(letter, size, seed) { return letter + size + '-' + pad(seed, 5); }
  // Accepts "C5-01234", "c5 1234", "C501234", "C5-7". sizes: allowed sizes.
  function parseCode(letter, sizes, text) {
    var re = new RegExp('^\\s*' + letter + '\\s*([0-9])\\s*[-\\s#]?\\s*(\\d{1,5})\\s*$', 'i');
    var m = re.exec(String(text == null ? '' : text));
    if (!m) return null;
    var size = +m[1], seed = parseInt(m[2], 10);
    if (sizes.indexOf(size) < 0) return null;
    return { size: size, seed: seed, code: formatCode(letter, size, seed) };
  }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  // The same for everyone that day, offline: FNV-1a of the local date, game and size.
  function dailySeed(letter, size, date) {
    var s = dateKey(date) + letter + size, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h % MAX_SEED;
  }
  // Each game, size and seed gets its own stream, so C5-00001 and F5-00001 differ.
  function rngFor(letter, size, seed) {
    return mulberry32((Math.imul(seed + 1, 2654435761) ^ (letter.charCodeAt(0) * 131 + size)) >>> 0);
  }

  var api = {
    mulberry32: mulberry32, shuffle: shuffle, BITS: BITS, popcount: popcount, digits: digits,
    lowDigit: lowDigit, highDigit: highDigit, lines: lines, propagate: propagate, solve: solve,
    randomSquare: randomSquare, isLatin: isLatin, tupleConstraint: tupleConstraint,
    MAX_SEED: MAX_SEED, formatCode: formatCode, parseCode: parseCode, dateKey: dateKey,
    dailySeed: dailySeed, rngFor: rngFor, WORK: WORK
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Latin = api;
})(this);
