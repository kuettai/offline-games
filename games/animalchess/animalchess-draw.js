// Animal Chess drawing: board, pieces and marks on a 2D canvas. Our own shapes, no images or fonts.
// Squares here: c = column 0-6 (a-g), r = row 0-8 (rank 1-9), row 0 at the bottom (Red's side).
var ACDraw = (function () {
  var C = {
    ink: '#111111', muted: '#4a4a47', card: '#fbfaf4', pencil: '#24548a', spot: '#b3201e',
    red: '#b3201e', blue: '#24548a', grassA: '#d7e6bd', grassB: '#cadfac', water: '#a8d2e6', waterD: '#6fb0d0',
    trap: '#8a5a2b', den: '#6b4423', amber: '#e39b1b'
  };
  var KIND = { rat: 1, cat: 2, dog: 3, wolf: 4, leopard: 5, tiger: 6, lion: 7, elephant: 8 };
  var NAME = { rat: 'Rat', cat: 'Cat', dog: 'Dog', wolf: 'Wolf', leopard: 'Leopard', tiger: 'Tiger', lion: 'Lion', elephant: 'Elephant' };
  function isWater(c, r) { return (c === 1 || c === 2 || c === 4 || c === 5) && r >= 3 && r <= 5; }
  function trapOf(c, r) { // 'r' = trap beside Red's den (Blue steps in it), 'b' = beside Blue's den
    if ((r === 0 && (c === 2 || c === 4)) || (r === 1 && c === 3)) return 'r';
    if ((r === 8 && (c === 2 || c === 4)) || (r === 7 && c === 3)) return 'b';
    return null;
  }
  function denOf(c, r) { return c === 3 && r === 0 ? 'r' : c === 3 && r === 8 ? 'b' : null; }
  var START = [
    ['r', 'tiger', 0, 0], ['r', 'lion', 6, 0], ['r', 'cat', 1, 1], ['r', 'dog', 5, 1],
    ['r', 'elephant', 0, 2], ['r', 'wolf', 2, 2], ['r', 'leopard', 4, 2], ['r', 'rat', 6, 2],
    ['b', 'lion', 0, 8], ['b', 'tiger', 6, 8], ['b', 'dog', 1, 7], ['b', 'cat', 5, 7],
    ['b', 'rat', 0, 6], ['b', 'leopard', 2, 6], ['b', 'wolf', 4, 6], ['b', 'elephant', 6, 6]
  ];

  // Geometry: board drawn at (ox, oy), cell size s. flip = Blue at the bottom.
  function G(s, ox, oy, flip) { return { s: s, ox: ox || 0, oy: oy || 0, flip: !!flip }; }
  function xy(g, c, r) {
    var cc = g.flip ? 6 - c : c, rr = g.flip ? r : 8 - r;
    return [g.ox + (cc + 0.5) * g.s, g.oy + (rr + 0.5) * g.s];
  }

  function rr(x, y, w, h, k) { var p = new Path2D(); p.roundRect ? p.roundRect(x, y, w, h, k) : p.rect(x, y, w, h); return p; }

  function board(ctx, g) {
    var s = g.s, c, r, p, i;
    ctx.save();
    for (r = 0; r < 9; r++) for (c = 0; c < 7; c++) {
      p = xy(g, c, r);
      ctx.fillStyle = (c + r) % 2 ? C.grassA : C.grassB;
      ctx.fillRect(p[0] - s / 2, p[1] - s / 2, s + 0.5, s + 0.5);
    }
    // grass tufts, stable spots
    ctx.strokeStyle = 'rgba(60,110,40,.35)'; ctx.lineWidth = Math.max(1, s * 0.025); ctx.lineCap = 'round';
    for (i = 0; i < 26; i++) {
      c = (i * 5 + 3) % 7; r = (i * 7 + 1) % 9;
      if (isWater(c, r) || trapOf(c, r) || denOf(c, r)) continue;
      p = xy(g, c, r);
      var tx = p[0] + ((i * 37) % 30 - 15) / 40 * s, ty = p[1] + ((i * 53) % 30 - 15) / 40 * s;
      ctx.beginPath();
      ctx.moveTo(tx - s * .06, ty); ctx.lineTo(tx - s * .09, ty - s * .08);
      ctx.moveTo(tx, ty); ctx.lineTo(tx, ty - s * .11);
      ctx.moveTo(tx + s * .06, ty); ctx.lineTo(tx + s * .09, ty - s * .08);
      ctx.stroke();
    }
    // rivers: two 2 x 3 pools
    [1, 4].forEach(function (c0) {
      var a = xy(g, g.flip ? c0 + 1 : c0, g.flip ? 3 : 5), x0 = a[0] - s / 2, y0 = a[1] - s / 2;
      ctx.fillStyle = C.water; ctx.fill(rr(x0 + 2, y0 + 2, 2 * s - 4, 3 * s - 4, s * 0.28));
      ctx.strokeStyle = C.waterD; ctx.lineWidth = 1.5; ctx.stroke(rr(x0 + 2, y0 + 2, 2 * s - 4, 3 * s - 4, s * 0.28));
      ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, s * 0.03);
      for (i = 0; i < 6; i++) {
        var wx = x0 + s * (0.35 + (i % 2) * 0.9), wy = y0 + s * (0.45 + i * 0.42);
        ctx.beginPath(); ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + s * .12, wy - s * .08, wx + s * .24, wy);
        ctx.quadraticCurveTo(wx + s * .36, wy + s * .08, wx + s * .48, wy); ctx.stroke();
      }
    });
    // traps (a ring of stakes round a net) and dens (a burrow mouth)
    for (r = 0; r < 9; r++) for (c = 0; c < 7; c++) {
      p = xy(g, c, r);
      if (trapOf(c, r)) trap(ctx, p[0], p[1], s, 0);
      if (denOf(c, r)) den(ctx, p[0], p[1], s, denOf(c, r));
    }
    // frame + coordinates
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2; ctx.strokeRect(g.ox, g.oy, 7 * s, 9 * s);
    ctx.fillStyle = 'rgba(40,50,30,.7)'; ctx.font = '600 ' + Math.round(s * 0.17) + 'px system-ui, sans-serif';
    ctx.textBaseline = 'alphabetic';
    for (c = 0; c < 7; c++) { p = xy(g, c, g.flip ? 8 : 0); ctx.fillText('abcdefg'[c], p[0] - s * .46, p[1] + s * .45); }
    for (r = 0; r < 9; r++) { p = xy(g, g.flip ? 6 : 0, r); ctx.fillText(String(r + 1), p[0] - s * .46, p[1] - s * .3); }
    ctx.restore();
  }
  function trap(ctx, x, y, s, glow) {
    ctx.save();
    if (glow > 0) { ctx.fillStyle = 'rgba(227,155,27,' + (0.45 * glow) + ')'; ctx.fillRect(x - s / 2, y - s / 2, s, s); }
    ctx.strokeStyle = 'rgba(138,90,43,.55)'; ctx.lineWidth = Math.max(1, s * .025);
    ctx.beginPath(); ctx.arc(x, y, s * .3, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(x, y, s * .3, 0, Math.PI * 2); ctx.clip();
    ctx.beginPath();
    for (var k = -3; k <= 3; k++) { ctx.moveTo(x - s * .4, y + k * s * .1 - s * .4); ctx.lineTo(x + s * .4, y + k * s * .1 + s * .4); ctx.moveTo(x + s * .4, y + k * s * .1 - s * .4); ctx.lineTo(x - s * .4, y + k * s * .1 + s * .4); }
    ctx.stroke(); ctx.restore();
    ctx.fillStyle = C.trap;
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2, px = x + Math.cos(a) * s * .38, py = y + Math.sin(a) * s * .38;
      ctx.beginPath(); ctx.arc(px, py, s * .045, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
  function den(ctx, x, y, s, side) {
    ctx.save();
    ctx.fillStyle = side === 'r' ? 'rgba(179,32,30,.16)' : 'rgba(36,84,138,.16)';
    ctx.fillRect(x - s / 2 + 1, y - s / 2 + 1, s - 2, s - 2);
    ctx.fillStyle = '#9b7a52';
    ctx.beginPath(); ctx.ellipse(x, y + s * .12, s * .36, s * .22, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.den;
    ctx.beginPath(); ctx.moveTo(x - s * .26, y + s * .2); ctx.lineTo(x - s * .26, y); ctx.arc(x, y, s * .26, Math.PI, 0); ctx.lineTo(x + s * .26, y + s * .2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#2b1a0c';
    ctx.beginPath(); ctx.moveTo(x - s * .15, y + s * .2); ctx.lineTo(x - s * .15, y + s * .03); ctx.arc(x, y + s * .03, s * .15, Math.PI, 0); ctx.lineTo(x + s * .15, y + s * .2); ctx.closePath(); ctx.fill();
    // a small flag in the side's colour, plus its shape (circle = Red, square = Blue)
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(x + s * .3, y + s * .18); ctx.lineTo(x + s * .3, y - s * .36); ctx.stroke();
    ctx.fillStyle = side === 'r' ? C.red : C.blue;
    ctx.beginPath(); ctx.moveTo(x + s * .3, y - s * .36); ctx.lineTo(x + s * .46, y - s * .29); ctx.lineTo(x + s * .3, y - s * .22); ctx.fill();
    ctx.restore();
  }

  // ---- animal faces, unit box: centre 0,0, radius 1 ----
  function E(ctx, x, y, rx, ry, col, rot) { ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fill(); }
  function eyes(ctx, dx, y, r) { E(ctx, -dx, y, r, r * 1.15, '#1a1a1a'); E(ctx, dx, y, r, r * 1.15, '#1a1a1a'); E(ctx, -dx + r * .35, y - r * .4, r * .35, r * .35, '#fff'); E(ctx, dx + r * .35, y - r * .4, r * .35, r * .35, '#fff'); }
  function whisk(ctx, y) { ctx.strokeStyle = '#333'; ctx.lineWidth = .04; ctx.beginPath(); [-1, 1].forEach(function (k) { ctx.moveTo(k * .18, y); ctx.lineTo(k * .62, y - .08); ctx.moveTo(k * .18, y + .05); ctx.lineTo(k * .62, y + .1); }); ctx.stroke(); }
  var FACE = {
    rat: function (ctx) {
      E(ctx, -.42, -.4, .27, .27, '#8f8f95'); E(ctx, .42, -.4, .27, .27, '#8f8f95');
      E(ctx, -.42, -.4, .16, .16, '#f1b6c0'); E(ctx, .42, -.4, .16, .16, '#f1b6c0');
      ctx.fillStyle = '#a3a3a9'; ctx.beginPath(); ctx.moveTo(-.45, -.1); ctx.quadraticCurveTo(-.45, -.48, 0, -.48); ctx.quadraticCurveTo(.45, -.48, .45, -.1); ctx.quadraticCurveTo(.3, .38, 0, .52); ctx.quadraticCurveTo(-.3, .38, -.45, -.1); ctx.fill();
      eyes(ctx, .18, -.12, .07); E(ctx, 0, .42, .09, .07, '#e3768a'); whisk(ctx, .32);
    },
    cat: function (ctx) {
      ctx.fillStyle = '#e2a25e';
      ctx.beginPath(); ctx.moveTo(-.55, -.05); ctx.lineTo(-.5, -.66); ctx.lineTo(-.15, -.4); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(.55, -.05); ctx.lineTo(.5, -.66); ctx.lineTo(.15, -.4); ctx.closePath(); ctx.fill();
      E(ctx, 0, .02, .56, .48, '#e2a25e'); E(ctx, 0, .26, .26, .17, '#fbe9d2');
      ctx.strokeStyle = '#b06a2a'; ctx.lineWidth = .07; ctx.beginPath(); ctx.moveTo(-.1, -.42); ctx.lineTo(-.06, -.22); ctx.moveTo(.1, -.42); ctx.lineTo(.06, -.22); ctx.stroke();
      E(ctx, -.22, -.05, .08, .1, '#2e5a1e'); E(ctx, .22, -.05, .08, .1, '#2e5a1e'); E(ctx, -.22, -.05, .025, .08, '#111'); E(ctx, .22, -.05, .025, .08, '#111');
      E(ctx, 0, .16, .07, .05, '#d3607a'); whisk(ctx, .22);
    },
    dog: function (ctx) {
      E(ctx, 0, -.02, .5, .5, '#d2a678');
      E(ctx, -.5, .02, .17, .36, '#7a4f2a', .35); E(ctx, .5, .02, .17, .36, '#7a4f2a', -.35);
      E(ctx, .2, -.18, .16, .14, '#7a4f2a');
      E(ctx, 0, .24, .28, .2, '#f2e0c8'); eyes(ctx, .2, -.14, .07);
      E(ctx, 0, .14, .1, .08, '#1a1a1a'); E(ctx, 0, .42, .08, .1, '#e3768a');
    },
    wolf: function (ctx) {
      ctx.fillStyle = '#7d858f';
      ctx.beginPath(); ctx.moveTo(-.5, -.1); ctx.lineTo(-.4, -.75); ctx.lineTo(-.1, -.38); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(.5, -.1); ctx.lineTo(.4, -.75); ctx.lineTo(.1, -.38); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-.58, -.2); ctx.quadraticCurveTo(0, -.62, .58, -.2); ctx.lineTo(.4, .2); ctx.lineTo(0, .58); ctx.lineTo(-.4, .2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8e6e1'; ctx.beginPath(); ctx.moveTo(-.22, .05); ctx.lineTo(.22, .05); ctx.lineTo(0, .55); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#e8c02a'; ctx.beginPath(); ctx.ellipse(-.22, -.14, .09, .055, -.4, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(.22, -.14, .09, .055, .4, 0, 7); ctx.fill();
      E(ctx, -.22, -.14, .03, .05, '#111'); E(ctx, .22, -.14, .03, .05, '#111');
      E(ctx, 0, .46, .08, .06, '#1a1a1a');
    },
    leopard: function (ctx) {
      E(ctx, -.4, -.42, .15, .15, '#d9ad3c'); E(ctx, .4, -.42, .15, .15, '#d9ad3c');
      E(ctx, 0, 0, .55, .5, '#ecc65a');
      [[-.32, -.25], [.32, -.25], [0, -.36], [-.42, .1], [.42, .1], [-.16, -.42], [.16, -.42]].forEach(function (p) {
        ctx.strokeStyle = '#5a3d10'; ctx.lineWidth = .05; ctx.beginPath(); ctx.arc(p[0], p[1], .06, 0, 7); ctx.stroke();
      });
      E(ctx, 0, .26, .26, .18, '#fbf3dc'); eyes(ctx, .19, -.08, .06);
      ctx.fillStyle = '#7a3e2a'; ctx.beginPath(); ctx.moveTo(-.08, .14); ctx.lineTo(.08, .14); ctx.lineTo(0, .23); ctx.fill();
    },
    tiger: function (ctx) {
      E(ctx, -.42, -.42, .16, .16, '#e0802a'); E(ctx, .42, -.42, .16, .16, '#e0802a');
      E(ctx, -.42, -.42, .08, .08, '#fbe9d2'); E(ctx, .42, -.42, .08, .08, '#fbe9d2');
      E(ctx, 0, 0, .58, .52, '#ee8f2e'); E(ctx, -.2, .24, .22, .2, '#fdf6ea'); E(ctx, .2, .24, .22, .2, '#fdf6ea');
      ctx.strokeStyle = '#1e1208'; ctx.lineWidth = .07; ctx.lineCap = 'round'; ctx.beginPath();
      ctx.moveTo(0, -.5); ctx.lineTo(0, -.34); ctx.moveTo(-.14, -.48); ctx.lineTo(-.1, -.36); ctx.moveTo(.14, -.48); ctx.lineTo(.1, -.36);
      ctx.moveTo(-.58, -.04); ctx.lineTo(-.4, 0); ctx.moveTo(-.56, .12); ctx.lineTo(-.4, .1); ctx.moveTo(.58, -.04); ctx.lineTo(.4, 0); ctx.moveTo(.56, .12); ctx.lineTo(.4, .1);
      ctx.stroke(); eyes(ctx, .2, -.12, .065);
      ctx.fillStyle = '#c65a6a'; ctx.beginPath(); ctx.moveTo(-.08, .14); ctx.lineTo(.08, .14); ctx.lineTo(0, .22); ctx.fill();
    },
    lion: function (ctx) {
      ctx.fillStyle = '#a85a1e';
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * .52, Math.sin(a) * .52, .2, 0, 7); ctx.fill(); }
      E(ctx, 0, 0, .55, .55, '#c0702a');
      E(ctx, -.3, -.34, .1, .1, '#e7b45a'); E(ctx, .3, -.34, .1, .1, '#e7b45a');
      E(ctx, 0, .02, .4, .42, '#e9b85c'); E(ctx, 0, .22, .22, .15, '#fbecc9');
      eyes(ctx, .15, -.08, .055);
      ctx.fillStyle = '#6a3a1e'; ctx.beginPath(); ctx.moveTo(-.08, .12); ctx.lineTo(.08, .12); ctx.lineTo(0, .21); ctx.fill();
    },
    elephant: function (ctx) {
      E(ctx, -.48, -.02, .3, .4, '#9aa0ab', -.2); E(ctx, .48, -.02, .3, .4, '#9aa0ab', .2);
      E(ctx, -.48, -.02, .18, .28, '#e7b7c0', -.2); E(ctx, .48, -.02, .18, .28, '#e7b7c0', .2);
      E(ctx, 0, -.1, .36, .38, '#aeb3bd');
      ctx.strokeStyle = '#aeb3bd'; ctx.lineWidth = .22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, .05); ctx.quadraticCurveTo(0, .45, .2, .52); ctx.stroke();
      ctx.strokeStyle = '#fffdf6'; ctx.lineWidth = .07; ctx.beginPath(); ctx.moveTo(-.14, .18); ctx.quadraticCurveTo(-.2, .3, -.3, .3); ctx.moveTo(.14, .18); ctx.quadraticCurveTo(.2, .3, .3, .3); ctx.stroke();
      eyes(ctx, .16, -.16, .055);
    }
  };

  // One piece. o: { flip, rank0, alpha, scale, lift }
  function piece(ctx, x, y, s, side, kind, o) {
    o = o || {};
    var R = s * 0.43 * (o.scale || 1), col = side === 'r' ? C.red : C.blue;
    ctx.save(); ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    if (o.lift) { ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.ellipse(x, y + s * .38, R * .8, R * .25, 0, 0, 7); ctx.fill(); y -= o.lift; }
    ctx.translate(x, y); if (o.flip) ctx.rotate(Math.PI);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.beginPath(); ctx.arc(0, R * .07, R, 0, 7); ctx.fill();
    ctx.fillStyle = C.card; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(2, R * .12); ctx.beginPath(); ctx.arc(0, 0, R - ctx.lineWidth / 2, 0, 7); ctx.stroke();
    ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(0, 0, R * .8, 0, 7); ctx.stroke();
    ctx.save(); ctx.scale(R * .78, R * .78); ctx.translate(0, -.08); FACE[kind](ctx); ctx.restore();
    // rank badge: circle for Red, rounded square for Blue (not colour alone)
    var bx = R * .62, by = R * .62, br = Math.max(7, R * .34), rank = o.rank0 ? 0 : KIND[kind];
    ctx.fillStyle = o.rank0 ? C.amber : col; ctx.strokeStyle = C.card; ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (side === 'r') ctx.arc(bx, by, br, 0, 7); else { var p = rr(bx - br, by - br, br * 2, br * 2, br * .35); ctx.fill(p); ctx.stroke(p); ctx.beginPath(); }
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = o.rank0 ? '#1a1a1a' : '#fff'; ctx.font = '800 ' + Math.round(br * 1.35) + 'px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(rank), bx, by + br * .06);
    if (rank === 6) { ctx.fillRect(bx - br * .35, by + br * .62, br * .7, Math.max(1.2, br * .12)); } // so a turned 6 is not read as 9
    ctx.restore();
  }

  // ---- marks ----
  function dot(ctx, x, y, s) { ctx.save(); ctx.fillStyle = C.pencil; ctx.globalAlpha = .85; ctx.beginPath(); ctx.arc(x, y, s * .13, 0, 7); ctx.fill(); ctx.restore(); }
  function capRing(ctx, x, y, s) { ctx.save(); ctx.strokeStyle = C.pencil; ctx.lineWidth = 3; ctx.setLineDash([6, 4]); ctx.beginPath(); ctx.arc(x, y, s * .48, 0, 7); ctx.stroke(); ctx.restore(); }
  function sel(ctx, x, y, s) { ctx.save(); ctx.fillStyle = 'rgba(36,84,138,.22)'; ctx.fillRect(x - s / 2, y - s / 2, s, s); ctx.strokeStyle = C.pencil; ctx.lineWidth = 3; ctx.strokeRect(x - s / 2 + 1.5, y - s / 2 + 1.5, s - 3, s - 3); ctx.restore(); }
  function last(ctx, x, y, s) {
    ctx.save(); ctx.strokeStyle = C.muted; ctx.lineWidth = 2; var a = s / 2 - 3, l = s * .22;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (k) { ctx.beginPath(); ctx.moveTo(x + k[0] * a, y + k[1] * (a - l)); ctx.lineTo(x + k[0] * a, y + k[1] * a); ctx.lineTo(x + k[0] * (a - l), y + k[1] * a); ctx.stroke(); });
    ctx.restore();
  }
  // Threat: a thick red ring with a white gap, plus a "!" tag at the top left. pulse 0-1 widens the halo.
  function threat(ctx, x, y, s, pulse) {
    ctx.save();
    var R = s * .47;
    ctx.strokeStyle = 'rgba(179,32,30,' + (0.25 + 0.25 * (pulse || 0)) + ')'; ctx.lineWidth = 6 + 6 * (pulse || 0);
    ctx.beginPath(); ctx.arc(x, y, R + 2, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
    ctx.strokeStyle = C.spot; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.stroke();
    tag(ctx, x - s * .36, y - s * .36, s, '!');
    ctx.restore();
  }
  function tag(ctx, x, y, s, t) {
    var r = Math.max(8, s * .17);
    ctx.fillStyle = C.spot; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y - r * 1.15); ctx.lineTo(x + r * 1.1, y + r * .8); ctx.lineTo(x - r * 1.1, y + r * .8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(r * 1.2) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(t, x, y + r * .22);
  }
  function arrow(ctx, a, b, s, col, dash, p) { // from a to b, drawn to share p (0-1)
    p = p == null ? 1 : p;
    var dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
    var x0 = a[0] + ux * s * .3, y0 = a[1] + uy * s * .3, x1 = a[0] + ux * (s * .3 + (L - s * .62) * p), y1 = a[1] + uy * (s * .3 + (L - s * .62) * p);
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = Math.max(3, s * .07); ctx.lineCap = 'round';
    if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]);
    var h = s * .2; ctx.beginPath(); ctx.moveTo(x1 + ux * h * .6, y1 + uy * h * .6); ctx.lineTo(x1 - uy * h * .55, y1 + ux * h * .55); ctx.lineTo(x1 + uy * h * .55, y1 - ux * h * .55); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function arc(ctx, a, b, s, p) { // dotted jump arc from a to b
    p = p == null ? 1 : p;
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    var nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if (ny > 0) { nx = -nx; ny = -ny; }
    var k = Math.abs(b[0] - a[0]) < Math.abs(b[1] - a[1]) ? s * .5 : L * .45, cx = mx + nx * k, cy = my + ny * k; // up-down jumps stay over the pool
    ctx.save(); ctx.strokeStyle = C.pencil; ctx.lineWidth = 3; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a[0], a[1]);
    var n = 24, i; for (i = 1; i <= n * p; i++) { var t = i / n; ctx.lineTo((1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * cx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * cy + t * t * b[1]); }
    ctx.stroke(); ctx.restore();
    return function (t) { return [(1 - t) * (1 - t) * a[0] + 2 * t * (1 - t) * cx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * t * (1 - t) * cy + t * t * b[1]]; };
  }
  function cross(ctx, x, y, s) { ctx.save(); ctx.strokeStyle = C.spot; ctx.lineWidth = 4; ctx.lineCap = 'round'; var k = s * .16; ctx.beginPath(); ctx.moveTo(x - k, y - k); ctx.lineTo(x + k, y + k); ctx.moveTo(x + k, y - k); ctx.lineTo(x - k, y + k); ctx.stroke(); ctx.restore(); }
  function denDanger(ctx, x, y, s, p) { ctx.save(); ctx.strokeStyle = C.spot; ctx.lineWidth = 3 + 3 * (p || 0); ctx.setLineDash([7, 4]); ctx.strokeRect(x - s / 2 + 3, y - s / 2 + 3, s - 6, s - 6); ctx.restore(); tag(ctx, x - s * .3, y - s * .3, s, '!'); }

  function fit(cv, w, h) {
    var d = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px';
    var g = cv.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); return g;
  }
  return { C: C, KIND: KIND, NAME: NAME, START: START, isWater: isWater, trapOf: trapOf, denOf: denOf, G: G, xy: xy, board: board, trap: trap,
    piece: piece, dot: dot, capRing: capRing, sel: sel, last: last, threat: threat, tag: tag, arrow: arrow, arc: arc, cross: cross, denDanger: denDanger, fit: fit };
})();
