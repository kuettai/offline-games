// Tiptoe Field logic: boards, a no-guess solver, codes, daily.
// Loads in the page (window.Tiptoe) and in node (module.exports) for tests.
//
// A field is w x h cells, row by row (index r * w + c). Some cells hide a hazard.
// Square fields: 8 neighbours. Hex fields: 6 neighbours; odd rows sit half a cell
// to the right (pointy-top hexes).
//
// Every board is NO-GUESS: made from its seed, then checked by solve(): starting at
// the ringed start cell (always a 0), plain logic must open every safe cell. If it
// cannot, the next attempt from the same seed is tried. So a code is one board,
// the same on every phone.
//
// Codes (W is used by no other game): W<level><6 for hex>-<nnnnn>, like WE-01234 or WH6-00042.
// Do not change mulberry32, the attempt loop in make() or the solver's rules: every
// shared code would give another board.
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var MAX_TRIES = 3000;
  // Sizes fit a 320 px screen with no zoom or pan (cells about 22 px and up).
  var LEVELS = {
    sq: {
      E: { w: 9, h: 9, n: 10 },
      M: { w: 12, h: 14, n: 32 },
      H: { w: 14, h: 20, n: 58 }
    },
    hex: {
      E: { w: 8, h: 9, n: 10 },
      M: { w: 11, h: 13, n: 27 },
      H: { w: 13, h: 18, n: 48 }
    }
  };
  var LEVEL_NAMES = { E: 'Easy', M: 'Medium', H: 'Hard' };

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

  // ---- neighbours ----
  // The cells that touch cell i, as an array of indexes.
  function neighbours(w, h, hex, i) {
    var r = (i / w) | 0, c = i % w, out = [], d, k;
    if (hex) {
      d = r % 2 ? [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]] : [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
    } else {
      d = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
    }
    for (k = 0; k < d.length; k++) {
      var rr = r + d[k][0], cc = c + d[k][1];
      if (rr >= 0 && rr < h && cc >= 0 && cc < w) out.push(rr * w + cc);
    }
    return out;
  }
  function allNeighbours(w, h, hex) {
    var out = [];
    for (var i = 0; i < w * h; i++) out.push(neighbours(w, h, hex, i));
    return out;
  }
  // How many hazards touch each cell.
  function counts(mines, nb) {
    return mines.map(function (m, i) {
      var k = 0;
      for (var j = 0; j < nb[i].length; j++) k += mines[nb[i][j]];
      return k;
    });
  }

  // ---- the solver ----
  // Plays the board from the start cell by logic alone, knowing only what a player
  // sees: opened numbers and the total hazard count. Rules, simplest first:
  //   1. a number with all its hazards found: its other hidden neighbours are safe;
  //      a number with as many hidden neighbours as hazards left: they are all hazards.
  //   2. two numbers that share cells: what one says about the cells only it touches.
  //   3. every way the hazards can lie along the edge (and with the total count):
  //      a cell safe (or a hazard) in every way is safe (or a hazard).
  // Returns { solved, opened, rounds, rule3, known } (rule3: how many times rule 3 was needed;
  // known: per cell 0 hidden, 1 opened, 2 found to be a hazard).
  var ENUM_CELLS = 28, ENUM_NODES = 60000;
  function solve(mines, w, h, hex, start, nb) {
    nb = nb || allNeighbours(w, h, hex);
    var N = w * h, total = 0, i;
    for (i = 0; i < N; i++) total += mines[i];
    var num = counts(mines, nb);
    var st = new Int8Array(N);   // 0 hidden, 1 open, 2 hazard known
    var opened = 0, safeCount = N - total, flagged = 0, rounds = 0, deep = 0;
    function open(s) {
      var stack = [s];
      while (stack.length) {
        var x = stack.pop();
        if (st[x] !== 0) continue;
        if (mines[x]) throw new Error('solver opened a hazard');
        st[x] = 1; opened++;
        if (num[x] === 0) for (var j = 0; j < nb[x].length; j++) if (st[nb[x][j]] === 0) stack.push(nb[x][j]);
      }
    }
    function mark(x) { if (st[x] === 0) { st[x] = 2; flagged++; } }
    // A number's hidden neighbours and how many hazards are left among them.
    function constraintOf(x) {
      var u = [], need = num[x];
      for (var j = 0; j < nb[x].length; j++) {
        var y = nb[x][j];
        if (st[y] === 0) u.push(y); else if (st[y] === 2) need--;
      }
      return { cells: u, need: need };
    }
    function constraints() {
      var out = [];
      for (var x = 0; x < N; x++) {
        if (st[x] !== 1 || num[x] === 0) continue;
        var c = constraintOf(x);
        if (c.cells.length) out.push(c);
      }
      return out;
    }
    function apply(safe, haz) {
      var did = false;
      safe.forEach(function (x) { if (st[x] === 0) { open(x); did = true; } });
      haz.forEach(function (x) { if (st[x] === 0) { mark(x); did = true; } });
      return did;
    }
    function rule1(cs) {
      var safe = [], haz = [];
      cs.forEach(function (c) {
        if (c.need === 0) safe.push.apply(safe, c.cells);
        else if (c.need === c.cells.length) haz.push.apply(haz, c.cells);
      });
      return apply(safe, haz);
    }
    function rule2(cs) {
      var by = {}, safe = [], haz = [];
      cs.forEach(function (c, k) { c.cells.forEach(function (x) { (by[x] = by[x] || []).push(k); }); c.set = {}; c.cells.forEach(function (x) { c.set[x] = 1; }); });
      var seen = {};
      for (var a = 0; a < cs.length; a++) {
        var A = cs[a];
        for (var q = 0; q < A.cells.length; q++) {
          var list = by[A.cells[q]];
          for (var t = 0; t < list.length; t++) {
            var b = list[t];
            if (b === a || seen[a * 100000 + b]) continue;
            seen[a * 100000 + b] = 1;
            var B = cs[b];
            var onlyA = A.cells.filter(function (x) { return !B.set[x]; });
            var onlyB = B.cells.filter(function (x) { return !A.set[x]; });
            // A has at least need(A) - |onlyA| hazards in the shared cells, at most need(A).
            // If A - B needs all of A's own cells: those are hazards and B's own cells are safe.
            if (A.need - B.need === onlyA.length && onlyA.length + onlyB.length > 0) {
              haz.push.apply(haz, onlyA); safe.push.apply(safe, onlyB);
            }
          }
        }
      }
      return apply(safe, haz);
    }
    function rule3(cs) {
      // Group the edge cells into parts that share numbers.
      var cellIdx = {}, cells = [], parent = [];
      cs.forEach(function (c) { c.cells.forEach(function (x) { if (cellIdx[x] == null) { cellIdx[x] = cells.length; cells.push(x); parent.push(cells.length - 1); } }); });
      function find(a) { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }
      cs.forEach(function (c) { for (var j = 1; j < c.cells.length; j++) { var a = find(cellIdx[c.cells[0]]), b = find(cellIdx[c.cells[j]]); if (a !== b) parent[a] = b; } });
      var groups = {};
      cells.forEach(function (x, k) { var g = find(k); (groups[g] = groups[g] || { cells: [], cons: [] }).cells.push(x); });
      cs.forEach(function (c) { groups[find(cellIdx[c.cells[0]])].cons.push(c); });
      var parts = Object.keys(groups).map(function (g) { return groups[g]; });
      var hidden = 0;
      for (var x = 0; x < N; x++) if (st[x] === 0) hidden++;
      var interior = hidden - cells.length, left = total - flagged;
      // Each part: for each hazard count k, is each cell ever a hazard / ever safe.
      parts.forEach(function (p) { p.res = p.cells.length <= ENUM_CELLS ? enumerate(p) : null; });
      // Which counts of each part fit with the others and the interior (sets of counts).
      function countsOf(p) {
        if (!p.res) { var all = []; for (var k = 0; k <= p.cells.length; k++) all.push(k); return all; }
        return Object.keys(p.res).map(Number);
      }
      var sets = parts.map(countsOf);
      function sumsWithout(skip) {
        var acc = { 0: 1 };
        sets.forEach(function (s, k) {
          if (k === skip) return;
          var nx = {};
          Object.keys(acc).forEach(function (a) { s.forEach(function (v) { nx[+a + v] = 1; }); });
          acc = nx;
        });
        return Object.keys(acc).map(Number);
      }
      var safe = [], haz = [];
      parts.forEach(function (p, k) {
        if (!p.res) return;
        var others = sumsWithout(k);
        var ok = sets[k].filter(function (v) { return others.some(function (o) { var r = left - v - o; return r >= 0 && r <= interior; }); });
        p.cells.forEach(function (x, j) {
          var everM = false, everS = false;
          ok.forEach(function (v) { if (p.res[v].m[j]) everM = true; if (p.res[v].s[j]) everS = true; });
          if (ok.length && !everM) safe.push(x);
          else if (ok.length && !everS) haz.push(x);
        });
      });
      if (interior > 0) {
        var allSums = sumsWithout(-1).filter(function (v) { var r = left - v; return r >= 0 && r <= interior; });
        if (allSums.length && allSums.every(function (v) { return left - v === 0; })) {
          for (x = 0; x < N; x++) if (st[x] === 0 && cellIdx[x] == null) safe.push(x);
        } else if (allSums.length && allSums.every(function (v) { return left - v === interior; })) {
          for (x = 0; x < N; x++) if (st[x] === 0 && cellIdx[x] == null) haz.push(x);
        }
      }
      return apply(safe, haz);
    }
    // Every way the hazards can lie on one part. null when it takes too long.
    function enumerate(p) {
      var n = p.cells.length, pos = {}, k;
      p.cells.forEach(function (x, j) { pos[x] = j; });
      var cons = p.cons.map(function (c) { return { idx: c.cells.map(function (x) { return pos[x]; }), need: c.need }; });
      var of = []; for (k = 0; k < n; k++) of.push([]);
      cons.forEach(function (c, ci) { c.idx.forEach(function (j) { of[j].push(ci); }); });
      var val = new Int8Array(n), have = new Int16Array(cons.length), open_ = new Int16Array(cons.length);
      cons.forEach(function (c, ci) { open_[ci] = c.idx.length; });
      var res = {}, nodes = 0, mines_ = 0, aborted = false;
      function fits(j, v) {
        var l = of[j];
        for (var q = 0; q < l.length; q++) {
          var ci = l[q], hv = have[ci] + v, op = open_[ci] - 1;
          if (hv > cons[ci].need || hv + op < cons[ci].need) return false;
        }
        return true;
      }
      function set(j, v, d) { var l = of[j]; for (var q = 0; q < l.length; q++) { have[l[q]] += v * d; open_[l[q]] -= d; } }
      function go(j) {
        if (aborted) return;
        if (++nodes > ENUM_NODES) { aborted = true; return; }
        if (j === n) {
          var r = res[mines_] || (res[mines_] = { m: new Uint8Array(n), s: new Uint8Array(n) });
          for (var q = 0; q < n; q++) { if (val[q]) r.m[q] = 1; else r.s[q] = 1; }
          return;
        }
        for (var v = 0; v <= 1; v++) {
          if (!fits(j, v)) continue;
          val[j] = v; mines_ += v; set(j, v, 1);
          go(j + 1);
          set(j, v, -1); mines_ -= v; val[j] = 0;
        }
      }
      go(0);
      return aborted ? null : res;
    }
    open(start);
    while (opened < safeCount) {
      rounds++;
      var cs = constraints();
      if (rule1(cs)) continue;
      if (rule2(cs)) continue;
      deep++;
      if (!rule3(constraints())) break;
    }
    return { solved: opened === safeCount, opened: opened, rounds: rounds, rule3: deep, known: st };
  }

  // ---- making a board ----
  // The start cell sits in the middle half of the field; it and its neighbours are
  // never hazards, so the first tap opens an area.
  function make(shape, level, seed) {
    var L = LEVELS[shape][level], w = L.w, h = L.h, N = w * h, hex = shape === 'hex';
    var nb = allNeighbours(w, h, hex);
    var rng = mulberry32((Math.imul(seed + 1, 2654435761) ^ fnv(shape + level)) >>> 0);
    for (var t = 1; t <= MAX_TRIES; t++) {
      var r0 = Math.floor(h / 4 + rng() * (h / 2)), c0 = Math.floor(w / 4 + rng() * (w / 2));
      var start = r0 * w + c0, keep = {};
      keep[start] = 1;
      nb[start].forEach(function (x) { keep[x] = 1; });
      var free = [];
      for (var i = 0; i < N; i++) if (!keep[i]) free.push(i);
      for (i = 0; i < L.n; i++) {   // the first n of a shuffle
        var j = i + Math.floor(rng() * (free.length - i)), tmp = free[i];
        free[i] = free[j]; free[j] = tmp;
      }
      var mines = new Array(N).fill(0);
      for (i = 0; i < L.n; i++) mines[free[i]] = 1;
      var res = solve(mines, w, h, hex, start, nb);
      if (res.solved) return { mines: mines, start: start, tries: t, rule3: res.rule3 };
    }
    throw new Error('no board for ' + shape + level + ' ' + seed);
  }

  // ---- codes ----
  function pad(x, w) { x = String(x); while (x.length < w) x = '0' + x; return x; }
  function formatCode(level, hex, seed) { return 'W' + level + (hex ? '6' : '') + '-' + pad(seed, 5); }
  function parseCode(text) {
    var m = /^\s*W\s*([EMH])\s*(6?)\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var level = m[1].toUpperCase(), hex = m[2] === '6', seed = parseInt(m[3], 10);
    return { level: level, hex: hex, shape: hex ? 'hex' : 'sq', seed: seed, code: formatCode(level, hex, seed) };
  }
  var cache = {};
  // { code, level, hex, shape, w, h, n, seed, mines, start, nums, nb }
  function fromCode(code) {
    var c = parseCode(code);
    if (!c) return null;
    if (cache[c.code]) return cache[c.code];
    var L = LEVELS[c.shape][c.level], b = make(c.shape, c.level, c.seed);
    var nb = allNeighbours(L.w, L.h, c.hex);
    var out = { code: c.code, level: c.level, hex: c.hex, shape: c.shape, w: L.w, h: L.h, n: L.n, seed: c.seed,
      mines: b.mines, start: b.start, nums: counts(b.mines, nb), nb: nb, tries: b.tries };
    cache[c.code] = out;
    return out;
  }
  function randomCode(level, hex, rnd) { return formatCode(level, hex, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + pad(d.getMonth() + 1, 2) + pad(d.getDate(), 2);
  }
  // Today's board per level and shape, the same for everyone that day, offline.
  function dailyCode(level, hex, date) { return formatCode(level, hex, fnv(dateKey(date) + 'W' + level + (hex ? '6' : '')) % MAX_SEED); }

  // ---- play ----
  // Cells: 0 hidden, 1 open, 2 flagged. Opening a 0 opens its neighbours too.
  // Returns the cells opened, in order; { boom: i } when i is a hazard.
  function openCell(b, cells, i) {
    if (cells[i] !== 0) return { opened: [] };
    if (b.mines[i]) { cells[i] = 1; return { opened: [i], boom: i }; }
    var out = [], stack = [i];
    while (stack.length) {
      var x = stack.pop();
      if (cells[x] !== 0 || b.mines[x]) continue;
      cells[x] = 1; out.push(x);
      if (b.nums[x] === 0) for (var j = 0; j < b.nb[x].length; j++) if (cells[b.nb[x][j]] === 0) stack.push(b.nb[x][j]);
    }
    return { opened: out };
  }
  // Tap an open number whose flags match it: open the rest of its neighbours.
  function chord(b, cells, i) {
    if (cells[i] !== 1 || !b.nums[i]) return { opened: [] };
    var flags = 0, hid = [];
    b.nb[i].forEach(function (x) { if (cells[x] === 2) flags++; else if (cells[x] === 0) hid.push(x); });
    if (flags !== b.nums[i] || !hid.length) return { opened: [] };
    var out = [], boom = null;
    hid.forEach(function (x) {
      var r = openCell(b, cells, x);
      out.push.apply(out, r.opened);
      if (r.boom != null && boom == null) boom = r.boom;
    });
    return boom == null ? { opened: out } : { opened: out, boom: boom };
  }
  function isWon(b, cells) {
    for (var i = 0; i < cells.length; i++) if (!b.mines[i] && cells[i] !== 1) return false;
    return true;
  }

  // How to play: a small solved square field (3 rows of 5), 1 = hazard.
  var EXAMPLE = { w: 5, h: 3, mines: [0, 1, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0] };

  var Tiptoe = {
    LEVELS: LEVELS, LEVEL_NAMES: LEVEL_NAMES, MAX_SEED: MAX_SEED, EXAMPLE: EXAMPLE,
    mulberry32: mulberry32, fnv: fnv, neighbours: neighbours, allNeighbours: allNeighbours, counts: counts,
    solve: solve, make: make, formatCode: formatCode, parseCode: parseCode, fromCode: fromCode,
    randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode,
    openCell: openCell, chord: chord, isWon: isWon
  };
  if (typeof module === 'object' && module.exports) module.exports = Tiptoe;
  else root.Tiptoe = Tiptoe;
})(this);
