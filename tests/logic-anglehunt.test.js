// Angle Hunt rules. Run: node --test tests/logic-anglehunt.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../games/anglehunt/anglehunt.js');

const BAND = { 4: [1, 1], 5: [2, 2], 6: [3, 3], C: [3, 6] };

// Every check a kept puzzle must pass, from scratch (not trusting generate).
function checkPuzzle(p) {
  const lv = A.LEVELS[p.level], tp = A.BY_ID[p.t];
  assert.ok(tp.lv.includes(p.level), `${p.code}: ${p.t} belongs to ${lv.name}`);
  // The solver with only the level's chips fills x (and y).
  const how = A.solve(tp, p.vals, p.giv, lv.chips);
  assert.ok(how[p.x] && (!p.y || how[p.y]), `${p.code}: solvable with ${lv.name} rules`);
  assert.equal(!!p.y, p.level === 'C', `${p.code}: y only at Challenge`);
  // Step count in the band; every printed angle used.
  const need = A.closure(how, p.x);
  if (p.y) A.closure(how, p.y, need);
  const steps = Object.keys(need).length - p.giv.length;
  assert.ok(steps >= BAND[p.level][0] && steps <= BAND[p.level][1], `${p.code}: ${steps} steps`);
  assert.equal(steps, p.steps, `${p.code}: card says ${p.steps} steps`);
  for (const g of p.giv) assert.ok(need[g], `${p.code}: printed angle ${g} is used`);
  // Whole numbers that look right; x is not a printed number.
  for (const k of Object.keys(need)) assert.ok(Number.isInteger(p.vals[k]) && p.vals[k] >= 15 && p.vals[k] <= 175, `${p.code}: ${k} = ${p.vals[k]}`);
  for (const t of [p.x, p.y].filter(Boolean)) assert.ok(!p.giv.some((g) => p.vals[g] === p.vals[t]), `${p.code}: ${t} is not a printed number`);
  // The worked plan plays out step by step with the chip rules.
  const lines = A.playPlan(p);
  assert.ok(lines && lines.length === p.plan.length, `${p.code}: the plan plays to a win`);
  // The figure draws with no labels touching (scene is null when any do).
  const s = A.scene(p);
  assert.ok(s, `${p.code}: labels clear`);
  for (let i = 0; i < s.boxes.length; i++) {
    const a = s.boxes[i];
    assert.ok(a.x0 >= 0 && a.x1 <= s.W && a.y0 >= 0 && a.y1 <= s.H, `${p.code}: ${a.v} inside the figure`);
    for (let j = i + 1; j < s.boxes.length; j++) {
      const b = s.boxes[j];
      assert.ok(!(a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1), `${p.code}: ${a.v} and ${b.v} do not touch`);
    }
  }
  return lines;
}

test('codes: format and parse', () => {
  assert.deepEqual(A.parseCode(' c 42 '), { level: 'C', seed: 42, code: 'C-00042' });
  assert.equal(A.parseCode('5-01234').code, '5-01234');
  for (const bad of ['', 'x', '3-00001', '7-1', 'C-123456', null]) assert.equal(A.parseCode(bad), null, String(bad));
  assert.equal(A.formatCode('6', 7), '6-00007');
});

test('600 codes per level: solvable, in band, every check holds, many distinct', () => {
  for (const L of A.LEVEL_IDS) {
    const seen = new Set(), kinds = new Set();
    for (let s = 0; s < 600; s++) {
      const p = A.fromCode(A.formatCode(L, s * 157 % A.MAX_SEED));
      assert.ok(p, `${L}-${s}: a puzzle`);
      checkPuzzle(p);
      seen.add(JSON.stringify([p.t, p.vals, p.giv, p.x, p.y]));
      kinds.add(p.t);
    }
    assert.ok(seen.size >= 450, `${L}: ${seen.size} distinct of 600`);
    assert.ok(kinds.size >= 7, `${L}: ${kinds.size} figures`);
  }
});

test('same code, same puzzle', () => {
  for (const c of ['4-00001', '5-31406', '6-99999', 'C-31407']) {
    const a = A.fromCode(c), b = A.fromCode(c);
    assert.deepEqual([a.t, a.vals, a.giv, a.x, a.y, a.bend, a.mirror], [b.t, b.vals, b.giv, b.x, b.y, b.bend, b.mirror]);
  }
});

test('daily: one puzzle per level per date, the same for everyone, and valid', () => {
  const days = [];
  for (let d = 0; d < 40; d++) days.push(new Date(2026, 11, 1 + d));
  for (const L of A.LEVEL_IDS) {
    const codes = days.map((d) => A.dailyCode(L, d));
    assert.ok(codes.every((c) => c.startsWith(L + '-')), L);
    assert.ok(new Set(codes).size >= 38, `${L}: dailies differ`);
    assert.equal(A.dailyCode(L, new Date(2026, 11, 18, 23, 59)), A.dailyCode(L, new Date(2026, 11, 18, 0, 1)), 'same local date, same code');
    codes.forEach((c) => checkPuzzle(A.fromCode(c)));
  }
});

test('every template fits its levels; level chips are fixed lists', () => {
  for (const L of A.LEVEL_IDS) {
    for (const t of A.TEMPLATES.filter((x) => x.lv.includes(L))) assert.ok(A.configs(t, L).length > 0, `${t.id} at ${L}`);
  }
  assert.deepEqual(A.LEVELS['4'].chips, ['line', 'point', 'opp', 'right']);
  assert.equal(A.LEVELS.C.chips.length, 10);
});

test('the checker: a rule that does not fit says why; the right one writes the line', () => {
  const p = A.make('5', 'triExt', { c: 70, b: 65 }, ['c', 'e'], 'a');
  const a = p.plan[0].v;   // the inside angle at B
  assert.equal(p.label[a], 'a');
  const r1 = A.tryStep(p, {}, a, 'opp');
  assert.ok(!r1.ok && /does not fit a/.test(r1.why), r1.why);
  const r2 = A.tryStep(p, {}, p.x, 'tri');
  assert.ok(!r2.ok && /needs the other angles in this triangle first/.test(r2.why), r2.why);
  const r3 = A.tryStep(p, {}, a, 'line');
  assert.ok(r3.ok && r3.val === 65 && r3.line === 'a = 180\u00b0 \u2212 115\u00b0 = 65\u00b0', r3.line);
  assert.ok(!A.tryStep(p, {}, a, 'rad').ok, 'a chip from a later level is refused');
  assert.equal(A.lineText(p, a, A.BY_ID.triExt.rels[r3.rel], A.known(p, {}), true), 'a = 180\u00b0 \u2212 115\u00b0 = ?', 'P6 steps ask form');
  // Hints follow the plan.
  assert.equal(A.nextStep(p, {}).v, a);
  assert.equal(A.nextStep(p, { [a]: true }).v, p.x);
  assert.ok(A.solved(p, { [a]: true, [p.x]: true }));
});

// The worked examples in games/anglehunt/README.md.
test('README worked examples solve to their answers', () => {
  const ex = [
    ['4', 'line2', { p: 48 }, ['p'], 'q', null, [132], ['x = 180\u00b0 \u2212 48\u00b0 = 132\u00b0']],
    ['4', 'pointRight', { p: 125, rot: 0 }, ['p'], 'q', null, [145], ['x = 360\u00b0 \u2212 90\u00b0 \u2212 125\u00b0 = 145\u00b0']],
    ['5', 'triExt', { c: 70, b: 65 }, ['c', 'e'], 'a', null, [45], null],
    ['5', 'iso', { b: 52 }, ['b'], 'a', null, [76], null],
    ['6', 'circ', { p: 34 }, ['p'], 'x', null, [68], null],
    ['6', 'sqEqui', { o: 0 }, [], 'x1', null, [75], ['a = 60\u00b0', 'b = 90\u00b0 \u2212 60\u00b0 = 30\u00b0', 'x = (180\u00b0 \u2212 30\u00b0) \u00f7 2 = 75\u00b0']],
    ['C', 'triIso', { t: 31, b: 72, r: 118 }, ['b', 'p'], 't', 'u', [31, 149], null],
    ['C', 'paraTri', { f: 50, g: 72 }, ['e1', 'g2'], 'g1', 'e2', [72, 58], null]
  ];
  for (const [L, id, p, giv, x, y, ans, lines] of ex) {
    const pz = A.make(L, id, p, giv, x, y);
    assert.ok(pz, `${id}: builds`);
    const got = checkPuzzle(Object.assign(pz, { code: id }));
    assert.deepEqual([pz.vals[x]].concat(y ? [pz.vals[y]] : []), ans, id);
    if (lines) assert.deepEqual(got, lines, id);
  }
});
