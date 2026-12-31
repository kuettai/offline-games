// RPG engine tests for engine/party.js and the ch2 engine items: joins (level rule), guests (no EXP, no combo,
// fixed gear), leaving (gear back to the bag), the next chapter (everything kept, only once cleared), per-chapter
// end words, a big move that needs several parts, skills on every foe (target 'foes'), Cover, a town's own Job Board,
// and a won-place job that still counts after the map changed. Uses the Pip Star Crew data (chapters 1 and 2).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = JSON.parse(JSON.stringify(require('../games/rpg/scenario/star/index.js').data));

function party(lv) {
  const st = RPG.newGame(D, 'p' + lv);
  for (const h of st.party) st.heroes[h].lv = lv;
  RPG.rest(D, st);
  return st;
}
function strip(list) { return list.map(([hero, act]) => ({ hero, act })); }

test('join: level is max(join level, party average - 1); full HP, EN and uses; joining twice does nothing', () => {
  const st = party(4);
  RPG.join(D, st, 'bex', false);
  assert.strictEqual(st.heroes.bex.lv, D.heroes.bex.join);
  const st2 = party(12);
  const h = RPG.join(D, st2, 'bex', false);
  assert.strictEqual(h.lv, 11);
  assert.strictEqual(h.hp, RPG.heroStats(D, st2, 'bex').hp);
  assert.ok(h.uses.wildswing > 0);
  RPG.join(D, st2, 'bex', false);
  assert.deepStrictEqual(st2.party, ['kip', 'oda', 'bex']);
});

test('guests: join at their level, get no EXP, cannot change gear, and never fire a combo', () => {
  const st = party(6);
  RPG.join(D, st, 'mara', true);
  assert.ok(RPG.isGuest(st, 'mara'));
  assert.strictEqual(st.heroes.mara.lv, D.heroes.mara.join);
  RPG.addExp(D, st, 100000);
  assert.strictEqual(st.heroes.mara.lv, D.heroes.mara.join);
  assert.strictEqual(st.heroes.mara.exp, 0);
  st.bag.push('dunemail');
  assert.strictEqual(RPG.equip(D, st, 'mara', st.bag.length - 1), false);
  assert.strictEqual(RPG.unequip(D, st, 'mara', 'weapon'), false);
  // a test combo with a guest's skill as one part never fires; the same pair fires once she is a plain hero
  D.combos.test = { name: 'Test', parts: ['towline', 'snap'], mult: 2 };
  const pair = (b) => strip([['mara', { type: 'skill', tech: 'towline', target: b.foes[0].uid }], ['kip', { type: 'tech', tech: 'snap', target: b.foes[0].uid }]]);
  let b = RPG.startFight(D, st, 'g2_hop3');
  assert.ok(!RPG.playRound(D, st, b, pair(b)).some((e) => e.t === 'combo'));
  st.heroes.mara.guest = false; RPG.rest(D, st);
  b = RPG.startFight(D, st, 'g2_hop3');
  assert.ok(RPG.playRound(D, st, b, pair(b)).some((e) => e.t === 'combo'));
  st.heroes.mara.guest = true;
  delete D.combos.test;
});

test('leave: a hero\'s gear goes back to the bag; a guest just goes', () => {
  const st = party(8);
  RPG.join(D, st, 'bex', false); RPG.join(D, st, 'mara', true);
  const bag = st.bag.length;
  RPG.leave(D, st, 'mara');
  assert.ok(!st.heroes.mara && !st.party.includes('mara'));
  assert.strictEqual(st.bag.length, bag);
  RPG.leave(D, st, 'bex');
  assert.ok(st.bag.includes('knuckles') && st.bag.includes('ridervest'));
  assert.ok(st.heroes.bex, 'a hero who left keeps their level for a return');
  st.heroes.bex.lv = 3;
  RPG.join(D, st, 'bex', false);
  assert.strictEqual(st.heroes.bex.lv, 7);
});

test('scene gives join / guest / leave through RPG.sceneEnd', () => {
  const st = party(6);
  RPG.sceneEnd(D, st, 'wagon');
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex', 'mara']);
  RPG.sceneEnd(D, st, 'horn');
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex']);
});

test('next chapter: only once cleared; map, safe spot and chapter move; everything else is kept', () => {
  const st = party(6);
  st.gold = 321; st.items.mendgel = 5; st.book.freezelock = true; st.flags.ch1done = true; st.bag.push('coil');
  st.map.won.p6 = 1;
  assert.strictEqual(RPG.nextMap(D, st), 'ch2');
  assert.strictEqual(RPG.nextChapter(D, st), false);
  st.dgs.pumpworks = { boss: true };
  assert.ok(RPG.chapterDone(D, st));
  assert.deepStrictEqual(RPG.chapterEnd(D, st), D.maps.ch1.end);
  st.heroes.kip.hp = 1;
  RPG.jobTake(D, st, 'nightlights');
  assert.strictEqual(RPG.nextChapter(D, st), 'ch2intro');
  assert.strictEqual(st.map.id, 'ch2'); assert.strictEqual(st.ch, 2); assert.strictEqual(st.map.at, 'q0');
  assert.deepStrictEqual(st.safe, { place: 'q0' });
  assert.strictEqual(st.gold, 321); assert.strictEqual(st.items.mendgel, 5); assert.ok(st.book.freezelock && st.flags.ch1done);
  assert.ok(st.bag.includes('coil'));
  assert.strictEqual(st.heroes.kip.hp, RPG.heroStats(D, st, 'kip').hp);
  assert.strictEqual(RPG.jobState(D, st, 'nightlights'), 'ready', 'a won place on the old map still counts');
  assert.strictEqual(RPG.nextMap(D, st), 'ch3');
  assert.strictEqual(RPG.chapterEnd(D, st).text, D.maps.ch2.end.text);
  assert.strictEqual(RPG.nextMap(D, { map: { id: 'ch3' } }), 'ch4');
  assert.strictEqual(RPG.nextMap(D, { map: { id: 'ch4' } }), 'ch5');
  assert.strictEqual(RPG.nextMap(D, { map: { id: 'ch5' } }), 'ch6');
  assert.strictEqual(RPG.nextMap(D, { map: { id: 'ch6' } }), null, 'chapter 6 is the last one');
  // the save survives a round trip
  assert.strictEqual(RPG.loadSave(D, RPG.saveText(st)).map.id, 'ch2');
});

test('big move with several makers: breaking any one stops it', () => {
  const st = party(10);
  RPG.join(D, st, 'bex', false);
  for (const id of ['stormwing', 'veilwing']) {
    const b = RPG.startFight(D, st, 'g2_queen');
    b.round = 3;
    assert.strictEqual(RPG.bigCountdown(D, b), 3);
    b.foes.find((f) => f.id === id).down = true;
    assert.strictEqual(RPG.bigCountdown(D, b), null, id);
  }
  assert.ok(RPG.check(D).length === 0);
});

test('a skill with target foes hits every foe up (Roar)', () => {
  const st = party(9);
  RPG.join(D, st, 'bex', false);
  const b = RPG.startFight(D, st, 'g2_hop3');
  const ev = RPG.playRound(D, st, b, strip([['bex', { type: 'skill', tech: 'roar' }]]));
  const hit = new Set(ev.filter((e) => e.t === 'hit' && e.hero === 'bex').map((e) => e.foe));
  assert.strictEqual(hit.size, 3);
  assert.strictEqual(st.heroes.bex.uses.roar, D.techs.roar.uses - 1);
});

test('Cover: hits meant for the ally go to the one covering, for its rounds; not on yourself; all-hits still spread', () => {
  const st = party(9);
  RPG.join(D, st, 'bex', false);
  st.heroes.bex.lv = 9; RPG.rest(D, st);
  const b = RPG.startFight(D, st, 'g2_scorp2');   // Pinch hits the front hero (kip)
  let ev = RPG.playRound(D, st, b, strip([['bex', { type: 'skill', tech: 'stepin', target: 'kip' }], ['kip', { type: 'guard' }], ['oda', { type: 'guard' }]]));
  const fh = ev.filter((e) => e.t === 'fhit');
  assert.ok(fh.length && fh.every((e) => e.hero === 'bex'), JSON.stringify(fh));
  assert.ok(ev.some((e) => e.t === 'cover' && e.hero === 'bex' && e.ally === 'kip'));
  assert.ok(RPG.logLine(D, b, ev.find((e) => e.t === 'cover')).includes('Bex'));
  ev = RPG.playRound(D, st, b, strip([['kip', { type: 'guard' }], ['oda', { type: 'guard' }], ['bex', { type: 'guard' }]]));
  ev = RPG.playRound(D, st, b, strip([['kip', { type: 'guard' }], ['oda', { type: 'guard' }], ['bex', { type: 'guard' }]]));
  assert.ok(!ev.some((e) => e.t === 'cover'), 'cover ends after its rounds');
  const b2 = RPG.startFight(D, st, 'g2_scorp2');
  ev = RPG.playRound(D, st, b2, strip([['bex', { type: 'skill', tech: 'stepin', target: 'bex' }]]));
  assert.ok(ev.some((e) => e.t === 'skip' && e.why === 'self'));
});

test('a town lists only its own jobs on the Job Board', () => {
  const st = party(5);
  RPG.townEnter(D, st, 'wellspring');
  assert.deepStrictEqual(RPG.townJobs(D, st).sort(), ['kite', 'ranch', 'water']);
  RPG.dgLeave(D, st);
  RPG.townEnter(D, st, 'ember');
  assert.ok(!RPG.townJobs(D, st).includes('water'));
  assert.ok(RPG.townJobs(D, st).includes('lostgoggles'));
});
