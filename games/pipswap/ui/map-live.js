// Pip Swap map v2, the live layer (offline-apps-design/match3-game/map-v2): one frame loop for a world's scene. Pip
// walks the road to the stage you tap (a boss walk turns at 15 onto the boss road), each world's ambient bits move
// (thread wisps, lint, rolling buttons, a swinging needle, stitches, thimbles, dye bubbles), and fx events draw
// (Pip lands: a ring of stitches; the gate opens: gold sparks). Motion only: it changes no rule and no save.
// The loop sleeps when nothing moves, while the tab is hidden, and while the scene is off screen. Reduced motion: Pip
// jumps, nothing drifts, no fx. Effects off: Pip still walks (it is how you move), nothing else moves.
(function (root) {
  'use strict';
  var P = root.PipSwapMapPath, MA = root.PipSwapMapArt, TAU = Math.PI * 2;
  var SPEED = 300, MIN_T = 0.3, MAX_T = 1.2, PIP = 32, LIFT = 22;   // px a second; a walk's 0.3-1.2 s; Pip's box; feet over a disc's centre
  var L = { el: null, R: null, raf: 0, last: 0, T: 0, here: 0, walk: null, fx: [], amb: [], seen: true, frames: 0, face: 1, step: 0, obs: null };
  function dpr() { return Math.min(2, root.devicePixelRatio || 1); }
  function sprite(s, h, draw) {   // a small canvas, drawn once (or again on demand)
    var c = document.createElement('canvas'), d = dpr(); c.width = Math.ceil(s * d); c.height = Math.ceil((h || s) * d);
    c.style.width = s + 'px'; c.style.height = (h || s) + 'px'; var x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); if (draw) draw(x);
    return c;
  }
  function opts() { return L.o || {}; }
  function reduced() { return opts().reduced ? opts().reduced() : false; }
  function calm() { return opts().calm ? opts().calm() : reduced(); }
  function ease(x) { return x <= 0 ? 0 : x >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * x); }
  // ---- Pip ----
  function drawPip() { var c = L.pip; if (!c) return; var x = c.getContext('2d'), d = dpr(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(d, 0, 0, d, 0, 0); MA.pip(x, PIP, L.walk ? (L.step % 2 ? 1 : -1) : 0); }
  function place(x, y, dx) {
    if (dx) L.face = dx < 0 ? -1 : 1;
    var w = L.walk, ph = w ? w.d / 9 : 0, bob = w ? -Math.abs(Math.sin(ph)) * 2.4 : 0, tilt = w ? Math.sin(ph) * 6 : 0;
    L.pos = [x, y];
    L.pipEl.style.transform = 'translate(' + (x - PIP / 2).toFixed(1) + 'px,' + (y - LIFT - PIP * 1.15 + bob).toFixed(1) + 'px) rotate(' + tilt.toFixed(1) + 'deg) scaleX(' + L.face + ')';
    var st = w ? Math.floor(w.d / 14) : 0; if (st !== L.step) { L.step = st; drawPip(); }
  }
  function nodeXY(i) { var n = L.R.nodes[i]; return [n[0], n[1]]; }
  function standAt(i) { L.here = i; var p = nodeXY(i); place(p[0], p[1], 0); }
  // where a walk is at distance d along its legs
  function walkAt(w, d) {
    for (var k = 0; k < w.legs.length; k++) {
      var g = w.legs[k], len = Math.abs(g[2] - g[1]);
      if (d <= len || k === w.legs.length - 1) { var s = g[1] + (g[2] - g[1]) * Math.min(1, d / (len || 1)), line = g[0] ? L.R.branch : L.R.main, p = P.at(line, s); return [p[0], p[1], (g[2] >= g[1] ? 1 : -1) * p[2]]; }
      d -= len;
    }
    return nodeXY(w.to);
  }
  function spotOf(w, d) {   // { l, s }: the line and length a walk is at
    for (var k = 0; k < w.legs.length; k++) { var g = w.legs[k], len = Math.abs(g[2] - g[1]); if (d <= len || k === w.legs.length - 1) return { l: g[0], s: g[1] + (g[2] - g[1]) * Math.min(1, d / (len || 1)) }; d -= len; }
    return { l: 0, s: 0 };
  }
  // walk to node i; then(i) when Pip lands. now (or reduced motion): jump.
  function go(i, then, now) {
    if (!L.R) return;
    var from = L.here;
    if (L.walk) { from = spotOf(L.walk, L.walk.d); L.walk = null; }   // turn round from where Pip is now
    if (now || reduced() || from === i) { L.walk = null; standAt(i); land(i, then, now || reduced()); return; }
    var legs = P.route(L.R, from, i), len = legs.reduce(function (t, g) { return t + Math.abs(g[2] - g[1]); }, 0);
    L.walk = { from: from, to: i, legs: legs, len: len, dur: Math.max(MIN_T, Math.min(MAX_T, len / SPEED)), t: 0, d: 0, then: then };
    L.pipEl.classList.add('walking'); kick();
  }
  function land(i, then, quiet) {
    L.here = i; L.pipEl.classList.remove('walking'); drawPip();
    if (!quiet && !calm()) fx('land', nodeXY(i)[0], nodeXY(i)[1], 0.5);
    if (then) then(i);
  }
  function finish() { if (!L.walk) return false; var w = L.walk; L.walk = null; standAt(w.to); land(w.to, w.then, true); return true; }
  // ---- fx events: { type, x, y, t (counts down), life }. Drawn on one canvas over the scene. ----
  function fx(type, x, y, life) { if (calm()) return; L.fx.push({ type: type, x: x, y: y, t: life, life: life }); if (L.fx.length > 24) L.fx.shift(); kick(); }
  var DRAW = {
    land: function (x, f, p) {   // a ring of 8 stitches opens and fades
      var r = 18 + 22 * p, a = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
      x.globalAlpha = Math.max(0, a); x.strokeStyle = '#b8860b'; x.lineWidth = 2.5; x.lineCap = 'round';
      for (var k = 0; k < 8; k++) { var an = k * TAU / 8; x.beginPath(); x.moveTo(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r); x.lineTo(f.x + Math.cos(an) * (r + 6), f.y + Math.sin(an) * (r + 6)); x.stroke(); }
    },
    gate: function (x, f, p) {   // gold sparks fly out of the gate, and a soft plum ring
      var a = p < 0.1 ? p / 0.1 : 1 - (p - 0.1) / 0.9;
      x.globalAlpha = Math.max(0, a) * 0.5; x.strokeStyle = '#8a4fb8'; x.lineWidth = 3; x.beginPath(); x.arc(f.x, f.y, 14 + 40 * p, 0, TAU); x.stroke();
      x.globalAlpha = Math.max(0, a); x.fillStyle = '#e8b830'; x.strokeStyle = '#7a5a12'; x.lineWidth = 1;
      for (var k = 0; k < 10; k++) { var an = k * TAU / 10 + 0.3, d = 10 + 46 * Math.sqrt(p), s = 3.4 * (1 - p) + 1; x.beginPath(); x.arc(f.x + Math.cos(an) * d, f.y + Math.sin(an) * d - 20 * p * (1 - p), s, 0, TAU); x.fill(); x.stroke(); }
    }
  };
  function drawFx() {
    var c = L.fxc, x = c.getContext('2d'), d = dpr();
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height); x.setTransform(d, 0, 0, d, 0, 0);
    L.fx.forEach(function (f) { x.save(); DRAW[f.type](x, f, 1 - f.t / f.life); x.restore(); });
  }
  // ---- ambient bits: DOM sprites moved by transform (cheap on old phones) ----
  function mountAmb() {
    L.amb = [];
    (MA.AMB[L.R.wi] || []).forEach(function (a) {
      for (var k = 0; k < a.n; k++) {
        var el = document.createElement('div'); el.className = 'amb'; el.setAttribute('aria-hidden', 'true');
        if (a.thread) { var th = document.createElement('i'); th.className = 'amb-th'; th.style.height = a.thread + 'px'; el.appendChild(th); }
        (function (kk) { el.appendChild(sprite(a.s, a.s, function (x) { a.draw(x, a.s, kk); })); })(k);
        L.ambEl.appendChild(el); L.amb.push({ a: a, k: k, el: el });
      }
    });
    moveAmb(0);
  }
  function moveAmb(T) {
    var R = L.R;
    L.amb.forEach(function (b) {
      var q = b.a.at(T, b.k, R.W, R.H, R), s = b.a.s;
      if (b.a.pivot === 'top') b.el.style.transform = 'translate(' + (q[0] - s / 2).toFixed(1) + 'px,' + (q[1] - b.a.thread).toFixed(1) + 'px) rotate(' + q[2].toFixed(3) + 'rad)';
      else b.el.style.transform = 'translate(' + (q[0] - s / 2).toFixed(1) + 'px,' + (q[1] - s / 2).toFixed(1) + 'px) rotate(' + q[2].toFixed(3) + 'rad)';
      b.el.style.opacity = q[3];
    });
  }
  // ---- the loop ----
  function live() { return L.el && L.el.isConnected && !document.hidden && L.seen && L.el.offsetParent !== null; }
  function want() { return !!L.walk || L.fx.length > 0 || (!calm() && L.amb.length > 0); }
  function kick() { if (!L.raf && live() && want()) { L.last = 0; L.raf = requestAnimationFrame(tick); } }
  function tick(now) {
    L.raf = 0; if (!live()) return;
    var dt = L.last ? Math.min(1 / 30, (now - L.last) / 1000) : 1 / 60; L.last = now; L.T += dt; L.frames++;
    var w = L.walk;
    if (w) {
      w.t += dt; var k = Math.min(1, w.t / w.dur); w.d = w.len * ease(k);
      var p = walkAt(w, w.d); place(p[0], p[1], p[2]);
      if (k >= 1) { L.walk = null; standAt(w.to); land(w.to, w.then); }
    }
    if (L.fx.length) { L.fx.forEach(function (f) { f.t -= dt; }); L.fx = L.fx.filter(function (f) { return f.t > 0; }); drawFx(); }
    if (!calm() && L.frames % 2 === 0) moveAmb(L.T);   // ambient at 30 frames a second
    if (want()) L.raf = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
  // el = the world's .track; R = its road (map-path.js); o = { here: node index, reduced(), calm() }
  function mount(el, R, o) {
    unmount(); L.el = el; L.R = R; L.o = o || {}; L.fx = []; L.walk = null; L.frames = 0; L.seen = true;
    L.ambEl = document.createElement('div'); L.ambEl.className = 'ambs'; L.ambEl.setAttribute('aria-hidden', 'true'); el.appendChild(L.ambEl);
    L.fxc = sprite(R.W, R.H); L.fxc.className = 'mapfx'; L.fxc.setAttribute('aria-hidden', 'true'); el.appendChild(L.fxc);
    L.pipEl = document.createElement('div'); L.pipEl.className = 'pip'; L.pipEl.setAttribute('aria-hidden', 'true');
    L.pip = sprite(PIP, Math.ceil(PIP * 1.15)); L.pipEl.appendChild(L.pip); el.appendChild(L.pipEl); drawPip();
    mountAmb(); standAt(o && o.here != null ? o.here : 0);
    if (root.IntersectionObserver) { L.obs = new IntersectionObserver(function (es) { L.seen = es[es.length - 1].isIntersecting; kick(); }); L.obs.observe(el); }
    kick();
  }
  function unmount() { if (L.raf) cancelAnimationFrame(L.raf); L.raf = 0; if (L.obs) L.obs.disconnect(); L.obs = null; L.el = null; L.walk = null; L.amb = []; L.fx = []; }
  root.PipSwapMapLive = {
    mount: mount, unmount: unmount, go: go, finish: finish, fx: fx, kick: kick,
    get here() { return L.here; }, get walking() { return !!L.walk; }, get target() { return L.walk ? L.walk.to : -1; },
    get animating() { return !!L.raf; }, get frames() { return L.frames; }, get fxCount() { return L.fx.length; },
    test: function () { return { here: L.here, walking: !!L.walk, to: L.walk ? L.walk.to : -1, pos: L.pos, face: L.face, dur: L.walk ? L.walk.dur : 0, amb: L.amb.length, frames: L.frames, raf: !!L.raf }; }
  };
})(window);
