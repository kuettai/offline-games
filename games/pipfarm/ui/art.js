// Pip Farm art (v1.205.0): canvas drawings only, no state and no rules. The sky (time of day + weather), crows, the mole,
// weeds, the storm cloud and rain, coins, the payout pop, rings, dirt puffs, the tarp and (v1.207.0) the Pip farmer of a chore. Light only.
// Bold Pop look since the 2026-12-30 restyle (style idea: MengTo/Skills illustration-bold-pop, MIT; no code copied).
// g is a 2D context set to CSS pixels. Used by ui/scene.js (the sky) and ui/fx.js (everything that moves).
(function (root) {
  'use strict';
  var TAU = Math.PI * 2;
  // Bold Pop look (2026-12-30, offline-apps-design/new-ideas/art-restyle/pipfarm): one navy outline on every shape, a
  // solid navy offset under it (down-right), flat bright fills, navy hatch for shade. No gradients.
  var NAVY = '#1f1c4d', INK = NAVY, PAPER = '#ffffff';
  var C = { pink: '#ff5fa8', lemon: '#ffe36e', orange: '#ffb547', cream: '#fff4d8', violet: '#8f5cff', peri: '#7d7ff7',
    mint: '#34e2c4', lime: '#b9f14d', aqua: '#4fe3ec', sky: '#5bb8f7', skin: '#ffd0b0', soil: '#c68660' };
  function rnd(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }   // stable noise
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  // Fill and outline the current path; with ext, a navy copy first, stepped down-right by ext px.
  function ink(g, fill, lw, ext) {
    g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = lw || 2; g.strokeStyle = NAVY;
    if (ext) { g.save(); g.translate(ext, ext); g.fillStyle = NAVY; g.fill(); g.stroke(); g.restore(); }
    g.fillStyle = fill; g.fill(); g.stroke();
  }
  // A navy 45-degree hatch, made once per context.
  function hatch(g) {
    if (g.__pfHatch) return g.__pfHatch;
    var c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!c) return NAVY;
    c.width = c.height = 6; var x = c.getContext('2d'); x.strokeStyle = NAVY; x.lineWidth = 1.1;
    x.beginPath(); x.moveTo(0, 6); x.lineTo(6, 0); x.moveTo(-1, 1); x.lineTo(1, -1); x.moveTo(5, 7); x.lineTo(7, 5); x.stroke();
    return (g.__pfHatch = g.createPattern(c, 'repeat'));
  }
  function dots(g) {
    if (g.__pfDots) return g.__pfDots;
    var c = typeof document !== 'undefined' ? document.createElement('canvas') : null;
    if (!c) return 'transparent';
    c.width = c.height = 9; var x = c.getContext('2d'); x.fillStyle = 'rgba(31, 28, 77, .26)'; x.beginPath(); x.arc(4.5, 4.5, 1.05, 0, TAU); x.fill();
    return (g.__pfDots = g.createPattern(c, 'repeat'));
  }

  // The time of day from the phone clock: dawn 5-8, day 8-17, dusk 17-20, night 20-5.
  function band(h) { return h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night'; }
  var SKY = { dawn: '#ffc7a8', day: '#7fe6ee', dusk: '#ff9cc8', night: '#7d7ff7' };

  function cloud(g, x, y, s, fill) {
    g.beginPath();
    g.arc(x - s * 0.9, y + s * 0.15, s * 0.55, Math.PI * 0.5, Math.PI * 1.5);
    g.arc(x - s * 0.35, y - s * 0.3, s * 0.6, Math.PI, Math.PI * 1.85);
    g.arc(x + s * 0.4, y - s * 0.2, s * 0.65, Math.PI * 1.2, Math.PI * 1.95);
    g.arc(x + s * 0.95, y + s * 0.15, s * 0.5, Math.PI * 1.5, Math.PI * 0.5);
    g.closePath(); ink(g, fill, 2, 2);
  }
  function tree(g, x, y, s) {
    g.beginPath(); g.rect(x - s * 0.08, y - s * 0.5, s * 0.16, s * 0.5); ink(g, C.orange, 1.8);
    g.beginPath(); g.arc(x, y - s * 0.75, s * 0.42, 0, TAU); ink(g, C.mint, 2, 2);
    g.save(); g.clip(); g.fillStyle = hatch(g); g.fillRect(x + s * 0.12, y - s * 1.2, s * 0.4, s * 0.9); g.restore();
    g.beginPath(); g.arc(x, y - s * 0.75, s * 0.42, 0, TAU); g.lineWidth = 2; g.strokeStyle = NAVY; g.stroke();
  }

  // The sky strip behind the buildings: gradient, sun or moon, the day's weather, two hills, a few trees, the ground.
  // look (v1.346.0): a field look id; PipFarmArt.backdrop[look] (ui/scenery-art.js) draws its hills, trees and ground.
  function sky(g, w, h, b, wx, look) {
    var wet = wx === 'rain', night = b === 'night';
    g.fillStyle = wet ? '#a9bff0' : (SKY[b] || SKY.day); g.fillRect(0, 0, w, h);
    g.fillStyle = dots(g); g.fillRect(0, 0, w, h);
    // sun or moon (rain hides the sun)
    if (night) {
      g.beginPath(); g.arc(w * 0.84, 24, 11, 0, TAU); ink(g, C.lemon, 2, 2);
      g.fillStyle = SKY.night; g.beginPath(); g.arc(w * 0.84 + 6, 20, 9, 0, TAU); g.fill();
      g.strokeStyle = C.lemon; g.lineWidth = 1.6;
      for (var i = 0; i < 7; i++) { var px = w * (0.06 + 0.12 * i + rnd(i) * 0.05), py = 10 + rnd(i + 9) * 34; g.beginPath(); g.moveTo(px - 3, py); g.lineTo(px + 3, py); g.moveTo(px, py - 3); g.lineTo(px, py + 3); g.stroke(); }
    } else if (!wet) {
      var sx = b === 'dawn' ? w * 0.14 : b === 'dusk' ? w * 0.86 : w * 0.84, sy = b === 'day' ? 24 : h * 0.5;
      if (wx === 'sun' && b === 'day') {
        g.strokeStyle = NAVY; g.lineWidth = 2; g.lineCap = 'round'; g.beginPath();
        for (var k = 0; k < 10; k++) { var a = k * TAU / 10; g.moveTo(sx + Math.cos(a) * 16, sy + Math.sin(a) * 16); g.lineTo(sx + Math.cos(a) * 21, sy + Math.sin(a) * 21); }
        g.stroke();
      }
      g.beginPath(); g.arc(sx, sy, 12, 0, TAU); ink(g, b === 'day' ? C.lemon : C.orange, 2.2, 2);
    }
    // weather
    var cf = night ? '#c9caff' : '#ffffff';
    if (wet) {
      cloud(g, w * 0.22, 26, 16, '#e4e6f2'); cloud(g, w * 0.62, 20, 19, '#d6d9ec'); cloud(g, w * 0.9, 30, 13, '#e4e6f2');
      g.strokeStyle = NAVY; g.lineWidth = 1.4; g.lineCap = 'round'; g.beginPath();
      for (var r = 0; r < 22; r++) { var rx = rnd(r) * w, ry = 40 + rnd(r + 40) * (h - 72); g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 8); }
      g.stroke();
    } else if (wx === 'wind') {
      cloud(g, w * 0.34, 22, 12, cf);
      g.strokeStyle = NAVY; g.lineWidth = 2; g.lineCap = 'round';
      [[0.08, 34], [0.42, 46], [0.6, 28]].forEach(function (q) {
        var x0 = w * q[0], y0 = q[1]; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + 30, y0 - 6, x0 + 52, y0);
        g.arc(x0 + 52, y0 - 5, 5, Math.PI * 0.5, -Math.PI * 0.6, true); g.stroke();
      });
    } else if (wx === 'calm') cloud(g, w * 0.4, 24, 14, cf);
    else cloud(g, w * 0.3, 22, 11, cf);
    // pop marks: a + and a ring
    g.strokeStyle = NAVY; g.lineWidth = 1.6; g.beginPath(); g.moveTo(w * 0.6 - 4, 12); g.lineTo(w * 0.6 + 4, 12); g.moveTo(w * 0.6, 8); g.lineTo(w * 0.6, 16); g.stroke();
    g.beginPath(); g.arc(w * 0.08, 14, 3.2, 0, TAU); g.stroke();
    // hills, trees, ground (Meadow; another look draws its own)
    var bd = look && A.backdrop && A.backdrop[look];
    if (bd) { bd(g, w, h, night); return; }
    g.beginPath(); g.moveTo(-4, h - 30); g.quadraticCurveTo(w * 0.25, h - 62, w * 0.5, h - 36); g.quadraticCurveTo(w * 0.75, h - 58, w + 4, h - 34); g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.closePath();
    ink(g, night ? '#5fc9b2' : C.mint, 2);
    var bend = wx === 'wind' ? 0.25 : 0;
    tree(g, w * 0.36, h - 34, 22); tree(g, w * 0.7, h - 36, 18);
    g.beginPath(); g.moveTo(-4, h - 24); g.quadraticCurveTo(w * 0.5, h - 34, w + 4, h - 22); g.lineTo(w + 4, h + 4); g.lineTo(-4, h + 4); g.closePath();
    ink(g, night ? '#9fd04a' : C.lime, 2);
    g.strokeStyle = NAVY; g.lineWidth = 1.5; g.beginPath();
    for (var t = 0; t < 14; t++) { var tx = rnd(t + 70) * w, ty = h - 4 - rnd(t + 90) * 12; g.moveTo(tx, ty); g.lineTo(tx + 2 + bend * 10, ty - 5); g.moveTo(tx, ty); g.lineTo(tx - 2 + bend * 10, ty - 4); }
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
    var lw = Math.max(1.4, s * 0.17);
    g.strokeStyle = NAVY; g.lineWidth = lw; g.lineCap = 'round';
    g.beginPath(); g.moveTo(0, -s * 0.3); g.lineTo(-s * 0.1, 0); g.moveTo(s * 0.2, -s * 0.3); g.lineTo(s * 0.2, 0); g.stroke();
    g.beginPath(); g.moveTo(-s * 0.6, -s * 0.8); g.lineTo(-s * 1.25, -s * 0.95); g.lineTo(-s * 1.1, -s * 0.55); g.closePath(); ink(g, C.violet, lw);   // tail
    g.beginPath(); g.ellipse(0, -s * 0.7, s * 0.75, s * 0.48, -0.15, 0, TAU); ink(g, C.violet, lw, Math.max(1, s * 0.15));
    var hy = -s * 1.05 + (peck || 0) * s * 0.55;
    g.beginPath(); g.moveTo(s * 0.88, hy - s * 0.08); g.lineTo(s * 1.32, hy + s * 0.08); g.lineTo(s * 0.88, hy + s * 0.18); g.closePath(); ink(g, C.lemon, lw * 0.8);
    g.beginPath(); g.arc(s * 0.62, hy, s * 0.34, 0, TAU); ink(g, C.violet, lw);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(s * 0.7, hy - s * 0.06, s * 0.13, 0, TAU); g.fill();
    g.fillStyle = NAVY; g.beginPath(); g.arc(s * 0.74, hy - s * 0.06, s * 0.065, 0, TAU); g.fill();
    var up = (flap || 0) * s * 0.9;
    g.beginPath(); g.moveTo(-s * 0.3, -s * 0.85); g.lineTo(s * 0.3, -s * 0.85); g.lineTo(-s * 0.3 - s * 0.2, -s * 0.85 - up - s * 0.15); g.closePath(); ink(g, C.pink, lw * 0.8);
    g.restore();
  }
  // A crow in the air: a flat V with flapping wings (a navy tube with a violet core).
  function crowFly(g, x, y, s, flap) {
    var up = Math.sin(flap * TAU) * s * 0.7;
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(x - s * 1.2, y - up); g.quadraticCurveTo(x - s * 0.5, y - s * 0.2, x, y); g.quadraticCurveTo(x + s * 0.5, y - s * 0.2, x + s * 1.2, y - up);
    g.strokeStyle = NAVY; g.lineWidth = 4.4; g.stroke(); g.strokeStyle = C.violet; g.lineWidth = 1.8; g.stroke();
  }
  // The mole: a dirt mound (w wide, at its base y) and the head up by `up` 0..1.
  function mole(g, x, y, w, up) {
    var mh = w * 0.32;
    if (up > 0) {
      var hy = y - mh * 0.6 - up * w * 0.28, r = w * 0.2;
      g.beginPath(); g.arc(x, hy, r, Math.PI, 0); g.lineTo(x + r, y - mh * 0.5); g.lineTo(x - r, y - mh * 0.5); g.closePath(); ink(g, C.peri, 1.8, 1.5);
      g.beginPath(); g.arc(x, hy + r * 0.1, r * 0.3, 0, TAU); ink(g, C.pink, 1.4);
      g.fillStyle = NAVY; g.beginPath(); g.arc(x - r * 0.45, hy - r * 0.3, r * 0.13, 0, TAU); g.arc(x + r * 0.45, hy - r * 0.3, r * 0.13, 0, TAU); g.fill();
      g.strokeStyle = NAVY; g.lineWidth = 1; g.beginPath();
      g.moveTo(x - r * 0.3, hy + r * 0.1); g.lineTo(x - r * 1.1, hy - r * 0.05); g.moveTo(x + r * 0.3, hy + r * 0.1); g.lineTo(x + r * 1.1, hy - r * 0.05); g.stroke();
    }
    g.beginPath(); g.ellipse(x, y, w * 0.5, mh, 0, Math.PI, 0); g.closePath(); ink(g, '#a8653e', 2, 1.5);
    g.fillStyle = NAVY;
    for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(x - w * 0.3 + i * w * 0.15, y - mh * (0.25 + rnd(i) * 0.4), 1.4, 0, TAU); g.fill(); }
  }
  // Weeds: three spiky leaves from (x, y), height s, sway -1..1, grown 0..1.
  function weeds(g, x, y, s, sway, grown) {
    var h = s * (0.3 + 0.7 * grown);
    [-1, 0, 1].forEach(function (d, i) {
      var tip = x + d * s * 0.35 + sway * s * 0.15, ty = y - h * (i === 1 ? 1 : 0.75);
      g.beginPath(); g.moveTo(x - 3 + d * 2, y);
      g.lineTo((x + tip) / 2 - 4, (y + ty) / 2); g.lineTo((x + tip) / 2 - 1, (y + ty) / 2 - 2);
      g.lineTo(tip, ty);
      g.lineTo((x + tip) / 2 + 3, (y + ty) / 2 + 1); g.lineTo((x + tip) / 2 + 1, (y + ty) / 2 + 3);
      g.lineTo(x + 3 + d * 2, y); g.closePath(); ink(g, C.mint, 1.6, 1.2);
    });
  }
  // The storm: a dark cloud of width w at (x, y) and rain under it to y2; T a clock for the rain.
  function storm(g, x, y, w, y2, T, dim) {
    if (dim > 0) { g.fillStyle = 'rgba(31, 28, 77, ' + (0.14 * dim) + ')'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); }
    g.strokeStyle = NAVY; g.lineWidth = 1.6; g.lineCap = 'round'; g.beginPath();
    for (var i = 0; i < 20; i++) {
      var rx = x - w * 0.45 + rnd(i) * w * 0.9, len = y2 - y, ry = y + 8 + ((rnd(i + 30) * len + T * 160) % len);
      g.moveTo(rx, ry); g.lineTo(rx - 3, ry + 8);
    }
    g.stroke();
    cloud(g, x, y, w * 0.13, C.peri);
    cloud(g, x + w * 0.16, y + 6, w * 0.09, C.violet);
  }
  function coin(g, x, y, r) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); ink(g, C.lemon, 1.8, 1.5);
    g.fillStyle = NAVY; g.beginPath(); g.arc(x, y, r * 0.3, 0, TAU); g.fill();
  }
  // The payout pop: white words in a thick navy edge, rising and fading by p 0..1.
  function pop(g, text, x, y, p, size) {
    var a = p < 0.15 ? p / 0.15 : 1 - clamp((p - 0.6) / 0.4);
    g.globalAlpha = a; g.font = '800 ' + size + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    var yy = y - eo(p) * 22;
    g.lineJoin = 'round'; g.lineWidth = 5; g.strokeStyle = INK; g.strokeText(text, x + 1.5, yy + 1.5); g.strokeText(text, x, yy);
    g.fillStyle = PAPER; g.fillText(text, x, yy);
    g.globalAlpha = 1;
  }
  function ring(g, x, y, r, p, color) {
    g.globalAlpha = 1 - p; var rr = r * (0.6 + 0.6 * eo(p)), lw = 3 * (1 - p) + 1.5;
    g.strokeStyle = NAVY; g.lineWidth = lw + 2.4; g.beginPath(); g.arc(x, y, rr, 0, TAU); g.stroke();
    g.strokeStyle = color; g.lineWidth = lw; g.stroke(); g.globalAlpha = 1;
  }
  // Dirt or leaves flying out of (x, y): n bits, p 0..1.
  function puff(g, x, y, p, color, n, seed) {
    g.globalAlpha = 1 - p;
    for (var i = 0; i < n; i++) {
      var a = -Math.PI * (0.15 + 0.7 * rnd(i + seed)), d = 6 + 18 * rnd(i + seed + 5);
      g.beginPath(); g.arc(x + Math.cos(a) * d * eo(p), y + Math.sin(a) * d * eo(p) + 14 * p * p, 2.6, 0, TAU); ink(g, color, 1.2);
    }
    g.globalAlpha = 1;
  }
  // The tarp sweeps over the box from the left: p 0..1, gone after 0.7.
  function tarp(g, x, y, w, h, p) {
    var cover = clamp(p / 0.45), a = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
    g.globalAlpha = 0.85 * a;
    g.beginPath(); g.rect(x, y, w * cover, h); ink(g, C.sky, 2.4);
    g.save(); g.clip(); g.fillStyle = hatch(g); g.globalAlpha = 0.35 * a; g.fillRect(x, y, w * cover, h); g.restore();
    g.globalAlpha = 1;
  }

  // v1.207.0 the Pip farmer of a chore: feet at (x, y), about s tall, facing dir (1 right, -1 left). run: legs move (T);
  // act 'water' | 'hoe' | 'pick' with w 0..1 how far into it (0: just arrived).
  function farmer(g, x, y, s, dir, run, T, act, w) {
    var u = s / 10, leg = run ? Math.sin(T * 22) * u * 1.4 : 0, lw = Math.max(1.4, u * 0.9);
    g.save(); g.translate(x, y); g.scale(dir, 1);
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = INK; g.lineWidth = lw;
    // legs
    g.beginPath(); g.moveTo(-u, -u * 3); g.lineTo(-u + leg, 0); g.moveTo(u, -u * 3); g.lineTo(u - leg, 0); g.lineWidth = lw * 1.6; g.stroke();
    // overalls
    g.beginPath(); g.ellipse(0, -u * 4.4, u * 2.4, u * 2.2, 0, 0, TAU); ink(g, C.sky, lw, u * 0.5);
    // head and straw hat
    g.beginPath(); g.arc(0, -u * 7.6, u * 1.7, 0, TAU); ink(g, C.skin, lw);
    g.beginPath(); g.ellipse(0, -u * 8.6, u * 2.9, u * 0.7, 0, 0, TAU); ink(g, C.lemon, lw);
    g.beginPath(); g.arc(0, -u * 8.8, u * 1.5, Math.PI, 0); g.closePath(); ink(g, C.lemon, lw);
    g.fillStyle = INK; g.beginPath(); g.arc(u * 0.8, -u * 7.6, u * 0.3, 0, TAU); g.fill();
    g.fillStyle = C.pink; g.beginPath(); g.arc(u * 0.4, -u * 7, u * 0.35, 0, TAU); g.fill();
    // the tool, in front
    var sw = Math.sin(w * Math.PI * 2);
    g.lineWidth = lw;
    if (act === 'water') {
      var tilt = run ? 0 : clamp(w * 3) * 0.7;
      g.save(); g.translate(u * 2.6, -u * 4.6); g.rotate(tilt);
      g.beginPath(); g.rect(-u * 1.1, -u * 1.1, u * 2.2, u * 2); ink(g, C.mint, lw);
      g.beginPath(); g.moveTo(u * 1.1, -u * 0.6); g.lineTo(u * 2.6, -u * 1.6); g.stroke();
      g.restore();
      if (!run && w > 0.2) {
        for (var i = 0; i < 3; i++) { var d = ((w * 3 + i / 3) % 1); g.beginPath(); g.arc(u * 4.6 + i * u * 0.4, -u * 5 + d * u * 5, u * 0.42, 0, TAU); ink(g, C.sky, 1); }
      }
    } else if (act === 'hoe') {
      var a = run ? -0.3 : -0.9 + Math.abs(sw) * 1.4;
      g.save(); g.translate(u * 1.6, -u * 5); g.rotate(a);
      g.strokeStyle = INK; g.lineWidth = u * 0.7 + 2.4; g.beginPath(); g.moveTo(0, 0); g.lineTo(u * 4.4, 0); g.stroke();
      g.strokeStyle = C.orange; g.lineWidth = u * 0.7; g.stroke();
      g.strokeStyle = INK; g.lineWidth = u * 1.1; g.beginPath(); g.moveTo(u * 4.4, 0); g.lineTo(u * 4.4, u * 1.6); g.stroke();
      g.restore();
    } else {
      var lift = run ? 0 : Math.abs(sw) * u * 2.2;
      g.beginPath(); g.moveTo(u * 1.6, -u * 5); g.lineTo(u * 3.2, -u * 4.2 - lift); g.stroke();
      if (!run) { g.beginPath(); g.arc(u * 3.4, -u * 4.4 - lift, u * 0.95, 0, TAU); ink(g, C.orange, lw); }
    }
    g.restore();
  }

  var A = { band: band, sky: sky, cloud: cloud, crow: crow, crowFly: crowFly, mole: mole, weeds: weeds, storm: storm, coin: coin, pop: pop,
    ring: ring, puff: puff, tarp: tarp, farmer: farmer, rnd: rnd, clamp: clamp, eo: eo, mix: mix, ink: ink, NAVY: NAVY, C: C };
  root.PipFarmArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
