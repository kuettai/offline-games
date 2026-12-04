// Logic tests for Map Rivals (v1.16.0). Run: node --test tests/logic-kingdoms.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../games/kingdoms/kingdoms.js');

// A plain test board: all field, no resources, capitals at C3 and the point opposite,
// no villages, one Spear (warrior) on each capital. Cells are r * n + c.
function flat(n = 11) {
  const st = K.create({ size: n === 14 ? 'medium' : 'small' }, 1);
  st.t = st.t.map(() => 'f');
  st.res = st.res.map(() => '');
  const a = 2 * n + 2, b = n * n - 1 - a;
  st.cities = [
    { at: a, owner: 0, level: 1, pop: 0, grown: 0, cap: true, wall: false, bonus: 0, name: 'A' },
    { at: b, owner: 1, level: 1, pop: 0, grown: 0, cap: true, wall: false, bonus: 0, name: 'B' }
  ];
  st.terr = st.terr.map(() => -1);
  st.cities.forEach((c, k) => { st.terr[c.at] = k; K.around(c.at, n, 1).forEach((j) => { if (st.terr[j] < 0) st.terr[j] = k; }); });
  st.units = [];
  st.players.forEach((p) => { p.seen = p.seen.map(() => 0); p.mem = {}; p.techs = []; p.stars = 50; });
  st.pending = [];
  return st;
}
const at = (n, r, c) => r * n + c;
function put(st, p, type, i, extra = {}) {
  const u = Object.assign({ id: st.nextId++, p, type, at: i, hp: K.UNITS[type].hp, home: -1, moved: false, acted: false, born: 0 }, extra);
  st.units.push(u);
  return u;
}

test('map generator: the same code gives the same map; 200 seeds per size are fair', () => {
  for (const n of [11, 14]) {
    assert.deepEqual(K.generate(4242, n), K.generate(4242, n));
    let worst = 0;
    for (let s = 0; s < 200; s++) {
      const m = K.generate(s * 37 + 11, n);
      assert.ok(m.attempt > 0, `seed ${s} size ${n}: ${m.why}`);
      worst = Math.max(worst, m.attempt);
      assert.equal(K.unfair(m), null);
      const [a, b] = m.caps;
      // point-symmetric spots: the same distance to the middle and to the edges
      assert.equal(a + b, n * n - 1);
      assert.ok(K.landPath(m.t, n, a, b), 'capitals joined over field and forest');
      // the starter kit next to each capital: 2 fruit, 1 animals, nothing else
      for (const k of [a, b]) {
        const ring = K.around(k, n, 1).map((j) => m.res[j]).filter(Boolean).sort();
        assert.deepEqual(ring, ['animals', 'fruit', 'fruit']);
        assert.equal(m.t[k], 'f');
      }
      // villages 3 or more apart and away from the capitals
      m.villages.forEach((v, i) => {
        assert.ok(K.dist(v, a, n) >= 3 && K.dist(v, b, n) >= 3);
        m.villages.slice(i + 1).forEach((w) => assert.ok(K.dist(v, w, n) >= 3));
      });
    }
    assert.ok(worst < 400);
  }
});

test('codes: Y11-01234 and Y14-01234 round-trip; others are refused', () => {
  assert.equal(K.code(1234, 11), 'Y11-01234');
  assert.deepEqual(K.parseCode('y14-1234'), { n: 14, seed: 1234 });
  assert.deepEqual(K.parseCode(' Y11-01234 '), { n: 11, seed: 1234 });
  assert.equal(K.parseCode('Y12-01234'), null);
  assert.equal(K.parseCode('S2-01234'), null);
  const a = K.create({ size: 'small' }, 777), b = K.create({ size: 'small' }, 777);
  assert.deepEqual(a.t, b.t);
  assert.equal(a.code, 'Y11-00777');
  assert.equal(K.citiesOf(a, 0).length, 1);
  const nv = a.cities.filter((c) => c.owner === -1).length;
  assert.ok(nv >= 6 && nv <= 8, 'villages: ' + nv);
  assert.equal(K.create({ size: 'medium' }, 777).n, 14);
});

test('movement: 8 neighbours, Horse (rider) 2, forest stops, mountains need Climbing, water needs Sailing', () => {
  const st = flat(), n = 11, c = at(n, 5, 5);
  const w = put(st, 0, 'warrior', c);
  assert.equal(Object.keys(K.reach(st, w)).length, 8);
  const r = put(st, 0, 'rider', at(n, 8, 8));
  // a rider on open field reaches the whole 5 x 5 around it (24 squares)
  st.units = [r];
  assert.equal(Object.keys(K.reach(st, r)).length, 24);
  // forest stops: the far squares behind a forest ring are out of reach
  K.around(r.at, n, 1).forEach((j) => { st.t[j] = 'w'; });
  assert.equal(Object.keys(K.reach(st, r)).length, 8);
  // mountains: none without Climbing
  K.around(r.at, n, 1).forEach((j) => { st.t[j] = 'm'; });
  assert.equal(Object.keys(K.reach(st, r)).length, 0);
  st.players[0].techs.push('climbing');
  assert.equal(Object.keys(K.reach(st, r)).length, 8);
  // shallow water: Sailing; going onto the water stops; there it is a Raft (move 2)
  K.around(r.at, n, 1).forEach((j) => { st.t[j] = 's'; });
  assert.equal(Object.keys(K.reach(st, r)).length, 0);
  st.players[0].techs.push('sailing');
  assert.equal(Object.keys(K.reach(st, r)).length, 8);
  const m = K.move(st, r.id, at(n, 8, 9));
  assert.ok(m.ok);
  assert.equal(K.stats(st, r).name, 'Raft');
  assert.equal(K.stats(st, r).range, 2);
  // ocean needs Navigation and must be entered from the water
  st.t[at(n, 8, 10)] = 'o';
  r.moved = false;
  assert.equal(K.reach(st, r)[at(n, 8, 10)], undefined);
  st.players[0].techs.push('navigation');
  assert.ok(K.reach(st, r)[at(n, 8, 10)]);
});

test('movement: units block squares; stepping next to an enemy stops; one move a turn', () => {
  const st = flat(), n = 11;
  const r = put(st, 0, 'rider', at(n, 5, 5));
  put(st, 1, 'warrior', at(n, 5, 8));
  put(st, 0, 'warrior', at(n, 5, 6));
  const reach = K.reach(st, r);
  assert.equal(reach[at(n, 5, 6)], undefined, 'own unit blocks');
  // (4,7) is next to the enemy at (5,8): it can be entered, but (3,8) beyond it only via another path
  assert.ok(reach[at(n, 4, 7)]);
  assert.ok(K.move(st, r.id, at(n, 4, 7)).ok);
  assert.deepEqual(K.reach(st, r), {}, 'moved already');
});

test('combat: the formula, the preview, strike back, range and terrain', () => {
  const st = flat(), n = 11;
  const a = put(st, 0, 'warrior', at(n, 5, 5)), d = put(st, 1, 'warrior', at(n, 5, 6));
  // full health: A = 2, D = 2 -> hit round(8 * 2 / 4) = 4; defender at 6: D' = 2 * 1.6 / 2 = 1.6 -> back round(4 * 1.6 / 3.6) = 2
  assert.deepEqual(K.forecast(st, a, d), { hit: 4, back: 2, kills: false, dies: false });
  const r = K.attack(st, a.id, d.at);
  assert.ok(r.ok);
  assert.equal(d.hp, 6); assert.equal(a.hp, 8);
  assert.ok(a.acted && a.moved, 'an attack ends the unit\u2019s turn');
  assert.equal(K.attack(st, a.id, d.at).ok, false);
  // forest: defence x1.5 -> D = 3 -> hit round(8 * 2 / 5) = 3
  const st2 = flat(), a2 = put(st2, 0, 'warrior', at(n, 5, 5)), d2 = put(st2, 1, 'warrior', at(n, 5, 6));
  st2.t[d2.at] = 'w';
  assert.equal(K.forecast(st2, a2, d2).hit, 3);
  // a city wall: x2.5
  st2.t[d2.at] = 'f';
  st2.cities.push({ at: d2.at, owner: 1, level: 1, pop: 0, grown: 0, cap: false, wall: true, bonus: 0, name: 'W' });
  assert.equal(K.defBonus(st2, d2), 2.5);
  // an archer at range 2 takes no strike back from a warrior (range 1)
  const st3 = flat(), ar = put(st3, 0, 'archer', at(n, 5, 4)), d3 = put(st3, 1, 'warrior', at(n, 5, 6));
  assert.deepEqual(K.targets(st3, ar), [d3.at]);
  const f = K.forecast(st3, ar, d3);
  assert.equal(f.back, 0);
  // a kill removes the unit and gives no strike back
  d3.hp = 2;
  const k = K.attack(st3, ar.id, d3.at);
  assert.ok(k.killed); assert.equal(K.unitAt(st3, at(n, 5, 6)), null); assert.equal(ar.hp, 10);
  // at least 1 damage
  const st4 = flat(), weak = put(st4, 0, 'defender', at(n, 5, 5), { hp: 1 }), tough = put(st4, 1, 'defender', at(n, 5, 6));
  st4.t[tough.at] = 'm';
  assert.ok(K.forecast(st4, weak, tough).hit >= 1);
});

test('capture: next turn, unmoved, on land; a village becomes a level 1 city; the capital wins', () => {
  const st = flat(), n = 11, v = at(n, 5, 5);
  st.cities.push({ at: v, owner: -1, level: 0, pop: 0, grown: 0, cap: false, wall: false, bonus: 0, name: 'V' });
  const u = put(st, 0, 'warrior', at(n, 5, 4));
  assert.ok(K.move(st, u.id, v).ok);
  assert.equal(K.canCapture(st, u), false, 'not on the turn it arrives');
  u.moved = false; u.acted = false;   // its next turn
  assert.ok(K.canCapture(st, u));
  const r = K.capture(st, u.id);
  assert.ok(r.ok && r.village);
  const c = K.cityAt(st, v);
  assert.equal(c.owner, 0); assert.equal(c.level, 1);
  assert.equal(K.ownerOf(st, at(n, 5, 6)), 0, 'claims the land round it');
  assert.equal(st.phase, 'play');
  // taking the enemy capital ends the game
  const cap = st.cities[1].at;
  const w = put(st, 0, 'warrior', cap);
  st.turn = 0;
  assert.ok(K.capture(st, w.id).ok);
  assert.equal(st.phase, 'over'); assert.equal(st.winner, 0); assert.equal(st.reason, 'capital');
});

test('capture: all of a player\u2019s cities taken (capital first moved to a non-capital) also wins; boats cannot capture', () => {
  const st = flat(), n = 11;
  st.cities[1].cap = false;                   // a kingdom whose only city is not its capital
  const w = put(st, 0, 'warrior', st.cities[1].at);
  assert.ok(K.capture(st, w.id).ok);
  assert.equal(st.reason, 'cities'); assert.equal(st.winner, 0);
  const st2 = flat(), i = at(n, 5, 5);
  st2.t[i] = 's';
  st2.cities.push({ at: i, owner: -1, level: 0, pop: 0, grown: 0, cap: false, wall: false, bonus: 0, name: 'V' });
  const b = put(st2, 0, 'warrior', i);
  assert.equal(K.canCapture(st2, b), false);
});

test('techs: tree order, cost = tier x (cities + 2) + 2, unlocks units and gathering', () => {
  const st = flat();
  assert.equal(K.TECHS.length, 9);
  assert.equal(K.techCost(st, 0, 'trapping'), 5);
  assert.equal(K.techCost(st, 0, 'archery'), 8);
  assert.equal(K.techCost(st, 0, 'navigation'), 11);
  st.cities.push({ at: 60, owner: 0, level: 1, pop: 0, grown: 0, cap: false, wall: false, bonus: 0, name: 'C' });
  assert.equal(K.techCost(st, 0, 'trapping'), 6, 'one more city, dearer');
  assert.equal(K.canResearch(st, 'archery'), false, 'needs Trapping');
  assert.ok(K.research(st, 'trapping').ok);
  assert.equal(st.players[0].stars, 44);
  assert.equal(K.research(st, 'trapping').ok, false, 'once');
  assert.equal(K.canTrain(st, st.cities[0].at, 'archer'), false);
  assert.ok(K.research(st, 'archery').ok);
  assert.ok(K.canTrain(st, st.cities[0].at, 'archer'));
  st.players[0].stars = 3;
  assert.equal(K.canResearch(st, 'climbing'), false, 'not enough stars');
});

test('cities: gather to grow, level up at level + 1 population, a reward each level, unit cap', () => {
  const st = flat(), n = 11, c = st.cities[0];
  const ring = K.around(c.at, n, 1);
  st.res[ring[0]] = 'fruit'; st.res[ring[1]] = 'fruit'; st.res[ring[2]] = 'animals'; st.res[ring[3]] = 'ore';
  K.look(st, 0);
  assert.equal(K.canHarvest(st, 0, ring[2]), false, 'animals need Trapping');
  assert.ok(K.harvest(st, ring[0]).ok);
  assert.equal(c.pop, 1); assert.equal(st.players[0].stars, 48);
  const r = K.harvest(st, ring[1]);
  assert.ok(r.levelUp); assert.equal(c.level, 2); assert.equal(c.pop, 0);
  assert.deepEqual(st.pending, [c.at]);
  assert.equal(K.harvest(st, ring[3]).ok, false, 'pick the reward first');
  assert.equal(K.endTurn(st).ok, false, 'pick the reward first');
  assert.deepEqual(K.rewards(st).map((x) => x.id), ['stars', 'unit', 'wall']);
  assert.ok(K.reward(st, 'stars').ok);
  assert.equal(c.bonus, 1);
  assert.equal(K.income(st, 0), 2 + 1 + 1 + 1, 'level 2 -> 3, +1 bonus, +1 capital');
  // ore: Mining, 5 stars, +2 population
  st.players[0].techs.push('climbing', 'mining');
  st.t[ring[3]] = 'm';
  assert.ok(K.harvest(st, ring[3]).ok);
  assert.equal(c.pop, 2);
  // a city keeps level + 1 units
  assert.equal(K.cap(c), 3);
  assert.ok(K.train(st, c.at, 'warrior').ok);
  const u = K.unitAt(st, c.at);
  assert.ok(u.moved && u.acted, 'new units wait a turn');
  assert.equal(K.canTrain(st, c.at, 'warrior'), false, 'square taken');
  // the gathered resource is gone; not on someone else\u2019s land
  assert.equal(st.res[ring[0]], '');
  const far = st.cities[1].at + 1;
  st.res[far] = 'fruit';
  assert.equal(K.canHarvest(st, 0, far), false);
});

test('turns: income from round 2, healing, the turn limit and the score', () => {
  const st = flat(), n = 11;
  st.limit = 2;
  st.players[0].stars = 0; st.players[1].stars = 0;
  const w = put(st, 0, 'warrior', st.cities[0].at, { hp: 4 });
  assert.ok(K.endTurn(st).ok);                   // P1 -> P2, round 1: no income yet
  assert.equal(st.turn, 1); assert.equal(st.players[1].stars, 0);
  assert.equal(w.hp, 8, 'healed 4 in its own city');
  const e = K.endTurn(st);                         // P2 -> P1, round 2
  assert.equal(st.round, 2); assert.equal(e.gain, 3); assert.equal(st.players[0].stars, 3);
  K.endTurn(st);
  st.players[1].techs.push('fishing');
  const end = K.endTurn(st);                       // end of round 2 = the limit
  assert.ok(end.over);
  assert.equal(st.phase, 'over'); assert.equal(st.reason, 'score'); assert.equal(st.winner, 1);
  assert.equal(K.score(st, 1), 20 + 10);
  assert.equal(K.score(st, 0), 20 + 3);
  // equal scores: a draw
  const s2 = flat(); s2.limit = 1; K.endTurn(s2); K.endTurn(s2);
  assert.equal(s2.winner, -1);
});

test('fog: units and cities see 2 squares (3 from a mountain); seen squares stay seen; memory of cities', () => {
  const st = flat(), n = 11, c = st.cities[0];
  const v = K.visible(st, 0);
  assert.equal(v.filter(Boolean).length, 25, 'a city sees a 5 x 5');
  assert.equal(v[st.cities[1].at], 0);
  const u = put(st, 0, 'warrior', at(n, 2, 6));
  st.t[u.at] = 'm';
  assert.ok(K.visible(st, 0)[at(n, 2, 9)], 'a mountain sees 3');
  K.look(st, 0);
  const seenBefore = st.players[0].seen.filter(Boolean).length;
  st.t[u.at] = 'f'; u.moved = false;
  // walk away: the seen squares stay seen, but are no longer visible
  u.at = at(n, 6, 6);
  K.look(st, 0);
  assert.ok(st.players[0].seen.filter(Boolean).length >= seenBefore);
  assert.equal(K.visible(st, 0)[at(n, 2, 9)], 0);
  assert.equal(st.players[0].seen[at(n, 2, 9)], 1);
  // enemy units out of sight are not attack targets
  put(st, 1, 'warrior', at(n, 0, 10));
  assert.deepEqual(K.targets(st, u), []);
  // the move result says when something new came into view (undo is allowed only when not)
  const st2 = flat(), w2 = put(st2, 0, 'warrior', st2.cities[0].at);
  K.look(st2, 0);
  assert.equal(K.move(st2, w2.id, at(n, 2, 3)).revealed, true);
  const st3 = flat(), w3 = put(st3, 0, 'warrior', at(n, 2, 3));
  K.look(st3, 0);
  w3.moved = false;
  assert.equal(K.move(st3, w3.id, at(n, 2, 2)).revealed, false);
  assert.ok(c);
});

test('save / load: JSON round trip; broken saves are refused', () => {
  const st = K.create({ size: 'medium', limit: 50 }, 31337);
  st.players[0].techs.push('fishing');
  const back = K.restore(JSON.parse(JSON.stringify(st)));
  assert.ok(back);
  assert.deepEqual(back, JSON.parse(JSON.stringify(st)));
  assert.equal(back.limit, 50);
  assert.equal(K.restore(null), null);
  assert.equal(K.restore({ v: 2 }), null);
  const bad = JSON.parse(JSON.stringify(st)); bad.t[0] = 'x';
  assert.equal(K.restore(bad), null);
  const bad2 = JSON.parse(JSON.stringify(st)); bad2.units[0].type = 'dragon';
  assert.equal(K.restore(bad2), null);
  const bad3 = JSON.parse(JSON.stringify(st)); bad3.t.pop();
  assert.equal(K.restore(bad3), null);
});
