// Pip Swap map v2, drawings only (offline-apps-design/match3-game/map-v2). Each world's scene on one canvas, painted
// once a build: its ground, its set pieces, its road (in its own style) and the boss road; plus the small sprites the
// live layer moves (ui/map-live.js): Pip, the gate, and each world's ambient bits. Light only. Reads no rules.
(function (root) {
  'use strict';
  var A = root.PSArt, TAU = Math.PI * 2;
  function rng(seed) { var s = seed >>> 0; return function () { s = (s + 0x6d2b79f5) >>> 0; var t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function line(x, pts, a, b) {
    x.beginPath(); a = a || 0; b = b == null ? pts.length : b;
    for (var i = a; i < b; i++) { if (i === a) x.moveTo(pts[i][0], pts[i][1]); else x.lineTo(pts[i][0], pts[i][1]); }
  }
  function rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); }
  // ---- the worlds' looks: ground colour, road style ----
  var LOOK = [
    { bg: '#d3dde2', bg2: '#c3d0d6', name: 'tin' },
    { bg: '#f0dcc8', bg2: '#e6c9ad', name: 'quilt' },
    { bg: '#dcebf1', bg2: '#c9dee7', name: 'jar' },
    { bg: '#dcc19a', bg2: '#cfb088', name: 'bench' },
    { bg: '#efe7d8', bg2: '#e4d9c4', name: 'hoop' },
    { bg: '#f3dcd6', bg2: '#ead0c8', name: 'cushion' },
    { bg: '#d9e3f0', bg2: '#c8d5e8', name: 'dye' }
  ];
  // ---- grounds and set pieces, one function a world (x: ctx, R: the road, W, H, r: rng) ----
  var GROUND = [
    function tin(x, R, W, H, r) {   // a round sewing tin seen from above: its rim, a lid's rings, scissors, spools
      x.strokeStyle = 'rgba(80,100,112,.25)'; x.lineWidth = 10;
      x.beginPath(); x.ellipse(W / 2, R.y15 / 2 + 20, W * 0.62, R.y15 * 0.62, 0, 0, TAU); x.stroke();
      x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.5)';
      x.beginPath(); x.ellipse(W / 2, R.y15 / 2 + 20, W * 0.58, R.y15 * 0.58, 0, 0, TAU); x.stroke();
      for (var i = 0; i < 26; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.12 + r() * 0.15) + ')'; x.beginPath(); x.arc(r() * W, r() * H, 1 + r() * 2.5, 0, TAU); x.fill(); }
      scissors(x, W - 30, R.y15 + 230, 0.9, -0.5);
      if (A) { A.spool(x, 22, R.y15 + 150, 34, { a: 0.9 }); A.spool(x, W - 22, 150, 30, { a: 0.9 }); A.thimble(x, 24, H - 36, 28, { a: 0.85 }); }
    },
    function quilt(x, R, W, H, r) {   // quilt patches with stitched seams, a wicker rim at both sides
      var s = 60, cols = ['#f6e3c9', '#e9c8c0', '#d5dfc4', '#f2d6a2', '#cfd8e8', '#f0cfd9'];
      for (var y = 0; y < H; y += s) for (var X = 0; X < W; X += s) { x.fillStyle = cols[Math.floor(r() * cols.length)]; x.globalAlpha = 0.75; x.fillRect(X, y, s, s); }
      x.globalAlpha = 1; x.strokeStyle = 'rgba(140,90,60,.35)'; x.lineWidth = 1.4; x.setLineDash([4, 4]);
      for (y = s; y < H; y += s) { x.beginPath(); x.moveTo(0, y - 3); x.lineTo(W, y - 3); x.stroke(); }
      for (X = s; X < W; X += s) { x.beginPath(); x.moveTo(X - 3, 0); x.lineTo(X - 3, H); x.stroke(); }
      x.setLineDash([]);
      [0, W - 10].forEach(function (X0) { for (var y2 = 0; y2 < H; y2 += 12) { x.fillStyle = (y2 / 12) % 2 ? '#c49a62' : '#a97c45'; x.fillRect(X0, y2, 10, 12); } });
      for (var k = 0; k < 7; k++) flower(x, 20 + r() * (W - 40), 30 + r() * (H - 60), 5 + r() * 3, ['#c9584f', '#e2a93a', '#7a9a52'][k % 3]);
    },
    function jar(x, R, W, H, r) {   // inside a glass jar: its walls, a shine, the lid at the top, buttons piled at the foot
      x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(10, 0, 8, H); x.fillRect(W - 18, 0, 8, H);
      x.fillStyle = 'rgba(255,255,255,.35)'; x.fillRect(26, 0, 4, H);
      x.fillStyle = '#9aa7ad'; rr(x, 4, -8, W - 8, 24, 6); x.fill(); x.fillStyle = '#b8c3c8'; rr(x, 4, -8, W - 8, 16, 6); x.fill();
      for (var i = 0; i < 26; i++) if (A) A.button(x, Math.floor(r() * 6), 14 + r() * (W - 28), H - 8 - r() * 20, 16 + r() * 10, { a: 0.85 });
      for (i = 0; i < 9; i++) if (A) A.button(x, Math.floor(r() * 6), 20 + r() * (W - 40), 60 + r() * (H - 160), 12 + r() * 6, { a: 0.35 });
      (R.deco || []).forEach(function (d) { x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(d[0], d[1], 9, 0, TAU); x.fill(); });
    },
    function bench(x, R, W, H, r) {   // wood planks, pattern paper with its dashed lines, a ruler down the side, chalk
      for (var y = 0; y < H; y += 46) { x.fillStyle = (y / 46) % 2 ? 'rgba(120,80,40,.07)' : 'rgba(255,255,255,.06)'; x.fillRect(0, y, W, 46); x.fillStyle = 'rgba(90,60,30,.2)'; x.fillRect(0, y, W, 1.2); }
      for (var g = 0; g < 18; g++) { x.strokeStyle = 'rgba(110,70,30,.12)'; x.lineWidth = 1; var gy = r() * H; x.beginPath(); x.moveTo(0, gy); x.bezierCurveTo(W / 3, gy + 6, W * 2 / 3, gy - 6, W, gy + 2); x.stroke(); }
      [[14, 20, W - 28, R.y15 * 0.5], [24, R.y15 * 0.48, W - 40, R.y15 * 0.6]].forEach(function (p, i) {
        x.save(); x.translate(p[0] + p[2] / 2, p[1] + p[3] / 2); x.rotate(i ? 0.03 : -0.025);
        x.fillStyle = 'rgba(246,238,214,.9)'; x.fillRect(-p[2] / 2, -p[3] / 2, p[2], p[3]);
        x.strokeStyle = 'rgba(120,110,90,.45)'; x.setLineDash([6, 4]); x.lineWidth = 1.2; x.strokeRect(-p[2] / 2 + 8, -p[3] / 2 + 8, p[2] - 16, p[3] - 16); x.setLineDash([]); x.restore();
      });
      var ry = R.y15 + 60; x.fillStyle = '#f2d66a'; x.fillRect(W - 22, ry, 16, H - ry - 10); x.strokeStyle = '#8a6c1a'; x.lineWidth = 1;
      for (var t = ry + 6; t < H - 14; t += 8) { x.beginPath(); x.moveTo(W - 22, t); x.lineTo(W - 22 + ((t - ry) % 40 < 8 ? 9 : 5), t); x.stroke(); }
      x.fillStyle = '#eef3fb'; x.save(); x.translate(26, R.y15 + 120); x.rotate(0.5); x.beginPath(); x.moveTo(0, -14); x.lineTo(13, 10); x.lineTo(-13, 10); x.closePath(); x.fill(); x.strokeStyle = '#9aa8c0'; x.stroke(); x.restore();
    },
    function hoop(x, R, W, H, r) {   // linen weave; the wooden oval hoop round the spiral; floss skeins; small flowers
      x.strokeStyle = 'rgba(150,130,100,.13)'; x.lineWidth = 1;
      for (var y = 0; y < H; y += 5) { x.beginPath(); x.moveTo(0, y); x.lineTo(W, y); x.stroke(); }
      for (var X = 0; X < W; X += 5) { x.beginPath(); x.moveTo(X, 0); x.lineTo(X, H); x.stroke(); }
      var d = (R.deco || [])[0];
      if (d) {
        x.fillStyle = 'rgba(255,253,246,.75)'; x.beginPath(); x.ellipse(d[0], d[1], d[2] + 22, d[3] + 22, 0, 0, TAU); x.fill();
        x.lineWidth = 11; x.strokeStyle = '#c99a62'; x.beginPath(); x.ellipse(d[0], d[1], d[2] + 26, d[3] + 26, 0, 0, TAU); x.stroke();
        x.lineWidth = 2; x.strokeStyle = '#8a6334'; x.beginPath(); x.ellipse(d[0], d[1], d[2] + 31, d[3] + 31, 0, 0, TAU); x.stroke();
        x.fillStyle = '#a77a45'; rr(x, d[0] - 12, d[1] - d[3] - 42, 24, 14, 3); x.fill();
      }
      for (var k = 0; k < 6; k++) flower(x, k % 2 ? W - 16 : 16, 60 + k * (H - 120) / 5, 6, ['#c9584f', '#3f7fb5', '#e2a93a'][k % 3]);
      skein(x, 30, H - 50, '#3f7fb5'); skein(x, W - 34, H - 90, '#c9584f');
    },
    function cushion(x, R, W, H, r) {   // a tomato pincushion's segments; pins stuck round the thread's loops
      x.strokeStyle = 'rgba(170,70,60,.18)'; x.lineWidth = 3;
      for (var k = 1; k < 6; k++) { x.beginPath(); x.moveTo(W * k / 6, 0); x.bezierCurveTo(W * k / 6 - 30, H / 3, W * k / 6 + 30, H * 2 / 3, W * k / 6, H); x.stroke(); }
      for (var i = 0; i < 40; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.15 + r() * 0.2) + ')'; x.beginPath(); x.arc(r() * W, r() * H, 1.5, 0, TAU); x.fill(); }
      var cols = ['#d8433b', '#2f6fc0', '#e6ad1f', '#3f9a4f'];
      (R.deco || []).forEach(function (d, j) { pin(x, d[0], d[1], cols[j % 4]); });
      pin(x, 30, 26, cols[1]); pin(x, W - 30, 26, cols[2]);
      x.save(); x.globalAlpha = 0.9; x.fillStyle = '#3f9a4f'; x.beginPath(); x.ellipse(W / 2, -6, 40, 18, 0, 0, TAU); x.fill(); x.restore();
    },
    function dye(x, R, W, H, r) {   // dye pots on the sides, drips, steam marks
      for (var i = 0; i < 16; i++) { x.fillStyle = 'rgba(60,80,150,' + (0.05 + r() * 0.07) + ')'; x.beginPath(); x.ellipse(r() * W, r() * H, 8 + r() * 20, 4 + r() * 10, r() * 3, 0, TAU); x.fill(); }
      pot(x, 26, R.y15 - 120, 1); pot(x, W - 26, 140, 0.9); pot(x, W - 28, R.y15 + 260, 1.1);
      x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 2;
      for (var k = 0; k < 5; k++) { var sx = 16 + r() * (W - 32), sy = 40 + r() * (H - 80); x.beginPath(); x.moveTo(sx, sy); x.bezierCurveTo(sx - 6, sy - 8, sx + 6, sy - 14, sx, sy - 22); x.stroke(); }
    }
  ];
  function scissors(x, X, Y, s, rot) {
    x.save(); x.translate(X, Y); x.rotate(rot); x.scale(s, s); x.lineWidth = 3; x.strokeStyle = '#7d8790'; x.fillStyle = '#e0e4e8';
    x.beginPath(); x.moveTo(-4, 0); x.lineTo(30, -6); x.lineTo(30, -2); x.closePath(); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-4, 0); x.lineTo(30, 6); x.lineTo(30, 2); x.closePath(); x.fill(); x.stroke();
    x.strokeStyle = '#c9584f'; x.lineWidth = 4; x.beginPath(); x.arc(-12, -7, 7, 0, TAU); x.stroke(); x.beginPath(); x.arc(-12, 7, 7, 0, TAU); x.stroke(); x.restore();
  }
  function flower(x, X, Y, s, c) { x.fillStyle = c; for (var i = 0; i < 5; i++) { var a = i * TAU / 5; x.beginPath(); x.ellipse(X + Math.cos(a) * s, Y + Math.sin(a) * s, s * 0.7, s * 0.45, a, 0, TAU); x.fill(); } x.fillStyle = '#f3d36a'; x.beginPath(); x.arc(X, Y, s * 0.5, 0, TAU); x.fill(); }
  function skein(x, X, Y, c) { x.fillStyle = c; rr(x, X - 14, Y - 6, 28, 12, 6); x.fill(); x.fillStyle = '#f5ecd7'; x.fillRect(X - 4, Y - 7, 8, 14); x.strokeStyle = 'rgba(0,0,0,.2)'; x.lineWidth = 1; for (var i = -12; i < 12; i += 3) { if (Math.abs(i) < 5) continue; x.beginPath(); x.moveTo(X + i, Y - 5); x.lineTo(X + i + 2, Y + 5); x.stroke(); } }
  function pin(x, X, Y, c) { x.strokeStyle = '#8b939c'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 8, Y + 14); x.stroke(); x.fillStyle = 'rgba(0,0,0,.2)'; x.beginPath(); x.arc(X + 1, Y + 2, 6, 0, TAU); x.fill(); x.fillStyle = c; x.beginPath(); x.arc(X, Y, 6, 0, TAU); x.fill(); x.fillStyle = 'rgba(255,255,255,.6)'; x.beginPath(); x.arc(X - 2, Y - 2, 2, 0, TAU); x.fill(); }
  function pot(x, X, Y, s) {
    x.save(); x.translate(X, Y); x.scale(s, s); x.fillStyle = 'rgba(0,0,0,.15)'; x.beginPath(); x.ellipse(0, 22, 24, 6, 0, 0, TAU); x.fill();
    x.fillStyle = '#5a5f6a'; x.beginPath(); x.moveTo(-22, -8); x.quadraticCurveTo(-24, 22, 0, 22); x.quadraticCurveTo(24, 22, 22, -8); x.closePath(); x.fill();
    x.fillStyle = '#3c4a8c'; x.beginPath(); x.ellipse(0, -8, 22, 6, 0, 0, TAU); x.fill(); x.fillStyle = '#6f86c9'; x.beginPath(); x.ellipse(-5, -9, 8, 2, 0, 0, TAU); x.fill();
    x.strokeStyle = '#3d414a'; x.lineWidth = 2.5; x.beginPath(); x.ellipse(0, -8, 23, 7, 0, 0, TAU); x.stroke(); x.restore();
  }
  // ---- roads: the main road in the world's style, inked to the last level won in a row; the boss road ----
  function road(x, R, inked) {
    var M = R.main, cut = inked > 0 ? Math.min(M.length, idxAt(M, R.nodes[Math.min(inked, 20) - 1][3]) + 1) : 0, wi = R.wi;
    function both(fn) { x.save(); x.globalAlpha = 0.45; fn(0, M.length); x.restore(); if (cut > 1) fn(0, cut); }
    if (wi === 0) both(function (a, b) {   // a tape measure: yellow with ticks
      line(x, M, a, b); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#a98a2d'; x.lineWidth = 19; x.stroke(); x.strokeStyle = '#e6c35a'; x.lineWidth = 16; x.stroke();
      x.setLineDash([1.5, 7]); x.strokeStyle = '#6d5a26'; x.lineWidth = 9; x.stroke(); x.setLineDash([]);
    });
    else if (wi === 1) both(function (a, b) {   // a zig-zag stitch: a bias strip with red running stitches
      line(x, M, a, b); x.lineJoin = 'miter'; x.lineCap = 'butt'; x.strokeStyle = '#fffaf0'; x.lineWidth = 14; x.stroke();
      x.setLineDash([7, 5]); x.strokeStyle = '#c0392b'; x.lineWidth = 3.4; x.stroke(); x.setLineDash([]);
    });
    else if (wi === 2) both(function (a, b) {   // twine: two twisted strands
      line(x, M, a, b); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#8a6136'; x.lineWidth = 9; x.stroke();
      x.setLineDash([4, 4]); x.strokeStyle = '#c9a06a'; x.lineWidth = 5; x.stroke(); x.setLineDash([]);
    });
    else if (wi === 3) both(function (a, b) {   // a chalk seam: a blue chalk line with stitch ticks
      line(x, M, a, b); x.lineJoin = 'miter'; x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 12; x.stroke();
      x.setLineDash([10, 6]); x.strokeStyle = '#3d6fb0'; x.lineWidth = 3; x.stroke(); x.setLineDash([]);
    });
    else if (wi === 4) both(function (a, b) {   // embroidery floss: a satin stitch
      line(x, M, a, b); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#2f5e8f'; x.lineWidth = 9; x.stroke();
      x.setLineDash([3, 3]); x.strokeStyle = '#6ea0d8'; x.lineWidth = 5; x.stroke(); x.setLineDash([]);
    });
    else if (wi === 5) both(function (a, b) {   // a green thread, pulled tight
      line(x, M, a, b); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#2e6b39'; x.lineWidth = 6; x.stroke(); x.strokeStyle = '#61b06f'; x.lineWidth = 3; x.stroke();
    });
    else both(function (a, b) {   // a dye river: indigo with a pale middle
      line(x, M, a, b); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = '#2c3f86'; x.lineWidth = 22; x.stroke(); x.strokeStyle = '#4a63b8'; x.lineWidth = 15; x.stroke();
      x.setLineDash([12, 14]); x.strokeStyle = 'rgba(200,215,255,.7)'; x.lineWidth = 3; x.stroke(); x.setLineDash([]);
    });
  }
  function idxAt(line, s) { for (var i = 0; i < line.length; i++) if (line[i].s >= s - 0.01) return i; return line.length - 1; }
  // the boss road: plum ribbon, gold stitches; shut: pale lilac past the gate
  function bossRoad(x, R, open) {
    var B = R.branch, g = idxAt(B, R.gate[2]);
    x.lineCap = 'round'; x.lineJoin = 'round';
    line(x, B, 0, g + 1); x.strokeStyle = '#4a2f5e'; x.lineWidth = 12; x.stroke(); x.setLineDash([2, 7]); x.strokeStyle = '#e8b830'; x.lineWidth = 4; x.stroke(); x.setLineDash([]);
    line(x, B, g, B.length); x.strokeStyle = open ? '#4a2f5e' : 'rgba(150,130,170,.45)'; x.lineWidth = 12; x.stroke();
    x.setLineDash([2, 7]); x.strokeStyle = open ? '#e8b830' : 'rgba(255,255,255,.7)'; x.lineWidth = 4; x.stroke(); x.setLineDash([]);
    // the fork: a brass plate under level 15
    var p = R.nodes[14]; x.fillStyle = 'rgba(74,47,94,.16)'; x.beginPath(); x.arc(p[0], p[1], 40, 0, TAU); x.fill();
  }
  // paint world R.wi's scene: o = { inked: levels won in a row (0-20), open: bosses open }
  function paint(x, R, o) {
    var W = R.W, H = R.H, L = LOOK[R.wi], g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, L.bg); g.addColorStop(1, L.bg2); x.fillStyle = g; x.fillRect(0, 0, W, H);
    GROUND[R.wi](x, R, W, H, rng(1000 + R.wi * 77));
    bossRoad(x, R, o.open);
    road(x, R, o.inked);
  }
  // ---- sprites the live layer moves ----
  // Pip: a yellow button with a face, a red thread scarf and two feet. Drawn in a box s x s*1.15, feet at the bottom.
  function pip(x, s, step) {
    var c = s / 2, by = s * 0.52, r = s * 0.36, f = step || 0;
    x.fillStyle = 'rgba(0,0,0,.18)'; x.beginPath(); x.ellipse(c, s * 1.1, s * 0.3, s * 0.06, 0, 0, TAU); x.fill();
    x.fillStyle = '#4a3520';
    x.beginPath(); x.ellipse(c - s * 0.14, s * 0.98 - Math.max(0, f) * s * 0.06, s * 0.1, s * 0.06, 0, 0, TAU); x.fill();
    x.beginPath(); x.ellipse(c + s * 0.14, s * 0.98 - Math.max(0, -f) * s * 0.06, s * 0.1, s * 0.06, 0, 0, TAU); x.fill();
    x.strokeStyle = '#4a3520'; x.lineWidth = s * 0.05; x.beginPath(); x.moveTo(c - s * 0.12, by + r * 0.7); x.lineTo(c - s * 0.14, s * 0.95); x.moveTo(c + s * 0.12, by + r * 0.7); x.lineTo(c + s * 0.14, s * 0.95); x.stroke();
    x.fillStyle = '#8a6206'; x.beginPath(); x.arc(c, by + s * 0.03, r, 0, TAU); x.fill();
    x.fillStyle = '#f2c14e'; x.beginPath(); x.arc(c, by, r, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(138,98,6,.5)'; x.lineWidth = s * 0.025; x.beginPath(); x.arc(c, by, r * 0.72, 0, TAU); x.stroke();
    x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.ellipse(c - r * 0.4, by - r * 0.45, r * 0.25, r * 0.12, -0.6, 0, TAU); x.fill();
    x.fillStyle = '#3a2a12'; x.beginPath(); x.arc(c - r * 0.3, by - r * 0.08, r * 0.13, 0, TAU); x.arc(c + r * 0.3, by - r * 0.08, r * 0.13, 0, TAU); x.fill();
    x.fillStyle = '#fff'; x.beginPath(); x.arc(c - r * 0.26, by - r * 0.13, r * 0.05, 0, TAU); x.arc(c + r * 0.34, by - r * 0.13, r * 0.05, 0, TAU); x.fill();
    x.strokeStyle = '#3a2a12'; x.lineWidth = s * 0.03; x.beginPath(); x.arc(c, by + r * 0.18, r * 0.25, 0.3, Math.PI - 0.3); x.stroke();
    x.fillStyle = '#e88a8a'; x.globalAlpha = 0.6; x.beginPath(); x.arc(c - r * 0.55, by + r * 0.2, r * 0.12, 0, TAU); x.arc(c + r * 0.55, by + r * 0.2, r * 0.12, 0, TAU); x.fill(); x.globalAlpha = 1;
    x.strokeStyle = '#c0392b'; x.lineWidth = s * 0.07; x.lineCap = 'round'; x.beginPath(); x.moveTo(c - r * 0.75, by + r * 0.62); x.quadraticCurveTo(c, by + r * 0.95, c + r * 0.75, by + r * 0.62); x.stroke();
    x.beginPath(); x.moveTo(c + r * 0.55, by + r * 0.75); x.quadraticCurveTo(c + r * 0.95, by + r * 1.05, c + r * 0.8, by + r * 1.3); x.stroke();
  }
  // the gate on the boss road: two spool posts; shut, a ribbon across with a lock; open, the ribbon tied back and a gold bow
  function gate(x, w, h, open) {
    var postH = h * 0.78, top = h - postH, L = w * 0.16, R = w * 0.84;
    [L, R].forEach(function (X) {
      x.fillStyle = '#c99a62'; x.fillRect(X - 6, top, 12, postH - 4); x.fillStyle = open ? '#8a4fb8' : '#a79bb3'; x.fillRect(X - 5, top + 6, 10, postH - 16);
      x.fillStyle = '#6e4a22'; rr(x, X - 9, top - 3, 18, 7, 3); x.fill(); rr(x, X - 9, h - 8, 18, 7, 3); x.fill();
    });
    x.lineCap = 'round';
    if (!open) {
      x.strokeStyle = '#7b6a86'; x.lineWidth = 5; x.beginPath(); x.moveTo(L, top + 12); x.lineTo(R, top + postH * 0.62); x.moveTo(R, top + 12); x.lineTo(L, top + postH * 0.62); x.stroke();
      var cx = w / 2, cy = top + postH * 0.38;
      x.fillStyle = '#5a5f6a'; rr(x, cx - 9, cy - 3, 18, 14, 3); x.fill(); x.strokeStyle = '#5a5f6a'; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy - 3, 6, Math.PI, 0); x.stroke();
      x.fillStyle = '#e0e4e8'; x.beginPath(); x.arc(cx, cy + 4, 2.2, 0, TAU); x.fill();
    } else {
      x.strokeStyle = '#e8b830'; x.lineWidth = 4; x.beginPath(); x.moveTo(L, top + 10); x.quadraticCurveTo(w / 2, top - 4, R, top + 10); x.stroke();
      x.fillStyle = '#e8b830'; var bx = w / 2, byy = top + 3;
      x.beginPath(); x.ellipse(bx - 7, byy, 7, 4.5, -0.3, 0, TAU); x.ellipse(bx + 7, byy, 7, 4.5, 0.3, 0, TAU); x.fill();
      x.fillStyle = '#b8860b'; x.beginPath(); x.arc(bx, byy, 3, 0, TAU); x.fill();
    }
  }
  // ---- ambient bits: a few small sprites a world, each a drawing and a closed-form path in time ----
  // each: { s: box size, n: how many, draw(x, s, k), at(t, k, W, H, R) -> [x, y, turn, alpha] }
  function wisp(c) { return function (x, s) { x.strokeStyle = c; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(s * 0.1, s * 0.6); x.bezierCurveTo(s * 0.35, s * 0.1, s * 0.6, s * 0.9, s * 0.9, s * 0.4); x.stroke(); }; }
  function drift(speed, sway) {   // falls slowly down the whole scene, swaying; wraps
    return function (t, k, W, H) { var y = ((t * speed + k * H / 3.3) % (H + 40)) - 20, x = ((k * 97) % (W - 40)) + 20 + Math.sin(t * 0.7 + k) * sway; return [x, y, Math.sin(t * 0.9 + k) * 0.6, 0.8]; };
  }
  var AMB = [
    [{ s: 26, n: 4, draw: wisp('#c0392b'), at: drift(14, 18) }, { s: 26, n: 2, draw: wisp('#2f6fc0'), at: drift(10, 24) }],
    [{ s: 14, n: 7, draw: function (x, s) { x.fillStyle = 'rgba(255,255,255,.9)'; for (var i = 0; i < 5; i++) { x.beginPath(); x.arc(s / 2 + Math.cos(i * 1.3) * s * 0.25, s / 2 + Math.sin(i * 1.3) * s * 0.25, s * 0.2, 0, TAU); x.fill(); } }, at: drift(16, 22) }],
    [{ s: 28, n: 2, draw: function (x, s, k) { if (A) A.button(x, k % 6, s / 2, s / 2, s * 0.9, {}); },   // a button rolls across the jar's foot
      at: function (t, k, W, H) { var span = W + 60, p = (t * 34 + k * span / 2) % span, dir = k % 2 ? -1 : 1, x = dir > 0 ? p - 30 : W + 30 - p; return [x, H - 18 - k * 16, dir * x / 14, 1]; } },
    { s: 18, n: 1, draw: function (x, s) { x.fillStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.ellipse(s / 2, s / 2, s * 0.15, s * 0.45, 0.4, 0, TAU); x.fill(); },   // a shine slides down the glass
      at: function (t, k, W, H) { return [22, (t * 60) % (H + 200) - 100, 0, 0.9]; } }],
    [{ s: 40, n: 1, draw: function (x, s) {   // a needle swings on its thread from the top
      x.strokeStyle = '#7d8790'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(s / 2, s * 0.05); x.lineTo(s / 2, s * 0.95); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = 1; x.beginPath(); x.ellipse(s / 2, s * 0.14, 1.2, 3, 0, 0, TAU); x.stroke(); },
      at: function (t, k, W) { return [W - 58, 70, Math.sin(t * 1.6) * 0.45, 1]; }, pivot: 'top', thread: 60 }],
    [{ s: 16, n: 6, draw: function (x, s, k) { x.strokeStyle = ['#c9584f', '#3f7fb5', '#e2a93a'][k % 3]; x.lineWidth = 2; x.beginPath(); x.moveTo(s * 0.2, s * 0.5); x.lineTo(s * 0.8, s * 0.5); x.moveTo(s * 0.5, s * 0.2); x.lineTo(s * 0.5, s * 0.8); x.stroke(); },   // little stitches twinkle in and out
      at: function (t, k, W, H, R) { var d = (R.deco || [])[0] || [W / 2, H / 3, W / 3, H / 4], a = k * 1.05 + t * 0.12; return [d[0] + Math.cos(a) * (d[2] + 26), d[1] + Math.sin(a) * (d[3] + 26), t * 0.5, 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + k))]; } }],
    [{ s: 22, n: 3, draw: function (x, s) { x.fillStyle = '#c5c8cf'; x.strokeStyle = '#4b4f57'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(s * 0.3, s * 0.85); x.lineTo(s * 0.33, s * 0.35); x.quadraticCurveTo(s * 0.5, s * 0.1, s * 0.67, s * 0.35); x.lineTo(s * 0.7, s * 0.85); x.closePath(); x.fill(); x.stroke(); },   // thimbles wobble by the pins
      at: function (t, k, W, H, R) { var d = (R.deco || [])[k] || [W / 2, 60]; return [d[0] + (d[0] > W / 2 ? -34 : 34), d[1] + 22, Math.sin(t * 2.2 + k * 2) * 0.25, 1]; } },
    { s: 26, n: 2, draw: wisp('#3f9a4f'), at: drift(12, 20) }],
    [{ s: 14, n: 8, draw: function (x, s) { x.strokeStyle = 'rgba(255,255,255,.95)'; x.fillStyle = 'rgba(120,150,230,.45)'; x.lineWidth = 1.4; x.beginPath(); x.arc(s / 2, s / 2, s * 0.38, 0, TAU); x.fill(); x.stroke(); },   // dye bubbles rise off the river and pop
      at: function (t, k, W, H, R) { var life = 3.2, ph = (t + k * 0.9) % life, cyc = Math.floor((t + k * 0.9) / life), n = R.nodes[(k * 5 + cyc * 3) % 20], p = R.main[(k * 37 + cyc * 53) % R.main.length] || n; return [p[0] + Math.sin(ph * 3 + k) * 5, p[1] - ph * 16, 0, ph < life - 0.3 ? 0.9 : 0]; } }]
  ];
  var MA = { paint: paint, pip: pip, gate: gate, AMB: AMB, LOOK: LOOK, rng: rng };
  root.PipSwapMapArt = MA;
})(window);
