// Sudoku Next trick hint (v1.244.0): free, marks the game helped. Tap 1 names the trick ("Next: X-Wing on 7."), tap 2 lights
// its cells, tap 3 plays it (places the digit or clears the notes). Works from the right digits on the board with fresh
// candidates (never the player's notes), less the notes the hint already cleared (S.tk, true for good). A wrong digit
// on the board is pointed out first. Hidden in a daily, a Challenge, Cross, when paused or solved.
(function (root) {
  'use strict';
  var St = root.SudokuSteps, LN = root.SudokuLearn, G = root.SudokuGame, U = root.SudokuLearnUI;
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var row = $('tr-row'), btn = $('trick'), line = $('tr-line');
  if (!St || !G || !row || !btn) return;
  var T = { taps: 0, mv: null, stuck: false, busy: false };

  function reset() {
    if (T.busy) return;
    T.taps = 0; T.mv = null; T.stuck = false;
    G.marks = null;
    line.hidden = true; line.textContent = '';
  }
  function position(S) {
    var p = St.fresh(S.values), tk = S.tk || [];
    for (var x = 0; x < 81; x++) if (tk[x]) p.c[x] &= ~tk[x];
    return p;
  }
  function trickWords(mv) {
    var name = St.NAMES[mv.trick] || mv.trick, ds = mv.digits && !mv.digit ? mv.digits : [mv.digit || (mv.place && mv.place[1])];
    return 'Next: ' + name + ' on ' + LN.list(ds) + '.';
  }
  function show(text, learnId) {
    delete line.dataset.find;   // the line is the hint's now, not a Find button's (sudoku-helpers-ui.js)
    line.hidden = false;
    line.innerHTML = '';
    line.appendChild(doc.createTextNode(text));
    if (learnId && U && LN.mark(U.load(), learnId) === 'none') {
      var a = doc.createElement('button');
      a.type = 'button'; a.className = 'tr-learn'; a.textContent = 'Learn it';
      a.addEventListener('click', function () { reset(); U.open(learnId); });
      line.appendChild(doc.createTextNode(' ')); line.appendChild(a);
    }
  }
  function marksOf(mv) {
    var m = {};
    var add = function (x, c) { m[x] = (m[x] ? m[x] + ' ' : '') + c; };
    mv.area.forEach(function (u) { St.UNITS[u].forEach(function (x) { if (!m[x]) add(x, 'tr-area'); }); });
    mv.cells.forEach(function (x) { add(x, 'tr-pat'); });
    mv.clear.forEach(function (e) { var s = 'tr-clr'; St.digitsOf(e[1]).forEach(function (d) { s += ' tr-c' + d; }); add(e[0], s); });
    if (mv.place) add(mv.place[0], 'tr-place');
    return m;
  }
  function tap() {
    if (!G.can()) return;
    var S = G.state();
    T.busy = true;
    G.helped();
    if (T.taps === 0) {
      // a Find button's lights (sudoku-helpers-ui.js, marks.ur) go, so the board never shows them under this hint
      var stale = !!(G.marks && G.marks.ur);
      if (stale) G.marks = null;
      var bad = -1;
      for (var i = 0; i < 81; i++) if (S.values[i] && S.values[i] !== S.solution[i]) { bad = i; break; }
      if (bad >= 0) {
        var m0 = {}; m0[bad] = 'tr-wrong'; G.marks = m0; G.select(bad);
        show('One digit is wrong: row ' + ((bad / 9 | 0) + 1) + ', column ' + (bad % 9 + 1) + '. Fix it first.');
        T.busy = false; return;
      }
      var p = position(S), mv = St.next(p.g, p.c);
      T.mv = mv; T.stuck = !mv; T.taps = 1;
      if (mv) show(trickWords(mv), St.LESSON[mv.trick]); else show('No trick in Learn finds the next move. Try a guess.');
      if (stale) G.render();
    } else if (T.taps === 1) {
      T.taps = 2;
      if (T.stuck) { show('Tap once more to fill one right digit.'); T.busy = false; return; }
      G.marks = marksOf(T.mv);
      var p2 = position(S), miss = [];
      T.mv.cells.forEach(function (x) {
        var mine = S.notes[x], real = p2.c[x];
        if (mine && (mine & real) !== real) St.digitsOf(real & ~mine).forEach(function (d) { if (miss.indexOf(d) < 0) miss.push(d); });
      });
      show(trickWords(T.mv) + ' The lit cells make it.' + (miss.length ? ' Your notes here may be missing a ' + LN.list(miss, 'or') + '.' : ''), St.LESSON[T.mv.trick]);
      G.render();
    } else {
      var mv3 = T.mv;
      T.busy = false;
      if (T.stuck || !mv3) {
        var best = -1, bn = 10, p3 = position(S);
        for (var x = 0; x < 81; x++) if (!S.values[x] && St.POP[p3.c[x]] < bn) { bn = St.POP[p3.c[x]]; best = x; }
        reset();
        if (best >= 0) { G.place(best); show('Filled one right digit.'); }
        return;
      }
      if (mv3.place) { reset(); G.place(mv3.place[0]); show(St.NAMES[mv3.trick] + ': placed a ' + mv3.place[1] + '.'); return; }
      S.tk = S.tk && S.tk.length === 81 ? S.tk : new Array(81).fill(0);
      mv3.clear.forEach(function (e) { S.tk[e[0]] |= e[1]; });
      reset();
      G.clear(mv3.clear);
      show(St.NAMES[mv3.trick] + ': ' + mv3.clear.length + (mv3.clear.length === 1 ? ' cell loses' : ' cells lose') + ' notes.');
      return;
    }
    T.busy = false;
  }
  btn.addEventListener('click', tap);
  G.onMove = reset;
  G.onRender = function () {
    var on = G.can();
    row.hidden = !on;
    if (!on && !line.hidden && T.taps) reset();
  };
  G.render();
})(typeof window !== 'undefined' ? window : globalThis);
