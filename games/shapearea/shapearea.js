// Shape Area engine: templates, generator, solver, codes, daily puzzle and the
// figure as an SVG string. No DOM, so tests run it in Node.
//
// A puzzle is a template (a figure with named parts and rules between them)
// plus numbers from a seeded mulberry32. The solver knows only the level's
// chips (rules): it starts from the given parts and fills every part a chip
// can fill, round by round. A puzzle is kept only when the targets fill, the
// step count is in the level's band, every given is used, every number is
// whole (P4-P5) or has at most 2 decimals (P6, Challenge), a target is not a
// given number, and no two figure labels touch.
(function (root) {
  'use strict';
  var MAX_SEED = 100000;
  var LV = ['4', '5', '6', 'C'];
  var P4 = ['opp', 'add', 'rect', 'sq'], P5 = P4.concat(['tri', 'take', 'cut']), P6 = P5.concat(['circ', 'edge', 'part']);
  var LEVELS = {
    '4': { id: '4', name: 'P4', chips: P4, band: [1, 3], dec: false },
    '5': { id: '5', name: 'P5', chips: P5, band: [1, 3], dec: false },
    '6': { id: '6', name: 'P6', chips: P6, band: [1, 3], dec: true },
    'C': { id: 'C', name: 'Challenge', chips: P6, band: [3, 5], dec: true }
  };
  var CHIPS = {
    opp: { name: 'Opposite sides', sym: '=', why: 'Opposite sides of a rectangle are the same length. In an L-shape, the long side is the two short ones together.' },
    add: { name: 'Add sides', sym: '+', why: 'The perimeter is all the sides added up. Half the perimeter of a rectangle is length + breadth.' },
    rect: { name: 'Rectangle', sym: 'l \u00d7 b', why: 'A rectangle\u2019s area is length \u00d7 breadth. Going back: side = area \u00f7 the other side.' },
    sq: { name: 'Square', sym: 's \u00d7 s', why: 'A square\u2019s area is side \u00d7 side. Going back: find the number that times itself makes the area.' },
    tri: { name: 'Triangle', sym: '\u00bd b h', why: 'A triangle is half of base \u00d7 height. The height can fall outside the triangle.' },
    take: { name: 'Take away', sym: 'big \u2212 small', why: 'The shaded part is the big shape take away the small shape.' },
    cut: { name: 'Cut up', sym: 'parts', why: 'Cut the shape into parts you know, then add the parts.' },
    circ: { name: 'Circle', sym: '\u03c0 r\u00b2', why: 'A circle\u2019s area is \u03c0 \u00d7 r \u00d7 r. The radius is half the diameter.' },
    edge: { name: 'Round edge', sym: '2 \u03c0 r', why: 'The length round a circle is 2 \u00d7 \u03c0 \u00d7 r, which is \u03c0 \u00d7 d.' },
    part: { name: 'Part circle', sym: '\u00f7 2, \u00f7 4', why: 'A half circle is a whole circle \u00f7 2. A quarter circle is \u00f7 4.' }
  };
  var UNIT = { len: 'cm', area: 'cm\u00b2' };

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
  function gen(rng) {
    return {
      r: rng,
      int: function (lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); },
      one: function (list) { return list[Math.floor(rng() * list.length)]; }
    };
  }

  // ---- numbers ----
  function r6(x) { return Math.round(x * 1e6) / 1e6; }
  function isWhole(x) { return Math.abs(x - Math.round(x)) < 1e-6; }
  function dp2(x) { return Math.abs(x * 100 - Math.round(x * 100)) < 1e-6; }
  function fmt(x) { return String(Math.round(x * 100) / 100); }
  var T = '\u00d7', D = '\u00f7', M = '\u2212', H = '\u00bd';

  // ---- template helpers ----
  function L(label) { return { kind: 'len', label: label }; }
  function A(label) { return { kind: 'area', label: label }; }
  // A rule fills `out` from `ins` with one chip. f: the value; t: the sum as text.
  // back: a square read backwards ("s x s = 144, so s = 12").
  function R(out, chip, ins, f, t, back) { return { out: out, chip: chip, ins: ins, f: f, t: t, back: !!back }; }
  function poly(pts, cls) { return { t: 'poly', pts: pts, cls: cls || 'fillc' }; }
  function seg(a, b, cls) { return { t: 'line', a: a, b: b, cls: cls || 'ln' }; }
  function circle(c, r, cls) { return { t: 'circle', c: c, r: r, cls: cls || 'fillc' }; }
  function path(segs, cls, ext) { return { t: 'path', segs: segs, cls: cls || 'fillc', ext: ext || [] }; }
  function rt(at, u, w) { return { t: 'rt', at: at, u: u, w: w }; }
  function lab(part, at, dir, cap) { return { t: 'lab', part: part, at: at, dir: dir, cap: cap || '' }; }
  function txt(s, at, dir) { return { t: 'txt', s: s, at: at, dir: dir }; }
  function dot(at) { return { t: 'dot', at: at }; }
  function rectPts(x, y, w, h) { return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]; }
  // A radius and its pi: multiples of 7 take 22/7, the others 3.14.
  function pickR(g, r7, r10) {
    if (g.r() < 0.5) return { r: g.one(r7 || [7, 14, 21, 28, 35, 42]), PI: 22 / 7, pis: '22/7' };
    return { r: g.one(r10 || [3, 4, 5, 6, 8, 9, 10, 12, 15, 16, 18, 20, 24, 25, 30]), PI: 3.14, pis: '3.14' };
  }
  function piNote(v) { return ' Take \u03c0 = ' + v.pis + '.'; }
  function piOf(r) { return r % 7 === 0 ? { PI: 22 / 7, pis: '22/7' } : { PI: 3.14, pis: '3.14' }; }
  function mix(a, b) { for (var k in b) a[k] = b[k]; return a; }

  var SIDES = [14, 28, 42, 10, 12, 16, 18, 20, 24, 30, 40];
  var TPL = [];
  function tpl(o) { TPL.push(o); }

  // ======== P4: rectangles, squares, L-shapes, sides up to 20 cm ========
  function rectFig(w, h, labs) { return [poly(rectPts(0, 0, w, h))].concat(labs); }
  function rlab(v, w, h, bot, side, mid, cap) {
    return rectFig(w, h, [lab(bot, [w / 2, h], 's'), lab(side, [w, h / 2], 'e')].concat(mid ? [lab(mid, [w / 2, h / 2], 'c', cap)] : []));
  }
  tpl({ id: 'rect-side', lv: '4', ask: 'Find the missing side.',
    note: function (v) { return 'The rectangle has an area of ' + v.A + ' cm\u00b2.'; },
    pick: function (g) { var l = g.int(3, 20), b = g.int(2, 20); return l === b ? null : { l: l, A: l * b }; },
    parts: { l: L('l'), A: A('Area'), s: L('Side') }, given: ['l', 'A'], targets: ['s'],
    rules: [R('s', 'rect', ['A', 'l'], function (v) { return v.A / v.l; }, function (v) { return v.A + ' ' + D + ' ' + v.l; })],
    fig: function (v) { return rlab(v, v.l, v.s, 'l', 's', 'A', 'Area'); } });
  tpl({ id: 'rect-area', lv: '4', ask: 'Find the area of the rectangle.',
    pick: function (g) { var l = g.int(3, 20), b = g.int(2, 15); return l === b ? null : { l: l, b: b }; },
    parts: { l: L('l'), b: L('b'), A: A('Area') }, given: ['l', 'b'], targets: ['A'],
    rules: [R('A', 'rect', ['l', 'b'], function (v) { return v.l * v.b; }, function (v) { return v.l + ' ' + T + ' ' + v.b; })],
    fig: function (v) { return rlab(v, v.l, v.b, 'l', 'b', 'A', 'Area'); } });
  tpl({ id: 'rect-perim', lv: '4', ask: 'Find the perimeter of the rectangle.',
    pick: function (g) { var l = g.int(3, 20), b = g.int(2, 15); return l === b ? null : { l: l, b: b }; },
    parts: { l: L('l'), b: L('b'), P: L('Perimeter') }, given: ['l', 'b'], targets: ['P'],
    rules: [R('P', 'add', ['l', 'b'], function (v) { return 2 * (v.l + v.b); }, function (v) { return [v.l, v.b, v.l, v.b].join(' + '); })],
    fig: function (v) { return rlab(v, v.l, v.b, 'l', 'b', 'P', 'Perimeter'); } });
  tpl({ id: 'sq-side', lv: '4', ask: 'Find the side of the square.',
    note: function (v) { return 'The square has an area of ' + v.A + ' cm\u00b2.'; },
    pick: function (g) { var s = g.int(3, 20); return { A: s * s }; },
    parts: { A: A('Area'), s: L('Side') }, given: ['A'], targets: ['s'],
    rules: [R('s', 'sq', ['A'], function (v) { return Math.sqrt(v.A); }, null, true)],
    fig: function (v) { return rectFig(v.s, v.s, [lab('s', [v.s, v.s / 2], 'e'), lab('A', [v.s / 2, v.s / 2], 'c', 'Area'), rt([0, v.s], [1, 0], [0, -1])]); } });
  tpl({ id: 'sq-perim', lv: '4', ask: 'Find the perimeter of the square.',
    note: function (v) { return 'The square has an area of ' + v.A + ' cm\u00b2.'; },
    pick: function (g) { var s = g.int(3, 20); return { A: s * s }; },
    parts: { A: A('Area'), s: L('s'), P: L('Perimeter') }, given: ['A'], targets: ['P'],
    rules: [R('s', 'sq', ['A'], function (v) { return Math.sqrt(v.A); }, null, true),
      R('P', 'add', ['s'], function (v) { return 4 * v.s; }, function (v) { return [v.s, v.s, v.s, v.s].join(' + '); })],
    fig: function (v) { return rectFig(v.s, v.s, [lab('s', [v.s / 2, v.s], 's'), lab('A', [v.s / 2, v.s / 2], 'c', 'Area'), rt([0, v.s], [1, 0], [0, -1])]); } });
  tpl({ id: 'rect-perim-area', lv: '4', ask: 'Find the perimeter of the rectangle.',
    note: function (v) { return 'The rectangle has an area of ' + v.A + ' cm\u00b2.'; },
    pick: function (g) { var l = g.int(3, 20), b = g.int(2, 15); return l === b ? null : { l: l, A: l * b }; },
    parts: { l: L('l'), A: A('Area'), b: L('b'), P: L('Perimeter') }, given: ['l', 'A'], targets: ['P'],
    rules: [R('b', 'rect', ['A', 'l'], function (v) { return v.A / v.l; }, function (v) { return v.A + ' ' + D + ' ' + v.l; }),
      R('P', 'add', ['l', 'b'], function (v) { return 2 * (v.l + v.b); }, function (v) { return [v.l, v.b, v.l, v.b].join(' + '); })],
    fig: function (v) { return rlab(v, v.l, v.b, 'l', 'b', 'A', 'Area'); } });
  tpl({ id: 'rect-from-perim', lv: '4', ask: 'Find the area of the rectangle.',
    note: function (v) { return 'The perimeter of the rectangle is ' + v.P + ' cm.'; },
    pick: function (g) { var l = g.int(3, 20), b = g.int(2, 15); return l === b ? null : { l: l, P: 2 * (l + b) }; },
    parts: { l: L('l'), P: L('Perimeter'), b: L('b'), A: A('Area') }, given: ['l', 'P'], targets: ['A'],
    rules: [R('b', 'add', ['P', 'l'], function (v) { return v.P / 2 - v.l; }, function (v) { return v.P + ' ' + D + ' 2 ' + M + ' ' + v.l; }),
      R('A', 'rect', ['l', 'b'], function (v) { return v.l * v.b; }, function (v) { return v.l + ' ' + T + ' ' + v.b; })],
    fig: function (v) { return rlab(v, v.l, v.b, 'l', 'b', 'A', 'Area'); } });
  // L-shape: W wide, H high; the left column is w1 wide, the bottom bar h2 high.
  // a = the inner flat edge (W - w1), b = the inner upright edge (H - h2).
  function pickL(g, max) {
    var W = g.int(6, max), Hh = g.int(6, max), w1 = g.int(2, W - 3), h2 = g.int(2, Hh - 3);
    return { W: W, H: Hh, w1: w1, h2: h2 };
  }
  function lPts(v) { var b = v.H - v.h2; return [[0, 0], [v.w1, 0], [v.w1, b], [v.W, b], [v.W, v.H], [0, v.H]]; }
  var L_RULES = [
    R('a', 'opp', ['W', 'w1'], function (v) { return v.W - v.w1; }, function (v) { return v.W + ' ' + M + ' ' + v.w1; }),
    R('b', 'opp', ['H', 'h2'], function (v) { return v.H - v.h2; }, function (v) { return v.H + ' ' + M + ' ' + v.h2; })];
  function lLabs(v, which) {
    var b = v.H - v.h2, a = v.W - v.w1;
    var at = { W: lab('W', [v.W / 2, v.H], 's'), H: lab('H', [0, v.H / 2], 'w'), w1: lab('w1', [v.w1 / 2, 0], 'n'),
      h2: lab('h2', [v.W, b + v.h2 / 2], 'e'), a: lab('a', [v.w1 + a / 2, b], 'n'), b: lab('b', [v.w1, b / 2], 'e') };
    return which.map(function (k) { return at[k]; });
  }
  var L_PARTS = function (extra) { return mix({ W: L('W'), H: L('H'), w1: L('w1'), h2: L('h2'), a: L('a'), b: L('b') }, extra); };
  tpl({ id: 'L-perim', lv: '4', ask: 'Find the perimeter.', note: function () { return 'All corners are right angles.'; },
    pick: function (g) { return pickL(g, 20); },
    parts: L_PARTS({ P: L('Perimeter') }), given: ['W', 'H', 'w1', 'h2'], targets: ['P'],
    rules: L_RULES.concat([R('P', 'add', ['W', 'H', 'w1', 'h2', 'a', 'b'], function (v) { return v.W + v.H + v.w1 + v.b + v.a + v.h2; },
      function (v) { return [v.W, v.H, v.w1, v.b, v.a, v.h2].join(' + '); })]),
    fig: function (v) {
      var b = v.H - v.h2, a = v.W - v.w1;
      var bar = Math.min(v.W, v.h2) > Math.min(v.w1, b);
      return [poly(lPts(v))].concat(lLabs(v, ['W', 'H', 'w1', 'h2', 'a', 'b']), [lab('P', bar ? [v.W * 0.4, v.H - v.h2 / 2] : [v.w1 / 2, b * 0.5], 'c', 'Perimeter')]);
    } });
  tpl({ id: 'L-side', lv: '4', ask: 'Find the missing side.', note: function () { return 'All corners are right angles.'; },
    pick: function (g) { var v = pickL(g, 20); v.dn = g.r() < 0.5 ? 1 : 0; return v; },
    variant: function (v) { return v.dn ? { given: ['H', 'h2'], targets: ['b'] } : { given: ['W', 'w1'], targets: ['a'] }; },
    parts: L_PARTS({}), given: ['W', 'w1'], targets: ['a'], rules: L_RULES,
    fig: function (v) { return [poly(lPts(v))].concat(lLabs(v, v.dn ? ['H', 'h2', 'b'] : ['W', 'w1', 'a'])); } });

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

  // ======== solver ========
  // Round by round, every rule whose inputs are known fills its part.
  function chain(rules, known) {
    var k = mix({}, known), prod = {}, more = true;
    while (more) {
      more = false;
      var add = {};
      for (var i = 0; i < rules.length; i++) {
        var ru = rules[i];
        if (k[ru.out] || add[ru.out] != null) continue;
        if (ru.ins.every(function (x) { return k[x]; })) add[ru.out] = i;
      }
      for (var o in add) { k[o] = true; prod[o] = add[o]; more = true; }
    }
    return { known: k, prod: prod };
  }
  // The rules still needed, in order, to fill every target from `known`; null if stuck.
  function plan(p, known) {
    var c = chain(p.rules, known), list = [], seen = {}, used = {};
    function need(part) {
      if (known[part]) { used[part] = true; return true; }
      var i = c.prod[part];
      if (i == null) return false;
      var ins = p.rules[i].ins;
      for (var j = 0; j < ins.length; j++) if (!need(ins[j])) return false;
      if (!seen[i]) { seen[i] = true; list.push(i); }
      return true;
    }
    for (var t = 0; t < p.targets.length; t++) if (!need(p.targets[t])) return null;
    return { list: list, used: used };
  }
  function givenSet(p) { var k = {}; p.given.forEach(function (g) { k[g] = true; }); return k; }
  // The next step to take from `known`: the first rule of the plan.
  function next(p, known) { var pl = plan(p, known); return pl && pl.list.length ? pl.list[0] : null; }
  // Steps mode: a chip (and maybe a tapped part) picks a rule, or says why not.
  function tryChip(p, known, chip, part) {
    var ok = function (r) { return r.chip === chip && !known[r.out] && r.ins.every(function (x) { return known[x]; }); };
    var i;
    if (part) {
      if (known[part]) return { err: 'known' };
      for (i = 0; i < p.rules.length; i++) if (p.rules[i].out === part && ok(p.rules[i])) return { i: i };
      var fits = p.rules.some(function (r) { return r.out === part && r.chip === chip; });
      return { err: fits ? 'wait' : 'chip' };
    }
    var pl = plan(p, known);
    if (pl) for (i = 0; i < pl.list.length; i++) if (ok(p.rules[pl.list[i]])) return { i: pl.list[i] };
    for (i = 0; i < p.rules.length; i++) if (ok(p.rules[i])) return { i: i };
    return { err: 'none' };
  }
  var NEED = {
    opp: 'Opposite sides needs the long side and the short side you know.',
    add: 'Add sides needs every side first.',
    rect: 'Rectangle needs two of: length, breadth, area.',
    sq: 'Square needs the side or the area.',
    tri: 'Triangle needs the base and the height, or the area.',
    take: 'Take away needs the big part and the small part first.',
    cut: 'Cut up needs each part first.',
    circ: 'Circle needs the radius or the diameter.',
    edge: 'Round edge needs the radius, the diameter or the length round.',
    part: 'Part circle needs the radius or the diameter.'
  };

  // ======== lines ========
  function unitOf(p, part) { return UNIT[p.parts[part].kind]; }
  function lineText(p, i, hide) {
    var r = p.rules[i], v = p.vals, lb = p.parts[r.out].label;
    var val = hide ? '?' : fmt(v[r.out]) + ' ' + unitOf(p, r.out);
    if (r.back) return lb + ' ' + T + ' ' + lb + ' = ' + fmt(v[r.ins[0]]) + ', so ' + lb + ' = ' + val;
    return lb + ' = ' + r.t(v) + ' = ' + val;
  }
  // A typed answer: a number within 0.005 of the value ("8", "8.0", "78.50").
  function matches(value, typed) {
    var s = String(typed == null ? '' : typed).trim();
    if (!/^\d+(\.\d*)?$|^\.\d+$/.test(s)) return false;
    return Math.abs(parseFloat(s) - value) < 0.005;
  }

  // ======== figure layout ========
  var FW = 340, NOTE_H = 16, CH = 8.6, CAP_CH = 6.4, LH = 19, CAP_H = 14;
  function eachPt(prims, fn) {
    prims.forEach(function (q) {
      if (q.t === 'poly') q.pts.forEach(fn);
      else if (q.t === 'line') { fn(q.a); fn(q.b); }
      else if (q.t === 'circle') { fn([q.c[0] - q.r, q.c[1] - q.r]); fn([q.c[0] + q.r, q.c[1] + q.r]); }
      else if (q.t === 'path') { q.segs.forEach(function (s) { if (s[0] !== 'Z') fn(s.slice(-2)); }); q.ext.forEach(fn); }
      else if (q.at) fn(q.at);
    });
  }
  function textOf(p, part, known) {
    var pt = p.parts[part], unit = UNIT[pt.kind], isT = p.targets.indexOf(part) >= 0;
    var val = fmt(p.vals[part]) + ' ' + unit;
    var unk = isT ? (pt.label.length === 1 ? pt.label : '? ' + unit) : (pt.label.length <= 2 ? pt.label : '?');
    var given = p.given.indexOf(part) >= 0;
    var state = given ? 'given' : known && known[part] ? 'known' : 'unknown';
    return { s: state === 'unknown' ? unk : val, state: state, target: isT, w: Math.max(val.length, unk.length) };
  }
  function boxAt(x, y, dir, w, h) {
    var g = 6;
    switch (dir) {
      case 'n': return [x - w / 2, y - g - h, w, h];
      case 's': return [x - w / 2, y + g, w, h];
      case 'e': return [x + g + 1, y - h / 2, w, h];
      case 'w': return [x - g - 1 - w, y - h / 2, w, h];
      case 'ne': return [x + 4, y - 4 - h, w, h];
      case 'nw': return [x - 4 - w, y - 4 - h, w, h];
      case 'se': return [x + 4, y + 4, w, h];
      case 'sw': return [x - 4 - w, y + 4, w, h];
      default: return [x - w / 2, y - h / 2, w, h];
    }
  }
  function hit(a, b) { return a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3]; }
  function layout(p) {
    var prims = TPL_BY[p.tpl].fig(p.vals), fy = p.vals._fy || 1;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    eachPt(prims, function (q) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
    var bw = Math.max(x1 - x0, 1e-6), bh = Math.max((y1 - y0) * fy, 1e-6), side = 64;
    var k = (FW - 2 * side) / bw;
    var Hh = Math.round(Math.min(300, Math.max(180, bh * k + 84)));
    k = Math.min(k, (Hh - 84) / bh);
    var out = null;
    for (var tries = 0; tries < 14; tries++) {
      var ox = FW / 2 - (x0 + x1) / 2 * k, oy = (Hh - NOTE_H) / 2 - (y0 + y1) / 2 * fy * k;
      var X = function (x) { return ox + x * k; }, Y = function (y) { return oy + y * fy * k; };
      var labs = [], fits = true;
      prims.forEach(function (q) {
        if (q.t !== 'lab' && q.t !== 'txt') return;
        var x = X(q.at[0]), y = Y(q.at[1]);
        if (q.t === 'txt') { labs.push({ q: q, box: boxAt(x, y, q.dir, q.s.length * 7 + 2, 14) }); return; }
        var tx = textOf(p, q.part, null), w = Math.max(tx.w * CH + 4, q.cap ? q.cap.length * CAP_CH + 2 : 0), h = LH + (q.cap ? CAP_H : 0);
        labs.push({ q: q, box: boxAt(x, y, q.dir, w, h) });
      });
      labs.forEach(function (l) { var b = l.box; if (b[0] < 2 || b[1] < 2 || b[0] + b[2] > FW - 2 || b[1] + b[3] > Hh - NOTE_H - 2) fits = false; });
      out = { prims: prims, k: k, fy: fy, X: X, Y: Y, H: Hh, labs: labs };
      if (fits) break;
      k *= 0.92;
      out = null;
    }
    return out;
  }
  // Drawing checks: labels apart, not too long and thin, no sharp triangle.
  function figOk(p) {
    var lay = layout(p);
    if (!lay) return 'labels out';
    var L2 = lay.labs;
    for (var i = 0; i < L2.length; i++) for (var j = i + 1; j < L2.length; j++) if (hit(L2[i].box, L2[j].box)) return 'labels touch';
    var bad = '';
    lay.prims.forEach(function (q) {
      if (q.t !== 'poly' || q.pts.length !== 3) return;
      var P = q.pts.map(function (pt) { return [lay.X(pt[0]), lay.Y(pt[1])]; });
      for (var a = 0; a < 3; a++) {
        var o = P[a], u = P[(a + 1) % 3], w = P[(a + 2) % 3];
        var ux = u[0] - o[0], uy = u[1] - o[1], wx = w[0] - o[0], wy = w[1] - o[1];
        var cos = (ux * wx + uy * wy) / Math.sqrt((ux * ux + uy * uy) * (wx * wx + wy * wy));
        if (Math.acos(Math.max(-1, Math.min(1, cos))) * 180 / Math.PI < 14) bad = 'thin triangle';
      }
    });
    if (bad) return bad;
    var x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    eachPt(lay.prims.filter(function (q) { return q.t !== 'lab' && q.t !== 'txt'; }), function (q) {
      x0 = Math.min(x0, lay.X(q[0])); x1 = Math.max(x1, lay.X(q[0])); y0 = Math.min(y0, lay.Y(q[1])); y1 = Math.max(y1, lay.Y(q[1]));
    });
    var r = (x1 - x0) / Math.max(1, y1 - y0);
    if (r > 3.4 || r < 1 / 3.4) return 'too thin';
    if (y1 - y0 < 50 || x1 - x0 < 50) return 'too small';
    return '';
  }

  // ======== build + check ========
  var TPL_BY = {};
  TPL.forEach(function (t) { TPL_BY[t.id] = t; });
  function assemble(t, lv, v) {
    var vr = t.variant ? t.variant(v) : {}, chips = LEVELS[lv].chips;
    var all = t.rules.filter(function (r) { return r.chip !== vr.drop; });
    var p = { tpl: t.id, level: lv, ask: t.ask, note: t.note ? t.note(v) : '', parts: t.parts,
      given: vr.given || t.given, targets: vr.targets || t.targets,
      rules: all.filter(function (r) { return chips.indexOf(r.chip) >= 0; }), vals: mix({}, v), pis: v.pis || '' };
    var vals = p.vals, more = true;
    while (more) {
      more = false;
      all.forEach(function (r) {
        if (vals[r.out] == null && r.ins.every(function (x) { return vals[x] != null; })) { vals[r.out] = r6(r.f(vals)); more = true; }
      });
    }
    var pl = plan(p, givenSet(p));
    if (!pl) { p.bad = 'unsolved'; return p; }
    p.plan = pl.list; p.steps = pl.list.length;
    p.bad = check(p, pl);
    return p;
  }
  function check(p, pl) {
    var lv = LEVELS[p.level], i;
    if (p.steps < lv.band[0] || p.steps > lv.band[1]) return 'steps ' + p.steps;
    for (i = 0; i < p.given.length; i++) if (!pl.used[p.given[i]]) return 'unused ' + p.given[i];
    var seen = {};
    p.given.forEach(function (g) { seen[g] = 1; });
    pl.list.forEach(function (ri) { seen[p.rules[ri].out] = 1; });
    for (var k in seen) {
      var x = p.vals[k];
      if (typeof x !== 'number' || !isFinite(x) || x <= 0) return 'bad value ' + k;
      if (!(lv.dec ? dp2(x) : isWhole(x))) return 'decimals ' + k;
      if (p.parts[k].kind === 'len' && x < 2) return 'short ' + k;
    }
    for (i = 0; i < p.targets.length; i++) {
      var tv = p.vals[p.targets[i]];
      if (p.given.some(function (g) { return Math.abs(p.vals[g] - tv) < 1e-9; })) return 'target equals a given';
    }
    return figOk(p);
  }
  function generate(lv, seed) {
    var rng = mulberry32((seed * 8 + LV.indexOf(lv) + 1) >>> 0), g = gen(rng);
    var list = TPL.filter(function (t) { return t.lv === lv; });
    for (var tries = 0; tries < 3000; tries++) {
      var t = list[Math.floor(rng() * list.length)], v = t.pick(g);
      if (!v) continue;
      v._fy = t.round ? 1 : 0.9 + 0.2 * rng();
      var p = assemble(t, lv, v);
      if (!p.bad) return p;
    }
    return null;
  }
  // A puzzle from a template and its numbers (the README examples), drawn true to size.
  function make(id, lv, v) {
    var t = TPL_BY[id];
    if (!t) return null;
    return assemble(t, lv, mix({ _fy: 1 }, v));
  }

  // ======== codes + daily ========
  function formatCode(lv, seed) { return lv + '-' + String(seed).padStart(5, '0'); }
  function parseCode(text) {
    var m = /^\s*([456C])\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var lv = m[1].toUpperCase(), seed = parseInt(m[2], 10);
    return { level: lv, seed: seed, code: formatCode(lv, seed) };
  }
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var p = null;
    for (var k = 0; !p && k < 50; k++) p = generate(c.level, (c.seed + k * 7919) % MAX_SEED);
    if (!p) return null;
    p.code = c.code; p.seed = c.seed;
    return p;
  }
  function randomCode(lv, rnd) { return formatCode(lv, Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function dateKey(date) {
    var d = date || new Date(), q = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + q(d.getMonth() + 1) + q(d.getDate());
  }
  // Same for everyone on that local date, no network (FNV-1a, like Letter Sums).
  function dailyCode(lv, date) {
    var s = dateKey(date) + 'A' + lv, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return formatCode(lv, h % MAX_SEED);
  }

  // ======== SVG ========
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
  function n1(x) { return Math.round(x * 10) / 10; }
  // view: { known: {part: true}, ring: part, sel: part, tap: true when parts can be tapped }
  function render(p, view) {
    view = view || {};
    var lay = layout(p), known = view.known || {};
    if (!lay) return '';
    var X = lay.X, Y = lay.Y, k = lay.k, fy = lay.fy, out = [];
    var pt = function (q) { return n1(X(q[0])) + ' ' + n1(Y(q[1])); };
    lay.prims.forEach(function (q) {
      var cls = q.cls || '';
      if (q.t === 'poly') out.push('<polygon class="ln ' + cls + '" points="' + q.pts.map(function (a) { return n1(X(a[0])) + ',' + n1(Y(a[1])); }).join(' ') + '"/>');
      else if (q.t === 'circle') out.push('<ellipse class="ln ' + cls + '" cx="' + n1(X(q.c[0])) + '" cy="' + n1(Y(q.c[1])) + '" rx="' + n1(q.r * k) + '" ry="' + n1(q.r * k * fy) + '"/>');
      else if (q.t === 'path') {
        var d = q.segs.map(function (s) {
          if (s[0] === 'Z') return 'Z';
          if (s[0] === 'A') return 'A' + n1(s[1] * k) + ' ' + n1(s[1] * k * fy) + ' 0 ' + s[2] + ' ' + s[3] + ' ' + n1(X(s[4])) + ' ' + n1(Y(s[5]));
          return s[0] + pt(s.slice(1));
        }).join(' ');
        out.push('<path class="ln ' + cls + '" fill-rule="evenodd" d="' + d + '"/>');
      } else if (q.t === 'line') out.push('<line class="' + cls + '" x1="' + n1(X(q.a[0])) + '" y1="' + n1(Y(q.a[1])) + '" x2="' + n1(X(q.b[0])) + '" y2="' + n1(Y(q.b[1])) + '"/>');
      else if (q.t === 'rt') {
        var o = [X(q.at[0]), Y(q.at[1])], m = 9;
        var u = [q.u[0], q.u[1] * (fy || 1)], w = [q.w[0], q.w[1] * (fy || 1)];
        var nu = Math.hypot(u[0], u[1]) || 1, nw = Math.hypot(w[0], w[1]) || 1;
        var a = [o[0] + u[0] / nu * m, o[1] + u[1] / nu * m], b = [o[0] + w[0] / nw * m, o[1] + w[1] / nw * m], c = [a[0] + b[0] - o[0], a[1] + b[1] - o[1]];
        out.push('<polyline class="rt" points="' + [a, c, b].map(function (z) { return n1(z[0]) + ',' + n1(z[1]); }).join(' ') + '"/>');
      } else if (q.t === 'dot') out.push('<circle class="dot" cx="' + n1(X(q.at[0])) + '" cy="' + n1(Y(q.at[1])) + '" r="2.4"/>');
    });
    lay.labs.forEach(function (l) {
      var q = l.q, b = l.box, cx = n1(b[0] + b[2] / 2);
      if (q.t === 'txt') { out.push('<text class="pt" x="' + cx + '" y="' + n1(b[1] + b[3] / 2) + '">' + esc(q.s) + '</text>'); return; }
      var tx = textOf(p, q.part, known), tap = view.tap && tx.state !== 'given';
      var cls = 'lb ' + (tx.state === 'given' ? 'lg' : tx.target ? (tx.state === 'known' ? 'lxv' : 'lx') : (tx.state === 'known' ? 'lf' : 'lh'));
      if (view.ring === q.part) cls += ' ring';
      if (view.sel === q.part) cls += ' sel';
      if (tap) cls += ' tap';
      var g = '<g class="' + cls + '" data-part="' + esc(q.part) + '"' + (tap ? ' role="button" tabindex="0" aria-label="' + esc(p.parts[q.part].label + ': ' + tx.s) + '"' : '') + '>';
      g += '<rect class="hitbox" x="' + n1(b[0] - 3) + '" y="' + n1(b[1] - 2) + '" width="' + n1(b[2] + 6) + '" height="' + n1(b[3] + 4) + '" rx="5"/>';
      var ty = b[1] + LH / 2;
      if (q.cap) { g += '<text class="cap" x="' + cx + '" y="' + n1(b[1] + CAP_H / 2) + '">' + esc(q.cap) + '</text>'; ty += CAP_H; }
      g += '<text class="tv" x="' + cx + '" y="' + n1(ty) + '">' + esc(tx.s) + '</text></g>';
      out.push(g);
    });
    out.push('<text class="nts" x="' + (FW - 6) + '" y="' + (lay.H - 5) + '">Not drawn to scale</text>');
    var aria = p.ask + ' ' + p.given.map(function (g) { return p.parts[g].label + ' ' + fmt(p.vals[g]) + ' ' + unitOf(p, g); }).join(', ') + '.';
    return '<svg class="fig" viewBox="0 0 ' + FW + ' ' + lay.H + '" role="img" aria-label="' + esc(aria) + '">' +
      '<defs><pattern id="sa-h" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">' +
      '<rect width="7" height="7" class="shbg"/><line x1="0" y1="0" x2="0" y2="7" class="shl"/></pattern></defs>' + out.join('') + '</svg>';
  }

  var Area = {
    LEVELS: LEVELS, LV: LV, CHIPS: CHIPS, NEED: NEED, UNIT: UNIT, MAX_SEED: MAX_SEED,
    TEMPLATES: TPL.map(function (t) { return { id: t.id, lv: t.lv }; }),
    mulberry32: mulberry32, fmt: fmt, matches: matches,
    parseCode: parseCode, formatCode: formatCode, fromCode: fromCode, randomCode: randomCode, dateKey: dateKey, dailyCode: dailyCode,
    generate: generate, make: make, chain: chain, plan: plan, next: next, givenSet: givenSet, tryChip: tryChip,
    lineText: lineText, unitOf: unitOf, textOf: textOf, layout: layout, figOk: figOk, render: render
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Area;
  else root.ShapeArea = Area;
})(typeof window !== 'undefined' ? window : globalThis);
