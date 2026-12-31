// Pip Ember & Ribbon cut-scenes, chapter 6 (ui/cut-player.js plays them; art: art/ch6/cuts.js, fx: art/cuts.js).
// c6Dance: anime, 10.4 s, before scene c6_spare. Data format: the rpg-cutscenes skill (scene-format.md).
// Shots: 1 wide: the Valley Front, Hask's pike line charges from the right on twos, Bram lowers his shield and the
// charge stops, hold (0-2.4) | 2 close on General Hask shouting; Dob's drum beats, Hask goes still, hold (2.4-4.8) |
// pink dip | 3 SAKUGA, on ones: Lila dances between the lines, crouch 4 frames, 2 smears, a spin, land, hold (4.8-7.6) |
// 4 the pikes go down one by one, petals fall, Soren and Bram watch, hold to ink (7.6-10.4). World 390 x 1100.
// Palette (closed): kit dusk set + plum-brown ink; ONE accent: Lila pink #ff5fa8 (ribbons, petals, the dip).
(function (root) {
  'use strict';
  var PINK = '#ff5fa8';
  var F = function (f) { return f / 24; };   // a frame number at 24 fps
  var CHARGE = [[0, { x: 96 }]];
  for (var f = 2; f <= 36; f += 2) CHARGE.push([F(f), { x: 96 - f * 2.6, y: (f / 2) % 2 ? -3 : 0 }]);
  CHARGE.push([F(40), { x: 2, y: 0 }], [F(43), { x: 8 }], [F(46), { x: 6 }]);   // the stop: a lurch back, settle
  var PET = [[0, { o: 0 }]];
  for (f = 116; f <= 250; f += 4) PET.push([F(f), { o: 1, art: (f / 4) % 2 ? 'cut.c6Petals:b' : 'cut.c6Petals', y: (f - 116) * 0.6 - 40 }]);
  var S = {
    id: 'c6Dance', style: 'anime', w: 390, h: 693, len: 10.4, out: F(8),
    aria: 'On the Valley Front, General Hask\'s pike line charges until Bram lowers his shield; Dob drums, Lila dances between the two lines, petals fall, and one by one the soldiers lower their pikes while Soren and Bram watch.',
    stills: [1.9, 4.2, 5.5, 9.8],
    cam: [[0, 195, 640, 0.8], [2.4, 195, 660, 0.85, 1], [2.4, 195, 380, 1.1], [4.8, 195, 372, 1.14, 1],
      [4.8, 195, 660, 1.0], [7.6, 195, 650, 1.02, 1], [7.6, 195, 640, 0.9], [10.4, 195, 630, 0.95, 1]],
    dips: [[4.8, PINK]],
    shake: [[F(40), F(4), 2], [F(136), F(4), 2]],
    layers: [
      { id: 'valley', flat: 1, art: 'cut.c6Valley', x: 0, y: 0, w: 390, h: 1100 },
      { id: 'line', art: 'cut.c6Line', x: 150, y: 600, w: 300, h: 170,
        keys: CHARGE.concat([[7.9, { art: 'cut.c6Line:1' }], [8.25, { art: 'cut.c6Line:2' }], [8.6, { art: 'cut.c6Line:3' }], [8.95, { art: 'cut.c6Line:4' }], [9.3, { art: 'cut.c6Line:5' }]]) },
      { id: 'bram', art: 'cut.c6Bram', x: 12, y: 596, w: 110, h: 146, ox: 55, oy: 146,
        keys: [[0, { sy: 1 }], [F(30), { sy: 1.03 }], [F(34), { art: 'cut.c6Bram:down', sy: 0.98 }], [F(36), { sy: 1 }]] },
      { id: 'hask', art: 'cut.c6Hask', x: 75, y: 240, w: 240, h: 285,
        keys: [[0, { o: 0 }], [2.4, { o: 1, y: 6 }], [F(62), { y: 0 }], [3.6, { art: 'cut.c6Hask:still', y: -4 }], [F(90), { y: 0 }], [4.8, { o: 0 }]] },
      { id: 'lila', art: 'walk.lila:down', x: 140, y: 560, w: 110, h: 146, ox: 55, oy: 146, ones: 1,
        keys: [[0, { o: 0 }], [4.8, { o: 1, y: 8 }], [F(118), { y: 0 }], [F(120), { art: 'walk.lila:right', x: -20 }],
          [F(124), { sy: 0.88, sx: 1.06 }],                                                     // anticipation: she crouches
          [F(128), { y: -44, sy: 1.12, sx: 0.94, smear: [0, 34] }],                             // smear 1, she leaps
          [F(129), { y: -62, smear: [0, 18] }],                                                  // smear 2
          [F(130), { y: -66, sx: -1, sy: 1, smear: null }], [F(132), { y: -58, sx: 1, art: 'walk.lila:down' }],
          [F(134), { y: -30, sx: -1 }], [F(136), { y: 0, sx: 1, sy: 0.9 }], [F(138), { sy: 1 }],
          [6.4, { art: 'walk.lila:right', x: -6 }], [6.7, { x: 6 }], [7.0, { art: 'walk.lila:down', x: 0 }]] },
      { id: 'dob', art: 'portrait.dob:smile', screen: 1, x: 8, y: 470, w: 140, h: 175, ox: 70, oy: 175,
        keys: [[0, { o: 0 }], [3.2, { o: 1, y: 30 }], [F(80), { y: 0 }], [3.6, { sy: 0.96 }], [F(90), { sy: 1 }], [4.8, { o: 0 }]] },
      { id: 'beat', fx: [{ type: 'lines', from: 3.55, to: 4.2, x: 80, y: 520, n: 10, ang: -0.8, fan: 1.6, col: '#f3bf55', still: 3.7 }] },
      { id: 'petals', art: 'cut.c6Petals', screen: 1, x: 0, y: 0, w: 390, h: 693, keys: PET },
      { id: 'soren', art: 'portrait.soren:flat', screen: 1, x: 0, y: 520, w: 136, h: 170, ox: 68, oy: 170,
        keys: [[0, { o: 0 }], [7.6, { o: 1, y: 24 }], [F(186), { y: 0 }], [9.4, { art: 'portrait.soren:smile' }]] },
      { id: 'bramP', art: 'portrait.bram:flat', screen: 1, x: 254, y: 520, w: 136, h: 170, ox: 68, oy: 170,
        keys: [[0, { o: 0 }], [7.6, { o: 1, y: 24 }], [F(188), { y: 0 }], [9.5, { art: 'portrait.bram:smile' }]] }
    ]
  };
  var R = root.RPGCutScenes = root.RPGCutScenes || {};
  R[S.id] = S;
  if (typeof module !== 'undefined' && module.exports) module.exports = { c6Dance: S };
})(typeof window !== 'undefined' ? window : globalThis);
