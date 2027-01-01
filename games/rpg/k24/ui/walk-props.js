// Pip Knights24 walk maps: props, people and the things you tap (doors, locks, keys, levers, chests, foe marks,
// exits), ported from the walk-maps mock, plus the k24 parts (camp, boss, mills, hives, stilts, gears...). K24UI.WP.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var WT = K24UI.WT;
var WP = (function () {
  var T = WT.T, line = WT.line, rr = WT.rr, shadow = WT.shadow;
  function fillStroke(g, f, w) { g.fillStyle = f; g.fill(); line(g, w || 2); g.stroke(); }
  function shade(hex, k) { var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255; var f = function (c) { return Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); }; return 'rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')'; }

  // A house in 3/4 view: w tiles wide, h tiles tall (roof rows + 1 front-wall row). Door tile = x + d.
  function house(g, th, p) {
    var x = p.x * T, y = p.y * T, w = p.w * T, hh = p.h * T, roof = p.roof || th.roof[0], wall = p.wall || th.houseWall || '#efe2c2';
    var fy = y + hh - T * 1.15;
    shadow(g, x + w / 2, y + hh, w * 0.52);
    if (p.stilts) { g.strokeStyle = '#5a3a22'; g.lineWidth = 3; g.beginPath(); for (var si = 0; si <= p.w; si++) { g.moveTo(x + 4 + si * (w - 8) / p.w, y + hh - 6); g.lineTo(x + 4 + si * (w - 8) / p.w + (p.burnt && si % 2 ? 5 : 0), y + hh + 8); } g.stroke(); }
    if (p.burnt) { burnt(g, th, p, x, y, w, hh, fy); return; }
    g.beginPath(); g.rect(x + 2, fy, w - 4, T * 1.15); fillStroke(g, wall);
    // roof: slab seen from above-front, eave band at the bottom
    g.beginPath(); g.moveTo(x - 3, fy + 4); g.lineTo(x + 4, y + 6); g.lineTo(x + w - 4, y + 6); g.lineTo(x + w + 3, fy + 4); g.closePath(); fillStroke(g, roof);
    g.fillStyle = shade(roof, -0.22); g.beginPath(); g.moveTo(x - 3, fy + 4); g.lineTo(x - 1, fy - 5); g.lineTo(x + w + 1, fy - 5); g.lineTo(x + w + 3, fy + 4); g.closePath(); g.fill(); line(g, 2); g.stroke();
    g.strokeStyle = shade(roof, -0.3); g.lineWidth = 1.2; g.beginPath();
    var step = p.thatch ? 5 : 8;
    for (var i = x + 8; i < x + w - 6; i += step) { g.moveTo(i, y + 9); g.lineTo(i + (i - x - w / 2) * 0.05, fy - 7); }
    g.stroke();
    line(g, 2); g.beginPath(); g.moveTo(x + 6, y + 6 + (fy - y) * 0.35); g.lineTo(x + w - 6, y + 6 + (fy - y) * 0.35); g.stroke();
    if (p.chimney) { g.beginPath(); g.rect(x + w - 20, y - 4, 9, 16); fillStroke(g, shade(wall, -0.25)); }
    // door and windows
    var dx = x + (p.d != null ? p.d : Math.floor(p.w / 2)) * T;
    g.beginPath(); g.moveTo(dx + 8, fy + T * 1.15); g.lineTo(dx + 8, fy + 14); g.arc(dx + 16, fy + 14, 8, Math.PI, 0); g.lineTo(dx + 24, fy + T * 1.15); fillStroke(g, p.doorCol || '#7a4a2c');
    for (var k = 0; k < p.w; k++) { if (x + k * T === dx) continue; g.beginPath(); g.rect(x + k * T + 9, fy + 10, 14, 12); fillStroke(g, p.lit ? '#ffd873' : (th.window || '#a7bccf'), 1.6); g.beginPath(); g.moveTo(x + k * T + 16, fy + 10); g.lineTo(x + k * T + 16, fy + 22); line(g, 1.2); g.stroke(); }
    if (p.sign) sign(g, dx + 16, fy - 2, p.sign, p.signCol || '#b8392c');
  }
  function burnt(g, th, p, x, y, w, hh, fy) {
    g.beginPath(); g.rect(x + 2, fy + 8, w - 4, T * 1.15 - 8); fillStroke(g, '#6a5a4e');
    g.strokeStyle = '#2f2520'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath();
    g.moveTo(x + 6, fy + 8); g.lineTo(x + 10, y + 14); g.moveTo(x + w - 6, fy + 8); g.lineTo(x + w - 14, y + 20);
    g.moveTo(x + 10, y + 14); g.lineTo(x + w * 0.55, y + 8); g.moveTo(x + w * 0.4, fy + 4); g.lineTo(x + w * 0.62, y + 22); g.stroke();
    g.fillStyle = '#2f2520'; g.beginPath(); g.rect(x + w / 2 - 8, fy + 14, 16, T * 1.15 - 14); g.fill();
    g.fillStyle = th.ember || '#e0743a'; for (var i = 0; i < 4; i++) { g.beginPath(); g.arc(x + 10 + i * (w - 20) / 3, fy + 10 + (i % 2) * 6, 2.2, 0, 7); g.fill(); }
  }
  function sign(g, cx, cy, txt, col) {
    g.font = '700 9px system-ui, sans-serif'; var w = Math.max(24, g.measureText(txt).width + 10);
    rr(g, cx - w / 2, cy - 7, w, 14, 3); fillStroke(g, col, 1.6);
    g.fillStyle = '#fffcf4'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, cy + 0.5);
  }
  function label(g, cx, cy, txt, opt) {
    opt = opt || {}; g.font = '700 10px system-ui, sans-serif'; var w = g.measureText(txt).width + 12;
    rr(g, cx - w / 2, cy - 8, w, 16, 8); g.fillStyle = opt.bg || 'rgba(255,252,244,.95)'; g.fill(); line(g, 1.6); g.stroke();
    g.fillStyle = opt.fg || WT.INK; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, cx, cy + 0.5);
  }

  // People: chibi, 3/4 view. look = { coat, coat2, hair, skin, hat, scarf, cape, tool }
  function person(g, cx, by, L, dir, step, opt) {
    opt = opt || {}; var bob = step ? Math.abs(Math.sin(step * Math.PI)) * 2 : 0, s = opt.s || 1;
    g.save(); g.translate(cx, by - bob); g.scale(s, s);
    shadow(g, 0, bob, 9);
    if (L.cape) { g.beginPath(); g.moveTo(-9, -16); g.lineTo(-11, -1); g.lineTo(11, -1); g.lineTo(9, -16); g.closePath(); fillStroke(g, L.cape); }
    var lf = step ? Math.sin(step * Math.PI * 2) * 2.5 : 0;
    g.beginPath(); g.rect(-6 + lf * 0.3, -6, 4.5, 7); fillStroke(g, L.legs || '#4b3a2c', 1.6); g.beginPath(); g.rect(1.5 - lf * 0.3, -6, 4.5, 7); fillStroke(g, L.legs || '#4b3a2c', 1.6);
    rr(g, -9, -19, 18, 15, 5); fillStroke(g, L.coat);
    if (L.coat2) { g.fillStyle = L.coat2; g.fillRect(-8, -9, 16, 3); }
    if (L.scarf) { g.beginPath(); g.moveTo(-8, -19); g.lineTo(8, -19); g.lineTo(8, -15); g.lineTo(-8, -15); g.closePath(); fillStroke(g, L.scarf, 1.6); if (dir !== 'up') { g.beginPath(); g.moveTo(5, -16); g.lineTo(11 + bob, -10); g.lineTo(7, -9); g.closePath(); fillStroke(g, L.scarf, 1.4); } }
    g.beginPath(); g.arc(0, -27, 9.5, 0, 7); fillStroke(g, L.skin || '#f4d2b0');
    // hair
    g.fillStyle = L.hair; g.beginPath();
    if (dir === 'up') { g.arc(0, -27, 9.6, 0, 7); } else { g.arc(0, -29, 9.6, Math.PI * 1.02, Math.PI * 1.98); g.lineTo(6, -28); g.lineTo(2, -31); g.lineTo(-3, -28); g.lineTo(-8, -28); }
    g.closePath(); g.fill(); line(g, 2); g.stroke();
    if (dir !== 'up') {
      g.fillStyle = WT.INK; var ex = dir === 'left' ? -3 : dir === 'right' ? 3 : 0;
      g.beginPath(); g.ellipse(-3.5 + ex, -25, 1.4, 2, 0, 0, 7); g.ellipse(3.5 + ex, -25, 1.4, 2, 0, 0, 7); g.fill();
    }
    if (L.hat === 'wide') { g.beginPath(); g.ellipse(0, -34, 15, 4.5, 0, 0, 7); fillStroke(g, L.hatCol || '#7a5536'); g.beginPath(); g.moveTo(-7, -34); g.lineTo(-5, -42); g.lineTo(5, -42); g.lineTo(7, -34); g.closePath(); fillStroke(g, L.hatCol || '#7a5536'); }
    if (L.hat === 'helm') { g.beginPath(); g.arc(0, -29, 10, Math.PI, 0); g.lineTo(10, -26); g.lineTo(-10, -26); g.closePath(); fillStroke(g, L.hatCol || '#9aa3ab'); }
    if (L.hat === 'hood') { g.beginPath(); g.arc(0, -28, 11, Math.PI * 0.9, Math.PI * 2.1); fillStroke(g, L.hatCol || L.coat); }
    if (L.tool === 'pole') { line(g, 2); g.strokeStyle = '#8a5a34'; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, -2); g.lineTo(12, -44); g.stroke(); }
    g.restore();
  }
  // Hero ring (where you are) drawn under Aled
  function heroRing(g, cx, cy, col) { g.strokeStyle = col || '#4b6b8c'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(cx, cy, 13, 5, 0, 0, 7); g.stroke(); }

  function chest(g, cx, by, open, th) {
    shadow(g, cx, by, 12);
    g.beginPath(); g.rect(cx - 11, by - 14, 22, 13); fillStroke(g, '#a0642f');
    if (open) { g.beginPath(); g.moveTo(cx - 11, by - 14); g.lineTo(cx - 9, by - 23); g.lineTo(cx + 9, by - 23); g.lineTo(cx + 11, by - 14); g.closePath(); fillStroke(g, '#5a3a22'); }
    else { g.beginPath(); g.moveTo(cx - 11, by - 14); g.quadraticCurveTo(cx, by - 24, cx + 11, by - 14); g.closePath(); fillStroke(g, '#b8743a'); }
    g.fillStyle = '#d8a43a'; g.fillRect(cx - 11, by - 10, 22, 3); g.beginPath(); g.rect(cx - 3, by - 13, 6, 6); fillStroke(g, '#f1d68e', 1.4);
  }
  function lever(g, cx, by, on) {
    shadow(g, cx, by, 9);
    g.beginPath(); g.rect(cx - 8, by - 8, 16, 7); fillStroke(g, '#6e5a48');
    line(g, 3); g.beginPath(); g.moveTo(cx, by - 6); g.lineTo(cx + (on ? 9 : -9), by - 22); g.stroke();
    g.beginPath(); g.arc(cx + (on ? 9 : -9), by - 22, 4, 0, 7); fillStroke(g, on ? '#5f8a3a' : '#b8392c', 1.6);
  }
  function key(g, cx, cy, s) {
    g.save(); g.translate(cx, cy); g.scale(s || 1, s || 1);
    g.beginPath(); g.arc(-5, 0, 5, 0, 7); fillStroke(g, '#d8a43a', 1.8); g.fillStyle = '#fffcf4'; g.beginPath(); g.arc(-5, 0, 1.8, 0, 7); g.fill();
    g.beginPath(); g.rect(0, -1.6, 11, 3.2); fillStroke(g, '#d8a43a', 1.6); g.beginPath(); g.rect(7, 1.6, 2.5, 3); g.rect(10, 1.6, 2.5, 4); fillStroke(g, '#d8a43a', 1.2);
    g.restore();
  }
  // A gate set in a wall row: drawn over its tile. open = 0..1
  function gate(g, px, py, open, kind, th) {
    var fy = py + T * 0.42 - (open || 0) * T * 0.5;
    g.fillStyle = 'rgba(30,20,12,.55)'; g.fillRect(px + 3, py + T * 0.42, T - 6, T * 0.58);
    g.save(); g.beginPath(); g.rect(px, py - 6, T, T + 6); g.clip();
    g.strokeStyle = '#4a3d35'; g.lineWidth = 3;
    for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(px + 6 + i * 7, fy); g.lineTo(px + 6 + i * 7, fy + T * 0.58); g.stroke(); }
    g.beginPath(); g.moveTo(px + 3, fy + 5); g.lineTo(px + T - 3, fy + 5); g.moveTo(px + 3, fy + T * 0.5); g.lineTo(px + T - 3, fy + T * 0.5); g.stroke();
    g.restore();
    if ((open || 0) < 0.5) {
      if (kind === 'key') { rr(g, px + 10, py + T * 0.55, 12, 11, 2); fillStroke(g, '#d8a43a', 1.6); g.strokeStyle = WT.INK; g.lineWidth = 1.8; g.beginPath(); g.arc(px + 16, py + T * 0.55, 4, Math.PI, 0); g.stroke(); }
      if (kind === 'lever') { g.beginPath(); g.arc(px + 16, py + T * 0.7, 5, 0, 7); fillStroke(g, '#b8392c', 1.6); }
    }
  }
  // Open doorway / arch in a wall row (leads to another room)
  function arch(g, px, py, th, dark) {
    g.beginPath(); g.moveTo(px + 5, py + T); g.lineTo(px + 5, py + T * 0.55); g.arc(px + 16, py + T * 0.55, 11, Math.PI, 0); g.lineTo(px + 27, py + T); g.closePath();
    g.fillStyle = dark || 'rgba(30,20,12,.62)'; g.fill(); line(g, 2); g.stroke();
  }
  function doorway(g, px, py, side) {
    var gr = g.createLinearGradient(px, py, side === 'w' ? px + T : side === 'e' ? px : px, side === 's' ? py : py + T);
    if (side === 'w' || side === 'e') gr = g.createLinearGradient(side === 'w' ? px : px + T, 0, side === 'w' ? px + T : px, 0);
    else gr = g.createLinearGradient(0, py + T, 0, py);
    gr.addColorStop(0, 'rgba(30,20,12,.7)'); gr.addColorStop(1, 'rgba(30,20,12,0)'); g.fillStyle = gr; g.fillRect(px, py, T, T);
    g.strokeStyle = 'rgba(255,252,244,.9)'; g.lineWidth = 2.4; g.lineCap = 'round'; var c = { w: [px + 12, py + 16, -1, 0], e: [px + 20, py + 16, 1, 0], s: [px + 16, py + 20, 0, 1] }[side] || [px + 16, py + 12, 0, -1];
    g.beginPath(); g.moveTo(c[0] - c[3] * 5 - c[2] * 0, c[1] - c[2] * 5); g.lineTo(c[0] + c[2] * 4, c[1] + c[3] * 4); g.lineTo(c[0] + c[3] * 5, c[1] + c[2] * 5); g.stroke();
  }
  function stairs(g, px, py, down) {
    g.fillStyle = down ? '#4a3d35' : '#d9cdb3'; g.fillRect(px + 3, py + 3, T - 6, T - 6);
    for (var i = 0; i < 4; i++) { g.fillStyle = down ? 'rgba(255,255,255,' + (0.35 - i * 0.08) + ')' : 'rgba(59,38,23,' + (0.1 + i * 0.07) + ')'; g.fillRect(px + 3, py + 3 + i * 6.5, T - 6, 5); }
    line(g, 2); g.strokeRect(px + 3, py + 3, T - 6, T - 6);
  }
  // Foe mark: the route board's crossed-swords stop, on the floor. fought = check + "30%"
  function foe(g, cx, cy, fought, time, calm) {
    var pulse = calm || fought ? 0 : (Math.sin((time || 0) * 0.005) + 1) * 0.5;
    g.beginPath(); g.arc(cx, cy, 12 + pulse * 1.5, 0, 7); g.fillStyle = fought ? '#efe6d2' : '#fffcf4'; g.fill(); line(g, 2); g.stroke();
    g.strokeStyle = fought ? '#8a7a68' : '#b8392c'; g.lineWidth = 2.6; g.beginPath(); g.arc(cx, cy, 15 + pulse * 2, 0, 7); g.stroke();
    line(g, 2.2); g.beginPath(); g.moveTo(cx - 6, cy - 6); g.lineTo(cx + 6, cy + 6); g.moveTo(cx + 6, cy - 6); g.lineTo(cx - 6, cy + 6); g.stroke();
    if (fought) { g.beginPath(); g.arc(cx + 11, cy - 11, 6, 0, 7); fillStroke(g, '#5f8a3a', 1.4); g.strokeStyle = '#fff'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(cx + 8, cy - 11); g.lineTo(cx + 10.5, cy - 8.5); g.lineTo(cx + 14, cy - 14); g.stroke(); label(g, cx, cy + 20, '30%', { bg: '#efe6d2' }); }
    else { g.beginPath(); g.arc(cx + 11, cy - 12, 6, 0, 7); fillStroke(g, '#b8392c', 1.4); g.fillStyle = '#fff'; g.font = '900 9px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('!', cx + 11, cy - 11.5); }
  }
  // Exit chip back to a route-board stop
  function exit(g, cx, cy, txt, dir) {
    g.beginPath(); g.arc(cx, cy, 12, 0, 7); fillStroke(g, '#4b6b8c');
    g.strokeStyle = '#fff'; g.lineWidth = 2.6; g.beginPath();
    var a = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[dir || 'down'];
    g.save(); g.translate(cx, cy); g.rotate(a); g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(1, -4); g.lineTo(5, 0); g.lineTo(1, 4); g.stroke(); g.restore();
    if (txt) label(g, cx, cy + (dir === 'down' ? -22 : 22), txt, { bg: '#f1d68e' });
  }

  // Small props. Each (g, th, p) at tile p.x, p.y.
  var K = {};
  K.stall = function (g, th, p) { var x = p.x * T, y = p.y * T, w = (p.w || 2) * T; shadow(g, x + w / 2, y + T, w * 0.5);
    g.beginPath(); g.rect(x + 3, y + 14, w - 6, T - 14); fillStroke(g, '#c99b63');
    for (var i = 0; i < 6; i++) { g.beginPath(); g.rect(x + i * w / 6, y - 2, w / 6, 14); g.fillStyle = i % 2 ? '#fffcf4' : (p.col || '#b8392c'); g.fill(); }
    line(g, 2); g.strokeRect(x, y - 2, w, 14);
    if (p.goods) { for (var k = 0; k < 4; k++) { g.beginPath(); g.arc(x + 10 + k * (w - 20) / 3, y + 17, 3.5, 0, 7); fillStroke(g, p.goods, 1.2); } } };
  K.crate = function (g, th, p) { var x = p.x * T + 5, y = p.y * T + 6; shadow(g, x + 11, y + 22, 12); g.beginPath(); g.rect(x, y, 22, 20); fillStroke(g, '#c08c55'); line(g, 1.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + 22, y + 20); g.moveTo(x + 22, y); g.lineTo(x, y + 20); g.stroke(); };
  K.barrel = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 28; shadow(g, cx, by, 10); rr(g, cx - 9, by - 22, 18, 22, 6); fillStroke(g, '#a86e3c'); g.fillStyle = '#6e5a48'; g.fillRect(cx - 9, by - 17, 18, 2.5); g.fillRect(cx - 9, by - 7, 18, 2.5); };
  K.lamp = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 29; shadow(g, cx, by, 6); line(g, 3); g.beginPath(); g.moveTo(cx, by); g.lineTo(cx, by - 30); g.stroke(); rr(g, cx - 5, by - 38, 10, 10, 2); fillStroke(g, '#ffd873', 1.6); };
  K.torch = function (g, th, p) { var cx = p.x * T + 16, y = p.y * T + 12; g.beginPath(); g.rect(cx - 2, y, 4, 10); fillStroke(g, '#6e5a48', 1.4); g.beginPath(); g.moveTo(cx - 4, y); g.quadraticCurveTo(cx, y - 12, cx + 4, y); g.closePath(); fillStroke(g, '#f0a040', 1.4); };
  K.well = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 28; shadow(g, cx, by, 14); g.beginPath(); g.ellipse(cx, by - 8, 13, 7, 0, 0, 7); fillStroke(g, th.wall || '#b7ab97'); g.fillStyle = p.dry ? '#4a3d35' : '#5f8fa8'; g.beginPath(); g.ellipse(cx, by - 10, 8, 4, 0, 0, 7); g.fill(); if (!p.dry) { line(g, 2); g.beginPath(); g.moveTo(cx - 11, by - 10); g.lineTo(cx - 11, by - 30); g.lineTo(cx + 11, by - 30); g.lineTo(cx + 11, by - 10); g.stroke(); } };
  K.signpost = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 29; line(g, 3); g.beginPath(); g.moveTo(cx, by); g.lineTo(cx, by - 24); g.stroke(); rr(g, cx - 12, by - 30, 24, 11, 2); fillStroke(g, p.burnt ? '#5a4a40' : '#c99b63', 1.6); };
  K.fence = function (g, th, p) { var x = p.x * T, y = p.y * T + 14, w = (p.w || 1) * T; line(g, 2); g.strokeStyle = p.burnt ? '#2f2520' : WT.INK; g.beginPath(); g.moveTo(x, y + 4); g.lineTo(x + w, y + 4); g.moveTo(x, y + 11); g.lineTo(x + w, y + 11); for (var i = 4; i < w; i += 10) { if (p.burnt && WT.h(i, y) < 0.4) continue; g.moveTo(x + i, y - 2); g.lineTo(x + i, y + 15); } g.stroke(); };
  K.boat = function (g, th, p) { var x = p.x * T, y = p.y * T + 8, w = (p.w || 2) * T; g.beginPath(); g.moveTo(x + 2, y + 4); g.lineTo(x + w - 2, y + 4); g.lineTo(x + w - 10, y + 18); g.lineTo(x + 10, y + 18); g.closePath(); fillStroke(g, p.col || '#a86e3c'); g.fillStyle = '#6e5a48'; g.fillRect(x + 8, y + 8, w - 16, 3); if (p.mast) { line(g, 2.5); g.beginPath(); g.moveTo(x + w / 2, y + 6); g.lineTo(x + w / 2, y - 28); g.stroke(); g.beginPath(); g.moveTo(x + w / 2 + 2, y - 26); g.lineTo(x + w / 2 + 20, y); g.lineTo(x + w / 2 + 2, y); g.closePath(); fillStroke(g, '#fffcf4'); } };
  K.tent = function (g, th, p) { var cx = p.x * T + 24, by = p.y * T + 30; shadow(g, cx, by, 24); g.beginPath(); g.moveTo(cx - 24, by); g.lineTo(cx, by - 30); g.lineTo(cx + 24, by); g.closePath(); fillStroke(g, p.col || '#dcc9a0'); g.beginPath(); g.moveTo(cx - 6, by); g.lineTo(cx, by - 16); g.lineTo(cx + 6, by); g.closePath(); fillStroke(g, '#5a3a22', 1.4); };
  K.banner = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 29; line(g, 2.5); g.beginPath(); g.moveTo(cx, by); g.lineTo(cx, by - 40); g.stroke(); g.beginPath(); g.moveTo(cx, by - 40); g.lineTo(cx + 16, by - 40); g.lineTo(cx + 16, by - 20); g.lineTo(cx + 8, by - 25); g.lineTo(cx, by - 20); g.closePath(); fillStroke(g, p.col || '#b8392c', 1.6); g.fillStyle = '#d8a43a'; g.beginPath(); g.arc(cx + 8, by - 33, 3, 0, 7); g.fill(); };
  K.anvil = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 27; shadow(g, cx, by, 11); g.beginPath(); g.moveTo(cx - 12, by - 14); g.lineTo(cx + 12, by - 14); g.lineTo(cx + 7, by - 8); g.lineTo(cx + 5, by); g.lineTo(cx - 5, by); g.lineTo(cx - 7, by - 8); g.closePath(); fillStroke(g, '#6f7780'); };
  K.column = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 30, hh = p.broken ? 20 : 44; shadow(g, cx, by, 11); g.beginPath(); g.rect(cx - 8, by - hh, 16, hh); fillStroke(g, th.wall); g.fillStyle = 'rgba(59,38,23,.15)'; g.fillRect(cx + 2, by - hh, 6, hh); g.beginPath(); g.rect(cx - 11, by - hh - 5, 22, 6); fillStroke(g, th.wallTop); if (p.broken) { g.beginPath(); g.moveTo(cx - 11, by - hh - 5); g.lineTo(cx - 3, by - hh - 11); g.lineTo(cx + 4, by - hh - 6); g.lineTo(cx + 11, by - hh - 9); g.stroke(); } };
  K.ember = function (g, th, p, time) { var cx = p.x * T + 16, cy = p.y * T + 22, f = Math.sin((time || 0) * 0.006 + p.x) * 0.5 + 0.5; g.fillStyle = 'rgba(224,116,58,' + (0.22 + f * 0.18) + ')'; g.beginPath(); g.ellipse(cx, cy, 14, 7, 0, 0, 7); g.fill(); g.fillStyle = '#3a2e28'; g.beginPath(); g.ellipse(cx, cy, 10, 4, 0, 0, 7); g.fill(); g.fillStyle = '#f0a040'; for (var i = 0; i < 3; i++) { g.beginPath(); g.arc(cx - 5 + i * 5, cy - 1 - f * 2 * (i % 2), 1.8, 0, 7); g.fill(); } };
  K.smoke = function (g, th, p, time) { var cx = p.x * T + 16, cy = p.y * T + 10; for (var i = 0; i < 3; i++) { var t = (((time || 0) * 0.0004 + i / 3) % 1); g.fillStyle = 'rgba(110,100,92,' + (0.35 * (1 - t)) + ')'; g.beginPath(); g.arc(cx + Math.sin(t * 5 + i) * 6, cy - t * 40, 6 + t * 10, 0, 7); g.fill(); } };
  K.ore = function (g, th, p, time) { var cx = p.x * T + 16, by = p.y * T + 28, gl = (Math.sin((time || 0) * 0.003 + p.x * 2) + 1) / 2; g.fillStyle = 'rgba(138,107,184,' + (0.15 + gl * 0.15) + ')'; g.beginPath(); g.arc(cx, by - 10, 16, 0, 7); g.fill(); var c = th.rune || '#8a6bb8'; [[-6, 0, 14], [3, -2, 20], [8, 1, 11]].forEach(function (q) { g.beginPath(); g.moveTo(cx + q[0] - 4, by); g.lineTo(cx + q[0], by - q[2]); g.lineTo(cx + q[0] + 4, by); g.closePath(); fillStroke(g, c, 1.6); }); };
  K.cart = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 26; shadow(g, cx, by + 2, 14); g.beginPath(); g.moveTo(cx - 14, by - 18); g.lineTo(cx + 14, by - 18); g.lineTo(cx + 11, by - 5); g.lineTo(cx - 11, by - 5); g.closePath(); fillStroke(g, '#7a7068'); g.fillStyle = '#4a3d35'; g.beginPath(); g.arc(cx - 7, by - 3, 4, 0, 7); g.arc(cx + 7, by - 3, 4, 0, 7); g.fill(); g.fillStyle = '#9b9182'; g.beginPath(); g.ellipse(cx, by - 18, 11, 4, 0, 0, 7); g.fill(); };
  K.grave = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 28; shadow(g, cx, by, 9); g.beginPath(); g.moveTo(cx - 8, by); g.lineTo(cx - 8, by - 14); g.arc(cx, by - 14, 8, Math.PI, 0); g.lineTo(cx + 8, by); g.closePath(); fillStroke(g, th.rock || '#b7ab97'); line(g, 1.4); g.beginPath(); g.moveTo(cx, by - 18); g.lineTo(cx, by - 8); g.moveTo(cx - 4, by - 14); g.lineTo(cx + 4, by - 14); g.stroke(); };
  K.net = function (g, th, p) { var x = p.x * T + 2, y = p.y * T + 4; line(g, 2); g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x, y); g.moveTo(x + 28, y + 24); g.lineTo(x + 28, y); g.stroke(); g.strokeStyle = 'rgba(59,38,23,.5)'; g.lineWidth = 1; g.beginPath(); for (var i = 0; i <= 28; i += 5) { g.moveTo(x + i, y + 2); g.lineTo(x + i, y + 18); } for (var j = 2; j <= 18; j += 4) { g.moveTo(x, y + j); g.lineTo(x + 28, y + j); } g.stroke(); };
  K.candles = function (g, th, p) { var x = p.x * T + 6, by = p.y * T + 28; for (var i = 0; i < 4; i++) { var hh = 8 + (i % 2) * 6; g.beginPath(); g.rect(x + i * 5, by - hh, 4, hh); fillStroke(g, '#f6ead0', 1.2); g.fillStyle = '#f0a040'; g.beginPath(); g.arc(x + i * 5 + 2, by - hh - 3, 2, 0, 7); g.fill(); } };
  K.lily = function (g, th, p) { var cx = p.x * T + 16, cy = p.y * T + 16; g.fillStyle = '#7fa35a'; g.beginPath(); g.arc(cx, cy, 7, 0.4, 6.0); g.lineTo(cx, cy); g.fill(); g.fillStyle = '#f3c2cc'; g.beginPath(); g.arc(cx + 3, cy - 2, 2.5, 0, 7); g.fill(); };
  K.gull = function (g, th, p, time) { var cx = p.x * T + 16 + Math.sin((time || 0) * 0.001 + p.y) * 10, cy = p.y * T + 10; line(g, 2); g.beginPath(); g.moveTo(cx - 8, cy); g.quadraticCurveTo(cx - 4, cy - 5, cx, cy); g.quadraticCurveTo(cx + 4, cy - 5, cx + 8, cy); g.stroke(); };
  K.bush = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 28; shadow(g, cx, by, 12); g.beginPath(); g.arc(cx - 6, by - 8, 8, 0, 7); g.arc(cx + 6, by - 8, 8, 0, 7); g.arc(cx, by - 14, 8, 0, 7); g.fillStyle = p.col || th.tree; g.fill(); };
  K.hay = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 28; shadow(g, cx, by, 12); rr(g, cx - 12, by - 16, 24, 16, 5); fillStroke(g, '#e0c070'); };
  K.oak = function (g, th, p, time) { // the Round Oak: split in the ruin, whole and in leaf later
    var cx = p.x * T + 48, by = p.y * T + 88; shadow(g, cx, by, 40);
    g.beginPath(); g.ellipse(cx, by - 10, 42, 16, 0, 0, 7); fillStroke(g, '#a87a4a');
    g.fillStyle = '#7a5536'; g.beginPath(); g.ellipse(cx, by - 12, 30, 10, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(cx - 10, by - 12); g.lineTo(cx - 14, by - 58); g.lineTo(cx - 3, by - 54); g.lineTo(cx, by - 14); g.closePath(); fillStroke(g, '#8a6a4a');
    g.beginPath(); g.moveTo(cx + 2, by - 14); g.lineTo(cx + 6, by - 50); g.lineTo(cx + 16, by - 60); g.lineTo(cx + 11, by - 12); g.closePath(); fillStroke(g, '#8a6a4a');
    if (p.leaf) { g.fillStyle = '#6f9a45'; g.beginPath(); g.arc(cx - 14, by - 64, 18, 0, 7); g.arc(cx + 14, by - 66, 20, 0, 7); g.arc(cx, by - 80, 18, 0, 7); g.fill(); line(g, 2); g.stroke(); }
    var gl = (Math.sin((time || 0) * 0.002) + 1) / 2; g.fillStyle = 'rgba(216,164,58,' + (0.5 + gl * 0.4) + ')'; g.beginPath(); g.arc(cx, by - 34, 5, 0, 7); g.fill(); };
  K.statue = function (g, th, p) { var cx = p.x * T + 16, by = p.y * T + 30; shadow(g, cx, by, 11); g.beginPath(); g.rect(cx - 10, by - 10, 20, 10); fillStroke(g, th.wallTop); person(g, cx, by - 10, { coat: '#c9c2b4', hair: '#b7ab97', skin: '#d8d1c3' }, 'down', 0, { s: 0.85 }); };
  K.flowerbox = function (g, th, p) { var x = p.x * T + 3, y = p.y * T + 14; g.beginPath(); g.rect(x, y + 6, 26, 10); fillStroke(g, '#a86e3c'); for (var i = 0; i < 4; i++) { g.fillStyle = ['#e06a6a', '#e9c15a', '#f3c2cc', '#fff'][i]; g.beginPath(); g.arc(x + 4 + i * 6, y + 4, 3, 0, 7); g.fill(); } };
  K.bench = function (g, th, p) { var x = p.x * T + 2, y = p.y * T + 14; g.beginPath(); g.rect(x, y, 28, 7); fillStroke(g, '#a86e3c'); line(g, 2); g.beginPath(); g.moveTo(x + 4, y + 7); g.lineTo(x + 4, y + 14); g.moveTo(x + 24, y + 7); g.lineTo(x + 24, y + 14); g.stroke(); };
  K.dots = function (g, th, p) { var cx = p.x * T + 16, cy = p.y * T + 16; g.fillStyle = '#111'; for (var i = 0; i < 9; i++) { g.beginPath(); g.arc(cx + Math.cos(i) * (4 + i * 1.4), cy + Math.sin(i * 1.7) * (3 + i), 1.2 + (i % 3), 0, 7); g.fill(); } };

  // Draw one thing at its tile. Returns the y used for sorting.
  function draw(g, th, p, st, time, calm) {
    var cx = p.x * T + 16, by = p.y * T + 28, px = p.x * T, py = p.y * T;
    switch (p.k) {
      case 'house': house(g, th, p); break;
      case 'npc': person(g, cx, by, p.look, p.dir || 'down', 0); if (p.talk !== false && p.mark !== false) { g.fillStyle = '#fffcf4'; rr(g, cx + 6, by - 52, 14, 13, 4); g.fill(); line(g, 1.6); g.stroke(); g.fillStyle = WT.INK; g.font = '900 9px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(p.mark || '…', cx + 13, by - 45); } break;
      case 'chest': chest(g, cx, by, st && st.opened[p.id], th); break;
      case 'lever': if (p.look && K['lever_' + p.look]) K['lever_' + p.look](g, th, p, time, st); else lever(g, cx, by, st && st.flags[p.flag]); break;
      case 'gate': gate(g, px, py, p._open != null ? p._open : (st && st.flags[p.flag] ? 1 : 0), p.lock, th); break;
      case 'arch': arch(g, px, py, th, p.dark); break;
      case 'stairs': stairs(g, px, py, p.down); break;
      case 'door': doorway(g, px, py, p.side); break;
      case 'crack': if (!(st && st.flags[p.flag])) { g.strokeStyle = '#2f2520'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(px + 8, py + 16); g.lineTo(px + 14, py + 22); g.lineTo(px + 12, py + 28); g.moveTo(px + 14, py + 22); g.lineTo(px + 22, py + 19); g.lineTo(px + 26, py + 27); g.stroke(); } else arch(g, px, py, th); break;
      case 'foe': foe(g, cx, py + 16, st && st.fought[p.id], time, calm); break;
      case 'exit': exit(g, cx, py + 16, p.label, p.dir); break;
      case 'keyitem': if (!(st && st.opened[p.id])) { g.fillStyle = 'rgba(216,164,58,.3)'; g.beginPath(); g.arc(cx, py + 18, 11, 0, 7); g.fill(); key(g, cx + 1, py + 18, 1); } break;
      default: if (K[p.k]) K[p.k](g, th, p, time, st);
    }
  }
  return { draw: draw, person: person, heroRing: heroRing, label: label, sign: sign, key: key, chest: chest, foe: foe, exit: exit, gate: gate, lever: lever, K: K, shade: shade };
})();
  K24UI.WP = WP;
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
