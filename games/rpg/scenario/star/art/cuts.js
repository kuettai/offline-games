// Pip Star Crew art for cut-scenes (ui/cut-player.js; scene data in scenario/star/cuts/*.js). RPGStarArt.cut[id](variant).
// Built with RPGArt like the rest of the art; heroes, faces, foes and bosses are reused by id from the other art files.
// Palettes (closed, per scene): Golem hall navy + #2c2870 + violet, peri, lemon, pink, lime. Paper theatre navy, cream,
// lemon, pink, orange, black cut-outs. Ink wash rice paper #fbf3e0, navy ink, peri wash, one pink leaf. Dust Queen cave
// navy + #3b2a6e, violet, sand, lemon (her crown is the practical light), dip lemon. Salt Wyrm keel #4b3f63, salt white,
// aqua, lemon eyes, dip aqua. Manga bursts white paper + each hero's colour + the element's colour. Light mode only.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var C = A.cut = A.cut || {}, HALL = '#2c2870';
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   // = RPGCut.rnd
  function word(text, w, h, size, fill, tilt) {   // a drawn sound word: navy drop, colour, white top
    var t = function (dx, dy, f) { return '<text x="' + (8 + dx) + '" y="' + (h * 0.72 + dy) + '" textLength="' + (w - 24) + '" lengthAdjust="spacingAndGlyphs" font-family="system-ui,sans-serif" font-weight="900"' + (tilt ? ' font-style="italic"' : '') + ' font-size="' + size + '" fill="' + f + '" stroke="' + N + '" stroke-width="6" stroke-linejoin="round" paint-order="stroke">' + text + '</text>'; };
    return K.wrap('0 0 ' + w + ' ' + h, t(7, 7, N) + t(3, 3, fill) + t(0, 0, '#fff'));
  }
  function bar(col) { return K.wrap('0 0 390 140', '<rect width="390" height="140" fill="' + N + '"/>' + line('M0 2 H390', 3, col), 'aria-hidden="true" preserveAspectRatio="none"'); }
  function burst(cx, cy, n, back, wedge, v, hub) {   // a sakuga backdrop, 390 x 693: wedges round a hit point, two drawings
    var s = '<rect width="390" height="693" fill="' + back + '"/>', a0 = v === 'b' ? 0.11 : 0;
    for (var i = 0; i < n; i++) {
      var a = a0 + i * 6.2832 / n, b = a + 0.16;
      s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * 900).toFixed(0) + ' ' + (cy + Math.sin(a) * 900).toFixed(0) +
        ' L' + (cx + Math.cos(b) * 900).toFixed(0) + ' ' + (cy + Math.sin(b) * 900).toFixed(0) + 'z" fill="' + wedge + '" stroke="' + N + '" stroke-width="2"/>';
    }
    return K.wrap('0 0 390 693', s + (hub ? circ(cx, cy, 34, hub, { ex: 0, w: 3 }) : ''), 'aria-hidden="true" preserveAspectRatio="none"');
  }

  // ---- chapter 1: the Pump Golem wakes (anime) ----
  C.hall = function () {   // world 560 x 1300, dark, one practical light (the lamp) in lemon
    var s = '<rect width="560" height="1300" fill="' + N + '"/>';
    for (var x = 60; x < 560; x += 130) s += rect(x, 0, 74, 1240, HALL, { ex: 0, w: 2 });
    s += '<path d="M280 330 L110 1240 H450z" fill="' + P.lemon + '" opacity=".12"/>';
    s += tube('M0 380 H560', P.peri, 16) + tube('M0 700 H200 Q230 700 230 670 V0', P.violet, 12) + tube('M560 560 H470 V0', P.peri, 12) +
      tube('M40 0 V1240', P.violet, 12) + tube('M520 1240 V820 Q520 790 490 790 H420', P.peri, 10);
    [[230, 500], [470, 260], [40, 900]].forEach(function (v) { s += circ(v[0], v[1], 12, P.peri, { ex: 2 }) + line('M' + (v[0] - 8) + ' ' + v[1] + ' h16 M' + v[0] + ' ' + (v[1] - 8) + ' v16', 2.2); });
    s += line('M30 1236 q20 -40 0 -80 q-18 -36 6 -70 M62 1236 q30 -30 22 -64 M500 1236 q-26 -40 -6 -86 q16 -30 -4 -60 M230 380 q14 -26 -4 -50', 3.4, P.lime);
    s += rect(-4, 1236, 568, 70, HALL, { ex: 0 }) + line('M0 1236 H560', 3) + line('M60 1262 h80 M210 1272 h120 M400 1260 h90', 2.2, P.peri);
    return K.wrap('0 0 560 1300', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.lamp = function () {   // 60 x 120, hangs from (30, 0)
    return K.wrap('0 0 60 120', line('M30 0 V62', 2.6) + sh('M8 92 Q8 62 30 62 Q52 62 52 92z', P.lemon, { ex: 3, tex: 'h', band: [38, 60, 16, 34] }) +
      circ(30, 98, 8, P.white, { ex: 0, w: 2.2 }));
  };
  C.eyes = function (v) {   // over the Golem body, same viewBox: visors lit pink
    var s = sh('M64 64 h28 v12 h-28z', P.pink, { ex: 0, w: 2.2 }) + sh('M108 64 h28 v12 h-28z', P.pink, { ex: 0, w: 2.2 }) +
      sh('M72 67 h12 v6 h-12z', P.white, { ex: 0, w: 1.4 }) + sh('M116 67 h12 v6 h-12z', P.white, { ex: 0, w: 1.4 });
    if (v === 'flash') s = circ(78, 70, 24, P.white, { ex: 0, w: 2.6 }) + circ(122, 70, 24, P.white, { ex: 0, w: 2.6 }) + s +
      line('M78 38 v-14 M122 38 v-14 M46 70 h-14 M154 70 h14 M56 48 l-10 -10 M144 48 l10 -10', 3, P.lemon);
    return K.wrap('0 -10 210 210', s);
  };
  C.burst = function (v) { return burst(90, 470, 14, P.violet, P.peri, v, P.pink); };   // round the valve's hit point
  C.hiss = function (v) {   // the sound word, 210 x 90, two drawings that swap on twos
    var t = function (dx, dy, f) { return '<text x="' + (8 + dx) + '" y="' + (66 + dy) + '" font-family="system-ui,sans-serif" font-weight="900" font-size="60" letter-spacing="' + (v === 'b' ? 4 : 1) + '" fill="' + f + '" stroke="' + N + '" stroke-width="5" stroke-linejoin="round" paint-order="stroke">HSSS!</text>'; };
    return K.wrap('0 0 210 90', t(5, 5, N) + t(0, 0, P.white));
  };
  C.bar = function () { return bar(P.pink); };   // the letterbox bar that holds the line, 390 x 140

  // ---- chapter 1: the goggles, a paper-theatre flashback (stop-motion) ----
  C.ptStage = function (v) {   // 390 x 693: curtains, valance, the lit screen
    var r = v === 'b' ? 150 : 160, s = '<rect width="390" height="693" fill="' + N + '"/>' +
      rect(28, 92, 334, 470, P.cream, { ex: 0, w: 3 }) + '<circle cx="195" cy="330" r="' + r + '" fill="' + P.lemon + '" opacity=".55"/>' +
      '<circle cx="195" cy="330" r="' + (r - 60) + '" fill="' + P.lemon + '" opacity=".5"/>';
    var cur = function (x, d) { return sh('M' + x + ' 60 h' + 70 * d + ' q' + -26 * d + ' 140 ' + -10 * d + ' 260 q' + 20 * d + ' 120 ' + -36 * d + ' 250 h' + -24 * d + 'z', P.pink, { ex: 3, tex: 'h', band: [d > 0 ? x : x - 70, 60, 20, 520] }); };
    s += cur(0, 1) + cur(390, -1);
    var val = 'M0 40 H390 V86';
    for (var i = 0; i < 6; i++) val += ' q-' + 16 + ' 22 -32.5 0 q-16 22 -32.5 0';
    s += sh(val + 'z', P.lemon, { ex: 3 }) + rect(0, 0, 390, 42, P.orange, { ex: 0, w: 3 });
    return K.wrap('0 0 390 693', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.ptBoard = function () {   // the stage front, 390 x 140, hides the rod ends
    return K.wrap('0 0 390 140', rect(0, 0, 390, 140, N, { ex: 0 }) + line('M0 3 H390', 4, P.orange) + line('M14 18 H376', 2, P.orange), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.ptSun = function () {   // 60 x 460: orange cut paper sun on a rod
    return K.wrap('0 0 60 460', line('M30 50 V460', 3) + circ(30, 30, 26, P.orange, { ex: 3, tex: 'h', band: [40, 4, 20, 54] }) + line('M30 -4 v-8 M2 30 h-8 M58 30 h8', 3, P.orange));
  };
  C.ptDunes = function () {   // 760 x 160 black cut-out dunes with two rods
    return K.wrap('0 0 760 160', '<path d="M0 60 Q90 10 190 50 T380 40 T570 56 T760 30 V160 H0z" fill="#000"/>' + line('M200 120 V300 M560 120 V300', 3, '#000'));
  };
  C.ptJoss = function () {   // the surveyor (Kip's dad), side view walking right, with a hat and his rod, on a stick
    return K.wrap('-4 -6 98 130', line('M45 110 V330', 3) + K.sideBody(P.sand2, P.skin) + K.sideHead(P.stone2, P.skin) +
      sh('M24 12 h44 v-4 h-8 v-10 h-28 v10 h-8z', P.stone2, { ex: 0 }) + tube('M70 120 L82 30', P.sand, 4) + line('M14 120 l8 -30 M60 120 l-4 -30', 6));
  };
  C.ptKip = function () {   // young Kip from the front, on a stick, one arm up to wave
    return K.wrap('-4 -6 98 130', line('M45 110 V330', 3) + A.walk.kip('down').replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '') + tube('M70 58 L88 22', P.orange, 8));
  };

  // ---- chapter 3: the old drawing, an ink-wash memory ----
  C.inkPaper = function () {
    var s = '<rect width="390" height="693" fill="#fbf3e0"/>';
    for (var i = 0; i < 26; i++) s += '<path d="M' + (rnd(i) * 390).toFixed(0) + ' ' + (rnd(i + 40) * 693).toFixed(0) + ' q12 ' + (rnd(i + 9) * 8 - 4).toFixed(1) + ' 30 2" stroke="#e8d9b8" stroke-width="1.2" fill="none"/>';
    return K.wrap('0 0 390 693', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };

  // ---- chapter 2: the Dust Queen (anime) ----
  C.cave = function () {   // world 560 x 1100: a tall dark cave, stalactites, the nest high up with a humming root
    var s = '<rect width="560" height="1100" fill="' + N + '"/>', CV = '#3b2a6e';
    for (var x = -20; x < 580; x += 80) s += sh('M' + x + ' 0 L' + (x + 40) + ' ' + (150 + rnd(x) * 140).toFixed(0) + ' L' + (x + 80) + ' 0z', CV, { ex: 0, w: 2 });
    s += '<path d="M280 300 L80 1040 H480z" fill="' + P.lemon + '" opacity=".08"/>';
    s += sh('M120 470 Q280 360 440 470 Q400 520 280 520 Q160 520 120 470z', '#4a3380', { ex: 3, tex: 'd', band: [120, 470, 320, 60] });
    s += line('M280 520 Q300 640 270 760 Q250 860 290 1000', 6, P.lime) + line('M280 520 Q300 640 270 760 Q250 860 290 1000', 2, '#fff');
    for (var i = 0; i < 6; i++) s += circ(60 + i * 90, 1050 - rnd(i + 3) * 30, 70 + rnd(i) * 30, CV, { ex: 0, w: 2 });
    s += rect(-4, 1040, 568, 70, P.sand2, { ex: 0, tex: 'd2', band: [0, 1040, 560, 70] }) + line('M0 1040 H560', 3);
    return K.wrap('0 0 560 1100', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.queen = function (v) { return A.foe.queen({ flash: v === 'flash' }); };
  C.qwingL = function (v) { return A.foe.stormwing({ flash: v === 'flash' }); };
  C.qwingR = function (v) { return A.foe.veilwing({ flash: v === 'flash' }); };
  C.qburst = function (v) { return burst(195, 300, 16, P.violet, P.sand, v, P.lemon); };
  C.fwoom = function (v) { return word('FWOOM!', 250, 96, 64, v === 'b' ? P.sand : P.lemon, 1); };
  C.qbar = function () { return bar(P.lemon); };

  // ---- chapter 3: the Salt Wyrm (anime) ----
  C.keel = function () {   // world 560 x 1000: the inside of an old hull, ribs, a salt floor
    var s = '<rect width="560" height="1000" fill="#4b3f63"/>';
    for (var x = -40; x < 600; x += 90) s += line('M' + x + ' 0 Q' + (x + 50) + ' 360 ' + (x + 20) + ' 760', 12) + line('M' + x + ' 0 Q' + (x + 50) + ' 360 ' + (x + 20) + ' 760', 5, '#6d5d88');
    s += '<path d="M280 0 L60 820 H500z" fill="' + P.aqua + '" opacity=".07"/>';
    s += sh('M-10 760 Q280 700 570 760 V1010 H-10z', '#f4f1ea', { ex: 0, tex: 'd2', band: [0, 740, 560, 270] });
    for (var i = 0; i < 9; i++) s += sh('M' + (30 + i * 62) + ' ' + (790 + rnd(i) * 40).toFixed(0) + ' l10 -22 l10 22z', '#ffffff', { ex: 0, w: 2 });
    return K.wrap('0 0 560 1000', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  C.wyrm = function (v) { return A.foe.c3_wyrmhead({ flash: v === 'flash' }); };
  C.wtail = function (v) { return A.foe.c3_wyrmtail({ flash: v === 'flash' }); };
  C.wcrust = function (v) { return A.foe.c3_wyrmcrust({ flash: v === 'flash' }); };
  C.wmound = function () {   // the salt floor bulging before the head breaks out, 300 x 140
    return K.wrap('0 0 300 140', sh('M0 140 Q20 40 150 30 Q280 40 300 140z', '#f4f1ea', { ex: 3, tex: 'd2', band: [0, 30, 300, 110] }) + line('M110 60 l14 20 l-8 14 M190 56 l-10 24', 2.4));
  };
  C.wburst = function (v) { return burst(195, 360, 16, '#2b8f9a', P.aqua, v, '#fff'); };
  C.crash = function (v) { return word('KRA-SHH!', 280, 96, 58, v === 'b' ? P.aqua : P.lemon, 1); };
  C.wbar = function () { return bar(P.aqua); };

  // ---- combos: manga bursts (three slanted panels slam onto paper, then the sound word) ----
  function nest(svg, x, y, w, h) { return svg.replace('<svg ', '<svg x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" '); }
  function star(x, y, r, w) { return line('M' + (x - r) + ' ' + y + ' h' + 2 * r + ' M' + (x - r / 2) + ' ' + (y - r * 0.87) + ' l' + r + ' ' + r * 1.73 + ' M' + (x + r / 2) + ' ' + (y - r * 0.87) + ' l' + -r + ' ' + r * 1.73, w || 3, '#fff'); }
  function rays(cx, cy, n, col, seed) {
    var s = '';
    for (var i = 0; i < n; i++) { var a = i / n * 6.2832 + rnd(i + seed) * 0.2, b = a + 0.05 + rnd(i + seed + 7) * 0.05;
      s += '<path d="M' + cx + ' ' + cy + ' L' + (cx + Math.cos(a) * 600).toFixed(0) + ' ' + (cy + Math.sin(a) * 600).toFixed(0) + ' L' + (cx + Math.cos(b) * 600).toFixed(0) + ' ' + (cy + Math.sin(b) * 600).toFixed(0) + 'z" fill="' + col + '"/>'; }
    return s;
  }
  function panel(id, pts, inner) {
    var poly = 'M' + pts.join(' L') + 'z', off = pts.map(function (p) { var q = p.split(','); return (+q[0] + 6) + ',' + (+q[1] + 6); });
    return K.wrap('0 0 390 693', '<path d="M' + off.join(' L') + 'z" fill="' + N + '"/>' +
      '<clipPath id="' + id + '"><path d="' + poly + '"/></clipPath><g clip-path="url(#' + id + ')">' + inner + '</g>' +
      '<path d="' + poly + '" fill="none" stroke="' + N + '" stroke-width="5" stroke-linejoin="round"/>', 'aria-hidden="true" preserveAspectRatio="none"');
  }
  // What each tech looks like in a panel, aimed from (x, y) toward the panel's open side (d = 1 right, -1 left).
  function zig(x, y, d) { return 'M' + x + ' ' + y + ' l' + d * 40 + ' -30 l' + d * 20 + ' 30 l' + d * 50 + ' -40 l' + d * 20 + ' 34 l' + d * 70 + ' -50'; }
  function gustD(x, y, d) { return 'M' + x + ' ' + y + ' q' + d * 60 + ' -70 ' + d * 120 + ' -10 t' + d * 120 + ' -20'; }
  var EL = {
    frost: function (x, y, d) { var p = 'M' + x + ' ' + y + ' L' + (x + d * 240) + ' ' + (y - 60); return tube(p, '#fff', 26) + tube(p, P.aqua, 12) + star(x + d * 120, y - 80, 16) + star(x + d * 170, y + 6, 12); },
    ward: function (x, y) {
      var hex = ''; for (var i = 0; i < 6; i++) { var a = i * 1.0472 - 0.5236; hex += (i ? ' L' : 'M') + (x + Math.cos(a) * 78).toFixed(0) + ' ' + (y + Math.sin(a) * 78).toFixed(0); }
      return sh(hex + 'z', P.lemon, { ex: 4 }) + sh('M' + (x - 10) + ' ' + (y - 30) + ' h20 v20 h20 v20 h-20 v20 h-20 v-20 h-20 v-20 h20z', '#fff', { ex: 2 });
    },
    snap: function (x, y, d) { return line(zig(x, y, d), 14) + line(zig(x, y, d), 8, P.lemon) + star(x + d * 200, y - 70, 14); },
    charge: function (x, y, d) {
      var s = ''; for (var i = 0; i < 7; i++) s += line('M' + (x - d * 20) + ' ' + (y - 60 + i * 20) + ' h' + -d * (80 + rnd(i) * 80), 4, '#fff');
      return s + sh('M' + x + ' ' + (y - 24) + ' h' + d * 50 + ' q' + d * 16 + ' 0 ' + d * 16 + ' 16 v20 q0 16 ' + -d * 16 + ' 16 h' + -d * 50 + 'z', P.stone, { ex: 4 }) + line('M' + (x + d * 20) + ' ' + (y - 24) + ' v48 M' + (x + d * 38) + ' ' + (y - 24) + ' v48', 2);
    },
    gust: function (x, y, d) { return line(gustD(x, y, d), 12) + line(gustD(x, y, d), 7, '#fff') + line('M' + (x + d * 30) + ' ' + (y + 40) + ' q' + d * 60 + ' -50 ' + d * 140 + ' -14', 5, '#fff'); },
    spark: function (x, y, d) { return circ(x + d * 90, y - 20, 40, P.orange, { ex: 3 }) + circ(x + d * 90, y - 20, 20, P.lemon, { ex: 0, w: 2 }) + star(x + d * 90, y - 20, 58, 5) + star(x + d * 180, y - 80, 12); },
    // chapter 4 parts (integrate-ch4): Scan, Overload, Cannon, Lull
    scan: function (x, y, d) { var s = ''; for (var i = 0; i < 4; i++) s += line('M' + x + ' ' + (y - 40 + i * 26) + ' h' + d * (150 + i * 20), 5, i % 2 ? '#fff' : P.aqua); return s + circ(x + d * 200, y, 30, 'none', { ex: 0, w: 4 }) + star(x + d * 200, y, 14); },
    overload: function (x, y, d) { return line(zig(x, y - 30, d), 12) + line(zig(x, y - 30, d), 6, P.orange) + line(zig(x, y + 30, d), 12) + line(zig(x, y + 30, d), 6, P.lemon) + star(x + d * 210, y - 70, 16); },
    cannon: function (x, y, d) { var p = 'M' + x + ' ' + y + ' L' + (x + d * 250) + ' ' + (y - 40); return tube(p, '#fff', 34) + tube(p, P.peri, 18) + circ(x + d * 250, y - 40, 30, P.lemon, { ex: 3 }) + star(x + d * 250, y - 40, 44, 5); },
    lull: function (x, y, d) { var s = ''; for (var i = 0; i < 3; i++) { var nx = x + d * (60 + i * 60), ny = y - 20 - i * 30; s += circ(nx, ny, 11, '#fff', { ex: 2 }) + line('M' + (nx + 10) + ' ' + ny + ' v-34 h' + d * 16, 4); } return s + line('M' + (x + d * 220) + ' ' + (y - 100) + ' h18 l-18 18 h18', 4, '#fff'); },
    // chapter 5 parts (integrate-ch5): Mend All (green crosses), Song (notes on a wave)
    mendall: function (x, y, d) { var s = circ(x + d * 110, y - 20, 54, P.mint, { ex: 3 }); [[0, -20], [-34, 10], [34, 10]].forEach(function (q) { var cx = x + d * 110 + q[0], cy = y - 20 + q[1]; s += line('M' + (cx - 12) + ' ' + cy + ' h24 M' + cx + ' ' + (cy - 12) + ' v24', 7, '#fff'); }); return s + star(x + d * 200, y - 90, 14); },
    song: function (x, y, d) { var s = line('M' + x + ' ' + (y + 20) + ' q' + d * 50 + ' -60 ' + d * 100 + ' 0 t' + d * 100 + ' 0', 6, '#fff'); for (var i = 0; i < 3; i++) { var nx = x + d * (50 + i * 70), ny = y - 30 - (i % 2) * 30; s += circ(nx, ny, 12, P.lemon, { ex: 2 }) + line('M' + (nx + 11) + ' ' + ny + ' v-36 h' + d * 18, 4); } return s; },
    clang: function (x, y, d) { return tube('M' + x + ' ' + (y + 30) + ' L' + (x + d * 110) + ' ' + (y - 60), P.stone2, 14) + circ(x + d * 118, y - 66, 20, P.stone, { ex: 3 }) + star(x + d * 150, y - 100, 18, 4); }
  };
  // Each combo's panels: h heroes, pose faces, tech looks, bg panel colours, foe (art id) in panel 3, word and its colour.
  var MG = {
    freezelock: { h: ['kip', 'oda'], pose: ['open', 'mad'], tech: ['frost', 'ward'], bg: [P.sky, P.mint, P.peri], foe: 'golembody', frozen: 1, word: 'FREEZE LOCK!', wc: P.aqua },
    arcrush: { h: ['kip', 'bex'], pose: ['mad', 'open'], tech: ['snap', 'charge'], bg: [P.lemon, P.red, P.violet], foe: 'queen', word: 'ARC RUSH!', wc: P.lemon },
    icegale: { h: ['kip', 'lumo'], pose: ['open', 'mad'], tech: ['frost', 'gust'], bg: [P.sky, P.peri, P.aqua], foe: 'c3_wyrmhead', frozen: 1, word: 'ICE GALE!', wc: P.aqua },
    sunlance: { h: ['lumo', 'bex'], pose: ['mad', 'open'], tech: ['spark', 'charge'], bg: [P.orange, P.red, P.lemon], foe: 'c3_wyrmhead', word: 'SUN LANCE!', wc: P.orange },
    thunderdrop: { h: ['lumo', 'kip'], pose: ['open', 'mad'], tech: ['gust', 'snap'], bg: [P.peri, P.lemon, P.violet], foe: 'queen', word: 'THUNDER DROP!', wc: P.lemon },
    heathammer: { h: ['lumo', 'oda'], pose: ['mad', 'open'], tech: ['spark', 'clang'], bg: [P.orange, P.mint, P.red], foe: 'golembody', word: 'HEAT HAMMER!', wc: P.orange },
    safehaven: { h: ['oda', 'rook'], pose: ['open', 'smile'], tech: ['ward', 'scan'], bg: [P.mint, P.peri, P.lemon], foe: 'c4_wbody', word: 'SAFE HAVEN!', wc: P.mint },
    rustbreaker: { h: ['kip', 'rook'], pose: ['mad', 'open'], tech: ['snap', 'overload'], bg: [P.lemon, P.orange, P.violet], foe: 'c4_wcore', word: 'RUST BREAKER!', wc: P.orange },
    cometcannon: { h: ['rook', 'lumo'], pose: ['open', 'mad'], tech: ['cannon', 'spark'], bg: [P.peri, P.orange, P.red], foe: 'c4_knot', word: 'COMET CANNON!', wc: P.lemon },
    starfall: { h: ['lumo', 'kip'], pose: ['mad', 'open'], tech: ['spark', 'frost'], bg: [P.violet, P.peri, P.lemon], foe: 'c5_titanbody', word: 'STAR FALL!', wc: P.lemon },
    greenshield: { h: ['oda', 'lumo'], pose: ['open', 'smile'], tech: ['mendall', 'song'], bg: [P.mint, P.lemon, P.mint], foe: 'c5_iceheart', word: 'GREEN SHIELD!', wc: P.mint },
    dawnbreak: { h: ['lumo', 'rook'], pose: ['open', 'mad'], tech: ['song', 'cannon'], bg: [P.lemon, P.peri, P.orange], foe: 'c6_core', word: 'DAWN BREAK!', wc: P.orange },
    naptime: { h: ['lumo', 'oda'], pose: ['smile', 'open'], tech: ['lull', 'clang'], bg: [P.violet, P.mint, P.peri], foe: 'c4_drone', word: 'NAP TIME!', wc: P.peri }
  };
  C.mgPaper = function () { return K.wrap('0 0 390 693', '<rect width="390" height="693" fill="#fff"/><rect width="390" height="693" fill="url(#d2)" opacity=".25"/>', 'aria-hidden="true" preserveAspectRatio="none"'); };
  C.mg1 = function (c) {   // panel 1: the first hero's tech, face on the left
    var M = MG[c];
    return panel('mg1' + c, ['12,14', '378,14', '378,196', '12,240'], '<rect width="390" height="260" fill="' + M.bg[0] + '"/>' + rays(110, 140, 26, '#fff', 1) +
      EL[M.tech[0]](170, 150, 1) + nest(A.portrait[M.h[0]](M.pose[0]), 14, 30, 176, 220));
  };
  C.mg2 = function (c) {   // panel 2: the second hero's tech, face on the right
    var M = MG[c];
    return panel('mg2' + c, ['12,252', '378,208', '378,420', '12,436'], '<rect y="200" width="390" height="240" fill="' + M.bg[1] + '"/>' + rays(120, 330, 22, '#ffffff99', 4) +
      EL[M.tech[1]](190, 330, -1) + nest(A.portrait[M.h[1]](M.pose[1], { mirror: 1 }), 200, 218, 176, 220));
  };
  C.mg3 = function (c) {   // panel 3: the foe takes it
    var M = MG[c], s = '<rect y="420" width="390" height="273" fill="' + M.bg[2] + '"/><rect y="420" width="390" height="273" fill="url(#d)" opacity=".5"/>' + rays(195, 580, 30, '#ffffff55', 9) +
      nest(A.foe[M.foe]({ frozen: !!M.frozen, flash: !M.frozen }), 70, 452, 250, 250);
    if (M.frozen) [[60, 680, 40, 90], [120, 690, 30, 70], [300, 690, 44, 100], [350, 680, 28, 60], [230, 690, 24, 50]].forEach(function (q) {
      s += sh('M' + (q[0] - q[2] / 2) + ' ' + q[1] + ' L' + q[0] + ' ' + (q[1] - q[3]) + ' L' + (q[0] + q[2] / 2) + ' ' + q[1] + 'z', '#e8fbff', { ex: 3, w: 2.4 }); });
    return panel('mg3' + c, ['12,448', '378,432', '378,680', '12,680'], s + star(90, 500, 12) + star(330, 480, 14));
  };
  C.mgWord = function (c) { return word(MG[c].word, 360, 110, 56, MG[c].wc, 1); };
  A.cutCombos = MG;
  A.cutKit = { word: word, bar: bar, burst: burst, rnd: rnd, EL: EL };   // for the later chapters' cut art (art/cuts2.js)
})(typeof window !== 'undefined' ? window : globalThis);
