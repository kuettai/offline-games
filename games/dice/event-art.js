// Pip Climb ? event pictures (v1.171.0, design offline-apps-design/pip-event-art): one pencil sketch per event
// (D.EVENTS) and the dark stair, on a wash of the floor's colours (the stage hues of fight-bg.js: grass, desert,
// volcano, gold cave). Rough.js like art.js, fixed seeds, so a picture looks the same every time. Box 300 x 110.
// One small idle part per picture (.ev-sway / .ev-bob / .ev-glow in dice.css); reduced motion: still.
// Light mode only, no outside requests. UI only: it reads the event id and the floor, never game state.
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg', W = 300, H = 110, G = 98;   // G: the ground line
  function stage(f) { var S = root.PCBack && root.PCBack.ST; return (S && (S[f] || S[1])) || { sky: '#cfe2bd', far: '#86b46d', gnd: '#86b46d', ink: '#3d6e35' }; }
  var BLUE = '#6f9ad8', POOL = '#cfe0ec', COIN = '#d9b44a';

  function kit(svg) {
    var rc = root.rough.svg(svg), seed = 11, K;
    var o = function (x) {
      var b = { stroke: 'currentColor', strokeWidth: 1.5, roughness: 1.2, bowing: 1, seed: seed++ };
      for (var k in x) b[k] = x[k];
      return b;
    };
    var paper = function (x) { return o(Object.assign({ fill: 'var(--card)', fillStyle: 'solid' }, x)); };
    var ink = function (x) { return o(Object.assign({ fill: 'currentColor', fillStyle: 'solid' }, x)); };
    var hatch = function (c, x) { return o(Object.assign({ fill: c || 'currentColor', fillStyle: 'hachure', hachureGap: 4.5, fillWeight: .7, strokeWidth: 1.2 }, x)); };
    var tint = function (c, x) { return o(Object.assign({ fill: c, fillStyle: 'solid' }, x)); };
    K = {
      to: svg, o: o, paper: paper, ink: ink, hatch: hatch, tint: tint,
      add: function (n) { K.to.appendChild(n); return n; },
      line: function (a, b, c, d, x) { return K.add(rc.line(a, b, c, d, o(x))); },
      circle: function (x, y, d, opt) { return K.add(rc.circle(x, y, d, opt || o())); },
      ell: function (x, y, w, h, opt) { return K.add(rc.ellipse(x, y, w, h, opt || o())); },
      rect: function (x, y, w, h, opt) { return K.add(rc.rectangle(x, y, w, h, opt || o())); },
      path: function (d, opt) { return K.add(rc.path(d, opt || o())); },
      poly: function (p, opt) { return K.add(rc.polygon(p, opt || o())); },
      ground: function (a, b) { return K.add(rc.line(a == null ? 6 : a, G, b == null ? W - 6 : b, G, o({ strokeWidth: 1 }))); },
      // fn() drawn into a group with a class (the idle part) and a turn point.
      grp: function (cls, origin, fn) {
        var g = document.createElementNS(NS, 'g'), was = K.to;
        g.setAttribute('class', cls); if (origin) g.style.transformOrigin = origin;
        K.add(g); K.to = g; fn(); K.to = was;
        return g;
      }
    };
    return K;
  }
  function eyes(k, x1, x2, y, r) { k.circle(x1, y, r, k.ink()); k.circle(x2, y, r, k.ink()); }
  function skel(k, x, s) {   // a sitting skeleton facing the drum (s: 1 faces right, -1 left)
    k.circle(x, 44, 22, k.paper()); eyes(k, x - 4 + s * 2, x + 4 + s * 2, 43, 3.6); k.line(x - 3 + s * 2, 50, x + 4 + s * 2, 50, { strokeWidth: 1 });
    k.line(x, 54, x, 78, { strokeWidth: 2 });
    [60, 66, 72].forEach(function (y) { k.line(x - 8, y, x + 8, y, { strokeWidth: 1.1 }); });
    k.line(x, 78, x + s * 16, 80); k.line(x + s * 16, 80, x + s * 16, G);
    k.line(x, 60, x + s * 22, 66);
  }
  function die(k, x, y, n) {
    k.rect(x, y, 12, 12, k.paper({ strokeWidth: 1.2 }));
    var P = { 1: [[6, 6]], 3: [[3, 3], [6, 6], [9, 9]], 5: [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]], 6: [[3, 3], [9, 3], [3, 6], [9, 6], [3, 9], [9, 9]] }[n];
    P.forEach(function (p) { k.circle(x + p[0], y + p[1], 2.2, k.ink({ strokeWidth: .6, roughness: .4 })); });
  }

  var SCENES = {
    bones: function (k) {
      k.ground();
      skel(k, 92, 1); skel(k, 208, -1);
      k.rect(126, 70, 48, 28, k.hatch());
      k.ell(150, 70, 50, 12, k.paper());
      k.grp('ev-bob', null, function () { die(k, 136, 52, 6); die(k, 153, 55, 3); });
    },
    shrine: function (k, st) {
      k.ground();
      k.rect(120, 84, 60, 14, k.paper());
      k.rect(130, 52, 40, 32, k.paper());
      k.rect(143, 62, 14, 22, k.ink());
      k.poly([[118, 54], [150, 28], [182, 54]], k.hatch(st.ink, { hachureAngle: 50 }));
      k.path('M120 84 q8 -8 16 0', k.hatch(st.ink)); k.path('M162 84 q10 -9 18 0', k.hatch(st.ink));
      k.path('M136 92 Q150 104 164 92 Z', k.paper());
      [[60, 1], [236, -1]].forEach(function (t) { k.path('M' + t[0] + ' ' + G + ' q' + t[1] * 4 + ' -14 0 -26 M' + (t[0] + 8) + ' ' + G + ' q' + t[1] * -3 + ' -10 2 -18', k.o({ strokeWidth: 1.1 })); });
      k.grp('ev-glow', null, function () { k.path('M150 74 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z', k.tint(COIN, { strokeWidth: .8 })); });
    },
    goblin: function (k) {
      k.ground();
      k.path('M0 14 Q80 6 160 12 T300 8', k.o({ strokeWidth: 3.2 }));
      k.path('M70 10 l-6 -8 M240 10 l8 -8', k.o({ strokeWidth: 1.4 }));
      k.grp('ev-sway', '170px 12px', function () {
        k.line(170, 12, 170, 30, { strokeWidth: 1.4 });
        k.circle(170, 52, 26, k.paper());
        k.poly([[158, 46], [144, 38], [158, 54]], k.paper()); k.poly([[182, 46], [196, 38], [182, 54]], k.paper());
        eyes(k, 165, 175, 50, 4); k.path('M164 60 q6 4 12 0', k.o({ strokeWidth: 1 }));
        k.ell(170, 58, 50, 56, k.o({ fill: 'currentColor', fillStyle: 'cross-hatch', hachureGap: 7, fillWeight: .6, strokeWidth: 1.3 }));
        k.line(186, 78, 190, 90, { strokeWidth: 1 }); k.circle(191, 93, 7, k.tint(COIN, { strokeWidth: 1 }));
      });
    },
    bridge: function (k, st) {
      k.poly([[0, 40], [74, 40], [84, 110], [0, 110]], k.hatch(st.ink, { hachureAngle: 70 }));
      k.poly([[226, 46], [300, 46], [300, 110], [216, 110]], k.hatch(st.ink, { hachureAngle: 110 }));
      k.line(70, 26, 70, 40, { strokeWidth: 2.4 }); k.line(230, 32, 230, 46, { strokeWidth: 2.4 });
      k.grp('ev-sway', '150px 40px', function () {
        k.path('M70 28 Q150 66 230 34', k.o({ strokeWidth: 1.2 }));
        k.path('M72 40 Q150 80 228 46', k.o({ strokeWidth: 1.8 }));
        for (var i = 1; i < 12; i++) {
          var t = i / 12, x = 72 + 156 * t, y = (1 - t) * (1 - t) * 40 + 2 * (1 - t) * t * 80 + t * t * 46, yt = (1 - t) * (1 - t) * 28 + 2 * (1 - t) * t * 66 + t * t * 34;
          k.line(x, y - 2, x, y + 3, { strokeWidth: 2.2, roughness: .6 }); if (i % 3 === 0) k.line(x, yt, x, y, { strokeWidth: .8 });
        }
      });
    },
    mush: function (k) {
      k.ground();
      [[110, 70, 30, 1.1], [150, 58, 40, 1.4], [196, 76, 24, 1]].forEach(function (m) {
        var x = m[0], y = m[1], r = m[2] / 2;
        k.grp('ev-glow', null, function () { k.ell(x, y - r / 3, m[2] * 1.5, m[2] * 1.1, k.tint('#dbe6f7', { stroke: 'none', roughness: .5 })); });
        k.rect(x - 4 * m[3], y, 8 * m[3], G - y, k.paper());
        k.path('M' + (x - r - 4) + ' ' + (y + 2) + ' Q' + x + ' ' + (y - r * 1.8) + ' ' + (x + r + 4) + ' ' + (y + 2) + ' Z', k.tint(BLUE));
        k.circle(x - r / 2, y - r / 3, 5, k.paper({ strokeWidth: .8 })); k.circle(x + r / 2.4, y - r / 1.6, 4, k.paper({ strokeWidth: .8 }));
      });
      k.path('M70 98 q2 -8 6 -10 M80 98 q-1 -6 -4 -8 M236 98 q2 -9 6 -11', k.o({ strokeWidth: 1 }));
    },
    climber: function (k, st) {
      k.poly([[206, 0], [300, 0], [300, G], [190, G], [198, 60]], k.hatch(st.ink, { hachureAngle: 100 }));
      k.ground(6, 192);
      k.grp('ev-sway', '200px 0px', function () { k.path('M200 0 Q192 26 196 48 q2 8 -4 14', k.o({ strokeWidth: 1.3 })); });
      k.circle(98, 90, 14, k.paper());
      k.line(105, 93, 150, 93, { strokeWidth: 2.4 });
      k.line(150, 93, 170, 96); k.line(150, 93, 168, 88); k.line(118, 93, 126, 84);
      k.rect(122, 74, 26, 16, k.hatch(null, { hachureAngle: 30 }));
      k.ell(60, 92, 22, 10, k.o({ strokeWidth: 1.1 })); k.ell(60, 90, 14, 6, k.o({ strokeWidth: 1 }));
    },
    mirror: function (k, st) {
      k.ground(6, 70); k.ground(230, 294);
      k.line(150, 26, 150, 72, { strokeWidth: 2.4 }); k.rect(140, 34, 20, 5, k.ink()); k.rect(147, 22, 6, 12, k.hatch());
      k.ell(150, 88, 170, 22, k.tint(POOL));
      k.path('M150 82 q-5 6 0 10 q5 4 0 8', k.o({ strokeWidth: 2 })); k.path('M142 96 q8 -3 16 0', k.o({ strokeWidth: 1 }));
      k.grp('ev-glow', null, function () { k.ell(150, 88, 120, 12, k.o({ strokeWidth: .8 })); k.ell(150, 88, 64, 6, k.o({ strokeWidth: .7 })); });
      [[54, 1], [244, -1], [262, -1]].forEach(function (t) { k.path('M' + t[0] + ' ' + G + ' q' + t[1] * 3 + ' -16 ' + t[1] * 1 + ' -30', k.o({ strokeWidth: 1.2, stroke: st.ink })); });
    },
    toll: function (k) {
      k.ground();
      k.rect(96, 30, 12, 68, k.paper()); k.rect(232, 30, 12, 68, k.paper());
      k.circle(170, 40, 20, k.paper()); k.path('M160 36 h20', k.o({ strokeWidth: 2.4 }));
      k.rect(158, 50, 24, 28, k.hatch(null, { fillStyle: 'cross-hatch', hachureGap: 5 }));
      k.line(164, 78, 162, G); k.line(176, 78, 178, G);
      k.line(196, 18, 196, G, { strokeWidth: 2 }); k.poly([[192, 20], [196, 8], [200, 20]], k.tint('var(--spot)', { strokeWidth: 1 }));
      k.line(182, 56, 196, 50);
      k.line(108, 74, 232, 74, { strokeWidth: 3 }); [130, 150, 214].forEach(function (x) { k.line(x - 6, 71, x + 6, 77, { strokeWidth: 1 }); });
      k.grp('ev-glow', null, function () { k.path('M102 30 q-6 -8 0 -16 q6 8 0 16 Z', k.tint('#f0a060', { strokeWidth: 1 })); });
    },
    forge: function (k) {
      k.ground();
      k.poly([[112, 54], [182, 54], [204, 48], [184, 66], [166, 66], [162, 80], [178, G], [118, G], [134, 80], [130, 66], [112, 66]], k.hatch(null, { hachureAngle: 20, hachureGap: 6 }));
      k.line(134, 50, 166, 44, { strokeWidth: 3.6 }); k.poly([[166, 41], [176, 42], [167, 47]], k.paper({ strokeWidth: 1 }));
      k.rect(52, 74, 34, 24, k.paper()); [60, 70, 78].forEach(function (x, i) { k.circle(x, 72 - i % 2 * 3, 7, k.ink({ strokeWidth: .6 })); });
      k.grp('ev-glow', null, function () { k.path('M176 34 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z', k.tint('#e6eef5', { strokeWidth: .8 })); });
    },
    echo: function (k, st) {
      k.ground();
      k.path('M40 98 Q50 30 120 22 Q200 16 250 50 Q270 70 268 98 Z', k.hatch(st.ink, { hachureAngle: 60, hachureGap: 6 }));
      k.path('M112 98 Q114 52 150 48 Q186 50 190 98 Z', k.ink());
      k.poly([[124, 56], [130, 70], [136, 56]], k.paper({ strokeWidth: 1 })); k.poly([[160, 52], [166, 66], [172, 52]], k.paper({ strokeWidth: 1 }));
      k.grp('ev-glow', null, function () { [14, 26, 38].forEach(function (r) { k.path('M' + (196 + r * .3) + ' ' + (80 - r) + ' Q' + (204 + r) + ' 80 ' + (196 + r * .3) + ' ' + (80 + r * .5), k.o({ strokeWidth: 1.4 })); }); });
    },
    stair: function (k) {
      k.ground();
      k.path('M108 98 L108 48 Q150 12 192 48 L192 98 Z', k.ink());
      for (var i = 0; i < 4; i++) { var y = 98 - i * 9, w = 70 - i * 14; k.rect(150 - w / 2, y - 7, w, 7, k.paper({ strokeWidth: 1 })); }
      k.grp('ev-glow', null, function () { [[138, 50], [160, 44], [150, 60]].forEach(function (p) { k.circle(p[0], p[1], 4, k.tint(COIN, { stroke: 'none' })); }); });
      k.rect(62, 46, 26, 52, k.paper()); k.rect(56, 76, 38, 8, k.hatch()); k.path('M62 46 l4 -10 l5 7 l4 -9 l4 9 l5 -7 l4 10', k.tint(COIN, { strokeWidth: 1.1 }));
    }
  };
  // Alt text: what the picture shows (the event's own words say what it means).
  var ALT = {
    bones: 'Two skeletons sit at a drum with two dice on it.',
    shrine: 'A small mossy stone shrine with a bowl in front.',
    goblin: 'A goblin in a net hangs from a branch, a key at its belt.',
    bridge: 'An old rope bridge hangs over a deep gap between two cliffs.',
    mush: 'Three fat blue toadstools glow by the path.',
    climber: 'A climber lies still at the foot of a cliff, a pack by them.',
    mirror: 'A sword stands by a still pool; its picture in the water bends.',
    toll: 'A guard in mail with a spear stands at a gate with a torch.',
    forge: 'A cold anvil with a chisel on it, and a bucket of black coal.',
    echo: 'A dark cave mouth in a rock, sound rings out of it.',
    stair: 'Stone steps go down into a dark arch by a throne, gold glinting inside.'
  };
  // The wash: the floor's sky, a low far line and the ground strip (fight-bg.js hues, softer).
  function wash(floor) {
    var st = stage(floor), id = 'evw' + floor;
    var far = floor === 3 ? 'M0 80 L60 58 L72 58 L130 80 L190 62 L204 62 L300 80 V' + G + ' H0Z'
      : floor === 2 ? 'M0 82 C60 64 110 66 160 80 C210 66 260 64 300 78 V' + G + ' H0Z'
      : floor === 4 ? 'M0 80 L30 64 L44 76 L90 58 L140 80 L180 60 L220 78 L260 62 L300 80 V' + G + ' H0Z'
      : 'M0 82 Q40 60 80 78 T160 76 T240 74 T300 78 V' + G + ' H0Z';
    return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + st.sky + '" stop-opacity="' + (floor === 4 ? .34 : .6) + '"/>' +
      '<stop offset="1" stop-color="' + st.sky + '" stop-opacity=".2"/></linearGradient></defs>' +
      '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>' +
      '<path d="' + far + '" fill="' + st.far + '" opacity=".22"/>' +
      '<rect y="' + G + '" width="' + W + '" height="' + (H - G) + '" fill="' + st.gnd + '" opacity=".3"/>';
  }
  // draw(svg, id, floor): the picture for event id (or 'stair') on floor 1-4. Same id + floor: no work.
  function draw(svg, id, floor) {
    if (!svg || !SCENES[id]) return false;
    floor = Math.max(1, Math.min(4, floor || 1));
    var key = id + ':' + floor;
    if (svg.getAttribute('data-ev') === key && svg.firstChild) return true;
    while (svg.firstChild) svg.removeChild(svg.firstChild);
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', ALT[id]);
    svg.setAttribute('data-ev', key);
    svg.innerHTML = '<g class="ev-wash">' + wash(floor) + '</g>';
    if (!root.rough) return true;
    var g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'ev-ink'); svg.appendChild(g);
    var k = kit(svg); k.to = g;
    SCENES[id](k, stage(floor));
    Array.prototype.forEach.call(svg.querySelectorAll('[fill^="var("],[stroke^="var("]'), function (e) {
      if (/^var\(/.test(e.getAttribute('fill') || '')) e.style.fill = e.getAttribute('fill');
      if (/^var\(/.test(e.getAttribute('stroke') || '')) e.style.stroke = e.getAttribute('stroke');
    });
    return true;
  }
  root.PCEvent = { draw: draw, ids: Object.keys(SCENES), alt: ALT, W: W, H: H };
})(window);
