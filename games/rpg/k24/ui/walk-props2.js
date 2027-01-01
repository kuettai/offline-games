// Pip Knights24 walk maps: the k24 props the mock did not have (ink tiles, art A). Camp fire, the boss mark, windmills,
// bee skeps, gears, tallow vats, cave crystals, iron cages, braziers, timber props and the lever looks (valve, winch,
// cracked wall). Each adds to K24UI.WP.K and draws at its tile; st is the view state ({ opened, flags, fought }).
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  var WT = K24UI.WT, WP = K24UI.WP, K = WP.K, T = WT.T, line = WT.line, rr = WT.rr, shadow = WT.shadow;
  function fs(g, f, w) { g.fillStyle = f; g.fill(); line(g, w || 2); g.stroke(); }
  function flame(g, cx, cy, s, time) {
    var f = Math.sin((time || 0) * 0.008 + cx) * 0.5 + 0.5;
    g.beginPath(); g.moveTo(cx - 6 * s, cy); g.quadraticCurveTo(cx - 5 * s, cy - 10 * s - f * 3, cx, cy - 16 * s - f * 3); g.quadraticCurveTo(cx + 5 * s, cy - 10 * s, cx + 6 * s, cy); g.closePath(); fs(g, '#f0a040', 1.4);
    g.beginPath(); g.moveTo(cx - 3 * s, cy); g.quadraticCurveTo(cx, cy - 9 * s, cx + 3 * s, cy); g.closePath(); g.fillStyle = '#ffd873'; g.fill();
  }
  // camp: a ring of stones, logs and a fire; grey ash while it is used (st.flags.campLow)
  K.camp = function (g, th, p, time, st) {
    var cx = p.x * T + 16, by = p.y * T + 26, low = st && st.flags.campLow;
    shadow(g, cx, by + 2, 15);
    for (var i = 0; i < 7; i++) { var a = i * 0.9; g.beginPath(); g.ellipse(cx + Math.cos(a) * 12, by - 4 + Math.sin(a) * 5, 4, 3, 0, 0, 7); fs(g, th.rock || '#b7ab97', 1.2); }
    g.strokeStyle = '#6e4a2c'; g.lineWidth = 4; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 9, by - 2); g.lineTo(cx + 8, by - 8); g.moveTo(cx + 9, by - 2); g.lineTo(cx - 8, by - 8); g.stroke();
    if (low) { g.fillStyle = '#8a8078'; g.beginPath(); g.ellipse(cx, by - 6, 6, 3, 0, 0, 7); g.fill(); }
    else flame(g, cx, by - 5, 1, time);
  };
  // the boss: a big crowned foe mark; a green tick once beaten (st.flags.bossDone)
  K.boss = function (g, th, p, time, st) {
    var cx = p.x * T + 16, cy = p.y * T + 14, done = st && st.flags.bossDone, pulse = done ? 0 : (Math.sin((time || 0) * 0.004) + 1) * 0.5;
    shadow(g, cx, p.y * T + 30, 16);
    g.beginPath(); g.arc(cx, cy, 15 + pulse * 1.5, 0, 7); fs(g, done ? '#efe6d2' : '#fffcf4');
    g.strokeStyle = done ? '#8a7a68' : '#b8392c'; g.lineWidth = 3.2; g.beginPath(); g.arc(cx, cy, 19 + pulse * 2, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(cx - 9, cy + 5); g.lineTo(cx - 9, cy - 5); g.lineTo(cx - 4.5, cy); g.lineTo(cx, cy - 8); g.lineTo(cx + 4.5, cy); g.lineTo(cx + 9, cy - 5); g.lineTo(cx + 9, cy + 5); g.closePath(); fs(g, done ? '#c9bda4' : '#d8a43a', 1.8);
    if (done) { g.strokeStyle = '#5f8a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx + 8, cy - 14); g.lineTo(cx + 12, cy - 10); g.lineTo(cx + 19, cy - 19); g.stroke(); }
  };
  // a windmill: w x h tiles, the body at the bottom middle, four sails that turn (still under calm)
  K.mill = function (g, th, p, time) {
    var x = p.x * T, y = p.y * T, w = (p.w || 3) * T, hh = (p.h || 4) * T, cx = x + w / 2, by = y + hh - 2;
    shadow(g, cx, by, w * 0.4);
    g.beginPath(); g.moveTo(cx - 20, by); g.lineTo(cx - 13, by - hh * 0.62); g.lineTo(cx + 13, by - hh * 0.62); g.lineTo(cx + 20, by); g.closePath(); fs(g, th.houseWall || '#fffdf2');
    g.beginPath(); g.moveTo(cx - 16, by - hh * 0.62); g.lineTo(cx, by - hh * 0.8); g.lineTo(cx + 16, by - hh * 0.62); g.closePath(); fs(g, th.roof[0]);
    g.beginPath(); g.rect(cx - 6, by - 18, 12, 18); fs(g, '#7a4a2c');
    var a = (time || 0) * 0.0009 + p.x, hy = by - hh * 0.68;
    for (var i = 0; i < 4; i++) {
      var b = a + i * Math.PI / 2; g.save(); g.translate(cx, hy); g.rotate(b);
      g.beginPath(); g.rect(-3, -hh * 0.46, 7, hh * 0.42); fs(g, p.sails || '#fffcf4', 1.6);
      g.strokeStyle = 'rgba(59,38,23,.35)'; g.lineWidth = 1; g.beginPath(); for (var k = 1; k < 5; k++) { g.moveTo(-3, -hh * 0.46 + k * hh * 0.084); g.lineTo(4, -hh * 0.46 + k * hh * 0.084); } g.stroke();
      g.restore();
    }
    g.beginPath(); g.arc(cx, hy, 4, 0, 7); fs(g, '#5a3a22', 1.4);
  };
  // a bee skep: a straw dome with rings; a few bees drift round it
  K.hive = function (g, th, p, time) {
    var cx = p.x * T + 16, by = p.y * T + 28;
    shadow(g, cx, by, 11);
    g.beginPath(); g.moveTo(cx - 12, by); g.quadraticCurveTo(cx - 13, by - 24, cx, by - 25); g.quadraticCurveTo(cx + 13, by - 24, cx + 12, by); g.closePath(); fs(g, '#e9c15a');
    g.strokeStyle = 'rgba(143,88,6,.6)'; g.lineWidth = 1.4; g.beginPath(); for (var k = 1; k < 5; k++) { var yy = by - k * 5; g.moveTo(cx - 12 + k * 0.6, yy); g.lineTo(cx + 12 - k * 0.6, yy); } g.stroke();
    g.fillStyle = '#3b2617'; g.beginPath(); g.ellipse(cx, by - 4, 3, 2.4, 0, 0, 7); g.fill();
    for (var b = 0; b < 2; b++) { var t = (time || 0) * 0.002 + b * 3 + p.x; g.fillStyle = '#f0c24a'; g.beginPath(); g.arc(cx + Math.cos(t) * 14, by - 18 + Math.sin(t * 1.3) * 6, 2, 0, 7); g.fill(); }
  };
  // a mill gear half in the floor
  K.gear = function (g, th, p, time) {
    var cx = p.x * T + 16, cy = p.y * T + 16, a = (time || 0) * 0.0012;
    shadow(g, cx, cy + 12, 12);
    g.save(); g.translate(cx, cy); g.rotate(a); g.beginPath();
    for (var i = 0; i < 16; i++) { var r = i % 2 ? 9 : 13, b = i * Math.PI / 8; g.lineTo(Math.cos(b) * r, Math.sin(b) * r); }
    g.closePath(); fs(g, '#8a7a62'); g.beginPath(); g.arc(0, 0, 3.5, 0, 7); fs(g, '#5a3a22', 1.4); g.restore();
  };
  // a tallow vat with a candle rack (Under-Market)
  K.vat = function (g, th, p) {
    var cx = p.x * T + 16, by = p.y * T + 28;
    shadow(g, cx, by, 13);
    g.beginPath(); g.rect(cx - 12, by - 18, 24, 18); fs(g, '#8a6a44'); g.beginPath(); g.ellipse(cx, by - 18, 12, 4, 0, 0, 7); fs(g, '#f6ead0', 1.6);
    g.fillStyle = '#5a3a22'; g.fillRect(cx - 12, by - 11, 24, 2.5);
  };
  // a cave crystal cluster with a cold glow
  K.crystal = function (g, th, p, time) {
    var cx = p.x * T + 16, by = p.y * T + 28, gl = (Math.sin((time || 0) * 0.003 + p.y) + 1) / 2, c = th.crystal || '#7ab8c8';
    g.fillStyle = 'rgba(122,184,200,' + (0.15 + gl * 0.15) + ')'; g.beginPath(); g.arc(cx, by - 10, 15, 0, 7); g.fill();
    [[-7, 0, 13, -0.2], [1, -1, 22, 0], [8, 1, 12, 0.25]].forEach(function (q) { g.save(); g.translate(cx + q[0], by); g.rotate(q[3]); g.beginPath(); g.moveTo(-4, 0); g.lineTo(-3, -q[2] + 4); g.lineTo(0, -q[2]); g.lineTo(3, -q[2] + 4); g.lineTo(4, 0); g.closePath(); fs(g, c, 1.5); g.restore(); });
  };
  // an iron cage (Gallow Keep)
  K.cage = function (g, th, p) {
    var cx = p.x * T + 16, by = p.y * T + 29;
    shadow(g, cx, by, 11);
    g.beginPath(); g.rect(cx - 10, by - 26, 20, 26); g.fillStyle = 'rgba(40,30,40,.18)'; g.fill();
    line(g, 2); g.beginPath(); for (var i = 0; i <= 4; i++) { g.moveTo(cx - 10 + i * 5, by); g.lineTo(cx - 10 + i * 5, by - 26); } g.moveTo(cx - 12, by - 26); g.lineTo(cx + 12, by - 26); g.moveTo(cx - 12, by); g.lineTo(cx + 12, by); g.stroke();
    g.beginPath(); g.moveTo(cx, by - 26); g.lineTo(cx, by - 34); g.stroke();
  };
  // a brazier on three legs (siege walls, the causeway camp)
  K.brazier = function (g, th, p, time) {
    var cx = p.x * T + 16, by = p.y * T + 29;
    shadow(g, cx, by, 9);
    line(g, 2.4); g.beginPath(); g.moveTo(cx - 7, by); g.lineTo(cx - 3, by - 12); g.moveTo(cx + 7, by); g.lineTo(cx + 3, by - 12); g.moveTo(cx, by); g.lineTo(cx, by - 12); g.stroke();
    g.beginPath(); g.moveTo(cx - 10, by - 18); g.lineTo(cx + 10, by - 18); g.lineTo(cx + 6, by - 11); g.lineTo(cx - 6, by - 11); g.closePath(); fs(g, '#5a4d40');
    flame(g, cx, by - 18, 0.8, time);
  };
  // a timber prop holding up the roof (mines, the mine road)
  K.pillar = function (g, th, p) {
    var cx = p.x * T + 16, by = p.y * T + 30;
    shadow(g, cx, by, 9);
    g.beginPath(); g.rect(cx - 4, by - 40, 8, 40); fs(g, '#8a6a44'); g.beginPath(); g.rect(cx - 12, by - 44, 24, 6); fs(g, '#7a5a3a');
    g.strokeStyle = 'rgba(59,38,23,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx, by - 38); g.lineTo(cx, by - 4); g.stroke();
  };
  // lever looks: a wheel valve, a rope winch, a cracked wall to search (st.flags[p.flag] = done)
  K.lever_valve = function (g, th, p, time, st) {
    var cx = p.x * T + 16, by = p.y * T + 28, on = st && st.flags[p.flag];
    shadow(g, cx, by, 9); g.beginPath(); g.rect(cx - 3, by - 14, 6, 14); fs(g, '#6f7780');
    g.save(); g.translate(cx, by - 18); g.rotate(on ? 0.8 : 0); g.beginPath(); g.arc(0, 0, 9, 0, 7); g.lineWidth = 3; g.strokeStyle = on ? '#5f8a3a' : '#b8392c'; g.stroke();
    line(g, 2); g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.moveTo(0, -9); g.lineTo(0, 9); g.stroke(); g.restore();
  };
  K.lever_winch = function (g, th, p, time, st) {
    var cx = p.x * T + 16, by = p.y * T + 28, on = st && st.flags[p.flag];
    shadow(g, cx, by, 12); line(g, 2.4); g.beginPath(); g.moveTo(cx - 10, by); g.lineTo(cx - 10, by - 18); g.moveTo(cx + 10, by); g.lineTo(cx + 10, by - 18); g.stroke();
    g.beginPath(); g.ellipse(cx, by - 14, 8, 6, 0, 0, 7); fs(g, on ? '#c39561' : '#8a6a44'); g.beginPath(); g.moveTo(cx + 10, by - 14); g.lineTo(cx + 15, by - (on ? 20 : 8)); g.stroke();
  };
  K.lever_crackwall = function (g, th, p, time, st) {
    var px = p.x * T, py = p.y * T, on = st && st.flags[p.flag];
    g.beginPath(); g.rect(px + 3, py + 2, T - 6, T - 4); fs(g, th.wall || '#8d9684', 1.6);
    g.strokeStyle = on ? 'rgba(30,20,12,.7)' : '#2f2520'; g.lineWidth = on ? 6 : 1.8; g.beginPath(); g.moveTo(px + 10, py + 6); g.lineTo(px + 16, py + 14); g.lineTo(px + 13, py + 22); g.lineTo(px + 20, py + 28); g.stroke();
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
