// Pip Farm art (v1.205.0): canvas drawings only, no state and no rules. The sky (time of day + weather), crows, the mole,
// weeds, the storm cloud and rain, coins, the payout pop, rings, dirt puffs, the tarp and (v1.207.0) the Pip farmer of a chore. Light only.
// g is a 2D context set to CSS pixels. Used by ui/scene.js (the sky) and ui/fx.js (everything that moves).
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  var INK = '#1f1a12', PAPER = '#fbf6e6';
  function rnd(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }   // stable noise
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eo(p) { return 1 - (1 - p) * (1 - p); }

  // The time of day from the phone clock: dawn 5-8, day 8-17, dusk 17-20, night 20-5.
  function band(h) { return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night'; }
  var SKY = {
    dawn: ['#f4c3a6', '#fbe6c6'], day: ['#8fcbea', '#dcf1f6'], dusk: ['#e59d86', '#f7d6a6'], night: ['#56659a', '#a3add2']
  };

  function cloud(g, x, y, s, fill, line) {
    g.fillStyle = fill; g.strokeStyle = line; g.lineWidth = 1.5;
    g.beginPath();
    g.arc(x - s * 0.9, y + s * 0.15, s * 0.55, Math.PI * 0.5, Math.PI * 1.5);
    g.arc(x - s * 0.35, y - s * 0.3, s * 0.6, Math.PI, Math.PI * 1.85);
    g.arc(x + s * 0.4, y - s * 0.2, s * 0.65, Math.PI * 1.2, Math.PI * 1.95);
    g.arc(x + s * 0.95, y + s * 0.15, s * 0.5, Math.PI * 1.5, Math.PI * 0.5);
    g.closePath(); g.fill(); g.stroke();
  }
  function tree(g, x, y, s) {
    g.fillStyle = '#7a5030'; g.fillRect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5);
    g.fillStyle = '#6fa64a'; g.strokeStyle = '#3e6a2a'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(x, y - s * 0.75, s * 0.42, 0, TAU); g.fill(); g.stroke();
  }

  // The sky strip behind the buildings: gradient, sun or moon, the day's weather, two hills, a few trees, the ground.
  function sky(g, w, h, b, wx) {
    var c = SKY[b] || SKY.day, gr = g.createLinearGradient(0, 0, 0, h);
    var wet = wx === 'rain';
    gr.addColorStop(0, wet ? mix(c[0], '#9aa6ae', 0.45) : c[0]); gr.addColorStop(1, wet ? mix(c[1], '#c4cacd', 0.4) : c[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // sun or moon (rain hides the sun)
    if (b === 'night') {
      g.fillStyle = '#fbf3cf'; g.strokeStyle = '#c9b46a'; g.lineWidth = 1.5;
      g.beginPath(); g.arc(w * 0.84, 24, 11, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = c[0]; g.beginPath(); g.arc(w * 0.84 + 6, 20, 10, 0, TAU); g.fill();
      g.fillStyle = '#fbf3cf';
      for (var i = 0; i < 7; i++) { g.beginPath(); g.arc(w * (0.06 + 0.12 * i + rnd(i) * 0.05), 10 + rnd(i + 9) * 34, 1.3, 0, TAU); g.fill(); }
    } else if (!wet) {
      var sx = b === 'dawn' ? w * 0.14 : b === 'dusk' ? w * 0.86 : w * 0.84, sy = b === 'day' ? 24 : h * 0.5;
      g.fillStyle = b === 'day' ? '#ffd54a' : '#ffb35a'; g.strokeStyle = '#d98a1a'; g.lineWidth = 1.5;
      if (wx === 'sun' && b === 'day') {
        g.beginPath();
        for (var k = 0; k < 10; k++) { var a = k * TAU / 10; g.moveTo(sx + Math.cos(a) * 15, sy + Math.sin(a) * 15); g.lineTo(sx + Math.cos(a) * 20, sy + Math.sin(a) * 20); }
        g.stroke();
      }
      g.beginPath(); g.arc(sx, sy, 12, 0, TAU); g.fill(); g.stroke();
    }
    // weather
    var cf = b === 'night' ? '#c9cfe6' : '#ffffff', cl = b === 'night' ? '#7a84ad' : '#9ab0bc';
    if (wet) {
      cloud(g, w * 0.22, 26, 16, '#e6eaec', '#8a979e'); cloud(g, w * 0.62, 20, 19, '#dfe4e6', '#8a979e'); cloud(g, w * 0.9, 30, 13, '#e6eaec', '#8a979e');
      g.strokeStyle = 'rgba(70, 110, 150, .55)'; g.lineWidth = 1.2; g.beginPath();
      for (var r = 0; r < 26; r++) { var rx = rnd(r) * w, ry = 38 + rnd(r + 40) * (h - 70); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 9); }
      g.stroke();
    } else if (wx === 'wind') {
      cloud(g, w * 0.34, 22, 12, cf, cl);
      g.strokeStyle = 'rgba(255, 255, 255, .9)'; g.lineWidth = 2;
      [[0.08, 34], [0.42, 46], [0.6, 28]].forEach(function (q, j) {
        var x0 = w * q[0], y0 = q[1]; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 30, y0 - 6, x0 + 52, y0);
        g.arc(x0 + 52, y0 - 5, 5, Math.PI * 0.5, -Math.PI * 0.6, true); g.stroke();
        if (j > 5) g.stroke();
      });
    } else if (wx === 'calm') cloud(g, w * 0.4, 24, 14, cf, cl);
    else { cloud(g, w * 0.3, 22, 11, cf, cl); }
    // hills, trees, ground
    g.fillStyle = b === 'night' ? '#8eaa86' : '#b9d98e';
    g.beginPath(); g.moveTo(0, h - 30); g.quadraticCurveTo(w * 0.25, h - 62, w * 0.5, h - 36); g.quadraticCurveTo(w * 0.75, h - 58, w, h - 34); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    var bend = wx === 'wind' ? 0.25 : 0;
    tree(g, w * 0.36, h - 34, 22); tree(g, w * 0.7, h - 36, 18);
    g.fillStyle = b === 'night' ? '#7a9a6a' : '#9cc96b';
    g.beginPath(); g.moveTo(0, h - 24); g.quadraticCurveTo(w * 0.5, h - 34, w, h - 22); g.lineTo(w, h); g.lineTo(0, h); g.fill();
    g.strokeStyle = '#6f9e4c'; g.lineWidth = 1.4; g.beginPath();
    for (var t = 0; t < 18; t++) { var tx = rnd(t + 70) * w, ty = h - 4 - rnd(t + 90) * 14; g.moveTo(tx, ty); g.lineTo(tx + 2 + bend * 10, ty - 5); g.moveTo(tx, ty); g.lineTo(tx - 2 + bend * 10, ty - 4); }
    g.stroke();
  }
  function mix(a, b, p) {
    var x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16), out = '#';
    for (var s = 16; s >= 0; s -= 8) { var v = Math.round(((x >> s) & 255) * (1 - p) + ((y >> s) & 255) * p); out += (v < 16 ? '0' : '') + v.toString(16); }
    return out;
  }

  // A crow at (x, y) (its feet), size s (about 10), wing flap 0..1, facing 1 or -1, peck 0..1 tips the head down.
  function crow(g, x, y, s, flap, face, peck) {
    g.save(); g.translate(x, y); g.scale(face || 1, 1);
    g.fillStyle = '#23232a'; g.strokeStyle = '#0c0c10'; g.lineWidth = 1;
    g.beginPath(); g.ellipse(0, -s * 0.7, s * 0.75, s * 0.48, -0.15, 0, TAU); g.fill();
    g.beginPath(); g.moveTo(-s * 0.6, -s * 0.8); g.lineTo(-s * 1.25, -s * 0.95); g.lineTo(-s * 1.1, -s * 0.55); g.closePath(); g.fill();   // tail
    var hy = -s * 1.05 + (peck || 0) * s * 0.55;
    g.beginPath(); g.arc(s * 0.62, hy, s * 0.34, 0, TAU); g.fill();
    g.fillStyle = '#e8b030'; g.beginPath(); g.moveTo(s * 0.9, hy - s * 0.06); g.lineTo(s * 1.28, hy + s * 0.08); g.lineTo(s * 0.9, hy + s * 0.14); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.7, hy - s * 0.08, s * 0.08, 0, TAU); g.fill();
    var up = (flap || 0) * s * 0.9;
    g.fillStyle = '#34343c'; g.beginPath(); g.moveTo(-s * 0.3, -s * 0.85); g.lineTo(s * 0.3, -s * 0.85); g.lineTo(-s * 0.3 - s * 0.2, -s * 0.85 - up - s * 0.15); g.closePath(); g.fill();
    g.strokeStyle = '#e8b030'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -s * 0.3); g.lineTo(-s * 0.1, 0); g.moveTo(s * 0.2, -s * 0.3); g.lineTo(s * 0.2, 0); g.stroke();
    g.restore();
  }
  // A crow in the air: a flat V with flapping wings.
  function crowFly(g, x, y, s, flap) {
    var up = Math.sin(flap * TAU) * s * 0.7;
    g.strokeStyle = '#23232a'; g.lineWidth = 2.4; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x - s * 1.2, y - up); g.quadraticCurveTo(x - s * 0.5, y - s * 0.2, x, y); g.quadraticCurveTo(x + s * 0.5, y - s * 0.2, x + s * 1.2, y - up); g.stroke();
  }
  // The mole: a dirt mound (w wide, at its base y) and the head up by `up` 0..1.
  function mole(g, x, y, w, up) {
    var mh = w * 0.32;
    if (up > 0) {
      var hy = y - mh * 0.6 - up * w * 0.28, r = w * 0.2;
      g.fillStyle = '#6a5a52'; g.strokeStyle = '#2e241e'; g.lineWidth = 1.3;
      g.beginPath(); g.arc(x, hy, r, Math.PI, 0); g.lineTo(x + r, y - mh * 0.5); g.lineTo(x - r, y - mh * 0.5); g.closePath(); g.fill(); g.stroke();
      g.fillStyle = '#f2a0a8'; g.beginPath(); g.arc(x, hy + r * 0.1, r * 0.28, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.arc(x - r * 0.45, hy - r * 0.3, r * 0.12, 0, TAU); g.arc(x + r * 0.45, hy - r * 0.3, r * 0.12, 0, TAU); g.fill();
      g.strokeStyle = '#d8cfc8'; g.lineWidth = 0.8; g.beginPath();
      g.moveTo(x - r * 0.3, hy + r * 0.1); g.lineTo(x - r * 1.1, hy - r * 0.05); g.moveTo(x + r * 0.3, hy + r * 0.1); g.lineTo(x + r * 1.1, hy - r * 0.05); g.stroke();
    }
    g.fillStyle = '#7a4e2c'; g.strokeStyle = '#3e2412'; g.lineWidth = 1.5;
    g.beginPath(); g.ellipse(x, y, w * 0.5, mh, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#a0744a';
    for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(x - w * 0.3 + i * w * 0.15, y - mh * (0.25 + rnd(i) * 0.4), 1.5, 0, TAU); g.fill(); }
  }
  // Weeds: three spiky leaves from (x, y), height s, sway -1..1, grown 0..1.
  function weeds(g, x, y, s, sway, grown) {
    var h = s * (0.3 + 0.7 * grown);
    g.fillStyle = '#3f8a2a'; g.strokeStyle = '#1f4a14'; g.lineWidth = 1.2;
    [-1, 0, 1].forEach(function (d, i) {
      var tip = x + d * s * 0.35 + sway * s * 0.15, ty = y - h * (i === 1 ? 1 : 0.75);
      g.beginPath(); g.moveTo(x - 3 + d * 2, y);
      g.lineTo((x + tip) / 2 - 4, (y + ty) / 2); g.lineTo((x + tip) / 2 - 1, (y + ty) / 2 - 2);
      g.lineTo(tip, ty);
      g.lineTo((x + tip) / 2 + 3, (y + ty) / 2 + 1); g.lineTo((x + tip) / 2 + 1, (y + ty) / 2 + 3);
      g.lineTo(x + 3 + d * 2, y); g.closePath(); g.fill(); g.stroke();
    });
  }
  // The storm: a dark cloud of width w at (x, y) and rain under it to y2; T a clock for the rain.
  function storm(g, x, y, w, y2, T, dim) {
    if (dim > 0) { g.fillStyle = 'rgba(40, 55, 80, ' + (0.16 * dim) + ')'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
    g.strokeStyle = 'rgba(60, 90, 140, .6)'; g.lineWidth = 1.4; g.beginPath();
    for (var i = 0; i < 22; i++) {
      var rx = x - w * 0.45 + rnd(i) * w * 0.9, len = y2 - y, ry = y + 8 + ((rnd(i + 30) * len + T * 160) % len);
      g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 9);
    }
    g.stroke();
    cloud(g, x, y, w * 0.13, '#7d8794', '#3a424c');
    cloud(g, x + w * 0.16, y + 6, w * 0.09, '#6a7480', '#3a424c');
  }
  function coin(g, x, y, r) {
    g.fillStyle = '#f2c23a'; g.strokeStyle = '#8a5a10'; g.lineWidth = 1.4;
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#8a5a10'; g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.fill();
  }
  // The payout pop: words with a paper edge, rising and fading by p 0..1.
  function pop(g, text, x, y, p, size) {
    var a = p < 0.15 ? p / 0.15 : 1 - clamp((p - 0.6) / 0.4);
    g.globalAlpha = a; g.font = '700 ' + size + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var yy = y - eo(p) * 22;
    g.lineWidth = 4; g.strokeStyle = PAPER; g.strokeText(text, x, yy);
    g.fillStyle = INK; g.fillText(text, x, yy);
    g.globalAlpha = 1;
  }
  function ring(g, x, y, r, p, color) {
    g.globalAlpha = 1 - p; g.strokeStyle = color; g.lineWidth = 3 * (1 - p) + 1;
    g.beginPath(); g.arc(x, y, r * (0.6 + 0.6 * eo(p)), 0, TAU); g.stroke(); g.globalAlpha = 1;
  }
  // Dirt or leaves flying out of (x, y): n bits, p 0..1.
  function puff(g, x, y, p, color, n, seed) {
    g.fillStyle = color; g.globalAlpha = 1 - p;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI * (0.15 + 0.7 * rnd(i + seed)), d = 6 + 18 * rnd(i + seed + 5);
      g.beginPath(); g.arc(x + Math.cos(a) * d * eo(p), y + Math.sin(a) * d * eo(p) + 14 * p * p, 2.2, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;
  }
  // The tarp sweeps over the box from the left: p 0..1, gone after 0.7.
  function tarp(g, x, y, w, h, p) {
    var cover = clamp(p / 0.45), a = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    g.globalAlpha = 0.8 * a; g.fillStyle = '#2e6a9e';
    g.fillRect(x, y, w * cover, h);
    g.strokeStyle = '#12304a'; g.lineWidth = 2; g.strokeRect(x, y, w * cover, h);
    g.globalAlpha = 1;
  }

  // v1.207.0 the Pip farmer of a chore: feet at (x, y), about s tall, facing dir (1 right, -1 left). run: legs move (T);
  // act 'water' | 'hoe' | 'pick' with w 0..1 how far into it (0: just arrived).
  function farmer(g, x, y, s, dir, run, T, act, w) {
    var u = s / 10, leg = run ? Math.sin(T * 22) * u * 1.4 : 0;
    g.save(); g.translate(x, y); g.scale(dir, 1);
    g.lineCap = 'round'; g.strokeStyle = INK; g.lineWidth = Math.max(1.2, u * 0.9);
    // legs
    g.beginPath(); g.moveTo(-u, -u * 3); g.lineTo(-u + leg, 0); g.moveTo(u, -u * 3); g.lineTo(u - leg, 0); g.stroke();
    // overalls
    g.fillStyle = '#3f6fa8'; g.beginPath(); g.ellipse(0, -u * 4.4, u * 2.4, u * 2.2, 0, 0, TAU); g.fill(); g.stroke();
    // head and straw hat
    g.fillStyle = '#f2c79a'; g.beginPath(); g.arc(0, -u * 7.6, u * 1.7, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#e8c45a'; g.beginPath(); g.ellipse(0, -u * 8.6, u * 2.9, u * 0.7, 0, 0, TAU); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -u * 8.8, u * 1.5, Math.PI, 0); g.fill(); g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(u * 0.8, -u * 7.6, u * 0.28, 0, TAU); g.fill();
    // the tool, in front
    var sw = Math.sin(w * Math.PI * 2);
    if (act === 'water') {
      var tilt = run ? 0 : clamp(w * 3) * 0.7;
      g.save(); g.translate(u * 2.6, -u * 4.6); g.rotate(tilt);
      g.fillStyle = '#7fa8c8'; g.fillRect(-u * 1.1, -u * 1.1, u * 2.2, u * 2); g.strokeRect(-u * 1.1, -u * 1.1, u * 2.2, u * 2);
      g.beginPath(); g.moveTo(u * 1.1, -u * 0.6); g.lineTo(u * 2.6, -u * 1.6); g.stroke();
      g.restore();
      if (!run && w > 0.2) {
        g.fillStyle = '#4a90c8';
        for (var i = 0; i < 3; i++) { var d = ((w * 3 + i / 3) % 1); g.beginPath(); g.arc(u * 4.6 + i * u * 0.4, -u * 5 + d * u * 5, u * 0.35, 0, TAU); g.fill(); }
      }
    } else if (act === 'hoe') {
      var a = run ? -0.3 : -0.9 + Math.abs(sw) * 1.4;
      g.save(); g.translate(u * 1.6, -u * 5); g.rotate(a);
      g.strokeStyle = '#7a4e2c'; g.lineWidth = u * 0.7; g.beginPath(); g.moveTo(0, 0); g.lineTo(u * 4.4, 0); g.stroke();
      g.strokeStyle = '#5b6168'; g.lineWidth = u * 0.9; g.beginPath(); g.moveTo(u * 4.4, 0); g.lineTo(u * 4.4, u * 1.6); g.stroke();
      g.restore();
    } else {
      var lift = run ? 0 : Math.abs(sw) * u * 2.2;
      g.beginPath(); g.moveTo(u * 1.6, -u * 5); g.lineTo(u * 3.2, -u * 4.2 - lift); g.stroke();
      if (!run) { g.fillStyle = '#e07a2a'; g.beginPath(); g.arc(u * 3.4, -u * 4.4 - lift, u * 0.9, 0, TAU); g.fill(); g.stroke(); }
    }
    g.restore();
  }

  var A = { band: band, sky: sky, cloud: cloud, crow: crow, crowFly: crowFly, mole: mole, weeds: weeds, storm: storm, coin: coin, pop: pop,
    ring: ring, puff: puff, tarp: tarp, farmer: farmer, rnd: rnd, clamp: clamp, eo: eo, mix: mix };
  root.PipFarmArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
