// Pip Parade worlds (v1.175.0; design offline-apps-design/block-quest/worlds): 5 worlds x 5 stages, a boss each, rows,
// Physical vs Spell (armour / ward), elements and resist (cap), statuses (Burn, Grime, Wet, Daze) and cleaning, the boss
// tricks (umbrella, charged, Boing), per-world loot, the old-save move, the party check.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const G = path.join(__dirname, '..', 'games', 'pipparade');
const PQ = require(path.join(G, 'pipparade.js'));
const GR = require(path.join(G, 'gear.js'));
globalThis.PQ = PQ; globalThis.PQArt = require(path.join(G, 'art.js'));
const W = require(path.join(G, 'worlds.js'));

function fight(stage, kinds, party, sk, gear) { // a run in a fight with these foes (no timers running)
  const S = PQ.newRun(stage, 'light', 42, party || ['pip', 'peg', 'brew'], null, sk, null, gear);
  if (sk) Object.assign(S.sk, sk);
  PQ.step(S, 1.5);
  S.foes = [];
  (kinds || []).forEach((k) => { const d = PQ.FOES[k]; S.foes.push({ uid: ++S.uid, kind: k, hp: 9000, max: 9000, cd: 99, stun: 0, lid: d.lid ? 1 : 0, big: d.big ? 99 : 0, wind: 0, blk: 0, calls: 0, umb: 0, mine: 0 }); });
  S.heroes.forEach((h) => { h.cd = 999; });
  S.lane = []; S.fx = [];
  return S;
}
const lost = (f) => f.max - f.hp;
const stats = (o) => Object.assign({}, GR.ZERO, o);

test('pipparade worlds: 25 stages, 5 a world, stage 5 the boss, each world asks its own question', () => {
  assert.equal(PQ.STAGES.length, 25); assert.equal(PQ.WORLDS.length, 5);
  PQ.STAGES.forEach((s, i) => { assert.equal(s.w, Math.floor(i / 5)); assert.equal(s.n, i % 5 + 1); assert.ok(s.hp > 0 && s.hit > 0); s.waves.forEach((w) => w.forEach((k) => assert.ok(PQ.FOES[k], k))); });
  const bosses = [4, 9, 14, 19, 24].map((i) => PQ.traits(i).boss);
  assert.deepEqual(bosses, ['umb', 'toast', 'duke', 'spring', 'king'], 'one boss a world, in its last wave');
  [0, 1, 2, 3, 5, 10, 15, 20].forEach((i) => assert.equal(PQ.traits(i).boss, null));
  assert.equal(PQ.traits(9).weak, 'spell'); assert.equal(PQ.traits(14).weak, 'phys'); assert.equal(PQ.traits(24).weak, null);
  assert.deepEqual([4, 9, 14, 19, 24].map((i) => PQ.traits(i).el), [null, 'heat', 'damp', 'spark', 'dust']);
  assert.deepEqual(PQ.traits(9).st, ['burn']); assert.deepEqual(PQ.traits(14).st, ['wet']); assert.deepEqual(PQ.traits(19).st, ['daze']); assert.deepEqual(PQ.traits(24).st, ['grime']);
  assert.equal(new Set(PQ.STAGES.map((s) => s.name)).size, 25, 'every stage has its own name');
  assert.equal(W.code(13), '3.4');
});

test('pipparade rows: hits go to the front row first; Peg reaches the back row x REACH', () => {
  const S = fight(5, ['ember', 'can', 'medic'], ['pip', 'peg', 'brew'], { pip: 0, peg: 0 });
  assert.deepEqual(PQ.live(S).map((f) => f.kind), ['can', 'ember', 'medic'], 'front row first');
  assert.equal(PQ.front(S).kind, 'can'); assert.equal(PQ.back(S).kind, 'medic');
  S.lane = ['pip']; PQ.tap(S, 0);
  assert.equal(lost(S.foes[1]), Math.round(20 * (1 - PQ.FOES.can.arm)), 'Bash hits the Tin Can (armour cuts it)');
  S.lane = ['peg']; PQ.tap(S, 0);
  assert.equal(lost(S.foes[2]), Math.round(21 * PQ.REACH), 'Shot: the back foe x1.5');
  const T = fight(0, ['bunny', 'flicker'], ['pip', 'peg', 'brew']); const p = T.heroes.find((h) => h.id === 'peg'); p.cd = 0.05; PQ.tick(T);
  assert.equal(lost(T.foes[1]), Math.round(PQ.HEROES.peg.hit * PQ.REACH), 'Peg\u2019s auto hit goes to the back row');
});

test('pipparade Physical and Spell: armour cuts Physical, ward cuts Spell; pierce gear lowers them', () => {
  let S = fight(5, ['can'], ['zap', 'pip', 'brew'], { zap: 1 });
  S.lane = ['zap']; PQ.tap(S, 0); assert.equal(lost(S.foes[0]), 28, 'Bolt (Spell) hits armour in full');
  S = fight(10, ['jar'], ['zap', 'pip', 'brew'], { zap: 1 });
  S.lane = ['zap']; PQ.tap(S, 0); assert.equal(lost(S.foes[0]), Math.round(28 * (1 - PQ.FOES.jar.ward)), 'ward cuts Bolt');
  S.lane = ['pip']; PQ.tap(S, 0); assert.equal(lost(S.foes[0]) - Math.round(28 * (1 - PQ.FOES.jar.ward)), 20, 'Bash (Physical) hits ward in full');
  assert.equal(PQ.HEROES.nip.sk[2].dt, 's', 'Shadow is Spell');
  S = fight(5, ['can'], ['pip', 'peg', 'brew'], null, { pip: stats({ pierce: 0.2 }) });
  S.lane = ['pip']; PQ.tap(S, 0); assert.equal(lost(S.foes[0]), Math.round(20 * (1 - (PQ.FOES.can.arm - 0.2))), 'Nail File: armour 60% -> 40%');
  S = fight(5, ['can'], ['pip', 'peg', 'brew']); S.meter = PQ.METER; PQ.useCharm(S); assert.equal(lost(S.foes[0]), 70, 'Night Light is Spell');
});

test('pipparade resist: an element\u2019s hits drop by resist; a shield adds SHIELD_RES; the cap is RES_CAP', () => {
  const S = fight(5, ['ember'], ['pip', 'peg', 'brew'], null, { pip: stats({ heat: 0.6 }), peg: stats({ heat: 0.2 }) });
  const [pip, peg, brew] = S.heroes;
  assert.equal(PQ.res(S, pip, 'heat'), PQ.RES_CAP, 'capped'); assert.equal(PQ.res(S, peg, 'heat'), 0.2); assert.equal(PQ.res(S, brew, 'heat'), 0);
  assert.equal(PQ.res(S, peg, 'damp'), 0, 'resist is per element');
  brew.sh = 5; assert.equal(PQ.res(S, brew, 'heat'), PQ.SHIELD_RES); assert.equal(PQ.res(S, brew, null), 0, 'plain hits: no resist');
  brew.sh = 0; peg.hp = peg.max; brew.hp = brew.max;
  const f = S.foes[0]; f.cd = 0.05;
  let seen = 0; for (let i = 0; i < 40 && seen < 2; i++) { S.fx = []; f.cd = 0.05; PQ.tick(S); const h = S.fx.find((e) => e.k === 'hurt' && !e.dot); if (h && h.h !== 'pip') { seen++; assert.equal(h.el, 'heat'); assert.equal(h.n, Math.round(PQ.FOES.ember.hit * PQ.STAGES[5].hit * (1 - PQ.res(S, PQ.hero(S, h.h), 'heat')))); } }
  assert.ok(seen >= 1, 'the Ember Mite hit someone');
  const G2 = GR.blank(); G2.own.mitt = 2; G2.on.brew = [null, 'mitt'];
  const st = GR.stats(G2, ['pip', 'peg', 'brew'], {}); assert.deepEqual(['pip', 'peg', 'brew'].map((h) => +st[h].heat.toFixed(2)), [0.15, 0.15, 0.15], 'an Oven Mitt +2 on one hero: the whole party');
});

test('pipparade Burn and Grime: stacks, a tick a second past shields, time runs out; Grime halves heals', () => {
  const S = fight(5, ['can'], ['pip', 'peg', 'brew']); const h = S.heroes[0];
  PQ.addSt(S, h, 'burn', 2); PQ.addSt(S, h, 'burn', 9); assert.equal(h.burn, PQ.STACKS, 'stacks cap at ' + PQ.STACKS);
  h.sh = 999; h.shT = 99; const hp = h.hp;
  PQ.step(S, 1); assert.equal(hp - h.hp, Math.round(PQ.STATUS.burn.dot * PQ.STACKS * PQ.STAGES[5].hit * (1 - PQ.SHIELD_RES)), 'one tick, past the shield (the shield adds resist)');
  assert.equal(h.sh, 999, 'the shield takes none of it');
  PQ.step(S, PQ.STATUS.burn.t); assert.equal(h.burn, 0, 'it runs out');
  const T = fight(20, ['can'], ['pip', 'peg', 'brew'], { brew: 0 }); const a = T.heroes[0]; a.hp = 50; PQ.addSt(T, a, 'grime', 1);
  T.lane = ['brew']; T.fx = []; PQ.tap(T, 0);
  assert.equal(a.grime, 0, 'Sip cleans first'); assert.equal(a.hp, 50 + 22, 'then heals in full');
  const R = fight(20, ['can'], ['pip', 'peg', 'brew']); const b = R.heroes[1]; b.hp = 20; PQ.addSt(R, b, 'grime', 1);
  R.foes[0].hp = 1; R.lane = ['pip']; PQ.tap(R, 0); assert.equal(R.phase, 'walk');
  assert.equal(b.hp, 20 + Math.round(Math.round(b.max * PQ.TUNE.rest) * PQ.STATUS.grime.heal), 'the rest heals a grimed hero x' + PQ.STATUS.grime.heal);
});

test('pipparade Wet and Daze: Wet slows auto hits and cuts skills; a dazed hero hits nothing and its blocks wait', () => {
  const S = fight(10, ['jar'], ['pip', 'peg', 'brew'], { pip: 0 }); const pip = S.heroes[0];
  PQ.addSt(S, pip, 'wet', 5); assert.equal(pip.wet, 5);
  S.lane = ['pip']; PQ.tap(S, 0); assert.equal(lost(S.foes[0]), Math.round(20 * PQ.WET_SKILL), 'skills x' + PQ.WET_SKILL);
  pip.cd = 1; PQ.step(S, 1); assert.ok(Math.abs(pip.cd - 0.5) < 0.06, 'autos at half speed: ' + pip.cd);
  PQ.addSt(S, pip, 'daze', 2); S.lane = ['pip']; assert.equal(PQ.tap(S, 0), null, 'its blocks wait'); assert.deepEqual(S.lane, ['pip']);
  pip.cd = 0.05; const before = lost(S.foes[0]); PQ.step(S, 1); assert.equal(lost(S.foes[0]), before, 'no autos while dazed');
  PQ.step(S, 1.1); assert.equal(pip.daze, 0); assert.ok(PQ.tap(S, 0), 'then it fires');
  const R = fight(10, ['jar'], ['pip', 'peg', 'brew'], null, { pip: stats({ damp: 0.4, clean: 0.5 }) }); PQ.addSt(R, R.heroes[0], 'wet', 5);
  assert.equal(R.heroes[0].wet, 1.5, 'resist and a Soap Chip cut the time: 5 x 0.6 x 0.5');
});

test('pipparade clean: Sip, Brew Up, a Bubble 3-chain, Full Pot and the Warm Bottle clean statuses', () => {
  const dirty = (S) => S.heroes.forEach((h) => { PQ.addSt(S, h, 'burn', 2); PQ.addSt(S, h, 'wet', 3); });
  const all = (S) => S.heroes.every((h) => !PQ.anySt(h));
  let S = fight(5, ['can'], ['pip', 'peg', 'brew'], { brew: 2 }); dirty(S); S.lane = ['brew']; PQ.tap(S, 0); assert.ok(all(S), 'Brew Up: all');
  S = fight(5, ['can'], ['pip', 'peg', 'brew'], { brew: 1 }); dirty(S); S.lane = ['brew', 'brew']; PQ.tap(S, 0); assert.ok(!all(S), 'Bubble 2-chain: no');
  S.lane = ['brew', 'brew', 'brew']; PQ.tap(S, 0); assert.ok(all(S), 'Bubble 3-chain: all');
  S = fight(5, ['can'], ['pip', 'peg', 'brew'], { brew: 0 }); dirty(S); S.heroes[1].hp = 20; S.lane = ['brew']; PQ.tap(S, 0);
  assert.equal(S.heroes.filter((h) => !PQ.anySt(h)).map((h) => h.id).join(), 'peg', 'Sip: the most hurt hero with a status');
  S.lane = ['brew', 'brew', 'brew']; PQ.tap(S, 0); assert.ok(all(S), 'Sip 3-chain: all');
  S = fight(5, ['can'], ['pip', 'peg', 'brew']); S.charm = 'bottle'; S.meter = PQ.METER; dirty(S); PQ.useCharm(S); assert.ok(all(S), 'Warm Bottle');
  S = fight(5, ['can'], ['pip', 'peg', 'brew']); S.cap = 'brew'; dirty(S); S.lane = ['*brew']; PQ.tap(S, 0); assert.ok(all(S), 'Full Pot');
  assert.ok(S.cleans >= 3);
});

test('pipparade bosses: the umbrella (guard keeps it shut, lid-off closes it), charged, Boing, the big statuses', () => {
  let S = fight(4, ['umb'], ['pip', 'peg', 'brew'], { pip: 2, peg: 0 }); let u = S.foes[0];
  u.big = 0.1; PQ.tick(S); assert.ok(u.wind > 0); PQ.step(S, PQ.FOES.umb.big.wind); assert.equal(u.umb, PQ.FOES.umb.big.umb, 'Umbrella Up');
  S.lane = ['peg']; PQ.tap(S, 0); assert.equal(lost(u), Math.round(21 * PQ.UMB), 'hits land at a quarter');
  S.lane = ['pip', 'pip', 'pip']; S.fx = []; PQ.tap(S, 0); assert.equal(u.umb, 0, 'a lid-off 3-chain closes it'); assert.ok(S.fx.some((e) => e.k === 'umboff'));
  S = fight(4, ['umb'], ['pip', 'peg', 'brew'], { pip: 1 }); u = S.foes[0]; u.big = 0.1; PQ.tick(S); S.lane = ['pip']; PQ.tap(S, 0);
  PQ.step(S, 3); assert.equal(u.umb, 0, 'a guard while it winds up keeps it shut');
  S = fight(19, ['spring', 'mite'], ['pip', 'peg', 'brew'], { pip: 0 }); const sp = S.foes[0]; S.foes[1].mine = sp.uid;
  S.lane = ['pip']; PQ.tap(S, 0); assert.equal(lost(sp), Math.round(20 * PQ.CHARGED), 'charged while its Static Mite stands');
  S.foes[1].hp = 0; S.lane = ['pip']; PQ.tap(S, 0); assert.equal(lost(sp), Math.round(20 * PQ.CHARGED) + 20);
  S = fight(19, ['spring'], ['pip', 'peg', 'brew']); const b = S.foes[0]; S.heroes.forEach((h) => { h.sh = 30; h.shT = 9; }); b.big = 0.1; PQ.tick(S); PQ.step(S, 2.5);
  const hit = S.heroes.filter((h) => h.daze > 0); assert.equal(hit.length, 1, 'Boing: the front hero'); assert.equal(hit[0].sh, 0, 'its shield breaks');
  S = fight(9, ['toast'], ['pip', 'peg', 'brew'], { pip: 1 }); const t = S.foes[0]; t.big = 0.1; PQ.tick(S); S.lane = ['pip']; PQ.tap(S, 0); PQ.step(S, 2.5);
  assert.deepEqual(S.heroes.map((h) => h.burn), [1, 1, 1], 'Hot Crumbs blocked: Burn 3 -> 1');
  S = fight(14, ['duke'], ['pip', 'peg', 'brew']); S.foes[0].big = 0.1; PQ.tick(S); PQ.step(S, 2.5); assert.ok(S.heroes.every((h) => h.wet > 0), 'Big Splash: all Wet');
});

test('pipparade loot: a world\u2019s stages 1-4 share one drop a day, its boss has its own; a world drops its own gear more', () => {
  assert.equal(GR.IDS.length, 29); const g = GR.blank(); GR.newDay(g, '2026-12-24');
  assert.equal(GR.dropKind(g, 5, 1), 'fresh'); assert.equal(GR.dropKind(g, 9, 1), 'boss'); assert.equal(GR.dropKind(g, 24, 1), 'boss5');
  const rnd = (() => { let x = 1; return () => ((x = (x * 16807) % 2147483647) / 2147483647); })();
  let r = GR.award(g, 6, true, 2, 20, false, rnd, '2026-12-24'); assert.equal(r.kind, 'fresh'); assert.ok(r.got);
  assert.equal(GR.dropKind(g, 7, 3), 'repeat', 'the next stage of the same world today: no drop'); assert.equal(GR.dropKind(g, 9, 3), 'boss', 'its boss still drops');
  assert.equal(GR.dropKind(g, 10, 1), 'fresh', 'the next world: its own drop');
  r = GR.award(g, 7, true, 3, 20, false, rnd, '2026-12-24'); assert.equal(r.kind, 'repeat'); assert.equal(r.xp, 20, 'full XP: the stage itself is new today');
  GR.newDay(g, '2026-12-25'); assert.equal(GR.dropKind(g, 7, 1), 'fresh', 'a new day');
  const home = { 1: 0, 2: 0 }, N = 3000; // Rare drops in the Kitchen vs the Bathroom: the Oven Mitt shows up more in its home
  for (let i = 0; i < N; i++) { const q = GR.blank(); q.pity = [3, 0]; const a = GR.roll('fresh', q, rnd, 1), b = GR.roll('fresh', GR.blank(), rnd, 2); if (a === 'mitt') home[1]++; if (b === 'mitt') home[2]++; }
  assert.ok(home[1] > home[2] * 2, 'Oven Mitt: Kitchen ' + home[1] + ' vs Bathroom ' + home[2]);
  assert.deepEqual(GR.fix({ won: [3, 24, 25, -1], played: [0] }).won, [3, 24]);
});

test('pipparade old saves (v1.175.1): stars reset, reached worlds open at x.1, opened heroes kept, XP and gear kept, once', () => {
  // a save from before v1.175.0 (no wv): Hallway, Kitchen, Bathroom won, so Stairs was open too
  const old = { v: 1, run: { stage: 2 }, stars: { 0: 3, 1: 2, 2: 1 }, charm: 'bottle', heroes: { pip: { xp: 120 } }, party: ['pip', 'peg', 'brew'], skills: { pip: 1 }, captain: 'pip', gear: { own: { needle: 1 }, dust: 7, won: [0, 2], played: [0, 1, 2] } };
  PQ.toWorlds(old);
  assert.equal(old.wv, 3); assert.equal(old.run, null); assert.equal(old.reset, 1);
  assert.deepEqual(old.stars, {}); assert.deepEqual(old.wopen, [0, 1, 2, 3]); assert.deepEqual(old.met.sort(), ['brew', 'nip', 'peg', 'pip', 'zap']);
  assert.deepEqual(old.gear.won, []); assert.deepEqual(old.gear.played, []);
  assert.equal(old.heroes.pip.xp, 120); assert.equal(old.captain, 'pip'); assert.equal(old.charm, 'bottle'); assert.equal(old.gear.own.needle, 1); assert.equal(old.gear.dust, 7); assert.deepEqual(old.skills, { pip: 1 });
  delete old.reset; const again = JSON.parse(JSON.stringify(old)); PQ.toWorlds(again); assert.deepEqual(again, old, 'runs once');
  // a save the v1.175.0 move spread (wv added last): Hallway and Kitchen copied to 0-9, then 1.1 won again
  const moved = { v: 1, run: null, stars: { 0: 3, 1: 3, 2: 3, 3: 3, 4: 3, 5: 2, 6: 2, 7: 2, 8: 2, 9: 2 }, charm: 'light', heroes: { zap: { xp: 70 } }, party: ['pip', 'zap', 'brew'], gear: { own: {}, won: [4, 9], played: [4] } };
  moved.wv = 2; PQ.toWorlds(moved);
  assert.equal(moved.wv, 3); assert.deepEqual(moved.stars, {}); assert.deepEqual(moved.wopen, [0, 1, 2]); assert.deepEqual(moved.gear.won, []);
  assert.ok(moved.met.includes('tuff') && moved.met.includes('zap')); assert.equal(moved.heroes.zap.xp, 70); assert.equal(moved.party.join(), 'pip,zap,brew');
  // a fresh v1.175.0 save ({ v, wv, run, ... }): real stars, left alone
  const fresh = { v: 1, wv: 2, run: null, stars: { 0: 3, 1: 1 }, charm: 'light', gear: { won: [1], played: [1] } };
  PQ.toWorlds(fresh);
  assert.equal(fresh.wv, 3); assert.deepEqual(fresh.stars, { 0: 3, 1: 1 }); assert.deepEqual(fresh.gear.won, [1]); assert.equal(fresh.wopen, undefined); assert.equal(fresh.reset, undefined);
  const f2 = JSON.parse(JSON.stringify(fresh)); PQ.toWorlds(f2); assert.deepEqual(f2, fresh, 'runs once');
  // a brand-new old save with nothing won: only the Hallway
  const none = { v: 1, run: null, stars: {}, charm: 'light' }; PQ.toWorlds(none); assert.deepEqual(none.wopen, [0]); assert.deepEqual(none.met.sort(), ['brew', 'peg', 'pip']);
});

test('pipparade party check: the stage card says which answers the party brings', () => {
  const ok = (i, party, sk, extra) => W.answers(i, Object.assign({ party, sk, charm: 'light', gear: {} }, extra)).filter((a) => a.ok).map((a) => a.t);
  assert.ok(ok(9, ['pip', 'zap', 'brew'], { pip: 1, zap: 1 }).includes('Spell hitter'));
  assert.ok(!ok(9, ['pip', 'peg', 'brew'], { pip: 1 }).includes('Spell hitter'));
  assert.ok(ok(9, ['pip', 'peg', 'brew'], { pip: 1 }).includes('Back-row reach') && ok(9, ['pip', 'peg', 'brew'], { pip: 1 }).includes('Clean'));
  assert.ok(ok(9, ['pip', 'peg', 'tuff'], {}, { charm: 'bottle' }).includes('Clean'), 'the Warm Bottle cleans');
  assert.ok(ok(14, ['pip', 'nip', 'brew'], {}).includes('Physical hitters')); assert.ok(!ok(14, ['zap', 'nip', 'brew'], { nip: 2 }).includes('Physical hitters'));
  assert.ok(ok(19, ['tuff', 'pip', 'brew'], {}).includes('Two in front'));
  assert.ok(ok(9, ['pip', 'peg', 'brew'], {}, { gear: { brew: stats({ heat: 0.2 }) } }).includes('Heat resist'));
  const card = W.stageCard(9, { party: ['pip', 'peg', 'brew'], sk: {}, charm: 'light', gear: {} });
  ['Heat', 'Weak to Spell', 'Back row', 'Burn', 'Hot Crumbs', 'Front', 'Back'].forEach((t) => assert.ok(card.includes(t), t));
});

test('pipparade worlds save: a world fight with statuses is plain JSON and plays on the same', () => {
  const A = PQ.newRun(9, 'light', 99, ['pip', 'zap', 'brew'], { pip: 3, zap: 3, brew: 3 }, { pip: 1, zap: 1 });
  PQ.step(A, 20); PQ.addSt(A, A.heroes[0], 'burn', 2);
  const B = JSON.parse(JSON.stringify(A)); assert.ok(PQ.valid(B));
  PQ.step(A, 15); PQ.step(B, 15); assert.deepEqual(B, JSON.parse(JSON.stringify(A)));
  const old = JSON.parse(JSON.stringify(A)); old.heroes.forEach((h) => { delete h.burn; delete h.wet; delete h.dotT; }); PQ.fix(old);
  assert.ok(old.heroes.every((h) => h.burn === 0 && h.wet === 0 && h.dotT === 0));
});
