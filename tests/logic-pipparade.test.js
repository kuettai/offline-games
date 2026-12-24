// Pip Parade rules: chains, skills, lane, charm, foes, waves, stars, save, the bot finishes every stage.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'pipparade.js'));
const PQArt = require(path.join(__dirname, '..', 'games', 'pipparade', 'art.js'));
const { play } = require(path.join(__dirname, '..', 'tools', 'pipparade-sim.js'));

function fight(stage, kinds, charm, party, sk) { // a run already in a fight with these foes; sk = skills (any, open or not)
  const S = PQ.newRun(stage || 0, charm || 'light', 42, party);
  if (sk) Object.assign(S.sk, sk);
  PQ.step(S, 1.5);
  assert.equal(S.phase, 'fight');
  if (kinds) { S.foes = []; kinds.forEach((k) => { S.foes.push({ uid: ++S.uid, kind: k, hp: PQ.FOES[k].hp, max: PQ.FOES[k].hp, cd: 99, stun: 0, lid: PQ.FOES[k].lid ? 1 : 0, big: PQ.FOES[k].big ? 99 : 0, wind: 0, blk: 0, calls: 0 }); }); }
  S.heroes.forEach((h) => { h.cd = 999; });
  S.fx = [];
  return S;
}
const v = (id, k, i) => PQ.HEROES[id].sk[k].v[i || 0];
const D = (x, n) => Math.round(x * PQ.MUL[n]);

test('pipparade groups: same colour side by side join, up to 3, from the left', () => {
  const g = PQ.groups(['pip', 'pip', 'peg', 'peg', 'peg', 'peg', 'brew', 'pip']);
  assert.deepEqual(g.map((x) => [x.c, x.at, x.n]), [['pip', 0, 2], ['peg', 2, 3], ['peg', 5, 1], ['brew', 6, 1], ['pip', 7, 1]]);
  assert.deepEqual(PQ.groupAt(['pip', 'pip', 'pip', 'pip'], 3), { c: 'pip', at: 3, n: 1 });
  assert.equal(PQ.preview({ lane: ['peg', 'peg', 'peg'] }, 1).name, 'Shot', 'no skill pick = skill 1');
  assert.equal(PQ.preview({ lane: ['peg', 'peg', 'peg'], sk: { peg: 2 } }, 1).name, 'Rain');
});

test('pipparade skills: each hero has 3, brings 1; every block fires it; a chain scales it x1 / x2.2 / x3.6', () => {
  PQ.ALL.forEach((id) => { assert.equal(PQ.HEROES[id].sk.length, 3); PQ.HEROES[id].sk.forEach((q, k) => { const t = PQ.skillText(id, k); assert.ok(t.name && t.says && t.bonus && !/\{/.test(t.says + t.bonus), id + k); }); });
  assert.deepEqual(PQ.MUL, [0, 1, 2.2, 3.6]);
  const S = fight(0, ['bunny'], 'light', null, { pip: 0 });
  S.foes[0].hp = S.foes[0].max = 9999;
  [1, 2, 3].forEach((n) => { const hp = S.foes[0].hp; S.lane = Array(n).fill('pip'); PQ.tap(S, 0); assert.equal(hp - S.foes[0].hp, D(v('pip', 0), n), 'Bash x' + n); });
  assert.equal(S.foes[0].stun, 2, 'a Bash 3-chain stuns 2 s');
});

test('pipparade tap: the whole chain fires, the lane closes up, the charm fills 1/2/5; Rain 3-chain hits all and knocks lids off', () => {
  const S = fight(0, ['bunny', 'lid'], 'light', null, { peg: 2 });
  S.lane = ['pip', 'peg', 'peg', 'peg', 'brew'];
  const g = PQ.tap(S, 2);
  assert.deepEqual([g.c, g.n], ['peg', 3]);
  assert.deepEqual(S.lane, ['pip', 'brew']);
  assert.equal(S.meter, 5);
  assert.equal(S.foes[1].lid, 0);
  S.foes.forEach((f) => assert.equal(f.hp, Math.max(0, f.max - D(v('peg', 2), 3))));
  PQ.tap(S, 0); assert.equal(S.meter, 6);
  S.lane = ['pip', 'pip']; PQ.tap(S, 0); assert.equal(S.meter, 8);
  assert.equal(PQ.tap(S, 5), null, 'an empty slot does nothing');
});

test('pipparade Pip: Guard shields Pip (3-chain: the party), Slam 3-chain knocks a lid off; half damage with the lid up', () => {
  let S = fight(0, ['lid'], 'light', null, { pip: 1 });
  S.lane = ['pip', 'pip']; PQ.tap(S, 0);
  assert.equal(S.heroes[0].sh, D(v('pip', 1, 1), 2)); assert.equal(S.heroes[1].sh, 0);
  assert.equal(S.foes[0].max - S.foes[0].hp, Math.ceil(D(v('pip', 1), 2) / 2), 'lid up: half');
  S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0);
  assert.ok(S.heroes.every((h) => h.sh === D(v('pip', 1, 1), 3)), 'Guard 3-chain: the whole party');
  S = fight(0, ['lid'], 'light', null, { pip: 2 }); S.foes[0].hp = S.foes[0].max = 999;
  S.lane = ['pip', 'pip']; PQ.tap(S, 0); assert.equal(S.foes[0].lid, 1, 'a Slam 2-chain leaves the lid');
  S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0); assert.equal(S.foes[0].lid, 0); assert.equal(S.foes[0].stun, 1);
});

test('pipparade Brew: Sip heals the most hurt (3-chain: all too), Bubble shields all, Brew Up 3-chain wakes a fallen hero', () => {
  let S = fight(0, ['bunny']);
  S.heroes[1].hp = 30; S.heroes[0].hp = 150;
  S.lane = ['brew']; PQ.tap(S, 0);
  assert.equal(S.heroes[1].hp, 30 + v('brew', 0));
  S = fight(0, ['bunny'], 'light', null, { brew: 1 });
  S.lane = ['brew', 'brew']; PQ.tap(S, 0);
  assert.ok(S.heroes.every((h) => h.sh === D(v('brew', 1), 2)));
  S = fight(0, ['bunny'], 'light', null, { brew: 2 });
  S.heroes[1].hp = 0; S.heroes[1].down = 1; S.lane = ['brew', 'brew'];
  PQ.tap(S, 0); assert.equal(S.heroes[1].down, 1, 'a 2-chain does not wake');
  S.lane = ['brew', 'brew', 'brew']; PQ.tap(S, 0);
  assert.equal(S.heroes[1].down, 0); assert.equal(S.heroes[1].hp, Math.round(S.heroes[1].max * 0.3));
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
  T.lane = ['pip', 'peg', 'peg', 'brew']; T.heroes[1].hp = 1; T.heroes[0].down = 1; T.heroes[2].down = 1;
  T.foes[0].cd = 0.05; T.foes[0].hp = 99999;
  PQ.tick(T); // the bunny hits the front hero: the only one up, Peg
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
  const [bh, bs] = PQ.CHARMS.bottle.v; assert.ok(S.heroes.every((h) => h.hp === 10 + bh && h.sh === bs)); // v1.187.0 Warm Bottle 40 / 20
});

test('pipparade foes: the Medic heals another foe, the Dust King winds up a Dust Storm on everyone and calls Bunnies', () => {
  let S = fight(0, ['bunny', 'medic']);
  S.foes[0].hp = 10; S.foes[1].cd = 0.05; S.heroes.forEach((h) => { h.cd = 999; });
  PQ.tick(S);
  assert.equal(S.foes[0].hp, 10 + Math.round(15 * PQ.STAGES[0].hp));
  S = fight(24, ['king']); S.heroes.forEach((h) => { h.cd = 999; });
  const k = S.foes[0]; k.cd = 99; k.big = 0.1;
  PQ.tick(S);
  assert.equal(k.wind, PQ.FOES.king.big.wind, 'the wind-up starts');
  assert.ok(S.fx.some((e) => e.k === 'wind' && e.name === 'Dust Storm'));
  PQ.step(S, PQ.FOES.king.big.wind);
  const storm = Math.round(PQ.FOES.king.big.n * PQ.STAGES[24].hit);
  assert.deepEqual(S.heroes.map((h) => h.max - h.hp), [storm, storm, storm]);
  assert.deepEqual(S.heroes.map((h) => h.grime), [2, 2, 2], 'v1.175.0: the Dust Storm leaves 2 Grime');
  S.lane = ['pip']; k.hp = Math.round(k.max * 0.8) + 5; PQ.tap(S, 0);
  assert.ok(k.hp < k.max * 0.8 && k.hp > k.max * 0.6); assert.equal(PQ.live(S).length, 2, 'under 4/5 HP: one Dust Bunny (v1.175.0: a call every fifth)');
  k.hp = Math.round(k.max * 0.4) + 5; S.lane = ['pip']; PQ.tap(S, 0);
  assert.equal(PQ.live(S).length, 4, 'under 2/5 HP: three');
  assert.ok(S.foes.filter((f) => f.kind === 'bunny').every((f) => f.mine === k.uid), 'called foes know their boss');
});

test('pipparade big attacks: only a guard skill (any chain) cuts it to a quarter; a stun only delays it; small foes have none', () => {
  let S = fight(1, ['lid'], 'light', null, { pip: 1 });
  const f = S.foes[0]; f.cd = 99; f.big = 0.1;
  PQ.tick(S); assert.ok(f.wind > 0);
  S.lane = ['pip']; PQ.tap(S, 0);
  assert.equal(f.blk, 1); assert.equal(S.blocks, 1);
  S.heroes.forEach((h) => { h.sh = 0; });
  const hp = S.heroes.map((h) => h.hp);
  PQ.step(S, 3);
  const lost = S.heroes.map((h, i) => hp[i] - h.hp).reduce((a, b) => a + b);
  assert.equal(lost, Math.round(Math.round(PQ.FOES.lid.big.n * PQ.BLOCKED) * PQ.STAGES[1].hit), 'Big Bonk blocked: a quarter');
  assert.equal(f.wind, 0); assert.ok(f.big > PQ.FOES.lid.big.every - 1, 'the timer starts again');
  S = fight(1, ['lid'], 'light', null, { pip: 0 });
  const g = S.foes[0]; g.cd = 99; g.big = 0.1; PQ.tick(S);
  S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0);
  assert.equal(g.blk, 0, 'Bash is no guard'); assert.ok(g.wind > 0 && g.stun === 2, 'the stun holds the wind-up');
  PQ.step(S, 2); assert.ok(g.wind > 0, 'still winding while stunned');
  PQ.step(S, 3); assert.equal(g.wind, 0); assert.equal(S.bigs, 1, 'it lands later');
  ['bunny', 'flicker', 'medic'].forEach((k) => assert.ok(!PQ.FOES[k].big, k + ' stays on a plain timer'));
  ['pip.1', 'tuff.1', 'tuff.2', 'brew.1'].forEach((x) => { const [h, k] = x.split('.'); assert.ok(PQ.HEROES[h].sk[+k].guard, x + ' guards'); });
  assert.equal(PQ.ALL.reduce((n, id) => n + PQ.HEROES[id].sk.filter((q) => q.guard).length, 0), 4, 'only these four guard');
});

test('pipparade front: the sturdiest hero steps forward; Taunt holds Tuff in front', () => {
  const S = fight(0, ['bunny'], 'light', ['nip', 'peg', 'zap']);
  assert.equal(PQ.frontHero(S).id, 'nip');
  S.heroes[0].hp = 40; assert.equal(PQ.frontHero(S).id, 'peg', 'a hurt hero steps back');
  const T = fight(0, ['bunny'], 'light', ['tuff', 'peg', 'brew'], { tuff: 2 });
  T.heroes[0].hp = 20; assert.equal(PQ.frontHero(T).id, 'brew');
  T.lane = ['tuff']; PQ.tap(T, 0); assert.equal(PQ.frontHero(T).id, 'tuff', 'Taunt');
  PQ.step(T, 2.1); assert.equal(T.taunt, 0); assert.equal(PQ.frontHero(T).id, 'brew');
});

test('pipparade new heroes: Zap Bolt +50% on a boss, Nip Snip doubles (3-chain always), Shadow finishes a small foe, Tuff Wall', () => {
  let S = fight(4, ['king', 'bunny'], 'light', ['zap', 'pip', 'brew'], { zap: 1 });
  S.lane = ['zap']; PQ.tap(S, 0);
  assert.equal(S.foes[0].max - S.foes[0].hp, Math.round(v('zap', 1) * 1.5));
  S.lane = ['zap', 'zap', 'zap']; PQ.tap(S, 0);
  assert.equal(S.foes[1].max - S.foes[1].hp, D(v('zap', 1) / 2, 3), 'Bolt 3-chain: half to the others');
  S = fight(0, ['bunny'], 'light', ['nip', 'pip', 'brew']);
  S.foes[0].hp = S.foes[0].max = 10000;
  let crits = 0;
  for (let i = 0; i < 40; i++) { S.lane = ['nip']; S.fx = []; PQ.tap(S, 0); const h = S.fx.find((e) => e.k === 'hit'); if (h.crit) { crits++; assert.equal(h.n, 2 * v('nip', 0)); } else assert.equal(h.n, v('nip', 0)); }
  assert.ok(crits > 5 && crits < 30, 'Snip doubles some of the time: ' + crits + '/40');
  S.lane = ['nip', 'nip', 'nip']; S.fx = []; PQ.tap(S, 0); assert.equal(S.fx.find((e) => e.k === 'hit').n, D(2 * v('nip', 0), 3));
  S = fight(0, ['bunny', 'bunny'], 'light', ['nip', 'pip', 'brew'], { nip: 2 });
  S.foes[0].hp = 25; S.lane = ['nip', 'nip', 'nip']; PQ.tap(S, 0);
  assert.equal(S.foes[0].hp, 0);
  S = fight(0, ['bunny'], 'light', ['tuff', 'pip', 'brew'], { tuff: 1 });
  S.lane = ['tuff', 'tuff']; PQ.tap(S, 0); assert.equal(S.heroes[0].sh, D(v('tuff', 1), 2)); assert.equal(S.heroes[1].sh, 0);
  assert.deepEqual(S.heroes.map((h) => h.id), ['tuff', 'pip', 'brew']);
});

test('pipparade skill picks: skill 2 opens at level 2, skill 3 at level 4; a closed pick falls back to skill 1', () => {
  assert.deepEqual(PQ.SK_LV, [1, 2, 4]);
  assert.equal(PQ.skillOpen(1, 1), false); assert.equal(PQ.skillOpen(2, 1), true); assert.equal(PQ.skillOpen(3, 2), false); assert.equal(PQ.skillOpen(4, 2), true);
  assert.deepEqual(PQ.newRun(0, 'light', 1, ['pip', 'peg', 'brew'], { pip: 1, peg: 4 }, { pip: 1, peg: 2, brew: 2 }).sk, { pip: 0, peg: 2, brew: 0 });
});

test('pipparade levels and XP: levels 1-9 from XP (v1.190.0), +4% HP and damage a level, XP from a stage; a short rest after each wave', () => {
  assert.deepEqual([0, 29, 30, 80, 159, 160, 300, 499, 500, 780, 1150, 1599, 1600, 9999].map(PQ.levelOf), [1, 1, 2, 3, 3, 4, 5, 5, 6, 7, 8, 8, 9, 9]);
  const A = PQ.newRun(0, 'light', 1, ['pip', 'peg', 'brew'], { pip: 5 });
  assert.equal(A.heroes[0].max, Math.round(PQ.HEROES.pip.hp * 1.16));
  const S = fight(0, ['bunny']); S.lv.pip = 5; S.lane = ['pip']; PQ.tap(S, 0);
  assert.equal(S.foes[0].max - S.foes[0].hp, Math.round(v('pip', 0) * 1.16));
  assert.equal(PQ.xpGain({ phase: 'won', stage: 2, stars: 3 }), 10 + 0 + 6 + 9, '1.3: 10 + 5 x world + 2 x n + 3 x stars');
  assert.equal(PQ.xpGain({ phase: 'won', stage: 24, stars: 1 }), 10 + 20 + 10 + 3);
  assert.equal(PQ.xpGain({ phase: 'lost', stage: 0 }), 4); assert.equal(PQ.xpGain({ phase: 'lost', stage: 12 }), 8);
  assert.ok(PQ.UNLOCK.zap > 0 && PQ.UNLOCK.nip > PQ.UNLOCK.zap && PQ.UNLOCK.tuff > PQ.UNLOCK.nip);
  const R = fight(0, ['bunny']); R.heroes[1].hp = 10; R.foes[0].hp = 1; R.lane = ['pip']; PQ.tap(R, 0);
  assert.equal(R.phase, 'walk'); assert.equal(R.heroes[1].hp, 10 + Math.round(R.heroes[1].max * PQ.TUNE.rest));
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
  const old = JSON.parse(JSON.stringify(A)); delete old.party; delete old.lv; delete old.blocks; delete old.bigs;
  old.foes.forEach((f) => { delete f.big; delete f.wind; delete f.blk; f.storm = 3; });
  delete old.sk; PQ.fix(old); assert.ok(PQ.valid(old)); assert.deepEqual(old.party, ['pip', 'peg', 'brew']); assert.equal(old.lv.pip, 1); assert.equal(old.sk.pip, 0);
  PQ.step(old, 10); assert.ok(old.t > A.t - 20);
});

test('pipparade bot: every stage ends, the first party wins 1.1, the Attic boss needs a guard skill', () => {
  for (let st = 0; st < 25; st++) {
    let w = 0;
    for (let i = 0; i < (st ? 6 : 30); i++) { const S = play(st, i % 2 ? 'light' : 'bottle', 1000 + i * 7919); assert.ok(S.phase === 'won' || S.phase === 'lost', 'stage ' + st + ' ends'); if (S.phase === 'won') w++; }
    if (st === 0) assert.ok(w >= 24 && w <= 30, '1.1 Coat Hooks won ' + w + '/30');
  }
  const L6 = { pip: 6, peg: 6, brew: 6 };
  let w = 0, g = 0;
  for (let i = 0; i < 30; i++) { if (play(24, 'light', 1000 + i * 7919, ['pip', 'peg', 'brew'], L6, { pip: 0 }).phase === 'won') w++; if (play(24, 'light', 1000 + i * 7919, ['pip', 'peg', 'brew'], L6, { pip: 1 }).phase === 'won') g++; }
  assert.ok(w <= 6, 'the Dust Throne with no guard skill at Lv 6: ' + w + '/30');
  assert.ok(g >= 15, 'with Pip Guard: ' + g + '/30');
});

test('pipparade art: every hero, foe, block and charm has a picture', () => {
  const need = PQ.ALL.concat(Object.keys(PQ.FOES), PQ.ALL.map((h) => 'b-' + h), Object.keys(PQ.CHARMS), ['lidoff', 'star', 'starOff']);
  need.forEach((id) => assert.ok(PQArt.ids.includes(id), id));
  assert.ok(/^<svg[\s\S]*<\/svg>$/.test(PQArt.svg('pip')));
});

test('pipparade lid flag: a skill marked lid knocks a lid off with a 3-chain, every other skill leaves it (the Library lists them)', () => {
  PQ.ALL.forEach((id) => {
    const party = [id].concat(PQ.ALL.filter((x) => x !== id).slice(0, 2));
    PQ.HEROES[id].sk.forEach((q, k) => {
      const S = fight(0, ['lid'], 'light', party, { [id]: k }); S.foes[0].hp = S.foes[0].max = 9999;
      S.lane = [id, id, id]; PQ.tap(S, 0);
      assert.equal(S.foes[0].lid === 0, !!q.lid, id + ' ' + q.name);
    });
  });
});

test('pipparade Library: open entries from stars and open stages, numbers from the tables', () => {
  globalThis.PQ = PQ; globalThis.PQArt = PQArt;
  const Lib = require(path.join(__dirname, '..', 'games', 'pipparade', 'library.js'));
  const ctx = (stars, open) => ({ stars, stageOpen: (i) => i < open, level: () => 1, xp: () => 0 });
  assert.deepEqual(Lib.seen(ctx(0, 1)), [13, 41], 'new save: 3 heroes, the Dust Bunny, 4 effects, 3 block rows, 2 charms (v1.175.0: 15 foes, 6 big hits; v1.190.0: 6 charms; v1.194.0: the Mousetrap)');
  assert.deepEqual(Lib.seen(ctx(6, 4)), [19, 41]);
  assert.deepEqual(Lib.seen(ctx(15, 25)), [41, 41]);
  const how = Lib.how();
  assert.ok(how.includes('x' + PQ.MUL[2]) && how.includes('x' + PQ.MUL[3]) && how.includes('At ' + PQ.METER) && how.includes(Math.round(PQ.STAR_HP * 100) + '%'));
  assert.ok(how.replace(/<[^>]+>/g, ' ').split(/\s+/).filter(Boolean).length <= 115, 'How to play stays short'); // v1.187.0: + Relay and the clock
  assert.ok(how.includes('Relay') && how.includes('push it back'), 'How to play: Relay and Tick back');
  const big = Lib.page(ctx(15, 25), { tab: 'big' }, false);
  PQ.ALL.forEach((id) => PQ.HEROES[id].sk.forEach((q) => { if (q.guard) assert.ok(big.includes(PQ.HEROES[id].name + ' ' + q.name), q.name); }));
  assert.ok(big.includes(Math.round(PQ.FOES.king.big.n * PQ.BLOCKED) + ', not ' + PQ.FOES.king.big.n));
  const pip = Lib.page(ctx(0, 1), { tab: 'heroes', card: 'pip' }, false);
  assert.ok(pip.includes([1, 2, 3].map((n) => D(v('pip', 0), n)).join('/')), 'Bash 1/2/3 numbers');
  assert.ok(Lib.page(ctx(0, 1), { tab: 'heroes', card: 'tuff' }, false).includes('data-card="pip"'), 'a shut hero shows the list, not its card');
  delete globalThis.PQ; delete globalThis.PQArt;
});

// v1.147.0 the Captain
function capFight(stage, kinds, party, cap, lv) {
  party = party || ['pip', 'peg', 'brew'];
  const S = PQ.newRun(stage || 0, 'light', 42, party, Object.fromEntries(party.map((id) => [id, lv || 3])), {}, cap);
  PQ.step(S, 1.5);
  if (kinds) {
    S.foes = [];
    kinds.forEach((k) => { const d = PQ.FOES[k], hp = Math.round(d.hp * PQ.STAGES[S.stage].hp); S.foes.push({ uid: ++S.uid, kind: k, hp, max: hp, cd: 9, stun: 0, lid: d.lid ? 1 : 0, big: d.big ? 9 : 0, wind: 0, blk: 0, calls: 0 }); });
  }
  S.lane = []; S.fx = [];
  return S;
}
test('pipparade Captain: crowned only from the party at Lv 3+; no Captain plays exactly as before', () => {
  assert.strictEqual(capFight(0, null, null, 'peg').cap, 'peg');
  assert.strictEqual(capFight(0, null, null, 'peg', 2).cap, null, 'under Lv 3');
  assert.strictEqual(capFight(0, null, null, 'zap').cap, null, 'not in the party');
  assert.deepStrictEqual([PQ.CAP.share, PQ.CAP.bar, PQ.CAP.lv, PQ.ULT.peg.v[0]], [0.35, 5, 3, 35]);
  const lv = { pip: 3, peg: 3, brew: 3 };
  const a = play(4, 'light', 1234, ['pip', 'peg', 'brew'], lv, { pip: 1 });
  const b = play(4, 'light', 1234, ['pip', 'peg', 'brew'], lv, { pip: 1 }, null);
  assert.strictEqual(a.t, b.t); assert.strictEqual(a.phase, b.phase); assert.strictEqual(a.ults, 0);
  const c = play(4, 'light', 1234, ['pip', 'peg', 'brew'], lv, { pip: 1 }, 'peg');
  assert.ok(c.ults > 0, 'the bot fires gold blocks');
});
test('pipparade Captain: about 35% of the blocks, the bar fills by chain size, a gold block at 5', () => {
  const S = capFight(0, ['bunny'], null, 'peg'); S.foes[0].hp = S.foes[0].max = 1e6;
  let n = 0, all = 0;
  for (let i = 0; i < 4000; i++) {
    S.spawn = 1; S.lane = []; S.star = 0; PQ.tick(S);
    if (S.lane.length) { all++; if (S.lane[0] === 'peg') n++; }
    S.heroes.forEach((h) => { h.hp = h.max; });
  }
  assert.ok(Math.abs(n / all - 0.35) < 0.03, 'share ' + n / all);
  S.lane = ['peg', 'peg', 'pip']; S.star = 0; PQ.tap(S, 0); assert.strictEqual(S.star, 2);
  S.lane = ['peg', 'peg', 'peg']; PQ.tap(S, 0); assert.strictEqual(S.star, 5, 'caps at 5');
  S.spawn = 0; PQ.tick(S); assert.deepStrictEqual(S.lane, ['*peg']); assert.strictEqual(S.star, 0);
  S.star = 5; S.spawn = 0; PQ.tick(S);
  assert.strictEqual(S.lane.filter(PQ.isGold).length, 1, 'one gold block at a time'); assert.strictEqual(S.star, 5, 'the bar holds');
});
test('pipparade Captain: the gold block takes a slot, waits while the lane is full, never chains, no charm', () => {
  const S = capFight(0, ['bunny'], null, 'peg'); S.foes[0].hp = S.foes[0].max = 1e6;
  S.lane = ['pip', 'peg', 'brew', 'pip', 'peg', 'brew', 'pip', 'brew']; S.star = 5; S.spawn = 0; PQ.tick(S);
  assert.ok(!PQ.hasGold(S) && S.lane.length === 8);
  PQ.tap(S, 0); S.spawn = 0; PQ.tick(S); assert.strictEqual(S.lane[S.lane.length - 1], '*peg');
  assert.deepStrictEqual(PQ.groups(['peg', '*peg', 'peg', 'peg']).map((g) => g.n), [1, 1, 2]);
  S.lane = ['*peg']; S.meter = 7; const ch = S.chains.slice();
  assert.ok(PQ.tap(S, 0)); assert.strictEqual(S.meter, 7); assert.deepStrictEqual(S.chains, ch); assert.strictEqual(S.ults, 1);
  S.phase = 'walk'; S.lane = ['*peg']; assert.strictEqual(PQ.tap(S, 0), null, 'not on the walk');
});
test('pipparade Ultimates: each does its job', () => {
  const lvm = PQ.lvMul(3);
  let S = capFight(1, ['bunny', 'lid'], ['tuff', 'pip', 'brew'], 'tuff'); S.lane = ['*tuff'];
  assert.strictEqual(PQ.tap(S, 0), null, 'Iron Hug: no wind-up, it waits');
  S.foes[1].wind = 1; S.foes[1].blk = 1; assert.ok(PQ.tap(S, 0)); assert.strictEqual(S.foes[1].blk, 2, 'a quarter becomes 0');
  const hp = S.heroes.map((h) => h.hp); PQ.step(S, 0.4); assert.deepStrictEqual(S.heroes.map((h) => h.hp), hp, 'no damage for 0.5 s');
  S.fx = []; PQ.step(S, 0.7); const big = S.fx.find((e) => e.k === 'big'); assert.ok(big && big.blk === 2, 'Big Bonk lands at 0');
  S = capFight(1, ['lid'], null, 'pip'); S.lane = ['*pip']; const f = S.foes[0], h0 = f.hp; PQ.tap(S, 0);
  assert.strictEqual(f.lid, 0); assert.strictEqual(h0 - f.hp, Math.round(35 * lvm)); assert.strictEqual(f.stun, 1.5);
  S = capFight(1, ['bunny', 'bunny'], ['nip', 'pip', 'brew'], 'nip'); S.foes[1].hp = 20; S.lane = ['*nip']; PQ.tap(S, 0);
  assert.strictEqual(S.foes[1].hp, 0, 'Shadow Dance finishes the weak one');
  S = capFight(1, ['bunny', 'lid'], null, 'peg'); S.lane = ['*peg']; const hs = S.foes.map((x) => x.hp); PQ.tap(S, 0);
  assert.deepStrictEqual(S.foes.map((x, i) => hs[i] - x.hp), [Math.round(35 * lvm), Math.round(35 * lvm)]); assert.strictEqual(S.foes[1].lid, 0);
  S = capFight(1, ['lid'], ['zap', 'pip', 'brew'], 'zap'); S.foes[0].wind = 2; S.foes[0].lid = 0; S.foes[0].hp = S.foes[0].max = 500; S.lane = ['*zap']; PQ.tap(S, 0);
  assert.strictEqual(S.foes[0].wind, 0, 'the wind-up starts over'); assert.strictEqual(S.storm, 2);
  PQ.step(S, 2.1); assert.strictEqual(S.storm, 0); assert.ok(500 - S.foes[0].hp >= 3 * Math.round(15 * lvm));
  S = capFight(1, ['bunny'], null, 'brew'); const dn = S.heroes[0]; dn.hp = 0; dn.down = 1; S.lane = ['*brew']; PQ.tap(S, 0);
  assert.strictEqual(dn.down, 0); assert.strictEqual(dn.hp, Math.round(dn.max * 0.25));
});
test('pipparade Captain: a fallen Captain takes its gold block away; old saves have no Captain; valid() reads gold blocks', () => {
  const S = capFight(4, ['king'], null, 'peg'); S.lane = ['*peg', 'pip'];
  S.heroes.forEach((h) => { if (h.id === 'peg') { h.hp = 1; h.sh = 0; } else { h.sh = 9999; h.shT = 99; } });
  S.foes[0].wind = 0.1; PQ.tick(S); PQ.tick(S);
  assert.ok(PQ.hero(S, 'peg').down); assert.deepStrictEqual(S.lane, ['pip']);
  const old = JSON.parse(JSON.stringify(capFight(0, ['bunny'])));
  ['cap', 'star', 'ults', 'safe', 'storm', 'stormT'].forEach((k) => { delete old[k]; });
  PQ.fix(old); assert.strictEqual(old.cap, null); assert.strictEqual(old.star, 0); assert.ok(PQ.valid(old));
  const g = capFight(0, ['bunny'], null, 'peg'); g.lane = ['*peg', 'pip']; assert.ok(PQ.valid(g)); g.lane = ['*zap']; assert.ok(!PQ.valid(g));
  assert.ok(PQArt.ids.includes('crown'));
});
test('pipparade Library: every hero card shows its Ultimate from PQ.ULT; Heroes and Blocks carry the Captain note', () => {
  globalThis.PQ = PQ; globalThis.PQArt = PQArt;
  const L = require(path.join(__dirname, '..', 'games', 'pipparade', 'library.js'));
  const ctx = { stars: 99, stageOpen: () => true, level: () => 3, xp: () => 80 };
  for (const id of PQ.ALL) {
    const h = L.page(ctx, { tab: 'heroes', card: id }, false), u = PQ.ultText(id);
    assert.ok(h.includes(u.name) && h.includes(u.says.charAt(0).toUpperCase() + u.says.slice(1)), id + ' Ultimate text');
    assert.ok(!L.page({ ...ctx, level: () => 2 }, { tab: 'heroes', card: id }, false).includes('>Captain</span>'), id + ' under Lv 3: shut');
  }
  assert.ok(/Captain:<\/b>.*gold block/.test(L.page(ctx, { tab: 'heroes' }, false)));
  assert.ok(/Captain:<\/b>/.test(L.page(ctx, { tab: 'blocks' }, false)));
});

// v1.162.0 fight feel: PQFeel.plan turns engine fx into timed shows; the engine still deals every hit at the tap.
const PQFeel = require(path.join(__dirname, '..', 'games', 'pipparade', 'feel.js'));
const ctxOf = (S, now, calm) => ({ now: now || 0, calm: !!calm, free: {}, seq: { n: 0 }, foe: (u) => { const f = S.foes.find((x) => x.uid === u); return f ? PQ.FOES[f.kind] : null; }, rank: () => 0 });

test('pipparade feel: a tap shows its number at the impact, after the swing; stop 40 / 70 / 120 by chain size', () => {
  [1, 2, 3].forEach((n) => {
    const S = fight(0, ['bunny', 'bunny'], 'light', ['pip', 'peg', 'brew']);
    S.lane = Array(n).fill('pip'); PQ.tap(S, 0);
    const sh = PQFeel.plan(S.fx, ctxOf(S, 1000));
    const mv = sh.find((s) => s.k === 'move'), imp = sh.filter((s) => s.k === 'imp');
    assert.equal(mv.u, 'h-pip'); assert.equal(mv.at, 1000);
    assert.equal(imp.length, S.fx.filter((e) => e.k === 'hit').length);
    assert.equal(imp[0].at, 1000 + PQFeel.impactAt('dash', n), 'the number waits for the dash');
    assert.ok(imp[0].at > 1000 + 150);
    assert.equal(imp[0].stop, [0, 40, 70, 120][n]); assert.equal(imp[0].kb, [0, 10, 16, 26][n]); assert.equal(imp[0].shake, [0, 0, 2, 4][n]);
    assert.equal(imp[0].e.hp, S.foes[0].hp, 'the bar goes to the HP the engine left');
  });
});

test('pipparade feel: fast taps never lose or double a hit, and the same hero waits for its last impact', () => {
  const S = fight(0, ['bunny', 'lid', 'flicker'], 'light', ['pip', 'peg', 'zap'], { zap: 0 });
  const ctx = ctxOf(S, 0); let hits = 0, imps = 0, last = {};
  const hp0 = S.foes.reduce((a, f) => a + f.hp, 0);
  for (let k = 0; k < 12; k++) {
    S.lane = [['pip', 'peg', 'zap'][k % 3], 'pip', 'peg']; ctx.now = k * 30; // a tap every 30 ms
    S.fx = []; PQ.tap(S, 0);
    hits += S.fx.filter((e) => e.k === 'hit').length;
    const sh = PQFeel.plan(S.fx, ctx);
    sh.filter((s) => s.k === 'imp').forEach((s) => { imps++; assert.ok(s.at >= ctx.now, 'never before the tap'); });
    sh.filter((s) => s.k === 'move').forEach((m) => { if (last[m.u] != null) assert.ok(m.at >= Math.min(last[m.u], ctx.now + PQFeel.BACKLOG), 'waits for its last impact'); last[m.u] = m.at + m.imp + m.stop; });
  }
  assert.equal(imps, hits, 'one shown hit for every engine hit');
  assert.ok(hp0 - S.foes.reduce((a, f) => a + f.hp, 0) > 0, 'the engine dealt them at the taps');
});

test('pipparade feel: autos are quiet (no stop, no shake, small numbers); foes wind up before they hit', () => {
  const S = fight(0, ['bunny'], 'light', ['pip', 'peg', 'brew']);
  S.heroes[0].cd = 0.05; S.foes[0].cd = 0.05; PQ.tick(S);
  const sh = PQFeel.plan(S.fx, ctxOf(S, 0));
  const auto = sh.find((s) => s.k === 'move' && s.m === 'auto'), aimp = sh.find((s) => s.k === 'imp' && s.u.startsWith('f-'));
  assert.ok(auto && aimp && aimp.quiet && aimp.stop === 0 && aimp.shake === 0 && aimp.cls === 'sm', 'the auto hit is quiet');
  const bonk = sh.find((s) => s.k === 'move' && s.m === 'bonk'), hurt = sh.find((s) => s.k === 'imp' && s.u === 'h-pip' || s.k === 'imp' && s.u.startsWith('h-'));
  assert.ok(bonk && hurt && hurt.at - bonk.at >= 300, 'the Bunny tells, hops, then the hero is hit');
});

test('pipparade feel: Dust Storm sweeps the party front to back; Ultimates build up and flash gold; reduced motion plays at once', () => {
  const S = fight(4, ['king'], 'light', ['pip', 'peg', 'brew']);
  S.foes[0].big = 0.1; PQ.step(S, 0.1); S.fx = []; PQ.step(S, 2.6);
  const ctx = ctxOf(S, 0); ctx.rank = (k) => ['h-pip', 'h-peg', 'h-brew'].indexOf(k);
  const sh = PQFeel.plan(S.fx, ctx), hurts = sh.filter((s) => s.k === 'imp' && s.e.k === 'hurt');
  assert.equal(hurts.length, 3); assert.ok(hurts[0].at < hurts[1].at && hurts[1].at < hurts[2].at, 'one by one');
  assert.equal(hurts[0].stop, 80); assert.ok(sh.some((s) => s.k === 'move' && s.m === 'storm'));
  const U = fight(0, ['bunny', 'bunny'], 'light', ['pip', 'peg', 'brew']); U.cap = 'peg'; U.lane = ['*peg']; PQ.tap(U, 0);
  const us = PQFeel.plan(U.fx, ctxOf(U, 0)), ui = us.filter((s) => s.k === 'imp');
  assert.ok(us.some((s) => s.k === 'move' && s.m === 'ult' && s.imp === 380) && us.some((s) => s.k === 'gold' && s.at === 380));
  assert.ok(ui.length === 2 && ui[0].at === 380 && ui[0].stop === 120 && ui[0].gold, 'a bigger build-up, then gold');
  const C = fight(0, ['bunny'], 'light', ['pip', 'peg', 'brew']); C.lane = ['pip', 'pip', 'pip']; PQ.tap(C, 0);
  const cs = PQFeel.plan(C.fx, ctxOf(C, 500, true));
  assert.ok(cs.every((s) => s.at === 500) && cs.filter((s) => s.k === 'imp').every((s) => s.stop === 0 && s.shake === 0), 'reduced motion: at once, no stop, no shake');
});
