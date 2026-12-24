// Pip Parade v1.187.0 (design offline-apps-design/pipparade/cq-mechanics): Relay, Tick back, the Warm Bottle trim, the
// Hallway retune for a first-time player, and Errands (errands.js).
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'pipparade.js'));
const E = require(path.join(__dirname, '..', 'games', 'pipparade', 'errands.js'));
const casual = require(path.join(__dirname, '..', 'tools', 'pipparade-casual.js'));

function fight(stage, foes, party) {
  const S = PQ.newRun(stage, 'light', 7, party || ['pip', 'peg', 'brew']);
  S.phase = 'fight'; S.foes = []; foes.forEach((k) => { S.uid++; S.foes.push({ uid: S.uid, kind: k, hp: 999, max: 999, cd: 99, stun: 0, lid: 0, big: PQ.FOES[k].big ? PQ.FOES[k].big.every : 0, wind: 0, blk: 0, calls: 0, umb: 0, mine: 0 }); });
  return S;
}
const fired = (S, h) => S.fx.filter((e) => e.k === 'skill' && e.h === h).map((e) => e.n);

test('pipparade relay: a real 3-chain lights it; the next other hero fires one size bigger, once', () => {
  let S = fight(0, ['bunny']);
  S.lane = ['pip', 'pip', 'pip', 'peg', 'brew']; S.fx = [];
  PQ.tap(S, 0); assert.equal(S.relayT, PQ.RELAY.t); assert.equal(S.relayH, 'pip');
  assert.ok(S.fx.some((e) => e.k === 'relayon'));
  const m0 = S.meter; PQ.tap(S, 0); // peg x1 -> fires as a 2-chain
  assert.deepEqual(fired(S, 'peg'), [2]); assert.equal(S.relays, 1); assert.equal(S.relayT, 0);
  assert.equal(S.meter - m0, PQ.GAIN[1], 'the charm fills by the real count');
  PQ.tap(S, 0); assert.deepEqual(fired(S, 'brew'), [1], 'one Relay a 3-chain');
  // the same hero does not take it; a 2 becomes a 3 (and a Relay-made 3 does not light a new Relay)
  S = fight(0, ['bunny']); S.lane = ['pip', 'pip', 'pip', 'pip', 'peg', 'peg']; S.fx = [];
  PQ.tap(S, 0); PQ.tap(S, 0); assert.deepEqual(fired(S, 'pip'), [3, 1]); assert.equal(S.relayH, 'pip');
  PQ.tap(S, 0); assert.deepEqual(fired(S, 'peg'), [3]); assert.equal(S.relayT, 0, 'a Relay-made 3 lights nothing');
  assert.equal(S.three.peg, 1, '3-chains count for Errands');
});

test('pipparade relay: runs out after RELAY.t seconds; gold blocks neither use nor light it', () => {
  const S = fight(0, ['bunny']); S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0);
  for (let i = 0; i < PQ.RELAY.t * 10; i++) PQ.tick(S);
  assert.equal(S.relayT, 0); assert.equal(S.relayH, null);
  S.lane = ['peg']; S.fx = []; PQ.tap(S, 0); assert.deepEqual(fired(S, 'peg'), [1]);
  const T = fight(0, ['bunny'], ['pip', 'peg', 'brew']); T.cap = 'peg'; T.lane = ['pip', 'pip', 'pip', '*peg', 'brew']; PQ.tap(T, 0);
  PQ.tap(T, 0); assert.equal(T.relayT, PQ.RELAY.t, 'the gold block left the Relay lit'); PQ.tap(T, 0); assert.deepEqual(fired(T, 'brew'), [2]);
});

test('pipparade tick back: Shot, Volley, Frost, Trip push a foe\'s next big hit back; not while it winds up; capped', () => {
  let S = fight(4, ['umb']); const b = PQ.FOES.umb.big; S.foes[0].big = 3;
  S.lane = ['peg']; PQ.tap(S, 0); assert.equal(S.foes[0].big, 3 + PQ.DRAIN.peg0); assert.equal(S.ticked, PQ.DRAIN.peg0);
  assert.ok(S.fx.some((e) => e.k === 'tick' && e.n === PQ.DRAIN.peg0));
  S.foes[0].big = 10; S.lane = ['peg', 'peg', 'peg']; PQ.tap(S, 0); assert.equal(S.foes[0].big, b.every * PQ.DRAIN_CAP, 'capped');
  S = fight(4, ['umb']); S.foes[0].wind = 1.5; S.foes[0].big = 0; S.lane = ['peg']; PQ.tap(S, 0); assert.equal(S.foes[0].big, 0, 'no push while winding up');
  S = fight(0, ['bunny']); S.lane = ['peg']; PQ.tap(S, 0); assert.equal(S.ticked, 0, 'a foe with no big hit');
  S = fight(4, ['umb'], ['pip', 'zap', 'brew']); S.sk = { zap: 2 }; S.foes[0].big = 2; S.lane = ['zap', 'zap']; PQ.tap(S, 0); assert.equal(S.foes[0].big, 2 + 2 * PQ.DRAIN.zap2);
  assert.ok(/later/.test(PQ.skillText('peg', 0).says) && !/later/.test(PQ.skillText('peg', 2).says), 'skill words say it');
});

test('pipparade warm bottle: heal 40, shield 20, cleans (v1.187.0)', () => {
  const S = fight(0, ['bunny']); S.charm = 'bottle'; S.heroes.forEach((h) => { h.hp = 10; h.burn = 2; h.burnT = 3; }); S.meter = PQ.METER;
  PQ.useCharm(S); assert.ok(S.heroes.every((h) => h.hp === 50 && h.sh === 20 && !h.burn));
  assert.ok(PQ.CHARMS.bottle.says.includes('40') && PQ.CHARMS.bottle.says.includes('20'));
});

test('pipparade hallway: a casual first-time player wins 1.1 Coat Hooks 85% or more (100 runs)', () => {
  let w = 0;
  for (let i = 0; i < 100; i++) {
    const S = PQ.newRun(0, 'light', 1000 + i * 7919), mem = {}; let look = 0, next = casual.look(S);
    while (S.phase !== 'won' && S.phase !== 'lost' && S.t < 600) {
      PQ.tick(S); S.fx.length = 0;
      if ((look += PQ.TICK) >= next - 1e-9) { look = 0; next = casual.look(S); const a = casual(S, PQ, mem); if (a && a.charm) PQ.useCharm(S); else if (a) PQ.tap(S, a.tap); S.fx.length = 0; }
    }
    if (S.phase === 'won') w++;
  }
  assert.ok(w >= 85, 'casual 1.1: ' + w + '%');
});

const R = () => { let x = 5; return () => ((x = (x * 16807) % 2147483647) / 2147483647); };
const ctx = (top, world, open) => ({ open: open || ['pip', 'peg', 'brew', 'zap'], level: (id) => (id === 'zap' ? 1 : 3), skOpen: (id, k) => k < 1 || id !== 'zap',
  stars: (i) => (i <= top ? 3 : 0), world });

test('pipparade errands: closed before 1.2; an old or junk save gets a clean list; 3 slots, the world errand first', () => {
  assert.deepEqual(E.fix(undefined, ctx(0, 0), R()), { list: [], wq: {} });
  const e = E.fix({ list: [{ k: 'nope' }, null, { k: 'relay', n: 3, have: 9, rw: { dust: 2 } }], wq: { 1: 9, 2: 'x' } }, ctx(6, 1), R());
  assert.equal(e.list.length, E.SLOTS); assert.equal(e.wq[1], 3, 'a step past 3 is cut to 3');
  assert.equal(e.list.filter((x) => x.k === 'relay')[0].have, 3, 'progress capped at n');
  const f = E.fix(null, ctx(6, 1), R()); assert.equal(f.list[0].w, 1); assert.equal(f.list[0].st, 7); assert.equal(f.list[0].h, 'zap');
  assert.equal(f.list[0].sk, null, 'Zap Bolt not open yet: Zap alone counts');
  f.list.forEach((x) => assert.ok(E.valid(x) && E.text(x).goal && E.text(x).reward && !/undefined|\{/.test(Object.values(E.text(x)).join(' '))));
  assert.equal(E.fix(null, ctx(6, 2, ['pip', 'peg', 'brew']), R()).list.some((x) => x.w != null), false, 'no world errand for a hero not open (Nip)');
});

test('pipparade errands: a run counts; take gives XP or dust and moves the world errand on; New swaps a random one', () => {
  const c = ctx(6, 1), e = E.fix(null, c, R());
  e.list = [e.list[0], { k: 'relay', n: 3, have: 0, rw: { h: 'peg', xp: 30 } }, { k: 'tick', n: 8, have: 0, rw: { dust: 3 } }];
  const S = { stage: 7, party: ['pip', 'zap', 'brew'], sk: { zap: 0 }, relays: 2, ticked: 9.6, blocks: 0, cleans: 0, three: {} };
  assert.deepEqual(E.count(e, S, false), [2], 'a loss still counts the tick seconds; not the win');
  assert.equal(e.list[1].have, 2); assert.equal(e.list[0].have, 0);
  assert.deepEqual(E.count(e, S, true), [0, 1]);
  const save = { heroes: { pip: { xp: 0 }, peg: { xp: 0 }, brew: { xp: 0 }, zap: { xp: 5 } }, gear: { dust: 1 } };
  assert.equal(E.take({ list: [{ k: 'guard', n: 3, have: 1, rw: { dust: 2 } }], wq: {} }, 0, save, c, R()), null, 'not done: nothing');
  const rw = E.take(e, 0, save, c, R()); assert.equal(rw.xp, E.STEP_RW[0].xp); assert.equal(save.heroes.zap.xp, 5 + E.STEP_RW[0].xp);
  assert.equal(e.wq[1], 1); assert.equal(e.list[0].st, 8, 'the next step: 2.4'); assert.equal(e.list.length, E.SLOTS);
  const ti = e.list.findIndex((x) => x.k === 'tick'); E.take(e, ti, save, c, R()); assert.equal(save.gear.dust, 4);
  const ri = e.list.findIndex((x) => x.w == null); assert.ok(E.skip(e, ri, c, R())); assert.equal(e.list.length, E.SLOTS);
  assert.equal(E.skip(e, e.list.findIndex((x) => x.w != null), c, R()), false, 'the world errand stays');
  e.wq[1] = 3; e.list = e.list.filter((x) => x.w == null); E.fill(e, c, R()); assert.ok(!e.list.some((x) => x.w === 1), 'a finished world has no world errand');
});
