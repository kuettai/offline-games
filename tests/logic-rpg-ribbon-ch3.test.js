// Pip Ember & Ribbon chapter 3 (The Coast Road) data tests, the ch1 test's shape: the route map on every path (the mid
// boss between two main scenes), every place can be walked to, the chapter follows ch2 (from, open, Soren + Lila at
// Lv 6, Dob joins, Soren away at the end: CONTRACT.md 6), Bellmarch and Stage Alley can be walked, all four town moves
// resolve (CONTRACT.md 5) and the cheer is a guest cheer, jobs can be finished and the riddle answers are in town talk,
// the Big Moss and Hunter Thorne sheets, the band table (CONTRACT.md 7), the no-farm levels at both bosses, the cut-scene
// data, and every ch3 art id draws an SVG with no outside URL.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C3 = require('../games/rpg/scenario/ribbon/ch3/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids3 = require(path.join(dir, C3.IDS)).ids;
const D = S.data, M = D.maps.ch3;
const npcs = (t) => D.towns[t].rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));
const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);
const MID = Object.keys(M.places).find((p) => M.places[p].group && D.groups[M.places[p].group].boss);

test('ch3 map: follows ch2, Soren + Lila at Lv 6, four main scenes and the mid boss on every path, every place reachable', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  assert.ok(M.from === 'ch2' && M.chapter === 3 && M.open === 'c3_intro' && D.scenes.c3_intro.cut === 'c3Meeting');
  assert.deepStrictEqual(M.party, { only: ['soren', 'lila'], lv: 6 });
  assert.strictEqual(D.groups[M.places[MID].group].boss, 'c3_bigmoss');
  const sceneAt = (sc) => Object.keys(M.places).find((p) => M.places[p].scene === sc);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) {
    const at = (q) => p.indexOf(q);
    assert.ok(at(sceneAt('c3_moss')) >= 0 && at(sceneAt('c3_moss')) < at(MID) && at(MID) < at(sceneAt('c3_gates')), 'mid boss between c3_moss and c3_gates');
    assert.strictEqual(p[p.length - 1], M.boss);
  }
  const st = RPG.newGame(D, 'w');
  st.dgs.c1_bridge = { boss: true }; RPG.nextChapter(D, st);
  st.dgs.c2_seacave = { boss: true };
  assert.strictEqual(RPG.nextChapter(D, st), 'c3_intro');
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  for (const P of Object.values(M.places)) {
    const sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) { assert.ok(sc.gives || sc.choice, P.name); if (sc.choice) assert.ok(sc.choice.some((c) => !c.cost)); }
  }
});

test('ch3 party: Dob joins on the road (join 6), Soren steps away in the split scene with the note, c3done', () => {
  assert.deepStrictEqual(D.scenes.c3_dob.gives.join, ['dob']);
  assert.strictEqual(D.heroes.dob.join, 6);
  assert.ok(D.scenes.c3_dob.main && M.main[0] === 'c3_dob');
  const G = D.scenes.c3_split.gives;
  assert.deepStrictEqual(G.away, ['soren']);
  assert.ok(G.flags.includes('c3done') && G.items.includes('c3_note') && D.items.c3_note.key);
  assert.strictEqual(D.dungeons.c3_alley.rooms[1].boss.after, 'c3_split');
  // the party join really works on the engine: Dob comes in at Lv 6 or more
  const st = RPG.newGame(D, 'w');
  st.heroes.soren.lv = 6; RPG.join(D, st, 'lila', false); st.heroes.lila.lv = 6;
  RPG.sceneParty(D, st, D.scenes.c3_dob.gives);
  assert.deepStrictEqual(st.party, ['soren', 'lila', 'dob']);
  assert.ok(st.heroes.dob.lv >= 6);
  RPG.sceneParty(D, st, G);
  assert.deepStrictEqual(st.party, ['lila', 'dob']);
  assert.ok(st.heroes.soren.away && st.heroes.soren.gear.weapon, 'Soren keeps his gear');
});

test('ch3 town and dungeon: Bellmarch (shop, rest, Job Board, clients) and Stage Alley can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c3_bellmarch', 'towns'), []);
  assert.deepStrictEqual(Check.reachable(D, 'c3_alley'), []);
  const N = npcs('c3_bellmarch');
  assert.deepStrictEqual([...new Set(N.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const n of N) assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor');
  const G = D.dungeons.c3_alley, last = G.rooms.find((r) => r.boss);   // the boss room (room 1; side rooms come after it)
  assert.ok(last.camp && last.boss && D.groups[last.boss.group].boss === 'c3_grell');
  assert.ok(G.rooms[0].npcs.lark, 'a boss hint at the way in');
  assert.ok(G.rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests).some((k) => k.secret)), 'a cracked-wall secret');
});

test('ch3 town moves: all four moves with their owners, ranks 2-3, the cheer and the duel resolve, no job needs one', () => {
  const N = npcs('c3_bellmarch').filter((n) => n.moves);
  const kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.ok(['soren', 'lila'].includes(D.rules.moves[m]), n.key + ' ' + m);
    assert.ok(X.rank >= 2 && X.rank <= 3 && X.text && X.text.split(/\s+/).length <= 12, n.key + ' ' + m);
    const g = X.gives || {};
    (g.items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (g.shop) assert.ok(D.shops[g.shop]);
    if (m === 'challenge') assert.ok(D.groups[X.group] && D.groups[X.group].duel && D.groups[X.group].foes.length === 1);
    if (X.cheer) { const H = D.heroes[X.cheer]; assert.ok(H && H.guest && H.cheer && H.act && H.act.name && H.act.power, X.cheer); }
  }
  assert.deepStrictEqual([...kinds].sort(), ['challenge', 'charm', 'read', 'show']);
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  for (const j of ids3.jobs) assert.ok(!moveFlags.has(D.jobs[j].need.flag), j + ' needs a town move');
  const moveShops = new Set(N.flatMap((n) => Object.values(n.moves).map((X) => X.gives && X.gives.shop).filter(Boolean)));
  for (const n of npcs('c3_bellmarch')) if (n.does === 'shop') assert.ok(!moveShops.has(n.shop), 'the main shop is open to all');
  // a rank-3 move needs Lv 10 (heroes.js RANKS); the chapter ends at Lv 9-10, so it stays an extra
  assert.ok(D.heroes.soren.moves.read.some(([lv, r]) => r === 3 && lv === 10));
});

test('ch3 jobs: each can be finished, the client stands in Bellmarch, riddle answers are in town talk', () => {
  const clients = npcs('c3_bellmarch').map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids3.jobs.slice().sort());
  const drops = new Set(Object.values(M.places).filter((P) => P.group).flatMap((P) => D.groups[P.group].foes.flatMap((f) => D.foes[f].drop || [])));
  for (const j of ids3.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold >= 200 && J.reward.gold <= 400 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.items) for (const it of Object.keys(J.need.items)) assert.ok(drops.has(it), j + ': ' + it + ' drops on the map');
  }
  const talk = npcs('c3_bellmarch').flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/pass the beat gives your steps to a friend/.test(talk) && /calm step ends shaded/.test(talk) && /madame ostra\. i own the grand stage/.test(talk));
  const asks = D.jobs.c3_riddle.need.asks;
  assert.deepStrictEqual(asks.map((a) => a.opts[a.right]), ['Your Steps', 'Calm Step', 'Madame Ostra']);
});

test('ch3 bosses: Big Moss (spawns bandits, +2 Knots, needs two heroes) and Hunter Thorne (Pack Hunt needs a hound)', () => {
  const B = D.bosses.c3_bigmoss, Mo = D.foes.c3_moss, step = D.rules.step.spend;
  assert.ok(Mo.core && Mo.boss && B.lv === 8 && D.groups.c3_g_moss.foes.length === 1);
  assert.ok(B.spawn.part === 'c3_moss' && D.foes[B.spawn.foe] && B.spawn.max === 2 && B.phases[0].knot === 2);
  const E = D.techs.emberedge;
  assert.ok(Mo.weak.includes(E.el) && Mo.weak.includes(E.arm));
  assert.ok(E.hits + step < Mo.knots && E.hits + step + 1 === Mo.knots, 'Ember Edge + 3 Steps leaves one Knot for a friend');
  const G = D.bosses.c3_grell, Gr = D.foes.c3_grell;
  assert.deepStrictEqual(D.groups.c3_g_grell.foes.slice().sort(), ['c3_fang', 'c3_grell', 'c3_snap']);
  assert.ok(Gr.core && Gr.boss && G.lv === 10);
  assert.deepStrictEqual(G.big.needs, ['c3_fang', 'c3_snap']);
  assert.strictEqual(D.techs.flurry.hits + step, Gr.knots, 'Fan Flurry + 3 Steps cuts every Knot');
  for (const h of ['c3_fang', 'c3_snap']) assert.ok(D.foes[h].part && D.foes[h].weak.includes('sword') && D.foes[h].weak.includes('ember'));
  assert.ok(Gr.weak.includes('fan') && Gr.weak.includes('frost'));
  assert.ok(D.scenes.c3_moss.cut === 'c3Moss' && D.scenes.c3_grell.cut === 'c3Grell');
});

test('ch3 bands (CONTRACT.md 7): gear and prices, foe HP, ATK, Knots and gold, mid and end boss sizes', () => {
  for (const g of ids3.gear) {
    const G = D.gear[g];
    assert.ok(G.price >= 180 && G.price <= 450, g);
    if (G.slot === 'weapon') assert.ok(G.atk >= 8 && G.atk <= 12 && G.who.length === 1 && G.arm === D.gear[D.heroes[G.who[0]].gear.weapon].arm, g);
  }
  for (const f of ids3.foes) {
    const F = D.foes[f];
    if (F.part || F.exp != null && !F.elite) continue;
    assert.ok(F.lv >= 6 && F.lv <= 10 && F.gold >= 15 && F.gold <= 60, f);
    if (F.elite) assert.ok(F.hp >= 400 && F.hp <= 500 && F.knots === 5, f + ' elite');
    else assert.ok(F.hp >= 90 && F.hp <= 300 && F.atk >= 13 && F.atk <= 20 && F.knots >= 2 && F.knots <= 4, f + ' hp ' + F.hp);
  }
  const Mo = D.foes.c3_moss, Gr = D.foes.c3_grell;
  // tuned in 4c (tools/rpg-ribbon-chapters-sim.js): Big Moss softer, Hunter Thorne and his hounds harder than the band guess
  assert.ok(Mo.hp >= 800 && Mo.hp <= 1100 && Mo.atk >= 16 && Mo.atk <= 22 && Mo.knots === 6);
  assert.ok(Gr.hp >= 1400 && Gr.hp <= 2400 && Gr.atk >= 26 && Gr.atk <= 40 && Gr.knots === 6 && D.foes.c3_fang.hp === D.foes.c3_snap.hp && D.foes.c3_fang.hp <= 450 && D.foes.c3_fang.knots === 3);
});

test('ch3 level: the no-farm path reaches Lv 7 at Big Moss (Lv 8) and Lv 9-10 at Hunter Thorne (Lv 10)', () => {
  const walk = D.dungeons.c3_alley.rooms.reduce((s, R) => s + (R.foes || []).reduce((t, f) => t + gx(f.group), 0), 0);
  const lvOf = (e) => { let lv = 6; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv; };
  const atMoss = [], atGrell = [];
  for (const p of RPG.mapPaths(M)) {
    let pre = 0, post = 0, mid = false;
    for (const q of p) { const P = M.places[q]; if (!P.group) continue; if (q === MID) { mid = true; continue; } if (mid) post += gx(P.group); else pre += gx(P.group); }
    atMoss.push(lvOf(pre)); atGrell.push(lvOf(pre + gx(M.places[MID].group) + post + walk));
  }
  assert.ok(Math.min(...atMoss) >= 7 && Math.max(...atMoss) <= 8, 'Moss Lv ' + Math.min(...atMoss) + '-' + Math.max(...atMoss));
  assert.ok(Math.min(...atGrell) >= 9 && Math.max(...atGrell) <= 10, 'Thorne Lv ' + Math.min(...atGrell) + '-' + Math.max(...atGrell));
});

test('ch3 cut-scenes and art: shot data is well formed and every art id the scenes, places and foes ask for draws', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch3.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  assert.deepStrictEqual(Object.keys(cuts).sort(), ['c3Grell', 'c3Meeting', 'c3Moss']);
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out && Sc.style === 'anime', Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    assert.strictEqual(Sc.layers.filter((L) => L.ones).length, 1, Sc.id + ': one sakuga layer');
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines', 'drips'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
    for (const s of Sc.say || []) assert.ok(s.text.split(/\s+/).length <= 12, s.text);
  }
  for (const h of ids3.heroes.concat(['dob'])) {
    for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.portrait[h](p)), 'portrait ' + h + ' ' + p);
    for (const d of ['up', 'down', 'left', 'right']) assert.ok(svg(A.walk[h](d)), 'walk ' + h + ' ' + d);
    assert.ok(svg(A.hero[h]()));
  }
  for (const id of ids3.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  const who = [...new Set(npcs('c3_bellmarch').concat(D.dungeons.c3_alley.rooms.flatMap((R) => Object.values(R.npcs || {}))).map((n) => n.who))];
  for (const id of who) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  for (const sc of ids3.scenes) {
    assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
    for (const a of Object.keys(D.scenes[sc].actors)) assert.ok(svg((A.portrait[a] || A.face[a])('flat')), sc + ' actor ' + a);
  }
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  assert.ok(svg(A.bg[stage(M.bg)]()) && svg(A.bg[stage(D.dungeons.c3_alley.bg)]()));
  assert.ok(A.tileSets[D.towns.c3_bellmarch.look] && A.tileSets.inside && A.tiles.floor);
  assert.ok(A.mapBg[M.scenery.look](390, 1100, (r) => 1100 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
