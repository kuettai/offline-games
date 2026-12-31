// Pip Ember & Ribbon art: chapter 7 cut-scene art, for c7Storm and c7Dawn (cuts/ch7.js). Built like art/cuts.js.
// c7Storm (A.cut.c7*): ported from the foes mock's Shade Storm reveal (foes/src/cuts/cut-art.js + art-bosses-b.js
// shadestorm / stormwing), redrawn in the dusk look. WING FIX: the mock's wings were small and pinned inside the body
// box, so the body hid them. Here each wing is its own big drawing whose root tucks just under the body edge and whose
// tip reaches far out past it (the scene lays them out beside the body, never behind its middle).
// c7Dawn (A.ink.*): ink-wash figures in ch1's c1Opening style (one filled brush path + a few dry strokes, no kit line).
// Palettes (closed): c7Storm = kit dusk set + plum-brown ink + the Shade's smoke #2a2440; ONE accent: ember #ff7a3c.
// c7Dawn = parchment #f6e6cf, plum-brown ink #3d2233 and its washes; ONE warm colour: sunrise #f0a04b. Light mode only.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.cut = A.cut || {}; A.ink = A.ink || {};
  var C = A.cut, I = A.ink, EMB = '#ff7a3c', SUN = '#f0a04b', SMOKE = '#2a2440', SMOKE2 = '#3d2a52', WING = '#4a3a66';
  var N = root.RPGCutInk || '#3d2233';
  var X = A.X || { dusk1: '#f6c9a0', dusk2: '#eea48f', dusk3: '#c98aa6', dusk4: '#8e78ad', glow: '#ffb46b', velvet: '#9b2f4a', gold: '#e3a93f' };
  var V = (root.RPGRibbonCast && root.RPGRibbonCast.P && root.RPGRibbonCast.P.varek) || { hair: '#e0dbe2', skin: '#f1d2bf', steel: '#999cae', dark: '#68687a', crown: '#5e5d71' };
  function W(vb, s, fill) { return K.wrap(vb, s, fill ? 'aria-hidden="true" preserveAspectRatio="none"' : undefined); }

  // ---- c7Storm ----
  // The keep roof under a storm sky, world 560 x 1100: dusk-plum sky, rolling clouds, a lightning crack, two spires
  // with lit windows, the slate roof slope.
  C.c7Roof = function () {
    var s = '<rect width="560" height="1100" fill="' + X.dusk4 + '"/>' + '<path d="M-10 640 Q140 600 280 630 T570 610 V1110 H-10z" fill="' + X.dusk3 + '"/>';
    [[60, 150, 70], [180, 100, 80], [310, 140, 74], [440, 90, 84], [530, 170, 60], [110, 260, 60], [480, 280, 64]].forEach(function (c) { s += circ(c[0], c[1], c[2], '#7a6699', { ex: 0, w: 2 }); });
    s += line('M400 60 L372 150 L400 160 L362 260', 3.4, X.glow);
    s += sh('M30 900 V580 L70 500 L110 580 V900z', P.stone2, { ex: 3 }) + sh('M450 900 V610 L490 530 L530 610 V900z', P.stone2, { ex: 3 });
    s += rect(62, 620, 16, 22, X.glow, { ex: 0, w: 1.6 }) + rect(482, 650, 16, 22, X.glow, { ex: 0, w: 1.6 });
    s += sh('M-10 1100 V900 L280 840 L570 900 V1100z', P.stone, { ex: 0, w: 2 });
    for (var y = 920; y < 1100; y += 36) s += line('M0 ' + y + ' Q280 ' + (y - 50) + ' 560 ' + y, 1.6, P.stone2);
    return W('0 0 560 1100', s, 1);
  };
  // Varek, 120 x 140: grey plate, a red cape, the spiked crown, the greatsword in black ember.
  // v 'stand' (default): upright, sword low | 'kneel': down on one knee, sword planted, head bowed.
  C.c7Varek = function (v) {
    var k = v === 'kneel', s = '', hy = k ? 46 : 22, bx = k ? 4 : 0;
    s += sh(k ? 'M36 64 Q26 110 14 138 H92 Q82 100 74 64z' : 'M38 40 Q24 90 18 138 H96 Q88 90 80 40z', X.velvet, { ex: 2 });
    s += k ? tube('M92 58 L100 138', SMOKE, 6) + line('M86 60 h14', 4, V.dark) + line('M96 80 l4 6 M98 104 l4 6', 2, EMB)
      : tube('M84 70 L108 136', SMOKE, 6) + line('M78 68 h14', 4, V.dark) + line('M94 96 l5 5 M100 114 l5 5', 2, EMB);
    if (k) s += sh('M40 104 h34 l4 34 h-14 l-4 -18 h-10 l-2 18 h-14z', V.dark, { ex: 2 }) + sh('M38 62 h40 l4 44 h-48z', V.steel, { ex: 2, tex: 'h', band: [64, 62, 18, 44] });
    else s += line('M48 106 v32 M70 106 v32', 9, V.dark) + sh('M38 40 h42 l4 68 h-50z', V.steel, { ex: 2, tex: 'h', band: [66, 40, 18, 68] });
    s += sh('M' + (30 + bx) + ' ' + (hy + 20) + ' q8 -12 20 -10 h18 q12 -2 20 10 l-4 10 h-50z', V.dark, { ex: 0, w: 2 });   // pauldrons
    s += circ(59 + bx, hy, 14, V.skin, { ex: 0, w: 2 }) + sh('M' + (45 + bx) + ' ' + (hy - 4) + ' q14 -14 28 0 l-2 -14 l-6 8 l-6 -12 l-6 12 l-6 -8z', V.crown, { ex: 1 });
    s += k ? line('M' + (52 + bx) + ' ' + (hy + 3) + ' h4 M' + (62 + bx) + ' ' + (hy + 3) + ' h4', 2) : line('M' + (52 + bx) + ' ' + hy + ' l4 1 M' + (66 + bx) + ' ' + hy + ' l-4 1', 2.2);
    return W('0 0 120 140', s);
  };
  // The Shade Storm body, 220 x 200 (the mock's shadestorm, kept narrow so the wings can show): a smoke column,
  // the dark face, a crown of fire. Its eyes are a separate overlay (c7StormEyes), same viewBox.
  C.c7Storm = function () {
    return W('0 0 220 200', sh('M110 18 Q74 30 44 24 Q58 52 36 80 Q66 86 58 120 Q88 112 86 160 Q102 142 110 196 Q118 142 134 160 Q132 112 162 120 Q154 86 184 80 Q162 52 176 24 Q146 30 110 18z', SMOKE, { ex: 4, tex: 'd2' }) +
      sh('M110 42 Q78 60 80 98 Q86 136 110 146 Q134 136 140 98 Q142 60 110 42z', SMOKE2, { ex: 0, w: 2.4 }) +
      sh('M94 120 Q110 130 126 120 Q120 134 110 134 Q100 134 94 120z', EMB, { ex: 0, w: 2 }) +
      sh('M82 48 L88 20 L98 38 L110 6 L122 38 L132 20 L138 48z', EMB, { ex: 2, w: 2 }) + sh('M98 42 L110 18 L122 42z', P.lemon, { ex: 0, w: 1.6 }) +
      line('M54 62 l12 -6 M166 62 l-12 -6 M64 108 l14 -4 M156 108 l-14 -4', 2.4, EMB));
  };
  C.c7StormEyes = function (v) {
    if (v === 'flash') return W('0 0 220 200', circ(94, 90, 18, P.white, { ex: 0, w: 2.4 }) + circ(126, 90, 18, P.white, { ex: 0, w: 2.4 }) + line('M60 90 H160', 3, P.white));
    return W('0 0 220 200', '<circle cx="94" cy="90" r="12" fill="' + X.glow + '" opacity=".45"/><circle cx="126" cy="90" r="12" fill="' + X.glow + '" opacity=".45"/>' +
      sh('M84 86 L102 90 L86 96z', EMB, { ex: 0, w: 1.6 }) + sh('M136 86 L118 90 L134 96z', EMB, { ex: 0, w: 1.6 }));
  };
  // One wing, 160 x 130. 'l': the root (the joint) is at the RIGHT edge (x 150, y 30-70), the tip far left;
  // 'r' is the mirror. Three long feathered blades with ember veins, so it reads beside the body.
  C.c7Wing = function (v) {
    var m = v === 'r';
    var s = sh('M152 28 Q96 2 8 10 Q40 30 20 48 Q70 50 30 76 Q84 74 54 110 Q104 96 112 126 Q128 90 152 74z', WING, { ex: 4, tex: 'd2' }) +
      line('M146 34 Q96 22 30 18 M146 48 Q92 50 44 60 M146 62 Q104 80 70 102', 3, EMB) + circ(150, 50, 9, SMOKE, { ex: 0, w: 2 });
    return W('0 0 160 130', m ? '<g transform="translate(160 0) scale(-1 1)">' + s + '</g>' : s);
  };
  // The burst behind the wing slam, a screen layer 390 x 693: ember rays on dusk plum, two drawings (a / b).
  C.c7Burst = function (v) {
    var s = '<rect width="390" height="693" fill="' + X.dusk4 + '"/>', a0 = v === 'b' ? 0.1 : 0;
    for (var i = 0; i < 16; i++) {
      var a = a0 + i * 6.2832 / 16, b = a + 0.15;
      s += '<path d="M195 300 L' + (195 + Math.cos(a) * 900).toFixed(0) + ' ' + (300 + Math.sin(a) * 900).toFixed(0) + ' L' + (195 + Math.cos(b) * 900).toFixed(0) + ' ' + (300 + Math.sin(b) * 900).toFixed(0) + 'z" fill="' + EMB + '" opacity=".75"/>';
    }
    return W('0 0 390 693', s, 1);
  };
  C.c7Bar = function () { return W('0 0 390 140', '<rect width="390" height="140" fill="' + N + '"/>' + line('M0 2 H390', 3, EMB), 1); };

  // ---- c7Dawn: ink-wash figures ----
  function inkWrap(vb, s) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" aria-hidden="true">' + s + '</svg>'; }
  function brush(d, a) { return '<path d="' + d + '" fill="' + N + '" opacity="' + (a || 0.92) + '"/>'; }
  function dry(d, w, a, col) { return '<path d="' + d + '" fill="none" stroke="' + (col || N) + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" opacity="' + (a || 0.85) + '"/>'; }
  var HEAD = 'c12 0 17 10 15 22 c-2 10 -8 15 -15 15 c-8 0 -14 -6 -15 -15 c-1 -12 4 -22 15 -22z';
  // The Queen sitting up in the long bed, awake, 300 x 140 (same box as ch1's ink.queen, which lies asleep)
  I.c7QueenUp = function () {
    return inkWrap('0 0 300 140', brush('M10 104 H290 V118 H10z', 0.8) + dry('M20 118 V140 M280 118 V140', 6) +
      brush('M40 96 q-6 -20 10 -24 q30 -4 60 2 q60 6 150 2 q24 2 26 20z', 0.28) +
      brush('M70 100 q-4 -40 14 -50 q20 -4 26 10 l6 40z', 0.9) +
      brush('M76 28 ' + HEAD) + brush('M70 32 q-6 -18 12 -22 q16 -2 22 10 q-4 18 -6 40 q-8 -24 -28 -28z', 0.95) +
      dry('M84 42 q3 -2 6 0 M94 42 q3 -2 6 0', 2, 1) + dry('M80 18 l3 -7 l4 5 l4 -7 l4 5 l3 -6', 2.2, 1, SUN) + dry('M104 64 q20 4 30 -10', 5, 0.85));
  };
  // The Queen standing at the gate, 160 x 220: a long gown, the crown-band, one hand raised
  I.c7QueenStand = function () {
    return inkWrap('0 0 160 220', brush('M80 26 ' + HEAD) + brush('M64 30 q-4 -16 16 -18 q18 2 14 22 q2 30 -2 40 q-6 -20 -28 -44z', 0.9) +
      brush('M66 66 q14 -8 28 0 l20 150 h-68z', 0.55) + dry('M66 70 L46 104', 5, 0.9) + dry('M94 70 L104 104', 5, 0.9) +
      dry('M70 22 l3 -7 l4 5 l4 -7 l4 5 l3 -6', 2.2, 1, SUN));
  };
  // Varek at the gate, 160 x 220. v 'bow': bent at the waist, head low | 'walk': walking away right, a small bag on his back
  I.c7Varek = function (v) {
    if (v === 'walk') return inkWrap('0 0 160 220', brush('M80 30 ' + HEAD) + brush('M66 70 q16 -8 30 0 l-2 70 h-26z') + brush('M56 74 q-8 6 -6 30 q12 6 20 -2 l0 -26z', 0.75) +
      dry('M70 72 q-14 -6 -10 -2', 3) + dry('M72 140 L60 200 M88 140 L104 198', 8, 0.95) + dry('M94 82 L110 120', 6, 0.9) + dry('M62 76 L56 58', 2.4, 0.8));
    return inkWrap('0 0 160 220', '<g transform="rotate(38 80 150)">' + brush('M80 40 ' + HEAD) + brush('M66 80 q16 -8 30 0 l-2 66 h-26z') + dry('M70 86 L60 130 M94 86 L104 128', 6, 0.9) + '</g>' +
      brush('M84 144 q-30 10 -50 60 h60z', 0.45) + dry('M76 150 L70 210 M92 150 L100 210', 8, 0.95));
  };
  // Lila dancing, 160 x 200, two drawings (a / b): arms up, skirt swung, a ribbon trailing
  I.c7Lila = function (v) {
    var b = v === 'b';
    return inkWrap('0 0 160 200', brush('M80 20 ' + HEAD) + brush('M64 22 a7 7 0 1 0 1 0z M96 22 a7 7 0 1 0 1 0z', 0.95) +
      brush('M68 60 q12 -6 24 0 l2 40 h-28z') + brush(b ? 'M64 100 L30 150 L120 140 L96 100z' : 'M64 100 L40 146 L132 152 L96 100z', 0.7) +
      dry(b ? 'M70 64 L40 30 M90 64 L124 44' : 'M70 64 L36 50 M90 64 L118 24', 5, 0.95) + dry('M72 146 L66 190 M88 146 L98 188', 6, 0.95) +
      dry(b ? 'M124 44 q20 30 0 60 q-20 30 10 70' : 'M118 24 q30 20 14 60 q-14 40 20 76', 3, 0.8, SUN));
  };
  // The windowsill, 300 x 160: a paper lantern (lit, warm) and a thin crown-band side by side on the same sill
  I.c7Sill = function () {
    return inkWrap('0 0 300 160', brush('M0 128 H300 V146 H0z', 0.85) + dry('M10 152 H290', 4, 0.5) +
      '<ellipse cx="96" cy="84" rx="40" ry="34" fill="' + SUN + '" opacity=".35"/>' + brush('M70 56 q26 -10 52 0 q12 28 0 56 q-26 10 -52 0 q-12 -28 0 -56z', 0.22) +
      dry('M70 56 q26 -10 52 0 q12 28 0 56 q-26 10 -52 0 q-12 -28 0 -56z', 3.4, 0.9) + dry('M84 52 v62 M108 52 v62', 2, 0.6) + dry('M88 46 h16 M88 122 h16', 5, 0.95) + dry('M96 46 v-30', 2, 0.7) +
      dry('M172 124 q36 -14 72 0', 4, 0.95) + dry('M176 120 l6 -12 l6 9 l7 -14 l7 14 l6 -9 l6 12', 2.6, 0.95) + dry('M206 104 l2 -4', 3, 1, SUN));
  };
})(typeof window !== 'undefined' ? window : globalThis);
