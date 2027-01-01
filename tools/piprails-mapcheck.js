// Pip Rails map check (v4 of Malaysia; spread, v1.329.0): the balance numbers of a map, read the way the Paris board was measured
// (offline-apps-design/next-station/malaysia-v4/REPORT.md), and four fails the owner found in play:
//   starts  a start without a stop of each of the 4 shapes one link away, so some first card has no shape stop to go
//           to (landmarks and the hub do not count); the Paris board gives all 4 at every start. shapes2 (within 2
//           links) is reported too.
//   cluster a shape stop where half or more of its links go to its own shape and there are as many of them as the
//           deck has cards of that shape (2: a Local and an Express): a run of 3 of one shape with few ways out, which
//           needs both cards of it in one round (Malaysia ver 3, 3 Wau along row 0). The Paris board has stops with 2
//           neighbours of their own shape, but each has 6-8 links, so none is a cluster.
//   hub     fewer hub exits (links out of the hub) than the floor (default 12, the Paris board's count)
//   spread  landmarks bunched in some districts and missing in others (Malaysia ver 4: Tioman 2, Johor next to it 0):
//           among the main districts, and among the corners, the most and the fewest landmarks differ by 1 at most, so
//           with 8 landmarks on 8 main districts each holds one. A map rule's own landmarks (excl: Banner Realms's 2
//           gates on the Rimewall) do not count: they sit where the rule needs them.
// Dev-only, not shipped. Run: node tools/piprails-mapcheck.js [--map <id>] [--file <table.js>] [--floor 12] [--json]
'use strict';
const path = require('path');
const G = path.join(__dirname, '..', 'games', 'piprails', 'logic');
const R = require(path.join(G, 'map.js'));
require(path.join(G, 'rules.js'));

// how many cards of each shape the deck holds (R.CARDS)
function deck(R) { const n = {}; R.SHAPES.forEach((t) => { n[t] = R.CARDS.filter((c) => c.t === t).length; }); return n; }

// The numbers of the map in play (R.use first).
function measure(R, floor) {
  const M = R.MAP, D = R.DATA, sh = { d: 0, k: 0, w: 0, b: 0 }, dk = deck(R);
  M.stops.forEach((s) => { if (s.sym) sh[s.sym]++; });
  const nb = (i) => M.adj[i].map((l) => R.other(M.links[l], i));
  let sea = 0;
  D.districts.forEach((row) => { for (const ch of row) if (ch === '.') sea++; });
  const real = M.stops.filter((s) => !s.hub);
  const deg = real.map((s) => M.adj[s.id].length);
  // links between two shape stops, and how many join the same shape
  let ss = 0, same = 0;
  M.links.forEach((l) => { const a = M.stops[l.a], b = M.stops[l.b]; if (a.sym && b.sym) { ss++; if (a.sym === b.sym) same++; } });
  const crossings = M.links.reduce((t, l) => t + l.no.length, 0) / 2;
  // a shape stop next to 2+ stops of its own shape, where the deck has no more cards of that shape than that
  const clusters = [];
  real.forEach((s) => {
    if (!s.sym) return;
    const n = nb(s.id).filter((j) => M.stops[j].sym === s.sym).length;
    const links = M.adj[s.id].length;
    if (n >= 2 && n >= dk[s.sym] && 2 * n >= links) clusters.push({ at: s.c + ',' + s.r, shape: s.sym, same: n, links: links, deck: dk[s.sym] });
  });
  const maxSame = Math.max(0, ...real.filter((s) => s.sym).map((s) => nb(s.id).filter((j) => M.stops[j].sym === s.sym).length));
  // the hub: guides into it (ring points), links out of it, the distinct stops it reaches
  const hubExits = M.adj[M.hub].length;
  const hubStops = new Set(nb(M.hub)).size;
  // starts: shapes one link away and within two links (landmarks and the hub do not count), distance to the hub
  const starts = R.COLORS.map((col) => {
    const st = M.starts[col], s0 = M.stops[st];
    const n1 = new Set(nb(st)), n2 = new Set();
    n1.forEach((a) => nb(a).forEach((b) => { if (b !== st) n2.add(b); }));
    const syms = (set) => [...new Set([...set].map((i) => M.stops[i].sym).filter(Boolean))].sort().join('');
    const hx = M.stops[M.hub].x, hy = M.stops[M.hub].y;
    const s2 = syms(new Set([...n1, ...n2]));
    return { col, at: s0.c + ',' + s0.r, shape: s0.sym, links: n1.size, shapes1: syms(n1), shapes2: s2, missing: R.SHAPES.filter((t) => !s2.includes(t)).join(''),
      hubDist: Math.max(Math.abs(s0.x - hx), Math.abs(s0.y - hy)) };
  });
  const fails = [];
  starts.forEach((x) => {
    const miss = R.SHAPES.filter((t) => !x.shapes1.includes(t));
    if (miss.length) fails.push('starts: ' + x.col + ' at ' + x.at + ' has no ' + miss.map((t) => D.shapeNames[t]).join(', ') + ' one link away' + (x.missing ? ' (none within 2 links: ' + x.missing + ')' : ''));
  });
  clusters.forEach((x) => fails.push('cluster: ' + D.shapeNames[x.shape] + ' at ' + x.at + ': ' + x.same + ' of its ' + x.links + ' links go to ' + D.shapeNames[x.shape] + ', the deck has ' + x.deck));
  if (hubExits < floor) fails.push('hub: ' + hubExits + ' exits, under the floor of ' + floor);
  // landmarks a district (the rule's own, excl, not counted), per kind: the main districts and the corners
  const perDistrict = {};
  (D.mains + D.corners).split('').forEach((k) => { perDistrict[k] = 0; });
  real.forEach((s) => { if (s.mon >= 0 && !s.excl && perDistrict[s.d] != null) perDistrict[s.d]++; });
  [['main', D.mains], ['corner', D.corners]].forEach(([kind, ks]) => {
    const n = ks.split('').map((k) => perDistrict[k]), hi = Math.max(...n), lo = Math.min(...n);
    if (hi - lo > 1) fails.push('spread: ' + ks.split('').filter((k, i) => n[i] === hi).map((k) => D.names[k]).join(', ') + ' ' + hi + ' landmarks, ' +
      ks.split('').filter((k, i) => n[i] === lo).map((k) => D.names[k]).join(', ') + ' ' + lo + ' (' + kind + ' districts differ by 1 at most)');
  });
  return {
    map: R.MAP_ID, W: D.W, H: D.H, stops: real.length, shapes: sh, landmarks: real.filter((s) => s.mon >= 0).length,
    flyovers: M.flys.length, flyCells: M.flys.filter((f) => !f.gap).length, flyGaps: M.flys.filter((f) => f.gap).length,
    gaps: M.gaps.length, sea, links: M.links.length, linksPerStop: +(deg.reduce((a, b) => a + b, 0) / deg.length).toFixed(2),
    minLinks: Math.min(...deg), crossings, sameShapeLinks: same, shapeLinks: ss, sameShapePct: +(100 * same / (ss || 1)).toFixed(1), maxSameNeighbours: maxSame,
    hubRing: D.hub.ring.length, hubExits, hubStops, perDistrict, starts, start1All4: starts.filter((x) => x.shapes1.length === 4).length,
    clusters, fails
  };
}

function check(R, id, floor) { R.use(id); return measure(R, floor == null ? 12 : floor); }
// a table that is not one of the game's maps (the Paris photo transcription): add it under its id, then measure
function checkTable(R, T, floor) { R.MAPS[T.id] = T; R.forget(T.id); R.MAP_ID = null; return check(R, T.id, floor); }

function line(x) {
  const st = x.starts.map((s) => s.col[0] + ':' + s.shapes1.length + '/' + s.shapes2.length).join(' ');
  return [x.map.padEnd(8), String(x.stops).padEnd(4), Object.values(x.shapes).join('/').padEnd(12), String(x.landmarks).padEnd(3), (x.flyCells + '+' + x.flyGaps).padEnd(4),
    String(x.gaps).padEnd(4), String(x.sea).padEnd(4), String(x.links).padEnd(4), String(x.linksPerStop).padEnd(5), String(x.crossings).padEnd(5),
    (x.sameShapePct + '%').padEnd(6), String(x.maxSameNeighbours).padEnd(4), (x.hubExits + '/' + x.hubRing).padEnd(6), st.padEnd(20), x.fails.length ? 'FAIL ' + x.fails.length : 'ok'].join(' ');
}
const A = { measure, check, checkTable, deck, line };
if (require.main !== module) { module.exports = A; return; }
function arg(n, d) { const i = process.argv.indexOf('--' + n); return i < 0 ? d : process.argv[i + 1]; }
const floor = +arg('floor', 12), file = arg('file', null), one = arg('map', null);
const out = file ? [checkTable(R, require(path.resolve(file)), floor)] : (one ? [one] : R.ALL_IDS).map((id) => check(R, id, floor));
if (process.argv.includes('--json')) console.log(JSON.stringify(out, null, 1));
else {
  console.log('map      stop shapes d/k/w/b lm  fly  gap  sea  link l/st  cross same%  max  hub    starts 1/2 shapes    result');
  out.forEach((x) => { console.log(line(x)); x.fails.forEach((f) => console.log('   ' + f)); });
}
process.exitCode = out.some((x) => x.fails.length) ? 1 : 0;
