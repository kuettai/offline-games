// Pip Bricks drawings (our own art, drawn in code; light mode only). Reads a world, never changes it.
// PipBricksArt.draw(g, s, o): g is already scaled to board units (320 x 480); o = { T: seconds, calm }.
(function (root) {
  'use strict';
  var A = {};
  var W = 320, H = 480;
  var INK = '#3b3542';
  // Toy-block colours, one a row (top to bottom), with a lighter top and a darker edge.
  var COLS = [
    { f: '#f28b82', t: '#f9b9b2', d: '#c9645c' },
    { f: '#f6b26b', t: '#fad29e', d: '#cc8a45' },
    { f: '#f7d56a', t: '#fbe7a4', d: '#c9a940' },
    { f: '#93d48f', t: '#bfe6bc', d: '#66a862' },
    { f: '#8ec5ef', t: '#bcdcf5', d: '#5f99c6' },
    { f: '#c3a6ef', t: '#dccbf6', d: '#9579c6' }
  ];
  A.COLS = COLS;
  var POWER = {
    wide: { c: '#f6b26b', label: 'Wide' }, multi: { c: '#8ec5ef', label: 'Triple' }, slow: { c: '#93d48f', label: 'Slow' },
    "catch": { c: '#c3a6ef', label: 'Catch' }, fire: { c: '#f28b82', label: 'Fire' }, life: { c: '#f7a1c4', label: 'Life' }
  };
  A.POWER = POWER;

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  A.rr = rr;

  // ---- the sky: painted once per canvas size into a cached sprite ----
  var sky = null, skyKey = '';
  function paintSky(scale) {
    var c = (typeof document !== 'undefined') ? document.createElement('canvas') : null;
    if (!c) return null;
    c.width = Math.ceil(W * scale); c.height = Math.ceil(H * scale);
    var g = c.getContext('2d');
    g.scale(scale, scale);
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#d8eefa'); gr.addColorStop(0.65, '#eef7fb'); gr.addColorStop(1, '#fbf3e4');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // clouds
    g.fillStyle = 'rgba(255,255,255,0.85)';
    [[52, 250, 1], [250, 300, 0.8], [150, 360, 0.65], [280, 200, 0.55]].forEach(function (k) {
      var x = k[0], y = k[1], s = k[2];
      g.beginPath();
      g.arc(x, y, 16 * s, 0, 7); g.arc(x + 18 * s, y - 8 * s, 18 * s, 0, 7); g.arc(x + 38 * s, y, 15 * s, 0, 7);
      g.rect(x, y - 2 * s, 38 * s, 15 * s);
      g.fill();
    });
    // paper stars
    g.fillStyle = '#f7d56a'; g.strokeStyle = 'rgba(59,53,66,0.35)'; g.lineWidth = 0.8;
    [[24, 210, 4], [300, 250, 3], [200, 230, 2.5], [90, 330, 2.5], [300, 380, 3]].forEach(function (k) {
      star(g, k[0], k[1], k[2]); g.fill(); g.stroke();
    });
    // the shelf the bat slides on
    g.fillStyle = '#e9d5b5'; g.fillRect(0, H - 22, W, 22);
    g.fillStyle = '#d8bd94'; g.fillRect(0, H - 22, W, 3);
    g.strokeStyle = 'rgba(59,53,66,0.18)'; g.lineWidth = 1;
    for (var x = 18; x < W; x += 46) { g.beginPath(); g.moveTo(x, H - 15); g.lineTo(x + 20, H - 15); g.stroke(); }
    return c;
  }
  function star(g, x, y, r) {
    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * 0.45 : r;
      g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    g.closePath();
  }
  A.star = star;
  A.sky = function (g, scale) {
    var key = String(scale);
    if (key !== skyKey) { sky = paintSky(scale); skyKey = key; }
    if (sky) g.drawImage(sky, -4, -4, W + 8, H + 8);
    else { g.fillStyle = '#eef7fb'; g.fillRect(-4, -4, W + 8, H + 8); }
  };

  // ---- one brick ----
  A.brick = function (g, b, dy) {
    var x = b.x, y = b.y + (dy || 0), w = b.w, h = b.h;
    if (b.kind === 's') {
      rr(g, x, y, w, h, 3); g.fillStyle = '#b9bec7'; g.fill();
      g.fillStyle = '#d7dbe1'; g.fillRect(x + 2, y + 2, w - 4, 3);
      g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke();
      g.fillStyle = '#7c828d';
      g.beginPath(); g.arc(x + 5, y + h / 2 + 1, 1.4, 0, 7); g.arc(x + w - 5, y + h / 2 + 1, 1.4, 0, 7); g.fill();
      return;
    }
    var c = COLS[b.c % COLS.length];
    rr(g, x, y, w, h, 3); g.fillStyle = c.f; g.fill();
    g.fillStyle = c.t; rr(g, x + 2, y + 1.5, w - 4, 4, 2); g.fill();
    g.fillStyle = c.d; g.fillRect(x + 2, y + h - 3, w - 4, 1.6);
    rr(g, x, y, w, h, 3); g.lineWidth = 1.1; g.strokeStyle = INK; g.stroke();
    if (b.kind === 'g') {
      // a gift: a ribbon and a bow
      g.fillStyle = '#e0475b'; g.fillRect(x + w / 2 - 1.6, y + 0.6, 3.2, h - 1.2);
      g.beginPath(); g.ellipse(x + w / 2 - 3.5, y + 2.5, 3.2, 2, -0.4, 0, 7); g.ellipse(x + w / 2 + 3.5, y + 2.5, 3.2, 2, 0.4, 0, 7);
      g.fill(); g.lineWidth = 0.7; g.stroke();
    }
    if (b.max > 1) {
      // dice pips: one a hit left
      g.fillStyle = '#fff'; g.strokeStyle = INK; g.lineWidth = 0.7;
      var n = b.hp, gap = 6, x0 = x + w / 2 - (n - 1) * gap / 2;
      for (var i = 0; i < n; i++) { g.beginPath(); g.arc(x0 + i * gap, y + h / 2 + 0.6, 1.9, 0, 7); g.fill(); g.stroke(); }
      if (b.hp < b.max) {
        g.strokeStyle = 'rgba(59,53,66,0.65)'; g.lineWidth = 0.8;
        g.beginPath(); g.moveTo(x + 4, y + 2); g.lineTo(x + 8, y + 7); g.lineTo(x + 6, y + h - 2);
        if (b.max - b.hp > 1) { g.moveTo(x + w - 4, y + h - 2); g.lineTo(x + w - 9, y + 6); g.lineTo(x + w - 6, y + 2); }
        g.stroke();
      }
    }
  };

  // ---- the bat: a wooden toy bat; glows when wide, a green strip when it catches ----
  A.bat = function (g, s, T) {
    var p = s.pad, E = root.PipBricks, y = E.PAD_Y, h = E.PAD_H, x = p.x - p.w / 2;
    g.fillStyle = 'rgba(59,53,66,0.15)'; rr(g, x + 2, y + 4, p.w, h, 5); g.fill();
    rr(g, x, y, p.w, h, 5); g.fillStyle = '#c98a4b'; g.fill();
    g.fillStyle = '#e0aa70'; rr(g, x + 3, y + 1.5, p.w - 6, 3.2, 1.6); g.fill();
    g.strokeStyle = 'rgba(90,52,20,0.35)'; g.lineWidth = 0.7;
    g.beginPath(); g.moveTo(x + 8, y + 7); g.quadraticCurveTo(x + p.w / 2, y + 5.5, x + p.w - 8, y + 7.5); g.stroke();
    if (s.timers["catch"] > 0) { g.fillStyle = '#7bc47a'; rr(g, x + 4, y - 2, p.w - 8, 3, 1.5); g.fill(); }
    rr(g, x, y, p.w, h, 5); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
    if (s.timers.wide > 0 && s.timers.wide < 3 && Math.floor(T * 6) % 2) {
      g.strokeStyle = '#f6b26b'; g.lineWidth = 2; rr(g, x - 2, y - 2, p.w + 4, h + 4, 6); g.stroke();
    }
  };

  // ---- Pip, the ball: a cream ball whose eyes look where it flies ----
  A.ball = function (g, b, s, T) {
    var fire = s.timers.fire > 0;
    if (fire) {
      g.fillStyle = 'rgba(246,140,80,0.35)'; g.beginPath(); g.arc(b.x, b.y, b.r + 4 + Math.sin(T * 20) * 0.8, 0, 7); g.fill();
    }
    g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7);
    g.fillStyle = fire ? '#ffd2a8' : '#fff7e0'; g.fill();
    g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
    var sp = Math.hypot(b.vx, b.vy) || 1, ex = b.held ? 0 : b.vx / sp, ey = b.held ? -1 : b.vy / sp;
    g.fillStyle = INK;
    var px = -ey, py = ex;   // across the flight line
    g.beginPath();
    g.arc(b.x + ex * 1.8 + px * 2, b.y + ey * 1.8 + py * 2, 1.1, 0, 7);
    g.arc(b.x + ex * 1.8 - px * 2, b.y + ey * 1.8 - py * 2, 1.1, 0, 7);
    g.fill();
  };

  // ---- a falling power-up: a round token with its mark ----
  A.drop = function (g, d, T) {
    var P = POWER[d.k], r = root.PipBricks.DROP_R, wob = Math.sin(T * 6 + d.x) * 1.2;
    g.save(); g.translate(d.x, d.y); g.rotate(wob * 0.08);
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = P.c; g.fill(); g.lineWidth = 1.2; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(0, 0, r - 2.6, 0, 7); g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1; g.stroke();
    A.mark(g, d.k, 0, 0, 1);
    g.restore();
  };
  // A power's mark at (x, y), size 1 = about 10 units across.
  A.mark = function (g, k, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s);
    g.strokeStyle = INK; g.fillStyle = INK; g.lineWidth = 1.5; g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath();
    if (k === 'wide') { g.moveTo(-5, 0); g.lineTo(5, 0); g.moveTo(-3, -2.5); g.lineTo(-5, 0); g.lineTo(-3, 2.5); g.moveTo(3, -2.5); g.lineTo(5, 0); g.lineTo(3, 2.5); g.stroke(); }
    else if (k === 'multi') { g.arc(-3.5, 1.5, 1.8, 0, 7); g.moveTo(5.3, 1.5); g.arc(3.5, 1.5, 1.8, 0, 7); g.moveTo(1.8, -2.5); g.arc(0, -2.5, 1.8, 0, 7); g.fill(); }
    else if (k === 'slow') { g.arc(0, 0, 4.2, 0, 7); g.moveTo(0, -2.5); g.lineTo(0, 0); g.lineTo(2, 1.2); g.stroke(); }
    else if (k === 'catch') { g.moveTo(-4, -3); g.lineTo(-4, 1); g.quadraticCurveTo(0, 5, 4, 1); g.lineTo(4, -3); g.stroke(); }
    else if (k === 'fire') { g.moveTo(0, -5); g.quadraticCurveTo(4.5, -0.5, 3, 2.5); g.quadraticCurveTo(0, 6, -3, 2.5); g.quadraticCurveTo(-4.5, -0.5, 0, -5); g.fill(); }
    else if (k === 'life') { g.moveTo(0, 4); g.bezierCurveTo(-6, -0.5, -3, -5.5, 0, -2); g.bezierCurveTo(3, -5.5, 6, -0.5, 0, 4); g.fill(); }
    g.restore();
  };

  // Rising mode: the red line a brick must not reach.
  A.danger = function (g, s) {
    var y = root.PipBricks.DANGER_Y, near = root.PipBricks.lowest(s) > y - 2 * root.PipBricks.CELL_H;
    g.save(); g.setLineDash([6, 5]); g.lineWidth = near ? 2 : 1.3;
    g.strokeStyle = near ? '#d8434f' : 'rgba(216,67,79,0.55)';
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); g.restore();
  };

  // Aim guide while a ball waits on the bat: dots where it will go.
  A.aim = function (g, s) {
    var E = root.PipBricks, b = s.balls.filter(function (q) { return q.held; })[0];
    if (!b) return;
    var t = { x: b.x, y: b.y, vx: 0, vy: 0 };
    E.batBounce(t, s.pad.x, s.pad.w, 1);
    g.fillStyle = 'rgba(59,53,66,0.35)';
    for (var i = 1; i <= 5; i++) { g.beginPath(); g.arc(b.x + t.vx * i * 13, b.y + t.vy * i * 13, 1.6, 0, 7); g.fill(); }
  };

  // The whole board, back to front. o.riseDy: how far bricks are still sliding in (board units, eased by the page).
  A.draw = function (g, s, o) {
    o = o || {};
    var T = o.T || 0;
    A.sky(g, o.scale || 1);
    if (s.mode === 'rise') A.danger(g, s);
    var dy = -(o.riseDy || 0);
    for (var i = 0; i < s.bricks.length; i++) A.brick(g, s.bricks[i], dy);
    s.drops.forEach(function (d) { A.drop(g, d, T); });
    A.aim(g, s);
    A.bat(g, s, T);
    s.balls.forEach(function (b) { A.ball(g, b, s, T); });
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.PipBricksArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
