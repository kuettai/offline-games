// Pip Climb pencil sketches with Rough.js (js/vendor/rough.min.js): the cover (one per class + weapon) and one
// drawing per foe in a 100 x 100 box. Fixed seeds, so a foe looks the same every time.
// Ink is currentColor; paper fills use var(--card), so light and dark both work.
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  // to: where the shapes go (the svg, or a layer in it; grp() points it at a group for a while).
  function kit(svg, to) {
    var rc = root.rough.svg(svg), seed = 1, K;
    var o = function (x) {
      var b = { stroke: 'currentColor', strokeWidth: 1.6, roughness: 1.3, bowing: 1, seed: seed++ };
      for (var k in x) b[k] = x[k];
      return b;
    };
    var paper = function (x) { var b = o({ fill: 'var(--card)', fillStyle: 'solid' }); for (var k in x) b[k] = x[k]; return b; };
    var ink = function (x) { var b = o({ fill: 'currentColor', fillStyle: 'solid' }); for (var k in x) b[k] = x[k]; return b; };
    var hatch = function (x) { var b = o({ fill: 'currentColor', fillStyle: 'hachure', hachureGap: 5, fillWeight: .7, strokeWidth: 1.3 }); for (var k in x) b[k] = x[k]; return b; };
    var spot = function (x) { var b = o({ stroke: 'var(--spot)', fill: 'var(--spot)', fillStyle: 'solid' }); for (var k in x) b[k] = x[k]; return b; };
    function add(n) { K.to.appendChild(n); return n; }
    K = {
      to: to || svg,
      rc: rc, o: o, paper: paper, ink: ink, hatch: hatch, spot: spot, add: add,
      line: function (a, b, c, d, x) { return add(rc.line(a, b, c, d, o(x))); },
      circle: function (x, y, d, opt) { return add(rc.circle(x, y, d, opt || o())); },
      ell: function (x, y, w, h, opt) { return add(rc.ellipse(x, y, w, h, opt || o())); },
      rect: function (x, y, w, h, opt) { return add(rc.rectangle(x, y, w, h, opt || o())); },
      path: function (d, opt) { return add(rc.path(d, opt || o())); },
      poly: function (p, opt) { return add(rc.polygon(p, opt || o())); },
      ground: function () { return add(rc.line(8, 92, 92, 92, o({ strokeWidth: 1 }))); }
    };
    return K;
  }
  // Draw fn() into a new group with a transform.
  function grp(k, tf, fn) {
    var g = document.createElementNS(NS, 'g'), was = k.to;
    if (tf) g.setAttribute('transform', tf);
    k.add(g); k.to = g; fn(); k.to = was;
    return g;
  }
  // Rough.js writes fill="var(--card)" as an attribute, which SVG does not resolve: move it to style.
  function fixFills(svg) {
    Array.prototype.forEach.call(svg.querySelectorAll('[fill^="var("],[stroke^="var("]'), function (e) {
      if (/^var\(/.test(e.getAttribute('fill') || '')) e.style.fill = e.getAttribute('fill');
      if (/^var\(/.test(e.getAttribute('stroke') || '')) e.style.stroke = e.getAttribute('stroke');
    });
  }
  function eyes(k, x1, x2, y, r) { k.circle(x1, y, r || 4, k.ink()); k.circle(x2, y, r || 4, k.ink()); }

  var FOES = {
    dummy: function (k) {
      k.line(50, 30, 50, 92, { strokeWidth: 2.4 });
      k.line(22, 46, 78, 46, { strokeWidth: 2.4 });
      k.ell(50, 60, 30, 34, k.hatch({ hachureAngle: 70 }));
      k.circle(50, 26, 24, k.paper());
      k.line(44, 22, 47, 25); k.line(47, 22, 44, 25); k.line(53, 22, 56, 25); k.line(56, 22, 53, 25);
      k.ground();
    },
    rat: function (k) {
      k.path('M70 70 Q92 72 90 52 Q88 40 80 46');
      k.ell(52, 64, 54, 34, k.hatch({ hachureAngle: 40 }));
      k.circle(28, 50, 30, k.paper());
      k.circle(22, 34, 13); k.circle(37, 33, 12);
      k.circle(22, 49, 4, k.ink()); k.circle(12, 56, 5, k.ink());
      k.line(16, 62, 24, 64); k.line(40, 80, 38, 88); k.line(62, 80, 64, 88);
      k.ground();
    },
    slime: function (k) {
      k.path('M14 90 Q12 50 34 36 Q50 24 66 36 Q88 50 86 90 Z', k.hatch({ hachureAngle: -30, hachureGap: 7 }));
      k.ell(38, 58, 16, 20, k.paper()); k.ell(62, 58, 16, 20, k.paper());
      eyes(k, 39, 63, 60, 6);
      k.path('M40 76 Q50 82 60 76');
      k.ground();
    },
    bat: function (k) {
      k.path('M50 46 Q30 22 8 34 Q18 40 16 50 Q26 44 30 54 Q38 46 50 54', k.hatch({ hachureAngle: 20 }));
      k.path('M50 46 Q70 22 92 34 Q82 40 84 50 Q74 44 70 54 Q62 46 50 54', k.hatch({ hachureAngle: -20 }));
      k.ell(50, 54, 22, 28, k.paper());
      k.line(44, 40, 42, 32); k.line(56, 40, 58, 32);
      eyes(k, 45, 55, 50, 3.5);
      k.line(46, 60, 47, 64); k.line(54, 60, 53, 64);
    },
    goblin: function (k) {
      k.rect(36, 56, 28, 30, k.hatch({ hachureAngle: 60 }));
      k.circle(50, 40, 32, k.paper());
      k.poly([[34, 36], [14, 28], [34, 46]], k.paper()); k.poly([[66, 36], [86, 28], [66, 46]], k.paper());
      eyes(k, 43, 57, 38, 4);
      k.path('M42 48 L46 52 L50 48 L54 52 L58 48');
      k.line(72, 50, 84, 82, { strokeWidth: 2.4 }); k.line(68, 58, 78, 56);
      k.line(40, 86, 38, 92); k.line(60, 86, 62, 92);
      k.ground();
    },
    toad: function (k) {
      k.ell(50, 66, 80, 46, k.hatch({ hachureAngle: 30, hachureGap: 6 }));
      k.circle(32, 40, 22, k.paper()); k.circle(68, 40, 22, k.paper());
      eyes(k, 32, 68, 40, 8);
      k.path('M22 66 Q50 82 78 66');
      k.poly([[34, 22], [38, 12], [44, 20], [50, 10], [56, 20], [62, 12], [66, 22]], k.spot({ strokeWidth: 1.2 }));
      k.ground();
    },
    skeleton: function (k) {
      k.circle(50, 24, 26, k.paper());
      eyes(k, 44, 56, 23, 6);
      k.line(46, 32, 54, 32);
      k.line(50, 37, 50, 70, { strokeWidth: 2.2 });
      [44, 51, 58].forEach(function (y) { k.line(38, y, 62, y); });
      k.line(50, 70, 38, 90); k.line(50, 70, 62, 90);
      k.line(38, 44, 24, 62); k.line(62, 44, 78, 30);
      k.line(78, 30, 84, 10, { strokeWidth: 2.4 });
      k.ground();
    },
    spider: function (k) {
      [[-1, 40], [-1, 50], [-1, 60], [-1, 70], [1, 40], [1, 50], [1, 60], [1, 70]].forEach(function (l, i) {
        var y = l[1], s = l[0];
        k.path('M50 ' + (y - 4) + ' Q' + (50 + s * 26) + ' ' + (y - 22 + i % 4 * 6) + ' ' + (50 + s * 40) + ' ' + (y + 14));
      });
      k.ell(50, 62, 34, 30, k.hatch({ hachureAngle: 45 }));
      k.circle(50, 40, 22, k.paper());
      k.circle(44, 38, 4, k.ink()); k.circle(56, 38, 4, k.ink()); k.circle(47, 32, 3, k.ink()); k.circle(53, 32, 3, k.ink());
      k.line(50, 6, 50, 29, { strokeWidth: 1 });
    },
    ghost: function (k) {
      k.path('M24 86 Q22 22 50 18 Q78 22 76 86 L68 78 L60 88 L50 78 L40 88 L32 78 Z', k.paper());
      k.ell(40, 44, 10, 16, k.ink()); k.ell(60, 44, 10, 16, k.ink());
      k.ell(50, 64, 12, 14);
      k.path('M14 60 Q8 50 14 42', { strokeWidth: 1 }); k.path('M86 60 Q92 50 86 42', { strokeWidth: 1 });
    },
    orc: function (k) {
      k.rect(28, 54, 44, 34, k.hatch({ hachureAngle: 50 }));
      k.circle(50, 36, 38, k.paper());
      k.line(36, 28, 46, 32, { strokeWidth: 2.2 }); k.line(64, 28, 54, 32, { strokeWidth: 2.2 });
      eyes(k, 42, 58, 34, 4);
      k.path('M38 46 Q50 52 62 46');
      k.poly([[40, 46], [42, 38], [45, 47]], k.paper()); k.poly([[60, 46], [58, 38], [55, 47]], k.paper());
      k.line(80, 40, 80, 90, { strokeWidth: 2.4 }); k.rect(72, 30, 16, 14, k.ink());
      k.ground();
    },
    golem: function (k) {
      k.poly([[24, 40], [76, 38], [82, 78], [20, 80]], k.hatch({ hachureAngle: 70, hachureGap: 6 }));
      k.rect(36, 14, 28, 26, k.paper());
      k.rect(41, 22, 7, 5, k.spot()); k.rect(53, 22, 7, 5, k.spot());
      k.rect(8, 44, 14, 30, k.paper()); k.rect(78, 44, 14, 30, k.paper());
      k.line(40, 50, 52, 60); k.line(60, 48, 54, 66);
      k.rect(26, 80, 18, 10, k.paper()); k.rect(56, 80, 18, 10, k.paper());
      k.ground();
    },
    knight: function (k) {
      k.rect(32, 48, 36, 38, k.hatch({ hachureAngle: 35 }));
      k.path('M34 46 L34 22 Q50 8 66 22 L66 46 Z', k.paper());
      k.rect(38, 28, 24, 5, k.ink());
      k.line(50, 34, 50, 44);
      k.path('M58 12 Q70 4 76 16', { strokeWidth: 2 });
      k.path('M14 46 L30 46 L30 70 Q22 80 14 70 Z', k.paper());
      k.line(76, 26, 76, 88, { strokeWidth: 2.4 }); k.line(70, 76, 82, 76);
      k.ground();
    },
    witch: function (k) {
      k.poly([[50, 4], [64, 34], [36, 34]], k.ink());
      k.line(26, 34, 74, 34, { strokeWidth: 2.4 });
      k.circle(50, 44, 22, k.paper());
      k.circle(44, 42, 3.5, k.ink()); k.circle(56, 42, 3.5, k.ink());
      k.path('M50 46 L54 52 L49 52');
      k.path('M36 56 L28 90 L72 90 L64 56 Z', k.hatch({ hachureAngle: -40 }));
      k.line(80, 30, 80, 90, { strokeWidth: 2 });
      k.circle(80, 26, 10, k.spot({ fillStyle: 'hachure', hachureGap: 3 }));
    },
    wolf: function (k) {
      k.ell(56, 60, 56, 30, k.hatch({ hachureAngle: 30 }));
      k.path('M84 56 Q98 44 94 34');
      k.poly([[14, 40], [36, 30], [42, 52], [22, 56]], k.paper());
      k.poly([[28, 32], [32, 18], [38, 32]], k.paper());
      k.circle(30, 40, 4, k.ink()); k.circle(14, 44, 4, k.ink());
      k.path('M16 50 L20 54 L24 50');
      k.line(38, 72, 36, 90); k.line(50, 74, 50, 90); k.line(66, 74, 66, 90); k.line(78, 70, 80, 90);
      k.ground();
    },
    wyrm: function (k) {
      k.path('M20 86 Q10 60 34 54 Q60 48 54 28', k.o({ strokeWidth: 9 }));
      k.path('M20 86 Q10 60 34 54 Q60 48 54 28', k.o({ strokeWidth: 5, stroke: 'var(--card)' }));
      k.poly([[48, 30], [64, 14], [82, 22], [70, 34], [54, 38]], k.paper());
      k.circle(66, 22, 4, k.ink());
      k.poly([[82, 24], [96, 18], [92, 30]], k.spot({ fillStyle: 'hachure', hachureGap: 3 }));
      k.poly([[36, 52], [52, 66], [66, 50], [52, 58]], k.hatch());
      k.ground();
    },
    king: function (k) {
      k.poly([[30, 22], [34, 8], [42, 16], [50, 4], [58, 16], [66, 8], [70, 22]], k.spot({ strokeWidth: 1.2 }));
      k.circle(50, 34, 28, k.paper());
      eyes(k, 43, 57, 33, 6);
      k.path('M42 44 L58 44 M46 44 L46 48 M50 44 L50 48 M54 44 L54 48');
      k.path('M28 52 L18 90 L82 90 L72 52 Z', k.hatch({ hachureAngle: 60 }));
      k.line(84, 20, 84, 90, { strokeWidth: 2.4 }); k.circle(84, 16, 10, k.paper());
      k.line(38, 60, 62, 60); k.line(40, 68, 60, 68);
    },
    // Foe dice: the new foes, elites and bosses (dice.js D.NEW_FOES).
    blob: function (k) {
      k.path('M10 90 Q14 60 30 56 Q36 36 54 40 Q74 34 78 58 Q92 66 90 90 Z', k.hatch({ hachureAngle: 20, hachureGap: 6 }));
      k.ell(40, 62, 14, 16, k.paper()); k.ell(62, 60, 14, 16, k.paper());
      eyes(k, 41, 62, 63, 5);
      k.path('M44 78 Q52 74 60 78');
      k.circle(24, 40, 8, k.paper()); k.circle(80, 44, 6, k.paper());
      k.ground();
    },
    wisp: function (k) {
      k.path('M50 14 Q76 30 70 58 Q66 80 50 90 Q46 76 36 80 Q40 66 30 64 Q24 34 50 14 Z', k.paper());
      k.ell(43, 48, 8, 12, k.ink()); k.ell(58, 48, 8, 12, k.ink());
      k.line(50, 64, 50, 70);
      [[18, 26], [84, 30], [86, 70], [14, 72]].forEach(function (p) { k.line(p[0] - 5, p[1], p[0] + 5, p[1], { strokeWidth: 1 }); k.line(p[0], p[1] - 5, p[0], p[1] + 5, { strokeWidth: 1 }); });
    },
    beetle: function (k) {
      k.ell(50, 62, 60, 46, k.hatch({ hachureAngle: 60, hachureGap: 5 }));
      k.line(50, 40, 50, 84);
      k.ell(50, 34, 30, 18, k.paper());
      eyes(k, 42, 58, 33, 4);
      k.path('M40 26 Q34 14 26 12'); k.path('M60 26 Q66 14 74 12');
      [56, 66, 76].forEach(function (y) { k.line(22, y, 10, y + 6); k.line(78, y, 90, y + 6); });
      k.circle(36, 58, 6, k.spot({ fillStyle: 'hachure', hachureGap: 2 })); k.circle(64, 70, 5, k.spot({ fillStyle: 'hachure', hachureGap: 2 }));
      k.ground();
    },
    weaver: function (k) {
      [[10, 10], [90, 10], [10, 50], [90, 50]].forEach(function (p) { k.line(50, 30, p[0], p[1], { strokeWidth: 1 }); });
      k.path('M28 20 Q50 30 72 20 M20 38 Q50 46 80 38', { strokeWidth: 1 });
      [-1, 1].forEach(function (s) { [0, 1, 2].forEach(function (i) { k.path('M50 ' + (62 + i * 6) + ' Q' + (50 + s * 28) + ' ' + (48 + i * 8) + ' ' + (50 + s * 38) + ' ' + (82 + i * 4)); }); });
      k.ell(50, 70, 30, 26, k.hatch({ hachureAngle: -45 }));
      k.circle(50, 52, 18, k.paper());
      k.circle(45, 50, 3.5, k.ink()); k.circle(55, 50, 3.5, k.ink());
      k.line(50, 30, 50, 43, { strokeWidth: 1 });
    },
    moth: function (k) {
      k.path('M50 40 Q24 10 8 30 Q10 52 46 54', k.hatch({ hachureAngle: 30 }));
      k.path('M50 40 Q76 10 92 30 Q90 52 54 54', k.hatch({ hachureAngle: -30 }));
      k.path('M48 54 Q28 70 24 86 Q42 82 50 60 Q58 82 76 86 Q72 70 52 54', k.paper());
      k.ell(50, 52, 12, 34, k.paper());
      k.circle(46, 38, 3, k.ink()); k.circle(54, 38, 3, k.ink());
      k.path('M46 34 Q40 20 32 16'); k.path('M54 34 Q60 20 68 16');
      [[22, 28], [78, 28], [30, 44], [70, 44]].forEach(function (p) { k.circle(p[0], p[1], 5, k.spot()); });
    },
    picker: function (k) {
      k.ell(48, 58, 40, 30, k.hatch({ hachureAngle: 40 }));
      k.circle(66, 34, 22, k.paper());
      k.poly([[74, 32], [96, 40], [74, 42]], k.paper());
      k.circle(66, 30, 4, k.ink());
      k.path('M30 52 Q10 40 14 64 Q24 60 30 66');
      k.line(42, 72, 38, 90); k.line(56, 72, 60, 90); k.line(34, 90, 44, 90); k.line(56, 90, 66, 90);
      k.line(18, 84, 30, 78, { strokeWidth: 2.2 }); k.circle(16, 85, 5, k.paper()); k.circle(32, 77, 5, k.paper());
      k.ground();
    },
    hag: function (k) {
      k.path('M28 34 Q50 4 72 34', k.hatch({ hachureAngle: 80, hachureGap: 4 }));
      k.circle(50, 42, 24, k.paper());
      k.circle(43, 40, 3.5, k.ink()); k.circle(57, 40, 3.5, k.ink());
      k.path('M50 44 Q58 54 50 56');
      k.path('M34 58 L22 90 L78 90 L66 58 Z', k.hatch({ hachureAngle: 50 }));
      k.path('M78 40 Q86 50 80 60 Q86 72 82 90', { strokeWidth: 2.2 });
      k.ell(20, 72, 14, 8, k.spot()); k.ell(14, 84, 10, 6, k.spot());
    },
    herald: function (k) {
      k.rect(36, 56, 28, 30, k.hatch({ hachureAngle: -60 }));
      k.circle(46, 40, 30, k.paper());
      k.poly([[32, 36], [14, 30], [32, 46]], k.paper());
      eyes(k, 40, 52, 38, 4);
      k.path('M58 46 L68 42 L92 22 L94 40 L70 50 Z', k.paper());
      k.ell(93, 31, 6, 18, k.ink());
      k.path('M82 14 Q88 8 94 12 M84 6 Q92 0 98 6', { strokeWidth: 1 });
      k.line(40, 86, 38, 92); k.line(58, 86, 60, 92);
      k.ground();
    },
    fweaver: function (k) {
      [[6, 8], [94, 8], [6, 46], [94, 46]].forEach(function (p) { k.line(50, 28, p[0], p[1], { strokeWidth: 1 }); });
      k.path('M24 18 Q50 28 76 18 M14 34 Q50 44 86 34', { strokeWidth: 1 });
      [-1, 1].forEach(function (s) { [0, 1, 2, 3].forEach(function (i) { k.path('M50 ' + (58 + i * 5) + ' Q' + (50 + s * 30) + ' ' + (42 + i * 8) + ' ' + (50 + s * 44) + ' ' + (78 + i * 4)); }); });
      k.ell(50, 68, 34, 30, k.paper());
      k.ell(50, 68, 24, 20, k.hatch({ hachureAngle: 90, hachureGap: 5 }));
      k.circle(50, 48, 20, k.paper());
      k.circle(44, 46, 4, k.ink()); k.circle(56, 46, 4, k.ink()); k.circle(50, 40, 3, k.ink());
      [[16, 70], [84, 72]].forEach(function (p) { k.line(p[0] - 5, p[1], p[0] + 5, p[1], { strokeWidth: 1 }); k.line(p[0], p[1] - 5, p[0], p[1] + 5, { strokeWidth: 1 }); });
    },
    warden: function (k) {
      k.rect(28, 46, 44, 40, k.hatch({ hachureAngle: 25, hachureGap: 5 }));
      k.path('M32 46 L32 20 Q50 6 68 20 L68 46 Z', k.paper());
      k.rect(38, 26, 24, 6, k.ink());
      [[36, 56], [62, 70], [44, 78]].forEach(function (p) { k.circle(p[0], p[1], 6, k.spot({ fillStyle: 'hachure', hachureGap: 2 })); });
      k.rect(8, 40, 18, 34, k.paper()); k.line(10, 56, 24, 56);
      k.rect(76, 24, 18, 14, k.ink()); k.line(85, 38, 85, 90, { strokeWidth: 2.6 });
      k.ground();
    },
    matron: function (k) {
      k.poly([[50, 4], [66, 30], [34, 30]], k.hatch({ hachureAngle: 70, hachureGap: 3 }));
      k.line(24, 30, 76, 30, { strokeWidth: 2.4 });
      k.circle(50, 42, 24, k.paper());
      k.circle(43, 40, 3.5, k.ink()); k.circle(57, 40, 3.5, k.ink());
      [[40, 50], [60, 48], [52, 34]].forEach(function (p) { k.circle(p[0], p[1], 3, k.spot()); });
      k.path('M44 52 Q50 56 56 52');
      k.path('M32 56 L20 90 L80 90 L68 56 Z', k.hatch({ hachureAngle: -30 }));
      k.ell(84, 76, 20, 22, k.paper()); k.line(76, 66, 92, 66); k.path('M80 64 Q84 52 90 58', { strokeWidth: 1 });
      k.ell(84, 80, 12, 8, k.spot({ fillStyle: 'hachure', hachureGap: 2 }));
    },
    queen: function (k) {
      k.path('M50 40 Q20 14 10 34 Q20 48 46 48', k.paper()); k.path('M50 40 Q80 14 90 34 Q80 48 54 48', k.paper());
      k.ell(50, 70, 26, 38, k.hatch({ hachureAngle: 90, hachureGap: 5 }));
      [62, 72, 82].forEach(function (y) { k.line(38, y, 62, y, { strokeWidth: 2 }); });
      k.circle(50, 38, 22, k.paper());
      eyes(k, 44, 56, 38, 6);
      k.poly([[38, 26], [40, 14], [46, 22], [50, 10], [54, 22], [60, 14], [62, 26]], k.spot({ strokeWidth: 1.2 }));
      k.poly([[46, 88], [54, 88], [50, 98]], k.ink());
    },
    cairn: function (k) {
      k.ell(50, 80, 70, 22, k.hatch({ hachureAngle: 10, hachureGap: 6 }));
      k.ell(50, 60, 52, 24, k.paper());
      k.ell(50, 42, 36, 20, k.hatch({ hachureAngle: 60, hachureGap: 6 }));
      k.ell(50, 24, 26, 20, k.paper());
      k.rect(42, 20, 6, 5, k.spot()); k.rect(53, 20, 6, 5, k.spot());
      k.ell(14, 82, 14, 10, k.paper()); k.ell(86, 84, 12, 9, k.paper()); k.ell(20, 70, 9, 7, k.paper());
      k.line(44, 30, 56, 30);
      k.ground();
    },
    caller: function (k) {
      k.path('M30 30 Q50 0 70 30 L72 50 L28 50 Z', k.hatch({ hachureAngle: -60, hachureGap: 4 }));
      k.circle(50, 38, 22, k.paper());
      eyes(k, 44, 56, 37, 5);
      k.path('M44 46 L56 46 M47 46 L47 50 M50 46 L50 50 M53 46 L53 50');
      k.path('M30 54 L16 92 L84 92 L70 54 Z', k.hatch({ hachureAngle: 70 }));
      k.line(14, 30, 14, 92, { strokeWidth: 2.4 }); k.circle(14, 24, 12, k.paper()); k.circle(10, 22, 2.5, k.ink()); k.circle(18, 22, 2.5, k.ink());
      k.circle(86, 76, 14, k.paper()); k.circle(82, 74, 2.5, k.ink()); k.circle(90, 74, 2.5, k.ink());
    },
    // Foe dice round 2: the Drain Maw, a big mouth on a stalk, a cup for a tongue (the secret floor 4 boss).
    maw: function (k) {
      k.path('M46 96 Q44 74 50 60 Q56 74 54 96 Z', k.hatch({ hachureAngle: 80, hachureGap: 4 }));
      k.path('M14 40 Q50 4 86 40 Q50 30 14 40 Z', k.hatch({ hachureAngle: -30, hachureGap: 5 }));
      k.path('M14 40 Q50 76 86 40 Q50 52 14 40 Z', k.hatch({ hachureAngle: 30, hachureGap: 5 }));
      k.path('M22 38 L28 44 L34 38 L40 45 L46 38 L52 45 L58 38 L64 45 L70 38 L76 44 L80 39', k.paper());
      k.path('M42 50 Q50 64 58 50 L56 58 Q50 66 44 58 Z', k.spot());
      eyes(k, 36, 64, 24, 4);
      k.ground();
    },
    // v1.93.0 bosses-3: the Bramble Boar (thorns on its back), the Moss Tortoise (a mossy shell), the Kiln Giant (a lit
    // fuse on its head), The Pale Hour (an hourglass in a hood; floor 4).
    boar: function (k) {
      k.ell(52, 62, 70, 40, k.hatch({ hachureAngle: 40, hachureGap: 5 }));
      [[26, 44], [36, 38], [48, 35], [60, 36], [72, 41]].forEach(function (t) { k.poly([[t[0] - 5, t[1] + 4], [t[0], t[1] - 10], [t[0] + 5, t[1] + 4]], k.ink({ strokeWidth: 1 })); });
      k.ell(20, 64, 26, 22, k.paper());
      k.circle(20, 60, 4, k.ink());
      k.ell(9, 70, 9, 7, k.paper()); k.circle(8, 70, 1.5, k.ink());
      k.path('M14 74 Q10 82 16 84', k.spot({ fill: 'none', strokeWidth: 2.2 }));
      k.rect(28, 78, 8, 13, k.paper()); k.rect(66, 78, 8, 13, k.paper());
      k.ground();
    },
    tortoise: function (k) {
      k.path('M18 70 Q22 26 52 26 Q82 26 86 70 Z', k.hatch({ hachureAngle: -40, hachureGap: 5 }));
      k.path('M30 70 L36 46 L52 38 L68 46 L74 70 M36 46 L52 54 L68 46 M52 54 L52 70', k.o({ strokeWidth: 1.4 }));
      [[30, 30], [46, 24], [62, 25], [76, 34]].forEach(function (m) { k.ell(m[0], m[1], 12, 6, k.spot({ fillStyle: 'hachure', hachureGap: 2.5, strokeWidth: 1 })); });
      k.ell(12, 64, 20, 16, k.paper()); k.circle(9, 61, 3.5, k.ink());
      k.line(14, 70, 86, 70, { strokeWidth: 2 });
      k.rect(24, 72, 10, 16, k.paper()); k.rect(70, 72, 10, 16, k.paper());
      k.ground();
    },
    kiln: function (k) {
      k.path('M28 30 L72 30 L80 88 L20 88 Z', k.hatch({ hachureAngle: 80, hachureGap: 6 }));
      k.path('M40 62 Q50 50 60 62 L60 82 L40 82 Z', k.paper());
      k.path('M44 80 Q47 68 50 74 Q53 66 56 80 Z', k.spot());
      k.rect(34, 12, 32, 20, k.paper());
      k.rect(39, 18, 8, 5, k.spot()); k.rect(53, 18, 8, 5, k.spot());
      k.path('M50 12 Q54 6 50 2', k.o({ strokeWidth: 1.6 }));
      k.circle(50, 2, 5, k.spot({ fillStyle: 'hachure', hachureGap: 2 }));
      k.rect(8, 36, 16, 34, k.paper()); k.rect(76, 36, 16, 34, k.paper());
      k.ground();
    },
    doom: function (k) {
      k.path('M50 6 Q22 10 18 50 L12 94 L88 94 L82 50 Q78 10 50 6 Z', k.hatch({ hachureAngle: -70, hachureGap: 5 }));
      k.ell(50, 44, 40, 48, k.paper());
      k.path('M38 24 L62 24 L52 44 L62 64 L38 64 L48 44 Z', k.o({ strokeWidth: 1.6 }));
      k.path('M42 28 L58 28 L50 40 Z', k.ink());
      k.path('M50 50 L57 61 L43 61 Z', k.spot());
      k.line(36, 23, 64, 23, { strokeWidth: 2.4 }); k.line(36, 65, 64, 65, { strokeWidth: 2.4 });
      k.circle(30, 34, 3, k.ink()); k.circle(70, 34, 3, k.ink());
    }
  };

  function foe(svg, id) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!root.rough || !FOES[id]) return;
    FOES[id](kit(svg));
    fixFills(svg);
  }

  // v1.79.0 the cover: one sketch per class + weapon (or beast) in a 300 x 170 box. The door, the ground and a die
  // stay; the right side shows the pick. A d6 for most, the Mage's d4, the Magician's d10s (v1.82.0: drawn as real d10s).
  function sword(k, x, top, w, gw, hilt, flame) {
    k.poly([[x - w, top], [x + w, top], [x + w, 130], [x, 142], [x - w, 130]], k.paper());
    k.line(x, top + 6, x, 128, { strokeWidth: 1 });
    k.rect(x - gw / 2, 128, gw, 9, k.ink());
    k.rect(x - 5, 137, 10, hilt, k.hatch({ hachureGap: 6 }));
    if (flame) [[top + 10, 9], [top + 36, 7], [top + 62, 8], [top + 86, 6]].forEach(function (f, i) {
      var s = i % 2 ? 1 : -1, fx = x + s * (w + 3), fy = f[0];
      k.path('M' + fx + ' ' + (fy + 12) + ' Q' + (fx + s * f[1]) + ' ' + (fy + 4) + ' ' + (fx + s * 2) + ' ' + (fy - f[1]) + ' Q' + (fx - s * 3) + ' ' + (fy + 4) + ' ' + fx + ' ' + (fy + 12) + ' Z', k.spot({ strokeWidth: 1.2, fillStyle: 'hachure', hachureGap: 2.5 }));
    });
  }
  function bow(k, x, top, bot, deep, arrow, acid) {
    var mid = (top + bot) / 2;
    k.path('M' + x + ' ' + top + ' Q' + (x - deep) + ' ' + mid + ' ' + x + ' ' + bot, { stroke: 'currentColor', strokeWidth: 3.4, roughness: 1, seed: 7 });
    k.path('M' + (x + 1) + ' ' + top + ' Q' + (x - deep + 5) + ' ' + mid + ' ' + (x + 1) + ' ' + bot, k.o({ strokeWidth: 1 }));
    k.rect(x - deep / 2 - 5, mid - 9, 8, 18, k.hatch({ hachureGap: 3 }));
    k.line(x, top, x, bot, { strokeWidth: 1 });
    if (!arrow) return;
    var a = x - deep - 14;
    k.line(a, mid, x + 18, mid, { strokeWidth: 1.6 });
    k.poly([[a - 12, mid], [a, mid - 6], [a, mid + 6]], acid ? k.hatch({ hachureGap: 2.5 }) : k.ink());
    k.path('M' + (x + 8) + ' ' + mid + ' l8 -8 M' + (x + 14) + ' ' + mid + ' l8 -8 M' + (x + 8) + ' ' + mid + ' l8 8 M' + (x + 14) + ' ' + mid + ' l8 8', k.o({ strokeWidth: 1.2 }));
    if (acid) [[a - 4, mid + 14, 5], [a - 8, mid + 30, 4], [a - 2, mid + 44, 3]].forEach(function (d) {
      k.path('M' + d[0] + ' ' + (d[1] - d[2] * 2) + ' Q' + (d[0] + d[2]) + ' ' + d[1] + ' ' + d[0] + ' ' + (d[1] + d[2]) + ' Q' + (d[0] - d[2]) + ' ' + d[1] + ' ' + d[0] + ' ' + (d[1] - d[2] * 2) + ' Z', k.ink());
    });
  }
  function staff(k, top) {
    k.path('M214 164 Q222 110 236 ' + top, { stroke: 'currentColor', strokeWidth: 3.4, roughness: 1.1, seed: 11 });
    k.path('M219 150 l10 3 M221 140 l10 3', k.o({ strokeWidth: 1.2 }));
  }
  function leaf(k, x, y, a, hatch) {
    return grp(k, 'rotate(' + a + ' ' + x + ' ' + y + ')', function () {
      k.path('M' + x + ' ' + y + ' q9 -9 18 0 q-9 9 -18 0 Z', hatch ? k.hatch({ hachureGap: 2.5, strokeWidth: 1.1 }) : k.paper({ strokeWidth: 1.2 }));
    });
  }
  function roundShield(k, cx, cy, d) {
    k.circle(cx, cy, d, k.paper({ strokeWidth: 2.2 }));
    k.circle(cx, cy, d - 18, k.o({ strokeWidth: 1 }));
    k.circle(cx, cy, 22, k.hatch({ hachureGap: 3.5 }));
  }
  function spikes(k, cx, cy, r, n, len) {
    for (var i = 0; i < n; i++) {
      var a = i * Math.PI * 2 / n, b = .22, p = function (rr, aa) { return [cx + rr * Math.cos(aa), cy + rr * Math.sin(aa)]; };
      k.poly([p(r - 2, a - b), p(r + len, a), p(r - 2, a + b)], k.ink({ strokeWidth: 1.1 }));
    }
  }
  function d10(k, x, y, a, num) {
    grp(k, 'rotate(' + a + ' ' + x + ' ' + y + ')', function () {
      // v1.82.0 a real d10 shape (a pentagonal trapezohedron face-on): the outline with its side facets, the kite face, the number in the kite.
      k.poly([[x, y - 21], [x + 18.4, y - 2.6], [x + 16.8, y + 7], [x, y + 20.7], [x - 16.8, y + 7], [x - 18.4, y - 2.6]], k.paper({ strokeWidth: 1.8 }));
      k.poly([[x, y - 21], [x + 12.8, y + 2.6], [x, y + 10.6], [x - 12.8, y + 2.6]], k.o({ strokeWidth: 1.2 }));
      k.path('M' + (x + 12.8) + ' ' + (y + 2.6) + ' L' + (x + 16.8) + ' ' + (y + 7) + ' M' + x + ' ' + (y + 10.6) + ' L' + x + ' ' + (y + 20.7) + ' M' + (x - 12.8) + ' ' + (y + 2.6) + ' L' + (x - 16.8) + ' ' + (y + 7), k.o({ strokeWidth: 1 }));
      if (num == null) { k.circle(x, y - 4, 4.5, k.ink()); return; }
      var t = document.createElementNS(NS, 'text');
      t.setAttribute('x', x); t.setAttribute('y', y + 0.5); t.setAttribute('text-anchor', 'middle');
      t.setAttribute('font-size', num > 9 ? 11 : 13); t.setAttribute('font-weight', '700'); t.setAttribute('fill', 'currentColor');
      t.textContent = num;
      k.add(t).parentNode.setAttribute('data-face', num);
    });
  }
  // The pick on the right of each sketch. sword is the first cover (v1.0), drawn as it always was.
  var PICK = {
    sword: function (k) { grp(k, 'rotate(28 220 100)', function () { sword(k, 220, 56, 6, 40, 24); }); },   // v1.81.0: a short blade (60% of the Long Sword)
    dual: function (k) {
      grp(k, 'rotate(24 205 100)', function () { sword(k, 205, 38, 5, 36, 22); });
      grp(k, 'rotate(-22 245 100)', function () { sword(k, 245, 38, 5, 36, 22); });
    },
    long: function (k) { grp(k, 'rotate(18 228 98) translate(0 2)', function () { sword(k, 228, 6, 8, 58, 34); }); },
    fire: function (k) { grp(k, 'rotate(28 220 100)', function () { sword(k, 220, 22, 6, 44, 26, true); }); },
    short: function (k) { grp(k, 'translate(456 0) scale(-1 1) rotate(-10 228 110)', function () { bow(k, 238, 64, 156, 40, true); }); },   // v1.81.0: points right, unlike the Long Bow
    longbow: function (k) { grp(k, 'rotate(8 228 92)', function () { bow(k, 246, 10, 164, 52, true); }); },
    cross: function (k) {
      grp(k, 'rotate(-8 225 115)', function () {
        k.rect(186, 110, 88, 11, k.hatch({ hachureGap: 4 }));
        k.path('M200 72 Q222 115 200 158', { stroke: 'currentColor', strokeWidth: 3.6, roughness: 1, seed: 9 });
        k.path('M200 72 L246 115 L200 158', k.o({ strokeWidth: 1 }));
        k.line(176, 104, 246, 104, { strokeWidth: 1.6 });
        k.poly([[166, 104], [177, 99], [177, 109]], k.ink());
        k.path('M246 121 Q252 136 244 142', k.o({ strokeWidth: 1.6 }));
      });
    },
    acid: function (k) {
      grp(k, 'rotate(-10 228 110)', function () { bow(k, 238, 64, 156, 40, true, true); });
      k.ell(188, 163, 34, 7, k.hatch({ hachureGap: 2.5, strokeWidth: 1 }));
    },
    oak: function (k) {
      staff(k, 72); grp(k, 'translate(0 26)', function () {
        k.path('M236 46 Q226 30 238 22 Q252 18 250 34 Q248 44 240 40', k.o({ strokeWidth: 2.4 }));
        leaf(k, 246, 46, -20); leaf(k, 222, 36, 200, true); leaf(k, 250, 26, -60);
      });
    },
    firestaff: function (k) {
      staff(k, 78); grp(k, 'translate(0 26)', function () {
        k.circle(237, 44, 20, k.paper({ strokeWidth: 2 }));
        k.path('M237 34 Q228 20 236 4 Q240 16 248 12 Q250 26 237 34 Z', k.spot({ fillStyle: 'hachure', hachureGap: 2.5, strokeWidth: 1.3 }));
        k.path('M228 54 Q222 46 226 38 M246 54 Q252 46 248 38', k.spot({ fill: 'none', strokeWidth: 1.2 }));
      });
    },
    rune: function (k) {
      staff(k, 84); grp(k, 'translate(0 26)', function () {
        k.poly([[237, 14], [252, 36], [237, 58], [222, 36]], k.paper({ strokeWidth: 2 }));
        k.path('M237 24 V48 M230 30 L244 42 M244 30 L230 42', k.o({ strokeWidth: 1.4 }));
        [[212, 22], [262, 30], [258, 58]].forEach(function (p) { k.line(p[0] - 4, p[1], p[0] + 4, p[1], { strokeWidth: 1 }); k.line(p[0], p[1] - 4, p[0], p[1] + 4, { strokeWidth: 1 }); });
      });
    },
    storm: function (k) {
      staff(k, 80); grp(k, 'translate(0 26)', function () {
        k.circle(237, 46, 18, k.paper({ strokeWidth: 2 }));
        k.path('M222 24 Q214 12 228 10 Q232 0 246 6 Q260 4 258 16 Q266 24 252 26 Z', k.hatch({ hachureGap: 3.5 }));
        k.poly([[246, 28], [236, 44], [244, 44], [234, 62], [254, 38], [246, 38], [252, 28]], k.ink({ strokeWidth: 1 }));
      });
    },
    tower: function (k) {
      grp(k, 'rotate(7 222 108)', function () {
        k.path('M186 58 Q222 40 258 58 V146 Q222 168 186 146 Z', k.paper({ strokeWidth: 2.4 }));
        k.path('M196 64 Q222 52 248 64 V140 Q222 156 196 140 Z', k.o({ strokeWidth: 1 }));
        k.rect(216, 58, 12, 94, k.hatch({ hachureGap: 3.5 }));
        k.rect(192, 96, 60, 12, k.hatch({ hachureGap: 3.5, hachureAngle: 30 }));
      });
    },
    spiked: function (k) { spikes(k, 226, 112, 44, 10, 12); roundShield(k, 226, 112, 90); spikes(k, 226, 112, 6, 1, 16); },
    mace: function (k) {
      k.path('M204 164 L240 70', { stroke: 'currentColor', strokeWidth: 4, roughness: 1, seed: 13 });
      k.path('M205 150 l9 4 M209 140 l9 4 M213 130 l9 4', k.o({ strokeWidth: 1.2 }));
      spikes(k, 244, 56, 18, 8, 11);
      k.circle(244, 56, 40, k.hatch({ hachureGap: 3.5, strokeWidth: 2 }));
    },
    bash: function (k) {
      roundShield(k, 222, 112, 88);
      [[256, 82, 278], [264, 104, 290], [264, 124, 290], [256, 144, 278]].forEach(function (l) { k.line(l[0] + 6, l[1], l[2], l[1], { strokeWidth: 1.2 }); });
    },
    bear: function (k) {
      k.path('M180 165 Q182 110 225 104 Q268 110 270 165', k.hatch({ hachureAngle: 60, hachureGap: 5 }));
      k.circle(197, 76, 24, k.paper()); k.circle(253, 76, 24, k.paper());
      k.circle(197, 76, 10, k.hatch({ hachureGap: 2.5, strokeWidth: 1 })); k.circle(253, 76, 10, k.hatch({ hachureGap: 2.5, strokeWidth: 1 }));
      k.ell(225, 104, 76, 70, k.paper({ strokeWidth: 2 }));
      k.ell(225, 120, 36, 26, k.paper());
      k.ell(225, 112, 13, 9, k.ink());
      k.path('M225 117 V124 M218 128 Q225 133 232 128', k.o({ strokeWidth: 1.3 }));
      eyes(k, 210, 240, 96, 6);
    },
    wolf: function (k) {
      k.path('M186 165 Q190 128 225 122 Q260 128 264 165', k.hatch({ hachureAngle: -60, hachureGap: 5 }));
      k.poly([[194, 76], [198, 38], [218, 70]], k.hatch({ hachureGap: 3 })); k.poly([[256, 76], [252, 38], [232, 70]], k.hatch({ hachureGap: 3 }));
      k.poly([[190, 78], [225, 64], [260, 78], [262, 104], [236, 146], [214, 146], [188, 104]], k.paper({ strokeWidth: 2 }));
      k.path('M212 116 L225 124 L238 116 M225 124 V138', k.o({ strokeWidth: 1.2 }));
      k.poly([[218, 136], [232, 136], [225, 146]], k.ink());
      k.path('M203 94 L216 98 M247 94 L234 98', k.o({ strokeWidth: 2.4 }));
      k.path('M190 104 l-8 6 M190 112 l-6 8 M260 104 l8 6 M260 112 l6 8', k.o({ strokeWidth: 1.2 }));
    },
    wyvern: function (k) {
      k.path('M226 108 L262 30 L284 70 L270 70 L280 98 L262 94 L266 124 Z', k.hatch({ hachureGap: 4.5, hachureAngle: 70 }));
      k.path('M226 108 L270 70 M226 108 L262 94', k.o({ strokeWidth: 1.1 }));
      k.path('M190 165 Q186 120 214 90 L224 98 Q204 124 210 165 Z', k.paper({ strokeWidth: 2 }));
      k.poly([[206, 82], [222, 62], [254, 66], [258, 76], [232, 82], [222, 100]], k.paper({ strokeWidth: 2 }));
      k.path('M220 64 L212 42 L226 60 M232 64 L232 44 L240 62', k.o({ strokeWidth: 1.6 }));
      k.path('M234 79 L252 75', k.o({ strokeWidth: 1.1 }));
      k.circle(230, 70, 5, k.ink());
      k.path('M196 120 l10 2 M194 134 l10 2 M194 148 l10 2', k.o({ strokeWidth: 1 }));
    },
    owl: function (k) {
      k.line(178, 158, 276, 152, { strokeWidth: 3 });
      leaf(k, 258, 152, 20, true);
      k.poly([[200, 66], [196, 44], [214, 60]], k.hatch({ hachureGap: 3 })); k.poly([[250, 66], [254, 44], [236, 60]], k.hatch({ hachureGap: 3 }));
      k.ell(225, 108, 70, 96, k.paper({ strokeWidth: 2 }));
      k.ell(225, 126, 40, 52, k.hatch({ hachureGap: 4, hachureAngle: 70, strokeWidth: 1 }));
      k.circle(211, 88, 26, k.paper()); k.circle(239, 88, 26, k.paper());
      k.circle(211, 88, 10, k.ink()); k.circle(239, 88, 10, k.ink());
      k.poly([[220, 98], [230, 98], [225, 110]], k.ink());
      k.path('M214 156 l-4 6 M218 156 V163 M232 156 V163 M236 156 l4 6', k.o({ strokeWidth: 1.4 }));
    },
    // v1.94.0 the Armsmaster: a sword crossed over a bow.
    arms: function (k) {
      grp(k, 'rotate(8 236 92)', function () { bow(k, 252, 20, 160, 44, true); });
      grp(k, 'rotate(-24 222 100)', function () { sword(k, 222, 30, 6, 44, 26); });
    },
    hands: function (k) {
      grp(k, 'rotate(14 236 112)', function () {
        k.rect(208, 74, 56, 78, k.paper({ strokeWidth: 2 }));
        k.poly([[236, 98], [248, 114], [236, 130], [224, 114]], k.spot({ fillStyle: 'hachure', hachureGap: 2.5, strokeWidth: 1.4 }));
        k.path('M214 92 L218 80 L222 92 M215.5 88 H220.5 M250 136 L254 148 L258 136 M251.5 140 H256.5', k.o({ strokeWidth: 1.2 }));
      });
    }
  };
  var SAYS = { sword: 'a sword', dual: 'two swords', long: 'a long sword', fire: 'a fire sword', short: 'a short bow', longbow: 'a long bow',
    cross: 'a crossbow', acid: 'an acid bow', oak: 'an oak staff', firestaff: 'a fire staff', rune: 'a rune staff', storm: 'a storm staff',
    tower: 'a tower shield', spiked: 'a spiked shield', mace: 'a mace', bash: 'a round shield', bear: 'a bear', wolf: 'a wolf',
    wyvern: 'a wyvern', owl: 'an owl', hands: 'a playing card', arms: 'a sword and a bow' };
  var D4 = { oak: 1, firestaff: 1, rune: 1, storm: 1, arms: 1 };
  // v1.82.0 the door frame (the band between the outer and the inner arch) takes the class colour, with a darker
  // shade on its lower right, as if light falls from the top left. Plain svg under the pencil lines; light mode only.
  var CLS = { sword: 'warrior', dual: 'warrior', long: 'warrior', fire: 'warrior', short: 'archer', longbow: 'archer', cross: 'archer', acid: 'archer',
    oak: 'mage', firestaff: 'mage', rune: 'mage', storm: 'mage', tower: 'guardian', spiked: 'guardian', mace: 'guardian', bash: 'guardian',
    bear: 'druid', wolf: 'druid', wyvern: 'druid', owl: 'druid', hands: 'magician', arms: 'magician' };
  var FRAME = { warrior: ['#f2b9b1', '#b24a3e'], archer: ['#c3e3b6', '#4f8a43'], guardian: ['#e4e7eb', '#7d848d'], mage: ['#cde7f6', '#3f7fb5'],
    druid: ['#dcc3a4', '#7a5131'], magician: [['#f5b4b4', '#f7d3a4', '#f3eaa6', '#bfe4b5', '#b5d8f1', '#d4c1ee'], '#4b4360'] };
  var gid = 0;
  function frame(k, cls) {
    var c = FRAME[cls] || FRAME.warrior, n = 'artf' + (++gid), defs = document.createElementNS(NS, 'defs');
    var grad = function (id, x2, y2, stops) {
      var g = document.createElementNS(NS, 'linearGradient');
      g.setAttribute('id', id); g.setAttribute('x1', 0); g.setAttribute('y1', 0); g.setAttribute('x2', x2); g.setAttribute('y2', y2);
      stops.forEach(function (st) {
        var e = document.createElementNS(NS, 'stop');
        e.setAttribute('offset', st[0]); e.setAttribute('stop-color', st[1]); e.setAttribute('stop-opacity', st[2]);
        g.appendChild(e);
      });
      defs.appendChild(g);
    };
    var base = typeof c[0] === 'string' ? c[0] : 'url(#' + n + 'r)';
    if (base !== c[0]) grad(n + 'r', 1, 0, c[0].map(function (h, i, a) { return [i / (a.length - 1), h, 1]; }));
    grad(n + 's', 1, 1, [[0, c[1], 0], [.45, c[1], 0], [1, c[1], cls === 'magician' ? .3 : .6]]);
    k.add(defs);
    var band = 'M95 165 V70 Q150 10 205 70 V165 Z M110 165 V78 Q150 32 190 78 V165 Z';
    [base, 'url(#' + n + 's)'].forEach(function (f, i) {
      var e = document.createElementNS(NS, 'path');
      e.setAttribute('d', band); e.setAttribute('fill', f); e.setAttribute('fill-rule', 'evenodd'); e.setAttribute('stroke', 'none');
      e.setAttribute('class', i ? 'art-shade' : 'art-frame');
      k.add(e);
    });
  }
  function scene(k, id) {
    frame(k, CLS[id]);
    k.path('M95 165 V70 Q150 10 205 70 V165');
    k.path('M110 165 V78 Q150 32 190 78 V165', k.hatch({ hachureAngle: 60, hachureGap: 6, fillWeight: .8, strokeWidth: 1.2 }));
    k.line(20, 165, 280, 165);
    PICK[id](k);
  }
  // v1.81.0 the die shows the picked level: Zen and L0 the top face (6, the Mage's 4, the Magician's 10), L1-L3 that
  // number (v1.89.0: levels 0-3; a number past the die's top would show two dice). faces(id, level) -> one number per die.
  function faces(id, lv) {
    var top = id === 'hands' ? 10 : D4[id] ? 4 : 6, n = +lv || 0;
    if (!n || n >= 6) return [top];
    return n > top ? [top, n - top] : [n];
  }
  var PIP6 = { 1: [[79, 121]], 2: [[58, 100], [100, 142]], 3: [[58, 100], [79, 121], [100, 142]], 4: [[58, 100], [100, 100], [58, 142], [100, 142]],
    5: [[58, 100], [100, 100], [79, 121], [58, 142], [100, 142]], 6: [[58, 100], [100, 100], [58, 121], [100, 121], [58, 142], [100, 142]] };
  var PIP4 = { 1: [[79, 134]], 2: [[79, 110], [79, 146]], 3: [[79, 112], [64, 142], [94, 142]], 4: [[79, 106], [58, 148], [100, 148], [79, 132]] };
  // Each die is a g.art-d (data-face) with its pips in g.art-pips, one child per pip (the tests count them).
  function pips(k, list, d) { grp(k, '', function () { list.forEach(function (p) { k.circle(p[0], p[1], d, k.ink()); }); }).setAttribute('class', 'art-pips'); }
  function die(k, id, f) {
    var box = grp(k, '', function () {
      if (id === 'hands') {
        d10(k, 44, 143, -8, f[0]); d10(k, 82, 145, 6); d10(k, 120, 142, -4); d10(k, 63, 106, 10); d10(k, 101, 104, -12);
      } else if (D4[id]) f.forEach(function (n, i) {
        var tf = f.length > 1 ? (i ? 'translate(108 165) rotate(10) scale(.62) translate(-79 -162)' : 'translate(48 165) rotate(-10) scale(.62) translate(-79 -162)') : 'rotate(-12 80 120)';
        grp(k, tf, function () {
          k.poly([[34, 160], [124, 160], [79, 82]], k.paper({ strokeWidth: f.length > 1 ? 3 : 2.2 }));
          pips(k, PIP4[n], n === 4 ? 10 : 11);
        }).setAttribute('data-face', n);
      });
      else grp(k, 'rotate(-12 80 120)', function () {
        k.rect(40, 82, 78, 78, k.paper({ strokeWidth: 2.2 }));
        pips(k, PIP6[f[0]], 12);
      }).setAttribute('data-face', f[0]);
    });
    box.setAttribute('class', 'art-die');
    Array.prototype.forEach.call(box.childNodes, function (g) { if (g.hasAttribute('data-face')) g.classList.add('art-d'); });
    return box;
  }
  // cover(svg, weapon id, fade, level): draws the pick's sketch once (data-art). A new pick fades in over the old one (200 ms)
  // unless fade is off or the phone asks for less motion; the old layer goes when the fade ends. v1.81.0: the die
  // (g.art-die, its own seeds so the pick looks the same) shows the level (data-face) and tumbles (250 ms) when it changes.
  function cover(svg, id, fade, lv) {
    if (!root.rough) return;
    if (!PICK[id]) id = 'sword';
    var f = faces(id, lv), fk = f.join('+'), still = !fade || (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (svg.getAttribute('data-art') === id && svg.getAttribute('data-face') === fk) return;
    var tumble = function (box) {
      if (still) return;
      box.classList.add('tumble');
      setTimeout(function () { box.classList.remove('tumble'); }, 260);
    };
    svg.setAttribute('data-face', fk);
    var top = svg.querySelector(':scope > g.art-l:last-of-type');
    if (svg.getAttribute('data-art') === id && top) {
      var was = top.querySelector('.art-die');
      if (was) top.removeChild(was);
      var nb = die(kit(svg, top), id, f);
      fixFills(nb);
      tumble(nb);
      return;
    }
    var old = Array.prototype.slice.call(svg.childNodes), g = document.createElementNS(NS, 'g');
    g.setAttribute('class', 'art-l');
    svg.appendChild(g);
    scene(kit(svg, g), id);
    var box = die(kit(svg, g), id, f);
    fixFills(g);
    svg.setAttribute('data-art', id);
    svg.setAttribute('data-frame', CLS[id]);
    svg.setAttribute('aria-label', 'A die and ' + SAYS[id] + ' in front of a dungeon door');
    var drop = function () { old.forEach(function (n) { if (n.parentNode === svg) svg.removeChild(n); }); };
    if (still || !old.length) { drop(); if (old.length) tumble(box); return; }
    tumble(box);
    g.style.opacity = '0';
    g.getBoundingClientRect();
    g.style.opacity = '1';
    old.forEach(function (n) { if (n.style) n.style.opacity = '0'; });
    setTimeout(drop, 220);
  }

  root.DiceArt = { foe: foe, cover: cover, ids: Object.keys(FOES), covers: Object.keys(PICK), faces: faces, frames: FRAME, classOf: CLS };
})(window);
