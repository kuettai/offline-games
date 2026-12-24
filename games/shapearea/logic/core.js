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
//
// Part 1 of the engine (games/shapearea/logic/, in load order; see CODE-STRUCTURE.md): levels, chips, numbers,
// template helpers, and the P4 templates (rectangles, squares, L-shapes).
(function (root) {
  'use strict';
  var priv = {};   // names shared between the engine parts (CODE-STRUCTURE.md)
  if (typeof module !== 'undefined' && module.exports) module.exports = priv; else root.ShapeAreaParts = priv;
  priv.A = A; priv.L = L; priv.R = R; priv.circle = circle; priv.dot = dot; priv.dp2 = dp2; priv.fmt = fmt;
  priv.gen = gen; priv.isWhole = isWhole; priv.lLabs = lLabs; priv.lPts = lPts; priv.lab = lab; priv.mix = mix;
  priv.mulberry32 = mulberry32; priv.path = path; priv.piNote = piNote; priv.piOf = piOf; priv.pickL = pickL;
  priv.pickR = pickR; priv.poly = poly; priv.r6 = r6; priv.rectPts = rectPts; priv.rt = rt; priv.seg = seg;
  priv.tpl = tpl; priv.txt = txt;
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


  priv.CHIPS = CHIPS; priv.D = D; priv.H = H; priv.LEVELS = LEVELS; priv.LV = LV; priv.L_PARTS = L_PARTS;
  priv.L_RULES = L_RULES; priv.M = M; priv.MAX_SEED = MAX_SEED; priv.SIDES = SIDES; priv.T = T; priv.TPL = TPL;
  priv.UNIT = UNIT;
})(typeof window !== 'undefined' ? window : globalThis);
