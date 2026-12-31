// Pip Ember & Ribbon art: the cast as shape data for RPGPortrait.draw (style A, Sharp bust), viewBox 0 0 96 120.
// From the look mock (look/src/cast.js, owner pick 2026-12-31): Soren A (calm face: hazel eyes, straight soft brows),
// Lila A, plus B looks kept for story poses. A part: [layer b|m|h|x|f, kind p|c|t|l, data, colour, 'flat' or null, poses].
// Layer x, p[5] pose filters and the poses curse / sleep need the portrait hooks (build-lead/ENGINE-NEEDS.md, art 2).
// Registers RPGRibbonArt.portrait[heroId](pose) and RPGRibbonArt.face[personId](pose); graded by art/theme.js.
(function (root) {
  'use strict';
  var R = function (x, y, w, h) { return 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h' + -w + 'z'; };
  var EMB = '#ff7a1a', GLOW = '#ffc46b', SMOKE = '#2a2440';
  var P = {
    soren: { hair: '#3d3756', streak: '#e3dff0', skin: '#f1c6a4', coat: '#4a4566', cloak: '#6a6592', band: '#c9cbe0', gem: '#b9a6ff', hilt: '#6b4a3a', steel: '#aeb3c9', sheath: '#4a3550', fist: '#e9b796', ember: EMB, glow: GLOW },
    lila: { hair: '#f07a52', ribbon: '#ff5fa8', ribbon2: '#4fe3ec', skin: '#e8a67c', top: '#34c9b4', frill: '#ffe36e', fan: '#ffe36e', fan2: '#ff8fb0', shell: '#fff6ee', flower: '#ffffff' },
    varek: { hair: '#dfe3f0', skin: '#f2d9c8', steel: '#8e9bb5', dark: '#56607a', crown: '#4b5470', ice: '#a9e4ff', cape: '#3e3a73' },
    bram: { skin: '#e0a47c', steel: '#b9c0d4', tabard: '#4d6fd1', plume: '#ff6b5a', wood: '#c98a4e', stache: '#ece8f4' },
    dob: { skin: '#ffd0b0', vest: '#ffb547', drum: '#ff6b5a', rim: '#ffe36e', hat: '#7cc04f', feather: '#ffe36e', stick: '#c98a4e', shirt: '#ffffff' },
    hale: { skin: '#d9a27f', robe: '#5d6fa3', sleeve: '#7d8fc3', hat: '#e8b96a', beard: '#f1eef7', wood: '#c98a4e', sash: '#e8b96a' },
    pim: { skin: '#e0a47c', hair: '#e6e2ee', shawl: '#ff9a8a', dress: '#5bb8f7', needle: '#c98a4e', shell: '#fff6ee' },
    ostra: { skin: '#f7d6c4', hair: '#a8325e', gown: '#8f5cff', lace: '#fff6fb', gold: '#ffe36e', fan: '#ff5fa8' },
    fenn: { skin: '#f0c09a', hat: '#d6336c', band: '#ffe36e', plume: '#ffe36e', coat: '#34c9b4', lapel: '#ffe36e', cape: '#d6336c', cane: '#4a3550', hair: '#2b2748' },
    queen: { skin: '#f4d2bc', hair: '#4a4166', streak: '#e3dff0', veil: '#ece4ff', gown: '#9d7be8', lace: '#ffffff', band: '#c9cbe0', gem: '#b9a6ff' },
    shade: { body: '#3b3358', smoke: SMOKE, mask: '#f0e9da', ember: EMB, glow: GLOW, horn: '#2a2440' }
  };
  var H = {};
  var c = P.soren;
  // ---------------- SOREN A: lopsided cloak, hilt over his right shoulder (viewer left), ember fist ----------------
  H.soren = { color: '#8f86d6', lift: -2, neck: [48, 60], skin: c.skin, iris: '#9a6a3a',
    parts: [
      ['b', 'p', 'M10 122 C4 104 12 92 8 78 C16 86 20 76 18 62 C26 76 30 88 26 104 L28 122Z', SMOKE, 'flat', ['curse']],
      ['b', 'p', 'M88 122 C94 104 86 94 90 80 C82 88 80 76 82 66 C72 80 70 92 74 110Z', SMOKE, 'flat', ['curse']],
      ['b', 't', ['M62 104 L22 20', 6], c.sheath],
      ['b', 't', ['M22 20 L14 4', 4.4], c.hilt],
      ['b', 'p', 'M12 30 L30 18 L33 22 L15 34Z', c.steel],
      ['b', 'c', [13, 3, 3], c.steel],
      ['m', 'p', 'M16 122 C17 96 24 80 36 74 L60 74 C72 80 80 96 80 122Z', c.coat],
      ['m', 'p', R(43, 52, 10, 24), c.skin],
      ['m', 'p', 'M37 72 L48 84 L59 72 L61 78 L48 90 L35 78Z', '#2f2b45'],
      ['m', 'l', ['M30 92 L40 122', 1.4]],
      ['m', 'p', 'M50 74 C64 66 84 70 91 86 L95 122 L62 122 L57 113 L61 105 L54 99 L57 91 L50 86Z', c.cloak],
      ['m', 'c', [56, 80, 3.4], c.band],
      ['m', 'c', [76, 99, 15], c.glow, 'flat', ['curse']],
      ['f', 't', ['M78 122 L78 110', 9], '#ece8f4'], ['f', 'l', ['M73.5 116 l9 -2 M73.5 120 l9 -2', 1.1]],
      ['f', 'p', 'M66 100 C65 92 68 86 76 86 L84 87 C89 88 90 94 89 100 C89 107 85 111 78 111 L72 111 C68 111 66 106 66 100Z', c.fist],
      ['f', 'l', ['M71 87.5 v5 M76 87 v6 M81 87.5 v5 M66 99 C70 97 76 98 80 101', 1.1]],
      ['f', 'l', ['M69 91 l4 4 l-2 4 l5 3 M80 89 l-2 5 l3 3', 1.7, EMB]],
      ['h', 'c', [32, 41, 3.4], c.skin], ['h', 'c', [64, 41, 3.4], c.skin],
      ['h', 'p', 'M33 36 C33 22 40 16 48 16 C56 16 63 22 63 36 C63 48 58 56 48 60 C38 56 33 48 33 36Z', c.skin],
      ['h', 'p', 'M31 40 C28 26 32 12 46 9 C56 7 66 12 70 20 L77 19 L71 27 L77 31 L66 33 C64 27 60 24 54 22 C46 21 38 26 34 37Z', c.hair],
      ['h', 'p', 'M44 10 C52 11 57 17 59 23 L55 22.4 C52 17 48 13 44 10Z', c.streak],
      ['h', 'p', 'M44 10 C52 11 57 17 59 23 L55 22.4 C52 17 48 13 44 10Z', EMB, 'flat', ['curse']],
      ['h', 'p', 'M41 22 C37 26 36 31 37 35 L41 28Z', c.hair],
      ['h', 'p', 'M33 29.5 Q48 24.5 63 29.5 L63 32 Q48 27 33 32Z', c.band],
      ['h', 'c', [48, 27.2, 1.7], c.gem],
      ['x', 'l', ['M35 44 l3 3 l-1 3 l3 2 M60 47 l-2 3 l2 2', 1.5, EMB], null, null, ['curse']]
    ],
    face: { eyes: [[41, 41.5], [55, 41.5]], w: 3.2, h: 2.6, smileEye: 'squint', browY: 35.4, browL: 8.6, browW: 2.1, browTilt: 0.3,   // LOOK: calm and warm, no heavy lid
      nose: 'long', noseAt: [48.5, 42], mouth: 'small', mouthAt: [48, 53], hw: 3.6, cheeks: [], temple: [62, 30], top: [48, 4] } };
  // ---------------- SOREN B: torn mantle strips blowing right, low tail, hood bunched at the neck ----------------
  H.sorenB = { color: '#8f86d6', lift: -2, neck: [48, 60], skin: c.skin, iris: '#9a6a3a',
    parts: [
      ['b', 'p', 'M8 122 C2 104 10 92 6 78 C14 86 18 76 16 62 C24 76 28 88 24 104 L26 122Z', SMOKE, 'flat', ['curse']],
      ['b', 't', ['M60 104 L24 16', 6], c.sheath],
      ['b', 't', ['M24 16 L18 2', 4.4], c.hilt],
      ['b', 'p', 'M14 26 L32 14 L35 18 L17 30Z', c.steel],
      ['b', 'p', 'M60 78 C72 72 84 70 96 64 L90 72 L96 76 L88 80 L95 86 L84 88 L90 96 L76 92Z', c.cloak],
      ['b', 'p', 'M60 40 C70 44 78 48 92 46 C86 52 78 54 64 50Z', c.hair],
      ['m', 'p', 'M18 122 C18 96 25 80 37 74 L59 74 C71 80 78 96 78 122Z', c.coat],
      ['m', 'p', R(43, 52, 10, 24), c.skin],
      ['m', 'p', 'M30 76 C36 66 60 66 66 76 C62 84 34 84 30 76Z', c.cloak],
      ['m', 'p', 'M52 78 C66 74 80 80 84 96 L86 122 L60 122 L56 110 L60 100 L54 92Z', c.cloak],
      ['m', 'l', ['M36 84 L46 122', 1.4]],
      ['m', 'c', [77, 99, 15], c.glow, 'flat', ['curse']],
      ['f', 't', ['M79 122 L79 110', 9], '#ece8f4'], ['f', 'l', ['M74.5 116 l9 -2 M74.5 120 l9 -2', 1.1]],
      ['f', 'p', 'M67 100 C66 92 69 86 77 86 L85 87 C90 88 91 94 90 100 C90 107 86 111 79 111 L73 111 C69 111 67 106 67 100Z', c.fist],
      ['f', 'l', ['M72 87.5 v5 M77 87 v6 M82 87.5 v5 M67 99 C71 97 77 98 81 101', 1.1]],
      ['f', 'l', ['M70 91 l4 4 l-2 4 l5 3 M81 89 l-2 5 l3 3', 1.7, EMB]],
      ['h', 'c', [32, 41, 3.4], c.skin], ['h', 'c', [64, 41, 3.4], c.skin],
      ['h', 'p', 'M33 36 C33 22 40 16 48 16 C56 16 63 22 63 36 C63 48 58 56 48 60 C38 56 33 48 33 36Z', c.skin],
      ['h', 'p', 'M30 44 C26 28 32 12 48 11 C62 11 69 22 67 40 L63 30 L60 34 L57 26 L53 31 L50 24 L46 30 L42 24 L38 31 L35 27 Z', c.hair],
      ['h', 'p', 'M50 24 L46 30 L42 24 L45 14 Z', c.streak],
      ['h', 'p', 'M50 24 L46 30 L42 24 L45 14 Z', EMB, 'flat', ['curse']],
      ['h', 'p', 'M33 32 Q48 27.5 63 32 L63 34.3 Q48 29.8 33 34.3Z', c.band],
      ['x', 'l', ['M35 44 l3 3 l-1 3 l3 2', 1.5, EMB], null, null, ['curse']]
    ],
    face: { eyes: [[41, 42], [55, 42]], w: 3.2, h: 2.6, smileEye: 'squint', browY: 36.4, browL: 8.6, browW: 2.1, browTilt: 0.3,   // LOOK: calm
      nose: 'long', noseAt: [48.5, 42.5], mouth: 'small', mouthAt: [48, 53.5], hw: 3.6, cheeks: [], temple: [63, 31], top: [48, 4] } };

  c = P.lila;
  var LILA_HEAD = [
    ['h', 'c', [32, 47, 3.6], c.skin], ['h', 'c', [64, 47, 3.6], c.skin],
    ['h', 'p', 'M31 46 C31 32 38 26 48 26 C58 26 65 32 65 46 C65 57 58 65 48 66 C38 65 31 57 31 46Z', c.skin],
    ['h', 'p', 'M30 47 C27 32 34 22 48 22 C62 22 69 32 66 47 C64 39 60 35 57 34 L55 39 L51 34 L47 39 L43 34 L40 38 L38 35 C34 37 31 42 30 47Z', c.hair],
    ['h', 'p', 'M30 44 C27 52 28 58 31 63 L34 51Z', c.hair], ['h', 'p', 'M66 44 C69 52 68 58 65 63 L62 51Z', c.hair]
  ];
  var LILA_FACE = { eyes: [[41, 47.5], [56, 47.5]], w: 3.9, h: 4.4, smileEye: 'arc', browY: 40, browL: 7, browW: 1.8, browTilt: -0.8,
    nose: 'dot', noseAt: [49, 53], mouth: 'grin', mouthAt: [48, 59], hw: 5.4, cheeks: [[36, 54], [61, 54]], temple: [65, 36], top: [48, 10] };
  function fan(cx, cy, r, a0, sweep, col, col2) {   // an open fan: a half disc from angle a0 (deg) through sweep, with spokes
    var rad = function (a) { return a * Math.PI / 180; }, pt = function (a, rr) { return [cx + rr * Math.cos(rad(a)), cy + rr * Math.sin(rad(a))].map(function (v) { return Math.round(v * 10) / 10; }); };
    var A = pt(a0, r), B = pt(a0 + sweep, r), d = 'M' + cx + ' ' + cy + ' L' + A[0] + ' ' + A[1] + ' A' + r + ' ' + r + ' 0 0 1 ' + B[0] + ' ' + B[1] + 'Z', sp = '';
    for (var i = 1; i < 5; i++) { var q = pt(a0 + sweep * i / 5, r * 0.96); sp += 'M' + cx + ' ' + cy + ' L' + q[0] + ' ' + q[1] + ' '; }
    var band = pt(a0, r * 0.7), band2 = pt(a0 + sweep, r * 0.7);
    return [['f', 'p', d, col], ['f', 'p', 'M' + A[0] + ' ' + A[1] + ' A' + r + ' ' + r + ' 0 0 1 ' + B[0] + ' ' + B[1] + ' L' + band2[0] + ' ' + band2[1] + ' A' + r * 0.7 + ' ' + r * 0.7 + ' 0 0 0 ' + band[0] + ' ' + band[1] + 'Z', col2, 'flat'],
      ['f', 'l', [sp, 1.1]], ['f', 'c', [cx, cy, 3.2], P.lila.skin]];
  }
  // ---------------- LILA A: twin buns, ribbon tails flying out both sides, two fans held out low ----------------
  H.lila = { color: '#ff8fb0', lift: 10, neck: [48, 66], skin: c.skin, iris: '#14a39a', note: true,
    parts: [
      ['b', 'p', 'M34 16 C24 10 16 20 6 14 C3 21 8 27 1 32 C11 34 17 26 23 29 C27 23 31 22 36 22Z', c.ribbon],
      ['b', 'p', 'M62 16 C72 10 80 20 90 14 C93 21 88 27 95 32 C85 34 79 26 73 29 C69 23 65 22 60 22Z', c.ribbon],
      ['m', 't', ['M33 82 L20 90', 6], c.skin], ['m', 't', ['M63 82 L76 90', 6], c.skin],
      ['m', 'p', 'M26 122 C26 94 32 80 40 76 L56 76 C64 80 70 94 70 122Z', c.skin],
      ['m', 'p', R(43, 62, 10, 16), c.skin],
      ['m', 'p', 'M33 88 Q48 94 63 88 L78 122 L18 122Z', c.top],
      ['m', 'p', 'M31 86 Q36 82 40 87 Q44 82 48 87 Q52 82 56 87 Q60 82 65 86 L64 92 Q48 98 32 92Z', c.frill],
      ['m', 'l', ['M38 76 Q48 84 58 76', 1.2]], ['m', 'c', [48, 81, 2.6], c.shell],
      ['h', 'c', [34, 19, 8], c.hair], ['h', 'c', [62, 19, 8], c.hair],
      ['h', 'p', 'M28 22 L34 25 L28 28Z', c.ribbon2], ['h', 'p', 'M68 22 L62 25 L68 28Z', c.ribbon2]
    ].concat(LILA_HEAD, [['h', 'c', [66, 36, 3.6], c.flower], ['h', 'c', [66, 36, 1.4], c.ribbon]],
      fan(18, 90, 17, 160, 140, c.fan, c.fan2), fan(78, 90, 17, -120, 140, c.fan, c.fan2)),
    face: LILA_FACE };
  // ---------------- LILA B: one fan raised behind her head like a sun, one low; both ribbons stream left ----------------
  H.lilaB = { color: '#ff8fb0', lift: 10, neck: [48, 66], skin: c.skin, iris: '#14a39a', note: true,
    parts: fan(74, 34, 20, 170, 200, c.fan, c.fan2).map(function (p) { return ['b'].concat(p.slice(1)); }).concat([
      ['b', 'p', 'M33 16 C22 12 14 20 2 18 C6 24 4 28 0 34 C10 32 16 26 22 28 C28 24 30 22 36 22Z', c.ribbon],
      ['b', 'p', 'M35 26 C24 28 16 38 4 40 C8 44 6 48 4 54 C14 50 20 42 26 42 C30 36 32 32 37 30Z', c.ribbon2],
      ['m', 't', ['M63 82 L74 62', 6], c.skin], ['m', 't', ['M33 82 L22 94', 6], c.skin],
      ['m', 'p', 'M26 122 C26 94 32 80 40 76 L56 76 C64 80 70 94 70 122Z', c.skin],
      ['m', 'p', R(43, 62, 10, 16), c.skin],
      ['m', 'p', 'M33 88 Q48 94 63 88 L78 122 L18 122Z', c.top],
      ['m', 'p', 'M31 86 Q36 82 40 87 Q44 82 48 87 Q52 82 56 87 Q60 82 65 86 L64 92 Q48 98 32 92Z', c.frill],
      ['m', 'c', [48, 81, 2.6], c.shell],
      ['h', 'c', [36, 18, 8.5], c.hair], ['h', 'c', [60, 18, 8.5], c.hair],
      ['h', 'p', 'M30 20 L37 24 L31 28Z', c.ribbon2], ['h', 'p', 'M66 20 L59 24 L65 28Z', c.ribbon]
    ], LILA_HEAD, [['h', 'c', [31, 36, 3.6], c.flower], ['h', 'c', [31, 36, 1.4], c.ribbon]], fan(20, 95, 16, 150, 140, c.fan2, c.fan)),
    face: LILA_FACE };

  c = P.varek;
  // ---------------- VAREK: square stacked pauldrons, spiked iron crown, high gorget, long silver hair ----------------
  H.varek = { color: '#7fb2e0', lift: -1, neck: [48, 60], skin: c.skin, iris: '#5fb8e0',
    parts: [
      ['b', 'p', 'M8 122 L14 76 L82 76 L88 122Z', c.cape],
      ['m', 'p', R(42, 50, 12, 18), c.skin],
      ['m', 'p', 'M18 122 L20 86 Q48 76 76 86 L78 122Z', c.steel],
      ['m', 'l', ['M48 84 V122 M30 96 Q48 90 66 96', 1.4]],
      ['m', 'p', 'M33 64 L63 64 L67 80 Q48 87 29 80Z', c.dark],
      ['m', 'c', [48, 100, 4.4], c.ice],
      ['f', 'p', 'M1 72 L31 68 L33 92 L3 97Z', c.steel], ['f', 'p', 'M3 94 L33 89 L33 101 L5 106Z', c.dark],
      ['f', 'p', 'M95 72 L65 68 L63 92 L93 97Z', c.steel], ['f', 'p', 'M93 94 L63 89 L63 101 L91 106Z', c.dark],
      ['h', 'p', 'M30 40 C28 22 36 12 48 12 C60 12 68 22 66 40 L68 64 L28 64Z', c.hair],
      ['h', 'c', [33, 39, 3.2], c.skin], ['h', 'c', [63, 39, 3.2], c.skin],
      ['h', 'p', 'M34 34 C34 22 40 16 48 16 C56 16 62 22 62 34 L62 44 C62 52 56 58 48 60 C40 58 34 52 34 44Z', c.skin],
      ['h', 'p', 'M33 32 C32 20 40 13 48 13 C56 13 64 20 63 32 C58 24 52 22 48 22 C44 22 38 24 33 32Z', c.hair],
      ['h', 'p', 'M32 24 L34 6 L39 16 L43 0 L48 13 L53 0 L57 16 L62 6 L64 24 Q48 19 32 24Z', c.crown],
      ['h', 'c', [48, 19.6, 2], c.ice]
    ],
    face: { eyes: [[41, 40], [55, 40]], w: 3.3, h: 2, lid: 0.42, smileEye: 'squint', browY: 34, browL: 9, browW: 2.4, browTilt: 1.8,
      nose: 'long', noseAt: [48.5, 40], mouth: 'small', mouthAt: [48, 51], hw: 3.4, cheeks: [], temple: [62, 27], top: [48, -2] } };

  c = P.bram;
  // ---------------- BRAM: the widest; big round shield low left, plumed open helm, grey moustache ----------------
  H.bram = { color: '#6f9bf0', lift: 4, neck: [50, 64], skin: c.skin, iris: '#7a5a3a',
    parts: [
      ['m', 'p', 'M4 122 C4 94 16 80 32 76 L68 76 C84 80 96 94 96 122Z', c.steel],
      ['m', 'p', R(42, 56, 16, 22), c.skin],
      ['m', 'p', 'M34 80 L66 80 L62 122 L38 122Z', c.tabard],
      ['m', 'p', 'M50 88 l5 8 l-5 8 l-5 -8z', '#ffe36e'],
      ['m', 'p', 'M68 74 C80 72 92 80 95 92 L72 90Z', c.steel],
      ['f', 'c', [20, 102, 22], c.steel], ['f', 'c', [20, 102, 16.5], c.wood], ['f', 'c', [20, 102, 5], c.steel],
      ['f', 'l', ['M20 86 V97 M20 107 V118 M4 102 H15 M25 102 H36', 1.3]],
      ['h', 'p', 'M50 16 C56 2 76 -2 90 10 C82 8 72 10 64 22Z', c.plume],
      ['h', 'c', [32, 45, 3.4], c.skin], ['h', 'c', [68, 45, 3.4], c.skin],
      ['h', 'p', 'M32 44 C32 30 40 24 50 24 C60 24 68 30 68 44 C68 56 62 64 50 66 C38 64 32 56 32 44Z', c.skin],
      ['h', 'p', 'M29 44 C27 26 37 15 50 15 C63 15 73 26 71 44 L66 44 C66 33 60 28 50 28 C40 28 34 33 34 44Z', c.steel],
      ['h', 'p', 'M29 42 L34 42 L36 58 L30 55Z', c.steel], ['h', 'p', 'M71 42 L66 42 L64 58 L70 55Z', c.steel],
      ['h', 'l', ['M50 15 V28', 1.4]],
      ['x', 'p', 'M39 56 C43 52 47 53 50 55.5 C53 53 57 52 61 56 C59 60 54 60 50 58 C46 60 41 60 39 56Z', c.stache]
    ],
    face: { eyes: [[43, 45], [57, 45]], w: 3, h: 2.4, lid: 0.38, smileEye: 'squint', browY: 39, browL: 9, browW: 3.4, browTilt: 0.6,
      nose: 'broad', noseAt: [50, 51], mouth: 'big', mouthAt: [50, 61.5], hw: 4.6, cheeks: [[38, 53], [62, 53]], temple: [69, 34], top: [50, 4] } };

  c = P.dob;
  // ---------------- DOB: round; a big drum on his back peeking over the right shoulder, floppy hat with a feather ----------------
  H.dob = { color: '#ffb547', lift: 12, neck: [48, 70], skin: c.skin, iris: '#7a4a2a',
    parts: [
      ['b', 't', ['M74 44 L88 20', 3], c.stick], ['b', 't', ['M80 46 L70 20', 3], c.stick],
      ['b', 'c', [74, 24, 2.8], '#ffffff'], ['b', 'c', [88, 20, 2.8], '#ffffff'],
      ['b', 'c', [72, 70, 23], c.drum], ['b', 'p', 'M49 66 C52 52 62 46 72 46 C82 46 92 52 95 66 Q72 58 49 66Z', c.rim],
      ['b', 'l', ['M56 84 L64 62 L72 84 L80 62 L88 84', 1.4]],
      ['m', 'p', 'M18 122 C14 100 26 84 48 84 C70 84 82 100 78 122Z', c.shirt],
      ['m', 'p', R(42, 64, 12, 22), c.skin],
      ['m', 'p', 'M18 122 C15 104 22 90 34 86 L40 122Z', c.vest], ['m', 'p', 'M78 122 C81 104 74 90 62 86 L56 122Z', c.vest],
      ['m', 't', ['M30 90 L66 122', 4], '#a8325e'],
      ['h', 'c', [31, 52, 3.6], c.skin], ['h', 'c', [65, 52, 3.6], c.skin],
      ['h', 'c', [48, 52, 17.5], c.skin],
      ['h', 'p', 'M34 38 C34 24 40 17 50 17 C60 17 64 25 64 38Z', c.hat],
      ['h', 'p', 'M58 24 C64 8 78 2 88 4 C80 10 72 16 63 28Z', c.feather],
      ['h', 'p', 'M18 50 C20 38 32 34 48 35 C64 34 76 38 80 50 C72 44 60 42 48 43 C36 42 26 44 18 50Z', c.hat],
      ['x', 'l', ['M37 58 h0.1 M40 60 h0.1 M57 58 h0.1 M60 60 h0.1', 1.8, '#c8704a']]
    ],
    face: { eyes: [[41, 52], [55, 52]], w: 3.3, h: 3.6, smileEye: 'arc', browY: 46.5, browL: 6, browW: 2, browTilt: -0.4,
      nose: 'dot', noseAt: [48, 57], mouth: 'grin', mouthAt: [48, 62.5], hw: 4.8, cheeks: [[36, 58], [60, 58]], temple: [64, 44], top: [48, 14] } };

  c = P.hale;
  // ---------------- OLD HALE (Soren's sword teacher): wide cone hat, long beard, one empty sleeve tied off ----------------
  H.hale = { color: '#9aa8d6', lift: 6, neck: [46, 62], skin: c.skin, iris: '#5a5070',
    parts: [
      ['b', 't', ['M18 122 L22 48', 4.4], c.wood],
      ['m', 'p', 'M14 122 C14 96 22 80 34 74 L58 74 C70 80 78 96 78 122Z', c.robe],
      ['m', 'p', R(40, 54, 12, 22), c.skin],
      ['m', 'l', ['M34 76 L52 104 M58 76 L44 92', 1.5]],
      ['m', 'p', R(22, 104, 52, 7), c.sash],
      ['f', 'p', 'M62 78 C74 82 84 94 92 108 C86 108 82 104 77 108 C78 100 72 94 64 92Z', c.sleeve],
      ['f', 'c', [64, 86, 3.6], c.sleeve],
      ['f', 'c', [21, 96, 5], c.skin],
      ['h', 'c', [32, 43, 3.2], c.skin], ['h', 'c', [60, 43, 3.2], c.skin],
      ['h', 'p', 'M32 40 C32 28 38 22 46 22 C54 22 60 28 60 40 C60 50 54 58 46 60 C38 58 32 50 32 40Z', c.skin],
      ['h', 'p', 'M36 55 C34 66 38 84 46 96 C54 84 58 66 56 55 Q46 62 36 55Z', c.beard],
      ['h', 'l', ['M35 48 l3 2 M57 48 l-3 2 M41 32 q5 -2 10 0', 1]],
      ['h', 'p', 'M1 28 L46 0 L91 28 Q46 37 1 28Z', c.hat],
      ['h', 'l', ['M46 1 L22 30 M46 1 L70 30 M46 1 V32', 1]]
    ],
    face: { eyes: [[40, 43], [52, 43]], w: 2.6, h: 2, lid: 0.55, smileEye: 'arc', browY: 38, browL: 8.5, browW: 3.6, browTilt: -0.6,
      nose: 'long', noseAt: [46.5, 42.5], mouth: 'small', mouthAt: [46, 54], hw: 3.2, cheeks: [], temple: [58, 34], top: [46, 22] } };

  c = P.pim;
  // ---------------- NANA PIM (Lila's grandma): the shortest; top bun with two crossed needles, round knit shawl ----------------
  H.pim = { color: '#ff9a8a', lift: 16, neck: [48, 70], skin: c.skin, iris: '#3f6e8f',
    parts: [
      ['m', 'p', 'M20 122 C20 104 30 92 48 92 C66 92 76 104 76 122Z', c.dress],
      ['m', 'p', R(43, 64, 10, 26), c.skin],
      ['m', 'p', 'M12 122 C8 100 24 84 48 82 C72 84 88 100 84 122 L70 122 C68 106 60 98 48 98 C36 98 28 106 26 122Z', c.shawl],
      ['m', 'l', ['M18 104 l4 2 M26 92 l4 3 M70 92 l-4 3 M78 104 l-4 2 M48 86 v3', 1.3]],
      ['m', 'c', [48, 104, 3], c.shell],
      ['h', 't', ['M34 4 L62 28', 2.4], c.needle], ['h', 't', ['M62 4 L34 28', 2.4], c.needle],
      ['h', 'c', [48, 18, 9.5], c.hair],
      ['h', 'c', [31, 50, 3.4], c.skin], ['h', 'c', [65, 50, 3.4], c.skin],
      ['h', 'p', 'M31 48 C31 34 38 27 48 27 C58 27 65 34 65 48 C65 59 58 67 48 68 C38 67 31 59 31 48Z', c.skin],
      ['h', 'p', 'M30 48 C28 31 36 24 48 24 C60 24 68 31 66 48 C62 38 56 33 48 33 C40 33 34 38 30 48Z', c.hair],
      ['h', 'l', ['M35 56 q2 2 4 1 M61 56 q-2 2 -4 1', 1]]
    ],
    face: { eyes: [[41, 49.5], [55, 49.5]], w: 2.3, h: 2.2, smileEye: 'arc', glasses: 4.6, browY: 43, browL: 6, browW: 1.6, browTilt: -1,
      nose: 'dot', noseAt: [48, 54], mouth: 'small', mouthAt: [48, 60], hw: 3.6, cheeks: [[37, 56], [59, 56]], temple: [64, 40], top: [48, 8] } };

  c = P.ostra;
  // ---------------- MADAME OSTRA (stage owner): a tall wine beehive with a comb, a stand-up lace fan collar ----------------
  H.ostra = { color: '#b68cff', lift: 0, neck: [48, 62], skin: c.skin, iris: '#b03a7a',
    parts: [
      ['b', 'p', 'M12 82 C2 58 12 38 28 48 L48 66 L68 48 C84 38 94 58 84 82Z', c.lace],
      ['b', 'l', ['M48 66 L14 56 M48 66 L22 44 M48 66 L74 44 M48 66 L82 56 M48 66 L8 72 M48 66 L88 72', 1.1]],
      ['m', 'p', R(43, 54, 10, 22), c.skin],
      ['m', 'p', 'M18 122 C18 96 26 82 38 76 L58 76 C70 82 78 96 78 122Z', c.gown],
      ['m', 'p', 'M36 76 Q48 92 60 76 L58 82 Q48 98 38 82Z', c.gold],
      ['m', 'c', [48, 92, 3.4], c.fan],
      ['f', 't', ['M70 122 L84 92', 4], c.gold],
      ['f', 'p', 'M76 96 L94 68 L96 82Z', c.fan], ['f', 'c', [82, 98, 4.4], c.skin],
      ['h', 'p', 'M30 44 C26 30 30 18 38 12 C35 2 44 -4 52 -2 C62 0 67 10 62 17 C68 25 68 36 66 44 C60 34 54 30 48 30 C42 30 36 34 30 44Z', c.hair],
      ['h', 'c', [33, 42, 3.2], c.skin], ['h', 'c', [63, 42, 3.2], c.skin],
      ['h', 'p', 'M33 42 C33 30 40 24 48 24 C56 24 63 30 63 42 C63 53 57 60 48 62 C39 60 33 53 33 42Z', c.skin],
      ['h', 'p', 'M31 40 C30 30 38 25 48 25 C58 25 65 30 64 40 C58 32 52 30 48 31 C42 30 36 33 31 40Z', c.hair],
      ['h', 'p', 'M40 10 L46 4 L52 8 L58 4 L62 12 Q50 8 40 10Z', c.gold],
      ['h', 'c', [64, 39, 2], c.gold],
      ['x', 'c', [58, 52, 0.9], '#1f1c4d', 'flat']
    ],
    face: { eyes: [[41, 43], [55, 43]], w: 3.2, h: 2.6, lid: 0.38, smileEye: 'squint', browY: 36.5, browL: 8, browW: 1.6, browTilt: -1.6,
      nose: 'tiny', noseAt: [48, 49], mouth: 'small', mouthAt: [48, 55], hw: 3.8, cheeks: [[37, 51], [59, 51]], temple: [63, 33], top: [48, 2] } };

  c = P.fenn;
  // ---------------- FENN (travelling troupe leader): a tall tilted top hat with a plume, curled moustache, cane ----------------
  H.fenn = { color: '#34c9b4', lift: 4, neck: [48, 62], skin: c.skin, iris: '#3a6a2a',
    parts: [
      ['b', 'p', 'M12 96 L20 62 L36 74 L60 74 L76 62 L84 96Z', c.cape],
      ['m', 'p', R(43, 54, 10, 22), c.skin],
      ['m', 'p', 'M18 122 C18 96 26 82 38 76 L58 76 C70 82 78 96 78 122Z', c.coat],
      ['m', 'p', 'M38 76 L48 98 L42 122 L30 122 L34 90Z', c.lapel], ['m', 'p', 'M58 76 L48 98 L54 122 L66 122 L62 90Z', c.lapel],
      ['m', 'p', 'M42 76 L48 84 L54 76 L52 72 L44 72Z', '#ffffff'],
      ['f', 't', ['M10 122 L24 80', 3.6], c.cane], ['f', 'c', [25, 76, 4.6], c.band], ['f', 'c', [20, 92, 5], c.skin],
      ['h', 'p', 'M30 46 C26 40 28 32 34 30 L36 44Z', c.hair], ['h', 'p', 'M66 46 C70 40 68 32 62 30 L60 44Z', c.hair],
      ['h', 'c', [33, 43, 3.2], c.skin], ['h', 'c', [63, 43, 3.2], c.skin],
      ['h', 'p', 'M34 40 C34 30 40 25 48 25 C56 25 62 30 62 40 C62 52 57 60 48 62 C39 60 34 52 34 40Z', c.skin],
      ['h', 'p', 'M33 26 L31 -2 L64 -6 L65 22Z', c.hat], ['h', 'p', 'M33 18 L64 14 L65 21 L33.6 25Z', c.band],
      ['h', 'p', 'M24 30 Q48 20 74 22 L74 27 Q48 26 24 34Z', c.hat],
      ['h', 'p', 'M62 0 C72 -8 90 -2 94 14 C86 6 76 4 64 8Z', c.plume],
      ['x', 'p', 'M40 51 C44 48 47 49 48 51 C49 49 52 48 56 51 C58 50 60 47 60 44.5 C62.5 50 58 54.5 54 53.5 C51 53 49 52 48 52 C47 52 45 53 42 53.5 C38 54.5 33.5 50 36 44.5 C36 47 38 50 40 51Z', c.hair]
    ],
    face: { eyes: [[41, 41], [55, 41]], w: 3.3, h: 3, smileEye: 'arc', browY: 35, browL: 8, browW: 2, browTilt: -1.4,
      nose: 'long', noseAt: [48.5, 41], mouth: 'grin', mouthAt: [48, 57], hw: 4.6, cheeks: [[37, 49], [60, 49]], temple: [64, 32], top: [48, 12] } };

  c = P.queen;
  // ---------------- THE QUEEN (Soren's mother, asleep): a long veil to both sides, circlet with a tall gem, the family streak ----------------
  H.queen = { color: '#b9a6ff', lift: 2, neck: [48, 62], skin: c.skin, iris: '#9a6a3a',
    parts: [
      ['b', 'p', 'M26 24 C14 46 10 88 4 122 L92 122 C86 88 82 46 70 24Z', c.veil],
      ['b', 'p', 'M30 36 C24 60 26 86 22 104 L40 96 L38 60Z', c.hair], ['b', 'p', 'M66 36 C72 60 70 86 74 104 L56 96 L58 60Z', c.hair],
      ['m', 'p', R(43, 54, 10, 22), c.skin],
      ['m', 'p', 'M20 122 C20 98 28 84 40 78 L56 78 C68 84 76 98 76 122Z', c.gown],
      ['m', 'p', 'M36 70 L40 80 L48 88 L56 80 L60 70 L64 78 L48 94 L32 78Z', c.lace],
      ['m', 'c', [48, 100, 3.4], c.gem],
      ['h', 'c', [33, 42, 3.2], c.skin], ['h', 'c', [63, 42, 3.2], c.skin],
      ['h', 'p', 'M33 40 C33 28 40 22 48 22 C56 22 63 28 63 40 C63 52 57 59 48 61 C39 59 33 52 33 40Z', c.skin],
      ['h', 'p', 'M31 44 C28 28 36 18 48 18 C60 18 68 28 65 44 C62 34 56 28 49 28 C49 32 44 32 40 30 C36 33 33 38 31 44Z', c.hair],
      ['h', 'p', 'M49 18.5 C54 20 58 24 61 30 L57.5 28.6 C55 25 52 22.5 49 21Z', c.streak],
      ['h', 'p', 'M32 26 Q48 20 64 26 L64 28.4 Q48 22.4 32 28.4Z', c.band],
      ['h', 'p', 'M44 22 L48 8 L52 22 L48 25Z', c.gem]
    ],
    face: { eyes: [[41, 41.5], [55, 41.5]], w: 3.1, h: 2.8, lid: 0.2, smileEye: 'arc', browY: 35.5, browL: 7.5, browW: 1.6, browTilt: -0.8,
      nose: 'tiny', noseAt: [48, 48], mouth: 'small', mouthAt: [48, 53.5], hw: 3.6, cheeks: [[37, 49], [59, 49]], temple: [63, 33], top: [48, 8] } };

  c = P.shade;
  // ---------------- THE SHADE (family guard spirit): a smoke-flame outline, twin horns, a bone mask, a hilt over the LEFT shoulder (Soren mirrored) ----------------
  H.shade = { color: '#8a7fb8', lift: -4, neck: [48, 60], skin: c.body, iris: c.ember,
    parts: [
      ['b', 'p', 'M2 122 C0 100 8 92 4 76 C12 82 14 70 10 56 C20 64 22 52 20 38 C28 46 30 30 34 18 C38 28 42 20 48 6 C54 20 58 28 62 18 C66 30 68 46 76 38 C74 52 76 64 86 56 C82 70 84 82 92 76 C88 92 96 100 94 122Z', c.smoke, 'flat'],
      ['b', 't', ['M34 104 L74 20', 6], '#1b1630'], ['b', 't', ['M74 20 L82 4', 4.4], '#1b1630'],
      ['b', 'p', 'M84 30 L66 18 L63 22 L81 34Z', c.ember, 'flat'],
      ['m', 'p', 'M16 122 C17 96 24 80 36 74 L60 74 C72 80 80 96 80 122Z', c.body],
      ['m', 'l', ['M30 88 l6 8 l-2 8 l6 8 M66 88 l-6 8 l2 8 l-6 8', 1.7, c.ember]],
      ['m', 'p', R(43, 52, 10, 24), c.body],
      ['h', 'p', 'M36 26 C28 16 28 4 32 -4 C38 6 42 14 44 20Z', c.horn], ['h', 'p', 'M60 26 C68 16 68 4 64 -4 C58 6 54 14 52 20Z', c.horn],
      ['h', 'p', 'M33 36 C33 22 40 16 48 16 C56 16 63 22 63 36 C63 48 58 56 48 60 C38 56 33 48 33 36Z', c.body],
      ['x', 'p', 'M34 32 Q48 26 62 32 L60 48 Q48 58 36 48Z', c.mask],
      ['x', 'l', ['M48 29 V54', 1, '#c9bfa8']],
      ['x', 'p', 'M38 39 Q42 36 46 39 Q42 41 38 39Z M50 39 Q54 36 58 39 Q54 41 50 39Z', '#1f1c4d', 'flat', ['flat']],
      ['x', 'p', 'M38 41 Q42 35 46 41 Q42 39 38 41Z M50 41 Q54 35 58 41 Q54 39 50 41Z', '#1f1c4d', 'flat', ['smile']],
      ['x', 'p', 'M38 36 L46 40 Q42 42 38 39Z M58 36 L50 40 Q54 42 58 39Z', '#1f1c4d', 'flat', ['mad']],
      ['x', 'c', [42, 39, 1.2], c.ember, 'flat', ['flat', 'smile']], ['x', 'c', [54, 39, 1.2], c.ember, 'flat', ['flat', 'smile']],
      ['x', 'c', [42, 39.6, 3.6], c.glow, 'flat', ['mad']], ['x', 'c', [54, 39.6, 3.6], c.glow, 'flat', ['mad']],
      ['x', 'c', [42, 39.6, 1.6], c.ember, 'flat', ['mad']], ['x', 'c', [54, 39.6, 1.6], c.ember, 'flat', ['mad']],
      ['x', 'l', ['M58 30 l-3 6 l3 3 l-4 6', 1.4, c.ember], null, null, ['mad']],
      ['x', 'l', ['M42 50 Q48 53 54 50', 1.3, '#c9bfa8'], null, null, ['flat', 'mad']], ['x', 'l', ['M40 48 Q48 56 56 48', 1.4], null, null, ['smile']]
    ],
    face: { eyes: [[42, 39], [54, 39]], w: 1, h: 1, smileEye: 'arc', browY: 120, browL: 0.1, browW: 0.1, browTilt: 0,
      nose: 'tiny', noseAt: [48, 140], mouth: 'small', mouthAt: [48, 140], hw: 0.1, cheeks: [], temple: [64, 26], top: [48, -2] } };

  var CAST = root.RPGRibbonCast = {
    H: H, P: P,
    names: { soren: 'Soren', sorenB: 'Soren', lila: 'Lila', lilaB: 'Lila', varek: 'Varek', bram: 'Bram', dob: 'Dob', hale: 'Old Hale', pim: 'Nana Pim', ostra: 'Madame Ostra', fenn: 'Fenn', queen: 'The Queen', shade: 'The Shade' },
    roles: { soren: 'Exiled prince · Sword', lila: 'Dancer of Pell · Fans', varek: 'Half-brother · King', bram: 'Shield knight', dob: 'Drummer boy', hale: 'Sword teacher', pim: "Lila's grandma", ostra: 'Stage owner', fenn: 'Troupe leader', queen: 'Asleep queen', shade: 'Family guard spirit' },
    shape: { soren: 'tallest; cloak torn off one shoulder, hilt over his right shoulder, ember fist', sorenB: 'tallest; torn mantle strips and low tail blowing right, hilt up left',
      lila: 'short; twin buns, ribbon tails out both sides, two open fans low', lilaB: 'short; a fan raised behind her head like a sun, ribbons streaming left',
      varek: 'square: flat stacked pauldrons, spiked iron crown, high gorget', bram: 'widest: big round shield low left, plume curling right',
      dob: 'round: drum on his back over the right shoulder, sticks up, floppy hat', hale: 'a wide cone hat, a long beard, one empty sleeve tied off',
      pim: 'shortest: bun with two crossed needles, round shawl', ostra: 'tall beehive, stand-up lace fan collar, a closed fan', fenn: 'tilted top hat with a plume, cape points, cane',
      queen: 'long veil out to both sides, tall gem on a circlet, the pale family streak', shade: 'smoke-flame outline, twin horns, bone mask, hilt on the other shoulder' },
    faces: { soren: ['flat', 'smile', 'mad', 'sad', 'open', 'curse'], sorenB: ['flat', 'smile', 'mad', 'sad', 'open', 'curse'], lila: ['flat', 'smile', 'mad', 'sad', 'open'], lilaB: ['flat', 'smile', 'mad', 'sad', 'open'],
      varek: ['flat', 'smile', 'mad'], bram: ['flat', 'smile', 'mad'], dob: ['smile', 'open', 'sad'], hale: ['flat', 'smile', 'mad'], pim: ['smile', 'flat', 'sad'],
      ostra: ['smile', 'flat', 'mad'], fenn: ['smile', 'open', 'flat'], queen: ['sleep', 'flat', 'smile'], shade: ['flat', 'smile', 'mad'] },
    poseName: { flat: 'calm', smile: 'happy', sad: 'sad', open: 'surprised', mad: 'angry', curse: 'Shade wakes', sleep: 'asleep' }
  };
  CAST.poseName.smileVarek = 'smirk';
  // Register the drawers. Heroes get portrait (Gear card, story actors); people get face. Theme grade first (art/theme.js).
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.portrait = A.portrait || {}; A.face = A.face || {};
  if (root.RPG2Look) root.RPG2Look.grade(CAST);
  function drawer(id) { return function (pose) { return root.RPGPortrait.draw(CAST.H[id], pose || 'flat'); }; }
  ['soren', 'lila', 'dob', 'bram'].forEach(function (id) { A.portrait[id] = drawer(id); A.face[id] = drawer(id); });
  ['varek', 'queen', 'hale', 'pim', 'fenn', 'ostra', 'shade'].forEach(function (id) { A.face[id] = drawer(id); });
  A.portraitB = { soren: drawer('sorenB'), lila: drawer('lilaB') };   // look B: story poses and cut-scene frames
})(typeof window !== 'undefined' ? window : globalThis);
