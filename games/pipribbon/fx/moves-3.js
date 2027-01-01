// Pip Ember & Ribbon move effects: B5 + B6, Dob. ids: hit_dob, frostnote, drumroll, quickbeat, bigboom, frostfinale, warbeat.
// The draw code is the owner-approved Ergo/Opus block, copied unchanged (offline-apps-design/new-ideas/ribbon-fx-ergo),
// so every move ends the way it did in its fx.html. Played by games/pipribbon/fx/play.js. Reads no rules.
(function (root) {
  'use strict';
  var M = root.RPGRibbonMoveFx;
  if (!M || !M.kit) return;
  var K = M.kit, FX = { add: M.add };
  var INK = K.INK, C = K.C, ARM = K.ARM, EL = K.EL, clamp = K.clamp, seg = K.seg, eo = K.eo, ei = K.ei, bump = K.bump, fade = K.fade, lerp = K.lerp, rnd = K.rnd, line = K.line, inkFill = K.inkFill, inkStroke = K.inkStroke, crescent = K.crescent, flame = K.flame, diamond = K.diamond, star = K.star, ribbon = K.ribbon, fan = K.fan, petal = K.petal, note = K.note, groundRing = K.groundRing, shard = K.shard, flake = K.flake, crest = K.crest, dome = K.dome, plus = K.plus, hitSpark = K.hitSpark, bits = K.bits, stepK = K.stepK, stepN = K.stepN, stepMarks = K.stepMarks, chains = K.chains, puff = K.puff, ropeSnap = K.ropeSnap;
  /* B5 (Dob notes) + B6 (Dob big drums). Only FX.add calls + small helpers. GUIDE.md rows 20-23, 25-27.
     Every effect is clipped to the stage, grows with stepK/stepN, and ends in its own look at p = 0.8. */
  function hand(h) { return { x: h.cx, y: h.y + Math.min(h.h * 0.35, 40 * (h.w / 116)) }; }
  function stageClip(g, v) { g.save(); g.beginPath(); g.rect(0, 0, v.W, v.H); g.clip(); }
  function tick(g, x0, y0, x1, y1, w, col, s) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); inkStroke(g, w, col, s); }
  // a drum bonk: an 8-point orange star over a flat drum ring; q = 0..1 growth.
  function bonk(g, x, y, r, rx, q, s, col) {
    if (q <= 0) return;
    star(g, x, y, r * (0.6 + 0.4 * eo(q)), col, s, 8);
    groundRing(g, x, y + r * 0.9, rx, 4 * s, col, s);
  }

  /* 20 · Hit — a drumstick bonk: star + orange floor ring. Ends as a tan drum-dot with two stick ticks. */
  FX.add('hit_dob', { label: 'Hit · Dob', len: 700, hit: 0.35, still: 0.44, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], s = v.s, k = stepK(v), y = f.cy + f.h * 0.28;
      stageClip(g, v); stepMarks(g, v.heroes[2], p, v);
      var a = fade(p, 0.5, 0.72), q = seg(p, 0.26, 0.5);
      if (a > 0 && q > 0) { g.globalAlpha = a; bonk(g, f.cx, f.cy, f.h * 0.44 * k, f.w * 0.5 * k, q, s, C.drum.body); g.globalAlpha = 1; }
      hitSpark(g, f.cx, f.cy, f.h * 0.28 * k, seg(p, 0.32, 0.58), C.drum.skin, s);
      var e = seg(p, 0.58, 0.78);
      if (e > 0) {   // unique ending: one tan drum dot, two wooden stick ticks
        g.globalAlpha = fade(p, 0.86, 1);
        g.beginPath(); g.ellipse(f.cx, y, 11 * s * eo(e), 7 * s * eo(e), 0, 0, 6.283); inkFill(g, C.drum.skin, s);
        tick(g, f.cx - 20 * s, y - 12 * s * eo(e), f.cx - 4 * s, y + 2 * s, 3 * s, C.drum.wood, s);
        tick(g, f.cx + 20 * s, y - 12 * s * eo(e), f.cx + 4 * s, y + 2 * s, 3 * s, C.drum.wood, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  /* 21 · Frost Note — one beamed frost note flies Dob -> foe and bursts into a flake.
     Ends as the landed note pair with one small flake at its side. */
  FX.add('frostnote', { label: 'Frost Note', len: 900, hit: 0.55, still: 0.62, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'toFoe', from: 'hero:2' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], h = v.heroes[2], s = v.s, k = stepK(v), H = hand(h);
      stageClip(g, v); stepMarks(g, h, p, v);
      var q = seg(p, 0.04, 0.5), e = eo(q), a = fade(p, 0.62, 0.78);
      var nx = lerp(H.x, f.cx + 14 * s, e), ny = lerp(H.y, f.cy + 16 * s, e) - Math.sin(q * Math.PI) * 34 * s;
      if (q > 0 && a > 0) {   // the flying beamed note (frost + drum arm)
        g.globalAlpha = a;
        note(g, nx, ny, 32 * s * k, C.frost.mid, s, true);
        g.globalAlpha = 1;
      }
      var b = seg(p, 0.5, 0.7);
      if (b > 0) { g.globalAlpha = fade(p, 0.62, 0.78); flake(g, f.cx, f.cy, f.h * 0.45 * k * eo(b), s); g.globalAlpha = 1; }
      hitSpark(g, f.cx, f.cy, f.h * 0.26 * k, seg(p, 0.52, 0.78), C.frost.pale, s);
      var en = seg(p, 0.62, 0.8);
      if (en > 0) {   // unique ending: the note pair landed, one small flake at its side
        g.globalAlpha = fade(p, 0.87, 1);
        note(g, f.cx - 12 * s, f.cy + 20 * s, 22 * s * eo(en), C.frost.deep, s, true);
        flake(g, f.cx + 26 * s, f.cy - 12 * s, 11 * s * eo(en), s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  /* 22 · Drum Roll — 2 quick bonks, Steps add bonks. Ends as a row of three tan drum dots under an orange arc. */
  FX.add('drumroll', { label: 'Drum Roll', len: 800, hit: 0.3, still: 0.4, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 2);
      stageClip(g, v); stepMarks(g, v.heroes[2], p, v);
      var main = fade(p, 0.62, 0.78);
      for (var i = 0; i < n; i++) {
        var a = 0.3 + i * 0.08, q = seg(p, a - 0.06, a + 0.2);
        if (q <= 0 || main <= 0) continue;
        g.globalAlpha = main * fade(p, a + 0.25, a + 0.5);
        var dx = (i % 2 ? 1 : -1) * 8 * s;
        bonk(g, f.cx + dx, f.cy, f.h * 0.42 * k, f.w * 0.48 * k, q, s, i % 2 ? C.drum.skin : C.drum.body);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.6, 0.8);
      if (e > 0) {   // unique ending: three drum dots in a row under one low orange arc
        g.globalAlpha = fade(p, 0.86, 1);
        var y = f.cy + f.h * 0.3;
        for (var j = -1; j <= 1; j++) { g.beginPath(); g.ellipse(f.cx + j * 18 * s, y, 6 * s * eo(e), 4 * s * eo(e), 0, 0, 6.283); inkFill(g, j === 0 ? C.drum.body : C.drum.skin, s); }
        g.beginPath(); g.arc(f.cx, y - 4 * s, 26 * s * eo(e), Math.PI * 1.12, Math.PI * 1.88); inkStroke(g, 3.5 * s, C.drum.body, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  /* 23 · Quick Beat — three orange notes hop over Lila and rise; a gold double-chevron arrow marks the slot.
     Ends as the three notes high over Lila under the gold arrow. */
  FX.add('quickbeat', { label: 'Quick Beat · Lila', len: 800, hit: 0.4, still: 0.46, shake: false, kind: 'burst', target: 'hero:1',
    rb: { shape: 'hero', move: 'up', on: 'hero:1' },
    draw: function (g, p, t, v) {
      var h = v.heroes[1], s = v.s, k = stepK(v);
      stageClip(g, v); stepMarks(g, h, p, v);
      var rise = 80 * s * ei(seg(p, 0.05, 0.95)), all = fade(p, 0.88, 1);
      for (var i = 0; i < 3; i++) {
        var q = seg(p, 0.05 + i * 0.04, 0.3 + i * 0.04);
        if (q <= 0) continue;
        var hop = Math.sin(q * Math.PI) * 14 * s, nx = h.cx + (i - 1) * 30 * s * k;
        var ny = h.cy + 30 * s - rise + hop + (i === 1 ? -10 * s : 0);
        g.globalAlpha = all;
        note(g, nx, ny, (20 + (i === 1 ? 4 : 0)) * s, i === 1 ? C.drum.body : C.drum.skin, s, false);
        g.globalAlpha = 1;
      }
      var a = seg(p, 0.55, 0.75);
      if (a > 0) {   // unique ending: gold double-chevron "sooner" arrow over the notes
        g.globalAlpha = fade(p, 0.88, 1);
        var ay = h.cy - 44 * s - 10 * s * eo(a), ax = h.cx;
        for (var j = 0; j < 2; j++) { var yy = ay + j * 10 * s;
          g.beginPath(); g.moveTo(ax - 12 * s, yy + 8 * s * eo(a)); g.lineTo(ax, yy); g.lineTo(ax + 12 * s, yy + 8 * s * eo(a)); inkStroke(g, 4 * s, C.undone.gold, s); }
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  /* 25 · Big Boom — 4 huge drum rings slam the foe from big to bigger; Steps add booms.
     Ends as a thick double rim (orange outside, tan inside) with four skin diamonds. */
  FX.add('bigboom', { label: 'Big Boom', len: 1000, hit: 0.25, still: 0.36, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 4), big = Math.max(f.w, f.h);
      var cy = f.cy + 8 * s, maxR = Math.min(big * 0.85, cy - 4 * s, v.H - cy - 6 * s) * (k > 1 ? Math.min(k, 1.15) : 1);
      stageClip(g, v); stepMarks(g, v.heroes[2], p, v);
      var main = fade(p, 0.68, 0.8);
      for (var i = 0; i < n; i++) {
        var a = 0.25 + i * 0.07, q = seg(p, a - 0.08, a + 0.28);
        if (q <= 0 || main <= 0) continue;
        g.globalAlpha = main * fade(p, a + 0.25, a + 0.5);
        var r = maxR * (0.25 + 0.75 * eo(q));
        g.beginPath(); g.arc(f.cx, cy, r, 0, 6.283); inkStroke(g, (5 + i * 0.4) * s, i % 2 ? C.drum.skin : C.drum.body, s);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.62, 0.82);
      if (e > 0) {   // unique ending: double rim + four compass diamonds
        g.globalAlpha = fade(p, 0.87, 1);
        var rr = f.h * 0.46 * eo(e);
        g.beginPath(); g.arc(f.cx, cy, rr, 0, 6.283); inkStroke(g, 5 * s, C.drum.body, s);
        if (rr > 8 * s) { g.beginPath(); g.arc(f.cx, cy, rr - 7 * s, 0, 6.283); inkStroke(g, 3 * s, C.drum.skin, s); }
        for (var j = 0; j < 4; j++) { var an = j * Math.PI / 2; diamond(g, f.cx + Math.cos(an) * (rr + 6 * s), cy + Math.sin(an) * (rr + 6 * s), 5 * s, C.drum.skin, s); }
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  /* 26 · Frost Finale — a big ice crystal grows round the foe; notes crack it, flakes burst.
     Ends as an open frost crown: two tall side shards with a big flake floating between. */
  FX.add('frostfinale', { label: 'Frost Finale', len: 1000, hit: 0.5, still: 0.6, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], s = v.s, k = stepK(v), foot = f.y + f.h;
      stageClip(g, v); stepMarks(g, v.heroes[2], p, v);
      var q = eo(seg(p, 0.32, 0.62)), main = fade(p, 0.72, 0.9);
      if (q > 0 && main > 0) {
        g.globalAlpha = main;
        var hc = f.h * 0.95 * k * q;
        shard(g, f.cx, foot - hc, hc, 0, s);                                   // centre crystal
        var hs = f.h * 0.7 * k * q, off = f.w * 0.3 * k;
        shard(g, f.cx - off, foot - hs * 0.92, hs * 0.92, -0.22, s);
        shard(g, f.cx + off, foot - hs * 0.92, hs * 0.92, 0.22, s);
        g.globalAlpha = 1;
      }
      var n = seg(p, 0.4, 0.6);
      if (n > 0) { g.globalAlpha = fade(p, 0.6, 0.74);                     // the notes that crack it
        note(g, f.cx - f.w * 0.32, f.y + 8 * s, 16 * s, C.frost.mid, s, false);
        note(g, f.cx + f.w * 0.32, f.y + 2 * s, 16 * s, C.frost.deep, s, false); g.globalAlpha = 1; }
      bits(g, f.cx, f.cy, seg(p, 0.52, 0.9), stepN(v, 6), f.h * 0.55 * k, 'flake', 8, C.frost.pale, s, 5);
      var e = seg(p, 0.62, 0.82);
      if (e > 0) {   // unique ending: the open crown, centre gone, big flake floating between the side shards
        g.globalAlpha = fade(p, 0.88, 1);
        var hs2 = f.h * 0.7 * k, off2 = f.w * 0.3 * k;
        shard(g, f.cx - off2, foot - hs2 * 0.92, hs2 * 0.92, -0.22, s);
        shard(g, f.cx + off2, foot - hs2 * 0.92, hs2 * 0.92, 0.22, s);
        flake(g, f.cx, f.cy - f.h * 0.1, 15 * s * eo(e), s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  /* 27 · War Beat — 5 heavy beats (floor ring + orange star), rising; Steps add beats.
     Ends as a rising ladder of three orange stars over one flat orange ring. */
  FX.add('warbeat', { label: 'War Beat', len: 1000, hit: 0.2, still: 0.3, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      var f = v.foes[v.aim], s = v.s, k = stepK(v), n = stepN(v, 5);
      stageClip(g, v); stepMarks(g, v.heroes[2], p, v);
      var main = fade(p, 0.78, 0.92);
      for (var i = 0; i < n; i++) {
        var a = 0.2 + i * 0.075, q = seg(p, a - 0.06, a + 0.18);
        if (q <= 0 || main <= 0) continue;
        g.globalAlpha = main * fade(p, a + 0.22, a + 0.45);
        var rise = i * 7 * s;
        star(g, f.cx, f.cy - rise, f.h * 0.4 * k * (0.6 + 0.4 * eo(q)), i % 2 ? C.drum.skin : C.drum.body, s, 8);
        groundRing(g, f.cx, f.cy + f.h * 0.28, f.w * (0.42 + 0.03 * i) * k, 4 * s, C.drum.body, s);
        g.globalAlpha = 1;
      }
      var e = seg(p, 0.62, 0.82);
      if (e > 0) {   // unique ending: three stars climbing over one flat ring
        g.globalAlpha = fade(p, 0.88, 1);
        groundRing(g, f.cx, f.cy + f.h * 0.28, f.w * 0.5 * eo(e), 4 * s, C.drum.body, s);
        for (var j = 0; j < 3; j++) star(g, f.cx, f.cy - 10 * s - j * 18 * s * eo(e), (7 + j * 2) * s, j === 2 ? C.drum.skin : C.drum.body, s, 5);
        g.globalAlpha = 1;
      }
      g.restore();
    } });
})(typeof window !== 'undefined' ? window : globalThis);
