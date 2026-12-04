// Dice Dungeon pencil sketches with Rough.js (js/vendor/rough.min.js): the cover and one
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
