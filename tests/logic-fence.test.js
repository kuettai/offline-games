// Hem In: rules, codes, same code = same board, the runner, win / lose, Undo once, save / load, fair boards.
const test = require('node:test');
const assert = require('node:assert/strict');
const F = require('../games/fence/fence.js');

function blank() { return new Array(F.SIZE).fill(0); }
const idx = (r, c) => r * F.N + c;

test('fence: codes (E- Easy, H- Hard; 5 digits or a yymmdd daily)', () => {
  assert.deepEqual(F.parseCode('e-04213'), { code: 'E-04213', level: 'easy', seed: 4213, daily: false });
  assert.deepEqual(F.parseCode(' H 261208 '), { code: 'H-261208', level: 'hard', seed: 261208, daily: true });
  assert.equal(F.parseCode('H-261308'), null, 'month 13');
  assert.equal(F.parseCode('X-04213'), null);
  assert.equal(F.parseCode('E-123'), null);
  assert.equal(F.dailyCode('hard', new Date(2026, 11, 8)), 'H-261208');
  assert.match(F.randomCode('easy', () => 0.5), /^E-50000$/);
});

test('fence: the 6 hexes around (odd rows sit half a hex right)', () => {
  assert.deepEqual(F.nb(F.MID).slice().sort((a, b) => a - b), [idx(4, 5), idx(4, 6), idx(5, 4), idx(5, 6), idx(6, 5), idx(6, 6)].sort((a, b) => a - b));
  assert.deepEqual(F.nb(idx(4, 5)).slice().sort((a, b) => a - b), [idx(3, 4), idx(3, 5), idx(4, 4), idx(4, 6), idx(5, 4), idx(5, 5)].sort((a, b) => a - b));
  assert.equal(F.nb(0).length, 2, 'a corner of an even row');
  for (let i = 0; i < F.SIZE; i++) for (const j of F.nb(i)) assert.ok(F.nb(j).includes(i), 'neighbours both ways');
  assert.ok(F.isEdge(0) && F.isEdge(idx(5, 10)) && !F.isEdge(F.MID));
});

test('fence: same code = same board; Easy 13 fences, Hard 9; the middle is open', () => {
  const a = F.create('E-04213'), b = F.create('e04213'), h = F.create('H-04213');
  assert.deepEqual(a.start, b.start);
  assert.equal(a.start.length, 13);
  assert.equal(h.start.length, 9);
  assert.equal(a.runner, F.MID);
  assert.ok(!a.start.includes(F.MID));
  assert.notDeepEqual(F.create('E-04214').start, a.start, 'another code, another board');
  // Pinned so a change to the draw is caught (NEVER change it once shipped).
  assert.deepEqual(F.create('E-30517').start, PIN_E);
  assert.deepEqual(F.create('H-261208').start, PIN_H);
});
const PIN_E = [0, 15, 21, 25, 26, 28, 46, 51, 69, 73, 74, 95, 118];
const PIN_H = [2, 7, 37, 48, 51, 74, 78, 81, 120];

test('fence: the runner takes a shortest step to the edge; ties drawn from the code and turn', () => {
  const f = blank();
  // A runner one step from the right edge goes onto it ((4,10), (5,10) or (6,10)).
  for (let seed = 0; seed < 10; seed++) assert.ok(F.isEdge(F.runnerStep(f, idx(5, 9), 'easy', seed, 1)));
  f[idx(4, 10)] = f[idx(5, 10)] = f[idx(6, 10)] = 1;
  const Df = F.distances(f), st9 = F.runnerStep(f, idx(5, 9), 'easy', 1, 1);
  assert.equal(Df.dist[st9], Math.min(...F.nb(idx(5, 9)).filter((j) => !f[j]).map((j) => Df.dist[j])), 'edge fenced: still a shortest step');
  assert.equal(Df.dist[idx(5, 9)], Df.dist[st9] + 1);
  f[idx(4, 10)] = f[idx(5, 10)] = f[idx(6, 10)] = 0;
  // From the middle all 6 sides are 5 steps from some edge: the pick is one of them, and the same every time.
  const s1 = F.runnerStep(f, F.MID, 'easy', 7, 1);
  assert.ok(F.nb(F.MID).includes(s1));
  assert.equal(F.runnerStep(f, F.MID, 'easy', 7, 1), s1);
  const D = F.distances(f);
  assert.equal(D.dist[s1], 4);
  // Fenced all round: no step.
  const g = blank();
  for (const j of F.nb(F.MID)) g[j] = 1;
  assert.equal(F.runnerStep(g, F.MID, 'hard', 1, 1), -1);
});

test('fence: Hard picks the step with the most ways out', () => {
  // Runner at (5,8). Wall most of column 10 so only (5,10)... the right edge hexes; a fence on (4,9) leaves fewer ways via the top.
  const f = blank();
  const at = idx(5, 7);
  f[idx(4, 8)] = 1; f[idx(3, 8)] = 1;  // the upper right side gets narrow
  const D = F.distances(f);
  const open = F.nb(at).filter((j) => !f[j]);
  const min = Math.min(...open.map((j) => D.dist[j]));
  const top = Math.max(...open.filter((j) => D.dist[j] === min).map((j) => D.ways[j]));
  for (let seed = 0; seed < 30; seed++) {
    const s = F.runnerStep(f, at, 'hard', seed, 1);
    assert.equal(D.dist[s], min, 'still a shortest step');
    assert.equal(D.ways[s], top, 'the one with the most ways out');
  }
});

test('fence: win when it cannot step, lose when it reaches the edge', () => {
  // Lose: place far-away fences until it gets out.
  const st = F.create('E-00001');
  let r;
  for (let t = 0; t < 20 && !st.result; t++) {
    const i = [...Array(F.SIZE).keys()].find((j) => F.canPlace(st, j) && F.isEdge(j) && Math.abs(Math.floor(j / F.N) - 5) + Math.abs(j % F.N - 5) > 0);
    r = F.place(st, i);
    assert.ok(r.ok);
  }
  assert.equal(st.result, 'lose');
  assert.ok(F.isEdge(st.runner));
  assert.equal(F.place(st, [...Array(F.SIZE).keys()].find((j) => !st.fence[j] && j !== st.runner)).ok, false, 'no more fences after the end');
  // Win: ring it in by hand.
  const w = F.create('E-00001');
  w.fence = blank(); w.runner = F.MID; w.start = [];
  const ring = F.nb(F.MID);
  for (const j of ring.slice(0, 5)) w.fence[j] = 1;
  const last = ring[5];
  // The runner's only step is `last`; fence it and it cannot step.
  r = F.place(w, last);
  assert.deepEqual([r.ok, r.result, w.result, w.runner], [true, 'win', 'win', F.MID]);
});

test('fence: Undo once a game takes back the fence and the step', () => {
  const st = F.create('H-12345');
  const i = F.botPick(st);
  const before = st.runner;
  F.place(st, i);
  assert.ok(F.canUndo(st));
  assert.ok(F.undo(st));
  assert.deepEqual([st.fence[i], st.runner, st.moves.length, st.undoUsed], [0, before, 0, true]);
  F.place(st, i);
  assert.equal(F.canUndo(st), false, 'only once');
  assert.equal(F.undo(st), false);
});

test('fence: save and load replay to the same game', () => {
  const st = F.create('E-30517');
  for (let t = 0; t < 4; t++) F.place(st, F.botPick(st));
  F.undo(st);
  F.place(st, F.botPick(st));
  const o = JSON.parse(JSON.stringify(F.encode(st)));
  const back = F.decode(o);
  assert.deepEqual([back.runner, back.fence, back.moves, back.undoUsed, back.result], [st.runner, st.fence, st.moves, true, st.result]);
  assert.equal(F.decode({ code: 'E-30517', moves: [F.MID] }), null, 'a fence on the runner does not load');
  assert.equal(F.decode({ code: 'nope', moves: [] }), null);
  assert.equal(F.decode(null), null);
  assert.equal(F.decode({ code: 'E-30517', start: [1, 2, 3], moves: [] }), null, 'a board from another build does not load');
});

test('fence: every board can be won (the bot wins it), 150 codes a level', () => {
  for (const lv of ['easy', 'hard']) {
    let wins = 0, fences = 0;
    for (let s = 0; s < 150; s++) {
      const st = F.create(F.LEVELS[lv].letter + '-' + String((s * 7919 + 13) % 100000).padStart(5, '0'));
      const r = F.botPlay(st);
      if (r.result === 'win') { wins++; fences += r.fences; }
    }
    assert.equal(wins, 150, lv + ': the bot wins every board');
    console.log(`fence ${lv}: bot wins 150/150, ${(fences / wins).toFixed(1)} fences a win`);
  }
});

test('fence: the Easy runner is easier than the Hard one on the same fences', () => {
  // The same start fences, played by the bot against each runner: Hard needs more fences or wins less.
  let easyW = 0, hardW = 0;
  for (let s = 0; s < 60; s++) {
    const base = F.create('E-' + String(s * 131 + 7).padStart(5, '0'));
    const h = F.create('H-' + String(s * 131 + 7).padStart(5, '0'));
    h.fence = base.fence.slice(); h.start = base.start.slice();
    if (F.botPlay(base).result === 'win') easyW++;
    if (F.botPlay(h).result === 'win') hardW++;
  }
  assert.ok(hardW < easyW, `Hard runner is harder: bot wins ${hardW} vs ${easyW} of 60`);
});
