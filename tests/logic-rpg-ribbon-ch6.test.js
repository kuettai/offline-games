// Pip Ember & Ribbon chapter 6 (War Drums) data tests: the route map on every path (both main scenes, the camp town and
// the Thornfield dungeon), every place can be walked to, all four heroes at Lv 16, the camp town and both dungeons can
// be walked, all four town moves resolve (CONTRACT.md 5) and the crossover people wait for c5done, jobs can be finished
// and the riddle answers are in camp talk, both boss sheets (War Tortoise, General Hask, a calmed win), the band table
// (CONTRACT.md 7), the level the no-farm path gives at Hask, the cut data, and every ch6 art id draws an SVG.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C6 = require('../games/rpg/scenario/ribbon/ch6/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids6 = require(path.join(dir, C6.IDS)).ids;
const D = S.data, M = D.maps.ch6;
const npcs = (t) => D.towns[t].rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));
const FOUR = ['soren', 'lila', 'dob', 'bram'];

test('ch6 map: rules on every path, main scenes in order, town and mid dungeon on every path, all reachable, all four at Lv 16', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) assert.ok(p.includes('c6_p3') && p.includes('c6_p4') && p.includes('c6_p8') && p.includes('c6_p9') && p[p.length - 1] === 'c6_p19');
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch6', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  assert.deepStrictEqual(M.party, { only: FOUR, lv: 16 });
  assert.ok(M.from === 'ch5' && M.chapter === 6 && D.scenes[M.open]);
  for (const P of Object.values(M.places)) {
    const sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) { assert.ok(sc.gives || sc.choice, P.name); if (sc.choice) assert.ok(sc.choice.some((c) => !c.cost)); }
  }
  assert.strictEqual(D.scenes.c6_spare.gives.flags[0], 'c6done');
  for (const sc of ids6.scenes) for (const a of Object.keys(D.scenes[sc].actors)) assert.ok(D.heroes[a] || D.people[a], sc + ' ' + a);
});

test('ch6 town and dungeons: Thornfield Camp (shop, rest, Job Board, clients), Thornfield and the Valley Front can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c6_camp', 'towns'), []);
  for (const g of ids6.dungeons) assert.deepStrictEqual(Check.reachable(D, g), [], g);
  const N = npcs('c6_camp');
  assert.deepStrictEqual([...new Set(N.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const n of N) assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor');
  const boss = (g) => D.dungeons[g].rooms[D.dungeons[g].rooms.length - 1];
  assert.ok(boss('c6_thornfield').camp && D.groups[boss('c6_thornfield').boss.group].boss === 'c6_tortoise');
  assert.ok(boss('c6_front').camp && D.groups[boss('c6_front').boss.group].boss === 'c6_hask');
  assert.strictEqual(M.places[M.boss].dungeon, 'c6_front', 'only Hask ends the chapter');
  for (const g of ids6.dungeons) assert.ok(Object.values(D.dungeons[g].rooms[0].npcs || {}).length, g + ': a boss hint at the way in');
  assert.ok(ids6.dungeons.every((g) => D.dungeons[g].rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests || {}).some((k) => k.secret))), 'a cracked-wall secret in each');
});

test('ch6 town moves: all four kinds, owners from rules.moves, ranks 2-5, the crossover people wait for c5done, no job needs a move', () => {
  const N = npcs('c6_camp').filter((n) => n.moves);
  const kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.ok(FOUR.includes(D.rules.moves[m]), n.key + ' ' + m);
    assert.ok(X.rank >= 2 && X.rank <= 5 && X.text && X.text.split(/\s+/).length <= 12, n.key + ' ' + m);
    const g = X.gives || {};
    (g.items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (g.shop) assert.ok(D.shops[g.shop]);
    if (m === 'challenge') assert.ok(D.groups[X.group] && D.groups[X.group].duel);
  }
  assert.deepStrictEqual([...kinds].sort(), ['challenge', 'charm', 'read', 'show']);
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  for (const J of Object.values(D.jobs)) assert.ok(!moveFlags.has(J.need.flag), 'a job needs a town move');
  // crossover (CONTRACT.md 5): present only with the ch4-5 ids; when present, they wait for c5done with the frozen move
  const cross = { c4_shrinemaid: ['charm', 2], c5_oldsailor: ['read', 3] };
  for (const n of npcs('c6_camp').filter((x) => cross[x.who])) {
    assert.deepStrictEqual(n.when, { flag: 'c5done' });
    assert.strictEqual(n.moves[cross[n.who][0]].rank, cross[n.who][1]);
    // the ch4-5 town is the source: same npc key, same moves (rank, text, gives)
    const src = Object.entries(D.towns).filter(([t]) => t !== 'c6_camp').flatMap(([, T]) => T.rooms.flatMap((R) => Object.entries(R.npcs)))
      .filter(([, P]) => P.who === n.who);
    assert.strictEqual(src.length, 1, n.who + ' source');
    assert.strictEqual(n.key, src[0][0], n.who + ' npc key');
    assert.deepStrictEqual(n.moves, src[0][1].moves, n.who + ' moves match the ch4-5 town');
  }
  const hasCross = ['c4_shrinemaid', 'c5_oldsailor'].filter((p) => S.ids.people.includes(p));
  assert.strictEqual(npcs('c6_camp').filter((x) => cross[x.who]).length, hasCross.length);
});

test('ch6 jobs: each can be finished, the client stands in the camp, riddle answers are in camp talk', () => {
  const clients = npcs('c6_camp').map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids6.jobs.slice().sort());
  for (const j of ids6.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold >= 900 && J.reward.gold <= 1400 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.flag) assert.ok(ids6.scenes.some((s) => (D.scenes[s].gives && D.scenes[s].gives.flags || []).includes(J.need.flag)), j + ' flag');
  }
  const talk = npcs('c6_camp').flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/drum and frost crack a tortoise shell/.test(talk) && /shield brothers/.test(talk) && /knot on every foe/.test(talk));
  const asks = D.jobs.c6_riddle.need.asks;
  assert.deepStrictEqual(asks.map((a) => a.opts[a.right]), ['Drum and Frost', 'Bram', 'Ties a Knot on every foe']);
});

test('ch6 bosses: the War Tortoise (Catapult needs the part, Shell In +4) and General Hask (Charge!, a calmed win)', () => {
  const T = D.bosses.c6_tortoise, G = D.groups.c6_g_tortoise;
  assert.deepStrictEqual(G.foes.slice().sort(), ['c6_catapult', 'c6_shell']);
  assert.ok(D.foes.c6_shell.core && D.foes.c6_shell.boss && !D.foes.c6_catapult.core && T.lv === 17);
  assert.strictEqual(T.big.needs, 'c6_catapult');
  assert.strictEqual(T.phases[0].knot, 4);
  // tuned in 4c (tools/rpg-ribbon-chapters-sim.js): both ch6 bosses are bigger than the band guess (3600, 4000)
  assert.ok(D.foes.c6_shell.hp + D.foes.c6_catapult.hp >= 3600 && D.foes.c6_shell.hp + D.foes.c6_catapult.hp <= 6000);
  const H = D.bosses.c6_hask, F = D.foes.c6_general;
  assert.ok(H.calm === true && H.lv === 20 && F.core && F.hp >= 4000 && F.hp <= 5000 && F.knots === 8);
  assert.deepStrictEqual(F.weak.slice().sort(), ['fan', 'shield']);
  // the party can cut every boss part
  const kinds = new Set(Object.values(D.techs).flatMap((t) => [t.arm, t.el]).concat(Object.values(D.gear).map((g) => g.arm)).filter(Boolean));
  for (const f of ['c6_shell', 'c6_catapult', 'c6_general']) assert.ok(D.foes[f].weak.some((k) => kinds.has(k)), f);
  assert.ok(D.scenes.c6_spare.cut === 'c6Dance');
});

test('ch6 bands (CONTRACT.md 7): gear and prices, foe HP, ATK and Knots, foe gold', () => {
  const chest = new Set(Object.values(M.places).flatMap((P) => (P.chest && P.chest.items) || []).concat(
    ids6.dungeons.flatMap((g) => D.dungeons[g].rooms.flatMap((R) => Object.values(R.chests || {}).flatMap((k) => k.items)))));
  const drops = new Set(ids6.foes.flatMap((f) => D.foes[f].drop || []));
  for (const g of ids6.gear) {
    const G = D.gear[g], top = chest.has(g) || drops.has(g) || D.shops.c6_wagon.stock.includes(g);
    assert.ok(G.price >= 1300 && G.price <= 2200, g);
    if (G.slot === 'weapon') assert.ok(G.atk >= 22 && G.atk <= (top ? 30 : 28), g + ' atk ' + G.atk);
  }
  for (const f of ids6.foes) {
    const F = D.foes[f];
    if (F.boss || F.exp != null && !F.elite) continue;
    assert.ok(F.lv >= 16 && F.lv <= 20, f);
    if (F.elite) { assert.ok(F.hp >= 900 && F.hp <= 1100 && F.knots === 7, f); continue; }
    assert.ok(F.hp >= 300 && F.hp <= 520 && F.atk >= 28 && F.atk <= 34 && F.knots >= 4 && F.knots <= 6, f);
    assert.ok(F.gold >= 80 && F.gold <= 200, f + ' gold');
  }
});

test('ch6 level: the no-farm path reaches Lv 19-20 at General Hask (Lv 20), with the Star EXP curve', () => {
  const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);
  const walk = ids6.dungeons.reduce((s, g) => s + D.dungeons[g].rooms.reduce((t, R) => t + (R.foes || []).reduce((u, f) => u + gx(f.group), 0)
    + (R.boss && g !== M.places[M.boss].dungeon ? gx(R.boss.group) : 0), 0), 0);
  const lvs = RPG.mapPaths(M).map((p) => { let e = walk; p.forEach((q) => { if (M.places[q].group) e += gx(M.places[q].group); }); let lv = 16; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv; });
  assert.ok(Math.min(...lvs) >= 19 && Math.max(...lvs) <= 20, 'Lv ' + Math.min(...lvs) + '-' + Math.max(...lvs));
});

test('ch6 cut-scenes and art: shot data is well formed and every ch6 art id draws an SVG with no outside URL', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch6.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  assert.ok(cuts.c6Dance);
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out, Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
  }
  for (const id of ids6.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  for (const id of ids6.people) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  for (const sc of ids6.scenes) assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  assert.ok(svg(A.bg[stage(M.bg)]()));
  for (const g of ids6.dungeons) assert.ok(svg(A.bg[stage(D.dungeons[g].bg)]()), g);
  assert.ok(A.tileSets[D.towns.c6_camp.look] && A.tileSets.inside);
  assert.ok(A.mapBg[M.scenery.look](390, 900, (r) => 900 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
