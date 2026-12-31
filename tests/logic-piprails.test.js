// Pip Rails: Malaysia rules (Paris mechanics on our own map). Run: node --test tests/logic-piprails.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');
require('../games/piprails/logic/score.js');
const MAP = R.MAP;

const at = (c, r) => (c === 'K' ? MAP.hub : R.stopAt(c, r));
function link(p, q) {
  const a = Array.isArray(p) ? at(p[0], p[1]) : at(p), b = Array.isArray(q) ? at(q[0], q[1]) : at(q);
  const l = MAP.links.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  assert.ok(l, 'no link ' + JSON.stringify([p, q]));
  return l.id;
}
const path = (pts) => pts.slice(1).map((p, i) => link(pts[i], p));
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test('map: Paris density: 52 stops + KL Sentral on 10 x 10, 44 empty points, 13 districts, 8 landmarks, 8 flyovers', () => {
  const ds = new Set(MAP.stops.map((s) => s.d));
  assert.equal(ds.size, 13);
  assert.equal(MAP.stops.filter((s) => s.mon >= 0).length, 8);
  assert.equal(MAP.flys.length, 8);
  assert.equal(MAP.flys.filter((f) => f.gap).length, 4, '4 flyovers sit on a gap, 4 in a cell');
  assert.equal(MAP.stops.filter((s) => s.hub).length, 1);
  assert.equal(MAP.stops.length, 53);
  const sea = R.DATA.districts.join('').split('.').length - 1;
  assert.equal(MAP.gaps.length + sea, 44, 'empty points: gaps + sea');
  assert.deepEqual(Object.keys(MAP.starts).sort(), ['blue', 'green', 'orange', 'purple']);
  const n = { d: 0, k: 0, w: 0, b: 0 };
  MAP.stops.forEach((s) => { if (s.sym) n[s.sym]++; });
  assert.deepEqual(n, { d: 11, k: 11, w: 11, b: 11 });
  // Every stop can be reached: the link graph is connected; every stop has 2 or more links.
  const seen = new Set([0]), q = [0];
  while (q.length) { const s = q.pop(); MAP.adj[s].forEach((id) => { const t = R.other(MAP.links[id], s); if (!seen.has(t)) { seen.add(t); q.push(t); } }); }
  assert.equal(seen.size, MAP.stops.length);
  MAP.stops.forEach((s) => assert.ok(MAP.adj[s.id].length >= 2, R.stopName(s.id)));
  // Each flyover: exactly 2 links pass it, and they cross there but do not block each other.
  MAP.flys.forEach((f, i) => {
    const ls = MAP.links.filter((l) => l.flys.includes(i));
    assert.equal(ls.length, 2, 'flyover ' + i);
    assert.ok(!ls[0].no.includes(ls[1].id));
  });
});

test('corners: each corner district is one grid point with one stop (one shape), like Paris', () => {
  const pts = { A: [0, 0], B: [9, 0], C: [0, 9], E: [9, 9] };
  const shapes = new Set();
  for (const d of 'ABCE') {
    const st = MAP.stops.filter((s) => s.d === d);
    assert.equal(st.length, 1, d);
    assert.deepEqual([st[0].c, st[0].r], pts[d]);
    assert.ok(st[0].sym, d + ' has a shape');
    shapes.add(st[0].sym);
    assert.equal(R.DATA.districts.join('').split(d).length - 1, 1, d + ' is one point');
  }
  assert.equal(shapes.size, 4, 'the 4 corners have 4 different shapes');
});

test('gaps: a stretch runs straight through empty points to the next stop, never past a stop', () => {
  // Ketupat (2,2) to Bunga Raya (4,2): straight through the gap (3,2) (map ver 4).
  const l = MAP.links[link([2, 2], [4, 2])];
  assert.deepEqual(l.via, [[3, 2]]);
  assert.equal(R.stopAt(3, 2), -1, '(3,2) is a gap');
  // A long one: the Durian (6,1) down to the Ketupat stop (6,4), through 2 gaps.
  assert.deepEqual(MAP.links[link([6, 1], [6, 4])].via, [[6, 2], [6, 3]]);
  // Never past a stop: Langkawi (0,0) links to (2,0), not on to (4,0).
  link([0, 0], [2, 0]);
  assert.ok(!MAP.links.some((x) => (x.a === at(0, 0) && x.b === at(4, 0)) || (x.b === at(0, 0) && x.a === at(4, 0))));
  // The sea stops a guide: no link east of Bunga Raya (8,3) (the sea at (9,3)).
  assert.ok(MAP.adj[at(8, 3)].every((id) => { const t = MAP.stops[R.other(MAP.links[id], at(8, 3))]; return !(t.r === 3 && t.c > 8); }));
  // KL Sentral links out through a gap too: to Durian (2,4) through (3,4).
  assert.deepEqual(MAP.links[link('K', [2, 4])].via, [[3, 4]]);
  // Every link: the points it passes are gaps, in a straight line.
  MAP.links.forEach((x) => x.via.forEach((p) => assert.equal(R.stopAt(p[0], p[1]), -1)));
});

test('gaps: two tracks may not cross at a gap; at a flyover gap they may', () => {
  // (3,0)-(3,3) and (2,2)-(4,2) both pass the gap (3,2).
  const T = { lines: [[link([3, 0], [3, 3])], [link([2, 2], [4, 2])]] };
  assert.ok(MAP.links[T.lines[0][0]].no.includes(T.lines[1][0]), 'they block each other');
  // the gap (2,3) is a flyover: (2,2)-(2,4) and (1,3)-(3,3) may both be drawn
  const a = link([2, 2], [2, 4]), b = link([1, 3], [3, 3]);
  assert.ok(!MAP.links[a].no.includes(b));
  assert.deepEqual(R.flyovers([[a], [b]]), { once: 0, twice: 1, pts: 6 });
  // in play: line 1 drew (1,3)-(3,3); line 2 from (2,2) may still go down through the flyover gap
  const P = R.newSheet('blue'); P.round = 1; P.order = ['blue', 'green', 'orange', 'purple'];
  P.lines[0] = [b]; P.lines[1] = [link([1, 1], [2, 2])];
  R.pick(P, 'Ld');
  assert.ok(R.moves(P).some((m) => m.link === a), 'through the flyover gap');
  // while a plain gap blocks: line 1 drew (2,2)-(4,2); line 2 at (3,3) cannot go up through (3,2)
  const Q = R.newSheet('blue'); Q.round = 1; Q.order = ['blue', 'blue', 'orange', 'purple'];
  Q.lines[0] = [link([2, 2], [4, 2])]; Q.lines[1] = [link([3, 3], [3, 5])];
  R.pick(Q, 'Lj');
  assert.ok(R.moves(Q).every((m) => m.link !== link([3, 0], [3, 3])), 'blocked at the gap (3,2)');
});

test('cards: 11, 6 Local (4 shapes, Jalan-Jalan, Simpang) and 5 Express (4 shapes, Jalan-Jalan)', () => {
  assert.equal(R.CARDS.length, 11);
  assert.equal(R.CARDS.filter((c) => c.kind === 'local').length, 6);
  assert.equal(R.CARDS.filter((c) => c.kind === 'express').length, 5);
  assert.equal(R.cardName('Ls'), 'Simpang'); assert.equal(R.cardName('Lb'), 'Bunga Raya');
  assert.equal(R.cardName('Ej'), 'Jalan-Jalan');
  assert.equal(R.cardName('Ld'), 'Durian');
});

test('pencils: the first pick sets the order, Blue Green Orange Purple round', () => {
  assert.deepEqual(R.order('orange'), ['orange', 'purple', 'blue', 'green']);
  assert.deepEqual(R.newSheet('blue').order, ['blue', 'green', 'orange', 'purple']);
});

test('legal moves: first segment from the start, to the card shape, a landmark or KL Sentral', () => {
  for (const col of R.COLORS) for (const sym of R.SHAPES) {
    const S = R.newSheet(col);
    assert.ok(R.pick(S, 'L' + sym));
    const ms = R.moves(S);
    ms.forEach((m) => {
      assert.equal(m.from, MAP.starts[col]);
      const t = MAP.stops[m.to];
      assert.ok(t.sym === sym || t.mon >= 0 || t.hub, col + ' ' + sym + ' -> ' + R.stopName(m.to));
    });
    // every linked stop with that shape is offered
    const want = MAP.adj[MAP.starts[col]].filter((id) => { const t = MAP.stops[R.other(MAP.links[id], MAP.starts[col])]; return t.sym === sym || t.mon >= 0 || t.hub; });
    assert.equal(ms.length, want.length);
  }
});

test('legal moves: from either end only, no loops, no link twice', () => {
  const S = R.newSheet('blue');           // start (6,7)
  S.lines[0] = path([[6, 7], [4, 7], [2, 7]]);
  S.spent = ['Lw']; R.pick(S, 'Lj');       // Jalan-Jalan: any stop
  const from = new Set(R.moves(S).map((m) => m.from));
  assert.deepEqual([...from].sort(), [at(6, 7), at(2, 7)].sort(), 'only the two ends');
  assert.ok(R.moves(S).every((m) => m.to !== at(4, 7)), 'no loop back onto the line');
  // A later line may not draw a link an earlier line drew.
  const T = R.newSheet('blue'); T.round = 1; T.lines[0] = path([[6, 1], [6, 4]]);
  R.pick(T, 'Lj');
  assert.ok(R.moves(T).every((m) => m.link !== T.lines[0][0]));
});

test('no crossing: a flyover cell lets its two diagonals cross', () => {
  const F = R.newSheet('blue'); F.round = 1;
  F.lines[0] = [link([2, 6], [4, 8])];          // cell (3,7) is a flyover
  F.lines[1] = [link([4, 7], [6, 7])];
  R.pick(F, 'Lj');
  assert.ok(R.moves(F).some((m) => m.link === link([4, 7], [3, 8])), 'flyover: the other diagonal may cross');
  // A diagonal never crosses a track through a gap: (6,6)-(4,8) crosses (4,7)-(6,7) at the gap (5,7).
  assert.ok(MAP.links[link([6, 6], [4, 8])].no.includes(link([4, 7], [6, 7])));
});

test('KL Sentral: any card reaches it; in once and out once; a Simpang may leave a second way', () => {
  const S = R.newSheet('blue');
  S.lines[0] = path([[6, 7], [6, 6], 'K']);
  for (const sym of R.SHAPES) {
    const T = R.load(JSON.parse(JSON.stringify(S))); R.pick(T, 'E' + sym);
    assert.ok(R.moves(T).some((m) => m.from === MAP.hub), 'out of KL Sentral with ' + sym);
  }
  S.lines[0] = path([[6, 7], [6, 6], 'K', [3, 3]]);
  R.pick(S, 'Lj');
  assert.ok(R.moves(S).every((m) => m.from !== MAP.hub), 'KL Sentral is not an end now');
  const B = R.newSheet('blue'); B.lines[0] = path([[6, 7], [6, 6], 'K', [3, 3]]);
  R.pick(B, 'Ls'); R.pick(B, 'Lj');
  assert.ok(R.moves(B).some((m) => m.from === MAP.hub), 'a Simpang leaves KL Sentral a second way');
  B.lines[0].push(link('K', [5, 3]));
  B.branch = true;
  assert.ok(R.moves(B).every((m) => m.from !== MAP.hub), 'never a fourth way');
});

test('Simpang: the next card may start from any stop of the line; then 3 ends', () => {
  const S = R.newSheet('blue');
  S.lines[0] = path([[6, 7], [4, 7], [2, 7]]);
  R.pick(S, 'Ls');
  assert.equal(S.card, null);
  assert.ok(S.branch);
  assert.ok(!R.canPick(S, 'Ls'));
  R.pick(S, 'Lj');
  const m = R.moves(S).find((x) => x.from === at(4, 7) && MAP.stops[x.to].mon < 0);
  assert.ok(m, 'branch from the middle');
  R.draw(S, m.link);
  assert.equal(R.ends(S).length, 3);
  assert.equal(S.branch, false);
});

test('Jalan-Jalan (Paris Free Entry / Guided Tour): any stop; or to a landmark, then one more stretch from it to any stop', () => {
  // Worked example 1 (map ver 4). Blue line: Bunga Raya (6,7) - Durian (7,6). Jalan-Jalan: Durian -> Gunung Ledang
  // (8,6), then Gunung Ledang -> the Wau stop (9,5): 2 stretches from one card.
  const S = R.newSheet('blue');
  S.lines[0] = path([[6, 7], [7, 6]]);
  R.pick(S, 'Ej');
  const toPeak = R.moves(S).find((m) => m.to === at(8, 6));
  assert.ok(toPeak, 'Gunung Ledang reachable');
  R.draw(S, toPeak.link);
  assert.equal(S.step, 1, 'one more stretch');
  assert.equal(S.card, 'Ej', 'the same card');
  assert.deepEqual(R.ends(S), [at(8, 6)], 'it must leave the landmark');
  const nx = R.moves(S);
  assert.ok(nx.length > 0 && nx.every((m) => m.from === at(8, 6)));
  // the second stretch ignores shapes: a Wau, a Ketupat... any stop next along a guide
  assert.ok(new Set(nx.map((m) => MAP.stops[m.to].sym)).size >= 2);
  R.draw(S, nx.find((m) => m.to === at(9, 5)).link);
  assert.equal(S.card, null);
  assert.deepEqual(R.lineStops(S, 0).sort((a, b) => a - b), [at(6, 7), at(7, 6), at(8, 6), at(9, 5)].sort((a, b) => a - b));
  // Worked example 2. The same line, Jalan-Jalan: Durian (7,6) -> Gunung Ledang (8,6), then Gunung Ledang -> Taman
  // Negara (8,5): the second stretch reaching a landmark gives no third one.
  const T = R.newSheet('blue'); T.lines[0] = path([[6, 7], [7, 6]]); R.pick(T, 'Lj');
  R.draw(T, link([7, 6], [8, 6]));
  assert.equal(T.step, 1);
  R.draw(T, link([8, 6], [8, 5]));
  assert.equal(T.card, null, 'done after 2');
  assert.equal(R.lineScore(T.lines[0]).mons, 2);
  // Go anywhere: to a plain stop, done after one.
  const P = R.newSheet('blue'); R.pick(P, 'Lj');
  const plain = R.moves(P).find((m) => MAP.stops[m.to].mon < 0);
  assert.ok(MAP.stops[plain.to].sym, 'a shape stop');
  R.draw(P, plain.link); assert.equal(P.card, null);
  // A shape card may reach a landmark (any card goes there) but gives no extra stretch.
  const K = R.newSheet('blue'); K.lines[0] = path([[6, 7], [7, 6]]); R.pick(K, 'Lb');
  R.draw(K, link([7, 6], [8, 6])); assert.equal(K.card, null); assert.equal(K.step, 0);
  // The extra stretch is optional: Skip ends the card.
  const O = R.newSheet('blue'); O.lines[0] = path([[6, 7], [7, 6]]); R.pick(O, 'Lj'); R.draw(O, link([7, 6], [8, 6])); assert.ok(R.skip(O)); assert.equal(O.card, null);
  assert.equal(O.lines[0].length, 2);
});

test('round end: the 5th Express card, after its segment; Local cards never end it', () => {
  const S = R.newSheet('green');
  ['Ld', 'Lk', 'Lw', 'Lb', 'Lj', 'Ed', 'Ek', 'Ew', 'Eb'].forEach((id) => {
    assert.ok(R.pick(S, id), id);
    if (S.card) R.skip(S);
    assert.equal(S.phase, 'play', id);
  });
  assert.equal(R.expressSpent(S), 4);
  R.pick(S, 'Ej');
  assert.equal(S.phase, 'play', 'still drawing the last card');
  const m = R.moves(S)[0]; R.draw(S, m.link);
  if (S.step === 1) R.skip(S);
  assert.equal(S.phase, 'roundEnd');
  assert.ok(R.nextRound(S));
  assert.equal(S.round, 1); assert.deepEqual(S.spent, []);
  // a round of 5 cards: all Express first
  const T = R.newSheet('green'); ['Ed', 'Ek', 'Ew', 'Eb', 'Ej'].forEach((id) => { R.pick(T, id); R.skip(T); });
  assert.equal(T.phase, 'roundEnd');
  for (let i = 1; i < 4; i++) { R.nextRound(T); ['Ed', 'Ek', 'Ew', 'Eb', 'Ej'].forEach((id) => { R.pick(T, id); R.skip(T); }); }
  R.nextRound(T); assert.equal(T.phase, 'over');
});

test('tiles: a spent card cannot be tapped again; Undo gives it back', () => {
  const S = R.newSheet('blue');
  R.pick(S, 'Ld'); R.skip(S);
  assert.ok(!R.canPick(S, 'Ld'));
  R.undo(S); assert.equal(S.card, 'Ld');
  R.undo(S); assert.deepEqual(S.spent, []); assert.ok(R.canPick(S, 'Ld'));
  assert.ok(!R.undo(S));
});

// A long line (map ver 4): Penang, Langkawi, along the top past Penang Hill and the Crystal Mosque, Kota Bharu, back
// west through Terengganu, down to KL Sentral.
const TOUR = () => path([[0, 1], [0, 0], [2, 0], [3, 0], [4, 0], [7, 0], [9, 0], [9, 1], [8, 1], [6, 1], [6, 4], 'K']);

test('line score worked example: 7 districts x 4 + 2 landmarks = 32', () => {
  const s = R.lineScore(TOUR());
  // Penang, Langkawi, Perak, Terengganu (4 stops: the most), Kota Bharu, Pahang, KL Sentral; Penang Hill, Crystal Mosque
  assert.deepEqual([s.districts, s.most, s.mons, s.total], [7, 4, 2, 32]);
  // second example: Batu Caves and a Ketupat in Selangor, a Bunga Raya in Negeri Sembilan, KL Sentral, a Ketupat in
  // Pahang, Gunung Ledang and a Wau in Tioman: 5 districts x 2 + 2 landmarks x 2 = 14
  const s2 = R.lineScore(path([[0, 5], [1, 5], [3, 5], 'K', [6, 4], [8, 6], [9, 5]]));
  assert.deepEqual([s2.districts, s2.most, s2.mons, s2.total], [5, 2, 2, 14]);
  assert.equal(R.lineScore([]).total, 0);
});

test('junctions: a stop on 2 / 3 / 4 lines scores 2 / 5 / 9', () => {
  const s = at(5, 2), ad = MAP.adj[s];
  assert.ok(ad.length >= 4);
  const lines = [[ad[0]], [ad[1]], [ad[2]], [ad[3]]];
  assert.equal(R.junctions(lines.slice(0, 2)).pts, 2);
  assert.equal(R.junctions(lines.slice(0, 3)).pts, 5);
  const j4 = R.junctions(lines);
  assert.equal(j4[4], 1);
  assert.equal(j4.pts, 9);
});

test('flyovers: 2 when one way is used, 6 when both are', () => {
  const k = MAP.links.filter((l) => l.flys.includes(0)).map((l) => l.id);
  assert.equal(k.length, 2);
  assert.deepEqual([R.flyovers([[k[0]]]).pts, R.flyovers([[k[0]], [k[1]]]).pts, R.flyovers([[k[0], k[1]]]).pts], [2, 6, 6]);
  assert.equal(R.flyovers([[link([0, 0], [2, 0])]]).pts, 0);
});

const fl = (n) => MAP.links.filter((l) => l.flys.includes(n)).map((l) => l.id);
test('goals: each of the 5, met and not met', () => {
  const tour = TOUR();
  assert.ok(R.goalMet('tour', [tour]));
  assert.ok(!R.goalMet('tour', [tour.slice(0, 5)]));
  const sl = path([[0, 5], [1, 5]]), nj = path([[3, 6], [5, 6]]), ti = path([[8, 7], [8, 8]]);
  assert.ok(R.goalMet('whole', [tour, sl, nj, ti]));
  assert.ok(!R.goalMet('whole', [tour, sl, nj]), 'no line in Tioman');
  const sights = [tour, sl, [link([4, 3], [3, 3])], [link([8, 5], [8, 6])]];   // hill, mosque, caves, castle, forest, peak
  assert.ok(R.goalMet('sights', sights));
  assert.ok(!R.goalMet('sights', sights.slice(0, 3)));   // 4 landmarks
  assert.ok(R.goalMet('fly', [fl(0), fl(1)]));
  assert.ok(!R.goalMet('fly', [fl(0), [fl(1)[0]]]));
  const hubs = [[], [], []];
  [at(5, 2), at(8, 1), at(2, 6)].forEach((s) => { MAP.adj[s].slice(0, 3).forEach((id, i) => hubs[i].push(id)); });
  assert.ok(R.goalMet('hubs', hubs));
  assert.ok(!R.goalMet('hubs', hubs.slice(0, 2)));
  const g = R.dealGoals(rng(3));
  assert.equal(g.length, 2); assert.notEqual(g[0], g[1]);
});

test('final score: lines + flyovers + junctions + 10 a goal; solo -10 with goals', () => {
  const S = R.newSheet('blue', ['tour', 'fly']);
  S.lines[0] = TOUR();                                   // 32; it passes the flyover gap (7,1) east-west
  S.lines[1] = [link([7, 0], [7, 2])];                  // Crystal Mosque - Durian: the flyover gap (7,1) north-south
  const F = R.finalScore(S, false);
  const l1 = R.lineScore(S.lines[1]);
  assert.deepEqual([l1.districts, l1.most, l1.mons, l1.total], [1, 2, 1, 4]);
  assert.equal(F.fly.pts, 6);             // one flyover used both ways
  assert.equal(F.junc.pts, 2);            // Crystal Mosque is on both lines
  assert.deepEqual(F.goals.map((g) => g.met), [true, false]);
  assert.equal(F.total, 32 + 4 + 6 + 2 + 10);
  assert.equal(R.finalScore(S, true).total, F.total - 10);
  assert.equal(F.best, 32);
  assert.equal(R.band(100).name, 'Last stop'); assert.equal(R.band(101).name, 'Back on track'); assert.equal(R.band(181).name, 'Rail master');
});

test('score highlight: a line shows its districts, its top district with the count, and its landmarks', () => {
  const S = R.newSheet('blue', ['tour', 'sights', 'whole', 'hubs', 'fly']);
  S.lines[0] = TOUR();
  S.lines[1] = [link([7, 0], [7, 2])];
  const H = R.highlight(S, { k: 'line', i: 0 });
  assert.deepEqual(H.lines, [0]);
  assert.deepEqual(H.districts.slice().sort(), ['A', 'B', 'H', 'K', 'P', 'R', 'T']);
  assert.equal(H.top.d, 'T'); assert.equal(H.top.n, 4); assert.equal(H.top.stops.length, 4);
  assert.deepEqual(H.stops.map((x) => R.stopName(x.id)).sort(), ['Crystal Mosque', 'Penang Hill']);
  assert.match(H.say, /^Line 1: 7 districts .*most stops 4 in Terengganu, 2 landmarks/);
  // round-end rows: one part each
  assert.equal(R.highlight(S, { k: 'line', i: 0, part: 'districts' }).top, null);
  assert.deepEqual(R.highlight(S, { k: 'line', i: 0, part: 'top' }).districts, ['T']);
  const m = R.highlight(S, { k: 'line', i: 0, part: 'mons' });
  assert.deepEqual([m.districts.length, m.stops.length], [0, 2]);
  // an empty line: nothing lit
  const E = R.highlight(S, { k: 'line', i: 3 });
  assert.deepEqual([E.lines, E.districts, E.top, E.stops], [[], [], null, []]);
});

test('score highlight: junctions with their line counts, flyovers used, and each goal', () => {
  const S = R.newSheet('blue', ['tour', 'sights', 'whole', 'hubs', 'fly']);
  S.lines[0] = TOUR();
  S.lines[1] = [link([7, 0], [8, 1])];   // Crystal Mosque - the Wau (8,1) of the tour, no flyover
  S.lines[2] = [link([7, 0], [7, 2])];   // Crystal Mosque - Durian: the flyover gap (7,1) north-south
  const J = R.highlight(S, { k: 'junc' });
  assert.deepEqual(J.stops.map((x) => [R.stopName(x.id), x.n]).sort(), [['Crystal Mosque', 3], ['Wau stop, Terengganu', 2]]);
  assert.deepEqual(J.lines, [0, 1, 2]);
  assert.match(J.say, /Crystal Mosque on 3 lines/);
  const f4 = MAP.flys.findIndex((f) => f.gap && f.c === 7 && f.r === 1);
  S.lines[2] = [];
  const F = R.highlight(S, { k: 'fly' });
  assert.deepEqual(F.flys, [{ id: f4, n: 1 }]);
  assert.deepEqual(F.lines, [0]);
  S.lines[2] = [link([7, 0], [7, 2])];
  assert.deepEqual(R.highlight(S, { k: 'fly' }).flys, [{ id: f4, n: 2 }]);
  assert.deepEqual(R.highlight(S, { k: 'goal', id: 'fly' }).flys, [{ id: f4, n: 2 }]);
  const T = R.highlight(S, { k: 'goal', id: 'tour' });
  assert.deepEqual(T.lines, [0]); assert.equal(T.districts.length, 7); assert.match(T.say, /met/);
  const W = R.highlight(S, { k: 'goal', id: 'whole' });
  assert.deepEqual(W.districts.slice().sort(), ['H', 'P', 'R', 'T']); assert.match(W.say, /not met: 4 of 8/);
  const Si = R.highlight(S, { k: 'goal', id: 'sights' });
  assert.equal(Si.stops.length, 2);
  assert.ok(Si.stops.every((x) => MAP.stops[x.id].mon >= 0));
  const Hu = R.highlight(S, { k: 'goal', id: 'hubs' });
  assert.deepEqual(Hu.stops.map((x) => x.n), [3]);
});

test('save and resume: the same sheet, the same moves, undo still works', () => {
  const S = R.newSheet('purple', ['hubs', 'sights']);
  R.pick(S, 'Ek'); const m = R.moves(S)[0]; if (m) R.draw(S, m.link); else R.skip(S);
  R.pick(S, 'Lj');
  const T = R.load(R.save(S));
  assert.ok(T);
  assert.deepEqual(R.moves(T), R.moves(S));
  assert.ok(R.undo(T)); assert.equal(T.card, null);
  assert.equal(R.load('{"v":2}'), null);
  // a sheet from the old map (v1.197.0: no map version) does not load
  const old = JSON.parse(R.save(S)); delete old.map;
  assert.equal(R.load(JSON.stringify(old)), null);
  assert.equal(R.load('not json'), null);
  assert.equal(R.load(JSON.stringify(Object.assign({}, S, { lines: [[99999], [], [], []] }))), null);
});

test('host deck: 11 cards; flips to the 5th Express; a Simpang shows the next card too; Back undoes both', () => {
  const H = R.newHost(rng(7));
  assert.equal(new Set(H.deck).size, 11);
  let flips = 0;
  while (!R.hostRoundOver(H)) {
    const got = R.hostFlip(H); flips++;
    if (R.card(got[0]).t === 'branch') { assert.equal(got.length, 2); }
  }
  assert.ok(flips >= 4 && flips <= 10);
  assert.equal(R.hostExpress(H), 5);
  assert.deepEqual(R.hostFlip(H), []);
  const n = H.n; R.hostBack(H); assert.ok(H.n < n);
  const B = { v: 1, round: 0, deck: ['Ls', 'Ld', 'Ek', 'Ew', 'Eb', 'Ed', 'Ej', 'Lk', 'Lw', 'Lb', 'Lj'], n: 0, over: false };
  assert.deepEqual(R.hostFlip(B), ['Ls', 'Ld']);
  R.hostBack(B); assert.equal(B.n, 0);
  R.hostNextRound(H, rng(8)); assert.equal(H.round, 1); assert.equal(H.n, 0);
});

test('a careful bot game ends after 4 rounds with a sane score', () => {
  const r = rng(11);
  const S = R.newSheet('green', []), H = R.newHost(r);
  while (S.phase !== 'over') {
    while (S.phase === 'play') {
      R.hostFlip(H).forEach((id) => R.pick(S, id));
      while (S.card) { const ms = R.moves(S); if (ms.length) R.draw(S, ms[Math.floor(r() * ms.length)].link); else R.skip(S); }
    }
    R.nextRound(S); R.hostNextRound(H, r);
  }
  const F = R.finalScore(S, true);
  assert.ok(F.total > 20 && F.total < 300, 'score ' + F.total);
  S.lines.forEach((L, i) => assert.ok(L.length >= 1, 'line ' + i));
});

test('map: every start reaches a stop of each shape on its first stretch, or a landmark (any card goes there)', () => {
  R.COLORS.forEach((col) => {
    const S = R.newSheet(col);
    R.SHAPES.forEach((t) => {
      S.card = 'L' + t; S.step = 0; S.mid = -1;
      const ms = R.moves(S).filter((m) => { const s = MAP.stops[m.to]; return s.sym === t || s.mon >= 0; });
      assert.ok(ms.length > 0, col + ' start cannot reach a ' + t + ' stop or a landmark on the first stretch');
    });
  });
  // map ver 4 (the owner: 'every starting point must reach all 4 shape options in its first moves, landmarks don't
  // count'): as on the Paris board, every start has a stop of each shape one stretch away
  R.COLORS.forEach((col) => {
    const S = R.newSheet(col);
    const shapes = new Set();
    R.SHAPES.forEach((t) => { S.card = 'L' + t; R.moves(S).forEach((m) => { const s = MAP.stops[m.to]; if (s.sym === t) shapes.add(t); }); });
    assert.equal(shapes.size, 4, col);
  });
});

test('host: cards left this round (flipped, still to come, Express count)', () => {
  const H = R.newHost(rng(3));
  let L = R.hostLeft(H);
  assert.equal(L.cards.length, 11);
  assert.deepEqual([L.left, L.express, L.expressEnd], [11, 0, 5]);
  assert.deepEqual(L.cards.map((c) => c.id), R.CARDS.map((c) => c.id), 'table order, not deck order');
  const got = [];
  while (!R.hostRoundOver(H)) got.push(...R.hostFlip(H));
  L = R.hostLeft(H);
  assert.equal(L.left, 11 - got.length);
  assert.equal(L.express, 5);
  assert.deepEqual(L.cards.filter((c) => c.flipped).map((c) => c.id).sort(), got.slice().sort());
  R.hostBack(H);
  assert.ok(R.hostLeft(H).left > L.left, 'Back one puts a card back');
  R.hostNextRound(H, rng(4));
  assert.deepEqual([R.hostLeft(H).left, R.hostLeft(H).express], [11, 0], 'a new round: all 11 to come');
});

// v1.222.0, the user: 'every play mode needs a way to look back at the cards already flipped this round (and
// earlier rounds), in order'. R.history: each round's cards in the order they came, for a host and for a sheet.
test('card history: every round in order, on a host and on a sheet; Undo and saves keep it', () => {
  R.use('my');
  const H = R.newHost(rng(5));
  assert.deepEqual(R.history(H), [[]]);
  const a = R.hostFlip(H).concat(R.hostFlip(H));
  assert.deepEqual(R.history(H), [a]);
  while (!R.hostRoundOver(H)) R.hostFlip(H);
  const r1 = R.hostFlipped(H);
  R.hostNextRound(H, rng(6));
  assert.deepEqual(R.history(H), [r1, []]);
  R.hostFlip(H);
  assert.equal(R.history(H)[1].length >= 1, true);
  // a sheet: the cards tapped, a round a list; the next round keeps the last one; Undo takes it back
  const S = R.newSheet('blue', []);
  ['Ld', 'Ek', 'Ls', 'Eb', 'Ew', 'Ed', 'Ej'].forEach((id) => { R.pick(S, id); if (S.card) R.skip(S); });
  assert.equal(S.phase, 'roundEnd');
  assert.deepEqual(R.history(S), [['Ld', 'Ek', 'Ls', 'Eb', 'Ew', 'Ed', 'Ej']]);
  R.nextRound(S);
  assert.deepEqual(R.history(S), [['Ld', 'Ek', 'Ls', 'Eb', 'Ew', 'Ed', 'Ej'], []]);
  R.pick(S, 'Lw');
  assert.deepEqual(R.history(S)[1], ['Lw']);
  const T = R.load(R.save(S));
  assert.deepEqual(R.history(T), R.history(S), 'a reload keeps the history');
  R.undo(S); R.undo(S);
  assert.deepEqual(R.history(S), [['Ld', 'Ek', 'Ls', 'Eb', 'Ew', 'Ed', 'Ej']], 'Undo goes back to round 1, its history as it was');
  assert.equal(S.past, undefined);
  const bad = JSON.parse(R.save(T)); bad.past = [['nope']];
  assert.equal(R.load(bad).past, undefined, 'a bad history is dropped, the game loads');
});
