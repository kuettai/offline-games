// Pip Ember & Ribbon art: chapter 3 cut-scene art (A.cut.c3*) and one fx (drips). c3Meeting is ported from the owner-seen
// look mock (look/src/ch3-anime.js with the RPG 2 backdrops of look/src/rpg2-bg.js): the dawn beach, the soaked
// stranger, the "!" pop, the sakuga burst, the sword, the sound word, the coast road with the Bellmarch milestone.
// c3Moss and c3Grell (new): the bandit camp, Big Moss's eyes, the night roofs, the moon, the crossbow bolt.
// Palette (closed): kit colours + LOOK.X (dawn / dusk bands, sea, glow, gold, leaf, parchment) + 1 scene colour: wet sand
// #d9b88a; accent: ember #ff7a3c (Soren's hand, the burst centre, the dip). Drips are pure functions of t.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line, rect = K.rect;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.cut = A.cut || {};
  var C = A.cut, X = A.X, T = A.paint, EMB = '#ff7a3c', WET = '#d9b88a';
  var DAWN = ['#fbe3c4', '#f8cfb0', '#f0b8ae', '#d9a9bd'], NIGHT = ['#6d5f8e', '#5a4d7c', '#483d69', '#352d52'];
  var CUT = root.RPGCut || { rnd: function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, fx: {} };
  function bare(svg) { return svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''); }
  function sea(w, y0, y1, gx) {
    var s = '<rect x="-10" y="' + y0 + '" width="' + (w + 20) + '" height="' + (y1 - y0) + '" fill="' + X.sea + '"/><rect x="-10" y="' + (y0 + (y1 - y0) * 0.55) + '" width="' + (w + 20) + '" height="' + (y1 - y0) + '" fill="' + X.sea2 + '"/>';
    for (var i = 0; i < 7; i++) s += '<path d="M' + (gx - 35 + (i % 2) * 8) + ' ' + (y0 + 10 + i * (y1 - y0) / 8).toFixed(0) + ' h' + (70 - i * 6) + '" stroke="#ffd08a" stroke-width="' + (3 - i * 0.25).toFixed(2) + '" stroke-linecap="round" opacity="' + (0.95 - i * 0.1).toFixed(2) + '"/>';
    return s;
  }
  // ---- c3Meeting ----
  C.c3Beach = function () {   // world 560 x 900: dawn sky, the sun half in the sea, the far ruin, wet sand, dry sand
    var s = T.sky(560, 340, DAWN) + T.sun(150, 336, 40) + T.ruin(470, 334, 1.2) + sea(560, 330, 520, 150) +
      sh('M-10 500 Q140 480 280 510 T570 500 V900 H-10z', WET, { ex: 0 }) +
      sh('M-10 620 Q160 590 300 620 T570 600 V900 H-10z', P.sand, { ex: 0, tex: 'd', band: [-10, 760, 580, 140] }) +
      line('M-10 512 Q140 492 280 522 T570 512', 3.4, '#fff3e2') + circ(120, 720, 7, P.pink, { ex: 1, w: 2 }) + circ(470, 780, 6, P.white, { ex: 1, w: 2 });
    return K.wrap('0 0 560 900', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c3Lying = function () {   // 200 x 120: Soren face down on the wet sand, cloak spread, sword beside him
    return K.wrap('0 0 200 120', '<ellipse cx="100" cy="96" rx="96" ry="14" fill="' + P.sky + '" opacity=".55"/>' +
      tube('M150 108 L196 92', P.stone2, 5) + sh('M144 104 h10 v10 h-10z', P.lemon, { ex: 1 }) +
      '<g transform="translate(20 100) rotate(-90) scale(.72)">' + bare(A.walk.soren('right')) + '</g>' + line('M60 66 q-2 8 0 12 M96 60 q2 8 0 12', 2, P.sky));
  };
  C.c3Bang = function (v) {   // 80 x 90: the "!" pop over Lila
    return K.wrap('0 0 80 90', sh('M30 6 h22 l-4 50 h-14z', P.lemon, { ex: 3 }) + circ(41, 74, 9, P.lemon, { ex: 3 }) + (v === 'b' ? line('M10 20 l10 6 M70 20 l-10 6 M8 46 h10 M62 46 h10', 3) : ''));
  };
  C.c3Burst = function (v) {   // 390 x 693 sakuga backdrop: gold and parchment wedges on rose, ember at the stop point
    var cx = 236, cy = 375, s = '<rect width="390" height="693" fill="' + X.dusk2 + '"/>', n = 16, a0 = v === 'b' ? 0.1 : 0;
    for (var i = 0; i < n; i++) { var a = a0 + i * 6.2832 / n, b = a + 0.16;
      s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * 900).toFixed(0) + ' ' + (cy + Math.sin(a) * 900).toFixed(0) + ' L' + (cx + Math.cos(b) * 900).toFixed(0) + ' ' + (cy + Math.sin(b) * 900).toFixed(0) + 'z" fill="' + (i % 2 ? P.lemon : X.parch) + '"/>'; }
    return K.wrap('0 0 390 693', s + '<circle cx="' + cx + '" cy="' + cy + '" r="60" fill="' + X.glow + '" opacity=".6"/>' + circ(cx, cy, 30, EMB, { ex: 0, w: 2 }), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c3Sword = function () {   // 220 x 40, the blade lies along +x from the hilt at (20, 20)
    return K.wrap('0 0 220 40', sh('M30 14 L206 17 L218 20 L206 23 L30 26z', '#f1f4f7', { ex: 2, tex: 'h', band: [30, 20, 190, 6] }) +
      sh('M24 4 h8 v32 h-8z', P.lemon, { ex: 2 }) + tube('M4 20 H24', P.violet, 7) + circ(14, 20, 8, EMB, { ex: 0, w: 2 }));
  };
  C.c3Whoa = function (v) {   // the sound word, 240 x 90, two drawings that swap on twos
    var t = function (dx, dy, f) { return '<text x="' + (10 + dx) + '" y="' + (66 + dy) + '" font-family="system-ui,sans-serif" font-weight="900" font-size="58" letter-spacing="' + (v === 'b' ? 4 : 1) + '" fill="' + f + '" stroke="' + N + '" stroke-width="5" stroke-linejoin="round" paint-order="stroke">WHOA!</text>'; };
    return K.wrap('0 0 240 90', t(5, 5, N) + t(0, 0, '#fff'));
  };
  C.c3Road = function () {   // 780 x 693 (scrolls): the coast road at evening, the Bellmarch milestone
    var s = T.sky(780, 300) + T.sun(640, 296, 36) + T.ruin(150, 298, 1.1) + sea(780, 290, 470, 640) +
      sh('M-10 430 Q200 390 400 420 T790 400 V693 H-10z', P.lime, { ex: 0, tex: 'h', band: [-10, 640, 800, 60] }) +
      sh('M-10 520 Q200 500 400 515 T790 505 V600 Q400 610 -10 600z', P.sand, { ex: 0 }) + line('M-10 560 Q400 565 790 552', 2, P.sand2) +
      sh('M396 520 V430 q0 -14 24 -14 q24 0 24 14 V520z', P.stone, { ex: 1, tex: 'h', band: [430, 410, 20, 120] }) +
      sh('M372 396 h96 l12 14 l-12 14 h-96 l-6 -14z', '#c98a4e', { ex: 1 }) +
      '<text x="420" y="416" text-anchor="middle" font-family="ui-serif,Georgia,serif" font-weight="700" font-size="16" letter-spacing="1" fill="#fff3dc">BELLMARCH</text>' +
      line('M406 448 h28 M406 460 h28', 1.4) + circ(722, 404, 40, X.leaf, { ex: 1 }) + circ(764, 420, 28, X.leaf, { ex: 1 });
    return K.wrap('0 0 780 693', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c3Bar = function () { return K.wrap('0 0 390 140', '<rect width="390" height="140" fill="' + N + '"/>' + line('M0 2 H390', 3, EMB), 'aria-hidden="true" preserveAspectRatio="none"'); };
  // drips: water falling off the stranger, pure functions of age (world px)
  CUT.fx.drips = function (g, e, t, c, S) {
    g.fillStyle = '#fff'; g.strokeStyle = N; g.lineWidth = 1.6;
    for (var i = 0; i < e.n; i++) {
      var age = (t - e.from + CUT.rnd(i) * 1.2) % 1.2, x = e.x + CUT.rnd(i + 9) * e.w, y = e.y + age * age * 60;
      var px = (x - c[1]) * c[3] + S.w / 2, py = (y - c[2]) * c[3] + S.h / 2;
      g.globalAlpha = 1 - age / 1.2; g.beginPath(); g.ellipse(px, py, 2.6, 3.6, 0, 0, 6.2832); g.fill(); g.stroke();
    }
  };
  // ---- c3Moss ----
  C.c3MossCamp = function () {   // world 390 x 900: dusk, the woods, tents, the camp fire
    var s = T.sky(390, 420) + T.sun(300, 400, 26) + T.hills(390, 430, X.leaf, 40) + '<rect y="560" width="390" height="340" fill="' + P.sand2 + '"/>';
    [[60, 620], [330, 640]].forEach(function (t) { s += sh('M' + (t[0] - 60) + ' ' + t[1] + ' L' + t[0] + ' ' + (t[1] - 90) + ' L' + (t[0] + 60) + ' ' + t[1] + 'z', P.sand, { ex: 0, w: 1.6 }) + sh('M' + (t[0] - 12) + ' ' + t[1] + ' L' + t[0] + ' ' + (t[1] - 40) + ' L' + (t[0] + 12) + ' ' + t[1] + 'z', N, { ex: 0 }); });
    s += '<circle cx="195" cy="700" r="60" fill="' + X.glow + '" opacity=".4"/>' + sh('M180 712 Q195 650 210 712z', EMB, { ex: 0, w: 1.6 }) + line('M170 716 l50 -6 M172 708 l46 8', 4, '#c98a52');
    return K.wrap('0 0 390 900', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c3MossEyes = function (v) {   // 220 x 200 over foe.c3_moss: two eyes opening under the moss brow
    var h = v === 'b' ? 5 : 1.5;
    return K.wrap('0 0 220 200', '<ellipse cx="98" cy="38" rx="6" ry="' + h + '" fill="' + P.lemon + '" stroke="' + N + '" stroke-width="2"/><ellipse cx="122" cy="38" rx="6" ry="' + h + '" fill="' + P.lemon + '" stroke="' + N + '" stroke-width="2"/>');
  };
  // ---- c3Grell ----
  C.c3Roofs = function () {   // world 390 x 900: night sky, the moon, the city roofs, lit windows
    var s = T.sky(390, 500, NIGHT) + circ(300, 160, 40, '#f6ecd8', { ex: 0, w: 1.6 }) + '<circle cx="300" cy="160" r="80" fill="#f6ecd8" opacity=".15"/>';
    for (var i = 0; i < 6; i++) { var x = i * 70 - 20, top = 560 + (i % 2) * 40;
      s += sh('M' + x + ' 900 V' + top + ' L' + (x + 35) + ' ' + (top - 50) + ' L' + (x + 70) + ' ' + top + ' V900z', NIGHT[3], { ex: 0, w: 1.4 }) + rect(x + 26, top + 30, 16, 16, X.glow, { ex: 0, w: 1 }); }
    return K.wrap('0 0 390 900', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.c3Bolt = function () {   // 160 x 20: a crossbow bolt, point to the right
    return K.wrap('0 0 160 20', tube('M6 10 H140', '#c98a52', 4) + sh('M140 4 L158 10 L140 16z', '#9aa3c7', { ex: 1, w: 1.6 }) + sh('M4 4 l10 6 l-10 6z', P.white, { ex: 0, w: 1.4 }));
  };
  void rect;
})(typeof window !== 'undefined' ? window : globalThis);
