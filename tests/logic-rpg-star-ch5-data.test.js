// Pip Star Crew chapter 5 (Cold Moon) data load test: the ch5 files load with chapters 1-2 from main plus small
// stand-ins for the ch3/ch4 ids ch5 uses (lumo, rook, spark, song, mendall, shieldwall, chill); every id is in
// ch5/ids.js and resolves; the route map keeps its rules and every place can be reached (Drill Cart gate included);
// the town, the dungeon and every quest can be finished; the boss sheet is complete; story words are short and safe.
// Data only: rules the engine does not read yet (HANDOVER ENGINE NEEDS) are played here by small local helpers.
const test = require('node:test');
const assert = require('node:assert');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const Check = require('../tools/rpg-check.js');
const star = require('../games/rpg/scenario/star/star.js');
const S = require('../games/rpg/scenario/star/index.js');
const IDS = require('../games/rpg/scenario/star/ids.js');
const C5 = require('../games/rpg/scenario/star/ch5/files.js');
const IDS5 = require('../games/rpg/scenario/star/ch5/ids.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star');

// Stand-ins for ids other chapters own (REVIEW B): defined here only so ch5 can load before ch3/ch4 land.
const UP = { file: 'test-upstream', heroes: {
  lumo: { name: 'Lumo', role: 'Sage', color: '#8f5cff', join: 12, base: { hp: 30, atk: 8, def: 3, aim: 10, dodge: 8, will: 5, en: 14 },
    grow: { hp: 4.5, atk: 1.6, def: 1, aim: 0.8, dodge: 0.8, will: 0.6, en: 1.8 }, learn: [[1, 'spark'], [16, 'song']], gear: {} },
  rook: { name: 'Rook-7', role: 'Android', color: '#9aa6b8', join: 17, back: 24, base: { hp: 60, atk: 12, def: 8, aim: 10, dodge: 4, will: 4, en: 0 },
    grow: { hp: 7, atk: 2, def: 1.6, aim: 0.8, dodge: 0.4, will: 0.3, en: 0 }, learn: [[20, 'shieldwall']], gear: {} } },
  techs: { spark: { name: 'Spark', kind: 'tech', el: 'spark', cost: 3, power: 12, target: 'foe' }, song: { name: 'Song', kind: 'skill', uses: 2, target: 'hero' },
    mendall: { name: 'Mend All', kind: 'tech', cost: 8, heal: 20, target: 'heroes' }, shieldwall: { name: 'Shield Wall', kind: 'skill', uses: 2, buff: 'half', target: 'hero' } },
  status: { chill: { name: 'Chill', rounds: 2, text: 'stand-in' } } };
const UPIDS = { heroes: ['lumo', 'rook'], techs: ['spark', 'song', 'mendall', 'shieldwall'], status: ['chill'] };

const parts5 = C5.FILES.map((f) => require(path.join(dir, f)));
const mainParts = S.FILES.filter((f) => f !== 'ids.js').map((f) => require(path.join(dir, f)));
const D = star.join(mainParts.concat([UP], parts5));
Object.keys(C5.learnAdd).forEach((h) => { D.heroes[h] = Object.assign({}, D.heroes[h], { learn: D.heroes[h].learn.concat(C5.learnAdd[h]) }); });
const ids = {};
star.TABLES.forEach((t) => { ids[t] = [].concat(IDS[t] || [], UPIDS[t] || [], IDS5[t] || []); });
const M = D.maps.ch5;
const FROZEN = { heroes: ['joss'], techs: ['survey', 'steady', 'cometshot', 'frost3', 'mendall2', 'charge3'], combos: ['starfall', 'greenshield'], maps: ['ch5'] };
const EL = ['frost', 'gust', 'spark', 'snap'];
const BAD = /\b(phantasy|sega|alis|motavia|dezoris|palma|rykros|chaz|rune|rika|wren|demi|raja|kyra|seth|hahn|gryz|zio|dark force|algol|esper|mother|climate|digger|foi|gires|zan|gra)\b/i;
const UNSAFE = /\b(kill|killed|dead|die|dies|blood|gun|hate|stupid)\b/i;

function def5() { const out = {}; parts5.forEach((p) => Object.keys(p).forEach((t) => { if (t !== 'file') out[t] = (out[t] || []).concat(Object.keys(p[t])); })); return out; }
function game(seed) {
  const st = RPG.newGame(D, seed);
  st.map = { id: 'ch5', at: M.start, from: null, seen: { [M.start]: true }, won: {} };
  return st;
}
// local stand-in for the engine need "a link may need a key item"
function open(st, a, b) { const L = M.links.find((l) => (l[0] === a && l[1] === b) || (l[0] === b && l[1] === a)); return !(L[2] && L[2].need) || st.items[L[2].need] > 0; }

test('ch5 ids: ch5/ids.js lists exactly what the ch5 files define; prefixes; no clash with main; all refs resolve', () => {
  const have = def5();
  for (const t of star.TABLES) assert.deepStrictEqual((have[t] || []).slice().sort(), (IDS5[t] || []).slice().sort(), t);
  for (const t of Object.keys(IDS5)) for (const id of IDS5[t]) {
    assert.match(id, /^[a-z0-9_]+$/);
    if (FROZEN[t]) assert.ok(FROZEN[t].includes(id), t + ' ' + id + ' is not a frozen REVIEW B id');
    else assert.ok(id.startsWith('c5_'), t + ' ' + id + ' needs the c5_ prefix');
    assert.ok(!(IDS[t] || []).includes(id), t + ' ' + id + ' is already on main');
  }
  assert.deepStrictEqual(RPG.checkIds(D, ids, star.TABLES), []);
  assert.deepStrictEqual(Check.reachable(D, 'c5_icevents'), []);
  assert.deepStrictEqual(Check.reachable(D, 'c5_brindle', 'towns'), []);
  for (const f of ['ch5/heroes.js', 'ch5/skills.js', 'ch5/jobs.js']) assert.ok(require('fs').statSync(path.join(dir, f)).size < 40000);
});

test('ch5 map: rules hold, main scenes in order on every path, every place reached by walking (Drill Cart gate)', () => {
  assert.deepStrictEqual(RPG.mapRules(D, M), []);
  assert.strictEqual(M.from, 'ch4');
  const paths = RPG.mapPaths(M);
  assert.ok(paths.length >= 6, 'paths ' + paths.length);
  for (const p of paths) assert.ok(['c5_p3', 'c5_p4', 'c5_p11', 'c5_p20'].every((q) => p.includes(q)) && p[p.length - 1] === M.boss);
  const st = game('w'), todo = [M.start], got = new Set([M.start]);
  while (todo.length) {
    const p = todo.pop(); st.map.at = p;
    const P = M.places[p];
    if (P.kind === 'scene') RPG.sceneEnd(D, st, P.scene);
    for (const q of RPG.nextPlaces(D, st)) if (!got.has(q) && open(st, p, q)) { got.add(q); st.map.seen[q] = true; todo.push(q); }
  }
  assert.deepStrictEqual([...got].sort(), Object.keys(M.places).sort());
  const shown = Object.keys(M.places).filter((p) => RPG.SHOWN[M.places[p].kind]);
  assert.deepStrictEqual(shown.sort(), ['c5_p23', 'c5_p4']);
  // every gate's key item comes from the main scene every path meets right before it
  for (const L of M.links.filter((l) => l[2])) {
    const from = M.places[L[0]];
    assert.ok(from.kind === 'scene' && D.scenes[from.scene].main && D.scenes[from.scene].gives.items.includes(L[2].need), 'gate ' + L);
  }
  for (const d of M.scenery.deco) { assert.ok(d[1] <= 0.15 || d[1] >= 0.85, 'deco at the edge ' + d); }
});

test('ch5 town: Brindle Base rooms joined by doors; shop, rest, Job Board; every person can be reached', () => {
  const T = D.towns.c5_brindle;
  assert.strictEqual(M.places.c5_p4.town, 'c5_brindle');
  const ppl = RPG.townPeople ? RPG.townPeople(D, 'c5_brindle') : Object.assign({}, ...T.rooms.map((R) => R.npcs));
  const does = Object.values(ppl).map((n) => n.does).filter(Boolean).sort();
  assert.deepStrictEqual(does, ['jobs', 'rest', 'shop']);
  T.rooms.forEach((R, ri) => {
    for (const row of R.tiles) assert.strictEqual(row.length, R.tiles[0].length, 'room ' + ri);
    for (const [id, n] of Object.entries(R.npcs)) { assert.strictEqual(R.tiles[n.at[1]][n.at[0]], '.', id); for (const l of n.lines || []) assert.ok(l.split(/\s+/).length <= 12, l); }
    for (const d of R.doors) { assert.strictEqual(R.tiles[d.at[1]][d.at[0]], 'D'); const back = T.rooms[d.to].doors.find((x) => x.to === ri); assert.ok(back, 'door back to ' + ri); }
  });
  assert.strictEqual(T.rooms[0].tiles[T.rooms[0].exit[1]][T.rooms[0].exit[0]], 'E');
  const jobs = Object.values(ppl).map((n) => n.job).filter(Boolean).sort();
  assert.deepStrictEqual(jobs, ['c5_choir', 'c5_hobriddle', 'c5_seedcount']);
});

test('ch5 quests: Seed Count, Frozen Choir and Hob\'s Quiz can each be finished, and each pays', () => {
  const pods = [];
  D.dungeons.c5_icevents.rooms.forEach((R, ri) => Object.entries(R.chests || {}).forEach(([k, c]) => c.items.forEach((it) => { if (it === 'c5_seedpod') pods.push([ri, k, c.at]); })));
  assert.strictEqual(pods.length, 5);
  const sw = D.dungeons.c5_icevents.rooms[2];
  assert.strictEqual(pods.filter((p) => p[0] === 2 && p[2][1] < 3).length, 2, 'two pods behind the gate');
  assert.ok(sw.sw && sw.tiles[3].includes('G'));
  for (const j of IDS5.jobs) {
    const J = D.jobs[j], st = game('j' + j);
    assert.ok(J.wait && J.after && J.thanks && J.reward.gold > 0 && J.reward.exp > 0 && J.reward.items.length, j + ' pays');
    RPG.jobTake(D, st, j);
    let ready;
    if (J.need.items) {   // stand-in for need.items: hold N of each item
      for (const p of pods) RPG.takeLoot(D, st, D.dungeons.c5_icevents.rooms[p[0]].chests[p[1]]);
      ready = Object.entries(J.need.items).every(([it, n]) => st.items[it] >= n);
    } else if (J.need.flags) {   // stand-in for need.flags: every flag set
      for (const f of J.need.flags) { const at = Object.keys(M.places).find((p) => M.places[p].flag === f); assert.ok(at && M.places[at].job === j, f); st.flags[f] = true; }
      ready = J.need.flags.every((f) => st.flags[f]);
    } else {
      const talk = JSON.stringify(D.towns.c5_brindle.rooms.map((R) => Object.values(R.npcs).map((n) => n.lines || [])));
      J.need.asks.forEach((q, i) => {
        if (i === 0) assert.strictEqual(RPG.jobAnswer(D, st, j, (q.right + 1) % 3), 'wrong');
        const word = q.opts[q.right].split(' ')[0].toLowerCase();
        assert.ok(talk.toLowerCase().includes(word), 'answer in town talk: ' + q.opts[q.right]);
      });
      J.need.asks.forEach((q) => RPG.jobAnswer(D, st, j, q.right));
      ready = RPG.jobState(D, st, j) === 'ready';
    }
    assert.ok(ready, j + ' ready');
    for (const it of J.reward.items) assert.ok(D.items[it] || D.gear[it]);
  }
  assert.deepStrictEqual(D.jobs.c5_seedcount.reward.book, ['greenshield']);
});

test('ch5 boss sheet: Frost Titan Lv 23, 9,500 HP in 4 parts, one core, weak point opens, big move, phases, combo, drop', () => {
  const B = D.bosses.c5_frosttitan, G = D.groups.c5_g_titan;
  assert.strictEqual(G.boss, 'c5_frosttitan');
  assert.strictEqual(B.lv, 23);
  const hp = G.foes.reduce((s, f) => s + D.foes[f].hp, 0);
  assert.strictEqual(hp, 9500);
  assert.deepStrictEqual(G.foes.filter((f) => D.foes[f].core), ['c5_titanbody']);
  for (const f of G.foes) { assert.ok(D.foes[f].part && D.foes[f].lv === 23 && D.foes[f].moves.length, f); }
  assert.deepStrictEqual(D.foes.c5_iceheart.opens, ['c5_fistl', 'c5_fistr']);
  assert.ok(B.big.name === 'Avalanche' && B.big.at === 6 && B.big.pct === 75 && B.big.warn);
  assert.deepStrictEqual(B.phases.map((p) => p.below), [60, 25]);
  assert.strictEqual(B.phases[0].status, 'chill');
  assert.ok(B.phases[1].big === B.big.name && B.phases[1].every === 3);
  assert.strictEqual(B.teach, 'starfall');
  assert.ok(D.scenes.c5_titan.gives.book.includes('starfall'));
  assert.deepStrictEqual(D.foes.c5_titanbody.drop, ['c5_sunstone']);
  assert.ok(D.foes.c5_titanbody.gold >= 2000 && D.gear.c5_sunstone.grade === 'e');
  assert.strictEqual(D.foes.c5_titanbody.el.frost, 0);
  assert.strictEqual(D.foes.c5_titanbody.el.spark, 2);
  const room = D.dungeons.c5_icevents.rooms.find((R) => R.boss);
  assert.ok(room.camp == null && D.dungeons.c5_icevents.rooms.some((R) => R.camp), 'a camp before the boss');
  assert.strictEqual(room.boss.after, 'c5_note');
  for (const f of IDS5.foes) for (const k of Object.keys(D.foes[f].el || {})) assert.ok(EL.includes(k), f + ' el ' + k);
  for (const f of IDS5.foes) assert.ok(D.foes[f].lv >= 17 && D.foes[f].lv <= 23, f);
});

test('ch5 story: short safe bubbles, actors on stage, Rook away, Joss in then out, first seed, Star Fall taught', () => {
  for (const id of IDS5.scenes) {
    const sc = D.scenes[id];
    for (const l of sc.lines) {
      assert.ok(l.text.split(/\s+/).length <= 12, id + ': ' + l.text);
      assert.ok(!BAD.test(l.text) && !UNSAFE.test(l.text), id + ': ' + l.text);
      assert.ok(l.who === 'say' || D.heroes[l.who] || D.people[l.who], id + ': who ' + l.who);
      if (l.who !== 'say') assert.ok(sc.actors[l.who], id + ': ' + l.who + ' on stage');
    }
    for (const C of sc.choice || []) assert.ok(C.label.split(/\s+/).length <= 8 && C.say.split(/\s+/).length <= 12, C.label);
  }
  const words = JSON.stringify([IDS5.foes.map((f) => D.foes[f].name), IDS5.gear.map((g) => D.gear[g].name), IDS5.items.map((i) => D.items[i]), IDS5.jobs.map((j) => D.jobs[j])]);
  assert.ok(!BAD.test(words) && !UNSAFE.test(words));
  assert.strictEqual(M.open, 'c5_door');
  assert.deepStrictEqual(D.scenes.c5_door.gives.away, ['rook']);
  assert.deepStrictEqual(D.scenes.c5_door.gives.guest, ['joss']);
  assert.deepStrictEqual(D.scenes.c5_note.gives.leave, ['joss']);
  assert.ok(D.scenes.c5_note.gives.items.includes('c5_firstseed') && D.scenes.c5_note.gives.flags.includes('ch5done'));
  const ev = IDS5.scenes.filter((s) => D.scenes[s].choice);
  for (const s of ev) assert.ok(D.scenes[s].choice.some((c) => !c.cost && !c.gives), s + ' has a free pick');
  assert.strictEqual(D.scenes.c5_garden.choice.filter((c) => c.gives).length, 1, 'one right answer');
  for (const id of IDS5.scenes) for (const f of (D.scenes[id].gives || {}).flags || []) assert.ok(f.startsWith('c5_') || f === 'ch5done', f);
});

test('ch5 party: Joss is a guest in no combo with fixed gear; band techs and Star Fall parts are learnable', () => {
  const J = D.heroes.joss;
  assert.ok(J.guest && J.join === 22);
  for (const c of Object.values(D.combos)) for (const p of c.parts) assert.ok(!J.learn.some((l) => D.techs[l[1]].base === p || l[1] === p), 'joss in ' + c.name);
  for (const s of Object.keys(J.gear)) assert.deepStrictEqual(D.gear[J.gear[s]].who, ['joss']);
  assert.ok(Object.values(J.grow).every((v) => v === 0));
  for (const [h, L] of Object.entries(C5.learnAdd)) for (const [lv, t] of L) { assert.ok(D.techs[t] && lv >= 19 && lv <= 24, h + ' ' + t); }
  const who = (t) => Object.keys(D.heroes).filter((h) => D.heroes[h].learn.some((l) => l[1] === t));
  assert.deepStrictEqual(D.combos.starfall.parts.map(who), [['kip'], ['lumo'], ['bex']]);
  for (const t of ['frost3', 'charge3', 'mendall2']) assert.ok(D.combos.starfall.parts.concat(D.combos.greenshield.parts).includes(D.techs[t].base));
  // band (REVIEW A11): shop weapons ATK 21-27, shop prices 800-1,800
  for (const s of IDS5.shops) for (const it of D.shops[s].stock) if (D.gear[it]) {
    const g = D.gear[it]; if (g.slot === 'weapon') assert.ok(g.atk >= 21 && g.atk <= 27, it);
    assert.ok(g.price >= 800 && g.price <= 1800, it);
  }
  // the secret: Comet Shot from the hidden Star Room behind a Frost III wall
  const R = D.dungeons.c5_icevents.rooms;
  assert.deepStrictEqual(R[1].walls[0].at, [1, 5]); assert.strictEqual(R[1].tiles[5][1], 'X'); assert.strictEqual(R[1].walls[0].needTech, 'frost3');
  assert.deepStrictEqual(R[5].chests.k7.learn, { kip: 'cometshot' });
});

test('ch5 EXP: entering at Lv 20, a player who wins each fight once and does the jobs meets the Titan at Lv 23 (EXP-CURVE)', () => {
  const groupExp = (g) => D.groups[g].foes.reduce((s, f) => s + (D.foes[f].exp != null ? D.foes[f].exp : RPG.foeExp(D, D.foes[f].lv)), 0);
  const map = Object.values(M.places).filter((P) => P.group).map((P) => groupExp(P.group));
  const dg = D.dungeons.c5_icevents.rooms.flatMap((R) => (R.foes || []).map((f) => groupExp(f.group)));
  const jobs = IDS5.jobs.map((j) => D.jobs[j].reward.exp);
  const sum = (a) => a.reduce((x, y) => x + y, 0), total = sum(map) + sum(dg) + sum(jobs);
  const st = game('x'); st.heroes.kip.lv = 20; st.heroes.kip.exp = 0;
  RPG.addExp(D, st, total);
  console.log('ch5 EXP: map fights ' + map.length + ' (' + sum(map) + '), walkers ' + dg.length + ' (' + sum(dg) + '), jobs ' + sum(jobs) + ', total ' + total + ': Lv 20 -> ' + st.heroes.kip.lv);
  assert.strictEqual(st.heroes.kip.lv, 23);
  const boss = RPG.foeExp(D, 23, true);
  assert.ok(boss > 12000, 'boss EXP ' + boss);
});
