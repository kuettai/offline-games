// Pip Knights24 screens (K6): the Ringmoot castle board art, drawn on a 2D canvas in board units (360 x 320). No images.
// Ported from rpg3-knights/castle/src/castle.js (passed mock). OWNER: K6-B castle. Drawing only: no rules, no DOM.
// K24UI.castleArt.draw(g, s, T): s = { rooms: { roomId: build 0..1 }, walls: 0..1, camp, fog: 0..1, glow: { roomId: 0..1 } }.
// K24UI.castleArt.PLOTS: the 12 room plots on the board (k24 room ids). K24UI.castleArt.box(plot) -> its tap box.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var C = { ink: '#3b2617', paper: '#f3e8cf', card: '#fffaf0', stone: '#ddd4c2', stoneD: '#b9ad99', stoneL: '#ece6d8',
    red: '#b8392c', blue: '#4b6b8c', moss: '#5f8a3a', wheat: '#d8a43a', wood: '#a7774b', woodD: '#7c5534',
    sky: '#dbe6e4', skyLo: '#f3ecdc', grass: '#a9c77a', grassD: '#86a95a', water: '#8fb6c8', mute: '#7a6656', shade: '#4b5a6e', fog: '#dfe6da' };
  // Plots (x, base, w on the board). sign: the icon drawn on the built room.
  var PLOTS = [
    { id: 'roundoak', sign: 'hall', kind: 'keep', x: 130, base: 150, w: 100, roof: 'blue' },
    { id: 'library', sign: 'lib', kind: 'tower', x: 48, base: 150, w: 52, roof: 'moss' },
    { id: 'runehall', sign: 'rune', kind: 'tower', x: 262, base: 150, w: 52, roof: 'red' },
    { id: 'smithy', sign: 'forge', kind: 'forge', x: 22, base: 212, w: 62, roof: 'red' },
    { id: 'inn', sign: 'inn', kind: 'house', x: 92, base: 212, w: 58, roof: 'blue' },
    { id: 'warroom', sign: 'war', kind: 'hall', x: 156, base: 205, w: 50, roof: 'red' },
    { id: 'kitchen', sign: 'cook', kind: 'house', x: 212, base: 212, w: 56, roof: 'moss' },
    { id: 'storeroom', sign: 'store', kind: 'house', x: 276, base: 212, w: 58, roof: 'red' },
    { id: 'farm', sign: 'farm', kind: 'farm', x: 4, base: 300, w: 92, roof: 'wheat' },
    { id: 'stables', sign: 'stab', kind: 'stable', x: 100, base: 300, w: 54, roof: 'wood' },
    { id: 'market', sign: 'mkt', kind: 'stall', x: 206, base: 300, w: 58, roof: 'blue' },
    { id: 'docks', sign: 'dock', kind: 'dock', x: 278, base: 304, w: 78, roof: 'wood' }
  ];
  var W = 360, H = 320, D = 7, DY = 5;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, b) { return clamp((t - a) / (b - a)); }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  function back(p) { var c = 2.2; return p >= 1 ? 1 : 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }
  function rnd(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }

  var ROOF = { blue: C.blue, red: C.red, moss: C.moss, wheat: C.wheat, wood: C.wood };
  function dark(c, t) { var a = parseInt(c.slice(1), 16), k = 1 - (t || 0.22); return 'rgb(' + Math.round((a >> 16) * k) + ',' + Math.round(((a >> 8) & 255) * k) + ',' + Math.round((a & 255) * k) + ')'; }
  function line(g, w) { g.lineWidth = w || 1.5; g.strokeStyle = C.ink; g.lineJoin = 'round'; g.lineCap = 'round'; }
  function poly(g, pts, fill, w) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (w !== 0) { line(g, w); g.stroke(); } }
  // A box: front face x..x+w, top y..base, plus a shaded side face to the right.
  function box(g, x, y, w, h, col) {
    poly(g, [x + w, y, x + w + D, y - DY, x + w + D, y + h - DY, x + w, y + h], dark(col, 0.2));
    poly(g, [x, y, x + w, y, x + w, y + h, x, y + h], col);
    g.save(); g.globalAlpha = 0.28; line(g, 0.7); g.beginPath();
    for (var r = y + 8, k = 0; r < y + h - 2; r += 8, k++) { g.moveTo(x + 2, r); g.lineTo(x + w - 2, r); for (var c = x + (k % 2 ? 6 : 12); c < x + w - 3; c += 14) { g.moveTo(c, r); g.lineTo(c, r + 8 > y + h ? y + h : r + 8); } }
    g.stroke(); g.restore();
  }
  function crenel(g, x, y, w, col) { for (var c = x; c < x + w - 3; c += 9) poly(g, [c, y, c + 5, y, c + 5, y - 5, c, y - 5], col, 1.2); }
  function cone(g, x, y, w, h, col) { poly(g, [x - 3, y, x + w / 2, y - h, x + w + 3, y], col); poly(g, [x + w / 2, y - h, x + w + 3, y, x + w * 0.62, y], dark(col, 0.25), 1.2); }
  function gable(g, x, y, w, h, col) { poly(g, [x - 4, y, x + w / 2, y - h, x + w + 4, y], col); poly(g, [x + w / 2, y - h, x + w / 2 + D, y - h - DY, x + w + 4 + D, y - DY, x + w + 4, y], dark(col, 0.25)); }
  function door(g, x, y, w, h) { g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); g.lineTo(x + w, y + h); g.closePath(); g.fillStyle = C.woodD; g.fill(); line(g, 1.2); g.stroke(); }
  function win(g, x, y, w, h, lit) { poly(g, [x, y, x + w, y, x + w, y + h, x, y + h], lit ? C.wheat : C.ink, 1); }
  function flag(g, x, y, col, T, k) {
    line(g, 1.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 18); g.stroke();
    var wv = Math.sin((T || 0) * 3 + (k || 0)) * 1.5;
    poly(g, [x, y - 18, x + 13, y - 16 + wv, x + 11, y - 13, x + 13, y - 10 + wv, x, y - 11], col, 1.1);
  }
  // Room signs: small icons in a shield, drawn in code.
  function sign(g, id, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    poly(g, [-6, -7, 6, -7, 6, 1, 0, 7, -6, 1], C.card, 1.2); line(g, 1.2); g.beginPath();
    if (id === 'store') { g.rect(-4, -3, 8, 6); g.moveTo(-4, 0); g.lineTo(4, 0); }
    else if (id === 'forge') { g.fillStyle = C.ink; g.fillRect(-4, -2, 8, 2.5); g.fillRect(-1.5, 0.5, 3, 3); g.moveTo(-4, -2); }
    else if (id === 'inn') { g.rect(-3.5, -4, 5, 7); g.moveTo(1.5, -2.5); g.quadraticCurveTo(4.5, -1, 1.5, 1.5); }
    else if (id === 'heal') { g.moveTo(0, 4); g.quadraticCurveTo(-5, -1, 0, -5); g.quadraticCurveTo(5, -1, 0, 4); g.moveTo(0, 4); g.lineTo(0, -3); }
    else if (id === 'cook') { g.moveTo(-4.5, -2); g.lineTo(4.5, -2); g.moveTo(-3.5, -2); g.quadraticCurveTo(-3.5, 4, 0, 4); g.quadraticCurveTo(3.5, 4, 3.5, -2); }
    else if (id === 'war') { g.moveTo(-4, 4); g.lineTo(4, -4); g.moveTo(4, 4); g.lineTo(-4, -4); g.moveTo(-4.5, 1.5); g.lineTo(-1.5, 4.5); g.moveTo(4.5, 1.5); g.lineTo(1.5, 4.5); }
    else if (id === 'lib') { g.moveTo(0, -3); g.lineTo(0, 4); g.moveTo(0, -3); g.lineTo(-4.5, -4); g.lineTo(-4.5, 3); g.lineTo(0, 4); g.lineTo(4.5, 3); g.lineTo(4.5, -4); g.lineTo(0, -3); }
    else if (id === 'rune') { g.moveTo(0, -5); g.lineTo(0, 5); g.moveTo(0, -4); g.lineTo(3.5, -1); g.moveTo(0, -1); g.lineTo(-3.5, 2); }
    else if (id === 'stab') { g.moveTo(-3, 4); g.quadraticCurveTo(-5, -4, 0, -4.5); g.quadraticCurveTo(5, -4, 3, 4); }
    else if (id === 'mkt') { g.arc(0, 0, 3.6, 0, Math.PI * 2); g.moveTo(0, -2); g.lineTo(0, 2); }
    else if (id === 'dock') { g.moveTo(0, -5); g.lineTo(0, 4); g.moveTo(-4, 1); g.quadraticCurveTo(0, 6, 4, 1); g.moveTo(-2.5, -3); g.lineTo(2.5, -3); }
    else if (id === 'farm') { g.moveTo(0, 5); g.lineTo(0, -5); g.moveTo(0, -2); g.lineTo(-3, -4); g.moveTo(0, 0); g.lineTo(3, -2); g.moveTo(0, 2); g.lineTo(-3, 0); }
    else if (id === 'hall') { g.arc(0, -0.5, 4, 0, Math.PI * 2); g.moveTo(0, -4.5); g.lineTo(0, 3.5); g.moveTo(-4, -0.5); g.lineTo(4, -0.5); }
    g.stroke(); g.restore();
  }
  // Heights of each kind (front face).
  var HT = { keep: 92, tower: 86, forge: 30, house: 30, hall: 40, farm: 22, stable: 24, stall: 18, dock: 10 };
  function top(r) { return r.base - HT[r.kind]; }
  function body(g, r, T) {
    var x = r.x, w = r.w, b = r.base, y = top(r), rc = ROOF[r.roof];
    if (r.kind === 'keep') {
      box(g, x + 14, y, w - 28, b - y, C.stone); crenel(g, x + 14, y, w - 28, C.stone);
      box(g, x, y + 22, 16, b - y - 22, C.stoneL); box(g, x + w - 16, y + 22, 16, b - y - 22, C.stoneL);
      g.beginPath(); g.arc(x + w / 2, y + 30, 11, 0, Math.PI * 2); g.fillStyle = C.wheat; g.fill(); line(g, 1.4); g.stroke();
      g.beginPath(); for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; g.moveTo(x + w / 2, y + 30); g.lineTo(x + w / 2 + Math.cos(a) * 11, y + 30 + Math.sin(a) * 11); } line(g, 0.9); g.stroke();
      door(g, x + w / 2 - 9, b - 26, 18, 26); win(g, x + 27, y + 52, 6, 10, true); win(g, x + w - 33, y + 52, 6, 10, true);
    } else if (r.kind === 'tower') {
      box(g, x, y, w, b - y, C.stone); crenel(g, x, y, w, C.stone);
      win(g, x + w / 2 - 4, y + 18, 8, 12, true); win(g, x + w / 2 - 3, y + 44, 6, 10, false); door(g, x + w / 2 - 7, b - 18, 14, 18);
    } else if (r.kind === 'forge') {
      box(g, x + w - 16, y - 18, 10, 18, C.stoneD);
      box(g, x, y, w, b - y, C.stone); door(g, x + 8, b - 20, 16, 20);
      poly(g, [x + 32, b - 18, x + 52, b - 18, x + 52, b - 6, x + 32, b - 6], '#f0a040', 1.1);
    } else if (r.kind === 'house') {
      box(g, x, y, w, b - y, C.stoneL); door(g, x + w / 2 - 6, b - 17, 12, 17); win(g, x + 6, y + 8, 8, 7, true); win(g, x + w - 14, y + 8, 8, 7, true);
    } else if (r.kind === 'hall') {
      box(g, x, y, w, b - y, C.stone); crenel(g, x, y, w, C.stone); door(g, x + w / 2 - 7, b - 18, 14, 18); win(g, x + 7, y + 10, 6, 8, true); win(g, x + w - 13, y + 10, 6, 8, true);
    } else if (r.kind === 'farm') {
      for (var j = 0; j < 4; j++) poly(g, [x + 2 + j * 4, b - 2 - j * 6, x + 58 + j * 4, b - 2 - j * 6, x + 60 + j * 4, b - 7 - j * 6, x + 4 + j * 4, b - 7 - j * 6], j % 2 ? C.grassD : C.wheat, 1);
      box(g, x + w - 26, b - 24, 22, 24, C.red); line(g, 1); g.beginPath(); g.moveTo(x + w - 24, b - 22); g.lineTo(x + w - 6, b - 2); g.moveTo(x + w - 6, b - 22); g.lineTo(x + w - 24, b - 2); g.stroke();
    } else if (r.kind === 'stable') {
      box(g, x, y, w, b - y, C.wood); for (var s = 0; s < 3; s++) poly(g, [x + 4 + s * 17, b - 14, x + 16 + s * 17, b - 14, x + 16 + s * 17, b, x + 4 + s * 17, b], C.woodD, 1);
      poly(g, [x + 6, b - 12, x + 14, b - 12, x + 10, b - 18], C.wheat, 0.8);
    } else if (r.kind === 'stall') {
      for (var t = 0; t < 2; t++) { var sx = x + t * 30; poly(g, [sx + 2, b - 8, sx + 24, b - 8, sx + 24, b, sx + 2, b], C.wood, 1); line(g, 1.1); g.beginPath(); g.moveTo(sx + 3, b - 8); g.lineTo(sx + 3, b - 20); g.moveTo(sx + 23, b - 8); g.lineTo(sx + 23, b - 20); g.stroke(); }
    } else if (r.kind === 'dock') {
      poly(g, [x, b - 6, x + w - 18, b - 6, x + w - 18, b, x, b], C.wood, 1.2);
      line(g, 1.2); g.beginPath(); for (var p = x + 6; p < x + w - 18; p += 12) { g.moveTo(p, b); g.lineTo(p, b + 6); } g.stroke();
      var bob = Math.sin((T || 0) * 2) * 1.2;
      poly(g, [x + w - 16, b - 2 + bob, x + w + 2, b - 2 + bob, x + w - 3, b + 5 + bob, x + w - 12, b + 5 + bob], C.woodD, 1.2);
      line(g, 1.1); g.beginPath(); g.moveTo(x + w - 7, b - 2 + bob); g.lineTo(x + w - 7, b - 20 + bob); g.stroke();
      poly(g, [x + w - 7, b - 19 + bob, x + w + 3, b - 6 + bob, x + w - 7, b - 5 + bob], C.card, 1);
    }
  }
  function roof(g, r, T) {
    var x = r.x, w = r.w, b = r.base, y = top(r), rc = ROOF[r.roof];
    if (r.kind === 'keep') { cone(g, x - 1, y + 22, 18, 22, rc); cone(g, x + w - 17, y + 22, 18, 22, rc); flag(g, x + w / 2, y - 5, C.red, T, 1); }
    else if (r.kind === 'tower') { cone(g, x, y - 5, w, 34, rc); flag(g, x + w / 2, y - 39, rc === C.red ? C.blue : C.red, T, r.x); }
    else if (r.kind === 'forge' || r.kind === 'house') gable(g, x, y, w, 18, rc);
    else if (r.kind === 'hall') flag(g, x + w / 2, y - 5, C.red, T, 3);
    else if (r.kind === 'stable') gable(g, x, y, w, 12, C.woodD);
    else if (r.kind === 'stall') { for (var t = 0; t < 2; t++) { var sx = x + t * 30; for (var k = 0; k < 4; k++) poly(g, [sx + k * 6.5, b - 20, sx + k * 6.5 + 6.5, b - 20, sx + k * 6.5 + 6.5, b - 26, sx + k * 6.5, b - 26], k % 2 ? C.card : (t ? C.red : rc), 0.9); } }
  }
  function ruin(g, r, a) {
    if (a <= 0) return;
    g.save(); g.globalAlpha = a;
    var x = r.x, w = r.w, b = r.base, k = r.x;
    if (r.kind === 'farm') {
      line(g, 1); g.beginPath(); for (var i = 0; i < 9; i++) { var fx = x + 6 + i * 9; g.moveTo(fx, b - 2); g.lineTo(fx + (i % 3 ? 0 : 4), b - 10 - rnd(i + k) * 4); } g.stroke();
      line(g, 1.2); g.beginPath(); g.moveTo(x + 4, b - 8); g.lineTo(x + 30, b - 4); g.moveTo(x + 50, b - 10); g.lineTo(x + 80, b - 2); g.stroke();
    } else if (r.kind === 'dock') {
      line(g, 1.4); g.beginPath(); for (var p = 0; p < 4; p++) { g.moveTo(x + 8 + p * 14, b + 6); g.lineTo(x + 9 + p * 14, b - 3 - rnd(p + k) * 5); } g.stroke();
    } else {
      var hmax = Math.min(HT[r.kind] * 0.45, 30), pts = [x, b];
      for (var s = 0; s <= 6; s++) pts.push(x + s * w / 6, b - hmax * (0.35 + rnd(s + k) * 0.65));
      pts.push(x + w, b);
      poly(g, [x + w, pts[pts.length - 3], x + w + D, pts[pts.length - 3] - DY, x + w + D, b - DY, x + w, b], C.stoneD, 1.2);
      poly(g, pts, C.stone, 1.4);
      for (var q = 0; q < 5; q++) { var rx = x - 4 + rnd(q * 3 + k) * (w + 8), rr = 2.5 + rnd(q + k) * 3; poly(g, [rx - rr, b + 1, rx, b - rr, rx + rr, b + 1], C.stoneD, 1); }
      line(g, 1.2); g.strokeStyle = C.moss; g.beginPath(); g.moveTo(x + w * 0.3, b); g.quadraticCurveTo(x + w * 0.2, b - hmax * 0.5, x + w * 0.35, b - hmax * 0.8); g.stroke();
      poly(g, [x + w * 0.55, b - 3, x + w * 0.95, b - hmax * 0.7, x + w * 0.98, b - hmax * 0.7 + 3, x + w * 0.58, b], C.wood, 1);
    }
    g.restore();
  }
  function scaffold(g, r, a) {
    if (a <= 0) return;
    var x = r.x - 3, w = r.w + 6 + D, b = r.base, y = top(r) - 6;
    g.save(); g.globalAlpha = a; line(g, 1.2); g.strokeStyle = C.woodD; g.beginPath();
    for (var c = x; c <= x + w; c += w / 3) { g.moveTo(c, b); g.lineTo(c, y); }
    for (var rr = b - 12; rr > y; rr -= 16) { g.moveTo(x, rr); g.lineTo(x + w, rr); }
    g.moveTo(x, b); g.lineTo(x + w / 3, y + 8); g.stroke(); g.restore();
  }
  function room(g, r, p, T, glow) {
    var y = top(r);
    if (p < 1) ruin(g, r, 1 - seg(p, 0.05, 0.35));
    if (p > 0) {
      scaffold(g, r, p < 1 ? Math.min(seg(p, 0, 0.08), 1 - seg(p, 0.8, 0.95)) : 0);
      var rise = eo(seg(p, 0.08, 0.55));
      if (rise > 0) {
        g.save(); g.beginPath(); g.rect(r.x - 12, r.base - (r.base - y + 30) * rise, r.w + 30, (r.base - y + 34) * rise + 2); g.clip();
        body(g, r, T); g.restore();
      }
      var q = seg(p, 0.5, 0.78);
      if (q > 0) { g.save(); g.translate(0, -36 * (1 - back(q))); g.globalAlpha = Math.min(1, q * 3); roof(g, r, T); g.restore(); }
      var sg = seg(p, 0.78, 1);
      if (sg > 0) sign(g, r.sign, r.x + r.w / 2 + (r.kind === 'keep' ? 0 : 0), r.kind === 'keep' ? y + 72 : r.kind === 'tower' ? y + 64 : r.kind === 'dock' ? r.base - 16 : y - 4 + (r.kind === 'farm' ? -6 : 0), 0.9 * back(sg));
    }
    if (glow > 0) {
      g.save(); g.globalAlpha = glow; g.strokeStyle = C.wheat; g.lineWidth = 3; g.setLineDash([5, 4]);
      g.strokeRect(r.x - 6, y - (r.kind === 'tower' ? 44 : 24), r.w + D + 12, r.base - y + (r.kind === 'tower' ? 50 : 30)); g.restore();
    }
  }
  function roomBox(r) { var y = top(r); return { x: r.x - 6, y: y - (r.kind === 'tower' ? 44 : 24), w: r.w + D + 12, h: r.base - y + (r.kind === 'tower' ? 50 : 30) }; };
  var sky = null;
  function bg(g, st) {
    if (!sky || sky.g !== g) { var gr = g.createLinearGradient(0, 0, 0, 200); gr.addColorStop(0, C.sky); gr.addColorStop(1, C.skyLo); sky = { g: g, gr: gr }; }
    g.fillStyle = sky.gr; g.fillRect(-8, -8, W + 16, H + 16);
    g.fillStyle = '#c9d8c0'; g.beginPath(); g.moveTo(-8, 120); g.quadraticCurveTo(60, 70, 140, 110); g.quadraticCurveTo(230, 60, 368, 104); g.lineTo(368, 200); g.lineTo(-8, 200); g.fill();
    g.fillStyle = C.water; g.beginPath(); g.moveTo(336, 146); g.quadraticCurveTo(364, 200, 330, 254); g.quadraticCurveTo(300, 292, 306, 330); g.lineTo(368, 330); g.lineTo(368, 150); g.fill();
    g.fillStyle = C.grass; g.beginPath(); g.moveTo(-8, 160); g.quadraticCurveTo(170, 118, 344, 156); g.quadraticCurveTo(352, 214, 322, 258); g.quadraticCurveTo(296, 296, 300, 330); g.lineTo(-8, 330); g.fill();
    line(g, 1.3); g.beginPath(); g.moveTo(-8, 160); g.quadraticCurveTo(170, 118, 344, 156); g.quadraticCurveTo(352, 214, 322, 258); g.quadraticCurveTo(296, 296, 300, 330); g.stroke();
    g.fillStyle = '#c6b694'; g.beginPath(); g.moveTo(170, 252); g.lineTo(190, 252); g.lineTo(206, 330); g.lineTo(154, 330); g.fill();
  }
  // Walls: the courtyard's front wall with two towers and a gate. walls 0..1 fills the 8 gaps in a fixed order.
  var GAP = [3, 6, 1, 4, 0, 7, 2, 5];
  function walls(g, w) {
    var y = 238, b = 254, x0 = 18, x1 = 342;
    for (var i = 0; i < 8; i++) {
      var sx = i < 4 ? x0 + 14 + i * 32 : 200 + (i - 4) * 32, whole = GAP.indexOf(i) < Math.round(w * 8);
      var top = whole ? y : y + 6 + rnd(i) * 8;
      box(g, sx, top, 32, b - top, C.stone);
      if (whole) crenel(g, sx, top, 32, C.stone);
      else { poly(g, [sx + 6, b + 1, sx + 10, b - 5, sx + 14, b + 1], C.stoneD, 1); }
    }
    [x0, x1 - 22].forEach(function (tx, k) {
      var whole = w >= (k ? 0.5 : 0.25), ty = whole ? y - 24 : y - 8 + k * 4;
      box(g, tx, ty, 22, b - ty, C.stoneL); if (whole) { crenel(g, tx, ty, 22, C.stoneL); }
    });
    var gate = w >= 0.5;
    box(g, 160, y - 8, 9, b - y + 8, C.stoneL); box(g, 191, y - 8, 9, b - y + 8, C.stoneL);
    if (gate) { poly(g, [160, y - 8, 200, y - 8, 200, y - 2, 160, y - 2], C.stone, 1.2); door(g, 170, y, 20, b - y); line(g, 0.8); g.beginPath(); for (var bx = 173; bx < 190; bx += 4) { g.moveTo(bx, y + 4); g.lineTo(bx, b); } g.stroke(); }
  }
  function camp(g, T) {
    poly(g, [150, 214, 168, 186, 186, 214], C.card, 1.3); poly(g, [168, 186, 186, 214, 174, 214], C.stoneD, 1.1); line(g, 1.1); g.beginPath(); g.moveTo(168, 214); g.lineTo(168, 196); g.stroke();
    flag(g, 168, 186, C.blue, T, 0);
    var f = 1 + Math.sin((T || 0) * 9) * 0.12;
    poly(g, [196, 214, 202, 214, 199, 214 - 9 * f], '#f0a040', 1); poly(g, [197.5, 214, 200.5, 214, 199, 214 - 5 * f], C.wheat, 0);
    line(g, 1.2); g.beginPath(); g.moveTo(192, 216); g.lineTo(206, 212); g.moveTo(192, 212); g.lineTo(206, 216); g.stroke();
  }
  function smoke(g, r, T) {
    if (r.kind !== 'forge' && r.sign !== 'cook') return;
    var x = r.kind === 'forge' ? r.x + r.w - 11 : r.x + r.w - 10, y = top(r) - (r.kind === 'forge' ? 20 : 10);
    g.save(); g.fillStyle = '#e4ded2'; line(g, 1);
    for (var i = 0; i < 3; i++) { var a = ((T || 0) * 0.35 + i / 3) % 1; g.globalAlpha = 0.9 * (1 - a); g.beginPath(); g.arc(x + Math.sin(a * 5 + i) * 3, y - a * 26, 3 + a * 4, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.restore();
  }
  function draw(g, st, T) {
    bg(g, st);
    var list = PLOTS.slice().sort(function (a, b) { return a.base - b.base; });
    list.forEach(function (r) { if (r.base <= 215) { var p = st.rooms[r.id] || 0; room(g, r, p, T, (st.glow && st.glow[r.id]) || 0); if (p >= 1) smoke(g, r, T); } });
    if (st.camp) camp(g, T);
    walls(g, st.walls);
    list.forEach(function (r) { if (r.base > 215) room(g, r, st.rooms[r.id] || 0, T, (st.glow && st.glow[r.id]) || 0); });
    if (st.fog > 0) fog(g, st.fog, T);
  };
  // Mist Fen fog: soft bands that thin out as seats light (DESIGN 11). Solid layers, no gradient per frame.
  function fog(g, f, T) {
    g.save(); g.fillStyle = C.fog;
    for (var i = 0; i < 4; i++) {
      var y = 150 + i * 46, dx = Math.sin((T || 0) * 0.3 + i) * 10;
      g.globalAlpha = f * (i % 2 ? 0.3 : 0.4);
      g.beginPath(); g.moveTo(-10, y + 10);
      for (var x = -10; x <= 370; x += 30) g.quadraticCurveTo(x + 15 + dx, y - 9 + (i % 2) * 4, x + 30, y + 2);
      g.lineTo(370, y + 22); g.lineTo(-10, y + 22); g.fill();
    }
    g.restore();
  }
  K24UI.castleArt = { W: W, H: H, PLOTS: PLOTS, draw: draw, box: roomBox, C: C };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
