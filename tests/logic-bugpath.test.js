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
// v1.145.1 thrown shots (Ink Pot, Pin, Tack, Slingshot, Pepper) hit when they land, up to 0.25 s later. The mechanic
// tests here check hit math step by step, so their games hit at once (s.instant). Bot sims and challenge plans
// (newGame from tools/bugpath-sim.js or challenge.js) play for real.
const NEW_GAME = BP.newGame;
BP.newGame = function (m, o) { const s = NEW_GAME(m, o); if (!/bugpath-sim\.js|challenge\.js/.test(new Error().stack)) s.instant = 1; return s; };

// An empty map 1 with one bug of a kind put on the path at distance d.
// Routes v2 moved the roads of 6, 11 and 16. Mechanics tests that place towers by square keep the old roads as
// fixtures (ids 906, 911, 916; not in MAP_IDS, so no list or loop sees them).
const OLD_ROADS = {
  6: { paths: [[[2, -1], [2, 3], [6, 3], [6, 6], [2, 6], [2, 9], [6, 9], [6, 13]]], water: [[6, 4], [2, 8], [4, 1], [0, 7], [8, 11], [7, 7]] },
  11: { paths: [[[6, -1], [6, 3], [1, 3], [1, 7], [6, 7], [6, 13]]], split: [[3, 4], [4, 4], [3, 5], [4, 5], [3, 6], [4, 6]],
        lanes: [[[6.5, -0.5], [6.5, 3.5], [3.75, 3.5], [3.75, 7.5], [6.5, 7.5], [6.5, 13.5]]] },
  16: { paths: [[[1, -1], [1, 4], [7, 4], [7, 8], [2, 8], [2, 11], [9, 11]]], roads: undefined, routes: undefined }
};
for (const m in OLD_ROADS) BP.MAPS[900 + +m] = Object.assign({}, BP.MAPS[m], OLD_ROADS[m]);
function withBug(kind, d) {
  const s = BP.newGame(1);
  s.running = true; s.wave = 1;
  const b = { id: 99, t: kind, hp: BP.BUGS[kind].hp, max: BP.BUGS[kind].hp, d: d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1 };
  b.pos = BP.posAt(s.paths[0], d);
  s.bugs.push(b);
  return { s, b };
}
function stepN(s, n) { for (let i = 0; i < n; i++) BP.step(s, 0.05); }

test('bugpath: maps 1-3 (World 1 stages 1-3), 20 waves each, a boss every 5, paths inside the board', () => {
  assert.deepEqual(BP.MAP_IDS, Array.from({ length: 30 }, (_, i) => i + 1));
  for (const m of [1, 2, 3]) {
    const M = BP.MAPS[m], s = BP.newGame(m), W = m === 1 ? M.chWaves : M.waves;   // review fix 10: Switchback 12 waves (its Challenge keeps the 20)
    assert.equal(W.length, 20, m + ': 20 waves');
    const bossW = (w) => (W[w - 1].filter((g) => BP.BUGS[g[0]].boss)[0] || [null])[0];
    for (let w = 1; w <= 20; w++) assert.equal(!!bossW(w), w % 5 === 0, `map ${m} wave ${w}: boss only every 5`);
    assert.deepEqual([5, 10, 15, 20].map(bossW), ['queen', 'stag', 'mother', 'hive']);
    for (const g of M.waves.flat()) assert.ok(BP.BUGS[g[0]] && g[1] > 0 && g[2] > 0, m + ': known bug, count, gap');
    for (const k in s.pathTiles) { const [c, r] = k.split(',').map(Number); assert.ok(c >= 0 && c < 7 && r >= 0 && r < 11); }
    assert.ok(Object.keys(s.pathTiles).length > 15, m + ': a long path');
  }
  assert.equal(BP.newGame(3).paths.length, 2, 'Two Gates has two paths');
  assert.notDeepEqual(BP.MAPS[2].waves, BP.MAPS[1].waves, 'map 2 has its own waves');
  assert.notDeepEqual(BP.MAPS[3].waves, BP.MAPS[1].waves, 'map 3 has its own waves');
  assert.equal(Object.keys(BP.TOWERS).length, 21, '(v1.146.0 + Factory) 5 + Sprinkler + Tack, Pepper Shaker + Mirror, Snap Trap (v1.100.0) + Torch, Fan (v1.105.0) + Storm Rod, Rain Barrel (v1.106.0) + Slingshot (v1.123.0) + Sniper (v1.124.0) + Flytrap, Sugar Cube, Candle, Honey Pot (v1.128.0)');
  for (const k of BP.ORDER) assert.equal(BP.TOWERS[k].ups.length, 2, k + ': 2 upgrades');
  assert.equal(Object.values(BP.BUGS).filter((b) => b.boss).length, 9, '4 + Mole Cricket, Roach King, Spider Mother, Rhino Beetle, Hornet Queen');
  assert.equal(Object.values(BP.BUGS).filter((b) => !b.boss).length, 23, '9 + Hopper, Leafcutter, Silverfish, Weevil, Spider, Wasp + Pill Bug, Horsefly + Strider, Crane Fly + (v1.149.0) Stink Bug, Click Beetle, Termite, Bombardier');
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
  assert.deepEqual([BP.stats(k).range, BP.stats(k).dmg, BP.stats(k).chain, BP.stats(k).glow], [2.8, 1, 2, 0.25], 'v1.102.3: the today side is Warm Glow (v1.126.0: 2 jumps)');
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
  assert.deepEqual(mended.best[1], { won: true, wave: 12, lives: 12 });   // review fix 10: Switchback has 12 waves
  assert.equal(mended.best[2].won, false, 'a "won" map with 7 waves is not won');
  assert.equal(mended.run.towers.length, 1, 'bad towers dropped (kind, path, off the board)');
  assert.equal(BP.readSave({ best: {}, run: { map: 2, wave: 3, lives: 20, gold: 50, towers: [] } }).run, null, 'a run on a locked map is dropped');
  // unlocks and best
  const sv = BP.blankSave();
  assert.deepEqual(BP.MAP_IDS.map((m) => BP.unlocked(sv, m)), [true].concat(Array(29).fill(false)));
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
  // 10 runs a map (the full table is tools/bugpath-sim.js: smart about 74/74/72%). World 1 only: the Garden
  // is meant to need the tree (below).
  for (const m of [1, 2, 3, 4, 5]) {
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
  const FILES = ['data/towers.js', 'data/bugs.js', 'data/worlds.js', 'data/tree.js', 'logic/core.js', 'logic/game.js', 'logic/waves.js', 'logic/bugs.js', 'logic/factory.js', 'logic/step.js', 'save.js', 'challenge.js', 'ui/place.js', 'ui/state.js', 'ui/fx.js', 'ui/board.js', 'ui/board-worlds.js', 'ui/board-bugs.js', 'ui/board-draw.js', 'ui/screens.js', 'ui/screens-ring.js', 'ui/screens-hud.js', 'ui/screens-kit.js', 'ui/screens-mode.js', 'ui/challenge.js', 'ui/home.js', 'ui/main.js', 'ui/library.js', 'ui/library-tabs.js', 'ui/library-cards.js', 'ui/library-anim.js'];
  for (const f of ['', 'index.html', 'css/base.css', 'css/home.css', 'css/menus.css', 'css/extras.css'].concat(FILES)) assert.ok(sw.includes(`'./games/bugpath/${f}'`), 'precache ' + f);
  const html = fs.readFileSync(path.join(ROOT, 'games/bugpath/index.html'), 'utf8');
  assert.ok(!/https?:\/\//.test(html.replace(/<!--[\s\S]*?-->/g, '')), 'no outside links in the page');
  for (const f of FILES.concat(['css/base.css', 'css/home.css', 'css/menus.css', 'css/extras.css'])) assert.ok(!/https?:\/\//.test(fs.readFileSync(path.join(ROOT, 'games/bugpath', f), 'utf8')), f + ': no URLs');
});

test('bugpath v1.97.0: World 1 stages 4 Margin (12 waves, bosses 5/10/12) and 5 Staple Run (20 waves, v1.130.0: one boss a wave, the 2nd swapped for its kids)', () => {
  assert.equal(BP.MAPS[4].name, 'Margin'); assert.equal(BP.MAPS[4].waves.length, 12);
  assert.deepEqual([5, 10, 12].map((w) => BP.bossOf(4, w)), ['queen', 'stag', 'mother']);
  for (let w = 1; w <= 12; w++) assert.equal(!!BP.bossOf(4, w), [5, 10, 12].includes(w), 'Margin wave ' + w);
  assert.equal(BP.MAPS[5].name, 'Staple Run'); assert.equal(BP.MAPS[5].waves.length, 20);
  for (const w of [10, 15, 20]) assert.equal(BP.MAPS[5].waves[w - 1].filter((g) => BP.BUGS[g[0]].boss).length, 1, 'Staple Run wave ' + w + ': 1 boss');
  assert.deepEqual([10, 15, 20].map((w) => BP.MAPS[5].waves[w - 1].slice(-1)[0].slice(0, 2).join(' ')), ['ant 6', 'beetle 3', 'moth 4'], 'the kids of the old 2nd boss');
  for (const m of [4, 5]) {
    const s = BP.newGame(m);
    for (const k in s.pathTiles) { const [c, r] = k.split(',').map(Number); assert.ok(c >= 0 && c < 7 && r >= 0 && r < 11); }
    assert.ok(Object.keys(s.pathTiles).length > 15, m + ': a long path');
  }
  assert.deepEqual(BP.WORLDS[0].stages, [1, 2, 3, 4, 5]);
  assert.equal(BP.worldOf(4).id, 1);
});

test('bugpath v1.97.0: stars from best; worlds lock (Garden, Kitchen, Attic have no stages yet)', () => {
  assert.equal(BP.starsOf(undefined), 0);
  assert.equal(BP.starsOf({ won: false, wave: 19, lives: 0 }), 0);
  assert.equal(BP.starsOf({ won: true, wave: 20, lives: 1 }), 1);
  assert.equal(BP.starsOf({ won: true, wave: 20, lives: 9 }), 1);
  assert.equal(BP.starsOf({ won: true, wave: 20, lives: 10 }), 2);
  assert.equal(BP.starsOf({ won: true, wave: 20, lives: 20 }), 3);
  const sv = BP.readSave({ v: 1, best: { 1: { won: true, wave: 20, lives: 20 }, 2: { won: true, wave: 20, lives: 12 }, 3: { won: true, wave: 20, lives: 4 } } });
  assert.equal(BP.worldStars(sv, BP.WORLDS[0]), 6, '3 + 2 + 1 from old bests');
  assert.equal(BP.unlocked(sv, 4), true, 'won map 3 opens stage 4'); assert.equal(BP.unlocked(sv, 5), false);
  assert.equal(BP.worldOpen(sv, 1), true);
  for (const m of [4, 5]) sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 };
  assert.equal(BP.worldStars(sv, BP.WORLDS[0]), 12);
  assert.equal(BP.worldOpen(sv, 2), true, 'the Garden opens with 10+ stars from the Desk (12 here)');
  assert.equal(BP.worldOpen(sv, 3), false, 'the Kitchen waits for 10 Garden stars'); assert.equal(BP.worldOpen(sv, 4), false, 'the Attic waits for 10 Kitchen stars');
  sv.best[5].lives = 1; sv.best[4].lives = 1; sv.best[3] = { won: false, wave: 3, lives: 0 };
  assert.equal(BP.worldStars(sv, BP.WORLDS[0]), 3 + 2 + 0 + 1 + 1);
  assert.equal(BP.worldOpen(sv, 2), false, '7 stars: the Garden stays locked');
  sv.best[3] = { won: true, wave: 20, lives: 20 };
  assert.equal(BP.worldStars(sv, BP.WORLDS[0]), 10); assert.equal(BP.worldOpen(sv, 2), true, 'exactly 10 stars opens it');
  assert.equal(BP.unlocked(sv, 6), true); assert.equal(BP.unlocked(sv, 7), false);
});

test('bugpath v1.97.0: save v2 and the v1 migration (best and run kept, crumbs 0, tree empty)', () => {
  const v1 = { v: 1, best: { 1: { won: true, wave: 20, lives: 14 }, 2: { won: false, wave: 9, lives: 0 } },
    run: { map: 2, wave: 3, lives: 18, gold: 120, leaked: 2, kills: 40, towers: [['pin', 2, 2, 1, 95, 0], ['ink', 0, 0, 0, 90, 1]] } };
  const m = BP.readSave(JSON.stringify(v1));
  assert.equal(m.v, 2); assert.equal(m.crumbs, 0); assert.deepEqual(m.tree, {});
  assert.deepEqual(m.best[1], { won: true, wave: 12, lives: 14 });   // (review fix 10: 12 waves)
  assert.deepEqual(m.best[2], { won: false, wave: 9, lives: 0 });
  assert.equal(m.run.map, 2); assert.equal(m.run.wave, 3); assert.equal(m.run.towers.length, 2);
  assert.equal(BP.starsOf(m.best[1]), 2);
  // a v2 save keeps its crumbs and tree; junk tree keys and gaps are dropped
  const v2 = BP.readSave({ v: 2, best: {}, crumbs: 55, tree: { 'common:0': 'b', 'common:1': 'x', 'common:2': 'a', 'pin:0': 'a', 'nope:0': 'a' }, run: null });
  assert.deepEqual(BP.readSave({ v: 2, kit: ['ink', 'glue', 3, 'lamp'] }).kit, ['ink', 'glue', 'lamp'], 'the last loadout is kept');
  assert.equal(v2.crumbs, 55); assert.deepEqual(v2.tree, { 'common:0': 'b', 'pin:0': 'a' });
  assert.deepEqual(BP.readSave(JSON.stringify(BP.readSave(JSON.stringify(v2)))), v2, 'round trip');
  // a run keeps the tree it began with
  const s = BP.newGame(1, { tree: { 'common:0': 'a' } });
  assert.equal(s.gold, 260, '+80 start gold (review fix 11; was +10)');
  const r = BP.restore(JSON.parse(JSON.stringify(BP.snap(s))));
  assert.deepEqual(r.tree, { 'common:0': 'a' }); assert.equal(r.mods.startGold, 80);
});

test('bugpath v1.97.0: Crumbs: 1 a wave held + 10 a win, World 1 x1, paid once, also after a lost run', () => {
  const sv = BP.blankSave();
  const l = Object.assign(BP.newGame(1), { wave: 14, over: true });
  assert.equal(BP.crumbsOf(l), 13, 'lost at wave 14: 13 held');
  assert.equal(BP.payCrumbs(sv, l), 13); assert.equal(BP.payCrumbs(sv, l), 0, 'paid once'); assert.equal(sv.crumbs, 13);
  const w = Object.assign(BP.newGame(4), { wave: 12, over: true, won: true, lives: 20 });
  assert.equal(BP.crumbsOf(w), 22, '12 waves + 10 for the win');
  const left = Object.assign(BP.newGame(1), { wave: 5, running: true });
  assert.equal(BP.crumbsOf(left), 4, 'left in wave 5: 4 held');
  const between = Object.assign(BP.newGame(1), { wave: 5 });
  assert.equal(BP.crumbsOf(between), 5, 'left after wave 5: 5 held');
});

test('bugpath v1.97.0: tree: rows open in order, buy, swap free, respec 70%, boxes change one tower', () => {
  const sv = BP.blankSave(); sv.crumbs = 100;
  assert.equal(BP.buyRow(sv, 'pin', 1, 'a'), false, 'row 2 waits for row 1');
  assert.equal(BP.buyRow(sv, 'pin', 0, 'a'), true); assert.equal(sv.crumbs, 90);
  assert.equal(BP.buyRow(sv, 'pin', 0, 'b'), false, 'bought once');
  assert.equal(BP.buyRow(sv, 'pin', 1, 'b'), true); assert.equal(sv.crumbs, 70);
  assert.equal(BP.pickSide(sv, 'pin', 0, 'b'), true); assert.equal(sv.crumbs, 70, 'swapping is free');
  assert.deepEqual(sv.tree, { 'pin:0': 'b', 'pin:1': 'b' });
  assert.equal(BP.treeSpent(sv.tree), 30);
  assert.equal(BP.respec(sv), 21); assert.equal(sv.crumbs, 91); assert.deepEqual(sv.tree, {});
  sv.crumbs = 5; assert.equal(BP.buyRow(sv, 'ink', 0, 'a'), false, 'not enough crumbs');
  // a box helps one tower: Long Pin changes the Pin's range only
  const s = BP.newGame(1, { tree: { 'pin:0': 'a' } });
  const p = BP.build(s, 'pin', 2, 2), i = BP.build(s, 'ink', 2, 4);
  assert.equal(BP.stats(p).range, BP.TOWERS.pin.range + 0.1);
  assert.equal(BP.stats(i).range, BP.TOWERS.ink.range);
  // Cheap Pin, First Pin, First upgrade
  const c = BP.newGame(1, { tree: { 'pin:0': 'b', 'common:0': 'a', 'common:1': 'a', 'common:2': 'a', 'common:3': 'b' } });
  assert.equal(BP.costOf(c, 'pin'), 50 - 5 - 40); BP.build(c, 'pin', 2, 2); assert.equal(BP.costOf(c, 'pin'), 45, 'the first Pin only');   // review fix 11: 40 off (was 25)
  const t = c.towers[0]; assert.equal(BP.upCost(t, c), 45 - 30);   // review fix 11: 30 off (was 25) assert.ok(BP.upgrade(c, t)); assert.equal(c.upFree, 0);
  // the empty tree is the old game
  assert.deepEqual(BP.treeMods({}), {});
  assert.equal(BP.newGame(1).gold, 180); assert.equal(BP.newGame(1).lives, 20);
});

test('bugpath v1.97.0: loadout: a stage takes 6 towers; build refuses one left at home', () => {
  const own = ['pin', 'ink', 'glue', 'lamp', 'stamp', 'tack', 'mirror'];
  assert.deepEqual(BP.kitOf(own.slice(0, 5)), ['pin', 'ink', 'glue', 'lamp', 'stamp'], '5 owned: all go');
  assert.deepEqual(BP.kitOf(own, ['ink', 'glue', 'lamp', 'stamp', 'tack', 'mirror']), ['ink', 'glue', 'lamp', 'stamp', 'tack', 'mirror']);
  assert.equal(BP.kitOf(own, own).length, 6, 'never more than 6');
  assert.deepEqual(BP.owned(BP.blankSave()), ['pin', 'ink', 'glue', 'lamp', 'stamp'], 'the Desk: the 5');
  const g = BP.blankSave(); [1, 2, 3, 4, 5].forEach((m) => { g.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  assert.deepEqual(BP.owned(g), ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'sling', 'flytrap', 'factory'], 'the Garden open: + the Sprinkler, the Slingshot (v1.123.0), the Flytrap (v1.128.0) and the Factory (v1.146.0)');
  [6, 7, 8, 9, 10].forEach((m) => { g.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  assert.deepEqual(BP.owned(g), BP.ORDER.slice(0, 12), 'the Kitchen open: 12 towers (v1.146.0 + Factory), so a stage takes 6 (the pick screen shows)');
  [11, 12, 13, 14, 15].forEach((m) => { g.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  assert.deepEqual(BP.owned(g), BP.ORDER.slice(0, 15), 'the Attic open: 15 towers');
  assert.equal(BP.kitOf(BP.owned(g), ['tack', 'pepper', 'pin', 'ink', 'glue', 'lamp']).join(), 'pin,ink,glue,lamp,tack,pepper');
  const s = BP.newGame(1, { kit: ['ink', 'glue', 'lamp', 'stamp'] });
  assert.equal(BP.build(s, 'pin', 2, 2), null, 'the Pin stayed home');
  assert.ok(BP.build(s, 'ink', 2, 2));
  const r = BP.restore(JSON.parse(JSON.stringify(BP.snap(s))));
  assert.deepEqual(r.kit, ['ink', 'glue', 'lamp', 'stamp']);
});

// ---- v1.98.0 World 2 The Garden
function gardenBug(kind, d, map) {
  const s = BP.newGame(map || 906);
  s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
  const B = BP.BUGS[kind], b = { id: 99, t: kind, hp: B.hp, max: B.hp, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 };
  if (B.hop) b.hopT = B.hop; if (B.leaf) b.leaf = B.leaf; if (B.dig) { b.digT = B.dig; b.under = 0; }
  b.pos = BP.posAt(s.paths[0], d); s.bugs.push(b);
  return { s, b };
}
test('bugpath v1.98.0: the Garden: 5 stages on 9 x 13, 12 waves (20 on the boss map), health x1.25, Crumbs x1.25', () => {
  const W = BP.WORLDS[1];
  assert.deepEqual(W.stages, [6, 7, 8, 9, 10]); assert.equal(W.mult, 1.25);
  for (const m of W.stages) {
    const M = BP.MAPS[m], s = BP.newGame(m);
    assert.equal(s.cols, 9); assert.equal(s.rows, 13);
    assert.equal(M.waves.length, m === 10 ? 20 : 12, M.name + ' waves');
    assert.ok(M.hp >= 1.25 * 0.75 && M.hp <= 1.25 * 1.85, M.name + ': health about x1.25 (v1.139.0 Flower Bed 1.79865; v1.102.3: stages eased to 0.87; v1.104.0 up to 1.18; v1.107.0 Pond Edge 1.2064; v1.123.0 Pond Edge 1.2908; v1.125.0 new roads: Hose Line 0.7965, Flower Bed 1.713)');
    for (const k in s.pathTiles) { const [c, r] = k.split(',').map(Number); assert.ok(c >= 0 && c < 9 && r >= 0 && r < 13); }
    assert.ok(Object.keys(s.water).length >= 4, M.name + ': puddles');
    const ks = new Set(M.waves.flat().map((g) => g[0]));
    assert.ok(ks.has('hopper') && ks.has('leaf'), M.name + ': Hoppers and Leafcutters');
  }
  assert.ok(BP.MAPS[10].waves[19].some((g) => g[0] === 'mole'), 'Mole Hill ends with the Mole Cricket');
  assert.ok(BP.MAPS[9].waves[11].some((g) => g[0] === 'mole'), 'Hose Line ends with the Mole Cricket');
  const w = Object.assign(BP.newGame(6), { wave: 12, over: true, won: true, lives: 20 });
  assert.equal(BP.crumbsOf(w), Math.round(22 * 1.25), '(12 + 10) x 1.25');
  // World 1 stays 7 x 11 with no water
  const d = BP.newGame(1); assert.equal(d.cols, 7); assert.deepEqual(d.water, {});
});
test('bugpath v1.98.0: puddles: no building on water; bugs on water walk 30% slower', () => {
  const s = BP.newGame(6); s.gold = 999;
  const [wc, wr] = BP.MAPS[6].water.find((q) => !s.pathTiles[q[0] + ',' + q[1]]);
  assert.equal(BP.build(s, 'pin', wc, wr), null, 'a puddle off the path: no tower');
  assert.ok(BP.build(s, 'pin', 0, 0), 'grass is fine');
  const onPath = BP.MAPS[6].water.find((q) => s.pathTiles[q[0] + ',' + q[1]]);
  const { s: s2, b } = gardenBug('ant', 0, 6);
  let d = 0; for (; d < s2.paths[0].len; d += 0.05) { const p = BP.posAt(s2.paths[0], d); if (Math.floor(p[0]) === onPath[0] && Math.floor(p[1]) === onPath[1]) break; }
  b.d = d + 0.2; b.pos = BP.posAt(s2.paths[0], b.d);
  assert.ok(BP.onWater(s2, b));
  const before = b.d; BP.step(s2, 0.05);
  assert.ok(Math.abs((b.d - before) - 1.0 * 0.7 * 0.05) < 1e-9, 'an Ant on water: 0.7 a second');
});
test('bugpath v1.98.0: Hopper jumps 2 every 5 s and out of the glue; Leafcutter blocks its first 2 hits; Mole Cricket digs', () => {
  const { s, b } = gardenBug('hopper', 1);
  b.slowT = 2; b.slowF = 0.5; b.hopT = 0.04;
  const d0 = b.d; BP.step(s, 0.05);
  assert.ok(b.d > d0 + 1.9, 'jumped 2 on'); assert.equal(b.slowT, 0, 'out of the glue');
  assert.equal(b.hopT, 5); assert.ok(s.fx.some((f) => f.k === 'hop'));
  const L = gardenBug('leaf', 1);
  assert.ok(BP.build(L.s, 'stamp', 3, 0), 'a Stamp beside the path');
  for (let i = 0; i < 2; i++) { L.s.towers.forEach((x) => { x.cd = 0; }); L.b.d = 1; L.b.pos = BP.posAt(L.s.paths[0], 1); BP.step(L.s, 0.05); }
  assert.equal(L.b.leaf, 0, '2 hits on the leaf'); assert.equal(L.b.hp, BP.BUGS.leaf.hp, 'no damage yet');
  assert.ok(L.s.fx.some((f) => f.k === 'leaf'));
  L.s.towers.forEach((x) => { x.cd = 0; }); L.b.d = 1; L.b.pos = BP.posAt(L.s.paths[0], 1); BP.step(L.s, 0.05);
  assert.ok(L.b.hp < BP.BUGS.leaf.hp || !L.s.bugs.includes(L.b), 'the 3rd hit hurts');
  const M = gardenBug('mole', 2);
  M.b.digT = 0.04; BP.step(M.s, 0.05);
  assert.ok(M.b.under > 0, 'it digs under');
  assert.ok(BP.build(M.s, 'pin', 3, 1)); M.s.towers.forEach((x) => { x.cd = 0; });
  const hp = M.b.hp; BP.step(M.s, 0.05); assert.equal(M.b.hp, hp, 'nothing hits it under');
  const dd = M.b.d; for (let i = 0; i < 40 && M.b.under > 0; i++) BP.step(M.s, 0.05);
  assert.ok(M.b.d > dd + 1.9 && M.b.d < dd + 2.9, 'pops up 2 on (v1.132.2, was 3)'); assert.equal(BP.DIG_D, 2); assert.equal(BP.BUGS.mole.dig, 8, 'digs every 8 s (v1.132.2, was 6)'); assert.equal(BP.BUGS.weevil.dig, 6, 'the Weevil stays at 6');
});
test('bugpath v1.115.4: a ground bug on a puddle is Wet, still Wet ~2 squares on, then not; flyers stay dry', () => {
  const s0 = BP.newGame(6), onPath = BP.MAPS[6].water.find((q) => s0.pathTiles[q[0] + ',' + q[1]]);
  const { s, b } = gardenBug('ant', 0, 6);
  let d = 0; for (; d < s.paths[0].len; d += 0.05) { const p = BP.posAt(s.paths[0], d); if (Math.floor(p[0]) === onPath[0] && Math.floor(p[1]) === onPath[1]) break; }
  b.d = d + 0.2; b.pos = BP.posAt(s.paths[0], b.d);
  BP.step(s, 0.05);
  assert.ok(b.wetT > 0, 'Wet on the puddle');
  while (BP.onWater(s, b)) BP.step(s, 0.05);
  const left = b.d;
  while (b.d < left + 1.8) BP.step(s, 0.05);
  assert.ok(b.wetT > 0, 'still Wet ~2 squares after the puddle (an Ant walks 1 a second)');
  for (let i = 0; i < 10; i++) BP.step(s, 0.05);
  assert.ok(!(b.wetT > 0), 'then dry');
  const F = gardenBug('moth', 0, 6); F.b.d = d + 0.2; F.b.pos = BP.posAt(F.s.paths[0], F.b.d);
  BP.step(F.s, 0.05); assert.ok(!(F.b.wetT > 0), 'a flyer over a puddle is not Wet');
});
test('bugpath v1.115.4: the Mole Cricket never comes up in the last DIG_END 4 squares; the Weevil still digs there', () => {
  const M = gardenBug('mole', 0, 9), len = M.s.paths[0].len;
  assert.equal(BP.DIG_END, 4);
  M.b.d = len - BP.DIG_D - BP.DIG_END - 0.4; M.b.pos = BP.posAt(M.s.paths[0], M.b.d); M.b.digT = 0.04;
  BP.step(M.s, 0.05); assert.ok(!(M.b.under > 0), 'no dig: it would come up (3 on, plus 0.6 walked under) inside the last 4');
  const N = gardenBug('mole', 0, 9);
  N.b.d = len - BP.DIG_D - BP.DIG_END - 0.8; N.b.pos = BP.posAt(N.s.paths[0], N.b.d); N.b.digT = 0.04;
  BP.step(N.s, 0.05); assert.ok(N.b.under > 0, 'digs when it comes up before the last 4');
  for (let i = 0; i < 40 && N.b.under > 0; i++) BP.step(N.s, 0.05);
  assert.ok(N.b.d <= len - BP.DIG_END, 'up before the last 4 squares');
  const W = gardenBug('weevil', 0, 9); W.b.d = len - 1; W.b.pos = BP.posAt(W.s.paths[0], W.b.d); W.b.digT = 0.04;
  BP.step(W.s, 0.05); assert.ok(W.b.under > 0, 'a Weevil comes up where it is: it may dig by the exit');
});
test('bugpath v1.98.0: Sprinkler pushes up to 3 ground bugs back 0.5 (bosses half), 3 pushes a bug at most, no damage', () => {
  const { s, b } = gardenBug('ant', 4);
  const t = [[3, 2], [5, 2], [1, 2], [3, 4]].map((q) => BP.build(s, 'sprinkler', q[0], q[1])).find((x) => x && BP.dist([x.c + 0.5, x.r + 0.5], b.pos) <= 1.6);
  assert.ok(t, 'a Sprinkler in range');
  s.towers.forEach((x) => { if (x !== t) x.cd = 99; }); t.cd = 0;
  const d0 = b.d; BP.step(s, 0.05);
  assert.ok(Math.abs(b.d - (d0 + BP.BUGS.ant.sp * 0.05 - 0.5)) < 1e-6, 'pushed 0.5 back'); assert.equal(b.hp, BP.BUGS.ant.hp, 'no damage');
  for (let i = 0; i < 3; i++) { t.cd = 0; b.d = d0; b.pos = BP.posAt(s.paths[0], d0); BP.step(s, 0.05); }
  assert.equal(b.pushed, BP.PUSH_MAX, 'pushed 3 times'); const d1 = b.d; t.cd = 0; BP.step(s, 0.05);
  assert.ok(b.d > d1, 'a 4th spray does not push it');
  assert.equal(BP.TOWER_WORLD.sprinkler, 2); assert.equal(BP.TREE.sprinkler.rows.length, 5);   // v1.144.0 trees v2: 5 rows
});
test('bugpath v1.98.0: the Garden bot: empty tree low, full tree high (the full table is tools/bugpath-sim.js)', () => {
  const e = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, 6).won).filter(Boolean).length;
  assert.ok(e <= 2, 'Lawn, empty tree: ' + e + ' of 10');
  const f = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, 6, 'full').won).filter(Boolean).length;
  assert.ok(f >= 8, 'Lawn, full tree: ' + f + ' of 10');
});

// ---- v1.99.0 World 3 The Kitchen
test('bugpath v1.99.0: the Kitchen: 5 stages, split squares, short cut lanes through split squares or road only, x1.5', () => {
  const W = BP.WORLDS[2];
  assert.deepEqual(W.stages, [11, 12, 13, 14, 15]); assert.equal(W.mult, 1.5);
  for (const m of W.stages) {
    const s = BP.newGame(m), M = BP.MAPS[m];
    assert.equal(s.cols, 9); assert.equal(M.waves.length, m === 15 ? 20 : 12);
    assert.ok(Object.keys(s.split).length >= 6, M.name + ': split squares');
    for (const k in s.split) assert.ok(!s.pathTiles[k], M.name + ': a split square is not road');
    if (!M.lanes) continue;   // routes v2: Counter, Sink and Pantry have no short cut
    const L = s.paths[s.lanes[0]]; assert.ok(L && L.lane && L.len < s.paths[0].len, M.name + ': a shorter lane');
    for (let d = 0; d < L.len; d += 0.05) {
      const p = BP.posAt(L, d), c = Math.floor(p[0]), r = Math.floor(p[1]);
      if (r < 0 || r >= 13 || c < 0 || c >= 9) continue;
      assert.ok(s.pathTiles[c + ',' + r] || s.split[c + ',' + r], M.name + ': the lane runs on road or split squares only');
    }
    assert.ok(Object.keys(s.laneQ).length >= 4, M.name + ': lane quarters');
  }
  assert.ok(BP.MAPS[15].waves[19].some((g) => g[0] === 'king')); assert.ok(BP.MAPS[14].waves[11].some((g) => g[0] === 'king'));
  assert.equal(BP.crumbsOf(Object.assign(BP.newGame(11), { wave: 12, over: true, won: true, lives: 20 })), 33, '(12 + 10) x 1.5');
});
test('bugpath v1.99.0: quarters: no build on the short cut; small towers on free quarters; big towers refused on a split square; save round trip', () => {
  const s = BP.newGame(911, { kit: ['pin', 'ink', 'glue', 'lamp', 'tack', 'pepper'] }); s.gold = 9999;
  const [k] = Object.keys(s.laneQ), [c, r, q] = k.split(',').map(Number);
  assert.equal(BP.build(s, 'tack', c, r, q), null, 'not on a short cut quarter');
  const free = [0, 1, 2, 3].find((x) => !s.laneQ[c + ',' + r + ',' + x]);
  const t = BP.build(s, 'tack', c, r, free);
  assert.ok(t && t.q === free, 'a Tack on a free quarter');
  assert.equal(BP.build(s, 'pin', c, r, free), null, 'one tower a quarter');
  const other = [0, 1, 2, 3].find((x) => x !== free && !s.laneQ[c + ',' + r + ',' + x]);
  if (other != null) assert.ok(BP.build(s, 'pin', c, r, other), 'the Pin is small too');
  assert.equal(BP.build(s, 'ink', c, r, free === 0 ? 2 : 0), null, 'a big tower does not fit a quarter');
  assert.equal(BP.build(s, 'ink', c, r), null, 'a big tower is refused on a split square');
  assert.equal(BP.build(s, 'tack', c, r), null, 'no whole tower on a split square');
  assert.ok(BP.build(s, 'tack', 0, 0), 'a small tower on a whole square is fine');
  assert.deepEqual(BP.towerPos(t), BP.quarterXY(c, r, free), 'range from the quarter centre');
  const snap = BP.snap(s), back = BP.restore(JSON.parse(JSON.stringify(snap)));
  assert.deepEqual(BP.snap(back), snap, 'round trip with the 7th slot');
  assert.equal(back.towers.find((x) => x.k === 'tack' && x.c === c).q, free);
  assert.equal(snap.towers.find((x) => x[1] === 0 && x[2] === 0).length, 6, 'a whole-square tower keeps 6 slots');
  // an old 6-slot save on a split square is dropped (no whole tower there); a bad quarter is dropped
  const old = BP.restore({ map: 11, wave: 0, lives: 20, gold: 100, towers: [['pin', c, r, 0, 50, 0], ['pin', c, r, 0, 50, 0, 7], ['pin', 1, 1, 0, 50, 0]] });
  assert.equal(old.towers.length, 1); assert.equal(old.towers[0].q, undefined);
});
test('bugpath v1.99.0: small bugs take the lane, big bugs the road; Silverfish half glue; Weevil digs; Roach King splits; pepper', () => {
  const s = BP.newGame(911); BP.startWave(s);   // wave 1: Ants and Silverfish
  const lane = s.lanes[0];
  assert.ok(s.queue.filter((q) => q.t === 'silver').every((q) => q.path === lane), 'Silverfish on the lane');
  assert.ok(s.queue.filter((q) => q.t === 'ant').every((q) => q.path === lane), 'Ants on the lane');
  const s2 = BP.newGame(911); s2.wave = 1; BP.startWave(s2);
  assert.ok(s2.queue.filter((q) => q.t === 'beetle').every((q) => q.path === 0), 'Beetles keep to the road');
  const d1 = BP.newGame(1); BP.startWave(d1); assert.ok(d1.queue.every((q) => q.path === 0), 'the Desk: no lanes, all on the road');
  // half glue
  const g = BP.newGame(911); g.running = true; g.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
  const mk = (t, d, path) => { const B = BP.BUGS[t], b = { id: g.nextId++, t, hp: B.hp, max: B.hp, d, path: path || 0, slowT: 2, slowF: 0.5, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; if (B.dig) { b.digT = B.dig; b.under = 0; } b.pos = BP.posAt(g.paths[b.path], d); g.bugs.push(b); return b; };
  const sf = mk('silver', 1), an = mk('ant', 1);
  BP.step(g, 0.05);
  assert.ok(Math.abs((sf.d - 1) - BP.BUGS.silver.sp * 0.75 * 0.05) < 1e-9, 'Silverfish: half of 50%');
  assert.ok(Math.abs((an.d - 1) - BP.BUGS.ant.sp * 0.5 * 0.05) < 1e-9, 'Ant: all of it');
  const w = mk('weevil', 3); w.slowT = 0; w.digT = 0.04; BP.step(g, 0.05);
  assert.ok(w.under > 0 && w.under <= 2, 'the Weevil digs under for 2 s');
  const wd = w.d; for (let i = 0; i < 45 && w.under > 0; i++) BP.step(g, 0.05);
  assert.ok(w.under <= 0 && w.d - wd < 1.5, 'it comes up where it is (no jump)');
  // Roach King splits into 4 Silverfish
  const kq = mk('king', 5); kq.slowT = 0; kq.hp = 0; const n0 = g.bugs.filter((b) => b.t === 'silver').length; BP.step(g, 0.05);
  assert.equal(g.bugs.filter((b) => b.t === 'silver').length - n0, 4);
  // pepper: a cloud hurts and stops healing
  const p = BP.newGame(11); p.running = true; p.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; p.gold = 999;
  const ph = (t, d) => { const B = BP.BUGS[t], b = { id: p.nextId++, t, hp: B.hp, max: B.hp, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BP.posAt(p.paths[0], d); p.bugs.push(b); return b; };
  const nurse = ph('nurse', 1), hurt = ph('beetle', 1.05); hurt.hp = 2;
  p.clouds = [{ x: nurse.pos[0], y: nurse.pos[1], r: 1, dps: 1, t: 3, life: 3, slow: 0 }];
  BP.step(p, 0.05);
  assert.ok(hurt.hp < 2, 'no healing in the cloud, and it hurts'); assert.ok(nurse.hp < BP.BUGS.nurse.hp);
  assert.equal(BP.TOWER_WORLD.tack, 3); assert.equal(BP.TREE.tack.rows.length, 5); assert.equal(BP.TREE.pepper.rows.length, 5);   // v1.144.0 trees v2
});
test('bugpath v1.99.0: the Kitchen bot: empty tree low, full tree high (the full table is tools/bugpath-sim.js)', () => {
  const e = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, 13).won).filter(Boolean).length;
  assert.ok(e <= 1, 'Stove, empty tree: ' + e + ' of 10');
  const f = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, 13, 'full').won).filter(Boolean).length;
  assert.ok(f >= 7, 'Stove, full tree: ' + f + ' of 10');
});

// ---- v1.100.0 World 4 The Attic
function atticGame(map) { const s = BP.newGame(map || 916, { kit: ['pin', 'ink', 'lamp', 'stamp', 'mirror', 'trap'] }); s.gold = 99999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; return s; }
function put(s, t, d, path) { const B = BP.BUGS[t], b = { id: s.nextId++, t, hp: B.hp, max: B.hp, d, path: path || 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BP.posAt(s.paths[b.path], d); s.bugs.push(b); return b; }
test('bugpath v1.100.0: the Attic: 5 dark stages, 12 waves (20 on the boss map), x1.75 Crumbs, opens with 10 Kitchen stars', () => {
  const W = BP.WORLDS[3];
  assert.deepEqual(W.stages, [16, 17, 18, 19, 20]); assert.equal(W.mult, 1.75);
  for (const m of W.stages) { const s = BP.newGame(m); assert.ok(s.dark, BP.MAPS[m].name + ' is dark'); assert.equal(s.cols, 9); assert.equal(BP.MAPS[m].waves.length, m === 20 ? 20 : 12); }
  assert.ok(BP.MAPS[20].waves[19].some((g) => g[0] === 'smother'));
  assert.equal(BP.crumbsOf(Object.assign(BP.newGame(16), { wave: 12, over: true, won: true, lives: 20 })), Math.round(22 * 1.75));
  const sv = BP.blankSave();
  for (let m = 1; m <= 15; m++) sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: m >= 11 ? 1 : 20 };
  assert.equal(BP.worldStars(sv, BP.WORLDS[2]), 5); assert.equal(BP.worldOpen(sv, 4), false, '5 Kitchen stars: locked');
  [11, 12, 13, 14, 15].forEach((m) => { sv.best[m].lives = 10; });
  assert.equal(BP.worldOpen(sv, 4), true, '10 Kitchen stars: open'); assert.equal(BP.unlocked(sv, 16), true);
  assert.equal(BP.newGame(1).dark, false, 'the Desk is lit');
});
test('bugpath v1.126.0: the dark is merged into hidden bugs: no range cut and no sight cut in the dark', () => {
  const s = atticGame(916);
  const p = BP.build(s, 'pin', 0, 2);
  assert.equal(BP.runStats(s, p).range, BP.TOWERS.pin.range, 'dark: full range');
  const sp = BP.build(s, 'pin', 8, 12); BP.upgrade(s, sp); BP.upgrade(s, sp, 'a');
  assert.equal(BP.runStats(s, sp).see, 1, 'Big Needle in the dark still sees');
  const d = BP.newGame(1); const dp = BP.build(d, 'pin', 2, 2); assert.equal(BP.runStats(d, dp).range, BP.TOWERS.pin.range, 'the Desk: no dark');
});
test('bugpath v1.100.0: the Mirror bounces a Lamp spark on at full power; the Snap Trap snaps for 30 on the road, then resets 4 s', () => {
  const s = atticGame(916);
  const lamp = BP.build(s, 'lamp', 2, 3);
  const a = put(s, 'ant', 7); a.hp = a.max = 50; a.stunT = 9;      // on the road at (3.5, 4.5), in the Lamp's range
  const m = BP.build(s, 'mirror', 3, 5);
  assert.ok(m, 'a Mirror beside the road');
  const far = put(s, 'beetle', 8.5); far.hp = far.max = 50; far.stunT = 9;   // (5, 4.5): out of the Lamp's reach and chain
  const mp = BP.towerPos(m);
  s.towers.forEach((t) => { t.cd = t === lamp ? 0 : 99; });
  BP.step(s, 0.05);
  const fx = s.fx.find((f) => f.k === 'spark');
  assert.ok(s.fx.some((f) => f.k === 'mirror'), 'the spark reached the Mirror');
  assert.ok(far.hp < 50, 'the bounced spark hit a bug the Lamp could not reach');
  assert.equal(50 - far.hp, BP.TOWERS.lamp.dmg * BP.LAMP_BIG, 'at full power (half: a Beetle is big, v1.102.3)');
  assert.ok(fx.pts.some((q) => q[0] === mp[0] && q[1] === mp[1]), 'the spark line goes through the Mirror');
  // Snap Trap
  const t = atticGame(916);
  assert.equal(BP.build(t, 'trap', 0, 0), null, 'not off the road');
  assert.equal(BP.build(t, 'pin', 1, 2), null, 'other towers: not on the road');
  const trap = BP.build(t, 'trap', 1, 2);
  assert.ok(trap, 'on a road square'); assert.equal(BP.build(t, 'trap', 1, 2), null, 'one a square');
  const b = put(t, 'beetle', 3.0); b.hp = b.max = 100; b.pos = BP.towerPos(trap);
  BP.step(t, 0.05);
  assert.ok(Math.abs(b.hp - 70) < 1e-9, 'snaps for 30'); assert.equal(trap.cd, 4, 'then 4 s to reset');
  b.pos = BP.towerPos(trap); BP.step(t, 0.05); assert.ok(Math.abs(b.hp - 70) < 1e-9, 'resetting: no snap');
  const k = BP.newGame(911, { kit: ['pin', 'ink', 'lamp', 'stamp', 'mirror', 'trap'] }); k.gold = 999;
  const [lq] = Object.keys(k.laneQ), [lc, lr] = lq.split(',').map(Number);
  assert.equal(BP.build(k, 'trap', lc, lr), null, 'no Snap Trap on a short cut (split) square');
  const snap = BP.snap(t), back = BP.restore(JSON.parse(JSON.stringify(snap)));
  assert.ok(back.towers.some((x) => x.k === 'trap' && x.c === 1 && x.r === 2), 'a trap on the road saves and loads');
});
test('bugpath v1.100.0: a Spider webs the nearest tower: it stops for 3 s; the Spider Mother webs 2; Wasps fly and bite 2', () => {
  const s = atticGame(916);
  const p = BP.build(s, 'pin', 0, 2), q = BP.build(s, 'stamp', 2, 2), l = BP.build(s, 'lamp', 2, 3);
  const sp = put(s, 'spider', 2.5); sp.webT = 0.01; sp.hp = 999;
  BP.step(s, 0.05);
  const webbed = s.towers.filter((t) => t.webT > 0);
  assert.equal(webbed.length, 1, 'one tower webbed');
  const w = webbed[0], d = BP.towerPos(w), others = s.towers.filter((t) => t !== w);
  assert.ok(others.every((t) => BP.dist(sp.pos, BP.towerPos(t)) >= BP.dist(sp.pos, d) - 1e-9), 'the nearest');
  const cd0 = w.cd; for (let i = 0; i < 20; i++) BP.step(s, 0.05);
  assert.equal(w.cd, cd0, 'a webbed tower does nothing');
  for (let i = 0; i < 45; i++) BP.step(s, 0.05);
  assert.ok(!(w.webT > 0), 'free after 3 s');
  const m = atticGame(916); [[0, 2], [2, 2], [2, 3], [0, 5]].forEach((c) => BP.build(m, 'pin', c[0], c[1]) || BP.build(m, 'lamp', c[0], c[1]));
  const mo = put(m, 'smother', 3); mo.webT = 0.01; BP.step(m, 0.05);
  assert.equal(m.towers.filter((t) => t.webT > 0).length, Math.min(2, BP.stopCap(m)), 'the Spider Mother webs 2 (v1.149.0: a third of your towers at most)');
  const m6 = atticGame(916); [[0, 2], [2, 2], [2, 3], [0, 5], [0, 3], [2, 4], [0, 4]].forEach((c) => BP.build(m6, 'pin', c[0], c[1]) || BP.build(m6, 'lamp', c[0], c[1]));
  assert.ok(m6.towers.length >= 6); const mo6 = put(m6, 'smother', 3); mo6.webT = 0.01; BP.step(m6, 0.05);
  assert.equal(m6.towers.filter((t) => t.webT > 0).length, 2, 'with 6 towers or more: 2');
  assert.ok(BP.BUGS.wasp.fly && BP.BUGS.wasp.bite === 2 && BP.BUGS.wasp.sp > 1.5);
  assert.equal(BP.TREE.mirror.rows.length, 5); assert.equal(BP.TREE.trap.rows.length, 5);   // v1.144.0 trees v2 assert.equal(BP.TOWER_WORLD.mirror, 4);
});
test('bugpath v1.100.0: the Attic bot: empty tree 0-3%, full tree high (the full table is tools/bugpath-sim.js)', () => {
  const e = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, 16).won).filter(Boolean).length;
  assert.ok(e <= 1, 'Trunk Room, empty tree: ' + e + ' of 10');
  const f = Array.from({ length: 10 }, (_, i) => run('smart', i + 1, 16, 'full').won).filter(Boolean).length;
  assert.ok(f >= 5, 'Trunk Room, full tree: ' + f + ' of 10');
});

// ---- v1.101.0: final-upgrade forks, required towers, save slot 8 (design bug-path-2/forks sections 1, 3, 5)
function forkGame(tree, map) { const s = BP.newGame(map || 1, { tree: tree || {}, kit: BP.ORDER }); s.gold = 9999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; return s; }
function maxed(s, k, c, r, side) { const t = BP.build(s, k, c, r); BP.upgrade(s, t); assert.ok(BP.upgrade(s, t, side), k + ' takes side ' + side); return t; }
test('bugpath v1.101.0: FORKS is a plain table: 12 towers (v1.105.0), each side a name, a cost, what it is for; one side is today', () => {
  assert.equal(Object.keys(BP.FORKS).length, 21);   // v1.146.0 + Factory
  for (const k of BP.ORDER) for (const sd of ['a', 'b']) {
    const F = BP.FORKS[k][sd]; assert.ok(F.name && F.cost > 0 && F.vs, k + ' ' + sd);
  }
  for (const k of BP.ORDER) assert.equal(BP.TOWERS[k].ups[1], BP.FORKS[k][BP.FORK_TODAY[k]], k + ': ups[1] is the today side');
  assert.equal(BP.FORKS.pin.a.name, 'Big Needle'); assert.equal(BP.FORKS.pin.b.name, 'Triple Shot'); assert.equal(BP.FORKS.lamp.b.name, 'Warm Glow');
  assert.equal(BP.FORK_TODAY.lamp, 'b'); assert.equal(BP.FORK_TODAY.pin, 'a');
});
test('bugpath v1.101.0: the last upgrade takes a side and keeps it; selling is the undo', () => {
  const s = forkGame(), t = BP.build(s, 'lamp', 2, 2);
  assert.ok(BP.upgrade(s, t)); assert.equal(t.fork, undefined, 'no side at level 2');
  assert.equal(BP.upCost(t, s, 'a'), 100); assert.equal(BP.upCost(t, s, 'b'), 100);
  const g = s.gold; assert.ok(BP.upgrade(s, t, 'a')); assert.equal(s.gold, g - 100); assert.equal(t.fork, 'a'); assert.equal(t.lvl, 2);
  assert.equal(BP.upgrade(s, t, 'b'), false, 'locked: no switch'); assert.equal(t.fork, 'a');
  assert.equal(BP.stats(t).range, 2.8); assert.equal(BP.stats(t).chain, 2, 'v1.126.0 See Far: light 2.8, 2 jumps');
  const back = BP.sell(s, t); assert.ok(back > 0); assert.equal(s.towers.length, 0);
  const t2 = maxed(s, 'lamp', 2, 2, 'b'); assert.equal(BP.stats(t2).chain, 2); assert.equal(BP.stats(t2).dmg, 1); assert.equal(BP.stats(t2).glow, 0.25);
  const u = BP.build(s, 'ink', 0, 1); BP.upgrade(s, u); assert.ok(BP.upgrade(s, u)); assert.equal(u.fork, 'a', 'no side given: the today side');
  const c = forkGame({ 'lamp:0': 'a', 'lamp:1': 'a', 'lamp:2': 'b' }), l = BP.build(c, 'lamp', 2, 2); BP.upgrade(c, l);
  assert.equal(BP.upCost(l, c, 'b'), 100, 'v1.102.3: no Cheap Arc'); assert.equal(BP.upCost(l, c, 'a'), 100, 'See Far full price');
  BP.upgrade(c, l, 'b'); assert.equal(BP.stats(l).glow, 0.3, 'Warmer Glow: +20% glow (25% -> 30%)');
});
test('bugpath v1.101.0: Big Needle 10 every NEEDLE_RATE s, x1.5 on flyers, shells block it; Triple Shot 3 bugs for 1 (v1.138.1, was 2)', () => {
  assert.equal(BP.NEEDLE_HIT, 10); assert.equal(BP.NEEDLE_RATE, 2.0); assert.equal(BP.NEEDLE_AIR, 1.5);
  let s = forkGame(); const n = maxed(s, 'pin', 2, 2, 'a'), st = BP.stats(n);
  assert.equal(st.dmg, 10); assert.equal(st.rate, 2.0); assert.equal(st.range, 2.7); assert.equal(st.see, 1); assert.ok(!st.pierce, 'no shell pierce');
  let mo = put(s, 'mother', 2); BP.step(s, 0.05); assert.equal(mo.max - mo.hp, 15, 'x1.5 on a flyer');
  s = forkGame(); maxed(s, 'pin', 2, 2, 'a'); let be = put(s, 'beetle', 2); BP.step(s, 0.05); assert.equal(be.hp, be.max, 'a shell blocks Big Needle');
  s = forkGame(); maxed(s, 'pin', 2, 2, 'b'); const ants = [1.6, 2, 2.4].map((d) => put(s, 'stag', d)); BP.step(s, 0.05);
  s.bugs = []; s = forkGame(); maxed(s, 'pin', 2, 2, 'b'); const hs = [1.6, 2, 2.4].map((d) => put(s, 'queen', d)); BP.step(s, 0.05);
  assert.deepEqual(hs.map((b) => b.max - b.hp), [1, 1, 1], '3 needles at 3 bugs, hit 1 each (v1.138.1)');
  assert.ok(ants.length === 3);
});
test('bugpath v1.102.3: Wide Triple (was Shell Pin): no Pin hurts shells; Super Glue stops, Ink Well marks, Big Boot, Steel Point', () => {
  const tree = { 'pin:0': 'a', 'pin:1': 'b' };
  let s = forkGame(tree); maxed(s, 'pin', 2, 2, 'b'); let be = put(s, 'beetle', 2); BP.step(s, 0.05); assert.equal(be.hp, be.max, 'Triple Shot + Wide Triple: shells block it'); assert.ok(Math.abs(BP.stats(s.towers[0]).range - 3.0) < 1e-9, 'Wide Triple: range 2.7 + 0.1 (Long Pin) + 0.2');
  s = forkGame(tree); maxed(s, 'pin', 2, 2, 'a'); be = put(s, 'beetle', 2); BP.step(s, 0.05); assert.equal(be.hp, be.max, 'Big Needle + Wide Triple: still 0');
  s = forkGame(); maxed(s, 'glue', 2, 2, 'b'); let a = put(s, 'ant', 2); BP.step(s, 0.05); assert.ok(a.stunT > 0.5, 'Super Glue stops 0.6 s');
  s = forkGame(); maxed(s, 'ink', 2, 2, 'b'); a = put(s, 'beetle', 2); BP.step(s, 0.05); assert.ok(a.wellT > 0, 'an Ink Well blot (v1.133.0, was Ink Pool)');
  s = forkGame(); maxed(s, 'stamp', 2, 2, 'b'); assert.equal(BP.stats(s.towers[0]).dmg, 36);   // v1.139.0 x2 (was 18)
  s = forkGame(); const tk = maxed(s, 'tack', 2, 2, 'b'); assert.equal(BP.stats(tk).pierce, 1);
  assert.equal(BP.TREE.pin.rows[1][1].fork, 'b'); assert.match(BP.TREE.pin.rows[1][1].text, /Triple Shot/);
  assert.match(BP.TREE.lamp.rows[2][1].text, /Warm Glow/); assert.match(BP.TREE.lamp.rows[1][1].text, /See Far/);
  // rows 1-3: one box helps A, one helps B (v1.144.0 rows 4-5 have their own capstones, tested below)
  const forks = BP.BRANCHES.slice(1).map((br) => BP.TREE[br].rows.slice(0, 3).flat().filter((b) => b.fork).map((b) => b.fork).sort().join(''));
  forks.forEach((f, i) => assert.equal(f, 'ab', BP.BRANCHES[i + 1] + ': one box helps A, one helps B'));
});
test('bugpath v1.101.0: save slot 8 = the side; old level 3 towers take the today side (old Sharp Eye Pin: Big Needle)', () => {
  const s = forkGame(); s.running = false; maxed(s, 'lamp', 2, 2, 'a'); maxed(s, 'pin', 0, 1, 'b'); const k = BP.build(s, 'ink', 2, 1); BP.upgrade(s, k);
  const snap = BP.snap(s);
  assert.deepEqual(snap.towers[0].slice(6), [-1, 'a']); assert.deepEqual(snap.towers[1].slice(6), [-1, 'b']); assert.equal(snap.towers[2].length, 6, 'level 2: no slot 8');
  const r = BP.restore(JSON.parse(JSON.stringify(snap)));
  assert.deepEqual(r.towers.map((t) => [t.k, t.lvl, t.fork || null, t.q == null]), [['lamp', 2, 'a', true], ['pin', 2, 'b', true], ['ink', 1, null, true]]);
  const old = { map: 1, wave: 2, lives: 20, gold: 50, towers: [['pin', 2, 2, 2, 165, 0], ['lamp', 0, 1, 2, 260, 0], ['glue', 2, 1, 2, 200, 0, 'c', 'z']] };
  const o = BP.restore(old);
  assert.deepEqual(o.towers.map((t) => [t.k, t.fork]), [['pin', 'a'], ['lamp', 'b']], 'old: today side; a bad slot drops the tower');
  assert.equal(BP.stats(o.towers[0]).dmg, 10, 'the old Sharp Eye Pin is a Big Needle');
  const sv = BP.readSave({ v: 2, best: { 1: { won: false, wave: 2, lives: 0 } }, run: snap });
  assert.equal(sv.run.towers[1][7], 'b', 'readSave keeps slot 8');
});
test('bugpath v1.101.0: required towers come first and always come; extra picks drop off the end', () => {
  assert.deepEqual(BP.REQUIRED, { 1: [], 2: ['sprinkler'], 3: ['tack', 'pepper'], 4: ['lamp', 'mirror'], 5: ['torch', 'fan'], 6: ['rod', 'barrel'] });
  assert.deepEqual(BP.kitOf(BP.ORDER.slice(0, 11), ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler'], 3), ['tack', 'pepper', 'pin', 'ink', 'glue', 'lamp']);
  assert.deepEqual(BP.kitOf(BP.ORDER, ['pin'], 4), ['lamp', 'mirror', 'pin']);
  assert.deepEqual(BP.kitOf(BP.ORDER, null, 4), ['lamp', 'mirror', 'pin', 'ink', 'glue', 'stamp']);
  assert.deepEqual(BP.kitOf(BP.ORDER.slice(0, 7), ['pin'], 2), ['sprinkler', 'pin'], 'the Garden (v1.123.0): 7 towers, the Sprinkler comes first');
  assert.equal(BP.kitOf(BP.ORDER, BP.ORDER, 4).length, 6);
});
test('bugpath v1.101.0: the bot takes fork sides, required towers and Mirrors near Lamps', () => {
  const sim = require('../tools/bugpath-sim.js');
  sim.setFork('a'); const ra = run('smart', 1, 3, 'full'); sim.setFork('bot');
  assert.ok(ra.towers.some((t) => t.lvl === 2 && t.fork === 'a'), 'FORK=a: level 3 towers on side a');
  const rb = run('smart', 1, 3, 'full');
  assert.ok(rb.towers.filter((t) => t.k === 'pin' && t.lvl === 2).every((t) => t.fork === sim.BOT_FORKS[1].pin), 'the bot\u2019s Pin side');
  const at = run('smart', 1, 18, 'full'), lamps = at.towers.filter((t) => t.k === 'lamp'), mirrors = at.towers.filter((t) => t.k === 'mirror');
  assert.ok(mirrors.length >= 1, 'the Attic bot builds Mirrors (required)');
  assert.ok(mirrors.every((m) => lamps.some((l) => BP.dist(BP.towerPos(m), BP.towerPos(l)) <= 2.5)), 'each Mirror within 2.5 of a Lamp');
  assert.ok(!at.towers.some((t) => t.k === 'pepper'), 'the Attic bot kit: lamp, mirror + pin, ink, stamp, glue');
});

// ---- v1.102.3 the Lamp is support
test('bugpath v1.102.3: big bugs take half from Lamp sparks; small bugs and flyers as before', () => {
  for (const k of ['beetle', 'snail', 'grub']) assert.equal(BP.BUGS[k].big, 1, k + ' is big');
  for (const k of Object.keys(BP.BUGS)) if (BP.BUGS[k].boss) assert.equal(BP.BUGS[k].big, 1, k + ' (boss) is big');
  assert.ok(!BP.BUGS.ant.big && !BP.BUGS.moth.big && !BP.BUGS.shade.big, 'ants, moths, shades are not');
  assert.equal(BP.LAMP_BIG, 0.5);
  for (const [k, want] of [['ant', 1], ['beetle', 0.5], ['moth', 1]]) {
    const s = forkGame(); const L = BP.build(s, 'lamp', 2, 2); const b = put(s, k, 2); b.hp = b.max = 50; b.stunT = 9;
    L.cd = 0; BP.step(s, 0.05); assert.equal(50 - b.hp, want, k + ': spark ' + want);
  }
});
test('bugpath v1.102.3: Warm Glow: towers in its light fire 25% faster, the best glow only; v1.126.0 See Far: hit 1, light 2.8, Farther Light +0.2', () => {
  const s = forkGame(); const L = maxed(s, 'lamp', 2, 4, 'b'); const p = BP.build(s, 'pin', 2, 5), far = BP.build(s, 'pin', 6, 10);
  assert.equal(BP.glowAt(s, p), 0.25); assert.equal(BP.glowAt(s, far), 0, 'outside its light');
  assert.equal(BP.glowAt(s, L), 0, 'not itself');
  assert.ok(Math.abs(BP.runStats(s, p).rate - 0.5 / 1.25) < 1e-9, 'Pin every 0.4 s');
  const L2 = maxed(s, 'lamp', 1, 5, 'b'); assert.equal(BP.glowAt(s, p), 0.25, 'two glows: the best, not added');
  L.webT = 2; s.glowsNow = null; assert.equal(BP.glowAt(s, p), 0.25, 'one webbed: the other still glows'); L2.webT = 2; assert.equal(BP.glowAt(s, p), 0, 'both webbed: none');
  const m = forkGame(); const ml = maxed(m, 'lamp', 2, 2, 'a'); assert.equal(BP.stats(ml).dmg, 1); assert.equal(BP.stats(ml).range, 2.8); assert.equal(BP.stats(ml).lure, undefined, 'no flyer slow');
  const t = forkGame({ 'lamp:0': 'a', 'lamp:1': 'b' }); const tl = maxed(t, 'lamp', 2, 2, 'a'); assert.equal(BP.stats(tl).range, 3.15, 'Wide Light 0.15 + Farther Light 0.2');
  assert.equal(BP.TREE.lamp.rows[1][1].id, 'lampFar'); assert.equal(BP.TREE.lamp.rows[2][1].id, 'lampGlow');
});
test('bugpath v1.102.3: old saves: a Bright Arc Lamp (side b, or no side) is a Warm Glow; Moth Zap / Cheap Arc rows keep their side', () => {
  const run = { map: 1, wave: 2, lives: 20, gold: 100, towers: [['lamp', 2, 2, 2, 260, 0, -1, 'b'], ['lamp', 4, 4, 2, 260, 0]], tree: { 'lamp:0': 'a', 'lamp:1': 'b', 'lamp:2': 'b' } };
  const s = BP.restore(run); assert.equal(s.towers.length, 2);
  s.towers.forEach((t) => { assert.equal(t.fork, 'b'); assert.equal(BP.FORKS.lamp[t.fork].name, 'Warm Glow'); });
  assert.equal(BP.stats(s.towers[0]).glow, 0.3, 'Cheap Arc row (b) is Warmer Glow now');
  const sv = BP.readSave(JSON.stringify({ v: 2, best: {}, crumbs: 0, tree: { 'pin:0': 'a', 'pin:1': 'b', 'lamp:0': 'a', 'lamp:1': 'b' } }));
  assert.deepEqual(BP.treeMods(sv.tree).pinTriR, 0.2, 'Shell Pin row (b) is Wide Triple'); assert.equal(BP.treeMods(sv.tree).lampFar, 0.2, 'Moth Zap row (b) is Farther Light (v1.126.0)');
  assert.equal(BP.treeMods(sv.tree).pinShell, undefined);
});
test('bugpath v1.126.0: stage health (v1.107.0 timing fix, v1.126.0 hidden tags): Desk 1.00051 / 1.33 / 0.735 / 0.907847 / 0.84318', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map((m) => BP.MAPS[m].chHp || BP.MAPS[m].hp), [0.683312,   /* review-balance: a retuned stage keeps its old health as chHp (tests/logic-bugpath-balance2.test.js checks the new) */ 1.09540421, 0.83227496, 0.532541, 0.801423]);   // v1.155.0 (anti-air) 1 x0.83, 4 x0.725, 5 x0.96   // v1.139.0 (Glue Mark, slow Stamp) x1.04 / x1.06 / x1.18 / (Margin: wave 12 has 12 Moths) / x1.04   // v1.138.1 (Triple Shot hit 1) x0.86 / x0.98 / x0.96 / x0.87 / x0.85; v1.127.0 Two Gates x1.02 (spilled ink); v1.130.0 (boss escorts) x0.92 / x0.79 / x0.98 / x0.93 / x1.12
  const near = (m, v) => Math.abs((BP.MAPS[m].chHp || BP.MAPS[m].hp) - v) < 2e-6;   // v1.143.0: the retuned factors are kept to 6 places
  assert.ok(near(6, 1.25 * 1.007475) && near(7, 1.25 * 1.79865 * 0.85) && near(8, 1.25 * 0.995066 * 0.97 * 0.9312 * 0.88) && near(9, 1.25 * 0.778619 * 1.1 * 0.93 * 0.97 * 1.015464) && near(10, 1.25 * 1.179675 * 0.9 * 0.85), 'Garden 6-10 (v1.143.0 bans: 8 x0.97, 9 x1.1, 10 x0.9; v1.139.0 all x1.05, then 8 x0.95, 9 x0.95, 10 x1.05; v1.125.0 new roads: 6 x0.9, 7 x1.5, 8 x0.644, 9 x0.75; v1.126.0 9 x0.98; v1.130.0 6 x0.95, 8 x1.2)');
  assert.ok(near(14, 1.5 * 0.589308 * 1.1) && near(16, 0.788) /* v1.159.0: Trunk Room's Challenge at about x0.75 of its old 1.75 * 0.620095 * 1.03 * 0.94 */ && near(17, 1.75 * 0.76383 * 1.1 * 0.92) && near(18, 1.75 * 0.546323 * 1.135 * 0.98 * 0.92) && near(19, 1.75 * 0.493145 * 1.15 * 0.987 * 1.1 * 0.985 * 0.85 * 1.058824) && near(20, 1.75 * 1.03248 * 1.06 * 0.9), 'Pantry, Attic 16-20 (v1.143.0 bans: 19 x1.15, 20 x1.06; v1.125.0 new roads; v1.126.0 14 x1.05, 16 x1.18, 17 x1.23, 18 x1.22; v1.130.0 boss escorts: see data/worlds.js)');
});

// ---- v1.104.0 combos + the hit table (design worlds-5-6 section 1)
function oneBug(t, o) {
  const s = BP.newGame(1); s.running = true;
  const b = { id: 99, t: t, hp: 100, max: 100, d: 3, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: BP.posAt(s.paths[0], 3) };
  Object.assign(b, o || {}); s.bugs.push(b); return { s, b };
}
test('bugpath v1.104.0: data: 5 combos, statuses, a hit table row for every tower', () => {
  assert.deepEqual(BP.COMBOS.map((c) => c.id), ['oilFire', 'wetSpark', 'wetFire', 'inkStamp', 'gluePep', 'inkLamp', 'downTrap', 'sugarTack', 'burnGlow', 'oilFan', 'wetDrop', 'rainAura']);   // v1.130.0 + 7
  assert.deepEqual(BP.COMBO, { oilFire: 2, wetSpark: 2, wetFire: 0.5, inkStamp: 1.5, gluePep: 1, inkLamp: 1.6, sparkReach: 1.1, downTrap: 0.5, sugarTack: 1.5, oilFan: 0.5, wetDrop: 1, rainAura: 0.5 });
  assert.equal(BP.STATUS.ink, 2); assert.equal(BP.STATUS.sprWet, 2); assert.equal(BP.BIG_X.crush, 1.5);
  BP.ORDER.forEach((k) => { assert.ok(BP.HITS[k], k + ' has a row'); BP.TRAITS.forEach((t) => assert.equal(typeof BP.HITS[k][t], 'number', k + ' ' + t)); });
  // the table agrees with the engine's rules
  assert.equal(BP.HITS.lamp.big, BP.LAMP_BIG); assert.equal(BP.HITS.mirror.big, BP.LAMP_BIG); assert.equal(BP.HITS.stamp.big, BP.BIG_X.crush);
  BP.ORDER.forEach((k) => { const T = BP.TOWERS[k]; if (T.kind === 'point') assert.equal(BP.HITS[k].shell, 0, k + ': shells block it'); assert.equal(BP.HITS[k].fly > 0, !!T.air || k === 'mirror', k + ' flyers'); });
  ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler', 'tack', 'pepper', 'mirror', 'trap'].forEach((k) => assert.equal(BP.HITS[k].dig, 0, k + ': nothing hits a bug under ground'));
});
test('bugpath v1.104.0: big bugs: Stamp x1.5, Lamp x0.5, a mark each', () => {
  let { s, b } = oneBug('beetle');
  assert.equal(BP.hit(s, b, 8, 'crush'), 12); assert.equal(s.fx.filter((f) => f.k === 'mult')[0].v, 1.5);
  ({ s, b } = oneBug('ant')); assert.equal(BP.hit(s, b, 8, 'crush'), 8); assert.equal(s.fx.filter((f) => f.k === 'mult').length, 0, 'no mark on a plain hit');
  ({ s, b } = oneBug('snail')); assert.equal(BP.hit(s, b, 2, 'spark'), 1);
});
test('bugpath v1.104.0: Wet + spark x2, Wet + fire x0.5, Oil + fire x2, Wet washes oil', () => {
  let { s, b } = oneBug('ant', { wetT: 1 });
  assert.equal(BP.hit(s, b, 1, 'spark'), 2);
  ({ s, b } = oneBug('beetle', { wetT: 1 })); assert.equal(BP.hit(s, b, 2, 'spark'), 2, 'big x0.5 and wet x2');
  assert.equal(s.fx.filter((f) => f.k === 'mult').length, 0, 'x1 in all: no mark');
  ({ s, b } = oneBug('ant', { oilT: 1 })); assert.equal(BP.hit(s, b, 2, 'fire'), 4);
  ({ s, b } = oneBug('ant', { oilT: 1, wetT: 1 })); assert.equal(BP.hit(s, b, 2, 'fire'), 1, 'wet beats oil');
  ({ s, b } = oneBug('ant', { wetT: 0 })); assert.equal(BP.hit(s, b, 1, 'spark'), 1);
});
test('bugpath v1.104.0: Ink inks for 2 s; Stamp x1.5 on an inked shell (x1.5 big too)', () => {
  const s = BP.newGame(1); s.gold = 999;
  const ink = BP.build(s, 'ink', 2, 2); assert.ok(ink);
  BP.startWave(s); for (let i = 0; i < 400 && !s.bugs.some((b) => b.inkT > 0); i++) { s.bugs.forEach((x) => { x.hp = x.max = 99; }); BP.step(s, 0.05); }   // v1.107.0: Desk 1 Ants have 2 health now, so keep them alive
  const b = s.bugs.find((x) => x.inkT > 0); assert.ok(b, 'a blot inks'); assert.ok(b.inkT <= BP.STATUS.ink + 1e-9);
  let o = oneBug('beetle', { inkT: 1 }); assert.equal(BP.hit(o.s, o.b, 8, 'crush'), 18, 'x1.5 big x1.5 inked');
  o = oneBug('beetle', { inkT: 0 }); assert.equal(BP.hit(o.s, o.b, 8, 'crush'), 12);
  o = oneBug('ant', { inkT: 1 }); assert.equal(BP.hit(o.s, o.b, 8, 'crush'), 8, 'no shell, no crack');
  o = oneBug('beetle', { inkT: 1 }); assert.equal(BP.hit(o.s, o.b, 2, 'blast'), 2, 'Ink itself is not boosted');
});
test('bugpath v1.104.0: Sprinkler and Flood make bugs Wet for 2 s', () => {
  const s = BP.newGame(6); s.gold = 999;
  BP.build(s, 'sprinkler', 3, 4);
  BP.startWave(s); for (let i = 0; i < 600 && !s.bugs.some((b) => b.wetT > 0); i++) BP.step(s, 0.05);
  const b = s.bugs.find((x) => x.wetT > 0); assert.ok(b, 'a spray wets'); assert.ok(b.wetT <= BP.STATUS.sprWet + 1e-9);
  assert.equal(b.oilT || 0, 0);
});
test('bugpath v1.104.0: a glued bug in a pepper cloud takes +1 a second; marks are capped', () => {
  const s = BP.newGame(1); s.running = true; s.clouds = [{ x: 1.5, y: 2.5, r: 1, dps: 1, t: 3, life: 3, slow: 0 }];
  const mk = (id, glueT) => ({ id, t: 'snail', hp: 50, max: 50, d: 3, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, glueT, pos: [1.5, 2.5] });
  const a = mk(1, 5), c = mk(2, 0); s.bugs.push(a, c);
  const d0 = a.d; for (let i = 0; i < 20; i++) { a.d = d0; c.d = d0; BP.step(s, 0.05); a.pos = [1.5, 2.5]; c.pos = [1.5, 2.5]; }
  assert.ok(Math.abs((50 - a.hp) - 2) < 0.06, 'glued: 2 a second, got ' + (50 - a.hp));
  assert.ok(Math.abs((50 - c.hp) - 1) < 0.06, 'not glued: 1 a second');
  const o = oneBug('beetle'); for (let i = 0; i < 20; i++) { o.b.markT = 0; BP.hit(o.s, o.b, 8, 'crush'); }
  assert.equal(o.s.fx.filter((f) => f.k === 'mult').length, 8, 'at most 8 marks');
  const q = oneBug('beetle'); BP.hit(q.s, q.b, 8, 'crush'); BP.hit(q.s, q.b, 8, 'crush');
  assert.equal(q.s.fx.filter((f) => f.k === 'mult').length, 1, 'once a bug every 0.5 s');
});

// ---- v1.105.0 World 5 The Garage (design worlds-5-6 section 2, elites-routes section 4)
const gWin = (sv, ms) => ms.forEach((m) => { sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
test('bugpath v1.105.0: the Garage: 5 stages, 9 x 13, 12 / 20 waves, opens with 10 Attic stars, Torch + Fan required', () => {
  const W = BP.WORLDS[4];
  assert.equal(W.name, 'The Garage'); assert.deepEqual(W.stages, [21, 22, 23, 24, 25]); assert.equal(W.mult, 2);
  W.stages.forEach((m) => { const M = BP.MAPS[m]; assert.equal(M.cols, 9); assert.equal(M.rows, 13); assert.equal(M.waves.length, m === 25 ? 20 : 12, M.name); assert.ok(M.oil.length >= 5, M.name + ' oil'); });
  assert.equal(BP.bossOf(24, 12), 'rhino'); assert.equal(BP.bossOf(25, 20), 'rhino');
  const sv = BP.blankSave(); for (let m = 1; m <= 15; m++) gWin(sv, [m]);
  [16, 17, 18].forEach((m) => { sv.best[m] = { won: true, wave: 12, lives: 20 }; });   // 9 Attic stars
  assert.equal(BP.worldOpen(sv, 5), false, '9 stars: shut');
  sv.best[19] = { won: true, wave: 12, lives: 1 };   // 10
  assert.equal(BP.worldOpen(sv, 5), true, '10 stars: open');
  assert.deepEqual(BP.owned(sv), BP.ORDER.slice(0, 18)); assert.deepEqual(BP.kitOf(BP.ORDER, null, 5).slice(0, 2), ['torch', 'fan']);
});
test('bugpath v1.105.0: route graphs: the walks, lengths, and bugs take turns (gate n mod G, each gate its stores in turn)', () => {
  assert.deepEqual(BP.MAPS[22].routes, [{ gate: 'A', exit: 'X' }, { gate: 'B', exit: 'X' }]);
  assert.deepEqual(BP.MAPS[23].routes, [{ gate: 'A', exit: 'X' }, { gate: 'A', exit: 'Y' }]);
  assert.deepEqual(BP.MAPS[25].routes.map((r) => r.gate + r.exit), ['AX', 'AY', 'BY']);
  assert.deepEqual([22, 23, 24, 25].map((m) => BP.newGame(m).paths.map((p) => p.len)), [[27, 18], [17, 16], [29, 15], [19, 19, 11]]);   // combo-balance: Car Bay's left way 19 -> 17 (split paths)
  const turn = (m) => { const s = BP.newGame(m); s.wave = 0; BP.startWave(s); return s.queue.slice(0, 8).map((q) => q.path).join(''); };
  assert.equal(turn(22), '01010101', 'long + short: A, B, A, B');
  assert.equal(turn(23), '01010101', 'a fork: X, Y, X, Y');
  assert.equal(turn(25), '02120212', 'A takes X and Y in turn; B always Y');
  const cross = BP.roadsOf({ nodes: { A: [1, -1], B: [7, -1], J: [4, 3], K: [4, 8], X: [1, 13], Y: [7, 13] }, edges: [['A', 'J', [[1, 3]]], ['B', 'J', [[7, 3]]], ['J', 'K'], ['K', 'X', [[1, 8]]], ['K', 'Y', [[7, 8]]]] });
  assert.deepEqual(cross.routes.map((r) => r.gate + r.exit), ['AX', 'AY', 'BX', 'BY']);
  assert.equal(BP.newGame(1).routes, null, 'old maps: no routes, the old turns');
});
test('bugpath v1.105.0: First = least road left on route maps (a near-store bug on the short road beats a far one)', () => {
  const s = BP.newGame(22); s.gold = 999; s.running = true;
  const t = BP.build(s, 'stamp', 5, 8); assert.ok(t);
  const mk = (id, path, d) => { const b = { id, t: 'ant', hp: 50, max: 50, d, path, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BP.posAt(s.paths[path], d); return b; };
  const far = mk(1, 0, 20), near = mk(2, 1, 13); far.pos = [5.5, 9.5]; near.pos = [5.5, 9.5];   // both in range; far has more d, near less road left
  s.bugs.push(far, near); t.cd = 0; BP.step(s, 0.05);
  assert.ok(near.hp < 50 && far.hp === 50, 'the short-road bug (5 left) before the long-road one (7 left)');
});
test('bugpath v1.105.0: oil squares: a ground bug on one is Oiled 3 s; fire x2; Torch hits the first and bugs near it', () => {
  const s = BP.newGame(21); assert.equal(Object.keys(s.oil).length, 5);
  assert.ok(Object.keys(s.oil).every((k) => s.pathTiles[k]), 'oil only on the road');
  s.running = true;
  const b = { id: 1, t: 'ant', hp: 50, max: 50, d: 0, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [1.5, 0.5] };
  b.d = 3 + 2; b.pos = BP.posAt(s.paths[0], b.d); s.bugs.push(b);   // [1,-1] down 4 to [1,3], then right: d 6 is square 3,3 (oil)
  b.d = 6.0; for (let i = 0; i < 4; i++) BP.step(s, 0.05);
  assert.ok(b.oilT > 2.5, 'oiled on the oil square (' + b.oilT + ')');
  const o = BP.newGame(21); o.running = true;
  const a1 = { id: 1, t: 'ant', hp: 50, max: 50, d: 6, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [3.5, 3.5], oilT: 2 };
  assert.equal(BP.hit(o, a1, 2, 'fire'), 4);
  const g = BP.newGame(21, { kit: ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp'] }); g.gold = 999; g.running = true;
  const tt = BP.build(g, 'torch', 2, 4); const st = BP.runStats(g, tt); assert.equal(st.dmg, 2); assert.equal(st.range, 1.5); assert.equal(st.splash, 0.5);
  const x1 = { id: 5, t: 'ant', hp: 9, max: 9, d: 5, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [2.5, 3.5] };
  const x2 = { id: 6, t: 'ant', hp: 9, max: 9, d: 4.7, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [2.2, 3.5] };
  const x3 = { id: 7, t: 'moth', hp: 9, max: 9, d: 5, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [2.5, 3.5] };
  g.bugs.push(x1, x2, x3); tt.cd = 0; BP.step(g, 0.05);
  assert.ok(x1.hp < 9 && x2.hp < 9 && x3.hp === 9, 'the first ground bug and one near it; never a flyer');
});
test('bugpath v1.105.0: Torch forks: Blowtorch hit 6 one bug; Drip Torch oils; Bellows: Torches near hit x1.5, +0.3 range', () => {
  const s = BP.newGame(21, { kit: ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp'] }); s.gold = 9999;
  const t = BP.build(s, 'torch', 2, 4); BP.upgrade(s, t); BP.upgrade(s, t, 'a');
  assert.equal(BP.stats(t).dmg, 6); assert.equal(BP.stats(t).splash, 0); assert.equal(t.fork, 'a');
  const d = BP.build(s, 'torch', 4, 4); BP.upgrade(s, d); BP.upgrade(s, d, 'b'); assert.equal(BP.stats(d).drip, 1);
  const f = BP.build(s, 'fan', 3, 5); BP.upgrade(s, f); BP.upgrade(s, f, 'b');
  const st = BP.runStats(s, t); assert.equal(st.dmg, 9); assert.equal(st.range, 2.0); assert.ok(st.bel);
  const far = BP.build(s, 'torch', 8, 0); assert.equal(BP.runStats(s, far).dmg, 2, 'out of the Bellows reach');
  s.running = true; const b = { id: 9, t: 'ant', hp: 50, max: 50, d: 7, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [4.5, 3.5] };
  s.bugs.push(b); s.towers.forEach((x) => { x.cd = x === d ? 0 : 99; }); BP.step(s, 0.05);
  assert.ok(b.oilT > 2.5, 'a Drip Torch hit oils');
});
test('bugpath v1.105.0: Fan blows flyers back (bosses half, the 3-push cap), never ground bugs', () => {
  const s = BP.newGame(21, { kit: ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp'] }); s.gold = 999; s.running = true;
  const f = BP.build(s, 'fan', 2, 4);
  const mk = (id, t, d) => { const b = { id, t, hp: 50, max: 50, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BP.posAt(s.paths[0], d); return b; };
  const m = mk(1, 'moth', 6), a = mk(2, 'ant', 5.2), q = mk(3, 'mother', 6.4); s.bugs.push(m, a, q);   // v1.130.0 the Ant off the oil square (3, 3): an Oiled bug slides (Oil + Fan)
  f.cd = 0; const d0 = [m.d, a.d, q.d]; BP.step(s, 0.05);
  assert.ok(Math.abs((d0[0] - m.d) - (0.5 - BP.BUGS.moth.sp * (1 + BP.AURAS.flyMarch.sp) * 0.05)) < 1e-6, 'a moth back 0.5 (v1.130.0: it flies in the Moth Mother\'s Flyer March)');
  assert.ok(Math.abs((d0[2] - q.d) - (0.25 - BP.BUGS.mother.sp * 0.05)) < 1e-6, 'a boss half');
  assert.ok(a.d > d0[1], 'ground bugs walk on');
  for (let i = 0; i < 5; i++) { f.cd = 0; BP.step(s, 0.05); } assert.equal(m.pushed, BP.PUSH_MAX);
});
test('bugpath v1.105.0: Pill Bug curls at half (a shell 3 s, x1.6); Horsefly dashes 1 on (once every 3 s); Rhino charges', () => {
  const s = BP.newGame(21); s.running = true;
  const p = { id: 1, t: 'pill', hp: 7, max: 7, d: 5, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; p.pos = BP.posAt(s.paths[0], 5); s.bugs.push(p);
  BP.hit(s, p, 4, 'point'); assert.equal(p.curlT, 3); assert.equal(BP.hit(s, p, 1, 'point'), 0, 'curled: Pins clink');
  assert.equal(BP.hit(s, p, 1, 'fire'), 1, 'fire gets past'); p.curlT = 0; assert.equal(BP.hit(s, p, 1, 'point'), 1, 'uncurled: Pins hurt'); assert.ok(BP.BUGS.pill.big);
  const h = { id: 2, t: 'hfly', hp: 5, max: 5, d: 5, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; h.pos = BP.posAt(s.paths[0], 5); s.bugs.push(h);
  BP.hit(s, h, 1, 'point'); assert.equal(h.d, 6); BP.hit(s, h, 1, 'point'); assert.equal(h.d, 6, 'not again within 3 s');
  const g = BP.newGame(25);
  g.wave = 19; BP.startWave(g); g.queue = g.queue.filter((q) => q.t === 'rhino'); g.queue[0].at = 0; BP.step(g, 0.05);
  const rh = g.bugs.find((b) => b.t === 'rhino'); assert.ok(rh && rh.chargeCd > 0);
  rh.slowT = 5; rh.slowF = 0.9; rh.chargeCd = 0.01; const d1 = rh.d; BP.step(g, 0.05); BP.step(g, 0.05);
  assert.ok(rh.chargeT > 0 && rh.d - d1 > 0.05 * BP.BUGS.rhino.sp * 2, 'a charge ignores the glue');
});
test('bugpath v1.105.0: the Garage bot (Torch + Fan kit) wins sometimes with a full tree, and Worlds 1-4 keep their kits', () => {
  const sim = require('../tools/bugpath-sim.js');
  let wins = 0; for (let seed = 1; seed <= 6; seed++) wins += sim.run('smart', seed, 21, 'full').won ? 1 : 0;
  assert.ok(wins >= 3, 'full tree wins Oil Stain (' + wins + '/6)');
  assert.deepEqual(sim.KITS[5], ['pin', 'ink', 'lamp', 'stamp']);
});

// ---- v1.106.0 World 6 The Roof (design worlds-5-6 section 3; elites-routes sections 1 and 3)
const rBug = (s, t, d, path, o) => { const b = { id: 900 + d * 10 | 0, t, hp: 50, max: 50, d, path: path || 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; Object.assign(b, o || {}); b.pos = BP.posAt(s.paths[b.path], d); s.bugs.push(b); return b; };
test('bugpath v1.106.0: the Roof: 5 stages, crossroads turns, opens with 10 Garage stars, Rod + Barrel required, tiers on 28-30 (and 13-15, 18-20, 23-25)', () => {
  const W = BP.WORLDS[5]; assert.equal(W.name, 'The Roof'); assert.deepEqual(W.stages, [26, 27, 28, 29, 30]); assert.equal(W.mult, 2.25);
  W.stages.forEach((m) => { const M = BP.MAPS[m]; assert.equal(M.waves.length, m === 30 ? 20 : 12); assert.equal(M.gutter, 12); assert.equal(!!M.tiers, m >= 28, M.name + ' tiers'); });
  // v1.149+ (elites-mid): stages 3-5 of the Kitchen, the Attic and the Garage have tiers too; stages 1-2, the Desk and the Garden none
  const TI = { 13: [8, 1, 0], 14: [8, 1, 0], 15: [8, 1, 0], 18: [7, 2, 0], 19: [7, 2, 0], 20: [7, 2, 0], 23: [6, 2, 1], 24: [11, 2, 1], 25: [6, 2, 1] };
  for (let m = 1; m <= 27; m++) { const T = BP.MAPS[m].tiers; if (TI[m]) assert.deepEqual([T.from, T.per20[0], T.per20[1]], TI[m], 'tiers ' + m); else assert.ok(!T, 'no tiers: ' + m); }
  assert.equal(BP.bossOf(29, 12), 'hornet'); assert.equal(BP.bossOf(30, 20), 'hornet');
  const sv = BP.blankSave(); for (let m = 1; m <= 24; m++) sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 };
  sv.best[21].lives = 1; sv.best[22].lives = 1; sv.best[23].lives = 1; sv.best[24].lives = 12;   // 1+1+1+2 = 5 Garage stars
  assert.equal(BP.worldOpen(sv, 6), false);
  sv.best[25] = { won: true, wave: 20, lives: 20 }; sv.best[24].lives = 20; sv.best[23].lives = 12;   // 1+1+2+3+3 = 10
  assert.equal(BP.worldOpen(sv, 6), true);
  assert.deepEqual(BP.kitOf(BP.ORDER, null, 6).slice(0, 2), ['rod', 'barrel']);
  const g = BP.newGame(28); g.wave = 0; BP.startWave(g);
  assert.equal(g.queue.slice(0, 8).map((q) => g.routes[q.path].gate + g.routes[q.path].exit).join(), 'AX,BX,AY,BY,AX,BX,AY,BY', 'crossroads: A->X, B->X, A->Y, B->Y');
});
test('bugpath v1.106.0: rain and the gutter make bugs Wet 3 s (flyers too); the gutter takes no tower; Striders never Wet', () => {
  const s = BP.newGame(26); s.running = true;
  assert.equal(BP.canBuild(s, 0, 12, null, 'pin'), false, 'the gutter: no tower'); assert.ok(s.wetSq['6,11'] && s.wetSq['6,12'], 'the road by the gutter is wet');
  const a = rBug(s, 'ant', 6.5), m = rBug(s, 'moth', 6.5), st = rBug(s, 'strider', 6.5);   // d 6.5: square 5,3 (rain)
  BP.step(s, 0.05);
  assert.ok(a.wetT > 2.9 && m.wetT > 2.9, 'ground and flyer wet'); assert.ok(!(st.wetT > 0), 'a Strider never');
  const d0 = st.d; BP.step(s, 0.05); assert.ok(Math.abs((st.d - d0) - BP.BUGS.strider.sp * 1.5 * 0.05) < 1e-9, 'a Strider runs x1.5 in the rain');
  assert.equal(BP.hit(s, a, 2, 'spark'), 4); assert.equal(BP.hit(s, a, 2, 'bolt'), 4); assert.equal(BP.hit(s, a, 2, 'fire'), 1);
  const big = rBug(s, 'snail', 2, 0, { wetT: 2 }); assert.equal(BP.hit(s, big, 2, 'bolt'), 4, 'a bolt: no big half');
});
test('bugpath v1.106.0: Crane Fly lands while Wet (ground towers hit it); it is big', () => {
  const s = BP.newGame(26); s.running = true;
  const c = rBug(s, 'crane', 1); assert.ok(BP.flies(c)); c.wetT = 2; assert.ok(!BP.flies(c)); assert.ok(BP.BUGS.crane.big);
  const g = BP.newGame(26, { kit: ['rod', 'barrel', 'pin', 'ink', 'lamp', 'stamp'] }); g.gold = 999; g.running = true;
  const st = BP.build(g, 'stamp', 3, 2); const cf = rBug(g, 'crane', 4.5); cf.pos = [2.5, 3.5];
  st.cd = 0; BP.step(g, 0.05); const h1 = cf.hp; cf.wetT = 3; st.cd = 0; BP.step(g, 0.05);
  assert.equal(h1, 50, 'flying: a Stamp cannot'); assert.ok(cf.hp < 50, 'landed: a Stamp hits it');
});
test('bugpath v1.106.0: Storm Rod jumps to Wet bugs only (Chain Rod: any); Rain Barrel wets round the first bug; Cold Water slows', () => {
  const s = BP.newGame(26, { kit: ['rod', 'barrel', 'pin', 'ink', 'lamp', 'stamp'] }); s.gold = 9999; s.running = true;
  const r = BP.build(s, 'rod', 4, 2);
  const a = rBug(s, 'ant', 5, 0, { wetT: 2 }), b = rBug(s, 'ant', 5.8, 0, { wetT: 2 }), c = rBug(s, 'ant', 5.4, 0);
  r.cd = 0; BP.step(s, 0.05);
  assert.ok(a.hp < 50 && b.hp < 50 && c.hp === 50, 'the dry ant is not jumped to');
  const s2 = BP.newGame(26, { kit: ['rod', 'barrel', 'pin', 'ink', 'lamp', 'stamp'] }); s2.gold = 9999; s2.running = true;
  const r2 = BP.build(s2, 'rod', 4, 2); BP.upgrade(s2, r2); BP.upgrade(s2, r2, 'b');
  const x = rBug(s2, 'ant', 5), y = rBug(s2, 'ant', 5.6); r2.cd = 0; BP.step(s2, 0.05); assert.ok(x.hp < 50 && y.hp < 50, 'Chain Rod: wet or not');
  const s3 = BP.newGame(27, { kit: ['rod', 'barrel', 'pin', 'ink', 'lamp', 'stamp'] }); s3.gold = 9999; s3.running = true;
  const br = BP.build(s3, 'barrel', 1, 2); BP.upgrade(s3, br); BP.upgrade(s3, br, 'b');   // combo-balance: Skylight's road by the wall (split paths)
  const w1 = rBug(s3, 'ant', 2), w2 = rBug(s3, 'moth', 2.4); br.cd = 0; BP.step(s3, 0.05);
  assert.ok(w1.wetT > 4 && w2.wetT > 4, 'ground and flyer Wet 5 s'); assert.ok(w1.slowT > 1.9 && Math.abs(w1.slowF - 0.35) < 1e-9, 'Cold Water 35%');
});
test('bugpath v1.106.0: tiers: counts per 20, seeded spread, x2 / x3 health, x1.5 / x2 gold, Crumbs +0.2 / +0.4, never bosses', () => {
  const s = BP.newGame(30); s.wave = 9; BP.startWave(s);   // wave 10: beetles + the Stag
  const q = s.queue, tiers = q.filter((x) => x.tier).map((x) => x.tier), N = q.filter((x) => !BP.BUGS[x.t].boss).length;
  const plan = BP.tierPlan(30, 10); assert.equal(tiers.filter((t) => t === 2).length, plan[0]); assert.equal(tiers.filter((t) => t === 3).length, plan[1]);
  assert.equal(plan[0] + plan[1], Math.round(N * 8 / 20)); assert.ok(!q.some((x) => x.tier && BP.BUGS[x.t].boss), 'no boss tier');
  const s2 = BP.newGame(30); s2.wave = 9; BP.startWave(s2); assert.deepEqual(s2.queue.map((x) => x.tier || 0), q.map((x) => x.tier || 0), 'the same every play');
  assert.deepEqual(BP.tierPlan(28, 5), [0, 0], 'from wave 6');
  const g = BP.newGame(28); g.running = true; g.wave = 6; const gold0 = g.gold;
  BP.addBug(g, 'ant', 2, 1, 0, 2); BP.addBug(g, 'ant', 2, 1, 0, 3); BP.addBug(g, 'snail', 0.5, 1, 0);   // the Snail keeps the wave going
  const [e, l] = g.bugs; assert.equal(e.max, BP.BUGS.ant.hp * 2); assert.equal(l.max, BP.BUGS.ant.hp * 3);
  e.hp = 0; l.hp = 0; BP.step(g, 0.05);
  assert.equal(g.gold - gold0, Math.round(BP.BUGS.ant.gold * 1.5) + BP.BUGS.ant.gold * 2); assert.ok(Math.abs(g.tierCr - 0.6) < 1e-9);
});
test('bugpath v1.106.0: a Leader aura: +10% speed within 1.5, no stacking, not the Leader itself, not bosses', () => {
  const s = BP.newGame(28); s.running = true;
  BP.addBug(s, 'ant', 3, 1, 0, 3); BP.addBug(s, 'ant', 3.5, 1, 0, 3); BP.addBug(s, 'ant', 3.2, 1, 0); BP.addBug(s, 'ant', 9, 1, 0); BP.addBug(s, 'queen', 15, 1, 0);   // v1.130.0 the Queen far off (her March would beat the Leader's +10%)
  const [L1, L2, near, far, boss] = s.bugs, d = s.bugs.map((b) => b.d); BP.step(s, 0.05);
  const v = (b, i) => (b.d - d[i]) / 0.05;
  assert.ok(Math.abs(v(near, 2) - BP.BUGS.ant.sp * 1.1) < 1e-9, 'near: +10% once (2 Leaders near, no stacking)');
  assert.ok(Math.abs(v(far, 3) - BP.BUGS.ant.sp) < 1e-9, 'far: no aura'); assert.ok(Math.abs(v(boss, 4) - BP.BUGS.queen.sp) < 1e-9, 'a boss: no aura');
  assert.ok(Math.abs(v(L1, 0) - BP.BUGS.ant.sp * 1.1) < 1e-9, 'a Leader near another Leader does feel it');
});
test('bugpath v1.106.0: target modes: First / Strongest / Leader on the aimed towers; save slot 9 round trip; old saves are First', () => {
  assert.deepEqual(Object.keys(BP.AIMED).sort(), ['flytrap', 'lamp', 'pin', 'rod', 'sniper', 'stamp', 'tack', 'torch']);
  const s = BP.newGame(28, { kit: ['rod', 'barrel', 'pin', 'ink', 'lamp', 'stamp'] }); s.gold = 9999; s.running = true;
  const st = BP.build(s, 'stamp', 3, 6);
  const strong = rBug(s, 'ant', 9, 0, { hp: 40 }), first = rBug(s, 'ant', 10, 0, { hp: 5 }), lead = rBug(s, 'ant', 9.5, 0, { hp: 10, tier: 3 });
  [strong, first, lead].forEach((b) => { b.pos = [3.5, 4.5]; });
  const fire = (aim) => { BP.setAim(st, aim); const h = [strong.hp, first.hp, lead.hp]; st.cd = 0; s.towers.forEach((t) => { if (t !== st) t.cd = 99; }); BP.step(s, 0.05); [strong, first, lead].forEach((b) => { b.pos = [3.5, 4.5]; }); return [h[0] - strong.hp, h[1] - first.hp, h[2] - lead.hp].map((x) => x > 0 ? 1 : 0).join(''); };
  assert.equal(fire('f'), '010', 'First: least road left'); assert.equal(fire('s'), '100', 'Strongest'); assert.equal(fire('l'), '001', 'Leader');
  assert.equal(BP.setAim(BP.build(s, 'barrel', 5, 4), 's'), false, 'a Barrel has no mode');
  BP.setAim(st, 's'); const sn = BP.snap(s); const row = sn.towers.find((a) => a[0] === 'stamp');
  assert.deepEqual(row.slice(6), [-1, null, 's'], 'slots 7 / 8 padded, slot 9 the mode');
  const back = BP.restore(JSON.parse(JSON.stringify(sn))); assert.equal(back.towers.find((t) => t.k === 'stamp').aim, 's');
  const old = BP.restore({ map: 1, wave: 0, lives: 20, gold: 100, towers: [['pin', 2, 2, 2, 165, 0, -1, 'a'], ['stamp', 4, 4, 0, 120, 0]] });
  assert.ok(old.towers.every((t) => !t.aim) && old.towers[0].fork === 'a', 'old saves: First, forks kept');
  const nul = BP.restore({ map: 1, wave: 0, lives: 20, gold: 100, towers: [['pin', 2, 2, 2, 165, 0, -1, null, 'l']] });
  assert.equal(nul.towers.length, 1, 'a null slot 8 does not drop the tower'); assert.equal(nul.towers[0].fork, BP.FORK_TODAY.pin); assert.equal(nul.towers[0].aim, 'l');
});
test('bugpath v1.106.0: Hornet Queen calls 2 Wasps every 8 s (8 at most); tier Crumbs count in crumbsOf', () => {
  const s = BP.newGame(30); s.running = true; BP.addBug(s, 'hornet', 2, 1, 0); const h = s.bugs[0]; h.hp = 1e9; h.max = 1e9;
  for (let i = 0; i < 20 * 60; i++) { h.d = 2; BP.step(s, 0.05); }
  assert.equal(s.bugs.filter((b) => b.t === 'wasp').length + 0 <= 8 && h.called, 8);
  const c = BP.newGame(28); c.wave = 3; c.over = true; c.tierCr = 1.0; assert.equal(BP.crumbsOf(c), Math.round((2 + 1) * 2.25), '2 waves held + 1 tier Crumb, x2.25');
});
test('bugpath v1.106.0: the Roof bot (Rod + Barrel kit) wins some full-tree runs on Gutter Run', () => {
  const sim = require('../tools/bugpath-sim.js');
  let wins = 0; for (let seed = 1; seed <= 6; seed++) wins += sim.run('smart', seed, 26, 'full').won ? 1 : 0;
  assert.ok(wins >= 2, 'full tree wins (' + wins + '/6)'); assert.deepEqual(sim.KITS[6], ['pin', 'ink', 'lamp', 'stamp']);
});
test('bugpath v1.107.0: every tower fires at its stated rate (shots in 60 s = 60 / rate, the 0.05 s step adds no wait)', () => {
  // One tower, one bug that never dies or moves (reset each step), 1200 steps of 0.05 s; every level and side.
  const sides = [[0], [1], [2, 'a'], [2, 'b']];
  let checked = 0;
  for (const k of BP.ORDER) for (const [lvl, side] of sides) {
    if (!BP.TOWERS[k].rate || BP.TOWERS[k].kind === 'chomp' || BP.TOWERS[k].kind === 'squad') continue;   // v1.128.0 a cube, a candle, a pot: no shot; a Flytrap, a Factory (soldiers): their own tests
    const s = forkGame(null, BP.TOWERS[k].rooms ? 21 : 1), path = s.paths[0];   // v1.124.0 the Sniper: a Garage stage
    let t = null, d0 = 0;
    for (let c = 0; c < s.cols && !t; c++) for (let r = 0; r < s.rows && !t; r++) {
      if (!BP.canBuild(s, c, r, null, k)) continue;
      const tp = [c + 0.5, r + 0.5], rg = BP.TOWERS[k].range - 0.05;
      let best = null; for (let d = 0; d < path.len; d += 0.05) { const dd = BP.dist(BP.posAt(path, d), tp); if (dd <= rg && (!best || dd < best[1])) best = [d, dd]; }
      if (!best) continue;
      t = BP.build(s, k, c, r); d0 = best[0];
    }
    assert.ok(t, k + ': a square in reach of the road');
    if (lvl >= 1) BP.upgrade(s, t); if (lvl >= 2) assert.ok(BP.upgrade(s, t, side));
    const st = BP.runStats(s, t);
    if (!st.rate || (st.kind === 'blow' && !st.push) || st.kind === 'chomp') continue;   // the Mirror and the Bellows never shoot (a Flytrap eats its bug: its own test)
    const b = put(s, st.kind === 'blow' ? 'moth' : 'ant', d0);
    for (let i = 0; i < 1200; i++) {
      b.hp = b.max = 1e6; b.d = d0; b.pos = BP.posAt(path, d0); b.pushed = 0; b.stunT = 0; b.slowT = 0;
      BP.step(s, 0.05);
    }
    const want = 60 / st.rate;
    assert.ok(Math.abs(t.n - want) <= 1, `${k} ${lvl}${side || ''} every ${st.rate} s: ${t.n} shots in 60 s, want ${want.toFixed(1)}`);
    checked++;
  }
  assert.ok(checked >= 50, 'checked ' + checked);
});
test('bugpath v1.107.0: the Pin sides (the user\'s numbers): Big Needle 10 every 2.0 s, Triple Shot 3 x 1 every 0.625 s (v1.155.0, was 0.5; v1.138.1 was 3 x 2)', () => {
  assert.equal(BP.NEEDLE_RATE, 2.0);
  const s = forkGame(); assert.equal(BP.stats(maxed(s, 'pin', 2, 2, 'a')).rate, 2.0);
  const u = maxed(s, 'pin', 4, 2, 'b'), st = BP.stats(u); assert.equal(st.rate, 0.625); assert.equal(st.shots, 3); assert.equal(st.dmg, 1);
  assert.equal(BP.words.upLine('pin', 2, 'b'), '3 {bug} at once \u00b7 +0.5 {ring} \u00b7 every 0.63 s {clock}', 'v1.138.1: no +1 {fist} line on Triple Shot');
});

// v1.116.0 the next-wave list (design bug-path-2/next-wave option A): waveList = the next wave's queue by kind
test('bugpath v1.116.0: waveList is the queue startWave makes: kinds, counts, Elites, Leaders, flyers, boss last, gates', () => {
  for (const m of BP.MAP_IDS) {
    const W = BP.MAPS[m].waves.length;
    for (let w = 1; w <= W; w++) {
      const s = BP.newGame(m); s.wave = w - 1;
      const L = BP.waveList(s), want = {};
      const fx = BP.themeAt(s, w, 'fly') ? 1.3 : 1;   // combo-balance: a Flyers theme part, flyer groups x1.3
      const G = BP.MAPS[m].waves[w - 1]; G.forEach((g, i) => { want[g[0]] = (want[g[0]] || 0) + (BP.BUGS[g[0]].fly && !BP.BUGS[g[0]].boss ? Math.round(g[1] * fx) : g[1]); if (!BP.BUGS[g[0]].boss && G[i + 1] && BP.BUGS[G[i + 1][0]].boss) BP.ridesOf(m).forEach((k) => { want[k] = (want[k] || 0) + BP.RIDE_N; }); });   // v1.149.0 + the trouble bugs riding with a boss
      assert.equal(L.w, w); assert.equal(L.live, false);
      const got = {}; L.rows.forEach((r) => { got[r.k] = (got[r.k] || 0) + r.n; });   // v1.126.0 hidden ones are a row of their own
      assert.deepEqual(got, want, m + ':' + w + ' counts');
      const tp = BP.tierPlan(m, w);
      if (!(BP.THEMES[m] || []).some((P) => P.el && w >= P.el)) assert.deepEqual([L.rows.reduce((a, r) => a + r.e, 0), L.rows.reduce((a, r) => a + r.l, 0)], tp, m + ':' + w + ' tiers');   // (a theme's own Elites come on top: checked against the queue below)
      const bi = L.rows.findIndex((r) => r.boss); if (bi >= 0) assert.ok(L.rows.slice(bi).every((r) => r.boss), m + ':' + w + ' boss last');
      L.rows.forEach((r) => { assert.equal(r.fly, !!BP.BUGS[r.k].fly); assert.equal(r.boss, !!BP.BUGS[r.k].boss); if (r.boss) assert.equal(r.e + r.l, 0); });
      // the same queue the wave gets, per kind and tier
      const t = BP.newGame(m); t.wave = w - 1; BP.startWave(t);
      const kq = (q) => q.t + (q.hid ? ':h' : '') + (q.col ? ':' + q.col : '') + (q.sh ? ':s' : '');
      const per = {}; t.queue.forEach((q) => { const r = per[kq(q)] = per[kq(q)] || [0, 0, 0]; r[0]++; if (q.tier === 2) r[1]++; if (q.tier === 3) r[2]++; });
      assert.deepEqual(Object.fromEntries(L.rows.map((r) => [r.k + (r.hid && !BP.BUGS[r.k].hide ? ':h' : '') + (r.col ? ':' + r.col : '') + (r.sh ? ':s' : ''), [r.n, r.e, r.l]])), per, m + ':' + w + ' = startWave queue (hidden rows apart)');
      const gates = t.routes ? [...new Set(t.queue.map((q) => t.routes[q.path].gate))] : [];   // v1.130.0: a boss and its escort take one road
      if (gates.length > 1 || (BP.MAPS[m].swap && gates.length)) {
        assert.deepEqual(L.gates.map((g) => g.g), gates.slice().sort(), m + ':' + w + ' gates');
        assert.equal(L.gates.reduce((a, g) => a + g.n, 0), L.n);
        gates.forEach((g) => assert.equal(L.gates.find((x) => x.g === g).n, t.queue.filter((q) => t.routes[q.path].gate === g).length));
      } else assert.deepEqual(L.gates, [], m + ': one gate, no gate line');
    }
  }
  // Slate Cross wave 11: the design's example
  const s = BP.newGame(28); s.wave = 10;
  const L = BP.waveList(s);
  assert.deepEqual(L.gates, [{ g: 'A', n: 15 }, { g: 'B', n: 14 }], 'v1.149.0: + 5 Bombardiers');
  // combo-balance: Slate Cross is a Yellow theme stage (1 in 2 plain bugs yellow from wave 4): yellow ones are rows of their own, in their pack
  assert.deepEqual(L.rows.map((r) => r.k + r.n + (r.fly ? 'f' : '') + (r.hid ? 'h' : '') + (r.col || '')), ['snail2', 'crane3fh', 'crane5f', 'snail3y', 'wasp6f', 'bomb1h', 'bomb4', 'wasp2fy', 'wasp3fhy'], 'v1.139.0 a pack (Snails + Crane Flies) sits together; v1.126.0: the hidden ones (every 8th, every 2nd Elite or Leader) are rows of their own');
});
test('bugpath v1.116.0: during a wave the list counts what is still to come, and drops a kind once all have come', () => {
  const s = BP.newGame(1); s.wave = 11;   // (review fix 10: Switchback's Queen Ant is wave 12) s.lives = 999;
  const before = BP.waveList(s);
  assert.deepEqual(before.rows.map((r) => r.k + r.n), ['ant10', 'queen1'], 'wave 12: 10 Ants, the Queen Ant last');
  BP.startWave(s);
  let L = BP.waveList(s); assert.equal(L.live, true); assert.equal(L.w, 12); assert.equal(L.n, 11);
  let seen = [L.n], guard = 0;
  while (s.queue.length && guard++ < 20000) { BP.step(s, 0.05); const n = BP.waveList(s).n; if (n !== seen[seen.length - 1]) seen.push(n); }
  assert.deepEqual(seen, [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0], 'one at a time');
  L = BP.waveList(s); assert.deepEqual(L.rows, []);
  const t = BP.newGame(1); t.wave = 11; BP.startWave(t);
  BP.step(t, 0.05);   // v1.130.0: the Queen Ant goes out first, her Ants behind
  assert.deepEqual(BP.waveList(t).rows.map((r) => r.k), ['ant'], 'the Queen row drops off');
  const z = BP.newGame(1); z.wave = 12; assert.deepEqual(BP.waveList(z).rows, [], 'no next wave after the last');
});

// v1.120.0 the tower menus (design bug-path-2/tower-menu): ui/place.js. On every square of every stage, at the
// 390 and 320 board sizes, the popover (its biggest size, BUDGET) gets a spot fully on the board that covers neither
// the tower square nor the next-wave list (its biggest box, 4 rows: 75 x 144 px measured, 80 x 150 here), with the
// arrow on the tower. The build ring puts 6 round buttons (48 px) on the board, off the square and the list.
test('bugpath v1.120.0: tower popover and build ring spots on every square, 390 and 320', () => {
  const PL = require('../games/bugpath/ui/place.js');
  const TILE = { 390: { 7: 51, 9: 40 }, 320: { 7: 40, 9: 33 } };   // ui/board.js fit() on 390 x 844 and 320 x 568
  const over = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
  const bad = [], sides = {};
  for (const W of [390, 320]) for (const m of BP.MAP_IDS) {
    const s = BP.newGame(m), z = TILE[W][s.cols], board = { w: s.cols * z, h: s.rows * z };
    const B = board.w < 330 ? PL.BUDGET.narrow : PL.BUDGET.wide;
    assert.equal(board.w < 330, W === 320, W + ': the narrow card at 320 only');
    const ends = [];
    s.paths.forEach((p) => [0, p.len].forEach((d) => { const q = BP.posAt(p, d); ends.push([Math.max(0, Math.min(s.cols - 1, Math.floor(q[0]))), Math.max(0, Math.min(s.rows - 1, Math.floor(q[1])))]); }));
    const lw = 80, lh = 150, sp = PL.listSpot(s.cols, s.rows, ends, lw / z + 0.15, lh / z + 0.15);
    const L = { x: sp[0] === 'l' ? 4 : board.w - 4 - lw, y: sp[1] === 'b' ? board.h - 4 - lh : sp[1] === 't' ? 4 : Math.round((board.h - lh) / 2), w: lw, h: lh };
    for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) {
      const tw = { x: c * z, y: r * z, w: z, h: z }, p = PL.cardSpot(board, tw, B.w, B.h, [L]), card = { x: p.x, y: p.y, w: B.w, h: B.h };
      sides[p.side] = (sides[p.side] || 0) + 1;
      const tip = { x: p.x + p.ax, y: p.y + p.ay };
      const ok = p.ok && card.x >= 0 && card.y >= 0 && card.x + card.w <= board.w && card.y + card.h <= board.h && !over(card, tw) && !over(card, L) &&
        (p.side === 'above' || p.side === 'below' ? tip.x >= tw.x && tip.x <= tw.x + z : tip.y >= tw.y && tip.y <= tw.y + z);
      if (!ok) bad.push(`card ${W} map ${m} (${c},${r}) ${p.side}`);
      const ring = PL.ringSlots(board, tw, 6, [L]);
      const rok = ring.length === 6 && ring.every((b) => b.x - 24 >= 0 && b.y - 24 >= 0 && b.x + 24 <= board.w && b.y + 24 <= board.h && Math.hypot(b.x - Math.max(L.x, Math.min(L.x + L.w, b.x)), b.y - Math.max(L.y, Math.min(L.y + L.h, b.y))) >= 24 && Math.hypot(b.x - tw.x - z / 2, b.y - tw.y - z / 2) >= z / 2 + 24) &&
        ring.every((b, i) => ring.every((o, j) => i === j || Math.hypot(b.x - o.x, b.y - o.y) >= 50));
      if (!rok) bad.push(`ring ${W} map ${m} (${c},${r}) ${ring.length}`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], bad.length + ' squares with no spot');
  assert.ok(['above', 'below', 'right', 'left'].every((k) => sides[k] > 0), 'each side is used: ' + JSON.stringify(sides));
  // the rule order: a middle tower with room above opens above; a top-row tower opens below; a ring in the open
  // goes all the way round, in a corner it is a fan on the open side
  const b0 = { w: 357, h: 561 }, mid = { x: 153, y: 255, w: 51, h: 51 };
  assert.equal(PL.cardSpot(b0, mid, 236, 200, []).side, 'above');
  assert.equal(PL.cardSpot(b0, { x: 153, y: 0, w: 51, h: 51 }, 236, 200, []).side, 'below');
  const full = PL.ringSlots(b0, mid, 6, []), fan = PL.ringSlots(b0, { x: 0, y: 0, w: 51, h: 51 }, 6, []);
  assert.ok(full.every((p) => Math.abs(Math.hypot(p.x - 178.5, p.y - 280.5) - 66) < 0.01), 'the open middle: one row round it');
  assert.ok(fan.every((p) => p.x > 25 && p.y > 25) && fan.some((p) => Math.hypot(p.x - 25.5, p.y - 25.5) > 100), 'a corner: a fan of 2 rows on the open side');
});

// ---- v1.123.0 star Crumbs and the Slingshot (design bug-path-2/stars-air)
test('bugpath v1.123.0: each new star pays 5 x the world once; old saves get a one-time back pay', () => {
  assert.equal(BP.STAR_CR, 5);
  assert.deepEqual([1, 6, 11, 16, 21, 26].map((m) => BP.starCr(m, 3)), [15, 19, 23, 26, 30, 34], 'a 3-star stage, each world (the design table)');
  const sv = BP.blankSave(); sv.best[8] = { won: true, wave: 12, lives: 5 };   // 1 star
  const s = BP.newGame(8); s.won = true; s.over = true; s.wave = 12; s.lives = 20;
  assert.equal(BP.newStars(sv, s), 2, 'best 1 star, now 3: 2 new');
  const p = BP.payStars(sv, s); assert.deepEqual(p, { n: 2, crumbs: 13 }); assert.equal(sv.crumbs, 13);
  assert.deepEqual(BP.payStars(sv, s), { n: 0, crumbs: 0 }, 'a run pays its stars once');
  BP.noteBest(sv, s);
  const s2 = BP.newGame(8); s2.won = true; s2.over = true; s2.wave = 12; s2.lives = 20;
  assert.equal(BP.newStars(sv, s2), 0, 'a replay with the same stars: nothing');
  const lost = BP.newGame(9); lost.over = true; lost.wave = 6;
  assert.equal(BP.newStars(sv, lost), 0, 'a loss has no stars');
  assert.ok(BP.payStars(sv, s2).crumbs === 0 && BP.crumbsOf(s2) === Math.round(22 * 1.25), 'the star bonus is not inside crumbsOf');
  // back pay: Desk 15, Garden 12, Kitchen 7 = 75 + 75 + 53
  const old = BP.blankSave(); old.crumbs = 10;
  [1, 2, 3, 4, 5].forEach((m) => { old.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  [6, 7, 8, 9].forEach((m) => { old.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  [11, 12, 13].forEach((m) => { old.best[m] = { won: true, wave: 12, lives: 12 }; }); old.best[14] = { won: true, wave: 12, lives: 3 };
  const rd = BP.readSave(JSON.stringify(old));
  assert.equal(rd.starBack, undefined, 'an old save has no flag');
  assert.deepEqual(BP.starBackPay(rd), { crumbs: 203, stars: 34 }); assert.equal(rd.crumbs, 213); assert.equal(rd.starBack, 1);
  assert.equal(BP.starBackPay(rd), null, 'once');
  assert.equal(BP.readSave(JSON.stringify(rd)).starBack, 1, 'the flag is kept');
  const fresh = BP.readSave(null); assert.deepEqual(BP.starBackPay(fresh), { crumbs: 0, stars: 0 }); assert.equal(fresh.starBack, 1);
  const g = BP.blankSave(); [6, 7, 8].forEach((m) => { g.best[m] = { won: true, wave: 12, lives: 20 }; }); g.best[9] = { won: true, wave: 12, lives: 12 }; g.best[10] = { won: true, wave: 20, lives: 4 };
  assert.equal(BP.worldStarCrLeft(g, BP.WORLDS[1]), 19, 'Garden 12/15: +19 crumbs left');
});
function slingAt(s, b, lvl, fork, mods) {
  if (mods) s.mods = mods;   // tree boxes: the run's mods (the tower shares them)
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BP.canBuild(s, c, r) && BP.dist([c + 0.5, r + 0.5], b.pos) < 1.6) {
    const t = { k: 'sling', c, r, lvl: lvl || 0, cd: 0, spent: 70, id: 50, mods: mods || s.mods, n: 0 }; if (fork) t.fork = fork; s.towers.push(t); return t;
  }
  throw new Error('no square');
}
test('bugpath v1.123.0: the Slingshot: flyers first with a splash, 1 on ground bugs, shells do not block it, Net Shot grounds a flyer', () => {
  assert.equal(BP.TOWER_WORLD.sling, 2); assert.equal(BP.ORDER.indexOf('sling'), BP.ORDER.indexOf('sprinkler') + 1);
  const T = BP.TOWERS.sling; assert.deepEqual([T.cost, T.range, T.rate, T.dmg, T.gnd, T.splash], [70, 2.5, 1.2, 4, 1, 1.2]);   // v1.155.0 (anti-air): hit 4 (was 3), splash 1.2 (was 0.5)
  assert.deepEqual([BP.FORKS.sling.a.name, BP.FORKS.sling.b.name], ['Pebble Burst', 'Net Shot']);
  // flyers first: a moth behind a beetle still takes the pebble; a second moth within 1.2 takes it too
  const { s, b } = withBug('beetle', 3); b.hp = b.max = 50;
  const m1 = Object.assign({}, b, { id: 98, t: 'moth', hp: 30, max: 30, d: 2.8 }); m1.pos = BP.posAt(s.paths[0], 2.8);
  const m2 = Object.assign({}, m1, { id: 97, d: 2.5 }); m2.pos = BP.posAt(s.paths[0], 2.5);
  const far = Object.assign({}, m1, { id: 96, d: 1.4 }); far.pos = BP.posAt(s.paths[0], 1.4);
  s.bugs.push(m1, m2, far); s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
  const t = slingAt(s, b);
  BP.step(s, 0.05);
  assert.equal(b.hp, 50, 'the beetle waits: flyers first');
  assert.equal(m1.hp, 26, 'the first moth: 4'); assert.equal(m2.hp, 26, 'a moth within 1.2: 4 too'); assert.equal(far.hp, 30, 'a moth 1.4 away: none');
  // ground only: 1, through a shell; Flat Stone: the full hit
  const g = withBug('beetle', 3); g.b.hp = g.b.max = 50; g.s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; slingAt(g.s, g.b);
  BP.step(g.s, 0.05); assert.equal(g.b.hp, 49, 'a beetle: hit 1, its shell does not block it');
  const f = withBug('beetle', 3); f.b.hp = f.b.max = 50; f.s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; slingAt(f.s, f.b, 0, null, { slGround: 1 });
  BP.step(f.s, 0.05); assert.equal(f.b.hp, 46, 'Flat Stone: 4 on the ground');
  // Net Shot: the flyer walks for 1.5 s (bosses 0.75), so ground towers and Glue can reach it
  const n = withBug('moth', 3); n.b.hp = n.b.max = 30; n.s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; slingAt(n.s, n.b, 2, 'b');
  BP.step(n.s, 0.05); assert.equal(n.b.hp, 25, 'Net Shot: hit 5'); assert.ok(Math.abs(n.b.netT - 1.5) < 1e-9 && !BP.flies(n.b), 'netted: it walks');
  stepN(n.s, 31); assert.ok(BP.flies(n.b), 'after 1.5 s it flies again');
  const nb = withBug('mother', 3); nb.s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; slingAt(nb.s, nb.b, 2, 'b', { slNet: 0.5 });
  BP.step(nb.s, 0.05); assert.ok(Math.abs(nb.b.netT - 1.0) < 1e-9, 'a boss: half of 1.5 + Long Net 0.5');
  // Pebble Burst: splash 1.0 (Wide Burst 1.2), hit 4; Sky Hunter +1 on flyers
  assert.equal(BP.stats({ k: 'sling', lvl: 2, fork: 'a', mods: { slSplash: 0.2 } }).splash, 1.9);   // v1.155.0 Pebble Burst 1.7 + Wide Burst
  assert.equal(BP.stats({ k: 'sling', lvl: 1, mods: { slSplash: 0.2 } }).splash, 1.2, 'Wide Burst: not the base splash');
  assert.equal(BP.stats({ k: 'sling', lvl: 2, fork: 'b', mods: { slSplash: 0.2 } }).splash, 0, 'Wide Burst: Pebble Burst only');
  assert.equal(BP.stats({ k: 'sling', lvl: 1, mods: { slRange: 0.3 } }).range, 3.1);
  const k = withBug('moth', 3); k.b.hp = k.b.max = 30; k.s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; slingAt(k.s, k.b, 1, null, { slAir: 1 });
  BP.step(k.s, 0.05); assert.equal(k.b.hp, 24, 'Strong Band 5 + Sky Hunter 1');
  assert.equal(BP.costOf({ mods: { slCost: 10 } }, 'sling'), 60, 'Cheap Sling');
  assert.equal(t.n, 1);
});

// ---- v1.124.0 the Sniper, water squares, the Bottle Cap, the Sprinkler wets flyers (design bug-path-2/sniper-env)
function onSq(s, f) { for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (f(c, r)) return [c, r]; return null; }
function addBug(s, k, d, hp) { const b = { id: 60 + Math.round(d * 10), t: k, hp, max: hp, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BP.posAt(s.paths[0], d); s.bugs.push(b); return b; }
function liveGame(m) { const s = BP.newGame(m, { kit: BP.ORDER }); s.gold = 9999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; return s; }
test('bugpath v1.124.0: the Sniper: flyers too (v1.145.1), whole map, Strongest first, one a map, Garage and Roof only', () => {
  const T = BP.TOWERS.sniper, F = BP.FORKS.sniper;
  assert.deepEqual([T.cost, T.rate, T.dmg, T.ups[0].dmg, F.a.dmg, F.a.line, F.b.dmg, F.b.markX, F.b.markS], [150, 6, 10, 15, 12, 0.35, 20, 0.25, 3], 'v1.145.1: every 6 s (was 5)');
  assert.equal(BP.TOWER_WORLD.sniper, 5); assert.ok(T.range >= 50 && T.air, 'v1.145.1: it hits flyers');
  for (const m of [1, 6, 11, 16]) { const g = BP.newGame(m, { kit: BP.ORDER }); assert.equal(onSq(g, (c, r) => BP.canBuild(g, c, r, null, 'sniper')), null, BP.MAPS[m].name + ': no Sniper square'); }
  const s = liveGame(26), sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'sniper')), t = BP.build(s, 'sniper', sq[0], sq[1]);
  assert.equal(t.aim, 's', 'starts on Strongest');
  assert.equal(onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'sniper')), null, 'one a map');
  const weak = addBug(s, 'ant', 6, 30), strong = addBug(s, 'beetle', 1, 60), fly = addBug(s, 'moth', 3, 55);
  BP.step(s, 0.05);
  assert.equal(strong.hp, 50, 'Strongest: the 60 beetle; a shell does not stop it'); assert.equal(weak.hp, 30); assert.equal(fly.hp, 55);
  t.cd = 0; BP.step(s, 0.05); assert.equal(fly.hp, 45, 'v1.145.1: then the 55 flyer, now the strongest');
  BP.setAim(t, 'f'); t.cd = 0; BP.step(s, 0.05); assert.equal(weak.hp, 20, 'First: the bug furthest on');
  const m2 = liveGame(26), t2 = BP.build(m2, 'sniper', sq[0], sq[1]); BP.upgrade(m2, t2); BP.upgrade(m2, t2, 'b');
  const B = addBug(m2, 'beetle', 4, 100);
  BP.step(m2, 0.05); assert.ok(Math.abs(B.hp - 80) < 1e-9 && Math.abs(B.snMarkT - 3) < 1e-9, 'Marker: hit 20, marked 3 s');
  BP.hit(m2, B, 8, 'crush'); assert.ok(Math.abs(B.hp - (80 - 8 * 1.25 * 1.5)) < 1e-6, 'a marked bug takes +25% (x the Stamp 1.5 on big)');
  const p = liveGame(26), t3 = BP.build(p, 'sniper', sq[0], sq[1]); BP.upgrade(p, t3); BP.upgrade(p, t3, 'a');
  const a1 = addBug(p, 'ant', 4, 100), a2 = addBug(p, 'ant', 4.05, 50); BP.setAim(t3, 's');
  BP.step(p, 0.05); assert.ok(a1.hp === 88 && a2.hp === 38, 'Pierce Shot: 12 to the target and a bug on its line');
  assert.equal(BP.runStats(Object.assign({}, m2, { mods: { snFast: 0.5 } }), t2).rate, 5.5, 'Quick Bolt (6 - 0.5)');
  assert.equal(BP.costOf({ mods: { snCost: 20 } }, 'sniper'), 130, 'Cheap Sniper');
});
// v1.145.1 (it_3688f9f0, user report "Garage 5.1, Sniper doesn't seem to hit the last boss"): Oil Stain (Garage stage 1)
// ends with the Moth Mother and Horseflies, all flyers; the Sniper was ground only, so it never fired that wave.
// User ruling: the Sniper hits flyers too, every 6 s. Each upgrade side and aim mode hits her.
test('bugpath v1.145.1: the Sniper hits the Oil Stain wave 12 Moth Mother (flyers), each side and aim mode', () => {
  for (const side of [null, 'a', 'b']) for (const aim of ['s', 'f', 'l']) {
    const s = BP.newGame(21, { kit: BP.ORDER }); s.gold = 99999; s.lives = 9999; s.wave = 11;
    const sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'sniper')), t = BP.build(s, 'sniper', sq[0], sq[1]);
    if (side) { BP.upgrade(s, t); BP.upgrade(s, t, side); }
    BP.setAim(t, aim); BP.startWave(s);
    let boss = null, hitHer = 0, shots = 0;
    for (let i = 0; i < 20000 && (s.running || s.queue.length); i++) {
      const n0 = t.n; BP.step(s, 0.05);
      boss = boss || s.bugs.find((b) => b.t === 'mother');
      if (boss && t.n > n0) shots++;
      if (boss && boss.hp < boss.max) hitHer = 1;
    }
    assert.ok(boss && BP.BUGS.mother.fly, 'her wave has the Moth Mother, a flyer');
    assert.ok(shots > 0 && t.n > 0, `side ${side} aim ${aim}: the Sniper fires in an all-flyer wave (${t.n} shots)`);
    if (aim !== 'f') assert.ok(hitHer, `side ${side} aim ${aim}: the Sniper hurts the Moth Mother`);
  }
  // the hit table and kit aid count it: Flyers 1, no 'ground only' note; Oil Stain's Flyers chip is answered by a Sniper alone
  assert.equal(BP.HITS.sniper.fly, 1); assert.equal(BP.HITS.sniper.notes.fly, undefined);
  const fl = BP.kitAid(null, 21, ['torch', 'sniper'], 0).find((c) => c.k === 'fly');
  assert.ok(fl.n > 0 && fl.who.join() === 'sniper' && fl.st === 'ok', 'kit aid: the Sniper answers Flyers');
});
// v1.145.1 (user report: "the bug is damaged, then the Ink animation flies out"): a thrown shot hits when it lands.
// For each thrown tower: its 'fly' event comes first, nothing is hit while it flies, and the hit lands with its
// landing event in the step its flight time runs out (FLY_T s at most). The Sniper, Torch and Storm Rod stay instant.
test('bugpath v1.145.1: Ink Pot, Pin, Tack, Slingshot, Pepper: the hit comes when the shot lands, never before', () => {
  for (const [k, bug, hit] of [['ink', 'ant', 'blast'], ['pin', 'ant', 'point'], ['tack', 'ant', 'point'], ['sling', 'moth', 'pebble'], ['pepper', 'ant', 'cloud']]) {
    const s = liveGame(21); s.instant = 0;
    const b = addBug(s, bug, 4, 999); b.stunT = 99;
    const sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, k) && BP.dist([c + 0.5, r + 0.5], b.pos) <= BP.stats({ k, lvl: 0 }).range - 0.1 && BP.dist([c + 0.5, r + 0.5], b.pos) >= Math.min(1, BP.stats({ k, lvl: 0 }).range * 0.6));
    assert.ok(sq, k + ': a square in range'); BP.build(s, k, sq[0], sq[1]);
    BP.step(s, 0.05);
    const fly = s.fx.find((f) => f.k === 'fly'); assert.ok(fly && fly.id === b.id && fly.t > 0.05 && fly.t <= BP.FLY_T, `${k}: thrown, flight ${fly && fly.t}`);
    const ft = fly.t; let t = 0, landT = null;
    while (t < 1) {
      const hp0 = b.hp, c0 = (s.clouds || []).length; BP.step(s, 0.05); t += 0.05;
      const landed = s.fx.some((f) => f.land && f.k === hit);
      if (b.hp < hp0 || (s.clouds || []).length > c0) { landT = t; assert.ok(landed, `${k}: the hit comes with its landing event`); break; }
      assert.ok(!landed, `${k}: no landing before the hit`);
    }
    assert.ok(landT != null && landT >= ft - 0.05 - 1e-9 && landT <= ft + 0.05 + 1e-9, `${k}: lands at ${landT}, flight ${ft}`);
  }
  for (const k of ['sniper', 'torch']) {   // instant: the hit in the shot's own step
    const s = liveGame(21); s.instant = 0; const b = addBug(s, 'ant', 4, 999); b.stunT = 99;
    const sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, k) && BP.dist([c + 0.5, r + 0.5], b.pos) <= BP.stats({ k, lvl: 0 }).range - 0.3);
    BP.build(s, k, sq[0], sq[1]); BP.step(s, 0.05); assert.ok(b.hp < 999 && !s.fx.some((f) => f.k === 'fly'), k + ': instant');
  }
  // a bug that dies on the way: a Pin shot goes to the live bug nearest that spot; a blot still lands where it was
  const s = liveGame(21); s.instant = 0; const a = addBug(s, 'ant', 4, 999); a.stunT = 99; const n = addBug(s, 'ant', 4.3, 999); n.stunT = 99;
  const sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'pin') && BP.dist([c + 0.5, r + 0.5], a.pos) <= 1.8 && BP.dist([c + 0.5, r + 0.5], a.pos) >= 1);
  BP.build(s, 'pin', sq[0], sq[1]); BP.step(s, 0.05); const tg = s.fx.find((f) => f.k === 'fly').id === a.id ? a : n, other = tg === a ? n : a;
  tg.hp = 0; s.bugs.splice(s.bugs.indexOf(tg), 1); for (let i = 0; i < 6; i++) BP.step(s, 0.05);
  assert.ok(other.hp < 999, 'the shot went on to the bug beside it');
});
test('bugpath v1.124.0: water squares take the water towers (any tower on a Bottle Cap); the water bonus', () => {
  const g = BP.newGame(8, { kit: BP.ORDER }); g.gold = 9999;
  const w = onSq(g, (c, r) => BP.waterSq(g, c, r));
  assert.ok(w, 'Pond Edge has water off the road');
  Object.keys(g.water).filter((k) => g.pathTiles[k]).forEach((k) => { const [c, r] = k.split(',').map(Number); assert.ok(!BP.waterSq(g, c, r) && !BP.canBuild(g, c, r, null, 'sprinkler'), 'a road puddle: no'); });
  assert.ok(['sprinkler', 'rod', 'barrel'].every((k) => BP.canBuild(g, w[0], w[1], null, k)), 'water towers: yes');
  assert.ok(!BP.canBuild(g, w[0], w[1], null, 'pin') && !BP.canBuild(g, w[0], w[1]), 'a Pin: no');
  const sp = BP.build(g, 'sprinkler', w[0], w[1]); assert.equal(BP.runStats(g, sp).push, 0.8, 'push 0.5 + 0.3');
  BP.upgrade(g, sp); BP.upgrade(g, sp, 'a'); assert.equal(BP.runStats(g, sp).push, 1.1, 'Jet 0.8 + 0.3');
  const rf = BP.newGame(27, { kit: BP.ORDER }); rf.gold = 9999;
  const gs = onSq(rf, (c, r) => BP.waterSq(rf, c, r)); assert.ok(gs && rf.gutter[gs[0] + ',' + gs[1]], 'a gutter square off the road');
  assert.equal(BP.runStats(rf, BP.build(rf, 'barrel', gs[0], gs[1])).splash, 1.2, 'Rain Barrel splash 0.9 + 0.3');
  const g2 = onSq(rf, (c, r) => BP.waterSq(rf, c, r) && !BP.towerAt(rf, c, r));
  assert.equal(BP.runStats(rf, BP.build(rf, 'rod', g2[0], g2[1])).jumps, 4, 'Storm Rod 3 + 1 jumps');
  const c = BP.newGame(8, { kit: BP.ORDER }); c.gold = 100;
  const land = onSq(c, (x, y) => BP.canBuild(c, x, y) && !BP.waterSq(c, x, y));
  assert.equal(BP.placeBase(c, 'cap', land[0], land[1]), null, 'no cap on land');
  assert.ok(BP.placeBase(c, 'cap', w[0], w[1])); assert.equal(c.gold, 80); assert.equal(BP.placeBase(c, 'cap', w[0], w[1]), null, 'one a square');
  const pin = BP.build(c, 'pin', w[0], w[1]); assert.ok(pin, 'a Pin on the cap');
  assert.equal(BP.sellBase(c, w[0], w[1]), 0, 'not from under a tower'); BP.sell(c, pin);
  assert.ok(BP.baseAt(c, w[0], w[1]), 'selling the tower keeps the cap');
  const back = BP.restore(JSON.parse(JSON.stringify(BP.snap(c)))); assert.deepEqual(back.bases[w[0] + ',' + w[1]], { k: 'cap', c: w[0], r: w[1], spent: 20 }, 'the save keeps it');
  assert.equal(BP.sellBase(c, w[0], w[1]), 14, '70% back'); assert.equal(BP.baseAt(c, w[0], w[1]), null);
  const cs = BP.newGame(8, { kit: BP.ORDER }); cs.gold = 999; BP.placeBase(cs, 'cap', w[0], w[1]);
  assert.equal(BP.runStats(cs, BP.build(cs, 'sprinkler', w[0], w[1])).push, 0.8, 'a water tower on a cap: the bonus');
  assert.deepEqual(BP.ownedBases(BP.blankSave()), [], 'the cap comes with the Garden');
  const op = BP.blankSave(); [1, 2, 3, 4, 5].forEach((m) => { op.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  assert.deepEqual(BP.ownedBases(op), ['cap', 'cork'], 'the Garden: the cap and the Cork Coaster (v1.128.0)');
});
test('bugpath v1.124.0: a spare Sprinkler spray wets a flyer: a small one walks 1 s, once a bug every 4 s; bosses never fall', () => {
  const g = liveGame(6), m = addBug(g, 'moth', 4, 999), boss = addBug(g, 'mother', 4.1, 999);
  const sq = onSq(g, (c, r) => BP.canBuild(g, c, r, null, 'sprinkler') && BP.dist([c + 0.5, r + 0.5], m.pos) < 1.4);
  BP.build(g, 'sprinkler', sq[0], sq[1]);
  BP.step(g, 0.05);
  assert.ok(!BP.flies(m) && m.landT > 0.9 && m.wetT > 0, 'the moth drops, Wet');
  assert.ok(BP.flies(boss) && !(boss.landT > 0), 'the Moth Mother never falls');
  stepN(g, 20); assert.ok(BP.flies(m), 'after 1 s it flies again');
  stepN(g, 20); assert.ok(BP.flies(m), 'not again within 4 s');
});
test('bugpath routes v2: a tunnel: out of reach inside, no road squares, flyers fly straight over; no dig, hop or push into it', () => {
  const s = BP.newGame(9, { kit: ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sprinkler'] }); s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; s.gold = 9999;
  const P = s.paths[0], h = P.hide[0];
  assert.deepEqual(h, [13, 16], 'Hose Line: in after 13, 3 tiles inside');
  assert.ok(!s.pathTiles['5,5'], 'no road squares under the hose');
  const b = put(s, 'ant', 14); b.hp = b.max = 50; BP.step(s, 0.05);
  assert.ok(b.tun && BP.gone(b), 'inside: out of reach');
  assert.equal(BP.hit(s, b, 5, 'point'), 0, 'nothing hits it');
  const t = BP.build(s, 'pin', 4, 5); t.cd = 0;
  const w = BP.posAt(P, 14.5); assert.ok(BP.dist(w, BP.towerPos(t)) < 3, 'the Pin is near the hose');
  BP.step(s, 0.05); assert.equal(b.hp, 50, 'the Pin does not fire at it');
  b.d = 16.2; BP.step(s, 0.05); assert.ok(!b.tun, 'out again');
  // the queue: flyers take the flyers' copy (no hide), ground bugs the road
  const q = BP.newGame(9); q.wave = 5; BP.startWave(q);   // wave 6: Moths and Hoppers
  assert.ok(q.queue.filter((x) => x.t === 'moth').every((x) => x.path === q.air[0]) && q.paths[q.air[0]].air && !q.paths[q.air[0]].hide, 'Moths fly over');
  assert.ok(q.queue.filter((x) => x.t === 'hopper').every((x) => x.path === 0), 'Hoppers take the road');
  // dig, hop, push
  const m = put(s, 'mole', 12); m.under = 0; m.digT = 0.01; BP.step(s, 0.05); assert.ok(!(m.under > 0), 'no dig into the tunnel');
  const hp = put(s, 'hopper', 12.2); hp.hopT = 0.01; BP.step(s, 0.05); assert.ok(hp.d <= 13.0001, 'a hop stops at the hole');
  const sp = BP.build(s, 'sprinkler', 8, 4); s.towers.forEach((x) => { x.cd = 99; }); sp.cd = 0;
  const ant = put(s, 'ant', 16.1); ant.stunT = 9; BP.step(s, 0.05);
  assert.ok(ant.d >= 16 - 1e-9, 'a push never goes back into the tunnel');
  // a Nurse inside heals nobody
  const n = put(s, 'nurse', 14.6), o = put(s, 'ant', 14.8); o.hp = 1; n.stunT = o.stunT = 9; BP.step(s, 0.05); assert.equal(o.hp, 1, 'no healing inside');
});
test('bugpath routes v2: a bridge hides its first pass only; the Pantry doors take turns, one gate a wave', () => {
  const s = BP.newGame(17), P = s.paths[0];
  assert.deepEqual(P.hide, [[2.5, 3.5]], 'Rafters: under the bridge on the first pass');
  let second = null; for (let d = 4; d < P.len; d += 0.05) { const p = BP.posAt(P, d); if (Math.floor(p[0]) === 2 && Math.floor(p[1]) === 10) { second = d; break; } }
  assert.ok(second && !BP.hideAt(P, second + 0.2), 'over the bridge: in reach');
  for (const w of [1, 2, 3]) {
    const t = BP.newGame(14); t.wave = w - 1; BP.startWave(t);
    const g = [...new Set(t.queue.map((q) => t.routes[q.path].gate))];
    assert.deepEqual(g, [w % 2 ? 'A' : 'B'], 'wave ' + w + ': door ' + (w % 2 ? 'A' : 'B'));
    const L = BP.waveList(Object.assign(BP.newGame(14), { wave: w - 1 }));
    assert.deepEqual(L.gates.map((x) => x.g), g, 'the next-wave list names the door');
  }
});
test('bugpath routes v2: every room 6-9, 11-14, 16-20 has a road that is not the old top zigzag; Spider Loft differs from Big Kitchen', () => {
  assert.notDeepEqual(BP.MAPS[20].paths, BP.MAPS[15].paths);
  for (const m of [9, 12, 19]) assert.ok(BP.MAPS[m].tunnels && BP.newGame(m).paths[0].hide, BP.MAPS[m].name + ': a tunnel');
  for (const m of [6, 7, 8, 9, 11, 12, 13, 14, 16, 17, 18, 19, 20]) {
    const s = BP.newGame(m);
    for (const p of s.paths) for (const sg of p.seg) if (!sg.tun && !p.air) assert.ok(sg.a[0] === sg.b[0] || sg.a[1] === sg.b[1], m + ': straight road pieces');
    for (const k in s.split) assert.ok(!s.pathTiles[k], m + ': split squares off the road');
  }
});

// ---- v1.126.0 hidden bugs from the Kitchen on, the light tower, Magnifier, tall grass, window light (hidden-lamp, env-effects)
function queueAt(m, w) { const s = BP.newGame(m); s.wave = w - 1; BP.startWave(s); return s.queue; }
test('bugpath v1.126.0: hidden tags: Kitchen from wave 5 (1 in 10), Attic from wave 1 (1 in 6) and the Spider Mother, none on the Desk or the Garden', () => {
  for (const m of [1, 6, 10])   // (combo-balance: Staple Run's theme hides bugs from wave 16)
    for (let w = 1; w <= BP.MAPS[m].waves.length; w++) assert.ok(!queueAt(m, w).some((q) => q.hid), m + ':' + w + ' no tags');
  assert.ok(!queueAt(11, 4).some((q) => q.hid), 'Kitchen wave 4: none');
  const k5 = queueAt(11, 5), nb = k5.filter((q) => !BP.BUGS[q.t].boss);
  assert.equal(k5.filter((q) => q.hid).length, Math.floor(nb.length / 10), 'Kitchen wave 5: every 10th');
  const a1 = queueAt(16, 1); assert.equal(a1.filter((q) => q.hid).length, Math.floor(a1.length / 6), 'Attic wave 1: every 6th');
  const boss = BP.MAPS[20].waves.findIndex((w) => w.some((g) => g[0] === 'smother'));
  assert.ok(queueAt(20, boss + 1).some((q) => q.t === 'smother' && q.hid), 'the Spider Mother is hidden');
  const roof = queueAt(30, 10), tiers = roof.filter((q) => q.tier);
  assert.ok(tiers.length && tiers.filter((q) => q.hid).length === Math.ceil(tiers.length / 2), 'the Roof: every 2nd Elite or Leader');
  const big = BP.MAPS[13].waves.findIndex((w, i) => i >= 4 && w.reduce((n, g) => n + (BP.BUGS[g[0]].boss ? 0 : g[1]), 0) >= 10);
  const L = (() => { const s = BP.newGame(13); s.wave = big; return BP.waveList(s); })();
  assert.ok(L.rows.some((r) => r.hid && !BP.BUGS[r.k].hide), 'the next-wave list: a hidden row of its own');
});
test('bugpath v1.126.0: sight: Lamp light, Big Needle (not Triple Shot), Sharp Eye, a Mirror in light, Roof rain, a Magnifier; sparks jump to seen bugs only', () => {
  const s = liveGame(11), b = addBug(s, 'ant', 4, 50); b.hid = 1;
  assert.equal(BP.seen(s, b, 0), false, 'a hidden Ant: unseen');
  const sq = onSq(s, (c, r) => BP.canBuild(s, c, r) && BP.dist([c + 0.5, r + 0.5], b.pos) < 1.8 && BP.dist([c + 0.5, r + 0.5], b.pos) > 1.2);
  const pin = BP.build(s, 'pin', sq[0], sq[1]); BP.upgrade(s, pin); BP.upgrade(s, pin, 'b');
  assert.ok(!BP.runStats(s, pin).see, 'Triple Shot does not see'); BP.step(s, 0.05); assert.equal(b.hp, 50, 'so it does not shoot');
  s.towers.length = 0; const p2 = BP.build(s, 'pin', sq[0], sq[1]); BP.upgrade(s, p2); BP.upgrade(s, p2, 'a'); assert.ok(BP.runStats(s, p2).see, 'Big Needle sees');
  const se = liveGame(11); se.mods = { pinSee: 1 }; const q = BP.build(se, 'pin', 2, 2); BP.upgrade(se, q); assert.ok(BP.runStats(se, q).see, 'Sharp Eye: Quick Pins see');
  assert.equal(BP.TREE.pin.rows[2][0].name, 'Sharp Eye');
  const lg = liveGame(11), lb = addBug(lg, 'ant', 4, 50); lb.hid = 1; const ls = onSq(lg, (c, r) => BP.canBuild(lg, c, r) && BP.dist([c + 0.5, r + 0.5], lb.pos) < 1.9);
  BP.build(lg, 'lamp', ls[0], ls[1]); assert.ok(BP.seen(lg, lb, 0), 'in a Lamp\u2019s light: seen by all');
  // Magnifier: 30 (v1.140.1, was 40), land only, the tower on it sees; sold, it gives back the usual share
  assert.equal(BP.BASES.mag.cost, 30);
  const mg = liveGame(11), mb = addBug(mg, 'ant', 4, 50); mb.hid = 1; mg.gold = 999;
  assert.ok(BP.placeBase(mg, 'mag', sq[0], sq[1])); const mp = BP.build(mg, 'pin', sq[0], sq[1]);
  assert.ok(BP.runStats(mg, mp).see && BP.runStats(mg, mp).mag, 'a Pin on a Magnifier sees'); assert.equal(BP.baseAt(mg, sq[0], sq[1]).spent, 30); assert.equal(BP.baseSellValue(BP.baseAt(mg, sq[0], sq[1])), Math.floor(30 * BP.SELL)); BP.step(mg, 0.05); assert.ok(mb.hp < 50, 'and shoots the hidden Ant');
  const w = onSq(BP.newGame(8), (c, r) => BP.waterSq(BP.newGame(8), c, r)), g8 = BP.newGame(8); g8.gold = 99; assert.equal(BP.placeBase(g8, 'mag', w[0], w[1]), null, 'no Magnifier on water');
  // Roof rain: a Wet hidden bug is seen by all (the Roof only)
  const rf = liveGame(26), rb = addBug(rf, 'ant', 3, 50); rb.hid = 1; rb.wetT = 1; assert.ok(BP.seen(rf, rb, 0), 'Roof: Wet = seen');
  const kw = liveGame(11), kb = addBug(kw, 'ant', 3, 50); kb.hid = 1; kb.wetT = 1; assert.ok(!BP.seen(kw, kb, 0), 'the Kitchen: Wet is not enough');
  // a spark chain skips an unseen bug; a Mirror in a Lamp's light sees 1.0 round it
  const ch = liveGame(11), c1 = addBug(ch, 'ant', 4, 50), c2 = addBug(ch, 'ant', 4.3, 50); c2.hid = 1;
  const far = onSq(ch, (c, r) => BP.canBuild(ch, c, r) && BP.dist([c + 0.5, r + 0.5], c1.pos) < 1.9 && BP.dist([c + 0.5, r + 0.5], c2.pos) > 2.5);
  if (far) { BP.build(ch, 'lamp', far[0], far[1]); BP.step(ch, 0.05); assert.ok(c1.hp < 50 && c2.hp === 50, 'the spark does not jump to the unseen Ant'); }
  assert.equal(BP.MIRROR_SEE, 1.0);
  assert.deepEqual([BP.TOWERS.lamp.chain, BP.TOWERS.lamp.range, BP.TOWERS.lamp.ups[0].range, BP.FORKS.lamp.a.name, BP.FORKS.lamp.a.range, BP.FORKS.lamp.b.range], [2, 2.0, 2.4, 'See Far', 2.8, 2.8]);
});
test('bugpath v1.126.0: hidden kids stay hidden; tall grass hides ground bugs (not bosses, not flyers); a window square: Lamp and Mirror +30%', () => {
  const s = liveGame(11), r = addBug(s, 'roach', 4, 0.01); r.hid = 1; BP.hit(s, r, 1, 'blast'); BP.step(s, 0.05);
  const kids = s.bugs.filter((b) => b.t === 'ant'); assert.ok(kids.length === 2 && kids.every((b) => b.hid), 'a hidden Roach: 2 hidden Ants');
  const g0 = BP.MAPS[7].grass, w0 = BP.MAPS[16].win;
  assert.ok(g0.length >= 2 && w0.length === 2, 'grass on Flower Bed, 2 windows in Trunk Room');
  BP.MAPS[7].grass = [[0, 0]]; const sq = Object.keys(BP.newGame(7).pathTiles)[3].split(',').map(Number); BP.MAPS[7].grass = [sq];
  const g = liveGame(7), a = addBug(g, 'ant', 0, 9); a.pos = [sq[0] + 0.5, sq[1] + 0.5];
  const m = addBug(g, 'moth', 0, 9); m.pos = a.pos.slice(); const qn = addBug(g, 'mole', 0, 9); qn.pos = a.pos.slice();
  assert.ok(BP.inGrass(g, a) && BP.hiddenNow(g, a) && !BP.seen(g, a, 0), 'an Ant in the grass: hidden');
  assert.ok(!BP.hiddenNow(g, m) && !BP.hiddenNow(g, qn), 'a Moth and the Mole Cricket: not');
  BP.MAPS[7].grass = g0;
  BP.MAPS[16].win = [[0, 0]]; const at = BP.newGame(16); at.gold = 999; const wsq = onSq(at, (c, r2) => BP.canBuild(at, c, r2)); BP.MAPS[16].win = [wsq];
  const w2 = BP.newGame(16); w2.gold = 999; const lamp = BP.build(w2, 'lamp', wsq[0], wsq[1]); assert.equal(BP.stats(lamp).range, 2.6, 'a Lamp on a window: 2.0 x 1.3');
  BP.upgrade(w2, lamp); assert.equal(BP.stats(lamp).range, 3.12);
  assert.ok(BP.restore(JSON.parse(JSON.stringify(BP.snap(w2)))).towers[0].win, 'the save knows it');
  BP.MAPS[16].win = w0;
});

// ---- v1.127.0 env-effects: spilled ink, the stove ring and top, high shelves, wind vents, the turning wind
function onSqK(s, kd) { const k = Object.keys(s.bsq).find((q) => s.bsq[q] === kd); return k.split(',').map(Number); }
test('bugpath v1.127.0: road squares: spilled ink inks a ground bug 2 s; the stove ring burns 0.5 a second for 3 s, not Wet bugs; fire there x1.5', () => {
  assert.deepEqual(Object.keys(BP.newGame(3).ink).length, 2); assert.equal(Object.keys(BP.newGame(1).ink).length, 0, 'no ink on Switchback');
  const s = liveGame(3), [c, r] = Object.keys(s.ink)[0].split(',').map(Number), a = addBug(s, 'ant', 0, 50); a.pos = [c + 0.5, r + 0.5]; a.d = 0;
  const pth = s.paths[0]; for (let d = 0; d < pth.len; d += 0.05) { const q = BP.posAt(pth, d); if (Math.floor(q[0]) === c && Math.floor(q[1]) === r) { a.d = d; a.pos = q; break; } }
  BP.step(s, 0.05); assert.ok(a.inkT > 1.9, 'Inked on the ink');
  const k = liveGame(13), [rc, rr] = Object.keys(k.ring)[0].split(',').map(Number), b = addBug(k, 'ant', 0, 50), w = addBug(k, 'ant', 0, 50); w.wetT = 2;
  const kp = k.paths.find((p) => { for (let d = 0; d < p.len; d += 0.05) { const q = BP.posAt(p, d); if (Math.floor(q[0]) === rc && Math.floor(q[1]) === rr) return true; } return false; });
  let d0 = 0; for (let d = 0; d < kp.len; d += 0.05) { const q = BP.posAt(kp, d); if (Math.floor(q[0]) === rc && Math.floor(q[1]) === rr) { d0 = d; break; } }
  [b, w].forEach((x) => { x.path = k.paths.indexOf(kp); x.d = d0; x.pos = BP.posAt(kp, d0); x.stunT = 999; });
  BP.step(k, 0.05); assert.ok(Math.abs(b.burnT - 3) < 0.06 && !(w.burnT > 0), 'it catches; a Wet one does not');
  stepN(k, 60); assert.ok(Math.abs(b.hp - (50 - 0.5 * 3)) < 0.1, 'burns 0.5 a second for 3 s: ' + b.hp);
  const f = addBug(k, 'ant', d0, 50); f.path = k.paths.indexOf(kp); f.pos = BP.posAt(kp, d0); BP.hit(k, f, 2, 'fire'); assert.ok(Math.abs(f.hp - 47) < 1e-9, 'fire on the ring x1.5');
});
test('bugpath v1.127.0: build squares: a stove top (Pepper / Torch 25% more often), a high shelf (+0.5 range, 40 more), a wind vent (Fan +0.2); no base on them', () => {
  const k = BP.newGame(13, { kit: BP.ORDER }); k.gold = 9999; const [tc, tr] = onSqK(k, 'top');
  const pep = BP.build(k, 'pepper', tc, tr); assert.equal(pep.sq, 'top'); assert.ok(Math.abs(BP.runStats(k, pep).rate - 3 * 0.8) < 1e-9, 'Pepper every 2.4 s');
  assert.equal(BP.canBase(k, 'mag', tc, tr), false, 'no base on a special square');
  const sh = BP.newGame(22, { kit: BP.ORDER }); sh.gold = 1000; const [sc, sr] = onSqK(sh, 'shelf');
  assert.equal(BP.buildCost(sh, 'pin', sc, sr), 90); const p = BP.build(sh, 'pin', sc, sr); assert.equal(sh.gold, 910); assert.ok(Math.abs(BP.runStats(sh, p).range - 2.7) < 1e-9, 'a Pin on a shelf: 2.7');
  assert.equal(BP.restore(JSON.parse(JSON.stringify(BP.snap(sh)))).towers[0].sq, 'shelf', 'the save knows it');
  const rf = BP.newGame(28, { kit: BP.ORDER }); rf.gold = 9999; const [vc, vr] = onSqK(rf, 'vent'); const fan = BP.build(rf, 'fan', vc, vr);
  assert.ok(Math.abs(BP.runStats(rf, fan).push - 0.7) < 1e-9, 'a Fan on a vent pushes 0.7');
  assert.deepEqual([BP.ENVX.ringDps, BP.ENVX.shelfR, BP.ENVX.shelfCost, BP.ENVX.ventPush], [0.5, 0.5, 40, 0.2]);
});
// v1.173.1 special-tiles (issue: Chimney's window light far from the road): every special build square reaches the
// road. The tower it helps (Lamp on a window, Pepper on a stove top, Pin on a shelf, Fan on a vent), with its bonus,
// covers at least half the road the best plain whole square covers. Stove's second top (5,3) is the one by its ring.
test('bugpath special tiles: each window, stove top, shelf and vent covers at least half the road of the best plain square', () => {
  const KIND = { win: ['lamp', (r) => r * BP.WIN_X], top: ['pepper', (r) => r], shelf: ['pin', (r) => r + BP.ENVX.shelfR], vent: ['fan', (r) => r] };
  const cover = (s, range, c, r) => { let n = 0; for (const p of s.paths) if (!p.air) for (let d = 0; d < p.len; d += 0.25) if (!BP.hideAt(p, d) && BP.dist(BP.posAt(p, d), [c + 0.5, r + 0.5]) <= range) n++; return n; };
  const low = [];
  for (const id of BP.MAP_IDS) {
    const m = BP.MAPS[id], s = BP.newGame(id);
    for (const kd of Object.keys(KIND)) for (const q of (m[kd] || [])) {
      const [k, boost] = KIND[kd], base = BP.TOWERS[k].range; let best = 0;
      for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) { const kk = c + ',' + r; if (BP.canBuild(s, c, r) && !BP.waterSq(s, c, r) && !s.split[kk] && !s.win[kk] && !s.bsq[kk]) best = Math.max(best, cover(s, base, c, r)); }
      const own = cover(s, boost(base), q[0], q[1]);
      if (own < best / 2 && !(id === 13 && q[0] === 5 && q[1] === 3)) low.push(m.name + ' ' + kd + ' ' + q + ': ' + own + ' of ' + best);
    }
  }
  assert.deepEqual(low, []);
  assert.deepEqual(BP.MAPS[19].win, [[8, 8], [0, 1]], 'Chimney: the windows by the road');
});
test('bugpath v1.127.0: the Roof wind turns: every 10 s flyers go 0.5 back, then 0.5 on (bosses half); none off the Roof', () => {
  const s = liveGame(28), m = addBug(s, 'wasp', 5, 999), g = addBug(s, 'ant', 5, 999); m.stunT = g.stunT = 999; m.noCap = g.noCap = 1;   // (held past the v1.147.1 hold cap)
  assert.ok(s.wind && !BP.newGame(23).wind, 'the Roof only');
  const d0 = m.d; stepN(s, 100); assert.ok(Math.abs(m.d - (d0 - 0.5)) < 1e-6 && g.d === 5, 'the first gust (5 s): the Wasp 0.5 back, the Ant stays');
  stepN(s, 200); assert.ok(Math.abs(m.d - d0) < 1e-6, 'the next (15 s): 0.5 on again');
});

// ---- v1.128.0 Sugar Cube, Candle, Honey Pot, Flytrap; Cork Coaster, Coin Dish, Heat Pad (design bug-path-2/towers-bases)
function roadSq(s, k) { return Object.keys(s.pathTiles).map((q) => q.split(',').map(Number)).find(([c, r]) => BP.canBuild(s, c, r, null, k)); }
function landNear(s, b, lo, hi) { return onSq(s, (c, r) => BP.canBuild(s, c, r) && !s.split[c + ',' + r] && !BP.waterSq(s, c, r) && BP.dist([c + 0.5, r + 0.5], b.pos) > lo && BP.dist([c + 0.5, r + 0.5], b.pos) < hi); }
test('bugpath v1.128.0: the Sugar Cube: on the road, health 20, ground bugs stop and chew (a boss x4); eaten = gone; no limit', () => {
  assert.deepEqual([BP.TOWERS.sugar.cost, BP.TOWERS.sugar.hp, BP.TOWERS.sugar.chew, BP.TOWERS.sugar.bossChew, BP.TOWER_WORLD.sugar], [30, 20, 1, 4, 3]);
  const s = liveGame(11), [c, r] = roadSq(s, 'sugar'), cu = BP.build(s, 'sugar', c, r); assert.ok(cu && cu.cube.length >= 1 && cu.hp === 20);
  const [pi, d] = cu.cube[0], a = addBug(s, 'ant', Math.max(0, d - 1), 999); a.path = pi; a.pos = BP.posAt(s.paths[pi], a.d);
  stepN(s, 60); assert.ok(Math.abs(a.d - (d - BP.CUBE_GAP)) < 0.01, 'the Ant stops at the cube'); assert.ok(cu.hp < 20 && cu.hp > 16, 'and chews 1 a second: ' + cu.hp);
  stepN(s, 400); assert.ok(!s.towers.includes(cu) && a.d > d, 'eaten after about 20 s; the Ant walks on');
  const t2 = liveGame(11); const [c2, r2] = roadSq(t2, 'sugar'); BP.build(t2, 'sugar', c2, r2); const [c3, r3] = roadSq(t2, 'sugar'); assert.ok(BP.build(t2, 'sugar', c3, r3), 'a second cube: no limit');
  const up = t2.towers[0]; up.hp = 5; BP.upgrade(t2, up); assert.equal(up.hp, 35, 'Big Cube refills to 35');
  const back = BP.restore(JSON.parse(JSON.stringify(BP.snap(t2)))); assert.equal(back.towers[0].hp, 35, 'the save keeps its health');
});
test('bugpath v1.128.0: the Candle: a Pin shot through its flame burns 1.5 a second for 2 s; bosses half; not through a shell; Wet halves', () => {
  const s = liveGame(17), a = addBug(s, 'ant', 4, 99), sq = landNear(s, a, 1.5, 2.1); a.stunT = 999;
  const p = BP.build(s, 'pin', sq[0], sq[1]); const tp = BP.towerPos(p), mid = [(tp[0] + a.pos[0]) / 2, (tp[1] + a.pos[1]) / 2];
  const cq = onSq(s, (c, r) => BP.canBuild(s, c, r) && BP.dist([c + 0.5, r + 0.5], mid) < 0.95); assert.ok(cq, 'a square by the shot line');
  const cd = BP.build(s, 'candle', cq[0], cq[1]); BP.step(s, 0.05);
  assert.ok(a.burnT > 1.9 && Math.abs(a.burnF - 1.5) < 1e-9, 'the Ant burns 1.5 a second');
  const h0 = a.hp; stepN(s, 20); assert.ok(h0 - a.hp > 1.4, 'it loses about 1.5 in a second (plus needles)');
  const cs = BP.stats(cd), m = liveGame(17), q = addBug(m, 'queen', 3, 999), w = addBug(m, 'ant', 3, 999);
  BP.burnIt(m, q, cs); assert.equal(q.burnF, 0.75, 'a boss burns half');
  BP.burnIt(m, w, cs); w.wetT = 9; w.stunT = q.stunT = 999; const w0 = w.hp; stepN(m, 20); assert.ok(Math.abs(w0 - w.hp - 0.75) < 0.05, 'Wet halves the burn: ' + (w0 - w.hp));
  assert.deepEqual([BP.FORKS.candle.a.burn, BP.FORKS.candle.a.range, BP.FORKS.candle.b.wax], [2, 1.4, 0.2]);
});
test('bugpath v1.128.0 + v1.159.0: the Honey Pot: one a map, 20 a wave until it has paid 120 (it cost 80); sells for half', () => {
  const s = BP.newGame(26, { kit: BP.ORDER }); s.gold = 999; const sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'honey'));
  const pot = BP.build(s, 'honey', sq[0], sq[1]); assert.ok(pot); assert.equal(onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'honey')), null, 'one a map');
  const paid = []; for (let w = 0; w < 6; w++) paid.push(BP.honeyPay(s)); assert.deepEqual(paid, [20, 20, 20, 20, 20, 20], 'pays 120 in 6 waves'); assert.equal(BP.honeyPay(s), 0, 'then nothing');
  assert.equal(s.fx.filter((f) => f.k === 'honeyOut').length, 1, 'paid out: one honeyOut event'); BP.honeyPay(s); assert.equal(s.fx.filter((f) => f.k === 'honeyOut').length, 1, 'once');
  // v1.159.0 each level holds more than all it cost: +40 to +60%
  const H = BP.TOWERS.honey, F = BP.FORKS.honey; [[H.hold, H.cost], [H.ups[0].hold, H.cost + H.ups[0].cost], [F.a.hold, H.cost + H.ups[0].cost + F.a.cost], [F.b.hold, H.cost + H.ups[0].cost + F.b.cost]].forEach(([h, c]) => assert.ok(h / c >= 1.4 && h / c <= 1.6, h + ' for ' + c));
  pot.fresh = false; assert.equal(BP.sellValue(pot), 40, 'sells for half');
  const g = liveGame(26); g.gold = 0; const p2 = BP.build(Object.assign(g, { gold: 999 }), 'honey', sq[0], sq[1]); g.queue = []; g.gold = 0; BP.step(g, 0.05); assert.equal(g.gold, BP.waveGold(g, 1) + 20, 'a wave held pays the pot too'); void p2;
});
test('bugpath v1.128.0: the Flytrap eats one non-boss ground bug whole (no split), digests 4 s; Elites get a bite of 20', () => {
  const s = liveGame(6), r1 = addBug(s, 'roach', 3, 30), sq = landNear(s, r1, 0.5, 1.3);
  const ft = BP.build(s, 'flytrap', sq[0], sq[1]); assert.equal(ft.aim, 's');
  BP.step(s, 0.05); assert.ok(!s.bugs.includes(r1) && !s.bugs.some((b) => b.t === 'ant'), 'the Roach is eaten whole: no Ants');
  const a2 = addBug(s, 'ant', 3, 5); BP.step(s, 0.05); assert.ok(s.bugs.includes(a2), 'digesting: the next Ant walks on');
  const e = liveGame(6), el = addBug(e, 'ant', 3, 60); el.tier = 2; BP.build(e, 'flytrap', sq[0], sq[1]); BP.step(e, 0.05); assert.equal(el.hp, 40, 'an Elite: a bite of 20');
  const b = liveGame(6), bo = addBug(b, 'queen', 3, 300); BP.build(b, 'flytrap', sq[0], sq[1]); BP.step(b, 0.05); assert.equal(bo.hp, 300, 'no boss');
});
test('bugpath v1.128.0: bases: Cork +0.3 range, Heat Pad 15% faster (adds to a Warm Glow), Coin Dish +1 gold a kill by its tower; none on a special square', () => {
  const s = BP.newGame(7, { kit: BP.ORDER }); s.gold = 999; const sq = onSq(s, (c, r) => BP.canBase(s, 'cork', c, r));
  BP.placeBase(s, 'cork', sq[0], sq[1]); const p = BP.build(s, 'pin', sq[0], sq[1]); assert.ok(Math.abs(BP.runStats(s, p).range - 2.5) < 1e-9, 'Pin 2.2 + 0.3');
  const h = BP.newGame(21, { kit: BP.ORDER }); h.gold = 999; const hq = onSq(h, (c, r) => BP.canBase(h, 'heat', c, r)); BP.placeBase(h, 'heat', hq[0], hq[1]);
  const hp = BP.build(h, 'pin', hq[0], hq[1]); assert.ok(Math.abs(BP.runStats(h, hp).rate - 0.5 / 1.15) < 1e-9, 'every 0.5 / 1.15 s');
  const k = liveGame(16), a = addBug(k, 'ant', 4, 0.5), kq = landNear(k, a, 0.5, 2.1); BP.placeBase(k, 'coin', kq[0], kq[1]); BP.build(k, 'pin', kq[0], kq[1]);
  const g0 = k.gold; BP.step(k, 0.05); assert.equal(k.gold - g0, BP.BUGS.ant.gold + 1, 'a kill by the Pin on the dish: +1');
  const st = BP.newGame(13, { kit: BP.ORDER }); const top = Object.keys(st.bsq)[0].split(',').map(Number); assert.equal(BP.canBase(st, 'heat', top[0], top[1]), false, 'no base on a stove top');
  assert.deepEqual(BP.BASE_ORDER, ['cap', 'cork', 'mag', 'coin', 'heat']);
});

// ---- v1.129.0 Swarm marks (design bug-path-2/swarm; picks: open after stage 5, size per world, +20% Crumbs a mark)
test('bugpath v1.129.0: marks open in a world when its stage 5 is won; sizes per world; Crumbs x (1 + 0.2 a mark)', () => {
  const sv = BP.blankSave(); assert.equal(BP.marksOpen(sv, 2), false);
  sv.best[9] = { won: true, wave: 20, lives: 20 }; assert.equal(BP.marksOpen(sv, 2), false, 'stage 4 is not enough');
  sv.best[10] = { won: true, wave: 20, lives: 5 }; assert.equal(BP.marksOpen(sv, 2), true, 'Mole Hill won: the Garden has marks');
  assert.equal(BP.marksOpen(sv, 3), false);
  assert.deepEqual(BP.markSize(2), { hp: 0.036, more: 0.045, e: 1, l: 0, sp: 0.023, gold: 0.023 }, 'the Garden: the design sizes x0.45 (v1.144.0 MARK_K)');
  const at = BP.markSize(4); assert.equal(at.e, 1, 'Elite Call: 1'); assert.ok(at.hp > 0.08 && at.sp > 0.05, 'the Attic: bigger (v1.144.0, for the max tree)');
  assert.equal(BP.markSize(6).e, 1, 'Elite Call: at least 1');
  assert.equal(BP.markCount(31), 5); assert.equal(BP.markCount(5), 2); assert.equal(BP.MARK_CR, 0.2);
  const s = BP.newGame(10, { mk: 5 }); s.won = true; s.over = true; s.lives = 20; s.wave = s.waves;
  assert.equal(BP.crumbsOf(s), Math.round((20 + 10) * 1.25 * 1.4), '2 marks: x1.4');
  const n = BP.newGame(10); n.won = true; n.over = true; n.wave = n.waves; assert.equal(BP.crumbsOf(n), Math.round(30 * 1.25), 'no marks: as before');
});
test('bugpath v1.129.0: Thick Hide, Swarm (extras pay no gold, nor their kids), Quick Feet, Lean Purse; no marks = no change', () => {
  const MS = BP.markSize(2), plain = BP.newGame(7), hide = BP.newGame(7, { mk: 1 }), sw = BP.newGame(7, { mk: 2 });
  const q0 = BP.queueOf(plain, 10), qh = BP.queueOf(hide, 10), qs = BP.queueOf(sw, 10);
  assert.ok(Math.abs(qh[0].scale - q0[0].scale * (1 + MS.hp)) < 1e-3, 'health +8%');
  const nb = (Q) => Q.filter((q) => !BP.BUGS[q.t].boss).length;
  assert.ok(nb(qs) >= nb(q0) && nb(qs) <= Math.ceil(nb(q0) * (1 + MS.more)) + 1, '+more% bugs');
  const K0 = BP.newGame(12), K2 = BP.newGame(12, { mk: 2 }); assert.ok(nb(BP.queueOf(K2, 10)) > nb(BP.queueOf(K0, 10)), 'the Kitchen (Swarm +30%): more bugs');
  assert.equal(qs.filter((q) => q.nog).length, nb(qs) - nb(q0), 'each extra is marked no-gold');
  assert.equal(qs.filter((q) => BP.BUGS[q.t].boss).length, q0.filter((q) => BP.BUGS[q.t].boss).length, 'not bosses');
  const g = liveGame(6); g.mk = 2; const r = addBug(g, 'roach', 3, 0); r.nog = 1; const g0 = g.gold; BP.step(g, 0.05);
  assert.equal(g.gold, g0, 'a no-gold Roach pays nothing'); assert.ok(g.bugs.filter((b) => b.t === 'ant').every((b) => b.nog), 'its Ants pay nothing too');
  const f = BP.newGame(6, { mk: 8 }); assert.ok(Math.abs(f.mkSp - (1 + MS.sp)) < 1e-9);
  const pf = liveGame(6), ff = BP.newGame(6, { mk: 8, kit: BP.ORDER }); Object.assign(ff, { gold: 9999, running: true, wave: 1, queue: [{ t: 'ant', at: 1e9, scale: 1, path: 0 }] });
  const a1 = addBug(pf, 'ant', 2, 99), a2 = addBug(ff, 'ant', 2, 99); BP.step(pf, 0.5); BP.step(ff, 0.5);
  assert.ok(Math.abs((a2.d - 2) / (a1.d - 2) - (1 + MS.sp)) < 1e-6, 'walks 5% faster');
  const lp = BP.newGame(6, { mk: 16 }); lp.gold = 0; for (let i = 0; i < 20; i++) BP.earn(lp, 10); assert.equal(lp.gold, Math.floor(200 * (1 - MS.gold) + 1e-9), 'the Garden\'s % less, part gold kept');   // v1.130.0 MARK_K 0.7: 3.5% less
  const np = BP.newGame(6); np.gold = 0; BP.earn(np, 10); assert.equal(np.gold, 10);
});
test('bugpath v1.129.0: Elite Call adds Elites and Leaders from wave 6 at plain gold; on the Roof on top of its own', () => {
  const g = BP.newGame(8, { mk: 4 }), q5 = BP.queueOf(g, 5), q8 = BP.queueOf(g, 8);
  assert.equal(q5.filter((q) => q.tier).length, 0, 'not before wave 6');
  const n = q8.filter((q) => !BP.BUGS[q.t].boss).length, MS = BP.markSize(2);
  assert.equal(q8.filter((q) => q.tier).length, Math.round(n * (MS.e + MS.l) / 20)); assert.ok(q8.filter((q) => q.tier).every((q) => q.plain));
  const roof = BP.newGame(28), rc = BP.newGame(28, { mk: 4 });
  const t0 = BP.queueOf(roof, 10).filter((q) => q.tier).length, t1 = BP.queueOf(rc, 10).filter((q) => q.tier);
  assert.ok(t1.length > t0, 'more than the Roof\u2019s own'); assert.equal(t1.filter((q) => !q.plain).length, t0, 'the Roof\u2019s own keep tier gold');
  const k = liveGame(6); const e = addBug(k, 'ant', 3, 0); e.tier = 2; e.plain = 1; const g0 = k.gold; BP.step(k, 0.05);
  assert.equal(k.gold - g0, BP.BUGS.ant.gold, 'plain gold'); assert.equal(k.tierCr, 0, 'no tier Crumbs');
});
test('bugpath v1.129.0: the burn does not grow with marks (stove ring and Candle burn the same with Thick Hide)', () => {
  const MS = BP.markSize(3);
  for (const mk of [0, 31]) {
    const s = BP.newGame(13, { mk }); const qs = BP.queueOf(s, 1);
    if (mk) assert.ok(qs[0].scale > BP.queueOf(BP.newGame(13), 1)[0].scale, 'Thick Hide: more health');
    const b = { t: 'ant', burnT: 0, pos: [3, 3] }; BP.burnIt(s, b, { burn: 1.5, burnT: 2 }); assert.equal(b.burnF, 1.5, 'Candle burn 1.5 a second, marks or not');
    assert.equal(BP.ENVX.ringDps, 0.5);
  }
  assert.ok(MS.hp > 0);
});
test('bugpath v1.129.0: save: best marks on a win only, last marks a world, a run keeps its marks', () => {
  const sv = BP.blankSave(), s = BP.newGame(10, { mk: 7 }); s.over = true; s.wave = 8; BP.noteBest(sv, s); assert.equal(sv.mk, undefined, 'a loss sets no best');
  s.won = true; s.lives = 20; s.wave = s.waves; BP.noteBest(sv, s); assert.deepEqual(sv.mk, { 10: 3 });
  const s1 = BP.newGame(10, { mk: 1 }); Object.assign(s1, { won: true, over: true, lives: 20, wave: s1.waves }); BP.noteBest(sv, s1); assert.equal(sv.mk[10], 3, 'the most marks stays');
  const r = BP.readSave(JSON.stringify({ v: 2, best: sv.best, mk: { 10: 3, 4: 2, 9: 9 }, mkOn: { 2: 31, 3: 40, 9: 3 } }));
  assert.deepEqual(r.mk, { 10: 3 }, 'only won maps, 0-5'); assert.deepEqual(r.mkOn, { 2: 31 }, 'known worlds, 0-31');
  const g = BP.newGame(26, { mk: 24 }); g.gAcc = 0.5; const back = BP.restore(BP.snap(g)); assert.equal(back.mk, 24); assert.equal(back.gAcc, 0.5); assert.ok(back.mkSp > 1 && back.mkGold > 0);
  assert.equal(BP.restore(Object.assign(BP.snap(BP.newGame(26)), { mk: 99 })).mk, 0, 'a bad mask: no marks');
});

// ---- v1.130.0 (design bug-path-2/boss-combos + ANSWERS): boss escorts, 9 auras, Elders, 7 new combos ----
const mkB = (s, t, d, o) => { const b = BP.addBug(s, t, d, 1, 0); Object.assign(b, o || {}); return b; };
test('bugpath v1.130.0: queue: a boss goes out first, its escort (the group before it) 1 s behind on its road; a 2nd boss in the middle', () => {
  const s = BP.newGame(1); const Q = BP.queueOf(s, 12);   // (review fix 10: Switchback's Queen Ant is wave 12, 10 Ants)
  assert.equal(Q[0].t, 'queen'); assert.equal(Q[0].at, 0);
  assert.equal(Q.length, 11); assert.equal(Q[1].t, 'ant'); assert.equal(Q[1].at, 1, 'the escort 1 s behind'); for (let i = 2; i < 11; i++) assert.ok(Math.abs(Q[i].at - Q[i - 1].at - BP.MAPS[1].waves[11][0][2]) < 1e-9, 'same gaps');
  const r = BP.newGame(22), QR = BP.queueOf(r, 5);   // a 2-gate route map: all on the boss's road
  assert.equal(new Set(QR.map((q) => r.routes[q.path].gate)).size, 1, 'escort on the boss road');
  const bg = BP.newGame(25), QB = BP.queueOf(bg, 12);   // v1.131.1 Big Garage (escortAny): the escort keeps its own gate turns
  assert.equal(QB[0].t, 'mother'); assert.equal(new Set(QB.map((q) => bg.routes[q.path].gate)).size, 2, 'Big Garage: both gates');
  const g = BP.newGame(10), QG = BP.queueOf(g, 20);   // Mole Hill: Hoppers, the Mole, 3 Nurses after
  assert.equal(QG[0].t, 'mole'); assert.equal(QG.slice(-3).map((q) => q.t).join(), 'nurse,nurse,nurse');
  // a 2nd boss right after: in the middle of the same escort (a made-up wave)
  const w = BP.MAPS[1].waves[4]; BP.MAPS[1].waves[4] = [['ant', 6, 1], ['queen', 1, 1], ['stag', 1, 1]];
  try { const Q2 = BP.queueOf(BP.newGame(1), 5); assert.equal(Q2.find((q) => q.t === 'stag').at, 1 + 2.5, 'the middle: 1 + 5 x 1 / 2'); } finally { BP.MAPS[1].waves[4] = w; }
  for (let i = 1; i < QG.length; i++) assert.ok(QG[i].at >= QG[i - 1].at, 'sorted by time');
});
test('bugpath v1.130.0: Elders: the Attic on, and the stage 5 boss map from the Kitchen on; only Stag, Moth Mother, Roach King', () => {
  const on = BP.MAP_IDS.filter((m) => BP.elderOn(m));
  assert.deepEqual(on, [15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]);
  assert.deepEqual(Object.keys(BP.ELDER).sort(), ['king', 'mother', 'stag']);
  const q15 = BP.queueOf(BP.newGame(15), 20), q14 = BP.queueOf(BP.newGame(14), 12), q16 = BP.queueOf(BP.newGame(16), 10);
  assert.ok(q15.find((q) => q.t === 'king').elder && !q14.find((q) => q.t === 'king').elder && q16.find((q) => q.t === 'stag').elder);
  assert.ok(!BP.queueOf(BP.newGame(16), 5).find((q) => q.t === 'queen').elder, 'a Queen Ant is never an Elder');
  const s = BP.newGame(16); s.wave = 9; BP.startWave(s); s.running = true; BP.step(s, 0.05);
  assert.ok(s.bugs[0].t === 'stag' && s.bugs[0].elder, 'the bug keeps it');
  assert.equal(BP.auraKind({ t: 'mother' }), 'flyMarch'); assert.equal(BP.auraKind({ t: 'mother', elder: 1 }), 'dust');
});
test('bugpath v1.130.0: Shield Wall: easy once only; Elder back after 3 s; ticks skip it; bosses get it too', () => {
  const s = BP.newGame(1); s.running = true; s.lives = 999;
  const st = mkB(s, 'stag', 5), a = mkB(s, 'ant', 5.5, { hp: 50, max: 50 }), q = mkB(s, 'queen', 4.6);
  BP.step(s, 0.05); assert.equal(a.sh, 1); assert.equal(q.sh, 1, 'a boss in the ring gets it too'); assert.ok(!st.sh, 'not the Stag himself');
  assert.equal(BP.hit(s, a, 3, 'point'), 0, 'the shield blocks a hit'); assert.equal(a.hp, 50); assert.ok(!a.sh);
  for (let i = 0; i < 80; i++) { a.d = st.d + 0.3; a.pos = BP.posAt(s.paths[0], a.d); BP.step(s, 0.05); }
  assert.ok(!a.sh, 'easy: once only');
  const e = BP.newGame(16); e.running = true; e.lives = 999;
  const es = mkB(e, 'stag', 3, { elder: 1 }), b = mkB(e, 'ant', 3.3, { hp: 50, max: 50 });
  BP.step(e, 0.05); BP.hit(e, b, 3, 'point'); assert.ok(!b.sh);
  for (let i = 0; i < 62; i++) { b.d = es.d + 0.3; b.pos = BP.posAt(e.paths[0], b.d); BP.step(e, 0.05); }
  assert.equal(b.sh, 1, 'Elder: back after 3 s');
  b.burnT = 1; b.burnF = 2; const h0 = b.hp; BP.step(e, 0.05); assert.ok(b.hp < h0 && b.sh === 1, 'a burn tick skips the shield');
});
test('bugpath v1.130.0: March +20% (the bigger of it and a Leader), Flyer March flyers only, Dust hides (Elder), Stampede, War Cry, rings off while gone', () => {
  const s = BP.newGame(28); s.running = true; s.lives = 999;
  const qn = mkB(s, 'queen', 3), a = mkB(s, 'ant', 3.4, { tier: 3 }), b = mkB(s, 'ant', 3.6), far = mkB(s, 'ant', 9);
  const d0 = [a.d, b.d, far.d]; BP.step(s, 0.05);
  assert.ok(Math.abs((b.d - d0[1]) / 0.05 - BP.BUGS.ant.sp * 1.2) < 1e-9, 'March +20% (not +10% + 20%)');
  assert.ok(Math.abs((far.d - d0[2]) / 0.05 - BP.BUGS.ant.sp) < 1e-9);
  const m = BP.newGame(1); m.running = true; m.lives = 999;
  const mm = mkB(m, 'mother', 5), mo = mkB(m, 'moth', 5.4), an = mkB(m, 'ant', 5.2); const md = [mo.d, an.d]; BP.step(m, 0.05);
  assert.ok(mo.aur && mo.aur.flyMarch && !(an.aur && an.aur.flyMarch), 'Flyer March: flyers only');
  assert.ok(Math.abs((an.d - md[1]) / 0.05 - BP.BUGS.ant.sp) < 1e-9);
  const dm = BP.newGame(16); dm.running = true; dm.lives = 999; const em = mkB(dm, 'mother', 6, { elder: 1 }), x = mkB(dm, 'ant', 6.4); BP.step(dm, 0.05);
  assert.ok(BP.hiddenNow(dm, x) && !BP.hiddenNow(dm, em), 'Elder Dust hides bugs near her, not her');
  const r = BP.newGame(21); r.running = true; r.lives = 999; const rh = mkB(r, 'rhino', 2, { chargeCd: 0.01 }), ra = mkB(r, 'ant', 2.4, { slowT: 5, slowF: 0.9 });
  BP.step(r, 0.05); BP.step(r, 0.05); assert.ok(ra.stampT > 0, 'Stampede: a charge'); const r0 = ra.d; BP.step(r, 0.05);
  assert.ok(Math.abs((ra.d - r0) / 0.05 - BP.BUGS.ant.sp * BP.AURAS.stampede.x) < 1e-6, 'x1.5, no slow holds it');
  const w = BP.newGame(26); w.running = true; w.lives = 50; const hq = mkB(w, 'hornet', 1), wa = mkB(w, 'ant', 1.5); BP.step(w, 0.05);
  assert.equal(wa.war, 1); wa.d = w.paths[0].len + 1; const l0 = w.lives; BP.step(w, 0.05); assert.equal(l0 - w.lives, BP.BUGS.ant.bite + 1, 'War Cry: bite +1');
  const u = BP.newGame(10); u.running = true; u.lives = 999; const mole = mkB(u, 'mole', 3, { under: 1 }), ua = mkB(u, 'ant', 3.3); BP.step(u, 0.05);
  assert.ok(!ua.aur, 'a boss under ground has no ring');
});
test('bugpath v1.130.0: Dig Crew, Feast (easy 2 s, Elder 1 s; eaten feeds nothing), Silk Link 30%, Royal Jelly 1.5, Rain halves a Wet ring on the Roof', () => {
  const g = BP.newGame(10); g.running = true; g.lives = 999;
  const mole = mkB(g, 'mole', 8, { digT: 0.01 }), c1 = mkB(g, 'ant', 8.4), c2 = mkB(g, 'hopper', 7.6), fl = mkB(g, 'moth', 8.2);
  BP.step(g, 0.05); BP.step(g, 0.05);
  assert.ok(mole.under > 0 && c1.under > 0 && c2.under > 0 && !(fl.under > 0), 'Dig Crew: ground bugs dig too, not flyers');
  const d1 = c1.d; for (let i = 0; i < 40 && c1.under > 0; i++) BP.step(g, 0.05); assert.ok(c1.d - d1 >= BP.DIG_D, 'they pop up 3 on');
  const k = BP.newGame(14); k.running = true; k.lives = 999; const K = mkB(k, 'king', 4, { hp: 100 });
  const v1 = mkB(k, 'ant', 4.5), v2 = mkB(k, 'ant', 4.6); v1.hp = 0; BP.step(k, 0.05); assert.ok(Math.abs(K.hp - (100 + K.max * 0.04)) < 1e-6, 'Feast +4%');
  v2.hp = 0; BP.step(k, 0.05); assert.ok(Math.abs(K.hp - (100 + K.max * 0.04)) < 1e-6, 'easy: not again within 2 s');
  const ke = BP.newGame(15); ke.running = true; ke.lives = 999; const KE = mkB(ke, 'king', 4, { hp: 100, elder: 1 });
  const e1 = mkB(ke, 'ant', 4.5); e1.hp = 0; BP.step(ke, 0.05); for (let i = 0; i < 20; i++) BP.step(ke, 0.05);
  const e2 = mkB(ke, 'ant', KE.d + 0.4); e2.hp = 0; e2.eaten = 1; const h1 = KE.hp; BP.step(ke, 0.05); assert.equal(KE.hp, h1, 'an eaten bug feeds nothing');
  const e3 = mkB(ke, 'ant', KE.d + 0.4); e3.hp = 0; BP.step(ke, 0.05); assert.ok(KE.hp > h1, 'Elder: again after 1 s');
  const sp = BP.newGame(20); sp.running = true; sp.lives = 999; const SM = mkB(sp, 'smother', 3, { hp: 100, max: 100 }), sa = mkB(sp, 'ant', 3.4, { hp: 50, max: 50 }); BP.step(sp, 0.05);
  BP.hit(sp, SM, 10, 'snipe'); assert.ok(Math.abs(SM.hp - 93) < 1e-6 && Math.abs(sa.hp - 47) < 1e-6, 'Silk Link: 3 of 10 to the bug near her');
  assert.equal(BP.BUGS.hive.healR, 1.5);
  const rf = BP.newGame(26); const qr = mkB(rf, 'queen', 2); assert.equal(BP.auraR(rf, qr), 1.5); qr.wetT = 2; assert.equal(BP.auraR(rf, qr), 0.75, 'Rain + aura: half on the Roof');
  const dk = BP.newGame(1); const qd = mkB(dk, 'queen', 2, { wetT: 2 }); assert.equal(BP.auraR(dk, qd), 1.5, 'not off the Roof');
});
test('bugpath v1.130.0: the 7 new combos', () => {
  // Ink + Lamp: a spark jumps 1.6 between Inked bugs, 1.1 else
  assert.equal(BP.sparkReach({ inkT: 1 }, { inkT: 1 }), 1.6); assert.equal(BP.sparkReach({ inkT: 1 }, {}), 1.1);
  const s = BP.newGame(1, { kit: ['lamp', 'pin', 'ink', 'glue', 'stamp'] }); s.gold = 999; s.running = true; s.lives = 999;
  const L = BP.build(s, 'lamp', 0, 3); s.towers.forEach((t) => { t.cd = t === L ? 0 : 99; });
  const p = s.paths[0], at = (d) => BP.posAt(p, d);
  const a1 = mkB(s, 'ant', 1.5, { hp: 9, max: 9, inkT: 5 }), a2 = mkB(s, 'ant', 2.9, { hp: 9, max: 9, inkT: 5 });
  BP.step(s, 0.05); assert.ok(a1.hp < 9 && a2.hp < 9, 'Ink + Lamp: the spark reached 1.4 away');
  assert.ok(s.cmb && s.cmb.inkLamp, 'the combo event');
  // Sugar + Tack: a point hit on a chewing bug x1.5
  const k = BP.newGame(11); const kb = mkB(k, 'ant', 3, { hp: 10, max: 10, chew: {} }); BP.hit(k, kb, 1, 'point'); assert.equal(kb.hp, 8.5);
  // Burn glows: a burning hidden bug is seen
  const h = BP.newGame(16); const hb = mkB(h, 'ant', 3, { hid: 1 }); assert.ok(!BP.seen(h, hb, 0)); hb.burnT = 1; assert.ok(BP.seen(h, hb, 0));
  // Oil + Fan: an Oiled ground bug is pushed 0.5
  const f = BP.newGame(21, { kit: ['torch', 'fan', 'pin', 'ink', 'lamp', 'stamp'] }); f.gold = 999; f.running = true; f.lives = 999;
  const fan = BP.build(f, 'fan', 2, 4); fan.cd = 0; const fa = mkB(f, 'ant', 5.2, { oilT: 3 }); const fd = fa.d; BP.step(f, 0.05);
  assert.ok(Math.abs((fd - fa.d) - (0.5 - BP.BUGS.ant.sp * 0.05)) < 1e-6, 'Oil + Fan: slides back 0.5');
  // Wet + pebble: a Wet flyer hit by the Slingshot walks 1 s
  const w = BP.newGame(26, { kit: ['sling', 'rod', 'barrel', 'pin', 'ink', 'lamp'] }); w.gold = 999; w.running = true; w.lives = 999;
  const sl = BP.build(w, 'sling', 3, 2); w.towers.forEach((t) => { t.cd = t === sl ? 0 : 99; });
  const wm = mkB(w, 'moth', 3, { hp: 50, max: 50, wetT: 3 }); BP.step(w, 0.05);
  assert.ok(wm.landT > 0.9 && !BP.flies(wm), 'Wet + pebble: it drops');
  // Down + Flytrap: a downed flyer, half the digest
  const d = BP.newGame(6, { kit: ['flytrap', 'sprinkler', 'pin', 'ink', 'lamp', 'stamp'] }); d.gold = 999; d.running = true; d.lives = 999;
  const ft = BP.build(d, 'flytrap', 2, 3); d.towers.forEach((t) => { t.cd = t === ft ? 0 : 99; });
  const dm = mkB(d, 'moth', 3.5, { netT: 5 }); BP.step(d, 0.05);
  assert.ok(dm.hp <= 0 || dm.eaten, 'eaten'); assert.ok(ft.cd > 1.5 && ft.cd < 2.5, 'digest about 2 s, not 4 (' + ft.cd + ')');
});

// ---- v1.132.2 the Coin Dish pays +1 for every kill credited to the tower on it: its hits, and its own statuses' damage
function coinGame(k, ups) {
  const s = BP.newGame(16, { kit: BP.ORDER.slice() }); s.gold = 9999; s.lives = 999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
  const q = BP.posAt(s.paths[0], 6); let sp = null;
  for (let c = 0; c < s.cols && !sp; c++) for (let r = 0; r < s.rows && !sp; r++) if (BP.dist([c + 0.5, r + 0.5], q) < 1.6 && BP.canBase(s, 'coin', c, r)) sp = [c, r];
  BP.placeBase(s, 'coin', sp[0], sp[1]); const t = BP.build(s, k, sp[0], sp[1]); (ups || []).forEach((sd) => BP.upgrade(s, t, sd));
  return { s, t, at: q };
}
const coinPay = (s, f) => { const g0 = s.gold, k0 = s.kills; f(); const kills = s.kills - k0; return s.gold - g0 - kills * BP.BUGS.ant.gold; };
test('bugpath v1.132.2: Coin Dish: +1 for each kill by the tower on it, direct hits and its own damage over time, with a +1 pop', () => {
  for (const k of ['pin', 'ink', 'lamp', 'stamp', 'tack']) {
    const { s } = coinGame(k); for (let i = 0; i < 4; i++) { const b = BP.addBug(s, 'ant', 5.4 + i * 0.3, 1, 0); b.hp = b.max = 1; }
    const pay = coinPay(s, () => { for (let i = 0; i < 600 && s.bugs.length; i++) { s.bugs.forEach((b) => { if (b.d > 7) b.d = 5.5; }); BP.step(s, 0.05); } });
    assert.equal(pay, 4, k + ': 4 kills, +4');
  }
  // Pepper cloud ticks, Acid Glue, a Candle burn, a Sour Cube: the tower whose status killed it
  { const { s, t } = coinGame('pepper'); const b = BP.addBug(s, 'ant', 6, 1, 0); b.hp = 0.04; s.clouds = [{ by: t, x: b.pos[0], y: b.pos[1], r: 1, dps: 1, t: 2, life: 2, slow: 0 }];
    const fx = []; const pay = coinPay(s, () => { BP.step(s, 0.05); fx.push(...s.fx); }); assert.equal(pay, 1, 'a pepper cloud kill pays'); assert.ok(fx.some((f) => f.k === 'coinPlus' && f.v === 1), 'the +1 pop'); }
  { const { s, t } = coinGame('glue'); const b = BP.addBug(s, 'ant', 6, 1, 0); b.hp = 0.05; b.acid = 2; b.acidT = 1; b.acidBy = t; t.cd = 99;
    assert.equal(coinPay(s, () => BP.step(s, 0.05)), 1, 'an acid kill pays'); }
  { const { s, t } = coinGame('candle'); const b = BP.addBug(s, 'ant', 6, 1, 0); b.hp = 0.05; BP.burnIt(s, b, Object.assign(BP.stats(t), { by: t }));
    assert.equal(b.burnBy, t); assert.equal(coinPay(s, () => BP.step(s, 0.05)), 1, 'a Candle burn kill pays the Candle'); }
  { const { s } = coinGame('pin'); const b = BP.addBug(s, 'ant', 6, 1, 0); b.hp = 0.01; b.burnT = 2; b.burnF = 1; s.towers[0].cd = 99;
    assert.equal(coinPay(s, () => BP.step(s, 0.05)), 0, 'a stove ring burn is nobody\'s'); }
  { const { s, t } = coinGame('glue'); const b = BP.addBug(s, 'ant', 6, 1, 0); b.hp = 0.05; t.cd = 99;   // a plain Glue slow: no kill credit
    b.acid = 2; b.acidT = 1; assert.equal(coinPay(s, () => BP.step(s, 0.05)), 0, 'acid from no tower pays nothing'); }
});
test('bugpath v1.132.2: a Mirror bounce kill is the Mirror\'s (a Coin Dish under it pays)', () => {
  const s = BP.newGame(16, { ch: 1, kit: BP.ORDER.slice() }); s.gold = 9999; s.lives = 999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
  const L = BP.build(s, 'lamp', 3, 11); BP.placeBase(s, 'coin', 5, 10); const M = BP.build(s, 'mirror', 5, 10);
  const b1 = BP.addBug(s, 'ant', 2, 1, 0); b1.hp = b1.max = 50; const b2 = BP.addBug(s, 'ant', 4.5, 1, 0); b2.hp = 0.5;   // b2 is out of the Lamp's reach: only the bounce hits it
  L.cd = 0; const g0 = s.gold; BP.step(s, 0.05);
  assert.equal(b2.killer, M, 'killed by the bounce: the Mirror'); assert.equal(s.gold - g0, BP.BUGS.ant.gold + 1, 'kill gold + 1');
});

// ---- v1.133.0 the support sides (b): Ink Well, Lens, Bee Keeper
test('bugpath v1.133.0: Ink Well: its blot marks bugs; each hit on one does +100% up to +4 (v1.155.0, was +2; not ticks); 2 s; a plain blot does not', () => {
  const s = BP.newGame(1); s.gold = 9999; s.running = true; s.lives = 999;
  const ink = BP.build(s, 'ink', 0, 3); BP.upgrade(s, ink); BP.upgrade(s, ink, 'b');
  assert.equal(BP.FORKS.ink.b.name, 'Ink Well'); assert.equal(BP.stats(ink).well, 1);
  s.towers.forEach((t) => { t.cd = 0; });
  const b = BP.addBug(s, 'ant', 4, 1, 0); b.hp = b.max = 50; BP.step(s, 0.05);
  assert.ok(b.wellT > 1.9, 'marked by the Well blot');
  const h = b.hp; BP.hit(s, b, 2, 'point'); assert.equal(h - b.hp, 4, 'a hit of 2 does 4'); assert.deepEqual([BP.WELL, BP.WELL_MAX], [1, 4]);
  const h1 = b.hp; BP.hit(s, b, 1, 'point'); assert.equal(h1 - b.hp, 2, 'a needle of 1 does 2 (was 3)');
  const h6 = b.hp; BP.hit(s, b, 6, 'blast'); assert.equal(h6 - b.hp, 10, 'a hit of 6 does 6 + 4 (the cap)');
  const h2 = b.hp; b.burnT = 1; b.burnF = 1; BP.step(s, 0.05); assert.ok(h2 - b.hp < 1, 'a burn tick gets no +1');
  const p = BP.newGame(1); p.gold = 9999; p.running = true; const pl = BP.build(p, 'ink', 0, 3); pl.cd = 0;
  const c = BP.addBug(p, 'ant', 4, 1, 0); c.hp = c.max = 50; BP.step(p, 0.05); assert.ok(c.inkT > 0 && !(c.wellT > 0), 'a plain blot: Inked, no Well');
  const hc = c.hp; BP.hit(p, c, 2, 'point'); assert.equal(hc - c.hp, 2);
  b.wellT = 0.01; BP.step(s, 0.05); const h3 = b.hp; BP.hit(s, b, 2, 'point'); assert.equal(h3 - b.hp, 2, 'gone after 2 s');
});
test('bugpath v1.133.0: Lens: towers within 1.5 get +0.3 range; not Mirrors, not itself; the best one, no stacking; webbed: none', () => {
  const s = BP.newGame(16, { ch: 1, kit: BP.ORDER.slice() }); s.gold = 9999;
  const pin = BP.build(s, 'pin', 5, 11), far = BP.build(s, 'pin', 8, 0), lamp = BP.build(s, 'lamp', 6, 10), r0 = BP.runStats(s, pin).range, l0 = BP.runStats(s, lamp).range;
  const L = BP.build(s, 'mirror', 5, 10); BP.upgrade(s, L); BP.upgrade(s, L, 'b'); assert.equal(BP.FORKS.mirror.b.name, 'Lens');
  const up = (v) => Math.round((v + 0.3) * 100) / 100;
  assert.equal(BP.runStats(s, pin).range, up(r0)); assert.equal(BP.runStats(s, lamp).range, up(l0), 'a Lamp near too');
  assert.equal(BP.runStats(s, far).range, BP.stats(far).range, 'out of reach: none');
  const L2 = BP.build(s, 'mirror', 6, 11); BP.upgrade(s, L2); BP.upgrade(s, L2, 'b');
  assert.equal(BP.lensAt(s, L2), 0, 'no Lens on a Mirror'); assert.equal(BP.lensAt(s, L), 0, 'nor on itself');
  assert.equal(BP.runStats(s, pin).range, up(r0), 'two Lenses: no stacking');
  L.webT = 2; L2.webT = 2; assert.equal(BP.runStats(s, pin).range, r0, 'webbed Lenses give none');
});
test('bugpath v1.133.0: Bee Keeper: towers within 2 pay 15% less for upgrades (not itself, no stacking); Head Keeper 20%; old saves on b get it', () => {
  const s = BP.newGame(26, { kit: ['honey', 'pin', 'ink', 'lamp', 'stamp', 'rod'] }); s.gold = 9999;
  const H = BP.build(s, 'honey', 3, 4); BP.upgrade(s, H); BP.upgrade(s, H, 'b'); assert.equal(BP.FORKS.honey.b.name, 'Bee Keeper');
  const ink = BP.build(s, 'ink', 4, 4), far = BP.build(s, 'ink', 8, 0);
  const base = BP.TOWERS.ink.ups[0].cost;
  assert.equal(BP.upCost(ink, s), Math.round(base * 0.85)); assert.equal(BP.upCost(far, s), base, 'out of reach: full price');
  const g = s.gold; BP.upgrade(s, ink); assert.equal(g - s.gold, Math.round(base * 0.85)); assert.equal(ink.spent, BP.TOWERS.ink.cost + Math.round(base * 0.85), 'sell counts what was paid');
  const H2 = BP.build(s, 'honey', 5, 4); if (H2) { BP.upgrade(s, H2); BP.upgrade(s, H2, 'b'); assert.equal(BP.keeperAt(s, ink), 0.15, 'no stacking'); }
  const t2 = BP.newGame(26, { kit: ['honey', 'pin', 'ink', 'lamp', 'stamp', 'rod'], tree: { 'honey:0': 'a', 'honey:1': 'b' } }); t2.gold = 9999;
  const K = BP.build(t2, 'honey', 3, 4); BP.upgrade(t2, K); BP.upgrade(t2, K, 'b'); assert.equal(BP.runStats(t2, K).keeper, 0.2, 'Head Keeper 20%'); assert.equal(BP.stats(K).keeperR, 2.2, 'Long Reach +0.2');
  const run = BP.snap(s); const back = BP.restore(JSON.parse(JSON.stringify(run))); const HB = back.towers.find((t) => t.k === 'honey' && t.fork === 'b');
  assert.ok(HB && BP.stats(HB).keeper === 0.15, 'a saved side b is the Bee Keeper');
});

// ---- v1.133.1 respec one branch
test('bugpath v1.133.1: respecBranch: only that branch back, 70% of its cost (floor), other branches kept; Common counts; save round-trip', () => {
  const sv = BP.blankSave(); sv.crumbs = 1000;
  ['common', 'pin', 'ink'].forEach((br) => { BP.buyRow(sv, br, 0, 'a'); BP.buyRow(sv, br, 1, 'b'); });
  BP.buyRow(sv, 'pin', 2, 'a');
  const c0 = sv.crumbs, pinCost = BP.ROW_COST[0] + BP.ROW_COST[1] + BP.ROW_COST[2];
  assert.equal(BP.branchSpent(sv.tree, 'pin'), pinCost);
  const back = BP.respecBranch(sv, 'pin');
  assert.equal(back, Math.floor(pinCost * BP.RESPEC)); assert.equal(sv.crumbs, c0 + back);
  assert.ok(!sv.tree['pin:0'] && !sv.tree['pin:1'] && !sv.tree['pin:2'], 'the Pin rows are gone');
  assert.equal(sv.tree['ink:0'], 'a'); assert.equal(sv.tree['ink:1'], 'b'); assert.equal(sv.tree['common:1'], 'b', 'other branches kept');
  assert.equal(BP.respecBranch(sv, 'pin'), 0, 'nothing bought: nothing back');
  const cb = BP.respecBranch(sv, 'common'); assert.equal(cb, Math.floor((BP.ROW_COST[0] + BP.ROW_COST[1]) * BP.RESPEC), 'Common is a branch too');
  const rt = BP.readSave(JSON.stringify(sv)); assert.deepEqual(rt.tree, { 'ink:0': 'a', 'ink:1': 'b' }); assert.equal(rt.crumbs, sv.crumbs, 'save round-trip');
  const all = BP.respec(rt); assert.equal(all, Math.floor((BP.ROW_COST[0] + BP.ROW_COST[1]) * BP.RESPEC)); assert.deepEqual(rt.tree, {}, 'Respec all still clears everything');
});

// v1.136.0 kit aid (design bug-path-2/kit-aid, the user's rulings): the loadout's threat chips, from the stage's real queue
test('bugpath v1.136.0: kit aid chips (Hidden = a Lamp or the Magnifier only; counts from the queue; marks count)', () => {
  const ST = BP.MAP_IDS.find((m) => BP.MAPS[m].name === 'Stove');
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.k, r]));
  const bad = by(BP.kitAid(null, ST, ['tack', 'pepper', 'ink', 'stamp', 'sugar', 'flytrap'], 0));
  assert.deepEqual(Object.keys(bad), ['fly', 'shell', 'hide', 'fast', 'heal', 'boss', 'fboss', 'web', 'stink', 'click', 'gnaw', 'spray'], '7 chips (v1.147.1: Ground boss, Flyer boss) + 5 trouble-bug chips (v1.149.0), no aura chip');
  assert.deepEqual([bad.fly.st, bad.shell.st, bad.hide.st, bad.fast.st, bad.heal.st, bad.boss.st, bad.fboss.st], ['no', 'ok', 'no', 'ok', 'ok', 'ok', 'no'], 'Stamp hits the ground bosses, nothing the Moth Mother');
  assert.deepEqual([bad.fly.n, bad.shell.n, bad.hide.n, bad.fast.n, bad.heal.n, bad.boss.n, bad.fboss.n], [10, 14, 22, 84, 3, 2, 1], 'the counts (v1.149.0: 17 hidden, with the riders; v1.150.0: Stove Elites, every 2nd hidden, 22)');
  assert.deepEqual(bad.heal.who, ['pepper', 'ink', 'flytrap'], 'v1.147.1 Healers: Pepper, Ink (Inked: no healing), Flytrap (eats Nurses)');
  assert.deepEqual(bad.shell.who, ['ink', 'stamp', 'flytrap'], 'Shells: a real hit, or the Flytrap (not the Sugar Cube)');
  const good = by(BP.kitAid(null, ST, ['tack', 'pepper', 'pin', 'ink', 'glue', 'lamp'], 0));
  assert.equal(good.hide.st, 'ok'); assert.deepEqual(good.hide.who, ['pin', 'lamp'], 'v1.147.1 the Pin counts (Big Needle sees)'); assert.deepEqual(good.fboss.who, ['pin', 'lamp']); assert.equal(good.boss.st, 'ok', 'v1.143.0: Glue counts (Glue Mark)'); assert.deepEqual(good.boss.who, ['glue']);
  assert.equal(by(BP.kitAid(null, ST, ['tack', 'pepper', 'pin', 'ink', 'lamp'], 0)).boss.st, 'no', 'no hit of 6+, no Glue');
  // Hidden: other seeing upgrades do not count (the Pin's Big Needle does, v1.147.1); the Magnifier counts once its world is open
  assert.equal(by(BP.kitAid(null, ST, ['tack'], 0)).hide.st, 'no', 'seeing upgrades do not count');
  const sv = BP.blankSave(); for (const m of BP.MAP_IDS) sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 };
  assert.ok(BP.ownedBases(sv).includes('mag'));
  const mg = by(BP.kitAid(sv, ST, ['tack'], 0)).hide; assert.equal(mg.st, 'ok'); assert.deepEqual(mg.who, ['base:mag']);
  // 'none': no owned tower could answer it yet (the Garden has no Pepper Shaker): not red; red once one is owned
  const gs = BP.blankSave(); BP.WORLDS[0].stages.forEach((m) => { gs.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; });
  // (v1.147.1: the Ink Pot and the Flytrap answer Healers; v1.146.0 the Factory too)
  const LAWN = BP.MAP_IDS.find((m) => BP.MAPS[m].name === 'Lawn'), gl = by(BP.kitAid(gs, LAWN, ['sprinkler', 'stamp'], 0));
  assert.equal(gl.heal.st, 'no', 'Healers on the Garden: the Ink Pot, Flytrap and Factory are owned: red'); assert.equal(by(BP.kitAid(gs, LAWN, ['sprinkler', 'factory'], 0)).heal.st, 'ok'); assert.equal(gl.hide.st, 'no', 'the Lamp is owned: red');
  assert.equal(by(BP.kitAid(gs, LAWN, ['sprinkler', 'ink'], 0)).heal.st, 'ok', 'an Ink Pot answers');
  // Quick Feet (mark 8) makes more bugs Fast; no picks: every chip red (every stage today has all 6 threats, so none is grey)
  { const MK = globalThis.BugPathData.MARK_K, k1 = MK[1]; MK[1] = 3.2; try { assert.ok(by(BP.kitAid(null, 1, [], 8)).fast.n > by(BP.kitAid(null, 1, [], 0)).fast.n, 'Quick Feet counts'); } finally { MK[1] = k1; } }   // (v1.144.0 the Desk's MARK_K is 1.47 now: +7%, no bug crosses 1.5; checked at the old 3.2)
  const off = BP.kitAid(null, ST, [], 0).filter((r) => r.n).map((r) => r.st); assert.ok(off.every((x) => x === 'no'), 'no picks: every threat red');
  assert.ok(BP.MAP_IDS.every((m) => BP.kitAid(null, m, [], 0).slice(0, 7).every((r) => r.n > 0 || (r.k === 'fboss' && [9, 14, 24].includes(m)) || (m === 1 && ['hide', 'heal', 'fboss'].includes(r.k)))), 'every stage has all 7 threats (no flyer boss on 9, 14, 24; review fix 10: Switchback has no Shades, Nurses or flying boss)');
});

// ---- v1.139.0 support cost cuts, packs, Glue Mark, the slow Stamp (design bug-path-2/support-clusters, boss-answers)
test('bugpath v1.139.0: support towers cost less (build, level 2, both forks); Lamp, Honey, Flytrap, Pepper the same', () => {
  const want = { glue: [45, 40, 70, 70], sprinkler: [55, 40, 70, 70], fan: [55, 40, 70, 70], barrel: [55, 40, 70, 70], sugar: [30, 30, 55, 55], candle: [50, 45, 70, 70], mirror: [50, 45, 70, 70],
    lamp: [80, 60, 100, 100], honey: [80, 60, 90, 80], flytrap: [80, 60, 90, 90], pepper: [100, 90, 120, 120] };
  for (const k in want) assert.deepEqual([BP.TOWERS[k].cost, BP.TOWERS[k].ups[0].cost, BP.FORKS[k].a.cost, BP.FORKS[k].b.cost], want[k], k);
  const s = liveGame(26); const t = BP.build(s, 'glue', ...onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'glue')));
  assert.equal(t.spent, 45); assert.equal(BP.upCost(t, s), 40); BP.upgrade(s, t); assert.equal(BP.upCost(t, s, 'a'), 70); assert.equal(BP.upCost(t, s, 'b'), 70);
});
test('bugpath v1.139.0: the Stamp hits twice as hard, half as often (base, Heavy Stamp, Quake, Big Boot; tree boxes x2)', () => {
  const st = (lvl, fork, tree) => BP.stats({ k: 'stamp', lvl, fork, mods: BP.treeMods(tree || {}) });
  assert.deepEqual([st(0).dmg, st(0).rate, st(1).dmg, st(1).rate], [16, 4, 28, 4]);
  assert.deepEqual([st(2, 'a').dmg, st(2, 'a').rate, st(2, 'a').splash], [28, 3.4, 0.8], 'Quake');
  assert.deepEqual([st(2, 'b').dmg, st(2, 'b').rate, st(2, 'b').bossX], [36, 4.4, 0.5], 'Big Boot');
  [[st(0), 8, 2], [st(1), 14, 2], [st(2, 'a'), 14, 1.7], [st(2, 'b'), 18, 2.2]].forEach(([x, d, r], i) => assert.ok(Math.abs(x.dmg / x.rate - d / r) < 1e-9, 'the same damage a second as before ' + i));
  assert.deepEqual([st(0, 0, { 'stamp:0': 'a' }).dmg, st(0, 0, { 'stamp:0': 'a', 'stamp:1': 'b' }).rate], [18, 3.8], 'Hard Stamp +2, Quick Stamp 0.2 s');
  // one Stamp, a line of Ants in reach: one hit every 4 s, so 2 shots in 4.5 s
  const s = liveGame(1), p = BP.posAt(s.paths[0], 3), sq = onSq(s, (c, r) => BP.canBuild(s, c, r, null, 'stamp') && BP.dist([c + 0.5, r + 0.5], p) < 1.2), t = BP.build(s, 'stamp', ...sq);
  const ants = [0, 1, 2, 3, 4].map(() => put(s, 'ant', 3));
  for (let i = 0; i < 90; i++) { BP.step(s, 0.05); ants.forEach((a) => { a.d = 3; a.pos = p; }); }
  assert.equal(t.n, 2, 'two shots in 4.5 s (at 0 and 4 s)'); assert.equal(ants.filter((a) => a.hp <= 0).length, 2, 'one Ant a shot: the rest walk on');
});
test('bugpath v1.139.0: Glue Mark: a glued boss takes +55% from every hit (v1.155.0, was +75%); not glued or not a boss: no mark', () => {
  assert.equal(BP.GLUE_MARK, 0.55);
  let { s, b } = oneBug('queen'); BP.hit(s, b, 4, 'blast'); assert.equal(b.hp, 96, 'not glued: 4');
  ({ s, b } = oneBug('queen', { glueT: 1 })); BP.hit(s, b, 4, 'blast'); assert.ok(Math.abs(b.hp - (100 - 6.2)) < 1e-9, 'glued: 4 x 1.55 = 6.2');
  ({ s, b } = oneBug('ant', { glueT: 1 })); BP.hit(s, b, 4, 'blast'); assert.equal(b.hp, 96, 'not a boss');
  ({ s, b } = oneBug('queen', { slowT: 1, slowF: 0.3 })); BP.hit(s, b, 4, 'blast'); assert.equal(b.hp, 96, 'another slow (Sticky Ink, Dent) is no Glue Mark');
  // a Glue tower glues the boss, then a Pin hit is x1.55
  const g = liveGame(1), p = BP.posAt(g.paths[0], 3); BP.build(g, 'glue', ...onSq(g, (c, r) => BP.canBuild(g, c, r, null, 'glue') && BP.dist([c + 0.5, r + 0.5], p) < 1.2)); const q = put(g, 'queen', 3); q.hp = q.max = 100; BP.step(g, 0.05); assert.ok(q.glueT > 0, 'the Glue tower glues her');
  const h = q.hp; BP.hit(g, q, 2, 'point'); assert.ok(Math.abs(h - q.hp - 3.1) < 1e-9);
});
test('bugpath v1.139.0: packs: from 40% of a stage, not on the Desk, 2 groups start at one time; boss and escort alone', () => {
  assert.equal(BP.PACK_FROM, 0.4);
  for (const m of [1, 2, 3, 4, 5]) for (let w = 1; w <= BP.MAPS[m].waves.length; w++) assert.deepEqual(BP.packList(m, w), [], 'no packs on the Desk ' + m + ':' + w);
  for (const m of BP.MAP_IDS.filter((x) => x > 5)) {
    const N = BP.MAPS[m].waves.length, from = Math.ceil(0.4 * N) + 1;
    assert.equal(from, N === 12 ? 6 : 9);
    for (let w = 1; w <= N; w++) {
      const P = BP.packList(m, w), G = BP.MAPS[m].waves[w - 1];
      if (w < from) assert.deepEqual(P, [], m + ':' + w + ' too early');
      P.forEach(([a, b]) => { assert.ok(!BP.BUGS[a[0]].boss && !BP.BUGS[b[0]].boss); const i = G.indexOf(b); assert.ok(!(G[i + 1] && BP.BUGS[G[i + 1][0]].boss), 'an escort never packs'); });
      assert.ok(P.length <= Math.floor(G.length / 2));
    }
  }
  // Lawn wave 6: Moths (group 1) and Hoppers (group 2) start at 0, each with its own gaps; the 3rd group 1.5 s after the pack ends
  const G = BP.MAPS[6].waves[5]; assert.deepEqual(BP.packList(6, 6), [[G[0], G[1]]]);
  const s = BP.newGame(6); s.wave = 5; const Q = BP.queueOf(s, 6), first = (k) => Q.filter((q) => q.t === k).map((q) => q.at);
  assert.equal(first(G[0][0])[0], 0); assert.equal(first(G[1][0])[0], 0);
  assert.ok(Math.abs(first(G[1][0])[1] - G[1][2]) < 1e-9, 'own gaps');
  const end = Math.max(G[0][1] * G[0][2], G[1][1] * G[1][2]); if (G[2]) assert.ok(Math.abs(first(G[2][0])[0] - (end + 1.5)) < 1e-9, 'the next group after the pack');
  assert.ok(Q.filter((q) => q.t === G[0][0] || q.t === G[1][0]).every((q) => q.pk === 1), 'pack id on its bugs');
  // the next-wave list: a pack's rows sit together, top / end; TOGETHER words in the row label
  const L = BP.waveList(s); assert.deepEqual(L.rows.filter((r) => r.pack).map((r) => r.pack)[0], 'top'); assert.equal(L.rows.filter((r) => r.pack).slice(-1)[0].pack, 'end');
  // during the wave, a pack with only one kind left is a plain row
  BP.startWave(s); s.queue = s.queue.filter((q) => q.t !== G[0][0]); assert.ok(BP.waveList(s).rows.every((r) => !r.pack));
});
test('bugpath v1.139.0: Garden health x1.05 (then the retune: Pond Edge, Hose Line x0.95, Mole Hill x1.05)', () => {
  const was = [0.9595, 1.713, 0.99756, 0.78057, 1.07], re = [1, 0.85, 0.95 * 0.97 * 0.9312 * 0.88, 0.95 * 1.1 * 0.93 * 0.97 * 1.015464, 1.05 * 0.9 * 0.85];   // v1.155.0 anti-air: 7 x0.85, 8 x0.88, 9 x0.985, 10 x0.85   // v1.149.0 trouble bugs: 8 x0.9312, 9 x0.93   // v1.143.0 bans retune: 8 x0.97, 9 x1.1, 10 x0.9
  [6, 7, 8, 9, 10].forEach((m, i) => assert.ok(Math.abs((BP.MAPS[m].chHp || BP.MAPS[m].hp) / (1.25 * was[i] * re[i]) - 1.05) < 1e-5, BP.MAPS[m].name));
});

// v1.140.0 Challenge mode (challenge.js; design offline-apps-design/bug-path-2/challenge, proofs/): each Desk stage's
// proven plan must still win with all 20 lives. A balance change that breaks a challenge fails here: find a new plan
// (the design's solver/search.js) or change the kit, and update CHALLENGES.
const allSave = () => { const best = {}; for (const m of BP.MAP_IDS) best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; return Object.assign(BP.blankSave(), { best }); };
const CHS = Object.keys(BP.CHALLENGES).map(Number);   // v1.157.0 every challenge stage (Desk 1-5, then worlds 2-6)
for (const m of CHS) test(`bugpath v1.140.0: the ${BP.MAPS[m].name} challenge plan wins with all 20 lives (gold)`, () => {
  const s = BP.chPlay(m);
  assert.ok(!s.chFail, 'every plan step can be done');
  assert.ok(s.won && s.lives === 20, `won ${s.won}, lives ${s.lives}`);
  assert.equal(s.ch, m);
});
test('bugpath v1.140.0: challenge kits: 6 towers, no Pin, Stamp or Lamp, a Magnifier; the run starts fixed', () => {
  for (const m of [1, 2, 3, 4, 5]) {
    const C = BP.CHALLENGES[m];
    assert.equal(new Set(C.kit).size, 6); assert.ok(C.kit.every((k) => BP.TOWERS[k] && !['pin', 'stamp', 'lamp'].includes(k)), m + ' kit');
    assert.deepEqual(C.bases, ['mag']); assert.ok(C.kit.every((k) => C.job[k]), m + ' a job a tower');
    assert.ok(C.plan.every((p) => p[0] >= 1 && p[0] <= (BP.MAPS[m].chWaves || BP.MAPS[m].waves).length && 'bums'.includes(p[1])), m + ' plan steps');
    const s = BP.newChallenge(m);
    assert.equal(s.gold, 180); assert.equal(s.lives, 20); assert.deepEqual(s.kit, C.kit); assert.deepEqual(s.tree, {}); assert.equal(s.mk, 0); assert.deepEqual(s.chBases, ['mag']);
  }
  assert.deepEqual(BP.CHALLENGES[3].kit, ['torch', 'fan', 'flytrap', 'sling', 'pepper', 'ink'], 'Two Gates: Pepper, not Sprinkler');
});
// v1.157.0 world challenges (design offline-apps-design/bug-path-2/challenge/worlds): one on every stage of worlds 2-6.
// Each kit: 6 towers, at least one of its world's own, a fair answer to every threat (2+ towers or bases: the kit-aid
// chip rules, and for Hidden also the Magnifier, Snap Trap, Pepper Shaker and Candle), no two alike in a world.
test('bugpath v1.157.0: world challenges: a stage each, own-world towers, 2+ answers to every threat, bans do not apply', () => {
  const ids = []; for (const w of BP.WORLDS) if (w.stages.some((m) => BP.CHALLENGES[m])) ids.push(...w.stages);
  assert.deepEqual(CHS, ids, 'a world with challenges has one on every stage'); assert.ok(CHS.length >= 15, 'worlds 2 and 3 at least');
  const HIDE_X = ['trap', 'pepper', 'candle'], names = new Set();
  for (const m of CHS.filter((x) => x > 5)) {
    const C = BP.CHALLENGES[m], w = BP.worldOf(m).id;
    assert.equal(new Set(C.kit).size, 6, m + ' 6 towers'); assert.ok(C.kit.every((k) => BP.TOWERS[k] && C.job[k]), m + ' a job a tower');
    assert.ok(C.kit.some((k) => BP.TOWER_WORLD[k] === w), m + ': one of its own world\u2019s towers');
    assert.ok(C.kit.every((k) => !BP.TOWERS[k].rooms || BP.TOWERS[k].rooms.includes(w)), m + ': the Sniper only where it may stand');
    assert.ok(C.bases.length && C.bases.every((b) => BP.BASE_ORDER.includes(b)) && C.bases.includes('mag'), m + ' bases');
    assert.ok(!names.has(C.name)); names.add(C.name);
    BP.kitAid(null, m, C.kit, 0).filter((a) => a.n).forEach((a) => {
      let who = a.who.filter((x) => !/^base:/.test(x)); if (a.k === 'hide') who = who.concat(C.kit.filter((k) => HIDE_X.includes(k)), ['base:mag']);
      assert.ok(new Set(who).size >= 2, BP.MAPS[m].name + ': ' + a.name + ' has ' + who.join(','));
    });
    const s = BP.newChallenge(m); assert.deepEqual(s.kit, C.kit); assert.deepEqual(s.chBases, C.bases); assert.equal(s.cap, C.cap);
  }
  for (const w of BP.WORLDS.slice(1).filter((x) => BP.CHALLENGES[x.stages[0]])) { const ks = w.stages.map((m) => BP.CHALLENGES[m].kit.slice().sort().join()); assert.equal(new Set(ks).size, 5, w.name + ': 5 different kits'); }
  // bans are for stage runs: Hose Line bans the Slingshot, its challenge has one
  assert.ok(BP.BANS[9].some((b) => (b[0] || b.k) === 'sling') && BP.CHALLENGES[9].kit.includes('sling') && BP.newChallenge(9).kit.includes('sling'));
  const sv = allSave(); assert.equal(BP.chState(sv, 9), 'open', 'every world open: the Hose Line challenge is open');
  const g = allSave(); for (const m of [16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30]) delete g.best[m];   // no Garage, no Roof
  assert.equal(BP.chState(g, 6), 'towers', 'Lawn needs the Storm Rod (the Roof)'); assert.ok(BP.chNeed(g, 6).includes('rod'));
  assert.deepEqual(BP.chCount(sv, [6, 7, 8, 9, 10]), { gold: 0, silver: 0, open: 5 }, 'a world\u2019s count');
});
// v1.144.1 the tower limit: each challenge has a cap (towers on the board at once; bases do not count; a sell or an
// eaten Sugar Cube frees a slot). Every plan step stays under it, and a build at the cap is refused.
test('bugpath v1.144.1: challenge tower limits: a cap a stage, the plans keep to it, a build at the cap is refused', () => {
  const caps = CHS.map((m) => BP.CHALLENGES[m].cap);
  assert.ok(caps.every((c) => Number.isInteger(c) && c >= 4 && c <= 14), 'caps ' + caps);
  for (const m of CHS) {
    const C = BP.CHALLENGES[m], s = BP.newChallenge(m, BP.chKeyTree(m)),   /* combo-balance: a key row's proof has its key box */ P = C.plan.slice(); let peak = 0;
    assert.equal(s.cap, C.cap);
    while (!s.over) {
      while (P.length && P[0][0] <= s.wave + 1) { assert.ok(BP.chApply(s, P.shift()), m + ' step'); peak = Math.max(peak, s.towers.length); }
      BP.startWave(s); while (s.running && !s.over) BP.step(s, 0.05);
    }
    assert.ok(s.won && s.lives === 20 && peak <= C.cap, m + ': peak ' + peak + ' of ' + C.cap);
    assert.ok(new Set(C.plan.filter((p) => p[1] === 'b').map((p) => p[4])).size >= (m <= 5 ? 6 : 4), m + ': the plan builds all 6 kit towers (a world plan 4 at least: Trunk Room needs no Snap Trap or Flytrap)');
  }
  const s = BP.newChallenge(4); s.gold = 9999; let n = 0;
  for (let r = 0; r < s.rows && n < s.cap; r++) for (let c = 0; c < s.cols && n < s.cap; c++) if (BP.build(s, 'sling', c, r)) n++;
  assert.equal(s.towers.length, s.cap); assert.ok(BP.atCap(s));
  let free = null; for (let r = 0; r < s.rows && !free; r++) for (let c = 0; c < s.cols && !free; c++) if (BP.canBuild(s, c, r, null, 'sling') && BP.canBase(s, 'mag', c, r)) free = [c, r];
  assert.equal(BP.build(s, 'sling', free[0], free[1]), null, 'at the cap: no build');
  assert.ok(BP.placeBase(s, 'mag', free[0], free[1]), 'a base does not count');
  BP.sell(s, s.towers[0]); assert.ok(!BP.atCap(s)); assert.ok(BP.build(s, 'sling', free[0], free[1]), 'a sell frees a slot');
  const g = BP.newGame(4, {}); g.gold = 9999; let k = 0;
  for (let r = 0; r < g.rows; r++) for (let c = 0; c < g.cols; c++) if (BP.build(g, g.kit[0], c, r)) k++;
  assert.ok(k > 13 && !BP.atCap(g), 'a stage run has no limit');
});
test('bugpath v1.140.0: challenge unlock: 3 stars on the stage and every kit tower owned', () => {
  const blank = BP.blankSave();
  assert.equal(BP.chState(blank, 1), 'stars'); assert.equal(BP.chState(blank, 6), 'stars'); assert.equal(BP.chState(blank, 99), null);
  const desk = BP.blankSave(); for (const m of [1, 2, 3, 4, 5]) desk.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 };
  assert.equal(BP.chState(desk, 2), 'towers'); assert.ok(BP.chNeed(desk, 2).includes('rod'));
  const two = allSave(); two.best[5] = { won: true, wave: 20, lives: 12 };
  assert.equal(BP.chState(two, 5), 'stars', '2 stars: locked');
  assert.equal(BP.chState(two, 2), 'open'); assert.ok(BP.chOpen(two, 2));
  const till = allSave(); for (const m of [16, 17, 18, 19, 20]) delete till.best[m];   // the Attic not 10-starred: no Garage, no Roof
  assert.equal(BP.chState(till, 3), 'towers'); assert.equal(BP.chState(till, 1), 'open', 'Switchback: Attic towers only');
});
test('bugpath v1.140.0: challenge flags pay once a tier (silver 20, gold 20 more); a lost try opens 1 more hint', () => {
  const sv = allSave(), run = (lives, won) => Object.assign(BP.newChallenge(2), { over: true, won, lives });
  assert.equal(BP.chHints(sv, 2), 2);
  let r = BP.payChallenge(sv, run(0, false));
  assert.deepEqual([r.tier, r.crumbs, r.hint], [0, 0, true]); assert.equal(BP.chHints(sv, 2), 3); assert.equal(BP.chState(sv, 2), 'open');
  r = BP.payChallenge(sv, run(17, true)); assert.deepEqual([r.tier, r.crumbs], [1, 20]); assert.equal(BP.chState(sv, 2), 'silver');
  r = BP.payChallenge(sv, run(15, true)); assert.equal(r.crumbs, 0, 'silver again: nothing');
  r = BP.payChallenge(sv, run(20, true)); assert.deepEqual([r.tier, r.crumbs], [2, 20]); assert.equal(BP.chState(sv, 2), 'gold');
  r = BP.payChallenge(sv, run(20, true)); assert.equal(r.crumbs, 0); assert.equal(sv.crumbs, 40);
  const once = run(20, true); BP.payChallenge(sv, once); assert.equal(BP.payChallenge(sv, once), null, 'a run pays once');
  const g = allSave(); assert.equal(BP.payChallenge(g, run(20, true)).crumbs, 40, 'gold first: both tiers');
  assert.equal(BP.payChallenge(g, Object.assign(BP.newGame(2), { over: true, won: true, lives: 20 })), null, 'a stage run is not a challenge');
  const back = BP.readSave(JSON.stringify(sv)); assert.deepEqual(back.chal, { 2: { f: 2, l: 1 } });
  const bad = BP.readSave(JSON.stringify({ v: 2, best: {}, chal: { 1: { f: 7, l: -2 }, 3: { f: 1, l: 4 }, 6: { f: 2 }, 31: { f: 2 }, x: 1 } }));
  assert.deepEqual(bad.chal, { 3: { f: 1, l: 4 }, 6: { f: 2, l: 0 } });
  assert.equal(BP.chHints(Object.assign(allSave(), { chal: { 2: { f: 0, l: 99 } } }), 2), BP.CHALLENGES[2].plan.length, 'no more hints than steps');
});
test('bugpath v1.140.0: challenge hints say the plan step in words', () => {
  assert.equal(BP.chHint(1, 0).text, 'Before wave 1: a Sugar Cube here.');
  assert.equal(BP.chHint(1, 9).text, 'Before wave 8: upgrade this Ink Pot: Big Blot.');
  assert.equal(BP.chHint(1, 7).text, 'Before wave 7: a Magnifier base here. It sees hidden bugs.');
  assert.equal(BP.chHint(4, 8).text, 'Before wave 5: sell this Honey Pot. That frees a slot and gold.');
  assert.equal(BP.chHint(1, 10).text, 'Before wave 9: upgrade this Ink Pot: Ink Well.');
  assert.deepEqual([BP.chHint(1, 10).up, BP.chHint(1, 10).side], [2, 'b']);
  for (const m of CHS) BP.CHALLENGES[m].plan.forEach((p, i) => { const h = BP.chHint(m, i); assert.ok(h && /^Before wave \d+: /.test(h.text) && !/undefined/.test(h.text), m + ' hint ' + i); });
  assert.equal(BP.chHint(1, 999), null);
});

// v1.140.2 Restart wave: a deep copy of the run as Start is pressed; restored, the wave plays the same again
function rwPlay(s) { BP.startWave(s); let n = 0; while (s.running && !s.over && n++ < 40000) BP.step(s, 0.05); return [s.wave, s.lives, s.gold, s.kills, s.leaked, s.over ? 1 : 0].join(); }
function rwRun(m) {
  const s = BP.newGame(m, {}); let n = 0;
  for (let r = 0; r < s.rows && n < 4; r++) for (let c = 0; c < s.cols && n < 4; c++) if (BP.build(s, s.kit[n % s.kit.length], c, r)) n++;
  rwPlay(s); return s;   // one wave in: cooldowns, ids and gold have moved
}
test('Restart wave: the copy equals the run, shares what the run shares, and is its own', () => {
  const s = rwRun(12), c = BP.cloneRun(s);
  assert.deepStrictEqual(c, s);
  assert.ok(c.towers.length > 0 && c.towers.every((t) => t.mods === c.mods), 'each tower keeps the run\'s mods');
  c.gold += 50; c.towers[0].lvl = 2; c.queue.push({ t: 'ant' });
  assert.notEqual(s.gold, c.gold); assert.notEqual(s.towers[0].lvl, 2); assert.equal(s.queue.length, 0);
});
test('Restart wave: a wave replayed from the copy ends as the first one did (4 worlds); the run save gives the same end', () => {
  for (const m of [1, 12, 22, 27]) {
    const s = rwRun(m), c = BP.cloneRun(s), sv = BP.restore(BP.snap(s));
    const a = rwPlay(s), b = rwPlay(c), d = rwPlay(sv);
    assert.equal(b, a, 'map ' + m + ': the replay'); assert.equal(d, a, 'map ' + m + ': from the run save (Continue)');
  }
});

// ---- v1.143.0 tower bans (design bug-path-2/bans, the user's picks)
const banSave = (W) => { const sv = BP.blankSave(); BP.MAP_IDS.filter((m) => BP.worldOf(m).id < W).forEach((m) => { sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; }); return sv; };
test('bugpath v1.143.0 bans: the table (0 / 1 / 1 / 2 / 2 a world; never required; Lamp from the Kitchen; no Pin in Garden or Roof; no Stamp on Mole Hill; spread)', () => {
  const want = { 2: 'stamp', 3: 'pin', 4: 'stamp+ink', 5: 'pin+ink', 7: 'stamp', 8: 'stamp', 9: 'stamp+sling', 10: 'ink+glue', 12: 'lamp', 13: 'ink', 14: 'stamp+pin', 15: 'ink+lamp',
    17: 'pin', 18: 'stamp', 19: 'ink+glue', 20: 'ink+glue', 22: 'lamp', 23: 'stamp', 24: 'pin+ink', 25: 'stamp+glue', 27: 'stamp', 28: 'lamp', 29: 'stamp+ink', 30: 'stamp+lamp' };
  for (const m of BP.MAP_IDS) assert.equal((BP.BANS[m] || []).map((b) => b[0]).join('+'), want[m] || '', 'stage ' + m);
  for (const w of BP.WORLDS) {
    w.stages.forEach((m, i) => {
      const b = (BP.BANS[m] || []).map((x) => x[0]);
      assert.equal(b.length, [0, 1, 1, 2, 2][i], w.name + ' stage ' + (i + 1));
      b.forEach((k) => assert.ok(!(BP.REQUIRED[w.id] || []).includes(k), 'never a must-take tower: ' + m + ' ' + k));
      if (w.id < 3) assert.ok(!b.includes('lamp'), 'Lamp only from the Kitchen: ' + m);
      if (w.id === 2 || w.id === 6) assert.ok(!b.includes('pin'), 'no Pin in the Garden or the Roof: ' + m);
      (BP.BANS[m] || []).forEach((x) => { if (x[1]) { assert.ok(BP.TOWERS[x[1]] && (BP.TOWER_WORLD[x[1]] || 1) <= Math.max(2, w.id), 'the Try tower is owned there (bans reach the Desk with the Garden open): ' + m); assert.ok(!b.includes(x[1])); } });
    });
    for (const k of BP.ORDER) assert.ok(!w.stages.slice(1).every((m) => (BP.BANS[m] || []).some((x) => x[0] === k)), 'spread: ' + k + ' not on all of ' + w.name + ' 2-5');
  }
  assert.ok(!BP.BANS[10].some((x) => x[0] === 'stamp'), 'Mole Hill: Stamp never');
  assert.deepEqual([BP.BANS[10][1][0], BP.BANS[25][1][0]], ['glue', 'glue'], 'Glue the 2nd ban on 10 and 25');
  assert.equal(BP.BANS[10][1][1], 'factory', 'v1.146.0 Mole Hill: Try the Factory (it holds fast bugs)'); assert.equal(BP.BANS[25][1][1], null);
});
test('bugpath v1.143.0 bans: never the last answer (each world with only its own and older towers)', () => {
  for (const m of BP.MAP_IDS) {
    const sv = banSave(BP.worldOf(m).id), own = BP.owned(sv), bk = BP.bansOf(sv, m).map((b) => b.k);
    const left = own.filter((k) => !bk.includes(k)), a = BP.kitAid(sv, m, left, 0), a0 = BP.kitAid(sv, m, own, 0);
    a.forEach((r, i) => assert.equal(r.st, a0[i].st, 'stage ' + m + ' ' + r.k));
  }
});
test('bugpath v1.143.0 bans: relax rule (owned - bans >= 6), Challenge none, Glue for Bosses except Mole Hill', () => {
  const sv = BP.blankSave();
  assert.equal(BP.owned(sv).length, 5); assert.deepEqual(BP.bansOf(sv, 4), [], 'a new player (5 towers): no bans');
  const g = banSave(2); assert.equal(BP.owned(g).length, 9, 'the Garden open: 9 towers (v1.146.0 + Factory)');
  assert.deepEqual(BP.bansOf(g, 4).map((b) => b.k), ['stamp', 'ink'], 'Desk replays keep their bans at 9 owned');
  assert.deepEqual(BP.bansOf(g, 9).map((b) => b.k), ['stamp', 'sling']);
  assert.deepEqual(BP.bansOf(null, 4).map((b) => [b.k, b.t]), [['stamp', 'glue'], ['ink', 'sling']]);
  assert.deepEqual(BP.bansOf(null, 1), []); assert.deepEqual(BP.bansOf(null, 6), [], 'stage 1: none');
  // the relax rule on the module's own count: 9 owned keeps at most 3 bans (a 4th would leave 5)
  const keep = BP.BANS[4]; BP.BANS[4] = keep.concat([['glue', null, ''], ['lamp', null, '']]);
  try { assert.equal(BP.bansOf(g, 4).length, 3, '9 owned: 3 of 4'); assert.equal(BP.bansOf(null, 4).length, 4, '21 owned: all 4'); } finally { BP.BANS[4] = keep; }
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.k, r]));
  assert.equal(by(BP.kitAid(null, 9, ['sprinkler', 'glue'], 0)).boss.st, 'ok', 'Hose Line: Glue answers bosses');
  assert.equal(by(BP.kitAid(null, 10, ['sprinkler', 'glue'], 0)).boss.st, 'no', 'Mole Hill: the Mole digs out of Glue');
});
test('bugpath v1.143.0 bans: a saved kit drops the banned tower and takes the Try tower', () => {
  const own = banSave(3), o = BP.owned(own), b4 = BP.bansOf(own, 4);   // 11 owned (8 less 2 = 6: all of them come, no pick)
  const k = BP.kitOf(o, ['pin', 'ink', 'stamp', 'lamp', 'sprinkler', 'flytrap'], 1, b4);
  assert.ok(!k.includes('stamp') && !k.includes('ink'), 'banned towers drop'); assert.ok(k.includes('glue') && k.includes('sling'), 'their Try towers fill: ' + k);
  assert.equal(k.length, 6);
  const k2 = BP.kitOf(o, ['stamp', 'glue', 'pin', 'lamp', 'ink', 'sling'], 1, b4);
  assert.deepEqual(k2.slice().sort(), ['glue', 'lamp', 'pin', 'sling'], 'a Try tower already picked: the slot stays empty');
  assert.deepEqual(BP.kitOf(o, null, 1, b4), o.filter((x) => x !== 'stamp' && x !== 'ink').slice(0, 6), 'no pick: the owned towers less the banned');
  assert.deepEqual(BP.kitOf(o, ['pin', 'stamp'], 1, []), ['pin', 'stamp'], 'no bans: as before');
  const g10 = BP.kitOf(BP.owned(banSave(3)), ['glue', 'pin', 'ink', 'stamp', 'lamp', 'sprinkler'], 2, BP.bansOf(banSave(3), 10));
  assert.ok(!g10.includes('glue') && g10.includes('sprinkler') && g10.includes('factory') && g10.length === 6, 'v1.146.0 Glue on Mole Hill: the Factory fills its slot');
  const g25 = BP.kitOf(BP.owned(banSave(6)), ['glue', 'pin', 'ink', 'lamp', 'torch', 'fan'], 5, BP.bansOf(banSave(6), 25));
  assert.ok(!g25.includes('glue') && g25.length < 6, 'Glue with no Try (Big Garage): dropped');
});
test('bugpath v1.143.0 bans: the saved pick keeps a banned tower for later stages (back in place of its Try tower)', () => {
  const b3 = [{ k: 'pin', t: 'sling', why: '' }];
  assert.deepEqual(BP.keepBanned(['ink', 'glue', 'lamp', 'stamp', 'sling', 'flytrap'], ['pin', 'ink', 'glue', 'lamp', 'stamp', 'flytrap'], b3), ['ink', 'glue', 'lamp', 'stamp', 'pin', 'flytrap'], 'the filled Try goes back to Pin');
  assert.deepEqual(BP.keepBanned(['ink', 'glue', 'lamp', 'stamp', 'sling'], ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling'], b3), ['ink', 'glue', 'lamp', 'stamp', 'sling', 'pin'], 'the Try was picked already: Pin in the free slot');
  assert.deepEqual(BP.keepBanned(['ink', 'glue', 'lamp', 'stamp', 'sling', 'flytrap'], ['ink', 'glue', 'lamp', 'stamp', 'sling', 'flytrap'], b3), ['ink', 'glue', 'lamp', 'stamp', 'sling', 'flytrap'], 'Pin was not in the old pick: unchanged');
  assert.deepEqual(BP.keepBanned(['a'], null, b3), ['a']);
});

// v1.144.2 issue #74: a See Far Lamp (side A, no lure) made a flyer's speed NaN, so the last moth froze off the board
// (drawn top left) and no tower could hit it; the wave never ended. Desk 2 waves 13-14 and Desk 5 wave 11 (the issue's waves; 14 and 5-11 have Moths).
function playWave(s, max) {
  let t = 0;
  while (s.running && t < max) {
    BP.step(s, 0.05); t += 0.05;
    for (const b of s.bugs) {
      assert.ok(Number.isFinite(b.d) && Number.isFinite(b.pos[0]) && Number.isFinite(b.pos[1]), `${b.t} has a real place (t ${t.toFixed(1)})`);
      if (b.d > 0.5 && !BP.gone(b)) { const p = b.pos; assert.ok(p[0] >= -0.5 && p[0] <= s.cols + 0.5 && p[1] >= -0.5 && p[1] <= s.rows + 0.5, b.t + ' stays on the board'); }
    }
  }
  return t;
}
function seeFarRun(m, w) {
  const s = BP.newGame(m, { gold: 5000, lives: 999, kit: ['pin', 'ink', 'glue', 'lamp', 'stamp'] });
  s.wave = w - 1;
  const lamp = BP.build(s, 'lamp', 0, 0); assert.ok(lamp, 'a Lamp at 0,0');
  assert.ok(BP.upgrade(s, lamp) && BP.upgrade(s, lamp, 'a') && lamp.fork === 'a', 'See Far');
  let pin = null;   // a Pin on the first free square after the Lamp (the issue's Pin at 1,1 could not hit the moth)
  for (let c = 0; c < s.cols && !pin; c++) for (let r = 0; r < s.rows && !pin; r++) pin = BP.build(s, 'pin', c, r);
  assert.ok(pin, 'a Pin');
  return s;
}
test('bugpath: issue #74, a See Far Lamp does not freeze flyers; every bug gets out or dies', () => {
  for (const [m, w] of [[2, 13], [2, 14], [5, 11]]) {
    const s = seeFarRun(m, w), lives = s.lives;
    assert.ok(BP.startWave(s));
    playWave(s, 400);
    assert.equal(s.running, false, `map ${m} wave ${w} ends`);
    assert.equal(s.bugs.length, 0, 'no bug left on the board');
    assert.ok(s.kills > 0 || s.lives < lives);
  }
});
test('bugpath: issue #74, a saved run with a See Far Lamp plays the wave out after Continue and after Restart wave', () => {
  const s = seeFarRun(2, 14);
  const back = BP.restore(JSON.parse(JSON.stringify(BP.snap(s))));
  assert.ok(back && back.towers.some((t) => t.k === 'lamp' && t.lvl === 2 && t.fork === 'a'), 'the See Far Lamp comes back');
  const copy = BP.cloneRun(back);   // Restart wave takes this copy as Start is pressed
  for (const r of [back, copy]) { assert.ok(BP.startWave(r)); playWave(r, 400); assert.equal(r.running, false, 'the wave ends'); assert.equal(r.bugs.length, 0); }
});

// ---- v1.147.1 counter fixes (design bug-path-2/counters, its picks 1a, 2a, 5) and the hold cap
test('bugpath v1.147.1: Lamp sparks hit flying bosses in full, ground bosses half', () => {
  for (const [k, x] of [['mother', 1], ['crane', 1], ['queen', 0.5], ['snail', 0.5]]) {
    const { s, b } = withBug(k, 3); b.hp = b.max = 999; b.stunT = 0; b.brT = 0;
    BP.hit(s, b, 4, 'spark'); assert.equal(999 - b.hp, 4 * x, k + ': x' + x);
  }
  assert.equal(BP.HITS.lamp.notes.boss, 'flyers x1');
});
test('bugpath v1.147.1: an Inked bug cannot heal or be healed (Nurse Ant, Hive Queen, Roach King Feast)', () => {
  const heal = (inkN, inkO) => { const { s, b } = withBug('roach', 3); b.hp = 1; b.max = 99; b.stunT = 9; b.inkT = inkO ? 9 : 0;
    const n = put(s, 'nurse', 3); n.stunT = 9; n.inkT = inkN ? 9 : 0; BP.step(s, 0.5); return b.hp > 1; };
  assert.equal(heal(0, 0), true, 'a Nurse heals'); assert.equal(heal(1, 0), false, 'an Inked Nurse does not'); assert.equal(heal(0, 1), false, 'an Inked bug is not healed');
  const feast = (ink) => { const s = liveGame(15), K = addBug(s, 'king', 5, 100), r = addBug(s, 'roach', 5.2, 1); K.max = 200; K.stunT = r.stunT = 9; K.inkT = ink ? 9 : 0; BP.hit(s, r, 5, 'blast'); BP.step(s, 0.05); return K.hp; };
  assert.ok(feast(0) > 100, 'the Roach King feasts'); assert.equal(feast(1), 100, 'not while Inked');
  assert.equal(BP.HITS.ink.notes.heal, 'inked: no healing');
});
test('bugpath v1.147.1: the hold cap: 4 Super Glues and no damage tower cannot hold a Grub forever', () => {
  const s = BP.newGame(5, { kit: BP.ORDER }); s.gold = 99999;
  const cand = []; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BP.canBuild(s, c, r, null, 'glue')) cand.push([c, r, Object.keys(s.pathTiles).filter((q) => { const [x, y] = q.split(',').map(Number); return Math.hypot(x - c, y - r) <= 1.5; }).length]);
  cand.sort((a, b) => b[2] - a[2]);
  for (const [c, r] of cand.slice(0, 4)) maxed(s, 'glue', c, r, 'b');
  s.running = true; s.wave = 1; s.queue = []; BP.addBug(s, 'grub', 0, 1, 0);
  const g = s.bugs[0], held = []; let t = 0, frees = 0;
  for (; t < 600 && s.bugs.length; t += 0.05) { const h0 = g.hw ? g.hw.reduce((a, x) => a + x, 0) : 0; BP.step(s, 0.05); held.push((g.hw ? g.hw.reduce((a, x) => a + x, 0) : 0) > h0 + 1e-9 ? 1 : 0); }
  assert.ok(!s.bugs.length && t < 300, 'the Grub gets out: ' + t.toFixed(0) + ' s');
  assert.ok(g.freed, 'it broke free at least once');
  let most = 0; for (let i = 0; i + 200 <= held.length; i++) { let n = 0; for (let j = i; j < i + 200; j++) n += held[j]; most = Math.max(most, n * 0.05); }
  assert.ok(most <= 5.3, 'held at most 5 s in any 10 s: ' + most.toFixed(2));
  // a short stun is unchanged
  const { s: s2, b } = withBug('ant', 3); b.stunT = 0.6; BP.step(s2, 0.05); assert.ok(b.stunT > 0.5 && !b.freed);
});
test('bugpath v1.147.1: kit aid chips: Flyers need a hit, Hidden + Pin and Roof Wet, Fast Honey Pot with Sweet Smell, Healers + Flytrap', () => {
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.k, r]));
  assert.equal(by(BP.kitAid(null, 21, ['fan', 'barrel'], 0)).fly.st, 'no', 'the Fan and the Rain Barrel do no damage');
  assert.deepEqual(by(BP.kitAid(null, 26, ['barrel', 'sprinkler', 'fan'], 0)).hide.who, ['barrel', 'sprinkler'], 'Roof rain shows a Wet bug');
  assert.deepEqual(by(BP.kitAid(null, 21, ['barrel', 'sprinkler'], 0)).hide.who, [], 'not off the Roof');
  const sv = BP.blankSave(); for (const m of BP.MAP_IDS) sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 };
  assert.deepEqual(by(BP.kitAid(sv, 26, ['honey', 'pin'], 0)).fast.who, [], 'a plain Honey Pot does not slow');
  const ri = BP.TREE.honey.rows.findIndex((row) => row.some((x) => x.id === 'honSmell')), side = BP.TREE.honey.rows[ri][0].id === 'honSmell' ? 'a' : 'b';
  for (let i = 0; i <= ri; i++) sv.tree[BP.treeKey('honey', i)] = i === ri ? side : 'a';
  assert.deepEqual(by(BP.kitAid(sv, 26, ['honey', 'pin'], 0)).fast.who, ['honey'], 'with Sweet Smell it does');
  assert.deepEqual(by(BP.kitAid(null, 6, ['flytrap'], 0)).heal.who, ['flytrap']);
  const d = by(BP.kitAid(null, 2, ['stamp', 'glue', 'trap'], 0));   // (Spiral: Switchback has no Moth Mother since review fix 10) assert.deepEqual([d.boss.st, d.fboss.st], ['ok', 'no'], 'the Desk: Stamp and Glue answer the Queen, not the Moth Mother');
  assert.deepEqual(by(BP.kitAid(null, 1, ['lamp'], 0)).fboss.who, ['lamp'], 'the Lamp answers the Moth Mother');
});

// ---- v1.148.0 floor tips (design bug-path-2/floor-tips): one place list for the Library, the card, the bubble, the ring
test('bugpath v1.148.0: floor tips: every place has a name, a rule and one tip line from the engine; placeAt; save.pt', () => {
  require('../games/bugpath/save.js'); require('../games/bugpath/data/places.js');
  const D = globalThis.BugPathData;
  assert.deepEqual(D.PLACES.map((p) => p.id), ['ink', 'water', 'grass', 'tunnel', 'ring', 'top', 'shelf', 'swap', 'win', 'bridge', 'vent', 'wind', 'rain']);
  for (const p of D.PLACES) { assert.ok(p.name && p.text().length > 20 && p.tip().length > 10 && p.tip().length <= 80 && !/undefined|NaN/.test(p.tip() + p.text()), p.id + ': ' + p.tip()); assert.ok(BP.MAP_IDS.some((m) => D.placesOn(m).includes(p)), p.id + ' is on a stage'); }
  assert.equal(D.placeOf('top').tip(), 'A Pepper Shaker or Torch here fires 25% more often.');
  assert.deepEqual(['pepper', 'torch', 'pin'].map((k) => D.placeOf('top').fx(k)), ['+25% fire rate', '+25% fire rate', '']);
  assert.equal(D.placeOf('win').fx('lamp'), '+30% range'); assert.equal(D.placeOf('vent').fx('fan'), '+0.2 push'); assert.equal(D.placeOf('water').fx('rod'), '+1 jump');
  const s = BP.newGame(13), ring = Object.keys(s.ring)[0].split(',').map(Number), top = Object.keys(s.bsq).find((k) => s.bsq[k] === 'top').split(',').map(Number);
  assert.equal(D.placeAt(s, ...ring), 'ring'); assert.equal(D.placeAt(s, ...top), 'top');
  assert.deepEqual(D.placesOn(13).map((p) => p.id), ['ring', 'top']); assert.deepEqual(D.placesOn(1), []);
  assert.equal(BP.readSave(JSON.stringify({ v: 2, best: {}, pt: 48 })).pt, 48, 'save.pt is kept'); assert.equal(BP.readSave(JSON.stringify({ v: 2, best: {}, pt: -3 })).pt, undefined);
});

// ---- v1.158.1 (bug-path-2/rain-marks): Roof rain is a place; a spark or bolt on a Wet bug marks 'wet'
test('bugpath v1.158.1: rain: a place on the Roof from the engine numbers; placeAt; the wet mark', () => {
  require('../games/bugpath/save.js'); require('../games/bugpath/data/places.js');
  const D = globalThis.BugPathData, p = D.placeOf('rain');
  assert.equal(D.PLACES[D.PLACES.length - 1], p, 'last: the save.pt bits of the older places keep their index');
  assert.equal(p.tip(), 'Bugs here get Wet ' + BP.STATUS.wet + ' s: sparks and bolts hit them x' + BP.COMBO.wetSpark + ', fire x\u00bd.');
  assert.ok(/Wet 3 s/.test(p.text()) && /x2 from sparks/.test(p.text()) && /sees a Wet hidden bug/.test(p.text()) && /aura ring is x\u00bd/.test(p.text()) && /Slingshot/.test(p.text()) && /gutter/.test(p.text()) && /Striders/.test(p.text()));
  assert.deepEqual(BP.MAP_IDS.filter((m) => D.placesOn(m).includes(p)), BP.WORLDS[5].stages, 'every Roof stage, no other');
  const s = BP.newGame(26), road = Object.keys(s.wetSq).find((q) => s.pathTiles[q]), sq = Object.keys(s.wetSq).find((q) => !s.pathTiles[q] && !s.gutter[q]);
  assert.equal(D.placeAt(s, ...road.split(',').map(Number)), 'rain'); assert.equal(D.placeAt(s, ...sq.split(',').map(Number)), 'rain');
  const wet = (kind, o) => { const b = BP.addBug(s, 'ant', 2, 1, 0); Object.assign(b, { hp: 50, max: 50 }, o); s.fx.length = 0; BP.hit(s, b, 1, kind, 0, false); return s.fx.filter((f) => f.k === 'mult').map((f) => f.v + (f.wet ? 'w' : '')); };
  assert.deepEqual(wet('spark', { wetT: 2 }), ['2w']); assert.deepEqual(wet('bolt', { wetT: 2 }), ['2w']);
  assert.deepEqual(wet('spark', {}), []); assert.deepEqual(wet('fire', { wetT: 2 }), ['0.5'], 'Wet + fire: the old grey mark');
});

// ---- v1.159.0 tree short lines: each says what it does, and its numbers are the box's own (7 Common lines were stale)
test('bugpath v1.159.0: every tree box has a short line whose numbers are in its long text', () => {
  const WD = BP.words, norm = (t) => t.replace(/twice/g, 'x2 2').replace(/half/g, '\u00bd 50%').replace(/first|once/gi, '1').replace(/\bone\b/g, '1');
  for (const k in BP.TREE) BP.TREE[k].rows.forEach((row) => row.forEach((x) => {
    const sh = WD.TREE[x.id], L = norm(x.text); assert.ok(sh, x.id + ' has a short line');
    for (const v of sh.replace(/\{[a-z]+\}/g, '').match(/\d+(\.\d+)?/g) || []) assert.ok(new RegExp('(^|[^0-9.])' + v.replace('.', '\\.') + '(?![0-9])').test(L) || (v.startsWith('0.') && L.includes(v.slice(1))), x.id + ': ' + v + ' (' + sh + ' | ' + x.text + ')');
    assert.ok(sh.replace(/\{[a-z]+\}/g, 'XX').length <= 44, x.id + ' short');
  }));
  assert.equal(WD.TREE.cAim, 'Every tower can aim (First, Strong, Elite)'); assert.equal(WD.TREE.startGold, '+' + BP.TREE.common.rows[0][0].v + ' {coin} at start');
});

// ---- v1.148.1 challenge gold (design bug-path-2/challenge/gold): lean waves cut the leftover before the last wave
test('bugpath v1.148.1: challenge gold: each plan wins at gold with 300 gold or less left before the last wave', () => {
  require('../games/bugpath/save.js'); require('../games/bugpath/challenge.js');
  for (const m of CHS) {
    const C = BP.CHALLENGES[m], s = BP.newChallenge(m, BP.chKeyTree(m)),   /* combo-balance: a key row's proof has its key box */ P = C.plan.slice(); let last = null;
    if (m <= 5 || C.lean) assert.ok(Array.isArray(C.lean) && C.lean[0] >= 2 && C.lean[1] > 0 && C.lean[1] < 1, m + ': a lean wave and pay');   // v1.157.0 a world plan with 300 or less left has none
    assert.equal(s.gold, BP.CH_GOLD, 'start gold 180');
    while (!s.over) {
      while (P.length && P[0][0] <= s.wave + 1) assert.ok(BP.chApply(s, P.shift()), m + ' step');
      if (s.wave + 1 === s.waves) last = s.gold;
      BP.startWave(s); if (C.lean) assert.equal(!!s.mkGold, s.wave >= C.lean[0], m + ' wave ' + s.wave + ': lean from wave ' + C.lean[0]);
      while (s.running && !s.over) BP.step(s, 0.05);
    }
    assert.ok(s.won && s.lives === 20, m + ': gold'); assert.ok(last <= 300 && last >= (m <= 5 ? 50 : 0), m + ': ' + last + ' gold left before the last wave');   // v1.159.0 a world plan may end lean on its own (Car Bay 40)
  }
  assert.equal(BP.chLeanSay(BP.CHALLENGES[2]), 'From wave 12: 20% gold');
  // a wave in the lean pays its share: 10 gold at 20% is 2
  const s = BP.newChallenge(2); s.lean = [1, 0.2]; BP.startWave(s); const g = s.gold; s.bugs.length = 0; s.queue = []; BP.step(s, 0.05); assert.equal(s.gold - g, Math.floor(BP.waveGold(s, 1) * 0.2));
});

// ---- v1.149+ elites-mid: a few Elites from the Kitchen on (stages 3-5); Elite Call still from wave 6
test('bugpath elites-mid: Kitchen Elites from wave 8, Attic from 7, Garage Elites and Leaders from 6; plan = queue; Elite Call from 6', () => {
  const cnt = (m, w, mk) => { const s = BP.newGame(m, { mk: mk || 0 }); s.wave = w - 1; BP.startWave(s); const q = s.queue.filter((x) => !x.thEl); return [q.filter((x) => x.tier === 2 && !x.plain).length, q.filter((x) => x.tier === 3 && !x.plain).length, q.filter((x) => x.plain).length]; };
  assert.deepEqual(BP.tierPlan(13, 7), [0, 0]); assert.ok(BP.tierPlan(13, 8)[0] > 0 && BP.tierPlan(13, 8)[1] === 0, 'Kitchen: Elites only, from wave 8');
  assert.deepEqual(BP.tierPlan(18, 6), [0, 0]); assert.ok(BP.tierPlan(18, 7)[0] > 0 && BP.tierPlan(18, 7)[1] === 0, 'Attic: Elites only, from wave 7');
  assert.deepEqual(BP.tierPlan(23, 5), [0, 0]); assert.ok(BP.tierPlan(25, 6)[0] > 0 && BP.tierPlan(25, 9)[1] > 0, 'Garage: Elites and Leaders from wave 6');
  [13, 14, 15, 18, 19, 20, 23, 24, 25].forEach((m) => { for (let w = 1; w <= BP.MAPS[m].waves.length; w++) { const c = cnt(m, w); assert.deepEqual([c[0], c[1]], BP.tierPlan(m, w), m + ':' + w); } });
  [11, 12, 16, 17, 21, 22, 6, 10, 1].forEach((m) => { for (let w = 1; w <= BP.MAPS[m].waves.length; w++) assert.deepEqual(cnt(m, w), [0, 0, 0], 'none on ' + m + ':' + w); });   // (combo-balance: a theme's own Elites, thEl, are apart)
  assert.ok(cnt(13, 6, 4)[2] > 0, 'Elite Call (mark 4) on Stove still adds from wave 6'); assert.equal(cnt(13, 5, 4)[2], 0);
});


test('bugpath v1.151.0: the icon key covers every icon the texts use; How to play has no tower table; every tower has a Library line', () => {
  const SI = require('../games/bugpath/ui/icons.js'), WD = BP.words, used = new Set();
  const scan = (t) => { for (const m of String(t).matchAll(/\{([a-z]+)\}/g)) used.add(m[1]); };
  [WD.TREE, WD.BASES, WD.PLACES, WD.COMBOS].forEach((o) => Object.values(o).forEach(scan));
  const src = fs.readFileSync(path.join(ROOT, 'games/bugpath/data/words.js'), 'utf8');
  for (const m of src.matchAll(/'[^'\n]*'/g)) scan(m[0]);   // the upLine / towerLine pieces too
  for (const k of BP.ORDER) { scan(WD.towerLine(k)); for (let l = 1; l <= 2; l++) for (const sd of (l === 2 && BP.FORKS[k] ? ['a', 'b'] : [undefined])) scan(WD.upLine(k, l, sd)); }
  assert.ok(used.size > 15, 'found the icons the texts use');
  for (const k of used) assert.ok(SI.I[k] && SI.I[k].key, '{' + k + '} has an icon key entry');
  for (const k in SI.I) { const n = SI.I[k].key.split(/\s+/).length; assert.ok(n >= 1 && n <= 4, k + ': 1-4 words'); }
  const kh = SI.keyHTML();
  for (const k in SI.I) assert.ok(kh.includes('data-ic="' + k + '"') && kh.includes(SI.I[k].key), k + ' in the key');
  const html = fs.readFileSync(path.join(ROOT, 'games/bugpath/index.html'), 'utf8'), how = html.slice(html.indexOf('id="howto"'), html.indexOf('</details>', html.indexOf('id="howto"')));
  assert.ok(!/class="towers"/.test(how) && how.includes('id="help-icons"') && how.includes('id="help-lib"'), 'How to play: no tower table, the icon key, the Library button');
  assert.ok(how.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length <= 320, 'How to play stays short (v1.150.0: about 2900 words)');
  for (const k of BP.ORDER) assert.ok(globalThis.BugPathData.ABOUT[k], k + ': a What it does line');
});

test('bugpath v1.151.0 review fixes: tree names unique and no aura name; the tree total; Ink Well and the moth tip read the engine', () => {
  const names = BP.BRANCHES.flatMap((br) => BP.TREE[br].rows.flat().map((b) => b.name));
  assert.equal(new Set(names).size, names.length, 'no two tree boxes share a name (Cheap Trap was on the Snap Trap and the Flytrap)');
  for (const a of Object.values(BP.AURAS)) assert.ok(!names.includes(a.name), a.name + ': not also a tree box');
  const full = {}; BP.BRANCHES.forEach((br) => BP.TREE[br].rows.forEach((r, i) => { full[BP.treeKey(br, i)] = 'a'; }));
  const tree = fs.readFileSync(path.join(ROOT, 'games/bugpath/data/tree.js'), 'utf8');
  assert.ok(tree.includes('the full tree is ' + BP.treeSpent(full) + ' Crumbs'), 'data/tree.js says the real total ' + BP.treeSpent(full));
  const uiDir = path.join(ROOT, 'games/bugpath/ui'), part = (pre) => fs.readdirSync(uiDir).filter((f) => f === pre + '.js' || f.startsWith(pre + '-')).map((f) => fs.readFileSync(path.join(uiDir, f), 'utf8')).join('\n');
  const lib = part('library'), scr = part('screens');
  assert.ok(/u\.well\) a\.push\('inked bugs take \+' \+ Math\.round\(BP\.WELL \* 100\)/.test(lib) && BP.WELL === 1 && BP.WELL_MAX === 4, 'the Ink Well line reads BP.WELL (v1.155.0: +100% up to +4)');
  const deskAir = BP.ORDER.filter((k) => (BP.TOWER_WORLD[k] || 1) === 1 && BP.HITS[k].fly >= 1).map((k) => BP.TOWERS[k].name + 's');
  assert.deepEqual(deskAir, ['Pins', 'Lamps']);
  assert.ok(scr.includes("moth: 'Moths fly: on the Desk only " + deskAir.join(' and ') + ' hit them.'), 'the moth tip names the Desk towers that hit flyers');
  assert.ok(!/UP_HINT/.test(scr), 'no dead UP_HINT');
  assert.ok(/'Wave ' \+ UI\.s\.wave \+ ' of ' \+ UI\.s\.waves/.test(scr), 'the running wave says Wave N of M');
});

test('bugpath v1.155.0 anti-air: a Pin hits flyers for 2/3 (Big Needle keeps x1.5); Sky Pin, Pinned, Static, Lone Pin are a share of the hit; Mole Hill bans Ink Pot', () => {
  assert.equal(BP.PIN_AIR, 0.67);
  const pinHit = (lvl, fork, t, mods) => { const { s, b } = oneBug(t); s.mods = mods || {}; s.curT = { k: 'pin', lvl, fork }; BP.hit(s, b, 1, 'point'); s.curT = null; return Math.round((100 - b.hp) * 1000) / 1000; };
  assert.equal(pinHit(0, null, 'moth'), 0.67, 'a needle on a Moth: 0.67'); assert.equal(pinHit(0, null, 'ant'), 1, 'on the ground: 1');
  assert.equal(pinHit(2, 'b', 'moth'), 0.67, 'Triple Shot too'); assert.equal(pinHit(2, 'a', 'moth'), 1, 'Big Needle: no cut (its x1.5 is in its shot)');
  assert.equal(pinHit(1, null, 'moth', { pinAir: 0.25 }), Math.round(0.67 * 1.25 * 1000) / 1000, 'Sky Pin: +25% of the hit');
  assert.equal(pinHit(2, 'a', 'moth', { pinAir: 0.25 }), 1.25, 'Big Needle + Sky Pin');
  const { s, b } = oneBug('ant', { slowT: 1 }); s.mods = { gluePin: 0.5 }; s.curT = { k: 'pin', lvl: 2, fork: 'a' }; BP.hit(s, b, 10, 'point'); assert.equal(100 - b.hp, 15, 'Pinned: +50% of a 10 hit (was +0.5)');
  assert.equal(BP.TREE.pin.rows[2][1].v, 0.25); assert.match(BP.TREE.pin.rows[2][1].text, /25%/);
  assert.deepEqual(BP.BANS[10].map((x) => x.slice(0, 2)), [['ink', 'flytrap'], ['glue', 'factory']], 'Mole Hill: Ink Pot (Try Flytrap) and Glue; never Pin or Stamp in the Garden');
});

// v1.169.0 the house map: the save keeps the kid's spot (hs), a stage id; junk is dropped
test('bugpath: readSave keeps the house map spot (hs)', () => {
  assert.equal(BP.readSave({ v: 2, hs: 8 }).hs, 8);
  assert.equal(BP.readSave(JSON.stringify({ v: 2, hs: '12' })).hs, 12, 'a string id reads as its number');
  for (const bad of [0, 31, 'constructor', '__proto__', -1, 2.5, null, {}]) assert.equal(BP.readSave({ v: 2, hs: bad }).hs, undefined, 'junk hs: ' + JSON.stringify(bad));
  assert.equal(BP.readSave({ v: 1, hs: 8 }).hs, undefined, 'a v1 save has no spot');
});

// ---- combo-balance (design bug-path-2/combo-balance part 2): challenge key rows
test('bugpath combo-balance: a challenge with a key row: its theme, its plan wins at gold with only the key box, not with the tree off; kit rows only; the tip after a loss', () => {
  const keyed = BP.MAP_IDS.filter((m) => BP.CHALLENGES[m].key);
  assert.deepEqual(keyed, [2, 5, 10, 11, 13, 15, 26]);
  for (const m of keyed) {
    const C = BP.CHALLENGES[m], [br, row, side] = C.key.split(':');
    assert.ok(C.kit.includes(br) && BP.TREE[br].rows[+row][['a', 'b', 'c'].indexOf(side)], m + ' key box on a kit tower');
    assert.ok(C.theme.length === 1 && BP.THEME_INFO[C.theme[0].k], m + ' theme');
    const s = BP.chPlay(m); assert.ok(s.won && s.lives === 20, m + ' gold with the key box: ' + s.lives);
    const off = BP.chPlay(m, null, {}); assert.ok(!(off.won && off.lives === 20), m + ' tree off: not gold');
  }
  // kit rows only: Common and other towers' rows do not count; no key: tree off
  const t = BP.chTree(2, { 'rod:2': 'a', 'common:0': 'a', 'pin:0': 'a' }); assert.deepEqual(t, { 'rod:2': 'a' });
  assert.deepEqual(BP.chTree(1, { 'tack:0': 'a' }), {}, 'Burn line has no key: tree off');
  // the tip: none before a loss; after one: the box, and whether the row is yours
  const sv = BP.blankSave(); assert.equal(BP.chTip(sv, 2), null);
  sv.chal = { 2: { f: 0, l: 1 } }; let T = BP.chTip(sv, 2); assert.ok(/Rod Sight/.test(T.text) && !T.bought && T.cost === BP.rowCost('rod', 2));
  sv.tree = { 'rod:2': 'b' }; T = BP.chTip(sv, 2); assert.ok(T.bought && !T.have && T.now === 'Storm Jump');
  assert.ok(BP.pickSide(sv, 'rod', 2, 'a')); assert.ok(BP.chTip(sv, 2).have, 'Use it: a free switch');
});
test('bugpath combo-balance: coloured bugs: red x1/4 from fire (White Heat: full), yellow x1/4 from bolts and sparks, blue never Wet (Dry Bolt x1.5 on it); kids keep the colour', () => {
  const s = BP.newGame(1); s.running = true; s.fx = [];
  const mk = (o) => { const b = Object.assign({ id: s.nextId++, t: 'ant', hp: 50, max: 50, d: 1, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, pos: [1, 1] }, o); s.bugs.push(b); return b; };
  const r = mk({ col: 'r' }); BP.hit(s, r, 4, 'fire'); assert.equal(r.hp, 49);
  const y = mk({ col: 'y' }); BP.hit(s, y, 8, 'bolt'); assert.equal(y.hp, 48); BP.hit(s, y, 4, 'spark'); assert.equal(y.hp, 47);
  const yw = mk({ col: 'y', wetT: 2 }); BP.hit(s, yw, 8, 'bolt'); assert.equal(yw.hp, 46, 'Wet x2 and yellow x1/4');
  const b = mk({ col: 'b' }); BP.wetBug(b, 3); assert.ok(!(b.wetT > 0), 'blue: never Wet');
  s.mods = { torWhite: 1, rodDry: 1.5 }; const r2 = mk({ col: 'r' }); BP.hit(s, r2, 4, 'fire'); assert.equal(r2.hp, 46, 'White Heat: full fire');
  const b2 = mk({ col: 'b' }); BP.hit(s, b2, 8, 'bolt'); assert.equal(b2.hp, 38, 'Dry Bolt x1.5 on a bug that is not Wet');
  // themes mark the queue; kids of a red Roach are red Ants
  const g = BP.newGame(23); g.wave = 3; BP.startWave(g); assert.ok(g.queue.some((q) => q.col === 'r') && g.queue.every((q) => !q.col || BP.TINT_BUGS[q.t]));
  const k = BP.newGame(23); k.running = true; const ro = BP.addBug(k, 'roach', 3, 1, 0); ro.col = 'r'; ro.hp = 0; BP.step(k, 0.05);
  assert.ok(k.bugs.filter((x) => x.t === 'ant').length === 2 && k.bugs.filter((x) => x.t === 'ant').every((x) => x.col === 'r'), 'red kids');
});
