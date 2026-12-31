// Pip Star Crew chapter 6 (The Drift) data load test. Loads chapters 1-2 (index.js) plus the ch6 files, stubs the
// ids ch6 uses from chapters 3-5 that are not on main yet (lumo, rook, joss, song, ...), and checks: every ch6 id is in
// ch6/ids.js and defined once, every reference resolves, the route map rules and walk reach, the Drift Dock and the
// Ring Station reach, both side jobs can be finished, the Hush Core sheet (3 forms) is complete, the ending runs as
// data, story words, gear bands, and the level the main path gives at the boss (EXP-CURVE.md: about Lv 28).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const star = require('../games/rpg/scenario/star/star.js');
const Check = require('../tools/rpg-check.js');
const S = require('../games/rpg/scenario/star/index.js');
const mainIds = require('../games/rpg/scenario/star/ids.js');
const C6 = require('../games/rpg/scenario/star/ch6/files.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');
const ids6 = require(path.join(dir, C6.IDS));

// Ids ch6 uses from the ch3-5 lines (frozen names, REVIEW B). Stubbed only while not defined.
const EXTERNAL = { heroes: ['lumo', 'rook', 'joss'], techs: ['song', 'cometshot', 'cannon'], combos: ['icegale', 'safehaven', 'starfall'],
  status: ['hush'], maps: ['ch5'] };
const NEW_FIELDS = ['learnAdd'];   // ch6 tables star.join does not know yet (ENGINE NEEDS)

function load() {
  const parts6 = C6.FILES.map((f) => require(path.join(dir, f)));
  const extra = {};
  const clean = parts6.map((p) => { const q = Object.assign({}, p); NEW_FIELDS.forEach((k) => { if (q[k]) { extra[k] = q[k]; delete q[k]; } }); return q; });
  const base = S.FILES.filter((f) => f !== 'ids.js').map((f) => require(path.join(dir, f)));
  const have = star.join(base);
  const stub = { file: 'stub', heroes: {}, techs: {}, combos: {}, status: {}, maps: {} }, stubbed = [];
  const add = (t, id, v) => { if (!have[t][id]) { stub[t][id] = v; stubbed.push(t + '.' + id); } };
  EXTERNAL.heroes.forEach((h) => add('heroes', h, { name: h, base: { hp: 50, atk: 10, def: 5, aim: 10, dodge: 8, will: 3, en: 10 }, grow: { hp: 6, atk: 2, def: 1, aim: 1, dodge: 1, will: 0.4, en: 1 }, learn: [], gear: {}, join: 24, back: 24 }));
  EXTERNAL.techs.forEach((t) => add('techs', t, { name: t, kind: 'skill', uses: 2, hits: 1, mult: 1, target: 'foe', text: 'stub' }));
  EXTERNAL.combos.forEach((c) => add('combos', c, { name: c, parts: ['frost', 'ward'], mult: 2, text: 'stub' }));
  add('status', 'hush', { name: 'Hush', rounds: 2, text: 'stub' });
  add('maps', 'ch5', { name: 'ch5', start: 'a', boss: 'a', places: { a: { row: 0, x: 0.5, kind: 'camp', name: 'a' } }, links: [] });
  const D = star.join(base.concat(clean, [stub]));
  const ids = {};
  star.TABLES.forEach((t) => { ids[t] = (mainIds[t] || []).concat(ids6[t] || [], Object.keys(stub[t] || {})); });
  return { D, ids, parts6, extra, stubbed };
}
const L = load(), D = L.D, M = D.maps.ch6;
const defined6 = {};
L.parts6.forEach((p) => Object.keys(p).forEach((t) => { if (t !== 'file' && !NEW_FIELDS.includes(t)) defined6[t] = (defined6[t] || []).concat(Object.keys(p[t])); }));
const LOCAL = ['foes', 'groups', 'bosses', 'items', 'gear', 'scenes', 'jobs', 'shops', 'towns', 'people', 'dungeons'];

test('ch6 ids: ch6/ids.js lists exactly what ch6 defines; local ids carry c6_, shared ids are bare; no clash with main', () => {
  for (const t of new Set(Object.keys(ids6).concat(Object.keys(defined6)))) {
    assert.deepStrictEqual((defined6[t] || []).slice().sort(), (ids6[t] || []).slice().sort(), t);
    for (const id of ids6[t] || []) {
      assert.match(id, /^[a-z0-9_]+$/);
      assert.ok(!(mainIds[t] || []).includes(id), t + ' ' + id + ' already on main');
      if (LOCAL.includes(t)) assert.ok(id.startsWith('c6_'), t + ' ' + id + ' needs c6_');
      else assert.ok(!/^c\d_/.test(id), t + ' ' + id + ' is a frozen shared id: no prefix');
    }
  }
  assert.deepStrictEqual(ids6.techs.sort(), ['ironstance', 'secondwind', 'snap3']);
  assert.deepStrictEqual(ids6.combos, ['dawnbreak']);
  for (const p of Object.keys(M.places)) assert.ok(p.startsWith('c6_'), p);
});

test('ch6 refs: the whole data set passes the id manifest and the engine reference check', () => {
  assert.deepStrictEqual(RPG.checkIds(D, L.ids, star.TABLES), []);
  // refs the engine check does not walk yet
  const bad = [];
  const need = (t, id, w) => { if (!D[t][id]) bad.push(w + ': no ' + t + ' ' + id); };
  Object.entries(L.extra.learnAdd).forEach(([h, list]) => { need('heroes', h, 'learnAdd'); list.forEach(([lv, t]) => { need('techs', t, 'learnAdd.' + h); assert.ok(lv >= 23 && lv <= 30); }); });
  for (const id of ids6.gear) (D.gear[id].who || []).forEach((h) => need('heroes', h, 'gear.' + id));
  if (D.gear.c6_quietbell.guard) need('status', D.gear.c6_quietbell.guard, 'gear.c6_quietbell.guard');
  for (const id of ids6.combos) D.combos[id].parts.forEach((p) => need('techs', p, 'combos.' + id));
  need('techs', D.combos.dawnbreak.first, 'dawnbreak.first');
  for (const id of ids6.scenes) {
    const sc = D.scenes[id], g = sc.gives || {};
    Object.keys(sc.actors).forEach((a) => { if (!D.heroes[a] && !D.people[a]) bad.push(id + ': actor ' + a); });
    (g.items || []).forEach((it) => { if (!D.items[it] && !D.gear[it]) bad.push(id + ': item ' + it); });
    Object.entries(g.learn || {}).forEach(([h, ts]) => { need('heroes', h, id); ts.forEach((t) => need('techs', t, id + '.learn')); });
    (sc.choice || []).forEach((c) => ((c.gives || {}).items || []).forEach((it) => { if (!D.items[it] && !D.gear[it]) bad.push(id + ': choice item ' + it); }));
  }
  M.ending.forEach((s) => need('scenes', s, 'maps.ch6.ending'));
  need('maps', M.from, 'maps.ch6.from');
  need('scenes', M.open, 'maps.ch6.open');
  assert.deepStrictEqual(bad, []);
});

test('ch6 map: rules on every path, main scenes in order, every place reachable by walking, scenery set', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 8, 'paths ' + paths.length);
  for (const p of paths) assert.ok(['c6_p3', 'c6_p4', 'c6_p11'].every((x) => p.includes(x)) && p[p.length - 1] === 'c6_p21');
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch6', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop();
    st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  assert.deepStrictEqual(Object.keys(M.places).filter((p) => RPG.SHOWN[M.places[p].kind]).sort(), ['c6_p21', 'c6_p4']);
  for (const p of Object.keys(M.places)) {
    const P = M.places[p], sc = P.kind === 'event' && D.scenes[P.scene];
    if (sc) assert.ok(sc.gives || sc.choice, p + ' event gives something');
    if (sc && (sc.choice || []).some((c) => c.cost && c.cost.hp)) {
      assert.ok(sc.choice.some((c) => !c.cost), p + ' one pick is free');
      for (const q of RPG.linked(M, p).filter((q) => M.places[q].row > P.row)) assert.ok(['chest', 'camp'].includes(M.places[q].kind), p + ' -> ' + q);
    }
  }
  assert.ok(M.scenery && M.scenery.look && M.scenery.deco.length >= 10);
  assert.strictEqual(D.groups[M.places.c6_p12.group].regrow, 'allInRound');
});

test('ch6 town and dungeon: Drift Dock (trader, rest, Job Board, clients) and the Ring Station can be walked', () => {
  assert.deepStrictEqual(Check.reachable(D, 'c6_dock', 'towns'), []);
  const T = D.towns.c6_dock, npcs = T.rooms.flatMap((r) => Object.values(r.npcs));
  assert.ok(T.rooms.length >= 2 && T.rooms[0].exit && T.rooms[0].doors.length >= 2);
  assert.deepStrictEqual([...new Set(npcs.map((n) => n.does).filter(Boolean))].sort(), ['jobs', 'rest', 'shop']);
  for (const R of T.rooms) for (const [id, n] of Object.entries(R.npcs)) {
    assert.ok(D.people[n.who], id); assert.strictEqual(R.tiles[n.at[1]][n.at[0]], '.', id + ' on floor');
    for (const l of n.lines || []) assert.ok(l.split(/\s+/).length <= 12, l);
  }
  assert.deepStrictEqual(Check.reachable(D, 'c6_ring'), []);
  const G = D.dungeons.c6_ring;
  assert.strictEqual(G.rooms.length, 12);
  for (const f of [1, 2, 3]) {
    const rs = G.rooms.filter((r) => r.floor === f);
    assert.strictEqual(rs.length, 4, 'floor ' + f);
    assert.strictEqual(rs.filter((r) => r.pad).length, 1, 'one pad on floor ' + f);
    assert.strictEqual(rs.filter((r) => r.sw && r.sw.flag).length, 1, 'one bridge switch on floor ' + f);
  }
  for (const R of G.rooms) for (const k of Object.values(R.chests || {})) assert.ok(k.items.length || k.gold);
  const last = G.rooms[11];
  assert.ok(last.camp && last.boss && D.groups[last.boss.group].boss === 'c6_hush1');
  const deck = G.rooms.find((r) => Array.isArray(r.sw));
  assert.deepStrictEqual(deck.sw.map((s) => s.order).sort(), [1, 2, 3]);
  assert.ok(D.scenes[deck.swScene].gives.learn.bex.includes('ironstance'));
  assert.ok(G.rooms.some((r) => r.tiles.some((t) => t.includes('X')) && Object.values(r.chests).some((k) => k.secret)), 'a cracked-wall secret');
});

test('ch6 side jobs: Ring Repair and Last Letters can be finished, clients are in the Dock, rewards are real', () => {
  const swFlags = D.dungeons.c6_ring.rooms.filter((r) => r.sw && r.sw.flag).map((r) => r.sw.flag);
  const rr = D.jobs.c6_ringrepair;
  assert.deepStrictEqual(rr.need.flags.slice().sort(), swFlags.slice().sort());
  const ll = D.jobs.c6_letters, post = Object.values(M.places).find((P) => P.job === 'c6_letters');
  assert.ok(post && D.scenes[post.scene].gives.flags.includes(ll.need.flag));
  const clients = D.towns.c6_dock.rooms.flatMap((r) => Object.values(r.npcs)).map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(clients, ['c6_letters', 'c6_ringrepair']);
  for (const j of ids6.jobs) {
    const J = D.jobs[j];
    assert.ok(J.reward.gold > 0 && J.reward.items.length && J.thanks && J.wait && J.after);
    J.reward.items.forEach((it) => assert.ok(D.items[it] || D.gear[it]));
  }
  assert.strictEqual(D.gear.c6_driftpass.slot, 'charm', 'the Drift Pass is a charm (no Arena yet)');
});

test('ch6 boss: the Hush Core sheet has 3 complete forms, Rook-7 joins at form 2, the Heart is calmed', () => {
  const chain = ['c6_hush1'].concat(D.bosses.c6_hush1.forms);
  assert.deepStrictEqual(chain, ['c6_hush1', 'c6_hush2', 'c6_hush3']);
  chain.forEach((b, i) => {
    const B = D.bosses[b], G = D.groups[B.group];
    assert.ok(B.name && B.lv === 28 && G && G.boss === b, b);
    assert.ok(B.big && B.big.name && B.big.at > 0 && B.big.warn && B.big.pct > 0 && B.big.hint, b + ' big move');
    assert.ok(D.combos[B.teach], b + ' teach');
    const cores = G.foes.filter((f) => D.foes[f].core);
    assert.strictEqual(cores.length, 1, b + ' one core');
    G.foes.forEach((f) => assert.ok(D.foes[f].part && D.foes[f].moves.length, f));
    [].concat(B.big.needs || []).forEach((n) => assert.ok(G.foes.includes(n), b + ' needs ' + n));
    if (i) assert.ok(D.scenes[B.between], b + ' between');
  });
  assert.strictEqual(D.foes.c6_root.regrow, 'allInRound');
  assert.strictEqual(D.groups.c6_g_hush1.foes.filter((f) => f === 'c6_root').length, 4);
  assert.strictEqual(D.bosses.c6_hush2.join, 'rook');
  assert.ok(D.heroes.rook);
  assert.ok(D.groups.c6_g_hush2.foes.filter((f) => D.foes[f].shield).length === 2 && D.combos[D.bosses.c6_hush2.shield.breakBy]);
  assert.strictEqual(D.foes.c6_heart.plainMult, 0.25);
  assert.deepStrictEqual(D.foes.c6_heart.el || {}, {}, 'form 3 has no weakness');
  assert.ok(D.bosses.c6_hush3.calm);
  assert.ok(RPG.foeExp(D, 28, true) > 15000 && D.foes.c6_heart.exp == null && D.foes.c6_shell.exp === 0 && D.foes.c6_core.exp === 0);
  assert.deepStrictEqual(Object.keys(D.foes).filter((f) => f.startsWith('c6_')).flatMap((f) => Object.keys(D.foes[f].el || {})).filter((e) => !['frost', 'gust', 'spark', 'snap'].includes(e)), []);
});

test('ch6 story: bubbles under 12 words, kid-safe, no source names, Old Orla, speakers on stage, the ending runs', () => {
  const BAD = /\b(phantasy|sega|alis|motavia|dezoris|palma|rykros|chaz|rune|rika|wren|demi|raja|kyra|seth|hahn|gryz|zio|dark force|profound darkness|algol|esper|climatrol|digger|mother brain)\b/i;
  const UNSAFE = /\b(kill|killed|dead|die|dies|blood|gun|hate|stupid)\b/i;
  for (const id of ids6.scenes) {
    const sc = D.scenes[id];
    for (const l of sc.lines) {
      assert.ok(l.text.split(/\s+/).length <= 12, id + ': ' + l.text);
      assert.ok(!BAD.test(l.text) && !UNSAFE.test(l.text) && !/Mother Orla/.test(l.text), id + ': ' + l.text);
      assert.ok(l.who === 'say' || D.heroes[l.who] || D.people[l.who], id + ': who ' + l.who);
      if (l.who !== 'say') assert.ok(sc.actors[l.who], id + ': ' + l.who + ' on stage');
      if (l.pose) assert.ok(['flat', 'smile', 'sad', 'open'].includes(l.pose), id + ' pose ' + l.pose);
    }
  }
  const words = JSON.stringify([ids6.foes.map((f) => D.foes[f].name), ids6.gear.map((g) => D.gear[g].name), ids6.items.map((g) => D.items[g]), ids6.jobs.map((j) => D.jobs[j]), M.end]);
  assert.ok(!BAD.test(words) && !UNSAFE.test(words));
  assert.ok(/Old Orla/.test(JSON.stringify(D.scenes)));
  assert.deepStrictEqual(M.ending.slice(0, 2), ['c6_calm', 'c6_wrestle']);
  for (const h of ['kip', 'oda', 'bex', 'lumo', 'rook']) assert.ok(M.ending.includes('c6_end_' + h), h + ' ending');
  assert.ok(D.scenes.c6_calm.gives.flags.includes('ch6done'));
  assert.strictEqual(D.dungeons.c6_ring.rooms[11].boss.after, M.ending[0]);
  assert.ok(M.end.title && M.end.text && M.end.credits.length >= 3);
  assert.ok(!Object.keys(D.maps).some((m) => D.maps[m].from === 'ch6'), 'no chapter after 6');
  const late = D.scenes.c6_late.lines.map((l) => l.text).join(' ');
  assert.ok(/Noted\. I am late\./.test(late));
});

test('ch6 bands: shop weapons ATK 28-34 and prices 1,500-3,000 (REVIEW A11); chest gear above the band', () => {
  const shopped = new Set(ids6.shops.flatMap((s) => D.shops[s].stock));
  for (const g of ids6.gear) {
    const G = D.gear[g];
    assert.ok(G.price >= 1500 && G.price <= 3000, g + ' price ' + G.price);
    if (G.slot === 'weapon' && shopped.has(g)) assert.ok(G.atk >= 28 && G.atk <= 34, g + ' atk ' + G.atk);
  }
});

test('ch6 levels: from Lv 23-24 (REVIEW A12) the main path reaches about Lv 28 at the Hush Core (EXP-CURVE.md)', () => {
  const path = RPG.mapPaths(M).sort((a, b) => a.length - b.length)[0];
  let exp = 0;
  const groupExp = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv, D.foes[f].boss)), 0);
  path.forEach((p) => { if (M.places[p].group) exp += groupExp(M.places[p].group); });
  D.dungeons.c6_ring.rooms.forEach((R) => (R.foes || []).forEach((f) => { exp += groupExp(f.group); }));
  const lvAt = (lv) => { let e = exp; while (lv < 30 && e >= RPG.need(D, lv)) { e -= RPG.need(D, lv); lv++; } return lv; };
  const a = lvAt(23), b = lvAt(24);
  assert.ok(a >= 27 && b <= 29, 'Lv ' + a + ' / ' + b + ' from ' + exp + ' EXP');
  console.log('# ch6 main path EXP ' + exp + ': Lv 23 -> ' + a + ', Lv 24 -> ' + b + '; stubbed ' + L.stubbed.join(' '));
});

test('ch6 art: every ch6 foe, person, scene and fight background, town tile set and map prop draws an SVG', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  globalThis.RPGStarArt = { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  C6.ART.forEach((f) => require(path.join(dir, f)));
  const A = globalThis.RPGStarArt, svg = (s) => typeof s === 'string' && s.startsWith('<svg') && !/https?:\/\//.test(s.replace('http://www.w3.org/2000/svg', ''));
  for (const id of ids6.foes) { assert.ok(svg(A.foe[id]({})) && svg(A.foe[id]({ frozen: true })) && svg(A.foe[id]({ flash: true })), 'foe ' + id); }
  for (const id of ids6.people) { assert.ok(svg(A.npc[id]()), 'npc ' + id); for (const p of ['flat', 'smile', 'sad', 'open']) assert.ok(svg(A.face[id](p)), 'face ' + id); }
  const mine = new Set(['drift', 'post', 'window', 'deck', 'core', 'dock', 'pump', 'garden', 'launch']);
  for (const id of ids6.scenes) { const bg = D.scenes[id].bg; assert.ok(mine.has(bg) ? svg(A.bg[bg]()) : bg === 'wagon', id + ' bg ' + bg); }
  for (const k of ['fightDrift', 'fightRing']) assert.ok(svg(A.bg[k]()), k);
  assert.strictEqual('fight' + M.bg[0].toUpperCase() + M.bg.slice(1), 'fightDrift');
  assert.ok(A.tileSets.dock && A.mapBg.drift(390, 900, (r) => 900 - r * 80).includes('<rect'));
  for (const [k] of M.scenery.deco) assert.ok(A.mapDeco[k] && A.mapDeco[k]().includes('<path'), 'deco ' + k);
});
