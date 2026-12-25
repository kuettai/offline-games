// Bug Path v1.146.0 the Factory (design offline-apps-design/bug-path-2/factory, all picks): the data, the flag and Move
// flag, holding (stop, bite back, a boss 5 a second, busy squad, flyers / diggers / hops pass, shells, no healing), the
// charge, back in 8 s, the forks (Mixer, Candy Press), the tree boxes, Restart wave, the kit aid and the bot's kit.
// Run: node --test tests/logic-bugpath-factory.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

function stepN(s, n) { for (let i = 0; i < n; i++) BP.step(s, 0.05); }
function put(s, t, d, path) { const B = BP.BUGS[t], b = { id: s.nextId++, t, hp: B.hp, max: B.hp, d, path: path || 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0, hopT: B.hop || 0, digT: B.dig || 0, chargeCd: B.charge || 0, callCd: B.call || 0 }; b.pos = BP.posAt(s.paths[b.path], d); s.bugs.push(b); return b; }
// a running game on Lawn (6) with one Factory whose flag is on road 0, at least 2 squares down it
function game(tree, map) {
  const s = BP.newGame(map || 6, { tree: tree || {}, kit: BP.ORDER }); s.gold = 9999;
  let t = null;
  for (let r = 0; r < s.rows && !t; r++) for (let c = 0; c < s.cols && !t; c++) {
    if (!BP.canBuild(s, c, r, null, 'factory')) continue;
    t = BP.build(s, 'factory', c, r);
    if (!t.flag || !t.rd.length || t.rd[0][0] !== 0 || t.rd[0][1] < 3 || BP.flagSquares(s, t).length < 3) { BP.sell(s, t); t = null; }
  }
  assert.ok(t, 'a Factory with a flag on road 0');
  s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
  return { s, t, d0: t.rd[0][1] };
}

test('Factory: the data (Garden, cost 80, ring 2.2, 2 soldiers health 8 hit 2 a second, back in 8 s; Drill Yard 3 x 10; forks)', () => {
  const T = BP.TOWERS.factory;
  assert.deepEqual([T.cost, T.range, T.men, T.manHp, T.dmg, T.rate, T.respawn], [80, 2.2, 2, 8, 2, 1, 8]);
  assert.deepEqual([T.ups[0].name, T.ups[0].cost, T.ups[0].men, T.ups[0].manHp], ['Drill Yard', 60, 3, 10]);
  const F = BP.FORKS.factory;
  assert.deepEqual([F.a.name, F.a.cost, F.a.drop, F.a.life], ['Mixer', 90, 8, 10]);
  assert.deepEqual([F.b.name, F.b.cost, F.b.drop, F.b.mini], ['Candy Press', 90, 8, 6]);
  assert.equal(BP.TOWER_WORLD.factory, 2); assert.equal(BP.ORDER.indexOf('factory'), BP.ORDER.indexOf('flytrap') + 1, 'the 4th Garden tower');
  assert.ok(!BP.REQUIRED[2].includes('factory'), 'not a must-take');
  assert.equal(BP.TREE.factory.rows.length, 5); assert.ok(BP.BRANCHES.includes('factory'));
  assert.deepEqual(BP.BANS[10][1].slice(0, 2), ['glue', 'factory'], 'Mole Hill: Glue banned, Try the Factory');
  assert.equal(BP.HITS.factory.fly, 0); assert.equal(BP.HITS.factory.shell, 1);
  assert.equal(BP.FAC_BOSS, 5);
});

test('Factory: the flag sits on the nearest road square in the ring; Move flag only to a road square in the ring', () => {
  const { s, t } = game();
  const sq = BP.flagSquares(s, t), tp = BP.towerPos(t);
  assert.ok(sq.length >= 1 && sq.every((q) => s.pathTiles[q[0] + ',' + q[1]] && BP.dist([q[0] + 0.5, q[1] + 0.5], tp) <= 2.2 + 1e-9));
  const near = Math.min(...sq.map((q) => BP.dist([q[0] + 0.5, q[1] + 0.5], tp)));
  assert.ok(Math.abs(BP.dist([t.flag.c + 0.5, t.flag.r + 0.5], tp) - near) < 1e-9, 'the nearest');
  const other = sq.find((q) => q[0] !== t.flag.c || q[1] !== t.flag.r);
  assert.ok(other, 'more than one square in reach');
  assert.ok(BP.moveFlag(s, t, other[0], other[1])); assert.deepEqual([t.flag.c, t.flag.r], other);
  const far = Object.keys(s.pathTiles).map((k) => k.split(',').map(Number)).find((q) => BP.dist([q[0] + 0.5, q[1] + 0.5], tp) > 3);
  assert.ok(!BP.moveFlag(s, t, far[0], far[1]), 'not outside the ring'); assert.deepEqual([t.flag.c, t.flag.r], other);
  let off = null; for (let c = 0; c < s.cols && !off; c++) for (let r = 0; r < s.rows && !off; r++) if (!s.pathTiles[c + ',' + r] && BP.dist([c + 0.5, r + 0.5], tp) <= 2) off = [c, r];
  assert.ok(!BP.moveFlag(s, t, off[0], off[1]), 'not off the road');
});

test('Factory: a soldier holds an Ant (it stops), hits it 2 a second (the free one hits it too), and the Ant bites back 1 a second', () => {
  const { s, t, d0 } = game();
  const a = put(s, 'ant', d0 - 1.5); a.hp = a.max = 100;
  stepN(s, 40);
  const stop = d0 - BP.FAC_GAP; assert.ok(Math.abs(a.d - stop) < 1e-6, 'stopped at the flag: ' + a.d);
  const d1 = a.d, h1 = a.hp, m = t.men.find((u) => u.hold === a); assert.ok(m, 'held'); const mh = m.hp;
  stepN(s, 40);
  assert.equal(a.d, d1, 'still held'); assert.ok(Math.abs(h1 - a.hp - 8) < 1e-6, '2 soldiers x 2 a second: ' + (h1 - a.hp));
  assert.ok(Math.abs(mh - m.hp - 2) < 1e-6, 'bite 1 a second: ' + (mh - m.hp));
  assert.equal(t.men.filter((u) => !u.hold).length, 1, 'the other soldier is free');
});

test('Factory: a held boss hits 5 a second; a fallen soldier is back in 8 s; all are back at the wave start', () => {
  const { s, t, d0 } = game();
  const q = put(s, 'queen', d0 - 0.5); q.hp = q.max = 1e6;
  let n = 0; while (!t.men.some((u) => u.hold === q) && n++ < 60) stepN(s, 1);
  const m = t.men.find((u) => u.hold === q); assert.ok(m);
  const h = m.hp; stepN(s, 20); assert.ok(Math.abs(h - m.hp - 5) < 1e-6, 'a boss: 5 a second');
  stepN(s, 60);
  const dead = t.men.filter((u) => u.hp <= 0); assert.ok(dead.length >= 1, 'a soldier fell');
  assert.ok(dead.every((u) => u.rt > 0 && u.rt <= 8));
  const u0 = dead[0]; while (u0.hp <= 0 && s.time < 100) stepN(s, 1);
  assert.ok(u0.hp === BP.TOWERS.factory.manHp, 'back, healed');
  s.bugs = []; s.running = false; s.queue = []; t.men.forEach((u) => { u.hp = 0; u.rt = 5; });
  assert.ok(BP.startWave(s)); assert.ok(t.men.every((u) => u.hp === 8 && u.rt === 0), 'every soldier back at the wave start');
});

test('Factory: with every soldier busy the next bug walks past; flyers, diggers under ground and hops pass', () => {
  const { s, t, d0 } = game();
  const a = put(s, 'ant', d0 - 0.4), b = put(s, 'ant', d0 - 0.6), c = put(s, 'ant', d0 - 0.8);
  [a, b, c].forEach((x) => { x.hp = x.max = 1e6; });
  stepN(s, 60);
  assert.ok(c.d > d0, 'the 3rd Ant walks past: ' + c.d); assert.ok(a.d < d0 && b.d < d0, 'two are held');
  const g2 = game(), m = put(g2.s, 'moth', g2.d0 - 0.5); m.hp = m.max = 1e6; stepN(g2.s, 40); assert.ok(m.d > g2.d0, 'a Moth flies over');
  const g3 = game(), w = put(g3.s, 'weevil', g3.d0 - 0.4); w.hp = w.max = 1e6; w.under = 3; w.digT = 99; stepN(g3.s, 20); assert.ok(!g3.t.men.some((u) => u.hold === w), 'under ground: no hold');
  const g4 = game(), hp = put(g4.s, 'hopper', g4.d0 - 0.6); hp.hp = hp.max = 1e6; hp.hopT = 2; stepN(g4.s, 30);
  assert.ok(g4.t.men.some((u) => u.hold === hp), 'held first'); stepN(g4.s, 20); assert.ok(hp.d > g4.d0, 'a hop jumps over the flag: ' + hp.d);
});

test('Factory: soldiers hit through shells (a Beetle takes 2 a second from each)', () => {
  const { s, d0 } = game();
  const b = put(s, 'beetle', d0 - 0.5); b.hp = b.max = 1e6; stepN(s, 20); const h = b.hp; stepN(s, 40);
  assert.ok(Math.abs(h - b.hp - 8) < 1e-6, 'through the shell, 2 soldiers: ' + (h - b.hp));
});

test('Factory: a held bug is not healed, and a held Nurse heals no one', () => {
  const { s, t, d0 } = game();
  const n = put(s, 'nurse', d0 - 0.4), a = put(s, 'ant', d0 - 1.6); n.hp = n.max = 1e6; a.hp = 1; a.max = 100; n.stunT = 0;
  stepN(s, 20); assert.ok(t.men.some((u) => u.hold === n), 'the Nurse is held');
  const ah = a.hp; a.stunT = 99; stepN(s, 20); assert.ok(a.hp <= ah + 1e-9, 'a held Nurse heals no one: ' + ah + ' -> ' + a.hp);
  const g = game(), h = put(g.s, 'ant', g.d0 - 0.4), nn = put(g.s, 'nurse', g.d0 - 1.2); h.hp = 50; h.max = 1e6; nn.hp = nn.max = 1e6; nn.stunT = 99;
  stepN(g.s, 20); assert.ok(g.t.men.some((u) => u.hold === h)); const hh = h.hp; stepN(g.s, 20); assert.ok(h.hp < hh, 'the held Ant is not healed: ' + hh + ' -> ' + h.hp);
});

test('Factory: a charge tramples one soldier and runs on; Brace knocks it down 2 s instead', () => {
  for (const brace of [false, true]) {
    const { s, t, d0 } = game(brace ? { 'factory:3': 'a' } : {});
    const r = put(s, 'rhino', d0 - 0.4); r.hp = r.max = 1e6; r.chargeT = 1.5; r.chargeCd = 99;
    stepN(s, 30);
    assert.ok(r.d > d0, 'it ran on: ' + r.d);
    if (!brace) assert.equal(t.men.filter((u) => u.hp <= 0).length, 1, 'one soldier out');
    else { assert.equal(t.men.filter((u) => u.hp <= 0).length, 0, 'Brace: none out'); assert.equal(t.men.filter((u) => u.dn > 0).length, 1, 'one down'); }
  }
});

test('Factory: Mixer spills its mix every 8 s at the flag (Water: a pool, Ink, Oil), 2 at most; Candy Press drops mini cubes', () => {
  for (const mix of ['water', 'ink', 'oil']) {
    const { s, t, d0 } = game(); BP.upgrade(s, t); assert.ok(BP.upgrade(s, t, 'a')); assert.ok(BP.setMix(t, mix)); assert.equal(t.men.length, 3);
    const a = put(s, 'ant', 0.2); a.hp = a.max = 1e6; a.stunT = 1e9; a.d = d0 - 2; a.pos = BP.posAt(s.paths[0], a.d);
    stepN(s, 159); assert.equal(t.drops.length, 0, 'not before 8 s'); stepN(s, 2); assert.equal(t.drops.length, 1, 'at 8 s');
    if (mix === 'water') assert.equal(s.pools.length, 1); else assert.equal(Object.keys(s[mix === 'ink' ? 'tmpInk' : 'tmpOil']).length, 1);
    stepN(s, 160); assert.equal(t.drops.length, 2); stepN(s, 80); assert.equal(t.drops.length, 1, 'the first dried at 10 s, the 3rd not yet');
  }
  assert.ok(!BP.setMix(game().t, 'glue'));
  const { s, t, d0 } = game(); BP.upgrade(s, t); BP.upgrade(s, t, 'b');
  const a = put(s, 'ant', d0 - 2.5); a.hp = a.max = 1e6; a.stunT = 1e9;
  stepN(s, 161); const cube = s.towers.find((x) => x.mini === t.id); assert.ok(cube, 'a mini cube'); assert.equal(cube.hp, 6); assert.equal(cube.k, 'sugar');
  assert.ok(s.pathTiles[cube.c + ',' + cube.r]); assert.equal(BP.upCost(cube, s), null, 'no upgrade');
  stepN(s, 160); assert.equal(s.towers.filter((x) => x.mini).length, 2); stepN(s, 160); assert.equal(s.towers.filter((x) => x.mini).length, 2, '2 at most');
  s.bugs = []; s.queue = []; stepN(s, 1); assert.equal(s.running, false); assert.equal(s.towers.filter((x) => x.mini).length, 0, 'gone at the wave end');
});

test('Factory: tree boxes (Tough Boots, Cheap Factory, Strong Mix, Big Candy, Quick Drill, Sharp Spears, Fourth Man, Wide Spill)', () => {
  const at = (id) => { for (let i = 0; i < 5; i++) { const j = BP.TREE.factory.rows[i].findIndex((b) => b.id === id); if (j >= 0) return { ['factory:' + i]: 'ab'[j] }; } throw new Error(id); };
  const st = (tree, lvl, fork) => BP.stats({ k: 'factory', lvl: lvl || 0, fork, mods: BP.treeMods(tree) });
  assert.equal(st(at('facHp')).manHp, 11); assert.equal(st(at('facResp')).respawn, 5); assert.equal(st(at('facHit')).dmg, 3); assert.equal(st(at('facFour')).men, 3);
  assert.equal(st(at('facLife'), 2, 'a').life, 14); assert.equal(st(at('facMini'), 2, 'b').mini, 9);
  assert.equal(BP.costOf(BP.newGame(6, { tree: at('facCost') }), 'factory'), 65);
  const w = game(at('facWide')); BP.upgrade(w.s, w.t); BP.upgrade(w.s, w.t, 'a'); const a = put(w.s, 'ant', w.d0 - 2); a.hp = a.max = 1e6; a.stunT = 1e9;
  stepN(w.s, 161); assert.equal(w.s.pools.length, 2, 'Wide Spill: 2 squares');
});

test('Factory: Restart wave replays the same (cloneRun keeps the soldiers and their holds)', () => {
  const play = (s) => { s.queue = [0, 1, 2, 3, 4, 5].map((i) => ({ t: i % 2 ? 'nurse' : 'beetle', at: i * 0.7, scale: 1, path: 0 })); let n = 0; while (s.running && n++ < 4000) BP.step(s, 0.05); return JSON.stringify([s.lives, s.kills, s.gold, s.time.toFixed(2)]); };
  const { s } = game(); s.waveTime = 0; const c = BP.cloneRun(s);
  assert.equal(play(c), play(s));
});

test('Factory: kit aid counts it under Fast and Healers (not Flyers, Bosses, Shells); Mole Hill with bans: Flytrap in for the Ink Pot (v1.155.0)', () => {
  const by = (rows) => Object.fromEntries(rows.map((r) => [r.k, r]));
  const a = by(BP.kitAid(null, 10, ['factory'], 0));
  assert.equal(a.fast.st, 'ok'); assert.equal(a.heal.st, 'ok');
  assert.ok(!a.fly.who.includes('factory') && !a.boss.who.includes('factory') && !a.shell.who.includes('factory'));
  process.env.BAN = '1'; try { const sim = require('../tools/bugpath-sim.js'), r = sim.run('smart', 1, 10, 'full'); assert.ok(r.towers.some((t) => t.k === 'flytrap') && !r.towers.some((t) => t.k === 'ink' || t.k === 'glue'), 'Mole Hill with bans (v1.155.0 Ink Pot, Try Flytrap; Glue): the Flytrap in the bot kit, no Ink Pot or Glue'); } finally { delete process.env.BAN; }
});

// v1.205.3 bug fix (user report: "I built 6/6, sold 1, it still does not let me build"): the tower limit counts the
// towers you placed only, never the Candy Press's mini cubes (they sit in s.towers mid-wave) or the bases.
test('Factory: a Challenge tower limit leaves out mini cubes and bases (sell one at the cap, build again)', () => {
  const { s, t, d0 } = game(); BP.upgrade(s, t); BP.upgrade(s, t, 'b');
  const a = put(s, 'ant', d0 - 2.5); a.hp = a.max = 1e6; a.stunT = 1e9;
  stepN(s, 321); assert.equal(s.towers.filter((x) => x.mini).length, 2, '2 mini cubes out');
  const free = []; for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) if (BP.canBuild(s, c, r, null, 'pin') && BP.canBase(s, 'mag', c, r)) free.push([c, r]);
  assert.ok(free.length >= 5);
  assert.ok(BP.placeBase(s, 'mag', free[0][0], free[0][1])); assert.ok(BP.placeBase(s, 'mag', free[1][0], free[1][1]), '2 bases');
  const p1 = BP.build(s, 'pin', free[0][0], free[0][1]), p2 = BP.build(s, 'pin', free[2][0], free[2][1]); assert.ok(p1 && p2, 'a Pin on a base, a Pin on its own');
  s.cap = 3; assert.equal(BP.towerCount(s), 3, 'the Factory and 2 Pins: not the cubes, not the bases');
  assert.ok(BP.atCap(s)); assert.equal(BP.build(s, 'pin', free[3][0], free[3][1]), null, 'at the cap: no build');
  BP.sell(s, p2); assert.equal(BP.towerCount(s), 2); assert.ok(!BP.atCap(s), 'one sold: a slot is free');
  assert.ok(BP.build(s, 'pin', free[3][0], free[3][1]), 'one sold: a build works, cubes still out');
  assert.ok(BP.atCap(s)); assert.equal(s.towers.filter((x) => x.mini).length, 2);
});
