// RPG engine tests (games/rpg/engine). A tiny fake scenario for the rules, no Star data:
// hit% / crit% clamps and crit damage, techs never miss, status land%, the EXP curve and level-ups, combo adjacency
// (both orders, ordered combos, split by a pin or a Guard, Daze breaks it, always lands), boss parts and countdown,
// gear, route visibility, dungeon paths, the story player state machine, save / load and same rolls on reload.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');

const ROOT = path.join(__dirname, '..');
function fake() {
  return {
    heroes: {
      a: { name: 'A', base: { hp: 40, atk: 10, def: 3, aim: 14, dodge: 8, will: 2, en: 20 }, grow: { hp: 5, atk: 2, def: 1, aim: 1, dodge: 1, en: 1 }, learn: [[1, 'ice'], [3, 'zap']], gear: { weapon: 'w1' } },
      b: { name: 'B', base: { hp: 40, atk: 8, def: 3, aim: 10, dodge: 8, will: 2, en: 20 }, grow: { hp: 5, atk: 1, def: 1 }, learn: [[1, 'shield'], [1, 'heal']], gear: {} }
    },
    techs: {
      ice: { name: 'Ice', kind: 'tech', el: 'ice', cost: 3, power: 10, target: 'foe' }, zap: { name: 'Zap', kind: 'tech', el: 'zap', cost: 3, power: 10, target: 'foe' },
      ice2: { name: 'Ice II', kind: 'tech', el: 'ice', cost: 7, power: 20, base: 'ice', target: 'foe' },
      shield: { name: 'Shield', kind: 'tech', cost: 2, buff: 'half', rounds: 1, target: 'hero' }, heal: { name: 'Heal', kind: 'tech', cost: 3, heal: 10, target: 'hero' }
    },
    combos: { lock: { name: 'Lock', parts: ['ice', 'shield'], mult: 1.5, effect: 'freeze', rounds: 2 }, order: { name: 'Ordered', parts: ['zap', 'heal'], first: 'zap', mult: 2 } },
    status: { daze: { name: 'Daze', rounds: 1 }, burn: { name: 'Burn', rounds: 3, pct: 5 }, frozen: { name: 'Frozen', rounds: 2 } },
    foes: {
      blob: { name: 'Blob', lv: 2, hp: 30, atk: 6, def: 2, aim: 10, dodge: 8, el: { ice: 1.5 }, gold: 5, drop: ['gel'], moves: [{ name: 'Hit', power: 1, target: 'front' }] },
      fast: { name: 'Fast', lv: 1, hp: 10, atk: 5, def: 0, aim: 10, dodge: 8, fast: 1, moves: [{ name: 'Hit', power: 1, target: 'front' }] },
      core: { name: 'Core', lv: 5, hp: 100, atk: 8, def: 2, aim: 10, dodge: 4, part: true, core: true, boss: true, moves: [{ name: 'Slam', power: 1, target: 'front' }] },
      arm: { name: 'Arm', lv: 5, hp: 40, atk: 8, def: 2, aim: 10, dodge: 4, part: true, hard: 0.5, exp: 0, moves: [{ name: 'Jab', power: 1, target: 'front' }] },
      puff: { name: 'Puff', lv: 1, hp: 5, atk: 1, def: 0, aim: 1, dodge: 0, moves: [{ name: 'Puff', power: 1, target: 'front' }] }
    },
    groups: { g1: { foes: ['blob'] }, g2: { foes: ['blob', 'fast'] }, gb: { foes: ['core', 'arm'], boss: 'bb' } },
    bosses: { bb: { name: 'BB', big: { name: 'Boom', at: 5, every: 3, warn: 3, pct: 50, needs: 'arm' }, spawn: { part: 'core', below: 50, foe: 'puff', max: 2 } } },
    items: { gel: { name: 'Gel', heal: 20, cure: true, price: 10, use: true } },
    gear: { w1: { name: 'Stick', slot: 'weapon', atk: 2, price: 10 }, w2: { name: 'Club', slot: 'weapon', atk: 5, price: 30, who: ['a'] }, c1: { name: 'Charm', slot: 'charm', en: 3, price: 20 } },
    maps: { m: { name: 'M', start: 's', boss: 'e', main: ['sc'], places: {
      s: { row: 0, x: 0.5, kind: 'town', name: 'Town' }, q: { row: 1, x: 0.5, kind: 'scene', scene: 'sc', name: 'Q' },
      l: { row: 2, x: 0.2, kind: 'fight', group: 'g1', name: 'L' }, r: { row: 2, x: 0.8, kind: 'chest', chest: { items: ['gel'] }, name: 'R' },
      c: { row: 3, x: 0.5, kind: 'camp', name: 'C' }, e: { row: 4, x: 0.5, kind: 'dungeon', dungeon: 'd', name: 'D' } },
      links: [['s', 'q'], ['q', 'l'], ['q', 'r'], ['l', 'c'], ['r', 'c'], ['c', 'e']] } },
    dungeons: { d: { name: 'D', rooms: [
      { name: 'R0', start: [1, 3], exit: [1, 4], tiles: ['#D###', '#...#', '#.#.#', '#...#', '#E###'], doors: [{ at: [1, 0], to: 1, toAt: [1, 1] }],
        foes: [{ id: 'f', group: 'g1', route: [[3, 1], [3, 2], [3, 3], [3, 2]], sight: 0 }], chests: { k: { at: [3, 3], items: ['gel'], gold: 5 } } },
      { name: 'R1', start: [1, 1], tiles: ['#####', '#..X#', '#GG##', '#...#', '#####'], sw: { at: [3, 3] }, chests: {} }] } },
    scenes: { sc: { bg: 'x', main: true, actors: { a: { at: 0.3 }, b: { at: 0.7, from: 1 } }, lines: [{ who: 'a', pose: 'sad', text: 'Hello there.' }, { who: 'b', text: 'Hi.' }], gives: { book: ['lock'] } } },
    jobs: {}, shops: {},
    exp: { a: 12, b: 2.4, fa: 6, fb: 1.7, boss: 10 }, rules: { combos: true },
    start: { chapter: 1, map: 'm', party: ['a', 'b'], gold: 10, items: { gel: 1 } }
  };
}
const fixedR = (vals) => { let i = 0; return () => vals[i++ % vals.length]; };

test('hit%, crit%, status land% clamp to the design ranges; crit is x1.6 and ignores half DEF', () => {
  assert.strictEqual(RPG.hitPct(14, 10), 93);
  assert.strictEqual(RPG.hitPct(0, 40), 60);
  assert.strictEqual(RPG.hitPct(40, 0), 98);
  assert.strictEqual(RPG.critPct(14), 6);
  assert.strictEqual(RPG.critPct(0), 3);
  assert.strictEqual(RPG.critPct(200), 20);
  assert.strictEqual(RPG.landPct(50, 3), 41);
  assert.strictEqual(RPG.landPct(10, 9), 10);
  assert.strictEqual(RPG.landPct(200, 0), 90);
  assert.strictEqual(RPG.hitDamage(12, 8, false), 8);
  assert.strictEqual(RPG.hitDamage(12, 8, true), Math.round((12 - 2) * 1.6));
  assert.deepStrictEqual(RPG.rollHit(fixedR([0.99]), { aim: 10, atk: 9 }, { dodge: 10, def: 2 }), { hit: false, crit: false, dmg: 0 });
  assert.strictEqual(RPG.rollHit(fixedR([0, 0]), { aim: 10, atk: 9 }, { dodge: 10, def: 2 }).crit, true);
});

test('measured odds over many rolls sit near hit% and crit%', () => {
  const r = RPG.rng(7);
  let hit = 0, crit = 0;
  const N = 20000;
  for (let i = 0; i < N; i++) { const x = RPG.rollHit(r, { aim: 14, atk: 10 }, { dodge: 10, def: 0 }); if (x.hit) hit++; if (x.crit) crit++; }
  assert.ok(Math.abs(hit / N - 0.93) < 0.01, 'hit ' + hit / N);
  assert.ok(Math.abs(crit / hit - 0.06) < 0.01, 'crit ' + crit / hit);
});

test('techs never miss and never crit, with element weak / resist', () => {
  const D = fake(), st = RPG.newGame(D, 's');
  for (let k = 0; k < 50; k++) {
    const b = RPG.startFight(D, st, 'g1');
    const ev = RPG.playRound(D, st, b, [{ hero: 'a', act: { type: 'tech', tech: 'ice', target: b.foes[0].uid } }, { hero: 'b', act: { type: 'guard' } }]);
    const t = ev.find((e) => e.t === 'tech');
    assert.strictEqual(t.dmg, RPG.techDamage(10, 1, 1.5));
    assert.ok(!('miss' in t) && !t.crit);
    RPG.rest(D, st);
  }
});

test('EXP curve: need(L) = round(12 L^2.4), foe EXP round(6 F^1.7), many level-ups at once, techs learned', () => {
  const D = fake();
  assert.deepStrictEqual([1, 2, 3, 4, 5, 10].map((L) => RPG.need(D, L)), [12, 63, 168, 334, 571, 3014]);
  assert.deepStrictEqual([1, 2, 3, 6, 10].map((F) => RPG.foeExp(D, F)), [6, 19, 39, 126, 301]);
  assert.strictEqual(RPG.foeExp(D, 5, true), 930);
  const st = RPG.newGame(D, 's');
  const ups = RPG.addExp(D, st, 243);
  assert.strictEqual(st.heroes.a.lv, 4);
  assert.strictEqual(st.heroes.a.exp, 0);
  assert.deepStrictEqual(ups.find((u) => u.hero === 'a').learned, ['zap']);
  assert.strictEqual(st.heroes.a.hp, 40 + 15);
  // farming pays the same every time: no fall-off
  const st2 = RPG.newGame(D, 's'); RPG.addExp(D, st2, 6); RPG.addExp(D, st2, 6);
  assert.strictEqual(st2.heroes.a.lv, 2);
});

test('combos: adjacency in either order, any tier, ordered combos, split by a pin or a Guard', () => {
  const D = fake();
  const s = (x, y) => [{ hero: 'a', act: x }, { hero: 'b', act: y }];
  const ice = { type: 'tech', tech: 'ice' }, ice2 = { type: 'tech', tech: 'ice2' }, sh = { type: 'tech', tech: 'shield' };
  assert.strictEqual(RPG.findCombos(D, s(ice, sh))[0].id, 'lock');
  assert.strictEqual(RPG.findCombos(D, s(sh, ice))[0].id, 'lock');
  assert.strictEqual(RPG.findCombos(D, s(ice2, sh))[0].id, 'lock');
  assert.strictEqual(RPG.findCombos(D, [s(ice, sh)[0], { pin: 1 }, s(ice, sh)[1]]).length, 0);
  assert.strictEqual(RPG.findCombos(D, s(ice, { type: 'guard' })).length, 0);
  assert.strictEqual(RPG.findCombos(D, s({ type: 'tech', tech: 'zap' }, { type: 'tech', tech: 'heal' }))[0].state, 'yes');
  assert.strictEqual(RPG.findCombos(D, s({ type: 'tech', tech: 'heal' }, { type: 'tech', tech: 'zap' }))[0].state, 'order');
});

test('combos are a scenario switch: off by default, no combo joins and no combo card rows', () => {
  const D = fake(); delete D.rules;
  assert.ok(!RPG.combosOn(D));
  const st = RPG.newGame(D, 's'), b = RPG.startFight(D, st, 'g1');
  assert.deepStrictEqual(RPG.findCombos(D, [{ hero: 'a', act: { type: 'tech', tech: 'ice' } }, { hero: 'b', act: { type: 'tech', tech: 'shield' } }]), []);
  const ev = RPG.playRound(D, st, b, [{ hero: 'a', act: { type: 'tech', tech: 'ice', target: 1 } }, { hero: 'b', act: { type: 'tech', tech: 'shield', target: 'a' } }]);
  assert.ok(!ev.some((e) => e.t === 'combo') && ev.some((e) => e.t === 'tech') && !st.book.lock, 'two plain techs, no combo');
  assert.ok(!RPG.techInfo(D, st, 'a', 'ice').rows.some((r) => r[0] === 'Combo'));
  D.rules = { combos: true };
  assert.strictEqual(RPG.findCombos(D, [{ hero: 'a', act: { type: 'tech', tech: 'ice' } }, { hero: 'b', act: { type: 'tech', tech: 'shield' } }])[0].id, 'lock');
});

test('a combo always lands, freezes, frozen foes skip and take double Hits; Daze breaks it; a pin splits it', () => {
  const D = fake(), st = RPG.newGame(D, 's');
  const b = RPG.startFight(D, st, 'g1');
  const ev = RPG.playRound(D, st, b, [{ hero: 'a', act: { type: 'tech', tech: 'ice', target: 1 } }, { hero: 'b', act: { type: 'tech', tech: 'shield', target: 'a' } }]);
  const c = ev.find((e) => e.t === 'combo');
  assert.ok(c && c.first && c.dmg === Math.round(RPG.techDamage(10, 1, 1.5) * 1.5));
  assert.ok(st.book.lock);
  assert.ok(ev.some((e) => e.t === 'skip' && e.why === 'frozen'));
  assert.strictEqual(st.heroes.a.en, RPG.heroStats(D, st, 'a').en - 3);
  assert.strictEqual(st.heroes.b.en, RPG.heroStats(D, st, 'b').en - 2);
  // Daze on a part's hero: no combo that round
  const st2 = RPG.newGame(D, 't'), b2 = RPG.startFight(D, st2, 'g1');
  b2.hs.a.daze = 1;
  const ev2 = RPG.playRound(D, st2, b2, [{ hero: 'a', act: { type: 'tech', tech: 'ice', target: 1 } }, { hero: 'b', act: { type: 'tech', tech: 'shield', target: 'a' } }]);
  assert.ok(!ev2.some((e) => e.t === 'combo'));
  // a fast foe's pin after slot 1 splits the pair
  const st3 = RPG.newGame(D, 'u'), b3 = RPG.startFight(D, st3, 'g2');
  const strip = RPG.fightStrip(D, b3, [{ hero: 'a', act: {} }, { hero: 'b', act: {} }]);
  assert.deepStrictEqual(strip.map((x) => x.pin ? 'pin' : x.hero), ['a', 'pin', 'b']);
  const ev3 = RPG.playRound(D, st3, b3, [{ hero: 'a', act: { type: 'tech', tech: 'ice', target: 1 } }, { hero: 'b', act: { type: 'tech', tech: 'shield', target: 'a' } }]);
  assert.ok(!ev3.some((e) => e.t === 'combo'));
  // Hits on a frozen foe: x2 and no DEF
  const st4 = RPG.newGame(D, 'v'), b4 = RPG.startFight(D, st4, 'g1');
  b4.foes[0].st.frozen = 2;
  let hitEv;
  for (let i = 0; i < 20 && !hitEv; i++) { const e = RPG.playRound(D, st4, b4, [{ hero: 'a', act: { type: 'hit', target: 1 } }, { hero: 'b', act: { type: 'guard' } }]).find((x) => x.t === 'hit' && !x.miss && !x.crit); if (e && b4.round <= 2) hitEv = e; }
  if (hitEv) assert.strictEqual(hitEv.dmg, 2 * RPG.heroStats(D, st4, 'a').atk);
});

test('boss: countdown badge, big move needs its part, hard part halves Hits, core falling ends it, spawn cap', () => {
  const D = fake(), st = RPG.newGame(D, 's'), b = RPG.startFight(D, st, 'gb');
  assert.strictEqual(b.canRun, false);
  const cds = [];
  for (let r = 1; r <= 5; r++) { cds.push(RPG.bigCountdown(D, b)); RPG.playRound(D, st, b, [{ hero: 'a', act: { type: 'guard' } }, { hero: 'b', act: { type: 'guard' } }]); RPG.rest(D, st); }
  assert.deepStrictEqual(cds, [null, 3, 2, 1, 0]);
  assert.strictEqual(RPG.bigCountdown(D, b), 2);   // every 3: next at round 8
  b.foes[1].hp = 0; b.foes[1].down = true;
  assert.strictEqual(RPG.bigCountdown(D, b), null);
  // spawn under 50%, at most 2
  b.foes[0].hp = 40;
  for (let r = 0; r < 4; r++) { RPG.playRound(D, st, b, [{ hero: 'a', act: { type: 'guard' } }, { hero: 'b', act: { type: 'guard' } }]); RPG.rest(D, st); }
  assert.strictEqual(b.foes.filter((f) => f.id === 'puff' && !f.down).length, 2);
  // hard part: Hits do half
  const st2 = RPG.newGame(D, 'h'), b2 = RPG.startFight(D, st2, 'gb');
  const ev = RPG.playRound(D, st2, b2, [{ hero: 'a', act: { type: 'hit', target: 2 } }, { hero: 'b', act: { type: 'guard' } }]).find((e) => e.t === 'hit');
  if (!ev.miss && !ev.crit) assert.strictEqual(ev.dmg, Math.round(RPG.hitDamage(RPG.heroStats(D, st2, 'a').atk, 2) * 0.5));
  // the core falls: every part falls, the fight is won
  b2.foes[0].hp = 1;
  let ev2 = [];
  for (let i = 0; i < 10 && !b2.over; i++) ev2 = RPG.playRound(D, st2, b2, [{ hero: 'a', act: { type: 'tech', tech: 'ice', target: 1 } }, { hero: 'b', act: { type: 'guard' } }]);
  assert.strictEqual(b2.over, 'win');
  assert.ok(b2.foes.every((f) => f.down));
});

test('rewards are fixed; a win gives EN +2 and lifts fallen heroes; losing costs 20% gold and goes back to safety', () => {
  const D = fake(), st = RPG.newGame(D, 's'), b = RPG.startFight(D, st, 'g1');
  b.foes[0].down = true; b.foes[0].hp = 0; b.over = 'win';
  st.heroes.b.down = true; st.heroes.a.en = 0;
  const w = RPG.finishFight(D, st, b);
  assert.deepStrictEqual([w.gold, w.exp, w.items], [5, 19, ['gel']]);
  assert.strictEqual(st.items.gel, 2);
  assert.strictEqual(st.heroes.a.en, 2 + 1);   // +2 for the win, +1 from the level-up the 19 EXP gives
  assert.ok(!st.heroes.b.down && st.heroes.b.hp === 1 + 5);   // up at 1 HP, then +5 from the level-up
  st.gold = 100; st.safe = { place: 'q' }; st.map.at = 'l';
  RPG.lose(D, st);
  assert.deepStrictEqual([st.gold, st.map.at, st.heroes.a.hp], [80, 'q', RPG.heroStats(D, st, 'a').hp]);
});

test('gear: equip swaps into the bag, compare shows the change, who-can-wear, buy and sell', () => {
  const D = fake(), st = RPG.newGame(D, 's');
  st.bag.push('w2', 'c1');
  assert.deepStrictEqual(RPG.compare(D, st, 'a', 'w2'), { atk: 3 });
  assert.ok(!RPG.equip(D, st, 'b', 0));
  assert.ok(RPG.equip(D, st, 'a', 0));
  assert.deepStrictEqual([st.heroes.a.gear.weapon, st.bag], ['w2', ['c1', 'w1']]);
  st.gold = 25;
  assert.ok(RPG.buy(D, st, 'c1') && st.gold === 5);
  assert.ok(!RPG.buy(D, st, 'w2'));
  assert.ok(RPG.sell(D, st, 0) && st.gold === 15);
});

test('route: white circles until visited, then the icon stays; walk forward or back; hand-placing rules', () => {
  const D = fake(), st = RPG.newGame(D, 's');
  assert.strictEqual(RPG.placeLook(D, st, 'l'), 'unknown');
  assert.strictEqual(RPG.placeLook(D, st, 'e'), 'dungeon');
  assert.deepStrictEqual(RPG.nextPlaces(D, st), ['q']);
  assert.ok(RPG.walk(D, st, 'q').first);
  RPG.walk(D, st, 'l');
  assert.strictEqual(RPG.placeLook(D, st, 'l'), 'fight');
  assert.strictEqual(RPG.placeLook(D, st, 'r'), 'unknown');
  assert.ok(RPG.canGo(D, st, 'q'), 'back to a seen place');
  assert.ok(!RPG.canGo(D, st, 'r'), 'no side step on the same row');
  assert.deepStrictEqual(RPG.mapPaths(D.maps.m).length, 2);
  assert.deepStrictEqual(RPG.mapRules(D, D.maps.m), []);
  const M = JSON.parse(JSON.stringify(D.maps.m)); M.main = ['zz'];
  assert.ok(RPG.mapRules(D, M).length);
});

test('dungeon: BFS path, foe routes and sight, chest stays open, switch gate, cracked wall, door, foes back on re-entry', () => {
  const D = fake(), st = RPG.newGame(D, 's');
  RPG.dgEnter(D, st, 'd');
  assert.deepStrictEqual(RPG.dgPath(D, st, 1, 1), ['up', 'up']);
  assert.deepStrictEqual(RPG.dgFoes(D, st)[0], { id: 'f', group: 'g1', x: 3, y: 1, sight: 0 });
  let r = RPG.dgStep(D, st, 'right');   // (2,3); foe steps to (3,2)
  assert.ok(r.moved && !r.fight);
  r = RPG.dgStep(D, st, 'up');          // a wall
  assert.ok(!r.moved);
  r = RPG.dgStep(D, st, 'left'); r = RPG.dgStep(D, st, 'up');   // foe at (3,2) then (3,1)
  const a = (RPG.dgStep(D, st, 'down'), RPG.dgStep(D, st, 'right'), RPG.dgAct(D, st));
  assert.strictEqual(a.kind, 'chest');
  assert.ok(st.opened['d:k']);
  assert.strictEqual(RPG.dgThing(D, st, 3, 3).done, true);
  assert.deepStrictEqual(RPG.dgChests(D, st, 'd'), [1, 1]);
  RPG.dgBeat(D, st, 'f');
  assert.strictEqual(RPG.dgFoes(D, st).length, 0);
  st.dg.x = 1; st.dg.y = 1;
  r = RPG.dgStep(D, st, 'up');
  assert.ok(r.door && st.dg.room === 1);
  assert.strictEqual(RPG.dgTile(D, st, 1, 2), 'G');
  st.dg.x = 2; st.dg.y = 1; st.dg.face = 'right';
  assert.strictEqual(RPG.dgAct(D, st).kind, 'wall');
  assert.strictEqual(RPG.dgTile(D, st, 3, 1), '.');
  RPG.dgLeave(D, st); RPG.dgEnter(D, st, 'd');
  assert.strictEqual(RPG.dgFoes(D, st).length, 1, 'foes come back');
  assert.ok(st.opened['d:k'], 'chests stay open');
});

test('story player: tap while typing finishes the line, tap again goes on, skip ends; actors and poses; gives', () => {
  const D = fake(), sc = D.scenes.sc, sp = RPG.sceneStart();
  RPG.sceneType(sc, sp, 3);
  assert.ok(RPG.sceneTyping(sc, sp));
  assert.strictEqual(RPG.sceneTap(sc, sp), 'finish');
  assert.strictEqual(sp.typed, sc.lines[0].text.length);
  assert.deepStrictEqual(RPG.sceneActors(sc, 0).map((a) => a.id + ':' + a.pose), ['a:sad']);
  assert.strictEqual(RPG.sceneTap(sc, sp), 'next');
  assert.deepStrictEqual(RPG.sceneActors(sc, 1).map((a) => a.id), ['a', 'b']);
  RPG.sceneSkip(sc, sp);
  assert.ok(sp.done);
  assert.strictEqual(RPG.sceneTap(sc, sp), null);
  const st = RPG.newGame(D, 's');
  RPG.sceneEnd(D, st, 'sc');
  assert.ok(st.seen.sc && st.book.lock);
});

test('save: round trip, unknown versions refused, a reload mid-fight gives the same rolls', () => {
  const D = fake(), st = RPG.newGame(D, 'seed1');
  st.fight = { b: RPG.startFight(D, st, 'g2') };
  const txt = RPG.saveText(st), back = RPG.loadSave(D, txt);
  assert.deepStrictEqual(back, JSON.parse(txt));
  assert.strictEqual(RPG.loadSave(D, '{"v":99}'), null);
  assert.strictEqual(RPG.loadSave(D, 'nope'), null);
  const orders = [{ hero: 'a', act: { type: 'hit', target: 1 } }, { hero: 'b', act: { type: 'hit', target: 2 } }];
  const e1 = RPG.playRound(D, st, st.fight.b, RPG.copy(orders));
  const e2 = RPG.playRound(D, back, back.fight.b, RPG.copy(orders));
  assert.deepStrictEqual(e1, e2);
});

test('scenario check: api range and bad refs are refused with the bad path', () => {
  assert.throws(() => RPG.scenario({ id: 'x', api: 9, data: fake() }), /api 9/);
  const D = fake(); D.groups.g1.foes.push('nope');
  assert.throws(() => RPG.scenario({ id: 'x', api: 1, data: D }), /groups\.g1\.foes\.1: no foes 'nope'/);
  const D2 = fake();
  assert.deepStrictEqual(RPG.check(D2), []);
});

// Engine words that a scenario id or name happens to share: a foe move's `shade: N` field (a Star scene id), the
// buff kind 'cover' (a Ribbon tech id), the ui's own 'Job Board' panel (a Ribbon person's name) and a place's
// `board` (map.boards, engine/route.js; 'board' is also a Star person id). Not content.
const FIELDS = ['shade', 'cover', 'Job Board', 'board'];
test('engine, ui, art and css name nothing from a scenario; node entry PARTS match the page tags', () => {
  const S = require('../games/rpg/scenario/star/index.js'), D = S.data, words = new Set();
  const RB = require('../games/rpg/scenario/ribbon/index.js').data;   // Pip Ember & Ribbon too (all seven chapters)
  [D, RB].forEach((X) => ['heroes', 'foes', 'items', 'gear', 'combos', 'techs', 'bosses', 'maps', 'dungeons', 'scenes', 'jobs', 'towns', 'people'].forEach((t) => {
    Object.keys(X[t] || {}).forEach((id) => { words.add(id); if (X[t][id].name) words.add(X[t][id].name); });
  }));
  FIELDS.forEach((w) => words.delete(w));   // engine field names (Ribbon CONTRACT.md) that a Star id happens to share
  const bad = [];
  for (const dir of ['engine', 'ui', 'art', 'css']) {
    for (const f of fs.readdirSync(path.join(ROOT, 'games/rpg', dir))) {
      const txt = fs.readFileSync(path.join(ROOT, 'games/rpg', dir, f), 'utf8');
      // a scenario id or name as a string, a CSS class or a property (plain English words in comments are fine)
      for (const w of words) {
        const e = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        if (new RegExp("['\"]" + e + "['\"]|[.-]" + e + '\\b').test(txt.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, ''))) bad.push(dir + '/' + f + ': ' + w);
      }
    }
  }
  assert.deepStrictEqual(bad, []);
  const page = fs.readFileSync(path.join(ROOT, 'games/pipstarcrew/index.html'), 'utf8');
  const tags = [...page.matchAll(/src="\.\.\/rpg\/engine\/([^"]+)"/g)].map((m) => m[1]);
  assert.deepStrictEqual(tags, RPG.PARTS);
  const data = [...page.matchAll(/src="\.\.\/rpg\/scenario\/star\/([^"]+)"/g)].map((m) => m[1]).filter((f) => !/^(art|cuts)\//.test(f) && f !== 'star.js');   // art and cut-scenes are page-only
  assert.deepStrictEqual(data, S.FILES);
});
