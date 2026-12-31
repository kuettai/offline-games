// Shared on-screen pad for the games that move by 4 directions (v1.313.0). Two modes, one app-wide setting:
// X-Pad (one card cut into 4 triangles by its diagonals) and 2x2 (4 big squares, clockwise: up, right, left, down).
// Pure parts (hit, pick) run in node for tests/logic-pad.test.js; mount() needs a page. Keys and swipes stay the game's own.
(function (root) {
  'use strict';
  var P = {};
  P.KEY = 'og.pad.v1';
  P.MODES = ['off', 'x', '2x2'];
  P.NAMES = { off: 'Off', x: 'X-Pad', '2x2': '2x2' };
  P.DIRS = ['up', 'right', 'down', 'left'];
  // 2x2 cells, row by row: up | right / left | down.
  P.GRID = [['up', 'right'], ['left', 'down']];

  // A point (x, y) in a w x h pad -> 'up' | 'right' | 'down' | 'left', or null (outside, or the dead dot in the middle).
  // X-Pad: the diagonals run corner to corner, so compare |dx| / w with |dy| / h; a tie goes up or down.
  P.hit = function (mode, x, y, w, h, dead) {
    if (!(w > 0 && h > 0) || x < 0 || y < 0 || x > w || y > h) return null;
    if (mode === '2x2') return P.GRID[y < h / 2 ? 0 : 1][x < w / 2 ? 0 : 1];
    if (mode !== 'x') return null;
    var dx = x - w / 2, dy = y - h / 2;
    var r = dead == null ? Math.min(w, h) * 0.1 : dead;
    if (dx * dx + dy * dy < r * r) return null;
    if (Math.abs(dx) / w > Math.abs(dy) / h) return dx > 0 ? 'right' : 'left';
    return dy > 0 ? 'down' : 'up';
  };
  // The saved mode, else X-Pad on touch screens and Off with a mouse.
  P.pick = function (saved, coarse) {
    return P.MODES.indexOf(saved) >= 0 ? saved : coarse ? 'x' : 'off';
  };

  // ---- page part ----
  var ARROW = {
    up: 'm6 15 6-6 6 6', right: 'm9 6 6 6-6 6', down: 'm6 9 6 6 6-6', left: 'm15 6-6 6 6 6'
  };
  function icon(d) {
    return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" ' +
      'stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
  }
  P.load = function () {
    var s = null;
    try { s = localStorage.getItem(P.KEY); } catch (e) { /* private mode */ }
    var coarse = false;
    try { coarse = matchMedia('(pointer: coarse)').matches; } catch (e) { /* old browser */ }
    return P.pick(s, coarse);
  };
  P.save = function (m) { try { localStorage.setItem(P.KEY, m); } catch (e) { /* ignore */ } };

  var pads = [];
  // mount(host, { onDir(dir), labels: { up: 'Go forward' } (screen readers), texts: { up: 'Go' } (2x2 words), repeat: ms, name }) fills host and returns { mode, set(m), el }.
  P.mount = function (host, opts) {
    opts = opts || {};
    var labels = opts.labels || {}, texts = opts.texts || {};
    var el = document.createElement('div');
    el.className = 'gpad';
    var face = '<div class="gpad-face" role="group" aria-label="' + (opts.name || 'Moves') + '">' +
      '<svg class="gpad-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
      '<path d="M0 0 100 100M100 0 0 100" vector-effect="non-scaling-stroke"/></svg><span class="gpad-dot" aria-hidden="true"></span>';
    P.DIRS.forEach(function (d) {
      var name = labels[d] || ('Move ' + d);
      face += '<button class="gpad-z" type="button" data-dir="' + d + '" aria-label="' + name + '">' + icon(ARROW[d]) +
        '<span class="gpad-t" aria-hidden="true">' + (texts[d] || d.charAt(0).toUpperCase() + d.slice(1)) + '</span></button>';
    });
    face += '</div><div class="gpad-modes" role="group" aria-label="On-screen pad"><span class="gpad-k" aria-hidden="true">Pad</span>';
    P.MODES.forEach(function (m) {
      face += '<button class="gpad-m" type="button" data-mode="' + m + '" aria-pressed="false"' +
        ' aria-label="Pad ' + P.NAMES[m] + '">' + P.NAMES[m] + '</button>';
    });
    el.innerHTML = face + '</div>';
    host.appendChild(el);
    var faceEl = el.querySelector('.gpad-face');
    var api = { el: el, mode: 'off' };
    function zone(d) { return faceEl.querySelector('[data-dir="' + d + '"]'); }
    function flash(d) {
      var z = zone(d);
      if (!z) return;
      z.classList.add('on');
      clearTimeout(z._t);
      z._t = setTimeout(function () { z.classList.remove('on'); }, 120);
    }
    function fire(d) { flash(d); if (opts.onDir) opts.onDir(d); }
    api.set = function (m, keep) {
      api.mode = P.MODES.indexOf(m) >= 0 ? m : 'off';
      el.setAttribute('data-mode', api.mode);
      faceEl.hidden = api.mode === 'off';
      Array.prototype.forEach.call(el.querySelectorAll('.gpad-m'), function (b) {
        b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === api.mode));
      });
      if (!keep) P.save(api.mode);
    };
    // Taps: the face works out the zone itself (the exact triangle, the dead dot), so a tap near a line still counts.
    var hold = null;
    function stop() {
      if (!hold) return;
      clearTimeout(hold.t); clearInterval(hold.i); hold = null;
    }
    faceEl.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var r = faceEl.getBoundingClientRect();
      var d = P.hit(api.mode, e.clientX - r.left, e.clientY - r.top, r.width, r.height);
      e.preventDefault();
      if (!d) return;
      stop();
      fire(d);
      if (opts.repeat > 0) {
        try { faceEl.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
        hold = { id: e.pointerId };
        hold.t = setTimeout(function () { if (hold) hold.i = setInterval(function () { fire(d); }, opts.repeat); }, 320);
      }
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { faceEl.addEventListener(t, stop); });
    // Keyboard (Tab to a zone, Enter or Space): a click with no pointer behind it.
    faceEl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.gpad-z');
      if (b && e.detail === 0) fire(b.getAttribute('data-dir'));
    });
    el.querySelector('.gpad-modes').addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('.gpad-m');
      if (!b) return;
      P.setAll(b.getAttribute('data-mode'));
    });
    api.set(P.load(), true);
    pads.push(api);
    return api;
  };
  // One setting for the whole app: every pad on the page follows, and games hear 'og:pad' to fit their board again.
  P.setAll = function (m) {
    pads.forEach(function (p) { p.set(m, true); });
    P.save(m);
    try { document.dispatchEvent(new CustomEvent('og:pad', { detail: m })); } catch (e) { /* ignore */ }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.Pad = P;
})(typeof window !== 'undefined' ? window : globalThis);
