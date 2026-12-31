// Pip Ember & Ribbon art: cut-scene art (A.cut.*, A.ink.*) and the two fx the ch1 scenes use (ink: strokes paint along
// their points, washes bloom; sparks: ember flecks rise). From the look mock (look/src/ch1-ink.js, stand-ins.js ink
// figures, owner-seen 2026-12-31), plus the Chain Hound reveal's art. The fx register on RPGCut.fx when the player is
// loaded (it must load first); fx are pure functions of t. Palette (closed): parchment #f6e6cf, plum-brown ink (kit N
// once the theme hook lands, ENGINE-NEEDS art 1), ONE accent: ember #ff7a3c. RPGCut.artRoot = RPGRibbonArt.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line;
  var N = root.RPGCutInk || '#3d2233';
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.cut = A.cut || {}; A.ink = A.ink || {};
  var C = A.cut, EMB = '#ff7a3c', PAPER = '#f6e6cf';
  var CUT = root.RPGCut || { rnd: function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, fx: {} };
  var rnd = CUT.rnd, FX = CUT.fx;
  if (root.RPGCut) root.RPGCut.artRoot = A;
  var F = function (f) { return f / 24; }; void F;
  // ---- ink-wash figures (ch 1): wet navy brush shapes, no kit outline. One filled path + a few dry strokes ----
  var PAPER = '#f6e6cf';
  function inkWrap(vb, s) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + vb + '" aria-hidden="true">' + s + '</svg>'; }
  function brush(d, a) { return '<path d="' + d + '" fill="' + N + '" opacity="' + (a || 0.92) + '"/>'; }
  function dry(d, w, a) { return '<path d="' + d + '" fill="none" stroke="' + N + '" stroke-width="' + (w || 3) + '" stroke-linecap="round" opacity="' + (a || 0.85) + '"/>'; }
  var INKHEAD = 'c12 0 17 10 15 22 c-2 10 -8 15 -15 15 c-8 0 -14 -6 -15 -15 c-1 -12 4 -22 15 -22z';
  // The Queen asleep: 300 x 140, lying on a long bed, a crown-band on her pillow side
  A.ink.queen = function () {
    return inkWrap('0 0 300 140', brush('M10 104 H290 V118 H10z', 0.8) + dry('M20 118 V140 M280 118 V140', 6) +
      brush('M40 96 q-6 -20 10 -24 q30 -4 60 2 q60 6 150 2 q24 2 26 20z', 0.28) +
      brush('M62 76 c0 -10 8 -16 18 -16 c10 0 16 8 16 16 c0 8 -6 14 -16 14 c-10 0 -18 -6 -18 -14z') +
      brush('M56 72 q-10 -14 6 -20 q14 -4 22 6 q-14 0 -28 14z', 0.95) +
      dry('M100 80 q60 -10 150 6', 3, 0.6) + dry('M74 74 q4 2 8 0', 2, 1) + dry('M68 60 l3 -7 l4 5 l4 -7 l4 5 l3 -6', 2.2, 1));
  };
  // Varek on the tall throne, one arm out, pointing left (traitor!): 200 x 300
  A.ink.varek = function (v) {
    var arm = v === 'point' ? dry('M84 128 L22 104', 9, 0.95) + dry('M22 104 l-12 -4', 4, 0.95) : dry('M80 130 L60 190', 9, 0.95);
    return inkWrap('0 0 200 300', brush('M40 300 V60 q0 -30 20 -50 l10 30 l10 -36 l20 40 l20 -40 l10 36 l10 -30 q20 20 20 50 V300z', 0.26) +
      brush('M85 70 ' + INKHEAD) + brush('M84 70 l2 -16 l7 8 l7 -12 l7 12 l7 -8 l2 16z') +
      brush('M70 116 q30 -12 60 0 l14 90 h-30 l-4 60 h-40 l-4 -60 h-30z') + arm + dry('M120 130 L140 190', 9, 0.95) + dry('M60 300 V230 M140 300 V230', 6));
  };
  // Soren running right (2 drawings, a / b), cloak flying: 160 x 200, feet near y 196
  A.ink.sorenRun = function (v) {
    var b = v === 'b';
    return inkWrap('0 0 160 200', brush('M80 14 ' + INKHEAD) + brush('M66 22 q6 -14 26 -12 q10 4 12 16 q-14 -6 -38 -4z', 0.95) +
      brush('M66 58 q18 -6 32 2 l-4 66 h-26z') + brush('M68 62 q-40 ' + (b ? '0' : '10') + ' -64 ' + (b ? '-6' : '12') + ' q20 26 54 34z', 0.5) +
      dry(b ? 'M74 124 L60 160 L36 172 M88 124 L108 156 L120 194' : 'M74 124 L98 158 L92 194 M88 124 L70 160 L48 166', 9, 0.95) +
      dry(b ? 'M92 70 L120 92' : 'M92 70 L112 50', 7, 0.95) + dry('M70 66 L60 30', 4, 0.85));
  };
  // Soren falling, turned over, cloak up: 160 x 200
  A.ink.sorenFall = function () {
    return inkWrap('0 0 160 200', '<g transform="rotate(150 80 100)">' + brush('M80 14 ' + INKHEAD) + brush('M66 58 q18 -6 32 2 l-4 66 h-26z') +
      dry('M74 124 L66 176 M88 124 L104 172', 9, 0.95) + dry('M70 70 L40 100 M94 70 L124 96', 7, 0.95) + '</g>' +
      brush('M60 120 q-30 30 -40 76 q30 -20 70 -40z', 0.45));
  };
  // His left hand under water, open: 180 x 180 (the ember cracks are painted on top by the ink fx)
  A.ink.hand = function () {
    return inkWrap('0 0 180 180', brush('M70 180 q-6 -50 6 -80 q-14 -28 -6 -40 q8 -2 16 30 q0 -50 8 -54 q10 0 10 50 q4 -54 14 -54 q10 2 6 56 q8 -40 16 -38 q8 4 -2 50 q16 -20 24 -14 q4 8 -18 40 q-12 24 -20 54z', 0.88) +
      '<path d="M84 128 l10 -14 l6 10 l12 -18" fill="none" stroke="' + PAPER + '" stroke-width="2" opacity=".6"/>');
  };

  C.inkPaper = function () {
    var s = '<rect width="390" height="693" fill="' + PAPER + '"/>';
    for (var i = 0; i < 30; i++) s += '<path d="M' + (rnd(i) * 390).toFixed(0) + ' ' + (rnd(i + 40) * 693).toFixed(0) + ' q12 ' + (rnd(i + 9) * 8 - 4).toFixed(1) + ' 30 2" stroke="#e6cfae" stroke-width="1.2" fill="none"/>';
    return root.RPGArt.wrap('0 0 390 693', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  function plank(x0, x1) {   // a rope bridge half, ink, 0..200 wide box
    var s = '<path d="M' + x0 + ' 20 Q' + (x0 + x1) / 2 + ' 34 ' + x1 + ' 24" stroke="' + N + '" stroke-width="7" fill="none" stroke-linecap="round" opacity=".9"/>';
    for (var x = x0 + 6; x < x1; x += 14) s += '<path d="M' + x + ' 26 l2 14" stroke="' + N + '" stroke-width="6" stroke-linecap="round" opacity=".85"/>';
    return s + '<path d="M' + x0 + ' 0 Q' + (x0 + x1) / 2 + ' 14 ' + x1 + ' 4" stroke="' + N + '" stroke-width="2.4" fill="none" opacity=".8"/>';
  }
  C.bridgeL = function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60" aria-hidden="true">' + plank(0, 196) + '</svg>'; };
  C.bridgeR = function () { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 60" aria-hidden="true">' + plank(4, 200) + '</svg>'; };

  // ---- the ink fx (from the skill's ink-wash example): strokes paint along their points; washes bloom ----
  function ring(cx, cy, r, n, a0, a1, sy) { var p = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; p.push([cx + Math.cos(a) * r * (1 + (rnd(i + cx) - 0.5) * 0.06), cy + Math.sin(a) * r * (sy || 1)]); } return p; }
  function wave(x0, x1, y, amp, n, ph) { var p = []; for (var i = 0; i <= n; i++) p.push([x0 + (x1 - x0) * i / n, y + Math.sin(i * 1.3 + ph) * amp]); return p; }
  function stroke(g, e, u, c, S) {
    var pts = e.d, n = pts.length - 1, m = u * n;
    g.strokeStyle = e.col || N; g.globalAlpha = e.a || 1; g.lineCap = 'round';
    for (var i = 0; i < Math.min(n, Math.ceil(m)); i++) {
      var f = Math.min(1, m - i), a = pts[i], b = pts[i + 1], q = (i + 0.5) / n;
      var x0 = (a[0] - c[1]) * c[3] + S.w / 2, y0 = (a[1] - c[2]) * c[3] + S.h / 2;
      var x1 = (a[0] + (b[0] - a[0]) * f - c[1]) * c[3] + S.w / 2, y1 = (a[1] + (b[1] - a[1]) * f - c[2]) * c[3] + S.h / 2;
      g.lineWidth = Math.max(0.8, e.w * Math.pow(Math.sin(Math.PI * Math.min(0.98, Math.max(0.04, q))), 0.5) * (rnd(i + e.at * 10) > 0.9 ? 0.45 : 1) * c[3]);
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
    }
  }
  function wash(g, e, u, c, S, t) {   // a bloom; pulse: the glow breathes (a pure function of t)
    var cx = (e.x - c[1]) * c[3] + S.w / 2, cy = (e.y - c[2]) * c[3] + S.h / 2, r = e.r * c[3] * (0.3 + 0.7 * Math.sqrt(u));
    var p = e.pulse ? 0.7 + 0.3 * Math.sin((t - e.at) * e.pulse) : 1;
    g.fillStyle = e.col || N; g.globalAlpha = (e.a || 0.12) * (1.4 - 0.4 * u) * p;
    g.beginPath();
    for (var i = 0; i <= 28; i++) { var a = i / 28 * 6.2832, rr = r * p * (0.86 + rnd(i + e.x) * 0.24) * (e.sq ? (Math.abs(Math.sin(a)) * (1 - e.sq) + e.sq) : 1); g.lineTo(cx + Math.cos(a) * rr * (e.sx || 1), cy + Math.sin(a) * rr); }
    g.fill();
  }
  FX.ink = function (g, e, t, c, S) {
    (e.marks || []).forEach(function (m) {
      var u = Math.max(0, Math.min(1, (t - m.at) / m.dur));
      if (u <= 0) return;
      g.save(); if (m.d) stroke(g, m, u, c, S); else wash(g, m, u, c, S, t); g.restore();
    });
  };
  // sparks: small ember flecks rising from the hand, pure functions of age
  FX.sparks = function (g, e, t, c, S) {
    g.fillStyle = EMB;
    for (var i = 0; i < e.n; i++) {
      var born = e.from + rnd(i) * (e.to - e.from - 0.6), age = t - born;
      if (age < 0 || age > 1.6) continue;
      var x = e.x + (rnd(i + 30) - 0.5) * 70 + Math.sin(age * 3 + i) * 6, y = e.y - age * 80;
      g.globalAlpha = 0.9 * (1 - age / 1.6);
      g.beginPath(); g.arc((x - c[1]) * c[3] + S.w / 2, (y - c[2]) * c[3] + S.h / 2, 2.2 + rnd(i + 7) * 2, 0, 6.2832); g.fill();
    }
  };

  // ---- the Chain Hound reveal (c1Hound) ----
  var X = A.X || { dusk1: '#f6c9a0', dusk2: '#eea48f', dusk3: '#c98aa6', dusk4: '#8e78ad', glow: '#ffb46b' };
  C.duskGorge = function () {   // 390 x 1100: dusk bands at the top, cliffs both sides, the gorge mist low
    var s = '<rect width="390" height="1100" fill="' + X.dusk4 + '"/>';
    [[X.dusk3, 420], [X.dusk2, 300], [X.dusk1, 200]].forEach(function (b) { s += '<path d="M-10 ' + b[1] + ' Q100 ' + (b[1] - 8) + ' 195 ' + b[1] + ' T400 ' + b[1] + ' V0 H-10z" fill="' + b[0] + '"/>'; });
    s += circ(195, 560, 40, '#ffd08a', { ex: 0, w: 1.4 }) + '<circle cx="195" cy="560" r="90" fill="' + X.glow + '" opacity=".25"/>';
    s += sh('M-10 520 L70 470 L110 600 L90 1110 H-10z', P.stone2, { ex: 0, w: 1.6 }) + sh('M400 500 L320 460 L280 620 L300 1110 H400z', P.stone2, { ex: 0, w: 1.6 });
    return K.wrap('0 0 390 1100', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.ropeBridge = function () {   // 390 x 120: the rope bridge side-on
    var s = line('M0 40 Q195 78 390 40', 6) + line('M0 8 Q195 46 390 8', 2.4);
    for (var x = 10; x < 390; x += 18) { var y = 40 + Math.sin(x / 390 * Math.PI) * 38; s += line('M' + x + ' ' + (y - 2) + ' v12', 5, P.sand2); }
    return K.wrap('0 0 390 120', s);
  };
  C.houndEyes = function (v) {   // the Hound's two ember eyes, placed over foe.c1_hound (viewBox 0 0 220 200)
    var r = v === 'flash' ? 9 : 5;
    return K.wrap('0 0 220 200', '<circle cx="38" cy="67" r="' + r * 2.4 + '" fill="' + X.glow + '" opacity=".5"/><circle cx="66" cy="67" r="' + r * 2.4 + '" fill="' + X.glow + '" opacity=".5"/>' +
      circ(38, 67, r, EMB, { ex: 0, w: 1.4 }) + circ(66, 67, r, EMB, { ex: 0, w: 1.4 }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
