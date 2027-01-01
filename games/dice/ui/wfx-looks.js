// Pip Climb weapon fx (v1.345.0): the looks, Warrior, Ranger and Mage. Each: a short move (250-450 ms at Normal; Owl 850), then its OWN
// ending mark. draw(g, p, v): p 0..1, v = { foe, row, me, blk, src, s, W, H } in viewport px (boxes: x, y, w, h, cx, cy).
(function () {
  'use strict';
  var A = WFX.add, R = WFX.rnd, H = WFX.H;
  var cl = H.cl, seg = H.seg, eo = H.eo, ei = H.ei, lerp = H.lerp, fadeOut = H.fadeOut, ink = H.ink, crescent = H.crescent, sweep = H.sweep, scar = H.scar, arcPts = H.arcPts, burst = H.burst, ring = H.ring, flecks = H.flecks, puff = H.puff, arrow = H.arrow, plus = H.plus, shieldPath = H.shieldPath, flame = H.flame, zig = H.zig, line = H.line, fly = H.fly, dirTo = H.dirTo, star = H.star, rune = H.rune, env = H.env, orb = H.orb;
  var INK = H.INK, PAPER = H.PAPER, STEEL = H.STEEL, WAR = H.WAR, ARC = H.ARC, MAGE = H.MAGE, GUARD = H.GUARD, DRU = H.DRU, MAGI = H.MAGI, PEN = H.PEN, SPOT = H.SPOT, FIRE = H.FIRE, GOLD = H.GOLD, ACID = H.ACID, HEAL = H.HEAL, FROST = H.FROST, SMOKE = H.SMOKE;

  // ---------- Warrior ----------
  A('sword', { label: 'Sword', cls: 'warrior', src: 0, len: 320, hit: 0.32, dmg: 6, end: 'one slanted cut with paper flecks',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, ox = f.cx + 0.75 * F, oy = f.cy + 0.75 * F, r = 1.3 * F, a = -1.66, b = -3.4;
      sweep(g, p, ox, oy, r, a, b, 0.24 * F, STEEL, WAR, s);
      var e = seg(p, 0.3, 0.45), fo = fadeOut(p);
      if (e > 0) { g.globalAlpha = fo; scar(g, arcPts(ox, oy, r - 0.1 * F, -2.0, -2.0 - 1.1 * e, 8), s); g.globalAlpha = 1; }
      flecks(g, f.cx, f.cy, seg(p, 0.32, 1), 3, 0.7, -0.7, PAPER, s, 1);
    } });
  A('dual', { label: 'Dual Swords', cls: 'warrior', src: 1, len: 380, hit: 0.3, dmg: 3, hits: 2, end: 'an X of two cuts, red mark where they cross',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w;
      sweep(g, p, f.cx + 0.7 * F, f.cy + 0.7 * F, 1.2 * F, -1.75, -3.3, 0.2 * F, STEEL, WAR, s, 0);
      sweep(g, p, f.cx - 0.7 * F, f.cy + 0.7 * F, 1.2 * F, -1.39, 0.16, 0.2 * F, STEEL, WAR, s, 0.2);
      var fo = fadeOut(p), e1 = seg(p, 0.25, 0.4), e2 = seg(p, 0.45, 0.6), L = 0.42 * F;
      g.globalAlpha = fo;
      if (e1) scar(g, [[f.cx + L, f.cy - L], [f.cx + L - 2 * L * e1, f.cy - L + 2 * L * e1]], s);
      if (e2) scar(g, [[f.cx - L, f.cy - L], [f.cx - L + 2 * L * e2, f.cy - L + 2 * L * e2]], s);
      if (e2 >= 1) { g.save(); g.translate(f.cx, f.cy); g.rotate(0.785); g.fillStyle = SPOT; g.fillRect(-3 * s, -3 * s, 6 * s, 6 * s); ink(g, 1 * s); g.strokeRect(-3 * s, -3 * s, 6 * s, 6 * s); g.restore(); }
      g.globalAlpha = 1;
    } });
  A('long', { label: 'Long Sword', cls: 'warrior', src: 0, len: 400, hit: 0.36, dmg: 5, end: 'one long flat cut past both sides, wind lines',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, row = v.row;
      g.save(); g.translate(f.cx + 1.3 * F, f.cy - 1.5 * F); g.scale(1, 0.42);
      sweep(g, p, 0, 0, 2.1 * F * 1.2, 2.2, 0.9, 0.3 * F * 1.6, STEEL, WAR, s);
      g.restore();
      var e = seg(p, 0.32, 0.5), fo = fadeOut(p), x0 = Math.max(row.x + 4, f.x - 0.2 * F), x1 = f.x + f.w + 1.1 * F;
      g.globalAlpha = fo;
      if (e) scar(g, [[x0, f.cy + 2 * s], [lerp(x0, x1, e), f.cy - 3 * s]], s, WAR);
      var w = seg(p, 0.45, 1);
      if (w) { ink(g, 1.2 * s); for (var i = 0; i < 2; i++) { g.beginPath(); var yy = f.cy - 10 * s + i * 20 * s, xx = x1 + 6 * s + w * 18 * s; g.moveTo(xx, yy); g.lineTo(xx + 16 * s, yy); g.stroke(); } }
      g.globalAlpha = 1;
    } });
  A('fire', { label: 'Fire Sword', cls: 'warrior', src: 0, len: 420, hit: 0.34, dmg: 4, end: 'a charred cut, embers rising',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, F = f.w, ox = f.cx + 0.75 * F, oy = f.cy + 0.75 * F, r = 1.3 * F;
      sweep(g, p, ox, oy, r, -1.66, -3.4, 0.26 * F, FIRE, GOLD, s);
      var t = eo(seg(p, 0, 0.34)), i;
      for (i = 0; i < 4; i++) { var an = -1.66 + (-3.4 + 1.66) * t * (0.55 + i * 0.12), x = ox + Math.cos(an) * r, y = oy + Math.sin(an) * r, a = env(p, 0.05 + i * 0.05, 0.2 + i * 0.05, 0.5);
        if (a) { g.globalAlpha = a; flame(g, x, y, 12 * s, 4 * s, i % 2 ? GOLD : FIRE, 2 * s); g.globalAlpha = 1; } }
      var fo = fadeOut(p), e = seg(p, 0.32, 0.45);
      g.globalAlpha = fo;
      if (e) scar(g, arcPts(ox, oy, r - 0.1 * F, -2.0, -2.0 - 1.1 * e, 8), s, '#3a2a22', 3.2);
      var u = seg(p, 0.4, 1);
      for (i = 0; i < 4 && u; i++) { var ex = f.cx + (i - 1.5) * 9 * s + Math.sin(u * 7 + i) * 2 * s, ey = f.cy - u * (18 + i * 5) * s;
        g.beginPath(); g.arc(ex, ey, (2.4 - i * 0.3) * s, 0, 6.283); g.fillStyle = i % 2 ? GOLD : FIRE; g.fill(); }
      g.globalAlpha = 1;
    } });
  // ---------- Ranger (Archer) ----------
  function shot(g, p, v, o) { // o: lift, hitP, head, fl, L
    var s = v.s, t = eo(seg(p, 0, o.hit)), a = fly(v, t, o.lift), b = fly(v, Math.min(1, t + 0.02), o.lift);
    if (p < o.hit) {
      var tl = fly(v, Math.max(0, t - 0.12), o.lift);
      g.globalAlpha = 0.5; g.strokeStyle = o.fl; g.lineWidth = 1.2 * s; g.setLineDash([4 * s, 4 * s]); line(g, [tl, a]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
      arrow(g, a[0], a[1], t >= 0.98 ? dirTo(fly(v, 0.9, o.lift), fly(v, 1, o.lift)) : dirTo(a, b), o.L * s, s, o.head, o.fl);
    }
    var tw = env(p, 0, 0.04, 0.2);   // the string twang at the card
    if (tw) { g.globalAlpha = tw; g.strokeStyle = o.fl; g.lineWidth = 1.6 * s; g.beginPath(); g.arc(v.src.cx, v.src.y + 4 * s, 10 * s, 3.5, 5.9); g.stroke(); g.globalAlpha = 1; }
    return dirTo(fly(v, 0.9, o.lift), fly(v, 1, o.lift));
  }
  A('short', { label: 'Short Bow', cls: 'archer', src: 2, len: 300, hit: 0.42, dmg: 2, end: 'the arrow stuck in, quivering, tick marks',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, an = shot(g, p, v, { lift: 30 * s, hit: 0.42, fl: ARC, L: 20 });
      if (p >= 0.42) {
        var q = seg(p, 0.42, 1), w = Math.sin(q * 38) * 0.18 * (1 - q);
        g.globalAlpha = fadeOut(p, 0.86);
        arrow(g, f.cx + 2 * s, f.cy, an + w, 20 * s, s, STEEL, ARC);
        ink(g, 1.4 * s);
        for (var i = 0; i < 3; i++) { var a2 = an + 2.2 + i * 0.9; g.beginPath(); g.moveTo(f.cx + Math.cos(a2) * 8 * s, f.cy + Math.sin(a2) * 8 * s); g.lineTo(f.cx + Math.cos(a2) * 13 * s, f.cy + Math.sin(a2) * 13 * s); g.stroke(); }
        g.globalAlpha = 1;
      }
    } });
  A('longbow', { label: 'Long Bow', cls: 'archer', src: 2, len: 450, hit: 0.5, dmg: 5, end: 'a big arrow standing in the top, two dust puffs',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, an = shot(g, p, v, { lift: Math.min(v.foe.y + 40, 140) * s, hit: 0.5, fl: '#2a4a2e', L: 30 });
      if (p >= 0.5) {
        var q = seg(p, 0.5, 1);
        g.globalAlpha = fadeOut(p, 0.86);
        arrow(g, f.cx, f.y + f.h * 0.35, an, 30 * s, s, STEEL, '#2a4a2e');
        puff(g, f.cx - 9 * s - q * 8 * s, f.y + f.h * 0.35, (3 + q * 3) * s, '#d8d0bd', (1 - q) * 0.9, s);
        puff(g, f.cx + 9 * s + q * 8 * s, f.y + f.h * 0.35, (3 + q * 3) * s, '#d8d0bd', (1 - q) * 0.9, s);
        g.globalAlpha = 1;
      }
    } });
  A('cross', { label: 'Crossbow', cls: 'archer', src: 3, len: 280, hit: 0.3, dmg: 5, pierce: true, end: 'a punched hole with cracks, bolt out the back',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, a = [v.src.cx, v.src.y], c = [f.cx, f.cy], an = dirTo(a, c), L = Math.hypot(c[0] - a[0], c[1] - a[1]);
      var t = eo(seg(p, 0, 0.42)) * (L + 0.5 * f.w), x = a[0] + Math.cos(an) * t, y = a[1] + Math.sin(an) * t;
      if (p < 0.5) {
        ink(g, 1 * s); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x - Math.cos(an) * 40 * s, y - Math.sin(an) * 40 * s); g.lineTo(x, y); g.stroke(); g.globalAlpha = 1;
        g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = '#5b5b55'; g.fillRect(-16 * s, -2 * s, 16 * s, 4 * s); ink(g, 1.2 * s); g.strokeRect(-16 * s, -2 * s, 16 * s, 4 * s);
        g.beginPath(); g.moveTo(5 * s, 0); g.lineTo(0, -4 * s); g.lineTo(0, 4 * s); g.closePath(); g.fillStyle = STEEL; g.fill(); g.stroke(); g.restore();
      }
      if (p >= 0.3) {
        var q = seg(p, 0.3, 1);
        g.globalAlpha = fadeOut(p, 0.86);
        g.beginPath(); g.arc(f.cx, f.cy, 5 * s, 0, 6.283); g.fillStyle = INK; g.fill();
        ink(g, 1.3 * s);
        for (var i = 0; i < 6; i++) { var b = i * 1.047 + 0.3, r1 = (8 + eo(seg(q, 0, 0.3)) * 8 + R(i) * 4) * s; line(g, [[f.cx + Math.cos(b) * 6 * s, f.cy + Math.sin(b) * 6 * s], [f.cx + Math.cos(b + 0.2) * r1 * 0.6, f.cy + Math.sin(b + 0.2) * r1 * 0.6], [f.cx + Math.cos(b) * r1, f.cy + Math.sin(b) * r1]]); g.stroke(); }
        var bx = f.cx + Math.cos(an) * 0.5 * f.w, by = f.cy + Math.sin(an) * 0.5 * f.w;
        g.save(); g.translate(bx, by); g.rotate(an); g.fillStyle = '#5b5b55'; g.fillRect(-8 * s, -2 * s, 8 * s, 4 * s); ink(g, 1.2 * s); g.strokeRect(-8 * s, -2 * s, 8 * s, 4 * s); g.restore();
        g.globalAlpha = 1;
      }
    } });
  A('acid', { label: 'Acid Bow', cls: 'archer', src: 2, len: 380, hit: 0.4, dmg: 2, end: 'green drips running down, small bubbles',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s; shot(g, p, v, { lift: 26 * s, hit: 0.4, head: ACID, fl: ACID, L: 20 });
      if (p >= 0.4) {
        var q = seg(p, 0.4, 1), i;
        g.globalAlpha = fadeOut(p, 0.86);
        var sp = seg(q, 0, 0.25);
        if (sp < 1) for (i = 0; i < 6; i++) { var b = i * 1.047, d = eo(sp) * 14 * s; g.beginPath(); g.arc(f.cx + Math.cos(b) * d, f.cy - 6 * s + Math.sin(b) * d, 2.2 * s, 0, 6.283); g.fillStyle = ACID; g.fill(); }
        for (i = 0; i < 3; i++) { var x = f.cx + (i - 1) * 10 * s, top = f.cy - 6 * s, len = eo(seg(q, 0.05 + i * 0.08, 0.8)) * (14 + i * 5) * s;
          g.beginPath(); g.moveTo(x - 2.5 * s, top); g.lineTo(x - 2 * s, top + len); g.arc(x, top + len, 2.5 * s, 3.14, 0, true); g.lineTo(x + 2.5 * s, top); g.closePath(); g.fillStyle = ACID; g.fill(); ink(g, 1 * s); g.stroke(); }
        for (i = 0; i < 3; i++) { var bq = seg(q, 0.3 + i * 0.15, 0.8 + i * 0.05); if (bq > 0 && bq < 1) { g.beginPath(); g.arc(f.cx + (i - 1) * 14 * s, f.cy + 8 * s - bq * 16 * s, 2.5 * s, 0, 6.283); ink(g, 1 * s); g.stroke(); } }
        g.globalAlpha = 1;
      }
    } });
  // ---------- Mage: the four wells cast from the well card ----------
  A('arc', { label: 'Oak Well \u00b7 Arc', cls: 'mage', src: 4, len: 400, hit: 0.42, dmg: 3, end: 'a ring of crackle sparks, mana diamonds',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s; rune(g, v.src.cx, v.src.y + 14 * s, p, MAGE, s);
      var a = env(p, 0.2, 0.3, 0.55);
      if (a) { var pts = zig(g, v.src.cx, v.src.y, f.cx, f.cy, 9, 12 * s, Math.floor(p * 25) * 3);
        g.globalAlpha = a; line(g, pts); ink(g, 5 * s); g.stroke(); g.strokeStyle = '#c9a8f0'; g.lineWidth = 2.4 * s; g.stroke(); g.strokeStyle = PAPER; g.lineWidth = 0.9 * s; g.stroke(); g.globalAlpha = 1; }
      if (p >= 0.42) {
        var q = seg(p, 0.42, 1), i; g.globalAlpha = fadeOut(p, 0.86);
        for (i = 0; i < 8; i++) { var b = i * 0.785 + q * 1.5, r = f.w * 0.62, x = f.cx + Math.cos(b) * r, y = f.cy + Math.sin(b) * r, o = Math.floor(q * 20 + i) % 2;
          ink(g, 1.4 * s); g.beginPath(); g.moveTo(x - 3 * s, y - 3 * s); g.lineTo(x + (o ? 2 : -1) * s, y); g.lineTo(x - 1 * s, y + 1 * s); g.lineTo(x + 3 * s, y + 4 * s); g.stroke(); }
        for (i = 0; i < 2; i++) { var dx = f.cx + (i ? 16 : -16) * s, dy = f.y - 4 * s - q * 6 * s; g.beginPath(); g.moveTo(dx, dy - 5 * s); g.lineTo(dx + 4 * s, dy); g.lineTo(dx, dy + 5 * s); g.lineTo(dx - 4 * s, dy); g.closePath(); g.fillStyle = '#4a6fd8'; g.fill(); ink(g, 1 * s); g.stroke(); }
        g.globalAlpha = 1;
      }
    } });
  A('fireball', { label: 'Fire Well \u00b7 Fireball', cls: 'mage', src: 4, len: 440, hit: 0.5, dmg: 5, shake: true, end: 'a scorch ring, two smoke wisps',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s; rune(g, v.src.cx, v.src.y + 14 * s, p, FIRE, s);
      if (p < 0.5) { var t = ei(seg(p, 0.15, 0.5)), q = fly(v, t, 20 * s), r = (5 + 5 * seg(p, 0, 0.3)) * s;
        g.globalAlpha = 0.5; orb(g, lerp(q[0], v.src.cx, 0.08), lerp(q[1], v.src.y, 0.08), r * 0.8, GOLD, s); g.globalAlpha = 1; orb(g, q[0], q[1], r, FIRE, s); }
      var b = seg(p, 0.5, 0.75); if (b > 0 && b < 1) { g.globalAlpha = 1 - b; orb(g, f.cx, f.cy, (10 + 14 * eo(b)) * s, FIRE, s); orb(g, f.cx, f.cy, (6 + 8 * eo(b)) * s, GOLD, s); g.globalAlpha = 1; }
      if (p >= 0.6) {
        var q2 = seg(p, 0.6, 1); g.globalAlpha = fadeOut(p, 0.86);
        g.beginPath(); g.arc(f.cx, f.cy + 4 * s, f.w * 0.42, 0, 6.283); g.strokeStyle = '#4a2e1e'; g.lineWidth = 3.5 * s; g.setLineDash([5 * s, 3 * s]); g.stroke(); g.setLineDash([]);
        for (var i = 0; i < 2; i++) { var x = f.cx + (i ? 10 : -10) * s; ink(g, 1.3 * s); g.strokeStyle = SMOKE; g.beginPath(); for (var j = 0; j <= 8; j++) { var yy = f.y + 6 * s - j * 2.5 * s * (0.4 + q2); g.lineTo(x + Math.sin(j * 0.9 + i) * 3 * s, yy); } g.stroke(); }
        g.globalAlpha = 1;
      }
    } });
  A('lance', { label: 'Rune Well \u00b7 Frost Lance', cls: 'mage', src: 4, len: 380, hit: 0.44, dmg: 4, end: 'frost crystals on the four corners',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s; rune(g, v.src.cx, v.src.y + 14 * s, p, FROST, s);
      if (p < 0.5) { var t = eo(seg(p, 0.12, 0.44)), a = fly(v, t, 0), an = dirTo([v.src.cx, v.src.y], [f.cx, f.cy]);
        g.save(); g.translate(a[0], a[1]); g.rotate(an); g.beginPath(); g.moveTo(8 * s, 0); g.lineTo(-10 * s, -5 * s); g.lineTo(-22 * s, 0); g.lineTo(-10 * s, 5 * s); g.closePath();
        g.fillStyle = FROST; g.fill(); ink(g, 1.3 * s); g.stroke(); g.restore(); }
      if (p >= 0.44) {
        var q = eo(seg(p, 0.44, 0.7)); g.globalAlpha = fadeOut(p, 0.86);
        [[f.x, f.y], [f.x + f.w, f.y], [f.x, f.y + f.h], [f.x + f.w, f.y + f.h]].forEach(function (c, i) {
          var r = (4 + 4 * q) * s; ink(g, 1.2 * s); g.strokeStyle = PEN;
          g.save(); g.translate(c[0], c[1]); g.rotate(i * 0.4); g.beginPath();
          for (var j = 0; j < 3; j++) { var b = j * 1.047; g.moveTo(-Math.cos(b) * r, -Math.sin(b) * r); g.lineTo(Math.cos(b) * r, Math.sin(b) * r); }
          g.stroke(); g.restore();
        });
        g.strokeStyle = FROST; g.lineWidth = 2 * s; g.strokeRect(f.x + 1 * s, f.y + 1 * s, f.w - 2 * s, f.h - 2 * s);
        g.globalAlpha = 1;
      }
    } });
  A('jolt', { label: 'Storm Well \u00b7 Jolt', cls: 'mage', src: 4, len: 380, hit: 0.45, dmg: 3, end: 'the cloud breaks into three puffs, static dots',
    draw: function (g, p, v) {
      var f = v.foe, s = v.s, cy = Math.max(f.y - 18 * s, 6 * s), c = eo(seg(p, 0, 0.3)); rune(g, v.src.cx, v.src.y + 14 * s, p, MAGE, s);
      if (p < 0.55) for (var i = 0; i < 3; i++) puff(g, f.cx + (i - 1) * 11 * s * c, cy, (7 + (i === 1 ? 3 : 0)) * s * c, '#b9b6ad', 1, s);
      var a = env(p, 0.32, 0.38, 0.58);
      if (a) { g.globalAlpha = a; line(g, zig(g, f.cx, cy + 6 * s, f.cx + 2 * s, f.cy + 6 * s, 5, 6 * s, 7)); ink(g, 5 * s); g.stroke(); g.strokeStyle = GOLD; g.lineWidth = 2.4 * s; g.stroke(); g.globalAlpha = 1; }
      if (p >= 0.55) {
        var q = seg(p, 0.55, 1); g.globalAlpha = fadeOut(p, 0.86);
        for (i = 0; i < 3; i++) puff(g, f.cx + (i - 1) * (14 + q * 14) * s, cy - q * 4 * s, (4 - q * 1.5) * s, '#cfccc3', 1, s);
        for (i = 0; i < 6; i++) if ((Math.floor(q * 12) + i) % 2) { g.beginPath(); g.arc(f.cx + (R(i) - 0.5) * f.w, f.cy + (R(i + 4) - 0.5) * f.h, 1.6 * s, 0, 6.283); g.fillStyle = GOLD; g.fill(); ink(g, 0.8 * s); g.stroke(); }
        g.globalAlpha = 1;
      }
    } });
})();
