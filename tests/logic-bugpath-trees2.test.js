// Bug Path v1.144.0 trees v2 (design offline-apps-design/bug-path-2/trees-v2): the tree's shape (5 rows a tower, 4 for
// Sugar Cube and Honey Pot, Common 10, six 3-pick rows, costs to 4380), side c in buy / pick / save, and one check a
// new box: each runs a small scene with the box and without it. Run: node --test tests/logic-bugpath-trees2.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

const where = {};
BP.BRANCHES.forEach((br) => BP.TREE[br].rows.forEach((row, i) => row.forEach((b, j) => { where[b.id] = [br, i, 'abc'[j]]; })));
// v1.145.1 thrown shots (Ink Pot, Pin, Tack, Slingshot, Pepper) hit when they land, up to 0.25 s later. The mechanic
// tests here check hit math step by step, so their games hit at once (s.instant). Bot sims and challenge plans
// (newGame from tools/bugpath-sim.js or challenge.js) play for real.
const NEW_GAME = BP.newGame;
BP.newGame = function (m, o) { const s = NEW_GAME(m, o); if (!/bugpath-sim\.js|challenge\.js/.test(new Error().stack)) s.instant = 1; return s; };
function game(ids, map, kit) {
  const tree = {}; (ids || []).forEach((id) => { const w = where[id]; assert.ok(w, id); tree[BP.treeKey(w[0], w[1])] = w[2]; });
  const s = BP.newGame(map || 1, { tree, kit: kit || BP.ORDER }); s.gold = 99999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; return s;
}
function bug(s, t, d, o) { const b = BP.addBug(s, t, d, 1, 0); Object.assign(b, o || {}); return b; }
function tower(s, k, c, r, lvl, side) { const t = BP.build(s, k, c, r); assert.ok(t, 'build ' + k + ' at ' + c + ',' + r); for (let i = 0; i < (lvl || 0); i++) assert.ok(BP.upgrade(s, t, side), 'upgrade ' + k); return t; }
function run(s, sec) { for (let i = 0; i < Math.round(sec / 0.05); i++) BP.step(s, 0.05); }
const ab = (id, f, map) => [f(game([id], map)), f(game([], map))];   // [with the box, without]
// map 1 (Switchback, 7 x 11): the road runs (1,0) down to (1,3), right to (5,3), down to (5,6), left to (1,6) ...
// d 6 = (3.5, 3.5) on the top row of road; square (3,2) sits right above it, (3,4) below it.

test('trees v2: 5 rows a tower (Sugar Cube, Honey Pot 4), Common 10, six 3-pick rows, a full tree is 4380 Crumbs', () => {
  for (const br of BP.BRANCHES) assert.equal(BP.TREE[br].rows.length, br === 'common' ? 10 : br === 'sugar' || br === 'honey' ? 4 : 5, br);
  const three = BP.BRANCHES.flatMap((br) => BP.TREE[br].rows.map((r, i) => r.length === 3 ? br + ':' + i : null)).filter(Boolean);
  assert.deepEqual(three, ['common:4', 'pin:4', 'ink:4', 'glue:4', 'lamp:4', 'stamp:4', 'torch:3', 'rod:3']);   // combo-balance: + White Heat (Torch row 4 c) and Dry Bolt (Storm Rod row 4 c)
  assert.deepEqual(BP.ROW_COSTS.tower, [10, 20, 30, 50, 80]); assert.deepEqual(BP.ROW_COSTS.common, [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);
  const full = {}; BP.BRANCHES.forEach((br) => BP.TREE[br].rows.forEach((r, i) => { full[BP.treeKey(br, i)] = 'a'; }));
  assert.equal(BP.treeSpent(full), 4380);   // v1.146.0 + the Factory's 5 rows (190)
  assert.equal(BP.branchSpent(full, 'common'), 550); assert.equal(BP.branchSpent(full, 'pin'), 190); assert.equal(BP.branchSpent(full, 'sugar'), 110);
  const ids = Object.keys(where); assert.equal(new Set(ids).size, ids.length, 'box ids are unique');
  for (const br of BP.BRANCHES) BP.TREE[br].rows.slice(3).flat().forEach((b) => { if (b.fork) assert.ok(BP.FORKS[br][b.fork], br + ' ' + b.id); });
  for (const id of ids) assert.ok(BP.words.TREE[id], 'an icon line for ' + id);
});
test('trees v2: buy and pick side c on a 3-pick row; not on a 2-pick row; the save keeps it; respec gives 70% back', () => {
  const sv = BP.blankSave(); sv.crumbs = 10000;
  for (let i = 0; i < 4; i++) assert.ok(BP.buyRow(sv, 'pin', i, 'a'));
  assert.equal(sv.crumbs, 10000 - 110);
  assert.ok(BP.buyRow(sv, 'pin', 4, 'c')); assert.equal(sv.tree['pin:4'], 'c'); assert.equal(sv.crumbs, 10000 - 190);
  assert.ok(BP.treeMods(sv.tree).pinLast, 'side c is Last Guard');
  assert.ok(!BP.pickSide(sv, 'pin', 3, 'c'), 'no side c on row 4'); assert.ok(BP.pickSide(sv, 'pin', 4, 'b')); assert.ok(BP.treeMods(sv.tree).pinFour);
  assert.ok(BP.pickSide(sv, 'pin', 4, 'c'));
  const rt = BP.readSave(JSON.stringify(sv)); assert.equal(rt.tree['pin:4'], 'c', 'the save keeps side c');
  const bad = BP.readSave(JSON.stringify(Object.assign({}, sv, { tree: { 'pin:0': 'a', 'pin:1': 'c' } }))); assert.deepEqual(bad.tree, { 'pin:0': 'a' }, 'side c on a 2-pick row is cleaned');
  assert.equal(BP.canBuyRow(Object.assign(BP.blankSave(), { crumbs: 49, tree: { 'ink:0': 'a', 'ink:1': 'a', 'ink:2': 'a' } }), 'ink', 3), false, 'row 4 costs 50');
  const back = BP.respecBranch(sv, 'pin'); assert.equal(back, Math.floor(190 * 0.7));
  const old = BP.readSave(JSON.stringify({ v: 2, best: {}, crumbs: 5, tree: { 'pin:0': 'a', 'pin:1': 'b', 'pin:2': 'a', 'common:3': 'b' } }));
  assert.deepEqual(old.tree, { 'pin:0': 'a', 'pin:1': 'b', 'pin:2': 'a' }, 'old saves keep their rows (a gap still ends a branch)');
});

// ---- Common rows 5-10
test('Common 5: Builder -10% builds, Upgrader -10% upgrades, Saver +5% of kept gold (max 15)', () => {
  assert.deepEqual(ab('cBuild', (s) => BP.costOf(s, 'ink')), [81, 90]);
  assert.deepEqual(ab('cUp', (s) => { const t = BP.build(s, 'stamp', 3, 2); BP.upgrade(s, t); return BP.upCost(t, s, 'a'); }), [135, 150]);
  const sv = (id, gold) => { const s = game(id ? [id] : []); s.queue = []; s.gold = gold; BP.step(s, 0.05); return s.gold - gold; };
  assert.equal(sv('cSave', 200) - sv(null, 200), Math.floor((200 + BP.waveGold(game([]), 1)) * 0.05)); assert.equal(sv('cSave', 5000) - sv(null, 5000), 15);
});
test('Common 6: Second Wind +3 lives once below 5; Thick Skin: a boss bites 1 less', () => {
  const leak = (ids, t, lives) => { const s = game(ids); s.lives = lives; const L = s.paths[0].len; bug(s, t, L - 0.01); BP.step(s, 0.05); return s; };
  let s = leak(['cWind'], 'ant', 5); assert.equal(s.lives, 7); assert.equal(s.windUsed, 1);
  bug(s, 'ant', s.paths[0].len - 0.01); s.lives = 4; BP.step(s, 0.05); assert.equal(s.lives, 3, 'once a run');
  assert.equal(leak([], 'ant', 5).lives, 4);
  const q = BP.BUGS.queen.bite; assert.equal(leak(['cSkin'], 'queen', 20).lives, 20 - q + 1); assert.equal(leak([], 'queen', 20).lives, 20 - q);
});
test('Common 7: Free Move once a run (no gold); Cheap Bases -20%', () => {
  const s = game(['cMove']), t = BP.build(s, 'pin', 3, 2), g = s.gold;
  assert.ok(BP.canMove(s, t)); assert.ok(BP.moveTower(s, t, 3, 4)); assert.deepEqual([t.c, t.r, s.gold], [3, 4, g]);
  assert.ok(!BP.moveTower(s, t, 3, 2), 'once a run'); assert.ok(!BP.moveTower(game([]), BP.build(game([]), 'pin', 3, 2), 3, 4));
  const s2 = game(['cMove']), t2 = BP.build(s2, 'pin', 3, 2); assert.ok(!BP.moveTower(s2, t2, 1, 2), 'not onto the road');
  assert.deepEqual(ab('cBase', (x) => BP.baseCost(x, 'cork')), [Math.round(BP.BASES.cork.cost * 0.8), BP.BASES.cork.cost]);
  const s3 = game(['cBase']), b = BP.placeBase(s3, 'cork', 3, 2); assert.equal(b.spent, Math.round(BP.BASES.cork.cost * 0.8));
});
test('Common 8: Aim All (any shooter aims); Spotter: a hidden bug a tower saw stays seen 1 s', () => {
  const [w, wo] = ab('cAim', (s) => BP.setAim(BP.build(s, 'ink', 3, 2), 's')); assert.deepEqual([w, wo], [true, false]);
  assert.ok(!BP.setAim(BP.build(game(['cAim']), 'mirror', 3, 2), 's'), 'not a Mirror');
  const spot = (ids) => { const s = game(ids), L = BP.build(s, 'lamp', 3, 2), b = bug(s, 'shade', 6); BP.step(s, 0.05); BP.sell(s, L); return BP.seen(s, b, 0); };
  assert.deepEqual([spot(['cSpot']), spot([])], [true, false]);
});
test('Common 9: Map Smart: a high shelf +0.625 range (not +0.5); Long Combos: Wet and Oiled last 20% longer', () => {
  const shelf = (ids) => { const s = game(ids, 22); const k = Object.keys(s.bsq).find((q) => s.bsq[q] === 'shelf').split(',').map(Number); const t = BP.build(s, 'pin', k[0], k[1]); return BP.runStats(s, t).range; };
  assert.equal(Math.round((shelf(['cPlace']) - shelf([])) * 100) / 100, 0.13);   // +0.625 (ranges keep 2 places)
  const wet = (ids) => { const s = game(ids), b = bug(s, 'ant', 2); b.wetT = 2; b.oilT = 2; run(s, 1); return [Math.round(b.wetT * 100) / 100, Math.round(b.oilT * 100) / 100]; };
  assert.deepEqual(wet(['cCombo']), [1.17, 1.17]); assert.deepEqual(wet([]), [1, 1]);
});
test('Common 10: Slow Start (a boss 15% slower its first 5 s); Boss Bounty +25 gold a boss kill', () => {
  const walk = (ids) => { const s = game(ids), b = bug(s, 'queen', 1); run(s, 2); return b.d; };
  const [w, wo] = [walk(['cBossSlow']), walk([])]; assert.ok(Math.abs((w - 1) / (wo - 1) - 0.85) < 0.02, w + ' / ' + wo);
  const kill = (ids) => { const s = game(ids), b = bug(s, 'queen', 1); b.hp = 0; const g = s.gold; BP.step(s, 0.05); return s.gold - g; };
  assert.equal(kill(['cBossGold']) - kill([]), 25);
});
// ---- Pin
test('Pin 4: Pin Pack (a Pin within 1.2 of a Pin: 10% faster); Lone Pin (no tower within 1.5: +0.5 hit)', () => {
  const pack = (ids) => { const s = game(ids), t = BP.build(s, 'pin', 3, 2); BP.build(s, 'pin', 4, 2); return BP.runStats(s, t).rate; };
  assert.equal(pack(['pinPack']), 0.45); assert.equal(pack([]), 0.5);
  const lone = (ids, other) => { const s = game(ids), t = BP.build(s, 'pin', 3, 2); if (other) BP.build(s, 'ink', 4, 2); return BP.runStats(s, t).dmg; };
  assert.equal(lone(['pinLone']), 1.5); assert.equal(lone(['pinLone'], 1), 1); assert.equal(lone([]), 1);
});
test('Pin 5 (3-pick): Pin Down (Big Needle stops 0.3 s), Four Shot (4 pins), Last Guard (x2 on the last 3 squares)', () => {
  const down = (ids) => { const s = game(ids); tower(s, 'pin', 3, 2, 2, 'a'); const b = bug(s, 'beetle', 6, { hp: 999, max: 999 }); b.t = 'roach'; BP.step(s, 0.05); return b.stunT; };
  assert.ok(down(['pinDown']) > 0.2); assert.equal(down([]), 0);
  assert.deepEqual(ab('pinFour', (s) => BP.stats(tower(s, 'pin', 3, 2, 2, 'b')).shots), [4, 3]);
  const last = (ids) => { const s = game(ids), b = bug(s, 'roach', s.paths[0].len - 2, { hp: 99, max: 99 }); s.curT = BP.build(s, 'pin', 4, 10); return BP.hit(s, b, 1, 'point', 0, false); };
  assert.deepEqual([last(['pinLast']), last([])], [2, 1]);
});
// ---- Ink Pot
test('Ink Pot 4: Ink Trail (inked road 2 s), Thick Ink (Ink +2 s)', () => {
  const blot = (ids) => { const s = game(ids); BP.build(s, 'ink', 3, 2); const b = bug(s, 'roach', 6, { hp: 99, max: 99 }); BP.step(s, 0.05); return [b.inkT, Object.keys(s.tmpInk || {}).length]; };
  const [w, wo] = [blot(['inkTrail']), blot([])]; assert.equal(w[1], 1); assert.equal(wo[1], 0);
  assert.ok(Math.abs(blot(['inkLong'])[0] - (BP.STATUS.ink + 2)) < 0.06);
  const s = game(['inkTrail']); s.tmpInk = { '3,3': 2 }; const b = bug(s, 'ant', 6); BP.step(s, 0.05); assert.ok(b.inkT > 0, 'a bug on the inked road is Inked');
});
test('Ink Pot 5 (3-pick): Splat (a Heavy Ink kill splashes 3), Deep Well (a dying Well bug passes it), Boss Blot (every 4th on the boss)', () => {
  const splat = (ids) => { const s = game(ids); tower(s, 'ink', 3, 2, 2, 'a'); bug(s, 'ant', 6, { hp: 1 }); const far = bug(s, 'roach', 6.0, { hp: 99, max: 99 }); far.d = 6; far.pos = [3.5 + 1.5, 3.5]; BP.step(s, 0.05); return 99 - far.hp; };
  assert.ok(splat(['inkSplat']) > splat([]), 'the kill splashes the bug 1.5 away (out of the 0.9 blot)');
  const pass = (ids) => { const s = game(ids), d = bug(s, 'ant', 6, { hp: 0, wellT: 2, wellB: 1 }), o = bug(s, 'roach', 6.5); BP.step(s, 0.05); return o.wellT > 0; };
  assert.deepEqual([pass(['inkPass']), pass([])], [true, false]);
  const aim = (ids) => { const s = game(ids), t = BP.build(s, 'ink', 3, 2); t.n = 3; bug(s, 'ant', 7.4); const q = bug(s, 'queen', 4.6); BP.step(s, 0.05); return q.max - q.hp; };
  assert.ok(aim(['inkAim']) > 0 && aim([]) === 0, 'the 4th blot lands on the boss');
});

// ---- Glue
test('Glue 4: Sky Glue (1 flyer a shot, half glue, not flying bosses); Slick (glued: no hop, dash or dig)', () => {
  const sky = (ids) => { const s = game(ids); BP.build(s, 'glue', 3, 2); const m = bug(s, 'moth', 6), m2 = bug(s, 'moth', 5.8); BP.step(s, 0.05); return [m.glueT > 0, m2.glueT > 0, m.slowF]; };
  assert.deepEqual(sky(['glueSky']).slice(0, 2), [true, false]); assert.equal(sky(['glueSky'])[2], 0.25); assert.deepEqual(sky([]).slice(0, 2), [false, false]);
  const hop = (ids) => { const s = game(ids), b = bug(s, 'hopper', 3, { glueT: 5, slowT: 5, slowF: 0.5, hopT: 0.05 }); const d0 = b.d; BP.step(s, 0.1); return b.d - d0; };
  assert.ok(hop(['glueSlick']) < 0.5 && hop([]) > 1, 'a glued Hopper does not hop');
});
test('Glue 5 (3-pick): Melt (Acid Glue takes the shell off), Hard Set (3rd Super Glue stops 1 s), Boss Lock (all glue on the boss)', () => {
  const melt = (ids) => { const s = game(ids), g = tower(s, 'glue', 3, 2, 2, 'a'), b = bug(s, 'beetle', 6, { hp: 50, max: 50, acidT: 2, acid: 2, acidBy: g }); s.curT = BP.build(s, 'pin', 4, 2); return BP.hit(s, b, 1, 'point', 0, false); };
  assert.deepEqual([melt(['glueMelt']) > 0, melt([])], [true, 0]);
  const set = (ids) => { const s = game(ids), g = tower(s, 'glue', 3, 2, 2, 'b'), b = bug(s, 'roach', 6, { hp: 999, max: 999 }); let st = 0; for (let i = 0; i < 3; i++) { g.cd = 0; b.slowT = 0; b.stunT = 0; BP.step(s, 0.05); st = b.stunT; } return st; };
  assert.ok(set(['glueSet']) > 0.9 && set([]) < 0.7);
  const lock = (ids) => { const s = game(ids); BP.build(s, 'glue', 3, 2); const a = bug(s, 'ant', 6.6), q = bug(s, 'queen', 5.6); BP.step(s, 0.05); return [a.glueT > 0, q.glueT > 0]; };
  assert.deepEqual(lock(['glueLock']), [false, true]); assert.deepEqual(lock([]), [true, true]);
});
// ---- Lamp
test('Lamp 4: Flash (every 6th spark shows hidden bugs in its range 2 s); Static (+0.5 from Pins and Tacks 1 s)', () => {
  const flash = (ids) => { const s = game(ids), L = BP.build(s, 'lamp', 3, 2); L.n = 5; bug(s, 'ant', 6, { hp: 99, max: 99 }); BP.step(s, 0.05); return (s.flashes || []).length; };
  assert.deepEqual([flash(['lampFlash']), flash([])], [1, 0]);
  const s = game(['lampFlash']); s.flashes = [{ p: [3.5, 3.5], r: 2, t: 2 }]; assert.ok(BP.seen(s, bug(s, 'shade', 6), 0), 'a Flash shows a hidden bug');
  const stat = (ids) => { const s2 = game(ids); BP.build(s2, 'lamp', 3, 2); const b = bug(s2, 'roach', 6, { hp: 99, max: 99 }); BP.step(s2, 0.05); s2.curT = BP.build(s2, 'pin', 4, 2); return BP.hit(s2, b, 1, 'point', 0, false); };
  assert.deepEqual([stat(['lampStatic']), stat([])], [1.5, 1]);
});
test('Lamp 5 (3-pick): Beacon (towers in See Far light +0.3 range), Hearth (a Glow kill fires again), Storm Lamp (+2 jumps, half light)', () => {
  const bea = (ids) => { const s = game(ids); tower(s, 'lamp', 3, 2, 2, 'a'); return BP.runStats(s, BP.build(s, 'pin', 4, 2)).range; };
  assert.equal(Math.round((bea(['lampBeacon']) - bea([])) * 100) / 100, 0.3);
  const hearth = (ids) => { const s = game(ids); tower(s, 'lamp', 3, 0, 2, 'b'); const p = BP.build(s, 'pin', 3, 2); bug(s, 'ant', 6, { hp: 0.5 }); BP.step(s, 0.05); return p.cd; };
  assert.equal(hearth(['lampHearth']), 0); assert.ok(hearth([]) > 0);
  const st = (ids) => { const s = game(ids), L = tower(s, 'lamp', 3, 2, 2, 'b'); return [BP.stats(L).chain, BP.lightR(L), BP.stats(L).glow]; };
  const [w, wo] = [st(['lampStorm']), st([])]; assert.equal(w[0], wo[0] + 2); assert.equal(w[1], wo[1] / 2); assert.equal(w[2], wo[2] / 2);
});
// ---- Stamp
test('Stamp 4: Kick (the stamped bug 0.2 back, not bosses); Wind Up (after 3 s with no bug: x1.5)', () => {
  const kick = (ids, t) => { const s = game(ids); BP.build(s, 'stamp', 3, 2); const b = bug(s, t, 6, { hp: 999, max: 999 }); BP.step(s, 0.05); return b.d; };
  assert.ok(kick(['stampKick'], 'roach') < kick([], 'roach') - 0.1); assert.ok(Math.abs(kick(['stampKick'], 'queen') - kick([], 'queen')) < 1e-9, 'not a boss');
  const wind = (ids) => { const s = game(ids), t = BP.build(s, 'stamp', 3, 2); s.time = 10; t.lastAt = 1; const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); BP.step(s, 0.05); return 999 - b.hp; };
  assert.equal(wind(['stampWind']), wind([]) * 1.5);
});
test('Stamp 5 (3-pick): Aftershock (the Quake again 1 s later, half), Crack (Big Boot breaks a shell), Swatter (half on flyers)', () => {
  const aft = (ids) => { const s = game(ids); tower(s, 'stamp', 3, 2, 2, 'a'); const b = bug(s, 'roach', 6, { hp: 999, max: 999, sp: 0 }); b.stunT = 9; BP.step(s, 0.05); const h1 = b.hp; run(s, 1.1); return [999 - h1, h1 - b.hp]; };
  const [w] = [aft(['stampAfter'])]; assert.ok(Math.abs(w[1] - w[0] / 2) < 0.01, JSON.stringify(w)); assert.equal(aft([])[1], 0);
  const crack = (ids) => { const s = game(ids); tower(s, 'stamp', 3, 2, 2, 'b'); const b = bug(s, 'beetle', 6, { hp: 999, max: 999 }); BP.step(s, 0.05); s.curT = BP.build(s, 'pin', 4, 2); return BP.hit(s, b, 1, 'point', 0, false); };
  assert.deepEqual([crack(['stampCrack']), crack([])], [1, 0]);
  const swat = (ids) => { const s = game(ids); BP.build(s, 'stamp', 3, 2); const m = bug(s, 'moth', 6, { hp: 99, max: 99 }); BP.step(s, 0.05); return 99 - m.hp; };
  assert.deepEqual([swat(['stampSwat']), swat([])], [BP.TOWERS.stamp.dmg / 2, 0]);
});
// ---- Sprinkler
test('Sprinkler 4: Pile Up (pushed into a bug: both stop 0.3 s); Puddle (a spray leaves a puddle 2 s: slow, Wet)', () => {
  const pile = (ids) => { const s = game(ids); BP.build(s, 'sprinkler', 3, 2); const a = bug(s, 'roach', 6), b = bug(s, 'roach', 5.6); a.pushed = 0; b.pushed = 3; BP.step(s, 0.05); return [a.stunT > 0, b.stunT > 0]; };
  assert.deepEqual(pile(['sprPile']), [true, true]); assert.deepEqual(pile([]), [false, false]);
  const pud = (ids) => { const s = game(ids); BP.build(s, 'sprinkler', 3, 2); bug(s, 'roach', 6); BP.step(s, 0.05); return (s.pools || []).length; };
  assert.deepEqual([pud(['sprPuddle']), pud([])], [1, 0]);
});
test('Sprinkler 5: Water Wall (a Jet push moves the bug behind 0.3); Swamp (Flood on an Inked or glued bug: stop 0.5 s, once)', () => {
  const wall = (ids) => { const s = game(ids); tower(s, 'sprinkler', 3, 2, 2, 'a'); [6.9, 6.6, 6.3, 6].forEach((d) => bug(s, 'roach', d)); const b = bug(s, 'roach', 5.4); const d0 = b.d; /* 4 pushed (a Jet's multi), the 5th is behind them */ BP.step(s, 0.05); return d0 - b.d; };
  assert.ok(wall(['sprWall']) > 0.1 && wall([]) < 0.06);
  const sw = (ids) => { const s = game(ids); tower(s, 'sprinkler', 3, 2, 2, 'b'); const b = bug(s, 'roach', 6, { inkT: 2 }); BP.step(s, 0.05); return b.stunT; };
  assert.ok(sw(['sprSwamp']) > 0.4 && sw([]) === 0);
});
// ---- Slingshot
test('Slingshot 4: Ricochet (a kill bounces to 1 more bug); Twin Band (2 flyers at 60%)', () => {
  const rico = (ids) => { const s = game(ids); BP.build(s, 'sling', 3, 2); bug(s, 'moth', 6, { hp: 1 }); const o = bug(s, 'roach', 5, { hp: 99, max: 99 }); BP.step(s, 0.05); return 99 - o.hp; };
  assert.ok(rico(['slBounce']) > 0 && rico([]) === 0);
  const twin = (ids) => { const s = game(ids); BP.build(s, 'sling', 3, 2); const a = bug(s, 'moth', 6, { hp: 99, max: 99 }), b = bug(s, 'moth', 4, { hp: 99, max: 99 }); BP.step(s, 0.05); return [99 - a.hp, 99 - b.hp].map((x) => Math.round(x * 100) / 100); };
  assert.deepEqual(twin(['slTwin']), [2.4, 2.4]); assert.deepEqual(twin([]), [4, 0]);   // v1.155.0 hit 4
});
test('Slingshot 5: Shrapnel (Pebble Burst hits ground bugs for half); Big Net (a Net Shot nets 1 more flyer)', () => {
  const sh = (ids) => { const s = game(ids); tower(s, 'sling', 3, 2, 2, 'a'); bug(s, 'moth', 6, { hp: 99, max: 99 }); const g = bug(s, 'roach', 6.3, { hp: 99, max: 99 }); BP.step(s, 0.05); return 99 - g.hp; };
  assert.equal(sh(['slShrap']), 2.5); assert.equal(sh([]), 0);   // v1.155.0 Pebble Burst 5
  const net = (ids) => { const s = game(ids); tower(s, 'sling', 3, 2, 2, 'b'); const a = bug(s, 'moth', 6, { hp: 99, max: 99 }), b = bug(s, 'moth', 5.5, { hp: 99, max: 99 }); BP.step(s, 0.05); return [a.netT > 0, b.netT > 0]; };
  assert.deepEqual(net(['slBigNet']), [true, true]); assert.deepEqual(net([]), [true, false]);
});

// ---- Flytrap
test('Flytrap 4: Spit (2 hit a second while it digests); Big Mouth (eats level 2 Elites whole)', () => {
  const spit = (ids) => { const s = game(ids); BP.build(s, 'flytrap', 3, 2); bug(s, 'ant', 6); const o = bug(s, 'roach', 5.6, { hp: 99, max: 99, tier: 3 }); run(s, 1.1); return 99 - o.hp; };
  assert.ok(spit(['ftSpit']) >= 2 && spit([]) === 0, 'spits at a Leader it cannot eat');
  const el = (ids) => { const s = game(ids); BP.build(s, 'flytrap', 3, 2); const e = bug(s, 'roach', 6, { tier: 2, hp: 99, max: 99 }); BP.step(s, 0.05); return !!e.eaten; };
  assert.deepEqual([el(['ftElite']), el([])], [true, false]);
});
test('Flytrap 5: Hydra (Twin Head eats 3, digests 1 s longer); Lockjaw (an Iron Jaw bite stops a boss 0.5 s)', () => {
  const hy = (ids) => { const s = game(ids), t = tower(s, 'flytrap', 3, 2, 2, 'a'); return [BP.stats(t).eat, BP.stats(t).rate]; };
  const [w, wo] = [hy(['ftHydra']), hy([])]; assert.equal(w[0], 3); assert.equal(w[1], wo[1] + 1);
  const lj = (ids) => { const s = game(ids); tower(s, 'flytrap', 3, 2, 2, 'b'); const q = bug(s, 'queen', 6); BP.step(s, 0.05); return q.stunT; };
  assert.ok(lj(['ftLock']) > 0.4 && lj([]) === 0);
});
// ---- Tack
test('Tack 4: Spray (every 3rd tack hits all within 0.5); Splinter (a kill leaves 2 hit for the next bug)', () => {
  const sp = (ids) => { const s = game(ids), t = BP.build(s, 'tack', 3, 2); t.n = 2; bug(s, 'roach', 6, { hp: 99, max: 99 }); const o = bug(s, 'roach', 5.7, { hp: 99, max: 99 }); BP.step(s, 0.05); return 99 - o.hp; };
  assert.deepEqual([sp(['tackSpray']), sp([])], [1, 0]);
  const spl = (ids) => { const s = game(ids); BP.build(s, 'tack', 3, 2); bug(s, 'ant', 6, { hp: 1 }); BP.step(s, 0.05); const n = (s.splinters || []).length; const o = bug(s, 'roach', 5.9, { hp: 99, max: 99 }); s.towers = []; run(s, 0.3); return [n, 99 - o.hp]; };
  assert.deepEqual(spl(['tackSplinter']), [1, 2]); assert.deepEqual(spl([]), [0, 0]);
});
test('Tack 5: Tack Mat (Tack Strip hits 2 a shot); Drill (Steel Point goes through to the bug behind)', () => {
  assert.deepEqual(ab('tackMat', (s) => BP.stats(tower(s, 'tack', 3, 2, 2, 'a')).shots || 1), [2, 1]);
  const dr = (ids) => { const s = game(ids); tower(s, 'tack', 3, 2, 2, 'b'); bug(s, 'roach', 6, { hp: 99, max: 99 }); const o = bug(s, 'beetle', 5.5, { hp: 99, max: 99 }); BP.step(s, 0.05); return 99 - o.hp; };
  assert.ok(dr(['tackDrill']) > 0 && dr([]) === 0);
});
// ---- Pepper Shaker
test('Pepper 4: Drift (the cloud walks with the bugs 0.3 a second); Sneeze Push (in a cloud: 0.2 back every 2 s)', () => {
  const dr = (ids) => { const s = game(ids); BP.build(s, 'pepper', 3, 2); bug(s, 'roach', 6, { hp: 999, max: 999 }); BP.step(s, 0.05); const c = s.clouds[0], x0 = [c.x, c.y]; run(s, 1); return BP.dist(x0, [c.x, c.y]); };
  assert.ok(Math.abs(dr(['pepDrift']) - 0.3) < 0.05 && dr([]) === 0);
  const sn = (ids) => { const s = game(ids); s.clouds = [{ x: 3.5, y: 3.5, r: 3, dps: 1, t: 9, life: 9, slow: 0 }]; const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); b.stunT = 9; run(s, 2.1); return b.d; };
  assert.ok(Math.abs(sn(['pepSneeze']) - 5.8) < 0.01 && sn([]) === 6);
});
test('Pepper 5: Dust Storm (Big Shake clouds reach flyers); Lingering (Ghost Pepper: twice as long, one at a time)', () => {
  const ds = (ids) => { const s = game(ids); tower(s, 'pepper', 3, 2, 2, 'a'); bug(s, 'roach', 6, { hp: 999, max: 999 }); const m = bug(s, 'moth', 6.2, { hp: 99, max: 99 }); run(s, 0.5); return 99 - m.hp; };
  assert.ok(ds(['pepDust']) > 0 && ds([]) === 0);
  const lg = (ids) => { const s = game(ids), t = tower(s, 'pepper', 3, 2, 2, 'b'); bug(s, 'roach', 6, { hp: 9999, max: 9999 }); BP.step(s, 0.05); const life = s.clouds[0].life; t.cd = 0; BP.step(s, 0.05); return [life, s.clouds.length]; };
  const [w, wo] = [lg(['pepStay']), lg([])]; assert.equal(w[0], wo[0] * 2); assert.deepEqual([w[1], wo[1]], [1, 2]);
});
// ---- Sugar Cube
test('Sugar 4: Crumble (an eaten cube leaves crumbs: 30% slower 3 s); Decoy (flyers stop to chew too)', () => {
  const cr = (ids) => { const s = game(ids), c = BP.build(s, 'sugar', 3, 3); c.hp = 0.01; bug(s, 'roach', 4.5, { hp: 999, max: 999 }); run(s, 1.5); return (s.pools || []).length; };
  assert.deepEqual([cr(['sugCrumb']), cr([])], [1, 0]);
  const dc = (ids) => { const s = game(ids); BP.build(s, 'sugar', 3, 3); const m = bug(s, 'moth', 4.6); let ch = false; for (let i = 0; i < 30; i++) { BP.step(s, 0.05); ch = ch || !!m.chew; } return ch; };
  assert.deepEqual([dc(['sugDecoy']), dc([])], [true, false]);
});
// ---- Mirror
test('Mirror 4: Prism (a bounce splits in 2 chains at half); Sun Glass (no Lamp near: it sparks every 3 s)', () => {
  const pr = (ids) => { const s = game(ids); BP.build(s, 'lamp', 2, 2); BP.build(s, 'mirror', 3, 4); const a = bug(s, 'ant', 6, { hp: 99, max: 99 }); const b1 = bug(s, 'ant', 4.4, { hp: 99, max: 99 }), b2 = bug(s, 'ant', 7.6, { hp: 99, max: 99 }); [a, b1, b2].forEach((b) => { b.stunT = 9; }); BP.step(s, 0.05); return [99 - b1.hp, 99 - b2.hp].map((x) => Math.round(x * 100) / 100); };
  assert.deepEqual(pr(['mirPrism']), [0.5, 0.5]); assert.deepEqual(pr([]).sort(), [0, 1], 'without: one chain, one bug');
  const sun = (ids, lamp) => { const s = game(ids); BP.build(s, 'mirror', 3, 2); if (lamp) BP.build(s, 'lamp', 0, 2); const b = bug(s, 'roach', 6, { hp: 99, max: 99 }); b.stunT = 99; run(s, 3.1); return 99 - b.hp; };
  assert.equal(sun(['mirSun']), 1); assert.equal(sun([]), 0); assert.equal(sun(['mirSun'], 1) > 0 ? 'lamp hit' : 0, 'lamp hit', 'a Lamp near: the Lamp fires, the Mirror does not spark on its own');
});
test('Mirror 5: Mirror Maze (a Twin Mirror bounce: 1 more Mirror); Clear Lens (towers under the Lens see hidden bugs)', () => {
  const s0 = game([]); assert.equal(BP.runStats(s0, BP.build(s0, 'pin', 4, 2)).see, undefined);
  const le = (ids) => { const s = game(ids); tower(s, 'mirror', 3, 2, 2, 'b'); return !!BP.runStats(s, BP.build(s, 'pin', 4, 2)).see; };
  assert.deepEqual([le(['mirLensEye']), le([])], [true, false]);
  const mz = (ids) => { const s = game(ids); BP.build(s, 'lamp', 6, 6); [[0, 3], [6, 5], [3, 7], [2, 4]].forEach(([c, r]) => tower(s, 'mirror', c, r, 2, 'a'));
    for (let d = 0.5; d < 23; d += 1) bug(s, 'ant', d, { hp: 99, max: 99, stunT: 9 }); BP.step(s, 0.05); return s.fx.filter((f) => f.k === 'mirror').length; };
  assert.deepEqual([mz(['mirMaze']), mz([])], [3, 2], 'a 3rd Mirror bounce');
});
// ---- Snap Trap
test('Snap Trap 4: Spring Toss (a snapped bug 0.5 back, not bosses); Twin Snap (2 bugs)', () => {
  const ts = (ids) => { const s = game(ids); BP.build(s, 'trap', 3, 3); const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); BP.step(s, 0.05); return b.d; };
  assert.ok(Math.abs(ts(['trapToss']) - (ts([]) - 0.5)) < 0.06);
  const tw = (ids) => { const s = game(ids); BP.build(s, 'trap', 3, 3); const a = bug(s, 'roach', 6, { hp: 999, max: 999 }), b = bug(s, 'roach', 6.1, { hp: 999, max: 999 }); BP.step(s, 0.05); return [a.hp < 999, b.hp < 999].filter(Boolean).length; };
  assert.deepEqual([tw(['trapTwin']), tw([])], [2, 1]);
});
test('Snap Trap 5: Hair Trigger (Quick Spring resets at once after a kill); Iron Grip (Bear Jaw holds a boss 2 s)', () => {
  const ht = (ids) => { const s = game(ids), t = tower(s, 'trap', 3, 3, 2, 'a'); bug(s, 'ant', 6); BP.step(s, 0.05); return t.cd; };
  assert.equal(ht(['trapHair']), 0); assert.ok(ht([]) > 1);
  const ig = (ids) => { const s = game(ids); tower(s, 'trap', 3, 3, 2, 'b'); const q = bug(s, 'king', 6); BP.step(s, 0.05); return q.stunT; };
  assert.ok(ig(['trapGrip']) > 1.9 && ig([]) < 1.1);
});
// ---- Candle
test('Candle 4: Flicker (Lamp sparks through the flame catch fire); Smoke (no webs in the flame)', () => {
  const fl = (ids) => { const s = game(ids); BP.build(s, 'lamp', 2, 2); BP.build(s, 'candle', 3, 2); const b = bug(s, 'roach', 6, { hp: 99, max: 99 }); BP.step(s, 0.05); return b.burnT > 0; };
  assert.deepEqual([fl(['canSpark']), fl([])], [true, false]);
  const sm = (ids) => { const s = game(ids); BP.build(s, 'candle', 4, 1); const p = BP.build(s, 'pin', 4, 2); bug(s, 'spider', 6, { webT: 0.01, hp: 999, max: 999 }); BP.step(s, 0.05); return p.webT > 0; };
  assert.deepEqual([sm(['canSmoke']), sm([])], [false, true]);
});
test('Candle 5: Fire Line (Big Flame burns bugs that walk in it); Cold Wax (the Wax slow lasts 2 s after the burn)', () => {
  const fl = (ids) => { const s = game(ids); tower(s, 'candle', 3, 2, 2, 'a'); const b = bug(s, 'roach', 6); BP.step(s, 0.05); return b.burnT > 0; };
  assert.deepEqual([fl(['canLine']), fl([])], [true, false]);
  const wax = (ids) => { const s = game(ids); tower(s, 'candle', 3, 2, 2, 'b'); BP.build(s, 'ink', 2, 2); const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); run(s, 0.1); return b.slowT; };
  assert.ok(wax(['canCold']) > wax([]) + 1.9, 'the Wax slow lasts 2 s more');
});

// a free square next to the road at d (map any), nearest first, for tower k
function spot(s, d, k, skip) {
  const p = BP.posAt(s.paths[0], d); let best = null, bd = 1e9;
  for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BP.canBuild(s, c, r, null, k) && !(skip && skip.includes(c + ',' + r))) { const dd = BP.dist([c + 0.5, r + 0.5], p); if (dd < bd) { bd = dd; best = [c, r]; } }
  return best;
}
const at = (s, k, d, lvl, side) => { const q = spot(s, d, k); return tower(s, k, q[0], q[1], lvl, side); };
// ---- Torch (the Garage, stage 21)
test('Torch 4: Heat Haze (flyers in range 15% slower); Oil Can (each wave start: 1 oil square in range, dries at wave end)', () => {
  const hz = (ids) => { const s = game(ids, 21); at(s, 'torch', 6); bug(s, 'roach', 6, { hp: 999, max: 999 }); const m = bug(s, 'moth', 6.2, { hp: 999, max: 999 }); BP.step(s, 0.05); return m.slowF; };
  assert.deepEqual([hz(['torHaze']), hz([])], [0.15, 0]);
  const oc = (ids) => { const s = BP.newGame(21, { tree: ids.length ? { 'torch:3': 'b' } : {}, kit: BP.ORDER }); s.gold = 9999; const q = spot(s, 6, 'torch'); BP.build(s, 'torch', q[0], q[1]); const n0 = Object.keys(s.oil).length; BP.startWave(s); const n1 = Object.keys(s.oil).length; s.queue = []; s.bugs = []; BP.step(s, 0.05); return [n1 - n0, Object.keys(s.oil).length - n0]; };
  assert.deepEqual(oc(['torCan']), [1, 0]); assert.deepEqual(oc([]), [0, 0]);
});
test('Torch 5: Focus Flame (a Blowtorch on one bug: 10% faster a puff, up to 30%); Fire Trail (Drip-oiled bugs drip oil 3 s)', () => {
  const ff = (ids) => { const s = game(ids, 21), t = at(s, 'torch', 6, 2, 'a'); bug(s, 'roach', 6, { hp: 9999, max: 9999, stunT: 99 }); let n = 0; for (let i = 0; i < 200; i++) { BP.step(s, 0.05); } return t.n; };
  assert.ok(ff(['torFocus']) > ff([]) * 1.2, 'more puffs in 10 s');
  const tr = (ids) => { const s = game(ids, 21); at(s, 'torch', 6, 2, 'b'); bug(s, 'roach', 6, { hp: 9999, max: 9999 }); run(s, 1); return Object.keys(s.tmpOil || {}).length; };
  assert.ok(tr(['torTrail']) > 0 && tr([]) === 0);
});
// ---- Fan
test('Fan 4: Cross Wind (a pushed flyer pushes flyers within 0.4); Updraft (3 pushes: a flyer drops 1 s)', () => {
  const cw = (ids) => { const s = game(ids, 21); BP.build(s, 'fan', 3, 2); bug(s, 'moth', 4.7, { stunT: 9 }); const b = bug(s, 'moth', 4.35, { stunT: 9 }); const d0 = b.d; BP.step(s, 0.05); return d0 - b.d; };
  assert.ok(cw(['fanCross']) > 0.4 && cw([]) < 0.01, 'a flyer 0.35 behind, out of range, is pushed too');
  const up = (ids) => { const s = game(ids, 21); at(s, 'fan', 6); const m = bug(s, 'moth', 6, { pushed: 2 }); BP.step(s, 0.05); return m.landT > 0; };
  assert.deepEqual([up(['fanDrop']), up([])], [true, false]);
});
test('Fan 5: Wind Wall (Big Fan: 1 more push a bug); Forge (fire towers in the Bellows 15% faster)', () => {
  const ww = (ids) => { const s = game(ids, 21); at(s, 'fan', 6, 2, 'a'); const m = bug(s, 'moth', 6, { pushed: 3 }); const d0 = m.d; BP.step(s, 0.05); return m.d < d0 - 0.01; };
  assert.deepEqual([ww(['fanWall']), ww([])], [true, false]);
  const fg = (ids) => { const s = game(ids, 21), t = at(s, 'torch', 6); const q = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => [t.c + x, t.r + y]).find(([c, r]) => BP.canBuild(s, c, r, null, 'fan')); tower(s, 'fan', q[0], q[1], 2, 'b'); return BP.runStats(s, t).rate; };
  assert.equal(Math.round(fg(['fanForge']) / fg([]) * 100) / 100, 0.85);
});
// ---- Sniper (the Garage)
test('Sniper 4: Long Shot (hits bugs in tunnels and under bridges); Steady Aim (the first shot of a wave x2)', () => {
  const ls = (ids) => { const s = game(ids, 21), b = bug(s, 'roach', 6, { hp: 99, max: 99 }); b.tun = true; s.curT = null; return BP.hit(s, b, 5, 'snipe'); };
  assert.deepEqual([ls(['snUnder']), ls([])], [5, 0]);
  const sa = (ids) => { const s = game(ids, 21), t = at(s, 'sniper', 6); const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); BP.step(s, 0.05); const h1 = 999 - b.hp; t.cd = 0; BP.step(s, 0.05); return [h1, 999 - b.hp - h1]; };
  const w = sa(['snSteady']); assert.equal(w[0], w[1] * 2); const wo = sa([]); assert.equal(wo[0], wo[1]);
});
test('Sniper 5: Sky Line (v1.145.1: Pierce Shot hits flyers x1.5); Two Marks (Marker marks 2)', () => {
  const sk = (ids) => { const s = game(ids, 21), t = at(s, 'sniper', 6, 2, 'a'); const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); const tp = BP.towerPos(t); const m = bug(s, 'moth', 6, { hp: 999, max: 999 }); m.pos = [(tp[0] + b.pos[0]) / 2, (tp[1] + b.pos[1]) / 2]; m.stunT = 9; b.stunT = 9; BP.step(s, 0.05); return 999 - m.hp; };
  assert.deepEqual([sk(['snSky']), sk([])], [18, 12], 'v1.145.1: every Sniper hits flyers; Sky Line x1.5 on them');
  const tm = (ids) => { const s = game(ids, 21); at(s, 'sniper', 6, 2, 'b'); const a = bug(s, 'roach', 6, { hp: 999, max: 999 }), b = bug(s, 'roach', 4, { hp: 999, max: 999 }); BP.step(s, 0.05); return [a.snMarkT > 0, b.snMarkT > 0].filter(Boolean).length; };
  assert.deepEqual([tm(['snTwoMark']), tm([])], [2, 1]);
});
// ---- Storm Rod
test('Storm Rod 4: Lightning Rod (a Lamp spark ending near a Rod: +2 jumps); Rain Call (a bolt wets its first bug 2 s)', () => {
  const lr = (ids) => { const s = game(ids); BP.build(s, 'lamp', 2, 2); BP.build(s, 'rod', 3, 4); const bs = [6, 7, 8, 9].map((d) => bug(s, 'ant', d + 0.01, { hp: 99, max: 99, stunT: 9 })); s.towers = s.towers.filter((t) => t.k === 'lamp' || t.k === 'rod'); s.towers.find((t) => t.k === 'rod').cd = 9; BP.step(s, 0.05); return bs.filter((b) => b.hp < 99).length; };
  assert.ok(lr(['rodLight']) > lr([]), lr(['rodLight']) + ' vs ' + lr([]));
  const rc = (ids) => { const s = game(ids); BP.build(s, 'rod', 3, 2); const b = bug(s, 'roach', 6, { hp: 999, max: 999 }); BP.step(s, 0.05); return b.wetT > 0; };
  assert.deepEqual([rc(['rodRain']), rc([])], [true, false]);
});
test('Storm Rod 5: Thunderclap (the Thunder stun also hits bugs within 0.5); Overload (the last bug of a Chain Rod chain x2)', () => {
  const tc = (ids) => { const s = game(ids); tower(s, 'rod', 3, 2, 2, 'a'); bug(s, 'roach', 6, { hp: 999, max: 999 }); const o = bug(s, 'roach', 5.7, { hp: 999, max: 999 }); BP.step(s, 0.05); return o.stunT > 0; };
  assert.deepEqual([tc(['rodClap']), tc([])], [true, false]);
  const ov = (ids) => { const s = game(ids); tower(s, 'rod', 3, 2, 2, 'b'); const o = bug(s, 'roach', 6, { hp: 999, max: 999 }); bug(s, 'roach', 7, { hp: 999, max: 999 }); BP.step(s, 0.05); return 999 - o.hp; };   // the bolt hits the first (d 7), then jumps to the last (d 6)
  assert.equal(ov(['rodOver']), ov([]) * 2);
});
// ---- Rain Barrel
test('Rain Barrel 4: Rain Pool (a pour leaves a pool 3 s); Storm Drum (every 4th pour wets all in range)', () => {
  const rp = (ids) => { const s = game(ids); BP.build(s, 'barrel', 3, 2); bug(s, 'roach', 6); BP.step(s, 0.05); return (s.pools || []).length; };
  assert.deepEqual([rp(['barPuddle']), rp([])], [1, 0]);
  const sd = (ids) => { const s = game(ids), t = BP.build(s, 'barrel', 3, 2); t.n = 3; bug(s, 'roach', 6); const far = bug(s, 'roach', 4.6); BP.step(s, 0.05); return far.wetT > 0; };
  assert.deepEqual([sd(['barDrum']), sd([])], [true, false]);
});
test('Rain Barrel 5: Flash Flood (a Downpour pushes 0.2 back); Freeze (3 s in Cold Water: stop 0.5 s, once)', () => {
  const ff = (ids) => { const s = game(ids); tower(s, 'barrel', 3, 2, 2, 'a'); const b = bug(s, 'roach', 6, { stunT: 9 }); BP.step(s, 0.05); return b.d; };
  assert.ok(Math.abs(ff(['barFlash']) - 5.8) < 1e-6 && ff([]) === 6);
  const fz = (ids) => { const s = game(ids), t = tower(s, 'barrel', 3, 2, 2, 'b'); const b = bug(s, 'roach', 6, { hp: 9999, max: 9999 }); let st = 0; for (let i = 0; i < 70; i++) { b.d = 6; b.pos = BP.posAt(s.paths[0], 6); BP.step(s, 0.05); st = Math.max(st, b.frozen || 0); } return st; };
  assert.deepEqual([fz(['barFreeze']), fz([])], [1, 0]);
});
// ---- Honey Pot
test('Honey Pot 4: Bee Guard (bees sting 1 a second within 1.2); Last Drop (v1.151.0, was Royal Jelly: +1 life when a pot has paid all it holds)', () => {
  const bg = (ids) => { const s = game(ids); BP.build(s, 'honey', 3, 2); const b = bug(s, 'roach', 6, { hp: 99, max: 99, stunT: 9 }); run(s, 2.05); return 99 - b.hp; };
  assert.deepEqual([bg(['honGuard']), bg([])], [2, 0]);
  const rj = (ids) => { const s = game(ids), t = BP.build(s, 'honey', 3, 2); t.paid = BP.stats(t).hold - 5; s.queue = []; const l = s.lives; BP.step(s, 0.05); const l1 = s.lives; s.running = true; s.queue = []; BP.step(s, 0.05); return [l1 - l, s.lives - l1]; };
  assert.deepEqual(rj(['honJelly']), [1, 0]); assert.deepEqual(rj([]), [0, 0]);
});
