// Pip Ember & Ribbon move effects: B1 + B2, Soren. ids: hit_soren, embercut, breath, cleave, emberarc, cinderfall, calmember, shadeheart.
// The draw code is the owner-approved Ergo/Opus block, copied unchanged (offline-apps-design/new-ideas/ribbon-fx-ergo),
// so every move ends the way it did in its fx.html. Played by games/pipribbon/fx/play.js. Reads no rules.
(function (root) {
  'use strict';
  var M = root.RPGRibbonMoveFx;
  if (!M || !M.kit) return;
  var K = M.kit, FX = { add: M.add };
  var INK = K.INK, C = K.C, ARM = K.ARM, EL = K.EL, clamp = K.clamp, seg = K.seg, eo = K.eo, ei = K.ei, bump = K.bump, fade = K.fade, lerp = K.lerp, rnd = K.rnd, line = K.line, inkFill = K.inkFill, inkStroke = K.inkStroke, crescent = K.crescent, flame = K.flame, diamond = K.diamond, star = K.star, ribbon = K.ribbon, fan = K.fan, petal = K.petal, note = K.note, groundRing = K.groundRing, shard = K.shard, flake = K.flake, crest = K.crest, dome = K.dome, plus = K.plus, hitSpark = K.hitSpark, bits = K.bits, stepK = K.stepK, stepN = K.stepN, stepMarks = K.stepMarks, chains = K.chains, puff = K.puff, ropeSnap = K.ropeSnap;
  /* ===== ERGO DRAWS HERE: B1 + B2 (Soren). FX.add calls + small helpers only. ===== */
  // Clip to the stage: late particles never leave it (owner rule: clip late particles to the stage).
  function fxClip(g, v) { g.save(); g.beginPath(); g.rect(0, 0, v.W, v.H); g.clip(); }
  // Round soft glow: palette fill at low alpha, full-strength ink rim (no gradient, no shadow).
  function glowDisc(g, x, y, r, col, s, a) {
    if (r <= 0) return;
    g.beginPath(); g.arc(x, y, r, 0, 6.283);
    g.save(); g.globalAlpha *= a; g.fillStyle = col; g.fill(); g.restore();
    line(g, 2.2 * s, INK); g.stroke();
  }
  // Flat moon arc band swept a0 -> a1 (the crescent's look, but the band stays whole behind the leading edge).
  function arcBand(g, cx, cy, r, a0, a1, q, w, col, s) {
    var a = lerp(a0, a1, eo(q));
    if (a - a0 < 0.02) return;
    g.beginPath(); g.arc(cx, cy, r, a0, a, false); inkStroke(g, w, col, s);
    g.beginPath(); g.arc(cx, cy, r - w * 0.28, a0, a, false); line(g, Math.max(1.5 * s, w * 0.16), C.white); g.stroke();
  }
  // Tall steel blade pointing down, tip at (x, y + h).
  function blade(g, x, y, w, h, col, s) {
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + w * 0.5, y + h * 0.18); g.lineTo(x + w * 0.34, y + h * 0.78);
    g.lineTo(x, y + h); g.lineTo(x - w * 0.34, y + h * 0.78); g.lineTo(x - w * 0.5, y + h * 0.18);
    g.closePath(); inkFill(g, col, s);
    g.beginPath(); g.moveTo(x, y + h * 0.12); g.lineTo(x, y + h * 0.72); line(g, 2.4 * s, C.white); g.stroke();
  }
  // Heart-shaped flame, centred on (x, y), h tall.
  function heart(g, x, y, h, col, s) {
    var w = h * 0.95;
    g.beginPath();
    g.moveTo(x, y + h * 0.42);
    g.bezierCurveTo(x - w * 0.62, y + h * 0.05, x - w * 0.52, y - h * 0.42, x - w * 0.22, y - h * 0.36);
    g.bezierCurveTo(x - w * 0.05, y - h * 0.33, x, y - h * 0.18, x, y - h * 0.12);
    g.bezierCurveTo(x, y - h * 0.18, x + w * 0.05, y - h * 0.33, x + w * 0.22, y - h * 0.36);
    g.bezierCurveTo(x + w * 0.52, y - h * 0.42, x + w * 0.62, y + h * 0.05, x, y + h * 0.42);
    g.closePath(); inkFill(g, col, s);
  }
  // Small gold sun (Ember Arc's own ending): disc + 8 short rays.
  function sun(g, x, y, r, col, s) {
    g.beginPath();
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4;
      g.moveTo(x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 1.3);
      g.lineTo(x + Math.cos(a) * r * 1.8, y + Math.sin(a) * r * 1.8); }
    inkStroke(g, 2.6 * s, col, s);
    g.beginPath(); g.arc(x, y, r, 0, 6.283); inkFill(g, col, s);
  }
  // Flat ember pool on the floor.
  function pool(g, x, y, rx, col, s, a) {
    g.beginPath(); g.ellipse(x, y, rx, rx * 0.32, 0, 0, 6.283);
    g.save(); g.globalAlpha *= a; g.fillStyle = col; g.fill(); g.restore();
    line(g, 2.2 * s, INK); g.stroke();
  }
  // Tall ember shard standing on (x, y) (Ember Cleave's own ending).
  function emberShard(g, x, y, h, s) {
    var w = h * 0.34;
    g.beginPath();
    g.moveTo(x - w * 0.5, y); g.lineTo(x - w * 0.32, y - h * 0.62); g.lineTo(x, y - h);
    g.lineTo(x + w * 0.32, y - h * 0.62); g.lineTo(x + w * 0.5, y); g.closePath();
    inkFill(g, C.ember.deep, s);
    g.beginPath(); g.moveTo(x, y - h * 0.82); g.lineTo(x, y - h * 0.18); line(g, 2.2 * s, C.ember.glow); g.stroke();
  }
  // White-steel X scratch over the foe's chest (Hit's own ending).
  function scratchX(g, x, y, rx, ry, s) {
    g.beginPath();
    g.moveTo(x - rx, y - ry); g.lineTo(x + rx, y + ry);
    g.moveTo(x + rx, y - ry); g.lineTo(x - rx, y + ry);
    inkStroke(g, 5 * s, C.sword.steel, s);
    g.beginPath();
    g.moveTo(x - rx, y - ry); g.lineTo(x + rx, y + ry);
    g.moveTo(x + rx, y - ry); g.lineTo(x - rx, y + ry);
    line(g, 1.6 * s, C.white); g.stroke();
    star(g, x, y, 8 * s, C.white, s, 4);
    diamond(g, x + rx * 0.75, y - ry * 0.75, 3.5 * s, C.sword.steel, s);
  }
  // Glowing diagonal ember scar + three sparks on the foe (Ember Cut's own ending).
  function emberScar(g, f, s, k) {
    var x0 = f.cx - f.w * 0.3, y0 = f.cy + f.h * 0.24, x1 = f.cx + f.w * 0.3, y1 = f.cy - f.h * 0.24;
    g.save(); g.globalAlpha *= 0.3;
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); line(g, 14 * s, C.ember.glow); g.stroke();
    g.restore();
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); inkStroke(g, 5 * s, C.ember.hot, s);
    g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); line(g, 1.8 * s, C.ember.core); g.stroke();
    diamond(g, lerp(x0, x1, 0.25), lerp(y0, y1, 0.25) - 8 * s, 5 * s * k, C.ember.core, s);
    diamond(g, lerp(x0, x1, 0.55), lerp(y0, y1, 0.55) + 8 * s, 4 * s * k, C.ember.hot, s);
    diamond(g, x1, y1 - 8 * s, 4.5 * s * k, C.ember.core, s);
  }
  // Soft orange ring round the foe's base + one rising wisp (Calm Ember's own ending).
  function calmEnding(g, f, s, k) {
    var x = f.cx, y = f.y + f.h * 0.92, rx = f.w * 0.38 * k;
    g.save(); g.globalAlpha *= 0.3;
    g.beginPath(); g.ellipse(x, y, rx, rx * 0.32, 0, 0, 6.283); line(g, 12 * s, C.ember.glow); g.stroke();
    g.restore();
    groundRing(g, x, y, rx, 4 * s, C.ember.glow, s);
    groundRing(g, x, y, rx * 0.82, 2 * s, C.ember.core, s);
    var wx = x + f.w * 0.16, wy = y - 4 * s;
    g.beginPath(); g.moveTo(wx, wy); g.bezierCurveTo(wx - 8 * s, wy - 12 * s, wx + 10 * s, wy - 22 * s, wx + 2 * s, wy - 34 * s);
    inkStroke(g, 3 * s, C.ember.glow, s);
    diamond(g, wx + 2 * s, wy - 38 * s, 4 * s * k, C.ember.core, s);
  }

  // B1 · 1 Hit (Soren): one steel moon cut rising left to right, white shine, small steel spark.
  FX.add('hit_soren', { label: 'Hit', len: 700, hit: 0.35, still: 0.42, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), R = Math.max(f.w, f.h) * 0.5 * k, am = -2.2;
      stepMarks(g, v.heroes[0], p, v);
      var q = seg(p, 0.06, 0.36);
      if (q > 0) {
        var ox = f.cx - Math.cos(am) * R, oy = f.cy - Math.sin(am) * R;
        g.globalAlpha = fade(p, 0.48, 0.66);
        crescent(g, ox, oy, R, am - 1.1, am + 1.1, q, C.sword.steel, s, 11 * k);
        g.globalAlpha = 1;
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.2 * k, seg(p, 0.29, 0.52), C.sword.steel, s);
      // ending: a white-steel X scratch with a bright glint over the foe's chest
      var e = seg(p, 0.5, 0.62);
      if (e > 0) {
        g.globalAlpha = fade(p, 0.88, 1) * eo(e);
        scratchX(g, f.cx, f.cy, f.w * 0.28 * k, f.h * 0.22 * k, s);
        g.globalAlpha = 1;
      }
    } });

  // B1 · 2 Ember Cut: one wide moon cut with a flame trail, ember spark.
  FX.add('embercut', { label: 'Ember Cut', len: 800, hit: 0.38, still: 0.44, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), R = Math.max(f.w, f.h) * 0.52 * k, am = -2.35;
      stepMarks(g, v.heroes[0], p, v);
      var q = seg(p, 0.06, 0.4);
      if (q > 0) {
        var ox = f.cx - Math.cos(am) * R, oy = f.cy - Math.sin(am) * R;
        var lead = lerp(am - 1.15, am + 1.15, eo(q)), n = stepN(v, 3);
        g.globalAlpha = fade(p, 0.5, 0.7);
        crescent(g, ox, oy, R, am - 1.15, am + 1.15, q, C.sword.steel, s, 15 * k);
        for (var j = 0; j < n; j++) {
          var aa = lead - 0.3 - j * 0.4, fx = ox + Math.cos(aa) * R, fy = oy + Math.sin(aa) * R + 5 * s;
          flame(g, fx, fy, (16 - j * 2) * s * k, j ? C.ember.glow : C.ember.hot, s, 0.15);
        }
        g.globalAlpha = 1;
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.24 * k, seg(p, 0.32, 0.58), C.ember.core, s);
      // ending: a glowing diagonal ember scar with three sparks on the foe
      var e = seg(p, 0.48, 0.62);
      if (e > 0) {
        g.globalAlpha = fade(p, 0.9, 1) * eo(e);
        emberScar(g, f, s, k);
        g.globalAlpha = 1;
      }
    } });

  // B1 · 4 Steady Breath: three soft white breath rings rise off the hero, lime plus signs.
  FX.add('breath', { label: 'Steady Breath', len: 900, hit: 0.4, still: 0.5, shake: false, kind: 'burst', target: 'hero:2',
    rb: { shape: 'hero', move: 'up' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var h = v.heroes[2], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[0], p, v);
      var rise = eo(seg(p, 0.38, 0.95)) * 52 * s;
      for (var i = 0; i < 3; i++) {
        var q = seg(p, 0.04 + i * 0.04, 0.28 + i * 0.04);
        if (q <= 0) continue;
        var rad = (0.24 + 0.12 * i) * h.w * k, y = h.cy - rise * (1 + i * 0.12);
        g.globalAlpha = (0.85 - 0.12 * i) * eo(q) * fade(p, 0.82, 1);
        g.beginPath(); g.arc(h.cx, y, rad, 0, 6.283); inkStroke(g, 3 * s, i === 1 ? C.parch : C.white, s);
      }
      for (var j = 0; j < 3; j++) {
        var qp = seg(p, 0.12 + j * 0.05, 0.36 + j * 0.05);
        if (qp <= 0) continue;
        g.globalAlpha = eo(qp) * fade(p, 0.84, 1);
        plus(g, h.cx + (j - 1) * 24 * s, h.cy + 8 * s - rise * 1.15 - j * 7 * s, 7 * s * k, C.heal.lime, s);
      }
      g.globalAlpha = 1;
    } });

  // B1 · 5 Ember Cleave: a tall blade drops top-down through the foe, ember burst at the foot, shake.
  FX.add('cleave', { label: 'Ember Cleave', len: 900, hit: 0.45, still: 0.52, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'down' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[0], p, v);
      var q = seg(p, 0.06, 0.46), h = f.h * 1.35 * k, w = f.w * 0.36 * k;
      if (q > 0) {
        var yTop = lerp(-h * 0.55, f.cy - h * 0.5, eo(q));
        g.globalAlpha = fade(p, 0.56, 0.78);
        blade(g, f.cx, yTop, w, h, C.sword.steel, s);
        g.globalAlpha = 1;
      }
      var b = seg(p, 0.36, 0.62);
      if (b > 0 && b < 1) {
        g.globalAlpha = fade(b, 0.55, 1);
        hitSpark(g, f.cx, f.y + f.h * 0.92, f.h * 0.42 * k, b, C.ember.hot, s);
        bits(g, f.cx, f.y + f.h * 0.9, b, stepN(v, 5), f.h * 0.4 * k, 'diamond', 5, C.ember.glow, s, 2);
        g.globalAlpha = 1;
      }
      // ending: a tall ember shard standing in the floor under the foe
      var e = seg(p, 0.52, 0.68);
      if (e > 0) {
        g.globalAlpha = fade(p, 0.9, 1) * eo(e);
        emberShard(g, f.cx + f.w * 0.16, f.y + f.h * 0.96, 46 * s * k, s);
        diamond(g, f.cx + f.w * 0.16, f.y + f.h * 0.96 - 52 * s * k, 4 * s * k, C.ember.core, s);
        g.globalAlpha = 1;
      }
    } });

  // B2 · 6 Ember Arc: ONE huge flat moon arc sweeps the whole row left to right, flames along its edge.
  FX.add('emberarc', { label: 'Ember Arc', len: 1000, hit: 0.5, still: 0.56, shake: true, kind: 'burst', target: 'row',
    rb: { shape: 'row', move: 'across' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var R = v.row, s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[0], p, v);
      var rad = R.w * 0.52 * k, cy = rad + 14 * s;
      var sw = seg(p, 0.16, 0.58);
      if (sw > 0) {
        var a = lerp(Math.PI, Math.PI * 2, eo(sw)), n = stepN(v, 6);
        g.globalAlpha = fade(p, 0.62, 0.76);
        arcBand(g, R.cx, cy, rad, Math.PI, Math.PI * 2, sw, 18 * s * k, C.sword.steel, s);
        for (var j = 0; j < n; j++) {
          var aa = lerp(Math.PI, a, n === 1 ? 0 : j / (n - 1));
          var fx = R.cx + Math.cos(aa) * rad, fy = cy + Math.sin(aa) * rad + 8 * s;
          flame(g, fx, fy, (12 + 6 * rnd(j)) * s * k, j % 2 ? C.ember.glow : C.ember.hot, s, 0.12);
        }
        g.globalAlpha = 1;
      }
      // ending: a little gold sun over the row centre with two ember sparks
      var e = seg(p, 0.55, 0.7);
      if (e > 0) {
        g.globalAlpha = fade(p, 0.88, 1) * eo(e);
        sun(g, R.cx, R.cy - 4 * s, 10 * s * k, C.ember.core, s);
        diamond(g, R.cx + 28 * s, R.cy - 18 * s, 4 * s * k, C.undone.gold, s);
        diamond(g, R.cx + 42 * s, R.cy - 8 * s, 3 * s * k, C.ember.glow, s);
        g.globalAlpha = 1;
      }
    } });

  // B2 · 7 Cinder Fall: sparks and small flames rain DOWN onto the foe, ember pool at its feet.
  FX.add('cinderfall', { label: 'Cinder Fall', len: 1000, hit: 0.5, still: 0.56, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'down' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 9);
      stepMarks(g, v.heroes[0], p, v);
      for (var i = 0; i < n; i++) {
        var d = 0.06 + rnd(i * 3) * 0.14, dur = 0.24 + rnd(i * 5 + 1) * 0.12;
        var q = seg(p, d, d + dur);
        if (q <= 0 || q >= 1) continue;
        var x = f.cx + (rnd(i * 7 + 2) - 0.5) * f.w * 0.9;
        var ys = Math.max(5 * s, f.y - (25 + 55 * rnd(i * 11)) * s);
        var ye = f.y + f.h * (0.15 + 0.5 * rnd(i * 13 + 3));
        g.globalAlpha = fade(p, 0.6, 0.78);
        flame(g, x, lerp(ys, ye, eo(q)), (9 + 8 * rnd(i * 17)) * s * k, i % 3 ? C.ember.glow : C.ember.hot, s, (rnd(i) - 0.5) * 0.3);
      }
      g.globalAlpha = 1;
      hitSpark(g, f.cx, f.cy, f.h * 0.36 * k, seg(p, 0.42, 0.68), C.ember.hot, s);
      var pq = seg(p, 0.38, 0.58);
      if (pq > 0) {
        g.globalAlpha = eo(pq) * fade(p, 0.86, 1);
        pool(g, f.cx, f.y + f.h * 0.95, f.w * 0.42 * k, C.ember.glow, s, 0.45);
        g.globalAlpha = 1;
      }
      // ending: the flat ember pool with two last flame licks and one hanging spark
      var e = seg(p, 0.55, 0.7);
      if (e > 0) {
        g.globalAlpha = fade(p, 0.88, 1) * eo(e);
        flame(g, f.cx - f.w * 0.2, f.y + f.h * 0.95, 16 * s * k, C.ember.hot, s, -0.15);
        flame(g, f.cx + f.w * 0.22, f.y + f.h * 0.95, 12 * s * k, C.ember.core, s, 0.15);
        diamond(g, f.cx, f.y + f.h * 0.95 - 30 * s, 4 * s * k, C.ember.glow, s);
        g.globalAlpha = 1;
      }
    } });

  // B2 · 8 Calm Ember: one slow horizontal cut, a steady round ember glow (no spikes), soft.
  FX.add('calmember', { label: 'Calm Ember', len: 900, hit: 0.45, still: 0.52, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[0], p, v);
      var q = seg(p, 0.06, 0.42);
      if (q > 0) {
        g.globalAlpha = eo(q) * fade(p, 0.6, 0.8);
        glowDisc(g, f.cx, f.cy, f.h * 0.46 * k * eo(q), C.ember.glow, s, 0.5);
        g.globalAlpha = 1;
      }
      var cq = seg(p, 0.14, 0.46);
      if (cq > 0) {
        g.globalAlpha = fade(p, 0.56, 0.76);
        ribbon(g, f.x - f.w * 0.06, f.cy, f.x + f.w * 1.06, f.cy, 2.5 * s, cq, 8 * s * k, C.sword.steel, s, 1);
        g.globalAlpha = 1;
      }
      // ending: a soft orange ring round the foe's base with one rising wisp
      var e = seg(p, 0.52, 0.66);
      if (e > 0) {
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        calmEnding(g, f, s, k);
        g.globalAlpha = 1;
      }
    } });

  // B2 · 9 Shade Heart: ember-deep heart-shaped flame wraps the foe, a cross of two big cuts, big shake.
  FX.add('shadeheart', { label: 'Shade Heart', len: 1000, hit: 0.5, still: 0.56, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v), R = Math.max(f.w, f.h) * 0.55 * k;
      stepMarks(g, v.heroes[0], p, v);
      var q = seg(p, 0.08, 0.48);
      if (q > 0) {
        g.globalAlpha = fade(p, 0.6, 0.82);
        for (var i = 0; i < 2; i++) {
          var am = i ? -0.95 : -2.2, ox = f.cx - Math.cos(am) * R, oy = f.cy - Math.sin(am) * R;
          crescent(g, ox, oy, R, am - 1.05, am + 1.05, q, C.sword.steel, s, 12 * k);
        }
        g.globalAlpha = 1;
      }
      var hq = seg(p, 0.26, 0.5), hh = f.h * 1.05 * k;
      if (hq > 0) {
        g.globalAlpha = eo(hq) * fade(p, 0.66, 0.88);
        heart(g, f.cx, f.cy, hh * eo(hq), C.ember.deep, s);
        flame(g, f.cx - hh * 0.2, f.cy - hh * 0.28, 14 * s * k, C.ember.hot, s, -0.2);
        flame(g, f.cx + hh * 0.2, f.cy - hh * 0.28, 14 * s * k, C.ember.hot, s, 0.2);
        g.globalAlpha = 1;
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.42 * k, seg(p, 0.44, 0.72), C.ember.hot, s);
      bits(g, f.cx, f.cy, seg(p, 0.46, 0.9), stepN(v, 6), f.h * 0.5 * k, 'diamond', 5, C.ember.glow, s, 5);
      // ending: a small deep-ember heart at the foe centre
      var e = seg(p, 0.55, 0.7);
      if (e > 0) {
        g.globalAlpha = fade(p, 0.9, 1) * eo(e);
        heart(g, f.cx, f.cy, f.h * 0.5 * k, C.ember.deep, s);
        diamond(g, f.cx - f.w * 0.32, f.cy, 4 * s * k, C.ember.hot, s);
        diamond(g, f.cx + f.w * 0.32, f.cy, 4 * s * k, C.ember.hot, s);
        g.globalAlpha = 1;
      }
    } });
})(typeof window !== 'undefined' ? window : globalThis);
