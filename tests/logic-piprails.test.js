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

test('map: 13 districts, 8 landmarks, 8 flyovers, KL Sentral, 4 starts, shapes even', () => {
  const ds = new Set(MAP.stops.map((s) => s.d));
  assert.equal(ds.size, 13);
  assert.equal(MAP.stops.filter((s) => s.mon >= 0).length, 8);
  assert.equal(MAP.flys.length, 8);
  assert.equal(MAP.stops.filter((s) => s.hub).length, 1);
  assert.equal(MAP.adj[MAP.hub].length, 12);
  assert.deepEqual(Object.keys(MAP.starts).sort(), ['blue', 'green', 'orange', 'purple']);
  const n = { d: 0, k: 0, w: 0, b: 0 };
  MAP.stops.forEach((s) => { if (s.sym) n[s.sym]++; });
  const v = Object.values(n);
  assert.ok(Math.max(...v) - Math.min(...v) <= 2, 'shape counts ' + JSON.stringify(n));
  assert.equal(MAP.stops.length, 86);
  // Links only cross each other in an "x" cell (pick one) or a flyover (both allowed).
  MAP.links.forEach((l) => l.no.forEach((k) => { const o = MAP.links[k]; assert.ok(l.kind === 'd' && o.kind === 'd' && l.cell + '' === o.cell + '' && l.fly < 0); }));
  // Every stop can be reached: the link graph is connected.
  const seen = new Set([0]), q = [0];
  while (q.length) { const s = q.pop(); MAP.adj[s].forEach((id) => { const t = R.other(MAP.links[id], s); if (!seen.has(t)) { seen.add(t); q.push(t); } }); }
  assert.equal(seen.size, MAP.stops.length);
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
  const S = R.newSheet('blue');           // start (3,2)
  S.lines[0] = path([[3, 2], [4, 2], [5, 2]]);
  S.spent = ['Lw']; R.pick(S, 'Lj');       // Jalan-Jalan: any stop
  const from = new Set(R.moves(S).map((m) => m.from));
  assert.deepEqual([...from].sort(), [at(3, 2), at(5, 2)].sort(), 'only the two ends');
  assert.ok(R.moves(S).every((m) => m.to !== at(4, 2)), 'no loop back onto the line');
  // A later line may not draw a link an earlier line drew.
  const T = R.newSheet('blue'); T.round = 1; T.lines[0] = path([[6, 1], [6, 2]]);
  R.pick(T, 'Lj');
  assert.ok(R.moves(T).every((m) => m.link !== T.lines[0][0]));
});

test('no crossing: an x cell allows one diagonal; a flyover allows both', () => {
  const S = R.newSheet('blue'); S.round = 1;
  S.lines[0] = [link([1, 0], [0, 1])];          // cell (0,0) is an x
  S.lines[1] = [link([0, 0], [1, 0])];
  R.pick(S, 'Lj');
  assert.ok(R.moves(S).every((m) => m.link !== link([0, 0], [1, 1])), 'x: the other diagonal is blocked');
  const F = R.newSheet('blue'); F.round = 1;
  F.lines[0] = [link([2, 1], [1, 2])];          // cell (1,1) is a flyover
  F.lines[1] = [link([1, 0], [1, 1])];
  R.pick(F, 'Lj');
  assert.ok(R.moves(F).some((m) => m.link === link([1, 1], [2, 2])), 'flyover: the other diagonal may cross');
});

test('KL Sentral: any card reaches it; in once and out once; a Simpang may leave a second way', () => {
  const S = R.newSheet('blue');
  S.lines[0] = path([[3, 2], [3, 3], 'K']);
  for (const sym of R.SHAPES) {
    const T = R.load(JSON.parse(JSON.stringify(S))); R.pick(T, 'E' + sym);
    assert.ok(R.moves(T).some((m) => m.from === MAP.hub), 'out of KL Sentral with ' + sym);
  }
  S.lines[0] = path([[3, 2], [3, 3], 'K', [6, 6]]);
  R.pick(S, 'Lj');
  assert.ok(R.moves(S).every((m) => m.from !== MAP.hub), 'KL Sentral is not an end now');
  const B = R.newSheet('blue'); B.lines[0] = path([[3, 2], [3, 3], 'K', [6, 6]]);
  R.pick(B, 'Ls'); R.pick(B, 'Lj');
  assert.ok(R.moves(B).some((m) => m.from === MAP.hub), 'a Simpang leaves KL Sentral a second way');
  B.lines[0].push(link('K', [6, 3]));
  B.branch = true;
  assert.ok(R.moves(B).every((m) => m.from !== MAP.hub), 'never a fourth way');
});

test('Simpang: the next card may start from any stop of the line; then 3 ends', () => {
  const S = R.newSheet('blue');
  S.lines[0] = path([[3, 2], [4, 2], [5, 2]]);
  R.pick(S, 'Ls');
  assert.equal(S.card, null);
  assert.ok(S.branch);
  assert.ok(!R.canPick(S, 'Ls'));
  R.pick(S, 'Lj');
  const m = R.moves(S).find((x) => x.from === at(4, 2) && MAP.stops[x.to].mon < 0);
  assert.ok(m, 'branch from the middle');
  R.draw(S, m.link);
  assert.equal(R.ends(S).length, 3);
  assert.equal(S.branch, false);
});

test('Jalan-Jalan: any stop; to a landmark, one more segment from it to any stop', () => {
  const S = R.newSheet('blue');               // (3,2) is next to Kellie's Castle? no: (4,1) by the diagonal
  S.lines[0] = path([[3, 2], [3, 1]]);
  R.pick(S, 'Ej');
  const toCastle = R.moves(S).find((m) => m.to === at(4, 1));
  assert.ok(toCastle, 'Kellie\'s Castle reachable');
  R.draw(S, toCastle.link);
  assert.equal(S.step, 1);
  assert.deepEqual(R.ends(S), [at(4, 1)]);
  const nx = R.moves(S);
  assert.ok(nx.length > 0 && nx.every((m) => m.from === at(4, 1)));
  R.draw(S, nx[0].link);
  assert.equal(S.card, null);
  assert.equal(S.lines[0].length, 3);
  // To a plain stop: done after one.
  const T = R.newSheet('blue'); R.pick(T, 'Lj');
  const plain = R.moves(T).find((m) => MAP.stops[m.to].mon < 0);
  R.draw(T, plain.link); assert.equal(T.card, null);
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

test('line score worked example: 7 districts x 3 + 3 landmarks = 27', () => {
  const L = path([[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], 'K', [6, 5], [7, 5], [8, 5], [9, 5]]);
  const s = R.lineScore(L);
  assert.deepEqual([s.districts, s.most, s.mons, s.total], [7, 3, 3, 27]);   // Penang Hill, Batu Caves, Taman Negara
  // second example: Batu Caves, a Durian, Twin Towers, KL Sentral, Pahang: 3 x 3 + 4 = 13
  const s2 = R.lineScore(path([[1, 4], [2, 4], [3, 4], 'K', [6, 4]]));
  assert.deepEqual([s2.districts, s2.most, s2.mons, s2.total], [3, 3, 2, 13]);
  assert.equal(R.lineScore([]).total, 0);
});

test('junctions: a stop on 2 / 3 / 4 lines scores 2 / 5 / 9', () => {
  const s = at(5, 7), ad = MAP.adj[s];
  assert.ok(ad.length >= 4);
  const lines = [[ad[0]], [ad[1]], [ad[2]], [ad[3]]];
  assert.equal(R.junctions(lines.slice(0, 2)).pts, 2);
  assert.equal(R.junctions(lines.slice(0, 3)).pts, 5);
  const j4 = R.junctions(lines);
  assert.equal(j4[4], 1);
  // the far ends of 4 one-segment lines are 4 different stops, so 9 in all
  assert.equal(j4.pts, 9);
});

test('flyovers: 2 when one way is used, 6 when both are', () => {
  const k = MAP.links.filter((l) => l.fly === 0).map((l) => l.id);
  assert.equal(k.length, 2);
  assert.deepEqual([R.flyovers([[k[0]]]).pts, R.flyovers([[k[0]], [k[1]]]).pts, R.flyovers([[k[0], k[1]]]).pts], [2, 6, 6]);
  assert.equal(R.flyovers([[link([0, 0], [1, 0])]]).pts, 0);
});

test('goals: each of the 5, met and not met', () => {
  const tour = path([[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], 'K', [6, 5], [7, 5], [8, 5], [9, 5]]);
  assert.ok(R.goalMet('tour', [tour]));
  assert.ok(!R.goalMet('tour', [tour.slice(0, 8)]));
  const rt = path([[4, 0], [5, 0], [6, 0], [7, 0]]), j = path([[4, 7], [5, 7]]);
  assert.ok(R.goalMet('whole', [tour, rt, j]));
  assert.ok(!R.goalMet('whole', [tour, rt]));
  const sights = [tour, [link([4, 0], [4, 1])], [link([0, 8], [1, 8])], [link([4, 8], [5, 8])], [link([8, 1], [8, 2])]];
  assert.ok(R.goalMet('sights', sights));
  assert.ok(!R.goalMet('sights', sights.slice(0, 3)));   // 5 landmarks
  const fl = (n) => MAP.links.filter((l) => l.fly === n).map((l) => l.id);
  assert.ok(R.goalMet('fly', [fl(0), fl(1)]));
  assert.ok(!R.goalMet('fly', [fl(0), [fl(1)[0]]]));
  const hubs = [[], [], []];
  [at(5, 7), at(2, 2), at(7, 3)].forEach((s) => { MAP.adj[s].slice(0, 3).forEach((id, i) => hubs[i].push(id)); });
  assert.ok(R.goalMet('hubs', hubs));
  assert.ok(!R.goalMet('hubs', hubs.slice(0, 2)));
  const g = R.dealGoals(rng(3));
  assert.equal(g.length, 2); assert.notEqual(g[0], g[1]);
});

test('final score: lines + flyovers + junctions + 10 a goal; solo -10 with goals', () => {
  const S = R.newSheet('blue', ['tour', 'fly']);
  S.lines[0] = path([[1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [3, 5], 'K', [6, 5], [7, 5], [8, 5], [9, 5]]);   // 27
  S.lines[1] = path([[2, 2], [1, 1]]);   // flyover (1,1) one way: Penang 1 stop... districts P, A
  const F = R.finalScore(S, false);
  const l1 = R.lineScore(S.lines[1]);
  assert.deepEqual([l1.districts, l1.most, l1.total], [2, 1, 2]);
  assert.equal(F.fly.pts, 2);
  assert.equal(F.junc.pts, 2);            // (1,1) is on both lines
  assert.deepEqual(F.goals.map((g) => g.met), [true, false]);
  assert.equal(F.total, 27 + 2 + 2 + 2 + 10);
  assert.equal(R.finalScore(S, true).total, F.total - 10);
  assert.equal(F.best, 27);
  assert.equal(R.band(100).name, 'Last stop'); assert.equal(R.band(101).name, 'Back on track'); assert.equal(R.band(181).name, 'Rail master');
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
