// Pip Climb rules and the shared run-code file (js/run.js). Run: node --test tests/logic-dice.test.js
const test = require('node:test');
const assert = require('node:assert');
const Run = require('../js/run.js');
const D = require('../games/dice/dice.js');
const { sim, bot } = require('../tools/dice-sim.js');

const clone = (o) => JSON.parse(JSON.stringify(o));
// v1.40.0: every floor has its own map shape (D.floorShape). A room that links into room n on s's floor,
// s's boss room, a map's middle rooms (rows 1-3), and its rooms in rows 2-3 (where the elite goes).
const parentOf = (s, n) => D.prev(D.mapOf(s), n)[0];
// v1.47.0: run fn with the boss door open (the 6-row map's door asks 3 / 4 / 4).
const doorOpen = (fn) => { const G = D.GATE; D.GATE = [0, 0, 0]; try { return fn(); } finally { D.GATE = G; } };
const bossOf = (s) => D.mapOf(s).boss;
const midOf = (m) => m.rows[1].concat(m.rows[2], m.rows[3], m.rows[4]);   // v1.47.0: 4 middle rows
const upperOf = (m) => m.rows[2].concat(m.rows[3], m.rows[4]);
// Bot runs on six codes (levels 0, 3, 5, Zen) under the v1.19.2 rules (the boss door moves the bot's
// path; v1.19.0/1 were R-12345 [false, 3, 1710, 32], R-261204 [true, 3, 2550, 50], RZ-48213 [true, 3, 0, 36]).
// A change here means a rules change: what codes make is pinned by FINGERPRINT below.
// v1.25.0 (locked weapon + boss upgrades, camps skip the weapon, level 3: 4 dice and 2 picks). v1.24.0 was
// [['R-12345', false, 2, 1130, 18], ['R-48213', false, 3, 1730, 28], ['R-261204', true, 3, 2560, 54], ['R3-48213', false, 1, 736, 13], ['R5-12345', false, 1, 200, 6], ['RZ-48213', true, 3, 0, 37]].
// v1.31.0: guard, traits, Herbs, camp heal 35% and gold 8 / 20 changed these runs (pre-alpha).
// v1.33.0: weapon-, Small Die rewards, the dice artifacts and the new cards changed these runs (pre-alpha).
// v1.36.0: the near-twin card changes (issue #4) changed R-48213 (was [true, 3, 2370, 35]) and RZ-48213 (was 35 turns).
// v1.64.0: the 6-row maps, event rooms and the +1 max health a win move every pin below on purpose (pre-alpha).
// v1.91.1 Swift (issue #16: half dice on turn 1, no opening move) moved R3-48213 (was 16 turns) and R5-12345 (was 45 turns).
// v1.92.0 foe Weak 30% a hit moved R-48213 (was [false, 3, 2200, 37]), R3-48213 (15 turns), RZ-48213 (38 turns).
// v1.132.0 weapon pass (Sword tree and paths) moved R-12345 (was ['R-12345', true, 3, 1980, 59]).
const PINNED = [['R-12345', true, 3, 2790, 62], ['R-48213', true, 3, 2580, 35], ['R-261204', true, 3, 2420, 37], ['R3-48213', false, 2, 2220, 28], ['R5-12345', false, 2, 3140, 65], ['RZ-48213', true, 3, 0, 35]];   // v1.173.0 map 4 (was [['R-12345', true, 3, 2000, 64], ['R-48213', true, 3, 2560, 42], ['R-261204', true, 3, 2630, 56], ['R3-48213', false, 1, 1260, 17], ['R5-12345', false, 1, 1020, 32], ['RZ-48213', true, 3, 0, 42]])   // v1.161.0 item balance (was [['R-12345', false, 3, 1650, 58], ['R-48213', true, 3, 2590, 41], ['R-261204', true, 3, 2600, 56], ['R3-48213', false, 1, 1260, 17], ['R5-12345', false, 1, 1640, 39], ['RZ-48213', true, 3, 0, 41]])   // v1.93.0 new bosses and traits (R5 was 47 turns)   // v1.89.0 levels 0-3: level 3 has the old 4 and 5 (R3 was [false, 3, 3200, 67]; R5 now plays level 3, the same run)   // v1.86.0: XP steps, no boss door, the bot's XP routes (was [['R-12345', false, 3, 2010, 74], ['R-48213', false, 3, 2380, 43], ['R-261204', true, 3, 2930, 70], ['R3-48213', false, 2, 1840, 33], ['R5-12345', false, 1, 1320, 45], ['RZ-48213', true, 3, 0, 45]])   // v1.78.0: foe dice and new foes at level 2+ (levels 0-1 and Zen as before) (v1.56.0: R3 [false, 3, 3680, 59], R5 [false, 1, 1320, 38])   // v1.56.0: weapon paths (the floor 2 boss's + is a path; pre-alpha) (v1.40.0: [['R-12345', true, 3, 2610, 75], ['R-48213', true, 3, 2340, 44], ['R-261204', false, 3, 2090, 55], ['R3-48213', false, 3, 2960, 46], ['R5-12345', false, 2, 2760, 44], ['RZ-48213', true, 3, 0, 44]])   // v1.40.0: branching floor maps (pre-alpha: codes make other maps); v1.39.0 was [['R-12345', false, 3, 1790, 50], ['R-48213', true, 3, 2310, 37], ['R-261204', false, 3, 1830, 51], ['R3-48213', false, 1, 736, 12], ['R5-12345', false, 2, 2820, 43], ['RZ-48213', true, 3, 0, 37]].   // v1.39.0: Torch 5-6 burn 3, Spare Die min 3, 5 gold a skip (v1.35.0: [['R-12345', false, 3, 1750, 54], ['R-48213', false, 3, 1970, 39], ['R-261204', false, 3, 1790, 53], ['R3-48213', false, 1, 736, 13], ['R5-12345', false, 2, 1820, 33], ['RZ-48213', true, 3, 0, 40]])
// What 300 codes make (maps at levels 0 and 4, chest and camp offers, the first reward), hashed.
// The same number as v1.19.1 (b5552d1): v1.19.2 changed no code.
// v1.25.0: 2353513931. Only camp offers changed (the locked weapon is skipped in the draw: see the
// v1.25.0 camp test); without camps it is still the v1.24.0 number, FINGERPRINT_NO_CAMP.
// v1.25.0: R3D- offers (level 3: 2 picks); camps changed by the locked weapon: [camps, changed, of them to Train].
const R3D_V125 = 2485473957,   // v1.173.0 map 4 (was 2391474329)   // v1.89.0: level 3 has the old 4 and 5 (2 elites, no re-roll pick; was 3017416206)   // v1.78.0: new foes at level 3 (was 2051286965)
  CAMP_CHANGES = [3942, 2408, 0];   // v1.173.0 map 4 (was [3384, 2098, 0])   // v1.43.0: Trap has no + (a quest item; was 1527). v1.40.0: branching floor maps (pre-alpha: codes make other maps) (v1.39.0: 3577654349, [2661, 1511, 0]).   // v1.39.0: + the Torch draws (no + now; was 1205). v1.35.0 R3D (Herbs+); v1.25.0-v1.34.0 2876474766
// v1.31.0: guard, traits and gold changed what codes make (v1.19.1-v1.30: 2353513931, no camps 4259850370).
// v1.33.0: offers changed (Small Die, new cards in the pools); v1.31.0-v1.32.1 were 4100265413 / 3089233482.
const FINGERPRINT = 4186986907,   // v1.173.0 map 4 (was 1389957735)   // v1.93.0 new bosses in level 4 (= 3) maps (was 3553914223)   // v1.78.0: level 4 maps get new foes (was 988536843)
  FINGERPRINT_NO_CAMP = 1692310523;   // v1.173.0 map 4 (was 1488968267)   // v1.93.0 (was 1097398691)   // v1.78.0 (was 2313436967)   // v1.40.0: branching floor maps (pre-alpha: codes make other maps) (v1.39.0: 521981578 / 1336255142).   // v1.39.0: camps never offer the Torch (a quest item, no +; was 3541610711). v1.35.0: the Herbs draw is Herbs+ (v1.33.0: 1192163380 / 3652671261)
function fingerprint(noCamp) {
  const G = D.GATE; D.GATE = [0, 0, 0];
  let h = 2166136261;
  const eat = (o) => { const t = JSON.stringify(o); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  try {
    for (let i = 0; i < 300; i++) {
      const code = 'R-' + String(i * 37).padStart(5, '0'), seed = D.parseCode(code).seed;
      for (let f = 1; f <= 3; f++) {
        eat(D.floorMap(seed, f, 0)); eat(D.floorMap(seed, f, 4));
        const m = D.floorMap(seed, f, 0);
        for (let n = 1; n < m.boss; n++) {
          if (m.types[n] !== 'chest' && m.types[n] !== 'rest') continue;
          if (noCamp && m.types[n] === 'rest') continue;
          const s = D.newRun(code);
          s.floor = f; s.path = [[], [], []]; s.cleared = [[], [], []]; s.keys = 1; s.gold = 20;
          s.at = parentOf(s, n);
          D.enter(s, n);
          eat(s.offer.filter((o) => o.t !== 'train'));
        }
      }
      const s = plain(D.newRun(code)); D.enter(s, 0); s.fight.hp = 1;   // v1.33.0: the plain Sword (Sword- deals a 1 as 0)
      D.place(s, 0, s.gear.findIndex((g) => g.id === 'sword'));
      const w = Object.assign({}, s.won); delete w.xp;   // v1.86.0: s.won.xp is new; the rest must stay as it was
      eat(s.offer); eat(w);
    }
  } finally { D.GATE = G; }
  return h;
}
function memStore(init) {
  const m = Object.assign({}, init || {});
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m };
}
// A fight in a fresh run on this code: enter the start room.
// v1.33.0: the rule tests before v1.33.0 use the plain weapon (plain() drops the weapon's '-'); the v1.33.0 tests check the '-'.
const plain = (s) => { if (s && s.gear && s.gear[0]) delete s.gear[0].dn; return s; };
// v1.47.0: leave an event room with its first open line that is not a fight (a card step: its first card).
const evOut = (s) => { for (let g = 0; g < 5 && s.phase === 'event'; g++) D.eventPick(s, D.eventLines(s).findIndex((l) => !l.why && l.say !== 'Fight the guard')); return s; };
// v1.173.0: v 3 plays the run on map 3 (as a save from before map 4 does), for the tests that pin a map-3 room.
function fightOn(code, dice, v) {
  const s = plain(D.newRun(code));
  if (dice) s.dice = dice;
  if (v) s.mapV = v;
  D.enter(s, 0);
  return s;
}
const gi = (s, id) => s.gear.findIndex((g) => g.id === id);
const di = (s, v) => s.fight.dice.findIndex((x) => x.on < 0 && x.v === v);

test('run.js: codes for any letter, daily yymmdd, bad codes refused', () => {
  assert.deepEqual(Run.parseCode('R', 'r-48213'), { code: 'R-48213', seed: 48213, daily: false });
  assert.deepEqual(Run.parseCode('R', ' 48213 '), { code: 'R-48213', seed: 48213, daily: false });
  assert.deepEqual(Run.parseCode('P', 'P-261204'), { code: 'P-261204', seed: 261204, daily: true });
  for (const bad of ['', 'R-1234', 'R-1234567', 'X-48213', 'R-261304', 'R-261200', 'R-48a13']) assert.equal(Run.parseCode('R', bad), null, bad);
  assert.equal(Run.dailyCode('R', new Date(2026, 11, 4)), 'R-261204');
  assert.equal(Run.dailyCode('P', new Date(2027, 0, 9)), 'P-270109');
  assert.match(Run.randomCode('R', () => 0.000123), /^R-00012$/);
  assert.equal(Run.codeDate('R-261204').getDate(), 4);
  assert.equal(Run.codeDate('R-48213'), null);
  assert.equal(Run.dayLabel(new Date(2026, 11, 4)), 'Fri 4 Dec');
  assert.equal(Run.mmss(21 * 60000 + 14000), '21:14');
  assert.equal(Run.num(1840), '1,840');
  // mix() and stream() are pinned: every shared code depends on them.
  assert.equal(Run.mix(1, 2, 3), 2901138804);
  assert.equal(Math.round(Run.stream(42)() * 1e9), 601103752);
});

test('run.js: share text, paste back, the On this code table', () => {
  const text = Run.shareText({ title: 'Tile Crawler', code: 'P-261204', daily: true, won: false, reached: 4, unit: 'floor', score: 1610, timeMs: 18 * 60000 + 2000, lines: ['x'] });
  assert.equal(text, 'Tile Crawler \u00b7 Daily Fri 4 Dec\nCode P-261204\nLost on floor 4 \u00b7 1,610 points \u00b7 18:02\nx');
  assert.deepEqual(Run.parseResult(text, 'P'), { code: 'P-261204', won: false, reached: 4, score: 1610, time: '18:02' });
  assert.equal(Run.parseResult(text, 'R'), null, 'another game\u2019s letter is not read');
  assert.equal(Run.parseResult('hello', 'P'), null);
  const st = memStore();
  globalThis.localStorage = st;
  try {
    assert.ok(Run.addResult('tile', 'P-261204', { who: 'You', won: true, reached: 8, score: 900, time: '9:00' }));
    assert.ok(!Run.addResult('tile', 'P-261204', { who: 'You', won: true, reached: 8, score: 900, time: '9:00' }), 'the same row once');
    Run.addResult('tile', 'P-261204', { who: 'Pasted 1', won: false, reached: 5, score: 2000, time: '7:00' });
    assert.ok(Run.hasResult('tile', 'P-261204', { who: 'Pasted 2', won: false, reached: 5, score: 2000, time: '7:00' }), 'a pasted text is found under any name');
    assert.ok(!Run.hasResult('tile', 'P-261204', { who: 'x', won: true, reached: 8, score: 900, time: '9:00' }), 'your own row is not a pasted one');
    assert.deepEqual(Run.sortRows(Run.results('tile', 'P-261204')).map((r) => r.who), ['You', 'Pasted 1'], 'a win before a loss');
    assert.deepEqual(Run.results('tile', 'P-00001'), []);
    assert.ok(st.m['og.tile.results.v1']);
    st.m['og.tile.results.v1'] = '[1]';
    assert.deepEqual(Run.results('tile', 'P-261204'), [], 'bad data reads as empty');
  } finally { delete globalThis.localStorage; }
});

test('codes: Pip Climb uses R-, daily R-yymmdd', () => {
  assert.equal(D.parseCode('48213').code, 'R-48213');
  assert.equal(D.parseCode('P-48213'), null);
  assert.equal(D.dailyCode(new Date(2026, 11, 4)), 'R-261204');
  assert.equal(D.newRun('nope'), null);
  const s = D.newRun('R-261204');
  assert.ok(s.daily && s.seed === 261204 && s.hp === 24 && s.dice === 4);
  assert.deepEqual([s.gold, s.keys, s.rerolls, s.level, s.arts.length], [0, 0, 2, 0, 0], 'Normal: 2 re-rolls a fight');
  assert.deepEqual(s.gear.map((g) => g.id), ['sword', 'shield', 'cleaver', 'torch']);
});

test('content: 16 gear cards with upgrades, 4 foes a floor + 3 bosses', () => {
  const ids = D.START_GEAR.concat(D.POOL);
  assert.equal(new Set(ids).size, 22);   // v1.33.0: + 6 (two-dice and split cards)
  for (const id of ids) {
    const c = D.card({ id }), u = D.card({ id, up: true });
    assert.ok(c.name && c.icon && D.cardText({ id }).length, id);
    if (D.CARDS[id].quest) { assert.equal(u.name, c.name, id + ': a quest item has no + (v1.39.0)'); continue; }
    assert.notEqual(JSON.stringify(c) === JSON.stringify(Object.assign({}, u, { up: false, name: c.name })), true, id + ': the upgrade changes something');
  }
  assert.deepEqual(D.FLOOR_FOES.map((f) => f.length), [4, 4, 4]);
  for (const id of D.FLOOR_FOES.flat().concat(D.BOSSES)) assert.ok(D.FOES[id].hp > 0 && D.FOES[id].moves.length >= 3, id);
  assert.ok(D.BOSSES.every((b) => D.FOES[b].boss));
  assert.equal(D.needText([1, 6]), 'any');
  assert.equal(D.needText([1, 3]), '1\u20133');
  assert.equal(D.needText([2, 6]), '2+');
  assert.equal(D.needText([6, 6]), '6');
});

test('maps: same code same map; every floor has the shape and room rules', () => {
  let differ = 0;
  for (let seed = 0; seed < 200; seed++) {
    for (let f = 1; f <= 3; f++) {
      const m = D.floorMap(seed, f);
      assert.deepEqual(m, D.floorMap(seed, f));
      assert.equal(m.types[0], 'fight');
      assert.equal(m.types[m.boss], 'boss');
      assert.equal(m.foes[m.boss], D.BOSSES[f - 1]);
      m.types.forEach((t, n) => {
        if (t === 'fight' || t === 'elite') assert.ok(D.FLOOR_FOES[f - 1].includes(m.foes[n]));
        else if (t !== 'boss') assert.equal(m.foes[n], null);
      });
    }
    if (JSON.stringify(D.floorMap(seed, 1)) !== JSON.stringify(D.floorMap(seed + 1, 1))) differ++;
  }
  assert.ok(differ > 150, 'codes give different maps: ' + differ);
  // Pinned (v1.47.0, 6 rows): R-48213 floor 1 (rows 3-2-3-3) and its first rolls. v1.40.0 had 5 rows (3-2-3).
  const m = D.floorMap(48213, 1, 0, false, 3);   // v1.173.0: map 3's pin (map 4: logic-mapforks)
  assert.deepEqual(m.rows, [[0], [1, 2, 3], [4, 5], [6, 7, 8], [9, 10, 11], [12]]);
  assert.deepEqual(m.edges, [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [3, 5], [4, 6], [4, 7], [5, 7], [5, 8], [6, 9], [7, 10], [8, 10], [8, 11], [9, 12], [10, 12], [11, 12]]);
  assert.deepEqual(m.types, ['fight', 'chest', 'chest', 'fight', 'fight', 'event', 'fight', 'fight', 'fight', 'rest', 'elite', 'rest', 'boss']);
  assert.deepEqual(m.foes, ['slime', null, null, 'goblin', 'bat', null, 'rat', 'slime', 'goblin', null, 'bat', null, 'toad']);
  assert.deepEqual(m.keys.map(Number), [0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 0, 0]);
  assert.deepEqual(m.events, { 5: 'mush' });   // v1.64.0: 10 events (Cold Forge in the order)
  assert.deepEqual(fightOn('R-48213').fight.dice.map((x) => x.v), [4, 1, 6, 3]);
});

// v1.40.0: branching maps. 3000 seeds x 3 floors x levels 0 and 4: the shape rules, the room rules, seeded.
test('v1.47.0 maps (map 3, kept for its saves; map 4: logic-mapforks): shapes from the seed (6 rows, links never cross, no split lanes), room rules, events, 3000 seeds', () => {
  // The link tables: every legal set between two middle rows. v1.47.0: 4 middle rows, 3 link steps:
  // 2844 shapes, 2576 with one lane (v1.40.0, 3 middle rows: 243 and 185).
  assert.deepEqual([D.LINKS[22].length, D.LINKS[23].length, D.LINKS[32].length, D.LINKS[33].length], [3, 3, 5, 10]);
  let total = 0, one = 0;
  for (const a of [2, 3]) for (const b of [2, 3]) for (const c of [2, 3]) for (const d of [2, 3]) D.LINKS[a * 10 + b].forEach((x) => D.LINKS[b * 10 + c].forEach((y) => D.LINKS[c * 10 + d].forEach((z) => {
    total++;
    let id = 0; const rows = [1, a, b, c, d, 1].map((k) => Array.from({ length: k }, () => id++));
    const e = rows[1].map((n) => [0, n]).concat(x.map((l) => [rows[1][l[0]], rows[2][l[1]]]), y.map((l) => [rows[2][l[0]], rows[3][l[1]]]), z.map((l) => [rows[3][l[0]], rows[4][l[1]]]), rows[4].map((n) => [n, rows[5][0]]));
    if (D.oneLane(rows, e)) one++;
  })));
  assert.deepEqual([total, one], [2844, 2576]);
  const shapes = new Set(), sizes = {}, evN = [{}, {}, {}], evSeen = {}, jit = new Set();
  const routes = (m, n) => (n === m.boss ? [[n]] : D.next(m, n).flatMap((x) => routes(m, x).map((p) => [n].concat(p))));
  for (let seed = 0; seed < 3000; seed++) for (let f = 1; f <= 3; f++) {
    const m = D.floorMap(seed, f, 0, false, 3), m4 = D.floorMap(seed, f, 4, false, 3), key = `seed ${seed} floor ${f}`;
    assert.deepEqual(D.floorMap(seed, f, 0, false, 3), m, key + ': stable');
    assert.deepEqual([m4.rows, m4.edges, m4.pos], [m.rows, m.edges, m.pos], key + ': the level never moves the shape');
    shapes.add(JSON.stringify([m.rows, m.edges]));
    // 6 rows: 1, 2-3, 2-3, 2-3, 2-3, 1; ids row by row; the boss last.
    assert.equal(m.rows.length, 6);
    assert.deepEqual([m.rows[0].length, m.rows[5].length], [1, 1]);
    for (let r = 1; r <= 4; r++) assert.ok(m.rows[r].length === 2 || m.rows[r].length === 3, key);
    assert.deepEqual([].concat(...m.rows), Array.from({ length: m.boss + 1 }, (_, i) => i));
    assert.equal(m.types.length, m.boss + 1); assert.equal(m.pos.length, m.boss + 1);
    const sz = m.rows.map((r) => r.length).join(''); sizes[sz] = (sizes[sz] || 0) + 1;
    const rowOf = (n) => m.rows.findIndex((r) => r.includes(n)), idx = (n) => m.rows[rowOf(n)].indexOf(n);
    // Links: one row up; start to all of row 1, all of row 4 to the boss; between middle rows 1-2 out,
    // straight ahead or one step to the side (by place), never crossing; every room has a way in.
    m.edges.forEach(([a, b]) => assert.equal(rowOf(b), rowOf(a) + 1, key + ' link ' + a + '-' + b));
    assert.deepEqual(D.next(m, 0), m.rows[1]);
    m.rows[4].forEach((n) => assert.deepEqual(D.next(m, n), [m.boss]));
    for (let r = 1; r <= 3; r++) m.rows[r].forEach((n) => {
      const out = D.next(m, n);
      assert.ok(out.length >= 1 && out.length <= 2, key + ' room ' + n + ' links to ' + out.length);
      const c = (x) => idx(x) - (m.rows[rowOf(x)].length - 1) / 2;   // place in the row, centred
      out.forEach((x) => assert.ok(Math.abs(c(x) - c(n)) <= 1.5, key + ': ' + n + '-' + x + ' straight or one step'));
    });
    for (let i = 1; i <= m.boss; i++) assert.ok(D.prev(m, i).length >= 1, key + ' room ' + i + ' has a way in');
    m.edges.forEach(([a, b]) => m.edges.forEach(([c, d]) => {
      if (rowOf(a) === rowOf(c)) assert.ok(!(idx(a) < idx(c) && idx(b) > idx(d)), key + ': links ' + a + '-' + b + ' and ' + c + '-' + d + ' cross');
    }));
    assert.ok(D.oneLane(m.rows, m.edges), key + ': two lanes that never meet');
    // Every room is on a way from the start to the boss; every way is 6 rooms.
    const all = routes(m, 0);
    assert.ok(all.every((p) => p.length === 6), key);
    for (let i = 0; i <= m.boss; i++) assert.ok(all.some((p) => p.includes(i)), key + ' room ' + i + ' reachable');
    // Drawn: rows centred on a grid, each room a seeded -5..5 off its place on x and y (v1.47.0, issue #12), inside the
    // 300 x 400 box, rooms far enough apart that their 40 px squares (48 the boss) never touch and the 60 px tap boxes stay usable.
    m.rows.forEach((r, k) => r.forEach((n, i) => {
      const gx = 150 + (i - (r.length - 1) / 2) * D.ROW_GAP[r.length], dx = m.pos[n][0] - gx, dy = m.pos[n][1] - D.ROW_Y[k];
      assert.ok(Number.isInteger(dx) && Number.isInteger(dy) && Math.abs(dx) <= 5 && Math.abs(dy) <= 5, key + ' room ' + n + ' offset ' + dx + ',' + dy);
      jit.add(dx + ',' + dy);
      assert.ok(m.pos[n][0] >= 30 && m.pos[n][0] <= 270 && m.pos[n][1] >= 24 && m.pos[n][1] <= 376, key);
    }));
    for (let a = 0; a <= m.boss; a++) for (let b = a + 1; b <= m.boss; b++) {
      const dx = Math.abs(m.pos[a][0] - m.pos[b][0]), dy = Math.abs(m.pos[a][1] - m.pos[b][1]);
      assert.ok(dx >= 50 || dy >= 50, key + ': rooms ' + a + ' and ' + b + ' too close');
    }
    // Room rules, levels 0 and 4.
    [[m, 0], [m4, 4]].forEach(([mm, lv]) => {
      const row = (r) => mm.rows[r].map((n) => mm.types[n]), k2 = key + ' L' + lv;
      assert.equal(mm.types[0], 'fight'); assert.equal(mm.types[mm.boss], 'boss');
      assert.ok(row(1).every((t) => ['fight', 'chest', 'elite'].includes(t)), k2 + ' row 1: fight or chest');
      for (let r = 2; r <= 4; r++) assert.ok(row(r).every((t) => ['fight', 'chest', 'rest', 'elite', 'event'].includes(t)), k2);
      for (let r = 1; r <= 4; r++) assert.ok(row(r).some((t) => t === 'fight' || t === 'elite'), k2 + ' row ' + r + ' has a battle');
      for (let r = 2; r <= 3; r++) assert.ok(row(r).filter((t) => t === 'rest').length <= 1, k2 + ' row ' + r + ': 1 rest at most');
      assert.ok(row(4).includes('rest'), k2 + ' row 4: a rest before the boss');
      // v1.47.0 events: rows 2-4 only, 1 on floor 1, 1-2 on floors 2-3, never linked to each other, each a known event.
      const ev = mm.types.map((t, n) => (t === 'event' ? n : -1)).filter((n) => n >= 0);
      assert.deepEqual(Object.keys(mm.events).map(Number), ev, k2 + ': m.events names every event room');
      assert.ok(ev.every((n) => upperOf(mm).includes(n)), k2 + ': events in rows 2-4');
      assert.ok(f === 1 ? ev.length === 1 : ev.length >= 1 && ev.length <= 2, k2 + ': ' + ev.length + ' events');
      ev.forEach((a) => ev.forEach((b) => assert.ok(!D.next(mm, a).includes(b), k2 + ': two events in a row')));
      ev.forEach((n) => { assert.ok(D.EVENTS[mm.events[n]], k2); assert.equal(mm.foes[n], null); assert.equal(mm.keys[n], false); });
      if (lv === 0) { evN[f - 1][ev.length] = (evN[f - 1][ev.length] || 0) + 1; ev.forEach((n) => { evSeen[mm.events[n]] = (evSeen[mm.events[n]] || 0) + 1; }); }
      const el = mm.types.map((t, n) => (t === 'elite' ? n : -1)).filter((n) => n >= 0);
      assert.equal(el.length, lv >= 4 ? 2 : 1, k2 + ' elites');
      assert.ok(el.some((n) => upperOf(mm).includes(n)), k2 + ': an elite in rows 2-4');
      el.forEach((n) => assert.ok(midOf(mm).includes(n), k2));
      mm.types.forEach((t, n) => assert.equal(mm.keys[n], t === 'elite' ? true : t === 'fight' ? mm.keys[n] : false, k2 + ': keys only on battles; an elite always'));
      // The elite at L4 sits where L0 has a fight or chest; the rest of the rooms stay.
      if (lv === 4) mm.types.forEach((t, n) => { if (t !== 'elite') assert.equal(t, m.types[n], k2); else if (m.types[n] !== 'elite') assert.ok(['fight', 'chest'].includes(m.types[n])); });
    });
    // The boss door always fits: some way up has 4 battles (D.MAP_BATTLES; D.GATE asks 4 at most).
    assert.equal(D.MAP_BATTLES, 4);
    assert.ok(D.mostFrom(m, 0) >= D.MAP_BATTLES && D.mostFrom(m4, 0) >= D.MAP_BATTLES, key + ': most battles on a way ' + D.mostFrom(m, 0));
    // No event twice in a run.
    if (f === 3) { const ids = [1, 2, 3].flatMap((k) => Object.values(D.floorMap(seed, k, 0, false, 3).events)); assert.equal(new Set(ids).size, ids.length, 'seed ' + seed + ': an event twice'); }
  }
  // 9000 floors draw 1900+ of the 2576 one-lane shapes, and all 16 row-size mixes.
  assert.ok(shapes.size > 1900, shapes.size + ' shapes');   // 1928 (60000 floors: 2561); the draw is by row size, then link set, so not even
  assert.equal(Object.keys(sizes).length, 16, 'all 16 row-size mixes');
  // Events: floors 2-3 have 1 and 2 both often; every event turns up.
  [1, 2].forEach((k) => assert.ok(evN[k][1] > 900 && evN[k][2] > 900, JSON.stringify(evN[k])));
  assert.deepEqual(Object.keys(evSeen).sort(), D.eventIds().sort());
  assert.equal(jit.size, 121, 'every offset -5..5 x -5..5 turns up');
  // Issue #12: seeded (the same code, the same places), and not all on the grid.
  assert.deepEqual(D.floorShape(48213, 1, 3).pos, D.floorShape(48213, 1, 3).pos);
  assert.notDeepEqual(D.floorShape(48213, 1, 3).pos, D.floorShape(48214, 1, 3).pos);
  // Zen plays the level 0 map.
  assert.deepEqual(D.floorMap(48213, 2, D.ZEN), D.floorMap(48213, 2, 0));
});

// v1.40.0: node ids, s.at, s.path and s.cleared follow the floor's own map; saves keep them; old-map saves restart the floor.
test('v1.40.0 maps in a run (v1.47.0: 6 rows): ids per floor, save and load mid-floor, an old-map save starts its floor again', () => {
  const G = D.GATE; D.GATE = [0, 0, 0];
  try {
    // A floor walked to its boss on each floor: the ids follow that floor's map.
    const s = plain(D.newRun('RSN-48213'));
    assert.equal(s.mapV, D.MAP_V);
    for (let f = 1; f <= 3; f++) {
      const m = D.mapOf(s);
      assert.equal(s.floor, f); assert.equal(s.at, -1);
      let n = 0;
      for (let r = 0; r < 6; r++) {
        const ch = D.choices(s);
        assert.ok(ch.length && ch.every((x) => (r === 0 ? x === 0 : D.next(m, s.at).includes(x))), 'choices on this floor\'s links');
        n = r === 0 ? 0 : D.choices(s)[0];
        assert.ok(D.enter(s, n), 'floor ' + f + ' row ' + r);
        if (s.phase === 'fight') { s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = [6, 5, 4, 3, 2, 1].find((v) => D.fits(D.needOf(s, 0), v)); D.place(s, 0, 0); }
        assert.equal(D.atBoss(s), r === 5);
        if (r === 2 && f === 2) {
          // Save and load mid-floor: the same map, room, path and choices.
          const back = D.restore(JSON.parse(JSON.stringify(s)));
          assert.ok(back);
          assert.deepEqual([back.at, back.path, back.cleared, back.mapV], [s.at, s.path, s.cleared, s.mapV]);
          if (s.phase === 'map') assert.deepEqual(D.choices(back), D.choices(s));
          assert.equal(back.mapReset, undefined);
        }
        if (s.phase === 'fight') return assert.fail('fight not won');
        while (s.phase === 'event') D.eventPick(s, D.eventLines(s).findIndex((l) => !l.why && l.say !== 'Fight the guard'));   // v1.47.0
        while (s.phase !== 'map' && s.phase !== 'over' && s.floor === f) { if (s.phase === 'path') D.pickPath(s, 'A'); else D.take(s, -1); }   // v1.56.0: a path pick first
      }
      assert.equal(s.path[f - 1].length, 6);
      assert.equal(s.path[f - 1][5], m.boss);
      if (s.phase === 'over') break;
    }
    // An old (v1.39) save mid-floor 2: the floor starts again on the new map, all else kept.
    const o = plain(D.newRun('RSN-48213'));
    Object.assign(o, { floor: 2, at: 4, path: [[0, 1, 3, 6, 8], [0, 2, 4]], cleared: [[0, 1, 3, 6, 8], [0, 2]], phase: 'map', gold: 33, keys: 2, hp: 17, fights: 6 });
    delete o.mapV;
    const old = D.restore(JSON.parse(JSON.stringify(o)));
    assert.ok(old);
    assert.deepEqual([old.floor, old.at, old.path[1], old.cleared[1], old.phase, old.gold, old.keys, old.hp, old.fights, old.mapV, old.mapReset], [2, -1, [], [], 'map', 33, 2, 17, 6, D.MAP_V, true]);
    assert.deepEqual(D.choices(old), [0]);
    // In a fight on the old map: the fight goes, the floor starts again.
    const of = plain(D.newRun('RSN-48213')); D.enter(of, 0); delete of.mapV; of.snapFight = of.snapTurn = '{}';
    const ofr = D.restore(JSON.parse(JSON.stringify(of)));
    assert.deepEqual([ofr.phase, ofr.at, ofr.fight, ofr.snapFight, ofr.path[0]], ['map', -1, null, null, []]);
    // A boss beaten on the old map (its reward waiting): the reward stays and leads on to the next floor.
    const ob = plain(D.newRun('RSN-48213'));
    Object.assign(ob, { at: 8, path: [[0, 1, 3, 6, 8]], cleared: [[0, 1, 3, 6, 8]], phase: 'reward', offer: [{ t: 'heart' }] });
    delete ob.mapV;
    const obr = D.restore(JSON.parse(JSON.stringify(ob)));
    assert.equal(obr.at, D.floorMap(obr.seed, 1, obr.level).boss);
    assert.ok(D.take(obr, 0)); assert.equal(obr.floor, 2); assert.equal(obr.at, -1);
    // v1.47.0: a v1.40-v1.46 save (5-row map, mapV 2) the same way: mid-floor it starts again; a boss reward
    // (room 9 of 10 on the old map) leads on; an event can never be in one.
    const v2 = plain(D.newRun('RSN-48213'));
    Object.assign(v2, { floor: 2, at: 5, path: [[0, 1, 4, 6, 9], [0, 2, 5]], cleared: [[0, 1, 4, 6, 9], [0, 2]], phase: 'map', mapV: 2, gold: 21 });
    const v2r = D.restore(JSON.parse(JSON.stringify(v2)));
    assert.deepEqual([v2r.at, v2r.path[1], v2r.cleared[1], v2r.mapV, v2r.mapReset, v2r.gold], [-1, [], [], D.MAP_V, true, 21]);
    const v2b = plain(D.newRun('RSN-48213'));
    Object.assign(v2b, { at: 9, path: [[0, 1, 4, 6, 9]], cleared: [[0, 1, 4, 6, 9]], phase: 'reward', mapV: 2, offer: [{ t: 'heart' }], won: { foe: 'toad', kind: 'boss' } });
    const v2br = D.restore(JSON.parse(JSON.stringify(v2b)));
    assert.equal(v2br.at, D.floorMap(v2br.seed, 1, v2br.level).boss);
    assert.ok(D.take(v2br, 0)); assert.equal(v2br.floor, 2); assert.equal(v2br.at, -1);
    // A v2 save on a fight reward (not the boss): the floor starts again.
    const v2f = plain(D.newRun('RSN-48213'));
    Object.assign(v2f, { at: 4, path: [[0, 1, 4]], cleared: [[0, 1, 4]], phase: 'reward', mapV: 2, offer: [{ t: 'heart' }], won: { foe: 'rat', kind: 'fight' } });
    assert.deepEqual([D.restore(JSON.parse(JSON.stringify(v2f))).phase, D.restore(JSON.parse(JSON.stringify(v2f))).at], ['map', -1]);
    // A finished run stays as it was.
    const ov = plain(D.newRun('RSN-48213')); ov.phase = 'over'; ov.over = { won: false, floor: 1, score: 5 }; ov.at = 3; delete ov.mapV;
    const ovr = D.restore(JSON.parse(JSON.stringify(ov)));
    assert.deepEqual([ovr.phase, ovr.at, ovr.mapReset], ['over', 3, undefined]);
  } finally { D.GATE = G; }
});

test('rolls: tied to (seed, floor, room, turn, die), fair, not to what you did', () => {
  // Uniform enough.
  const n = [0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 60000; i++) n[D.roll(i % 997, 1 + (i % 3), i % 9, i % 7, i % 6)]++;
  for (let v = 1; v <= 6; v++) assert.ok(Math.abs(n[v] - 10000) < 400, 'face ' + v + ': ' + n[v]);
  // A fifth die does not move the first four.
  const a = fightOn('R-11111', 4), b = fightOn('R-11111', 6);
  assert.deepEqual(b.fight.dice.slice(0, 4).map((x) => x.v), a.fight.dice.map((x) => x.v));
  // What you do this turn does not change next turn's dice.
  const c = fightOn('R-22222'), e = clone(c);
  const big = c.fight.dice.findIndex((x) => x.v >= 2);
  if (big >= 0) D.place(c, big, gi(c, 'cleaver'));
  D.place(c, c.fight.dice.findIndex((x) => x.on < 0), gi(c, 'sword'));
  if (c.phase === 'fight') {
    D.endTurn(c); D.endTurn(e);
    assert.deepEqual(c.fight.dice.map((x) => x.v), e.fight.dice.map((x) => x.v), 'turn 2 dice the same');
  }
  // The same room on another path rolls the same: a row 2 fight with two ways in (v1.40.0: found on the seeded maps).
  let sd = 0, two = null;
  for (; sd < 999 && two == null; sd++) { const mm = D.floorMap(sd, 1); two = mm.rows[2].find((n) => mm.types[n] === 'fight' && D.prev(mm, n).length === 2); }
  sd--;
  const pc = 'R-' + String(sd).padStart(5, '0'), p1 = D.newRun(pc), p2 = D.newRun(pc), m = D.mapOf(p1);
  [p1, p2].forEach((s) => { s.phase = 'map'; s.cleared[0].push(0); });
  [p1.at, p2.at] = D.prev(m, two);
  const G = D.GATE; D.GATE = [0, 0, 0];
  try { assert.ok(D.enter(p1, two) && D.enter(p2, two)); } finally { D.GATE = G; }
  assert.deepEqual(p1.fight.dice, p2.fight.dice);
  // Two players on one code see the same first fight.
  assert.deepEqual(fightOn('R-44444').fight, fightOn('R-44444').fight);
});

test('cards: fits, uses a turn, once a fight, and what each does', () => {
  const s = fightOn('R-00001'), f = s.fight;
  f.hp = f.max = 99; f.turnHp = 99;
  f.dice = [6, 3, 5, 2, 4, 1].map((v) => ({ v, on: -1 }));
  const sw = gi(s, 'sword'), sh = gi(s, 'shield'), cl = gi(s, 'cleaver'), to = gi(s, 'torch');
  assert.match(D.why(s, 2, sh), /Shield takes a 1\u20133/);
  assert.match(D.why(s, 1, to), /Torch takes a 5\+/);   // v1.39.0: 5-6 (was 6)
  assert.ok(D.place(s, 2, sw).ok);
  assert.equal(f.hp, 94);
  assert.match(D.why(s, 4, sw), /used this turn/);
  assert.match(D.why(s, 2, cl), /used/, 'a used die');
  D.place(s, 1, sh);
  assert.equal(f.pBlock, 3);
  D.place(s, 4, cl);
  assert.deepEqual(f.dice.slice(-2).map((x) => x.v), [2, 2], 'a 4 cuts into 2 and 2');
  D.place(s, 0, to);
  assert.equal(f.burn, 3);   // v1.39.0: Torch burn 3 (was 2)
  // Foe move: burn first, then the hit against your block.
  f.step = 0;
  f.foe = 'rat';
  const ev = D.endTurn(s);
  assert.deepEqual(ev.slice(0, 2).map((e) => e.k), ['burned', 'hurt']);
  assert.equal(f.hp, 91);
  assert.equal(ev[1].blocked, 3);
  assert.equal(s.hp, 24 - 2, 'Bite 4 + 1 on floor 1, block 3');
  assert.equal(f.pBlock, 0, 'block is gone after the hit');
  // Once a fight: Torch stays spent next turn.
  f.dice = [{ v: 6, on: -1 }];
  assert.match(D.why(s, 0, to), /once a fight/);
  // Foe guard soaks your hits until its next move.
  f.block = 5;
  f.dice = [{ v: 4, on: -1 }];
  D.place(s, 0, sw);
  assert.equal(f.block, 1);
  assert.equal(f.hp, 91);
});

test('gear pool: each card in a fight', () => {
  const s = fightOn('R-00002'), f = s.fight;
  f.hp = f.max = f.turnHp = 99;
  s.gear = D.POOL.slice(0, 6).map((id) => ({ id, up: false }));
  const at = (id, v) => { f.dice.push({ v, on: -1 }); f.uses = {}; return D.place(s, f.dice.length - 1, gi(s, id)); };
  at('daggers', 3); assert.equal(f.hp, 94);   // v1.36.0: the die +2 (rules 1: no Fury)
  assert.equal(f.fury || 0, 0, 'no Fury on a rules 1 code');
  at('hammer', 5); assert.equal(f.hp, 86);
  at('spear', 4); assert.equal(f.hp, 80);
  assert.ok(!at('bow', 4).ok, 'Bow takes odd');
  at('bow', 5); assert.equal(f.hp, 73);
  at('buckler', 5); assert.equal(f.pBlock, 6);   // v1.161.0: Buckler blocks the die +1
  s.hp = 10; at('herbs', 3); assert.equal(s.hp, 12);   // v1.31.0: half of 3, round up
  s.gear = D.POOL.slice(6).map((id) => ({ id, up: false }));
  const before = f.dice.length;
  at('coin', 2); assert.equal(f.dice.length, before + 2, 'a new die from Lucky Coin');
  at('stone', 3); assert.equal(f.dice[f.dice.length - 1].v, 5);   // v1.161.0: Whetstone +2
  f.uses = {};
  assert.match(D.why(s, (f.dice.push({ v: 6, on: -1 }), f.dice.length - 1), gi(s, 'stone')), /takes a 1\u20135/, 'a 6 cannot go higher');
  at('net', 5); assert.ok(f.stun);
  at('bomb', 6); assert.equal(f.hp, 58);   // v1.161.0: Bomb 15 (was 12)
  s.hp = 10; at('fang', 4); assert.equal(f.hp, 54); assert.equal(s.hp, 11);   // v1.35.0: Fang heals 1 (was 2)
  f.pBlock = 0; at('thorns', 2); assert.equal(f.hp, 52); assert.equal(f.pBlock, 2);
  const hp = s.hp, ev = D.endTurn(s);
  assert.equal(ev[0].k, 'stunned'); assert.equal(s.hp, hp, 'the net stops its move');
  // Upgrades.
  s.gear = [{ id: 'sword', up: true }, { id: 'shield', up: true }, { id: 'daggers', up: false }];
  f.dice = [{ v: 4, on: -1 }, { v: 4, on: -1 }, { v: 2, on: -1 }, { v: 2, on: -1 }, { v: 2, on: -1 }]; f.uses = {}; f.hp = 50; f.block = 0;
  D.place(s, 0, 0); assert.equal(f.hp, 46, 'v1.56.0 Sword+ (a path, no flat +1) deals 4');
  assert.ok(D.place(s, 1, 1).ok, 'Shield+ takes a 4');
  D.place(s, 2, 2); D.place(s, 3, 2);
  assert.match(D.why(s, 4, 2), /used twice/);
});

test('foe moves: guard, rage, heal, hex', () => {
  const s = fightOn('R-00003'), f = s.fight;
  f.foe = 'orc'; f.step = 1; f.hp = f.max = f.turnHp = 28;
  D.endTurn(s);
  assert.equal(f.rage, 2);
  assert.equal(D.intent(f).n, 9, 'Smash 6 + 2 rage + 1 for floor 1');
  f.foe = 'witch'; f.step = 0;
  D.endTurn(s);
  assert.equal(s.fight.dice.length, s.dice - 1, 'hexed: one die less');
  f.step = 2; f.hp = 20; f.max = 32;
  D.endTurn(s);
  assert.equal(f.hp, 27);
  assert.equal(s.fight.dice.length, s.dice, 'the hex lasts one turn');
  f.foe = 'slime'; f.step = 1;
  D.endTurn(s);
  assert.equal(f.block, 4);
  assert.equal(D.incoming(f), 5 + 2 + 1, 'Slap 5 + the Roar still on + floor 1');
});

test('a fight won: points, reward offers the same for everyone, take and drop', () => {
  const s = fightOn('R-55555', null, 3), f = s.fight;   // v1.173.0: map 3's rooms (the choices below)
  f.hp = 1;
  D.place(s, 0, gi(s, 'sword'));
  assert.equal(s.phase, 'reward');
  assert.deepEqual([s.rooms, s.foes, s.fast], [1, 1, 1]);
  assert.equal(s.won.points, 120, 'a fight 100 + fast 20');
  assert.deepEqual([s.gold, s.maxHp, s.hp], [8, 25, 24], 'a win: +8 gold (v1.31.0; was 10), max health +1 (v1.47.0, was +2; v1.35.0: not healed)');
  assert.equal(s.won.gold, 8);
  assert.equal(s.offer.length, 3);
  // Another player with other gear: gear they have shows as its upgrade.
  const t = fightOn('R-55555', null, 3);
  t.gear.push({ id: s.offer[0].id, up: false });
  t.fight.hp = 1;
  D.place(t, 0, gi(t, 'sword'));
  assert.deepEqual(t.offer[0], { t: 'up', id: s.offer[0].id });
  assert.deepEqual(t.offer[1], s.offer[1]);
  // A 7th card needs a drop.
  s.gear = ['sword', 'shield', 'cleaver', 'torch', 'bomb', 'net'].map((id) => ({ id, up: false }));
  const g = s.offer.findIndex((o) => o.t === 'gear');
  assert.ok(D.needsDrop(s, g));
  assert.ok(!D.take(s, g), 'no drop: refused');
  assert.ok(D.take(s, g, 3));
  assert.equal(s.gear.length, 6);
  assert.ok(!s.gear.some((x) => x.id === 'torch'));
  assert.equal(s.phase, 'map');
  // v1.19.2: room 2 is a chest and there is no key, so only the fights in rooms 1 and 3 are open (v1.40.0 map).
  // v1.86.0 (no boss door): only the lock shuts it.
  assert.deepEqual(D.choices(s), [1, 3]);
  assert.match(D.shut(s, 2), /locked chest/);
});

test('rest, chest, boss and the next floor', () => {
  const s = D.newRun('R-66666');
  s.mapV = 3;   // v1.173.0: map 3 (its row 3 camp)
  // Walk to a rest on row 3 by hand (v1.40.0: from a row 2 room that links to one).
  const m = D.mapOf(s);
  s.at = m.rows[2].find((n) => m.types[n] !== 'rest' && D.next(m, n).some((x) => m.types[x] === 'rest'));
  s.path[0].push(0, D.prev(m, s.at)[0], s.at);
  s.cleared[0].push(0, D.prev(m, s.at)[0], s.at);
  const rest = D.next(m, s.at).find((n) => m.types[n] === 'rest');
  assert.ok(rest != null);
  if (rest != null) {
    s.hp = 5;
    D.enter(s, rest);
    assert.equal(s.phase, 'rest');
    assert.deepEqual(s.offer[0], { t: 'rest', n: 10 });
    assert.ok(s.offer.slice(1, 3).every((o) => o.t === 'up' && o.cost === D.UP_COST));
    assert.deepEqual(s.offer[3], { t: 'train', n: 3 }, 'v1.19.2: no gold for an upgrade, so Train is on');
    // Camp: heal OR upgrade. No gold: the upgrade is refused.
    assert.match(D.cantTake(s, 1), /Needs 20 gold/);
    assert.ok(!D.take(s, 1));
    const u = clone(s);
    u.gold = 25;
    assert.ok(D.take(u, 1));
    assert.equal(u.gold, 5);
    assert.ok(u.gear.find((g) => g.id === s.offer[1].id).up);
    assert.equal(u.hp, 5, 'an upgrade, no sleep');
    assert.equal(u.phase, 'map', 'one pick, then you leave');
    D.take(s, 0);
    assert.equal(s.hp, 15);
    assert.equal(s.rooms, 1);
    assert.equal(s.other, 1);
  }
  // A boss win: one more die on offer, then floor 2 with a third of lost health back.
  s.phase = 'map'; s.at = m.rows[4][0];   // v1.47.0: row 4 is the last middle row; the door is opened by hand
  { const G = D.GATE; D.GATE = [0, 0, 0]; D.enter(s, m.boss); D.GATE = G; }
  assert.equal(s.fight.foe, 'toad');
  s.fight.hp = 1; s.hp = 12; s.maxHp = 24;
  const g0 = s.gold;
  D.place(s, s.fight.dice.findIndex((x) => x.on < 0), gi(s, 'sword'));
  assert.equal(s.gold, g0 + 15, 'a boss: 15 gold');
  assert.equal(s.won.points, 320);
  assert.equal(s.offer[1].t, 'die');
  D.take(s, 1);
  assert.equal(s.dice, 5);
  assert.equal(s.floor, 2);
  assert.equal(s.hp, 25, 'v1.35.0: a boss won heals to full (was: 12 + 2, then a third of what you lost); v1.47.0: +1 max health a win');
  assert.deepEqual(D.choices(s), [0]);
});

test('score, share text and a pasted result', () => {
  const s = D.newRun('R-261204');
  Object.assign(s, { rooms: 15, foes: 11, fights: 7, elites: 1, bosses: 3, other: 4, fast: 8, hp: 16, elapsed: 21 * 60000 + 14000, cleared: [[0, 1, 3, 6, 8], [0, 2, 4, 7, 8], [0, 1, 4, 6, 8]] });
  s.phase = 'over'; s.over = { won: true, floor: 3, score: D.score(Object.assign({}, s, { over: { won: true } })).total };
  assert.deepEqual(D.score(s).rows.map((r) => r.pts), [700, 250, 900, 80, 160, 160]);
  assert.equal(s.over.score, 2250);
  const text = D.shareText(s);
  assert.equal(text, 'Pip Climb \u00b7 Daily Fri 4 Dec\nCode R-261204\nWon \u00b7 2,250 points \u00b7 21:14\nRooms \u25a0\u25a0\u25a0\u25a0\u25a0 \u25a0\u25a0\u25a0\u25a0\u25a0 \u25a0\u25a0\u25a0\u25a0\u25a0');
  assert.deepEqual(D.parseResult('From Ann:\n' + text), { code: 'R-261204', won: true, reached: null, floor: 3, score: 2250, time: '21:14' });
  const l = D.newRun('R-48213');
  l.cleared = [[0, 1, 3], []];
  l.over = { won: false, floor: 1, score: 300 };
  l.cleared[0].push(-1 - 6);
  assert.match(D.shareText(l), /^Pip Climb\nCode R-48213\nLost on floor 1 \u00b7 300 points \u00b7 0:00\nRooms \u25a0\u25a0\u25a0\u2715$/);
  assert.equal(D.parseResult(D.shareText(l)).floor, 1);
  // Health counts only on a win.
  const lost = D.newRun('R-48213'); lost.hp = 10; lost.over = { won: false };
  assert.equal(D.score(lost).rows.find((r) => r.k === 'hp').pts, 0);
});

test('the practice fight follows its script to a win in 2 turns', () => {
  const s = D.tutorial(), g = (id) => gi(s, id);
  assert.deepEqual(s.fight.dice.map((x) => x.v), [5, 3, 6, 2]);
  D.place(s, di(s, 5), g('sword'));
  D.place(s, di(s, 3), g('shield'));
  D.place(s, di(s, 6), g('torch'));
  const ev = D.endTurn(s);
  assert.equal(ev.find((e) => e.k === 'hurt').n, 0, 'the Shield blocks the swing');
  assert.equal(s.fight.hp, 4);   // v1.39.0: the Torch burns 3 (was 2: 5)
  assert.deepEqual(s.fight.dice.map((x) => x.v), [1, 5, 1, 3]);
  assert.deepEqual(D.reroll(s, [2, 0]).map((o) => o.v), [4, 6], 'the practice re-roll: both 1s');
  assert.deepEqual(s.fight.dice.map((x) => x.v), [4, 5, 6, 3]);
  assert.ok(!D.canReroll(s), 'one re-roll a fight');
  D.place(s, di(s, 4), g('cleaver'));
  D.place(s, di(s, 2), g('shield'));
  D.place(s, di(s, 5), g('sword'));
  assert.equal(s.phase, 'tutdone');
  assert.equal(s.hp, 24);
});

test('save mid-fight, restore, carry on the same', () => {
  const s = fightOn('R-77777');
  D.place(s, 0, gi(s, 'sword'));
  const back = D.restore(JSON.parse(JSON.stringify(s)));
  assert.ok(back);
  D.endTurn(s); D.endTurn(back);
  assert.deepEqual(back, s);
  assert.equal(D.restore(null), null);
  assert.equal(D.restore(Object.assign(clone(s), { v: 99 })), null);
  assert.equal(D.restore(Object.assign(clone(s), { v: 1 })), null, 'a v1.18 save is not resumed (new rules)');
  const old = clone(s); old.v = 2; delete old.gold;
  assert.equal(D.restore(old), null);
  assert.equal(D.restore(Object.assign(clone(s), { gear: [{ id: 'laser' }] })), null);
  assert.equal(D.restore(Object.assign(clone(s), { phase: 'fight', fight: null })), null);
});

test('re-roll: the dice you pick roll again, the rest stay; seeded; 2 a fight', () => {
  const a = fightOn('R-48213'), b = fightOn('R-48213');
  assert.equal(a.fight.rrLeft, 2);
  const out = D.reroll(a, [1, 3]);
  assert.deepEqual(out.map((o) => [o.d, o.from]), [[1, 1], [3, 3]]);
  assert.equal(a.fight.dice[0].v, 4, 'die 0 stays');
  assert.equal(a.fight.dice[2].v, 6, 'die 2 stays');
  // Pinned: what R-48213 rolls on its first re-roll.
  assert.deepEqual(a.fight.dice.map((x) => x.v), [4, out[0].v, 6, out[1].v]);
  assert.deepEqual(out.map((o) => o.v), [D.roll(48213, 1, 0, 1, 1, 101), D.roll(48213, 1, 0, 1, 3, 101)]);
  assert.deepEqual(out.map((o) => o.v), [2, 2]);
  // The same code, the same pick: the same faces, whatever else was done first.
  D.place(b, 0, gi(b, 'sword'));
  D.reroll(b, [3, 1]);
  assert.deepEqual([b.fight.dice[1].v, b.fight.dice[3].v], [2, 2]);
  const second = D.reroll(a, [0]);
  assert.equal(second[0].v, D.roll(48213, 1, 0, 1, 0, 102), 'the 2nd re-roll has its own number');
  assert.equal(D.reroll(a, [0]), null, 'no third re-roll');
  assert.equal(D.reroll(fightOn('R-48213'), [9]), null, 'no such die');
  const c = fightOn('R-48213');
  D.place(c, 0, gi(c, 'sword'));
  assert.equal(D.reroll(c, [0]), null, 'a used die cannot be re-rolled');
  // A +1 re-roll reward: three a fight.
  const r = fightOn('R-48213');
  r.rerolls = 3;
  r.phase = 'map'; r.at = -1; r.path = [[]];
  D.enter(r, 0);
  assert.equal(r.fight.rrLeft, 3);
});

test('keys, locked chests, elites and their rare gear', () => {
  // Find a code whose floor 1 has a chest in row 1.
  let seed = 0;
  const chestOf = (sd) => { const mm = D.floorMap(sd, 1, 0, false, 3); return mm.rows[1].find((n) => mm.types[n] === 'chest' && D.mostFrom(mm, n) >= D.GATE[0] - 1); };   // v1.40.0: a chest with battles on past it (not shut; v1.47.0: door 3); v1.173.0: map 3
  while (chestOf(seed) == null) seed++;
  const code = 'R-' + String(seed).padStart(5, '0'), m = D.floorMap(seed, 1, 0, false, 3);
  const chest = chestOf(seed);
  const s = D.newRun(code); s.mapV = 3;
  s.at = 0; s.path[0].push(0); s.cleared[0].push(0); s.phase = 'map';
  assert.ok(!D.enter(s, chest) && s.at === 0, 'v1.19.2: no key, a fight open: you cannot walk into the chest');
  // Every open way a locked chest (here: a run saved before v1.19.2 with only chests on): it stays shut.
  s.phase = 'chest'; s.at = chest; s.locked = true; s.offer = [];
  assert.ok(s.locked && s.offer.length === 0, 'no key: the chest stays shut');
  assert.ok(!D.take(s, 0));
  assert.ok(D.take(s, -1));
  assert.equal(s.phase, 'map');
  const t = D.newRun(code); t.mapV = 3;
  t.at = 0; t.path[0].push(0); t.cleared[0].push(0); t.phase = 'map'; t.keys = 1;
  D.enter(t, chest);
  assert.ok(!t.locked && t.keys === 0 && t.offer.length === 3, 'a key opens it');
  // An elite: more health, harder hits, 20 gold, a key, rare upgraded gear, 250 points.
  const e = D.newRun('R-48213'); e.mapV = 3;   // v1.173.0: map 3 (map 4 elites: logic-mapforks)
  const em = D.mapOf(e), en = em.types.indexOf('elite');   // v1.47.0: room 10, a Bat (v1.40.0: room 7, a Slime)
  e.at = parentOf(e, en); e.path[0].push(0, e.at); e.cleared[0].push(0, e.at); e.phase = 'map';
  assert.ok(D.enter(e, en));
  assert.ok(e.fight.elite && e.fight.key);
  assert.equal(e.fight.foe, 'bat');
  assert.equal(e.fight.max, D.foeHp(1, 'bat', true));
  assert.equal(e.fight.max, Math.ceil(Math.round(D.FOES.bat.hp * D.HP_MUL[0]) * 1.5));
  assert.equal(e.fight.add, D.HIT_ADD[0] + D.ELITE_HIT);
  e.fight.hp = 1;
  D.place(e, 0, gi(e, 'sword'));
  assert.deepEqual([e.gold, e.keys, e.elites, e.won.points], [20, 1, 1, 270]);   // v1.31.0: 20 gold (was 25)
  assert.ok(e.offer[0].t === 'gear' && e.offer[0].up && D.RARE.includes(e.offer[0].id), 'rare gear+');
  assert.equal(e.offer[1].t, 'art', 'an artifact');
  assert.equal(e.offer[2].t, 'reroll');
  D.take(e, 0);
  assert.ok(e.gear[e.gear.length - 1].up, 'rare gear comes upgraded');
});

test('danger levels: codes carry the level; each adds one rule', () => {
  assert.deepEqual(D.parseCode('r3-48213'), { code: 'R3-48213', seed: 48213, daily: false, level: 3, cls: 'warrior', weapon: 'sword', rules: 1 });
  assert.deepEqual(D.parseCode('RZ-261204'), { code: 'RZ-261204', seed: 261204, daily: true, level: 6, cls: 'warrior', weapon: 'sword', rules: 1 });
  assert.equal(D.parseCode('R0-48213').code, 'R-48213', 'level 0 is the plain form');
  for (const bad of ['R6-48213', 'R9-48213', 'R348213', 'P3-48213']) assert.equal(D.parseCode(bad), null, bad);
  assert.equal(D.dailyCode(new Date(2026, 11, 4), 3), 'R3-261204');
  assert.equal(D.dailyCode(new Date(2026, 11, 4)), 'R-261204');
  assert.equal(D.randomCode(() => 0.48213, 3), 'R3-48213');
  // v1.89.0 levels 0-3: an old level 4 or 5 code plays level 3 (same seed).
  assert.deepEqual([D.parseCode('R5-48213'), D.parseCode('r4S-48213').code], [D.parseCode('R3-48213'), 'R3S-48213']);
  assert.equal(D.randomCode(() => 0.48213, 5), 'R3-48213');
  assert.deepEqual(D.LEVELS.map((l) => l.n), [0, 1, 2, 3, 6]);
  assert.equal(D.codeDate('R3-261204').getDate(), 4);
  const lv = (n) => D.newRun('R' + D.lvl(n).ch + '-48213');
  assert.deepEqual([0, 1, 2, 3, 6].map((n) => lv(n).rerolls), [2, 2, 1, 0, 2], 're-rolls a fight per level (v1.89.0: level 3 none, was 1)');
  assert.deepEqual([0, 1, 2, 3, 6].map((n) => lv(n).dice), [4, 4, 4, 4, 4], 'v1.25.0: 4 dice at every level');
  assert.equal(D.foeHp(1, 'rat', false, 1), Math.round(14 * D.HP_MUL[0] * 1.2), 'level 1: foes +20% health');
  assert.equal(D.foeHp(1, 'rat', false, 6), D.foeHp(1, 'rat', false, 0), 'Zen plays as Normal');
  // Level 2: camps heal less (20% of max, not 35%; v1.31.0: level 0-1 35%, was 40%).
  const camp = (n) => { const s = lv(n), m = D.mapOf(s), r = m.rows[4].find((x) => m.types[x] === 'rest'); s.maxHp = 50; s.at = parentOf(s, r); s.phase = 'map'; doorOpen(() => D.enter(s, r)); return s.offer[0].n; };
  assert.deepEqual([camp(0), camp(1), camp(2)], [20, 20, 10]);   // v1.35.0: 40% (was 35%)
  // Level 3 (v1.89.0; was level 4): two elites a floor, and they hit 2 harder. Levels 0-2 share one map.
  for (let seed = 0; seed < 50; seed++) {
    // v1.78.0 foe dice: level 2+ new foes take some rooms (stream 20); the rest of the map is the same.
    const m2 = D.floorMap(seed, 2, 2), m0 = D.floorMap(seed, 2, 0);
    assert.deepEqual([m2.types, m2.edges, m2.keys, m2.events], [m0.types, m0.edges, m0.keys, m0.events]);
    m2.foes.forEach((id, n) => { if (!D.NEW_LV[id] && !D.B3_LV[id]) assert.equal(id, m0.foes[n]); });   // v1.93.0: and the new bosses
    assert.equal(D.floorMap(seed, 2, 3).types.filter((t) => t === 'elite').length, 2, 'seed ' + seed);
    assert.equal(D.floorMap(seed, 2, 2).types.filter((t) => t === 'elite').length, 1, 'seed ' + seed);
  }
  const e4 = lv(3), m4 = D.mapOf(e4), en = m4.types.indexOf('elite');
  e4.at = parentOf(e4, en); e4.phase = 'map';
  doorOpen(() => D.enter(e4, en));
  assert.equal(e4.fight.add, D.HIT_ADD[0] + D.ELITE_HIT + D.L3_ELITE_HIT);
  // Level 3 (was 5): no re-roll reward; the boss gets up once at a quarter health.
  const b5 = lv(3);
  b5.at = D.mapOf(b5).rows[4][0]; b5.phase = 'map';
  doorOpen(() => D.enter(b5, bossOf(b5)));
  b5.fight.hp = 1;
  const ev = D.place(b5, 0, gi(b5, 'sword')).ev;
  assert.ok(ev.some((x) => x.k === 'phase2') && b5.phase === 'fight' && b5.fight.hp === Math.ceil(b5.fight.max / 4), 'the boss rises once');
  b5.fight.hp = 1; b5.fight.uses = {}; b5.fight.dice.push({ v: 3, on: -1 });
  D.place(b5, b5.fight.dice.length - 1, gi(b5, 'sword'));
  assert.equal(b5.phase, 'reward', 'then it stays down');
  assert.ok(b5.offer.every((o) => o.t !== 'reroll'));
  // Zen: you cannot lose.
  const z = D.newRun('RZ-48213');
  D.enter(z, 0);
  z.hp = 1; z.fight.pBlock = 0; z.fight.step = z.fight.foe === 'slime' ? 0 : z.fight.step;
  for (let i = 0; i < 6; i++) D.endTurn(z);
  assert.ok(z.phase === 'fight' && z.hp >= 1, 'Zen: still standing');
  // Score: x the level; Zen 0.
  const sc = lv(3); sc.fights = 2;
  assert.deepEqual([D.score(sc).sub, D.score(sc).total], [200, 400], 'v1.89.0: level 3 x2 (was 1.6)');
  const zs = D.newRun('RZ-48213'); zs.fights = 5;
  assert.equal(D.score(zs).total, 0);
  // Share text names the level; a pasted result keeps it.
  sc.over = { won: false, floor: 2, score: 400 };
  const t = D.shareText(sc);
  assert.match(t, /^Pip Climb \u00b7 Level 3\nCode R3-48213\nLost on floor 2 \u00b7 400 points/);
  assert.equal(D.parseResult(t).code, 'R3-48213');
  assert.equal(D.parseResult(t.replace('R3-', 'R-')).code, 'R-48213', 'another level is another code');
  // A save of another level than its code is refused.
  const bad = clone(lv(2)); bad.level = 0;
  assert.equal(D.restore(bad), null);
});

test('artifacts: no gear slot, up to 5, each one works', () => {
  assert.equal(D.ART_IDS.length, 12);
  assert.equal(new Set(D.ART_IDS.map((id) => D.ARTS[id].name)).size, 12);
  const gearNames = Object.values(D.CARDS).map((c) => c.name);
  assert.ok(D.ART_IDS.every((id) => !gearNames.includes(D.ARTS[id].name)), 'artifact names differ from gear names');
  const f1 = (arts, code) => { const s = plain(D.newRun(code || 'R-48213')); s.arts = arts; D.enter(s, 0); return s; };
  assert.equal(f1(['rabbit']).fight.dice[0].v, 5, 'Rabbit Foot: the first die 4 -> 5');
  assert.equal(f1(['boots']).fight.pBlock, 1, 'Thick Boots: block 1');
  assert.equal(f1(['iron', 'boots']).fight.pBlock, 4, 'Iron Skin: +3 on turn 1');
  assert.equal(f1(['spare']).fight.rrLeft, 2, 'v1.39.0 Spare Die: no extra re-roll (min 3 instead, tested below)');
  assert.equal(f1(['spare'], 'R5-48213').fight.rrLeft, 0, 'level 5: no re-rolls');
  const ed = f1(['edge', 'wolf']); ed.fight.hp = ed.fight.max = 99; ed.hp = 10;
  ed.fight.dice[2].v = 6; D.place(ed, 2, gi(ed, 'sword'));
  assert.deepEqual([ed.fight.hp, ed.hp], [92, 11], 'Oiled Edge +1, Wolf Tooth heals 1 on 6+');
  const la = f1(['lantern']); la.fight.dice[0].v = 5;
  assert.equal(D.why(la, 0, gi(la, 'torch')), '', 'Lantern: Torch takes a 5');
  const gt = f1(['goldtooth']); gt.fight.hp = 1; D.place(gt, 0, gi(gt, 'sword'));
  assert.equal(gt.gold, 12, 'Gold Tooth: 8 -> 12 (v1.161.0: 40%, was 25%)');
  const bo = f1(['bone']); bo.hp = 1; bo.fight.pBlock = 0; bo.fight.stun = false; bo.fight.foe = 'rat'; bo.fight.step = 0;
  let ev = D.endTurn(bo);
  assert.ok(ev.some((x) => x.k === 'saved') && bo.hp === 1 && bo.boneUsed, 'Bone Charm once');
  bo.fight.pBlock = 0; bo.fight.step = 0; ev = D.endTurn(bo);
  assert.equal(bo.phase, 'over', 'then it is used up');
  const sp = f1(['spyglass']);
  assert.ok(D.intentAfterText(sp.fight).length > 0);
  // Taking one: no gear slot; Key Ring gives 2 keys; at 5 an artifact offer turns into +5 health.
  const k = D.newRun('R-48213');
  k.phase = 'reward'; k.at = 1; k.offer = [{ t: 'art', id: 'keyring' }];
  const g = k.gear.length;
  assert.ok(D.take(k, 0));
  assert.deepEqual([k.arts, k.keys, k.gear.length], [['keyring'], 2, g]);
  const c = D.newRun('R-48213');
  c.arts = ['rabbit', 'boots', 'spare', 'wolf', 'edge'];
  c.keys = 1; c.at = 0; c.path[0].push(0); c.phase = 'map';
  const chestOf = (sd) => { const mm = D.floorMap(sd, 1); return mm.rows[1].find((n) => mm.types[n] === 'chest' && D.mostFrom(mm, n) >= 2); };
  let seed = 0; while (chestOf(seed) == null) seed++;
  const cc = D.newRun('R-' + String(seed).padStart(5, '0'));
  Object.assign(cc, { arts: c.arts, keys: 1, at: 0, phase: 'map' });
  D.enter(cc, chestOf(seed));
  assert.ok(!cc.offer.some((o) => o.t === 'art'), 'at 5 artifacts, no more are offered');
  const cd = D.newRun('R-' + String(seed).padStart(5, '0'));
  Object.assign(cd, { keys: 1, at: 0, phase: 'map' });
  D.enter(cd, chestOf(seed));
  assert.equal(cd.offer[1].t, 'art', 'a keyed chest offers an artifact');
  // Normal fights never offer one.
  const nf = fightOn('R-48213'); nf.fight.hp = 1; D.place(nf, 0, gi(nf, 'sword'));
  assert.ok(!nf.offer.some((o) => o.t === 'art'));
});

test('pinned: v1.19.0 codes play the same (bot runs)', () => {
  const got = ['R-12345', 'R-48213', 'R-261204', 'R3-48213', 'R5-12345', 'RZ-48213'].map((c) => { const r = bot(c); return [c, r.won, r.floor, r.score, r.turns]; });
  console.log('pinned bot runs: ' + JSON.stringify(got));
  assert.deepEqual(got, PINNED);
});

test('a bot run is the same on the same code', () => {
  const a = bot('R-12345'), b = bot('R-12345');
  assert.deepEqual([a.won, a.floor, a.score, a.turns], [b.won, b.floor, b.score, b.turns]);
  assert.deepEqual(a.s.path, b.s.path);
});

test('balance: a simple greedy bot over 100 codes', () => {
  const r = sim(100);
  console.log('bot: win ' + r.winPct + '%, floors cleared ' + r.clearPct.join(' / ') + '%, score ' + r.avgScore + ', turns ' + r.avgTurns);
  // v1.31.0 (guard, traits, less camp heal and gold): an empty tree wins about 15-20% at L0.
  assert.ok(r.clearPct[0] >= 70, 'floor 1: ' + r.clearPct[0]);
  // v1.39.0: old codes (rules 1: burn never fades) got the stronger Torch (5-6, burn 3) and Spare Die: 45% (was ~20).
  assert.ok(r.clearPct[1] >= 25 && r.clearPct[1] <= 92, 'floor 2: ' + r.clearPct[1]);
  assert.ok(r.winPct >= 8 && r.winPct <= 55, 'runs won: ' + r.winPct);
});

test('v1.19.2: codes make what they made in v1.19.1 (maps, offers, rewards)', () => {
  assert.equal(fingerprint(), FINGERPRINT);
  assert.equal(fingerprint(true), FINGERPRINT_NO_CAMP, 'v1.25.0: all but camps as v1.24.0');
});

test('v1.86.0 no boss door (was v1.19.2): every way up is open; only a locked chest waits while another way is open', () => {
  assert.deepEqual(D.GATE, [0, 0, 0, 0]);   // v1.86.0 XP (was 3, 4, 4, 0)
  const s = D.newRun('R-48213'), m = D.mapOf(s);
  assert.deepEqual([D.gateNeed(s), D.gateLeft(s)], [0, 0]);
  // Next to the boss with no battle won: the boss is open.
  const b = clone(s); b.at = m.rows[4][0]; b.path[0].push(b.at);
  assert.deepEqual(D.choices(b), [m.boss]);
  // A chest in row 1 whose way on has no battle left: every next room is open, none says 'Too few fights'.
  let code = null, r1;
  for (let i = 0; i < 9999 && !code; i++) {
    const mm = D.floorMap(i, 1);
    mm.rows[1].forEach((n) => { if (!code && mm.types[n] === 'chest' && D.next(mm, n).some((x) => D.mostFrom(mm, x) === 0)) { code = 'R-' + String(i).padStart(5, '0'); r1 = n; } });
  }
  const t = D.newRun(code), tm = D.mapOf(t); t.at = r1; t.path[0].push(0, r1); t.cleared[0].push(0, r1); t.keys = 1;
  assert.deepEqual(D.choices(t), D.next(tm, r1));
  D.next(tm, r1).forEach((n) => assert.equal(D.shut(t, n), ''));
  // 500 codes on every level, random walkers: never stuck, the boss always reached.
  let x = 7;
  const rnd = () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x80000000);
  for (let lv = 0; lv <= 6; lv++) {
    for (let i = 0; i < 500; i++) {
      const code2 = 'R' + D.lvl(lv).ch + '-' + String(i).padStart(5, '0');
      for (let f = 1; f <= 3; f++) {
        const r = D.newRun(code2); r.floor = f; r.path = [[], [], []]; r.cleared = [[], [], []]; r.keys = i % 2;
        const mm = D.mapOf(r);
        let at = false;
        for (let k = 0; k < 7; k++) {
          const ch = D.choices(r);
          assert.ok(ch.length > 0, code2 + ' stuck');
          const n = ch[Math.floor(rnd() * ch.length)];
          if (n === mm.boss) { at = true; break; }
          r.at = n; r.path[f - 1].push(n); r.cleared[f - 1].push(n);
        }
        assert.ok(at, code2 + ' floor ' + f + ': the boss reached');
      }
    }
  }
});

test('v1.19.2 camp: always two live picks; Train when no upgrade is in reach', () => {
  // v1.40.0: a code with a camp in row 2 (rooms by the floor's own map).
  const campOf = (sd) => { const mm = D.floorMap(sd, 1); return mm.rows[2].find((n) => mm.types[n] === 'rest'); };
  let seed = 0;
  while (campOf(seed) == null) seed++;
  const m = D.floorMap(seed, 1), camp = campOf(seed), from = D.prev(m, camp)[0];
  const at = (gold) => {
    const s = D.newRun('R-' + String(seed).padStart(5, '0'));
    s.at = from; s.path[0].push(0, from); s.cleared[0].push(0, from); s.gold = gold; s.hp = 10;
    const G = D.GATE; D.GATE = [0, 0, 0]; D.enter(s, camp); D.GATE = G;
    return s;
  };
  const live = (s) => s.offer.filter((o, i) => !D.cantTake(s, i)).map((o) => o.t);
  const poor = at(5);
  assert.deepEqual(poor.offer.map((o) => o.t), ['rest', 'up', 'up', 'train']);
  assert.deepEqual(live(poor), ['rest', 'train']);
  assert.match(D.cantTake(poor, 1), /Needs 20 gold\. You have 5\./);
  assert.equal(D.offerText(poor.offer[1]).kind, 'Upgrade \u00b7 20 gold');
  assert.equal(D.offerText(poor.offer[3]).name, 'Train');
  const mh = poor.maxHp;
  assert.ok(D.take(poor, 3));
  assert.deepEqual([poor.maxHp, poor.hp, poor.other], [mh + 3, 13, 1], 'Train: +3 max health, heal 3');
  const rich = at(20);
  assert.deepEqual(rich.offer.map((o) => o.t), ['rest', 'up', 'up'], 'with 20 gold: sleep or upgrade, as before');
  assert.equal(live(rich).length, 3);
  // Every card upgraded: Sleep and Train.
  const done = at(40); done.phase = 'map'; done.at = from; done.path[0].pop();
  done.gear.forEach((g) => { g.up = true; });
  const G = D.GATE; D.GATE = [0, 0, 0]; D.enter(done, camp); D.GATE = G;
  assert.deepEqual(live(done), ['rest', 'train']);
});

test('v1.20.1: a kill from any card or burn ends the fight the same way; the last boss ends the run', () => {
  // Each source that can deal damage: [card, die]. A kill leaves s.fight null and no event needs it.
  const kills = [['sword', 3], ['thorns', 2], ['bomb', 6], ['fang', 4], ['daggers', 2], ['hammer', 5], ['spear', 4], ['bow', 3]];   // v1.33.0: a 2 on the Spear blocks (split)
  for (const [id, v] of kills) {
    for (const last of [false, true]) {
      const s = D.newRun('R-48213');
      if (last) { s.floor = 3; s.path = [[], [], []]; s.cleared = [[], [], []]; }
      D.enter(s, 0);
      if (last) { s.at = bossOf(s); s.fight.foe = 'king'; }
      s.gear.push({ id, up: false });
      const c = s.gear.length - 1;
      s.fight.hp = 1; s.fight.block = 0;
      s.fight.dice[0].v = v;
      const r = D.place(s, 0, c);
      assert.ok(r.ok, id);
      assert.ok(r.ev.some((e) => e.k === 'won'), id + ' won');
      assert.equal(s.fight, null, id);
      assert.equal(s.phase, last ? 'over' : 'reward', id);
      if (last) assert.equal(s.over.won, true);
      for (const e of r.ev) if (e.k === 'block') assert.equal(typeof e.total, 'number');
    }
  }
  // Burn kills at the end of the turn, on a normal fight and on the last boss.
  for (const last of [false, true]) {
    const s = D.newRun('R-48213');
    if (last) { s.floor = 3; s.path = [[], [], []]; s.cleared = [[], [], []]; }
    D.enter(s, 0);
    if (last) s.fight.foe = 'king';
    s.fight.hp = 2; s.fight.burn = 2;
    const ev = D.endTurn(s);
    assert.ok(ev.some((e) => e.k === 'won'));
    assert.equal(s.phase, last ? 'over' : 'reward');
  }
});

// ---- v1.21.0 ----
// A fresh fight on room 0 of a code, with chosen dice and foe move.
function fightAt(code, dice, foe, step) {
  const s = plain(D.newRun(code));
  D.enter(s, 0);
  if (foe) { s.fight.foe = foe; s.fight.step = step || 0; }
  if (dice) s.fight.dice = dice.map((v) => ({ v, on: -1 }));
  s.fight.hp = s.fight.max = 99; s.fight.block = 0;
  s.fight.guard = 0; s.fight.traits = [];   // v1.31.0: the room's guard and traits off (trait tests set their own)
  return s;
}

test('v1.21.0 codes: a weapon letter after the level; no letter = Sword, old rules', () => {
  assert.deepEqual(D.parseCode('R-48213'), { code: 'R-48213', seed: 48213, daily: false, level: 0, cls: 'warrior', weapon: 'sword', rules: 1 });
  assert.deepEqual(D.parseCode('rs-48213'), { code: 'RS-48213', seed: 48213, daily: false, level: 0, cls: 'warrior', weapon: 'sword', rules: 2 });
  assert.deepEqual(D.parseCode('R3D-48213'), { code: 'R3D-48213', seed: 48213, daily: false, level: 3, cls: 'warrior', weapon: 'dual', rules: 2 });
  assert.equal(D.parseCode('RZF-261204').level, D.ZEN);
  assert.equal(D.parseCode('RZF-261204').weapon, 'fire');
  assert.equal(D.parseCode('RL-261204').daily, true);
  assert.equal(D.parseCode('RX-48213'), null);
  assert.equal(D.parseCode('RD3-48213'), null, 'the level comes first');
  assert.equal(D.dailyCode(new Date(2026, 11, 5), 0, 'dual'), 'RD-261205');
  assert.equal(D.dailyCode(new Date(2026, 11, 5), 2, 'S'), 'R2S-261205');
  assert.equal(D.dailyCode(new Date(2026, 11, 5)), 'R-261205', 'no weapon: the old form');
  assert.match(D.randomCode(() => 0.5, 3, 'long'), /^R3L-\d{5}$/);
  assert.equal(D.levelOf('R3D-48213'), 3);
  for (const w of D.WEAPONS) {
    const s = D.newRun('R' + w.ch + '-48213');
    assert.deepEqual(s.gear.map((g) => g.id), [w.id, 'shield', 'cleaver', w.id === 'fire' ? 'fan' : 'torch']);   // v1.39.0: the Fire Sword's kit has the Ember Fan
    assert.equal(s.rules, 2);
  }
  // Same map, foes and first dice for R-, RS-, RD-, RL-, RF- (only foe statuses and the weapon differ).
  for (let i = 0; i < 50; i++) {
    const n = String(i * 91).padStart(5, '0');
    for (const w of 'SDLF') {
      const base = D.newRun('R-' + n), t = D.newRun('R' + w + '-' + n);
      for (let f = 1; f <= 3; f++) assert.deepEqual(D.floorMap(t.seed, f, 0), D.floorMap(base.seed, f, 0));
      D.enter(base, 0); D.enter(t, 0);
      assert.deepEqual(t.fight.dice, base.fight.dice);
      assert.equal(t.fight.step, base.fight.step);
    }
  }
  // Share text names the weapon and reads back.
  const s = D.newRun('R3D-48213'); s.phase = 'over'; s.over = { won: false, floor: 2, score: 900 }; s.restarts = 2;
  const t = D.shareText(s);
  assert.ok(t.startsWith('Pip Climb \u00b7 Level 3 \u00b7 Dual Swords\nCode R3D-48213'), t);
  assert.ok(/\nRestarts 2$/.test(t), t);
  const r = D.parseResult(t);
  assert.equal(r.code, 'R3D-48213'); assert.equal(r.restarts, 2); assert.equal(r.score, 900);
  assert.ok(!/Restarts/.test(D.shareText(Object.assign(D.newRun('R-48213'), { phase: 'over', over: { won: true, floor: 3, score: 1 } }))), 'no restarts: no line');
});

test('v1.21.0 old codes keep the old rules: no status moves, pinned bot runs, fingerprint', () => {
  for (let i = 0; i < 30; i++) {
    const s = D.newRun('R-' + String(i * 7).padStart(5, '0'));
    D.enter(s, 0);
    assert.equal(s.fight.fx, false);
    for (let k = 0; k < 8 && s.phase === 'fight'; k++) {
      assert.equal(D.intent(s.fight).fx, undefined);
      const ev = D.endTurn(s);
      assert.ok(!ev.some((e) => e.k === 'status'));
      if (s.phase === 'fight') s.hp = s.maxHp;
    }
  }
  assert.equal(fingerprint(), FINGERPRINT);
  assert.deepEqual(PINNED.map(([c]) => { const r = bot(c); return [c, r.won, r.floor, r.score, r.turns]; }), PINNED);
});

test('v1.21.0 statuses: Weak -1 a hit, Clumsy -1 a block, Freeze a seeded card; from new-rules foe moves', () => {
  // Weak: Sword 5 -> 4; Dual Swords 4 hits 4 + 4 = 8, Weak 3 + 3 = 6 (the preview says so).
  let s = fightAt('RD-48213', [4, 4, 5, 6]);
  assert.equal(D.preview(s, 0, 0), '4 \u00d72 = 8');
  s.fight.weak = 2;
  assert.equal(D.preview(s, 0, 0), '4 \u00d72, Weak \u22121 each = 6');
  assert.equal(D.place(s, 0, 0).ev[0].n, 6);
  s = fightAt('RS-48213', [5]); s.fight.weak = 1;
  assert.equal(D.place(s, 0, 0).ev[0].n, 4);
  // Clumsy: Shield 3 blocks 2; Thorn Shield 2 blocks 1, still deals 2.
  s = fightAt('RS-48213', [3, 2]); s.fight.clumsy = 2; s.gear.push({ id: 'thorns', up: false });
  const b0 = s.fight.pBlock;
  D.place(s, 0, gi(s, 'shield'));
  assert.equal(s.fight.pBlock - b0, 2);
  const ev = D.place(s, 1, gi(s, 'thorns')).ev;
  assert.deepEqual(ev.map((e) => [e.k, e.n]), [['block', 1], ['dmg', 2]]);
  // Turns: Weak 2 is set by the foe and lasts your next 2 turns.
  s = fightAt('RS-48213', null, 'spider', 0);
  assert.match(D.intentText(s.fight), /^Bite \d+ \u00d7 2 \+ Weak 2$/);
  s.hp = 99;
  const e2 = D.endTurn(s);
  assert.ok(e2.some((e) => e.k === 'status' && e.s === 'weak' && e.n === 2));
  assert.equal(s.fight.weak, 2);
  s.hp = 99; D.endTurn(s); assert.equal(s.fight.weak, 1);
  s.hp = 99; D.endTurn(s); assert.equal(s.fight.weak, 0);
  // Netted: no move, no status.
  s = fightAt('RS-48213', null, 'spider', 0); s.fight.stun = true; s.hp = 99;
  assert.ok(!D.endTurn(s).some((e) => e.k === 'status'));
  // Freeze: next turn one card is frozen (seeded), refused with a reason, then thaws.
  s = fightAt('RS-48213', null, 'ghost', 1); s.hp = 99;
  assert.match(D.intentText(s.fight), /\+ Frozen$/);
  D.endTurn(s);
  const fz = s.fight.frozen;
  assert.ok(fz >= 0 && fz < s.gear.length);
  const t = fightAt('RS-48213', null, 'ghost', 1); t.hp = 99; D.endTurn(t);
  assert.equal(t.fight.frozen, fz, 'same code, same frozen card');
  s.fight.dice[0].v = 2;
  assert.equal(D.why(s, 0, fz), D.card(s.gear[fz]).name + ' is frozen this turn.');
  s.hp = 99; D.endTurn(s);
  assert.equal(s.fight.frozen, -1);
  // Each status list fits its foe's moves (so maps and move order are unchanged).
  for (const id in D.FX) assert.equal(D.FX[id].length, D.FOES[id].moves.length, id);
});

test('v1.21.0 weapons: Dual Swords, Long Sword (+ throw), Fire Sword (+ any die)', () => {
  // Dual Swords: 1-4, two hits; + a 1-3 also blocks 2.
  let s = fightAt('RD-48213', [5, 3]);
  assert.ok(D.why(s, 0, 0));
  assert.deepEqual(D.place(s, 1, 0).ev, [{ k: 'dmg', n: 6, hits: 2, parts: [3, 3] }]);
  s = fightAt('RD-48213', [2]); s.gear[0].up = true;
  const pb = s.fight.pBlock;
  D.place(s, 0, 0);
  assert.equal(s.fight.pBlock - pb, 1, 'v1.56.0: an old + plays Low Guard (v1.132.0: a 1 or 2 blocks 1)');
  s = fightAt('RD-48213', [4]); s.gear[0].up = true;
  D.place(s, 0, 0); assert.equal(s.fight.pBlock, pb, 'a 4: no block');
  // Long Sword (v1.25.0): 1-5, deal the die, block 5 - die; a 1 throws it: 6 damage, dodge all (v1.26.0: back 3 turns later).
  s = fightAt('RL-48213', [6, 2]);
  assert.equal(D.why(s, 0, 0), 'Long Sword takes a 1\u20135.');
  assert.equal(D.preview(s, 1, 0), 'Deal 2, block 3');
  s = fightAt('RL-48213', [1, 2], 'rat', 0); s.gear[0].up = true;
  assert.equal(D.needText(D.needOf(s, 0)), '1\u20135');
  assert.equal(D.preview(s, 0, 0), 'Throw: 6, dodge all, back in ' + D.THROW_BACK);
  const ev = D.place(s, 0, 0).ev;
  assert.deepEqual(ev, [{ k: 'dmg', n: 6 }, { k: 'throw' }]);
  assert.equal(D.incoming(s.fight), 0);
  const hp = s.hp;
  assert.ok(D.endTurn(s).some((e) => e.k === 'dodged'));
  assert.equal(s.hp, hp);
  s.fight.dice[0].v = 5;
  s.fight.dice[0].v = 4;
  assert.equal(D.why(s, 0, 0), 'Long Sword+ is thrown. It is back in ' + (D.THROW_BACK - 1) + ' turns.');
  // Fire Sword: even, burn half; + any die, half + 1; the sword lifts burn to 5 at most.
  s = fightAt('RF-48213', [3, 4]);
  assert.ok(D.why(s, 0, 0));
  D.place(s, 1, 0); assert.equal(s.fight.burn, 2);
  const want = [0, 1, 1, 2, 2, 3];   // v1.56.0: an old + plays Wide Flame (any die, half; no flat +1)
  for (let v = 1; v <= 6; v++) { const u = fightAt('RF-48213', [v]); u.gear[0].up = true; D.place(u, 0, 0); assert.equal(u.fight.burn, want[v - 1], 'Fire Sword+ ' + v); }
  s = fightAt('RF-48213', [6, 6]); s.gear[0].up = true; s.fight.burn = 3;
  D.place(s, 0, 0); assert.equal(s.fight.burn, 5, 'capped at 5');
  s.gear.push({ id: 'torch', up: false });   // v1.39.0: the Fire Sword's kit has the Ember Fan; a Torch still goes on top
  D.place(s, 1, gi(s, 'torch')); assert.equal(s.fight.burn, 8, 'the Torch goes on top (burn 3)');
  assert.deepEqual(D.WEAPONS.map((w) => [w.id, w.open]), [['sword', -1], ['dual', 0], ['long', 1], ['fire', 2]]);
});

test('v1.21.0 restart turn / restart battle: same state back, counted, kept in the save, not after death', () => {
  const strip = (s) => { const o = JSON.parse(JSON.stringify(s)); delete o.restarts; return JSON.stringify(o); };
  const s = D.newRun('RS-48213');
  D.enter(s, 0);
  const atFight = strip(s);
  assert.equal(D.cantRestart(s, 'fight'), 'The fight just started.');
  const first = () => s.fight.dice.findIndex((x, i) => !D.why(s, i, 0));
  D.place(s, first(), 0); D.endTurn(s);
  const atTurn2 = strip(s);
  D.place(s, first(), 0);
  // Through a save (JSON) and restore.
  const r = D.restore(JSON.parse(JSON.stringify(s)));
  assert.ok(D.restartTurn(r));
  assert.equal(strip(r), atTurn2);
  assert.equal(r.restarts, 1);
  assert.equal(D.cantRestart(r, 'turn'), 'Nothing done this turn yet.');
  assert.ok(D.restartFight(r));
  assert.equal(strip(r), atFight);
  assert.equal(r.restarts, 2);
  // Play on after a restart: the same as never having restarted (seeded).
  const a = D.newRun('RS-48213'); D.enter(a, 0);
  for (let k = 0; k < 2 && a.phase === 'fight'; k++) { D.place(a, 0, 0); D.place(r, 0, 0); D.endTurn(a); D.endTurn(r); }
  assert.equal(strip(r), strip(a));
  // Not on the map, not after death.
  const m = D.newRun('RS-48213');
  assert.ok(D.cantRestart(m, 'turn') && !D.restartTurn(m));
  const dead = D.newRun('RS-48213'); D.enter(dead, 0); D.place(dead, 0, 0);
  dead.hp = 1; dead.fight.pBlock = 0; dead.fight.foe = 'rat'; dead.fight.step = 0; dead.fight.stun = false;
  D.endTurn(dead);
  assert.equal(dead.phase, 'over');
  assert.ok(!D.restartTurn(dead) && !D.restartFight(dead));
  // A fight won clears them.
  const w = D.newRun('RS-48213'); D.enter(w, 0); w.fight.hp = 1; w.fight.block = 0; D.place(w, 0, 0);
  assert.equal(w.snapTurn, null); assert.equal(w.snapFight, null);
});

// ---- v1.23.0: the Archer, Heavy Hilt ----
// Bot runs of Warrior rules-2 codes, as v1.22.0 (743870a) played them. Dual Swords moved (Heavy Hilt).
// v1.25.0 numbers (v1.24.0: RL-12345 [false, 2, 1130, 18], RF-261204 [true, 3, 2610, 59], R3S-48213 [false, 1, 704, 17]).
// v1.25.0 re-pinned with Fury (was [RS-48213, false, 2, 1270, 25], [RL-12345, false, 3, 1790, 38], [RF-261204, true, 3, 2590, 59], [R3S-48213, false, 1, 736, 15]).
// v1.26.0 tuning re-pinned RL- and RF- (thrown Long Sword back, Fire Sword spill-over, burn fades; were
// [RL-12345, false, 3, 1790, 38], [RF-261204, true, 3, 2680, 57]). RS- and R3S- did not move.
// v1.30.1: Freeze never picks the locked weapon, so these Warrior runs changed (pins updated).
// v1.91.1 Swift (half dice on turn 1) moved R3S-48213 (was [false, 1, 1260, 15]).
// v1.92.0 foe Weak 30% a hit moved RS-48213 (was [false, 3, 2450, 36]) and R3S-48213 (24 turns).
const PINNED_V122 = [['RS-48213', true, 3, 2560, 33], ['RL-12345', false, 1, 220, 30], ['RF-261204', true, 3, 2480, 43], ['R3S-48213', false, 1, 1060, 13]];   // it_7f2fd122 no twin +5 health (RF was 2530, 41)   // v1.173.0 map 4 (was [['RS-48213', true, 3, 2830, 37], ['RL-12345', false, 3, 1680, 135], ['RF-261204', true, 3, 2570, 51], ['R3S-48213', false, 2, 2600, 26]])   // v1.161.0 item balance (was [['RS-48213', true, 3, 2890, 37], ['RL-12345', false, 3, 1680, 118], ['RF-261204', false, 3, 2240, 54], ['R3S-48213', false, 2, 2600, 26]])   // v1.89.0 level 3 = the old 3-5 (R3S was [false, 3, 2496, 43])   // v1.86.0 XP, Long Sword back in 6 (was [['RS-48213', false, 3, 2400, 40], ['RL-12345', false, 3, 1970, 116], ['RF-261204', true, 3, 2900, 77], ['R3S-48213', false, 2, 1472, 25]])   // v1.78.0: foe dice, new foes (R3S was [false, 3, 3344, 50]); v1.65.0: Torch quest 9, Long Sword back 4, Rage Guard 1 (v1.56.0: [['RS-48213', false, 3, 2400, 40], ['RL-12345', true, 3, 2450, 93], ['RF-261204', true, 3, 2900, 77], ['R3S-48213', false, 3, 3312, 55]])   // v1.56.0: weapon paths (v1.42.0: [['RS-48213', true, 3, 2340, 43], ['RL-12345', false, 3, 2190, 99], ['RF-261204', false, 3, 1940, 51], ['R3S-48213', false, 3, 2752, 45]])   // v1.42.0: Lit breaks guard, the Torch quest 12 wins (v1.40.0 was RS 2300/41, RL 109, R3S 44); v1.40.0: branching floor maps (pre-alpha: codes make other maps); v1.39.0 was [['RS-48213', true, 3, 2400, 34], ['RL-12345', false, 3, 1750, 81], ['RF-261204', false, 3, 1830, 52], ['R3S-48213', false, 1, 736, 11]].   // v1.39.0: Torch, Kindle Steel, Ember Fan (Fire Sword), Spare Die, 5 gold a skip (v1.37.0: RS 2300/36, RL 69, RF 1770, R3S 13)
const archerAt = (code, dice, foe, step) => fightAt(code, dice, foe, step);

test('v1.23.0 codes: Archer = A + bow letter after the level; old and Warrior codes unchanged', () => {
  assert.deepEqual(D.parseCode('ras-48213'), { code: 'RAS-48213', seed: 48213, daily: false, level: 0, cls: 'archer', weapon: 'short', rules: 2 });
  assert.deepEqual(['RAL-1', 'R3AX-48213', 'RZAA-261205'].map((c) => D.parseCode(c) && [D.parseCode(c).level, D.parseCode(c).weapon]), [null, [3, 'cross'], [D.ZEN, 'acid']]);
  for (const bad of ['RA-48213', 'RAD-48213', 'RAF-48213', 'RX-48213', 'RA3S-48213', 'RSA-48213']) assert.equal(D.parseCode(bad), null, bad);
  assert.equal(D.dailyCode(new Date(2026, 11, 5), 0, 'longbow'), 'RAL-261205');
  assert.equal(D.dailyCode(new Date(2026, 11, 5), 2, 'cross'), 'R2AX-261205');
  assert.equal(D.dailyCode(new Date(2026, 11, 5), 0, 'S'), 'RS-261205', 'a bare letter is the Warrior\u2019s');
  assert.equal(D.dailyCode(new Date(2026, 11, 5), 1, 'short'), 'R1AS-261205');
  assert.match(D.randomCode(() => 0.5, 0, 'acid'), /^RAA-\d{5}$/);
  // Old codes and Warrior codes read as before.
  assert.equal(D.parseCode('R-48213').rules, 1);
  assert.equal(D.parseCode('R3-48213').cls, 'warrior');
  for (const w of D.WEAPONS) assert.equal(D.parseCode('R' + w.ch + '-48213').weapon, w.id);
  // Same map, foes and first dice as the old code (only the hero and rules 2 differ).
  for (let i = 0; i < 30; i++) {
    const n = String(i * 113).padStart(5, '0');
    for (const b of D.BOWS) {
      const base = D.newRun('R-' + n), t = D.newRun('RA' + b.ch + '-' + n);
      for (let f = 1; f <= 3; f++) assert.deepEqual(D.floorMap(t.seed, f, 0), D.floorMap(base.seed, f, 0));
      D.enter(base, 0); D.enter(t, 0);
      // Crossbow (v1.23.1 Slow Crank): the same first dice, one fewer.
      assert.deepEqual(t.fight.dice, b.id === 'cross' ? base.fight.dice.slice(0, -1) : base.fight.dice);
    }
  }
  // Share text names class and bow and reads back.
  const s = D.newRun('R3AX-48213'); s.phase = 'over'; s.over = { won: true, floor: 3, score: 2000 };
  const t = D.shareText(s);
  assert.ok(t.startsWith('Pip Climb \u00b7 Level 3 \u00b7 Archer \u00b7 Crossbow\nCode R3AX-48213'), t);
  assert.equal(D.parseResult(t).code, 'R3AX-48213');
  assert.equal(D.parseResult(D.shareText(Object.assign(D.newRun('RAS-48213'), { phase: 'over', over: { won: false, floor: 2, score: 5 } }))).code, 'RAS-48213');
  // Warrior bot runs are what v1.22.0 played; old codes too (PINNED, FINGERPRINT in the tests above).
  assert.deepEqual(PINNED_V122.map(([c]) => { const r = bot(c); return [c, r.won, r.floor, r.score, r.turns]; }), PINNED_V122);
  // A save from v1.22 (no cls) restores as the Warrior.
  const old = D.newRun('RL-48213'); delete old.cls;
  assert.equal(D.restore(JSON.parse(JSON.stringify(old))).cls, 'warrior');
});

test('v1.23.0 Archer start, Heavy Hilt on Dual Swords only', () => {
  const a = D.newRun('RAL-48213');
  assert.deepEqual([a.hp, a.maxHp, a.cls, a.arts], [20, 20, 'archer', []]);
  assert.deepEqual(a.gear.map((g) => g.id), ['longbow', 'dodge', 'trap', 'step', 'nock']);
  assert.ok(a.gear.length < D.MAX_GEAR, 'one gear slot free');
  // v1.39.0 (#10): the Heavy Hilt curse is gone; Dual Swords blocks are full.
  for (const c of ['R4D-48213', 'RD-48213', 'R-48213', 'RS-48213', 'RL-48213', 'RF-48213', 'RAS-48213']) assert.deepEqual(D.newRun(c).arts, [], c);
  assert.equal(D.ARTS.hilt, undefined);
  let s = fightAt('RD-48213', [3, 2]); s.gear.push({ id: 'thorns', up: false });
  const b0 = s.fight.pBlock;
  D.place(s, 0, gi(s, 'shield')); assert.equal(s.fight.pBlock - b0, 3);
  assert.deepEqual(D.place(s, 1, gi(s, 'thorns')).ev.map((e) => [e.k, e.n]), [['block', 2], ['dmg', 2]]);
  s = fightAt('RD-48213', [3]); s.fight.clumsy = 2; D.place(s, 0, gi(s, 'shield')); assert.equal(s.fight.pBlock, 2, 'Clumsy: 3 - 1');
  const f1 = (arts) => { const r = D.newRun('RD-48213'); r.arts = r.arts.concat(arts); D.enter(r, 0); return r; };
  assert.equal(f1(['boots']).fight.pBlock, 1);
  assert.equal(f1(['iron', 'boots']).fight.pBlock, 4);
  // At 5 artifacts, no more are offered.
  const full = D.newRun('RD-48213'); full.arts = ['lens', 'rabbit', 'boots', 'spare', 'wolf'];
  full.phase = 'reward'; full.at = 1;
  assert.equal(full.arts.length, D.MAX_ARTS);
  // The Lantern (Torch) is +5 health for the Archer, who has no Torch.
  let seed = 0; while (!D.floorMap(seed, 1).rows[1].some((n) => D.floorMap(seed, 1).types[n] === 'chest')) seed++;
  let found = 0;
  const G = D.GATE; D.GATE = [0, 0, 0];
  for (let i = seed; i < seed + 400 && !found; i++) {
    const m = D.floorMap(i, 1), n = m.rows[1].find((x) => m.types[x] === 'chest');
    if (n == null) continue;
    const w = D.newRun('RS-' + String(i).padStart(5, '0')), ar = D.newRun('RAS-' + String(i).padStart(5, '0'));
    for (const r of [w, ar]) { Object.assign(r, { keys: 1, at: 0, phase: 'map' }); D.enter(r, n); }
    // v1.25.0: the Archer sees the Prism Quiver there (was +5 health).
    if (w.offer[1].t === 'art' && w.offer[1].id === 'lantern') { found = 1; assert.deepEqual(ar.offer[1], { t: 'art', id: 'prism' }); }
  }
  D.GATE = G;
  assert.ok(found, 'a chest that offers the Lantern');
});

test('v1.23.0 Aim: one die a turn waits for next turn, then must be used', () => {
  const s = archerAt('RAS-48213', [6, 2, 5, 1]);
  assert.equal(D.cantAim(fightAt('RS-48213', [3]), 0), 'Only the Archer can aim.');
  assert.ok(D.aim(s, 0));
  assert.equal(D.why(s, 0, 0), 'That die is used.');
  assert.equal(D.cantAim(s, 1), 'You aimed a die this turn already.');
  assert.ok(D.unaim(s) && D.aim(s, 2), 'take it back, aim another');
  s.hp = 99; D.endTurn(s);
  const f = s.fight, last = f.dice[f.dice.length - 1];
  assert.deepEqual(last, { v: 5, on: -1, aim: true });
  assert.equal(f.dice.length, 5, '4 rolled + the aimed one');
  assert.equal(D.cantAim(s, f.dice.length - 1), 'This die was aimed last turn. Use it now.');
  // Rolls keep their index: the 4 rolled dice are the same as a Warrior's on this code.
  const w = D.newRun('R-48213'); D.enter(w, 0);
  const a = D.newRun('RAS-48213'); D.enter(a, 0);
  assert.deepEqual(a.fight.dice, w.fight.dice);
  // Not used: lost at the end of that turn.
  D.endTurn(s); assert.ok(!s.fight.dice.some((x) => x.aim));
});

test('v1.23.0 Dodge, Trap (rest 3 turns), Step Back, Nock', () => {
  // Dodge: a 6; one hit of the next move misses; a 2-hit move still lands once.
  let s = archerAt('RAS-48213', [5, 6], 'bat', 0);
  const dg = gi(s, 'dodge');
  assert.match(D.why(s, 0, dg), /takes a 6/);
  assert.deepEqual(D.place(s, 1, dg).ev, [{ k: 'evade' }]);
  const it = D.intent(s.fight);
  assert.equal(D.incoming(s.fight), it.n * (it.x - 1));
  s.hp = 50; s.fight.pBlock = 0;
  const ev = D.endTurn(s).find((e) => e.k === 'hurt');
  assert.deepEqual([ev.dodged, ev.n, s.hp], [1, it.n, 50 - it.n]);
  // Rests 2 turns: used on turn 1, ready on turn 4.
  assert.equal(D.coolLeft(s.fight, dg), 2);
  s.fight.dice[0].v = 6;
  assert.equal(D.why(s, 0, dg), 'Duck is ready again in 2 turns.');
  s.hp = 50; D.endTurn(s); s.hp = 50; D.endTurn(s);
  s.fight.dice[0].v = 6;
  assert.equal(D.why(s, 0, dg), '', 'turn 4: ready');
  // Only the next move: a Dodge before a Guard is gone after it.
  s = archerAt('RAS-48213', [6], 'slime', 1);
  D.place(s, 0, gi(s, 'dodge')); D.endTurn(s);
  assert.equal(s.fight.evade, false);
  // Dodge+: 5-6 and block 1.
  s = archerAt('RAS-48213', [5]); s.gear[gi(s, 'dodge')].up = true;
  assert.deepEqual(D.place(s, 0, gi(s, 'dodge')).ev.map((e) => e.k), ['evade', 'block']);
  assert.equal(s.fight.pBlock, 1);
  // Trap: 1-2; the foe's hits deal 30% less (1 at least) for its next 2 moves; rests 2 turns.
  s = archerAt('RAS-48213', [1], 'rat', 0);   // v1.33.0: a 1 is the Weak 2 line (a 2: Weak 1, Corrode)
  const before = D.intent(s.fight).n;
  D.place(s, 0, gi(s, 'trap'));
  assert.equal(D.intent(s.fight).n, before - D.foeWeakCut(before));
  s.hp = 50; s.fight.pBlock = 0; D.endTurn(s);
  assert.equal(s.hp, 50 - (before - D.foeWeakCut(before)));
  assert.equal(s.fight.fweak, 1);
  s.hp = 50; D.endTurn(s); assert.equal(s.fight.fweak, 0);
  assert.equal(D.coolLeft(s.fight, gi(s, 'trap')), 1);
  // Step Back: 1-3 block; + 1-4.
  s = archerAt('RAS-48213', [3, 4]);
  D.place(s, 0, gi(s, 'step')); assert.equal(s.fight.pBlock, 3);
  assert.ok(D.why(s, 1, gi(s, 'step')));
  s.gear[gi(s, 'step')].up = true; s.fight.uses = {};
  assert.equal(D.why(s, 1, gi(s, 'step')), '');
  // v1.198.0 Nock (the user, 2026-12-25): any die; the next bow shot this turn deals the die more, up to 4, then it is
  // used; + one more (v1.173.0 was half the die, round up).
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(D.nockOf), [1, 2, 3, 4, 4, 4], 'D.NOCK: the die, up to 4');
  s = archerAt('RAS-48213', [5, 2, 3]);
  assert.equal(D.preview(s, 0, gi(s, 'nock')), 'next shot this turn +4');
  D.place(s, 0, gi(s, 'nock'));
  assert.equal(D.preview(s, 1, 0), 'Deal 4: 2 \u22122 +4 Nock');   // v1.132.0: the Short Bow shot -2; v1.166.0 (F8): the parts are named
  assert.equal(D.place(s, 1, 0).ev[1].n, 4, 'Short Bow 2 -2, Nock +4 (a 5, up to 4)');
  assert.equal(D.place(s, 2, 0).ev[0].n, 1, 'the second shot has no Nock: 3 -2');
  s = archerAt('RAS-48213', [6, 4]); s.gear[gi(s, 'nock')].up = true; D.place(s, 0, gi(s, 'nock')); assert.equal(s.fight.nock.n, 5, 'Nock+: a 6 is 4 (up to 4), +1');
  s.hp = 50; D.endTurn(s);
  assert.equal(s.fight.nock, null, 'unused, it is gone at the end of the turn');
});

test('v1.23.0 bows: Short, Long (1 or 2 dice), Crossbow (through Guard), Acid (Corrode)', () => {
  // Short Bow: 1-4, deal it, twice a turn; + three times (v1.25.0: the +1 a shot is gone).
  let s = archerAt('RAS-48213', [4, 3, 2, 5, 1]);
  assert.ok(D.why(s, 3, 0));
  D.place(s, 0, 0); D.place(s, 1, 0);
  assert.equal(s.fight.hp, 99 - 3, 'Short Bow: 4 + 3, each -2 (v1.132.0)');
  assert.match(D.why(s, 2, 0), /used twice/);
  s.gear[0].up = true; s.gear[0].path = 'B'; assert.match(D.why(s, 2, 0), /used twice/, 'v1.56.0: no flat + (was a third shot)');
  // Long Bow (v1.24.0): any number of dice make one shot. The first deals itself, each more die +1 (+: +2).
  // it_e5eda82b: the first die deals itself -1 (D.BOW_PLUS.longbow).
  s = archerAt('RAL-48213', [4, 5, 6, 2, 1]);
  assert.equal(D.BOW_PLUS.longbow, -1);
  assert.equal(D.preview(s, 0, 0), 'Deal 3; each more die +1');
  D.place(s, 0, 0); assert.equal(s.fight.hp, 96);
  assert.equal(D.preview(s, 1, 0), '3 +1 = 4');
  D.place(s, 1, 0); assert.equal(s.fight.hp, 95, '3 +1');
  assert.equal(D.why(s, 2, 0), '', 'a third die');
  assert.equal(D.preview(s, 2, 0), '3 +1 +1 = 5');
  D.place(s, 2, 0);
  assert.equal(99 - s.fight.hp, 3 + 2, 'three dice: 3 +1 +1');
  // v1.25.0: 3 dice at most (the first + 2 more), on Long Bow, + and ++.
  for (const up of [false, true, 2]) { s.gear[0].up = up; assert.equal(D.why(s, 3, 0), 'Long Bow' + (up === 2 ? '++' : up ? '+' : '') + ' has 3 dice this turn.'); }
  for (let a = 1; a <= 6; a++) for (let k = 1; k <= 3; k++) for (const up of [false, true, 2]) {
    const t = archerAt('RAL-48213', [a, 6, 1, 3, 2].slice(0, k)); t.gear[0].up = up;
    for (let d = 0; d < k; d++) assert.ok(D.place(t, d, 0).ok);
    // v1.56.0: + / ++ play Weighted Draw: each more die adds half itself (1 at least; ++ round up).
    const more = [6, 1, 3, 2].slice(0, k - 1).reduce((x, m) => x + (up ? Math.max(1, up === 2 ? Math.ceil(m / 2) : Math.floor(m / 2)) : 1), 0);
    assert.equal(99 - t.fight.hp, Math.max(0, a + D.BOW_PLUS.longbow) + more, a + ' and ' + (k - 1) + ' more' + (up ? ' (+)' : ''));
  }
  // Long Bow+ (Weighted Draw) preview: 6 -1 +2 +2 = 9.
  s = archerAt('RAL-48213', [6, 4, 5]); s.gear[0].up = true; D.place(s, 0, 0); D.place(s, 1, 0);
  assert.equal(D.preview(s, 2, 0), '5 +2 +2 = 9');
  // Weak, Corrode, Mark and Nock count once a shot (on the first die): 4 -1 Weak +2 Corrode +4 Mark +1 Nock, then +1 +1 (it_e5eda82b: the 1st die -1).
  s = archerAt('RAL-48213', [4, 5, 6]); s.fight.weak = 2; s.fight.corrode = 2; s.fight.mark = 4; s.fight.nock = { n: 1, until: 9 };
  D.place(s, 0, 0); assert.equal(99 - s.fight.hp, 4 - 1 - 1 + 2 + 4 + 1);
  D.place(s, 1, 0); D.place(s, 2, 0);
  assert.equal(99 - s.fight.hp, 9 + 2, 'the more dice add +1 each, nothing else');
  assert.equal(s.fight.mark, 0); assert.equal(s.fight.nock, null);
  // Guard soaks the shot like any damage; a new turn starts a new shot.
  s = archerAt('RAL-48213', [4, 3]); s.fight.block = 4; D.place(s, 0, 0); D.place(s, 1, 0);   // it_e5eda82b: 4 -1 +1
  assert.deepEqual([99 - s.fight.hp, s.fight.block], [0, 0]);
  // Wolf Tooth heals once a shot, when it reaches 6.
  s = archerAt('RAL-48213', [6, 1, 1]); s.arts = ['wolf']; s.hp = 10;   // it_e5eda82b: 6 -1
  D.place(s, 0, 0); assert.equal(s.hp, 10); D.place(s, 1, 0); assert.equal(s.hp, 11); D.place(s, 2, 0); assert.equal(s.hp, 11);
  // Crossbow: 4-6 (+ 3-6), through the foe's Guard (the Guard stays).
  s = archerAt('RAX-48213', [3, 5]); s.fight.block = 4;
  assert.ok(D.why(s, 0, 0));
  assert.equal(D.preview(s, 1, 0), 'Deal 4 through Guard');   // v1.132.0: the Crossbow deals the die -1
  D.place(s, 1, 0); assert.deepEqual([s.fight.hp, s.fight.block], [95, 4]);
  s.gear[0].up = true; s.fight.uses = {}; assert.ok(D.why(s, 0, 0), 'v1.56.0: Crossbow+ still takes 4+');
  // Acid Bow: odd, deal ceil(die/2), then Corrode +1 (5 at most); every later hit +Corrode.
  s = archerAt('RAA-48213', [5, 4, 3]);
  assert.ok(D.why(s, 1, 0));
  assert.equal(D.preview(s, 0, 0), 'Deal 2, Corrode +1');   // v1.132.0: half, round down
  D.place(s, 0, 0);
  assert.deepEqual([s.fight.hp, s.fight.corrode], [97, 1], 'the hit lands before its stack');
  D.place(s, 2, gi(s, 'step'));
  s.gear.push({ id: 'hammer', up: false }); s.fight.dice.push({ v: 5, on: -1 });
  D.place(s, 3, gi(s, 'hammer'));
  assert.equal(s.fight.hp, 97 - 9, 'Hammer 5+3, Corrode +1');
  s.fight.corrode = 5; s.fight.uses = {}; s.fight.dice.push({ v: 1, on: -1 });
  D.place(s, 4, 0); assert.equal(s.fight.corrode, 5, 'capped at 5');
  // v1.56.0 Acid Bow+ plays Etch Drip: any die; odd: half, Corrode +1; even: no hit, Corrode +2.
  for (const [v, add] of [[1, 1], [2, 2], [5, 1], [6, 2]]) {
    const t = archerAt('RAA-48213', [v]); t.gear[0].up = true; D.place(t, 0, 0);
    assert.deepEqual([99 - t.fight.hp, t.fight.corrode], [v % 2 ? Math.floor(v / 2) : 0, add], 'Acid+ ' + v + ' (v1.132.0: round down)');
  }
  // Burn is not a hit: no Corrode on it.
  s = archerAt('RAA-48213', []); s.fight.corrode = 3; s.fight.burn = 2; s.hp = 50; D.endTurn(s);
  assert.equal(s.fight.hp, 97);
  // Oiled Edge and Wolf Tooth work on bows.
  s = archerAt('RAX-48213', [6]); s.arts = ['edge', 'wolf']; s.hp = 10;
  D.place(s, 0, 0); assert.deepEqual([s.fight.hp, s.hp], [93, 11]);   // v1.132.0: 6 -1 +1
});

test('v1.23.0 Archer: kills end the fight, save and restore mid-fight with Aim', () => {
  for (const [code, v] of [['RAS-48213', 3], ['RAL-48213', 5], ['RAX-48213', 4], ['RAA-48213', 3]]) {
    const s = plain(D.newRun(code)); D.enter(s, 0); s.fight.hp = 1; s.fight.block = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = v;
    const r = D.place(s, 0, 0);
    assert.ok(r.ev.some((e) => e.k === 'won'), code);
    assert.equal(s.fight, null);
  }
  const s = D.newRun('RAS-48213'); D.enter(s, 0); D.aim(s, 0);
  const r = D.restore(JSON.parse(JSON.stringify(s)));
  assert.deepEqual([r.cls, r.fight.aimV, r.fight.aimed], ['archer', s.fight.dice[0].v, true]);
  r.hp = 99; D.endTurn(r);
  assert.ok(r.fight.dice.some((x) => x.aim));
});

test('v1.23.0 balance: bot over 60 codes per bow (L0), each in reach of the Sword', () => {
  for (const b of D.BOWS) {
    const r = sim(60, 0, 0, 'A' + b.ch);
    console.log('Archer ' + b.name + ' L0: ' + r.winPct + '%');
    // v1.25.0: the bow goes + and ++ after the bosses, so every bow wins more (not tuned; see REPORT-v1.25.0.md).
    // v1.25.0 bows tuned (Short Bow no +1, Long Bow 3 dice at most): 500 codes put each bow within 10 points of the Sword.
    assert.ok(r.winPct >= 3 && r.winPct <= 70, b.name + ': ' + r.winPct);   // v1.43.0 Knotted Arrow (Trap quest): 60 -> 70 (Long Bow 66.7 on 60 codes). v1.31.0: the game is harder (aim 15-20%); v1.35.0 boss/elite heals: 45 -> 60 (Crossbow 56.7 on 60 codes)
  }
});

// v1.23.0 Archer rewards: offers per code prefix (fights, keyed chests, elites), hashed.
// v1.25.0 Archer offer prints with the Prism Quiver in place of Lantern picks (RAS was 907146480, RAX 14500948).
const RAS_V125 = 1604122549, RAX_V125 = 1564946261;   // v1.173.0 map 4 (was 1199990415 / 1095225996)   // v1.40.0: branching floor maps (pre-alpha: codes make other maps) (v1.39.0: 185791103 / 3599012778).
function offerPrint(prefix, undo) {
  const G = D.GATE; D.GATE = [0, 0, 0];
  let h = 2166136261;
  const eat = (o) => { const t = JSON.stringify(o); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  for (let i = 0; i < 100; i++) {
    const code = prefix + '-' + String(i * 37).padStart(5, '0'), seed = D.parseCode(code).seed;
    for (let f = 1; f <= 3; f++) {
      const m = D.floorMap(seed, f, 0);
      for (let n = 1; n < m.boss; n++) {
        if (m.types[n] !== 'chest' && m.types[n] !== 'elite') continue;
        const s = D.newRun(code);
        s.floor = f; s.path = [[], [], []]; s.cleared = [[], [], []]; s.keys = 1; s.gold = 20;
        s.at = parentOf(s, n);
        D.enter(s, n);
        // v1.25.0: a die card 0 takes (the Long Sword takes 1-5 now; the offer does not depend on it).
        if (s.phase === 'fight') { s.fight.hp = 1; s.fight.block = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = D.fits(D.needOf(s, 0), 6) ? 6 : 5; D.place(s, 0, 0); }
        eat(undo && s.offer ? s.offer.map((o) => (o.t === 'art' && D.ARTS[o.id].cls ? { t: 'heart' } : o)) : s.offer);
      }
    }
    const s = D.newRun(code); D.enter(s, 0); s.fight.hp = 1; s.fight.block = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = 4;
    D.place(s, 0, 0); eat(s.offer);
  }
  D.GATE = G;
  return h;
}

test('v1.23.0 Archer reward pool: Warrior codes give the same rewards as before; Archer codes pinned', () => {
  // Warrior numbers = the same file before the Archer pool (819f6a0), so Warrior codes did not change.
  // v1.25.0: R3D- is level 3, 2 picks now (was 2390246379, the same as RD-); the rest are unchanged.
  // v1.31.0: the Fire Sword's prints moved (RF was 273223735): a foe with guard takes another hit to kill.
  // v1.33.0: new cards in the pools and the Small Die moved every print.
  // v1.69.0: RF moved (was 940376607; V124_PRINT F was [1091323926, 4146951002]): the Fire Sword has no Torch, so a Lantern
  // pick is the class artifact or +5 health now (D.artDud).
  const want = { RS: 3051872457, RD: 572621409, RL: 3438876474, RF: 3284482017, R3D: R3D_V125, RAS: 3720469476, RAX: 3834669689 };   // v1.173.0 map 4 (was RS 2799363311, RD 1380227677, RL 1919601054, RF 3057041889 /* v1.91.1 Swift (was 867798605) */, RAS 1351742920, RAX 2564490447)   // v1.40.0 maps (v1.39.0: RS 4255482998, RD 2180437533, RL 420851674, RF 3921859832, RAS 3035567857, RAX 1325756551);   // v1.35.0: Herbs+ in place of the Herbs card
  // v1.25.0: an Archer Lantern pick (shown as +5 health) is the Prism Quiver now; undone, the numbers are as before.
  assert.deepEqual(Object.fromEntries(Object.keys(want).map((k) => [k, offerPrint(k, true)])), want);   // v1.173.0: all keys at once
  assert.deepEqual([offerPrint('RAS'), offerPrint('RAX')], [RAS_V125, RAX_V125], 'with the Prism Quiver');
  const s = fightOn('RAS-48213'); s.fight.hp = 1; s.fight.block = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = 4;
  D.place(s, 0, 0);
  assert.deepEqual(s.offer, [{ t: 'gear', id: 'quick' }, { t: 'gear', id: 'snag' }, { t: 'reroll' }], 'RAS-48213: first reward pinned (v1.37.0: Snag Shot; was Field Kit)');
  // v1.33.0: the new shared two-dice / split cards (Heave, Twin Luck, Field Kit) are in both pools, as Herbs is.
  for (const id of D.APOOL.concat(D.ARARE)) assert.ok(D.CARDS[id] && !D.POOL.includes(id) || ['herbs', 'blow2', 'luck2', 'fieldkit'].includes(id), id);
  assert.equal(D.cardCls('sword'), 'warrior'); assert.equal(D.cardCls('hammer'), 'warrior'); assert.equal(D.cardCls('sling'), 'archer');
  assert.equal(D.cardCls('magic'), 'archer'); assert.equal(D.cardCls('short'), 'archer'); assert.equal(D.cardCls('herbs'), '');
});

test('v1.23.0 Archer reward cards: Quick Shot, Cloak, Fire Arrow, Mark, Split Arrow, Sling Stone, Volley, Smoke Bomb, Big Quiver, Magic Quiver', () => {
  const T = D.TUNE;
  const make = (ids, dice) => { const s = fightOn('RAS-48213'); s.gear = ids.map((id) => ({ id, up: false })); const f = s.fight; f.hp = f.max = 99; f.block = 0; f.dice = dice.map((v) => ({ v, on: -1 })); return s; };
  let s = make(['quick', 'cloak', 'firearrow', 'mark'], [2, 4, 6, 1, 3]);
  D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 2 * (2 + T.quick), 'Quick Shot: the die +3, twice');
  D.place(s, 1, 1); assert.equal(s.fight.pBlock, 4 + T.cloak, 'Cloak: block the die +2'); assert.equal(s.fight.fweak, 1, 'v1.36.0 Cloak: foe Weak 1');
  assert.ok(D.why(s, 3, 3), 'v1.36.0 Mark takes 4+, not a 1');
  s.fight.dice.push({ v: 5, on: -1 }); D.place(s, 5, 3); assert.ok(s.fight.markX, 'Mark set');
  const hp = s.fight.hp; D.place(s, 2, 2);
  assert.equal(s.fight.hp, hp - (3 + T.fire) * 2, 'Fire Arrow: half +3, doubled by the Mark'); assert.equal(s.fight.burn, 2); assert.ok(!s.fight.markX, 'Mark is used up');
  s = make(['split', 'sling', 'volley', 'smoke'], [4, 3, 5, 5, 6]);
  D.place(s, 0, 0);
  assert.deepEqual(s.fight.dice.slice(5).map((x) => x.v), [4, 4], 'Split Arrow: the die back and a copy');
  assert.ok(D.why(s, 5, 0).includes('ready again in 2'), 'Split Arrow rests: ' + D.why(s, 5, 0));
  D.place(s, 1, 1); assert.equal(s.fight.hp, 99 - T.sling); assert.ok(s.fight.sling);
  D.place(s, 2, 2); assert.equal(s.fight.hp, 99 - T.sling - 5, 'Volley 1st die');
  assert.ok(D.why(s, 5, 2).includes('2nd 5'), 'Volley wants the same number');
  D.place(s, 3, 2); assert.equal(s.fight.hp, 99 - T.sling - 5 - (5 + T.volley), 'Volley 2nd die: +4');
  assert.ok(D.why(s, 4, 3), 'v1.36.0 Smoke Bomb takes 1-2, not a 6');
  s.fight.dice[4].v = 2; D.place(s, 4, 3); assert.ok(s.fight.dodge, 'Smoke Bomb: dodge every hit');
  const n = s.dice; D.endTurn(s);
  assert.equal(s.fight.dice.length, n + 1, 'Sling Stone: one more die next turn');
  assert.equal(s.hp, 20, 'no hit landed (Smoke Bomb)');
  D.endTurn(s); assert.equal(s.fight.dice.length, n, 'only the next turn');
  s = make(['quiver', 'magic'], [5, 2, 4, 6]);
  D.place(s, 0, 0); s.fight.block = 6;
  D.place(s, 1, 1); assert.equal(s.fight.hp, 94, 'Steel Arrow: 5 through Guard'); assert.equal(s.fight.block, 6);
  D.endTurn(s);
  assert.ok(s.fight.dice.some((x) => x.aim && x.v === 5), 'Big Quiver: the 5 comes back next turn');
  s = make(['magic'], [4]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 4, 'Fire Arrow row: half +2'); assert.equal(s.fight.burn, 2);
  s = make(['magic'], [6]); D.place(s, 0, 0); assert.equal(s.fight.hp, 97, 'v1.33.0 Acid Arrow: deal 2'); assert.equal(s.fight.corrode, 2, 'Acid Arrow: Corrode +2');
  assert.equal(D.magicRow(1), 0); assert.equal(D.magicRow(3), 1); assert.equal(D.magicRow(6), 2);
});

test('v1.23.1 Slow Crank: a curse on every Crossbow run; 1 fewer die on turn 1 of each fight', () => {
  for (const c of ['RAX-48213', 'R3AX-48213', 'RZAX-261205']) assert.deepEqual(D.newRun(c).arts, ['crank'], c);
  for (const c of ['RAS-48213', 'RAL-48213', 'RAA-48213', 'RS-48213', 'RX-48213'].filter((c) => D.parseCode(c))) assert.ok(!D.newRun(c).arts.includes('crank'), c);
  assert.ok(D.ARTS.crank.curse && D.ART_IDS.indexOf('crank') < 0, 'a curse, never offered');
  const x = D.newRun('RAX-48213'), sx = D.newRun('RAS-48213');
  D.enter(x, 0); D.enter(sx, 0);
  assert.equal(x.fight.dice.length, x.dice - 1, 'turn 1: one fewer die');
  // Same code, same rolls: the dice it does roll match the same faces without the curse.
  assert.deepEqual(x.fight.dice.map((d) => d.v), sx.fight.dice.slice(0, x.dice - 1).map((d) => d.v));
  x.hp = 99; D.endTurn(x);
  assert.equal(x.fight.dice.length, x.dice, 'turn 2: all dice');
});

test('it_f091cdc6 Short Bow: every die it takes deals 1 at least; only Weak and the foe take a shot to 0', () => {
  const shot = (v, weak) => {
    const s = D.newRun('RAS-48213'); D.enter(s, 0);   // a fresh player: no tree, Short Bow- (takes 1-3)
    const f = s.fight; f.foe = 'rat'; f.step = 0; f.dice = [{ v, on: -1 }]; f.hp = f.max = 99; f.block = 0; f.weak = weak || 0;
    const r = D.place(s, 0, 0); assert.ok(r.ok, r.msg); return 99 - f.hp;
  };
  assert.equal(shot(1), 1, 'fresh player, a 1 deals 1 (1 - 2, at least 1)');
  assert.equal(shot(2), 1, 'a 2 deals 1');
  assert.equal(shot(3), 1);
  assert.equal(shot(1, 1), 0, 'Weak 1 after the bow floor: 1 - 1 = 0');
});

test('v1.23.1 Short Bow (+1, cut again in v1.25.0), Split Arrow rests 1 turn', () => {
  // v1.25.0: the +1 is gone again (too strong with the boss upgrades).
  assert.equal(D.card({ id: 'short' }).text, 'Deal {v}\u22122, at least 1, twice a turn', 'v1.132.0: the Short Bow shot -2; it_f091cdc6: at least 1');
  assert.ok(!D.CARDS.short.up, 'v1.56.0: paths in place of the flat + (was three times a turn)');
  assert.equal(D.BOW_PLUS.short, -2, 'v1.132.0 weapon pass (ruling it_337dc434)');
  assert.equal(D.card({ id: 'split' }).rest, 1, 'Split Arrow says: rests 1 turn');
  assert.equal(D.card({ id: 'dodge' }).name, 'Duck', 'Dodge is shown as Duck (id kept)');
});

test('v1.24.0 card types: every card and its + has 1 or 2 known types; the mixed ones', () => {
  const mixed = {};
  for (const id of Object.keys(D.CARDS)) for (const up of [false, true]) {
    const t = D.cardTypes({ id, up });
    assert.ok(t.length >= 1 && t.length <= 2, id);
    assert.ok(t.every((x) => D.TYPES[x]), id + ': ' + t);
    assert.equal(new Set(t).size, t.length, id);
    assert.equal(t[0], D.CARDS[id].kind, id + ': the first type is the main one');
    if (t.length > 1) mixed[id + (up ? '+' : '')] = t.join('+');
  }
  assert.deepEqual(mixed, { 'spear': 'atk+def', 'spear+': 'atk+def', 'bow': 'atk+def', 'bow+': 'atk+def', 'fang': 'atk+def', 'fang+': 'atk+def', 'thorns': 'def+atk', 'thorns+': 'def+atk', 'dual+': 'atk+def',
    'long': 'atk+def', 'long+': 'atk+def', 'sling': 'atk+util', 'sling+': 'atk+util', 'siphon': 'atk+def', 'siphon+': 'atk+def',
    // v1.28.0 Guardian
    'tower': 'def+atk', 'tower+': 'def+atk', 'spiked': 'def+atk', 'spiked+': 'def+atk', 'bash': 'atk+def', 'bash+': 'atk+def',
    'taunt': 'def+atk', 'taunt+': 'def+atk', 'bramble': 'def+atk', 'bramble+': 'def+atk',
    // v1.30.0 Mage
    'flame': 'def+atk', 'flame+': 'def+atk',
    // v1.37.0 Archer Weak cards
    'snag': 'atk+def', 'snag+': 'atk+def', 'burr': 'atk+def', 'burr+': 'atk+def',
    // v1.33.0 split and two-dice cards
    'forkaxe': 'atk+def', 'forkaxe+': 'atk+def', 'horn': 'util+def', 'horn+': 'util+def', 'lowwall': 'def+atk', 'lowwall+': 'def+atk',
    'spikebash': 'atk+def', 'spikebash+': 'atk+def', 'focus': 'util+def', 'focus+': 'util+def',
    // v1.71.0 Fire Sword cards
    'hotguard': 'atk+def', 'hotguard+': 'atk+def',
    // v1.94.0 the Armsmaster's Sap
    'usap': 'def+atk', 'usap+': 'def+atk',
    // v1.95.0 Shake Off, Slip Free
    'shake': 'def+util', 'shake+': 'def+util', 'slip': 'def+util', 'slip+': 'def+util' });
  assert.deepEqual(['sword', 'shield', 'cleaver', 'dodge', 'magic', 'mark'].map((id) => D.cardTypes(id).join()), ['atk', 'def', 'util', 'def', 'atk', 'util']);
  assert.equal(D.typesText({ id: 'thorns' }), 'Defense and Attack');
});

test('v1.24.0 gear order: move on the map or at a camp, never in a fight; saved; drop and take keep it', () => {
  const s = D.newRun('RS-48213');
  assert.deepEqual(D.gearOrder(s), [0, 1, 2, 3]);
  assert.equal(D.moveGear(s, 3, 0), false, 'v1.25.0: the locked Sword stays first');
  assert.ok(D.moveGear(s, 3, 1), 'Torch second');
  assert.ok(D.moveGear(s, 2, 3));
  assert.deepEqual(s.order, [0, 3, 2, 1]);
  assert.equal(D.moveGear(s, 1, 9), false); assert.equal(D.moveGear(s, 1, 1), false);
  // The gear itself is in the order you got it, so offers and rolls do not move.
  assert.deepEqual(s.gear.map((g) => g.id), ['sword', 'shield', 'cleaver', 'torch']);
  // Saved and loaded.
  const back = D.restore(clone(s));
  assert.deepEqual(back.order, [0, 3, 2, 1]); assert.equal(back.v, D.SAVE_V);
  // A v2 save (v1.23) loads with the order it had; a broken order is mended.
  const old = clone(D.newRun('RAL-48213')); old.v = 2; delete old.order;
  assert.deepEqual(D.restore(old).order, [0, 1, 2, 3, 4]);
  assert.deepEqual(D.restore(Object.assign(clone(s), { order: [2, 2, 'x', 7] })).order, [0, 2, 1, 3], 'mended, the locked weapon first');
  // Not in a fight.
  D.enter(s, 0);
  assert.equal(D.cantMoveGear(s), 'Not in a fight.');
  assert.equal(D.moveGear(s, 0, 1), false);
  // A new card goes last; dropping one keeps the rest in place.
  const t = D.newRun('RS-48213'); t.phase = 'reward'; t.at = 1; t.path = [[0, 1]];
  t.order = [0, 3, 2, 1];
  t.offer = [{ t: 'gear', id: 'hammer' }]; assert.ok(D.take(t, 0));
  assert.deepEqual(t.order.map((i) => t.gear[i].id), ['sword', 'torch', 'cleaver', 'shield', 'hammer']);
  t.gear.push({ id: 'spear', up: false }); t.order = D.gearOrder(t);
  t.phase = 'reward'; t.offer = [{ t: 'gear', id: 'bow' }];
  assert.equal(D.take(t, 0, 0), false, 'v1.25.0: never drop the locked Sword');
  assert.ok(D.take(t, 0, 1), 'drop the Shield for the Bow');
  assert.deepEqual(t.order.map((i) => t.gear[i].id), ['sword', 'torch', 'cleaver', 'hammer', 'spear', 'bow']);
  // Camp upgrades come from the order you got the cards, not the order you see them.
  const G = D.GATE; D.GATE = [0, 0, 0];
  try {
    let seen = 0;
    for (let i = 0; i < 40 && seen < 5; i++) {
      const code = 'RS-' + String(i * 7).padStart(5, '0'), m = D.mapOf(D.newRun(code));
      const n = upperOf(m).find((k) => m.types[k] === 'rest');
      if (n == null) continue;
      const p = D.prev(m, n)[0], offers = [];
      for (const order of [null, [0, 3, 2, 1]]) {
        const x = D.newRun(code); x.gold = 40; x.at = p; x.path = [[p]];
        if (order) x.order = order;
        assert.ok(D.enter(x, n), code);
        offers.push(JSON.stringify(x.offer));
      }
      assert.equal(offers[0], offers[1], code + ': the same camp offers');
      seen++;
    }
    assert.ok(seen >= 3);
  } finally { D.GATE = G; }
});

// v1.25.0: what 100 codes per prefix make (maps, foes, the first 3 turns of dice, fight/elite/chest/boss
// offers; camps left out), at levels 0 and 2. These are the v1.24.0 numbers (56f9f64): v1.25.0 changed
// only camps (the locked weapon, see below) and level 3+ picks (2 of the same 3). Replaces the v1.24.0 RAL- pin.
// undo: show a v1.25.0 class artifact pick as the +5 health it replaced (so the v1.24.0 numbers still pin the rest).
function codePrint(D, prefix, lvls, camps, undo) {
  const G = D.GATE; D.GATE = [0, 0, 0];
  let h = 2166136261;
  const eat = (o) => { const t = JSON.stringify(o); for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } };
  try {
    for (let i = 0; i < 100; i++) {
      for (const lv of lvls) {
        const code = 'R' + lv + prefix + '-' + String(i * 41).padStart(5, '0'), seed = D.parseCode(code).seed, sides = D.sides(D.newRun(code));
        for (let f = 1; f <= 3; f++) {
          const m = D.floorMap(seed, f, +lv || 0); eat(m);
          for (let n = 0; n <= m.boss; n++) for (let t = 1; t <= 3; t++) for (let d = 0; d < 6; d++) eat(D.roll(seed, f, n, t, d, 0, sides));
          for (let n = 1; n <= m.boss; n++) {
            if (!camps && m.types[n] === 'rest') continue;
            const r = D.newRun(code);
            r.floor = f; r.path = [[], [], []]; r.cleared = [[], [], []]; r.keys = 1; r.gold = 20;
            const p = D.prev(m, n)[0]; r.at = p; r.path[f - 1] = [p];
            if (!D.enter(r, n)) continue;
            if (r.phase === 'fight') {
              eat([r.fight.foe, r.fight.hp, r.fight.step]);
              r.fight.hp = 1; r.fight.block = 0;
              r.fight.dice[0].v = [6, 5, 4, 3].find((v) => D.fits(D.needOf(r, 0), v));
              D.place(r, 0, 0);
              if (r.phase === 'fight' && r.fight.mana != null) { r.fight.burn = 1; D.endTurn(r); }   // v1.30.0: the Mage's card 1 is its well
            }
            eat([r.phase, undo && r.offer ? r.offer.map((o) => (o.t === 'art' && D.ARTS[o.id] && D.ARTS[o.id].cls ? { t: 'heart' } : o)) : r.offer]);
          }
        }
      }
    }
  } finally { D.GATE = G; }
  return h;
}
// v1.31.0: guard and traits (and less gold) changed what every code makes. The v1.24.0 numbers were S/D/L [442325263, 4127031095],
// F [1653824927, 1849982595], bows [2444076932, 3253537474]. The Crossbow differs from the other bows now: it goes through guard.
// v1.86.0: Dual Swords- takes 1-2 (was 1-3), so RD- codes print other first fights (was D: [3931339071, 216547661]).
// v1.91.1 Swift (no opening move: the foe's step and your health on entering stay) moved every print (was '' / S / L
// [3931339071, 216547661], D [2080107306, 2580689814], F [2813869798, 4082849854], AS / AL / AA [3704992838, 753862333], AX [3725436400, 3346463831]).
const V124_PRINT = { '': [1342205242, 2475714794], S: [1342205242, 2475714794], D: [4182611178, 1588591151], L: [1342205242, 2475714794], F: [1229723110, 3322601453], AS: [2479203153, 2740291770], AL: [2479203153, 2740291770], AX: [2945747536, 2647178965], AA: [2479203153, 2740291770] };   // v1.173.0 map 4 (was '' S L [4074430365, 2566355010], D [3543709314, 1394108435], F [2880377082, 3905746227], AS AL AA [3350342878, 2189597304], AX [4082040186, 3029190126])   // v1.93.0 new bosses: level 2 codes print other floor 2 bosses (was { '': [4074430365, 2368583356], S: [4074430365, 2368583356], D: [3543709314, 1176861995], L: [4074430365, 2368583356], F: [2880377082, 1175255897], AS: [3350342878, 1654648720], AL: [3350342878, 1654648720], AX: [4082040186, 2402027038], AA: [3350342878, 1654648720] })   // v1.78.0: level 2 codes meet the new foes (the level 0 halves unchanged)   // v1.40.0: branching floor maps (pre-alpha: codes make other maps). v1.37.0: Archer pool + 4 Weak cards (v1.35.0: AS 2363820338 / 276432906, AX 2030500252 / 1573251519)
test('v1.25.0 pinned: every class and weapon makes the same maps, foes, dice and offers as v1.24.0 (camps aside)', () => {
  assert.deepEqual(Object.fromEntries(Object.keys(V124_PRINT).map((p) => [p, [codePrint(D, p, [''], false, true), codePrint(D, p, ['2'], false, true)]])), V124_PRINT);
});

// The v1.24.0 camp draw, done by hand: every card not upgraded, the weapon too, picked by the seed.
function v124CampDraws(s) {
  const r = Run.stream(Run.mix(s.seed, 4, s.floor, s.at)), can = [], out = [];
  s.gear.forEach((g, i) => { if ((!g.up || i === 0) && !D.CARDS[g.id].quest) can.push(g.id); });   // v1.39.0: quest items (Torch) have no +
  while (can.length) out.push(can.splice(Math.floor(r() * can.length), 1)[0]);
  return out;
}
test('v1.25.0 camps: the locked weapon is never offered; a draw that hits it shows the next draw (or Train)', () => {
  const G = D.GATE; D.GATE = [0, 0, 0];
  let camps = 0, changed = 0, toTrain = 0;
  try {
    for (const p of ['S', 'L', 'AL']) for (let i = 0; i < 200; i++) {
      const code = 'R' + p + '-' + String(i * 37).padStart(5, '0'), seed = D.parseCode(code).seed;
      for (let f = 1; f <= 3; f++) {
        const m = D.floorMap(seed, f, 0);
        for (let n = 1; n < m.boss; n++) {
          if (m.types[n] !== 'rest') continue;
          const s = D.newRun(code);
          s.floor = f; s.path = [[], [], []]; s.cleared = [[], [], []]; s.gold = 20;
          s.at = parentOf(s, n);
          if (f > 1) s.gear[0].up = f === 3 ? 2 : true;   // what the bosses gave
          assert.ok(D.enter(s, n));
          const ups = s.offer.filter((o) => o.t === 'up').map((o) => o.id), all = v124CampDraws(s);
          const old = all.slice(0, 2), now = all.filter((id) => id !== s.weapon).slice(0, 2);
          assert.deepEqual(ups, now, code + ' floor ' + f);
          assert.ok(!ups.includes(s.weapon));
          camps++;
          if (old.join() !== now.join()) { changed++; if (now.length < 2) toTrain++; }
        }
      }
    }
  } finally { D.GATE = G; }
  console.log('v1.25.0 camps: ' + changed + ' of ' + camps + ' camp offers changed (' + toTrain + ' of them show 1 upgrade + Train)');
  assert.deepEqual([camps, changed, toTrain], CAMP_CHANGES);
});

test('v1.25.0 level 3+: rewards, chests and bosses show the first 2 of the 3 the seed makes; camps keep theirs', () => {
  const G = D.GATE; D.GATE = [0, 0, 0];
  let seen = 0;
  try {
    for (const p of ['S', 'AL']) for (let i = 0; i < 60; i++) {
      const num = String(i * 53).padStart(5, '0');
      for (let f = 1; f <= 3; f++) for (let n = 0; n < 9; n++) {
        const go = (lv) => {
          const r = D.newRun('R' + lv + p + '-' + num);
          r.floor = f; r.path = [[], [], []]; r.cleared = [[], [], []]; r.keys = 1; r.gold = 20;
          if (n) { r.at = parentOf(r, n); r.path[f - 1] = [r.at]; }
          if (!D.enter(r, n)) return null;
          if (r.phase === 'fight') { r.fight.hp = 1; r.fight.block = 0; delete r.fight.dice[0].stuck; r.fight.dice[0].v = D.fits(D.needOf(r, 0), 6) ? 6 : 5; D.place(r, 0, 0); }
          return r;
        };
        const a = go('2'), b = go('3');
        if (!a || !a.offer || !a.offer.length || !b) continue;
        // v1.89.0: level 3 has one more elite a floor (a room can differ) and no re-roll pick (a heart, as level 5 had).
        const ma = D.mapOf(a), mb = D.mapOf(b);
        if (ma.types[n] !== mb.types[n] || ma.foes[n] !== mb.foes[n]) continue;
        if (a.phase === 'rest') { assert.deepEqual(b.offer, a.offer, 'camps: the same'); continue; }
        assert.deepEqual(b.offer, a.offer.slice(0, 2).map((o) => o.t === 'reroll' ? { t: 'heart' } : o), p + num + ' f' + f + ' n' + n);
        assert.ok(b.offer.length === 2);
        seen++;
      }
    }
  } finally { D.GATE = G; }
  assert.ok(seen > 300, 'rooms ' + seen);
  assert.equal(D.lvl(3).rule, 'No re-rolls. Rewards and chests show 2 picks, not 3. A boss heals you to 80%, an elite 7. Elites hit 2 harder, and each floor has one more elite. Each boss gets up once more with a quarter of its health.');   // v1.89.0: + the old levels 4 and 5
  assert.deepEqual(D.levelSum(3), ['foes +20% health', 'camps heal half', 'no re-rolls', '2 reward picks, not 3', 'a boss heals to 80%, an elite 7', 'elites hit +4, 2 elites a floor', 'bosses get up once (1/4 health, hits +1)', 'traits: fights 2, elites 2, bosses 1 boss trait + 2']);   // v1.89.0 (was 6 lines; the old level 5's 8)
  assert.deepEqual(D.levelSum(5), D.levelSum(3), 'an old 5 reads as 3');
});

test('v1.25.0 Long Sword: deal the die, block the rest of 5 (+ 6, ++ 7); a 1 throws it (no block)', () => {
  // v1.56.0: + and ++ are paths; an old + plays Square Stance (deal 1 more; ++: block the rest of 6).
  for (const [up, tot, add] of [[false, 5, 0], [true, 5, 1], [2, 6, 1]]) {
    for (let v = 2; v <= 5; v++) {
      const s = fightAt('RL-48213', [v], 'rat', 0); s.gear[0].up = up;
      assert.equal(D.preview(s, 0, 0), 'Deal ' + (v + add) + (tot - v ? ', block ' + (tot - v) : ''), 'preview ' + up + ' ' + v);
      const ev = D.place(s, 0, 0).ev;
      assert.equal(ev[0].n, v + add);
      assert.equal(s.fight.pBlock, tot - v, 'block ' + up + ' ' + v);
    }
    const s = fightAt('RL-48213', [6, 1], 'rat', 0); s.gear[0].up = up;
    assert.ok(D.why(s, 0, 0), 'a 6 never fits');
    assert.deepEqual(D.place(s, 1, 0).ev, [{ k: 'dmg', n: 6 }, { k: 'throw' }], 'a 1 throws: no split block');
    assert.equal(s.fight.pBlock, 0); assert.ok(s.fight.dodge && s.fight.thrown[0]);
  }
  // Clumsy takes 1 off the block, Weak 1 off the hit; the preview says so.
  const s = fightAt('RL-48213', [4], 'rat', 0); s.fight.weak = 1; s.fight.clumsy = 1;
  assert.equal(D.preview(s, 0, 0), 'Deal 3 (Weak \u22121), block 0 (Clumsy \u22121)');
  assert.deepEqual(D.card({ id: 'long', up: 2 }).name, 'Long Sword++');
});

test('v1.25.0 ++ forms of every starting weapon', () => {
  // v1.56.0: ++ is the weapon's path + its up2 (the v1.56.0 path tests check each one); the old flat ++ is gone.
  ALL_WEAPONS().forEach((w) => { for (const k of ['A', 'B']) assert.equal(D.card({ id: w.id, up: 2, path: k }).name, w.name + '++'); });
  // ++ is only for starting weapons; other cards read up: 2 as +.
  assert.equal(D.card({ id: 'shield', up: 2 }).name, 'Shield+');
});

test('v1.25.0 starting weapon: locked first, never dropped; + after the floor 1 boss, ++ after floor 2', () => {
  for (const code of ['RS-48213', 'RL-12345', 'RAX-48213', 'R-48213']) {
    const s = D.newRun(code);
    assert.ok(D.locked(s, 0) && !D.locked(s, 1), code);
    // Beat each boss.
    for (let f = 1; f <= 2; f++) {
      s.floor = f; s.phase = 'map'; s.at = D.mapOf(s).rows[4][0]; s.path[f - 1] = [s.at]; s.cleared[f - 1] = s.cleared[f - 1] || [];
      const G = D.GATE; D.GATE = [0, 0, 0];
      s.xp = D.XP_AT[s.xpN] - D.XP.boss; try { assert.ok(D.enter(s, bossOf(s))); } finally { D.GATE = G; }
      s.fight.hp = 1; s.fight.block = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = D.fits(D.needOf(s, 0), 4) ? 4 : 5;
      const ev = D.place(s, 0, 0).ev;
      // v1.33.0: it starts at '-': the floor 1 boss makes it plain, the floor 2 boss +.
      const want = D.CARDS[s.weapon].name + (f === 1 ? '' : '+');
      assert.ok(ev.some((e) => e.k === 'wup' && e.to === want), code + ' ' + want);
      assert.deepEqual(s.won.wup.to, want);
      assert.equal(D.upLv(s.gear[0]), f - 1);
      assert.ok(s.offer.every((o) => o.id !== s.weapon), 'no second copy');
      D.take(s, 1);
    }
    // A camp never offers it, even with no other card to upgrade.
    const G = D.GATE; D.GATE = [0, 0, 0];
    try {
      const c = D.newRun(code); c.gear.slice(1).forEach((g) => { g.up = true; }); c.gold = 99;
      const m = D.mapOf(c), n = upperOf(m).find((k) => m.types[k] === 'rest');
      if (n != null) { c.at = parentOf(c, n); c.path = [[c.at]]; D.enter(c, n); assert.deepEqual(c.offer.map((o) => o.t), ['rest', 'train']); }
    } finally { D.GATE = G; }
  }
  // Rewards never hold a starting weapon (the pools have none).
  for (const id of D.WEAPONS.concat(D.BOWS).map((w) => w.id)) assert.ok(![D.POOL, D.RARE, D.APOOL, D.ARARE].some((p) => p.includes(id)), id);
  // A v1.24 save past the floor 1 boss gets Sword+.
  const o = clone(plain(D.newRun('RS-48213'))); o.bosses = 1; o.floor = 2; o.v = 3;   // a v3 save had no '-'
  assert.equal(D.upLv(D.restore(o).gear[0]), 1);
  // A v1.24 save that dropped its weapon: no lock.
  const d = D.newRun('RS-48213'); d.gear.shift(); d.order = null;
  assert.equal(D.locked(d, 0), false);
  // The Gear list keeps it first.
  const g = D.newRun('RAL-48213'); g.order = [3, 2, 0, 1, 4];
  assert.deepEqual(D.gearOrder(g), [0, 3, 2, 1, 4]);
});

test('v1.25.0 Fury (Warrior, rules 2): +1 a hit (v1.37.0: blocked or not), at most 3, used by the next attack card, 0 each fight', () => {
  const at = (code, foe, step) => { const s = fightAt(code, [3, 3, 3, 3], foe, step); s.hp = s.maxHp = 99; s.fight.pBlock = 0; s.fight.add = 0; return s; };
  // Cave Bat 2 x 2: each hit on you counts. v1.37.0 (issue #5): blocked or not (was: only hits past your block).
  let s = at('RS-48213', 'bat', 0);
  assert.ok(s.fight.furyOk && s.fight.fury === 0);
  let ev = D.endTurn(s);
  assert.equal(s.fight.fury, 2, 'two hits through: +2');
  assert.deepEqual(ev.filter((e) => e.k === 'furyup'), [{ k: 'furyup', n: 2, total: 2 }]);
  s = at('RS-48213', 'bat', 0); s.fight.pBlock = 2; D.endTurn(s);
  assert.equal(s.fight.fury, 2, 'v1.37.0: block 2 stops the first hit, still +2');
  s = at('RS-48213', 'bat', 0); s.fight.pBlock = 4; D.endTurn(s);
  assert.equal(s.fight.fury, 2, 'v1.37.0: all blocked, still +2');
  s = at('RS-48213', 'bat', 0); s.fight.evade = true; D.endTurn(s);
  assert.equal(s.fight.fury, 1, 'v1.37.0: a Duck stops one hit: +1');
  s = at('RS-48213', 'bat', 0); s.fight.dodge = true; D.endTurn(s);
  assert.equal(s.fight.fury, 0, 'dodged: no Fury');
  // Cap 3.
  s = at('RS-48213', 'bat', 0); D.endTurn(s); D.endTurn(s); D.endTurn(s);
  assert.equal(s.fight.fury, 3, 'at most 3');
  // Used once: the next attack card adds it, then it is 0. Shield (defense) does not use it.
  s = at('RS-48213', 'rat', 0); s.fight.fury = 2;
  const sh = s.gear.findIndex((g) => g.id === 'shield');
  D.place(s, 0, sh); assert.equal(s.fight.fury, 2, 'Shield keeps Fury');
  assert.equal(D.preview(s, 1, 0), 'Deal 5 (Fury +2)');
  ev = D.place(s, 1, 0).ev;
  assert.deepEqual(ev.filter((e) => e.k === 'fury' || e.k === 'dmg'), [{ k: 'fury', n: 2 }, { k: 'dmg', n: 5 }], 'Sword 3 + Fury 2');
  assert.equal(s.fight.fury, 0);
  s.fight.uses = {}; D.place(s, 2, 0); assert.equal(s.fight.hp, 99 - 5 - 3, 'the next hit has no Fury');
  // Dual Swords: on the first hit only. Fire Sword: deals it as a hit. Thorn Shield counts.
  s = at('RD-48213', 'rat', 0); s.fight.fury = 3; D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 3 - 3 - 3, 'Dual: 3+3, Fury once');
  s = at('RF-48213', 'rat', 0); s.fight.dice = [{ v: 4, on: -1 }]; s.fight.fury = 2; D.place(s, 0, 0);
  assert.deepEqual([s.fight.hp, s.fight.burn], [97, 2], 'Fire Sword: burn 2 and Fury 2 as a hit');
  s = at('RS-48213', 'rat', 0); s.gear.push({ id: 'thorns', up: false }); s.fight.dice = [{ v: 2, on: -1 }]; s.fight.fury = 1;
  D.place(s, 0, s.gear.length - 1); assert.deepEqual([s.fight.hp, s.fight.pBlock, s.fight.fury], [96, 2, 0], 'Thorn Shield: 2 +1');
  // Long Sword throw takes it too.
  s = at('RL-48213', 'rat', 0); s.fight.dice = [{ v: 1, on: -1 }]; s.fight.fury = 3; D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 9);
  // Reset each fight: a new fight starts at 0.
  s = D.newRun('RS-48213'); D.enter(s, 0); s.fight.fury = 3;
  D.startFight(s, 'rat', 0, false, false); assert.equal(s.fight.fury, 0, 'a new fight: 0');
  // Not in rules 1 (R-, R3-, RZ-), not for the Archer, not in the practice fight.
  for (const code of ['R-48213', 'R3-48213', 'RZ-48213', 'RAS-48213']) {
    s = at(code, 'bat', 0); D.endTurn(s);
    assert.ok(!s.fight.furyOk && !s.fight.fury, code + ': no Fury');
  }
  s = D.tutorial(); assert.ok(!s.fight.furyOk);
  // A save keeps it.
  s = at('RS-48213', 'bat', 0); D.endTurn(s);
  const back = D.restore(JSON.parse(JSON.stringify(s)));
  assert.ok(back); assert.equal(back.fight.fury, 2);
});

test('v1.25.0 class artifacts: Battle Drum (Fury x2), Prism Quiver (aimed die 1 up or down); offered only to their class', () => {
  // Battle Drum: each Fury stack is +2 (3 stacks: +6).
  let s = fightAt('RS-48213', [3, 3, 3, 3], 'rat', 0); s.arts.push('drum'); s.fight.fury = 3;
  assert.equal(D.furyDmg(s), 6);
  assert.equal(D.preview(s, 0, 0), 'Deal 9 (Fury +6)');
  D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 9); assert.equal(s.fight.fury, 0);
  s = fightAt('RS-48213', [6, 6, 6, 6], 'bat', 0); s.arts.push('drum'); s.hp = s.maxHp = 99; s.fight.add = 0; s.fight.pBlock = 0;
  const up = D.endTurn(s).find((e) => e.k === 'furyup'); assert.deepEqual([s.fight.fury, up.total], [2, 4], '2 stacks, +4');
  // Prism Quiver: an aimed die can be 1 lower, the same or 1 higher (1-6), set before you place it.
  for (const [v, want] of [[1, [1, 2]], [3, [2, 3, 4]], [6, [5, 6]]]) {
    s = archerAt('RAS-48213', [2, 2, 2, 2]); s.arts.push('prism'); s.fight.aimV = v; s.hp = 50; D.endTurn(s);
    const d = s.fight.dice.findIndex((x) => x.aim);
    assert.deepEqual(D.prismChoices(s, d), want, 'a ' + v);
    assert.equal(D.prismSet(s, d, v === 6 ? 7 : 0), false, 'never past 1-6');
    assert.ok(D.prismSet(s, d, want[0])); assert.equal(s.fight.dice[d].v, want[0]);
    assert.ok(D.prismSet(s, d, want[want.length - 1]), 'can change again, from its own number'); assert.deepEqual(D.prismChoices(s, d), want);
  }
  s = archerAt('RAS-48213', [2, 2, 2, 2]); s.fight.aimV = 4; s.hp = 50; D.endTurn(s);
  assert.deepEqual(D.prismChoices(s, s.fight.dice.findIndex((x) => x.aim)), [], 'no Prism Quiver: no choice');
  s = archerAt('RAS-48213', [2, 2, 2, 2]); s.arts.push('prism');
  assert.deepEqual(D.prismChoices(s, 0), [], 'a rolled die: no choice');
  // Not in the seeded draw: D.ART_IDS is unchanged.
  assert.deepEqual(D.ART_IDS, ['rabbit', 'boots', 'spare', 'wolf', 'goldtooth', 'spyglass', 'edge', 'lantern', 'iron', 'keyring', 'campkit', 'bone']);
  // Offered only to its class, in place of a pick that would be +5 health: an artifact you hold, or the Lantern (Archer).
  const seen = { drum: 0, prism: 0, wrong: 0, r1: 0 };
  for (let i = 0; i < 200; i++) for (const pre of ['RS', 'RAS', 'R']) {
    const r = D.newRun(pre + '-' + String(i).padStart(5, '0'));
    r.arts = r.arts.concat(D.ART_IDS.slice(0, 4));   // hold some, so dupes come up
    r.floor = 1; r.at = D.mapOf(r).rows[4][0]; r.phase = 'map'; r.path = [[r.at], [], []]; r.cleared = [[], [], []];
    const G = D.GATE; D.GATE = [0, 0, 0];
    try { if (D.enter(r, bossOf(r))) { r.fight.hp = 1; r.fight.block = 0; delete r.fight.dice[0].stuck; r.fight.dice[0].v = [6, 5, 4, 3].find((v) => D.fits(D.needOf(r, 0), v)); D.place(r, 0, 0); } } finally { D.GATE = G; }
    for (const o of r.offer || []) if (o.t === 'art' && D.ARTS[o.id].cls) {
      if (pre === 'R') seen.r1++; else if (D.ARTS[o.id].cls !== r.cls) seen.wrong++; else seen[o.id]++;
    }
  }
  assert.equal(seen.wrong, 0, 'never to the other class'); assert.equal(seen.r1, 0, 'never on rules 1 codes');
  assert.ok(seen.drum > 0 && seen.prism > 0, JSON.stringify(seen));
});

// ---- v1.26.0: the Mage, Mute, Brace, rules 3 ----
// Mage codes pinned: maps, foes, dice and offers (camps too) at levels 0 and 2, per staff (codePrint above).
// v1.30.0 Mage rework (pre-alpha: Mage codes play the new Mage): d4 dice, each well its own kit, so new numbers.
// v1.31.0: guard and traits changed what Mage codes make (v1.30.0: MO [2420962937, 2862503461], MF [1529673955, 2399240133], MR [3353417701, 245833873], MS [4254387207, 16389587]).
// v1.91.1 Swift moved these (was MO [1260827292, 1944682574], MF [3006897033, 642081119], MR [1991543270, 4262009840], MS [245733086, 3231345640]).
const MAGE_PRINT = { MO: [3222897885, 1297811397], MF: [2360688009, 2910832759], MR: [1705743097, 2142493225], MS: [4227439083, 608150179] };   // v1.173.0 map 4 (was MO [520237177, 1706200490], MF [3344851710, 2993184459], MR [3234318185, 4070377018], MS [613682065, 697783418])   // v1.95.0 Shake Off, Slip Free and the Loose Knot in rules 3 offers (was { MO: [1162288770, 1262114645], MF: [301267437, 2030265242], MR: [4149057556, 968803079], MS: [1986112816, 1125465679] })   // v1.93.0 new bosses: level 2 codes print other floor 2 bosses (was { MO: [1162288770, 2975457351], MF: [301267437, 1061995234], MR: [4149057556, 3165642489], MS: [1986112816, 1155565793] })   // v1.78.0: level 2 codes meet the new foes (the level 0 halves unchanged)   // v1.62.0: an elite's 3rd pick is 'Notch a card', not +1 re-roll (v1.59.0: MO [1353989348, 2016000415], MF [2574401699, 2047586804], MR [3946227262, 2814159233], MS [651161398, 738062397]). v1.59.0: the Restless Die in the rules 3 draws (v1.43.0: MO [1732413928, 2551527269], MF [3519808009, 443835836], MR [2475817926, 1542394267], MS [3966926702, 3424010543]).
// v1.43.0: Ward is a quest item, no + at camps (v1.41.0: MO [1429153517, 218673716], MF [1189624364, 2116336487], MR [90920555, 4140168898], MS [1131018400, 469479733]). v1.41.0: 8 more artifacts in the rules 3 draws (v1.40.0: MO [3817514094, 229827235], MF [527193809, 895760150], MR [956262108, 2923216889], MS [1195921709, 2877966152]). v1.40.0: branching floor maps (pre-alpha: codes make other maps). v1.35.0 numbers
const mageAt = (code, dice, foe, step) => { const s = fightAt(code || 'RMO-48213', dice || [3, 3, 3, 3], foe, step); s.hp = s.maxHp = 50; s.fight.add = 0; return s; };
// v1.30.0: a well's kit differs; a card a test casts that the kit lacks is added at the end.
const ci = (s, id) => (gi(s, id) >= 0 ? gi(s, id) : (s.gear.push({ id, up: false }), s.gear.length - 1));
const castBy = (s, id) => D.cast(s, ci(s, id));
const addCard = (s, id, up) => { s.gear.push({ id, up: !!up }); return s.gear.length - 1; };

test('v1.26.0 codes: M + staff, N = rules 3 for Warrior and Archer; old codes keep their rules', () => {
  const p = (c) => { const x = D.parseCode(c); return x && [x.code, x.cls, x.weapon, x.rules, x.level]; };
  assert.deepEqual(p('RMO-48213'), ['RMO-48213', 'mage', 'oak', 3, 0]);
  assert.deepEqual(p('r2mf-261206'), ['R2MF-261206', 'mage', 'firestaff', 3, 2]);
  assert.deepEqual(p('R5MR-12345'), ['R3MR-12345', 'mage', 'rune', 3, 3], 'v1.89.0: an old level 5 code plays level 3');
  assert.deepEqual(p('RZMS-12345'), ['RZMS-12345', 'mage', 'storm', 3, D.ZEN]);
  assert.deepEqual(p('RSN-48213'), ['RSN-48213', 'warrior', 'sword', 3, 0]);
  assert.deepEqual(p('R3AXN-48213'), ['R3AXN-48213', 'archer', 'cross', 3, 3]);
  assert.deepEqual(p('RDN-48213'), ['RDN-48213', 'warrior', 'dual', 3, 0]);
  // Old forms: rules 1 and 2, as before.
  assert.deepEqual(p('R-48213'), ['R-48213', 'warrior', 'sword', 1, 0]);
  assert.deepEqual(p('R3-48213'), ['R3-48213', 'warrior', 'sword', 1, 3]);
  assert.deepEqual(p('RZ-48213'), ['RZ-48213', 'warrior', 'sword', 1, D.ZEN]);
  for (const c of ['RS', 'RD', 'RL', 'RF', 'RAS', 'RAL', 'RAX', 'RAA']) assert.equal(D.parseCode(c + '-48213').rules, 2, c);
  // Refused: N with no weapon or on a Mage code; a staff letter without the M; bad staff letters.
  for (const c of ['RN-48213', 'R3N-48213', 'RMON-48213', 'RMX-48213', 'RM-48213', 'RO-48213', 'RMA-48213', 'RNS-48213']) assert.equal(D.parseCode(c), null, c);
  // Making codes: the page passes D.RULES_NOW (3); without it the old forms.
  const d = new Date(2026, 11, 6);
  assert.equal(D.RULES_NOW, 3);
  assert.equal(D.dailyCode(d, 0, 'sword', 3), 'RSN-261206');
  assert.equal(D.dailyCode(d, 2, 'cross', 3), 'R2AXN-261206');
  assert.equal(D.dailyCode(d, 0, 'oak', 3), 'RMO-261206');
  assert.equal(D.dailyCode(d, 1, 'storm'), 'R1MS-261206', 'a Mage code needs no N');
  assert.equal(D.dailyCode(d, 0, 'sword'), 'RS-261206');
  assert.equal(D.dailyCode(d), 'R-261206');
  assert.match(D.randomCode(() => 0.5, 3, 'longbow', 3), /^R3ALN-\d{5}$/);
  // Share text and a pasted result read the new forms.
  const s = D.newRun('R2MF-48213'); s.phase = 'over'; s.over = { won: false, floor: 2, score: 900 }; s.elapsed = 61000;
  const t = D.shareText(s);
  assert.ok(t.startsWith('Pip Climb \u00b7 Level 2 \u00b7 Mage \u00b7 Fire Well'), t);
  assert.equal(D.parseResult(t).code, 'R2MF-48213');
  const w = D.newRun('RSN-48213'); w.phase = 'over'; w.over = { won: true, floor: 3, score: 3000 };
  assert.equal(D.parseResult(D.shareText(w)).code, 'RSN-48213');
  assert.equal(D.parseResult(D.shareText(Object.assign(D.newRun('RAX-48213'), { phase: 'over', over: { won: true, floor: 3, score: 5 } }))).code, 'RAX-48213');
});

test('v1.26.0 pinned: rules 3 codes make the same maps, foes, dice and offers as rules 2 (Brace aside); Mage codes pinned', () => {
  // Rules 3 Warrior and Archer codes: same as the same code without the N, once a Brace pick is shown as what
  // rules 2 draws there (the draws are the same; only Brace was added at the end of the artifact list).
  const strip = (o) => o && o.map((x) => (x.t === 'art' && x.id === 'brace' ? { t: 'art3' } : x));
  for (const w of ['S', 'D', 'L', 'F', 'AS', 'AL', 'AX', 'AA']) {
    for (let i = 0; i < 40; i++) {
      const a = 'R' + w + '-' + String(i * 53).padStart(5, '0'), b = 'R' + w + 'N-' + String(i * 53).padStart(5, '0');
      const ra = D.newRun(a), rb = D.newRun(b);
      for (let f = 1; f <= 3; f++) assert.deepEqual(D.floorMap(ra.seed, f, 0), D.floorMap(rb.seed, f, 0));
      D.enter(ra, 0); D.enter(rb, 0);
      assert.deepEqual(ra.fight.dice, rb.fight.dice, a);
      assert.equal(ra.fight.hp, rb.fight.hp);
    }
  }
  // The artifact draw: rules 3 picks from D.ART_IDS3, which is D.ART_IDS + Brace; where rules 2 shows an artifact, rules 3
  // shows the same one or Brace. Counted over elites, chests and bosses: nothing else differs.
  let same = 0, brace = 0, other = 0, fresh = 0;
  for (let i = 0; i < 60; i++) for (const w of ['S', 'AX']) {
    const code = String(i * 41).padStart(5, '0');
    for (let f = 1; f <= 3; f++) for (const kind of ['elite', 'chest', 'boss', 'fight']) {
      const mk = (c) => { const s = D.newRun(c); s.floor = f; s.at = 4; return s; };
      const A = mk('R' + w + '-' + code), B = mk('R' + w + 'N-' + code);
      const oa = D._offer(A, kind), ob = D._offer(B, kind);
      // v1.62.0: rules 3 elites show 'Notch a card' where rules 2 shows +1 re-roll (or +5 health at the re-roll cap).
      oa.forEach((o, k) => { const x = ob[k]; if (JSON.stringify(o) === JSON.stringify(x)) same++; else if (x.t === 'art' && x.id === 'brace' || o.t === 'art' && x.t === 'art') brace++; else if (kind === 'elite' && x.t === 'notch' && (o.t === 'reroll' || o.t === 'heart')) same++; else if (x.t === 'gear' && (x.id === 'shake' || x.id === 'slip')) fresh++; else other++; });   // v1.95.0: a gear pick's place can be Shake Off / Slip Free
    }
  }
  assert.equal(other, 0, 'only artifact picks can differ');
  assert.ok(same > 1000 && brace > 0 && fresh > 0, same + ' / ' + brace + ' / ' + fresh);
  // v1.33.0: rules 3 draws also add Pebble Pouch and Early Die after Brace.
  assert.ok(!D.ART_IDS.includes('brace') && D.ART_IDS3.slice(D.ART_IDS.length).join() === 'brace,pebble,early,' + D.ARTS41.join() + ',restless', 'rules 1 and 2 draws unchanged');   // v1.41.0 + 8, v1.59.0 + 1
  void strip;
  // Mage codes: the numbers v1.26.0 makes, pinned.
  assert.deepEqual(Object.fromEntries(Object.keys(MAGE_PRINT).map((p) => [p, [codePrint(D, p, [''], true), codePrint(D, p, ['2'], true)]])), MAGE_PRINT);
});

// ---- v1.30.0: the Mage rework (d4 dice, wells, Shock, Chill, Fireball at full mana, Fire Coat, Cold Crack, Recast half) ----
test('v1.30.0 Mage start: 18 health, 5 dice of 1-4, the well locked first with its kit; Storm Well has Blood Price', () => {
  const k = D.cls('mage');
  assert.equal(k.hp, 20, 'v1.132.0: 20 (was 18)'); assert.equal(k.open, 2); assert.equal(k.dice, 5); assert.equal(k.sides, 4);
  const kits = { O: ['oak', 'arc', 'lance', 'ward'], F: ['firestaff', 'fireball', 'flame', 'ward'], R: ['rune', 'chill', 'lance', 'ward'], S: ['storm', 'spark', 'arc', 'ward'] };
  for (const ch in kits) {
    const o = D.newRun('RM' + ch + '-48213');
    assert.deepEqual(o.gear.map((g) => g.id), kits[ch], ch);
    assert.equal(o.dice, 5); assert.ok(D.locked(o, 0)); assert.ok(D.card(o.gear[0]).well);
    assert.deepEqual(o.arts, ch === 'S' ? ['blood'] : []);
  }
  assert.deepEqual(D.STAFFS.map((w) => [w.ch, w.name, w.open]), [['O', 'Oak Well', -1], ['F', 'Fire Well', 0], ['R', 'Rune Well', 1], ['S', 'Storm Well', 2]]);
  assert.deepEqual(['spark', 'hex', 'chill', 'echo', 'flame', 'shatter', 'fireball'].map((id) => D.CARDS[id].name), ['Jolt', 'Sap', 'Cold Hand', 'Recast', 'Fire Coat', 'Cold Crack', 'Fireball']);
  assert.ok(!D.CARDS.barrier && !D.CARDS.well, 'Barrier and the Mana Well card are gone');
  for (const id of ['oak', 'storm', 'spark', 'chill', 'echo', 'focus', 'flame', 'shatter']) assert.equal(D.cardCls(id), 'mage', id);
  assert.deepEqual(['spark', 'overload', 'fireball', 'echo', 'oak'].map((id) => D.costText({ id })), ['3 mana', 'all mana', 'full mana', 'half', 'any']);
  // A spell takes no die; the well takes any.
  const s = mageAt();
  assert.match(D.why(s, 0, ci(s, 'spark')), /spell/);
  assert.equal(D.why(s, 0, 0), '');
  // Every Mage card that takes a die fits 1-4.
  for (const id of [...D.MPOOL, ...D.MRARE, ...D.STAFFS.map((w) => w.id)]) {
    for (const up of [false, true]) { const c = D.card({ id, up }); if (c.need) assert.ok([1, 2, 3, 4].some((v) => D.fits(c.need, v)), id); }
  }
});

test('v1.30.0 d4: Mage dice roll 1-4 (every face, re-rolls too); Warrior and Archer still 1-6', () => {
  const seen = new Set(), seenW = new Set();
  for (let i = 0; i < 60; i++) {
    const n = String(i * 77).padStart(5, '0');
    const m = D.newRun('RMO-' + n); D.enter(m, 0);
    assert.equal(m.fight.dice.length, 5);
    m.fight.dice.forEach((x) => { assert.ok(x.v >= 1 && x.v <= 4, x.v); seen.add(x.v); });
    if (D.canReroll(m)) D.reroll(m, [0, 1]).forEach((r) => { assert.ok(r.v >= 1 && r.v <= 4); seen.add(r.v); });
    const w = D.newRun('RSN-' + n); D.enter(w, 0);
    assert.equal(w.fight.dice.length, 4);
    w.fight.dice.forEach((x) => seenW.add(x.v));
  }
  assert.deepEqual([...seen].sort(), [1, 2, 3, 4]);
  assert.equal(seenW.size, 6);
  assert.equal(D.sides(D.newRun('RMS-48213')), 4); assert.equal(D.sides(D.newRun('RS-48213')), 6);
});

test('v1.30.0 well: any number of dice, mana cap 15 kept between turns; Oak +1 (+: a 4 gives +2, ++: +3); Mute half; Focus', () => {
  const s = mageAt('RMR-48213', [4, 4, 4, 3, 2]);
  for (let d = 0; d < 4; d++) D.place(s, d, 0);
  assert.equal(s.fight.mana, 15, '4 + 4 + 4 + 3');
  assert.equal(D.place(s, 4, 0).ev.find((e) => e.k === 'mana').n, 0, 'cap 15');
  s.fight.foe = 'slime'; s.fight.step = 1; D.endTurn(s);
  assert.equal(s.fight.mana, 15, 'kept to the next turn');
  const o = mageAt('RMO-48213');
  assert.deepEqual([1, 2, 3, 4].map((v) => D.wellGain(o, 0, v)), [2, 3, 4, 5]);
  o.gear[0].up = true; assert.deepEqual([1, 2, 3, 4].map((v) => D.wellGain(o, 0, v)), [2, 3, 4, 5], 'v1.56.0: no flat + (was a 4: +2)');
  o.gear[0].up = 2; assert.deepEqual([1, 2, 3, 4].map((v) => D.wellGain(o, 0, v)), [2, 3, 4, 5]);
  const r = mageAt('RMR-48213'); assert.deepEqual([1, 4].map((v) => D.wellGain(r, 0, v)), [1, 4], 'no bonus off the Oak Well');
  o.fight.mute = 1; o.gear[0].up = false; assert.equal(D.wellGain(o, 0, 3), 2, '(3+1)/2');
  const f = mageAt('RMR-48213', [4, 4]), fo = addCard(f, 'focus');
  D.place(f, 0, fo); assert.equal(f.fight.mana, 5, 'v1.33.0 split: a 4 gives 4 + 1 (and Aura 1)'); assert.equal(f.fight.aura, 1);
  const pv = mageAt('RMR-48213', [3]);
  assert.equal(D.preview(pv, 0, 0), 'Mana +3');
});

test('v1.30.0 well lock: first, cannot move or be dropped, never at a camp; + after the floor 1 boss, ++ after floor 2', () => {
  const s = D.newRun('RMF-48213');
  assert.equal(D.moveGear(s, 2, 0), false);
  s.phase = 'reward'; s.at = 1; s.gear.push({ id: 'arc', up: false }, { id: 'siphon', up: false });
  s.offer = [{ t: 'gear', id: 'lance' }];
  assert.equal(D.take(s, 0, 0), false, 'a reward can never replace the well');
  assert.ok(D.take(s, 0, 1));
  assert.equal(s.gear[0].id, 'firestaff');
  // Camps never offer the well.
  let camps = 0;
  for (let i = 0; i < 150; i++) for (const ch of 'OFRS') {
    const t = D.newRun('RM' + ch + '-' + String(i * 17).padStart(5, '0'));
    t.gold = 99; t.phase = 'map';
    const m = D.mapOf(t), n = [3, 4, 5].find((x) => m.types[x] === 'rest');
    if (n == null) continue;
    t.at = parentOf(t, n); t.path = [[t.at]]; t.cleared = [[0, 1, 2]];
    const G = D.GATE; D.GATE = [0, 0, 0];
    try { if (!D.enter(t, n)) continue; } finally { D.GATE = G; }
    camps++;
    assert.ok(!t.offer.some((x) => x.t === 'up' && x.id === t.weapon), t.code);
  }
  assert.ok(camps > 30, String(camps));
  for (const id of D.STAFFS.map((w) => w.id)) assert.ok(![D.MPOOL, D.MRARE].some((p) => p.includes(id)), id);
  for (const code of ['RMO-48213', 'RMF-12345', 'RMR-48213', 'RMS-48213']) {
    const t = D.newRun(code);
    for (let fl = 1; fl <= 2; fl++) {
      t.floor = fl; t.phase = 'map'; t.at = D.mapOf(t).rows[4][0]; t.path[fl - 1] = [t.at]; t.cleared[fl - 1] = t.cleared[fl - 1] || [];
      const G = D.GATE; D.GATE = [0, 0, 0];
      t.xp = D.XP_AT[t.xpN] - D.XP.boss; try { assert.ok(D.enter(t, bossOf(t))); } finally { D.GATE = G; }
      t.fight.hp = 1; t.fight.block = 0; t.fight.mana = 15; t.hp = 18;
      const ev = castBy(t, t.gear[1].id === 'fireball' ? 'fireball' : t.gear[1].id === 'chill' ? 'lance' : 'spark').ev;
      const want = D.CARDS[t.weapon].name + (fl === 1 ? '' : '+');   // v1.33.0: '-' -> plain -> +
      assert.ok(ev.some((e) => e.k === 'wup' && e.to === want), code + ' ' + want);
      assert.equal(D.upLv(t.gear[0]), fl - 1);
      D.take(t, -1);
    }
  }
});

test('v1.30.0 Shock: Jolt +1 Shock deal 2 (2 a turn); Arc +1 Shock then 2 hits of it (4 a turn: 2/6/12/20); resets each turn', () => {
  const s = mageAt('RMO-48213', [1], 'rat', 0); const ar = addCard(s, 'arc');
  s.fight.mana = 15;
  const j = ci(s, 'spark');
  assert.equal(D.castPreview(s, j), 'Deal 3, Shock 1');   // v1.132.0: Jolt 3 (was 2)
  castBy(s, 'spark'); assert.deepEqual([s.fight.hp, s.fight.shock, s.fight.mana], [96, 1, 12]);
  castBy(s, 'spark'); assert.equal(s.fight.shock, 2);
  assert.equal(D.cantCast(s, j), 'Jolt: 2 casts a turn at most.');
  D.cast(s, ar); assert.equal(s.fight.hp, 93 - 6, 'Shock 3: 3 + 3');
  // Arc alone: 1, 2, 3, 4 Arcs = 2, 6, 12, 20 in all.
  const a = mageAt('RMS-48213', [1], 'rat', 0); a.hp = 50; const ac = gi(a, 'arc');
  a.fight.mana = 15; const dealt = [];
  for (let i = 0; i < 4; i++) { D.cast(a, ac); dealt.push(99 - a.fight.hp); }
  assert.deepEqual(dealt, [2, 6, 12, 20]);
  assert.match(D.cantCast(a, ac), /4 casts a turn/);
  assert.equal(a.fight.mana, 15 - 4 * 3, 'Storm Well: Arc costs 3');
  D.endTurn(a); assert.equal(a.fight.shock, 0, 'Shock resets');
  // Arc+: each hit Shock +1. Jolt+: deal 3.
  const u = mageAt('RMO-48213', [1], 'rat', 0); const uc = addCard(u, 'arc', true); u.fight.mana = 15;
  D.cast(u, uc); assert.equal(u.fight.hp, 99 - 4);
  u.gear[ci(u, 'spark')].up = true; castBy(u, 'spark'); assert.equal(u.fight.hp, 99 - 8, 'v1.132.0: Jolt+ 4');
  // Weak: 1 less on each Arc hit.
  const w = mageAt('RMO-48213', [1], 'rat', 0); const wc = addCard(w, 'arc'); w.fight.mana = 15; w.fight.weak = 1;
  D.cast(w, wc); D.cast(w, wc); assert.equal(w.fight.hp, 99 - 0 - 2);
});

test('v1.30.0 Storm Well: Jolt and Arc cost 1 less (not Ward); Blood Price 1 health a cast (3 a turn at most); + no cost on a turn a 4 went in; ++ a 3+', () => {
  const s = mageAt('RMS-48213', [4, 3, 2, 1]); s.hp = 5;
  assert.deepEqual(['spark', 'arc', 'ward'].map((id) => D.spellCost(s, gi(s, id))), [2, 3, 4]);
  s.fight.mana = 15; castBy(s, 'spark'); assert.equal(s.hp, 4);
  s.hp = 1; assert.match(D.cantCast(s, ci(s, 'spark')), /Blood Price/);
  // v1.56.0: the + / ++ free turns (a 4, a 3+) are gone with the flat +; the paths: Echo Jolt, Blood Static.
  s.hp = 5; s.gear[0].up = 2;
  D.place(s, 0, 0); castBy(s, 'ward'); assert.equal(s.hp, 4, 'a 4 went in: still costs on Storm++');
  // v1.30.0 tuning: 3 health a turn at most.
  const c = mageAt('RMS-48213', [1], 'rat', 0); c.hp = 20; c.fight.mana = 15; const cc = gi(c, 'arc');
  for (let i = 0; i < 4; i++) D.cast(c, cc);
  assert.equal(c.hp, 17, '4 casts: 3 health');
  D.endTurn(c); c.hp = 20; c.fight.mana = 3; D.cast(c, cc); assert.equal(c.hp, 19, 'a new turn: it costs again');
});

test('v1.30.0 Fireball: only at full mana (Fire Well + 13, ++ 11), spends it all, deal 10 + burn 5, once a turn', () => {
  const s = mageAt('RMF-48213', [1], 'slime', 1); const fb = gi(s, 'fireball');
  s.fight.mana = 14;
  assert.equal(D.cantCast(s, fb), 'Fireball needs full mana (15). You have 14.');
  assert.equal(D.costBox(s, fb), 'full mana');
  s.fight.mana = 15;
  assert.equal(D.castPreview(s, fb), 'Deal 12, burn +5');   // v1.132.0: 12 (was 10)
  D.cast(s, fb);
  assert.deepEqual([s.fight.hp, s.fight.burn, s.fight.mana], [87, 5, 0]);
  s.fight.mana = 15; assert.match(D.cantCast(s, fb), /cast this turn already/);
  // Fireball+: 17 (v1.132.0; was 14). The burn cap holds (5; Torch on top).
  const u = mageAt('RMF-48213'); const uf = gi(u, 'fireball'); u.gear[uf].up = true; u.fight.mana = 15; u.fight.burn = 3;
  D.cast(u, uf); assert.deepEqual([u.fight.hp, u.fight.burn], [82, 5]);
  // v1.56.0: the Fire Well + / ++ Fireball at 13 / 11 are gone with the flat + (its paths: Low Embers, Scald Skin).
  const p = mageAt('RMF-48213'); const pf = gi(p, 'fireball'); p.gear[0].up = 2; p.fight.mana = 12;
  assert.equal(D.cantCast(p, pf), 'Fireball needs full mana (15). You have 12.'); assert.equal(D.fireNeed(p), 15);
  // Deep Well (tree, cap 17): full is 17.
  const q = mageAt('RMF-48213'); q.fight.manaCap = 17; q.fight.mana = 15; assert.match(D.cantCast(q, gi(q, 'fireball')), /full mana \(17\)/);
  // Overload and Fireball: one all-mana spell a turn.
  const o = mageAt('RMF-48213', [1], 'slime', 1); const oc = addCard(o, 'overload'); o.fight.mana = 15;
  D.cast(o, gi(o, 'fireball')); o.fight.mana = 6;
  assert.match(D.cantCast(o, oc), /one all-mana spell a turn/);
  D.endTurn(o); o.fight.mana = 6; assert.equal(D.cantCast(o, oc), '');
});

test('v1.30.0 Fire Coat: +1 Aura; the foe burns now (then -1); burn +1 a cast if the foe attacks (Fire Well +2); 2 a turn', () => {
  const s = mageAt('RMO-48213', [1], 'rat', 0); const fl = addCard(s, 'flame'); s.hp = 50;
  s.fight.mana = 15; s.fight.burn = 3;
  D.cast(s, fl);   // v1.132.0: Fire Coat +2 Aura (was 1)
  assert.deepEqual([s.fight.aura, s.fight.hp, s.fight.burn], [2, 96, 2]);
  D.cast(s, fl); assert.deepEqual([s.fight.aura, s.fight.hp, s.fight.burn], [4, 94, 1]);
  assert.match(D.cantCast(s, fl), /2 casts a turn/);
  const ev = D.endTurn(s);   // burn 1 ticks (then 0), the rat bites: +2 burn (2 casts)
  assert.ok(ev.some((e) => e.k === 'burn' && e.n === 2), JSON.stringify(ev));
  assert.equal(s.fight.burn, 2);
  // A guard move: no burn.
  const g = mageAt('RMO-48213', [1], 'slime', 1); const gf = addCard(g, 'flame'); g.fight.mana = 3;
  D.cast(g, gf); D.endTurn(g); assert.equal(g.fight.burn, 0);
  // Fire Well: +2 a cast. Fire Coat+: +2 Aura.
  const f = mageAt('RMF-48213', [1], 'rat', 0); f.fight.mana = 3; castBy(f, 'flame'); D.endTurn(f); assert.equal(f.fight.burn, 2);
  const u = mageAt('RMF-48213'); u.gear[gi(u, 'flame')].up = true; u.fight.mana = 3; castBy(u, 'flame'); assert.equal(u.fight.aura, 4, 'v1.132.0: Fire Coat+ +4');
});

test('v1.30.0 Chill: Cold Hand +1 (3 at most, Rune Well 4); each attack uses 1: a hit fewer or 2 less; Frost Lance; Cold Crack', () => {
  const c = mageAt('RMO-48213', [1], 'bat', 0); const ch = addCard(c, 'chill'); c.fight.mana = 15; c.hp = 50;
  for (let i = 0; i < 4; i++) D.cast(c, ch);
  assert.equal(c.fight.chill, 3, '3 at most');
  assert.equal(D.intentText(c.fight), 'Bite 2 (Chill)', 'Bite 2 x 2: one hit fewer');
  D.endTurn(c); assert.equal(c.hp, 48); assert.equal(c.fight.chill, 2);
  assert.equal(D.intent(c.fight).n, 2, 'Bite 4: 2 less');
  // A guard waits.
  const g = mageAt('RMO-48213', [1], 'slime', 1); const gc = addCard(g, 'chill'); g.fight.mana = 3; D.cast(g, gc);
  D.endTurn(g); assert.equal(g.fight.chill, 1);
  // Rune Well: 4. Cold Hand+: costs 2.
  const r = mageAt('RMR-48213'); r.fight.mana = 15; for (let i = 0; i < 5; i++) castBy(r, 'chill');
  assert.equal(r.fight.chill, 4);
  r.gear[gi(r, 'chill')].up = true; assert.equal(D.spellCost(r, gi(r, 'chill')), 2);
  // Frost Lance: deal 5, Chill +1; +: 8 (v1.132.0; was 4 / 6).
  const l = mageAt('RMR-48213'); l.fight.mana = 15; castBy(l, 'lance'); assert.deepEqual([l.fight.hp, l.fight.chill], [94, 1]);
  l.gear[gi(l, 'lance')].up = true; castBy(l, 'lance'); assert.deepEqual([l.fight.hp, l.fight.chill], [86, 2]);
  // Cold Crack: 4 a Chill, then no Chill; once a turn; needs Chill; +: 5 a Chill; Rune Well++ leaves 1.
  const t = mageAt('RMO-48213'); const sh = addCard(t, 'shatter'); t.fight.mana = 15;
  assert.equal(D.cantCast(t, sh), 'Cold Crack needs Chill on the foe.');
  t.fight.chill = 3; assert.equal(D.castPreview(t, sh), 'Deal 12');
  D.cast(t, sh); assert.deepEqual([t.fight.hp, t.fight.chill, t.fight.mana], [87, 0, 9]);
  t.fight.chill = 2; assert.match(D.cantCast(t, sh), /cast this turn already/);
  t.gear[sh].up = true; t.fight.uses = {}; D.cast(t, sh); assert.equal(t.fight.hp, 77);
  const rr = mageAt('RMR-48213'); const rs = addCard(rr, 'shatter'); rr.gear[0].up = 2; rr.fight.mana = 15; rr.fight.chill = 4;
  D.cast(rr, rs); assert.deepEqual([rr.fight.hp, rr.fight.chill], [83, 0], 'v1.56.0: no Rune Well++ Chill left');
});

test('v1.30.0 Recast: half your last spell\u2019s mana (round down; +: 1 less), once a turn, counts toward that spell\u2019s casts', () => {
  const s = mageAt('RMO-48213', [1], 'rat', 0); const ec = addCard(s, 'echo'); s.fight.mana = 15;
  assert.match(D.cantCast(s, ec), /no spell cast yet/);
  assert.equal(D.costBox(s, ec), 'half');
  castBy(s, 'lance'); assert.equal(D.spellCost(s, ec), 3, '6 / 2');
  D.cast(s, ec); assert.deepEqual([s.fight.hp, s.fight.chill, s.fight.mana], [89, 2, 6]);   // v1.132.0: Frost Lance 5
  assert.match(D.cantCast(s, ec), /cast this turn already/);
  // Jolt twice, then Recast Jolt: refused. Jolt once, then Recast: Shock 2, and no 2nd Jolt.
  const j = mageAt('RMO-48213', [1], 'rat', 0); const je = addCard(j, 'echo'); j.fight.mana = 15; j.hp = 50;
  castBy(j, 'spark'); castBy(j, 'spark');
  assert.equal(D.cantCast(j, je), 'Recast: Jolt is cast 2 times this turn already.');
  D.endTurn(j); j.fight.mana = 15;
  castBy(j, 'spark'); assert.equal(D.spellCost(j, je), 1); D.cast(j, je);
  assert.equal(j.fight.shock, 2); assert.match(D.cantCast(j, ci(j, 'spark')), /2 casts a turn/);
  // Recast+: 1 less. Recast of a Fireball (all 15) costs 7 (+: 6), and Fireball is once a turn.
  const f = mageAt('RMF-48213', [1], 'slime', 1); const fe = addCard(f, 'echo', true); f.fight.mana = 15; f.hp = 50;
  castBy(f, 'fireball'); f.fight.mana = 15;
  assert.equal(D.spellCost(f, fe), 6, '15 / 2 - 1');
  assert.match(D.cantCast(f, fe), /Fireball is cast this turn already/);
  D.endTurn(f); f.fight.mana = 7; f.fight.block = 0;
  const hp = f.fight.hp; D.cast(f, fe); assert.equal(f.fight.hp, hp - 12, 'Fireball again (v1.132.0: 12)'); assert.equal(f.fight.mana, 1);
});

test('v1.30.0 other spells: Ward 4 (+6) Aura cap 12, Siphon 3 heal 2 (+ heal 3), Sap Weak 2 (Rune Well+ +1), Mirror, Overload, Spell Ink', () => {
  const s = mageAt('RMR-48213', [1, 1, 1, 1], 'rat', 0); s.fight.mana = 15;
  castBy(s, 'ward'); castBy(s, 'ward'); assert.deepEqual([s.fight.aura, s.fight.mana], [8, 7]);
  s.fight.mana = 15; castBy(s, 'ward'); castBy(s, 'ward'); assert.equal(s.fight.aura, 12, 'cap 12');
  const x = mageAt('RMO-48213'); x.hp = 40; const si = addCard(x, 'siphon'); x.fight.mana = 8;
  D.cast(x, si); assert.deepEqual([x.fight.hp, x.hp], [96, 41]);   // v1.35.0: Siphon heals 1 (was 2)
  x.gear[si].up = true; D.cast(x, si); assert.deepEqual([x.fight.hp, x.hp], [93, 43]);   // +: heal 2 (was 3)
  const h = mageAt('RMO-48213'); const hx = addCard(h, 'hex'); h.fight.mana = 3; D.cast(h, hx); assert.equal(h.fight.fweak, 2);
  const r = mageAt('RMR-48213'); const rx = addCard(r, 'hex'); r.gear[0].up = true; r.fight.mana = 3; D.cast(r, rx); assert.equal(r.fight.fweak, 2, 'v1.56.0: no Rune Well+ Sap +1');
  const mi = mageAt('RMO-48213', [1], 'bat', 0); const mr = addCard(mi, 'mirror'); mi.fight.mana = 5; D.cast(mi, mr);   // v1.161.0: Mirror costs 5 (was 4)
  D.endTurn(mi); assert.equal(mi.fight.hp, 99 - 2, 'the first bite goes back');
  const ov = mageAt('RMO-48213'); const oc = addCard(ov, 'overload');
  assert.match(D.cantCast(ov, oc), /needs mana/);
  ov.fight.mana = 9; D.cast(ov, oc); assert.deepEqual([ov.fight.hp, ov.fight.mana], [86, 0]);
  const ink = mageAt('RMO-48213'); ink.arts.push('ink'); ink.fight.mana = 15;
  assert.equal(D.spellCost(ink, ci(ink, 'spark')), 2); castBy(ink, 'spark'); assert.equal(D.spellCost(ink, ci(ink, 'spark')), 3);
  // A Mage save with mana, Aura, Shock and Chill restores.
  const sv = mageAt('RMO-48213'); sv.fight.mana = 7; sv.fight.aura = 3; sv.fight.shock = 1; sv.fight.chill = 2;
  const back = D.restore(clone(sv));
  assert.deepEqual([back.fight.mana, back.fight.aura, back.fight.shock, back.fight.chill], [7, 3, 1, 2]);
});

test('v1.26.0 Mute (rules 3): per class; in the foe move text; from FX3 moves and elites; none in rules 1 and 2', () => {
  // Rules 2 Spider Pounce: no Mute. Rules 3: + Mute.
  const r2 = fightAt('RS-48213', [3], 'spider', 1), r3 = fightAt('RSN-48213', [3], 'spider', 1);
  assert.equal(D.intentText(r2.fight), 'Pounce ' + (8 + r2.fight.add));
  assert.equal(D.intentText(r3.fight), 'Pounce ' + (8 + r3.fight.add) + ' + Mute');
  assert.equal(D.fxOf(fightAt('R-48213', [3], 'spider', 1).fight, 1), null, 'rules 1: none');
  // Elites (rules 3): the first hit move Mutes.
  const el = fightAt('RAXN-48213', [3], 'rat', 0); el.fight.elite = true;
  assert.deepEqual(D.fxOf(el.fight, 0), { mute: 1 });
  assert.deepEqual(D.fxOf(el.fight, 2), { weak: 2 });
  el.fight.foe = 'slime'; assert.deepEqual(D.fxOf(el.fight, 0), { clumsy: 2, mute: 1 });
  const el2 = fightAt('RAX-48213', [3], 'rat', 0); el2.fight.elite = true; assert.equal(D.fxOf(el2.fight, 0), null, 'rules 2 elite: none');
  for (const id in D.FX3) assert.equal(D.FX3[id].length, D.FOES[id].moves.length, id);
  assert.ok(D.BOSSES.every((b) => !D.FX3[b]) && D.FLOOR_FOES[0].every((b) => !D.FX3[b]), 'floors 2-3 foes only');
  // Warrior: the Mute hit gives no Fury; while Mute, attacks use none (it is kept).
  const w = fightAt('RSN-48213', [5, 5], 'spider', 1); w.hp = w.maxHp = 99; w.fight.add = 0;
  D.endTurn(w);
  assert.equal(w.fight.fury, 0, 'the Mute hit gives no Fury'); assert.equal(w.fight.mute, 1);
  w.fight.fury = 2; w.fight.dice = [{ v: 4, on: -1 }];
  const hp = w.fight.hp; D.place(w, 0, 0);
  assert.equal(w.fight.hp, hp - 4); assert.equal(w.fight.fury, 2, 'kept');
  D.endTurn(w); assert.equal(w.fight.mute, 0, 'one turn');
  // Archer: no Aim while Mute; an aimed die is kept.
  const a = fightAt('RASN-48213', [3, 4]); a.fight.mute = 1;
  assert.match(D.cantAim(a, 0), /Mute/);
  a.fight.mute = 0; D.aim(a, 0); a.fight.foe = 'spider'; a.fight.step = 1; a.hp = 99; D.endTurn(a);
  assert.equal(a.fight.mute, 1); assert.ok(a.fight.dice.some((x) => x.aim && x.v === 3), 'aimed die kept');
  // Mage: the Mana Well gives half (v1.33.0: round up).
  const m = mageAt('RMO-48213', [5, 3]); m.fight.mute = 1;
  m.fight.dice = [{ v: 4, on: -1 }, { v: 3, on: -1 }];
  D.place(m, 0, 0); assert.equal(m.fight.mana, 3, '(4+1)/2, round up');
  assert.equal(D.preview(m, 1, 0), 'Mana +2 (Mute: half)');
});

test('v1.26.0 Brace (rules 3, all classes): each unused die 1 block for the foe move; the Mage 1 Aura per 2', () => {
  assert.equal(D.ARTS.brace.name, 'Brace');
  const w = fightAt('RSN-48213', [1, 1, 1, 6], 'rat', 0); w.arts.push('brace'); w.hp = 30; w.fight.add = 0;
  D.place(w, 3, 0);
  const ev = D.endTurn(w);
  assert.ok(ev.some((e) => e.k === 'brace' && e.n === 3 && e.dice === 3));
  assert.equal(w.hp, 30 - 1, 'Bite 4 - 3 block'); assert.equal(w.fight.pBlock, 0, 'resets next turn');
  const m = mageAt('RMO-48213', [1, 1, 1], 'rat', 0); m.arts.push('brace'); const hp = m.hp;
  D.endTurn(m);
  assert.equal(m.hp, hp - 3, '3 dice: 1 Aura'); assert.equal(m.fight.aura, 0);
  // Offered only in rules 3 draws: never in rules 2 offers.
  let seen2 = 0, seen3 = 0;
  for (let i = 0; i < 200; i++) for (const p of ['RS', 'RSN', 'RMO']) {
    const s = D.newRun(p + '-' + String(i * 7).padStart(5, '0')); s.at = 8;
    const o = D._offer(s, 'boss').concat(D._offer(s, 'elite'));
    if (o.some((x) => x.t === 'art' && x.id === 'brace')) { if (p === 'RS') seen2++; else seen3++; }
  }
  assert.equal(seen2, 0); assert.ok(seen3 > 0);
});

test('v1.26.0 Mage rewards: Mage pools; Mana Pearl for a Wolf Tooth pick; Spell Ink, Still Mind in the draw; Pearl carries 7 (v1.161.0)', () => {
  let seenPearl = 0, gear = new Set(), arts = new Set();
  for (let i = 0; i < 200; i++) {
    const s = D.newRun('RMR-' + String(i * 13).padStart(5, '0')); s.at = 5;
    for (const k of ['fight', 'elite', 'chest', 'boss']) for (const o of D._offer(s, k)) {
      if (o.t === 'gear' || o.t === 'up') gear.add(o.id);
      if (o.t === 'art') { arts.add(o.id); if (o.id === 'gem') seenPearl++; }
    }
  }
  for (const id of gear) assert.ok(D.MPOOL.includes(id) || D.MRARE.includes(id) || id === 'shake' || id === 'slip', id);   // v1.95.0 + Shake Off, Slip Free (rules 3)
  assert.ok(!arts.has('wolf') && !arts.has('lantern') && !arts.has('edge') && arts.has('ink') && arts.has('calm') && seenPearl > 0, [...arts].join());
  // Mana Pearl: up to 7 mana left over carries to the next fight (v1.161.0; was 5).
  const p = mageAt('RMO-48213'); p.arts.push('gem'); p.fight.mana = 13; p.fight.hp = 1;
  castBy(p, 'spark');
  assert.equal(p.pearl, 7);
  D.take(p, -1);
  const m = D.mapOf(p), n = D.choices(p).find((x) => m.types[x] === 'fight' || m.types[x] === 'elite');
  if (n != null) { D.enter(p, n); assert.equal(p.fight.mana, 7); }
  // Offer text for a spell and its +.
  assert.deepEqual(D.offerText({ t: 'gear', id: 'lance' }).text, '6 mana: Deal 5, Chill +1.');   // v1.132.0: Frost Lance 5
  assert.equal(D.offerText({ t: 'up', id: 'mirror' }).text, 'Costs 4 mana now, not 5: The foe\u2019s next hit is sent back at it. Then it rests 2 turns.');
  // A save with mana and Aura restores.
  const sv = mageAt('RMO-48213'); sv.fight.mana = 7; sv.fight.aura = 3;
  const back = D.restore(clone(sv));
  assert.deepEqual([back.fight.mana, back.fight.aura], [7, 3]);
});

test('v1.30.0 balance: bot over 60 codes per well (L0), in reach of the Sword', () => {
  for (const w of D.STAFFS) {
    const r = sim(60, 0, 0, 'M' + w.ch);
    console.log('Mage ' + w.name + ' L0: ' + r.winPct + '%');
    assert.ok(r.winPct >= 3 && r.winPct <= 60, w.name + ': ' + r.winPct);   // v1.132.0: 60 (the Mage buff: Oak Well 53.3 on these 60 codes); v1.56.0: 50 (Oak Well paths: 48.3 on these 60 codes, 40.8 on 500)
  }
});

// ---- v1.26.0 tuning: Fire Sword spill-over, burn fades, Herbs heals the die, the thrown Long Sword comes back ----
test('v1.26.0 tuning: Fire Sword burn past the cap hits at once (block, + and ++ too)', () => {
  let s = fightAt('RFN-48213', [6]); s.fight.burn = 5;
  assert.equal(D.preview(s, 0, 0), 'Burn is full: hit 3');
  assert.deepEqual(D.place(s, 0, 0).ev, [{ k: 'burn', n: 0, total: 5 }, { k: 'dmg', n: 3, spill: 3 }]);
  assert.equal(s.fight.burn, 5); assert.equal(s.fight.hp, 96);
  // Part burn, part hit; the foe's guard takes the hit like any other.
  // v1.56.0: Fire Sword+ plays Wide Flame (any die, half; ++ round up), no flat +1.
  s = fightAt('RFN-48213', [6]); s.gear[0].up = true; s.fight.burn = 4; s.fight.block = 2;
  assert.equal(D.preview(s, 0, 0), 'Burn +1, then hit 2');
  D.place(s, 0, 0);
  assert.deepEqual([s.fight.burn, s.fight.hp, s.fight.block], [5, 99, 0]);
  s = fightAt('RFN-48213', [5]); s.gear[0].up = 2; s.fight.burn = 5;   // ++: half of 5, round up = 3, all past the cap
  D.place(s, 0, 0); assert.equal(s.fight.hp, 96);
  // Under the cap: burn only, as before. The Torch's share still lifts the cap.
  s = fightAt('RFN-48213', [4]); s.fight.burn = 1;
  assert.deepEqual(D.place(s, 0, 0).ev, [{ k: 'burn', n: 2, total: 3 }]);
  s = fightAt('RFN-48213', [6]); s.fight.burn = 7; s.fight.torchB = 2;
  D.place(s, 0, 0); assert.deepEqual([s.fight.burn, s.fight.hp], [7, 96]);
  assert.equal(D.card({ id: 'fire' }).text, 'Burn half of {v}; past 5, hits instead');
  assert.equal(D.card({ id: 'fire', up: 2 }).text, 'Wide Flame: any die, burn half of {v}, round up; past 5, hits instead');   // v1.56.0 a path (v1.69.0: says Any die)
});

test('v1.26.0 tuning: burn drops by 1 after it ticks (rules 2 and 3); rules 1 as before', () => {
  for (const code of ['RFN-48213', 'RF-48213', 'RAS-48213', 'RMF-48213']) {
    const s = fightAt(code, [1]); s.hp = s.maxHp = 99; s.fight.burn = 5;
    const ev = D.endTurn(s);
    assert.deepEqual(ev.find((e) => e.k === 'burned'), { k: 'burned', n: 5, left: 4 }, code);
    assert.deepEqual([s.fight.hp, s.fight.burn], [94, 4], code);
  }
  // The Torch's share never tops the burn left (so the Fire Sword's cap stays 5 + what the Torch still burns).
  let s = fightAt('RSN-48213', [6]); s.hp = s.maxHp = 99;
  D.place(s, 0, gi(s, 'torch'));
  for (const want of [2, 1, 0]) { D.endTurn(s); assert.deepEqual([s.fight.burn, s.fight.torchB], [want, want]); }   // v1.39.0: Burn 3
  // Rules 1 (R-, R3-, RZ-): burn stays.
  for (const code of ['R-48213', 'R3-48213', 'RZ-48213']) {
    s = fightAt(code, [1]); s.hp = s.maxHp = 99; s.fight.burn = 4;
    assert.deepEqual(D.endTurn(s).find((e) => e.k === 'burned'), { k: 'burned', n: 4 }, code);
    assert.equal(s.fight.burn, 4, code);
  }
});

test('v1.26.0 tuning: a thrown Long Sword is back 3 turns later (thrown on turn t, usable on turn t + 3)', () => {
  const s = fightAt('RLN-48213', [1], 'rat', 0); s.hp = s.maxHp = 99;
  const t0 = s.fight.turn;
  assert.deepEqual(D.place(s, 0, 0).ev, [{ k: 'dmg', n: 6 }, { k: 'throw' }]);
  assert.equal(D.thrownLeft(s.fight, 0), D.THROW_BACK);   // v1.65.0: 4
  for (let left = D.THROW_BACK - 1; left >= 1; left--) {
    D.endTurn(s);
    assert.equal(s.fight.turn, t0 + D.THROW_BACK - left);
    assert.equal(D.thrownLeft(s.fight, 0), left);
    s.fight.dice[0].v = 3;
    assert.equal(D.why(s, 0, 0), 'Long Sword is thrown. It is back in ' + left + (left === 1 ? ' turn.' : ' turns.'));
  }
  D.endTurn(s);
  assert.equal(s.fight.turn, t0 + D.THROW_BACK);
  assert.equal(D.thrownLeft(s.fight, 0), 0);
  s.fight.dice[0].v = 3;
  assert.equal(D.why(s, 0, 0), '');
  assert.equal(D.place(s, 0, 0).ok, true);
  // A save from before v1.26.0 (true): gone for the fight, as it was.
  s.fight.thrown[0] = true;
  assert.equal(D.thrownLeft(s.fight, 0), 99);
  s.fight.dice.push({ v: 2, on: -1 });
  assert.equal(D.why(s, s.fight.dice.length - 1, 0), 'Long Sword is thrown. It is gone for this fight.');
});

// ---- v1.27.0 Record stats (games/dice/dice-stats.js) ----
const DS = require('../games/dice/dice-stats.js');
// Play bot(code) with stats hooks on the live run (not the bot's look-ahead clones), the way the page
// calls them: played after a die or spell, picked after a take, sync after every change.
// Every hook call must leave the run exactly as it was.
function botWithStats(code, store) {
  const keep = {}, names = ['newRun', 'enter', 'place', 'cast', 'reroll', 'aim', 'prismSet', 'endTurn', 'take', 'eventPick'];
  let live = null, calls = 0, locked = 0;
  const hook = (s, fn) => { const before = JSON.stringify(s); fn(); calls++; assert.equal(JSON.stringify(s), before, 'a stats hook changed the run'); };
  names.forEach((n) => { keep[n] = D[n]; });
  D.newRun = function () { const s = keep.newRun.apply(D, arguments); live = s; hook(s, () => DS.sync(store, s, 'v1.27.0', 1)); return s; };
  ['enter', 'place', 'cast', 'reroll', 'aim', 'prismSet', 'endTurn', 'take', 'eventPick'].forEach((n) => {
    D[n] = function (s, a) {
      const r = keep[n].apply(D, arguments);
      if (s !== live) return r;
      if (n === 'enter' && r && s.phase === 'chest' && s.locked) locked++;   // v1.47.0: a locked chest walked past is no pick
      hook(s, () => {
        if ((n === 'place' || n === 'cast') && r && r.ok) DS.played(store, s, n === 'place' ? arguments[2] : a);
        if (n === 'take' && r) DS.picked(store, a);
        DS.sync(store, s, 'v1.27.0', 1);
      });
      return r;
    };
  });
  try { return { r: bot(code), calls, locked }; } finally { names.forEach((n) => { D[n] = keep[n]; }); }
}
const STAT_CODES = ['R-48213', 'R-261204', 'RSN-12345', 'R3AXN-48213', 'RMF-00007', 'RMO-48213', 'R5-12345', 'RGS-00011', 'R1GM-48213'];   // v1.28.0: + Guardian runs

test('v1.27.0 stats: a seeded run plays the same with Record stats on and off', () => {
  for (const code of STAT_CODES) {
    const off = bot(code).s, offStore = DS.empty();
    const { r: on, calls } = botWithStats(code, Object.assign(DS.empty(), { on: true }));
    assert.ok(calls > 20, code + ': hooks ran ' + calls + ' times');
    assert.equal(JSON.stringify(on.s), JSON.stringify(off), code + ': the run (and so its save) is the same');
    // Off: nothing is recorded.
    const r2 = botWithStats(code, offStore);
    assert.equal(JSON.stringify(r2.r.s), JSON.stringify(off));
    assert.deepEqual(offStore, DS.empty(), code + ': off records nothing');
  }
  // What codes make is untouched (same numbers as before v1.27.0).
  assert.deepEqual(PINNED.map(([c]) => { const r = bot(c); return [c, r.won, r.floor, r.score, r.turns]; }), PINNED);
});

test('v1.27.0 stats: a recorded run has its result, fights, picks and final kit', () => {
  for (const code of STAT_CODES) {
    const store = Object.assign(DS.empty(), { on: true, player: 'Ann' });
    const { r, locked } = botWithStats(code, store), s = r.s, rec = store.runs[0];
    assert.equal(store.runs.length, 1, code);
    assert.equal(store.cur, null);
    assert.ok(/^[0-9a-f]{24}$/.test(rec.id), 'a random id');
    assert.equal(rec._, undefined, 'no working state left in a finished run');
    assert.equal(rec.end, r.won ? 'won' : 'lost', code);
    assert.deepEqual([rec.code, rec.cls, rec.weapon, rec.level, rec.rules, rec.player, rec.ver], [s.code, s.cls, s.weapon, s.level, s.rules, 'Ann', 'v1.27.0']);
    assert.deepEqual([rec.floor, rec.hp, rec.maxHp, rec.gold, rec.score], [s.floor, s.hp, s.maxHp, s.gold, s.over.score]);
    assert.deepEqual(rec.deck, s.gear.map((g) => g.id + (g.up === 2 ? '++' : g.up ? '+' : '')));
    assert.deepEqual(rec.arts, s.arts);
    assert.equal(rec.fights, s.foes + (r.won ? 0 : 1), code + ': fights entered');
    assert.equal(rec.fx.length, rec.fights);
    assert.equal(rec.fx.filter((x) => x.won).length, s.foes);
    assert.equal(rec.fx.reduce((a, x) => a + x.turns, 0), s.turns, code + ': turns add up');
    assert.ok(rec.fx.every((x) => x.lost >= 0 && Object.values(x.plays).reduce((a, b) => a + b, 0) >= 0));
    assert.ok(rec.fx.some((x) => Object.keys(x.plays).length), code + ': cards played counted');
    if (r.won) assert.equal(rec.killer, null); else assert.equal(rec.killer, s.fight.foe, code + ': what killed you');
    // Every take is a pick: rewards after fights won (but the last boss), chests, camps.
    assert.equal(rec.picks.length, s.foes - (r.won ? 1 : 0) + s.other - (s.evs || 0) - locked, code + ': picks (v1.47.0: an event or a locked chest is no pick)');
    rec.picks.forEach((p) => { assert.ok(p.o.length >= 1 && (p.k === null || p.o.includes(p.k))); assert.ok(['fight', 'elite', 'boss', 'chest', 'camp'].includes(p.at)); });
  }
});

test('v1.27.0 stats: a run left for another is kept as quit; off drops the run in progress; restarts undo plays', () => {
  const store = Object.assign(DS.empty(), { on: true });
  const s = D.newRun('RSN-12345', 5);
  DS.sync(store, s);
  const m = D.mapOf(s); D.enter(s, 0); DS.sync(store, s);
  assert.equal(store.cur.fights, 1);
  const before = store.cur._.fight.tp;
  assert.deepEqual(before, {});
  DS.played(store, s, 0);
  assert.deepEqual(store.cur._.fight.tp, { sword: 1 });
  D.restartFight(s); DS.restarted(store, s, 'fight'); DS.sync(store, s);
  assert.deepEqual(store.cur._.fight.tp, {});
  // Another run (a new code) while this one is live: kept as quit.
  const t = D.newRun('RSN-99999', 6);
  DS.sync(store, t);
  assert.equal(store.runs.length, 1);
  assert.deepEqual([store.runs[0].end, store.runs[0].fx.length, store.runs[0].fx[0].won, store.runs[0].killer], ['quit', 1, null, null]);
  assert.equal(store.cur.code, 'RSN-99999');
  assert.ok(DS.quit(store, t) && store.runs.length === 2 && store.cur === null);
  // Switched on mid-run: that run is not recorded (it starts with the next new run).
  const u = D.newRun('RSN-11111', 7); D.enter(u, 0);
  assert.equal(DS.sync(store, u), false);
  assert.equal(store.cur, null);
  // Off drops the run in progress.
  const v = D.newRun('RSN-22222', 8); DS.sync(store, v);
  DS.setOn(store, false);
  assert.equal(store.cur, null);
  assert.equal(DS.sync(store, v), false);
  void m;
});

test('v1.27.0 stats: export, import (merge without duplicates), cap, a full storage, tables', () => {
  const a = Object.assign(DS.empty(), { on: true, player: 'Ann' }), b = Object.assign(DS.empty(), { on: true, player: 'Bo' });
  botWithStats('R-48213', a); botWithStats('R-261204', a); botWithStats('RSN-12345', b);
  const text = JSON.stringify(DS.exportObj(a, 0));
  const p = DS.parse(text);
  assert.equal(JSON.parse(text).app, 'pip-climb-stats');
  assert.deepEqual(p.runs, a.runs, 'a round trip keeps every field');
  assert.equal(DS.merge(b, p.runs), 2);
  assert.equal(DS.merge(b, DS.parse(text).runs), 0, 'no duplicates');
  assert.deepEqual(DS.players(b.runs), ['Ann', 'Bo']);
  assert.equal(DS.parse('not json'), null);
  assert.equal(DS.parse('{"a":1}'), null);
  const bad = DS.parse(JSON.stringify([{ id: 'x' }, { id: 'abcdef12', code: 'R-1', end: 'won', deck: ['<b>'], fx: [{ plays: { 'a b': 3, sword: 2 } }] }]));
  assert.equal(bad.runs.length, 1, 'broken runs are dropped');
  assert.deepEqual(bad.runs[0].fx[0].plays, { sword: 2 });
  // Cap: the newest 500.
  const c = DS.empty(), many = [];
  for (let i = 0; i < 520; i++) many.push(Object.assign({}, a.runs[0], { id: 'id' + String(i).padStart(6, '0'), date: '2026-01-01T00:00:' + String(i % 60).padStart(2, '0') + '.' + String(i).padStart(3, '0') + 'Z' }));
  DS.merge(c, many);
  assert.equal(c.runs.length, DS.MAX_RUNS);
  // A full storage: oldest runs dropped until it fits; never throws.
  let size = 0;
  const ls = { setItem: (k, v) => { if (v.length > 40000) throw new Error('QuotaExceededError'); size = v.length; }, getItem: () => null };
  assert.equal(DS.save(ls, c), true);
  assert.ok(c.runs.length < DS.MAX_RUNS && size <= 40000);
  assert.equal(DS.save({ setItem: () => { throw new Error('full'); } }, DS.empty()), false);
  assert.deepEqual(DS.load({ getItem: () => '{bad' }), DS.empty());
  // Tables.
  const T = DS.tables(b.runs, D);
  assert.equal(T.runs, 3);
  assert.equal(T.byClass[0].label, 'Warrior');
  assert.equal(T.byClass[0].runs, 3);
  assert.equal(T.won, b.runs.filter((r) => r.end === 'won').length);
  assert.ok(T.cards.length && T.cards.every((x) => x.offered >= x.picked && x.pickPct <= 100 && x.few === (x.offered < 5)));
  const off = T.cards.reduce((n, x) => n + x.offered, 0) + T.arts.reduce((n, x) => n + x.offered, 0) + T.other.reduce((n, x) => n + x.offered, 0);
  const offers = b.runs.reduce((n, r) => n + r.picks.reduce((m, p) => m + new Set(p.o).size, 0), 0);
  assert.equal(off, offers, 'every offer counted once');
  assert.ok(T.foes.length && T.foes[0].fights >= 1);
});

// ---- v1.28.0: the Guardian (Grudge, Thorns, Taunt, shields, Old Scar, Bark Plate, Heavy Plate) ----
// What Guardian codes make (maps, foes, dice, offers; levels 0 and 2), pinned at v1.28.0.
// v1.31.0: guard and traits changed what Guardian codes make (v1.30.1 GT/GS [2526502271, 1349295932], GM/GB [1088230432, 3361460511]).
// v1.91.1 Swift moved these (was GT / GS [2088775281, 98381128], GM / GB [2222019021, 953316480]).
const GUARD_PRINT = { GT: [3856465823, 2462693354], GS: [3856465823, 2462693354], GM: [2125055952, 706246101], GB: [2125055952, 706246101] };   // v1.173.0 map 4 (was GT GS [4254807595, 3535555285], GM GB [2568405761, 3471108834])   // v1.95.0 Shake Off, Slip Free and the Loose Knot in rules 3 offers (was { GT: [1181257589, 4203810013], GS: [1181257589, 4203810013], GM: [3491233591, 1140300777], GB: [3491233591, 1140300777] })   // v1.93.0 new bosses: level 2 codes print other floor 2 bosses (was { GT: [1181257589, 1367614351], GS: [1181257589, 1367614351], GM: [3491233591, 818759339], GB: [3491233591, 818759339] })   // v1.78.0: level 2 codes meet the new foes (the level 0 halves unchanged)   // v1.62.0: an elite's 3rd pick is 'Notch a card' (v1.59.0: GM / GB 910128337 / 3206525541). v1.59.0: the Restless Die in the rules 3 draws (v1.43.0: 4008255861 / 3782486599, 1815050661 / 3734927909).
// v1.43.0: Taunt is a quest item, no + at camps (v1.41.0: 771194665 / 4283523187, 3718668747 / 3170675973). v1.41.0: 8 more artifacts in the rules 3 draws (v1.40.0: 523291538 / 4050308272, 3277205357 / 2687207287). v1.40.0: branching floor maps (pre-alpha: codes make other maps). v1.37.0: Spite Strike in the kit (v1.35.0: 1301077621 / 3740884796, 649955396 / 3929087806)
const guardAt = (code, dice, foe, step) => { const s = fightAt(code || 'RGS-48213', dice || [3, 3, 3, 3], foe, step); s.hp = s.maxHp = 50; s.fight.add = 0; return s; };

test('v1.28.0 codes: G + weapon letter, always rules 3; old codes and other classes unchanged', () => {
  const p = (c) => { const x = D.parseCode(c); return x && [x.code, x.cls, x.weapon, x.rules, x.level]; };
  assert.deepEqual(p('RGT-48213'), ['RGT-48213', 'guardian', 'tower', 3, 0]);
  assert.deepEqual(p('rgs-261206'), ['RGS-261206', 'guardian', 'spiked', 3, 0]);
  assert.deepEqual(p('R3GM-12345'), ['R3GM-12345', 'guardian', 'mace', 3, 3]);
  assert.deepEqual(p('RZGB-12345'), ['RZGB-12345', 'guardian', 'bash', 3, D.ZEN]);
  for (const c of ['RGTN-48213', 'RG-48213', 'RGX-48213', 'RGO-48213', 'RT-48213', 'RGA-48213']) assert.equal(D.parseCode(c), null, c);
  assert.deepEqual(p('RMS-48213'), ['RMS-48213', 'mage', 'storm', 3, 0]);
  assert.deepEqual(p('RSN-48213'), ['RSN-48213', 'warrior', 'sword', 3, 0]);
  assert.deepEqual(p('R-48213'), ['R-48213', 'warrior', 'sword', 1, 0]);
  assert.deepEqual(p('RAS-48213'), ['RAS-48213', 'archer', 'short', 2, 0]);
  const d = new Date(2026, 11, 6);
  assert.equal(D.dailyCode(d, 0, 'tower', 3), 'RGT-261206', 'a Guardian code needs no N');
  assert.equal(D.dailyCode(d, 3, 'mace'), 'R3GM-261206');
  const s = D.newRun('R2GB-48213'); s.phase = 'over'; s.over = { won: true, floor: 3, score: 900 };
  const t = D.shareText(s);
  assert.ok(t.startsWith('Pip Climb \u00b7 Level 2 \u00b7 Guardian \u00b7 Shove Shield'), t);
  assert.equal(D.parseResult(t).code, 'R2GB-48213');
  // Maps, foes and dice come from the digits only: the same as the Warrior code.
  for (let i = 0; i < 30; i++) {
    const n = String(i * 77).padStart(5, '0'), a = D.newRun('RSN-' + n), b = D.newRun('RGT-' + n);
    for (let f = 1; f <= 3; f++) assert.deepEqual(D.floorMap(a.seed, f, 0), D.floorMap(b.seed, f, 0));
    D.enter(a, 0); D.enter(b, 0);
    assert.deepEqual(a.fight.dice, b.fight.dice); assert.equal(a.fight.hp, b.fight.hp);
  }
  assert.deepEqual(Object.fromEntries(Object.keys(GUARD_PRINT).map((k) => [k, [codePrint(D, k, [''], true), codePrint(D, k, ['2'], true)]])), GUARD_PRINT);
  // The other classes' pins hold (old code families unchanged).
  for (const k in MAGE_PRINT) assert.deepEqual([codePrint(D, k, [''], true), codePrint(D, k, ['2'], true)], MAGE_PRINT[k], 'R' + k + '-');
});

test('v1.28.0 Guardian start: 28 health, weapon locked first, kit, class numbers, unlock, names', () => {
  const k = D.cls('guardian');
  assert.deepEqual([k.hp, k.open, k.openCls, k.grudgeStart, k.grudgeMax, k.thornsFade, k.thornsMax], [28, 0, 'mage', 0, 10, 1, 5]);
  const s = D.newRun('RGS-48213');
  assert.deepEqual(s.gear.map((g) => g.id), ['spiked', 'shield', 'taunt', 'sstrike']);
  assert.equal(s.hp, 28); assert.ok(D.locked(s, 0)); assert.deepEqual(s.arts, []);
  assert.deepEqual(D.newRun('RGT-48213').arts, ['plate'], 'Heavy Plate comes with the Tower Shield');
  for (const c of ['RGM-48213', 'RGB-48213']) assert.deepEqual(D.newRun(c).arts, []);
  assert.deepEqual(D.SHIELDS.map((w) => [w.ch, w.id, w.open]), [['T', 'tower', -1], ['S', 'spiked', 0], ['M', 'mace', 1], ['B', 'bash', 2]]);
  // Shown names after the name check (ids stay).
  assert.deepEqual(['tower', 'spiked', 'mace', 'bash', 'taunt', 'hide', 'hold', 'spite', 'retaliate', 'bramble', 'unbreak'].map((id) => D.CARDS[id].name),
    ['Tower Shield', 'Spiked Shield', 'Grudge Mace', 'Shove Shield', 'Taunt', 'Hide Coat', 'Hold Fast', 'Get Even', 'Hit Back', 'Bramble Wall', 'Unbreakable']);
  assert.deepEqual(['heart', 'bark', 'plate'].map((id) => D.ARTS[id].name), ['Old Scar', 'Bark Plate', 'Heavy Plate']);
  for (const id of ['tower', 'taunt', 'hide', 'retaliate', 'unbreak']) assert.equal(D.cardCls(id), 'guardian', id);
  assert.equal(D.cardCls('buckler'), 'warrior', 'Buckler keeps its tint');
  assert.equal(D.cardCls('herbs'), '');
  // A fresh Guardian fight: Grudge 0, Thorns 0; other classes carry no Guardian state.
  const g = guardAt();
  assert.deepEqual([g.fight.grudge, g.fight.thorns, g.fight.taunt], [0, 0, false]);
  const w = fightAt('RSN-48213');
  assert.ok(!('grudge' in w.fight) && !('thorns' in w.fight) && !('keep' in w.fight), 'the Warrior has none of it');
});

test('v1.28.0 Grudge (v1.30.1: +1 a hit, +2 past your block), at most 10, 0 each fight; none from a Mute move; Mute stops spending', () => {
  const s = guardAt('RGM-48213', [1, 1, 1, 1], 'bat', 0);   // Bite 2 x 2
  D.endTurn(s);
  assert.equal(s.fight.grudge, 4, 'two hits past no block: 2 each');
  s.fight.dice = [{ v: 2, on: -1 }]; s.fight.step = 0;
  D.place(s, 0, gi(s, 'shield'));                           // block 2: the first hit is stopped
  D.endTurn(s);
  assert.equal(s.fight.grudge, 7, 'a blocked hit gives 1, the one past block 2');
  s.fight.grudge = 9; s.fight.step = 0; D.endTurn(s);
  assert.equal(s.fight.grudge, 10, 'at most 10');
  // A Mute move (the Spider's Pounce, rules 3) gives no Grudge.
  const m = guardAt('RGM-48213', [1, 1, 1, 1], 'spider', 1);
  D.endTurn(m);
  assert.deepEqual([m.fight.grudge, m.fight.mute], [0, 1]);
  // Mute: the Grudge Mace deals the die only, and the Grudge stays.
  m.fight.grudge = 5; m.fight.dice = [{ v: 4, on: -1 }]; m.fight.hp = 50; m.fight.block = 0;
  D.place(m, 0, 0);
  assert.deepEqual([m.fight.hp, m.fight.grudge], [46, 5]);
  assert.match(D.STATUS.mute.text, /Guardian gets and spends no Grudge/);
  // A new fight: 0 again.
  const n = guardAt('RGM-48213'); n.fight.grudge = 7;
  D.startFight(n, 'rat', 0, false, false);
  assert.equal(n.fight.grudge, 0);
});

test('v1.28.0 Thorns: each foe hit (blocked too) costs it your Thorns, at most 5 (v1.30.1), drop by 1 a turn; a kill stops the move', () => {
  const s = guardAt('RGS-48213', [3, 1, 1, 1], 'bat', 0);   // Bite 2 x 2
  const r = D.place(s, 0, 0);                               // Spiked Shield (v1.132.0): no block, Thorns 3 -1
  assert.deepEqual(r.ev.filter((e) => e.k === 'thorns').map((e) => e.total), [2]);
  const hp = s.fight.hp, ev = D.endTurn(s);
  // it_e5eda82b: a Spiked Shield run's Thorns are used up 4 a hit (D.GTUNE.spikedUse): the 1st hit meets 2, the 2nd none.
  assert.equal(D.GTUNE.spikedUse, 4);
  assert.equal(hp - s.fight.hp, 2, 'two hits: 2 Thorns, then used up');
  assert.equal(ev.find((e) => e.k === 'thorned').n, 2);
  assert.equal(s.fight.thorns, 0, 'used up, nothing left to drop');
  const u = guardAt('RGS-48213', [3, 1, 1, 1], 'bat', 0); u.fight.thorns = 5; const uh = u.fight.hp; D.endTurn(u);
  assert.equal(uh - u.fight.hp, 5 + 1, 'Thorns 5: the 1st hit meets 5, the 2nd 1 (5 - 4)');
  assert.equal(u.fight.thorns, 0, '1 - 4 is 0, not below');
  const t = guardAt('RGT-48213', [5, 3, 6, 2], 'bat', 0); t.fight.thorns = 2; const th = t.fight.hp; D.endTurn(t);
  assert.deepEqual([th - t.fight.hp, t.fight.thorns], [4, 1], 'a Tower Shield run: two hits, 2 Thorns each, then drop 1');
  s.fight.thorns = 4; s.fight.turn++; s.fight.uses = {}; s.fight.dice = [{ v: 2, on: -1 }]; D.place(s, 0, 0);   // v1.132.0: a new turn (the 1st Spiked die), 2 -1
  assert.equal(s.fight.thorns, 5, 'at most 5');
  // A guard move: no hit, no Thorns damage; they still drop.
  const g = guardAt('RGS-48213', [3, 3, 3, 3], 'slime', 1);
  g.fight.thorns = 3; const gh = g.fight.hp; D.endTurn(g);
  assert.deepEqual([g.fight.hp, g.fight.thorns], [gh, 2]);
  // A kill by Thorns stops the move: you lose nothing.
  const k = guardAt('RGS-48213', [3, 3, 3, 3], 'bat', 0);
  k.fight.thorns = 4; k.fight.hp = 3; const myHp = k.hp;
  const kev = D.endTurn(k);
  assert.ok(kev.some((e) => e.k === 'won') && k.hp >= myHp, 'Thorns win the fight before the hit lands');
  // Bark Plate: Thorns +1 at the start of each of your turns.
  const b = guardAt('RGS-48213'); b.arts.push('bark'); b.fight.thorns = 0;
  D.endTurn(b);
  assert.equal(b.fight.thorns, 1);
  // Other classes never get Thorns.
  const w = fightAt('RSN-48213'); w.arts.push('bark'); D.endTurn(w);
  assert.ok(!('thorns' in w.fight));
});

test('v1.28.0 weapons: Tower, Spiked, Grudge Mace, Shove Shield, their + and ++', () => {
  const blk = (r) => r.ev.filter((e) => e.k === 'block').map((e) => e.n);
  let s = guardAt('RGT-48213', [5, 3, 6, 2]);
  assert.match(D.why(s, 1, 0), /takes a 4\+/);
  let r = D.place(s, 0, 0);
  assert.deepEqual([blk(r), s.fight.thorns], [[1], 0], 'Tower: v1.132.0 block the die -4, no Thorns on a 5');
  s.fight.uses = {}; r = D.place(s, 2, 0); assert.deepEqual([blk(r), s.fight.thorns], [[2], 1], 'Tower: a 6 blocks 2 and gives Thorns +1');
  // v1.56.0: + and ++ are paths (Wall Back by default): the need and the block stay.
  s = guardAt('RGT-48213', [3, 6]); s.gear[0].up = true; assert.match(D.why(s, 0, 0), /takes a 4\+/, 'Tower+: still 4+');
  s.gear[0].up = 2; r = D.place(s, 1, 0); assert.deepEqual(blk(r), [2], 'Tower++: the die -3 (v1.132.0: base -4, ++ +1)');
  s = guardAt('RGS-48213', [4, 3]);
  assert.match(D.why(s, 0, 0), /takes a 1\u20133/);
  s.gear[0].up = true; r = D.place(s, 1, 0); assert.deepEqual([blk(r), s.fight.thorns], [[0], 2], 'Spiked+ (Thorn Store): v1.132.0 no block, Thorns 3 -1');
  s.gear[0].up = 2; s.fight.uses = {}; assert.match(D.why(s, 0, 0), /takes a 1\u20133/, 'Spiked++: still 1-3');
  // Grudge Mace: the die + all your Grudge (v1.37.0: x1.5; v1.132.0: x1.25; v1.196.2: x1.75, round down), Grudge to 0.
  s = guardAt('RGM-48213', [4, 1, 6]); s.fight.grudge = 6;
  assert.equal(D.preview(s, 0, 0), 'Deal 14 (Grudge 6)');   // v1.196.2: 4 + 6 x1.75 (v1.132.0 x1.25: 11)
  r = D.place(s, 0, 0);
  assert.deepEqual([99 - s.fight.hp, s.fight.grudge], [14, 0]);
  s.fight.uses = {};
  assert.match(D.why(s, 1, 0), /takes a 2\+/);
  s.gear[0].up = 2; assert.match(D.why(s, 1, 0), /takes a 2\+/, 'Mace++: still 2+');
  // Shove Shield: block the die, deal all your block, half of it is used up.
  s = guardAt('RGB-48213', [3, 3]);
  D.place(s, 0, gi(s, 'shield'));
  r = D.place(s, 1, 0);
  assert.deepEqual([99 - s.fight.hp, s.fight.pBlock], [6, 3], 'block 3 + 3, deal 6, keep 3');
  s = guardAt('RGB-48213', [1]); s.gear[0].up = 2; D.place(s, 0, 0);
  assert.deepEqual([99 - s.fight.hp, s.fight.pBlock, s.fight.thorns], [1, 0, 0], 'Shove++ (Spike Shove): block 1, deal 1, 1 used: no Thorns (v1.132.0: 1 a 2 used)');
  // Locked and upgraded by bosses like every weapon.
  const b = guardAt('RGM-48213', [6]); b.fight.foe = 'toad'; b.at = bossOf(b); b.xp = D.XP_AT[b.xpN] - D.XP.boss; b.fight.hp = 1;
  D.place(b, 0, 0);
  assert.deepEqual([b.gear[0].up, b.won.wup.to], [true, 'Grudge Mace+']);
});

test('v1.28.0 Taunt: a Guard, Roar, Brew or Hex becomes the first attack (no status); rests 2 turns; Thorns +1', () => {
  const s = guardAt('RGS-48213', [2, 2, 2, 2], 'slime', 1);   // Guard 4
  assert.equal(D.intent(s.fight).k, 'guard');
  const r = D.place(s, 0, gi(s, 'taunt'));
  assert.ok(r.ev.some((e) => e.k === 'taunt'));
  assert.equal(s.fight.thorns, 1);
  const it = D.intent(s.fight);
  assert.deepEqual([it.k, it.name, it.n, it.x, !!it.fx], ['hit', 'Slap', 3, 1, false], 'the first attack, Slap 3, and no Clumsy');
  assert.equal(D.intentText(s.fight), 'Slap 3 (Taunt)');
  const ev = D.endTurn(s);
  assert.ok(ev.some((e) => e.k === 'hurt') && !ev.some((e) => e.k === 'guard' || e.k === 'status'));
  assert.deepEqual([s.fight.step, s.fight.taunt, s.fight.block], [2, false, 0], 'the list moved on by one; no Guard');
  assert.match(D.why(s, 0, gi(s, 'taunt')), /ready again in 2 turns/);
  D.endTurn(s); D.endTurn(s);
  assert.equal(D.coolLeft(s.fight, gi(s, 'taunt')), 0, 'ready on turn 4');
  // An attack stays as it is; a Brew (Witch) and a Roar (Orc) turn into the first attack.
  const a = guardAt('RGS-48213', [1], 'bat', 1); D.place(a, 0, gi(a, 'taunt'));
  assert.deepEqual([D.intent(a.fight).n, D.intent(a.fight).x], [4, 1]);
  const w = guardAt('RGS-48213', [1], 'witch', 2); D.place(w, 0, gi(w, 'taunt'));
  assert.equal(D.intentText(w.fight), 'Zap 8 (Taunt)');
  const o = guardAt('RGS-48213', [1], 'orc', 1); D.place(o, 0, gi(o, 'taunt'));
  assert.equal(D.intent(o.fight).name, 'Smash');
  // v1.43.0: Taunt is a quest item (Sore Pride): no + (an old Taunt+ plays as Taunt: a 2 gives Thorns +1).
  const u = guardAt('RGS-48213', [2]); u.gear[gi(u, 'taunt')].up = true; D.place(u, 0, gi(u, 'taunt'));
  assert.equal(u.fight.thorns, 1);
  assert.equal(D.card({ id: 'taunt', up: true }).name, 'Taunt');
});

test('v1.28.0 Heavy Plate: attack cards deal 1 less a hit; Thorns are not cut', () => {
  const s = guardAt('RGT-48213', [4, 4, 4, 4], 'bat', 0);
  s.gear.push({ id: 'spite', up: false });
  D.place(s, 0, gi(s, 'spite'));
  assert.equal(99 - s.fight.hp, 5, 'v1.33.0 Get Even (split): a 4 deals 4 +2, -1');
  s.fight.dice[1].v = 6; D.place(s, 1, 0);   // Tower: Thorns 1 (v1.132.0: on a 6 only; v1.65.0; v1.30.1: 2)
  const hp = s.fight.hp; D.endTurn(s);
  assert.equal(hp - s.fight.hp, 2 * D.GTUNE.towerThorns, 'two hits, the Thorns each, not cut');
  const w = guardAt('RGM-48213', [4]); D.place(w, 0, 0);
  assert.equal(99 - w.fight.hp, 4, 'no Heavy Plate on a Mace run');
});

test('v1.28.0 Guardian rewards: own pools; Old Scar (Grudge 15, half carries); Bark Plate in the draw; the reward cards', () => {
  const ids = new Set(), rares = new Set(), arts = new Set();
  for (let i = 0; i < 80; i++) {
    const s = D.newRun('RGS-' + String(i * 31).padStart(5, '0')); s.at = 4;
    for (const k of ['fight', 'elite', 'chest', 'boss']) D._offer(s, k).forEach((o) => { if (o.t === 'gear') (k === 'fight' ? ids : rares).add(o.id); if (o.t === 'art') arts.add(o.id); });
  }
  assert.deepEqual([...ids].sort(), D.GPOOL.filter((id) => id !== 'herbs').concat(['shake']).sort());   // v1.35.0: the Herbs draw is Herbs+ (a potion); v1.95.0 + Shake Off
  assert.deepEqual([...rares].sort(), D.GRARE.concat(['slip']).sort());   // v1.95.0 + Slip Free
  assert.ok(arts.has('bark') && arts.has('heart') && arts.has('brace') && !arts.has('lantern') && !arts.has('wolf') && !arts.has('edge') && !arts.has('gem') && !arts.has('drum'), [...arts].join());
  // Old Scar: Grudge max 15; half (round down) carries to the next fight.
  const g = guardAt('RGM-48213', [6], 'rat', 0); g.arts.push('heart');
  assert.equal(D.grudgeMax(g), 15);
  g.fight.grudge = 14; g.fight.step = 0; g.fight.add = 5; D.endTurn(g);
  assert.equal(g.fight.grudge, 15);
  g.fight.grudge = 9; g.fight.hp = 1; g.fight.dice = [{ v: 6, on: -1 }]; g.fight.uses = {};
  g.gear.push({ id: 'sword', up: false });
  D.place(g, 0, g.gear.length - 1);
  assert.equal(g.scar, 4, 'half of 9');
  D.startFight(g, 'rat', 0, false, false);
  assert.equal(g.fight.grudge, 4);
  // The cards.
  const c = guardAt('RGS-48213', [5, 4, 3, 6]);
  const add = (id, up) => { c.gear.push({ id, up: !!up }); return c.gear.length - 1; };
  const g0 = c.fight.grudge, hc = add('hide');
  assert.ok(D.why(c, 1, hc), 'v1.36.0 Hide Coat takes odd dice, not a 4');
  D.place(c, 0, hc); assert.equal(c.fight.pBlock, 6, 'Hide Coat: 5 + 1'); assert.equal(c.fight.grudge, g0 + 1, 'Hide Coat: Grudge +1');
  const hf = add('hold'); D.place(c, 1, hf); assert.equal(c.fight.pBlock, 9, 'Hold Fast: block 3');
  c.fight.foe = 'rat'; c.fight.step = 1; c.fight.add = 0;   // Bite 3
  D.endTurn(c);
  assert.equal(c.fight.pBlock, 6, 'Hold Fast: 6 of the 6 left stay (at most 6)');
  assert.equal(c.fight.keep, 0);
  const e = guardAt('RGS-48213', [2, 2, 2, 2]); e.fight.grudge = 5;
  const ge = e.gear.push({ id: 'spite', up: false }) - 1;
  D.place(e, 0, ge); assert.deepEqual([99 - e.fight.hp, e.fight.grudge], [4, 5], 'Get Even: 2 + half of 5, Grudge kept');
  const hb = e.gear.push({ id: 'retaliate', up: false }) - 1;
  D.place(e, 1, hb); assert.deepEqual([99 - e.fight.hp, e.fight.grudge], [19, 0], 'Hit Back: 3 for each of 5 (v1.31.0; was 2)');
  const bw = e.gear.push({ id: 'bramble', up: true }) - 1;
  e.fight.dice.push({ v: 4, on: -1 });
  D.place(e, e.fight.dice.length - 1, bw); assert.equal(e.fight.thorns, 4, 'Bramble Wall+: Thorns +4');
  const ub = guardAt('RGS-48213', [6], 'goblin', 0); ub.fight.add = 0;   // Stab 5
  const uc = ub.gear.push({ id: 'unbreak', up: false }) - 1;
  D.place(ub, 0, uc);
  const before = ub.hp, uev = D.endTurn(ub);
  assert.equal(before - ub.hp, 1, 'Unbreakable: the hit deals 1');
  assert.equal(ub.fight.grudge, 2, 'and still gives Grudge (2: past your block)');
  assert.equal(uev.find((x) => x.k === 'hurt').capped, 4);
  assert.equal(ub.fight.unb, false, 'only that move');
});

test('v1.28.0 Guardian: save and restore mid-fight with Grudge and Thorns; a kill ends the fight', () => {
  const s = guardAt('RGM-48213'); s.fight.grudge = 4; s.fight.thorns = 3; s.fight.taunt = true;
  const back = D.restore(clone(s));
  assert.deepEqual([back.fight.grudge, back.fight.thorns, back.fight.taunt], [4, 3, true]);
  s.fight.hp = 2; D.place(s, 0, 0);
  assert.equal(s.phase, 'reward');
});

test('v1.28.0 balance: bot over 30 codes per Guardian weapon (L0), in reach of the others', () => {
  for (const w of D.SHIELDS) {
    const r = sim(30, 0, 0, 'G' + w.ch);   // 30 codes: Guardian fights run long
    console.log('Guardian ' + w.name + ' L0: ' + r.winPct + '%');
    assert.ok(r.winPct >= 0 && r.winPct <= 92, w.name + ': ' + r.winPct);   // v1.86.0: 92, XP steps (Shove L0 66 -> 78 on 200 codes; 90 on these 30)   // v1.62.0: 80, elite notches at L0 (Spiked 63.3 -> 73.3 on 30 codes). v1.39.0: 70 (Spare Die min 3, 5 gold a skipped reward)   // v1.37.0: 60 (was 50); Spite Strike in the kit (200 codes: Tower 48, Spiked 54)
  }
});

// ---- v1.29.0 meta-progression: Pips, hero trees, foe threats (games/dice/dice-meta.js) ----
const M = require('../games/dice/dice-meta.js');
const mk = (code, own, thr) => M.apply(D.newRun(code), own, thr);
const ALL_THR = () => Object.fromEntries(M.THREATS.map((x) => [x.id, x.ranks]));
// Walk into the first room of kind `type` on floor 1 (boss door open), as the fingerprint test does.
function enterKind(s, type) {
  const G = D.GATE; D.GATE = [0, 0, 0];
  try {
    const m = D.mapOf(s), n = m.types.findIndex((t, i) => t === type && i > 0);
    if (n < 0) return -1;
    s.at = parentOf(s, n); s.phase = 'map'; s.keys = 1;
    assert.ok(D.enter(s, n));
    return n;
  } finally { D.GATE = G; }
}
function codeWith(type, cls) {
  for (let i = 0; i < 400; i++) {
    const code = 'R' + (cls || 'S') + 'N-' + String(10000 + i);
    if (D.floorMap(D.parseCode(code).seed, 1, 0).types.slice(1).includes(type)) return code;
  }
  throw new Error('no code with ' + type);
}

test('v1.29.0 Pips: fight 1, elite 2, boss 6 (v1.154.0; was 5), run won 10; x level (L0 0.5 .. L3 1.5; v1.89.0, was L5), +6% a threat point on L3, round down; Zen 0', () => {
  const s = { fights: 6, elites: 2, bosses: 3, level: 0, over: { won: true } };
  assert.equal(M.pipsBase(s), 38);
  // v1.89.0 levels 0-3: level 3 pays what level 5 did (x1.5; was x1.1); an old level 4 or 5 run pays as level 3.
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((lv) => M.pips(Object.assign({}, s, { level: lv }))), [19, 26, 34, 57, 57, 57]);
  assert.equal(M.pips(Object.assign({}, s, { level: 3, thrPick: { hit: 1, hp: 2 } })), 70);   // 38 x 1.5 x 1.24 = 70.7 (v1.85.0: +6% a point, was 10%)
  assert.equal(M.pips(Object.assign({}, s, { level: 2, thrPick: { hit: 2 } })), 34);           // threats count on L3 only
  assert.equal(M.pips(Object.assign({}, s, { level: D.ZEN })), 0);
  assert.equal(M.pips({ fights: 2, elites: 0, bosses: 0, level: 0, over: { won: false } }), 1);  // a loss earns too
  assert.equal(M.threatPts(ALL_THR()), M.MAX_PTS);
  assert.equal(M.MAX_PTS, 23);   // v1.78.0: + Foe Dice (2)   // v1.31.0: + Foe Guard (2 ranks x 1) and More Traits (2); v1.41.0: + Bitter Crown (1)
  for (const x of M.THREATS) assert.equal(D.THREAT_PTS[x.id], x.pts, x.id);   // dice.js share text reads its own copy
  assert.equal(D.TREE_ART_ODDS, M.ART_ODDS);
  const sh = mk('R3SN-48213', [], { hit: 2 }); sh.over = { won: false, floor: 1, score: 0 };
  assert.ok(D.shareText(sh).startsWith('Pip Climb \u00b7 Level 3+4'));
  assert.ok(D.shareText(mk('R3SN-48213', [], null)).startsWith('Pip Climb \u00b7 Level 3\n'));
  assert.equal(D.parseResult(D.shareText(sh)).code, 'R3SN-48213');
  assert.equal(mk('R5SN-48213', [], { hit: 2 }).thr.hit, 2, 'an old R5 code is level 3: threats on');
  // A real bot run: Pips from its own counts.
  const r = bot('R1SN-00007');
  assert.equal(r.pips, Math.floor(M.pipsBase(r.s) * 7 / 10) + Math.floor(r.s.gold / 20));   // v1.39.0: + gold left / 20
  const st = M.blank();
  assert.equal(M.earn(st, r.s), r.pips);
  assert.equal(st.pips, r.pips); assert.equal(st.earned, r.pips); assert.equal(st.played.warrior, true);
  assert.equal(M.threatLabel({ level: 3, thrPick: { hit: 2 } }), 'L3+4');
  assert.equal(M.threatLabel({ level: 3, thrPick: {} }), '');
  assert.equal(M.threatLabel({ level: 2, thrPick: { hit: 2 } }), '');
});

test('v1.29.0 unlocks: tree after a run won; a class tree after a run with that class; prerequisites; threats after a level 3 win (v1.89.0; was 5)', () => {
  const st = M.blank(), none = { won: -1 }, won = { won: 0 };
  assert.equal(M.treeOpen(none), false);
  assert.equal(M.cantBuy(st, none, 'tough1'), 'Win a run to open the hero tree.');
  assert.equal(M.cantBuy(st, won, 'tough1'), 'Needs 5 Pips. You have 0.');
  st.pips = 500;
  assert.equal(M.cantBuy(st, won, 'tough2'), 'Get Tough I first.');
  assert.equal(M.cantBuy(st, won, 'up'), 'Get Tough III and Guard Up I first.');
  assert.equal(M.cantBuy(st, won, 'w-start'), 'Play a run as the Warrior to open this tree.');
  assert.equal(M.tabOpen(st, won, 'common'), true);
  st.played.warrior = true;
  assert.equal(M.cantBuy(st, won, 'w-start'), '');
  assert.equal(M.cantBuy(st, won, 'a-aim'), 'Play a run as the Archer to open this tree.');
  assert.ok(M.buy(st, won, 'tough1'));
  assert.equal(st.pips, 495);
  assert.equal(M.cantBuy(st, won, 'tough1'), 'You have it.');
  assert.equal(M.buy(st, won, 'tough1'), false);
  assert.equal(M.cantBuy(st, won, 'tough2'), '');
  assert.equal(M.threatsOpen({ won: 2 }), false);
  assert.equal(M.threatsOpen({ won: 3 }), true);
  // Every prerequisite is in the same tree, and every tree has a first node.
  for (const n of M.NODES) for (const r of n.req) assert.equal(M.node(r).tree, n.tree, n.id);
  for (const t of M.TREES) assert.ok(M.treeNodes(t).some((n) => !n.req.length), t);
  // A saved state is cleaned: unknown nodes, bad ranks, bad numbers dropped.
  const c = M.clean({ pips: -3, own: ['tough1', 'nope', 'tough1'], played: { mage: 1, x: 1 }, threats: { hp: 9, hit: -1, x: 1 } });
  assert.deepEqual(c, { pips: 0, earned: 0, own: ['tough1', 'tough2'], played: { mage: true }, used: {}, threats: { hp: 3 }, ach: {}, tv: M.TV, paid: { tough1: 5, tough2: 0 }, fw: {}, kit: {}, off: {}, toff: {}, split: true });   // v1.38.0 ach; v1.85.0 an old save: Tough II free; v1.88.2 off
});

test('v1.29.0 respec: every box back (all trees, or one); v1.85.0: 70% of the Pips', () => {
  const st = M.blank(), lv = { won: 0 };
  st.pips = 1000; st.played.archer = true;
  ['tough1', 'tough2', 'purse', 'a-hp', 'a-duck'].forEach((id) => assert.ok(M.buy(st, lv, id), id));
  const ac = M.node('a-hp').cost + M.node('a-duck').cost;   // v1.32.0: class boxes re-costed
  assert.equal(st.pips, 1000 - 5 - 10 - 5 - ac);
  assert.equal(M.spentOn(st, 'archer'), ac);
  assert.equal(M.respec(st, 'archer'), Math.floor(ac * 0.7));
  assert.deepEqual(st.own, ['tough1', 'tough2', 'purse']);
  assert.equal(M.respec(st), 14);
  assert.deepEqual(st.own, []);
  assert.equal(st.pips, 1000 - 20 - ac + Math.floor(ac * 0.7) + 14);
});

test('v1.29.0 tree off: no nodes and no threats change nothing (same run, same bot result)', () => {
  for (const code of ['R-48213', 'RSN-48213', 'R3AXN-261204', 'R5MO-12345']) {
    const a = D.newRun(code, 0), b = mk(code, [], null);
    assert.equal(b.tree, null); assert.equal(b.thr, null);
    delete b.tree; delete b.thr; delete b.thrPick;
    assert.deepEqual(b, a, code);
  }
  for (const code of ['R-12345', 'RSN-00003', 'R5ASN-00004']) {
    const a = bot(code), b = bot(code, { own: [], thr: {} });
    assert.deepEqual([b.won, b.floor, b.score, b.turns], [a.won, a.floor, a.score, a.turns], code);
  }
  // Threats on a run that is not level 3 (v1.89.0; was 5) do nothing.
  assert.equal(mk('R2SN-48213', [], ALL_THR()).thr, null);
  assert.equal(mk('RZSN-48213', [], ALL_THR()).thr, null);
  // Class nodes work only for their class.
  assert.equal(M.perks(['a-aim'], 'warrior'), null);
  assert.deepEqual(M.perks(['a-aim', 'tough1'], 'archer'), { freeAim: 1, hp: 1 });
});

test('v1.29.0 Common nodes: Tough, Coin Purse, Haggle, Warm Fire, Guard Up, Second Look, Up Again', () => {
  const s = mk('RSN-48213', ['tough1', 'tough2', 'tough3', 'tough4', 'purse', 'purse2']);
  assert.deepEqual([s.hp, s.maxHp, s.gold], [30, 30, 20]);   // v1.31.0: Coin Purse 20 (was 15); v1.85.0: in steps
  // Haggle: 18 gold; Warm Fire: +5 sleep (v1.31.0; was +3).
  const camp = codeWith('rest');
  const a = mk(camp, []), b = mk(camp, ['purse', 'purse2', 'haggle', 'tough1', 'fire', 'fire2']);
  a.gold = b.gold = 40;
  enterKind(a, 'rest'); enterKind(b, 'rest');
  assert.equal(D.upCost(b), 18);
  assert.deepEqual(b.offer.filter((o) => o.t === 'up').map((o) => [o.id, o.cost]), a.offer.filter((o) => o.t === 'up').map((o) => [o.id, 18]));
  assert.equal(b.offer[0].n, Math.ceil(b.maxHp * D.CAMP_HEAL[0]) + 3);   // v1.35.0 Warm Fire +3 (was +5)
  // Guard Up: 3 block on turn 1 only (the Mage: 3 Aura; v1.31.0, was 2).
  const g = mk('RSN-48213', ['tough1', 'fire', 'fire2', 'guard', 'guard2']);
  D.enter(g, 0);
  assert.equal(g.fight.pBlock, 3);
  D.endTurn(g);
  if (g.fight) assert.equal(g.fight.pBlock, 0);
  const gm = mk('RMO-48213', ['tough1', 'fire', 'fire2', 'guard', 'guard2']);
  D.enter(gm, 0);
  assert.equal(gm.fight.aura, 3);
  // Second Look: a fight reward shows 1 more gear card, the code's own picks first and unchanged.
  for (let i = 0; i < 40; i++) {
    const code = 'RSN-' + String(20000 + i * 7), x = mk(code, []), y = mk(code, ['purse', 'purse2', 'haggle', 'roll', 'roll2', 'look']);
    x.at = y.at = 3;
    const ox = D._offer(x, 'fight'), oy = D._offer(y, 'fight');
    assert.deepEqual(oy.slice(0, 3), ox, code);
    assert.equal(oy.length, 4);
    assert.ok(oy[3].t === 'gear' || oy[3].t === 'up' || oy[3].t === 'heart');
    const ex = D._offer(x, 'elite'), ey = D._offer(y, 'elite');
    assert.deepEqual(ey.slice(0, 3), ex);
    assert.equal(ey.length, 4);
  }
  // Up Again: once a run, at 0 health back up with 50% (v1.31.0, was 30%; after the Bone Charm).
  const u = fightAt('RSN-48213', [1], 'rat', 0);
  M.apply(u, ['tough1', 'tough2', 'tough3', 'fire', 'guard', 'up', 'up2']);
  u.hp = 1; u.fight.pBlock = 0;
  const ev = D.endTurn(u);
  assert.ok(ev.some((e) => e.k === 'upagain'));
  assert.equal(u.hp, Math.ceil(u.maxHp * 0.4));   // v1.35.0 Up Again 40% (was 50%)
  assert.equal(u.windUsed, true);
  u.hp = 1; u.fight.pBlock = 0; u.fight.step = 0;
  D.endTurn(u);
  assert.equal(u.phase, 'over');
});

test('v1.29.0 Lucky Roll: 2 more re-rolls a fight (v1.31.0; was 1) on its own dice stream; the code\u2019s re-rolls stay the same', () => {
  // Level 0 (2 re-rolls): the first two match the run with no tree, the 3rd and 4th are the tree's (D.rollT).
  const code = 'RSN-48213', a = mk(code, []), b = mk(code, ['purse', 'purse2', 'haggle', 'roll', 'roll2']);
  D.enter(a, 0); D.enter(b, 0);
  assert.deepEqual(b.fight.dice, a.fight.dice);
  for (let k = 0; k < 2; k++) assert.deepEqual(D.reroll(b, [0, 1]), D.reroll(a, [0, 1]));
  assert.equal(D.canReroll(a), false);
  assert.equal(D.canReroll(b), true);
  const t = D.reroll(b, [0]);
  assert.equal(t[0].v, D.rollT(b.seed, 1, 0, 1, 0, 1));
  assert.equal(D.reroll(b, [0])[0].v, D.rollT(b.seed, 1, 0, 1, 0, 2));
  assert.equal(D.canReroll(b), false);
  // After the fight's turns the dice are still the code's dice.
  D.endTurn(a); D.endTurn(b);
  if (a.fight && b.fight) assert.deepEqual(b.fight.dice.map((x) => x.v), a.fight.dice.map((x) => x.v));
  // Level 5 (no re-rolls): the tree's two work.
  const c = mk('R5SN-48213', ['purse', 'purse2', 'haggle', 'roll', 'roll2']);
  D.enter(c, 0);
  assert.equal(c.fight.rrLeft, 0);
  assert.equal(D.canReroll(c), true);
  const c0 = c.fight.dice.findIndex((x) => !x.stuck);
  assert.ok(D.reroll(c, [c0]) && D.reroll(c, [c0]));
  assert.equal(D.canReroll(c), false);
  // The tree stream is not the code's stream.
  let same = 0;
  for (let i = 0; i < 600; i++) if (D.rollT(i, 1, 0, 1, 0, 1) === D.roll(i, 1, 0, 1, 0, 101)) same++;
  assert.ok(same < 160, 'independent: ' + same + ' of 600 match');
});

test('v1.29.0 Warrior nodes: Fury 1 at the start, Fury max 4, Torch burn 3, weapon starts +, Battle Drum more often', () => {
  const own = ['w-start', 'w-max', 'w-torch', 'honed', 'w-art'];
  const s = mk('RFN-48213', own);
  assert.equal(D.upLv(s.gear[0]), 0);   // v1.33.0: Honed starts it plain (not '-'); + and ++ after the bosses
  assert.equal(D.card(s.gear[0], s).name, 'Fire Sword');
  D.enter(s, 0);
  assert.equal(s.fight.fury, 1);
  assert.equal(D.furyMax(s), 4);
  assert.equal(D.furyMax(mk('RFN-48213', [])), 3);
  s.fight.dice = [{ v: 6, on: -1 }];
  s.fight.hp = s.fight.max = 99; s.fight.burn = 0;
  s.gear.push({ id: 'torch', up: false });   // v1.39.0: the Fire Sword's kit has the Ember Fan
  const ti = s.gear.findIndex((g) => g.id === 'torch');
  assert.equal(D.card(s.gear[ti], s).text, 'Burn 4');   // v1.39.0: Torch 3, Hot Torch +1
  D.place(s, 0, ti);
  assert.equal(s.fight.burn, 4);
  // Fury caps at 4.
  s.fight.fury = 3; s.fight.foe = 'bat'; s.fight.step = 0; s.fight.pBlock = 0; s.hp = s.maxHp = 99;
  D.endTurn(s);
  assert.equal(s.fight.fury, 4);
  // An old code (rules 1) has no Fury, tree or not.
  const o = mk('R-48213', own); D.enter(o, 0);
  assert.equal(o.fight.fury, 0);
  // v1.33.0: Honed starts the weapon plain (no '-'); + after the floor 1 boss, ++ after floor 2.
  const w = mk('RSN-48213', own);
  assert.equal(D.upLv(w.gear[0]), 0); assert.ok(!w.gear[0].dn);
});

test('v1.29.0 class artifact call: an extra pick on its own stream; the code\u2019s own picks stay the same', () => {
  let more = 0, n = 0;
  for (const [cls, art, nodes] of [['S', 'drum', ['w-start', 'w-max', 'w-art']], ['AS', 'prism', ['a-duck', 'a-trap', 'a-art']], ['MO', 'gem', ['m-start', 'm-max', 'm-art']]]) {
    for (let i = 0; i < 60; i++) {
      const code = 'R' + cls + (cls === 'MO' ? '' : 'N') + '-' + String(30000 + i * 11);
      for (const kind of ['boss', 'elite', 'chest']) {
        const a = mk(code, []), b = mk(code, nodes);
        a.at = b.at = 5;
        const oa = D._offer(a, kind), ob = D._offer(b, kind);
        assert.deepEqual(ob.slice(0, oa.length), oa, code + ' ' + kind);
        n++;
        if (ob.length > oa.length) { more++; assert.deepEqual(ob[oa.length], { t: 'art', id: art, more: true }); }
        assert.ok(ob.length <= oa.length + 1);
      }
      const a = mk(code, []), b = mk(code, nodes);
      a.at = b.at = 3;
      assert.deepEqual(D._offer(b, 'fight'), D._offer(a, 'fight'));   // a fight never shows it
    }
  }
  assert.ok(more > n * 0.25 && more < n * 0.5, more + ' of ' + n);
});

test('v1.29.0 Archer nodes: Quick Aim (a 2nd Aim once a fight), Low Duck block +1, Long Trap Weak 3, bow starts +', () => {
  const s = mk('RASN-48213', ['a-aim', 'a-duck', 'a-trap', 'honed']);
  assert.equal(D.card(s.gear[0], s).name, 'Short Bow');   // v1.33.0: Honed starts it plain
  D.enter(s, 0);
  const f = s.fight;
  f.dice = [{ v: 6, on: -1 }, { v: 5, on: -1 }, { v: 4, on: -1 }, { v: 1, on: -1 }];
  assert.ok(D.aim(s, 0));
  assert.equal(D.cantAim(s, 1), '');
  assert.ok(D.aim(s, 1));
  assert.equal(D.cantAim(s, 2), 'You aimed a die this turn already.');
  assert.ok(D.unaim(s));   // takes back the 2nd first
  assert.equal(f.dice[1].on, -1);
  assert.ok(D.aim(s, 1));
  f.hp = f.max = 99; f.foe = 'rat'; f.step = 1; s.hp = s.maxHp = 99;
  D.endTurn(s);
  assert.deepEqual(s.fight.dice.filter((x) => x.aim).map((x) => x.v), [6, 5]);
  // Once a fight: next turn only one Aim.
  s.fight.dice.push({ v: 3, on: -1 }, { v: 2, on: -1 });
  const k = s.fight.dice.length;
  assert.ok(D.aim(s, k - 1));
  assert.equal(D.cantAim(s, k - 2), 'You aimed a die this turn already.');
  // Duck: base Duck blocks 1; Trap: Weak 3.
  const di = s.gear.findIndex((g) => g.id === 'dodge'), tr = s.gear.findIndex((g) => g.id === 'trap');
  assert.equal(D.card(s.gear[di], s).text, 'Dodge one hit of the next move, block 1');
  assert.ok(/^A 1: foe Dazed 3/.test(D.card(s.gear[tr], s).text), 'v1.33.0 Trap is a split card: ' + D.card(s.gear[tr], s).text);
  s.fight.dice.push({ v: 6, on: -1 }, { v: 1, on: -1 });
  const n = s.fight.dice.length;
  s.fight.clumsy = 0;
  const pb = s.fight.pBlock;
  D.place(s, n - 2, di);
  assert.equal(s.fight.pBlock, pb + 1);
  D.place(s, n - 1, tr);
  assert.equal(s.fight.fweak, 3);
  // No tree: one Aim a turn, as before.
  const p = mk('RASN-48213', []); D.enter(p, 0);
  p.fight.dice = [{ v: 6, on: -1 }, { v: 5, on: -1 }];
  D.aim(p, 0);
  assert.equal(D.cantAim(p, 1), 'You aimed a die this turn already.');
});

test('v1.29.0 Mage nodes: 1 mana at the start, mana cap 16, Aura cap 13 (Still Mind 19; v1.31.0, were 2, 17, 14, 20), well starts +', () => {
  const s = mk('RMO-48213', ['m-start', 'm-max', 'm-aura', 'honed']);
  assert.equal(D.card(s.gear[0], s).name, 'Oak Well');   // v1.33.0: Honed starts it plain
  D.enter(s, 0);
  assert.equal(s.fight.mana, 1);   // v1.31.0 tuning: Spark Start 1, Deep Well +1, Thick Aura +1 (were 2, 2, 2)
  assert.equal(D.manaMax(s.fight), 16);
  assert.equal(D.auraMax(s), 13);
  s.arts.push('calm');
  assert.equal(D.auraMax(s), 19);
  s.fight.mana = 15;
  s.fight.dice = [{ v: 4, on: -1 }];
  D.place(s, 0, 0);
  assert.equal(s.fight.mana, 16);
  const p = mk('RMO-48213', []); D.enter(p, 0);
  assert.deepEqual([p.fight.mana, D.manaMax(p.fight), D.auraMax(p)], [0, 15, 12]);
});

test('v1.29.0 threats: foe numbers only (health, hits, elite block, boss health, camps, gold, Weak); same map, foes and dice', () => {
  const code = 'R3SN-48213', a = mk(code, []), b = mk(code, [], ALL_THR());
  assert.deepEqual(b.thrPick, ALL_THR());
  assert.equal(M.threatLabel(b), 'L3+23');   // v1.78.0 Foe Dice
  assert.deepEqual(D.mapOf(b), D.mapOf(a));
  D.enter(a, 0); D.enter(b, 0);
  // v1.91.1: More Traits can add Swift, which rolls half the dice on turn 1 (the first ones, same faces).
  assert.deepEqual(b.fight.dice, D.hasTrait(b.fight, 'swift') && !D.hasTrait(a.fight, 'swift') ? a.fight.dice.slice(0, Math.max(1, Math.floor(a.fight.dice.length / 2))) : a.fight.dice);
  assert.equal(b.fight.foe, a.fight.foe);
  assert.equal(b.fight.max, Math.ceil(a.fight.max * 1.3 - 1e-9));
  assert.equal(b.fight.add, a.fight.add + 2);
  assert.equal(b.fight.weak, 1);
  assert.equal(D.intent(b.fight).n, D.intent(a.fight).n + (D.intent(a.fight).k === 'hit' ? 2 : 0));
  // Bosses +40% on top of +30%; elites start with 3 block.
  assert.equal(D.foeHpOf(b, 'toad', false), Math.ceil(D.foeHp(1, 'toad', false, 5) * 1.7 - 1e-9));
  const e = mk(codeWith('elite', '5S'), [], { eblock: 1 });
  enterKind(e, 'elite');
  if (!D.hasTrait(e.fight, 'swift')) assert.equal(e.fight.block, e.fight.guard + 3, 'v1.31.0: on top of its guard');
  // Gold a quarter less; camps heal a quarter less.
  const g = fightAt('R5SN-48213', [6], 'rat', 0);
  M.apply(g, [], { gold: 1 });
  g.fight.hp = 1;
  D.place(g, 0, 0);
  assert.equal(g.won.gold, Math.floor(D.GOLD.fight * 0.75));
  const camp = codeWith('rest', '5S'), c0 = mk(camp, []), c1 = mk(camp, [], { camp: 1 });
  enterKind(c0, 'rest'); enterKind(c1, 'rest');
  assert.equal(c1.offer[0].n, Math.ceil(c0.offer[0].n * 0.75));
  assert.deepEqual(c1.offer.slice(1), c0.offer.slice(1));
  // Same offers in every room kind, threats or not.
  for (const kind of ['fight', 'elite', 'chest', 'boss']) {
    const x = mk(code, []), y = mk(code, [], ALL_THR());
    x.at = y.at = 4;
    assert.deepEqual(D._offer(y, kind), D._offer(x, kind), kind);
  }
  // Same code, same maps on every floor and the same dice in every room and turn.
  for (let i = 0; i < 30; i++) {
    const cd = 'R5ASN-' + String(40000 + i), p = mk(cd, []), q = mk(cd, ['tough1', 'purse', 'haggle', 'roll'], ALL_THR());
    for (let fl = 1; fl <= 3; fl++) { p.floor = q.floor = fl; assert.deepEqual(D.mapOf(q), D.mapOf(p)); }
  }
});

test('v1.29.0 balance: bot over 40 codes, L5 with all threats is harder; a full tree helps', () => {
  const all = { own: [], thr: ALL_THR() }, full = { own: M.NODES.map((x) => x.id), thr: null };
  const base = sim(40, 0, 5, 'SN'), hard = sim(40, 0, 5, 'SN', all), easy = sim(40, 0, 5, 'SN', full);
  assert.ok(hard.won <= base.won, JSON.stringify([hard.won, base.won]));
  assert.ok(easy.won >= base.won, JSON.stringify([easy.won, base.won]));
  assert.ok(easy.avgPips >= base.avgPips);
});

test('v1.29.0 stats: a recorded run keeps its Pips and the threats used; export and import keep them', () => {
  const store = Object.assign(DS.empty(), { on: true });
  const s = mk('R5SN-48213', [], { hit: 2 });
  DS.sync(store, s, 'v1.29.0', 1);
  assert.equal(store.cur.threat, 4);
  assert.deepEqual(store.cur.thr, { hit: 2 });
  D.enter(s, 0); DS.sync(store, s);
  s.fights = 3;
  for (let k = 0; k < 20 && s.phase === 'fight'; k++) { s.hp = 1; s.fight.pBlock = 0; s.fight.stun = false; D.endTurn(s); DS.sync(store, s); }
  assert.equal(s.phase, 'over');
  const rec = store.runs[0];
  assert.equal(rec.end, 'lost');
  assert.equal(rec.pips, M.pips(s));
  assert.ok(rec.pips > 0);
  const back = DS.parse(JSON.stringify(DS.exportObj(store))).runs[0];
  assert.deepEqual([back.pips, back.threat, back.thr], [rec.pips, 4, { hit: 2 }]);
  // No threats: 0 and {}.
  const t = Object.assign(DS.empty(), { on: true });
  DS.sync(t, mk('RSN-48213', []), 'v1.29.0', 1);
  assert.deepEqual([t.cur.threat, t.cur.thr, t.cur.pips], [0, {}, 0]);
});

test('v1.29.0 Guardian nodes: Grudge 1 at the start (v1.31.0; was 2), Grudge max 12 (Old Scar 17), Thorns drop every 2nd turn, shield starts +, Old Scar more often', () => {
  const k = D.cls('guardian');
  const own = ['g-start', 'g-max', 'g-max2', 'g-thorns', 'honed', 'g-art'];
  assert.deepEqual(M.perks(own, 'guardian'), { grudgeStart: 1, grudgeMax: 2, thornsSlow: 1, wup: 1, art: 1 });
  const s = mk('RGT-48213', own);
  assert.equal(D.card(s.gear[0], s).name, 'Tower Shield');   // v1.33.0: Honed starts it plain
  D.enter(s, 0);
  assert.equal(s.fight.grudge, k.grudgeStart + 1);
  assert.equal(D.grudgeMax(s), k.grudgeMax + 2);
  s.arts.push('heart');
  assert.equal(D.grudgeMax(s), D.SCAR_MAX + 2);
  // Thorns: no drop at the end of an odd turn, drop at the end of an even one.
  s.hp = s.maxHp = 99; s.fight.hp = s.fight.max = 999; s.fight.foe = 'slime'; s.fight.step = 1;   // a Guard: no hit
  s.fight.thorns = 3;
  const t1 = s.fight.turn;
  D.endTurn(s);
  assert.equal(s.fight.thorns, t1 % 2 === 0 ? 2 : 3);
  s.fight.foe = 'slime'; s.fight.step = 1;
  D.endTurn(s);
  assert.equal(s.fight.thorns, 2);
  // No tree: the class numbers, Thorns drop every turn.
  const p = mk('RGT-48213', []); D.enter(p, 0);
  assert.deepEqual([p.fight.grudge, D.grudgeMax(p)], [k.grudgeStart, k.grudgeMax]);
  p.fight.thorns = 3; p.fight.foe = 'slime'; p.fight.step = 1; p.hp = p.maxHp = 99; p.fight.hp = 999;
  D.endTurn(p);
  assert.equal(p.fight.thorns, 3 - k.thornsFade);
  // Guardian nodes do nothing for other classes; the Guardian tab opens once a Guardian run is played.
  assert.deepEqual(M.perks(own, 'warrior'), { wup: 1 });   // v1.74.0: Honed is a Common box (every class)
  const st = M.blank(); st.pips = 500;
  assert.equal(M.cantBuy(st, { won: 0 }, 'g-start'), 'Play a run as the Guardian to open this tree.');
  st.played.guardian = true;
  assert.equal(M.cantBuy(st, { won: 0 }, 'g-start'), '');
  // Scar Call: an extra Old Scar pick on its own stream; the code's own picks stay.
  let more = 0;
  for (let i = 0; i < 60; i++) {
    const code = 'RGT-' + String(50000 + i * 11);
    const a = mk(code, []), b = mk(code, ['g-start', 'g-max', 'g-art']);
    a.at = b.at = 5;
    const oa = D._offer(a, 'boss'), ob = D._offer(b, 'boss');
    assert.deepEqual(ob.slice(0, oa.length), oa);
    if (ob.length > oa.length) { more++; assert.deepEqual(ob[oa.length], { t: 'art', id: 'heart', more: true }); }
  }
  assert.ok(more > 10 && more < 35, more + ' of 60');
});

// ---- v1.30.1 hotfix: Freeze never on the slot-1 card; End turn always works; Guardian Grudge, Thorns and shields ----
test('v1.30.1 Freeze never picks the locked slot-1 card (weapon, the Mage\u2019s well), for any class', () => {
  let frozen = 0;
  for (const code of ['RSN-', 'RASN-', 'RMO-', 'RMF-', 'RMR-', 'RMS-', 'RGT-', 'RGS-', 'RGM-', 'RGB-']) {
    for (let i = 0; i < 40; i++) {
      const s = fightAt(code + String(30000 + i * 7));
      assert.ok(D.locked(s, 0), code);
      for (let t = 0; t < 6 && s.phase === 'fight'; t++) {
        s.fight.freeze = 1; s.fight.foe = 'slime'; s.fight.step = 1;   // a Guard move: no damage
        D.endTurn(s);
        assert.notEqual(s.fight.frozen, 0, code + i + ': the slot-1 card is never frozen');
        if (s.fight.frozen > 0) frozen++;
      }
    }
  }
  assert.ok(frozen > 1000, 'another card is frozen instead: ' + frozen);
});

test('v1.30.1 no stuck turn: a Mage with a frozen well (an old save), Mute, nothing fits: End turn still ends it', () => {
  const s = mageAt('RMO-48213', [1, 2, 3, 4, 4], 'slime', 1);
  s.fight.mana = 0; s.fight.frozen = 0; s.fight.mute = 1;
  assert.match(D.why(s, 0, 0), /frozen/);
  for (let c = 0; c < s.gear.length; c++) for (let d = 0; d < 5; d++) assert.ok(D.why(s, d, c), 'no die fits card ' + c);
  s.fight.rrLeft = 0;
  assert.equal(D.canAct(s), false, 'nothing to do but End turn');
  const t = s.fight.turn;
  D.endTurn(s);
  assert.deepEqual([s.phase, s.fight.turn, s.fight.frozen], ['fight', t + 1, -1], 'End turn works, the freeze is gone');
  assert.equal(D.canAct(s), true, 'the next turn the well takes dice');
  // A re-roll left, a spell with mana, an Archer's Aim: each counts as something to do.
  s.fight.frozen = 0; s.fight.rrLeft = 1; assert.equal(D.canAct(s), true);
  s.fight.rrLeft = 0; s.fight.mana = 15; assert.equal(D.canAct(s), true);
  const a = fightAt('RASN-48213', [6, 6, 6]); a.gear = [a.gear[0]]; a.fight.rrLeft = 0;
  assert.equal(D.canAct(a), true, 'an Archer can still Aim (or use the bow)');
  // Any class, every card frozen or used, no dice left: End turn moves on.
  for (const code of ['RSN-48213', 'RASN-48213', 'RMS-48213', 'RGB-48213']) {
    const x = fightAt(code); x.fight.dice.forEach((d) => { d.on = 99; }); x.fight.rrLeft = 0;
    const tt = x.fight.turn; x.fight.foe = 'slime'; x.fight.step = 1; D.endTurn(x);
    assert.equal(x.fight.turn, tt + 1, code);
  }
});

test('v1.30.1 Guardian: Grudge +1 a hit you take, +2 past your block; Thorns max 5; Spiked block 1, Thorns die +1; Tower block die -3', () => {
  const k = D.cls('guardian');
  assert.deepEqual([k.grudgeMax, k.thornsMax], [10, 5]);
  const s = guardAt('RGM-48213', [2, 1, 1, 1], 'bat', 0);   // Bite 2 x 2
  D.place(s, 0, gi(s, 'shield'));                           // block 2: the first hit is stopped
  D.endTurn(s);
  assert.equal(s.fight.grudge, 3, 'blocked hit 1 + hit past block 2');
  s.fight.step = 0; D.endTurn(s);
  assert.equal(s.fight.grudge, 7, 'two hits past block: +4');
  s.fight.step = 0; D.endTurn(s);
  assert.equal(s.fight.grudge, 10, 'at most 10');
  const m = guardAt('RGM-48213', [1, 1, 1, 1], 'spider', 1); D.endTurn(m);
  assert.equal(m.fight.grudge, 0, 'none from a Mute move');
  // Spiked Shield: block 1, Thorns the die +1; + the die +2; ++ takes 1-4.
  const blk = (r) => r.ev.filter((e) => e.k === 'block').map((e) => e.n);
  let g = guardAt('RGS-48213', [3, 2, 4, 1]);
  let r = D.place(g, 0, 0);   // v1.132.0: no block, Thorns the die -1
  assert.deepEqual([blk(r), g.fight.thorns], [[0], 2]);
  g.gear[0].up = true; g.fight.uses = {}; g.fight.thorns = 0; g.fight.turn++; r = D.place(g, 1, 0);   // v1.132.0: a new turn (Thorns from the 1st Spiked die a turn)
  assert.deepEqual([blk(r), g.fight.thorns], [[0], 1], 'v1.56.0 Spiked+ (Thorn Store): Thorns 2 -1');
  g.gear[0].up = 2; g.fight.uses = {}; assert.ok(D.why(g, 2, 0), 'Spiked++ still takes 1-3');
  g.fight.thorns = 5; D.place(g, 3, 0); assert.equal(g.fight.thorns, 5, 'Thorns at most 5');
  // Tower Shield: block the die -3 (1 at least), Thorns +2; ++ the die -2.
  let t = guardAt('RGT-48213', [6, 4]); r = D.place(t, 0, 0);
  assert.deepEqual([blk(r), t.fight.thorns], [[2], 1], 'v1.132.0: a 6 blocks 6 -4 and gives Thorns');
  t.gear[0].up = 2; t.fight.uses = {}; r = D.place(t, 1, 0); assert.deepEqual(blk(r), [1], 'v1.56.0 Tower++: the die -3 (1 at least)');
  assert.equal(D.card({ id: 'spiked' }).text, 'Thorns {v}\u22121 (the 1st a turn)', 'v1.132.0: no block, Thorns the die -1, the 1st Spiked die a turn');
});

test('v1.30.1 balance: Guardian runs no longer stall (turns within 3x the Sword\u2019s)', () => {
  const w = sim(30, 0, 0, 'SN');
  for (const x of D.SHIELDS) {
    const r = sim(30, 0, 0, 'G' + x.ch);
    console.log('v1.30.1 Guardian ' + x.name + ' L0: ' + r.winPct + '%, ' + r.avgTurns + ' turns (Sword ' + w.avgTurns + ')');
    assert.ok(r.avgTurns <= w.avgTurns * 3, x.name + ': ' + r.avgTurns + ' turns vs ' + w.avgTurns);   // v1.30.0: Tower 142, Spiked 106 (500 codes)
  }
});

// ---- v1.31.0: foe guard, Herbs, traits ----
// A fight with no traits and no guard (the room's own are cleared), then these traits.
function trAt(code, traits, dice, foe, step) {
  const s = fightAt(code, dice, foe, step);
  s.hp = s.maxHp = 50; s.fight.add = 0;
  s.fight.traits = traits || []; s.fight.guard = 0; s.fight.half = false;
  return s;
}
// A run on floor fl standing in a room of this kind (the draws only read seed, floor, room and level).
function at(code, fl, kind) { const s = D.newRun(code); s.floor = fl; s.at = kind === 'boss' ? bossOf(s) : 4; return s; }

test('v1.31.0 guard: amounts by floor and kind, from the code (stream 13), within D.GUARD', () => {
  assert.deepEqual(D.GUARD, { fight: [[0, 0], [0, 1], [0, 2], [0, 2]], elite: [[0, 1], [0, 2], [1, 3], [1, 3]], boss: [[0, 1], [1, 2], [1, 2], [1, 2]] });   // floor 4 as floor 3   // v1.31.0 tuning: floor 3 boss 1-2 (design 2-3)
  for (const kind of ['fight', 'elite', 'boss']) for (let fl = 1; fl <= 3; fl++) {
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const code = 'R2SN-' + String(20000 + i), g = D.foeTraits(at(code, fl, kind), kind).guard;
      assert.equal(g, D.foeTraits(at(code, fl, kind), kind).guard, 'same code, same guard');
      seen.add(g);
    }
    const [lo, hi] = D.GUARD[kind][fl - 1];
    assert.deepEqual([...seen].sort(), Array.from({ length: hi - lo + 1 }, (_, k) => lo + k), kind + ' floor ' + fl);
  }
});

test('v1.31.0 guard: the foe starts with it as block and gets it back at the start of each of its turns', () => {
  const s = trAt('RSN-48213', [], [6, 6, 6, 6], 'slime', 0);
  s.fight.guard = 2; s.fight.block = 2;
  D.place(s, 0, gi(s, 'sword'));
  assert.equal(s.fight.hp, 99 - 4, 'the hit breaks the guard first');
  assert.equal(s.fight.block, 0);
  D.endTurn(s);   // Slap: its block is its guard again
  assert.equal(s.fight.block, 2);
  D.endTurn(s);   // Guard 4: on top of its guard
  assert.equal(s.fight.block, 6);
  D.endTurn(s);
  assert.equal(s.fight.block, 2, 'a Guard move lasts until its next move');
  // A real room: block = guard at the start.
  for (let i = 0; i < 40; i++) { const r = fightOn('R5SN-' + String(30000 + i)); if (!D.hasTrait(r.fight, 'swift')) assert.equal(r.fight.block, r.fight.guard); }
});

test('v1.31.0 guard: the Crossbow (+ and ++) goes through guard and block; Foe Guard threat adds 1 a rank', () => {
  for (const up of [false, true, 2]) {
    const s = trAt('RAXN-48213', [], [5, 5, 5, 5]);
    s.gear[0].up = up;
    s.fight.guard = 3; s.fight.block = 3;
    D.place(s, 0, 0);
    assert.equal(s.fight.hp, 99 - 4, 'Crossbow ' + up);   // v1.132.0: the die -1 (++ +1 cancels it)
    assert.equal(s.fight.block, 3, 'the block stays');
  }
  const code = 'R5SN-40001';
  const base = D.foeTraits(at(code, 2, 'elite'), 'elite');
  for (const r of [1, 2]) {
    const s = M.apply(at(code, 2, 'elite'), [], { guard: r });
    s.floor = 2; s.at = 4;
    const t = D.foeTraits(s, 'elite');
    assert.equal(t.guard, base.guard + r);
    assert.deepEqual(t.traits, base.traits, 'guard adds no trait');
  }
  assert.deepEqual(M.threat('guard'), { id: 'guard', name: 'Foe Guard', ranks: 2, pts: 1, text: 'Every foe has 1 more guard a rank.' });
});

test('v1.31.0 Herbs: any die; the 1st a turn heals half (round up), Herbs+ +1; the 2nd heals 1; 2 a turn', () => {
  for (const up of [false, true]) for (let v = 1; v <= 6; v++) {
    const s = trAt('RSN-48213', [], [v, v, 6]);
    s.hp = 20;
    const h = addCard(s, 'herbs', up);
    assert.equal(D.why(s, 0, h), '');
    D.place(s, 0, h);
    assert.equal(s.hp, 20 + Math.ceil(v / 2) + (up ? 1 : 0), 'first ' + v + (up ? ' (+)' : ''));
    D.place(s, 1, h);
    assert.equal(s.hp, 21 + Math.ceil(v / 2) + (up ? 1 : 0), 'second heals 1');
    assert.match(D.why(s, 2, h), /used twice/);
  }
  // The Mage's d4: 1-2, Herbs+ 2-3.
  const m = trAt('RMO-48213', [], [1, 2, 3, 4]);
  m.hp = 20;
  const h = addCard(m, 'herbs');
  D.place(m, 3, h); assert.equal(m.hp, 22);
  assert.equal(D.card({ id: 'herbs' }).text, 'Heal half of {v}, round up. A 2nd die: heal 1');
  assert.equal(D.costText({ id: 'herbs' }), 'any');
});

test('v1.31.0 traits: stage picks which, level how many (fight / elite / boss), boss trait always; same code, same traits', () => {
  const N = 300;
  for (let lv = 0; lv <= 3; lv++) for (const kind of ['fight', 'elite', 'boss']) for (let fl = 1; fl <= 3; fl++) {
    let ones = 0;
    for (let i = 0; i < N; i++) {
      const code = 'R' + D.lvl(lv).ch + 'SN-' + String(50000 + i), t = D.foeTraits(at(code, fl, kind), kind);
      assert.deepEqual(t, D.foeTraits(at(code, fl, kind), kind));
      // v1.93.0: an elite's own trait (level 2+, D.ELITE_TR, stage 9) comes on top of the drawn ones.
      const own = t.traits.filter((id) => D.TRAITS[id].stage === 9), tt = t.traits.filter((id) => D.TRAITS[id].stage !== 9);
      assert.equal(own.length, kind === 'elite' && lv >= 2 ? D.ELITE_TR[fl].length ? 1 : 0 : 0, kind + ' L' + lv + ' floor ' + fl);
      own.forEach((id) => assert.ok(D.ELITE_TR[fl].includes(id), id + ' on floor ' + fl));
      for (const id of tt) assert.equal(D.TRAITS[id].stage, fl, id + ' on floor ' + fl);
      assert.equal(new Set(t.traits).size, t.traits.length, 'no trait twice');
      const boss = tt.filter((id) => D.TRAITS[id].boss).length, foe = tt.length - boss;
      assert.equal(boss, kind === 'boss' ? 1 : 0);
      const want = D.TRAIT_N[kind][lv];
      if (want === 0.5) { assert.ok(foe <= 1); ones += foe; } else assert.equal(foe, want, kind + ' L' + lv);
    }
    if (D.TRAIT_N[kind][lv] === 0.5) assert.ok(ones > N * 0.4 && ones < N * 0.6, 'about half: ' + ones);
  }
  assert.deepEqual(D.TRAIT_N, { fight: [0, 0.5, 1, 2], elite: [1, 1, 1, 2], boss: [0, 0, 0, 2] });   // v1.89.0: level 3 = the old level 5
  // More Traits (threat, 2 points): +1 on every foe, after the code's own.
  const code = 'R3SN-61234', a = D.foeTraits(at(code, 3, 'boss'), 'boss');
  const s = M.apply(D.newRun(code), [], { trait: 1 }); s.floor = 3; s.at = bossOf(s);
  const b = D.foeTraits(s, 'boss');
  assert.deepEqual(b.traits.slice(0, a.traits.length), a.traits);
  assert.equal(b.traits.length, a.traits.length + 1);
  assert.deepEqual(M.threat('trait'), { id: 'trait', name: 'More Traits', ranks: 1, pts: 2, text: 'Every foe has 1 more trait.' });
  // Zen draws as level 0.
  assert.deepEqual(D.foeTraits(at('RZSN-12345', 2, 'fight'), 'fight').traits, []);
});

test('v1.31.0 stage 1 traits: Dull, Swift, Greedy, Spiked', () => {
  // Dull: a 1 does 1 less (its first hit or block), other dice as usual.
  let s = trAt('RSN-48213', ['dull'], [1, 2, 1, 3]);
  D.place(s, 0, gi(s, 'sword')); assert.equal(s.fight.hp, 99);
  D.place(s, 1, gi(s, 'sword')); assert.match(D.why(s, 1, 0), /used/);
  s = trAt('RSN-48213', ['dull'], [1, 2, 1, 3]);
  D.place(s, 0, gi(s, 'shield')); assert.equal(s.fight.pBlock, 0);
  s = trAt('RSN-48213', ['dull'], [3, 2]);
  D.place(s, 0, gi(s, 'shield')); assert.equal(s.fight.pBlock, 3, 'a 3 blocks 3');
  // Dull on the Mage's well: a 1 gives 1 less mana (Oak: 1 + 1 - 1).
  s = trAt('RMO-48213', ['dull'], [1, 4]);
  D.place(s, 0, 0); assert.equal(s.fight.mana, 1);
  // Swift (v1.91.1, issue #16): no move before your first turn; turn 1 rolls half your dice (round down).
  let found = 0;
  for (let i = 0; i < 300 && found < 3; i++) {
    const code = 'R2SN-' + String(70000 + i), r = D.newRun(code);
    r.dice = 4; r.ds = null;
    D.enter(r, 0);
    if (!D.hasTrait(r.fight, 'swift')) continue;
    found++;
    assert.equal(r.fight.opening, undefined, 'no opening move');
    assert.equal(r.fight.turn, 1);
    assert.equal(r.fight.step, D.mapOf(r).starts[0], 'its list has not moved');
    assert.equal(r.hp, r.maxHp, 'no free hit');
    assert.equal(r.fight.dice.length, 2, '4 dice: 2 on turn 1');
  }
  assert.ok(found >= 1, 'a Swift start room');
  // Greedy: each hit past your block steals 2 gold.
  s = trAt('RSN-48213', ['greedy'], [6], 'bat', 0);   // Bite 2 x 2
  s.gold = 3;
  D.endTurn(s);
  assert.equal(s.gold, 0);
  s = trAt('RSN-48213', ['greedy'], [3], 'rat', 0); s.gold = 10;
  D.place(s, 0, gi(s, 'shield')); s.fight.pBlock = 9;
  D.endTurn(s);
  assert.equal(s.gold, 10, 'all blocked: nothing stolen');
  // Spiked: a 6 on an attack card costs 1; a 6 on a block card does not.
  s = trAt('RSN-48213', ['spiked'], [6, 6, 5]);
  D.place(s, 0, gi(s, 'sword')); assert.equal(s.hp, 49);
  D.place(s, 2, gi(s, 'cleaver')); assert.equal(s.hp, 49);
});

test('v1.31.0 stage 2 traits: Thick, Hungry, Grows, Hex Touch', () => {
  let s = trAt('RSN-48213', ['thick'], [3, 2]);
  D.place(s, 0, gi(s, 'shield')); assert.equal(s.fight.pBlock, 2);
  // Hungry: heals 2 after a turn you did not hurt it; not after one you did.
  s = trAt('RSN-48213', ['hungry'], [3, 3], 'slime', 1);
  s.fight.hp = 50; s.fight.turnHp = 50;
  D.endTurn(s); assert.equal(s.fight.hp, 52);
  s.fight.dice = [{ v: 4, on: -1 }]; s.fight.block = 0;   // (its Guard 4 would soak the hit: then it was not hurt)
  D.place(s, 0, gi(s, 'sword'));
  D.endTurn(s); assert.equal(s.fight.hp, 48);
  // Grows: +1 on its hits at the end of every 2nd turn.
  s = trAt('RSN-48213', ['grows'], [1], 'slime', 1);
  const r0 = s.fight.rage;
  D.endTurn(s); assert.equal(s.fight.rage, r0);
  D.endTurn(s); assert.equal(s.fight.rage, r0 + 1);
  D.endTurn(s); D.endTurn(s); assert.equal(s.fight.rage, r0 + 2);
  // Hex Touch: the first hit past your block leaves you Weak 1 (only once a fight).
  s = trAt('RSN-48213', ['hextouch'], [1], 'rat', 1);   // Bite 3, no status of its own
  D.endTurn(s); assert.equal(s.fight.weak, 1);
  s.fight.weak = 0; s.fight.step = 1;
  D.endTurn(s); assert.equal(s.fight.weak, 0);
});

test('v1.31.0 stage 3 traits: Sticky, Doubles, Sting, Bitter End', () => {
  // Sticky / Doubles: marked at the start of a turn; such a die takes no card, no Aim and no re-roll.
  let seenS = 0, seenP = 0;
  for (let i = 0; i < 60; i++) {
    const s = trAt('RASN-' + String(10000 + i), ['sticky', 'doubles']);
    s.fight.dice = []; s.fight.turn = 0;
    D.endTurn(s);   // a new turn rolls and marks
    const f = s.fight, st = f.dice.filter((x) => x.stuck === 'sticky'), pr = f.dice.filter((x) => x.stuck === 'pair');
    assert.equal(st.length, 1);
    seenS++;
    const free = f.dice.filter((x) => !x.stuck).map((x) => x.v);
    const pairRolled = f.dice.filter((x) => x.stuck !== 'sticky').some((x, j, a) => a.findIndex((y) => y.v === x.v) !== j);
    assert.equal(pr.length, pairRolled ? 1 : 0);
    if (pr.length) { seenP++; assert.ok(free.includes(pr[0].v), 'the other die of the pair stays'); }
    const d = f.dice.indexOf(st[0]);
    assert.match(D.why(s, d, 0), /stuck \(Sticky\)/);
    assert.match(D.cantAim(s, d), /stuck/);
    assert.equal(D.reroll(s, [d]), null);
  }
  assert.ok(seenP > 5, 'pairs: ' + seenP);
  // Sting: each unused die (not a stuck one) costs 1 at the end of your turn.
  let s = trAt('RSN-48213', ['sting'], [2, 2, 2, 2], 'ghost', 0);   // Guard 7: no hit
  s.fight.dice[3].stuck = 'sticky';
  D.place(s, 0, gi(s, 'sword'));
  D.endTurn(s);
  assert.equal(s.hp, 48);
  // Bitter End: 3 when it dies, never below 1.
  s = trAt('RSN-48213', ['gasp'], [6]);
  s.fight.hp = 5;
  D.place(s, 0, gi(s, 'sword'));
  assert.equal(s.phase, 'reward');
  assert.equal(s.hp, 50 - 3 + D.WIN_HEAL);   // v1.35.0: a win heals nothing
  s = trAt('RSN-48213', ['gasp'], [6]); s.fight.hp = 5; s.hp = 2;
  D.place(s, 0, gi(s, 'sword'));
  assert.equal(s.hp, 1 + D.WIN_HEAL);   // v1.35.0: a win heals nothing
});

test('v1.31.0 boss traits: Rising Tide, Nettle Skin, Odd or Even, Call Help, Rage, Two Phase, Dice Thief', () => {
  // Rising Tide: guard +1 at each of its turns.
  let s = trAt('RSN-48213', ['tide'], [1], 'slime', 0);
  s.fight.guard = 1;
  D.endTurn(s); assert.deepEqual([s.fight.guard, s.fight.block], [2, 2]);
  D.endTurn(s); assert.deepEqual([s.fight.guard, s.fight.block], [3, 3 + 4]);
  // Nettle Skin: your first card each turn (die or spell) costs 1.
  s = trAt('RSN-48213', ['mskin'], [3, 3, 3]);
  D.place(s, 0, gi(s, 'sword')); D.place(s, 1, gi(s, 'shield'));
  assert.equal(s.hp, 49);
  let m = trAt('RMO-48213', ['mskin'], [4, 4]);
  m.fight.mana = 10; m.hp = 50;
  D.cast(m, gi(m, 'ward')); assert.equal(m.hp, 49);
  // Odd or Even: odd turn: odd dice block 1 less; even turn: even dice deal 1 less.
  s = trAt('RSN-48213', ['oddeven'], [3, 2, 3, 4]);
  s.fight.turn = 1;
  D.place(s, 0, gi(s, 'shield')); assert.equal(s.fight.pBlock, 2);
  D.place(s, 3, gi(s, 'sword')); assert.equal(s.fight.hp, 95, 'even die on an odd turn: full');
  s = trAt('RSN-48213', ['oddeven'], [4, 2]); s.fight.turn = 2;
  D.place(s, 0, gi(s, 'sword')); assert.equal(s.fight.hp, 96);
  // Call Help: at half health, block 6 once and hits +1.
  s = trAt('RSN-48213', ['help'], [6, 6, 6, 6]);
  s.fight.hp = s.fight.max = 20;
  const r0 = s.fight.rage;
  D.place(s, 0, gi(s, 'sword')); assert.equal(s.fight.block, 0);
  D.place(s, 1, gi(s, 'cleaver'));
  s.fight.dice.push({ v: 5, on: -1 });
  D.place(s, s.fight.dice.length - 1, gi(s, 'sword'));
  assert.equal(s.fight.hp, 20 - 6, 'one sword a turn');
  s.fight.uses = {};
  s.fight.dice.push({ v: 4, on: -1 });
  D.place(s, s.fight.dice.length - 1, gi(s, 'sword'));
  assert.deepEqual([s.fight.hp, s.fight.block, s.fight.rage], [10, 6, r0 + 1]);
  // Rage: a hit of 8+ makes its hits 1 harder (each time).
  s = trAt('RSN-48213', ['rage'], [6, 6]);
  s.gear[0].up = 2; s.gear[0].path = 'B';   // v1.56.0 Six Smash++: a 6 + 4
  const r1 = s.fight.rage;
  const ev = D.place(s, 0, 0).ev;
  assert.equal(s.fight.rage, r1 + 1);
  assert.ok(ev.some((e) => e.k === 'trait' && e.id === 'rage'));
  // Two Phase: at half health guard +2 and hits +1 (v1.31.0 tuning; design +5 / +2). It gets the guard at its next turn.
  s = trAt('RSN-48213', ['phase'], [6], 'rat', 0);
  s.fight.hp = s.fight.max = 12;
  const r2 = s.fight.rage;
  D.place(s, 0, gi(s, 'sword'));
  assert.deepEqual([s.fight.guard, s.fight.rage], [D.PHASE_T.guard, r2 + D.PHASE_T.rage]);
  assert.deepEqual(D.PHASE_T, { guard: 2, rage: 1 });
  D.endTurn(s); assert.equal(s.fight.block, 2);
  // Dice Thief: every 2nd turn, the highest die (the first of the highest).
  s = trAt('RSN-48213', ['thief'], [1], 'ghost', 0);
  D.endTurn(s);
  const f = s.fight, top = Math.max(...f.dice.map((x) => x.v));
  assert.equal(f.turn, 2);
  assert.equal(f.dice.findIndex((x) => x.stuck === 'thief'), f.dice.findIndex((x) => x.v === top));
  D.endTurn(s);
  assert.ok(!s.fight.dice.some((x) => x.stuck), 'turn 3: no theft');
  // Rising Tide stops at D.TIDE_MAX more.
  s = trAt('RSN-48213', ['tide'], [1], 'ghost', 0);
  for (let i = 0; i < 8; i++) D.endTurn(s);
  assert.equal(s.fight.guard, D.TIDE_MAX);
});

// ---- v1.33.0: weapon-, dice sides, pacts, two-dice cards, split cards, Magic Quiver ----
const ALL_WEAPONS = () => D.WEAPONS.concat(D.BOWS, D.STAFFS, D.SHIELDS);
// A fight that keeps the weapon's '-' (fightAt drops it).
const v133 = (code, dice, foe) => {
  const s = D.newRun(code);
  D.enter(s, 0);
  Object.assign(s.fight, { foe: foe || 'rat', step: 0, dice: dice.map((v) => ({ v, on: -1 })), hp: 99, max: 99, block: 0, guard: 0, traits: [] });
  return s;
};
test('v1.33.0 weapon-: every run starts at -, a boss lifts it one step (- -> base -> +)', () => {
  const codes = { warrior: '', archer: 'A', mage: 'M', guardian: 'G' };
  ALL_WEAPONS().forEach((w) => {
    const s = D.newRun('R' + codes[w.cls] + w.ch + (w.cls === 'warrior' || w.cls === 'archer' ? 'N' : '') + '-48213');
    assert.equal(s.weapon, w.id);
    assert.ok(s.gear[0].dn, w.id);
    assert.ok(D.CARDS[w.id].dn, w.id + ' has a - patch');
    assert.equal(D.card(s.gear[0]).name, w.name + '-');
    assert.ok(D.minusText(w.id).length > 5, w.id);
    const g = s.gear[0];
    assert.ok(D.wupStep(g)); assert.equal(D.card(g).name, w.name);
    assert.ok(D.wupStep(g)); assert.equal(D.card(g).name, w.name + '+');
  });
  const c = (id) => D.card({ id, up: false, dn: true });
  assert.equal(c('sword').add, -1);
  assert.deepEqual(c('dual').need, [1, 2]);   // v1.86.0: 1-2 (was 1-3; XP made empty L3 7.5%)
  assert.equal(c('long').tot, 4); assert.deepEqual(c('long').need, [1, 4]);
  assert.ok(D.fits(c('fire').need, 4) && D.fits(c('fire').need, 6) && !D.fits(c('fire').need, 2));
  assert.equal(D.needText(c('fire').need), '4,6');
  assert.deepEqual(c('short').need, [1, 3]);
  assert.equal(c('longbow').per, 2);
  assert.deepEqual(c('cross').need, [5, 6]);
  assert.deepEqual(c('tower').need, [5, 6]);
  assert.deepEqual(c('mace').need, [3, 6]);
  // Sword- deals the die -1; Acid Bow- rounds down; Oak Well- gives no +1 (v1.298.0 level 3: 2 less); Spiked- Thorns the die.
  let s = v133('RSN-48213', [5]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 4);
  s = v133('RAAN-48213', [5]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 1, 'v1.132.0: half round down, -1'); assert.equal(s.fight.corrode, 1);
  s = v133('RMO-48213', [3]); D.place(s, 0, 0); assert.equal(s.fight.mana, 3);
  s = v133('R3MO-48213', [3]); D.place(s, 0, 0); assert.equal(s.fight.mana, 3 - D.OAK_DN, 'v1.298.0 Oak Well- at level 3: each die 2 less');
  s = v133('R3MO-48213', [1]); D.place(s, 0, 0); assert.equal(s.fight.mana, 0, 'v1.298.0 Oak Well- at level 3: 0 at least');
  assert.equal(D.cardText(s.gear[0], null, s), 'Add X\u22122 as mana', 'v1.298.0 the card says it at level 3');
  s = v133('RGS-48213', [3]); D.place(s, 0, 0); assert.equal(s.fight.thorns, 1, 'v1.132.0: Spiked- Thorns the die -2');
  // Rune Well-: Chill up to 3; Storm Well-: Arc costs full, Jolt 1 less.
  s = D.newRun('RMR-48213'); assert.equal(D.chillMax(s), 3); delete s.gear[0].dn; assert.equal(D.chillMax(s), 4);
  s = v133('RMS-48213', [1]);
  assert.equal(D.spellCost(s, gi(s, 'arc')), D.CARDS.arc.cost); assert.equal(D.spellCost(s, gi(s, 'spark')), D.CARDS.spark.cost - 1);
});
test('v1.33.0 weapon-: the floor boss lifts it; a "starts +" box starts at base; the tutorial has none; a v3 save keeps the old levels', () => {
  const s = D.newRun('RSN-48213');
  s.xp = D.XP_AT[s.xpN] - D.XP.boss; s.floor = 1; s.at = bossOf(s); D.startFight(s, 'toad', 0, false, false); s.fight.hp = 1; s.fight.guard = 0; s.fight.block = 0;
  s.fight.dice = [{ v: 6, on: -1 }]; D.place(s, 0, 0);
  assert.equal(D.card(s.gear[0]).name, 'Sword'); assert.equal(s.won.wup.to, 'Sword');
  const t = M.apply(D.newRun('RSN-48213'), ['w-start', 'w-max', 'w-art', 'w-torch', 'honed']);
  assert.equal(D.card(t.gear[0]).name, 'Sword');
  assert.ok(!D.tutorial().gear[0].dn);
  const old = clone(D.newRun('RSN-48213')); old.v = 3; delete old.gear[0].dn; delete old.ds; old.bosses = 1; old.gear[0].up = true;
  const r = D.restore(old);
  assert.ok(r.old); assert.deepEqual(r.ds, [6, 6, 6, 6]); assert.equal(r.v, D.SAVE_V);
});
test('v1.33.0 dice sides: d4 rewards, the dice array, cap 6, rolls by sides, save', () => {
  const s = D.newRun('RSN-48213');
  assert.deepEqual(s.ds, [6, 6, 6, 6]);
  assert.ok(D.addDie(s, 4)); assert.deepEqual(s.ds, [6, 6, 6, 6, 4]); assert.equal(s.dice, 5);
  D.addDie(s, 6); assert.equal(s.dice, D.MAX_DICE); assert.equal(D.MAX_DICE, 6); assert.ok(!D.addDie(s, 4));
  assert.equal(D.diceWords(s), '5 d6 + 1 d4');
  D.enter(s, 0);
  const f = s.fight;
  assert.ok(f.dice.length >= 6);
  f.dice.slice(0, 6).forEach((x, i) => { assert.equal(D.dieSides(s, x), s.ds[i]); assert.ok(x.v >= 1 && x.v <= s.ds[i]); });
  assert.equal(f.dice[4].s, 4);
  for (let k = 0; k < 40; k++) { const v = D.roll(s.seed, 1, 0, k, 4, 0, 4); assert.ok(v >= 1 && v <= 4); }
  s.gear.push({ id: 'hammer', up: false });
  f.dice[4].v = 4; f.dice[4].on = -1; f.dice[4].stuck = false; assert.ok(D.why(s, 4, gi(s, 'hammer')));
  const r = D.restore(clone(s)); assert.deepEqual(r.ds, s.ds);
  const m = D.newRun('RMO-48213'); D.addDie(m, 6); assert.deepEqual(m.ds, [4, 4, 4, 4, 4, 6]);
  const o = D.newRun('RSN-48213'); o.phase = 'reward'; o.offer = [{ t: 'die4' }]; D.take(o, 0); assert.deepEqual(o.ds, [6, 6, 6, 6, 4]);
  o.phase = 'reward'; o.offer = [{ t: 'die' }]; D.take(o, 0); assert.deepEqual(o.ds, [6, 6, 6, 6, 4, 6]);
  assert.equal(D.offerText({ t: 'die4' }).name, 'Small Die'); assert.equal(D.offerText({ t: 'die' }).name, 'Big Die');
  const p = D.newRun('RSN-48213'); p.phase = 'reward'; p.offer = [{ t: 'art', id: 'pebble' }]; D.take(p, 0); assert.deepEqual(p.ds, [6, 6, 6, 6, 4]);
  const e = D.newRun('RSN-48213'); e.arts.push('early'); D.enter(e, 0); assert.equal(e.fight.dice.length, 5);
  let small = 0;
  for (let i = 0; i < 200; i++) { const q = D.newRun('RSN-' + String(i).padStart(5, '0')); q.at = 1; if (D._offer(q, 'fight').some((x) => x.t === 'die4')) small++; }
  assert.ok(small > 15 && small < 70, String(small));
});
test('v1.33.0 two-dice cards: the 1st die waits, take it back, the 2nd must make the pair, then it works', () => {
  const s = v133('RSN-48213', [3, 5, 4, 3]);
  s.gear.push({ id: 'blow2', up: false }, { id: 'luck2', up: false });
  const b = gi(s, 'blow2'), l = gi(s, 'luck2');
  let r = D.place(s, 0, b);
  assert.ok(r.ok && r.wait); assert.equal(D.waiting(s.fight, b), 0); assert.equal(s.fight.hp, 99);
  assert.equal(D.unwait(s, b), 0); assert.equal(s.fight.dice[0].on, -1); assert.equal(D.waiting(s.fight, b), -1);
  D.place(s, 0, b); assert.equal(D.why(s, 3, b), '', 'v1.73.0 (#15) Heave: any 2nd die');
  r = D.place(s, 1, b); assert.ok(r.ok && !r.wait); assert.equal(s.fight.hp, 99 - (3 + 5 + 1));
  assert.ok(D.why(s, 2, b));
  D.place(s, 2, l); assert.ok(D.why(s, 3, l));
  s.fight.dice.push({ v: 4, on: -1 }); r = D.place(s, 4, l);
  assert.ok(r.ok); assert.equal(s.fight.pBlock, 8);
  const one = (id, a, c2) => { const t = v133('RSN-48213', [a, c2]); t.gear.push({ id, up: false }); const k = gi(t, id); D.place(t, 0, k); const rr = D.place(t, 1, k); return { t, rr }; };
  let x = one('eight', 3, 5); assert.equal(x.t.fight.hp, 99 - D.DUO.eight);
  x = one('eight', 3, 4); assert.ok(!x.rr.ok);
  x = one('stair', 3, 4); assert.equal(x.t.fight.hp, 99 - 2 * 5);
  x = one('stair', 3, 5); assert.ok(!x.rr.ok);
  x = one('ladder', 4, 5); assert.equal(x.t.fight.hp, 99 - 11);
  x = one('higharrow', 4, 5); assert.equal(x.t.fight.hp, 99 - 3 * D.DUO.high, 'v1.36.0 High Arrow: hit 4, three times'); assert.equal(x.t.fight.corrode || 0, 0);
  assert.equal(x.rr.ev.find((e) => e.k === 'dmg').hits, 3);
  x = one('higharrow', 4, 4); assert.ok(!x.rr.ok, 'total 8: not enough');
  x = one('lowwall', 2, 3); assert.equal(x.t.fight.pBlock, D.DUO.lowwall); assert.equal(x.t.fight.thorns, 2);
  x = one('lowwall', 3, 3); assert.ok(!x.rr.ok);
  const m = v133('RMO-48213', [2, 2]); m.gear.push({ id: 'sigil', up: false }); const sg = gi(m, 'sigil');
  D.place(m, 0, sg); D.place(m, 1, sg); assert.equal(m.fight.mana, 8); assert.equal(m.fight.aura, 2);
  assert.equal(D.duoText(D.CARDS.blow2.duo), 'any 2'); assert.equal(D.duoText(D.CARDS.eight.duo), '8 total');
  assert.equal(D.duoText(D.CARDS.lowwall.duo), '5\u2212 total'); assert.equal(D.costText({ id: 'luck2' }), 'pair');
  const w = v133('RSN-48213', [6, 1]); w.gear.push({ id: 'blow2', up: false }); D.place(w, 0, gi(w, 'blow2')); D.endTurn(w);
  if (w.fight) assert.equal(D.waiting(w.fight, gi(w, 'blow2')), -1);
});
test('v1.73.0 (#15) Heave takes any 2 dice; Dead Eight rests 1 turn after it hits (save/load keeps it)', () => {
  const h = (a, b2, up) => { const t = v133('RSN-48213', [a, b2]); t.gear.push({ id: 'blow2', up: !!up }); const k = gi(t, 'blow2'); D.place(t, 0, k); const r = D.place(t, 1, k); return { t, r }; };
  let x = h(2, 1); assert.ok(x.r.ok); assert.equal(x.t.fight.hp, 99 - 4, '2 + 1 = 3: deal 4');
  x = h(1, 1); assert.equal(x.t.fight.hp, 99 - 3);
  x = h(6, 6); assert.equal(x.t.fight.hp, 99 - 13);
  x = h(2, 1, true); assert.equal(x.t.fight.hp, 99 - 6, 'Heave+: the total +3');
  assert.equal(D.cardText({ id: 'blow2' }), 'Any 2 dice: deal the total +1');
  assert.equal(D.duoWords(D.CARDS.blow2.duo), 'any two dice');
  const s = v133('RSN-48213', [3, 5, 4, 4, 1]); s.gear.push({ id: 'eight', up: false }); const k = gi(s, 'eight'), f = s.fight;
  assert.equal(D.card(s.gear[k], s).rest, 1);
  D.place(s, 0, k); assert.match(D.preview(s, 1, k), /Deal 15.*then rests 1 turn/);
  D.place(s, 1, k); assert.equal(f.hp, 99 - D.DUO.eight);
  assert.ok(D.why(s, 2, k), 'used this turn');
  const t0 = f.turn; f.turn = t0 + 1; f.uses = {}; f.dice.forEach((d) => { d.on = -1; });
  assert.match(D.why(s, 2, k), /ready again in 1 turn/, 'rests the turn after a hit');
  const back = D.restore(JSON.parse(JSON.stringify(s)));
  assert.ok(back && back.fight); assert.match(D.why(back, 2, k), /ready again in 1 turn/, 'save/load keeps the rest');
  f.turn = t0 + 2;
  assert.equal(D.why(s, 2, k), '', 'back the turn after that'); D.place(s, 2, k); assert.ok(D.place(s, 3, k).ok); assert.equal(f.hp, 99 - 2 * D.DUO.eight);
  const u = v133('RSN-48213', [3, 4]); u.gear.push({ id: 'eight', up: true }); const ku = gi(u, 'eight');
  D.place(u, 0, ku); assert.ok(D.place(u, 1, ku).ok, 'Dead Eight+: 7 too'); assert.ok(D.coolLeft(u.fight, ku) > 0, 'Dead Eight+ rests too');
});
test('v1.36.0 Twin Daggers: the die +2 and Fury +1, twice a turn; the 2nd hit takes the Fury', () => {
  const t = v133('RSN-48213', [2, 3, 1]); t.gear.push({ id: 'daggers', up: false }); const k = gi(t, 'daggers');
  t.fight.fury = 0;
  D.place(t, 0, k); assert.equal(t.fight.hp, 99 - 4); assert.equal(t.fight.fury, 1);
  D.place(t, 1, k); assert.equal(t.fight.hp, 99 - 4 - (5 + 1), '3 +2, and the Fury 1'); assert.equal(t.fight.fury, 1);
  assert.match(D.why(t, 2, k), /used twice/);
  assert.equal(D.cardText({ id: 'daggers' }), 'Deal X+2, Fury +1, twice a turn');
});
test('v1.33.0 two-dice cards: the bot plays them', () => {
  const s = v133('RSN-48213', [3, 4, 1, 1]); s.gear = [s.gear[0], { id: 'blow2', up: false }];
  const f = s.fight;
  require('../tools/dice-sim.js').playTurn(s);
  assert.ok(f.hp <= 99 - 8, 'the bot made 7 with 3 + 4: ' + f.hp);
  const sim = require('../tools/dice-sim.js');
  const lo = v133('RSN-48213', [2, 1]); lo.gear = [{ id: 'blow2', up: false }];
  sim.playTurn(lo); assert.ok(lo.fight == null || lo.fight.hp <= 99 - 4, 'v1.73.0: the bot plays Heave with 2 + 1');
  const e = v133('RSN-48213', [3, 5]); e.gear = [{ id: 'eight', up: false }]; const fe = e.fight;
  fe.cd = { 0: fe.turn + 1 }; sim.playTurn(e); assert.ok(e.fight == null || e.fight.hp === 99, 'v1.73.0: the bot leaves a resting Dead Eight');
});
test('v1.33.0 split cards: the die picks the line', () => {
  const one = (code, id, v) => { const t = v133(code, [v]); t.gear.push({ id, up: false }); D.place(t, 0, gi(t, id)); return t; };
  let t = one('RSN-48213', 'forkaxe', 3); assert.equal(t.fight.hp, 99 - 5);   // v1.161.0: odd deals the die +2 (was +3)
  t = one('RSN-48213', 'forkaxe', 2); assert.equal(t.fight.pBlock, 4);
  t = one('RSN-48213', 'horn', 4); assert.equal(t.fight.fury, 2);
  t = one('RSN-48213', 'horn', 2); assert.equal(t.fight.pBlock, 3);
  // v1.36.0 Forked Arrow odd: the die +3 through Guard (no Corrode).
  t = v133('RAAN-48213', [3]); t.fight.block = 5; t.gear.push({ id: 'forked', up: false }); D.place(t, 0, gi(t, 'forked'));
  assert.equal(t.fight.hp, 99 - 6); assert.equal(t.fight.corrode || 0, 0); assert.equal(t.fight.block, 5, 'through Guard');
  t = one('RAAN-48213', 'forked', 4); assert.equal(t.fight.hp, 99 - 4); assert.equal(t.fight.fweak, 1);
  // v1.36.0 Moon Charm: deal the die, Shock +1 (+: +1); Arc then hits for the Shock.
  t = one('RMO-48213', 'moon', 3); assert.equal(t.fight.hp, 99 - 3); assert.equal(t.fight.shock, 1); assert.equal(t.fight.mana, 0); assert.equal(t.fight.aura, 0);
  t = v133('RMO-48213', [2]); t.gear.push({ id: 'moon', up: true }); D.place(t, 0, gi(t, 'moon')); assert.equal(t.fight.hp, 99 - 3, 'Moon Charm+: 2 +1');
  assert.equal(D.cardText({ id: 'moon' }), 'Deal X, Shock +1');
  t = one('RGS-48213', 'spikebash', 3); assert.equal(t.fight.thorns, 4);
  t = v133('RGS-48213', [4]); t.fight.thorns = 3; t.gear.push({ id: 'spikebash', up: false }); D.place(t, 0, gi(t, 'spikebash')); assert.equal(t.fight.hp, 99 - 7);
  t = one('RSN-48213', 'fieldkit', 4); assert.equal(t.fight.pBlock, 5);
  t = v133('RSN-48213', [3]); t.hp = 10; t.gear.push({ id: 'fieldkit', up: false }); D.place(t, 0, gi(t, 'fieldkit')); assert.equal(t.hp, 12);   // v1.35.0: half of 3, round up
  ['forkaxe', 'horn', 'forked', 'spikebash', 'fieldkit'].forEach((id) => {
    assert.equal(D.card({ id }).lines.length, 2, id);
    assert.ok(D.fits(D.card({ id }).need, 4) && !D.fits(D.card({ id }).need, 5), id + ' takes 1-4 (a d4 fits)');
  });
  assert.equal(D.splitLine('horn', 4), 0); assert.equal(D.splitLine('horn', 3), 1); assert.equal(D.splitLine('forkaxe', 3), 0); assert.equal(D.splitLine('forkaxe', 2), 1);
});
test('v1.33.0 pacts: shape, fit, 2 at most, respec, and each rule', () => {
  assert.ok(M.PACTS.length >= 8 && M.PACTS.length <= 16);   // foe dice round 2: + Sentry Oath; v1.85.0 + Packrat; v1.226.0 + 6 linked pacts
  assert.ok(M.PACTS.filter((p) => !p.cls && !p.weapons).length >= 5, 'most fit every class');
  M.PACTS.forEach((p) => { assert.ok(p.up && p.down && p.cost === M.PACT_COST, p.id); });
  const sc = M.node('p-small');
  ['dual', 'short', 'spiked', 'bash', 'oak', 'acid'].forEach((w) => assert.ok(!M.pactFits(sc, D.weapon(w).cls, w), w));
  M.BIG_DICE.forEach((w) => assert.ok(M.pactFits(sc, D.weapon(w).cls, w), w));
  const st = M.blank(); st.pips = 200; const lv = { won: 0 };
  M.ACH.forEach((a) => { st.ach[a.id] = a.need; });   // v1.38.0: each pact opens with its challenge
  assert.ok(M.buy(st, lv, 'p-glass')); assert.ok(M.buy(st, lv, 'p-chain'));
  assert.ok(/2 pacts/.test(M.cantBuy(st, lv, 'p-heavy')));
  assert.equal(M.respec(st, 'pact'), 42); assert.equal(M.pactsHeld(st).length, 0);   // v1.85.0: 70% of 60
  const g = M.apply(D.newRun('RGS-48213'), ['p-small']); assert.ok(!g.pact); assert.deepEqual(g.ds, [6, 6, 6, 6]);
  const sm = M.apply(D.newRun('RSN-48213'), ['p-small']); assert.deepEqual(sm.ds, [4, 4, 6, 6, 6]);
  const pf = (code, own) => { const s = M.apply(D.newRun(code), own); D.enter(s, 0); Object.assign(s.fight, { hp: 99, max: 99, block: 0, guard: 0, traits: [] }); return s; };
  let s = M.apply(D.newRun('RSN-48213'), ['p-glass']); assert.equal(s.maxHp, 12);
  s = pf('RSN-48213', ['p-glass']); s.fight.dice = [{ v: 4, on: -1 }]; D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 4);   // Sword- 3, +1
  s = pf('RSN-48213', ['p-heavy']); assert.ok(s.fight.dice.length <= 3 + 1); s.fight.dice.forEach((x) => assert.ok(x.v >= 2));
  let more = 0, hurt = 0;
  for (let i = 0; i < 40; i++) { const c = M.apply(D.newRun('RSN-' + String(i).padStart(5, '0')), ['p-chain']); D.enter(c, 0); if (!c.fight) continue; more += c.fight.dice.filter((x) => x.chain).length; hurt += c.fight.chainHurt || 0; }
  assert.ok(more > 5 && hurt > 5, more + ' ' + hurt);
  s = M.apply(D.newRun('R5SN-48213'), ['p-paid']); D.enter(s, 0); assert.equal(s.fight.rrLeft, 3);
  const hp0 = s.hp; D.reroll(s, [0]); assert.equal(s.hp, hp0 - 1);
  // Cornered: at half health or less hits +1, above it -2.
  s = pf('RSN-48213', ['p-corner']); s.fight.dice = [{ v: 5, on: -1 }]; D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 2);   // Sword- 4, -2
  s = pf('RSN-48213', ['p-corner']); s.fight.dice = [{ v: 5, on: -1 }]; s.hp = Math.floor(s.maxHp / 2); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 5);   // 4 + 1
  s = pf('RSN-48213', ['p-bond']); s.gear.push({ id: 'blow2', up: false }); s.fight.dice = [{ v: 3, on: -1 }, { v: 4, on: -1 }, { v: 5, on: -1 }];
  D.place(s, 0, gi(s, 'blow2')); D.place(s, 1, gi(s, 'blow2')); assert.equal(s.fight.hp, 99 - 10);
  D.place(s, 2, 0); assert.equal(s.fight.hp, 99 - 10 - 4);   // Sword- 4: your weapon is not cut
  s.gear.push({ id: 'hammer', up: false }); s.fight.dice.push({ v: 5, on: -1 }); D.place(s, 3, gi(s, 'hammer')); assert.equal(s.fight.hp, 99 - 14 - 7);   // Hammer 5+3, -1
  assert.ok(!M.pactFits(M.node('p-bond'), 'mage', 'oak'));
  s = pf('RMO-48213', ['p-lean']); s.fight.dice = [1, 2, 3].map((v) => ({ v, on: -1 }));
  assert.equal(D.spellCost(s, gi(s, 'arc')), D.CARDS.arc.cost - 1);
  D.place(s, 0, 0); D.place(s, 1, 0); assert.ok(D.why(s, 2, 0));
  s = pf('RGT-48213', ['p-oath']); s.fight.dice = [{ v: 3, on: -1 }]; D.place(s, 0, gi(s, 'shield'));
  assert.equal(s.fight.pBlock, 2);   // Shield 3, -1
  s.fight.thorns = 3; s.fight.step = 0; const fh = s.fight.hp; D.endTurn(s); if (s.fight) assert.ok(fh - s.fight.hp >= 6, 'Thorns 3 x2');
  s = M.apply(D.newRun('RSN-48213'), ['p-wild']); assert.equal(s.maxHp, 18); D.enter(s, 0); s.fight.fury = 2; assert.equal(D.furyDmg(s), 10);   // v1.87.0 a signature box: +4 a stack
});
test('v1.33.0 converted split cards (SPLIT-REVIEW.md top 10): each line', () => {
  const one = (code, id, v, set) => { const t = v133(code, [v]); delete t.gear[0].dn; t.gear.push({ id, up: false }); if (set) set(t); const k = t.gear.findIndex((g) => g.id === id); const r = D.place(t, 0, k); return Object.assign(t, { r }); };
  let t = one('RSN-48213', 'hammer', 5); assert.equal(t.fight.hp, 99 - 8);
  t = one('RSN-48213', 'hammer', 6); assert.equal(t.fight.hp, 99 - 6); assert.equal(t.fight.fweak, D.SPLIT.hammerWeak);
  t = one('RSN-48213', 'spear', 4); assert.equal(t.fight.hp, 99 - 6);
  t = one('RSN-48213', 'spear', 2); assert.equal(t.fight.hp, 99); assert.equal(t.fight.pBlock, D.SPLIT.spearBlock);
  t = one('RSN-48213', 'bow', 5); assert.equal(t.fight.hp, 99 - 7);
  t = one('RSN-48213', 'bow', 1); assert.equal(t.fight.hp, 99); assert.equal(t.fight.fweak, D.SPLIT.bowWeak);
  // Trap: a 1 Weak 2; a 2 Weak 1, Corrode +1, rests 1 turn more.
  t = one('RASN-48213', 'trap', 1); assert.equal(t.fight.fweak, 2); assert.equal(t.fight.corrode, 0);
  const tc = gi(t, 'trap'); assert.equal(D.coolLeft(t.fight, tc), D.COOL.trap);
  t = one('RASN-48213', 'trap', 2); assert.equal(t.fight.fweak, 1); assert.equal(t.fight.corrode, 1); assert.equal(D.coolLeft(t.fight, gi(t, 'trap')), D.COOL.trap + 1);
  t.hp = 99; D.endTurn(t); assert.equal(t.fight.corrode, 0, 'v1.132.0: Corrode fades 1 a turn, the Trap\u2019s share first'); assert.ok(!t.fight.tcor || t.fight.tcor.n === 0); t.hp = 99; D.endTurn(t); assert.equal(t.fight.corrode, 0, 'gone');
  // it_84c2660a Nock is one line now (not a split card): the die, this turn.
  t = one('RASN-48213', 'nock', 3); assert.deepEqual(t.fight.nock, { n: 3, until: t.fight.turn });   // v1.198.0: the die, up to 4
  t = one('RASN-48213', 'nock', 4); assert.deepEqual(t.fight.nock, { n: 4, until: t.fight.turn });
  t = one('RASN-48213', 'nock', 1); assert.deepEqual(t.fight.nock, { n: 1, until: t.fight.turn });
  // v1.36.0 Mark: 4+, the next hit deals double (only the next one).
  t = v133('RASN-48213', [3]); t.gear.push({ id: 'mark', up: false }); assert.ok(D.why(t, 0, gi(t, 'mark')), 'Mark takes 4+');
  t = one('RASN-48213', 'mark', 4); assert.ok(t.fight.markX);
  t.fight.dice.push({ v: 3, on: -1 }, { v: 3, on: -1 }); D.place(t, 1, 0); D.place(t, 2, 0);
  assert.equal(t.fight.hp, 99 - 2 - 1, 'Short Bow 3 (-2, v1.132.0) doubled, then 3 -2'); assert.ok(!t.fight.markX);
  t = v133('RASN-48213', [3]); t.gear.push({ id: 'mark', up: true }); D.place(t, 0, gi(t, 'mark')); assert.ok(t.fight.markX, 'Mark+ takes a 3');
  // Focus: 1-2 mana +2; 3-4 mana +1 and Aura 2.
  t = one('RMO-48213', 'focus', 2); assert.equal(t.fight.mana, 4);
  t = one('RMO-48213', 'focus', 4); assert.equal(t.fight.mana, 5); assert.equal(t.fight.aura, D.SPLIT.focusAura);
  // Taunt: 1-2 Thorns +1; a 3 Grudge +1.
  t = one('RGT-48213', 'taunt', 2); assert.ok(t.fight.taunt); assert.equal(t.fight.thorns, 1);
  t = one('RGT-48213', 'taunt', 3); assert.ok(t.fight.taunt); assert.equal(t.fight.thorns, 0); assert.equal(t.fight.grudge, 1);
  // Hold Fast: 4-5 block 3, keep 6; a 6 block 5, keep 3.
  t = one('RGT-48213', 'hold', 4); assert.equal(t.fight.pBlock, 3); assert.equal(t.fight.holdCap, 6);
  t = one('RGT-48213', 'hold', 6); assert.equal(t.fight.pBlock, 5); assert.equal(t.fight.holdCap, 3);
  // Get Even: 1-2 deal + half Grudge (kept); 3-4 deal +2, Grudge +2.
  t = one('RGT-48213', 'spite', 2, (u) => { u.fight.grudge = 6; }); assert.equal(t.fight.hp, 99 - (2 + 3 - 1)); assert.equal(t.fight.grudge, 6);   // Heavy Plate -1
  t = one('RGT-48213', 'spite', 3, (u) => { u.fight.grudge = 6; }); assert.equal(t.fight.hp, 99 - (3 + 2 - 1)); assert.equal(t.fight.grudge, 8);
  // Bramble Wall: 3-4 block it, Thorns +3; v1.36.0 5-6: block it, Thorns stop fading (no Thorns +).
  t = one('RGT-48213', 'bramble', 4); assert.equal(t.fight.pBlock, 4); assert.equal(t.fight.thorns, 3); assert.ok(!t.fight.tkeep);
  t = one('RGT-48213', 'bramble', 6); assert.equal(t.fight.pBlock, 6); assert.equal(t.fight.thorns, 0); assert.ok(t.fight.tkeep);
  t.fight.thorns = 4; t.hp = 99; D.endTurn(t); if (t.fight) assert.equal(t.fight.thorns, 4, 'Thorns stay (no fading)');
  D.SPLIT_OLD.forEach((id) => { assert.equal(D.card({ id }).lines.length, 2, id); assert.equal(D.card({ id, up: true }).lines.length, 2, id + '+'); });
});
test('v1.33.0 Retry fight: after a lost fight, back to its start (same foe, dice, health, gear); counts as a restart', () => {
  const s = D.newRun('RSN-48213');
  D.enter(s, 0);
  const start = clone(s.fight), hp = s.hp, gear = clone(s.gear);
  assert.ok(D.cantRetry(s));
  s.hp = 1; s.fight.step = 0; s.fight.pBlock = 0; s.fight.block = 0;
  D.endTurn(s);
  assert.equal(s.phase, 'over'); assert.equal(s.over.won, false);
  assert.equal(D.cantRetry(s), '');
  assert.ok(D.retryFight(s));
  assert.equal(s.phase, 'fight'); assert.equal(s.over, undefined);
  assert.deepEqual(s.fight.dice, start.dice); assert.equal(s.fight.foe, start.foe); assert.equal(s.fight.hp, start.hp);
  assert.equal(s.hp, hp); assert.deepEqual(s.gear, gear);
  assert.equal(s.restarts, 1);
  assert.ok(!s.lostSnap); assert.equal(D.cantRestart(s, 'fight'), 'The fight just started.');
  // A won run, or a run with no fight start kept: no retry.
  const w = D.newRun('RSN-48213'); w.phase = 'over'; w.over = { won: true }; assert.ok(D.cantRetry(w));
});
test('v1.33.0 Mirror: one at a time (a 2nd cast is refused, with a reason)', () => {
  const s = D.newRun('RMO-48213'); D.enter(s, 0); s.gear.push({ id: 'mirror', up: false }); s.fight.mana = 15;
  const m = gi(s, 'mirror');
  assert.equal(D.cantCast(s, m), '');
  assert.ok(D.cast(s, m).ok);
  s.fight.uses = {};
  assert.equal(D.cantCast(s, m), 'Mirror is up already (1 at a time).');
  assert.ok(!D.cast(s, m).ok); assert.equal(s.fight.mana, 15 - D.CARDS.mirror.cost);
});
test('v1.198.0 Mirror rests 2 turns after it sends a hit back (v1.67.0: 1)', () => {
  const s = D.newRun('RMO-48213'); D.enter(s, 0); s.gear.push({ id: 'mirror', up: false });
  const m = gi(s, 'mirror'), f = s.fight;
  f.foe = 'rat'; f.step = 0; f.mana = 15; s.hp = s.maxHp = 99; f.hp = f.max = 99;
  assert.ok(D.cast(s, m).ok);
  D.endTurn(s);
  assert.ok(s.fight.hp < 99, 'the hit went back at the foe');
  s.fight.mana = 15;
  assert.equal(D.MIRROR_REST, 2);
  assert.match(D.cantCast(s, m), /Mirror rests 2 more turns/);
  s.fight.foe = 'rat'; s.fight.step = 1; s.hp = 99; D.endTurn(s); s.fight.mana = 15;
  assert.match(D.cantCast(s, m), /Mirror rests 1 more turn\b/);
  s.fight.foe = 'rat'; s.fight.step = 1; s.hp = 99; D.endTurn(s); s.fight.mana = 15;
  assert.equal(D.cantCast(s, m), '', 'ready again 3 turns later');
});
test('v1.33.0 All to Well: every unused die that fits goes in the well (mana cap, Mute half, stuck dice stay)', () => {
  const s = v133('RMR-48213', [1, 2, 3, 4]);
  assert.ok(D.canAllWell(s));
  let r = D.allToWell(s);
  assert.equal(r.n, 4); assert.equal(s.fight.mana, 1 + 2 + 3 + 4);   // v1.298.0 the Rune Well (adds the die; Oak Well- now gives 2 less)
  assert.ok(!D.canAllWell(s));
  const u = v133('RMR-48213', [4, 4, 4, 4, 4]); u.fight.mana = 12; r = D.allToWell(u); assert.equal(u.fight.mana, 15); assert.equal(r.n, 1, 'stops at the cap: the rest stay');
  const t = v133('RMR-48213', [4, 2, 3]); t.fight.dice[1].stuck = 'sticky'; t.fight.mute = 1; r = D.allToWell(t);
  assert.equal(r.n, 2); assert.equal(t.fight.mana, 2 + 2, 'Mute: 4 -> 2, 3 -> 2 (round up)'); assert.equal(t.fight.dice[1].on, -1);
  assert.ok(!D.canAllWell(v133('RSN-48213', [1, 2])), 'no well: not for other classes');
});
test('v1.33.0 Magic Quiver: Acid Arrow deals 2, Corrode +2', () => {
  const a = D.MAGIC[D.magicRow(6)];
  assert.equal(a.dmg, 2); assert.equal(a.corrode, 2);
  const s = v133('RASN-48213', [6]); s.gear.push({ id: 'magic', up: false }); D.place(s, 0, gi(s, 'magic'));
  assert.equal(s.fight.hp, 99 - 2); assert.equal(s.fight.corrode, 2);
});
test('v1.33.0 Mute: the Mana Well gives half, round up (1 -> 1, 2 -> 1, 3 -> 2, 4 -> 2)', () => {
  const s = v133('RMR-48213', [1, 2, 3, 4]); s.fight.mute = 1;   // v1.298.0 the Rune Well (adds the die; Oak Well- now gives 2 less)
  assert.deepEqual([1, 2, 3, 4].map((v) => D.wellGain(s, 0, v)), [1, 1, 2, 2]);
  s.fight.mute = 0; assert.deepEqual([1, 2, 3, 4].map((v) => D.wellGain(s, 0, v)), [1, 2, 3, 4]);
  s.fight.mute = 1; D.place(s, 0, 0); assert.equal(s.fight.mana, 1, 'a 1 still gives 1');
  assert.match(D.STATUS.mute.text, /round up/);
});
test('v1.33.0 Resign run (issue #1): ends the run as a loss now, cause resigned, no Retry fight', () => {
  const s = v133('RSN-48213', [3, 4]);
  assert.equal(D.cantResign(s), '');
  assert.ok(D.resign(s));
  assert.equal(s.phase, 'over'); assert.equal(s.over.won, false); assert.equal(s.over.cause, 'resigned');
  assert.ok(D.cantRetry(s), 'nothing to retry after a resign');
  assert.ok(!D.resign(s), 'once only');
});

// ---- v1.35.0 healing (GitHub issue #3) ----
// A fight won now with a 6 on the plain weapon (the foe at 1 health, no block or guard). kind: 'fight', 'elite' or a boss id.
function winAs(code, kind, hp, rose) {
  const s = plain(D.newRun(code));
  D.enter(s, 0);
  const f = s.fight;
  if (kind === 'elite') f.elite = true;
  else if (kind !== 'fight') { f.foe = kind; s.at = bossOf(s); }
  Object.assign(f, { hp: 1, block: 0, guard: 0, traits: [], dice: [{ v: 6, on: -1 }], uses: {} });
  if (rose) f.phase2 = true;   // v1.89.0: a level 3 boss that got up already (it gets up once)
  s.hp = hp;
  D.place(s, 0, 0);
  return s;
}
test('v1.35.0 Herbs potion: 2 uses a floor, heals 5, no die; refused at full health, when empty, off the map or fight, in practice', () => {
  assert.deepEqual(D.HERB, { uses: 2, up: 3, heal: 5 });
  const s = D.newRun('R-48213');
  assert.equal(s.herbs, 2); assert.equal(s.herbUp, false); assert.equal(D.herbMax(s), 2);
  assert.equal(D.cantHerb(s), 'You are at full health.'); assert.equal(D.useHerb(s), 0); assert.equal(s.herbs, 2);
  s.hp = 10;
  assert.equal(D.useHerb(s), 5); assert.equal(s.hp, 15); assert.equal(s.herbs, 1);
  s.hp = 22; assert.equal(D.useHerb(s), 2, 'only up to max health'); assert.equal(s.herbs, 0);
  s.hp = 10; assert.equal(D.cantHerb(s), 'No Herbs left until the next floor.'); assert.equal(D.useHerb(s), 0);
  const f = fightOn('R-48213'); f.hp = 10; const dice = clone(f.fight.dice);
  assert.equal(D.useHerb(f), 5); assert.deepEqual(f.fight.dice, dice, 'in a fight: no die is used');
  f.phase = 'reward'; assert.equal(D.cantHerb(f), 'Use Herbs on the map or in a fight.');
  const t = D.tutorial(); t.hp = 5; assert.equal(D.cantHerb(t), 'No Herbs in the practice fight.');
  const m = M.apply(D.newRun('RMO-48213'), ['m-hp', 'm-hb']); m.hp = 5;
  assert.equal(D.herbHeal(m), 6, 'Mage Herbal box: +1'); assert.equal(D.useHerb(m), 6);
  ['R-48213', 'RASN-48213', 'RMO-48213', 'RGT-48213'].forEach((c) => assert.ok(!D.newRun(c).gear.some((g) => g.id === 'herbs'), c + ': no Herbs card'));
});
test('v1.35.0 Herbs refill: a new floor fills the potion (Herbs+: 3)', () => {
  const s = winAs('R-48213', 'toad', 5);
  s.herbs = 0;
  if (s.phase === 'path') D.pickPath(s, 'A');   // v1.56.0
  assert.equal(s.phase, 'reward'); D.take(s, -1);
  assert.equal(s.floor, 2); assert.equal(s.herbs, 2);
  const u = winAs('R-48213', 'toad', 5); u.herbUp = true; u.herbs = 0; if (u.phase === 'path') D.pickPath(u, 'A'); D.take(u, -1);
  assert.equal(u.herbs, 3);
});
test('v1.35.0 Herbs+: the old Herbs card draw is Herbs+ (one more use now, 3 a floor), then +5 health', () => {
  let code = null, k = -1;
  for (let i = 0; i < 400 && !code; i++) {
    const s = winAs('R-' + String(i).padStart(5, '0'), 'fight', 20);
    k = s.offer.findIndex((o) => o.t === 'herbsup');
    if (k >= 0) code = 'R-' + String(i).padStart(5, '0');
  }
  assert.ok(code, 'some code offers Herbs+');
  const s = winAs(code, 'fight', 20);
  assert.ok(!s.offer.some((o) => o.t === 'gear' && o.id === 'herbs'), 'never the card');
  assert.deepEqual(D.offerText(s.offer[k]), { kind: 'Potion', name: 'Herbs+', text: 'Herbs: 3 uses a floor, not 2. One more now.', icon: 'leaf' });
  D.take(s, k);
  assert.equal(s.herbUp, true); assert.equal(s.herbs, 3); assert.equal(D.herbMax(s), 3);
  assert.ok(!s.gear.some((g) => g.id === 'herbs'));
  const u = winAs(code, 'fight', 20); u.herbUp = true;
  const again = D._offer(Object.assign(u, { phase: 'reward' }), 'fight');
  assert.equal(again[k].t, 'heart', 'with Herbs+ already: +5 health');
});
test('v1.35.0 boss won: heal to full at levels 0-2 and Zen, to 80% at level 3+; never after the floor 3 boss', () => {
  assert.deepEqual(D.BOSS_HEAL, [1, 0.8]);
  for (const [lv, ch] of [[0, ''], [1, '1'], [2, '2'], [6, 'Z']]) {
    const s = winAs('R' + ch + '-48213', 'toad', 3);
    assert.equal(s.hp, s.maxHp, 'level ' + lv); assert.equal(s.won.heal, s.maxHp - 3);
  }
  for (const ch of ['3', '5']) {   // v1.89.0: an old R5 code is level 3
    const s = winAs('R' + ch + '-48213', 'toad', 3, true);
    assert.equal(s.hp, Math.ceil(s.maxHp * 0.8), 'level ' + ch);
    const hi = winAs('R' + ch + '-48213', 'toad', 21, true); assert.equal(hi.hp, 21, 'above 80% already: no heal'); assert.equal(hi.won.heal, 0);
  }
  const l2 = plain(D.newRun('R-48213')); l2.floor = 3; l2.path = [[], [], []]; l2.cleared = [[], [], []]; D.enter(l2, 0); Object.assign(l2.fight, { foe: 'king', hp: 1, block: 0, guard: 0, traits: [], dice: [{ v: 6, on: -1 }], uses: {} }); l2.at = bossOf(l2); l2.hp = 3;
  D.place(l2, 0, 0);
  assert.equal(l2.phase, 'over'); assert.equal(l2.hp, 3, 'the last boss: no heal (score counts health)');
});
test('v1.35.0 elite won: heal 10 (level 3+: 7); a fight heals nothing (max health +2, not healed)', () => {
  assert.deepEqual(D.ELITE_HEAL, [10, 7]);
  const a = winAs('R-48213', 'elite', 5); assert.equal(a.hp, 5 + 10); assert.equal(a.won.heal, 10);
  const b = winAs('R2-48213', 'elite', 5); assert.equal(b.hp, 5 + 10);
  const c = winAs('R3-48213', 'elite', 5); assert.equal(c.hp, 5 + 7); assert.equal(c.won.heal, 7);
  const d = winAs('R5-48213', 'elite', 5); assert.equal(d.hp, 5 + 7);
  const e = winAs('R-48213', 'fight', 5); assert.equal(e.hp, 5); assert.equal(e.maxHp, 24 + D.WIN_HP); assert.equal(D.WIN_HEAL, 0); assert.equal(e.won.heal, 0);
  assert.equal(D.FLOOR_HEAL, undefined, 'no new-floor heal');
});
test('v1.35.0 camp sleep: 40% of max health (level 2+: 20%), Warm Fire +3, Camp Kit +6', () => {
  assert.deepEqual(D.CAMP_HEAL, [0.4, 0.2]);
  const sleep = (code, f) => { const s = D.newRun(code); if (f) f(s); s.maxHp = 30; s.floor = 1; s.at = 4; s.phase = 'map'; const m = D.mapOf(s); const n = m.types.indexOf('rest'); s.at = parentOf(s, n); const G = D.GATE; D.GATE = [0, 0, 0]; try { assert.ok(D.enter(s, n)); } finally { D.GATE = G; } return s.offer[0].n; };
  const code = codeWith('rest');
  assert.equal(sleep(code), 12);
  assert.equal(sleep(code.replace('R', 'R1')), 12);
  assert.equal(sleep(code.replace('R', 'R2')), 6);
  assert.equal(sleep(code, (s) => s.arts.push('campkit')), 12 + 6);
  assert.equal(sleep(code, (s) => M.apply(s, ['tough1', 'fire', 'fire2'])), Math.ceil((30) * 0.4) + 3);
  assert.equal(M.node('fire').fx.camp + M.node('fire2').fx.camp, 3); assert.equal(D.ARTS.campkit.text, 'Sleeping at a camp heals 6 more.');
});
test('v1.35.0 old save: a Herbs card becomes the potion (Herbs+ if +); in a fight it waits for the win', () => {
  const s = D.newRun('R-48213'); delete s.herbs; delete s.herbUp;
  s.gear.push({ id: 'herbs', up: true }); s.gear.push({ id: 'fang', up: false }); s.order = [0, 4, 1, 2, 3, 5];
  const r = D.restore(clone(s));
  assert.ok(r); assert.ok(!r.gear.some((g) => g.id === 'herbs'));
  assert.equal(r.herbUp, true); assert.equal(r.herbs, 3);
  assert.deepEqual(r.gear.map((g) => g.id), ['sword', 'shield', 'cleaver', 'torch', 'fang']);
  assert.deepEqual(r.order, [0, 1, 2, 3, 4], 'the order skips the card that left');
  const p = D.newRun('R-48213'); delete p.herbs; p.gear.push({ id: 'herbs', up: false });
  const pr = D.restore(clone(p)); assert.equal(pr.herbUp, false); assert.equal(pr.herbs, 2);
  const f = plain(D.newRun('R-48213')); D.enter(f, 0); delete f.herbs; f.gear.push({ id: 'herbs', up: false });
  const fr = D.restore(clone(f));
  assert.ok(fr.gear.some((g) => g.id === 'herbs'), 'in a fight the card stays (dice point at card places)');
  Object.assign(fr.fight, { hp: 1, block: 0, guard: 0, traits: [], dice: [{ v: 6, on: -1 }], uses: {} }); D.place(fr, 0, 0);
  assert.equal(fr.phase, 'reward'); assert.ok(!fr.gear.some((g) => g.id === 'herbs'), 'gone after the win'); assert.equal(fr.herbs, 2);
  const n = D.restore(clone(D.newRun('R-48213'))); assert.equal(n.herbs, 2);
});
test('v1.35.0 other heals cut: Siphon 1 (+2), Fang 1 (+2), Field Kit half, Wolf Tooth once a turn, meal 8, Catch Breath 1, Up Again 40%', () => {
  assert.deepEqual(D.SPELL.siphon, [[3, 1], [3, 2]]);
  const fg = v133('R-48213', [5]); fg.hp = 10; D.place(fg, 0, addCard(fg, 'fang')); assert.equal(fg.hp, 11);
  const fu = v133('R-48213', [5]); fu.hp = 10; D.place(fu, 0, addCard(fu, 'fang', true)); assert.equal(fu.hp, 12);
  const fk = v133('R-48213', [3]); fk.hp = 10; D.place(fk, 0, addCard(fk, 'fieldkit')); assert.equal(fk.hp, 12, 'odd 3: half, round up = 2');
  const fk1 = v133('R-48213', [1]); fk1.hp = 10; D.place(fk1, 0, addCard(fk1, 'fieldkit', true)); assert.equal(fk1.hp, 12, '+: 1 -> 1 + 1');
  const w = plain(v133('R-48213', [6, 6])); w.arts.push('wolf'); w.hp = 10;
  D.place(w, 0, 0); assert.equal(w.hp, 11); w.fight.uses = {}; D.place(w, 1, 0); assert.equal(w.hp, 11, 'Wolf Tooth: once a turn');
  w.fight.turn++; w.fight.uses = {}; w.fight.dice.push({ v: 6, on: -1 }); D.place(w, 2, 0); assert.equal(w.hp, 12, 'again next turn');
  const ml = D.newRun('R-48213'); ml.phase = 'reward'; ml.offer = [{ t: 'meal' }]; ml.hp = 5; D.take(ml, 0); assert.equal(ml.hp, 13);
  assert.equal(D.offerText({ t: 'meal' }).text, 'Heal 8.');
  ['w-wind', 'a-wind', 'm-wind', 'g-wind'].forEach((id) => assert.equal(M.node(id).fx.winHeal, 1));
  assert.equal(M.node('up').fx.wind + M.node('up2').fx.wind, 0.4);
});

// ---- v1.37.0 (issues #5 and #7) ----
test('v1.37.0 Fury (#5): +1 for every foe hit on you, blocked or not; max 3; Mute and a Duck still stop it', () => {
  const at = (foe, step) => { const s = fightAt('RSN-48213', [3, 3, 3, 3], foe, step); s.hp = s.maxHp = 99; s.fight.add = 0; s.fight.pBlock = 0; return s; };
  let s = at('bat', 0); s.fight.pBlock = 20; const hp = s.hp; D.endTurn(s);
  assert.equal(s.hp, hp, 'all blocked'); assert.equal(s.fight.fury, 2, 'two blocked hits: +2');
  s = at('bat', 0); s.fight.fury = 2; s.fight.pBlock = 20; D.endTurn(s); assert.equal(s.fight.fury, 3, 'max 3');
  s = at('bat', 0); s.fight.evade = true; s.fight.pBlock = 20; D.endTurn(s); assert.equal(s.fight.fury, 1, 'a Duck: that hit gives none');
  s = at('bat', 0); s.fight.stun = true; D.endTurn(s); assert.equal(s.fight.fury, 0, 'no attack, no Fury');
  // Used by the next attack, then 0.
  s = at('rat', 0); s.fight.fury = 2; D.place(s, 0, 0); assert.equal(s.fight.fury, 0);
});

test('v1.37.0 Spite Strike (#5): the Guardian kit spender (1-4: spend all Grudge, 2 each); Hit Back stays 3 each', () => {
  assert.deepEqual(D.cls('guardian').kit, ['shield', 'taunt', 'sstrike']);
  assert.equal(D.CARDS.sstrike.name, 'Spite Strike'); assert.equal(D.cardCls('sstrike'), 'guardian');
  assert.deepEqual(D.cls('warrior').kit, ['shield', 'cleaver', 'torch'], 'the Warrior keeps the Cleaver');
  let s = guardAt('RGS-48213', [4, 5]); s.fight.grudge = 5;
  const c = gi(s, 'sstrike');
  assert.ok(D.why(s, 1, c), '5 does not fit');
  D.place(s, 0, c); assert.deepEqual([99 - s.fight.hp, s.fight.grudge], [10, 0], '2 x 5, Grudge 0');
  s = guardAt('RGS-48213', [4]); s.fight.grudge = 5; s.fight.mute = 1; D.place(s, 0, gi(s, 'sstrike'));
  assert.deepEqual([99 - s.fight.hp, s.fight.grudge], [0, 5], 'Mute: none spent');
  s = guardAt('RGS-48213', [5]); s.gear[gi(s, 'sstrike')].up = true; s.fight.grudge = 3; D.place(s, 0, gi(s, 'sstrike'));
  assert.equal(99 - s.fight.hp, 6, '+: takes a 5');
  s = guardAt('RGS-48213', [2]); s.fight.grudge = 5; D.place(s, 0, addCard(s, 'retaliate')); assert.equal(99 - s.fight.hp, 15, 'Hit Back 3 each');
});

test('v1.37.0 foe Weak (#7): stacks in turns, max 6; every source adds; v1.92.0 30% a hit; drops 1 a foe move', () => {
  assert.equal(D.WEAK_MAX, 6);
  let s = fightAt('RASN-48213', [1, 1, 1, 1], 'rat', 1); s.hp = s.maxHp = 99; s.fight.add = 0;
  D.place(s, 0, gi(s, 'trap')); assert.equal(s.fight.fweak, 2, 'Trap 1: Weak 2');
  s.fight.fweak = 5; s.fight.cd = {}; s.fight.uses = {}; D.place(s, 1, gi(s, 'trap')); assert.equal(s.fight.fweak, 6, 'adds, but 6 at most');
  const hp = s.hp; D.endTurn(s); assert.equal(hp - s.hp, 2, 'v1.92.0: Bite 3, 30% less (1): 2'); assert.equal(s.fight.fweak, 5, 'drops 1 a foe move');
  // Sap (Mage) adds too.
  const m = fightAt('RMO-48213', [4, 4, 4, 4]); m.fight.fweak = 3; m.fight.mana = 9; m.gear.push({ id: 'hex', up: false });
  D.cast(m, m.gear.length - 1); assert.equal(m.fight.fweak, 5, 'Sap 2 on top of 3');
  // Intent shows the cut: 30% of a hit of 3 is 1, whatever the Weak.
  s = fightAt('RASN-48213', [3], 'rat', 1); s.fight.add = 0; s.fight.fweak = 4; assert.equal(D.intent(s.fight).n, 2);
  s.fight.fweak = 1; assert.equal(D.intent(s.fight).n, 2);
  s.fight.add = 7; assert.equal(D.intent(s.fight).n, 7, 'a hit of 10: 3 less');
});

test('v1.37.0 Archer Weak cards (#7): Snag Shot, Prey Shot, Wear Down, Burr Arrow; names; in the Archer pool', () => {
  assert.deepEqual(['snag', 'prey', 'wear', 'burr'].map((id) => D.CARDS[id].name), ['Snag Shot', 'Prey Shot', 'Wear Down', 'Burr Arrow']);
  for (const id of ['snag', 'prey', 'wear', 'burr']) { assert.ok(D.APOOL.indexOf(id) >= 0, id); assert.equal(D.cardCls(id), 'archer', id); }
  const at = (dice, foe, step) => { const s = fightAt('RASN-48213', dice, foe, step); s.hp = s.maxHp = 99; s.fight.add = 0; return s; };
  // Snag Shot 1-3: deal the die +1, Weak +2 (+: +3).
  let s = at([3, 4]); const sn = addCard(s, 'snag');
  assert.ok(D.why(s, 1, sn), 'Snag Shot takes 1-3');
  D.place(s, 0, sn); assert.deepEqual([99 - s.fight.hp, s.fight.fweak], [4, 2]);
  s = at([1]); D.place(s, 0, addCard(s, 'snag', true)); assert.equal(s.fight.fweak, 3, '+: Weak +3');
  // Prey Shot 4-6: the die +2, 3 more on a Weak foe.
  s = at([5, 5]); const pr = addCard(s, 'prey');
  assert.ok(D.why(s, 0, pr) === '' || !D.why(s, 0, pr));
  D.place(s, 0, pr); assert.equal(99 - s.fight.hp, 7, 'not Weak: the die +2');
  s.fight.fweak = 1; s.fight.uses = {}; D.place(s, 1, pr); assert.equal(99 - s.fight.hp, 7 + 10, 'Weak: 3 more');
  // Wear Down, any die: the die + 2 a Weak turn, then Weak -2 (not below 0).
  s = at([6]); s.fight.fweak = 5; D.place(s, 0, addCard(s, 'wear')); assert.deepEqual([99 - s.fight.hp, s.fight.fweak], [16, 3]);
  s = at([2]); s.fight.fweak = 1; D.place(s, 0, addCard(s, 'wear', true)); assert.deepEqual([99 - s.fight.hp, s.fight.fweak], [6, 0], '+: 2 more');
  // Burr Arrow 1-2: the die +1, Weak +1, the next attack hits once fewer (1 at least), then it is gone.
  s = at([2, 1], 'bat', 0); const bu = addCard(s, 'burr');
  D.place(s, 0, bu); assert.deepEqual([99 - s.fight.hp, s.fight.fweak], [3, 1]); assert.equal(D.intent(s.fight).x, 1); assert.match(D.intentText(s.fight), /\(Burr\)/);
  let hp = s.hp; D.endTurn(s); assert.equal(hp - s.hp, 1, 'one Bite 2 - Weak 1'); assert.ok(!s.fight.pin, 'used');
  s = at([1], 'rat', 1); D.place(s, 0, addCard(s, 'burr')); assert.equal(D.intent(s.fight).x, 1, 'a single hit stays');
  hp = s.hp; D.endTurn(s); assert.equal(hp - s.hp, 2);
  // Grudge Mace (v1.37.0): the die + Grudge x1.5, round down, so it stays the best Grudge weapon next to Spite Strike.
  const g = guardAt('RGM-48213', [4]); g.gear[0].dn = false; g.fight.grudge = 5; D.place(g, 0, 0); assert.equal(99 - g.fight.hp, 4 + 8, 'v1.196.2: Grudge x1.75');
});

test("v1.37.0 Scout's Lens (Archer rare artifact) and First Snare (Archer tree B)", () => {
  assert.equal(D.ARTS.lens.name, 'Scout\u2019s Lens');
  assert.deepEqual(D.AART_IDS3, D.ART_IDS3.map((id) => (id === 'lantern' ? 'lens' : id)), 'in the Lantern\u2019s place');
  assert.ok(D.ART_IDS3.indexOf('lens') < 0 && D.GART_IDS3.indexOf('lens') < 0 && D.MART_IDS3.indexOf('lens') < 0, 'only the Archer');
  const at = (dice) => { const s = fightAt('RASN-48213', dice); s.arts.push('lens'); return s; };
  let s = at([3]); D.place(s, 0, 0); assert.equal(99 - s.fight.hp, 1, 'not Weak: no bonus (v1.132.0: the Short Bow -2)');
  s = at([3]); s.fight.fweak = 2; D.place(s, 0, 0); assert.equal(99 - s.fight.hp, 2, 'bow +1 to a Weak foe');
  s = at([2]); s.fight.fweak = 2; D.place(s, 0, addCard(s, 'quick')); assert.equal(99 - s.fight.hp, (2 + 3 + 1) * 2, 'each hit +1');
  // Not for another class.
  const w = fightAt('RSN-48213', [3]); w.arts.push('lens'); w.fight.fweak = 2; D.place(w, 0, 0); assert.equal(99 - w.fight.hp, 3, 'not the Archer');
  assert.equal(M.node('a-qd').name, 'First Snare'); assert.deepEqual(M.node('a-qd').fx, { startWeak: 1 });
});

// ---- v1.38.0: pact challenges (each pact is locked until its challenge is done; then it costs Pips to hold) ----
test('v1.38.0 run trackers (s.ach): dice, camp, chest, health, spells, boss', () => {
  assert.deepEqual(D.newRun('RSN-48213').ach, {});
  const offerTake = (o) => { const s = fightAt('RSN-48213'); s.fight = null; s.phase = 'reward'; s.offer = [o]; s.gold = 50; assert.ok(D.take(s, 0)); return s.ach; };
  for (const o of [{ t: 'die' }, { t: 'die4' }, { t: 'art', id: 'pebble' }, { t: 'art', id: 'early' }]) assert.equal(offerTake(o).die, 1, JSON.stringify(o));
  for (const o of [{ t: 'heart' }, { t: 'art', id: 'bone' }, { t: 'reroll' }]) assert.ok(!offerTake(o).die, JSON.stringify(o));
  const camp = (o) => { const s = fightAt('RSN-48213'); s.fight = null; s.phase = 'rest'; s.offer = [o]; s.gold = 50; assert.ok(D.take(s, 0)); return s.ach; };
  assert.deepEqual(camp({ t: 'up', id: 'shield', cost: 20 }), { buy: 1 });
  assert.deepEqual(camp({ t: 'rest', n: 5 }), { sleep: 1 });
  assert.deepEqual(camp({ t: 'train', n: 3 }), {});
  // A chest room taken (opened or not).
  let s = D.newRun('RSN-48213'); D.enter(s, 0); s.fight = null; s.phase = 'map'; s.cleared[0].push(0); s.gold = 0;
  const m = D.mapOf(s); s.at = 0; s.keys = 1;
  const ch = [1, 2].find((n) => m.types[n] === 'chest');
  if (ch != null && D.choices(s).indexOf(ch) >= 0) { D.enter(s, ch); assert.equal(s.ach.chest, 1); }
  s = D.newRun('RSN-48213'); D.enter(s, 0); assert.ok(!s.ach.chest, 'a fight is not a chest');
  // Health lost on floor 1 or 2 only.
  s = fightAt('RSN-48213', [1], 'rat', 1); s.hp = s.maxHp = 30; D.endTurn(s); assert.ok(s.hp < 30); assert.equal(s.ach.hurt, 1);
  s = fightAt('RSN-48213', [1], 'rat', 1); s.hp = s.maxHp = 30; s.floor = 3; D.endTurn(s); assert.ok(s.hp < 30); assert.ok(!s.ach.hurt, 'floor 3 does not count');
  s = fightAt('RSN-48213', [1], 'rat', 1); s.hp = s.maxHp = 30; s.fight.pBlock = 20; D.endTurn(s); assert.equal(s.hp, 30); assert.ok(!s.ach.hurt, 'all blocked');
  // Spells: the most cast in one turn.
  s = fightAt('RMO-48213'); s.fight.mana = 99; s.fight.manaCap = 99;
  let n = 0;
  for (let k = 0; k < 20; k++) { const c = s.gear.findIndex((g, i) => !D.cantCast(s, i)); if (c < 0 || s.phase !== 'fight') break; D.cast(s, c); n++; }
  assert.ok(n >= 1); assert.equal(s.ach.spells, n);
  if (s.phase === 'fight') { D.endTurn(s); if (s.phase === 'fight') { s.fight.mana = 99; const c = s.gear.findIndex((g, i) => !D.cantCast(s, i)); if (c >= 0) D.cast(s, c); assert.equal(s.ach.spells, n, 'a new turn counts from 0; the most stays'); } }
  // A boss beaten: turns and 3 health or less.
  s = fightAt('RSN-48213', [6], 'toad'); s.fight.hp = 1; s.hp = 3; D.place(s, 0, 0);
  assert.ok(s.phase === 'reward' || s.phase === 'path');   // v1.56.0: a boss that makes the weapon + asks for a path first assert.deepEqual([s.ach.low, s.ach.bossT], [1, 1]);
  s = fightAt('RSN-48213', [6], 'toad'); s.fight.hp = 1; s.hp = 4; s.fight.turn = 3; D.place(s, 0, 0); assert.deepEqual([s.ach.low, s.ach.bossT], [undefined, 3]);
  s = fightAt('RSN-48213', [6]); s.fight.hp = 1; s.hp = 1; D.place(s, 0, 0); assert.ok(!s.ach.low && !s.ach.bossT, 'not a boss');
  // Saved with the run; a broken one is dropped.
  const r = D.restore(JSON.parse(JSON.stringify(Object.assign(D.newRun('RSN-48213'), { ach: { die: 1, spells: 4 } }))));
  assert.deepEqual(r.ach, { die: 1, spells: 4 });
  assert.ok(!('ach' in D.restore(JSON.parse(JSON.stringify(Object.assign(D.newRun('RSN-48213'), { ach: [1] }))))));
});

test('v1.38.0 pact challenges: one a pact, lock, progress, unlock, then Pips', () => {
  assert.deepEqual(M.ACH.filter((a) => !a.sig).map((a) => a.id).sort(), M.PACTS.map((p) => p.id).sort(), 'one challenge a pact');   // v1.87.0 + one task a signature box
  M.ACH.forEach((a) => assert.ok(a.need >= 1 && a.text && a.lbl && typeof a.test === 'function', a.id));
  assert.equal(M.ach('p-bond').need, 8); assert.equal(M.ach('p-small').need, 3);
  const st = M.blank(); st.pips = 100; const lv = { won: 0 };
  assert.match(M.cantBuy(st, lv, 'p-bond'), /^Locked: Win level 3 or up as the Archer, 8 times\. Archer L3\+ wins: 0\/8\.$/);
  assert.ok(!M.buy(st, lv, 'p-bond')); assert.equal(st.pips, 100);
  st.ach['p-bond'] = 5; assert.equal(M.achProgress(st, 'p-bond'), 'Archer L3+ wins: 5/8'); assert.ok(!M.achDone(st, 'p-bond'));
  st.ach['p-bond'] = 8; assert.ok(M.achDone(st, 'p-bond')); assert.equal(M.cantBuy(st, lv, 'p-bond'), '');
  assert.ok(M.buy(st, lv, 'p-bond')); assert.equal(st.pips, 100 - M.PACT_COST);
  const poor = M.blank(); poor.ach['p-glass'] = 1; poor.pips = 5; assert.match(M.cantBuy(poor, lv, 'p-glass'), /Needs 30 Pips/, 'done still costs Pips');
  // A pact held from before v1.38.0 stays held and works; dropped, it locks.
  const old = M.clean({ pips: 0, own: ['p-heavy'] }); assert.ok(M.owns(old, 'p-heavy'));
  assert.ok(M.apply(D.newRun('RSN-48213'), old.own).pact.heavy);
  M.respec(old, 'pact'); assert.match(M.cantBuy(old, lv, 'p-heavy'), /^Locked/);
  // The hero tree must be open first, as before.
  assert.match(M.cantBuy(M.blank(), null, 'p-glass'), /Win a run/);
});

test('v1.38.0 pact challenges: every trigger', () => {
  // A finished run as the challenges see it.
  const run = (code, o) => { const s = D.newRun(code); s.over = { won: !!o.won }; s.phase = 'over'; Object.assign(s, o.s || {}); s.ach = Object.assign({}, o.ach || {}); if (o.thr) s.thrPick = o.thr; return s; };
  const gets = (s, st) => M.achRun(st || M.blank(), s).got.sort();
  const t2 = { hit: 1 }, t1 = { hp: 1 };   // 2 threat points; 1 point
  // Heavy Dice: Warrior L3 (v1.89.0; was L5) with 2+ threat points, no extra die. Paid Rolls rides on any win with no gold paid.
  // (sleep: 1 keeps Glass Heart, an L3 win, out of these.) v1.87.0: Wild Fury, Thorn Oath, Lean Spells and Feral Oath are
  // signature boxes now (tests/logic-dicesig.test.js has their tasks).
  assert.deepEqual(gets(run('R5SN-00001', { won: true, thr: t2 })), ['p-glass', 'p-heavy', 'p-paid']);
  assert.deepEqual(gets(run('R5SN-00001', { won: true, thr: t2, ach: { die: 1, buy: 1, sleep: 1 } })), []);
  assert.deepEqual(gets(run('R5SN-00001', { won: true, thr: t1, ach: { buy: 1, sleep: 1 } })), [], '1 threat point is too few');
  assert.deepEqual(gets(run('R5ASN-00001', { won: true, thr: t2, ach: { buy: 1, sleep: 1 } })), ['p-bond'], 'not the Warrior');
  assert.deepEqual(gets(run('R5SN-00001', { won: false, thr: t2 })), [], 'a loss');
  // Twin Bond: Archer L3+ wins, counted to 8.
  const st = M.blank();
  for (let i = 0; i < 7; i++) assert.deepEqual(M.achRun(st, run('R3ASN-00001', { won: true, ach: { buy: 1, sleep: 1 } })).done, []);
  assert.equal(M.achProgress(st, 'p-bond'), 'Archer L3+ wins: 7/8');
  assert.deepEqual(M.achRun(st, run('R4AAN-00001', { won: true, ach: { buy: 1, sleep: 1 } })).done, ['p-bond']);
  assert.deepEqual(M.achRun(st, run('R4AAN-00001', { won: true, ach: { buy: 1, sleep: 1 } })).got, [], 'done: counts no more');
  assert.equal(st.ach['p-bond'], 8);
  assert.deepEqual(gets(run('R2ASN-00001', { won: true, ach: { buy: 1 } })), [], 'level 2 is too low');
  // Chain Roll: a boss in M.CHAIN_TURNS turns, level 3+ (won or lost).
  assert.equal(M.CHAIN_TURNS, 1);
  assert.deepEqual(gets(run('R3MS-00001', { won: false, ach: { bossT: 1 } })), ['p-chain']);
  assert.deepEqual(gets(run('R3MS-00001', { won: false, ach: { bossT: 2 } })), []);
  assert.deepEqual(gets(run('R2MS-00001', { won: false, ach: { bossT: 1 } })), [], 'level 2');
  // v1.87.0: no health lost on floors 1 and 2 opens nothing now (Thorn Oath is a signature box).
  assert.deepEqual(gets(run('RGT-00001', { won: false, s: { floor: 3 } })), []);
  // Cornered: a boss beaten at 3 health or less (won or lost later).
  assert.deepEqual(gets(run('RSN-00001', { won: false, ach: { low: 1 } })), ['p-corner']);
  // A signature task (s.ach.sig) opens its box when the run ends, won or lost.
  assert.deepEqual(gets(run('R3MO-00001', { won: false, ach: { sig: { 'p-volley': 1 } } })), ['p-volley']);
  // Glass Heart: L3 win (v1.89.0; was L4+), no camp sleep, no chest room.
  assert.deepEqual(gets(run('R3SN-00001', { won: true, ach: { buy: 1 } })), ['p-glass']);
  assert.deepEqual(gets(run('R3SN-00001', { won: true, ach: { buy: 1, sleep: 1 } })), []);
  assert.deepEqual(gets(run('R3SN-00001', { won: true, ach: { buy: 1, chest: 1 } })), []);
  assert.deepEqual(gets(run('R2SN-00001', { won: true, ach: { buy: 1 } })), [], 'level 2');
  assert.deepEqual(gets(run('R4SN-00001', { won: true, ach: { buy: 1 } })), ['p-glass'], 'an old R4 code is level 3');
  // Paid Rolls: any win (any level but Zen) with no gold paid at a camp.
  assert.deepEqual(gets(run('RSN-00001', { won: true })), ['p-paid']);
  // Small Change: 3 runs ended with 100+ gold, won or lost.
  const sc = M.blank();
  assert.deepEqual(M.achRun(sc, run('RSN-00001', { won: false, s: { gold: 99 } })).got, []);
  M.achRun(sc, run('RSN-00001', { won: false, s: { gold: 100 } })); M.achRun(sc, run('RDN-00001', { won: false, s: { gold: 140 } }));
  assert.equal(M.achProgress(sc, 'p-small'), 'Runs ended with 100+ gold: 2/3');
  assert.deepEqual(M.achRun(sc, run('RSN-00001', { won: false, s: { gold: 100 } })).done, ['p-small']);
  // Not counted: Zen, the tutorial, a run from before v1.38.0 (no s.ach), a run not over.
  assert.deepEqual(gets(run('RZSN-00001', { won: true })), []);
  assert.deepEqual(gets(Object.assign(run('RSN-00001', { won: true }), { tut: true })), []);
  const pre = run('RSN-00001', { won: true }); delete pre.ach; assert.deepEqual(gets(pre), []);
  const mid = run('RSN-00001', { won: true }); mid.over = null; assert.deepEqual(gets(mid), []);
});

test('v1.38.0 pact challenges: Retry fight takes back a count, save and load', () => {
  const st = M.blank();
  const s = D.newRun('RSN-00001'); s.over = { won: false }; s.phase = 'over'; s.gold = 120;
  const r = M.achRun(st, s); assert.deepEqual(r.got, ['p-small']); assert.equal(st.ach['p-small'], 1);
  M.achUndo(st, r.got); assert.equal(st.ach['p-small'], 0, 'retry: back');
  st.ach['p-corner'] = 1; M.achUndo(st, ['p-corner']); assert.equal(st.ach['p-corner'], 1, 'a done challenge stays done');
  // Save and load (with the tree, in og.dice.meta.v1).
  const a = M.blank(); a.ach = { 'p-bond': 5, 'p-small': 3, 'p-wild': 1 };
  assert.deepEqual(M.clean(JSON.parse(JSON.stringify(a))).ach, { 'p-bond': 5, 'p-small': 3, 'p-wild': 1 });
  assert.deepEqual(M.clean({ ach: { 'p-bond': 99, 'p-glass': -2, nope: 3, 'p-chain': 'x' } }).ach, { 'p-bond': 8 }, 'capped, junk out');
  assert.deepEqual(M.clean({ own: [] }).ach, {}, 'a save from before has none');
  assert.deepEqual(M.clean(null).ach, {});
});

test('v1.38.0 trackers ride a whole bot run', () => {
  const r = bot('R3MS-00000');
  assert.ok(r.s.ach && typeof r.s.ach === 'object');
  if (r.s.bosses) assert.ok(r.s.ach.bossT >= 1);
  assert.ok((r.s.ach.spells || 0) >= 1, 'the Mage casts');
});

// ---- v1.39.0: Spare Die (#8), Dual Swords (#10), 5 gold (#11), Torch, quests, Ember Fan, Bellows Mastery, gold Pips ----
// A fight won (the foe at 1, the sword kills it): the battle counts for the quests.
function winOne(s) {
  if (s.phase !== 'fight') { s.phase = 'map'; s.at = -1; D.enter(s, 0); }
  s.fight.hp = 1; s.fight.block = 0; s.fight.dice = [{ v: 6, on: -1 }]; s.fight.uses = {}; s.fight.spent = {};
  if (s.weapon === 'fire') s.fight.burn = 5;   // the Fire Sword hits only past the burn cap
  D.place(s, 0, 0);
  if (s.phase === 'reward') D.take(s, -1);
  s.phase = 'map'; s.at = -1; s.floor = 1; s.cleared = [[], [], []];
}
test('v1.39.0 Spare Die (#8): a re-rolled die is never below 3, at level 5 too; no extra re-roll', () => {
  const lows = (arts) => {
    const out = [];
    for (let i = 0; i < 40; i++) {
      const s = plain(D.newRun('RSN-' + String(i).padStart(5, '0'))); s.arts = arts; D.enter(s, 0); s.fight.rrLeft = 1;
      out.push(...D.reroll(s, s.fight.dice.map((x, k) => k)).map((o) => o.v));
    }
    return out;
  };
  assert.ok(lows(['spare']).every((v) => v >= 3), 'min 3');
  assert.ok(lows([]).some((v) => v < 3), 'without it, 1s and 2s');
  assert.equal(D.SPARE_MIN, 3);
  // Level 5: no re-rolls of its own, but a tree re-roll (Lucky Roll) lands 3+.
  const s = plain(D.newRun('R5SN-00003')); s.arts = ['spare']; D.enter(s, 0);
  assert.equal(s.fight.rrLeft, 0);
  s.fight.trr = 1; assert.ok(D.reroll(s, [0, 1, 2, 3]).every((o) => o.v >= 3));
  assert.match(D.ARTS.spare.text, /never below 3/);
});
// ---- v1.59.0 Restless Die: a re-rolled die never lands on the face it had ----
// Every die of fight 1 re-rolled on n codes of one class code (w), with arts; [from, to, sides] for each die.
function restRolls(w, arts, n, tree) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = plain(D.newRun('R' + w + '-' + String(i).padStart(5, '0'))); s.arts = arts; D.enter(s, 0);
    if (tree) { s.fight.rrLeft = 0; s.fight.trr = 1; } else s.fight.rrLeft = 1;
    const list = s.fight.dice.map((x, k) => (x.stuck ? -1 : k)).filter((k) => k >= 0);
    D.reroll(s, list).forEach((o) => out.push([o.from, o.v, D.dieSides(s, s.fight.dice[o.d])]));
  }
  return out;
}
test('v1.59.0 Restless Die: every class, many codes, a re-roll never keeps its face; without it, it does', () => {
  assert.equal(D.ARTS.restless.name, 'Restless Die');
  for (const pool of [D.ART_IDS3, D.AART_IDS3, D.MART_IDS3, D.GART_IDS3]) assert.equal(pool[pool.length - 1], 'restless', 'last in each rules 3 draw');
  assert.ok(!D.ART_IDS.includes('restless') && !D.MART_IDS.includes('restless'), 'not in rules 1-2 draws');
  for (const w of ['SN', 'ASN', 'MO', 'GT']) {
    const r = restRolls(w, ['restless'], 150);
    assert.ok(r.length > 400, w + ' ' + r.length);
    assert.ok(r.every(([a, b]) => a !== b), w + ': never the same face');
    assert.ok(r.every(([, b, ss]) => b >= 1 && b <= ss), w + ': a face of the die');
    assert.ok(restRolls(w, [], 150).some(([a, b]) => a === b), w + ': without it, some land on their face');
    assert.ok(restRolls(w, ['restless'], 60, true).every(([a, b]) => a !== b), w + ': the tree re-roll (Lucky Roll) too');
  }
  // Same code, same faces (seeded).
  assert.deepEqual(restRolls('SN', ['restless'], 20), restRolls('SN', ['restless'], 20));
});
test('v1.59.0 Restless Die: a Mage d4 re-roll has 3 results, about evenly; a d6 has 5', () => {
  const by = {};
  for (const [a, b, ss] of restRolls('MO', ['restless'], 400)) { if (ss !== 4) continue; (by[a] = by[a] || {})[b] = (by[a][b] || 0) + 1; }
  for (let a = 1; a <= 4; a++) {
    const got = Object.keys(by[a]).map(Number).sort();
    assert.deepEqual(got, [1, 2, 3, 4].filter((v) => v !== a), 'from ' + a + ': the 3 other faces');
    const n = Object.values(by[a]), all = n.reduce((x, y) => x + y, 0);
    assert.ok(n.every((k) => k > all / 3 * 0.6), 'from ' + a + ': even ' + JSON.stringify(by[a]));
  }
  const six = new Set(restRolls('SN', ['restless'], 200).filter(([a]) => a === 1).map(([, b]) => b));
  assert.deepEqual([...six].sort(), [2, 3, 4, 5, 6]);
});
test('v1.59.0 Restless Die + Spare Die: only faces both allow (3+, not the old one); fallback keeps the plain roll', () => {
  const r6 = restRolls('SN', ['spare', 'restless'], 200), r4 = restRolls('MO', ['spare', 'restless'], 300).filter((x) => x[2] === 4);
  assert.ok(r6.every(([a, b]) => b >= 3 && a !== b), 'd6: 3-6, never the old face');
  assert.deepEqual([...new Set(r6.filter(([a]) => a === 4).map(([, b]) => b))].sort(), [3, 5, 6], 'from 4: 3, 5 or 6');
  assert.ok(r4.every(([a, b]) => b >= 3 && a !== b), 'd4: 3 or 4, never the old face');
  assert.ok(r4.filter(([a]) => a === 3).every(([, b]) => b === 4) && r4.filter(([a]) => a === 4).every(([, b]) => b === 3), 'd4: 3 -> 4, 4 -> 3');
  assert.deepEqual([...new Set(r4.filter(([a]) => a <= 2).map(([, b]) => b))].sort(), [3, 4], 'd4 from 1 or 2: 3 or 4');
  // The pick itself: even over the faces left; none left gives null (the caller keeps the Spare Die's roll).
  const U = 4294967296;
  assert.deepEqual([0, 1, 2].map((k) => D.restFace(k / 3 * U + 1, 4, 2, 1)), [1, 3, 4]);
  assert.deepEqual([0, 1, 2].map((k) => D.restFace(k / 3 * U + 1, 6, 5, 3)), [3, 4, 6], 'from 5 with the Spare Die: 3, 4 or 6');
  assert.equal(D.restFace(0, 3, 3, 3), null, 'only the old face left: null');
  assert.equal(D.restFace(0, 1, 1, 1), null);
  assert.equal(D.restFace(0, 4, 4, 9), null, 'lo past the top: only the top face, the old one');
});
test('v1.59.0 Restless Die: Lucky Coin and Fresh Pull roll a new face too; the first roll of a turn is plain', () => {
  let same = 0, n = 0;
  for (let i = 0; i < 200; i++) {
    for (const v of [1, 2, 3]) {
      const s = fightAt('RSN-' + String(i).padStart(5, '0'), [v]); s.arts = ['restless']; s.gear = [{ id: 'coin', up: false }];
      D.place(s, 0, 0); const nv = s.fight.dice[s.fight.dice.length - 1].v; n++; if (nv === v) same++;
    }
  }
  assert.equal(same, 0, 'Lucky Coin: ' + n + ' rolls');
  let pulls = 0;
  for (let i = 0; i < 80; i++) for (const v of [1, 2]) {
    const s = p144('short', 'B', true, [v]); s.seed = 1000 + i; s.arts = ['restless']; D.place(s, 0, 0);
    if (s.fight.dice.length > 1) { pulls++; assert.notEqual(s.fight.dice[1].v, v, 'Fresh Pull'); }
  }
  assert.ok(pulls > 100, 'Fresh Pull ' + pulls);
  // The turn's first roll is the code's own: the same dice with or without it.
  const a = plain(D.newRun('RSN-00007')), b = plain(D.newRun('RSN-00007')); b.arts = ['restless'];
  D.enter(a, 0); D.enter(b, 0);
  assert.deepEqual(a.fight.dice, b.fight.dice);
});
test('v1.39.0 Dual Swords (#10): no Heavy Hilt; Dual Swords+ blocks 1 on a 1-3; Blade Fence and Cross Guard block 1 each', () => {
  assert.deepEqual(D.newRun('RDN-00001').arts, []);
  let s = fightAt('RDN-48213', [2]); s.gear[0] = { id: 'dual', up: true };
  D.place(s, 0, 0); assert.equal(s.fight.pBlock, 1, 'v1.56.0 Dual Swords+ (an old +: Low Guard) v1.132.0 1 or 2: block 1');
  s = fightAt('RDN-48213', [4]); s.gear[0] = { id: 'dual', up: true }; D.place(s, 0, 0); assert.equal(s.fight.pBlock, 0, 'a 4: none');
  const n = (x) => M.NODES.find((k) => k.id === 'dual-' + x);
  assert.equal(n('b1').name, 'Blade Fence'); assert.equal(n('b1').tier, 1); assert.equal(n('b1').cost, M.WT_COST4[0]);   // v1.85.0: a branch of 4 boxes
  assert.equal(n('bx').name, 'Cross Guard');
  const t = (own, v, up) => {
    const r = plain(M.apply(D.newRun('RDN-48213'), own)); D.enter(r, 0);
    r.fight.hp = r.fight.max = 99; r.fight.block = 0; r.fight.guard = 0; r.fight.traits = [];
    if (up) r.gear[0].up = true;
    r.fight.dice = [{ v, on: -1 }]; D.place(r, 0, 0); return r.fight.pBlock;
  };
  assert.equal(t([], 2), 0, 'plain: no block');
  assert.equal(t(['dual-b1'], 2), 1, 'Blade Fence: 1');
  assert.equal(t(['dual-b1', 'dual-bx'], 4), 2, 'with Cross Guard: 2');
  assert.equal(t(['dual-b1', 'dual-bx'], 2, true), 3, 'v1.56.0 Dual Swords+ (Low Guard) on a 1 or 2: 1 + 1 + 1 (v1.132.0)');
  // Wide Grip widens the range, and Blade Fence follows it (a 5 blocks too).
  assert.equal(t(['dual-b1', 'dual-by'], 5), 1, 'Wide Grip 5: Blade Fence blocks 1');
  // An old save holding the curse loads without it.
  const old = D.newRun('RDN-48213'); old.arts = ['hilt', 'rabbit'];
  assert.deepEqual(D.restore(clone(old)).arts, ['rabbit']);
});
test('v1.39.0 reward (#11): skipping a reward or an open chest gives 5 gold; a camp or a locked chest none', () => {
  const s = fightAt('RSN-48213', [6]); s.fight.hp = 1; D.place(s, 0, 0);
  assert.equal(s.phase, 'reward');
  const g = s.gold; assert.equal(D.passGold(s), 5);
  assert.ok(D.take(s, -1)); assert.equal(s.gold, g + 5);
  const c = D.newRun('RSN-48213'); c.phase = 'chest'; c.locked = true; c.offer = []; assert.equal(D.passGold(c), 0);
  c.locked = false; assert.equal(D.passGold(c), 5);
  c.phase = 'rest'; assert.equal(D.passGold(c), 0);
});
test('v1.39.0 Torch: 5-6 (no +), Burn 3, Hot Torch 4, Lantern 4-6; never a camp upgrade', () => {
  let s = fightAt('RSN-48213', [5]); const ti = gi(s, 'torch');
  assert.equal(D.why(s, 0, ti), '');
  D.place(s, 0, ti); assert.equal(s.fight.burn, 3);
  s = fightAt('RSN-48213', [4]); assert.ok(D.why(s, 0, gi(s, 'torch')));
  s.arts = ['lantern']; assert.equal(D.why(s, 0, gi(s, 'torch')), '', 'Lantern: a 4');
  assert.equal(D.card({ id: 'torch', up: true }).name, 'Torch', 'no Torch+');
  assert.equal(D.upLv({ id: 'torch', up: true }), 0);
  const h = M.apply(D.newRun('RSN-48213'), ['w-torch']); assert.equal(D.card(h.gear[gi(h, 'torch')], h).text, 'Burn 4');
  const G = D.GATE; D.GATE = [0, 0, 0];
  try {
    for (let i = 0; i < 200; i++) {
      const code = 'RSN-' + String(i * 37).padStart(5, '0'), m = D.floorMap(D.parseCode(code).seed, 1, 0);
      for (let k = 1; k < 8; k++) {
        if (m.types[k] !== 'rest') continue;
        const r = D.newRun(code); r.gold = 99; r.at = parentOf(r, k); D.enter(r, k);
        assert.ok(!r.offer.some((o) => o.id === 'torch'), code);
      }
    }
  } finally { D.GATE = G; }
  // An old save with Torch+ loads plain.
  const o = D.newRun('RSN-48213'); o.gear[gi(o, 'torch')].up = true;
  assert.equal(D.restore(clone(o)).gear[3].up, false);
});
test('v1.39.0 quests: needs (item, weapon, rules), start, count, reward at the last win, fail on a swap, save and load', () => {
  // v1.42.0: Kindle Steel takes 12 wins (was 8; the golden rule, REPORT-v1.42.0.md).
  assert.deepEqual(D.QUESTS.map((q) => [q.id, q.needs.gear, q.on.count]), [['kindle', 'torch', 9], ['mastery', 'fan', 8], ['knotted', 'trap', 18], ['kept', 'ward', 8], ['pride', 'taunt', 12], ['ripe', 'seed', 10], ['deck', undefined, 9]]);   // v1.58.0 + the Druid's Seed; v1.82.0 + the Magician's Full Deck (no item)
  assert.deepEqual(D.newRun('RSN-00001').quests, { kindle: 0 });
  assert.deepEqual(D.newRun('RDN-00001').quests, { kindle: 0 });
  assert.deepEqual(D.newRun('RFN-00001').quests, { mastery: 0 });
  assert.deepEqual(D.newRun('R-00001').quests, {}, 'an old code: none');
  assert.deepEqual(D.newRun('RAS-00001').quests, { knotted: 0 }, 'v1.43.0: the Archer\u2019s Trap');
  // The count: 8 wins, then the 9th pays (any kind of battle; v1.65.0: 9, was 12).
  const s = D.newRun('RSN-48213');
  for (let k = 1; k <= 8; k++) { winOne(s); assert.equal(s.quests.kindle, k); }
  assert.equal(D.cardText(s.gear[gi(s, 'torch')], null, s), 'Burn 3. Quest 8/9: lights your weapon');
  assert.deepEqual(D.questList(s).map((x) => [x.q.id, x.state, x.n, x.of]), [['kindle', 'open', 8, 9]]);
  assert.equal(D.restore(clone(s)).quests.kindle, 8, 'save and load keep the count');
  winOne(s);
  assert.equal(s.quests.kindle, 'done');
  assert.equal(gi(s, 'torch'), -1, 'the Torch is used up (slot freed)');
  assert.deepEqual(s.wmod, ['lit']);
  assert.match(D.cardText(s.gear[0], null, s), /Lit: each use first breaks 2 of the foe\u2019s guard$/);
  assert.equal(D.questList(s)[0].state, 'done');
  // v1.42.0: Lit gives no burn (the v1.42.0 test has the block break).
  s.phase = 'map'; s.at = -1; D.enter(s, 0);
  s.fight.hp = s.fight.max = 99; s.fight.block = 0; s.fight.guard = 0; s.fight.traits = []; s.fight.dice = [{ v: 3, on: -1 }];
  D.place(s, 0, 0); assert.equal(s.fight.burn, 0);
  // Fail: the item dropped for a new card before 8 wins.
  const f = D.newRun('RSN-48213');
  winOne(f); winOne(f);
  f.gear.push({ id: 'hammer', up: false }, { id: 'spear', up: false }); f.order = D.gearOrder(f);
  f.phase = 'reward'; f.offer = [{ t: 'gear', id: 'bow' }];
  assert.ok(D.take(f, 0, gi(f, 'torch')));
  assert.equal(f.quests.kindle, 'failed');
  assert.deepEqual(D.questList(f).map((x) => x.state), ['failed']);
  assert.equal(D.questsActive(f).length, 0);
  for (let k = 0; k < 12; k++) winOne(f);
  assert.equal(f.quests.kindle, 'failed', 'it cannot start again');
  assert.deepEqual(f.wmod, []);
  const g = D.newRun('RSN-48213'); g.quests.kindle = 'failed';
  assert.equal(D.cardText(g.gear[3], null, g), 'Burn 3. Quest failed');
  // A save from before v1.39.0 (no quests, no wmod) loads and starts the quest; a broken entry is dropped.
  const o = D.newRun('RSN-48213'); delete o.quests; delete o.wmod;
  const back = D.restore(clone(o)); assert.deepEqual([back.quests, back.wmod], [{ kindle: 0 }, []]);
  const bad = D.newRun('RSN-48213'); bad.quests = { kindle: 'x', nope: 3 }; bad.wmod = ['lit', 'zz'];
  const b2 = D.restore(clone(bad)); assert.deepEqual([b2.quests, b2.wmod], [{ kindle: 0 }, ['lit']]);
  // The Fire Sword gets no Kindle Steel (even holding a Torch).
  const fs = D.newRun('RFN-48213'); fs.gear.push({ id: 'torch', up: false }); D.questCheck(fs);
  assert.equal(fs.quests.kindle, undefined);
});
test('v1.39.0 Retry fight does not count a battle twice', () => {
  const s = D.newRun('RSN-48213');
  winOne(s); winOne(s);
  s.phase = 'map'; s.at = -1; D.enter(s, 0);
  const snap = clone(s);
  s.hp = 1; s.fight.hp = s.fight.max = 99; s.fight.foe = 'rat'; s.fight.step = 0; s.fight.pBlock = 0;
  D.endTurn(s);
  assert.equal(s.phase, 'over');
  assert.ok(D.retryFight(s));
  assert.equal(s.quests.kindle, 2);
  s.fight.hp = 1; s.fight.dice = [{ v: 6, on: -1 }]; s.fight.uses = {}; D.place(s, 0, 0);
  assert.equal(s.quests.kindle, 3);
  assert.equal(snap.quests.kindle, 2);
});
test('v1.39.0 Ember Fan: the Fire Sword kit, any dice while the foe burns, 1 each through block; no +', () => {
  const s = fightAt('RFN-48213', [1, 6, 3]), c = gi(s, 'fan');
  assert.deepEqual(s.gear.map((g) => g.id), ['fire', 'shield', 'cleaver', 'fan']);
  assert.equal(D.why(s, 0, c), 'Ember Fan needs the foe burning.');
  s.fight.burn = 2; s.fight.block = 5;
  for (const d of [0, 1, 2]) assert.ok(D.place(s, d, c).ok, 'die ' + d);
  assert.equal(s.fight.hp, 96, '3 dice: 3 through the block');
  assert.equal(s.fight.block, 5, 'the block stays');
  assert.equal(D.card({ id: 'fan', up: true }).name, 'Ember Fan');
});
test('v1.39.0 Bellows Mastery: the quest gives the artifact; burn-adding attacks deal 1 more a hit', () => {
  const s = D.newRun('RFN-48213');
  for (let k = 0; k < 8; k++) winOne(s);
  assert.equal(s.quests.mastery, 'done');
  assert.equal(gi(s, 'fan'), -1);
  assert.ok(D.has(s, 'mastery'));
  const hit = (code, id, v, prep) => {
    const t = fightAt(code, [v]); t.arts = t.arts.concat(['mastery']);
    if (id !== t.gear[0].id) t.gear.push({ id, up: false });
    if (prep) prep(t);
    const h0 = t.fight.hp, b0 = t.fight.burn; D.place(t, 0, gi(t, id)); return [h0 - t.fight.hp, t.fight.burn - b0];
  };
  assert.deepEqual(hit('RFN-48213', 'fire', 4), [1, 2], 'Fire Sword: burn 2, no hit: hits for 1');
  assert.deepEqual(hit('RFN-48213', 'torch', 6), [1, 3], 'Torch: +1');
  assert.deepEqual(hit('RAS-48213', 'firearrow', 4), [6, 2], 'Fire Arrow: 2 + 3, +1');
  assert.deepEqual(hit('RSN-48213', 'sword', 4), [4, 0], 'the Sword adds no burn: no bonus');
  // Fire Coat (a spell): 1 a cast when its burn lands at the foe's hit.
  const m = fightAt('RMF-48213', [1], 'rat', 0); m.arts = ['mastery']; m.hp = m.maxHp = 99;
  m.fight.mana = 10;
  assert.ok(D.cast(m, gi(m, 'flame')).ok);
  const ev = D.endTurn(m);
  assert.ok(ev.some((e) => e.k === 'dmg' && e.mastery && e.n === 1), 'Fire Coat: 1');
});
test('v1.39.0 Pips from gold: 1 a 20 gold left, round down, after the level; Zen and the practice fight none', () => {
  const base = { fights: 2, elites: 0, bosses: 0, level: 0, over: { won: false } };
  assert.deepEqual([0, 19, 20, 47].map((g) => M.pips(Object.assign({}, base, { gold: g }))), [1, 1, 2, 3]);
  assert.deepEqual([0, 19, 20, 47].map((g) => M.goldPips({ gold: g, level: 3, fights: 1 })), [0, 0, 1, 2]);   // v1.65.1: a battle fought
  assert.equal(M.pips(Object.assign({}, base, { gold: 47, level: 5 })), 3 + 2, 'not times the level: 2 x 1.5 = 3, + 2');
  assert.equal(M.pips(Object.assign({}, base, { gold: 99, level: D.ZEN })), 0);
  assert.equal(M.goldPips({ gold: 99, tut: true, level: 0 }), 0);
});
test('v1.39.0 bot: plays the quests (meta.swap never swaps an open quest item)', () => {
  let done = 0;
  for (let i = 0; i < 10; i++) {
    const r = bot('RSN-' + String(i).padStart(5, '0'), { own: [], thr: null, swap: true });
    if (r.s.quests.kindle === 'done') done++;
    assert.ok(!r.drops.torch, 'the Torch is kept while its quest is open');
  }
  assert.ok(done >= 3, 'Kindle Steel done in ' + done + ' of 10');
});

// ---- v1.42.0: Kindle Steel's Lit breaks 2 of the foe's block a weapon use (no burn) ----
// A Lit weapon (wcode) in a fight: the foe has this guard and block, the dice v.
function lit42(wcode, dice, block, arts) {
  const s = fightAt(wcode, dice);
  s.wmod = ['lit']; s.arts = arts || [];
  s.fight.guard = block; s.fight.block = block;
  return s;
}
test('v1.42.0 Lit: each weapon use first breaks 2 of the foe\u2019s guard, then hits; no burn', () => {
  assert.equal(D.LIT_BREAK, 2); assert.equal(D.WMODS.lit.brk, 2); assert.equal(D.WMODS.lit.burn, undefined);
  assert.match(D.quest('kindle').goal, /^Earn 9 XP holding the Torch: your weapon is Lit \(each use first breaks 2 of the foe\u2019s guard\)/);
  assert.match(D.quest('kindle').done, /Each use first breaks 2 of the foe\u2019s guard\.$/);
  // Guard 3, a Sword 4: 2 broken, then 4 into 1 block: 3 damage (no Lit: 1).
  let s = lit42('RSN-48213', [4], 3);
  const ev = D.place(s, 0, 0).ev;
  assert.deepEqual(ev.filter((e) => e.k === 'lit'), [{ k: 'lit', n: 2, left: 1 }]);
  assert.equal(s.fight.hp, 96); assert.equal(s.fight.block, 0); assert.equal(s.fight.burn, 0, 'no burn');
  const n = lit42('RSN-48213', [4], 3); n.wmod = []; D.place(n, 0, 0); assert.equal(n.fight.hp, 98, 'no Lit: 1');
  // Block 1: only 1 to break; no block: no event, the same damage as without Lit.
  s = lit42('RSN-48213', [4], 1); assert.equal(D.place(s, 0, 0).ev.find((e) => e.k === 'lit').n, 1); assert.equal(s.fight.hp, 95);
  s = lit42('RSN-48213', [4], 0); assert.ok(!D.place(s, 0, 0).ev.some((e) => e.k === 'lit')); assert.equal(s.fight.hp, 95, 'a 0-guard foe: no more damage');
  // Per use, not per hit: Dual Swords (two hits) break 2 once. Guard 5, a 3: 2 more damage than without Lit, not 4.
  const d = lit42('RDN-48213', [3], 5), d0 = lit42('RDN-48213', [3], 5); d0.wmod = [];
  const dev = D.place(d, 0, 0).ev; D.place(d0, 0, 0);
  assert.equal(dev.filter((e) => e.k === 'lit').length, 1);
  assert.equal((99 - d.fight.hp) - (99 - d0.fight.hp), 2, 'Dual Swords: 2 more, not 4');
  // A Guard move's block counts too (this turn's block), still 2 at most a use; the 2nd use breaks 2 more.
  s = lit42('RSN-48213', [1, 1], 0); s.fight.block = 8;
  let e1 = D.place(s, 0, 0).ev.find((e) => e.k === 'lit'); assert.deepEqual([e1.n, e1.left], [2, 6]); const b1 = s.fight.block;
  s.fight.uses = {}; e1 = D.place(s, 1, 0).ev.find((e) => e.k === 'lit'); assert.deepEqual([e1.n, e1.left], [2, b1 - 2]);
  // Only the weapon: another attack card breaks nothing.
  s = lit42('RSN-48213', [6], 4); s.gear.push({ id: 'hammer', up: false });
  assert.ok(!D.place(s, 0, gi(s, 'hammer')).ev.some((e) => e.k === 'lit'));
  // Nothing carries over: the guard comes back whole next turn.
  s = lit42('RSN-48213', [4], 3); s.fight.foe = 'rat'; s.fight.step = 0; s.hp = s.maxHp = 99;
  D.place(s, 0, 0); D.endTurn(s); assert.equal(s.fight.guard, 3); assert.equal(s.fight.block, 3);
  // With Oak Wedge (guard 1 less): a guard 3 foe has 2, and Lit breaks both: a 1 deals its 1 (no wedge: 1 block stays).
  const ft0 = D.foeTraits;
  D.foeTraits = () => ({ guard: 3, traits: [] });
  try {
    for (const [arts, left, dmg] of [[['wedge'], 0, 1], [[], 1, 0]]) {
      const t = plain(D.newRun('RSN-48213')); t.arts = arts; t.wmod = ['lit'];
      D.enter(t, 0); t.fight.hp = t.fight.max = 99; t.fight.dice = [{ v: 1, on: -1 }];
      const e = D.place(t, 0, 0).ev.find((x) => x.k === 'lit');
      assert.deepEqual([e.n, e.left, 99 - t.fight.hp], [2, left, dmg], arts.join() || 'no wedge');
    }
  } finally { D.foeTraits = ft0; }
});

// ---- v1.41.0: 8 artifacts (status charms, Oak Wedge, Trait Breaker, Sly Die, Snail Shell) and Bitter Crown ----
const A41 = ['steady', 'coal', 'bell', 'knot', 'wedge', 'breaker', 'sly', 'shell'];
// A rules 3 fight on floor fl (foe at step), these artifacts, threats thr (s.thr), elite or not.
function fight41(arts, foe, step, opt) {
  opt = opt || {};
  const s = plain(D.newRun(opt.code || 'RSN-48213'));
  s.arts = arts.slice(); if (opt.thr) s.thr = opt.thr;
  s.floor = opt.floor || 1; s.at = FOES_BOSS(foe) ? bossOf(s) : 1;
  D.startFight(s, foe, step || 0, !!opt.elite, false);
  const f = s.fight;
  s.hp = s.maxHp = 80; f.add = 0; f.hp = f.max = 99; f.guard = 0; f.block = 0; f.traits = opt.traits || []; f.off = opt.off;
  f.dice = (opt.dice || [1]).map((v) => ({ v, on: -1 }));
  return s;
}
function FOES_BOSS(id) { return !!D.FOES[id].boss; }
const evOf = (ev, k) => ev.filter((e) => e.k === k);

test('v1.41.0 artifacts: names, texts, every rules 3 draw (the Mage: no Snail Shell), none in rules 1-2 draws', () => {
  const names = A41.map((id) => D.ARTS[id].name);
  assert.deepEqual(names, ['Steady Charm', 'Warm Coal', 'Clang Bell', 'Catch Knot', 'Oak Wedge', 'Trait Breaker', 'Sly Die', 'Snail Shell']);
  for (const id of A41) {
    assert.ok(D.ART_IDS3.includes(id) && D.AART_IDS3.includes(id) && D.GART_IDS3.includes(id), id);
    assert.equal(D.MART_IDS3.includes(id), id !== 'shell', 'Mage ' + id);
    assert.ok(!D.ART_IDS.includes(id) && !D.MART_IDS.includes(id), 'rules 1-2: ' + id);
  }
  assert.equal(D.ART_IDS3.length, 24); assert.equal(new Set(D.ART_IDS3).size, 24);   // v1.59.0 + Restless Die
  assert.deepEqual(D.WARDS, { weak: 'steady', clumsy: 'steady', freeze: 'coal', mute: 'bell', hex: 'bell' });
  assert.match(D.ARTS.shell.text, /Up to 3 block/); assert.match(D.ARTS.wedge.text, /1 less/);
  // A rules 3 code draws them in rewards.
  const seen = new Set();
  for (let i = 0; i < 300; i++) { const s = at('RSN-' + String(i).padStart(5, '0'), 1, 'boss'); D._offer(s, 'boss').forEach((o) => { if (o.t === 'art') seen.add(o.id); }); }
  for (const id of A41) assert.ok(seen.has(id), 'drawn: ' + id);
});

test('v1.41.0 Steady Charm: no Weak or Clumsy from foe moves or Hex Touch; a blocked event', () => {
  let s = fight41(['steady'], 'rat', 2);   // Bite 5 + Weak 2
  let ev = D.endTurn(s);
  assert.equal(s.fight.weak, 0);
  assert.deepEqual(evOf(ev, 'blocked')[0], { k: 'blocked', s: 'weak', by: 'steady' });
  s = fight41(['steady'], 'slime', 0);   // Slap 3 + Clumsy 2
  D.endTurn(s); assert.equal(s.fight.clumsy, 0);
  s = fight41([], 'slime', 0); D.endTurn(s); assert.equal(s.fight.clumsy, 2, 'without it: Clumsy 2');
  // Hex Touch (trait): its Weak 1 is Weak.
  s = fight41(['steady'], 'rat', 1, { traits: ['hextouch'] });
  ev = D.endTurn(s);
  assert.equal(s.fight.weak, 0); assert.equal(evOf(ev, 'blocked')[0].trait, 'hextouch'); assert.equal(evOf(ev, 'trait').length, 0);
  // Freeze still lands (Warm Coal's job).
  s = fight41(['steady'], 'ghost', 1); D.endTurn(s); assert.ok(s.fight.frozen >= 0 || s.fight.freeze > 0);
});

test('v1.41.0 Warm Coal: no Frozen card; Clang Bell: no Mute and no Hex', () => {
  let s = fight41(['coal'], 'ghost', 1);   // Wail 7 + Freeze
  let ev = D.endTurn(s);
  assert.equal(s.fight.frozen, -1); assert.equal(s.fight.freeze, 0); assert.equal(evOf(ev, 'blocked')[0].by, 'coal');
  s = fight41([], 'ghost', 1); D.endTurn(s); assert.ok(s.fight.frozen >= 0, 'without it: a card frozen');
  // Mute: an elite's first hit move (rules 3).
  s = fight41(['bell'], 'rat', 0, { elite: true });
  ev = D.endTurn(s);
  assert.equal(s.fight.mute, 0); assert.equal(evOf(ev, 'blocked')[0].s, 'mute');
  s = fight41([], 'rat', 0, { elite: true }); D.endTurn(s); assert.equal(s.fight.mute, 1, 'without it: Mute');
  // The Witch's Hex: one die less next turn.
  s = fight41(['bell'], 'witch', 0, { floor: 3 });
  const n = s.dice;
  ev = D.endTurn(s);
  assert.equal(evOf(ev, 'hex').length, 0); assert.equal(evOf(ev, 'blocked')[0].s, 'hex');
  assert.equal(s.fight.dice.filter((x) => !x.aim).length, n);
  s = fight41([], 'witch', 0, { floor: 3 }); D.endTurn(s); assert.equal(s.fight.dice.length, n - 1, 'without it: one die less');
});

test('v1.41.0 Catch Knot: the first status of each fight does nothing; a charm that stops a status keeps the knot', () => {
  let s = fight41(['knot'], 'rat', 2);   // Weak 2
  let ev = D.endTurn(s);
  assert.equal(s.fight.weak, 0); assert.equal(evOf(ev, 'blocked')[0].by, 'knot'); assert.ok(s.fight.knotUsed);
  s.fight.step = 2; D.endTurn(s);
  assert.equal(s.fight.weak, 2, 'the 2nd lands');
  // Steady Charm takes the Weak; the knot then stops the Clumsy.
  s = fight41(['steady', 'knot'], 'skeleton', 2, { floor: 2 });   // Slash 7 + Weak 2
  ev = D.endTurn(s); assert.equal(evOf(ev, 'blocked')[0].by, 'steady'); assert.ok(!s.fight.knotUsed);
  s.fight.foe = 'ghost'; s.fight.step = 1; ev = D.endTurn(s);   // Wail 7 + Freeze
  assert.equal(s.fight.frozen, -1); assert.equal(evOf(ev, 'blocked')[0].by, 'knot');
  // A new fight: a new knot.
  s = fight41(['knot'], 'rat', 2); assert.ok(!s.fight.knotUsed);
});

test('v1.41.0 Bitter Crown: a boss gets past every charm and the knot; an elite and a fight do not', () => {
  const crown = { crown: 1 };
  let s = fight41(['coal', 'knot'], 'toad', 0, { thr: crown });   // Tongue 6 + Freeze
  assert.ok(s.fight.crown);
  let ev = D.endTurn(s);
  assert.ok(s.fight.frozen >= 0); assert.equal(evOf(ev, 'blocked').length, 0); assert.ok(!s.fight.knotUsed);
  s = fight41(['steady'], 'golem', 2, { thr: crown, floor: 2 }); D.endTurn(s); assert.equal(s.fight.weak, 2, 'golem Weak 2');
  // No crown: the boss is stopped.
  s = fight41(['coal'], 'toad', 0); assert.ok(!s.fight.crown); D.endTurn(s); assert.equal(s.fight.frozen, -1);
  // An elite and a fight with the crown: still stopped.
  s = fight41(['bell'], 'rat', 0, { thr: crown, elite: true }); assert.ok(!s.fight.crown); D.endTurn(s); assert.equal(s.fight.mute, 0);
  s = fight41(['steady'], 'rat', 2, { thr: crown }); D.endTurn(s); assert.equal(s.fight.weak, 0);
  // The threat: 1 point, +10% Pips, level 5 only, in the picker list.
  const M = require('../games/dice/dice-meta.js');
  const t = M.threat('crown');
  assert.equal(t.name, 'Bitter Crown'); assert.equal(t.pts, 1); assert.equal(t.ranks, 1);
  assert.equal(D.THREAT_PTS.crown, 1);
  assert.equal(M.threats({ crown: 1 }).crown, 1); assert.equal(M.threatPts({ crown: 1 }), 1);
  const r = M.apply(D.newRun('R5SN-00001'), [], { crown: 1 }); assert.equal(r.thr.crown, 1);
  const r3 = M.apply(D.newRun('R2SN-00001'), [], { crown: 1 }); assert.equal(r3.thr, null, 'level 2: no threats (v1.89.0: threats are level 3)');
  // Tired Legs (a rule of the run) is not a foe status: Steady Charm does not stop it.
  s = plain(D.newRun('R5SN-00001')); M.apply(s, [], { weak: 1 }); s.arts = ['steady']; D.enter(s, 0); assert.equal(s.fight.weak, 1);
});

test('v1.41.0 Oak Wedge: each foe has 1 less guard (0 at least), every turn', () => {
  let more = 0;
  for (let i = 0; i < 80; i++) {
    const code = 'R5SN-' + String(i).padStart(5, '0'), a = plain(D.newRun(code)), b = plain(D.newRun(code));
    b.arts = ['wedge'];
    for (const s of [a, b]) { s.floor = 3; s.at = bossOf(s); D.startFight(s, 'king', 0, false, false); }
    assert.equal(b.fight.guard, Math.max(0, a.fight.guard - 1), code);
    if (a.fight.guard > 0) more++;
  }
  assert.ok(more > 40);
  const s = fight41(['wedge'], 'slime', 0); s.fight.guard = 1; D.endTurn(s); assert.equal(s.fight.block, 1, 'its guard is the cut one');
});

test('v1.41.0 Trait Breaker: the first trait of each foe does nothing (still listed); the others work', () => {
  let s = fight41(['breaker'], 'rat', 1, { traits: ['hextouch', 'greedy'], off: 'hextouch' });
  s.gold = 10;
  D.endTurn(s);
  assert.equal(s.fight.weak, 0, 'Hex Touch off'); assert.ok(s.gold < 10, 'Greedy works');
  assert.ok(!D.hasTrait(s.fight, 'hextouch')); assert.ok(D.hasTrait(s.fight, 'greedy'));
  // From the start of a fight: f.off is the first trait (a boss: its boss trait).
  let n = 0;
  for (let i = 0; i < 60; i++) {
    const t = plain(D.newRun('R5SN-' + String(i).padStart(5, '0'))); t.arts = ['breaker']; t.floor = 2; t.at = bossOf(t);
    D.startFight(t, 'golem', 0, false, false);
    assert.equal(t.fight.off, t.fight.traits[0]); assert.ok(D.TRAITS[t.fight.off].boss);
    n++;
  }
  assert.equal(n, 60);
  const t = plain(D.newRun('RSN-00001')); t.floor = 2; t.at = bossOf(t); D.startFight(t, 'golem', 0, false, false); assert.equal(t.fight.off, undefined);
});

test('v1.41.0 Sly Die: once a fight, an unused die to its top face (a d4: 4)', () => {
  const s = fight41(['sly'], 'rat', 0, { dice: [2, 5, 6] });
  assert.equal(D.cantSly(s, 2), 'That die is on its top face already.');
  assert.equal(D.cantSly(s, 0), '');
  assert.ok(D.sly(s, 0)); assert.equal(s.fight.dice[0].v, 6); assert.ok(s.fight.dice[0].sly);
  assert.match(D.cantSly(s, 1), /used this fight/); assert.ok(!D.sly(s, 1));
  D.endTurn(s); assert.match(D.cantSly(s, 0), /used this fight/, 'once a fight, not a turn');
  assert.match(D.cantSly(fight41([], 'rat', 0, { dice: [2] }), 0), /no Sly Die/);
  const u = fight41(['sly'], 'rat', 0, { dice: [2, 3] }); u.fight.dice[0].on = 0; assert.equal(D.cantSly(u, 0), 'That die is used.');
  u.fight.dice[1].stuck = 'sticky'; assert.match(D.cantSly(u, 1), /stuck/);
  // The Mage: d4.
  const m = plain(D.newRun('RMO-00002')); m.arts = ['sly']; D.enter(m, 0);
  const d = m.fight.dice.findIndex((x) => x.v < 4); D.sly(m, d); assert.equal(m.fight.dice[d].v, 4);
  // Restart turn undoes it.
  const r = plain(D.newRun('RSN-00004')); r.arts = ['sly']; D.enter(r, 0);
  const k = r.fight.dice.findIndex((x) => x.v < 6); D.sly(r, k); D.restartTurn(r); assert.ok(!r.fight.slyUsed);
});

test('v1.41.0 Snail Shell: up to 3 block left after the foe move stays for your next turn', () => {
  let s = fight41(['shell'], 'rat', 0);   // Bite 4
  s.fight.pBlock = 9;
  let ev = D.endTurn(s);
  assert.equal(s.fight.shell, 3); assert.equal(s.fight.pBlock, 3); assert.deepEqual(evOf(ev, 'shell')[0], { k: 'shell', n: 3 });
  s.fight.pBlock = 5; s.fight.step = 0; D.endTurn(s); assert.equal(s.fight.pBlock, 1, '5 - 4 = 1 kept');
  s.fight.pBlock = 0; D.endTurn(s); assert.equal(s.fight.pBlock, 0);
  s = fight41([], 'rat', 0); s.fight.pBlock = 9; D.endTurn(s); assert.equal(s.fight.pBlock, 0, 'without it: none');
  // Guardian Hold Fast: the shell adds what is past the kept block.
  const g = plain(D.newRun('RGT-00001')); g.arts = ['shell']; D.enter(g, 0);
  const f = g.fight; f.foe = 'slime'; f.step = 1; f.traits = []; f.add = 0; f.hold = true; f.holdCap = 3; f.pBlock = 8;   // Guard 4: no hit
  const gev = D.endTurn(g); assert.equal(evOf(gev, 'kept')[0].n, 3); assert.equal(g.fight.shell, 3); assert.equal(g.fight.pBlock, 6, 'Hold Fast 3 + shell 3');
  // The Mage: Aura stays anyway, no shell.
  const m = plain(D.newRun('RMO-00002')); m.arts = ['shell']; D.enter(m, 0); D.endTurn(m); assert.equal(m.fight.shell, undefined);
});

test('v1.41.0 save and load: a fight with the new artifacts and Bitter Crown keeps its state', () => {
  const s = fight41(['knot', 'sly', 'shell', 'breaker'], 'toad', 0, { thr: { crown: 1 }, traits: ['tide', 'dull'], off: 'tide' });
  s.fight.pBlock = 8; D.sly(s, 0); D.endTurn(s);
  const o = D.restore(JSON.parse(JSON.stringify(s)));
  assert.ok(o);
  assert.equal(o.fight.shell, s.fight.shell); assert.ok(o.fight.slyUsed); assert.ok(o.fight.crown); assert.equal(o.fight.off, 'tide');
  assert.deepEqual(o.arts, s.arts);
});

test('v1.41.0 bot: uses the Sly Die in most fights that have it', () => {
  const { playTurn } = require('../tools/dice-sim.js');
  let used = 0;
  for (let i = 0; i < 30; i++) {
    const s = plain(D.newRun('RSN-' + String(i).padStart(5, '0'))); s.arts = ['sly']; D.enter(s, 0);
    const f = s.fight;
    for (let t = 0; t < 30 && s.phase === 'fight'; t++) playTurn(s);
    if (f.slyUsed) used++;
  }
  assert.ok(used >= 20, 'used in ' + used + ' of 30 first fights');
});

// ---- v1.43.0: class quests (Trap: Knotted Arrow, Ward: Kept Ward, Taunt: Sore Pride) ----
// Win a battle with any class: the foe at 1 health burns out at the end of the turn.
function winAny(s) {
  if (s.phase !== 'fight') { s.phase = 'map'; s.at = -1; D.enter(s, 0); }
  s.fight.hp = 1; s.fight.burn = 1; s.fight.block = 0;
  D.endTurn(s);
  if (s.phase === 'reward') D.take(s, -1);
  s.phase = 'map'; s.at = -1; s.floor = 1; s.cleared = [[], [], []];
}
const CQ = [['RASN-48213', 'knotted', 'trap', 18], ['RMO-48213', 'kept', 'ward', 8], ['RMS-48213', 'kept', 'ward', 8], ['RGT-48213', 'pride', 'taunt', 12]];
test('v1.43.0 class quests: the kit item starts it; count, reward at N, item used up; fail on a swap; save and load', () => {
  assert.deepEqual([D.CQ_WINS.knotted, D.CQ_WINS.kept, D.CQ_WINS.pride], [18, 8, 12]);   // v1.115.2 Knotted Arrow 24 -> 18   // v1.92.0 Knotted Arrow 14 -> 24 (foe Weak 30%)
    // round 2: Knotted Arrow 10 -> 14 battles (Weak bands made it strong)
  for (const [code, id, item, n] of CQ) {
    const s = D.newRun(code);
    assert.deepEqual(s.quests, { [id]: 0 }, code);
    for (let k = 1; k < n; k++) { winAny(s); assert.equal(s.quests[id], k, code + ' ' + k); }
    assert.match(D.cardText(s.gear[gi(s, item)], null, s), new RegExp('Quest ' + (n - 1) + '/' + n + ': '));
    assert.deepEqual(D.questList(s).map((x) => [x.q.id, x.state, x.n, x.of]), [[id, 'open', n - 1, n]]);
    const back = D.restore(clone(s));
    assert.equal(back.quests[id], n - 1, 'save and load keep the count');
    winAny(s);
    assert.equal(s.quests[id], 'done', code);
    assert.equal(gi(s, item), -1, 'the item is used up (slot freed)');
    assert.deepEqual(s.wmod, [id]);
    assert.equal(D.questList(s)[0].state, 'done');
    assert.ok(D.cardText(s.gear[0], null, s).includes(D.WMODS[id].name + ': '), 'the weapon shows the mod');
    assert.deepEqual(D.restore(clone(s)).wmod, [id], 'save and load keep the reward');
    // Fail: the item dropped for a new card before N wins; it cannot start again.
    const f = D.newRun(code);
    winAny(f); winAny(f);
    while (f.gear.length < D.MAX_GEAR) f.gear.push({ id: 'herbs', up: false });
    f.order = D.gearOrder(f);
    f.phase = 'reward'; f.offer = [{ t: 'gear', id: 'fieldkit' }];
    assert.ok(D.take(f, 0, gi(f, item)), code);
    assert.equal(f.quests[id], 'failed');
    for (let k = 0; k < n; k++) winAny(f);
    assert.equal(f.quests[id], 'failed', 'it cannot start again');
    assert.deepEqual(f.wmod, []);
  }
  // Other classes never get them.
  const w = D.newRun('RSN-48213'); w.gear.push({ id: 'trap', up: false }, { id: 'taunt', up: false }); D.questCheck(w);
  assert.deepEqual(w.quests, { kindle: 0 });
  // A save with an unknown mod drops it; the new ones load.
  const b = D.newRun('RGT-48213'); b.wmod = ['pride', 'zz'];
  assert.deepEqual(D.restore(clone(b)).wmod, ['pride']);
});
test('v1.43.0 quest items have no +: Trap, Ward, Taunt never upgraded (camps, old saves)', () => {
  for (const id of ['trap', 'ward', 'taunt']) {
    assert.ok(D.CARDS[id].quest, id);
    assert.equal(D.card({ id, up: true }).name, D.CARDS[id].name, id + ': no +');
    assert.equal(D.upLv({ id, up: true }), 0);
  }
  const G = D.GATE; D.GATE = [0, 0, 0];
  try {
    for (const p of ['ASN', 'MO', 'GT']) for (let i = 0; i < 120; i++) {
      const code = 'R' + p + '-' + String(i * 37).padStart(5, '0'), m = D.floorMap(D.parseCode(code).seed, 1, 0);
      for (let k = 1; k < m.boss; k++) {
        if (m.types[k] !== 'rest') continue;
        const r = D.newRun(code); r.gold = 99; r.at = parentOf(r, k); D.enter(r, k);
        assert.ok(!r.offer.some((o) => o.t === 'up' && ['trap', 'ward', 'taunt'].includes(o.id)), code);
      }
    }
  } finally { D.GATE = G; }
  const o = D.newRun('RASN-48213'); o.gear[gi(o, 'trap')].up = true;
  assert.equal(D.restore(clone(o)).gear[gi(o, 'trap')].up, false, 'an old Trap+ loads plain');
});
test('v1.43.0 Knotted Arrow: the first bow shot each turn also gives the foe Weak 1 (cap 6); a Long Bow shot once', () => {
  const s = fightAt('RASN-48213', [3, 4]); s.wmod = ['knotted'];
  const ev = D.place(s, 0, 0).ev;
  assert.equal(s.fight.fweak, 1);
  assert.ok(ev.some((e) => e.k === 'trap' && e.knotted && e.add === 1));
  assert.equal(s.fight.hp, 98, 'the hit lands first, before the Weak (v1.132.0: 3 -2)');
  D.place(s, 1, 0);
  assert.equal(s.fight.fweak, 1, 'the 2nd shot this turn: no more');
  s.fight.turn++; s.fight.uses = {}; s.fight.dice = [{ v: 2, on: -1 }];
  D.place(s, 0, 0); assert.equal(s.fight.fweak, 2, 'next turn: again');
  s.fight.turn++; s.fight.uses = {}; s.fight.fweak = 6; s.fight.dice = [{ v: 2, on: -1 }];
  D.place(s, 0, 0); assert.equal(s.fight.fweak, D.WEAK_MAX, 'cap 6');
  const n = fightAt('RASN-48213', [3]); D.place(n, 0, 0); assert.equal(n.fight.fweak, 0, 'no mod: no Weak');
  const l = fightAt('RALN-48213', [3, 4, 5]); l.wmod = ['knotted'];
  for (const d of [0, 1, 2]) D.place(l, d, 0);
  assert.equal(l.fight.fweak, 1, 'a Long Bow shot of 3 dice: Weak 1');
  const p = fightAt('RASN-48213', [3]); p.wmod = ['knotted'];
  assert.match(D.preview(p, 0, 0), /foe Dazed \+1/);
});
test('v1.43.0 Kept Ward: each fight starts with Aura 4, with Aura Start, under the cap (Still Mind 18)', () => {
  const s = plain(D.newRun('RMO-48213')); s.wmod = ['kept']; D.enter(s, 0);
  assert.equal(s.fight.aura, D.KEPT_AURA);
  const t = M.apply(plain(D.newRun('RMO-48213')), ['m-as', 'm-as2']); t.wmod = ['kept']; D.enter(t, 0);
  assert.equal(t.fight.aura, 7, 'Aura Start 3 + 4');
  const was = D.WMODS.kept.aura;
  try {
    D.WMODS.kept.aura = 30;
    const c = plain(D.newRun('RMO-48213')); c.wmod = ['kept']; D.enter(c, 0); assert.equal(c.fight.aura, 12, 'cap 12');
    const m = plain(D.newRun('RMO-48213')); m.wmod = ['kept']; m.arts = ['calm']; D.enter(m, 0); assert.equal(m.fight.aura, 18, 'Still Mind 18');
  } finally { D.WMODS.kept.aura = was; }
  const n = plain(D.newRun('RMO-48213')); D.enter(n, 0); assert.equal(n.fight.aura, 0, 'no mod: 0');
});
test('v1.43.0 Sore Pride: each fight starts with Grudge 3, under the cap; Old Scar carry adds on top', () => {
  const s = plain(D.newRun('RGT-48213')); s.wmod = ['pride']; D.enter(s, 0);
  assert.equal(s.fight.grudge, D.PRIDE_GRUDGE);
  const t = M.apply(plain(D.newRun('RGT-48213')), ['g-start']); t.wmod = ['pride']; D.enter(t, 0);
  assert.equal(t.fight.grudge, 4, 'Old Grudge 1 + 3');
  const o = plain(D.newRun('RGT-48213')); o.wmod = ['pride']; o.arts = ['heart']; o.scar = 5; D.enter(o, 0);
  assert.equal(o.fight.grudge, 8, 'Old Scar 5 + 3');
  const c = plain(D.newRun('RGT-48213')); c.wmod = ['pride']; c.arts = ['heart']; c.scar = 14; D.enter(c, 0);
  assert.equal(c.fight.grudge, D.SCAR_MAX, 'capped at 15');
  const was = D.WMODS.pride.grudge;
  try { D.WMODS.pride.grudge = 30; const m = plain(D.newRun('RGT-48213')); m.wmod = ['pride']; D.enter(m, 0); assert.equal(m.fight.grudge, 10, 'cap 10'); } finally { D.WMODS.pride.grudge = was; }
});
test('v1.43.0 bot: keeps the quest items (meta.swap) and finishes the class quests', () => {
  const done = { knotted: 0, kept: 0, pride: 0 };
  for (const [w, id, item] of [['ASN', 'knotted', 'trap'], ['MO', 'kept', 'ward'], ['GT', 'pride', 'taunt']]) {
    for (let i = 0; i < 10; i++) {
      // v1.92.0: Knotted Arrow takes 24 XP (was 14): the empty tree finishes it about 1 run in 20, so the full tree here.
      const own = id === 'knotted' ? require('../tools/dice-sim.js').TREES.full : [];
      const r = bot('R' + w + '-' + String(i).padStart(5, '0'), { own, thr: null, swap: true });
      if (r.s.quests[id] === 'done') done[id]++;
      assert.ok(!r.drops[item], item + ' kept while its quest is open');
    }
  }
  assert.ok(done.knotted >= 3 && done.kept >= 5 && done.pride >= 3, JSON.stringify(done));
});

// ---- v1.56.0 weapon paths: the base -> + step is a pick of Path A (tree branch A) or Path B (branch B) ----
const CODE144 = { sword: 'RSN', dual: 'RDN', long: 'RLN', fire: 'RFN', short: 'RASN', longbow: 'RALN', cross: 'RAXN', acid: 'RAAN',
  oak: 'RMO', firestaff: 'RMF', rune: 'RMR', storm: 'RMS', tower: 'RGT', spiked: 'RGS', mace: 'RGM', bash: 'RGB' };
// A fight with the weapon at + (up true) or ++ (2) on path k, the given dice, a big rat.
const p144 = (w, k, up, dice, foe) => {
  const s = D.newRun(CODE144[w] + '-48213');
  D.enter(s, 0);
  delete s.gear[0].dn; s.gear[0].up = up; s.gear[0].path = k;
  Object.assign(s.fight, { foe: foe || 'rat', step: 0, dice: dice.map((v) => ({ v, on: -1 })), hp: 99, max: 99, block: 0, guard: 0, traits: [] });
  return s;
};
test('v1.56.0 paths: every starting weapon has two named paths; + and ++ read the path; caps; no tree pair key', () => {
  ALL_WEAPONS().forEach((w) => {
    const P = D.PATHS[w.id];
    assert.ok(P && P.A.name && P.B.name && P.A.name !== P.B.name, w.id);
    assert.ok(!D.CARDS[w.id].up && !D.CARDS[w.id].up2, w.id + ': the old flat + is gone');
    const pair = M.NODES.filter((n) => n.tree === w.id && n.tier === 2).reduce((a, n) => a.concat(Object.keys(n.fx)), []);
    const all = M.NODES.filter((n) => n.tree === w.id).map((n) => n.id);
    ['A', 'B'].forEach((k) => {
      Object.keys(P[k].fx2).forEach((x) => assert.ok(pair.indexOf(x) < 0, w.id + ' ' + k + ' uses the tree pair key ' + x));
      for (const up of [true, 2]) {
        const c = D.card({ id: w.id, up, path: k });
        assert.equal(c.name, w.name + (up === 2 ? '++' : '+'));
        assert.ok(c.text.indexOf(P[k].name + ': ') === 0, w.id + ' ' + k + ' text names the path');
        assert.equal(c.path, k);
        // with the whole weapon tree: 3 dice a turn at most (not the wells), need inside 1-6
        const s = M.apply(D.newRun(CODE144[w.id] + '-48213'), all);
        Object.assign(s.gear[0], { up, path: k }); delete s.gear[0].dn;
        const t = D.card(s.gear[0], s);
        if (!t.well) assert.ok(t.per <= Math.max(3, D.card({ id: w.id }, s).per), w.id + ' ' + k + ' per ' + t.per);
        if (Array.isArray(t.need)) assert.ok(t.need[0] >= 1 && t.need[t.need.length - 1] <= 6, w.id);
      }
    });
  });
  // Swing Again + the Sword's Flurry tree (Quick Hands, Spin Cut: +2): 3 dice a turn, not 4.
  const s = M.apply(D.newRun('RSN-48213'), ['sword-a1', 'sword-a3']); delete s.gear[0].dn; s.gear[0].up = true; s.gear[0].path = 'A';
  assert.equal(D.card(s.gear[0], s).per, 3);
  // an old + (no path) plays the closest path: Dual Swords, Long Sword B; the rest A
  assert.equal(D.pathOf({ id: 'dual', up: true }), 'B'); assert.equal(D.pathOf({ id: 'sword', up: 2 }), 'A'); assert.equal(D.pathOf({ id: 'sword', up: false }), null);
});
test('v1.56.0 paths: the boss that makes the weapon + asks for a path (phase path); ++ keeps it; save and load', () => {
  const s = M.apply(D.newRun('RSN-48213'), ['w-start', 'w-max', 'w-art', 'w-torch', 'honed']);   // starts at base
  s.xp = D.XP_AT[s.xpN] - D.XP.boss; s.floor = 1; s.at = bossOf(s); D.startFight(s, 'toad', 0, false, false); s.fight.hp = 1; s.fight.guard = 0; s.fight.block = 0;
  s.fight.dice = [{ v: 6, on: -1 }]; D.place(s, 0, 0);
  assert.equal(s.phase, 'path'); assert.equal(s.won.wup.to, 'Sword+');
  assert.ok(!D.take(s, 0), 'no reward before the path');
  const ch = D.pathChoices(s);
  assert.deepEqual(ch.map((x) => x.name), ['Swing Again', 'Six Smash']);
  const r = D.restore(clone(s)); assert.equal(r.phase, 'path');
  assert.ok(!D.pickPath(s, 'C'));
  assert.ok(D.pickPath(s, 'B')); assert.equal(s.phase, 'reward'); assert.equal(s.gear[0].path, 'B'); assert.equal(s.won.wup.pathName, 'Six Smash');
  assert.ok(!D.pickPath(s, 'A'), 'once');
  assert.ok(D.cardText(s.gear[0], null, s).indexOf('Six Smash') === 0);
  const back = D.restore(clone(s)); assert.equal(back.gear[0].path, 'B');
  // the floor 2 boss: ++ on the same path, no pick
  assert.ok(D.take(s, 0) || D.take(s, -1));
  s.xp = D.XP_AT[s.xpN] - D.XP.boss; s.floor = 2; s.at = bossOf(s); D.startFight(s, 'toad', 0, false, false); s.fight.hp = 1; s.fight.guard = 0; s.fight.block = 0;
  s.fight.dice = [{ v: 6, on: -1 }]; D.place(s, 0, 0);
  assert.equal(s.phase, 'reward'); assert.equal(D.card(s.gear[0]).name, 'Sword++'); assert.equal(s.gear[0].path, 'B'); assert.equal(s.won.wup.pathName, 'Six Smash');
  // a bad path in a save is dropped (it plays the old path); a path phase with nothing to pick loads as the reward
  const bad = clone(s); bad.gear[0].path = 'X'; assert.equal(D.restore(bad).gear[0].path, undefined);
  const odd = clone(s); odd.phase = 'path'; odd.gear[0].up = false; assert.equal(D.restore(odd).phase, 'reward');
});
test('v1.56.0 paths: Warrior paths (numbers)', () => {
  let s = p144('sword', 'A', true, [4, 4]); D.place(s, 0, 0); D.place(s, 1, 0); assert.equal(s.fight.hp, 99 - 4 - 2, 'Swing Again: the 2nd -2 (v1.132.0)');
  s = p144('sword', 'A', 2, [4, 4]); D.place(s, 0, 0); D.place(s, 1, 0); assert.equal(s.fight.hp, 99 - 4 - 3, 'Swing Again++: the 2nd -1');
  s = p144('sword', 'B', true, [6]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 7, 'Six Smash: +1 (v1.132.0)');
  s = p144('sword', 'B', 2, [6]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 8);
  s = p144('dual', 'A', true, [1]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 3, 'Keen Pair: a 1 (v1.132.0), the 2nd hit +1');
  s = p144('dual', 'A', 2, [3]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 7, 'Keen Pair++: the 1st hit +1');
  s = p144('dual', 'B', true, [2]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 4); assert.equal(s.fight.pBlock, 1, 'Low Guard: a 1 or 2 blocks 1 (v1.132.0)');
  s = p144('dual', 'B', true, [4]); D.place(s, 0, 0); assert.equal(s.fight.pBlock, 0);
  s = p144('long', 'A', true, [1]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 9, 'Long Toss: a throw for 9 (issue #14)'); assert.ok(!s.fight.fweak, 'Long Toss: no Weak (issue #14)');
  s = p144('long', 'A', 2, [1]); D.place(s, 0, 0); assert.ok(s.fight.dodge && s.fight.hp === 99 - 10, 'Long Toss++: a throw for 10');
  s = p144('long', 'B', 2, [2]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 3); assert.equal(s.fight.pBlock, 4, 'Square Stance++');
  s = p144('fire', 'A', true, [3]); D.place(s, 0, 0); assert.equal(s.fight.burn, 1, 'Wide Flame: any die, half');
  s = p144('fire', 'A', 2, [3]); D.place(s, 0, 0); assert.equal(s.fight.burn, 2, 'Wide Flame++: round up');
  s = p144('fire', 'B', true, [4]); D.place(s, 0, 0); assert.equal(s.fight.burn, 2); assert.equal(s.fight.hp, 99 - 1, 'Singe Cut');
});
test('v1.56.0 paths: Archer paths (new ways to use dice)', () => {
  let s = p144('short', 'A', true, [6, 5]); const r = D.place(s, 0, 0);
  assert.equal(s.fight.hp, 99 - 3); assert.equal(r.ev.find((e) => e.k === 'dmg').hits, 2, 'Spill Shot: hits of 1 and 2 (it_84c2660a; was 1 and 3)');
  assert.ok(D.why(s, 1, 0), 'Spill Shot+: no 5'); assert.equal(D.needText(D.needOf(s, 0)), '1\u20134,6');
  s = p144('short', 'A', 2, [5]); const r5 = D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 3, 'Spill Shot++: takes a 5; v1.132.0 only a 6 spills'); assert.ok(!r5.ev.find((e) => e.k === 'dmg').bounce);
  s = p144('short', 'A', true, [4]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99 - 2);
  s = p144('short', 'B', true, [2, 2]); D.place(s, 0, 0); assert.equal(s.fight.dice.length, 3, 'Fresh Pull: the die back');
  D.place(s, 1, 0); assert.equal(s.fight.dice.length, 3, 'once a turn');
  s = p144('longbow', 'A', true, [6, 4]); D.place(s, 0, 0); D.place(s, 1, 0); assert.equal(s.fight.hp, 99 - 7, 'Weighted Draw: 6 -1 + half of 4');
  s = p144('longbow', 'B', true, [6, 5, 4]); [0, 1, 2].forEach((d) => D.place(s, d, 0)); assert.ok(!s.fight.held, 'a shot of 7 < 8 (it_e5eda82b: 6 -1 +1 +1)');
  s = p144('longbow', 'B', 2, [6, 5, 4]); [0, 1, 2].forEach((d) => D.place(s, d, 0)); assert.ok(s.fight.held, 'Stall Shot++: 7+');
  assert.ok(D.intent(s.fight).stun && D.intent(s.fight).held); assert.equal(D.incoming(s.fight), 0);
  const step = s.fight.step, hp = s.hp; D.endTurn(s);
  assert.equal(s.fight.step, step, 'the move waits'); assert.equal(s.hp, hp); assert.ok(!s.fight.held && s.fight.snared);
  s.fight.dice = [{ v: 6, on: -1 }, { v: 6, on: -1 }]; D.place(s, 0, 0); D.place(s, 1, 0); assert.ok(!s.fight.held, 'once a fight');
  s = p144('cross', 'A', true, [6]); D.place(s, 0, 0); assert.equal(s.fight.dice.length, 2); assert.equal(s.fight.dice[1].v, 3, 'Spare Bolt');
  s = p144('cross', 'B', true, [5, 5]); D.place(s, 0, 0); assert.equal(s.fight.bleed, 1);
  s.fight.uses = {}; D.place(s, 1, 0); assert.equal(s.fight.bleed, 1, 'Nick Bolt+: 1 at most');
  const hp2 = s.fight.hp, ev = D.endTurn(s); assert.ok(ev.some((e) => e.k === 'bled' && e.n === 1)); assert.ok(s.fight.hp <= hp2 - 1, 'Nick Bolt');
  s = p144('acid', 'A', true, [4]); D.place(s, 0, 0); assert.equal(s.fight.hp, 99); assert.equal(s.fight.corrode, 2, 'Etch Drip: even');
  s = p144('acid', 'B', true, [5]); const n0 = D.intent(s.fight).n; D.place(s, 0, 0); assert.equal(D.intent(s.fight).n, Math.max(0, n0 - D.NUMB), 'Dull Sting');
  D.endTurn(s); assert.equal(s.fight.numb, 0, 'used by the attack');
});
test('v1.56.0 paths: Mage paths (new effects)', () => {
  let s = p144('oak', 'A', true, [3, 2]); D.place(s, 0, 0); D.place(s, 1, 0);
  const m = s.fight.mana; D.endTurn(s); assert.equal(s.fight.mana, Math.min(D.manaMax(s.fight), m + 3), 'Slow Root: the 1st die again');
  s = p144('oak', 'B', true, [4, 4]); D.place(s, 0, 0); D.place(s, 1, 0); assert.equal(s.fight.chill, 2, 'Ice Sprout: twice a turn (v1.132.0)');
  s = p144('firestaff', 'A', true, [1]); D.place(s, 0, 0); assert.equal(s.fight.burn, 1, 'Low Embers');
  s = p144('firestaff', 'B', true, [1]); s.fight.aura = 4; D.endTurn(s); assert.ok(s.fight.burn >= 1, 'Scald Skin: Aura a hit took burns');
  s = p144('rune', 'A', true, [1]); s.fight.chill = 1; const h = s.fight.hp; const e1 = D.endTurn(s);
  assert.ok(e1.some((e) => e.k === 'zap' && e.name === 'Rime Bite')); assert.ok(s.fight.hp <= h - 2);
  s = p144('rune', 'B', true, [1]); s.fight.mana = 7; D.endTurn(s); assert.ok(s.fight.aura >= 0); assert.equal(s.fight.mana, 7, 'Rune Hoard keeps the mana');
  s = p144('rune', 'B', true, [1]); s.fight.mana = 7; const e2 = D.endTurn(s); assert.ok(e2.some((e) => e.k === 'aura' && e.store && e.n === 3), 'v1.132.0: 1 Aura a 2 mana');
  s = p144('storm', 'A', true, [1]); s.fight.mana = 9; const j = D.cast(s, gi(s, 'spark')); assert.ok(j.ev.some((e) => e.echo), 'Echo Jolt');
  const j2 = D.cast(s, gi(s, 'spark')); assert.ok(!j2.ev.some((e) => e.echo), 'once a turn');
  s = p144('storm', 'B', true, [1]); s.fight.mana = 9; let bh = s.fight.hp; D.cast(s, gi(s, 'spark')); assert.equal(bh - s.fight.hp, D.SPELL.spark[0] + 2, 'Blood Static: the Blood Price hits 2 (v1.132.0)');
  bh = s.fight.hp; D.cast(s, gi(s, 'spark')); assert.equal(bh - s.fight.hp, D.SPELL.spark[0], 'once a turn');
  s = p144('storm', 'B', 2, [1]); s.fight.mana = 9; bh = s.fight.hp; D.cast(s, gi(s, 'spark')); assert.equal(bh - s.fight.hp, D.SPELL.spark[0] + 3, 'Blood Static++: 3');
});
test('v1.56.0 paths: Guardian paths (new effects)', () => {
  let s = p144('tower', 'A', true, [6]); s.fight.step = 0; D.place(s, 0, 0); s.fight.pBlock = 10;
  let e = D.endTurn(s); assert.ok(e.some((x) => x.k === 'zap' && x.name === 'Wall Back'), 'Wall Back');
  s = p144('tower', 'B', true, [6]); s.fight.pBlock = 0; s.fight.grudge = 0; D.endTurn(s); assert.equal(s.fight.thorns, 1, 'Root Thorns: after the fade');
  s = p144('spiked', 'A', true, [3]); s.fight.thorns = 4; D.place(s, 0, 0); assert.equal(s.fight.thorns, 5); assert.equal(s.fight.pBlock, 0 + 1, 'Thorn Store: half of 2, round up (v1.132.0: no block, Thorns the die)');
  s = p144('spiked', 'B', true, [1]); D.place(s, 0, 0); assert.equal(s.fight.pBlock, 2, 'v1.132.0: 2 (was 3)'); assert.ok(!s.fight.thorns, 'Set Shield');
  // v1.83.1 Set Shield ++ (user pick): a 1 or 2 blocks 5, no Thorns; a 3 plays as before (v1.132.0: no block, Thorns 3).
  s = p144('spiked', 'B', 2, [2]); D.place(s, 0, 0); assert.equal(s.fight.pBlock, 5, 'Set Shield++: a 2 blocks 5'); assert.ok(!s.fight.thorns, 'no Thorns');
  s = p144('spiked', 'B', 2, [1]); D.place(s, 0, 0); assert.equal(s.fight.pBlock, 5, 'Set Shield++: a 1 blocks 5'); assert.ok(!s.fight.thorns, 'no Thorns');
  s = p144('spiked', 'B', 2, [3]); D.place(s, 0, 0); assert.equal(s.fight.pBlock, D.GTUNE.spikedBlock, 'Set Shield++: a 3 blocks as normal'); assert.equal(s.fight.thorns, 2, 'a 3: Thorns 3 -1');
  s = p144('spiked', 'B', true, [2]); D.place(s, 0, 0); assert.ok(s.fight.thorns > 0, 'Set Shield+: a 2 is not set');
  s = p144('mace', 'A', true, [4]); s.fight.grudge = 8; s.hp = 10; D.place(s, 0, 0); assert.equal(s.hp, 11, 'Spite Mend: 1 a 5 Grudge (v1.132.0)');
  s = p144('mace', 'B', true, [4]); s.fight.grudge = 8; D.place(s, 0, 0); assert.equal(s.fight.pBlock, 2, 'Grudge Guard: 1 a 3');
  s = p144('bash', 'A', true, [3]); s.fight.pBlock = 3; D.place(s, 0, 0); assert.equal(s.fight.thorns, 1, 'Spike Shove: 3 used, Thorns 1 (v1.132.0: 1 a 3)');
  s = p144('bash', 'B', true, [3, 3]); D.place(s, 0, 0); const h0 = s.fight.hp; s.fight.uses = {}; D.place(s, 1, 0); assert.ok(h0 - s.fight.hp >= 3 + 1, 'Shove Stack');
  e = null;
});
test('v1.56.0 Kept Ward carries the Rune tree Ward perks (Aura, Frost Skin Chill)', () => {
  const s = M.apply(D.newRun('RMR-48213'), M.NODES.filter((n) => n.tree === 'rune').map((n) => n.id));
  s.wmod = ['kept']; D.enter(s, 0);
  assert.equal(s.fight.aura, Math.min(D.auraMax(s), D.KEPT_AURA + D.wperk(s, 'wardAdd')));
  assert.equal(s.fight.chill, Math.min(D.chillMax(s), D.wperk(s, 'wardChill')));
  const t = D.newRun('RMR-48213'); t.wmod = ['kept']; D.enter(t, 0); assert.equal(t.fight.aura, D.KEPT_AURA); assert.equal(t.fight.chill, 0);
});
test('v1.56.0 bot: picks a path by look-ahead (both get picked), or the one it is told', () => {
  const full = M.NODES.filter((n) => n.tree !== 'pact').map((n) => n.id);
  const r = sim(40, 0, 3, 'SN', { own: full, thr: null });   // v1.47.0 (6 rows): 40 codes (A 4 of 40; 16 codes had none)
  assert.equal(r.pathN, 40); assert.ok(r.pathA > 0 && r.pathA < 40, 'both paths picked: A ' + r.pathA);
  const b = bot('R3SN-00003', { own: full, thr: null, path: 'B' });
  assert.equal(b.path, 'B'); assert.equal(b.s.gear[0].path, 'B');
});

// ---- v1.56.1 (issue #13): the Dual Swords preview shows the real hits (Triple Cut: three) and its total is what D.place deals ----
test('v1.56.1 #13 Dual Swords preview: each real hit (Triple Cut, Edge, Keen, Weak, Torch, Kindle Steel); total = damage dealt', () => {
  // A Dual Swords fight (the Warrior kit holds the Torch); o: tree (wt), path, artifacts, Lit, foe guard, statuses.
  const mk = (v, o = {}) => {
    const s = p144('dual', o.path || null, o.up || false, [v]);
    if (!o.path) delete s.gear[0].path;
    if (o.wt) s.wt = o.wt;
    s.arts = o.arts || [];
    if (o.lit) s.wmod = ['lit'];
    if (o.quest) s.quests = { kindle: 3 };
    if (o.guard) { s.fight.guard = o.guard; s.fight.block = o.guard; }
    Object.assign(s.fight, o.f || {});
    return s;
  };
  const tri = { tri: 2 };
  const SETUPS = [
    ['plain', {}], ['Triple Cut', { wt: tri }], ['Triple Cut + Edge', { wt: tri, arts: ['edge'] }],
    ['Keen Pair', { path: 'A', up: true }], ['Keen Pair++', { path: 'A', up: 2 }], ['Triple Cut + Keen + Edge', { wt: tri, path: 'A', up: true, arts: ['edge'] }],
    ['Low Guard', { path: 'B', up: true }], ['Weak', { f: { weak: 2 } }], ['Triple Cut + Weak', { wt: tri, f: { weak: 1 } }],
    ['Fury', { wt: tri, f: { fury: 2, furyOk: true } }], ['Corrode', { wt: tri, f: { corrode: 1 } }],
    ['Torch held, quest open', { wt: tri, quest: true }], ['Torch burning the foe', { wt: tri, f: { burn: 2, torchB: 2 } }],
    ['Kindle Steel, guard 0', { wt: tri, lit: true }], ['Kindle Steel, guard 2', { wt: tri, lit: true, guard: 2 }], ['Kindle Steel + Edge, guard 1', { wt: tri, lit: true, arts: ['edge'], guard: 1 }]
  ];
  assert.ok(gi(mk(1), 'torch') > 0, 'the Torch is held');
  let n = 0;
  SETUPS.forEach(([name, o]) => [1, 2, 3, 4].forEach((v) => {
    const s = mk(v, o), p = D.preview(s, 0, 0);
    if (!p) return;   // the die does not fit this card
    const r = D.place(s, 0, 0); assert.ok(r.ok, name + ' ' + v);
    const dealt = 99 - s.fight.hp, hits = r.ev.find((e) => e.parts).parts.length, m = p.match(/= (\d+)/);
    assert.ok(m, name + ' ' + v + ': ' + p);
    assert.equal(Number(m[1]), dealt, name + ' ' + v + ': ' + p);
    assert.equal(hits, o.wt && v <= 2 ? 3 : 2, name + ' ' + v + ' hits');
    assert.ok(hits === 3 ? !/\u00d72/.test(p) : !/\u00d73/.test(p), name + ' ' + v + ': ' + p);
    n++;
  }));
  assert.ok(n >= 60, n + ' checks');
  // The words for a 1 and a 2 with Triple Cut (were '1 \u00d72 = 3', '2 \u00d72 = 6', '2 \u00d72 = 7').
  assert.equal(D.preview(mk(1, { wt: tri }), 0, 0), '1 \u00d73 = 3');
  assert.equal(D.preview(mk(2, { wt: tri }), 0, 0), '2 \u00d73 = 6');
  assert.equal(D.preview(mk(2, { wt: tri, arts: ['edge'] }), 0, 0), '2 +1, 2, 2 = 7');
  assert.equal(D.preview(mk(2, { wt: tri, f: { weak: 1 } }), 0, 0), '2 \u00d73, Weak \u22121 each = 3');
  assert.equal(D.preview(mk(1, { path: 'A', up: true }), 0, 0), '1, 1 +1 = 3');   // v1.132.0 Keen Pair: a 1 (was 1 or 2)
  assert.equal(D.preview(mk(4), 0, 0), '4 \u00d72 = 8');
  assert.equal(D.preview(mk(2, { wt: tri, lit: true, guard: 2 }), 0, 0), '2 \u00d73 = 6');
  assert.equal(D.preview(mk(2, { wt: tri, f: { corrode: 1 } }), 0, 0), '(2 +1) \u00d73 = 9');
  // Quick Shot (two hits of the die +3) the same way.
  const q = fightAt('RDN-48213', [2]); q.gear.push({ id: 'quick', up: false }); q.fight.fury = 2; q.fight.furyOk = true;
  const qp = D.preview(q, 0, gi(q, 'quick')); D.place(q, 0, gi(q, 'quick'));
  assert.equal(Number(qp.match(/= (\d+)/)[1]), 99 - q.fight.hp, qp);
});

// ---- v1.58.0 the Druid (round3.md): codes, the Grove, transforms, boosts, the rest, the Owl, save and load ----
test('v1.58.0 Druid: codes RHB/RHW/RHY/RHO (rules 3, no N), the class, beasts open like weapons, kit and pools', () => {
  for (const [c, w] of [['RHB-48213', 'bear'], ['R3HW-48213', 'wolf'], ['R3HY-261204', 'wyvern'], ['RHO-00001', 'owl']]) {
    const p = D.parseCode(c);
    assert.equal(p.cls, 'druid', c); assert.equal(p.weapon, w, c); assert.equal(p.rules, 3, c); assert.equal(p.code, c.toUpperCase());
  }
  assert.equal(D.parseCode('RHBN-48213'), null, 'a Druid code has no N');
  assert.equal(D.parseCode('RHX-48213'), null, 'no such beast');
  assert.match(D.randomCode(() => 0.5, 3, 'owl', 3), /^R3HO-\d{5}$/);
  const k = D.cls('druid');
  assert.deepEqual([k.hp, k.ch, k.openCls, k.open, k.kit.join()], [22, 'H', 'guardian', 0, 'claw,twig,seed']);
  assert.deepEqual(D.BEASTS.map((b) => b.open), [-1, 0, 1, 2]);
  const s = D.newRun('RHW-48213');
  assert.deepEqual(s.gear.map((g) => g.id), ['wolf', 'claw', 'twig', 'seed']);
  assert.deepEqual(s.quests, { ripe: 0 }, 'the Seed starts Ripe Grove');
  assert.ok(D.DPOOL.every((id) => D.CARDS[id]) && D.DRARE.every((id) => D.CARDS[id]));
  assert.equal(D.DPOOL.length, 14); assert.equal(D.DRARE.length, 4);
  assert.equal(D.DART_IDS3.length, D.GART_IDS3.length);
  assert.ok(D.DART_IDS3.includes('moult') && D.DART_IDS3.includes('rainbowl') && !D.DART_IDS3.includes('edge') && !D.DART_IDS3.includes('lantern'));
  assert.equal(D.CLASS_ART.druid, 'acorn');
  assert.equal(D.cardCls('roottap'), 'druid'); assert.equal(D.cardCls('buckler'), 'warrior'); assert.equal(D.cardCls('herbs'), '');
});
test('v1.58.0 Druid Grove: up to 2 dice a turn, any face, pips add up across turns; 12 transforms at once', () => {
  const s = fightAt('RHB-48213', [6, 5, 4, 2]);
  delete s.gear[0].dn;   // the base Bear (+3 attack, +4 block)
  const f = s.fight;
  assert.equal(f.grove, 0);
  assert.ok(D.place(s, 0, 0).ok); assert.equal(f.grove, 6);
  assert.ok(D.place(s, 3, 0).ok); assert.equal(f.grove, 8);
  assert.match(D.why(s, 2, 0), /used twice/, 'the 3rd die a turn is refused');
  D.endTurn(s);
  assert.equal(s.fight.grove, 8, 'pips stay between turns');
  s.fight.dice = [{ v: 4, on: -1 }, { v: 5, on: -1 }, { v: 1, on: -1 }, { v: 2, on: -1 }];
  const r = D.place(s, 0, 0);
  assert.ok(r.ev.some((e) => e.k === 'transform'), 'at 12 it transforms at once');
  assert.equal(s.fight.grove, 0, 'the Grove empties');
  assert.equal(s.fight.forms, 1);
  // Boosts: every attack / block card, not the Grove or the Seed.
  assert.deepEqual(Object.keys(s.fight.boost).map(Number).sort(), [gi(s, 'claw'), gi(s, 'twig')]);
  // The rest: 3 turns (this one shows 3), then it opens empty.
  assert.equal(D.restLeft(s.fight), 3);
  assert.match(D.why(s, 1, 0), /rests 3 more turns/);
});
test('v1.58.0 Druid boosts: once per card, kept across turns, never stack, refreshed by the next transform', () => {
  const s = fightAt('RHB-48213', [5, 3, 6, 6]);
  delete s.gear[0].dn;
  const f = s.fight, claw = gi(s, 'claw'), twig = gi(s, 'twig');
  f.grove = 10;
  D.place(s, 3, 0);   // 10 + 6: the Bear
  assert.equal(f.boost[claw], 1);
  D.endTurn(s);   // the boost waits: Claw unused
  const g = s.fight; g.hp = 99; g.block = 0; g.weak = 0; g.fweak = 0;
  assert.equal(g.boost[claw], 1, 'kept across turns');
  g.dice = [{ v: 5, on: -1 }, { v: 3, on: -1 }, { v: 4, on: -1 }, { v: 4, on: -1 }];
  const before = g.hp; D.place(s, 0, claw);
  assert.equal(before - g.hp, 5 + 3, 'the Bear boost: the die + 3');
  assert.equal(g.boost[claw], 0, 'spent on the first use');
  D.place(s, 1, twig);
  assert.equal(g.pBlock, 3 + 4, 'block card: the die + 4');
  // Next transform: Claw and Twig get a boost again; a card with an unused one keeps just one.
  g.boost[twig] = 1;
  g.restTo = 0; g.grove = 12; D.addGrove(s, g, 1, []);
  assert.equal(g.forms, 2);
  assert.equal(g.boost[claw], 1); assert.equal(g.boost[twig], 1, 'no stacking');
});
test('v1.58.0 Druid rest: shut 3 turns after a transform (Root Memory: 2), then open empty; the Wolf, the Wyvern, the Owl', () => {
  const s = fightAt('RHW-48213', [6, 6, 1, 1]);
  delete s.gear[0].dn;
  const f = s.fight; f.foe = 'slime'; f.add = 0; f.grove = 0;
  D.place(s, 0, 0); D.place(s, 1, 0);   // 12: the Wolf on turn 1
  const t0 = f.turn;
  for (let k = 1; k <= 3; k++) { D.endTurn(s); s.hp = s.maxHp; s.fight.hp = 99; assert.ok(D.resting(s.fight), 'turn ' + (t0 + k) + ': resting'); }
  D.endTurn(s); s.fight.hp = 99;
  assert.ok(D.groveOpen(s.fight), 'turn ' + (t0 + 4) + ': open');
  assert.equal(s.fight.grove, 0, 'opens empty');
  // Wolf boost: an attack card hits twice.
  const w = fightAt('RHW-48213', [5, 6, 6, 1]); delete w.gear[0].dn;
  w.fight.grove = 6; D.place(w, 1, 0); D.place(w, 2, 0);   // the Wolf
  const h0 = w.fight.hp; D.place(w, 0, gi(w, 'claw'));
  assert.equal(h0 - w.fight.hp, 10, 'Wolf: Claw 5 hits twice');
  // Root Memory: rests 2.
  const r = fightAt('RHW-48213', [6, 6]); r.tree = { rest1: 1 };
  D.place(r, 0, 0); D.place(r, 1, 0);
  assert.equal(D.groveRest(r), 2); assert.equal(D.restLeft(r.fight), 2);
  // Wyvern (base): a block card makes the next foe hit deal half; an attack burns 2.
  const y = fightAt('RHY-48213', [6, 6, 2, 5]); delete y.gear[0].dn;
  D.place(y, 0, 0); D.place(y, 1, 0);
  D.place(y, 2, gi(y, 'twig')); assert.equal(y.fight.halfE, true);
  D.place(y, 3, gi(y, 'claw')); assert.equal(y.fight.burn, 2);
  // Owl: the rest of the fight, 1 more die, every card 1 more die a turn, the Grove shut.
  const o = fightAt('RHO-48213', [6, 6, 3, 3]); delete o.gear[0].dn;
  D.place(o, 0, 0); D.place(o, 1, 0);
  assert.equal(o.fight.owl, true);
  assert.match(D.why(o, 2, 0), /Owl/);
  assert.equal(D.card(o.gear[gi(o, 'twig')], o).per, 2);
  D.endTurn(o);
  assert.equal(o.fight.dice.length, 5, 'the Owl rolls 1 more die');
  assert.equal(o.fight.boost && Object.keys(o.fight.boost).length, 0, 'no boosts for the Owl');
  // v1.65.0: the transform makes the cards used this turn fresh and clears your statuses.
  const q = fightAt('RHO-48213', [3, 6, 6, 3]); delete q.gear[0].dn;
  Object.assign(q.fight, { weak: 2, clumsy: 2, freeze: 1, mute: 1, hex: 1 });
  const tw = gi(q, 'twig'); D.place(q, 0, tw); assert.equal(q.fight.uses[tw], 1);
  D.place(q, 1, 0); D.place(q, 2, 0);
  assert.equal(q.fight.owl, true);
  assert.ok(!q.fight.uses[tw], 'Twig Fence is fresh again');
  assert.deepEqual([q.fight.weak, q.fight.clumsy, q.fight.freeze, q.fight.mute, q.fight.hex], [0, 0, 0, 0, 0]);
});
test('v1.58.0 Druid: Seed (+4, not turn 1), on-transform paths, Ripe Grove, Feral Oath, save and load mid-rest', () => {
  const s = fightAt('RHB-48213', [3, 3, 3, 3]);
  assert.match(D.why(s, 0, gi(s, 'seed')), /turn 2/);
  D.endTurn(s); s.fight.hp = 99;
  s.fight.dice = [{ v: 2, on: -1 }, { v: 2, on: -1 }];
  D.place(s, 0, gi(s, 'seed'));
  assert.equal(s.fight.grove, 4);
  // Mauler (Bear Path B): Corrode 3 on a transform.
  const m = fightAt('RHB-48213', [6, 6]); m.gear[0] = { id: 'bear', up: true, path: 'B' };
  D.place(m, 0, 0); D.place(m, 1, 0);
  assert.equal(m.fight.corrode, 3);
  // Fur Wall (A): block 1 for each die put in the Grove (counts dice, not pips).
  const fw = fightAt('RHB-48213', [6, 6]); fw.gear[0] = { id: 'bear', up: true, path: 'A' }; fw.fight.grove = 0; fw.fight.gdice = 3;
  D.place(fw, 0, 0); D.place(fw, 1, 0);
  assert.equal(fw.fight.pBlock, 5);
  // Ripe Grove: once a fight a Grove die counts double.
  const rp = fightAt('RHB-48213', [5, 5]); rp.wmod = ['ripe'];
  D.place(rp, 0, 0); assert.equal(rp.fight.grove, 10); D.place(rp, 1, 0); assert.equal(rp.fight.forms, 1);
  // Feral Oath: needs 16; each transform heals 3.
  const fo = fightAt('RHB-48213', [6, 6]); fo.pact = { grove: 4, formHeal: 3 }; fo.hp = 10;
  D.place(fo, 0, 0); D.place(fo, 1, 0); assert.equal(fo.fight.grove, 12); assert.equal(fo.fight.forms, 0);
  fo.fight.grove = 15; fo.fight.uses = {}; fo.fight.dice.push({ v: 1, on: -1 }); D.place(fo, 2, 0);
  assert.equal(fo.fight.forms, 1); assert.equal(fo.hp, 13);
  // Save and load mid-rest: the state is plain data.
  const sv = D.restore(JSON.parse(JSON.stringify(m)));
  assert.equal(D.restLeft(sv.fight), D.restLeft(m.fight)); assert.deepEqual(sv.fight.boost, m.fight.boost);
});

// ---- v1.62.0: notches (one lasting mod on one card) and twisted notches (2 upsides, 1 downside) ----
// A rules 3 fight (plain weapon, no guard or traits), these dice, notch n on card c (default the weapon).
function notchAt(code, dice, n, c) {
  const s = fightAt(code, dice);
  s.hp = s.maxHp = 50; s.fight.add = 0;
  if (n) s.gear[c == null ? 0 : c].n = n;
  return s;
}
const dmgOf = (ev) => ev.filter((e) => e.k === 'dmg').reduce((a, e) => a + e.n, 0);
test('v1.62.0 notches: data, names, texts, ids append only, the card line and long-press text', () => {
  assert.deepEqual(D.NOTCH_IDS, ['deep', 'wide', 'twice', 'padded', 'spark', 'ember', 'lift', 'again']);
  assert.deepEqual(D.TWIST_IDS, ['hot', 'glass', 'echo', 'grip', 'thirsty']);
  assert.deepEqual(D.NOTCH_IDS.concat(D.TWIST_IDS).map((k) => D.NOTCHES[k].name),
    ['Deep', 'Wide', 'Twice', 'Padded', 'Spark', 'Ember', 'Lift', 'Again', 'Fever Edge', 'Glass Bite', 'Odd Twin', 'Lead Hilt', 'Blood Sip']);
  assert.ok(D.TWIST_IDS.every((k) => D.NOTCHES[k].tw) && D.NOTCH_IDS.every((k) => !D.NOTCHES[k].tw));
  assert.deepEqual([D.NOTCH_MAX, D.NOTCH_GOLD, D.NOTCH_PER], [3, 25, 3]);
  const s = notchAt('RSN-48213', [3], 'deep');
  assert.equal(D.cardText(s.gear[0], null, s), 'Deal X damage. Notch Deep: +1 to its first hit, block, mana or heal each use');
  s.gear[0].n = 'glass';
  assert.match(D.cardText(s.gear[0], null, s), /\. Twisted notch Glass Bite: deals double, through guard\. Breaks after 3 uses a fight$/);
  assert.equal(D.card(s.gear[0], s).notch, 'glass');
  assert.equal(D.card({ id: 'sword' }).notch, null);
});
test('v1.62.0 notches: what fits where (quest items, the weapon, attack or not, ranges, the well)', () => {
  const s = D.newRun('RSN-48213'); delete s.gear[0].dn;
  const why = (c, id) => D.notchWhy(s, c, id);
  // Sword (any die), Shield (1-3), Cleaver (2-6, util), Torch (quest item).
  assert.equal(why(3, 'deep'), 'Torch is a quest item: no notch.');
  assert.equal(why(0, 'deep'), ''); assert.equal(why(2, 'deep'), 'Deep does nothing on Cleaver.');
  assert.equal(why(0, 'wide'), 'Wide does nothing on Sword.'); assert.equal(why(1, 'wide'), ''); assert.equal(why(2, 'wide'), '');
  assert.equal(why(0, 'twice'), 'Twice does not go on your starting weapon.'); assert.equal(why(1, 'twice'), '');
  assert.equal(why(0, 'padded'), ''); assert.equal(why(1, 'padded'), 'Padded goes on attack cards.');
  assert.equal(why(0, 'spark'), 'Spark goes on defense and utility cards.'); assert.equal(why(1, 'spark'), ''); assert.equal(why(2, 'spark'), '');
  assert.equal(why(0, 'ember'), ''); assert.equal(why(1, 'lift'), ''); assert.equal(why(2, 'lift'), 'Lift does nothing on Cleaver.');
  assert.equal(why(0, 'again'), 'Again does not go on your starting weapon.'); assert.equal(why(1, 'again'), '');
  for (const t of D.TWIST_IDS) { assert.equal(why(0, t), '', t); assert.equal(why(1, t), D.NOTCHES[t].name + ' goes on attack cards.'); }
  // One a card.
  s.gear[1].n = 'deep'; assert.equal(why(1, 'wide'), 'Shield has a notch already (Deep).');
  // Odd Twin needs odd dice; Fire Sword (even) does not take it. Twice: not a once-a-fight card.
  const f = D.newRun('RFN-48213'); assert.equal(D.notchWhy(f, 0, 'echo'), 'Odd Twin does nothing on Fire Sword-.');
  f.gear.push({ id: 'bomb', up: false }); assert.equal(D.notchWhy(f, 4, 'twice'), 'Twice does nothing on Bomb.');
  // Mage: the well takes Deep, not Ember / Spark / Lift / Again; Ward is a quest item; Arc (attack spell) takes Padded and twisted, not Odd Twin.
  const m = D.newRun('RMO-48213'), arc = gi(m, 'arc');
  assert.equal(D.notchWhy(m, 0, 'deep'), '');
  for (const id of ['ember', 'lift', 'again']) assert.ok(D.notchWhy(m, 0, id), id);
  assert.equal(D.notchWhy(m, 0, 'spark'), 'Spark goes on defense and utility cards.');
  assert.equal(D.notchWhy(m, gi(m, 'ward'), 'deep'), 'Ward is a quest item: no notch.');
  assert.equal(D.notchWhy(m, arc, 'padded'), ''); assert.equal(D.notchWhy(m, arc, 'hot'), ''); assert.equal(D.notchWhy(m, arc, 'echo'), 'Odd Twin does nothing on Arc.');
  // Wide on a d4 card that takes 1-4 already does nothing for the Mage; Long Bow (many dice) takes no twisted notch.
  m.gear.push({ id: 'fieldkit', up: false }); assert.equal(D.notchWhy(m, m.gear.length - 1, 'wide'), 'Wide does nothing on Field Kit.');
  const lb = D.newRun('RALN-48213'); assert.equal(D.notchWhy(lb, 0, 'hot'), 'Fever Edge goes on attack cards.');
});
test('v1.62.0 plain notches: Deep, Wide, Twice, Padded, Spark, Ember, Lift, Again', () => {
  // Deep: the first hit +1 (Dual Swords: the first of two), the first block +1, the well's mana +1 a die, Herbs-like heals.
  let s = notchAt('RSN-48213', [3], 'deep'); assert.equal(dmgOf(D.place(s, 0, 0).ev), 4);
  s = notchAt('RDN-48213', [3], 'deep'); assert.equal(dmgOf(D.place(s, 0, 0).ev), 7);
  s = notchAt('RSN-48213', [2], 'deep', 1); D.place(s, 0, 1); assert.equal(s.fight.pBlock, 3);
  s = notchAt('RMO-48213', [3, 2], 'deep'); D.place(s, 0, 0); D.place(s, 1, 0); assert.equal(s.fight.mana, (3 + 1 + 1) + (2 + 1 + 1));
  // Deep and the Dull trait cancel out on a 1.
  s = notchAt('RSN-48213', [1], 'deep'); s.fight.traits = ['dull']; assert.equal(dmgOf(D.place(s, 0, 0).ev), 1);
  // Wide: Shield 1-3 -> 1-4 (a 4 fits), Buckler 4-6 -> 3-6, Shield+ (1-4) -> 1-5; never past 1-6.
  s = notchAt('RSN-48213', [4], 'wide', 1); assert.deepEqual(D.needOf(s, 1), [1, 4]); assert.equal(D.why(s, 0, 1), '');
  s.gear.push({ id: 'buckler', up: false, n: 'wide' }); assert.deepEqual(D.needOf(s, 4), [3, 6]);
  s.gear[1].up = true; assert.deepEqual(D.needOf(s, 1), [1, 5]);
  assert.equal(D.why(notchAt('RSN-48213', [4], null), 0, 1), 'Shield takes a 1\u20133.');
  // Twice: a 2nd die a turn.
  s = notchAt('RSN-48213', [2, 3], 'twice', 1); D.place(s, 0, 1); assert.equal(D.why(s, 1, 1), ''); D.place(s, 1, 1); assert.equal(s.fight.pBlock, 5);
  // Padded: an attack card also blocks 1 (the Mage: Aura 1, not halved).
  s = notchAt('RSN-48213', [3], 'padded'); D.place(s, 0, 0); assert.deepEqual([99 - s.fight.hp, s.fight.pBlock], [3, 1]);
  const m = notchAt('RMO-48213', [3]); m.fight.mana = 10; const arc = gi(m, 'arc'); m.gear[arc].n = 'padded'; D.cast(m, arc); assert.equal(m.fight.aura, 1);
  // Spark: a defense card also hits 1 (Weak and Corrode count, as any hit).
  s = notchAt('RSN-48213', [2], 'spark', 1); D.place(s, 0, 1); assert.deepEqual([99 - s.fight.hp, s.fight.pBlock], [1, 2]);
  s = notchAt('RSN-48213', [2], 'spark', 1); s.fight.corrode = 2; D.place(s, 0, 1); assert.equal(99 - s.fight.hp, 3);
  // Ember: burn 1 a use (the cap holds).
  s = notchAt('RSN-48213', [3], 'ember'); D.place(s, 0, 0); assert.equal(s.fight.burn, 1);
  s = notchAt('RSN-48213', [3], 'ember'); s.fight.burn = D.FIRE_MAX; D.place(s, 0, 0); assert.equal(s.fight.burn, D.FIRE_MAX);
  // Lift (v1.161.0): a 1, 2 or 3 counts as 4 (was 1 or 2 as 3); the Dull trait does not cut a lifted 1.
  for (const [v, b] of [[1, 4], [2, 4], [3, 4]]) { s = notchAt('RSN-48213', [v], 'lift', 1); D.place(s, 0, 1); assert.equal(s.fight.pBlock, b, String(v)); }
  s = notchAt('RSN-48213', [1], 'lift', 1); s.fight.traits = ['dull']; D.place(s, 0, 1); assert.equal(s.fight.pBlock, 4);
  // Again (v1.161.0): twice a fight the die comes back (its rolled number), not a 3rd time.
  s = notchAt('RSN-48213', [1, 1], 'again', 1);
  let ev = D.place(s, 0, 1).ev; assert.deepEqual(ev.filter((e) => e.k === 'again'), [{ k: 'again', n: 1 }]);
  assert.equal(s.fight.dice.length, 3); assert.equal(s.fight.dice[2].v, 1); assert.equal(s.fight.dice[2].on, -1);
  s.fight.uses = {}; ev = D.place(s, 2, 1).ev; assert.ok(ev.some((e) => e.k === 'again'), 'the 2nd time'); assert.equal(s.fight.dice.length, 4);
  s.fight.uses = {}; ev = D.place(s, 3, 1).ev; assert.ok(!ev.some((e) => e.k === 'again')); assert.equal(s.fight.dice.length, 4);
  // Previews say it.
  assert.match(D.preview(notchAt('RSN-48213', [2], 'again', 1), 0, 1), /the 2 comes back/);
});
test('v1.62.0 twisted notches: Fever Edge, Glass Bite, Odd Twin, Lead Hilt, Blood Sip (upsides and the downside)', () => {
  // Fever Edge: +2 on the first hit, one more number, 1 health a use (never the last; at 1 health it is refused).
  let s = notchAt('RSN-48213', [3], 'hot');
  let ev = D.place(s, 0, 0).ev; assert.equal(dmgOf(ev), 6); assert.equal(s.hp, 49); assert.deepEqual(ev.find((e) => e.k === 'nhurt'), { k: 'nhurt', n: 1, name: 'Fever Edge' });
  s = notchAt('RDN-48213', [5], 'hot'); assert.deepEqual(D.needOf(s, 0), [1, 5]); assert.equal(dmgOf(D.place(s, 0, 0).ev), 13);
  s = notchAt('RSN-48213', [3], 'hot'); s.hp = 1; assert.equal(D.why(s, 0, 0), 'Fever Edge: a use would take your last health.');
  assert.match(D.preview(notchAt('RSN-48213', [3], 'hot'), 0, 0), /^Deal 6, \u22121 health$/);
  // Fever Edge on the Fire Sword (burn, no hit): the +2 lands as a hit.
  s = notchAt('RFN-48213', [4], 'hot'); ev = D.place(s, 0, 0).ev; assert.equal(s.fight.burn, 2); assert.equal(dmgOf(ev), 3);
  // Glass Bite: double, through guard (the block stays); 3 uses a fight, then broken (next fight whole again).
  s = notchAt('RSN-48213', [4, 4, 4, 4], 'glass'); s.fight.block = 5;
  assert.equal(dmgOf(D.place(s, 0, 0).ev), 8); assert.equal(s.fight.block, 5);
  for (const d of [1, 2]) { s.fight.uses = {}; ev = D.place(s, d, 0).ev; }
  assert.deepEqual(ev.filter((e) => e.k === 'broke'), [{ k: 'broke', name: 'Glass Bite' }]);
  s.fight.uses = {}; assert.equal(D.why(s, 3, 0), 'Sword is broken for this fight (Glass Bite).');
  s.fight.foe = 'rat'; s.fight.step = 0; s.fight.hp = 1; s.fight.block = 0; s.fight.burn = 1; D.endTurn(s); D.take(s, -1);
  s.phase = 'map'; s.at = -1; D.enter(s, 0); assert.ok(!(s.fight.nGlass && s.fight.nGlass[0]), 'a new fight: whole');
  // Odd Twin: twice a turn (the weapon cap: 3), +1 on the first hit, odd dice only.
  s = notchAt('RSN-48213', [3, 5, 4], 'echo'); assert.equal(D.card(s.gear[0], s).per, 2);
  assert.equal(D.why(s, 2, 0), 'Sword (Odd Twin) takes odd dice only.');
  assert.equal(dmgOf(D.place(s, 0, 0).ev), 4); assert.equal(dmgOf(D.place(s, 1, 0).ev), 6); assert.equal(D.why(s, 1, 0), 'That die is used.');
  const sb = D.newRun('RASN-48213'); sb.gear[0].up = true; sb.gear[0].n = 'echo'; delete sb.gear[0].dn; assert.equal(D.card(sb.gear[0], sb).per, 3, 'Short Bow+ (3 a turn) stays 3');
  // Lead Hilt: +3, block 2, the next turn 1 fewer die.
  s = notchAt('RSN-48213', [3], 'grip'); ev = D.place(s, 0, 0).ev; assert.deepEqual([dmgOf(ev), s.fight.pBlock], [5, 2]);   // v1.161.0: +2 (was +3)
  const n0 = s.dice; s.fight.foe = 'rat'; s.fight.step = 0; D.endTurn(s); assert.equal(s.fight.dice.length, n0 - 1);
  D.endTurn(s); assert.equal(s.fight.dice.length, n0, 'one turn only');
  assert.match(D.preview(notchAt('RSN-48213', [3], 'grip'), 0, 0), /1 fewer die next turn/);
  // Blood Sip: not on odd turns; on even turns heal 1, +1.
  s = notchAt('RSN-48213', [3], 'thirsty'); s.hp = 40; assert.equal(s.fight.turn, 1); assert.equal(D.why(s, 0, 0), 'Sword (Blood Sip) works on even turns only.');
  s.fight.turn = 2; ev = D.place(s, 0, 0).ev; assert.deepEqual([dmgOf(ev), s.hp], [5, 41]);   // v1.161.0: +2
  // Spells: Fever Edge on Frost Lance (+2, 1 health a cast), Blood Sip stops a cast on odd turns.
  const m = notchAt('RMO-48213', [3]); m.fight.mana = 15; const ln = gi(m, 'lance'); m.gear[ln].n = 'hot';
  ev = D.cast(m, ln).ev; assert.equal(dmgOf(ev), 8, 'v1.132.0: Frost Lance 5, v1.161.0 Fever Edge +3'); assert.equal(m.hp, 49);
  m.gear[ln].n = 'thirsty'; m.fight.uses = {}; assert.equal(D.cantCast(m, ln), 'Frost Lance (Blood Sip) works on even turns only.');
});
test('v1.62.0 notch picks: elites (levels 0-2, rules 3), camps with the Notch Knife, 3 a run, Back, gold, save and load', () => {
  // The elite's 3rd pick: rules 3 'Notch a card'; rules 2 keeps +1 re-roll; level 3+ cuts it (2 picks).
  const el = (code) => { const s = D.newRun(code); s.floor = 1; s.at = 4; return D._offer(s, 'elite'); };
  assert.deepEqual(el('RSN-48213')[2], { t: 'notch' }); assert.deepEqual(el('RS-48213')[2], { t: 'reroll' });
  assert.equal(el('R3SN-48213').length, 2); assert.ok(!el('R3SN-48213').some((o) => o.t === 'notch'));
  assert.deepEqual(el('RGT-48213')[2], { t: 'notch' });
  // Seeded: 2 plain + 1 twisted at an elite, 2 plain (no Twice) at a camp; the same for the same room.
  const s = D.newRun('RSN-48213'); s.floor = 2; s.at = 3;
  const a = D.notchDraw(s, 'elite'); assert.deepEqual(a, D.notchDraw(s, 'elite'));
  assert.ok(D.NOTCH_IDS.includes(a[0]) && D.NOTCH_IDS.includes(a[1]) && a[0] !== a[1] && D.TWIST_IDS.includes(a[2]));
  for (let i = 0; i < 200; i++) { const t = D.newRun('RSN-' + String(i * 37).padStart(5, '0')); t.at = 2; const r = D.notchDraw(t, 'rest'); assert.equal(r.length, 2); assert.ok(!r.includes('twice')); }
  // Taking it opens the notch screen; Back returns to the picks (nothing lost); a cut leaves the room.
  const w = winAs('RSN-48213', 'elite', 30); assert.equal(w.phase, 'reward');
  const ni = w.offer.findIndex((o) => o.t === 'notch'); assert.ok(ni >= 0);
  assert.equal(D.offerText(w.offer[ni], w).name, 'Notch a card');
  assert.ok(D.take(w, ni)); assert.equal(w.phase, 'notch'); assert.equal(w.nOffer.list.length, 3); assert.equal(w.nOffer.from, 'reward');
  assert.ok(D.notchBack(w)); assert.equal(w.phase, 'reward'); assert.equal(w.offer.length, 3);
  D.take(w, ni);
  const k = w.nOffer.list.findIndex((id) => !D.notchWhy(w, 0, id)), id = w.nOffer.list[k];
  assert.ok(k >= 0);
  const saved = D.restore(clone(w)); assert.equal(saved.phase, 'notch'); assert.deepEqual(saved.nOffer, w.nOffer);
  assert.ok(D.cutNotch(w, k, 0)); assert.equal(w.gear[0].n, id); assert.equal(w.notchN, 1); assert.equal(w.phase, 'map');
  assert.equal(D.restore(clone(w)).gear[0].n, id);
  // A broken notch screen goes back to the picks; an unknown notch (or one on a quest item) is dropped on load.
  const bad = clone(saved); bad.nOffer.list = ['laser']; const rb = D.restore(bad); assert.equal(rb.phase, 'reward'); assert.equal(rb.nOffer, null);
  const odd = clone(w); odd.gear[0].n = 'laser'; odd.gear[3].n = 'deep'; const ro = D.restore(odd); assert.equal(ro.gear[0].n, undefined); assert.equal(ro.gear[3].n, undefined); assert.equal(ro.notchN, 1);
  // 3 a run: no 4th (elites go back to +1 re-roll), no 3rd pick at a camp.
  w.notchN = 3; assert.equal(D.notchLeft(w), 0); w.floor = 1; w.at = 4; assert.deepEqual(D._offer(w, 'elite')[2], { t: 'reroll' });
  // Camps: only with the Notch Knife (perk notch); 25 gold (Haggle 10% off: 23), paid on the cut, not on Back.
  const M = require('../games/dice/dice-meta.js');
  assert.equal(M.node('knife').name, 'Notch Knife'); assert.deepEqual(M.node('knife').req, ['haggle']); assert.equal(M.node('knife').tree, 'common');
  const camp = (own, gold) => { const c = M.apply(D.newRun('RSN-48213'), own); c.gold = gold; c.at = 2; c.phase = 'rest'; c.offer = D._restOffer(c); return c; };
  assert.ok(!camp([], 50).offer.some((o) => o.t === 'notch'));
  let c = camp(['purse', 'knife'], 50), ci2 = c.offer.findIndex((o) => o.t === 'notch');
  assert.deepEqual(c.offer[ci2], { t: 'notch', cost: 25 }); assert.equal(D.offerText(c.offer[ci2], c).kind, 'Notch \u00b7 25 gold');
  assert.deepEqual(camp(['purse', 'haggle', 'knife'], 50).offer.find((o) => o.t === 'notch'), { t: 'notch', cost: 23 });
  assert.equal(camp(['knife'], 10).offer.find((o) => o.t === 'notch').cost, 25);
  assert.match(D.cantTake(camp(['knife'], 10), camp(['knife'], 10).offer.findIndex((o) => o.t === 'notch')), /^Needs 25 gold/);
  D.take(c, ci2); assert.equal(c.nOffer.list.length, 2); D.notchBack(c); assert.equal(c.gold, 50); assert.equal(c.phase, 'rest');
  D.take(c, ci2); const ck = c.nOffer.list.findIndex((x) => !D.notchWhy(c, 1, x));
  if (ck >= 0) { assert.ok(D.cutNotch(c, ck, 1)); assert.equal(c.gold, 25); assert.equal(c.phase, 'map'); assert.equal(c.ach.buy, 1); }
  // Rules 2 codes: no notches anywhere.
  const r2 = M.apply(D.newRun('RS-48213'), ['knife']); r2.at = 2; assert.ok(!D._restOffer(r2).some((o) => o.t === 'notch'));
  // A dropped notched card takes its notch with it; the count stays.
  const dr = D.newRun('RSN-48213'); dr.gear[1].n = 'deep'; dr.notchN = 1; dr.gear.push({ id: 'bomb', up: false }, { id: 'net', up: false });
  dr.phase = 'reward'; dr.offer = [{ t: 'gear', id: 'hammer' }]; dr.at = 1;
  assert.ok(D.take(dr, 0, 1)); assert.ok(!dr.gear.some((g) => g.n)); assert.equal(dr.notchN, 1);
});
test('v1.62.0 the bot cuts notches: elites and Notch Knife camps, on cards they fit, 3 a run at most', () => {
  const M = require('../games/dice/dice-meta.js');
  let cut = 0, twisted = 0;
  for (let i = 0; i < 30; i++) {
    for (const w of ['SN', 'GT']) {
      const r = bot('R' + w + '-' + String(i * 53).padStart(5, '0'), { own: ['purse', 'haggle', 'knife'] });
      assert.ok((r.s.notchN || 0) <= D.NOTCH_MAX);
      r.s.gear.forEach((g, c) => { if (g.n) { cut++; if (D.NOTCHES[g.n].tw) twisted++; const t = clone(r.s); delete t.gear[c].n; assert.equal(D.notchWhy(t, c, g.n), '', g.id + ' ' + g.n); } });
    }
  }
  assert.ok(cut >= 30, 'cut ' + cut); assert.ok(twisted >= 3, 'twisted ' + twisted);
});
test('v1.62.0 notches on a path weapon: they stack on the path, 3 dice a turn at most, a notch stays through ++', () => {
  // Sword Path A (Swing Again: 2 dice a turn) + Odd Twin: 3 a turn, not 4; Sword Path B (1 a turn) + Odd Twin: 2.
  const s = D.newRun('RSN-48213'); delete s.gear[0].dn; s.gear[0].up = true; s.gear[0].path = 'A'; s.gear[0].n = 'echo';
  assert.equal(D.card(s.gear[0], s).per, 3);
  s.gear[0].up = 2; assert.equal(D.card(s.gear[0], s).per, 3, '++ keeps the cap'); assert.equal(s.gear[0].n, 'echo');
  s.gear[0].path = 'B'; s.gear[0].up = true; assert.equal(D.card(s.gear[0], s).per, 2);
  // Deep adds to a path's hit: Six Smash, a 6 deals 6 + 1 + 1 (v1.132.0 Six Smash +1).
  const t = fightAt('RSN-48213', [6]); t.gear[0].up = true; t.gear[0].path = 'B'; t.gear[0].n = 'deep';
  D.place(t, 0, 0); assert.equal(99 - t.fight.hp, 8);
  // Wide on a path's range: Tower Shield+ Path A (4-6) -> 3-6, never past 1-6.
  const g = D.newRun('RGT-48213'); delete g.gear[0].dn; g.gear[0].up = true; g.gear[0].path = 'A'; g.gear[0].n = 'wide';
  const need = D.card(g.gear[0], g).need; assert.ok(need[0] >= 1 && need[1] <= 6); assert.deepEqual(need, [3, 6]);
  // The notch survives the boss step that opens the path pick.
  const w = D.newRun('RSN-48213'); w.gear[0].n = 'padded'; assert.ok(D.wupStep(w.gear[0])); assert.ok(D.wupStep(w.gear[0])); assert.equal(w.gear[0].n, 'padded');
});

// v1.47.0 event rooms: each event's lines and what they do; the next battle's start; save and load in an event.
function evRun(id, code) {
  const s = plain(D.newRun(code || 'RSN-48213'));
  const m = D.mapOf(s), n = m.types.indexOf('event');
  s.at = n; s.path[0] = [0, n]; s.cleared[0] = [0]; s.phase = 'event'; s.ev = { id, step: '' };
  return s;
}
const evFight = (s) => { const m = D.mapOf(s), n = D.next(m, s.at).find((x) => m.types[x] === 'fight' || m.types[x] === 'elite'); return n; };
test('v1.47.0 events: the 10 events, their lines, costs and gains; the room counts as a chest or camp', () => {
  assert.deepEqual(D.eventIds(), ['bones', 'shrine', 'goblin', 'bridge', 'mush', 'climber', 'mirror', 'toll', 'forge', 'echo']);
  assert.deepEqual(D.eventIds().map((id) => D.EVENTS[id].name), ['Bone Dice Game', 'Mossy Shrine', 'Netted Goblin', 'Rope Bridge', 'Blue Toadstools', 'Fallen Climber', 'Still Pool', 'Toll Gate', 'Cold Forge', 'Shouting Cave']);
  D.eventIds().forEach((id) => { const s = evRun(id); const l = D.eventLines(s); assert.ok(l.length >= 2 && l.length <= 3, id); assert.ok(D.eventAsk(s).length > 10, id); });
  // Entering an event room from the map.
  const e = plain(D.newRun('RSN-48213')), em = D.mapOf(e), en = em.types.indexOf('event');
  assert.ok(en > 0);
  const G = D.GATE; D.GATE = [0, 0, 0];
  try { e.at = D.prev(em, en)[0]; e.path[0] = [0, e.at]; assert.ok(D.enter(e, en)); } finally { D.GATE = G; }
  assert.deepEqual([e.phase, e.ev.id], ['event', em.events[en]]);
  assert.equal(D.cantMoveGear(e), '');
  // Bone Dice Game: a roll from the room's own draws; walk on.
  let s = evRun('bones'), g0 = s.gold, out = D.eventPick(s, 0);
  assert.match(out, /^You rolled [1-6]\./);
  if (s.gold > g0) assert.equal(s.gold - g0, 15); else assert.deepEqual(s.nx, { hole: 3 });
  assert.deepEqual([s.phase, s.ev, s.other, s.rooms, s.cleared[0]], ['map', null, 1, 1, [0, s.at]]);
  assert.equal(D.score(s).rows.find((r) => r.k === 'other').pts, 20);
  s = evRun('bones'); assert.equal(D.eventPick(s, 2), 'You walk on.'); assert.equal(s.nx, undefined);
  // Netted Goblin.
  s = evRun('goblin'); D.eventPick(s, 0); assert.equal(s.keys, 1);
  s = evRun('goblin'); D.eventPick(s, 1); assert.deepEqual([s.gold, s.nx], [12, { hit: 1 }]);
  // Rope Bridge: lose 4 (shut at 4 health or less) and 1 more pick; or the next foe is Swift.
  s = evRun('bridge'); const hp = s.hp; D.eventPick(s, 0); assert.deepEqual([s.hp, s.nx], [hp - 4, { pick: 1 }]);
  s = evRun('bridge'); s.hp = 4; assert.ok(D.eventLines(s)[0].why); assert.equal(D.eventPick(s, 0), false);
  s = evRun('bridge'); D.eventPick(s, 1); assert.deepEqual(s.nx, { swift: 1 });
  // Blue Toadstools.
  s = evRun('mush'); s.hp = 10; const mx = s.maxHp; D.eventPick(s, 0); assert.deepEqual([s.maxHp, s.hp, s.nx], [mx + 4, 14, { weak: 1 }]);
  s = evRun('mush'); const hb = D.herbLeft(s); D.eventPick(s, 1); assert.equal(D.herbLeft(s), hb + 1);
  // Fallen Climber: a card you do not hold; shut with full gear.
  s = evRun('climber'); const n0 = s.gear.length; D.eventPick(s, 0); assert.equal(s.gear.length, n0 + 1); assert.deepEqual(s.nx, { pack: 2 });
  assert.equal(new Set(s.gear.map((g) => g.id)).size, s.gear.length);
  s = evRun('climber'); while (s.gear.length < D.MAX_GEAR) s.gear.push({ id: D.POOL.filter((x) => !s.gear.some((g) => g.id === x) && x !== 'herbs')[0], up: false });
  assert.match(D.eventLines(s)[0].why, /full/);
  s = evRun('climber'); const m0 = s.maxHp; D.eventPick(s, 1); assert.equal(s.maxHp, m0 + 2);
  // Mossy Shrine: swap a card (never the weapon) for a + card of its type; or pray.
  s = evRun('shrine'); assert.equal(D.eventPick(s, 0), ''); assert.equal(s.ev.step, 'swap');
  let cards = D.eventLines(s); assert.ok(cards.every((l) => l.card !== 0)); assert.equal(cards[cards.length - 1].say, 'Back');
  const c = cards[0].card, ty = D.cardTypes(s.gear[c])[0];
  assert.match(D.eventPick(s, 0), /^The moss takes your /);
  assert.equal(s.gear[c].up, true); assert.equal(D.cardTypes(s.gear[c])[0], ty);
  s = evRun('shrine'); D.eventPick(s, 0); D.eventPick(s, D.eventLines(s).length - 1); assert.deepEqual([s.phase, s.ev.step], ['event', '']);   // Back
  s = evRun('shrine'); s.hp = 10; D.eventPick(s, 1); assert.equal(s.hp, 15);
  // Still Pool: move a + from one card to another (not the weapon).
  s = evRun('mirror'); assert.ok(D.eventLines(s)[0].why, 'no + to move');
  s = evRun('mirror'); s.gear[1].up = true; assert.equal(D.eventLines(s)[0].why, '');
  D.eventPick(s, 0); assert.equal(s.ev.step, 'from'); assert.deepEqual(D.eventLines(s).filter((l) => l.card != null).map((l) => l.card), [1]);
  D.eventPick(s, 0); assert.equal(s.ev.step, 'to');
  const to = D.eventLines(s)[0].card; assert.ok(to !== 0 && to !== 1);
  D.eventPick(s, 0); assert.deepEqual([s.gear[1].up, s.gear[to].up, s.phase], [false, true, 'map']);
  // Toll Gate: gold, health, or a fight (elite hits, a key; the door does not count it).
  s = evRun('toll'); assert.ok(D.eventLines(s)[0].why); s.gold = 20; D.eventPick(s, 0); assert.equal(s.gold, 5);
  s = evRun('toll'); const th = s.hp; D.eventPick(s, 1); assert.equal(s.hp, th - 5);
  s = evRun('toll'); D.eventPick(s, 2);
  assert.deepEqual([s.phase, s.fight.key, s.fight.elite, s.fight.toll], ['fight', true, false, true]);
  assert.equal(s.fight.add, D.HIT_ADD[0] + D.ELITE_HIT);
  s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = [6, 5, 4, 3, 2, 1].find((v) => D.fits(D.needOf(s, 0), v)); D.place(s, 0, 0);
  assert.deepEqual([s.phase, s.keys, s.won.kind], ['reward', 1, 'fight']);
  assert.equal(D.wonHere(s), 1, 'the start fight only: the guard is not a door battle');
  // Cold Forge: a fifth of your health now (round down), paid on the cut; a notch (2 plain, no Twice); Back pays nothing.
  s = evRun('forge'); s.hp = 23;
  assert.deepEqual(D.eventLines(s).map((l) => l.say), ['Cut a notch', 'Walk on']); assert.match(D.eventLines(s)[0].sub, /costs 4 health/);
  assert.equal(D.eventPick(s, 0), ''); assert.equal(s.phase, 'notch'); assert.deepEqual([s.nOffer.from, s.nOffer.hp, s.nOffer.list.length], ['event', 4, 2]);
  assert.ok(!s.nOffer.list.includes('twice'));
  assert.equal(D.restore(JSON.parse(JSON.stringify(s))).phase, 'notch', 'save and load on the forge notch screen');
  assert.ok(D.notchBack(s)); assert.deepEqual([s.phase, s.ev.id, s.hp], ['event', 'forge', 23]);
  D.eventPick(s, 0);
  const fk = s.nOffer.list.findIndex((id) => !D.notchAny(s, id)), fc = s.gear.findIndex((g, i) => !D.notchWhy(s, i, s.nOffer.list[fk]));
  assert.ok(D.cutNotch(s, fk, fc));
  assert.deepEqual([s.hp, s.phase, s.ev, s.notchN, s.other, s.gear[fc].n], [19, 'map', null, 1, 1, s.nOffer === null ? s.gear[fc].n : 'x']);
  s = evRun('forge'); s.hp = 1; assert.match(D.eventLines(s)[0].why, /Too little health/);
  s = evRun('forge', 'RS-48213'); assert.match(D.eventLines(s)[0].why, /no notches/);
  s = evRun('forge'); s.notchN = D.NOTCH_MAX; assert.match(D.eventLines(s)[0].why, /3 notches/);
  // Shouting Cave: drop a card for good (+1 die, never past 6); shout.
  s = evRun('echo'); const d0 = s.dice, g1 = s.gear.length; D.eventPick(s, 0); D.eventPick(s, 0);
  assert.deepEqual([s.dice, s.gear.length, s.ach.die], [d0 + 1, g1 - 1, 1]);
  s = evRun('echo'); s.dice = 6; s.ds = [6, 6, 6, 6, 6, 6]; assert.match(D.eventLines(s)[0].why, /6 dice/);
  s = evRun('echo'); D.eventPick(s, 1); assert.deepEqual(s.nx, { fweak: 2 });
});

test('v1.47.0 events: the next battle starts with what the event left (block hole, hits, Swift, Weak, foe Weak, pack, picks); save and load', () => {
  const G = D.GATE; D.GATE = [0, 0, 0];
  try {
    const go = (nx) => { const s = evRun('bones'); s.phase = 'map'; s.ev = null; s.nx = Object.assign({}, nx); assert.ok(D.enter(s, evFight(s))); return s; };
    // Block -3: the first block gained fills it; what is left lands on the foe's first hit.
    let s = go({ hole: 3 });
    assert.deepEqual([s.fight.hole, D.holeLeft(s.fight), s.nx], [3, 3, null]);
    s.fight.pBlock = 2; assert.equal(D.holeLeft(s.fight), 1);
    // Foe hits +1, Swift, your Weak, the foe's Weak.
    const base = go({}).fight.add;
    assert.equal(go({ hit: 1 }).fight.add, base + 1);
    s = go({ swift: 1 }); assert.ok(s.phase !== 'fight' || s.fight.traits.includes('swift'));
    assert.equal(go({ weak: 1 }).fight.weak, 1);
    assert.equal(go({ fweak: 2 }).fight.fweak, 2);
    // The pack: 1 die fewer on turn 1, for 2 fights.
    const plainN = go({}).fight.dice.length;
    s = go({ pack: 2 });
    assert.deepEqual([s.fight.dice.length, s.nx], [plainN - 1, { pack: 1 }]);
    // One more pick on the next battle reward (a card you do not hold).
    s = go({ pick: 1 });
    s.fight.hp = 1; s.fight.block = 0; s.fight.guard = 0; delete s.fight.dice[0].stuck; s.fight.dice[0].v = [6, 5, 4, 3, 2, 1].find((v) => D.fits(D.needOf(s, 0), v)); D.place(s, 0, 0);
    const t = go({}); t.fight.hp = 1; t.fight.block = 0; t.fight.guard = 0; delete t.fight.dice[0].stuck; t.fight.dice[0].v = s.fight ? 1 : [6, 5, 4, 3, 2, 1].find((v) => D.fits(D.needOf(t, 0), v)); D.place(t, 0, 0);
    assert.equal(s.offer.length, t.offer.length + 1);
    assert.ok(s.offer[s.offer.length - 1].more && !s.gear.some((g) => g.id === s.offer[s.offer.length - 1].id));
    // The hole on the foe's first hit: 3 more past no block.
    const h0 = go({}), h1 = go({ hole: 3 });
    [h0, h1].forEach((x) => { x.fight.dice.forEach((d) => { d.on = 99; }); });
    const a = h0.hp, b = h1.hp, i0 = D.intent(h0.fight);
    D.endTurn(h0); D.endTurn(h1);
    if (i0.k === 'hit' && !h0.fight.dodge) assert.equal((b - h1.hp) - (a - h0.hp), 3);
    assert.equal(h1.fight ? h1.fight.hole : 0, 0, 'the hole lasts one foe move');
    // Save and load in an event (on a card step) and with s.nx waiting.
    const e = evRun('mirror'); e.gear[1].up = true; D.eventPick(e, 0);
    const back = D.restore(JSON.parse(JSON.stringify(e)));
    assert.deepEqual([back.phase, back.ev, D.eventLines(back)], [e.phase, e.ev, D.eventLines(e)]);
    const n = go({}); n.nx = { hole: 3, pack: 1 }; assert.deepEqual(D.restore(JSON.parse(JSON.stringify(n))).nx, { hole: 3, pack: 1 });
    const bad = evRun('mirror'); bad.ev = { id: 'nope', step: '' }; assert.equal(D.restore(JSON.parse(JSON.stringify(bad))), null);
  } finally { D.GATE = G; }
});

// ---- v1.65.1: start + resign paid 1 Pip (the Coin Purse's 20 start gold counted as gold left) ----
test('v1.65.1 start + resign pays 0 Pips: every class, with and without the Coin Purse', () => {
  for (const code of ['R3SN-48213', 'R3ASN-48213', 'R3MO-48213', 'R3GT-48213', 'R3HB-48213', 'R5SN-48213']) {
    for (const own of [[], ['purse', 'purse2'], ['purse', 'purse2', 'tough1']]) {
      const s = mk(code, own, null);
      assert.equal(s.gold, own.includes('purse') ? 20 : 0, code + ' start gold');
      assert.ok(D.resign(s), code);
      assert.equal(M.goldWon(s), 0, code + ' ' + own);
      assert.equal(M.pips(s), 0, code + ' ' + own);
      const st = M.blank(); assert.equal(M.earn(st, s), 0); assert.equal(st.pips, 0);
    }
  }
  // Gold from an event room before any battle pays nothing either; a lost or resigned battle counts as fought.
  const ev = mk('R3SN-48213', ['purse'], null); ev.gold += 40; D.resign(ev);
  assert.equal(M.fought(ev), false); assert.equal(M.pips(ev), 0);
  assert.equal(M.fought({ fights: 0, fight: { foe: 'rat' } }), true);
});
test('v1.65.1 gold Pips come from gold won, not the start gold', () => {
  const base = { fights: 2, elites: 0, bosses: 0, level: 3, over: { won: false } };
  assert.deepEqual([0, 19, 20, 47].map((g) => M.goldPips(Object.assign({}, base, { gold: g }))), [0, 0, 1, 2]);
  const purse = { tree: { gold: 20 } };
  assert.deepEqual([0, 20, 39, 40, 67].map((g) => M.goldPips(Object.assign({}, base, purse, { gold: g }))), [0, 0, 0, 1, 2]);
  assert.equal(M.goldWon(Object.assign({}, base, purse, { gold: 12 })), 0, 'spent below the start: none, never less');
  // A normal run (the bot, Coin Purse owned) still pays its fights and its gold won.
  const r = bot('R1SN-00007', { own: ['purse'], thr: null });
  assert.ok(r.s.fights > 0);
  assert.equal(r.pips, Math.floor(M.pipsBase(r.s) * 7 / 10) + Math.floor(Math.max(0, r.s.gold - M.startGold(r.s)) / 20));
  const r0 = bot('R1SN-00007');
  assert.equal(r0.pips, Math.floor(M.pipsBase(r0.s) * 7 / 10) + Math.floor(r0.s.gold / 20), 'no purse: all gold left counts');
});

// ---- v1.71.0: Fire Sword burn cards (Coal Spill, Flare Cut, Hot Guard), only in Fire Sword runs ----
const FIRE3 = ['coalspill', 'flarecut', 'hotguard'];
test('v1.71.0 Fire Sword cards: only Fire Sword runs (rules 3) draw them', () => {
  assert.deepEqual(D.FPOOL, D.POOL.concat(FIRE3), 'the Warrior pool, then the three (append only)');
  assert.equal(D.warPool(D.newRun('RFN-48213')), D.FPOOL);
  ['RSN-48213', 'RDN-48213', 'RLN-48213', 'RF-48213', 'R-48213'].forEach((c) => assert.equal(D.warPool(D.newRun(c)), D.POOL, c));
  const seen = (code) => {
    const got = new Set();
    for (let i = 0; i < 60; i++) {
      const s = D.newRun(code.replace('#', String(i).padStart(5, '0')));
      for (let f = 0; f < 3; f++) for (let at = 0; at < 6; at++) {
        s.floor = f; s.at = at;
        ['fight', 'chest', 'elite'].forEach((k) => D._offer(s, k).forEach((o) => { if (o.id && FIRE3.includes(o.id)) got.add(o.id); }));
      }
    }
    return [...got].sort();
  };
  assert.deepEqual(seen('RFN-#'), FIRE3.slice().sort(), 'a Fire Sword run sees all three');
  ['RSN-#', 'RDN-#', 'RLN-#', 'RAXN-#', 'RF-#', 'RK-#'].forEach((c) => assert.deepEqual(seen(c), [], c + ' never'));
  assert.equal(D.newRun('RK-48213').cls, 'magician');
  FIRE3.forEach((id) => assert.equal(D.cardCls(id), 'warrior'));
});
test('v1.71.0 Fire Sword cards: what each does, the burn cap, Bellows Mastery, Mute', () => {
  const use = (id, v, up, prep) => {
    const t = fightAt('RFN-48213', [v]); t.gear.push({ id, up: !!up }); if (prep) prep(t);
    const f = t.fight, h0 = f.hp, b0 = f.burn, k0 = f.pBlock, r = D.place(t, 0, gi(t, id));
    return [h0 - f.hp, f.burn - b0, f.pBlock - k0, r];
  };
  assert.deepEqual(use('coalspill', 1).slice(0, 3), [2, 2, 0], 'Coal Spill: burn 2, deal 2 (v1.161.0)');
  assert.deepEqual(use('coalspill', 2, true).slice(0, 3), [2, 3, 0], 'Coal Spill+: burn 3, deal 2');
  assert.ok(!D.fits(D.card({ id: 'coalspill' }).need, 3), 'Coal Spill takes 1-2');
  assert.deepEqual(use('flarecut', 5).slice(0, 3), [5, 1, 0], 'Flare Cut: deal the die, burn 1');
  assert.deepEqual(use('flarecut', 6, true).slice(0, 3), [7, 1, 0], 'Flare Cut+: the die +1');
  assert.ok(!D.fits(D.card({ id: 'flarecut' }).need, 4));
  assert.deepEqual(use('hotguard', 3).slice(0, 3), [0, 1, 3], 'Hot Guard: burn 1, block the die (v1.161.0; was 1)');
  assert.deepEqual(use('hotguard', 1, true).slice(0, 3), [0, 1, 2], 'Hot Guard+: block the die +1');
  assert.ok(!D.fits(D.card({ id: 'hotguard' }).need, 2), 'odd dice only');
  // The burn cap (5, as the Fire Sword's); the Torch's burn goes on top.
  assert.equal(use('coalspill', 1, false, (t) => { t.fight.burn = 4; })[1], 1, 'burn 4: up to 5 only');
  assert.equal(use('coalspill', 1, false, (t) => { t.fight.burn = 5; })[1], 0, 'at the cap: none');
  assert.equal(use('coalspill', 1, false, (t) => { t.fight.burn = 8; t.fight.torchB = 3; })[1], 0, 'the Torch on top: still its cap');
  assert.equal(use('coalspill', 1, false, (t) => { t.fight.fireCap = 6; t.fight.burn = 5; })[1], 1, 'a tree cap (6) lets it go to 6');
  // Bellows Mastery: each counts as a burn-adding attack (+1 a hit; no hit: one hit), at the cap too.
  const ma = (t) => { t.arts = t.arts.concat(['mastery']); };
  assert.equal(use('coalspill', 1, false, ma)[0], 3, 'Coal Spill + Mastery: hits 2 + 1');
  assert.equal(use('coalspill', 1, false, (t) => { ma(t); t.fight.burn = 5; })[0], 3, 'at the cap too');
  assert.equal(use('flarecut', 5, false, ma)[0], 6, 'Flare Cut + Mastery: 5 + 1');
  assert.equal(use('hotguard', 3, false, ma)[0], 1, 'Hot Guard + Mastery: hits 1');
  // Fury: an attack card spends it (Coal Spill has no hit: it lands as one hit); Mute: none spent.
  const fu = (t) => { t.fight.fury = 2; };
  assert.equal(use('coalspill', 1, false, fu)[0], 4, 'Fury 2 on its hit of 2');
  assert.equal(use('coalspill', 1, false, (t) => { fu(t); t.fight.mute = 1; })[0], 2, 'Mute: no Fury');
  assert.equal(use('flarecut', 5, false, (t) => { fu(t); t.fight.mute = 1; })[0], 5);
  // Previews say the burn.
  const t = fightAt('RFN-48213', [1]); t.gear.push({ id: 'coalspill', up: false });
  assert.match(JSON.stringify(D.preview(t, 0, gi(t, 'coalspill'))), /[Bb]urn/);
});
test('v1.71.0 Fire Sword cards: notches, the Fire Sword paths untouched, icons, the bot uses them', () => {
  const s = fightAt('RFN-48213', [1]); FIRE3.forEach((id) => s.gear.push({ id, up: false }));
  const at = (id) => gi(s, id);
  assert.equal(D.notchWhy(s, at('coalspill'), 'deep'), '', 'v1.161.0 Deep: Coal Spill hits 2 now');
  assert.equal(D.notchWhy(s, at('hotguard'), 'deep'), '');
  assert.equal(D.notchWhy(s, at('flarecut'), 'deep'), '');
  assert.equal(D.notchWhy(s, at('coalspill'), 'ember'), '');
  s.gear[at('coalspill')].n = 'wide';
  assert.deepEqual(D.card(s.gear[at('coalspill')], s).need, [1, 3], 'Wide: Coal Spill takes 1-3');
  s.gear[at('flarecut')].n = 'wide';
  assert.deepEqual(D.card(s.gear[at('flarecut')], s).need, [4, 6], 'Wide: Flare Cut takes 4-6');
  // Wide Flame (fireUp) and Singe Cut (hit) are the Fire Sword's own: the cards burn the same with them.
  const w = fightAt('RFN-48213', [1]); w.gear.push({ id: 'coalspill', up: false }); w.wt = { fireUp: 1, hit: 1 };
  const b0 = w.fight.burn, h0 = w.fight.hp; D.place(w, 0, gi(w, 'coalspill'));
  assert.deepEqual([w.fight.burn - b0, h0 - w.fight.hp], [2, 2]);   // v1.161.0: its own hit of 2
  // Icons in the page.
  const html = require('fs').readFileSync(require('path').join(__dirname, '../games/dice/index.html'), 'utf8');
  FIRE3.forEach((id) => assert.ok(html.includes('<symbol id="i-' + D.CARDS[id].icon + '"'), id + ' icon'));
  FIRE3.forEach((id) => assert.ok(html.includes('data-card="' + id + '"'), id + ' How to play row'));
  // The bot: with only the card that fits, it plays it.
  const { best } = require('../tools/dice-sim.js');
  [['coalspill', 1], ['flarecut', 5], ['hotguard', 3]].forEach(([id, v]) => {
    const b = fightAt('RFN-48213', [v]); b.gear = [b.gear[0], { id, up: false }];
    const m = best(b, 1); assert.ok(m && b.gear[m.c].id === id, 'the bot plays ' + id);
  });
});

// v1.74.0 Honed: one Common box (was a 10-Pip box in each class tree), 40 Pips, behind Guard Up.
test('v1.74.0 Honed: a Common box, 50 Pips (v1.85.0), wup, needs Guard Up (never the first buy)', () => {
  const n = M.node('honed');
  assert.deepStrictEqual([n.tree, n.cost, n.fx, n.req], ['common', 50, { wup: 1 }, ['guard']]);
  const lv = { won: 0 }, st = Object.assign(M.blank(), { pips: 999 });
  assert.equal(M.cantBuy(st, lv, 'honed'), 'Get Guard Up I first.');
  assert.ok(M.NODES.filter((x) => x.fx && x.fx.wup).map((x) => x.id).join() === 'honed', 'only Honed starts the weapon plain');
  ['tough1', 'fire', 'fire2', 'guard'].forEach((id) => assert.ok(M.buy(st, lv, id), id));
  assert.equal(M.cantBuy(st, lv, 'honed'), '');
  // v1.85.0: class trees of 16-18 boxes (tests/logic-dicetree2.test.js); the v1.74.0 boxes keep their effect.
  D.CLASSES.forEach((k) => assert.ok(M.treeNodes(k.id).length >= 17 && M.treeNodes(k.id).length <= 21, k.id));   // v1.87.0 + the signature box
  [['w-stew', { camp: 1 }], ['a-string', { rr: 1 }], ['m-glow', { auraStart: 1 }], ['g-foot', { block: 1 }], ['d-moss', { camp: 1 }], ['k-tip', { gold: 5 }]].forEach(([id, fx]) => {
    const x = M.node(id); assert.deepStrictEqual([x.fx, x.tier], [fx, 1], id);
  });
  // A run with Honed: every class's weapon starts plain; without it, at -.
  ['RSN-48213', 'RASN-48213', 'RMO-48213', 'RGT-48213', 'RHB-48213', 'RK-48213'].forEach((c) => {
    assert.ok(D.newRun(c).gear[0].dn, c + ' starts at -');
    assert.ok(!M.apply(D.newRun(c), ['honed']).gear[0].dn, c + ' Honed: plain');
  });
  const t = M.apply(D.newRun('RK-48213'), ['k-tip', 'k-tip2']); assert.equal(t.gold, D.newRun('RK-48213').gold + 10);
});
test('v1.74.0 Honed: a save that owned old class boxes gets their Pips back, once', () => {
  const raw = { pips: 3, earned: 50, own: ['w-torch', 'w-wup', 'a-aim', 'a-wup', 'k-wup', 'k-wup', 'tough1'] };
  const st = M.clean(JSON.parse(JSON.stringify(raw)));
  assert.equal(st.pips, 33);
  assert.equal(st.wupBack, 30);
  assert.deepStrictEqual(st.own, ['w-torch', 'a-aim', 'tough1', 'tough2']);   // v1.85.0: Tough I was +2: Tough II free
  assert.ok(st.earned >= st.pips);
  // Saved and read again: no second refund.
  const again = M.clean(JSON.parse(JSON.stringify(st)));
  assert.equal(again.pips, 33); assert.ok(!again.wupBack);
  assert.ok(!M.clean({ pips: 5, own: ['tough1'] }).wupBack);
});
test('v1.74.0 Your perks: Common + the class + that weapon + pacts that fit, with the totals', () => {
  const own = ['tough1', 'tough2', 'guard', 'honed', 'w-hp', 'w-torch', 'a-aim', 'fire-a1', 'long-a1', 'dual-a1', 'p-glass', 'p-oath', 'oak-a1'];
  const L = M.perkList(own, 'warrior', 'fire');
  assert.deepStrictEqual(L.groups.map((g) => g.tree + ':' + g.boxes.map((n) => n.id).join(',')), ['common:tough1,tough2,guard,honed', 'warrior:w-hp,w-torch', 'fire:fire-a1', 'pact:p-glass']);
  assert.deepStrictEqual(L.sums, [['Max health', -9], ['Block on turn 1', 1]]);   // v1.85.0: Tough I + II +2, Thick Skin I +1, Guard Up I 1
  const A = M.perkList(own, 'archer', 'short');
  assert.deepStrictEqual(A.groups.map((g) => g.tree), ['common', 'archer', 'pact']);
  const G = M.perkList(own, 'guardian', 'tower');
  assert.deepStrictEqual(G.groups.map((g) => g.tree + ':' + g.boxes.length), ['common:4', 'guardian:1', 'pact:1']);   // v1.87.0 Thorn Oath: the Guardian's signature box
  assert.deepStrictEqual(M.perkList([], 'mage', 'oak'), { groups: [], sums: [] });
  // Every class and weapon: each listed box is in Common, that class, that weapon or a fitting pact.
  const all = M.NODES.map((n) => n.id);
  D.CLASSES.forEach((k) => k.weapons.forEach((w) => M.perkList(all, k.id, w.id).groups.forEach((g) => assert.ok(['common', k.id, w.id, 'pact'].includes(g.tree) && g.boxes.every((n) => n.tree === g.tree && (n.tree !== 'pact' || M.pactFits(n, k.id, w.id))), k.id + ' ' + w.id))));
});

// ---- v1.77.0 belt items: Shift Step and Sudden Grove (no gear slot, no die, once a fight) ----
test('v1.77.0 belt items: use once a fight, Grove rules, offers, the bot pool, old saves', () => {
  assert.deepEqual(D.BELT, ['shiftstep', 'suddengrove']);
  const s = fightAt('RHB-48213', [3, 3, 3, 3]);
  assert.match(D.cantItem(s, 'shiftstep'), /no Shift Step/);
  s.belt = [{ id: 'shiftstep', up: false }, { id: 'suddengrove', up: true }];
  const g0 = s.gear.length, d0 = s.fight.dice.map((x) => x.on);
  // Shift Step, Grove open: +4, no die used; then used this fight.
  let r = D.useItem(s, 'shiftstep');
  assert.ok(r.ok); assert.equal(s.fight.grove, 4);
  assert.deepEqual(s.fight.dice.map((x) => x.on), d0); assert.equal(s.gear.length, g0);
  assert.match(D.cantItem(s, 'shiftstep'), /used this fight/);
  assert.equal(D.useItem(s, 'shiftstep').ok, false);
  // Sudden Grove+: fills the Grove (transform), block 4; then the Grove rests, so a fresh Sudden Grove is refused.
  r = D.useItem(s, 'suddengrove');
  assert.ok(r.ev.some((e) => e.k === 'transform')); assert.equal(s.fight.pBlock, 4);
  assert.ok(D.resting(s.fight));
  // Shift Step+ while resting: ends the rest; a new fight: fresh again.
  const t = fightAt('RHB-48213', [3, 3]); t.belt = [{ id: 'shiftstep', up: true }, { id: 'suddengrove' }];
  t.fight.restTo = t.fight.turn + 2;
  assert.match(D.cantItem(t, 'suddengrove'), /needs the Grove open/);
  assert.ok(D.useItem(t, 'shiftstep').ok); assert.ok(!D.resting(t.fight)); assert.ok(D.groveOpen(t.fight));
  const t2 = fightAt('RHB-48213', [3, 3]); t2.belt = [{ id: 'shiftstep', up: true }];
  D.useItem(t2, 'shiftstep'); assert.equal(t2.fight.grove, 6, 'Shift Step+: add 6');
  // Not in a fight, the Owl.
  const m = plain(D.newRun('RHB-48213')); m.belt = [{ id: 'shiftstep' }];
  assert.match(D.cantItem(m, 'shiftstep'), /works in a fight/);
  const o = fightAt('RHO-00001', [3, 3]); o.belt = [{ id: 'shiftstep' }]; o.fight.owl = true;
  assert.match(D.cantItem(o, 'shiftstep'), /Owl/);
  // Offers: the card's draw is the item, then its +, then +5 health; take adds it to the belt (no slot).
  const q = plain(D.newRun('RHB-48213'));
  q.belt = [];
  let hit = null;
  for (let at = 0; at < 300 && !hit; at++) { q.at = at % 14; q.floor = 1 + (at % 3); q.seed = 1000 + at; const out = D._offer(q, 'fight'); hit = out.find((x) => x.t === 'item'); }
  assert.ok(hit, 'some Druid reward offers a belt item');
  assert.equal(D.offerText(hit, q).kind, 'Belt item');
  q.phase = 'reward'; q.offer = [hit];
  const gl = q.gear.length; D.take(q, 0);
  assert.equal(q.gear.length, gl); assert.deepEqual(q.belt, [{ id: hit.id, up: false }]);
  const again = [];
  for (let at = 0; at < 300; at++) { q.at = at % 14; q.floor = 1 + (at % 3); q.seed = 1000 + at; D._offer(q, 'fight').forEach((x) => { if (x.id === hit.id) again.push(x.t); }); }
  assert.ok(again.length && again.every((x) => x === 'itemup'));
  q.phase = 'reward'; q.offer = [{ t: 'itemup', id: hit.id }]; D.take(q, 0);
  assert.equal(D.beltOf(q, hit.id).up, true);
  for (let at = 0; at < 300; at++) { q.at = at % 14; q.floor = 1 + (at % 3); q.seed = 1000 + at; D._offer(q, 'fight').forEach((x) => { assert.ok(x.id !== hit.id); }); }
  // Old saves: the card leaves the gear for the belt (its + kept, the order fixed); in a fight it waits for the win.
  const v = plain(D.newRun('RHB-48213')); v.gear.push({ id: 'shiftstep', up: true }, { id: 'roottap' }); v.order = [0, 4, 1, 2, 3, 5]; delete v.belt;
  const w = D.restore(JSON.parse(JSON.stringify(v)));
  assert.deepEqual(w.gear.map((x) => x.id), ['bear', 'claw', 'twig', 'seed', 'roottap']);
  assert.deepEqual(w.belt, [{ id: 'shiftstep', up: true }]); assert.deepEqual(w.order, [0, 1, 2, 3, 4]); assert.equal(w.beltConv, 1);
  const x = fightAt('RHB-48213', [3, 3, 3, 3]); x.gear.push({ id: 'shiftstep' }); x.order = null; delete x.belt;
  const y = D.restore(JSON.parse(JSON.stringify(x)));
  const sc = y.gear.findIndex((g) => g.id === 'shiftstep');
  assert.ok(sc > 0 && !y.belt.length, 'in a fight the card stays until the win');
  assert.ok(D.place(y, 0, sc).ok); assert.equal(y.fight.grove, 4, 'the old card still works in that fight');
  y.fight.hp = 1; y.fight.dice.push({ v: 6, on: -1 }); D.place(y, y.fight.dice.length - 1, 1);
  assert.notEqual(y.phase, 'fight');
  assert.ok(!y.gear.some((g) => g.id === 'shiftstep')); assert.deepEqual(y.belt, [{ id: 'shiftstep', up: false }]);
});

test('v1.91.1 Swift (issue #16): half your dice on turn 1 for every class, no opening hit; turn 2 is normal', () => {
  const room = (code, nx, more) => { const r = D.newRun(code); if (more) more(r); r.nx = Object.assign({}, nx); assert.ok(D.enter(r, 0)); return r; };
  assert.match(D.TRAITS.swift.text, /half your dice/);
  for (const c of D.CLASSES) {
    const code = 'R3' + (c.ch || '') + c.weapons[0].ch + '-48213';
    const a = room(code, {}), b = room(code, { swift: 1 });
    assert.ok(D.hasTrait(b.fight, 'swift'), c.id);
    assert.deepEqual([b.hp, b.fight.step, b.fight.opening], [a.hp, a.fight.step, undefined], c.id + ': no free move');
    if (c.id === 'magician') {
      // 10 dice always: 5 of them lock (no re-roll), like Hex; they still play.
      assert.deepEqual([b.fight.dice.length, b.fight.dice.filter((x) => x.lock === 'swift').length], [10, 5], c.id);
      assert.deepEqual(b.fight.dice.slice(5).map((x) => x.lock), ['swift', 'swift', 'swift', 'swift', 'swift'], 'the last 5');
    } else {
      assert.equal(b.fight.dice.length, Math.max(1, Math.floor(a.fight.dice.length / 2)), c.id);
      // The kept dice are the first ones rolled, same faces.
      assert.deepEqual(b.fight.dice.map((x) => x.v), a.fight.dice.slice(0, b.fight.dice.length).map((x) => x.v), c.id + ': same faces');
    }
  }
  // 5 dice (the Mage's 5 d4s): 2. Odd counts round down; 1 die stays 1.
  const m = room('R3MO-48213', { swift: 1 });
  assert.deepEqual([m.dice, m.fight.dice.length, m.fight.dice.every((x) => D.dieSides(m, x) === 4)], [5, 2, true]);
  assert.equal(room('R3S-48213', { swift: 1 }, (r) => { r.dice = 1; r.ds = null; }).fight.dice.length, 1, '1 die: 1');
  // Extra dice (Early Die: one more on turn 1) count first, then halve: 4 + 1 = 5 -> 2; the d6 extra goes first.
  const e = room('R3S-48213', { swift: 1 }, (r) => { r.arts = (r.arts || []).concat(['early']); });
  assert.deepEqual([e.arts.includes('early'), e.fight.dice.length, room('R3S-48213', {}, (r) => { r.arts = (r.arts || []).concat(['early']); }).fight.dice.length], [true, 2, 5]);
  // Turn 2: all dice again.
  for (const code of ['R3S-48213', 'R3K-48213']) {
    const r = room(code, { swift: 1 });
    r.fight.hp = 999; r.fight.block = 0;
    if (r.fight.hands) { r.fight.dice.forEach((x, i) => { x.z = i < 5 ? 'A' : 'B'; }); }
    D.endTurn(r);
    if (r.phase !== 'fight') continue;
    assert.equal(r.fight.turn, 2);
    if (r.fight.hands) assert.equal(r.fight.dice.filter((x) => x.lock === 'swift').length, 0, 'no Swift locks on turn 2');
    else assert.equal(r.fight.dice.filter((x) => !x.aim).length, r.dice, 'every die on turn 2');
  }
});
