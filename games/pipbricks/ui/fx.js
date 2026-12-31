// Pip Bricks effects: shards when a brick breaks, rings, a word when a power-up lands, a red edge when a ball is
// lost, confetti on a clear. Motion only; it reads the world's fx events and never changes the rules.
// Off with the app's Effects switch or reduced motion (calm): then nothing extra is drawn.
(function (root) {
  'use strict';
  var F = {};
  var seen = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  var bits = [];      // shards and confetti: { x, y, vx, vy, t, life, c, r, rot, vr, kind }
  var shake = { t: 0, a: 0 };
  var MAX_BITS = 70;
  var A = function () { return root.PipBricksArt; };

  function isNew(f) { if (!seen || seen.has(f)) return false; seen.add(f); return true; }
  function add(b) { bits.push(b); if (bits.length > MAX_BITS) bits.shift(); }
  F.reset = function () { bits = []; shake.t = 0; };

  // Read new events once: spawn bits and shakes. calm: skip motion.
  F.take = function (s, calm) {
    s.fx.forEach(function (f) {
      if (!isNew(f) || calm) return;
      var c = f.c != null ? A().COLS[f.c % 6].f : '#fff';
      if (f.type === 'break') {
        for (var i = 0; i < 7; i++) {
          var a = Math.PI * 2 * i / 7 + i, sp = 40 + (i * 37 % 60);
          add({ x: f.x + (i - 3) * 3, y: f.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, t: 0.6, life: 0.6, c: c, r: 2.4, rot: i, vr: 8 - i * 2, kind: 'shard' });
        }
      } else if (f.type === 'lost') { shake.t = 0.25; shake.a = 3; }
      else if (f.type === 'win') {
        for (var j = 0; j < 36; j++) {
          var cc = A().COLS[j % 6].f;
          add({ x: 160 + (j - 18) * 6, y: 200, vx: (j % 7 - 3) * 34, vy: -120 - (j * 29 % 90), t: 1.6, life: 1.6, c: cc, r: 2.6, rot: j, vr: 6, kind: 'shard' });
        }
      } else if (f.type === 'rise') { shake.t = 0.12; shake.a = 1.2; }
    });
  };

  // Advance bits (seconds). Returns true while something still moves.
  F.step = function (dt) {
    for (var i = bits.length - 1; i >= 0; i--) {
      var b = bits[i];
      b.t -= dt; if (b.t <= 0) { bits.splice(i, 1); continue; }
      b.vy += 300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.vr * dt;
    }
    if (shake.t > 0) shake.t = Math.max(0, shake.t - dt);
    return bits.length > 0 || shake.t > 0;
  };
  // Shake offset in board units for this frame.
  F.offset = function (T) {
    if (shake.t <= 0) return [0, 0];
    var k = shake.t / 0.25 * shake.a;
    return [Math.sin(T * 91) * k, Math.cos(T * 77) * k * 0.6];
  };

  // Draw bits and the event marks (rings, words, red edge). g in board units.
  F.draw = function (g, s, calm) {
    if (!calm) bits.forEach(function (b) {
      var p = b.t / b.life;
      g.save(); g.globalAlpha = Math.min(1, p * 2); g.translate(b.x, b.y); g.rotate(b.rot);
      g.fillStyle = b.c; g.strokeStyle = '#3b3542'; g.lineWidth = 0.6;
      g.fillRect(-b.r, -b.r * 0.7, b.r * 2, b.r * 1.4); g.strokeRect(-b.r, -b.r * 0.7, b.r * 2, b.r * 1.4);
      g.restore();
    });
    s.fx.forEach(function (f) {
      var p = 1 - f.t / f.life;   // 0 -> 1 over its life
      var rise = Math.min(1, p / 0.12), env = rise * rise * (3 - 2 * rise) * (1 - p);
      g.save();
      if (f.type === 'hit' && !calm) {
        g.strokeStyle = 'rgba(59,53,66,' + (0.5 * env).toFixed(3) + ')'; g.lineWidth = 1.2;
        g.beginPath(); g.arc(f.x, f.y, 6 + 10 * p, 0, 7); g.stroke();
      } else if (f.type === 'pad' && !calm) {
        g.fillStyle = 'rgba(201,138,75,' + (0.45 * env).toFixed(3) + ')';
        g.beginPath(); g.ellipse(f.x, f.y + 2, 4 + 14 * p, 2 + 2 * p, 0, 0, 7); g.fill();
      } else if (f.type === 'power') {
        var P = A().POWER[f.k];
        g.globalAlpha = calm ? 1 : Math.min(1, env * 1.6);
        g.font = '700 13px system-ui, sans-serif'; g.textAlign = 'center';
        g.lineWidth = 3; g.strokeStyle = '#fff'; g.fillStyle = '#3b3542';
        var y = f.y - 18 - (calm ? 10 : 26 * p);
        g.strokeText(P.label + '!', f.x, y); g.fillText(P.label + '!', f.x, y);
      } else if (f.type === 'lost') {
        g.globalAlpha = calm ? 0.5 : env;
        var gr = g.createLinearGradient(0, 480, 0, 380);
        gr.addColorStop(0, 'rgba(216,67,79,0.45)'); gr.addColorStop(1, 'rgba(216,67,79,0)');
        g.fillStyle = gr; g.fillRect(0, 380, 320, 100);
      } else if (f.type === 'clink' && !calm) {
        g.strokeStyle = 'rgba(124,130,141,' + env.toFixed(3) + ')'; g.lineWidth = 1;
        for (var i = 0; i < 4; i++) { var a = i * 1.57 + 0.6; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4); g.lineTo(f.x + Math.cos(a) * (6 + 6 * p), f.y + Math.sin(a) * (6 + 6 * p)); g.stroke(); }
      }
      g.restore();
    });
  };
  F.count = function () { return bits.length; };

  if (typeof module !== 'undefined' && module.exports) module.exports = F;
  else root.PipBricksFx = F;
})(typeof window !== 'undefined' ? window : globalThis);
