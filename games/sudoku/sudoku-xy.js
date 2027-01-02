// Sudoku XY-Wing finder: pure (no DOM, no storage). Read ONLY from the player's own notes: a pivot cell with just two
// notes x y sees two wing cells, x z and y z. The pivot is x or y, so one wing is z, and a cell that sees both wings
// can lose z. The same test as SudokuSteps' xyWing (sudoku-steps.js, with all = true to list every one). A cell with
// no notes is never lit or cleared. Used by sudoku-helpers-ui.js once Learn lesson 'xy-wing' is done.
// Tests: tests/logic-sudoku-xy.test.js.
(function (root) {
  'use strict';
  var St = root.SudokuSteps || (typeof require === 'function' ? require('./sudoku-steps.js') : null);
  var X = {};
  X.LESSON = 'xy-wing';
  X.KEY = 'og.sudoku.xy';

  // values: 81 digits (0 open), notes: 81 masks (bit 1 << d). -> [{ digit: z, pivot, wings: [2], cells: [3], clear }]
  X.find = function (values, notes) {
    var v = St.playView(values, notes), bare = v.bare;
    var out = [];
    St.T.xyWing(v.g, v.c, true).forEach(function (mv) {
      var clear = mv.clear.filter(function (e) { return bare.indexOf(e[0]) < 0; });
      if (clear.length) out.push({ digit: mv.digit, pivot: mv.pivot, wings: mv.cells.slice(1), cells: mv.cells, clear: clear, xy: St.digitsOf(v.c[mv.pivot]) });
    });
    return out;
  };
  X.bare = function (values, notes) { return St.playView(values, notes).bare.length; };
  // Cell classes for the board (tr-pat ring, tr-clr + tr-c<d> strike the note to go).
  X.marks = function (w) {
    var m = {};
    w.cells.forEach(function (x) { m[x] = 'tr-pat'; });
    w.clear.forEach(function (e) { m[e[0]] = 'tr-clr tr-c' + w.digit; });
    return m;
  };
  function cellName(x) { return 'row ' + ((x / 9 | 0) + 1) + ', column ' + (x % 9 + 1); }
  function who(clear) {
    if (clear.length > 2) return clear.length + ' lit cells';
    return clear.map(function (e) { return cellName(e[0]); }).join(' and ');
  }
  // The line under the board for result k of n (or none found).
  X.say = function (list, k, bare) {
    if (!list.length) return 'No XY-Wing in your notes.' + (bare ? ' Some empty cells have no notes: add notes first.' : '');
    var w = list[k];
    return 'XY-Wing, middle cell ' + cellName(w.pivot) + ' (' + w.xy.join(' ') + '): ' + who(w.clear) + ' can lose ' + w.digit + '.' +
      (list.length > 1 ? ' ' + (k + 1) + ' of ' + list.length + '.' : '');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else root.SudokuXY = X;
})(typeof window !== 'undefined' ? window : globalThis);
