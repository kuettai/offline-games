// Pip Climb weapon fx (v1.345.0): the shared drawing helpers and ink colours for the looks (ui/wfx-looks*.js).
// Ink on paper: dark ink outlines, flat fills, class colours; effect colours (fire, acid, frost, heal) only here. Light mode only.
(function () {
  'use strict';
  var R = WFX.rnd;
  var INK = '#1d1d1b', PAPER = '#f8f8f6', STEEL = '#eef1f4', WAR = '#8a2d1f', ARC = '#2f6b3a', MAGE = '#6a3d9a', GUARD = '#4a5b6c',
    DRU = '#6b5418', MAGI = '#7a2457', PEN = '#24548a', SPOT = '#b3201e', FIRE = '#e8742a', GOLD = '#f2c14e', ACID = '#7fae2e',
    HEAL = '#3d8b4a', FROST = '#7fc3e6', SMOKE = '#8d8a82';
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return cl((p - a) / (b - a)); }
  function eo(x) { return 1 - Math.pow(1 - x, 3); }
  function ei(x) { return x * x; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function fadeOut(p, a) { return 1 - seg(p, a == null ? 0.82 : a, 1); }
  function ink(g, w) { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; }
  // A crescent (blade trail) on a circle: centre ox,oy, radius r, from angle a to b, thickness th.
  function crescent(g, ox, oy, r, a, b, th, fill, s) {
    if (Math.abs(b - a) < 0.01) return;
    var n = 14, i, t, an;
    g.beginPath();
    for (i = 0; i <= n; i++) { t = i / n; an = a + (b - a) * t; g.lineTo(ox + Math.cos(an) * r, oy + Math.sin(an) * r); }
    for (i = n; i >= 0; i--) { t = i / n; an = a + (b - a) * t; var rr = r - th * Math.sin(Math.PI * Math.pow(t, 0.7)); g.lineTo(ox + Math.cos(an) * rr, oy + Math.sin(an) * rr); }
    g.closePath(); g.fillStyle = fill; g.fill(); ink(g, 1.4 * s); g.stroke();
  }
  // A blade sweep: front runs a -> b over [0, hitP], tail follows; gone by 0.62.
  function sweep(g, p, ox, oy, r, a, b, th, fill, tint, s, d) {
    d = d || 0;
    var f = eo(seg(p, d, d + 0.34)), t = ei(seg(p, d + 0.12, d + 0.58));
    if (t >= 1) return;
    g.globalAlpha = 1 - seg(p, d + 0.42, d + 0.58);
    crescent(g, ox, oy, r, a + (b - a) * t, a + (b - a) * f, th, fill, s);
    if (tint) { g.strokeStyle = tint; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(ox, oy, r - th * 0.35, Math.min(a + (b - a) * t, a + (b - a) * f), Math.max(a + (b - a) * t, a + (b - a) * f)); g.stroke(); }
    g.globalAlpha = 1;
  }
  function scar(g, pts, s, col, w) {
    g.beginPath(); pts.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); });
    ink(g, (w || 2.6) * s); g.stroke(); g.strokeStyle = col || SPOT; g.lineWidth = (w || 2.6) * 0.42 * s; g.stroke();
  }
  function arcPts(ox, oy, r, a, b, n) { var o = [], i; for (i = 0; i <= n; i++) { var an = a + (b - a) * i / n; o.push([ox + Math.cos(an) * r, oy + Math.sin(an) * r]); } return o; }
  function burst(g, x, y, p, n, R0, col, s, seed) {
    if (p <= 0 || p >= 1) return;
    var e = eo(p), i;
    g.globalAlpha = 1 - p;
    for (i = 0; i < n; i++) {
      var an = (i / n) * 6.283 + R(i + (seed || 0)) * 0.6, r0 = R0 * 0.3 * e, r1 = R0 * (0.5 + 0.5 * e) * (0.75 + R(i + 9) * 0.4);
      g.beginPath(); g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1);
      ink(g, 3 * s); g.stroke(); g.strokeStyle = col; g.lineWidth = 1.4 * s; g.stroke();
    }
    g.globalAlpha = 1;
  }
  function ring(g, x, y, p, r, col, s, sy) {
    if (p <= 0 || p >= 1) return;
    r = Math.min(r, x - 3 * s); g.save(); g.translate(x, y); g.scale(1, sy || 1);
    g.globalAlpha = 1 - p; g.beginPath(); g.arc(0, 0, r * eo(p), 0, 6.283);
    g.strokeStyle = col; g.lineWidth = 3 * s * (1 - p) + 0.5; g.stroke(); g.restore();
  }
  function flecks(g, x, y, p, n, dx, dy, col, s, seed) {
    if (p <= 0 || p >= 1) return;
    for (var i = 0; i < n; i++) {
      var a = R(i + seed) * 1.2 - 0.6, d = eo(p) * (14 + R(i + seed + 3) * 14) * s;
      var px = x + (dx * Math.cos(a) - dy * Math.sin(a)) * d, py = y + (dx * Math.sin(a) + dy * Math.cos(a)) * d + ei(p) * 10 * s;
      g.save(); g.translate(px, py); g.rotate(p * 6 + i); g.globalAlpha = 1 - p;
      g.fillStyle = col; g.fillRect(-2 * s, -1.5 * s, 4 * s, 3 * s); ink(g, 0.8 * s); g.strokeRect(-2 * s, -1.5 * s, 4 * s, 3 * s); g.restore();
    }
  }
  function puff(g, x, y, r, col, a, s) {
    g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fillStyle = col; g.fill(); ink(g, 1.2 * s); g.stroke(); g.globalAlpha = 1;
  }
  function arrow(g, x, y, an, L, s, head, fl) {
    s *= 1.3; L *= 1.3;
    g.save(); g.translate(x, y); g.rotate(an);
    ink(g, 3.2 * s); g.beginPath(); g.moveTo(-L, 0); g.lineTo(0, 0); g.stroke();
    g.strokeStyle = '#c9a36b'; g.lineWidth = 1.5 * s; g.stroke();
    g.beginPath(); g.moveTo(3 * s, 0); g.lineTo(-5 * s, -4 * s); g.lineTo(-3.5 * s, 0); g.lineTo(-5 * s, 4 * s); g.closePath();
    g.fillStyle = head || STEEL; g.fill(); ink(g, 1.2 * s); g.stroke();
    g.beginPath(); g.moveTo(-L, 0); g.lineTo(-L - 4 * s, -4 * s); g.lineTo(-L + 5 * s, -1 * s); g.moveTo(-L, 0); g.lineTo(-L - 4 * s, 4 * s); g.lineTo(-L + 5 * s, 1 * s);
    g.fillStyle = fl || ARC; g.fill(); ink(g, 1 * s); g.stroke();
    g.restore();
  }
  function plus(g, x, y, z, col, s) {
    g.beginPath(); g.moveTo(x - z, y); g.lineTo(x + z, y); g.moveTo(x, y - z); g.lineTo(x, y + z);
    ink(g, z * 0.9 + 2 * s); g.stroke(); g.strokeStyle = col; g.lineWidth = z * 0.9; g.stroke();
  }
  function shieldPath(g, x, y, w, h) {
    g.beginPath(); g.moveTo(x - w / 2, y - h / 2); g.quadraticCurveTo(x, y - h / 2 - h * 0.12, x + w / 2, y - h / 2);
    g.lineTo(x + w / 2, y); g.quadraticCurveTo(x + w / 2, y + h * 0.35, x, y + h / 2); g.quadraticCurveTo(x - w / 2, y + h * 0.35, x - w / 2, y); g.closePath();
  }
  function flame(g, x, y, h, w, col, wob) {
    g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.9, y - h * 0.5, x + wob, y - h); g.quadraticCurveTo(x + w * 0.9, y - h * 0.5, x + w, y); g.closePath();
    g.fillStyle = col; g.fill();
  }
  function zig(g, x0, y0, x1, y1, n, amp, seed) {
    var pts = [[x0, y0]], i, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (i = 1; i < n; i++) { var t = i / n, o = (R(i + seed) - 0.5) * 2 * amp; pts.push([x0 + dx * t + nx * o, y0 + dy * t + ny * o]); }
    pts.push([x1, y1]); return pts;
  }
  function line(g, pts) { g.beginPath(); pts.forEach(function (q, i) { if (i) g.lineTo(q[0], q[1]); else g.moveTo(q[0], q[1]); }); }
  function fly(v, t, lift) { // a point from the card to the foe, lifted into an arc
    var x = lerp(v.src.cx, v.foe.cx, t), y = lerp(v.src.y, v.foe.cy, t) - Math.sin(Math.PI * t) * lift;
    return [x, y];
  }
  function dirTo(a, b) { return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  function star(g, x, y, r, col, s) {
    g.beginPath(); for (var i = 0; i < 10; i++) { var an = -1.5708 + i * 0.6283, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(an) * rr, y + Math.sin(an) * rr); }
    g.closePath(); g.fillStyle = col; g.fill(); ink(g, 1 * s); g.stroke();
  }
  function rune(g, x, y, p, col, s) { // the Mage's cast circle on the well card
    var a = env(p, 0, 0.12, 0.35); if (!a) return;
    g.globalAlpha = a; g.strokeStyle = col; g.lineWidth = 2 * s;
    g.beginPath(); g.arc(x, y, 16 * s * eo(seg(p, 0, 0.2)), 0, 6.283); g.stroke();
    g.save(); g.translate(x, y); g.rotate(p * 4); g.beginPath();
    for (var i = 0; i < 3; i++) { var an = i * 2.094; g.moveTo(Math.cos(an) * 16 * s, Math.sin(an) * 16 * s); g.lineTo(Math.cos(an + 2.094) * 16 * s, Math.sin(an + 2.094) * 16 * s); }
    g.stroke(); g.restore(); g.globalAlpha = 1;
  }
  function env(p, a, b, c) { return p < a || p > c ? 0 : p < b ? eo((p - a) / (b - a)) : 1 - (p - b) / (c - b); }
  function orb(g, x, y, r, col, s) { r = Math.min(r, x - 2 * s); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fillStyle = col; g.fill(); ink(g, 1.4 * s); g.stroke(); g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, 6.283); g.fillStyle = PAPER; g.fill(); }
  WFX.H = { cl: cl, seg: seg, eo: eo, ei: ei, lerp: lerp, fadeOut: fadeOut, ink: ink, crescent: crescent, sweep: sweep, scar: scar, arcPts: arcPts, burst: burst, ring: ring, flecks: flecks, puff: puff, arrow: arrow, plus: plus, shieldPath: shieldPath, flame: flame, zig: zig, line: line, fly: fly, dirTo: dirTo, star: star, rune: rune, env: env, orb: orb,
    INK: INK, PAPER: PAPER, STEEL: STEEL, WAR: WAR, ARC: ARC, MAGE: MAGE, GUARD: GUARD, DRU: DRU, MAGI: MAGI, PEN: PEN, SPOT: SPOT, FIRE: FIRE, GOLD: GOLD, ACID: ACID, HEAL: HEAL, FROST: FROST, SMOKE: SMOKE };
})();
