// RPG engine tests for the party order (engine/party.js: rules.lineup, RPG.setLineup, lineupSwap, lineupMove,
// lineupApply). Star Crew and Ribbon turn it on (Knights24 has its own rows, games/rpg/k24/engine/lineup.js). The order is the fight's hero slots and who acts first,
// it is saved, it survives a hero stepping away and coming back, a new join goes last, and an old save keeps its order.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = JSON.parse(JSON.stringify(require('../games/rpg/scenario/star/index.js').data));
const R = require('../games/rpg/scenario/ribbon/index.js').data;

function ch3() {   // kip, oda, bex and Lumo (who joins in chapter 3)
  const st = RPG.newGame(D, 'lineup');
  RPG.join(D, st, 'bex', false);
  RPG.join(D, st, 'lumo', false);
  RPG.rest(D, st);
  return st;
}
function firstGroup() { return Object.keys(D.groups).find((g) => !D.groups[g].boss); }

test('on for Star Crew and Ribbon (RPG-RULES 8)', () => {
  assert.strictEqual(RPG.lineupOn(D), true);
  assert.strictEqual(RPG.lineupOn(R), true);
});

test('an old save (no lineup) keeps today\'s order and loads', () => {
  const st = ch3();
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex', 'lumo']);
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.deepStrictEqual(back.party, ['kip', 'oda', 'bex', 'lumo']);
  assert.strictEqual(back.lineup, undefined);
  assert.strictEqual(RPG.lineupApply(D, back), false);
});

test('Lumo first, next to Kip: saved, and the fight starts in that order', () => {
  const st = ch3();
  assert.ok(RPG.lineupMove(D, st, 'lumo', -1));
  assert.ok(RPG.lineupMove(D, st, 'lumo', -1));
  assert.ok(RPG.lineupSwap(D, st, 'lumo', 'kip'));
  assert.deepStrictEqual(st.party, ['lumo', 'kip', 'oda', 'bex']);
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.deepStrictEqual(back.party, ['lumo', 'kip', 'oda', 'bex']);
  assert.deepStrictEqual(back.lineup, ['lumo', 'kip', 'oda', 'bex']);
  const b = RPG.startFight(D, back, firstGroup());
  back.fight = { b };
  assert.deepStrictEqual(Object.keys(b.hs), ['lumo', 'kip', 'oda', 'bex']);
  // the round's strip (no fast foes, no Chill) keeps that order: Lumo acts first
  const strip = RPG.fightStrip(D, b, back.party.map((h) => ({ hero: h, act: { type: 'guard' } })));
  assert.deepStrictEqual(strip.filter((s) => s.hero).map((s) => s.hero).slice(0, 4), ['lumo', 'kip', 'oda', 'bex']);
  // no change in a fight
  assert.strictEqual(RPG.lineupSwap(D, back, 'kip', 'oda'), false);
  assert.deepStrictEqual(back.party, ['lumo', 'kip', 'oda', 'bex']);
});

test('bad input changes nothing', () => {
  const st = ch3();
  assert.strictEqual(RPG.setLineup(D, st, ['kip', 'oda', 'bex']), false);
  assert.strictEqual(RPG.setLineup(D, st, ['kip', 'kip', 'bex', 'lumo']), false);
  assert.strictEqual(RPG.setLineup(D, st, ['kip', 'oda', 'bex', 'rook']), false);
  assert.strictEqual(RPG.setLineup(D, st, 'kip'), false);
  assert.strictEqual(RPG.lineupMove(D, st, 'kip', -1), false);
  assert.strictEqual(RPG.lineupMove(D, st, 'lumo', 1), false);
  assert.strictEqual(RPG.lineupSwap(D, st, 'kip', 'kip'), false);
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex', 'lumo']);
  assert.strictEqual(st.lineup, undefined);
});

test('a hero who steps away and comes back takes the same place; a new join goes last', () => {
  const st = ch3();
  RPG.setLineup(D, st, ['lumo', 'kip', 'bex', 'oda']);
  RPG.sceneParty(D, st, { away: ['kip'] });
  assert.deepStrictEqual(st.party, ['lumo', 'bex', 'oda']);
  RPG.setLineup(D, st, ['oda', 'lumo', 'bex']);   // reorder while Kip is away
  assert.deepStrictEqual(st.lineup, ['oda', 'kip', 'lumo', 'bex']);
  RPG.sceneParty(D, st, { join: ['kip', 'rook'] });
  assert.deepStrictEqual(st.party, ['oda', 'kip', 'lumo', 'bex', 'rook']);
  // a guest joins after the placed heroes and leaves without a trace in the party
  RPG.sceneParty(D, st, { guest: ['joss'] });
  assert.strictEqual(st.party[st.party.length - 1], 'joss');
  RPG.sceneParty(D, st, { leave: ['joss'] });
  assert.deepStrictEqual(st.party, ['oda', 'kip', 'lumo', 'bex', 'rook']);
});

test('the player\'s order wins over a chapter\'s start party order', () => {
  const st = ch3();
  RPG.setLineup(D, st, ['bex', 'lumo', 'oda', 'kip']);
  RPG.chapterParty(D, st, { party: { only: ['kip', 'oda', 'lumo'] } });
  assert.deepStrictEqual(st.party, ['lumo', 'oda', 'kip']);
  const st2 = ch3();
  RPG.chapterParty(D, st2, { party: { only: ['lumo', 'kip', 'oda'] } });
  assert.deepStrictEqual(st2.party, ['lumo', 'kip', 'oda'], 'no lineup: the chapter order as before');
});

// ---- Ribbon: the chapter 6 party (all four), chapters that change who is there ----
function rch(ch) {   // a Ribbon save at the start of chapter ch, the map's start party
  const st = RPG.newGame(R, 'rl' + ch);
  st.ch = ch; st.map = { id: 'ch' + ch, at: R.maps['ch' + ch].start, from: null, seen: {}, won: {} };
  RPG.chapterParty(R, st, R.maps['ch' + ch]);
  RPG.rest(R, st);
  return st;
}
test('Ribbon: an old save keeps today\'s order; Bram first is saved and the fight starts in it', () => {
  const st = rch(6);
  assert.deepStrictEqual(st.party, ['soren', 'lila', 'dob', 'bram']);
  assert.strictEqual(RPG.lineupApply(R, RPG.loadSave(R, RPG.saveText(st))), false);
  assert.ok(RPG.setLineup(R, st, ['bram', 'lila', 'soren', 'dob']));
  const back = RPG.loadSave(R, RPG.saveText(st));
  assert.deepStrictEqual(back.party, ['bram', 'lila', 'soren', 'dob']);
  const g = Object.keys(R.groups).find((x) => x.startsWith('c6_') && !R.groups[x].boss);
  const b = RPG.startFight(R, back, g);
  back.fight = { b };
  assert.deepStrictEqual(Object.keys(b.hs), ['bram', 'lila', 'soren', 'dob']);
  assert.deepStrictEqual(RPG.liveHeroes(back)[0], 'bram', 'a foe\'s plain move hits the first hero: Bram');
  assert.strictEqual(RPG.lineupSwap(R, back, 'bram', 'dob'), false, 'no change in a fight');
});
test('Ribbon: chapters that split the party keep each hero\'s place', () => {
  const st = rch(6);
  RPG.setLineup(R, st, ['bram', 'dob', 'lila', 'soren']);
  RPG.chapterParty(R, st, R.maps.ch5);   // lila + dob only
  assert.deepStrictEqual(st.party, ['dob', 'lila']);
  RPG.chapterParty(R, st, R.maps.ch7);   // all four again
  assert.deepStrictEqual(st.party, ['bram', 'dob', 'lila', 'soren']);
  // the Queen joins as a guest: after the placed heroes, and gone again without a trace
  RPG.sceneParty(R, st, { guest: ['queen'] });
  assert.strictEqual(st.party[st.party.length - 1], 'queen');
  RPG.sceneParty(R, st, { leave: ['queen'] });
  assert.deepStrictEqual(st.party, ['bram', 'dob', 'lila', 'soren']);
});
