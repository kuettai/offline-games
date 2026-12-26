// Gomoku effects: motion only, after the move is made and drawn. They never change the game or the
// computer's timing. Off with the app's Effects switch (FX.on); reduced motion shows the end state.
// GomokuFX.place(stone): the stone drops in (a little big, then settles once) with its shadow.
// GomokuFX.win(boardEl, stones): the five-line draws on (CSS), the five stones pulse one after
// another, a few sparks, and a "Five in a row!" banner (twice face-to-face). Returns true when a
// banner shows, so the end box can wait for it.
(function () {
  'use strict';
  function fx() { var F = window.FX; return F && F.on() ? F : null; }
  function place(el) {
    var F = fx();
    if (!F || !el || !el.animate) return;
    if (F.reduced()) { el.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' }); return; }
    el.animate([
      { transform: 'scale(1.28)', opacity: 0.2, boxShadow: '3px 6px 8px rgba(0,0,0,.25)' },
      { transform: 'scale(.95)', opacity: 1, offset: 0.62, boxShadow: '0 1px 2px rgba(0,0,0,.35)' },
      { transform: 'scale(1.02)', offset: 0.82 },
      { transform: 'none', boxShadow: '0 1px 2px rgba(0,0,0,.35)' }
    ], { duration: 280, easing: 'cubic-bezier(.3, 0, .2, 1)' });
  }
  function win(boardEl, stones) {
    var F = fx();
    if (!F) return false;
    F.vibrate(30);
    if (!F.reduced()) {
      stones.forEach(function (el, k) {
        if (el && el.animate) el.animate([{ transform: 'none' }, { transform: 'scale(1.16)', offset: 0.35 }, { transform: 'none' }],
          { duration: 420, delay: 320 + k * 70, easing: 'ease-out' });
      });
      var mid = stones[Math.floor(stones.length / 2)];
      if (mid) setTimeout(function () { F.burst(mid, 10, 0.6); }, 420);
    }
    return !!window.FaceToFace.badge(boardEl, 'Five in a row!', { place: 'over', ms: 1100 });
  }
  window.GomokuFX = { place: place, win: win };
})();
