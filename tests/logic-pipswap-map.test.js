// Pip Swap map v2 geometry (games/pipswap/ui/map-path.js): every world's road at every phone width from 300 to 360 px.
// Stages in play order along the road, never touching, stars never on the disc under them, inside the scene; the fork
// at 15 with the gate before Boss 1; a walk from any stage to any other is one line, through 15 for a boss.
const test = require('node:test');
const assert = require('node:assert');
const P = require('../games/pipswap/ui/map-path.js');

test('pipswap map: each world has its own road, 22 stages, fork at 15', () => {
  const firsts = new Set();
  for (let w = 0; w < 7; w++) {
    const R = P.road(w, 360);
    assert.equal(R.nodes.length, 22);
    firsts.add(R.nodes.slice(0, 15).map((p) => Math.round(p[0] / 10) + ',' + Math.round(p[1] / 10)).join(' '));
    const g = R.gate, p15 = R.nodes[14];
    assert.ok(Math.hypot(g[0] - p15[0], g[1] - p15[1]) < 130, 'world ' + (w + 1) + ': the gate sits by 15');
    assert.ok(R.nodes[20][2] === 1 && R.nodes[21][2] === 1 && g[2] < R.nodes[20][3] && R.nodes[20][3] < R.nodes[21][3], 'world ' + (w + 1) + ': gate, Boss 1, Boss 2 on the boss road');
    assert.ok(R.nodes.slice(15, 20).every((p) => p[2] === 0 && p[1] > p15[1]), 'world ' + (w + 1) + ': 16-20 go on down the main road');
    const side = R.right ? 1 : -1;
    assert.ok(R.nodes.slice(20).every((p) => (p[0] - 180) * side > 0) && R.nodes.slice(15, 20).every((p) => (p[0] - 180) * side < 0), 'world ' + (w + 1) + ': bosses one side, 16-20 the other');
  }
  assert.equal(firsts.size, 7, 'seven different roads');
});

test('pipswap map: 300-360 px wide, stages apart, inside, in order', () => {
  for (let w = 0; w < 7; w++) for (let W = 300; W <= 360; W += 2) {
    const R = P.road(w, W), tag = 'world ' + (w + 1) + ' at ' + W;
    assert.ok(P.minGap(R) >= 62, tag + ': stages 62 px apart or more (' + P.minGap(R).toFixed(1) + ')');
    assert.deepEqual(P.clash(R), [], tag + ': no stars on a disc');
    for (const p of R.nodes) assert.ok(p[0] >= 33 && p[0] <= W - 33 && p[1] >= 33 && p[1] <= R.H - 40, tag + ': inside the scene');
    for (let i = 1; i < 20; i++) assert.ok(R.nodes[i][3] > R.nodes[i - 1][3], tag + ': 1-20 in order along the road');
  }
});

test('pipswap map: walks go along the road, a boss walk turns at 15', () => {
  const R = P.road(4, 320);
  assert.deepEqual(P.route(R, 2, 9).map((g) => g[0]), [0]);
  const b = P.route(R, 2, 21);
  assert.deepEqual(b.map((g) => g[0]), [0, 1]);
  assert.equal(b[0][2], R.nodes[14][3]);
  assert.deepEqual(P.route(R, 21, 17).map((g) => g[0]), [1, 0]);
  const a = P.at(R.main, R.nodes[6][3]);
  assert.ok(Math.hypot(a[0] - R.nodes[6][0], a[1] - R.nodes[6][1]) < 0.5, 'at() finds a stage on its line');
});

test('pipswap map: the save keeps where Pip stands and which gates opened, and drops junk', () => {
  const E = require('../games/pipswap/pipswap.js');
  assert.deepEqual(E.blankSave().map, { at: {}, gate: {} });
  const id = E.WORLDS[2].ids[4];
  const s = E.readSave(JSON.stringify({ v: 2, best: {}, map: { at: { 2: id, 3: id, 5: 99999, 0: 'x' }, gate: { 1: 1, 4: 0, 9: 1 } } }));
  assert.deepEqual(s.map, { at: { 2: id }, gate: { 1: 1 } });
  assert.deepEqual(E.readSave(JSON.stringify({ v: 2, best: {}, map: 5 })).map, { at: {}, gate: {} });
});
