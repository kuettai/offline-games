// Pip Ember & Ribbon move effects: B9 the Queen + Wes, B10 state layers. ids: lullaby, dawnlight, lamptoss, weakhit, bind, burn, soot, surge.
// The draw code is the owner-approved Ergo/Opus block, copied unchanged (offline-apps-design/new-ideas/ribbon-fx-ergo),
// so every move ends the way it did in its fx.html. Played by games/pipribbon/fx/play.js. Reads no rules.
(function (root) {
  'use strict';
  var M = root.RPGRibbonMoveFx;
  if (!M || !M.kit) return;
  var K = M.kit, FX = { add: M.add };
  var INK = K.INK, C = K.C, ARM = K.ARM, EL = K.EL, clamp = K.clamp, seg = K.seg, eo = K.eo, ei = K.ei, bump = K.bump, fade = K.fade, lerp = K.lerp, rnd = K.rnd, line = K.line, inkFill = K.inkFill, inkStroke = K.inkStroke, crescent = K.crescent, flame = K.flame, diamond = K.diamond, star = K.star, ribbon = K.ribbon, fan = K.fan, petal = K.petal, note = K.note, groundRing = K.groundRing, shard = K.shard, flake = K.flake, crest = K.crest, dome = K.dome, plus = K.plus, hitSpark = K.hitSpark, bits = K.bits, stepK = K.stepK, stepN = K.stepN, stepMarks = K.stepMarks, chains = K.chains, puff = K.puff, ropeSnap = K.ropeSnap;
  /* ===== ERGO DRAWS HERE: B9 (the Queen + Wes) and B10 (state layers). FX.add calls + small helpers only. ===== */
  // Every effect clips to the stage: late particles never leave it (owner rule).
  function fxClip(g, v) { g.save(); g.beginPath(); g.rect(0, 0, v.W, v.H); g.clip(); }
  // Wes's little brass lamp: handle, cap, glass, one ember flame when lit.
  function lamp(g, x, y, h, s, lit) {
    var w = h * 0.72;
    g.beginPath(); g.arc(x, y - h * 0.42, w * 0.34, Math.PI, 0); inkStroke(g, 3 * s, C.shield.rim, s);
    g.beginPath();
    g.moveTo(x - w * 0.5, y - h * 0.32); g.lineTo(x + w * 0.5, y - h * 0.32);
    g.lineTo(x + w * 0.42, y + h * 0.34); g.lineTo(x - w * 0.42, y + h * 0.34);
    g.closePath(); inkFill(g, C.shield.rim, s);
    g.beginPath(); g.rect(x - w * 0.28, y - h * 0.2, w * 0.56, h * 0.44);
    g.save(); g.globalAlpha *= 0.55; g.fillStyle = C.parch; g.fill(); g.restore();
    line(g, 2.2 * s, INK); g.stroke();
    g.beginPath();
    g.moveTo(x - w * 0.58, y - h * 0.32); g.lineTo(x + w * 0.58, y - h * 0.32);
    g.lineTo(x + w * 0.36, y - h * 0.55); g.lineTo(x - w * 0.36, y - h * 0.55);
    g.closePath(); inkFill(g, C.sword.shade, s);
    g.beginPath(); g.rect(x - w * 0.48, y + h * 0.34, w * 0.96, h * 0.1); inkFill(g, C.sword.shade, s);
    if (lit) flame(g, x, y + h * 0.2, h * 0.42, C.ember.hot, s, 0.08);
  }
  // Bind's little violet padlock.
  function padlock(g, x, y, w, s) {
    var h = w * 0.8;
    g.beginPath(); g.arc(x, y - h * 0.5, w * 0.32, Math.PI, 0); inkStroke(g, 3.4 * s, C.bind.pale, s);
    g.beginPath(); g.rect(x - w / 2, y - h * 0.5, w, h); inkFill(g, C.bind.mid, s);
    g.beginPath(); g.arc(x, y - h * 0.05, w * 0.1, 0, 6.283); g.fillStyle = C.bind.pale; g.fill();
  }

  // B9 · 36 Lullaby (the Queen · party · down): soft parch notes drift over the party, lime pluses,
  // one slow wide ribbon. Ends on a rocking-note cradle at the party centre.
  FX.add('lullaby', { label: 'Lullaby', len: 1000, hit: 0.5, still: 0.58, shake: false, kind: 'burst', target: 'thing:party',
    rb: { shape: 'party', move: 'down' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var P = v.party, s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[3], p, v);
      var drop = eo(seg(p, 0.05, 0.95)) * 26 * s;
      var q = seg(p, 0.05, 0.42);
      if (q > 0) {
        g.globalAlpha = fade(p, 0.78, 0.96);
        ribbon(g, P.x - 8 * s, P.y + P.h * 0.30 - 14 * s + drop,
          P.x + P.w + 8 * s, P.y + P.h * 0.30 - 14 * s + drop + 6 * s,
          8 * s * k, eo(q), 11 * s * k, C.gale.pale, s, 3);
        g.globalAlpha = 1;
      }
      var n = stepN(v, 5);
      for (var i = 0; i < n; i++) {
        var nq = seg(p, 0.10 + i * 0.025, 0.36 + i * 0.025);
        if (nq <= 0) continue;
        var nx = P.x + P.w * (i + 0.5) / n;
        var ny = P.y + 12 * s + rnd(i + 2) * P.h * 0.34 + drop;
        g.globalAlpha = eo(nq) * fade(p, 0.8, 0.98);
        note(g, nx, ny, (15 + 4 * rnd(i + 7)) * s * k, i % 3 === 0 ? C.heal.pale : (i % 2 ? C.gale.pale : C.parch), s, i % 3 === 0);
        g.globalAlpha = 1;
      }
      for (var j = 0; j < 4; j++) {
        var pq = seg(p, 0.18 + j * 0.04, 0.42 + j * 0.04);
        if (pq <= 0) continue;
        g.globalAlpha = eo(pq) * fade(p, 0.82, 1);
        plus(g, P.x + P.w * (j + 0.5) / 4, P.y + P.h * 0.68 + drop, 6 * s * k, C.heal.lime, s);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.62, 0.78);
      if (e > 0) {
        var ey = P.y + P.h * 0.55 + drop * 0.5;
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        groundRing(g, P.cx, ey, 48 * s * k, 4 * s, C.gale.mid, s);
        note(g, P.cx - 8 * s, ey - 18 * s, 17 * s * k, C.parch, s, true);
        plus(g, P.cx - 44 * s * k, ey - 6 * s, 5 * s * k, C.heal.lime, s);
        plus(g, P.cx + 44 * s * k, ey - 10 * s, 5 * s * k, C.heal.lime, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B9 · 37 Dawn Light (the Queen · all foes · across): ONE wide gale band with gold diamonds sweeps the row
  // left to right like a morning wind. Ends on three gold steps above a short gale band at the right end.
  FX.add('dawnlight', { label: 'Dawn Light', len: 1000, hit: 0.5, still: 0.58, shake: false, kind: 'burst', target: 'row',
    rb: { shape: 'row', move: 'across' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var R = v.row, s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[3], p, v);
      var L0 = Math.max(12 * s, R.x - 6 * s), L1 = Math.min(v.W - 12 * s, R.x + R.w + 6 * s);
      var y = R.y + R.h * 0.5;
      var sw = seg(p, 0.1, 0.5);
      if (sw > 0) {
        var x1 = lerp(L0, L1, eo(sw));
        g.globalAlpha = fade(p, 0.78, 0.96);
        ribbon(g, L0, y, x1, y - 4 * s, 8 * s * k, 1, 14 * s * k, C.gale.mid, s, 3);
        ribbon(g, L0, y + 11 * s, x1, y + 7 * s, 5 * s * k, 1, 4 * s * k, C.gale.pale, s, 2);
        var n = stepN(v, 7);
        for (var i = 0; i < n; i++) {
          var dx = L0 + (x1 - L0) * (i + 0.5) / n;
          var dy = y - 4 * s + Math.sin((i + 0.5) / n * Math.PI * 3) * 8 * s * k;
          diamond(g, dx, dy, (4.5 + 1.5 * rnd(i + 3)) * s * k, i % 2 ? C.shield.rim : C.undone.gold, s);
        }
        g.globalAlpha = 1;
      }
      hitSpark(g, R.cx, R.cy, R.h * 0.34 * k, seg(p, 0.42, 0.64), C.gale.pale, s);
      var e = seg(p, 0.6, 0.76);
      if (e > 0) {
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        var ex0 = L1 - 92 * s * k;
        ribbon(g, ex0, y + 6 * s, L1, y - 2 * s, 4 * s * k, 1, 7 * s * k, C.gale.mid, s, 2);
        for (var j = 0; j < 3; j++) diamond(g, L1 - (62 - j * 26) * s * k, y - (8 + j * 13) * s * k, (5 + j) * s * k, C.undone.gold, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B9 · 38 Lamp Toss (Wes cheer · front foe): a small brass lamp arcs in from the left edge, ember splash
  // and flames. Ends on the landed lamp, one flame and a thin soot curl at the front foe's right foot.
  FX.add('lamptoss', { label: 'Lamp Toss', len: 900, hit: 0.55, still: 0.62, shake: false, kind: 'burst', target: 0,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[0], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[3], p, v);
      var q = seg(p, 0.1, 0.55);
      if (q > 0) {
        var lx = lerp(-20 * s, f.cx, eo(q));
        var ly = lerp(f.cy - 64 * s, f.cy, eo(q)) - Math.sin(q * Math.PI) * 46 * s;
        var land = eo(seg(p, 0.55, 0.78));
        lx = lerp(lx, f.cx + f.w * 0.22, land);
        ly = lerp(ly, f.y + f.h * 0.95 - 10 * s, land);
        g.globalAlpha = fade(p, 0.92, 1);
        lamp(g, lx, ly, lerp(30 * s * k, 24 * s * k, land), s, true);
        g.globalAlpha = 1;
      }
      var sp = seg(p, 0.45, 0.62);
      if (sp > 0) {
        hitSpark(g, f.cx, f.cy, f.h * 0.3 * k, sp, C.ember.core, s);
        var n = stepN(v, 3);
        for (var i = 0; i < n; i++) {
          var fq = seg(p, 0.46 + i * 0.02, 0.66 + i * 0.02);
          if (fq <= 0) continue;
          g.globalAlpha = fade(p, 0.72, 0.9);
          flame(g, f.cx + (i - (n - 1) / 2) * f.w * 0.28, f.y + f.h * 0.95,
            (14 + 5 * rnd(i + 4)) * s * k, i % 2 ? C.ember.glow : C.ember.hot, s, 0.15);
          g.globalAlpha = 1;
        }
      }
      var e = seg(p, 0.62, 0.76);
      if (e > 0) {
        var ex = f.cx + f.w * 0.22, ey = f.y + f.h * 0.95;
        g.globalAlpha = eo(e) * fade(p, 0.92, 1);
        g.beginPath();
        g.moveTo(ex + 6 * s, ey - 26 * s * k);
        g.bezierCurveTo(ex + 16 * s, ey - 38 * s, ex - 2 * s, ey - 46 * s, ex + 8 * s, ey - 56 * s * k);
        inkStroke(g, 3 * s, C.soot.mid, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B10 · weak hit (arm-colour spark + Knot pip): a small steel spark, then a bigger one; one gold Knot pip
  // pops off the pips at y 34. Ends on a steel-framed gold Knot pip above the foe with two steel ticks.
  FX.add('weakhit', { label: 'Weak hit', len: 700, hit: 0.3, still: 0.36, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[0], p, v);
      hitSpark(g, f.cx, f.cy, f.h * 0.18 * k, seg(p, 0.08, 0.26), C.sword.shade, s);
      hitSpark(g, f.cx, f.cy, f.h * 0.42 * k, seg(p, 0.22, 0.48), C.sword.steel, s);
      var pq = seg(p, 0.2, 0.55);
      if (pq > 0) {
        g.globalAlpha = fade(p, 0.6, 0.78);
        diamond(g, lerp(f.cx, f.cx + 18 * s, eo(pq)), lerp(34 * s, 34 * s - 26 * s, eo(pq)), 5 * s * k, C.undone.gold, s);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.52, 0.68);
      if (e > 0) {
        var ex = f.cx, ey = f.cy - f.h * 0.32;
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        diamond(g, ex, ey, 11 * s * k, C.sword.steel, s);
        diamond(g, ex, ey, 6 * s * k, C.undone.gold, s);
        g.beginPath();
        g.moveTo(ex - 22 * s * k, ey + 8 * s); g.lineTo(ex - 14 * s * k, ey + 14 * s);
        g.moveTo(ex + 22 * s * k, ey + 8 * s); g.lineTo(ex + 14 * s * k, ey + 14 * s);
        inkStroke(g, 3 * s, C.sword.steel, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B10 · Bind (Shield Bash): two rings of violet chain links close round the foe.
  // Ends on the closed chains with a small violet padlock at the front.
  FX.add('bind', { label: 'Bind', len: 900, hit: 0.5, still: 0.58, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[3], p, v);
      var q = seg(p, 0.08, 0.5);
      if (q > 0) {
        g.globalAlpha = fade(p, 0.82, 0.98);
        chains(g, f, q, s);
        g.globalAlpha = 1;
      }
      var b = seg(p, 0.42, 0.62);
      if (b > 0 && b < 1) {
        g.globalAlpha = fade(b, 0.5, 1);
        diamond(g, f.cx, f.cy, 7 * s * k, C.bind.pale, s);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.58, 0.74);
      if (e > 0) {
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        chains(g, f, 1, s);
        padlock(g, f.cx, f.cy + f.h * 0.12, 18 * s * k, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B10 · Burn (up): three small ember flames lick along the foe's feet and one ember rises.
  // Ends on three low flame tongues under a hovering ember diamond on a short ember thread.
  FX.add('burn', { label: 'Burn', len: 900, hit: 0.5, still: 0.58, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'up' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[0], p, v);
      var n = stepN(v, 3), grow = eo(seg(p, 0.05, 0.35));
      for (var i = 0; i < n; i++) {
        if (grow <= 0) break;
        g.globalAlpha = fade(p, 0.78, 0.98);
        flame(g, f.cx + (i - (n - 1) / 2) * f.w * 0.26, f.y + f.h * 0.96,
          (14 + 6 * rnd(i + 4)) * s * k * grow, i % 2 ? C.ember.glow : C.ember.hot, s, 0.12);
        g.globalAlpha = 1;
      }
      var rq = seg(p, 0.35, 0.85);
      if (rq > 0) {
        g.globalAlpha = fade(p, 0.8, 0.98);
        diamond(g, f.cx + 10 * s, lerp(f.y + f.h * 0.8, f.y - 0.35 * f.h, eo(rq)), 6 * s * k, C.ember.core, s);
        g.globalAlpha = 1;
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.3 * k, seg(p, 0.42, 0.62), C.ember.core, s);
      var e = seg(p, 0.6, 0.76);
      if (e > 0) {
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        for (var j = 0; j < 3; j++) flame(g, f.cx + (j - 1) * f.w * 0.24, f.y + f.h * 0.96,
          (10 + 3 * j) * s * k, j === 1 ? C.ember.hot : C.ember.glow, s, 0.1);
        var hy = f.cy - 18 * s * k;
        g.beginPath(); g.moveTo(f.cx, f.y + f.h * 0.7); g.lineTo(f.cx, hy + 8 * s); inkStroke(g, 2.4 * s, C.ember.core, s);
        diamond(g, f.cx, hy, 7 * s * k, C.ember.core, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B10 · Soot (up): grey-brown puffs over the foe's eyes drift up.
  // Ends on a long soot cloud over the eyes with two puffs lifting off its right end.
  FX.add('soot', { label: 'Soot', len: 900, hit: 0.5, still: 0.58, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'up' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var f = v.foes[v.aim], s = v.s, k = stepK(v);
      stepMarks(g, v.heroes[1], p, v);
      var drift = eo(seg(p, 0.42, 0.95)) * 30 * s;
      var grow = eo(seg(p, 0.06, 0.36));
      var eyeY = f.y + f.h * 0.32 - drift;
      var n = stepN(v, 3);
      for (var i = 0; i < n; i++) {
        if (grow <= 0) break;
        g.globalAlpha = fade(p, 0.8, 0.98);
        puff(g, f.cx + (i - (n - 1) / 2) * f.w * 0.26, eyeY - (i % 2) * 4 * s,
          (11 + 3 * rnd(i + 2)) * s * k * grow, C.soot.mid, s);
        g.globalAlpha = 1;
      }
      if (grow > 0) {
        g.globalAlpha = fade(p, 0.8, 0.98);
        puff(g, f.cx, eyeY + 14 * s, 15 * s * k * grow, C.soot.mid, s);
        puff(g, f.cx, f.cy + 16 * s - drift * 0.4, 12 * s * k * grow, C.soot.dark, s);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.58, 0.76);
      if (e > 0) {
        var by = f.y + f.h * 0.32 - 22 * s;
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        puff(g, f.cx - 6 * s, by, 14 * s * k, C.soot.mid, s);
        puff(g, f.cx + f.w * 0.28, by - 14 * s, 10 * s * k, C.soot.mid, s);
        puff(g, f.cx + f.w * 0.38, by - 30 * s, 7 * s * k, C.soot.dark, s);
        g.beginPath();
        g.moveTo(f.cx + f.w * 0.12, by - 6 * s);
        g.quadraticCurveTo(f.cx + f.w * 0.3, by - 20 * s, f.cx + f.w * 0.38, by - 30 * s);
        inkStroke(g, 3 * s, C.soot.mid, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B10 · Shade Surge (Soren pays HP · hero · up): ember-deep flames rise at Soren, one to three by Steps.
  // Ends on one tall deep flame behind Soren's right shoulder with two rising coals.
  FX.add('surge', { label: 'Shade Surge', len: 800, hit: 0.4, still: 0.48, shake: false, kind: 'burst', target: 'hero:0',
    rb: { shape: 'hero', move: 'up' },
    draw: function (g, p, t, v) {
      fxClip(g, v);
      var h = v.heroes[0], s = v.s, k = stepK(v);
      var n = Math.min(3, 1 + (v.steps || 0));
      var grow = eo(seg(p, 0.04, 0.32));
      var rise = eo(seg(p, 0.2, 0.9)) * 24 * s;
      var base = h.y + h.h * 0.96 - rise;
      for (var i = 0; i < n; i++) {
        if (grow <= 0) break;
        g.globalAlpha = fade(p, 0.74, 0.96);
        flame(g, h.cx + (i - (n - 1) / 2) * h.w * 0.3, base,
          h.h * (0.82 + 0.08 * rnd(i + 1)) * k * grow, i % 2 ? C.ember.deep : C.ember.hot, s, 0.12);
        g.globalAlpha = 1;
      }
      hitSpark(g, h.cx, h.cy, h.h * 0.28 * k, seg(p, 0.3, 0.55), C.ember.deep, s);
      var e = seg(p, 0.56, 0.74);
      if (e > 0) {
        var ex = h.cx + h.w * 0.22, eb = h.y + h.h * 0.72;
        g.globalAlpha = eo(e) * fade(p, 0.9, 1);
        flame(g, ex, eb, h.h * 0.5 * k, C.ember.deep, s, 0.12);
        diamond(g, ex + 10 * s, eb - h.h * 0.56, 5 * s * k, C.ember.hot, s);
        diamond(g, ex - 6 * s, eb - h.h * 0.72, 4 * s * k, C.ember.deep, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });
})(typeof window !== 'undefined' ? window : globalThis);
