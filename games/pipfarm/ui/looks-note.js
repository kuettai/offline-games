// Pip Farm's Looks note as a toast (v1.343.0). The shared row (js/look-row.js) writes its message into
// <p class="lk-say"> right after the row; at the top of Pip Farm that line would cover Pips and Pause. Here it
// floats over the top of the farm sky (pipfarm.css), lets taps pass through (only its own button and link take
// taps), and hides by itself after 3 s, on a tap outside the Looks row, or on Escape. Nothing below it moves.
(function () {
  'use strict';
  var HIDE_MS = 3000;
  function start() {
    var pf = document.getElementById('pf'), row = pf && pf.querySelector('.lk-page');
    var say = row && row.nextElementSibling;
    if (!say || !say.classList.contains('lk-say')) return false;
    var timer = 0;
    function hide() { clearTimeout(timer); say.classList.add('pf-gone'); }
    function show() {
      var wrap = document.getElementById('wrap');
      if (wrap) say.style.top = (wrap.offsetTop + 6) + 'px';
      say.classList.remove('pf-gone');
      clearTimeout(timer);
      timer = setTimeout(hide, HIDE_MS);
    }
    say.classList.add('pf-note', 'pf-gone');
    new MutationObserver(function () { if (say.textContent.trim()) show(); else hide(); })
      .observe(say, { childList: true, characterData: true, subtree: true });
    document.addEventListener('pointerdown', function (e) {
      if (say.classList.contains('pf-gone')) return;
      if (row.contains(e.target) || (e.target.closest && e.target.closest('.lk-say a, .lk-say button'))) return;
      hide();
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); });
    return true;
  }
  // look-row.js (deferred, after this file) builds the row and its note on DOMContentLoaded.
  function boot() {
    if (start()) return;
    var pf = document.getElementById('pf');
    if (!pf) return;
    var mo = new MutationObserver(function () { if (start()) mo.disconnect(); });
    mo.observe(pf, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
