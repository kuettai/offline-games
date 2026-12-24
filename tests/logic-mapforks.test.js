// v1.173.0 Pip Climb map 4: richer forks (offline-apps-design/pip-map-forks). Run: node --test tests/logic-mapforks.test.js
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/dice/dice.js');

const battle = (t) => t === 'fight' || t === 'elite';
const plain = (o) => JSON.parse(JSON.stringify(o));
const floors = [];
for (let i = 0; i < 150; i++) for (const lv of [0, 3]) for (let f = 1; f <= 3; f++) floors.push({ seed: 900 + i * 13, f, lv });

test('map 4: same seed same map, other seeds other maps; map 3 is still made as before', () => {
  assert.equal(D.MAP_V, 4);
  for (const x of floors.slice(0, 60)) {
    assert.deepEqual(D.floorMap(x.seed, x.f, x.lv), D.floorMap(x.seed, x.f, x.lv, false, 4));
    assert.deepEqual(plain(D.floorMap(x.seed, x.f, x.lv)), plain(D.floorMap(x.seed, x.f, x.lv)));
    assert.notDeepEqual(D.floorMap(x.seed, x.f, x.lv, false, 3).edges.join() + D.floorMap(x.seed, x.f, x.lv, false, 3).types.join(), D.floorMap(x.seed, x.f, x.lv).edges.join() + D.floorMap(x.seed, x.f, x.lv).types.join());
  }
  let differ = 0;
  for (let i = 0; i < 40; i++) if (JSON.stringify(D.floorMap(i, 1, 0)) !== JSON.stringify(D.floorMap(i + 1, 1, 0))) differ++;
  assert.equal(differ, 40);
  // map 3 keeps its own streams: its shape is the v1.47.0 one (D.LINKS, any link set)
  assert.deepEqual(D.floorShape(48213, 1, 3).rows, D.floorMap(48213, 1, 0, false, 3).rows);
});

test('map 4 shape: 6 rows, the boss fixed at the top, every way 6 rooms, 60%+ of rows 1-3 fork', () => {
  let sum = 0;
  for (const x of floors) {
    const m = D.floorMap(x.seed, x.f, x.lv), key = JSON.stringify(x);
    assert.equal(m.rows.length, 6, key);
    assert.deepEqual([m.rows[0], m.rows[5]], [[0], [m.boss]], key);
    assert.equal(m.types[m.boss], 'boss', key);
    m.rows[4].forEach((n) => assert.deepEqual(D.next(m, n), [m.boss], key));
    assert.deepEqual(D.next(m, 0), m.rows[1], key);
    for (let r = 1; r <= 3; r++) m.rows[r].forEach((n) => { const nx = D.next(m, n); assert.ok(nx.length >= 1 && nx.length <= 2 && nx.every((y) => m.rows[r + 1].includes(y)), key); });
    m.rows.slice(1).forEach((row) => row.forEach((n) => assert.ok(D.prev(m, n).length >= 1, key + ' a way in')));
    assert.ok(D.oneLane(m.rows, m.edges), key);
    assert.ok(D.forkShare(m) >= D.FORK_MIN - 1e-9, key + ' forks ' + D.forkShare(m));
    assert.ok(D.mostFrom(m, 0) >= D.MAP_BATTLES, key);
    sum += D.forkShare(m);
  }
  assert.ok(sum / floors.length > 0.65, 'mean fork share ' + sum / floors.length);
});

test('map 4 rooms: 2 kinds at a fork, a calm floor 1 start, a risk lane and a safe lane', () => {
  let forks = 0, two = 0, risk = 0, safe = 0, loot = 0;
  const most = (m, n) => (n === m.boss ? 0 : (m.types[n] === 'chest' ? 1 : 0) + Math.max(...D.next(m, n).map((y) => most(m, y))));
  for (const x of floors) {
    const m = D.floorMap(x.seed, x.f, x.lv), key = JSON.stringify(x);
    m.types.forEach((t, n) => { const nx = D.next(m, n); if (nx.length >= 2) { forks++; if (new Set(nx.map((y) => m.types[y])).size >= 2) two++; } });
    if (x.f === 1) m.rows[1].forEach((n) => { if (battle(m.types[n])) D.next(m, n).forEach((y) => assert.ok(!battle(m.types[y]), key + ': 3 battles to open floor 1')); });
    if (m.types.some((t, n) => t === 'elite' && D.next(m, n).some((y) => m.types[y] === 'chest'))) risk++;
    const sf = (n, c) => m.types[n] !== 'elite' && (n === m.boss ? c : D.next(m, n).some((y) => sf(y, c || m.types[n] === 'rest')));
    if (sf(0, false)) safe++;
    if (most(m, 0) <= D.CHESTS_A_WAY) loot++;
    assert.equal(m.types.filter((t) => t === 'elite').length, x.lv >= 3 ? 2 : 1, key + ' elites');
    assert.ok(Object.keys(m.events).length >= 1, key + ' an event');
    assert.ok(m.rows[4].some((n) => m.types[n] === 'rest'), key + ' a camp before the boss');
    m.types.forEach((t, n) => { if (t === 'elite') assert.ok(m.keys[n], key + ' an elite carries a key'); });
  }
  assert.ok(two / forks > 0.9, 'two kinds ' + two / forks);   // map 3: 87.5%
  assert.ok(risk / floors.length > 0.95, 'risk lane ' + risk / floors.length);
  assert.ok(safe / floors.length > 0.95, 'safe lane ' + safe / floors.length);
  assert.ok(loot / floors.length > 0.7, 'one chest a way at most ' + loot / floors.length);   // map 3: 83%
});

test('map 4: a new run is on map 4; walking a fork offers both rooms and either one plays', () => {
  const s = D.newRun('R-00042');
  assert.equal(s.mapV, 4);
  const m = D.mapOf(s);
  assert.deepEqual(m, D.floorMap(s.seed, 1, s.level));
  assert.deepEqual(D.choices(s), [0]);
  D.enter(s, 0);
  assert.equal(s.phase, 'fight');
  // win the start fight at once
  s.phase = 'map'; s.fight = null; s.cleared[0].push(0);
  assert.ok(D.next(m, 0).length >= 2, 'the start forks');
  s.keys = 1;   // a key: the chests open too, so every next room is a choice
  const ch = D.choices(s);
  assert.deepEqual(ch, D.next(m, 0));
  const open = ch.filter((n) => m.types[n] !== 'chest');
  assert.ok(open.length >= 1);
  const t = plain(s);
  assert.ok(D.enter(t, open[0]));
  assert.equal(t.at, open[0]);
  assert.deepEqual(t.path[0], [0, open[0]]);
  assert.equal(D.enter(plain(s), m.boss), false, 'the boss is not next');
});

test('map 4 saves: a map-3 run keeps its map to the end; older saves start the floor again on map 4', () => {
  const s = D.newRun('R-00042');
  s.mapV = 3;
  const m3 = D.floorMap(s.seed, 1, s.level, false, 3);
  D.enter(s, 0); s.phase = 'map'; s.fight = null; s.cleared[0].push(0);
  const n = D.next(m3, 0)[0]; s.at = n; s.path[0].push(n); s.cleared[0].push(n);
  const back = D.restore(plain(s));
  assert.ok(back);
  assert.equal(back.mapV, 3);
  assert.deepEqual([back.at, back.path, back.cleared, back.phase], [s.at, s.path, s.cleared, 'map']);
  assert.ok(!back.mapReset);
  assert.deepEqual(D.mapOf(back), m3);
  assert.deepEqual(D.choices(back), D.next(m3, n).filter((x) => D.choices(back).includes(x)));
  // the next floor too
  back.floor = 2; back.path.push([]); back.cleared.push([]); back.at = -1;
  assert.deepEqual(D.mapOf(back), D.floorMap(back.seed, 2, back.level, false, 3));
  // a v1.40-v1.46 save (map 2) starts its floor again, now on map 4
  const o = plain(s); o.mapV = 2;
  const r = D.restore(o);
  assert.deepEqual([r.mapV, r.at, r.path[0], r.mapReset], [4, -1, [], true]);
  assert.deepEqual(D.mapOf(r), D.floorMap(r.seed, 1, r.level));
});

test('map 4 elites: 20% more health (map 3 and floor 4 as before); Bold Detour adds one more elite with a key', () => {
  assert.equal(D.ELITE_HP4, 1.2);
  const s = D.newRun('R-00042'), base = D.foeHp(1, 'bat', true, s.level);
  assert.equal(D.foeHpOf(s, 'bat', true), Math.ceil(base * 1.2));
  assert.equal(D.foeHpOf(s, 'bat', false), D.foeHp(1, 'bat', false, s.level), 'a fight as before');
  s.mapV = 3;
  assert.equal(D.foeHpOf(s, 'bat', true), base, 'a map-3 run as before');
  for (let i = 0; i < 40; i++) {
    const m = D.floorMap(600 + i, 2, 0), r = D.floorMap(600 + i, 2, 0, true);
    const el = (x) => x.types.filter((t) => t === 'elite').length, ch = r.types.map((t, n) => (t !== m.types[n] ? n : -1)).filter((n) => n >= 0);
    if (!ch.length) continue;
    assert.equal(el(r), el(m) + 1); assert.equal(ch.length, 1); assert.ok(r.keys[ch[0]]); assert.deepEqual(r.foes, m.foes);
  }
});
