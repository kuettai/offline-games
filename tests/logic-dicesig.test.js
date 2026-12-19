// Pip Climb pacts round 2 (v1.87.0, design offline-apps-design/research-pacts/ROUND2.md): the Sentry Oath d4 rule, the six
// class signature boxes (one locked box a class tree, opened by a task done as another class), their effects, old saves.
// Run: node --test tests/logic-dicesig.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

// A plain fight in the first room: big foe, no block or traits.
function fight(code, own, more) {
  const s = M.apply(D.newRun(code), own || [], null);
  if (more) more(s);
  D.enter(s, D.choices(s)[0]);
  Object.assign(s.fight, { foe: 'rat', step: 0, hp: 200, max: 200, turnHp: 200, block: 0, guard: 0, traits: [], add: 0, rage: 0, fd: null, sd: null });
  return s;
}
const gi = (s, id) => s.gear.findIndex((g) => g.id === id);
const sig = (s) => Object.keys((s.ach && s.ach.sig) || {});

test('Sentry Oath: dice you gain are d4s; the Mage and the Magician never gain a die', () => {
  assert.strictEqual(M.node('p-sentry').down, 'Dice you gain are d4s (the Mage and the Magician: you never gain a die).');
  // The Warrior: a die reward is a d4, nothing is refused.
  const w = M.apply(D.newRun('R3SN-00001'), ['p-sentry'], null), d0 = w.dice;
  assert.ok(D.d4Gain(w) && !D.noGain(w));
  assert.strictEqual(D.addDie(w, 6), true); assert.strictEqual(w.dice, d0 + 1); assert.strictEqual(D.diceSides(w)[d0], 4);
  w.offer = [{ t: 'die' }, { t: 'die4' }, { t: 'art', id: 'pebble' }];
  assert.deepStrictEqual(w.offer.map((o, i) => D.cantTake(w, i)), ['', '', '']);
  // A one-turn die (Sling Stone) comes in as a d4.
  D.enter(w, D.choices(w)[0]); w.fight.sling = true; D.endTurn(w);
  if (w.fight) { assert.strictEqual(w.fight.dice.length, w.dice + 1); assert.strictEqual(w.fight.dice[w.dice].s, 4); }
  // Without the pact the same die is a d6.
  const p = M.apply(D.newRun('R3SN-00001'), [], null); D.addDie(p, 6); assert.strictEqual(D.diceSides(p)[d0], 6);
  // The Mage: as before, never a die.
  const m = M.apply(D.newRun('R3MO-00001'), ['p-sentry'], null), m0 = m.dice;
  assert.ok(D.noGain(m)); assert.strictEqual(D.addDie(m, 4), false); assert.strictEqual(m.dice, m0);
  m.offer = [{ t: 'die' }, { t: 'heart' }]; assert.deepStrictEqual(m.offer.map((o, i) => !!D.cantTake(m, i)), [true, false]);
  // The Magician: no Worn Chip re-roll.
  const k = fight('R3K-00001', ['p-sentry'], (t) => t.arts.push('chip'));
  assert.ok(D.noGain(k)); assert.strictEqual(D.handRR(k, k.fight), D.HAND.rr);
});

test('Signature boxes: one a class tree, out of the pact list, a different class opens each', () => {
  assert.deepStrictEqual(M.PACTS.map((p) => p.id), ['p-glass', 'p-chain', 'p-heavy', 'p-paid', 'p-corner', 'p-bond', 'p-small', 'p-wager', 'p-pack', 'p-sentry']);
  const by = {};
  D.CLASSES.forEach((k) => {
    const b = M.treeNodes(k.id).filter((n) => n.sig);
    assert.strictEqual(b.length, 1, k.id);
    assert.strictEqual(b[0].br, 'S'); assert.notStrictEqual(b[0].by, k.id, 'another class opens it');
    assert.ok(M.ach(b[0].id).text.indexOf('As the ' + D.cls(b[0].by).name) === 0, b[0].id);
    by[b[0].by] = b[0].id;
  });
  assert.strictEqual(Object.keys(by).length, 6, 'each class opens exactly one box');
  assert.deepStrictEqual(by, { guardian: 'p-wild', warrior: 'p-oath', mage: 'p-volley', druid: 'p-lean', magician: 'p-feral', archer: 'p-billing' });
  // Locked until its task; then bought like a box, no pact slot; it works only for its own class.
  const st = M.blank(); st.pips = 999; st.played = { warrior: true, mage: true }; const lv = { won: 3 };
  assert.match(M.cantBuy(st, lv, 'p-wild'), /^Locked: As the Guardian/);
  st.ach['p-wild'] = 1;
  st.own = ['p-glass', 'p-chain'];   // 2 pacts held
  assert.strictEqual(M.cantBuy(st, lv, 'p-wild'), '');
  assert.ok(M.buy(st, lv, 'p-wild')); assert.deepStrictEqual(M.pactsHeld(st), ['p-glass', 'p-chain']);
  assert.strictEqual(M.sigOpen(st), 1);
  assert.strictEqual(M.pperks(st.own, 'warrior', 'sword').fury, 4);
  assert.ok(!M.perks(st.own, 'warrior'), 'not a tree perk too (counted once)');
  assert.ok(!M.pperks(['p-wild'], 'mage', 'oak'), 'not the Mage');
  assert.strictEqual(M.apply(D.newRun('R3MO-00001'), ['p-wild'], null).maxHp, D.newRun('R3MO-00001').maxHp);
  // A class respec takes it back (70%), the Pacts respec does not.
  M.respec(st, 'pact'); assert.ok(M.owns(st, 'p-wild'));
  const p0 = st.pips; M.respec(st, 'warrior'); assert.ok(!M.owns(st, 'p-wild')); assert.strictEqual(st.pips - p0, Math.floor(M.SIG_COST * M.REFUND));
});

test('Signature box effects', () => {
  // Wild Fury: each Fury stack +4 (max health -6).
  let s = fight('RSN-48213', ['p-wild']); s.fight.fury = 3; assert.strictEqual(D.furyDmg(s), 3 * 5);   // 1 + 4 a stack
  // Thorn Oath: Thorns xM.OATH_X (v1.130.0: 3), blocks 1 less.
  s = fight('RGT-48213', ['p-oath']); s.fight.dice = [{ v: 3, on: -1 }]; D.place(s, 0, gi(s, 'shield')); assert.strictEqual(s.fight.pBlock, 2);
  // Volley: the first hit in a turn as is, each hit after it +4.
  s = fight('RASN-48213', ['p-volley']);
  const bow = gi(s, 'short'); s.fight.dice = [{ v: 2, on: -1 }, { v: 2, on: -1 }]; delete s.gear[bow].dn;
  const h0 = s.fight.hp; D.place(s, 0, bow); const a = h0 - s.fight.hp; D.place(s, 1, bow); const b = h0 - a - s.fight.hp;
  assert.strictEqual(b, a + M.node('p-volley').fx.volley, 'the 2nd shot +4'); assert.strictEqual(M.node('p-volley').fx.volley, 4);
  assert.strictEqual(s.maxHp, M.apply(D.newRun('RASN-48213'), [], null).maxHp - 4);
  // Lean Spells: spells cost 1 less.
  s = fight('RMO-48213', ['p-lean']); assert.strictEqual(D.spellCost(s, gi(s, 'arc')), D.CARDS.arc.cost - 1);
  // Feral Oath: a transform heals 3.
  s = fight('RHB-48213', ['p-feral']); s.hp = 5; const ev = []; D.transform(s, s.fight, ev); assert.ok(ev.some((e) => e.k === 'heal' && e.why === 'feral' && e.n === 3));
  // Top Billing: each hand hits 1.5 more a step up the ladder, round down (High Card 0 ... Four of a Kind 10); Five of a Kind as is.
  const k = fight('RK-48213', []), kb = fight('RK-48213', ['p-billing']);
  [['high', [1, 2, 4, 6, 9]], ['pair', [4, 4, 1, 2, 9]], ['three', [6, 6, 6, 1, 2]], ['full', [7, 7, 7, 2, 2]], ['four', [8, 8, 8, 8, 1]]].forEach(([id, v]) => {
    const o = D.handEval(k, v, false, 0, false), ob = D.handEval(kb, v, false, 0, false);
    assert.strictEqual(o.id, id); assert.strictEqual(ob.hit - o.hit, Math.floor(D.HAND_IDS.indexOf(id) * 1.5), id);
  });
  assert.strictEqual(D.handEval(kb, [5, 5, 5, 5, 5], false, 0, false).hit, D.handEval(k, [5, 5, 5, 5, 5], false, 0, false).hit);
});

test('Signature tasks: each one, as the right class and level only', () => {
  // Guardian: Grudge filled to 10 three times in one run -> Wild Fury.
  let s = fight('R1GT-00001', []);
  for (let i = 0; i < 3; i++) { s.fight.grudge = 0; D.grudgeAdd(s, 10); assert.deepStrictEqual(sig(s), i < 2 ? [] : ['p-wild']); }
  assert.deepStrictEqual(s.sigNew, ['p-wild'], 'the page pops it once');
  // Warrior, level 3+: win a fight after 8+ hits -> Thorn Oath. The count is the fight's foe hits that reached you.
  s = fight('R3SN-00001', []); s.fight.step = 0; s.fight.dice = []; s.hp = s.maxHp = 99;
  const t0 = s.fight.tookN || 0; D.endTurn(s); assert.ok((s.fight.tookN || 0) > t0, 'a foe hit counts');
  const win = (t, n) => { t.fight.tookN = n; t.fight.hp = 1; t.fight.dice = [{ v: 6, on: -1 }]; D.place(t, 0, gi(t, 'sword')); };
  s = fight('R3SN-00001', []); win(s, 7); assert.deepStrictEqual(sig(s), []);
  s = fight('R3SN-00001', []); win(s, 8); assert.deepStrictEqual(sig(s), ['p-oath']);
  s = fight('R2SN-00001', []); win(s, 12); assert.deepStrictEqual(sig(s), [], 'level 2');
  // Mage, level 3+: 5 spell hits in one turn (an Arc that hits twice is 2) -> Volley.
  const arcs = (code, n) => { const t = fight(code, []); t.gear.push({ id: 'arc', up: false }); Object.assign(t.fight, { mana: 40, shock: 4 }); for (let i = 0; i < n; i++) D.cast(t, t.gear.length - 1); return t; };
  assert.deepStrictEqual(sig(arcs('R3MO-00001', 2)), [], '4 hits');
  assert.deepStrictEqual(sig(arcs('R3MO-00001', 3)), ['p-volley'], '6 hits');
  assert.deepStrictEqual(sig(arcs('R2MO-00001', 3)), [], 'level 2');
  // Druid: transform twice in one fight -> Lean Spells.
  s = fight('RHB-00001', []); D.transform(s, s.fight, []); assert.deepStrictEqual(sig(s), []); D.transform(s, s.fight, []); assert.deepStrictEqual(sig(s), ['p-lean']);
  // Magician, level 2+: heal 10+ in one fight -> Feral Oath.
  s = fight('R2K-00001', []); s.hp = 1; s.maxHp = 40; D.healBy(s, 6); assert.deepStrictEqual(sig(s), []); D.healBy(s, 4); assert.deepStrictEqual(sig(s), ['p-feral']);
  s = fight('R1K-00001', []); s.hp = 1; s.maxHp = 40; D.healBy(s, 20); assert.deepStrictEqual(sig(s), [], 'level 1');
  // Archer, level 3+: Aim on every turn of a boss fight but the last -> Top Billing. D.aim counts a turn once.
  s = fight('R3ASN-00001', []); s.fight.dice = [{ v: 3, on: -1 }, { v: 4, on: -1 }];
  assert.ok(D.aim(s, 0)); assert.strictEqual(s.fight.aimN, 1); D.unaim(s); assert.strictEqual(s.fight.aimN, 0); D.aim(s, 1); assert.strictEqual(s.fight.aimN, 1);
  const boss = (code, aims, turn) => { const t = fight(code, []); Object.assign(t.fight, { foe: 'toad', turn: turn, aimN: aims, hp: 1, phase2: true }); t.fight.dice = [{ v: 3, on: -1 }]; D.place(t, 0, gi(t, 'short')); return t; };   // v1.130.0: a 3 (the shot -2)
  assert.ok(D.FOES.toad.boss);
  assert.deepStrictEqual(sig(boss('R3ASN-00001', 4, 5)), ['p-billing']);
  assert.deepStrictEqual(sig(boss('R3ASN-00001', 3, 5)), [], 'one turn without Aim');
  assert.deepStrictEqual(sig(boss('R2ASN-00001', 4, 5)), [], 'level 2');
  // The wrong class does nothing; the run's end opens the box (M.achRun); Zen and the tutorial count for none.
  s = fight('R3MO-00001', []); D.grudgeAdd(s, 10); assert.deepStrictEqual(sig(s), []);
  const st = M.blank(), r = arcs('R3MO-00001', 3); r.over = { won: false }; r.phase = 'over';
  assert.deepStrictEqual(M.achRun(st, r).done, ['p-volley']); assert.ok(M.achDone(st, 'p-volley'));
  const z = fight('RZHB-00001', []); D.transform(z, z.fight, []); D.transform(z, z.fight, []); assert.deepStrictEqual(sig(z), [], 'Zen');
});

test('Signature boxes: old saves keep what they had (held pact -> owned box, opened pact -> open box)', () => {
  // v1.85.0 save (tree version 2): Wild Fury held as a pact (30 Pips), Lean Spells opened but not held, Glass Heart held.
  const st = M.clean({ pips: 10, earned: 500, tv: M.TV, own: ['p-wild', 'p-glass'], paid: { 'p-wild': 30, 'p-glass': 30 }, ach: { 'p-lean': 1, 'p-glass': 1, 'p-wild': 1 }, played: { warrior: true, mage: true } });
  assert.ok(M.owns(st, 'p-wild') && M.node('p-wild').tree === 'warrior');
  assert.deepStrictEqual(M.pactsHeld(st), ['p-glass'], 'a pact slot is free now');
  assert.strictEqual(st.paid['p-wild'], 30);
  assert.ok(M.achDone(st, 'p-lean')); st.pips = 99; assert.strictEqual(M.cantBuy(st, { won: 3 }, 'p-lean'), '');
  assert.strictEqual(M.sigOpen(st), 2);
  assert.strictEqual(M.apply(D.newRun('RSN-00001'), st.own, null).pact.fury, 4);
  // An older save (before the split trees) holding Feral Oath: owned, paid as a pact.
  const o = M.clean({ pips: 0, own: ['p-feral', 'd-hp'] });
  assert.ok(M.owns(o, 'p-feral')); assert.strictEqual(o.paid['p-feral'], M.PACT_COST);
});
