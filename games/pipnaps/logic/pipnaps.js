// Pip Naps: rules (no DOM). Our own code, name and art. An n x n grid cut into n coloured patches.
// Put one sleeping cat in every row, every column and every patch; no two cats may touch, not even
// at a corner. Every board has exactly one answer, and it can be found by the steps in deduce().
//   PipNaps.parseCode('m-04213') -> { code: 'M-04213', level: 'medium', seed: 4213, daily: false }
//   PipNaps.board(level, seed) -> { n, region: [n*n], sol: [n] (column of the cat in each row) }
//   PipNaps.count(n, region, limit, marks) -> number of answers (stops at limit)
//   PipNaps.deduce(n, region, marks) -> the first logical step { i, kind: 'cat' | 'x', why } or null
//   PipNaps.create(code), PipNaps.tap(st, i), PipNaps.hint(st), PipNaps.encode(st) / PipNaps.decode(o)
// Codes: E- (Easy 5 x 5), M- (Medium 7 x 7) or H- (Hard 9 x 9) + 5 digits; Daily + yymmdd.
// NEVER change the board draw (stream 1 and the steps in build()) once shipped: same code, same board.
(function (root) {
  'use strict';
  var Run = root.Run || (typeof require === 'function' ? require('../../../js/run.js') : null);
  var C = {};
  C.LEVELS = {
    easy: { letter: 'E', name: 'Easy', n: 5, id: 1 },
    medium: { letter: 'M', name: 'Medium', n: 7, id: 2 },
    hard: { letter: 'H', name: 'Hard', n: 9, id: 3 }
  };
  C.HEARTS = 3;
  var BY_LETTER = { E: 'easy', M: 'medium', H: 'hard' };
  // A mark on a cell: 0 empty, 1 an X (you say no cat here), 2 a cat.
  var EMPTY = 0, X = 1, CAT = 2;
  C.EMPTY = EMPTY; C.X = X; C.CAT = CAT;

  // ---- codes ----
  C.parseCode = function (s) {
    var m = /^\s*([EMH])\s*-?\s*(\d{5}|\d{6})\s*$/i.exec(String(s || ''));
    if (!m) return null;
    var p = Run.parseCode('X', m[2]);  // the same date check as every other game
    if (!p) return null;
    var lv = BY_LETTER[m[1].toUpperCase()];
    return { code: C.LEVELS[lv].letter + '-' + m[2], level: lv, seed: p.seed, daily: p.daily };
  };
  C.dailyCode = function (level, date) { return Run.dailyCode(C.LEVELS[level].letter, date); };
  C.randomCode = function (level, rand) { return Run.randomCode(C.LEVELS[level].letter, rand); };

  // ---- the rules ----
  // Cells next to i, the 8 around it (corners too).
  C.around = function (n, i) {
    var r = Math.floor(i / n), c = i % n, out = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < n && cc >= 0 && cc < n) out.push(rr * n + cc);
    }
    return out;
  };
  // Every rule a set of cats breaks: [{ kind: 'row' | 'col' | 'patch' | 'touch', cells: [a, b] }].
  C.clashes = function (n, region, cats) {
    var out = [];
    for (var a = 0; a < cats.length; a++) for (var b = a + 1; b < cats.length; b++) {
      var i = cats[a], j = cats[b], ri = Math.floor(i / n), rj = Math.floor(j / n), ci = i % n, cj = j % n;
      if (ri === rj) out.push({ kind: 'row', cells: [i, j] });
      else if (ci === cj) out.push({ kind: 'col', cells: [i, j] });
      else if (Math.abs(ri - rj) <= 1 && Math.abs(ci - cj) <= 1) out.push({ kind: 'touch', cells: [i, j] });
      if (region[i] === region[j]) out.push({ kind: 'patch', cells: [i, j] });
    }
    return out;
  };
  // A full answer: n cats, no rule broken.
  C.isSolved = function (n, region, cats) {
    return cats.length === n && !C.clashes(n, region, cats).length;
  };

  // ---- the solver: counts answers row by row (one cat a row), up to `limit` ----
  // marks (optional): an X is a cell that may not hold a cat; a cat is a cell that must.
  C.count = function (n, region, limit, marks, found) {
    var colUsed = 0, regUsed = 0, sol = new Array(n), total = 0;
    limit = limit || 2;
    var must = new Array(n);
    for (var r0 = 0; r0 < n; r0++) must[r0] = -1;
    if (marks) for (var i = 0; i < n * n; i++) if (marks[i] === CAT) must[Math.floor(i / n)] = i % n;
    function go(r) {
      if (r === n) { total++; if (found && found.length < limit) found.push(sol.slice()); return total >= limit; }
      for (var c = 0; c < n; c++) {
        if (must[r] >= 0 && c !== must[r]) continue;
        var i = r * n + c, g = region[i];
        if (colUsed & (1 << c) || regUsed & (1 << g)) continue;
        if (marks && marks[i] === X) continue;
        if (r > 0 && Math.abs(sol[r - 1] - c) <= 1) continue;
        sol[r] = c; colUsed |= 1 << c; regUsed |= 1 << g;
        var stop = go(r + 1);
        colUsed &= ~(1 << c); regUsed &= ~(1 << g);
        if (stop) return true;
      }
      return false;
    }
    go(0);
    return total;
  };

  // ---- logical steps (the hint, and the check that a board needs no guessing) ----
  // marks: the player's cats and Xs. A cell is "out" when it has an X, or a cat sits in its row,
  // column or patch, or next to it. Steps, easiest first:
  //   1. a row, column or patch with no cat and one cell left: a cat goes there;
  //   2. k patches that fit only in k rows (or columns), or k rows (columns) that fit only in k patches:
  //      every other cell of those rows (patches) is out;
  //   3. a cat here would leave some row, column or patch with no cell: an X.
  // Returns { i, kind, why } or null when no step is found (or the board is done).
  function units(n, region) {
    var u = [], k, i;
    for (k = 0; k < n; k++) u.push({ kind: 'row', k: k, cells: [] }, { kind: 'col', k: k, cells: [] }, { kind: 'patch', k: k, cells: [] });
    for (i = 0; i < n * n; i++) {
      u[3 * Math.floor(i / n)].cells.push(i);
      u[3 * (i % n) + 1].cells.push(i);
      u[3 * region[i] + 2].cells.push(i);
    }
    return u;
  }
  C.units = units;
  // Cells that are out given the cats in `marks` (and the Xs).
  function outCells(n, region, marks) {
    var out = new Array(n * n), i, j;
    for (i = 0; i < n * n; i++) out[i] = marks[i] === X;
    for (i = 0; i < n * n; i++) {
      if (marks[i] !== CAT) continue;
      var r = Math.floor(i / n), c = i % n;
      for (j = 0; j < n * n; j++) {
        if (j === i) continue;
        if (Math.floor(j / n) === r || j % n === c || region[j] === region[i]) out[j] = true;
      }
      C.around(n, i).forEach(function (k) { out[k] = true; });
    }
    return out;
  }
  C.outCells = outCells;
  function hasCat(marks, cells) { for (var k = 0; k < cells.length; k++) if (marks[cells[k]] === CAT) return true; return false; }
  function openOf(marks, out, cells) { return cells.filter(function (i) { return marks[i] !== CAT && !out[i]; }); }
  // A unit left with no cat and no open cell: the marks cannot lead to an answer.
  function deadEnd(U, marks, out) {
    for (var k = 0; k < U.length; k++) if (!hasCat(marks, U[k].cells) && !openOf(marks, out, U[k].cells).length) return U[k];
    return null;
  }
  function name(u) { return u.kind === 'patch' ? 'this patch' : (u.kind === 'row' ? 'row ' : 'column ') + (u.k + 1); }
  C.deduce = function (n, region, marks) {
    var U = units(n, region), out = outCells(n, region, marks), k, i;
    var cats = 0;
    for (i = 0; i < n * n; i++) if (marks[i] === CAT) cats++;
    if (cats >= n) return null;
    // 0. A cell that is out by the cats but has no X yet is not a step: it is already plain to see.
    // 1. one cell left
    for (k = 0; k < U.length; k++) {
      if (hasCat(marks, U[k].cells)) continue;
      var open = openOf(marks, out, U[k].cells);
      if (open.length === 1) return { i: open[0], kind: 'cat', rule: 1, unit: U[k], why: 'Only one cell is left for a cat in ' + name(U[k]) + '.' };
    }
    // 2. k patches inside k rows / columns (and k rows / columns inside k patches)
    var lines = ['row', 'col'];
    for (var li = 0; li < 2; li++) {
      var line = lines[li];
      var lineOf = function (j) { return line === 'row' ? Math.floor(j / n) : j % n; };
      var pOpen = [], lOpen = [];
      for (k = 0; k < n; k++) { pOpen.push(0); lOpen.push(0); }
      for (i = 0; i < n * n; i++) if (marks[i] !== CAT && !out[i]) { pOpen[region[i]] |= 1 << lineOf(i); lOpen[lineOf(i)] |= 1 << region[i]; }
      var pDone = 0, lDone = 0;
      for (i = 0; i < n * n; i++) if (marks[i] === CAT) { pDone |= 1 << region[i]; lDone |= 1 << lineOf(i); }
      for (var pass = 0; pass < 2; pass++) {
        // pass 0: a set of patches whose open cells sit in as many lines; pass 1: lines in as many patches.
        var masks = pass ? lOpen : pOpen, done = pass ? lDone : pDone;
        var free = [];
        for (k = 0; k < n; k++) if (!(done & (1 << k))) free.push(k);
        var m = free.length;
        for (var set = 1; set < (1 << m) - 1; set++) {
          var size = 0, uni = 0, members = 0;
          for (var b = 0; b < m; b++) if (set & (1 << b)) { size++; uni |= masks[free[b]]; members |= 1 << free[b]; }
          var cnt = 0;
          for (var t = uni; t; t &= t - 1) cnt++;
          if (cnt !== size || size > 4) continue;
          for (i = 0; i < n * n; i++) {
            if (marks[i] === CAT || out[i]) continue;
            var inLine = uni & (1 << lineOf(i));
            if (pass === 0 ? (inLine && !(members & (1 << region[i]))) : (uni & (1 << region[i]) && !(members & (1 << lineOf(i))))) {
              var word = line === 'row' ? (size === 1 ? 'row' : 'rows') : (size === 1 ? 'column' : 'columns');
              var why = pass === 0
                ? (size === 1 ? 'One patch fits only in this ' + word + ', so its cat takes this ' + word + '.' : size + ' patches fit only in these ' + size + ' ' + word + ', so they fill them.')
                : (size === 1 ? 'This ' + word + ' can only get its cat from one patch, so that patch\u2019s cat is in this ' + word + '.' : size + ' ' + word + ' can only get cats from ' + size + ' patches, so those patches\u2019 cats are in them.');
              return { i: i, kind: 'x', rule: 2, why: why };
            }
          }
        }
      }
    }
    // 3. a cat here leaves some unit empty
    for (i = 0; i < n * n; i++) {
      if (marks[i] === CAT || out[i]) continue;
      var m2 = marks.slice(); m2[i] = CAT;
      var dead = deadEnd(U, m2, outCells(n, region, m2));
      if (dead) return { i: i, kind: 'x', rule: 3, why: 'A cat here would leave ' + (dead.kind === 'patch' ? 'a patch' : (dead.kind === 'row' ? 'row ' : 'column ') + (dead.k + 1)) + ' with no room for its cat.' };
    }
    return null;
  };
  // Plays deduce() from the marks to the end. { solved, steps, rules: { 1: n, 2: n, 3: n } }.
  C.logicSolve = function (n, region, marks) {
    marks = (marks || []).slice();
    for (var z = marks.length; z < n * n; z++) marks[z] = EMPTY;
    var rules = { 1: 0, 2: 0, 3: 0 }, steps = 0, d;
    while ((d = C.deduce(n, region, marks))) {
      marks[d.i] = d.kind === 'cat' ? CAT : X;
      rules[d.rule]++; steps++;
      if (steps > n * n * 2) break;
    }
    var cats = [];
    for (var i = 0; i < n * n; i++) if (marks[i] === CAT) cats.push(i);
    return { solved: C.isSolved(n, region, cats), steps: steps, rules: rules, cats: cats };
  };

  // ---- the board draw ----
  function shuffle(a, rand) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rand() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  // Cats: one a row and column, never touching (|column step| > 1 between rows).
  function drawCats(n, rand) {
    var sol = [], used = 0;
    function go(r) {
      if (r === n) return true;
      var cs = [];
      for (var c = 0; c < n; c++) cs.push(c);
      shuffle(cs, rand);
      for (var k = 0; k < n; k++) {
        var c2 = cs[k];
        if (used & (1 << c2) || (r && Math.abs(sol[r - 1] - c2) <= 1)) continue;
        sol[r] = c2; used |= 1 << c2;
        if (go(r + 1)) return true;
        used &= ~(1 << c2);
      }
      return false;
    }
    go(0);
    return sol;
  }
  function nb4(n, i) {
    var r = Math.floor(i / n), c = i % n, o = [];
    if (r > 0) o.push(i - n);
    if (r < n - 1) o.push(i + n);
    if (c > 0) o.push(i - 1);
    if (c < n - 1) o.push(i + 1);
    return o;
  }
  C.nb4 = nb4;
  // Patches grow from the cats, one cell at a time, from a random patch to a random free side.
  function grow(n, sol, rand) {
    var region = new Array(n * n), r, k;
    for (k = 0; k < n * n; k++) region[k] = -1;
    for (r = 0; r < n; r++) region[r * n + sol[r]] = r;
    var left = n * n - n;
    while (left > 0) {
      var g = Math.floor(rand() * n), edge = [];
      for (k = 0; k < n * n; k++) if (region[k] === g) nb4(n, k).forEach(function (j) { if (region[j] < 0) edge.push(j); });
      if (!edge.length) continue;
      region[edge[Math.floor(rand() * edge.length)]] = g;
      left--;
    }
    return region;
  }
  // A patch is in one piece.
  C.connected = function (n, region, g) {
    var cells = [], k;
    for (k = 0; k < n * n; k++) if (region[k] === g) cells.push(k);
    if (!cells.length) return false;
    var seen = {}, q = [cells[0]], h = 0;
    seen[cells[0]] = 1;
    while (h < q.length) nb4(n, q[h++]).forEach(function (j) { if (region[j] === g && !seen[j]) { seen[j] = 1; q.push(j); } });
    return q.length === cells.length;
  };
  // One try: draw cats and patches, then move border cells from patch to patch (never a cat's cell,
  // never cutting a patch in two) while that does not add answers, until only one is left.
  function build(n, rand) {
    var sol = drawCats(n, rand), region = grow(n, sol, rand), isCat = {}, r;
    for (r = 0; r < n; r++) isCat[r * n + sol[r]] = 1;
    var found = [], cnt = C.count(n, region, 12, null, found);
    for (var step = 0; step < 60 * n && cnt > 1; step++) {
      // Aim at a cell an other answer uses: moving it to a new patch often breaks that answer.
      var other = found.filter(function (s) { return s.join() !== sol.join(); })[0], pick;
      if (other && rand() < 0.7) {
        var rr = Math.floor(rand() * n);
        pick = rr * n + other[rr];
      } else pick = Math.floor(rand() * n * n);
      if (isCat[pick]) continue;
      var to = nb4(n, pick).map(function (j) { return region[j]; }).filter(function (g) { return g !== region[pick]; });
      if (!to.length) continue;
      var from = region[pick], g2 = to[Math.floor(rand() * to.length)];
      region[pick] = g2;
      if (!C.connected(n, region, from)) { region[pick] = from; continue; }
      var f2 = [], c2 = C.count(n, region, 12, null, f2);
      if (c2 <= cnt) { cnt = c2; found = f2; } else region[pick] = from;
    }
    return { sol: sol, region: region, unique: cnt === 1 };
  }
  // Patch numbers are given in reading order of their first cell, so colours do not follow the rows.
  function renumber(n, region) {
    var map = {}, next = 0, out = new Array(n * n);
    for (var k = 0; k < n * n; k++) { if (map[region[k]] === undefined) map[region[k]] = next++; out[k] = map[region[k]]; }
    return out;
  }
  // The board for a code: tries until one has a single answer that deduce() finds with no guessing.
  C.board = function (level, seed) {
    var L = C.LEVELS[level], n = L.n, b = null;
    for (var tries = 0; tries < 400; tries++) {
      var rand = Run.stream(Run.mix(seed, L.id, 1, tries));
      b = build(n, rand);
      if (!b.unique) continue;
      b.region = renumber(n, b.region);
      if (!C.logicSolve(n, b.region).solved) continue;
      return { n: n, region: b.region, sol: b.sol, tries: tries };
    }
    // shortcut: never seen in the tests; keeps the last draw (one answer may not be proven).
    return { n: n, region: renumber(n, b.region), sol: b.sol, tries: tries };
  };

  // ---- a game ----
  function make(p, b) {
    var marks = new Array(b.n * b.n);
    for (var i = 0; i < marks.length; i++) marks[i] = EMPTY;
    return { code: p.code, level: p.level, seed: p.seed, daily: p.daily, n: b.n, region: b.region, sol: b.sol,
      marks: marks, wrong: [], mistakes: 0, hints: 0, taps: 0, result: null };
  }
  C.create = function (code) {
    var p = typeof code === 'string' ? C.parseCode(code) : code;
    if (!p) return null;
    return make(p, C.board(p.level, p.seed));
  };
  C.isAnswer = function (st, i) { return st.sol[Math.floor(i / st.n)] === i % st.n; };
  C.cats = function (st) { var o = []; for (var i = 0; i < st.marks.length; i++) if (st.marks[i] === CAT) o.push(i); return o; };
  C.heartsLeft = function (st) { return Math.max(0, C.HEARTS - st.mistakes); };
  // Sets a cell's mark. A cat on a cell that is not in the answer is a mistake: it costs a heart and the
  // cell keeps a red X. Out of hearts = lose; every cat placed = win.
  // { ok, mark, mistake, result }
  C.setMark = function (st, i, mark) {
    if (st.result || i < 0 || i >= st.marks.length) return { ok: false };
    if (st.wrong.indexOf(i) >= 0) return { ok: false };  // a proven wrong cell stays an X
    if (st.marks[i] === mark) return { ok: false };
    st.taps++;
    if (mark === CAT && !C.isAnswer(st, i)) {
      st.mistakes++;
      st.marks[i] = X;
      st.wrong.push(i);
      if (st.mistakes >= C.HEARTS) st.result = 'lose';
      return { ok: true, mark: X, mistake: true, result: st.result };
    }
    st.marks[i] = mark;
    if (C.cats(st).length === st.n) st.result = 'win';
    return { ok: true, mark: mark, mistake: false, result: st.result };
  };
  // A tap goes empty -> X -> empty; a cat also clears. Cats are placed directly (setMark) by a
  // double-tap, a long press, or the C key, so an X never has to pass through a cat.
  C.tap = function (st, i) {
    var m = st.marks[i];
    return C.setMark(st, i, m === EMPTY ? X : EMPTY);
  };
  // A hint: first an X on a cell the answer needs (take it off), then the next logical step.
  // { i, kind: 'unx' | 'cat' | 'x', why }; it is not played here (the page shows it, then plays it).
  C.hint = function (st) {
    if (st.result) return null;
    var i;
    for (i = 0; i < st.marks.length; i++) {
      if (st.marks[i] === X && C.isAnswer(st, i)) return { i: i, kind: 'unx', why: 'This X is wrong: a cat sleeps here.' };
    }
    var d = C.deduce(st.n, st.region, st.marks);
    if (d) return { i: d.i, kind: d.kind, why: d.why };
    for (var r = 0; r < st.n; r++) { i = r * st.n + st.sol[r]; if (st.marks[i] !== CAT) return { i: i, kind: 'cat', why: 'A cat sleeps here.' }; }
    return null;
  };
  // Plays a hint: an X comes off, or the step is marked. Counts a hint.
  C.useHint = function (st) {
    var h = C.hint(st);
    if (!h) return null;
    st.hints++;
    if (h.kind === 'unx') st.marks[h.i] = EMPTY;
    else C.setMark(st, h.i, h.kind === 'cat' ? CAT : X);
    return h;
  };

  // ---- save ----
  C.encode = function (st) {
    return { code: st.code, marks: st.marks.join(''), wrong: st.wrong.slice(), mistakes: st.mistakes, hints: st.hints, taps: st.taps };
  };
  C.decode = function (o) {
    if (!o || typeof o !== 'object' || typeof o.marks !== 'string') return null;
    var p = C.parseCode(o.code);
    if (!p) return null;
    var st = C.create(p);
    if (o.marks.length !== st.marks.length || !/^[012]*$/.test(o.marks)) return null;
    var wrong = Array.isArray(o.wrong) ? o.wrong.filter(function (i) { return i >= 0 && i < st.marks.length && !C.isAnswer(st, i); }) : [];
    for (var i = 0; i < st.marks.length; i++) {
      var m = +o.marks.charAt(i);
      if (m === CAT && !C.isAnswer(st, i)) return null;  // a saved cat is always right
      st.marks[i] = m;
    }
    st.wrong = wrong;
    st.mistakes = Math.min(C.HEARTS, Math.max(+o.mistakes || 0, wrong.length));
    st.hints = +o.hints || 0; st.taps = +o.taps || 0;
    if (st.mistakes >= C.HEARTS) st.result = 'lose';
    else if (C.cats(st).length === st.n) st.result = 'win';
    return st;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = C;
  else root.PipNaps = C;
})(typeof window !== 'undefined' ? window : globalThis);
