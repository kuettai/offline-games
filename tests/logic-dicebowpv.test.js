// v1.166.0 (F8, offline-apps-design/pip-ux): a bow's hidden per-shot extras are named, and the named sum is what the shot deals.
// User report: "Short Bow shows [?] − 2. I put 3 inside, it deal 5. Then I put again 4, it deal 2."
// Cause (no rule bug): Opening Shot I + II (+2, the first bow shot of a fight) and a Nock+ (+2, the next shot) both on shot 1.
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');

function bowFight(code, dice, o) {
  const s = D.newRun(code); delete s.gear[0].dn; D.enter(s, 0);
  const f = s.fight; f.foe = 'rat'; f.step = 0; f.hp = f.max = 99; f.block = 0; f.guard = 0; f.traits = []; f.weak = 0; f.corrode = 0;
  f.dice = dice.map((v) => ({ v, on: -1 }));
  if (o && o.first) s.tree = Object.assign({}, s.tree, { first: o.first });
  if (o && o.nock) f.nock = { n: o.nock, until: f.turn };
  if (o && o.edge) s.arts = (s.arts || []).concat('edge');
  return s;
}
const dealt = (r) => r.ev.filter((e) => e.k === 'dmg').reduce((a, e) => a + e.n, 0);

test('F8: the reported Short Bow shots: 3 deals 5 (Opening Shot +2, Nock +2), then 4 deals 2', () => {
  const s = bowFight('RAS-48213', [3, 4], { first: 2, nock: 2 }), c = 0;
  assert.equal(s.gear[c].id, 'short');
  const card = D.bowParts(s, c);
  assert.deepEqual(card.parts.map((p) => [p[0], p[1]]), [['Opening Shot', 2], ['Nock', 2]]);
  assert.equal(card.add, 4); assert.equal(card.plus, -2);
  const p1 = D.bowParts(s, c, 3);
  assert.equal(p1.n, 5); assert.equal(D.bowSum(p1), '3 \u22122 +2 Opening Shot +2 Nock');
  assert.equal(D.preview(s, 0, c), 'Deal 5: 3 \u22122 +2 Opening Shot +2 Nock');
  assert.equal(dealt(D.place(s, 0, c)), 5);
  const p2 = D.bowParts(s, c, 4);
  assert.equal(p2.n, 2); assert.equal(p2.parts.length, 0, 'the 2nd shot has no extras');
  assert.equal(D.preview(s, 1, c), 'Deal 2');
  assert.equal(dealt(D.place(s, 1, c)), 2);
});

test('F8: every bow, every die, with and without Opening Shot, Nock and Oiled Edge: the named sum = the damage dealt', () => {
  let n = 0;
  for (const code of ['RAS-48213', 'RAL-48213', 'RAX-48213', 'RAA-48213']) for (let v = 1; v <= 6; v++)
    for (const o of [{}, { first: 1 }, { first: 2, nock: 2 }, { nock: 1, edge: 1 }, { first: 2, nock: 3, edge: 1 }]) {
      const s = bowFight(code, [v], o), c = 0;
      if (D.why(s, 0, c)) continue;
      const bp = D.bowParts(s, c, v);
      assert.ok(bp, code + ' ' + v);
      const got = dealt(D.place(s, 0, c));
      assert.equal(bp.n, got, `${code} die ${v} ${JSON.stringify(o)}: ${D.bowSum(bp)}`);
      n++;
    }
  assert.ok(n > 60, 'cases ' + n);
});

test('F8: not a bow, and a Long Bow 2nd die: no parts', () => {
  const s = bowFight('RS-48213', [3]);
  assert.equal(D.bowParts(s, 0, 3), null, 'the Sword');
  const l = bowFight('RAL-48213', [4, 3], { first: 2 });
  D.place(l, 0, 0);
  assert.equal(D.bowParts(l, 0, 3), null, 'the Long Bow 2nd die adds to the same shot');
});

test('it_f091cdc6: the Short Bow floor feeds the preview: a 1 with Nock 1 shows 1, at least 1, and deals 1', () => {
  const s = bowFight('RAS-48213', [1], { nock: 1 }), bp = D.bowParts(s, 0, 1);
  assert.equal(bp.n, 1); assert.ok(bp.floor);
  assert.equal(D.bowSum(bp), '1 \u22122 +1 Nock, at least 1');
  assert.equal(D.preview(s, 0, 0), 'Deal 1: 1 \u22122 +1 Nock, at least 1');
  assert.equal(dealt(D.place(s, 0, 0)), 1);
});
