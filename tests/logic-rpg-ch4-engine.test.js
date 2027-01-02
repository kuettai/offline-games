// RPG engine rules chapter 4 brought in (engine/effects.js, engine/parts.js, battle.js, town.js), checked on the Star
// data: machine targets (Overload, Rust Breaker), Cannon (a skill with power hits like a skill), Scan, Shutdown,
// Shield Wall, Hush (no techs, cures), Safe Haven (heal, half damage, no status), Nap Time, Comet Cannon, the Hush
// Warden (shield cut, Rust Breaker and the Caretaker Pass break it, regrow once, Quiet Pulse), the hold-out (untouchable,
// never below 1 HP, won after 4 rounds, Root Slam stops when a tip breaks), npc when / gives, job opens, Lamp.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

function crew(lv, rook) {
  const st = RPG.newGame(D, 'e4');
  st.ch = 4;
  RPG.join(D, st, 'bex', false); RPG.join(D, st, 'lumo', false);
  if (rook !== false) RPG.join(D, st, 'rook', false);
  for (const h of st.party) st.heroes[h].lv = lv || 18;
  RPG.rest(D, st);
  return st;
}
const foe = (b, id) => b.foes.find((f) => f.id === id);
const guard = (st, skip) => st.party.filter((h) => !(skip || []).includes(h)).map((h) => ({ hero: h, act: { type: 'guard' } }));
const act = (hero, a) => ({ hero, act: a });

test('machines: Overload hits every machine and no plant; no machine = nothing to hit', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c4_g_l0b');   // Lamp Bot, Root Crawler, Lamp Bot
  const ev = RPG.playRound(D, st, b, [act('rook', { type: 'skill', tech: 'overload' })].concat(guard(st, ['rook'])));
  const hit = ev.filter((e) => e.t === 'tech' && e.tech === 'overload').map((e) => RPG.foeByUid(b, e.foe).id);
  assert.deepStrictEqual(hit.sort(), ['c4_lampbot', 'c4_lampbot']);
  const b2 = RPG.startFight(D, st, 'c4_g_flats');   // no machines
  const ev2 = RPG.playRound(D, st, b2, [act('rook', { type: 'skill', tech: 'overload' })].concat(guard(st, ['rook'])));
  assert.ok(ev2.some((e) => e.t === 'skip' && e.why === 'nomachine'));
  assert.match(RPG.logLine(D, b2, ev2.find((e) => e.why === 'nomachine')), /no machine/);
});

test('Cannon hits like a skill (can miss at 90%); Overclock never misses; Quake Fist hits every foe', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c4_g_gate');
  const ev = RPG.playRound(D, st, b, [act('rook', { type: 'skill', tech: 'cannon', target: b.foes[0].uid }), act('kip', { type: 'skill', tech: 'overclock', target: b.foes[0].uid }),
    act('bex', { type: 'skill', tech: 'quakefist' })].concat(guard(st, ['rook', 'kip', 'bex'])));
  assert.ok(ev.some((e) => e.t === 'hit' && e.tech === 'cannon'), 'Cannon is a hit, not a tech');
  assert.ok(ev.some((e) => e.t === 'hit' && e.tech === 'overclock' && !e.miss));
  assert.strictEqual(ev.filter((e) => e.t === 'hit' && e.tech === 'quakefist').length, 2);
});

test('Scan shows HP, weak spots and the next move; free with no limit; Shutdown sends plain machines off', () => {
  const st = crew(20), b = RPG.startFight(D, st, 'c4_g_l0a');   // Drone, Mite, Lamp Bot
  const ev = RPG.playRound(D, st, b, [act('rook', { type: 'skill', tech: 'scan', target: b.foes[0].uid })].concat(guard(st, ['rook'])));
  const s = ev.find((e) => e.t === 'peek');
  assert.ok(s && s.weak.includes('snap') && s.resist.includes('frost') && s.next && s.max === 150, JSON.stringify(s));
  assert.match(RPG.logLine(D, b, s), /scans Sentry Drone: \d+\/150 HP\. Weak: Snap\. Resists: Frost\. Next: /);
  assert.ok(foe(b, 'c4_drone').scanned);
  assert.match(RPG.techInfo(D, st, 'rook', 'scan').rows[0][1], /free/);
  const ev2 = RPG.playRound(D, st, b, [act('rook', { type: 'skill', tech: 'shutdown' })].concat(guard(st, ['rook'])));
  assert.ok(ev2.some((e) => e.t === 'powerdown' && e.n === 2));
  assert.ok(!foe(b, 'c4_mite').down, 'a Glass Mite is no machine');
  const b3 = RPG.startFight(D, st, 'c4_g_gate');
  RPG.playRound(D, st, b3, [act('rook', { type: 'skill', tech: 'shutdown' })].concat(guard(st, ['rook'])));
  assert.ok(!foe(b3, 'c4_gate').down, 'not an elite');
});

test('Shield Wall: party DEF +50% for 3 rounds, foe hits drop', () => {
  const st = crew(20), b = RPG.startFight(D, st, 'c4_g_kennel');
  const before = RPG.fightStats(D, st, b, 'kip').def;
  RPG.playRound(D, st, b, [act('rook', { type: 'skill', tech: 'shieldwall' })].concat(guard(st, ['rook'])));
  assert.strictEqual(RPG.fightStats(D, st, b, 'kip').def, Math.round(before * 1.5));
  RPG.playRound(D, st, b, guard(st)); RPG.playRound(D, st, b, guard(st));
  assert.strictEqual(RPG.fightStats(D, st, b, 'kip').def, before, 'over after 3 rounds');
});

test('Hush: no techs for 2 rounds (skills still work), a hushed tech joins no combo, Lab Gel cures it', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c4_g_l0d');
  b.hs.lumo.hush = 2;
  let ev = RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: b.foes[0].uid }), act('oda', { type: 'skill', tech: 'clang', target: b.foes[0].uid })].concat(guard(st, ['lumo', 'oda'])));
  assert.ok(ev.some((e) => e.t === 'skip' && e.hero === 'lumo' && e.why === 'quiet'));
  assert.ok(ev.some((e) => e.t === 'hit' && e.hero === 'oda'));
  assert.match(RPG.logLine(D, b, ev.find((e) => e.why === 'quiet')), /Hushed/);
  ev = RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: RPG.liveFoes(b)[0].uid })].concat(guard(st, ['lumo'])));
  assert.ok(ev.some((e) => e.why === 'quiet'), 'still hushed in round 2');
  ev = RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: RPG.liveFoes(b)[0].uid })].concat(guard(st, ['lumo'])));
  assert.ok(!ev.some((e) => e.why === 'quiet' && e.hero === 'lumo'), 'free in round 3');
  // a hushed Cannon + Spark: Spark is skipped, no Comet Cannon
  st.book.cometcannon = true;
  b.hs.lumo.hush = 2;
  const b2 = RPG.startFight(D, st, 'c4_g_road'); b2.hs.lumo.hush = 2;
  ev = RPG.playRound(D, st, b2, [act('rook', { type: 'skill', tech: 'cannon', target: b2.foes[0].uid }), act('lumo', { type: 'tech', tech: 'spark', target: b2.foes[0].uid })].concat(guard(st, ['rook', 'lumo'])));
  assert.ok(!ev.some((e) => e.t === 'combo'));
  st.items.c4_labgel = 1; b2.hs.kip.hush = 2;
  ev = RPG.playRound(D, st, b2, [act('oda', { type: 'item', item: 'c4_labgel', target: 'kip' })].concat(guard(st, ['oda'])));
  assert.ok(ev.some((e) => e.t === 'cure' && e.hero === 'kip' && e.status === 'hush'));
});

test('Safe Haven: heals every hero, half damage and no status this round and the next; Nap Time; Comet Cannon', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c4_g_l1c');
  st.party.forEach((h) => { st.heroes[h].hp = 20; });
  let ev = RPG.playRound(D, st, b, [act('oda', { type: 'tech', tech: 'ward', target: 'kip' }), act('rook', { type: 'skill', tech: 'scan', target: b.foes[0].uid })].concat(guard(st, ['oda', 'rook'])));
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'safehaven' && e.haven));
  assert.ok(st.party.every((h) => st.heroes[h].hp > 20));
  assert.ok(st.party.every((h) => b.hs[h].haven === 1), 'still on for the next round');
  RPG._p.tryStatus(D, () => 0, st, b, 'kip', { status: 'hush', base: 100 }, [], 'x');
  assert.ok(!(b.hs.kip.hush > 0), 'no status while sheltered');
  const b2 = RPG.startFight(D, st, 'c4_g_road');
  ev = RPG.playRound(D, st, b2, [act('lumo', { type: 'skill', tech: 'lull', target: b2.foes[0].uid }), act('oda', { type: 'skill', tech: 'clang', target: b2.foes[0].uid })].concat(guard(st, ['lumo', 'oda'])));
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'naptime' && e.sleep === 3));
  assert.strictEqual(b2.over, 'win');
  assert.ok(RPG.fightRewards(D, b2).exp > 0, 'sleepers pay EXP');
  st.book.cometcannon = true;
  const b3 = RPG.startFight(D, st, 'c4_g_l1a');
  ev = RPG.playRound(D, st, b3, [act('rook', { type: 'skill', tech: 'cannon', target: b3.foes[0].uid }), act('lumo', { type: 'tech', tech: 'spark', target: b3.foes[0].uid })].concat(guard(st, ['rook', 'lumo'])));
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'cometcannon'));
  assert.strictEqual(ev.filter((e) => e.t === 'area' && e.id === 'cometcannon').length, 2);
  const b4 = RPG.startFight(D, st, 'c4_g_l1a');
  ev = RPG.playRound(D, st, b4, [act('lumo', { type: 'tech', tech: 'spark', target: b4.foes[0].uid }), act('rook', { type: 'skill', tech: 'cannon', target: b4.foes[0].uid })].concat(guard(st, ['rook', 'lumo'])));
  assert.ok(!ev.some((e) => e.t === 'combo'), 'Cannon must go first');
});

test('Hush Warden: shield cut, Rust Breaker breaks it, the Pass breaks it at once, Arms regrow once, Quiet Pulse', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c4_g_warden');
  const body = foe(b, 'c4_wbody'), core = foe(b, 'c4_wcore');
  assert.strictEqual(RPG.shieldCut(D, b, body), 0.1);
  let ev = RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: body.uid })].concat(guard(st, ['lumo'])));
  const sp = ev.find((e) => e.t === 'tech' && e.tech === 'spark');
  assert.ok(sp.shield && sp.dmg === Math.max(1, Math.round(RPG.techDamage(12, 18, 1) * 0.1)), JSON.stringify(sp));
  assert.match(RPG.logLine(D, b, sp), /shield soaks/);
  ev = RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'snap', target: body.uid }), act('rook', { type: 'skill', tech: 'overload' })].concat(guard(st, ['kip', 'rook'])));
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'rustbreaker'));
  assert.ok(core.down && ev.some((e) => e.t === 'shieldoff'));
  assert.strictEqual(RPG.shieldCut(D, b, body), 1);
  assert.ok(!b.over, 'the shield is not the core');
  // the Caretaker Pass
  const b2 = RPG.startFight(D, st, 'c4_g_warden');
  st.items.c4_pass = 1;
  assert.ok(RPG.itemUsable(D, b2, 'c4_pass'));
  ev = RPG.playRound(D, st, b2, [act('kip', { type: 'item', item: 'c4_pass' })].concat(guard(st, ['kip'])));
  assert.ok(foe(b2, 'c4_wcore').down && st.items.c4_pass === 1, 'kept');
  assert.ok(!RPG.itemUsable(D, b2, 'c4_pass'), 'nothing left to break');
  assert.ok(!RPG.itemUsable(D, RPG.startFight(D, st, 'c4_g_flats'), 'c4_pass'));
  // regrow under 40%, once
  const a1 = foe(b2, 'c4_warm1'); a1.down = true; a1.hp = 0;
  foe(b2, 'c4_wbody').hp = 1610;
  ev = RPG.playRound(D, st, b2, [act('rook', { type: 'skill', tech: 'overload' })].concat(guard(st, ['rook'])));
  assert.ok(ev.some((e) => e.t === 'regrow'), 'regrow');
  assert.ok(!a1.down && a1.hp === a1.max);
  a1.down = true; a1.hp = 0;
  ev = RPG.playRound(D, st, b2, [act('rook', { type: 'skill', tech: 'overload' })].concat(guard(st, ['rook'])));
  assert.ok(!ev.some((e) => e.t === 'regrow') && a1.down, 'once');
  // Quiet Pulse on round 5 with Hush
  const b3 = RPG.startFight(D, st, 'c4_g_warden');
  for (let i = 0; i < 4; i++) RPG.playRound(D, st, b3, guard(st));
  RPG.rest(D, st);
  ev = RPG.playRound(D, st, b3, guard(st));
  assert.ok(ev.some((e) => e.t === 'big' && e.name === 'Quiet Pulse'));
});

test('hold-out: the Warden takes no damage, heroes never drop below 1 HP, won after round 4; a broken tip stops Root Slam', () => {
  const st = crew(14, false), b = RPG.startFight(D, st, 'c4_g_hold');
  assert.ok(!b.canRun);
  const w = foe(b, 'c4_hwarden');
  let ev = RPG.playRound(D, st, b, [act('kip', { type: 'hit', target: w.uid }), act('lumo', { type: 'tech', tech: 'spark', target: w.uid })].concat(guard(st, ['kip', 'lumo'])));
  assert.ok(ev.filter((e) => e.foe === w.uid && (e.t === 'hit' || e.t === 'tech')).every((e) => e.dmg === 0 && e.immune));
  assert.match(RPG.logLine(D, b, ev.find((e) => e.immune)), /no effect/);
  assert.strictEqual(w.hp, w.max);
  assert.match(RPG.surviveTip(D, b), /3 rounds/);
  st.party.forEach((h) => { st.heroes[h].hp = 1; });
  ev = RPG.playRound(D, st, b, st.party.map((h) => act(h, { type: 'hit', target: w.uid })));
  assert.ok(st.party.every((h) => st.heroes[h].hp >= 1 && !st.heroes[h].down));
  assert.strictEqual(RPG.bigCountdown(D, b), 0, 'Root Slam this round');
  ev = RPG.playRound(D, st, b, guard(st));
  assert.ok(ev.some((e) => e.t === 'big'));
  assert.match(RPG.surviveTip(D, b), /1 round\./);
  ev = RPG.playRound(D, st, b, guard(st));
  assert.strictEqual(b.over, 'win'); assert.ok(b.held);
  assert.match(RPG.logLine(D, b, ev.find((e) => e.t === 'win')), /held on/);
  assert.strictEqual(RPG.fightRewards(D, b).exp, 0, 'no tips broken, no EXP');
  // break a tip: no Root Slam
  const st2 = crew(16, false), c = RPG.startFight(D, st2, 'c4_g_hold');
  const tip = foe(c, 'c4_htip1'); tip.hp = 1;
  RPG.playRound(D, st2, c, [act('kip', { type: 'tech', tech: 'snap', target: tip.uid })].concat(guard(st2, ['kip'])));
  assert.ok(tip.down);
  assert.strictEqual(RPG.bigCountdown(D, c), null);
  for (let i = 0; i < 3; i++) RPG.playRound(D, st2, c, guard(st2));
  assert.ok(c.held && RPG.fightRewards(D, c).exp === D.foes.c4_htip1.exp);
});

test('npc when / gives, job opens, Lamp on the map', () => {
  const st = crew(16);
  const T = D.towns.c4_labcamp.rooms[0].npcs;
  assert.ok(!RPG.npcHere(st, T.rook) && !RPG.npcHere(st, T.joss));
  st.flags.c4_rookjoin = true;
  assert.ok(RPG.npcHere(st, T.rook));
  RPG.townEnter(D, st, 'c4_labcamp');
  assert.deepStrictEqual(RPG.townJobs(D, st).sort(), ['c4_notes', 'c4_quiet']);
  st.flags.ch4done = true;
  assert.ok(RPG.townJobs(D, st).includes('c4_podcheck'));
  st.dg = null;
  const nb = D.dungeons.c4_lab0.rooms[2].npcs.napbot;
  assert.deepStrictEqual(RPG.npcGift(D, st, nb), { book: ['naptime'] });
  assert.ok(st.book.naptime);
  assert.strictEqual(RPG.npcGift(D, st, nb), null, 'once');
  st.map = { id: 'ch4', at: 'c4_p0', from: null, seen: { c4_p0: true }, won: {} };
  assert.strictEqual(RPG.placeLook(D, st, 'c4_p8'), 'unknown');
  const x = RPG.fieldTechs(D, st).find((f) => f.tech === 'lamp');
  assert.ok(x && x.hero === 'oda');
  assert.ok(RPG.fieldUse(D, st, 'oda', 'lamp'));
  // fog (star-route-boards): the Lamp lights 2 links out on this board, once a board
  assert.strictEqual(RPG.placeLook(D, st, 'c4_p3'), 'town');
  assert.strictEqual(RPG.placeLook(D, st, 'c4_p1'), 'fight');
  assert.strictEqual(RPG.placeLook(D, st, 'c4_p8'), 'unknown', 'c4_p8 is 4 links out');
  assert.ok(!RPG.fieldTechs(D, st).some((f) => f.tech === 'lamp'), 'once a board');
  st.map.at = 'c4_p5'; st.map.seen.c4_p5 = true;
  assert.ok(!RPG.fieldTechs(D, st).some((f) => f.tech === 'lamp'), 'still board a');
});
