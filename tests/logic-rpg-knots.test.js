// Engine 4a for Pip Ember & Ribbon: Knots, Undone, Steps, Surge and Shaded, Calm, Pass, mirror and feed, the boss
// Knot rules (phase knot, calmCut, quiet, linked, last stand), cheers, town moves, the chapter start party and
// the mid boss rule (row 4.3: only the map's boss dungeon ends a chapter). Star Crew keeps every rule off.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const R = require('../games/rpg/scenario/ribbon/index.js').data;
const STAR = require('../games/rpg/scenario/star/index.js').data;

// A copy of the Ribbon data with a test foe and group; fights are seeded, techs never miss.
function data(foes) {
  const D = RPG.copy(R);
  D.foes.tdummy = { name: 'Dummy', lv: 1, hp: 2000, atk: 1, def: 0, aim: 0, dodge: -500, will: 0, gold: 0, exp: 0, knots: 3, weak: ['ember', 'sword'],
    moves: [{ name: 'Poke', power: 0.1, target: 'front' }] };
  Object.assign(D.foes, foes || {});
  return D;
}
function game(D, party, lv) {
  const st = RPG.newGame(D, 'knots');
  (party || []).forEach((h) => { if (st.party.indexOf(h) < 0) RPG.join(D, st, h, false); });
  st.party.forEach((h) => { st.heroes[h].lv = lv || 10; });
  RPG.rest(D, st);
  return st;
}
function fight(D, st, foes, boss) {
  D.groups.tg = { foes: foes, boss: boss || null };
  return RPG.startFight(D, st, 'tg');
}
const of = (ev, t) => ev.filter((e) => e.t === t);

test('knots: a weak hit cuts one (each hit of a multi-hit move), a miss or a non-weak kind cuts none, resist is not weak, weak kinds are revealed and saved', () => {
  const D = data({ tres: { name: 'Res', lv: 1, hp: 2000, atk: 1, def: 0, aim: 0, dodge: 0, will: 0, knots: 3, weak: ['sword'], el: { ember: 0.25 }, moves: [{ name: 'Poke', power: 0.1 }] } });
  const st = game(D, [], 10), b = fight(D, st, ['tdummy', 'tres']);
  assert.strictEqual(b.foes[0].knots, 3);
  assert.deepStrictEqual(RPG.weakShown(D, st, b.foes[0]).map((w) => w.known), [false, false]);
  let ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: 1 } }]);
  assert.strictEqual(b.foes[0].knots, 2);
  assert.strictEqual(of(ev, 'weakfound').length, 1);
  assert.deepStrictEqual(st.weak.tdummy, ['ember']);
  // Ember on a foe that resists Ember but is weak only to Sword: no cut
  ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: 2 } }]);
  assert.strictEqual(b.foes[1].knots, 3);
  // Ember Edge: 2 hits, each Sword and Ember -> 2 cuts, 1 per hit (sure hits for the test)
  D.techs.emberedge.sure = true;
  ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'skill', tech: 'emberedge', target: 2 } }]);
  assert.strictEqual(b.foes[1].knots, 1);
  assert.strictEqual(of(ev, 'knot').length, 2);
  // a plain Hit uses the weapon's arm (Old Sword: sword)
  assert.strictEqual(RPG.weaponArm(D, st, 'soren'), 'sword');
  assert.deepStrictEqual(RPG.hitKinds(D, st, 'soren', null), ['sword']);
  // a miss cuts none
  const f = b.foes[1], before = f.knots, e2 = [];
  RPG.knotHit(D, st, b, 'soren', f, ['frost'], e2);
  assert.strictEqual(f.knots, before);
});

test('undone: at 0 Knots the foe loses its next action, takes x2 this round and next, then its Knots grow back', () => {
  const D = data();
  const st = game(D, [], 10), b = fight(D, st, ['tdummy']);
  const f = b.foes[0];
  f.knots = 1;
  let ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: 1 } }]);
  assert.strictEqual(of(ev, 'undone').length, 1);
  assert.ok(ev.some((e) => e.t === 'skip' && e.why === 'undone' && e.foe === 1), 'loses its action this round (it acts after the heroes)');
  assert.ok(!of(ev, 'fhit').length);
  assert.strictEqual(f.undone, 1);
  const t1 = of(ev, 'tech')[0].dmg;
  ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: 1 } }]);
  assert.strictEqual(of(ev, 'tech')[0].dmg, t1 * 2, 'x2 the round after');
  assert.ok(of(ev, 'fhit').length, 'acts again in round 2');
  assert.strictEqual(of(ev, 'retie').length, 1);
  assert.strictEqual(f.knots, 3);
  ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'guard' } }]);
  assert.strictEqual(f.undone, 0);
});

test('undone: an Undone core cancels that round\'s big move; an Undone spawner skips its spawn; phase knot ties on the core', () => {
  const D = data();
  const st = game(D, [], 5);
  let b = fight(D, st, ['c1_hound', 'c1_chain'], 'c1_chainhound');
  const hound = b.foes[0];
  for (let i = 0; i < 3; i++) RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'guard' } }]);
  RPG.rest(D, st);
  assert.strictEqual(RPG.bigCountdown(D, b), 0);
  hound.knots = 1;
  let ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: hound.uid } }]);
  assert.ok(ev.some((e) => e.t === 'skip' && e.big === 'Lock Jaw'), 'Lock Jaw never comes');
  assert.ok(!of(ev, 'big').length);
  // phase: under 50% the hound howls, +2 Knots
  b = fight(D, st, ['c1_hound', 'c1_chain'], 'c1_chainhound');
  const h2 = b.foes[0], k0 = h2.knots;
  h2.hp = Math.floor(h2.max / 2) + 5;
  ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: h2.uid } }]);
  assert.ok(of(ev, 'phase').length);
  assert.strictEqual(h2.knots, k0 - 1 + 2);
  // spawn: Big Moss Undone skips his whistle
  b = fight(D, st, ['c3_moss'], 'c3_bigmoss');
  const moss = b.foes[0];
  moss.hp = Math.floor(moss.max * 0.6);
  moss.undone = 2; moss.skip = 0;
  ev = []; RPG.bossTurn(D, st, b, () => 0.5, ev);
  assert.ok(!of(ev, 'spawn').length);
  moss.undone = 0;
  ev = []; RPG.bossTurn(D, st, b, () => 0.5, ev);
  assert.strictEqual(of(ev, 'spawn').length, 1);
});

test('foe moves: knot ties on itself, knotAll on every foe, heal heals itself, shade fills the Surge hero\'s bar', () => {
  const D = data({
    tknot: { name: 'K', lv: 1, hp: 500, atk: 1, def: 0, aim: 0, dodge: 0, will: 0, knots: 2, weak: ['ember'], moves: [{ name: 'Tie', wait: true, knot: 2 }] },
    tall: { name: 'A', lv: 1, hp: 500, atk: 1, def: 0, aim: 0, dodge: 0, will: 0, knots: 2, weak: ['ember'], moves: [{ name: 'Form Up', wait: true, knotAll: 1 }] },
    theal: { name: 'H', lv: 1, hp: 500, atk: 1, def: 0, aim: 0, dodge: 0, will: 0, knots: 2, weak: ['ember'], moves: [{ name: 'Soak', wait: true, heal: 10 }] },
    tshade: { name: 'S', lv: 1, hp: 500, atk: 1, def: 0, aim: 999, dodge: 0, will: 0, knots: 2, weak: ['ember'], moves: [{ name: 'Whisper', power: 0.1, target: 'front', shade: 2 }] }
  });
  const st = game(D, [], 10), b = fight(D, st, ['tknot', 'tall', 'theal', 'tshade']);
  b.foes[2].hp = 300;
  const ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'guard' } }]);
  assert.deepStrictEqual(b.foes.map((f) => f.knots), [5, 3, 3, 3]);
  assert.strictEqual(b.foes[2].hp, 350);
  assert.strictEqual(b.hs.soren.shade, 2);
  assert.ok(of(ev, 'fheal').length && of(ev, 'tie').length === 5);
});

test('steps: start 1, +1 a round with no spend (max 5); Hit and hitting skills get +1 hit a Step; techs and heals x power', () => {
  const D = data();
  const st = game(D, ['lila'], 10), b = fight(D, st, ['tdummy']);
  assert.strictEqual(RPG.stepsOf(D, b, 'soren'), 1);
  for (let i = 0; i < 6; i++) RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'guard' } }, { hero: 'lila', act: { type: 'guard' } }]);
  assert.strictEqual(RPG.stepsOf(D, b, 'soren'), 5);
  let ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'hit', target: 1, steps: 3 } }, { hero: 'lila', act: { type: 'guard' } }]);
  assert.strictEqual(ev.filter((e) => e.t === 'hit' && e.hero === 'soren').length, 4, '3 Steps: 4 hits');
  assert.strictEqual(b.hs.soren.steps, 2, 'spent 3, gained none');
  const b2 = fight(D, st, ['tdummy']);
  b2.foes[0].knots = 99;
  b2.hs.soren.steps = 3;
  ev = RPG.playRound(D, st, b2, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: 1, steps: 2 } }, { hero: 'lila', act: { type: 'guard' } }]);
  assert.strictEqual(of(ev, 'tech')[0].dmg, Math.round(RPG.techDamage(D.techs.embercut.power, 10, 1) * 2), '2 Steps: x2 power');
  assert.strictEqual(RPG.stepWords(D, { type: 'hit' }, 2), '2 Steps: 3 hits');
  assert.strictEqual(RPG.stepWords(D, { type: 'skill', tech: 'flurry' }, 2), '2 Steps: 5 hits');
  assert.strictEqual(RPG.stepWords(D, { type: 'tech', tech: 'embercut' }, 3), '3 Steps: x2.5 power');
  // a heal with Steps
  st.heroes.lila.hp = 1;
  b2.hs.soren.steps = 3;
  ev = RPG.playRound(D, st, b2, [{ hero: 'soren', act: { type: 'tech', tech: 'breath', target: 'lila', steps: 1 } }, { hero: 'lila', act: { type: 'guard' } }]);
  assert.strictEqual(of(ev, 'heal')[0].n, Math.round(RPG.healAmount(D.techs.breath.heal, 10) * 1.5));
  // more Steps than you have: only what you have
  b2.hs.soren.steps = 1;
  ev = RPG.playRound(D, st, b2, [{ hero: 'soren', act: { type: 'hit', target: 1, steps: 3 } }, { hero: 'lila', act: { type: 'guard' } }]);
  assert.strictEqual(of(ev, 'steps')[0].n, 1);
});

test('surge and shaded: pay HP a Step, the bar fills, Shaded hits harder, cuts 2, picks the foe with the most HP, takes no heals; calm ends it', () => {
  const D = data({ tbig: { name: 'Big', lv: 1, hp: 5000, atk: 1, def: 0, aim: 0, dodge: -500, will: 0, knots: 9, weak: ['sword'], moves: [{ name: 'Poke', power: 0.1 }] } });
  const st = game(D, ['lila'], 10), b = fight(D, st, ['tdummy', 'tbig']);
  const mx = RPG.heroStats(D, st, 'soren').hp, cost = RPG.surgeCost(D, st, 'soren');
  assert.strictEqual(cost, Math.round(mx * 0.1));
  let ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'hit', target: 1, surge: 2 } }, { hero: 'lila', act: { type: 'guard' } }]);
  assert.strictEqual(of(ev, 'surge')[0].n, 2);
  assert.strictEqual(b.hs.soren.shade, 1);
  for (let i = 0; i < 4; i++) { RPG.rest(D, st); RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'hit', target: 1, surge: 1 } }, { hero: 'lila', act: { type: 'guard' } }]); }
  assert.ok(b.hs.soren.shaded > 0, '5 Surges: Shaded');
  // set Shaded by hand to test its effects in one round
  RPG.rest(D, st);
  b.hs.soren.shaded = 2; b.foes[1].knots = 9;
  ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'tech', tech: 'embercut', target: 1 } }, { hero: 'lila', act: { type: 'tech', tech: 'mendstep', target: 'soren' } }]);
  const te = of(ev, 'tech')[0];
  assert.strictEqual(te.foe, 2, 'picks the foe with the most HP');
  assert.strictEqual(te.dmg, Math.round(RPG.techDamage(D.techs.embercut.power, 10, 1) * 1.5));
  assert.ok(ev.some((e) => e.t === 'heal' && e.shaded), 'no heals on him');
  b.foes[1].knots = 9;
  const e2 = []; RPG.knotHit(D, st, b, 'soren', b.foes[1], ['sword'], e2);
  assert.strictEqual(b.foes[1].knots, 7, 'a weak hit cuts 2 while Shaded');
  // Calm Step ends it, Calm Ember ('self') ends his own
  st.heroes.lila.lv = 10; RPG.rest(D, st);
  ev = RPG.playRound(D, st, b, [{ hero: 'lila', act: { type: 'tech', tech: 'calmstep', target: 'soren' } }, { hero: 'soren', act: { type: 'guard' } }]);
  assert.ok(of(ev, 'calm')[0].ok);
  assert.strictEqual(b.hs.soren.shaded, 0);
  b.hs.soren.shaded = 2;
  const ev3 = [];
  RPG.stepsAfter(D, st, b, 'soren', { type: 'tech', tech: 'calmember' }, ev3);
  assert.strictEqual(b.hs.soren.shaded, 0);
  const b3 = fight(D, st, ['tbig']);
  const shadedEv = []; b3.hs.soren.shade = 4; b3.hs.soren.shaded = 0; RPG.shadeHit(D, st, b3, 'soren', { shade: 1 }, shadedEv);
  assert.ok(of(shadedEv, 'shaded').length && b3.hs.soren.shaded === 2 && b3.hs.soren.shade === 0);
  // never below 1 HP
  st.heroes.soren.hp = cost + 1;
  assert.strictEqual(RPG.surgeMax(D, st, b3, 'soren', { type: 'hit' }), 1);
});

test('pass: Pass the Beat gives all Steps to the target hero (up to max), then taps the front foe; calm moves cut a calmCut boss', () => {
  const D = data();
  const st = game(D, ['lila'], 10), b = fight(D, st, ['tdummy']);
  b.hs.lila.steps = 3; b.hs.soren.steps = 1;
  const ev = RPG.playRound(D, st, b, [{ hero: 'lila', act: { type: 'skill', tech: 'passbeat', target: 'soren' } }, { hero: 'soren', act: { type: 'guard' } }]);
  assert.strictEqual(of(ev, 'pass')[0].n, 3);
  assert.strictEqual(b.hs.lila.steps, 1, 'gave all, then gained 1 at the round end');
  assert.strictEqual(b.hs.soren.steps, 5, '1 + 3, +1 at the round end (max 5)');
  assert.ok(ev.some((e) => e.t === 'hit' && e.hero === 'lila'));
  // calmCut: The Shade loses 2 Knots on any calm: true move
  const st2 = game(D, ['bram'], 15), b2 = fight(D, st2, ['c4_shadebody'], 'c4_shade');
  const core = b2.foes[0], k = core.knots;
  RPG.playRound(D, st2, b2, [{ hero: 'bram', act: { type: 'tech', tech: 'holdfast', target: 'soren' } }, { hero: 'soren', act: { type: 'guard' } }]);
  assert.strictEqual(core.knots, k - 2);
});

test('mirror and feed: the Shade repeats Soren\'s last move back; each Surge feeds its ATK', () => {
  const D = data();
  const st = game(D, ['bram'], 15), b = fight(D, st, ['c4_shadebody'], 'c4_shade');
  const core = b.foes[0], atk = RPG._p.fs(D, core).atk;
  RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'hit', target: core.uid, surge: 1 } }, { hero: 'bram', act: { type: 'guard' } }]);
  assert.strictEqual(RPG._p.fs(D, core).atk, atk + 3);
  assert.deepStrictEqual(b.mirrorLast, { type: 'hit', tech: null, n: 1 });
  const ev = []; RPG.mirrorAct(D, st, b, RPG.rng(1), core, { name: 'Mirror', mirror: true }, ev);
  assert.strictEqual(of(ev, 'mirror')[0].name, 'Hit');
  assert.strictEqual(ev.filter((e) => e.t === 'fhit' && e.mirror).length, 2, 'Hit + 1 Step = 2 hits back');
  assert.strictEqual(RPG.logLine(D, b, of(ev, 'mirror')[0]), RPG.foeLabel(D, b, core.uid) + ' mirrors Hit.');
});

test('boss rules: quiet cuts the core, linked parts tie when one is Undone, the last part left strikes after its warning', () => {
  const D = data();
  const st = game(D, ['lila', 'dob', 'bram'], 25);
  let b = fight(D, st, D.groups.c7_g_storm.foes, 'c7_shadestorm');
  const core = RPG.bossLeads(D, b)[0], k = core.knots, ev = [];
  RPG.quietUse(D, st, b, 'lila', 'calmstep', ev);
  assert.strictEqual(core.knots, k);
  RPG.quietUse(D, st, b, 'soren', 'stilldance', ev);
  assert.strictEqual(core.knots, Math.max(0, k - 4));
  assert.strictEqual(of(ev, 'quietcut').length, 1);
  // twins: no core, both are leads; one Undone -> the other ties 2
  b = fight(D, st, ['c7_white', 'c7_black'], 'c7_twinknights');
  assert.strictEqual(RPG.bossLeads(D, b).length, 2);
  const [w, k2] = b.foes, kb = k2.knots, e2 = [];
  RPG.knotCut(D, st, b, w, w.knots, e2, 'soren');
  assert.strictEqual(k2.knots, kb + 2);
  // last stand: one down -> warn 2 rounds -> Gate Shut once
  w.down = true; w.hp = 0;
  const e3 = []; RPG.lastStandTurn(D, st, b, e3);
  assert.strictEqual(of(e3, 'laststand').length, 1);
  assert.strictEqual(RPG.lastStandIn(D, b), 2);
  b.round += 2;
  const e4 = []; RPG.lastStandTurn(D, st, b, e4);
  assert.strictEqual(of(e4, 'big')[0].name, 'Gate Shut');
  assert.strictEqual(e4.filter((e) => e.t === 'fhit').length, 4);
  const e5 = []; RPG.lastStandTurn(D, st, b, e5);
  assert.strictEqual(e5.length, 0, 'once');
  // a boss with no core ends when both fall; no EXP for form-1 helpers (forms swap the foe list)
  b = fight(D, st, ['c7_white', 'c7_black'], 'c7_twinknights');
  b.foes.forEach((f) => { f.hp = 1; });
  b.foes.forEach((f) => { RPG._p.hurtFoe(D, st, b, f, 5, []); });
  assert.strictEqual(RPG.liveFoes(b).length, 0);
});

test('cheers: a Charmed cheer acts at the strip end (its kind cuts a Knot), cannot be targeted, shares the slot with guests, goes home at an inn rest or in a noCheer fight', () => {
  const D = data();
  const st = game(D, ['lila', 'dob'], 6);
  assert.ok(RPG.cheerJoin(D, st, 'wes'));
  assert.strictEqual(st.party.indexOf('wes'), -1, 'not in the party: no EXP, no foe targets it');
  const b = fight(D, st, ['tdummy']);
  const ev = RPG.playRound(D, st, b, [{ hero: 'soren', act: { type: 'guard' } }, { hero: 'lila', act: { type: 'guard' } }, { hero: 'dob', act: { type: 'guard' } }]);
  const c = of(ev, 'cheer')[0];
  assert.strictEqual(c.hero, 'wes');
  assert.ok(c.dmg > 0);
  assert.strictEqual(b.foes[0].knots, 2, 'Lamp Toss counts as Ember');
  assert.ok(ev.indexOf(c) < ev.findIndex((e) => e.t === 'fhit'), 'before the foes that act after the strip');
  RPG.innRest(D, st);
  assert.strictEqual(st.cheer, null);
  RPG.cheerJoin(D, st, 'wes');
  RPG.join(D, st, 'queen', true);
  assert.strictEqual(st.cheer, null, 'a guest sends the cheer home');
  assert.strictEqual(RPG.cheerJoin(D, st, 'tam'), false, 'no cheer while a guest has the slot');
  RPG.leave(D, st, 'queen');
  RPG.cheerJoin(D, st, 'tam');
  D.groups.tv = { foes: ['c7_varekf'], boss: 'c7_varek' };
  const b2 = RPG.startFight(D, st, 'tv');
  assert.strictEqual(RPG.cheerNow(D, st, b2), null, 'Varek: noCheer');
  assert.strictEqual(RPG.isCheer(D, 'juno'), true);
});

test('town moves: rank from level and story points, locked when the owner is away, pay once per person across towns, Show leave and wary until an inn rest, a Challenge duel', () => {
  const D = data();
  assert.deepStrictEqual(RPG.checkMoves(D), []);
  const X = data(), xt = X.towns.c1_millbrook.rooms.find((r) => Object.values(r.npcs || {}).some((n) => n.moves && n.moves.challenge));
  Object.values(xt.npcs).find((n) => n.moves && n.moves.challenge).moves.challenge.group = 'c1_g_husk2';
  Object.values(xt.npcs).find((n) => n.moves && n.moves.challenge).moves.charm = { rank: 1, cheer: 'soren' };
  const bad = RPG.checkMoves(X);
  assert.ok(bad.some((x) => /not a duel group/.test(x)) && bad.some((x) => /not a guest cheer/.test(x)), bad.join('; '));
  const st = game(D, [], 1);
  const town = RPG.townPeople(D, 'c1_millbrook');
  const key = Object.keys(town).find((k) => town[k].moves && town[k].moves.read && town[k].moves.read.rank === 2);
  const npc = town[key];
  assert.strictEqual(RPG.moveRank(D, st, 'soren', 'read'), 1);
  let r = RPG.tryMove(D, st, key, npc, 'read');
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.text, 'Come back stronger (rank 2)');
  RPG.rankGive(st, { read: 1 });
  r = RPG.tryMove(D, st, key, npc, 'read');
  assert.ok(r.ok && st.flags['shop:' + npc.moves.read.gives.shop]);
  assert.strictEqual(RPG.tryMove(D, st, key, npc, 'read').why, 'done', 'pays once');
  // locked: Lila's move with Lila away
  const mira = RPG.townPeople(D, 'c4_yard').mira;
  assert.strictEqual(RPG.npcMoves(D, st, 'mira', mira)[0].state, 'locked');
  assert.strictEqual(RPG.npcMoves(D, st, 'mira', mira)[0].words, "Lila's move");
  // pay once by person: Mira in the ch6 camp is the same person
  RPG.join(D, st, 'lila', false); st.heroes.lila.lv = 10;
  assert.ok(RPG.tryMove(D, st, 'mira', mira, 'charm').ok);
  const mira6 = RPG.townPeople(D, 'c6_camp').mira;
  assert.strictEqual(RPG.npcMoves(D, st, 'mira', mira6)[0].state, 'done');
  // Show: leave until an inn rest; a failed Show: wary
  const pell = RPG.townPeople(D, 'c2_pell'), wk = Object.keys(pell).find((k) => pell[k].moves && pell[k].moves.show && pell[k].moves.show.leave);
  st.heroes.lila.lv = 1;
  assert.strictEqual(RPG.tryMove(D, st, wk, pell[wk], 'show').why, 'low');
  assert.strictEqual(RPG.npcMoves(D, st, wk, pell[wk])[0].state, 'wary');
  RPG.innRest(D, st);
  st.heroes.lila.lv = 10;
  assert.ok(RPG.tryMove(D, st, wk, pell[wk], 'show').ok);
  assert.strictEqual(RPG.npcHere(st, pell[wk]), false);
  RPG.innRest(D, st);
  assert.strictEqual(RPG.npcHere(st, pell[wk]), true);
  // Challenge: a duel, the owner alone, no Run; a loss: the duelist is back as before the duel (no free heal), no move paid
  const ck = Object.keys(town).find((k) => town[k].moves && town[k].moves.challenge), cn = town[ck];
  st.heroes.soren.lv = 10;
  r = RPG.tryMove(D, st, ck, cn, 'challenge');
  assert.ok(r.duel);
  st.heroes.soren.hp = 7;
  const b = RPG.duelStart(D, st, ck, cn);
  assert.deepStrictEqual(st.party, ['soren']);
  assert.strictEqual(b.canRun, false);
  st.heroes.soren.hp = 0;
  const lost = RPG.duelEnd(D, st, ck, cn, false);
  assert.strictEqual(lost.why, 'lost');
  assert.deepStrictEqual(st.party, ['soren', 'lila']);
  assert.strictEqual(st.heroes.soren.hp, 7);
  assert.strictEqual(st.heroes.soren.down, false);
  assert.ok(RPG.duelEnd(D, st, ck, cn, true).ok);
  assert.ok(RPG.movePaid(st, ck, cn, 'challenge'));
});

test('chapter start party (maps.X.party): ch1 -> ch7 follows the contract; the ch5 open scene gives 1500 gold', () => {
  const D = data();
  const st = RPG.newGame(D, 'chain');
  assert.deepStrictEqual(st.party, ['soren']);
  const want = { ch2: [['lila'], 1], ch3: [['soren', 'lila'], 6], ch4: [['soren'], 11], ch5: [['lila', 'dob'], 11], ch6: [['soren', 'lila', 'dob', 'bram'], 16], ch7: [['soren', 'lila', 'dob', 'bram'], 21] };
  st.heroes.soren.lv = 5;
  for (const m of ['ch2', 'ch3', 'ch4', 'ch5', 'ch6', 'ch7']) {
    const P = D.maps[st.map.id].places[D.maps[st.map.id].boss];
    st.dgs[P.dungeon] = { boss: true };
    if (m === 'ch4') { RPG.join(D, st, 'dob', false); RPG.sceneEnd(D, st, 'c3_split'); }   // Dob joined in ch3, Soren left
    if (m === 'ch5') RPG.join(D, st, 'bram', false);
    const gold = st.gold, open = RPG.nextChapter(D, st);
    assert.strictEqual(st.map.id, m);
    assert.deepStrictEqual(st.party, want[m][0], m + ' party');
    st.party.forEach((h) => assert.ok(st.heroes[h].lv >= want[m][1], m + ' ' + h + ' level'));
    Object.keys(st.heroes).filter((h) => st.party.indexOf(h) < 0).forEach((h) => assert.ok(st.heroes[h].away, m + ' ' + h + ' away'));
    if (m === 'ch5') { RPG.sceneEnd(D, st, open); assert.strictEqual(st.gold, gold + 1500); }
  }
  assert.strictEqual(st.heroes.lila.lv >= 21, true);
});

test('row 4.3: only the dungeon on the map\'s boss place ends the chapter (or a boss room with end: true); mid bosses go back to the route', () => {
  const D = data();
  const st = RPG.newGame(D, 'mid');
  const at = (m, dg) => { st.map = { id: m, at: D.maps[m].start, seen: {}, won: {} }; st.dg = { id: dg }; return RPG.bossEndsChapter(D, st, D.dungeons[dg].rooms.filter((r) => r.boss)[0]); };
  assert.strictEqual(at('ch1', 'c1_bridge'), true);
  assert.strictEqual(at('ch4', 'c4_glade'), false);
  assert.strictEqual(at('ch4', 'c4_shrine'), true);
  assert.strictEqual(at('ch5', 'c5_backstage'), false);
  assert.strictEqual(at('ch6', 'c6_thornfield'), false);
  assert.strictEqual(at('ch7', 'c7_lowkeep'), false);
  assert.strictEqual(at('ch7', 'c7_seacave'), false);
  assert.strictEqual(at('ch7', 'c7_highkeep'), true);
  const room = { boss: { end: true } };
  st.map = { id: 'ch4', at: 'x', seen: {}, won: {} }; st.dg = { id: 'c4_glade' };
  assert.strictEqual(RPG.bossEndsChapter(D, st, room), true);
  // every Star boss dungeon is its map's boss place: Star keeps ending chapters the same way
  const S = STAR, ss = RPG.newGame(S, 'star');
  Object.keys(S.maps).forEach((m) => Object.keys(S.maps[m].places).forEach((p) => {
    const P = S.maps[m].places[p];
    if (!P.dungeon || !S.dungeons[P.dungeon].rooms.some((r) => r.boss && r.boss.after)) return;
    ss.map = { id: m, at: p, seen: {}, won: {} }; ss.dg = { id: P.dungeon };
    assert.strictEqual(RPG.bossEndsChapter(S, ss, S.dungeons[P.dungeon].rooms.filter((r) => r.boss)[0]), p === S.maps[m].boss, m + ' ' + p);
  }));
  // the ui: a mid boss plays its after scene to the route; only an end boss plays to 'end' (and the hook runs after its gives)
  const fs = require('fs'), path = require('path');
  const ui = fs.readFileSync(path.join(__dirname, '../games/rpg/ui/fight.js'), 'utf8'), sh = fs.readFileSync(path.join(__dirname, '../games/rpg/ui/shell.js'), 'utf8');
  assert.match(ui, /RPG\.bossEndsChapter\(D, S, RPG\.dgRoom\(D, S\)\)\) then = function \(\) \{ ui\.play\(after, 'end'\); \};\s*else \{ RPG\.dgLeave\(D, S\); then = after \? function \(\) \{ ui\.play\(after, 'route'\); \}/);
  assert.doesNotMatch(ui, /ui\.onChapterEnd\(/);
  assert.match(sh, /if \(then === 'end'\) \{[\s\S]*?onChapterEnd\(ui\.S\)/);
});

test('words: every new event has a log line; Star Crew keeps every rule off (no Knots, no Steps, same events)', () => {
  const D = data(), b = fight(D, game(D, [], 1), ['tdummy']);
  ['knot', 'undone', 'tie', 'retie', 'weakfound', 'steps', 'surge', 'shade', 'shaded', 'unshaded', 'calm', 'pass', 'feed', 'quietcut', 'laststand'].forEach((t) => {
    assert.ok(RPG.logLine(D, b, { t: t, foe: 1, hero: 'soren', target: 'lila', tech: 'calmstep', n: 1, left: 1, bar: 1, of: 5, kind: 'ember', atk: 3 }), t);
  });
  assert.strictEqual(RPG.logLine(D, b, { t: 'skip', foe: 1, why: 'undone' }), 'Dummy is Undone and loses its move.');
  assert.ok(!RPG.knotsOn(STAR) && !RPG.stepsOn(STAR));
  const s1 = RPG.newGame(STAR, 'x'), s2 = RPG.newGame(STAR, 'x');
  const g = Object.keys(STAR.groups).find((k) => !STAR.groups[k].boss);
  const b1 = RPG.startFight(STAR, s1, g), b2 = RPG.startFight(STAR, s2, g);
  assert.ok(b1.foes.every((f) => f.knots === undefined));
  const h = s1.party[0];
  const e1 = RPG.playRound(STAR, s1, b1, [{ hero: h, act: { type: 'hit', target: 1 } }]);
  const e2 = RPG.playRound(STAR, s2, b2, [{ hero: h, act: { type: 'hit', target: 1, steps: 3, surge: 2 } }]);
  assert.deepStrictEqual(e1, e2);
  assert.strictEqual(b1.hs[h].steps, undefined);
});
