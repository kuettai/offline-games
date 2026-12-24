// Pip Swirl Swirl Rush screens: the camp switch (Off / On / No clock), the fight's Rush button and meter, the calm
// intro the first time, the Rush itself (tap or keyboard: Space pops the group under the cursor), the bonus line.
// The rules are in ps-rush.js; ps-board.js calls paint / overlay / tap / busy; ps-ui.js calls init. window.PSRushUI.
// Reduced motion turns On into No clock (6 taps, no timer). Light only.
(function () {
  'use strict';
  var R = window.PSRush, A = window.PSArt;
  var $ = function (id) { return document.getElementById(id); };
  var X = null, timer = 0; // X: ps-ui helpers (init)
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var WORDS = { off: 'Off', on: 'On (8 s)', calm: 'No clock' };
  function F() { return window.PSFight && window.PSFight.state(); }
  // The rush mode a new fight gets from the camp switch: reduced motion makes On calm.
  function modeFor(pick) { return pick === 'on' && mq && mq.matches ? 'calm' : pick === 'on' || pick === 'calm' ? pick : ''; }
  function init(x) {
    X = x;
    var seg = $('rush-set'); if (!seg) return;
    seg.innerHTML = R.MODES.map(function (m) { return '<button type="button" data-rush="' + m + '" aria-pressed="' + (x.S().rush === m) + '">' + WORDS[m] + '</button>'; }).join('');
    seg.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rush]'); if (!b) return;
      x.S().rush = b.getAttribute('data-rush'); x.write();
      Array.prototype.forEach.call(seg.querySelectorAll('[data-rush]'), function (q) { q.setAttribute('aria-pressed', String(q === b)); });
      x.toast('Swirl Rush: ' + (x.S().rush === 'on' && mq && mq.matches ? 'On, no clock' : WORDS[x.S().rush]));
    });
    $('b-rush').addEventListener('click', press);
  }
  function busy() { var f = F(); return !!(f && f.rush); }
  // The fight's Rush button: hidden when the fight has no Rush; the meter; Rush ready; during a Rush: time or taps left, Done.
  function paint() {
    var f = F(), b = $('b-rush'); if (!b) return;
    var st = f && f.st;
    if (!st || f.q || !R.on(st)) { b.hidden = true; return; }
    if (st.rushing && !f.rush) { R.end(st); } // a saved fight stopped mid-Rush: it ends, the bonus waits
    b.hidden = false;
    var rd = R.ready(st) && !f.busy && !f.drag, left = R.USES - (st.rushUsed || 0);
    b.classList.toggle('ready', rd); b.classList.toggle('on', !!f.rush);
    if (f.rush) {
      var g = st.rushing; b.disabled = false;
      b.textContent = st.rushOn === 'calm' ? 'Done (' + g.taps + ' taps)' : 'Done (' + Math.max(0, secsLeft(f)).toFixed(1) + ' s)';
      b.setAttribute('aria-label', 'Swirl Rush: ' + g.pops + ' pops. ' + b.textContent + '. Tap to end the Rush.');
    } else {
      b.disabled = !rd;
      b.textContent = left <= 0 ? 'Rush done' : rd ? '\u26a1 Rush' : 'Rush ' + (st.rushM || 0) + '/' + R.MAX;
      b.setAttribute('aria-label', left <= 0 ? 'Swirl Rush: used twice this fight' : rd ? 'Swirl Rush ready: tap to start' : 'Swirl Rush meter ' + (st.rushM || 0) + ' of ' + R.MAX + ': combos past 3 fill it');
    }
  }
  function secsLeft(f) { return f.rush.t0 ? R.SECS - (performance.now() - f.rush.t0) / 1000 : R.SECS; }
  function press() {
    var f = F(); if (!f) return;
    if (f.rush) { finish(); return; }
    if (!R.ready(f.st) || f.busy || f.drag) return;
    if (!X.S().rushSeen) { intro(); return; }
    begin();
  }
  // The first time: a calm card with the rules; nothing runs until Start.
  function intro() {
    var st = F().st, calm = st.rushOn === 'calm';
    X.panel('<h2 id="ov-h">\u26a1 Swirl Rush</h2><p>Your combos filled the meter. In a Rush you do not drag: <b>tap a group of 3 or more touching orbs</b> of one kind to pop it. New orbs drop in.</p>' +
      '<p>Each pop adds ' + Math.round(R.PER * 100) + '% to your next drag\u2019s hits, up to +' + Math.round(R.CAP * 100) + '%.</p>' +
      '<p>' + (calm ? 'No clock: you have <b>' + R.TAPS + ' taps</b>. Take your time.' : 'You have <b>' + R.SECS + ' seconds</b>, from your first tap. Want no clock? Pick No clock in camp.') + ' Keys: arrows and Space.</p>' +
      '<p class="small">It is all extra: skip it and nothing is lost. Twice a fight.</p>' +
      '<div class="row2"><button class="btn primary" type="button" data-act="rushgo">Start the Rush</button><button class="btn" type="button" data-act="close">Not now</button></div>', function (act) {
      X.closePanel(); X.S().rushSeen = true; X.write();
      if (act === 'rushgo') begin();
    });
  }
  function begin() {
    var f = F(); if (!f || !R.start(f.st)) return;
    f.rush = { t0: 0 }; X.phase(f.st.rushOn === 'calm' ? 'Swirl Rush: tap a group of 3+ (' + R.TAPS + ' taps)' : 'Swirl Rush: tap a group of 3+ (' + R.SECS + ' s from your first tap)');
    X.say('Swirl Rush. Tap a group of 3 or more touching orbs. ' + (f.st.rushOn === 'calm' ? R.TAPS + ' taps, no clock.' : R.SECS + ' seconds from your first tap.'));
    window.PSFight.redraw(); paint();
  }
  function tap(i) {
    var f = F(); if (!f || !f.rush) return false;
    var r = R.pop(f.st, i);
    if (!r) { X.say('Tap a group of 3 or more touching orbs'); return true; }
    if (!f.rush.t0 && f.st.rushOn !== 'calm') { f.rush.t0 = performance.now(); tick(); }
    var g = f.st.rushing;
    X.phase('Swirl Rush: ' + g.pops + ' pop' + (g.pops > 1 ? 's' : '') + ', +' + Math.round(R.bonus(g.pops) * 100) + '%');
    X.say('Popped ' + r.cells.length + '. ' + g.pops + ' pops, +' + Math.round(R.bonus(g.pops) * 100) + ' percent.');
    window.PSFight.redraw(); paint();
    if (f.st.rushOn === 'calm' && g.taps <= 0) finish();
    return true;
  }
  function tick() { clearTimeout(timer); var f = F(); if (!f || !f.rush) return; if (secsLeft(f) <= 0) { finish(); return; } paint(); timer = setTimeout(tick, 100); }
  function finish() {
    var f = F(); clearTimeout(timer); if (!f || !f.rush) return;
    f.rush = null; var x = R.end(f.st);
    X.phase(x ? 'Rush: +' + Math.round(x * 100) + '% on your next drag' : 'Rush over: no pop this time');
    X.say(x ? 'Rush over. Plus ' + Math.round(x * 100) + ' percent on your next drag.' : 'Rush over.');
    X.save(); window.PSFight.redraw(); paint();
  }
  // During a Rush: a gold ring round each group you can pop (no need to hunt for them).
  function overlay(g, xy, r) {
    var f = F(); if (!f || !f.rush) return;
    g.save(); g.strokeStyle = '#b88a1a'; g.lineWidth = Math.max(2, r * 0.1);
    R.groups(f.st.b).forEach(function (cells) { cells.forEach(function (i) { var p = xy(i); g.beginPath(); g.arc(p.x, p.y, r + 2, 0, 7); g.stroke(); }); });
    g.restore();
  }
  window.PSRushUI = { init: init, modeFor: modeFor, paint: paint, busy: busy, tap: tap, overlay: overlay, finish: finish, WORDS: WORDS };
  void A;
})();
