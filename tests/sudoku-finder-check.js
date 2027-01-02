// Shared by tests/logic-sudoku-sky.test.js and tests/logic-sudoku-xy.test.js: walk list puzzles (Hard to Extreme) with the
// Learn stepper and, at every step, run a finder on notes a player could hold (the right candidates, plus stale extra
// notes, plus some cells with no notes). No clear may ever take a cell's right digit. Not shipped.
const St = require('../games/sudoku/sudoku-steps.js');
const Su = require('../games/sudoku/sudoku.js');
['hard', 'expert', 'master', 'extreme'].forEach((n) => require('../games/sudoku/lists/' + n + '.js'));

function rng(seed) { return () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }; }
// -> { checked, found, wrong: [text] }
module.exports = function check(F, perList) {
  const out = { checked: 0, found: 0, wrong: [] }, r = rng(7);
  ['hard', 'expert', 'master', 'extreme'].forEach((lv) => {
    const L = globalThis.SudokuLists[lv];
    for (let i = 0; i < perList; i++) {
      const puz = L[(i * 37) % L.length].split('').map(Number), sol = Su.solve(puz.slice()).solution;
      St.walk(puz, (g, c) => {
        for (let pass = 0; pass < 3; pass++) {
          const values = Array.from(g), notes = Array.from(c);
          for (let x = 0; x < 81; x++) {
            if (pass >= 1 && !values[x] && r() < 0.15) notes[x] |= 1 << (1 + ((r() * 9) | 0));   // a stale extra note
            if (pass >= 1 && values[x] && r() < 0.1) notes[x] = 0x3FE;                          // notes left under a digit
            if (pass === 2 && !values[x] && r() < 0.1) notes[x] = 0;                              // no notes yet
          }
          // a stale note of a digit already placed in the cell's own row (a player who has not cleaned up yet)
          for (let x = 0; x < 81; x++) {
            if (pass < 1 || values[x] || !notes[x] || r() > 0.2) continue;
            const y = (x / 9 | 0) * 9 + ((r() * 9) | 0);
            if (values[y]) notes[x] |= 1 << values[y];
          }
          const list = F.find(values, notes);
          out.checked++;
          if (list.length) out.found++;
          list.forEach((f) => f.clear.forEach((e) => {
            if (values[e[0]] || !notes[e[0]]) out.wrong.push(lv + ' ' + i + ': clears a filled or bare cell ' + e[0]);
            if (e[1] & (1 << sol[e[0]])) out.wrong.push(lv + ' ' + i + ': cell ' + e[0] + ' loses its right digit ' + sol[e[0]]);
          }));
        }
      });
    }
  });
  return out;
};
