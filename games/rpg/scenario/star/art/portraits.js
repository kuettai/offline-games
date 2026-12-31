// Pip Star Crew art: the five heroes' big portraits (Gear card and story actors) in the Sharp style. Owner pick
// 2026-12-31 (style A). Shape data only; games/rpg/art/portrait.js draws it. Each hero breaks the bust outline in a place
// no other does: Kip scarf and spikes, Oda leaf hood and satchel, Bex fist and topknot, Lumo staff and hair, Rook-7 cannon.
// Registers RPGStarArt.portrait[id](pose), viewBox 0 0 96 120, poses flat smile sad open mad. Walk and fight art stay
// in art/heroes.js; guests and people keep RPGStarArt.face. A part: [layer b|m|h|f, kind p|c|t|l, data, colour].
(function (root) {
  'use strict';
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var PT = root.RPGPortrait, C = PT.C, R = PT.R; void C;
  var K = { white: '#ffffff', pink: '#ff5fa8', lemon: '#ffe36e', orange: '#ffb547', violet: '#8f5cff', peri: '#7d7ff7', mint: '#34e2c4',
    lime: '#b9f14d', aqua: '#4fe3ec', sky: '#5bb8f7', red: '#ff6b5a', sand: '#f6d58e', sand2: '#e8b96a', stone: '#d9cdb4', stone2: '#b9a98a',
    skin: '#ffd0b0', skin2: '#c68660', skin3: '#e0a47c', plate: '#f1f4f7', hairR: '#c7382a', lav: '#b9a6ff', hoodIn: '#6f9e2e', navy: '#1f1c4d' };
  var H = {};
  H.kip = { lift: 9, neck: [48, 66], skin: K.skin, iris: '#2b7fd0',
    parts: [
      ['b', 'p', 'M58 74 C70 74 80 69 93 60 C91 68 93 76 89 85 C80 85 70 87 60 85Z', K.sky],
      ['m', 'p', 'M22 122 C21 92 28 78 40 74 L56 74 C68 78 75 92 74 122Z', K.orange],
      ['m', 'l', ['M48 84 V122', 1.6]],
      ['m', 'p', R(43, 60, 10, 16), K.skin],
      ['m', 'p', 'M38 73 L31 85 L44 81Z', K.orange], ['m', 'p', 'M58 73 L65 85 L52 81Z', K.orange],
      ['m', 'p', 'M35 68 C42 77 55 77 62 68 L64 76 C56 85 40 85 33 76Z', K.sky],
      ['m', 'p', 'M42 80 L37 108 L46 111 L51 82Z', K.sky],
      ['h', 'c', [31, 46, 4], K.skin], ['h', 'c', [66, 46, 4], K.skin],
      ['h', 'p', 'M31 42 C31 29 39 24 48 24 C58 24 66 29 66 42 C66 53 60 62 48 66 C38 62 31 53 31 42Z', K.skin],
      ['h', 'p', 'M30 42 C27 30 31 18 38 14 L40 21 L45 7 L50 19 L59 5 L60 18 L71 11 L67 25 C70 30 69 38 66 42 L62 34 L58 38 L54 31 L49 37 L45 31 L40 37 L36 33Z', K.lemon],
      ['h', 'p', 'M26 31 Q48 25 70 31 L70 36 Q48 30 26 36Z', K.pink],
      ['h', 'c', [40, 29, 6.5], K.aqua], ['h', 'c', [56, 28, 6.5], K.aqua],
      ['h', 'l', ['M37 26 l3 -2 M53 25 l3 -2', 1.6, '#fff']]
    ],
    face: { eyes: [[41, 46], [56, 46]], type: 'round', w: 3.6, h: 4.4, smileEye: 'arc', browY: 39.5, browL: 8, browW: 2, browTilt: -0.6,
      nose: 'dot', noseAt: [49, 52], mouth: 'grin', mouthAt: [48, 58], hw: 6, cheeks: [[37, 53], [61, 53]], temple: [66, 34], top: [48, 1] } };

  H.oda = { lift: 11, neck: [48, 68], skin: K.skin, iris: '#2f8f6e',
    parts: [
      ['b', 'p', 'M23 62 C19 40 27 22 45 18 C50 11 57 7 66 5 C63 11 61 15 60 20 C70 26 75 40 73 62 C73 72 68 78 62 80 L34 80 C28 78 23 72 23 62Z', K.lime],
      ['m', 'p', 'M26 122 C26 96 32 84 40 80 L56 80 C64 84 70 96 70 122Z', K.mint],
      ['m', 'p', R(43, 62, 10, 18), K.skin],
      ['m', 'p', 'M28 88 C34 76 62 76 68 88 L62 94 Q48 86 34 94Z', K.lime],
      ['m', 't', ['M64 86 L24 112', 4], K.sand2],
      ['h', 'l', ['M64 7 Q57 16 47 21', 1.6]],
      ['h', 'p', 'M29 58 C28 42 36 30 48 30 C60 30 68 42 67 58Z', K.hoodIn],
      ['h', 'p', 'M31 50 C31 38 38 32 48 32 C58 32 65 38 65 50 C65 61 57 68 48 68 C39 68 31 61 31 50Z', K.skin],
      ['h', 'c', [33, 42, 4], K.navy], ['h', 'c', [36, 37, 5], K.navy], ['h', 'c', [43, 34, 5.5], K.navy],
      ['h', 'c', [51, 33.5, 5.5], K.navy], ['h', 'c', [58, 36, 5], K.navy], ['h', 'c', [63, 41, 4], K.navy],
      ['f', 'p', 'M6 98 Q6 92 12 92 L34 92 Q38 92 38 98 L38 116 Q38 122 34 122 L10 122 Q6 122 6 116Z', K.sand],
      ['f', 'p', 'M6 98 Q6 92 12 92 L34 92 Q38 92 38 98 L36 106 L8 106Z', K.sand2],
      ['f', 'p', 'M20 95 h4 v3 h3 v4 h-3 v3 h-4 v-3 h-3 v-4 h3z', K.white]
    ],
    face: { eyes: [[42, 51], [55, 51]], type: 'soft', w: 3.3, h: 3, lid: 0.45, smileEye: 'arc', browY: 45, browL: 6, browW: 1.8, browTilt: 0,
      nose: 'tiny', noseAt: [49, 56], mouth: 'small', mouthAt: [48, 61], hw: 4, cheeks: [[37, 57], [59, 57]], temple: [64, 44], top: [56, 0] } };

  H.bex = { lift: 2, neck: [48, 64], skin: K.skin2, iris: '#6b3417',
    parts: [
      ['b', 'p', 'M57 13 C70 2 88 8 88 28 C84 22 76 20 66 22Z', K.hairR],
      ['m', 'p', 'M2 122 C2 96 10 84 26 78 L38 70 L58 70 L70 78 C86 84 94 96 94 122Z', K.red],
      ['m', 'p', R(38, 56, 20, 18), K.skin2],
      ['m', 'l', ['M30 84 L40 122 M66 84 L56 122', 2]],
      ['m', 'p', 'M1 98 C1 80 13 73 28 77 C31 86 27 95 18 99Z', K.stone],
      ['m', 'p', 'M95 98 C95 80 83 73 68 77 C65 86 69 95 78 99Z', K.stone],
      ['h', 'c', [34, 45, 3.5], K.skin2], ['h', 'c', [62, 45, 3.5], K.skin2],
      ['h', 'p', 'M34 40 C34 28 40 22 48 22 C57 22 62 28 62 40 L62 50 C62 58 57 64 48 66 C39 64 34 58 34 50Z', K.skin2],
      ['h', 'p', 'M33 41 C32 26 40 19 48 19 C57 19 64 26 63 41 C60 32 54 30 48 30 C42 30 36 32 33 41Z', K.hairR],
      ['h', 'c', [54, 14, 7.5], K.hairR],
      ['h', 'p', 'M33 36 Q48 30 63 36 L63 41 Q48 35 33 41Z', K.lemon],
      ['h', 'p', 'M55 55 l6 -2 l1 3 l-6 2z', K.white],
      ['f', 't', ['M17 122 L17 92', 11], K.skin2],
      ['f', 'p', R(6, 84, 22, 9), K.lemon],
      ['f', 'p', 'M4 62 Q4 54 12 54 L25 54 Q31 54 31 62 L31 79 Q31 85 25 85 L10 85 Q4 85 4 79Z', K.stone],
      ['f', 'l', ['M9 62 h17 M9 68 h17 M14 56 v6 M20 56 v6', 1.6]]
    ],
    face: { eyes: [[42, 45], [55, 45]], type: 'fierce', w: 3.6, h: 2.3, smileEye: 'squint', browY: 39.5, browL: 9, browW: 3.4, browTilt: 1,
      nose: 'broad', noseAt: [49, 51], mouth: 'big', mouthAt: [48, 58], hw: 7, cheeks: [[38, 52], [59, 52]], temple: [61, 31], top: [48, 0] } };

  H.lumo = { note: 1, lift: -2, neck: [48, 56], skin: K.skin3, iris: '#5a3fb8',
    parts: [
      ['b', 't', ['M82 122 L80 18', 4], K.sand2],
      ['b', 'c', [80, 11, 7], K.lemon], ['b', 'c', [80, 11, 3], K.peri],
      ['b', 'p', 'M31 28 C31 10 39 2 48 2 C58 2 65 10 65 28 L67 86 L29 86Z', K.lav],
      ['m', 'p', 'M24 122 C24 96 30 76 40 70 L56 70 C66 76 72 96 72 122Z', K.peri],
      ['m', 'p', R(44, 50, 8, 22), K.skin3],
      ['m', 'p', 'M37 76 L35 58 L44 64 L48 69 L52 64 L61 58 L59 76Z', '#a9abff'],
      ['m', 'p', R(45, 76, 6, 46), K.lemon],
      ['h', 'p', 'M37 26 C37 14 41 8 48 8 C55 8 59 14 59 26 L58 40 C57 50 53 56 48 56 C43 56 39 50 38 40Z', K.skin3],
      ['h', 'p', 'M36 32 C35 14 42 7 49 8 C47 17 43 24 36 32Z', K.lav],
      ['h', 'p', 'M60 32 C61 14 55 7 48 8 C50 17 54 24 60 32Z', K.lav],
      ['f', 'p', 'M64 84 C72 79 86 81 88 91 L86 104 L68 104Z', K.peri],
      ['f', 'c', [81, 88, 4.5], K.skin3]
    ],
    face: { eyes: [[43, 35], [54, 35]], type: 'small', w: 2, h: 2.4, smileEye: 'arc', browY: 28.5, browL: 7, browW: 1.4, browTilt: -0.9, glasses: 5,
      nose: 'long', noseAt: [49, 38], mouth: 'small', mouthAt: [48, 49], hw: 3.4, cheeks: [[40, 43], [57, 43]], temple: [59, 20], top: [26, 6] } };

  H.rook = { lift: 3, neck: [49, 56], skin: K.plate, robot: true,
    parts: [
      ['m', 'p', 'M10 122 L10 78 Q10 70 18 70 L78 70 Q86 70 86 78 L86 122Z', K.plate],
      ['m', 'p', R(41, 52, 16, 20), K.stone2],
      ['m', 'l', ['M43 58 h12 M43 64 h12', 1.6]],
      ['m', 'p', R(34, 82, 26, 20), K.aqua],
      ['m', 'c', [47, 90, 3], K.navy], ['m', 'p', R(46, 90, 2, 7), K.navy],
      ['m', 'p', 'M2 74 Q2 66 10 66 L22 66 Q26 66 26 72 L26 92 L2 92Z', K.stone],
      ['h', 'p', R(22, 28, 6, 14), K.stone], ['h', 'p', R(70, 28, 6, 14), K.stone],
      ['h', 'l', ['M49 16 V8', 2.6]],
      ['h', 'p', 'M28 22 Q28 16 34 16 L64 16 Q70 16 70 22 L70 48 Q70 54 64 54 L34 54 Q28 54 28 48Z', K.plate],
      ['h', 'p', 'M32 26 Q32 23 35 23 L63 23 Q66 23 66 26 L66 39 Q66 42 63 42 L35 42 Q32 42 32 39Z', K.navy, 'flat'],
      ['f', 'p', 'M72 118 L72 74 Q72 66 80 66 L88 66 Q95 66 95 74 L95 118Z', K.stone],
      ['f', 'p', 'M74 66 L74 46 Q74 42 78 42 L90 42 Q94 42 94 46 L94 66Z', K.stone2],
      ['f', 'p', R(72, 80, 23, 5), K.aqua],
      ['f', 'p', 'M77 44 a7 3 0 1 0 14 0 a7 3 0 1 0 -14 0z', K.navy, 'flat']
    ],
    face: { eye: [49, 32.5], grille: [49, 48], antenna: [49, 5], cheeks: [[36, 46], [62, 46]], temple: [69, 14], top: [22, 6] } };
  A.portrait = A.portrait || {};
  Object.keys(H).forEach(function (id) { A.portrait[id] = function (pose, o) { return PT.draw(H[id], pose, o); }; });
})(typeof window !== 'undefined' ? window : globalThis);
