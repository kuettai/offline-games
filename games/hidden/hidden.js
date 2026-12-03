// Hidden Sums logic (no DOM): skeleton long division and long multiplication.
// A puzzle is a full worked sum, set out the school way, where most digits are
// hidden boxes and a few are printed as clues. Boxes are independent digits
// (repeats allowed); no number of two or more digits starts with 0.
// The shape (how long every row is and where it sits) is part of the puzzle.
//
// Modes: 'D' long division (dividend / divisor), 'M' long multiplication
// (top x bottom). Each mode has the same four parts: layout() builds the
// worksheet cells from the two numbers, solve() counts the number pairs that fit
// a shape + clues, make() picks the numbers, and stepHint() explains one box.
// A new mode adds those four and an entry in MODES.
(function (root) {
  'use strict';
  var P10 = [];
  for (var z = 0, v = 1; z <= 16; z++, v *= 10) P10.push(v);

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
      var j = Math.floor(rng() * (i + 1)), t = arr[i];
      arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function len(x) { return x < 10 ? 1 : String(x).length; }
  function dig(x, pos) { return Math.floor(x / P10[pos]) % 10; }
  function randDigits(n, rng, noZero) {   // an n-digit number, first digit 1-9
    var x = 1 + Math.floor(rng() * 9);
    for (var i = 1; i < n; i++) x = x * 10 + (noZero ? 1 + Math.floor(rng() * 9) : Math.floor(rng() * 10));
    return x;
  }
  function noZeroDigits(x) { return String(x).indexOf('0') < 0; }

  // ---- worksheet model ----
  // layout returns { cols, rows, cells, rules, marks } where each cell is
  // { key: 'row:col', r, c, v: digit, g: group, i: step/row index, pos: place from the right }.
  // rules: [{ r: under this row, c0, c1 }]; marks: [{ r, c, t: ')' | 'x' | '+' }].
  function addNum(L, r, endCol, value, g, i) {
    var s = String(value);
    for (var k = 0; k < s.length; k++) {
      var c = endCol - (s.length - 1 - k);
      L.cells.push({ key: r + ':' + c, r: r, c: c, v: +s[k], g: g, i: i, pos: s.length - 1 - k });
    }
    return endCol - s.length + 1;   // start column
  }

  // ---- long division ----
  // a = dividend, b = divisor. Every quotient digit is 1-9 so each step has a
  // product row (a 0 would skip one, and the layout would no longer be standard).
  function workD(N, d) {
    var s = String(N), k = len(d), n = s.length;
    var L0 = +s.slice(0, k) >= d ? k : k + 1;
    if (d < 1 || n < L0) return null;
    var m = n - L0 + 1, steps = [], P = +s.slice(0, L0), q = 0;
    for (var i = 0; i < m; i++) {
      var x = Math.floor(P / d);
      if (x < 1 || x > 9) return null;
      var R = P - x * d;
      steps.push({ P: P, x: x, prod: x * d, R: R });
      q = q * 10 + x;
      if (i < m - 1) P = R * 10 + +s[L0 + i];
    }
    return { N: N, d: d, k: k, n: n, L0: L0, m: m, q: q, r: steps[m - 1].R, steps: steps };
  }
  function layoutD(N, d) {
    var w = workD(N, d);
    if (!w) return null;
    var off = w.k + 1, L = { cols: w.k + 1 + w.n, rows: 2 + 2 * w.m, cells: [], rules: [], marks: [], work: w };
    addNum(L, 0, off + w.n - 1, w.q, 'q', 0);
    addNum(L, 1, w.k - 1, d, 'd', 0);
    L.marks.push({ r: 1, c: w.k, t: ')' });
    addNum(L, 1, off + w.n - 1, N, 'n', 0);
    for (var i = 0; i < w.m; i++) {
      var e = off + w.L0 - 1 + i, st = w.steps[i];
      var ps = i === 0 ? off : e - len(st.P) + 1;
      var s0 = addNum(L, 2 + 2 * i, e, st.prod, 'p', i);
      L.rules.push({ r: 2 + 2 * i, c0: Math.min(ps, s0), c1: e });
      if (i < w.m - 1) addNum(L, 3 + 2 * i, e + 1, w.steps[i + 1].P, 'P', i + 1);
      else addNum(L, 3 + 2 * i, e, w.r, 'r', 0);
    }
    return L;
  }

  // Counts the (dividend, divisor) pairs that fit the shape and clues.
  // It never tries every dividend: for each divisor it keeps only the quotient
  // digits whose product row has the right length and clues, then picks the
  // remainder and builds the quotient from its LAST digit up. With the lower
  // quotient digits t and the remainder r known, the difference above them is
  // floor((t*d + r) / 10^s), so each partial row is checked as soon as its
  // digit is chosen, and so is each dividend digit (N mod 10^s is known too).
  function solveD(sh, cl, limit, onSol) {
    var k = sh.k, m = sh.m, count = 0, nodes = 0;
    var dLo = P10[k - 1], dHi = P10[k] - 1;
    var allowed = [], d = 0, r = 0;
    function okClues(list, x) {
      for (var j = 0; j < list.length; j++) if (dig(x, list[j][0]) !== list[j][1]) return false;
      return true;
    }
    function dfs(i, t, pw) {
      var D = Math.floor((t * d + r) / pw), al = allowed[i];
      for (var a = 0; a < al.length; a++) {
        nodes++;
        var x = al[a], P = D + x * d;
        if (i >= 1) { if (len(P) !== sh.lP[i] || !okClues(cl.P[i], P)) continue; }
        else if (len(P) !== sh.L0 || (sh.L0 > k && Math.floor(P / 10) >= d)) continue;
        var t2 = t + x * pw, low = t2 * d + r;
        var nc = cl.nAt[m - 1 - i];
        if (nc != null && dig(low, m - 1 - i) !== nc) continue;
        if (i === 0) {
          if (len(low) !== sh.n || !okClues(cl.n, low)) continue;
          count++;
          if (onSol) onSol(low, d);
          if (count >= limit) return;
        } else {
          dfs(i - 1, t2, pw * 10);
          if (count >= limit) return;
        }
      }
    }
    for (d = dLo; d <= dHi && count < limit; d++) {
      if (!okClues(cl.d, d)) continue;
      var empty = false;
      allowed = [];
      for (var i = 0; i < m; i++) {
        var al = [];
        for (var x = 1; x <= 9; x++) {
          if (cl.q[i] != null && cl.q[i] !== x) continue;
          var pr = x * d;
          if (len(pr) === sh.lp[i] && okClues(cl.p[i], pr)) al.push(x);
        }
        if (!al.length) { empty = true; break; }
        allowed.push(al);
      }
      if (empty) continue;
      var rHi = Math.min(d - 1, P10[sh.lr] - 1);
      for (r = sh.lr === 1 ? 0 : P10[sh.lr - 1]; r <= rHi && count < limit; r++) {
        if (!okClues(cl.r, r)) continue;
        dfs(m - 1, 0, 1);
      }
    }
    return { count: count, nodes: nodes };
  }
  function shapeD(L) {
    var w = L.work, sh = { k: w.k, n: w.n, L0: w.L0, m: w.m, lp: [], lP: [0], lr: len(w.r) };
    for (var i = 0; i < w.m; i++) { sh.lp.push(len(w.steps[i].prod)); if (i) sh.lP.push(len(w.steps[i].P)); }
    return sh;
  }
  function cluesD(L, clues) {
    var w = L.work, cl = { d: [], n: [], nAt: [], q: [], p: [], P: [], r: [] };
    for (var i = 0; i < w.m; i++) { cl.p.push([]); cl.P.push([]); }
    L.cells.forEach(function (c) {
      if (clues[c.key] == null) return;
      var v = clues[c.key];
      if (c.g === 'q') cl.q[w.m - 1 - c.pos] = v;
      else if (c.g === 'n') { cl.n.push([c.pos, v]); cl.nAt[c.pos] = v; }
      else if (c.g === 'p') cl.p[c.i].push([c.pos, v]);
      else if (c.g === 'P') cl.P[c.i].push([c.pos, v]);
      else cl[c.g].push([c.pos, v]);
    });
    return cl;
  }

  // ---- long multiplication ----
  // a = top, b = bottom (every digit 1-9, so each has its partial product row).
  // With one bottom digit there are no partial rows: the answer is the only row.
  function layoutM(a, b) {
    if (!noZeroDigits(b)) return null;
    var nb = len(b), S = a * b, parts = [];
    for (var j = 0; j < nb; j++) parts.push(a * dig(b, j));
    var W = Math.max(len(S), len(a), nb + 1);
    parts.forEach(function (p, j) { W = Math.max(W, len(p) + j); });
    var cols = W + 1, e = cols - 1;
    var L = { cols: cols, rows: 0, cells: [], rules: [], marks: [], work: { a: a, b: b, nb: nb, S: S, parts: parts } };
    addNum(L, 0, e, a, 'a', 0);
    addNum(L, 1, e, b, 'b', 0);
    L.marks.push({ r: 1, c: 0, t: 'x' });
    var r = 2;
    L.rules.push({ r: 1, c0: 0, c1: e });
    if (nb > 1) {
      parts.forEach(function (p, j) {
        addNum(L, r, e - j, p, 'pp', j);
        if (j === nb - 1) L.marks.push({ r: r, c: 0, t: '+' });
        r++;
      });
      L.rules.push({ r: r - 1, c0: 0, c1: e });
    }
    addNum(L, r, e, S, 's', 0);
    L.rows = r + 1;
    return L;
  }
  function shapeM(L) {
    var w = L.work, sh = { na: len(w.a), nb: w.nb, lp: w.parts.map(len), ls: len(w.S) };
    return sh;
  }
  function cluesM(L, clues) {
    var w = L.work, cl = { a: [], b: [], pp: [], s: [], sAt: [] };
    for (var j = 0; j < w.nb; j++) cl.pp.push([]);
    L.cells.forEach(function (c) {
      if (clues[c.key] == null) return;
      var v = clues[c.key];
      if (c.g === 'b') cl.b[c.pos] = v;
      else if (c.g === 'pp') cl.pp[c.i].push([c.pos, v]);
      else if (c.g === 's') { cl.s.push([c.pos, v]); cl.sAt[c.pos] = v; }
      else cl.a.push([c.pos, v]);
    });
    return cl;
  }
  // For each top number, each bottom digit's row is checked on its own
  // (length and clues), then the rows are combined; the low digits of the
  // answer are fixed once the low rows are, so answer clues prune as it goes.
  function solveM(sh, cl, limit, onSol) {
    var count = 0, nodes = 0, nb = sh.nb, allowed = [], a = 0;
    function okClues(list, x) {
      for (var j = 0; j < list.length; j++) if (dig(x, list[j][0]) !== list[j][1]) return false;
      return true;
    }
    function dfs(j, acc, b) {
      if (j === nb) {
        if (len(acc) === sh.ls && okClues(cl.s, acc)) { count++; if (onSol) onSol(a, b); }
        return;
      }
      var al = allowed[j];
      for (var t = 0; t < al.length && count < limit; t++) {
        nodes++;
        var acc2 = acc + a * al[t] * P10[j];
        if (cl.sAt[j] != null && dig(acc2, j) !== cl.sAt[j]) continue;
        dfs(j + 1, acc2, b + al[t] * P10[j]);
      }
    }
    for (a = P10[sh.na - 1]; a < P10[sh.na] && count < limit; a++) {
      if (!okClues(cl.a, a)) continue;
      allowed = [];
      var empty = false;
      for (var j = 0; j < nb; j++) {
        var al = [];
        for (var x = 1; x <= 9; x++) {
          if (cl.b[j] != null && cl.b[j] !== x) continue;
          var p = a * x;
          if (nb > 1 ? (len(p) === sh.lp[j] && okClues(cl.pp[j], p)) : (len(p) === sh.ls && okClues(cl.s, p))) al.push(x);
        }
        if (!al.length) { empty = true; break; }
        allowed.push(al);
      }
      if (!empty) dfs(0, 0, 0);
    }
    return { count: count, nodes: nodes };
  }

  // ---- levels ----
  // D: dividend digits x divisor digits. M: top digits x bottom digits.
  // minimize: drop every clue the answer does not need (fewer clues, harder).
  var LEVELS = {
    D: {
      1: { label: 'Level 1', n: [4], k: 1, minimize: false },
      2: { label: 'Level 2', n: [5], k: 1, minimize: false },
      3: { label: 'Level 3', n: [5, 6], k: 2, minimize: false },
      4: { label: 'Level 4', n: [6, 7], k: 2, minimize: true }
    },
    M: {
      // Not 3 x 1: with one row, about half its digits must be printed
      // before only one answer fits, so little is left to work out.
      1: { label: 'Level 1', na: [2], nb: [2], minimize: true },
      2: { label: 'Level 2', na: [3], nb: [2], minimize: false },
      3: { label: 'Level 3', na: [4], nb: [2], minimize: false },
      4: { label: 'Level 4', na: [3, 4], nb: [3], minimize: true }
    }
  };
  function pickOf(arr, rng) { return arr[Math.floor(rng() * arr.length)]; }
  function numbersD(cfg, rng) {
    for (var t = 0; t < 5000; t++) {
      var k = cfg.k, n = pickOf(cfg.n, rng);
      var d = k === 1 ? 2 + Math.floor(rng() * 8) : randDigits(k, rng);
      if (k > 1 && d % 10 === 0 && rng() < 0.7) continue;   // fewer easy x10 divisors
      var N = randDigits(n, rng);
      var w = workD(N, d);
      if (w && w.m >= 2) return { a: N, b: d };
    }
    return null;
  }
  function numbersM(cfg, rng) {
    var na = pickOf(cfg.na, rng), nb = pickOf(cfg.nb, rng);
    var a = randDigits(na, rng);
    if (a % 10 === 0) a += 1 + Math.floor(rng() * 9);
    var b = randDigits(nb, rng, true);
    if (nb === 1 && b === 1) b = 2 + Math.floor(rng() * 8);
    return { a: a, b: b };
  }

  var MODES = {
    D: { name: 'Division', layout: layoutD, shape: shapeD, clues: cluesD, solve: solveD, numbers: numbersD, word: 'division' },
    M: { name: 'Multiplication', layout: layoutM, shape: shapeM, clues: cluesM, solve: solveM, numbers: numbersM, word: 'multiplication' }
  };

  // How many number pairs fit a layout's shape with these clues ({key: digit}).
  // opts.limit (default 2) stops early; opts.onSol(a, b) sees each one.
  function count(mode, L, clues, opts) {
    opts = opts || {};
    var M = MODES[mode];
    return M.solve(M.shape(L), M.clues(L, clues), opts.limit || 2, opts.onSol).count;
  }

  // Start with every box hidden. While another pair of numbers also fits,
  // print one digit where that other pair differs from the answer (seeded
  // pick, preferring rows with no clue yet), which rules that pair out. Then,
  // on levels that ask for it, drop each clue the answer does not need.
  // The solver proves exactly one pair fits at the end.
  function generate(mode, level, rng) {
    var M = MODES[mode], cfg = LEVELS[mode][level];
    for (var attempt = 1; attempt < 200; attempt++) {
      var nums = M.numbers(cfg, rng);
      if (!nums) continue;
      var L = M.layout(nums.a, nums.b);
      if (!L) continue;
      var sh = M.shape(L), clues = {}, byKey = {}, ok = false;
      L.cells.forEach(function (c) { byKey[c.key] = c; });
      for (var round = 0; round < L.cells.length; round++) {
        var alt = null;
        var res = M.solve(sh, M.clues(L, clues), 2, function (a, b) { if (!alt && (a !== nums.a || b !== nums.b)) alt = { a: a, b: b }; });
        if (res.count === 1 && !alt) { ok = true; break; }
        if (!alt) break;   // should not happen: the answer always fits
        var L2 = M.layout(alt.a, alt.b), diff = [];
        L2.cells.forEach(function (c) { if (byKey[c.key] && byKey[c.key].v !== c.v) diff.push(byKey[c.key]); });
        if (!diff.length) break;
        var rowsWith = {};
        Object.keys(clues).forEach(function (kk) { rowsWith[kk.split(':')[0]] = 1; });
        var fresh = diff.filter(function (c) { return !rowsWith[c.r]; });
        var c = pickOf(fresh.length ? fresh : diff, rng);
        clues[c.key] = c.v;
      }
      if (!ok) continue;
      if (cfg.minimize) {
        shuffle(Object.keys(clues), rng).forEach(function (kk) {
          var v = clues[kk];
          delete clues[kk];
          if (M.solve(sh, M.clues(L, clues), 2).count !== 1) clues[kk] = v;
        });
      }
      return { mode: mode, level: level, a: nums.a, b: nums.b, layout: L, clues: clues, attempts: attempt };
    }
    return null;
  }

  // Does a full grid ({key: digit}) match the answer? Since only one pair of
  // numbers fits, matching the answer is the same as a working that is right.
  function wrongBoxes(p, grid) {
    var n = 0;
    p.layout.cells.forEach(function (c) {
      if (p.clues[c.key] != null) return;
      if (grid[c.key] != null && grid[c.key] !== c.v) n++;
    });
    return n;
  }
  function boxes(p) { return p.layout.cells.filter(function (c) { return p.clues[c.key] == null; }); }

  // ---- hints ----
  // One step of the working, with the box you need as '?', from the answer
  // (so it can never contradict it). It picks the first box (in working order)
  // that is empty or wrong. Returns { key, text, eq: [left, op, right, result] } or null.
  function order(p) {
    // Working order: division goes step by step (quotient digit, product,
    // the row below), then the divisor and dividend; multiplication goes row
    // by row (bottom digit, its row), then the answer, then the top.
    var rank = function (c) {
      if (p.mode === 'D') {
        var w = p.layout.work, i = c.g === 'q' ? w.m - 1 - c.pos : c.i;
        var base = { q: 0, p: 1, P: 2, r: 2 };
        if (c.g in base) return (c.g === 'P' ? i - 1 : (c.g === 'r' ? w.m - 1 : i)) * 10 + base[c.g];
        return 1000 + (c.g === 'd' ? 0 : 100);
      }
      var bb = { b: 0, pp: 1 };
      if (c.g in bb) return (c.g === 'b' ? c.pos : c.i) * 10 + bb[c.g];
      return 1000 + (c.g === 's' ? 0 : 100);
    };
    return boxes(p).slice().sort(function (x, y) { return rank(x) - rank(y) || y.pos - x.pos; });
  }
  function stepHint(p, grid) {
    var todo = order(p).filter(function (c) { return grid[c.key] !== c.v; });
    if (!todo.length) return null;
    // eq: the same step as a JavaScript test with ? for ans (used by the tests).
    var c = todo[0], w = p.layout.work, text, eq, ans;
    if (p.mode === 'D') {
      var i = c.g === 'q' ? w.m - 1 - c.pos : (c.g === 'r' ? w.m - 1 : (c.g === 'P' ? c.i - 1 : c.i));
      var st = w.steps[i], nth = 'Step ' + (i + 1) + ': ';
      if (c.g === 'q') { ans = st.x; eq = w.d + '*?===' + st.prod; text = nth + w.d + ' \u00d7 ? = ' + st.prod + '. That ? is the quotient digit.'; }
      else if (c.g === 'p') { ans = st.prod; eq = w.d + '*' + st.x + '===?'; text = nth + w.d + ' \u00d7 ' + st.x + ' = ?'; }
      else if (c.g === 'P') {
        var down = +String(w.N)[w.L0 + i];
        ans = w.steps[i + 1].P; eq = '(' + st.P + '-' + st.prod + ')*10+' + down + '===?';
        text = nth + st.P + ' \u2212 ' + st.prod + ' = ' + st.R + ', then bring down the ' + down + ': ?';
      } else if (c.g === 'r') { ans = w.r; eq = st.P + '-' + st.prod + '===?'; text = nth + st.P + ' \u2212 ' + st.prod + ' = ? (the remainder)'; }
      else if (c.g === 'd') { ans = w.d; eq = '?*' + w.steps[0].x + '===' + w.steps[0].prod; text = 'The divisor: ? \u00d7 ' + w.steps[0].x + ' = ' + w.steps[0].prod + '.'; }
      else { ans = w.N; eq = w.q + '*' + w.d + '+' + w.r + '===?'; text = 'The dividend is quotient \u00d7 divisor + remainder: ' + w.q + ' \u00d7 ' + w.d + ' + ' + w.r + ' = ?'; }
    } else {
      var a = w.a, nb = w.nb;
      if (c.g === 'b') {
        var p0 = nb > 1 ? w.parts[c.pos] : w.S, a0 = a % 10, t = p0 % 10;
        var can = [];
        for (var x = 1; x <= 9; x++) if ((a0 * x) % 10 === t) can.push(x);
        ans = dig(w.b, c.pos); eq = '(' + a0 + '*?)%10===' + t;
        text = 'Last digit, ' + (nb > 1 ? 'row ' + (c.pos + 1) : 'the answer') + ': ' + a0 + ' \u00d7 ? ends in ' + t + '.' +
          (can.length > 1 ? ' So ? is ' + can.slice(0, -1).join(', ') + ' or ' + can[can.length - 1] + '.' : '');
      } else if (c.g === 'pp') { ans = w.parts[c.i]; eq = a + '*' + dig(w.b, c.i) + '===?'; text = 'Row ' + (c.i + 1) + ': ' + a + ' \u00d7 ' + dig(w.b, c.i) + ' = ?'; }
      else if (c.g === 's') {
        var rows = w.parts.map(function (x, j) { return x * P10[j]; });
        ans = w.S; eq = rows.join('+') + '===?';
        text = (nb > 1 ? 'Add the rows: ' + rows.join(' + ') : a + ' \u00d7 ' + w.b) + ' = ?';
      } else { ans = a; eq = '?*' + w.b + '===' + w.S; text = 'The top: ? \u00d7 ' + w.b + ' = ' + w.S + '.'; }
    }
    return { key: c.key, text: text, eq: eq, ans: ans };
  }

  // ---- codes ----
  // "D2-01234": D = division, level 2, seed 01234. "M3-00042": multiplication.
  var MAX_SEED = 100000;
  function pad5(n) { var s = String(n); while (s.length < 5) s = '0' + s; return s; }
  function formatCode(mode, level, seed) { return mode + level + '-' + pad5(seed); }
  // Accepts "D2-01234", "d2 1234", "M3#7", "D201234". Null if not a code.
  function parseCode(text) {
    var m = /^\s*([DM])\s*([1-4])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var mode = m[1].toUpperCase(), level = +m[2], seed = parseInt(m[3], 10);
    return { mode: mode, level: level, seed: seed, code: formatCode(mode, level, seed) };
  }
  var cache = {};
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    if (cache[c.code]) return cache[c.code];
    var g = generate(c.mode, c.level, mulberry32((c.seed * 16 + (c.mode === 'M' ? 8 : 0) + c.level) >>> 0));
    if (!g) return null;
    g.code = c.code; g.seed = c.seed;
    cache[c.code] = g;
    return g;
  }
  function randomCode(mode, level, rnd) { return formatCode(mode, level, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function dailyCode(mode, level, date) {
    var s = dateKey(date) + 'H' + mode + level, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(mode, level, h % MAX_SEED);
  }

  var Hidden = {
    LEVELS: LEVELS, MODES: MODES, workD: workD, layoutD: layoutD, layoutM: layoutM,
    layout: function (mode, a, b) { return MODES[mode].layout(a, b); },
    count: count, generate: generate, wrongBoxes: wrongBoxes, boxes: boxes, stepHint: stepHint,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode,
    dateKey: dateKey, dailyCode: dailyCode, mulberry32: mulberry32
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Hidden;
  else root.Hidden = Hidden;
})(typeof window !== 'undefined' ? window : globalThis);
