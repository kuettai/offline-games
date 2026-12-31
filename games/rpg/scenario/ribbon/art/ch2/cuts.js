// Pip Ember & Ribbon art: chapter 2 cut-scene art (A.cut.*). c2Opening: the paper-theatre stage of Pell's lantern night,
// ported from the owner-seen look mock (look/src/ch2-paper.js): curtains, the lit screen, little lanterns, the
// lighthouse, the cut-paper pier, sea and big lantern, and black shadow puppets on rods (cls 'sil' layers).
// c2Eel (new): the dark pool, the glow under the water, the Lure flash, the splash ring.
// Palette (closed): kit ink, cream screen, lemon glow, black puppets; cut paper: orange (the big lantern) and lemon;
// the curtains take the stage velvet (LOOK.X.velvet, look/REPORT.md). c2Eel: CAVE teal-grey + kit aqua + ONE accent lemon.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.cut = A.cut || {};
  var C = A.cut, X = A.X, CAVE = '#3f5d6e';
  function bare(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }
  // a paper-theatre shadow puppet: any walk view on a rod (the layer's cls 'sil' turns it black)
  function puppet(svg) { return K.wrap('-4 -6 98 130', line('M45 110 V330', 3) + bare(svg)); }
  C.pellStage = function (v) {   // 390 x 693: curtains, valance, the lit screen, a string of little lanterns, the lighthouse
    var r = v === 'b' ? 152 : 162, s = '<rect width="390" height="693" fill="' + N + '"/>' +
      rect(28, 92, 334, 470, P.cream, { ex: 0, w: 3 }) + '<circle cx="195" cy="300" r="' + r + '" fill="' + P.lemon + '" opacity=".55"/>' +
      '<circle cx="195" cy="300" r="' + (r - 64) + '" fill="' + P.lemon + '" opacity=".5"/>';
    s += circ(92, 160, 22, P.lemon, { ex: 2, tex: 'h', band: [100, 136, 16, 50] });   // the moon, cut paper
    s += '<path d="M300 420 L310 250 h18 L338 420z" fill="#000"/><path d="M304 250 h30 l-4 -18 h-22z" fill="#000"/>' +
      '<path d="M319 240 L362 ' + (v === 'b' ? 200 : 214) + ' L362 ' + (v === 'b' ? 236 : 250) + 'z" fill="' + P.lemon + '" opacity=".8"/>';
    s += line('M28 130 Q110 168 195 140 Q280 168 362 130', 2, '#000');
    [[60, 146], [110, 158], [160, 148], [230, 148], [280, 158], [330, 146]].forEach(function (p, i) {
      s += line('M' + p[0] + ' ' + (p[1] - 4) + ' v6', 2, '#000') + sh('M' + (p[0] - 8) + ' ' + (p[1] + 2) + ' h16 q2 10 -2 16 h-12 q-4 -6 -2 -16z', (i + (v === 'b' ? 1 : 0)) % 2 ? P.lemon : P.orange, { ex: 2, w: 2 });
    });
    var cur = function (x, d) { return sh('M' + x + ' 60 h' + 70 * d + ' q' + -26 * d + ' 140 ' + -10 * d + ' 260 q' + 20 * d + ' 120 ' + -36 * d + ' 250 h' + -24 * d + 'z', X.velvet, { ex: 3, tex: 'h', band: [d > 0 ? x : x - 70, 60, 20, 520] }); };
    s += cur(0, 1) + cur(390, -1);
    var val = 'M0 40 H390 V86';
    for (var i = 0; i < 6; i++) val += ' q-16 22 -32.5 0 q-16 22 -32.5 0';
    s += sh(val + 'z', P.lemon, { ex: 3 }) + rect(0, 0, 390, 42, P.orange, { ex: 0, w: 3 });
    return K.wrap('0 0 390 693', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.pellPier = function () {   // 390 x 120, black cut-out pier on posts
    return K.wrap('0 0 390 120', '<path d="M0 20 H390 V36 H0z" fill="#000"/>' + [30, 110, 190, 270, 350].map(function (x) { return '<path d="M' + x + ' 30 h10 v90 h-10z" fill="#000"/>'; }).join(''), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.pellSea = function () {   // 760 x 80 black waves that scroll
    var d = 'M0 30'; for (var x = 0; x < 760; x += 40) d += ' q10 -22 20 0 q10 22 20 0';
    return K.wrap('0 0 760 80', '<path d="' + d + ' V80 H0z" fill="#000"/>', 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c2lantern = function () {   // 90 x 460: the festival lantern, orange cut paper, on a long pole
    return K.wrap('0 0 90 460', line('M45 90 V460', 4) + sh('M18 20 h54 q14 30 0 66 h-54 q-14 -36 0 -66z', P.orange, { ex: 3, tex: 'h', band: [60, 14, 20, 80] }) +
      line('M24 40 h42 M22 54 h46 M24 68 h42', 2) + rect(30, 8, 30, 12, P.lemon, { ex: 2, w: 2 }) + rect(32, 86, 26, 10, P.lemon, { ex: 2, w: 2 }) + line('M45 96 v14', 2.4));
  };
  C.pellBoard = function () {
    return K.wrap('0 0 390 140', rect(0, 0, 390, 140, N, { ex: 0 }) + line('M0 3 H390', 4, P.orange) + line('M14 18 H376', 2, P.orange), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c2pLila = function (v) { return puppet(A.walk.lila(v === 'r' ? 'right' : v === 'l' ? 'left' : 'down')); };
  C.c2pDob = function () { return puppet(A.walk.dob('right')); };

  // ---- c2Eel: the Lantern Eel reveal ----
  C.eelPool = function () {   // world 390 x 900: cave roof, wet walls, the dark pool low down
    var s = '<rect width="390" height="900" fill="' + CAVE + '"/>' + sh('M-10 0 H400 V140 Q300 220 195 170 Q90 220 -10 140z', N, { ex: 0 }) +
      sh('M-10 900 V420 L40 380 L70 900z', P.stone2, { ex: 0, w: 1.6 }) + sh('M400 900 V400 L340 360 L320 900z', P.stone2, { ex: 0, w: 1.6 }) +
      '<rect x="-10" y="600" width="410" height="300" fill="' + X.sea2 + '"/>';
    for (var i = 0; i < 5; i++) s += line('M' + (60 + i * 24) + ' ' + (630 + i * 40) + ' q60 -8 120 0 t120 0', 2, X.sea);
    return K.wrap('0 0 390 900', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.eelGlow = function (v) {   // 200 x 200: the warm light under the water (b: brighter, the Lure flash)
    var o = v === 'b' ? 0.75 : 0.4;
    return K.wrap('0 0 200 200', '<circle cx="100" cy="100" r="96" fill="' + X.glow + '" opacity="' + (o * 0.5) + '"/><circle cx="100" cy="100" r="56" fill="' + P.lemon + '" opacity="' + o + '"/>');
  };
  C.eelSplash = function () {   // 390 x 120: a ring of water thrown up round the eel
    var s = ''; for (var i = 0; i < 9; i++) { var x = 30 + i * 41, h = 30 + (i % 3) * 22; s += sh('M' + (x - 12) + ' 120 Q' + x + ' ' + (120 - h * 2) + ' ' + (x + 12) + ' 120z', P.white, { ex: 0, w: 2 }); }
    return K.wrap('0 0 390 120', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
})(typeof window !== 'undefined' ? window : globalThis);
