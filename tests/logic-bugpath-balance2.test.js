// Bug Path review balance part 2 (offline-apps-design/reviews/bug-path fix list #10, #11, #12, #6; design and sims
// offline-apps-design/bug-path-2/review-balance): a gentler Switchback, stronger Common rows 1-4, calling a wave
// early, and Crumbs for a new best mark level.
// Run: node --test tests/logic-bugpath-balance2.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');
require('../games/bugpath/save.js');
require('../games/bugpath/challenge.js');

function play(s, until) { for (let i = 0; i < 200000 && !s.over && !until(s); i++) BP.step(s, 0.05); }

test('fix 10: Switchback has 12 waves, one boss at the end and no Shades; Staple Run and the Challenge keep the 20', () => {
  const W = BP.MAPS[1].waves;
  assert.equal(W.length, 12);
  const kinds = new Set(W.flat().map((g) => g[0]));
  assert.ok(!kinds.has('shade'), 'no Shades on stage 1');
  assert.ok(kinds.size <= 7, 'at most 7 bug kinds: ' + [...kinds]);
  const bosses = W.map((w, i) => (w.some((g) => BP.BUGS[g[0]].boss) ? i + 1 : 0)).filter(Boolean);
  assert.deepEqual(bosses, [12], 'one boss, on the last wave');
  assert.ok(BP.MAPS[2].waves.flat().some((g) => g[0] === 'shade'), 'Shades come on Spiral');
  assert.equal(BP.MAPS[5].waves.length, 20, 'Staple Run keeps its 20 waves');
  assert.equal(BP.MAPS[1].chWaves.length, 20);
  const c = BP.newChallenge(1);
  assert.equal(c.waves, 20, 'the Switchback Challenge plays its 20 waves');
  assert.deepEqual(BP.queueOf(c, 15).map((q) => q.t).filter((t) => BP.BUGS[t].boss), ['mother'], 'its wave 15 is the Moth Mother');
  assert.equal(BP.queueOf(c, 1)[0].scale, BP.MAPS[1].chHp, 'and its own health');
  assert.equal(BP.newGame(1).waves, 12);
  assert.equal(BP.bossOf(c, 20), 'hive'); assert.equal(BP.bossOf(1, 12), 'queen'); assert.equal(BP.bossOf(BP.newGame(1), 5), null);
});

test('fix 10: an old Switchback win (20 waves) is still a win after the save is read', () => {
  const rd = BP.readSave(JSON.stringify({ v: 2, best: { 1: { won: true, wave: 20, lives: 20 }, 2: { won: false, wave: 9, lives: 0 } }, crumbs: 5, tree: {} }));
  assert.deepEqual(rd.best[1], { won: true, wave: 12, lives: 20 });
  assert.ok(BP.unlocked(rd, 2), 'Spiral stays open');
  const lost = BP.readSave(JSON.stringify({ v: 2, best: { 1: { won: false, wave: 14, lives: 0 } }, crumbs: 0, tree: {} }));
  assert.deepEqual(lost.best[1], { won: false, wave: 12, lives: 0 });
});

test('fix 11: Common rows 1-4 give more, and no cost goes below 0', () => {
  const C = Object.fromEntries(BP.TREE.common.rows.slice(0, 4).flat().map((b) => [b.id, b.v]));
  assert.deepEqual(C, { startGold: 80, startLives: 3, waveGold: 8, sell85: 0.75, freePin: 40, bossLife: 2, killGold: 0.1, freeUp: 30 });
  const s = BP.newGame(1, { tree: { 'common:0': 'a', 'common:1': 'a', 'common:2': 'a', 'pin:0': 'b' } });
  assert.equal(s.gold, BP.GOLD + 80);
  assert.equal(BP.costOf(s, 'pin'), 5, '50 - 5 (Cheap Pin) - 40');
  assert.equal(BP.waveGold(s, 1), 30 + 8);
  const u = BP.newGame(11, { tree: { 'common:0': 'a', 'common:1': 'a', 'common:2': 'a', 'common:3': 'b' } });
  assert.ok(BP.upCost({ k: 'tack', lvl: 0, c: 0, r: 0 }, u) >= 0, 'a Tack upgrade (30) is not below 0');
});

test('fix 12: a wave can be called once its last bug is out; it pays the held wave now and 1 gold a second left', () => {
  const s = BP.newGame(1); s.instant = 1;
  assert.equal(BP.canCall(s), false, 'not before a wave');
  BP.build(s, 'pin', 0, 2); BP.startWave(s);
  assert.equal(BP.canCall(s), false, 'not while bugs still come');
  play(s, (x) => !x.queue.length);
  assert.ok(s.running && BP.canCall(s), 'the last bug is out: call');
  assert.equal(BP.earlyGold(s), BP.EARLY_MAX, 'the full early gold at first');
  BP.step(s, 3);
  assert.equal(BP.earlyGold(s), BP.EARLY_MAX - 3, '3 s later, 3 less');
  const g0 = s.gold, r = BP.callEarly(s);
  assert.equal(r.gold, BP.EARLY_MAX - 3);
  assert.equal(s.gold - g0, BP.waveGold(s, 1) + r.gold, 'wave 1 pays now, plus the early gold');
  assert.equal(s.wave, 2); assert.ok(s.running);
  assert.equal(BP.canCall(s), false, 'wave 2 bugs are still to come');
  play(s, (x) => !x.running);
  assert.equal(s.wave, 2);
  const s2 = BP.newGame(1); s2.instant = 1; BP.startWave(s2); play(s2, (x) => !x.queue.length); BP.step(s2, BP.EARLY_T + 1);
  if (BP.canCall(s2)) assert.equal(BP.earlyGold(s2), 0, 'past the window: a call pays no early gold');
});

test('fix 12: the held wave is paid once (at the call), the last wave cannot be called, and Lean Purse cuts the early gold', () => {
  const s = BP.newGame(1, { waves: 2, gold: 2000 }); s.instant = 1;
  for (let c = 0; c < 3; c++) BP.build(s, 'pin', c * 2, 2);
  BP.startWave(s); play(s, (x) => !x.queue.length);
  const g0 = s.gold; BP.callEarly(s); const paid = s.gold - g0;
  play(s, (x) => !x.queue.length);
  assert.equal(BP.canCall(s), false, 'wave 2 of 2: nothing to call');
  play(s, () => false);
  assert.ok(s.over);
  assert.ok(paid >= BP.waveGold(s, 1));
  const m = BP.newGame(6, { mk: 16 }); m.instant = 1; BP.startWave(m); m.queue.length = 0; m.outAt = m.waveTime;
  const before = m.gold; BP.callEarly(m);
  assert.ok(m.gold - before < BP.waveGold(m, 1) + BP.EARLY_MAX, 'Lean Purse: less gold');
});

test('fix 6: a new best mark level pays 5 Crumbs x the world once, and old saves get their best marks paid once', () => {
  assert.equal(BP.MARK_BEST_CR, 5);
  const save = BP.blankSave(); save.mk = { 26: 2 };
  const s = BP.newGame(26, { mk: 1 | 2 | 4 }); s.won = true; s.over = true; s.lives = 10;
  const p = BP.payMarks(save, s);
  assert.deepEqual(p, { n: 1, crumbs: Math.round(5 * 1 * 2.25), to: 3 });
  assert.equal(save.crumbs, 11);
  assert.deepEqual(BP.payMarks(save, s), { n: 0, crumbs: 0 }, 'once a run');
  BP.noteBest(save, s); assert.equal(save.mk[26], 3);
  const again = BP.newGame(26, { mk: 1 | 2 }); again.won = true; again.over = true;
  assert.equal(BP.payMarks(save, again).crumbs, 0, 'not over the best: nothing');
  const lost = BP.newGame(26, { mk: 31 }); lost.over = true;
  assert.equal(BP.payMarks(save, lost).crumbs, 0, 'a loss pays no mark bonus');
  const ch = BP.newChallenge(1); ch.won = true; ch.mk = 31;
  assert.equal(BP.newMarks(BP.blankSave(), ch), 0, 'no mark bonus in a Challenge');
  const old = BP.readSave(JSON.stringify({ v: 2, best: { 5: { won: true, wave: 20, lives: 20 }, 10: { won: true, wave: 20, lives: 20 } }, mk: { 5: 5, 10: 2 }, crumbs: 0, tree: {} }));
  assert.equal(old.mkBack, undefined);
  assert.deepEqual(BP.markBackPay(old), { crumbs: 25 + Math.round(5 * 2 * 1.25), marks: 7 });
  assert.equal(old.crumbs, 38); assert.equal(old.mkBack, 1);
  assert.equal(BP.markBackPay(old), null, 'once');
  assert.equal(BP.readSave(JSON.stringify(old)).mkBack, 1, 'the flag is kept');
  // all 150 mark levels pay about half of the Roof farm (2,263 Crumbs, review persona 5)
  let all = 0; BP.WORLDS.forEach((w) => w.stages.forEach((m) => { all += BP.markBest(m, 5); }));
  assert.ok(all > 1000 && all < 1300, 'all mark levels: ' + all);
});

test('review-balance health: the retuned stages, and each keeps its old health for its Challenge (chHp)', () => {
  const F = { 1: 2.76, 2: 0.99, 9: 1.35, 13: 0.9, 14: 1.55, 15: 1.08, 16: 1.2, 17: 1.14, 18: 1.05, 19: 1.075, 20: 1.02, 21: 1.09, 22: 1.12, 23: 1.13, 24: 1.15, 25: 0.854, 26: 1.16, 27: 1.06, 28: 1.13, 29: 1.09, 30: 1.04 };
  // combo-balance retune (design bug-path-2/combo-balance): on top, and Pond Edge's first (its Challenge keeps the old health)
  const CB = { 8: 1.2, 16: 0.68, 19: 0.9, 23: 0.95, 27: 0.72, 29: 0.97, 30: 0.92 }; Object.keys(CB).forEach((m) => { F[m] = (F[m] || 1) * CB[m]; });
  for (const m of BP.MAP_IDS) {
    const M = BP.MAPS[m];
    if (!F[m]) { assert.equal(M.chHp, undefined, M.name + ': not retuned'); continue; }
    const SOFT = { 16: 0.788 / 1.050658, 27: 0.7384 / 0.92295 };   // v1.159.0 world challenges: Trunk Room and Skylight Challenges play softer (x0.75, x0.8)
    assert.ok(Math.abs(M.hp / (M.chHp / (SOFT[m] || 1) * F[m]) - 1) < 1e-4, M.name + ' x' + F[m]);
    if (BP.CHALLENGES[m]) assert.equal(BP.queueOf(BP.newChallenge(m), 1)[0].scale > 0, true);
  }
  for (const m of Object.keys(BP.CHALLENGES).map(Number)) { const s = BP.chPlay(m); assert.ok(s.won && s.lives === 20, BP.MAPS[m].name + ' challenge at gold'); }
});
