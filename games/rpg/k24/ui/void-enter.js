// Pip Knights24 screens (K6): Void D entry cut (K24UI.screens.voidenter { then, t }). OWNER: K6-C roam.
// Port of rpg3-knights/void/enter.html (version D, the Escape, 15.14): Corve raises the staff, a ring runs out, the colour
// world cracks into tiles that drain to grey and fall, the halftone Void is behind them, a red ring lights under Aled,
// then a halftone close-up and the one line. ht.js approach: the halftone is made from the picture's own tones
// (one dot per 45-degree cell, size from darkness), painted once per size, then only blitted. 24 draws a second at most.
// Reduced motion: the end frame. Tap, Enter, Space or Escape skips; then Continue goes to `then` (default board b_void).
// Shot list: S1 0-2.6 colour road, Corve rises (0.6-0.9), staff dips 1.55, up 1.9 with a flash. Still 2.3.
//   S2 2.6-5.8 the break (tiles, dot band on the ring edge). Still 4.1. S3 5.8-8.2 dip to ink, halftone, red ring 6.6.
//   S4 8.2-10.4 dip to ink, close-up, line at 8.6, out to ink. Still 9.4.
// Palette: Oak and Banner before the break; after it only paper #fbfaf5, ink #111111, red #b8392c.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var SW = 390, SH = 693, LEN = 10.4, OUT = 8 / 24, TAU = Math.PI * 2, PAPER = '#fbfaf5', INK = '#111111', ACC = '#b8392c';
  var HERO = [166, 560], MAGE = [228, 300], ORIGIN = [262, 262];
  var O = { ink: '#3b2617', sky: '#cfe0e6', hill: '#86a85a', hill2: '#5f8a3a', road: '#e7d2a2', paper: '#f3e8cf', red: '#b8392c', blue: '#4b6b8c', skin: '#f1c6a4', robe: '#6a5a8a', wheat: '#d8a43a' };
  function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
  function twos(t) { return Math.floor(t * 12) / 12; }

  // ---- the pictures, drawn in code ----
  function aled(g, x, y, k, step) {
    g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = O.ink; g.lineWidth = 2.4; g.lineJoin = 'round';
    g.fillStyle = 'rgba(59,38,23,.25)'; g.beginPath(); g.ellipse(0, 0, 16, 5, 0, 0, TAU); g.fill();
    g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(-5, -20); g.lineTo(-6 + (step ? 4 : 0), 0); g.moveTo(5, -20); g.lineTo(6 - (step ? 4 : 0), 0); g.stroke(); g.lineWidth = 2.4;
    g.fillStyle = '#3f6b45'; g.beginPath(); g.moveTo(-14, -52); g.lineTo(-20, -14); g.lineTo(-4, -18); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = O.blue; g.beginPath(); g.roundRect(-12, -56, 24, 36, 8); g.fill(); g.stroke();
    g.fillStyle = O.skin; g.beginPath(); g.arc(0, -70, 14, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#5a3a26'; g.beginPath(); g.arc(0, -73, 14.5, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = O.red; g.fillRect(-14, -78, 28, 5); g.restore();
  }
  function mage(g, x, y, up, a) {
    g.save(); g.globalAlpha = a; g.translate(x, y); g.strokeStyle = O.ink; g.lineWidth = 2.4; g.lineJoin = 'round';
    g.fillStyle = O.robe; g.beginPath(); g.moveTo(0, -96); g.quadraticCurveTo(26, -90, 30, 0); g.lineTo(-30, 0); g.quadraticCurveTo(-26, -90, 0, -96); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#2e2440'; g.beginPath(); g.arc(0, -74, 13, 0, TAU); g.fill(); g.stroke();
    var sx = 30, sy = up ? -150 : -110;
    g.strokeStyle = O.ink; g.lineWidth = 5; g.beginPath(); g.moveTo(22, -30); g.lineTo(sx, sy); g.stroke();
    g.fillStyle = O.wheat; g.lineWidth = 2; g.beginPath(); g.arc(sx, sy, 7, 0, TAU); g.fill(); g.stroke();
    g.restore();
  }
  function world(g, o) {   // the colour road: sky, hills, road, trees, Aled and Corve
    g.fillStyle = O.sky; g.fillRect(0, 0, SW, SH);
    g.fillStyle = O.hill; g.strokeStyle = O.ink; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(120, 230, 230, 290); g.quadraticCurveTo(320, 240, 390, 280); g.lineTo(390, SH); g.lineTo(0, SH); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = O.hill2; g.beginPath(); g.moveTo(0, 420); g.quadraticCurveTo(160, 380, 390, 430); g.lineTo(390, SH); g.lineTo(0, SH); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = O.road; g.beginPath(); g.moveTo(120, SH); g.quadraticCurveTo(150, 460, 226, 300); g.lineTo(246, 300); g.quadraticCurveTo(230, 470, 280, SH); g.closePath(); g.fill(); g.stroke();
    [[50, 360, 22], [330, 380, 26], [70, 520, 30], [340, 560, 28], [300, 330, 16], [40, 640, 24]].forEach(function (t) {
      g.fillStyle = '#7a5434'; g.fillRect(t[0] - 3, t[1], 6, t[2]); g.fillStyle = '#4c7a36'; g.beginPath(); g.arc(t[0], t[1], t[2], 0, TAU); g.fill(); g.stroke();
    });
    g.fillStyle = '#fff'; [[60, 90], [300, 130]].forEach(function (c) { g.beginPath(); g.arc(c[0], c[1], 18, 0, TAU); g.arc(c[0] + 22, c[1] + 4, 14, 0, TAU); g.arc(c[0] - 20, c[1] + 6, 12, 0, TAU); g.fill(); });
    if (o.hero !== false) aled(g, o.hx || HERO[0], o.hy || HERO[1], 1.5, o.step);
    if (o.mage !== false) mage(g, MAGE[0], MAGE[1] + (o.my || 0), o.up !== false, o.ma == null ? 1 : o.ma);
  }
  function bust(g) {   // the close-up: Aled's head and shoulders, big
    g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, SW, SH);
    g.save(); g.translate(195, 420); g.strokeStyle = O.ink; g.lineWidth = 4;
    g.fillStyle = O.blue; g.beginPath(); g.moveTo(-150, 280); g.quadraticCurveTo(-140, 60, 0, 50); g.quadraticCurveTo(140, 60, 150, 280); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = O.skin; g.beginPath(); g.ellipse(0, -60, 96, 110, 0, 0, TAU); g.fill(); g.stroke();
    g.fillStyle = '#5a3a26'; g.beginPath(); g.ellipse(0, -110, 100, 70, 0, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = O.red; g.fillRect(-100, -120, 200, 18); g.strokeRect(-100, -120, 200, 18);
    g.fillStyle = O.ink; g.beginPath(); g.ellipse(-36, -50, 9, 15, 0, 0, TAU); g.ellipse(36, -50, 9, 15, 0, 0, TAU); g.fill();
    g.lineWidth = 4; g.beginPath(); g.arc(0, 6, 14, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke();
    g.restore();
  }
  // ht: turn a drawn canvas into dots (paper, ink) by its own darkness, on a 45-degree screen. Pure from pixels.
  function halftone(src, cell, dpr) {
    var w = src.width, h = src.height, sg = src.getContext('2d'), px = sg.getImageData(0, 0, w, h).data;
    var c = root.document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'); g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.fillStyle = INK; g.beginPath();
    var s = cell * dpr, n = Math.ceil(Math.hypot(w, h) / s), ca = Math.cos(Math.PI / 4), sa = Math.sin(Math.PI / 4);
    for (var i = -n; i <= n; i++) for (var j = -n; j <= n; j++) {
      var x = w / 2 + (i * ca - j * sa) * s, y = h / 2 + (i * sa + j * ca) * s;
      if (x < 0 || y < 0 || x >= w || y >= h) continue;
      var k = ((y | 0) * w + (x | 0)) * 4, lum = (0.2126 * px[k] + 0.7152 * px[k + 1] + 0.0722 * px[k + 2]) / 255;
      var t = Math.min(1, Math.max(0, (1 - lum - 0.1) / 0.75));
      if (t < 0.05) continue;
      var r = s * 0.62 * Math.sqrt(t); g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU);
    }
    g.fill();
    // ink outlines survive: re-draw the darkest pixels as solid ink (cheap edge pass on a coarse grid)
    return c;
  }
  function gray(src) {
    var c = root.document.createElement('canvas'); c.width = src.width; c.height = src.height;
    var g = c.getContext('2d'); g.filter = 'grayscale(1)'; g.drawImage(src, 0, 0); g.filter = 'none';
    return c;
  }

  var V = null;
  function pics(k) {
    var dpr = Math.min(2, root.devicePixelRatio || 1), W = Math.round(SW * k * dpr), H = Math.round(SH * k * dpr), make = function (fn) {
      var c = root.document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'); g.setTransform(k * dpr, 0, 0, k * dpr, 0, 0); fn(g); return c;
    };
    var P = { base: make(function (g) { world(g, { hero: false, mage: false }); }), color: make(function (g) { world(g, {}); }), bustC: make(bust) };
    P.gray = gray(P.color); P.ht = halftone(P.color, 7 * k, dpr); P.bust = halftone(P.bustC, 8 * k, dpr);
    return P;
  }
  function render(t) {
    var g = V.g, k = V.k, dpr = V.dpr, c = V.calm, sh = !c && t >= 2.6 && t < 2.8 ? (Math.floor(t * 24) % 2 ? 2 : -2) : 0, P = V.P, say = '';
    g.setTransform(k * dpr, 0, 0, k * dpr, sh * k * dpr, 0);
    var blit = function (cv, a) { g.globalAlpha = a == null ? 1 : a; g.drawImage(cv, 0, 0, SW, SH); g.globalAlpha = 1; };
    g.fillStyle = PAPER; g.fillRect(-4, -4, SW + 8, SH + 8);
    if (t < 2.6) {
      blit(P.base);
      var tw = ease(twos(Math.min(t, 1.2)) / 1.2);
      aled(g, 110 + (HERO[0] - 110) * tw, 660 + (HERO[1] - 660) * tw, 1.5, t < 1.2 && Math.floor(t * 6) % 2);
      mage(g, MAGE[0], MAGE[1] + (1 - ease((twos(t) - 0.6) / 0.3)) * 30 + (t >= 1.55 && t < 1.9 ? 6 : 0), t >= 1.9, ease((twos(t) - 0.6) / 0.3));
      if (t >= 1.9) { var u = t - 1.9, e = u < 0.08 ? u / 0.08 : Math.max(0, 1 - (u - 0.08) / 0.5); g.globalAlpha = e; g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(ORIGIN[0], ORIGIN[1], 16 + 30 * u, 0, TAU); g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; }
    } else if (t < 5.8) {
      var r = (t - 2.6) * 250, rh = Math.max(0, r - 46);
      g.save(); g.beginPath(); g.rect(0, 0, SW, SH); g.arc(ORIGIN[0], ORIGIN[1], r, 0, TAU, true); g.clip('evenodd'); blit(P.color); g.restore();
      g.save(); g.beginPath(); g.arc(ORIGIN[0], ORIGIN[1], rh, 0, TAU); g.clip(); blit(P.ht); g.restore();
      g.save(); g.beginPath(); g.arc(ORIGIN[0], ORIGIN[1], r + 6, 0, TAU); g.arc(ORIGIN[0], ORIGIN[1], rh, 0, TAU, true); g.clip('evenodd'); g.fillStyle = PAPER; g.fillRect(0, 0, SW, SH);
      g.fillStyle = INK; for (var yy = 0; yy < SH; yy += 9) for (var xx = (yy / 9) % 2 ? 4.5 : 0; xx < SW; xx += 9) { g.beginPath(); g.arc(xx, yy, 3.2, 0, TAU); g.fill(); } g.restore();
      var TS = 30, S = P.color.width / SW;
      for (var j = 0; j < Math.ceil(SH / TS); j++) for (var i = 0; i < Math.ceil(SW / TS); i++) {
        var cx = i * TS + TS / 2, cy = j * TS + TS / 2, q = (t - (2.6 + Math.hypot(cx - ORIGIN[0], cy - ORIGIN[1]) / 250));
        if (q <= 0 || q >= 1) continue;
        var dx = cx - ORIGIN[0], dy = cy - ORIGIN[1], dl = Math.hypot(dx, dy) || 1, gm = Math.min(1, q / 0.35);
        g.save(); g.translate(cx + dx / dl * 46 * q, cy + dy / dl * 30 * q + 320 * q * q); g.rotate(((i * 7 + j * 3) % 5 - 2) * 0.28 * q); g.scale(1 - 0.35 * q, 1 - 0.35 * q);
        g.globalAlpha = (1 - q * q) * (1 - gm); g.drawImage(P.color, i * TS * S, j * TS * S, TS * S, TS * S, -TS / 2, -TS / 2, TS, TS);
        g.globalAlpha = (1 - q * q) * gm; g.drawImage(P.gray, i * TS * S, j * TS * S, TS * S, TS * S, -TS / 2, -TS / 2, TS, TS);
        g.strokeStyle = INK; g.lineWidth = 1.2; g.globalAlpha = (1 - q * q) * 0.8; g.strokeRect(-TS / 2, -TS / 2, TS, TS); g.restore();
      }
      g.globalAlpha = 1; g.strokeStyle = INK; g.lineWidth = 3; g.beginPath(); g.arc(ORIGIN[0], ORIGIN[1], r + 6, 0, TAU); g.stroke();
    } else if (t < 8.2) {
      var z = 1 + 0.06 * ease((t - 5.8) / 2.4);
      g.save(); g.translate(HERO[0], HERO[1] - 80); g.scale(z, z); g.translate(-HERO[0], -(HERO[1] - 80)); blit(P.ht);
      if (t >= 6.6) { g.globalAlpha = ease((t - 6.6) / 0.25); g.strokeStyle = ACC; g.lineWidth = 4; g.beginPath(); g.ellipse(HERO[0], HERO[1] + 2, 30, 9, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
      g.restore();
      if (t < 5.8 + 2 / 24) { g.fillStyle = INK; g.fillRect(0, 0, SW, SH); }
    } else {
      g.save(); g.translate(0, (1 - ease((twos(t) - 8.2) / 0.5)) * 18); blit(P.bust); g.restore();
      if (t < 8.2 + 2 / 24) { g.fillStyle = INK; g.fillRect(0, 0, SW, SH); }
      if (t >= 8.6) say = 'Where did the colour go?';
    }
    if (!c && t > LEN - OUT && !V.endFrame) { g.globalAlpha = ease((t - (LEN - OUT)) / OUT); g.fillStyle = INK; g.fillRect(-4, -4, SW + 8, SH + 8); g.globalAlpha = 1; }
    if (V.line.dataset.say !== say) { V.line.dataset.say = say; V.line.textContent = ''; if (say) { V.line.appendChild(K24UI.h('b', { text: 'Aled' })); V.line.appendChild(root.document.createTextNode(say)); } V.line.hidden = !say; }
  }
  function frame(now) {
    if (!V) return;
    var t = (now - V.t0) / 1000;
    if (t >= LEN) { end(); return; }
    var f = Math.floor(t * 24); if (f !== V.lastF) { V.lastF = f; render(f / 24); }
    V.raf = root.requestAnimationFrame(frame);
  }
  function end() {
    if (!V || V.done) return;
    root.cancelAnimationFrame(V.raf); V.done = true; V.endFrame = true; render(9.6);
    V.pill.hidden = true; V.cont.hidden = false; try { V.cont.focus({ preventScroll: true }); } catch (e) { /* old */ }
  }
  function go() { var th = V.then || { screen: 'board', args: { board: 'b_void' } }; if (typeof th === 'string') th = { screen: th, args: {} }; K24UI.go(th.screen, th.args || {}); }

  K24UI.screens.voidenter = {
    open: function (host, args) {
      var h = K24UI.h;
      host.classList.add('k24v');
      var stage = h('div', { class: 'k24v-stage', role: 'img', 'aria-label': 'Corve raises a staff. The colour world cracks into grey tiles and falls away; Aled stands in a world of black dots.' });
      var cv = h('canvas', { 'aria-hidden': 'true' }), line = h('p', { class: 'k24v-line', 'aria-live': 'polite', hidden: true });
      var pill = h('button', { type: 'button', class: 'k24v-skip', text: 'Skip' }), cont = K24UI.btn('Continue', function () { go(); }, 'k24-go k24v-cont', { hidden: true });
      stage.appendChild(cv); stage.appendChild(line); stage.appendChild(pill); stage.appendChild(cont); host.appendChild(stage);
      var k = Math.min(1, (Math.min(root.innerWidth, 440) - 20) / SW, (root.innerHeight - 20) / SH), dpr = Math.min(2, root.devicePixelRatio || 1);
      stage.style.width = Math.round(SW * k) + 'px'; stage.style.height = Math.round(SH * k) + 'px';
      cv.width = Math.round(SW * k * dpr); cv.height = Math.round(SH * k * dpr); cv.style.width = Math.round(SW * k) + 'px'; cv.style.height = Math.round(SH * k) + 'px';
      V = { host: host, g: cv.getContext('2d'), k: k, dpr: dpr, line: line, pill: pill, cont: cont, then: args.then, calm: K24UI.calm(), lastF: -1, done: false };
      V.P = pics(k);
      stage.addEventListener('click', function (e) { if (e.target === cont) return; if (V.done) go(); else end(); });
      V.onKey = function (e) { if (!V || V.done) return; if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); end(); } };
      root.document.addEventListener('keydown', V.onKey);
      if (args.t != null && args.t !== '') { V.done = true; render(+args.t); pill.hidden = true; return; }   // a fixed frame for shots
      if (V.calm) { end(); return; }
      V.t0 = root.performance.now(); V.raf = root.requestAnimationFrame(frame);
    },
    close: function () { if (!V) return; root.cancelAnimationFrame(V.raf); root.document.removeEventListener('keydown', V.onKey); V = null; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
