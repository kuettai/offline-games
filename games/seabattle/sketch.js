// Sea Battle ship sketches: one hand-drawn ink ship per type, drawn with Rough.js
// (js/vendor/rough.min.js) from a few simple shapes and a fixed seed per type, so a ship
// looks the same every time. Drawn once per type and kept as SVG markup.
//
// A ship is drawn across, bow on the right, in a box of len x 1 squares (100 units a square).
// Down = the same drawing turned a quarter (bow at the bottom). Strokes use currentColor and
// CSS gives them a fixed screen width (vector-effect), so one drawing fits any square size,
// and light / dark mode only changes the CSS colour: nothing is drawn again.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.SBSketch = factory(root.rough);
})(typeof self !== 'undefined' ? self : this, function (rough) {
  'use strict';
  if (!rough || !rough.generator) return null;
  var U = 100;
  // seed: fixed per type. Shapes in a len*100 x 100 box; y 50 is the keel line.
  var SHIPS = {
    carrier: { seed: 11, draw: function (L, s) {
      s.hull('M8 24 L' + (L - 60) + ' 24 Q' + (L - 14) + ' 26 ' + (L - 4) + ' 50 Q' + (L - 14) + ' 74 ' + (L - 60) + ' 76 L8 76 Q2 50 8 24 Z');
      s.line(20, 50, L - 70, 50, 'i');                              // deck centre line
      s.line(L - 110, 30, L - 40, 44, 'i');                         // angled landing line
      s.box(L * 0.58, 10, 54, 22);                                  // island tower
      s.line(L * 0.58 + 27, 10, L * 0.58 + 27, 2, 'i');             // mast
      [70, 170, 270].forEach(function (x) { s.plane(x, 50); });
    } },
    battleship: { seed: 23, draw: function (L, s) {
      s.hull('M10 27 Q2 50 10 73 L' + (L - 90) + ' 73 Q' + (L - 28) + ' 70 ' + (L - 3) + ' 50 Q' + (L - 28) + ' 30 ' + (L - 90) + ' 27 Z');
      s.box(L / 2 - 52, 37, 104, 26);                               // superstructure
      s.dot(L / 2 + 8, 50, 18);                                     // funnel
      s.turret(70, 50, 17, -1);                                     // aft
      s.turret(L - 100, 50, 17, 1);                                 // fore
      s.turret(L - 152, 50, 12, 1);
    } },
    cruiser: { seed: 37, draw: function (L, s) {
      s.hull('M10 33 Q3 50 10 67 L' + (L - 80) + ' 67 Q' + (L - 22) + ' 64 ' + (L - 3) + ' 50 Q' + (L - 22) + ' 36 ' + (L - 80) + ' 33 Z');
      s.box(L * 0.34, 40, 62, 20);                                  // bridge
      s.dot(L * 0.34 - 20, 50, 14);                                 // funnel
      s.turret(L - 78, 50, 13, 1);
    } },
    submarine: { seed: 41, draw: function (L, s) {
      s.hull('M40 32 L' + (L - 60) + ' 32 Q' + (L - 6) + ' 34 ' + (L - 6) + ' 50 Q' + (L - 6) + ' 66 ' + (L - 60) + ' 68 L40 68 Q8 66 8 50 Q8 34 40 32 Z');
      s.shape('M' + (L * 0.4) + ' 33 L' + (L * 0.42) + ' 16 Q' + (L * 0.46) + ' 10 ' + (L * 0.54) + ' 13 L' + (L * 0.58) + ' 33');  // conning tower
      s.line(L * 0.49, 12, L * 0.49, 2, 'i');                       // periscope
      s.line(L * 0.49, 2, L * 0.49 + 10, 2, 'i');
      s.line(16, 36, 4, 24, 'o'); s.line(16, 64, 4, 76, 'o');       // tail fins
    } },
    destroyer: { seed: 53, draw: function (L, s) {
      s.hull('M10 32 Q3 50 10 68 L' + (L - 90) + ' 68 Q' + (L - 32) + ' 64 ' + (L - 2) + ' 50 Q' + (L - 32) + ' 36 ' + (L - 90) + ' 32 Z');
      s.box(42, 39, 46, 22);                                        // bridge
      s.turret(L - 70, 50, 10, 1);
    } }
  };
  var cache = {};
  // Markup of one ship's drawing in its len*100 x 100 box: paths with class o (outline),
  // i (inner line) or h (hatching).
  function draw(id, len) {
    var key = id + len;
    if (cache[key]) return cache[key];
    var def = SHIPS[id], L = len * U, out = [];
    if (!def) return '';
    var g = rough.generator(), base = { seed: def.seed, roughness: 1.3, bowing: 1.2, stroke: 'currentColor', fill: 'currentColor' };
    function opt(o) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in o) r[k] = o[k]; return r; }
    function emit(d, cls) {
      d.sets.forEach(function (set) {
        var c = set.type === 'fillSketch' ? 'h' : set.type === 'fillPath' ? 'f' : cls;
        out.push('<path class="' + c + '" d="' + g.opsToPath(set, 1) + '"/>');
      });
    }
    var HATCH = { fillStyle: 'hachure', hachureAngle: -45, hachureGap: 14, disableMultiStrokeFill: true };
    var s = {
      hull: function (d) { emit(g.path(d, opt(HATCH)), 'o'); },
      shape: function (d) { emit(g.path(d, opt({ fillStyle: 'hachure', hachureAngle: 45, hachureGap: 7, disableMultiStrokeFill: true })), 'o'); },
      box: function (x, y, w, h) {
        emit(g.path('M' + x + ' ' + (y + 4) + ' Q' + x + ' ' + y + ' ' + (x + 4) + ' ' + y + ' L' + (x + w - 4) + ' ' + y + ' Q' + (x + w) + ' ' + y + ' ' + (x + w) + ' ' + (y + 4) +
          ' L' + (x + w) + ' ' + (y + h - 4) + ' Q' + (x + w) + ' ' + (y + h) + ' ' + (x + w - 4) + ' ' + (y + h) + ' L' + (x + 4) + ' ' + (y + h) + ' Q' + x + ' ' + (y + h) + ' ' + x + ' ' + (y + h - 4) + ' Z',
          opt({ fillStyle: 'hachure', hachureAngle: 45, hachureGap: 6, disableMultiStrokeFill: true })), 'o');
      },
      line: function (x1, y1, x2, y2, cls) { emit(g.line(x1, y1, x2, y2, opt({ roughness: 0.9 })), cls || 'i'); },
      dot: function (x, y, d) { emit(g.ellipse(x, y, d, d * 0.8, opt({ fillStyle: 'solid' })), 'o'); },
      // A turret: a ring with twin barrels pointing to one end (dir 1 = bow, -1 = stern).
      turret: function (x, y, r, dir) {
        s.line(x + dir * r * 0.7, y - 4, x + dir * (r + 22), y - 4, 'o');
        s.line(x + dir * r * 0.7, y + 4, x + dir * (r + 22), y + 4, 'o');
        emit(g.circle(x, y, r * 2, opt({ fillStyle: 'cross-hatch', hachureGap: 6, disableMultiStrokeFill: true })), 'o');
      },
      // A tiny plane on the deck, nose to the bow.
      plane: function (x, y) {
        s.line(x - 20, y, x + 20, y, 'o');                        // body
        s.line(x + 2, y - 18, x + 2, y + 18, 'o');                // wings
        s.line(x - 17, y - 8, x - 17, y + 8, 'o');                // tail
      }
    };
    def.draw(L, s);
    return (cache[key] = out.join(''));
  }
  // One ship as an <svg>, sized by its box (CSS stretches it over its squares).
  // v: down. cls: extra classes (sel, ghost, sunk).
  function svg(id, len, v, cls) {
    var L = len * U, body = draw(id, len);
    if (!body) return '';
    return '<svg class="sk' + (cls ? ' ' + cls : '') + '" viewBox="0 0 ' + (v ? U + ' ' + L : L + ' ' + U) + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      (v ? '<g transform="matrix(0 1 -1 0 ' + U + ' 0)">' + body + '</g>' : body) + '</svg>';
  }
  // A sunk ship's strike-through: a rough red line from stern to bow.
  function strike(len, v) {
    var L = len * U, g = rough.generator(), d = g.line(14, 47, L - 14, 53, { seed: 7, roughness: 1.4, stroke: 'currentColor' });
    var p = d.sets.map(function (set) { return '<path d="' + g.opsToPath(set, 1) + '"/>'; }).join('');
    return '<svg class="sk-strike" viewBox="0 0 ' + (v ? U + ' ' + L : L + ' ' + U) + '" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      (v ? '<g transform="matrix(0 1 -1 0 ' + U + ' 0)">' + p + '</g>' : p) + '</svg>';
  }
  // v1.15.0: the defense marks, hand-drawn the same way, in a 100 x 100 box (one square):
  // a sea mine (a hatched ball with 4 horns) and an AA turret (a hatched dome, two barrels up).
  var DEFS = {
    mine: { seed: 61, draw: function (g, emit, opt) {
      emit(g.circle(50, 54, 50, opt({ fillStyle: 'cross-hatch', hachureGap: 9, disableMultiStrokeFill: true })), 'o');
      [[50, 29, 50, 12], [50, 79, 50, 92], [25, 54, 9, 54], [75, 54, 91, 54]].forEach(function (l) { emit(g.line(l[0], l[1], l[2], l[3], opt({ roughness: 0.8 })), 'o'); });
    } },
    aa: { seed: 67, draw: function (g, emit, opt) {
      emit(g.line(42, 62, 26, 12, opt({ roughness: 0.8 })), 'o');
      emit(g.line(58, 62, 74, 12, opt({ roughness: 0.8 })), 'o');
      emit(g.path('M18 86 Q18 52 50 52 Q82 52 82 86 Z', opt({ fillStyle: 'hachure', hachureAngle: 45, hachureGap: 8, disableMultiStrokeFill: true })), 'o');
      emit(g.line(8, 88, 92, 88, opt({ roughness: 0.8 })), 'o');
    } }
  };
  function def(t, cls) {
    var d = DEFS[t];
    if (!d) return '';
    if (!cache['def-' + t]) {
      var g = rough.generator(), out = [], base = { seed: d.seed, roughness: 1.2, bowing: 1, stroke: 'currentColor', fill: 'currentColor' };
      var opt = function (o) { var r = {}, k; for (k in base) r[k] = base[k]; for (k in o) r[k] = o[k]; return r; };
      d.draw(g, function (dr, c) {
        dr.sets.forEach(function (set) { out.push('<path class="' + (set.type === 'fillSketch' ? 'h' : c) + '" d="' + g.opsToPath(set, 1) + '"/>'); });
      }, opt);
      cache['def-' + t] = out.join('');
    }
    return '<svg class="skd' + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true" focusable="false">' + cache['def-' + t] + '</svg>';
  }
  return { svg: svg, strike: strike, draw: draw, def: def, types: Object.keys(SHIPS) };
});
