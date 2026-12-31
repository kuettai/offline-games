// Pip Star Crew chapter 4 (Buried Lab) data load test. Chapter 4 is data only and not wired into index.js yet,
// so this test joins main's data (index.js FILES), a stand-in for the chapter 3 ids chapter 4 uses (Lumo, Spark,
// Lull; skipped once chapter 3 is merged), and ch4/files.js, with ids.js + ch4/ids.js as the manifest.
// It merges learnAdd the way ENGINE NEEDS E13 asks star.js to.
// Checks: every ch4 id listed once and defined, prefix rules (RULINGS 2), every reference resolves (RPG.check),
// map rules + every place reachable + scenery clear, Lab 0 / Lab 1 / Lab Camp reachable, every job finishable,
// boss and hold-out sheets complete, combos given and their parts known, story words, gear bands, a smoke fight.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const fs = require('fs');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const star = require('../games/rpg/scenario/star/star.js');
const S = require('../games/rpg/scenario/star/index.js');
const IDS = require('../games/rpg/scenario/star/ids.js');
const C4 = require('../games/rpg/scenario/star/ch4/files.js');
const ids4 = require('../games/rpg/scenario/star/ch4/ids.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');

// chapter 3 ids chapter 4 refers to (REVIEW B1, B2): a stand-in until chapter 3 lands
const CH3 = { file: 'test:ch3-stand-in', heroes: {}, techs: {} };
function load() {
  const main = S.FILES.filter((f) => f !== 'ids.js').map((f) => require(path.join(dir, f)));
  const have = star.join(main);
  if (!have.heroes.lumo) CH3.heroes.lumo = { name: 'Lumo', role: 'Sage', color: '#5bb8f7', join: 12, base: { hp: 30, atk: 7, def: 3, aim: 11, dodge: 8, will: 5, en: 14 },
    grow: { hp: 4.5, atk: 1.4, def: 0.9, aim: 0.8, dodge: 0.7, will: 0.6, en: 1.8 }, learn: [[1, 'spark'], [1, 'lull']], gear: { weapon: 'pea', armor: 'vest' } };
  if (!have.techs.spark) CH3.techs.spark = { name: 'Spark', kind: 'tech', el: 'spark', cost: 3, power: 12, target: 'foe', text: 'stand-in' };
  if (!have.techs.lull) CH3.techs.lull = { name: 'Lull', kind: 'skill', uses: 3, target: 'foe', text: 'stand-in' };
  const ch4 = C4.FILES.map((f) => require(path.join(dir, f)));
  // learnAdd: merged into the heroes' learn lists (E13), then dropped so star.join accepts the part
  const adds = [];
  const parts = main.concat([CH3]).concat(ch4.map((p) => { if (!p.learnAdd) return p; adds.push(p.learnAdd); const q = Object.assign({}, p); delete q.learnAdd; return q; }));
  const D = star.join(parts);
  for (const A of adds) for (const h of Object.keys(A)) D.heroes[h] = Object.assign({}, D.heroes[h], { learn: D.heroes[h].learn.concat(A[h]) });
  const ids = {};
  for (const t of star.TABLES) ids[t] = (IDS[t] || []).concat(ids4[t] || [], Object.keys(CH3[t] || {}));
  const mine = {};
  for (const p of ch4) for (const t of Object.keys(p)) if (t !== 'file' && t !== 'learnAdd') mine[t] = (mine[t] || []).concat(Object.keys(p[t]));
  return { D, ids, mine, adds, ch4 };
}
const L = load();
const D = L.D, mine = L.mine, M = D.maps.ch4;
const FROZEN = { heroes: ['rook'], techs: ['scan', 'cannon', 'overload', 'shutdown', 'shieldwall', 'repairbeam', 'overclock', 'mend2', 'lamp', 'quakefist'],
  combos: ['safehaven', 'rustbreaker', 'cometcannon', 'naptime'], status: ['hush'], maps: ['ch4'], people: ['joss'], bosses: ['hushwarden'] };

test('ch4 ids: ch4/ids.js lists exactly what ch4 defines; frozen ids bare, the rest c4_; no clash; every reference resolves', () => {
  for (const t of Object.keys(mine)) assert.deepStrictEqual([...mine[t]].sort(), [...(ids4[t] || [])].sort(), t);
  for (const t of Object.keys(ids4)) assert.ok(mine[t], 'ids.js table ' + t + ' has files');
  for (const [t, list] of Object.entries(ids4)) for (const id of list) {
    assert.match(id, /^[a-z0-9_]+$/);
    if ((FROZEN[t] || []).includes(id)) continue;
    assert.ok(id.startsWith('c4_'), t + ' ' + id + ' needs the c4_ prefix');
    assert.ok(!(IDS[t] || []).includes(id), t + ' ' + id + ' is on main already');
  }
  for (const [t, list] of Object.entries(FROZEN)) for (const id of list) assert.ok((ids4[t] || []).includes(id), 'frozen ' + t + ' ' + id);
  assert.deepStrictEqual(RPG.checkIds(D, L.ids, star.TABLES), []);
  for (const g of ['c4_lab0', 'c4_lab1']) assert.deepStrictEqual(Check.reachable(D, g), [], g);
  assert.deepStrictEqual(Check.reachable(D, 'c4_labcamp', 'towns'), []);
  // learnAdd band (REVIEW B3): ch4 adds overclock (Kip), mend2 + lamp (Oda), quakefist (Bex)
  assert.deepStrictEqual(L.adds[0], { kip: [[18, 'overclock']], oda: [[15, 'mend2'], [16, 'lamp']], bex: [[17, 'quakefist']] });
  // flags: chapter-local ones prefixed, chapter end ch4done
  const flags = new Set();
  for (const id of mine.scenes) for (const f of (D.scenes[id].gives || {}).flags || []) flags.add(f);
  for (const P of Object.values(M.places)) if (P.flag) flags.add(P.flag);
  for (const f of flags) assert.ok(f === 'ch4done' || f.startsWith('c4_'), 'flag ' + f);
  assert.ok(flags.has('ch4done'));
});

test('ch4 map: rules hold, main scenes in order on every path, every place reachable, places prefixed, scenery clear', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  assert.strictEqual(M.from, 'ch3');
  assert.ok(D.scenes[M.open]);
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 8, 'paths ' + paths.length);
  for (const p of Object.keys(M.places)) assert.ok(p.startsWith('c4_'), p);
  const st = RPG.newGame(D, 'w');
  st.map = { id: 'ch4', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  const todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop(); st.map.at = p;
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  // the hold-out, Lab 0 and the Caretaker bay are on every path
  for (const p of paths) for (const must of ['c4_p3', 'c4_p10', 'c4_p11', 'c4_p16', 'c4_p24']) assert.ok(p.includes(must), must);
  // polish 3 scenery: same geometry and rule as tests/logic-rpg-star.test.js on the polish 3 branch
  const KINDS = ['rock', 'dune', 'tuft', 'plant', 'dome', 'mill', 'glass', 'pipe', 'ruin', 'palm', 'kite', 'wheel', 'cliff', 'streak', 'crystal'];
  assert.match(M.scenery.look, /^[a-z]+$/);
  let rows = 0; for (const p of Object.values(M.places)) rows = Math.max(rows, p.row);
  const H = 100 + rows * 64, xy = (x, r) => [30 + x * 300, H - 52 - r * 64];
  const pts = Object.values(M.places).map((p) => xy(p.x, p.row));
  const segs = M.links.map(([a, b]) => [xy(M.places[a].x, M.places[a].row), xy(M.places[b].x, M.places[b].row)]);
  const dseg = (p, [a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  assert.ok(M.scenery.deco.length >= 12);
  for (const [k, x, r] of M.scenery.deco) {
    const p = xy(x, r);
    assert.ok(KINDS.includes(k), k);
    assert.ok(p[0] >= 12 && p[0] <= 348 && p[1] >= 14 && p[1] <= H - 10, 'inside ' + x + ',' + r);
    assert.ok(pts.every((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) > 38), 'clear of places ' + x + ',' + r);
    assert.ok(segs.every((s) => dseg(p, s) > 20), 'clear of paths ' + x + ',' + r);
  }
});

test('ch4 Lab Camp: two rooms joined by doors; shop, rest, Job Board; clients on floor; when-flags are set by the story', () => {
  const T = D.towns.c4_labcamp;
  assert.strictEqual(M.places.c4_p3.town, 'c4_labcamp');
  assert.strictEqual(T.rooms.length, 2);
  const npcs = T.rooms.flatMap((R) => Object.values(R.npcs));
  assert.deepStrictEqual(npcs.map((n) => n.does).filter(Boolean).sort(), ['jobs', 'rest', 'shop']);
  T.rooms.forEach((R, ri) => {
    const W = R.tiles[0].length;
    for (const row of R.tiles) assert.strictEqual(row.length, W);
    for (const d of R.doors) { assert.strictEqual(R.tiles[d.at[1]][d.at[0]], 'D'); const R2 = T.rooms[d.to]; assert.strictEqual(R2.tiles[d.toAt[1]][d.toAt[0]], '.', 'room ' + ri + ' door lands on floor'); }
    for (const n of Object.values(R.npcs)) { assert.strictEqual(R.tiles[n.at[1]][n.at[0]], '.'); for (const l of n.lines || []) assert.ok(l.split(/\s+/).length <= 12, l); }
  });
  const set = new Set(mine.scenes.flatMap((s) => (D.scenes[s].gives || {}).flags || []));
  for (const n of npcs) if (n.when) assert.ok(set.has(n.when.flag), 'when ' + n.when.flag);
  for (const j of mine.jobs) if (D.jobs[j].opens) assert.ok(set.has(D.jobs[j].opens.flag), 'opens ' + j);
});

test('ch4 side jobs: three, each with a client, a map place and a reward; all can be finished', () => {
  const clients = D.towns.c4_labcamp.rooms.flatMap((R) => Object.values(R.npcs)).map((n) => n.job).filter(Boolean);
  assert.strictEqual(mine.jobs.length, 3);
  for (const j of mine.jobs) {
    const J = D.jobs[j];
    assert.ok(clients.includes(j), j + ' client');
    assert.ok(J.wait && J.after && J.thanks);
    assert.ok(J.reward.gold > 0 && J.reward.exp > 0 && J.reward.items.length);
    const at = Object.keys(M.places).find((p) => M.places[p].job === j);
    assert.ok(at, j + ' map place');
    const st = RPG.newGame(D, 'j' + j);
    st.map = { id: 'ch4', at: M.start, from: null, seen: {}, won: {} };
    RPG.jobTake(D, st, j);
    assert.strictEqual(RPG.jobState(D, st, j), 'taken');
    if (J.need.flag) { assert.strictEqual(M.places[at].flag, J.need.flag); st.flags[J.need.flag] = true; }
    if (J.need.won) { assert.strictEqual(J.need.won, at); assert.ok(D.groups[M.places[at].group]); st.map.won[at] = 1; }
    assert.ok(RPG.jobTurnIn(D, st, j) && RPG.jobState(D, st, j) === 'done');
  }
  assert.ok(D.foes.c4_sentry.elite && D.foes.c4_sentry.machine, 'Old Sentry is a machine job boss');
});

test('ch4 boss sheet: Hush Warden Lv 18, 5,800 HP in 4 parts, shield core (not core), regrow, Quiet Pulse, teaches Rust Breaker', () => {
  const B = D.bosses.hushwarden, G = D.groups.c4_g_warden;
  assert.strictEqual(B.lv, 18);
  assert.strictEqual(G.boss, 'hushwarden');
  const parts = G.foes.map((f) => D.foes[f]);
  assert.strictEqual(parts.reduce((s, F) => s + F.hp, 0), 5800);
  assert.deepStrictEqual(parts.filter((F) => F.core).map((F) => F.hp), [4000], 'core = the body only');
  assert.ok(D.foes[B.shield.part].shield && !D.foes[B.shield.part].core);
  assert.strictEqual(D.foes[B.shield.part].hp, 800);
  assert.strictEqual(B.shield.guards, 'c4_wbody');
  assert.strictEqual(B.shield.cut, 0.1);
  for (const by of B.shield.breakBy) assert.ok(D.combos[by] || (D.items[by] && D.items[by].fight), by);
  assert.ok(B.regrow.once && B.regrow.below === 40 && B.regrow.parts.every((p) => G.foes.includes(p)));
  assert.strictEqual(B.big.name, 'Quiet Pulse'); assert.strictEqual(B.big.at, 5); assert.strictEqual(B.big.status, 'hush');
  assert.strictEqual(B.teach, 'rustbreaker');
  for (const F of parts) { assert.ok(F.machine && F.part); assert.strictEqual(F.el.snap, 1.5); assert.strictEqual(F.el.frost, 0.5); }
  assert.ok(D.foes.c4_wbody.drop.includes('c4_wardenplate')); assert.strictEqual(D.foes.c4_wbody.gold, 1200);
  // the Caretaker Pass is in a Lab 1 chest; the scenes give both taught combos before the boss
  assert.ok(D.dungeons.c4_lab1.rooms.some((R) => Object.values(R.chests || {}).some((k) => k.items.includes('c4_pass'))));
  const boss = D.dungeons.c4_lab1.rooms[3].boss;
  assert.strictEqual(boss.group, 'c4_g_warden');
  assert.ok(D.scenes[boss.scene].gives.book.includes('rustbreaker'));
  assert.ok(D.scenes.c4_arm.gives.book.includes('safehaven'));
  assert.ok(D.scenes[boss.after].gives.flags.includes('ch4done'));
  // hold-out: survive 4 rounds, never a game over, the Warden cannot be hurt, either Root Tip stops Root Slam
  const H = D.bosses.c4_holdout;
  assert.deepStrictEqual([H.survive.rounds, H.survive.noLose], [4, true]);
  assert.ok(D.scenes[H.survive.after]);
  assert.strictEqual(D.groups[M.places.c4_p16.group].boss, 'c4_holdout');
  assert.ok(D.foes.c4_hwarden.untouchable);
  assert.deepStrictEqual(H.big.needs.sort(), ['c4_htip1', 'c4_htip2']);
});

test('ch4 combos: four, every part known by a hero; taught ones in main scenes, secrets in an event and an npc', () => {
  const knows = (t) => Object.keys(D.heroes).filter((h) => D.heroes[h].learn.some((l) => l[1] === t));
  const who = { safehaven: ['oda', 'rook'], rustbreaker: ['kip', 'rook'], cometcannon: ['rook', 'lumo'], naptime: ['lumo', 'oda'] };
  for (const c of mine.combos) {
    const parts = D.combos[c].parts;
    assert.deepStrictEqual(parts.map((p) => knows(p)[0]).sort(), who[c].sort(), c);
  }
  assert.strictEqual(D.combos.cometcannon.first, 'cannon');
  const ev = D.scenes.c4_console;
  assert.ok(ev.choice.some((x) => x.gives && x.gives.book.includes('cometcannon')));
  assert.ok(ev.choice.some((x) => !x.gives && !x.cost), 'a free pick');
  assert.ok(D.dungeons.c4_lab0.rooms.some((R) => Object.values(R.npcs || {}).some((n) => n.gives && n.gives.book.includes('naptime'))));
  assert.ok(D.heroes.rook.machine && D.heroes.rook.back === 24 && D.heroes.rook.join === 17);
  for (const t of mine.techs) for (const k of ['el']) if (D.techs[t][k]) assert.ok(['frost', 'gust', 'spark', 'snap'].includes(D.techs[t][k]));
  for (const f of mine.foes) for (const e of Object.keys(D.foes[f].el || {})) assert.ok(['frost', 'gust', 'spark', 'snap'].includes(e), f + ' ' + e);
});

test('ch4 story: bubbles under 12 words, kid-safe, Old Orla, Rook joins and stays, chapter end', () => {
  const BAD = /\b(phantasy|sega|alis|motavia|dezoris|palma|rykros|chaz|rune|rika|wren|demi|raja|kyra|seth|hahn|gryz|zio|dark force|algol|esper|mother|climate|digger)\b/i;
  const UNSAFE = /\b(kill|killed|dead|die|dies|blood|gun|hate|stupid)\b/i;
  for (const id of mine.scenes) {
    const sc = D.scenes[id];
    assert.ok(sc.bg && sc.title, id);
    for (const l of sc.lines) {
      assert.ok(l.text.split(/\s+/).length <= 12, id + ': ' + l.text);
      assert.ok(!BAD.test(l.text) && !UNSAFE.test(l.text), id + ': ' + l.text);
      assert.ok(l.who === 'say' || D.heroes[l.who] || D.people[l.who], id + ': who ' + l.who);
      if (l.who !== 'say') assert.ok(sc.actors[l.who], id + ': ' + l.who + ' on stage');
    }
    for (const c of sc.choice || []) assert.ok(c.label && c.say);
  }
  const words = JSON.stringify([mine.foes.map((f) => D.foes[f].name), mine.gear.map((g) => D.gear[g].name), mine.items.map((i) => D.items[i]), mine.jobs.map((j) => D.jobs[j]), mine.people.map((p) => D.people[p].name)]);
  assert.ok(!UNSAFE.test(words));
  assert.ok(!/\b(phantasy|sega|mother|wren)\b/i.test(words));
  assert.ok(D.scenes.c4_dad.lines.some((l) => /Old Orla/.test(l.text)), 'Old Orla');
  assert.ok(D.scenes.c4_dad.lines.some((l) => /Brindle/.test(l.text)), 'why the moon (E6)');
  assert.ok(D.scenes.c4_dad.lines.some((l) => /sky/.test(l.text)), 'the core is in the sky');
  assert.deepStrictEqual(D.scenes.c4_boot.gives.join, ['rook']);
  for (const id of mine.scenes) assert.ok(!((D.scenes[id].gives || {}).leave || []).length, 'nobody leaves in ch4');
  assert.ok(D.scenes.c4_arm.lines.some((l) => /joke/i.test(l.text)), 'the funny scene');
});

test('ch4 bands and levels: shop gear in band; party about Lv 19 at the Warden with no farming (EXP-CURVE 4)', () => {
  const shopGear = new Set(mine.shops.flatMap((s) => D.shops[s].stock).filter((g) => D.gear[g]));
  for (const g of shopGear) { const G = D.gear[g]; assert.ok(G.price >= 400 && G.price <= 1000, g + ' price'); if (G.slot === 'weapon') assert.ok(G.atk >= 15 && G.atk <= 20, g + ' atk'); }
  // EXP on the leanest and the fullest main path: map fights on it + every walker in Lab 0 and Lab 1 + Root Tips + boss
  const fe = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv)), 0);
  const dg = ['c4_lab0', 'c4_lab1'].reduce((s, g) => s + D.dungeons[g].rooms.reduce((a, R) => a + (R.foes || []).reduce((b, f) => b + fe(f.group), 0), 0), 0);
  const boss = RPG.foeExp(D, 18, true);
  const lvAt = (exp) => { let lv = 14, need = 0; while (need + RPG.need(D, lv) <= exp) { need += RPG.need(D, lv); lv++; } return lv; };
  const per = RPG.mapPaths(M).map((p) => p.filter((q) => M.places[q].kind === 'fight' && q !== 'c4_p18').reduce((s, q) => s + fe(M.places[q].group), 0));
  const lo = lvAt(Math.min(...per) + dg), hi = lvAt(Math.max(...per) + dg), after = lvAt(Math.max(...per) + dg + boss);
  const fights = Math.max(...RPG.mapPaths(M).map((p) => p.filter((q) => M.places[q].kind === 'fight').length)) +
    ['c4_lab0', 'c4_lab1'].reduce((s, g) => s + D.dungeons[g].rooms.reduce((a, R) => a + (R.foes || []).length, 0), 0);
  console.log('ch4 level at the Warden (from Lv 14, no farming): ' + lo + '-' + hi + '; after it ' + after + '; fights on the fullest path ' + fights);
  assert.ok(lo >= 18 && hi <= 20, 'level ' + lo + '-' + hi);
});

test('ch4 smoke: the Warden and the hold-out start and play rounds on the current engine without errors', () => {
  const st = RPG.newGame(D, 'smoke');
  for (const h of ['bex', 'lumo', 'rook']) RPG.join(D, st, h);
  for (const h of st.party) st.heroes[h].lv = 19;
  RPG.rest(D, st);
  for (const g of ['c4_g_warden', 'c4_g_hold', 'c4_g_gate', 'c4_g_l1g']) {
    const b = RPG.startFight(D, st, g);
    for (let r = 0; r < 4 && !b.over; r++) RPG.playRound(D, st, b, RPG.liveHeroes(st).map((h) => ({ hero: h, act: { type: 'hit', target: RPG.liveFoes(b)[0].uid } })));
    assert.ok(b.round >= 2 || b.over, g);
    RPG.rest(D, st);
  }
});

test('ch4 files: data and art files exist, code files under 40 KB', () => {
  for (const f of C4.FILES.concat(C4.ART, ['ch4/files.js', 'ch4/ids.js'])) {
    const p = path.join(dir, f);
    assert.ok(fs.existsSync(p), f);
    assert.ok(fs.statSync(p).size < 40 * 1024, f + ' size');
  }
});

test('ch4 art: every ch4 foe, scene background, person and Rook-7 view draws an SVG; fight stage, tiles, map ground', () => {
  globalThis.RPGArt = require('../games/rpg/art/kit.js');
  delete globalThis.RPGStarArt;
  for (const f of C4.ART) require(path.join(dir, f));
  const A = globalThis.RPGStarArt, svg = (s, w) => assert.match(s, /^<svg [^>]*viewBox=/, w);
  for (const f of mine.foes) { svg(A.foe[f]({}), f); svg(A.foe[f]({ flash: true, frozen: true }), f + ' frozen'); }
  for (const s of mine.scenes) svg(A.bg[D.scenes[s].bg](), s + ' bg ' + D.scenes[s].bg);
  for (const p of mine.people) { svg(A.npc[p](), p + ' npc'); for (const m of ['flat', 'smile', 'sad', 'open']) svg(A.face[p](m), p + ' face'); }
  svg(A.hero.rook(), 'rook back');
  for (const m of ['flat', 'smile', 'sad', 'open']) svg(A.face.rook(m), 'rook face');
  for (const d of ['up', 'down', 'left', 'right']) svg(A.walk.rook(d), 'rook walk ' + d);
  svg(A.bg.fightLab(), 'fight stage');
  assert.strictEqual(M.bg, 'lab');
  for (const g of ['c4_lab0', 'c4_lab1']) { assert.ok(A.tileSets[D.dungeons[g].look]); assert.strictEqual(D.dungeons[g].bg, 'lab'); }
  assert.match(A.mapBg[M.scenery.look](360, 1060, (r) => 1000 - r * 64), /<rect/);
  delete globalThis.RPGStarArt; delete globalThis.RPGArt;
});
