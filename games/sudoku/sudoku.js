// Sudoku logic: solver, solution counter and unique-solution puzzle generator.
// No DOM here, so it runs in the browser (window.Sudoku) and in Node (require).
(function (root) {
  'use strict';

  var BOX = new Array(81);
  for (var i = 0; i < 81; i++) BOX[i] = Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);

  // Target number of givens. The generator stops when it reaches the target
  // or when no more cells can be removed without losing uniqueness.
  var DIFFICULTIES = { easy: 40, medium: 32, hard: 24 };

  function bitCount(m) {
    var n = 0;
    while (m) { m &= m - 1; n++; }
    return n;
  }

  function shuffle(arr, rng) {
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  // Small seeded PRNG for repeatable tests.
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

  // Backtracking solver with bitmasks and "fewest candidates first".
  // grid: array of 81 numbers, 0 = empty.
  // opts.limit: stop after this many solutions (default 1).
  // opts.rng: shuffle candidate order (used to build random full grids).
  // Returns { count, solution } where solution is the first one found.
  function solve(grid, opts) {
    opts = opts || {};
    var limit = opts.limit || 1;
    var rng = opts.rng || null;
    var g = Array.prototype.slice.call(grid);
    var rows = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var cols = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    var boxes = [0, 0, 0, 0, 0, 0, 0, 0, 0];
    for (var i = 0; i < 81; i++) {
      var v = g[i];
      if (!v) continue;
      var bit = 1 << v, r = (i / 9) | 0, c = i % 9, b = BOX[i];
      if ((rows[r] | cols[c] | boxes[b]) & bit) return { count: 0, solution: null };
      rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
    }
    var count = 0, solution = null;

    function search() {
      var best = -1, bestMask = 0, bestN = 10;
      for (var i = 0; i < 81; i++) {
        if (g[i]) continue;
        var m = ~(rows[(i / 9) | 0] | cols[i % 9] | boxes[BOX[i]]) & 0x3FE;
        var n = bitCount(m);
        if (n < bestN) {
          best = i; bestMask = m; bestN = n;
          if (n <= 1) break;
        }
      }
      if (best < 0) {
        count++;
        if (!solution) solution = g.slice();
        return count >= limit;
      }
      if (bestN === 0) return false;
      var cands = [];
      for (var d = 1; d <= 9; d++) if (bestMask & (1 << d)) cands.push(d);
      if (rng) shuffle(cands, rng);
      var r = (best / 9) | 0, c = best % 9, b = BOX[best];
      for (var k = 0; k < cands.length; k++) {
        var bit = 1 << cands[k];
        g[best] = cands[k];
        rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        if (search()) return true;
        rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
        g[best] = 0;
      }
      return false;
    }

    search();
    return { count: count, solution: solution };
  }

  function countSolutions(grid, limit) {
    return solve(grid, { limit: limit || 2 }).count;
  }

  // Build a random full grid, then remove cells one at a time in random
  // order, keeping a removal only if the puzzle still has exactly one solution.
  function generate(difficulty, rng) {
    rng = rng || Math.random;
    var target = DIFFICULTIES[difficulty] || DIFFICULTIES.medium;
    var full = solve(new Array(81).fill(0), { rng: rng }).solution;
    var puzzle = full.slice();
    var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rng);
    var clues = 81;
    for (var k = 0; k < order.length && clues > target; k++) {
      var i = order[k];
      var keep = puzzle[i];
      puzzle[i] = 0;
      if (countSolutions(puzzle, 2) !== 1) puzzle[i] = keep;
      else clues--;
    }
    return { puzzle: puzzle, solution: full, difficulty: difficulty, clues: clues };
  }

  // True if a full grid obeys all Sudoku rules.
  function isValidSolution(grid) {
    if (!grid || grid.length !== 81) return false;
    for (var u = 0; u < 9; u++) {
      var r = 0, c = 0, b = 0;
      for (var k = 0; k < 9; k++) {
        r |= 1 << grid[u * 9 + k];
        c |= 1 << grid[k * 9 + u];
        b |= 1 << grid[(Math.floor(u / 3) * 3 + Math.floor(k / 3)) * 9 + (u % 3) * 3 + (k % 3)];
      }
      if (r !== 0x3FE || c !== 0x3FE || b !== 0x3FE) return false;
    }
    return true;
  }

  // ---- puzzle codes ----
  // A code is a level letter and a seed of up to 5 digits, like "M-48213".
  // The same code builds the same puzzle on any device: every random choice
  // in generate() comes from the seeded rng, and mulberry32 is integer-only.
  var LEVELS = { E: 'easy', M: 'medium', H: 'hard' };
  var LETTERS = { easy: 'E', medium: 'M', hard: 'H' };
  var MAX_SEED = 100000;

  function formatCode(difficulty, seed) {
    var s = String(seed);
    while (s.length < 5) s = '0' + s;
    return LETTERS[difficulty] + '-' + s;
  }

  // Accepts "M-48213", "m 48213", "M48213", "M-7". Returns null if invalid.
  function parseCode(text) {
    var m = /^\s*([EMH])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text || ''));
    if (!m) return null;
    var difficulty = LEVELS[m[1].toUpperCase()];
    var seed = parseInt(m[2], 10);
    return { difficulty: difficulty, seed: seed, code: formatCode(difficulty, seed) };
  }

  // Mix the level in, so E-00001 and M-00001 do not share a full grid.
  function rngForCode(difficulty, seed) {
    var level = { easy: 1, medium: 2, hard: 3 }[difficulty];
    return mulberry32((seed * 4 + level) >>> 0);
  }

  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var g = generate(c.difficulty, rngForCode(c.difficulty, c.seed));
    g.code = c.code;
    g.seed = c.seed;
    return g;
  }

  function randomCode(difficulty, rnd) {
    return formatCode(difficulty, Math.floor((rnd || Math.random)() * MAX_SEED));
  }

  // "YYYYMMDD" from the device's local date.
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }

  // Daily code: the seed is a hash (FNV-1a) of the local date and the level,
  // so everyone gets the same puzzle that day with no network.
  function dailyCode(difficulty, date) {
    var s = dateKey(date) + LETTERS[difficulty], h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(difficulty, h % MAX_SEED);
  }

  var api = {
    BOX: BOX,
    DIFFICULTIES: DIFFICULTIES,
    formatCode: formatCode,
    parseCode: parseCode,
    fromCode: fromCode,
    randomCode: randomCode,
    dateKey: dateKey,
    dailyCode: dailyCode,
    solve: solve,
    countSolutions: countSolutions,
    generate: generate,
    isValidSolution: isValidSolution,
    mulberry32: mulberry32
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Sudoku = api;
})(this);
