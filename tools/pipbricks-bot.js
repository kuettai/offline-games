// Pip Bricks human-like bot (dev-only, not shipped: tools/pipbricks-sim.js and the tests). It plays like a casual human:
// it reacts late (0.12-0.24 s), moves the bat at a finger's speed, misjudges where the ball lands, sometimes
// looks away, and only folds the path at the side walls. It never plans around the bricks it will hit next.
(function (root) {
  'use strict';
  var E = root.PipBricks || (typeof require === 'function' ? require('../games/pipbricks/logic/engine.js') : null);

  // Where a ball crosses y = yLine, folding at the side walls (null if it rises).
  function landX(b, yLine) {
    if (b.vy <= 0) return null;
    var t = (yLine - b.y) / b.vy, x = b.x + b.vx * t, r = b.r, lo = r, hi = E.W - r, span = hi - lo;
    var u = (x - lo) % (2 * span); if (u < 0) u += 2 * span;
    return lo + (u > span ? 2 * span - u : u);
  }
  // skill 0..1: 0.5 is a first-time player, 1 a good one.
  function make(skill, seed) {
    var st = { rng: (seed >>> 0) || 9 };
    var sk = skill == null ? 0.5 : skill;
    var bot = { aimX: E.W / 2, wait: 0, look: 0, hold: 0.5 + 0.4 * (1 - sk),
      react: 0.24 - 0.1 * sk, err: 30 - 20 * sk, speed: 300 + 300 * sk, lapse: 0.035 - 0.025 * sk, tilt: 0 };
    function r() { return E.rnd(st); }
    function gauss() { return (r() + r() + r() - 1.5) / 0.5; }
    bot.input = function (s, dt) {
      var inp = { x: bot.aimX, padSpeed: bot.speed, launch: false };
      if (s.balls.some(function (b) { return b.held; })) {
        bot.hold -= dt;
        if (bot.hold <= 0) { inp.launch = true; bot.hold = 0.4 + r() * 0.6; }
      }
      if (bot.look > 0) { bot.look -= dt; return inp; }
      bot.wait -= dt;
      if (bot.wait > 0) return inp;
      bot.wait = bot.react * (0.7 + r() * 0.6);
      if (r() < bot.lapse) { bot.look = 0.25 + r() * 0.35; return inp; }
      // the falling ball that lands first
      var best = null, bt = 1e9;
      s.balls.forEach(function (b) {
        if (b.held || b.vy <= 0) return;
        var t = (E.PAD_Y - b.y) / b.vy;
        if (t >= 0 && t < bt) { bt = t; best = b; }
      });
      var p = s.pad;
      if (best) {
        var lx = landX(best, E.PAD_Y - best.r);
        // the guess gets better as the ball comes closer, and worse for each side wall it will bounce off
        var raw = best.x + best.vx * bt, folds = raw < 0 ? Math.ceil(-raw / E.W) : Math.floor(raw / E.W);
        var e = bot.err * Math.min(1.8, 0.6 + bt) + 14 * folds * Math.min(1, bt);
        if (r() < 0.25) bot.tilt = (r() - 0.5) * p.w * 0.5;   // sometimes tries to angle the shot
        bot.aimX = lx + gauss() * e + bot.tilt;
      } else {
        // nothing falling: go for a power-up, else drift to the middle
        var d = s.drops[0];
        if (d && r() < 0.7) bot.aimX = d.x; else bot.aimX += (E.W / 2 - bot.aimX) * 0.3;
      }
      inp.x = bot.aimX;
      return inp;
    };
    return bot;
  }
  var B = { make: make, landX: landX };
  // Play one game to the end (or maxS seconds). Returns the world, with timeout set when time ran out.
  B.play = function (s, skill, seed, maxS) {
    var bot = make(skill, seed), dt = 1 / 60, lim = (maxS || 600) / dt;
    for (var i = 0; i < lim && !s.over && !s.won; i++) E.step(s, dt, bot.input(s, dt));
    s.timeout = !s.over && !s.won;
    return s;
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  else root.PipBricksBot = B;
})(typeof window !== 'undefined' ? window : globalThis);
