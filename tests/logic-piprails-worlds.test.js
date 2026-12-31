// Pip Rails: the 5 maps (Malaysia and the 4 worlds), their counts, starts, and each world's rule. Pure logic.
// Run: node --test tests/logic-piprails-worlds.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const G = path.join(__dirname, '..', 'games', 'piprails', 'logic');
const R = require(path.join(G, 'map.js'));
require(path.join(G, 'rules.js')); require(path.join(G, 'score.js'));
const WORLDS = ['wilds', 'shores', 'realms', 'vale', 'kite', 'myb', 'wildsb', 'shoresb', 'realmsb', 'valeb', 'kiteb'];

function at(c, r) { const s = R.stopAt(c, r); assert.ok(s >= 0, 'a stop at ' + c + ',' + r); return s; }
function linkOf(a, b) { const l = R.MAP.links.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a)); assert.ok(l, 'a link ' + a + '-' + b); return l; }
// a sheet whose line i (this round) already holds links ids
function sheet(first, lines, round) { const S = R.newSheet(first || 'blue', []); S.lines = lines.map((x) => x.slice()); S.round = round || 0; return S; }

test('maps: 6 worlds (v1.238.0 + Kite Coast), Malaysia first; R.use switches the map in place and falls back to Malaysia', () => {
  assert.deepEqual(R.MAP_IDS, ['my', 'wilds', 'shores', 'realms', 'vale', 'kite']);
  const M = R.MAP, D = R.DATA;
  R.use('wilds'); assert.equal(R.MAP_ID, 'wilds'); assert.equal(R.MAP, M); assert.equal(D.name, 'Pebble Wilds'); assert.equal(D.W, 8); assert.equal(D.H, 12);
  R.use('nope'); assert.equal(R.MAP_ID, 'my'); assert.equal(R.MAP.links.length, 149); assert.equal(R.DATA.names.K, 'KL Sentral');
});

test('every map: Paris counts (52 stops + the hub, 11 of each shape, 8 landmarks, 8 flyovers each crossable, one-stop corners)', () => {
  for (const id of R.ALL_IDS) {
    R.use(id);
    const M = R.MAP, D = R.DATA, sh = { d: 0, k: 0, w: 0, b: 0 };
    M.stops.forEach((s) => { if (s.sym) sh[s.sym]++; });
    assert.equal(M.stops.length, 53, id + ' stops');
    assert.deepEqual(sh, { d: 11, k: 11, w: 11, b: 11 }, id + ' shapes');
    assert.equal(M.stops.filter((s) => s.mon >= 0).length, 8, id + ' landmarks');
    assert.equal(M.flys.length, 8, id + ' flyovers');
    M.flys.forEach((f, n) => assert.ok(M.links.filter((l) => l.flys.includes(n)).length >= 2, id + ' flyover ' + n + ' has 2 ways'));
    D.corners.split('').forEach((c) => assert.equal(M.stops.filter((s) => s.d === c).length, 1, id + ' corner ' + c));
    M.stops.forEach((s, i) => assert.ok(M.adj[i].length >= 2, id + ' stop ' + i + ' has 2+ links'));
    assert.equal(D.bands.length, 5, id + ' bands');
  }
});

// Pebble Wilds arena runs count arenas with numbers in a row on one line, in any visit order (the texts say so).
test('Pebble Wilds: an arena run counts in any visit order', () => {
  R.use('wilds');
  const D = R.DATA, arena = (n) => at(D.landmarks[n - 1].c, D.landmarks[n - 1].r);
  const b = R.mapBonus([], [arena(5), arena(3), arena(4)]);
  assert.equal(b.n, 3); assert.equal(b.pts, 3 * D.chainPts);
  assert.equal(R.mapBonus([], [arena(2), arena(7), arena(3), arena(8)]).pts, 2 * D.chainPts);
  assert.match(D.ruleText, /any order/);
});

// The user's rule (v1.209.0): the 8 flyovers are spread over the map, not bunched in one place. No two closer than
// 1.5 points, and each quarter of the map (split at its middle) holds 1 to 3 of them.
test('every map: the 8 flyovers are spread (1.5+ points apart, 1-3 in each quarter)', () => {
  for (const id of R.ALL_IDS) {
    R.use(id);
    const f = R.MAP.flys, cx = (R.DATA.W - 1) / 2, cy = (R.DATA.H - 1) / 2, q = [0, 0, 0, 0];
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) {
      assert.ok(Math.hypot(f[i].x - f[j].x, f[i].y - f[j].y) >= 1.5, id + ' flyovers ' + i + ' and ' + j + ' are too close');
    }
    f.forEach((p) => q[(p.x < cx ? 0 : 1) + (p.y < cy ? 0 : 2)]++);
    q.forEach((n, k) => assert.ok(n >= 1 && n <= 3, id + ' quarter ' + k + ' holds ' + n + ' flyovers'));
  }
});

// The user's rule (fixes-2): each shape card has a first move from every start (to that shape, or a landmark,
// which takes any card); on the worlds every start also has a landmark next to it.
// The user (v1.220.0): Malaysia B was 'left full of blue, right full of red' (10 of 11 Bunga Raya in the east, 8 of 11
// Wau in the west). Each shape is spread: 3 to 8 of its 11 stops on each half (west / east, north / south).
test('every map: each shape is spread over both halves (3-8 of 11 on each side)', () => {
  for (const id of R.ALL_IDS) {
    R.use(id);
    const cx = (R.DATA.W - 1) / 2, cy = (R.DATA.H - 1) / 2, n = {};
    R.MAP.stops.forEach((s) => { if (!s.sym) return; const v = n[s.sym] = n[s.sym] || [0, 0]; if (s.x < cx) v[0]++; if (s.y < cy) v[1]++; });
    for (const t of R.SHAPES) n[t].forEach((k, i) => assert.ok(k >= 3 && k <= 8, id + ' ' + R.DATA.shapeNames[t] + ': ' + k + ' of 11 on the ' + (i ? 'north' : 'west') + ' half'));
  }
  R.use('my');
});

test('every world: from each start, every shape card has a first move, and a landmark is one stretch away', () => {
  for (const id of WORLDS) {
    R.use(id);
    for (const col of R.COLORS) {
      const S = R.newSheet(col, []), seen = { mon: false };
      for (const t of R.SHAPES) {
        S.card = 'L' + t; S.step = 0;
        const ms = R.moves(S);
        assert.ok(ms.some((m) => R.MAP.stops[m.to].sym === t || R.MAP.stops[m.to].mon >= 0), id + ' ' + col + ' has a move for ' + t);
        if (ms.some((m) => R.MAP.stops[m.to].mon >= 0)) seen.mon = true;
      }
      assert.ok(seen.mon, id + ' ' + col + ' reaches a landmark');
    }
  }
});

// The user (v1.222.0): 'the area around the starting stop and its +1 neighbours is often a dead zone' (Sundered Shores
// A bottom left, Malaysia A top right). Every start of every map clears the start-area bar of tools/piprails-starts.js:
// 4+ stops one stretch away, 2+ real shapes and 4+ kinds among them (a landmark or the hub is a kind of its own: it
// takes any card), 3+ of the 4 shape cards with 2+ first moves, 7+ stops two links away, all 4 shapes within two
// links, 2.5+ second moves on average. A start north of the Rimewall or on a bridge or stair end is held to the
// one-stretch part only: it is the map rule's own start (moved off, the rule's quest drops by half or more).
test('every map: no dead start (each start area clears the start-area bar)', () => {
  const { startArea, need } = require(path.join(__dirname, '..', 'tools', 'piprails-starts.js'));
  for (const id of R.ALL_IDS) {
    R.use(id);
    for (const col of R.COLORS) {
      const x = startArea(R, col), n = need(x);
      assert.deepEqual(n.fails, [], id + ' ' + col + ' start ' + x.at + ': ' + n.fails.map((k) => k + ' ' + (+x[k].toFixed(2))).join(', '));
    }
  }
  R.use('my');
});

test('Malaysia: unchanged, no map rule, Paris bands', () => {
  R.use('my');
  assert.equal(R.DATA.rule, null);
  assert.deepEqual(R.bonusRows(sheet('blue', [[], [], [], []])), []);
  assert.equal(R.band(100).name, 'Last stop'); assert.equal(R.band(181).name, 'Rail master');
  assert.equal(R.cardName('Lj'), 'Jalan-Jalan'); assert.equal(R.cardName('Ls'), 'Simpang');
  assert.equal(R.goal('whole').name, 'Whole peninsula');
});

test('Pebble Wilds, arena run: the longest run of numbers in a row on one line, 2 or more, +3 each', () => {
  R.use('wilds');
  const A = R.DATA.landmarks.map((m) => at(m.c, m.r));
  assert.equal(R.mapBonus([], [A[2], A[3]]).pts, 6);
  assert.equal(R.mapBonus([], [A[2], A[4]]).pts, 0, 'a gap in the numbers is no run');
  assert.equal(R.mapBonus([], [A[0], A[1], A[5], A[6], A[7]]).pts, 9, 'only the longest run counts (6-7-8)');
  assert.deepEqual(R.mapBonus([], [A[5], A[6], A[7]]).run, [5, 6, 7]);
  assert.equal(R.cardName('Ej'), 'Lucky Map'); assert.equal(R.goal('whole').name, 'Whole region');
  // a real line through two arenas in a row scores the run in its line score
  const l = R.MAP.links.find((x) => R.MAP.stops[x.a].mon >= 0 && R.MAP.stops[x.b].mon >= 0 && Math.abs(R.MAP.stops[x.a].mon - R.MAP.stops[x.b].mon) === 1);
  if (l) { const ls = R.lineScore([l.id]); assert.equal(ls.bonus, 6); assert.equal(ls.total, ls.districts * ls.most + 4 + 6); }
});

test('Sundered Shores: only the bridges and Freeport cross the strait; a bridge carries one line and pays +5', () => {
  R.use('shores');
  const M = R.MAP, y = R.DATA.barrier;
  M.links.forEach((l) => {
    const crosses = (l.xy[1] - y) * (l.xy[3] - y) < 0;
    if (crosses) assert.ok(l.tag === 'bridge' || l.kind === 'h', 'link ' + l.id + ' crosses only as a bridge or from Freeport');
  });
  const br = M.links.filter((l) => l.tag === 'bridge');
  assert.equal(br.length, 3);
  const b = br[0], S = sheet('blue', [[b.id], [], [], []], 1);
  assert.equal(R.lineScore([b.id]).bonus, 5);
  // line 2 stands at the bridge's end: it may not draw the same bridge
  S.lines[1] = []; S.card = 'Lj'; S.order = R.order('blue');
  assert.ok(!R.moves(S).some((m) => m.link === b.id), 'a used bridge is closed to other lines');
  const rows = R.bonusRows(S); assert.equal(rows[0][1], 'Bridge toll'); assert.equal(rows[0][3], 5);
});

test('Banner Realms: only the 2 gates cross the Rimewall; each gate holds one line', () => {
  R.use('realms');
  const M = R.MAP, gates = M.stops.filter((s) => s.excl);
  assert.equal(gates.length, 2);
  M.links.forEach((l) => {
    const n = Math.min(l.xy[1], l.xy[3]) < 2 && Math.max(l.xy[1], l.xy[3]) > 2;
    assert.ok(!n, 'no link jumps over the wall row');
  });
  // every way north goes through a gate: no link joins rows 0-1 to rows 3+ except through a gate stop
  M.links.forEach((l) => {
    const ya = M.stops[l.a].y, yb = M.stops[l.b].y;
    if ((ya < 2 && yb > 2) || (yb < 2 && ya > 2)) assert.fail('link ' + l.id + ' skips the wall');
  });
  const g = gates[0], gl = M.links.find((l) => l.a === g.id || l.b === g.id);
  const S = sheet('blue', [[gl.id], [], [], []], 1);
  S.card = 'Lj';
  // put line 2 next to the gate: its moves never enter a gate that line 1 holds
  const nb = R.other(gl, g.id), lnk = M.links.find((l) => (l.a === nb || l.b === nb) && l.id !== gl.id && l.a !== g.id && l.b !== g.id);
  if (lnk) { S.lines[1] = [lnk.id]; assert.ok(!R.moves(S).some((m) => m.to === g.id), 'a held gate is closed to other lines'); }
  assert.equal(R.bonusRows(S)[0][3], '1/2');
});

test('Hollowmere Vale: fixed stairs Sun, Moon, Star, Sun; only the open set; +4 a stair; random stairs mirror the host', () => {
  R.use('vale');
  const S = R.newSheet('blue', []);
  assert.equal(S.stairs, 'fixed'); assert.equal(S.open, 'sa');
  assert.deepEqual([0, 1, 2, 3].map(R.stairsFixed), ['sa', 'sb', 'sc', 'sa']);
  S.phase = 'roundEnd'; R.nextRound(S); assert.equal(S.open, 'sb');
  assert.ok(!R.canSetStairs(S), 'fixed stairs cannot be set');
  const st = R.MAP.links.filter((l) => l.tag && l.tag[0] === 's');
  assert.equal(st.length, 6);
  assert.equal(R.lineScore([st[0].id]).bonus, 4);
  // a closed set is never a move, the open one can be
  const T = R.newSheet('blue', []); T.card = 'Lj';
  for (const set of R.STAIRS) {
    T.open = set;
    const ends = new Set(st.map((l) => l.a));
    const ms = [];
    ends.forEach((e) => { T.lines[0] = []; const U = Object.assign({}, T, { lines: [[], [], [], []] }); U.lines[0] = R.MAP.adj[e].filter((id) => !R.MAP.links[id].tag).slice(0, 1); if (!U.lines[0].length) return; R.moves(U).forEach((m) => ms.push(m)); });
    assert.ok(!ms.some((m) => { const t = R.MAP.links[m.link].tag; return t && t[0] === 's' && t !== set; }), 'only the ' + set + ' stairs are moves');
  }
  // random: the host rolls; a player taps the same set until the first stretch of the round
  const H = R.newHost(() => 0.5, 'random'); assert.equal(H.open, 'sb');
  const P = R.newSheet('green', [], { stairs: 'random' });
  assert.equal(P.open, null); assert.ok(R.canSetStairs(P));
  assert.ok(R.setStairs(P, H.open)); assert.equal(P.open, 'sb');
  assert.ok(R.undo(P)); assert.equal(P.open, null, 'Undo takes the tap back');
  R.setStairs(P, 'sc'); P.lines[0] = [R.MAP.adj[R.MAP.starts.green][0]];
  assert.ok(!R.setStairs(P, 'sa'), 'no change after the first stretch');
  R.hostNextRound(H, () => 0.9); assert.equal(H.open, 'sc');
});

test('saves: a map id and version on the sheet; v1.199.0-v1.203.0 sheets (map: 2) read as Malaysia version 2', () => {
  R.use('my');
  const old = R.newSheet('blue', []); old.map = 2; delete old.mv;
  assert.deepEqual(R.sheetMap(old), { id: 'my', ver: 2 });
  // v1.222.0 moved Malaysia's orange start (ver 3): a version 2 sheet gets the 'map was updated' note
  assert.ok(!R.sheetMapOk(old)); assert.equal(R.load(JSON.stringify(old)), null);
  // ver 4 (the Paris board's balance): a ver 3 sheet's track ids mean other links now, so it gets the note too
  const v3 = R.newSheet('blue', []); v3.mv = 3; assert.ok(!R.sheetMapOk(v3)); assert.equal(R.load(JSON.stringify(v3)), null);
  R.use('myb'); const v3b = R.newSheet('blue', []); v3b.mv = 3; assert.ok(!R.sheetMapOk(v3b)); assert.equal(R.load(JSON.stringify(v3b)), null); R.use('my');
  const now = R.newSheet('blue', []); assert.equal(now.mv, 4);
  const L = R.load(JSON.stringify(now)); assert.ok(L); assert.equal(L.map, 'my'); assert.equal(L.mv, 4);
  assert.ok(!R.sheetMapOk(Object.assign({}, old, { map: 1 })), 'the v1.197.0 map does not go on');
  R.use('wilds');
  const W = R.newSheet('orange', []); assert.equal(W.map, 'wilds'); assert.equal(W.mv, 3);
  // ver 3 (the map check fixes): a ver 2 Wilds sheet gets the 'map was updated' note
  const W2 = R.newSheet('orange', []); W2.mv = 2; assert.ok(!R.sheetMapOk(W2)); assert.equal(R.load(JSON.stringify(W2)), null);
  assert.ok(R.load(R.save(W)));
  R.use('my'); assert.equal(R.load(R.save(W)), null, 'a Wilds sheet loads only on the Wilds map');
});

test('every world: a careful bot game ends after 4 rounds with a score in its bands', () => {
  for (const id of WORLDS) {
    R.use(id);
    let s = 7;
    const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const H = R.newHost(rng), S = R.newSheet('purple', [], { open: H.open });
    while (S.phase !== 'over') {
      while (S.phase === 'play') {
        for (const c of R.hostFlip(H)) R.pick(S, c);
        let ms = R.moves(S);
        while (S.card && ms.length) { R.draw(S, ms[0].link); ms = R.moves(S); }
        if (S.card) R.skip(S);
      }
      R.hostNextRound(H, rng); R.nextRound(S, { open: H.open });
    }
    const F = R.finalScore(S, true);
    assert.ok(F.total > 30 && F.total < 260, id + ' score ' + F.total);
    assert.ok(R.band(F.total).name, id + ' band');
  }
  R.use('my');
});

test('every map: the Zoom box (R.focusBox) holds the ends and the reachable stops, keeps its shape, stays on the map', () => {
  for (const id of R.ALL_IDS) {
    R.use(id);
    const D = R.DATA, S = sheet('blue', [[], [], [], []]);
    R.pick(S, 'Lj');   // the wild: many stops in reach
    for (const card of [null, 'Ld', 'wide']) {
      if (card === 'wide') { const w = R.focusBox(S, 6); assert.ok(R.ends(S).concat(R.moves(S).map((m) => m.to)).every((s0) => { const s = R.MAP.stops[s0]; return s.x >= w[0] && s.x <= w[0] + w[2] && s.y >= w[1] && s.y <= w[1] + w[3]; }), id + ' a box too wide for the map holds the action'); continue; }
      if (card) { S.card = null; R.pick(S, card); }
      for (const asp of [0.68, 1, 1.4]) {
        const b = R.focusBox(S, asp);
        assert.ok(Math.abs(b[2] / b[3] - asp) < 1e-9 || Math.abs(b[2] - D.W - 0.4) < 1e-9 || Math.abs(b[3] - D.H - 0.4) < 1e-9, id + ' shape ' + asp);
        if (b[2] < D.W + 0.4 - 1e-9) assert.ok(b[0] >= -0.7 - 1e-9 && b[0] + b[2] <= D.W - 0.3 + 1e-9, id + ' on the map, x');
        if (b[3] < D.H + 0.4 - 1e-9) assert.ok(b[1] >= -0.7 - 1e-9 && b[1] + b[3] <= D.H - 0.3 + 1e-9, id + ' on the map, y');
        assert.ok(b[2] >= 5 - 1e-9 && b[3] >= 5 - 1e-9, id + ' at least 5 x 5');
        R.ends(S).concat(R.moves(S).map((m) => m.to)).forEach((s0) => {
          const s = R.MAP.stops[s0];
          assert.ok(s.x >= b[0] && s.x <= b[0] + b[2] && s.y >= b[1] && s.y <= b[1] + b[3], id + ' stop ' + s0 + ' in the box');
        });
      }
    }
  }
  R.use('my');
});

test('B maps (v1.212.0): each world has a night map B with its own landmark, start, shape and flyover spots', () => {
  require(path.join(G, 'quests.js'));
  for (const w of R.MAP_IDS) {
    const A = R.MAPS[w], B = R.MAPS[w + 'b'];
    assert.equal(R.mapOf(w, 'A'), w); assert.equal(R.mapOf(w, 'B'), w + 'b'); assert.equal(R.worldOf(w + 'b'), w); assert.equal(R.worldOf(w), w);
    assert.ok(B.night && !A.night && B.side === 'B' && A.side === 'A', w + ' B is the night map');
    assert.equal(B.name, A.name + ' B');
    // the same world: districts, names, hub, rule and its links
    assert.deepEqual(B.districts, A.districts); assert.deepEqual(B.names, A.names); assert.deepEqual(B.hub, A.hub);
    assert.equal(B.rule, A.rule); assert.deepEqual(B.extra || [], A.extra || []); assert.equal(B.barrier, A.barrier);
    // other spots: every landmark but a gate, every start, most flyovers
    A.landmarks.forEach((m, i) => { const n = B.landmarks[i]; assert.equal(n.id, m.id); if (m.excl) assert.deepEqual([n.c, n.r], [m.c, m.r]); else assert.notDeepEqual([n.c, n.r], [m.c, m.r], w + ' ' + m.id + ' moved'); });
    R.COLORS.forEach((c) => assert.notDeepEqual(B.starts[c], A.starts[c], w + ' ' + c + ' start moved'));
    R.use(w); const fa = R.MAP.flys.map((f) => f.x + ',' + f.y);
    R.use(w + 'b'); const fb = R.MAP.flys.map((f) => f.x + ',' + f.y);
    assert.ok(fb.filter((x) => !fa.includes(x)).length >= 4, w + ' B: 4+ flyovers moved');
    assert.equal(R.WORLD, w); assert.equal(R.SIDE, 'B');
    // a B sheet saves and loads on B; the world's quests and their record are shared
    const S = R.newSheet('blue', []);
    assert.equal(S.map, w + 'b'); assert.ok(R.sheetMapOk(S)); assert.ok(R.load(JSON.parse(JSON.stringify(S))));
    assert.deepEqual(R.quests(w + 'b').map((q) => q.id + q.k + q.tier), R.quests(w).map((q) => q.id + q.k + q.tier));   // v1.255.1: same quests, some Night numbers (R.QUESTS_B)
    const rec = {}; R.questsAdd(rec, w + 'b', R.quests(w).slice(0, 1), '2026-12-26');
    assert.deepEqual(R.questCount(rec, w), [1, 8]); assert.deepEqual(R.questCount(rec, w + 'b'), [1, 8]);
  }
  R.use('my');
});
