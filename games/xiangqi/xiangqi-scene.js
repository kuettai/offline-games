// Chinese chess, Modern board scenery (v1.218.0): a meadow camp. Lawn stripes, grass tufts and
// bushes, a river right across with a plank bridge and reeds, a flag at each palace's back
// corners. Our own SVG in the board's 0 0 90 100 space (points at 5+10c, 5+10r); CSS in
// xiangqi-scene.css colours it (day, and night in the dark theme) and hides it on the paper board.
// Readability: every drawing sits on a cell centre (7.07 from the nearest point), in the river
// band or the outer margin; the palaces and the points stay clear.
(function (root) {
  'use strict';
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function f(n) { return String(+n.toFixed(2)); }
  // Cell centres off the palaces and the river, as [x, y].
  function cells() {
    var out = [], c, r;
    for (r = 0; r < 9; r++) for (c = 0; c < 8; c++) {
      if (r === 4 || ((r < 2 || r > 6) && (c === 3 || c === 4))) continue;
      out.push([10 + 10 * c, 10 + 10 * r]);
    }
    return out;
  }
  var BUSH = [[10, 30], [70, 30], [20, 70], [80, 70]];
  var FLAG = [[30, 10, 'top', -1], [60, 10, 'top', 1], [30, 90, 'bot', -1], [60, 90, 'bot', 1]];
  // Where the tufts go: a fixed pick of the cells, the same on every device.
  function tufts() { return cells().filter(function (p, i) { return rnd(i + 3) < 0.42; }); }
  function tuft(x, y) {
    var s = 0.8 + rnd(x * 7 + y) * 0.3;
    return 'M' + f(x - 1.1 * s) + ',' + f(y + 0.9 * s) + 'q' + f(0.1 * s) + ',' + f(-1.3 * s) + ' ' + f(-0.7 * s) + ',' + f(-2 * s) +
      'M' + f(x) + ',' + f(y + 0.9 * s) + 'q0,' + f(-1.6 * s) + ' ' + f(0.3 * s) + ',' + f(-2.5 * s) +
      'M' + f(x + 1.1 * s) + ',' + f(y + 0.9 * s) + 'q' + f(-0.1 * s) + ',' + f(-1.3 * s) + ' ' + f(0.7 * s) + ',' + f(-2 * s);
  }
  function reeds(x, d) {
    var s = '', i;
    for (i = 0; i < 3; i++) s += 'M' + f(x + d * i * 0.9) + ',' + f(53.4 - i * 0.3) + 'q' + f(d * 0.3) + ',-2 ' + f(d * 0.1) + ',' + f(-4 + i * 0.4);
    return '<path class="sc-rd" d="' + s + '"/><ellipse class="sc-ct" cx="' + f(x + d * 0.9) + '" cy="48" rx=".35" ry=".9"/>';
  }
  // The .mod group of the board SVG: drawn under the lines, Modern only.
  function mod() {
    var s = '<g class="mod">', r, y, w = '';
    for (r = 0; r < 10; r += 2) s += '<rect class="sc-st" x="0" y="' + r * 10 + '" width="90" height="10"/>';
    s += '<path class="sc-tf" d="' + tufts().map(function (p) { return tuft(p[0], p[1]); }).join('') + '"/>';
    BUSH.forEach(function (p) {
      s += '<circle class="sc-bu" cx="' + f(p[0] - 0.8) + '" cy="' + f(p[1] + 0.3) + '" r="1.3"/><circle class="sc-bu" cx="' + f(p[0] + 0.8) + '" cy="' + f(p[1] + 0.3) + '" r="1.2"/>' +
        '<circle class="sc-bu2" cx="' + p[0] + '" cy="' + f(p[1] - 0.5) + '" r="1.4"/>';
    });
    s += '<rect class="palace" x="35" y="5" width="20" height="20"/><rect class="palace" x="35" y="75" width="20" height="20"/>';
    s += '<rect class="sc-bank" x="0" y="44.2" width="90" height="11.6" rx="1"/><rect class="river" x="0" y="45" width="90" height="10"/>';
    for (r = 0; r < 4; r++) w += 'M' + (9 + r * 20) + ',48.2q2.5,-1.4 5,0t5,0M' + (14 + r * 20) + ',52q2.5,-1.4 5,0t5,0';
    s += '<g class="sc-wg"><path class="wave" d="' + w + '"/></g>';
    // Plank bridge on the middle file, bank to bank (that file has no line across the river).
    s += '<rect class="sc-dk" x="42.6" y="45.8" width="4.8" height="8.4" rx=".4"/><path class="sc-pl" d="';
    for (y = 47; y < 54; y += 1.4) s += 'M42.6,' + f(y) + 'h4.8';
    s += '"/><path class="sc-rl" d="M42.4,45.6v8.8M47.6,45.6v8.8"/>';
    s += reeds(1.2, 1) + reeds(88.8, -1);
    FLAG.forEach(function (p) {
      s += '<g class="sc-fg ' + p[2] + '"><path class="sc-pole" d="M' + p[0] + ',' + f(p[1] + 2.6) + 'V' + f(p[1] - 2.6) + '"/>' +
        '<path class="sc-pn" style="transform-origin:' + p[0] + 'px ' + f(p[1] - 1.7) + 'px" d="M' + p[0] + ',' + f(p[1] - 2.6) + 'l' + f(p[3] * 2.8) + ',.8l' + f(-p[3] * 2.8) + ',.9z"/></g>';
    });
    return s + '</g>';
  }
  // For the tests: every drawing's anchor.
  function anchors() { return tufts().concat(BUSH, FLAG.map(function (p) { return [p[0], p[1]]; })); }
  var api = { mod: mod, anchors: anchors };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XQScene = api;
})(this);
