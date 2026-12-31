// Pip Star Crew chapter 4 play checks: a cleared chapter 3 save (played by the ch1-3 bots) goes on into chapter 4 with
// everything kept; Rook-7 joins and stays; the hold-out cannot be lost; and the balance (lean, 200 runs of the
// human-like bot, tools/rpg-star-ch4-sim.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const Sim3 = require('../tools/rpg-star-ch3-sim.js');
const Sim = require('../tools/rpg-star-ch4-sim.js');
const D = Sim.D;

test('ch4 hand-off: a chapter 3 save carries over; Rook-7 joins at Lv 17+ and stays; the chapter ends with ch4done', () => {
  const r3 = Sim3.run(4, {});
  assert.ok(r3.clear && r3.st.flags.ch3done);
  const st = r3.st;
  st.dgs.c3_wreck = { boss: true };
  const gold = st.gold, kip = st.heroes.kip.lv, book = Object.keys(st.book).sort().join();
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.strictEqual(RPG.nextChapter(D, back), 'c4_intro');
  assert.strictEqual(back.map.id, 'ch4'); assert.strictEqual(back.ch, 4);
  assert.strictEqual(back.gold, gold); assert.strictEqual(back.heroes.kip.lv, kip);
  assert.strictEqual(Object.keys(back.book).sort().join(), book);
  RPG.sceneEnd(D, back, 'c4_boot');
  assert.deepStrictEqual(back.party, ['kip', 'oda', 'bex', 'lumo', 'rook']);
  assert.ok(back.heroes.rook.lv >= 17 && back.flags.c4_rookjoin);
  const r = Sim.run(4, {});
  assert.ok(r.clear, 'seed 4 clears');
  assert.ok(r.st.flags.ch4done && r.st.party.includes('rook'));
  assert.ok(r.held && r.held.rounds === 4, 'the hold-out ends after round 4');
  assert.strictEqual(RPG.nextMap(D, r.st), null, 'no chapter 5 yet');
  assert.match(RPG.chapterEnd(D, r.st).text, /More chapters are coming/);
});

test('ch4 hold-out: a crew that only Guards still wins it, every hero up', () => {
  const r3 = Sim3.run(6, {}), st = r3.st;
  st.dgs.c3_wreck = { boss: true };
  RPG.nextChapter(D, st);
  RPG.sceneEnd(D, st, 'c4_boot');
  st.party.forEach((h) => { st.heroes[h].hp = 1; });
  const b = RPG.startFight(D, st, 'c4_g_hold');
  while (!b.over) RPG.playRound(D, st, b, st.party.map((h) => ({ hero: h, act: { type: 'guard' } })));
  assert.strictEqual(b.over, 'win'); assert.ok(b.held && b.round === 4);
  assert.ok(st.party.every((h) => !st.heroes[h].down && st.heroes[h].hp >= 1));
});

test('ch4 balance (lean, 200 runs): Lv 18 at the Hush Warden with no farming, clearable; combos and farming both help', () => {
  const res = Sim.main(200), s = Sim.sum(res, 200);
  assert.strictEqual(Math.round(s.lvAtBoss), 18);
  assert.ok(s.clear >= 90, 'clear ' + s.clear);
  assert.ok(s.bossFirstTry >= 60 && s.bossFirstTry <= 90, 'first try ' + s.bossFirstTry);
  assert.ok(s.boss.lv18.win > s.boss.lv18NoCombo.win + 30, 'combos help');
  assert.ok(s.boss.lv20.win >= s.boss.lv18.win + 15 && s.boss.lv18.win >= s.boss.lv16.win + 30, 'farming helps');
});
