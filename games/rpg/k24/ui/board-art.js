// Pip Knights24 screens (K6): route board drawing (K24UI.boardArt). OWNER: K6-C roam. Pure SVG strings, node-safe.
// Look follows rpg3-knights/roam/board.html ("Oak and Banner", DESIGN 11): ink outlines, parchment, moss, banner red.
// Styles (DESIGN 2.3): A linked board (fields, trees), B strip (zone bands), C parchment (sepia, sea, compass),
// V the Void D halftone (paper, ink dots, one red accent). Night (15.11) tints only the board art and lights lanterns.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var C = { ink: '#3b2617', paper: '#f3e8cf', card: '#fffaf0', red: '#b8392c', blue: '#4b6b8c', moss: '#5f8a3a', moss2: '#86a85a',
    wheat: '#d8a43a', gold: '#c9962a', wood: '#a7774b', stone: '#ddd4c2', stoneD: '#b9ad99', night: '#2b3350', skin: '#f1c6a4',
    field: '#e7dcae', field2: '#d9cc8f', sea: '#9fbac4', sepia: '#ead7ae', vpaper: '#fbfaf5', vink: '#111111' };
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function f1(n) { return Math.round(n * 10) / 10; }
  var INK = ' stroke="' + C.ink + '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"';

  // Stop badge fills by kind, and the small icon inside (drawn round 0,0, about 14 px across).
  var FILL = { road: '#efe2bf', shrine: '#e6dcbc', npc: '#e3ecd2', job: '#f3e6c9', army: '#ecc9b8', shop: '#f3dc96', wake: '#fff', land: '#e3ecd2', crypt: '#c9c3de', town: '#f0d9b0', castle: '#f6e3c0', fight: '#e8c3b8', boss: '#d98f80', chest: '#f3dc96', story: '#fffaf0', duel: '#cfdbe6',
    dungeon: '#cfc6b4', camp: '#e6dcbc', inn: '#f3dc96', edge: '#c3d2de', night: '#c9c3de', ruin: '#d6cbb2', locked: '#ddd4c2' };
  var ICON = {
    town: '<path d="M-7 6V-1L0-7 7-1V6Z" fill="' + C.red + '"' + INK + '/><rect x="-2" y="1" width="4" height="5" fill="' + C.ink + '"/>',
    castle: '<path d="M-8 7V-4H-5V-1H-2V-4H2V-1H5V-4H8V7Z" fill="' + C.stone + '"' + INK + '/><path d="M0-4V-11L6-9 0-7" fill="' + C.red + '"' + INK + '/><rect x="-2" y="2" width="4" height="5" fill="' + C.ink + '"/>',
    fight: '<g' + INK + '><path d="M-7-7 6 6M7-7-6 6" stroke-width="3.2"/><path d="M-7-7 6 6M7-7-6 6" stroke="#dfe5ea" stroke-width="1.4"/></g><path d="M3 7 7 3M-3 7-7 3"' + INK + '/>',
    boss: '<path d="M-8 4-8-6-4-2 0-8 4-2 8-6 8 4Z" fill="' + C.wheat + '"' + INK + '/><rect x="-8" y="4" width="16" height="4" fill="' + C.red + '"' + INK + '/>',
    chest: '<rect x="-8" y="-3" width="16" height="10" rx="1.5" fill="' + C.wood + '"' + INK + '/><path d="M-8-3Q0-11 8-3" fill="' + C.wheat + '"' + INK + '/><rect x="-1.5" y="-1" width="3" height="4" fill="' + C.ink + '"/>',
    story: '<path d="M-8-6Q-4-8 0-6Q4-8 8-6V6Q4 4 0 6Q-4 4-8 6Z" fill="#fff"' + INK + '/><path d="M0-6V6"' + INK + '/><path d="M-6-2H-2M2-2H6M-6 1H-2M2 1H5" stroke="' + C.ink + '" stroke-width="1"/>',
    duel: '<path d="M-6 7 5-6" stroke="' + C.ink + '" stroke-width="3.2" stroke-linecap="round"/><path d="M-6 7 5-6" stroke="#dfe5ea" stroke-width="1.4" stroke-linecap="round"/><path d="M-8 3-2 9"' + INK + '/><path d="M2-1 8-7 8 2Z" fill="' + C.blue + '"' + INK + '/>',
    dungeon: '<path d="M-9 7V0Q-9-9 0-9Q9-9 9 0V7Z" fill="' + C.stoneD + '"' + INK + '/><path d="M-4 7V2Q-4-3 0-3Q4-3 4 2V7Z" fill="' + C.ink + '"/>',
    camp: '<path d="M-8 6 0-7 8 6Z" fill="' + C.wheat + '"' + INK + '/><path d="M0-7V6"' + INK + '/>',
    inn: '<rect x="-6" y="-4" width="10" height="10" rx="2" fill="' + C.wheat + '"' + INK + '/><path d="M4-1Q8 1 4 4" fill="none"' + INK + '/><path d="M-6-4Q-6-8-1-8Q4-8 4-4Z" fill="#fff"' + INK + '/>',
    edge: '<path d="M-7 0H5M1-5 6 0 1 5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    night: '<path d="M3-8A8 8 0 1 0 8 3 6 6 0 1 1 3-8Z" fill="' + C.wheat + '"' + INK + '/>',
    road: '<circle r="3" fill="' + C.ink + '"/>',
    shrine: '<path d="M-6 7V-2Q0-11 6-2V7Z" fill="' + C.stone + '"' + INK + '/><path d="M0-3 3 1 0 5-3 1Z" fill="' + C.blue + '"/>',
    npc: '<circle cy="-4" r="4.5" fill="' + C.skin + '"' + INK + '/><path d="M-7 8Q-7 1 0 1Q7 1 7 8Z" fill="' + C.moss + '"' + INK + '/>',
    job: '<rect x="-7" y="-8" width="14" height="15" rx="1.5" fill="#fff"' + INK + '/><path d="M-4-4H4M-4-1H4M-4 2H2" stroke="' + C.ink + '" stroke-width="1.2"/><circle cx="5" cy="-7" r="2.4" fill="' + C.red + '"/>',
    army: '<path d="M-6 8V-9" stroke="' + C.ink + '" stroke-width="2"/><path d="M-6-9H7L4-4 7 1H-6Z" fill="' + C.red + '"' + INK + '/>',
    shop: '<path d="M-8-2H8L6-7H-6Z" fill="' + C.red + '"' + INK + '/><rect x="-7" y="-2" width="14" height="9" fill="' + C.wheat + '"' + INK + '/>',
    wake: '<circle r="7" fill="none" stroke="#b8392b" stroke-width="3"/><circle r="2.4" fill="#b8392b"/>',
    land: '<path d="M-8 6-3-6 1 1 4-3 8 6Z" fill="' + C.moss2 + '"' + INK + '/>',
    crypt: '<path d="M-7 7V-1Q0-10 7-1V7Z" fill="' + C.stone + '"' + INK + '/><rect x="-2.5" y="1" width="5" height="6" fill="' + C.ink + '"/>',
    ruin: '<path d="M-7 6V0L-3-4-1 0 1-3 7 1V6Z" fill="' + C.stoneD + '"' + INK + '/><path d="M-4 6V3M2 6V2" stroke="' + C.ink + '" stroke-width="1.4"/>'
  };
  var LOCK = '<rect x="-5" y="-1" width="10" height="8" rx="2" fill="' + C.ink + '"/><path d="M-3-1V-3.5A3 3 0 0 1 3-3.5V-1" fill="none" stroke="' + C.ink + '" stroke-width="1.8"/>';
  // A badge: offset shadow, round plate, the icon. kind 'locked' draws the stop's own icon dimmed with a lock on top.
  function badge(kind, o) {
    o = o || {};
    var k = ICON[kind] ? kind : 'story', fill = o.void ? (o.accent ? '#fff' : C.vpaper) : (FILL[k] || '#fff');
    var s = '<circle cx="2" cy="2.5" r="18" fill="' + (o.void ? C.vink : C.ink) + '" opacity=".85"/>' +
      '<circle r="18" fill="' + fill + '" stroke="' + (o.void ? C.vink : C.ink) + '" stroke-width="2.2"/>';
    s += '<g' + (o.locked ? ' opacity=".45"' : '') + (o.void ? ' filter="url(#k24gray)"' : '') + '>' + (k === 'edge' ? '<circle r="12" fill="' + C.blue + '"/>' : '') + ICON[k] + '</g>';
    if (o.locked) s += '<g transform="translate(11 -12)"><circle r="8" fill="' + C.card + '" stroke="' + C.ink + '" stroke-width="1.8"/><g transform="scale(.8) translate(0 -2)">' + LOCK + '</g></g>';
    if (o.lantern) s += lantern(-15, -16);
    return s;
  }
  function lantern(x, y) {
    return '<g transform="translate(' + x + ' ' + y + ')"><circle r="11" fill="' + C.wheat + '" opacity=".35"/>' +
      '<path d="M0-8V-5" stroke="' + C.ink + '" stroke-width="1.4"/><rect x="-3.5" y="-5" width="7" height="9" rx="2" fill="#ffd877" stroke="' + C.ink + '" stroke-width="1.4"/></g>';
  }
  // The walker token: Aled's red band and steel coat, small.
  function hero(o) {
    o = o || {};
    var v = !!o.void, coat = v ? '#777' : C.blue, band = C.red, skin = v ? '#ddd' : C.skin, ink = v ? C.vink : C.ink;
    return '<g class="k24b-hero-art"><ellipse cx="0" cy="1" rx="8" ry="2.6" fill="' + ink + '" opacity=".25"/>' +
      '<path d="M-3-6-3 0M3-6 3 0" stroke="' + ink + '" stroke-width="3.2" stroke-linecap="round"/>' +
      '<rect x="-6.5" y="-17" width="13" height="12" rx="4" fill="' + coat + '" stroke="' + ink + '" stroke-width="1.6"/>' +
      '<circle cx="0" cy="-25" r="8" fill="' + skin + '" stroke="' + ink + '" stroke-width="1.6"/>' +
      '<path d="M-8-27Q0-37 8-27" fill="#5a3a26" stroke="' + ink + '" stroke-width="1.4"/><rect x="-8" y="-29" width="16" height="2.6" rx="1.2" fill="' + band + '"/>' +
      '<circle cx="-3" cy="-24" r="1.2" fill="' + ink + '"/><circle cx="3" cy="-24" r="1.2" fill="' + ink + '"/></g>';
  }
  // A path between two points with a slight bend. walked: solid road; else a dashed track. locked: broken middle.
  function path(a, b, o) {
    o = o || {};
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, bend = o.bend == null ? 10 : o.bend;
    var cx = f1(mx - dy / d * bend), cy = f1(my + dx / d * bend), D = 'M' + f1(a[0]) + ' ' + f1(a[1]) + 'Q' + cx + ' ' + cy + ' ' + f1(b[0]) + ' ' + f1(b[1]);
    var ink = o.void ? C.vink : C.ink, road = o.void ? C.vpaper : o.style === 'C' ? C.sepia : '#efe2bf';
    if (o.lane) return '<path d="' + D + '" fill="none" stroke="' + C.blue + '" stroke-width="2.4" stroke-dasharray="2 7" stroke-linecap="round"/>';
    var s = '<path d="' + D + '" fill="none" stroke="' + ink + '" stroke-width="' + (o.walked ? 9 : 7) + '" stroke-linecap="round"' + (o.locked ? ' stroke-dasharray="22 16"' : '') + '/>' +
      '<path d="' + D + '" fill="none" stroke="' + road + '" stroke-width="' + (o.walked ? 5.5 : 4) + '" stroke-linecap="round"' + (o.walked ? '' : ' stroke-dasharray="5 6"') + (o.locked ? ' opacity=".7"' : '') + '/>';
    if (o.locked) s += '<g transform="translate(' + cx + ' ' + cy + ')"><circle r="9" fill="' + C.stone + '" stroke="' + ink + '" stroke-width="1.8"/><g transform="translate(0 -1.5)">' + LOCK + '</g></g>';
    return s;
  }
  function tree(x, y, r, i) {
    return '<rect x="' + f1(x - 1.5) + '" y="' + f1(y + r * 0.5) + '" width="3" height="' + f1(r * 0.7) + '" fill="' + C.wood + '"/>' +
      '<circle cx="' + f1(x) + '" cy="' + f1(y) + '" r="' + f1(r) + '" fill="' + (i % 3 ? C.moss : C.moss2) + '" stroke="' + C.ink + '" stroke-width="1.5"/>';
  }
  // The ground behind the paths. W x H in board units; free(x, y) says if a spot is clear of stops and paths.
  function ground(style, W, H, o) {
    o = o || {};
    var s = '', i, free = o.free || function () { return true; };
    if (style === 'V') {
      s += '<rect width="' + W + '" height="' + H + '" fill="' + C.vpaper + '"/><rect width="' + W + '" height="' + H + '" fill="url(#k24dots)"/>';
      for (i = 0; i < 14; i++) { var vx = rnd(i * 5) * W, vy = rnd(i * 5 + 1) * H; if (free(vx, vy, 16)) s += '<rect x="' + f1(vx - 9) + '" y="' + f1(vy - 9) + '" width="18" height="18" fill="none" stroke="' + C.vink + '" stroke-width="1.2" transform="rotate(' + Math.round(rnd(i) * 40 - 20) + ' ' + f1(vx) + ' ' + f1(vy) + ')"/>'; }
      return s;
    }
    if (style === 'C') {
      s += '<rect width="' + W + '" height="' + H + '" fill="' + C.sepia + '"/>';
      s += '<path d="M0 0H34Q22 ' + H * 0.3 + ' 38 ' + H * 0.55 + 'Q20 ' + H * 0.8 + ' 30 ' + H + 'H0Z" fill="' + C.sea + '" stroke="' + C.ink + '" stroke-width="1.6"/>';
      s += '<path d="M' + W + ' 0H' + (W - 28) + 'Q' + (W - 14) + ' ' + H * 0.4 + ' ' + (W - 32) + ' ' + H * 0.7 + 'Q' + (W - 20) + ' ' + H * 0.9 + ' ' + (W - 26) + ' ' + H + 'H' + W + 'Z" fill="' + C.sea + '" stroke="' + C.ink + '" stroke-width="1.6"/>';
      for (i = 0; i < 10; i++) { var wy = 30 + i * (H - 60) / 9; s += '<path d="M8 ' + f1(wy) + 'q4-3 8 0" fill="none" stroke="#fff" stroke-width="1.4"/><path d="M' + (W - 16) + ' ' + f1(wy + 20) + 'q4-3 8 0" fill="none" stroke="#fff" stroke-width="1.4"/>'; }
      for (i = 0; i < 160; i++) s += '<path d="M' + f1(rnd(i + 9) * W) + ' ' + f1(rnd(i + 77) * H) + 'l' + f1(5 + rnd(i + 3) * 7) + ' ' + f1(rnd(i + 5) * 2 - 1) + '" stroke="#8a5a3b" stroke-opacity=".12" stroke-width="1"/>';
      s += '<g transform="translate(' + (W - 58) + ' ' + (H - 34) + ')"><circle r="13" fill="' + C.card + '" stroke="' + C.ink + '" stroke-width="1.5"/><path d="M0-12 4 0 0 12-4 0Z" fill="' + C.red + '" stroke="' + C.ink + '" stroke-width="1.2"/><text y="-16" text-anchor="middle" font-size="9" font-weight="700" fill="' + C.ink + '">N</text></g>';
      return s;
    }
    s += '<rect width="' + W + '" height="' + H + '" fill="' + C.paper + '"/>';
    for (i = 0; i < 140; i++) s += '<path d="M' + f1(rnd(i + 9) * W) + ' ' + f1(rnd(i + 77) * H) + 'l' + f1(6 + rnd(i + 3) * 8) + ' ' + f1(rnd(i + 5) * 3 - 1.5) + '" stroke="#8a5a3b" stroke-opacity=".1" stroke-width="1"/>';
    if (style === 'B') {   // zones: [{ name, a, b }] along the board's run (x for side strips, y for up strips)
      (o.zones || []).forEach(function (z, n) {
        var a = Math.max(0, z.a), w = Math.min(o.side ? W : H, z.b) - a;
        s += o.side ? '<rect x="' + f1(a) + '" y="0" width="' + f1(w) + '" height="' + H + '" fill="' + (n % 2 ? '#dfe6c9' : '#e9e0c2') + '"/><path d="M' + f1(a) + ' 0V' + H + '" stroke="' + C.ink + '" stroke-width="1.4" stroke-dasharray="6 5"/><text x="' + f1(a + 8) + '" y="18" class="k24b-zone">' + z.name + '</text>'
          : '<rect x="0" y="' + f1(a) + '" width="' + W + '" height="' + f1(w) + '" fill="' + (n % 2 ? '#dfe6c9' : '#e9e0c2') + '"/><path d="M0 ' + f1(a) + 'H' + W + '" stroke="' + C.ink + '" stroke-width="1.4" stroke-dasharray="6 5"/><text x="8" y="' + f1(a + 16) + '" class="k24b-zone">' + z.name + '</text>';
      });
    } else {
      [[0.15, 0.85, 60, 30, -8], [0.8, 0.9, 64, 30, 6], [0.1, 0.45, 44, 28, 5]].forEach(function (f, n) {
        var fx = f[0] * W, fy = f[1] * H; if (!free(fx, fy, 24)) return;
        s += '<rect x="' + f1(fx - f[2] / 2) + '" y="' + f1(fy - f[3] / 2) + '" width="' + f[2] + '" height="' + f[3] + '" rx="6" fill="' + (n % 2 ? C.field2 : C.field) + '" stroke="' + C.ink + '" stroke-width="1.3" transform="rotate(' + f[4] + ' ' + f1(fx) + ' ' + f1(fy) + ')"/>';
      });
    }
    var placed = 0;
    for (i = 0; i < 400 && placed < 26; i++) {
      var tx = 10 + rnd(i * 3 + 1) * (W - 20), ty = 20 + rnd(i * 3 + 2) * (H - 40);
      if (free(tx, ty, 10)) { s += tree(tx, ty, 7 + rnd(i) * 4, i); placed++; }
    }
    return s;
  }
  // Night: a dark wash over the board art only, and a few stars near the top.
  function nightWash(W, H) {
    var s = '<rect width="' + W + '" height="' + H + '" fill="' + C.night + '" opacity=".62" style="mix-blend-mode:multiply"/>';
    for (var i = 0; i < 18; i++) s += '<circle cx="' + f1(rnd(i + 300) * W) + '" cy="' + f1(rnd(i + 400) * H * 0.35) + '" r="' + f1(0.8 + rnd(i + 500) * 1.2) + '" fill="#fff6d8"/>';
    return s;
  }
  function defs() {
    return '<defs><pattern id="k24dots" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="4.5" cy="4.5" r="1.3" fill="' + C.vink + '" opacity=".55"/></pattern>' +
      '<filter id="k24gray"><feColorMatrix type="saturate" values="0"/></filter></defs>';
  }
  K24UI.boardArt = { C: C, rnd: rnd, badge: badge, lantern: lantern, hero: hero, path: path, ground: ground, nightWash: nightWash, defs: defs, KINDS: Object.keys(ICON) };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
