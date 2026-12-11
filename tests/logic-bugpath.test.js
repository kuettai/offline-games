// Bug Path logic: maps and paths, building and selling (full gold for a fresh tower), upgrades,
// shells, hidden bugs, flyers, splits, healers, glue on bosses, the wave bonus, wave lists per map,
// save/load (readSave mends), maps opening in order, the best per map, bot wins per map, menu + precache.
// Run: node --test tests/logic-bugpath.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const BP = require('../games/bugpath/bugpath.js');
const { run } = require('../tools/bugpath-sim.js');
const ROOT = path.join(__dirname, '..');

// An empty map 1 with one bug of a kind put on the path at distance d.
function withBug(kind, d) {
  const s = BP.newGame(1);
  s.running = true; s.wave = 1;
  const b = { id: 99, t: kind, hp: BP.BUGS[kind].hp, max: BP.BUGS[kind].hp, d: d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1 };
  b.pos = BP.posAt(s.paths[0], d);
  s.bugs.push(b);
  return { s, b };
}
function stepN(s, n) { for (let i = 0; i < n; i++) BP.step(s, 0.05); }

test('bugpath: 3 maps, 20 waves each, a boss every 5, paths inside the board', () => {
  assert.deepEqual(BP.MAP_IDS, [1, 2, 3]);
  for (const m of BP.MAP_IDS) {
    const M = BP.MAPS[m], s = BP.newGame(m);
    assert.equal(M.waves.length, 20, m + ': 20 waves');
    for (let w = 1; w <= 20; w++) assert.equal(!!BP.bossOf(m, w), w % 5 === 0, `map ${m} wave ${w}: boss only every 5`);
    assert.deepEqual([5, 10, 15, 20].map((w) => BP.bossOf(m, w)), ['queen', 'stag', 'mother', 'hive']);
    for (const g of M.waves.flat()) assert.ok(BP.BUGS[g[0]] && g[1] > 0 && g[2] > 0, m + ': known bug, count, gap');
    for (const k in s.pathTiles) { const [c, r] = k.split(',').map(Number); assert.ok(c >= 0 && c < 7 && r >= 0 && r < 11); }
    assert.ok(Object.keys(s.pathTiles).length > 15, m + ': a long path');
  }
  assert.equal(BP.newGame(3).paths.length, 2, 'Two Gates has two paths');
  assert.notDeepEqual(BP.MAPS[2].waves, BP.MAPS[1].waves, 'map 2 has its own waves');
  assert.notDeepEqual(BP.MAPS[3].waves, BP.MAPS[1].waves, 'map 3 has its own waves');
  assert.equal(Object.keys(BP.TOWERS).length, 5);
  for (const k of BP.ORDER) assert.equal(BP.TOWERS[k].ups.length, 2, k + ': 2 upgrades');
  assert.equal(Object.values(BP.BUGS).filter((b) => b.boss).length, 4);
  assert.equal(Object.values(BP.BUGS).filter((b) => !b.boss).length, 9);
  assert.deepEqual(BP.newKinds(1, 4), ['beetle']);
});

test('bugpath: build, upgrade, sell; a tower built between waves sells for all its gold until the wave', () => {
  const s = BP.newGame(1);
  assert.equal(s.gold, 180); assert.equal(s.lives, 20);
  assert.equal(BP.build(s, 'pin', 1, 0), null, 'not on the path');
  const t = BP.build(s, 'pin', 2, 2);
  assert.ok(t && t.fresh); assert.equal(s.gold, 130);
  assert.equal(BP.build(s, 'ink', 2, 2), null, 'not on a tower');
  assert.ok(BP.upgrade(s, t)); assert.equal(s.gold, 85); assert.equal(BP.stats(t).rate, 0.3);
  assert.equal(BP.sellValue(t), 95, 'fresh: all back');
  assert.equal(BP.sell(s, t), 95); assert.equal(s.gold, 180);
  const t2 = BP.build(s, 'pin', 2, 2);
  BP.startWave(s);
  assert.equal(t2.fresh, false, 'the wave starts: no longer fresh');
  assert.equal(BP.sellValue(t2), 35, '70% of 50');
  const t3 = BP.build(s, 'pin', 3, 2);
  assert.equal(t3.fresh, false, 'built in a wave: 70% at once');
  s.gold = 1000;
  const k = BP.build(s, 'lamp', 4, 4);
  assert.ok(BP.upgrade(s, k) && BP.upgrade(s, k)); assert.equal(BP.upgrade(s, k), false, 'only 2 upgrades');
  assert.deepEqual([BP.stats(k).range, BP.stats(k).dmg, BP.stats(k).chain], [2.8, 2, 5]);
  s.gold = 10; assert.equal(BP.build(s, 'stamp', 4, 5), null, 'not enough gold');
});

test('bugpath: shells block Pins, Ink cracks them; flyers dodge ground towers', () => {
  let { s, b } = withBug('beetle', 2);
  BP.build(s, 'pin', 2, 2);
  stepN(s, 20);
  assert.equal(b.hp, 5, 'a Pin does nothing to a shell');
  ({ s, b } = withBug('beetle', 2));
  BP.build(s, 'ink', 2, 2);
  stepN(s, 2);
  assert.ok(b.hp < 5, 'Ink cracks it');
  ({ s, b } = withBug('moth', 2));
  BP.build(s, 'ink', 2, 2); BP.build(s, 'stamp', 0, 2); BP.build(s, 'glue', 2, 1);
  stepN(s, 10);
  assert.equal(b.hp, 3, 'ink, stamp and glue miss a flyer'); assert.equal(b.slowT, 0);
  ({ s, b } = withBug('moth', 2));
  BP.build(s, 'pin', 2, 2);
  stepN(s, 2);
  assert.ok(b.hp < 3, 'a Pin hits a flyer');
});

test('bugpath: hidden bugs need a Lamp or Sharp Eye; a Lamp lights them for others', () => {
  let { s, b } = withBug('shade', 2);
  const pin = BP.build(s, 'pin', 2, 2);
  stepN(s, 10);
  assert.equal(b.hp, 3, 'a plain Pin cannot see it');
  s.gold = 999; BP.upgrade(s, pin); BP.upgrade(s, pin);
  stepN(s, 2);
  assert.ok(b.hp < 3, 'Sharp Eye sees it');
  ({ s, b } = withBug('shade', 2));
  BP.build(s, 'pin', 2, 2);
  assert.ok(!BP.seen(s, b, 0));
  BP.build(s, 'lamp', 0, 1);
  assert.ok(BP.seen(s, b, 0), 'in a Lamp\'s light every tower sees it');
});

test('bugpath: splits, healers, glue (half on bosses), acid, leaks, the wave bonus', () => {
  let { s, b } = withBug('grub', 3);
  b.hp = 0; BP.step(s, 0.05);
  assert.deepEqual(s.bugs.map((x) => x.t), ['roach'], 'a Grub splits into a Roach');
  s.bugs[0].hp = 0; BP.step(s, 0.05);
  assert.deepEqual(s.bugs.map((x) => x.t), ['ant', 'ant'], 'a Roach into 2 Ants');
  ({ s, b } = withBug('snail', 3));
  b.hp = 0; BP.step(s, 0.05);
  assert.deepEqual(s.bugs.map((x) => x.t), ['beetle'], 'a Beetle crawls out of a Snail');
  ({ s, b } = withBug('ant', 3));
  b.hp = 1;
  const n = { id: 100, t: 'nurse', hp: 6, max: 6, d: 3.3, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, pos: BP.posAt(s.paths[0], 3.3) };
  s.bugs.push(n);
  stepN(s, 10);
  assert.ok(b.hp > 1.5, 'the Nurse heals the Ant');
  // glue: a slowed Ant moves half as far; a boss feels half of it
  const far = (kind, glue) => {
    const g = withBug(kind, 0.5);
    if (glue) { g.b.slowT = 99; g.b.slowF = 0.5; }
    stepN(g.s, 20); return g.b.d - 0.5;
  };
  assert.ok(Math.abs(far('ant', 1) - far('ant', 0) / 2) < 0.01, 'glue 50% on an Ant');
  assert.ok(Math.abs(far('queen', 1) - far('queen', 0) * 0.75) < 0.01, 'a boss feels 25%');
  ({ s, b } = withBug('ant', 2));
  b.acid = 2; b.acidT = 0.5; BP.step(s, 0.25);
  assert.ok(Math.abs(b.hp - 1.5) < 1e-9, 'acid 2 a second');
  ({ s, b } = withBug('snail', s.paths[0].len - 0.01));
  BP.step(s, 0.05);
  assert.equal(s.lives, 16, 'a Snail that gets out bites 4');
  // an empty wave ends with its bonus
  const e = BP.newGame(1);
  BP.startWave(e); e.queue = [];
  BP.step(e, 0.05);
  assert.equal(e.running, false); assert.equal(e.gold, 180 + 30, 'wave 1 bonus 30');
  assert.equal(BP.waveBonus(20), 125);
  assert.equal(BP.startWave(e) && e.wave, 2);
});

test('bugpath: health grows 5% a wave, times the map factor', () => {
  for (const m of BP.MAP_IDS) {
    const s = BP.newGame(m); s.wave = 9; BP.startWave(s);
    assert.ok(Math.abs(s.queue[0].scale - BP.MAPS[m].hp * 1.45) < 1e-9);
  }
});

test('bugpath: save and load (between waves), readSave mends, maps open in order, best per map', () => {
  const s = BP.newGame(1);
  const t = BP.build(s, 'ink', 2, 2); BP.upgrade(s, t);
  BP.startWave(s); s.queue = []; BP.step(s, 0.05);
  BP.build(s, 'pin', 4, 4);
  const snap = BP.snap(s);
  const r = BP.restore(JSON.parse(JSON.stringify(snap)));
  assert.deepEqual(BP.snap(r), snap, 'round trip');
  assert.equal(BP.towerAt(r, 4, 4).fresh, true, 'fresh is kept');
  // readSave: junk in, a clean save out
  for (const bad of [null, '', '{', '[]', 5, { best: 3, run: { map: 9 } }]) assert.deepEqual(BP.readSave(bad), BP.blankSave());
  const mended = BP.readSave({ best: { 1: { won: true, wave: 20, lives: 12 }, 2: { won: true, wave: 7, lives: 20 } },
    run: { map: 2, wave: 3, lives: 20, gold: 50, towers: [['pin', 2, 2, 1, 95, 0], ['nope', 1, 1, 0], ['ink', 2, 1, 0], ['pin', 99, 1, 0]] } });
  assert.deepEqual(mended.best[1], { won: true, wave: 20, lives: 12 });
  assert.equal(mended.best[2].won, false, 'a "won" map with 7 waves is not won');
  assert.equal(mended.run.towers.length, 1, 'bad towers dropped (kind, path, off the board)');
  assert.equal(BP.readSave({ best: {}, run: { map: 2, wave: 3, lives: 20, gold: 50, towers: [] } }).run, null, 'a run on a locked map is dropped');
  // unlocks and best
  const sv = BP.blankSave();
  assert.deepEqual(BP.MAP_IDS.map((m) => BP.unlocked(sv, m)), [true, false, false]);
  const g = BP.newGame(1); g.wave = 12; g.over = true;
  BP.noteBest(sv, g);
  assert.deepEqual(sv.best[1], { won: false, wave: 11, lives: 0 });
  assert.equal(BP.unlocked(sv, 2), false);
  const w = BP.newGame(1); w.wave = 20; w.over = true; w.won = true; w.lives = 9;
  assert.ok(BP.noteBest(sv, w)); assert.ok(BP.unlocked(sv, 2)); assert.equal(BP.unlocked(sv, 3), false);
  const w2 = Object.assign(BP.newGame(1), { wave: 20, over: true, won: true, lives: 5 });
  assert.equal(BP.noteBest(sv, w2), false, 'fewer lives does not replace the best');
  assert.equal(sv.best[1].lives, 9);
  const l = Object.assign(BP.newGame(1), { wave: 19, over: true });
  assert.equal(BP.noteBest(sv, l), false, 'a loss never replaces a win');
});

test('bugpath: bots: the smart bot wins each map, pins only never does', () => {
  // 10 runs a map (the full table is tools/bugpath-sim.js: smart about 74/74/72%).
  for (const m of BP.MAP_IDS) {
    const wins = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, m).won).filter(Boolean).length;
    assert.ok(wins >= 4, `map ${m}: smart bot won ${wins} of 10`);
    assert.equal(run('pinOnly', 1, m).won, false, `map ${m}: pins only loses`);
  }
});

test('bugpath: menu entry, Continue row, stats, precache', () => {
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'bugpath');
  assert.ok(g && g.group === 'adventure' && g.name === 'Bug Path' && g.sub === 'Build towers, stop the bugs.' && !g.daily);
  assert.equal(g.open(() => null), null);
  assert.equal(g.open(() => ({ v: 1, best: {}, run: { map: 1, wave: 0, towers: [] } })), null, 'nothing done yet');
  assert.deepEqual(g.open(() => ({ v: 1, best: {}, run: { map: 2, wave: 6, towers: [['pin', 2, 2, 0, 50, 0]] } })), { code: 'Spiral', time: 'Wave 7' });
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['', 'index.html', 'bugpath.css', 'bugpath.js', 'bugpath-ui.js']) assert.ok(sw.includes(`'./games/bugpath/${f}'`), 'precache ' + f);
  const html = fs.readFileSync(path.join(ROOT, 'games/bugpath/index.html'), 'utf8');
  assert.ok(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'no outside links in the page');
  for (const f of ['bugpath.js', 'bugpath-ui.js', 'bugpath.css']) assert.ok(!/https?:\/\//.test(fs.readFileSync(path.join(ROOT, 'games/bugpath', f), 'utf8')), f + ': no URLs');
});
