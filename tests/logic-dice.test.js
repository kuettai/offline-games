// Dice Dungeon rules and the shared run-code file (js/run.js). Run: node --test tests/logic-dice.test.js
const test = require('node:test');
const assert = require('node:assert');
const Run = require('../js/run.js');
const D = require('../games/dice/dice.js');
const { sim, bot } = require('../tools/dice-sim.js');

const clone = (o) => JSON.parse(JSON.stringify(o));
function memStore(init) {
  const m = Object.assign({}, init || {});
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m };
}
// A fight in a fresh run on this code: enter the start room.
function fightOn(code, dice) {
  const s = D.newRun(code);
  if (dice) s.dice = dice;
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

test('codes: Dice Dungeon uses R-, daily R-yymmdd', () => {
  assert.equal(D.parseCode('48213').code, 'R-48213');
  assert.equal(D.parseCode('P-48213'), null);
  assert.equal(D.dailyCode(new Date(2026, 11, 4)), 'R-261204');
  assert.equal(D.newRun('nope'), null);
  const s = D.newRun('R-261204');
  assert.ok(s.daily && s.seed === 261204 && s.hp === 24 && s.dice === 4);
  assert.deepEqual(s.gear.map((g) => g.id), ['sword', 'shield', 'cleaver', 'torch']);
});

test('content: 16 gear cards with upgrades, 4 foes a floor + 3 bosses', () => {
  const ids = D.START_GEAR.concat(D.POOL);
  assert.equal(new Set(ids).size, 16);
  for (const id of ids) {
    const c = D.card({ id }), u = D.card({ id, up: true });
    assert.ok(c.name && c.icon && D.cardText({ id }).length, id);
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
      assert.equal(m.types[8], 'boss');
      assert.equal(m.foes[8], D.BOSSES[f - 1]);
      const row = (r) => D.ROWS[r].map((n) => m.types[n]);
      for (let r = 1; r <= 3; r++) assert.ok(row(r).includes('fight'), `seed ${seed} floor ${f} row ${r} has a fight`);
      assert.ok(!row(1).includes('rest'), 'no rest in row 1');
      assert.ok(row(2).filter((t) => t === 'rest').length <= 1);
      assert.ok(row(3).includes('rest'), 'a rest before the boss');
      m.types.forEach((t, n) => {
        if (t === 'fight') assert.ok(D.FLOOR_FOES[f - 1].includes(m.foes[n]));
        else if (t !== 'boss') assert.equal(m.foes[n], null);
      });
    }
    if (JSON.stringify(D.floorMap(seed, 1)) !== JSON.stringify(D.floorMap(seed + 1, 1))) differ++;
  }
  assert.ok(differ > 150, 'codes give different maps: ' + differ);
  // Every path start -> boss is 5 rooms.
  const paths = (n) => (n === 8 ? [[8]] : D.next(n).flatMap((x) => paths(x).map((p) => [n].concat(p))));
  assert.ok(paths(0).every((p) => p.length === 5));
  // Pinned: R-48213 floor 1 and its first rolls never change.
  const m = D.floorMap(48213, 1);
  assert.deepEqual(m.types, ['fight', 'fight', 'fight', 'fight', 'fight', 'fight', 'fight', 'rest', 'boss']);
  assert.deepEqual(m.foes, ['rat', 'goblin', 'slime', 'bat', 'rat', 'goblin', 'slime', null, 'toad']);
  assert.deepEqual(fightOn('R-48213').fight.dice.map((x) => x.v), [4, 1, 6, 3]);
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
  // The same room on another path rolls the same: room 4 reached from 1 or from 2.
  const p1 = D.newRun('R-33333'), p2 = D.newRun('R-33333');
  [p1, p2].forEach((s) => { s.phase = 'map'; s.at = 0; });
  p1.at = 1; p2.at = 2;
  const m = D.floorMap(p1.seed, 1);
  if (m.types[4] === 'fight') {
    D.enter(p1, 4); D.enter(p2, 4);
    assert.deepEqual(p1.fight.dice, p2.fight.dice);
  }
  // Two players on one code see the same first fight.
  assert.deepEqual(fightOn('R-44444').fight, fightOn('R-44444').fight);
});

test('cards: fits, uses a turn, once a fight, and what each does', () => {
  const s = fightOn('R-00001'), f = s.fight;
  f.hp = f.max = 99; f.turnHp = 99;
  f.dice = [6, 3, 5, 2, 4, 1].map((v) => ({ v, on: -1 }));
  const sw = gi(s, 'sword'), sh = gi(s, 'shield'), cl = gi(s, 'cleaver'), to = gi(s, 'torch');
  assert.match(D.why(s, 2, sh), /Shield takes a 1\u20133/);
  assert.match(D.why(s, 1, to), /Torch takes a 6/);
  assert.ok(D.place(s, 2, sw).ok);
  assert.equal(f.hp, 94);
  assert.match(D.why(s, 4, sw), /used this turn/);
  assert.match(D.why(s, 2, cl), /used/, 'a used die');
  D.place(s, 1, sh);
  assert.equal(f.pBlock, 3);
  D.place(s, 4, cl);
  assert.deepEqual(f.dice.slice(-2).map((x) => x.v), [2, 2], 'a 4 cuts into 2 and 2');
  D.place(s, 0, to);
  assert.equal(f.burn, 2);
  // Foe move: burn first, then the hit against your block.
  f.step = 0;
  f.foe = 'rat';
  const ev = D.endTurn(s);
  assert.deepEqual(ev.slice(0, 2).map((e) => e.k), ['burned', 'hurt']);
  assert.equal(f.hp, 92);
  assert.equal(ev[1].blocked, 3);
  assert.equal(s.hp, 24 - 1);
  assert.equal(f.pBlock, 0, 'block is gone after the hit');
  // Once a fight: Torch stays spent next turn.
  f.dice = [{ v: 6, on: -1 }];
  assert.match(D.why(s, 0, to), /once a fight/);
  // Foe guard soaks your hits until its next move.
  f.block = 5;
  f.dice = [{ v: 4, on: -1 }];
  D.place(s, 0, sw);
  assert.equal(f.block, 1);
  assert.equal(f.hp, 92);
});

test('gear pool: each card in a fight', () => {
  const s = fightOn('R-00002'), f = s.fight;
  f.hp = f.max = f.turnHp = 99;
  s.gear = D.POOL.slice(0, 6).map((id) => ({ id, up: false }));
  const at = (id, v) => { f.dice.push({ v, on: -1 }); f.uses = {}; return D.place(s, f.dice.length - 1, gi(s, id)); };
  at('daggers', 3); assert.equal(f.hp, 93);
  at('hammer', 5); assert.equal(f.hp, 85);
  at('spear', 4); assert.equal(f.hp, 79);
  assert.ok(!at('bow', 4).ok, 'Bow takes odd');
  at('bow', 5); assert.equal(f.hp, 72);
  at('buckler', 5); assert.equal(f.pBlock, 5);
  s.hp = 10; at('herbs', 3); assert.equal(s.hp, 14);
  s.gear = D.POOL.slice(6).map((id) => ({ id, up: false }));
  const before = f.dice.length;
  at('coin', 2); assert.equal(f.dice.length, before + 2, 'a new die from Lucky Coin');
  at('stone', 3); assert.equal(f.dice[f.dice.length - 1].v, 4);
  f.uses = {};
  assert.match(D.why(s, (f.dice.push({ v: 6, on: -1 }), f.dice.length - 1), gi(s, 'stone')), /takes a 1\u20135/, 'a 6 cannot go higher');
  at('net', 5); assert.ok(f.stun);
  at('bomb', 6); assert.equal(f.hp, 60);
  s.hp = 10; at('fang', 4); assert.equal(f.hp, 56); assert.equal(s.hp, 12);
  f.pBlock = 0; at('thorns', 2); assert.equal(f.hp, 54); assert.equal(f.pBlock, 2);
  const hp = s.hp, ev = D.endTurn(s);
  assert.equal(ev[0].k, 'stunned'); assert.equal(s.hp, hp, 'the net stops its move');
  // Upgrades.
  s.gear = [{ id: 'sword', up: true }, { id: 'shield', up: true }, { id: 'daggers', up: false }];
  f.dice = [{ v: 4, on: -1 }, { v: 4, on: -1 }, { v: 2, on: -1 }, { v: 2, on: -1 }, { v: 2, on: -1 }]; f.uses = {}; f.hp = 50; f.block = 0;
  D.place(s, 0, 0); assert.equal(f.hp, 45, 'Sword+ deals 4+1');
  assert.ok(D.place(s, 1, 1).ok, 'Shield+ takes a 4');
  D.place(s, 2, 2); D.place(s, 3, 2);
  assert.match(D.why(s, 4, 2), /used twice/);
});

test('foe moves: guard, rage, heal, hex', () => {
  const s = fightOn('R-00003'), f = s.fight;
  f.foe = 'orc'; f.step = 1; f.hp = f.max = f.turnHp = 28;
  D.endTurn(s);
  assert.equal(f.rage, 2);
  assert.equal(D.intent(f).n, 8, 'Smash 6 + 2');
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
  assert.equal(D.incoming(f), 5 + 2, 'Slap 5 + the Roar still on');
});

test('a fight won: points, reward offers the same for everyone, take and drop', () => {
  const s = fightOn('R-55555'), f = s.fight;
  f.hp = 1;
  D.place(s, 0, gi(s, 'sword'));
  assert.equal(s.phase, 'reward');
  assert.deepEqual([s.rooms, s.foes, s.fast], [1, 1, 1]);
  assert.equal(s.won.points, 130);
  assert.equal(s.offer.length, 3);
  // Another player with other gear: gear they have shows as its upgrade.
  const t = fightOn('R-55555');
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
  assert.deepEqual(D.choices(s), [1, 2]);
});

test('rest, chest, boss and the next floor', () => {
  const s = D.newRun('R-66666');
  // Walk to a rest on row 3 by hand.
  const m = D.mapOf(s);
  s.at = m.types[3] !== 'rest' ? 4 : 3;
  s.path[0].push(0, 1, s.at);
  const rest = D.next(s.at).find((n) => m.types[n] === 'rest');
  if (rest != null) {
    s.hp = 5;
    D.enter(s, rest);
    assert.equal(s.phase, 'rest');
    assert.deepEqual(s.offer[0], { t: 'rest', n: 10 });
    assert.ok(s.offer.slice(1).every((o) => o.t === 'up'));
    D.take(s, 0);
    assert.equal(s.hp, 15);
    assert.equal(s.rooms, 1);
  }
  // A boss win: one more die on offer, then floor 2 with a third of lost health back.
  s.phase = 'map'; s.at = 7;
  D.enter(s, 8);
  assert.equal(s.fight.foe, 'toad');
  s.fight.hp = 1; s.hp = 12; s.maxHp = 24;
  D.place(s, s.fight.dice.findIndex((x) => x.on < 0), gi(s, 'sword'));
  assert.equal(s.offer[1].t, 'die');
  D.take(s, 1);
  assert.equal(s.dice, 5);
  assert.equal(s.floor, 2);
  assert.equal(s.hp, 16);
  assert.deepEqual(D.choices(s), [0]);
});

test('score, share text and a pasted result', () => {
  const s = D.newRun('R-261204');
  Object.assign(s, { rooms: 14, foes: 11, fast: 8, hp: 16, elapsed: 21 * 60000 + 14000, cleared: [[0, 1, 3, 6, 8], [0, 2, 4, 7, 8], [0, 1, 4, 6, 8]] });
  s.phase = 'over'; s.over = { won: true, floor: 3, score: D.score(Object.assign({}, s, { over: { won: true } })).total };
  assert.equal(s.over.score, 1840);
  assert.deepEqual(D.score(s).rows.map((r) => r.pts), [700, 660, 320, 160]);
  const text = D.shareText(s);
  assert.equal(text, 'Dice Dungeon \u00b7 Daily Fri 4 Dec\nCode R-261204\nWon \u00b7 1,840 points \u00b7 21:14\nRooms \u25a0\u25a0\u25a0\u25a0\u25a0 \u25a0\u25a0\u25a0\u25a0\u25a0 \u25a0\u25a0\u25a0\u25a0\u25a0');
  assert.deepEqual(D.parseResult('From Ann:\n' + text), { code: 'R-261204', won: true, reached: null, floor: 3, score: 1840, time: '21:14' });
  const l = D.newRun('R-48213');
  l.cleared = [[0, 1, 3], []];
  l.over = { won: false, floor: 1, score: 300 };
  l.cleared[0].push(-1 - 6);
  assert.match(D.shareText(l), /^Dice Dungeon\nCode R-48213\nLost on floor 1 \u00b7 300 points \u00b7 0:00\nRooms \u25a0\u25a0\u25a0\u2715$/);
  assert.equal(D.parseResult(D.shareText(l)).floor, 1);
  // Health counts only on a win.
  const lost = D.newRun('R-48213'); lost.hp = 10; lost.over = { won: false };
  assert.equal(D.score(lost).rows[2].pts, 0);
});

test('the practice fight follows its script to a win in 2 turns', () => {
  const s = D.tutorial(), g = (id) => gi(s, id);
  assert.deepEqual(s.fight.dice.map((x) => x.v), [5, 3, 6, 2]);
  D.place(s, di(s, 5), g('sword'));
  D.place(s, di(s, 3), g('shield'));
  D.place(s, di(s, 6), g('torch'));
  const ev = D.endTurn(s);
  assert.equal(ev.find((e) => e.k === 'hurt').n, 0, 'the Shield blocks the swing');
  assert.equal(s.fight.hp, 5);
  assert.deepEqual(s.fight.dice.map((x) => x.v), [4, 5, 1, 3]);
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
  assert.equal(D.restore(Object.assign(clone(s), { gear: [{ id: 'laser' }] })), null);
  assert.equal(D.restore(Object.assign(clone(s), { phase: 'fight', fight: null })), null);
});

test('a bot run is the same on the same code', () => {
  const a = bot('R-12345'), b = bot('R-12345');
  assert.deepEqual([a.won, a.floor, a.score, a.turns], [b.won, b.floor, b.score, b.turns]);
  assert.deepEqual(a.s.path, b.s.path);
});

test('balance: a simple greedy bot over 100 codes', () => {
  const r = sim(100);
  console.log('bot: win ' + r.winPct + '%, floors cleared ' + r.clearPct.join(' / ') + '%, score ' + r.avgScore + ', turns ' + r.avgTurns);
  assert.ok(r.clearPct[0] >= 90, 'floor 1 is gentle: ' + r.clearPct[0]);
  assert.ok(r.clearPct[1] >= 70 && r.clearPct[1] <= 98, 'floor 2: ' + r.clearPct[1]);
  assert.ok(r.winPct >= 35 && r.winPct <= 85, 'runs won: ' + r.winPct);
});
