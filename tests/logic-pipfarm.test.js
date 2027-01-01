// Pip Farm logic: number format, rolls and pay, upgrades, the exact average roll,
// time away (capped, from timestamps), goals, replant, save/load, menu + precache, size.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const P = require('../games/pipfarm/pipfarm.js');

function seq(vals) { let i = 0; return () => vals[i++ % vals.length]; }   // a fixed "random"
const face = (v) => (v - 1) / 6 + 0.01;                                    // rng value that rolls v
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('pipfarm: numbers people can read', () => {
  const cases = [[0, '0'], [7, '7'], [999, '999'], [1000, '1K'], [1234, '1.2K'], [12345, '12.3K'], [99999, '99.9K'],
    [123456, '123K'], [999999, '999K'], [1e6, '1M'], [3.45e6, '3.4M'], [2e9, '2B'], [7.77e12, '7.7T'], [1.5e15, '1.5Qa'],
    [-1234, '-1.2K'], [12.9, '12'], [NaN, '0']];
  for (const [n, s] of cases) assert.equal(P.fmt(n), s, String(n));
  assert.match(P.fmt(4.2e21), /^4\.2e21$/);
  assert.deepEqual([5000, 90000, 7.5e6, 9e6].map(P.dur), ['5 s', '1 min', '2 h 5 min', '2 h 30 min']);
  // The menu's copy says the same.
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'pipfarm');
  for (const n of [0, 999, 1234, 12345, 999999, 3.45e6, 2e9]) {
    assert.equal(g.open(() => ({ v: 1, life: 1, pips: n, seeds: 0 })).time, P.fmt(n) + ' pips', 'menu fmt ' + n);
  }
});

test('pipfarm: a roll pays its pips; soil, pairs, lucky 6 and the bonus', () => {
  const s = P.fresh();
  let r = P.roll(s, seq([face(4)]));
  assert.deepEqual(r.faces, [4]);
  assert.equal(r.pay, 4);
  assert.equal(s.pips, 4); assert.equal(s.field, 4); assert.equal(s.life, 4); assert.equal(s.rolls, 1); assert.equal(s.best, 4);
  s.lv.dice = 3;
  r = P.roll(s, seq([face(2), face(2), face(5), face(6)]));
  assert.equal(r.pay, 15, 'no upgrades: the pips shown');
  assert.equal(r.top, 2);
  assert.deepEqual(r.twins, [], 'pairs pay nothing extra without Twin rows');
  assert.deepEqual(s.goals, ['pair', 'dice4'], 'the roll did two goals');
  s.goals = [];
  s.lv.soil = 2;
  assert.equal(P.score(s, [2, 2, 5, 6]).pay, 23, 'soil: each die +2');
  s.lv.pair = 1;
  const pr = P.score(s, [2, 2, 5, 6]);
  assert.equal(pr.pay, 4 * 2 + 4 * 2 + 7 + 8, 'a pair pays x2');
  assert.deepEqual(pr.twins, [0, 1]);
  assert.equal(P.score(s, [3, 3, 3, 1]).pay, 5 * 2 * 3 + 3, 'Twin rows 1: three of a kind is still x2');
  s.lv.pair = 2;
  assert.equal(P.score(s, [3, 3, 3, 1]).pay, 5 * 3 * 3 + 3, 'Twin rows 2: three or more x3');
  s.lv.lucky = 2;
  const lk = P.score(s, [6, 6, 1, 4]);
  assert.equal(lk.pay, 8 * 2 * 3 * 2 + 3 + 6, 'a 6 pays x3 at Lucky 6 level 2, and a pair of 6s x2 on top');
  assert.deepEqual(lk.lucky, [0, 1]);
  s.seeds = 2; s.goals = ['pips100', 'pair'];
  assert.equal(P.bonus(s), 30);
  assert.equal(P.score(s, [1, 2, 3, 4]).pay, Math.round((3 + 4 + 5 + 6) * 1.3), 'seeds +10% and goals +5% each');
});

test('pipfarm: weeding rolls 1s (and 2s) once more', () => {
  const s = P.fresh();
  assert.equal(P.rollDie(s, seq([face(1)])), 1, 'no weeding: a 1 stays');
  s.lv.weed = 1;
  assert.equal(P.rollDie(s, seq([face(1), face(5)])), 5, 'a 1 rolls again');
  assert.equal(P.rollDie(s, seq([face(1), face(1)])), 1, 'only once');
  assert.equal(P.rollDie(s, seq([face(2), face(5)])), 2, 'a 2 stays at level 1');
  s.lv.weed = 2;
  assert.equal(P.rollDie(s, seq([face(2), face(6)])), 6, 'a 2 rolls again at level 2');
  const odds = P.faceOdds(s);
  assert.ok(Math.abs(odds.slice(1).reduce((a, b) => a + b, 0) - 1) < 1e-12, 'odds sum to 1');
  assert.ok(Math.abs(odds[1] - 2 / 36) < 1e-12 && Math.abs(odds[6] - 8 / 36) < 1e-12);
});

test('pipfarm: the exact average roll matches many real rolls', () => {
  const setups = [{}, { dice: 3 }, { dice: 5, soil: 3, pair: 1 }, { dice: 11, weed: 2, pair: 2, lucky: 3, soil: 7 }, { dice: 1, lucky: 5, weed: 1 }];
  for (const lv of setups) {
    const s = P.fresh();
    Object.assign(s.lv, lv);
    s.seeds = 1;
    const rng = mulberry32(42), N = 60000;
    let sum = 0;
    for (let i = 0; i < N; i++) {
      const f = [];
      for (let d = 0; d < P.nDice(s); d++) f.push(P.rollDie(s, rng));
      sum += P.score(s, f).base * P.mult(s);
    }
    const e = P.expected(s), avg = sum / N;
    assert.ok(Math.abs(avg - e) / e < 0.012, JSON.stringify(lv) + ': average ' + avg.toFixed(2) + ' vs ' + e.toFixed(2));
  }
  assert.ok(Math.abs(P.expected(P.fresh()) - 3.5) < 1e-12, 'one plain die: 3.5');
});

test('pipfarm: the shop', () => {
  const s = P.fresh(), now = 1e12;
  assert.equal(P.price(s, 'dice'), 10);
  assert.equal(P.buy(s, 'dice', now), null, 'not enough pips');
  s.pips = 1e9;
  const r = P.buy(s, 'dice', now);
  assert.equal(r.cost, 10);
  assert.equal(P.nDice(s), 2);
  assert.equal(s.faces.length, 2, 'a new die on the field');
  assert.equal(s.pips, 1e9 - 10);
  // Prices go up with each level, and stop at the top level.
  for (const u of P.UPGRADES) {
    let prev = 0;
    for (let l = 0; l < u.max; l++) { const c = u.cost(l); assert.ok(c > prev && Number.isFinite(c), u.id + ' level ' + l); prev = c; }
  }
  s.pips = 1e15;
  while (P.buy(s, 'dice', now));
  assert.equal(P.nDice(s), P.MAX_DICE);
  assert.equal(s.faces.length, 12);
  assert.equal(P.price(s, 'dice'), null, 'full');
  assert.equal(P.canBuy(s, 'dice'), false);
  // The first harvest waits a full minute from when Harvest size is bought.
  const t = P.fresh(); t.pips = 1000; t.at = 5;
  P.buy(t, 'auto', now);
  assert.equal(t.lv.auto, 1); assert.equal(t.at, now); assert.equal(P.harvestRolls(t), 6);
  assert.ok(t.goals.includes('auto'), 'goal: get the harvest');
  assert.equal(P.says('auto', 3), '10 rolls a minute');
  assert.equal(P.says('lucky', 2), 'A 6 pays x3');
  // Harvest size levels get bigger.
  for (let i = 2; i < P.HARVEST.length; i++) assert.ok(P.HARVEST[i] > P.HARVEST[i - 1]);
});

test('pipfarm: time away from the saved time, capped at 8 hours', () => {
  const H = 3600 * 1000, t0 = Date.UTC(2026, 11, 8, 8);
  const s = P.fresh();
  s.lv.dice = 3; s.lv.auto = 4;   // 4 dice, 12 rolls a harvest (the old roll every 5 s)
  s.at = t0;
  const e = P.expected(s);
  let r = P.away(s, t0 + 60 * 1000 + 2000);
  assert.equal(r.rolls, 12);
  assert.equal(r.gain, Math.floor(12 * e));
  assert.equal(r.harvests, 1);
  assert.equal(s.at, t0 + 60 * 1000, 'the part minute left over carries on');
  assert.equal(s.pips, r.gain);
  r = P.away(s, s.at + 2 * H);
  assert.equal(r.rolls, 2 * 3600 / 5);
  const before = s.pips;
  r = P.away(s, s.at + 30 * H);
  assert.equal(r.ms, 8 * H, 'at most 8 hours');
  assert.equal(r.rolls, 8 * 3600 / 5);
  assert.equal(s.pips - before, r.gain);
  // A clock set back pays nothing and starts again from now.
  const now = s.at;
  r = P.away(s, now - 5 * H);
  assert.deepEqual(r, { ms: 0, rolls: 0, harvests: 0, gain: 0 });
  assert.equal(s.at, now - 5 * H);
  // No auto-roller: time passes, no pips.
  const n = P.fresh(); n.at = t0;
  r = P.away(n, t0 + H);
  assert.equal(r.gain, 0); assert.equal(r.ms, H); assert.equal(n.at, t0 + H);
  // Resting (paused): nothing grows.
  const z = P.fresh(); z.lv.auto = 1; z.at = t0; z.paused = true;
  assert.equal(P.away(z, t0 + H).gain, 0);
  // A fresh farm (no time yet) just starts the clock.
  const f = P.fresh();
  assert.equal(P.away(f, t0).gain, 0); assert.equal(f.at, t0);
});

test('pipfarm: goals', () => {
  const s = P.fresh();
  s.lv.dice = 2;
  let r = P.roll(s, seq([face(3), face(3), face(3)]));
  assert.deepEqual(r.got.map((g) => g.id), ['pair', 'three'], 'a three of a kind is also a pair');
  r = P.roll(s, seq([face(6)]));
  assert.ok(r.got.map((g) => g.id).includes('sixes'), 'all sixes on 3 dice');
  const sx = P.GOALS.find((g) => g.id === 'sixes');
  assert.equal(sx.test(s, { faces: [6, 6, 6] }), true, '3 sixes on 3 dice = done');
  assert.equal(sx.test(s, { faces: [6, 6, 6, 2] }), false, '3 sixes among 4 dice = not');
  assert.equal(sx.test(s, { faces: [6, 6, 6, 6] }), false, '4 sixes on 4 dice = not (exactly 3)');
  assert.equal(sx.test(s, { faces: [6, 6] }), false, '2 dice = not');
  assert.equal(sx.test(s, null), false, 'no roll (time away, shop) = not');
  const a = P.fresh(); a.lv.dice = 2; a.lv.auto = 1; a.faces = [6, 6, 6]; a.at = 1e12;
  P.away(a, 1e12 + 3600e3);
  assert.ok(!a.goals.includes('sixes'), 'time away never awards a roll goal');
  assert.equal(P.roll(s, seq([face(3), face(3), face(3)])).got.length, 0, 'each goal once');
  assert.equal(new Set(P.GOALS.map((g) => g.id)).size, P.GOALS.length);
  s.life = 1e6;
  assert.deepEqual(P.checkGoals(s, null).map((g) => g.id), ['pips100', 'pips10k', 'pips1m']);
});

test('pipfarm: replant', () => {
  assert.equal(P.seedsFor(0), 0);
  assert.equal(P.seedsFor(P.REPLANT_AT - 1), 0);
  assert.equal(P.seedsFor(P.REPLANT_AT), 1);
  assert.equal(P.seedsFor(4 * P.REPLANT_AT), 2);
  assert.equal(P.seedsFor(9 * P.REPLANT_AT - 1), 2);
  const s = P.fresh();
  s.pips = 5e5; s.field = 5e5; s.life = 7e5; s.lv.dice = 5; s.lv.auto = 2; s.seeds = 1; s.goals = ['pair']; s.best = 999;
  assert.equal(P.canReplant(s), false);
  assert.equal(P.replant(s, 1), null);
  s.field = 4.2e6; s.life = 5e6;
  assert.equal(P.nextSeedAt(s), 9 * P.REPLANT_AT);
  const r = P.replant(s, 777);
  assert.equal(r.seeds, 2); assert.equal(r.field, 4.2e6);
  const n = r.s;
  assert.equal(n.seeds, 3); assert.equal(n.replants, 1);
  assert.equal(n.pips, 0); assert.equal(n.field, 0); assert.equal(n.life, 5e6); assert.equal(n.best, 999);
  assert.deepEqual(n.lv, P.fresh().lv, 'upgrades reset');
  assert.equal(P.nDice(n), 1);
  assert.equal(n.at, 777);
  assert.ok(n.goals.includes('pair') && n.goals.includes('replant'), 'goals kept, replant goal done');
  assert.equal(P.bonus(n), 30 + n.goals.length * 5);
});

test('pipfarm: a simple player reaches the first replant in a calm time', () => {
  // A chore every 2 s for 20 minutes, then leaves it to the harvest; buys the cheapest thing it can.
  const s = P.fresh(), rng = mulberry32(7);
  let t = 0, nextTap = 0, nextHarvest = Infinity, firstReplant = null;
  while (t < 12 * 3600 && firstReplant == null) {
    for (;;) {
      let best = null;
      for (const u of P.UPGRADES) { const c = P.price(s, u.id); if (c != null && s.pips >= c && (!best || c < best.c)) best = { id: u.id, c }; }
      if (!best) break;
      P.buy(s, best.id);
      if (best.id === 'auto' && s.lv.auto === 1) nextHarvest = t + 60;
    }
    if (P.canReplant(s)) firstReplant = t;
    const tap = t < 1200 ? nextTap : Infinity;
    t = Math.min(tap, nextHarvest);
    if (t === tap) { nextTap += 2; const i = P.nextChore(s, t * 1000); if (i >= 0) P.chore(s, i, t * 1000, rng); }
    else { nextHarvest += 60; P.harvest(s, rng); }
  }
  assert.ok(firstReplant > 20 * 60 && firstReplant < 4 * 3600, 'first replant after ' + (firstReplant / 60).toFixed(0) + ' min');
});

test('pipfarm: save and load', () => {
  assert.deepEqual(P.readSave(null), P.fresh());
  assert.deepEqual(P.readSave('not json'), P.fresh());
  assert.deepEqual(P.readSave({ v: 2, pips: 5 }), P.fresh(), 'unknown version: fresh');
  const s = P.fresh();
  s.lv.dice = 2; s.lv.soil = 3; s.pips = 1234.5; s.field = 2000; s.life = 9000; s.seeds = 2; s.replants = 1;
  s.goals = ['pair', 'auto']; s.faces = [6, 2, 3]; s.at = 1765180800000; s.best = 77; s.rolls = 40;
  const back = P.readSave(P.toSave(s));
  assert.deepEqual(back, s, 'round trip');
  s.paused = true;
  assert.equal(P.readSave(P.toSave(s)).paused, true);
  // Mended: bad levels, unknown goals, wrong faces, field above life, bad numbers.
  const m = P.readSave(JSON.stringify({ v: 1, pips: -5, field: 50, life: 10, lv: { dice: 40, soil: 2.7, auto: 'x', weed: 1 },
    goals: ['pair', 'nope', 'pair'], faces: [9, 2, 'a'], seeds: Infinity, at: 'soon' }));
  assert.equal(m.pips, 0);
  assert.equal(m.life, 50);
  assert.deepEqual(m.lv, { dice: 0, auto: 0, soil: 2, weed: 1, pair: 0, lucky: 0 });
  assert.deepEqual(m.goals, ['pair']);
  assert.deepEqual(m.faces, [2]);
  assert.equal(m.seeds, 0); assert.equal(m.at, 0);
  const few = P.readSave(JSON.stringify({ v: 1, lv: { dice: 3 }, faces: [5] }));
  assert.equal(few.faces.length, 4, 'faces fill up to the dice owned');
});

test('pipfarm: in the menu, Stats and the offline list; small, no outside addresses', () => {
  const ROOT = path.join(__dirname, '..');
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'pipfarm');
  assert.ok(g && g.group === 'quick' && !g.daily);
  assert.ok(!Menu.DEFAULT_MINE.includes('pipfarm'), 'not in My games by default');
  assert.equal(g.open(() => null), null);
  assert.equal(g.open(() => ({ v: 1, life: 0, pips: 0 })), null, 'nothing earned: no Continue');
  assert.deepEqual(g.open(() => ({ v: 1, life: 5000, pips: 1234, seeds: 2 })), { code: '2 seeds', time: '1.2K pips' });
  const Stats = require('../js/stats.js');
  assert.ok(Stats.get('pipfarm'), 'Stats knows Pip Farm');
  assert.deepEqual(Stats.get('pipfarm').fields, P.STATS.fields);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['', 'index.html', 'pipfarm.css', 'pipfarm.js', 'pipfarm-ui.js', 'css/scene.css', 'css/plots.css', 'ui/art.js', 'ui/plots.js', 'ui/scene.js', 'ui/fx.js', 'pf-props.js', 'ui/props.js', 'css/props.css']) assert.ok(sw.includes(`'./games/pipfarm/${f}'`), 'precached: ' + f);
  const dir = path.join(ROOT, 'games', 'pipfarm');
  let size = 0;
  // v1.205.0: the scene files live in ui/ and css/ too.
  const files = fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? fs.readdirSync(path.join(dir, e.name)).map((n) => e.name + '/' + n) : [e.name]);
  for (const f of files) {
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    size += Buffer.byteLength(txt);
    if (f !== 'README.md') {
      assert.ok(!/https?:\/\//.test(txt), f + ' has no outside address');
      assert.ok(!/Notification|setTimeout\([^)]*\b(3600|86400)/.test(txt), f + ': no notifications or long timers');
    }
  }
  assert.ok(size < 280 * 1024, 'size ' + size);   // v1.205.0: 200 KB with the farm scene; v1.221.0: 240 KB with the farm props (symbols, pf-props, ui/props); v1.346.0: 280 KB with the field scenery (ui/scenery-art, ui/scenery, css/scenery)
});

test('FARM-1: the first 3 chores pick Tend, Water or Weed; then every chore is Tend', () => {
  const s = P.fresh();
  assert.equal(P.canPick(s), true);
  s.faces = [3];
  const w = P.chore(s, 0, 0, 'weed');
  assert.equal(w.kind, 'weed');
  assert.equal(s.faces[0], 3, 'Weed: the die stays');
  assert.ok(w.pay > 0);
  const before = s.pips;
  const r = P.chore(s, 0, 0, 'water', seq([face(6)]));
  assert.equal(r.kind, 'water');
  assert.equal(s.faces[0], 6, 'Water: the die rolls again');
  assert.ok(s.pips > before);
  const t = P.chore(s, 0, 0, 'tend');
  assert.equal(t.kind, 'tend');
  assert.equal(s.faces[0], 1, 'Tend: a 6 starts a new crop at 1 (no harvest yet)');
  assert.equal(P.canPick(s), false, 'three chores: the pick is gone');
  const late = P.chore(s, 0, 0, 'weed');
  assert.equal(late.kind, 'tend', 'after 3 chores a kind is ignored');
  assert.equal(s.faces[0], 2);
  // Weed pays twice what Tend would pay for the same face.
  const a = P.fresh(), b = P.fresh();
  a.faces = [4]; b.faces = [3];
  const pw = P.chore(a, 0, 0, 'weed').pay, pt = P.chore(b, 0, 0, 'tend').pay;
  assert.equal(a.faces[0], 4); assert.equal(b.faces[0], 4);
  assert.equal(pw, 2 * pt);
  // No kind: Tend, as before.
  const c = P.fresh(); c.faces = [2];
  assert.equal(P.chore(c, 0, 0).kind, 'tend'); assert.equal(c.faces[0], 3);
});
