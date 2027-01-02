// Sudoku Skyscraper finder: pure (no DOM, no storage). Read ONLY from the player's own notes: one digit, two rows (or
// two columns) where the notes hold it in just two cells, one end of each on the same column (or row); one of the two
// free ends holds the digit, so a cell that sees both free ends can lose it. The same test as SudokuSteps'
// skyscraper (sudoku-steps.js, with all = true to list every one). A cell with no notes is never lit or cleared.
// Used by sudoku-helpers-ui.js once Learn lesson 'skyscraper' is done. Tests: tests/logic-sudoku-sky.test.js.
(function (root) {
  'use strict';
  var St = root.SudokuSteps || (typeof require === 'function' ? require('./sudoku-steps.js') : null);
  var K = {};
  K.LESSON = 'skyscraper';
  K.KEY = 'og.sudoku.sky';

  // values: 81 digits (0 open), notes: 81 masks (bit 1 << d). -> [{ digit, cells: [4], ends: [2], clear: [[x, mask]] }]
  K.find = function (values, notes) {
    var v = St.playView(values, notes), bare = v.bare;
    var out = [];
    St.T.skyscraper(v.g, v.c, true).forEach(function (mv) {
      if (mv.cells.some(function (x) { return bare.indexOf(x) >= 0; })) return;
      var clear = mv.clear.filter(function (e) { return bare.indexOf(e[0]) < 0; });
      if (clear.length) out.push({ digit: mv.digit, cells: mv.cells, ends: mv.ends, base: mv.base, clear: clear });
    });
    return out;
  };
  K.bare = function (values, notes) { return St.playView(values, notes).bare.length; };
  // Cell classes for the board (tr-pat ring, tr-clr + tr-c<d> strike the note to go).
  K.marks = function (k) {
    var m = {};
    k.cells.forEach(function (x) { m[x] = 'tr-pat'; });
    k.clear.forEach(function (e) { m[e[0]] = 'tr-clr tr-c' + k.digit; });
    return m;
  };
  function cellName(x) { return 'row ' + ((x / 9 | 0) + 1) + ', column ' + (x % 9 + 1); }
  function who(clear) {
    if (clear.length > 2) return clear.length + ' lit cells';
    return clear.map(function (e) { return cellName(e[0]); }).join(' and ');
  }
  // The line under the board for result k of n (or none found).
  K.say = function (list, k, bare) {
    if (!list.length) return 'No skyscraper in your notes.' + (bare ? ' Some empty cells have no notes: add notes first.' : '');
    var s = list[k];
    return 'Skyscraper on ' + s.digit + ': ' + who(s.clear) + ' can lose ' + s.digit + '.' + (list.length > 1 ? ' ' + (k + 1) + ' of ' + list.length + '.' : '');
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = K;
  else root.SudokuSky = K;
})(typeof window !== 'undefined' ? window : globalThis);
