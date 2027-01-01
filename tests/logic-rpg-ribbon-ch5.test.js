// Pip Ember & Ribbon chapter 5 (Star of Bellmarch, Lila's road) data tests, the ch1 test shape: the route map on every
// path, every place can be walked to, the start party (Lila and Dob, Lv 11) and the 1500 gold gift (CONTRACT.md 6),
// Bellmarch and both dungeons can be walked, town moves resolve (CONTRACT.md 5; the locked Soren move on c5_oldsailor;
// Juno the cheer helper), jobs can be finished and Fenn's Quiz answers are in town talk, the Runaway Stagehand and
// Gilded Puppet sheets, the band table (CONTRACT.md 7), the no-farm level at both bosses, the cut-scene data, and every
// ch5 art id draws an SVG with no outside URL.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C5 = require('../games/rpg/scenario/ribbon/ch5/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids5 = require(path.join(dir, C5.IDS)).ids;
const D = S.data, M = D.maps.ch5;
const npcs = () => D.towns.c5_bellmarch.rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));
const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);

test('ch5 map: rules on every path, the main scenes in order, every place reachable, Lila and Dob at Lv 11, gold 1500', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) assert.ok(p.includes('c5_p1') && p.includes('c5_p6') && p.includes('c5_p10') && p.includes('c5_p13') && p[p.length - 1] === 'c5_p21');
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch5', at: M.start, from: null, seen: {}, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  assert.deepStrictEqual(M.party, { only: ['lila', 'dob'], lv: 11 });
  assert.ok(M.from === 'ch4' && M.open === 'c5_intro' && M.chapter === 5);
  assert.strictEqual(D.scenes.c5_intro.gives.gold, 1500, 'CONTRACT.md 6: the shared purse gift');
  for (const P of Object.values(M.places)) {
    const sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) { assert.ok(sc.gives || sc.choice, P.name); if (sc.choice) assert.ok(sc.choice.some((c) => !c.cost)); }
  }
  assert.strictEqual(D.scenes.c5_free.gives.flags[0], 'c5done');
});

test('ch5 town and dungeons: Bellmarch (shop, rest, Job Board, clients) and Backstage and the Grand Stage can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c5_bellmarch', 'towns'), []);
  for (const g of ids5.dungeons) assert.deepStrictEqual(Check.reachable(D, g), []);
  assert.deepStrictEqual([...new Set(npcs().map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const n of npcs()) { assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor'); assert.ok(!(n.does && n.job), n.key + ': one job a person'); }
  const boss = { c5_backstage: 'c5_stagehand', c5_grandstage: 'c5_gildedpuppet' };
  for (const g of ids5.dungeons) {
    const G = D.dungeons[g], last = G.rooms.find((r) => r.boss);   // the boss room (room 1; side rooms come after it)
    assert.ok(last.camp && last.boss && D.groups[last.boss.group].boss === boss[g], g);
    assert.ok(Object.keys(G.rooms[0].npcs).length === 1, g + ': a boss hint at the way in');
    assert.ok(G.rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests).some((k) => k.secret)), g + ': a cracked-wall secret');
  }
  assert.strictEqual(M.places[M.boss].dungeon, 'c5_grandstage');
});

test('ch5 town moves: Lila owns all but the locked old sailor (Soren\'s Read rank 3); Juno is a cheer; none is needed', () => {
  const N = npcs().filter((n) => n.moves);
  assert.ok(N.length >= 5);
  const kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.ok(X.rank >= 2 && X.rank <= 4 && X.text, n.key + ' ' + m);
    if (n.who === 'c5_oldsailor') { assert.strictEqual(m, 'read'); assert.strictEqual(X.rank, 3); assert.strictEqual(D.rules.moves[m], 'soren'); }
    else assert.strictEqual(D.rules.moves[m], 'lila', n.key + ' ' + m + ': ch5 has only Lila');
    const g = X.gives || {};
    (g.items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (g.shop) assert.ok(D.shops[g.shop]);
    if (X.cheer) { const H = D.heroes[X.cheer]; assert.ok(H && H.guest && H.cheer && H.act && H.join, 'cheer ' + X.cheer); }
  }
  assert.deepStrictEqual([...kinds].sort(), ['charm', 'read', 'show']);
  assert.ok(N.some((n) => n.who === 'c5_oldsailor'), 'the frozen locked-move person is defined');
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  for (const J of Object.values(D.jobs)) assert.ok(!moveFlags.has(J.need.flag), 'a job needs a town move');
  assert.ok(D.heroes.juno.grow && Object.values(D.heroes.juno.grow).every((v) => v === 0), 'a cheer does not grow');
});

test('ch5 jobs: each can be finished, the client stands in Bellmarch, quiz answers are in town talk', () => {
  const clients = npcs().map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids5.jobs.slice().sort());
  for (const j of ids5.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold >= 500 && J.reward.gold <= 900 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.flag) assert.ok(Object.values(D.scenes).some((s) => (s.gives && s.gives.flags || []).includes(J.need.flag)), j + ' flag');
  }
  const talk = npcs().flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/pass the beat gives your steps/.test(talk) && /drum hit counts as drum/.test(talk) && /old ferry/.test(talk));
  const asks = D.jobs.c5_quiz.need.asks;
  assert.deepStrictEqual(asks.map((a) => a.opts[a.right]), ['Steps', 'Drum', 'The Old Ferry']);
});

test('ch5 bosses: the Runaway Stagehand (needs the Rig) and the Gilded Puppet (frozen id, the Cue needs the Box)', () => {
  const H = D.bosses.c5_stagehand;
  assert.deepStrictEqual(D.groups.c5_g_stagehand.foes, ['c5_stagehand', 'c5_sandbags']);
  assert.ok(D.foes.c5_stagehand.core && H.lv === 13 && H.big.needs === 'c5_sandbags');
  assert.strictEqual(D.foes.c5_stagehand.hp + D.foes.c5_sandbags.hp, 2100);
  const R = D.techs.drumroll;
  assert.strictEqual(R.hits + D.rules.step.spend, 5, 'Drum Roll + 3 Steps = 5 Drum hits');
  assert.ok(D.foes.c5_stagehand.weak.includes(R.arm) && D.foes.c5_sandbags.weak.includes(D.techs.flurry.arm));
  const B = D.bosses.c5_gildedpuppet;
  assert.ok(B && B.name === 'Gilded Puppet' && B.lv === 15);
  assert.deepStrictEqual(D.groups.c5_g_puppet.foes, ['c5_puppet', 'c5_hand', 'c5_box']);
  // the Puppet's HP is tuned in 4c (tools/rpg-ribbon-chapters-sim.js): 1500, under the band guess 2000
  assert.ok(D.foes.c5_puppet.hp >= 1300 && D.foes.c5_puppet.hp <= 2000);
  assert.deepStrictEqual([D.foes.c5_hand.hp, D.foes.c5_box.hp, D.foes.c5_puppet.knots], [400, 400, 6]);
  assert.strictEqual(B.big.needs, 'c5_box');
  assert.ok(D.foes.c5_puppet.drop.includes('c5_goldribbon'));
  assert.ok(D.scenes.c5_runaway.cut === 'c5Stagehand' && D.scenes.c5_puppet.cut === 'c5Puppet');
});

test('ch5 bands (CONTRACT.md 7): gear and prices, foe HP and Knots, every foe weak to Fan, Gale, Drum or Frost', () => {
  for (const g of ids5.gear) {
    const G = D.gear[g];
    assert.ok(G.price >= 600 && G.price <= 1200, g);
    if (G.slot === 'weapon') assert.ok(G.atk >= 14 && G.atk <= 20 && G.who.every((h) => h === 'lila' || h === 'dob'), g);
  }
  for (const f of ids5.foes) {
    const F = D.foes[f];
    assert.ok(F.weak.some((k) => ['fan', 'gale', 'drum', 'frost'].includes(k)), f + ': Lila or Dob can cut it');
    if (F.boss || F.part) continue;
    assert.ok(F.lv >= 11 && F.lv <= 15, f);
    if (F.elite) assert.ok(F.hp >= 600 && F.hp <= 700 && F.knots === 6, f);
    else assert.ok(F.hp >= 150 && F.hp <= 300 && F.knots >= 3 && F.knots <= 5, f + ' hp ' + F.hp);   // the Glass Imp tuned to 160 (4c)
  }
  // shop prices fit the 1500 gift: the cheapest weapon each for Lila and Dob costs under it together
  const shopGear = [...new Set(ids5.shops.flatMap((s) => D.shops[s].stock))].filter((i) => D.gear[i] && D.gear[i].slot === 'weapon');
  const cheap = (h) => Math.min(...shopGear.filter((i) => D.gear[i].who.includes(h)).map((i) => D.gear[i].price));
  assert.ok(cheap('lila') + cheap('dob') <= 1500, 'two new weapons from the gift');
});

test('ch5 level: the no-farm path reaches about Lv 12-13 at the Stagehand and Lv 14-15 at the Puppet (start Lv 11)', () => {
  const lvl = (e) => { let lv = 11; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv + e / RPG.need(D, lv); };
  const walk = (g) => D.dungeons[g].rooms.reduce((s, R) => s + (R.foes || []).reduce((t, f) => t + gx(f.group), 0), 0);
  const boss = (g) => gx(D.dungeons[g].rooms.find((R) => R.boss).boss.group);
  const at = { c5_backstage: [], c5_grandstage: [] };
  for (const p of RPG.mapPaths(M)) {
    let e = 0;
    p.forEach((q) => { const P = M.places[q]; if (P.group) e += gx(P.group); if (P.dungeon) { e += walk(P.dungeon); at[P.dungeon].push(lvl(e)); e += boss(P.dungeon); } });
  }
  const a = at.c5_backstage, b = at.c5_grandstage;
  assert.ok(Math.min(...a) >= 11.8 && Math.max(...a) <= 13.2, 'Stagehand Lv ' + Math.min(...a).toFixed(2) + '-' + Math.max(...a).toFixed(2));
  assert.ok(Math.min(...b) >= 13.7 && Math.max(...b) <= 15, 'Puppet Lv ' + Math.min(...b).toFixed(2) + '-' + Math.max(...b).toFixed(2));
});

test('ch5 cut-scenes and art: shot data is well formed and every art id the scenes, places and foes ask for draws', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch5.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  assert.deepStrictEqual(Object.keys(cuts).sort(), ['c5Puppet', 'c5Stagehand']);
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out, Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
    (Sc.say || []).forEach((s) => assert.ok(s.text.split(/\s+/).length <= 12));
  }
  for (const id of ids5.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  for (const id of ids5.people.concat(['fenn'])) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.portrait.juno(p)));
  for (const d of ['up', 'down', 'left', 'right']) assert.ok(svg(A.walk.juno(d)));
  for (const sc of ids5.scenes) assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  for (const b of [M.bg].concat(ids5.dungeons.map((g) => D.dungeons[g].bg))) assert.ok(svg(A.bg[stage(b)]()), 'stage ' + b);
  for (const R of D.towns.c5_bellmarch.rooms) assert.ok(A.tileSets[R.look || D.towns.c5_bellmarch.look], 'tiles');
  assert.ok(A.mapBg[M.scenery.look](390, 900, (r) => 900 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
