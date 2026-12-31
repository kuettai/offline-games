// Pip Ember & Ribbon art: the chapter 1 boss, the Chain Hound (bosses/c1_chainhound.js), drawn big (viewBox 0 0 220 200).
// From the foes mock's Iron Warden (foes/src/art-bosses-a.js): a wolf in plate, a tower shield on its back, the chain
// leash. The Chain part is its own small drawing (viewBox 0 0 120 96). Palette: kit + iron #9aa3c7.
// Both take { flash, frozen, undone } (an Undone part shows a cut rope, the same overlay as the ch2-7 bosses).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, rect = K.rect, tube = K.tube, line = K.line;
  var A = root.RPGRibbonArt = root.RPGRibbonArt || {};
  A.foe = A.foe || {};
  var IRON = '#9aa3c7';
  function c(o, col) { return o && o.flash ? P.white : col; }
  function eye(x, y, r, col) { return circ(x, y, r, col || P.lemon, { ex: 0, w: 2.4 }) + circ(x, y, r * 0.4, N, { ex: 0, w: 1 }); }
  function over(s, o, w) {   // frozen shards / undone cut rope, sized to the viewBox width w
    var k = w / 120, t = '';
    if (o && o.frozen) t += line('M' + 20 * k + ' ' + 20 * k + ' l' + 10 * k + ' ' + 14 * k + ' M' + 96 * k + ' ' + 18 * k + ' l' + -8 * k + ' ' + 16 * k, 3, P.aqua);
    if (o && o.undone) t += line('M' + 6 * k + ' ' + 48 * k + ' Q' + 30 * k + ' ' + 40 * k + ' ' + 52 * k + ' ' + 50 * k + ' M' + 68 * k + ' ' + 46 * k + ' Q' + 90 * k + ' ' + 54 * k + ' ' + 114 * k + ' ' + 44 * k, 3, P.orange);
    return t ? s.replace(/<\/svg>$/, t + '</svg>') : s;
  }
  function W(s, o) { return over(K.wrap('0 0 220 200', s), o, 220); }
  var F = A.foe;
  F.c1_hound = function (o) {
    return W(tube('M30 40 Q10 90 40 120', IRON, 6) + line('M30 40 q-6 10 0 20 q6 10 0 20 q-6 10 0 20', 2) +
      line('M64 160 v34 M92 166 v28 M144 166 v28 M172 160 v34', 9) + line('M64 160 v34 M92 166 v28 M144 166 v28 M172 160 v34', 5, IRON) +
      sh('M120 40 h70 v100 l-35 20 l-35 -20z', P.peri, { ex: 5, tex: 'h', band: [170, 40, 24, 120] }) + line('M155 50 v96 M128 90 h54', 2.6, P.lemon) +
      sh('M48 110 Q50 70 110 66 Q170 70 176 112 Q172 168 112 170 Q52 168 48 110z', c(o, IRON), { ex: 5, tex: 'h', band: [150, 64, 30, 110] }) +
      line('M70 100 q40 -16 84 0 M66 130 q46 -14 96 0', 2.4) +
      sh('M20 64 L32 22 L52 44 L72 20 L84 62 Q90 104 52 108 Q16 106 20 64z', c(o, IRON), { ex: 5, tex: 'h', band: [66, 20, 22, 90] }) +
      sh('M18 60 h68 v14 h-68z', N, { ex: 0 }) + eye(38, 67, 4, P.red) + eye(66, 67, 4, P.red) +
      sh('M26 84 h52 l-6 20 h-40z', P.stone, { ex: 0, w: 2.4 }) + line('M34 86 l4 12 M46 86 l2 14 M58 86 l-2 14 M70 86 l-4 12', 2) +
      circ(52, 112, 7, P.lemon, { ex: 0, w: 2.4 }) + circ(110, 66, 8, P.pink, { ex: 0, w: 2.4 }), o);
  };
  F.c1_chain = function (o) {
    var s = '';
    for (var i = 0; i < 6; i++) s += '<ellipse cx="' + (14 + i * 18) + '" cy="' + (48 + (i % 2 ? 6 : -6)) + '" rx="10" ry="6" fill="none" stroke="' + N + '" stroke-width="7"/>' +
      '<ellipse cx="' + (14 + i * 18) + '" cy="' + (48 + (i % 2 ? 6 : -6)) + '" rx="10" ry="6" fill="none" stroke="' + c(o, IRON) + '" stroke-width="3.4"/>';
    return over(K.wrap('0 0 120 96', s + circ(112, 48, 7, P.lemon, { ex: 0, w: 2 })), o, 120);
  };
})(typeof window !== 'undefined' ? window : globalThis);
