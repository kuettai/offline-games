// Pip Farm fx (v1.205.0): the one frame loop and the fx canvas over the scene. Motion only: it never reads a rule it could
// change. Two kinds of drawing:
//  - fx events { type, x, y, t, life, ... } pushed by the UI (payout pop, rings, crows leaving, dirt, leaves, tarp, v1.207.0 the one chore farmer), drawn
//    by p = 1 - t / life and dropped at t = 0 (canvas-game-fx pattern; at most MAX_FX alive);
//  - the critters of the current farm event (crows, mole, weeds, storm), drawn from the event's own state.
// The loop sleeps when nothing is alive, while the tab is hidden or the farm rests (Pause, a panel), and always under reduced motion (critters are then drawn
// still, once per change, and there are no fx events). While only critters move it draws every 2nd frame (about 30 fps).
// PipFarmFx.make(cv, parent, field) works alone (the animated mock uses it); the hooks at the end tie it to the game.
(function (root) {
  'use strict';
  var A = root.PipFarmArt, MAX_FX = 40;

  function make(cv, parent, field, boxes, rests) {
    var g = cv.getContext('2d'), fx = [], crit = null, raf = 0, last = -1, skip = 0, T = 0, W = 0, H = 0, dpr = 1;
    var mq = root.matchMedia ? root.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    function calm() { return !!mq.matches; }
    boxes = boxes || function () {
      var pr = parent.getBoundingClientRect(), out = [];
      for (var i = 0; i < field.children.length; i++) { var r = field.children[i].getBoundingClientRect(); out.push({ x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }); }
      return out;
    };
    function fit() {
      var w = parent.clientWidth, h = parent.clientHeight, d = Math.min(2, root.devicePixelRatio || 1);
      if (w === W && h === H && d === dpr) return;
      W = w; H = h; dpr = d;
      cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    }
    function fieldBox() { var pr = parent.getBoundingClientRect(), r = field.getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height }; }

    // ---- fx events ----
    function push(type, x, y, life, extra) {
      if (calm()) return;
      var f = { type: type, x: x, y: y, t: life, life: life };
      for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) f[k] = extra[k];
      fx.push(f);
      if (fx.length > MAX_FX) fx.shift();
      kick();
    }
    function drawFx(f) {
      var p = 1 - f.t / f.life;
      if (f.type === 'pop') A.pop(g, f.text, f.x, f.y, p, f.size || 18);
      else if (f.type === 'ring') A.ring(g, f.x, f.y, f.r, p, f.color || '#e0a020');
      else if (f.type === 'puff') A.puff(g, f.x, f.y, p, f.color || '#7a4e2c', f.n || 8, f.seed || 1);
      else if (f.type === 'tarp') A.tarp(g, f.x, f.y, f.w, f.h, p);
      else if (f.type === 'farmer') {   // runs from (x0, y0) to the plot in the first 40%, does the chore, then fades
        var q = A.clamp(p / 0.4);
        f.cx = f.x0 + (f.x - f.x0) * A.eo(q); f.cy = f.y0 + (f.y - f.y0) * A.eo(q);
        g.globalAlpha = 1 - A.clamp((p - 0.85) / 0.15);
        A.farmer(g, f.cx, f.cy, f.s, f.x >= f.x0 ? 1 : -1, q < 1, T, f.act, A.clamp((p - 0.4) / 0.45));
        g.globalAlpha = 1;
      }
      else if (f.type === 'shoo') {   // v1.209.0: crows fly in at the Scarecrow (x, y), it waves, they turn up and away
        for (var j = 0; j < 3; j++) {
          var a = A.clamp(p / 0.45), b2 = A.clamp((p - 0.45) / 0.55);
          var cx = f.x0 + (f.x + 14 + j * 10 - f.x0) * A.eo(a) + 40 * b2 * b2, cy = f.y0 + (f.y - 10 - j * 6 - f.y0) * A.eo(a) - 90 * A.eo(b2);
          g.globalAlpha = 1 - A.clamp((p - 0.75) / 0.25);
          A.crowFly(g, cx, cy, f.s, T * 3 + j * 0.3);
        }
        g.globalAlpha = 1;
      }
      else if (f.type === 'bonk') {   // the mole digs up at the fence, hits a picket and goes back down
        var up = Math.sin(A.clamp(p / 0.7) * Math.PI);
        A.mole(g, f.x, f.y, f.w, up);
        if (p > 0.3 && p < 0.6) { g.fillStyle = '#e8a817'; g.font = '700 ' + Math.round(f.w * 0.4) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('!', f.x + f.w * 0.45, f.y - f.w * 0.55); }
      }
      else if (f.type === 'water') {   // drops arc from the Rain barrel over the field
        for (var d = 0; d < 7; d++) {
          var q2 = A.clamp(p * 1.4 - d * 0.06);
          if (q2 <= 0 || q2 >= 1) continue;
          var tx = f.x - f.w * (0.1 + d * 0.12), dx2 = f.x0 + (tx - f.x0) * q2, dy2 = f.y0 + (f.y - f.y0) * q2 - Math.sin(q2 * Math.PI) * 36;
          g.fillStyle = '#4a90c8'; g.beginPath(); g.ellipse(dx2, dy2, 2.6, 3.6, 0, 0, Math.PI * 2); g.fill();
        }
      }
      else if (f.type === 'leave') {   // crows fly up and away
        for (var i = 0; i < (f.n || 2); i++) {
          var dx = (i % 2 ? 1 : -1) * (30 + i * 14) * A.eo(p), dy = -70 * A.eo(p) - i * 6;
          g.globalAlpha = 1 - A.clamp((p - 0.6) / 0.4);
          A.crowFly(g, f.x + dx + i * 8, f.y + dy, f.s, T * 3 + i * 0.3);
        }
        g.globalAlpha = 1;
      }
    }

    // ---- critters: { kind, plots, hits, age, need } from the current event ----
    function setCritters(c) {
      if (!c) { crit = null; kick(); return; }
      if (!crit || crit.ref !== c.ref) crit = { ref: c.ref, kind: c.kind, plots: c.plots.slice(), hits: c.hits || {}, age: 0 };
      crit.hits = c.hits || {};
      crit.done = c.done || [];
      kick();
    }
    function drawCritters(still) {
      var c = crit, b = boxes(), a = still ? 9 : c.age;
      if (c.kind === 'storm') {
        var fb = fieldBox(), x = still ? W * 0.5 : -W * 0.3 + Math.min(1, a / 1.6) * W * 0.8;
        A.storm(g, x, 30, W * 0.9, fb.y + fb.h * 0.6, still ? 0.3 : T, Math.min(1, a / 1.2));
        return;
      }
      c.plots.forEach(function (i, n) {
        var r = b[i];
        if (!r || c.done.indexOf(i) >= 0) return;
        var s = r.w;
        if (c.kind === 'crows') {
          var land = still ? 1 : Math.min(1, a / 0.9);
          if (land < 1) {
            var fy = r.y - 60 * (1 - land);
            A.crowFly(g, r.x + s * 0.3 - 40 * (1 - land), fy + s * 0.3, s * 0.14, T * 3);
            A.crowFly(g, r.x + s * 0.6 + 40 * (1 - land), fy + s * 0.5, s * 0.13, T * 3 + 0.4);
          } else {
            var pk = still ? 0.8 : Math.max(0, Math.sin(T * 7 + n)) * 0.9;
            A.crow(g, r.x + s * 0.24, r.y + s * 0.5, s * 0.21, still ? 0.2 : 0.2 + 0.2 * Math.sin(T * 9), 1, pk);
            A.crow(g, r.x + s * 0.62, r.y + s * 0.42, s * 0.19, 0.6, -1, still ? 0 : Math.max(0, Math.sin(T * 6 + 2)) * 0.9);
          }
          if (!still) A.crowFly(g, r.x + s * 0.5 + Math.cos(T * 2) * s * 0.3, r.y - 8 + Math.sin(T * 2) * 4, s * 0.12, T * 3);
        } else if (c.kind === 'mole') {
          var hit = (c.hits[i] || 0) > 0, up = still ? 1 : hit ? Math.max(0, Math.sin(T * 5)) : 0.55 + 0.45 * Math.sin(T * 3);
          A.mole(g, r.x + s * 0.3, r.y + r.h * 0.94, s * 0.5 * Math.min(1, still ? 1 : 0.4 + a / 0.6), up);
        } else if (c.kind === 'weeds') {
          var gw = still ? 1 : Math.min(1, a / 0.7), sw = still ? 0.2 : Math.sin(T * 2.2 + n);
          A.weeds(g, r.x + s * 0.2, r.y + r.h * 0.96, s * 0.58, sw, gw);
          A.weeds(g, r.x + s * 0.5, r.y + r.h * 0.5, s * 0.36, -sw, gw);
        }
      });
    }

    // ---- the one loop ----
    function frame(dt, still) {
      fit();
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.globalAlpha = 1; g.lineCap = 'round'; g.lineJoin = 'round';
      if (crit) { g.save(); drawCritters(still); g.restore(); }
      for (var i = 0; i < fx.length; i++) { g.save(); drawFx(fx[i]); g.restore(); }
    }
    function step(now) {
      raf = 0;
      if (document.hidden) { last = -1; return; }
      if (calm() || (rests && rests())) { fx.length = 0; frame(0, true); last = -1; return; }
      var dt = last < 0 ? 1 / 60 : Math.min((now - last) / 1000, 1 / 30);
      last = now; T += dt;
      if (crit) crit.age += dt;
      for (var i = fx.length - 1; i >= 0; i--) { fx[i].t -= dt; if (fx[i].t <= 0) fx.splice(i, 1); }
      // Only critters move: every 2nd frame is enough. Fx events draw every frame.
      if (fx.length || !crit || (skip++ & 1) === 0) frame(dt, false);
      if (fx.length || crit) raf = root.requestAnimationFrame(step);
      else last = -1;
    }
    function kick() { if (!raf) raf = root.requestAnimationFrame(step); }
    function clear() { fx.length = 0; kick(); }
    // Takes out the live fx events of one type and returns them (the farmer: only one at a time).
    function drop(type) { var out = fx.filter(function (f) { return f.type === type; }); fx = fx.filter(function (f) { return f.type !== type; }); return out; }
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    if (mq.addEventListener) mq.addEventListener('change', kick);
    return { push: push, drop: drop, setCritters: setCritters, kick: kick, clear: clear, boxes: boxes, fieldBox: fieldBox,
      get alive() { return fx.length; }, get running() { return !!raf; } };
  }
  root.PipFarmFx = { make: make };

  // ---- the game ----
  var P = root.PipFarm, U = P && P.ui;
  if (!U) return;
  var cv = document.getElementById('fxc'), wrap = document.getElementById('wrap'), field = document.getElementById('field');
  var F = make(cv, wrap, field, function () { return P.plots.boxes(field, wrap); }, function () { return U.s.paused || !!U.panel; });
  var ref = 0, cur = null;
  function center(i) { var b = F.boxes()[i]; return b ? { x: b.x + b.w / 2, y: b.y + b.h / 2, w: b.w, h: b.h } : null; }
  // Mirror the current event (pf-events-ui.js) into the critters: a new event gets a new ref (its arrival plays again).
  function sync() {
    var rt = P.evUi && P.evUi.rt, c = rt && rt.cur;
    if (!c) { cur = null; F.setCritters(null); return; }
    if (c !== cur) { cur = c; ref++; }
    var k = P.events.KIND[c.kind], done = c.plots.filter(function (i) { return (c.hits[i] || 0) >= k.taps; });
    F.setCritters({ ref: ref, kind: c.kind, plots: c.plots, hits: c.hits, done: done });
  }
  function popAt(text, x, y, size) { F.push('pop', x, y, 0.9, { text: text, size: size || 16 }); }
  // v1.207.0: a chore sends the one farmer to its plot (a new chore takes the farmer from where it is); a harvest is
  // one pop over the field and one ring set on the best roll's pairs and Lucky 6s.
  var ACTS = ['hoe', 'hoe', 'water', 'water', 'pick', 'pick'];
  function sendFarmer(i, v) {
    var c = center(i), fb = F.fieldBox(), from = null;
    if (!c) return;
    F.drop('farmer').forEach(function (f) { if (f.cx != null) from = { x: f.cx, y: f.cy }; });
    if (!from) from = { x: fb.x + 12, y: fb.y + 6 };   // from the headland path, top left
    F.push('farmer', c.x - c.w * 0.32, c.y + c.h * 0.42, 0.95, { x0: from.x, y0: from.y, s: Math.max(22, c.h * 0.62), act: ACTS[(v || 1) - 1] });
  }
  U.on('roll', function (r) {
    if (U.reduced) return;
    var fb = F.fieldBox();
    if (r.chore != null) {
      sendFarmer(r.chore, r.faces[r.chore]);
      var c = center(r.chore);
      if (c) popAt((r.kept ? 'Kept 6 \u00b7 +' : '+') + P.fmt(r.pay), c.x, c.y - c.h * 0.3, 14);
      if (c && r.kept) F.push('ring', c.x, c.y, 0.7, { r: c.w * 0.55, color: '#e8a817' });
      return;
    }
    popAt('+' + P.fmt(r.pay), fb.x + fb.w / 2, fb.y + 14, 19);
    r.twins.concat(r.lucky).slice(0, 4).forEach(function (i) {
      var c = center(i); if (c) F.push('ring', c.x + c.w * 0.22, c.y + c.h * 0.22, 1.2 * 0.5, { r: c.w * 0.3, color: r.lucky.indexOf(i) >= 0 ? '#b3201e' : '#24548a' });
    });
  });
  // v1.209.0: a guard at work on its own spot (the headland, the fence), from the guard's box on the page.
  function boxOf(el) { if (!el || !el.getBoundingClientRect) return null; var pr = wrap.getBoundingClientRect(), r = el.getBoundingClientRect(); return r.width ? { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height } : null; }
  function guardFx(k) {
    var fb = F.fieldBox(), g;
    if (k === 'crows' && (g = boxOf(document.getElementById('g-scare')))) F.push('shoo', g.x + g.w / 2, g.y + g.h * 0.3, 1.6, { x0: fb.x + fb.w * 0.8, y0: fb.y + fb.h * 0.35, s: Math.max(6, fb.w * 0.02) });
    else if (k === 'mole' && (g = boxOf(document.getElementById('fence')))) {
      var mx = g.x + g.w * (0.3 + 0.4 * Math.random());
      F.push('bonk', mx, g.y + 4, 1.2, { w: Math.max(28, fb.w * 0.09) });
      F.push('puff', mx, g.y + 4, 0.6, { n: 8, seed: 5 });
    } else if (k === 'storm' && (g = boxOf(document.getElementById('g-barrel')))) F.push('water', fb.x + fb.w * 0.9, fb.y + fb.h * 0.25, 1.4, { x0: g.x + g.w / 2, y0: g.y + 4, w: fb.w });
  }
  U.on('evout', function (o) {
    var c = o.cur || cur, k = o.kind && o.kind.id;
    if (o.type === 'guarded') guardFx(k);
    if (o.type === 'hit' && k === 'mole' && c) { var m = center(c.plots[0]); if (m) F.push('puff', m.x - m.w * 0.2, m.y + m.h * 0.35, 0.5, { n: 7, seed: 3 }); }
    else if (o.type === 'stopped' && c) {
      if (k === 'storm') { var fb = F.fieldBox(); F.push('tarp', fb.x, fb.y, 0.9, { w: fb.w, h: fb.h }); }
      c.plots.forEach(function (i, n) {
        var p = center(i); if (!p) return;
        if (k === 'crows') F.push('leave', p.x, p.y, 0.8, { s: p.w * 0.14, n: 3 });
        else if (k === 'mole') F.push('puff', p.x - p.w * 0.2, p.y + p.h * 0.35, 0.6, { n: 10, seed: 7 + n });
        else if (k === 'weeds') F.push('puff', p.x, p.y + p.h * 0.3, 0.6, { n: 9, seed: 11 + n, color: '#3f8a2a' });
      });
    } else if (o.type === 'miss' && c && k === 'crows') {
      var q = center(c.plots[0]); if (q) F.push('leave', q.x, q.y, 1.1, { s: q.w * 0.14, n: 2 });
    }
    if (o.r && o.r.pay) { var b = F.fieldBox(); popAt('+' + P.fmt(o.r.pay) + ' \u00b7 +' + o.r.acorns + ' acorn' + (o.r.acorns > 1 ? 's' : ''), b.x + b.w / 2, b.y + b.h / 2, 16); }
    if (o.loss) { var d = F.fieldBox(); popAt('-' + P.fmt(o.loss), d.x + d.w / 2, d.y + d.h / 2, 18); }
    // the outcome changed the event: sync after pf-events-ui has cleared it
    setTimeout(sync, 0);
  });
  U.on('field', sync);
  U.on('tick', function () { if (cur) F.kick(); });
  U.on('hide', function () { F.clear(); sync(); });
  document.addEventListener('og:exit', function () { F.clear(); });
  P.fx = F;
})(typeof window !== 'undefined' ? window : globalThis);
