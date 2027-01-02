// Pip Star Crew chapter 3 (Salt Sea) data tests, data only (chapter 3 is not wired into index.js / ids.js yet;
// tests/rpg-star-ch3-load.js joins it the way the integrator will). Checks: ids (ch3/ids.js, bare frozen ids,
// c3_ prefix), every reference (also the new fields the engine does not read yet), the route map (rules, main
// scenes in order, every place reachable), Saltmarket (rooms, doors, people, riddle answers in town talk), the
// Wreck (reach, notes, the secret), every side job finishable, the Salt Wyrm sheet, story words, the hand-off from
// chapter 2 and Lumo's join, the EXP walk to the boss (EXP-CURVE: Lv 14) and the gear / gold bands.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const idsAll = require('../games/rpg/scenario/star/ids.js');

const L = require('./rpg-star-ch3-load.js').load();
const D = L.D, own = L.own, ids3 = L.ids3;
// the ids chapters 1-2 list (ids.js without its /* ch3 */ part)
const ids0 = {}; for (const t of Object.keys(idsAll)) ids0[t] = idsAll[t].filter((id) => !(ids3[t] || []).includes(id));
const M = D.maps.ch3;
const BARE = { heroes: ['lumo'], techs: ['gust', 'gust2', 'spark', 'spark2', 'lull', 'sap', 'song', 'gust3', 'spark3', 'oldwords',
  'wayback', 'haste', 'mark', 'snap2', 'mendall', 'revive', 'ward2', 'charge2'], combos: ['heathammer', 'icegale', 'sunlance', 'thunderdrop'],
status: ['chill'], maps: ['ch3'] };
const ELEMENTS = ['frost', 'gust', 'spark', 'snap'];
const has = (t, id) => !!(D[t] && D[t][id]);
const loot = (id) => has('items', id) || has('gear', id);

test('ch3 ids: ids.js after /* ch3 */ lists exactly what ch3 defines; bare frozen ids; c3_ on every local id; none on main', () => {
  assert.deepStrictEqual(L.bad, []);
  for (const t of Object.keys(own)) assert.deepStrictEqual(own[t].slice().sort(), (ids3[t] || []).slice().sort(), t);
  for (const t of Object.keys(ids3)) assert.ok(own[t], t + ' listed but no file defines it');
  for (const t of Object.keys(ids3)) {
    for (const id of ids3[t]) {
      assert.match(id, /^[a-z0-9_]+$/);
      assert.ok(!(ids0[t] || []).includes(id), t + ' ' + id + ' is already on main');
      if (BARE[t]) assert.ok(BARE[t].includes(id), t + ' ' + id + ' is not a frozen bare id');
      else assert.ok(id.startsWith('c3_') || (t === 'scenes' && id === 'c3intro'), t + ' ' + id + ' needs the c3_ prefix');
    }
  }
  for (const t of Object.keys(BARE)) assert.deepStrictEqual(ids3[t].slice().sort(), BARE[t].slice().sort(), 'all frozen ' + t + ' are here');
  assert.deepStrictEqual(RPG.check(D), []);
  assert.deepStrictEqual(Check.reachable(D, 'c3_wreck'), []);
  assert.deepStrictEqual(Check.reachable(D, 'c3_saltmarket', 'towns'), []);
});

test('ch3 refs: the new fields point at real things (scrolls, job scene, notes, learnAdd, combos, statuses)', () => {
  for (const id of ids3.items) { const I = D.items[id]; if (I.book) assert.ok(has('combos', I.book), id + ' book'); }
  for (const id of ids3.jobs) {
    const J = D.jobs[id];
    if (J.scene) assert.ok(has('scenes', J.scene), id + ' scene');
    for (const it of (J.need.items || [])) assert.ok(has('items', it), id + ' needs ' + it);
    for (const it of J.reward.items) assert.ok(loot(it), id + ' reward ' + it);
  }
  for (const h of Object.keys(L.learnAdd)) {
    assert.ok(['kip', 'oda', 'bex'].includes(h), 'learnAdd only for old heroes');
    for (const [lv, t] of L.learnAdd[h]) { assert.ok(has('techs', t), t); assert.ok(lv >= 5 && lv <= 14, t + ' Lv ' + lv); }
  }
  for (const id of ids3.techs) {
    const T = D.techs[id];
    if (T.el) assert.ok(ELEMENTS.includes(T.el), id + ' element');
    if (typeof T.base === 'string') assert.ok(has('techs', T.base), id + ' base');
    if (T.status) assert.ok(has('status', T.status));
    assert.ok(['foe', 'foes', 'hero', 'heroes'].includes(T.target), id + ' target');
    assert.ok(T.text && T.name);
  }
  for (const id of ids3.combos) {
    const C = D.combos[id];
    for (const p of C.parts) assert.ok(has('techs', p), id + ' part ' + p);
    if (C.first) assert.ok(C.parts.includes(C.first));
    if (C.status) assert.ok(has('status', C.status));
  }
  for (const id of ids3.foes) {
    const F = D.foes[id];
    for (const k of Object.keys(F.el || {})) assert.ok(ELEMENTS.includes(k), id + ' el ' + k);
    for (const m of F.moves) if (m.status) assert.ok(has('status', m.status), id + ' ' + m.name);
    for (const d of F.drop || []) assert.ok(loot(d), id + ' drop ' + d);
  }
  // every ch3 combo can be found in chapter 3: a scene gives it or a scroll from a chest / job holds it
  const given = new Set();
  for (const s of ids3.scenes) for (const c of (D.scenes[s].gives || {}).book || []) given.add(c);
  for (const it of ids3.items) if (D.items[it].book) given.add(D.items[it].book);
  assert.deepStrictEqual([...given].sort(), ids3.combos.slice().sort());
});

test('ch3 map: rules on every path, main scenes in order, every place reachable, scenery, follows ch2', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  assert.strictEqual(M.from, 'ch2');
  assert.strictEqual(M.chapter, 3);
  assert.ok(has('scenes', M.open));
  assert.ok(M.scenery && M.scenery.look && M.scenery.deco.length);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 6, 'paths ' + paths.length);
  for (const p of paths) {
    const at = M.main.map((sc) => p.findIndex((q) => M.places[q].scene === sc));
    assert.ok(at.every((i) => i >= 0) && at.every((i, k) => k === 0 || i > at[k - 1]), 'main order on ' + p.join(','));
    assert.strictEqual(p[p.length - 1], M.boss);
  }
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch3', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  const shown = Object.keys(M.places).filter((p) => RPG.SHOWN[M.places[p].kind]);
  assert.deepStrictEqual(shown.sort(), ['q19', 'q4']);
  for (const p of Object.keys(M.places)) {
    const P = M.places[p], sc = P.kind === 'event' && D.scenes[P.scene];
    if (P.chest) for (const it of P.chest.items) assert.ok(loot(it), p + ' ' + it);
    if (sc && (sc.choice || []).some((c) => c.cost && c.cost.hp)) {
      for (const q of RPG.linked(M, p).filter((q) => M.places[q].row > P.row)) assert.ok(['chest', 'camp'].includes(M.places[q].kind), p + ' -> ' + q);
    }
  }
  // the chapter 2 save moves here: ch2 boss beaten -> next chapter is ch3, with its opening scene
  const s2 = RPG.newGame(D, 'h');
  s2.map = { id: 'ch2', at: 'q18', from: null, seen: {}, won: {} };
  s2.dgs.mothcave = { sw: {}, wall: {}, boss: true };
  assert.strictEqual(RPG.nextMap(D, s2), 'ch3');
  assert.strictEqual(RPG.nextChapter(D, s2), 'c3intro');
  assert.strictEqual(s2.map.id, 'ch3');
});

test('ch3 town: Saltmarket rooms and doors both ways, shop / rest / Job Board, every client, riddle answers said in town', () => {
  const T = D.towns.c3_saltmarket;
  assert.strictEqual(M.places.q4.town, 'c3_saltmarket');
  assert.ok(T.rooms.length >= 3);
  const all = T.rooms.flatMap((R) => Object.values(R.npcs));
  assert.deepStrictEqual([...new Set(all.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop', 'travel']);   // travel: the Skiff post (star-route-boards)
  T.rooms.forEach((R, ri) => {
    const W = R.tiles[0].length;
    for (const row of R.tiles) assert.strictEqual(row.length, W, R.name);
    for (const d of R.doors || []) {
      assert.strictEqual(R.tiles[d.at[1]][d.at[0]], 'D', R.name + ' door');
      const back = (T.rooms[d.to].doors || []).find((e) => e.to === ri);
      assert.ok(back, R.name + ' -> ' + T.rooms[d.to].name + ' has a door back');
      assert.strictEqual(T.rooms[d.to].tiles[d.toAt[1]][d.toAt[0]], '.', 'lands on floor');
    }
    for (const [id, n] of Object.entries(R.npcs)) {
      assert.ok(has('people', n.who), id + ' who');
      assert.strictEqual(R.tiles[n.at[1]][n.at[0]], '.', id + ' stands on floor');
      for (const l of n.lines || []) assert.ok(l.split(/\s+/).length <= 12, l);
    }
  });
  const clients = all.map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids3.jobs.slice().sort());
  const talk = all.flatMap((n) => n.lines || []).join(' ').toLowerCase();
  for (const j of ids3.jobs) for (const q of D.jobs[j].need.asks || []) {
    const word = q.opts[q.right].toLowerCase().replace(/^the /, '');
    assert.ok(talk.includes(word), j + ': "' + word + '" is said in town');
  }
  assert.strictEqual(T.rooms[0].tiles[T.rooms[0].exit[1]][T.rooms[0].exit[0]], 'E');
});

test('ch3 dungeon: the Wreck reaches every chest, holds the 3 notes and the Heat Hammer scroll, the wheel secret, camp and boss', () => {
  const G = D.dungeons.c3_wreck;
  assert.strictEqual(M.places[M.boss].dungeon, 'c3_wreck');
  const chests = G.rooms.flatMap((R) => Object.values(R.chests || {}));
  const items = chests.flatMap((c) => c.items);
  for (const n of D.jobs.c3_books.need.items) assert.strictEqual(items.filter((i) => i === n).length, 1, n);
  assert.ok(items.includes('c3_hammerscroll'));
  const cap = chests.find((c) => c.secret);
  assert.ok(cap && cap.items.includes('c3_brineboots') && cap.gold === 500, 'captain chest');
  const deck = G.rooms.find((R) => Object.values(R.chests || {}).includes(cap));
  assert.ok(deck.sw && deck.tiles.some((r) => r.includes('G')), 'the wheel opens a hatch');
  assert.ok(G.rooms.some((R) => R.camp) && G.rooms.some((R) => R.pad));
  const B = G.rooms.find((R) => R.boss).boss;
  assert.strictEqual(B.group, 'c3_g_wyrm');
  assert.ok(has('scenes', B.scene) && has('scenes', B.after));
  for (const R of G.rooms) for (const f of R.foes || []) assert.ok(has('groups', f.group), f.id);
});

test('ch3 side jobs: three, each finishable the way a player does it, each pays', () => {
  assert.strictEqual(ids3.jobs.length, 3);
  for (const j of ids3.jobs) {
    const J = D.jobs[j];
    assert.ok(J.wait && J.after && J.thanks && J.client && J.text, j + ' words');
    assert.ok(J.reward.gold > 0 && J.reward.exp > 0 && J.reward.items.length, j + ' pays');
    const st = RPG.newGame(D, 'j' + j);
    RPG.jobTake(D, st, j);
    if (J.need.won) {
      const P = M.places[J.need.won];
      assert.ok(P && P.job === j && has('groups', P.group), j + ' place');
      st.map.id = 'ch3'; st.map.won[J.need.won] = 1;   // a win counts on the job's own map (RPG.jobWon)
      assert.strictEqual(RPG.jobState(D, st, j), 'ready');
      assert.ok(RPG.jobTurnIn(D, st, j));
    } else if (J.need.asks) {
      for (const q of J.need.asks) assert.notStrictEqual(RPG.jobAnswer(D, st, j, q.right), 'wrong');
      assert.strictEqual(RPG.jobState(D, st, j), 'ready');
      assert.ok(RPG.jobTurnIn(D, st, j));
    } else {
      // need.items (ENGINE NEEDS 7): open the Wreck's chests, then each note is in the pouch
      for (const R of D.dungeons.c3_wreck.rooms) for (const c of Object.values(R.chests || {})) RPG.takeLoot(D, st, c);
      for (const it of J.need.items) assert.ok(st.items[it] > 0, it);
      RPG.takeLoot(D, st, J.reward);
      assert.ok(J.scene && D.scenes[J.scene].gives.book.includes('sunlance'));
    }
  }
});

test('ch3 boss: the Salt Wyrm sheet is complete (parts, HP, big move, dive, counter, shell, weak spots, combo, drop)', () => {
  const G = D.groups.c3_g_wyrm, B = D.bosses[G.boss];
  assert.strictEqual(B.lv, 13);
  const parts = G.foes.map((f) => D.foes[f]);
  assert.ok(parts.every((p) => p.part));
  assert.deepStrictEqual(parts.filter((p) => p.core).map((p) => p.name), ['Salt Wyrm']);
  assert.strictEqual(parts.reduce((s, p) => s + p.hp, 0), 3400);   // Head 2,400 after the integrate-ch3 sim tune
  const head = D.foes.c3_wyrmhead, tail = D.foes.c3_wyrmtail, crust = D.foes.c3_wyrmcrust;
  assert.deepStrictEqual([head.hp, tail.hp, crust.hp], [2400, 600, 400]);
  assert.ok(tail.counter && tail.counter.power > 0);
  assert.ok(crust.hard === 0 && crust.breakBy === 'tech');
  for (const p of parts) { assert.strictEqual(p.el.frost, 2); assert.strictEqual(p.el.gust, 1.5); }
  assert.deepStrictEqual([B.big.at, B.big.every, B.big.pct, B.big.status], [6, 5, 60, 'chill']);
  assert.ok(B.big.warn >= 3 && B.big.name && B.big.hint);
  assert.deepStrictEqual([B.dive.below, B.dive.rounds], [30, 1]);
  assert.ok(has('foes', B.dive.part));
  assert.ok(B.phases.length && B.phases[0].below === 30);
  assert.strictEqual(B.teach, 'icegale');
  assert.strictEqual(D.combos.icegale.area, 'all');
  assert.ok(head.drop.includes('c3_brinestaff') && head.drop.includes('c3_skiffkey') && head.gold === 800);
  // Ice Gale is in a main scene before the Wreck (REVIEW E3), and its parts are Kip's and Lumo's
  const at = M.main.indexOf('c3_drawing');
  assert.ok(at >= 0 && D.scenes.c3_drawing.gives.book.includes('icegale'));
  assert.ok(D.heroes.kip.learn.some((l) => l[1] === 'frost') && D.heroes.lumo.learn.some((l) => l[1] === 'gust' && l[0] <= D.heroes.lumo.join));
});

test('ch3 story: bubbles under 12 words, kid-safe, no source-series names, Old Orla, the joins, the end flag', () => {
  const BAD = /\b(phantasy|sega|alis|motavia|dezoris|palma|rykros|chaz|rune|rika|wren|demi|raja|kyra|seth|hahn|gryz|zio|dark force|algol|esper|mother|climate|digger)\b/i;
  const UNSAFE = /\b(kill|killed|dead|die|dies|died|blood|gun|hate|stupid)\b/i;
  for (const id of ids3.scenes) {
    const sc = D.scenes[id];
    assert.ok(has('scenes', id) && sc.bg && sc.title);
    sc.lines.forEach((l, i) => {
      assert.ok(l.text.split(/\s+/).length <= 12, id + ': ' + l.text);
      assert.ok(!BAD.test(l.text) && !UNSAFE.test(l.text), id + ': ' + l.text);
      assert.ok(l.who === 'say' || has('heroes', l.who) || has('people', l.who), id + ': who ' + l.who);
      if (l.who !== 'say') assert.ok(RPG.sceneActors(sc, i).some((a) => a.id === l.who), id + ' line ' + i + ': ' + l.who + ' is on stage');
    });
  }
  const words = JSON.stringify([ids3.foes.map((f) => D.foes[f].name), ids3.gear.map((g) => D.gear[g].name), ids3.items.map((i) => D.items[i]),
    ids3.jobs.map((j) => D.jobs[j]), ids3.people.map((p) => D.people[p].name)]);
  assert.ok(!BAD.test(words) && !UNSAFE.test(words));
  assert.ok(/Orla/.test(JSON.stringify(ids3.scenes.map((s) => D.scenes[s]))));
  assert.deepStrictEqual(D.scenes.c3_reader.gives.join, ['lumo']);
  assert.ok(D.scenes.c3_iknew.gives.flags.includes('ch3done'));
  assert.ok(/copy/i.test(JSON.stringify(D.scenes.c3intro.lines)) && /reader/i.test(JSON.stringify(D.scenes.c3intro.lines)), 'E1: Mara left a copy; a reader');
  assert.ok(D.scenes.c3_market.lines.some((l) => l.who === 'c3_squawk'), 'the funny scene is the parrot');
  assert.ok(/Buried Lab/.test(M.end.text), 'ends where chapter 4 begins');
  for (const s of ids3.scenes) for (const f of (D.scenes[s].gives || {}).flags || []) assert.ok(f === 'ch3done' || f.startsWith('c3_'), f);
});

test('ch3 party: Lumo joins at Lv 12 knowing his techs; learnAdd techs come at their levels; nothing for guests', () => {
  const st = RPG.newGame(D, 'p');
  st.ch = 2;
  RPG.join(D, st, 'bex', false);
  for (const h of st.party) st.heroes[h].lv = 14;
  assert.ok(!RPG.known(D, st, 'oda').includes('mendall') && !RPG.known(D, st, 'kip').includes('haste'), 'learnAdd techs wait for chapter 3');
  st.ch = 3;
  for (const h of st.party) st.heroes[h].lv = 10;
  RPG.sceneEnd(D, st, 'c3_reader');
  assert.deepStrictEqual(st.party, ['kip', 'oda', 'bex', 'lumo']);
  assert.strictEqual(st.heroes.lumo.lv, 12);
  const k = RPG.known(D, st, 'lumo');
  for (const t of ['gust', 'spark', 'gust2', 'spark2', 'lull']) assert.ok(k.includes(t), t);
  assert.ok(!k.includes('sap'));
  assert.ok(RPG.known(D, st, 'oda').includes('mendall') && RPG.known(D, st, 'oda').includes('revive'));
  assert.ok(RPG.known(D, st, 'kip').includes('haste') && !RPG.known(D, st, 'kip').includes('snap2'));
  st.heroes.kip.lv = 12; st.heroes.oda.lv = 14; st.heroes.bex.lv = 13;
  assert.ok(RPG.known(D, st, 'kip').includes('snap2') && RPG.known(D, st, 'oda').includes('ward2') && RPG.known(D, st, 'bex').includes('charge2'));
  for (const c of ids3.combos) for (const p of D.combos[c].parts) assert.ok(!D.heroes.mara.learn.some((l) => l[1] === p));
});

test('ch3 balance (data walk): a typical path from Lv 10 or 11 reaches Lv 14 at the Salt Wyrm (EXP-CURVE.md 4)', () => {
  const gexp = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);
  const walkers = D.dungeons.c3_wreck.rooms.flatMap((R) => (R.foes || []).map((f) => f.group));
  const path = ['q1', 'q7', 'q10', 'q13', 'q18'];
  assert.ok(RPG.mapPaths(M).some((p) => path.every((q) => p.includes(q))), 'a real path');
  const n = path.length + walkers.length;
  assert.ok(n >= 15 && n <= 22, 'fights ' + n);
  for (const lv of [10, 11]) {
    const st = RPG.newGame(D, 'e');
    st.party = ['kip']; st.heroes.kip.lv = lv; st.heroes.kip.exp = 0;
    RPG.addExp(D, st, path.concat(walkers).reduce((s, g) => s + gexp(M.places[g] ? M.places[g].group : g), 0));
    assert.strictEqual(st.heroes.kip.lv, 14, 'from Lv ' + lv);
  }
});

test('ch3 bands: shop weapons ATK 10-14 and shop gear 200-600 gold (REVIEW A11); files stay small', () => {
  const sold = new Set(ids3.shops.flatMap((s) => D.shops[s].stock));
  for (const id of ids3.gear) {
    const g = D.gear[id];
    if (sold.has(id) || id === 'c3_brinestaff') {
      if (g.slot === 'weapon') assert.ok(g.atk >= 10 && g.atk <= 14, id + ' atk ' + g.atk);
      assert.ok(g.price >= 200 && g.price <= 600, id + ' price ' + g.price);
    }
  }
  for (const j of ids3.jobs) assert.ok(D.jobs[j].reward.gold <= 600);
  const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');
  for (const f of require(path.join(dir, 'ch3', 'files.js')).FILES.concat(['ch3/files.js'])) {
    assert.ok(fs.statSync(path.join(dir, f)).size < 40000, f);
  }
});
