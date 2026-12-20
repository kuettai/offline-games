// Pip Parade rules: chains, skills, lane, charm, foes, waves, stars, save, the bot finishes every stage.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'pipparade.js'));
const PQArt = require(path.join(__dirname, '..', 'games', 'pipparade', 'art.js'));
const { play } = require(path.join(__dirname, '..', 'tools', 'pipparade-sim.js'));

function fight(stage, kinds, charm) { // a run already in a fight with these foes
  const S = PQ.newRun(stage || 0, charm || 'light', 42);
  PQ.step(S, 1.5);
  assert.equal(S.phase, 'fight');
  if (kinds) { S.foes = []; kinds.forEach((k) => { S.foes.push({ uid: ++S.uid, kind: k, hp: PQ.FOES[k].hp, max: PQ.FOES[k].hp, cd: 99, stun: 0, lid: PQ.FOES[k].lid ? 1 : 0, storm: PQ.FOES[k].stormEvery || 0, calls: 0 }); }); }
  S.fx = [];
  return S;
}

test('pipparade groups: same colour side by side join, up to 3, from the left', () => {
  const g = PQ.groups(['pip', 'pip', 'peg', 'peg', 'peg', 'peg', 'brew', 'pip']);
  assert.deepEqual(g.map((x) => [x.c, x.at, x.n]), [['pip', 0, 2], ['peg', 2, 3], ['peg', 5, 1], ['brew', 6, 1], ['pip', 7, 1]]);
  assert.deepEqual(PQ.groupAt(['pip', 'pip', 'pip', 'pip'], 3), { c: 'pip', at: 3, n: 1 });
  assert.equal(PQ.preview({ lane: ['peg', 'peg', 'peg'] }, 1).name, 'Arrow Rain');
});

test('pipparade tap: the whole chain fires, the lane closes up, the charm fills 1/2/5', () => {
  const S = fight(0, ['bunny', 'bunny']);
  S.lane = ['pip', 'peg', 'peg', 'peg', 'brew'];
  const g = PQ.tap(S, 2);
  assert.deepEqual([g.c, g.n], ['peg', 3]);
  assert.deepEqual(S.lane, ['pip', 'brew']);
  assert.equal(S.meter, 5);
  S.foes.forEach((f) => assert.equal(f.hp, Math.max(0, f.max - 56), 'Arrow Rain 4 x 14 on every foe'));
  PQ.tap(S, 0); assert.equal(S.meter, 6);
  S.lane = ['pip', 'pip']; PQ.tap(S, 0); assert.equal(S.meter, 8);
  assert.equal(PQ.tap(S, 5), null, 'an empty slot does nothing');
});

test('pipparade skills: Pip guard shields, Big Slam stuns and knocks a lid off, half damage with the lid up', () => {
  let S = fight(0, ['lid']);
  S.lane = ['pip']; PQ.tap(S, 0);
  assert.equal(S.foes[0].hp, 80 - 9, 'Bash 18, halved by the lid');
  S.lane = ['pip', 'pip']; PQ.tap(S, 0);
  assert.ok(S.heroes.every((h) => h.sh === 20), 'Guard: a 20 shield on all');
  S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0);
  assert.equal(S.foes[0].lid, 0); assert.equal(S.foes[0].stun, 2.5);
  assert.equal(S.foes[0].hp, 80 - 9 - 14 - 55);
  S = fight(0, ['bunny', 'flicker', 'medic']);
  S.lane = ['peg']; PQ.tap(S, 0);
  assert.equal(S.foes[2].hp, 50 - 22, 'Shot hits the back foe');
  S.lane = ['peg', 'peg']; PQ.tap(S, 0);
  assert.deepEqual(S.foes.map((f) => f.max - f.hp), [0, 18, 22 + 18]);
});

test('pipparade Brew: Sip heals the most hurt, Bubble shields all, Big Brew wakes a fallen hero', () => {
  const S = fight(0, ['bunny']);
  S.heroes[1].hp = 30; S.heroes[0].hp = 150;
  S.lane = ['brew']; PQ.tap(S, 0);
  assert.equal(S.heroes[1].hp, 55);
  S.lane = ['brew', 'brew']; PQ.tap(S, 0);
  assert.ok(S.heroes.every((h) => h.sh === 25));
  S.heroes[1].hp = 0; S.heroes[1].down = 1; S.lane = ['brew', 'brew', 'brew'];
  PQ.tap(S, 0);
  assert.equal(S.heroes[1].down, 0); assert.equal(S.heroes[1].hp, 27);
});

test('pipparade lane: one block a second in a fight, 8 at most, only from heroes still up; fallen heroes lose their blocks', () => {
  const S = fight(0, ['bunny']);
  S.foes[0].hp = S.foes[0].max = 99999; S.heroes.forEach((h) => { h.cd = 999; });
  PQ.step(S, 3);
  assert.equal(S.lane.length, 3);
  PQ.step(S, 10);
  assert.equal(S.lane.length, PQ.LANE);
  S.lane = ['pip', 'peg', 'peg', 'brew'];
  S.heroes[1].hp = 1; S.foes.push({ uid: 99, kind: 'flicker', hp: 45, max: 45, cd: 0.05, stun: 0, lid: 0, calls: 0 });
  S.heroes[0].down = 1; S.heroes[2].down = 1; // only Peg up: the flicker must hit Peg
  PQ.tick(S);
  assert.ok(S.phase === 'lost');
  const T = fight(0, ['bunny']);
  T.lane = ['pip', 'peg', 'peg', 'brew']; T.heroes[1].hp = 1; T.heroes[0].down = 1;
  T.foes[0].cd = 0.05; T.foes[0].hp = 99999;
  PQ.tick(T); // the bunny hits the front hero still up: Peg
  assert.equal(T.heroes[1].down, 1);
  assert.deepEqual(T.lane, ['pip', 'brew'], 'Peg blocks leave the lane');
  for (let i = 0; i < 40; i++) PQ.tick(T);
  assert.ok(T.lane.every((c) => c !== 'peg' || false));
});

test('pipparade charm: needs 20, Night Light hits all and stuns, Warm Bottle heals and shields', () => {
  let S = fight(0, ['bunny', 'lid']);
  assert.equal(PQ.useCharm(S), false);
  S.meter = 20; assert.equal(PQ.useCharm(S), true);
  assert.equal(S.meter, 0);
  assert.equal(S.foes[0].hp, 0); assert.equal(S.foes[1].hp, 80 - 35);
  S = fight(0, ['bunny'], 'bottle');
  S.heroes.forEach((h) => { h.hp = 10; }); S.meter = 20; PQ.useCharm(S);
  assert.ok(S.heroes.every((h) => h.hp === 70 && h.sh === 30));
});

test('pipparade foes: the Medic heals another foe, the Dust King storms everyone and calls Bunnies', () => {
  let S = fight(0, ['bunny', 'medic']);
  S.foes[0].hp = 10; S.foes[1].cd = 0.05; S.heroes.forEach((h) => { h.cd = 999; });
  PQ.tick(S);
  assert.equal(S.foes[0].hp, 10 + Math.round(15 * PQ.STAGES[0].hp));
  S = fight(4, ['king']); S.heroes.forEach((h) => { h.cd = 999; });
  const k = S.foes[0]; k.cd = 99; k.storm = 0.05;
  PQ.tick(S);
  const storm = Math.round(24 * PQ.STAGES[4].hit);
  assert.deepEqual(S.heroes.map((h) => h.max - h.hp), [storm, storm, storm]);
  S.lane = ['pip', 'pip', 'pip']; k.hp = 400; PQ.tap(S, 0);
  assert.equal(PQ.live(S).length, 2, 'below 2/3 HP: one Dust Bunny');
  k.hp = 150; S.lane = ['pip']; PQ.tap(S, 0);
  assert.equal(PQ.live(S).length, 3, 'below 1/3 HP: a second one');
});

test('pipparade waves and stars: walk, fight, next wave, win with stars; all fall = lost; long waves anger foes', () => {
  const S = PQ.newRun(0, 'light', 1);
  assert.equal(S.phase, 'walk');
  PQ.step(S, 1.5); assert.equal(S.phase, 'fight'); assert.equal(PQ.live(S).length, 1);
  PQ.live(S).forEach((f) => { f.hp = 1; }); S.lane = ['peg']; PQ.tap(S, 0);
  assert.equal(S.phase, 'walk'); assert.equal(S.wave, 1);
  PQ.step(S, 1.5); assert.equal(PQ.live(S).length, 2);
  S.meter = 20; PQ.live(S).forEach((f) => { f.hp = 5; }); PQ.useCharm(S);
  assert.equal(S.phase, 'won'); assert.equal(S.stars, 3);
  const L = fight(0, ['bunny']); L.heroes[0].down = 1; L.heroes[1].down = 1; L.heroes[2].hp = 1; L.foes[0].cd = 0.05; L.foes[0].hp = 9999;
  PQ.tick(L); assert.equal(L.phase, 'lost');
  const R = fight(0, ['bunny']); assert.equal(PQ.rage(R), 1); R.waveT = 61; assert.equal(PQ.rage(R), 1.4);
});

test('pipparade save: a run is plain JSON and plays on the same after a reload', () => {
  const A = PQ.newRun(2, 'bottle', 777);
  PQ.step(A, 6);
  const B = JSON.parse(JSON.stringify(A));
  assert.ok(PQ.valid(B));
  PQ.step(A, 20); PQ.step(B, 20);
  assert.deepEqual(B, JSON.parse(JSON.stringify(A)));
  assert.equal(PQ.valid({ v: 2 }), false);
});

test('pipparade bot: every stage ends, the easy room is mostly won, the boss is a real fight', () => {
  for (let st = 0; st < 5; st++) {
    let w = 0;
    for (let i = 0; i < 30; i++) { const S = play(st, i % 2 ? 'light' : 'bottle', 1000 + i * 7919); assert.ok(S.phase === 'won' || S.phase === 'lost', 'stage ' + (st + 1) + ' ends'); if (S.phase === 'won') w++; }
    if (st === 0) assert.ok(w >= 21, 'Hallway won ' + w + '/30');
    if (st === 4) assert.ok(w >= 6 && w <= 25, 'Attic won ' + w + '/30');
  }
});

test('pipparade art: every hero, foe, block and charm has a picture', () => {
  const need = PQ.ORDER.concat(Object.keys(PQ.FOES), PQ.ORDER.map((h) => 'b-' + h), Object.keys(PQ.CHARMS), ['lidoff', 'star', 'starOff']);
  need.forEach((id) => assert.ok(PQArt.ids.includes(id), id));
  assert.ok(/^<svg[\s\S]*<\/svg>$/.test(PQArt.svg('pip')));
});
