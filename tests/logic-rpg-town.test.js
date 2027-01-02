// RPG engine tests for chapter 1 v2 (engine/words.js, engine/town.js, battle events with HP/EN):
// battle log lines and foe labels, HP colour bands, every damage event carries the HP after it (bars drain to it),
// EN spends, action looks, the Gear page move cards, walkable towns and talk scripts, riddle jobs, event choices
// (cost, gives, a free choice leaves the event to play again), the data checks, and Pip Star Crew's own town,
// people, jobs and events (words under 12 a bubble, no dead-end costs on the map).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

const play = (st, b, orders) => RPG.playRound(D, st, b, orders);

test('battle log: foe moves say who did what to whom; two of a kind get A / B; misses and crits', () => {
  const st = RPG.newGame(D, 'log'), b = RPG.startFight(D, st, 'g_crab2');
  assert.strictEqual(RPG.foeLabel(D, b, b.foes[0].uid), D.foes.crab.name + ' A');
  assert.strictEqual(RPG.foeLabel(D, b, b.foes[1].uid), D.foes.crab.name + ' B');
  const b1 = RPG.startFight(D, st, 'g_bigcrab');
  assert.strictEqual(RPG.foeLabel(D, b1, b1.foes[0].uid), D.foes[b1.foes[0].id].name);
  assert.strictEqual(RPG.logLine(D, b, { t: 'fhit', foe: b.foes[0].uid, hero: 'kip', move: 'Pinch', dmg: 12 }), D.foes.crab.name + ' A uses Pinch on Kip: 12 damage.');
  assert.strictEqual(RPG.logLine(D, b, { t: 'fhit', foe: b.foes[1].uid, hero: 'oda', move: 'Pinch', dmg: 0, miss: true }), D.foes.crab.name + ' B uses Pinch on Oda: Oda dodges.');
  assert.strictEqual(RPG.logLine(D, b, { t: 'hit', hero: 'kip', foe: b.foes[0].uid, dmg: 9, crit: true }), 'Kip hits ' + D.foes.crab.name + ' A: 9 damage (crit!).');
  assert.strictEqual(RPG.logLine(D, b, { t: 'tech', hero: 'kip', tech: 'frost', foe: b.foes[1].uid, dmg: 20 }), 'Kip uses Frost on ' + D.foes.crab.name + ' B: 20 damage.');
  assert.strictEqual(RPG.logLine(D, b, { t: 'spend', hero: 'kip', en: 3 }), '');
  // every event a real round makes has words, except EN spends
  for (let r = 0; r < 4 && !b.over; r++) {
    const ev = play(st, b, [{ hero: 'kip', act: { type: 'tech', tech: 'frost', target: b.foes[0].uid } }, { hero: 'oda', act: { type: 'hit', target: b.foes[0].uid } }]);
    ev.forEach((e) => assert.ok(e.t === 'spend' || RPG.logLine(D, b, e).length > 3, JSON.stringify(e)));
  }
});

test('HP colour bands: green > 50%, yellow > 25%, orange > 10%, red at 10% and under', () => {
  const band = (p) => RPG.hpBand(p, 100);
  assert.deepStrictEqual([100, 51, 50, 26, 25, 11, 10, 1, 0].map(band), ['g', 'g', 'y', 'y', 'o', 'o', 'r', 'r', 'r']);
  assert.strictEqual(RPG.hpBand(5, 0), 'r');
});

test('every damage and heal event carries the HP after it, and EN spends the EN after, so bars drain to the truth', () => {
  for (const seed of ['a', 'b', 'c', 'd', 'e']) {
    const st = RPG.newGame(D, seed), b = RPG.startFight(D, st, 'g_beetcrab');
    const hp = {}, fh = {};
    st.party.forEach((h) => { hp[h] = st.heroes[h].hp; });
    b.foes.forEach((f) => { fh[f.uid] = f.hp; });
    for (let r = 0; r < 12 && !b.over; r++) {
      const live = RPG.liveFoes(b);
      const ev = play(st, b, [{ hero: 'kip', act: r % 2 ? { type: 'skill', tech: 'qshot', target: live[0].uid } : { type: 'tech', tech: 'frost', target: live[0].uid } },
        { hero: 'oda', act: r % 3 === 2 ? { type: 'tech', tech: 'mend', target: 'kip' } : { type: 'hit', target: live[live.length - 1].uid } }]);
      ev.forEach((e) => {
        if (['hit', 'tech', 'combo'].includes(e.t)) { assert.ok(e.hp != null, 'foe hp on ' + e.t); assert.strictEqual(e.hp, e.miss ? fh[e.foe] : Math.max(0, fh[e.foe] - e.dmg)); fh[e.foe] = e.hp; }
        if (e.t === 'fhit' && !e.miss) { assert.ok(e.hp != null && e.hp <= hp[e.hero]); hp[e.hero] = e.hp; }
        if (e.t === 'heal') { assert.strictEqual(e.hp, hp[e.target] + e.n); hp[e.target] = e.hp; }
        if (e.t === 'spend') assert.ok(e.en >= 0);
      });
      st.party.forEach((h) => assert.strictEqual(hp[h], st.heroes[h].hp, 'bars end where the state is'));
      b.foes.forEach((f) => { if (fh[f.uid] != null) assert.strictEqual(fh[f.uid], f.hp); });
      const spent = ev.filter((e) => e.t === 'spend' && e.hero === 'kip').pop();
      if (spent) assert.strictEqual(spent.en, st.heroes.kip.en);
    }
  }
});

test('action looks: Hits slash, multi-hit skills shoot, one-hit skills bonk, techs burst, heals, shields, combos, big moves', () => {
  assert.strictEqual(RPG.actLook(D, { t: 'hit' }), 'slash');
  assert.strictEqual(RPG.actLook(D, { t: 'hit', tech: 'qshot' }), 'shot');
  assert.strictEqual(RPG.actLook(D, { t: 'hit', tech: 'clang' }), 'bonk');
  assert.strictEqual(RPG.actLook(D, { t: 'tech', tech: 'frost' }), 'burst');
  assert.strictEqual(RPG.actLook(D, { t: 'heal', tech: 'mend' }), 'heal');
  assert.strictEqual(RPG.actLook(D, { t: 'buff', tech: 'ward' }), 'shield');
  assert.strictEqual(RPG.actLook(D, { t: 'combo', id: 'freezelock' }), 'combo');
  assert.strictEqual(RPG.actLook(D, { t: 'fhit', move: 'Pinch' }), 'slash');
  assert.strictEqual(RPG.actLook(D, { t: 'big', name: 'x' }), 'beam');
  assert.strictEqual(RPG.actLook(D, { t: 'status' }), '');
});

test('Gear page move cards: cost, target, never-miss, element, status chance, combo part (hidden until found)', () => {
  const st = RPG.newGame(D, 'card'), row = (c, k) => (c.rows.find((r) => r[0] === k) || [])[1];
  const f = RPG.techInfo(D, st, 'kip', 'frost');
  assert.strictEqual(f.kind, 'Tech'); assert.strictEqual(row(f, 'Cost'), '3 EN'); assert.strictEqual(row(f, 'Target'), 'one foe');
  assert.strictEqual(row(f, 'Can miss'), 'never misses'); assert.strictEqual(row(f, 'Element'), 'Frost');
  assert.match(row(f, 'Combo'), /not found/);
  st.book.freezelock = true;
  assert.match(RPG.techInfo(D, st, 'kip', 'frost').rows.find((r) => r[0] === 'Combo')[1], /Freeze Lock \(Frost \+ Ward\)/);
  const q = RPG.techInfo(D, st, 'kip', 'qshot');
  assert.strictEqual(q.kind, 'Skill'); assert.match(row(q, 'Cost'), /4 uses a rest \(4 left\)/); assert.strictEqual(row(q, 'Can miss'), 'yes, each hit'); assert.match(row(q, 'Hits'), /2 x 75%/);
  const c = RPG.techInfo(D, st, 'oda', 'clang');
  assert.match(row(c, 'May cause'), /Daze \(60% base\)/);
  assert.match(row(RPG.techInfo(D, st, 'oda', 'mend'), 'Heals'), /HP/);
  assert.strictEqual(row(RPG.techInfo(D, st, 'oda', 'ward'), 'Target'), 'one hero');
  assert.ok(RPG.BASIC.hit.rows.length && RPG.BASIC.guard.rows.length);
  assert.strictEqual(RPG.techInfo(D, st, 'kip', 'nope'), null);
});

test('walkable town: enter, people are solid, A talks; shop, rest and the Job Board say what they open', () => {
  const st = RPG.newGame(D, 't');
  RPG.townEnter(D, st, 'ember');
  assert.ok(RPG.inTown(st) && RPG.dgDef(D, st) === D.towns.ember);
  const R = RPG.dgRoom(D, st), bo = R.npcs.bo;
  assert.strictEqual(RPG.dgThing(D, st, bo.at[0], bo.at[1]).kind, 'npc');
  assert.ok(!RPG.dgFree(D, st, bo.at[0], bo.at[1]) && !RPG.dgFree(D, st, 1, 1), 'people and houses are solid');
  const path = RPG.dgPath(D, st, bo.at[0], bo.at[1]);
  assert.ok(path && path.length > 0);
  path.forEach((d) => RPG.dgStep(D, st, d));
  const a = RPG.dgAct(D, st);
  assert.strictEqual(a.kind, 'npc'); assert.ok(a.def.who === 'bo' || RPG.dgThing(D, st, ...a.def.at).kind === 'npc');
  const bt = RPG.npcTalk(D, st, bo);
  assert.deepStrictEqual(bt.lines, bo.lines); assert.strictEqual(bt.then, null);
  const P = RPG.townPeople(D, 'ember');
  assert.strictEqual(RPG.npcTalk(D, st, P.tess).then, 'shop');
  assert.strictEqual(RPG.npcTalk(D, st, P.nan).then, 'rest');
  assert.strictEqual(RPG.npcTalk(D, st, R.npcs.board).then, 'jobs');
  // the exit goes back to the route map
  const ex = RPG.dgPath(D, st, R.exit[0], R.exit[1]);
  let out = null;
  ex.forEach((d) => { out = RPG.dgStep(D, st, d); });
  assert.ok(out.exit);
});

test('town rooms: Ember Dome and Wellspring have 4 rooms joined by doors both ways; walk in a house and back out', () => {
  for (const t of ['ember', 'wellspring']) {
    const T = D.towns[t];
    assert.ok(T.rooms.length >= 4, t + ' rooms');
    assert.ok(T.rooms[0].exit && T.rooms.slice(1).every((R) => !R.exit), t + ': only the first room leads to the map');
    T.rooms.forEach((R, ri) => (R.doors || []).forEach((dr) => {
      assert.strictEqual(R.tiles[dr.at[1]][dr.at[0]], 'D', t + ' room ' + ri + ' door tile');
      const back = (T.rooms[dr.to].doors || []).find((b) => b.to === ri);
      assert.ok(back, t + ' room ' + ri + ' -> ' + dr.to + ' has a door back');
      assert.ok(Math.abs(back.at[0] - dr.toAt[0]) + Math.abs(back.at[1] - dr.toAt[1]) === 1, t + ': you arrive next to the door back');
    }));
    // every room can be reached from the first one
    const seen = new Set([0]), todo = [0];
    while (todo.length) for (const dr of T.rooms[todo.pop()].doors || []) if (!seen.has(dr.to)) { seen.add(dr.to); todo.push(dr.to); }
    assert.strictEqual(seen.size, T.rooms.length, t + ': every room joins up');
    // shop, rest and the Job Board are each somewhere in town
    const does = Object.values(RPG.townPeople(D, t)).map((n) => n.does).filter(Boolean).sort();
    assert.deepStrictEqual(does, t === 'ember' ? ['jobs', 'rest', 'shop'] : ['jobs', 'rest', 'shop', 'travel']);   // the Skiff post from ch2 on
  }
  // walk into Tess's shop, talk to her, walk back out to the Market Ring
  const st = RPG.newGame(D, 'r');
  RPG.townEnter(D, st, 'ember');
  const door = D.towns.ember.rooms[0].doors.find((d) => d.to === 1);
  let r = null;
  for (const d of RPG.dgPath(D, st, door.at[0], door.at[1])) r = RPG.dgStep(D, st, d);
  assert.ok(r.door && st.dg.room === 1, 'in the shop');
  const tess = RPG.dgRoom(D, st).npcs.tess;
  RPG.dgPath(D, st, tess.at[0], tess.at[1]).forEach((d) => RPG.dgStep(D, st, d));
  assert.strictEqual(RPG.dgAct(D, st).def.who, 'tess');
  const out = D.towns.ember.rooms[1].doors[0];
  for (const d of RPG.dgPath(D, st, out.at[0], out.at[1])) r = RPG.dgStep(D, st, d);
  assert.ok(r.door && st.dg.room === 0 && st.dg.x === 3 && st.dg.y === 3, 'back out in front of the shop');
});

test('job clients: talk offers the job, then waits, then turns in; a riddle job asks in order, a wrong pick starts over', () => {
  const st = RPG.newGame(D, 'j'), N = RPG.townPeople(D, 'ember');
  let t = RPG.npcTalk(D, st, N.tam);
  assert.strictEqual(t.offer, 'tamcrate'); assert.ok(t.lines.includes(D.jobs.tamcrate.text));
  RPG.jobTake(D, st, 'tamcrate');
  t = RPG.npcTalk(D, st, N.tam);
  assert.deepStrictEqual(t.lines, [D.jobs.tamcrate.wait]); assert.ok(!t.offer && !t.turnIn);
  st.flags.tamcrate = true;
  t = RPG.npcTalk(D, st, N.tam);
  assert.strictEqual(t.turnIn, 'tamcrate');
  const g0 = st.gold, got = RPG.jobTurnIn(D, st, 'tamcrate');
  assert.strictEqual(st.gold, g0 + D.jobs.tamcrate.reward.gold); assert.ok(got.exp > 0);
  assert.deepStrictEqual(RPG.npcTalk(D, st, N.tam).lines, [D.jobs.tamcrate.after]);
  // the riddle
  RPG.jobTake(D, st, 'riddle');
  t = RPG.npcTalk(D, st, N.fenn);
  assert.strictEqual(t.ask.i, 0);
  const A = D.jobs.riddle.need.asks;
  assert.strictEqual(RPG.jobAnswer(D, st, 'riddle', A[0].right), 'right');
  assert.strictEqual(RPG.jobQuestion(D, st, 'riddle').i, 1);
  assert.strictEqual(RPG.jobAnswer(D, st, 'riddle', (A[1].right + 1) % 3), 'wrong');
  assert.strictEqual(RPG.jobQuestion(D, st, 'riddle').i, 0, 'a wrong pick starts over');
  assert.strictEqual(RPG.jobState(D, st, 'riddle'), 'taken');
  A.forEach((q, i) => assert.strictEqual(RPG.jobAnswer(D, st, 'riddle', q.right), i === A.length - 1 ? 'done' : 'right'));
  assert.strictEqual(RPG.jobState(D, st, 'riddle'), 'ready');
  RPG.jobTurnIn(D, st, 'riddle');
  assert.ok(st.bag.includes('windcharm'));
  // every riddle answer is said somewhere in town talk
  const talk = JSON.stringify(RPG.townPeople(D, 'ember'));
  A.forEach((q) => assert.ok(new RegExp('\\b' + q.opts[q.right] + '\\b', 'i').test(talk), 'answer in town talk: ' + q.opts[q.right]));
});

test('event choices: pay the cost (never below 1 HP), get the gives, flags for jobs; a free "go round" plays again', () => {
  const st = RPG.newGame(D, 'ev'), max = RPG.heroStats(D, st, 'kip').hp;
  assert.strictEqual(RPG.sceneChoose(D, st, 'dunes', 1).got.gold, 0);
  assert.ok(!st.seen.dunes, 'walking round leaves the event to play again');
  st.heroes.oda.hp = 2;
  const g0 = st.gold, r = RPG.sceneChoose(D, st, 'dunes', 0);
  assert.strictEqual(r.lost, 10);
  assert.strictEqual(st.heroes.kip.hp, max - Math.round(max / 10));
  assert.strictEqual(st.heroes.oda.hp, 1, 'never below 1 HP');
  assert.ok(st.items.tamcrate === 1 && st.flags.tamcrate && st.gold === g0 + 25 && st.seen.dunes);
  assert.strictEqual(RPG.sceneChoose(D, st, 'dunes', 0), null, 'once only');
  assert.ok(RPG.placeDone(D, st, 'p9'));
});

test('data checks: npc people, shops and jobs resolve; a costly choice must give; an event needs a free choice', () => {
  const T = JSON.parse(JSON.stringify(D));
  assert.deepStrictEqual(RPG.checkTowns(T), []);
  T.towns.ember.rooms[0].npcs.bo.who = 'nobody';
  T.towns.ember.rooms[1].npcs.tess.does = 'dance';
  T.scenes.dunes.choice[0].gives = {};
  T.scenes.dunes.choice[1].cost = { hp: 5 };
  T.maps.ch1.places.p0.town = 'nowhere';
  const bad = RPG.checkTowns(T).join('\n');
  assert.match(bad, /npcs\.bo\.who: no people 'nobody'/);
  assert.match(bad, /unknown does 'dance'/);
  assert.match(bad, /a cost with nothing given/);
  assert.match(bad, /needs a choice that costs nothing/);
  assert.match(bad, /p0\.town: no towns 'nowhere'/);
  const T2 = JSON.parse(JSON.stringify(D));
  T2.maps.ch1.places.p9.kind = 'trap';
  assert.ok(RPG.mapRules(T2, T2.maps.ch1).some((x) => /traps are gone/.test(x)));
});

test('Pip Star Crew ch1 v2: the town teaches fights, combos, gear and EN; words short and kid-safe; no dead-end events', () => {
  const N = RPG.townPeople(D, 'ember'), all = JSON.stringify(N);
  assert.ok(/Hit/.test(all) && /combo/i.test(all) && /Gear/.test(all) && /EN/.test(all), 'the basics are taught');
  const UNSAFE = /\b(kill|killed|dead|die|dies|blood|gun|hate|stupid)\b/i;
  const lines = [].concat(...Object.values(N).map((n) => n.lines || []), ...Object.values(D.jobs).map((j) => [j.text, j.thanks, j.wait, j.after, j.wrong].filter(Boolean)),
    ...Object.values(D.jobs).map((j) => (j.need.asks || []).map((q) => q.q)));
  lines.forEach((l) => { assert.ok(l.split(/\s+/).length <= 12, 'under 12 words: ' + l); assert.ok(!UNSAFE.test(l), l); });
  Object.keys(D.people).forEach((p) => assert.ok(D.people[p].name && D.people[p].color));
  // every event on the map gives something set by hand, or offers a fixed choice; no traps
  const M = D.maps.ch1;
  Object.keys(M.places).forEach((p) => {
    const P = M.places[p];
    assert.notStrictEqual(P.kind, 'trap', p);
    if (P.kind !== 'event') return;
    const sc = D.scenes[P.scene];
    assert.ok(sc.choice || (sc.gives && Object.keys(sc.gives).length), p + ' gives something or offers a choice');
  });
  assert.ok(Object.values(M.places).filter((P) => P.kind === 'event').length >= 2);
  // chapter 1's side jobs (clients in Ember Dome): 4 in all, each pays gold and EXP
  const ch1Jobs = Object.values(N).map((n) => n.job).filter(Boolean).concat(Object.values(M.places).map((P) => P.job).filter(Boolean));
  assert.deepStrictEqual([...new Set(ch1Jobs)].sort(), ['lostgoggles', 'nightlights', 'riddle', 'tamcrate']);
  Object.values(D.jobs).forEach((j) => assert.ok(j.reward.gold > 0 && j.reward.exp > 0));
});
