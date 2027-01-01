// Pip Ember & Ribbon move effects: the shared drawing kit (palette, ink, timing, shape recipes). Copied unchanged from
// the approved Ergo base (offline-apps-design/new-ideas/ribbon-fx-guide/src/recipes.js, GUIDE.md sections 1-3).
// window.RPGRibbonMoveFx = { kit, fx: { id: def }, add(id, def) }. The moves-*.js files add the effects; fx/play.js plays them.
(function (root) {
  'use strict';
  // ===== Ribbon fx recipes (GUIDE.md section 3). Opus-owned: Ergo CALLS these, never edits them. =====
  // Palette = the game's own Ribbon look (games/rpg/scenario/ribbon/art/theme.js P + X, places.js elColors).
  // Ink = the Ribbon plum-brown ink #3d2233 (the Ribbon "navy"). Every shape: ink edge UNDER a colour body.
  var INK = '#3d2233';
  var C = {
    ink: INK, white: '#fffaf2', parch: '#f7ead6',
    ember: { core: '#f3bf55', glow: '#ffb46b', hot: '#ff7a3c', deep: '#d9534a' },
    gale:  { pale: '#d3efe8', mid: '#5fb8a0', deep: '#3aa6a6' },
    frost: { pale: '#e4eef7', mid: '#8fb3d4', deep: '#4f6a9e' },
    sword: { edge: '#fffaf2', steel: '#d8c3ae', shade: '#a88d7c' },
    fan:   { rose: '#f09aa8', pink: '#e45c7c', velvet: '#9b2f4a' },
    shield:{ face: '#f3bf55', rim: '#e3a93f', parch: '#f7ead6' },
    drum:  { skin: '#f0d2a2', body: '#f08a4b', wood: '#b97a55' },
    heal:  { lime: '#a3b45a', leaf: '#6f8a43', pale: '#e3ecc0' },
    bind:  { mid: '#8a5a9e', pale: '#9a86c4' },
    soot:  { mid: '#a88d7c', dark: '#6b5560' },
    undone:{ gold: '#e3a93f', velvet: '#9b2f4a' }
  };
  // Colour of each arm and element (same as the game's art.elColors, plus a light and a dark tone).
  var ARM = { sword: C.sword, fan: C.fan, shield: C.shield, drum: C.drum };
  var EL = { ember: C.ember, gale: C.gale, frost: C.frost };

  // ---- timing ----
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return clamp((p - a) / (b - a)); }        // 0..1 inside [a,b]
  function eo(q) { return 1 - Math.pow(1 - q, 3); }                  // ease-out
  function ei(q) { return q * q * q; }                               // ease-in
  function bump(q) { return Math.sin(clamp(q) * Math.PI); }         // 0 -> 1 -> 0
  function fade(p, a, b) { return 1 - seg(p, a, b); }               // 1 until a, 0 by b
  function lerp(a, b, q) { return a + (b - a) * q; }
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   // fixed "random"

  // ---- ink helpers ----
  function line(g, w, c) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; }
  function inkFill(g, col, s) { g.fillStyle = col; g.fill(); line(g, 2.2 * s, INK); g.stroke(); }
  // A stroke with an ink edge: ink (w + 4.4s) first, colour (w) on top.
  function inkStroke(g, w, col, s) { line(g, w + 4.4 * s, INK); g.stroke(); line(g, w, col); g.stroke(); }

  // ---- shapes ----
  // Crescent blade swept along an arc. a0 -> a1 (radians), q = 0..1 how far the sweep has gone, tail = arc length kept.
  function crescent(g, cx, cy, r, a0, a1, q, col, s, thick) {
    var a = lerp(a0, a1, eo(q)), tail = (a1 - a0) * 0.55, b = a - tail * Math.min(1, q * 2), t = (thick || 12) * s, ccw = a < b;
    if (Math.abs(a - b) < 0.02) return;
    var m = (a + b) / 2, ix = cx - Math.cos(m) * t, iy = cy - Math.sin(m) * t;   // a moon: the inner circle, same size, set back by t
    g.beginPath(); g.arc(cx, cy, r, b, a, ccw); g.arc(ix, iy, r, a, b, !ccw); g.closePath(); inkFill(g, col, s);
    g.beginPath(); g.arc(cx, cy, r - 2.5 * s, lerp(b, a, 0.3), lerp(b, a, 0.9), ccw); line(g, 2.4 * s, C.white); g.stroke();
  }
  // Teardrop flame standing on (x, y), h tall.
  function flame(g, x, y, h, col, s, lean) {
    var w = h * 0.42, l = (lean || 0) * h;
    g.beginPath(); g.moveTo(x + l, y - h);
    g.bezierCurveTo(x + w * 0.9, y - h * 0.45, x + w, y, x, y);
    g.bezierCurveTo(x - w, y, x - w * 0.9, y - h * 0.45, x + l, y - h);
    inkFill(g, col, s);
  }
  // Small diamond spark (ember, frost glint, gold bit).
  function diamond(g, x, y, r, col, s) { g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.6, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.6, y); g.closePath(); inkFill(g, col, s); }
  // Star with n points.
  function star(g, x, y, r, col, s, n) {
    n = n || 5; g.beginPath();
    for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); inkFill(g, col, s);
  }
  // Ribbon band: a wavy strip from (x0,y0) to (x1,y1), drawn up to q (0..1). Fan + gale signature.
  function ribbon(g, x0, y0, x1, y1, amp, q, w, col, s, waves) {
    var n = 28, k = Math.max(2, Math.round(n * clamp(q))), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    g.beginPath();
    for (var i = 0; i <= k; i++) { var u = i / n, o = Math.sin(u * Math.PI * (waves || 2)) * amp; g.lineTo(x0 + dx * u + nx * o, y0 + dy * u + ny * o); }
    inkStroke(g, w, col, s);
    g.beginPath();
    for (var j = 0; j <= k; j++) { var u2 = j / n, o2 = Math.sin(u2 * Math.PI * (waves || 2)) * amp - w * 0.22; g.lineTo(x0 + dx * u2 + nx * o2, y0 + dy * u2 + ny * o2); }
    line(g, Math.max(1.5 * s, w * 0.18), C.white); g.stroke();
  }
  // Open folding fan (Lila's arm): centre at the hinge, r long, pointing at angle a, open = 0..1.
  function fan(g, x, y, r, a, open, s) {
    var half = 0.9 * clamp(open), a0 = a - half, a1 = a + half;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, r, a0, a1); g.closePath(); inkFill(g, C.fan.rose, s);
    g.beginPath(); g.arc(x, y, r, a0, a1); g.arc(x, y, r * 0.72, a1, a0, true); g.closePath(); inkFill(g, C.fan.pink, s);
    for (var i = 0; i <= 6; i++) { var b = lerp(a0, a1, i / 6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(b) * r * 0.72, y + Math.sin(b) * r * 0.72); line(g, 1.6 * s, INK); g.stroke(); }
  }
  // Petal / leaf riding a gale.
  function petal(g, x, y, r, a, col, s) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(-r, 0); g.quadraticCurveTo(0, -r * 0.7, r, 0); g.quadraticCurveTo(0, r * 0.7, -r, 0); inkFill(g, col, s);
    g.restore();
  }
  // A music note (drum and song moves). h = stem height.
  function note(g, x, y, h, col, s, two) {
    var r = h * 0.28;
    g.beginPath(); g.ellipse(x, y, r * 1.25, r, -0.4, 0, 6.283); inkFill(g, col, s);
    g.beginPath(); g.moveTo(x + r * 1.1, y - r * 0.3); g.lineTo(x + r * 1.1, y - h); inkStroke(g, 2.4 * s, col, s);
    if (two) { g.beginPath(); g.ellipse(x + h * 0.7, y + h * 0.1, r * 1.25, r, -0.4, 0, 6.283); inkFill(g, col, s);
      g.beginPath(); g.moveTo(x + h * 0.7 + r * 1.1, y + h * 0.1 - r * 0.3); g.lineTo(x + h * 0.7 + r * 1.1, y - h * 0.9); inkStroke(g, 2.4 * s, col, s);
      g.beginPath(); g.moveTo(x + r * 1.1, y - h); g.lineTo(x + h * 0.7 + r * 1.1, y - h * 0.9); inkStroke(g, 4 * s, col, s); }
    else { g.beginPath(); g.moveTo(x + r * 1.1, y - h); g.quadraticCurveTo(x + r * 3, y - h * 0.8, x + r * 2.4, y - h * 0.45); inkStroke(g, 2.4 * s, col, s); }
  }
  // Flat shock ring on the ground (drum beat). rx wide, ry = rx * 0.32 (it lies on the floor, never a flat circle).
  function groundRing(g, x, y, rx, w, col, s) { g.beginPath(); g.ellipse(x, y, rx, rx * 0.32, 0, 0, 6.283); inkStroke(g, w, col, s); }
  // Ice shard: a long crystal pointing at angle a (0 = up), tip at (x, y).
  function shard(g, x, y, h, a, s) {
    g.save(); g.translate(x, y); g.rotate(a);
    var w = h * 0.26;
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h * 0.3); g.lineTo(w * 0.7, h); g.lineTo(-w * 0.7, h); g.lineTo(-w, h * 0.3); g.closePath(); inkFill(g, C.frost.mid, s);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.35, h * 0.32); g.lineTo(0, h * 0.95); g.closePath(); g.fillStyle = C.frost.pale; g.fill();
    g.restore();
  }
  // Snowflake (six arms).
  function flake(g, x, y, r, s) {
    g.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); }
    inkStroke(g, 2.2 * s, C.frost.pale, s);
  }
  // Heater shield crest (Bram). w wide, centre (x, y).
  function crest(g, x, y, w, face, s) {
    var h = w * 1.15;
    g.beginPath(); g.moveTo(x - w / 2, y - h * 0.45); g.lineTo(x + w / 2, y - h * 0.45);
    g.quadraticCurveTo(x + w / 2, y + h * 0.2, x, y + h * 0.55); g.quadraticCurveTo(x - w / 2, y + h * 0.2, x - w / 2, y - h * 0.45);
    g.closePath(); inkFill(g, face || C.shield.face, s);
    g.beginPath(); g.moveTo(x, y - h * 0.3); g.lineTo(x, y + h * 0.35); g.moveTo(x - w * 0.28, y - h * 0.05); g.lineTo(x + w * 0.28, y - h * 0.05); line(g, 3 * s, C.shield.rim); g.stroke();
  }
  // Dome ward over a box (shield / cover / Wall Up). q = 0..1 grow.
  function dome(g, b, q, col, s) {
    var rx = b.w * 0.62 * eo(q), ry = b.h * 0.66 * eo(q), y = b.y + b.h;
    if (rx < 2) return;
    g.beginPath(); g.ellipse(b.cx, y, rx, ry, 0, Math.PI, 0); g.closePath();
    g.globalAlpha *= 0.55; g.fillStyle = col; g.fill(); g.globalAlpha /= 0.55;
    line(g, 2.2 * s, INK); g.stroke();
    g.beginPath(); g.ellipse(b.cx, y, rx - 5 * s, ry - 5 * s, 0, Math.PI * 1.15, Math.PI * 1.45); line(g, 3 * s, C.white); g.stroke();
  }
  // Heal plus sign.
  function plus(g, x, y, r, col, s) {
    g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); inkStroke(g, r * 0.7, col, s);
  }
  // Hit spark: 8 short spikes round (x, y), r long, q = 0..1 (out and gone).
  function hitSpark(g, x, y, r, q, col, s) {
    if (q <= 0 || q >= 1) return;
    var d0 = r * 0.35 + r * 0.5 * eo(q), d1 = d0 + r * 0.45 * (1 - q);
    g.beginPath(); for (var i = 0; i < 8; i++) { var a = i * 0.785 + 0.2; g.moveTo(x + Math.cos(a) * d0, y + Math.sin(a) * d0); g.lineTo(x + Math.cos(a) * d1, y + Math.sin(a) * d1); }
    inkStroke(g, 3 * s, col, s);
  }
  // Particles flying out of (x, y): n bits, dist px, shape 'diamond'|'star'|'flake'|'petal', size r.
  function bits(g, x, y, q, n, dist, shape, r, col, s, seed) {
    if (q <= 0 || q >= 1) return;
    for (var i = 0; i < n; i++) {
      var a = rnd(i + (seed || 0)) * 6.283, d = dist * eo(q) * (0.6 + 0.4 * rnd(i + 9)), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d - 10 * s * q, rr = r * (1 - q * 0.6) * s;
      if (shape === 'star') star(g, px, py, rr, col, s); else if (shape === 'flake') flake(g, px, py, rr, s);
      else if (shape === 'petal') petal(g, px, py, rr, a + q * 4, col, s); else diamond(g, px, py, rr, col, s);
    }
  }
  // Steps boost: size multiplier and extra count for Steps 0..3 (GUIDE 5.2).
  function stepK(v) { return 1 + 0.1 * (v.steps || 0); }   // Steps 3 = 1.3x, never more
  function stepN(v, base) { return base + (v.steps || 0); }
  // Steps marks: gold footprints rising under the caster, one per Step (only when v.steps > 0).
  function stepMarks(g, h, q, v) {
    var n = v.steps || 0, s = v.s;
    for (var i = 0; i < n; i++) { var x = h.cx + (i - (n - 1) / 2) * 16 * s, y = h.y + 14 * s - 18 * s * eo(seg(q, i * 0.15, 0.6 + i * 0.1));
      g.globalAlpha = fade(q, 0.7, 1); diamond(g, x, y, 6 * s, C.undone.gold, s); }
    g.globalAlpha = 1;
  }
  // Chains round a box (Bind).
  function chains(g, b, q, s) {
    for (var k = 0; k < 2; k++) {
      var y = b.y + b.h * (0.4 + k * 0.25), rx = b.w * 0.55, ry = 9 * s, n = 10, m = Math.round(n * eo(q));
      for (var i = 0; i < m; i++) { var a = i / n * 6.283 + k, x = b.cx + Math.cos(a) * rx, yy = y + Math.sin(a) * ry;
        g.beginPath(); g.ellipse(x, yy, 5 * s, 3.4 * s, a, 0, 6.283); line(g, 4.6 * s, INK); g.stroke(); line(g, 2.2 * s, i % 2 ? C.bind.pale : C.bind.mid); g.stroke(); }
    }
  }
  // Soot puff (round cloud bits).
  function puff(g, x, y, r, col, s) {
    g.beginPath(); g.arc(x - r * 0.6, y, r * 0.6, 0, 6.283); g.arc(x, y - r * 0.35, r * 0.75, 0, 6.283); g.arc(x + r * 0.62, y, r * 0.55, 0, 6.283);
    inkFill(g, col, s);
  }
  // The UNDONE rope: two rope ends snapping apart over a foe; q = 0..1.
  function ropeSnap(g, b, q, s) {
    var gap = 30 * s * eo(q), y = b.cy - b.h * 0.05;
    [-1, 1].forEach(function (d) {
      g.beginPath(); g.moveTo(b.cx + d * (b.w * 0.6), y + 6 * s); g.quadraticCurveTo(b.cx + d * (b.w * 0.3), y - 6 * s, b.cx + d * (4 * s + gap), y - 10 * s * q * d);
      inkStroke(g, 5 * s, C.undone.gold, s);
    });
  }

  var M = root.RPGRibbonMoveFx = root.RPGRibbonMoveFx || { fx: {} };
  M.kit = { INK: INK, C: C, ARM: ARM, EL: EL, clamp: clamp, seg: seg, eo: eo, ei: ei, bump: bump, fade: fade, lerp: lerp, rnd: rnd, line: line, inkFill: inkFill, inkStroke: inkStroke, crescent: crescent, flame: flame, diamond: diamond, star: star, ribbon: ribbon, fan: fan, petal: petal, note: note, groundRing: groundRing, shard: shard, flake: flake, crest: crest, dome: dome, plus: plus, hitSpark: hitSpark, bits: bits, stepK: stepK, stepN: stepN, stepMarks: stepMarks, chains: chains, puff: puff, ropeSnap: ropeSnap };
  M.add = function (id, d) { d.len = d.len || 1000; if (d.hit == null) d.hit = 0.5; if (d.still == null) d.still = d.hit; M.fx[id] = d; };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
})(typeof window !== 'undefined' ? window : globalThis);
