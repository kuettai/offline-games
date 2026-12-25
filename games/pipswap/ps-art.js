// Pip Swap art: buttons, specials and blockers drawn on a 2D canvas. No images, no fonts. Light only (like Pip Climb
// and Bug Path, an art-led game keeps one palette).
// PSArt.button(g, k, x, y, s, { sp, a, plain }) draws kind k (0-5) centred at x, y in a cell of size s.
// sp: '' | 'zh' | 'zv' | 'snap'. PSArt.spool, felt, lint, knot, thimble, cloth, exit. From the design mock (ps-art.js).
(function () {
  'use strict';
  var KINDS = [
    { name: 'Red round', c: '#d8433b', rim: '#8e211b', holes: 4 },
    { name: 'Yellow square', c: '#e6ad1f', rim: '#8a6206', holes: 4 },
    { name: 'Green flower', c: '#3f9a4f', rim: '#1f5c2a', holes: 2 },
    { name: 'Blue triangle', c: '#2f6fc0', rim: '#173f75', holes: 3 },
    { name: 'Purple heart', c: '#8a4fb8', rim: '#4f2470', holes: 2 },
    { name: 'Brown star', c: '#9a6538', rim: '#58361a', holes: 2 }
  ];
  function path(g, k, x, y, s) {
    var r = s * 0.4, i, a;
    g.beginPath();
    if (k === 0) g.arc(x, y, r, 0, Math.PI * 2);
    else if (k === 1) roundRect(g, x - r * 0.9, y - r * 0.9, r * 1.8, r * 1.8, r * 0.38);
    else if (k === 2) {
      for (i = 0; i < 5; i++) { a = -Math.PI / 2 + i * Math.PI * 2 / 5; g.moveTo(x + Math.cos(a) * r * 0.55 + r * 0.45, y + Math.sin(a) * r * 0.55); g.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.45, 0, Math.PI * 2); }
      g.moveTo(x + r * 0.55, y); g.arc(x, y, r * 0.55, 0, Math.PI * 2);
    } else if (k === 3) { g.moveTo(x, y - r * 0.92); g.lineTo(x + r * 0.95, y + r * 0.72); g.lineTo(x - r * 0.95, y + r * 0.72); g.closePath(); }
    else if (k === 4) {
      g.moveTo(x, y + r * 0.9);
      g.bezierCurveTo(x - r * 1.25, y + r * 0.05, x - r * 0.85, y - r * 1.05, x, y - r * 0.42);
      g.bezierCurveTo(x + r * 0.85, y - r * 1.05, x + r * 1.25, y + r * 0.05, x, y + r * 0.9); g.closePath();
    } else {
      for (i = 0; i < 10; i++) { a = -Math.PI / 2 + i * Math.PI / 5; var rr = i % 2 ? r * 0.5 : r * 1.0; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      g.closePath();
    }
  }
  function roundRect(g, x, y, w, h, r) { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function button(g, k, x, y, s, o) {
    o = o || {}; var K = KINDS[k], fill = K.c, cy = k === 3 ? y + s * 0.04 : k === 4 ? y + s * 0.03 : y;
    g.save(); if (o.a != null) g.globalAlpha = o.a;
    // drop shadow
    g.save(); g.translate(0, s * 0.045); g.fillStyle = 'rgba(0,0,0,.22)'; g.strokeStyle = 'rgba(0,0,0,.22)'; g.lineJoin = 'round'; g.lineWidth = s * 0.12;
    path(g, k, x, cy, s); g.stroke(); g.fill(); g.restore();
    g.lineJoin = 'round'; g.lineWidth = s * 0.12; g.strokeStyle = K.rim; path(g, k, x, cy, s); g.stroke();
    g.fillStyle = fill; g.fill();
    // inner rim: the raised edge of a sewing button
    g.save(); path(g, k, x, cy, s * 0.66); g.lineWidth = s * 0.035; g.strokeStyle = 'rgba(0,0,0,.25)'; g.stroke(); g.restore();
    // shine
    g.save(); path(g, k, x, cy, s); g.clip(); g.globalAlpha = 0.28; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - s * 0.13, cy - s * 0.17, s * 0.2, s * 0.09, -0.6, 0, Math.PI * 2); g.fill(); g.restore();
    if (o.sp !== 'snap' && !o.plain) holes(g, K.holes, x, cy + (k === 3 ? s * 0.06 : 0), s, K.rim);
    if (o.sp === 'zh' || o.sp === 'zv') zip(g, x, y, s, o.sp === 'zv');
    if (o.sp === 'snap') snap(g, x, cy, s, K.rim);
    g.restore();
  }
  function holes(g, n, x, y, s, rim) {
    var d = s * 0.075, pts = n === 4 ? [[-1, -1], [1, -1], [-1, 1], [1, 1]] : n === 3 ? [[0, -1.1], [-1, 0.7], [1, 0.7]] : [[-1, 0], [1, 0]];
    g.fillStyle = rim;
    pts.forEach(function (p) { g.beginPath(); g.arc(x + p[0] * d, y + p[1] * d, s * 0.036, 0, Math.PI * 2); g.fill(); });
    if (n === 4) { g.strokeStyle = 'rgba(250,245,230,.85)'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(x - d, y - d); g.lineTo(x + d, y + d); g.moveTo(x + d, y - d); g.lineTo(x - d, y + d); g.stroke(); }
    if (n === 2) { g.strokeStyle = 'rgba(250,245,230,.85)'; g.lineWidth = s * 0.03; g.beginPath(); g.moveTo(x - d, y); g.lineTo(x + d, y); g.stroke(); }
  }
  // Zip: a zipper band across the button, the way it will clear (row or column), with a pull tab.
  function zip(g, x, y, s, vert) {
    g.save(); g.translate(x, y); if (vert) g.rotate(Math.PI / 2);
    var w = s * 0.92, h = s * 0.2;
    g.fillStyle = '#3a3a3a'; g.beginPath(); roundRect(g, -w / 2, -h / 2, w, h, h * 0.3); g.fill();
    g.fillStyle = '#d9d9d2';
    for (var i = 0; i < 9; i++) { var tx = -w / 2 + s * 0.06 + i * (w - s * 0.12) / 8; g.fillRect(tx - s * 0.022, i % 2 ? -h * 0.42 : -h * 0.05, s * 0.044, h * 0.47); }
    g.fillStyle = '#c9c9c0'; g.strokeStyle = '#555'; g.lineWidth = s * 0.02;
    g.beginPath(); roundRect(g, w / 2 - s * 0.16, -h * 0.75, s * 0.16, h * 1.5, s * 0.03); g.fill(); g.stroke();
    // arrow tips at both ends
    g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = s * 0.02;
    [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(d * (w / 2 + s * 0.08), 0); g.lineTo(d * (w / 2 - s * 0.02), -s * 0.08); g.lineTo(d * (w / 2 - s * 0.02), s * 0.08); g.closePath(); g.fill(); g.stroke(); });
    g.restore();
  }
  // Snap: a press stud in the middle and four short rays: it bursts 3 x 3.
  function snap(g, x, y, s, rim) {
    g.fillStyle = '#e4e4de'; g.strokeStyle = '#4d4d48'; g.lineWidth = s * 0.03;
    g.beginPath(); g.arc(x, y, s * 0.2, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#9d9d96'; g.beginPath(); g.arc(x, y, s * 0.09, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x - s * 0.06, y - s * 0.06, s * 0.035, 0, Math.PI * 2); g.fill();
    g.strokeStyle = rim; g.lineWidth = s * 0.045; g.lineCap = 'round';
    for (var i = 0; i < 4; i++) { var a = Math.PI / 4 + i * Math.PI / 2; g.beginPath(); g.moveTo(x + Math.cos(a) * s * 0.27, y + Math.sin(a) * s * 0.27); g.lineTo(x + Math.cos(a) * s * 0.34, y + Math.sin(a) * s * 0.34); g.stroke(); }
  }
  // Spool: a wooden reel wound with three threads. No kind: it matches nothing; swap it to clear one kind.
  function spool(g, x, y, s, o) {
    o = o || {}; g.save(); if (o.a != null) g.globalAlpha = o.a;
    var w = s * 0.62, h = s * 0.74, e = s * 0.13;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + h / 2 + s * 0.04, w * 0.6, e * 0.5, 0, 0, Math.PI * 2); g.fill();
    var cols = ['#d8433b', '#e6ad1f', '#3f9a4f', '#2f6fc0', '#8a4fb8'];
    var bw = w * 0.82, top = y - h / 2 + e * 0.5, bot = y + h / 2 - e * 0.5;
    for (var i = 0; i < 5; i++) { g.fillStyle = cols[i]; g.fillRect(x - bw / 2, top + i * (bot - top) / 5, bw, (bot - top) / 5 + 0.5); }
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = s * 0.015;
    for (i = 0; i < 6; i++) { var yy = top + s * 0.03 + i * (bot - top) / 6; g.beginPath(); g.moveTo(x - bw / 2, yy); g.lineTo(x + bw / 2, yy + s * 0.06); g.stroke(); }
    [y - h / 2 + e * 0.5, y + h / 2 - e * 0.5].forEach(function (cy) {
      g.fillStyle = '#c99a62'; g.strokeStyle = '#6e4a22'; g.lineWidth = s * 0.03;
      g.beginPath(); g.ellipse(x, cy, w / 2, e / 2 + s * 0.03, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    });
    g.fillStyle = '#6e4a22'; g.beginPath(); g.ellipse(x, y - h / 2 + e * 0.5, s * 0.07, s * 0.035, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // Felt patch under a square: a light patch with a near-black stitched edge (3:1 or more against every button
  // fill); 2 layers is a little darker with a second stitch inside. A button on felt draws FELT_PX smaller a side
  // (feltScale), so a ring of felt shows round every colour (yellow hid the patch: user, 2026-12-25).
  var FELT_PX = 2;
  function feltScale(s) { return 1 - FELT_PX / (s * 0.46); }   // 0.46 s: a button's outer edge from its centre
  function felt(g, x, y, s, n) {
    var p = s * 0.03, lw = Math.max(1.5, s * 0.04), d = p + lw / 2, d2 = d + lw + 1;
    g.fillStyle = n > 1 ? '#9fd0aa' : '#c4e6cb';
    g.beginPath(); roundRect(g, x - s / 2 + p, y - s / 2 + p, s - 2 * p, s - 2 * p, s * 0.14); g.fill();
    g.save(); g.setLineDash([s * 0.08, s * 0.05]); g.lineWidth = lw; g.strokeStyle = '#0c2414';
    g.beginPath(); roundRect(g, x - s / 2 + d, y - s / 2 + d, s - 2 * d, s - 2 * d, s * 0.12); g.stroke();
    if (n > 1) { g.lineDashOffset = s * 0.065; g.lineWidth = lw * 0.8; g.beginPath(); roundRect(g, x - s / 2 + d2, y - s / 2 + d2, s - 2 * d2, s - 2 * d2, s * 0.1); g.stroke(); }
    g.restore();
  }
  // Lint: a fluffy grey ball that fills a square. A match next to it takes off one layer.
  function lint(g, x, y, s, n) {
    var r = s * 0.36, i, a;
    g.fillStyle = '#a9a8a0'; g.strokeStyle = '#6f6e67'; g.lineWidth = s * 0.03;
    g.beginPath();
    for (i = 0; i < 9; i++) { a = i * Math.PI * 2 / 9; g.moveTo(x + Math.cos(a) * r * 0.7 + r * 0.38, y + Math.sin(a) * r * 0.7); g.arc(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, r * 0.38, 0, Math.PI * 2); }
    g.stroke(); g.fill();
    g.beginPath(); g.arc(x, y, r * 0.75, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#d8d7cf'; g.lineWidth = s * 0.025; g.lineCap = 'round';
    for (i = 0; i < 6; i++) { a = i * 1.1; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.3, y + Math.sin(a) * r * 0.3, r * 0.22, a, a + 2); g.stroke(); }
    if (n > 1) { g.fillStyle = '#fff'; g.strokeStyle = '#333'; g.lineWidth = s * 0.025; g.beginPath(); g.arc(x + r * 0.78, y - r * 0.78, s * 0.12, 0, Math.PI * 2); g.fill(); g.stroke(); g.fillStyle = '#222'; g.font = '700 ' + Math.round(s * 0.17) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), x + r * 0.78, y - r * 0.76); }
  }
  // Knot: thread tied round a button. The button still matches; the first match cuts the knot.
  function knot(g, x, y, s) {
    g.save(); g.strokeStyle = '#f5efe0'; g.lineWidth = s * 0.075; g.lineCap = 'round';
    var r = s * 0.46;
    g.beginPath(); g.moveTo(x - r, y - r * 0.55); g.quadraticCurveTo(x, y + r * 0.2, x + r, y - r * 0.6); g.moveTo(x - r, y + r * 0.6); g.quadraticCurveTo(x, y - r * 0.2, x + r, y + r * 0.55); g.stroke();
    g.strokeStyle = '#7a4b2a'; g.lineWidth = s * 0.035;
    g.beginPath(); g.moveTo(x - r, y - r * 0.55); g.quadraticCurveTo(x, y + r * 0.2, x + r, y - r * 0.6); g.moveTo(x - r, y + r * 0.6); g.quadraticCurveTo(x, y - r * 0.2, x + r, y + r * 0.55); g.stroke();
    g.fillStyle = '#7a4b2a'; g.beginPath(); g.arc(x, y, s * 0.08, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(x - s * 0.12, y + s * 0.02, s * 0.08, s * 0.04, 0.5, 0, Math.PI * 2); g.ellipse(x + s * 0.12, y + s * 0.02, s * 0.08, s * 0.04, -0.5, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // Thimble: falls like a button; it leaves the board through the bottom row's exit marks.
  function thimble(g, x, y, s, o) {
    o = o || {}; g.save(); if (o.a != null) g.globalAlpha = o.a;
    var w = s * 0.56, h = s * 0.66, t = y - h / 2, b = y + h / 2;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, b + s * 0.03, w * 0.55, s * 0.05, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#c5c8cf'; g.strokeStyle = '#4b4f57'; g.lineWidth = s * 0.035;
    g.beginPath(); g.moveTo(x - w / 2, b); g.lineTo(x - w * 0.42, t + w * 0.35); g.quadraticCurveTo(x, t - w * 0.12, x + w * 0.42, t + w * 0.35); g.lineTo(x + w / 2, b); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#8d929c';
    for (var r = 0; r < 4; r++) for (var c = -2; c <= 2; c++) { if (r === 0 && Math.abs(c) > 1) continue; g.beginPath(); g.arc(x + c * w * 0.16 + (r % 2) * w * 0.08, t + w * 0.32 + r * h * 0.13, s * 0.022, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#e8eaee'; g.fillRect(x - w / 2, b - s * 0.09, w, s * 0.09); g.strokeRect(x - w / 2, b - s * 0.09, w, s * 0.09);
    g.globalAlpha = (o.a != null ? o.a : 1) * 0.5; g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - w * 0.22, y - h * 0.05, w * 0.06, h * 0.25, 0.1, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // The board: a linen square with a stitched edge; '.' squares are holes in the shape.
  function cloth(g, L, ox, oy, s) {
    var R = L.rows.length, C = L.rows[0].length, r, c;
    g.save();
    g.fillStyle = '#f3ecdc'; g.strokeStyle = '#b9a986'; g.lineWidth = 2;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (L.rows[r][c] !== '.') { g.fillRect(ox + c * s - 1, oy + r * s - 1, s + 2, s + 2); }
    // weave lines
    g.strokeStyle = 'rgba(120,90,40,.08)'; g.lineWidth = 1;
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (L.rows[r][c] !== '.') {
      for (var k = 1; k < 4; k++) { g.beginPath(); g.moveTo(ox + c * s, oy + r * s + k * s / 4); g.lineTo(ox + c * s + s, oy + r * s + k * s / 4); g.moveTo(ox + c * s + k * s / 4, oy + r * s); g.lineTo(ox + c * s + k * s / 4, oy + r * s + s); g.stroke(); }
    }
    // checker tint so squares read
    g.fillStyle = 'rgba(120,90,40,.06)';
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (L.rows[r][c] !== '.' && (r + c) % 2) g.fillRect(ox + c * s, oy + r * s, s, s);
    // stitched edge on the outside of the shape
    g.setLineDash([5, 4]); g.lineWidth = 2; g.strokeStyle = '#a0743c';
    var open = function (rr, cc) { return rr >= 0 && rr < R && cc >= 0 && cc < C && L.rows[rr][cc] !== '.'; };
    g.beginPath();
    for (r = 0; r < R; r++) for (c = 0; c < C; c++) if (open(r, c)) {
      var x = ox + c * s, y = oy + r * s, i = 4;
      if (!open(r - 1, c)) { g.moveTo(x, y + i); g.lineTo(x + s, y + i); }
      if (!open(r + 1, c)) { g.moveTo(x, y + s - i); g.lineTo(x + s, y + s - i); }
      if (!open(r, c - 1)) { g.moveTo(x + i, y); g.lineTo(x + i, y + s); }
      if (!open(r, c + 1)) { g.moveTo(x + s - i, y); g.lineTo(x + s - i, y + s); }
    }
    g.stroke(); g.restore();
  }
  // Exit marks under the columns where thimbles leave.
  function exit(g, x, y, s) {
    g.save(); g.fillStyle = '#a0743c';
    g.beginPath(); g.moveTo(x - s * 0.14, y); g.lineTo(x + s * 0.14, y); g.lineTo(x, y + s * 0.14); g.closePath(); g.fill(); g.restore();
  }
  // v1.179.0 World 3 and 4 (design offline-apps-design/match3-game/world3). A double knot: two crossed threads and a 2.
  function knot2(g, x, y, s) {
    knot(g, x, y, s);
    g.save(); g.translate(x, y); g.rotate(Math.PI / 2); knot(g, 0, 0, s * 0.9); g.restore();
    badge(g, x + s * 0.3, y - s * 0.3, s, '2', '#7a4b2a');
  }
  function badge(g, x, y, s, t, ink) {
    g.save(); g.fillStyle = '#fff'; g.strokeStyle = ink; g.lineWidth = s * 0.035;
    g.beginPath(); g.arc(x, y, s * 0.15, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = ink; g.font = '800 ' + Math.round(s * 0.2) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(t, x, y + s * 0.01); g.restore();
  }
  // Mildew: a damp green-grey patch that fills a square and grows; dark spots.
  function mold(g, x, y, s) {
    var r = s * 0.42, i, a;
    g.save(); g.fillStyle = '#9fb08a'; g.strokeStyle = '#5f7350'; g.lineWidth = s * 0.03;
    g.beginPath();
    for (i = 0; i <= 12; i++) { a = i * Math.PI / 6; var rr = r * (i % 2 ? 0.86 : 1); if (i) g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else g.moveTo(x + rr, y); }
    g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#6d8259';
    [[-0.18, -0.12, 0.09], [0.16, -0.18, 0.06], [0.1, 0.14, 0.1], [-0.2, 0.18, 0.05], [0.24, 0.04, 0.04]].forEach(function (d) { g.beginPath(); g.arc(x + d[0] * s, y + d[1] * s, d[2] * s, 0, Math.PI * 2); g.fill(); });
    g.restore();
  }
  // A bobbin: a button wound with red thread, its count on a tag. Low counts turn the tag red.
  function bobbin(g, x, y, s, n) {
    g.save(); g.strokeStyle = '#c0392b'; g.lineWidth = s * 0.05; g.lineCap = 'round';
    for (var i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x - s * 0.38, y + i * s * 0.1 - s * 0.05); g.lineTo(x + s * 0.38, y + i * s * 0.1 + s * 0.05); g.stroke(); }
    g.restore();
    badge(g, x + s * 0.28, y - s * 0.28, s * 1.25, String(n), n <= 3 ? '#c0392b' : '#333');
  }
  // A needle eye: an oval slot at a square's bottom (the way in) or top (the way out), one colour a pair.
  var EYE = ['#2f6fc0', '#8e44ad', '#16a085', '#d35400'];
  function eye(g, x, y, s, out, k) {
    g.save(); g.fillStyle = '#5b5b5b'; g.strokeStyle = EYE[k % EYE.length]; g.lineWidth = s * 0.06;
    var yy = out ? y - s * 0.44 : y + s * 0.44;
    g.beginPath(); g.ellipse(x, yy, s * 0.22, s * 0.07, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.restore();
  }
  window.PSArt = { KINDS: KINDS, button: button, spool: spool, felt: felt, feltScale: feltScale, FELT_PX: FELT_PX, lint: lint, knot: knot, knot2: knot2, mold: mold, bobbin: bobbin, eye: eye, EYE: EYE, badge: badge, thimble: thimble, cloth: cloth, exit: exit, roundRect: roundRect };
})();
