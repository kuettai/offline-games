// Pip Swap screens, part 4 of 5: the steps of a move played one by one on one time-based loop (swap, clear, fall,
// exit, shuffle, finish, and the level-type steps), and drawing the board. Reduced motion or Effects off: each lands at once.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI;
  var BU = window.PSBossUI, E = ui.E, A = ui.A, N = ui.N, TU = ui.TU, $ = ui.$, vPlay = ui.vPlay, g = ui.g;
  function calm() { return ui.calm.apply(this, arguments); }
  function save() { return ui.save.apply(this, arguments); }
  function hud() { return ui.hud.apply(this, arguments); }
  function starsHud() { return ui.starsHud.apply(this, arguments); }
  function countShown() { return ui.countShown.apply(this, arguments); }
  function say() { return ui.say.apply(this, arguments); }
  function tag() { return ui.tag.apply(this, arguments); }
  function labelAll() { return ui.labelAll.apply(this, arguments); }
  function armHint() { return ui.armHint.apply(this, arguments); }
  function endPanel() { return ui.endPanel.apply(this, arguments); }
  // ---- playing the steps ----
  function play(steps, words) {
    ui.busy = true; ui.queue = steps.slice(); ui.queue.words = words;
    if (calm()) {
      while (ui.queue.length) { var s = ui.queue.shift(); enter(s); land(s); }
      ui.cur = null; done(words); return;
    }
    next();
  }
  function next() {
    ui.cur = ui.queue.shift();
    if (!ui.cur) { var w = ui.queue.words; ui.cur = null; done(w); return; }
    enter(ui.cur); build(ui.cur); ui.t0 = performance.now();
    loop();
  }
  // words and tags when a step starts
  function enter(s) {
    if (s.type === 'clear') {
      if (s.step >= 2) tag('Chain \u00d7' + s.step);
      if (s.combo) tag(s.combo === 'spool' ? 'Spool!' : 'Combo!');
      else if (s.fired.some(function (f) { return f.sp === 1 || f.sp === 2; })) tag('Zip!');
      else if (s.fired.some(function (f) { return f.sp === 3; })) tag('Snap!');
      if (s.made.length && s.step < 2 && !s.combo) tag(E.spec(s.made[0].v) === 4 ? 'Spool made' : E.spec(s.made[0].v) === E.SNAP ? 'Snap made' : 'Zip made');
    } else if (s.type === 'shuffle') tag('Shuffle');
    else if (s.type === 'grow') tag('Mildew grew');
    else if (s.type === 'tick' && s.zero.length) tag('Bobbin out!');
    else if (s.type === 'finish') tag('Sewing finish');
    else if (TU.tag(s)) tag(TU.tag(s));
    else if (BU.tag(s)) tag(BU.tag(s));
  }
  // the board after a step
  function land(s) {
    if (s.board) ui.view = TU.view({ p: s.board.p.slice(), felt: s.board.felt.slice(), lint: s.board.lint.slice(), mold: s.board.mold.slice() }, s.board);
    countShown(s);
    if (s.type === 'swap' || s.type === 'finish') $('moves').textContent = s.type === 'finish' ? s.left : +$('moves').textContent - 1;
    hudShown();
  }
  function hudShown() {
    var m = +$('moves').textContent; hud(); $('moves').textContent = m; starsHud(m);
  }
  function done(words) {
    ui.busy = false; ui.cur = null;
    ui.view = TU.view({ p: ui.S.p.slice(), felt: ui.S.felt.slice(), lint: ui.S.lint.slice(), mold: ui.S.mold.slice() }, { dye: ui.S.dye, thr: TU.fronts(ui.S), lid: ui.S.lid });
    ui.shownScore = ui.S.score; ui.shownGot = ui.S.goals.map(function (q) { return q.got; });
    hud(); starsHud(ui.S.moves); labelAll(); draw();
    if (words) say(words);
    if (ui.S.over) setTimeout(endPanel, calm() ? 0 : 350);
    else armHint();
  }
  function finishAnim() {
    if (!ui.busy) return;
    while (ui.cur || ui.queue.length) { if (ui.cur) land(ui.cur); ui.cur = ui.queue.shift() || null; if (ui.cur) enter(ui.cur); }
    cancelAnimationFrame(ui.raf); ui.raf = 0; ui.busy = false; ui.fxs = [];
  }

  // sprites: { v, keys: [{ t, r, c, s, a, v, e }] }, cover: squares not drawn from the board under them
  ui.spr = []; ui.cover = {}; ui.dur = 0; ui.shake = 0; ui.swapFelt = 0;
  function key(t, r, c, o) { var k = { t: t, r: r, c: c, s: 1, a: 1 }; for (var x in o) k[x] = o[x]; return k; }
  function build(s) {
    ui.spr = []; ui.cover = {}; ui.dur = 0.3; ui.shake = 0; ui.swapFelt = 1e9;
    var rcA, rcB;
    if (s.type === 'swap' || s.type === 'back') {
      rcA = E.rc(s.a); rcB = E.rc(s.b);
      var va = ui.view.p[s.a], vb = ui.view.p[s.b];
      ui.cover[s.a] = ui.cover[s.b] = 1;
      if (s.type === 'swap') {
        ui.spr.push({ v: va, keys: [key(0, rcA[0], rcA[1]), key(0.36, rcB[0], rcB[1], { e: 'swap' })], lift: 1 });
        ui.spr.push({ v: vb, keys: [key(0, rcB[0], rcB[1]), key(0.36, rcA[0], rcA[1], { e: 'swap' })] });
        ui.dur = 0.36;
      } else {
        ui.spr.push({ v: va, keys: [key(0, rcA[0], rcA[1]), key(0.2, rcB[0], rcB[1], { e: 'swap' }), key(0.42, rcA[0], rcA[1], { e: 'swap' })], lift: 1 });
        ui.spr.push({ v: vb, keys: [key(0, rcB[0], rcB[1]), key(0.2, rcA[0], rcA[1], { e: 'swap' }), key(0.42, rcB[0], rcB[1], { e: 'swap' })] });
        ui.dur = 0.42;
      }
    } else if (s.type === 'clear') {
      var fired = s.fired.map(function (f) { return E.rc(f.i); }), inMatch = {}, spots = {};
      (s.groups || []).forEach(function (gr) { gr.cells.forEach(function (i) { inMatch[i] = gr; }); if (gr.make) spots[gr.spot] = gr; });
      var delay = function (i) {
        if (inMatch[i] || !fired.length) return 0;
        var p = E.rc(i), d = 9;
        fired.forEach(function (f) { d = Math.min(d, Math.max(Math.abs(f[0] - p[0]), Math.abs(f[1] - p[1]))); });
        return 0.08 + d * 0.045;
      };
      s.cleared.forEach(function (i) {
        var p = E.rc(i), v = ui.view.p[i], gr = inMatch[i], t = delay(i);
        ui.cover[i] = 1;
        if (v < 0) return;
        if (gr && gr.make && !spots[i]) { var sp = E.rc(gr.spot); ui.spr.push({ v: v, keys: [key(0, p[0], p[1]), key(0.2, sp[0], sp[1], { s: 0.7, a: 0.2, e: 'swap' }), key(0.24, sp[0], sp[1], { s: 0.6, a: 0 })] }); }
        else { ui.spr.push({ v: v, keys: [key(t, p[0], p[1]), key(t + 0.1, p[0], p[1], { s: 1.18, e: 'out' }), key(t + 0.28, p[0], p[1], { s: 0.1, a: 0, e: 'in' })] }); fx('pop', t + 0.08, i, { k: E.kind(v), life: 0.4 }); }
        ui.dur = Math.max(ui.dur, t + 0.3);
      });
      s.made.forEach(function (m) {
        var p = E.rc(m.i); ui.cover[m.i] = 1;
        ui.spr.push({ v: ui.view.p[m.i], keys: [key(0, p[0], p[1]), key(0.2, p[0], p[1], { v: m.v }), key(0.32, p[0], p[1], { s: 1.28, e: 'out', v: m.v }), key(0.5, p[0], p[1], { v: m.v, e: 'in' })] });
        fx('gleam', 0.22, m.i, { life: 0.5 });
        ui.dur = Math.max(ui.dur, 0.5);
      });
      s.knots.forEach(function (i) {
        var p = E.rc(i); if (ui.cover[i]) return; ui.cover[i] = 1;
        var cut = ui.view.p[i] & E.KNOT2 ? ui.view.p[i] & ~E.KNOT2 : ui.view.p[i] & ~E.KNOT;
        ui.spr.push({ v: ui.view.p[i], keys: [key(0, p[0], p[1]), key(0.15, p[0], p[1], { v: cut }), key(0.2, p[0], p[1], { s: 1.1, v: cut, e: 'out' }), key(0.3, p[0], p[1], { v: cut, e: 'in' })] });
        fx('snip', 0.12, i, { life: 0.35 });
      });
      s.felt.forEach(function (i) { fx('puff', 0.12 + delay(i), i, { life: 0.45 }); });
      s.lint.forEach(function (i) { fx('fluff', 0.1 + delay(i), i, { life: 0.4 }); });
      ui.swapFelt = 0.15;
      s.fired.forEach(function (f) {
        if (f.sp === 1 || f.sp === 2) fx('zip', 0, f.i, { v: f.sp === 2, life: 0.6 });
        else if (f.sp === 3) fx('ring', 0, f.i, { life: 0.45, n: 1.5 });
        else if (f.sp === 4) fx('ring', 0, f.i, { life: 0.6, n: 4 });
      });
      if (s.combo) fx('ring', 0, s.cleared[s.cleared.length - 1], { life: 0.6, n: s.combo === 'snap+snap' ? 2.5 : 4 });
      if (s.fired.length || s.combo) { ui.shake = 2.5; ui.dur = Math.max(ui.dur, 0.6); }
    } else if (s.type === 'fall') {
      // a button's trip: straight drops (one eased fall, or smooth when more follows), a short diagonal slide, or a
      // needle eye (in at one, out at its twin). Returns how long it takes.
      var slid = false, trip = function (v, start, path) {
        var pts = start.concat(path.map(function (i) { return E.rc(i); })), t = 0, ks = [key(0, pts[0][0], pts[0][1])], j = 1;
        while (j < pts.length) {
          var a = pts[j - 1], b = pts[j], dr = b[0] - a[0], dc = b[1] - a[1];
          if (dc === 0 && dr === 1) {
            var e = j; while (e + 1 < pts.length && pts[e + 1][1] === b[1] && pts[e + 1][0] - pts[e][0] === 1) e++;
            var d = pts[e][0] - a[0]; t += 0.1 + 0.07 * Math.sqrt(d);
            ks.push(key(t, pts[e][0], pts[e][1], { e: e === pts.length - 1 ? 'fall' : 'in' })); j = e + 1; continue;
          }
          if (Math.abs(dc) === 1 && dr === 1) { slid = true; t += 0.14; ks.push(key(t, b[0], b[1], { e: 'swap' })); j++; continue; }
          ks.push(key(t + 0.06, a[0] + 0.4, a[1], { s: 0.3, a: 0, e: 'in' }), key(t + 0.07, b[0] - 0.4, b[1], { s: 0.3, a: 0 }));
          t += 0.15; ks.push(key(t, b[0], b[1], { e: 'out' })); j++;
        }
        ui.spr.push({ v: v, keys: ks });
        return t;
      };
      s.moves.forEach(function (m) {
        ui.cover[m[0]] = 1; ui.cover[m[1]] = 1;
        var a = E.rc(m[0]), du = trip(ui.view.p[m[0]], [[a[0], a[1]]], m[2] || [m[0], m[1]]);
        ui.dur = Math.max(ui.dur, du);
      });
      s.spawns.forEach(function (sp) {
        var b = E.rc(sp.i), p0 = E.rc((sp.path || [sp.i])[0]); ui.cover[sp.i] = 1;
        if (sp.top) ui.dur = Math.max(ui.dur, trip(sp.v, [[p0[0] - sp.d, p0[1]]], sp.path || [sp.i]));
        else { ui.spr.push({ v: sp.v, keys: [key(0, b[0], b[1], { s: 0.2, a: 0 }), key(0.25, b[0], b[1], { e: 'out' })] }); ui.dur = Math.max(ui.dur, 0.25); }
      });
      ui.dur = Math.min(Math.max(ui.dur, 0.15), slid ? 0.9 : 0.4);
    } else if (s.type === 'exit') {
      s.cells.forEach(function (i) { var p = E.rc(i); ui.cover[i] = 1; ui.spr.push({ v: E.THIMBLE, keys: [key(0, p[0], p[1]), key(0.3, p[0] + 0.7, p[1], { a: 0, e: 'in' })] }); fx('gleam', 0.05, i, { life: 0.4 }); });
      ui.dur = 0.32;
    } else if (s.type === 'shuffle') {
      ui.dur = 0.5;
    } else if (s.type === 'grow') {
      ui.swapFelt = 0.2; fx('fluff', 0, s.i, { life: 0.4 }); ui.dur = 0.35;
    } else if (s.type === 'tick') {
      s.cells.forEach(function (i) { fx('ring', 0, i, { life: 0.3, n: 0.3 }); });
      ui.dur = s.zero.length ? 0.6 : 0.2; if (s.zero.length) ui.shake = 2.5;
    } else if (s.type === 'finish') {
      var p2 = E.rc(s.i); ui.cover[s.i] = 1;
      ui.spr.push({ v: s.v, keys: [key(0, p2[0], p2[1], { s: 0.6 }), key(0.16, p2[0], p2[1], { s: 1.28, e: 'out' }), key(0.3, p2[0], p2[1], { e: 'in' })] });
      fx('gleam', 0, s.i, { life: 0.4 });
      ui.dur = 0.3;
    } else if ((ui.dur = BU.build(s, ui, key, fx)) < 0) { ui.dur = Math.max(0, TU.build(s, fx)); ui.swapFelt = 0; }
  }
  function fx(type, t, i, o) { var f = { type: type, t: performance.now() / 1000 + t, i: i }; for (var x in o) f[x] = o[x]; ui.fxs.push(f); }
  function loop() { if (!ui.raf) ui.raf = requestAnimationFrame(frame); }
  function frame(now) {
    ui.raf = 0;
    if (ui.cur) {
      var T = (now - ui.t0) / 1000;
      if (T >= ui.dur) { land(ui.cur); next(); if (!ui.cur) { draw(); if (ui.fxs.length) loop(); return; } T = 0; }
      draw(T);
    } else draw();
    ui.fxs = ui.fxs.filter(function (f) { return now / 1000 < f.t + f.life; });
    if ((ui.cur || ui.fxs.length || (ui.hintPair && !calm())) && !document.hidden) loop();
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && (ui.cur || ui.fxs.length)) loop(); if (document.hidden) save(); });
  window.addEventListener('pagehide', save);

  // ---- drawing ----
  var EASE = { swap: function (p) { return p * p * (3 - 2 * p); }, out: function (p) { return 1 - (1 - p) * (1 - p); }, in: function (p) { return p * p; },
    fall: function (p) { return p < 0.82 ? Math.pow(p / 0.82, 2) : 1 - 0.07 * Math.sin((p - 0.82) / 0.18 * Math.PI); } };
  function pose(sp, T) {
    var ks = sp.keys, i;
    if (T < ks[0].t) return ks[0];
    for (i = ks.length - 1; i >= 0; i--) if (ks[i].t <= T) break;
    var a = ks[i], b = ks[i + 1];
    var v = a.v != null ? a.v : null;
    for (var j = i; j >= 0 && v == null; j--) if (ks[j].v != null) v = ks[j].v;
    if (!b) return { r: a.r, c: a.c, s: a.s, a: a.a, v: v };
    var p = (T - a.t) / Math.max(1e-6, b.t - a.t), e = (EASE[b.e] || EASE.swap)(p);
    var o = { r: a.r + (b.r - a.r) * e, c: a.c + (b.c - a.c) * e, s: a.s + (b.s - a.s) * e, a: a.a + (b.a - a.a) * e, v: v };
    if (sp.lift && b.e === 'swap' && (a.r !== b.r || a.c !== b.c)) o.s *= 1 + 0.12 * Math.sin(p * Math.PI);
    return o;
  }
  function piece(v, x, y, s, sc, al) {
    if (v < 0 || al <= 0.01) return;
    g.save(); g.globalAlpha = al; g.translate(x, y); g.scale(sc, sc);
    if (E.isNeedle(v)) TU.art.needle(g, 0, 0, s);
    else if (BU.piece(g, v, s)) { /* a moth (ps-boss-ui.js) */ }
    else if (E.isThimble(v)) A.thimble(g, 0, 0, s);
    else if (E.isSpool(v)) A.spool(g, 0, 0, s);
    else {
      var sp = E.spec(v);
      A.button(g, E.kind(v), 0, 0, s, { sp: sp === 1 ? 'zh' : sp === 2 ? 'zv' : sp === 3 ? 'snap' : '' });
      if (E.bob(v)) A.bobbin(g, 0, 0, s, E.bobN(v));
      if (E.knotted(v)) { if (v & E.KNOT2) A.knot2(g, 0, 0, s); else A.knot(g, 0, 0, s); }
    }
    g.restore();
  }
  // a button on felt draws a little smaller so the felt shows round it (draw only: taps use whole squares)
  function onFelt(b, i) { return i >= 0 && i < N * N && b.felt[i] ? A.feltScale(ui.cell) : 1; }
  function draw(T) {
    if (!ui.S || vPlay.hidden || !ui.clipPath) return;
    var now = performance.now() / 1000, i, r, c, x, y;
    g.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0); g.clearRect(0, 0, ui.W, ui.H);
    if (ui.cur && ui.shake && T < 0.2 && !calm()) { var k = 2.5 * (1 - T / 0.2); g.translate(Math.round(Math.sin(T * 90) * k), Math.round(Math.cos(T * 77) * k)); }
    A.cloth(g, ui.rowsTxt, ui.ox, ui.oy, ui.cell);
    var after = ui.cur && ui.cur.board && T >= ui.swapFelt ? ui.cur.board : ui.view;
    for (i = 0; i < N * N; i++) if (ui.S.mask[i] && after.felt[i]) A.felt(g, ui.ox + (i % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(i / N) * ui.cell + ui.cell / 2, ui.cell, after.felt[i]);
    if (ui.S.goals.some(function (q) { return q.t === 'thimble'; })) E.exits(ui.S).forEach(function (j) { A.exit(g, ui.ox + (j % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(j / N) * ui.cell + ui.cell + 3, ui.cell); });
    TU.under(g, ui.S, after, ui.ox, ui.oy, ui.cell);
    ui.S.eyes.forEach(function (e, k) { A.eye(g, ui.ox + (e[0] % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(e[0] / N) * ui.cell + ui.cell / 2, ui.cell, false, k); A.eye(g, ui.ox + (e[1] % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(e[1] / N) * ui.cell + ui.cell / 2, ui.cell, true, k); });
    // the hint: two squares outlined in gold, a slow pulse (still with reduced motion)
    if (ui.hintPair && !ui.cur) {
      var pu = calm() ? 1 : 0.65 + 0.35 * Math.sin(now * 4);
      g.save(); g.strokeStyle = 'rgba(184,134,11,' + pu.toFixed(2) + ')'; g.lineWidth = 3;
      ui.hintPair.forEach(function (j) { g.beginPath(); A.roundRect(g, ui.ox + (j % N) * ui.cell + 2, ui.oy + Math.floor(j / N) * ui.cell + 2, ui.cell - 4, ui.cell - 4, ui.cell * 0.2); g.stroke(); });
      g.restore();
    }
    g.save(); g.clip(ui.clipPath);
    var shuffling = ui.cur && ui.cur.type === 'shuffle';
    for (i = 0; i < N * N; i++) {
      if (!ui.S.mask[i] || (ui.cur && ui.cover[i])) continue;
      r = Math.floor(i / N); c = i % N; x = ui.ox + c * ui.cell + ui.cell / 2; y = ui.oy + r * ui.cell + ui.cell / 2;
      if (shuffling) {
        var half = T < ui.dur / 2, pp = half ? T / (ui.dur / 2) : (T - ui.dur / 2) / (ui.dur / 2);
        piece(half ? ui.view.p[i] : ui.cur.board.p[i], x, y, ui.cell, (half ? 1 - 0.5 * pp : 0.5 + 0.5 * pp) * onFelt(after, i), half ? 1 - 0.7 * pp : 0.3 + 0.7 * pp);
      } else piece(ui.view.p[i], x, y, ui.cell, onFelt(after, i), 1);
    }
    if (ui.cur) ui.spr.forEach(function (sp) { var o = pose(sp, T); piece(o.v != null ? o.v : sp.v, ui.ox + o.c * ui.cell + ui.cell / 2, ui.oy + o.r * ui.cell + ui.cell / 2, ui.cell, o.s * onFelt(after, Math.round(o.r) * N + Math.round(o.c)), o.a); });
    g.restore();
    var lb = ui.cur && ui.cur.board && T >= ui.swapFelt ? ui.cur.board : ui.view, lint = lb.lint, mold = lb.mold || [];
    for (i = 0; i < N * N; i++) if (ui.S.mask[i] && lint[i]) { if (mold[i]) A.mold(g, ui.ox + (i % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(i / N) * ui.cell + ui.cell / 2, ui.cell); else A.lint(g, ui.ox + (i % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(i / N) * ui.cell + ui.cell / 2, ui.cell, lint[i]); }
    TU.over(g, ui.S, lb, ui.ox, ui.oy, ui.cell); BU.over(g, ui.S, lb, ui.ox, ui.oy, ui.cell);
    if (ui.sel >= 0 && !ui.cur) {
      g.save(); g.strokeStyle = '#24548a'; g.lineWidth = 3; g.beginPath();
      A.roundRect(g, ui.ox + (ui.sel % N) * ui.cell + 2, ui.oy + Math.floor(ui.sel / N) * ui.cell + 2, ui.cell - 4, ui.cell - 4, ui.cell * 0.2); g.stroke(); g.restore();
    }
    if (!calm()) ui.fxs.forEach(function (f) { var p = (now - f.t) / f.life; if (p >= 0 && p <= 1) FXD[f.type](f, p); });
  }
  function ctr(i) { return [ui.ox + (i % N) * ui.cell + ui.cell / 2, ui.oy + Math.floor(i / N) * ui.cell + ui.cell / 2]; }
  var FXD = {
    pop: function (f, p) {
      if (f.k < 0) return; var q = ctr(f.i), K = A.KINDS[f.k];
      g.save(); g.globalAlpha = 1 - p; g.fillStyle = K.c; g.strokeStyle = K.rim; g.lineWidth = 1;
      for (var j = 0; j < 6; j++) { var a = j * 1.047 + f.i, d = ui.cell * (0.2 + 0.45 * (1 - Math.pow(1 - p, 2))); g.beginPath(); g.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, ui.cell * 0.07 * (1 - p * 0.6), 0, 7); g.fill(); g.stroke(); }
      g.restore();
    },
    puff: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = (1 - p) * 0.9; g.strokeStyle = '#4f8c5d'; g.lineWidth = 2; g.setLineDash([4, 3]); g.beginPath(); g.arc(q[0], q[1], ui.cell * (0.3 + 0.35 * p), 0, 7); g.stroke(); g.restore(); },
    fluff: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = (1 - p) * 0.8; g.fillStyle = '#a9a8a0'; for (var j = 0; j < 5; j++) { var a = j * 1.26 + 0.3, d = ui.cell * (0.25 + 0.4 * p); g.beginPath(); g.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d - p * ui.cell * 0.2, ui.cell * 0.08, 0, 7); g.fill(); } g.restore(); },
    snip: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = 1 - p; g.strokeStyle = '#7a4b2a'; g.lineWidth = 2; g.lineCap = 'round'; [-1, 1].forEach(function (s) { g.beginPath(); g.moveTo(q[0] + s * ui.cell * 0.2, q[1]); g.lineTo(q[0] + s * ui.cell * (0.3 + 0.3 * p), q[1] + ui.cell * 0.25 * p); g.stroke(); }); g.restore(); },
    gleam: function (f, p) {
      var q = ctr(f.i); g.save(); g.globalAlpha = Math.sin(p * Math.PI); g.strokeStyle = '#d9a21b'; g.lineWidth = 3; g.beginPath(); g.arc(q[0], q[1], ui.cell * (0.45 + 0.25 * p), 0, 7); g.stroke();
      g.fillStyle = '#f0c060'; for (var j = 0; j < 4; j++) { var a = j * 1.571 + 0.785, d = ui.cell * (0.5 + 0.3 * p); g.beginPath(); g.arc(q[0] + Math.cos(a) * d, q[1] + Math.sin(a) * d, 3, 0, 7); g.fill(); } g.restore();
    },
    ring: function (f, p) { var q = ctr(f.i); g.save(); g.globalAlpha = 1 - p; g.strokeStyle = '#d9a21b'; g.lineWidth = 4 * (1 - p) + 1; g.beginPath(); g.arc(q[0], q[1], ui.cell * (0.4 + f.n * p), 0, 7); g.stroke(); g.restore(); },
    zip: function (f, p) {
      var q = ctr(f.i), reach = ui.cell * N * Math.min(1, p * 1.6);
      g.save(); g.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3; g.translate(q[0], q[1]); if (f.v) g.rotate(Math.PI / 2);
      var along = f.v ? q[1] - ui.oy : q[0] - ui.ox, lo = Math.max(-along, -reach), hi = Math.min(ui.cell * N - along, reach);
      g.fillStyle = '#3a3a3a'; g.fillRect(lo, -ui.cell * 0.09, hi - lo, ui.cell * 0.18);
      g.fillStyle = '#e8e8e0'; for (var x = lo; x < hi; x += ui.cell * 0.12) g.fillRect(x, -ui.cell * 0.07 + ((Math.round(x / (ui.cell * 0.12)) & 1) ? ui.cell * 0.07 : 0), ui.cell * 0.05, ui.cell * 0.07);
      [lo, hi].forEach(function (x2) { g.fillStyle = '#c9c9c0'; g.strokeStyle = '#444'; g.lineWidth = 1.5; g.beginPath(); A.roundRect(g, x2 - ui.cell * 0.08, -ui.cell * 0.16, ui.cell * 0.16, ui.cell * 0.32, 3); g.fill(); g.stroke(); });
      g.restore();
    }
  };

  // shared with the other parts
  ui.play = play; ui.next = next; ui.land = land; ui.done = done; ui.finishAnim = finishAnim; ui.key = key;
  ui.loop = loop; ui.draw = draw;
})(window);
