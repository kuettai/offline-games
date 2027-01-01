// RPG UI: Knot effects on their own small canvas over the fight stage (Ribbon page only; ui/fight-fx.js calls these
// on Knot events). cut: a few rope bits spark off the Knot badge in the kind's colour. undo: the foe goes Undone, a
// ring and a burst of rope bits fly out and fall, with a short stage shake. reveal: a ring on a weak icon that just
// turned up. Time-based, one rAF loop that sleeps when nothing moves; reduced motion: undo and reveal draw one still
// frame, no shake, no flight. Words for screen readers go through the battle log (aria-live), not here.
(function (root) {
  'use strict';
  var ui = root.RPGUI, doc = root.document;
  var fx = [], raf = 0, cv = null, g = null, W = 0, H = 0, stage = null, N = '#1f1c4d', ROPE = '#c8873f';
  function now() { return root.performance ? root.performance.now() : Date.now(); }
  function calm() { return ui.calm ? ui.calm() : false; }
  function eo(p) { return 1 - Math.pow(1 - p, 3); }
  function attach() {
    var st = doc.getElementById('fg-stage');
    if (!st) return false;
    if (st !== stage || !cv || !st.contains(cv)) {
      stage = st;
      cv = doc.createElement('canvas'); cv.className = 'fg-kcv'; cv.setAttribute('aria-hidden', 'true');
      st.appendChild(cv);
    }
    var r = st.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    g = cv.getContext('2d');
    if (g) g.setTransform(d, 0, 0, d, 0, 0);
    return !!g;
  }
  function at(el) {
    var r = el.getBoundingClientRect(), R = stage.getBoundingClientRect();
    return [r.left - R.left + r.width / 2, r.top - R.top + r.height / 2];
  }
  // stable noise: no Math.random per frame
  function rnd(i) { var x = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }
  function add(type, el, life, o) {
    if (!el || !attach()) return;
    o = o || {};
    var p = at(el);
    o.type = type; o.x = p[0]; o.y = p[1]; o.t0 = now(); o.life = life; o.seed = fx.length + o.t0 % 97;
    o.still = calm();
    fx.push(o); if (fx.length > 24) fx.shift();
    if (!raf) raf = root.requestAnimationFrame(frame);
  }
  function frame() {
    raf = 0;
    if (!g) return;
    var t = now();
    g.clearRect(-4, -4, W + 8, H + 8);
    fx = fx.filter(function (f) { return t < f.t0 + f.life; });
    fx.forEach(function (f) { var p = f.still ? 0.35 : Math.min(1, (t - f.t0) / f.life); g.save(); DRAW[f.type](f, p); g.restore(); });
    if (fx.length) raf = root.requestAnimationFrame(frame);
  }
  function bit(x, y, a, len, col) {   // one rope bit: a short thick stroke with a navy edge
    var dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    g.lineCap = 'round';
    g.lineWidth = 6; g.strokeStyle = N; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
    g.lineWidth = 3.2; g.strokeStyle = col; g.beginPath(); g.moveTo(x - dx, y - dy); g.lineTo(x + dx, y + dy); g.stroke();
  }
  var DRAW = {
    cut: function (f, p) {
      g.globalAlpha = 1 - p;
      for (var i = 0; i < 4; i++) {
        var a = -Math.PI / 2 + (rnd(f.seed + i) - 0.5) * 2.2, d = 6 + 26 * eo(p);
        bit(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + 30 * p * p, a + p * 3, 4, f.col || ROPE);
      }
    },
    undo: function (f, p) {
      // a ring that opens, then rope bits that fly out and fall
      var r = 10 + 46 * eo(p);
      g.globalAlpha = Math.max(0, 1 - p * 1.3);
      g.lineWidth = 7; g.strokeStyle = N; g.beginPath(); g.arc(f.x, f.y, r, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 4; g.strokeStyle = '#ff4d6d'; g.beginPath(); g.arc(f.x, f.y, r, 0, Math.PI * 2); g.stroke();
      g.globalAlpha = 1 - Math.max(0, (p - 0.6) / 0.4);
      for (var i = 0; i < 10; i++) {
        var a = (i / 10) * Math.PI * 2 + rnd(f.seed + i), v = 40 + 30 * rnd(f.seed + i + 20), d = v * eo(p);
        bit(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + 60 * p * p, a + p * 5 * (i % 2 ? 1 : -1), 6, ROPE);
      }
    },
    reveal: function (f, p) {
      g.globalAlpha = 1 - p;
      g.lineWidth = 3; g.strokeStyle = N; g.beginPath(); g.arc(f.x, f.y, 6 + 14 * eo(p), 0, Math.PI * 2); g.stroke();
    }
  };
  function shake() {
    if (calm() || !stage) return;
    stage.classList.remove('fg-shake'); void stage.offsetWidth; stage.classList.add('fg-shake');
    setTimeout(function () { if (stage) stage.classList.remove('fg-shake'); }, 320);
  }
  ui.fknots = {
    cut: function (el, col) { if (!calm()) add('cut', el, 420, { col: col }); },
    undo: function (el) { add('undo', el, calm() ? 700 : 820); shake(); },
    reveal: function (el) { add('reveal', el, calm() ? 500 : 420); },
    reset: function () { fx = []; if (g) g.clearRect(-4, -4, W + 8, H + 8); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
