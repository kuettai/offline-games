// Nonogram logic (v1.9.0; Hard, 20 x 20 and 25 x 25 in v1.13.0): clues, a line
// solver, a difficulty measure, codes, random pictures, daily.
// Loads in the page (window.Nonogram) and in node (module.exports) for tests.
//
// A grid is an array of size*size cells, row by row: 1 = filled, 0 = empty.
// While solving, a cell is -1 (unknown), 0 (empty) or 1 (filled).
//
// Codes (letters no other game uses):
//   N<size>-<nnnn>  a picture from the bundled list (pictures.js), 1-based, append-only
//   R<size>-<nnnnn> a random picture made from a seed (0-99999)
//   L<size>-<nnnnn> a Hard random puzzle (v1.13.0, sizes 10-25): see hardGrid()
// Do not change mulberry32, blob(), roughBlob(), the attempt loops in randomGrid()
// or hardGrid(), or difficulty(): every shared R or L code would draw a different picture.
(function (root) {
  'use strict';
  var SIZES = [5, 10, 15, 20, 25];
  var HARD_SIZES = [10, 15, 20, 25];
  var MAX_SEED = 100000;
  // The widest clue a size may have, so the row clues fit beside the grid at 320 px
  // (20 x 20 and 25 x 25 use the zoom).
  var MAX_RUNS = { 5: 3, 10: 4, 15: 4, 20: 5, 25: 6 };
  // Hard: wider clues are allowed, and the puzzle must need at least this many
  // rounds of line logic (see difficulty()).
  var HARD_RUNS = { 10: 5, 15: 6, 20: 7, 25: 8 };
  var HARD_ROUNDS = { 10: 6, 15: 8, 20: 9, 25: 10 };
  var HARD_FIRST = 0.25;   // at most this share of squares known after round 1
  var HARD_EASY = 1;       // at most this many lines solved whole in round 1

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

  // ---- clues ----
  // Runs of filled cells in one line, in order. An empty line has no runs ([]).
  function runs(line) {
    var out = [], k = 0;
    for (var i = 0; i < line.length; i++) {
      if (line[i] === 1) k++;
      else if (k) { out.push(k); k = 0; }
    }
    if (k) out.push(k);
    return out;
  }
  function row(grid, n, r) { return grid.slice(r * n, r * n + n); }
  function col(grid, n, c) { var out = []; for (var r = 0; r < n; r++) out.push(grid[r * n + c]); return out; }
  function clues(grid, n) {
    var rows = [], cols = [];
    for (var i = 0; i < n; i++) { rows.push(runs(row(grid, n, i))); cols.push(runs(col(grid, n, i))); }
    return { rows: rows, cols: cols };
  }
  function sameRuns(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }

  // ---- line solver ----
  // Every cell that is the same in ALL placements of the runs that agree with what is known.
  // Returns the new line, or null when no placement fits (a contradiction).
  // Two passes of "can blocks 0..j-1 fit in cells [0, i)" (L) and "blocks j.. in [i, n)" (R).
  // Work done, for the speed tests (logic-tune, logic-nonogram): line-table cells, n x (runs + 1) per solveLine.
  // It only counts; it never changes a result.
  var WORK = { u: 0 };
  function solveLine(line, clue) {
    var n = line.length, k = clue.length, i, j, s, b;
    WORK.u += n * (k + 1);
    var L = [], R = [];
    for (j = 0; j <= k; j++) { L.push(new Array(n + 1).fill(false)); R.push(new Array(n + 2).fill(false)); }
    // fits[s][b]: cells [s, s+b) hold no known-empty cell.
    var emptyBefore = [0];
    for (i = 0; i < n; i++) emptyBefore.push(emptyBefore[i] + (line[i] === 0 ? 1 : 0));
    var fits = function (st, len) { return st >= 0 && st + len <= n && emptyBefore[st + len] - emptyBefore[st] === 0; };
    L[0][0] = true;
    for (i = 1; i <= n; i++) L[0][i] = L[0][i - 1] && line[i - 1] !== 1;
    for (j = 1; j <= k; j++) {
      b = clue[j - 1];
      for (i = 1; i <= n; i++) {
        var v = L[j][i - 1] && line[i - 1] !== 1;
        if (!v && i >= b && fits(i - b, b)) {
          s = i - b;
          v = j === 1 ? L[0][s] : (s >= 1 && line[s - 1] !== 1 && L[j - 1][s - 1]);
        }
        L[j][i] = v;
      }
    }
    if (!L[k][n]) return null;
    // R[j][i]: blocks j..k-1 fit in cells [i, n).
    R[k][n] = true;
    for (i = n - 1; i >= 0; i--) R[k][i] = R[k][i + 1] && line[i] !== 1;
    for (j = k - 1; j >= 0; j--) {
      b = clue[j];
      for (i = n - 1; i >= 0; i--) {
        var w = R[j][i + 1] && line[i] !== 1;
        if (!w && fits(i, b)) {
          var e = i + b;
          w = j === k - 1 ? R[k][e] : (e < n && line[e] !== 1 && R[j + 1][e + 1]);
        }
        R[j][i] = w;
      }
    }
    var canEmpty = new Array(n).fill(false), fillDiff = new Array(n + 1).fill(0);
    for (i = 0; i < n; i++) {
      if (line[i] === 1) continue;
      for (j = 0; j <= k; j++) if (L[j][i] && R[j][i + 1]) { canEmpty[i] = true; break; }
    }
    for (j = 0; j < k; j++) {
      b = clue[j];
      for (s = 0; s + b <= n; s++) {
        if (!fits(s, b)) continue;
        var left = j === 0 ? L[0][s] : (s >= 1 && line[s - 1] !== 1 && L[j][s - 1]);
        if (!left) continue;
        var en = s + b;
        var right = j === k - 1 ? R[k][en] : (en < n && line[en] !== 1 && R[j + 1][en + 1]);
        if (right) { fillDiff[s]++; fillDiff[en]--; }
      }
    }
    var out = line.slice(), run = 0;
    for (i = 0; i < n; i++) {
      run += fillDiff[i];
      var canFill = run > 0;
      if (!canFill && !canEmpty[i]) return null;
      if (canFill && !canEmpty[i]) out[i] = 1;
      else if (!canFill && canEmpty[i]) out[i] = 0;
    }
    return out;
  }

  // Line logic over the whole grid: solve rows and columns until nothing changes.
  // { status: 'solved' | 'stuck' | 'broken', grid, steps } (steps = line passes)
  function solve(cl, n) {
    var g = new Array(n * n).fill(-1), dirty = [], steps = 0, i;
    for (i = 0; i < 2 * n; i++) dirty.push(true);
    var changed = true;
    while (changed) {
      changed = false;
      for (var li = 0; li < 2 * n; li++) {
        if (!dirty[li]) continue;
        dirty[li] = false;
        var isRow = li < n, x = isRow ? li : li - n, idx = [];
        for (i = 0; i < n; i++) idx.push(isRow ? x * n + i : i * n + x);
        var line = idx.map(function (q) { return g[q]; });
        var res = solveLine(line, isRow ? cl.rows[x] : cl.cols[x]);
        steps++;
        if (!res) return { status: 'broken', grid: g, steps: steps };
        for (i = 0; i < n; i++) {
          if (res[i] !== line[i]) {
            g[idx[i]] = res[i];
            changed = true;
            dirty[isRow ? n + i : i] = true;
          }
        }
      }
    }
    return { status: g.indexOf(-1) < 0 ? 'solved' : 'stuck', grid: g, steps: steps };
  }
  // Difficulty (v1.13.0): line logic in ROUNDS. Each round solves every row and
  // column once, using only what was known when the round began, so the number of
  // rounds is how many times you must go back over the grid, each step building on
  // the last. { solved, rounds, first (share of squares known after round 1),
  // easy (lines solved whole in round 1: full, empty, or exactly filled) }.
  // Normal R puzzles take 2-5 rounds at 10 x 10 (median 3, 52% known after
  // round 1); Hard needs HARD_ROUNDS and at most HARD_FIRST / HARD_EASY.
  function difficulty(cl, n) {
    var g = new Array(n * n).fill(-1), rounds = 0, first = 0, easy = 0, i;
    for (;;) {
      var ng = g.slice(), changed = false;
      for (var li = 0; li < 2 * n; li++) {
        var isRow = li < n, x = isRow ? li : li - n, idx = [];
        for (i = 0; i < n; i++) idx.push(isRow ? x * n + i : i * n + x);
        var line = idx.map(function (q) { return g[q]; });
        if (line.indexOf(-1) < 0) continue;
        var res = solveLine(line, isRow ? cl.rows[x] : cl.cols[x]);
        if (!res) return { solved: false, rounds: rounds, first: first, easy: easy };
        if (rounds === 0 && res.indexOf(-1) < 0) easy++;
        for (i = 0; i < n; i++) if (res[i] !== line[i] && ng[idx[i]] === -1) { ng[idx[i]] = res[i]; changed = true; }
      }
      rounds++;
      g = ng;
      if (rounds === 1) first = g.filter(function (v) { return v !== -1; }).length / (n * n);
      if (!changed || g.indexOf(-1) < 0) break;
    }
    return { solved: g.indexOf(-1) < 0, rounds: rounds, first: first, easy: easy };
  }
  // A grid is a fair puzzle when line logic alone reaches it (so it is the only answer).
  function lineSolvable(grid, n) {
    var r = solve(clues(grid, n), n);
    if (r.status !== 'solved') return false;
    for (var i = 0; i < n * n; i++) if (r.grid[i] !== grid[i]) return false;
    return true;
  }
  function widest(cl) {
    var m = 0;
    cl.rows.concat(cl.cols).forEach(function (c) { if (c.length > m) m = c.length; });
    return m;
  }

  // ---- random pictures ----
  // Noise, mirrored (left-right, both ways or turned), then smoothed twice so it forms blobs.
  function blob(n, rng) {
    var g = new Array(n * n).fill(0), r, c;
    var sym = Math.floor(rng() * 3), p = 0.42 + rng() * 0.14;
    for (r = 0; r < n; r++) for (c = 0; c < n; c++) g[r * n + c] = rng() < p ? 1 : 0;
    var half = Math.ceil(n / 2), last = n * n - 1;
    if (sym === 2) {
      for (r = 0; r <= last; r++) if (r > last - r) g[r] = g[last - r];       // turned half way round
    } else {
      for (r = 0; r < n; r++) for (c = half; c < n; c++) g[r * n + c] = g[r * n + n - 1 - c];   // left-right
      if (sym === 1) for (r = half; r < n; r++) for (c = 0; c < n; c++) g[r * n + c] = g[(n - 1 - r) * n + c];  // and top-bottom
    }
    for (var pass = 0; pass < 2; pass++) {
      var h = g.slice();
      for (r = 0; r < n; r++) {
        for (c = 0; c < n; c++) {
          var on = 0, all = 0;
          for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
            var rr = r + dr, cc = c + dc;
            if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
            all++; on += g[rr * n + cc];
          }
          if (on * 2 > all) h[r * n + c] = 1;
          else if (on * 2 < all) h[r * n + c] = 0;
        }
      }
      g = h;
    }
    return g;
  }
  function randomGrid(size, seed) {
    var rng = mulberry32((Math.imul(seed + 1, 2654435761) ^ (size * 7919)) >>> 0);
    for (var tries = 1; ; tries++) {
      var g = blob(size, rng), on = 0;
      for (var i = 0; i < g.length; i++) on += g[i];
      var fill = on / g.length;
      if (fill < 0.35 || fill > 0.66) continue;
      var cl = clues(g, size);
      if (widest(cl) > MAX_RUNS[size]) continue;
      if (lineSolvable(g, size)) return { grid: g, tries: tries };
    }
  }

  // Hard (v1.13.0): plain noise, half filled, smoothed once (no mirror), so the
  // picture has more small runs and fewer full or empty lines. Tried again until
  // it is 40-65% filled, fits HARD_RUNS, line logic solves it (one answer), and it
  // needs HARD_ROUNDS rounds with little known after round 1.
  function roughBlob(n, rng) {
    var g = new Array(n * n), r, c;
    for (r = 0; r < n * n; r++) g[r] = rng() < 0.5 ? 1 : 0;
    var h = g.slice();
    for (r = 0; r < n; r++) {
      for (c = 0; c < n; c++) {
        var on = 0, all = 0;
        for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
          var rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          all++; on += g[rr * n + cc];
        }
        if (on * 2 > all) h[r * n + c] = 1;
        else if (on * 2 < all) h[r * n + c] = 0;
      }
    }
    return h;
  }
  function hardGrid(size, seed) {
    var rng = mulberry32((Math.imul(seed + 7, 2246822519) ^ (size * 104729) ^ 0x4c4c) >>> 0);
    for (var tries = 1; ; tries++) {
      var g = roughBlob(size, rng), on = 0;
      for (var i = 0; i < g.length; i++) on += g[i];
      var fill = on / g.length;
      if (fill < 0.40 || fill > 0.65) continue;
      var cl = clues(g, size);
      if (widest(cl) > HARD_RUNS[size]) continue;
      var d = difficulty(cl, size);
      if (!d.solved || d.rounds < HARD_ROUNDS[size] || d.first > HARD_FIRST || d.easy > HARD_EASY) continue;
      return { grid: g, tries: tries, rounds: d.rounds };
    }
  }

  // ---- codes ----
  function pad(x, w) { x = String(x); while (x.length < w) x = '0' + x; return x; }
  function formatCode(kind, size, num) { return kind + size + '-' + pad(num, kind === 'N' ? 4 : 5); }
  function isHard(code) { return /^L/.test(String(code)); }
  function listOf(size) { return (Nonogram.PICTURES || []).filter(function (p) { return p.size === size; }); }
  function parseCode(text) {
    var m = /^\s*([NRL])\s*(5|10|15|20|25)\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var kind = m[1].toUpperCase(), size = +m[2], num = parseInt(m[3], 10);
    if (kind !== 'N' && num >= MAX_SEED) return null;
    if (kind === 'L' && HARD_SIZES.indexOf(size) < 0) return null;
    if (kind === 'N' && (num < 1 || num > listOf(size).length)) return null;
    return { kind: kind, size: size, num: num, code: formatCode(kind, size, num) };
  }
  // { code, size, kind, grid, clues, title, colors (per cell, '' when empty) }
  function fromCode(code) {
    var c = parseCode(code);
    if (!c) return null;
    var grid, title = '', colors = null, pic = null;
    if (c.kind === 'N') {
      pic = listOf(c.size)[c.num - 1];
      grid = pic.grid; title = pic.title; colors = pic.colors;
    } else if (c.kind === 'L') {
      grid = hardGrid(c.size, c.num).grid;
    } else {
      grid = randomGrid(c.size, c.num).grid;
    }
    return { code: c.code, kind: c.kind, size: c.size, hard: c.kind === 'L', grid: grid, clues: clues(grid, c.size), title: title, colors: colors };
  }
  function randomCode(size, rnd) {
    return formatCode('R', size, Math.floor((rnd || Math.random)() * MAX_SEED));
  }
  function hardCode(size, rnd) {
    return formatCode('L', size, Math.floor((rnd || Math.random)() * MAX_SEED));
  }
  function dateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  // Today's picture per size, the same for everyone that day, offline (from the list;
  // a random pattern from the date for a size with no pictures, 25 x 25).
  function dailyCode(size, date) {
    var list = listOf(size);
    if (!list.length) return formatCode('R', size, fnv(dateKey(date) + 'R' + size) % MAX_SEED);
    return formatCode('N', size, fnv(dateKey(date) + 'N' + size) % list.length + 1);
  }
  // Today's Hard puzzle per size (v1.13.0): an L code from the date.
  function dailyHardCode(size, date) {
    return formatCode('L', size, fnv(dateKey(date) + 'L' + size) % MAX_SEED);
  }

  // ---- the bundled pictures (pictures.js calls this) ----
  // A picture is rows of letters, '.' for empty; each letter is a colour of PALETTE.
  var PALETTE = {
    k: '#2b2b29', s: '#7d7d76', l: '#c9c9c2', w: '#ffffff', r: '#c8322b', p: '#e88aa0', o: '#e2802a', y: '#e9c23a',
    n: '#8a5a33', t: '#d9a878', g: '#4f9a3c', d: '#2f6b2a', c: '#6db8e0', b: '#2f63b3', v: '#7b4fa6', m: '#5a2a1a'
  };
  function addPictures(size, list) {
    if (!Nonogram.PICTURES) Nonogram.PICTURES = [];
    list.forEach(function (p) {
      var rows = p[1], grid = [], colors = [];
      if (rows.length !== size) throw new Error('picture ' + p[0] + ': ' + rows.length + ' rows');
      rows.forEach(function (line) {
        if (line.length !== size) throw new Error('picture ' + p[0] + ': row "' + line + '"');
        for (var i = 0; i < size; i++) {
          var ch = line[i];
          grid.push(ch === '.' ? 0 : 1);
          colors.push(ch === '.' ? '' : PALETTE[ch] || PALETTE.k);
        }
      });
      Nonogram.PICTURES.push({ size: size, title: p[0], rows: rows, grid: grid, colors: colors });
    });
  }

  // How to play: a tiny 5 x 5 heart.
  var EXAMPLE = ['.r.r.', 'rrrrr', 'rrrrr', '.rrr.', '..r..'];

  var Nonogram = {
    SIZES: SIZES, HARD_SIZES: HARD_SIZES, MAX_SEED: MAX_SEED, MAX_RUNS: MAX_RUNS, HARD_RUNS: HARD_RUNS,
    HARD_ROUNDS: HARD_ROUNDS, HARD_FIRST: HARD_FIRST, HARD_EASY: HARD_EASY,
    PALETTE: PALETTE, EXAMPLE: EXAMPLE, PICTURES: null,
    mulberry32: mulberry32, runs: runs, clues: clues, sameRuns: sameRuns, solveLine: solveLine, solve: solve,
    lineSolvable: lineSolvable, widest: widest, blob: blob, randomGrid: randomGrid, difficulty: difficulty,
    roughBlob: roughBlob, hardGrid: hardGrid, isHard: isHard,
    formatCode: formatCode, parseCode: parseCode, fromCode: fromCode, randomCode: randomCode, hardCode: hardCode, listOf: listOf,
    dateKey: dateKey, dailyCode: dailyCode, dailyHardCode: dailyHardCode, addPictures: addPictures, WORK: WORK
  };
  if (typeof module === 'object' && module.exports) module.exports = Nonogram;
  else root.Nonogram = Nonogram;
})(this);
