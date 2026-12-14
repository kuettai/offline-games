// Pip Climb foe dice round 2 (design offline-apps-design/foe-dice-2) and Weak bands.
// Run: node --test tests/logic-foedice2.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');

// A fight in the first room of code against foe, plain and big; fd: [[id, v, more]]; dice: values.
function fight(code, foe, fd, dice, more) {
  const s = D.newRun(code || 'R5SN-48213');
  if (more) more(s);
  D.enter(s, D.choices(s)[0]);
  const f = s.fight;
  f.foe = foe || 'rat'; f.step = 0; f.hp = f.max = f.turnHp = 200; f.block = f.guard = 0; f.traits = []; f.add = 0; f.rage = 0;
  f.fdLv = 5; f.fd = (fd || []).map(([id, v, x]) => Object.assign({ id, v, c: D.fdCap(s, id) }, x || {}));
  if (dice) f.dice = dice.map((v) => ({ v, on: -1 }));
  f.drk = null; f.sd = null;
  s.hp = s.maxHp = 50;
  return s;
}
const ids = (s) => s.fight.fd.map((o) => o.id + o.v).join(' ');

test('Weak bands (your Weak): Weak N takes N/2 (round up) off each hit; cap 6; it adds up; drops 1 a turn', () => {
  assert.deepStrictEqual([0, 1, 2, 3, 4, 5, 6, 9].map(D.weakCut), [0, 1, 1, 2, 2, 3, 3, 3]);
  // Your Weak: your hits.
  const s = fight('R3SN-48213', 'rat', [], [5, 5, 5, 5]);
  const f = s.fight;
  f.weak = 3;
  const c = s.gear.findIndex((g) => g.id === 'sword');
  const hp0 = f.hp;
  D.place(s, 0, c);
  const plain = fight('R3SN-48213', 'rat', [], [5, 5, 5, 5]);
  D.place(plain, 0, c);
  assert.strictEqual((hp0 - f.hp), (200 - plain.fight.hp) - 2, 'Weak 3: 2 less a hit');
  // Foe Weak: its hits (the intent).
  f.foe = 'rat'; f.step = 0; f.fweak = 0;
  const n0 = D.intent(f).n;
  f.fweak = 5; assert.strictEqual(D.intent(f).n, n0 - D.foeWeakCut(n0), 'v1.92.0: foe Weak is 30% a hit, not the bands');
  f.fweak = 2; assert.strictEqual(D.intent(f).n, n0 - D.foeWeakCut(n0));
  // Your Weak adds up from foe moves, 6 at most; it drops 1 at the end of each of your turns.
  const t = fight('R3SN-48213', 'rat', [], [1, 1, 1, 1]);
  const g = t.fight;
  g.weak = 5; g.foe = 'rat'; g.step = 2;   // the Bog Rat's 3rd move: Bite + Weak 2
  assert.ok(D.intent(g).fx && D.intent(g).fx.weak === 2);
  D.endTurn(t);
  assert.strictEqual(t.fight.weak, 6, '5 - 1 (your turn) + 2 = 6, the cap');
  t.fight.step = 0; D.endTurn(t);
  assert.strictEqual(t.fight.weak, 5, 'drops 1 a turn');
  // Foe Weak adds up to 6 and drops 1 at each foe move.
  const u = fight('R3SN-48213', 'rat', [], [1, 1, 1, 1]);
  u.fight.fweak = 4; D.endTurn(u);
  assert.strictEqual(u.fight.fweak, 3);
  assert.match(D.STATUS.weak.text, /3\u20134 \u22122/);
});

test('v1.92.0 foe Weak: each foe hit deals 30% less (nearest, 1 at least on 2+); its number is moves left; your Weak keeps the bands', () => {
  assert.strictEqual(D.FOE_WEAK, 30);
  // hit size -> the cut: 1 -> 0, 2-4 -> 1, 5-8 -> 2, 9-11 -> 3, 15 -> 5 (a half rounds up).
  assert.deepStrictEqual([1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 15].map(D.foeWeakCut), [0, 1, 1, 1, 2, 2, 2, 3, 3, 3, 5]);
  const s = fight('R3SN-48213', 'rat', [], [5, 5, 5, 5]), f = s.fight;
  f.step = 0;
  const base = D.intent(f).n;
  for (const add of [0, 3, 7]) {
    f.add = add; f.fweak = 0;
    const n0 = D.intent(f).n;
    assert.strictEqual(n0, base + add);
    for (const w of [1, 3, 6]) {
      f.fweak = w;
      assert.strictEqual(D.intent(f).n, n0 - D.foeWeakCut(n0), 'Weak ' + w + ' cuts the same 30%: the number is only its moves');
      assert.strictEqual(D.intent(f).weak, D.foeWeakCut(n0));
    }
  }
  f.add = 10 - base; f.fweak = 1;
  assert.strictEqual(D.intent(f).n, 7, 'a hit of 10 deals 7');
  // A real foe move: the hit you take is 30% less; Weak drops 1 a foe move.
  const t = fight('R3SN-48213', 'rat', [], [1, 1, 1, 1]), g = t.fight;
  g.step = 0; g.add = 10 - base; g.fweak = 2; g.pBlock = 0;
  const hp0 = t.hp, x = D.intent(g).x;
  D.endTurn(t);
  assert.strictEqual(hp0 - t.hp, 7 * x, 'Weak foe: each hit of 10 deals 7');
  assert.strictEqual(t.fight.fweak, 1);
  // Your Weak: still the bands, 1 off a hit at Weak 1-2 (the user: keep it as -1), 2 at 3-4.
  const c = s.gear.findIndex((q) => q.id === 'sword');
  const hit = (wk) => { const u = fight('R3SN-48213', 'rat', [], [5, 5, 5, 5]); u.fight.weak = wk; D.place(u, 0, c); return 200 - u.fight.hp; };
  assert.strictEqual(hit(1), hit(0) - 1);
  assert.strictEqual(hit(2), hit(0) - 1);
  assert.strictEqual(hit(3), hit(0) - 2);
  // Texts: the foe chip words and Library row say 30%; the player status keeps its bands.
  assert.match(D.STATUS.weak.text, /1\u20132 \u22121/);
  assert.match(D.card({ id: 'hex', up: 0 }).text || D.CARDS.hex.text, /30% less/);
  assert.doesNotMatch(JSON.stringify(D.CARDS.trap), /1 less/);
});

test('Time Bomb: an exact die only; counts down 3 of your turns, then 3x its number past block; a 1 is a Damp Bomb', () => {
  const s = fight(null, 'rat', [['bomb', 3, { t: 3 }]], [2, 4, 3, 6]);
  assert.strictEqual(D.cantFd(s, 0, 0), 'Needs a 3.');
  assert.strictEqual(D.cantFd(s, 1, 0), 'Needs a 3.');
  assert.ok(!D.fdHit(s, 3, 0).ok, 'a 6 does not chip it');
  assert.strictEqual(s.fight.fd[0].v, 3);
  const r = D.fdHit(s, 2, 0);
  assert.ok(r.ok && !s.fight.fd.length, 'a 3 clears it');
  // The Lancet: a 1 clears a 3; an exact die keeps the Lancet for later.
  const l = fight(null, 'rat', [['bomb', 3, { t: 3 }], ['bomb', 4, { t: 3 }]], [1, 4, 5, 5], (x) => x.arts.push('lancet'));
  D.fdHit(l, 1, 1);
  assert.notStrictEqual(l.fight.lanT, l.fight.turn, 'an exact 4: Lancet unused');
  assert.ok(D.fdHit(l, 0, 0).ok && !l.fight.fd.length, 'a 1 + Lancet 2 clears a 3');
  // Countdown and blast (unblockable).
  const b = fight(null, 'slime', [['bomb', 4, { t: 3 }]], [1, 1, 1, 1]);
  b.fight.foe = 'slime'; b.fight.step = 1;   // Guard 4: no foe hit
  D.endTurn(b); assert.strictEqual(b.fight.fd[0].t, 2);
  b.fight.step = 1; D.endTurn(b); assert.strictEqual(b.fight.fd[0].t, 1);
  b.fight.step = 1; b.fight.pBlock = 30; const hp = b.hp, ev = D.endTurn(b);
  assert.ok(ev.some((e) => e.k === 'fdboom' && e.n === 12));
  assert.strictEqual(hp - b.hp, 12, '3 x 4, past block');
  assert.ok(!b.fight.fd.length);
  // A Damp Bomb never counts down; a 1 clears it.
  const d = fight(null, 'slime', [['bomb', 1, { damp: 1 }]], [1, 1, 1, 1]);
  for (let i = 0; i < 5; i++) { d.fight.step = 1; D.endTurn(d); }
  assert.strictEqual(ids(d), 'bomb1');
  // 2 bombs at most: a 3rd gives Guard 3; a 4th foe die never adds +1 to a bomb.
  const m = fight(null, 'rat', [['bomb', 2, { t: 3 }], ['bomb', 3, { t: 3 }]], [1, 1, 1, 1]);
  const ev2 = []; const b0 = m.fight.block; D.addFd(m, m.fight, 'bomb', ev2);
  assert.strictEqual(m.fight.block - b0, 3); assert.strictEqual(m.fight.fd.length, 2);
  m.fight.fd.push({ id: 'leech', v: 1, c: 4 });
  D.addFd(m, m.fight, 'leech', ev2);
  assert.strictEqual(ids(m), 'bomb2 bomb3 leech2');
  // A bomb rolls 1-4 for every class (no scaling).
  assert.strictEqual(D.fdCap(D.newRun('R5MO-00001'), 'bomb'), 4);
  assert.strictEqual(D.fdCap(D.newRun('R5K-00001'), 'bomb'), 4);
  // Cairn Mother at level 3 (v1.89.0; was 4+): Plant (Punch 5 + a Time Bomb); level 2: Punch 5 x 2 as before.
  const c4 = { foe: 'cairn', step: 3, rage: 0, add: 0, fx: false, stun: false, fdLv: 3 };
  assert.deepStrictEqual([D.intent(c4).x, D.intent(c4).fd, D.intentText(c4)], [1, 'bomb', 'Plant: Punch 5 + Time Bomb']);
  const c3 = Object.assign({}, c4, { fdLv: 2 });
  assert.deepStrictEqual([D.intent(c3).x, D.intent(c3).fd || null, D.intentText(c3)], [2, null, 'Punch 5 \u00d7 2']);
});

test('Waste Not: each usable die left becomes a Mote after the foe move; Mote: Guard +1, heal 1; stuck dice do not count', () => {
  const s = fight(null, 'slime', [], [5, 5, 5, 5]);
  const f = s.fight; f.foe = 'slime'; f.step = 1; f.traits = ['waste'];
  f.dice[3].stuck = 'sticky';
  const n = D.wasted(s);
  assert.ok(n >= 1 && n <= 3, 'the stuck die does not count: ' + n);
  const ev = D.endTurn(s);
  assert.ok(ev.some((e) => e.k === 'waste' && e.n === n));
  assert.strictEqual(s.fight.fd.filter((o) => o.id === 'mote').length, Math.min(3, n));
  assert.ok(s.fight.fd.every((o) => o.v === 2));
  // At the next foe move each Mote gives Guard +1 and heals 1.
  s.fight.hp = 100; s.fight.step = 1;
  s.fight.dice.forEach((x) => { x.on = 0; });   // nothing left: no new Motes
  const hp = s.fight.hp, motes = s.fight.fd.length, ev2 = D.endTurn(s);
  assert.strictEqual(ev2.filter((e) => e.k === 'fdtick' && e.id === 'mote').length, motes);
  assert.strictEqual(s.fight.hp, hp + motes);
  // Only the new bosses: the Grave Caller at level 3 (v1.89.0; was 4+) and the Drain Maw.
  const tr = (code, foe) => { const t = D.newRun(code); D.enter(t, D.choices(t)[0]); t.fight = null; t.phase = 'map'; D.startFight(t, foe, 0, false, false); return t.fight.traits.includes('waste'); };
  assert.deepStrictEqual([tr('R3SN-00001', 'caller'), tr('R2SN-00001', 'caller'), tr('R3SN-00001', 'king'), tr('R3SN-00001', 'cairn')], [true, false, false, false]);
  assert.ok(!D.TRAIT_IDS.some((id) => id !== 'waste' && D.TRAITS[id].stage === 9 && !Object.values(D.FOES).some((x) => x.tr && x.tr.includes(id))));   // v1.93.0: and the new bosses' own traits
});

test('Drink: your damage that turn splits in thirds (6 each at most); the boss heals, blocks next move, you take a third', () => {
  assert.deepStrictEqual(D.drinkSplit(9), { back: 3, heal: 3, guard: 3, through: 0 });
  assert.deepStrictEqual(D.drinkSplit(14), { back: 4, heal: 4, guard: 4, through: 2 });
  assert.deepStrictEqual(D.drinkSplit(25), { back: 6, heal: 6, guard: 6, through: 7 });
  const s = fight(null, 'maw', [], [6, 6, 6, 6]);
  const f = s.fight; f.foe = 'maw'; f.step = 1; f.hp = 150;   // Drink + Lap
  assert.ok(D.intent(f).drink);
  assert.match(D.intentText(f), /^Drink: your hits split \+ Lap/);
  f.drk = { x: 0 };
  const c = s.gear.findIndex((g) => g.id === 'sword');
  D.place(s, 0, c);
  assert.strictEqual(f.hp, 150, 'no damage now');
  const x = f.drk.x; assert.ok(x > 0);
  const k = D.drinkSplit(x), me = s.hp;
  f.pBlock = 99;
  const ev = D.endTurn(s);
  assert.ok(ev.some((e) => e.k === 'drink' && e.back === k.back && e.through === k.through));
  assert.strictEqual(s.fight.hp, 150 - k.through + k.heal);
  assert.ok(s.fight.block >= k.guard, 'its block next turn');
  assert.ok(me - s.hp >= k.back, 'a third back at you, past block');
  // Old foes never Drink.
  assert.ok(!Object.keys(D.FOES).some((id) => id !== 'maw' && D.FOES[id].moves.some((m) => m.drink)));
});

test('secret floor 4: L3 (v1.89.0; was L5) with any threat; Gold Camp -> Camp -> Drain Maw; +15 Pips and Deep; a loss still counts as won', () => {
  // deepOk: level 3 with 1+ threat point.
  const a = D.newRun('R3SN-00001'); M.apply(a, [], { hp: 1 }); assert.ok(D.deepOk(a));
  const b = D.newRun('R3SN-00001'); M.apply(b, [], {}); assert.ok(!D.deepOk(b));
  const c = D.newRun('R2SN-00001'); M.apply(c, [], { hp: 1 }); assert.ok(!D.deepOk(c));
  const z = D.newRun('RZSN-00001'); M.apply(z, [], { hp: 1 }); assert.ok(!D.deepOk(z), 'Zen');
  // The map: a straight line.
  const m = D.deepMap(123);
  assert.deepStrictEqual([m.types, m.foes[2], m.edges, m.boss], [['gold', 'rest', 'boss'], D.deepBoss(123), [[0, 1], [1, 2]], 2]);   // v1.93.0: the Drain Maw or The Pale Hour
  assert.strictEqual(D.foeHp(4, 'maw', false, 0), 120);
  // The stair: down goes to floor 4; End the run ends it won.
  const s = D.newRun('R5SN-00002'); M.apply(s, [], { hp: 1 }); s.phase = 'stair'; s.floor = 3; s.path = [[], [], []]; s.cleared = [[], [], []];   // v1.93.0: a code whose floor 4 is the Drain Maw
  const e = JSON.parse(JSON.stringify(s));
  assert.ok(D.stair(e, false)); assert.ok(e.phase === 'over' && e.over.won && !e.over.deep);
  assert.ok(D.stair(s, true)); assert.deepStrictEqual([s.floor, s.phase, D.choices(s)], [4, 'map', [0]]);
  // Gold Camp: buys stay open; no sleep; Walk on leaves.
  s.gold = 100; s.gear.push({ id: 'cleaver', up: false });
  D.enter(s, 0);
  assert.ok(s.gc && s.phase === 'rest' && !s.offer.some((o) => o.t === 'rest' || o.t === 'train'));
  const ups = s.offer.filter((o) => o.t === 'up').length;
  assert.ok(ups >= 2, 'every card not yet +');
  assert.ok(D.take(s, 0)); assert.strictEqual(s.phase, 'rest'); assert.strictEqual(s.gold, 100 - D.upCost(s));
  assert.strictEqual(s.offer.filter((o) => o.t === 'up').length, ups - 1);
  D.take(s, 0); D.take(s, 0); D.take(s, 0);
  assert.ok(D.take(s, -1)); assert.deepStrictEqual([s.phase, s.gc, s.gold >= 0], ['map', false, true]);
  // Camp, then the Drain Maw.
  D.enter(s, 1); assert.ok(s.offer.some((o) => o.t === 'rest')); D.take(s, 0);
  D.enter(s, 2); assert.strictEqual(s.fight.foe, 'maw'); assert.ok(s.fight.traits.includes('waste'));
  // Lose: still won, a 'lost' deep note; Pips as a won run.
  const l = JSON.parse(JSON.stringify(s));
  l.hp = 1; l.fight.foe = 'maw'; l.fight.step = 1; l.fight.pBlock = 0; l.fight.dice.forEach((x) => { x.on = 0; });
  D.endTurn(l);
  assert.deepStrictEqual([l.phase, l.over.won, l.over.deep], ['over', true, 'lost']);
  // Win: Deep, +15 base Pips.
  const w = JSON.parse(JSON.stringify(s));
  w.fight.phase2 = true; w.fight.hp = 1; w.fight.block = 0; w.fight.burn = 5;
  w.fight.dice.forEach((x) => { x.on = 0; });
  D.endTurn(w);
  assert.deepStrictEqual([w.phase, w.over.won, w.over.deep, w.deepWon], ['over', true, 'won', 1]);
  const pw = M.pipsBase(w); w.deepWon = 0; assert.strictEqual(pw - M.pipsBase(w), M.EARN.deep); w.deepWon = 1;
  assert.strictEqual(M.EARN.deep, 15);
  assert.ok(D.score(w).rows.some((r) => r.k === 'deep'));
  // A save on the stair or floor 4 loads.
  assert.ok(D.restore(JSON.parse(JSON.stringify(Object.assign({}, e, { phase: 'stair', over: null })))));
  assert.ok(D.restore(JSON.parse(JSON.stringify(s))));
});

test('Sentry Die: the Guardian tree box; its own d4; foe dice only; re-rolls with your re-rolls; counts for Waste Not only with a foe die', () => {
  const n = M.node('g-sentry');
  assert.deepStrictEqual([n.tree, n.br, n.tier, n.cost, n.req], ['guardian', 'B', 1, M.ROW_COST[5], ['g-foot']]);
  const mk = (code, own) => { const s = D.newRun(code); M.apply(s, own, null); D.enter(s, D.choices(s)[0]); return s; };
  assert.strictEqual(mk('R3GT-00001', []).fight.sd, null, 'no box: no Sentry Die');
  const s = mk('R3GT-00001', ['g-thorns', 'g-foot', 'g-sentry']);
  assert.ok(s.fight.sd && s.fight.sd.v >= 1 && s.fight.sd.v <= 4);
  assert.ok(!mk('R1GT-00001', ['g-thorns', 'g-foot', 'g-sentry']).fight.sd, 'level 0-1: no foe dice, no Sentry Die');
  // The other dice are the same with or without it.
  assert.deepStrictEqual(s.fight.dice.map((x) => x.v), mk('R3GT-00001', []).fight.dice.map((x) => x.v));
  // Cards refuse it; a foe die takes it.
  const f = s.fight;
  assert.ok(D.why(s, D.SD, 0));
  assert.strictEqual(D.cantFd(s, D.SD, 0), 'No foe die there.');
  f.fd = [{ id: 'leech', v: 1, c: 4 }];
  assert.strictEqual(D.cantFd(s, D.SD, 0), '');
  // Waste Not counts it only while a foe die is on you.
  f.traits = ['waste'];
  const w1 = D.wasted(s); f.fd = []; const w0 = D.wasted(s); f.fd = [{ id: 'leech', v: 1, c: 4 }];
  assert.strictEqual(w1 - w0, 1);
  assert.ok(D.fdHit(s, D.SD, 0).ok); assert.ok(f.sd.on >= 0 && !f.fd.length);
  // It re-rolls with your re-rolls (when unused).
  const r = mk('R3GT-00002', ['g-thorns', 'g-foot', 'g-sentry']);
  if (D.canReroll(r)) { const out = D.reroll(r, [0]); assert.ok(out.sd && out.sd.v >= 1 && out.sd.v <= 4); }
});

test('Sentry Oath: locked until the Sentry Die box; not for the Guardian; the Sentry Die; the Mage never gains a die', () => {
  const p = M.node('p-sentry');
  assert.ok(p && p.tree === 'pact' && p.cls.indexOf('guardian') < 0 && p.cls.length === 5);
  const st = M.blank(); st.pips = 999; st.played = { guardian: true }; const lv = { won: 5 };
  assert.match(M.cantBuy(st, lv, 'p-sentry'), /Sentry Die box/);
  st.own = ['g-thorns', 'g-foot', 'g-sentry'];
  assert.strictEqual(M.cantBuy(st, lv, 'p-sentry'), '');
  const s = D.newRun('R3MO-00001'); M.apply(s, ['p-sentry'], null);   // v1.87.0: the Mage (and the Magician) never gain a die; the others gain d4s
  assert.ok(D.pperk(s, 'noDie') && D.pperk(s, 'sentry'));
  const d0 = s.dice;
  assert.strictEqual(D.addDie(s, 6), false); assert.strictEqual(s.dice, d0);
  s.offer = [{ t: 'die' }, { t: 'die4' }, { t: 'art', id: 'pebble' }, { t: 'heart' }];
  assert.deepStrictEqual(s.offer.map((o, i) => !!D.cantTake(s, i)), [true, true, true, false]);
  D.enter(s, D.choices(s)[0]);
  assert.ok(s.fight.sd, 'the Sentry Die');
  const g = D.newRun('R3GT-00001'); M.apply(g, ['p-sentry'], null);
  assert.ok(!D.pperk(g, 'noDie'), 'not the Guardian');
});
