// RPG engine rules chapter 5 brought in (engine/party.js, parts.js, battle.js, route.js, dungeon.js, effects.js,
// gear.js), checked on the Star data: a hero away (gear and level kept, combos locked), Joss the guest, the Ice Heart
// weak point (sealed until a Fist breaks, then x2), the Frost Titan's phases (Chill on every hero, Titan Quake every 3),
// Star Fall takes its first part's element, Green Shield (renew), the Sunstone combo bonus, a key-item route link,
// the Frost III ice wall, a chest that teaches, Survey (scout) in a dungeon, field techs that still work in fights.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

function crew(lv) {
  const st = RPG.newGame(D, 'e5');
  st.ch = 5;
  RPG.join(D, st, 'bex', false); RPG.join(D, st, 'lumo', false); RPG.join(D, st, 'rook', false);
  for (const h of st.party) st.heroes[h].lv = lv || 23;
  RPG.rest(D, st);
  RPG.sceneEnd(D, st, 'c5_door');   // Rook-7 stays, Joss joins
  RPG.rest(D, st);
  return st;
}
const foe = (b, id) => b.foes.find((f) => f.id === id);
const guard = (st, skip) => st.party.filter((h) => !(skip || []).includes(h)).map((h) => ({ hero: h, act: { type: 'guard' } }));
const act = (hero, a) => ({ hero, act: a });

test('c5_door: Rook-7 goes away with his gear and level; Joss joins as a guest; a later join brings Rook back', () => {
  const st = RPG.newGame(D, 'a5');
  st.ch = 5;
  RPG.join(D, st, 'bex', false); RPG.join(D, st, 'lumo', false); RPG.join(D, st, 'rook', false);
  st.heroes.rook.lv = 21; st.heroes.rook.gear.weapon = 'c4_novaarm';
  RPG.sceneEnd(D, st, 'c5_door');
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex', 'lumo', 'joss']);
  assert.ok(st.heroes.rook.away && st.heroes.rook.lv === 21 && st.heroes.rook.gear.weapon === 'c4_novaarm');
  assert.ok(!st.bag.includes('c4_novaarm'), 'his gear stays on him');
  assert.ok(RPG.isGuest(st, 'joss') && st.heroes.joss.lv === 22);
  assert.ok(!RPG.equip(D, st, 'joss', 'c5_rimeblaster'), "a guest's gear is fixed");
  const ups = RPG.addExp(D, st, 50000);
  assert.ok(!ups.some((u) => u.hero === 'joss') && st.heroes.joss.lv === 22, 'no EXP for the guest');
  st.book.greenshield = true;
  assert.deepStrictEqual(RPG.comboAway(D, st, 'greenshield'), ['rook']);
  assert.deepStrictEqual(RPG.comboAway(D, st, 'starfall'), []);
  RPG.sceneEnd(D, st, 'c5_note');
  assert.ok(!st.party.includes('joss') && !st.heroes.joss, 'Joss flies home');
  RPG.join(D, st, 'rook', false);
  assert.ok(!st.heroes.rook.away && st.heroes.rook.lv >= 21 && st.heroes.rook.gear.weapon === 'c4_novaarm');
});

test('Ice Heart: sealed (no pick, not in a sweep) until either Fist breaks, then it takes x2', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c5_g_titan', { boss: 'c5_frosttitan' });
  const heart = foe(b, 'c5_iceheart');
  assert.ok(!RPG.targetable(D, b, heart) && !RPG.targets(D, b).includes(heart));
  const ev = RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'frost3' }), act('lumo', { type: 'tech', tech: 'spark', target: heart.uid })].concat(guard(st, ['kip', 'lumo'])));
  assert.ok(!ev.some((e) => e.foe === heart.uid && (e.t === 'tech' || e.t === 'hit')), 'nothing reaches the sealed Heart');
  assert.strictEqual(heart.hp, heart.max);
  foe(b, 'c5_fistr').down = true; foe(b, 'c5_fistr').hp = 0;
  assert.ok(RPG.targetable(D, b, heart) && RPG.dmgFactor(D, b, heart) === 2);
  const st2 = crew(), b2 = RPG.startFight(D, st2, 'c5_g_titan', { boss: 'c5_frosttitan' });
  foe(b2, 'c5_fistr').down = true;
  const e1 = RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: heart.uid })].concat(guard(st, ['lumo'])));
  const fl = foe(b2, 'c5_fistl');
  const e2 = RPG.playRound(D, st2, b2, [act('lumo', { type: 'tech', tech: 'spark', target: fl.uid })].concat(guard(st2, ['lumo'])));
  const dh = e1.find((e) => e.t === 'tech' && e.foe === heart.uid).dmg, df = e2.find((e) => e.t === 'tech' && e.foe === fl.uid).dmg;
  // Heart: spark x2 (el) x2 (weak point) = x4; Fist: spark x1.5
  assert.ok(Math.abs(dh / df - 4 / 1.5) < 0.1, dh + ' vs ' + df);
});

test('Frost Titan: Frost does nothing; at 60% a Chill on every hero; Titan Quake on round 6, then every 3 under 25%', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c5_g_titan', { boss: 'c5_frosttitan' });
  const body = foe(b, 'c5_titanbody');
  const ev = RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'frost', target: body.uid })].concat(guard(st, ['kip'])));
  assert.strictEqual(ev.find((e) => e.t === 'tech').dmg, 1);
  b.round = 2; body.hp = Math.floor(body.max * 0.59) + 1;
  const ev2 = RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: body.uid })].concat(guard(st, ['lumo'])));
  assert.ok(ev2.some((e) => e.t === 'phase' && /Frost fills/.test(e.text)));
  assert.ok(ev2.some((e) => e.t === 'status' && e.status === 'chill' && e.from === 'boss'));
  b.round = 6;
  for (const h of st.party) { st.heroes[h].hp = RPG.heroStats(D, st, h).hp; b.hs[h] = {}; }
  const ev3 = RPG.playRound(D, st, b, guard(st));
  assert.ok(ev3.some((e) => e.t === 'big' && e.name === 'Titan Quake'));
  body.hp = Math.floor(body.max * 0.24);
  RPG.playRound(D, st, b, [act('lumo', { type: 'tech', tech: 'spark', target: body.uid })].concat(guard(st, ['lumo'])));
  const r = b.round;   // the phase starts the next round; Titan Quake 3 rounds after that, then every 3
  assert.strictEqual(RPG.bigCountdown(D, b), 3);
  b.round = r + 3; assert.strictEqual(RPG.bigCountdown(D, b), 0);
  b.round = r + 6; assert.strictEqual(RPG.bigCountdown(D, b), 0);
});

test('Star Fall: Spark first hits every foe x3 at Spark; Frost first does nothing to the Titan; Sunstone +15%', () => {
  const run = (order, sun) => {
    const st = crew();
    if (sun) st.heroes.lumo.gear.charm = 'c5_sunstone';
    st.book.starfall = true;
    const b = RPG.startFight(D, st, 'c5_g_titan', { boss: 'c5_frosttitan' });
    const body = foe(b, 'c5_titanbody');
    const T = { kip: { type: 'tech', tech: 'frost3' }, lumo: { type: 'tech', tech: 'spark', target: body.uid }, bex: { type: 'tech', tech: 'charge3', target: body.uid } };
    const ev = RPG.playRound(D, st, b, order.map((h) => act(h, T[h])).concat(guard(st, order)));
    return ev.filter((e) => (e.t === 'combo' || e.t === 'area') && e.id === 'starfall');
  };
  const good = run(['lumo', 'kip', 'bex']), bad = run(['kip', 'lumo', 'bex']), sun = run(['lumo', 'kip', 'bex'], true);
  assert.strictEqual(good.length, 3, 'Body and both Fists (the Heart is sealed)');
  assert.ok(good[0].dmg > 1000, 'big hit ' + good[0].dmg);
  assert.ok(bad.every((e) => e.dmg === 1), 'Frost-led: immune');
  assert.ok(Math.abs(sun[0].dmg / good[0].dmg - 1.15) < 0.01, sun[0].dmg + ' / ' + good[0].dmg);
  assert.strictEqual(RPG.comboGear(D, crew(), ['kip']), 0);
});

test('Green Shield (renew): full heal, EN +4 and DEF +50% for every hero', () => {
  const st = crew();
  RPG.sceneEnd(D, st, 'c5_note');
  RPG.join(D, st, 'rook', false);
  st.heroes.rook.lv = 24; RPG.rest(D, st);
  st.book.greenshield = true;
  for (const h of st.party) { st.heroes[h].hp = 10; st.heroes[h].en = 0; }
  st.heroes.oda.en = 40; st.heroes.lumo.en = 40;
  const b = RPG.startFight(D, st, 'c5_g_mite3');
  const ev = RPG.playRound(D, st, b, [act('oda', { type: 'tech', tech: 'mendall2' }), act('lumo', { type: 'skill', tech: 'song', target: 'kip' }), act('rook', { type: 'skill', tech: 'shieldwall', target: 'kip' })].concat(guard(st, ['oda', 'lumo', 'rook'])));
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'greenshield' && e.green));
  assert.match(RPG.logLine(D, b, ev.find((e) => e.t === 'combo')), /Green Shield: every hero is healed/);
  for (const h of st.party) {
    assert.ok(b.hs[h].def > 0 && b.hs[h].defPct === 50, h + ' DEF up');
    assert.ok(st.heroes[h].en >= Math.min(4, RPG.heroStats(D, st, h).en) || h === 'oda' || h === 'lumo', h + ' EN');
  }
  assert.ok(ev.filter((e) => e.t === 'heal' && e.combo === 'greenshield').length === st.party.length);
});

test('Frost III hits every foe; Mend All II heals every hero; Thaw Gel clears Chill', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c5_g_mite3');
  const ev = RPG.playRound(D, st, b, [act('kip', { type: 'tech', tech: 'frost3' })].concat(guard(st, ['kip'])));
  assert.strictEqual(ev.filter((e) => e.t === 'tech' && e.tech === 'frost3').length, 3);
  const b2 = RPG.startFight(D, st, 'c5_g_crab2');
  for (const h of st.party) st.heroes[h].hp = 20;
  b2.hs.kip.chill = 2; st.items.c5_thawgel = 1;
  const ev2 = RPG.playRound(D, st, b2, [act('oda', { type: 'tech', tech: 'mendall2' }), act('bex', { type: 'item', item: 'c5_thawgel', target: 'kip' })].concat(guard(st, ['oda', 'bex'])));
  assert.strictEqual(ev2.filter((e) => e.t === 'heal' && e.tech === 'mendall2').length, st.party.length);
  assert.ok(ev2.some((e) => e.t === 'cure' && e.hero === 'kip' && e.status === 'chill'));
});

test('route: the Drill Cart links open only while the cart is held', () => {
  const st = crew();
  st.map = { id: 'ch5', at: 'c5_p11', from: null, seen: { c5_p11: true }, won: {} };
  assert.deepStrictEqual(RPG.nextPlaces(D, st), []);
  assert.strictEqual(RPG.linkNeed(D.maps.ch5, 'c5_p11', 'c5_p12'), 'c5_drillcart');
  RPG.sceneEnd(D, st, 'c5_drill');
  assert.deepStrictEqual(RPG.nextPlaces(D, st).sort(), ['c5_p12', 'c5_p13', 'c5_p14']);
  assert.deepStrictEqual(RPG.check(D), []);
});

test('Ice Vents: the ice wall needs Frost III (costs its EN); the Star Room chest teaches Kip Comet Shot; Survey shows hidden spots', () => {
  const st = crew(19);
  RPG.dgEnter(D, st, 'c5_icevents');
  assert.ok(RPG.fieldTechs(D, st).some((x) => x.tech === 'survey'), 'Survey in a dungeon');
  assert.ok(!RPG.fieldTechs(D, st).some((x) => x.tech === 'frost3'), 'no Frost III button: press A at the wall');
  st.dg.room = 1; st.dg.x = 2; st.dg.y = 5; st.dg.face = 'left';
  assert.deepStrictEqual(RPG.dgHidden(D, st), [{ x: 1, y: 5, kind: 'wall' }]);
  const no = RPG.dgAct(D, st);
  assert.strictEqual(no.kind, 'sealed'); assert.match(no.text, /Thick ice/);
  st.heroes.kip.lv = 20;
  const en = st.heroes.kip.en, yes = RPG.dgAct(D, st);
  assert.ok(yes.kind === 'wall' && yes.hero === 'kip' && /Frost III cracks/.test(yes.text));
  assert.strictEqual(st.heroes.kip.en, en - D.techs.frost3.cost);
  assert.strictEqual(RPG.dgTile(D, st, 1, 5), '.');
  assert.ok(RPG.fieldUse(D, st, 'joss', 'survey'));
  assert.ok(st.dg.scouted && st.heroes.joss.uses.survey === D.techs.survey.uses - 1);
  assert.ok(!RPG.fieldTechs(D, st).some((x) => x.tech === 'survey'), 'once a visit');
  st.dg.room = 5; st.dg.x = 4; st.dg.y = 5; st.dg.face = 'up';
  assert.deepStrictEqual(RPG.dgHidden(D, st), [{ x: 4, y: 4, kind: 'chest' }]);
  const c = RPG.dgAct(D, st);
  assert.deepStrictEqual(c.loot.learned, [{ hero: 'kip', tech: 'cometshot' }]);
  assert.ok(RPG.known(D, st, 'kip').includes('cometshot') && st.heroes.kip.uses.cometshot === 1);
  assert.deepStrictEqual(RPG.dgHidden(D, st), []);
  assert.ok(RPG.fightTech(D.techs.survey) && RPG.fightTech(D.techs.frost3) && !RPG.fightTech(D.techs.wayback) && !RPG.fightTech(D.techs.lamp));
});
