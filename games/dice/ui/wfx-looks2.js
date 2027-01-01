// Pip Climb weapon fx (v1.345.0): the looks, Guardian, Druid, Magician, items, heal, block, statuses and the foe. Each: a short move (250-450 ms at Normal; Owl 850), then its OWN
// ending mark. draw(g, p, v): p 0..1, v = { foe, row, me, blk, src, s, W, H } in viewport px (boxes: x, y, w, h, cx, cy).
(function () {
  'use strict';
  var A = WFX.add, R = WFX.rnd, H = WFX.H;
  var cl = H.cl, seg = H.seg, eo = H.eo, ei = H.ei, lerp = H.lerp, fadeOut = H.fadeOut, ink = H.ink, crescent = H.crescent, sweep = H.sweep, scar = H.scar, arcPts = H.arcPts, burst = H.burst, ring = H.ring, flecks = H.flecks, puff = H.puff, arrow = H.arrow, plus = H.plus, shieldPath = H.shieldPath, flame = H.flame, zig = H.zig, line = H.line, fly = H.fly, dirTo = H.dirTo, star = H.star, rune = H.rune, env = H.env, orb = H.orb;
  var INK = H.INK, PAPER = H.PAPER, STEEL = H.STEEL, WAR = H.WAR, ARC = H.ARC, MAGE = H.MAGE, GUARD = H.GUARD, DRU = H.DRU, MAGI = H.MAGI, PEN = H.PEN, SPOT = H.SPOT, FIRE = H.FIRE, GOLD = H.GOLD, ACID = H.ACID, HEAL = H.HEAL, FROST = H.FROST, SMOKE = H.SMOKE;

  // ---------- Guardian ----------
  A('mace', { label: 'Grudge Mace', cls: 'guardian', src: 5, len: 420, hit: 0.42, dmg: 9, shake: true, end: 'ground cracks under it, dazed stars',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, px = f.cx + 1.1 * F, py = Math.max(f.y - 0.2 * F, 8 * s), i;
      if (p < 0.6) {
        var tx = f.cx, ty = f.cy - 0.05 * F, L = Math.hypot(tx - px, ty - py), aE = Math.atan2(ty - py, tx - px) - 6.283;
        var t = ei(seg(p, 0, 0.42)), an = lerp(-2.75, aE, t) + (p > 0.42 ? Math.sin(seg(p, 0.42, 0.6) * 9) * 0.05 : 0);
        var hx = px + Math.cos(an) * L, hy = py + Math.sin(an) * L;
        g.globalAlpha = 1 - seg(p, 0.5, 0.6);
        if (t > 0.3) { g.strokeStyle = GUARD; g.lineWidth = 1 * s; for (i = 1; i < 4; i++) { var a2 = an + i * 0.12; g.beginPath(); g.moveTo(px + Math.cos(a2) * L * 0.6, py + Math.sin(a2) * L * 0.6); g.lineTo(px + Math.cos(a2) * L, py + Math.sin(a2) * L); g.stroke(); } }
        ink(g, 4 * s); g.beginPath(); g.moveTo(px, py); g.lineTo(hx, hy); g.stroke(); g.strokeStyle = '#8a6a44'; g.lineWidth = 2 * s; g.stroke();
        for (i = 0; i < 8; i++) { var b = i * 0.785; g.beginPath(); g.moveTo(hx + Math.cos(b) * 7 * s, hy + Math.sin(b) * 7 * s); g.lineTo(hx + Math.cos(b) * 14 * s, hy + Math.sin(b) * 14 * s); ink(g, 2.4 * s); g.stroke(); }
        g.beginPath(); g.arc(hx, hy, 10 * s, 0, 6.283); g.fillStyle = '#5a5f66'; g.fill(); ink(g, 1.6 * s); g.stroke();
        g.globalAlpha = 1;
      }
      ring(g, f.cx, f.cy, seg(p, 0.42, 0.7), 0.9 * F, SPOT, s);
      burst(g, f.cx, f.cy - 4 * s, seg(p, 0.42, 0.62), 8, 0.6 * F, GOLD, s, 2);
      if (p >= 0.44) {
        var q = seg(p, 0.44, 1), gy = f.y + f.h + 2 * s, e = eo(seg(q, 0, 0.3)); g.globalAlpha = fadeOut(p, 0.86);
        ink(g, 1.5 * s);
        for (i = 0; i < 5; i++) { var b2 = 3.14 + 0.35 + i * 0.6, r = Math.min((10 + R(i) * 10) * s, (f.cx - 4 * s) / 1.6) * e; line(g, [[f.cx, gy], [f.cx + Math.cos(b2) * r * 0.5 + 2 * s, gy + Math.sin(b2) * r * 0.2 + 2 * s], [f.cx + Math.cos(b2) * r * 1.6, gy + Math.abs(Math.sin(b2)) * r * 0.25]]); g.stroke(); }
        for (i = 0; i < 3; i++) { var sb = q * 5 + i * 2.094; star(g, f.cx + Math.cos(sb) * 16 * s, f.y + 2 * s + Math.sin(sb) * 4 * s, 4 * s, GOLD, s); }
        g.globalAlpha = 1;
      }
    } });
  A('bash', { label: 'Shove Shield', cls: 'guardian', src: 'blk', len: 420, hit: 0.42, dmg: 4, shake: true, end: 'the shield back home, shove lines and dust',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, b = v.blk, t = p < 0.42 ? ei(seg(p, 0.05, 0.42)) : 1 - eo(seg(p, 0.42, 0.8)) * 0.85;
      var x = lerp(b.cx, f.cx + 0.55 * f.w, t), y = lerp(b.cy, f.cy, t), w = 24 * s, h = 28 * s;
      g.globalAlpha = p < 0.8 ? 1 : fadeOut(p, 0.88);
      shieldPath(g, x, y, w, h); g.fillStyle = GUARD; g.fill(); ink(g, 1.6 * s); g.stroke();
      shieldPath(g, x, y, w * 0.6, h * 0.6); g.strokeStyle = PAPER; g.lineWidth = 1.4 * s; g.stroke();
      if (p >= 0.6) { var q = seg(p, 0.6, 1); ink(g, 1.3 * s); for (var i = 0; i < 3; i++) { var yy = y - 9 * s + i * 9 * s; g.beginPath(); g.moveTo(x + w / 2 + 4 * s + q * 6 * s, yy); g.lineTo(x + w / 2 + 14 * s + q * 6 * s, yy); g.stroke(); }
        puff(g, x - w / 2 - q * 6 * s, y + h / 2, (2 + q * 3) * s, '#d8d0bd', 1 - q, s); }
      g.globalAlpha = 1;
      burst(g, f.cx + 0.3 * f.w, f.cy, seg(p, 0.42, 0.62), 6, 0.5 * f.w, STEEL, s, 5);
    } });
  A('block', { label: 'Block (Shield card)', cls: 'def', src: 'blk', len: 320, hit: 0.3, blk: 4, end: 'a blue shield badge, a clang star on top',
    draw: function (g, p, v) {
      var b = v.blk, s = v.s, z = eo(seg(p, 0, 0.3)), pop = 1 + Math.sin(seg(p, 0.3, 0.5) * 3.14) * 0.15, w = 22 * s * z * pop, h = 26 * s * z * pop, x = b.cx, y = b.cy - 2 * s;
      g.globalAlpha = fadeOut(p, 0.86);
      if (z > 0.05) { shieldPath(g, x, y, w, h); g.fillStyle = '#d6dde6'; g.fill(); g.strokeStyle = PEN; g.lineWidth = 3 * s; g.stroke(); ink(g, 1.2 * s); g.stroke(); }
      if (p > 0.3) star(g, x + w * 0.45, y - h * 0.45, 4 * s * (1 + 0.3 * Math.sin(p * 20)), PAPER, s);
      g.globalAlpha = 1;
      burst(g, x, y, seg(p, 0.3, 0.6), 6, 22 * s, PEN, s, 8);
    } });
  A('tower', { label: 'Tower Shield', cls: 'guardian', src: 'blk', len: 380, hit: 0.36, blk: 6, shake: true, end: 'a tall shield planted, two dust puffs on the bar',
    draw: function (g, p, v) {
      var b = v.blk, s = v.s, t = ei(seg(p, 0, 0.36)), w = 20 * s, h = 34 * s, x = b.cx, y = lerp(b.cy - 40 * s, b.cy - 8 * s, t);
      g.globalAlpha = fadeOut(p, 0.86) * Math.min(1, t * 3 + 0.2);
      g.beginPath(); g.rect(x - w / 2, y - h / 2, w, h); g.fillStyle = GUARD; g.fill(); ink(g, 1.6 * s); g.stroke();
      g.strokeStyle = PAPER; g.lineWidth = 1.5 * s; g.beginPath(); g.moveTo(x, y - h / 2 + 4 * s); g.lineTo(x, y + h / 2 - 4 * s); g.moveTo(x - w / 2 + 4 * s, y - 4 * s); g.lineTo(x + w / 2 - 4 * s, y - 4 * s); g.stroke();
      if (p > 0.36) { var q = seg(p, 0.36, 1); puff(g, x - w / 2 - 3 * s - q * 8 * s, y + h / 2 - 2 * s, (2 + q * 3) * s, '#d8d0bd', 1 - q * 0.8, s); puff(g, x + w / 2 + 3 * s + q * 8 * s, y + h / 2 - 2 * s, (2 + q * 3) * s, '#d8d0bd', 1 - q * 0.8, s); }
      g.globalAlpha = 1;
    } });
  A('spiked', { label: 'Spiked Shield', cls: 'guardian', src: 'blk', len: 360, hit: 0.34, blk: 2, end: 'a ring of thorns left round your shield',
    draw: function (g, p, v) {
      var b = v.blk, s = v.s, z = eo(seg(p, 0, 0.34)), x = b.cx, y = b.cy - 2 * s, i;
      g.globalAlpha = fadeOut(p, 0.86);
      shieldPath(g, x, y, 20 * s * z, 24 * s * z); g.fillStyle = GUARD; g.fill(); ink(g, 1.4 * s); g.stroke();
      var sp = eo(seg(p, 0.3, 0.55));
      for (i = 0; i < 8 && sp; i++) { var an = i * 0.785, r0 = 15 * s, r1 = (15 + 8 * sp) * s;
        g.beginPath(); g.moveTo(x + Math.cos(an - 0.15) * r0, y + Math.sin(an - 0.15) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); g.lineTo(x + Math.cos(an + 0.15) * r0, y + Math.sin(an + 0.15) * r0);
        g.fillStyle = '#6b8a3a'; g.fill(); ink(g, 1 * s); g.stroke(); }
      g.globalAlpha = 1;
    } });
  // ---------- Tamer (Druid beasts) ----------
  A('claw', { label: 'Bear \u00b7 Claw', cls: 'druid', src: 6, len: 360, hit: 0.34, dmg: 5, end: 'three deep scratch marks, fur tufts',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, i;
      for (i = 0; i < 3; i++) {
        var d = i * 0.06, t = eo(seg(p, d, d + 0.3)), tl = eo(seg(p, d + 0.12, d + 0.42)), ox = f.cx + (i - 0.6) * 0.26 * F;
        var x0 = ox + 0.55 * F, y0 = f.cy - 0.75 * F, x1 = ox - 0.36 * F, y1 = f.cy + 0.7 * F;
        if (tl < 1) { g.globalAlpha = 1 - seg(p, 0.45, 0.6); g.beginPath(); g.moveTo(lerp(x0, x1, tl), lerp(y0, y1, tl)); g.lineTo(lerp(x0, x1, t), lerp(y0, y1, t));
          ink(g, 7 * s); g.stroke(); g.strokeStyle = DRU; g.lineWidth = 4.5 * s; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 1.5 * s; g.stroke(); g.globalAlpha = 1; }
        var e = seg(p, d + 0.3, d + 0.42);
        if (e) { g.globalAlpha = fadeOut(p, 0.86); scar(g, [[lerp(ox + 0.32 * F, ox - 0.3 * F, 0), lerp(f.cy - 0.42 * F, f.cy + 0.42 * F, 0)], [lerp(ox + 0.32 * F, ox - 0.3 * F, e), lerp(f.cy - 0.42 * F, f.cy + 0.42 * F, e)]], s, '#7a1f16', 3.4); g.globalAlpha = 1; }
      }
      var q = seg(p, 0.45, 1);
      for (i = 0; i < 2 && q; i++) { var tx = f.cx + (i ? 18 : -14) * s + Math.sin(q * 6 + i) * 3 * s, ty = f.cy - 4 * s + q * 14 * s; g.globalAlpha = 1 - q;
        ink(g, 1.2 * s); g.strokeStyle = DRU; g.beginPath(); g.moveTo(tx - 3 * s, ty); g.quadraticCurveTo(tx, ty - 5 * s, tx + 3 * s, ty); g.moveTo(tx - 1 * s, ty - 1 * s); g.quadraticCurveTo(tx + 1 * s, ty - 6 * s, tx + 4 * s, ty - 3 * s); g.stroke(); }
      g.globalAlpha = 1;
    } });
  A('wolf', { label: 'Wolf \u00b7 Bite', cls: 'druid', src: 6, len: 340, hit: 0.36, dmg: 3, hits: 2, end: 'two rows of tooth dents',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, c = ei(seg(p, 0, 0.36)), gap = lerp(0.75 * F, 0.08 * F, c), i;
      if (p < 0.55) { g.globalAlpha = 1 - seg(p, 0.42, 0.55);
        [-1, 1].forEach(function (sd) { var y = f.cy + sd * gap; g.beginPath(); g.ellipse(f.cx, y, 0.6 * F, 0.18 * F, 0, sd < 0 ? 0 : 3.14, sd < 0 ? 3.14 : 6.283); g.fillStyle = '#6e6a63'; g.fill(); ink(g, 1.4 * s); g.stroke();
          for (i = 0; i < 5; i++) { var tx = f.cx + (i - 2) * 0.22 * F; g.beginPath(); g.moveTo(tx - 3 * s, y); g.lineTo(tx, y - sd * 7 * s); g.lineTo(tx + 3 * s, y); g.fillStyle = PAPER; g.fill(); ink(g, 1 * s); g.stroke(); } });
        g.globalAlpha = 1; }
      if (p >= 0.38) { g.globalAlpha = fadeOut(p, 0.86);
        [-1, 1].forEach(function (sd) { for (i = 0; i < 4; i++) { g.beginPath(); g.arc(f.cx + (i - 1.5) * 0.24 * F, f.cy + sd * 0.16 * F, 2.2 * s, 0, 6.283); g.fillStyle = '#7a1f16'; g.fill(); ink(g, 0.8 * s); g.stroke(); } });
        g.globalAlpha = 1; }
    } });
  A('wyvern', { label: 'Wyvern \u00b7 Breath', cls: 'druid', src: 6, len: 420, hit: 0.4, dmg: 3, end: 'a small flame on its head, heat lines',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, ox = Math.min(f.cx + 2.2 * F, v.W - 12 * s), oy = f.y - 0.2 * F, i;
      var a = env(p, 0, 0.15, 0.55);
      if (a) { g.globalAlpha = a; for (i = 0; i < 7; i++) { var t = seg(p, i * 0.03, 0.45 + i * 0.02), x = lerp(ox, f.cx, t), y = lerp(oy, f.cy, t) + (R(i) - 0.5) * 12 * s * t, r = (3 + 7 * t) * s;
        if (t > 0 && t < 1) { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fillStyle = i % 2 ? GOLD : FIRE; g.fill(); ink(g, 1 * s); g.stroke(); } } g.globalAlpha = 1; }
      if (p >= 0.42) { var q = seg(p, 0.42, 1), w = Math.sin(q * 20) * 2 * s; g.globalAlpha = fadeOut(p, 0.86);
        flame(g, f.cx, f.y + 6 * s, 16 * s, 6 * s, FIRE, w); flame(g, f.cx, f.y + 6 * s, 9 * s, 3 * s, GOLD, w * 0.6);
        g.strokeStyle = FIRE; g.lineWidth = 1.2 * s; for (i = 0; i < 2; i++) { var hx = f.cx + (i ? 12 : -12) * s; g.beginPath(); for (var j = 0; j < 6; j++) g.lineTo(hx + Math.sin(j + q * 8) * 2 * s, f.y + 4 * s - j * 3 * s); g.stroke(); }
        g.globalAlpha = 1; }
    } });
  A('owl', { label: 'Owl \u00b7 Transform', cls: 'druid', src: 'me', len: 850,   // owner 2027-01-01: 0.4 s longer (was 450)
    hit: 0.5, end: 'one feather drifting down on your bar',
    draw: function (g, p, v) {
      var m = v.me, s = v.s, i;
      for (i = 0; i < 6; i++) { var t = seg(p, i * 0.04, 0.55 + i * 0.03); if (t <= 0 || t >= 1) continue; var an = t * 5 + i * 1.047, x = m.cx + Math.cos(an) * m.w * 0.42 * (1 - t * 0.3), y = m.cy + Math.sin(an) * 14 * s;
        g.globalAlpha = 1 - t; feather(g, x, y, an, s); }
      if (p >= 0.5) { var q = seg(p, 0.5, 1); g.globalAlpha = fadeOut(p, 0.86); feather(g, m.cx + Math.sin(q * 5) * 10 * s, m.y - 14 * s + q * 12 * s, 0.6 + Math.sin(q * 5) * 0.4, s); }
      g.globalAlpha = 1;
    } });
  function feather(g, x, y, an, s) { g.save(); g.translate(x, y); g.rotate(an); g.beginPath(); g.ellipse(0, 0, 8 * s, 3 * s, 0, 0, 6.283); g.fillStyle = '#c9b48a'; g.fill(); ink(g, 1 * s); g.stroke(); g.beginPath(); g.moveTo(-9 * s, 0); g.lineTo(8 * s, 0); g.stroke(); g.restore(); }
  // ---------- Magician ----------
  A('hands', { label: 'Cardician \u00b7 Hand', cls: 'magician', src: 'me', len: 440, hit: 0.44, dmg: 8, end: 'five cards fanned face up at its feet',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, i;
      for (i = 0; i < 5; i++) {
        var t = eo(seg(p, i * 0.05, 0.36 + i * 0.03)), x0 = v.me.cx + (i - 2) * 14 * s, y0 = v.me.y, fx = f.cx + (i - 2) * 9 * s, fy = f.cy;
        var done = p >= 0.5, ex = f.cx + (i - 2) * 10 * s, ey = f.y + f.h + 2 * s, q = eo(seg(p, 0.5, 0.7));
        var x = done ? lerp(fx, ex, q) : lerp(x0, fx, t), y = done ? lerp(fy, ey, q) : lerp(y0, fy, t) - Math.sin(t * 3.14) * 24 * s, an = done ? (i - 2) * 0.25 * q : t * 6.28 + i;
        if (!t) continue;
        g.globalAlpha = done ? fadeOut(p, 0.86) : 1;
        g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = PAPER; g.fillRect(-5 * s, -7 * s, 10 * s, 14 * s); ink(g, 1.2 * s); g.strokeRect(-5 * s, -7 * s, 10 * s, 14 * s);
        g.fillStyle = i % 2 ? SPOT : MAGI; g.beginPath(); g.arc(0, 0, 2.4 * s, 0, 6.283); g.fill(); g.restore();
      }
      g.globalAlpha = 1; burst(g, f.cx, f.cy, seg(p, 0.44, 0.62), 6, 0.55 * f.w, MAGI, s, 11);
    } });
  // ---------- Items, heals, statuses, the foe ----------
  A('heal', { label: 'Heal (Field Kit)', cls: 'def', src: 'me', len: 450, hit: 0.3, heal: 4, end: 'one big green plus with a leaf at the bar end',
    draw: function (g, p, v) {
      var m = v.me, s = v.s, i, gw = env(p, 0, 0.2, 0.6);
      if (gw) { g.globalAlpha = gw * 0.6; g.strokeStyle = HEAL; g.lineWidth = 4 * s; g.strokeRect(m.x - 2 * s, m.y - 2 * s, m.w + 4 * s, m.h + 4 * s); g.globalAlpha = 1; }
      for (i = 0; i < 5; i++) { var t = seg(p, i * 0.06, 0.5 + i * 0.05); if (t <= 0 || t >= 1) continue;
        g.globalAlpha = 1 - t; plus(g, m.x + m.w * (0.15 + i * 0.17), m.cy - eo(t) * 24 * s, 4 * s, HEAL, s); }
      if (p >= 0.45) { var q = eo(seg(p, 0.45, 0.65)), x = m.x + m.w - 8 * s, y = m.y - 12 * s; g.globalAlpha = fadeOut(p, 0.86);
        plus(g, x, y, 6 * s * q, HEAL, s);
        g.save(); g.translate(x + 10 * s, y + 2 * s); g.rotate(-0.6); g.scale(q, q); g.beginPath(); g.ellipse(0, 0, 6 * s, 3 * s, 0, 0, 6.283); g.fillStyle = '#86b46d'; g.fill(); ink(g, 1 * s); g.stroke(); g.restore(); }
      g.globalAlpha = 1;
    } });
  A('bomb', { label: 'Bomb', cls: 'item', src: 7, len: 450, hit: 0.45, dmg: 15, shake: true, end: 'a smoke cloud over a black scorch star',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, i;
      if (p < 0.45) { var t = seg(p, 0, 0.45), q = fly(v, t, 50 * s), r = 8 * s;
        g.save(); g.translate(q[0], q[1]); g.rotate(t * 6); g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fillStyle = '#2b2b29'; g.fill(); ink(g, 1.2 * s); g.stroke();
        g.strokeStyle = '#8a6a44'; g.lineWidth = 1.6 * s; g.beginPath(); g.moveTo(r * 0.6, -r * 0.6); g.quadraticCurveTo(r * 1.3, -r * 1.3, r * 1.1, -r * 1.7); g.stroke(); g.restore();
        var sx = q[0] + Math.cos(t * 6 - 1) * r * 1.6, sy = q[1] + Math.sin(t * 6 - 1) * r * 1.6; star(g, sx, sy, (3 + Math.sin(p * 60)) * s, GOLD, s); }
      var b = seg(p, 0.45, 0.72);
      if (b > 0 && b < 1) { g.globalAlpha = 1 - b * 0.6; orb(g, f.cx, f.cy, (12 + 0.9 * F * eo(b)) * 0.9, FIRE, s); orb(g, f.cx, f.cy, (8 + 0.55 * F * eo(b)) * 0.9, GOLD, s); g.globalAlpha = 1; }
      ring(g, f.cx, f.cy, seg(p, 0.45, 0.75), 1.3 * F, FIRE, s);
      flecks(g, f.cx, f.cy, seg(p, 0.45, 0.9), 5, 0, -1, '#2b2b29', s, 20);
      if (p >= 0.62) { var q2 = seg(p, 0.62, 1); g.globalAlpha = fadeOut(p, 0.88);
        star(g, f.cx, f.y + f.h - 2 * s, 12 * s, '#2b2b29', s);
        for (i = 0; i < 4; i++) puff(g, f.cx + (i - 1.5) * 11 * s, f.cy - 6 * s - q2 * 10 * s - (i % 2) * 5 * s, (7 + q2 * 3) * s, '#b9b6ad', 0.95, s);
        g.globalAlpha = 1; }
    } });
  A('burn', { label: 'Burn tick', cls: 'status', src: 'foe', len: 300, hit: 0.4, dmg: 2, small: true, end: 'a single smoke curl rising',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, i, a = env(p, 0, 0.2, 0.6);
      if (a) { g.globalAlpha = a; for (i = 0; i < 4; i++) { var x = f.x + f.w * (0.2 + i * 0.2), h = (14 + R(i) * 10) * s * a; flame(g, x, f.y + f.h, h, 5 * s, FIRE, Math.sin(p * 30 + i) * 2 * s); flame(g, x, f.y + f.h, h * 0.55, 2.5 * s, GOLD, 0); } g.globalAlpha = 1; }
      if (p >= 0.45) { var q = seg(p, 0.45, 1); g.globalAlpha = fadeOut(p, 0.88); g.beginPath();
        for (i = 0; i <= 24; i++) { var t = i / 24, an = t * 10, r = (2 + t * 8) * s; g.lineTo(f.cx + Math.cos(an) * r, f.y + f.h * 0.55 - t * 34 * s * (0.55 + q * 0.45) + Math.sin(an) * r * 0.45); }
        ink(g, 4 * s); g.stroke(); g.strokeStyle = '#cfccc3'; g.lineWidth = 2.2 * s; g.stroke();
        for (i = 0; i < 3; i++) { g.beginPath(); g.arc(f.cx + (i - 1) * 9 * s, f.y + f.h - 2 * s, 1.6 * s, 0, 6.283); g.fillStyle = '#3a2a22'; g.fill(); }
        g.globalAlpha = 1; }
    } });
  A('poison', { label: 'Poison tick (Corrode)', cls: 'status', src: 'foe', len: 320, hit: 0.4, dmg: 1, small: true, end: 'a green puddle with a popped bubble ring',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, i, gl = env(p, 0, 0.2, 0.6);
      if (gl) { g.globalAlpha = gl * 0.45; g.fillStyle = ACID; g.fillRect(f.x, f.y, f.w, f.h); g.globalAlpha = 1; }
      for (i = 0; i < 5; i++) { var t = seg(p, i * 0.05, 0.55 + i * 0.04); if (t <= 0 || t >= 1) continue; g.globalAlpha = 1 - t * 0.5;
        g.beginPath(); g.arc(f.x + f.w * (0.15 + i * 0.18), f.y + f.h - t * f.h * 0.9, (2 + R(i) * 2.5) * s, 0, 6.283); g.fillStyle = '#c4e07a'; g.fill(); ink(g, 1 * s); g.stroke(); }
      if (p >= 0.45) { var q = seg(p, 0.45, 1); g.globalAlpha = fadeOut(p, 0.88);
        g.beginPath(); g.ellipse(f.cx, f.y + f.h + 3 * s, f.w * 0.42 * eo(seg(q, 0, 0.3)), 4 * s, 0, 0, 6.283); g.fillStyle = ACID; g.fill(); ink(g, 1 * s); g.stroke();
        var rq = seg(q, 0.2, 0.7); if (rq > 0 && rq < 1) { g.beginPath(); g.arc(f.cx + 6 * s, f.y + f.h - 4 * s, (2 + rq * 7) * s, 0, 6.283); ink(g, 1.2 * s); g.stroke(); }
        g.globalAlpha = 1; }
    } });
  A('foehit', { label: 'Foe hits you', cls: 'foe', src: 'foe', len: 360, hit: 0.42, me: 5, shake: true, end: 'a crack across your bar, two red ink drops',
    draw: function (g, p, v) {
      var f = v.foe, m = v.me, s = v.s, i, t = ei(seg(p, 0.05, 0.42)), tx = m.x + m.w * 0.35, ty = m.cy;
      if (p < 0.55) { var x = lerp(f.cx + 10 * s, tx, t), y = lerp(f.y + f.h, ty, t), an = dirTo([f.cx, f.y + f.h], [tx, ty]);
        g.globalAlpha = 1 - seg(p, 0.45, 0.55);
        g.save(); g.translate(x, y); g.rotate(an); g.beginPath(); g.moveTo(8 * s, 0); g.lineTo(-14 * s, -4 * s); g.lineTo(-10 * s, 0); g.lineTo(-14 * s, 4 * s); g.closePath(); g.fillStyle = SPOT; g.fill(); ink(g, 1.3 * s); g.stroke(); g.restore();
        g.strokeStyle = SPOT; g.lineWidth = 1 * s; g.beginPath(); g.moveTo(lerp(f.cx, tx, t * 0.6), lerp(f.y + f.h, ty, t * 0.6)); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1; }
      if (p >= 0.42) { var q = seg(p, 0.42, 1), e = eo(seg(q, 0, 0.25)); g.globalAlpha = fadeOut(p, 0.88);
        line(g, [[tx - 14 * s * e, ty - 5 * s], [tx - 6 * s * e, ty + 3 * s], [tx, ty - 4 * s], [tx + 7 * s * e, ty + 4 * s], [tx + 15 * s * e, ty - 3 * s]]); ink(g, 2 * s); g.stroke();
        for (i = 0; i < 2; i++) { var dx = tx + (i ? 8 : -6) * s, dy = m.y + m.h + 3 * s + eo(seg(q, 0.1 + i * 0.1, 0.6)) * 8 * s;
          g.beginPath(); g.moveTo(dx, dy - 4 * s); g.quadraticCurveTo(dx + 3 * s, dy, dx, dy + 2 * s); g.quadraticCurveTo(dx - 3 * s, dy, dx, dy - 4 * s); g.fillStyle = SPOT; g.fill(); ink(g, 0.8 * s); g.stroke(); }
        g.globalAlpha = 1; }
    } });
})();
