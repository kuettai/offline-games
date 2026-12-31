// RPG art: big story / Gear portraits in the Sharp style (style A, owner pick 2026-12-31): a thin navy outline, one hard
// cel shade (the shape minus itself moved toward the light), big eyes with an iris and two shines, a head x1.12.
// A scenario gives each hero as shape data (see scenario/star/art/portraits.js); RPGPortrait.draw(H, pose, o) returns an
// SVG string, viewBox 0 0 96 120, the same box as RPGArt faces. Poses: flat smile sad open mad. Names no scenario.
// Hooks (marked HOOK, from the Ribbon look mock): RPGPortrait.theme(T) (ink, outline, shade, back light, almond eyes,
// soft calm mouth, blush), the poses 'curse' (angry + ember eyes) and 'sleep' (eyes shut), a head-front layer 'x' (over
// the face: masks, moustaches) and p[5] = the poses a part shows in. Star Crew never calls theme and draws as before.
(function (root) {
  'use strict';
  var N = '#1f1c4d', uid = 0;
  var EMB = '#ff7a1a';
  var K = { pink: '#ff5fa8', sky: '#5bb8f7', red: '#ff6b5a', lemon: '#ffe36e', lime: '#b9f14d' };
  var OW = 1.9, HEAD = 1.12, EYE = 1.3, TALL = 1.2, LINE = 0.9;
  var SH = { col: '#3b2f7a', amt: 0.28, dx: -4, dy: -3.5 }, BACK = null, ALMOND = 0, SOFT = 0, BLUSH = K.pink, MOUTH = '#7a2140';   // HOOK: theme() sets these
  function hex(c) { c = c.replace('#', ''); return [0, 2, 4].map(function (i) { return parseInt(c.substr(i, 2), 16); }); }
  function mix(a, b, t) { var x = hex(a), y = hex(b); return '#' + x.map(function (v, i) { var m = Math.round(v + (y[i] - v) * t); return (m < 16 ? '0' : '') + m.toString(16); }).join(''); }
  function f1(n) { return Math.round(n * 10) / 10; }
  function C(cx, cy, r) { return 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0z'; }
  function path(d, fill, extra) { return '<path d="' + d + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  function ink(d, w, col) { return '<path d="' + d + '" fill="none" stroke="' + (col || N) + '" stroke-width="' + f1(w) + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function ell(x, y, rx, ry, fill, extra) { return '<ellipse cx="' + f1(x) + '" cy="' + f1(y) + '" rx="' + f1(rx) + '" ry="' + f1(ry) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
  // The shade: the part of shape d that its copy moved up-left does not cover (light from the top-left).
  function rim(d, col) {
    var id = 'pm' + (++uid);
    return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-30" y="-30" width="160" height="190"><path d="' + d + '" fill="#fff"/><path d="' + d + '" transform="translate(' + SH.dx + ' ' + SH.dy + ')" fill="#000"/></mask>' +
      '<rect x="-30" y="-30" width="160" height="190" fill="' + col + '" mask="url(#' + id + ')"/>';
  }
  function back(d) {   // HOOK: dusk back light, the sliver of d its copy moved down-right does not cover
    var id = 'pb' + (++uid);
    return '<mask id="' + id + '" maskUnits="userSpaceOnUse" x="-30" y="-30" width="160" height="190"><path d="' + d + '" fill="#fff"/><path d="' + d + '" transform="translate(' + BACK.dx + ' ' + BACK.dy + ')" fill="#000"/></mask>' +
      '<rect x="-30" y="-30" width="160" height="190" fill="' + BACK.col + '" opacity="' + BACK.op + '" mask="url(#' + id + ')"/>';
  }
  // A part: [layer, kind, data, colour, 'flat']. kind p path, c circle [cx, cy, r], t tube [d, width], l ink line [d, width, colour].
  function part(p, pose) {
    if (p[5] && p[5].indexOf(pose) < 0) return '';   // HOOK: a part only for some poses
    var kind = p[1], data = p[2], col = p[3];
    if (kind === 'l') return ink(data[0], data[1] * LINE, data[2] || N);
    if (kind === 't') return ink(data[0], data[1] + OW * 2, N) + ink(data[0], data[1], col);
    var d = kind === 'c' ? C(data[0], data[1], data[2]) : data;
    return path(d, col) + (p[4] !== 'flat' ? rim(d, mix(col, SH.col, SH.amt)) + (BACK && p[0] !== 'b' ? back(d) : '') : '') +
      '<path d="' + d + '" fill="none" stroke="' + N + '" stroke-width="' + OW + '" stroke-linejoin="round"/>';
  }

  function eye(x, y, w, h, iris, pose, side) {
    var ir = pose === 'open' ? 0.62 : 1;
    if (pose === 'curse') {   // HOOK: the ember wakes: a glow, an ember iris, a slit pupil
      return ell(x, y, w * 1.9, h * 1.7, EMB, ' opacity=".35"') + ell(x, y, w, h, '#fff1c2', ' stroke="' + N + '" stroke-width="1.3"') +
        ell(x, y + h * 0.1, w * 0.78, h * 0.86, EMB) + ell(x, y + h * 0.1, w * 0.16, h * 0.7, N) + ell(x - w * 0.3, y - h * 0.32, w * 0.24, w * 0.24, '#fff') +
        ink('M' + f1(x - w * 1.15) + ' ' + f1(y - h * 0.45) + ' Q' + f1(x) + ' ' + f1(y - h * 1.3) + ' ' + f1(x + w * 1.15) + ' ' + f1(y - h * 0.55), 2.3);
    }
    if (ALMOND) return almond(x, y, w, h, iris, ir, side);
    return ell(x, y, w, h, '#fff', ' stroke="' + N + '" stroke-width="1.3"') +
      ell(x, y + h * 0.1, w * 0.74 * ir, h * 0.84 * ir, iris) + ell(x, y + h * 0.12, w * 0.36 * ir, h * 0.42 * ir, N) +
      ell(x - w * 0.28, y - h * 0.32, w * 0.27, w * 0.27, '#fff') + ell(x + w * 0.3, y + h * 0.34, w * 0.13, w * 0.13, '#fff') +
      ink('M' + f1(x - w * 1.15) + ' ' + f1(y - h * 0.45) + ' Q' + f1(x) + ' ' + f1(y - h * 1.3) + ' ' + f1(x + w * 1.15) + ' ' + f1(y - h * 0.55), 2.3) +
      ink('M' + f1(x + side * w * 1.1) + ' ' + f1(y - h * 0.55) + ' l' + f1(side * w * 0.55) + ' ' + f1(-h * 0.35), 1.5);
  }
  // HOOK: the almond eye (theme eye: 'almond'): a lifted outer corner, a thick upper lash with a small wing, a two-tone
  // iris (a dark top band) clipped to the white, one big shine and one warm one. Calm and open, never a heavy lid.
  function almond(x, y, w, h, iris, ir, side) {
    var X = function (k) { return f1(x + side * w * k); }, Y = function (k) { return f1(y + h * k); }, id = 'pe' + (++uid);
    var d = 'M' + X(-1.1) + ' ' + Y(0.2) + ' C' + X(-0.7) + ' ' + Y(-1.15) + ' ' + X(0.75) + ' ' + Y(-1.25) + ' ' + X(1.15) + ' ' + Y(-0.35) +
      ' C' + X(0.8) + ' ' + Y(0.95) + ' ' + X(-0.6) + ' ' + Y(1.05) + ' ' + X(-1.1) + ' ' + Y(0.2) + 'Z';
    var iw = w * 0.7 * ir, ih = h * 1.0 * ir, iy = y + h * 0.08;
    return '<clipPath id="' + id + '"><path d="' + d + '"/></clipPath>' + path(d, '#fffaf2') +
      '<g clip-path="url(#' + id + ')">' + ell(x, iy, iw, ih, iris) + ell(x, iy - ih * 0.62, iw * 1.05, ih * 0.5, mix(iris, N, 0.5)) +
      ell(x, iy + ih * 0.05, iw * 0.42, ih * 0.5, N) + ell(x, iy + ih * 0.45, iw * 0.6, ih * 0.25, mix(iris, '#fff3d6', 0.45)) + '</g>' +
      ell(x - w * 0.26, iy - h * 0.34, w * 0.25, w * 0.25, '#fff') + ell(x + w * 0.24, iy + h * 0.36, w * 0.1, w * 0.1, '#fff3d6') +
      ink('M' + X(-1.15) + ' ' + Y(0.05) + ' C' + X(-0.7) + ' ' + Y(-1.25) + ' ' + X(0.75) + ' ' + Y(-1.32) + ' ' + X(1.2) + ' ' + Y(-0.4) + ' l' + f1(side * w * 0.3) + ' ' + f1(-h * 0.22), 1.9) +
      ink('M' + X(0.55) + ' ' + Y(0.82) + ' Q' + X(0.9) + ' ' + Y(0.55) + ' ' + X(1.08) + ' ' + Y(0.05), 1);
  }
  function arcEye(x, y, w, h) { return ink('M' + f1(x - w * 1.1) + ' ' + f1(y + 1) + ' Q' + f1(x) + ' ' + f1(y - h * 1.3) + ' ' + f1(x + w * 1.1) + ' ' + f1(y + 1), 2.4); }
  // A lid: skin covers the eye above the line from the inner end (yi) to the outer end (yo), then the lid is inked.
  function lid(x, y, w, h, yi, yo, side, skin) {
    var xi = x - side * w * 1.5, xo = x + side * w * 1.5, top = y - h - 4;
    return path('M' + f1(xi) + ' ' + f1(yi) + ' L' + f1(xo) + ' ' + f1(yo) + ' L' + f1(xo) + ' ' + f1(top) + ' L' + f1(xi) + ' ' + f1(top) + 'Z', skin) +
      ink('M' + f1(x - side * w * 1.2) + ' ' + f1(yi + (yo - yi) * 0.1) + ' L' + f1(x + side * w * 1.2) + ' ' + f1(yo - (yo - yi) * 0.1), 1.8);
  }
  var NOSE = {
    dot: function (x, y) { return 'M' + x + ' ' + y + ' l-1.2 1.8 h2'; },
    tiny: function (x, y) { return 'M' + (x - 0.8) + ' ' + y + ' h1.6'; },
    broad: function (x, y) { return 'M' + (x - 3) + ' ' + (y + 1) + ' q3 2.2 6 0 M' + x + ' ' + (y - 4) + ' l0.6 3'; },
    long: function (x, y) { return 'M' + x + ' ' + y + ' L' + (x - 1.8) + ' ' + (y + 6) + ' L' + (x + 1) + ' ' + (y + 6.6); }
  };
  function oval(x, y, rx, ry) { return 'M' + f1(x - rx) + ' ' + f1(y) + ' a' + f1(rx) + ' ' + f1(ry) + ' 0 1 0 ' + f1(2 * rx) + ' 0 a' + f1(rx) + ' ' + f1(ry) + ' 0 1 0 ' + f1(-2 * rx) + ' 0z'; }
  // A mouth: { d, shut } a line or a closed shape, with teeth (a white shape inside) and a bite line.
  function mouth(type, pose, x, y, hw) {
    var m = function (a, b) { return f1(x + a * hw) + ' ' + f1(y + b); }, box = function (a, h) { return 'M' + m(-a, -2) + ' h' + f1(hw * 2 * a) + ' v' + h + ' h' + f1(-hw * 2 * a) + 'z'; };
    if (type === 'small') return pose === 'smile' ? { d: 'M' + m(-1, -1) + ' Q' + m(0, hw * 0.9) + ' ' + m(1, -1) } :
      pose === 'sad' ? { d: 'M' + m(-0.7, 1.5) + ' Q' + m(0, -1.8) + ' ' + m(0.7, 1.5) } :
      pose === 'open' ? { d: oval(x, y + 1, hw * 0.45, hw * 0.62), shut: 1 } :
      pose === 'mad' ? { d: 'M' + m(-0.8, 1.8) + ' Q' + m(-0.25, -0.8) + ' ' + m(0, 0.2) + ' Q' + m(0.25, -0.8) + ' ' + m(0.8, 1.8) } :
      SOFT ? { d: 'M' + m(-0.6, -0.4) + ' Q' + m(0, 1.1) + ' ' + m(0.6, -0.4) } : { d: 'M' + m(-0.6, 0) + ' L' + m(0.6, 0) };   // HOOK: soft calm mouth
    if (type === 'grin') return pose === 'smile' ? { d: 'M' + m(-1, -1.5) + ' Q' + m(0, hw * 1.3) + ' ' + m(1, -1.5) + 'Z', shut: 1, teeth: 'M' + m(-0.8, -1) + ' Q' + m(0, 1.4) + ' ' + m(0.8, -1) + 'Z' } :
      pose === 'sad' ? { d: 'M' + m(-0.7, 1) + ' q' + f1(hw * 0.35) + ' -2 ' + f1(hw * 0.7) + ' 0 t' + f1(hw * 0.7) + ' 0' } :
      pose === 'open' ? { d: oval(x, y + 1.5, hw * 0.5, hw * 0.7), shut: 1 } :
      pose === 'mad' ? { d: box(0.8, 4.6), shut: 1, teeth: box(0.8, 4.6), bite: 'M' + m(-0.8, 0.3) + ' h' + f1(hw * 1.6) } :
      { d: 'M' + m(-0.7, 0.5) + ' Q' + m(0.1, 2) + ' ' + m(0.85, -1.6) };
    // big
    return pose === 'smile' ? { d: 'M' + m(-1, -2) + ' Q' + m(0, hw * 1.4) + ' ' + m(1, -2) + 'Z', shut: 1, teeth: 'M' + m(-0.86, -1.6) + ' L' + m(0.86, -1.6) + ' L' + m(0.7, 1.8) + ' L' + m(-0.7, 1.8) + 'Z' } :
      pose === 'sad' ? { d: box(0.7, 4.2), shut: 1, teeth: box(0.7, 4.2), bite: 'M' + m(-0.7, 0.1) + ' h' + f1(hw * 1.4) + ' M' + m(-0.25, -2) + ' v4.2 M' + m(0.25, -2) + ' v4.2' } :
      pose === 'open' ? { d: 'M' + m(-0.7, -2) + ' Q' + m(0, -4) + ' ' + m(0.7, -2) + ' Q' + m(0.6, hw * 1.2) + ' ' + m(0, hw * 1.2) + ' Q' + m(-0.6, hw * 1.2) + ' ' + m(-0.7, -2) + 'Z', shut: 1 } :
      pose === 'mad' ? { d: 'M' + m(-1, 0) + ' Q' + m(0, -4) + ' ' + m(1, 0) + ' Q' + m(0, 5) + ' ' + m(-1, 0) + 'Z', shut: 1, teeth: 'M' + m(-0.7, -1.6) + ' L' + m(0.7, -1.6) + ' L' + m(0.6, 0.4) + ' L' + m(-0.6, 0.4) + 'Z' } :
      { d: 'M' + m(-0.7, 0) + ' Q' + m(0, 1) + ' ' + m(0.7, -0.6) };
  }
  function drawMouth(mo) {
    if (!mo.shut) return ink(mo.d, 1.9);
    return path(mo.d, MOUTH) + (mo.teeth ? path(mo.teeth, '#fff') : '') + (mo.bite ? ink(mo.bite, 1.1) : '') +
      '<path d="' + mo.d + '" fill="none" stroke="' + N + '" stroke-width="1.9" stroke-linejoin="round"/>';
  }
  // One small mark per pose: blush, a sweat drop, shock lines, an anger mark (and H.note: a music note when happy).
  function extras(f, pose, note) {
    var s = '', t = f.temple, tp = f.top;
    if (pose === 'smile') f.cheeks.forEach(function (c) { s += ell(c[0], c[1], 3.4, 1.9, BLUSH, ' opacity=".5"'); });
    if (pose === 'sad') s += path('M' + t[0] + ' ' + t[1] + ' c-2.6 3.6 -2.6 6.4 0 6.4 c2.6 0 2.6 -2.8 0 -6.4z', K.sky, ' stroke="' + N + '" stroke-width="1.4"');
    if (pose === 'open') s += ink('M' + (tp[0] - 11) + ' ' + (tp[1] + 9) + ' l-3 -5 M' + tp[0] + ' ' + (tp[1] + 7) + ' v-6 M' + (tp[0] + 11) + ' ' + (tp[1] + 9) + ' l3 -5', 2.4);
    if (pose === 'mad') s += ink('M' + (t[0] - 4) + ' ' + (t[1] - 1) + ' q2 0 3 -3 M' + (t[0] + 1) + ' ' + (t[1] - 4) + ' q0 2 3 3 M' + (t[0] + 4) + ' ' + (t[1] + 1) + ' q-2 0 -3 3 M' + (t[0] - 1) + ' ' + (t[1] + 4) + ' q0 -2 -3 -3', 2, K.red);
    if (pose === 'smile' && note) s += ink('M' + (tp[0] + 4) + ' ' + (tp[1] + 8) + ' v-8 l5 -1.6 v7', 1.6) + ell(tp[0] + 2.6, tp[1] + 8.4, 2, 1.5, N) + ell(tp[0] + 7.6, tp[1] + 6.8, 2, 1.5, N);
    return s;
  }
  function sleepFace(H) {
    var f = H.face, s = '', cx = (f.eyes[0][0] + f.eyes[1][0]) / 2;
    f.eyes.forEach(function (e) {
      var x = e[0], y = e[1], w = f.w * EYE, side = x < cx ? -1 : 1, by = f.browY - 0.2;
      s += ink('M' + f1(x - w * 1.1) + ' ' + f1(y) + ' Q' + f1(x) + ' ' + f1(y + w * 0.9) + ' ' + f1(x + w * 1.1) + ' ' + f1(y), 2) +
        ink('M' + f1(x + side * w * 1.1) + ' ' + f1(y) + ' l' + f1(side * 1.4) + ' 1.4', 1.3) +
        ink(side < 0 ? 'M' + f1(x - f.browL / 2) + ' ' + f1(by) + ' L' + f1(x + f.browL / 2) + ' ' + f1(by + f.browTilt) : 'M' + f1(x - f.browL / 2) + ' ' + f1(by + f.browTilt) + ' L' + f1(x + f.browL / 2) + ' ' + f1(by), f.browW);
    });
    var t = f.temple;
    return s + ink(NOSE[f.nose](f.noseAt[0], f.noseAt[1]), 1.4) + drawMouth(mouth('small', 'flat', f.mouthAt[0], f.mouthAt[1], f.hw * 0.7)) +
      ink('M' + (t[0] + 2) + ' ' + (t[1] - 6) + ' h4 l-4 4 h4 M' + (t[0] + 8) + ' ' + (t[1] - 13) + ' h3 l-3 3 h3', 1.4);
  }
  function face(H, pose) {
    if (pose === 'sleep') return sleepFace(H);   // HOOK: eyes shut (down arcs), soft mouth, a small z
    var cur = pose === 'curse';   // HOOK: curse = angry brows, lids and gritted teeth, plus ember eyes and sparks
    if (cur) pose = 'mad';
    var f = H.face, s = '', cx = (f.eyes[0][0] + f.eyes[1][0]) / 2;
    var bInner = f.browTilt + (pose === 'sad' ? -3.4 : pose === 'mad' ? 3.2 : 0), bAll = pose === 'open' ? -3.6 : pose === 'smile' ? -1 : pose === 'sad' ? -0.6 : 0.4;
    f.eyes.forEach(function (e) {
      var x = e[0], y = e[1], side = x < cx ? -1 : 1, w = f.w * EYE, h = f.h * EYE * TALL;
      if (pose === 'open') { w *= 1.15; h *= 1.35; }
      if (pose === 'smile' && f.smileEye === 'arc') s += arcEye(x, y, w, h);
      else {
        var hh = pose === 'smile' ? h * 0.62 : h;
        s += eye(x, y + (h - hh) * 0.5, w, hh, H.iris, cur ? 'curse' : pose, side);
        if (pose === 'mad') s += lid(x, y, w, h, y - h * 0.15, y - h * 0.95, side, H.skin);
        else if (pose === 'sad') s += lid(x, y, w, h, y - h * 0.95, y - h * 0.3, side, H.skin);
        else if (f.lid && pose !== 'open') s += lid(x, y, w, h, y - h * (1 - 2 * f.lid), y - h * (1 - 2 * f.lid), side, H.skin);
      }
      var L = f.browL, by = f.browY + bAll - 1.2, xa = x - L / 2, xb = x + L / 2, yi = by + bInner, yo = by - bInner * 0.3;
      s += ink(side < 0 ? 'M' + f1(xa) + ' ' + f1(yo) + ' L' + f1(xb) + ' ' + f1(yi) : 'M' + f1(xa) + ' ' + f1(yi) + ' L' + f1(xb) + ' ' + f1(yo), f.browW);
    });
    if (f.glasses) {
      f.eyes.forEach(function (e) { s += '<circle cx="' + e[0] + '" cy="' + e[1] + '" r="' + f.glasses + '" fill="#fff" fill-opacity=".22" stroke="' + N + '" stroke-width="1.3"/>' + ink('M' + (e[0] - 2.6) + ' ' + (e[1] - 1.4) + ' l2 -2', 1, '#fff'); });
      s += ink('M' + (f.eyes[0][0] + f.glasses) + ' ' + f.eyes[0][1] + ' Q' + cx + ' ' + (f.eyes[0][1] - 2) + ' ' + (f.eyes[1][0] - f.glasses) + ' ' + f.eyes[1][1], 1.3);
    }
    s += ink(NOSE[f.nose](f.noseAt[0], f.noseAt[1]), 1.4);
    if (cur) return s + drawMouth(mouth('grin', 'mad', f.mouthAt[0], f.mouthAt[1], f.hw)) +
      ink('M' + (f.temple[0] - 3) + ' ' + f.temple[1] + ' l3 -4 l1 3 l3 -5', 2, EMB) + ell(f.top[0] - 14, f.top[1] + 8, 1.6, 1.6, EMB) + ell(f.top[0] + 12, f.top[1] + 4, 1.2, 1.2, EMB);
    return s + drawMouth(mouth(f.mouth, pose, f.mouthAt[0], f.mouthAt[1], f.hw)) + extras(f, pose, H.note);
  }
  // A robot: one lens eye (its colour shows the mood), lid plates, a speaker grille and an antenna light. No brows.
  var EYEC = { flat: K.lemon, smile: K.lemon, sad: K.sky, open: K.lemon, mad: K.red }, ANT = { flat: K.lime, smile: K.pink, sad: K.sky, open: K.lemon, mad: K.red };
  function robotFace(H, pose) {
    var f = H.face, x = f.eye[0], y = f.eye[1], s = '', col = EYEC[pose], g = f.grille;
    if (pose === 'smile') s += ink('M' + (x - 7) + ' ' + (y + 3) + ' Q' + x + ' ' + (y - 7) + ' ' + (x + 7) + ' ' + (y + 3), 3.6, col);
    else {
      var r = pose === 'open' ? 8.2 : pose === 'sad' ? 5.4 : 6;
      s += '<circle cx="' + x + '" cy="' + y + '" r="' + (r + 2.2) + '" fill="' + col + '" opacity=".28"/><circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + col + '"/>' +
        '<circle cx="' + x + '" cy="' + y + '" r="' + (pose === 'open' ? 2 : 2.5) + '" fill="' + N + '"/><circle cx="' + (x - 2) + '" cy="' + (y - 2.4) + '" r="1.2" fill="#fff"/>';
      if (pose === 'sad') s += path('M' + (x - 8) + ' ' + (y - 9) + ' H' + (x + 8) + ' V' + (y - 1) + ' Q' + x + ' ' + (y - 4) + ' ' + (x - 8) + ' ' + (y - 1) + 'Z', N);
      if (pose === 'mad') s += path('M' + (x - 9) + ' ' + (y - 9) + ' H' + x + ' V' + (y - 1) + ' L' + (x - 9) + ' ' + (y - 5) + 'Z', N) + path('M' + x + ' ' + (y - 9) + ' H' + (x + 9) + ' V' + (y - 5) + ' L' + x + ' ' + (y - 1) + 'Z', N);
    }
    s += pose === 'smile' ? ink('M' + (g[0] - 7) + ' ' + (g[1] - 2) + ' Q' + g[0] + ' ' + (g[1] + 4) + ' ' + (g[0] + 7) + ' ' + (g[1] - 2), 2.2) :
      pose === 'sad' ? ink('M' + (g[0] - 6) + ' ' + (g[1] + 2) + ' Q' + g[0] + ' ' + (g[1] - 3) + ' ' + (g[0] + 6) + ' ' + (g[1] + 2), 2.2) :
      pose === 'open' ? path('M' + (g[0] - 4) + ' ' + (g[1] - 3) + ' h8 v6 h-8z', N) :
      pose === 'mad' ? ink('M' + (g[0] - 7) + ' ' + g[1] + ' l2.3 -2 l2.3 2 l2.3 -2 l2.3 2 l2.3 -2 l2.3 2', 2.2) :
      ink('M' + (g[0] - 5) + ' ' + (g[1] - 2) + ' v4 M' + g[0] + ' ' + (g[1] - 2) + ' v4 M' + (g[0] + 5) + ' ' + (g[1] - 2) + ' v4', 2.2);
    return s + part(['h', 'c', [f.antenna[0], f.antenna[1], 3.3], ANT[pose]]) + extras(f, pose);
  }

  var POSES = { flat: 1, smile: 1, sad: 1, open: 1, mad: 1, curse: 1, sleep: 1 };
  // HOOK: T = { ink, ow, shade: { col, amt, dx, dy }, back: { col, op, dx, dy } | null, eye: 'almond' | 'round', soft: 1 (calm small
  // mouth turns up a hair), blush, mouth }. Old scenarios never call it and draw as before.
  function theme(T) {
    if (T.ink) N = T.ink;
    if (T.ow) OW = T.ow;
    if (T.shade) SH = T.shade;
    BACK = T.back || null; ALMOND = T.eye === 'almond' ? 1 : 0; SOFT = T.soft ? 1 : 0;
    if (T.blush) BLUSH = T.blush;
    if (T.mouth) MOUTH = T.mouth;
  }
  root.RPGPortrait = {
    theme: theme,
    C: C,
    R: function (x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z'; },
    mix: mix,
    // H: { lift, neck: [x, y], skin, iris, robot, note, parts: [...], face: {...} }. o.mirror flips it to face left.
    draw: function (H, pose, o) {
      if (!POSES[pose]) pose = 'flat';
      var b = '', m = '', h = '', x = '', fr = '';
      H.parts.forEach(function (p) { var s = part(p, pose); if (p[0] === 'b') b += s; else if (p[0] === 'm') m += s; else if (p[0] === 'h') h += s; else if (p[0] === 'x') x += s; else fr += s; });
      h += (H.robot ? robotFace(H, pose) : face(H, pose)) + x;   // HOOK: layer x sits over the face
      var nx = H.neck[0], ny = H.neck[1];
      var body = '<g transform="translate(0 ' + H.lift + ')">' + b + m + '<g transform="translate(' + nx + ' ' + ny + ') scale(' + HEAD + ') translate(' + -nx + ' ' + -ny + ')">' + h + '</g>' + fr + '</g>';
      if (o && o.mirror) body = '<g transform="translate(96 0) scale(-1 1)">' + body + '</g>';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 120" aria-hidden="true">' + body + '</svg>';
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.RPGPortrait;
})(typeof window !== 'undefined' ? window : globalThis);
