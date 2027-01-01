// Pip Ember & Ribbon move effects: B7 + B8, Bram. ids: hit_bram, shieldbash, holdfast, cover, oathstrike, wallup, lastwall, kingsguard.
// The draw code is the owner-approved Ergo/Opus block, copied unchanged (offline-apps-design/new-ideas/ribbon-fx-ergo),
// so every move ends the way it did in its fx.html. Played by games/pipribbon/fx/play.js. Reads no rules.
(function (root) {
  'use strict';
  var M = root.RPGRibbonMoveFx;
  if (!M || !M.kit) return;
  var K = M.kit, FX = { add: M.add };
  var INK = K.INK, C = K.C, ARM = K.ARM, EL = K.EL, clamp = K.clamp, seg = K.seg, eo = K.eo, ei = K.ei, bump = K.bump, fade = K.fade, lerp = K.lerp, rnd = K.rnd, line = K.line, inkFill = K.inkFill, inkStroke = K.inkStroke, crescent = K.crescent, flame = K.flame, diamond = K.diamond, star = K.star, ribbon = K.ribbon, fan = K.fan, petal = K.petal, note = K.note, groundRing = K.groundRing, shard = K.shard, flake = K.flake, crest = K.crest, dome = K.dome, plus = K.plus, hitSpark = K.hitSpark, bits = K.bits, stepK = K.stepK, stepN = K.stepN, stepMarks = K.stepMarks, chains = K.chains, puff = K.puff, ropeSnap = K.ropeSnap;
  /* B7 + B8 · Bram's guard, walls and slams. Every effect has its own late silhouette. */
  function b78clip(g, v) { g.save(); g.beginPath(); g.rect(0, 0, v.W, v.H); g.clip(); }
  function b78hand(h) { return { x: h.cx, y: h.y + Math.min(h.h * 0.35, 40 * (h.w / 116)) }; }
  function b78blade(g, x0, y0, x1, y1, w, col, s) { ribbon(g, x0, y0, x1, y1, 0, 1, w, col, s, 1); }
  function b78ellipse(g, x, y, rx, ry, w, col, s) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 6.283); inkStroke(g, w, col, s); }
  function b78dome(g, b, q, col, s) {   // the recipe draws the upper arc from the box's foot line
    if (b.w * 0.62 * eo(q) < 7 * s || b.h * 0.66 * eo(q) < 7 * s) return;
    dome(g, b, q, col, s);
  }
  function b78crest(g, x, y, w, col, s, a) {
    if (!a) { crest(g, x, y, w, col, s); return; }
    g.save(); g.translate(x, y); g.rotate(a); crest(g, 0, 0, w, col, s); g.restore();
  }

  // B7 · Hit: a short straight steel thrust up from Bram, ending as two fine score lines.
  FX.add('hit_bram', { label: 'Bram · Hit', len: 700, hit: 0.4, still: 0.44, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'toFoe', from: 'hero:3' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var f = v.foes[v.aim], h = v.heroes[3], H = b78hand(h), s = v.s, k = stepK(v);
      stepMarks(g, h, p, v);
      var dx = f.cx - H.x, dy = f.cy - H.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      var q = eo(seg(p, 0.02, 0.4)), tx = lerp(H.x, f.cx, q), ty = lerp(H.y, f.cy, q);
      if (p < 0.56) {
        g.globalAlpha = fade(p, 0.42, 0.56);
        b78blade(g, tx - ux * 54 * s * k, ty - uy * 54 * s * k, tx + ux * 8 * s, ty + uy * 8 * s, 9 * s * k, C.sword.steel, s);
        diamond(g, tx + ux * 8 * s, ty + uy * 8 * s, 4.5 * s * k, C.white, s);
        g.globalAlpha = 1;
      }
      hitSpark(g, f.cx, f.cy, f.h * 0.3 * k, seg(p, 0.31, 0.57), C.sword.steel, s);
      var e = seg(p, 0.55, 0.98);
      if (e > 0) {   // unique ending: twin hairline score marks
        g.globalAlpha = 1 - e;
        b78blade(g, f.cx - 10 * s, f.cy - 19 * s * k, f.cx - 5 * s, f.cy + 15 * s * k, 2.4 * s, C.sword.steel, s);
        b78blade(g, f.cx + 7 * s, f.cy - 16 * s * k, f.cx + 12 * s, f.cy + 18 * s * k, 2.4 * s, C.sword.shade, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B7 · Shield Bash: the crest flies up, bonks, and drops with three gold studs.
  FX.add('shieldbash', { label: 'Bram · Shield Bash', len: 900, hit: 0.5, still: 0.56, shake: false, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'toFoe', from: 'hero:3' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var f = v.foes[v.aim], h = v.heroes[3], H = b78hand(h), s = v.s, k = stepK(v);
      stepMarks(g, h, p, v);
      var q = eo(seg(p, 0.04, 0.5)), arc = Math.sin(q * Math.PI) * 30 * s;
      var x = lerp(H.x, f.cx, q), y = lerp(H.y, f.cy, q) - arc, w = f.w * 0.56 * k;
      if (p < 0.68) {
        g.globalAlpha = fade(p, 0.56, 0.68);
        b78crest(g, x, y, w, C.shield.face, s, lerp(-0.35, 0, q));
        g.globalAlpha = 1;
      }
      if (q > 0.2 && p < 0.46) for (var i = 0; i < 3; i++) {
        var u = q - 0.12 - i * 0.1; if (u <= 0) continue;
        diamond(g, lerp(H.x, f.cx, u), lerp(H.y, f.cy, u) - Math.sin(u * Math.PI) * 30 * s, 4 * s, C.shield.rim, s);
      }
      star(g, f.cx, f.cy, f.h * 0.3 * k * eo(seg(p, 0.43, 0.53)) * (1 - seg(p, 0.62, 0.75)), C.undone.gold, s, 5);
      var e = seg(p, 0.61, 0.98);
      if (e > 0) {   // unique ending: a fallen crest below three gold studs
        g.globalAlpha = 1 - e;
        b78crest(g, f.cx, f.cy + f.h * 0.36, f.w * 0.3 * k, C.shield.rim, s, 0.18);
        for (var j = -1; j <= 1; j++) diamond(g, f.cx + j * 15 * s, f.cy - f.h * 0.43 - Math.abs(j) * 4 * s, 5 * s, C.shield.face, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B7 · Hold Fast: a crest stamp and low ward; the last crest becomes a bare gold keystone.
  FX.add('holdfast', { label: 'Bram · Hold Fast', len: 900, hit: 0.4, still: 0.48, shake: false, kind: 'burst', target: 'hero:1',
    rb: { shape: 'hero', move: 'none' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var h = v.heroes[1], caster = v.heroes[3], s = v.s, k = stepK(v);
      stepMarks(g, caster, p, v);
      var bottom = h.y + h.h, dw = h.w * 0.95 * (1 + 0.05 * v.steps), dh = h.h * 1.35 * k;
      var b = { cx: h.cx, y: bottom - dh, w: dw, h: dh };
      var dq = seg(p, 0.12, 0.48);
      if (dq > 0) { g.globalAlpha = fade(p, 0.82, 1) * 0.9;
        b78dome(g, b, eo(dq), C.shield.parch, s); g.globalAlpha = 1; }
      var sq = seg(p, 0.08, 0.4), cy = lerp(h.y - 45 * s, h.cy - 4 * s, ei(sq));
      if (p < 0.7) { g.globalAlpha = fade(p, 0.56, 0.7);
        b78crest(g, h.cx, cy, h.w * 0.42 * k, C.shield.face, s, 0); g.globalAlpha = 1; }
      var pq = seg(p, 0.24, 0.86);
      if (pq > 0 && pq < 1) { g.globalAlpha = fade(pq, 0.65, 1);
        puff(g, h.cx - 31 * s, h.cy - 24 * s * eo(pq), 9 * s, C.soot.mid, s); g.globalAlpha = 1; }
      var e = seg(p, 0.62, 0.98);
      if (e > 0) {   // unique ending: low dome, bare keystone, one thin foot ring
        g.globalAlpha = 1 - e;
        b78crest(g, h.cx, bottom - dh * 0.66 * eo(dq) + 5 * s, h.w * 0.23, C.shield.rim, s, 0);
        groundRing(g, h.cx, bottom - 2 * s, h.w * 0.35, 2.4 * s, C.shield.rim, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B7 · Cover: the crest flies to Lila and stays on a taller ward with two gold rays.
  FX.add('cover', { label: 'Bram · Cover', len: 900, hit: 0.55, still: 0.62, shake: false, kind: 'burst', target: 'hero:1',
    rb: { shape: 'hero', move: 'none' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var h = v.heroes[1], caster = v.heroes[3], H = b78hand(caster), s = v.s, k = stepK(v);
      stepMarks(g, caster, p, v);
      var bottom = h.y + h.h, dh = h.h * 1.65 * k, dw = h.w * 0.95 * (1 + 0.05 * v.steps);
      var b = { cx: h.cx, y: bottom - dh, w: dw, h: dh }, dq = seg(p, 0.3, 0.66);
      if (dq > 0) { g.globalAlpha = fade(p, 0.86, 1) * 0.92;
        b78dome(g, b, eo(dq), C.shield.parch, s); g.globalAlpha = 1; }
      var q = eo(seg(p, 0.04, 0.55)), x = lerp(H.x, h.cx, q), y = lerp(H.y, h.cy, q) - Math.sin(q * Math.PI) * 35 * s;
      if (p < 0.86) { g.globalAlpha = fade(p, 0.76, 0.86);
        b78crest(g, x, y, h.w * 0.44 * k, C.shield.face, s, lerp(0.3, 0, q)); g.globalAlpha = 1; }
      var e = seg(p, 0.66, 0.99);
      if (e > 0) {   // unique ending: tall ward, crest on its brow, paired gold rays
        g.globalAlpha = 1 - e;
        b78crest(g, h.cx, h.cy - 5 * s, h.w * 0.34, C.shield.face, s, 0);
        b78blade(g, h.cx - 26 * s, h.cy - 30 * s, h.cx - 37 * s, h.cy - 43 * s, 3 * s, C.shield.rim, s);
        b78blade(g, h.cx + 26 * s, h.cy - 30 * s, h.cx + 37 * s, h.cy - 43 * s, 3 * s, C.shield.rim, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B8 · Oath Strike: a big crest slams down and stays planted inside a broken gold ring.
  FX.add('oathstrike', { label: 'Bram · Oath Strike', len: 900, hit: 0.45, still: 0.52, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'down' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var f = v.foes[v.aim], h = v.heroes[3], s = v.s, k = stepK(v);
      stepMarks(g, h, p, v);
      var q = ei(seg(p, 0.04, 0.45)), y = lerp(f.y - f.h * 0.9, f.cy, q), w = f.w * 0.7 * k;
      var after = seg(p, 0.52, 0.88);
      if (p < 0.94) {
        g.globalAlpha = fade(p, 0.84, 0.94);
        b78crest(g, f.cx, lerp(y, f.cy + f.h * 0.34, after), w * (1 - after * 0.25), C.shield.face, s, after * 0.12);
        g.globalAlpha = 1;
      }
      star(g, f.cx, f.cy, f.h * 0.32 * k * eo(seg(p, 0.38, 0.48)) * (1 - seg(p, 0.56, 0.7)), C.shield.rim, s, 5);
      var rq = seg(p, 0.47, 0.8), ry = f.y + f.h * 0.94;
      if (rq > 0) {   // unique ending: planted crest in a two-part gold foot ring
        g.globalAlpha = fade(p, 0.88, 0.99);
        var rx = f.w * 0.48 * eo(rq) * k;
        g.beginPath(); g.ellipse(f.cx, ry, rx, rx * 0.32, 0, 0.12, 2.65); inkStroke(g, 4 * s, C.shield.rim, s);
        g.beginPath(); g.ellipse(f.cx, ry, rx, rx * 0.32, 0, 3.35, 6.12); inkStroke(g, 4 * s, C.shield.rim, s);
        g.globalAlpha = 1;
      }
      g.restore();
    } });

  // B8 · Wall Up: one joined crest battlement rises along the party and finishes with gold caps.
  FX.add('wallup', { label: 'Bram · Wall Up (party)', len: 1000, hit: 0.5, still: 0.6, shake: false, kind: 'burst', target: 'thing:party',
    rb: { shape: 'party', move: 'up' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var P = v.party, h = v.heroes[3], s = v.s, k = stepK(v), n = stepN(v, 7);
      stepMarks(g, h, p, v);
      var bottom = P.y + P.h, span = P.w * 0.82, cw = P.w * 0.16 * k, ch = cw * 1.15;
      var rise = eo(seg(p, 0.04, 0.5)), late = seg(p, 0.5, 0.9);
      var base = lerp(bottom + 24 * s, bottom, rise) - late * P.h * 0.4;
      var caps = seg(p, 0.68, 0.88);
      g.globalAlpha = fade(p, 0.91, 1);
      for (var i = 0; i < n; i++) {
        var x = P.cx - span / 2 + span * i / (n - 1), lift = eo(seg(p, 0.04 + i * 0.008, 0.5));
        var yy = base - ch * 0.55 + (1 - lift) * 18 * s;
        b78crest(g, x, yy, cw, i % 2 ? C.shield.parch : C.shield.face, s, 0);
        if (caps > 0 && i % 2 === 0) diamond(g, x, yy - ch * 0.55 - 4 * s, 4.5 * s * caps, C.shield.rim, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  // B8 · Last Wall: one great ward over the party, sealed by a keystone and twin hanging drops.
  FX.add('lastwall', { label: 'Bram · Last Wall (party)', len: 1000, hit: 0.5, still: 0.6, shake: false, kind: 'burst', target: 'thing:party',
    rb: { shape: 'party', move: 'none' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var P = v.party, h = v.heroes[3], s = v.s, k = stepK(v);
      stepMarks(g, h, p, v);
      var bottom = P.y + P.h, dh = P.h * 1.45 * k, dw = P.w * 0.68 * k;
      var b = { cx: P.cx, y: bottom - dh, w: dw, h: dh }, q = eo(seg(p, 0.04, 0.52));
      g.globalAlpha = fade(p, 0.88, 1) * 0.94;
      b78dome(g, b, q, C.shield.parch, s);
      var top = bottom - dh * 0.66 * q, cw = P.w * 0.12 * k;
      if (q > 0.35) { b78crest(g, P.cx, top + 9 * s, cw, C.shield.face, s, 0); }
      var e = seg(p, 0.58, 0.96);
      if (e > 0) {   // unique ending: the keystone holds twin hanging gold drops
        diamond(g, P.cx - cw * 0.72, top + 29 * s, 6 * s, C.shield.rim, s);
        diamond(g, P.cx + cw * 0.72, top + 29 * s, 6 * s, C.shield.rim, s);
      }
      g.globalAlpha = 1; g.restore();
    } });

  // B8 · Queen's Guard: two crest slams; the last leaves a velvet ring with two crest chips.
  FX.add('kingsguard', { label: "Bram · Queen's Guard", len: 900, hit: 0.3, still: 0.68, shake: true, kind: 'burst', target: 1,
    rb: { shape: 'single', move: 'none' },
    draw: function (g, p, t, v) {
      b78clip(g, v); var f = v.foes[v.aim], h = v.heroes[3], s = v.s, k = stepK(v), n = stepN(v, 2);
      stepMarks(g, h, p, v);
      var span = n > 1 ? 0.36 / (n - 1) : 0, last = 0.3 + (n - 1) * span;
      for (var i = 0; i < n; i++) {
        var contact = 0.3 + i * span, start = contact - 0.14, q = ei(seg(p, start, contact));
        if (q <= 0 || p > contact + 0.25) continue;
        var y = lerp(f.y - f.h * 0.72, f.cy, q);
        g.globalAlpha = fade(p, contact + 0.16, contact + 0.25);
        b78crest(g, f.cx + (i % 2 ? 7 : -6) * s, y, f.w * 0.56 * k, i % 2 ? C.shield.parch : C.shield.face, s, (i % 2 ? -1 : 1) * 0.12 * (1 - q));
        g.globalAlpha = 1;
        if (i === 1) { var rq = seg(p, contact, contact + 0.2);
          if (rq > 0) { g.globalAlpha = fade(p, contact + 0.24, contact + 0.38);
            b78ellipse(g, f.cx, f.cy, f.w * 0.53 * k * eo(rq), f.h * 0.52 * k * eo(rq), 4 * s, C.fan.velvet, s); g.globalAlpha = 1; } }
        star(g, f.cx, f.cy, f.h * 0.27 * k * eo(seg(p, contact, contact + 0.08)) * (1 - seg(p, contact + 0.12, contact + 0.22)), C.shield.rim, s, 5);
      }
      var e = seg(p, last + 0.12, 0.99);
      if (e > 0) {   // unique ending: velvet trim ring with crest chips at top and foot
        g.globalAlpha = 1 - e;
        b78ellipse(g, f.cx, f.cy, f.w * 0.47 * k, f.h * 0.46 * k, 3.5 * s, C.fan.velvet, s);
        b78crest(g, f.cx, f.cy - f.h * 0.47, f.w * 0.2, C.shield.parch, s, 0);
        b78crest(g, f.cx, f.cy + f.h * 0.47, f.w * 0.2, C.shield.rim, s, Math.PI);
        g.globalAlpha = 1;
      }
      g.restore();
    } });
})(typeof window !== 'undefined' ? window : globalThis);
