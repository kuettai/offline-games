// Pip Ember & Ribbon move effects: the Opus samples (Ember Edge, Gust, Ice Chorus). ids: emberedge, gust, icechorus.
// The draw code is the owner-approved Ergo/Opus block, copied unchanged (offline-apps-design/new-ideas/ribbon-fx-ergo),
// so every move ends the way it did in its fx.html. Played by games/pipribbon/fx/play.js. Reads no rules.
(function (root) {
  'use strict';
  var M = root.RPGRibbonMoveFx;
  if (!M || !M.kit) return;
  var K = M.kit, FX = { add: M.add };
  var INK = K.INK, C = K.C, ARM = K.ARM, EL = K.EL, clamp = K.clamp, seg = K.seg, eo = K.eo, ei = K.ei, bump = K.bump, fade = K.fade, lerp = K.lerp, rnd = K.rnd, line = K.line, inkFill = K.inkFill, inkStroke = K.inkStroke, crescent = K.crescent, flame = K.flame, diamond = K.diamond, star = K.star, ribbon = K.ribbon, fan = K.fan, petal = K.petal, note = K.note, groundRing = K.groundRing, shard = K.shard, flake = K.flake, crest = K.crest, dome = K.dome, plus = K.plus, hitSpark = K.hitSpark, bits = K.bits, stepK = K.stepK, stepN = K.stepN, stepMarks = K.stepMarks, chains = K.chains, puff = K.puff, ropeSnap = K.ropeSnap;
  /* ===== Opus samples: the quality bar (GUIDE.md section 6). Only FX.add calls + recipes. ===== */
  // Where a hero's hands are (the visible top third of the hero box).
  function hand(h) { return { x: h.cx, y: h.y + Math.min(h.h * 0.35, 40 * (h.w / 116)) }; }

  // 1 · Ember Edge (Soren · sword + ember · one foe): two crossing crescent cuts with an ember tail; Steps add cuts.
  FX.add('emberedge', { label: 'Ember Edge', len: 900, hit: 0.34, still: 0.42, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 2), R = Math.max(f.w, f.h) * 0.5 * k;   // blade radius = half the foe's big side
      stepMarks(g, v.heroes[0], p, v);
      for (var i = 0; i < n; i++) {
        var a = 0.12 + i * 0.5 / n, q = seg(p, a, a + 0.3), am = i % 2 ? -0.95 : -2.2;          // 1st cut rises to the right, 2nd to the left
        var ox = f.cx - Math.cos(am) * R, oy = f.cy - Math.sin(am) * R;          // arc centre: the blade's mid passes the foe centre
        g.globalAlpha = fade(p, a + 0.32, a + 0.5);
        if (q > 0) { crescent(g, ox, oy, R, am - 1.1 * (i % 2 ? -1 : 1), am + 1.1 * (i % 2 ? -1 : 1), q, C.sword.steel, s, 13 * k);
          for (var j = 0; j < 3; j++) { var aa = lerp(am - 1.1 * (i % 2 ? -1 : 1), am + 1.1 * (i % 2 ? -1 : 1), eo(q) - j * 0.12);
            flame(g, ox + Math.cos(aa) * R, oy + Math.sin(aa) * R + 6 * s, (14 - j * 3) * s * k, j ? C.ember.glow : C.ember.hot, s, 0.2); } }
        g.globalAlpha = 1;
        hitSpark(g, f.cx, f.cy, f.h * 0.22 * k, seg(p, a + 0.22, a + 0.5), C.ember.core, s);
        bits(g, f.cx, f.cy, seg(p, a + 0.22, a + 0.62), 6, f.h * 0.42 * k, 'diamond', 5, i % 2 ? C.ember.glow : C.ember.hot, s, i * 7);
      }
    } });

  // 2 · Gust (Lila · fan + gale · one foe): her fan opens, two wind ribbons fly from her to the foe, a swirl + petals on hit.
  FX.add('gust', { label: 'Gust', len: 900, hit: 0.55, still: 0.6, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'toFoe', from: 'hero:1' },
    draw: function (g, p, t, v) {
      var h = v.heroes[1], f = v.foes[v.aim], s = v.s, k = stepK(v), H = hand(h);
      stepMarks(g, h, p, v);
      var fo = seg(p, 0, 0.18);
      g.globalAlpha = fade(p, 0.3, 0.42); if (fo > 0) fan(g, H.x, H.y, 30 * s, -Math.PI / 2, eo(fo), s); g.globalAlpha = 1;
      for (var i = 0; i < 2; i++) {
        var q = seg(p, 0.12 + i * 0.06, 0.45 + i * 0.04), tail = seg(p, 0.3 + i * 0.05, 0.62);
        if (q <= 0 || tail >= 1) continue;
        var x0 = lerp(H.x, f.cx, tail * 0.9), y0 = lerp(H.y, f.cy, tail * 0.9);
        g.globalAlpha = fade(p, 0.6, 0.72);
        ribbon(g, x0, y0, lerp(H.x, f.cx, eo(q)) + (i ? 8 : -8) * s, lerp(H.y, f.cy, eo(q)), (7 + i * 4) * s, 1, 9 * s * k, i ? C.gale.pale : C.gale.mid, s, 2 + i);
        g.globalAlpha = 1;
      }
      var sw = seg(p, 0.52, 0.95);
      if (sw > 0 && sw < 1) {   // the swirl round the foe: two turns of a thin gale ribbon
        g.globalAlpha = fade(sw, 0.6, 1);
        g.beginPath(); for (var j = 0; j <= 40; j++) { var u = j / 40, a = u * 9 + sw * 5, rr = (0.1 + 0.32 * u) * f.h * k; /* sized by the foe box: small foes keep it inside */ g.lineTo(f.cx + Math.cos(a) * rr, f.cy + Math.sin(a) * rr * 0.7); }
        inkStroke(g, 4 * s, C.gale.mid, s); g.globalAlpha = 1;
      }
      bits(g, f.cx, f.cy, seg(p, 0.52, 1), stepN(v, 6), f.h * 0.5 * k, 'petal', 7, C.fan.rose, s, 3);
      hitSpark(g, f.cx, f.cy, f.h * 0.3 * k, seg(p, 0.53, 0.8), C.gale.pale, s);
    } });

  // 3 · Ice Chorus (Dob · drum + frost · every foe): Dob's drum thumps (ground rings, notes up), then ONE frost wave
  // sweeps the whole foe row left to right with ice shards rising from the foes' feet. One effect for the row, not one per foe.
  FX.add('icechorus', { label: 'Ice Chorus (all foes)', len: 1000, hit: 0.6, still: 0.64, shake: true, kind: 'burst', target: 'row',
    rb: { shape: 'row', move: 'across' },
    draw: function (g, p, t, v) {
      var h = v.heroes[2], R = v.row, s = v.s, k = stepK(v), H = hand(h);
      stepMarks(g, h, p, v);
      for (var i = 0; i < 2; i++) { var q = seg(p, i * 0.12, 0.3 + i * 0.12); if (q > 0 && q < 1) { g.globalAlpha = 1 - q; groundRing(g, h.cx, H.y + 18 * s, (14 + 34 * q) * s, 3 * s, C.frost.mid, s); g.globalAlpha = 1; } }
      for (var j = 0; j < 3; j++) { var qn = seg(p, 0.05 + j * 0.06, 0.36 + j * 0.05); if (qn > 0 && qn < 1) { g.globalAlpha = fade(qn, 0.7, 1);
        note(g, H.x + (j - 1) * 22 * s, H.y - 70 * s * eo(qn), 18 * s, j === 1 ? C.frost.pale : C.frost.mid, s, j === 1); g.globalAlpha = 1; } }
      var L0 = Math.max(12 * s, R.x - 6 * s), L1 = Math.min(v.W - 12 * s, R.x + R.w + 6 * s);   // keep the band 12s inside the stage (320!)
      var sw = seg(p, 0.32, 0.56), x1 = lerp(L0, L1, eo(sw)), y = R.y + R.h * 0.5;
      if (sw > 0) {   // one band across the row: it grows left to right, then thins out
        g.globalAlpha = fade(p, 0.78, 0.95);
        ribbon(g, L0, y, x1, y - 4 * s, 10 * s * k, 1, 14 * s * k, C.frost.mid, s, 3);
        var nS = Math.round(stepN(v, 5) * R.w / (300 * s)) + 3;
        for (var m = 0; m < nS; m++) { var sx = R.x + (m + 0.5) * R.w / nS; if (sx > x1) break;
          var rise = eo(seg(p, 0.36 + m * 0.02, 0.56 + m * 0.02)); var sh = R.h * (0.4 + 0.2 * rnd(m)) * k * rise; shard(g, sx, R.y + R.h - sh, sh, (rnd(m + 4) - 0.5) * 0.5, s); }   // shards grow up from the foes' feet
        g.globalAlpha = 1;
      }
      v.foes.forEach(function (f, i) { bits(g, f.cx, f.cy, seg(p, 0.56 + i * 0.03, 0.94), 4, 34 * s, 'flake', 7, C.frost.pale, s, i * 5); });
    } });
})(typeof window !== 'undefined' ? window : globalThis);
