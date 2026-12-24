// Pip Parade v1.195.0 (design offline-apps-design/pipparade/cq-mechanics 3.10-3.11): the Laundry Chute (chute.js) and the
// Keepsakes (keepsakes.js). Normal, Hard and Gauntlet runs do not change.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'chute.js'));
const K = require(path.join(__dirname, '..', 'games', 'pipparade', 'keepsakes.js'));

test('pipparade chute: 10 floors and a softer twin each; a daily ban from the local date in a 6-day turn', () => {
  assert.equal(PQ.CHUTE_RULES.floors, 10); assert.equal(PQ.CHUTE.length, 20);
  PQ.CHUTE.slice(0, 10).forEach((c, f) => { const t = PQ.CHUTE[f + 10]; assert.equal(c.floor, f); assert.equal(t.floor, f); assert.ok(t.relief && t.hp <= c.hp + 0.1, 'floor ' + (f + 1)); c.waves.forEach((w) => w.forEach((k) => assert.ok(PQ.FOES[k], k))); });
  const days = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'];
  const one = days.map((d) => PQ.chuteBan(d, 0)); one.forEach((b) => assert.equal(b.length, 1));
  assert.deepEqual(one.map((b) => b[0]).sort(), PQ.ALL.slice().sort(), 'each hero sits out one day in six');
  assert.deepEqual(PQ.chuteBan('2026-12-26', 0), PQ.chuteBan('2026-12-20', 0), 'six days later: the same ban');
  days.forEach((d) => { const b = PQ.chuteBan(d, 5); assert.equal(b.length, 2); assert.equal(b[0], PQ.chuteBan(d, 0)[0]); });
  assert.deepEqual(PQ.chuteBan('bad', 0), [PQ.ALL[0]], 'a junk date: day 0');
});

test('pipparade chute: opens after 3.5; today\'s floors reset on a new date; the best never drops; dust once a floor a day', () => {
  assert.ok(!PQ.chuteOpen({ 13: 3 })); assert.ok(PQ.chuteOpen({ 14: 1 }));
  let c = PQ.chuteDay(undefined, '2026-12-24'); assert.deepEqual(c, { day: '2026-12-24', done: 0, best: 0 });
  assert.equal(PQ.chuteWin(c, 0), PQ.CHUTE_RULES.dust[0]); assert.equal(PQ.chuteWin(c, 0), 0, 'a floor won again today: no dust');
  assert.equal(PQ.chuteWin(c, 1), PQ.CHUTE_RULES.dust[1]); assert.deepEqual([c.done, c.best], [2, 2]);
  c = PQ.chuteDay(c, '2026-12-25'); assert.deepEqual([c.done, c.best], [0, 2], 'a new day: floor 1 again, best kept');
  assert.deepEqual(PQ.chuteDay({ day: 'x', done: 99, best: -4 }, 'x'), { day: 'x', done: 10, best: 0 }, 'junk is clamped');
});

test('pipparade chute: a floor run fights its own waves; a Brew-ban day fights the softer twin; Normal and Hard unchanged', () => {
  const day = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'].find((d) => PQ.chuteBan(d, 0)[0] !== 'brew');
  const bday = ['2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25'].find((d) => PQ.chuteBan(d, 0)[0] === 'brew');
  const S = PQ.chuteStart(1, day, 'light', 4, ['pip', 'zap', 'brew']); assert.equal(S.cf, 1); assert.equal(PQ.stageOf(S), PQ.CHUTE[1]);
  PQ.step(S, 2); assert.deepEqual(S.foes.map((f) => f.kind), PQ.CHUTE[1].waves[0]);
  assert.equal(S.foes[0].max, Math.round(PQ.FOES.can.hp * PQ.CHUTE[1].hp));
  assert.equal(PQ.chuteStart(1, bday, 'light', 4, ['pip', 'zap', 'tuff']).cf, 11);
  S.phase = 'won'; S.stars = 1; assert.equal(PQ.xpGain(S), 10 + 5 * PQ.CHUTE[1].w + 2 * PQ.CHUTE[1].n + 3);
  assert.ok(PQ.valid(S)); const old = JSON.parse(JSON.stringify(S)); delete old.cf; PQ.fix(old); assert.equal(old.cf, null);
  const N = PQ.newRun(7, 'light', 9), H = PQ.newRun(7, 'light', 9, null, null, null, null, null, { hard: 1 });
  assert.equal(PQ.stageOf(N), PQ.STAGES[7]); assert.equal(PQ.stageOf(H), PQ.STAGES[7]); assert.equal(N.cf, null);
  const A = PQ.newRun(12, 'light', 5), B = PQ.newRun(12, 'light', 5); PQ.step(A, 40); PQ.step(B, 40); assert.equal(JSON.stringify(A), JSON.stringify(B));
});

test('pipparade keepsakes: 12, each found once, from a run or a page secret; old and junk saves', () => {
  assert.equal(K.LIST.length, 12); assert.equal(new Set(K.LIST.map((k) => k.id)).size, 12);
  K.LIST.forEach((k) => assert.ok(k.name && k.hint && k.says && k.says.length < 120));
  assert.deepEqual(K.fix({ spool: '2026-12-24', nope: '1', relay5: 7 }), { spool: '2026-12-24' });
  const keep = {}; assert.deepEqual(K.find(keep, 'owl', 'd'), ['owl']); assert.deepEqual(K.find(keep, 'owl', 'd'), [], 'once');
  const S = { party: ['tuff', 'nip', 'zap'], relays: 5, blocks: 5, ticked: 10.5, tricks: 1, hard: 1, gk: null, snaps: 0, stars: 3, charm: 'light', cf: null };
  const got = K.afterRun(keep, S, true, { charmsWon: {} }, 'd');
  assert.deepEqual(got.sort(), ['clock', 'guard5', 'hard3', 'late', 'nosnap', 'relay5', 'spool', 'trick'].sort());
  assert.deepEqual(K.afterRun(keep, S, true, { charmsWon: {} }, 'd'), [], 'nothing twice');
  const k2 = {}; assert.deepEqual(K.afterRun(k2, Object.assign({}, S, { relays: 0, blocks: 0, ticked: 0, tricks: 0, hard: 0 }), false, null, 'd'), [], 'a loss with nothing special');
  assert.deepEqual(K.afterRun(k2, { party: ['pip', 'peg', 'brew'], gk: 3, hard: 1, stars: 1, charm: 'key' }, true, null, 'd'), ['gaunt4']);
  assert.deepEqual(K.afterRun(k2, { party: ['pip', 'peg', 'brew'], cf: 19, hard: 0, stars: 1, charm: 'key' }, true, null, 'd'), ['chute10'], 'floor 10 (its softer twin too)');
  const cw = { light: 1, bottle: 1, fort: 1, cube: 1, salts: 1 };
  assert.deepEqual(K.afterRun({}, { party: ['pip', 'peg', 'brew'], stars: 1, charm: 'key', cf: null }, true, { charmsWon: cw }, 'd'), ['charms']);
});
