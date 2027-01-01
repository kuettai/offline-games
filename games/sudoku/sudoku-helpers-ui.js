// Sudoku helpers in play (v1.286.0), earned in Learn: Ring count (lesson 28, Phistomefel ring; sudoku-ring.js) and
// UR finder (lesson 'unique-rect'; sudoku-ur.js). Locked, a helper's More button says which lesson opens it and opens
// that lesson. Open, it is a toggle (off until you turn it on; og.sudoku.ring / og.sudoku.ur: '1' on, '0' off, none =
// not yet told it opened). Ring count: a strip under the board with each digit's count in the corner boxes and in
// the ring. UR finder: a Find UR button that lights a unique rectangle in YOUR notes (never solver candidates), one
// tap at a time; it changes nothing on the board. Neither marks the game helped. Find UR is off in a Challenge.
(function (root) {
  'use strict';
  var R = root.SudokuRing, UR = root.SudokuUR, G = root.SudokuGame, U = root.SudokuLearnUI;
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var mainEl = doc.querySelector('main.sudoku'), strip = $('ring-strip'), urRow = $('ur-row'), urFind = $('ur-find'), line = $('tr-line');
  if (!R || !UR || !G || !U || !strip || !urRow) return;
  var LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> ';
  var HELP = [
    { lesson: R.LESSON, key: R.KEY, btn: $('ring-btn'), name: 'Ring count', learn: 'Phistomefel ring',
      title: 'Count each digit in the 4 corner boxes and in the ring (Phistomefel)' },
    { lesson: UR.LESSON, key: 'og.sudoku.ur', btn: $('ur-btn'), name: 'UR finder', learn: 'Unique rectangle',
      title: 'Shows a Find UR button: it lights a unique rectangle in your own notes' }
  ];
  function done(s, id) { return !!(s && s.l && s.l[id] && s.l[id].t); }
  function pref(h) { try { return root.localStorage.getItem(h.key); } catch (e) { return null; } }
  function setPref(h, v) { try { root.localStorage.setItem(h.key, v); } catch (e) { /* private mode: lasts this visit */ } }
  // For Learn (sudoku-learn-lesson.js): the helpers a save opens, and each lesson's helper name.
  root.SudokuHelpers = {
    NAME: HELP.reduce(function (o, h) { o[h.lesson] = h.name; return o; }, {}),
    openList: function (s) { return HELP.filter(function (h) { return done(s, h.lesson); }).map(function (h) { return h.lesson; }).join(' '); }
  };

  var F = { list: null, k: -1 };   // the UR finder's results for this board and the one lit
  function urReset() {
    if (F.k < 0 && !F.list) return;
    F.list = null; F.k = -1;
    if (G.marks && G.marks.ur) G.marks = null;
  }
  function on(h, s) { return done(s, h.lesson) && pref(h) === '1'; }
  function draw() {
    var s = U.load(), S = G.state(), told = [];
    HELP.forEach(function (h) {
      if (!h.btn) return;
      var open = done(s, h.lesson);
      h.btn.innerHTML = (open ? '' : LOCK) + h.name;
      h.btn.title = open ? h.title : 'Learn ' + h.learn + ' to unlock';
      if (open) h.btn.setAttribute('aria-pressed', String(pref(h) === '1')); else h.btn.removeAttribute('aria-pressed');
      h.btn.classList.toggle('help-locked', !open);
      if (open && pref(h) == null && !U.isOpen()) { setPref(h, '0'); told.push(h.name); }   // the unlock moment, once
    });
    if (told.length && G.toast) G.toast('New: ' + told.join(' and ') + (told.length > 1 ? ' are' : ' is') + ' open. Turn ' + (told.length > 1 ? 'them' : 'it') + ' on in More.', 5000);
    var live = !!S && !S.paused && !S.solved && !S.lost;
    var ring = on(HELP[0], s) && !!S && !S.paused;
    strip.hidden = !ring;
    mainEl.classList.toggle('ring-on', ring);
    if (ring) {
      var rows = R.rows(S.values);
      strip.innerHTML = R.html(rows, function (r) { return r.hot; });
      strip.setAttribute('aria-label', R.label(rows));
    }
    var ur = on(HELP[1], s) && live && !S.challenge;
    urRow.hidden = !ur;
    if (!ur) urReset();
  }
  HELP.forEach(function (h) {
    if (!h.btn) return;
    h.btn.addEventListener('click', function () {
      if (!done(U.load(), h.lesson)) {
        if (G.toast) G.toast('Learn ' + h.learn + ' to unlock ' + h.name + '.', 4000);
        U.open(h.lesson);
        return;
      }
      setPref(h, pref(h) === '1' ? '0' : '1');
      if (G.render) G.render(); else draw();
    });
  });
  function say(text) { line.hidden = false; line.textContent = text; }
  urFind.addEventListener('click', function () {
    var S = G.state();
    if (!S) return;
    if (!F.list) { F.list = UR.find(S.values, S.notes); F.k = -1; }
    if (!F.list.length) { say(UR.say(F.list, 0, UR.bare(S.values, S.notes))); F.list = null; return; }
    F.k = (F.k + 1) % F.list.length;
    var m = UR.marks(F.list[F.k]); m.ur = 1;   // ur: these marks are the finder's (a Next trick tap replaces them)
    G.marks = m;
    say(UR.say(F.list, F.k));
    G.render();
  });
  var prevMove = G.onMove;   // the Next trick hint hooks both too
  G.onMove = function () { urReset(); if (prevMove) prevMove(); };
  var prevRender = G.onRender;
  G.onRender = function () { if (prevRender) prevRender(); draw(); };
  if (G.render) G.render();
  draw();
})(typeof window !== 'undefined' ? window : globalThis);
