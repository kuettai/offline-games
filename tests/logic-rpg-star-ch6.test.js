// Pip Star Crew chapter 6 (The Drift) play and balance, in node: a chapter 5 save carries over (Rook-7 still away, his
// level and gear kept), the bots clear the chapter (Rook-7 back, ch6done, the Gardener's Seed, no chapter 7), and a lean
// 200-run sim with the human-like bot (tools/rpg-star-ch6-sim.js): about Lv 26-27 at the Hush Core with no farming,
// clearable, and combos and levels both help.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const Sim = require('../tools/rpg-star-ch6-sim.js');
const Sim5 = require('../tools/rpg-star-ch5-sim.js');
const D = Sim.D;

test('ch6 hand-off: a chapter 5 save carries over; Rook-7 comes back at the Hush Core; ch6done; the end', () => {
  const st = Sim5.run(4, {}).st;
  st.dgs.c5_icevents = { boss: true };
  const rook = RPG.copy(st.heroes.rook), gold = st.gold;
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.strictEqual(RPG.nextChapter(D, back), 'c6_intro');
  assert.strictEqual(back.map.id, 'ch6'); assert.strictEqual(back.ch, 6); assert.strictEqual(back.gold, gold);
  RPG.sceneEnd(D, back, 'c6_intro');
  assert.deepStrictEqual(back.party, ['kip', 'oda', 'bex', 'lumo']);
  assert.ok(back.heroes.rook.away && back.heroes.rook.lv === rook.lv);
  const r = Sim.run(4, {});
  assert.ok(r.clear, 'seed 4 clears');
  assert.ok(r.st.flags.ch6done && r.st.items.c6_gardenseed === 1 && r.st.party.includes('rook') && !r.st.heroes.rook.away);
  assert.ok(r.st.heroes.rook.lv >= D.heroes.rook.back);
  assert.strictEqual(RPG.nextMap(D, r.st), null, 'no chapter 7');
  assert.strictEqual(RPG.chapterEnd(D, r.st).title, 'The End');
  assert.ok(RPG.credits(D, r.st).length >= 3);
});

test('ch6 balance (lean, 200 runs): Lv 26-27 at the Hush Core with no farming, clearable; combos and levels help', () => {
  process.env.NOBOSS = '1';
  const s = Sim.sum(Sim.main(200), 100);
  delete process.env.NOBOSS;
  assert.ok(s.lvAtBoss >= 26 && s.lvAtBoss <= 27.5, 'Lv ' + s.lvAtBoss);
  assert.ok(s.clear >= 82, 'clear ' + s.clear);
  assert.ok(s.bossFirstTry >= 60 && s.bossFirstTry <= 92, 'first try ' + s.bossFirstTry);
  const b25 = Sim.boss(100, 25, {}), b28 = Sim.boss(100, 28, {}), nc = Sim.boss(100, 26, { combos: false }), b26 = Sim.boss(100, 26, {});
  assert.ok(b28.win >= b25.win + 20, 'levels help: ' + b25.win + ' -> ' + b28.win);
  assert.ok(b26.win >= nc.win + 30, 'combos matter: ' + nc.win + ' vs ' + b26.win);
});
