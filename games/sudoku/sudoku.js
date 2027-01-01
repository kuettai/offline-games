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
  // Two kinds of level:
  // - Live levels (E, M, H): the code is a seed of up to 5 digits, like "M-48213".
  //   The same code builds the same puzzle on any device: every random choice
  //   in generate() comes from the seeded rng, and mulberry32 is integer-only.
  //   Do not change generate(), DIFFICULTIES, shuffle or solve(): old codes would change.
  // - List levels (K, X, S, Z): the code is an index into a pre-made list, like
  //   "X-0412". The lists (lists/*.js) were built and graded by solving technique
  //   on a dev machine (tools/sudoku-lists/). They are append-only.
  var LEVELS = { E: 'easy', M: 'medium', H: 'hard', K: 'khard', X: 'expert', S: 'master', Z: 'extreme' };
  var LETTERS = {};
  for (var lt in LEVELS) LETTERS[LEVELS[lt]] = lt;
  // difficulty -> name of its list in SudokuLists
  var LISTS = { khard: 'hard', expert: 'expert', master: 'master', extreme: 'extreme' };
  // Picker order and names. 'hard' is the old seeded Hard, kept so H- codes still play.
  var ORDER = ['easy', 'medium', 'khard', 'expert', 'master', 'extreme', 'hard'];
  var LABELS = { easy: 'Easy', medium: 'Medium', khard: 'Hard', expert: 'Expert', master: 'Master',
    extreme: 'Extreme', hard: 'Classic hard' };
  var MAX_SEED = 100000;
  // Frozen at the v1 list size, so a later, longer list still picks the same daily.
  var DAILY_N = 300;

  function isList(difficulty) { return Object.prototype.hasOwnProperty.call(LISTS, difficulty); }

  function list(difficulty) {
    var all = (typeof globalThis !== 'undefined' ? globalThis : root).SudokuLists || {};
    return all[LISTS[difficulty]] || [];
  }

  function pad(n, w) {
    var s = String(n);
    while (s.length < w) s = '0' + s;
    return s;
  }

  function formatCode(difficulty, n) {
    return LETTERS[difficulty] + '-' + pad(n, isList(difficulty) ? 4 : 5);
  }

  // Day number of a "YYYYMMDD" key (days since 1970-01-01), or -1 if not a real date.
  function dayNumber(key) {
    var y = +key.slice(0, 4), m = +key.slice(4, 6), d = +key.slice(6, 8);
    var t = Date.UTC(y, m - 1, d), dt = new Date(t);
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return -1;
    return Math.round(t / 86400000);
  }

  // Accepts "M-48213", "m 48213", "M48213", "M-7" (live), "X-0412", "x412" (list)
  // and "D-20261201-X" (daily of a list level). Returns null if invalid.
  // A list code past the end of this app's list gets missing: true (app too old).
  function parseCode(text) {
    var t = String(text == null ? '' : text);
    var m = /^\s*([EMH])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(t);
    if (m) {
      var difficulty = LEVELS[m[1].toUpperCase()];
      var seed = parseInt(m[2], 10);
      return { difficulty: difficulty, seed: seed, code: formatCode(difficulty, seed) };
    }
    m = /^\s*([KXSZ])\s*[-\s#]?\s*(\d{1,4})\s*$/i.exec(t);
    if (m) {
      var dl = LEVELS[m[1].toUpperCase()], index = parseInt(m[2], 10);
      var c = { difficulty: dl, index: index, code: formatCode(dl, index) };
      if (index >= list(dl).length) c.missing = true;
      return c;
    }
    m = /^\s*D\s*-?\s*(\d{8})\s*-?\s*([KXSZ])\s*$/i.exec(t);
    if (m && dayNumber(m[1]) >= 0) {
      var dd = LEVELS[m[2].toUpperCase()], day = dayNumber(m[1]);
      var dc = { difficulty: dd, index: day % DAILY_N, date: m[1], code: 'D-' + m[1] + '-' + m[2].toUpperCase() };
      if (dc.index >= list(dd).length) dc.missing = true;
      return dc;
    }
    return null;
  }

  // Mix the level in, so E-00001 and M-00001 do not share a full grid.
  function rngForCode(difficulty, seed) {
    var level = { easy: 1, medium: 2, hard: 3 }[difficulty];
    return mulberry32((seed * 4 + level) >>> 0);
  }

  // Same puzzle, new look: relabel digits, shuffle bands and rows inside bands,
  // the same for columns, maybe transpose. Keeps one solution and the techniques
  // needed. Used for the daily so it never looks like a repeat.
  function transform(p, rng) {
    var dig = [0].concat(shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rng));
    function perm() {
      var out = [];
      shuffle([0, 1, 2], rng).forEach(function (b) {
        shuffle([0, 1, 2], rng).forEach(function (r) { out.push(b * 3 + r); });
      });
      return out;
    }
    var rows = perm(), cols = perm(), tr = rng() < 0.5, q = new Array(81);
    for (var r = 0; r < 9; r++) {
      for (var c = 0; c < 9; c++) q[tr ? c * 9 + r : r * 9 + c] = dig[p[rows[r] * 9 + cols[c]]];
    }
    return q;
  }

  function fromCode(text) {
    var c = parseCode(text);
    if (!c || c.missing) return null;
    var g;
    if (!isList(c.difficulty)) {
      g = generate(c.difficulty, rngForCode(c.difficulty, c.seed));
      g.seed = c.seed;
    } else {
      var puzzle = list(c.difficulty)[c.index].split('').map(Number);
      if (c.date) {
        var level = { khard: 1, expert: 2, master: 3, extreme: 4 }[c.difficulty];
        puzzle = transform(puzzle, mulberry32((dayNumber(c.date) * 8 + level) >>> 0));
        g = { date: c.date };
      } else {
        g = {};
      }
      g.puzzle = puzzle;
      g.solution = solve(puzzle).solution;
      g.difficulty = c.difficulty;
      g.clues = puzzle.filter(Boolean).length;
      g.index = c.index;
    }
    g.code = c.code;
    return g;
  }

  function randomCode(difficulty, rnd) {
    var r = (rnd || Math.random)();
    if (isList(difficulty)) return formatCode(difficulty, Math.floor(r * list(difficulty).length));
    return formatCode(difficulty, Math.floor(r * MAX_SEED));
  }

  // "YYYYMMDD" from the device's local date.
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }

  // Daily code, the same for everyone that day with no network.
  // Live levels: the seed is a hash (FNV-1a) of the local date and the level.
  // List levels: "D-YYYYMMDD-X" = list[day % 300], shuffled by the date (see transform).
  function dailyCode(difficulty, date) {
    if (isList(difficulty)) return 'D-' + dateKey(date) + '-' + LETTERS[difficulty];
    var s = dateKey(date) + LETTERS[difficulty], h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(difficulty, h % MAX_SEED);
  }

  // ---- effects rules (no DOM; the UI only draws what these return) ----
  // Combo: the correct entries made in the last COMBO_MS, with no wrong entry since.
  // combo.n >= 3 is a combo ("Combo x3", x4, ...). Notes, erases and undo are not
  // passed in, so they neither count nor reset. t is a time in ms (Date.now()).
  var COMBO_MS = 10000, COMBO_MIN = 3;
  function comboStep(combo, t, correct) {
    if (!correct) return { times: [], n: 0 };
    var times = (combo && combo.times || []).filter(function (x) { return t - x < COMBO_MS; });
    times.push(t);
    return { times: times, n: times.length >= COMBO_MIN ? times.length : 0 };
  }

  // Each cell counts once (v1.20.0). counted[i] is set the first time cell i gets its right digit;
  // later right entries there (erase or undo, then the same digit again) return false, so they
  // neither add to a combo nor reset it. Returns true when this entry counts.
  function countEntry(counted, i, correct) {
    if (!correct || counted[i]) return false;
    counted[i] = 1;
    return true;
  }
  // Cells whose right digit is already on the board (for a save from before v1.20.0).
  function countedFrom(values, puzzle, solution) {
    return values.map(function (v, i) { return !puzzle[i] && v && v === solution[i] ? 1 : 0; });
  }

  // Can a digit (v 1-9) or an erase (v 0) go in cell i? null when it can, else why not:
  // 'given' (printed), 'filled' (a digit is there: erase first; never says if it is right),
  // 'locked' (Assist on and the digit there is right: it stays).
  function blockEntry(values, puzzle, solution, i, v, assist) {
    if (puzzle[i]) return 'given';
    var cur = values[i];
    if (!cur) return null;
    if (assist && cur === solution[i]) return 'locked';
    return v ? 'filled' : null;
  }

  // Best times: helped games keep their own (v1.20.0), as level '<level>-assist'. v1.347.0: helped = a Next trick or
  // Pip hint was used; Assist shading alone is a plain win. The key stays '-assist' so old saves keep working.
  function bestKey(difficulty, assisted) { return assisted ? difficulty + '-assist' : difficulty; }

  // Cell indexes of the row, column and box through cell i.
  function units(i) {
    var r = (i / 9) | 0, c = i % 9, b = BOX[i], row = [], col = [], box = [];
    for (var j = 0; j < 81; j++) {
      if (((j / 9) | 0) === r) row.push(j);
      if (j % 9 === c) col.push(j);
      if (BOX[j] === b) box.push(j);
    }
    return [{ kind: 'row', cells: row }, { kind: 'col', cells: col }, { kind: 'box', cells: box }];
  }
  function unitDone(values, solution, cells) {
    for (var k = 0; k < cells.length; k++) if (values[cells[k]] !== solution[cells[k]]) return false;
    return true;
  }
  // The row, column and box through cell i that are now filled correctly.
  function completedUnits(values, solution, i) {
    return units(i).filter(function (u) { return unitDone(values, solution, u.cells); });
  }

  // Assist shading for the board.
  // done[i]: cell i is in a row, column or box whose 9 cells all hold the right digit.
  // zone[i]: digit d is already somewhere in cell i's row, column or box (so d cannot go in i).
  //          Uses what is on the board, wrong entries included: that is what the player sees.
  // A cell can be both; the UI draws done over zone, never darker for overlaps.
  var ALL_UNITS = [];
  for (var u = 0; u < 9; u++) {
    ALL_UNITS.push(units(u * 9)[0].cells, units(u)[1].cells, units(Math.floor(u / 3) * 27 + (u % 3) * 3)[2].cells);
  }
  function assistShade(values, solution, d) {
    var done = new Array(81).fill(false), zone = new Array(81).fill(false);
    ALL_UNITS.forEach(function (cells) {
      if (unitDone(values, solution, cells)) cells.forEach(function (j) { done[j] = true; });
      if (d && cells.some(function (j) { return values[j] === d; })) cells.forEach(function (j) { zone[j] = true; });
    });
    return { done: done, zone: zone };
  }

  // ---- v1.226.0 Sudoku Challenge (Linked games: it opens Pip Climb's Marked Deck pact) ----
  // A Master or Extreme list puzzle, run through transform with a fresh random seed (digits, rows, columns, bands and
  // maybe a flip), so a remembered answer does not carry over. No code: it cannot be dealt again. It counts only with
  // Assist off and CHALLENGE.mistakes at most; one more ends the try (a new deal next time). rnd: () -> [0, 1).
  var CHALLENGE = { levels: ['master', 'extreme'], mistakes: 2 };
  function challengeDeal(rnd) {
    rnd = rnd || Math.random;
    var lv = CHALLENGE.levels[Math.floor(rnd() * CHALLENGE.levels.length)], l = list(lv);
    if (!l.length) return null;
    var index = Math.floor(rnd() * l.length), seed = Math.floor(rnd() * 4294967296) >>> 0;
    var puzzle = transform(l[index].split('').map(Number), mulberry32(seed));
    return { difficulty: lv, puzzle: puzzle, solution: solve(puzzle).solution, clues: puzzle.filter(Boolean).length };
  }
  // 'lost' once the mistakes pass the limit; 'won' when a clean try is solved; else 'play'. g: { mistakes, helped, solved }
  // (assist: the old name of helped, still read).
  function challengeState(g) {
    if (!g) return 'play';
    if ((g.mistakes || 0) > CHALLENGE.mistakes || g.helped || g.assist) return 'lost';
    return g.solved ? 'won' : 'play';
  }

  var api = {
    CHALLENGE: CHALLENGE,
    challengeDeal: challengeDeal,
    challengeState: challengeState,
    COMBO_MS: COMBO_MS,
    COMBO_MIN: COMBO_MIN,
    comboStep: comboStep,
    countEntry: countEntry,
    countedFrom: countedFrom,
    blockEntry: blockEntry,
    bestKey: bestKey,
    completedUnits: completedUnits,
    assistShade: assistShade,
    BOX: BOX,
    DIFFICULTIES: DIFFICULTIES,
    ORDER: ORDER,
    LABELS: LABELS,
    DAILY_N: DAILY_N,
    isList: isList,
    list: list,
    transform: transform,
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
