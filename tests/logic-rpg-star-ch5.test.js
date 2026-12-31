// Pip Star Crew chapter 5 play checks: a cleared chapter 4 save (played by the ch1-4 bots) goes on into chapter 5 with
// everything kept; Rook-7 stays behind with his gear and level; Joss is a guest who flies home at the end; the chapter
// ends with ch5done; and the balance (lean, 200 runs of the human-like bot, tools/rpg-star-ch5-sim.js).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const Sim4 = require('../tools/rpg-star-ch4-sim.js');
const Sim = require('../tools/rpg-star-ch5-sim.js');
const D = Sim.D;

test('ch5 hand-off: a chapter 4 save carries over; Rook-7 stays (gear and level kept); Joss joins and leaves; ch5done', () => {
  const r4 = Sim4.run(4, {});
  assert.ok(r4.clear && r4.st.flags.ch4done);
  const st = r4.st;
  st.dgs.c4_lab1 = { boss: true };
  const gold = st.gold, rook = Object.assign({}, st.heroes.rook, { gear: Object.assign({}, st.heroes.rook.gear) });
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.strictEqual(RPG.nextChapter(D, back), 'c5_door');
  assert.strictEqual(back.map.id, 'ch5'); assert.strictEqual(back.ch, 5); assert.strictEqual(back.gold, gold);
  RPG.sceneEnd(D, back, 'c5_door');
  assert.deepStrictEqual(back.party, ['kip', 'oda', 'bex', 'lumo', 'joss']);
  assert.ok(back.heroes.rook.away && back.heroes.rook.lv === rook.lv);
  assert.deepStrictEqual(back.heroes.rook.gear, rook.gear);
  const again = RPG.loadSave(D, RPG.saveText(back));
  assert.ok(again.heroes.rook.away && RPG.isGuest(again, 'joss'), 'away and guest survive a save');
  const r = Sim.run(4, {});
  assert.ok(r.clear, 'seed 4 clears');
  assert.ok(r.st.flags.ch5done && !r.st.party.includes('joss') && r.st.items.c5_firstseed === 1);
  assert.deepStrictEqual(r.st.party, ['kip', 'oda', 'bex', 'lumo']);
  assert.strictEqual(RPG.nextMap(D, r.st), 'ch6', 'chapter 6 follows');
  assert.match(RPG.chapterEnd(D, r.st).text, /Next stop: the Drift/);
});

test('ch5 balance (lean, 200 runs): Lv 21 at the Frost Titan with no farming, clearable; Spark-first Star Fall and farming both help', () => {
  const res = Sim.main(200), s = Sim.sum(res, 100);
  assert.strictEqual(Math.round(s.lvAtBoss), 21);
  assert.ok(s.clear >= 88, 'clear ' + s.clear);
  assert.ok(s.bossFirstTry >= 60 && s.bossFirstTry <= 88, 'first try ' + s.bossFirstTry);
  assert.ok(s.boss.lv21.win > s.boss.lv21FrostFirst.win + 40, 'Spark first matters');
  assert.ok(s.boss.lv21.win > s.boss.lv21NoCombo.win + 40, 'combos matter');
  assert.ok(s.boss.lv24.win >= s.boss.lv21.win + 10 && s.boss.lv21.win >= s.boss.lv20.win + 25, 'farming helps');
});
