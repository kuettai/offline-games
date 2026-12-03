// CalcuDoku logic: cages with a target and an operation over a Latin square.
// No DOM; window.CalcuDoku in the browser, require() in Node.
// Every puzzle is proven to have exactly one answer by Latin.solve.
// Do not change generate(), LEVELS or the cage/op picking: shared codes would change.
(function (root) {
  'use strict';
  var Latin = typeof module === 'object' && module.exports ? require('../../js/latin.js') : root.Latin;

  var LETTER = 'C';
  var SIZES = [4, 5, 6, 7];
  // Cage size weights per grid size (index = cage size) and how many single
  // cells (free digits) to keep at most. Bigger grids: bigger cages, fewer singles.
  var LEVELS = {
    4: { weights: [0, 1, 5, 3], singles: 2, label: '4 x 4' },
    5: { weights: [0, 1, 5, 4, 1], singles: 2, label: '5 x 5' },
    6: { weights: [0, 1, 5, 4, 2], singles: 1, label: '6 x 6' },
    7: { weights: [0, 1, 5, 5, 2], singles: 1, label: '7 x 7' }
  };
  var MAX_PRODUCT = 999;  // labels stay short enough for a 320 px screen
  var OPS = { '+': '+', '-': '\u2212', 'x': '\u00d7', '/': '\u00f7', '=': '' };

  function pick(weights, rng) {
    var sum = 0, i;
    for (i = 0; i < weights.length; i++) sum += weights[i];
    var r = rng() * sum;
    for (i = 0; i < weights.length; i++) { r -= weights[i]; if (r < 0) return i; }
    return weights.length - 1;
  }

  function neighbours(n, i) {
    var r = (i / n) | 0, c = i % n, out = [];
    if (r > 0) out.push(i - n);
    if (c < n - 1) out.push(i + 1);
    if (r < n - 1) out.push(i + n);
    if (c > 0) out.push(i - 1);
    return out;
  }

  // Split the grid into connected cages.
  function partition(n, weights, rng) {
    var N = n * n, owner = new Array(N).fill(-1), cages = [];
    var order = Latin.shuffle(Array.from({ length: N }, function (_, i) { return i; }), rng);
    order.forEach(function (start) {
      if (owner[start] >= 0) return;
      var want = pick(weights, rng), cells = [start];
      owner[start] = cages.length;
      while (cells.length < want) {
        var frontier = [];
        cells.forEach(function (c) { neighbours(n, c).forEach(function (x) { if (owner[x] < 0 && frontier.indexOf(x) < 0) frontier.push(x); }); });
        if (!frontier.length) break;
        frontier.sort(function (a, b) { return a - b; });
        var nx = frontier[Math.floor(rng() * frontier.length)];
        owner[nx] = cages.length;
        cells.push(nx);
      }
      cages.push({ cells: cells.sort(function (a, b) { return a - b; }) });
    });
    return cages;
  }

  function value(op, vals) {
    if (op === '=') return vals[0];
    if (op === '+') return vals.reduce(function (a, b) { return a + b; }, 0);
    if (op === 'x') return vals.reduce(function (a, b) { return a * b; }, 1);
    var hi = Math.max(vals[0], vals[1]), lo = Math.min(vals[0], vals[1]);
    if (op === '-') return hi - lo;
    return hi % lo ? -1 : hi / lo;
  }

  // Pick an operation for a cage from its answer digits. - and / only on 2 cells.
  function chooseOp(vals, rng) {
    if (vals.length === 1) return '=';
    var ops;
    if (vals.length === 2) {
      var hi = Math.max(vals[0], vals[1]), lo = Math.min(vals[0], vals[1]);
      ops = hi % lo === 0 ? ['/', '/', '-', '-', '+', 'x'] : ['-', '-', '-', '+', 'x'];
    } else {
      ops = ['+', '+', 'x'];
      if (value('x', vals) > MAX_PRODUCT) ops = ['+'];
    }
    return ops[Math.floor(rng() * ops.length)];
  }

  function setOp(cage, sol, rng) {
    var vals = cage.cells.map(function (i) { return sol[i]; });
    cage.op = chooseOp(vals, rng);
    cage.target = value(cage.op, vals);
  }

  // Every way to fill a cage (digits differ within a row or column).
  function tuples(n, cage) {
    var cells = cage.cells, k = cells.length, out = [], t = new Array(k);
    function rec(j) {
      if (j === k) { if (value(cage.op, t) === cage.target) out.push(t.slice()); return; }
      var r = (cells[j] / n) | 0, c = cells[j] % n;
      for (var d = 1; d <= n; d++) {
        var ok = true;
        for (var q = 0; q < j; q++) {
          if (t[q] === d && (((cells[q] / n) | 0) === r || cells[q] % n === c)) { ok = false; break; }
        }
        if (!ok) continue;
        if (cage.op === '+') { var s = d; for (var q2 = 0; q2 < j; q2++) s += t[q2]; if (s + (k - j - 1) > cage.target) break; }
        if (cage.op === 'x' && cage.target % d) continue;
        t[j] = d;
        rec(j + 1);
      }
    }
    rec(0);
    return out;
  }

  function constraints(p) {
    return p.cages.map(function (cage) { return Latin.tupleConstraint(cage.cells, tuples(p.size, cage)); });
  }

  function countSolutions(p, limit) { return Latin.solve(p.size, null, constraints(p), { limit: limit || 2 }); }

  // Split a cage into its connected parts after removing cell i.
  function components(n, cells) {
    var left = cells.slice(), out = [];
    while (left.length) {
      var comp = [left.shift()];
      for (var q = 0; q < comp.length; q++) {
        neighbours(n, comp[q]).forEach(function (x) { var at = left.indexOf(x); if (at >= 0) { left.splice(at, 1); comp.push(x); } });
      }
      out.push(comp.sort(function (a, b) { return a - b; }));
    }
    return out;
  }

  function generate(n, rng) {
    var lv = LEVELS[n];
    var sol = Latin.randomSquare(n, rng);
    var cages = partition(n, lv.weights, rng);
    cages.forEach(function (c) { setOp(c, sol, rng); });
    var p = { size: n, cages: cages };
    // While two answers exist, cut the cage at a cell where they differ.
    for (var guard = 0; guard < n * n; guard++) {
      var r = Latin.solve(n, null, constraints(p), { limit: 2 });
      if (r.count === 1) break;
      var other = r.solution, at = -1;
      for (var i = 0; i < n * n; i++) if (other[i] !== sol[i]) { at = i; break; }
      if (at < 0) {
        // The first answer found is ours: find the second by forbidding it.
        var r2 = Latin.solve(n, null, constraints(p).concat([notThis(sol)]), { limit: 1 });
        other = r2.solution;
        for (var j = 0; j < n * n; j++) if (other[j] !== sol[j]) { at = j; break; }
      }
      var ci = -1;
      for (var k = 0; k < p.cages.length; k++) if (p.cages[k].cells.indexOf(at) >= 0) ci = k;
      var cage = p.cages[ci];
      var rest = cage.cells.filter(function (x) { return x !== at; });
      var parts = [[at]].concat(components(n, rest));
      var fresh = parts.map(function (cells) { var c = { cells: cells }; setOp(c, sol, rng); return c; });
      p.cages.splice.apply(p.cages, [ci, 1].concat(fresh));
    }
    // Fewer free digits: fold single cells into a neighbouring cage while the
    // answer stays unique, until the level's target is reached.
    var singles = p.cages.filter(function (c) { return c.cells.length === 1; });
    Latin.shuffle(singles, rng);
    for (var si = 0; si < singles.length; si++) {
      var count = p.cages.filter(function (c) { return c.cells.length === 1; }).length;
      if (count <= lv.singles) break;
      var one = singles[si], cell = one.cells[0];
      if (p.cages.indexOf(one) < 0) continue;   // already folded into another cage
      var near = [];
      neighbours(n, cell).forEach(function (x) {
        p.cages.forEach(function (c) { if (c !== one && c.cells.indexOf(x) >= 0 && c.cells.length < 4 && near.indexOf(c) < 0) near.push(c); });
      });
      if (!near.length) continue;
      var into = near[Math.floor(rng() * near.length)];
      var merged = { cells: into.cells.concat([cell]).sort(function (a, b) { return a - b; }) };
      setOp(merged, sol, rng);
      var trial = p.cages.filter(function (c) { return c !== one && c !== into; }).concat([merged]);
      if (Latin.solve(n, null, constraints({ size: n, cages: trial }), { limit: 2 }).count === 1) p.cages = trial;
    }
    p.cages.sort(function (a, b) { return a.cells[0] - b.cells[0]; });
    return { size: n, cages: p.cages, solution: sol, givens: new Array(n * n).fill(0) };
  }

  // A constraint that rules out one full grid (used to find a second answer).
  function notThis(sol) {
    var cells = sol.map(function (_, i) { return i; });
    return {
      cells: cells,
      prune: function (dom) {
        for (var i = 0; i < sol.length; i++) if (dom[i] !== (1 << sol[i])) return true;
        return false;
      }
    };
  }

  // Cages the player has broken: all filled and wrong, a sum already too big,
  // or a product that a digit does not divide.
  function broken(p, values) {
    return p.cages.map(function (cage) {
      var vals = cage.cells.map(function (i) { return values[i]; }), filled = vals.filter(Boolean);
      if (!filled.length) return false;
      if (filled.length === vals.length) return value(cage.op, vals) !== cage.target;
      if (cage.op === '+') return filled.reduce(function (a, b) { return a + b; }, 0) + (vals.length - filled.length) > cage.target;
      if (cage.op === 'x') return filled.reduce(function (a, b) { return a * b; }, 1) > cage.target || filled.some(function (d) { return cage.target % d; });
      return false;
    });
  }

  function label(cage) { return cage.target + OPS[cage.op]; }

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
  var EXAMPLE = { size: 3, givens: [0, 0, 0, 0, 0, 0, 0, 0, 0], solution: [2, 3, 1, 3, 1, 2, 1, 2, 3], cages: [
    { cells: [0, 3], op: '-', target: 1 }, { cells: [1, 2, 5], op: 'x', target: 6 },
    { cells: [4, 6, 7], op: '+', target: 4 }, { cells: [8], op: '=', target: 3 }] };

  var api = {
    LETTER: LETTER, SIZES: SIZES, EXAMPLE: EXAMPLE, LEVELS: LEVELS, OPS: OPS, MAX_PRODUCT: MAX_PRODUCT,
    value: value, tuples: tuples, constraints: constraints, countSolutions: countSolutions,
    generate: generate, broken: broken, label: label,
    parseCode: parseCode, fromCode: fromCode, randomCode: randomCode, dailyCode: dailyCode, dateKey: Latin.dateKey
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CalcuDoku = api;
})(this);
