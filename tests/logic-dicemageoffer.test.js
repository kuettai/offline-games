// Pip Climb it_7f2fd122 (the user: "Mage: not much Notch, often multiple Heal or +5 HP"): a notch no card of yours
// takes is swapped for one that fits; one pick never shows +5 health twice while the pool has a card left.
// Run: node --test tests/logic-dicemageoffer.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');

const code = (p, i) => p + '-' + String(i * 37).padStart(5, '0');

test('notch draws fit a card you hold; Wide fits a Mage spell of 3+ mana', () => {
  let wide = 0;
  for (const p of ['RMO', 'RMF', 'RMR', 'RMS', 'RSN', 'RAXN', 'RGT', 'RHB']) for (let i = 0; i < 60; i++) {
    const s = D.newRun(code(p, i)); s.floor = 1 + (i % 3); s.at = 2 + (i % 4);
    for (const kind of ['elite', 'rest']) {
      const a = D.notchDraw(s, kind);
      assert.deepEqual(a, D.notchDraw(s, kind));   // seeded
      assert.equal(a.length, kind === 'elite' ? 3 : 2);
      assert.equal(new Set(a).size, a.length, a.join());
      if (kind === 'rest') assert.ok(!a.includes('twice'));
      if (kind === 'elite') assert.ok(D.TWIST_IDS.includes(a[2]) && D.NOTCH_IDS.includes(a[0]) && D.NOTCH_IDS.includes(a[1]));
      // one that fits no card stays only when none of its kind (plain, twisted) left would
      a.forEach((id) => { if (D.notchAny(s, id)) assert.ok(!(D.NOTCHES[id].tw ? D.TWIST_IDS : D.NOTCH_IDS).some((x) => !a.includes(x) && !(kind === 'rest' && x === 'twice') && !D.notchAny(s, x)), p + ' ' + id); });
      if (p[1] === 'M') a.filter((id) => !D.NOTCHES[id].tw).forEach((id) => assert.equal(D.notchAny(s, id), '', p + ' ' + id));   // Deep and Wide fit every well's kit
      if (p[1] === 'M' && a.includes('wide')) wide++;
    }
  }
  assert.ok(wide > 50, wide);
  // Wide on a spell: 1 less mana, never under 2 (Frost Lance 6 -> 5).
  const s = D.newRun('R3MR-00037'); D.enter(s, D.choices(s)[0]);
  const li = s.gear.findIndex((g) => g.id === 'lance'), ci = s.gear.findIndex((g) => g.id === 'chill');
  assert.equal(D.spellCost(s, li), 6); s.gear[li].n = 'wide'; assert.equal(D.spellCost(s, li), 5);
  s.gear[ci].up = true; assert.ok(D.notchWhy(s, ci, 'wide'));   // Cold Hand+ costs 2: no Wide
  // Round 2: out of a fight the small box shows the same cut (D.costText and D.spellCost share D.wideCost).
  assert.equal(D.costText({ id: 'lance', n: 'wide' }), '5 mana');
  assert.equal(D.costText({ id: 'chill', n: 'wide' }), '2 mana');
  assert.equal(D.costText({ id: 'lance' }), '6 mana');
  assert.equal(D.costText({ id: 'fireball', n: 'wide' }), 'full mana');
  assert.equal(D.costText(s.gear[li]), D.spellCost(s, li) + ' mana');
});

test('one pick shows +5 health once while the pool has a card left', () => {
  let swapped = 0;
  for (const p of ['RMO', 'RSN', 'RGT', 'RHB', 'RAXN']) for (let i = 0; i < 40; i++) {
    const s = D.newRun(code(p, i)); s.floor = 2; s.at = 3;
    s.dice = D.MAX_DICE;   // a die pick is +5 health
    while (s.arts.length < D.MAX_ARTS) s.arts.push('x' + s.arts.length);   // full artifact slots: an artifact pick is +5 health
    for (const kind of ['boss', 'chest', 'elite', 'fight']) {
      const o = D._offer(s, kind);
      assert.ok(o.filter((x) => x.t === 'heart').length <= 1, p + ' ' + kind + ' ' + JSON.stringify(o));
      o.forEach((x, k) => assert.ok(!o.slice(0, k).some((y) => y.t === x.t && y.id != null && y.id === x.id), JSON.stringify(o)));
      if (kind === 'boss') swapped += o.filter((x) => x.t === 'gear').length;
    }
  }
  assert.ok(swapped > 100, swapped);
});
