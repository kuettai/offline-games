// Spot the Difference drawing: SVG from a level (SpotDiff.makeLevel), with Rough.js
// (js/vendor/rough.min.js). Each object kind is one small draw function in a local box (origin bottom
// centre, up is negative y). A "kit" turns its shapes into ink for the style:
//   Ink Sketch: loose Rough.js outlines (two strokes), colour fills that slip past the line,
//     hatched shadows, googly eyes.
//   Halftone Line: one ink on paper; tones are dot patterns (#sd-htl, #sd-htm in index.html), thin
//     outlines with one small gap each, and a soft wobble filter (#sd-wob).
// Every object has its own drawing seed, so it draws the same in both pictures.
(function (root) {
  'use strict';
  var SD = root.SpotDiff;
  var gen = null;
  function G() { return gen || (gen = root.rough.generator()); }

  function mulberry32(a) { return SD.mulberry32(a); }
  // shapes
  function R(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function T(cx, yb, wb, wt, h) { return [[cx - wb / 2, yb], [cx + wb / 2, yb], [cx + wt / 2, yb - h], [cx - wt / 2, yb - h]]; }
  function arc(cx, cy, rx, ry, a0, a1, n) { var p = []; for (var i = 0; i <= n; i++) { var a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; p.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]); } return p; }
  function RR(x0, y0, x1, y1, r) { return [].concat(arc(x1 - r, y0 + r, r, r, 270, 360, 3), arc(x1 - r, y1 - r, r, r, 0, 90, 3), arc(x0 + r, y1 - r, r, r, 90, 180, 3), arc(x0 + r, y0 + r, r, r, 180, 270, 3)); }
  function star(cx, cy, ro, ri, k) { k = k || 5; var p = []; for (var i = 0; i < 2 * k; i++) { var a = (-90 + i * 180 / k) * Math.PI / 180, r = i % 2 ? ri : ro; p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return p; }
  function leaf(x0, y0, x1, y1, w) { var mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w; return [[x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx * 0.4, my - ny * 0.4]]; }

  // Halftone: each colour name becomes paper (P), light dots (HL), mid dots (HM) or ink (K).
  var HT_TONE = { p: 'P', l: 'HL', m: 'HM', k: 'K', white: 'P', cream: 'P', sky: 'P', wall: 'P', tile: 'P',
    yellow: 'HL', sand: 'HL', wood: 'HL', woodl: 'P', pink: 'HL', grass: 'HL',
    red: 'HM', green: 'HM', blue: 'HM', teal: 'HM', metal: 'HM', sea: 'HM', leaf: 'K', dark: 'K' };
  function rd(d) { return d.replace(/(\d+\.\d)\d+/g, '$1'); }

  function Kit(style, seed, s) {
    var out = [], n = 0, ink = style === 'ink', R0 = mulberry32(seed ^ 0x9e3779b9), g = G();
    function sd() { n++; return (seed * 31 + n * 977) % 2147483646 + 1; }
    function emit(dr, extra) {
      g.toPaths(dr).forEach(function (p) {
        if (p.fill && p.fill !== 'none') out.push('<path d="' + rd(p.d) + '" class="f-' + p.fill + '"/>');
        else if (p.stroke && p.stroke !== 'none') out.push('<path d="' + rd(p.d) + '" class="s-' + p.stroke + '" stroke-width="' + (+p.strokeWidth.toFixed(2)) + '"' + (extra || '') + '/>');
      });
    }
    function tok(c) { return ink ? c : (HT_TONE[c] || 'HL'); }
    function gap() { var a = Math.round(20 + R0() * 60); return ' pathLength="100" stroke-dasharray="' + a + ' 5 100"'; }
    function outline(make) {
      if (ink) emit(make({ stroke: 'K', strokeWidth: 2.1 / s, roughness: 1.25, bowing: 1.1, seed: sd() }));
      else emit(make({ stroke: 'K', strokeWidth: 1.9 / s, roughness: 0.55, bowing: 0.6, disableMultiStroke: true, seed: sd() }), gap());
    }
    function fillOnly(make, c) {
      emit(make({ fill: tok(c), fillStyle: 'solid', stroke: 'none', roughness: ink ? 0.9 : 0.4, seed: sd() }));
    }
    var off = ink ? 1.7 / s : 0;
    function sh(pts) { return pts.map(function (p) { return [p[0] + off, p[1] + off * 0.8]; }); }
    function lineOpts(w) { return ink ? { stroke: 'K', strokeWidth: 2 * w / s, roughness: 1.1, seed: sd() } : { stroke: 'K', strokeWidth: 1.8 * w / s, roughness: 0.5, disableMultiStroke: true, seed: sd() }; }
    var S = {
      fill: function (pts, c) { fillOnly(function (o) { return g.polygon(pts, o); }, c); },
      poly: function (pts, c) { if (c) fillOnly(function (o) { return g.polygon(sh(pts), o); }, c); outline(function (o) { return g.polygon(pts, o); }); },
      ell: function (cx, cy, w, h, c) { if (c) fillOnly(function (o) { return g.ellipse(cx + off, cy + off * 0.8, w, h, o); }, c); outline(function (o) { return g.ellipse(cx, cy, w, h, o); }); },
      line: function (pts, w) { emit(g.linearPath(pts, lineOpts(w || 1))); },
      curve: function (pts, w) { emit(g.curve(pts, lineOpts(w || 1))); },
      dot: function (cx, cy, r, c) { out.push('<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" class="f-' + (c ? tok(c) : 'K') + '"/>'); },
      shade: function (pts) {
        if (ink) emit(g.polygon(pts, { fill: 'K', fillStyle: 'hachure', hachureAngle: -58, hachureGap: 3.6 / s, fillWeight: 0.9 / s, stroke: 'none', roughness: 0.8, seed: sd() }));
        else emit(g.polygon(pts, { fill: 'HM', fillStyle: 'solid', stroke: 'none', roughness: 0.3, seed: sd() }));
      },
      shadeEll: function (cx, cy, w, h) {
        if (ink) emit(g.ellipse(cx, cy, w, h, { fill: 'K', fillStyle: 'hachure', hachureAngle: -58, hachureGap: 3.4 / s, fillWeight: 0.9 / s, stroke: 'none', roughness: 0.7, seed: sd() }));
        else emit(g.ellipse(cx, cy, w, h, { fill: 'HM', fillStyle: 'solid', stroke: 'none', roughness: 0.3, seed: sd() }));
      },
      eyes: function (cx, cy, r) {   // ink: a googly pair; halftone: plain dots
        if (!ink) { S.dot(cx - r * 0.8, cy, Math.max(1.6, r * 0.32)); S.dot(cx + r * 0.8, cy, Math.max(1.6, r * 0.32)); return; }
        var r2 = r * 0.86, lx = cx - r * 0.82, rx = cx + r * 0.92, dx = (R0() - 0.5) * r * 0.5;
        S.ell(lx, cy, r * 2, r * 2, 'white'); S.ell(rx, cy - r * 0.1, r2 * 2, r2 * 2, 'white');
        S.dot(lx + dx, cy + r * 0.25, r * 0.48); S.dot(rx + dx, cy + r * 0.15, r2 * 0.48);
        S.dot(lx + dx - r * 0.18, cy + r * 0.08, r * 0.14, 'white'); S.dot(rx + dx - r * 0.16, cy, r2 * 0.14, 'white');
      }
    };
    S.end = function () { return out.join(''); };
    return S;
  }

  // ---- object kinds: draw(S, c) ----
  var D = {
    jar: function (S, c) { S.poly(R(-13, -34, 13, 0), c); S.poly(R(-15, -40, 15, -33), 'wood'); S.poly(R(-8, -25, 8, -12), 'white'); S.shade(R(7, -32, 13, -2)); },
    mug: function (S, c) { S.ell(10, -15, 18, 16, null); S.poly(R(-17, -28, 8, 0), c); S.shade(R(2, -26, 8, -2)); },
    kettle: function (S, c) { S.curve([[-12, -31], [-9, -45], [8, -45], [11, -31]], 1.4); S.poly([[15, -10], [27, -27], [24, -29], [13, -21]], c); S.poly([[-21, 0], [21, 0], [16, -31], [-16, -31]], c); S.ell(0, -32, 16, 6, 'dark'); S.poly(R(-23, -5, 23, 0), 'dark'); S.eyes(-3, -18, 6.5); },
    plant: function (S, c) { S.ell(-8, -34, 14, 26, 'leaf'); S.ell(9, -36, 14, 28, 'leaf'); S.ell(0, -41, 12, 22, 'green'); S.poly(T(0, 0, 20, 28, 22), c); S.shade(R(5, -20, 11, -2)); },
    bottle: function (S, c) { S.poly([[-9, 0], [9, 0], [9, -30], [4, -38], [4, -46], [-4, -46], [-4, -38], [-9, -30]], c); S.poly(R(-5, -52, 5, -46), 'dark'); S.poly(R(-9, -22, 9, -12), 'white'); },
    bowl: function (S, c) { S.ell(-10, -22, 16, 16, 'red'); S.ell(7, -24, 16, 16, 'yellow'); S.ell(-1, -27, 13, 13, 'green'); S.poly(arc(0, -16, 24, 16, 0, 180, 10), c); },
    toaster: function (S, c) { S.poly(R(-17, -38, -5, -33), 'dark'); S.poly(R(3, -38, 15, -33), 'dark'); S.poly(RR(-24, -35, 24, 0, 7), c); S.poly(R(24, -24, 31, -19), 'dark'); S.shade(R(14, -30, 21, -4)); },
    clock: function (S, c) { S.ell(0, -21, 42, 42, c); S.ell(0, -21, 31, 31, 'white'); S.line([[0, -21], [0, -33]], 1.2); S.line([[0, -21], [10, -16]], 1.2); S.dot(0, -21, 2); S.dot(0, -34.5, 1.2); S.dot(13.5, -21, 1.2); S.dot(-13.5, -21, 1.2); S.dot(0, -7.5, 1.2); },
    pan: function (S, c) { S.poly(R(11, -18, 31, -12), 'wood'); S.ell(-6, -16, 38, 30, c); S.ell(-6, -16, 27, 20, 'dark'); S.dot(28, -15, 1.6, 'white'); },
    frame: function (S, c) { S.poly(R(-24, -40, 24, 0), 'wood'); S.poly(R(-19, -35, 19, -5), 'sky'); S.poly([[-19, -5], [-7, -23], [3, -13], [10, -20], [19, -5]], c); S.ell(10, -28, 8, 8, 'yellow'); },
    cat: function (S, c) { S.shadeEll(4, 0, 52, 7); S.curve([[24, -8], [35, -14], [34, -30], [27, -35]], 2.2); S.ell(5, -15, 46, 28, c); S.ell(-8, -2, 11, 6, c); S.ell(14, -2, 11, 6, c); S.poly([[-31, -35], [-29, -48], [-21, -40]], c); S.poly([[-16, -40], [-8, -48], [-6, -35]], c); S.ell(-18, -28, 28, 26, c); S.eyes(-18, -30, 5); },
    stool: function (S, c) { S.line([[-13, -48], [-18, 0]], 1.3); S.line([[13, -48], [18, 0]], 1.3); S.line([[-15, -20], [15, -20]], 1); S.poly(RR(-20, -56, 20, -46, 4), c); },
    bin: function (S, c) { S.poly(T(0, 0, 26, 32, 40), c); S.line([[-6, -36], [-5, -4]], 0.7); S.line([[6, -36], [5, -4]], 0.7); S.poly(RR(-18, -46, 18, -40, 3), c); S.shade(R(8, -38, 13, -2)); },
    tree: function (S, c) { S.shadeEll(0, 0, 44, 7); S.poly(T(0, 0, 14, 9, 52), 'wood'); S.ell(-15, -60, 40, 38, c); S.ell(15, -62, 40, 38, c); S.ell(0, -86, 46, 42, c); S.shadeEll(12, -52, 24, 12); },
    bush: function (S, c) { S.ell(-14, -12, 28, 24, c); S.ell(13, -13, 28, 26, c); S.ell(0, -19, 30, 24, c); },
    lamp: function (S, c) { S.poly(R(-2.5, -80, 2.5, -4), 'dark'); S.poly(T(0, 0, 14, 8, 6), 'dark'); S.poly([[-10, -80], [10, -80], [6, -95], [-6, -95]], c); S.poly([[-8, -95], [8, -95], [0, -100]], 'dark'); },
    sign: function (S, c) { S.poly(R(-3, -40, 3, 0), 'wood'); S.poly([[-19, -53], [9, -53], [20, -44], [9, -35], [-19, -35]], c); S.line([[-12, -44], [4, -44]], 0.8); },
    bench: function (S, c) { S.line([[-34, -12], [-36, 0]], 1.3); S.line([[34, -12], [36, 0]], 1.3); S.line([[-30, -28], [-30, -14]], 1.2); S.line([[30, -28], [30, -14]], 1.2); S.poly(R(-41, -38, 41, -28), c); S.poly(R(-43, -18, 43, -12), c); },
    duck: function (S, c) { S.shadeEll(3, 0, 30, 5); S.poly([[16, -14], [22, -20], [19, -10]], c); S.ell(4, -11, 32, 20, c); S.ell(-10, -23, 17, 17, c); S.poly([[-18, -25], [-25, -22], [-18, -19]], 'wood'); S.curve([[0, -13], [8, -9], [14, -13]], 0.9); S.eyes(-11, -26, 3.4); },
    ball: function (S, c) { S.ell(0, -13, 26, 26, c); S.curve([[-12, -16], [0, -10], [12, -16]], 0.9); S.curve([[-4, -25], [1, -13], [-4, -1]], 0.9); },
    flowers: function (S, c) { S.line([[-8, 0], [-9, -20]], 0.9); S.line([[0, 0], [1, -26]], 0.9); S.line([[8, 0], [9, -18]], 0.9); S.poly(leaf(0, -4, 9, -12, 3), 'leaf'); S.ell(-9, -23, 11, 11, c); S.ell(1, -29, 11, 11, c); S.ell(9, -21, 11, 11, c); S.dot(-9, -23, 1.8, 'yellow'); S.dot(1, -29, 1.8, 'yellow'); S.dot(9, -21, 1.8, 'yellow'); },
    kite: function (S, c) { S.curve([[0, -20], [8, -13], [1, -7], [12, 0]], 0.9); S.poly([[0, -56], [14, -40], [0, -20], [-14, -40]], c); S.line([[0, -56], [0, -20]], 0.7); S.line([[-14, -40], [14, -40]], 0.7); },
    cloud: function (S) { S.ell(-18, -12, 30, 22, 'white'); S.ell(17, -12, 32, 22, 'white'); S.ell(0, -17, 36, 28, 'white'); },
    sun: function (S) { for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4; S.line([[Math.cos(a) * 16, -23 + Math.sin(a) * 16], [Math.cos(a) * 22, -23 + Math.sin(a) * 22]], 0.9); } S.ell(0, -23, 26, 26, 'yellow'); },
    bird: function (S) { S.curve([[-14, -7], [-7, -13], [0, -6]], 0.9); S.curve([[0, -6], [7, -13], [14, -7]], 0.9); S.dot(-1, -6, 2.2); },
    umbrella: function (S, c) { S.shadeEll(0, 0, 50, 7); S.line([[5, 0], [-5, -66]], 1.4); S.poly(arc(-6, -66, 38, 18, 180, 360, 12), c); S.poly([[-6, -84], [-20, -82], [-26, -66], [-12, -66]], 'white'); S.poly([[-6, -84], [8, -82], [14, -66], [0, -66]], 'white'); S.dot(-6, -85, 2); },
    castle: function (S, c) { S.line([[0, -40], [0, -48]], 0.8); S.poly([[0, -48], [8, -45], [0, -42]], 'red'); S.poly([[-26, 0], [-26, -34], [-22, -34], [-22, -30], [-18, -30], [-18, -34], [-14, -34], [-14, -22], [-7, -22], [-7, -40], [7, -40], [7, -22], [14, -22], [14, -34], [18, -34], [18, -30], [22, -30], [22, -34], [26, -34], [26, 0]], c); S.poly([[-5, 0], [-5, -8], [0, -13], [5, -8], [5, 0]], 'dark'); },
    chair: function (S, c) { S.line([[-20, 0], [10, -41]], 1.2); S.line([[20, 0], [-5, -22]], 1.2); S.line([[-14, 0], [16, 0]], 0.8); S.poly([[-15, -9], [5, -37], [13, -33], [-4, -5]], c); },
    palm: function (S, c) { S.shadeEll(4, 0, 40, 6); S.poly([[-5, 0], [7, 0], [13, -50], [18, -100], [12, -101], [5, -50]], 'wood'); S.poly(leaf(15, -102, -32, -104, 7), c); S.poly(leaf(15, -102, -26, -84, 6), c); S.poly(leaf(15, -102, 36, -110, 6), c); S.poly(leaf(15, -102, 36, -84, 6), c); S.poly(leaf(15, -102, 8, -121, 5), c); S.ell(12, -96, 7, 7, 'dark'); S.ell(19, -95, 7, 7, 'dark'); },
    boat: function (S, c) { S.line([[0, -12], [0, -46]], 1); S.poly([[3, -44], [25, -16], [3, -16]], 'white'); S.poly([[-28, -12], [28, -12], [20, 0], [-22, 0]], c); S.line([[-24, -6], [24, -6]], 0.6); },
    gull: function (S) { S.curve([[-15, -6], [-8, -13], [0, -6]], 0.9); S.curve([[0, -6], [7, -13], [15, -7]], 0.9); S.poly([[-2, -6], [-5, -4], [-2, -3]], 'yellow'); },
    bucket: function (S, c) { S.line([[12, 0], [19, -31]], 1.1); S.poly([[17, -28], [23, -34], [22, -24]], 'dark'); S.curve([[-13, -22], [-6, -32], [6, -32], [13, -22]], 0.9); S.poly(T(-1, 0, 20, 27, 22), c); S.line([[-12, -18], [10, -18]], 0.6); },
    crab: function (S, c) { S.line([[-12, -4], [-21, 0]], 0.9); S.line([[12, -4], [21, 0]], 0.9); S.line([[-8, -14], [-17, -20]], 0.9); S.line([[8, -14], [17, -20]], 0.9); S.ell(-19, -21, 11, 10, c); S.ell(19, -21, 11, 10, c); S.ell(0, -10, 32, 18, c); S.line([[-4, -17], [-5, -24]], 0.8); S.line([[4, -17], [5, -24]], 0.8); S.dot(-5, -25, 2.2); S.dot(5, -25, 2.2); },
    shell: function (S, c) { S.poly([[-10, 0]].concat(arc(2, -4, 13, 16, 200, 350, 9)), c); S.line([[-10, 0], [-6, -14]], 0.6); S.line([[-10, 0], [2, -19]], 0.6); S.line([[-10, 0], [9, -15]], 0.6); },
    star: function (S, c) { S.poly(star(0, -15, 15, 6.5), c); S.dot(0, -15, 1.5); },
    lantern: function (S, c) { S.line([[0, -50], [0, -37]], 0.8); S.poly(R(-6, -38, 6, -34), 'dark'); S.ell(0, -21, 22, 28, c); S.curve([[-4, -34], [-7, -21], [-4, -8]], 0.6); S.curve([[4, -34], [7, -21], [4, -8]], 0.6); S.poly(R(-5, -8, 5, -4), 'dark'); S.line([[0, -4], [0, 0]], 0.8); },
    pennant: function (S, c) { S.line([[-16, -50], [-16, -12]], 1); S.poly([[-16, -42], [19, -33], [-16, -22]], c); S.dot(-16, -50, 1.6); },
    crate: function (S, c) { S.ell(-15, -30, 16, 16, c); S.ell(15, -30, 16, 16, c); S.ell(0, -33, 16, 16, c); S.poly(R(-26, -26, 26, 0), 'wood'); S.line([[-24, -13], [24, -13]], 0.7); S.line([[-12, -24], [-12, -2]], 0.6); S.line([[12, -24], [12, -2]], 0.6); },
    basket: function (S, c) { S.curve([[-18, -20], [-10, -36], [6, -36], [12, -24]], 1.1); S.ell(-7, -24, 14, 14, c); S.ell(7, -25, 14, 14, c); S.poly(T(0, 0, 32, 44, 20), 'wood'); S.line([[-19, -10], [19, -10]], 0.6); },
    melon: function (S, c) { S.ell(0, -14, 42, 28, c); S.curve([[-12, -26], [-16, -14], [-12, -2]], 0.7); S.curve([[0, -28], [0, -14], [0, 0]], 0.7); S.curve([[12, -26], [16, -14], [12, -2]], 0.7); },
    fish: function (S, c) { S.poly([[18, -11], [26, -20], [26, -2]], c); S.poly([[-21, -11], [-9, -19], [9, -18], [19, -11], [9, -3], [-9, -2]], c); S.curve([[-12, -17], [-9, -11], [-12, -4]], 0.6); S.dot(-15, -12, 1.7); },
    scale: function (S, c) { S.poly(R(-15, -6, 15, 0), 'dark'); S.poly(R(-3, -12, 3, -6), 'dark'); S.ell(0, -25, 28, 28, c); S.ell(0, -25, 19, 19, 'white'); S.line([[0, -25], [7, -31]], 1); S.poly([[-20, -46], [20, -46], [14, -52], [-14, -52]], 'metal'); S.line([[0, -39], [0, -46]], 1); },
    sack: function (S, c) { S.poly([[-20, 0], [20, 0], [22, -26], [11, -40], [-11, -40], [-22, -26]], c); S.poly([[-10, -40], [-15, -50], [0, -43], [13, -50], [10, -40]], c); S.line([[-11, -40], [11, -40]], 1.3); S.shade([[10, -34], [19, -24], [17, -2], [11, -2]]); },
    // v1.60.0
    sunflower: function (S, c) { S.line([[0, 0], [2, -46]], 1.2); S.poly(leaf(1, -16, 14, -27, 5), 'leaf'); S.poly(leaf(1, -24, -11, -31, 4), 'leaf'); S.poly(star(3, -54, 16, 10, 7), c); S.ell(3, -54, 13, 13, 'wood'); S.dot(5, -56, 1.4); },
    birdhouse: function (S, c) { S.poly(R(-3, -40, 3, 0), 'wood'); S.poly(R(-14, -60, 14, -38), c); S.poly([[-18, -59], [0, -72], [18, -59]], 'dark'); S.dot(0, -50, 4); S.line([[-3, -42], [3, -42]], 1); },
    can: function (S, c) { S.curve([[-14, -24], [-24, -18], [-14, -6]], 1.3); S.poly([[10, -8], [22, -27], [19, -29], [8, -17]], c); S.ell(22, -30, 7, 7, 'dark'); S.poly(R(-14, -28, 10, 0), c); S.shade(R(4, -26, 10, -2)); },
    snail: function (S, c) { S.poly([[-20, 0], [16, 0], [18, -5], [-13, -6], [-17, -10]], 'woodl'); S.ell(3, -13, 26, 26, c); S.curve([[3, -13], [8, -15], [6, -21], [-1, -19], [-3, -12], [3, -6], [11, -10]], 0.8); S.line([[-16, -9], [-19, -20]], 0.7); S.dot(-19, -21, 1.8); },
    books: function (S, c) { S.poly(R(-22, -30, -12, 0), c); S.poly(R(-11, -34, -1, 0), 'blue'); S.poly(R(0, -28, 9, 0), 'yellow'); S.poly([[10, 0], [19, 0], [23, -31], [14, -32]], 'red'); S.line([[-20, -24], [-14, -24]], 0.6); S.line([[-9, -28], [-3, -28]], 0.6); },
    teddy: function (S, c) { S.ell(-11, -40, 12, 12, c); S.ell(11, -40, 12, 12, c); S.ell(0, -12, 30, 24, c); S.ell(-15, -15, 10, 14, c); S.ell(15, -15, 10, 14, c); S.ell(0, -32, 26, 24, c); S.ell(0, -28, 10, 7, 'cream'); S.dot(-5, -35, 1.8); S.dot(5, -35, 1.8); S.dot(0, -30, 1.6); },
    blocks: function (S, c) { S.poly(R(-24, -18, -6, 0), c); S.poly(R(-5, -18, 13, 0), 'yellow'); S.poly(R(-15, -36, 3, -18), 'blue'); S.poly([[15, 0], [25, 0], [20, -12]], 'red'); S.ell(-15, -9, 7, 7, null); },
    drum: function (S, c) { S.line([[6, -31], [15, -36]], 1); S.line([[-6, -31], [-15, -36]], 1); S.poly(R(-18, -30, 18, -4), c); S.line([[-18, -26], [-9, -8], [0, -26], [9, -8], [18, -26]], 0.7); S.ell(0, -4, 36, 7, c); S.ell(0, -30, 36, 10, 'white'); },
    buoy: function (S, c) { S.line([[0, -28], [0, -38]], 1); S.dot(0, -38, 2.5, 'yellow'); S.ell(0, -5, 26, 8, c); S.poly(T(0, -6, 24, 12, 22), c); S.poly(R(-8.5, -20, 8.5, -15), 'white'); },
    anchor: function (S, c) { S.ell(0, -41, 9, 9, null); S.poly(R(-2.5, -37, 2.5, -6), c); S.poly(R(-10, -34, 10, -30), c); S.curve([[-17, -14], [-12, -3], [0, 0], [12, -3], [17, -14]], 2); S.poly([[-17, -14], [-19, -21], [-12, -16]], c); S.poly([[17, -14], [19, -21], [12, -16]], c); },
    teacup: function (S, c) { S.ell(0, -3, 40, 6, 'white'); S.ell(14, -15, 9, 9, null); S.poly([[-13, -22], [13, -22], [9, -5], [-9, -5]], c); S.curve([[-3, -24], [-6, -21], [-3, -18]], 0.6); },
    cake: function (S, c) { S.ell(0, -2, 44, 6, 'white'); S.poly(R(-18, -20, 18, -3), c); S.poly([[-19, -21], [19, -21], [19, -15], [12, -12], [6, -16], [0, -12], [-7, -16], [-13, -12], [-19, -15]], 'white'); S.poly(R(-2, -33, 2, -22), 'red'); S.ell(0, -36, 4, 6, 'yellow'); }
  };

  // ---- backdrops ----
  var BG = {
    kitchen: function (S) {
      S.fill(R(-5, 140, 405, 201), 'tile');
      for (var y = 158; y < 200; y += 19) S.line([[0, y], [400, y]], 0.35);
      for (var x = 12; x < 400; x += 38) S.line([[x, 141], [x, 199]], 0.35);
      S.poly(R(18, 110, 382, 118), 'wood'); S.poly([[60, 118], [72, 118], [60, 130]], 'wood'); S.poly([[340, 118], [328, 118], [340, 130]], 'wood');
      S.fill(R(-5, 210, 405, 305), 'cream'); S.poly(R(-6, 200, 406, 212), 'wood');
      [12, 108, 204, 300].forEach(function (x) { S.poly(R(x, 221, x + 88, 284), null); S.dot(x + (x < 200 ? 80 : 8), 252, 2.4, 'dark'); });
      S.fill(R(-5, 292, 405, 305), 'wood'); S.line([[0, 292], [400, 292]], 0.8);
    },
    park: function (S) {
      S.fill(R(-5, -5, 405, 190), 'sky'); S.poly([[-8, 182], [90, 166], [200, 176], [300, 160], [408, 172], [408, 306], [-8, 306]], 'grass');
      S.poly([[-8, 236], [120, 226], [260, 242], [408, 228], [408, 254], [260, 268], [120, 252], [-8, 262]], 'sand');
      [[40, 212], [170, 206], [330, 214], [70, 282], [220, 292], [360, 280]].forEach(function (p) { S.line([[p[0] - 4, p[1]], [p[0], p[1] - 7], [p[0] + 3, p[1] - 2], [p[0] + 7, p[1] - 8]], 0.6); });
    },
    garden: function (S) {
      S.fill(R(-5, -5, 405, 200), 'sky');
      S.poly(R(-6, 148, 406, 154), 'wood'); S.poly(R(-6, 174, 406, 180), 'wood');
      for (var x = 6; x < 400; x += 28) S.poly([[x, 196], [x, 140], [x + 8, 132], [x + 16, 140], [x + 16, 196]], 'white');
      S.poly([[-8, 192], [110, 186], [240, 194], [408, 186], [408, 306], [-8, 306]], 'grass');
      S.poly([[-8, 246], [140, 240], [300, 250], [408, 244], [408, 258], [300, 264], [140, 254], [-8, 260]], 'woodl');
      [[30, 222], [190, 216], [350, 226], [90, 282], [260, 292]].forEach(function (p) { S.line([[p[0] - 4, p[1]], [p[0], p[1] - 7], [p[0] + 3, p[1] - 2], [p[0] + 7, p[1] - 8]], 0.6); });
    },
    playroom: function (S) {
      for (var x = 20; x < 400; x += 40) S.line([[x, 0], [x, 232]], 0.3);
      S.poly(R(26, 160, 374, 168), 'wood'); S.poly([[70, 168], [82, 168], [70, 180]], 'wood'); S.poly([[330, 168], [318, 168], [330, 180]], 'wood');
      S.fill(R(-5, 232, 405, 305), 'woodl'); S.line([[0, 232], [400, 232]], 1);
      for (var y = 250; y < 300; y += 18) S.line([[0, y], [400, y]], 0.35);
      S.ell(200, 284, 320, 34, 'cream');
    },
    beach: function (S) {
      S.poly([[-8, 114], [408, 114], [408, 180], [-8, 180]], 'sea');
      [[30, 128], [150, 140], [260, 126], [340, 150], [90, 160]].forEach(function (p) { S.curve([[p[0], p[1]], [p[0] + 10, p[1] - 4], [p[0] + 20, p[1]], [p[0] + 30, p[1] - 4]], 0.7); });
      S.poly([[-8, 176], [80, 170], [200, 178], [320, 168], [408, 174], [408, 306], [-8, 306]], 'sand');
      [[50, 250], [140, 262], [300, 246], [380, 262], [210, 236]].forEach(function (p) { S.dot(p[0], p[1], 1.4); S.dot(p[0] + 5, p[1] + 2, 1); });
    },
    market: function (S) {
      S.poly(R(10, 32, 18, 306), 'wood'); S.poly(R(382, 32, 390, 306), 'wood');
      for (var x = 0; x < 400; x += 40) { var tn = (x / 40) % 2 ? 'p' : 'k'; S.poly([[x, -4], [x + 40, -4], [x + 40, 28]].concat(arc(x + 20, 28, 20, 8, 0, 180, 8)), tn); }
      S.poly(R(18, 180, 382, 188), 'wood'); S.poly(R(22, 188, 378, 252), 'l'); S.line([[22, 209], [378, 209]], 0.6); S.line([[22, 230], [378, 230]], 0.6);
      S.line([[-5, 292], [405, 292]], 0.9);
    },
    harbour: function (S) {
      S.poly([[-8, 118], [408, 118], [408, 256], [-8, 256]], 'sea');
      [[20, 136], [130, 196], [250, 140], [330, 210], [70, 230], [200, 236]].forEach(function (p) { S.curve([[p[0], p[1]], [p[0] + 10, p[1] - 4], [p[0] + 20, p[1]], [p[0] + 30, p[1] - 4]], 0.7); });
      S.poly(R(-6, 248, 406, 306), 'wood');
      for (var x = 34; x < 400; x += 52) S.line([[x, 250], [x, 300]], 0.5);
      [24, 140, 260, 376].forEach(function (x) { S.poly(R(x - 5, 236, x + 5, 252), 'dark'); });
    },
    cafe: function (S) {
      for (var x = 10; x < 400; x += 22) S.line([[x, 96], [x, 180]], 0.3);
      S.line([[0, 96], [400, 96]], 0.7);
      S.poly(R(18, 182, 382, 190), 'wood'); S.poly(R(22, 190, 378, 254), 'l');
      [22, 140, 260].forEach(function (x) { S.poly(R(x + 10, 198, x + 108, 246), null); });
      S.line([[-5, 292], [405, 292]], 0.9);
      for (var y = 0; y < 3; y++) S.line([[-5, 296 + y * 4], [405, 296 + y * 4]], 0.25);
    }
  };

  // ---- whole pictures ----
  function itemSVG(style, it) {
    var S = Kit(style, it.seed, it.s);
    D[it.kind](S, it.col);
    var sx = it.flip ? -it.s : it.s;
    return '<g transform="translate(' + it.x.toFixed(1) + ' ' + it.y.toFixed(1) + ') scale(' + sx.toFixed(3) + ' ' + it.s.toFixed(3) + ')">' + S.end() + '</g>';
  }
  var bgCache = {};
  function bgSVG(theme) {
    if (bgCache[theme]) return bgCache[theme];
    var th = SD.THEMES[theme], S = Kit(th.style, 4242 + th.salt, 1);
    BG[theme](S);
    return (bgCache[theme] = S.end());
  }
  // The found circles (hidden until found): one group per difference, a moved thing has two.
  function ringsSVG(level) {
    var g = G(), out = [];
    level.diffs.forEach(function (d, i) {
      var s = '<g class="hit" data-i="' + i + '">';
      d.rings.forEach(function (r, j) {
        g.toPaths(g.ellipse(r.cx, r.cy, r.rx * 2, r.ry * 2, { stroke: 'X', strokeWidth: 3, roughness: 1.4, bowing: 1.5, seed: 77 + i * 13 + j }))
          .forEach(function (p) { s += '<path d="' + rd(p.d) + '" pathLength="100"/>'; });
      });
      out.push(s + '</g>');
    });
    return out.join('');
  }
  // One picture: 'L' (the first) or 'R' (the changed one).
  function panelSVG(level, side, label) {
    var th = SD.THEMES[level.theme], items = side === 'L' ? level.left : level.right;
    var art = bgSVG(level.theme) + items.map(function (it) { return itemSVG(th.style, it); }).join('');
    var wob = th.style === 'ht' ? ' filter="url(#sd-wob)"' : '';
    return '<svg class="sc st-' + th.style + '" viewBox="0 0 ' + SD.W + ' ' + SD.H + '" role="img" aria-label="' + label + '" data-side="' + side + '">' +
      '<g' + wob + '>' + art + '</g><g class="rings">' + ringsSVG(level) + '</g><g class="marks"></g></svg>';
  }

  var Art = { D: D, BG: BG, panelSVG: panelSVG, itemSVG: itemSVG };
  if (typeof module !== 'undefined' && module.exports) module.exports = Art;
  else root.SpotDiffArt = Art;
})(this);
