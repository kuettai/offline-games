// Pip Parade pictures: soft-3D SVG, all drawn here (gradient fills, a soft floor shadow). No files, no requests.
// PQArt.svg(id) returns SVG markup; PQArt.defs() adds the shared gradients to the page once; PQArt.fill(root) fills [data-art].
(function (root) {
  'use strict';
  function lg(id, a, b, c) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>'; }
  function rg(id, a, b, c) { return '<radialGradient id="' + id + '" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></radialGradient>'; }
  var DEFS = lg('pqSilver', '#f4f6fb', '#b9c1d3', '#7d869c') + lg('pqGold', '#fff0b0', '#f5a524', '#b86f00') + lg('pqRed', '#ff9a9a', '#e5484d', '#a8262c') +
    lg('pqBlue', '#c3d0ff', '#3e63dd', '#2a46a8') + lg('pqGreen', '#d6f5b0', '#46a758', '#2a6b36') + lg('pqViolet', '#e2c8ff', '#8e4ec6', '#5b2a8e') +
    lg('pqPaper', '#ffffff', '#f1eee6', '#d9d3c3') + lg('pqWood', '#f7dcb0', '#d29a5a', '#9a6630') + lg('pqPink', '#ffe0ea', '#ff9ab8', '#d9577e') +
    lg('pqYellow', '#fff6b8', '#f5d04a', '#c99a12') + lg('pqTea', '#f6e9ff', '#c9a6ef', '#8a5cc2') + lg('pqPea', '#e4ffc4', '#7fcf4a', '#3f8a22') +
    lg('pqTeal', '#c8fff4', '#2bb5a0', '#137a6b') + lg('pqOrange', '#ffe2b8', '#f28c28', '#b5560c') + lg('pqRose', '#ffd0d6', '#e5486e', '#9c2340') +
    rg('pqDust', '#f2eff7', '#a9a2b8', '#6f6880') + rg('pqDark', '#8c86a0', '#4d4762', '#2b2740') + rg('pqGlow', '#fffbe0', '#ffe27a', '#f5a524') +
    '<radialGradient id="pqShade" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a2550" stop-opacity=".28"/><stop offset="1" stop-color="#2a2550" stop-opacity="0"/></radialGradient>';
  var F = '<ellipse cx="50" cy="90" rx="28" ry="5" fill="url(#pqShade)"/>';
  function f(n) { return n.toFixed(1); }
  function eyes(x, y, d, angry) {
    var s = '<circle cx="' + (x - d) + '" cy="' + y + '" r="3.4" fill="#fff"/><circle cx="' + (x + d) + '" cy="' + y + '" r="3.4" fill="#fff"/>' +
      '<circle cx="' + (x - d + .9) + '" cy="' + (y + .6) + '" r="1.8" fill="#1c1a3a"/><circle cx="' + (x + d + .9) + '" cy="' + (y + .6) + '" r="1.8" fill="#1c1a3a"/>';
    if (angry) s += '<path d="M' + (x - d - 4) + ' ' + (y - 5) + 'l7 2.5M' + (x + d + 4) + ' ' + (y - 5) + 'l-7 2.5" stroke="#1c1a3a" stroke-width="1.8" stroke-linecap="round"/>';
    return s;
  }
  function smile(x, y, w) { return '<path d="M' + (x - w) + ' ' + y + 'q' + w + ' ' + (w * .7) + ' ' + (w * 2) + ' 0" stroke="#1c1a3a" stroke-width="1.7" fill="none" stroke-linecap="round"/>'; }
  function frown(x, y, w) { return '<path d="M' + (x - w) + ' ' + y + 'q' + w + ' ' + (-w * .7) + ' ' + (w * 2) + ' 0" stroke="#1c1a3a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'; }
  function fluff(cx, cy, r, n, seed, g) {
    var s = '', i, a;
    for (i = 0; i < n; i++) { a = i / n * 6.283 + seed; s += '<circle cx="' + f(cx + Math.cos(a) * r * .78) + '" cy="' + f(cy + Math.sin(a) * r * .78) + '" r="' + f(r * .36) + '" fill="url(#' + (g || 'pqDust') + ')"/>'; }
    return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + f(r * .85) + '" fill="url(#' + (g || 'pqDust') + ')"/>';
  }
  function pips(x, y) { return '<circle cx="' + (x - 7) + '" cy="' + (y - 7) + '" r="2" fill="#3e63dd"/><circle cx="' + (x + 7) + '" cy="' + (y + 7) + '" r="2" fill="#3e63dd"/>'; }
  function star(x, y, r, g) { var p = '', i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr); } return '<path d="' + p + 'z" fill="url(#' + (g || 'pqGold') + ')"/>'; }

  var A = {
    // heroes (face right)
    pip: F + '<rect x="28" y="40" width="40" height="40" rx="10" fill="url(#pqPaper)"/>' + pips(48, 70) +
      '<path d="M30 42c0-14 8-22 18-22s18 8 18 22z" fill="url(#pqSilver)"/><path d="M34 32h28" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>' +
      eyes(50, 52, 7) + smile(45, 59, 5) +
      '<circle cx="74" cy="64" r="13" fill="url(#pqBlue)"/><circle cx="70" cy="61" r="2" fill="#1c2a6a" opacity=".6"/><circle cx="78" cy="61" r="2" fill="#1c2a6a" opacity=".6"/><circle cx="70" cy="68" r="2" fill="#1c2a6a" opacity=".6"/><circle cx="78" cy="68" r="2" fill="#1c2a6a" opacity=".6"/>' +
      '<path d="M18 74L36 46" stroke="url(#pqSilver)" stroke-width="5" stroke-linecap="round"/><path d="M14 70l10 8" stroke="url(#pqGold)" stroke-width="4" stroke-linecap="round"/>',
    peg: F + '<rect x="36" y="18" width="13" height="66" rx="6" fill="url(#pqWood)"/><rect x="51" y="18" width="13" height="66" rx="6" fill="url(#pqWood)"/>' +
      '<rect x="34" y="44" width="32" height="10" rx="4" fill="url(#pqSilver)"/>' + eyes(50, 32, 6) + smile(46, 38, 4) +
      '<path d="M74 22q16 30 0 60" stroke="url(#pqGreen)" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M74 22v60" stroke="#e9e6dc" stroke-width="1.2"/>' +
      '<path d="M62 52h26" stroke="#c48a4a" stroke-width="2.4" stroke-linecap="round"/><path d="M88 52l-6-4v8z" fill="#46a758"/>',
    brew: F + '<ellipse cx="48" cy="62" rx="26" ry="22" fill="url(#pqTea)"/><path d="M30 48q18-8 36 0" stroke="#fff" stroke-opacity=".6" stroke-width="2" fill="none"/>' +
      '<ellipse cx="48" cy="40" rx="14" ry="4" fill="url(#pqViolet)"/><circle cx="48" cy="34" r="4" fill="url(#pqGold)"/>' +
      '<path d="M73 56q14-6 16-16" stroke="url(#pqTea)" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M23 52q-12 4-6 18" stroke="url(#pqViolet)" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      eyes(50, 60, 7) + smile(45, 68, 5) + '<path d="M90 30q3-6 0-10M84 28q3-6 0-10" stroke="#c9a6ef" stroke-width="2" fill="none" stroke-linecap="round"/>',
    tuff: F + '<rect x="22" y="38" width="56" height="46" rx="18" fill="url(#pqTeal)"/><path d="M26 50q24 -8 48 0" stroke="#fff" stroke-opacity=".5" stroke-width="2" fill="none"/>' +
      '<circle cx="24" cy="40" r="6" fill="url(#pqTeal)"/><circle cx="76" cy="40" r="6" fill="url(#pqTeal)"/><circle cx="24" cy="82" r="6" fill="url(#pqTeal)"/><circle cx="76" cy="82" r="6" fill="url(#pqTeal)"/>' +
      eyes(52, 58, 8) + smile(47, 67, 5) + '<path d="M74 50h14v20q-7 8 -14 0z" fill="url(#pqSilver)"/><path d="M81 54v14" stroke="#137a6b" stroke-width="2"/>',
    nip: F + '<circle cx="38" cy="72" r="9" fill="none" stroke="url(#pqRose)" stroke-width="6"/><circle cx="58" cy="72" r="9" fill="none" stroke="url(#pqRose)" stroke-width="6"/>' +
      '<path d="M42 62L70 18" stroke="url(#pqSilver)" stroke-width="7" stroke-linecap="round"/><path d="M54 62L30 18" stroke="url(#pqSilver)" stroke-width="7" stroke-linecap="round"/>' +
      '<circle cx="48" cy="56" r="13" fill="url(#pqRose)"/><rect x="36" y="49" width="24" height="7" rx="3" fill="#1c1a3a"/>' + eyes(48, 52, 5) + smile(44, 61, 4),
    zap: F + '<rect x="32" y="40" width="34" height="44" rx="8" fill="url(#pqOrange)"/><rect x="43" y="35" width="12" height="6" rx="2" fill="url(#pqSilver)"/>' +
      '<path d="M26 40L49 6 72 40z" fill="url(#pqViolet)"/>' + star(50, 24, 6) + eyes(49, 56, 6) + smile(44, 64, 5) +
      '<path d="M72 46l14 -8M76 56l12 0" stroke="url(#pqGold)" stroke-width="3" stroke-linecap="round"/><path d="M86 30l-6 10h7l-6 10" stroke="#f5a524" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    // foes (face left)
    bunny: F + '<ellipse cx="42" cy="38" rx="6" ry="15" fill="url(#pqDust)" transform="rotate(-12 42 38)"/><ellipse cx="58" cy="38" rx="6" ry="15" fill="url(#pqDust)" transform="rotate(12 58 38)"/>' +
      fluff(50, 66, 19, 9, 0) + eyes(48, 64, 6, true) + '<circle cx="47" cy="71" r="1.8" fill="#e5484d"/>',
    flicker: F + '<path d="M20 70q30-40 64-12q-30 30-64 12z" fill="url(#pqPea)"/><circle cx="40" cy="62" r="7" fill="url(#pqGreen)"/><circle cx="55" cy="60" r="7" fill="url(#pqGreen)"/><circle cx="69" cy="62" r="6" fill="url(#pqGreen)"/>' +
      eyes(48, 48, 6, true) + '<path d="M16 54q-6-4-2-10" stroke="#e5484d" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
    lid: F + '<path d="M36 52h34l-4 32H40z" fill="url(#pqRed)"/>' + eyes(53, 64, 6, true) + frown(48, 76, 5) +
      '<ellipse cx="30" cy="62" rx="10" ry="24" fill="url(#pqSilver)"/><circle cx="26" cy="62" r="4" fill="url(#pqDark)"/>',
    lidoff: F + '<path d="M36 52h34l-4 32H40z" fill="url(#pqRed)"/>' + eyes(53, 64, 6, true) + '<ellipse cx="53" cy="77" rx="4" ry="3" fill="#1c1a3a"/>',
    medic: F + '<rect x="28" y="46" width="46" height="36" rx="8" fill="url(#pqYellow)"/><circle cx="38" cy="58" r="2.4" fill="#c99a12"/><circle cx="64" cy="72" r="2.4" fill="#c99a12"/><circle cx="60" cy="54" r="1.8" fill="#c99a12"/>' +
      '<rect x="28" y="40" width="46" height="9" rx="4" fill="url(#pqGreen)"/>' + eyes(50, 63, 6, true) + '<path d="M50 20v14M43 27h14" stroke="#e5484d" stroke-width="4" stroke-linecap="round"/>',
    king: '<ellipse cx="50" cy="92" rx="40" ry="6" fill="url(#pqShade)"/>' + fluff(50, 58, 32, 13, .5) + eyes(48, 56, 10, true) + frown(40, 72, 8) +
      '<path transform="translate(50 26)" d="M-18 0l6 -11 12 -14 12 14 6 11 3 10H-21z" fill="url(#pqGold)"/><circle cx="50" cy="14" r="3" fill="#e5484d"/>',
    // block icons
    'b-pip': '<path d="M30 74L66 30" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M26 58l16 16" stroke="#fff" stroke-width="7" stroke-linecap="round"/>',
    'b-peg': '<path d="M30 20q30 30 0 60" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M26 50h48" stroke="#fff" stroke-width="5" stroke-linecap="round"/><path d="M78 50l-12-9v18z" fill="#fff"/>',
    'b-brew': '<path d="M50 18C60 34 70 44 70 58a20 20 0 0 1 -40 0c0-14 10-24 20-40z" fill="#fff"/><path d="M50 46v22M39 57h22" stroke="#8e4ec6" stroke-width="5" stroke-linecap="round"/>',
    'b-tuff': '<path d="M50 16l30 10v22c0 20-14 32-30 38-16-6-30-18-30-38V26z" fill="#fff"/><path d="M50 30v40" stroke="#2bb5a0" stroke-width="5" stroke-linecap="round"/>',
    'b-nip': '<path d="M28 76L74 22" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M72 76L26 22" stroke="#fff" stroke-width="8" stroke-linecap="round"/>',
    'b-zap': '<path d="M58 12L28 56h20l-8 34 34-46H52z" fill="#fff"/>',
    warn: '<circle cx="50" cy="50" r="40" fill="url(#pqRed)"/><path d="M50 26v30" stroke="#fff" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="72" r="6" fill="#fff"/>',
    shieldIc: '<path d="M50 12l32 11v24c0 22-15 34-32 41-17-7-32-19-32-41V23z" fill="url(#pqBlue)"/><path d="M50 26v50" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>',
    // charms
    light: F + '<circle cx="50" cy="44" r="26" fill="url(#pqGlow)" opacity=".5"/><path d="M36 50a14 14 0 1 1 28 0v14H36z" fill="url(#pqGlow)"/><rect x="34" y="64" width="32" height="12" rx="4" fill="url(#pqSilver)"/>' + eyes(50, 50, 5) + smile(46, 56, 4),
    bottle: F + '<rect x="28" y="34" width="44" height="50" rx="16" fill="url(#pqPink)"/><rect x="42" y="22" width="16" height="14" rx="3" fill="url(#pqRed)"/><path d="M36 50h28M36 58h28M36 66h28" stroke="#fff" stroke-opacity=".5" stroke-width="2"/>' + eyes(50, 56, 6) + smile(45, 64, 5),
    crown: '<path d="M10 72L16 28l20 22 14-32 14 32 20-22 6 44z" fill="#f5c542" stroke="#9a6406" stroke-width="6" stroke-linejoin="round"/><rect x="11" y="70" width="78" height="14" rx="5" fill="#d18a0b" stroke="#9a6406" stroke-width="5"/><circle cx="50" cy="56" r="7" fill="#fff"/>',
    star: star(50, 50, 40),
    starOff: star(50, 50, 40, 'pqDust')
  };
  function svg(id, label) {
    return '<svg viewBox="0 0 100 100" ' + (label ? 'role="img" aria-label="' + label + '"' : 'aria-hidden="true"') + ' focusable="false">' + (A[id] || '') + '</svg>';
  }
  function defs() {
    if (typeof document === 'undefined' || document.getElementById('pq-defs')) return;
    var d = document.createElement('div');
    d.innerHTML = '<svg id="pq-defs" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' + DEFS + '</defs></svg>';
    document.body.appendChild(d.firstChild);
  }
  function fill(r) { defs(); (r || document).querySelectorAll('[data-art]').forEach(function (el) { el.innerHTML = svg(el.getAttribute('data-art')); }); }
  var PQArt = { svg: svg, defs: defs, fill: fill, ids: Object.keys(A) };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQArt; else root.PQArt = PQArt;
})(this);
