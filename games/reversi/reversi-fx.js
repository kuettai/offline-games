// Reversi effects: motion only, run after the move is made and drawn in its end state. They never change the game.
// Off with the app's Effects switch (FX.on); reduced motion: a short fade, no turning.
// ReversiFX.move(newDisc, flips): the new disc drops in (a bit big, settles once); each flipped disc turns over on
//   its edge, the old colour going flat and the new one opening out, the nearest first, like a wave.
//   flips: [{ el, dist }] (dist: squares from the new disc). Returns how long it runs, in ms (0 when off).
// ReversiFX.end(discs): the winner's discs pulse once, one row after another.
(function () {
  'use strict';
  var DROP = 200, TURN = 260, GAP = 50, LEAD = 110;
  function fx() { var F = window.FX; return F && F.on() ? F : null; }
  function colour(el, name) { return getComputedStyle(el).getPropertyValue(name).trim() || (name === '--blk' ? '#161616' : '#f6f5ef'); }

  function move(disc, flips) {
    var F = fx();
    if (!F || !disc || !disc.animate) return 0;
    if (F.reduced()) {
      disc.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      flips.forEach(function (f) { if (f.el && f.el.animate) f.el.animate([{ opacity: 0.5 }, { opacity: 1 }], { duration: 160 }); });
      return 160;
    }
    disc.animate([
      { transform: 'scale(1.3)', opacity: 0.2 },
      { transform: 'scale(.95)', opacity: 1, offset: 0.62 },
      { transform: 'scale(1.02)', offset: 0.82 },
      { transform: 'none' }
    ], { duration: DROP, easing: 'cubic-bezier(.3, 0, .2, 1)' });
    var white = disc.classList.contains('w'), to = colour(disc, white ? '--wht' : '--blk'), from = colour(disc, white ? '--blk' : '--wht');
    var end = DROP;
    flips.forEach(function (f) {
      if (!f.el || !f.el.animate) return;
      var delay = LEAD + Math.max(0, f.dist - 1) * GAP;
      // backwards fill: during its wait the disc still shows the old colour
      f.el.animate([
        { transform: 'none', backgroundColor: from },
        { transform: 'translateY(-6%) scale(1.1, 1.1) scaleX(.04)', backgroundColor: from, offset: 0.5 },
        { transform: 'translateY(-6%) scale(1.1, 1.1) scaleX(.04)', backgroundColor: to, offset: 0.501 },
        { transform: 'none', backgroundColor: to }
      ], { duration: TURN, delay: delay, easing: 'ease-in-out', fill: 'backwards' });
      end = Math.max(end, delay + TURN);
    });
    return end;
  }
  function end(discs) {
    var F = fx();
    if (!F) return;
    F.vibrate(30);
    if (F.reduced()) return;
    discs.forEach(function (d) {
      if (d.el && d.el.animate) d.el.animate([{ transform: 'none' }, { transform: 'scale(1.14)', offset: 0.4 }, { transform: 'none' }],
        { duration: 380, delay: 200 + d.row * 60, easing: 'ease-out' });
    });
  }
  window.ReversiFX = { move: move, end: end };
})();
