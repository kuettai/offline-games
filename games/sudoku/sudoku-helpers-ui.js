// Sudoku helpers in play (v1.286.0), earned in Learn: Ring count (lesson 28, Phistomefel ring; sudoku-ring.js) and
// UR finder (lesson 'unique-rect'; sudoku-ur.js); Skyscraper finder (lesson 'skyscraper'; sudoku-sky.js) and XY-Wing
// finder (lesson 'xy-wing'; sudoku-xy.js). Locked, a helper's More button says which lesson opens it and opens
// that lesson. Open, it is a toggle (off until you turn it on; og.sudoku.ring / og.sudoku.ur: '1' on, '0' off, none =
// not yet told it opened; og.sudoku.sky, og.sudoku.xy the same). Ring count: a strip under the board with each digit's
// count in the corner boxes and in the ring. Each finder: a Find button in one shared Find row (#find-row, the on
// finders side by side) that lights one pattern in YOUR notes (never solver candidates), one tap at a time; it changes
// nothing on the board. None marks the game helped. The Find buttons show only in Simulate with notes on the board,
// and are off in a Challenge.
(function (root) {
  'use strict';
  var R = root.SudokuRing, UR = root.SudokuUR, SK = root.SudokuSky, XY = root.SudokuXY, G = root.SudokuGame, U = root.SudokuLearnUI;
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var mainEl = doc.querySelector('main.sudoku'), strip = $('ring-strip'), findRow = $('find-row'), findNote = $('find-note'), line = $('tr-line');
  var Sim = root.Simulate;
  if (!R || !UR || !SK || !XY || !G || !U || !strip || !findRow || !findNote) return;
  var LOCK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg> ';
  var HELP = [
    { lesson: R.LESSON, key: R.KEY, btn: $('ring-btn'), name: 'Ring count', learn: 'Phistomefel ring',
      title: 'Count each digit in the 4 corner boxes and in the ring (Phistomefel)' },
    { lesson: UR.LESSON, key: 'og.sudoku.ur', btn: $('ur-btn'), name: 'UR finder', learn: 'Unique rectangle',
      title: 'Shows a Find UR button: it lights a unique rectangle in your own notes', F: UR, find: $('ur-find') },
    { lesson: SK.LESSON, key: SK.KEY, btn: $('sky-btn'), name: 'Skyscraper finder', learn: 'Skyscraper',
      title: 'Shows a Find Sky button: it lights a skyscraper in your own notes', F: SK, find: $('sky-find') },
    { lesson: XY.LESSON, key: XY.KEY, btn: $('xy-btn'), name: 'XY-Wing finder', learn: 'XY-Wing',
      title: 'Shows a Find XY button: it lights an XY-Wing in your own notes', F: XY, find: $('xy-find') }
  ];
  var FINDERS = HELP.filter(function (h) { return h.F && h.find; });
  function done(s, id) { return !!(s && s.l && s.l[id] && s.l[id].t); }
  function pref(h) { try { return root.localStorage.getItem(h.key); } catch (e) { return null; } }
  function setPref(h, v) { try { root.localStorage.setItem(h.key, v); } catch (e) { /* private mode: lasts this visit */ } }
  // For Learn (sudoku-learn-lesson.js): the helpers a save opens, and each lesson's helper name.
  root.SudokuHelpers = {
    NAME: HELP.reduce(function (o, h) { o[h.lesson] = h.name; return o; }, {}),
    openList: function (s) { return HELP.filter(function (h) { return done(s, h.lesson); }).map(function (h) { return h.lesson; }).join(' '); }
  };

  var F = { h: null, list: null, k: -1 };   // the finder last tapped, its results for this board and the one lit
  function findReset() {
    if (F.k < 0 && !F.list) return;
    F.h = null; F.list = null; F.k = -1;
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
    if (told.length && G.toast) G.toast('New: ' + (told.length > 2 ? told.slice(0, -1).join(', ') + ' and ' + told[told.length - 1] : told.join(' and ')) + (told.length > 1 ? ' are' : ' is') + ' open. Turn ' + (told.length > 1 ? 'them' : 'it') + ' on in More.', 5000);
    var live = !!S && !S.paused && !S.solved && !S.lost;
    var ring = on(HELP[0], s) && !!S && !S.paused;
    strip.hidden = !ring;
    mainEl.classList.toggle('ring-on', ring);
    if (ring) {
      var rows = R.rows(S.values);
      strip.innerHTML = R.html(rows, function (r) { return r.hot; });
      strip.setAttribute('aria-label', R.label(rows));
    }
    // v-next (owner ruling): the Find buttons work only in Simulate (js/simulate.js) and only when the board has notes.
    // In Simulate with no notes the row shows just "Add notes to use Find." (under the keys, so the keys never move).
    // Leaving Simulate (Submit or Reset) hides the row, and its lights and line go with it.
    var simOn = !!(Sim && Sim.on(S)), noted = simOn && hasNotes(S), any = false;
    FINDERS.forEach(function (h) {
      var want = on(h, s) && live && !S.challenge && simOn;
      if (want) any = true;
      h.find.hidden = !(want && noted);
      if (!(want && noted) && F.h === h) findReset();
    });
    findRow.hidden = !any;
    findNote.hidden = !any || noted;
    if (!(any && noted) && F.said) { F.said = false; if (line.dataset.find) { line.hidden = true; line.textContent = ''; } }
  }
  function hasNotes(S) { for (var x = 0; x < 81; x++) if (!S.values[x] && S.notes[x]) return true; return false; }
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
  // dataset.find: the line is a finder's (Next trick's own words replace it and drop the flag)
  function say(text) { line.hidden = false; line.textContent = text; line.dataset.find = '1'; F.said = true; }
  FINDERS.forEach(function (h) {
    h.find.addEventListener('click', function () {
      var S = G.state(), X = h.F;
      if (!S || !Sim || !Sim.on(S)) return;   // Simulate only
      // Lights on now (another finder's, this one's or Next trick's) must go when this tap lights nothing, so note them
      // before anything clears G.marks. Next trick forgets its hint (its reset, prevMove, clears G.marks and its line).
      var had = !!G.marks, mine = !!(G.marks && G.marks.ur);
      if (prevMove) prevMove();
      if (F.h !== h || !mine) { F.h = null; F.list = null; F.k = -1; }   // a Next trick tap replaced our lights: start over
      if (!F.list) { F.h = h; F.list = X.find(S.values, S.notes); F.k = -1; }
      if (!F.list.length) {
        say(X.say(F.list, 0, X.bare(S.values, S.notes))); F.h = null; F.list = null;
        G.marks = null;
        if (had) G.render();
        return;
      }
      F.k = (F.k + 1) % F.list.length;
      var m = X.marks(F.list[F.k]); m.ur = 1;   // ur: these marks are a finder's (a Next trick tap replaces them)
      G.marks = m;
      say(X.say(F.list, F.k));
      G.render();
    });
  });
  var prevMove = G.onMove;   // the Next trick hint hooks both too
  G.onMove = function () { findReset(); if (prevMove) prevMove(); };
  var prevRender = G.onRender;
  G.onRender = function () { if (prevRender) prevRender(); draw(); };
  if (G.render) G.render();
  draw();
})(typeof window !== 'undefined' ? window : globalThis);
