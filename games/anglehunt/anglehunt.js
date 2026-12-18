// Angle Hunt rules, no DOM. Find the marked angle x (at Challenge: x, then y)
// in a school geometry figure, with the rule chips of the level.
//
// A puzzle is a TEMPLATE (a figure with named angles and the rules that link
// them) plus numbers from a seeded mulberry32 and a pick of which angles are
// printed. The solver knows only the level's chips: from the printed angles it
// fills every angle a chip can give, round by round. A pick is kept only when
// x (and y) fill in, the step count is the level's (P4 1, P5 2, P6 3,
// Challenge 3-6), every printed angle is used, x is a whole number that is not
// a printed one, the angles look right (15-175 degrees) and no labels touch.
//
// Relations (rel):
//   { t: 'sum', c: chip, v: [vars], s: total, k: [printed constants such as a 90 corner] }
//   { t: 'eq', c: chip, v: [a, b] }              a = b
//   { t: 'const', c: chip, v: [a], s: 60 }       a = 60 (equilateral)
//   { t: 'half', c: chip, a: apex, v: [b1, b2] } base = (180 - apex) / 2
// The figure is drawn from the template's free numbers bent by up to 10
// degrees, so a ruler does not give the answer ("Not drawn to scale").
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var DEG = '\u00b0';
  var CHIPS = {
    line: { name: 'Line', num: '180' + DEG, rule: 'Angles on a straight line add to 180' + DEG + '.', where: 'on this line' },
    point: { name: 'Point', num: '360' + DEG, rule: 'Angles at a point add to 360' + DEG + '.', where: 'at this point' },
    opp: { name: 'Opposite', num: '=', rule: 'Vertically opposite angles are equal.', where: 'opposite' },
    right: { name: 'Right', num: '90' + DEG, rule: 'The parts of a right angle add to 90' + DEG + '.', where: 'in this right angle' },
    tri: { name: 'Triangle', num: '180' + DEG, rule: 'Angles in a triangle add to 180' + DEG + '.', where: 'in this triangle' },
    iso: { name: 'Isosceles', num: '= =', rule: 'Two equal sides make two equal angles.', where: 'in this isosceles triangle' },
    equi: { name: 'Equilateral', num: '60' + DEG, rule: 'All three angles of an equilateral triangle are 60' + DEG + '.', where: '' },
    quad: { name: '4 sides', num: '360' + DEG, rule: 'Angles in a 4-sided shape add to 360' + DEG + '; in a parallelogram or trapezium, angles between the parallel sides add to 180' + DEG + '.', where: 'in this shape' },
    rad: { name: 'Radius', num: '= =', rule: 'Two radii make an isosceles triangle: two equal angles.', where: 'in this triangle of radii' },
    par: { name: 'Parallel', num: 'Z F C', rule: 'Parallel lines: Z and F angles are equal, C angles add to 180' + DEG + '.', where: 'across the parallel lines' }
  };
  var LEVELS = {
    '4': { name: 'P4', chips: ['line', 'point', 'opp', 'right'], lo: 1, hi: 1, givens: 3, two: false },
    '5': { name: 'P5', chips: ['line', 'point', 'opp', 'right', 'tri', 'iso', 'equi', 'quad'], lo: 2, hi: 2, givens: 3, two: false },
    '6': { name: 'P6', chips: ['line', 'point', 'opp', 'right', 'tri', 'iso', 'equi', 'quad', 'rad'], lo: 3, hi: 3, givens: 3, two: false },
    'C': { name: 'Challenge', chips: ['line', 'point', 'opp', 'right', 'tri', 'iso', 'equi', 'quad', 'rad', 'par'], lo: 3, hi: 6, givens: 3, two: true }
  };
  var LEVEL_IDS = ['4', '5', '6', 'C'];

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
  function rint(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
  // A free angle: P4 mostly in 5s, else any whole degree.
  function pickA(rng, lo, hi, L) {
    if (L === '4' && rng() < 0.7) {
      var a = Math.ceil(lo / 5), b = Math.floor(hi / 5);
      if (a <= b) return 5 * rint(rng, a, b);
    }
    return rint(rng, lo, hi);
  }

  // ---- plane helpers (math coords, y up) ----
  var R = Math.PI / 180;
  function dir(d) { return [Math.cos(d * R), Math.sin(d * R)]; }
  function add(p, d, t) { return [p[0] + d[0] * t, p[1] + d[1] * t]; }
  function inter(p, d1, q, d2) {
    var den = d1[0] * d2[1] - d1[1] * d2[0];
    if (Math.abs(den) < 1e-9) return null;
    var t = ((q[0] - p[0]) * d2[1] - (q[1] - p[1]) * d2[0]) / den;
    return add(p, d1, t);
  }
  function dist(a, b) { return Math.hypot(a[0] - b[0], a[1] - b[1]); }

  // ---- templates ----
  // free(rng, L) -> numbers; vals(p) -> every angle; geom(p) -> the figure.
  // geom gets bent numbers (the drawing), vals the true ones.
  var T = [];
  function tpl(o) { T.push(o); return o; }

  // P4 ---------------------------------------------------------------
  tpl({ id: 'line2', lv: '4',
    free: function (rng, L) { return { p: pickA(rng, 25, 155, L) }; },
    vals: function (p) { return { p: p.p, q: 180 - p.p }; },
    rels: [{ t: 'sum', c: 'line', v: ['p', 'q'], s: 180 }],
    note: 'AOB is a straight line.',
    geom: function (p) {
      return { P: { A: [-1, 0], B: [1, 0], O: [0, 0], C: dir(p.p) },
        seg: [['A', 'B'], ['O', 'C']], mk: { p: ['O', 'B', 'C'], q: ['O', 'C', 'A'] }, name: ['A', 'B', 'O', 'C'] };
    } });
  tpl({ id: 'line3', lv: '4',
    free: function (rng, L) { var p = pickA(rng, 25, 125, L); return { p: p, q: pickA(rng, 25, 155 - p, L) }; },
    vals: function (p) { return { p: p.p, q: p.q, r: 180 - p.p - p.q }; },
    rels: [{ t: 'sum', c: 'line', v: ['p', 'q', 'r'], s: 180 }],
    note: 'AOB is a straight line.',
    geom: function (p) {
      return { P: { A: [-1, 0], B: [1, 0], O: [0, 0], C: dir(p.p), D: dir(p.p + p.q) },
        seg: [['A', 'B'], ['O', 'C'], ['O', 'D']], mk: { p: ['O', 'B', 'C'], q: ['O', 'C', 'D'], r: ['O', 'D', 'A'] }, name: ['A', 'B', 'O', 'C', 'D'] };
    } });
  tpl({ id: 'point3', lv: '4',
    free: function (rng, L) {
      var p = pickA(rng, 80, 170, L);
      return { p: p, q: pickA(rng, Math.max(80, 186 - p), Math.min(170, 325 - p), L), rot: rint(rng, -40, 40) };
    },
    vals: function (p) { return { p: p.p, q: p.q, r: 360 - p.p - p.q }; },
    rels: [{ t: 'sum', c: 'point', v: ['p', 'q', 'r'], s: 360 }],
    geom: function (p) {
      var a = p.rot;
      return { P: { O: [0, 0], A: dir(a), B: dir(a + p.p), C: dir(a + p.p + p.q) },
        seg: [['O', 'A'], ['O', 'B'], ['O', 'C']], mk: { p: ['O', 'A', 'B'], q: ['O', 'B', 'C'], r: ['O', 'C', 'A'] }, name: ['O'] };
    } });
  tpl({ id: 'point4', lv: '4',
    free: function (rng, L) {
      for (;;) {
        var a = pickA(rng, 45, 135, L), b = pickA(rng, 45, 135, L), c = pickA(rng, 45, 135, L), d = 360 - a - b - c;
        if (d >= 45 && d <= 135) return { a: a, b: b, c: c, rot: rint(rng, 0, 89) };
      }
    },
    vals: function (p) { return { a: p.a, b: p.b, c: p.c, d: 360 - p.a - p.b - p.c }; },
    rels: [{ t: 'sum', c: 'point', v: ['a', 'b', 'c', 'd'], s: 360 }],
    geom: function (p) {
      var r = p.rot;
      return { P: { O: [0, 0], A: dir(r), B: dir(r + p.a), C: dir(r + p.a + p.b), D: dir(r + p.a + p.b + p.c) },
        seg: [['O', 'A'], ['O', 'B'], ['O', 'C'], ['O', 'D']], mk: { a: ['O', 'A', 'B'], b: ['O', 'B', 'C'], c: ['O', 'C', 'D'], d: ['O', 'D', 'A'] }, name: ['O'] };
    } });
  tpl({ id: 'pointRight', lv: '4',
    free: function (rng, L) { return { p: pickA(rng, 100, 170, L), rot: rint(rng, -30, 30) }; },
    vals: function (p) { return { p: p.p, q: 270 - p.p }; },
    rels: [{ t: 'sum', c: 'point', v: ['p', 'q'], s: 360, k: [90] }],
    geom: function (p) {
      var r = p.rot;
      return { P: { O: [0, 0], A: dir(r), B: dir(r + 90), C: dir(r + 90 + p.p) },
        seg: [['O', 'A'], ['O', 'B'], ['O', 'C']], mk: { p: ['O', 'B', 'C'], q: ['O', 'C', 'A'] }, rt: [['O', 'A', 'B']], name: ['O'] };
    } });
  tpl({ id: 'cross', lv: '4',
    free: function (rng, L) { return { p: pickA(rng, 30, 150, L), rot: rint(rng, -20, 20) }; },
    vals: function (p) { return { a: p.p, b: 180 - p.p, c: p.p, d: 180 - p.p }; },
    rels: [{ t: 'eq', c: 'opp', v: ['a', 'c'] }, { t: 'eq', c: 'opp', v: ['b', 'd'] },
      { t: 'sum', c: 'line', v: ['a', 'b'], s: 180 }, { t: 'sum', c: 'line', v: ['b', 'c'], s: 180 },
      { t: 'sum', c: 'line', v: ['c', 'd'], s: 180 }, { t: 'sum', c: 'line', v: ['d', 'a'], s: 180 }],
    note: 'AB and CD are straight lines.',
    geom: function (p) {
      var r = p.rot;
      return { P: { O: [0, 0], A: dir(r), B: dir(r + 180), C: dir(r + p.p), D: dir(r + p.p + 180) },
        seg: [['A', 'B'], ['C', 'D']], mk: { a: ['O', 'A', 'C'], b: ['O', 'C', 'B'], c: ['O', 'B', 'D'], d: ['O', 'D', 'A'] }, name: ['O', 'A', 'B', 'C', 'D'] };
    } });
  tpl({ id: 'rightLine', lv: '4',
    free: function (rng, L) { return { p: pickA(rng, 20, 70, L) }; },
    vals: function (p) { return { p: p.p, q: 90 - p.p }; },
    rels: [{ t: 'sum', c: 'right', v: ['p', 'q'], s: 90 }, { t: 'sum', c: 'line', v: ['p', 'q'], s: 180, k: [90] }],
    note: 'AOB is a straight line.',
    geom: function (p) {
      return { P: { A: [-1, 0], B: [1, 0], O: [0, 0], U: [0, 1], C: dir(p.p) },
        seg: [['A', 'B'], ['O', 'U'], ['O', 'C']], mk: { p: ['O', 'B', 'C'], q: ['O', 'C', 'U'] }, rt: [['O', 'U', 'A']], name: ['A', 'B', 'O', 'C'] };
    } });

  // P5 and up ----------------------------------------------------------
  // Triangle ABC on a line DCBE; e and f are the outside angles at B and C.
  function triOnLine(c, b, A) {
    return { C: [0, 0], B: [1, 0], D: [-0.45, 0], E: [1.45, 0], A: A || inter([0, 0], dir(c), [1, 0], dir(180 - b)) };
  }
  tpl({ id: 'triExt', lv: '56C',
    free: function (rng, L) {
      for (;;) { var c = pickA(rng, 35, 100, L), b = pickA(rng, 35, 100, L); if (180 - b - c >= 25) return { c: c, b: b }; }
    },
    vals: function (p) { return { a: 180 - p.b - p.c, b: p.b, c: p.c, e: 180 - p.b, f: 180 - p.c }; },
    rels: [{ t: 'sum', c: 'tri', v: ['a', 'b', 'c'], s: 180 }, { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }, { t: 'sum', c: 'line', v: ['c', 'f'], s: 180 }],
    note: 'DCBE is a straight line.',
    geom: function (p) {
      return { P: triOnLine(p.c, p.b), seg: [['D', 'E'], ['A', 'B'], ['A', 'C']],
        mk: { a: ['A', 'B', 'C'], b: ['B', 'A', 'C'], c: ['C', 'A', 'B'], e: ['B', 'E', 'A'], f: ['C', 'A', 'D'] }, name: ['A', 'B', 'C', 'D', 'E'] };
    } });
  tpl({ id: 'iso', lv: '56C',
    free: function (rng, L) { return { b: pickA(rng, 35, 75, L) }; },
    vals: function (p) { return { a: 180 - 2 * p.b, b: p.b, c: p.b, e: 180 - p.b, f: 180 - p.b }; },
    rels: [{ t: 'eq', c: 'iso', v: ['b', 'c'] }, { t: 'half', c: 'iso', a: 'a', v: ['b', 'c'] }, { t: 'sum', c: 'tri', v: ['a', 'b', 'c'], s: 180 },
      { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }, { t: 'sum', c: 'line', v: ['c', 'f'], s: 180 }],
    note: 'AB = AC. DCBE is a straight line.',
    geom: function (p) {
      return { P: triOnLine(p.b, p.b), seg: [['D', 'E'], ['A', 'B'], ['A', 'C']], tk: [['A', 'B', 1], ['A', 'C', 1]],
        mk: { a: ['A', 'B', 'C'], b: ['B', 'A', 'C'], c: ['C', 'A', 'B'], e: ['B', 'E', 'A'], f: ['C', 'A', 'D'] }, name: ['A', 'B', 'C', 'D', 'E'] };
    } });
  tpl({ id: 'equiLine', lv: '5',
    free: function (rng, L) { return { q: pickA(rng, 25, 95, L) }; },
    vals: function (p) { return { a: 60, b: 60, c: 60, e: 120 - p.q, q: p.q }; },
    rels: [{ t: 'const', c: 'equi', v: ['a'], s: 60 }, { t: 'const', c: 'equi', v: ['b'], s: 60 }, { t: 'const', c: 'equi', v: ['c'], s: 60 },
      { t: 'sum', c: 'tri', v: ['a', 'b', 'c'], s: 180 }, { t: 'sum', c: 'line', v: ['c', 'e', 'q'], s: 180 }],
    note: 'ABC is an equilateral triangle. BCD is a straight line.',
    geom: function (p) {
      var C = [1, 0];
      return { P: { B: [0, 0], C: C, D: [1.75, 0], A: [0.5, 0.866], E: add(C, dir(p.q), 0.8) },
        seg: [['B', 'D'], ['A', 'B'], ['A', 'C'], ['C', 'E']], tk: [['A', 'B', 1], ['A', 'C', 1], ['B', 'C', 1]],
        mk: { a: ['A', 'B', 'C'], b: ['B', 'A', 'C'], c: ['C', 'A', 'B'], e: ['C', 'E', 'A'], q: ['C', 'D', 'E'] }, name: ['A', 'B', 'C', 'D', 'E'] };
    } });
  // A 4-sided shape ABCD, AB on a line ending at E, DC on a line ending at F.
  function quadPts(A, B, C, s) {
    var P = { A: [0, 0], B: [1, 0], D: add([0, 0], dir(A), s) };
    P.C = inter([1, 0], dir(180 - B), P.D, dir(360 - B - C));
    return P;
  }
  tpl({ id: 'quad', lv: '56C',
    free: function (rng, L) {
      for (;;) {
        var A = pickA(rng, 65, 115, L), B = pickA(rng, 65, 115, L), C = pickA(rng, 65, 120, L), D = 360 - A - B - C;
        if (D >= 60 && D <= 125) return { A: A, B: B, C: C };
      }
    },
    vals: function (p) { return { a: p.A, b: p.B, c: p.C, d: 360 - p.A - p.B - p.C, e: 180 - p.B, f: 180 - p.C }; },
    rels: [{ t: 'sum', c: 'quad', v: ['a', 'b', 'c', 'd'], s: 360 }, { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }, { t: 'sum', c: 'line', v: ['c', 'f'], s: 180 }],
    note: 'ABE and DCF are straight lines.',
    geom: function (p) {
      var P = quadPts(p.A, p.B, p.C, 0.85);
      if (!P.C) return null;
      P.E = add(P.B, [1, 0], 0.4);
      var u = [P.C[0] - P.D[0], P.C[1] - P.D[1]], n = Math.hypot(u[0], u[1]);
      P.F = add(P.C, [u[0] / n, u[1] / n], 0.4);
      return { P: P, seg: [['A', 'E'], ['B', 'C'], ['D', 'F'], ['D', 'A']],
        mk: { a: ['A', 'B', 'D'], b: ['B', 'C', 'A'], c: ['C', 'D', 'B'], d: ['D', 'A', 'C'], e: ['B', 'E', 'C'], f: ['C', 'F', 'B'] }, name: ['A', 'B', 'C', 'D', 'E', 'F'] };
    } });
  tpl({ id: 'para', lv: '5',
    free: function (rng, L) { var A = pickA(rng, 50, 80, L); return { A: rng() < 0.5 ? A : 180 - A }; },
    vals: function (p) { return { a: p.A, b: 180 - p.A, c: p.A, d: 180 - p.A, e: p.A }; },
    rels: [{ t: 'sum', c: 'quad', v: ['a', 'b', 'c', 'd'], s: 360 }, { t: 'eq', c: 'quad', v: ['a', 'c'] }, { t: 'eq', c: 'quad', v: ['b', 'd'] },
      { t: 'sum', c: 'quad', v: ['a', 'b'], s: 180 }, { t: 'sum', c: 'quad', v: ['b', 'c'], s: 180 }, { t: 'sum', c: 'quad', v: ['c', 'd'], s: 180 },
      { t: 'sum', c: 'quad', v: ['d', 'a'], s: 180 }, { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }],
    note: 'ABCD is a parallelogram. ABE is a straight line.',
    geom: function (p) {
      var D = add([0, 0], dir(p.A), 0.7);
      return { P: { A: [0, 0], B: [1, 0], E: [1.4, 0], D: D, C: [D[0] + 1, D[1]] },
        seg: [['A', 'E'], ['B', 'C'], ['C', 'D'], ['D', 'A']], par: [['A', 'B', 1], ['D', 'C', 1], ['A', 'D', 2], ['B', 'C', 2]],
        mk: { a: ['A', 'B', 'D'], b: ['B', 'C', 'A'], c: ['C', 'D', 'B'], d: ['D', 'A', 'C'], e: ['B', 'E', 'C'] }, name: ['A', 'B', 'C', 'D', 'E'] };
    } });
  tpl({ id: 'rightTri', lv: '5',
    free: function (rng, L) { return { b: pickA(rng, 25, 65, L) }; },
    vals: function (p) { return { a: 90 - p.b, b: p.b, e: 180 - p.b }; },
    rels: [{ t: 'sum', c: 'tri', v: ['a', 'b'], s: 180, k: [90] }, { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }],
    note: 'CBE is a straight line.',
    geom: function (p) {
      return { P: { C: [0, 0], B: [1, 0], E: [1.45, 0], A: [0, Math.tan(p.b * R)] },
        seg: [['C', 'E'], ['A', 'B'], ['A', 'C']], rt: [['C', 'B', 'A']],
        mk: { a: ['A', 'B', 'C'], b: ['B', 'A', 'C'], e: ['B', 'E', 'A'] }, name: ['A', 'B', 'C', 'E'] };
    } });
  // Two lines cross at A; BC is a line DBCE under it. v is opposite the triangle's corner.
  function crossTri(b, c) {
    var B = [0, 0], C = [1, 0], A = inter(B, dir(b), C, dir(180 - c));
    if (!A) return null;
    var P = { A: A, B: B, C: C, D: [-0.45, 0], E: [1.45, 0] };
    var u = [A[0] - B[0], A[1] - B[1]], w = [A[0] - C[0], A[1] - C[1]], nu = Math.hypot(u[0], u[1]), nw = Math.hypot(w[0], w[1]);
    P.F = add(A, [u[0] / nu, u[1] / nu], 0.42);
    P.G = add(A, [w[0] / nw, w[1] / nw], 0.42);
    return P;
  }
  tpl({ id: 'crossTri', lv: '5',
    free: function (rng, L) {
      for (;;) { var b = pickA(rng, 40, 85, L), c = pickA(rng, 40, 85, L); if (180 - b - c >= 30 && b !== c) return { b: b, c: c }; }
    },
    vals: function (p) { var a = 180 - p.b - p.c; return { v: a, a: a, b: p.b, c: p.c, e: 180 - p.b, f: 180 - p.c }; },
    rels: [{ t: 'eq', c: 'opp', v: ['v', 'a'] }, { t: 'sum', c: 'tri', v: ['a', 'b', 'c'], s: 180 },
      { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }, { t: 'sum', c: 'line', v: ['c', 'f'], s: 180 }],
    note: 'BF, CG and DE are straight lines.',
    geom: function (p) {
      var P = crossTri(p.b, p.c);
      return P && { P: P, seg: [['D', 'E'], ['B', 'F'], ['C', 'G']],
        mk: { v: ['A', 'F', 'G'], a: ['A', 'B', 'C'], b: ['B', 'A', 'C'], c: ['C', 'A', 'B'], e: ['B', 'D', 'A'], f: ['C', 'A', 'E'] }, name: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] };
    } });
  tpl({ id: 'crossIso', lv: '56C',
    free: function (rng, L) { return { b: pickA(rng, 40, 75, L) }; },
    vals: function (p) { var a = 180 - 2 * p.b; return { v: a, a: a, b: p.b, c: p.b, e: 180 - p.b, f: 180 - p.b }; },
    rels: [{ t: 'eq', c: 'opp', v: ['v', 'a'] }, { t: 'eq', c: 'iso', v: ['b', 'c'] }, { t: 'half', c: 'iso', a: 'a', v: ['b', 'c'] },
      { t: 'sum', c: 'tri', v: ['a', 'b', 'c'], s: 180 }, { t: 'sum', c: 'line', v: ['b', 'e'], s: 180 }, { t: 'sum', c: 'line', v: ['c', 'f'], s: 180 }],
    note: 'AB = AC. BF, CG and DE are straight lines.',
    geom: function (p) {
      var P = crossTri(p.b, p.b);
      return P && { P: P, seg: [['D', 'E'], ['B', 'F'], ['C', 'G']], tk: [['A', 'B', 1], ['A', 'C', 1]],
        mk: { v: ['A', 'F', 'G'], a: ['A', 'B', 'C'], b: ['B', 'A', 'C'], c: ['C', 'A', 'B'], e: ['B', 'D', 'A'], f: ['C', 'A', 'E'] }, name: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] };
    } });

  // P6 and Challenge ---------------------------------------------------
  // Circle, centre O, diameter AC, B on the circle; with BC drawn too when bc.
  function circ(bc) {
    var rels = [{ t: 'eq', c: 'rad', v: ['p', 'a'] }, { t: 'half', c: 'rad', a: 'b', v: ['p', 'a'] }, { t: 'sum', c: 'tri', v: ['p', 'a', 'b'], s: 180 },
      { t: 'sum', c: 'line', v: ['b', 'x'], s: 180 }];
    if (bc) rels = rels.concat([{ t: 'eq', c: 'rad', v: ['q', 'r'] }, { t: 'half', c: 'rad', a: 'x', v: ['q', 'r'] }, { t: 'sum', c: 'tri', v: ['x', 'q', 'r'], s: 180 }]);
    return tpl({ id: bc ? 'circBC' : 'circ', lv: bc ? '6C' : '6',
      free: function (rng, L) { return { p: pickA(rng, 28, 62, L) }; },
      vals: function (p) { var o = { p: p.p, a: p.p, b: 180 - 2 * p.p, x: 2 * p.p }; if (bc) { o.q = 90 - p.p; o.r = 90 - p.p; } return o; },
      rels: rels,
      note: 'O is the centre of the circle. AC is a diameter.',
      geom: function (p) {
        var g = { P: { O: [0, 0], A: [-1, 0], C: [1, 0], B: dir(2 * p.p) }, circ: ['O', 1],
          seg: [['A', 'C'], ['O', 'B'], ['A', 'B']], tk: [['O', 'A', 1], ['O', 'B', 1]],
          mk: { p: ['A', 'B', 'O'], a: ['B', 'A', 'O'], b: ['O', 'A', 'B'], x: ['O', 'B', 'C'] }, name: ['A', 'B', 'C', 'O'] };
        if (bc) { g.seg.push(['B', 'C']); g.tk.push(['O', 'C', 1]); g.mk.q = ['B', 'O', 'C']; g.mk.r = ['C', 'O', 'B']; }
        return g;
      } });
  }
  circ(false); circ(true);
  // Square ABCD with an equilateral triangle DEC inside: no numbers given.
  tpl({ id: 'sqEqui', lv: '6C',
    free: function (rng) { return { o: rint(rng, -5, 5) }; },
    vals: function () { return { e1: 60, e2: 60, e3: 60, a: 30, a2: 30, x1: 75, x2: 75, y1: 75, y2: 75, t1: 15, t2: 15, t3: 150 }; },
    rels: [{ t: 'const', c: 'equi', v: ['e1'], s: 60 }, { t: 'const', c: 'equi', v: ['e2'], s: 60 }, { t: 'const', c: 'equi', v: ['e3'], s: 60 },
      { t: 'sum', c: 'right', v: ['a', 'e1'], s: 90 }, { t: 'sum', c: 'right', v: ['a2', 'e2'], s: 90 },
      { t: 'eq', c: 'iso', v: ['x1', 'x2'] }, { t: 'half', c: 'iso', a: 'a', v: ['x1', 'x2'] }, { t: 'sum', c: 'tri', v: ['a', 'x1', 'x2'], s: 180 },
      { t: 'eq', c: 'iso', v: ['y1', 'y2'] }, { t: 'half', c: 'iso', a: 'a2', v: ['y1', 'y2'] }, { t: 'sum', c: 'tri', v: ['a2', 'y1', 'y2'], s: 180 },
      { t: 'sum', c: 'right', v: ['x1', 't1'], s: 90 }, { t: 'sum', c: 'right', v: ['y1', 't2'], s: 90 },
      { t: 'sum', c: 'tri', v: ['t1', 't2', 't3'], s: 180 }, { t: 'sum', c: 'point', v: ['e3', 'x2', 't3', 'y2'], s: 360 }],
    note: 'ABCD is a square. DEC is an equilateral triangle.',
    geom: function (p) {
      var E = add([0, 0], dir(60 + p.o), 1);
      return { P: { A: [0, 1], B: [1, 1], C: [1, 0], D: [0, 0], E: E },
        seg: [['A', 'B'], ['B', 'C'], ['C', 'D'], ['D', 'A'], ['D', 'E'], ['E', 'C'], ['A', 'E'], ['E', 'B']],
        tk: [['D', 'A', 2], ['D', 'E', 2], ['E', 'C', 2], ['D', 'C', 2], ['A', 'B', 2], ['B', 'C', 2]],
        mk: { e1: ['D', 'C', 'E'], e2: ['C', 'E', 'D'], e3: ['E', 'D', 'C'], a: ['D', 'E', 'A'], a2: ['C', 'B', 'E'], x1: ['A', 'D', 'E'], x2: ['E', 'A', 'D'],
          y1: ['B', 'E', 'C'], y2: ['E', 'C', 'B'], t1: ['A', 'E', 'B'], t2: ['B', 'A', 'E'], t3: ['E', 'B', 'A'] },
        name: ['A', 'B', 'C', 'D', 'E'] };
    } });
  // AB parallel to CD, E on AB, F and G on CD: triangle EFG. iso: EF = EG.
  function paraTri(iso) {
    var rels = [{ t: 'sum', c: 'line', v: ['e1', 'e2', 'e3'], s: 180 }, { t: 'sum', c: 'tri', v: ['e2', 'f1', 'g1'], s: 180 },
      { t: 'eq', c: 'par', v: ['e1', 'f1'] }, { t: 'eq', c: 'par', v: ['e3', 'g1'] },
      { t: 'sum', c: 'par', v: ['e1', 'f2'], s: 180 }, { t: 'sum', c: 'par', v: ['e3', 'g2'], s: 180 },
      { t: 'sum', c: 'line', v: ['f1', 'f2'], s: 180 }, { t: 'sum', c: 'line', v: ['g1', 'g2'], s: 180 }];
    if (iso) rels = rels.concat([{ t: 'eq', c: 'iso', v: ['f1', 'g1'] }, { t: 'half', c: 'iso', a: 'e2', v: ['f1', 'g1'] }]);
    return tpl({ id: iso ? 'paraIso' : 'paraTri', lv: 'C',
      free: function (rng, L) {
        if (iso) return { f: pickA(rng, 40, 75, L), g: 0 };
        for (;;) { var f = pickA(rng, 35, 80, L), g = pickA(rng, 35, 80, L); if (180 - f - g >= 25 && f !== g) return { f: f, g: g }; }
      },
      vals: function (p) {
        var f = p.f, g = iso ? p.f : p.g;
        return { e1: f, e2: 180 - f - g, e3: g, f1: f, f2: 180 - f, g1: g, g2: 180 - g };
      },
      rels: rels,
      note: iso ? 'AB is parallel to CD. EF = EG.' : 'AB is parallel to CD.',
      geom: function (p) {
        var f = p.f, g = iso ? p.f : p.g, F = [-1 / Math.tan(f * R), 0], G = [1 / Math.tan(g * R), 0];
        var lo = Math.min(F[0], -0.6) - 0.45, hi = Math.max(G[0], 0.6) + 0.45;
        var o = { P: { E: [0, 1], F: F, G: G, A: [lo, 1], B: [hi, 1], C: [lo, 0], D: [hi, 0] },
          seg: [['A', 'B'], ['C', 'D'], ['E', 'F'], ['E', 'G']], par: [['A', 'B', 1], ['C', 'D', 1]],
          mk: { e1: ['E', 'F', 'A'], e2: ['E', 'G', 'F'], e3: ['E', 'B', 'G'], f1: ['F', 'G', 'E'], f2: ['F', 'E', 'C'], g1: ['G', 'E', 'F'], g2: ['G', 'D', 'E'] },
          name: ['A', 'B', 'C', 'D', 'E', 'F', 'G'] };
        if (iso) o.tk = [['E', 'F', 1], ['E', 'G', 1]];
        return o;
      } });
  }
  paraTri(false); paraTri(true);
  // Triangle ABC with D on BC (line BDCE). iso: AD = DC.
  function triInTri(iso) {
    var rels = [{ t: 'sum', c: 'tri', v: ['b', 'p', 'q'], s: 180 }, { t: 'sum', c: 'line', v: ['q', 'r'], s: 180 },
      { t: 'sum', c: 'tri', v: ['r', 's', 't'], s: 180 }, { t: 'sum', c: 'line', v: ['t', 'u'], s: 180 }];
    if (iso) rels = rels.concat([{ t: 'eq', c: 'iso', v: ['s', 't'] }, { t: 'half', c: 'iso', a: 'r', v: ['s', 't'] }]);
    return tpl({ id: iso ? 'triIso' : 'tri2', lv: iso ? '6C' : 'C',
      free: function (rng, L) {
        for (;;) {
          var t = pickA(rng, 25, 70, L), b = pickA(rng, 35, 80, L);
          var r = iso ? 180 - 2 * t : pickA(rng, 60, 130, L), s = 180 - r - t, pp = r - b;
          if (pp >= 20 && s >= 20 && (iso || s !== t)) return { t: t, b: b, r: r };
        }
      },
      vals: function (p) { return { b: p.b, p: p.r - p.b, q: 180 - p.r, r: p.r, s: 180 - p.r - p.t, t: p.t, u: 180 - p.t }; },
      rels: rels,
      note: iso ? 'AD = DC. BDCE is a straight line.' : 'BDCE is a straight line.',
      geom: function (p) {
        var D = [0, 0], C = [1, 0], A = iso ? dir(p.r) : inter(D, dir(p.r), C, dir(180 - p.t));
        if (!A || A[1] <= 0) return null;
        var B = add(A, dir(p.b), -A[1] / Math.sin(p.b * R));
        if (B[0] > -0.25) return null;
        var o = { P: { A: A, B: B, C: C, D: D, E: [1.4, 0] },
          seg: [['B', 'E'], ['A', 'B'], ['A', 'C'], ['A', 'D']],
          mk: { b: ['B', 'D', 'A'], p: ['A', 'B', 'D'], q: ['D', 'A', 'B'], r: ['D', 'C', 'A'], s: ['A', 'D', 'C'], t: ['C', 'A', 'D'], u: ['C', 'E', 'A'] },
          name: ['A', 'B', 'C', 'D', 'E'] };
        if (iso) o.tk = [['A', 'D', 1], ['D', 'C', 1]];
        return o;
      } });
  }
  triInTri(true); triInTri(false);
  var BY_ID = {};
  T.forEach(function (t) { BY_ID[t.id] = t; t.vars = Object.keys(t.vals(t.free(mulberry32(1), '6'))); });

  // ---- solver ----
  function relVars(r) { return r.t === 'half' ? r.v.concat([r.a]) : r.v; }
  // Can relation r give var u from the known map K? Returns { val, deps } or null.
  function derive(r, u, K) {
    if (r.t === 'const') return r.v[0] === u ? { val: r.s, deps: [] } : null;
    if (r.t === 'half') {
      if (r.v.indexOf(u) < 0 || K[r.a] == null) return null;
      return { val: (180 - K[r.a]) / 2, deps: [r.a] };
    }
    if (r.v.indexOf(u) < 0) return null;
    var others = r.v.filter(function (w) { return w !== u; });
    for (var i = 0; i < others.length; i++) if (K[others[i]] == null) return null;
    if (r.t === 'eq') return { val: K[others[0]], deps: others };
    var s = r.s - (r.k || []).reduce(function (a, b) { return a + b; }, 0);
    others.forEach(function (w) { s -= K[w]; });
    return { val: s, deps: others };
  }
  // From the givens, fill round by round with the level's chips.
  // Returns { how: { var: { rel, deps, round } } } (givens have round 0).
  function solve(tp, vals, givens, chips) {
    var K = {}, how = {}, rels = tp.rels.filter(function (r) { return chips.indexOf(r.c) >= 0; });
    givens.forEach(function (g) { K[g] = vals[g]; how[g] = { rel: -1, deps: [], round: 0 }; });
    for (var round = 1; round < 20; round++) {
      var got = [];
      tp.vars.forEach(function (u) {
        if (K[u] != null) return;
        for (var i = 0; i < rels.length; i++) {
          var d = derive(rels[i], u, K);
          if (d) { got.push([u, d, tp.rels.indexOf(rels[i])]); return; }
        }
      });
      if (!got.length) break;
      got.forEach(function (g) { K[g[0]] = g[1].val; how[g[0]] = { rel: g[2], deps: g[1].deps, round: round }; });
    }
    return how;
  }
  function closure(how, v, out) {
    out = out || {};
    if (!how[v] || out[v]) return out;
    out[v] = true;
    how[v].deps.forEach(function (d) { closure(how, d, out); });
    return out;
  }
  function subsets(list, max) {
    var out = [[]];
    list.forEach(function (v) {
      var n = out.length;
      for (var i = 0; i < n; i++) if (out[i].length < max) out.push(out[i].concat([v]));
    });
    return out;
  }
  // Every (givens, x, y) pick of a template that fits a level, worked once.
  var CFG = {};
  function configs(tp, L) {
    var key = tp.id + L;
    if (CFG[key]) return CFG[key];
    var lv = LEVELS[L], vals = tp.vals(tp.free(mulberry32(7), L)), out = [];
    subsets(tp.vars, lv.givens).forEach(function (giv) {
      var how = solve(tp, vals, giv, lv.chips);
      tp.vars.forEach(function (x) {
        if (giv.indexOf(x) >= 0 || !how[x]) return;
        var cx = closure(how, x);
        var ys = lv.two ? tp.vars : [null];
        ys.forEach(function (y) {
          if (y != null && (y === x || giv.indexOf(y) >= 0 || !how[y] || cx[y] || how[y].round <= how[x].round)) return;
          var all = {}, k;
          for (k in cx) all[k] = 1;
          if (y != null) { var cy = closure(how, y); for (k in cy) all[k] = 1; }
          if (!giv.every(function (g) { return all[g]; })) return;
          var steps = Object.keys(all).length - giv.length;
          if (y != null && steps - (Object.keys(cx).length - giv.length) < 1) return;
          if (steps < lv.lo || steps > lv.hi) return;
          out.push({ giv: giv, x: x, y: y, steps: steps });
        });
      });
    });
    CFG[key] = out;
    return out;
  }
  function templatesFor(L) { return T.filter(function (t) { return t.lv.indexOf(L) >= 0 && configs(t, L).length; }); }

  // ---- drawing ----
  var W = 340, PAD = 28;
  function screenAng(V, P) { return Math.atan2(-(P[1] - V[1]), P[0] - V[0]) / R; }
  function diffAng(a1, a2) { return ((a2 - a1) % 360 + 540) % 360 - 180; }
  // Fit the figure in W x H (y down), mirror when asked.
  function fit(g, mirror) {
    var names = Object.keys(g.P), lo = [1e9, 1e9], hi = [-1e9, -1e9];
    names.forEach(function (n) { var p = g.P[n]; lo[0] = Math.min(lo[0], p[0]); lo[1] = Math.min(lo[1], p[1]); hi[0] = Math.max(hi[0], p[0]); hi[1] = Math.max(hi[1], p[1]); });
    if (g.circ) { var c = g.P[g.circ[0]], r = g.circ[1]; lo = [Math.min(lo[0], c[0] - r), Math.min(lo[1], c[1] - r)]; hi = [Math.max(hi[0], c[0] + r), Math.max(hi[1], c[1] + r)]; }
    var w = Math.max(hi[0] - lo[0], 1e-6), h = Math.max(hi[1] - lo[1], 1e-6);
    // Height follows the figure: 190-300 px tall at 340 wide.
    var sc = Math.min((W - 2 * PAD) / w, (300 - 2 * PAD - 8) / h);
    var H = Math.max(190, Math.round(h * sc + 2 * PAD + 8));
    var ox = (W - w * sc) / 2, oy = (H - 8 - h * sc) / 2, S = {};
    names.forEach(function (n) {
      var p = g.P[n], x = ox + (p[0] - lo[0]) * sc;
      S[n] = [mirror ? W - x : x, oy + (hi[1] - p[1]) * sc];
    });
    return { S: S, sc: sc, H: H };
  }
  function boxOverlap(a, b, m) { return a.x0 < b.x1 + m && b.x0 < a.x1 + m && a.y0 < b.y1 + m && b.y0 < a.y1 + m; }
  function segHitsBox(p, q, b) {
    // Sample the segment: plenty for a 340 px figure.
    var n = Math.ceil(dist(p, q) / 3);
    for (var i = 0; i <= n; i++) {
      var t = i / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t;
      if (x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1) return true;
    }
    return false;
  }
  function textW(s, big) { return s.length * (big ? 9 : 10) + 2; }
  // Screen scene: lines, arcs with labels, point names, marks. Null when labels touch.
  function scene(pz, bend, mirror) {
    var tp = BY_ID[pz.t], p = {}, k;
    for (k in pz.p) p[k] = pz.p[k] + (bend[k] || 0);
    var g = tp.geom(p);
    if (!g) return null;
    var f = fit(g, mirror), S = f.S, H = f.H, out = { lines: [], arcs: [], names: [], rts: [], tks: [], pars: [], circ: null, boxes: [] };
    g.seg.forEach(function (s) { out.lines.push([S[s[0]], S[s[1]]]); });
    if (g.circ) out.circ = { c: S[g.circ[0]], r: g.circ[1] * f.sc };
    (g.rt || []).forEach(function (r) {
      var V = S[r[0]], u1 = dir(-screenAng(V, S[r[1]])), u2 = dir(-screenAng(V, S[r[2]])), s = 11;
      var a = add(V, u1, s), b = add(a, u2, s), c = add(V, u2, s);
      out.rts.push([a, b, c]);
    });
    (g.tk || []).forEach(function (t) {
      var a = S[t[0]], b = S[t[1]], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = dist(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [-u[1], u[0]];
      for (var i = 0; i < t[2]; i++) { var c = add(m, u, (i - (t[2] - 1) / 2) * 5); out.tks.push([add(c, nrm, 6), add(c, nrm, -6)]); }
    });
    (g.par || []).forEach(function (t) {
      var a = S[t[0]], b = S[t[1]], L = dist(a, b), u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nrm = [-u[1], u[0]];
      for (var i = 0; i < t[2]; i++) {
        var c = add([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], u, 4 + i * 7);
        out.pars.push([add(add(c, u, -7), nrm, 5), c, add(add(c, u, -7), nrm, -5)]);
      }
    });
    // Arcs: every shown mark. The label sits on the angle's middle line, far
    // enough out that its box clears both arms.
    var boxes = [], why = function (s) { Angle.why = s; return null; };
    // Everything drawn that a label must not touch: lines, ticks, corner and arrow marks.
    var segs = out.lines.concat(out.tks);
    out.rts.concat(out.pars).forEach(function (pl) { segs.push([pl[0], pl[1]], [pl[1], pl[2]]); });
    var hitsLine = function (b) {
      for (var s2 = 0; s2 < segs.length; s2++) if (segHitsBox(segs[s2][0], segs[s2][1], b)) return true;
      if (out.circ) {
        // The circle passes through the box when the box holds points both nearer and further than r.
        var c = out.circ.c, rr = out.circ.r, near = Math.hypot(Math.max(b.x0 - c[0], 0, c[0] - b.x1), Math.max(b.y0 - c[1], 0, c[1] - b.y1));
        var far = Math.max(Math.hypot(b.x0 - c[0], b.y0 - c[1]), Math.hypot(b.x1 - c[0], b.y0 - c[1]), Math.hypot(b.x0 - c[0], b.y1 - c[1]), Math.hypot(b.x1 - c[0], b.y1 - c[1]));
        if (near < rr && far > rr) return true;
      }
      return false;
    };
    var free = function (b) {
      if (b.x0 < 2 || b.x1 > W - 2 || b.y0 < 2 || b.y1 > H - 16) return false;
      for (var j = 0; j < boxes.length; j++) if (boxOverlap(b, boxes[j], 2)) return false;
      return !hitsLine({ x0: b.x0 - 1, x1: b.x1 + 1, y0: b.y0 - 1, y1: b.y1 + 1 });
    };
    for (var v in pz.show) {
      var m = g.mk[v], V = S[m[0]], a1 = screenAng(V, S[m[1]]), a2 = screenAng(V, S[m[2]]), d = diffAng(a1, a2);
      var half = Math.abs(d) / 2 * R, ray = Math.min(dist(V, S[m[1]]), dist(V, S[m[2]]));
      // Room for the letter and for the number that replaces it when found.
      var lab = pz.show[v], big = lab.length > 1, hh = 7.5;
      var hw = Math.max(textW(lab, big), pz.vals ? textW(pz.vals[v] + DEG, true) : 0) / 2;
      var sup = 0;
      [a1, a2].forEach(function (a) { var nx = Math.sin(a * R), ny = Math.cos(a * R); sup = Math.max(sup, hw * Math.abs(nx) + hh * Math.abs(ny)); });
      var ld = Math.max((sup + 3) / Math.max(Math.sin(half), 0.05), 24);
      if (Math.abs(d) > 100) ld = Math.max(ld, 26 + hh);
      if (ld + Math.max(hw, hh) > ray - 2) return why('ray ' + v);
      var r = Math.max(12, Math.min(30, ld - Math.max(hw, hh) - 3));
      var mid = a1 + d / 2, lp = [V[0] + Math.cos(mid * R) * ld, V[1] - Math.sin(mid * R) * ld];
      var b = { x0: lp[0] - hw, x1: lp[0] + hw, y0: lp[1] - hh, y1: lp[1] + hh, v: v };
      if (!free(b)) return why('label ' + v);
      boxes.push(b);
      out.arcs.push({ v: v, at: V, r: r, a1: a1, d: d, lab: lab, lp: lp });
    }
    // Point names: the first of 8 spots round the point that touches nothing,
    // trying the side away from the figure's middle first.
    var cen = [0, 0], nn = Object.keys(S).length;
    for (k in S) { cen[0] += S[k][0] / nn; cen[1] += S[k][1] / nn; }
    if (g.circ) cen = S[g.circ[0]];
    for (var ni = 0; ni < g.name.length; ni++) {
      var n = g.name[ni], P = S[n], away = Math.atan2(P[1] - cen[1], P[0] - cen[0]), spots = [];
      for (var t = 0; t < 8; t++) spots.push(away + (t % 2 ? 1 : -1) * Math.ceil(t / 2) * Math.PI / 4);
      if (dist(P, cen) < 1) spots = [Math.PI / 2, Math.PI / 4, 3 * Math.PI / 4, 0, Math.PI, -Math.PI / 4, -3 * Math.PI / 4, -Math.PI / 2];
      var placed = null;
      for (var si = 0; si < spots.length && !placed; si++) {
        var q = [P[0] + Math.cos(spots[si]) * 14, P[1] + Math.sin(spots[si]) * 14];
        var nb = { x0: q[0] - 5.5, x1: q[0] + 5.5, y0: q[1] - 7.5, y1: q[1] + 7.5, v: '#' + n };
        if (free(nb)) { placed = q; boxes.push(nb); }
      }
      if (!placed) return why('name ' + n);
      out.names.push({ n: n, at: P, lp: placed });
    }
    out.boxes = boxes;
    out.W = W; out.H = H;
    return out;
  }

  // ---- puzzles ----
  function levelOf(L) { L = String(L).toUpperCase(); return LEVELS[L] ? L : null; }
  function formatCode(L, seed) { var s = String(seed); while (s.length < 5) s = '0' + s; return L + '-' + s; }
  function parseCode(text) {
    var m = /^\s*([456C])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var L = m[1].toUpperCase(), seed = parseInt(m[2], 10);
    return { level: L, seed: seed, code: formatCode(L, seed) };
  }
  var LETTERS = 'abcdefghjkmnpqrstuvw';
  // Build the puzzle for a level and seed. Always returns one (tries the next numbers until all checks hold).
  function generate(L, seed) {
    var rng = mulberry32((seed * 8 + LEVEL_IDS.indexOf(L) + 1) >>> 0), list = templatesFor(L);
    for (var tries = 0; tries < 400; tries++) {
      // A few goes at each picked figure, so busy figures come up as often as plain ones.
      var tp = list[Math.floor(rng() * list.length)], cf = configs(tp, L);
      for (var go = 0; go < 6; go++) {
        var pz = finish(L, seed, tp, cf[Math.floor(rng() * cf.length)], tp.free(rng, L), rng);
        if (pz) return pz;
      }
    }
    return null;
  }
  // A puzzle from a template, a pick and numbers, or null when a check fails.
  function finish(L, seed, tp, c, p, rng) {
    var lv = LEVELS[L], vals = tp.vals(p), ok = true, k;
    var how = solve(tp, vals, c.giv, lv.chips);
    if (!how[c.x] || (c.y && !how[c.y])) return null;
    var need = closure(how, c.x);
    if (c.y) closure(how, c.y, need);
    for (k in need) {
      var v = vals[k];
      if (!(Number.isInteger(v) && v >= 15 && v <= 175)) ok = false;
      if (how[k].rel >= 0 && Math.abs(v - deriveVal(tp, how, vals, k)) > 1e-9) ok = false;
    }
    [c.x, c.y].forEach(function (t) { if (t && c.giv.some(function (g) { return vals[g] === vals[t]; })) ok = false; });
    if (c.y && vals[c.x] === vals[c.y]) ok = false;
    if (!ok) return null;
    // Labels: givens print their number, helpers a b c..., x and y in red.
    var order = Object.keys(need).filter(function (q) { return c.giv.indexOf(q) < 0 && q !== c.x && q !== c.y; })
      .sort(function (a, b) { return how[a].round - how[b].round || tp.vars.indexOf(a) - tp.vars.indexOf(b); });
    var label = {};
    c.giv.forEach(function (g) { label[g] = vals[g] + DEG; });
    order.forEach(function (q, i) { label[q] = LETTERS[i]; });
    label[c.x] = 'x';
    if (c.y) label[c.y] = 'y';
    var pz = { level: L, seed: seed, code: seed == null ? '' : formatCode(L, seed), t: tp.id, p: p, vals: vals, giv: c.giv, x: c.x, y: c.y || null,
      steps: Object.keys(need).length - c.giv.length, label: label, show: label, note: tp.note || '', chips: lv.chips };
    // Bend the drawing: each free angle off by up to 10 degrees, a few tries.
    var mirror = rng() < 0.5, sc = null;
    for (var b = 0; b < 8 && !sc; b++) {
      var bend = {}, amp = b < 6 ? 10 : 4;
      for (k in p) if (k !== 'rot' && k !== 'o') bend[k] = b === 7 ? 0 : Math.round((rng() * 2 - 1) * amp);
      sc = scene(pz, bend, mirror);
      if (sc) { pz.bend = bend; pz.mirror = mirror; }
    }
    if (!sc) return null;
    pz.plan = plan(pz, how);
    return pz;
  }
  // A hand-made puzzle (the README's worked examples).
  function make(L, id, p, giv, x, y) { return finish(L, null, BY_ID[id], { giv: giv, x: x, y: y || null }, p, mulberry32(11)); }
  function deriveVal(tp, how, vals, k) {
    var r = tp.rels[how[k].rel], d = derive(r, k, vals);
    return d ? d.val : NaN;
  }
  // The worked answer: each step in solver order (to x, then y).
  function plan(pz, how) {
    var need = closure(how, pz.x);
    if (pz.y) closure(how, pz.y, need);
    return Object.keys(need).filter(function (q) { return pz.giv.indexOf(q) < 0; })
      .sort(function (a, b) {
        var ya = pz.y && a === pz.y ? 1 : 0, yb = pz.y && b === pz.y ? 1 : 0;
        return how[a].round - how[b].round || ya - yb || BY_ID[pz.t].vars.indexOf(a) - BY_ID[pz.t].vars.indexOf(b);
      })
      .map(function (q) { return { v: q, rel: how[q].rel }; });
  }
  function fromCode(text) {
    var c = parseCode(text);
    return c ? generate(c.level, c.seed) : null;
  }
  function randomCode(L, rnd) { return formatCode(L, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  // Today's puzzle per level, the same for everyone (FNV-1a of the local date).
  function dailyCode(L, date) {
    var s = dateKey(date) + 'A' + L, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return formatCode(L, h % MAX_SEED);
  }
  function sceneOf(pz) { return scene(pz, pz.bend || {}, !!pz.mirror); }

  // ---- play ----
  // K: known values (givens + found). Can the player find v with chip c now?
  // Returns { ok: true, val, rel, line } or { ok: false, why }.
  function known(pz, found) {
    var K = {};
    pz.giv.forEach(function (g) { K[g] = pz.vals[g]; });
    for (var k in found) K[k] = pz.vals[k];
    return K;
  }
  function tryStep(pz, found, v, c) {
    var tp = BY_ID[pz.t], K = known(pz, found), ch = CHIPS[c];
    if (!pz.show[v] || K[v] != null) return { ok: false, why: 'That angle is known already.' };
    if (pz.chips.indexOf(c) < 0) return { ok: false, why: ch.name + ' is not a rule at this level.' };
    var fits = false;
    for (var i = 0; i < tp.rels.length; i++) {
      var r = tp.rels[i];
      if (r.c !== c || relVars(r).indexOf(v) < 0 || (r.t === 'half' && r.a === v)) continue;
      fits = true;
      var d = derive(r, v, K);
      if (d) return { ok: true, val: d.val, rel: i, line: lineText(pz, v, r, K) };
    }
    if (!fits) return { ok: false, why: ch.name + ' ' + ch.num + ' does not fit ' + pz.label[v] + '.' };
    var where = ch.where ? ' ' + ch.where : '';
    return { ok: false, why: ch.name + ' ' + ch.num + ' needs the other angles' + where + ' first.' };
  }
  // The worked line, e.g. "a = 180° − 115° = 65°". ask: end with "= ?" (the player types it).
  function lineText(pz, v, r, K, ask) {
    var lab = pz.label[v], val = pz.vals[v], end = ask ? '?' : val + DEG, M = ' \u2212 ';
    if (r.t === 'const') return lab + ' = ' + end;
    if (r.t === 'eq') return lab + ' = ' + end;
    if (r.t === 'half') return lab + ' = (180' + DEG + M + K[r.a] + DEG + ') \u00f7 2 = ' + end;
    var parts = (r.k || []).map(function (x) { return x + DEG; });
    r.v.forEach(function (w) { if (w !== v) parts.push(K[w] + DEG); });
    return lab + ' = ' + r.s + DEG + M + parts.join(M) + ' = ' + end;
  }
  // The next step to show as a hint: the first plan step not found yet.
  function nextStep(pz, found) {
    var K = known(pz, found);
    for (var i = 0; i < pz.plan.length; i++) {
      var s = pz.plan[i];
      if (K[s.v] != null) continue;
      var r = BY_ID[pz.t].rels[s.rel];
      if (derive(r, s.v, K)) return { v: s.v, c: r.c, rel: s.rel, line: lineText(pz, s.v, r, K) };
    }
    // Off the plan (Type answer filled x): any shown angle a chip can give.
    for (var v in pz.show) {
      if (K[v] != null) continue;
      for (var j = 0; j < pz.chips.length; j++) { var t = tryStep(pz, found, v, pz.chips[j]); if (t.ok) return { v: v, c: pz.chips[j], rel: t.rel, line: t.line }; }
    }
    return null;
  }
  function solved(pz, found) { return found[pz.x] != null && (!pz.y || found[pz.y] != null); }
  // Play out the plan (for tests): every step must be allowed in order.
  function playPlan(pz) {
    var found = {}, lines = [];
    for (var i = 0; i < pz.plan.length; i++) {
      var s = pz.plan[i], r = BY_ID[pz.t].rels[s.rel];
      var t = tryStep(pz, found, s.v, r.c);
      if (!t.ok || t.val !== pz.vals[s.v]) return null;
      found[s.v] = true;
      lines.push(t.line);
    }
    return solved(pz, found) ? lines : null;
  }

  var Angle = {
    CHIPS: CHIPS, LEVELS: LEVELS, LEVEL_IDS: LEVEL_IDS, MAX_SEED: MAX_SEED, TEMPLATES: T, BY_ID: BY_ID, mulberry32: mulberry32,
    solve: solve, closure: closure, configs: configs, templatesFor: templatesFor, generate: generate, formatCode: formatCode,
    parseCode: parseCode, fromCode: fromCode, make: make, randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode, scene: sceneOf,
    tryStep: tryStep, lineText: lineText, nextStep: nextStep, solved: solved, playPlan: playPlan, known: known, derive: derive
  };
  root.Angle = Angle;
  if (typeof module !== 'undefined' && module.exports) module.exports = Angle;
})(typeof window !== 'undefined' ? window : this);
