// Pip Climb pencil sketches with Rough.js (js/vendor/rough.min.js): the cover and one
// drawing per foe in a 100 x 100 box. Fixed seeds, so a foe looks the same every time.
// Ink is currentColor; paper fills use var(--card), so light and dark both work.
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';

  function kit(svg) {
    var rc = root.rough.svg(svg), seed = 1;
    var o = function (x) {
      var b = { stroke: 'currentColor', strokeWidth: 1.6, roughness: 1.3, bowing: 1, seed: seed++ };
      for (var k in x) b[k] = x[k];
      return b;
    };
    var paper = function (x) { var b = o({ fill: 'var(--card)', fillStyle: 'solid' }); for (var k in x) b[k] = x[k]; return b; };
    var ink = function (x) { var b = o({ fill: 'currentColor', fillStyle: 'solid' }); for (var k in x) b[k] = x[k]; return b; };
    var hatch = function (x) { var b = o({ fill: 'currentColor', fillStyle: 'hachure', hachureGap: 5, fillWeight: .7, strokeWidth: 1.3 }); for (var k in x) b[k] = x[k]; return b; };
    var spot = function (x) { var b = o({ stroke: 'var(--spot)', fill: 'var(--spot)', fillStyle: 'solid' }); for (var k in x) b[k] = x[k]; return b; };
    function add(n) { svg.appendChild(n); return n; }
    return {
      rc: rc, o: o, paper: paper, ink: ink, hatch: hatch, spot: spot, add: add,
      line: function (a, b, c, d, x) { return add(rc.line(a, b, c, d, o(x))); },
      circle: function (x, y, d, opt) { return add(rc.circle(x, y, d, opt || o())); },
      ell: function (x, y, w, h, opt) { return add(rc.ellipse(x, y, w, h, opt || o())); },
      rect: function (x, y, w, h, opt) { return add(rc.rectangle(x, y, w, h, opt || o())); },
      path: function (d, opt) { return add(rc.path(d, opt || o())); },
      poly: function (p, opt) { return add(rc.polygon(p, opt || o())); },
      ground: function () { return add(rc.line(8, 92, 92, 92, o({ strokeWidth: 1 }))); }
    };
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
    }
  };

  function foe(svg, id) {
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    if (!root.rough || !FOES[id]) return;
    FOES[id](kit(svg));
    fixFills(svg);
  }

  function cover(svg) {
    if (!root.rough || svg.childNodes.length) return;
    var k = kit(svg), o = k.o;
    k.path('M95 165 V70 Q150 10 205 70 V165');
    k.path('M110 165 V78 Q150 32 190 78 V165', k.hatch({ hachureAngle: 60, hachureGap: 6, fillWeight: .8, strokeWidth: 1.2 }));
    k.line(20, 165, 280, 165);
    var g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', 'rotate(-12 80 120)');
    g.appendChild(k.rc.rectangle(40, 82, 78, 78, k.paper({ strokeWidth: 2.2 })));
    [[58, 100], [79, 121], [100, 142]].forEach(function (p) { g.appendChild(k.rc.circle(p[0], p[1], 12, k.ink())); });
    svg.appendChild(g);
    var s = document.createElementNS(NS, 'g');
    s.setAttribute('transform', 'rotate(28 220 100)');
    s.appendChild(k.rc.polygon([[214, 20], [226, 20], [226, 130], [220, 142], [214, 130]], k.paper()));
    s.appendChild(k.rc.line(220, 26, 220, 128, o({ strokeWidth: 1 })));
    s.appendChild(k.rc.rectangle(198, 128, 44, 9, k.ink()));
    s.appendChild(k.rc.rectangle(215, 137, 10, 26, k.hatch({ hachureGap: 6 })));
    svg.appendChild(s);
    fixFills(svg);
  }

  root.DiceArt = { foe: foe, cover: cover, ids: Object.keys(FOES) };
})(window);
