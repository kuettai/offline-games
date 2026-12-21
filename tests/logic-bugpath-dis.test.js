// Bug Path v1.149.0 trouble bugs (design offline-apps-design/bug-path-2/disruptors, the picks): the stop cap and grace,
// the Stink Bug, Click Beetle, Termite and Bombardier, the riders with each boss, the kit-aid chips and their answers.
// Run: node --test tests/logic-bugpath-dis.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

// The old Attic roads (map 16 before routes v2): down column 1 from the top, then along row 4. Mechanics only.
BP.MAPS[996] = Object.assign({}, BP.MAPS[16], { paths: [[[1, -1], [1, 4], [7, 4], [7, 8], [2, 8], [2, 11], [9, 11]]], roads: undefined, routes: undefined });
function game(kit) { const s = BP.newGame(996, { kit: kit || ['pin', 'ink', 'lamp', 'stamp', 'mirror', 'trap'] }); s.instant = 1; s.gold = 99999; s.running = true; s.wave = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }]; return s; }
function put(s, t, d) { const B = BP.BUGS[t], b = { id: s.nextId++, t, hp: B.hp, max: B.hp, d, path: 0, slowT: 0, slowF: 0, acid: 0, acidT: 0, scale: 1, stunT: 0, brT: 0 }; b.pos = BP.posAt(s.paths[0], d); s.bugs.push(b); return b; }
function stepN(s, n) { for (let i = 0; i < n; i++) BP.step(s, 0.05); }

test('bugpath v1.149.0: a third of your towers at most are stopped at once (1 at least); a freed tower is safe 2 s', () => {
  const s = game(); [[0, 1], [0, 2], [2, 2]].forEach((c) => BP.build(s, 'pin', c[0], c[1]));
  assert.equal(BP.stopCap(s), 1, '3 towers: 1');
  const a = put(s, 'spider', 2.5), b = put(s, 'spider', 2.6); a.hp = b.hp = 999; a.webT = b.webT = 0.01;
  BP.step(s, 0.05);
  assert.equal(s.towers.filter((t) => t.webT > 0).length, 1, 'two Spiders, one stopped tower');
  const w = s.towers.find((t) => t.webT > 0);
  stepN(s, 61);
  assert.ok(!(w.webT > 0) && w.graceT > 1.8, 'freed after 3 s, then safe');
  assert.equal(BP.stopTower(s, w, 3, 'web'), false, 'no stop in its grace');
  stepN(s, 41); assert.ok(!(w.graceT > 0)); assert.equal(BP.canStop(s, w), true, 'after 2 s it can stop again');
  const s9 = game(); for (let r = 0; r < 9; r++) BP.build(s9, 'pin', 0, r < 4 ? r : r + 1) || BP.build(s9, 'pin', 2, r);
  assert.ok(s9.towers.length >= 9); assert.equal(BP.stopCap(s9), Math.floor(s9.towers.length / 3));
  // a web on a support turns its help off (Q1 A); Clean Spring still keeps a trap snapping when webbed
  assert.equal(BP.GRACE, 2); assert.equal(BP.STOP_CAP, 1 / 3);
});

test('bugpath v1.149.0: a Stink Bug puffs every 6 s (first at 3 s): towers in its cloud have 40% less range; Wet: no puff; no stacking', () => {
  const s = game(), p = BP.build(s, 'pin', 0, 2), far = BP.build(s, 'pin', 4, 0);
  const r0 = BP.runStats(s, p).range, rf = BP.runStats(s, far).range;
  const k = put(s, 'stink', 2.8); k.hp = 999; k.slowT = 99; k.slowF = 1;   // held still
  stepN(s, 58); assert.equal((s.stinks || []).length, 0, 'not before 3 s');
  stepN(s, 3); assert.equal(s.stinks.length, 1, 'a cloud at 3 s'); assert.equal(s.stinks[0].r, 1.8);
  assert.equal(BP.runStats(s, p).range, Math.round(r0 * 0.6 * 100) / 100, '40% less');
  assert.equal(BP.runStats(s, far).range, rf, 'outside: full range');
  const k2 = put(s, 'stink', 2.8); k2.hp = 999; k2.stkT = 0.01; BP.step(s, 0.05);
  assert.equal(s.stinks.length, 2); assert.equal(BP.runStats(s, p).range, Math.round(r0 * 0.6 * 100) / 100, 'two clouds do not add up');
  stepN(s, 100); assert.ok(s.stinks.length <= 1, 'a cloud lasts 5 s');
  const w = game(), q = put(w, 'stink', 2.8); q.hp = 999; q.stkT = 0.01; q.wetT = 2; BP.step(w, 0.05);
  assert.equal((w.stinks || []).length, 0, 'a Wet Stink Bug cannot puff');
  assert.equal(BP.runStats(game(['sniper']), { k: 'sniper', c: 0, r: 2, lvl: 0, mods: {} }).range, BP.TOWERS.sniper.range, 'the Sniper keeps its whole map');
});

test('bugpath v1.149.0: a Click Beetle jams the tower whose hit does not kill it (1.2 s, once every 4 s); a kill makes no click', () => {
  const s = game(), p = BP.build(s, 'pin', 0, 2);
  const c = put(s, 'click', 2.5); c.hp = 50; c.max = 50; c.slowT = 99; c.slowF = 1;
  let n = 0; while (!(p.webT > 0) && n++ < 40) BP.step(s, 0.05);
  assert.equal(p.stopK, 'click'); assert.ok(Math.abs(p.webT - BP.BUGS.click.clickT) < 0.06, 'jammed 1.2 s');
  assert.ok(c.clickCd > 3.9, 'once every 4 s');
  const hp0 = c.hp; stepN(s, 20); assert.equal(c.hp, hp0, 'a jammed tower does not shoot');
  stepN(s, 20); assert.ok(c.hp < hp0, 'it shoots again'); assert.ok(!(p.webT > 0), 'no 2nd click before 4 s');
  const k = game(), st = BP.build(k, 'stamp', 0, 2), c2 = put(k, 'click', 2.5); c2.slowT = 99; c2.slowF = 1;
  stepN(k, 10); assert.ok(c2.hp <= 0, 'one Stamp hit kills it'); assert.ok(!(st.webT > 0), 'a kill: no click');
  assert.ok(BP.BUGS.click.hp * BP.MAPS[13].hp * (1 + 0.05 * 11) < BP.TOWERS.stamp.dmg, 'a Stamp kills it through wave 12 in the Kitchen');
});

test('bugpath v1.149.0: a Termite gnaws the nearest tower within 1.5 every 5 s: one level lower for 4 s, then its level and pick come back', () => {
  const s = game(), t = BP.build(s, 'ink', 0, 2); BP.upgrade(s, t); BP.upgrade(s, t, 'a');
  const full = BP.stats(t);
  const m = put(s, 'termite', 2.5); m.hp = 999; m.slowT = 99; m.slowF = 1;
  stepN(s, 51);
  assert.ok(t.gnawT > 3.8, 'gnawed at 2.5 s'); assert.equal(BP.lv(t), 1); assert.equal(t.lvl, 2, 'its real level stays');
  assert.equal(BP.stats(t).dmg, BP.TOWERS.ink.ups[0].dmg, 'works as level 2 (Big Blot)'); assert.notEqual(BP.stats(t).dmg, full.dmg);
  assert.equal(t.fork, 'a', 'the pick is kept');
  stepN(s, 81); assert.ok(!(t.gnawT > 0)); assert.deepEqual(BP.stats(t), full, 'back after 4 s');
  const l = game(), one = BP.build(l, 'pin', 0, 2), m2 = put(l, 'termite', 2.5); m2.hp = 999; m2.gnT = 0.01; const st0 = BP.stats(one);
  BP.step(l, 0.05); assert.ok(one.gnawT > 0); assert.deepEqual(BP.stats(one), st0, 'a level 1 tower loses nothing');
});

test('bugpath v1.149.0: a Bombardier sprays when it dies: the 2 nearest towers within 1.2 stop 2 s; Wet or eaten: nothing', () => {
  const mk = () => { const s = game(); [[0, 2], [2, 2], [0, 1], [2, 3], [0, 3], [2, 1]].forEach((c) => BP.build(s, 'pin', c[0], c[1])); return s; };
  const s = mk(), b = put(s, 'bomb', 3); b.hp = 0; BP.step(s, 0.05);
  const st = s.towers.filter((t) => t.webT > 0); assert.equal(st.length, 2, '2 towers'); assert.ok(st.every((t) => t.stopK === 'spray' && BP.dist(BP.towerPos(t), b.pos) <= 1.2));
  const w = mk(), b2 = put(w, 'bomb', 3); b2.wetT = 1; b2.hp = 0; BP.step(w, 0.05); assert.equal(w.towers.filter((t) => t.webT > 0).length, 0, 'Wet: it fizzles');
  const e = mk(), b3 = put(e, 'bomb', 3); b3.eaten = 1; b3.hp = 0; BP.step(e, 0.05); assert.equal(e.towers.filter((t) => t.webT > 0).length, 0, 'eaten whole: no spray');
});

test('bugpath v1.149.0: each world its own trouble bug; from its world on, 2 of each ride with every boss; Elites are stronger', () => {
  const own = { stink: [6, 10], click: [11, 15], spider: [16, 20], termite: [21, 25], bomb: [26, 30] };
  for (const k in own) {
    const [a, z] = own[k];
    for (const m of BP.MAP_IDS) { const has = BP.MAPS[m].waves.some((w) => w.some((g) => g[0] === k)); if (m >= a && m <= z) assert.ok(has, k + ' in its own world ' + m); else if (k !== 'spider') assert.ok(!has, k + ' only in its world (waves) ' + m); }
  }
  assert.deepEqual(BP.ridesOf(1), []); assert.deepEqual(BP.ridesOf(7), ['stink']); assert.deepEqual(BP.ridesOf(30), ['stink', 'click', 'spider', 'termite', 'bomb']);
  const s = BP.newGame(26); s.wave = 4; BP.startWave(s);   // wave 5: the Queen Ant
  const n = {}; s.queue.forEach((q) => { n[q.t] = (n[q.t] || 0) + 1; });
  ['stink', 'click', 'spider', 'termite', 'bomb'].forEach((k) => assert.equal(n[k], BP.RIDE_N, k + ' rides with the Queen'));
  assert.equal(BP.RIDE_N, 2);
  const el = { tier: 2, t: 'stink' }; assert.equal(BP.disNum(el, 'stinkR'), 2.2); assert.equal(BP.disNum({ t: 'stink' }, 'stinkR'), 1.8);
  assert.equal(BP.disNum({ tier: 3, t: 'click' }, 'clickT'), 2); assert.equal(BP.disNum({ tier: 2, t: 'termite' }, 'gnawT'), 6); assert.equal(BP.disNum({ tier: 2, t: 'bomb' }, 'sprayR'), 1.5);
});

test('bugpath v1.149.0: every trouble bug keeps 2+ answers on every stage it comes to, first play, with that stage\'s bans', () => {
  const D = ['web', 'stink', 'click', 'gnaw', 'spray'];
  for (const W of BP.WORLDS) {
    const sv = BP.blankSave(); BP.WORLDS.filter((x) => x.id < W.id).forEach((x) => x.stages.forEach((m) => { sv.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; }));
    const owned = BP.owned(sv);
    for (const m of W.stages) {
      const bans = BP.bansOf(sv, m).map((b) => b[0] || b), left = owned.filter((k) => bans.indexOf(k) < 0);
      BP.kitAid(sv, m, left, 0).filter((c) => D.includes(c.k) && c.n).forEach((c) => assert.ok(c.who.length >= 2, BP.MAPS[m].name + ' ' + c.name + ': ' + c.who.join(', ')));
    }
  }
  // replay: all 20 owned, every ban on
  const all = BP.blankSave(); for (const m of BP.MAP_IDS) all.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 };
  for (const m of BP.MAP_IDS) { const bans = BP.bansOf(all, m).map((b) => b[0] || b), left = BP.ORDER.filter((k) => bans.indexOf(k) < 0); BP.kitAid(all, m, left, 0).filter((c) => D.includes(c.k) && c.n).forEach((c) => assert.ok(c.who.length >= 2, 'replay ' + m + ' ' + c.name)); }
});
