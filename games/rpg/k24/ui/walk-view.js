// Pip Knights24 walk maps: draw one map into a canvas, with the camera, y-sorted tall parts, night light, fog and the
// Void's halftone pass (ported from the walk-maps mock, ink style only). K24UI.WV.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var WT = K24UI.WT, WP = K24UI.WP;
var WV = (function () {
  var T = WT.T;
  var FLAT = { stairs: 1, exit: 1, foe: 1, keyitem: 1, lily: 1, ember: 1, dots: 1 };
  var WALLED = { gate: 1, arch: 1 };
  var TOP = { smoke: 1, gull: 1 };
  var LIGHT = { lamp: 60, torch: 54, candles: 46, ember: 40, ore: 44 };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function camFor(room, fx, fy, W, H, top) {
    var mw = room.w * T, mh = room.h * T;
    top = top || 0; // a chip over the canvas top: let the camera show the map's first row below it
    return { x: mw <= W ? (mw - W) / 2 : clamp(fx - W / 2, 0, mw - W), y: mh + top <= H ? (mh - H) / 2 - top / 2 : clamp(fy - H / 2, -top, mh - H) };
  }
  // o: { map, theme, cam, W, H, st (vs: opened, flags, fought), hero: { x, y, dir, step }, time, calm, path, target, night, halftone }
  function scene(g, o) {
    var room = o.map, th = o.theme, rows = room.tiles;
    g.fillStyle = th.out; g.fillRect(-2, -2, o.W + 4, o.H + 4);
    g.save(); g.translate(-Math.round(o.cam.x), -Math.round(o.cam.y));
    var x0 = Math.max(0, Math.floor(o.cam.x / T) - 1), y0 = Math.max(0, Math.floor(o.cam.y / T) - 1);
    var x1 = Math.min(room.w - 1, Math.ceil((o.cam.x + o.W) / T) + 1), y1 = Math.min(room.h - 1, Math.ceil((o.cam.y + o.H) / T) + 2);
    var x, y;
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) WT.drawGround(g, th, rows, x, y, T, o.time);
    var items = [], things = room.things;
    for (var i = 0; i < things.length; i++) {
      var p = things[i]; if (p.when && !(o.st && o.st.flags[p.when])) continue; if (p.gone && o.st && o.st.flags[p.gone]) continue;
      if (FLAT[p.k]) WP.draw(g, th, p, o.st, o.time, o.calm);
      else items.push({ s: TOP[p.k] ? 1e9 + p.y : WALLED[p.k] ? (p.y + 1) * T + 0.5 : (p.y + (p.h || 1)) * T - (p.k === 'house' ? 0.2 : 0), p: p });
    }
    if (o.path && o.path.length) {
      g.fillStyle = 'rgba(75,107,140,.55)';
      for (var k = 0; k < o.path.length; k++) { g.beginPath(); g.arc(o.path[k][0] * T + 16, o.path[k][1] * T + 18, k === o.path.length - 1 ? 0 : 2.6, 0, 7); g.fill(); }
    }
    if (o.target) { g.strokeStyle = '#4b6b8c'; g.lineWidth = 2.2; g.setLineDash([4, 3]); g.strokeRect(o.target[0] * T + 3, o.target[1] * T + 3, T - 6, T - 6); g.setLineDash([]); }
    for (y = y0; y <= y1; y++) for (x = x0; x <= x1; x++) { var ch = WT.at(rows, x, y); if ('#cTProxH'.indexOf(ch) >= 0) items.push({ s: (y + 1) * T, t: [x, y] }); }
    if (o.hero) items.push({ s: o.hero.y * T + 28.1, hero: o.hero });
    items.sort(function (a, b) { return a.s - b.s; });
    for (var j = 0; j < items.length; j++) {
      var it = items[j];
      if (it.t) WT.drawTall(g, th, rows, it.t[0], it.t[1], o.time);
      else if (it.hero) { if (!o.accentsLater) WP.heroRing(g, it.hero.x * T + 16, it.hero.y * T + 28); WP.person(g, it.hero.x * T + 16, it.hero.y * T + 28, o.heroLook || ALED, it.hero.dir, it.hero.step); }
      else WP.draw(g, th, it.p, o.st, o.time, o.calm);
    }
    // labels for named doors and people (words sit still, beside the part)
    if (o.labels !== false) for (var q = 0; q < things.length; q++) { var t = things[q]; if (t.name && t.k !== 'house' && t.k !== 'signpost' && !(t.when && !(o.st && o.st.flags[t.when])) && !(t.gone && o.st && o.st.flags[t.gone])) { var lw = t.name.length * 3.2 + 10; WP.label(g, clamp(t.x * T + 16, o.cam.x + lw, o.cam.x + o.W - lw), t.side === 's' ? t.y * T - 6 : t.y * T + 40, t.name); } }
    g.restore();
    if (th.fog) fog(g, o, th);
    if (o.night || th.night) night(g, o, room, th);
    if (th.tint) { g.fillStyle = th.tint; g.fillRect(0, 0, o.W, o.H); }
  }
  function fog(g, o, th) {
    for (var i = 0; i < 4; i++) {
      var yy = ((i * 0.27 + 0.1) * o.H) + Math.sin((o.time || 0) * 0.0004 + i) * (o.calm ? 0 : 8);
      g.fillStyle = th.fog; g.globalAlpha = 0.42; g.beginPath(); g.ellipse(o.W * (0.2 + 0.2 * i) - (o.cam.x * 0.2 % 80), yy, o.W * 0.5, 22, 0, 0, 7); g.fill();
    }
    g.globalAlpha = 1;
  }
  function night(g, o, room, th) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = th.nightCol || '#4a5a8c'; g.fillRect(0, 0, o.W, o.H);
    g.globalCompositeOperation = 'screen';
    var lights = [];
    room.things.forEach(function (p) { if (LIGHT[p.k]) lights.push([p.x * T + 16, p.y * T + 8, LIGHT[p.k]]); if (p.k === 'house' && p.lit) lights.push([(p.x + p.w / 2) * T, (p.y + p.h - 0.6) * T, 56]); if (p.glow) lights.push([p.x * T + 16, p.y * T + 14, p.glow]); });
    if (o.hero) lights.push([o.hero.x * T + 16, o.hero.y * T + 14, 46]);
    lights.forEach(function (L) {
      var x = L[0] - o.cam.x, y = L[1] - o.cam.y; if (x < -80 || y < -80 || x > o.W + 80 || y > o.H + 80) return;
      var gr = g.createRadialGradient(x, y, 2, x, y, L[2]); gr.addColorStop(0, 'rgba(255,196,110,.62)'); gr.addColorStop(0.55, 'rgba(255,180,90,.22)'); gr.addColorStop(1, 'rgba(255,180,90,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, L[2], 0, 7); g.fill();
    });
    g.restore();
    // stars in the sky band (only where the map has open sky: row 0 outside)
  }
  // Post pass: black and white halftone (the Void). Tone only from dot size; one red accent stays.
  function halftone(g, w, h, dpr, cell) {
    cell = cell || 5 * dpr; var img = g.getImageData(0, 0, w, h), d = img.data;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.fillStyle = '#111';
    for (var y = 0; y < h; y += cell) for (var x = (y / cell) % 2 ? cell / 2 : 0; x < w; x += cell) {
      var i = ((Math.min(h - 1, y + cell / 2 | 0)) * w + Math.min(w - 1, x + cell / 2 | 0)) * 4, L = (d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11) / 255;
      var r = (1 - L) * cell * 0.62; if (r < 0.35) continue; g.beginPath(); g.arc(x + cell / 2, y + cell / 2, r, 0, 7); g.fill();
    }
  }
  var INKED = { coat: '#fbfaf5', coat2: '#111', hair: '#111', skin: '#fbfaf5', scarf: '#b8392c', legs: '#111', tool: 'pole' };
  var ALED = { coat: '#4b6b8c', coat2: '#38546f', hair: '#5a3a22', scarf: '#b8392c', legs: '#4b3a2c', tool: 'pole' };
  // Render into a canvas at css size W x H. style: 'ink' (default), 'pixel', 'paint'.
  function render(cv, o) {
    var dpr = Math.min(2, o.dpr || root.devicePixelRatio || 1), W = o.W, H = o.H;
    if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
    var g = cv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.imageSmoothingEnabled = true;
    scene(g, o);
    if (o.halftone) {
      halftone(g, W * dpr, H * dpr, dpr, 3.6 * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // accent pass: the hero ring and the way out keep banner red
      g.save(); g.translate(-Math.round(o.cam.x), -Math.round(o.cam.y));
      if (o.hero) { g.strokeStyle = '#b8392c'; g.lineWidth = 3; g.beginPath(); g.ellipse(o.hero.x * T + 16, o.hero.y * T + 28, 14, 5.5, 0, 0, 7); g.stroke(); WP.person(g, o.hero.x * T + 16, o.hero.y * T + 28, INKED, o.hero.dir, o.hero.step); }
      o.map.things.forEach(function (p) { if (p.k === 'exit') { g.strokeStyle = '#b8392c'; g.lineWidth = 3; g.beginPath(); g.arc(p.x * T + 16, p.y * T + 16, 15, 0, 7); g.stroke(); WP.label(g, p.x * T + 16, p.y * T + 38, p.label || 'Wake', { bg: '#b8392c', fg: '#fff' }); } });
      g.restore();
    }
  }
  return { render: render, scene: scene, camFor: camFor, ALED: ALED, clamp: clamp };
})();
  K24UI.WV = WV;
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
