// Skyscrapers logic: a Latin square of tower heights 1..n. A clue at the edge
// says how many towers you see from there (a taller tower hides the ones behind it).
// No DOM; window.Skyscrapers in the browser, require() in Node.
// Every puzzle is proven to have exactly one answer by Latin.solve.
// Do not change generate() or LEVELS: shared codes would change.
(function (root) {
  'use strict';
  var Latin = typeof module === 'object' && module.exports ? require('../../js/latin.js') : root.Latin;

  var LETTER = 'T';   // T for towers (K is taken by Sudoku Hard codes)
  var SIZES = [4, 5, 6, 7];
  // Removal stops once the edge clues are down to `clues`; givens are only
  // added when edge clues alone allow two answers.
  var LEVELS = {
    4: { clues: 10, label: '4 x 4' },
    5: { clues: 11, label: '5 x 5' },
    6: { clues: 12, label: '6 x 6' },
    7: { clues: 14, label: '7 x 7' }
  };

  // How many towers you see along a line, from its first cell.
  function visible(line) {
    var top = 0, seen = 0;
    for (var i = 0; i < line.length; i++) if (line[i] > top) { top = line[i]; seen++; }
    return seen;
  }

  // What the player sees so far along a line (0 = empty): towers taller than all
  // before them, stopping at the first empty cell. Uses only what was entered.
  function seenSoFar(line) {
    var top = 0, seen = 0;
    for (var i = 0; i < line.length && line[i]; i++) if (line[i] > top) { top = line[i]; seen++; }
    return { seen: seen, full: line.every(Boolean) };
  }
  // One clue's live count: state 'ok' (full and matches), 'bad' (full and wrong), 'open' (has empty cells).
  function clueCount(p, values, side, k) {
    var clue = p.clues[side][k], r = seenSoFar(lineCells(p.size, side, k).map(function (i) { return values[i]; }));
    return { clue: clue, seen: r.seen, full: r.full, state: !r.full ? 'open' : r.seen === clue ? 'ok' : 'bad' };
  }

  var PERMS = {};
  function perms(n) {
    if (PERMS[n]) return PERMS[n];
    var out = [], t = [], used = 0;
    (function rec() {
      if (t.length === n) { out.push(t.slice()); return; }
      for (var d = 1; d <= n; d++) {
        if (used & (1 << d)) continue;
        used |= 1 << d; t.push(d);
        rec();
        t.pop(); used &= ~(1 << d);
      }
    })();
    return (PERMS[n] = out);
  }
  var FIT = {};
  // Lines of n heights seen as `a` from the start and `b` from the end (0 = no clue).
  function fitting(n, a, b) {
    var k = n + ':' + a + ':' + b;
    if (FIT[k]) return FIT[k];
    return (FIT[k] = perms(n).filter(function (p) {
      return (!a || visible(p) === a) && (!b || visible(p.slice().reverse()) === b);
    }));
  }

  // Clue positions: side 0 top (columns, looking down), 1 right (rows, looking left),
  // 2 bottom (columns, looking up), 3 left (rows, looking right). clues[side][k].
  function lineCells(n, side, k) {
    var out = [];
    for (var j = 0; j < n; j++) {
      if (side === 0) out.push(j * n + k);
      else if (side === 2) out.push((n - 1 - j) * n + k);
      else if (side === 3) out.push(k * n + j);
      else out.push(k * n + (n - 1 - j));
    }
    return out;
  }

  function constraints(p) {
    var n = p.size, out = [];
    for (var k = 0; k < n; k++) {
      var top = p.clues[0][k], bottom = p.clues[2][k], left = p.clues[3][k], right = p.clues[1][k];
      if (top || bottom) out.push(Latin.tupleConstraint(lineCells(n, 0, k), fitting(n, top, bottom)));
      if (left || right) out.push(Latin.tupleConstraint(lineCells(n, 3, k), fitting(n, left, right)));
    }
    return out;
  }

  function solveP(p, limit) { return Latin.solve(p.size, p.givens, constraints(p), { limit: limit || 2 }); }

  function allClues(n, sol) {
    var clues = [[], [], [], []];
    for (var side = 0; side < 4; side++) {
      for (var k = 0; k < n; k++) clues[side].push(visible(lineCells(n, side, k).map(function (i) { return sol[i]; })));
    }
    return clues;
  }

  function countClues(p) { return p.clues.reduce(function (s, a) { return s + a.filter(Boolean).length; }, 0); }
  function firstDiff(a, b) { for (var i = 0; i < b.length; i++) if (a[i] !== b[i]) return i; return -1; }

  function generate(n, rng) {
    var lv = LEVELS[n], sol = Latin.randomSquare(n, rng);
    var p = { size: n, givens: new Array(n * n).fill(0), clues: allClues(n, sol) };
    for (var guard = 0; guard < n * n; guard++) {
      var r = solveP(p, 2);
      if (r.count === 1) break;
      var at = firstDiff(r.solution, sol);
      if (at < 0) {
        var not = { cells: sol.map(function (_, i) { return i; }), prune: function (dom) {
          for (var i = 0; i < sol.length; i++) if (dom[i] !== (1 << sol[i])) return true;
          return false;
        } };
        at = firstDiff(Latin.solve(n, p.givens, constraints(p).concat([not]), { limit: 1 }).solution, sol);
      }
      p.givens[at] = sol[at];
    }
    var order = [];
    for (var side = 0; side < 4; side++) for (var k = 0; k < n; k++) order.push([side, k]);
    Latin.shuffle(order, rng);
    order.forEach(function (o) {
      if (countClues(p) <= lv.clues) return;
      var side = o[0], k = o[1], keep = p.clues[side][k];
      p.clues[side][k] = 0;
      // Any second answer must break the removed clue: look for a line that sees
      // a different count from that side (and still fits the clue at the other end).
      var other = p.clues[(side + 2) % 4][k], cells = lineCells(n, side, k);
      var tuples = fitting(n, 0, other).filter(function (t) { return visible(t) !== keep; });
      var not = constraints(p).concat([Latin.tupleConstraint(cells, tuples)]);
      if (Latin.solve(n, p.givens, not, { limit: 1 }).count !== 0) p.clues[side][k] = keep;
    });
    // Then drop any givens the clues no longer need.
    for (var i = 0; i < n * n; i++) {
      if (!p.givens[i]) continue;
      var g = p.givens[i], at = i;
      p.givens[i] = 0;
      var notG = constraints(p).concat([{ cells: [at], prune: function (dom) { dom[at] &= ~(1 << g); return !!dom[at]; } }]);
      if (Latin.solve(n, p.givens, notG, { limit: 1 }).count !== 0) p.givens[i] = g;
    }
    p.solution = sol;
    return p;
  }

  // Clues the player has broken: the whole line is filled and the count is wrong.
  function broken(p, values) {
    var n = p.size;
    return p.clues.map(function (row, side) {
      return row.map(function (clue, k) {
        if (!clue) return false;
        var line = lineCells(n, side, k).map(function (i) { return values[i]; });
        return line.every(Boolean) && visible(line) !== clue;
      });
    });
  }

  function parseCode(text) { return Latin.parseCode(LETTER, SIZES, text); }
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var g = generate(c.size, Latin.rngFor(LETTER, c.size, c.seed));
    g.code = c.code; g.seed = c.seed;
    return g;
  }
  function randomCode(size, rnd) { return Latin.formatCode(LETTER, size, Math.floor((rnd || Math.random)() * Latin.MAX_SEED)); }
  function dailyCode(size, date) { return Latin.formatCode(LETTER, size, Latin.dailySeed(LETTER, size, date)); }

  // The tiny solved example in How to play: every clue shown (checked in tests/logic.test.js).
  var EXAMPLE = { size: 3, givens: [0, 0, 0, 0, 0, 0, 0, 0, 0], solution: [2, 3, 1, 3, 1, 2, 1, 2, 3] };
  EXAMPLE.clues = allClues(3, EXAMPLE.solution);

  var api = {
    LETTER: LETTER, SIZES: SIZES, EXAMPLE: EXAMPLE, LEVELS: LEVELS, visible: visible, seenSoFar: seenSoFar, clueCount: clueCount, fitting: fitting, lineCells: lineCells,
    constraints: constraints, solve: solveP, generate: generate, broken: broken, allClues: allClues, countClues: countClues,
    parseCode: parseCode, fromCode: fromCode, randomCode: randomCode, dailyCode: dailyCode, dateKey: Latin.dateKey
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Skyscrapers = api;
})(this);
