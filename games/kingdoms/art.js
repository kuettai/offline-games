// Tiny Kingdoms drawings: pencil-and-ink sketches made with Rough.js from a few simple
// shapes and a fixed seed per drawing, so a drawing looks the same every time (no shimmer).
// Each drawing is made once, in a 100 x 100 box (one square), as a list of paths with a
// colour role; kingdoms-ui.js paints them onto small canvases per square size and theme.
// Roles: o = ink outline, i = thin ink line, h = ink hatching, m = muted line, p = pencil
// line, P = pencil hatching, s = solid fill in the given colour token, c = the player colour
// (stroke), C = the player colour (solid), k = paper (solid).
(function (root) {
  'use strict';
  var rough = root.rough;
  if (!rough || !rough.generator) { root.KArt = null; return; }
  var gen = rough.generator();
  var cache = {};

  function opt(seed, role, extra) {
    var o = { seed: seed, roughness: 1, bowing: 1, stroke: role, strokeWidth: 1, preserveVertices: false, disableMultiStroke: false };
    for (var k in extra) o[k] = extra[k];
    return o;
  }
  // Rough drawable -> [{ d, role }]: hatching lines take the fill token as their role.
  function out(list, drawable) {
    gen.toPaths(drawable).forEach(function (p) {
      if (p.fill && p.fill !== 'none') list.push({ d: p.d, role: p.fill, fill: true });
      else if (p.stroke && p.stroke !== 'none') list.push({ d: p.d, role: p.stroke, fill: false });
    });
  }
  function sk(seed) {
    var L = [];
    return {
      L: L,
      path: function (d, role, extra) { out(L, gen.path(d, opt(seed++, role || 'o', extra))); },
      hpath: function (d, role, hatch, gap, angle) { out(L, gen.path(d, opt(seed++, role || 'o', { fill: hatch || 'h', fillStyle: 'hachure', hachureGap: gap || 7, hachureAngle: angle == null ? -41 : angle, fillWeight: 1 }))); },
      fpath: function (d, fillRole, role) { out(L, gen.path(d, opt(seed++, role || 'none', { fill: fillRole, fillStyle: 'solid' }))); },
      line: function (a, b, c, d, role, extra) { out(L, gen.line(a, b, c, d, opt(seed++, role || 'i', extra))); },
      ell: function (x, y, w, h, role, hatch, gap) {
        var e = hatch ? { fill: hatch, fillStyle: 'hachure', hachureGap: gap || 6, fillWeight: 1 } : {};
        out(L, gen.ellipse(x, y, w, h, opt(seed++, role || 'o', e)));
      },
      sell: function (x, y, w, h, fillRole, role) { out(L, gen.ellipse(x, y, w, h, opt(seed++, role || 'none', { fill: fillRole, fillStyle: 'solid', roughness: 0.6 }))); },
      poly: function (pts, role, hatch, gap, angle) {
        var e = hatch ? { fill: hatch, fillStyle: 'hachure', hachureGap: gap || 6, hachureAngle: angle == null ? -41 : angle, fillWeight: 1 } : {};
        out(L, gen.polygon(pts, opt(seed++, role || 'o', e)));
      },
      dot: function (x, y, r, role) { L.push({ d: 'M' + (x - r) + ' ' + y + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z', role: role || 'S', fill: true }); }
    };
  }
  // Small random offsets per variant, from the seed (so the same every time).
  function jit(seed) { var a = seed * 9301 + 49297; return function () { a = (a * 9301 + 49297) % 233280; return a / 233280; }; }

  // ---- terrain (on top of a flat fill the UI paints) ----
  var TERRAIN = {
    f: function (s, r) {
      for (var k = 0; k < 3; k++) {
        var x = 14 + r() * 66, y = 18 + r() * 64;
        s.path('M' + x + ' ' + y + ' l3 -7 M' + (x + 4) + ' ' + y + ' l2 -9 M' + (x + 8) + ' ' + y + ' l-1 -6', 'm', { roughness: 0.6 });
      }
    },
    w: function (s, r) {
      var trees = [[30 + r() * 6, 58], [64 + r() * 6, 44 + r() * 8]];
      trees.forEach(function (t, k) {
        var x = t[0], y = t[1], h = k ? 34 : 30;
        s.line(x, y + 4, x, y + 16, 'i');
        s.poly([[x, y - h], [x + 14, y + 4], [x - 14, y + 4]], 'o', 'h', 6, -50);
      });
    },
    m: function (s, r) {
      var px = 46 + r() * 8;
      s.poly([[10, 84], [px, 16], [90, 84]], 'o', 'h', 6, -41);
      s.path('M' + (px - 9) + ' 33 l5 4 l4 -4 l5 4 l4 -5', 'i');
      s.poly([[56, 84], [74, 52], [92, 84]], 'o', 'h', 9, 50);
    },
    s: function (s, r) {
      for (var k = 0; k < 2; k++) {
        var x = 12 + r() * 30, y = 30 + k * 34 + r() * 8;
        s.path('M' + x + ' ' + y + ' q8 -7 16 0 t16 0', 'p', { roughness: 0.7 });
      }
    },
    o: function (s, r) {
      for (var k = 0; k < 3; k++) {
        var x = 8 + r() * 30, y = 22 + k * 26 + r() * 6;
        s.path('M' + x + ' ' + y + ' q8 -7 16 0 t16 0 t16 0', 'p', { roughness: 0.7 });
      }
    }
  };
  // ---- resources: bottom-left of the square, so a unit standing there leaves them visible ----
  var RES = {
    fruit: function (s) {
      s.ell(30, 72, 34, 26, 'o', 'h', 6);
      s.dot(22, 68, 3.4, 'S'); s.dot(34, 64, 3.4, 'S'); s.dot(31, 77, 3.4, 'S');
      s.line(30, 59, 33, 52, 'i');
    },
    animals: function (s) {
      s.ell(30, 74, 30, 14, 'o', 'h', 5);                          // body
      s.ell(48, 62, 10, 9, 'o');                                   // head
      s.line(20, 80, 18, 92, 'i'); s.line(26, 80, 26, 92, 'i'); s.line(34, 80, 34, 92, 'i'); s.line(40, 79, 42, 92, 'i');
      s.path('M48 57 l-3 -9 M45 51 l-5 -2 M50 57 l4 -9 M53 51 l5 -2', 'i');   // antlers
    },
    fish: function (s) {
      s.hpath('M10 74 Q26 60 44 72 Q26 86 10 74 Z', 'o', 'P', 5, -41);
      s.path('M44 72 L56 63 L54 72 L56 81 Z', 'o');
      s.dot(18, 72, 2.2, 'S');
    },
    ore: function (s) {
      s.poly([[14, 88], [20, 66], [32, 56], [46, 66], [48, 88]], 'o', 'h', 5, 30);
      s.path('M32 56 L28 88 M20 66 L38 74', 'i');
      s.path('M52 56 l0 8 M48 60 l8 0', 'p');
    }
  };
  // ---- places ----
  function house(s, x, y, w) {
    var h = w * 0.7;
    s.poly([[x, y], [x + w, y], [x + w, y - h], [x, y - h]], 'o');
    s.poly([[x - 3, y - h], [x + w / 2, y - h - w * 0.55], [x + w + 3, y - h]], 'o', 'h', 4, -41);
    s.line(x + w * 0.4, y, x + w * 0.4, y - h * 0.5, 'i');
  }
  var PLACE = {
    village: function (s) {
      house(s, 30, 70, 22); house(s, 54, 76, 18);
      s.path('M20 82 q30 6 60 0', 'm');
    },
    city1: function (s) { house(s, 36, 76, 30); },
    city2: function (s) { house(s, 22, 78, 26); house(s, 52, 72, 26); },
    city3: function (s) {
      house(s, 16, 80, 22); house(s, 62, 80, 22);
      s.poly([[40, 80], [60, 80], [60, 40], [40, 40]], 'o', 'h', 5, 50);       // tower
      s.path('M38 40 h4 v-5 h5 v5 h6 v-5 h5 v5 h4', 'o');
    },
    wall: function (s) {
      s.path('M8 90 V82 h6 v4 h7 v-4 h7 v4 h7 v-4 h7 v4 h7 v-4 h7 v4 h7 v-4 h7 v4 h7 v-4 h6 V90 Z', 'o', { fill: 'h', fillStyle: 'hachure', hachureGap: 4, fillWeight: 1 });
    }
  };
  // ---- units: a paper token ringed in the player's colour, an ink drawing inside ----
  var GLYPH = {
    warrior: function (s) {
      s.path('M38 64 L62 32', 'o', { strokeWidth: 1.6 });           // blade
      s.line(42, 50, 54, 62, 'o');                                   // guard
      s.line(36, 66, 32, 71, 'o');                                   // grip
      s.dot(31, 72, 2.6, 'S');
    },
    archer: function (s) {
      s.path('M40 24 Q66 44 40 68', 'o', { strokeWidth: 1.6 });     // bow
      s.line(40, 24, 40, 68, 'i');                                   // string
      s.line(32, 46, 66, 46, 'o');                                   // arrow
      s.path('M66 46 l-6 -4 M66 46 l-6 4 M34 46 l-4 -4 M34 46 l-4 4', 'i');
    },
    rider: function (s) {
      s.hpath('M36 70 L40 50 Q38 36 50 28 L56 22 L58 30 Q68 34 70 44 L64 48 L56 42 L56 54 Q58 64 54 70 Z', 'o', 'h', 5, -41);
      s.dot(58, 34, 1.8, 'S');
      s.path('M48 30 Q42 40 44 52', 'i');                            // mane
    },
    defender: function (s) {
      s.hpath('M32 30 Q50 24 68 30 Q68 56 50 70 Q32 56 32 30 Z', 'o', 'h', 5, -41);
      s.line(50, 30, 50, 64, 'i');
    },
    boat: function (s) {
      s.hpath('M26 58 L74 58 Q68 70 56 70 L42 70 Q30 70 26 58 Z', 'o', 'h', 5, -41);
      s.line(50, 58, 50, 24, 'o');
      s.poly([[52, 26], [68, 52], [52, 52]], 'o');
    }
  };
  function token(s) {
    s.sell(50, 46, 64, 64, 'k');
    s.ell(50, 46, 64, 64, 'c', null, null);
  }

  var SEEDS = { f: 101, w: 211, m: 307, s: 401, o: 503, fruit: 601, animals: 701, fish: 809, ore: 907,
    village: 1009, city1: 1103, city2: 1201, city3: 1301, wall: 1409,
    warrior: 1511, archer: 1601, rider: 1709, defender: 1801, boat: 1907, token: 2003 };

  // A drawing by key: 'f.0'..'o.2' (terrain variant), 'fruit', 'village', 'city2', 'wall', 'u.warrior', 'token'.
  function get(key) {
    if (cache[key]) return cache[key];
    var parts = key.split('.'), name = parts[0], list;
    if (TERRAIN[name] && parts.length === 2) {
      var v = +parts[1], s = sk(SEEDS[name] + v * 17);
      TERRAIN[name](s, jit(SEEDS[name] + v));
      list = s.L;
    } else if (RES[name]) { var s2 = sk(SEEDS[name]); RES[name](s2); list = s2.L; }
    else if (PLACE[name]) { var s3 = sk(SEEDS[name]); PLACE[name](s3); list = s3.L; }
    else if (name === 'u' && GLYPH[parts[1]]) { var s4 = sk(SEEDS[parts[1]]); GLYPH[parts[1]](s4); list = s4.L; }
    else if (name === 'token') { var s5 = sk(SEEDS.token); token(s5); list = s5.L; }
    else list = [];
    cache[key] = list;
    return list;
  }

  root.KArt = { get: get, VARIANTS: 3 };
})(typeof window !== 'undefined' ? window : globalThis);
