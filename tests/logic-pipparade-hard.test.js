// Pip Parade v1.194.0 (design offline-apps-design/pipparade/cq-mechanics 3.8-3.9): Hard stages (hard.js), the Mousetrap's
// snap, and the Gauntlet (gauntlet.js). A Normal run stays exactly as before.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'gauntlet.js'));

test('pipparade hard: opens after the world\'s Normal boss, then stage by stage', () => {
  assert.ok(!PQ.hardOpen(0, {}, {})); assert.ok(!PQ.hardWorld(0, { 3: 3 }));
  assert.ok(PQ.hardOpen(0, { 4: 1 }, {})); assert.ok(!PQ.hardOpen(1, { 4: 1 }, {})); assert.ok(PQ.hardOpen(1, { 4: 1 }, { 0: 1 }));
  assert.ok(!PQ.hardOpen(5, { 4: 1 }, { 0: 3, 1: 3, 2: 3, 3: 3, 4: 3 }), 'the Kitchen\'s Hard needs its own Normal boss');
  assert.equal(PQ.HARD.s.length, 25); PQ.HARD.s.forEach((x) => assert.ok(x > 0.3 && x < 2));
});

test('pipparade hard: stronger foes, sooner big hits, a Mousetrap a wave, more XP; Normal unchanged', () => {
  const N = PQ.newRun(4, 'light', 3), H = PQ.newRun(4, 'light', 3, null, null, null, null, null, { hard: 1 });
  assert.equal(N.hard, 0); assert.equal(H.hard, 1); assert.equal(N.gk, null);
  PQ.step(N, 2); PQ.step(H, 2);
  assert.deepEqual(N.foes.map((f) => f.kind), ['bunny', 'flicker']); assert.deepEqual(H.foes.map((f) => f.kind), ['bunny', 'flicker', 'trap']);
  const k = PQ.HARD.hp * PQ.HARD.s[4];
  assert.equal(H.foes[0].max, Math.round(PQ.FOES.bunny.hp * PQ.STAGES[4].hp * k)); assert.equal(N.foes[0].max, Math.round(PQ.FOES.bunny.hp * PQ.STAGES[4].hp));
  N.phase = H.phase = 'won'; N.stars = H.stars = 2; assert.equal(PQ.xpGain(H), Math.round(PQ.xpGain(N) * PQ.HARD.xp));
  const A = PQ.newRun(4, 'light', 3), B = PQ.newRun(4, 'light', 3); // two Normal runs play the same (no Hard leak)
  PQ.step(A, 60); PQ.step(B, 60); assert.equal(JSON.stringify(A), JSON.stringify(B));
});

test('pipparade snap: a 3-chain into a Mousetrap bites the hero once; 1- and 2-chains are safe', () => {
  const fight = () => { const S = PQ.newRun(0, 'light', 5, ['pip', 'peg', 'brew'], null, null, null, null, { hard: 1 }); S.phase = 'fight'; S.uid = 1;
    S.foes = [{ uid: 1, kind: 'trap', hp: 999, max: 999, cd: 99, stun: 0, lid: 0, big: 0, wind: 0, blk: 0, calls: 0, umb: 0, mine: 0 }]; return S; };
  let S = fight(); const pip = S.heroes.find((h) => h.id === 'pip'), hp0 = pip.hp;
  S.lane = ['pip', 'pip']; PQ.tap(S, 0); assert.equal(pip.hp, hp0); assert.ok(!S.snaps);
  S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0); assert.ok(pip.hp < hp0); assert.equal(S.snaps, 1);
  assert.ok(S.fx.some((e) => e.k === 'snap' && e.h === 'pip'));
  S = fight(); S.lane = ['peg', 'peg', 'peg']; S.sk = { peg: 2 }; S.foes.push(Object.assign({}, S.foes[0], { uid: 2 })); PQ.tap(S, 0);
  assert.equal(S.snaps, 1, 'once a chain, even when it hits two traps');
});

test('pipparade gauntlet: opens after the Dust King; boss waves only; HP carried, the fallen stay down; loot', () => {
  assert.ok(!PQ.gauntOpen({ 23: 3 })); assert.ok(PQ.gauntOpen({ 24: 1 }));
  const S = PQ.gauntStart('light', 9, ['pip', 'peg', 'brew']);
  assert.equal(S.stage, PQ.GAUNT.bosses[0]); assert.equal(S.gk, 0); assert.equal(S.hard, 1); assert.equal(S.wave, PQ.STAGES[S.stage].waves.length - 1);
  PQ.step(S, 2); assert.ok(S.foes.some((f) => f.kind === 'umb'));
  assert.equal(PQ.gauntNext(S, 1), null, 'not won: no next');
  S.phase = 'won'; S.heroes[0].hp = Math.round(S.heroes[0].max * 0.2); S.heroes[1].hp = 0; S.heroes[1].down = 1;
  const N = PQ.gauntNext(S, 4); assert.equal(N.gk, 1); assert.equal(N.stage, PQ.GAUNT.bosses[1]); assert.equal(N.gb, 1);
  assert.equal(N.heroes[0].hp, Math.round(N.heroes[0].max * (0.2 + PQ.GAUNT.rest))); assert.equal(N.heroes[1].down, 1);
  assert.ok(N.heroes[2].hp === N.heroes[2].max);
  N.phase = 'won'; N.gk = 3; assert.equal(PQ.gauntNext(N, 1), null, 'after the 4th: done');
  assert.deepEqual([0, 1, 2, 3, 4].map(PQ.gauntLoot), [0].concat(PQ.GAUNT.loot));
  assert.ok(PQ.valid(S) && PQ.valid(N));
  const old = PQ.fix(JSON.parse(JSON.stringify(S))); assert.equal(old.gk, 0);
  const pre = JSON.parse(JSON.stringify(S)); delete pre.hard; delete pre.gk; PQ.fix(pre); assert.equal(pre.hard, 0); assert.equal(pre.gk, null, 'an old run: Normal');
});
