// Pip Ember & Ribbon move effects: B3 + B4, Lila. ids: hit_lila, flurry, passbeat, mendstep, calmstep, galespin, encore, whirlwind, stilldance.
// The draw code is the owner-approved Ergo/Opus block, copied unchanged (offline-apps-design/new-ideas/ribbon-fx-ergo),
// so every move ends the way it did in its fx.html. Played by games/pipribbon/fx/play.js. Reads no rules.
(function (root) {
  'use strict';
  var M = root.RPGRibbonMoveFx;
  if (!M || !M.kit) return;
  var K = M.kit, FX = { add: M.add };
  var INK = K.INK, C = K.C, ARM = K.ARM, EL = K.EL, clamp = K.clamp, seg = K.seg, eo = K.eo, ei = K.ei, bump = K.bump, fade = K.fade, lerp = K.lerp, rnd = K.rnd, line = K.line, inkFill = K.inkFill, inkStroke = K.inkStroke, crescent = K.crescent, flame = K.flame, diamond = K.diamond, star = K.star, ribbon = K.ribbon, fan = K.fan, petal = K.petal, note = K.note, groundRing = K.groundRing, shard = K.shard, flake = K.flake, crest = K.crest, dome = K.dome, plus = K.plus, hitSpark = K.hitSpark, bits = K.bits, stepK = K.stepK, stepN = K.stepN, stepMarks = K.stepMarks, chains = K.chains, puff = K.puff, ropeSnap = K.ropeSnap;
  /* B3+B4 · Lila. Only FX.add calls and small drawing helpers. Real stage, recipes and engine stay untouched. */
  function hand(h) { return { x: h.cx, y: h.y + Math.min(h.h * 0.35, 40 * (h.w / 116)) }; }
  function clipStage(g, v) { g.save(); g.beginPath(); g.rect(0, 0, v.W, v.H); g.clip(); }
  function arcBand(g, cx, cy, rx, ry, a0, a1, w, col, s) {
    if (a1 <= a0) return;
    g.beginPath();
    for (var i = 0; i <= 56; i++) { var a = lerp(a0, a1, i / 56); g.lineTo(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
    inkStroke(g, w, col, s);
    g.beginPath();
    for (var j = 0; j <= 56; j++) { var b = lerp(a0, a1, j / 56); g.lineTo(cx + Math.cos(b) * (rx - w * 0.18), cy + Math.sin(b) * (ry - w * 0.18)); }
    line(g, Math.max(1.4 * s, w * 0.16), C.white); g.stroke();
  }
  function petalRing(g, x, y, rx, ry, n, r, col, s, turn) {
    for (var i = 0; i < n; i++) { var a = turn + i * Math.PI * 2 / n; petal(g, x + Math.cos(a) * rx, y + Math.sin(a) * ry, r, a + Math.PI / 2, col, s); }
  }

  /* 10 · Lila Hit: fan snaps open on the foe; the swipe closes into a folded fan and three rose diamonds. */
  FX.add('hit_lila', { label: 'Lila · Hit', len: 700, hit: 0.35, still: 0.43, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), R = f.h * 0.62 * k;
      stepMarks(g, v.heroes[1], p, v);
      var open = p < 0.62 ? 0.18 + 0.82 * eo(seg(p, 0, 0.2)) : lerp(0.88, 0.12, seg(p, 0.62, 0.9));
      if (p < 0.97) { g.globalAlpha = fade(p, 0.8, 0.98); fan(g, f.cx, f.cy + 11 * s, R, -Math.PI / 2, open, s); }
      var q = seg(p, 0.16, 0.46);
      if (q > 0 && p < 0.8) { g.globalAlpha = fade(p, 0.5, 0.8); crescent(g, f.cx - R * 0.16, f.cy + R * 0.12 + 11 * s, R, -2.55, -0.35, q, C.fan.pink, s, 10 * k); }
      hitSpark(g, f.cx, f.cy, f.h * 0.27 * k, seg(p, 0.31, 0.61), C.fan.rose, s);
      if (p > 0.62) {
        g.globalAlpha = fade(p, 0.86, 1);
        for (var i = 0; i < 3; i++) diamond(g, f.cx + (i - 1) * 13 * s, f.cy + f.h * 0.42 + (i % 2) * 4 * s, 5.5 * s * k, i === 1 ? C.fan.velvet : C.fan.pink, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 12 · Fan Flurry: three fan flicks cross in a zigzag; the ending is a diagonal rack of open fans and petals. */
  FX.add('flurry', { label: 'Fan Flurry', len: 900, hit: 0.3, still: 0.4, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 3);
      stepMarks(g, v.heroes[1], p, v);
      for (var i = 0; i < n; i++) {
        var a = 0.25 + i * 0.5 / n, q = seg(p, a, a + 0.14);
        if (q <= 0) continue;
        var x = f.cx + (i - (n - 1) / 2) * f.w * 0.12;
        var y = f.cy + ((i % 3) - 1) * f.h * 0.15;
        var op = 0.25 + 0.75 * eo(q);
        g.globalAlpha = fade(p, a + 0.38, 0.97);
        fan(g, x, y, f.h * 0.37 * k, -Math.PI / 2 + (i % 2 ? 0.72 : -0.72), op, s);
        if (p > a + 0.12 && p < a + 0.36) {
          g.globalAlpha = fade(p, a + 0.2, a + 0.38);
          crescent(g, x, y, f.h * 0.43 * k, -2.7 + i * 0.35, -0.55 + i * 0.35, 1, C.fan.rose, s, 6 * k);
        }
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.25 * k, seg(p, 0.28, 0.56), C.fan.pink, s);
      if (p > 0.66) {
        g.globalAlpha = fade(p, 0.86, 1);
        for (var j = 0; j < 3; j++) petal(g, f.cx - f.w * 0.34 + j * 12 * s, f.cy + f.h * 0.34 - j * 5 * s, 7 * s * k, -0.5 + j * 0.5, j === 1 ? C.fan.velvet : C.fan.rose, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 13 · Pass the Beat: a pink loop runs from Lila to Dob; it finishes as a small bow with three gold beat diamonds. */
  FX.add('passbeat', { label: 'Pass the Beat', len: 900, hit: 0.5, still: 0.56, shake: false, kind: 'burst', target: 'hero:2',
    rb: { shape: 'hero', move: 'none' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var h = v.heroes[1], b = v.heroes[2], f = v.foes[0], s = v.s, k = stepK(v), H = hand(h);
      stepMarks(g, h, p, v);
      var tap = seg(p, 0.12, 0.36);
      if (tap > 0 && p < 0.48) { g.globalAlpha = fade(p, 0.34, 0.48); fan(g, f.cx, f.cy, f.h * 0.25 * k, Math.PI / 2, 0.3 + 0.7 * eo(tap), s); }
      var cq = seg(p, 0.22, 0.48);
      if (cq > 0 && p < 0.72) {
        g.globalAlpha = fade(p, 0.58, 0.74);
        ribbon(g, H.x, H.y, lerp(H.x, b.cx - b.w * 0.42, eo(cq)), lerp(H.y, b.cy, eo(cq)), 5 * s, 1, 6 * s * k, C.fan.rose, s, 2);
      }
      var q = seg(p, 0.34, 0.62), rx = b.w * 0.48 * k, ry = b.h * 0.43 * k;
      if (q > 0 && p < 0.82) { g.globalAlpha = fade(p, 0.68, 0.84); arcBand(g, b.cx, b.cy, rx, ry, Math.PI, Math.PI + Math.PI * 2 * eo(q), 6 * s * k, C.fan.pink, s); }
      if (q > 0.15 && p < 0.78) {
        g.globalAlpha = fade(p, 0.62, 0.8);
        for (var i = 0; i < 3; i++) { var a = Math.PI + Math.PI * 2 * eo(q) * (i + 1) / 4; diamond(g, b.cx + Math.cos(a) * rx, b.cy + Math.sin(a) * ry, 5.5 * s * k, C.undone.gold, s); }
      }
      if (p > 0.62) {
        var e = eo(seg(p, 0.62, 0.82));
        g.globalAlpha = fade(p, 0.88, 1);
        ribbon(g, b.cx, b.cy, b.cx - 31 * s * e * k, b.cy - 16 * s * e, 9 * s, 1, 6 * s * k, C.fan.pink, s, 1);
        ribbon(g, b.cx, b.cy, b.cx + 31 * s * e * k, b.cy - 16 * s * e, 9 * s, 1, 6 * s * k, C.fan.rose, s, 1);
        diamond(g, b.cx, b.cy, 7 * s * k, C.undone.gold, s);
        for (var j = 0; j < 3; j++) diamond(g, b.cx + (j - 1) * 17 * s, b.y + 17 * s - (j === 1 ? 9 * s : 0), 5 * s, C.undone.gold, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 14 · Mend Step: a petal ring circles Dob's feet while lime pluses climb; it ends as a petal flower and one high plus. */
  FX.add('mendstep', { label: 'Mend Step', len: 900, hit: 0.45, still: 0.53, shake: false, kind: 'burst', target: 'hero:2',
    rb: { shape: 'hero', move: 'up' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var b = v.heroes[2], s = v.s, k = stepK(v), n = stepN(v, 3);
      var fy = Math.min(b.cy + b.h * 0.18, v.H - 22 * s), top = b.y + 5 * s;
      stepMarks(g, b, p, v);
      var ring = seg(p, 0.04, 0.34);
      if (ring > 0 && p < 0.88) {
        g.globalAlpha = fade(p, 0.72, 0.9);
        petalRing(g, b.cx, fy, b.w * 0.43 * k * eo(ring), 10 * s * k, 8, 7 * s * k, C.fan.rose, s, p * 0.8);
        arcBand(g, b.cx, fy, b.w * 0.43 * k, 10 * s * k, 0.15, Math.PI * 1.85 * eo(ring), 3 * s, C.gale.pale, s);
      }
      for (var i = 0; i < n; i++) {
        var q = seg(p, 0.2 + i * 0.07, 0.72 + i * 0.06);
        if (q <= 0 || p > 0.97) continue;
        var x = b.cx + (i - (n - 1) / 2) * 20 * s;
        var y = lerp(fy - 8 * s, top, eo(q));
        g.globalAlpha = fade(p, 0.82 + i * 0.02, 0.98);
        plus(g, x, y, (9 + (i % 2) * 2) * s * k, i % 2 ? C.heal.pale : C.heal.lime, s);
      }
      if (p > 0.66) {
        g.globalAlpha = fade(p, 0.88, 1);
        for (var j = 0; j < 4; j++) { var a = j * Math.PI / 2 + 0.4; petal(g, b.cx + Math.cos(a) * 8 * s, fy + Math.sin(a) * 6 * s, 8 * s * k, a, j % 2 ? C.fan.pink : C.fan.rose, s); }
        plus(g, b.cx, top + 4 * s, 11 * s * k, C.heal.lime, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 15 · Calm Step: one gale ribbon circles Dob and a dark puff lifts; the ending is three soot puffs over a low open ring. */
  FX.add('calmstep', { label: 'Calm Step', len: 900, hit: 0.45, still: 0.54, shake: false, kind: 'burst', target: 'hero:2',
    rb: { shape: 'hero', move: 'up' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var b = v.heroes[2], s = v.s, k = stepK(v);
      stepMarks(g, b, p, v);
      var q = seg(p, 0.05, 0.55);
      if (q > 0 && p < 0.8) {
        g.globalAlpha = fade(p, 0.64, 0.82);
        arcBand(g, b.cx, b.cy, b.w * 0.52 * k, b.h * 0.43 * k, Math.PI / 2, Math.PI / 2 + Math.PI * 2 * eo(q), 7 * s * k, C.gale.mid, s);
        arcBand(g, b.cx, b.cy, b.w * 0.43 * k, b.h * 0.35 * k, Math.PI / 2, Math.PI / 2 + Math.PI * 1.5 * eo(q), 3 * s, C.gale.pale, s);
      }
      var lift = eo(seg(p, 0.3, 0.92)), py = lerp(b.cy - 5 * s, b.y + 4 * s, lift);
      if (p > 0.25 && p < 0.82) {
        g.globalAlpha = fade(p, 0.68, 0.84);
        puff(g, b.cx + b.w * 0.18, py, 14 * s * k, C.soot.dark, s);
        puff(g, b.cx + b.w * 0.18 - 10 * s, py + 7 * s, 8 * s * k, C.soot.dark, s);
      }
      if (p > 0.62) {
        var e = eo(seg(p, 0.62, 0.84));
        g.globalAlpha = fade(p, 0.88, 1);
        arcBand(g, b.cx, Math.min(b.cy + b.h * 0.26, v.H - 18 * s), b.w * 0.46 * k, 11 * s * k, Math.PI * 0.15, Math.PI * 1.75, 4 * s * k, C.gale.mid, s);
        for (var i = 0; i < 3; i++) puff(g, b.cx + (i - 1) * 17 * s, b.y + 16 * s - (i === 1 ? 10 * s : 0) - e * 5 * s, (7 + (i === 1 ? 3 : 0)) * s * k, C.soot.dark, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 16 · Gale Spin: one oval gale ribbon circles the whole foe row; the ending opens into a right-hand curl and three petals. */
  FX.add('galespin', { label: 'Gale Spin · all foes', len: 1000, hit: 0.5, still: 0.57, shake: false, kind: 'burst', target: 'row',
    rb: { shape: 'row', move: 'across' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var R = v.row, s = v.s, k = stepK(v), rx = R.w * 0.48, ry = R.h * 0.68 * k;
      stepMarks(g, v.heroes[1], p, v);
      var q = seg(p, 0.16, 0.5);
      if (q > 0 && p < 0.82) {
        g.globalAlpha = fade(p, 0.68, 0.84);
        arcBand(g, R.cx, R.cy, rx, ry, Math.PI, Math.PI + Math.PI * 2 * eo(q), 8 * s * k, C.gale.mid, s);
        arcBand(g, R.cx, R.cy, rx * 0.93, ry * 0.86, Math.PI * 1.05, Math.PI + Math.PI * 1.8 * eo(q), 3 * s, C.gale.pale, s);
      }
      if (p > 0.5 && p < 0.82) {
        g.globalAlpha = fade(p, 0.66, 0.84);
        for (var i = 0; i < stepN(v, 4); i++) { var a = Math.PI + i * 1.35; petal(g, R.cx + Math.cos(a) * rx * 0.8, R.cy + Math.sin(a) * ry * 0.8, 6 * s, a, C.fan.rose, s); }
      }
      if (p > 0.62) {
        var e = eo(seg(p, 0.62, 0.82));
        g.globalAlpha = fade(p, 0.88, 1);
        arcBand(g, R.cx, R.cy, rx, ry, Math.PI * (0.72 + 0.12 * e), Math.PI * 2.92, 7 * s * k, C.gale.mid, s);
        arcBand(g, R.x + R.w * 0.87, R.cy, 18 * s * k * e, 13 * s * k * e, 0, Math.PI * 3.4 * e, 5 * s, C.gale.deep, s);
        for (var j = 0; j < 3; j++) petal(g, R.cx + (j - 1) * 25 * s, R.y + 4 * s - (j === 1 ? 7 * s : 0), 6 * s, -0.7 + j * 0.5, C.fan.rose, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 17 · Encore: petals and pluses rain over the party; the ending is a low pink garland with petal-and-plus charms. */
  FX.add('encore', { label: 'Encore · party', len: 1000, hit: 0.5, still: 0.58, shake: false, kind: 'burst', target: 'thing:party',
    rb: { shape: 'party', move: 'down' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var P = v.party, s = v.s, k = stepK(v), n = stepN(v, 9), x0 = 14 * s, x1 = v.W - 14 * s;
      stepMarks(g, v.heroes[1], p, v);
      var rq = seg(p, 0.12, 0.44);
      if (rq > 0 && p < 0.78) {
        g.globalAlpha = fade(p, 0.64, 0.8);
        ribbon(g, x0, P.cy - 5 * s, lerp(x0, x1, eo(rq)), P.cy - 10 * s, 9 * s, 1, 8 * s * k, C.fan.rose, s, 3);
      }
      if (p < 0.84) {
        for (var i = 0; i < n; i++) {
          var q = seg(p, 0.06 + 0.25 * rnd(i), 0.8 + 0.17 * rnd(i + 3));
          if (q <= 0) continue;
          var x = lerp(x0, x1, (i + 0.5) / n) + Math.sin(i * 2.1 + p * 3) * 3 * s;
          var y = lerp(P.y - 12 * s, v.H - 14 * s, q);
          g.globalAlpha = fade(p, 0.84, 0.98);
          if (i % 3 === 1) plus(g, x, y, 7 * s * k, C.heal.lime, s);
          else petal(g, x, y, 6.5 * s * k, q * 4 + i, i % 3 ? C.fan.pink : C.fan.rose, s);
        }
      }
      if (p > 0.62) {
        var e = eo(seg(p, 0.62, 0.82)), gy = Math.min(P.cy + 20 * s, v.H - 37 * s);
        g.globalAlpha = fade(p, 0.9, 1);
        ribbon(g, x0, gy, x1, gy, 7 * s * e, 1, 6 * s * k, C.fan.pink, s, 3);
        for (var j = 0; j < 7; j++) {
          var gx = lerp(x0 + 12 * s, x1 - 12 * s, j / 6), yy = gy + 13 * s + (j % 2) * 8 * s;
          if (j % 2) plus(g, gx, yy, 6 * s * k, C.heal.lime, s);
          else petal(g, gx, yy, 6 * s * k, j * 0.6, C.fan.rose, s);
        }
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 18 · Whirlwind: ribbon bands make a wide-top funnel with its thin tip on the foe; it ends as a rising gale braid and diamond. */
  FX.add('whirlwind', { label: 'Whirlwind', len: 1000, hit: 0.5, still: 0.58, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      var top = Math.max(12 * s, f.cy - f.h * 0.6 * k), bot = Math.min(v.H - 8 * s, f.y + f.h * 0.9);
      var half = Math.min(f.w * 0.52 * k, f.cx - 12 * s, v.W - f.cx - 12 * s);
      stepMarks(g, v.heroes[1], p, v);
      var q = seg(p, 0.12, 0.5);
      if (q > 0 && p < 0.82) {
        g.globalAlpha = fade(p, 0.7, 0.86);
        for (var i = 0; i < 5; i++) {
          var u = i / 4, y = lerp(top, bot, u), hw = lerp(half, 4 * s, u) * eo(q);
          ribbon(g, f.cx - hw, y, f.cx + hw, y + 4 * s * u, (3 + u * 2) * s, 1, (8 - i) * s * k, i % 2 ? C.gale.mid : C.gale.pale, s, 2);
        }
        g.beginPath();
        for (var j = 0; j <= 44; j++) { var u2 = j / 44, a = u2 * Math.PI * 4 + p * 2, hw2 = lerp(half, 3 * s, u2) * eo(q); g.lineTo(f.cx + Math.cos(a) * hw2, lerp(top, bot, u2)); }
        inkStroke(g, 3.5 * s, C.gale.deep, s);
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.26 * k, seg(p, 0.46, 0.72), C.gale.pale, s);
      if (p > 0.62) {
        var e = eo(seg(p, 0.62, 0.84)), bt = Math.max(22 * s, top);
        g.globalAlpha = fade(p, 0.9, 1);
        for (var m = 0; m < 3; m++) ribbon(g, f.cx + (m - 1) * 8 * s, f.cy, f.cx + (m - 1) * 10 * s, lerp(f.cy, bt, e), 5 * s, 1, 4 * s * k, m === 1 ? C.gale.pale : C.gale.mid, s, 3);
        diamond(g, f.cx, bt + 3 * s, 8 * s * k, C.gale.deep, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  /* 19 · Still Dance: four slow fan sweeps leave pale arcs; the ending is a four-arc pinwheel round one narrow rose fan. */
  FX.add('stilldance', { label: 'Still Dance', len: 1000, hit: 0.3, still: 0.42, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      clipStage(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 4), R = f.h * 0.7 * k, fy = f.cy + 12 * s;
      stepMarks(g, v.heroes[1], p, v);
      for (var i = 0; i < n; i++) {
        var a = 0.24 + i * 0.62 / n, q = seg(p, a, a + 0.15);
        if (q <= 0) continue;
        var side = i % 2 ? 0.85 : -0.85;
        g.globalAlpha = fade(p, a + 0.25, a + 0.43);
        fan(g, f.cx, fy, f.h * 0.72 * k, -Math.PI / 2 + side * eo(q), 0.3 + 0.7 * eo(q), s);
        if (p > a + 0.06) {
          g.globalAlpha = fade(p, a + 0.48, 0.98);
          crescent(g, f.cx, fy, R, -Math.PI / 2 + side - 0.8, -Math.PI / 2 + side + 0.8, eo(seg(p, a + 0.06, a + 0.23)), C.gale.pale, s, 7 * k);
        }
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.27 * k, seg(p, 0.28, 0.55), C.fan.rose, s);
      if (p > 0.68) {
        var e = eo(seg(p, 0.68, 0.86));
        g.globalAlpha = fade(p, 0.9, 1);
        for (var j = 0; j < 4; j++) {
          var b = j * Math.PI / 2 + 0.25;
          crescent(g, f.cx, f.cy, R * (0.88 + 0.06 * e), b, b + 1.25, 1, j % 2 ? C.gale.mid : C.gale.pale, s, 6 * k);
        }
        fan(g, f.cx, f.cy, f.h * 0.32 * k, -Math.PI / 2, 0.16, s);
      }
      g.globalAlpha = 1; g.restore();
    } });
})(typeof window !== 'undefined' ? window : globalThis);
