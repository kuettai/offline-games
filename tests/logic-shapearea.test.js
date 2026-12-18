// Shape Area: generator, solver, checker, codes, daily, README examples.
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../games/shapearea/shapearea.js');

const N = 600;
const byLevel = {};
for (const lv of A.LV) {
  byLevel[lv] = [];
  for (let s = 0; s < N; s++) byLevel[lv].push(A.fromCode(lv + '-' + s));
}

function solveWith(p, chips) {
  // A fresh solver that knows only `chips`: fill parts round by round from the givens.
  const k = A.givenSet(p);
  let rounds = 0, more = true;
  while (more) {
    more = false;
    for (const r of p.rules) {
      if (chips.indexOf(r.chip) < 0 || k[r.out] || !r.ins.every((x) => k[x])) continue;
      k[r.out] = true; more = true;
    }
    rounds++;
  }
  return p.targets.every((t) => k[t]);
}

test('shapearea: 600 codes a level are solvable with that level\'s chips and pass every check', () => {
  for (const lv of A.LV) {
    const L = A.LEVELS[lv];
    byLevel[lv].forEach((p, s) => {
      const tag = lv + '-' + s + ' ' + (p && p.tpl);
      assert.ok(p, tag + ': built');
      assert.equal(p.code, A.formatCode(lv, s), tag + ': code');
      assert.ok(p.rules.every((r) => L.chips.includes(r.chip)), tag + ': only level chips');
      assert.ok(solveWith(p, L.chips), tag + ': solves');
      assert.ok(p.steps >= L.band[0] && p.steps <= L.band[1], tag + ': steps in band ' + p.steps);
      const pl = A.plan(p, A.givenSet(p));
      assert.equal(pl.list.length, p.steps, tag + ': plan length = steps');
      assert.ok(p.given.every((g) => pl.used[g]), tag + ': every given used');
      for (const i of pl.list) {
        const v = p.vals[p.rules[i].out];
        assert.ok(v > 0 && (L.dec ? Math.abs(v * 100 - Math.round(v * 100)) < 1e-6 : Number.isInteger(Math.round(v * 1e6) / 1e6)), tag + ': value ' + v);
      }
      for (const t of p.targets) assert.ok(!p.given.some((g) => p.vals[g] === p.vals[t]), tag + ': target is not a given number');
      assert.equal(A.figOk(p), '', tag + ': figure labels apart, shape not too thin');
    });
  }
});

test('shapearea: many distinct puzzles a level, every template shows up', () => {
  const min = { 4: 300, 5: 350, 6: 200, C: 180 };
  for (const lv of A.LV) {
    const keys = new Set(byLevel[lv].map((p) => p.tpl + ':' + p.given.map((g) => p.vals[g]).join(',')));
    assert.ok(keys.size >= min[lv], lv + ': ' + keys.size + ' distinct of ' + N);
    const seen = new Set(byLevel[lv].map((p) => p.tpl));
    for (const t of A.TEMPLATES.filter((x) => x.lv === lv)) assert.ok(seen.has(t.id), lv + ': template ' + t.id + ' used');
  }
  // P4-P5: whole numbers only; P6 and Challenge have some decimals (pi = 3.14).
  assert.ok(byLevel['6'].some((p) => p.targets.some((t) => !Number.isInteger(p.vals[t]))), 'P6 has decimal answers');
  assert.ok(byLevel.C.some((p) => p.targets.length === 2), 'Challenge has x then y');
});

test('shapearea: the pi rule: 22/7 when the radius is a multiple of 7, else 3.14', () => {
  for (const lv of ['6', 'C']) for (const p of byLevel[lv]) {
    assert.ok(p.pis === '22/7' || p.pis === '3.14', p.code + ' has a pi');
    assert.ok(p.note.includes('Take \u03c0 = ' + p.pis + '.'), p.code + ' says which pi');
  }
});

test('shapearea: codes parse in friendly forms and are deterministic', () => {
  assert.equal(A.parseCode('4-6133').code, '4-06133');
  assert.equal(A.parseCode(' c 22051 ').code, 'C-22051');
  assert.equal(A.parseCode('5#00001').code, '5-00001');
  assert.equal(A.parseCode('6-99999').code, '6-99999');
  for (const bad of ['', 'X-1', '7-00001', '4-123456', 'C-', null]) assert.equal(A.parseCode(bad), null, String(bad));
  const a = A.fromCode('C-22051'), b = A.fromCode('C-22051');
  assert.deepEqual([a.tpl, a.vals], [b.tpl, b.vals]);
  assert.equal(A.render(a, {}), A.render(b, {}));
});

test('shapearea: daily code is the same all day, differs by level and day', () => {
  const d = new Date(2026, 11, 18, 9), e = new Date(2026, 11, 18, 23), f = new Date(2026, 11, 19, 9);
  for (const lv of A.LV) {
    assert.equal(A.dailyCode(lv, d), A.dailyCode(lv, e));
    assert.ok(A.parseCode(A.dailyCode(lv, d)).level === lv);
    assert.ok(A.fromCode(A.dailyCode(lv, d)));
  }
  assert.notEqual(A.dailyCode('4', d), A.dailyCode('4', f));
  assert.equal(new Set(A.LV.map((lv) => A.dailyCode(lv, d).slice(2))).size, 4);
});

test('shapearea: the checker takes the answer in any plain form, nothing else', () => {
  assert.ok(A.matches(8, '8') && A.matches(8, '8.0') && A.matches(78.5, '78.50') && A.matches(78.5, '78.5') && A.matches(0.5, '.5'));
  for (const bad of ['', '8.1', '7', 'abc', '8x', '-8', '1e1']) assert.ok(!A.matches(8, bad), bad);
});

test('shapearea: steps mode picks the rule, a wrong chip says why', () => {
  const p = A.make('L-perim', '4', { W: 10, H: 8, w1: 4, h2: 3 });
  const k = A.givenSet(p);
  assert.ok(A.tryChip(p, k, 'add').err, 'Add sides needs a and b first');
  const r1 = A.tryChip(p, k, 'opp');
  assert.ok(r1.i != null && p.rules[r1.i].out === 'a');
  k.a = true;
  assert.equal(A.tryChip(p, k, 'opp', 'a').err, 'known');
  assert.equal(A.tryChip(p, k, 'add', 'b').err, 'chip');
  assert.equal(A.tryChip(p, k, 'opp', 'b').i != null, true);
  k.b = true;
  assert.equal(A.lineText(p, A.tryChip(p, k, 'add').i), 'Perimeter = 10 + 8 + 4 + 5 + 6 + 3 = 36 cm');
  assert.equal(A.lineText(p, 0, true), 'a = 10 \u2212 4 = ?');
});

test('shapearea: hints: following next() fills the targets in exactly the step count', () => {
  for (const lv of A.LV) for (const p of byLevel[lv].slice(0, 150)) {
    const k = A.givenSet(p);
    let n = 0, i;
    while ((i = A.next(p, k)) != null) { assert.ok(p.rules[i].ins.every((x) => k[x]), p.code + ' next step can be done'); k[p.rules[i].out] = true; n++; }
    assert.ok(p.targets.every((t) => k[t]), p.code + ' solved by hints');
    assert.equal(n, p.steps, p.code);
  }
});

test('shapearea: the README examples solve to their answers', () => {
  const ex = [
    ['rect-side', '4', { l: 12, A: 96 }, { s: 8 }],
    ['L-perim', '4', { W: 10, H: 8, w1: 4, h2: 3 }, { P: 36 }],
    ['tri-area', '5', { b: 14, h: 9, o: 5, ax: 0 }, { A: 63 }],
    ['tri-in-rect', '5', { L: 16, B: 10, p: 6 }, { S: 80 }],
    ['circle-area', '6', { r: 7, PI: 22 / 7, pis: '22/7' }, { A: 154 }],
    ['quarter-perim', '6', { r: 14, PI: 22 / 7, pis: '22/7' }, { P: 50 }],
    ['leaf', 'C', { s: 10, PI: 3.14, pis: '3.14' }, { S: 57 }],
    ['sq-circle', 'C', { A: 196, PI: 22 / 7, pis: '22/7' }, { x: 14, y: 42 }]
  ];
  for (const [id, lv, v, want] of ex) {
    const p = A.make(id, lv, v);
    assert.equal(p.bad, '', id + ' passes the checks');
    for (const t in want) assert.equal(p.vals[t], want[t], id + ' ' + t);
  }
});

test('shapearea: the figure draws every label and no NaN', () => {
  for (const lv of A.LV) for (const p of byLevel[lv].slice(0, 80)) {
    const svg = A.render(p, { known: {}, tap: true });
    assert.ok(svg.startsWith('<svg') && svg.includes('Not drawn to scale') && !svg.includes('NaN'), p.code);
    const all = {};
    Object.keys(p.parts).forEach((k) => { all[k] = true; });
    assert.ok(!A.render(p, { known: all }).includes('NaN'), p.code + ' all known');
  }
});

test('shapearea: generation is fast enough for a phone', () => {
  const t0 = process.hrtime.bigint();
  for (let s = 1000; s < 1400; s++) A.fromCode(A.LV[s % 4] + '-' + s);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 400;
  assert.ok(ms < 20, 'mean ' + ms.toFixed(2) + ' ms a puzzle');
});
