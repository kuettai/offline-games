// Bar Models rules. Run: node --test tests/logic-barmodels.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const B = require('../games/barmodels/barmodels.js');

const code = (L, i) => L + '-' + String(i).padStart(5, '0');
const clone = (m) => JSON.parse(JSON.stringify(m));

test('barmodels: codes parse, format and round-trip; daily is the same for everyone', () => {
  assert.deepEqual(B.parseCode('4-01234'), { level: '4', seed: 1234, code: '4-01234' });
  assert.equal(B.parseCode('c 42').code, 'C-00042');
  assert.equal(B.parseCode('P6-7').code, '6-00007');
  assert.equal(B.parseCode('7-00001'), null);
  assert.equal(B.parseCode('4-123456'), null);
  const d = new Date(2026, 11, 18);
  for (const L of B.LEVELS) {
    assert.equal(B.dailyCode(L, d), B.dailyCode(L, new Date(2026, 11, 18, 23, 59)), 'same day, same code');
    assert.ok(B.parseCode(B.dailyCode(L, d)).level === L);
  }
  assert.notEqual(B.dailyCode('4', d), B.dailyCode('4', new Date(2026, 11, 19)));
  assert.equal(B.fromCode('5-00077').answer, B.fromCode('5-00077').answer);
});

test('barmodels: 600 codes a level, every check passes, the game\u2019s own model solves to the answer', () => {
  for (const L of B.LEVELS) {
    const stories = new Set(), types = new Set();
    for (let i = 0; i < 600; i++) {
      const P = B.fromCode(code(L, i));
      assert.equal(B.validate(P), '', P.code + ' ' + P.type);
      const r = B.check(P, P.model);
      assert.ok(r.ok, P.code);
      const L1 = P.lines(1);
      assert.equal(L1[L1.length - 1].v, P.answer, P.code + ' last line is the answer');
      assert.ok(L1.every((l) => Number.isInteger(l.v) && l.v >= 1 && l.v <= 9999), P.code + ' whole steps');
      assert.ok(!P.printed.includes(P.answer), P.code + ' the answer is not printed in the story');
      assert.ok(P.model.bars.every((b) => b.n <= B.MAX_UNITS[L]), P.code + ' units fit the level');
      assert.ok(!/Singapore/i.test(B.storyText(P)));
      stories.add(B.storyText(P)); types.add(P.type);
    }
    assert.ok(stories.size > 590, L + ': distinct puzzles ' + stories.size);
    assert.deepEqual([...types].sort(), B.BY_LEVEL[L].slice().sort(), L + ': every type shows up');
  }
});

test('barmodels: model check takes any order and any whole multiple of units', () => {
  // Find a P4 "times" puzzle: A = k units, B = 1 unit, total T.
  let P;
  for (let i = 0; !P; i++) { const p = B.fromCode(code('4', i)); if (p.type === 'times' && p.answer === p.chips[0].v) P = p; }
  const k = P.model.bars[0].n, T = P.nums[0];
  const good = { bars: [{ q: 0, n: k, bits: [] }, { q: 1, n: 1, bits: [] }], braces: [{ k: 't', i0: 0, i1: 1, lab: T }, { k: 'p', bar: 0, a: 0, b: k - 1, lab: '?' }] };
  assert.ok(B.check(P, good).ok);
  const swapped = { bars: [{ q: 1, n: 1, bits: [] }, { q: 0, n: k, bits: [] }], braces: [{ k: 'p', bar: 1, a: 0, b: k - 1, lab: '?' }, { k: 't', i0: 0, i1: 1, lab: T }] };
  assert.ok(B.check(P, swapped).ok, 'other order');
  if (P.U % 2 === 0 && 2 * k <= 6) {
    const dbl = clone(good); dbl.bars[0].n = 2 * k; dbl.bars[1].n = 2; dbl.braces[1].b = 2 * k - 1;
    const r = B.check(P, dbl);
    assert.ok(r.ok, 'twice the units'); assert.equal(r.scale, 2);
    assert.equal(P.lines(2)[P.lines(2).length - 1].v, P.answer);
  }
  const wrongLen = clone(good); wrongLen.bars[1].n = 2;
  assert.equal(B.check(P, wrongLen).why, 'length');
  const noQ = clone(good); noQ.braces.pop();
  assert.equal(B.check(P, noQ).why, 'noq');
  const qBen = clone(good); qBen.braces[1] = { k: 'p', bar: 1, a: 0, b: 0, lab: '?' };
  assert.equal(B.check(P, qBen).why, 'wrongq');
  const noTotal = clone(good); noTotal.braces.shift();
  assert.equal(B.check(P, noTotal).why, 'need', 'the story number must be on the model');
  const madeUp = clone(good); madeUp.braces[0].lab = P.U;
  assert.equal(B.check(P, madeUp).why, 'num', 'only numbers from the story');
  const noName = clone(good); noName.bars[0].q = null;
  assert.equal(B.check(P, noName).why, 'who');
  assert.equal(B.check(P, { bars: [], braces: [] }).why, 'empty');
});

test('barmodels: a bar with a blank bit, and a wrong brace label', () => {
  let P;
  for (let i = 0; !P; i++) { const p = B.fromCode(code('4', i)); if (p.type === 'more') P = p; }
  const m = clone(P.model);
  assert.ok(B.check(P, m).ok);
  const bad = clone(m);
  bad.braces[0].lab = P.nums[1];
  const r = B.check(P, bad);
  assert.ok(!r.ok && (r.why === 'label' || r.why === 'need'), r.why);
});

test('barmodels: hints walk to the full model from an empty board, and each step is one change', () => {
  for (const L of B.LEVELS) {
    for (let i = 0; i < 120; i++) {
      const P = B.fromCode(code(L, i));
      let M = { bars: [], braces: [] }, n = 0;
      for (let st = B.nextStep(P, M); st; st = B.nextStep(P, M)) {
        M = B.tidy(st.apply(M));
        assert.ok(++n < 30, P.code + ' hint loop');
      }
      assert.ok(B.check(P, M).ok, P.code + ' hinted model checks: ' + JSON.stringify(B.check(P, M)));
    }
  }
  // Fixes a wrong unit count on a drawn bar.
  const P = B.fromCode('5-00003'), M = clone(P.model);
  M.bars[1].n = 1; B.tidy(M);
  const st = B.nextStep(P, M);
  assert.equal(st.tool, 'units');
  assert.equal(st.apply(M).bars[1].n, P.model.bars[1].n);
});

test('barmodels: every worked example in the README solves to its answer', () => {
  const md = fs.readFileSync(path.join(__dirname, '..', 'games', 'barmodels', 'README.md'), 'utf8');
  const rows = [...md.matchAll(/^\| `([456C]-\d{5})` \|[^\n]*\| \*\*\$?(\d+)\*\* \|$/gm)];
  assert.ok(rows.length >= 8, 'README has 2 examples a level: ' + rows.length);
  for (const [, c, ans] of rows) {
    const P = B.fromCode(c);
    assert.equal(P.answer, +ans, c);
    assert.ok(B.check(P, P.model).ok, c);
    assert.ok(md.includes(B.storyText(P)), c + ' story text in the README matches the game');
  }
});
