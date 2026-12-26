// Pip Rails art: the night look of a B map (v1.212.0). A map style only: the page stays light. Darker sea and land
// (each colour of the day map, deepened), light guides and names, a soft lamp glow under every stop, lit windows on
// the land and a few stars on the sea. Stops, lines and icons keep their day colours, on light discs, for contrast.
(function (root) {
  'use strict';
  var A = root.RailsArt;
  function f(n) { return Math.round(n * 1000) / 1000; }
  var DUSK = [22, 32, 58];   // #16203a, the colour every day colour is deepened towards
  // A day colour (#rrggbb) at night: 68% of the way to the dusk colour.
  A.night = function (hex, k) {
    k = k == null ? 0.68 : k;
    var n = parseInt(String(hex).slice(1), 16), c = [n >> 16 & 255, n >> 8 & 255, n & 255];
    return '#' + c.map(function (v, i) { return ('0' + Math.round(v + (DUSK[i] - v) * k).toString(16)).slice(-2); }).join('');
  };
  // The night palette for the parts of the map drawn in fixed colours.
  A.NIGHT = { guide: '#b9c3d8', gap: '#8792ab', name: '#f4ecd2', nameEdge: '#1a2440', coast: '#dbe3f0', wall: '#6f8597', casing: '#f6f1e0', lamp: '#ffe7a3', disc: '#fff6dc', win: '#ffd66b' };
  // A lamp under a stop at x,y: a soft glow and a light disc (r about the stop's size).
  A.lamp = function (x, y, r) {
    var N = A.NIGHT;
    return '<circle class="lamp" cx="' + x + '" cy="' + y + '" r="' + f(r * 1.3) + '" fill="' + N.lamp + '" fill-opacity=".22"/><circle cx="' + x + '" cy="' + y + '" r="' + f(r) + '" fill="' + N.disc + '"/>';
  };
  // Lit windows and stars: the same spots every time (a hash of the cell). land(c, r): a land point.
  // flys: the flyover spots, kept clear.
  A.nightDecor = function (W, H, land, flys) {
    var h = '', s = '', c, r;
    function hash(c, r) { var x = (c * 73856093) ^ (r * 19349663); x = (x ^ (x >>> 13)) * 1274126177; return ((x ^ (x >>> 16)) >>> 0) % 97; }
    function clear(x, y) { return flys.every(function (p) { return Math.abs(p.x - x) > 0.5 || Math.abs(p.y - y) > 0.5; }); }
    for (r = 0; r < H - 1; r++) for (c = 0; c < W - 1; c++) {
      var k = hash(c, r), x = c + 0.5, y = r + 0.2;
      if (k % 4 || !land(c, r) || !land(c + 1, r) || !land(c, r + 1) || !land(c + 1, r + 1) || !clear(x, y)) continue;
      h += '<rect x="' + f(x - 0.1) + '" y="' + f(y - 0.05) + '" width="0.08" height="0.09" rx="0.01"/><rect x="' + f(x + 0.02) + '" y="' + f(y - 0.05) + '" width="0.08" height="0.09" rx="0.01"/>';
    }
    for (r = 0; r < H; r++) for (c = 0; c < W; c++) {
      var q = hash(c + 40, r + 40);
      if (q % 5 || land(c, r)) continue;
      s += '<circle cx="' + f(c + (q % 7) / 10 - 0.3) + '" cy="' + f(r + (q % 5) / 8 - 0.25) + '" r="' + (q % 3 ? 0.025 : 0.04) + '"/>';
    }
    return '<g class="windows" fill="' + A.NIGHT.win + '" opacity=".9">' + h + '</g><g class="stars" fill="#fff" opacity=".75">' + s + '</g>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
