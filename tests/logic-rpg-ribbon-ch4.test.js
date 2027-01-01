// Pip Ember & Ribbon chapter 4 (The Shade Wood, Soren's road) data tests, the ch1 test shape: the route map on every path,
// every place can be walked to, the start party and Bram's join, the camp, the yard and both dungeons can be walked, town
// moves resolve (CONTRACT.md 5; the locked Lila move on c4_shrinemaid), jobs can be finished and the drill answers are in
// camp talk, the Lantern Stag and The Shade sheets, the band table (CONTRACT.md 7), the no-farm level at both bosses, the
// cut-scene data, and every ch4 art id draws an SVG with no outside URL.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C4 = require('../games/rpg/scenario/ribbon/ch4/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids4 = require(path.join(dir, C4.IDS)).ids;
const D = S.data, M = D.maps.ch4;
const TOWNS = ['c4_camp', 'c4_yard'];
const npcs = (t) => D.towns[t].rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));
const allNpcs = () => TOWNS.flatMap(npcs);
const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);

test('ch4 map: rules on every path, the main scenes in order, every place reachable, Soren alone at Lv 11, Bram joins', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) assert.ok(p.includes('c4_p3') && p.includes('c4_p10') && p.includes('c4_p13') && p.includes('c4_p14') && p[p.length - 1] === 'c4_p21');
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch4', at: M.start, from: null, seen: {}, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  assert.deepStrictEqual(M.party, { only: ['soren'], lv: 11 });
  assert.ok(M.from === 'ch3' && M.open === 'c4_intro' && M.chapter === 4);
  assert.deepStrictEqual(D.scenes.c4_meet.gives.join, ['bram']);
  // the fights before the camp gate are one foe (Soren is alone there)
  for (const q of ['c4_p1', 'c4_p2']) assert.strictEqual(D.groups[M.places[q].group].foes.length, 1, q);
  for (const P of Object.values(M.places)) {
    const sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) { assert.ok(sc.gives || sc.choice, P.name); if (sc.choice) assert.ok(sc.choice.some((c) => !c.cost)); }
  }
  assert.strictEqual(D.scenes.c4_truth.gives.flags[0], 'c4done');
});

test('ch4 towns and dungeons: the camp (shop, rest, Job Board, clients), the yard, the glade and the shrine can be walked', () => {
  for (const t of TOWNS) assert.deepStrictEqual(Check.reachable(D, t, 'towns'), []);
  for (const g of ids4.dungeons) assert.deepStrictEqual(Check.reachable(D, g), []);
  assert.deepStrictEqual([...new Set(npcs('c4_camp').map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  assert.deepStrictEqual([...new Set(npcs('c4_yard').map((n) => n.does).filter(Boolean))].sort(), ['rest', 'shop']);
  for (const n of allNpcs()) assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor');
  const boss = { c4_glade: 'c4_hollowstag', c4_shrine: 'c4_shade' };
  for (const g of ids4.dungeons) {
    const G = D.dungeons[g], last = G.rooms.find((r) => r.boss);   // the boss room (room 1; side rooms come after it)
    assert.ok(last.camp && last.boss && D.groups[last.boss.group].boss === boss[g], g);
    assert.ok(Object.keys(G.rooms[0].npcs).length === 1, g + ': a boss hint at the way in');
    assert.ok(G.rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests).some((k) => k.secret)), g + ': a cracked-wall secret');
  }
  assert.strictEqual(M.places[M.boss].dungeon, 'c4_shrine');
});

test('ch4 town moves: CONTRACT.md 5 shapes; Soren owns all but the locked shrine maid (Lila\'s Charm rank 2); none is needed', () => {
  const N = allNpcs().filter((n) => n.moves);
  assert.ok(N.length >= 4);
  const kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.ok(X.rank >= 2 && X.rank <= 4 && X.text, n.key + ' ' + m);
    if (n.who === 'c4_shrinemaid') { assert.strictEqual(m, 'charm'); assert.strictEqual(X.rank, 2); assert.strictEqual(D.rules.moves[m], 'lila'); }
    else assert.strictEqual(D.rules.moves[m], 'soren', n.key + ' ' + m + ': ch4 has only Soren');
    const g = X.gives || {};
    (g.items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (g.shop) assert.ok(D.shops[g.shop]);
    if (m === 'challenge') assert.ok(D.groups[X.group] && D.groups[X.group].duel);
  }
  assert.deepStrictEqual([...kinds].sort(), ['challenge', 'charm', 'read']);
  assert.ok(N.some((n) => n.who === 'c4_shrinemaid'), 'the frozen locked-move person is defined');
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  for (const J of Object.values(D.jobs)) assert.ok(!moveFlags.has(J.need.flag), 'a job needs a town move');
  for (const sc of Object.values(D.scenes)) assert.ok(!(sc.need && moveFlags.has(sc.need.flag)));
});

test('ch4 jobs: each can be finished, the client stands in the camp, drill answers are in camp talk', () => {
  const clients = allNpcs().map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids4.jobs.slice().sort());
  for (const j of ids4.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold >= 500 && J.reward.gold <= 900 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.flag) assert.ok(Object.values(D.scenes).some((s) => (s.gives && s.gives.flags || []).concat(...(s.choice || []).map((c) => (c.gives && c.gives.flags) || [])).includes(J.need.flag)), j + ' flag');
  }
  const talk = npcs('c4_camp').flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/hold fast ends shaded/.test(talk) && /shield hit counts as shield/.test(talk) && /old ferry/.test(talk));
  const asks = D.jobs.c4_drill.need.asks;
  assert.deepStrictEqual(asks.map((a) => a.opts[a.right]), ['Bram', 'Shield', 'The Old Ferry']);
});

test('ch4 bosses: the Lantern Stag (Blue Fire needs the Lanterns) and The Shade (mirror, feed, calm cuts, a calmed win)', () => {
  const H = D.bosses.c4_hollowstag, G = D.groups.c4_g_stag;
  assert.deepStrictEqual(G.foes, ['c4_stag', 'c4_lanterns']);
  assert.ok(D.foes.c4_stag.core && D.foes.c4_stag.boss && H.lv === 13);
  assert.strictEqual(H.big.needs, 'c4_lanterns');
  // tuned in 4c (tools/rpg-ribbon-chapters-sim.js): the Stag is bigger than the band guess 2200 (stag + lanterns)
  assert.ok(D.foes.c4_stag.hp + D.foes.c4_lanterns.hp >= 2200 && D.foes.c4_stag.hp + D.foes.c4_lanterns.hp <= 2800);
  assert.ok(D.foes.c4_stag.moves.some((m) => m.shade === 2), 'Hollow Call adds 2 Shade pips');
  const E = D.techs.emberedge;
  assert.ok(D.foes.c4_stag.weak.includes(E.el) && D.foes.c4_lanterns.weak.includes(E.arm));
  const B = D.bosses.c4_shade, X = D.foes.c4_shadebody;
  assert.deepStrictEqual(D.groups.c4_g_shade.foes, ['c4_shadebody']);
  // HP tuned in 4c (tools/rpg-ribbon-chapters-sim.js): 1850, under the band guess 2600
  assert.ok(X.core && X.boss && B.lv === 15 && X.hp >= 1600 && X.hp <= 2600 && X.knots === 8);
  assert.ok(B.mirror === 'soren' && B.feed.atk > 0 && B.calmCut === 2 && B.calm === true);
  assert.ok(X.weak.includes('shield') && D.techs.holdfast.calm, 'Bram can cut and calm it');
  assert.ok(D.heroes.soren.learn.some((l) => l[1] === 'calmember' && l[2] === 4));
  assert.ok(D.scenes.c4_stag.cut === 'c4Stag' && D.scenes.c4_shade.cut === 'c4Shade' && D.scenes.c4_lullaby.cut === 'c4Lullaby');
});

test('ch4 bands (CONTRACT.md 7): gear and prices, foe HP and Knots, every foe weak to Sword, Ember or Shield', () => {
  for (const g of ids4.gear) {
    const G = D.gear[g];
    assert.ok(G.price >= 600 && G.price <= 1200, g);
    if (G.slot === 'weapon') assert.ok(G.atk >= 14 && G.atk <= 20 && G.who.every((h) => h === 'soren' || h === 'bram'), g);
  }
  for (const f of ids4.foes) {
    const F = D.foes[f];
    assert.ok(F.weak.some((k) => ['sword', 'ember', 'shield'].includes(k)), f + ': Soren or Bram can cut it');
    if (F.boss || F.part) continue;
    assert.ok(F.lv >= 11 && F.lv <= 15, f);
    if (F.elite) assert.ok(F.hp >= 600 && F.hp <= 700 && F.knots === 6, f);
    else if (F.exp == null) assert.ok(F.hp >= 160 && F.hp <= 320 && F.knots >= 3 && F.knots <= 6, f + ' hp ' + F.hp);
    assert.ok(F.gold >= 40 && F.gold <= 120 || F.gold === 0, f + ' gold');
  }
});

test('ch4 level: the no-farm path reaches about Lv 12-13 at the Stag and Lv 14-15 at The Shade (start Lv 11)', () => {
  const lvl = (e) => { let lv = 11; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv + e / RPG.need(D, lv); };
  const walk = (g) => D.dungeons[g].rooms.reduce((s, R) => s + (R.foes || []).reduce((t, f) => t + gx(f.group), 0), 0);
  const boss = (g) => gx(D.dungeons[g].rooms.find((R) => R.boss).boss.group);
  const at = { c4_glade: [], c4_shrine: [] };
  for (const p of RPG.mapPaths(M)) {
    let e = 0;
    p.forEach((q) => { const P = M.places[q]; if (P.group) e += gx(P.group); if (P.dungeon) { e += walk(P.dungeon); at[P.dungeon].push(lvl(e)); e += boss(P.dungeon); } });
  }
  assert.ok(Math.min(...at.c4_glade) >= 11.8 && Math.max(...at.c4_glade) <= 13.2, 'Stag Lv ' + Math.min(...at.c4_glade).toFixed(2) + '-' + Math.max(...at.c4_glade).toFixed(2));
  assert.ok(Math.min(...at.c4_shrine) >= 13.7 && Math.max(...at.c4_shrine) <= 15, 'Shade Lv ' + Math.min(...at.c4_shrine).toFixed(2) + '-' + Math.max(...at.c4_shrine).toFixed(2));
});

test('ch4 cut-scenes and art: shot data is well formed and every art id the scenes, places and foes ask for draws', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch4.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  assert.deepStrictEqual(Object.keys(cuts).sort(), ['c4Lullaby', 'c4Shade', 'c4Stag']);
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out, Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
    (Sc.say || []).forEach((s) => assert.ok(s.text.split(/\s+/).length <= 12));
  }
  for (const id of ids4.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  const inTown = new Set(allNpcs().map((n) => n.who).concat(ids4.dungeons.flatMap((g) => D.dungeons[g].rooms.flatMap((R) => Object.values(R.npcs || {}).map((n) => n.who)))));
  for (const id of ids4.people) {
    if (inTown.has(id)) assert.ok(svg(A.npc[id]()), 'npc ' + id);
    for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id);
  }
  for (const sc of ids4.scenes) assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  for (const b of [M.bg].concat(ids4.dungeons.map((g) => D.dungeons[g].bg))) assert.ok(svg(A.bg[stage(b)]()), 'stage ' + b);
  for (const t of TOWNS) for (const R of D.towns[t].rooms) assert.ok(A.tileSets[R.look || D.towns[t].look], 'tiles ' + t);
  assert.ok(A.mapBg[M.scenery.look](390, 900, (r) => 900 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
