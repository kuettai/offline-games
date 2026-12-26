// Pip Rails: draft a B map from a world's A map (v1.212.0). Dev-only, not shipped.
// The districts, the hub, the gaps, the extra links (bridges, ferry, stairs) and the gates stay; each landmark moves
// to another stop of its own district, the 4 starts move, the shapes are dealt again (11 of each, at most 3 of one
// shape in a district) and the flyovers move (the same number in cells and on gaps). A draft must pass every rule
// check of tests/logic-piprails-worlds.test.js (counts, one-stop corners, 2+ links a stop, 2+ ways a flyover,
// flyovers spread, from each start every shape card has a first move and a landmark is one stretch away).
// Run: node tools/piprails-mapb.js --map wilds [--seed 1] [--tries 3000] [--keep 12] [--moved 5] [--out <dir>]
// (--moved: at least this many of the 8 flyovers off A's spots)
// Writes the first --keep drafts that pass as <out>/<map>b-<n>.js (a data file like data/maps/<map>-b.js) and prints
// how far each moved from A. Sim each with tools/piprails-sim.js after copying it to data/maps/<map>-b.js.
'use strict';
const fs = require('fs');
const path = require('path');
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');

function arg(n, d) { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }
const MOVED = +arg('moved', 5), ID = arg('map', 'wilds'), TRIES = +arg('tries', 3000), KEEP = +arg('keep', 12), OUT = arg('out', path.join(process.env.KIROCREW_SCRATCH || '.', 'mapb'));
let seed = +arg('seed', 1) >>> 0 || 1;
function rnd() { seed ^= seed << 13; seed >>>= 0; seed ^= seed >> 17; seed ^= seed << 5; seed >>>= 0; return seed / 4294967296; }
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const A = R.MAPS[ID];
const W = A.W, H = A.H;
const dist = (c, r) => A.districts[r][c];
const pts = [];
for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) { const s = A.shapes[r][c]; if ('dkwbM'.includes(s)) pts.push([c, r]); }
const k = (p) => p[0] + ',' + p[1];
const corner = (p) => A.corners.includes(dist(p[0], p[1]));
const fixedMon = A.landmarks.filter((m) => m.excl);
const extraEnds = new Set((A.extra || []).flatMap((e) => [k(e.a), k(e.b)]));
const ring = new Set(A.hub.ring.map(k));
const cx = (W - 1) / 2, cy = (H - 1) / 2;
// the flyover spots with 2+ ways (links do not depend on the shapes): every crossing cell and gap as a flyover at once
const CROSS = (function () {
  const all = { id: ID + 'cross', diagonals: A.diagonals.map((row) => row.replace(/x/g, 'O')), flyPoints: [] };
  for (let r = 0; r < H; r++) for (let c = 0; c < W; c++) if (A.shapes[r][c] === '-' && !'.=K'.includes(A.districts[r][c])) all.flyPoints.push([c, r]);
  R.MAPS[all.id] = Object.assign({}, A, all);
  R.use(all.id);
  const out = { cells: [], gaps: [] };
  R.MAP.flys.forEach((f, n) => { if (R.MAP.links.filter((l) => l.flys.includes(n)).length >= 2) (f.gap ? out.gaps : out.cells).push([f.c, f.r]); });
  delete R.MAPS[all.id]; R.use('my');
  return out;
})();
const quarter = (x, y) => (x < cx ? 0 : 1) + (y < cy ? 0 : 2);

function draft() {
  // landmarks: each to another stop of its district (gates stay), 2+ points apart
  const mons = [], taken = new Set();
  for (const m of A.landmarks) {
    if (m.excl) { mons.push(Object.assign({}, m)); taken.add(k([m.c, m.r])); continue; }
    const d = dist(m.c, m.r);
    const opts = shuffle(pts.filter((p) => dist(p[0], p[1]) === d && !(p[0] === m.c && p[1] === m.r) && !taken.has(k(p)) && !corner(p) &&
      mons.every((q) => Math.max(Math.abs(q.c - p[0]), Math.abs(q.r - p[1])) >= 2)));
    if (!opts.length) return null;
    mons.push(Object.assign({}, m, { c: opts[0][0], r: opts[0][1] })); taken.add(k(opts[0]));
  }
  // starts: 4 stops, one a quarter, not A's, not a landmark, corner or hub-ring stop, 4+ points apart
  const starts = {}, used = [];
  for (const col of shuffle(R.COLORS.slice())) {
    const q = used.length;
    const opts = shuffle(pts.filter((p) => !taken.has(k(p)) && !corner(p) && !ring.has(k(p)) && !Object.values(A.starts).some((s) => s[0] === p[0] && s[1] === p[1]) &&
      !used.some((u) => quarter(u[0], u[1]) === quarter(p[0], p[1])) && used.every((u) => Math.hypot(u[0] - p[0], u[1] - p[1]) >= 4)));
    if (!opts.length) return null;
    starts[col] = opts[0]; used.push(opts[0]); taken.add(k(opts[0]));
    if (q > 3) return null;
  }
  // shapes: 11 of each on the other stops, at most 3 of one in a district
  const rest = pts.filter((p) => !mons.some((m) => m.c === p[0] && m.r === p[1]));
  if (rest.length !== 44) return null;
  const bag = shuffle([].concat(...'dkwb'.split('').map((s) => Array(11).fill(s))));
  const grid = A.shapes.map((row) => row.split('').map((ch) => ('dkwbM'.includes(ch) ? '?' : ch)));
  mons.forEach((m) => { grid[m.r][m.c] = 'M'; });
  const per = {};
  rest.forEach((p, i) => { grid[p[1]][p[0]] = bag[i]; const key = dist(p[0], p[1]) + bag[i]; per[key] = (per[key] || 0) + 1; });
  if (Object.values(per).some((n) => n > 3)) return null;
  // flyovers: as many cells and gap points as A; cells from A's crossing cells ('x' and 'O')
  const nO = A.diagonals.join('').split('O').length - 1, nG = (A.flyPoints || []).length;
  const pick = shuffle(CROSS.cells.slice()).slice(0, nO);
  const diag = A.diagonals.map((row, r) => row.split('').map((ch, c) => (ch === 'O' ? 'x' : ch)));
  pick.forEach((p) => { diag[p[1]][p[0]] = 'O'; });
  const flyPoints = shuffle(CROSS.gaps.slice()).slice(0, nG);
  // most flyovers move: at least MOVED of the 8 are not on a spot of A's
  const was = new Set(A.diagonals.flatMap((row, r) => row.split('').map((ch, c) => (ch === 'O' ? (c + 0.5) + ',' + (r + 0.5) : null))).filter(Boolean).concat((A.flyPoints || []).map((q) => q[0] + ',' + q[1])));
  if (pick.map((q) => (q[0] + 0.5) + ',' + (q[1] + 0.5)).concat(flyPoints.map((q) => q[0] + ',' + q[1])).filter((x) => !was.has(x)).length < MOVED) return null;
  return {
    shapes: grid.map((row) => row.join('')), diagonals: diag.map((row) => row.join('')), flyPoints,
    landmarks: mons.map((m) => { const o = { c: m.c, r: m.r, id: m.id, name: m.name }; if (m.excl) o.excl = true; return o; }), starts
  };
}

// every rule check of the worlds test, on draft T (registered as map tid)
function ok(tid) {
  R.use(tid);
  const M = R.MAP, D = R.DATA, sh = { d: 0, k: 0, w: 0, b: 0 };
  M.stops.forEach((s) => { if (s.sym) sh[s.sym]++; });
  if (M.stops.length !== 53 || 'dkwb'.split('').some((s) => sh[s] !== 11) || M.stops.filter((s) => s.mon >= 0).length !== 8 || M.flys.length !== 8) return false;
  if (M.flys.some((f, n) => M.links.filter((l) => l.flys.includes(n)).length < 2)) return false;
  if (D.corners.split('').some((c) => M.stops.filter((s) => s.d === c).length !== 1)) return false;
  if (M.stops.some((s, i) => M.adj[i].length < 2)) return false;
  const f = M.flys, q = [0, 0, 0, 0];
  for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y) < 1.5) return false;
  f.forEach((p) => q[quarter(p.x, p.y)]++);
  if (q.some((n) => n < 1 || n > 3)) return false;
  for (const col of R.COLORS) {
    const S = R.newSheet(col, []);
    let mon = false;
    for (const t of R.SHAPES) {
      S.card = 'L' + t; S.step = 0;
      const ms = R.moves(S);
      if (!ms.some((m) => M.stops[m.to].sym === t || M.stops[m.to].mon >= 0)) return false;
      if (ms.some((m) => M.stops[m.to].mon >= 0)) mon = true;
    }
    if (!mon) return false;
  }
  return true;
}

function text(T, n) {
  const q = (a) => '[\n' + a.map((s) => "      '" + s.replace(/\\/g, '\\\\') + "'").join(',\n') + '\n    ]';
  return `// Pip Rails: ${A.name} B, the night map of ${A.name} (v1.212.0). Tables only; the rest (districts, names, rule) is
// ${A.name}'s (data/maps/${ID}.js). Drafted by tools/piprails-mapb.js (seed ${arg('seed', 1)}, draft ${n}): the landmarks, starts, shapes and flyovers moved.
(function (root) {
  'use strict';
  var M = {
    id: '${ID}b', base: '${ID}', ver: 1, name: '${A.name} B', night: true,
    bands: ${JSON.stringify(A.bands).replace(/,/g, ', ')},
    shapes: ${q(T.shapes)},
    diagonals: ${q(T.diagonals)},
    flyPoints: ${JSON.stringify(T.flyPoints)},
    landmarks: [
${T.landmarks.map((m) => '      { ' + Object.keys(m).map((key) => key + ': ' + (typeof m[key] === 'string' ? "'" + m[key].replace(/'/g, "\\'") + "'" : m[key])).join(', ') + ' }').join(',\n')}
    ],
    starts: { ${R.COLORS.map((c) => c + ': ' + JSON.stringify(T.starts[c])).join(', ')} }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
`;
}

fs.mkdirSync(OUT, { recursive: true });
let kept = 0, tried = 0;
for (; tried < TRIES && kept < KEEP; tried++) {
  const T = draft();
  if (!T) continue;
  const tid = ID + 'tmp' + tried;
  R.MAPS[tid] = Object.assign({}, A, T, { id: tid });
  const pass = ok(tid);

  delete R.MAPS[tid]; R.use('my'); R.forget(tid);
  if (!pass) continue;
  kept++;
  fs.writeFileSync(path.join(OUT, ID + 'b-' + kept + '.js'), text(T, kept));
}
R.use('my');
console.log(JSON.stringify({ map: ID, tried, kept, out: OUT }));
