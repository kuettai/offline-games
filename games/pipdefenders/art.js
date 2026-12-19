// Pip Defenders pictures: soft-3D SVG, all drawn here (gradient fills, a soft floor shadow). No files, no requests.
// PipArt.svg(id) returns an <svg>; PipArt.fill(root) fills every [data-art]; PipArt.dial(el, v, max) draws the mess ring.
(function (root) {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function lg(id, a, b, c) { return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></linearGradient>'; }
  function rg(id, a, b, c) { return '<radialGradient id="' + id + '" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="' + a + '"/><stop offset=".55" stop-color="' + b + '"/><stop offset="1" stop-color="' + c + '"/></radialGradient>'; }
  var defs = lg('pdSilver', '#f4f6fb', '#b9c1d3', '#7d869c') + lg('pdGold', '#fff0b0', '#f5a524', '#b86f00') + lg('pdRed', '#ff9a9a', '#e5484d', '#a8262c') +
    lg('pdTeal', '#9ff0e4', '#0f9b8e', '#076158') + lg('pdBlue', '#c3d0ff', '#3e63dd', '#2a46a8') + lg('pdInk', '#5a5880', '#2c2a4a', '#1c1a3a') +
    lg('pdViolet', '#e2c8ff', '#8e4ec6', '#5b2a8e') + lg('pdPaper', '#ffffff', '#f1eee6', '#d9d3c3') + lg('pdWood', '#f2cf9c', '#c48a4a', '#8a5a26') +
    lg('pdGreen', '#d6f5b0', '#6fbf3a', '#3d7a1c') + lg('pdPink', '#ffe0ea', '#ff9ab8', '#d9577e') +
    rg('pdDust', '#f2eff7', '#a9a2b8', '#6f6880') + rg('pdMold', '#e9ffd0', '#8fcf5a', '#4a8a2a') + rg('pdSkin', '#fff1e4', '#f6d4b6', '#e8b48e') +
    rg('pdGlass', '#ffffff', '#dfe8ff', '#a9b9e8') +
    '<radialGradient id="pdShade" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a2550" stop-opacity=".28"/><stop offset="1" stop-color="#2a2550" stop-opacity="0"/></radialGradient>' +
    '<linearGradient id="pdRing" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a9a"/><stop offset="1" stop-color="#e5484d"/></linearGradient>';
  var F = '<ellipse cx="50" cy="72" rx="30" ry="5" fill="url(#pdShade)"/>';
  function f(n) { return n.toFixed(1); }
  function fluff(cx, cy, r, n, seed, g) {
    var s = '', i, a;
    for (i = 0; i < n; i++) { a = i / n * 6.283 + seed; s += '<circle cx="' + f(cx + Math.cos(a) * r * .78) + '" cy="' + f(cy + Math.sin(a) * r * .78) + '" r="' + f(r * .36) + '" fill="url(#' + (g || 'pdDust') + ')"/>'; }
    return s + '<circle cx="' + cx + '" cy="' + cy + '" r="' + f(r * .85) + '" fill="url(#' + (g || 'pdDust') + ')"/>';
  }
  function eyes(x, y, d, angry) {
    var s = '<circle cx="' + (x - d) + '" cy="' + y + '" r="3.2" fill="#fff"/><circle cx="' + (x + d) + '" cy="' + y + '" r="3.2" fill="#fff"/>' +
      '<circle cx="' + (x - d + .8) + '" cy="' + (y + .6) + '" r="1.7" fill="#1c1a3a"/><circle cx="' + (x + d + .8) + '" cy="' + (y + .6) + '" r="1.7" fill="#1c1a3a"/>';
    if (angry) s += '<path d="M' + (x - d - 4) + ' ' + (y - 5) + 'l7 2.5M' + (x + d + 4) + ' ' + (y - 5) + 'l-7 2.5" stroke="#1c1a3a" stroke-width="1.8" stroke-linecap="round"/>';
    return s;
  }
  function smile(x, y, w) { return '<path d="M' + (x - w) + ' ' + y + 'q' + w + ' ' + (w * .7) + ' ' + (w * 2) + ' 0" stroke="#1c1a3a" stroke-width="1.7" fill="none" stroke-linecap="round"/>'; }
  function frown(x, y, w) { return '<path d="M' + (x - w) + ' ' + y + 'q' + w + ' ' + (-w * .7) + ' ' + (w * 2) + ' 0" stroke="#1c1a3a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'; }
  function crown(x, y, s, big) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M-14 0l5 -8 9 -' + (big ? 12 : 9) + ' 9 ' + (big ? 12 : 9) + ' 5 8 2 10H-16z" fill="url(#pdGold)"/><circle cx="' + x + '" cy="' + (y - (big ? 11 : 8) * s) + '" r="' + (2.4 * s) + '" fill="#e5484d"/>'; }
  function helmet(dx, dy, s) { return '<g transform="translate(' + dx + ' ' + dy + ') scale(' + s + ')"><path d="M50 6c8 0 10 6 6 11-3-4-7-5-6-11z" fill="url(#pdRed)"/><path d="M30 38c0-14 9-22 20-22s20 8 20 22v20c0 5-4 8-9 8H39c-5 0-9-3-9-8z" fill="url(#pdSilver)"/><rect x="35" y="36" width="30" height="6" rx="3" fill="#1c1a3a"/><path d="M50 20v14" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/></g>'; }
  function star(x, y, r, g) { var p = '', i; for (i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; p += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr); } return '<path d="' + p + 'z" fill="url(#' + (g || 'pdGold') + ')"/>'; }
  function drop(x, y, s, g) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 -12C4 -6 8 -2 8 3a8 8 0 0 1 -16 0c0 -5 4 -9 8 -15z" fill="url(#' + (g || 'pdBlue') + ')"/>'; }
  function heart(x, y, s, g) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + s + ')" d="M0 12C-6 7 -16 1 -16 -6a8 8 0 0 1 16 -3a8 8 0 0 1 16 3c0 7 -10 13 -16 18z" fill="url(#' + (g || 'pdRed') + ')"/>'; }
  function lines(d, c) { return '<path d="' + d + '" stroke="' + (c || '#8b89a6') + '" stroke-width="3" fill="none" stroke-linecap="round"/>'; }

  var A = {
    // heroes
    tin: F + helmet(0, 0, 1) + '<path d="M60 46h18v12c0 7-5 11-9 13-4-2-9-6-9-13z" fill="url(#pdTeal)"/><path d="M69 49v18" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>',
    windup: F + '<rect x="28" y="34" width="34" height="30" rx="10" fill="url(#pdSilver)"/><circle cx="39" cy="46" r="2.2" fill="#1c1a3a"/><circle cx="51" cy="46" r="2.2" fill="#1c1a3a"/>' + smile(40, 53, 5) +
      '<rect x="62" y="45" width="9" height="6" rx="2" fill="url(#pdGold)"/><path d="M71 48c4-10 16-10 16 0s-12 10-16 0z" fill="url(#pdGold)"/><circle cx="80" cy="48" r="3" fill="#fff" opacity=".7"/>',
    ninja: F + '<path d="M50 10L76 34 66 64H34L24 34z" fill="url(#pdPaper)"/><path d="M50 10v54M24 34l42 30M76 34L34 64" stroke="#c9c2b0" stroke-width="1.2"/><rect x="26" y="34" width="48" height="10" rx="5" fill="url(#pdInk)"/>' +
      '<circle cx="42" cy="39" r="2.6" fill="#fff"/><circle cx="58" cy="39" r="2.6" fill="#fff"/><path d="M74 37l12 -6M74 41l12 4" stroke="url(#pdRed)" stroke-width="3" stroke-linecap="round"/>',
    scrap: F + '<path d="M30 14h36l6 8v44H30z" fill="url(#pdPaper)"/><path d="M66 14v8h6" fill="#e4dfd2"/><path d="M36 28h26M36 36h20M36 44h24" stroke="#8da4ff" stroke-width="2"/><circle cx="46" cy="55" r="6" fill="none" stroke="#e5484d" stroke-width="2"/>' + smile(41, 54, 0),
    witch: F + '<path d="M50 4L66 40H34z" fill="url(#pdViolet)"/><ellipse cx="50" cy="40" rx="24" ry="5" fill="url(#pdViolet)"/><circle cx="50" cy="50" r="12" fill="url(#pdSkin)"/><circle cx="45" cy="49" r="1.6" fill="#1c1a3a"/><circle cx="55" cy="49" r="1.6" fill="#1c1a3a"/>' + smile(46, 54, 4) +
      '<path d="M72 28l-8 40" stroke="url(#pdSilver)" stroke-width="3" stroke-linecap="round"/><ellipse cx="73" cy="24" rx="6" ry="8" fill="url(#pdSilver)"/>' + star(36, 20, 4),
    ladle: F + '<path d="M66 12L46 44" stroke="url(#pdSilver)" stroke-width="5" stroke-linecap="round"/><path d="M26 44h32a16 16 0 0 1 -32 0z" fill="url(#pdSilver)"/><circle cx="37" cy="50" r="1.8" fill="#1c1a3a"/><circle cx="47" cy="50" r="1.8" fill="#1c1a3a"/>' + smile(38, 55, 4),
    // villains
    dustking: F + fluff(50, 44, 22, 11, .2) + eyes(50, 44, 7, true) + crown(50, 26, 1) + frown(44, 56, 6),
    dustking2: F + fluff(50, 42, 26, 13, .5) + eyes(50, 42, 8, true) + crown(50, 20, 1.2, 1) + frown(42, 56, 8),
    dustking3: F + '<path d="M18 66q32-40 64 0z" fill="url(#pdViolet)"/>' + fluff(50, 40, 27, 14, .7) + eyes(50, 40, 9, true) + crown(50, 16, 1.4, 1) + frown(41, 54, 9),
    mildew: F + fluff(50, 46, 20, 10, .3, 'pdMold') + '<circle cx="50" cy="44" r="11" fill="url(#pdSkin)" opacity=".9"/>' + eyes(50, 43, 5, true) + frown(46, 50, 4) + '<path d="M38 26q12-14 24 0q-12-4-24 0z" fill="url(#pdGreen)"/>',
    mildew2: F + fluff(50, 44, 24, 12, .6, 'pdMold') + '<circle cx="50" cy="42" r="12" fill="url(#pdSkin)" opacity=".9"/>' + eyes(50, 41, 5, true) + frown(45, 49, 5) + '<path d="M34 22q16-18 32 0q-16-5-32 0z" fill="url(#pdGreen)"/>' + fluff(24, 58, 6, 6, 0, 'pdMold'),
    mildew3: F + '<path d="M16 66q34-44 68 0z" fill="url(#pdGreen)"/>' + fluff(50, 42, 26, 13, .8, 'pdMold') + '<circle cx="50" cy="40" r="13" fill="url(#pdSkin)" opacity=".9"/>' + eyes(50, 39, 6, true) + frown(44, 48, 6) + crown(50, 18, 1.1, 1),
    storm: F + '<path d="M22 50a16 16 0 0 1 20 -22a18 18 0 0 1 34 8a12 12 0 0 1 -2 24H30a10 10 0 0 1 -8 -10z" fill="url(#pdDust)"/>' + lines('M30 64q6 6 12 0M50 66q6 6 12 0', '#a9a2b8'),
    fridge: F + '<rect x="30" y="8" width="40" height="60" rx="7" fill="url(#pdGlass)"/><path d="M30 30h40" stroke="#8da4ff" stroke-width="1.6"/><rect x="62" y="16" width="3" height="10" rx="1.5" fill="#8da4ff"/><rect x="62" y="36" width="3" height="14" rx="1.5" fill="#8da4ff"/>' + fluff(44, 50, 6, 6, 0, 'pdMold'),
    // minions
    dustbunny: F + '<ellipse cx="42" cy="26" rx="5" ry="13" fill="url(#pdDust)" transform="rotate(-12 42 26)"/><ellipse cx="58" cy="26" rx="5" ry="13" fill="url(#pdDust)" transform="rotate(12 58 26)"/>' + fluff(50, 50, 17, 9, 0) + eyes(50, 48, 6) + '<circle cx="50" cy="55" r="1.8" fill="#e5484d"/>',
    moth: F + '<ellipse cx="34" cy="40" rx="16" ry="12" fill="url(#pdPaper)" transform="rotate(-20 34 40)"/><ellipse cx="66" cy="40" rx="16" ry="12" fill="url(#pdPaper)" transform="rotate(20 66 40)"/><ellipse cx="50" cy="44" rx="6" ry="14" fill="url(#pdDust)"/>' + eyes(50, 36, 3),
    sock: F + '<path d="M38 10h20v34l12 10c6 6 0 16-8 12L40 56c-3-2-2-4-2-8z" fill="url(#pdPink)"/><path d="M38 18h20" stroke="#fff" stroke-width="4"/>' + eyes(48, 32, 4),
    fly: F + '<ellipse cx="38" cy="34" rx="11" ry="7" fill="url(#pdGlass)" transform="rotate(-25 38 34)"/><ellipse cx="62" cy="34" rx="11" ry="7" fill="url(#pdGlass)" transform="rotate(25 62 34)"/><ellipse cx="50" cy="48" rx="9" ry="12" fill="url(#pdInk)"/><circle cx="45" cy="40" r="3.6" fill="#e5484d"/><circle cx="55" cy="40" r="3.6" fill="#e5484d"/>',
    mold: F + fluff(50, 48, 18, 10, .1, 'pdMold') + eyes(50, 46, 6, true) + frown(45, 55, 5),
    rat: F + '<ellipse cx="50" cy="50" rx="22" ry="15" fill="url(#pdWood)"/><circle cx="34" cy="36" r="7" fill="url(#pdWood)"/><circle cx="62" cy="36" r="7" fill="url(#pdWood)"/>' + eyes(48, 46, 6, true) + '<path d="M72 54q14 0 12 12" stroke="#8a5a26" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="48" cy="54" r="2.2" fill="#1c1a3a"/>',
    sponge: F + '<rect x="28" y="26" width="44" height="38" rx="8" fill="url(#pdGold)"/><circle cx="38" cy="54" r="3" fill="#b86f00" opacity=".5"/><circle cx="62" cy="34" r="3.5" fill="#b86f00" opacity=".5"/><circle cx="58" cy="58" r="2" fill="#b86f00" opacity=".5"/>' + eyes(50, 40, 7, true) + drop(78, 30, .7),
    goblin: F + '<circle cx="50" cy="44" r="20" fill="url(#pdGreen)"/><path d="M28 36l-10 -8 12 2zM72 36l10 -8 -12 2z" fill="url(#pdGreen)"/>' + eyes(50, 40, 7, true) + '<path d="M40 52q10 8 20 0" stroke="#1c1a3a" stroke-width="2" fill="#fff"/>',
    rug: F + '<rect x="14" y="40" width="72" height="26" rx="8" fill="url(#pdRed)"/><path d="M20 48h60M20 58h60" stroke="#ffd36b" stroke-width="2" stroke-dasharray="4 3"/>' + eyes(50, 34, 9, true) + frown(42, 46, 8),
    // Tin Knight cards
    lance: '<ellipse cx="50" cy="72" rx="40" ry="5" fill="url(#pdShade)"/>' + helmet(-6, 6, .62) + '<path d="M22 46L84 30" stroke="url(#pdSilver)" stroke-width="5" stroke-linecap="round"/><path d="M30 44l10-3-2 8z" fill="url(#pdRed)"/>' +
      '<g transform="translate(40 12) scale(.55)">' + fluff(50, 50, 17, 9, 0) + eyes(50, 48, 6) + '</g>' + lines('M84 22l4-6M88 32l7-1M80 18l0-7', '#f5a524'),
    dented: F + '<path d="M28 14h44v24c0 16-12 24-22 30-10-6-22-14-22-30z" fill="url(#pdTeal)"/><path d="M56 22q-6 8 2 14" stroke="#076158" stroke-width="3" fill="none"/><path d="M40 20v40" stroke="#fff" stroke-opacity=".5" stroke-width="3"/>',
    toysoldier: F + '<rect x="40" y="6" width="20" height="20" rx="6" fill="url(#pdInk)"/><circle cx="50" cy="32" r="9" fill="url(#pdSkin)"/><circle cx="47" cy="32" r="1.3" fill="#1c1a3a"/><circle cx="53" cy="32" r="1.3" fill="#1c1a3a"/>' +
      '<rect x="38" y="41" width="24" height="24" rx="7" fill="url(#pdRed)"/><rect x="38" y="52" width="24" height="4" fill="url(#pdGold)"/><path d="M66 18v48" stroke="url(#pdSilver)" stroke-width="3" stroke-linecap="round"/><path d="M66 16l-3 6h6z" fill="url(#pdSilver)"/>',
    key: F + '<path d="M30 40c0-12 18-12 18 0s-18 12-18 0z" fill="url(#pdGold)"/><circle cx="39" cy="40" r="4" fill="#fff" opacity=".8"/><rect x="46" y="37" width="34" height="6" rx="3" fill="url(#pdGold)"/><rect x="66" y="43" width="5" height="9" rx="1.5" fill="url(#pdGold)"/><rect x="74" y="43" width="5" height="6" rx="1.5" fill="url(#pdGold)"/>',
    tincan: F + '<rect x="34" y="22" width="32" height="44" rx="6" fill="url(#pdSilver)"/><ellipse cx="50" cy="24" rx="16" ry="4" fill="#e9edf5"/><rect x="34" y="36" width="32" height="14" fill="url(#pdBlue)"/>',
    // Fold Ninja cards
    starfold: F + star(50, 40, 26, 'pdPaper') + '<path d="M50 14v26l24 -8M50 40l15 20M50 40l-15 20M50 40l-24 -8" stroke="#c9c2b0" stroke-width="1.2"/>' + lines('M80 20l6-6M84 30h8', '#e5484d'),
    crease: F + '<path d="M22 60L50 18 78 60z" fill="url(#pdPaper)"/><path d="M50 18v42" stroke="#c9c2b0" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M60 50q10-16 0-26" stroke="#3e63dd" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M56 22l5 2-1 5" stroke="#3e63dd" stroke-width="3" fill="none" stroke-linecap="round"/>',
    plane: F + '<path d="M14 40L86 18 56 62 48 46z" fill="url(#pdPaper)"/><path d="M86 18L48 46 44 60" stroke="#c9c2b0" stroke-width="1.5" fill="none"/>' + lines('M10 54h14M14 62h10', '#8da4ff'),
    edge: F + '<path d="M24 60L70 14l8 8-46 46z" fill="url(#pdSilver)"/><path d="M28 58L72 16" stroke="#fff" stroke-width="2"/><rect x="18" y="58" width="12" height="8" rx="3" fill="url(#pdRed)" transform="rotate(-45 24 62)"/>',
    glue: F + '<rect x="38" y="14" width="24" height="50" rx="7" fill="url(#pdViolet)"/><rect x="40" y="8" width="20" height="10" rx="4" fill="url(#pdPaper)"/><rect x="38" y="34" width="24" height="10" fill="url(#pdPaper)"/>',
    // Kitchen Witch cards
    teaspoon: F + '<path d="M60 14L46 52" stroke="url(#pdSilver)" stroke-width="5" stroke-linecap="round"/><ellipse cx="42" cy="56" rx="13" ry="10" fill="url(#pdSilver)"/>' + eyes(42, 55, 4) + smile(39, 60, 3) + star(70, 20, 5),
    salt: F + '<path d="M36 24h28l-4 42H40z" fill="url(#pdGlass)"/><rect x="36" y="14" width="28" height="10" rx="4" fill="url(#pdSilver)"/><circle cx="44" cy="18" r="1.4" fill="#5a5880"/><circle cx="50" cy="18" r="1.4" fill="#5a5880"/><circle cx="56" cy="18" r="1.4" fill="#5a5880"/>' + lines('M70 30l6-4M72 38h8', '#a9b9e8'),
    cauldron: F + '<path d="M22 34h56c0 20-12 32-28 32S22 54 22 34z" fill="url(#pdInk)"/><ellipse cx="50" cy="34" rx="28" ry="6" fill="url(#pdGreen)"/>' + lines('M40 22q4-6 0-12M54 24q4-6 0-12', '#8fcf5a'),
    heal: F + heart(50, 40, 1.6),
    cellar: F + '<ellipse cx="50" cy="58" rx="24" ry="8" fill="url(#pdWood)"/><path d="M28 56c0-16 44-16 44 0" fill="url(#pdPaper)"/><circle cx="50" cy="40" r="4" fill="#fff"/>',
    // aspect cards
    shield: F + '<path d="M30 16h40v24c0 14-10 22-20 27-10-5-20-13-20-27z" fill="url(#pdTeal)"/><path d="M50 20v42" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>',
    bedpost: F + '<rect x="44" y="20" width="12" height="46" rx="4" fill="url(#pdGold)"/><circle cx="50" cy="16" r="9" fill="url(#pdGold)"/><rect x="36" y="62" width="28" height="6" rx="3" fill="#b86f00"/>',
    helm: F + '<path d="M30 50c0-20 40-20 40 0z" fill="url(#pdSilver)"/><circle cx="50" cy="28" r="5" fill="url(#pdRed)"/><path d="M30 50h40" stroke="#7d869c" stroke-width="3"/>',
    duck: F + '<ellipse cx="50" cy="54" rx="24" ry="13" fill="url(#pdGold)"/><circle cx="40" cy="34" r="12" fill="url(#pdGold)"/><path d="M28 34l-10 3 10 3z" fill="#f2561d"/><circle cx="38" cy="31" r="2" fill="#1c1a3a"/>',
    bolt: F + '<path d="M56 8L30 44h16l-6 26 30-38H54z" fill="url(#pdRed)"/>',
    crumple: F + fluff(50, 42, 20, 9, .4, 'pdGlass') + '<path d="M36 36l10 6 8-8 10 10M40 52l10-4 8 6" stroke="#a9b9e8" stroke-width="1.5" fill="none"/>',
    band: F + '<ellipse cx="50" cy="42" rx="26" ry="16" fill="none" stroke="url(#pdRed)" stroke-width="6"/>',
    frog: F + '<ellipse cx="50" cy="52" rx="24" ry="14" fill="url(#pdGreen)"/><circle cx="38" cy="34" r="8" fill="url(#pdGreen)"/><circle cx="62" cy="34" r="8" fill="url(#pdGreen)"/>' + eyes(50, 33, 12) + smile(42, 52, 8),
    egg: F + '<path d="M38 12h24l-8 24 8 24H38l8-24z" fill="url(#pdGlass)"/><rect x="34" y="8" width="32" height="6" rx="3" fill="url(#pdWood)"/><rect x="34" y="60" width="32" height="6" rx="3" fill="url(#pdWood)"/><path d="M44 56h12l-6-14z" fill="url(#pdGold)"/>',
    pepper: F + '<path d="M38 28h24l-2 38H40z" fill="url(#pdInk)"/><path d="M38 28q12-20 24 0z" fill="url(#pdSilver)"/>' + eyes(50, 44, 5) + lines('M68 22l6-4M70 30h8', '#5a5880'),
    sugar: F + '<path d="M32 30l18-10 18 10v22L50 62 32 52z" fill="url(#pdGlass)"/><path d="M32 30l18 10 18-10M50 40v22" stroke="#a9b9e8" stroke-width="1.5" fill="none"/>' + eyes(41, 44, 3) + smile(38, 50, 3),
    bell: F + '<path d="M30 56c0-24 6-36 20-36s20 12 20 36z" fill="url(#pdGold)"/><rect x="26" y="54" width="48" height="6" rx="3" fill="url(#pdGold)"/><circle cx="50" cy="64" r="4" fill="#b86f00"/><circle cx="50" cy="18" r="3" fill="#b86f00"/>',
    broom: F + '<path d="M62 8L44 50" stroke="url(#pdGold)" stroke-width="4" stroke-linecap="round"/><path d="M34 48h20l6 18H28z" fill="url(#pdRed)"/><path d="M34 56l-2 10M42 56v10M50 56l2 10" stroke="#a8262c" stroke-width="1.4"/>',
    note: F + '<rect x="28" y="16" width="44" height="44" rx="3" fill="url(#pdGold)" transform="rotate(-6 50 38)"/><path d="M36 30h26M36 38h22M36 46h16" stroke="#b86f00" stroke-width="2" transform="rotate(-6 50 38)"/>',
    jar: F + '<rect x="32" y="24" width="36" height="42" rx="9" fill="url(#pdGlass)"/><rect x="34" y="16" width="32" height="9" rx="3" fill="url(#pdWood)"/><circle cx="44" cy="44" r="6" fill="url(#pdBlue)"/><circle cx="57" cy="52" r="6" fill="url(#pdBlue)"/>',
    cushion: F + '<ellipse cx="50" cy="52" rx="26" ry="14" fill="url(#pdRed)"/><path d="M40 44l-4-20M52 42l2-22M60 46l8-18" stroke="url(#pdSilver)" stroke-width="2"/><circle cx="36" cy="23" r="3" fill="url(#pdGold)"/><circle cx="54" cy="19" r="3" fill="url(#pdBlue)"/><circle cx="68" cy="27" r="3" fill="url(#pdTeal)"/>',
    beads: F + '<path d="M30 30h40l-4 36H34z" fill="url(#pdViolet)"/><path d="M30 30q20-12 40 0" stroke="#5b2a8e" stroke-width="2" fill="none"/><path d="M42 16l8 8 8-8 8 8" stroke="#0f9b8e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>',
    // encounter cards
    sneeze: F + fluff(50, 48, 16, 9, .3) + lines('M66 40l14-6M66 48h16M66 56l14 6') + '<path d="M42 44l4 2M58 44l-4 2" stroke="#1c1a3a" stroke-width="2" stroke-linecap="round"/><ellipse cx="50" cy="54" rx="4" ry="3" fill="#1c1a3a"/>',
    gust: F + lines('M14 30h44a8 8 0 1 0 -8 -8M14 44h56a8 8 0 1 1 -8 8M14 58h30'),
    fluff: '<ellipse cx="50" cy="70" rx="34" ry="5" fill="url(#pdShade)"/>' + fluff(36, 56, 12, 8, 0) + fluff(60, 54, 15, 9, .4) + fluff(48, 40, 11, 7, .9),
    fort: F + '<path d="M18 64L50 22l32 42z" fill="url(#pdPink)"/><rect x="14" y="58" width="72" height="10" rx="5" fill="url(#pdBlue)"/><path d="M44 64v-14h12v14" fill="#5b2a8e" opacity=".6"/>',
    crown: F + crown(50, 46, 2.2, 1) + '<path d="M22 30l56 0M30 22l40 24M70 22L30 46" stroke="#cfcbe0" stroke-width="1.2"/>',
    grudge: F + '<path d="M22 50a14 14 0 0 1 14 -22a16 16 0 0 1 30 4a12 12 0 0 1 4 24H30a8 8 0 0 1 -8 -6z" fill="url(#pdInk)"/>' + eyes(50, 42, 8, true) + '<path d="M60 64l-6 8h6l-4 8" stroke="#f5a524" stroke-width="3" fill="none" stroke-linecap="round"/>',
    smell: F + lines('M30 66q-8-10 0-20t0-20M50 66q-8-10 0-20t0-20M70 66q-8-10 0-20t0-20', '#8fcf5a'),
    milk: F + '<path d="M34 22h32v44H34z" fill="url(#pdPaper)"/><path d="M34 22l8-10h16l8 10z" fill="url(#pdBlue)"/>' + fluff(50, 46, 7, 6, 0, 'pdMold') + frown(46, 60, 4),
    leftovers: F + '<ellipse cx="50" cy="56" rx="32" ry="10" fill="url(#pdGlass)"/>' + fluff(42, 48, 8, 6, 0, 'pdMold') + '<circle cx="58" cy="48" r="7" fill="url(#pdWood)"/>',
    fuzz: F + fluff(30, 50, 10, 7, 0, 'pdMold') + fluff(54, 40, 14, 8, .5, 'pdMold') + fluff(72, 56, 8, 6, .2, 'pdMold'),
    sockicon: F,
    draught: F + lines('M12 28q20-8 40 0t40 0M12 44q20-8 40 0t36 0M12 60q20-8 40 0', '#a9b9e8'),
    creak: F + '<rect x="12" y="44" width="76" height="10" rx="2" fill="url(#pdWood)"/><rect x="12" y="56" width="76" height="10" rx="2" fill="url(#pdWood)"/>' + lines('M40 30l4 8 4-8 4 8', '#5a5880'),
    noise: F + lines('M14 44l8-12 8 24 8-24 8 24 8-24 8 24 8-12', '#8e4ec6'),
    crumbs: F + '<circle cx="28" cy="58" r="4" fill="url(#pdWood)"/><circle cx="42" cy="50" r="3" fill="url(#pdWood)"/><circle cx="54" cy="58" r="5" fill="url(#pdWood)"/><circle cx="68" cy="48" r="3.5" fill="url(#pdWood)"/><circle cx="78" cy="60" r="2.5" fill="url(#pdWood)"/>',
    thunder: F + '<path d="M22 40a14 14 0 0 1 14 -22a16 16 0 0 1 30 4a12 12 0 0 1 4 24H30a8 8 0 0 1 -8 -6z" fill="url(#pdInk)"/><path d="M52 46L42 62h10l-6 12 16-18H52l6-10z" fill="url(#pdGold)"/>',
    lamp: F + '<path d="M30 20h40l8 22H22z" fill="url(#pdGold)"/><rect x="47" y="42" width="6" height="22" fill="url(#pdSilver)"/><rect x="34" y="62" width="32" height="6" rx="3" fill="url(#pdSilver)"/><path d="M40 26l8 10-6 4" stroke="#b86f00" stroke-width="2" fill="none"/>',
    web: F + '<path d="M50 10v60M20 40h60M28 18l44 44M72 18L28 62" stroke="#a9a2b8" stroke-width="1.4"/><circle cx="50" cy="40" r="10" fill="none" stroke="#a9a2b8" stroke-width="1.4"/><circle cx="50" cy="40" r="20" fill="none" stroke="#a9a2b8" stroke-width="1.4"/><circle cx="64" cy="26" r="5" fill="url(#pdInk)"/>',
    dark: F + '<path d="M14 66L14 14 86 14z" fill="url(#pdInk)"/>' + eyes(34, 30, 6),
    leaky: F + '<path d="M14 36L50 12l36 24z" fill="url(#pdRed)"/>' + drop(40, 54, 1) + drop(62, 62, .7),
    drip: F + drop(50, 46, 2.2),
    juice: F + '<path d="M30 22h22l-3 30H33z" fill="url(#pdGlass)" transform="rotate(30 40 40)"/><ellipse cx="62" cy="62" rx="24" ry="6" fill="url(#pdGold)"/>',
    soggy: F + drop(36, 48, 1.4) + drop(62, 40, 1.1) + '<path d="M24 66h52" stroke="#3e63dd" stroke-width="3" stroke-linecap="round"/>',
    pan: F + '<ellipse cx="44" cy="48" rx="26" ry="14" fill="url(#pdInk)"/><rect x="68" y="44" width="22" height="7" rx="3" fill="url(#pdWood)"/>' + lines('M36 32q4-6 0-12M50 30q4-6 0-12', '#8b89a6'),
    smoke: F + fluff(40, 44, 12, 7, 0) + fluff(60, 34, 10, 6, .3),
    oilcan: F + '<path d="M32 40h30v24H32z" fill="url(#pdRed)"/><path d="M62 46l22-14" stroke="url(#pdSilver)" stroke-width="4" stroke-linecap="round"/><rect x="40" y="32" width="14" height="8" rx="2" fill="url(#pdSilver)"/><circle cx="86" cy="30" r="3" fill="#f5a524"/>',
    iron: F + '<path d="M20 58c4-22 22-32 50-32l10 32z" fill="url(#pdBlue)"/><path d="M40 30q10-14 30-4" stroke="url(#pdInk)" stroke-width="5" fill="none" stroke-linecap="round"/>',
    dishes: F + '<ellipse cx="50" cy="60" rx="30" ry="6" fill="url(#pdGlass)"/><ellipse cx="50" cy="52" rx="28" ry="6" fill="url(#pdGlass)"/><ellipse cx="50" cy="44" rx="26" ry="6" fill="url(#pdGlass)"/>' + fluff(70, 30, 6, 6, 0, 'pdGlass') + fluff(30, 28, 5, 6, .3, 'pdGlass'),
    back: '<rect x="0" y="0" width="100" height="80" fill="url(#pdViolet)"/>' + star(50, 40, 18, 'pdPaper')
  };
  function svg(id) { return '<svg viewBox="0 0 100 80" aria-hidden="true" focusable="false">' + (A[id] || A.back) + '</svg>'; }
  function ensureDefs() {
    if (document.getElementById('pd-defs')) return;
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('id', 'pd-defs'); s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true');
    s.style.position = 'absolute'; s.innerHTML = '<defs>' + defs + '</defs>';
    document.body.insertBefore(s, document.body.firstChild);
  }
  function fill(el) {
    ensureDefs();
    (el || document).querySelectorAll('[data-art]').forEach(function (n) { if (n.getAttribute('data-done') !== n.getAttribute('data-art')) { n.innerHTML = svg(n.getAttribute('data-art')); n.setAttribute('data-done', n.getAttribute('data-art')); } });
  }
  // The mess ring: a soft track and a gradient arc.
  function dial(el, v, max) {
    var C = 2 * Math.PI * 40, k = Math.max(0, Math.min(1, v / max));
    if (!el.querySelector('svg')) el.innerHTML = '<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="trk" cx="50" cy="50" r="40" fill="none" stroke-width="12"/>' +
      '<circle class="arc" cx="50" cy="50" r="40" fill="none" stroke="url(#pdRing)" stroke-width="12" stroke-linecap="round"/></svg><div class="n"><b></b><small></small></div>';
    var arc = el.querySelector('.arc');
    arc.setAttribute('stroke-dasharray', (C * k).toFixed(1) + ' ' + C.toFixed(1));
    arc.style.opacity = k > 0 ? 1 : 0;
    el.querySelector('b').textContent = Math.round(v); el.querySelector('small').textContent = 'of ' + max;
  }
  root.PipArt = { svg: svg, fill: fill, dial: dial, has: function (id) { return !!A[id]; }, ids: Object.keys(A) };
})(this);
