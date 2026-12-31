// Pip Ember & Ribbon skeleton tests (games/rpg/scenario/ribbon): the id files merge (a twice-listed id fails), the join
// refuses a twice-defined id, the scenario check passes, chapters are found from chN/files.js with no edit to index.js,
// the frozen contract fields are set (CONTRACT.md), story words are short and kid-safe with no source-series names,
// and home is Cinder Vale everywhere (any "Ashen" fails).
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const RPG = require('../games/rpg/engine/rpg.js');
const S = require('../games/rpg/scenario/ribbon/index.js');
const ribbon = require('../games/rpg/scenario/ribbon/ribbon.js');
const Check = require('../tools/rpg-check.js');
const dir = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'ribbon');
const D = S.data;

// Names from the source series (Octopath Traveler I and II, Square Enix) and the old home name.
const BAD = /\b(octopath|square enix|orsterra|solistia|hikari|agnea|partitio|castti|temenos|thron[eé]|osvald|ochette|olberic|cyrus|tressa|ophilia|primrose|alfyn|therion|h'aanit|ku|sai|hornburg|bolderfall|cobbleston|ashen\w*)\b/i;
const UNSAFE = /\b(kill|killed|kills|dead|die|dies|died|blood|bloody|gun|guns|hate|stupid|murder)\b/i;

test('scenario: id manifest, refs, map rules and reach are fine (tools/rpg-check.js ribbon)', () => {
  assert.deepStrictEqual(Check.check('ribbon'), []);
  assert.deepStrictEqual(RPG.checkIds(D, S.ids, ribbon.TABLES), []);
  assert.strictEqual(S.id, 'pipribbon');
  assert.strictEqual(S.save, 'og.pipribbon.v1');
  assert.strictEqual(S.name, 'Pip Ember & Ribbon');
});

test('ids: every chapter id file merges; a twice-listed id or unknown table fails; ids are lower case', () => {
  const files = S.IDS.map((f) => require(path.join(dir, f)));
  assert.throws(() => ribbon.mergeIds(files.concat([{ file: 'x.js', ids: { heroes: ['soren'] } }])), /heroes 'soren' is already listed in ids\.js/);
  assert.throws(() => ribbon.mergeIds([{ file: 'x.js', ids: { places: ['p0'] } }]), /unknown id table places/);
  for (const [t, list] of Object.entries(S.ids)) for (const id of list) assert.match(id, /^[a-z0-9_]+$/, t + ' ' + id);
  // shared ids (ids.js) are bare; chapter ids carry cN_ except maps (chN)
  for (const f of S.IDS.slice(1)) {
    const n = /^ch(\d)\//.exec(f)[1], T = require(path.join(dir, f)).ids;
    for (const [t, list] of Object.entries(T)) for (const id of list) {
      if (t === 'maps') assert.strictEqual(id, 'ch' + n);
      else if (['heroes', 'techs', 'status'].includes(t)) assert.ok(!/^c\d_/.test(id), t + ' ' + id + ': shared tables use bare ids');
      else assert.ok(id.startsWith('c' + n + '_'), f + ': ' + t + ' ' + id + ' needs the c' + n + '_ prefix');
    }
  }
});

test('join: a twice-defined id is refused; an unknown table is refused', () => {
  const parts = S.FILES.map((f) => JSON.parse(JSON.stringify(require(path.join(dir, f)))));
  const sk = parts.find((p) => p.file === 'skills.js');
  sk.techs.gust2 = sk.techs.gust;
  assert.throws(() => ribbon.build(parts, S.ids), /techs 'gust2' is defined but not in ids\.js/);
  delete sk.techs.gust2;
  assert.throws(() => ribbon.join(parts.concat([{ file: 'dup.js', items: { salve: {} } }])), /dup\.js: items 'salve' is already in items\.js/);
  assert.throws(() => ribbon.join([{ file: 'odd.js', places: {} }]), /unknown table places/);
});

test('chapters: index.js finds each chN/files.js on its own, in order, with IDS, FILES, ART and CUTS', () => {
  const have = fs.readdirSync(dir).filter((f) => /^ch\d$/.test(f) && fs.existsSync(path.join(dir, f, 'files.js'))).sort();
  assert.ok(have.includes('ch1'));
  assert.deepStrictEqual(S.IDS, ['ids.js'].concat(have.map((c) => c + '/ids.js')));
  for (const c of have) {
    const C = require(path.join(dir, c, 'files.js'));
    assert.strictEqual(C.IDS, c + '/ids.js');
    for (const f of C.FILES.concat(C.ART || [], C.CUTS || [])) assert.ok(fs.existsSync(path.join(dir, f)), f);
  }
  for (const f of S.ART.concat(S.CUTS)) assert.ok(fs.existsSync(path.join(dir, f)), f);
});

test('contract: rules, heroes, Surge, town-move owners and ranks, kinds on techs and weapons (CONTRACT.md)', () => {
  const R = D.rules;
  assert.ok(R.knots === true && R.steps === true && !R.combos);
  assert.deepStrictEqual(R.undone, { rounds: 2, mult: 2 });
  assert.deepStrictEqual(R.step, { start: 1, gain: 1, max: 5, spend: 3, power: [1.5, 2, 2.5] });
  assert.deepStrictEqual(R.moves, { read: 'soren', challenge: 'soren', charm: 'lila', show: 'lila' });
  assert.strictEqual(R.extraSlot, 1);
  assert.deepStrictEqual(Object.keys(D.heroes).filter((h) => !D.heroes[h].guest).sort(), ['bram', 'dob', 'lila', 'soren']);
  assert.deepStrictEqual(D.heroes.soren.surge, { hpPct: 10, bar: 5, rounds: 2, mult: 1.5, cut: 2 });
  assert.deepStrictEqual([D.heroes.lila.join, D.heroes.dob.join, D.heroes.bram.join], [1, 6, 11]);
  for (const [h, moves] of [['soren', ['read', 'challenge']], ['lila', ['charm', 'show']]]) {
    assert.deepStrictEqual(Object.keys(D.heroes[h].moves).sort(), moves.slice().sort());
    for (const m of moves) for (const [lv, rank] of D.heroes[h].moves[m]) assert.ok(lv >= 1 && lv <= 30 && rank >= 1 && rank <= 5);
  }
  const KINDS = ['sword', 'fan', 'shield', 'drum'], ELS = ['ember', 'gale', 'frost'];
  for (const [id, T] of Object.entries(D.techs)) {
    if (T.arm) assert.ok(KINDS.includes(T.arm), id + ' arm');
    if (T.el) assert.ok(ELS.includes(T.el), id + ' el');
    if (T.hits && T.kind === 'skill' && !T.pass) assert.ok(T.arm, id + ': a hitting skill names its arm');
  }
  for (const [id, G] of Object.entries(D.gear)) if (G.slot === 'weapon') assert.ok(KINDS.includes(G.arm), id + ': a weapon names its arm');
  for (const [id, F] of Object.entries(D.foes)) {
    assert.ok(F.knots >= 2 && F.knots <= 10, id + ' knots ' + F.knots);
    assert.ok(F.weak.length >= 1 && F.weak.every((k) => KINDS.includes(k) || ELS.includes(k)), id + ' weak');
  }
  assert.ok(D.techs.passbeat.pass && D.techs.calmstep.calm && D.techs.holdfast.calm);
});

test('story words: under 12 words a bubble, kid-safe, no source-series names, never "Ashen" (home is Cinder Vale)', () => {
  for (const [id, sc] of Object.entries(D.scenes)) {
    for (const L of sc.lines) {
      assert.ok(L.text.split(/\s+/).length <= 12, id + ': ' + L.text);
      assert.ok(!BAD.test(L.text) && !UNSAFE.test(L.text), id + ': ' + L.text);
    }
    for (const c of sc.choice || []) assert.ok(!BAD.test(c.say || '') && !UNSAFE.test(c.say || ''), id + ' choice');
  }
  for (const T of Object.values(D.towns)) for (const R of T.rooms) for (const [n, P] of Object.entries(R.npcs)) {
    for (const l of P.lines || []) assert.ok(l.split(/\s+/).length <= 12 && !BAD.test(l) && !UNSAFE.test(l), n + ': ' + l);
  }
  const words = JSON.stringify([D.text, D.jobs, D.people, D.heroes, D.techs, D.items, D.gear, D.foes, D.bosses, D.maps, D.dungeons, D.towns, D.status]);
  assert.ok(!BAD.test(words) && !UNSAFE.test(words));
  // every file of the scenario, data and art and cuts, never says Ashen
  const all = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else all.push(p); } })(dir);
  for (const p of all) assert.ok(!/ashen/i.test(fs.readFileSync(p, 'utf8')), path.relative(dir, p) + ' says Ashen');
  assert.ok(/Cinder Vale/.test(JSON.stringify(D.scenes)) && /Cinder Vale/.test(D.text.blurb));
});

test('old names: no scenario file or ribbon test says Grell, Hollow Stag or Siege Tortoise (renamed; ids stay frozen)', () => {
  // Grell is a D&D monster: Hunter Thorne. Hollow Stag: Lantern Stag. Siege Tortoise: War Tortoise. Ids such as
  // c3_grell, c4_hollowstag and c6_tortoise are frozen (CONTRACT.md) and do not match: "_" and a digit join the word.
  const OLD = /\bgrell\b|hollow\s+stag|siege\s+tortoise/i;
  const all = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else all.push(p); } })(dir);
  const tdir = path.join(__dirname);
  for (const f of fs.readdirSync(tdir)) if (/^logic-rpg-ribbon-.*\.test\.js$/.test(f) && f !== path.basename(__filename)) all.push(path.join(tdir, f));
  for (const p of all) { const m = OLD.exec(fs.readFileSync(p, 'utf8')); assert.ok(!m, path.basename(p) + ' says ' + (m && m[0])); }
  assert.strictEqual(D.bosses.c3_grell.name, 'Hunter Thorne');
  assert.strictEqual(D.bosses.c4_hollowstag.name, 'Lantern Stag');
  assert.strictEqual(D.bosses.c6_tortoise.name, 'War Tortoise');
});

test('chapters chain ch1 -> ch7: start party and level (CONTRACT.md 6-7), from, joins, aways, end flag in the boss after-scene', () => {
  const PARTY = [null, [['soren'], 1], [['lila'], 1], [['soren', 'lila'], 6], [['soren'], 11], [['lila', 'dob'], 11],
    [['soren', 'lila', 'dob', 'bram'], 16], [['soren', 'lila', 'dob', 'bram'], 21]];
  const JOIN = { 3: ['dob'], 4: ['bram'] }, AWAY = { 3: ['soren'] };
  const sceneIds = (n) => Object.keys(D.scenes).filter((s) => s.startsWith('c' + n + '_'));
  for (let n = 1; n <= 7; n++) {
    const M = D.maps['ch' + n];
    assert.strictEqual(M.chapter, n);
    assert.strictEqual(M.from, n === 1 ? undefined : 'ch' + (n - 1), 'ch' + n + ' from');
    assert.deepStrictEqual([M.party.only, M.party.lv], PARTY[n], 'ch' + n + ' party');
    const room = D.dungeons[M.places[M.boss].dungeon].rooms.find((R) => R.boss);
    const after = D.scenes[room.boss.after];
    assert.ok(((after.gives || {}).flags || []).includes('c' + n + 'done'), 'ch' + n + ' end flag in ' + room.boss.after);
    const setters = Object.keys(D.scenes).filter((s) => ((D.scenes[s].gives || {}).flags || []).includes('c' + n + 'done'));
    assert.deepStrictEqual(setters, [room.boss.after], 'c' + n + 'done set once');
    const joins = sceneIds(n).flatMap((s) => (D.scenes[s].gives || {}).join || []);
    const aways = sceneIds(n).flatMap((s) => (D.scenes[s].gives || {}).away || []);
    assert.deepStrictEqual(joins, JOIN[n] || [], 'ch' + n + ' joins');
    assert.deepStrictEqual(aways, AWAY[n] || [], 'ch' + n + ' aways');
    for (const h of joins) assert.strictEqual(D.heroes[h].join, PARTY[n][1], h + ' join level');
    if (n < 7) assert.ok(/Next: /.test(M.end.text) && !/more chapters/i.test(M.end.text), 'ch' + n + ' end text points on');
  }
  assert.ok(D.maps.ch7.ending && D.maps.ch7.end.credits.length);
  assert.strictEqual(D.scenes.c5_intro.gives.gold, 1500);
});

test('people names: two people in different chapters never share a given name (the data lines were written apart)', () => {
  const TITLE = ['The', 'Old', 'Nana', 'Madame', 'Harbor', 'Lord', 'Captain', 'Corporal', 'General', 'Queen', 'Job', 'Board'];
  const seen = {};
  for (const [id, P] of Object.entries(D.people)) for (const w of P.name.match(/\b[A-Z][a-z]+\b/g) || []) {
    if (TITLE.includes(w)) continue;
    assert.ok(!seen[w], w + ': ' + seen[w] + ' and ' + id);
    seen[w] = id;
  }
});

test('code size: every scenario code file is under 40 KB', () => {
  const all = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (fs.statSync(p).isDirectory()) walk(p); else all.push(p); } })(dir);
  for (const p of all) assert.ok(fs.statSync(p).size < 40 * 1024, path.relative(dir, p) + ' ' + fs.statSync(p).size);
});
