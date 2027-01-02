// Sell all (engine/gear.js): a whole stack at once, and every junk stack at once (Star Crew, Ribbon).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const SETS = { star: require('../games/rpg/scenario/star/index.js').data, ribbon: require('../games/rpg/scenario/ribbon/index.js').data };

for (const [name, D] of Object.entries(SETS)) {
  test(name + ': junk items are only for selling (no use, not key, not a job need, priced)', () => {
    const junk = Object.keys(D.items).filter((id) => D.items[id].junk);
    assert.ok(junk.length > 20, 'junk list is there');
    const st = RPG.newGame(D, 'junk');
    for (const id of junk) {
      const x = D.items[id];
      assert.ok(!x.use && !x.key && !x.book && !x.fight && !x.heal && !x.en && !x.raise, id + ' has no other use');
      assert.ok(x.price > 1, id + ' sells for something');
      assert.ok(!RPG.jobWants(D, st, id), id + ' is no job need');
      assert.ok(!D.gear[id], id + ' is not gear');
    }
  });
}

test('sellAll: sells the whole stack for n x the single price; refuses key items', () => {
  const D = SETS.star, st = RPG.newGame(D, 'sa');
  st.gold = 0; st.items.scrap = 10; st.items.goggles = 1; st.items.mendgel = 3;
  assert.deepStrictEqual(RPG.sellAll(D, st, 'scrap'), { n: 10, gold: 10 * RPG.sellPrice(D, 'scrap') });
  assert.strictEqual(st.items.scrap, 0);
  assert.strictEqual(st.gold, 50);
  assert.deepStrictEqual(RPG.sellAll(D, st, 'goggles'), { n: 0, gold: 0 });
  assert.strictEqual(st.items.goggles, 1, 'key item kept');
  assert.strictEqual(RPG.sellAll(D, st, 'mendgel').n, 3, 'a battle item may go by hand');
  assert.deepStrictEqual(RPG.sellAll(D, st, 'nope'), { n: 0, gold: 0 });
});

test('junkTotal / sellJunk: every junk stack, nothing else; key and job-need items stay', () => {
  const D = SETS.ribbon, st = RPG.newGame(D, 'sj');
  st.gold = 0; st.items = { c1_crest: 5, c2_crabshell: 2, c3_lampoil: 4, c1_bell: 1, salve: 3 };
  const want = 5 * RPG.sellPrice(D, 'c1_crest') + 2 * RPG.sellPrice(D, 'c2_crabshell');
  assert.deepStrictEqual(RPG.junkTotal(D, st), { n: 7, gold: want });
  assert.deepStrictEqual(RPG.sellJunk(D, st), { n: 7, gold: want });
  assert.strictEqual(st.gold, want);
  assert.deepStrictEqual(st.items, { c1_crest: 0, c2_crabshell: 0, c3_lampoil: 4, c1_bell: 1, salve: 3 });
  assert.ok(!RPG.canSellAll(D, st, 'c3_lampoil'), 'Lamp Oil: the lamps job wants 3');
  assert.strictEqual(RPG.sellAll(D, st, 'c3_lampoil').n, 0);
  st.jobs.c3_lamps = 'done';
  assert.ok(RPG.canSellAll(D, st, 'c3_lampoil'), 'after the job it may go');
  assert.deepStrictEqual(RPG.junkTotal(D, st), { n: 0, gold: 0 });
  assert.deepStrictEqual(RPG.sellJunk(D, st), { n: 0, gold: 0 });
});

test('sellAllOn: rules.enableJunkSellAll is on when missing, off only when false (Knights24)', () => {
  assert.ok(RPG.sellAllOn(SETS.star) && RPG.sellAllOn(SETS.ribbon), 'Star Crew and Ribbon set nothing: on');
  assert.ok(SETS.star.rules.enableJunkSellAll === undefined && SETS.ribbon.rules.enableJunkSellAll === undefined);
  assert.ok(RPG.sellAllOn({}) && RPG.sellAllOn({ rules: {} }) && RPG.sellAllOn({ rules: { enableJunkSellAll: true } }));
  assert.ok(!RPG.sellAllOn({ rules: { enableJunkSellAll: false } }));
  assert.strictEqual(require('../games/rpg/k24/index.js').k24D.rules.enableJunkSellAll, false, 'Knights24 turns it off');
});
