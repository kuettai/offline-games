// Pip Ember & Ribbon art: the RPG 2 LOOK (look/src/theme-rpg2.js, owner pick 2026-12-31), a theme layer over the shared drawers (games/rpg/art/kit.js and portrait.js).
// No fork: it only calls the two small hooks RPGArt.theme(T) and RPGPortrait.theme(T), then grades cast colours.
// Load order: kit.js, portrait.js, THIS FILE, then any scenario art. Star Crew never loads it and draws as before.
//
// Star Crew (Outline Pop)                    | Ember & Ribbon (dusk stage)
// navy ink #1f1c4d, 2.6 line                 | plum-brown ink #3d2233, 2.0 line (portrait 1.9 -> 1.5)
// hard navy extrusion 3 px down-right        | soft drop: 0.6 x size, ink at 28 %
// 45 deg navy hatching on the shade side      | a flat cel tone (ink at 14 %), no lines
// bright lime / lemon / aqua / sky            | dusk: gold, ember, rose, ribbon teal, plum, olive, parchment
// round eyes, two shines, cool shade          | almond eyes with a lash wing, warm shade, a gold back light on the lit edge
// flat sky, sun disc                         | stepped dusk bands, low ember sun, stage curtains and old-kingdom stone
(function (root) {
  'use strict';
  var INK = '#3d2233';
  // Palette (closed). Names are the kit's, so every scenario file that asks for P.lemon gets the dusk colour.
  var P = { white: '#fffaf2', cream: '#fbeedd', pink: '#e45c7c', lemon: '#f3bf55', orange: '#f08a4b', violet: '#8a5a9e',
    peri: '#9a86c4', mint: '#5fb8a0', lime: '#a3b45a', aqua: '#3aa6a6', sky: '#8fb3d4', red: '#d9534a', skin: '#f6caa8',
    skin2: '#b97a55', sand: '#f0d2a2', sand2: '#d9a86c', stone: '#d8c3ae', stone2: '#a88d7c' };
  // Scene-only colours (never in the kit table): dusk bands, the sea at dusk, the ember accent, stage velvet.
  var X = { dusk1: '#f6c9a0', dusk2: '#eea48f', dusk3: '#c98aa6', dusk4: '#8e78ad', sea: '#5f93a8', sea2: '#477d93',
    ember: '#ff7a3c', glow: '#ffb46b', velvet: '#9b2f4a', velvet2: '#6e1f38', gold: '#e3a93f', parch: '#f7ead6', leaf: '#6f8a43' };
  var KIT = { ink: INK, sw: 2, ex: 0.6, exInk: INK, exOp: 0.28, tone: { col: INK, op: 0.14 }, P: P };
  var PORTRAIT = { ink: INK, ow: 1.5, shade: { col: '#8c3f63', amt: 0.3, dx: -3.5, dy: -3 }, back: { col: X.glow, op: 0.85, dx: 2.2, dy: 1.4 },
    eye: 'almond', soft: 1, blush: '#f08a8a', mouth: '#8a2f45' };
  // Star Crew brights that cast data uses, mapped to the dusk set. Anything else gets the dusk grade (12 % warm).
  var MAP = { '#ff5fa8': P.pink, '#ffe36e': P.lemon, '#ffb547': P.orange, '#8f5cff': P.violet, '#7d7ff7': P.peri, '#34e2c4': P.mint,
    '#b9f14d': P.lime, '#4fe3ec': P.aqua, '#5bb8f7': P.sky, '#ff6b5a': P.red, '#34c9b4': '#2f9e9a', '#14a39a': '#2a8a84', '#ff8fb0': '#f09aa8',
    '#7cc04f': X.leaf, '#4d6fd1': '#4f6a9e', '#ffffff': P.white, '#fff6ee': '#fff3e2' };
  var KEEP = { '#ff7a1a': 1, '#ffc46b': 1, '#2a2440': 1 };   // the ember and the Shade's smoke stay as they are
  function grade(c, mix) {
    if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return c;
    var l = c.toLowerCase();
    if (KEEP[l]) return c;
    return MAP[l] || mix(l, '#e8a27a', 0.12);
  }
  var L = root.RPG2Look = {
    INK: INK, P: P, X: X, KIT: KIT, PORTRAIT: PORTRAIT,
    // The hooks RPGArt.theme / RPGPortrait.theme are integrator work (ENGINE-NEEDS.md art 1-2). Until they land, only the
    // palette is set (in place, so files that read K.P get the dusk colours); ink, line and shade stay Star's.
    apply: function () {
      if (root.RPGArt.theme) root.RPGArt.theme(KIT); else Object.keys(P).forEach(function (k) { root.RPGArt.P[k] = P[k]; });
      if (root.RPGPortrait.theme) root.RPGPortrait.theme(PORTRAIT);
      root.RPGCutInk = INK;   // ENGINE-NEEDS art 3: cut-player ends on this ink
    },
    // Grade a cast (CAST from cast.js): each palette object in place, and each part colour of each shape.
    grade: function (CAST) {
      var mix = root.RPGPortrait.mix;
      Object.keys(CAST.P).forEach(function (id) { var o = CAST.P[id]; for (var k in o) o[k] = grade(o[k], mix); });
      Object.keys(CAST.H).forEach(function (id) {
        var H = CAST.H[id];
        H.skin = grade(H.skin, mix); H.iris = grade(H.iris, mix); if (H.color) H.color = grade(H.color, mix);
        H.parts.forEach(function (p) { p[3] = grade(p[3], mix); if (p[1] === 'l' && p[2][2]) p[2][2] = grade(p[2][2], mix); });
      });
    },
    // UI: the class that turns the shared game CSS (games/rpg/css/*.css, which reads --n --cream --paper ...) into this look.
    cls: 'rpg2'
  };
  if (root.RPGArt && root.RPGPortrait) L.apply();
})(typeof window !== 'undefined' ? window : globalThis);
