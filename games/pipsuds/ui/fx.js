// Pip Suds effects: a pop (ring + droplets), dropped bubbles falling, a score float, a banner and a small shake
// when the sponge bar comes down. Drawing only: the rules push nothing here; ui/play.js adds events after a shot.
// Off with the Effects switch and under reduced motion (then only the board changes).
(function (root) {
  'use strict';
  var A = root.SudsArt;
  var F = { list: [], shakeT: 0, MAX: 90 };
  function rnd(i) { var x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
  var seq = 0;
  F.clear = function () { F.list.length = 0; F.shakeT = 0; };
  F.add = function (type, o) {
    o.type = type; o.t = 0; o.id = seq++;
    o.life = o.life || { pop: 0.42, fall: 1.4, float: 0.9, banner: 1.4, ring: 0.5 }[type] || 0.5;
    if (type === 'fall') { o.vx = o.vx == null ? (rnd(o.id) - 0.5) * 3 : o.vx; o.vy = -2 - rnd(o.id + 1) * 3; }
    F.list.push(o);
    if (F.list.length > F.MAX) F.list.shift();
  };
  F.shake = function () { F.shakeT = 0.18; };
  F.offset = function () {
    if (F.shakeT <= 0) return [0, 0];
    var k = F.shakeT / 0.18 * 2.5;
    return [Math.sin(F.shakeT * 90) * k, Math.cos(F.shakeT * 70) * k * 0.6];
  };
  // dt in seconds. g: board units per second squared for falls. Returns true while anything moves.
  F.step = function (dt) {
    F.shakeT = Math.max(0, F.shakeT - dt);
    for (var i = F.list.length - 1; i >= 0; i--) {
      var f = F.list[i];
      f.t += dt;
      if (f.type === 'fall') { f.vy += 40 * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
      if (f.t >= f.life) F.list.splice(i, 1);
    }
    return F.list.length > 0 || F.shakeT > 0;
  };
  function ease(p) { return 1 - Math.pow(1 - p, 3); }
  // Draw with u = px per board unit, spr = bubble sprites at radius u.
  F.draw = function (g, spr, u, w, h) {
    F.list.forEach(function (f) {
      var p = Math.min(1, f.t / f.life), x = f.x * u, y = f.y * u;
      g.save();
      if (f.type === 'pop') {
        var e = ease(p);
        g.globalAlpha = 1 - p;
        g.strokeStyle = A.COLS[f.col]; g.lineWidth = Math.max(1.5, u * 0.22 * (1 - p));
        g.beginPath(); g.arc(x, y, u * (0.7 + e * 0.8), 0, 7); g.stroke();
        g.fillStyle = A.COLS[f.col];
        for (var k = 0; k < 6; k++) {
          var a = k * Math.PI / 3 + rnd(f.id + k) * 0.8, d = u * (0.6 + e * 1.4);
          g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, u * 0.16 * (1 - p * 0.7), 0, 7); g.fill();
        }
        if (p < 0.25) { g.globalAlpha = 1 - p * 4; A.blit(g, spr, f.col, x, y, 1 + p * 1.2); }
      } else if (f.type === 'fall') {
        g.globalAlpha = p > 0.75 ? (1 - p) * 4 : 1;
        if (y < h + u * 2) A.blit(g, spr, f.col, x, y, 1);
      } else if (f.type === 'float') {
        g.globalAlpha = p < 0.7 ? 1 : (1 - p) / 0.3;
        g.font = '700 ' + Math.max(12, Math.round(u * 0.95)) + 'px system-ui, sans-serif';
        g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = f.big ? '#c77700' : '#24353d';
        var yy = y - ease(p) * u * 1.6;
        g.strokeText(f.text, x, yy); g.fillText(f.text, x, yy);
      } else if (f.type === 'banner') {
        var inP = Math.min(1, p / 0.18), outP = p > 0.8 ? (p - 0.8) / 0.2 : 0;
        g.globalAlpha = 1 - outP;
        var by = h * 0.42 + (1 - ease(inP)) * u * 2;
        g.font = '800 ' + Math.max(16, Math.round(u * 1.5)) + 'px system-ui, sans-serif';
        g.textAlign = 'center'; g.lineWidth = 5; g.strokeStyle = '#fff'; g.fillStyle = f.col || '#2f7fc1';
        g.strokeText(f.text, w / 2, by); g.fillText(f.text, w / 2, by);
      } else if (f.type === 'ring') {
        g.globalAlpha = (1 - p) * 0.8; g.strokeStyle = '#2f7fc1'; g.lineWidth = 2;
        g.beginPath(); g.arc(x, y, u * (1 + ease(p)), 0, 7); g.stroke();
      }
      g.restore();
    });
  };
  root.SudsFx = F;
})(typeof window !== 'undefined' ? window : globalThis);
