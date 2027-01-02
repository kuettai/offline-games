// Pip Star Crew route boards (offline-apps-design/new-ideas/star-route-boards/DESIGN.md): the CH4 split into two
// boards with a gate link, fog (only the next branch in view), job rings, the Lamp once a board, the Skiff to past
// towns (town only, no free heal, side trips), the Book's Jobs list, and old saves (mid-CH4, past-chapter jobs).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;
const RB = require('../games/rpg/scenario/ribbon/index.js').data;
const Sim3 = require('../tools/rpg-star-ch3-sim.js');

const M = D.maps.ch4;
const A = ['c4_p0', 'c4_p1', 'c4_p2', 'c4_p3', 'c4_p4', 'c4_p5', 'c4_p6', 'c4_p7', 'c4_p8', 'c4_p9', 'c4_p10'];
// A chapter 3 save cleared by the bots, moved on to chapter 4 (its past: ch1, ch2, ch3).
function ch4State() {
  const st = Sim3.run(4, {}).st;
  st.dgs.c3_wreck = { boss: true }; st.done = true; st.dg = null; st.fight = null; st.pending = null;
  RPG.nextChapter(D, st);
  return st;
}
const base = ch4State();
const fresh = () => RPG.loadSave(D, RPG.saveText(base));

test('ch4 boards: A = c4_p0-c4_p10 (switchback), B = c4_p11-c4_p24 (descent); one gate link; rules and paths unchanged', () => {
  assert.deepStrictEqual(Object.keys(M.boards), ['a', 'b']);
  assert.strictEqual(M.boards.a.shape, 'switchback'); assert.strictEqual(M.boards.b.shape, 'descent');
  for (const p of Object.keys(M.places)) {
    assert.strictEqual(RPG.boardOf(M, p), A.includes(p) ? 'a' : 'b', p);
    const at = M.places[p].at;
    assert.ok(Array.isArray(at) && at.every((v) => v >= 0 && v <= 1), p + ' at in 0..1');
  }
  assert.deepStrictEqual(RPG.gateLinks(M), [['c4_p10', 'c4_p11']]);
  assert.ok(M.boards.a.gates.c4_p11 && M.boards.b.gates.c4_p10, 'each board draws the far end of the gate');
  assert.strictEqual(M.boards.a.goal, 'c4_p10'); assert.strictEqual(M.boards.b.goal, 'c4_p24');
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  // no two places on one board sit on top of each other (44 px rings at 360 wide)
  for (const b of ['a', 'b']) {
    const ps = Object.keys(M.places).filter((p) => M.places[p].board === b), H = M.boards[b].h;
    const xy = (p) => [24 + M.places[p].at[0] * 312, 24 + M.places[p].at[1] * (H - 48)];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) {
      const a = xy(ps[i]), c = xy(ps[j]);
      assert.ok(Math.hypot(a[0] - c[0], a[1] - c[1]) >= 48, ps[i] + ' and ' + ps[j] + ' too close');
    }
  }
});

test('fog: start = the start place and its links; a walk adds the next branch; two links out stays hidden', () => {
  const st = fresh();
  assert.ok(RPG.fogOn(D, st));
  const view = () => Object.keys(M.places).filter((p) => RPG.inView(D, st, p)).sort();
  assert.deepStrictEqual(view(), ['c4_p0', 'c4_p1', 'c4_p2']);
  assert.ok(RPG.walk(D, st, 'c4_p1'));
  assert.deepStrictEqual(view(), ['c4_p0', 'c4_p1', 'c4_p2', 'c4_p3']);
  assert.ok(RPG.walk(D, st, 'c4_p3'));
  assert.deepStrictEqual(view(), ['c4_p0', 'c4_p1', 'c4_p2', 'c4_p3', 'c4_p4', 'c4_p5', 'c4_p6']);
  assert.ok(!RPG.inView(D, st, 'c4_p8'), 'two links out');
  // walking rules are the same as without fog
  assert.deepStrictEqual(RPG.nextPlaces(D, st).sort(), ['c4_p1', 'c4_p4', 'c4_p5', 'c4_p6']);
  // a map with no fog rule (Ribbon): everything in view, as before
  const rs = RPG.newGame(RB, 'x');
  assert.ok(!RPG.fogOn(RB, rs));
  assert.ok(Object.keys(RB.maps[rs.map.id].places).every((p) => RPG.inView(RB, rs, p)));
  assert.strictEqual(RPG.curBoard(RB, rs), null);
});

test('gate link: walk Lab 0 -> Caretaker bay swaps to board B, and back up to board A', () => {
  const st = fresh();
  A.forEach((p) => { st.map.seen[p] = true; });
  st.map.at = 'c4_p10';
  assert.strictEqual(RPG.curBoard(D, st), 'a');
  assert.ok(RPG.walk(D, st, 'c4_p11'));
  assert.strictEqual(RPG.curBoard(D, st), 'b');
  assert.ok(RPG.canGo(D, st, 'c4_p10'), 'back up the lift');
  assert.ok(RPG.walk(D, st, 'c4_p10'));
  assert.strictEqual(RPG.curBoard(D, st), 'a');
  assert.ok(RPG.canGo(D, st, 'c4_p9'), 'and on to Lab Camp');
});

test('job rings: a taken job shows a ring once its spot is in view, not in fog, not once done', () => {
  const st = fresh();
  RPG.jobTake(D, st, 'c4_notes');
  assert.deepStrictEqual(RPG.jobPlace(D, 'c4_notes'), { map: 'ch4', place: 'c4_p5' });
  assert.deepStrictEqual(RPG.jobRings(D, st), [], 'Survey stake is in fog');
  RPG.walk(D, st, 'c4_p1'); RPG.walk(D, st, 'c4_p3');
  assert.deepStrictEqual(RPG.jobRings(D, st), [{ job: 'c4_notes', place: 'c4_p5' }]);
  st.flags.c4_notes = true;
  assert.deepStrictEqual(RPG.jobRings(D, st), [], 'found: no ring');
  // a won target on board B, drawn only while on board B
  assert.deepStrictEqual(RPG.jobPlace(D, 'c4_quiet'), { map: 'ch4', place: 'c4_p18' });
  assert.deepStrictEqual(RPG.jobPlace(D, 'kite'), { map: 'ch2', place: 'q7' }, 'q7 of the client town map');
  assert.deepStrictEqual(RPG.jobPlace(D, 'c3_thieves'), { map: 'ch3', place: 'q6' });
});

test('Lamp under fog: lights 2 links out on this board, once a board; old lit: true saves see it all', () => {
  const st = fresh();
  RPG.walk(D, st, 'c4_p1'); RPG.walk(D, st, 'c4_p3');
  assert.ok(RPG.lampCan(D, st));
  const lit = RPG.lampUse(D, st).sort();
  assert.deepStrictEqual(lit, ['c4_p0', 'c4_p1', 'c4_p2', 'c4_p4', 'c4_p5', 'c4_p6', 'c4_p7', 'c4_p8']);
  assert.ok(RPG.inView(D, st, 'c4_p8') && RPG.placeLook(D, st, 'c4_p8') === 'chest');
  assert.ok(!RPG.inView(D, st, 'c4_p9'));
  assert.ok(!RPG.lampCan(D, st), 'once on board A');
  st.map.at = 'c4_p11'; st.map.seen.c4_p11 = true;
  assert.ok(RPG.lampCan(D, st), 'again on board B');
  const old = fresh(); old.map.lit = true;
  assert.ok(!RPG.fogOn(D, old) && RPG.inView(D, old, 'c4_p24') && !RPG.lampCan(D, old));
});

test('Skiff: past towns after ch3; ride there and back keeps the map, HP, EN and camps; town only', () => {
  const st = fresh();
  assert.deepStrictEqual(RPG.pastTowns(D, st).map((x) => x.town), ['c3_saltmarket', 'wellspring', 'ember']);
  assert.ok(!RPG.travelTo(D, st, 'wellspring'), 'only from a town');
  RPG.walk(D, st, 'c4_p1'); RPG.walk(D, st, 'c4_p3');
  RPG.townEnter(D, st, 'c4_labcamp');
  const kip = st.heroes.kip; kip.hp = 5; const en = kip.en, map = JSON.stringify(st.map), heal = JSON.stringify(st.heal || {});
  assert.ok(RPG.canTravel(D, st, 'wellspring') && !RPG.canTravel(D, st, 'c4_labcamp') && !RPG.canTravel(D, st, 'c5_brindle'));
  assert.ok(RPG.travelTo(D, st, 'wellspring'));
  assert.deepStrictEqual(st.visit, { town: 'wellspring', map: 'ch2', home: 'c4_labcamp' });
  assert.strictEqual(st.dg.id, 'wellspring'); assert.ok(st.dg.town);
  assert.strictEqual(kip.hp, 5, 'the ride heals nothing'); assert.strictEqual(kip.en, en);
  // from a past town: on to another past town, or home
  assert.ok(RPG.canTravel(D, st, 'ember') && RPG.canTravel(D, st, 'c4_labcamp') && !RPG.canTravel(D, st, 'wellspring'));
  assert.ok(RPG.travelTo(D, st, 'c4_labcamp'));
  assert.strictEqual(st.visit, null); assert.strictEqual(st.dg.id, 'c4_labcamp');
  assert.strictEqual(JSON.stringify(st.map), map, 'the ch4 map is untouched');
  assert.strictEqual(JSON.stringify(st.heal || {}), heal, 'no camp recharged');
  assert.strictEqual(kip.hp, 5);
});

test('no free heal: a past inn costs this chapter\'s price (40 g in ch4); short of gold, no rest', () => {
  const st = fresh();
  RPG.townEnter(D, st, 'c4_labcamp');
  RPG.travelTo(D, st, 'ember');
  assert.strictEqual(RPG.innCost(D, st, 'ember'), 40);
  st.gold = 39; st.heroes.kip.hp = 5;
  assert.ok(!RPG.innPay(D, st, 'ember')); assert.strictEqual(st.heroes.kip.hp, 5);
  st.gold = 100;
  assert.ok(RPG.innPay(D, st, 'ember')); assert.strictEqual(st.gold, 60);
  RPG.travelBack(D, st);
  assert.strictEqual(RPG.innCost(D, st, 'ember'), D.towns.ember.inn != null ? D.towns.ember.inn : 40, 'no visit: as before');
});

test('side trips: a taken ch2 job whose spot was never done; a fight win or a find readies it; turn in pays once', () => {
  const st = fresh();
  st.jobs.kite = 'taken'; delete st.past.ch2.won.q7;
  st.jobs.water = 'taken'; delete st.flags.waterjug;
  RPG.townEnter(D, st, 'c4_labcamp');
  assert.deepStrictEqual(RPG.sideTrips(D, st), [], 'not in a past town');
  RPG.travelTo(D, st, 'wellspring');
  const trips = RPG.sideTrips(D, st).map((t) => t.job).sort();
  assert.ok(trips.includes('kite') && trips.includes('water'));
  const f = RPG.sideTrip(D, st, 'kite');
  assert.deepStrictEqual(f, { kind: 'fight', group: D.maps.ch2.places.q7.group, map: 'ch2', place: 'q7', name: D.maps.ch2.places.q7.name });
  assert.strictEqual(RPG.jobState(D, st, 'kite'), 'taken');
  RPG.tripWon(D, st, 'ch2', 'q7');
  assert.strictEqual(RPG.jobState(D, st, 'kite'), 'ready');
  assert.ok(!RPG.sideTrips(D, st).some((t) => t.job === 'kite'), 'won: no more trip');
  const s = RPG.sideTrip(D, st, 'water');
  assert.strictEqual(s.kind, 'spot'); assert.ok(st.flags.waterjug);
  assert.strictEqual(RPG.jobState(D, st, 'water'), 'ready');
  const g0 = st.gold, got = RPG.jobTurnIn(D, st, 'kite');
  assert.ok(got && st.gold > g0); assert.strictEqual(RPG.jobTurnIn(D, st, 'kite'), null, 'once');
  assert.strictEqual(RPG.sideTrip(D, st, 'c4_notes'), null, 'not this town\'s job');
  // a side trip fight lost: back in the town, rested for gold (no crash on a town)
  st.dg.x = 1; RPG.lose(D, st);
  assert.ok(st.dg && st.dg.town && st.dg.id === 'wellspring');
});

test('Book jobs: taken and ready jobs of every chapter, with town, chapter and where', () => {
  const st = fresh();
  st.jobs = { kite: 'taken', water: 'taken', c4_notes: 'taken', c4_quiet: 'taken', c3_parrot: 'done' };
  st.flags.waterjug = true; delete st.past.ch2.won.q7;
  RPG.walk(D, st, 'c4_p1'); RPG.walk(D, st, 'c4_p3');
  const J = RPG.jobList(D, st), by = Object.fromEntries(J.list.map((x) => [x.job, x]));
  assert.strictEqual(J.done, 1);
  assert.deepStrictEqual([by.water.state, by.water.town, by.water.ch, by.water.where], ['ready', 'wellspring', 2, 'past']);
  assert.deepStrictEqual([by.kite.state, by.kite.where], ['taken', 'trip']);
  assert.deepStrictEqual([by.c4_notes.where, by.c4_quiet.where], ['ring', 'fog']);
  assert.strictEqual(J.list[0].state, 'ready', 'ready first');
});

test('old saves: mid-ch4 (board B), a lit map, a bad visit, past-chapter jobs all load and work', () => {
  // a save from before boards: at the pod, the old shape (no lamps, no visit), a ch2 job taken and never done
  const st = fresh();
  ['c4_p1', 'c4_p3', 'c4_p4', 'c4_p7', 'c4_p9', 'c4_p10', 'c4_p11', 'c4_p13', 'c4_p15'].forEach((p) => { st.map.seen[p] = true; });
  st.map.at = 'c4_p15'; st.jobs.kite = 'taken'; delete st.past.ch2.won.q7;
  const back = RPG.loadSave(D, RPG.saveText(st));
  assert.strictEqual(RPG.curBoard(D, back), 'b');
  assert.ok(RPG.inView(D, back, 'c4_p16') && RPG.inView(D, back, 'c4_p11') && !RPG.inView(D, back, 'c4_p20'));
  assert.ok(back.map.seen.c4_p4, 'seen places kept');
  assert.ok(RPG.walk(D, back, 'c4_p13') && RPG.walk(D, back, 'c4_p11') && RPG.walk(D, back, 'c4_p10'), 'walk back up to board A');
  assert.strictEqual(RPG.curBoard(D, back), 'a');
  assert.strictEqual(RPG.jobList(D, back).list.find((x) => x.job === 'kite').where, 'trip');
  // a visit left in a save whose town is not set up: dropped, the game goes on
  const bad = fresh(); bad.visit = { town: 'nowhere', map: 'ch2', home: 'c4_labcamp' };
  assert.strictEqual(RPG.loadSave(D, RPG.saveText(bad)).visit, null);
  const lamp = fresh(); lamp.map.lamps = 'x';
  assert.ok(!('lamps' in RPG.loadSave(D, RPG.saveText(lamp)).map));
  // a visit saved in a past town reloads there
  const v = fresh(); RPG.townEnter(D, v, 'c4_labcamp'); RPG.travelTo(D, v, 'wellspring');
  const vb = RPG.loadSave(D, RPG.saveText(v));
  assert.deepStrictEqual(vb.visit, v.visit); assert.strictEqual(vb.dg.id, 'wellspring');
});
