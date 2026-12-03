// Futoshiki logic: a Latin square with a few given digits and < > signs
// between neighbouring cells. No DOM; window.Futoshiki in the browser, require() in Node.
// Every puzzle is proven to have exactly one answer by Latin.solve.
// Do not change generate() or LEVELS: shared codes would change.
(function (root) {
  'use strict';
  var Latin = typeof module === 'object' && module.exports ? require('../../js/latin.js') : root.Latin;

  var LETTER = 'F';
  var SIZES = [4, 5, 6, 7];
  // Clue removal stops once a kind is down to its floor: smaller grids keep more help.
  var LEVELS = {
    4: { givens: 1, signs: 6, label: '4 x 4' },
    5: { givens: 1, signs: 8, label: '5 x 5' },
    6: { givens: 0, signs: 10, label: '6 x 6' },
    7: { givens: 0, signs: 12, label: '7 x 7' }
  };

  // A sign is { a, b } meaning cell a < cell b, for two neighbouring cells.
  function lessThan(a, b) {
    return {
      cells: [a, b],
      prune: function (dom) {
        var hb = Latin.highDigit(dom[b]), la = Latin.lowDigit(dom[a]);
        dom[a] &= (1 << hb) - 1;                 // a below b's highest
        dom[b] &= ~((1 << (la + 1)) - 1);        // b above a's lowest
        return !!(dom[a] && dom[b]);
      }
    };
  }

  function constraints(p) { return p.signs.map(function (s) { return lessThan(s.a, s.b); }); }

  function solveP(p, limit) { return Latin.solve(p.size, p.givens, constraints(p), { limit: limit || 2 }); }

  // Every neighbouring pair, as a sign pointing from the smaller to the larger.
  function allSigns(n, sol) {
    var out = [];
    for (var r = 0; r < n; r++) {
      for (var c = 0; c < n; c++) {
        var i = r * n + c;
        if (c < n - 1) out.push(sol[i] < sol[i + 1] ? { a: i, b: i + 1 } : { a: i + 1, b: i });
        if (r < n - 1) out.push(sol[i] < sol[i + n] ? { a: i, b: i + n } : { a: i + n, b: i });
      }
    }
    return out;
  }

  function generate(n, rng) {
    var lv = LEVELS[n], sol = Latin.randomSquare(n, rng);
    var p = { size: n, givens: new Array(n * n).fill(0), signs: allSigns(n, sol) };
    // Give digits where a second answer differs, until there is one answer.
    for (var guard = 0; guard < n * n; guard++) {
      var r = solveP(p, 2);
      if (r.count === 1) break;
      var at = firstDiff(r.solution, sol);
      if (at < 0) at = firstDiff(secondAnswer(p, sol), sol);
      p.givens[at] = sol[at];
    }
    // Remove clues in a random order while the answer stays unique.
    var clues = [];
    p.signs.forEach(function (s) { clues.push({ sign: s }); });
    for (var i = 0; i < n * n; i++) clues.push({ cell: i });
    Latin.shuffle(clues, rng);
    clues.forEach(function (cl) {
      if (cl.sign) {
        if (p.signs.length <= lv.signs) return;
        var rest = p.signs.filter(function (s) { return s !== cl.sign; });
        // Any second answer must break the removed sign, so look for one with it flipped.
        var flip = constraints({ signs: rest }).concat([lessThan(cl.sign.b, cl.sign.a)]);
        if (Latin.solve(n, p.givens, flip, { limit: 1 }).count === 0) p.signs = rest;
      } else {
        if (!p.givens[cl.cell] || countGivens(p) <= lv.givens) return;
        var g = p.givens.slice(), v = g[cl.cell], at = cl.cell;
        g[cl.cell] = 0;
        var not = constraints(p).concat([{ cells: [at], prune: function (dom) { dom[at] &= ~(1 << v); return !!dom[at]; } }]);
        if (Latin.solve(n, g, not, { limit: 1 }).count === 0) p.givens = g;
      }
    });
    p.signs.sort(function (x, y) { return Math.min(x.a, x.b) - Math.min(y.a, y.b) || Math.max(x.a, x.b) - Math.max(y.a, y.b); });
    p.solution = sol;
    return p;
  }

  function countGivens(p) { return p.givens.filter(Boolean).length; }
  function firstDiff(a, b) { for (var i = 0; i < b.length; i++) if (a[i] !== b[i]) return i; return -1; }
  function secondAnswer(p, sol) {
    var not = { cells: sol.map(function (_, i) { return i; }), prune: function (dom) {
      for (var i = 0; i < sol.length; i++) if (dom[i] !== (1 << sol[i])) return true;
      return false;
    } };
    return Latin.solve(p.size, p.givens, constraints(p).concat([not]), { limit: 1 }).solution;
  }

  // Signs the player has broken: both cells filled and the order is wrong.
  function broken(p, values) {
    return p.signs.map(function (s) { return !!(values[s.a] && values[s.b] && values[s.a] >= values[s.b]); });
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

  // The tiny solved example in How to play (one answer; checked in tests/logic.test.js).
  var EXAMPLE = { size: 3, givens: [0, 0, 0, 0, 0, 0, 0, 0, 0], solution: [3, 1, 2, 1, 2, 3, 2, 3, 1],
    signs: [{ a: 3, b: 4 }, { a: 4, b: 5 }, { a: 8, b: 7 }] };

  var api = {
    LETTER: LETTER, SIZES: SIZES, EXAMPLE: EXAMPLE, LEVELS: LEVELS, constraints: constraints, solve: solveP,
    generate: generate, broken: broken, allSigns: allSigns,
    parseCode: parseCode, fromCode: fromCode, randomCode: randomCode, dailyCode: dailyCode, dateKey: Latin.dateKey
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Futoshiki = api;
})(this);
