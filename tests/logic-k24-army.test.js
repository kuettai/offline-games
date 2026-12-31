// Pip Knights24 army (games/rpg/k24/army/) tests (OWNER: K2): squad sums, previews = results, plan = foe phase,
// guards take no x1.5, powers once a battle, goals (banner, escort, hold), reserves, kin freed, end of battle.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D, H = RPG.k24ArmyHelpers;
const copy = (o) => JSON.parse(JSON.stringify(o));
const blank = (id, prep, o) => RPG.k24ArmyStart(D, {}, id, prep, o);

test('data: every battle is listed, maps fit, squads stand on open ground', () => {
  const G = D.army.tune.rules.ground;
  for (const [id, B] of Object.entries(D.army.battles)) {
    assert.ok(RPG.k24Ids.armyBattles.includes(id), id);
    assert.ok(RPG.k24Ids.chapters.includes(B.chapter), id);
    assert.strictEqual(B.map.length, B.rows, id);
    B.map.forEach((r) => { assert.strictEqual(r.length, B.cols, id); for (const ch of r) assert.ok(G[ch], id + ' ground ' + ch); });
    const open = (c, r) => G[B.map[r][c]].cost < 99;
    B.start.forEach((p) => assert.ok(open(p[0], p[1]), id + ' start ' + p));
    B.foes.forEach((f) => { assert.ok(open(f.col, f.row), id + ' foe ' + f.id); assert.ok(D.army.kinds[f.kind], f.kind); });
    assert.ok(['banner', 'escort', 'hold'].includes(B.goal), id);
    if (B.goal === 'banner') assert.ok(B.foes.some((f) => f.banner), id);
    B.foes.forEach((f) => { if (f.who) assert.ok(RPG.k24Ids.people.includes(f.who) || RPG.k24Ids.heroes.includes(f.who), f.who); });
    assert.ok(B.hints.length >= 1, id);
  }
  assert.strictEqual(Object.keys(D.army.battles).length, 6);
  assert.deepStrictEqual(Object.keys(D.army.powers).sort(), RPG.k24Ids.armyPowers.slice().sort());
  for (const P of Object.values(D.army.powers)) P.pair.forEach((s) => assert.ok(D.army.roles[s], s));
  assert.strictEqual(Object.keys(D.army.roles).length, 24);
});

test('squad info: leader troops + half of each other seat, features stack, pair = power', () => {
  const st = { heroes: { ewan: { lv: 12 }, tam: { lv: 8 }, dunstan: { lv: 8 } } };
  const I = RPG.k24ArmySquadInfo(D, st, ['ewan', 'tam', 'dunstan']);
  assert.deepStrictEqual(I.sum, [14 + 3, Math.floor((12 + 2) / 2), Math.floor((14 + 2) / 2)]);
  assert.strictEqual(I.troops, 17 + 7 + 8);
  assert.strictEqual(I.kind, 'foot'); assert.ok(I.ok);
  assert.strictEqual(I.features.length, 1); assert.strictEqual(I.features[0].text, '+2 def'); assert.strictEqual(I.def, 2);
  assert.deepStrictEqual(I.powers.sort(), ['ironWall', 'shieldBreaker']);
  const bad = RPG.k24ArmySquadInfo(D, {}, ['tansy', 'ewan']);
  assert.strictEqual(bad.ok, false);
  assert.strictEqual(RPG.k24ArmySquadInfo(D, {}, ['a', 'b']).ok, false);
  assert.strictEqual(RPG.k24ArmySquadInfo(D, {}, ['ewan', 'tam', 'dunstan', 'ned']).members.length, 3);
});

test('near powers: one seat away, and where that seat sits', () => {
  const n = RPG.k24ArmyNearPowers(D, {}, [{ members: ['hedda'] }, { members: ['wyn'] }]);
  assert.ok(n.some((x) => x.squad === 0 && x.power === 'emberVolley' && x.need === 'wyn' && x.needIn === 1));
  const own = RPG.k24ArmyNearPowers(D, { seats: { hedda: true } }, [{ members: ['hedda'] }]);
  assert.ok(!own.some((x) => x.need === 'wyn'));
});

test('start: prep squads on the start squares, foes from data, state is plain JSON', () => {
  const st = {}, A = RPG.k24ArmyStart(D, st, 'ab_causeway', [{ members: ['ewan', 'tansy', 'rook'] }, { members: ['tansy'] }, { members: ['wyn', 'hedda'] }]);
  assert.strictEqual(st.army, A);
  const ours = A.squads.filter((s) => s.side === 0);
  assert.strictEqual(ours.length, 2);
  assert.deepStrictEqual([ours[0].col, ours[0].row], D.army.battles.ab_causeway.start[0]);
  assert.deepStrictEqual(ours[0].powers, ['fieldKitchen']);
  assert.ok(A.squads.find((s) => s.id === 'banwick').banner);
  assert.deepStrictEqual(copy(A), A);
  assert.strictEqual(blank('ab_causeway', null).squads.filter((s) => s.side === 0).length, 3);
  assert.deepStrictEqual(blank('ab_causeway', null, { noPowers: true }).squads.filter((s) => s.side === 0).map((s) => s.powers.length), [0, 0, 0]);
});

test('reach: fen costs 2, rivers block, foes block', () => {
  const A = blank('ab_causeway', [{ members: ['ewan'] }]), s = A.squads[0];
  s.col = 4; s.row = 3;
  const r = RPG.k24ArmyReach(D, A, s.id), has = (c, w) => r.some((q) => q.col === c && q.row === w);
  assert.ok(has(6, 3) && !has(7, 3), 'river at col 7');
  assert.ok(!has(6, 1), 'fen + wood cost too much');
  assert.ok(!r.some((q) => H.at(A, q.col, q.row)));
});

test('preview = result for an attack, with hit back', () => {
  const A = blank('ab_causeway', [{ members: ['ewan'] }]), s = A.squads[0], f = H.get(A, 'cf1');
  s.col = f.col - 1; s.row = f.row;
  const p = RPG.k24ArmyPreview(D, A, s.id, 'cf1');
  assert.ok(p.dmg > 0 && p.steps.length > 1);
  const ev = RPG.k24ArmyAttack(D, A, s.id, 'cf1');
  assert.strictEqual(ev.length, 1);
  assert.strictEqual(f.troops, p.hits[0].to);
  assert.ok(p.ret); assert.strictEqual(s.troops, p.ret.to); assert.strictEqual(p.back, p.ret.from - p.ret.to);
  assert.ok(s.done);
  assert.deepStrictEqual(RPG.k24ArmyAttack(D, A, s.id, 'cf1'), [], 'one action a turn');
});

test('the triangle: x1.5 on the weak kind, none on a guard', () => {
  const A = blank('ab_causeway', [{ members: ['ewan'] }]), s = A.squads[0], brask = H.get(A, 'brask');
  s.col = brask.col - 1; s.row = brask.row;
  assert.strictEqual(RPG.k24ArmyPreview(D, A, s.id, 'brask').hits[0].mult, 1.5);
  brask.guard = true;
  assert.strictEqual(RPG.k24ArmyPreview(D, A, s.id, 'brask').hits[0].mult, 1);
  assert.ok(RPG.k24ArmyWeak(D, H.get(A, 'banwick')).none);
  assert.match(RPG.k24ArmyWeak(D, H.get(A, 'cb')).text, /Horse/);
});

test('powers: exact preview, once a battle, guard doubled by mult, gates immune', () => {
  const A = blank('ab_causeway', [{ members: ['wyn', 'hedda'] }]), s = A.squads[0], b = H.get(A, 'banwick');
  s.col = b.col - 3; s.row = b.row;
  const t = RPG.k24ArmyPowerTargets(D, A, s.id, 'emberVolley');
  assert.ok(t.includes('banwick'));
  const p = RPG.k24ArmyPreview(D, A, s.id, 'banwick', 'emberVolley');
  assert.ok(p.hits.length >= 2, 'area: banwick and the spears beside him');
  assert.ok(p.hits.every((h) => h.from - h.to === Math.min(12, h.from)));
  const ev = RPG.k24ArmyCast(D, A, s.id, 'emberVolley', 'banwick');
  assert.strictEqual(ev[0].kind, 'power');
  assert.strictEqual(b.troops, p.hits.find((h) => h.id === 'banwick').to);
  s.done = false;
  assert.strictEqual(RPG.k24ArmyCanCast(D, A, s.id, 'emberVolley'), false);
  assert.deepStrictEqual(RPG.k24ArmyCast(D, A, s.id, 'emberVolley', 'banwick'), []);
  // mult on a guard
  const B2 = blank('ab_causeway', [{ members: ['ottilie', 'ned'] }]), o = B2.squads[0], v = H.get(B2, 'banwick');
  o.col = v.col - 1; o.row = v.row;
  const q = RPG.k24ArmyPreview(D, B2, o.id, 'banwick', 'thunderCharge');
  assert.strictEqual(q.hits[0].mult, 2); assert.strictEqual(q.ret, null);
  // gate
  const M = blank('ab_marketgate', [{ members: ['wyn', 'hedda'] }]), m = M.squads[0];
  m.col = 3; m.row = 4;
  assert.ok(!RPG.k24ArmyPowerTargets(D, M, m.id, 'emberVolley').includes('gate'));
});

test('self powers: Iron Wall halves, Field Kitchen heals up to full', () => {
  const A = blank('ab_causeway', [{ members: ['ewan', 'tansy', 'rook'] }, { members: ['ottilie'] }]), a = A.squads[0], b = A.squads[1];
  b.col = a.col; b.row = a.row + 1; b.troops -= 5; a.troops -= 20;
  const p = RPG.k24ArmyPreview(D, A, a.id, null, 'fieldKitchen');
  assert.deepStrictEqual(p.heal.map((h) => h.to - h.from).sort(), [5, 8]);
  RPG.k24ArmyCast(D, A, a.id, 'fieldKitchen');
  assert.strictEqual(b.troops, b.max);
  const W = blank('ab_mineroad', [{ members: ['ewan', 'dunstan'] }]), w = W.squads[0];
  RPG.k24ArmyCast(D, W, w.id, 'ironWall');
  assert.ok(w.wall);
});

test('plan = what the foe phase does', () => {
  const A = blank('ab_causeway', null);
  for (let i = 0; i < 4 && !A.over; i++) {
    const plan = RPG.k24ArmyPlan(D, A), ev = RPG.k24ArmyFoePhase(D, A);
    assert.deepStrictEqual(plan, ev);
  }
});

test('banner broken = win; kin in the squad = freed, not beaten; end pays gold and lights the banner', () => {
  const st = { seats: { rosamund: true }, gold: 10 }, A = RPG.k24ArmyStart(D, st, 'ab_gallowfield', [{ members: ['dunstan'] }, { members: ['ewan'] }]);
  const ban = H.get(A, 'banwick'), d = A.squads[0];
  d.col = ban.col - 1; d.row = ban.row; ban.troops = 1;
  RPG.k24ArmyAttack(D, A, d.id, 'banwick');
  assert.ok(ban.out && ban.freed);
  assert.strictEqual(A.over, null, 'Banwick is not the banner at Gallowcrag');
  const od = H.get(A, 'odrec'), e = A.squads[1]; e.col = od.col - 1; e.row = od.row; od.troops = 1;
  RPG.k24ArmyAttack(D, A, e.id, 'odrec');
  assert.strictEqual(A.over, 'win');
  const r = RPG.k24ArmyEnd(D, st);
  assert.strictEqual(r.result, 'win');
  assert.strictEqual(r.gold, 1500 + 375); assert.strictEqual(st.gold, 10 + 1875);
  assert.ok(st.flags.army_ab_gallowfield && st.flags.c9_lastcall && st.flags.freed_banwick);
});

test('lose: leaders hurt never lost, no reward, a hint after two losses', () => {
  const st = {};
  for (let n = 1; n <= 2; n++) {
    const A = RPG.k24ArmyStart(D, st, 'ab_causeway', [{ members: ['ewan', 'tansy'] }]);
    const s = A.squads[0], f = H.get(A, 'cf1'); s.col = f.col - 1; s.row = f.row; s.troops = 1;
    RPG.k24ArmyAttack(D, A, s.id, 'cf1');
    assert.strictEqual(A.over, 'lose');
    const r = RPG.k24ArmyEnd(D, st);
    assert.deepStrictEqual(r.hurt.sort(), ['ewan', 'tansy']);
    assert.strictEqual(r.gold, 0); assert.ok(!st.gold);
    assert.ok(st.armyHurt.ewan);
    if (n === 1) assert.strictEqual(r.hint, null); else assert.match(r.hint, /Ewan/);
  }
});

test('escort: the cart reaching the far edge wins; hold: lasting the turns wins', () => {
  const A = blank('ab_mineroad', null), c = A.squads.find((s) => s.cart);
  A.squads.filter((s) => s.side === 1).forEach((s) => { s.out = true; });
  let guard = 0;
  while (!A.over && guard++ < 20) { RPG.k24ArmyFoePhase(D, A); }
  assert.strictEqual(A.over, 'win'); assert.ok(c.col >= D.army.battles.ab_mineroad.cart.to);
  const S = blank('ab_siege', null);
  S.squads.filter((s) => s.side === 1).forEach((s) => { s.out = true; });
  while (!S.over) RPG.k24ArmyFoePhase(D, S);
  assert.strictEqual(S.over, 'win'); assert.strictEqual(S.turn, S.turns + 1);
  const K = blank('ab_siege', null), h = H.get(K, 'sk1');
  K.squads.filter((s) => s.side === 0).forEach((s) => { s.out = true; s.troops = 0; });
  K.over = null; h.col = 0; h.row = 0; RPG.k24ArmyCheck(D, K);
  assert.strictEqual(K.over, 'lose');
});

test('reserves march in; the Round Oak light frees bound squads with 24 seats', () => {
  const prep = D.army.battles.ab_gallowfield.prep.map((m) => ({ members: m }));
  const A = blank('ab_gallowfield', prep, { seats24: true });
  assert.ok(A.reserves.length >= 2);
  A.squads.filter((s) => s.side === 1 && !s.bound && !s.banner).forEach((s) => { s.out = true; });
  const all = [];
  while (A.turn < 6) all.push(...RPG.k24ArmyFoePhase(D, A));
  assert.ok(all.some((e) => e.kind === 'arrive'));
  assert.ok(all.some((e) => e.kind === 'freed'));
  assert.ok(A.squads.filter((s) => s.bound).every((s) => s.out && s.freed));
  const B = blank('ab_gallowfield', prep, { seats24: false });
  while (B.turn < 6 && !B.over) RPG.k24ArmyFoePhase(D, B);
  assert.ok(B.squads.filter((s) => s.bound).some((s) => !s.out));
});

test('casual bot: powers help on every battle (lean, 30 runs)', () => {
  const { table } = require('./logic-k24-army-bot.js');
  for (const b of Object.keys(D.army.battles)) {
    const o = { mistake: 0.2, look: 0.5, runs: 30 };
    const a = table(b, Object.assign({ powers: true }, o)), n = table(b, Object.assign({ powers: false }, o));
    assert.ok(a.wins > n.wins, b + ' ' + a.wins + ' vs ' + n.wins);
    assert.ok(a.wins >= 12, b + ' winnable with powers');
  }
});
