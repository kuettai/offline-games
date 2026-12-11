// Pip Climb v1.89.0 levels 0-3 and Zen (user): level 3 takes the old levels 3, 4 and 5; levels 4 and 5 are gone.
// Pins the level rules, the threats at level 3, and old saves (a code, a saved run, the won marks, Record stats).
// Run: node --test tests/logic-dicelevels.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');
const M = require('../games/dice/dice-meta.js');
const DS = require('../games/dice/dice-stats.js');
const { bot, TREES } = require('../tools/dice-sim.js');

const ALL = () => Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks]));

test('levels 0-3 and Zen: each level\'s numbers', () => {
  assert.deepStrictEqual(D.LEVELS.map((l) => [l.n, l.ch, l.rr, l.mult]), [[0, '', 2, 1], [1, '1', 2, 1.2], [2, '2', 1, 1.4], [3, '3', 0, 2], [6, 'Z', 2, 0]]);
  assert.strictEqual(D.ZEN, 6);
  assert.strictEqual(D.TOP, 3);
  // Level 3 = the old 3 (2 picks, heals 80% / 7), 4 (elites +2 more, one more elite) and 5 (no re-rolls, bosses get up, traits).
  assert.deepStrictEqual([D.REWARD_PICKS, D.BOSS_HEAL, D.ELITE_HEAL, D.ELITE_HIT, D.L3_ELITE_HIT, D.PHASE2], [2, [1, 0.8], [10, 7], 2, 2, { hp: 1 / 4, rage: 1 }]);
  assert.deepStrictEqual(D.TRAIT_N, { fight: [0, 0.5, 1, 2], elite: [1, 1, 1, 2], boss: [0, 0, 0, 2] });
  assert.deepStrictEqual([D.NEW_LV.blob, D.FD_MOVES.cairn[3].lv], [3, 3], 'the Mire Blob and the Cairn Mother\'s Time Bomb: level 3');
  assert.deepStrictEqual(M.MULT10, [5, 7, 9, 15], 'Pips: level 3 x1.5');
  for (const sd of [1, 7, 40]) {
    assert.strictEqual(D.floorMap(sd, 1, 3).types.filter((t) => t === 'elite').length, 2);
    assert.strictEqual(D.floorMap(sd, 1, 2).types.filter((t) => t === 'elite').length, 1);
  }
  assert.strictEqual(D.newRun('R3SN-00001').rerolls, 0);
  // An old 4 or 5 is 3 everywhere it can show up.
  assert.deepStrictEqual([D.lvFix(4), D.lvFix(5), D.lvFix(2), D.lvFix(6)], [3, 3, 2, 6]);
  assert.strictEqual(D.lvl(5), D.lvl(3));
  assert.strictEqual(D.lvl(7), null);
});

test('level 3 plays as the old level 5: an old R5 code is the same run', () => {
  for (const c of ['SN-00002', 'MO-00011', 'K-00005']) {
    const a = bot('R3' + c, { own: [], thr: { hp: 1 } }), b = bot('R5' + c, { own: [], thr: { hp: 1 } });
    assert.deepStrictEqual([b.s.code, b.won, b.floor, b.score, b.turns], ['R3' + c, a.won, a.floor, a.score, a.turns], c);
  }
});

test('threats: level 3 only (not 0-2, not Zen); the burn cap does not grow with them', () => {
  for (const ch of ['', '1', '2', 'Z']) assert.strictEqual(M.apply(D.newRun('R' + ch + 'SN-00001'), [], ALL()).thr, null, 'level ' + (ch || 0));
  const s = M.apply(D.newRun('R3SN-00001'), [], ALL());
  assert.strictEqual(M.threatPts(s.thrPick), M.MAX_PTS);
  assert.strictEqual(M.threatLabel(s), 'L3+' + M.MAX_PTS);
  assert.ok(M.threatsOpen({ won: 3 }) && !M.threatsOpen({ won: 2 }));
  // The secret floor 4: level 3 with a threat point.
  assert.ok(D.deepOk(s));
  assert.ok(!D.deepOk(M.apply(D.newRun('R3SN-00001'), [], {})));
  // Burn cap (Fire Sword, Fire Well): the same with every threat.
  for (const c of ['R3FN-00001', 'R3MF-00001']) {
    for (const own of [[], TREES.full]) {
      const a = M.apply(D.newRun(c), own, null), b = M.apply(D.newRun(c), own, ALL());
      D.enter(a, 0); D.enter(b, 0);
      assert.strictEqual(b.fight.fireCap, a.fight.fireCap, c);
      assert.strictEqual(b.fight.fireCap || D.FIRE_MAX, a.fight.fireCap || D.FIRE_MAX, c + ' cap (dice.js fireCap)');
    }
  }
});

test('old saves: a run at level 4 or 5 plays on as level 3; won marks and Record stats count it as level 3', () => {
  for (const lv of [4, 5]) {
    const o = JSON.parse(JSON.stringify(D.newRun('R3SN-00009')));
    o.level = lv; o.code = 'R' + lv + 'SN-00009';
    const r = D.restore(o);
    assert.ok(r, 'level ' + lv);
    assert.deepStrictEqual([r.level, r.code], [3, 'R3SN-00009']);
  }
  const bad = JSON.parse(JSON.stringify(D.newRun('R3SN-00009'))); bad.level = 2;
  assert.strictEqual(D.restore(bad), null, 'a level that is not its code is still refused');
  // Won marks: old keys 4 and 5 are 3 (the most threat points).
  const st = M.clean({ won: { c: { warrior: { 2: 0, 4: 0, 5: 9 } }, w: { sword: { 5: 3 } } }, wonV: 1 });
  assert.deepStrictEqual(st.won, { c: { warrior: { 2: 0, 3: 9 } }, w: { sword: { 3: 3 } } });
  assert.strictEqual(M.wonOf(st, 'c', 'warrior').best, 3);
  // Pips of an old level 5 run that ends now: as level 3.
  const p = { fights: 6, elites: 2, bosses: 3, over: { won: true }, thrPick: { hit: 1 } };
  assert.strictEqual(M.pips(Object.assign({}, p, { level: 5 })), M.pips(Object.assign({}, p, { level: 3 })));
  // Record stats: an imported level 5 run is a level 3 run, with its threat points.
  const run = (id, level, end) => ({ id, code: 'R' + level + 'SN-00001', level, end, cls: 'warrior', weapon: 'sword', threat: level === 5 ? 4 : 0, fx: [], picks: [] });
  const got = DS.parse(JSON.stringify({ app: 'pip-climb-stats', runs: [run('aaaaaa1', 5, 'won'), run('aaaaaa2', 4, 'lost'), run('aaaaaa3', 3, 'won')] }));
  assert.ok(got, 'parsed');
  assert.deepStrictEqual(got.runs.map((r) => [r.level, r.threat]), [[3, 4], [3, 0], [3, 0]]);
  const tb = DS.tables(got.runs, D);
  assert.deepStrictEqual(tb.byLevel.map((g) => [g.key, g.runs, g.won]), [['3', 3, 2]]);
});
