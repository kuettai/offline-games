// Pip Knights24 walk maps: ground tiles, drawn in code (ink tiles, art A; ported from the walk-maps mock).
// 3/4 view: top faces plus the front faces of walls. K24UI.WT. Browser drawing only (node just loads it).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
var WT = (function () {
  var T = 32;
  var INK = '#3b2617';
  // Tile chars. Walk = can stand on it.
  var BLOCK = { '#': 1, '~': 1, 'T': 1, 'P': 1, 'r': 1, 'o': 1, 'x': 1, ' ': 1, 'c': 1, 'H': 1 };
  function h(x, y, s) { var n = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0; n = (n ^ (n >>> 13)) * 1274126177; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; }
  function at(rows, x, y) { var r = rows[y]; return r ? (r[x] || ' ') : ' '; }
  function walk(ch) { return !BLOCK[ch]; }
  function isWater(ch) { return ch === '~' || ch === 'w'; }
  function line(g, w) { g.strokeStyle = g.__ink || INK; g.lineWidth = g.__noInk ? 0.001 : (w || 2); g.lineJoin = 'round'; g.lineCap = 'round'; }
  function rr(g, x, y, w, hh, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + hh, r); g.arcTo(x + w, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  // Ground under everything (so trees, reeds and rocks sit on grass)
  function base(th, ch) {
    if (ch === '_' || ch === ':') return th.floor;
    if (ch === '=' ) return th.path;
    if (ch === 'f') return th.field || th.g2;
    if (ch === '+') return th.plank;
    if (ch === 's') return th.sand || th.path;
    if (ch === '^') return th.step || th.path;
    return th.g;
  }
  function drawGround(g, th, rows, x, y, T2, time) {
    var ch = at(rows, x, y), px = x * T, py = y * T, v = h(x, y);
    if (ch === ' ') { g.fillStyle = th.out; g.fillRect(px, py, T, T); return; }
    if (ch === '~' || ch === 'w') { drawWater(g, th, rows, x, y, time, ch === 'w'); return; }
    if (ch === '#' || ch === 'c') { g.fillStyle = th.wallTop; g.fillRect(px, py, T, T); return; }
    g.fillStyle = base(th, ch); g.fillRect(px, py, T, T);
    if (ch === '.' || ch === 'T' || ch === 'r' || ch === 'o' || ch === 'P' || ch === ',' || ch === 'x' || ch === 'H') {
      if (v < 0.45) { g.fillStyle = th.g2; g.beginPath(); g.ellipse(px + 6 + v * 30, py + 8 + h(y, x) * 18, 6 + v * 6, 3 + v * 2, 0, 0, 7); g.fill(); }
      if (ch === ',' ) { // flowers / tufts
        g.fillStyle = th.flower || '#e9c15a';
        for (var i = 0; i < 3; i++) { var fx = px + 6 + h(x, y, i) * 20, fy = py + 6 + h(y, x, i) * 20; g.beginPath(); g.arc(fx, fy, 2.2, 0, 7); g.fill(); }
        g.fillStyle = th.g2; g.fillRect(px + 14, py + 20, 2, 6);
      }
    } else if (ch === '=') {
      if (th.cobble) { g.strokeStyle = th.cobble; g.lineWidth = 1.2; g.beginPath(); var o = (y % 2) * 8; for (var c = -8 + o; c < T; c += 16) { g.rect(px + c + 1, py + 1, 14, 14); g.rect(px + c + 9, py + 17, 14, 14); } g.stroke(); }
      else if (v < 0.5) { g.fillStyle = th.path2 || 'rgba(0,0,0,.06)'; g.beginPath(); g.arc(px + 8 + v * 20, py + 10 + h(y, x) * 14, 2, 0, 7); g.fill(); }
    } else if (ch === '+') {
      g.strokeStyle = th.plank2 || 'rgba(59,38,23,.35)'; g.lineWidth = 1.5; g.beginPath();
      for (var k = 0; k < 4; k++) { g.moveTo(px, py + k * 8 + 0.5); g.lineTo(px + T, py + k * 8 + 0.5); }
      g.moveTo(px + (v * 24 | 0) + 4, py); g.lineTo(px + (v * 24 | 0) + 4, py + 8); g.stroke();
    } else if (ch === '_' || ch === ':') {
      g.strokeStyle = th.floorLine || 'rgba(59,38,23,.18)'; g.lineWidth = 1; g.strokeRect(px + 0.5, py + 0.5, T - 1, T - 1);
      if (v < 0.25) { g.fillStyle = th.floor2; g.fillRect(px + 4, py + 4, 10, 6); }
      if (ch === ':') { g.strokeStyle = th.rail || '#6e5a48'; g.lineWidth = 2; g.beginPath(); g.moveTo(px + 9, py); g.lineTo(px + 9, py + T); g.moveTo(px + 23, py); g.lineTo(px + 23, py + T); g.stroke(); g.fillStyle = th.rail2 || '#8a6a4a'; for (var s = 4; s < T; s += 10) g.fillRect(px + 5, py + s, 22, 3); }
    } else if (ch === 'f') {
      g.strokeStyle = th.field2 || 'rgba(59,38,23,.2)'; g.lineWidth = 2; g.beginPath(); for (var fr = 5; fr < T; fr += 9) { g.moveTo(px, py + fr); g.lineTo(px + T, py + fr); } g.stroke();
    } else if (ch === '^') {
      g.fillStyle = th.step2 || 'rgba(59,38,23,.18)'; g.fillRect(px, py + T - 7, T, 7);
      line(g, 1.5); g.beginPath(); g.moveTo(px, py + T - 7); g.lineTo(px + T, py + T - 7); g.stroke();
    }
    // soft shade along a wall above (3/4 view: walls cast down)
    var up = at(rows, x, y - 1);
    if ((up === '#' || up === 'c') && ch !== '#') { g.fillStyle = 'rgba(40,25,10,.16)'; g.fillRect(px, py, T, 7); }
  }
  function drawWater(g, th, rows, x, y, time, shallow) {
    var px = x * T, py = y * T;
    g.fillStyle = shallow ? (th.shallow || th.water2) : th.water; g.fillRect(px, py, T, T);
    // rim where land meets water
    var sides = [[0, -1], [0, 1], [-1, 0], [1, 0]];
    g.fillStyle = th.water2;
    for (var i = 0; i < 4; i++) {
      var n = at(rows, x + sides[i][0], y + sides[i][1]);
      if (!isWater(n) && n !== ' ') {
        if (i === 0) g.fillRect(px, py, T, 5); if (i === 1) g.fillRect(px, py + T - 3, T, 3);
        if (i === 2) g.fillRect(px, py, 3, T); if (i === 3) g.fillRect(px + T - 3, py, 3, T);
      }
    }
    if (shallow) { // stepping stones: you can stand here
      var sv = h(x, y, 11); g.fillStyle = th.stone || '#d6d8c6'; rr(g, px + 4 + sv * 3, py + 5 + sv * 2, T - 9, T - 11, 8); g.fill(); line(g, 1.6); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.45)'; rr(g, px + 8 + sv * 3, py + 8 + sv * 2, 10, 4, 2); g.fill(); return;
    }
    var ph = (time || 0) * 0.0012 + h(x, y) * 6.28, v = h(x, y, 3);
    if (v < 0.55) {
      g.strokeStyle = th.wave || 'rgba(255,255,255,.75)'; g.lineWidth = 1.6; g.lineCap = 'round';
      var ox = px + 6 + v * 14 + Math.sin(ph) * 2.5, oy = py + 10 + h(y, x, 2) * 14;
      g.beginPath(); g.moveTo(ox, oy); g.quadraticCurveTo(ox + 4, oy - 3, ox + 8, oy); g.stroke();
    }
  }
  // Tall tile parts, drawn y-sorted with props (front faces of walls, trees, reeds, rocks)
  function drawTall(g, th, rows, x, y, time) {
    var ch = at(rows, x, y), px = x * T, py = y * T, v = h(x, y);
    if (ch === '#' || ch === 'c') {
      var below = at(rows, x, y + 1), face = below !== '#' && below !== 'c' && below !== ' ';
      var L = at(rows, x - 1, y), R = at(rows, x + 1, y), U = at(rows, x, y - 1);
      var isW = function (c) { return c === '#' || c === 'c'; };
      if (face) {
        var fy = py + T * 0.42, fh = T * 0.58 + 0.5;
        g.fillStyle = ch === 'c' ? (th.cliff || th.wall) : th.wall; g.fillRect(px, fy, T, fh);
        if (ch === '#' && th.brick !== false) {
          g.strokeStyle = th.wallLine || 'rgba(59,38,23,.32)'; g.lineWidth = 1.2; g.beginPath();
          g.moveTo(px, fy + fh / 2); g.lineTo(px + T, fy + fh / 2);
          var o = (x % 2) * 8; g.moveTo(px + 8 + o, fy); g.lineTo(px + 8 + o, fy + fh / 2); g.moveTo(px + 16 + o, fy + fh / 2); g.lineTo(px + 16 + o, fy + fh); g.stroke();
        } else if (ch === 'c') { g.strokeStyle = 'rgba(59,38,23,.3)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(px + 6 + v * 10, fy + 3); g.lineTo(px + 10 + v * 8, fy + fh - 4); g.stroke(); }
        g.fillStyle = th.wallTop; g.fillRect(px, py, T, T * 0.42);
        line(g, 2); g.beginPath(); g.moveTo(px, fy); g.lineTo(px + T, fy); g.moveTo(px, py + T); g.lineTo(px + T, py + T); g.stroke();
        if (!isW(L)) { g.beginPath(); g.moveTo(px, py); g.lineTo(px, py + T); g.stroke(); }
        if (!isW(R)) { g.beginPath(); g.moveTo(px + T, py); g.lineTo(px + T, py + T); g.stroke(); }
      } else {
        line(g, 2); g.beginPath();
        if (!isW(L) ) { g.moveTo(px, py); g.lineTo(px, py + T); }
        if (!isW(R) ) { g.moveTo(px + T, py); g.lineTo(px + T, py + T); }
        g.stroke();
      }
      if (!isW(U) && U !== ' ') { line(g, 2); g.beginPath(); g.moveTo(px, py); g.lineTo(px + T, py); g.stroke(); }
      if (th.moss && v < 0.3 && face) { g.fillStyle = th.moss; g.beginPath(); g.ellipse(px + 10 + v * 30, py + T * 0.44, 6, 3, 0, 0, 7); g.fill(); }
      return;
    }
    if (ch === 'T' || ch === 'P') { tree(g, th, px + T / 2, py + T - 4, v, ch === 'P' || th.treeKind === 'pine', th.dead); return; }
    if (ch === 'r') { reeds(g, th, px, py, v, time); return; }
    if (ch === 'H') { hedge(g, th, px, py, rows, x, y, v); return; }
    if (ch === 'o') { rock(g, th, px + T / 2, py + T - 6, 0.8 + v * 0.4); return; }
    if (ch === 'x') { rubble(g, th, px, py, v); return; }
  }
  // a clipped hedge block (Bramblewick's comb cells): a rounded green top and a darker front
  function hedge(g, th, px, py, rows, x, y, v) {
    var below = at(rows, x, y + 1) !== 'H';
    g.fillStyle = th.hedge || '#5d8a3c'; rr(g, px - 1, py - 8, T + 2, below ? T + 4 : T + 10, 7); g.fill(); line(g, 1.8); g.stroke();
    g.fillStyle = th.hedge2 || '#79a64e'; g.beginPath(); g.ellipse(px + 10 + v * 10, py - 2, 7, 4, 0, 0, 7); g.fill();
    if (below) { g.fillStyle = 'rgba(30,50,20,.25)'; g.fillRect(px, py + T - 10, T, 6); }
  }
  function shadow(g, cx, cy, rx) { g.fillStyle = 'rgba(40,25,10,.2)'; g.beginPath(); g.ellipse(cx, cy, rx, rx * 0.38, 0, 0, 7); g.fill(); }
  function tree(g, th, cx, by, v, pine, dead) {
    shadow(g, cx, by, 13);
    g.fillStyle = th.trunk || '#7a5536'; line(g, 2); g.beginPath(); g.rect(cx - 3, by - 14, 6, 14); g.fill(); g.stroke();
    if (dead) {
      g.strokeStyle = th.trunk || '#4a3d35'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx, by - 12); g.lineTo(cx, by - 38); g.moveTo(cx, by - 26); g.lineTo(cx - 10, by - 36); g.moveTo(cx, by - 30); g.lineTo(cx + 9, by - 40); g.stroke();
      line(g, 1.2); g.stroke(); return;
    }
    if (pine) {
      g.fillStyle = th.tree; line(g, 2);
      for (var i = 0; i < 3; i++) { var yy = by - 12 - i * 11, w = 15 - i * 3.5; g.beginPath(); g.moveTo(cx - w, yy); g.lineTo(cx, yy - 17); g.lineTo(cx + w, yy); g.closePath(); g.fill(); g.stroke(); }
      return;
    }
    var r = 13 + v * 3;
    g.fillStyle = th.tree; line(g, 2); g.beginPath(); g.arc(cx, by - 16 - r * 0.6, r, 0, 7); g.fill(); g.stroke();
    g.fillStyle = th.tree2; g.beginPath(); g.arc(cx - r * 0.35, by - 20 - r * 0.8, r * 0.45, 0, 7); g.fill();
  }
  function reeds(g, th, px, py, v, time) {
    var sway = Math.sin((time || 0) * 0.0015 + v * 6) * 1.6;
    g.strokeStyle = th.reed || '#7f9a4e'; g.lineWidth = 2.4; g.lineCap = 'round';
    for (var i = 0; i < 5; i++) { var x = px + 4 + i * 6 + h(px, i) * 3, hgt = 16 + h(py, i) * 12; g.beginPath(); g.moveTo(x, py + T - 2); g.quadraticCurveTo(x + sway * 0.5, py + T - hgt / 2, x + sway, py + T - hgt); g.stroke(); }
    g.fillStyle = th.reedTop || '#8a5a34';
    for (var j = 0; j < 2; j++) { var xx = px + 8 + j * 12 + sway; g.beginPath(); g.ellipse(xx, py + 6 + j * 4, 2.2, 5, 0, 0, 7); g.fill(); }
  }
  function rock(g, th, cx, by, s) {
    shadow(g, cx, by + 2, 11 * s);
    g.fillStyle = th.rock || '#b7ab97'; line(g, 2); g.beginPath();
    g.moveTo(cx - 12 * s, by); g.lineTo(cx - 9 * s, by - 12 * s); g.lineTo(cx + 2 * s, by - 17 * s); g.lineTo(cx + 12 * s, by - 8 * s); g.lineTo(cx + 11 * s, by); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(cx - 8 * s, by - 11 * s); g.lineTo(cx + 1 * s, by - 15 * s); g.lineTo(cx - 2 * s, by - 8 * s); g.closePath(); g.fill();
  }
  function rubble(g, th, px, py, v) {
    rock(g, th, px + 10, py + T - 6, 0.55); rock(g, th, px + 22, py + T - 4, 0.45 + v * 0.2);
    g.fillStyle = th.plank || '#b98a57'; line(g, 1.5); g.save(); g.translate(px + 16, py + 14); g.rotate(-0.5 + v); g.beginPath(); g.rect(-11, -2.5, 22, 5); g.fill(); g.stroke(); g.restore();
  }
  return { T: T, INK: INK, at: at, walk: walk, h: h, line: line, rr: rr, shadow: shadow, drawGround: drawGround, drawTall: drawTall, tree: tree, rock: rock, isWater: isWater };
})();
  K24UI.WT = WT;
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
