// Pip Swirl logic: board, drag, sets and cascades, damage maths (the README worked example), elements, Hearts,
// dials, skills and leaders, levels, drops by local date, building, Trials, the Moon Gate week, quests, the save.
// Run: node --test tests/logic-pipswirl.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const PS = require('../games/pipswirl/pipswirl.js');
const P = require('../games/pipswirl/ps-prog.js');
const Bot = require('../tools/pipswirl-bot.js');

// A battle with a hand-made board. rows: 5 strings of 6 kinds. Refills are Stone ('X' never matches), so no cascade
// unless a test asks for one.
function rig(place, team, rows, foes, o) {
  o = o || {};
  const st = PS.newBattle({ place, team: team.map((id) => (typeof id === 'string' ? { id, lv: 1 } : id)), seed: 5, rule: o.rule });
  if (rows) { st.b.c = rows.join('').split(''); st.b.f = st.b.c.map(() => 0); st.b.w = rows[0].length; st.b.h = rows.length; }
  if (foes) st.foes = foes.map(([id, hp, d]) => ({ id, k: PS.FOES[id].k, max: hp, hp, hit: 50, dial: d || 3, d: d || 3, trick: PS.FOES[id].trick, boss: !!PS.FOES[id].boss, strikes: 0 }));
  if (!o.refill) st.kinds = ['X'];
  return st;
}
const B = (rows) => ({ w: rows[0].length, h: rows.length, c: rows.join('').split(''), f: rows.join('').split('').map(() => 0) });

test('board: a new board never has a ready line, for every kind set, size and the maze hedges', () => {
  for (let s = 1; s <= 300; s++) {
    const o = { r: s };
    for (const [w, h, kinds, hedges] of [[6, 5, PS.KINDS, null], [6, 5, ['E', 'W', 'L', 'H'], null], [5, 4, PS.KINDS, null], [6, 5, PS.KINDS, [7, 10, 19, 22]]]) {
      const b = PS.fresh(w, h, kinds, o, hedges);
      assert.equal(PS.sets(b).length, 0, `seed ${s} ${w}x${h}`);
      assert.ok(b.c.every((k) => kinds.includes(k) || k === '#'));
      if (hedges) assert.deepEqual(b.c.map((k, i) => (k === '#' ? i : -1)).filter((i) => i >= 0), hedges);
    }
  }
  // a new battle and a Fresh Board skill: no lines either
  for (let s = 1; s <= 50; s++) {
    const st = PS.newBattle({ place: 's2', team: [{ id: 'glint' }], seed: s });
    assert.equal(PS.sets(st.b).length, 0);
    st.team[0].cd = 0; PS.useSkill(st, 0); assert.equal(PS.sets(st.b).length, 0, 'Fresh Board');
  }
});

test('sets: 3+ in a row or column; touching lines of one kind join (L of 5, T, plus); Stone and hedges never match', () => {
  assert.deepEqual(PS.sets(B(['EEEWLS', 'WLSMHW', 'LSMHWE', 'SMHWEL', 'MHWELS'])).map((s) => [s.k, s.n]), [['E', 3]]);
  // an L of 5: one set
  const L5 = PS.sets(B(['EEEWLS', 'EWLSMH', 'ELSMHW', 'SMHWEL', 'MHWELS']));
  assert.deepEqual(L5.map((s) => [s.k, s.n]), [['E', 5]]);
  // two Ember lines that do not touch: two sets
  assert.equal(PS.sets(B(['EEEWLS', 'WLSMHW', 'EEEHWS', 'SMHWEL', 'MHWELS'])).length, 2);
  // 4 in a row: one set of 4; 6 in a row: one set of 6
  assert.deepEqual(PS.sets(B(['EEEEWL', 'WLSMHW', 'LSMHWE', 'SMHWEL', 'MHWELS'])).map((s) => s.n), [4]);
  assert.deepEqual(PS.sets(B(['LLLLLL', 'WESMHW', 'ESMHWE', 'SMHWEL', 'MHWELS'])).map((s) => s.n), [6]);
  // Stone and hedge: no set
  assert.equal(PS.sets(B(['XXXWLS', '###SMH', 'LSMHWE', 'SMHWEL', 'MHWELS'])).length, 0);
  // sets pop top to bottom, then left to right
  const order = PS.sets(B(['WLSMHE', 'LSMHEW', 'HHHWEL', 'SMLLLS', 'MHWEMS']));
  assert.deepEqual(order.map((s) => s.k), ['H', 'L']);
});

test('drag: a path swaps the held orb with every orb it enters; 8 ways, 4 in the maze; bad paths are no turn', () => {
  const rows = ['WLSMHE', 'LSMHEW', 'SMHWEL', 'MHWELS', 'HWELSM'];
  const st = rig('s2', ['cinder'], rows, [['toad', 9999]]);
  assert.equal(PS.checkPath(st, [0, 7], 'timer'), 1, 'diagonal');
  assert.equal(PS.checkPath(st, [0, 2], 'timer'), -1, 'not next to it');
  assert.equal(PS.checkPath(st, [0], 'timer'), 0, 'no swap');
  assert.equal(PS.turn(st, [0], 'timer'), null, 'a pick up and drop is not a turn');
  assert.equal(st.turn, 0);
  // walk the orb W at 0 along the top row: each orb shifts one left
  const log = PS.turn(st, [0, 1, 2, 3], 'timer');
  assert.ok(log); assert.equal(st.turn, 1);
  assert.deepEqual(st.b.c.slice(0, 6), ['L', 'S', 'M', 'W', 'H', 'E']);
  // calm / tap: 20 steps, Sprout leads +5 (tier 1) / +8 (Lv 3); Still Air +8 once
  const c = rig('s2', ['cinder'], rows, [['toad', 9999]]);
  const long = [0]; for (let i = 0; i < 21; i++) long.push(long[long.length - 1] === 0 ? 1 : 0);
  assert.equal(PS.checkPath(c, long.slice(0, 21), 'calm'), 20);
  assert.equal(PS.checkPath(c, long, 'calm'), -1, '21 steps in Calm');
  assert.equal(PS.checkPath(c, long, 'timer'), 21, 'Timer: no step cap');
  assert.deepEqual(PS.limits(rig('s2', [{ id: 'sprout', lv: 1 }], rows)), { secs: 7, steps: 25 });
  assert.deepEqual(PS.limits(rig('s2', [{ id: 'sprout', lv: 3 }], rows)), { secs: 8, steps: 28 });
  const s2 = rig('s2', [{ id: 'sprout', lv: 1 }], rows); s2.team[0].cd = 0; PS.useSkill(s2, 0);
  assert.deepEqual(PS.limits(s2), { secs: 10, steps: 33 });
  // the maze: no diagonals, hedges cannot be entered
  const m = PS.newBattle({ place: 'maze', team: [{ id: 'cinder' }], seed: 3 });
  assert.equal(m.diag, false);
  assert.equal(PS.checkPath(m, [0, 7], 'timer'), -1, 'diagonal and hedge');
  assert.equal(PS.checkPath(m, [1, 7], 'timer'), -1, 'into a hedge');
  assert.equal(PS.checkPath(m, [0, 1], 'timer'), 1);
  assert.equal(PS.canPick(m, 7), false, 'a hedge cannot be picked up');
});

test('cascades: popped orbs fall, new ones drop in, drop lines count as combos', () => {
  const st = rig('s2', ['cinder'], ['WLSMHE', 'LSMHEW', 'EWEWLS', 'EELWSL', 'LSWEMH'], [['toad', 99999]], { refill: true });
  // make the drop deterministic: the new orbs are all Leaf
  st.kinds = ['L'];
  const log = PS.turn(st, [14, 20], 'timer');
  assert.ok(log.passes.length >= 2, 'a second pass from the drop');
  assert.equal(log.combos, log.sets.length);
  assert.ok(log.drop >= 1, 'drop sets counted');
  assert.equal(log.passes[0].sets[0].k, 'E');
  // with the real kinds, no set is left on the board after a turn
  const real = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }], seed: 8 });
  PS.turn(real, Bot.route(real, { K: 4, rand: Bot.rng(2) }), 'timer'); assert.equal(PS.sets(real.b).length, 0);
  // hedges: orbs above a hedge rest on it
  const b = B(['EWLSMH', 'LSMHEW', 'WE#ELS', 'EWWWMS', 'HMSLEW']);
  const res = PS.settle(b, { r: 1 }, null);
  assert.deepEqual(res.sets.map((s) => [s.k, s.n]), [['W', 3]]);
  assert.equal(b.c[14], '#', 'hedge stays');
  assert.equal(b.c[20], null, 'the cell under the hedge stays empty with no refill');
  assert.equal(b.c[19], 'E', 'column 1 fell: the E above came down');
});

test('damage: the README worked example (7 combos x2.5: Toad 900 -> 502, +100 HP)', () => {
  const st = rig('s2', ['dusk', 'cinder', 'ripple', 'sprout'], null, [['toad', 900]]);
  const H = (id) => st.team.find((h) => h.id === id);
  const toad = st.foes[0];
  assert.equal(PS.comboX(st, 7), 2.5); assert.equal(PS.comboX(st, 4), 1.75); assert.equal(PS.comboX(st, 1), 1); assert.equal(PS.comboX(st, 10), 3.25);
  const hits = { sprout: PS.hitOf(st, H('sprout'), toad, 1, 7), dusk: PS.hitOf(st, H('dusk'), toad, 2, 7), ripple: PS.hitOf(st, H('ripple'), toad, 1, 7), cinder: PS.hitOf(st, H('cinder'), toad, 1, 7) };
  assert.deepEqual(Object.values(hits).map(Math.round), [130, 160, 70, 38]);
  assert.equal(900 - Object.values(hits).map(Math.round).reduce((a, b) => a + b, 0), 502);
  assert.equal(PS.healOf(st, 1, 7), 100);
  // with 3 combos (x1.5) the same sets deal 239
  const three = ['sprout', 'dusk', 'ripple', 'cinder'].map((id) => Math.round(PS.hitOf(st, H(id), toad, id === 'dusk' ? 2 : 1, 3)));
  assert.equal(three.reduce((a, b) => a + b, 0), 239);
  // a set of 4 counts 4/3, of 5 hits every foe
  assert.equal(Math.round(PS.hitOf(st, H('cinder'), { k: 'E', trick: '' }, 4 / 3, 1)), 40);
});

test('a turn: heroes hit for their own sets, 5+ hits every foe, Hearts heal, the aim, Shell under 5 combos', () => {
  // one Ember line (3) from one swap; Cinder hits the aimed foe
  const rows = ['EWEWLS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'];
  let st = rig('s2', ['cinder', 'ripple'], rows, [['moth', 500], ['snail', 500]]);
  let log = PS.turn(st, [1, 8], 'timer');
  assert.equal(log.combos, 0, 'a swap with no line: a turn with no hit');
  assert.equal(log.hits.length, 0);
  st = rig('s2', ['cinder', 'ripple'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['moth', 500], ['snail', 500]]);
  PS.setAim(st, 1);
  log = PS.turn(st, [1, 0], 'timer'); // row 0 becomes W E E E L S
  assert.deepEqual(log.sets.map((s) => [s.k, s.n]), [['E', 3]]);
  assert.equal(log.combos, 1);
  assert.deepEqual(log.hits, [{ hero: 0, foe: 1, dmg: Math.round(30 * 2 * 0.5 * 1.3), wide: false }], 'Cinder leads x1.3; Ember beats Leaf x2; Shell x1/2 under 5 combos');
  // a set of 5 Ember: Cinder hits both foes
  st = rig('s2', ['cinder'], ['EEWEES', 'LSEHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['moth', 900], ['toad', 900]]);
  log = PS.turn(st, [2, 8], 'timer');
  assert.deepEqual(log.sets.map((s) => [s.k, s.n]), [['E', 5]]);
  assert.deepEqual(log.hits.map((h) => [h.foe, h.wide, h.dmg]), [[0, true, Math.round(30 * 5 / 3 * 1.3)], [1, true, Math.round(30 * 5 / 3 * 1.3 * 0.5)]]);
  // Hearts heal 40 x (size/3) x combo, never over the max
  st = rig('s2', ['cinder'], ['HWHHLS', 'LSMEMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['toad', 900]]);
  st.hp = 10;
  log = PS.turn(st, [1, 0], 'timer');
  assert.equal(log.heal, 40); assert.equal(st.hp, 50);
  st.hp = st.hpMax - 5; st.b.c = ['H', 'W', 'H', 'H', 'L', 'S'].concat(st.b.c.slice(6)); PS.turn(st, [1, 0], 'timer');
  assert.equal(st.hp, st.hpMax);
});

test('elements: Ember > Leaf > Wave > Ember (x2, x1/2), Sun and Moon beat each other, Heart heals only', () => {
  assert.equal(PS.elemX('E', 'L'), 2); assert.equal(PS.elemX('L', 'W'), 2); assert.equal(PS.elemX('W', 'E'), 2);
  assert.equal(PS.elemX('L', 'E'), 0.5); assert.equal(PS.elemX('W', 'L'), 0.5); assert.equal(PS.elemX('E', 'W'), 0.5);
  assert.equal(PS.elemX('S', 'M'), 2); assert.equal(PS.elemX('M', 'S'), 2);
  assert.equal(PS.elemX('E', 'E'), 1); assert.equal(PS.elemX('S', 'E'), 1); assert.equal(PS.elemX('E', 'S'), 1); assert.equal(PS.elemX('S', 'S'), 1);
  assert.ok(!PS.HEROES.cinder || Object.values(PS.HEROES).every((h) => h.k !== 'H'), 'no Heart hero');
});

test('dials: count down each turn, strike at 0 and start again; red at 1; Dusk leads +1 / +2; bosses hit harder each strike', () => {
  const rows = ['WLSMHE', 'LSMHEW', 'SMHWEL', 'MHWELS', 'HWELSM'];
  const st = rig('s2', ['cinder'], rows, [['toad', 99999, 2]]);
  const hp0 = st.hp;
  PS.turn(st, [0, 1], 'timer'); assert.equal(st.foes[0].d, 1); assert.equal(st.hp, hp0);
  const log = PS.turn(st, [1, 0], 'timer');
  assert.equal(log.strikes.length, 1); assert.equal(st.hp, hp0 - 50); assert.equal(st.foes[0].d, 2, 'the dial starts again');
  // Dusk leads: each wave the foes wait 1 more (Lv 3: 2)
  const d1 = PS.newBattle({ place: 's2', team: [{ id: 'dusk', lv: 1 }], seed: 2 }), d3 = PS.newBattle({ place: 's2', team: [{ id: 'dusk', lv: 3 }], seed: 2 }), d0 = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }], seed: 2 });
  assert.equal(d1.foes[0].d, d0.foes[0].d + 1); assert.equal(d3.foes[0].d, d0.foes[0].d + 2);
  // a boss hits 15% harder each strike
  const b = rig('s8', ['cinder'], rows, [['gloom', 99999, 1]]);
  b.hpMax = b.hp = 99999;
  PS.turn(b, [0, 1], 'timer'); const h1 = b.foes[0].hit; assert.equal(h1, Math.round(50 * PS.FURY));
  // Glare: 3 orbs turn to Stone for one drag, then turn back
  const g = rig('s5', ['cinder'], rows, [['wasp', 99999, 1]]);
  let lg = PS.turn(g, [0, 1], 'timer'); assert.equal(lg.stone.length, 3); assert.equal(g.b.c.filter((k) => k === 'X').length, 3);
  g.kinds = ['E', 'W', 'L', 'S', 'M', 'H']; g.foes[0].d = 5;
  lg = PS.turn(g, [1, 0], 'timer'); assert.equal(g.b.c.filter((k) => k === 'X').length, 0, 'Stone turns back after the drag');
  // Mend heals another foe 15%; Fog hides 6 orbs on every 2nd strike, the hidden orb cannot be picked up
  const m = rig('s7', ['cinder'], rows, [['bat', 1000, 1], ['toad', 1000, 9]]);
  m.foes[1].hp = 500; PS.turn(m, [0, 1], 'timer'); assert.equal(m.foes[1].hp, 650);
  const f = rig('s8', ['cinder'], rows, [['gloom', 99999, 1]]); f.hpMax = f.hp = 99999;
  PS.turn(f, [0, 1], 'timer'); assert.equal(f.b.f.filter(Boolean).length, 0);
  lg = PS.turn(f, [1, 0], 'timer'); assert.equal(lg.fog.length, 6); const hid = f.b.f.indexOf(1);
  assert.equal(PS.canPick(f, hid), false);
  // a loss at 0 HP
  const l = rig('s2', ['cinder'], rows, [['toad', 99999, 1]]); l.hp = 10; PS.turn(l, [0, 1], 'timer'); assert.equal(l.over, 'lost');
});

test('skills: each changes the board, the time, the dials or HP; ready at 0, then counts again; blasts hit', () => {
  const rows = ['HWHMLS', 'LSMEMW', 'WLSMHE', 'SMHWEL', 'MHWELS'];
  const mk = (id, foes) => { const st = rig('s2', [id], rows, foes || [['toad', 5000], ['moth', 5000]]); st.team[0].cd = 0; return st; };
  let st = mk('cinder'); assert.equal(PS.useSkill(st, 0).ok, true); assert.equal(st.b.c.filter((k) => k === 'H').length, 0); assert.equal(st.team[0].cd, 6);
  assert.equal(PS.useSkill(st, 0).ok, false, 'not ready');
  st = mk('coalby'); PS.useSkill(st, 0); assert.deepEqual(st.b.c.slice(0, 6), ['E', 'E', 'E', 'E', 'E', 'E']);
  st = mk('ripple'); PS.useSkill(st, 0); assert.deepEqual(st.b.c.slice(24), ['W', 'W', 'W', 'W', 'W', 'W']);
  st = mk('tansy'); PS.useSkill(st, 0); assert.ok([0, 6, 12, 18, 24].every((i) => st.b.c[i] === 'L'));
  st = mk('misty'); const w0 = st.b.c.filter((k) => k === 'W').length; PS.useSkill(st, 0); assert.equal(st.b.c.filter((k) => k === 'W').length, w0 + 6);
  st = mk('goldie'); PS.useSkill(st, 0); assert.equal(st.b.c.filter((k) => k === 'M').length, 0);
  st = mk('sable'); const h0 = st.b.c.filter((k) => k === 'H').length, m0 = st.b.c.filter((k) => k === 'M').length; PS.useSkill(st, 0);
  assert.equal(st.b.c.filter((k) => k === 'H').length, m0); assert.equal(st.b.c.filter((k) => k === 'M').length, h0);
  st = mk('brine'); st.b.c[0] = 'X'; st.b.f[5] = 1; PS.useSkill(st, 0); assert.equal(st.b.c[0], 'W'); assert.equal(st.b.c[5], 'W'); assert.equal(st.b.f[5], 0);
  st = mk('dusk'); const dd = st.foes.map((f) => f.d); PS.useSkill(st, 0); assert.deepEqual(st.foes.map((f) => f.d), dd.map((d) => d + 1));
  st = mk('moss'); st.hp = 10; PS.useSkill(st, 0); assert.equal(st.hp, 10 + Math.round(st.hpMax * 0.3));
  st = mk('lumen'); PS.useSkill(st, 0); assert.equal(st.spark, 1);
  st = mk('flint'); PS.setAim(st, 0); PS.useSkill(st, 0); assert.equal(st.foes[0].hp, 5000 - Math.round(33 * 6 * 0.5 * 1.2), 'Flint leads x1.2 (Ember), Ember on Wave x1/2, the aimed Toad');
  st = mk('flint'); PS.useSkill(st, 0); assert.equal(st.foes[0].hp, 5000); assert.equal(st.foes[1].hp, 5000 - Math.round(33 * 6 * 1.2), 'no tap: the blast picks the foe it hurts most (Moth, not the Toad)');
  st = mk('hollow'); PS.useSkill(st, 0); assert.ok(st.foes.every((f) => f.hp === 5000 - Math.round(30 * 5)), 'Moon blast on every foe');
  // a blast that beats the wave brings the next one
  st = mk('hollow', [['toad', 10]]); const r = PS.useSkill(st, 0); assert.equal(r.wave, 'next'); assert.equal(st.wave, 1);
  // counts go down 1 a turn, carry between waves
  st = rig('s2', ['cinder'], rows, [['toad', 99999]]); const c0 = st.team[0].cd; PS.turn(st, [0, 1], 'timer'); assert.equal(st.team[0].cd, c0 - 1);
});

test('leaders: each lead changes only its rule; Two Leaders makes slots 1 and 2 lead', () => {
  const foe = { k: 'E', trick: '', boss: false }, boss = { k: 'E', trick: '', boss: true };
  const st = (team, rule) => PS.newBattle({ place: rule ? 'gate' : 's2', team: team.map((id) => ({ id, lv: 1 })), seed: 1, rule });
  const x = (s, hi, f, n) => PS.hitOf(s, s.team[hi], f || foe, 1, n || 1);
  let s = st(['misty', 'ripple', 'cinder']); assert.equal(x(s, 1), 28 * 2 * 1.3); // Ripple: Wave on Ember x2, Misty leads Wave x1.3
  assert.equal(Math.round(x(s, 2) * 100), Math.round(30 * 100));
  s = st(['coalby', 'cinder']); assert.equal(x(s, 1, foe, 5), 30 * 2); assert.equal(x(s, 1, foe, 6), 30 * 2.25 * 1.3);
  s = st(['hollow', 'cinder']); assert.equal(x(s, 1, boss), 30 * 1.25); assert.equal(x(s, 1, foe), 30);
  s = st(['lumen', 'cinder']); assert.equal(PS.comboX(s, 4), 1 + 0.3 * 3);
  s = st(['brine', 'cinder']); assert.equal(s.hpMax, 140 + 120);
  s = st(['moss', 'cinder']); assert.equal(s.hpMax, Math.round(270 * 1.15));
  s = st(['ripple', 'cinder']); assert.equal(s.hpMax, Math.round(240 * 1.1)); assert.equal(PS.healOf(s, 1, 1), 60);
  s = st(['glint', 'dusk', 'cinder']); assert.equal(x(s, 1), 32 * 1.2); assert.equal(x(s, 2), 30);
  s = st(['flint', 'sprout', 'ripple']); assert.equal(x(s, 1, { k: 'W', trick: '' }), 26 * 2 * 1.2); assert.equal(x(s, 2, { k: 'W', trick: '' }), 28);
  // Two Leaders (Moon Gate week): Cinder and Misty both lead
  s = st(['cinder', 'misty', 'ripple'], 'two'); assert.equal(s.leads.length, 2); assert.equal(x(s, 2), 28 * 2 * 1.3);
  s = st(['cinder', 'misty', 'ripple'], 'stone'); assert.equal(s.leads.length, 1);
});

test('levels: only skill turns (-1 a level, never below 2) and the leader tier change; attack and HP never grow', () => {
  for (const id of PS.ORDER) {
    const h = PS.HEROES[id];
    assert.equal(PS.actTurns(id, 1), h.act[1]); assert.equal(PS.actTurns(id, 2), Math.max(2, h.act[1] - 1)); assert.equal(PS.actTurns(id, 3), Math.max(2, h.act[1] - 2));
    assert.equal(PS.leadV(id, 1), h.lead[1]); assert.equal(PS.leadV(id, 2), h.lead[1]); assert.equal(PS.leadV(id, 3), h.lead[2]);
    const [a, c] = [1, 3].map((lv) => PS.teamOf([{ id, lv }])[0]);
    assert.equal(a.atk, c.atk); assert.equal(a.hp, c.hp);
  }
  assert.equal(Object.keys(PS.HEROES).length, 15);
  for (const k of ['E', 'W', 'L', 'S', 'M']) assert.equal(PS.ORDER.filter((id) => PS.HEROES[id].k === k).length, 3, k);
  // no leader above x1.5 on all hits; only Goldie (sets of 5+) goes higher
  for (const id of PS.ORDER) { const L = PS.HEROES[id].lead; if (['elem', 'combo6', 'pairEL', 'pairSM', 'boss'].includes(L[0])) assert.ok(L[2] <= 1.5, id); }
});

test('drops by local date: first clear, new stars, first win today, +1 repeats, 8+ combo bonus; a loss gives nothing', () => {
  const p = P.fresh();
  let o = P.win(p, 's1', { stars: 2, combo8: true, best: 8 }, '2026-12-24');
  assert.equal(o.first, true); assert.deepEqual(o.heroes, ['glint']);
  assert.equal(p.sh.L, 20 + 2 * 2 + 6 + 2, 'first clear 20, 2 new stars +4, today 6, 8+ combo +2');
  assert.ok(p.first.includes('s1')); assert.equal(p.stars.s1, 2); assert.equal(p.best.s1, 8);
  o = P.win(p, 's1', { stars: 3, combo8: true }, '2026-12-24');
  assert.equal(p.sh.L, 32 + 2 + 1, 'a new star +2, a repeat +1, no combo bonus on a repeat');
  o = P.win(p, 's1', { stars: 1 }, '2026-12-24'); assert.equal(p.sh.L, 36);
  // a new local date: the full drop again
  o = P.win(p, 's1', { stars: 1 }, '2026-12-25'); assert.equal(o.daily, true); assert.equal(p.sh.L, 42); assert.deepEqual(p.today, ['s1']);
  // preview for the map
  assert.deepEqual(P.preview(p, 's1', '2026-12-25'), { kind: 'repeat', n: 1, sh: 'L' });
  assert.equal(P.preview(p, 's1', '2026-12-26').kind, 'today');
  assert.equal(P.preview(p, 's2', '2026-12-26').kind, 'first');
  // Mill gives a Crest, Brook opens the Leaf Trial plot and Dusk
  o = P.win(p, 's2', { stars: 1 }, '2026-12-26'); assert.deepEqual(o.heroes, ['dusk']); assert.ok(o.opens.includes('trialL') && o.opens.includes('s3'));
  o = P.win(p, 's3', { stars: 1 }, '2026-12-26'); assert.equal(o.cr, 1); assert.equal(p.cr, 1);
  // stages open one by one
  assert.equal(P.stageOpen(p, 3), true); assert.equal(P.stageOpen(p, 4), false);
  // today() is the device's local date
  assert.equal(P.today(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  // a place's daily pick
  const q = P.fresh(); q.built.push('gate'); q.pick = 'W'; o = P.win(q, 'gate', { stars: 1, combo8: true }, '2026-12-24');
  assert.equal(q.sh.W, 12); assert.equal(q.cr, 2, 'the week\u2019s first win: 2 Crests');
  o = P.win(q, 'gate', { stars: 1 }, '2026-12-25'); assert.equal(q.cr, 2, 'same week: no more Crests');
  o = P.win(q, 'gate', { stars: 1 }, '2026-12-28'); assert.equal(q.cr, 4, 'a new week (Monday)');
});

test('build, recruit and level costs; plots open with first clears', () => {
  const p = P.fresh();
  assert.equal(P.canBuild(p, 'trialL'), false, 'no plot yet');
  p.first.push('s2'); assert.equal(P.plotOpen(p, 'trialL'), true); assert.equal(P.canBuild(p, 'trialL'), false, '0 Leaf');
  p.sh.L = 24; assert.equal(P.canBuild(p, 'trialL'), false); p.sh.L = 25; assert.equal(P.build(p, 'trialL'), true); assert.equal(p.sh.L, 0);
  assert.equal(P.build(p, 'trialL'), false, 'built once');
  assert.equal(P.isOpen(p, 'trialL'), true);
  const total = PS.PLACES.reduce((a, pl) => a + Object.values(pl.cost).reduce((x, y) => x + y, 0), 0); assert.equal(total, 350, "8 places 310 + Long Climb 40");
  assert.deepEqual(PS.place('board').cost, { L: 15, W: 15 }); assert.deepEqual(PS.place('rush').cost, { E: 30, G: 30 }); assert.deepEqual(PS.place('gate').cost, { E: 20, W: 20, L: 20, G: 20 });
  // recruit only Coalby and Misty, 40 each
  assert.equal(P.recruitCost('hollow'), null); assert.deepEqual(P.recruitCost('coalby'), { E: 40 });
  p.sh.E = 39; assert.equal(P.recruit(p, 'coalby'), false); p.sh.E = 40; assert.equal(P.recruit(p, 'coalby'), true); assert.equal(p.heroes.coalby, 1); assert.equal(p.sh.E, 0);
  // levels: Lv 2 10 shards, Lv 3 20 + 1 Crest; Sun and Moon use Glow
  p.heroes.glint = 1; p.sh.G = 30; p.cr = 0;
  assert.deepEqual(P.lvCost(p, 'glint'), { sh: 'G', n: 10, cr: 0, ok: true }); assert.equal(P.levelUp(p, 'glint'), true);
  assert.equal(P.levelUp(p, 'glint'), false, 'no Crest'); p.cr = 1; assert.equal(P.levelUp(p, 'glint'), true); assert.equal(p.heroes.glint, 3); assert.equal(p.sh.G, 0);
  assert.equal(P.lvCost(p, 'glint'), null);
});

test('Trials take one element only; no Heart orbs; that element heals', () => {
  const p = P.fresh(); p.heroes.moss = 1; p.heroes.glint = 1; p.team = ['cinder', 'sprout', 'glint', 'ripple'];
  assert.deepEqual(P.teamFor(p, 'trialL').map((h) => h.id), ['sprout', 'moss']);
  assert.deepEqual(P.teamFor(p, 'trialG').map((h) => h.id), ['glint']);
  assert.deepEqual(P.teamFor(p, 'trialE').map((h) => h.id), ['cinder']);
  assert.deepEqual(P.teamFor(p, 's1').map((h) => h.id), ['cinder', 'sprout', 'glint', 'ripple']);
  const st = PS.newBattle({ place: 'trialL', team: [{ id: 'cinder' }, { id: 'sprout' }], seed: 4 });
  assert.deepEqual(st.team.map((h) => h.id), ['sprout'], 'the engine drops other elements too');
  assert.ok(!st.b.c.includes('H') && !st.kinds.includes('H'));
  assert.deepEqual(st.heal, ['L']);
  assert.throws(() => PS.newBattle({ place: 'trialW', team: [{ id: 'cinder' }], seed: 1 }));
  // a Leaf set heals in the Leaf Trial
  const t = rig('trialL', ['sprout'], ['LWLLES', 'WSMEMW', 'ESWMSE', 'SMEWEL', 'MEWELS'], [['toad', 9999]]);
  t.hp = 10; const log = PS.turn(t, [1, 0], 'timer'); assert.equal(log.heal, 40);
});

test('Moon Gate: the rule changes each Monday (local date), the 6 rules in turn; each rule works', () => {
  assert.equal(P.week('2026-12-24'), '2026-W52'); assert.equal(P.week('2026-12-28'), '2026-W53'); assert.equal(P.week('2027-01-04'), '2027-W01'); assert.equal(P.week('2027-01-03'), '2026-W53');
  const ids = [];
  for (let d = 0; d < 7 * 7; d++) { const t = new Date(Date.UTC(2026, 11, 21 + d)).toISOString().slice(0, 10); ids.push(P.weekRule(t).id); }
  for (let w = 0; w < 7; w++) assert.equal(new Set(ids.slice(w * 7, w * 7 + 7)).size, 1, 'one rule Monday to Sunday');
  const weeks = []; for (let w = 0; w < 7; w++) weeks.push(ids[w * 7]);
  assert.deepEqual(weeks.slice(0, 6).sort(), PS.RULES.map((r) => r.id).sort(), 'all 6 in 6 weeks'); assert.equal(weeks[6], weeks[0]);
  assert.equal(new Date(Date.UTC(2026, 11, 21)).getUTCDay(), 1, '2026-12-21 is a Monday');
  const g = (rule) => PS.newBattle({ place: 'gate', team: [{ id: 'cinder' }, { id: 'ripple' }], seed: 3, rule });
  assert.equal(g('small').w, 5); assert.equal(g('small').b.c.length, 20);
  assert.equal(g('mirror').foes[0].k, 'W', 'Ember Moth becomes Wave');
  assert.equal(g('big').foes[0].max, Math.round(g('stone').foes[0].max * 0.25));
  // Big Sets: a set of 3 does not count
  const st = rig('gate', ['cinder'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['toad', 900]], { rule: 'big' });
  assert.equal(PS.turn(st, [1, 0], 'timer').combos, 0);
  // Stone Rain: each strike, 3 Stone
  const sr = rig('gate', ['cinder'], ['WLSMHE', 'LSMHEW', 'SMHWEL', 'MHWELS', 'HWELSM'], [['toad', 9999, 1]], { rule: 'stone' });
  assert.equal(PS.turn(sr, [0, 1], 'timer').stone.length, 3);
});

test('quests: 18 in 3 packs, each beaten by the bot on its own board; rewards, packs, Lumen; quest of the day', () => {
  assert.equal(PS.QUESTS.length, 18); assert.deepEqual([0, 1, 2].map((k) => PS.QUESTS.filter((q) => q.pack === k).length), [6, 6, 6]);
  for (const q of PS.QUESTS) {
    const path = Bot.solveQuest(q, { max: 3000 });
    assert.ok(path, q.id + ' solvable');
    const st = PS.newQuest(q); assert.equal(PS.sets(st.b).length, 0);
    const r = PS.questTurn(st, q, path, 'calm'); assert.equal(r.ok, true, q.id);
    if (q.steps) assert.ok(path.length - 1 <= q.steps);
    // the same board every time
    assert.deepEqual(PS.newQuest(q).b.c, PS.newQuest(q).b.c);
    // a drag with no set fails the goal
    const s2 = PS.newQuest(q); PS.questReset(s2); assert.deepEqual(s2.b.c, st.b0.c);
  }
  // goal checks
  const q = PS.quest('b3'), st = PS.newQuest(q); st.b = B(['EEWELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS']); st.b0 = JSON.parse(JSON.stringify(st.b));
  assert.equal(PS.questTurn(st, q, [3, 2], 'calm').ok, false, 'an Ember set fails "no Ember set"');
  // rewards
  const p = P.fresh();
  let o = P.questWin(p, PS.quest('a1'), '2026-12-24'); assert.equal(p.sh.L, 4); o = P.questWin(p, PS.quest('a1'), '2026-12-24'); assert.equal(p.sh.L, 4, 'once');
  for (const qq of PS.QUESTS.filter((x) => x.pack === 0)) P.questWin(p, qq, '2026-12-24');
  assert.equal(p.cr, 1, 'a finished pack: 1 Crest');
  for (const qq of PS.QUESTS) o = P.questWin(p, qq, '2026-12-24');
  assert.equal(p.cr, 3); assert.equal(p.heroes.lumen, 1);
  const d = PS.dailyQuest('2026-12-24'); o = P.questWin(p, d, '2026-12-24'); assert.equal(o.daily, true);
  o = P.questWin(p, d, '2026-12-24'); assert.equal(o.daily, false, 'once a day');
  o = P.questWin(p, PS.dailyQuest('2026-12-25'), '2026-12-25'); assert.equal(o.daily, true);
  assert.deepEqual(PS.dailyQuest('2026-12-24').seed, PS.dailyQuest('2026-12-24').seed); assert.notEqual(PS.dailyQuest('2026-12-24').seed, PS.dailyQuest('2026-12-25').seed);
});

test('quest of the day: the bot can beat it on 60 dates in a row', () => {
  for (let i = 0; i < 60; i++) {
    const date = new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10);
    assert.ok(Bot.solveQuest(PS.dailyQuest(date), { max: 3000 }), date);
  }
});

test('save: versioned, migrates and cleans; a bad fight is dropped, never a crash', () => {
  let s = P.load(null); assert.equal(s.v, 1); assert.deepEqual(Object.keys(s.prog.heroes), PS.START); assert.deepEqual(s.prog.team, PS.START); assert.equal(s.mode, 'timer');
  s = P.load({ v: 1 }); assert.deepEqual(s.prog.team, PS.START, 'a save without prog gets the start');
  s = P.load({ v: 99, prog: { sh: { E: 5 } } }); assert.equal(s.prog.sh.E, 0, 'a newer version than this game: start again');
  s = P.load({ v: 1, mode: 'calm', prog: { sh: { E: 5, W: -3, L: 'x', G: 1e12 }, cr: 2.7, heroes: { cinder: 2, ripple: 9, nobody: 3, glint: 1 }, team: ['glint', 'cinder'],
    first: ['s1', 's1', 'zz'], stars: { s1: 7, s9: 2 }, built: ['trialL', 's1', 'xx'], quests: ['a1', 'zz', 'a1'], day: '2026-12-24', today: ['s1', 'qday', 'nope'], pick: 'Q' } });
  const p = s.prog;
  assert.deepEqual(p.sh, { E: 5, W: 0, L: 0, G: 1e6 }); assert.equal(p.cr, 2);
  assert.deepEqual(p.heroes,  { cinder: 2, ripple: 4, glint: 1, sprout: 1 }); assert.deepEqual(p.team, ['glint', 'cinder']); // Lv 9 clamps to 4, the Bloom level (v1.192.0)
  assert.deepEqual(p.first, ['s1']); assert.deepEqual(p.stars, { s1: 3 }); assert.deepEqual(p.built, ['trialL']); assert.deepEqual(p.quests, ['a1']);
  assert.deepEqual(p.today, ['s1', 'qday']); assert.equal(p.pick, 'E'); assert.equal(s.mode, 'calm');
  assert.deepEqual(P.load({ v: 1, prog: { team: ['hollow', 'cinder'] } }).prog.team, PS.START, 'a hero not owned: the start team');
  // a saved fight survives JSON and plays on the same
  const st = PS.newBattle({ place: 's3', team: [{ id: 'cinder' }, { id: 'ripple' }], seed: 77 });
  const copy = JSON.parse(JSON.stringify(st)); assert.ok(PS.valid(copy));
  const path = Bot.route(st, { K: 3, rand: Bot.rng(1) });
  PS.turn(st, path, 'timer'); PS.turn(copy, path, 'timer'); assert.deepEqual(copy, st);
  s = P.load({ v: 1, run: copy }); assert.ok(s.run);
  s = P.load({ v: 1, run: { v: 1, place: 'nowhere' } }); assert.equal(s.run, null);
  s = P.load({ v: 1, run: Object.assign({}, copy, { team: [{ id: 'ghost' }] }) }); assert.equal(s.run, null);
  s = P.load('garbage'); assert.equal(s.v, 1);
});

test('human-like player: on a random board a casual drag makes 2-3 combos, a good one 3-4 (the tuning assumption)', () => {
  for (const [prof, lo, hi] of [['casual', 2, 3.2], ['good', 3, 4.2]]) {
    let c = 0;
    for (let i = 0; i < 200; i++) {
      const st = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }, { id: 'ripple' }, { id: 'sprout' }], seed: 500 + i });
      c += PS.turn(st, Bot.humanRoute(st, prof, Bot.rng(i + 1), null), 'calm').combos;
    }
    assert.ok(c / 200 >= lo && c / 200 <= hi, prof + ' ' + c / 200);
  }
});

test('balance: a casual player with the start team clears stage 1 95%+, stages 2-3 85%+ (100 seeds); Sun Peak needs more', () => {
  const T4 = ['cinder', 'ripple', 'sprout', 'glint'];
  const rate = (place, team, prof, n, lv) => { let w = 0; for (let i = 0; i < n; i++) { const st = PS.newBattle({ place, team: team.map((id) => ({ id, lv: lv || 1 })), seed: 9000 + i * 17 }); w += Bot.playHuman(st, prof, i + 1).won; } return 100 * w / n; };
  assert.ok(rate('s1', ['cinder', 'ripple', 'sprout'], 'casual', 100) >= 95, 's1');
  for (const s of ['s2', 's3']) { const r = rate(s, T4, 'casual', 100); assert.ok(r >= 85, s + ' ' + r); }
  const peak = rate('s8', T4, 'casual', 60);
  assert.ok(peak <= 15, 'Sun Peak, casual start team ' + peak);
  const good = rate('s8', T4, 'good', 60);
  assert.ok(good >= 40, 'Sun Peak, good player ' + good);
});

test('help: Weak to lists the elements that beat a place\'s foes; a loss gives one tip', () => {
  assert.deepEqual(PS.weakTo('s2'), ['L', 'W']); // Toads (Wave) are most of the HP, then the Moth (Ember)
  assert.deepEqual(PS.weakTo('s7').slice(0, 1), ['S']);
  const st = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }, { id: 'ripple' }], seed: 1 });
  st.turn = 5; st.cs = 10; assert.equal(PS.tip(st).id, 'combo');
  st.cs = 20; const t = PS.tip(st); assert.equal(t.id, 'elem'); assert.match(t.says, /Leaf beats Wave/);
  st.team.unshift(PS.teamOf([{ id: 'sprout' }])[0]); assert.equal(PS.tip(st).id, 'heart');
  const real = PS.newBattle({ place: 's1', team: [{ id: 'cinder' }], seed: 3 });
  const log = PS.turn(real, Bot.route(real, { K: 2, rand: Bot.rng(1) }), 'calm'); assert.equal(real.cs, log.combos, 'a turn adds its combos to st.cs');
});

test('levels: Lv 1 / 2 / 3 side by side for every hero; skill turns go down, the leader tier goes up at Lv 3', () => {
  assert.deepEqual(PS.levels('cinder').map((x) => [x.lv, x.turns, x.v, x.tier]), [[1, 6, 1.3, 1], [2, 5, 1.3, 1], [3, 4, 1.5, 2]]);
  assert.deepEqual(PS.levels('sprout').map((x) => x.lead), ['Every drag +2 s (Calm, Tap: +5 steps)', 'Every drag +2 s (Calm, Tap: +5 steps)', 'Every drag +3 s (Calm, Tap: +8 steps)']);
  for (const id of PS.ORDER) {
    const L = PS.levels(id);
    assert.equal(L.length, 3);
    assert.ok(L[0].turns > L[1].turns && L[1].turns > L[2].turns, id + ' turns');
    assert.equal(L[0].lead, L[1].lead, id + ' Lv 2 keeps the leader'); assert.notEqual(L[1].lead, L[2].lead, id + ' Lv 3 raises it');
    L.forEach((x) => { assert.equal(x.turns, PS.actTurns(id, x.lv)); assert.equal(x.lead, PS.leadText(id, x.lv)); });
    // a fight uses the same numbers
    for (const lv of [1, 2, 3]) {
      const st = PS.newBattle({ place: 's3', team: [{ id, lv }], seed: 3, ts: [] });
      assert.equal(st.team[0].max, L[lv - 1].turns); assert.equal(st.leads[0].v, L[lv - 1].v);
    }
  }
  // the next level's cost: Lv 2 = 10 of the hero's shard, Lv 3 = 20 + 1 Crest
  const p = P.fresh(); p.heroes.glint = 1; p.sh.G = 25; p.cr = 1;
  assert.deepEqual(P.lvCost(p, 'glint'), { sh: 'G', n: 10, cr: 0, ok: true });
  P.levelUp(p, 'glint'); assert.deepEqual(P.lvCost(p, 'glint'), { sh: 'G', n: 20, cr: 1, ok: false });
  p.sh.G = 20; P.levelUp(p, 'glint'); assert.equal(p.heroes.glint, 3); assert.equal(P.lvCost(p, 'glint'), null);
});

test('team skills: 6-10 of them, each reachable, small, and at most 2 on, in list order', () => {
  assert.ok(PS.TEAM_SKILLS.length >= 6 && PS.TEAM_SKILLS.length <= 10);
  assert.equal(PS.TS_MAX, 2);
  assert.equal(new Set(PS.TEAM_SKILLS.map((s) => s.id)).size, PS.TEAM_SKILLS.length);
  const T = (ids) => PS.teamSkillsOf(ids);
  assert.deepEqual(T(['cinder', 'ripple', 'sprout', 'glint']), ['rainbow', 'steam'], 'the start team + Glint');
  assert.deepEqual(T(['cinder', 'ripple']), ['steam']);
  assert.deepEqual(T(['ripple', 'sprout']), ['bloom']);
  assert.deepEqual(T(['cinder', 'sprout']), ['wildfire']);
  assert.deepEqual(T(['glint', 'dusk']), ['twilight']);
  assert.deepEqual(T(['cinder', 'coalby']), ['hearth']);
  assert.deepEqual(T(['ripple', 'brine', 'misty']), ['tide', 'pack']);
  assert.deepEqual(T(['sprout', 'tansy', 'moss']), ['grove', 'pack', 'hides'], '+ the Hardy kin bond (v1.191.0), on top of the cap');
  assert.deepEqual(T(['cinder', 'coalby', 'ripple', 'brine']), ['hearth', 'tide', 'coats'], 'cap: Steam is the 3rd and stays off; 3 Fur: Warm Coats');
  assert.deepEqual(T(['cinder']), []); assert.deepEqual(T(['cinder', 'flint']), []); assert.deepEqual(T([]), []);
  // every team skill can be turned on by some team of real heroes (all teams of up to 4)
  const seen = new Set(), ids = PS.ORDER;
  for (let a = 0; a < ids.length; a++) for (let b = a; b < ids.length; b++) for (let c = b; c < ids.length; c++) for (let d = c; d < ids.length; d++)
    PS.teamSkillsOf([...new Set([ids[a], ids[b], ids[c], ids[d]])]).forEach((x) => seen.add(x));
  assert.equal(seen.size, PS.TEAM_SKILLS.length + PS.Kin.BONDS.length);
  // small: no multiplier past 10%, at most 1 s, 2 steps, 1 combo, 1 turn
  PS.TEAM_SKILLS.forEach((s) => {
    const f = s.fx;
    if (f.heal) assert.ok(f.heal <= 1.1); if (f.packX) assert.ok(f.packX <= 1.1); if (f.hp) assert.ok(f.hp <= 1.1); if (f.guard) assert.ok(f.guard >= 0.9);
    if (f.secs) assert.ok(f.secs <= 1 && f.steps <= 2); if (f.combo5) assert.equal(f.combo5, 1); if (f.shell) assert.equal(f.shell, 1);
    if (f.kinds4) assert.ok(f.kinds4 <= 1.1);
    assert.ok(PS.needText(s).length > 0 && s.says.length > 0);
  });
  assert.equal(PS.needText(PS.teamSkill('steam')), 'Ember + Wave'); assert.equal(PS.needText(PS.teamSkill('hearth')), 'Cinder + Coalby');
  // a fight turns them on from its team (a Trial: only the heroes that may fight there)
  assert.deepEqual(PS.newBattle({ place: 's3', team: [{ id: 'cinder' }, { id: 'ripple' }], seed: 1 }).ts, ['steam']);
  assert.deepEqual(PS.newBattle({ place: 'trialL', team: [{ id: 'cinder' }, { id: 'sprout' }], seed: 1 }).ts, [], 'Cinder cannot fight in the Leaf Trial');
  assert.deepEqual(PS.newBattle({ place: 's3', team: [{ id: 'cinder' }, { id: 'ripple' }], seed: 1, ts: [] }).ts, [], 'off for the sims');
});

test('team skills: each effect, and its cap', () => {
  const nb = (team, ts) => PS.newBattle({ place: 's3', team: team.map((id) => ({ id, lv: 1 })), seed: 4, ts });
  // Steam: +1 s, +2 steps
  assert.deepEqual(PS.limits(nb(['cinder', 'ripple'])), { secs: 6, steps: 22 });
  assert.deepEqual(PS.limits(nb(['cinder', 'ripple'], [])), { secs: 5, steps: 20 });
  // Hearth: team HP x1.05 (Cinder 120 + Coalby 130); skill counts do not change
  const h = nb(['cinder', 'coalby']); assert.equal(h.hpMax, Math.round(250 * 1.05)); assert.equal(nb(['cinder', 'coalby'], []).hpMax, 250);
  assert.deepEqual(h.team.map((t) => [t.cd, t.max]), [[6, 6], [7, 7]]);
  // Deep Roots: a Shell foe takes full damage from 4 combos (not 5)
  const dr = nb(['sprout', 'moss']), dr0 = nb(['sprout', 'moss'], []), shell = { k: 'L', trick: 'shell' };
  assert.equal(PS.hitOf(dr, dr.team[0], shell, 1, 4), PS.hitOf(dr0, dr0.team[0], shell, 1, 4) * 2);
  assert.equal(PS.hitOf(dr, dr.team[0], shell, 1, 3), PS.hitOf(dr0, dr0.team[0], shell, 1, 3));
  // Rain Garden: Heart heals x1.1
  const g = nb(['ripple', 'sprout']); assert.ok(Math.abs(PS.healOf(g, 1, 1) - PS.healOf(nb(['ripple', 'sprout'], []), 1, 1) * 1.1) < 1e-9);
  // Pack: the 3 Wave heroes hit x1.05, on drags only
  const pk = nb(['ripple', 'brine', 'misty']), pk0 = nb(['ripple', 'brine', 'misty'], []), foe = { k: 'L', trick: '' };
  assert.ok(Math.abs(PS.hitOf(pk, pk.team[0], foe, 1, 1) - PS.hitOf(pk0, pk0.team[0], foe, 1, 1) * 1.05) < 1e-9);
  const mix = nb(['ripple', 'brine', 'misty', 'cinder']); assert.deepEqual(mix.ts, ['tide', 'pack']);
  assert.ok(Math.abs(PS.hitOf(mix, mix.team[3], foe, 1, 1) - PS.hitOf(nb(['ripple', 'brine', 'misty', 'cinder'], []), mix.team[3], foe, 1, 1)) < 1e-9, 'Cinder is not in the Pack');
  // Tide Pool: foe hits x0.95
  const rows = ['EWLHWL', 'LHEWLH', 'WLHELW', 'HEWLHE', 'ELWHEW'];
  const strike = (ts) => { const st = rig('s3', ['ripple', 'brine'], rows, [['toad', 9999, 1]]); st.ts = ts; const hp = st.hp; PS.turn(st, [0, 1], 'timer'); return hp - st.hp; };
  assert.equal(strike([]), 50); assert.equal(strike(['tide']), Math.round(50 * 0.95));
  // Twilight: a turn with 5+ combos counts 1 more, once; 4 combos get nothing
  const five = ['EEEXXX', 'WWWXXX', 'LLLXXX', 'HHHXXX', 'SSSXXX'], four = ['EEEXXX', 'WWWXXX', 'LLLXXX', 'HHHXXX', 'XXXXXX'], three = ['EEEXXX', 'WWWXXX', 'LLLXXX', 'XXXXXX', 'XXXXXX'];
  const combos = (r, ts) => { const st = rig('s3', ['glint', 'dusk'], r, [['moth', 9999]]); st.ts = ts; return PS.turn(st, [0, 1], 'timer'); };
  assert.equal(combos(five, []).combos, 5); assert.equal(combos(five, ['twilight']).combos, 6); assert.equal(combos(five, ['twilight']).tw, 1);
  assert.equal(combos(four, ['twilight']).combos, 4); assert.equal(combos(four, ['twilight']).tw, 0);
  // Rainbow: x1.1 on every drag hit when the turn's sets have 4+ kinds; 3 kinds get nothing
  const dmg = (r, ts) => { const st = rig('s3', ['cinder', 'ripple', 'sprout', 'glint'], r, [['moth', 9999]]); st.ts = ts; const log = PS.turn(st, [0, 1], 'timer'); return [log.kx, log.hits.reduce((a, x) => a + x.dmg, 0)]; };
  const [k0, d0] = dmg(four, []), [k1, d1] = dmg(four, ['rainbow']);
  assert.equal(k0, 1); assert.equal(k1, 1.1); assert.ok(d1 > d0 && d1 <= Math.round(d0 * 1.1) + 3, `${d0} -> ${d1}`);
  assert.deepEqual(dmg(three, ['rainbow']), dmg(three, []));
  // Wildfire: Ember is 6 of 31 refills (from 5 of 30); no boost for a kind the place has not got
  const dl = PS.dropList(PS.KINDS, ['E']); assert.equal(dl.length, 31); assert.equal(dl.filter((k) => k === 'E').length, 6);
  assert.equal(PS.dropList(['W', 'L', 'S', 'M'], ['E']).length, 20);
  const wf = nb(['cinder', 'sprout']); assert.deepEqual(wf.dropK, ['E']);
  let eN = 0; const o = { r: 7 }; for (let i = 0; i < 31000; i++) if (dl[(PS.rnd(o) * dl.length) | 0] === 'E') eN++;
  assert.ok(Math.abs(eN / 31000 - 6 / 31) < 0.01);
  // a rigged board with no refills stays without refills (the boost follows st.kinds)
  const st = rig('s3', ['cinder', 'sprout'], four, [['moth', 9999]]); assert.deepEqual(st.dropK, ['E']);
  PS.turn(st, [0, 1], 'timer'); assert.ok(st.b.c.every((k) => k === 'X'));
  // a saved fight with team skills survives JSON and plays on the same
  const a = nb(['cinder', 'ripple', 'sprout', 'glint']), b = JSON.parse(JSON.stringify(a)); assert.ok(PS.valid(b));
  const path = Bot.route(a, { K: 3, rand: Bot.rng(2) }); PS.turn(a, path, 'timer'); PS.turn(b, path, 'timer'); assert.deepEqual(b, a);
});

// ---- v1.185.0: Gleam, smart aim, Danger, Steep paths, Burr / Prism / Bubble / Hurry, the Brook retune ----
test('Gleam: a set of 5+ leaves one Gleam orb of its kind on its last cell; a Gleam counts as 2 orbs; quests make none', () => {
  // 5 Ember in row 0 from one swap: Cinder hits both foes; a Gleam stays on the set's last cell (index 4)
  let st = rig('s2', ['cinder'], ['EEWEES', 'LSEHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['moth', 900], ['toad', 900]]);
  let log = PS.turn(st, [2, 8], 'timer');
  assert.deepEqual(log.sets.map((s) => [s.k, s.n, s.gleam]), [['E', 5, 4]]);
  assert.equal(st.b.c[4], 'E'); assert.equal(st.b.g[4], 1); assert.equal(st.b.g.filter(Boolean).length, 1);
  // a set of 3 with that Gleam hits like 4
  st = rig('s2', ['cinder'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['toad', 900]]);
  st.b.g = st.b.c.map(() => 0); st.b.g[3] = 1;
  log = PS.turn(st, [1, 0], 'timer');
  assert.deepEqual(log.sets.map((s) => [s.k, s.n, s.gm]), [['E', 3, 1]]);
  assert.equal(log.hits[0].dmg, Math.round(30 * 4 / 3 * 0.5 * 1.3), 'share 4/3: Cinder x1.3, Ember on Wave x1/2');
  assert.equal(st.b.g.filter(Boolean).length, 0, 'a popped Gleam is gone');
  // the Gleam moves with its orb (a swap) and falls with it
  const b = B(['EWLSMH', 'WLSMHE', 'LSMHEW', 'SMHEWL', 'MHEWLS']); b.g = b.c.map(() => 0); b.g[0] = 1; PS.swap(b, 0, 7); assert.equal(b.g[7], 1); assert.equal(b.g[0], 0);
  // an old saved board without b.g still plays
  st = rig('s2', ['cinder'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['toad', 900]]); delete st.b.g;
  assert.ok(PS.turn(st, [1, 0], 'timer')); assert.equal(st.b.g.length, 30);
  // quests: no Gleam (no new orbs drop in)
  const q = PS.quest('c6'), qs = PS.newQuest(q), path = Bot.solveQuest(q);
  const r = PS.questTurn(qs, q, path, 'calm'); assert.ok(r.ok); assert.equal(qs.b.g.filter(Boolean).length, 0);
});

test('smart aim: no tap, single hits go to a foe this turn beats, else the lowest dial; a tap wins; tap again: smart', () => {
  const rows = ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS']; // one Ember set of 3
  // the Moth (dial 1) strikes next: it takes the hit, not the first foe
  let st = rig('s2', ['cinder'], rows, [['toad', 900, 3], ['moth', 900, 1]]);
  let log = PS.turn(st, [1, 0], 'timer'); assert.equal(log.hits[0].foe, 1); assert.equal(log.auto, 1);
  // a foe this turn can beat comes first (here the Toad with 20 HP, dial 3)
  st = rig('s2', ['cinder'], rows, [['moth', 900, 1], ['toad', 20, 3]]);
  log = PS.turn(st, [1, 0], 'timer'); assert.equal(log.hits[0].foe, 1); assert.equal(st.foes[1].hp, 0);
  // a tapped foe wins; tapping it again goes back to smart aim
  st = rig('s2', ['cinder'], rows, [['toad', 900, 3], ['moth', 900, 1]]);
  PS.setAim(st, 0); assert.equal(st.aimSet, 1);
  log = PS.turn(st, [1, 0], 'timer'); assert.equal(log.hits[0].foe, 0); assert.equal(log.auto, -1);
  PS.setAim(st, 0); assert.equal(st.aimSet, 0, 'tap again: smart aim');
  // a Prism foe the turn cannot hurt is skipped
  st = rig('s2', ['cinder'], rows, [['crab', 900, 1], ['toad', 900, 3]]);
  log = PS.turn(st, [1, 0], 'timer'); assert.equal(log.hits[0].foe, 1);
  // a new wave goes back to smart aim
  st = rig('s2', ['cinder'], rows, [['toad', 1, 3]]); PS.setAim(st, 0); assert.equal(st.aimSet, 1);
  PS.turn(st, [1, 0], 'timer'); assert.equal(st.wave, 1); assert.equal(st.aimSet, 0);
});

test('Danger: the foes at dial 1 whose hits together would knock the team out now', () => {
  const st = rig('s2', ['cinder'], null, [['moth', 900, 1], ['toad', 900, 1], ['snail', 900, 2]]);
  st.hp = 101; assert.deepEqual(PS.danger(st), [], '50 + 50 < 101');
  st.hp = 100; assert.deepEqual(PS.danger(st), [0, 1]);
  st.foes[1].hp = 0; assert.deepEqual(PS.danger(st), [], 'a beaten foe does not strike');
  const g = rig('s2', ['brine'], null, [['moth', 900, 1], ['toad', 900, 1]]); g.hp = 95; assert.deepEqual(PS.danger(g), [], 'Brine leads: foe hits x0.9 (45 + 45 < 95)');
});

test('Burr Beetle: each strike puts burrs on 2 orbs; a burr ends the drag; burr orbs stay, cannot be picked up, pop away', () => {
  let st = rig('s2', ['cinder'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['beetle', 900, 1]]);
  let log = PS.turn(st, [6, 7], 'timer');
  assert.equal(log.strikes[0].trick, 'burr'); assert.equal(log.burrs.length, 2); assert.equal(st.b.f.filter((x) => x === 2).length, 2);
  const at = st.b.f.indexOf(2); assert.equal(PS.canPick(st, at), false, 'a burr orb cannot be picked up');
  // the drag stops on the burr cell (that swap counts); burrs stay after the drag; Fog lifts
  st = rig('s2', ['cinder'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['toad', 900, 5]]);
  st.b.f[1] = 2; st.b.f[20] = 1;
  log = PS.turn(st, [0, 1, 2, 3], 'timer');
  assert.deepEqual(log.path, [0, 1]); assert.equal(log.burr, 1);
  assert.equal(st.b.f[0], 2, 'the burr moved with its orb'); assert.equal(st.b.f[20], 0, 'hidden orbs show again');
  // Brine washes burrs off
  st = rig('s2', ['brine'], null, [['toad', 900, 5]]); st.b.f[3] = 2; st.team[0].cd = 0; PS.useSkill(st, 0); assert.equal(st.b.f[3], 0); assert.equal(st.b.c[3], 'W');
});

test('Prism Crab: drags hurt it only with sets of 3+ kinds (Hearts do not count); skills always do', () => {
  let st = rig('s2', ['cinder'], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['crab', 900, 5]]);
  let log = PS.turn(st, [1, 0], 'timer'); assert.equal(log.hits[0].dmg, 0); assert.equal(st.foes[0].hp, 900); assert.deepEqual(log.shielded, [0]);
  // 2 kinds of attack sets: still 0; 3 kinds: the full hit
  const cf = st.foes[0]; st.k3 = 2; assert.equal(PS.shield(st, cf, 77), 0); st.k3 = 3; assert.equal(PS.shield(st, cf, 77), 77);
  st = rig('s2', ['flint'], null, [['crab', 900, 5]]); st.team[0].cd = 0; PS.useSkill(st, 0); assert.ok(st.foes[0].hp < 900, 'a skill blast hurts it');
});

test('Foam Frog: the first 4 hits only pop its bubble; Tick Cricket: drags 1 s shorter (Calm, Tap: 4 steps) while it stands', () => {
  const st = rig('s2', ['ripple'], null, [['frog', 900, 9]]);
  const f = st.foes[0];
  for (let i = 0; i < 4; i++) assert.equal(PS.shield(st, f, 100), 0);
  assert.equal(PS.shield(st, f, 100), 100); assert.equal(f.pops, 4);
  const c = rig('s2', ['cinder'], null, [['cricket', 900, 9]]);
  assert.deepEqual(PS.limits(c), { secs: 4, steps: 16 }); assert.equal(PS.hurry(c), true);
  c.foes[0].hp = 0; assert.deepEqual(PS.limits(c), { secs: 5, steps: 20 });
  const sp = rig('s2', [{ id: 'sprout', lv: 3 }], null, [['cricket', 900, 9]]); assert.deepEqual(PS.limits(sp), { secs: 7, steps: 24 });
});

test('Steep paths: one per stage, harder, a trick foe in wave 2; open at 3 stars; Crest first, +4 daily, no stars; saves keep them', () => {
  assert.equal(PS.STEEP.length, 8);
  const tricks = { s1: 'beetle', s2: 'frog', s3: 'beetle', s4: 'crab', s5: 'cricket', s6: 'frog', s7: 'crab', s8: 'cricket' };
  PS.STEEP.forEach((h) => {
    const s = PS.place(h.steep);
    assert.equal(h.id, s.id + 'h'); assert.ok(h.hpf > s.hpf && h.hitf >= s.hitf, h.id); assert.equal(h.waves.length, 3);
    assert.ok(h.waves[1].indexOf(tricks[s.id]) >= 0, h.id); assert.equal(PS.isStage(h.id), false);
    const st = PS.newBattle({ place: h.id, team: [{ id: 'cinder' }], seed: 3 }); assert.ok(PS.valid(JSON.parse(JSON.stringify(st))));
  });
  const p = P.fresh(); p.first = ['s1', 's2', 's3', 's4']; p.stars = { s4: 2 };
  assert.equal(P.isOpen(p, 's4h'), false); p.stars.s4 = 3; assert.equal(P.isOpen(p, 's4h'), true); assert.equal(P.isOpen(p, 's3h'), false);
  let out = P.win(p, 's4h', { stars: 1 }, '2026-12-24');
  assert.equal(out.cr, 1); assert.deepEqual(out.sh, { L: 4 }); assert.equal(p.stars.s4h, undefined);
  out = P.win(p, 's4h', { stars: 1 }, '2026-12-24'); assert.equal(out.cr, 0); assert.deepEqual(out.sh, { L: 1 });
  const s = P.load(JSON.parse(JSON.stringify({ v: 1, prog: p }))); assert.deepEqual(s.prog.first, p.first); assert.ok(s.prog.today.indexOf('s4h') >= 0);
  assert.deepEqual(P.load({ v: 1, prog: { built: ['s4h', 'trialL'] } }).prog.built, ['trialL'], 'a Steep path is never a building');
  // an old save from v1.183 loads with all progress
  const old = { v: 1, mode: 'calm', prog: { sh: { E: 12, W: 3, L: 40, G: 7 }, cr: 3, heroes: { cinder: 3, ripple: 2, sprout: 1, glint: 1, dusk: 2 }, team: ['dusk', 'glint', 'cinder', 'ripple'],
    first: ['s1', 's2', 's3', 'trialL'], stars: { s1: 3, s2: 2, s3: 1 }, best: { s1: 8 }, built: ['trialL', 'board'], quests: ['a1', 'a2'], day: '2026-12-23', today: ['s1'], week: '2026-W52', weekWon: false, pick: 'W' } };
  const l = P.load(JSON.parse(JSON.stringify(old)));
  for (const k of ['sh', 'cr', 'heroes', 'team', 'first', 'stars', 'best', 'built', 'quests', 'day', 'today', 'week', 'pick']) assert.deepEqual(l.prog[k], old.prog[k], k);
  assert.equal(P.isOpen(l.prog, 's1h'), true, '3 stars on Meadow: its Steep path is open');
});

test('balance v1.185.0: Brook with only the 3 start heroes 85%+ casual (100 seeds); Steep paths are hard for a casual player', () => {
  const rate = (place, team, prof, n, lv) => { let w = 0; for (let i = 0; i < n; i++) { const st = PS.newBattle({ place, team: team.map((id) => ({ id, lv: lv || 1 })), seed: 9000 + i * 17 }); w += Bot.playHuman(st, prof, i + 1).won; } return 100 * w / n; };
  const brook = rate('s2', ['cinder', 'ripple', 'sprout'], 'casual', 100); assert.ok(brook >= 85, 'Brook start team ' + brook);
  const steep = rate('s4h', ['cinder', 'ripple', 'sprout', 'glint'], 'casual', 60); assert.ok(steep <= 30, 'Bramble Steep casual ' + steep);
});

// ---- v1.188.0: Long Climb and Helper ----
const Climb = require('../games/pipswirl/ps-climb.js');
const Helper = require('../games/pipswirl/ps-helper.js');
test('Long Climb: 20 waves from the local date (same all day, new each day), each a bit harder, a 30% rest every 5 waves', () => {
  const P0 = PS.place('climb'); assert.ok(P0 && P0.climb && P0.waves.length === 20 && P0.after === 's8'); assert.deepEqual(P0.cost, { E: 20, G: 20 });
  const mk = (date) => PS.newBattle({ place: 'climb', team: [{ id: 'cinder' }, { id: 'ripple' }], seed: 1, date });
  const a = [], b = [], c = [];
  for (let w = 0; w < 20; w++) { a.push(Climb.pick({ date: '2026-12-25' }, w).join()); b.push(Climb.pick({ date: '2026-12-25' }, w).join()); c.push(Climb.pick({ date: '2026-12-26' }, w).join()); }
  assert.deepEqual(a, b, 'the same date: the same climb'); assert.notDeepEqual(a, c, 'a new date: a new climb');
  assert.deepEqual([0, 2, 3, 9, 10, 19].map((w) => Climb.count(w)), [1, 1, 2, 2, 3, 3]);
  assert.ok(a.every((ids) => ids.split(',').every((id) => Climb.POOL.includes(id))));
  const st = mk('2026-12-25'); assert.equal(st.foes.map((f) => f.id).join(), a[0]);
  // wave 5 foes: +50% HP, +30% hit over wave 1's numbers
  const f0 = PS.foeOf('toad', P0, ''), g = Object.assign({}, f0); Climb.grow(g, 5);
  assert.equal(g.max, Math.round(f0.max * 1.5)); assert.equal(g.hit, Math.round(f0.hit * 1.3));
  // team HP carries over; after waves 5, 10, 15 the team heals 30%
  st.hp = 10; st.foes.forEach((f) => { f.hp = 0; }); st.wave = 4; st.foes = [Object.assign({}, st.foes[0], { hp: 1 })];
  st.b.c = ['E', 'W', 'E', 'E', 'L', 'S'].concat(st.b.c.slice(6)); st.kinds = ['X'];
  PS.turn(st, [1, 0], 'timer');
  assert.equal(st.wave, 5); assert.equal(st.rested, Math.round(st.hpMax * 0.3)); assert.equal(st.hp, 10 + st.rested);
  assert.ok(PS.valid(JSON.parse(JSON.stringify(st))), 'a saved climb is valid');
});

test('Long Climb: one try a day (local date); Leave or a loss ends it and keeps what you earned; old saves get a fresh climb', () => {
  const p = P.fresh(); p.pick = 'W';
  assert.ok(Climb.canStart(p, '2026-12-25')); assert.ok(Climb.start(p, '2026-12-25')); assert.equal(Climb.canStart(p, '2026-12-25'), false);
  let out = Climb.end(p, 12, '2026-12-25');
  assert.deepEqual(out.sh, { W: 6 }); assert.equal(out.cr, 0); assert.equal(p.sh.W, 6); assert.equal(p.climb.best, 12); assert.ok(out.best);
  assert.equal(Climb.canStart(p, '2026-12-25'), false, 'today is done'); assert.ok(Climb.canStart(p, '2026-12-26'), 'tomorrow');
  Climb.start(p, '2026-12-26'); out = Climb.end(p, 20, '2026-12-26');
  assert.deepEqual(out.sh, { W: 12 }); assert.equal(out.cr, 1); assert.equal(p.climb.best, 20);
  Climb.start(p, '2026-12-27'); out = Climb.end(p, 4, '2026-12-27'); assert.deepEqual(out.sh, {}); assert.equal(out.best, false);
  assert.deepEqual(Climb.earned(9), { sh: 3, cr: 0 });
  // the save: cleaned, kept, and a v1.186 save without it gets a fresh climb
  const s = P.load(JSON.parse(JSON.stringify({ v: 1, prog: p }))); assert.deepEqual(s.prog.climb, p.climb);
  assert.deepEqual(P.load({ v: 1, prog: { climb: { day: 'x', done: 1, last: 99, best: -3 } } }).prog.climb, { day: '', done: false, last: 0, best: 0 });
  assert.deepEqual(P.load({ v: 1, prog: { sh: { E: 4 } } }).prog.climb, Climb.fresh());
  assert.ok(P.load({ v: 1, prog: { built: ['climb', 'rush'] } }).prog.built.includes('climb'));
});

test('Helper: offered after 2 losses in a row at a place; only its leader skill joins (tier 1); a win clears it; never in quests or the climb', () => {
  const p = P.fresh();
  assert.equal(Helper.offer(p, 's4', 'cinder'), '');
  Helper.note(p, 's4', false); assert.equal(Helper.offer(p, 's4', 'cinder'), '');
  Helper.note(p, 's4', false); assert.equal(Helper.offer(p, 's4', 'cinder'), 'dusk');
  assert.equal(Helper.offer(p, 's4', 'dusk'), 'moss', 'never the team leader');
  Helper.note(p, 's4', true); assert.equal(Helper.offer(p, 's4', 'cinder'), '', 'a win ends the offer');
  Helper.note(p, 'climb', false); Helper.note(p, 'climb', false); assert.equal(Helper.offer(p, 'climb', 'cinder'), '');
  Helper.note(p, 'board', false); assert.equal(p.lost.board, undefined);
  // in the fight: one more leader, no hero on the team
  const st = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }, { id: 'ripple' }, { id: 'sprout' }], seed: 3, helper: 'dusk' });
  assert.equal(st.team.length, 3); assert.equal(st.helper, 'dusk');
  assert.deepEqual(st.leads.map((l) => [l.id, l.t, l.v, l.tier]), [['cinder', 'elem', 1.3, 0], ['dusk', 'dial', 1, 0]]);
  assert.deepEqual(st.foes.map((f) => f.d), st.foes.map((f) => f.dial + 1), 'Dusk: foes wait 1 more turn');
  const m = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }], seed: 3, helper: 'moss' });
  assert.equal(m.hpMax, Math.round(120 * 1.15), 'Moss: team HP x1.15, no HP of its own');
  const same = PS.newBattle({ place: 's2', team: [{ id: 'dusk', lv: 3 }], seed: 3, helper: 'dusk' }); assert.equal(same.leads.length, 1, 'the leader is not doubled');
  // the save keeps the count and drops unknown places
  assert.deepEqual(P.load({ v: 1, prog: { lost: { s4: 2, nowhere: 3, s5: -1 } } }).prog.lost, { s4: 2 });
});

test('balance v1.188.0: Long Climb, a casual Lv 2 team clears 5 waves 75%+ (60 dates); a good Lv 3 team rarely clears all 20', () => {
  const reach = (team, prof, lv, n) => { const r = []; for (let i = 0; i < n; i++) { const st = PS.newBattle({ place: 'climb', team: team.map((id) => ({ id, lv })), seed: 9000 + i * 17, date: '2026-01-' + String(1 + (i % 28)).padStart(2, '0') }); const x = Bot.playHuman(st, prof, i + 1, { cap: 400 }); r.push(x.won ? 20 : st.wave); } return r; };
  const cas = reach(['cinder', 'ripple', 'sprout', 'glint'], 'casual', 2, 60);
  assert.ok(cas.filter((w) => w >= 5).length / 60 >= 0.75, 'casual 5+ ' + cas.join());
  const good = reach(['glint', 'goldie', 'dusk', 'sable'], 'good', 3, 40);
  assert.ok(good.filter((w) => w >= 20).length / 40 <= 0.15, 'good all 20 ' + good.join());
});

// ---- v1.191.0: Kin and Duo moves ----
const Kin = require('../games/pipswirl/ps-kin.js');
const Duo = require('../games/pipswirl/ps-duo.js');
test('Kin: every hero is Fur, Wing or Hardy; 3 of one kin turn on its bond (1 at most), on top of the 2 team skills; each bond works', () => {
  assert.deepEqual(Object.keys(Kin.KIN).sort(), PS.ORDER.slice().sort());
  const c = Kin.count(PS.ORDER); assert.deepEqual([c.fur, c.wing, c.hardy], [6, 4, 5]);
  assert.equal(Kin.bondOf(['cinder', 'ripple', 'sprout', 'glint']), '', 'the start team + Glint: no bond (stages 1-5 unchanged)');
  assert.equal(Kin.bondOf(['glint', 'lumen', 'dusk']), 'flock'); assert.equal(Kin.bondOf(['tansy', 'moss', 'sprout']), 'hides');
  assert.equal(Kin.bondOf(['cinder', 'coalby', 'goldie', 'sable']), 'coats'); assert.equal(Kin.bondOf(['cinder', 'coalby', 'glint']), '');
  Kin.BONDS.forEach((b) => { const f = b.fx; if (f.hp) assert.ok(f.hp <= 1.1); if (f.guard) assert.ok(f.guard >= 0.9); if (f.secs) assert.ok(f.secs <= 1 && f.steps <= 2); assert.equal(PS.teamSkill(b.id), b); });
  assert.equal(PS.needText(Kin.bond('flock')), '3 Wing heroes');
  const T = (ids) => PS.newBattle({ place: 's2', team: ids.map((id) => ({ id })), seed: 2 });
  assert.equal(T(['goldie', 'sable', 'hollow']).hpMax, Math.round((125 + 115 + 125) * 1.05), 'Warm Coats: team HP +5% (no other team skill there)');
  assert.deepEqual(PS.limits(T(['glint', 'lumen', 'dusk'])), { secs: 6, steps: 22 }, 'Flock: +1 s, +2 steps (Twilight adds no time)');
  const h = T(['flint', 'brine', 'tansy']); assert.ok(h.ts.includes('hides')); assert.ok(Math.abs(PS.foeGuard(h) - 0.95) < 1e-9, 'Hard Hides: foe hits x0.95');
});

test('Duo moves: partners side by side, both ready; both skills fire, plus a bonus; both count again; the bonus ends on time', () => {
  const rows = ['HWHMLS', 'LSMEMW', 'WLSMHE', 'SMHWEL', 'MHWELS'];
  const mk = (ids, foes) => { const st = rig('s2', ids, rows, foes || [['toad', 5000], ['moth', 5000]]); st.team.forEach((h) => { h.cd = 0; }); return st; };
  assert.equal(Duo.DUOS.length, 5);
  assert.deepEqual(Duo.pairs(mk(['coalby', 'cinder', 'ripple']).team), [{ id: 'forge', i: 0, j: 1 }], 'either order');
  assert.deepEqual(Duo.pairs(mk(['cinder', 'ripple', 'coalby']).team), [], 'not side by side: no Duo');
  let st = mk(['cinder', 'coalby']); st.team[1].cd = 1;
  assert.deepEqual(Duo.ready(st), []); assert.equal(Duo.use(st, 'forge').ok, false, 'both must be ready');
  // Forge: Hearts and the top row turn Ember, Ember hits x1.5 this turn, then both count again
  st = mk(['cinder', 'coalby']);
  const r = Duo.use(st, 'forge');
  assert.ok(r.ok); assert.equal(st.b.c.filter((k) => k === 'H').length, 0); assert.deepEqual(st.b.c.slice(0, 6), ['E', 'E', 'E', 'E', 'E', 'E']);
  assert.deepEqual(st.team.map((h) => h.cd), st.team.map((h) => h.max)); assert.deepEqual(st.boost, { k: 'E', x: 1.5 });
  const f = st.foes[1], h0 = st.team[0];
  assert.ok(Math.abs(PS.hitOf(st, h0, f, 1, 1) - 30 * 1.3 * 1.5) < 1e-9, 'Cinder x1.3 lead, x1.5 Forge');
  st.b.c = ['E', 'W', 'E', 'E', 'L', 'S'].concat(st.b.c.slice(6)); PS.turn(st, [1, 0], 'timer');
  assert.equal(st.boost, null, 'the boost ends with the turn');
  // Tide Wall: foe hits x0.7 for 2 turns
  st = mk(['ripple', 'brine'], [['toad', 99999, 1]]); Duo.use(st, 'tidewall');
  const g0 = PS.foeGuard(st); assert.ok(Math.abs(g0 - 0.95 * 0.7) < 1e-9, 'Tide Pool x0.95, Tide Wall x0.7: ' + g0);
  PS.turn(st, [6, 7], 'timer'); assert.equal(st.ward.n, 1); PS.turn(st, [6, 7], 'timer'); assert.equal(st.ward, null);
  // Old Grove: Shell foes take full damage; Leaf heroes x1.3
  st = mk(['sprout', 'moss'], [['snail', 5000]]); Duo.use(st, 'grove');
  assert.equal(st.shellOff, 1); assert.ok(Math.abs(PS.hitOf(st, st.team[0], st.foes[0], 1, 1) - 26 * 1.3) < 1e-9, 'Leaf x1.3, no Shell half under 5 combos');
  // a saved fight with a Duo bonus plays on the same
  st = mk(['ripple', 'brine'], [['toad', 99999, 1]]); Duo.use(st, 'tidewall');
  const copy = JSON.parse(JSON.stringify(st)); PS.turn(st, [6, 7], 'timer'); PS.turn(copy, [6, 7], 'timer'); assert.deepEqual(copy, st);
});

// ---- v1.192.0: Bloom (Lv 4) ----
const Bloom = require('../games/pipswirl/ps-bloom.js');
test('Bloom: Lv 3 pays 30 shards + 2 Crests, wins the fight alone, reaches Lv 4; Lv 4 keeps Lv 3 numbers + one passive', () => {
  assert.equal(Object.keys(Bloom.PASSIVES).length, 15); assert.deepEqual(Object.keys(Bloom.PASSIVES).sort(), PS.ORDER.slice().sort());
  const p = P.fresh(); p.heroes.cinder = 3; p.sh.E = 40; p.cr = 3;
  assert.equal(Bloom.canPay(p, 'ripple'), false, 'Lv 1: not yet');
  assert.ok(Bloom.pay(p, 'cinder')); assert.equal(p.sh.E, 10); assert.equal(p.cr, 1); assert.ok(Bloom.ready(p, 'cinder')); assert.equal(Bloom.pay(p, 'cinder'), false, 'paid once');
  // the fight: Cinder alone, 3 waves of the Leaf foes (Burr Beetles), the same numbers for every hero (x FIT)
  const st = PS.newBattle({ place: 'bloom', team: [{ id: 'cinder', lv: 3 }], seed: 4 });
  assert.equal(st.team.length, 1); assert.deepEqual(st.foes.map((f) => [f.id, f.max, f.d]), [['beetle', Math.round(900 * 0.22), 3]]);
  assert.ok(PS.valid(JSON.parse(JSON.stringify(st))));
  const sp = PS.newBattle({ place: 'bloom', team: [{ id: 'sprout', lv: 3 }], seed: 4 }); assert.deepEqual(sp.foes.map((f) => [f.id, f.max]), [['toad', Math.round(900 * 0.22 * 0.65)]], 'Sprout: Wave foes, no Prism');
  assert.ok(Bloom.win(p, 'cinder')); assert.equal(p.heroes.cinder, 4); assert.equal(Bloom.ready(p, 'cinder'), false);
  // Lv 4: Lv 3 skill turns, leader tier 2, attack and HP; one passive
  const t3 = PS.teamOf([{ id: 'cinder', lv: 3 }])[0], t4 = PS.teamOf([{ id: 'cinder', lv: 4 }])[0];
  assert.deepEqual([t4.max, t4.atk, t4.hp], [t3.max, t3.atk, t3.hp]); assert.equal(t4.lv, 4);
  assert.equal(PS.leadsOf([t4])[0].v, 1.5);
  const a = PS.newBattle({ place: 's2', team: [{ id: 'cinder', lv: 4 }], seed: 2 }); assert.deepEqual(a.bp, ['bloom:cinder']); assert.deepEqual(a.dropK, ['E'], 'Ember Heart: Ember orbs drop a bit more');
  const o = PS.newBattle({ place: 's2', team: [{ id: 'coalby', lv: 4 }], seed: 2 }), oo = PS.newBattle({ place: 's2', team: [{ id: 'coalby', lv: 3 }], seed: 2 });
  assert.ok(Math.abs(PS.hitOf(o, o.team[0], o.foes[0], 1, 1) / PS.hitOf(oo, oo.team[0], oo.foes[0], 1, 1) - 1.15) < 1e-9, 'Iron Paws: Coalby x1.15');
  const m = PS.newBattle({ place: 's2', team: [{ id: 'moss', lv: 4 }], seed: 2 }); assert.equal(m.hpMax, Math.round(150 * 1.25 * 1.08), 'Old Shell: team HP x1.08 (Moss leads x1.25)');
  // Brine: Hold Fast, once a fight
  const b = rig('s2', [{ id: 'brine', lv: 4 }], ['EWEELS', 'LSMHMW', 'WLSMHE', 'SMHWEL', 'MHWELS'], [['toad', 99999, 1]]);
  b.hp = 5; let log = PS.turn(b, [6, 7], 'timer'); assert.equal(b.hp, 1); assert.equal(b.over, ''); assert.ok(log.strikes[0].hold);
  b.foes[0].d = 1; PS.turn(b, [6, 7], 'timer'); assert.equal(b.over, 'lost', 'only once');
  // the save: Lv 4 kept; a paid Bloom kept only for a Lv 3 hero; old saves get an empty bloom
  const s = P.load(JSON.parse(JSON.stringify({ v: 1, prog: Object.assign({}, p, { bloom: { ripple: 1, glint: 1 }, heroes: Object.assign({}, p.heroes, { glint: 3 }) }) })));
  assert.equal(s.prog.heroes.cinder, 4); assert.deepEqual(s.prog.bloom, { glint: 1 });
  assert.deepEqual(P.load({ v: 1, prog: { sh: { E: 1 } } }).prog.bloom, {});
});

test('balance v1.192.0: every Bloom fight is winnable for a good Lv 3 player, hard for a casual one (40 seeds)', () => {
  for (const id of PS.ORDER) {
    let g = 0;
    for (let i = 0; i < 40; i++) { const st = PS.newBattle({ place: 'bloom', team: [{ id, lv: 3 }], seed: 9000 + i * 17 }); g += Bot.playHuman(st, 'good', i + 1).won; }
    assert.ok(g / 40 >= 0.55 && g / 40 <= 1, id + ' good ' + g / 40);
  }
});

// ---- v1.196.0: Swirl Rush (opt-in) ----
const Rush = require('../games/pipswirl/ps-rush.js');
test('Swirl Rush off (the default): a fight has no Rush state and plays exactly as before', () => {
  for (let i = 0; i < 20; i++) {
    const a = PS.newBattle({ place: 's6', team: ['cinder', 'ripple', 'sprout', 'glint'].map((id) => ({ id })), seed: 300 + i });
    const b = PS.newBattle({ place: 's6', team: ['cinder', 'ripple', 'sprout', 'glint'].map((id) => ({ id })), seed: 300 + i, rush: 'off' });
    assert.deepEqual(a, b); assert.ok(!('rushOn' in a));
    const ra = Bot.playHuman(a, 'good', i + 1), rb = Bot.playHuman(b, 'good', i + 1);
    assert.deepEqual(ra, rb); assert.deepEqual(a, b);
    assert.ok(!['rushOn', 'rushM', 'rushX', 'rushing', 'rushUsed'].some((k) => k in a), 'no Rush keys after a whole fight');
  }
  assert.equal(P.load({ v: 1 }).rush, 'off'); assert.equal(P.load({ v: 1, rush: 'calm', rushSeen: 1 }).rush, 'calm'); assert.equal(P.load({ v: 1, rush: 'x' }).rush, 'off');
});

test('Swirl Rush on: combos past 3 fill the meter; tap groups of 3+; each pop +5% on the next drag (cap +50%); twice a fight', () => {
  const st = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }], seed: 7, rush: 'on' });
  assert.equal(st.rushOn, 'on'); assert.equal(Rush.ready(st), false);
  Rush.onTurn(st, 2); assert.equal(st.rushM || 0, 0); Rush.onTurn(st, 5); assert.equal(st.rushM, 2); Rush.onTurn(st, 12); assert.equal(st.rushM, Rush.MAX);
  assert.ok(Rush.ready(st)); assert.ok(Rush.start(st)); assert.equal(st.rushM, 0); assert.equal(Rush.ready(st), false);
  // a group: 4-way touching, one kind, 3+; Stone and hidden orbs never
  st.b.c = ['E', 'E', 'W', 'L', 'S', 'M', 'E', 'W', 'W', 'S', 'M', 'L', 'L', 'S', 'W', 'M', 'L', 'S', 'S', 'M', 'L', 'S', 'M', 'W', 'M', 'L', 'X', 'X', 'X', 'H'];
  st.b.f = st.b.c.map(() => 0);
  const gs = Rush.groups(st.b).map((g) => g.join()); assert.ok(gs.includes('0,1,6'), 'the E group ' + gs.join(' | ')); assert.ok(!gs.some((g) => g.includes('26')), 'Stone never');
  assert.equal(Rush.pop(st, 3), null, 'a lone orb is not a group');
  const r = Rush.pop(st, 1); assert.deepEqual(r.cells, [0, 1, 6]); assert.equal(st.rushing.pops, 1);
  assert.ok(st.b.c.every((k) => k != null), 'the board is full again');
  for (let k = 0; k < 15 && Rush.groups(st.b).length; k++) Rush.pop(st, Rush.groups(st.b)[0][0]);
  const pops = st.rushing.pops, x = Rush.end(st); assert.equal(x, Math.min(0.5, pops * 0.05)); assert.equal(st.rushX, 1 + x); assert.equal(st.rushing, null);
  // the bonus on the next drag's hits, then it ends
  const h = st.team[0], f = st.foes[0], base = PS.hitOf(Object.assign({}, st, { rushX: 0 }), h, f, 1, 1);
  assert.ok(Math.abs(PS.hitOf(st, h, f, 1, 1) / base - (1 + x)) < 1e-9);
  st.b.c = ['E', 'W', 'E', 'E', 'L', 'S'].concat(st.b.c.slice(6)); st.kinds = ['X']; PS.turn(st, [1, 0], 'timer'); assert.ok(!('rushX' in st), 'used on one drag');
  // twice a fight
  st.rushM = Rush.MAX; assert.ok(Rush.start(st)); Rush.end(st); st.rushM = Rush.MAX; assert.equal(Rush.ready(st), false, 'used twice');
});

test('Swirl Rush No clock: 6 taps, no timer; the bots with each mode; stages 1-5 the same with Rush on', () => {
  const st = PS.newBattle({ place: 's2', team: [{ id: 'cinder' }], seed: 8, rush: 'calm' }); st.rushM = Rush.MAX; Rush.start(st);
  assert.deepEqual([st.rushing.taps, st.rushing.secs], [Rush.TAPS, 0]);
  let n = 0; while (Rush.groups(st.b).length && Rush.pop(st, Rush.groups(st.b)[0][0])) n++;
  assert.ok(n <= Rush.TAPS); if (n === Rush.TAPS) assert.equal(Rush.pop(st, 0), null, 'no taps left');
  const rate = (place, team, prof, rush) => { let w = 0; for (let i = 0; i < 60; i++) { const s = PS.newBattle({ place, team: team.map((id) => ({ id })), seed: 9000 + i * 17, rush }); w += Bot.playHuman(s, prof, i + 1).won; } return w; };
  assert.ok(rate('s1', ['cinder', 'ripple', 'sprout'], 'casual', 'on') >= 57, 'Meadow still easy with Rush on');
  assert.ok(Math.abs(rate('s3', ['cinder', 'ripple', 'sprout', 'glint'], 'casual', 'on') - rate('s3', ['cinder', 'ripple', 'sprout', 'glint'], 'casual', '')) <= 3, 'Mill about the same');
});
