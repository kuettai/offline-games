// Home festival dress art (skins plan step 11; js/menu/fest-season.js shows it). Drawings only, made in code: no image files.
//   OGDressArt.garland(id, w, dark) -> '<svg ...>' a string that hangs under the top bar, w px wide, 22 px tall.
//   OGDressArt.sky(id) -> { n, init(p, i, w, h), step(p, dt, w, h), draw(g, p, P) } the few things in the sky canvas.
//   OGDressArt.pal(id, dark) -> colours { s: string, a, b, c, p: sky }.
(function (root) {
  'use strict';
  var PAL = {
    kite:    [{ s: '#6f6a60', a: '#d9534f', b: '#3f8fd0', c: '#e9a521', p: '#3f8fd0' }, { s: '#a9a49a', a: '#ec6f6a', b: '#5ea9e6', c: '#f2b94a', p: '#7dbbec' }],
    rain:    [{ s: '#66788a', a: '#4f7fa8', b: '#7fb2d9', c: '#e9a521', p: '#5c8fb8' }, { s: '#9aa9b6', a: '#6f9ecb', b: '#a2cbea', c: '#f2b94a', p: '#9cc3e3' }],
    lantern: [{ s: '#7a5a3a', a: '#e0793a', b: '#e9a521', c: '#b8322a', p: '#e58a2e' }, { s: '#b09070', a: '#f08f50', b: '#f2b94a', c: '#e0584d', p: '#f5b04a' }],
    snow:    [{ s: '#7f96a3', a: '#4f9cc0', b: '#8cc4dc', c: '#3a7898', p: '#86b2c8' }, { s: '#9fb4c0', a: '#8cc9e4', b: '#d6eef8', c: '#5aa7c9', p: '#eaf6fb' }],
    cny:     [{ s: '#8a2a1f', a: '#c62828', b: '#d9a12a', c: '#e98aa0', p: '#e07f98' }, { s: '#c0695c', a: '#e04848', b: '#f0c24e', c: '#f4a9b8', p: '#f4a9b8' }]
  };
  function pal(id, dark) { return (PAL[id] || PAL.kite)[dark ? 1 : 0]; }
  function f(n) { return Math.round(n * 10) / 10; }
  // One hanging piece at the pin (0, 0), at most 13 px tall; k picks the colour / the other shape.
  var HANG = {
    kite: function (P, k) { var c = [P.a, P.b, P.c][k % 3];
      return '<path d="M0 0v2" stroke="' + P.s + '" stroke-width=".7"/><path d="M0 2L3.2 5.8 0 10-3.2 5.8Z" fill="' + c + '" stroke="' + P.s + '" stroke-width=".5"/>' +
        '<path d="M-3.2 5.8H3.2M0 2V10" stroke="#fff" stroke-opacity=".6" stroke-width=".5"/><path d="M0 10q1.6 .8 0 1.6q-1.6 .8 0 1.4" fill="none" stroke="' + c + '" stroke-width=".8"/>'; },
    rain: function (P, k) {
      if (k % 2) return '<path d="M0 0v1.4" stroke="' + P.s + '" stroke-width=".7"/><path d="M-5 5.6A5 4.4 0 0 1 5 5.6q-1.25-.9-2.5 0-1.25-.9-2.5 0-1.25-.9-2.5 0-1.25-.9-2.5 0Z" fill="' + P.c + '"/><path d="M0 5.4v4.6q0 1.8-1.6 1.4" fill="none" stroke="' + P.s + '" stroke-width=".8"/>';
      return '<path d="M0 0v1.6" stroke="' + P.s + '" stroke-width=".7"/><path d="M0 1.6C2.4 5 3.4 7 3.4 8.6A3.4 3.4 0 0 1-3.4 8.6C-3.4 7-2.4 5 0 1.6Z" fill="' + (k % 4 ? P.b : P.a) + '"/><path d="M-1.4 7.6a1.6 1.6 0 0 0 .9 2" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".6"/>'; },
    lantern: function (P, k) { var c = k % 2 ? P.b : P.a;
      return '<path d="M0 0v2.2M0 12.2v.8" stroke="' + P.s + '" stroke-width=".7"/><rect x="-1.9" y="2.2" width="3.8" height="1.2" rx=".4" fill="' + P.c + '"/><ellipse cy="7.6" rx="4.6" ry="4.3" fill="' + c + '"/>' +
        '<ellipse cy="7.6" rx="2" ry="4.3" fill="none" stroke="#000" stroke-opacity=".16" stroke-width=".5"/><rect x="-1.9" y="11.6" width="3.8" height="1.1" rx=".4" fill="' + P.c + '"/><path d="M0 12.7v.3" stroke="' + P.c + '"/>'; },
    snow: function (P, k) {
      if (k % 2) return '<path d="M-1.8 0H1.8L0 9.5Z" fill="' + P.b + '" stroke="' + P.c + '" stroke-width=".4"/>';
      var arm = '', r = 4.4;
      for (var i = 0; i < 3; i++) { var t = i * Math.PI / 3, x = f(Math.cos(t) * r), y = f(Math.sin(t) * r); arm += 'M' + (-x) + ' ' + f(7 - y) + 'L' + x + ' ' + f(7 + y); }
      return '<path d="M0 0v2.6" stroke="' + P.s + '" stroke-width=".7"/><path d="' + arm + '" stroke="' + P.a + '" stroke-width="1.1" stroke-linecap="round"/><circle cy="7" r="1.1" fill="' + P.c + '"/>'; },
    cny: function (P, k) {
      if (k % 2) return '<path d="M0 0v2.4" stroke="' + P.s + '" stroke-width=".7"/><circle cy="6" r="3.6" fill="' + P.b + '" stroke="' + P.s + '" stroke-width=".5"/><rect x="-.9" y="5.1" width="1.8" height="1.8" fill="' + P.s + '"/>';
      return '<path d="M0 0v2" stroke="' + P.s + '" stroke-width=".7"/><rect x="-2" y="2" width="4" height="1.2" rx=".3" fill="' + P.b + '"/><ellipse cy="6.9" rx="5" ry="4" fill="' + P.a + '"/>' +
        '<ellipse cy="6.9" rx="2.3" ry="4" fill="none" stroke="' + P.b + '" stroke-width=".5"/><rect x="-2" y="10.6" width="4" height="1.1" rx=".3" fill="' + P.b + '"/><path d="M0 11.7v1.3" stroke="' + P.b + '" stroke-width=".9"/>'; }
  };
  // The string: swags about 170 px wide between pins at y 1, dipping to y 5; 3 pieces on each swag.
  function garland(id, w, dark) {
    var P = pal(id, dark), hang = HANG[id] || HANG.kite, n = Math.max(2, Math.round(w / 170)), sw = w / n, d = 'M0 1', g = '', k = 0;
    for (var i = 0; i < n; i++) {
      var x0 = sw * i;
      d += 'Q' + f(x0 + sw / 2) + ' 9 ' + f(x0 + sw) + ' 1';
      [0.2, 0.5, 0.8].forEach(function (t) { g += '<g transform="translate(' + f(x0 + sw * t) + ' ' + f(1 + 16 * t * (1 - t)) + ')"><g class="fd-s"><g transform="scale(1.25)">' + hang(P, k++) + '</g></g></g>'; });
    }
    return '<svg class="fd-art" width="' + f(w) + '" height="22" viewBox="0 0 ' + f(w) + ' 22" aria-hidden="true" focusable="false"><path d="' + d + '" fill="none" stroke="' + P.s + '" stroke-width=".8"/>' + g + '</svg>';
  }

  // ---- The sky: a few slow things behind Home's cards (a canvas, js/menu/dress-ui.js runs it).
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function fade(p, h) { return Math.max(0, 1 - p.y / h); }   // strongest at the top, gone at the bottom of the sky
  function fall(vy, drift) {
    return function (p, dt, w, h) { p.y += p.v * dt; p.ph += dt * 0.9; p.x += Math.sin(p.ph) * drift * dt; if (p.y > h + 6) { p.y = -6; p.x = rnd(p.i + (p.k = (p.k || 0) + 1) * 17) * w; } };
  }
  function base(p, i, w, h, v0, v1) { p.i = i; p.x = rnd(i) * w; p.y = rnd(i + 50) * h; p.r = rnd(i + 9); p.v = v0 + rnd(i + 3) * (v1 - v0); p.ph = rnd(i + 7) * 6.28; }
  function kiteAt(g, x, y, c, s, tilt) {
    g.save(); g.translate(x, y); g.rotate(tilt);
    g.fillStyle = c; g.beginPath(); g.moveTo(0, -5); g.lineTo(3.6, 0); g.lineTo(0, 6); g.lineTo(-3.6, 0); g.closePath(); g.fill();
    g.strokeStyle = s; g.lineWidth = 0.7; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(3, 9, 0, 12); g.quadraticCurveTo(-3, 15, 0, 18); g.stroke(); g.restore();
  }
  var SKY = {
    snow: { n: 16, init: function (p, i, w, h) { base(p, i, w, h, 9, 21); }, step: fall(0, 6),
      draw: function (g, p, P, h) { g.globalAlpha = 0.85 * fade(p, h); g.fillStyle = P.p; g.beginPath(); g.arc(p.x, p.y, 1.2 + p.r * 1.6, 0, 6.283); g.fill(); } },
    rain: { n: 18, init: function (p, i, w, h) { base(p, i, w, h, 110, 150); }, step: fall(0, 0),
      draw: function (g, p, P, h) { g.globalAlpha = 0.5 * fade(p, h); g.strokeStyle = P.p; g.lineWidth = 1.1; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - 2, p.y + 7); g.stroke(); } },
    kite: { n: 3,
      init: function (p, i, w, h) { p.i = i; p.x = w * (0.18 + 0.33 * i) ; p.y = 26 + 44 * i; p.v = 7 + rnd(i) * 6; p.ph = rnd(i + 5) * 6.28; },
      step: function (p, dt, w) { p.x += p.v * dt; p.ph += dt * 1.3; if (p.x > w + 24) p.x = -24; },
      draw: function (g, p, P, h) { g.globalAlpha = 0.6 * fade(p, h); kiteAt(g, p.x, p.y + Math.sin(p.ph) * 3, [P.a, P.b, P.c][p.i % 3], P.s, Math.sin(p.ph) * 0.18); } },
    lantern: { n: 9,
      init: function (p, i, w, h) { base(p, i, w, h, -10, -5); },
      step: function (p, dt, w, h) { p.y += p.v * dt; p.ph += dt * 0.7; p.x += Math.sin(p.ph) * 4 * dt; if (p.y < -10) { p.y = h + 10; p.x = rnd(p.i + (p.k = (p.k || 0) + 1) * 13) * w; } },
      draw: function (g, p, P, h) { var a = fade(p, h); g.fillStyle = P.p; g.globalAlpha = 0.16 * a; g.beginPath(); g.arc(p.x, p.y, 7, 0, 6.283); g.fill();
        g.globalAlpha = 0.75 * a; g.beginPath(); g.moveTo(p.x - 2.2, p.y - 3); g.lineTo(p.x + 2.2, p.y - 3); g.lineTo(p.x + 1.6, p.y + 3); g.lineTo(p.x - 1.6, p.y + 3); g.closePath(); g.fill(); } },
    cny: { n: 12, init: function (p, i, w, h) { base(p, i, w, h, 8, 16); }, step: fall(0, 8),
      draw: function (g, p, P, h) { var a = fade(p, h);
        if (p.i % 3 === 2) { g.globalAlpha = a * (0.35 + 0.45 * Math.abs(Math.sin(p.ph * 2))); g.fillStyle = pal('cny', P === PAL.cny[1]).b; g.beginPath();
          g.moveTo(p.x, p.y - 3.4); g.lineTo(p.x + 0.9, p.y - 0.9); g.lineTo(p.x + 3.4, p.y); g.lineTo(p.x + 0.9, p.y + 0.9); g.lineTo(p.x, p.y + 3.4); g.lineTo(p.x - 0.9, p.y + 0.9); g.lineTo(p.x - 3.4, p.y); g.lineTo(p.x - 0.9, p.y - 0.9); g.closePath(); g.fill(); return; }
        g.globalAlpha = 0.8 * a; g.fillStyle = P.p; g.save(); g.translate(p.x, p.y); g.rotate(p.ph); g.beginPath(); g.ellipse(0, 0, 2.6, 1.5, 0, 0, 6.283); g.fill(); g.restore(); } }
  };
  root.OGDressArt = { garland: garland, sky: function (id) { return SKY[id] || null; }, pal: pal, rnd: rnd };
})(typeof window !== 'undefined' ? window : globalThis);
