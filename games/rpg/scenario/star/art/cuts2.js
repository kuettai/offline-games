// Pip Star Crew art for the chapter 5 and 6 cut-scenes (scene data in cuts/ch5.js, cuts/ch6.js). RPGStarArt.cut[id](variant).
// The helpers (sound word, letterbox bar, sakuga burst) come from art/cuts.js (A.cutKit); bosses are reused by id.
// Palettes (closed, per scene, light mode): Frost Titan vent hall #2d3f6b + ice white, sky, aqua; Lumo's Spark lemon is
// the practical light; dip sky. Hush Core chamber #2a2350 + root greens #7cbf59 / #5f9e44, the Shell's lilac, the Core
// lemon glow as the practical light; dip mint. The ending is ink wash (art/cuts.js inkPaper; strokes in cuts/ch6.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube;
  var A = root.RPGStarArt, C = A.cut, X = A.cutKit, rnd = X.rnd;
  var VENT = '#2d3f6b', CHAMBER = '#2a2350', LEAF = '#7cbf59', LEAF2 = '#5f9e44';
  function wrap(w, h, s) { return K.wrap('0 0 ' + w + ' ' + h, s, 'aria-hidden="true" preserveAspectRatio="none"'); }

  // ---- chapter 5: the Frost Titan wakes (anime) ----
  C.vault = function () {   // world 560 x 1000: a tall vent hall, ice pillars, three vents, a cracked ice floor
    var s = '<rect width="560" height="1000" fill="' + VENT + '"/>';
    [[40, 90], [150, 60], [410, 70], [500, 100]].forEach(function (p, i) {
      s += sh('M' + p[0] + ' 0 h' + p[1] * 0.6 + ' l-' + (10 + i * 4) + ' 760 h-' + (p[1] * 0.4) + 'z', i % 2 ? P.sky : '#e8fbff', { ex: 3, w: 2.4 });
    });
    s += '<path d="M280 0 L70 800 H490z" fill="' + P.lemon + '" opacity=".06"/>';
    s += sh('M-10 760 Q280 720 570 760 V1010 H-10z', '#e8fbff', { ex: 0, tex: 'd2', band: [0, 740, 560, 270] });
    for (var i = 0; i < 3; i++) s += sh('M' + (90 + i * 190) + ' 770 h40 l-6 16 h-28z', '#9fb6d8', { ex: 2, w: 2.4 });
    s += line('M120 860 l60 30 l-20 40 M300 840 l-30 50 l50 30 M420 880 l40 -20', 3, '#9fb6d8');
    return wrap(560, 1000, s);
  };
  C.tbody = function (v) { return A.foe.c5_titanbody({ flash: v === 'flash' }); };
  C.tfistl = function () { return A.foe.c5_fistl({}); };
  C.tfistr = function () { return A.foe.c5_fistr({}); };
  C.tcrack = function () {   // the ice floor heaving where the Body breaks out, 320 x 120
    return wrap(320, 120, sh('M0 120 L40 50 L90 70 L150 20 L210 64 L260 36 L320 120z', '#e8fbff', { ex: 3, tex: 'd2', band: [0, 20, 320, 100] }) + line('M150 24 l-8 40 l16 26 M86 72 l10 30 M262 40 l-14 40', 2.4));
  };
  C.tburst = function (v) { return X.burst(195, 330, 16, '#3a5a9a', P.sky, v, '#fff'); };
  C.krak = function (v) { return X.word('KRRAAK!', 270, 96, 60, v === 'b' ? P.sky : P.lemon, 1); };
  C.tbar = function () { return X.bar(P.sky); };

  // ---- chapter 6: the Hush Core turns (anime) ----
  C.chamber = function () {   // world 560 x 1000: the round Core Chamber, roots like veins in the walls, the Core's glow
    var s = '<rect width="560" height="1000" fill="' + CHAMBER + '"/>';
    s += '<circle cx="280" cy="560" r="300" fill="' + P.lemon + '" opacity=".07"/><circle cx="280" cy="560" r="180" fill="' + P.lemon + '" opacity=".07"/>';
    for (var i = 0; i < 7; i++) {
      var x = 20 + i * 86, d = 'M' + x + ' 0 Q' + (x + (rnd(i) - 0.5) * 120) + ' 300 ' + (x + 30) + ' 520 T' + (x - 10) + ' 820';
      s += tube(d, LEAF2, 12) + tube(d, LEAF, 5);
    }
    s += sh('M-10 800 Q280 760 570 800 V1010 H-10z', '#4a3f8a', { ex: 0, tex: 'd2', band: [0, 780, 560, 230] });
    return wrap(560, 1000, s);
  };
  C.hshell = function (v) { return A.foe.c6_shell({ flash: v === 'flash' }); };
  function nest(svg, x, y, w, h) { return svg.replace('<svg ', '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" '); }
  C.hroots = function (v) {   // two Roots side by side, 260 x 110 (v 'r': the right-hand pair, mirrored)
    var r = A.foe.c6_root({}), g = nest(r, 0, 10, 120, 96) + nest(r, 130, 0, 120, 96);
    return wrap(260, 110, v === 'r' ? '<g transform="translate(260 0) scale(-1 1)">' + g + '</g>' : g);
  };
  C.heye = function () {   // the Shell's eye opening, over the Shell (same viewBox): a lemon iris
    return K.wrap('0 -10 210 210', sh('M64 104 Q105 74 146 104 Q105 132 64 104z', P.white, { ex: 0, w: 2.6 }) + circ(105, 104, 14, P.lemon, { ex: 0, w: 2.4 }) + circ(105, 104, 6, N, { ex: 0 }));
  };
  C.hburst = function (v) { return X.burst(195, 300, 18, '#4a3f8a', P.mint, v, P.lemon); };
  C.shhh = function (v) { return X.word('SHHHHH!', 260, 96, 60, v === 'b' ? P.mint : P.lemon, 1); };
  C.hbar = function () { return X.bar(P.mint); };
})(typeof window !== 'undefined' ? window : globalThis);
