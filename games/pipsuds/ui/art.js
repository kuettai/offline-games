// Pip Suds art: bubble sprites (colour + a white mark, so colour is never the only cue), the tiled bath wall,
// the sponge bar, the soap pump and the rubber duck. Drawing only; reads no rules. Light mode only.
(function (root) {
  'use strict';
  var A = {};
  A.COLS = ['#e2574c', '#f39c34', '#3fa860', '#3d8fe0', '#9a63d1', '#ec6fa8'];
  A.NAMES = ['red', 'orange', 'green', 'blue', 'purple', 'pink'];
  A.MARKS = ['dot', 'ring', 'triangle', 'square', 'star', 'heart'];
  A.TILE = '#e7f2f5'; A.GROUT = '#d3e5ea'; A.SPONGE = '#f4cf55'; A.SPONGE_DK = '#d9a92c'; A.LINE = '#e2574c';

  function mark(g, k, x, y, r) {
    var s = r * 0.42;
    g.fillStyle = 'rgba(255,255,255,.92)'; g.strokeStyle = 'rgba(255,255,255,.92)';
    g.beginPath();
    if (k === 0) { g.arc(x, y, s * 0.55, 0, 7); g.fill(); return; }
    if (k === 1) { g.lineWidth = r * 0.15; g.arc(x, y, s * 0.6, 0, 7); g.stroke(); return; }
    if (k === 2) { g.moveTo(x, y - s); g.lineTo(x + s * 0.9, y + s * 0.62); g.lineTo(x - s * 0.9, y + s * 0.62); g.closePath(); g.fill(); return; }
    if (k === 3) { g.rect(x - s * 0.62, y - s * 0.62, s * 1.24, s * 1.24); g.fill(); return; }
    if (k === 4) {
      for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s * 0.42 : s; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q); }
      g.closePath(); g.fill(); return;
    }
    g.moveTo(x, y + s * 0.8);
    g.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.5, y - s * 1.1, x, y - s * 0.35);
    g.bezierCurveTo(x + s * 0.5, y - s * 1.1, x + s * 1.4, y - s * 0.1, x, y + s * 0.8);
    g.fill();
  }
  // One bubble at (x, y), radius r, on a 2D context.
  A.bubble = function (g, k, x, y, r) {
    g.fillStyle = A.COLS[k] || '#999';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.16)'; g.lineWidth = Math.max(1, r * 0.09);
    g.beginPath(); g.arc(x, y, r - g.lineWidth / 2, 0, 7); g.stroke();
    mark(g, k, x, y + r * 0.08, r);
    g.save(); g.translate(x - r * 0.38, y - r * 0.42); g.rotate(-0.6);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(0, 0, r * 0.3, r * 0.18, 0, 0, 7); g.fill();
    g.restore();
  };
  // Sprites: one small canvas a colour at radius r (CSS px) and dpr, drawn with drawImage each frame.
  A.sprites = function (r, dpr) {
    var out = [], size = Math.ceil((r * 2 + 4) * dpr);
    for (var k = 0; k < A.COLS.length; k++) {
      var c = document.createElement('canvas');
      c.width = c.height = size;
      var g = c.getContext('2d');
      g.scale(dpr, dpr);
      A.bubble(g, k, r + 2, r + 2, r);
      out.push({ cv: c, half: r + 2 });
    }
    return out;
  };
  A.blit = function (g, spr, k, x, y, scale) {
    var s = spr[k];
    if (!s) return;
    var h = s.half * (scale || 1);
    g.drawImage(s.cv, x - h, y - h, h * 2, h * 2);
  };

  // The wall: tiles and grout, a towel hook and a few suds. u = CSS px per board unit.
  A.wall = function (g, w, h, u) {
    g.fillStyle = A.TILE; g.fillRect(-4, -4, w + 8, h + 8);
    var t = u * 2.2;
    g.strokeStyle = A.GROUT; g.lineWidth = 1;
    g.beginPath();
    for (var x = t / 2; x < w; x += t) { g.moveTo(x, 0); g.lineTo(x, h); }
    for (var y = t / 2; y < h; y += t) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, w, h);
  };
  // The sponge bar: from the top down to y (its lower edge). Holes are fixed by index so they do not flicker.
  A.sponge = function (g, w, y, u) {
    g.fillStyle = A.SPONGE; g.fillRect(0, 0, w, y);
    g.fillStyle = A.SPONGE_DK;
    var rows = Math.max(1, Math.floor(y / (u * 0.9)));
    for (var j = 0; j < rows; j++) for (var i = 0; i < 14; i++) {
      var hx = u * 0.7 + i * u * 1.15 + (j % 2) * u * 0.5, hy = y - u * 0.45 - j * u * 0.9 + ((i * 7 + j * 3) % 3) * u * 0.1;
      if (hy > 0) { g.beginPath(); g.arc(hx, hy, u * (0.1 + ((i + j) % 3) * 0.03), 0, 7); g.fill(); }
    }
    g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y - 2, w, 2);
  };
  A.line = function (g, w, y) {
    g.save(); g.strokeStyle = A.LINE; g.globalAlpha = 0.45; g.lineWidth = 1.5; g.setLineDash([6, 5]);
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); g.restore();
  };
  A.pump = function (g, x, y, u, h) {
    g.fillStyle = '#cfe6ee'; g.strokeStyle = '#8fb9c7'; g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x - u * 1.5, h); g.quadraticCurveTo(x - u * 1.6, y + u * 0.6, x - u * 1.05, y + u * 0.2);
    g.lineTo(x + u * 1.05, y + u * 0.2); g.quadraticCurveTo(x + u * 1.6, y + u * 0.6, x + u * 1.5, h);
    g.closePath(); g.fill(); g.stroke();
  };
  A.duck = function (g, x, y, u, bob) {
    y += bob || 0;
    g.fillStyle = '#f7cf3d';
    g.beginPath(); g.ellipse(x, y, u * 1.2, u * 0.72, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(x + u * 0.55, y - u * 0.82, u * 0.56, 0, 7); g.fill();
    g.fillStyle = '#f08a2a';
    g.beginPath(); g.moveTo(x + u * 1.02, y - u * 0.88); g.lineTo(x + u * 1.5, y - u * 0.76); g.lineTo(x + u * 1.02, y - u * 0.62); g.fill();
    g.fillStyle = '#24353d'; g.beginPath(); g.arc(x + u * 0.72, y - u * 0.96, u * 0.08, 0, 7); g.fill();
    g.strokeStyle = '#e0b52a'; g.lineWidth = 1.2; g.beginPath(); g.arc(x - u * 0.2, y - u * 0.05, u * 0.5, 0.2, 2.2); g.stroke();
  };
  A.suds = function (g, x, y, u, T) {
    g.strokeStyle = '#b8d4de'; g.fillStyle = '#fff'; g.lineWidth = 1;
    for (var k = 0; k < 4; k++) {
      var yy = y - u * ((k % 2) * 0.8) - Math.sin((T || 0) * 1.3 + k) * u * 0.12;
      g.beginPath(); g.arc(x - k * u * 0.7, yy, u * (0.2 + k * 0.06), 0, 7); g.fill(); g.stroke();
    }
  };

  root.SudsArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
