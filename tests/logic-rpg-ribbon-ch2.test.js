// Pip Ember & Ribbon chapter 2 (Lanterns of Pell) data tests, the ch1 test's shape: the route map on every path, every
// place can be walked to, the chapter follows ch1 (from, open, Lila alone), Pell and the Sea Cave can be walked, Lila's
// town moves resolve (CONTRACT.md 5) and the cheer helper is a guest cheer (CONTRACT.md 6), jobs can be finished and the
// riddle answers are in town talk, the Lantern Eel sheet, the band table (CONTRACT.md 7), the no-farm level at the boss,
// the cut-scene data, and every ch2 art id draws an SVG with no outside URL.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const C2 = require('../games/rpg/scenario/ribbon/ch2/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const ids2 = require(path.join(dir, C2.IDS)).ids;
const D = S.data, M = D.maps.ch2;
const npcs = (t) => D.towns[t].rooms.flatMap((R) => Object.entries(R.npcs).map(([k, n]) => Object.assign({ key: k, room: R }, n)));
const gx = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);

test('ch2 map: follows ch1, Lila alone at Lv 1, both main scenes on every path, every place reachable', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  assert.ok(M.from === 'ch1' && M.chapter === 2 && M.open === 'c2_intro' && D.scenes.c2_intro.cut === 'c2Opening');
  assert.deepStrictEqual(M.party, { only: ['lila'], lv: 1 });
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 12, 'paths ' + paths.length);
  for (const p of paths) assert.ok(p.includes('q1') && p.includes('q2') && p.includes('q9') && p[p.length - 1] === 'q17');
  const st = RPG.newGame(D, 'w');
  st.dgs.c1_bridge = { boss: true };
  assert.strictEqual(RPG.nextChapter(D, st), 'c2_intro');
  assert.strictEqual(st.map.id, 'ch2');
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
  assert.ok(D.scenes.c2_found.gives.flags.includes('c2done'));
  // nobody but Lila acts in a ch2 scene (Soren is found, not met; Dob is a person until ch3)
  for (const sc of ids2.scenes) for (const a of Object.keys(D.scenes[sc].actors)) assert.ok(!D.heroes[a] || a === 'lila', sc + ' actor ' + a);
});

test('ch2 town and dungeon: Pell (shop, rest, Job Board, clients) and the Sea Cave can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c2_pell', 'towns'), []);
  assert.deepStrictEqual(Check.reachable(D, 'c2_seacave'), []);
  const N = npcs('c2_pell');
  assert.deepStrictEqual([...new Set(N.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const n of N) assert.strictEqual(n.room.tiles[n.at[1]][n.at[0]], '.', n.key + ' stands on floor');
  const G = D.dungeons.c2_seacave, last = G.rooms.find((r) => r.boss);   // the boss room (room 1; side rooms come after it)
  assert.ok(last.camp && last.boss && D.groups[last.boss.group].boss === 'c2_lanterneel');
  assert.ok(G.rooms[0].npcs.sal, 'a boss hint at the way in');
  assert.ok(G.rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests).some((k) => k.secret)), 'a cracked-wall secret');
});

test('ch2 town moves: Lila\'s Charm and Show only, ranks 1-2, the cheer is a guest cheer, nothing needed by a job', () => {
  const N = npcs('c2_pell').filter((n) => n.moves);
  assert.ok(N.length >= 3);
  const kinds = new Set();
  for (const n of N) for (const [m, X] of Object.entries(n.moves)) {
    kinds.add(m);
    assert.strictEqual(D.rules.moves[m], 'lila', n.key + ' ' + m + ': ch2 has only Lila');
    assert.ok(X.rank >= 1 && X.rank <= 2 && X.text && X.text.split(/\s+/).length <= 12, n.key + ' ' + m);
    const g = X.gives || {};
    (g.items || []).forEach((it) => assert.ok(D.items[it] || D.gear[it], it));
    if (g.shop) assert.ok(D.shops[g.shop]);
    if (X.cheer) { const H = D.heroes[X.cheer]; assert.ok(H && H.guest && H.cheer && H.act && H.act.name && (H.act.power || H.act.heal), X.cheer); }
  }
  assert.deepStrictEqual([...kinds].sort(), ['charm', 'show']);
  const moveFlags = new Set(N.flatMap((n) => Object.values(n.moves).flatMap((X) => (X.gives && X.gives.flags) || [])));
  for (const j of ids2.jobs) assert.ok(!moveFlags.has(D.jobs[j].need.flag), j + ' needs a town move');
  const moveShops = new Set(N.flatMap((n) => Object.values(n.moves).map((X) => X.gives && X.gives.shop).filter(Boolean)));
  for (const n of npcs('c2_pell')) if (n.does === 'shop') assert.ok(!moveShops.has(n.shop), 'the main shop is open to all');
});

test('ch2 jobs: each can be finished, the client stands in Pell, riddle answers are in town talk', () => {
  const clients = npcs('c2_pell').map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ids2.jobs.slice().sort());
  for (const j of ids2.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold >= 50 && J.reward.gold <= 120 && J.thanks && J.wait && J.after, j);
    if (J.need.won) assert.ok(M.places[J.need.won] && M.places[J.need.won].kind === 'fight');
    if (J.need.flag) assert.ok(Object.values(D.scenes).some((s) => (s.gives && s.gives.flags || []).includes(J.need.flag)), j + ' flag');
  }
  const talk = npcs('c2_pell').flatMap((n) => n.lines || []).join(' ').toLowerCase();
  assert.ok(/charm works when your rank is high enough/.test(talk) && /festival lantern is lit every summer/.test(talk) && /sea cave/.test(talk));
  const asks = D.jobs.c2_riddle.need.asks;
  assert.deepStrictEqual(asks.map((a) => a.opts[a.right]), ['When your rank is high enough', 'The festival lantern', 'The sea cave']);
});

test('ch2 boss: the Lantern Eel sheet (Lure Light needs the Lure, a dive and +2 Knots, 5 Knots = Fan Flurry with 2 Steps)', () => {
  const B = D.bosses.c2_lanterneel, G = D.groups.c2_g_lantern;
  assert.deepStrictEqual(G.foes, ['c2_eel', 'c2_lure']);
  assert.ok(D.foes.c2_eel.core && D.foes.c2_eel.boss && B.lv === 5);
  assert.strictEqual(B.big.needs, 'c2_lure');
  assert.ok(D.status[B.big.status]);
  assert.ok(B.dive.part === 'c2_eel' && B.phases[0].knot === 2 && B.dive.below === B.phases[0].below);
  const Fl = D.techs.flurry;
  assert.strictEqual(Fl.hits + 2, D.foes.c2_eel.knots, 'Fan Flurry + 2 Steps cuts every Knot');
  assert.ok(Fl.hits + D.rules.step.spend >= D.foes.c2_eel.knots);
  assert.ok(D.foes.c2_eel.weak.includes(Fl.arm) && D.foes.c2_lure.weak.includes(D.techs.gust.el));
  assert.ok(D.heroes.lila.learn.some((l) => l[1] === 'flurry' && l[0] === 1) && D.heroes.lila.learn.some((l) => l[1] === 'gust' && l[0] === 1));
  assert.ok(D.scenes.c2_eel.cut === 'c2Eel');
});

test('ch2 bands (CONTRACT.md 7): gear and prices, foe HP, ATK, Knots and gold, every foe weak to Fan or Gale', () => {
  for (const g of ids2.gear) { const G = D.gear[g]; assert.ok(G.price >= 20 && G.price <= 120, g); if (G.slot === 'weapon') assert.ok(G.atk >= 2 && G.atk <= 6 && G.who.includes('lila') && G.arm === 'fan', g); }
  for (const f of ids2.foes) {
    const F = D.foes[f];
    assert.ok(F.weak.some((k) => k === 'fan' || k === 'gale'), f + ': Lila can cut it');
    if (F.part) continue;
    assert.ok(F.lv >= 1 && F.lv <= 5 && F.gold >= 3 && F.gold <= 25, f);
    if (F.elite) assert.ok(F.hp >= 80 && F.hp <= 100 && F.knots === 4, f + ' elite');
    else assert.ok(F.hp >= 25 && F.hp <= 46 && F.atk >= 5 && F.atk <= 9 && F.knots >= 2 && F.knots <= 3, f + ' hp ' + F.hp);
  }
  const E = D.foes.c2_eel;
  // tuned in 4b (tools/rpg-ribbon-chapters-sim.js: Lila alone needed a softer eel than the band guess 380-480 / 14-15)
  assert.ok(E.hp >= 300 && E.hp <= 480 && E.atk >= 10 && E.atk <= 15 && E.knots === 5 && D.foes.c2_lure.knots === 2);
});

test('ch2 level: the no-farm path reaches Lv 4-5 at the Lantern Eel (Lv 5), with the Star EXP curve', () => {
  const walk = D.dungeons.c2_seacave.rooms.reduce((s, R) => s + (R.foes || []).reduce((t, f) => t + gx(f.group), 0), 0);
  const lvs = RPG.mapPaths(M).map((p) => { let e = walk; p.forEach((q) => { if (M.places[q].group) e += gx(M.places[q].group); }); let lv = 1; while (e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv; });
  assert.ok(Math.min(...lvs) >= 4 && Math.max(...lvs) <= 5, 'Lv ' + Math.min(...lvs) + '-' + Math.max(...lvs));
});

test('ch2 cut-scenes and art: shot data is well formed and every art id the scenes, places and foes ask for draws', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  require('../games/rpg/art/portrait.js');
  S.ART.forEach((f) => require(path.join(dir, f)));
  const cuts = require(path.join(dir, 'cuts/ch2.js'));
  const A = globalThis.RPGRibbonArt;
  const svg = (s) => typeof s === 'string' && /^<svg[\s\S]*<\/svg>$/.test(s) && !/https?:\/\//.test(s.replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''));
  const draw = (id) => { const k = id.split(':'), p = k[0].split('.'); return A[p[0]][p[1]](k[1]); };
  assert.deepStrictEqual(Object.keys(cuts).sort(), ['c2Eel', 'c2Opening']);
  for (const Sc of Object.values(cuts)) {
    assert.ok(Sc.len >= 6 && Sc.len <= 13 && Sc.stills.length >= 3 && Sc.aria && Sc.out && ['anime', 'stop'].includes(Sc.style), Sc.id);
    Sc.stills.forEach((t) => assert.ok(t > 0 && t < Sc.len));
    for (const L of Sc.layers) {
      [L.art].concat((L.keys || []).map((k) => k[1].art)).filter(Boolean).forEach((id) => assert.ok(svg(draw(id)), Sc.id + ' ' + id));
      for (const f of L.fx || []) assert.ok(['ink', 'sparks', 'steam', 'lines'].includes(f.type) && f.still >= f.from && f.still <= f.to, Sc.id + ' fx');
    }
    for (const s of Sc.say || []) assert.ok(s.text.split(/\s+/).length <= 12, s.text);
  }
  for (const h of ids2.heroes) {
    for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.portrait[h](p)), 'portrait ' + h + ' ' + p);
    for (const d of ['up', 'down', 'left', 'right']) assert.ok(svg(A.walk[h](d)), 'walk ' + h + ' ' + d);
    assert.ok(svg(A.hero[h]()));
  }
  for (const id of ids2.foes) for (const o of [{}, { flash: true }, { frozen: true }, { undone: true }]) assert.ok(svg(A.foe[id](o)), 'foe ' + id);
  const who = [...new Set(npcs('c2_pell').concat(D.dungeons.c2_seacave.rooms.flatMap((R) => Object.values(R.npcs || {}))).map((n) => n.who))];
  for (const id of who) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open', 'mad']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  for (const sc of ids2.scenes) {
    assert.ok(svg(A.bg[D.scenes[sc].bg]()), 'bg ' + D.scenes[sc].bg);
    for (const a of Object.keys(D.scenes[sc].actors)) assert.ok(svg((A.portrait[a] || A.face[a])('flat')), sc + ' actor ' + a);
  }
  const stage = (b) => 'fight' + b[0].toUpperCase() + b.slice(1);
  assert.ok(svg(A.bg[stage(M.bg)]()) && svg(A.bg[stage(D.dungeons.c2_seacave.bg)]()));
  assert.ok(A.tileSets[D.towns.c2_pell.look] && A.tileSets.inside && A.tiles.floor);
  assert.ok(A.mapBg[M.scenery.look](390, 900, (r) => 900 - r * 64).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
