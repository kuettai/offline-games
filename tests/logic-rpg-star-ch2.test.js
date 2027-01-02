// Pip Star Crew chapter 2 (Wind Road) data tests: ids listed and known, the route map (rules, every place
// reachable by walking), the Wellspring town (people, shop, jobs, tiles), every side job completable, the event
// choice, the Moth Cave reach, story words, the party hand-off (Bex joins, guest Mara joins and leaves, the save
// carries over from chapter 1), and a lean balance check with the human-like bot (tools/rpg-star-ch2-sim.js).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const Sim = require('../tools/rpg-star-ch2-sim.js');

const L = require('./rpg-star-ch2-load.js').load();
const D = L.D, X = L.X, ids2 = L.ids2;
const M = D.maps.ch2;

test('ch2 ids: every id is listed in ids.js and defined once; refs resolve; rpg-check is clean', () => {
  assert.deepStrictEqual(L.bad, []);
  for (const t of Object.keys(ids2)) {
    const have = Object.keys((D[t] || X[t]) || {});
    for (const id of ids2[t]) assert.ok(have.includes(id), t + ' ' + id + ' is not defined');
    for (const id of ids2[t]) assert.match(id, /^[a-z0-9_]+$/);
  }
  for (const t of Object.keys(ids2)) for (const id of ids2[t]) assert.ok((L.ids[t] || []).includes(id), t + ' ' + id + ' not in ids.js');
  assert.deepStrictEqual(Check.check('star'), []);
  assert.deepStrictEqual(Check.reachable(D, 'mothcave'), []);
});

test('ch2 map: rules hold on every path, main scenes in order, every place can be reached by walking', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 6, 'paths ' + paths.length);
  for (const p of paths) assert.ok(p.includes('q3') && p.includes('q4') && p.includes('q11') && p[p.length - 1] === 'q18');
  // walk the map like a player: forward to new places, back along seen ones
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch2', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  const shown = Object.keys(M.places).filter((p) => RPG.SHOWN[M.places[p].kind]);
  assert.deepStrictEqual(shown.sort(), ['q18', 'q4']);
  // an event that costs HP is followed only by a chest or camp (the old trap rule)
  for (const p of Object.keys(M.places)) {
    const P = M.places[p], sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc && (sc.choice || []).some((c) => c.cost && c.cost.hp)) {
      for (const q of RPG.linked(M, p).filter((q) => M.places[q].row > P.row)) assert.ok(['chest', 'camp'].includes(M.places[q].kind), p + ' -> ' + q);
    }
  }
});

test('ch2 event: the sand slide offers a fixed choice; every pick says something and its items are real', () => {
  const sc = D.scenes.sandslide;
  assert.strictEqual(M.places.q14.kind, 'event');
  assert.strictEqual(sc.choice.length, 2);
  for (const c of sc.choice) {
    assert.ok(c.label && c.say);
    for (const it of (c.gives && c.gives.items) || []) assert.ok(D.items[it] || D.gear[it], it);
  }
  assert.ok(sc.choice.some((c) => !c.cost), 'one pick is free');
});

test('ch2 town: Wellspring people, shop, rest, Job Board and job clients; npcs stand on floor and can be reached', () => {
  const T = X.towns.wellspring;
  assert.strictEqual(M.places.q4.town, 'wellspring');
  const does = Object.values(RPG.townPeople(D, 'wellspring')).map((n) => n.does).filter(Boolean).sort();
  assert.deepStrictEqual(does, ['jobs', 'rest', 'shop', 'travel']);   // travel: the Skiff post (star-route-boards)
  T.rooms.forEach((R, ri) => {
    const W = R.tiles[0].length;
    for (const row of R.tiles) assert.strictEqual(row.length, W);
    const solid = new Set();
    for (const [id, n] of Object.entries(R.npcs)) {
      assert.ok(X.people[n.who] || D.heroes[n.who], id + ': who ' + n.who);
      assert.strictEqual(R.tiles[n.at[1]][n.at[0]], '.', id + ' stands on floor');
      if (n.shop) assert.ok(D.shops[n.shop]);
      if (n.job) assert.ok(D.jobs[n.job]);
      for (const l of n.lines || []) assert.ok(l.split(/\s+/).length <= 12, l);
      solid.add(n.at.join(','));
    }
    const start = R.start || T.rooms.flatMap((x) => x.doors || []).find((d) => d.to === ri).toAt;
    const seen = new Set(), q = [start];
    while (q.length) {
      const [x, y] = q.shift(), k = x + ',' + y, c = (R.tiles[y] || '').charAt(x);
      if (seen.has(k) || !c || !'.DE'.includes(c) || solid.has(k)) continue;
      seen.add(k); q.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
    }
    for (const [id, n] of Object.entries(R.npcs)) assert.ok([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => seen.has((n.at[0] + dx) + ',' + (n.at[1] + dy))), id + ' can be reached');
    for (const d of R.doors || []) assert.ok(seen.has(d.at.join(',')), 'room ' + ri + ' door can be reached');
  });
  assert.strictEqual(T.rooms[0].tiles[T.rooms[0].exit[1]][T.rooms[0].exit[0]], 'E');
});

test('ch2 side jobs: three, each with a client in town, a place on the map, and a reward; all can be finished', () => {
  const jobs = ids2.jobs;
  assert.ok(jobs.length >= 2 && jobs.length <= 3);
  const clients = Object.values(RPG.townPeople(D, 'wellspring')).map((n) => n.job).filter(Boolean);
  for (const j of jobs) {
    const J = D.jobs[j];
    assert.ok(clients.includes(j), j + ' has a client');
    assert.ok(J.wait && J.after && J.thanks, j + ' words');
    assert.ok(J.reward.gold > 0 && J.reward.exp > 0 && J.reward.items.length, j + ' pays');
    const at = Object.keys(M.places).find((p) => M.places[p].job === j);
    assert.ok(at, j + ' has a map place');
    // finish it the way a player does
    const st = RPG.newGame(D, 'j' + j);
    RPG.jobTake(D, st, j);
    assert.strictEqual(RPG.jobState(D, st, j), 'taken');
    if (J.need.flag) { assert.strictEqual(M.places[at].flag, J.need.flag); st.flags[M.places[at].flag] = true; }
    if (J.need.won) { assert.strictEqual(J.need.won, at); assert.ok(D.groups[M.places[at].group]); st.map.id = 'ch2'; st.map.won[at] = 1; }   // a win counts on the job's own map (RPG.jobWon)
    assert.strictEqual(RPG.jobState(D, st, j), 'ready');
    const got = RPG.jobTurnIn(D, st, j);
    assert.ok(got && RPG.jobState(D, st, j) === 'done');
  }
  // the job boss can be beaten at the level the chapter expects plus a little farming
  const runs = [];
  for (let i = 0; i < 40; i++) {
    const st = RPG.newGame(D, 'jb' + i);
    for (const h of st.party) st.heroes[h].lv = 11;
    Sim.join(st, 'bex', false); st.heroes.bex.lv = 11; Sim.join(st, 'mara', true); st.items.cookgel = 3; RPG.rest(D, st);
    runs.push(require('../tools/rpg-star-ch2-bot.js').fight(D, st, 'g2_burrower', {}, RPG.rng(i)).over);
  }
  assert.ok(runs.filter((r) => r === 'win').length >= 30, 'job boss wins ' + runs.filter((r) => r === 'win').length + '/40');
});

test('ch2 story: bubbles under 12 words, kid-safe, the scenes give the joins, the combo and the chapter end', () => {
  const BAD = /\b(phantasy|sega|alis|motavia|dezoris|palma|rykros|chaz|rune|rika|wren|demi|raja|kyra|seth|hahn|gryz|zio|dark force|algol|esper)\b/i;
  const UNSAFE = /\b(kill|killed|dead|die|dies|blood|gun|hate|stupid)\b/i;
  for (const id of ids2.scenes) {
    const sc = D.scenes[id];
    for (const l of sc.lines) {
      assert.ok(l.text.split(/\s+/).length <= 12, id + ': ' + l.text);
      assert.ok(!BAD.test(l.text) && !UNSAFE.test(l.text), id + ': ' + l.text);
      assert.ok(l.who === 'say' || D.heroes[l.who] || X.people[l.who], id + ': who ' + l.who);
      if (l.who !== 'say') assert.ok(sc.actors[l.who], id + ': ' + l.who + ' is on stage');
    }
  }
  const words = JSON.stringify([ids2.foes.map((f) => D.foes[f].name), ids2.gear.map((g) => D.gear[g].name), ids2.jobs.map((j) => D.jobs[j])]);
  assert.ok(!BAD.test(words) && !UNSAFE.test(words));
  assert.deepStrictEqual(D.scenes.wagon.gives.join, ['bex']);
  assert.deepStrictEqual(D.scenes.wagon.gives.guest, ['mara']);
  assert.deepStrictEqual(D.scenes.horn.gives.leave, ['mara']);
  assert.ok(D.scenes.queen.gives.book.includes('arcrush'));
  assert.strictEqual(D.bosses.dustqueen.teach, 'arcrush');
  assert.ok(D.scenes.horn.gives.flags.includes('ch2done'));
  assert.ok(/Salt Sea is next/.test(M.end.text) && /Drift/.test(D.maps.ch5.end.text) && !/More chapters/.test(D.maps.ch5.end.text) && D.maps.ch6.end.credits.length, 'chapter 6 is the end: credits, no more-chapters words');
});

test('ch2 party: guests are in no combo and have fixed gear; Bex has the Arc Rush part', () => {
  assert.ok(D.heroes.mara.guest);
  for (const c of Object.values(D.combos)) for (const p of c.parts) assert.ok(!D.heroes.mara.learn.some((l) => l[1] === p), 'mara in ' + c.name);
  for (const g of Object.keys(D.gear)) if (D.gear[g].who && D.gear[g].who.includes('mara')) assert.deepStrictEqual(D.gear[g].who, ['mara']);
  assert.ok(D.heroes.bex.learn.some((l) => l[1] === 'charge'));
  assert.deepStrictEqual(D.combos.arcrush.parts.sort(), ['charge', 'snap']);
});

test('ch2 hand-off: a chapter 1 save carries over; Bex joins at Lv 6+, Mara joins then leaves, nothing is lost', () => {
  const st = Sim.playCh1(7);
  assert.ok(st && st.flags.ch1done);
  const gold = st.gold, kip = st.heroes.kip.lv, items = JSON.stringify(st.items), bag = st.bag.length;
  Sim.nextChapter(st);
  assert.strictEqual(st.map.id, 'ch2');
  assert.strictEqual(st.ch, 2);
  assert.strictEqual(st.gold, gold);
  assert.strictEqual(st.heroes.kip.lv, kip);
  assert.strictEqual(JSON.stringify(st.items), items);
  assert.strictEqual(st.bag.length, bag);
  assert.ok(st.book.freezelock, 'Freeze Lock stays in the book');
  Sim.sceneEnd(st, 'wagon');
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex', 'mara']);
  assert.ok(st.heroes.bex.lv >= 6);
  Sim.sceneEnd(st, 'horn');
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex']);
  assert.ok(!st.heroes.mara);
});

test('balance (lean, 200 runs): Lv 10 at the Dust Queen with no farming, clearable; combos and farming both help', () => {
  const r = Sim.main(200);
  assert.strictEqual(r.lvAtBoss, 10);
  assert.ok(r.clear >= 90, 'clear ' + r.clear);
  assert.ok(r.bossFirstTry >= 55 && r.bossFirstTry <= 92, 'first try ' + r.bossFirstTry);
  assert.ok(r.boss.lv9Combo.win > r.boss.lv9NoCombo.win + 20, 'combos help');
  assert.ok(r.boss.lv13NoCombo.win >= r.boss.lv9NoCombo.win + 30, 'farming helps');
});

test('Dust Queen is grounded at 30% HP: both Wings fall, Sand Spiral stops; the log says so', () => {
  const st = Sim.playCh1(3);
  Sim.nextChapter(st); Sim.sceneEnd(st, 'wagon');
  const b = RPG.startFight(D, st, 'g2_queen', { boss: 'dustqueen' });
  const q = b.foes.find((f) => f.id === 'queen');
  q.hp = Math.round(q.max * 0.31);
  b.round = 6;   // Sand Spiral is due this round
  assert.strictEqual(RPG.bigCountdown(D, b), 0);
  const orders = st.party.map((h) => ({ hero: h, act: { type: 'hit', target: q.uid } }));
  let ev = [];
  for (let k = 0; k < 6 && !b.grounded; k++) { ev = RPG.playRound(D, st, b, orders); b.round = 6; }
  assert.ok(b.grounded, 'grounded');
  assert.ok(b.foes.filter((f) => f.id === 'stormwing' || f.id === 'veilwing').every((f) => f.down), 'both Wings are down');
  assert.ok(ev.some((e) => e.t === 'ground') && !ev.some((e) => e.t === 'big'), 'no Spiral once grounded');
  assert.strictEqual(RPG.bigCountdown(D, b), null);
  assert.match(RPG.logLine(D, b, ev.find((e) => e.t === 'ground')), /grounded/);
});

test('Wild Swing has a set 70% hit chance, whatever AIM and DODGE are; its card says so', () => {
  assert.strictEqual(D.techs.wildswing.hit, 70);
  let hits = 0, n = 4000;
  const r = RPG.rng(11);
  for (let k = 0; k < n; k++) if (RPG.rollHit(r, { aim: 99, atk: 10 }, { dodge: 0, def: 0 }, 2, 70).hit) hits++;
  assert.ok(Math.abs(hits / n - 0.7) < 0.03, 'hit rate ' + hits / n);
  const st = Sim.playCh1(3); Sim.nextChapter(st); Sim.sceneEnd(st, 'wagon');
  const card = RPG.techInfo(D, st, 'bex', 'wildswing');
  assert.ok(card.rows.some((r2) => /70% to hit/.test(r2[1])));
});
