// Shape Area engine, part 3: the Challenge templates (x then y, mixes). No DOM.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.ShapeAreaParts;   // names shared between the engine parts
  var A = priv.A, D = priv.D, L = priv.L, M = priv.M, R = priv.R, R_HALF = priv.R_HALF, SIDES = priv.SIDES,
      T = priv.T, circArea = priv.circArea, circle = priv.circle, fmt = priv.fmt, lab = priv.lab, mix = priv.mix,
      path = priv.path, piNote = priv.piNote, piOf = priv.piOf, piT = priv.piT, pickR = priv.pickR, poly = priv.poly,
      quarterPath = priv.quarterPath, r6 = priv.r6, rectPts = priv.rectPts, rt = priv.rt, seg = priv.seg,
      tpl = priv.tpl, txt = priv.txt;
  // ======== Challenge: x then y, mixes ========
  tpl({ id: 'leaf', lv: 'C', round: true, ask: 'Find the shaded area.',
    note: function (v) { return 'ABCD is a square. A and C are the centres of the two quarter circles.' + piNote(v); },
    pick: function (g) { var p = pickR(g); return { s: p.r, PI: p.PI, pis: p.pis }; },
    parts: { s: L('s'), Q: A('Quarter'), Sq: A('Square'), S: A('Shaded') }, given: ['s'], targets: ['S'],
    rules: [R('Q', 'part', ['s'], function (v) { return v.PI * v.s * v.s / 4; }, function (v) { return piT(v) + ' ' + T + ' ' + v.s + ' ' + T + ' ' + v.s + ' ' + D + ' 4'; }),
      R('Sq', 'sq', ['s'], function (v) { return v.s * v.s; }, function (v) { return v.s + ' ' + T + ' ' + v.s; }),
      R('S', 'take', ['Q', 'Sq'], function (v) { return 2 * v.Q - v.Sq; }, function (v) { return fmt(v.Q) + ' + ' + fmt(v.Q) + ' ' + M + ' ' + fmt(v.Sq); })],
    fig: function (v) {
      var s = v.s;
      return [poly(rectPts(0, 0, s, s)), path([['M', 0, s], ['A', s, 0, 0, s, 0], ['A', s, 0, 0, 0, s], ['Z']], 'shade'),
        rt([0, 0], [1, 0], [0, 1]), rt([s, s], [-1, 0], [0, -1]),
        txt('A', [0, 0], 'nw'), txt('B', [s, 0], 'ne'), txt('C', [s, s], 'se'), txt('D', [0, s], 'sw'),
        lab('s', [s / 2, s], 's'), lab('S', [s / 2, s / 2], 'c')];
    } });
  function inCircle(v, s) {
    return [poly(rectPts(0, 0, s, s), 'shade'), circle([s / 2, s / 2], s / 2, 'fillc')];
  }
  tpl({ id: 'sq-circle', lv: 'C', round: true, ask: 'Find the side x, then the shaded area y.',
    note: function (v) { return 'The square has an area of ' + v.A + ' cm\u00b2. The circle just fits in the square.' + piNote(v); },
    pick: function (g) { var s = g.one(SIDES); return mix({ A: s * s }, piOf(s / 2)); },
    parts: { A: A('Square'), x: L('x'), r: L('r'), Ci: A('Circle'), y: A('y') }, given: ['A'], targets: ['x', 'y'],
    rules: [R('x', 'sq', ['A'], function (v) { return Math.sqrt(v.A); }, null, true),
      R('r', 'circ', ['x'], function (v) { return v.x / 2; }, function (v) { return v.x + ' ' + D + ' 2'; }),
      circArea('Ci', 'r'),
      R('y', 'take', ['A', 'Ci'], function (v) { return v.A - v.Ci; }, function (v) { return v.A + ' ' + M + ' ' + fmt(v.Ci); })],
    fig: function (v) { return inCircle(v, v.x).concat([lab('x', [v.x / 2, v.x], 's'), lab('A', [v.x / 2, v.x / 2], 'c', 'Square')]); } });
  tpl({ id: 'sq-circle-edge', lv: 'C', round: true, ask: 'Find the side x, then the shaded area y.',
    note: function (v) { return 'The circle just fits in the square. Its round edge is ' + fmt(v.C) + ' cm.' + piNote(v); },
    pick: function (g) { var p = pickR(g, [7, 14, 21], [5, 10, 15, 20]); return { C: r6(2 * p.PI * p.r), PI: p.PI, pis: p.pis }; },
    parts: { C: L('Round edge'), x: L('x'), r: L('r'), Sq: A('Square'), Ci: A('Circle'), y: A('y') }, given: ['C'], targets: ['x', 'y'],
    rules: [R('x', 'edge', ['C'], function (v) { return v.C / v.PI; }, function (v) { return fmt(v.C) + ' ' + D + ' ' + piT(v); }),
      R('r', 'circ', ['x'], function (v) { return v.x / 2; }, function (v) { return v.x + ' ' + D + ' 2'; }),
      R('Sq', 'sq', ['x'], function (v) { return v.x * v.x; }, function (v) { return v.x + ' ' + T + ' ' + v.x; }),
      circArea('Ci', 'r'),
      R('y', 'take', ['Sq', 'Ci'], function (v) { return v.Sq - v.Ci; }, function (v) { return fmt(v.Sq) + ' ' + M + ' ' + fmt(v.Ci); })],
    fig: function (v) { return inCircle(v, v.x).concat([lab('x', [v.x / 2, v.x], 's')]); } });
  tpl({ id: 'track', lv: 'C', round: true, ask: 'Find x, then the area y.',
    note: function (v) { return 'The two ends are half circles. The dashed lines are diameters.' + piNote(v); },
    pick: function (g) { var p = pickR(g, [7, 14], [5, 10, 15]), x = g.int(Math.ceil(2.5 * p.r), 5 * p.r); return { T: x + 2 * p.r, d: 2 * p.r, PI: p.PI, pis: p.pis }; },
    parts: { T: L('T'), d: L('d'), x: L('x'), r: L('r'), Re: A('Rectangle'), Ci: A('Circle'), y: A('y') }, given: ['T', 'd'], targets: ['x', 'y'],
    rules: [R('x', 'opp', ['T', 'd'], function (v) { return v.T - v.d; }, function (v) { return v.T + ' ' + M + ' ' + v.d; }),
      R_HALF, R('Re', 'rect', ['x', 'd'], function (v) { return v.x * v.d; }, function (v) { return v.x + ' ' + T + ' ' + v.d; }),
      circArea('Ci', 'r'),
      R('y', 'cut', ['Re', 'Ci'], function (v) { return v.Re + v.Ci; }, function (v) { return fmt(v.Re) + ' + ' + fmt(v.Ci); })],
    fig: function (v) {
      var x = v.x, d = v.d, r = d / 2, top = -r * 0.55;
      return [path([['M', 0, 0], ['L', x, 0], ['A', r, 0, 1, x, d], ['L', 0, d], ['A', r, 0, 1, 0, 0], ['Z']], 'shade', [[x + r, r], [-r, r]]),
        seg([0, 0], [0, d], 'dsh'), seg([x, 0], [x, d], 'dsh'), seg([-r, top], [x + r, top], 'dim'),
        lab('T', [x / 2, top], 'n'), lab('d', [0, r], 'e'), lab('x', [x / 2, d], 's'), lab('y', [x * 0.72, r], 'c')];
    } });
  tpl({ id: 'four-quarters', lv: 'C', round: true, ask: 'Find the radius x, then the shaded area y.',
    note: function (v) { return 'Each corner of the square has a quarter circle. The four are the same size and meet at the middle of each side.' + piNote(v); },
    pick: function (g) { var s = g.one(SIDES); return mix({ s: s }, piOf(s / 2)); },
    parts: { s: L('s'), x: L('x'), Sq: A('Square'), Ci: A('Circle'), y: A('y') }, given: ['s'], targets: ['x', 'y'],
    rules: [R('x', 'circ', ['s'], function (v) { return v.s / 2; }, function (v) { return v.s + ' ' + D + ' 2'; }),
      R('Sq', 'sq', ['s'], function (v) { return v.s * v.s; }, function (v) { return v.s + ' ' + T + ' ' + v.s; }),
      circArea('Ci', 'x'),
      R('y', 'take', ['Sq', 'Ci'], function (v) { return v.Sq - v.Ci; }, function (v) { return fmt(v.Sq) + ' ' + M + ' ' + fmt(v.Ci); })],
    fig: function (v) {
      var s = v.s, r = s / 2;
      return [poly(rectPts(0, 0, s, s), 'shade'),
        path([['M', 0, 0], ['L', r, 0], ['A', r, 0, 1, 0, r], ['Z']]), path([['M', s, 0], ['L', s, r], ['A', r, 0, 1, s - r, 0], ['Z']]),
        path([['M', s, s], ['L', s - r, s], ['A', r, 0, 1, s, s - r], ['Z']]), path([['M', 0, s], ['L', 0, s - r], ['A', r, 0, 1, r, s], ['Z']]),
        lab('s', [r, 0], 'n'), lab('x', [r / 2, s], 's'), lab('y', [r, r], 'c')];
    } });
  tpl({ id: 'rect-semi', lv: 'C', round: true, ask: 'Find the area of the shape.',
    note: function (v) { return 'A half circle sits on the right side of the rectangle.' + piNote(v); },
    pick: function (g) { var p = pickR(g, [7, 14], [5, 10, 15]); return { L: g.int(p.r + 3, 4 * p.r), d: 2 * p.r, PI: p.PI, pis: p.pis }; },
    parts: { L: L('L'), d: L('d'), r: L('r'), Re: A('Rectangle'), Hf: A('Half circle'), Ar: A('Area') }, given: ['L', 'd'], targets: ['Ar'],
    rules: [R('Re', 'rect', ['L', 'd'], function (v) { return v.L * v.d; }, function (v) { return v.L + ' ' + T + ' ' + v.d; }), R_HALF,
      R('Hf', 'part', ['r'], function (v) { return v.PI * v.r * v.r / 2; }, function (v) { return piT(v) + ' ' + T + ' ' + v.r + ' ' + T + ' ' + v.r + ' ' + D + ' 2'; }),
      R('Ar', 'cut', ['Re', 'Hf'], function (v) { return v.Re + v.Hf; }, function (v) { return fmt(v.Re) + ' + ' + fmt(v.Hf); })],
    fig: function (v) {
      var l = v.L, d = v.d, r = d / 2;
      return [path([['M', 0, 0], ['L', l, 0], ['A', r, 0, 1, l, d], ['L', 0, d], ['Z']], 'shade', [[l + r, r]]), seg([l, 0], [l, d], 'dsh'),
        lab('L', [l / 2, 0], 'n'), lab('d', [0, r], 'w'), lab('Ar', [l / 2, r], 'c', 'Area')];
    } });
  tpl({ id: 'rect-quarter', lv: 'C', round: true, ask: 'Find the length x, then the shaded area y.',
    note: function (v) { return 'The rectangle has an area of ' + v.A + ' cm\u00b2. O is the centre of the quarter circle.' + piNote(v); },
    pick: function (g) { var p = pickR(g, [7, 14, 21], [10, 20]), x = g.int(p.r + 4, 3 * p.r); return { A: x * p.r, r: p.r, PI: p.PI, pis: p.pis }; },
    parts: { A: A('Rectangle'), r: L('r'), x: L('x'), Q: A('Quarter'), y: A('y') }, given: ['A', 'r'], targets: ['x', 'y'],
    rules: [R('x', 'rect', ['A', 'r'], function (v) { return v.A / v.r; }, function (v) { return v.A + ' ' + D + ' ' + v.r; }),
      R('Q', 'part', ['r'], function (v) { return v.PI * v.r * v.r / 4; }, function (v) { return piT(v) + ' ' + T + ' ' + v.r + ' ' + T + ' ' + v.r + ' ' + D + ' 4'; }),
      R('y', 'take', ['A', 'Q'], function (v) { return v.A - v.Q; }, function (v) { return v.A + ' ' + M + ' ' + fmt(v.Q); })],
    fig: function (v) {
      var x = v.x, r = v.r;
      return [poly([[0, 0], [x, 0], [x, -r], [0, -r]], 'shade'), quarterPath(r, 'fillc'), txt('O', [0, 0], 'sw'),
        lab('r', [0, -r / 2], 'w'), lab('x', [x / 2, 0], 's'), lab('y', [r + (x - r) / 2, -r / 2], 'c')];
    } });
  tpl({ id: 'sq-semi-perim', lv: 'C', round: true, ask: 'Find the side x, then the perimeter y of the whole shape.',
    note: function (v) { return 'The square has an area of ' + v.A + ' cm\u00b2. A half circle sits on its top side.' + piNote(v); },
    pick: function (g) { var s = g.one(SIDES); return mix({ A: s * s }, piOf(s / 2)); },
    parts: { A: A('Square'), x: L('x'), Cv: L('Curve'), y: L('y') }, given: ['A'], targets: ['x', 'y'],
    rules: [R('x', 'sq', ['A'], function (v) { return Math.sqrt(v.A); }, null, true),
      R('Cv', 'part', ['x'], function (v) { return v.PI * v.x / 2; }, function (v) { return piT(v) + ' ' + T + ' ' + v.x + ' ' + D + ' 2'; }),
      R('y', 'add', ['Cv', 'x'], function (v) { return v.Cv + 3 * v.x; }, function (v) { return fmt(v.Cv) + ' + ' + v.x + ' + ' + v.x + ' + ' + v.x; })],
    fig: function (v) {
      var s = v.x, r = s / 2;
      return [path([['M', 0, 0], ['A', r, 0, 1, s, 0], ['L', s, s], ['L', 0, s], ['Z']], 'fillc', [[r, -r]]), seg([0, 0], [s, 0], 'dsh'),
        lab('x', [r, s], 's'), lab('A', [r, r], 'c', 'Square'), lab('y', [r, -r * 0.45], 'c', 'Perimeter')];
    } });

})(typeof window !== 'undefined' ? window : globalThis);
