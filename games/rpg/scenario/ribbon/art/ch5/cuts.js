// Pip Ember & Ribbon art: chapter 5 cut-scene art (cuts/ch5.js). The Grand Stage set, the floor and crowd, the puppet's
// eyes, the gold burst and the name bar are ported from the foes mock (foes/src/cuts/cut-art.js, the owner-seen Golden
// Marionette reveal); the backstage rigging and the crank eyes are new, for c5Stagehand.
// Palettes (closed): c5Puppet = plum ink, hall #2c2870, curtain #d0406a, gold #f2c14e, lemon (the spot), pink accent.
//                    c5Stagehand = backstage plum #4a3a52, wood #c98a52, sand, iron; ONE accent: lemon (the crank eyes).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, rect = K.rect, line = K.line;
  var N = root.RPGCutInk || '#3d2233';
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  var C = A.cut = A.cut || {}, HALL = '#2c2870', CURT = '#d0406a', GOLD = '#f2c14e', WOOD = '#c98a52', BACK = '#4a3a52', IRON = '#9aa3c7';
  C.c5stage = function () {   // world 560 x 1100: back wall, curtains, top border, the spotlight cone
    var s = '<rect width="560" height="1100" fill="' + N + '"/>';
    for (var x = 40; x < 560; x += 120) s += rect(x, 120, 70, 720, HALL, { ex: 0, w: 2 });
    s += '<path d="M280 0 L90 840 H470z" fill="' + P.lemon + '" opacity=".14"/>';
    s += sh('M0 0 H130 Q110 300 140 560 Q90 760 120 860 H0z', CURT, { ex: 4, tex: 'h', band: [90, 0, 50, 860] }) + line('M30 0 Q40 400 20 860 M70 0 Q90 400 60 860', 2.4);
    s += sh('M560 0 H430 Q450 300 420 560 Q470 760 440 860 H560z', CURT, { ex: 0, tex: 'h', band: [420, 0, 50, 860] }) + line('M530 0 Q520 400 540 860 M490 0 Q470 400 500 860', 2.4);
    s += sh('M0 0 H560 V70 Q500 110 420 80 Q350 120 280 86 Q210 120 140 80 Q60 110 0 70z', CURT, { ex: 4 }) + line('M0 40 H560', 3, GOLD);
    for (var i = 0; i < 7; i++) s += circ(40 + i * 80, 62, 7, GOLD, { ex: 0, w: 2 });
    return K.wrap('0 0 560 1100', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c5floor = function () {   // 560 x 300, in front of the puppet: the boards, the open trapdoor, the crowd heads
    var s = rect(-4, 20, 568, 120, WOOD, { ex: 0, tex: 'h', band: [-4, 20, 568, 120] }) + line('M0 20 H560', 3.4) +
      line('M60 60 h120 M240 90 h160 M420 54 h100', 2.4) + sh('M150 20 H410 L390 44 H170z', N, { ex: 0 }) + rect(-4, 140, 568, 164, N, { ex: 0 });
    for (var i = 0; i < 9; i++) s += circ(20 + i * 66, 200 + (i % 2) * 14, 34, HALL, { ex: 0, w: 2 }) + sh('M' + (i * 66 - 20) + ' 300 Q' + (20 + i * 66) + ' 220 ' + (60 + i * 66) + ' 300z', HALL, { ex: 0, w: 2 });
    return K.wrap('0 0 560 300', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c5pupEyes = function (v) {   // over foe.c5_puppet, same viewBox 220 x 200: eyes lit pink, or a white flash
    if (v === 'flash') return K.wrap('0 0 220 200', circ(98, 46, 16, P.white, { ex: 0, w: 2.4 }) + circ(122, 46, 16, P.white, { ex: 0, w: 2.4 }) + line('M70 46 H150 M98 18 V74 M122 18 V74', 3, P.white));
    return K.wrap('0 0 220 200', circ(98, 46, 5, P.pink, { ex: 0, w: 2 }) + circ(122, 46, 5, P.pink, { ex: 0, w: 2 }) + circ(98, 46, 1.8, P.white, { ex: 0, w: 0 }) + circ(122, 46, 1.8, P.white, { ex: 0, w: 0 }));
  };
  function rays(bg, fg, cx, cy, v) {
    var s = '<rect width="390" height="693" fill="' + bg + '"/>', n = 16, a0 = v === 'b' ? 0.1 : 0;
    for (var i = 0; i < n; i++) {
      var a = a0 + i * 6.2832 / n, b = a + 0.15;
      s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * 900).toFixed(0) + ' ' + (cy + Math.sin(a) * 900).toFixed(0) + ' L' + (cx + Math.cos(b) * 900).toFixed(0) + ' ' + (cy + Math.sin(b) * 900).toFixed(0) + 'z" fill="' + fg + '" stroke="' + N + '" stroke-width="2"/>';
    }
    return K.wrap('0 0 390 693', s, 'aria-hidden="true" preserveAspectRatio="none"');
  }
  C.c5goldburst = function (v) { return rays(GOLD, P.lemon, 195, 300, v); };
  C.c5bar = function () { return K.wrap('0 0 390 140', '<rect width="390" height="140" fill="' + N + '"/>' + line('M0 2 H390', 3, P.pink), 'aria-hidden="true" preserveAspectRatio="none"'); };
  // ---- c5Stagehand ----
  C.c5rigging = function () {   // world 390 x 1000: the loft above the stage: beams, ropes, pulleys, hanging sandbags
    var s = '<rect width="390" height="1000" fill="' + BACK + '"/>';
    for (var y = 60; y < 700; y += 210) s += rect(-10, y, 410, 18, WOOD, { ex: 0, w: 2 });
    for (var x = 30; x < 390; x += 52) s += line('M' + x + ' 0 V' + (300 + (x * 13) % 360), 1.6, P.sand2);
    [[70, 300], [320, 420], [200, 200]].forEach(function (p) { s += circ(p[0], p[1] - 30, 10, IRON, { ex: 0, w: 2 }) + sh('M' + (p[0] - 16) + ' ' + p[1] + ' h32 v40 h-32z', P.sand2, { ex: 0, w: 2 }); });
    s += rect(-10, 760, 410, 250, WOOD, { ex: 0, w: 2 }) + line('M0 760 H390', 3);
    return K.wrap('0 0 390 1000', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c5crankEyes = function (v) {   // over foe.c5_stagehand (viewBox 0 0 220 200): the crank face's eyes switch on
    var r = v === 'flash' ? 12 : 7;
    return K.wrap('0 0 220 200', '<circle cx="94" cy="118" r="' + r * 2 + '" fill="' + P.lemon + '" opacity=".4"/><circle cx="126" cy="118" r="' + r * 2 + '" fill="' + P.lemon + '" opacity=".4"/>' +
      circ(94, 118, r, P.lemon, { ex: 0, w: 2 }) + circ(126, 118, r, P.lemon, { ex: 0, w: 2 }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
