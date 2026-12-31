// Pip Star Crew chapter 3 play checks: a cleared chapter 2 save (played by the ch1 + ch2 bots) goes on into chapter 3
// with everything kept; Lumo joins; and the balance (lean, 200 runs of the human-like bot, tools/rpg-star-ch3-sim.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const Sim2 = require('../tools/rpg-star-ch2-sim.js');
const Sim = require('../tools/rpg-star-ch3-sim.js');
const D = Sim.D;

test('ch3 hand-off: a chapter 2 save carries over; Lumo joins at Lv 12+ and stays; the chapter ends with the Skiff', () => {
  const r2 = Sim2.run(4, {});
  assert.ok(r2.clear && r2.st.flags.ch2done);
  const st = r2.st;
  st.dgs.mothcave = { boss: true };
  const gold = st.gold, kip = st.heroes.kip.lv, book = Object.keys(st.book).sort().join();
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.strictEqual(RPG.nextChapter(D, back), 'c3intro');
  assert.strictEqual(back.map.id, 'ch3'); assert.strictEqual(back.ch, 3);
  assert.strictEqual(back.gold, gold); assert.strictEqual(back.heroes.kip.lv, kip);
  assert.strictEqual(Object.keys(back.book).sort().join(), book);
  RPG.sceneEnd(D, back, 'c3_reader');
  assert.deepStrictEqual(back.party, ['kip', 'oda', 'bex', 'lumo']);
  assert.ok(back.heroes.lumo.lv >= 12);
  const r = Sim.run(4, {});
  assert.ok(r.clear, 'seed 4 clears');
  assert.ok(r.st.flags.ch3done && r.st.items.c3_skiffkey > 0);
  assert.strictEqual(RPG.nextMap(D, r.st), 'ch4', 'chapter 4 follows');
  assert.match(RPG.chapterEnd(D, r.st).text, /The Buried Lab is next/);
});

test('ch3 balance (lean, 200 runs): Lv 14 at the Salt Wyrm with no farming, clearable; combos and farming both help', () => {
  const res = Sim.main(200), s = Sim.sum(res, 200);
  const ch3 = res.filter((x) => x.ch2 !== false), clear = ch3.filter((x) => x.clear).length * 100 / ch3.length;
  assert.strictEqual(Math.round(s.lvAtBoss), 14);
  assert.ok(clear >= 90, 'clear ' + clear);
  assert.ok(s.bossFirstTry >= 60 && s.bossFirstTry <= 85, 'first try ' + s.bossFirstTry);
  assert.ok(s.boss.lv14Combo.win > s.boss.lv14NoCombo.win + 30, 'combos help');
  assert.ok(s.boss.lv18NoCombo.win >= s.boss.lv14NoCombo.win + 40, 'farming helps');
});
