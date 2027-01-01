// Pip Ember & Ribbon chapter 1 (Ash on the Crown) data tests: the route map on every path, every place can be walked
// to, Millbrook and the Ember Bridge can be walked, town moves resolve (CONTRACT.md 5), jobs can be finished and the
// riddle answers are in town talk, the Chain Hound sheet, the band table (CONTRACT.md 7: gear, gold, Knots), the level
// the no-farm path gives at the boss, the cut-scene data, and every ch1 art id draws an SVG with no outside URL.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C1 = require('../games/rpg/scenario/ribbon/ch1/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids1 = require(path.join(dir, C1.IDS)).ids;
const D = S.data, M = D.maps.ch1;
const npcs = (t) => D.towns[t].rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));

test('ch1 map: rules on every path, both main scenes in order, every place reachable, the start party is Soren', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) assert.ok(p.includes('p1') && p.includes('p11') && p.includes('p7') && p[p.length - 1] === 'p17');
  const st = RPG.newGame(D, 'w');
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  assert.deepStrictEqual(st.party, ['soren']);
  assert.deepStrictEqual(M.party, { only: ['soren'], lv: 1 });
  for (const P of Object.values(M.places)) {
    const sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) { assert.ok(sc.gives || sc.choice, P.name); if (sc.choice) assert.ok(sc.choice.some((c) => !c.cost)); }
  }
  assert.strictEqual(D.scenes.c1_fall.gives.flags[0], 'c1done');
});

test('ch1 town and dungeon: Millbrook (shop, rest, Job Board, clients) and the Ember Bridge can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c1_millbrook', 'towns'), []);
  assert.deepStrictEqual(Check.reachable(D, 'c1_bridge'), []);
  const N = npcs('c1_millbrook');
  assert.deepStrictEqual([...new Set(N.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const n of N) assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor');
  const G = D.dungeons.c1_bridge, last = G.rooms.find((r) => r.boss);   // the boss room (room 1; side rooms come after it)
  assert.ok(last.camp && last.boss && D.groups[last.boss.group].boss === 'c1_chainhound');
  assert.ok(G.rooms[0].npcs.nessa, 'a boss hint at the way in');
  assert.ok(G.rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests).some((k) => k.secret)), 'a cracked-wall secret');
});

test('ch1 town moves: shapes follow CONTRACT.md 5, owners are Soren, ranks are 1-2, nothing on the main path needs one', () => {
  const N = npcs('c1_millbrook').filter((n) => n.moves);
  assert.ok(N.length >= 4);
  const kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.strictEqual(D.rules.moves[m], 'soren', n.key + ' ' + m + ': ch1 has only Soren');
    assert.ok(X.rank >= 1 && X.rank <= 2 && X.text, n.key + ' ' + m);
    const g = X.gives || {};
    (g.items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (g.shop) assert.ok(D.shops[g.shop]);
    if (m === 'challenge') { assert.ok(D.groups[X.group] && D.groups[X.group].duel); }
  }
  assert.deepStrictEqual([...kinds].sort(), ['challenge', 'read']);
  // no job or main scene needs a town-move flag
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  for (const J of Object.values(D.jobs)) assert.ok(!moveFlags.has(J.need.flag), 'a job needs a town move');
});

test('ch1 jobs: each can be finished, the client stands in Millbrook, riddle answers are in town talk', () => {
  const clients = npcs('c1_millbrook').map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids1.jobs.slice().sort());
  for (const j of ids1.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold >= 50 && J.reward.gold <= 120 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.flag) assert.ok(Object.values(D.scenes).some((s) => (s.gives && s.gives.flags || []).includes(J.need.flag)), j + ' flag');
  }
  const talk = npcs('c1_millbrook').flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/weak hit cuts a knot/.test(talk) && /three steps on one move/.test(talk) && /ember bridge/.test(talk));
  const asks = D.jobs.c1_riddle.need.asks;
  assert.deepStrictEqual(asks.map((a) => a.opts[a.right]), ['A hit it is weak to', 'Three', 'The Ember Bridge']);
});

test('ch1 boss: the Chain Hound sheet (Lock Jaw needs the Chain, a +2 Knot howl, 5 Knots = Ember Edge with 3 Steps)', () => {
  const B = D.bosses.c1_chainhound, G = D.groups.c1_g_hound;
  assert.deepStrictEqual(G.foes, ['c1_hound', 'c1_chain']);
  assert.ok(D.foes.c1_hound.core && D.foes.c1_hound.boss && B.lv === 5);
  assert.strictEqual(B.big.needs, 'c1_chain');
  assert.strictEqual(B.phases[0].knot, 2);
  const E = D.techs.emberedge;
  assert.strictEqual(E.hits + D.rules.step.spend, D.foes.c1_hound.knots, 'Ember Edge + 3 Steps cuts every Knot');
  assert.ok(D.foes.c1_hound.weak.includes(E.el) && D.foes.c1_chain.weak.includes(E.arm));
  assert.ok(D.scenes.c1_bridge.cut === 'c1Hound' && D.scenes.c1_intro.cut === 'c1Opening');
});

test('ch1 bands (CONTRACT.md 7): gear and prices, foe HP and Knots, every foe weak to Sword or Ember', () => {
  for (const g of ids1.gear) { const G = D.gear[g]; assert.ok(G.price >= 20 && G.price <= 130, g); if (G.slot === 'weapon') assert.ok(G.atk >= 3 && G.atk <= 7 && G.who.includes('soren'), g); }
  for (const f of ids1.foes) {
    const F = D.foes[f];
    assert.ok(F.weak.some((k) => k === 'sword' || k === 'ember'), f + ': Soren can cut it');
    if (F.boss) continue;
    assert.ok(F.lv >= 1 && F.lv <= 5, f);
    assert.ok(F.elite || F.hp <= 60 ? F.knots >= 2 && F.knots <= 4 : true, f + ' knots');
    if (!F.elite && F.exp == null) assert.ok(F.hp >= 25 && F.hp <= 46, f + ' hp ' + F.hp);
  }
});

test('ch1 level: the no-farm path reaches Lv 4-5 at the Chain Hound (Lv 5), with the Star EXP curve', () => {
  const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);
  const walk = D.dungeons.c1_bridge.rooms.reduce((s, R) => s + (R.foes || []).reduce((t, f) => t + gx(f.group), 0), 0);
  const lvs = RPG.mapPaths(M).map((p) => { let e = walk; p.forEach((q) => { if (M.places[q].group) e += gx(M.places[q].group); }); let lv = 1; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv; });
  assert.ok(Math.min(...lvs) >= 4 && Math.max(...lvs) <= 5, 'Lv ' + Math.min(...lvs) + '-' + Math.max(...lvs));
});

test('ch1 cut-scenes: shot data is well formed and every art id the scenes, places and foes ask for draws', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch1.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out, Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
  }
  for (const h of Object.keys(D.heroes)) {
    for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.portrait[h](p)), 'portrait ' + h + ' ' + p);
    for (const d of ['up', 'down', 'left', 'right']) assert.ok(svg(A.walk[h](d)), 'walk ' + h + ' ' + d);
    assert.ok(svg(A.hero[h]()));
  }
  for (const id of ids1.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  for (const id of ids1.people.concat(['hale', 'board'])) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  for (const id of ['varek', 'queen']) assert.ok(svg(A.face[id]('flat')));
  for (const sc of ids1.scenes) assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  assert.ok(svg(A.bg[stage(M.bg)]()) && svg(A.bg[stage(D.dungeons.c1_bridge.bg)]()));
  assert.ok(A.tileSets[D.towns.c1_millbrook.look] && A.tileSets.inside && A.tiles.floor);
  assert.ok(A.mapBg[M.scenery.look](390, 900, (r) => 900 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
  for (const k of Object.keys(A.placeFill)) assert.ok(typeof A.place[k] === 'function', 'place ' + k);
});
