// Pip Parade backdrops (v1.164.0): SVG, no DOM. far = a wall strip, a spot per walk; mid: edge props; floor: a pattern.
(function (root) {
  'use strict';
  function pal(s) { var a = s.split(' ').map(function (c) { return '#' + c; }); return { w1: a[0], w2: a[1], k: a[2], hi: a[3], f1: a[4], f2: a[5], a: a[6], g: a[7] }; }
  var PAL = {
    light: ['e3e2fb f4e9f3 5b4f8c fff ead3b6 cda983 b65b7a ffe7a0', 'dff2ea f3f1e2 3f6f63 fff f1e9dc d5c7b1 e5716b ffe7a0',
      'd8eef6 eaf6f8 2f6f86 fff d8eef4 a9cfd9 f5c344 fff3c4', 'f1dfe8 f8ece6 7a4a64 fff e7cbb4 c79d7f 6b7fd1 ffe7a0',
      'cfc3e0 e3d6dd 4a3a64 fff6e0 c9a98e 9e7c64 8e4ec6 ffd36b'].map(pal),
    dark: ['262a52 33294f a9a6e8 c9c6ff 4a3a35 3a2c28 8a3a5a ffd98a', '1f3a3c 2a3340 9fd8c8 c8fff0 3d3a40 2e2b31 b0504c ffd98a',
      '1e3448 24384a 8fd0e6 c8f2ff 2f4a52 24393f c99a2a fff0b8', '3a2840 33263e e0a8c8 ffd8ee 4a3630 382822 4a5aa8 ffd98a',
      '241f3a 2f2440 b8a8e0 e8dcff 4a3a30 352920 8e4ec6 ffcf6a'].map(pal)
  };
  var BOSS = { light: pal('a99cc4 c6b3c8 33264f efe6ff a88c78 7e6452 8e4ec6 d9c8ff'), dark: pal('18142a 251a33 a898d8 d8ccff 3a2e28 271e1a 8e4ec6 c9b8ff') };
  var TILE = [46, 60, 22, 40, 38];
  var mn = Math.min;
  function n(v) { return Math.round(v * 10) / 10; }
  function op(o) { return o < 1 ? '" fill-opacity="' + o : ''; }
  function R(x, y, w, h, c, o, r) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + (r ? '" rx="' + r : '') + '" fill="' + c + op(o) + '"/>'; }
  function C(x, y, r, c, o, ry) { return '<ellipse cx="' + n(x) + '" cy="' + n(y) + '" rx="' + r + '" ry="' + (ry || r) + '" fill="' + c + op(o) + '"/>'; }
  function P(d, c, o) { return '<path d="' + d + '" fill="' + c + op(o) + '"/>'; }
  function S(d, c, o, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 2) + '" stroke-linecap="round" stroke-opacity="' + o + '"/>'; }
  function grad(id, a, b) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>'; }
  function pat(id, w, h, body) { return '<pattern id="' + id + '" width="' + w + '" height="' + h + '" patternUnits="userSpaceOnUse">' + body + '</pattern>'; }
  function svg(w, h, body) { return '<svg xmlns="http://www.w3.org/2000/svg" width="' + n(w) + '" height="' + n(h) + '">' + body + '</svg>'; }

  function build(stage, o) {
    var w = o.w, h = o.h, nw = o.n || 3, d = o.theme === 'dark', boss = !!o.boss, p = boss ? BOSS[d ? 'dark' : 'light'] : PAL[d ? 'dark' : 'light'][stage];
    var id = 'pb' + (o.id || 0), fy = Math.round(h * .64), uh = w <= 340 ? 70 : 84, top = Math.round(h * .86 - uh - 8), low = Math.round(h * .86 - uh + 12);
    var step = Math.round(w / 2), fw = w + nw * step, tile = TILE[stage], lines = [], amb = [];
    var lo = Math.max(low + 2, fy - 22), th = top - 8;
    function line(y, x0, x1, c, a, sw) { lines.push(y); return S('M' + n(x0) + ' ' + n(y) + 'H' + n(x1), c, a, sw); }
    function spot(k) { return k * step + step; }
    function moon(x, y, r) { amb.push({ t: 'glow', x: x, y: y, s: r * 4 }); return C(x, y, r, d ? '#f4f0d8' : '#fff6c8', 1) + C(x - r * .3, y - r * .2, r * .22, '#000', .06); }
    function win(x, y, ww, hh, arch, k) { // the moon only in window 0
      var r = arch ? ww / 2 : 4, s = R(x - 3, y - 3, ww + 6, hh + 6, p.k, .2, r + 3) + R(x, y, ww, hh, d || boss ? '#141a3a' : '#c4ccf4', .85, r);
      if (!k) s += boss ? C(x + ww * .6, y + hh * .35, 5, '#f4f0d8', .35) + P('M' + (x + 2) + ' ' + n(y + hh * .4) + 'q8 -7 16 0q8 -7 ' + n(ww - 20) + ' 2v7h-' + n(ww - 4) + 'z', p.k, .8) : moon(x + ww * .62, y + hh * .34, mn(ww, hh) * .15);
      return s + S('M' + n(x + ww / 2) + ' ' + n(y + (arch ? r : 0)) + 'V' + n(y + hh) + 'M' + x + ' ' + n(y + hh * .55) + 'H' + n(x + ww), p.k, .3, 2);
    }
    function frame(x, y, ww, hh) { return R(x, y, ww, hh, p.k, .22, 3) + R(x + 3, y + 3, ww - 6, hh - 6, p.hi, .55, 2); }
    function lamp(x, y) { amb.push({ t: 'glow', x: x, y: y + 6, s: 64 }); for (var i = 0; i < 4; i++) amb.push({ t: 'mote', x: x - 24 + i * 15, y: y + 8 + (i % 2) * 18, dl: i * .9 }); return R(x - 2, y + 4, 4, 10, p.k, .4) + P('M' + (x - 9) + ' ' + n(y + 4) + 'l4-13h10l4 13z', p.g, .95); }
    var far = '', mid = '', fl = '', defs = '', fd = '', i, k, x, u = function (c) { return 'url(#' + id + c + ')'; };
    if (stage === 0) { // Hallway
      defs += pat(id + 'a', 18, 10, R(0, 0, 7, 10, p.k, .045)) + pat(id + 'b', 46, 30, R(6, 4, 34, 22, p.hi, .22, 3));
      far += R(0, 0, fw, lo, u('a')) + R(0, lo, fw, fy - lo, p.k, .07) + R(0, lo + 4, fw, fy - lo - 6, u('b')) + line(lo, 0, fw, p.hi, .6, 3);
      for (k = 0; k <= nw; k++) {
        x = spot(k);
        if (k % 3 === 0) far += R(x - 20, 8, 40, fy - 8, p.k, .14, 4) + R(x - 14, 14, 28, mn(30, th - 20), p.hi, .3, 3) + C(x + 12, (8 + fy) / 2, 2.5, p.g, 1);
        else if (k % 3 === 1) far += win(x - 15, 8, 30, mn(76, th - 4), 1, k - 1);
        else far += frame(x - 60, 14, 34, 26) + frame(x - 20, 20, 22, 30) + lamp(x + 40, 26);
        far += frame(x + step / 2 - 12, 18, 24, 20);
      }
      mid += R(-6, lo - 40, 4, fy - lo + 40, p.k, .35) + P('M-12 ' + (lo - 42) + 'h22l-4 -26h-14z', p.a, .55) + R(w - 14, 16, 3, fy - 16, p.k, .32) + C(w - 12, 18, 5, p.k, .35) + P('M' + (w - 24) + ' 26q10 16 0 40h18v-40z', p.a, .45);
      fd = pat(id + 'f', tile, 80, R(0, 0, 2, 80, '#000', .07));
      fl = R(0, 0, w + tile, h - fy, u('f')) + P('M0 12H' + (w + tile) + 'V' + (h - fy) + 'H0z', p.a, d ? .45 : .32) + S('M0 17H' + (w + tile), p.hi, .45, 1.5);
    } else if (stage === 1) { // Kitchen
      defs += pat(id + 'a', 52, 24, R(6, 2, 46, 20, p.hi, .3, 3) + C(46, 17, 1.8, p.k, .4)) + pat(id + 'b', 16, 16, R(1, 1, 14, 14, p.hi, d ? .1 : .28, 2)) + pat(id + 'c', 40, 30, R(4, 3, 34, 26, p.hi, .18, 2));
      far += R(0, 0, fw, 24, p.k, .12) + R(0, 0, fw, 24, u('a')) + R(0, 26, fw, lo - 26, u('b')) + R(0, lo, fw, fy - lo, p.k, .08) + R(0, lo + 4, fw, fy - lo, u('c')) + line(lo, 0, fw, p.k, .2, 4);
      for (k = 0; k <= nw; k++) {
        x = spot(k);
        if (k % 4 === 0) far += C(x, 50, 13, p.hi, .75) + '<circle cx="' + x + '" cy="50" r="13" fill="none" stroke="' + p.k + '" stroke-opacity=".3" stroke-width="2"/>' + S('M' + x + ' 50v-8M' + x + ' 50h6', p.k, .5, 1.6);
        else if (k % 4 === 1) far += win(x - 28, 32, 56, mn(40, th - 34), 0, k - 1) + P('M' + (x - 36) + ' 28h20q-6 24 0 ' + mn(48, th - 24) + 'h-20z', p.a, .35);
        else if (k % 4 === 2) { var sy = th - 18; far += R(x - 34, sy + 14, 68, 4, p.k, .3, 2) + P('M' + (x - 14) + ' ' + (sy + 14) + 'q0 -16 14 -16q14 0 14 16z', p.a, .75) + R(x - 4, sy - 6, 8, 4, p.k, .5, 2) + S('M' + (x + 12) + ' ' + (sy + 4) + 'l8 -6', p.a, .75, 3);
          for (i = 0; i < 3; i++) amb.push({ t: 'steam', x: x + 22, y: sy - 4, dl: i * .6 }); }
        else far += R(x - 26, 26, 52, fy - 26, p.hi, d ? .14 : .55, 6) + R(x - 26, 26, 52, fy - 26, p.k, .1, 6) + R(x + 16, 38, 3, 22, p.k, .35, 1);
      }
      mid += S('M14 0v20M28 0v14', p.k, .35, 1.5) + C(14, 28, 9, p.k, .35) + C(28, 21, 6, p.k, .3);
      fd = pat(id + 'f', 60, 30, P('M0 0h30v15H0zM30 15h30v15H30z', d ? '#000' : '#fff', d ? .16 : .3));
      fl = R(0, 0, w + tile, h - fy, u('f'));
    } else if (stage === 2) { // Bathroom
      defs += pat(id + 'a', 20, 20, R(1, 1, 18, 18, p.hi, d ? .16 : .36, 2));
      far += R(0, 0, fw, fy, u('a')) + R(0, lo, fw, fy - lo, p.k, .06) + line(lo, 0, fw, p.k, .14, 3);
      for (k = 0; k <= nw; k++) {
        x = spot(k);
        if (k % 4 === 0) far += R(x - 16, 18, 32, 3, p.k, .35) + P('M' + (x - 13) + ' 21h26v' + mn(40, th - 26) + 'q-13 4 -26 0z', p.a, .5);
        else if (k % 4 === 1) { var ry = mn(28, (th - 12) / 2); far += C(x, 10 + ry, 22, p.k, .22, ry) + C(x, 10 + ry, 18, d ? '#2a4a62' : '#e8f6ff', 1, ry - 4) + S('M' + (x - 8) + ' ' + n(ry) + 'l8 -6M' + (x - 9) + ' ' + n(ry + 10) + 'l14 -10', p.hi, .8, 2.5); }
        else if (k % 4 === 2) far += win(x - 20, 8, 40, mn(30, th - 10), 0, k - 2);
        else { far += P('M' + (x - 44) + ' ' + lo + 'h88v' + n(fy - lo - 4) + 'q0 4 -6 4h-76q-6 0 -6 -4z', p.hi, d ? .4 : .95) + R(x - 46, lo - 3, 92, 5, p.k, .3, 2) + C(x - 20, lo - 3, 5, '#fff', d ? .35 : .9) + C(x - 8, lo - 4, 6, '#fff', d ? .35 : .9) + C(x + 6, lo - 3, 4, '#fff', d ? .35 : .9);
          for (i = 0; i < 3; i++) amb.push({ t: 'bub', x: x - 24 + i * 14, y: lo - 8, dl: i * .8 }); amb.push({ t: 'drip', x: x + 30, y: lo - 20 }); }
      }
      mid += P('M16 ' + (fy - 8) + 'q-10 -24 4 -40q4 18 -4 40z', p.k, .3) + R(6, fy - 10, 20, 10, p.a, .6, 3);
      fd = pat(id + 'f', 22, 22, P('M11 0l11 11l-11 11l-11 -11z', '#fff', d ? .06 : .25));
      fl = R(0, 0, w + tile, h - fy, u('f'));
    } else if (stage === 3) { // Stairs
      for (k = 0; k <= nw; k++) {
        x = spot(k);
        var s = 'M' + n(x - w * .4) + ' ' + fy, st = w * .1, rs = (fy - 18) / 8;
        for (i = 0; i < 8; i++) s += 'H' + n(x - w * .4 + i * st) + 'V' + n(fy - (i + 1) * rs);
        far += P(s + 'H' + n(x + w * .45) + 'V' + fy + 'z', p.k, .1);
        if (k % 2) far += frame(x - 70, Math.max(8, th - 26), 24, 20) + frame(x - 30, Math.max(8, th - 52), 24, 20);
        else { far += win(x + 30, 6, 36, mn(40, th - 8), 1, k); amb.push({ t: 'beam', x: x + 48, y: 46 }); }
      }
      mid += R(4, lo - 40, 12, fy - lo + 40, p.a, .55, 3) + C(10, lo - 44, 8, p.a, .7) + R(w - 18, fy - 14, 10, 10, p.hi, .9, 3);
      fd = pat(id + 'f', 40, 22, R(0, 0, 40, 3, '#000', .1) + R(0, 0, 2, 22, '#000', .05));
      fl = R(0, 0, w + tile, h - fy, u('f')) + R(0, 0, w + tile, h - fy, p.a, d ? .3 : .24);
    } else { // Attic (boss: clouds, a haze)
      if (boss) amb.push({ t: 'haze', x: 0, y: fy - 22, s: fw });
      for (k = 0; k <= nw + 1; k++) { x = spot(k) - step / 2; far += P('M' + n(x - w / 2) + ' 0H' + n(x + w / 2) + 'V' + n(th * .7) + 'L' + x + ' 0L' + n(x - w / 2) + ' ' + n(th * .7) + 'z', p.k, .2) + S('M' + n(x - w / 2) + ' ' + n(th * .7) + 'L' + x + ' 0L' + n(x + w / 2) + ' ' + n(th * .7), p.k, .4, 4); }
      defs += pat(id + 'a', 48, 10, R(0, 0, 6, 10, p.k, .08));
      far += R(0, 0, fw, fy, u('a'));
      for (k = 0; k <= nw; k++) {
        x = spot(k);
        far += R(x - w * .42, lo - 14, 38, fy - lo + 14, p.k, .2, 3) + R(x + w * .2, lo, 54, fy - lo, p.a, .22, 6);
        if (k % 2 === 0) { far += C(x + 40, 40, 19, p.k, .3) + C(x + 40, 40, 15, d || boss ? '#100c22' : '#9aa0d8', .9) + (boss ? C(x + 43, 38, 5, '#f4f0d8', .3) + P('M' + (x + 25) + ' 38q8 -6 16 0q8 -6 14 2v6h-30z', p.k, .8) : k === 0 ? moon(x + 43, 38, 5) : '') + S('M' + (x + 25) + ' 40H' + (x + 55) + 'M' + (x + 40) + ' 25V55', p.k, .45, 2); }
        else { far += S('M' + (x - 20) + ' 0V30', p.k, .55, 1.5) + R(x - 24, 28, 8, 6, p.k, .6, 2) + C(x - 20, 40, 7, p.g, boss ? .5 : 1); amb.push({ t: 'bulb', x: x - 20, y: 40, s: fy - 40, m: boss ? 1 : 0 });
          for (i = 0; i < (boss ? 4 : 3); i++) amb.push({ t: 'mote', x: x - 50 + i * 22, y: 52 + (i % 2) * 16, dl: i * .7, m: boss ? 1 : 0 }); }
      }
      far += P('M0 0h30q-6 12 -30 26z', p.hi, .14);
      fd = pat(id + 'f', 38, 80, R(0, 0, 2, 80, '#000', .12) + C(8, 6, 1.2, '#000', .25));
      fl = R(0, 0, w + tile, h - fy, u('f'));
    }
    if (amb.length > 10) amb.length = 10; // shortcut: capped per stage, not per screen
    return {
      far: svg(fw, fy, '<defs>' + grad(id + 'w', p.w1, p.w2) + defs + '</defs>' + R(0, 0, fw, fy, u('w')) + far),
      mid: svg(2 * w, fy, mid + '<g transform="translate(' + n(w) + ' 0)">' + mid + '</g>'),
      floor: svg(w + tile, h - fy, '<defs>' + grad(id + 'g', p.f1, p.f2) + fd + '</defs>' + R(0, 0, w + tile, h - fy, u('g')) + fl + R(0, 0, w + tile, 3, p.hi, .35)),
      amb: amb, fw: fw, step: step, tile: tile, fy: fy, band: [top, low], lines: lines, pal: p
    };
  }
  var PQBack = { build: build, PAL: PAL, BOSS: BOSS, TILE: TILE, WALK: [.3, .6, 1], SHAKE: [.25, .5], BOSS_SHAKE: [.5, .75], BOSS_AMP: 1.5, AMP_CAP: 7 };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQBack; else root.PQBack = PQBack;
})(this);
