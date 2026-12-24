// Pip Parade gear and loot (v1.163.0): items, drops, pity, dust, the Epic cap, the daily rule, old saves, the engine hooks.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const PQ = require(path.join(__dirname, '..', 'games', 'pipparade', 'pipparade.js'));
const GR = require(path.join(__dirname, '..', 'games', 'pipparade', 'gear.js'));

const seq = (xs) => { let i = 0; return () => xs[i++ % xs.length]; }; // a fixed rnd()
function rng(seed) { let r = seed | 0; return () => { let t = (r = (r + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

test('pipparade gear items: 29 (v1.175.0: +7 world gear), 15 Tools and 14 Trinkets, 7 Common, 13 Rare, 9 Epic; every Epic Tool fits one hero and one of its skills', () => {
  const it = Object.values(GR.ITEMS);
  assert.equal(it.length, 29);
  assert.equal(it.filter((x) => x.slot === 'tool').length, 15);
  assert.equal(it.filter((x) => x.slot === 'trinket').length, 14);
  assert.deepEqual(['c', 'r', 'e'].map((r) => it.filter((x) => x.r === r).length), [7, 13, 9]);
  it.filter((x) => x.home).forEach((x) => x.home.forEach((w) => assert.ok(w >= 0 && w < 5, x.name)));
  assert.deepEqual(it.filter((x) => x.party).map((x) => x.stat).sort(), ['damp', 'dust', 'heat', 'spark'], 'the 4 resist trinkets work for the party');
  it.filter((x) => x.for).forEach((x) => { assert.ok(PQ.HEROES[x.for], x.name); assert.ok(PQ.HEROES[x.for].sk[x.skill], x.name); assert.equal(x.r, 'e'); });
  assert.deepEqual(it.filter((x) => x.for).map((x) => x.for).sort(), PQ.ALL.slice().sort(), 'one Epic Tool per hero');
  GR.IDS.forEach((id) => [0, 1, 2].forEach((u) => { const s = GR.says(id, u); assert.ok(s && !/[{}]|undefined|NaN/.test(s), id + u + ': ' + s); }));
  assert.equal(GR.says('toothpick', 0), 'damage +2%');
  assert.equal(GR.says('toothpick', 2), 'damage +3%');
  assert.equal(GR.says('marble', 2), 'the charm starts each stage at 3');
  assert.equal(GR.says('strainer', 0), 'Sip: a 2-chain heals everyone 5 too');
});

test('pipparade gear drops: a fresh win always drops, 3 stars and the Attic drop better, a repeat 10% Common', () => {
  const g = GR.blank(), N = 4000, R = rng(7);
  const count = (kind) => { const c = { c: 0, r: 0, e: 0, none: 0 }; for (let i = 0; i < N; i++) { g.pity = [0, 0]; const id = GR.roll(kind, g, R); if (!id) c.none++; else c[GR.ITEMS[id].r]++; } return c; };
  const f = count('fresh'), f3 = count('fresh3'), b = count('boss5'), wb = count('boss'), r = count('repeat');
  assert.equal(f.none + f3.none + b.none + wb.none, 0, 'a fresh win always drops');
  assert.ok(wb.r + wb.e > f3.r + f3.e && wb.c > 0, 'a world boss: better than 3 stars, Commons still drop');
  assert.ok(Math.abs(f.c / N - 0.62) < 0.03 && Math.abs(f.e / N - 0.08) < 0.02, JSON.stringify(f));
  assert.ok(f3.e > f.e && f3.r > f.r, '3 stars: more Rare and Epic');
  assert.equal(b.c, 0, 'the Attic: Rare or better');
  assert.ok(Math.abs(b.e / N - 0.25) < 0.03, JSON.stringify(b));
  assert.equal(r.r + r.e, 0, 'a repeat: Common only');
  assert.ok(Math.abs((N - r.none) / N - 0.1) < 0.02, JSON.stringify(r));
});

test('pipparade gear pity: a Rare or better by the 4th fresh drop, an Epic by the 10th; repeats do not count', () => {
  const g = GR.blank(), allC = seq([0.3]); // 0.3 = a Common every time (a forced roll: Rare)
  const r = [];
  for (let i = 0; i < 4; i++) r.push(GR.ITEMS[GR.roll('fresh', g, allC)].r);
  assert.deepEqual(r, ['c', 'c', 'c', 'r'], '3 Commons, then a Rare');
  assert.deepEqual(g.pity, [0, 4]);
  const g2 = GR.blank(), out = [];
  for (let i = 0; i < 10; i++) out.push(GR.ITEMS[GR.roll('fresh', g2, allC)].r);
  assert.equal(out[9], 'e', 'the 10th is an Epic: ' + out.join(''));
  assert.equal(out.slice(0, 9).indexOf('e'), -1);
  assert.deepEqual(g2.pity, [0, 0]);
  const g3 = GR.blank(); GR.roll('repeat', g3, seq([0.05, 0, 0]));
  assert.deepEqual(g3.pity, [0, 0], 'a repeat drop leaves pity alone');
  // 10000 fresh drops: never 4 Commons in a row, never 10 without an Epic
  const g4 = GR.blank(), R = rng(3); let c = 0, ne = 0, maxC = 0, maxNe = 0;
  for (let i = 0; i < 10000; i++) { const x = GR.ITEMS[GR.roll('fresh', g4, R)].r; c = x === 'c' ? c + 1 : 0; ne = x === 'e' ? 0 : ne + 1; maxC = Math.max(maxC, c); maxNe = Math.max(maxNe, ne); }
  assert.ok(maxC <= 3 && maxNe <= 9, maxC + ' ' + maxNe);
});

test('pipparade gear dust: a double melts (1 / 3 / 8), +1 costs 4, +2 costs 8, +2 is the top', () => {
  const g = GR.blank();
  assert.deepEqual(GR.give(g, 'felt'), { id: 'felt', fresh: true, dust: 0 });
  assert.deepEqual(GR.give(g, 'felt'), { id: 'felt', fresh: false, dust: 1 });
  GR.give(g, 'fork'); GR.give(g, 'fork'); GR.give(g, 'band'); GR.give(g, 'band');
  assert.equal(g.dust, 1 + 3 + 8);
  assert.equal(GR.cost(g, 'felt'), 4);
  assert.ok(GR.upgrade(g, 'felt')); assert.equal(g.own.felt, 1); assert.equal(g.dust, 8);
  assert.equal(GR.cost(g, 'felt'), 8);
  assert.ok(GR.upgrade(g, 'felt')); assert.equal(g.own.felt, 2); assert.equal(g.dust, 0);
  assert.equal(GR.cost(g, 'felt'), null, '+2 is the top');
  assert.equal(GR.upgrade(g, 'felt'), false);
  assert.equal(GR.upgrade(g, 'fork'), false, 'no dust');
  assert.equal(GR.upgrade(g, 'acorn'), false, 'not found');
  assert.equal(GR.says('felt', 2), 'small hits on this hero -2.5%');
});

test('pipparade gear wear: one hero wears an item; an Epic Tool only on its hero; 1 Epic in the party', () => {
  const g = GR.blank(), P = ['pip', 'peg', 'brew'];
  ['fork', 'band', 'strainer', 'hammer', 'feather', 'acorn'].forEach((id) => GR.give(g, id));
  assert.ok(GR.wear(g, 'pip', 0, 'fork', P));
  assert.ok(GR.wear(g, 'peg', 0, 'fork', P), 'moves from Pip to Peg');
  assert.deepEqual(g.on.pip, [null, null]); assert.equal(g.on.peg[0], 'fork');
  assert.equal(GR.why(g, 'pip', 'band', P), 'hero', 'Rubber Band is Peg\u2019s');
  assert.equal(GR.wear(g, 'pip', 0, 'band', P), false);
  assert.equal(GR.wear(g, 'pip', 1, 'fork', P), false, 'a Tool in the Trinket slot');
  assert.equal(GR.why(g, 'pip', 'globe', P), 'none');
  assert.ok(GR.wear(g, 'pip', 0, 'hammer', P), 'the first Epic');
  assert.equal(GR.why(g, 'brew', 'strainer', P), 'epic', 'the party has one');
  assert.equal(GR.why(g, 'pip', 'feather', P), 'epic', 'a 2nd Epic on the same hero');
  assert.equal(GR.why(g, 'pip', 'hammer', P), null, 'the same Epic again is fine');
  assert.ok(GR.wear(g, 'pip', 0, null, P), 'take it off');
  assert.ok(GR.wear(g, 'brew', 0, 'strainer', P), 'now Brew can');
  assert.equal(GR.why(g, 'tuff', 'feather', P), null, 'a hero out of the party may wear one');
  // stats: only 1 Epic counts even if a save has 2 in the party
  g.on.pip = ['hammer', 'feather'];
  const st = GR.stats(g, P, { pip: 0, peg: 0, brew: 0 });
  assert.equal(st.pip.epic, 'pip0'); assert.equal(st.pip.last, 0, 'the 2nd Epic does not count');
  assert.equal(st.brew.epic, null);
  assert.equal(GR.stats(g, P, { pip: 1 }).pip.epic, null, 'Thimble Hammer needs Bash');
  assert.equal(GR.best(g, 'pip'), 'e'); assert.equal(GR.best(g, 'zap'), null);
});

test('pipparade gear daily rule: a stage\u2019s first win today drops and gives full XP; later wins +1 XP; a new date resets', () => {
  const g = GR.blank(), d1 = '2026-12-23', d2 = '2026-12-24';
  let r = GR.award(g, 1, false, 0, 20, false, rng(1), d1);
  assert.deepEqual([r.xp, r.got], [20, null], 'the first play, lost: full XP, no loot');
  r = GR.award(g, 1, false, 0, 20, false, rng(1), d1);
  assert.equal(r.xp, GR.REPEAT_XP, 'a 2nd loss that day: +1');
  r = GR.award(g, 1, true, 2, 35, false, rng(1), d1);
  assert.equal(r.xp, 35, 'the first win: full XP');
  assert.equal(r.kind, 'fresh'); assert.ok(r.got && r.got.id, 'always drops');
  r = GR.award(g, 1, true, 3, 38, false, seq([0.5]), d1);
  assert.deepEqual([r.xp, r.kind, r.got], [1, 'repeat', null], 'a repeat: +1 XP, 10% roll missed');
  r = GR.award(g, 1, true, 3, 38, false, seq([0.05, 0.1, 0.2]), d1);
  assert.equal(GR.ITEMS[r.got.id].r, 'c', 'a repeat hit: a Common');
  assert.equal(GR.award(g, 2, true, 3, 40, false, rng(2), d1).kind, 'repeat', 'v1.175.0: another stage of the same world shares its drop');
  assert.equal(GR.award(g, 6, true, 3, 40, false, rng(2), d1).kind, 'fresh3', 'another world: its own first win');
  assert.equal(GR.award(g, 4, true, 1, 50, true, rng(2), d1).kind, 'boss');
  assert.equal(GR.award(g, 24, true, 1, 50, true, rng(2), d1).kind, 'boss5', 'the Attic boss');
  assert.deepEqual(g.won.sort((a, b) => a - b), [1, 2, 4, 6, 24]);
  r = GR.award(g, 1, true, 1, 35, false, rng(4), d2);
  assert.deepEqual([r.xp, r.kind], [35, 'fresh'], 'the next day: loot again');
  assert.deepEqual(g.won, [1]);
  assert.match(GR.today(new Date(2026, 0, 5)), /^2026-01-05$/);
});

test('pipparade gear old saves: no gear field -> an empty bag; junk is dropped, good items kept', () => {
  assert.deepEqual(GR.fix(undefined), GR.blank());
  const g = GR.fix({ own: { fork: 2, nope: 1, felt: 9 }, on: { pip: ['fork', 'felt'], peg: ['fork', null], zap: 'x' }, dust: -3, pity: [2, 'a'], day: '2026-12-01', won: [1, 7, 25, 'x'], played: [1] });
  assert.deepEqual(g.own, { fork: 2, felt: 2 });
  assert.deepEqual(g.on.pip, ['fork', 'felt']);
  assert.deepEqual(g.on.peg, [null, null], 'an item one hero already wears');
  assert.deepEqual(g.on.zap, [null, null]);
  assert.deepEqual([g.dust, g.pity, g.won], [0, [2, 0], [1, 7]], 'v1.175.0: 25 stages');
  const S = PQ.fix({ heroes: [{ id: 'pip', hp: 1, max: 1 }], lane: [], foes: [] });
  assert.deepEqual(S.g, {}, 'an old run: no gear');
});

test('pipparade gear engine: HP, damage, heals, guards, stuns and the Epic 2-chains', () => {
  const fight = (gear, sk, kinds) => {
    const S = PQ.newRun(0, 'light', 42, ['pip', 'peg', 'brew'], null, sk || {}, null, gear);
    PQ.step(S, 1.5); S.foes = []; (kinds || ['bunny']).forEach((k) => S.foes.push({ uid: ++S.uid, kind: k, hp: 9999, max: 9999, cd: 99, stun: 0, lid: PQ.FOES[k].lid ? 1 : 0, big: 99, wind: 0, blk: 0, calls: 0 }));
    S.heroes.forEach((h) => { h.cd = 999; }); S.fx = []; return S;
  };
  const g = (h, ids, sk) => { const x = GR.blank(); ids.forEach((id) => { x.own[id] = 2; }); x.on[h] = [ids.find((i) => GR.ITEMS[i].slot === 'tool') || null, ids.find((i) => GR.ITEMS[i].slot === 'trinket') || null]; return GR.stats(x, ['pip', 'peg', 'brew'], sk || {}); };
  const S0 = fight(null), S1 = fight(g('pip', ['acorn']));
  assert.equal(S1.heroes.find((h) => h.id === 'pip').max, Math.round(190 * 1.04), 'Acorn Cap +2: +4% HP');
  assert.equal(S0.heroes.find((h) => h.id === 'pip').max, 190);
  const hit = (S) => { const f = S.foes[0], b = f.hp; S.lane = ['pip']; PQ.tap(S, 0); return b - f.hp; };
  assert.equal(hit(fight(null)), 20);
  assert.equal(hit(fight(g('pip', ['fork']))), Math.round(20 * 1.05), 'Fork +2: 1-foe skills +5%');
  assert.equal(hit(fight(g('pip', ['crayon']))), 20, 'Crayon Wand: not a 1-foe skill');
  // Thimble Hammer: a Bash 2-chain stuns 1 s
  let S = fight(g('pip', ['hammer'], { pip: 0 })); S.lane = ['pip', 'pip']; PQ.tap(S, 0); assert.equal(S.foes[0].stun, 1);
  S = fight(null); S.lane = ['pip', 'pip']; PQ.tap(S, 0); assert.equal(S.foes[0].stun, 0, 'no Hammer: no stun');
  // Clothespin: stuns last longer (a Bash 3-chain 2 s -> 2.4 s)
  S = fight(g('pip', ['clothespin'])); S.lane = ['pip', 'pip', 'pip']; PQ.tap(S, 0); assert.ok(Math.abs(S.foes[0].stun - 2.4) < 1e-9);
  // Tea Strainer +2: a Sip 2-chain heals everyone 5 (and heals +2%)
  S = fight(g('brew', ['strainer'], { brew: 0 })); S.heroes.forEach((h) => { h.hp = 50; }); S.lane = ['brew', 'brew']; PQ.tap(S, 0);
  assert.deepEqual(S.heroes.map((h) => h.hp).sort((a, b) => a - b), [55, 55, 50 + Math.round(Math.round(22 * 2.2) * 1.02) + 5].sort((a, b) => a - b));
  // Ladle: heals +5%
  S = fight(g('brew', ['ladle'])); S.heroes.forEach((h) => { h.hp = 20; }); S.lane = ['brew']; PQ.tap(S, 0);
  assert.equal(Math.max(...S.heroes.map((h) => h.hp)), 20 + Math.round(22 * 1.05));
  // Feather: a fall leaves 1 HP once
  S = fight(g('peg', ['feather'])); const peg = S.heroes.find((h) => h.id === 'peg'); peg.hp = 3; S.foes[0].kind = 'flicker';
  S.heroes.forEach((h) => { if (h.id !== 'peg') h.down = 1; }); S.foes[0].cd = 0; PQ.tick(S);
  assert.deepEqual([peg.hp, peg.down], [1, 0]);
  // Snow Globe: the party's first big attack lands at 25%
  S = fight(g('brew', ['globe']), {}, ['lid']); const f = S.foes[0]; f.big = 0.1; S.heroes.forEach((h) => { h.sh = 0; });
  PQ.step(S, 0.2); assert.ok(f.wind > 0); PQ.step(S, 2.6);
  assert.ok(S.fx.some((e) => e.k === 'globe'), 'the globe guards'); assert.equal(S.fg, 0, 'once');
  // Marble +2: the charm starts at 3
  assert.equal(PQ.newRun(0, 'light', 1, ['pip', 'peg', 'brew'], null, {}, null, g('peg', ['marble'])).meter, 3);
  // no gear: same numbers as before v1.163.0
  assert.deepEqual(PQ.newRun(0, 'light', 1).g, { pip: S0.g.pip, peg: S0.g.peg, brew: S0.g.brew });
});
