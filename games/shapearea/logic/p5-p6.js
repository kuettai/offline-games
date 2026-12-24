// Shape Area engine, part 2: the P5 templates (triangles, shaded, cut up) and P6 (circles, half and quarter circles). No DOM.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.ShapeAreaParts;   // names shared between the engine parts
  var A = priv.A, D = priv.D, H = priv.H, L = priv.L, L_PARTS = priv.L_PARTS, L_RULES = priv.L_RULES, M = priv.M,
      R = priv.R, T = priv.T, circle = priv.circle, dot = priv.dot, fmt = priv.fmt, lLabs = priv.lLabs,
      lPts = priv.lPts, lab = priv.lab, mix = priv.mix, path = priv.path, piNote = priv.piNote, pickL = priv.pickL,
      pickR = priv.pickR, poly = priv.poly, rectPts = priv.rectPts, rt = priv.rt, seg = priv.seg, tpl = priv.tpl,
      txt = priv.txt;
  priv.circArea = circArea; priv.piT = piT; priv.quarterPath = quarterPath;
  // ======== P5: triangles, shaded = big - small, cut up ========
  function triFig(v) {
    var ax = v.o ? -v.o : v.ax, out = [poly([[0, v.h], [v.b, v.h], [ax, 0]], 'shade'), seg([ax, 0], [ax, v.h], 'dsh')];
    if (v.o) out.push(seg([ax, v.h], [0, v.h], 'dsh'));
    var cx = v.o ? (v.b - v.o) / 3 + v.b * 0.15 : (v.b + ax) / 2 + (v.b - ax) * 0.12;
    out.push(rt([ax, v.h], [1, 0], [0, -1]), lab('b', [v.b / 2, v.h], 's'), lab('h', [ax, v.h / 2], 'w'), lab('A', [cx, v.h * 0.72], 'c', 'Area'));
    return out;
  }
  tpl({ id: 'tri-area', lv: '5', ask: 'Find the area of the triangle.',
    note: function (v) { return v.o ? 'The dashed line is the height. It falls outside the triangle.' : 'The dashed line is the height.'; },
    pick: function (g) {
      var b = g.int(4, 20), h = g.int(3, 16), out = g.r() < 0.5;
      if ((b * h) % 2) return null;
      return { b: b, h: h, o: out ? g.int(2, Math.max(2, Math.round(b * 0.6))) : 0, ax: out ? 0 : g.int(1, b - 1) };
    },
    parts: { b: L('b'), h: L('h'), A: A('Area') }, given: ['b', 'h'], targets: ['A'],
    rules: [R('A', 'tri', ['b', 'h'], function (v) { return v.b * v.h / 2; }, function (v) { return H + ' ' + T + ' ' + v.b + ' ' + T + ' ' + v.h; })],
    fig: triFig });
  tpl({ id: 'tri-height', lv: '5', ask: 'Find the height of the triangle.',
    note: function (v) { return 'The triangle has an area of ' + v.A + ' cm\u00b2. The dashed line is the height.'; },
    pick: function (g) { var b = g.int(4, 20), h = g.int(3, 16); return (b * h) % 2 || b === h ? null : { b: b, A: b * h / 2, o: 0, ax: g.int(1, b - 1) }; },
    parts: { b: L('b'), A: A('Area'), h: L('Height') }, given: ['b', 'A'], targets: ['h'],
    rules: [R('h', 'tri', ['A', 'b'], function (v) { return v.A * 2 / v.b; }, function (v) { return v.A + ' ' + T + ' 2 ' + D + ' ' + v.b; })],
    fig: triFig });
  tpl({ id: 'tri-in-rect', lv: '5', ask: 'Find the shaded area.', note: function () { return 'The top corner of the triangle is on the top side.'; },
    pick: function (g) { var l = g.int(6, 20), b = g.int(4, 16); return (l * b) % 2 ? null : { L: l, B: b, p: g.int(1, l - 1) }; },
    parts: { L: L('L'), B: L('B'), S: A('Shaded') }, given: ['L', 'B'], targets: ['S'],
    rules: [R('S', 'tri', ['L', 'B'], function (v) { return v.L * v.B / 2; }, function (v) { return H + ' ' + T + ' ' + v.L + ' ' + T + ' ' + v.B; })],
    fig: function (v) {
      return [poly(rectPts(0, 0, v.L, v.B)), poly([[0, v.B], [v.L, v.B], [v.p, 0]], 'shade'),
        lab('L', [v.L / 2, v.B], 's'), lab('B', [v.L, v.B / 2], 'e')];
    } });
  tpl({ id: 'frame', lv: '5', ask: 'Find the shaded area.', note: function () { return 'A small rectangle is cut out of a big one.'; },
    pick: function (g) {
      var l = g.int(10, 20), b = g.int(8, 16), il = g.int(4, l - 4), ib = g.int(3, b - 4);
      return { L: l, B: b, l: il, b: ib, ox: g.int(2, l - il - 2), oy: g.int(2, b - ib - 2) };
    },
    parts: { L: L('L'), B: L('B'), l: L('l'), b: L('b'), Big: A('Big'), Small: A('Small'), S: A('Shaded') },
    given: ['L', 'B', 'l', 'b'], targets: ['S'],
    rules: [R('Big', 'rect', ['L', 'B'], function (v) { return v.L * v.B; }, function (v) { return v.L + ' ' + T + ' ' + v.B; }),
      R('Small', 'rect', ['l', 'b'], function (v) { return v.l * v.b; }, function (v) { return v.l + ' ' + T + ' ' + v.b; }),
      R('S', 'take', ['Big', 'Small'], function (v) { return v.Big - v.Small; }, function (v) { return v.Big + ' ' + M + ' ' + v.Small; })],
    fig: function (v) {
      var o = rectPts(0, 0, v.L, v.B), i = rectPts(v.ox, v.oy, v.l, v.b);
      return [path([['M'].concat(o[0]), ['L'].concat(o[1]), ['L'].concat(o[2]), ['L'].concat(o[3]), ['Z'],
        ['M'].concat(i[0]), ['L'].concat(i[3]), ['L'].concat(i[2]), ['L'].concat(i[1]), ['Z']], 'shade'),
      lab('L', [v.L / 2, v.B], 's'), lab('B', [0, v.B / 2], 'w'),
      lab('l', [v.ox + v.l / 2, v.oy + v.b], 'n'), lab('b', [v.ox + v.l, v.oy + v.b / 2], 'w')];
    } });
  tpl({ id: 'L-area', lv: '5', ask: 'Find the area of the shape.', note: function () { return 'All corners are right angles.'; },
    pick: function (g) { var v = pickL(g, 20); v.tk = g.r() < 0.4 ? 1 : 0; return v; },
    parts: L_PARTS({ Ar: A('Area') }), given: ['W', 'H', 'w1', 'h2'], targets: ['Ar'],
    variant: function (v) { return { drop: v.tk ? 'cut' : 'take' }; },
    rules: L_RULES.concat([
      R('Ar', 'cut', ['w1', 'H', 'a', 'h2'], function (v) { return v.w1 * v.H + v.a * v.h2; }, function (v) { return v.w1 + ' ' + T + ' ' + v.H + ' + ' + v.a + ' ' + T + ' ' + v.h2; }),
      R('Ar', 'take', ['W', 'H', 'a', 'b'], function (v) { return v.W * v.H - v.a * v.b; }, function (v) { return v.W + ' ' + T + ' ' + v.H + ' ' + M + ' ' + v.a + ' ' + T + ' ' + v.b; })]),
    fig: function (v) {
      var labs = lLabs(v, ['W', 'H', 'w1', 'h2', 'a'].concat(v.tk ? ['b'] : []));
      var bar = Math.min(v.W, v.h2) > Math.min(v.w1, v.H - v.h2);
      return [poly(lPts(v), 'shade')].concat(labs, [lab('Ar', bar ? [v.W * 0.4, v.H - v.h2 / 2] : [v.w1 / 2, (v.H - v.h2) * 0.5], 'c', 'Area')]);
    } });
  tpl({ id: 'rect-corner', lv: '5', ask: 'Find the shaded area.', note: function () { return 'A right-angled triangle is cut off one corner of the rectangle.'; },
    pick: function (g) {
      var l = g.int(8, 20), b = g.int(6, 16), p = g.int(3, l - 4), q = g.int(3, b - 3);
      return (p * q) % 2 ? null : { L: l, B: b, p: p, q: q };
    },
    parts: { L: L('L'), B: L('B'), p: L('p'), q: L('q'), Re: A('Rectangle'), Tr: A('Triangle'), S: A('Shaded') },
    given: ['L', 'B', 'p', 'q'], targets: ['S'],
    rules: [R('Re', 'rect', ['L', 'B'], function (v) { return v.L * v.B; }, function (v) { return v.L + ' ' + T + ' ' + v.B; }),
      R('Tr', 'tri', ['p', 'q'], function (v) { return v.p * v.q / 2; }, function (v) { return H + ' ' + T + ' ' + v.p + ' ' + T + ' ' + v.q; }),
      R('S', 'take', ['Re', 'Tr'], function (v) { return v.Re - v.Tr; }, function (v) { return v.Re + ' ' + M + ' ' + v.Tr; })],
    fig: function (v) {
      return [poly([[0, 0], [v.L - v.p, 0], [v.L, v.q], [v.L, v.B], [0, v.B]], 'shade'), poly([[v.L - v.p, 0], [v.L, 0], [v.L, v.q]], 'gone'),
        lab('L', [v.L / 2, v.B], 's'), lab('B', [0, v.B / 2], 'w'), lab('p', [v.L - v.p / 2, 0], 'n'), lab('q', [v.L, v.q / 2], 'e'),
        lab('S', [v.L * 0.4, v.B * 0.55], 'c', 'Shaded')];
    } });
  tpl({ id: 'sq-tri', lv: '5', ask: 'Find the shaded area.', note: function (v) { return 'The square has an area of ' + v.A + ' cm\u00b2.'; },
    pick: function (g) { var s = 2 * g.int(2, 10); return { A: s * s }; },
    parts: { A: A('Square'), s: L('s'), S: A('Shaded') }, given: ['A'], targets: ['S'],
    rules: [R('s', 'sq', ['A'], function (v) { return Math.sqrt(v.A); }, null, true),
      R('S', 'tri', ['s'], function (v) { return v.s * v.s / 2; }, function (v) { return H + ' ' + T + ' ' + v.s + ' ' + T + ' ' + v.s; })],
    fig: function (v) {
      return [poly(rectPts(0, 0, v.s, v.s)), poly([[0, 0], [0, v.s], [v.s, v.s]], 'shade'), rt([v.s, 0], [-1, 0], [0, 1]),
        lab('s', [v.s / 2, v.s], 's'), lab('A', [v.s * 0.68, v.s * 0.27], 'c', 'Square'), lab('S', [v.s * 0.3, v.s * 0.74], 'c', 'Shaded')];
    } });
  tpl({ id: 'house', lv: '5', ask: 'Find the area of the shape.', note: function () { return 'A triangle sits on top of a rectangle. The dashed line is its height.'; },
    pick: function (g) {
      var l = g.int(6, 20), b = g.int(4, 14), h = g.int(3, 10);
      return (l * h) % 2 ? null : { L: l, B: b, h: h, p: g.int(2, l - 2) };
    },
    parts: { L: L('L'), B: L('B'), h: L('h'), Re: A('Rectangle'), Tr: A('Triangle'), Ar: A('Area') },
    given: ['L', 'B', 'h'], targets: ['Ar'],
    rules: [R('Re', 'rect', ['L', 'B'], function (v) { return v.L * v.B; }, function (v) { return v.L + ' ' + T + ' ' + v.B; }),
      R('Tr', 'tri', ['L', 'h'], function (v) { return v.L * v.h / 2; }, function (v) { return H + ' ' + T + ' ' + v.L + ' ' + T + ' ' + v.h; }),
      R('Ar', 'cut', ['Re', 'Tr'], function (v) { return v.Re + v.Tr; }, function (v) { return v.Re + ' + ' + v.Tr; })],
    fig: function (v) {
      return [poly([[0, v.h], [v.p, 0], [v.L, v.h], [v.L, v.h + v.B], [0, v.h + v.B]], 'shade'), seg([0, v.h], [v.L, v.h], 'dsh'),
        seg([v.p, 0], [v.p, v.h], 'dsh'), rt([v.p, v.h], [1, 0], [0, -1]),
        lab('L', [v.L / 2, v.h + v.B], 's'), lab('B', [0, v.h + v.B / 2], 'w'), lab('h', [v.p, v.h * 0.5], 'e'),
        lab('Ar', [v.L / 2, v.h + v.B / 2], 'c', 'Area')];
    } });

  // ======== P6: circles, half and quarter circles ========
  // pi text and value ride along in v.pis / v.PI; sums use them.
  function piT(v) { return v.pis; }
  var R_HALF = R('r', 'circ', ['d'], function (v) { return v.d / 2; }, function (v) { return v.d + ' ' + D + ' 2'; });
  function circArea(out, rIn) {
    return R(out, 'circ', [rIn], function (v) { return v.PI * v[rIn] * v[rIn]; }, function (v) { return piT(v) + ' ' + T + ' ' + v[rIn] + ' ' + T + ' ' + v[rIn]; });
  }
  function circFig(v, r, labs) {
    return [circle([0, 0], r, 'shade'), dot([0, 0]), txt('O', [0, 0], 'sw')].concat(labs);
  }
  tpl({ id: 'circle-area', lv: '6', round: true, ask: 'Find the area of the circle.',
    note: function (v) { return 'O is the centre.' + piNote(v); },
    pick: function (g) { return pickR(g); },
    parts: { r: L('r'), A: A('Area') }, given: ['r'], targets: ['A'], rules: [circArea('A', 'r')],
    fig: function (v) { return circFig(v, v.r, [seg([0, 0], [v.r, 0]), lab('r', [v.r / 2, 0], 'n'), lab('A', [0, v.r * 0.5], 'c', 'Area')]); } });
  tpl({ id: 'circle-d-area', lv: '6', round: true, ask: 'Find the area of the circle.',
    note: function (v) { return 'O is the centre. The line through O is a diameter.' + piNote(v); },
    pick: function (g) { var p = pickR(g); return mix({ d: 2 * p.r }, { PI: p.PI, pis: p.pis }); },
    parts: { d: L('d'), r: L('r'), A: A('Area') }, given: ['d'], targets: ['A'], rules: [R_HALF, circArea('A', 'r')],
    fig: function (v) { return circFig(v, v.r, [seg([-v.r, 0], [v.r, 0]), lab('d', [v.r / 2, 0], 'n'), lab('A', [0, v.r * 0.5], 'c', 'Area')]); } });
  tpl({ id: 'circle-edge', lv: '6', round: true, ask: 'Find the length round the circle.',
    note: function (v) { return 'O is the centre.' + piNote(v); },
    pick: function (g) { var p = pickR(g); return g.r() < 0.5 ? p : { d: 2 * p.r, PI: p.PI, pis: p.pis }; },
    variant: function (v) { return v.d ? { given: ['d'] } : {}; },
    parts: { r: L('r'), d: L('d'), C: L('Round edge') }, given: ['r'], targets: ['C'],
    rules: [R('C', 'edge', ['r'], function (v) { return 2 * v.PI * v.r; }, function (v) { return '2 ' + T + ' ' + piT(v) + ' ' + T + ' ' + v.r; }),
      R('C', 'edge', ['d'], function (v) { return v.PI * v.d; }, function (v) { return piT(v) + ' ' + T + ' ' + v.d; })],
    fig: function (v) {
      var r = v.d ? v.d / 2 : v.r, l = v.d ? [seg([-r, 0], [r, 0]), lab('d', [r / 2, 0], 'n')] : [seg([0, 0], [r, 0]), lab('r', [r / 2, 0], 'n')];
      return [circle([0, 0], r, 'fillc'), dot([0, 0]), txt('O', [0, 0], 'sw')].concat(l, [lab('C', [0, r * 0.5], 'c', 'Round edge')]);
    } });
  function semiPath(r, cls) { return path([['M', -r, 0], ['A', r, 0, 1, r, 0], ['Z']], cls, [[0, -r], [-r, 0], [r, 0]]); }
  tpl({ id: 'semi-area', lv: '6', round: true, ask: 'Find the area of the half circle.',
    note: function (v) { return 'O is the centre of the straight side.' + piNote(v); },
    pick: function (g) { var p = pickR(g); return { d: 2 * p.r, PI: p.PI, pis: p.pis }; },
    parts: { d: L('d'), r: L('r'), A: A('Area') }, given: ['d'], targets: ['A'],
    rules: [R_HALF, R('A', 'part', ['r'], function (v) { return v.PI * v.r * v.r / 2; }, function (v) { return piT(v) + ' ' + T + ' ' + v.r + ' ' + T + ' ' + v.r + ' ' + D + ' 2'; })],
    fig: function (v) { return [semiPath(v.r, 'shade'), dot([0, 0]), lab('d', [0, 0], 's'), lab('A', [0, -v.r * 0.45], 'c', 'Area')]; } });
  function quarterPath(r, cls) { return path([['M', 0, 0], ['L', 0, -r], ['A', r, 0, 1, r, 0], ['Z']], cls, [[0, -r], [r, 0], [r * 0.71, -r * 0.71]]); }
  tpl({ id: 'quarter-perim', lv: '6', round: true, ask: 'Find the perimeter of the quarter circle.',
    note: function (v) { return 'O is the centre.' + piNote(v); },
    pick: function (g) { return pickR(g); },
    parts: { r: L('r'), Cv: L('Curve'), P: L('Perimeter') }, given: ['r'], targets: ['P'],
    rules: [R('Cv', 'part', ['r'], function (v) { return 2 * v.PI * v.r / 4; }, function (v) { return '2 ' + T + ' ' + piT(v) + ' ' + T + ' ' + v.r + ' ' + D + ' 4'; }),
      R('P', 'add', ['Cv', 'r'], function (v) { return v.Cv + 2 * v.r; }, function (v) { return fmt(v.Cv) + ' + ' + v.r + ' + ' + v.r; })],
    fig: function (v) { return [quarterPath(v.r), rt([0, 0], [1, 0], [0, -1]), txt('O', [0, 0], 'sw'), lab('r', [v.r / 2, 0], 's'), lab('P', [v.r * 0.4, -v.r * 0.42], 'c', 'Perimeter')]; } });
  tpl({ id: 'semi-perim', lv: '6', round: true, ask: 'Find the perimeter of the half circle.',
    note: function (v) { return 'The straight side is a diameter.' + piNote(v); },
    pick: function (g) { var p = pickR(g); return { d: 2 * p.r, PI: p.PI, pis: p.pis }; },
    parts: { d: L('d'), Cv: L('Curve'), P: L('Perimeter') }, given: ['d'], targets: ['P'],
    rules: [R('Cv', 'part', ['d'], function (v) { return v.PI * v.d / 2; }, function (v) { return piT(v) + ' ' + T + ' ' + v.d + ' ' + D + ' 2'; }),
      R('P', 'add', ['Cv', 'd'], function (v) { return v.Cv + v.d; }, function (v) { return fmt(v.Cv) + ' + ' + v.d; })],
    fig: function (v) { var r = v.d / 2; return [semiPath(r, 'fillc'), lab('d', [0, 0], 's'), lab('P', [0, -r * 0.45], 'c', 'Perimeter')]; } });
  function sqQuarter(v, s) {
    return [poly([[0, 0], [s, 0], [s, -s], [0, -s]], 'shade'), quarterPath(s, 'fillc'), txt('O', [0, 0], 'sw')];
  }
  tpl({ id: 'sq-quarter', lv: '6', round: true, ask: 'Find the shaded area.',
    note: function (v) { return 'O is the centre of the quarter circle. It fits the square.' + piNote(v); },
    pick: function (g) { var p = pickR(g); return { s: p.r, PI: p.PI, pis: p.pis }; },
    parts: { s: L('s'), Sq: A('Square'), Q: A('Quarter'), S: A('Shaded') }, given: ['s'], targets: ['S'],
    rules: [R('Sq', 'sq', ['s'], function (v) { return v.s * v.s; }, function (v) { return v.s + ' ' + T + ' ' + v.s; }),
      R('Q', 'part', ['s'], function (v) { return v.PI * v.s * v.s / 4; }, function (v) { return piT(v) + ' ' + T + ' ' + v.s + ' ' + T + ' ' + v.s + ' ' + D + ' 4'; }),
      R('S', 'take', ['Sq', 'Q'], function (v) { return v.Sq - v.Q; }, function (v) { return fmt(v.Sq) + ' ' + M + ' ' + fmt(v.Q); })],
    fig: function (v) { return sqQuarter(v, v.s).concat([lab('s', [v.s / 2, 0], 's'), lab('S', [v.s * 0.84, -v.s * 0.86], 'c')]); } });

  tpl({ id: 'ring', lv: '6', round: true, ask: 'Find the shaded area.',
    note: function (v) { return 'Both circles have centre O.' + piNote(v); },
    pick: function (g) {
      var p = pickR(g, [7, 14, 21, 28], [3, 4, 5, 6, 8, 10, 12, 15, 20]);
      var big = (p.pis === '22/7' ? [14, 21, 28, 35, 42] : [6, 8, 10, 12, 15, 16, 18, 20, 24, 25, 30]).filter(function (x) { return x >= p.r * 1.4; });
      return big.length ? { r: p.r, R: g.one(big), PI: p.PI, pis: p.pis } : null;
    },
    parts: { R: L('R'), r: L('r'), Bg: A('Big circle'), Sm: A('Small circle'), S: A('Shaded') }, given: ['R', 'r'], targets: ['S'],
    rules: [circArea('Bg', 'R'), circArea('Sm', 'r'),
      R('S', 'take', ['Bg', 'Sm'], function (v) { return v.Bg - v.Sm; }, function (v) { return fmt(v.Bg) + ' ' + M + ' ' + fmt(v.Sm); })],
    fig: function (v) {
      return [circle([0, 0], v.R, 'shade'), circle([0, 0], v.r, 'fillc'), seg([0, 0], [v.R, 0]), seg([0, 0], [0, v.r]), dot([0, 0]), txt('O', [0, 0], 'nw'),
        lab('R', [(v.r + v.R) / 2, 0], 'n'), lab('r', [0, v.r / 2], 'e')];
    } });
  tpl({ id: 'rect-circle', lv: '6', round: true, ask: 'Find the shaded area.',
    note: function (v) { return 'A circle is cut out of the rectangle. O is its centre.' + piNote(v); },
    pick: function (g) {
      var p = pickR(g, [7, 14], [3, 4, 5, 6, 8, 10]), l = g.int(2 * p.r + 3, 4 * p.r + 6), b = g.int(2 * p.r + 2, 3 * p.r + 4);
      return l === b ? null : { L: l, B: b, r: p.r, PI: p.PI, pis: p.pis };
    },
    parts: { L: L('L'), B: L('B'), r: L('r'), Re: A('Rectangle'), Ci: A('Circle'), S: A('Shaded') }, given: ['L', 'B', 'r'], targets: ['S'],
    rules: [R('Re', 'rect', ['L', 'B'], function (v) { return v.L * v.B; }, function (v) { return v.L + ' ' + T + ' ' + v.B; }), circArea('Ci', 'r'),
      R('S', 'take', ['Re', 'Ci'], function (v) { return v.Re - v.Ci; }, function (v) { return v.Re + ' ' + M + ' ' + fmt(v.Ci); })],
    fig: function (v) {
      var c = [v.L / 2, v.B / 2];
      return [poly(rectPts(0, 0, v.L, v.B), 'shade'), circle(c, v.r, 'fillc'), seg(c, [c[0] + v.r, c[1]]), dot(c), txt('O', c, 'sw'),
        lab('L', [v.L / 2, v.B], 's'), lab('B', [v.L, v.B / 2], 'e'), lab('r', [c[0] + v.r / 2, c[1]], 'n')];
    } });


  priv.R_HALF = R_HALF;
})(typeof window !== 'undefined' ? window : globalThis);
