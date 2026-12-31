// Pip Ember & Ribbon cut-scenes, chapter 3 (ui/cut-player.js plays them; art: art/ch3/cuts.js, foes and heroes by id).
// c3Meeting: anime, 10.8 s, before scene c3_intro. Ported from look/src/ch3-anime.js (owner-seen): on Pell's beach Lila
// finds the soaked stranger; he wakes, swings, stops a hair from her fan; then the two walk the coast road.
// c3Moss: anime boss reveal, 8.0 s, before c3_moss. c3Grell: anime boss reveal, 9.0 s, before c3_grell (both new).
// Data format: the rpg-cutscenes skill (scene-format.md).
(function (root) {
  'use strict';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  var EMB = '#ff7a3c', N = '#3d2233';
  // ---- c3Meeting ----
  // Shots: 1 wide beach, Lila walks in, stops: "!" (0-2.6) | 2 close: the soaked stranger, drips, his eye opens, hold
  // (2.6-5.0) | 3 SAKUGA on ones: he springs up, sword swing with anticipation and 2 smears, ember burst, Lila leans back,
  // sound word (5.0-7.4) | ember dip | 4 the coast road, both walk on twos past the Bellmarch milestone, the line (7.4-10.8).
  // Palette: art/ch3/cuts.js (kit + dawn/dusk bands, wet sand; accent ember: his hand, the burst centre, the dip).
  var WALK = []; for (var f = 0; f <= 54; f += 6) WALK.push([F(f), { x: f * 2.2, y: (f / 6) % 2 ? -4 : 0 }]);
  var ROADL = [], ROADS = []; for (var g = 0; g <= 40; g += 3) { var tt = 7.4 + g / 12; ROADL.push([tt, { y: g % 2 ? -5 : 0 }]); ROADS.push([tt + 1 / 12, { y: g % 2 ? 0 : -5 }]); }
  var S1 = {
    id: 'c3Meeting', style: 'anime', w: 390, h: 693, len: 10.8, out: F(8), stills: [2.2, 4.6, 6.3, 9.6],
    aria: 'On a dawn beach Lila finds a soaked young man with a sword; he wakes, swings and stops a hair from her fan, ember sparks in his hand, then the two walk the coast road to Bellmarch.',
    cam: [[0, 250, 455, 0.78], [2.6, 380, 620, 1.25], [5.0, 380, 600, 1.28, 1], [5.0, 195, 346, 1]],
    dips: [[7.4, EMB]],
    shake: [[F(152), F(6), 3], [F(160), F(5), 2]],
    layers: [
      { id: 'beach', flat: 1, art: 'cut.c3Beach', x: 0, y: 0, w: 560, h: 900, keys: [[0, {}], [5.0, { o: 0 }]] },
      { id: 'lying', art: 'cut.c3Lying', x: 290, y: 590, w: 200, h: 120, keys: [[0, {}], [3.9, { x: 1, y: -1 }], [4.0, { x: 0, y: 0 }], [5.0, { o: 0 }]] },
      { id: 'drip', fx: [{ type: 'drips', from: 2.6, to: 5.0, n: 8, x: 320, y: 640, w: 130, still: 4.6 }] },
      { id: 'lila1', art: 'walk.lila:right', x: 40, y: 520, w: 98, h: 130,
        keys: [[0, {}]].concat(WALK, [[F(56), { y: 0 }], [F(60), { y: -8, sy: 1.04 }], [F(62), { y: 0, sy: 1 }], [2.6, { o: 0 }]]) },
      { id: 'bang', art: 'cut.c3Bang', x: 150, y: 450, w: 80, h: 90, keys: [[0, { o: 0 }], [F(60), { o: 1, art: 'cut.c3Bang:b' }], [F(64), { art: 'cut.c3Bang' }], [2.6, { o: 0 }]] },
      { id: 'peek', art: 'portrait.lila:open', screen: 1, x: 220, y: 40, w: 150, h: 188, ox: 75, oy: 188,
        keys: [[0, { o: 0 }], [3.0, { o: 1, y: 30 }], [3.083, { y: 6 }], [3.167, { y: 0 }], [4.4, { r: -4 }], [4.5, { r: 0 }], [5.0, { o: 0 }]] },
      { id: 'eye', art: 'portrait.soren:sad', screen: 1, x: 24, y: 40, w: 150, h: 188, ox: 75, oy: 188,
        keys: [[0, { o: 0 }], [4.0, { o: 1, x: -20 }], [4.083, { x: -4 }], [4.167, { x: 0 }], [4.5, { art: 'portrait.soren:open' }], [5.0, { o: 0 }]] },
      // shot 3: the burst, Soren springs, the sword is the expensive layer (on ones)
      { id: 'burst', art: 'cut.c3Burst', screen: 1, x: 0, y: 0, w: 390, h: 693,
        keys: [[0, { o: 0 }], [5.0, { o: 1, art: 'cut.c3Burst' }], [F(152), { art: 'cut.c3Burst:b' }], [F(156), { art: 'cut.c3Burst' }], [F(160), { art: 'cut.c3Burst:b' }], [F(166), { art: 'cut.c3Burst' }], [7.4, { o: 0 }]] },
      { id: 'lilaBack', art: 'portrait.lila:open', screen: 1, x: 222, y: 150, w: 190, h: 238, ox: 95, oy: 238,
        keys: [[0, { o: 0 }], [5.0, { o: 1 }], [F(150), { r: 0 }], [F(152), { r: 10, x: 14 }], [F(154), { r: 14, x: 20 }], [F(156), { r: 12, x: 18 }], [7.4, { o: 0 }]] },
      { id: 'soren3', art: 'walk.soren:right', screen: 1, x: -10, y: 150, w: 220, h: 292, ox: 110, oy: 292,
        keys: [[0, { o: 0 }], [5.0, { o: 1, y: 80, sy: 0.9 }], [5.167, { y: 40, sy: 1.05 }], [5.333, { y: 0, sy: 1 }], [7.4, { o: 0 }]] },
      { id: 'sword', art: 'cut.c3Sword', screen: 1, x: 112, y: 364, w: 160, h: 29, ox: 15, oy: 14.5, ones: 1,
        keys: [[0, { o: 0 }], [5.0, { o: 1, r: -60 }], [F(140), { r: -70 }], [F(144), { r: -100, x: -6 }],   // wind back (anticipation)
          [F(148), { r: -40, x: 0, sx: 1.15, smear: [-30, -60] }], [F(149), { r: -8, sx: 1.08, smear: [-16, -30] }],   // 2 smear frames
          [F(150), { r: 2, sx: 1, smear: null }], [F(152), { r: 6 }], [F(154), { r: 0 }], [F(156), { r: 1 }], [7.4, { o: 0 }]] },   // stop, overshoot, settle, hold
      { id: 'lines', fx: [{ type: 'lines', from: F(148), to: 6.9, x: 236, y: 375, n: 14, ang: 3.1416, fan: 6.2832, col: N, still: 6.3 },
        { type: 'steam', from: F(150), to: 7.2, x: 127, y: 375, vx: 0, vy: -90, rate: 22, life: 0.8, r: 10, spread: 16, col: '#f08a4b', screen: 1, still: 6.3 }] },
      { id: 'whoa', art: 'cut.c3Whoa', screen: 1, x: 140, y: 440, w: 240, h: 90, ox: 120, oy: 45,
        keys: [[0, { o: 0 }], [F(151), { o: 1, r: 6, sx: 1.4, sy: 1.4 }], [F(153), { sx: 1, sy: 1, art: 'cut.c3Whoa:b' }], [F(157), { art: 'cut.c3Whoa' }], [F(161), { art: 'cut.c3Whoa:b' }], [7.2, { o: 0 }]] },
      // shot 4: the coast road (the backdrop pans by on twos)
      { id: 'road', flat: 1, art: 'cut.c3Road', screen: 1, x: 0, y: 0, w: 780, h: 693,
        keys: [[0, { o: 0 }], [7.4, { o: 1, x: 0 }], [8.0, { x: -40 }], [8.5, { x: -80 }], [9.0, { x: -120 }], [9.5, { x: -160 }], [10.0, { x: -200 }], [10.5, { x: -230 }]] },
      { id: 'soren4', art: 'walk.soren:right', screen: 1, x: 70, y: 350, w: 132, h: 175, keys: [[0, { o: 0 }], [7.4, { o: 1 }]].concat(ROADS) },
      { id: 'lila4', art: 'walk.lila:right', screen: 1, x: 170, y: 380, w: 112, h: 148, keys: [[0, { o: 0 }], [7.4, { o: 1 }]].concat(ROADL) },
      { id: 'bar', art: 'cut.c3Bar', screen: 1, x: 0, y: 560, w: 390, h: 140, keys: [[0, { o: 0 }], [7.4, { o: 1 }]] }
    ],
    say: [{ at: 8.1, name: 'Lila', col: '#3aa6a6', text: 'You owe me a fan. So now you are my guard!' }]
  };
  // ---- c3Moss ----
  // Shots: 1 wide: the bandit camp at dusk, the fire, a big mossy shape asleep, hold (0-2.4) | 2 EXPENSIVE, on ones:
  // the ground shakes, he crouches (anticipation), rises tall, 2 smear frames, settle, hold (2.4-5.0) | leaf dip |
  // 3 close: his eyes open under the moss, the club on his shoulder, the line, end on ink (5.0-8.0).
  // Palette: dusk bands, leaf green, sand; accent: the camp-fire ember.
  var S2 = {
    id: 'c3Moss', style: 'anime', w: 390, h: 693, len: 8.0, out: F(8), stills: [1.8, 4.4, 6.8],
    aria: 'A bandit camp at dusk: by the fire a huge man covered in moss stands up with a tree-trunk club, and his eyes open.',
    cam: [[0, 195, 600, 0.8], [2.4, 195, 560, 0.9, 1], [5.0, 195, 330, 1.2]],
    dips: [[5.0, '#6f8a43']],
    shake: [[F(70), F(8), 4]],
    layers: [
      { id: 'camp', flat: 1, art: 'cut.c3MossCamp', x: 0, y: 0, w: 390, h: 900, keys: [[0, {}], [5.0, { dim: 1 }]] },
      { id: 'embers', fx: [{ type: 'sparks', from: 0, to: 5.0, n: 16, x: 195, y: 690, still: 1.8 }] },
      { id: 'moss', art: 'foe.c3_moss', x: 65, y: 380, w: 260, h: 236, ox: 130, oy: 236, ones: 1,
        keys: [[0, { sy: 0.7, y: 40 }], [2.4, { sy: 0.7, y: 40 }], [F(64), { sy: 0.62, y: 50 }],   // crouch (anticipation)
          [F(68), { sy: 1.15, y: -30, smear: [0, 50] }], [F(69), { sy: 1.08, y: -10, smear: [0, 24] }],   // 2 smear frames
          [F(70), { sy: 1, y: 0, smear: null }], [F(72), { sy: 1.02 }], [F(74), { sy: 1 }], [5.0, { o: 0 }]] },
      { id: 'close', art: 'foe.c3_moss', x: 40, y: 140, w: 310, h: 282, keys: [[0, { o: 0 }], [5.0, { o: 1, y: 10 }], [5.333, { y: 0 }], [8.0, {}]] },
      { id: 'eyes', art: 'cut.c3MossEyes', x: 40, y: 140, w: 310, h: 282,
        keys: [[0, { o: 0 }], [5.5, { o: 1, art: 'cut.c3MossEyes' }], [5.75, { art: 'cut.c3MossEyes:b' }], [8.0, {}]] }
    ],
    say: [{ at: 6.2, name: 'Big Moss', col: '#6f8a43', text: 'This road is mine. Pay the toll!' }]
  };
  // ---- c3Grell ----
  // Shots: 1 wide: night roofs, the moon, a hunter's hat on a chimney, hold (0-2.6) | 2 EXPENSIVE, on ones: Thorne swings
  // the crossbow round (anticipation), 2 smear frames, the bolt flies, speed lines (2.6-5.2) | ember dip |
  // 3 his two hounds leap in, left and right, on twos (5.2-7.0) | 4 Soren, calm then mad; the line, end on ink (7.0-9.0).
  // Palette: NIGHT bands, the moon, hunter blue; accent: ember (the dip, Soren's sparks).
  var S3 = {
    id: 'c3Grell', style: 'anime', w: 390, h: 693, len: 9.0, out: F(8), stills: [2.0, 4.6, 6.4, 8.4],
    aria: 'On the night roofs of Bellmarch the hunter Thorne swings up his crossbow and shoots, two hounds leap in, and Soren draws his sword.',
    cam: [[0, 195, 560, 0.8], [2.6, 195, 420, 1.1, 1], [5.2, 195, 346, 1]],
    dips: [[5.2, EMB]],
    shake: [[F(98), F(5), 3]],
    layers: [
      { id: 'roofs', flat: 1, art: 'cut.c3Roofs', x: 0, y: 0, w: 390, h: 900, keys: [[0, {}], [7.0, { o: 0 }]] },
      { id: 'hunter', art: 'foe.c3_grell', x: 85, y: 300, w: 240, h: 218, ox: 120, oy: 109, ones: 1,
        keys: [[0, { o: 0.9, dim: 1, y: 20 }], [2.6, { dim: 0, y: 0, r: 0 }], [F(90), { r: 8 }], [F(94), { r: 14, x: 6 }],   // turns away (anticipation)
          [F(96), { r: -10, x: -4, smear: [24, 0] }], [F(97), { r: -16, smear: [12, 0] }],   // 2 smear frames
          [F(98), { r: -18, smear: null }], [F(100), { r: -14 }], [F(102), { r: -15 }], [5.2, { o: 0 }]] },
      { id: 'bolt', art: 'cut.c3Bolt', x: 40, y: 380, w: 160, h: 20, ox: 80, oy: 10,
        keys: [[0, { o: 0 }], [F(98), { o: 1, x: 0 }], [F(100), { x: -60 }], [F(102), { x: -140 }], [F(104), { x: -240, o: 0 }]] },
      { id: 'speed', fx: [{ type: 'lines', from: F(98), to: 5.0, x: 160, y: 390, n: 12, ang: 3.1416, fan: 0.8, col: '#fff', still: 4.6 }] },
      { id: 'fang', art: 'foe.c3_fang', screen: 1, x: 10, y: 380, w: 180, h: 144,
        keys: [[0, { o: 0 }], [5.2, { o: 1, x: -160 }], [5.333, { x: -60, y: -20 }], [5.5, { x: 0, y: 0 }], [7.0, { o: 0 }]] },
      { id: 'snap', art: 'foe.c3_snap', screen: 1, x: 200, y: 380, w: 180, h: 144, ox: 90,
        keys: [[0, { o: 0, sx: -1 }], [5.6, { o: 1, x: 160 }], [5.75, { x: 60, y: -20 }], [5.917, { x: 0, y: 0 }], [7.0, { o: 0 }]] },
      { id: 'soren', art: 'portrait.soren:flat', x: 95, y: 250, w: 200, h: 240,
        keys: [[0, { o: 0 }], [7.0, { o: 1, y: 8 }], [7.3, { y: 0 }], [7.7, { art: 'portrait.soren:mad' }], [8.2, { sy: 1.01 }], [8.6, { sy: 1 }]] },
      { id: 'glow', fx: [{ type: 'sparks', from: 7.7, to: 9.0, n: 12, x: 160, y: 420, still: 8.4 }] }
    ],
    say: [{ at: 7.9, name: 'Soren', col: '#ff7a3c', text: 'Leave her out of this, hunter.' }]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S1.id] = S1; R[S2.id] = S2; R[S3.id] = S3;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c3Meeting: S1, c3Moss: S2, c3Grell: S3 };
})(typeof window !== 'undefined' ? window : globalThis);
