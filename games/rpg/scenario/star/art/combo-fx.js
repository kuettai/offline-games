// Pip Star Crew: one short effect per combo, drawn on the battle stage each time the combo fires (ui/combo-fx.js
// plays them). Each entry: { len: ms, hit: 0-1 (the damage pops show from here), still: 0-1 (calm mode frame),
// shake: 0-1 or -1, draw(g, p, v) }. draw is a pure function of p (0-1): same p, same picture. v: { W, H, s (W/390),
// foes: [box] (the foes the combo hit, picked one first), heroes: [box] (every hero), from: [box] (the combo's heroes) }.
// A box is { x, y, w, h } in stage pixels. Flat cartoon: navy outline round kit colours, light mode.
// Palette: navy #1f1c4d, white, lemon #ffe36e, orange #ffb547, pink #ff5fa8, violet #8f5cff, aqua #4fe3ec,
// sky #5bb8f7, lime #b9f14d, mint #34e2c4, cream #fff4d8, brown #c68660, cloud #c9cbe6.
(function (root) {
  'use strict';
  var N = '#1f1c4d', WH = '#ffffff', LE = '#ffe36e', OR = '#ffb547', PK = '#ff5fa8', VI = '#8f5cff', AQ = '#4fe3ec',
    SK = '#5bb8f7', LI = '#b9f14d', MI = '#34e2c4', BR = '#c68660', CL = '#c9cbe6', TAU = 6.2832;
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(p, a, b) { return cl((p - a) / (b - a)); }            // local 0-1 progress inside [a, b]
  function eo(p) { return 1 - Math.pow(1 - p, 3); }
  function ei(p) { return p * p * p; }
  function eio(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function back(p) { var c = 1.9; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); }   // overshoots once
  function fade(p, a, b, c, d) { return Math.min(seg(p, a, b), 1 - seg(p, c, d)); }   // up over a-b, down over c-d
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mx(b) { return b.x + b.w / 2; }
  function my(b, f) { return b.y + b.h * (f == null ? 0.5 : f); }
  function pen(g, w, c) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; }
  function ink(g, w, c) { pen(g, w + 3, N); g.stroke(); pen(g, w, c); g.stroke(); }      // a navy edge, then colour
  function paint(g, c, w) { g.fillStyle = c; g.fill(); pen(g, w || 2.5, N); g.stroke(); }
  function star(g, x, y, r, n) { n = n || 5; g.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i * Math.PI / n - 1.5708, q = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); }
  function plus(g, x, y, r, c) { g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); ink(g, Math.max(2, r * 0.5), c); }
  function ring(g, x, y, r, w, c) { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); ink(g, w, c); }
  // a burst: ring and petals thrown out (fire, light)
  function pop(g, x, y, q, r, c, c2) {
    if (q <= 0 || q >= 1) return;
    g.save(); g.globalAlpha *= 1 - q;
    ring(g, x, y, r * (0.3 + 0.7 * eo(q)), 4, c);
    for (var i = 0; i < 8; i++) {
      var a = i * 0.785 + 0.4, d = r * (0.4 + 0.9 * eo(q));
      g.beginPath(); g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d); g.lineTo(x + Math.cos(a) * (d + r * 0.3), y + Math.sin(a) * (d + r * 0.3)); ink(g, 3, c2 || c);
    }
    g.restore();
  }
  // a jagged line from a to b, the kinks from seed k (a bolt, an arc)
  function zig(g, ax, ay, bx, by, n, amp, k) {
    var dx = bx - ax, dy = by - ay, l = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / l, ny = dx / l;   // the side direction
    g.beginPath(); g.moveTo(ax, ay);
    for (var i = 1; i < n; i++) { var f = i / n, o = (i % 2 ? 1 : -1) * (0.4 + 0.6 * rnd(k + i)) * amp; g.lineTo(ax + dx * f + nx * o, ay + dy * f + ny * o); }
    g.lineTo(bx, by);
  }
  function cloud(g, x, y, s) {   // a flat storm cloud of five puffs
    g.beginPath();
    [[-46, 6, 20], [-22, -6, 26], [8, -10, 30], [38, -2, 24], [60, 8, 17]].forEach(function (c) { g.moveTo(x + c[0] * s + c[2] * s, y + c[1] * s); g.arc(x + c[0] * s, y + c[1] * s, c[2] * s, 0, TAU); });
    g.fillStyle = CL; g.fill(); pen(g, 3, N); g.stroke();
    g.beginPath(); g.rect(x - 64 * s, y + 4 * s, 140 * s, 22 * s); g.fillStyle = CL; g.fill();
    g.beginPath(); g.moveTo(x - 64 * s, y + 24 * s); g.lineTo(x + 76 * s, y + 24 * s); pen(g, 3, N); g.stroke();
  }
  function shard(g, x, y, r, a, c) {   // an ice shard: a long diamond
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.38, 0); g.lineTo(0, r); g.lineTo(-r * 0.38, 0); g.closePath();
    paint(g, c || WH, 2); g.restore();
  }
  function note(g, x, y, s, c) {   // a music note
    g.beginPath(); g.ellipse(x, y, 6 * s, 4.5 * s, -0.4, 0, TAU); paint(g, c, 2);
    g.beginPath(); g.moveTo(x + 5 * s, y - 2 * s); g.lineTo(x + 5 * s, y - 20 * s); g.quadraticCurveTo(x + 13 * s, y - 16 * s, x + 12 * s, y - 9 * s); ink(g, 2, c);
  }
  function leaf(g, x, y, s, a, c) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.beginPath(); g.moveTo(-9 * s, 0); g.quadraticCurveTo(0, -7 * s, 9 * s, 0); g.quadraticCurveTo(0, 7 * s, -9 * s, 0); g.closePath(); paint(g, c, 2);
    g.restore();
  }
  function gear(g, x, y, r, a, c) {
    g.save(); g.translate(x, y); g.rotate(a); g.beginPath();
    for (var i = 0; i < 16; i++) { var q = i % 4 < 2 ? r : r * 0.72, b = i * TAU / 16; g.lineTo(Math.cos(b) * q, Math.sin(b) * q); }
    g.closePath(); paint(g, c, 2); g.beginPath(); g.arc(0, 0, r * 0.3, 0, TAU); paint(g, WH, 2); g.restore();
  }
  function hex(g, x, y, r) { g.beginPath(); for (var i = 0; i < 6; i++) { var a = i * TAU / 6 + 0.5236; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); }
  function first(v) { return v.foes[0] || { x: v.W * 0.35, y: v.H * 0.15, w: v.W * 0.3, h: v.H * 0.5 }; }
  function ground(v) { return v.H * 0.74; }

  var FX = {
    // Gust, then Snap: a storm cloud, then one bolt drops on each foe in turn, a flash at each foot, daze stars.
    thunderdrop: { len: 1000, hit: 0.62, still: 0.48, shake: 0.3, draw: function (g, p, v) {
      var s = v.s, cy = 10 * s, n = v.foes.length;
      g.save(); g.globalAlpha = fade(p, 0, 0.16, 0.82, 1);
      cloud(g, v.W / 2 + (1 - eo(seg(p, 0, 0.2))) * -40 * s, cy, s * 1.3); g.restore();
      v.foes.forEach(function (b, i) {
        var t0 = 0.2 + (n > 1 ? i * Math.min(0.12, 0.34 / (n - 1)) : 0), q = seg(p, t0, t0 + 0.3), x = mx(b), y = my(b, 0.55);
        if (p < t0) return;
        if (q < 1) {
          g.save(); g.globalAlpha = q < 0.6 ? 1 : 1 - (q - 0.6) / 0.4;
          var k = i * 17 + Math.floor(q * 6) * 3;   // the bolt flickers on twos
          zig(g, x + (rnd(k) - 0.5) * 30 * s, cy + 30 * s, x, y, 7, 14 * s, k); ink(g, 11 * s, LE);
          zig(g, x + (rnd(k) - 0.5) * 30 * s, cy + 30 * s, x, y, 7, 14 * s, k); pen(g, 3.5 * s, WH); g.stroke();
          g.restore();
          g.save(); g.globalAlpha = 0.22 * (1 - q); g.fillStyle = LE; g.fillRect(0, 0, v.W, v.H); g.restore();
        }
        pop(g, x, y, seg(p, t0 + 0.12, t0 + 0.4), 34 * s, LE, WH);
        var dz = fade(p, t0 + 0.2, t0 + 0.28, 0.9, 1);
        if (dz > 0) {
          g.save(); g.globalAlpha = dz;
          for (var j = 0; j < 3; j++) { var a = p * 11 + j * 2.094; star(g, x + Math.cos(a) * 22 * s, b.y + 10 * s + Math.sin(a) * 6 * s, 7 * s); paint(g, LE, 2); }
          g.restore();
        }
      });
    } },
    // Frost + Gust: a 70% opacity blue tornado sweeps over the foes, ice shards spinning round it.
    icegale: { len: 1200, hit: 0.7, still: 0.5, shake: -1, draw: function (g, p, v) {
      var s = v.s, q = eio(seg(p, 0.06, 0.94)), x0 = -50 * s + (v.W + 100 * s) * q, top = v.H * 0.04, bot = ground(v) + 10 * s, a = fade(p, 0, 0.12, 0.86, 1);
      var K = 10, i, y, r;
      function wob(k) { return Math.sin(p * 22 + k * 0.9) * 7 * s * (k / K); }
      function rad(k) { return (12 + k * 7.5) * s * Math.max(1, v.W / 340); }
      // shards behind the funnel
      function shards(front) {
        for (var j = 0; j < 12; j++) {
          var ang = p * 16 + j * 0.5236, k = (j * 7) % K, yy = bot - (bot - top) * (k + 0.5) / K, rr = rad(k) * 1.25, z = Math.sin(ang);
          if ((z > 0) !== front) continue;
          g.save(); g.globalAlpha = a * (front ? 1 : 0.55);
          shard(g, x0 + wob(k) + Math.cos(ang) * rr, yy + z * 5 * s, (front ? 12 : 8) * s, ang * 2, front ? WH : AQ); g.restore();
        }
      }
      shards(false);
      g.save(); g.globalAlpha = 0.7 * a;
      g.beginPath();
      for (i = 0; i <= K; i++) { y = bot - (bot - top) * i / K; g.lineTo(x0 + wob(i) - rad(i), y); }
      for (i = K; i >= 0; i--) { y = bot - (bot - top) * i / K; g.lineTo(x0 + wob(i) + rad(i), y); }
      g.closePath(); g.fillStyle = SK; g.fill(); pen(g, 3, N); g.stroke();
      for (i = 1; i <= K; i++) {   // the swirl bands
        y = bot - (bot - top) * i / K; r = rad(i);
        g.beginPath(); g.ellipse(x0 + wob(i), y, r, r * 0.26, 0, 0.2 + (p * 9 + i) % 1, 2.6 + (p * 9 + i) % 1); pen(g, 3 * s, i % 2 ? WH : AQ); g.stroke();
      }
      g.restore();
      shards(true);
      v.foes.forEach(function (b, k) {   // frost flecks on each foe once the storm has passed it
        var pass = seg(p, 0.06 + 0.88 * cl((mx(b) + 50 * s) / (v.W + 100 * s)) - 0.04, 1), f = fade(pass, 0, 0.15, 0.6, 1);
        if (f <= 0) return;
        g.save(); g.globalAlpha = f;
        for (var j = 0; j < 4; j++) plus(g, b.x + b.w * (0.2 + rnd(k * 9 + j) * 0.6), b.y + b.h * (0.2 + rnd(k * 9 + j + 4) * 0.5), (4 + 3 * rnd(j)) * s, AQ);
        g.restore();
      });
    } },
    // Frost + Ward: a big ice cube, 50% opacity, grows in front of the foe; a shine runs over it, cracks glint.
    freezelock: { len: 1000, hit: 0.55, still: 0.68, shake: 0.2, draw: function (g, p, v) {
      var b = first(v), s = v.s, z = Math.min(b.w * 0.95, b.h * 0.8, 150 * s), k = back(seg(p, 0.04, 0.32)), x = mx(b), y = my(b, 0.55), a = 1 - seg(p, 0.86, 1);
      if (k <= 0 || a <= 0) return;
      var h = z * k / 2, d = z * k * 0.22;
      g.save(); g.globalAlpha = a;
      // faces: top, side, front (50% opacity fills, firmer edges)
      g.beginPath(); g.moveTo(x - h, y - h); g.lineTo(x - h + d, y - h - d); g.lineTo(x + h + d, y - h - d); g.lineTo(x + h, y - h); g.closePath();
      g.save(); g.globalAlpha = a * 0.55; g.fillStyle = '#e3f8ff'; g.fill(); g.restore(); pen(g, 3, N); g.stroke();
      g.beginPath(); g.moveTo(x + h, y - h); g.lineTo(x + h + d, y - h - d); g.lineTo(x + h + d, y + h - d); g.lineTo(x + h, y + h); g.closePath();
      g.save(); g.globalAlpha = a * 0.5; g.fillStyle = SK; g.fill(); g.restore(); pen(g, 3, N); g.stroke();
      g.beginPath(); g.rect(x - h, y - h, 2 * h, 2 * h);
      g.save(); g.globalAlpha = a * 0.5; g.fillStyle = '#aee9ff'; g.fill(); g.restore(); pen(g, 3.5, N); g.stroke();
      // the shine band, clipped to the front face
      var sh = seg(p, 0.34, 0.66);
      if (sh > 0 && sh < 1) {
        g.save(); g.beginPath(); g.rect(x - h, y - h, 2 * h, 2 * h); g.clip();
        var sx = x - h * 2 + sh * h * 4; g.globalAlpha = a * 0.8;
        g.beginPath(); g.moveTo(sx, y - h); g.lineTo(sx + 14 * s, y - h); g.lineTo(sx - h + 14 * s, y + h); g.lineTo(sx - h, y + h); g.closePath(); g.fillStyle = WH; g.fill();
        g.restore();
      }
      // cracks from the hit on
      if (p >= 0.55) {
        g.beginPath(); g.moveTo(x - h * 0.1, y - h * 0.15); g.lineTo(x + h * 0.3, y - h * 0.5); g.moveTo(x - h * 0.1, y - h * 0.15); g.lineTo(x - h * 0.55, y + h * 0.1);
        g.moveTo(x - h * 0.1, y - h * 0.15); g.lineTo(x + h * 0.15, y + h * 0.45); ink(g, 2, WH);
      }
      g.beginPath(); g.moveTo(x - h * 0.78, y - h * 0.55); g.lineTo(x - h * 0.78, y + h * 0.2); pen(g, 4 * s, WH); g.stroke();   // a glint edge
      for (var j = 0; j < 6; j++) {   // frost sparks
        var tw = fade(seg(p, 0.2 + j * 0.06, 0.6 + j * 0.06), 0, 0.3, 0.6, 1), ang = j * 1.047 + 0.3;
        if (tw > 0) plus(g, x + Math.cos(ang) * (h + 16 * s), y + Math.sin(ang) * (h + 12 * s), 6 * s * tw, AQ);
      }
      g.restore();
    } },
    // Spark + Clang: a big fiery hammer swings in from the left and knocks the foe; fire burst at the bonk.
    heathammer: { len: 1000, hit: 0.58, still: 0.58, shake: 0.58, draw: function (g, p, v) {
      var b = first(v), s = v.s, tx = mx(b), ty = my(b, 0.5), L = Math.max(170 * s, tx + 20 * s), px = tx - L, py = ty + 0.0 * s;
      // angle: pull back, swing down on an ease-in, bonk, a little bounce, hold, fade
      var ang = p < 0.18 ? -0.75 - 0.3 * eo(seg(p, 0, 0.18)) : p < 0.58 ? -1.05 + 1.05 * ei(seg(p, 0.18, 0.58)) : -0.14 * Math.sin(seg(p, 0.58, 0.8) * Math.PI);
      var a = fade(p, 0, 0.1, 0.84, 1), hw = 40 * s, hh = 70 * s;
      if (a <= 0) return;
      g.save(); g.globalAlpha = a;
      if (p > 0.34 && p < 0.6) {   // smear arcs on the swing
        g.save(); g.globalAlpha = a * 0.45; g.beginPath(); g.arc(px, py, L - hw * 0.6, ang - 0.5, ang); pen(g, 10 * s, OR); g.stroke();
        g.beginPath(); g.arc(px, py, L + hw * 0.4, ang - 0.35, ang); pen(g, 6 * s, LE); g.stroke(); g.restore();
      }
      g.translate(px, py); g.rotate(ang);
      g.beginPath(); g.rect(0, -6 * s, L - hw, 12 * s); paint(g, BR, 3);                    // handle
      var hx = L - hw, fl = Math.floor(p * 24);                                              // the head, flames flicker on ones
      for (var j = 0; j < 5; j++) {                                                          // flame tips trail behind (up)
        var fx = hx + 4 * s + j * (hw * 2 - 8 * s) / 4, fh = (18 + 14 * rnd(fl + j)) * s;
        g.beginPath(); g.moveTo(fx - 8 * s, -hh / 2 + 4 * s); g.quadraticCurveTo(fx - 6 * s, -hh / 2 - fh * 0.6, fx + (rnd(fl * 3 + j) - 0.5) * 6 * s, -hh / 2 - fh); g.quadraticCurveTo(fx + 6 * s, -hh / 2 - fh * 0.5, fx + 8 * s, -hh / 2 + 4 * s); g.closePath();
        paint(g, j % 2 ? PK : OR, 2);
        g.beginPath(); g.moveTo(fx - 4 * s, -hh / 2 + 2 * s); g.quadraticCurveTo(fx, -hh / 2 - fh * 0.5, fx + 4 * s, -hh / 2 + 2 * s); g.closePath(); g.fillStyle = LE; g.fill();
      }
      g.beginPath(); g.rect(hx, -hh / 2, hw * 2, hh); paint(g, OR, 3.5);
      g.beginPath(); g.rect(hx + hw * 2 - 9 * s, -hh / 2, 9 * s, hh); paint(g, LE, 3);          // the striking face
      g.beginPath(); g.rect(hx + 8 * s, -hh / 2 + 7 * s, 6 * s, hh - 14 * s); g.fillStyle = WH; g.fill();   // a shine
      g.restore();
      pop(g, tx, ty, seg(p, 0.58, 0.9), 44 * s, OR, PK);
      var st = fade(p, 0.58, 0.62, 0.78, 0.9);
      if (st > 0) { g.save(); g.globalAlpha = st; star(g, tx + 6 * s, ty - 6 * s, 24 * s * (0.6 + 0.4 * st)); paint(g, LE, 3); g.restore(); }
    } },
    // Snap + Charge: two sparks zig-zag from the two heroes to the foe, an arc between them, three rings (x3).
    arcrush: { len: 900, hit: 0.68, still: 0.5, shake: 0.62, draw: function (g, p, v) {
      var b = first(v), s = v.s, tx = mx(b), ty = my(b), q = eio(seg(p, 0.04, 0.6)), fl = Math.floor(p * 24);
      var F = v.from.length ? v.from : [{ x: 0, y: v.H * 0.8, w: 60, h: 60 }, { x: v.W - 60, y: v.H * 0.8, w: 60, h: 60 }];
      var pts = F.slice(0, 2).map(function (h, i) {
        var ax = mx(h), ay = my(h, 0.3), w = Math.sin(q * 18 + i * 3) * 18 * s * (1 - q);
        return [ax + (tx - ax) * q + w, ay + (ty - ay) * q];
      });
      if (p < 0.64) {
        if (pts.length > 1) { zig(g, pts[0][0], pts[0][1], pts[1][0], pts[1][1], 7, 12 * s, fl * 5); ink(g, 3 * s, VI); }
        pts.forEach(function (c, i) {
          g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(c[0] - (tx - c[0]) * 0.2, c[1] - (ty - c[1]) * 0.2); ink(g, 5 * s, LE);
          star(g, c[0], c[1], 11 * s, 4); paint(g, i ? LE : WH, 2.5);
        });
      }
      for (var j = 0; j < 3; j++) pop(g, tx, ty, seg(p, 0.6 + j * 0.09, 0.86 + j * 0.05), (26 + j * 12) * s, j === 1 ? VI : LE, WH);
    } },
    // Spark + Charge: a sun glows top left, a gold lance shoots through the foe and out the far side.
    sunlance: { len: 900, hit: 0.52, still: 0.56, shake: 0.5, draw: function (g, p, v) {
      var b = first(v), s = v.s, sx = v.W * 0.1, sy = v.H * 0.1, tx = mx(b), ty = my(b), dx = tx - sx, dy = ty - sy, dl = Math.sqrt(dx * dx + dy * dy) || 1;
      var ex = tx + dx / dl * v.W, ey = ty + dy / dl * v.W, a = fade(p, 0, 0.1, 0.84, 1), sr = 24 * s * eo(seg(p, 0, 0.3));
      g.save(); g.globalAlpha = a;
      for (var i = 0; i < 10; i++) {   // the sun's rays, turning
        var r0 = p * 2 + i * 0.628; g.beginPath(); g.moveTo(sx + Math.cos(r0) * sr * 1.3, sy + Math.sin(r0) * sr * 1.3); g.lineTo(sx + Math.cos(r0) * sr * 1.9, sy + Math.sin(r0) * sr * 1.9); ink(g, 3.5 * s, LE);
      }
      g.beginPath(); g.arc(sx, sy, Math.max(0.1, sr), 0, TAU); paint(g, OR, 3);
      g.beginPath(); g.arc(sx, sy, Math.max(0.1, sr * 0.6), 0, TAU); g.fillStyle = LE; g.fill();
      var tip = eo(seg(p, 0.3, 0.52)), tx2 = sx + (ex - sx) * tip, ty2 = sy + (ey - sy) * tip, w = 20 * s * (1 - seg(p, 0.5, 0.9));
      if (tip > 0) {
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(tx2, ty2);
        if (p < 0.5) ink(g, 3 * s, LE); else { ink(g, Math.max(1, w), LE); pen(g, Math.max(1, w * 0.35), WH); g.stroke(); }
        if (p < 0.52) {   // the lance tip
          var ang = Math.atan2(dy, dx); g.save(); g.translate(tx2, ty2); g.rotate(ang);
          g.beginPath(); g.moveTo(14 * s, 0); g.lineTo(0, -7 * s); g.lineTo(-10 * s, 0); g.lineTo(0, 7 * s); g.closePath(); paint(g, WH, 2.5); g.restore();
        }
      }
      g.restore();
      pop(g, tx, ty, seg(p, 0.46, 0.8), 36 * s, LE, OR);
      pop(g, tx + dx / dl * 60 * s, ty + dy / dl * 60 * s, seg(p, 0.52, 0.86), 22 * s, OR, WH);
    } },
    // Snap + Overload: a hex shield on each machine cracks red and shatters; little gears fly off.
    rustbreaker: { len: 1000, hit: 0.6, still: 0.5, shake: 0.56, draw: function (g, p, v) {
      var s = v.s;
      v.foes.forEach(function (b, k) {
        var x = mx(b), y = my(b, 0.5), r = Math.min(b.w, b.h) * 0.48, a = seg(p, 0, 0.18), i;
        if (p < 0.56) {
          g.save(); g.globalAlpha = a * 0.35; hex(g, x, y, r); g.fillStyle = AQ; g.fill(); g.restore();
          g.save(); g.globalAlpha = a; hex(g, x, y, r); ink(g, 4 * s, AQ);
          var c = seg(p, 0.2, 0.54);   // the overload cracks grow
          for (i = 0; i < 4; i++) {
            var ang = i * 1.57 + 0.7 + k, len = r * c;
            zig(g, x, y, x + Math.cos(ang) * len, y + Math.sin(ang) * len, 4, 6 * s, k * 11 + i * 4); ink(g, 2.5 * s, PK);
          }
          g.restore();
        }
        var q = seg(p, 0.56, 1);
        if (q > 0) {
          g.save(); g.globalAlpha = 1 - q;
          for (i = 0; i < 6; i++) {   // shards of the shield
            var sa = i * 1.047 + 0.52, d = r * (0.6 + 1.2 * eo(q)), fall = q * q * 60 * s;
            g.save(); g.translate(x + Math.cos(sa) * d, y + Math.sin(sa) * d + fall); g.rotate(q * 6 + i);
            g.beginPath(); g.moveTo(0, -12 * s); g.lineTo(10 * s, 8 * s); g.lineTo(-10 * s, 8 * s); g.closePath(); paint(g, AQ, 2); g.restore();
          }
          for (i = 0; i < 3; i++) gear(g, x + (i - 1) * 26 * s + (i - 1) * q * 30 * s, y - r * 0.3 - eo(q) * 50 * s + q * q * 40 * s, 9 * s, q * 8 * (i % 2 ? 1 : -1), i === 1 ? LE : CL);
          g.restore();
          pop(g, x, y, seg(p, 0.56, 0.86), r * 0.9, PK, LE);
        }
      });
    } },
    // Cannon, then Spark: a blazing comet arcs in from the left across every foe, bursting on each.
    cometcannon: { len: 1000, hit: 0.6, still: 0.45, shake: 0.4, draw: function (g, p, v) {
      var s = v.s, F = v.foes.slice().sort(function (a, b) { return mx(a) - mx(b); }), P = [[-30 * s, v.H * 0.78]], i;
      F.forEach(function (b) { P.push([mx(b), my(b, 0.45)]); });
      P.push([v.W + 40 * s, v.H * 0.1]);
      function at(t) {   // a point on the path at 0-1, with an arc bulge per leg
        var n = P.length - 1, f = cl(t) * n, k = Math.min(n - 1, Math.floor(f)), u = f - k, A = P[k], B = P[k + 1];
        return [A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u - Math.sin(u * Math.PI) * 26 * s];
      }
      var T = seg(p, 0.05, 0.85), c = at(eio(T));
      if (T > 0 && T < 1) {
        for (i = 10; i >= 1; i--) {   // the tail
          var q = at(eio(Math.max(0, T - i * 0.018))); g.save(); g.globalAlpha = 0.85 * (1 - i / 11);
          g.beginPath(); g.arc(q[0], q[1], (19 - i * 1.4) * s, 0, TAU); g.fillStyle = i > 5 ? PK : OR; g.fill(); g.restore();
        }
        g.beginPath(); g.arc(c[0], c[1], 18 * s, 0, TAU); paint(g, LE, 3);
        g.beginPath(); g.arc(c[0] - 4 * s, c[1] - 4 * s, 4 * s, 0, TAU); g.fillStyle = WH; g.fill();
      }
      F.forEach(function (b, k) {   // reaches foe k at leg k+1
        var tk = 0.05 + 0.8 * (function () { var n = P.length - 1, lo = 0, hi = 1; for (var j = 0; j < 20; j++) { var m = (lo + hi) / 2; if (eio(m) * n < k + 1) lo = m; else hi = m; } return lo; })();
        pop(g, mx(b), my(b, 0.45), seg(p, tk, tk + 0.3), 40 * s, OR, PK);
      });
    } },
    // Lull + Clang: the stage dims, a moon rises, a soft bell ring spreads, z z Z float up from each foe.
    naptime: { len: 1100, hit: 0.72, still: 0.6, shake: -1, draw: function (g, p, v) {
      var s = v.s, d = fade(p, 0, 0.2, 0.8, 1), i;
      g.save(); g.globalAlpha = 0.2 * d; g.fillStyle = N; g.fillRect(0, 0, v.W, v.H); g.restore();
      var mr = 22 * s, mx0 = v.W * 0.84, my0 = v.H * 0.2 - eo(seg(p, 0, 0.4)) * v.H * 0.06 + (1 - seg(p, 0, 0.2)) * 20 * s;
      g.save(); g.globalAlpha = d;
      g.beginPath(); g.arc(mx0, my0, mr, 0.6, TAU - 0.6 + 0.0001, false); g.arc(mx0 + mr * 0.5, my0 - mr * 0.25, mr * 0.78, TAU - 0.9, 0.9, true); g.closePath(); paint(g, LE, 3);
      g.restore();
      for (i = 0; i < 3; i++) { var q = seg(p, 0.3 + i * 0.1, 0.8 + i * 0.1); if (q > 0 && q < 1) { g.save(); g.globalAlpha = (1 - q) * 0.9; ring(g, v.W / 2, v.H * 0.45, 20 * s + q * v.W * 0.55, 3 * s, LE); g.restore(); } }
      (v.foes.length ? v.foes : []).forEach(function (b, k) {
        for (var j = 0; j < 3; j++) {
          var z = seg(p, 0.25 + j * 0.12 + k * 0.03, 0.8 + j * 0.08), sz = (12 + j * 6) * s;
          if (z <= 0 || z >= 1) continue;
          g.save(); g.globalAlpha = fade(z, 0, 0.2, 0.7, 1);
          g.font = '900 ' + Math.round(sz) + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.lineJoin = 'round';
          var zx = mx(b) + b.w * 0.2 + j * 10 * s + Math.sin(z * 5 + j) * 5 * s, zy = b.y + b.h * 0.3 - z * 50 * s;
          g.lineWidth = 4; g.strokeStyle = N; g.strokeText(j === 2 ? 'Z' : 'z', zx, zy); g.fillStyle = WH; g.fillText(j === 2 ? 'Z' : 'z', zx, zy);
          g.restore();
        }
      });
    } },
    // Frost + Spark + Charge: small stars rain down on a slant onto the foes, each landing with a twinkle.
    starfall: { len: 1100, hit: 0.66, still: 0.5, shake: 0.5, draw: function (g, p, v) {
      var s = v.s, F = v.foes.length ? v.foes : [first(v)], C = [LE, WH, AQ];
      for (var i = 0; i < 24; i++) {
        var b = F[i % F.length], t0 = 0.06 + rnd(i) * 0.58, q = seg(p, t0, t0 + 0.2);
        var lx = b.x + b.w * (0.2 + rnd(i + 40) * 0.6), ly = b.y + b.h * (0.25 + rnd(i + 80) * 0.45), sx = lx + 110 * s, sy = ly - 220 * s;
        if (q > 0 && q < 1) {
          var x = sx + (lx - sx) * ei(q), y = sy + (ly - sy) * ei(q);
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + 26 * s, y - 52 * s); g.save(); g.globalAlpha = 0.5; ink(g, 2.5 * s, C[i % 3]); g.restore();
          star(g, x, y, 12 * s); paint(g, C[i % 3], 2.5);
        }
        var tw = seg(p, t0 + 0.2, t0 + 0.42);
        if (tw > 0 && tw < 1) { g.save(); g.globalAlpha = 1 - tw; plus(g, lx, ly, (6 + 10 * eo(tw)) * s, C[i % 3]); g.restore(); }
      }
    } },
    // Ward + Scan: a cyan scan line sweeps the heroes, then a dome shield pops over each, green pluses rise.
    safehaven: { len: 1000, hit: 0.6, still: 0.7, shake: -1, draw: function (g, p, v) {
      var s = v.s, H = v.heroes, x = v.W * eo(seg(p, 0, 0.4)), a = fade(p, 0, 0.05, 0.36, 0.44);
      var top = H.length ? Math.min.apply(null, H.map(function (h) { return h.y; })) - 14 * s : v.H * 0.6;
      if (a > 0) {
        g.save(); g.globalAlpha = a * 0.25; g.fillStyle = AQ; g.fillRect(0, top, x, v.H - top); g.restore();
        g.save(); g.globalAlpha = a; g.beginPath(); g.moveTo(x, top); g.lineTo(x, v.H); ink(g, 4 * s, AQ); g.restore();
      }
      H.forEach(function (h, i) {
        var t0 = 0.32 + i * 0.07, k = back(seg(p, t0, t0 + 0.2)), f = 1 - seg(p, 0.86, 1), cx = mx(h), by = h.y + h.h, rw = h.w * 0.66, rh = h.h * 0.95;
        if (k <= 0 || f <= 0) return;
        g.save(); g.globalAlpha = f; g.translate(cx, by); g.scale(k, k);
        g.beginPath(); g.ellipse(0, 0, rw, rh, 0, Math.PI, TAU); g.closePath();
        g.save(); g.globalAlpha = f * 0.22; g.fillStyle = AQ; g.fill(); g.restore(); ink(g, 4 * s, AQ);
        g.beginPath(); g.ellipse(-rw * 0.4, -rh * 0.62, rw * 0.18, rh * 0.1, -0.6, 0, TAU); g.fillStyle = WH; g.fill();
        g.restore();
        for (var j = 0; j < 3; j++) { var q = seg(p, t0 + 0.12 + j * 0.08, t0 + 0.5 + j * 0.08); if (q > 0 && q < 1) { g.save(); g.globalAlpha = f * (1 - q); plus(g, cx + (j - 1) * 18 * s, by - h.h * 0.4 - q * 40 * s, 6 * s, LI); g.restore(); } }
      });
    } },
    // Mend All + Song + Shield Wall: leaves swirl round each hero, notes rise, a green shield badge stamps on.
    greenshield: { len: 1100, hit: 0.6, still: 0.66, shake: 0.5, draw: function (g, p, v) {
      var s = v.s, f = 1 - seg(p, 0.86, 1);
      v.heroes.forEach(function (h, i) {
        var cx = mx(h), cy = my(h, 0.55), j, lf = fade(p, 0, 0.12, 0.6, 0.75);
        for (j = 0; j < 6; j++) {
          var a = p * 9 + j * 1.047 + i, rx = h.w * 0.62, ry = h.h * 0.2, z = Math.sin(a);
          if (lf > 0) { g.save(); g.globalAlpha = lf * (z > 0 ? 1 : 0.6); leaf(g, cx + Math.cos(a) * rx, cy + z * ry - p * 24 * s, (z > 0 ? 1 : 0.8) * s, a * 1.5, j % 2 ? LI : MI); g.restore(); }
        }
        for (j = 0; j < 2; j++) { var q = seg(p, 0.08 + j * 0.16 + i * 0.04, 0.7 + j * 0.12); if (q > 0 && q < 1) { g.save(); g.globalAlpha = f * (1 - q); note(g, cx + (j ? 22 : -24) * s + Math.sin(q * 6) * 5 * s, h.y + h.h * 0.2 - q * 46 * s, s, VI); g.restore(); } }
        var st = seg(p, 0.5 + i * 0.04, 0.6 + i * 0.04), k = st <= 0 ? 0 : 1.6 - 0.6 * eo(st), bx = cx, by = h.y + h.h * 0.45, r = 18 * s;
        if (k > 0 && f > 0) {
          g.save(); g.globalAlpha = f * Math.min(1, st * 3); g.translate(bx, by); g.scale(k, k);
          g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.9, -r * 0.6); g.lineTo(r * 0.8, r * 0.3); g.quadraticCurveTo(r * 0.5, r * 0.9, 0, r * 1.15); g.quadraticCurveTo(-r * 0.5, r * 0.9, -r * 0.8, r * 0.3); g.lineTo(-r * 0.9, -r * 0.6); g.closePath();
          paint(g, LI, 3); plus(g, 0, 0, r * 0.42, WH); g.restore();
        }
      });
    } },
    // Song, Comet Shot, Iron Stance, Cannon: the stage dips navy, a sunrise climbs with turning rays, then a
    // gold flash hits every foe.
    dawnbreak: { len: 1200, hit: 0.72, still: 0.74, shake: 0.72, draw: function (g, p, v) {
      var s = v.s, i, dip = fade(p, 0, 0.16, 0.5, 0.8);
      g.save(); g.globalAlpha = 0.55 * dip; g.fillStyle = N; g.fillRect(0, 0, v.W, v.H); g.restore();
      var R = Math.min(v.W * 0.2, 70 * s), up = eo(seg(p, 0.14, 0.7)), sx = v.W / 2, sy = v.H + R - up * (R + v.H * 0.12), a = 1 - seg(p, 0.86, 1);
      g.save(); g.globalAlpha = a;
      for (i = 0; i < 12; i++) {   // rays behind the sun
        var r0 = i * 0.5236 + p * 1.2; g.beginPath(); g.moveTo(sx + Math.cos(r0 - 0.08) * R * 1.1, sy + Math.sin(r0 - 0.08) * R * 1.1);
        g.lineTo(sx + Math.cos(r0) * R * (1.6 + 0.9 * up), sy + Math.sin(r0) * R * (1.6 + 0.9 * up)); g.lineTo(sx + Math.cos(r0 + 0.08) * R * 1.1, sy + Math.sin(r0 + 0.08) * R * 1.1); g.closePath();
        paint(g, i % 2 ? LE : OR, 2);
      }
      g.beginPath(); g.arc(sx, sy, R, 0, TAU); paint(g, OR, 3.5);
      g.beginPath(); g.arc(sx, sy, R * 0.72, 0, TAU); g.fillStyle = LE; g.fill();
      g.restore();
      var fl = fade(p, 0.7, 0.73, 0.76, 0.9);
      if (fl > 0) { g.save(); g.globalAlpha = 0.4 * fl; g.fillStyle = LE; g.fillRect(0, 0, v.W, v.H); g.restore(); }
      v.foes.forEach(function (b, k) {
        var q = seg(p, 0.7 + k * 0.02, 0.96); if (q <= 0 || q >= 1) return;
        g.save(); g.globalAlpha = 1 - q; star(g, mx(b), my(b), (20 + 30 * eo(q)) * s, 8); paint(g, LE, 3); g.restore();
        pop(g, mx(b), my(b), q, 46 * s, WH, OR);
      });
    } }
  };
  var out = { fx: FX, seg: seg, rnd: rnd };
  root.RPGComboFxArt = out;
  if (typeof module !== 'undefined' && module.exports) module.exports = out;
})(typeof window !== 'undefined' ? window : globalThis);
