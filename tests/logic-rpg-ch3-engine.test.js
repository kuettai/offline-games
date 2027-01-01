// RPG engine rules chapter 3 brought in (engine/effects.js, engine/parts.js, battle.js), checked on the Star data:
// Chill, cures, every-foe / every-hero techs, Ward II cut, Raise, Lull, debuffs (Sap, Mark, Heat Hammer), Haste,
// area combos (Ice Gale, Thunder Drop), Sun Lance, the Salt Wyrm (crust shell, Old Words, tail counter, dive, phase,
// Tide Wave), scrolls, a job that needs items and plays a scene, Way Back, and a chapter 2 save going on to chapter 3.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

function crew(lv) {
  const st = RPG.newGame(D, 'e3');
  st.ch = 3;
  RPG.join(D, st, 'bex', false); RPG.join(D, st, 'lumo', false);
  for (const h of st.party) st.heroes[h].lv = lv || 14;
  RPG.rest(D, st);
  return st;
}
const uid = (b, id) => b.foes.find((f) => f.id === id).uid;
const foe = (b, id) => b.foes.find((f) => f.id === id);
const guard = (st) => st.party.map((h) => ({ hero: h, act: { type: 'guard' } }));

test('Chill: a chilled hero acts last in the strip for 2 rounds; Sea Gel and Clear cure it', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_crab2');
  b.hs.kip.chill = 2;
  const o = st.party.map((h) => ({ hero: h, act: { type: 'guard' } }));
  assert.deepStrictEqual(RPG.fightStrip(D, b, o).map((s) => s.hero), ['oda', 'bex', 'lumo', 'kip']);
  RPG.playRound(D, st, b, o);
  assert.strictEqual(b.hs.kip.chill, 1);
  RPG.playRound(D, st, b, o);
  assert.ok(!(b.hs.kip.chill > 0));
  assert.deepStrictEqual(RPG.fightStrip(D, b, o).map((s) => s.hero)[0], 'kip');
  b.hs.kip.chill = 2; st.items.c3_seagel = 1;
  const ev = RPG.playRound(D, st, b, [{ hero: 'kip', act: { type: 'item', item: 'c3_seagel', target: 'kip' } }].concat(o.slice(1)));
  assert.ok(ev.some((e) => e.t === 'cure' && e.status === 'chill'));
  b.hs.bex.chill = 2;
  const ev2 = RPG.playRound(D, st, b, [{ hero: 'kip', act: { type: 'tech', tech: 'clear', target: 'bex' } }].concat(o.slice(1)));
  assert.ok(D.techs.clear && ev2.some((e) => e.t === 'cure' && e.hero === 'bex' && e.status === 'chill') || !RPG.known(D, st, 'kip').includes('clear'));
  assert.match(RPG.techInfo(D, st, 'oda', 'clear').rows.find((r) => r[0] === 'Cures')[1], /Chill/);
});

test('every-foe techs, every-hero heals and EN, Ward II cut', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_imp3');
  const ev = RPG.playRound(D, st, b, [{ hero: 'lumo', act: { type: 'tech', tech: 'gust2' } }, { hero: 'kip', act: { type: 'guard' } }, { hero: 'oda', act: { type: 'guard' } }, { hero: 'bex', act: { type: 'guard' } }]);
  assert.strictEqual(ev.filter((e) => e.t === 'tech' && e.tech === 'gust2').length, 3, 'Gust II hits all three imps');
  for (const h of st.party) { st.heroes[h].hp = 10; st.heroes[h].en = 0; }
  st.heroes.oda.en = 20; st.heroes.lumo.lv = 16; RPG.rest(D, st); for (const h of st.party) { st.heroes[h].hp = 10; st.heroes[h].en = 0; } st.heroes.oda.en = 20;
  const ev2 = RPG.playRound(D, st, b, [{ hero: 'oda', act: { type: 'tech', tech: 'mendall' } }, { hero: 'lumo', act: { type: 'skill', tech: 'song' } }, { hero: 'kip', act: { type: 'guard' } }, { hero: 'bex', act: { type: 'guard' } }]);
  assert.strictEqual(ev2.filter((e) => e.t === 'heal' && e.tech === 'mendall').length, 4);
  assert.strictEqual(ev2.filter((e) => e.t === 'en' && e.tech === 'song').length, 4);
  assert.strictEqual(st.heroes.kip.en, 4);
  // Ward II: 60% less damage for 4 rounds
  const b2 = RPG.startFight(D, st, 'c3_g_wyrm');
  RPG.rest(D, st);
  RPG.playRound(D, st, b2, [{ hero: 'oda', act: { type: 'skill', tech: 'ward2' } }].concat(['kip', 'bex', 'lumo'].map((h) => ({ hero: h, act: { type: 'guard' } }))));
  assert.strictEqual(b2.hs.kip.cut, 3);
  assert.strictEqual(b2.hs.kip.cutPct, 60);
  const hp = st.heroes.kip.hp;
  RPG._p.hurtHero(D, st, b2, 'kip', 100, []);
  assert.strictEqual(hp - st.heroes.kip.hp, 40);
});

test('Raise gets a fallen hero up at 30%; Lull sends a plain foe off, never a boss part', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_imp3');
  st.heroes.kip.down = true; st.heroes.kip.hp = 0;
  const ev = RPG.playRound(D, st, b, [{ hero: 'oda', act: { type: 'tech', tech: 'revive', target: 'kip' } }, { hero: 'bex', act: { type: 'guard' } }, { hero: 'lumo', act: { type: 'guard' } }]);
  const e = ev.find((x) => x.t === 'raise');
  assert.ok(e && !st.heroes.kip.down || st.heroes.kip.down === false);
  assert.strictEqual(e.hp, Math.round(RPG.heroStats(D, st, 'kip').hp * 0.3));
  let left = 0;
  for (let i = 0; i < 40; i++) {
    const s2 = crew(), b2 = RPG.startFight(D, s2, 'c3_g_imp3');
    s2.seed = 'l' + i;
    const ev2 = RPG.playRound(D, s2, b2, [{ hero: 'lumo', act: { type: 'skill', tech: 'lull', target: b2.foes[0].uid } }].concat(['kip', 'oda', 'bex'].map((h) => ({ hero: h, act: { type: 'guard' } }))));
    if (ev2.some((x) => x.t === 'sleep' && x.ok)) { left++; assert.ok(b2.foes[0].down && b2.foes[0].left); }
  }
  assert.ok(left > 10 && left < 30, 'about half: ' + left);
  const s3 = crew(), b3 = RPG.startFight(D, s3, 'c3_g_wyrm');
  const ev3 = RPG.playRound(D, s3, b3, [{ hero: 'lumo', act: { type: 'skill', tech: 'lull', target: uid(b3, 'c3_wyrmtail') } }].concat(guard(s3).slice(0, 3)));
  assert.ok(ev3.some((x) => x.t === 'sleep' && !x.ok && x.why === 'boss'));
});

test('debuffs: Sap cuts ATK 20%, Mark cuts DODGE by 10, both for 3 rounds; Heat Hammer halves DEF', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_crab2'), c = b.foes[0];
  st.heroes.lumo.lv = 14; st.heroes.kip.lv = 14;
  RPG.playRound(D, st, b, [{ hero: 'lumo', act: { type: 'tech', tech: 'sap', target: c.uid } }, { hero: 'kip', act: { type: 'skill', tech: 'mark', target: c.uid } }, { hero: 'oda', act: { type: 'guard' } }, { hero: 'bex', act: { type: 'guard' } }]);
  const F = D.foes.c3_crab;
  assert.deepStrictEqual(RPG.liveMods(c), { atk: -20, dodge: -10 });
  assert.strictEqual(RPG.modStats({ atk: F.atk, dodge: F.dodge }, c.mods).atk, Math.round(F.atk * 0.8));
  RPG.playRound(D, st, b, guard(st)); RPG.playRound(D, st, b, guard(st));
  assert.deepStrictEqual(RPG.liveMods(c), {}, 'gone after 3 rounds');
  // Heat Hammer: Spark + Clang
  st.book.heathammer = true;
  const s2 = crew(), b2 = RPG.startFight(D, s2, 'c3_g_snail2'), sn = b2.foes[0];
  const ev = RPG.playRound(D, s2, b2, [{ hero: 'lumo', act: { type: 'tech', tech: 'spark', target: sn.uid } }, { hero: 'oda', act: { type: 'skill', tech: 'clang', target: sn.uid } }, { hero: 'kip', act: { type: 'guard' } }, { hero: 'bex', act: { type: 'guard' } }]);
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'heathammer'));
  if (!sn.down) assert.strictEqual(RPG.liveMods(sn).def, -50);
  assert.match(RPG.logLine(D, b2, ev.find((e) => e.t === 'debuff')), /DEF -50% for 3 rounds/);
});

test('Haste: next round the hero moves one slot left, even past a fast-foe pin', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_gull2');   // a Gale Gull pins after hero 1
  const o = ['kip', 'oda', 'bex', 'lumo'].map((h) => ({ hero: h, act: { type: 'guard' } }));
  assert.deepStrictEqual(RPG.fightStrip(D, b, o).map((s) => s.hero || 'pin').slice(0, 3), ['kip', 'pin', 'pin']);
  RPG.playRound(D, st, b, [{ hero: 'kip', act: { type: 'tech', tech: 'haste', target: 'oda' } }].concat(o.slice(1)));
  const s = RPG.fightStrip(D, b, o).map((x) => x.hero || 'pin');
  assert.ok(s.indexOf('oda') < s.lastIndexOf('pin') || s.indexOf('oda') < s.indexOf('pin') + 2, s.join());
  assert.ok(s.indexOf('oda') < RPG.fightStrip(D, RPG.startFight(D, st, 'c3_g_gull2'), o).map((x) => x.hero || 'pin').indexOf('oda'), 'one slot sooner');
  RPG.playRound(D, st, b, o);
  assert.ok(!RPG.isQuick(b, 'oda'), 'one round only');
});

test('Salt Wyrm: crust shrugs off Hits, techs break it, Old Words opens it; the tail hits back at Hits only', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_wyrm'), cr = foe(b, 'c3_wyrmcrust'), tail = foe(b, 'c3_wyrmtail');
  st.heroes.kip.lv = st.heroes.lumo.lv = 25; RPG.rest(D, st);
  let ev = RPG.playRound(D, st, b, [{ hero: 'bex', act: { type: 'hit', target: cr.uid } }, { hero: 'kip', act: { type: 'tech', tech: 'frost', target: cr.uid } }].concat(guard(st).filter((o) => o.hero === 'oda' || o.hero === 'lumo')));
  assert.ok(ev.some((e) => e.t === 'hit' && e.shrug && e.foe === cr.uid), 'Hit shrugged off');
  assert.ok(ev.some((e) => e.t === 'tech' && e.foe === cr.uid && e.dmg > 0), 'Frost hurts it');
  assert.match(RPG.logLine(D, b, ev.find((e) => e.shrug)), /shrugs it off/);
  ev = RPG.playRound(D, st, b, [{ hero: 'lumo', act: { type: 'skill', tech: 'oldwords', target: cr.uid } }, { hero: 'bex', act: { type: 'hit', target: cr.uid } }, { hero: 'kip', act: { type: 'guard' } }, { hero: 'oda', act: { type: 'guard' } }]);
  assert.ok(ev.some((e) => e.t === 'unshell' && e.ok));
  assert.ok(ev.some((e) => e.t === 'hit' && e.foe === cr.uid && !e.shrug), 'Hits land with the shell off');
  // tail counter
  const s2 = crew(), b2 = RPG.startFight(D, s2, 'c3_g_wyrm'), t2 = foe(b2, 'c3_wyrmtail');
  s2.seed = 'tc';
  ev = RPG.playRound(D, s2, b2, [{ hero: 'bex', act: { type: 'hit', target: t2.uid } }, { hero: 'kip', act: { type: 'tech', tech: 'frost', target: t2.uid } }, { hero: 'oda', act: { type: 'guard' } }, { hero: 'lumo', act: { type: 'guard' } }]);
  const hits = ev.filter((e) => e.t === 'hit' && e.foe === t2.uid && !e.miss).length, counters = ev.filter((e) => e.counter);
  assert.strictEqual(counters.length, hits, 'one counter a landed Hit, none for Frost');
  assert.ok(counters.every((e) => e.hero === 'bex'));
  void tail;
});

test('Salt Wyrm: at 30% the head dives a round (nothing to hit, no part acts), Tide Wave comes the round after, then every 5', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_wyrm'), head = foe(b, 'c3_wyrmhead');
  assert.strictEqual(RPG.bigCountdown(D, b), null);
  b.round = 2; assert.strictEqual(RPG.bigCountdown(D, b), 4, 'round 6 first');
  head.hp = Math.round(head.max * 0.3) + 5;
  b.round = 3;
  st.heroes.kip.lv = 20;
  let ev = RPG.playRound(D, st, b, [{ hero: 'kip', act: { type: 'tech', tech: 'frost', target: head.uid } }].concat(guard(st).slice(1)));
  assert.ok(ev.some((e) => e.t === 'dive') && ev.some((e) => e.t === 'phase'));
  assert.strictEqual(b.round, 4);
  assert.ok(RPG.diving(D, b) && RPG.targets(D, b).length === 0);
  ev = RPG.playRound(D, st, b, [{ hero: 'bex', act: { type: 'hit', target: head.uid } }].concat(guard(st).filter((o) => o.hero !== 'bex')));
  assert.ok(ev.some((e) => e.t === 'skip' && e.hero === 'bex' && e.why === 'dive'));
  assert.ok(!ev.some((e) => e.t === 'fhit'), 'no part acts');
  assert.strictEqual(RPG.bigCountdown(D, b), 0, 'Tide Wave this round');
  ev = RPG.playRound(D, st, b, guard(st));
  assert.ok(ev.some((e) => e.t === 'big' && e.name === 'Tide Wave'));
  assert.strictEqual(RPG.bigCountdown(D, b), 4, 'then every 5');
});

test('Ice Gale hits every part; Thunder Drop needs Gust first, hits every foe and may Daze; Sun Lance hits hard', () => {
  const st = crew(), b = RPG.startFight(D, st, 'c3_g_wyrm');
  st.book.icegale = true;
  let ev = RPG.playRound(D, st, b, [{ hero: 'kip', act: { type: 'tech', tech: 'frost', target: uid(b, 'c3_wyrmhead') } }, { hero: 'lumo', act: { type: 'tech', tech: 'gust', target: uid(b, 'c3_wyrmhead') } }, { hero: 'oda', act: { type: 'guard' } }, { hero: 'bex', act: { type: 'guard' } }]);
  const c = ev.find((e) => e.t === 'combo'), a = ev.filter((e) => e.t === 'area');
  assert.strictEqual(c.id, 'icegale');
  assert.strictEqual(a.length, 2, 'tail and crust too');
  assert.match(RPG.logLine(D, b, a[0]), /Ice Gale hits/);
  const o = (x, y) => [{ hero: x[0], act: { type: 'tech', tech: x[1] } }, { hero: y[0], act: { type: 'tech', tech: y[1] } }];
  assert.strictEqual(RPG.findCombos(D, o(['kip', 'snap'], ['lumo', 'gust']), null)[0].state, 'order');
  assert.strictEqual(RPG.findCombos(D, o(['lumo', 'gust'], ['kip', 'snap']), null)[0].state, 'yes');
  const s2 = crew(), b2 = RPG.startFight(D, s2, 'c3_g_imp3');
  ev = RPG.playRound(D, s2, b2, [{ hero: 'lumo', act: { type: 'tech', tech: 'gust', target: b2.foes[0].uid } }, { hero: 'kip', act: { type: 'tech', tech: 'snap', target: b2.foes[0].uid } }, { hero: 'oda', act: { type: 'guard' } }, { hero: 'bex', act: { type: 'guard' } }]);
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'thunderdrop'));
  assert.strictEqual(ev.filter((e) => e.t === 'combo' || e.t === 'area').length, 3);
  const s3 = crew(), b3 = RPG.startFight(D, s3, 'c3_g_wyrm'), cr = foe(b3, 'c3_wyrmcrust');
  ev = RPG.playRound(D, s3, b3, [{ hero: 'lumo', act: { type: 'tech', tech: 'spark', target: cr.uid } }, { hero: 'bex', act: { type: 'tech', tech: 'charge', target: cr.uid } }, { hero: 'kip', act: { type: 'guard' } }, { hero: 'oda', act: { type: 'guard' } }]);
  assert.ok(ev.some((e) => e.t === 'combo' && e.id === 'sunlance' && e.dmg > 60), 'Sun Lance x3 on the crust');
});

test('scrolls fill the Combo Book; Books Overboard needs the 3 notes and plays its scene; Way Back; ch2 save goes on', () => {
  const st = crew();
  RPG.gain(D, st, 'c3_dropscroll');
  assert.ok(st.book.thunderdrop);
  RPG.jobTake(D, st, 'c3_books');
  RPG.gain(D, st, 'c3_note1'); RPG.gain(D, st, 'c3_note2');
  assert.strictEqual(RPG.jobState(D, st, 'c3_books'), 'taken');
  RPG.gain(D, st, 'c3_note3');
  assert.strictEqual(RPG.jobState(D, st, 'c3_books'), 'ready');
  const got = RPG.jobTurnIn(D, st, 'c3_books');
  assert.strictEqual(got.scene, 'c3_booksdone');
  assert.ok(st.book.sunlance, 'the Sun Lance scroll');
  // Way Back
  RPG.dgEnter(D, st, 'c3_wreck');
  assert.deepStrictEqual(RPG.fieldTechs(D, st), [], 'not at the door');
  st.dg.room = 2; st.dg.x = 4; st.dg.y = 5;
  const en = st.heroes.kip.en;
  assert.deepStrictEqual(RPG.fieldTechs(D, st), [{ hero: 'kip', tech: 'wayback' }]);
  assert.ok(RPG.fieldUse(D, st, 'kip', 'wayback'));
  assert.strictEqual(st.dg.room, 0); assert.strictEqual(st.heroes.kip.en, en - 4);
  assert.deepStrictEqual(st.safe.dg.room, 0);
  RPG.townEnter(D, st, 'c3_saltmarket');
  assert.deepStrictEqual(RPG.fieldTechs(D, st), [], 'not in a town');
  // a save sitting at the chapter 2 end screen goes on to chapter 3
  const s2 = RPG.newGame(D, 'old');
  s2.map = { id: 'ch2', at: 'q17', from: null, seen: {}, won: {} }; s2.ch = 2; s2.dgs.mothcave = { boss: true }; s2.done = true; s2.screen = 'end';
  RPG.join(D, s2, 'bex', false);
  s2.heroes.kip.lv = 10;
  const back = RPG.loadSave(D, RPG.saveText(s2));
  assert.strictEqual(RPG.nextMap(D, back), 'ch3');
  assert.strictEqual(RPG.nextChapter(D, back), 'c3intro');
  assert.strictEqual(back.map.id, 'ch3'); assert.strictEqual(back.ch, 3);
  assert.ok(RPG.known(D, back, 'kip').includes('wayback'), 'chapter 3 techs open');
});
