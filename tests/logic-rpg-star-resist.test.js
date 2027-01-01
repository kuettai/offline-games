// Pip Star Crew element resist: foe moves with an `el`, worn gear with a `resist` table ({ frost: 0.5, spark: 1.25 }),
// the damage-taken math (engine/gear.js RPG.gearResist, engine/battle.js foeAct), the fight event and log line, Scan's
// Attacks list, the item words, old saves, and Ribbon unchanged (no `el` on its foe moves: the same events as before).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../tools/rpg-star-ch3-sim.js').D;
const RIBBON = require('../games/rpg/scenario/ribbon/index.js');

const NEW = ['sandscarf', 'c3_kelpwrap', 'c3_eelcharm', 'c5_heatcoat', 'c5_warmstone', 'c6_insulsuit'];
const ELS = ['frost', 'gust', 'spark', 'snap'];

test('resist math: none = 1; best cut counts (no stacking), times the worst raise', () => {
  const st = RPG.newGame(D, 'res1');
  assert.strictEqual(RPG.gearResist(D, st, 'kip', 'frost'), 1);
  assert.strictEqual(RPG.gearResist(D, st, 'kip', null), 1, 'a plain move');
  st.heroes.kip.gear.armor = 'c5_heatcoat';
  assert.strictEqual(RPG.gearResist(D, st, 'kip', 'frost'), 0.5);
  assert.strictEqual(RPG.gearResist(D, st, 'kip', 'spark'), 1.25, 'the strong coat has a weak side');
  assert.strictEqual(RPG.gearResist(D, st, 'kip', 'gust'), 1);
  st.heroes.kip.gear.charm = 'c5_warmstone';
  assert.strictEqual(RPG.gearResist(D, st, 'kip', 'frost'), 0.5, 'two frost pieces: still -50%');
  assert.deepStrictEqual(RPG.heroResist(D, st, 'kip'), { frost: 0.5, spark: 1.25 });
  assert.strictEqual(RPG.gearResist(D, st, 'oda', 'frost'), 1, 'only the wearer');
});

test('resist gear: six new pieces, each names a real element and explains itself; old gear has no resist', () => {
  const withR = Object.keys(D.gear).filter((id) => D.gear[id].resist);
  assert.deepStrictEqual(withR.sort(), NEW.slice().sort());
  NEW.forEach((id) => {
    const g = D.gear[id];
    assert.ok(g.slot === 'armor' || g.slot === 'charm', id);
    Object.keys(g.resist).forEach((el) => assert.ok(ELS.includes(el), id + ' ' + el));
    assert.ok(Object.values(g.resist).some((v) => v < 1), id + ' cuts something');
    const notes = RPG.gearNotes(D, id).join(' · ');
    assert.match(notes, /(Frost|Gust|Spark|Snap) hits -50%/, id + ': ' + notes);
    const where = Object.keys(D.shops).filter((s) => D.shops[s].stock.includes(id)).length;
    const chest = JSON.stringify(D.dungeons || {}).includes("'" + id + "'") || JSON.stringify(D.dungeons || {}).includes('"' + id + '"');
    assert.ok(where || chest, id + ' is in a shop or a chest');
  });
  assert.deepStrictEqual(RPG.resistWords(D.gear.c5_heatcoat.resist), ['Frost hits -50%', 'Spark hits +25%']);
  assert.strictEqual(RPG.resistTag('snap', 0.5), 'Snap -50%');
});

test('foe moves: els are real elements; themed moves carry one (Cold Sting = Frost); Ribbon foe moves have none', () => {
  let n = 0;
  Object.keys(D.foes).forEach((id) => (D.foes[id].moves || []).forEach((M) => { if (M.el) { n++; assert.ok(ELS.includes(M.el), id + ' ' + M.name); } }));
  assert.ok(n >= 25, 'element moves ' + n);
  const sting = D.foes.c3_jelly.moves.find((M) => M.name === 'Cold Sting');
  assert.strictEqual(sting.el, 'frost');
  assert.strictEqual(D.foes.c3_eel.moves.find((M) => M.name === 'Zap').el, 'snap');
  assert.ok(!D.foes.c3_imp.moves.find((M) => M.name === 'Salt Toss').el, 'plain hits stay plain');
  assert.deepStrictEqual(RPG.foeHitEls(D, 'c3_jelly'), ['frost']);
  assert.deepStrictEqual(RPG.foeHitEls(D, 'c3_imp'), []);
  // a name that says an element never hits plain (a move with no damage, like Scan Light, is not a hit)
  const SAYS = { frost: /frost|\bice\b|cold|snow|rime|sleet|chill|brine|freez|glacier|hail|avalanche/i, gust: /gust|wind|gale|breeze|storm|whirl|swirl/i,
    spark: /spark|fire|heat|\bhot\b|steam|flash|flame|burn|blaze|ember/i, snap: /zap|shock|volt|bolt|thunder|static|beam/i };
  Object.keys(D.foes).forEach((id) => (D.foes[id].moves || []).filter((M) => !M.wait && M.power).forEach((M) => {
    const says = ELS.filter((e) => SAYS[e].test(M.name));
    if (says.length) assert.ok(says.includes(M.el), id + ' ' + M.name + ' says ' + says + ' but hits ' + (M.el || 'plain'));
  }));
  Object.keys(D.bosses || {}).forEach((id) => {
    const B = D.bosses[id];
    [B.big].concat((B.forms || []).map((f) => f.big)).filter(Boolean).forEach((M) => assert.ok(!ELS.some((e) => SAYS[e].test(M.name)), 'big move ' + M.name + ' stays plain, so its name is plain'));
  });
  assert.strictEqual(D.foes.c5_titanbody.moves.find((M) => M.name === 'Frost Breath').el, 'frost');
  const R = RIBBON.data;
  Object.keys(R.foes).forEach((id) => (R.foes[id].moves || []).forEach((M) => assert.ok(!M.el, 'ribbon ' + id)));
});

// One round: a Spray Jelly's Cold Sting on the lowest hero, with and without a Frost resist, same dice.
function sting(armor) {
  const d = Object.assign({}, D, { gear: Object.assign({}, D.gear), groups: Object.assign({}, D.groups) });
  d.gear.t_plain = Object.assign({}, D.gear.c3_kelpwrap); delete d.gear.t_plain.resist;
  d.groups.t_jelly = { foes: ['c3_jelly'] };
  const st = RPG.newGame(d, 'res-fight');
  st.party.forEach((h) => { st.heroes[h].lv = 10; st.heroes[h].gear.armor = armor; });
  RPG.rest(d, st);
  const b = RPG.startFight(d, st, 't_jelly');
  const ev = RPG.playRound(d, st, b, st.party.map((h) => ({ hero: h, act: { type: 'guard' } })));
  return { ev: ev.filter((e) => e.t === 'fhit'), d, b };
}

test('fight: a Frost move on a Frost-resist hero does half; the event and log say so; plain gear: no el change', () => {
  const plain = sting('t_plain').ev, res = sting('c3_kelpwrap');
  assert.strictEqual(plain.length, 1); assert.strictEqual(res.ev.length, 1);
  const p = plain[0], r = res.ev[0];
  assert.ok(!p.miss && !r.miss, 'both land');
  assert.strictEqual(p.el, 'frost'); assert.ok(!('resist' in p), 'no resist worn: no tag');
  assert.strictEqual(r.resist, 0.5);
  assert.ok(r.dmg < p.dmg && r.dmg >= Math.floor(p.dmg / 2) - 1 && r.dmg <= Math.ceil(p.dmg / 2) + 1, p.dmg + ' -> ' + r.dmg);
  assert.match(RPG.logLine(res.d, res.b, r), /Frost cut by gear\./);
  assert.doesNotMatch(RPG.logLine(res.d, res.b, p), /gear/);
});

test('Scan lists the elements a foe attacks with; a foe with plain moves: no Attacks', () => {
  const d = Object.assign({}, D, { groups: Object.assign({}, D.groups, { t_two: { foes: ['c3_jelly', 'c3_imp'] } }) });
  const st = RPG.newGame(d, 'scan'), b = RPG.startFight(d, st, 't_two');
  assert.deepStrictEqual(RPG.scanFoe(d, b, b.foes[0]).hits, ['frost']);
  assert.ok(!('hits' in RPG.scanFoe(d, b, b.foes[1])));
});

test('old saves: a save from before (old gear worn, no resist pieces) loads and plays the same', () => {
  const st = RPG.newGame(D, 'old');
  st.heroes.kip.gear = { weapon: 'c3_harpoon', armor: 'c3_saltmail', charm: 'frostlens' };
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.deepStrictEqual(back.heroes.kip.gear, st.heroes.kip.gear);
  assert.strictEqual(RPG.gearResist(D, back, 'kip', 'frost'), 1);
  assert.deepStrictEqual(RPG.heroResist(D, back, 'kip'), {});
});

test('Scan card: Star says it shows attack elements (peekWords); a peek tech without peekWords keeps the old line', () => {
  const st = RPG.newGame(D, 'card');
  const row = (d) => RPG.techInfo(d, st, 'kip', 'scan').rows.find((r) => r[0] === 'Effect')[1];
  assert.strictEqual(row(D), 'shows HP, weak spots, the next move and the elements it attacks with');
  const plain = Object.assign({}, D.techs.scan); delete plain.peekWords;
  assert.strictEqual(row(Object.assign({}, D, { techs: Object.assign({}, D.techs, { scan: plain }) })), 'shows HP, weak spots and the next move');
});
