// Nonogram logic (v1.9.0): clues, a line solver, codes, random pictures, daily.
// Loads in the page (window.Nonogram) and in node (module.exports) for tests.
//
// A grid is an array of size*size cells, row by row: 1 = filled, 0 = empty.
// While solving, a cell is -1 (unknown), 0 (empty) or 1 (filled).
//
// Codes (letters no other game uses):
//   N<size>-<nnnn>  a picture from the bundled list (pictures.js), 1-based, append-only
//   R<size>-<nnnnn> a random picture made from a seed (0-99999)
// Do not change mulberry32, blob() or the attempt loop in random(): every shared
// R code would draw a different picture.
(function (root) {
  'use strict';
  var SIZES = [5, 10, 15];
  var MAX_SEED = 100000;
  // The widest clue a size may have, so the row clues fit beside the grid at 320 px.
  var MAX_RUNS = { 5: 3, 10: 4, 15: 4 };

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
  function solveLine(line, clue) {
    var n = line.length, k = clue.length, i, j, s, b;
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

  // ---- codes ----
  function pad(x, w) { x = String(x); while (x.length < w) x = '0' + x; return x; }
  function formatCode(kind, size, num) { return kind + size + '-' + pad(num, kind === 'N' ? 4 : 5); }
  function listOf(size) { return (Nonogram.PICTURES || []).filter(function (p) { return p.size === size; }); }
  function parseCode(text) {
    var m = /^\s*([NR])\s*(5|10|15)\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var kind = m[1].toUpperCase(), size = +m[2], num = parseInt(m[3], 10);
    if (kind === 'R' && num >= MAX_SEED) return null;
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
    } else {
      grid = randomGrid(c.size, c.num).grid;
    }
    return { code: c.code, kind: c.kind, size: c.size, grid: grid, clues: clues(grid, c.size), title: title, colors: colors };
  }
  function randomCode(size, rnd) {
    return formatCode('R', size, Math.floor((rnd || Math.random)() * MAX_SEED));
  }
  function dateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  // Today's picture per size, the same for everyone that day, offline (from the list).
  function dailyCode(size, date) {
    var list = listOf(size);
    return formatCode('N', size, fnv(dateKey(date) + 'N' + size) % list.length + 1);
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
    SIZES: SIZES, MAX_SEED: MAX_SEED, MAX_RUNS: MAX_RUNS, PALETTE: PALETTE, EXAMPLE: EXAMPLE, PICTURES: null,
    mulberry32: mulberry32, runs: runs, clues: clues, sameRuns: sameRuns, solveLine: solveLine, solve: solve,
    lineSolvable: lineSolvable, widest: widest, blob: blob, randomGrid: randomGrid,
    formatCode: formatCode, parseCode: parseCode, fromCode: fromCode, randomCode: randomCode, listOf: listOf,
    dateKey: dateKey, dailyCode: dailyCode, addPictures: addPictures
  };
  if (typeof module === 'object' && module.exports) module.exports = Nonogram;
  else root.Nonogram = Nonogram;
})(this);
