// RPG-RULES.md (owner play test 2027-01-01): heal spots recharge, inns cost gold, won fight stops re-fight 30% of
// passes (seeded), item lines, locks opened from another room, side paths on the route, old saves still load.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const SCEN = { star: require('../games/rpg/scenario/star/index.js').data, ribbon: require('../games/rpg/scenario/ribbon/index.js').data };

test('rules 6: a camp heals once, then needs 3 won fights; a new chapter makes it ready', () => {
  const D = SCEN.star, st = RPG.newGame(D, 'r6');
  const key = RPG.healKey(st, 'map', 'q0');
  st.heroes.kip.hp = 1;
  assert.deepStrictEqual(RPG.healUse(D, st, key), { healed: true, wait: 3 });
  assert.strictEqual(st.heroes.kip.hp, RPG.heroStats(D, st, 'kip').hp);
  st.heroes.kip.hp = 1;
  assert.deepStrictEqual(RPG.healUse(D, st, key), { healed: false, wait: 3 });
  assert.strictEqual(st.heroes.kip.hp, 1);
  const b = RPG.startFight(D, st, Object.keys(D.groups)[0]);
  b.foes.forEach((f) => { f.down = true; f.hp = 0; });
  RPG.finishFight(D, st, b); RPG.countWin(D, st); RPG.countWin(D, st);
  assert.strictEqual(st.wins, 3);
  assert.strictEqual(RPG.healWait(D, st, key), 0);
  assert.strictEqual(RPG.healUse(D, st, key).healed, true);
  RPG.healReset(D, st);
  assert.strictEqual(RPG.healWait(D, st, key), 0);
});

test('rules 6: inns cost gold (10 x chapter, or the town\'s inn); short of gold, no rest', () => {
  const D = SCEN.ribbon, st = RPG.newGame(D, 'inn');
  st.ch = 2; st.gold = 25; st.heroes[st.party[0]].hp = 1;
  assert.strictEqual(RPG.innCost(D, st), 20);
  assert.strictEqual(RPG.innPay(D, st), true);
  assert.strictEqual(st.gold, 5);
  assert.strictEqual(st.heroes[st.party[0]].hp, RPG.heroStats(D, st, st.party[0]).hp);
  st.heroes[st.party[0]].hp = 1;
  assert.strictEqual(RPG.innPay(D, st), false);
  assert.strictEqual(st.heroes[st.party[0]].hp, 1);
  assert.strictEqual(RPG.innCost({ towns: { t: { inn: 7 } } }, st, 't'), 7);
});

test('rules 6: a dungeon camp and pad heal once, then recharge; the camp still saves', () => {
  for (const [name, D] of Object.entries(SCEN)) {
    const id = Object.keys(D.dungeons).find((g) => D.dungeons[g].rooms.some((R) => R.camp));
    const st = RPG.newGame(D, 'dgc'), ri = D.dungeons[id].rooms.findIndex((R) => R.camp), R = D.dungeons[id].rooms[ri];
    RPG.dgEnter(D, st, id);
    st.dg.room = ri;
    const free = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [R.camp[0] + dx, R.camp[1] + dy]).find(([x, y]) => RPG.dgFree(D, st, x, y));
    st.dg.x = free[0]; st.dg.y = free[1]; st.dg.face = null;
    const first = RPG.dgAct(D, st);
    assert.strictEqual(first.kind, 'camp', name);
    assert.strictEqual(first.healed, true, name);
    st.heroes[st.party[0]].hp = 1; st.safe = null;
    const again = RPG.dgAct(D, st);
    assert.strictEqual(again.healed, false, name);
    assert.ok(st.safe && st.safe.dg, name + ': saved anyway');
    assert.strictEqual(st.heroes[st.party[0]].hp, 1, name);
  }
});

test('rules 7: a won fight stop starts a fight on about 30% of passes, the same roll after a reload', () => {
  const D = SCEN.star;
  let hits = 0, n = 0;
  for (let i = 0; i < 100; i++) {
    const st = RPG.newGame(D, 'p' + i);
    for (let k = 0; k < 10; k++) { n++; if (RPG.refightRoll(D, st, 'q1')) hits++; }
  }
  assert.ok(hits / n > 0.25 && hits / n < 0.35, 'rate ' + hits / n);
  const a = RPG.newGame(D, 'same'), b = RPG.newGame(D, 'same');
  const ra = [1, 2, 3, 4, 5].map(() => RPG.refightRoll(D, a, 'q2'));
  const rb = [1, 2, 3, 4, 5].map(() => RPG.refightRoll(D, b, 'q2'));
  assert.deepStrictEqual(ra, rb);
  assert.strictEqual(a.map.pass.q2, 5);
  assert.strictEqual(RPG.refightPct({ rules: { refight: 50 } }), 50);
});

test('rules 2: every fight item in both scenarios has a short line saying what it does', () => {
  for (const [name, D] of Object.entries(SCEN)) {
    Object.keys(D.items).filter((i) => D.items[i].use).forEach((i) => {
      const s = RPG.itemLine(D, i);
      assert.ok(s && s.length <= 60, name + ' ' + i + ': ' + s);
    });
  }
  const D = { items: { a: { heal: 25, cure: true, use: true }, b: { raise: 30, use: true }, c: { en: 6, use: true } } };
  assert.strictEqual(RPG.itemLine(D, 'a'), 'Heal 25 HP, clear bad status · one ally');
  assert.strictEqual(RPG.itemLine(D, 'b'), 'Revive a fallen ally at 30% HP');
  assert.strictEqual(RPG.itemLine(D, 'c'), 'EN +6 · one ally');
});

test('rules 4: an L lock opens only when its flag is set by a lever or key in another room', () => {
  const D = { towns: {}, dungeons: { t: { rooms: [
    { name: 'A', start: [1, 1], tiles: ['####', '#.L#', '#.D#', '####'], doors: [{ at: [2, 2], to: 1, toAt: [1, 1] }], locks: [{ at: [2, 1], flag: 'k', hint: 'Locked.' }] },
    { name: 'B', tiles: ['####', '#..#', '####'], levers: { l: { at: [2, 1], flag: 'k', text: 'Clunk.' } } }
  ] } }, techs: {}, items: {}, groups: {} };
  const st = { flags: {}, dgs: {}, opened: {}, party: [], heroes: {} };
  RPG.dgEnter(D, st, 't');
  assert.strictEqual(RPG.dgTile(D, st, 2, 1), 'L');
  assert.strictEqual(RPG.dgFree(D, st, 2, 1), false);
  st.dg.face = 'right';
  assert.strictEqual(RPG.dgAct(D, st).kind, 'locked');
  st.dg.room = 1; st.dg.x = 1; st.dg.y = 1; st.dg.face = 'right';
  assert.deepStrictEqual(RPG.dgAct(D, st), { kind: 'lever', text: 'Clunk.' });
  st.dg.room = 0;
  assert.strictEqual(RPG.dgTile(D, st, 2, 1), '.');
  assert.deepStrictEqual(Check.lockRules(D), []);
  D.dungeons.t.rooms[0].levers = D.dungeons.t.rooms[1].levers; delete D.dungeons.t.rooms[1].levers;
  assert.deepStrictEqual(Check.lockRules(D), ['t room 0: lock flag k is set in the same room']);
});

test('rules 5: a same-row side path can be walked (a loop or plaza); older maps have none', () => {
  const D = { maps: { m: { start: 'a', boss: 'c', places: { a: { row: 0, x: 0.2, kind: 'camp' }, b: { row: 0, x: 0.8, kind: 'chest' }, c: { row: 1, x: 0.5, kind: 'dungeon' } }, links: [['a', 'b'], ['a', 'c']] } } };
  const st = { map: { id: 'm', at: 'a', seen: { a: true }, won: {} }, items: {} };
  assert.deepStrictEqual(RPG.nextPlaces(D, st).sort(), ['b', 'c']);
});

test('old saves (no wins, heal, pass) still load and play', () => {
  const D = SCEN.star, st = RPG.newGame(D, 'old');
  delete st.wins; delete st.heal; delete st.map.pass;
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.ok(back);
  assert.strictEqual(RPG.healWait(D, back, RPG.healKey(back, 'map', 'q0')), 0);
  assert.strictEqual(typeof RPG.refightRoll(D, back, 'q1'), 'boolean');
});

test('fix round 1: a lost fight is never cheaper than an inn; at 0 gold the crew wakes at half HP, not full', () => {
  const D = SCEN.star, st = RPG.newGame(D, 'lose');
  st.ch = 2; st.gold = 300; st.heroes.kip.hp = 1;
  assert.deepStrictEqual(RPG.loseWake(D, st), { paid: 60, rested: true });
  assert.strictEqual(st.gold, 240);
  assert.strictEqual(st.heroes.kip.hp, RPG.heroStats(D, st, 'kip').hp);
  st.gold = 15; st.heroes.kip.hp = 0; st.heroes.kip.down = true; st.heroes.oda.hp = RPG.heroStats(D, st, 'oda').hp - 1; st.heroes.kip.en = 0;
  assert.deepStrictEqual(RPG.loseWake(D, st), { paid: 3, rested: false });
  assert.strictEqual(st.gold, 12);
  assert.strictEqual(st.heroes.kip.down, false);
  assert.strictEqual(st.heroes.kip.hp, Math.round(RPG.heroStats(D, st, 'kip').hp / 2));
  assert.strictEqual(st.heroes.kip.en, 0, 'EN as it was');
  assert.strictEqual(st.heroes.oda.hp, RPG.heroStats(D, st, 'oda').hp - 1, 'no one loses HP they had');
  st.gold = 0; st.heroes.kip.hp = 1;
  RPG.lose(D, st);
  assert.ok(st.heroes.kip.hp < RPG.heroStats(D, st, 'kip').hp, 'no free full heal at 0 gold');
});
