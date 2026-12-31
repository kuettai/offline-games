// RPG engine rules chapter 6 brought in (engine/forms.js, parts.js, battle.js, dungeon.js, story.js, party.js,
// gear.js), checked on the Star data: the Hush Core's three forms in a row (no rest, HP kept, Rook-7 steps in at
// form 2), Roots that regrow unless all fall in one round, the Eyes' shield (two parts, x0.5 on the Core; Dawn
// Break drops it), the Heart's x0.25 plain hits, a calmed win, Iron Stance covering everyone, Second Wind, the Calm
// Bell blocking Hush, ordered switches with a scene, a switch flag, a scene that teaches, Rook's floor level.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

function crew(lv, rook) {
  const st = RPG.newGame(D, 'e6');
  st.ch = 6;
  ['bex', 'lumo'].concat(rook ? ['rook'] : []).forEach((h) => RPG.join(D, st, h, false));
  for (const h of st.party) st.heroes[h].lv = lv || 28;
  RPG.teach(D, st, 'kip', 'cometshot');
  RPG.rest(D, st);
  return st;
}
const foe = (b, id) => b.foes.find((f) => f.id === id);
const foes = (b, id) => b.foes.filter((f) => f.id === id);
const guard = (st, skip) => st.party.filter((h) => !(skip || []).includes(h)).map((h) => ({ hero: h, act: { type: 'guard' } }));
const act = (hero, a) => ({ hero, act: a });
const kill = (f) => { f.hp = 1; };

test('Hush Core: three forms in a row; HP kept; between scenes named; Rook-7 joins at form 2; only form 3 pays', () => {
  const st = crew(28);
  st.heroes.rook = { lv: 18, exp: 0, hp: 0, en: 0, down: false, uses: {}, gear: { weapon: 'c4_novaarm', armor: null, charm: null }, away: true };
  const b = RPG.startFight(D, st, 'c6_g_hush1', { boss: 'c6_hush1' });
  assert.ok(!b.canRun);
  assert.deepStrictEqual(RPG.formNo(b), { n: 1, of: 3 });
  kill(foe(b, 'c6_shell'));
  st.heroes.oda.hp = 50;
  const ev = RPG.playRound(D, st, b, [act('kip', { type: 'hit', target: foe(b, 'c6_shell').uid })].concat(guard(st, ['kip'])));
  assert.strictEqual(b.over, 'form');
  assert.ok(ev.some((e) => e.t === 'form' && e.boss === 'c6_hush2' && e.scene === 'c6_late'));
  assert.ok(!ev.some((e) => e.t === 'win'));
  assert.deepStrictEqual(RPG.playRound(D, st, b, guard(st)), [], 'nothing happens until the next form');
  const hp = st.heroes.oda.hp;
  assert.strictEqual(RPG.nextForm(D, st, b), 'rook');
  assert.strictEqual(b.boss, 'c6_hush2'); assert.strictEqual(b.round, 1); assert.strictEqual(b.over, null);
  assert.deepStrictEqual(b.foes.map((f) => f.id), ['c6_eyel', 'c6_core', 'c6_eyer']);
  assert.strictEqual(st.heroes.oda.hp, hp, 'no rest between forms');
  assert.ok(st.party.includes('rook') && !st.heroes.rook.away && b.hs.rook);
  assert.ok(st.heroes.rook.lv >= 27 && st.heroes.rook.gear.weapon === 'c4_novaarm', 'party average - 1, gear kept');
  assert.ok(RPG.fightRewards(D, b).exp === 0);
  kill(foe(b, 'c6_core'));
  RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'snap', target: foe(b, 'c6_core').uid })].concat(guard(st, ['kip'])));
  assert.strictEqual(b.over, 'form');
  assert.strictEqual(RPG.nextForm(D, st, b), null);
  assert.strictEqual(b.boss, 'c6_hush3'); assert.ok(RPG.calmWin(D, b));
  kill(foe(b, 'c6_heart'));
  const e3 = RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'snap', target: foe(b, 'c6_heart').uid })].concat(guard(st, ['kip'])));
  assert.strictEqual(b.over, 'win');
  assert.ok(e3.some((e) => e.t === 'win'));
  const w = RPG.fightRewards(D, b);
  assert.strictEqual(w.gold, 3000); assert.ok(w.exp > 0);
});

test('Roots: they grow back at the round end unless all four fell that round; any Root down stops Root Crush', () => {
  const st = crew(28), b = RPG.startFight(D, st, 'c6_g_hush1', { boss: 'c6_hush1' });
  const roots = foes(b, 'c6_root');
  assert.strictEqual(roots.length, 4);
  roots[0].hp = 1;
  const ev = RPG.playRound(D, st, b, [act('kip', { type: 'hit', target: roots[0].uid })].concat(guard(st, ['kip'])));
  if (ev.some((e) => e.t === 'break' && e.foe === roots[0].uid)) assert.ok(ev.some((e) => e.t === 'grow' && e.foe === roots[0].uid));
  assert.ok(!roots[0].down && roots[0].hp === roots[0].max, 'one Root alone grows back');
  roots.forEach((r) => { r.down = true; r.hp = 0; });
  RPG.regrowEnd(D, b, []);
  assert.ok(roots.every((r) => r.down), 'all four down at once: gone for good');
  assert.strictEqual(RPG.bigCountdown(D, b), null, 'no Root Crush once a Root is down');
  // a plain group with groups.X.regrow (the Root wall)
  const st2 = crew(28), g = RPG.startFight(D, st2, 'c6_g_rootwall');
  const w = g.foes;
  w[0].down = true; w[0].hp = 0; w[1].down = true; w[1].hp = 0;
  RPG.regrowEnd(D, g, []);
  assert.ok(w.every((f) => !f.down), 'two of three: both grow back');
  assert.ok(RPG.regrowTip(D, g));
});

test('Eyes: while either stands the Core takes x0.5; both down drops it; Dawn Break hits all and drops it at once', () => {
  const st = crew(28, true), b = RPG.startFight(D, st, 'c6_g_hush2', { boss: 'c6_hush2' });
  const core = foe(b, 'c6_core'), el = foe(b, 'c6_eyel'), er = foe(b, 'c6_eyer');
  assert.strictEqual(RPG.dmgFactor(D, b, core), 0.5);
  assert.strictEqual(RPG.dmgFactor(D, b, el), 1);
  el.down = true; el.hp = 0;
  assert.strictEqual(RPG.dmgFactor(D, b, core), 0.5, 'one Eye still guards');
  const ev = [];
  er.down = true; er.hp = 0; RPG.shieldOff(D, b, ev);
  assert.strictEqual(RPG.dmgFactor(D, b, core), 1);
  assert.ok(ev.some((e) => e.t === 'shieldoff'));
  // Dawn Break: Song first, then Comet Shot, Iron Stance and Cannon
  const st2 = crew(28, true);
  RPG.teach(D, st2, 'bex', 'ironstance');
  const b2 = RPG.startFight(D, st2, 'c6_g_hush2', { boss: 'c6_hush2' }), c2 = foe(b2, 'c6_core');
  const e2 = RPG.playRound(D, st2, b2, [act('lumo', { type: 'skill', tech: 'song' }), act('kip', { type: 'skill', tech: 'cometshot', target: c2.uid }),
    act('bex', { type: 'skill', tech: 'ironstance' }), act('rook', { type: 'skill', tech: 'cannon', target: c2.uid }), act('oda', { type: 'guard' })]);
  const hit = e2.filter((e) => (e.t === 'combo' || e.t === 'area') && e.id === 'dawnbreak');
  assert.strictEqual(hit.length, 3, 'every foe');
  assert.ok(foe(b2, 'c6_eyel').down && foe(b2, 'c6_eyer').down, 'the shield falls');
  assert.ok(e2.some((e) => e.t === 'shieldoff'));
  assert.ok(st2.book.dawnbreak);
});

test('Heart: plain hits x0.25, techs full', () => {
  const st = crew(28), b = RPG.startFight(D, st, 'c6_g_hush3', { boss: 'c6_hush3' }), h = foe(b, 'c6_heart');
  const ev = RPG.playRound(D, st, b, [act('bex', { type: 'hit', target: h.uid })].concat(guard(st, ['bex'])));
  const x = ev.find((e) => e.t === 'hit' && e.hero === 'bex');
  const me = RPG.heroStats(D, st, 'bex');
  if (!x.miss) assert.ok(x.dmg <= Math.ceil(RPG.hitDamage(me.atk, D.foes.c6_heart.def, true) * 0.25) + 1, 'x0.25');
  const t = RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'snap', target: h.uid })].concat(guard(st, ['kip']))).find((e) => e.t === 'tech');
  assert.strictEqual(t.dmg, RPG.techDamage(D.techs.snap.power, st.heroes.kip.lv, 1));
});

test('Iron Stance covers everyone for the round; Second Wind raises every fallen hero; Calm Bell blocks Hush', () => {
  const st = crew(28);
  RPG.teach(D, st, 'bex', 'ironstance');
  const b = RPG.startFight(D, st, 'c6_g_deck');
  const ev = RPG.playRound(D, st, b, [act('bex', { type: 'skill', tech: 'ironstance' })].concat(guard(st, ['bex'])));
  ['kip', 'oda', 'lumo'].forEach((h) => assert.strictEqual(b.hs[h].coverBy, 'bex'));
  assert.ok(!ev.some((e) => e.t === 'fhit' && e.hero !== 'bex' && D.foes[RPG.foeByUid(b, e.foe).id].moves.every((m) => m.target !== 'all') && !e.miss), 'single hits go to Bex');
  st.heroes.oda.lv = 26; RPG.rest(D, st);
  const b2 = RPG.startFight(D, st, 'c6_g_deck');
  st.heroes.kip.down = true; st.heroes.kip.hp = 0; st.heroes.lumo.down = true; st.heroes.lumo.hp = 0;
  const e2 = RPG.playRound(D, st, b2, [act('oda', { type: 'skill', tech: 'secondwind' }), act('bex', { type: 'guard' })]);
  ['kip', 'lumo'].forEach((h) => assert.ok(e2.some((e) => e.t === 'raise' && e.target === h && e.hp === Math.round(RPG.heroStats(D, st, h).hp * 0.5)), h));
  st.heroes.bex.gear.charm = 'c6_quietbell';
  assert.ok(RPG.gearGuard(D, st, 'bex', 'hush') && !RPG.gearGuard(D, st, 'kip', 'hush'));
  assert.ok(RPG.gearNotes(D, 'c6_quietbell').some((n) => /Hush/.test(n)));
});

test('Ring Station: Quiet Deck speakers in order teach Iron Stance; a wrong one resets; bridge switches set flags', () => {
  const st = crew(28);
  RPG.dgEnter(D, st, 'c6_ring');
  st.dg.room = 5; const R = D.dungeons.c6_ring.rooms[5];
  const press = (i) => { const [x, y] = R.sw[i].at; st.dg.x = x; st.dg.y = y + 1; st.dg.face = 'up'; return RPG.dgAct(D, st); };
  assert.ok(press(0).text && !press(1).wrong);
  const w = press(0);
  assert.ok(w.wrong && /again/.test(w.text), 'pressed out of order: reset');
  press(0); press(1);
  const last = press(2);
  assert.strictEqual(last.scene, 'c6_quiet');
  assert.ok(RPG.dgThing(D, st, R.sw[0].at[0], R.sw[0].at[1]).done);
  RPG.sceneEnd(D, st, 'c6_quiet');
  assert.ok(RPG.known(D, st, 'bex').includes('ironstance') && st.heroes.bex.uses.ironstance === 1 && st.flags.c6_ironstance);
  st.dg.room = 2; const B1 = D.dungeons.c6_ring.rooms[2];
  st.dg.x = B1.sw.at[0] + 1; st.dg.y = B1.sw.at[1]; st.dg.face = 'left';
  assert.strictEqual(RPG.dgAct(D, st).kind, 'switch');
  assert.ok(st.flags.c6_bridge1 && RPG.dgTile(D, st, 6, 3) === '.');
});

test('Rook-7 comes back at least at heroes.rook.back', () => {
  const st = RPG.newGame(D, 'r6');
  st.heroes.rook = { lv: 18, exp: 0, hp: 0, en: 0, down: false, uses: {}, gear: { weapon: null, armor: null, charm: null }, away: true };
  RPG.join(D, st, 'rook', false);
  assert.strictEqual(st.heroes.rook.lv, D.heroes.rook.back);
});
