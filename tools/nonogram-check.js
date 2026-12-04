// Dev tool, not shipped: checks every Nonogram picture in games/nonogram/pictures.js.
// Run: node tools/nonogram-check.js [--fix]
// Prints each picture that line logic cannot solve alone, or whose row clues are too wide
// to fit at 320 px. With --fix it also prints a nearby picture that does solve: it
// flips one unsolved cell at a time (the flip that leaves fewest unknown cells),
// giving a newly filled cell its neighbour's colour. Copy the rows back by hand.
const N = require('../games/nonogram/nonogram.js');
require('../games/nonogram/pictures.js');
const FIX = process.argv.includes('--fix');
const WIDE = { 5: 3, 10: 5, 15: 4, 20: 5 };

function unknowns(grid, n) {
  const r = N.solve(N.clues(grid, n), n);
  return r.status === 'solved' ? 0 : r.grid.filter((x) => x === -1).length;
}
function fix(pic) {
  const n = pic.size, rows = pic.rows.map((s) => s.split(''));
  const grid = () => rows.flat().map((ch) => (ch === '.' ? 0 : 1));
  for (let step = 0; step < 12; step++) {
    const g = grid();
    if (N.lineSolvable(g, n)) return rows.map((r) => r.join(''));
    const st = N.solve(N.clues(g, n), n).grid;
    let best = null;
    for (let i = 0; i < n * n; i++) {
      if (st[i] !== -1) continue;
      const h = g.slice(); h[i] = 1 - h[i];
      const u = unknowns(h, n);
      if (!best || u < best.u) best = { i, u };
    }
    const r = (best.i / n) | 0, c = best.i % n;
    if (rows[r][c] === '.') {
      const near = [[r, c - 1], [r, c + 1], [r - 1, c], [r + 1, c]].map(([a, b]) => (rows[a] || [])[b]).find((x) => x && x !== '.');
      rows[r][c] = near || 'k';
    } else rows[r][c] = '.';
  }
  return null;
}

let bad = 0;
const counts = {};
for (const p of N.PICTURES) {
  counts[p.size] = (counts[p.size] || 0) + 1;
  const ok = N.lineSolvable(p.grid, p.size);
  const w = Math.max(...N.clues(p.grid, p.size).rows.map((r) => r.length));   // row clues sit beside the grid
  if (ok && w <= WIDE[p.size]) continue;
  bad++;
  console.log(`${p.size}x${p.size} #${counts[p.size]} ${p.title}: ${ok ? 'solves' : 'STUCK (' + unknowns(p.grid, p.size) + ' unknown)'}, widest row clue ${w}`);
  if (FIX && !ok) {
    const f = fix(p);
    console.log(f ? '  fix: ' + JSON.stringify(f) : '  no fix in 12 flips');
    if (f) f.forEach((r, i) => console.log('   ' + p.rows[i] + '   ' + r));
  }
}
console.log(JSON.stringify(counts), bad ? bad + ' to fix' : 'all pictures solve by line logic');
process.exit(bad ? 1 : 0);
