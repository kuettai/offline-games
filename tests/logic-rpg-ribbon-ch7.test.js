// Pip Ember & Ribbon chapter 7 (The Last Stage) data tests: the route map on every path (both main scenes, the town and
// the low keep), every place can be walked to, the optional side places are on no path to the boss, the town and all four
// dungeons can be walked, town moves and jobs, the boss sheets (Twin Gate Knights; Varek with the Shade Storm form on
// the Star ch6 field names: group, forms, between, join, calm; noCheer), the Queen guest, the ending list and credits,
// the band table (CONTRACT.md 7), the no-farm level at Varek, the cut data, and every ch7 art id draws an SVG.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C7 = require('../games/rpg/scenario/ribbon/ch7/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids7 = require(path.join(dir, C7.IDS)).ids;
const D = S.data, M = D.maps.ch7;
const npcs = (t) => D.towns[t].rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));
const FOUR = ['soren', 'lila', 'dob', 'bram'];
const SIDE = ['c7_p8', 'c7_p14'];   // the optional bosses' side places

test('ch7 map: rules on every path, main scenes in order, town and low keep on every path, all reachable, side places off the road', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) {
    assert.ok(p.includes('c7_p3') && p.includes('c7_p4') && p.includes('c7_p9') && p.includes('c7_p10') && p[p.length - 1] === 'c7_p22');
    for (const s of SIDE) assert.ok(!p.includes(s), 'a side place is on the road');
  }
  assert.deepStrictEqual(SIDE.map((s) => M.places[s].dungeon), ['c7_seacave', 'c7_forge']);
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch7', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  assert.deepStrictEqual(M.party, { only: FOUR, lv: 21 });
  assert.ok(M.from === 'ch6' && M.chapter === 7 && D.scenes[M.open]);
  assert.ok(!Object.values(D.maps).some((m) => m.from === 'ch7'), 'no chapter after ch7');
  for (const P of Object.values(M.places)) {
    const sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) { assert.ok(sc.gives || sc.choice, P.name); if (sc.choice) assert.ok(sc.choice.some((c) => !c.cost)); }
  }
  for (const sc of ids7.scenes) for (const a of Object.keys(D.scenes[sc].actors)) assert.ok(D.heroes[a] || D.people[a], sc + ' ' + a);
});

test('ch7 ending: boss.after is the first ending scene, it sets c7done, every ending scene exists, credits roll', () => {
  const last = D.dungeons[M.places[M.boss].dungeon].rooms.slice(-1)[0];
  assert.deepStrictEqual(M.ending, ['c7_quiet', 'c7_forgive', 'c7_festival', 'c7_sill']);
  assert.strictEqual(last.boss.after, M.ending[0]);
  assert.ok(D.scenes.c7_quiet.gives.flags.includes('c7done'));
  for (const s of M.ending) assert.ok(D.scenes[s] && D.scenes[s].main, s);
  assert.ok(M.end.credits.length >= 4 && M.end.credits.every((c) => typeof c === 'string' && c.split(/\s+/).length <= 12));
  assert.strictEqual(M.end.credits[0], 'Pip Ember & Ribbon');
  // Varek is forgiven and leaves (owner pick Q8 = A); the last shot is the windowsill
  const fw = D.scenes.c7_forgive.lines.map((l) => l.text).join(' ');
  assert.ok(/forgiven/.test(fw) && /walks out of the gate/.test(fw));
  assert.ok(D.scenes.c7_sill.cut === 'c7Dawn' && /lantern and a crown-band/.test(D.scenes.c7_sill.lines.slice(-1)[0].text));
});

test('ch7 town and dungeons: Cinder Vale (shop, rest, Job Board, clients) and all four dungeons can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c7_cinder', 'towns'), []);
  for (const g of ids7.dungeons) assert.deepStrictEqual(Check.reachable(D, g), [], g);
  const N = npcs('c7_cinder');
  assert.deepStrictEqual([...new Set(N.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const n of N) assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor');
  const boss = (g) => D.dungeons[g].rooms[D.dungeons[g].rooms.length - 1].boss;
  assert.deepStrictEqual(ids7.dungeons.map((g) => D.groups[boss(g).group].boss), ['c7_twinknights', 'c7_varek', 'c7_shoal', 'c7_kiln']);
  assert.strictEqual(M.places[M.boss].dungeon, 'c7_highkeep');
  for (const g of ids7.dungeons) assert.ok(Object.values(D.dungeons[g].rooms[0].npcs || {}).length, g + ': a boss hint at the way in');
});

test('ch7 town moves: all four kinds, ranks 4-5, no job needs a move; jobs can be finished, riddle answers are in town talk', () => {
  const N = npcs('c7_cinder').filter((n) => n.moves), kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.ok(FOUR.includes(D.rules.moves[m]) && X.rank >= 4 && X.rank <= 5 && X.text, n.key + ' ' + m);
    ((X.gives || {}).items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (X.gives && X.gives.shop) assert.ok(D.shops[X.gives.shop]);
    if (m === 'challenge') assert.ok(D.groups[X.group] && D.groups[X.group].duel);
  }
  assert.deepStrictEqual([...kinds].sort(), ['challenge', 'charm', 'read', 'show']);
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  assert.deepStrictEqual(npcs('c7_cinder').map((n) => n.job).filter(Boolean).sort(), ids7.jobs.slice().sort());
  for (const j of ids7.jobs) {
    const J = D.jobs[j];
    assert.ok(!moveFlags.has(J.need.flag), j + ' needs a town move');
    assert.ok(J.reward.gold >= 1500 && J.reward.gold <= 2500 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.flag) assert.ok(ids7.scenes.some((s) => (D.scenes[s].gives && D.scenes[s].gives.flags || []).includes(J.need.flag)), j + ' flag');
  }
  const talk = npcs('c7_cinder').flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/two knights/.test(talk) && /one chain/.test(talk) && /sword and drum crack a mirror/.test(talk) && /old guard spirit/.test(talk));
  assert.deepStrictEqual(D.jobs.c7_riddle.need.asks.map((a) => a.opts[a.right]), ['Two knights on one chain', 'Sword and Drum', 'An old guard spirit']);
});

test('ch7 bosses: Twin Gate Knights (linked, no core) and Varek -> Shade Storm on the Star ch6 form fields', () => {
  const T = D.bosses.c7_twinknights;
  assert.deepStrictEqual(D.groups.c7_g_twins.foes, ['c7_white', 'c7_black']);
  assert.ok(!D.foes.c7_white.core && !D.foes.c7_black.core, 'both must fall');
  assert.deepStrictEqual(T.big.needs, ['c7_white', 'c7_black']);
  assert.strictEqual(D.foes.c7_white.hp + D.foes.c7_black.hp, 4400);
  const V = D.bosses.c7_varek, ST = D.bosses.c7_shadestorm;
  assert.ok(V.group === 'c7_g_varek' && D.groups[V.group].boss === 'c7_varek');
  assert.deepStrictEqual(V.forms, ['c7_shadestorm']);
  assert.ok(ST.group === 'c7_g_storm' && D.groups[ST.group].boss === 'c7_shadestorm');
  assert.ok(D.scenes[ST.between] && D.scenes[ST.between].cut === 'c7Storm');
  assert.ok(ST.join === 'queen' && D.heroes.queen.guest && ST.calm === true);
  assert.ok(V.noCheer === true && ST.noCheer === true, 'CONTRACT 6: no cheer in the last fight');
  // tuned in 4c (tools/rpg-ribbon-chapters-sim.js): Varek 4400 and the Storm 4200, under the band guess 5200 / 5000
  assert.ok(D.foes.c7_varekf.hp >= 4000 && D.foes.c7_varekf.hp <= 5200 && D.foes.c7_storm.hp >= 3800 && D.foes.c7_storm.hp <= 5000 && D.foes.c7_wingl.hp === 500 && D.foes.c7_wingr.hp === 500);
  assert.ok(D.foes.c7_varekf.exp === 0 && D.foes.c7_varekf.gold === 0, 'only the last form pays');
  assert.ok(D.foes.c7_varekf.moves.some((m) => m.shade === 2), 'Black Ember: +2 Shade');
  assert.deepStrictEqual(ST.big.needs, ['c7_wingl', 'c7_wingr']);
  assert.ok(ST.quiet.techs.every((t) => D.techs[t]) && D.heroes.lila.learn.some((l) => l[1] === 'stilldance'));
  assert.ok(D.foes[V.spawn.foe]);
  for (const b of ['c7_shoal', 'c7_kiln']) { const B = D.bosses[b], F = D.foes[D.groups['c7_g_' + b.slice(3)].foes[0]]; assert.ok(F.core && F.knots === 10 && B.lv >= 24, b); }
  const kinds = new Set(Object.values(D.techs).flatMap((t) => [t.arm, t.el]).concat(Object.values(D.gear).map((g) => g.arm)).filter(Boolean));
  for (const f of ids7.foes) assert.ok(D.foes[f].weak.some((k) => kinds.has(k)), f);
});

test('ch7 Queen and techs: a Lv 25 guest with fixed gear, two techs; each hero learns one new move in ch7', () => {
  const Q = D.heroes.queen;
  assert.ok(Q.guest && Q.join === 25 && Object.values(Q.grow).every((v) => v === 0));
  assert.ok(D.gear[Q.gear.weapon].who.includes('queen') && D.gear[Q.gear.weapon].arm && D.gear[Q.gear.armor]);
  assert.deepStrictEqual(Q.learn.map((l) => l[1]), ['lullaby', 'dawnlight']);
  for (const [h, t] of [['soren', 'shadeheart'], ['lila', 'stilldance'], ['dob', 'warbeat'], ['bram', 'kingsguard']]) {
    const L = D.heroes[h].learn.find((l) => l[1] === t);
    assert.ok(L && L[0] >= 21 && L[0] <= 25 && L[2] === 7, h + ' ' + t);
  }
});

test('ch7 bands (CONTRACT.md 7): gear and prices, foe HP, ATK and Knots, foe gold; no-farm level 24-25 at Varek', () => {
  const chest = new Set(Object.values(M.places).flatMap((P) => (P.chest && P.chest.items) || []).concat(
    ids7.dungeons.flatMap((g) => D.dungeons[g].rooms.flatMap((R) => Object.values(R.chests || {}).flatMap((k) => k.items)))));
  const drops = new Set(ids7.foes.flatMap((f) => D.foes[f].drop || []));
  for (const g of ids7.gear) {
    const G = D.gear[g];
    if (G.who && G.who.includes('queen')) continue;
    const top = chest.has(g) || drops.has(g) || D.shops.c7_vault.stock.includes(g);
    assert.ok(G.price >= 2400 && G.price <= 3600, g);
    if (G.slot === 'weapon') assert.ok(G.atk >= 30 && G.atk <= (top ? 40 : 36), g + ' atk ' + G.atk);
  }
  for (const f of ids7.foes) {
    const F = D.foes[f];
    if (F.boss || F.exp != null && !F.elite) continue;
    assert.ok(F.lv >= 21 && F.lv <= 25, f);
    if (F.elite) { assert.ok(F.hp >= 1300 && F.hp <= 1500 && F.knots === 8, f); continue; }
    assert.ok(F.hp >= 450 && F.hp <= 700 && F.atk >= 38 && F.atk <= 42 && F.knots >= 5 && F.knots <= 7, f);
    assert.ok(F.gold >= 120 && F.gold <= 300, f + ' gold');
  }
  const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);
  const walk = ['c7_lowkeep', 'c7_highkeep'].reduce((s, g) => s + D.dungeons[g].rooms.reduce((t, R) => t + (R.foes || []).reduce((u, f) => u + gx(f.group), 0)
    + (R.boss && g !== M.places[M.boss].dungeon ? gx(R.boss.group) : 0), 0), 0);
  const lvs = RPG.mapPaths(M).map((p) => { let e = walk; p.forEach((q) => { if (M.places[q].group) e += gx(M.places[q].group); }); let lv = 21; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv; });
  assert.ok(Math.min(...lvs) >= 24 && Math.max(...lvs) <= 25, 'Lv ' + Math.min(...lvs) + '-' + Math.max(...lvs));
});

test('ch7 cut-scenes and art: shot data is well formed and every ch7 art id draws an SVG with no outside URL', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch7.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  assert.deepStrictEqual(Object.keys(cuts).sort(), ['c7Dawn', 'c7Storm']);
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out, Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
  }
  for (const id of ids7.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  for (const id of ids7.people) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.portrait.queen(p)), 'portrait queen ' + p);
  for (const d of ['up', 'down', 'left', 'right']) assert.ok(svg(A.walk.queen(d)), 'walk queen ' + d);
  assert.ok(svg(A.hero.queen()));
  for (const sc of ids7.scenes) assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  assert.ok(svg(A.bg[stage(M.bg)]()));
  for (const g of ids7.dungeons) assert.ok(svg(A.bg[stage(D.dungeons[g].bg)]()), g);
  assert.ok(A.tileSets[D.towns.c7_cinder.look] && A.tileSets.inside);
  assert.ok(A.mapBg[M.scenery.look](390, 900, (r) => 900 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
