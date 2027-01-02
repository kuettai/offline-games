// Chinese Chess openings: small canvas effects over the board (canvas-game-fx pattern): a ring where a piece lands,
// a spark at the tip of a 'can take' arrow, a soft pulse at the tip of a 'guards' arrow, a tap mark in Try it.
// One requestAnimationFrame loop, time not frames, sleeps when nothing is left. Each effect is a pure function of its
// age. Off with the app's Effects switch and under reduced motion (the marks themselves still show).
(function () {
  'use strict';
  var live = [], raf = 0, last = 0, canvas = null, V = null, T = 0;
  function on() { return !!(window.FX && FX.on() && !FX.reduced()); }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeOut(p) { p = clamp(p); return 1 - Math.pow(1 - p, 3); }
  // a one-shot envelope: up over 80 ms from flat, then a slower fade
  function env(age, life) {
    if (age < 0 || age > life) return 0;
    var up = 0.08, s = function (x) { return x * x * (3 - 2 * x); };
    return age < up ? s(age / up) : 1 - s((age - up) / (life - up));
  }
  function css(n) { return getComputedStyle(canvas).getPropertyValue(n).trim() || '#888'; }
  function fit() {
    var r = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    var g = canvas.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, w, h);
    g.setTransform(w / 90, 0, 0, h / 100, 0, 0);   // draw in the board's 90 x 100 box
    return g;
  }
  function draw(g, f) {
    var age = T - f.t0, p = age / f.life;
    if (age < 0 || age > f.life) return;
    g.save();
    if (f.type === 'land') {
      g.globalAlpha = 0.55 * (1 - p); g.strokeStyle = css('--xo-gold'); g.lineWidth = 1.1;
      g.beginPath(); g.arc(f.x, f.y, 4.6 + 4 * easeOut(p), 0, Math.PI * 2); g.stroke();
    } else if (f.type === 'spark') {
      g.globalAlpha = env(age, f.life); g.strokeStyle = css('--spot'); g.lineWidth = 0.7; g.lineCap = 'round';
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * Math.PI * 2 + 0.4, r1 = 2 + 3 * easeOut(p), r2 = r1 + 1.6 * (1 - p);
        g.beginPath(); g.moveTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.lineTo(f.x + Math.cos(a) * r2, f.y + Math.sin(a) * r2); g.stroke();
      }
    } else if (f.type === 'pulse') {
      g.globalAlpha = 0.35 * env(age, f.life); g.fillStyle = css('--ok');
      g.beginPath(); g.arc(f.x, f.y, 5.6 + 1.4 * p, 0, Math.PI * 2); g.fill();
    } else if (f.type === 'tap') {
      g.globalAlpha = 0.5 * (1 - p); g.strokeStyle = css('--pencil'); g.lineWidth = 0.8;
      g.beginPath(); g.arc(f.x, f.y, 3 + 4 * easeOut(p), 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }
  function frame(ts) {
    raf = 0;
    var dt = Math.min(1 / 30, last ? (ts - last) / 1000 : 0); last = ts; T += dt;
    live = live.filter(function (f) { return T - f.t0 <= f.life; });
    var g = fit();
    live.forEach(function (f) { draw(g, f); });
    if (live.length) raf = requestAnimationFrame(frame); else last = 0;
  }
  // add(view, [{ type, i: cell, delay: ms, life: s }]): start effects on that board.
  function add(view, list) {
    if (!on() || !view || !view.canvas) return;
    if (V !== view) { V = view; canvas = view.canvas; live = []; }
    list.forEach(function (e) { var p = V.xy(e.i); live.push({ type: e.type, x: p[0], y: p[1], t0: T + (e.delay || 0) / 1000, life: e.life || 0.5 }); });
    if (live.length > 48) live = live.slice(-48);
    if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
  }
  function clear() { live = []; if (canvas) fit(); }
  window.XQOFx = { add: add, clear: clear, on: on };
})();
