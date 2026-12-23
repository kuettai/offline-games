// Bug Path backgrounds (v1.165.0, design bug-path-2/backgrounds). No images, no requests.
// page(): the SVG round the board, built once per stage and size; stage 5 adds its boss touch.
// amb(): <= 18 light bits or big soft shadows on the board, right after the ground; t = UI.T (real time, stops on Pause).
(function (root) {
  'use strict';
  var PAL = { 1: ['#efe8dc', '#6b5536', '#e8c34a'], 2: ['#e6eedb', '#4f7a34', '#f2f0e4'], 3: ['#eeece6', '#5d6b7d', '#c98a5a'],
    4: ['#e2d8c6', '#5c4630', '#f3dca0'], 5: ['#e3e2dd', '#45433d', '#d9a534'], 6: ['#dfe9ef', '#56656f', '#ffffff'], 7: ['#cfd6dc', '#3c4851', '#eef2f5'] };
  function r(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }
  function f(n) { return Math.round(n * 10) / 10; }
  function G(a, s, tr) { return '<g opacity="' + a + '"' + (tr ? ' transform="' + tr + '"' : '') + '>' + s + '</g>'; }
  function T(x, y, rot) { return 'translate(' + f(x) + ' ' + f(y) + ')' + (rot ? ' rotate(' + rot + ')' : ''); }
  function rect(x, y, w, h, fill, extra) { return '<rect x="' + f(x) + '" y="' + f(y) + '" width="' + f(w) + '" height="' + f(h) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function path(d, st, w, fill) { return '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + st + '" stroke-width="' + w + '" stroke-linecap="round"/>'; }
  function C(x, y, rr, fill, ex) { return '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="' + f(rr) + '" fill="' + fill + '"' + (ex || '') + '/>'; }
  var P = {   // props: x, y = the foot; one ink at low opacity
    ruler: function (x, y, h, k) { var d = ''; for (var i = 6; i < h; i += 6) d += 'M' + f(x) + ' ' + f(y + i) + 'h' + (i % 30 ? 3 : 6); return G(0.5, rect(x, y, 9, h, k[2], ' rx="1.5"') + path(d, k[1], 0.8)); },
    note: function (x, y, k, red) { return G(0.55, rect(-22, -22, 44, 44, red ? '#fbfaf3' : '#f6e27a') + path('M-14 -8h26M-14 0h20M-14 8h24', red ? '#b3201e' : k[1], 1.4) + (red ? path('M8 -16l4 5 8-11M-16 14a6 6 0 1 0 1 0', '#b3201e', 1.6) : ''), T(x, y, -6)); },
    tuft: function (x, y, s, k) { var d = ''; for (var i = -3; i <= 3; i++) d += 'M' + f(x + i * 2 * s) + ' ' + f(y) + 'q' + f(i * s) + ' ' + f(-6 * s) + ' ' + f(i * 1.6 * s) + ' ' + f(-(9 + r(x + i) * 7) * s); return G(0.4, path(d, k[1], 1.5)); },
    daisy: function (x, y) { var s = ''; for (var i = 0; i < 6; i++) s += C(x + Math.cos(i * 1.05) * 4, y + Math.sin(i * 1.05) * 4, 2.4, '#fff'); return G(0.75, s + C(x, y, 2.4, '#e8c34a')); },
    mound: function (x, y, w) { return G(0.5, path('M' + f(x - w) + ' ' + f(y) + 'q' + f(w) + ' ' + f(-w * 1.3) + ' ' + f(w * 2) + ' 0z', '#6b4a2a', 1.2, '#9b7347') + C(x - w * 0.3, y - w * 0.4, 1.6, '#6b4a2a', ' opacity=".4"')); },
    jar: function (x, y, k) { return G(0.3, rect(x - 12, y - 30, 24, 30, 'none', ' rx="5" stroke="' + k[1] + '" stroke-width="1.6"') + rect(x - 13, y - 36, 26, 7, k[2], ' rx="2"')); },
    pot: function (x, y, k) { return G(0.4, rect(x - 20, y - 26, 40, 26, '#8d97a3', ' rx="4"') + rect(x - 24, y - 30, 48, 5, k[1], ' rx="2"') + path('M' + f(x - 16) + ' ' + f(y - 30) + 'c3 8 6 8 6 0c2 10 6 10 6 0M' + f(x + 6) + ' ' + f(y - 30) + 'c2 7 5 7 5 0', '#fff', 3)); },
    box: function (x, y, w, h, k) { return G(0.28, rect(x - w / 2, y - h, w, h, k[2], ' stroke="' + k[1] + '" stroke-width="1.4"') + path('M' + f(x - w / 2) + ' ' + f(y - h * 0.7) + 'h' + w + 'M' + f(x) + ' ' + f(y - h) + 'v' + f(h * 0.3), k[1], 1.2)); },
    web: function (x, y, sx, sy, n, k, a) { var d = '', i, q; for (i = 0; i <= 4; i++) d += 'M0 0L' + f(Math.cos(i * 0.3927) * n) + ' ' + f(Math.sin(i * 0.3927) * n);
      for (q = n * 0.3; q < n; q += n * 0.25) for (i = 0; i <= 4; i++) d += (i ? 'L' : 'M') + f(Math.cos(i * 0.3927) * q) + ' ' + f(Math.sin(i * 0.3927) * q);
      return G(a || 0.25, path(d, k[1], 1), T(x, y) + ' scale(' + sx + ' ' + sy + ')'); },
    tyre: function (x, y, k) { return G(0.22, C(x, y - 18, 18, 'none', ' stroke="' + k[1] + '" stroke-width="7"')); },
    hazard: function (y, w) { var d = ''; for (var x = -10; x < w; x += 16) d += 'M' + x + ' ' + f(y) + 'l8 -10h8l-8 10z'; return G(0.35, rect(0, y - 10, w, 10, '#d9a534') + path(d, 'none', 0, '#45433d')); },
    cloud: function (x, y, s, a, c) { return G(a, rect(x - 22 * s, y - 8 * s, 44 * s, 16 * s, c, ' rx="' + f(8 * s) + '"') + C(x - 7 * s, y - 6 * s, 9 * s, c) + C(x + 7 * s, y - 8 * s, 11 * s, c)); },
    tiles: function (x, y, w, k) { var d = ''; for (var i = 0; i * 18 < w; i++) d += 'M' + f(x + i * 18) + ' ' + f(y + 12) + 'q9 -14 18 0'; return G(0.3, path(d, k[1], 1, '#b07a5a') + rect(x, y + 12, w, 60, '#b07a5a')); },
    chimney: function (x, y, k) { return G(0.32, rect(x - 11, y - 34, 22, 34, '#a8634a') + rect(x - 14, y - 40, 28, 7, k[1])); },
  };
  function pat(wid, k) {
    var o = '<pattern id="bpp" patternUnits="userSpaceOnUse" ';
    if (wid === 1) return o + 'width="40" height="16">' + path('M0 15.5h40', k[1], 1).replace('stroke=', 'stroke-opacity=".07" stroke=') + '</pattern>';
    if (wid === 3) return o + 'width="22" height="22">' + rect(0, 0, 22, 22, 'none', ' stroke="' + k[1] + '" stroke-opacity=".12"') + '</pattern>';
    if (wid === 4) return o + 'width="30" height="30">' + path('M0.5 0v30', k[1], 1).replace('stroke=', 'stroke-opacity=".14" stroke=') + '</pattern>';
    if (wid === 5) return o + 'width="14" height="14"><circle cx="7" cy="7" r="1.4" fill="' + k[1] + '" fill-opacity=".16"/></pattern>';
    return '';
  }
  // box: { w, h, b: board [x, y, w, h], u: the free strip [top, bottom] under the tip text }
  function page(wid, boss, box) {
    var k = PAL[boss && wid === 6 ? 7 : wid] || PAL[1], W = Math.round(box.w), H = Math.round(box.h), b = box.b, L = b[0], R = b[0] + b[2], i, s = '';
    var pt = pat(wid, k), sky = wid === 6 ? '<linearGradient id="bps" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (boss ? '#aab4bd' : '#cfe2ee') + '"/><stop offset="1" stop-color="' + k[0] + '"/></linearGradient>' : '';
    s += '<defs>' + pt + sky + '</defs>' + rect(0, 0, W, H, sky ? 'url(#bps)' : k[0]) + (pt ? rect(0, 0, W, H, 'url(#bpp)') : '');
    if (wid === 1 && L >= 12) s += P.ruler(L - 12, b[1] + 8, b[3] - 16, k) + P.ruler(R + 3, b[1] + 8, b[3] - 16, k);
    if (wid === 2) for (i = 0; i < 8; i++) s += P.tuft(L - 5, b[1] + b[3] * (0.15 + i * 0.11), 0.55, k) + P.tuft(R + 5, b[1] + b[3] * (0.1 + i * 0.11), 0.55, k);
    if (wid === 4) s += P.web(0, b[1] - 4, 1, 1, 40, k) + P.web(W, b[1] - 4, -1, 1, 34, k);
    if (wid === 6) for (i = 0; i < 4; i++) s += P.cloud(r(i + 3) * W, b[1] + 30 + i * b[3] * 0.25, 0.6 + r(i) * 0.6, boss ? 0.35 : 0.8, k[2]);
    function row(x, y, w) {   // props on a floor line y, across x(0)..x(1)
      [0, function () { s += P.note(x(0.82), y - 26, k, boss); },
        function () { for (i = 0; i < w / 26; i++) s += P.tuft(x(0.04 + i * 26 / w), y, 0.9, k); s += P.daisy(x(0.2), y - 14) + P.daisy(x(0.74), y - 18) + (boss ? P.mound(x(0.42), y, 18) + P.mound(x(0.62), y, 12) : ''); },
        function () { s += rect(x(0), y - 8, w, 8, k[1], ' opacity=".12"') + P.jar(x(0.84), y - 8, k) + (boss ? P.pot(x(0.5), y - 8, k) : ''); },
        function () { s += P.box(x(0.14), y, 52, 30, k) + P.box(x(0.84), y, 44, 24, k) + (boss ? P.web(x(0.5), y - 60, 1, 1, 56, k, 0.35) + P.web(x(0.5), y - 60, -1, 1, 56, k, 0.35) : ''); },
        function () { s += P.tyre(x(0.86), y, k) + (boss ? P.hazard(y, W) : rect(x(0), y - 3, w, 3, k[1], ' opacity=".2"')); },
        function () { s += P.tiles(x(0), y - 22, w, k) + P.chimney(x(0.82), y - 22, k); }][wid]();
    }
    var u = box.u;
    if (L > 120) { row(function (q) { return Math.round(L * q); }, H - 8, L - 4); row(function (q) { return Math.round(R + 4 + (W - R - 4) * q); }, H - 8, W - R - 4); }   // landscape
    else if (u && u[1] - u[0] >= 36) row(function (q) { return Math.round(W * q); }, u[1], W);
    if (boss && wid === 6) { var d = ''; for (i = 0; i < 30; i++) d += 'M' + f(r(i * 5) * W) + ' ' + f(r(i * 7 + 1) * H) + 'l-4 12'; s += path(d, '#3c4851', 1.2).replace('stroke=', 'stroke-opacity=".18" stroke='); }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true">' + s + '</svg>';
  }
  // ---- the board ambient: soft sprites made once, then drawImage with an alpha
  var SP = {};
  function soft(rgb) { return function (g, d) { var gr = g.createRadialGradient(d / 2, d / 2, 0, d / 2, d / 2, d / 2); gr.addColorStop(0, 'rgba(' + rgb + ',1)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)'); g.fillStyle = gr; g.fillRect(0, 0, d, d); }; }
  function sprite(key, paint) { if (!SP[key] && typeof document !== 'undefined') { var c = document.createElement('canvas'); c.width = c.height = 96; paint(c.getContext('2d'), 96); SP[key] = c; } return SP[key]; }
  function wrap(v, lo, hi) { var n = hi - lo; return lo + ((v - lo) % n + n) % n; }
  function img(g, key, paint, a, x, y, w, h) { var c = sprite(key, paint); if (!c) return 0; g.globalAlpha = a; g.drawImage(c, x, y, w, h); return 1; }
  function dots(g, pts, a) { g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); pts.forEach(function (p) { g.moveTo(p[0] + 1.4, p[1]); g.arc(p[0], p[1], 1.4, 0, 7); }); g.fill(); return pts.length; }
  function amb(g, W, H, z, wid, boss, t, calm, lamps) {
    if (calm) t = 0;   // reduced motion: the rest frame
    var sp = boss ? 1.4 : 1, n = 0, i, x, y, pts = [];
    g.save();
    if (wid === 1) {   // lamp pool, 5 motes
      n += img(g, 'lamp', soft('255,214,120'), 0.16 + 0.04 * Math.sin(t * 1.05), W - z * 3.2, -z * 1.6, z * 4.6, z * 4.6);
      for (i = 0; i < 5; i++) pts.push([W - z * (0.6 + r(i) * 2.4) - Math.sin(t * 0.3 + i) * z * 0.3, wrap(z * r(i + 4) * 2.6 + t * sp * z * 0.12, 0, z * 2.6)]);
      n += dots(g, pts, 0.55);
    } else if (wid === 2) {   // leaf shadows, 3 seed fluffs, drifting left
      for (i = 0; i < 2; i++) n += img(g, 'leaf', soft('20,40,10'), 0.1, wrap(W * (0.2 + i * 0.6) - t * sp * z * 0.22, -z * 3, W + z), H * (0.18 + i * 0.5), z * 3.2, z * 2);
      for (i = 0; i < 3; i++) pts.push([wrap(W * r(i + 2) - t * sp * z * 0.35, -z, W + z), H * (0.2 + 0.3 * i) - Math.sin(t * 0.8 + i * 2) * z * 0.3]);
      n += dots(g, pts, 0.85);
    } else if (wid === 3) {   // 3 steam wisps rise
      for (i = 0; i < 3; i++) { var p = wrap(t * sp / 4 + i / 3, 0, 1), s2 = z * (0.8 + p * 0.6); n += img(g, 'steam', soft('255,255,255'), 0.55 * Math.sin(p * Math.PI), W * (0.4 + i * 0.12) + Math.sin(t * 1.3 + i) * z * 0.25 - z * 0.5, H - p * z * 3.2 - z * 0.5, s2, s2); }
    } else if (wid === 4) {   // motes in lamp light only, 18 at most
      (lamps || []).slice(0, 6).forEach(function (L, j) { for (var m = 0; m < 3; m++) { var an = t * sp * 0.25 + m * 2.1 + j, rr = L[2] * (0.3 + 0.5 * r(m + j * 3)); pts.push([L[0] + Math.cos(an) * rr, L[1] + Math.sin(an * 1.3) * rr * 0.7]); } });
      n += dots(g, pts, 0.75);
    } else if (wid === 5) {   // a pale beam (it lightens, so never reads as oil), 5 motes
      g.translate(W * 0.62, -z * 0.4); g.rotate(0.35); n += img(g, 'beam', soft('255,250,232'), 0.22 + 0.04 * Math.sin(t * 0.7), -z * 1.3, 0, z * 2.6, z * 7);
      for (i = 0; i < 5; i++) pts.push([(r(i + 5) - 0.5) * z * 1.6 + Math.sin(t * 0.5 + i) * z * 0.15, wrap(z * 7 * r(i + 11) + t * sp * z * 0.1, 0, z * 7)]);
      n += dots(g, pts, 0.7);
    } else if (wid === 6) {   // cloud shadows drift left, with the wind
      for (i = 0; i < (boss ? 3 : 2); i++) n += img(g, 'cloud', soft('20,30,40'), boss ? 0.12 : 0.08, wrap(W * (0.1 + i * 0.45) - t * z * (boss ? 0.5 : 0.25), -z * 4, W + z), H * (0.08 + i * 0.32), z * 4.2, z * 2.6);
    }
    g.restore();
    return n;
  }
  // Storm Roof: the page (never the board) brightens 0.25 s every 14 s; none under reduced motion
  function flash(t, calm) { var p = (t % 14) / 0.25; return calm || p >= 1 ? 0 : Math.round(220 * Math.sin(p * Math.PI)) / 1000; }
  // kit: the drawing helpers, for ui/house.js's room scenes (v1.169.0)
  var API = { page: page, amb: amb, flash: flash, PAL: PAL, kit: { P: P, pat: pat, G: G, T: T, rect: rect, path: path, f: f, r: r } };
  if (typeof module === 'object' && module.exports) module.exports = API; else root.BugPathBG = API;
})(this);
