// Pip Knights24 screens (K6): fight effects (canvas-game-fx pattern). One frame loop for the whole fight screen: it
// draws the foe stage (a hook from fight5.js) and the fx canvas laid over the field. The screen pushes fx events from
// the engine's event list; this file only draws them. Calm (K24UI.calm()): no shake, no flying fx; damage numbers land
// at once and stay still for their life.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var X = K24UI.fight5Fx = K24UI.fight5Fx || {};
  var MAX = 48;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function out(p) { p = clamp(p, 0, 1); return 1 - (1 - p) * (1 - p) * (1 - p); }
  function burst(age, rise, fall) { if (age < 0) return 0; if (age < rise) { var u = age / rise; return u * u * (3 - 2 * u); } var d = (age - rise) / fall; return d >= 1 ? 0 : 1 - d * d * (3 - 2 * d); }
  X.STILL_OK = { num: true };   // the only fx kept under calm

  // X.create(canvas, opts) -> { push, kick, size, shake, clear, stop }. opts.frame(dt, T) draws the stage; true = still moving.
  X.create = function (cv, opts) {
    var fx = [], on = false, last = 0, T = 0, dpr = 1, W = 0, H = 0, sh = { a: 0, t: 0, life: 1 }, dead = false;
    var C = (K24UI.fight5Art && K24UI.fight5Art.C) || {};
    var g = cv.getContext ? cv.getContext('2d') : null;
    function calm() { return K24UI.calm ? K24UI.calm() : false; }
    function frame(t) {
      if (dead) return;
      var dt = last ? Math.min(1 / 30, (t - last) / 1000) : 1 / 60; last = t; T += dt;
      if (root.document && root.document.hidden) { on = false; last = 0; return; }
      for (var i = fx.length - 1; i >= 0; i--) { var f = fx[i]; if (f.delay > 0) { f.delay -= dt; continue; } f.t -= dt; if (f.t <= 0) fx.splice(i, 1); }
      var moving = opts && opts.frame ? opts.frame(dt, T) : false;
      if (g) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W + 2, H + 2);
        if (sh.t > 0 && !calm()) { sh.t -= dt; var k = clamp(sh.t / sh.life, 0, 1) * sh.a; g.translate(Math.sin(T * 91) * k, Math.cos(T * 73) * k); }
        for (var j = 0; j < fx.length; j++) { var e = fx[j]; if (e.delay > 0) continue; g.save(); (DRAW[e.type] || function () {})(g, e, 1 - e.t / e.life, calm()); g.restore(); }
      }
      if (moving || fx.length || sh.t > 0) root.requestAnimationFrame(frame); else { on = false; last = 0; }
    }
    var api = {
      push: function (type, x, y, life, o) {
        if (calm() && !X.STILL_OK[type]) return null;
        var f = o || {}; f.type = type; f.x = x; f.y = y; f.life = life; f.t = life; f.delay = calm() ? 0 : f.delay || 0;
        fx.push(f); if (fx.length > MAX) fx.shift(); api.kick(); return f;
      },
      kick: function () { if (!on && !dead && root.requestAnimationFrame) { on = true; last = 0; root.requestAnimationFrame(frame); } },
      size: function (w, h) { if (w === W && h === H) return; W = w; H = h; dpr = K24UI.fight5Art.fit(cv, w, h); },
      shake: function (a, s) { if (calm()) return; sh.a = Math.min(3, a); sh.t = s; sh.life = s; api.kick(); },
      clear: function () { fx.length = 0; },
      count: function () { return fx.length; },
      stop: function () { dead = true; fx.length = 0; }
    };
    // ---------- recipes (p = 0..1 over the event's life) ----------
    var DRAW = {
      spark: function (g, f, p) {   // clash of steel: star lines + a hot core with an ink outline (reads on paper)
        var n = f.n || 8, r = 6 + 36 * out(p);
        g.globalAlpha = 1 - p; g.lineCap = 'round';
        for (var i = 0; i < n; i++) {
          var ang = i / n * Math.PI * 2 + (i * 0.37 % 0.5), l = r * (0.6 + ((i * 7) % 5) / 8);
          g.strokeStyle = i % 3 ? (f.col || C.red) : C.ink; g.lineWidth = 3 * (1 - p) + 1;
          g.beginPath(); g.moveTo(f.x + Math.cos(ang) * l * 0.35, f.y + Math.sin(ang) * l * 0.35); g.lineTo(f.x + Math.cos(ang) * l, f.y + Math.sin(ang) * l); g.stroke();
        }
        var c = 13 * burst(p * f.life, 0.05, 0.25);
        if (c > 0.5) { g.globalAlpha = 1; star(g, f.x, f.y, c, c * 0.4, 4); g.fillStyle = C.white; g.fill(); g.lineWidth = 2; g.strokeStyle = C.ink; g.stroke(); }
      },
      slash: function (g, f, p) {   // a curved cut line
        var a = burst(p * f.life, 0.04, 0.22); if (a <= 0) return;
        g.globalAlpha = a; g.strokeStyle = C.ink; g.lineCap = 'round'; g.lineWidth = 5;
        g.beginPath(); g.arc(f.x, f.y, f.r || 24, f.a0 || -2.2, (f.a0 || -2.2) + 1.8 * out(Math.min(1, p * 3))); g.stroke();
        g.strokeStyle = C.white; g.lineWidth = 2; g.stroke();
      },
      num: function (g, f, p, still) {   // the damage / heal number; calm: lands at once, no rise
        var y = still ? f.y - 20 : f.y - 30 * out(p), s = still ? 1 : 1 + 0.3 * burst(p * f.life, 0.06, 0.2);
        g.globalAlpha = still ? 1 : p > 0.75 ? (1 - p) / 0.25 : 1;
        g.font = '800 ' + Math.round((f.size || 20) * s) + 'px system-ui, sans-serif'; g.textAlign = 'center';
        g.lineWidth = 4; g.strokeStyle = C.white; g.strokeText(f.text, f.x, y);
        g.fillStyle = f.col || C.red; g.fillText(f.text, f.x, y);
      },
      arrow: function (g, f, p) {   // a lobbed arrow from (x, y) to (tx, ty): Long reach
        var q = clamp(p * 1.25, 0, 1); if (p > 0.8) return;
        var x = f.x + (f.tx - f.x) * q, y = f.y + (f.ty - f.y) * q - Math.sin(q * Math.PI) * 40;
        var q2 = Math.min(1, q + 0.03), x2 = f.x + (f.tx - f.x) * q2, y2 = f.y + (f.ty - f.y) * q2 - Math.sin(q2 * Math.PI) * 40;
        g.translate(x, y); g.rotate(Math.atan2(y2 - y, x2 - x)); g.strokeStyle = C.ink; g.lineWidth = 1.8;
        g.beginPath(); g.moveTo(-11, 0); g.lineTo(6, 0); g.moveTo(-11, 0); g.lineTo(-14, -3); g.moveTo(-11, 0); g.lineTo(-14, 3); g.stroke();
        g.fillStyle = C.ink; g.beginPath(); g.moveTo(9, 0); g.lineTo(4, -3); g.lineTo(4, 3); g.fill();
      },
      fire: function (g, f, p) {   // embers falling on the target, then a blot
        for (var i = 0; i < 5; i++) {
          var q = clamp(p * 1.6 - i * 0.1, 0, 1), x = f.x + (i - 2) * 9, y = f.y - 64 * (1 - q);
          if (q < 1) { g.globalAlpha = 1; g.fillStyle = i % 2 ? C.red : C.gold; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill(); g.strokeStyle = C.ink; g.lineWidth = 1; g.stroke(); }
        }
        var b = burst(p * f.life - 0.35, 0.06, 0.4);
        if (b > 0) { g.globalAlpha = b * 0.75; g.fillStyle = C.redL; g.beginPath(); g.arc(f.x, f.y, 24 * b, 0, 7); g.fill(); g.strokeStyle = C.red; g.lineWidth = 2; g.stroke(); }
      },
      glow: function (g, f, p) {   // a rising green glow: heals
        for (var i = 0; i < 5; i++) {
          var q = clamp(p * 1.3 - i * 0.08, 0, 1), x = f.x + (i - 2) * 9, y = f.y + 12 - 34 * out(q);
          g.globalAlpha = 1 - q; g.strokeStyle = C.moss; g.lineWidth = 2.5; g.lineCap = 'round';
          g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 4); g.lineTo(x, y + 4); g.stroke();
        }
        g.globalAlpha = burst(p * f.life, 0.08, 0.5) * 0.5; g.strokeStyle = C.mossL; g.lineWidth = 3; g.beginPath(); g.arc(f.x, f.y, 24, 0, 7); g.stroke();
      },
      ring: function (g, f, p) {   // a ring: wards, ink spells, a Unite flash
        g.globalAlpha = (1 - p) * 0.9; g.strokeStyle = f.col || C.ink; g.lineWidth = 3 * (1 - p) + 0.5;
        g.beginPath(); g.arc(f.x, f.y, (f.r0 || 6) + (f.r || 36) * out(p), 0, 7); g.stroke();
      },
      dust: function (g, f, p) {   // a fall
        for (var i = 0; i < 7; i++) {
          var a = (i / 7) * Math.PI - Math.PI, d = 8 + 24 * out(p) * (0.5 + (i % 3) / 3);
          g.globalAlpha = (1 - p) * 0.55; g.fillStyle = i % 2 ? (C.line || '#d4c29c') : (C.sand || '#e8d9b8');
          g.beginPath(); g.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d * 0.4, 4 + 6 * p, 0, 7); g.fill();
        }
      }
    };
    function star(g, x, y, R, r, n) { g.beginPath(); for (var i = 0; i < n * 2; i++) { var a = i / (n * 2) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r : R; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); }
    return api;
  };
  // Which fx a spell gets: embers for fire, a green glow for heals, a ring for the rest.
  X.spellKind = function (el, heal) { return heal ? 'glow' : el === 'fire' ? 'fire' : 'ring'; };
  X.EL_COL = { fire: '#b8392c', wood: '#5f8a3a', ink: '#33506d', water: '#4b6b8c', wind: '#7f9bb8', earth: '#6b4a2e', light: '#d8a43a' };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
