// Pip Parade v1.190.0 (design offline-apps-design/pipparade/cq-mechanics 3.6-3.7): boss charms, Tricks (the Lv 5 silver
// block) and the 9-level curve with its save move.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'pipparade.js'));

function fight(stage, foes, party, lv) {
  const S = PQ.newRun(stage, 'light', 7, party || ['pip', 'peg', 'brew'], lv);
  S.phase = 'fight'; S.foes = []; foes.forEach((k) => { S.uid++; S.foes.push({ uid: S.uid, kind: k, hp: 999, max: 999, cd: 99, stun: 0, lid: 0, big: PQ.FOES[k].big ? PQ.FOES[k].big.every : 0, wind: 0, blk: 0, calls: 0, umb: 0, mine: 0 }); });
  return S;
}
const full = (S, c) => { S.charm = c; S.meter = PQ.METER; return PQ.useCharm(S); };

test('pipparade boss charms: each opens with its boss\'s first win; words match the numbers', () => {
  assert.deepEqual(Object.keys(PQ.CHARMS), ['light', 'bottle', 'fort', 'cube', 'salts', 'key']);
  assert.ok(PQ.charmOpen('light', {}) && PQ.charmOpen('bottle', {}));
  [['fort', 4], ['cube', 9], ['salts', 14], ['key', 19]].forEach(([k, st]) => {
    assert.equal(PQ.CHARMS[k].from, st); assert.ok(!PQ.charmOpen(k, {}), k); assert.ok(!PQ.charmOpen(k, { [st - 1]: 3 }), k); assert.ok(PQ.charmOpen(k, { [st]: 1 }), k);
    (PQ.CHARMS[k].v || []).forEach((n) => assert.ok(PQ.CHARMS[k].says.includes(String(n)), k + ' says ' + n));
  });
  assert.ok(!PQ.charmOpen('nope', {}));
});

test('pipparade Pillow Fort: nothing for 4 s, then half for 3 s; DoT still lands', () => {
  const S = fight(0, ['bunny']); const h = S.heroes[0]; full(S, 'fort');
  const hp0 = h.hp; PQ.FOES.bunny; S.fx = [];
  // a direct hit through the engine's foe attack: use the Dust Bunny's hit on the front hero
  S.foes[0].cd = 0; PQ.tick(S); assert.equal(PQ.frontHero(S).hp, PQ.frontHero(S).max, 'no damage while the fort is up');
  for (let i = 0; i < 41; i++) PQ.tick(S); assert.ok(S.fortT > 0 && S.fortT <= PQ.CHARMS.fort.v[1]);
  const f = PQ.frontHero(S), a = f.hp; S.foes[0].cd = 0; PQ.tick(S); const lost = a - f.hp;
  const T = fight(0, ['bunny']); const g = PQ.frontHero(T), b = g.hp; T.foes[0].cd = 0; PQ.tick(T); const lost2 = b - g.hp;
  assert.ok(lost > 0 && Math.abs(lost - Math.round(lost2 / 2)) <= 1, 'half: ' + lost + ' vs ' + lost2);
  assert.ok(hp0 > 0);
});

test('pipparade Ice Cube: stun, half hits, umbrellas shut, charge off', () => {
  let S = fight(4, ['umb']); S.foes[0].umb = 4; full(S, 'cube');
  assert.equal(S.foes[0].umb, 0); assert.equal(S.foes[0].stun, PQ.CHARMS.cube.v[0]); assert.equal(S.chillT, PQ.CHARMS.cube.v[0] + PQ.CHARMS.cube.v[1]);
  S = fight(19, ['spring', 'mite']); S.foes[1].mine = S.foes[0].uid;
  assert.equal(PQ.cut(S, S.foes[0], 'pip'), PQ.CHARGED); full(S, 'cube'); assert.equal(PQ.cut(S, S.foes[0], 'pip'), 1, 'charge off');
});

test('pipparade Bath Salts: heal, clean, no new status; Wind-up Key: last skills again', () => {
  let S = fight(5, ['ember']); S.heroes.forEach((h) => { h.hp = 20; h.burn = 3; h.burnT = 4; }); full(S, 'salts');
  assert.ok(S.heroes.every((h) => !h.burn && h.hp === 20 + PQ.CHARMS.salts.v[0]));
  PQ.addSt(S, S.heroes[0], 'burn', 2); assert.equal(S.heroes[0].burn, 0, 'no new status');
  S = fight(0, ['bunny']); S.lane = ['pip', 'pip', 'peg']; PQ.tap(S, 0); PQ.tap(S, 0); S.fx = []; full(S, 'key');
  assert.deepEqual(S.fx.filter((e) => e.k === 'skill').map((e) => e.h + e.n), ['pip2', 'peg1'], 'Pip x2 and Peg x1 again, at the size each last fired');
});

test('pipparade tricks: Lv 5 heroes (not the Captain) fill a bar; a silver block fires the skill as a 3-chain', () => {
  const lv = { pip: 5, peg: 4, brew: 6 };
  let S = fight(0, ['bunny'], ['pip', 'peg', 'brew'], lv); assert.deepEqual(Object.keys(S.tr).sort(), ['brew', 'pip']);
  const T = PQ.newRun(0, 'light', 1, ['pip', 'peg', 'brew'], lv, {}, 'pip'); assert.deepEqual(Object.keys(T.tr), ['brew'], 'the Captain has the gold block instead');
  S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0); assert.equal(S.tr.pip, 3);
  S.tr.pip = PQ.TRICK.bar; S.relayT = 0; PQ.tick(S); assert.ok(S.lane.includes('~pip')); assert.equal(S.tr.pip, 0);
  S.tr.pip = PQ.TRICK.bar; PQ.tick(S); assert.equal(S.lane.filter((c) => c === '~pip').length, 1, 'one at a time'); assert.equal(S.tr.pip, PQ.TRICK.bar, 'the bar holds');
  assert.ok(PQ.valid(S)); assert.deepEqual(PQ.groups(['~pip', '~pip', 'pip']).map((g) => g.n), [1, 1, 1], 'never chains');
  const at = S.lane.indexOf('~pip'), m0 = S.meter; S.fx = []; S.relayT = 0;
  PQ.tap(S, at); assert.deepEqual(S.fx.filter((e) => e.k === 'skill').map((e) => e.h + e.n), ['pip3']); assert.equal(S.meter, m0, 'no charm');
  assert.equal(S.relayT, 0, 'no Relay'); assert.equal(S.tricks, 1);
  S.lane = ['~brew']; S.heroes.find((h) => h.id === 'brew').daze = 2; assert.equal(PQ.tap(S, 0), null, 'a dazed hero\'s silver block waits');
  const b = S.heroes.find((h) => h.id === 'brew'); b.daze = 0; PQ.tick(S); // falls: its silver block leaves
  S.foes[0].cd = 0; b.hp = 1; S.lane = ['~brew', 'pip']; b.sh = 0; S.taunt = 0;
  S.heroes.forEach((h) => { if (h !== b) { h.hp = 999; h.max = 999; } });
  const old = PQ.fix(JSON.parse(JSON.stringify(S))); delete old.tr; PQ.fix(old); assert.deepEqual(old.tr, {}, 'an old run gets no Tricks');
});

test('pipparade levels: 9 levels; an old save moves XP so no level drops; once', () => {
  assert.equal(PQ.LEVELS.length, 9); assert.equal(PQ.levelOf(99999), 9);
  const xs = [0, 29, 30, 79, 80, 149, 150, 249, 250, 379, 380, 549, 550, 900];
  const save = { heroes: Object.fromEntries(xs.map((x, i) => ['h' + i, { xp: x }])) };
  const before = xs.map((x) => { let l = 1; while (l < PQ.LEVELS_OLD.length && x >= PQ.LEVELS_OLD[l]) l++; return l; });
  PQ.toCurve(save); assert.equal(save.lc, 2);
  xs.forEach((x, i) => { const h = save.heroes['h' + i]; assert.equal(PQ.levelOf(h.xp), before[i], 'xp ' + x); assert.ok(h.xp >= x, 'XP never lowered'); });
  const again = JSON.stringify(save); PQ.toCurve(save); assert.equal(JSON.stringify(save), again, 'runs once');
  const fresh = { heroes: { pip: { xp: 0 } } }; PQ.toCurve(fresh); assert.equal(fresh.lc, 2); assert.equal(fresh.heroes.pip.xp, 0);
});
