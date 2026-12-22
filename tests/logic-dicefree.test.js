// Pip Climb v1.95.0 (the user's ideas): Shake Off (any die: clear your statuses, heal), Slip Free (any die: block, free 1
// die a foe took or locked; none: the die rolls again) and the Loose Knot (once a fight, the first die a foe takes or
// locks is yours again). Pools, the Magician and the Armsmaster, the bot. Run: node --test tests/logic-dicefree.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const S = require('../tools/dice-sim.js');

// A fight in the first room of code, the foe at 99 health, no traits or foe dice; more(s, f) before the turn.
function fight(code, more) {
  const s = D.newRun(code || 'R3SN-48213');
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.hp = f.max = 99; f.block = f.guard = 0; f.traits = []; f.off = null; f.fd = null; f.fdLv = 0;
  s.hp = 20; s.maxHp = 30;
  if (more) more(s, f);
  return s;
}
const add = (s, id, up) => { s.gear.push({ id, up: !!up }); return s.gear.length - 1; };
// The next turn (the foe skips its move): Hex, traits and the Loose Knot work at its start.
const next = (s, more) => { const f = s.fight; f.stun = true; if (more) more(s, f); D.endTurn(s); return s.fight; };

test('the cards and the artifact: names, any die, pools, shared', () => {
  assert.equal(D.CARDS.shake.name, 'Shake Off');
  assert.equal(D.CARDS.slip.name, 'Slip Free');
  assert.equal(D.ARTS.loose.name, 'Loose Knot');
  assert.deepEqual([D.CARDS.shake.need, D.CARDS.slip.need], [[1, 6], [1, 6]]);
  // Rules 3 draws only, last in the pool (offer()): rules 1-2 codes draw as before. Seen over many rooms.
  const seen = (code, kind) => { const got = {}; for (let i = 0; i < 400; i++) { const s = D.newRun(code.replace('#', String(10000 + i))); D._offer(s, kind).forEach((o) => { if (o.id) got[o.id] = 1; }); } return got; };
  for (const c of ['R3SN-#', 'R3ASN-#', 'R3MO-#', 'R3GT-#', 'R3HB-#']) {
    const f = seen(c, 'fight'), e = seen(c, 'elite');
    assert.ok(f.shake && !f.slip, c + ' fights: Shake Off'); assert.ok(e.slip && e.loose, c + ' elites: Slip Free, Loose Knot');
  }
  for (const c of ['R3S-#', 'R3AS-#']) { const f = seen(c, 'fight'), e = seen(c, 'elite'); assert.ok(!f.shake && !e.slip && !e.loose, c + ': rules 2, none'); }
  const k = seen('R3K-#', 'elite'); assert.ok(k.loose && !k.slip && !k.shake, 'the Magician: only the Loose Knot');
  for (const p of [D.POOL, D.APOOL, D.MPOOL, D.GPOOL, D.DPOOL, D.RARE, D.ARARE, D.MRARE, D.GRARE, D.DRARE, D.ART_IDS3]) assert.ok(p.indexOf('shake') < 0 && p.indexOf('slip') < 0 && p.indexOf('loose') < 0);
  assert.equal(D.cardCls('shake'), ''); assert.equal(D.cardCls('slip'), '');
  // No name the game had before (the Pip shop's Clean Slate, Catch Knot).
  const names = Object.keys(D.CARDS).filter((id) => id !== 'shake' && id !== 'slip').map((id) => D.CARDS[id].name)
    .concat(Object.keys(D.ARTS).filter((id) => id !== 'loose').map((id) => D.ARTS[id].name), Object.keys(D.SHOP).map((id) => D.SHOP[id].name));
  for (const n of ['Shake Off', 'Slip Free', 'Loose Knot']) assert.equal(names.indexOf(n), -1, n);
});

test('Shake Off: any die clears Weak, Clumsy, Frozen (a frozen card thaws now) and Mute, then heals; + heals 1 more', () => {
  const s = fight(), f = s.fight, c = add(s, 'shake');
  f.weak = 3; f.clumsy = 2; f.freeze = 1; f.mute = 1; f.frozen = 0;
  f.dice = [6, 1].map((v) => ({ v, on: -1 }));
  assert.match(D.why(s, 0, 0), /is frozen this turn/);
  assert.match(D.preview(s, 0, c), /Clear your statuses, heal 2/);
  const r = D.place(s, 0, c);
  assert.ok(r.ok);
  assert.deepEqual([f.weak, f.clumsy, f.freeze, f.mute, f.frozen], [0, 0, 0, 0, -1]);
  assert.equal(s.hp, 22);   // v1.161.0: heal 2 (was 1)
  assert.equal(D.why(s, 1, 0), '', 'the frozen card works again');
  assert.equal(D.why(s, 1, c), 'Shake Off is used this turn.');
  const u = fight(), uc = add(u, 'shake', true);
  u.fight.dice = [{ v: 2, on: -1 }];
  D.place(u, 0, uc);
  assert.equal(u.hp, 23, 'Shake Off+ heals 3');
});

test('Slip Free: block, then frees the highest die a trait holds; none: the die rolls again', () => {
  const s = fight(), f = s.fight, c = add(s, 'slip');
  f.dice = [2, 5, 6, 3].map((v) => ({ v, on: -1 }));
  f.dice[1].stuck = 'sticky'; f.dice[2].stuck = 'thief';
  assert.match(D.preview(s, 0, c), /^block 3, free your 6$/);
  const r = D.place(s, 0, c);
  assert.equal(f.pBlock, 3);
  assert.deepEqual(r.ev[1].how, { k: 'stuck', v: 6, why: 'thief', d: 2 });
  assert.equal(f.dice[2].stuck, undefined); assert.equal(f.dice[1].stuck, 'sticky');
  assert.equal(D.why(s, 2, 0), '', 'the 6 plays');
  // Nothing held: the die comes back rolled again (seeded), block too.
  const t = fight(), g = t.fight, tc = add(t, 'slip', true);
  g.dice = [{ v: 1, on: -1 }];
  assert.match(D.preview(t, 0, tc), /^block 4, this die rolls again$/);
  const r2 = D.place(t, 0, tc);
  assert.equal(g.pBlock, 4);
  assert.equal(g.dice.length, 2); assert.equal(g.dice[1].from, 0);
  assert.equal(r2.ev[1].k, 'reroll');
  const again = fight(), ac = add(again, 'slip', true); again.fight.dice = [{ v: 1, on: -1 }]; D.place(again, 0, ac);
  assert.equal(again.fight.dice[1].v, g.dice[1].v, 'same code, same roll');
});

test('Slip Free: a die Hex or Cobweb took is rolled now (the die that was not rolled)', () => {
  const s = fight();
  const full = next(fight()).dice.map((x) => x.v);
  const f = next(s, (t, g) => { g.hex = 1; });
  assert.equal(f.dice.length, s.dice - 1);
  assert.equal(f.took, 1);
  const c = add(s, 'slip');
  const r = D.place(s, 0, c);
  assert.deepEqual(r.ev[1].how.k, 'took');
  assert.equal(f.dice.length, s.dice);
  assert.equal(f.dice[f.dice.length - 1].v, full[s.dice - 1], 'the Hex took the last die: it is back');
  assert.equal(f.took, 0);
});

test('Loose Knot: once a fight, the first die a foe takes is yours again at the turn start', () => {
  const s = fight(); s.arts.push('loose');
  const f = next(s, (t, g) => { g.traits = ['sticky']; });
  assert.ok(f.dice.every((x) => !x.stuck), 'the Sticky die is free');
  assert.equal(f.looseT, f.turn); assert.equal(f.looseHow.k, 'stuck');
  const f2 = next(s);
  assert.ok(f2.dice.some((x) => x.stuck === 'sticky'), 'once a fight');
  // Hex: the die comes back.
  const h = fight(); h.arts.push('loose');
  const fh = next(h, (t, g) => { g.hex = 1; });
  assert.equal(fh.dice.length, h.dice); assert.equal(fh.looseHow.k, 'took');
  // Nothing taken: it waits.
  const w = fight(); w.arts.push('loose');
  const fw = next(w);
  assert.ok(!fw.looseUsed);
});

test('the Magician: the Loose Knot unlocks its lowest die a foe locked; the Armsmaster: a Hex takes the 4, it is back', () => {
  const k = fight('RK-48213'); k.arts.push('loose');
  const fk = next(k, (t, g) => { g.hex = 2; });
  assert.equal(fk.dice.length, D.KDICE);
  assert.equal(fk.dice.filter((x) => x.lock === 'hex').length, 1, 'one of the 2 Hex locks is gone');
  assert.equal(fk.looseHow.k, 'lock');
  const a = fight('RKA-48213'); a.arts.push('loose');
  const plain = next(fight('RKA-48213'), (t, g) => { g.hex = 1; }).dice.map((x) => x.v);
  assert.deepEqual(plain, [1, 2, 3]);
  const fa = next(a, (t, g) => { g.hex = 1; });
  assert.deepEqual(fa.dice.map((x) => x.v), [1, 2, 3, 4]);
});

test('the bot: plays Shake Off on a status and Slip Free on a held die; values the Loose Knot', () => {
  const s = fight(), f = s.fight, c = add(s, 'shake');
  f.weak = 4; f.dice = [{ v: 1, on: -1 }];
  const m = S.best(s, 1);
  assert.ok(m && m.c === c, 'Shake Off clears Weak 4');
  const t = fight(), g = t.fight, tc = add(t, 'slip');
  g.dice = [1, 6].map((v) => ({ v, on: -1 })); g.dice[1].stuck = 'thief';
  const m2 = S.best(t, 1);
  assert.ok(m2 && m2.c === tc && m2.d === 0, 'the 1 on Slip Free frees the 6');
  assert.ok(S.bot('R3SN-00007').s);
});
