// Pip Burrow rules. Run: node --test tests/logic-pipburrow.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../games/pipburrow/burrow.js');
const Bot = require('../tools/pipburrow-bot.js');

// a dice state whose next roll is v
const face = (v) => { for (let a = 1; ; a++) if (B.d6({ dice: a }) === v) return a; };
const CODES = Array.from({ length: 300 }, (_, i) => 'B' + (2000 + i));
const N = B.N;
// a run standing at room c of floor fi, facing d, walking (no fight)
function at(s, fi, c, d) { s.fl = fi; s.at = c; s.face = d == null ? s.face : d; s.phase = 'walk'; s.fight = null; return s; }
function findRoom(f, fn) { for (let c = 0; c < N; c++) if (fn(f.rooms[c], c)) return c; return -1; }
function sideTo(a, b) { for (let d = 0; d < 4; d++) if (B.nb(a, d) === b) return d; return -1; }
// a neighbour of c you can step from into c (an open door into c)
function entryTo(s, c) { for (let d = 0; d < 4; d++) { const n = B.nb(c, d); if (n >= 0 && B.passable(B.door(s, n, B.opp(d)), s.F[s.fl].key) && B.fl(s).rooms[n].kind !== 'turn') return n; } return -1; }

test('pipburrow maze: the same code is the same maze, foes, loot and dice; another code differs', () => {
  const a = B.make('B1007'), b = B.make('B1007'), c = B.make('B1008');
  assert.equal(a, b, 'cached');
  const strip = (m) => JSON.stringify(m.floors.map((f) => [f.door, f.rooms, f.start, f.goal, f.key, f.turn, f.scraps]));
  delete require.cache[require.resolve('../games/pipburrow/burrow.js')];
  const B2 = require('../games/pipburrow/burrow.js');
  assert.equal(strip(B2.make('B1007')), strip(a), 'a fresh load builds the same maze');
  assert.notEqual(strip(c), strip(a));
  const r1 = B.newRun('B1007'), r2 = B.newRun('B1007');
  assert.equal(r1.dice, r2.dice);
  assert.equal(B.cleanCode(' b-1007 '), 'B1007');
  assert.equal(B.cleanCode('!'), '');
  assert.match(B.newRun('').code, /^B\d{4}$/);
});

test('pipburrow maze: 2 floors of 7 x 7, the ladder lands on the same spot, every room reachable, key before the lock', () => {
  for (const code of CODES) {
    const m = B.make(code), [f1, f2] = m.floors;
    assert.equal(f1.W * f1.H, 49);
    assert.equal(f1.start, 0, code + ': floor 1 starts top left');
    assert.equal(f2.start, f1.goal, code + ': floor 2 starts under the ladder');
    for (const f of m.floors) {
      const kinds = f.rooms.map((r) => r.kind);
      assert.equal(kinds[f.start], 'stall'); assert.equal(kinds[f.goal], f.n === 1 ? 'ladder' : 'exit'); assert.equal(kinds[f.key], 'key');
      let locks = 0;
      for (let c = 0; c < N; c++) for (let d = 0; d < 4; d++) if (f.door[c][d] === 2) { locks++; assert.ok(c === f.goal || B.nb(c, d) === f.goal); }
      assert.equal(locks, 2, code + ': one locked door (both sides)');
      // without the key: every room but the locked one; the key room among them
      const noKey = B.reach(f, 0, f.start, false);
      assert.ok(noKey[f.key], code + ': key reachable before the lock');
      assert.ok(!noKey[f.goal], code + ': the ladder / exit is behind the lock');
      assert.ok(B.reach(f, 0, f.start, true)[f.goal]);
      assert.equal(kinds.filter((k) => k === 'chest').length, 4);
      assert.equal(kinds.filter((k) => k === 'spin').length, 3);
      assert.equal(kinds.filter((k) => k === 'scrap').length, 1);
      assert.equal(kinds.filter((k) => k === 'dice').length, 2);
      assert.equal(kinds.filter((k) => k === 'dark').length, f.n === 2 ? 2 : 0);
      assert.equal(kinds.filter((k) => k === 'turn').length, f.n === 2 ? 1 : 0);
      assert.equal(f.flaps.length, 2, code + ': two one-way flaps');
      const foes = f.rooms.filter((r) => r.foe);
      assert.equal(foes.length, f.n === 1 ? 6 : 8);
      assert.equal(foes.filter((r) => r.must && r.foe !== 'gloom').length, f.n === 1 ? 2 : 3, 'every third foe is MUST');
      if (f.n === 2) { assert.equal(f.rooms[f.goal].foe, 'gloom'); assert.ok(f.rooms[f.goal].must); }
      // a room holds one thing: never a foe on loot
      f.rooms.forEach((r) => { if (r.foe && r.foe !== 'gloom') assert.equal(r.kind, ''); });
    }
  }
});

test('pipburrow flaps: one way only, and never a trap (every room can walk back to the start)', () => {
  for (const code of CODES) for (const f of B.make(code).floors) {
    for (const [a, d] of f.flaps) {
      const b = B.nb(a, d);
      assert.equal(f.door[a][d], 3); assert.equal(f.door[b][B.opp(d)], 4);
      assert.ok(B.passable(f.door[a][d], false) && !B.passable(f.door[b][B.opp(d)], true), 'push out, no handle back');
    }
    const rots = f.turn >= 0 ? [0, 1, 2, 3] : [0];
    for (const r of rots) {
      assert.ok(B.fair(f, r), code + ' floor ' + f.n + ' turn ' + r);
      for (let c = 0; c < N; c++) if (c !== f.goal) assert.ok(B.reach(f, r, c, false)[f.start], code + ': room ' + c + ' gets back to the stall');
      assert.ok(B.reach(f, r, f.goal, true)[f.start], code + ': out of the locked room again');
    }
  }
});

test('pipburrow turning room: a quarter turn each time you walk in, you turn with it, its neighbours follow', () => {
  const s = B.newRun('B1007'), f = s.F && B.make('B1007').floors[1], T = f.turn;
  assert.ok(T >= 0);
  at(s, 1, f.start, 0);
  const from = entryTo(s, T);
  assert.ok(from >= 0);
  const d = sideTo(from, T);
  at(s, 1, from, d);
  const before = [0, 1, 2, 3].map((k) => B.door(s, T, k));
  assert.equal(B.go(s).t, 'move');
  assert.equal(s.at, T);
  assert.equal(s.F[1].rot, 1);
  assert.equal(s.face, (d + 1) % 4, 'Pip turns with the room');
  for (let k = 0; k < 4; k++) {
    assert.equal(B.door(s, T, (k + 1) % 4), before[k], 'the doors moved a quarter clockwise');
    assert.equal(B.door(s, B.nb(T, k), B.opp(k)), B.door(s, T, k), 'the neighbour sees the same door');
  }
  // the view and the words agree with the turned room: the door behind Pip is the way back
  const back = (s.face + 2) % 4;
  assert.equal(B.door(s, T, back), 1);
  assert.ok(B.nb(T, back) >= 0, 'the door behind Pip still leads somewhere (maybe a new room)');
  // four entries come back round
  for (let i = 0; i < 3; i++) {
    const e = entryTo(s, T); at(s, 1, e, sideTo(e, T)); B.go(s);
  }
  assert.equal(s.F[1].rot, 0);
  // the auto-map shows the doors as they are now
  s.F[1].known[T] = 15;
  for (let k = 0; k < 4; k++) assert.equal(B.sideShown(s, 1, T, k), B.door(s, T, k));
  // quick travel never goes through it
  const p = B.travelPath(s, f.start);
  if (p) assert.ok(!p.slice(0, -1).includes(T));
});

test('pipburrow spin, dark and walls: what the auto-map learns', () => {
  const s = B.newRun('B1007'), f1 = B.make('B1007').floors[0], f2 = B.make('B1007').floors[1];
  // a normal room: all 4 sides inked on entry
  assert.equal(s.F[0].known[0], 15);
  // spin room: seen, but no sides learnt; the words do not say the facing
  const sp = findRoom(f1, (r) => r.kind === 'spin'), e = entryTo(s, sp);
  at(s, 0, e, sideTo(e, sp)); s.F[0].known = new Array(N).fill(0);
  B.go(s);
  assert.equal(s.at, sp); assert.equal(s.F[0].seen[sp], 1); assert.equal(s.F[0].known[sp], 0);
  assert.match(B.describe(s), /^The needle spins\./); assert.doesNotMatch(B.describe(s), /Facing/);
  // dark room: too dark; a step into a wall is a bump and the map draws it
  const dk = findRoom(f2, (r) => r.kind === 'dark');
  at(s, 1, dk, 0);
  let wall = -1; for (let d = 0; d < 4; d++) if (!B.passable(B.door(s, dk, d), false)) wall = d;
  assert.ok(wall >= 0);
  s.face = wall; s.F[1].known[dk] = 0;
  assert.equal(B.describe(s), 'Too dark. You can still step; a wall is a bump.');
  const r = B.go(s);
  assert.equal(r.t, 'bump'); assert.equal(s.at, dk);
  assert.equal(B.sideShown(s, 1, dk, wall), B.door(s, dk, wall));
  // a plain wall: no move
  at(s, 0, 0, 0); assert.equal(B.go(s).t, 'wall'); assert.equal(s.at, 0);
  // the locked door without the key; with it, it opens
  const g = f1.goal, n = (() => { for (let d = 0; d < 4; d++) if (f1.door[g][d] === 2) return B.nb(g, d); })();
  at(s, 0, n, sideTo(n, g)); s.F[0].key = false;
  assert.equal(B.go(s).t, 'locked');
  s.F[0].key = true;
  const m = B.go(s); assert.equal(m.t, 'move'); assert.ok(m.unlock); assert.equal(s.at, g);
});

test('pipburrow map scraps: pick 1 of 2 strips, it inks a row or column (walls only, not seen)', () => {
  const s = B.newRun('B1007'), f = B.make('B1007').floors[0], c = findRoom(f, (r) => r.kind === 'scrap'), e = entryTo(s, c);
  at(s, 0, e, sideTo(e, c));
  const ev = B.go(s).ev;
  assert.ok(ev.some((x) => x.t === 'scrap')); assert.equal(s.phase, 'scrap');
  assert.equal(B.go(s), null, 'no walking until you pick');
  assert.equal(B.pickScrap(s, 5), null);
  const cells = B.scrapCells(f, 1);
  assert.equal(cells.length, 7);
  assert.ok(cells.every((x) => x % 7 === f.scraps[1].col));
  B.pickScrap(s, 1);
  assert.equal(s.phase, 'walk');
  for (const x of cells) { assert.equal(s.F[0].map[x], 1); for (let d = 0; d < 4; d++) assert.notEqual(B.sideShown(s, 0, x, d), null); }
  assert.ok(cells.filter((x) => x !== c && x !== e).some((x) => !s.F[0].seen[x]), 'a scrap does not count rooms as seen');
  assert.equal(B.make('B1007').floors[0].scraps[0].row != null, true);
  // the chest is used up
  at(s, 0, e, sideTo(e, c)); B.go(s); assert.equal(s.phase, 'walk');
});

test('pipburrow fights: the strip tables, weapons, Pot Lid, Clover', () => {
  assert.deepEqual(B.FOES.grub.strip, ['O1', 'M', 'M', 'H', 'H', 'H']);
  assert.deepEqual(B.FOES.cap.strip, ['O1', 'O1', 'M', 'H', 'H', 'H']);
  assert.deepEqual(B.FOES.moth.strip, ['M', 'O1', 'H', 'O1', 'H', 'H']);
  assert.deepEqual(B.FOES.crab.strip, ['O2', 'O1', 'M', 'M', 'H', 'H']);
  assert.deepEqual(B.FOES.gloom.strip, ['O2', 'O2', 'O1', 'H', 'M', 'H']);
  assert.deepEqual(Object.values(B.FOES).map((f) => f.hp), [2, 3, 2, 4, 10]);
  assert.equal(B.stripSay('crab', 2), '1 lose 2 hearts, 2 lose 1 heart, 3 miss, 4 miss, 5 hit for 2, 6 hit for 2.');
  const s = B.newRun('B1007'), f = B.make('B1007').floors[0];
  const c = findRoom(f, (r) => r.foe === 'cap'), e = entryTo(s, c);
  at(s, 0, e, sideTo(e, c));
  // force the dice: find dice states giving the faces we want
  B.go(s);
  assert.equal(s.phase, 'fight'); assert.equal(s.fight.c, c);
  assert.equal(B.go(s), null, 'cannot walk past');
  s.dice = face(4); let r = B.roll(s);
  assert.equal(r.v, 4); assert.equal(r.hit, 1, 'Twig hits for 1'); assert.equal(s.F[0].hp[c], 2);
  s.dice = face(1); r = B.roll(s); assert.equal(r.ouch, 1); assert.equal(s.hp, 9);
  s.dice = face(3); r = B.roll(s); assert.equal(r.o, 'M'); assert.equal(s.hp, 9); assert.equal(s.F[0].hp[c], 2);
  // Club and Pot Lid
  s.shop = 2; s.fight.lid = true;
  s.dice = face(2); r = B.roll(s); assert.equal(r.blocked, 1); assert.equal(s.hp, 9, 'the Pot Lid stops the first ouch');
  s.dice = face(2); r = B.roll(s); assert.equal(r.ouch, 1, 'only the first'); assert.equal(s.hp, 8);
  s.dice = face(5); r = B.roll(s); assert.ok(r.beaten); assert.equal(r.hit, 2, 'Club hits for 2');
  assert.equal(s.phase, 'walk'); assert.equal(s.coins, 2); assert.equal(s.beaten, 1);
  // Blade 3, Clover: an ouch waits for Take it / Re-roll, once a fight
  assert.equal(B.dmg({ shop: 3 }), 3); assert.equal(B.weapon({ shop: 3 }), 'Blade'); assert.equal(B.weapon({ shop: 0 }), 'Twig');
  const s2 = B.newRun('B1007'), c2 = findRoom(f, (rm) => rm.foe === 'grub'), e2 = entryTo(s2, c2);
  s2.shop = 4; at(s2, 0, e2, sideTo(e2, c2)); B.go(s2);
  assert.ok(s2.fight.clover && s2.fight.lid);
  s2.fight.lid = false;
  s2.dice = face(1); r = B.roll(s2);
  assert.equal(r.t, 'pend'); assert.equal(s2.hp, 10); assert.equal(B.roll(s2), null, 'wait for the choice'); assert.equal(B.canBackOff(s2), false);
  r = B.keep(s2, true); assert.ok(r.reroll); assert.equal(s2.fight ? s2.fight.clover : false, false);
  if (s2.phase === 'fight') { s2.dice = face(1); r = B.roll(s2); assert.equal(r.t, 'roll', 'no second Clover'); assert.equal(r.ouch, 1); }
});

test('pipburrow back off and MUST: back to the room you came from; the foe keeps its lost hearts', () => {
  const s = B.newRun('B1007'), f = B.make('B1007').floors[0];
  const c = findRoom(f, (r) => r.foe && !r.must), e = entryTo(s, c);
  at(s, 0, e, sideTo(e, c)); B.go(s);
  s.F[0].hp[c] = 1;
  assert.ok(B.canBackOff(s));
  const r = B.backOff(s);
  assert.equal(r.to, e); assert.equal(s.at, e); assert.equal(s.phase, 'walk');
  assert.equal(s.face, B.opp(sideTo(e, c)), 'facing away from the foe');
  assert.equal(s.F[0].hp[c], 1, 'the foe keeps its lost hearts');
  s.face = sideTo(e, c); B.go(s);
  assert.equal(s.phase, 'fight'); assert.equal(B.foeOf(s).hp, B.FOES[f.rooms[c].foe].hp);
  assert.equal(s.F[0].hp[c], 1);
  // a MUST foe: no back off
  const m = findRoom(f, (rm) => rm.foe && rm.must), em = entryTo(s, m);
  at(s, 0, em, sideTo(em, m)); B.go(s);
  assert.equal(s.phase, 'fight'); assert.equal(B.canBackOff(s), false); assert.equal(B.backOff(s), null);
  // travel never ends on or passes a living foe
  s.phase = 'walk'; s.fight = null; s.F[0].seen.fill(1);
  assert.equal(B.travelPath(s, m), null);
});

test('pipburrow heart 0: -5 coins, full hearts, wake in the room you came from or any seen room', () => {
  const s = B.newRun('B1007'), f = B.make('B1007').floors[0];
  const c = findRoom(f, (r) => r.foe === 'cap'), e = entryTo(s, c);
  at(s, 0, e, sideTo(e, c)); s.prev = -1; B.go(s);
  assert.equal(s.prev, e);
  s.hp = 1; s.coins = 7; s.F[0].hp[c] = 2;
  let r = null;
  for (let i = 0; i < 50 && s.phase === 'fight'; i++) { s.hp = 1; r = B.roll(s); }
  if (!r.dead) { // that run beat it: try again with a fresh foe and only ouch faces
    s.phase = 'fight'; s.F[0].hp[c] = 3; s.fight = { c, lid: false, clover: false, pend: 0, last: 0 }; s.coins = 7;
    while (!(r && r.dead)) { s.hp = 1; r = B.roll(s); if (s.phase !== 'fight' && !r.dead) { s.phase = 'fight'; s.F[0].hp[c] = 3; s.fight = { c, lid: false, clover: false, pend: 0, last: 0 }; } }
  }
  assert.ok(r.dead); assert.equal(s.phase, 'dead'); assert.equal(s.hp, 10); assert.equal(s.deaths, 1);
  assert.equal(r.lost, Math.min(5, r.lost + s.coins)); assert.ok(s.coins >= 0);
  const left = s.F[0].hp[c];
  assert.ok(left > 0, 'the foe keeps its hearts (not reset)');
  assert.equal(s.wake, e);
  assert.ok(!B.wakeRooms(s).includes(c), 'not in a living foe room');
  assert.equal(B.go(s), null);
  // pick another seen room
  assert.equal(B.wake(s, c), null);
  assert.ok(B.wake(s, 0)); assert.equal(s.at, 0); assert.equal(s.phase, 'walk');
  assert.equal(s.F[0].hp[c], left);
  // the coin loss never goes below 0
  const s2 = B.newRun('B1007'); at(s2, 0, e, sideTo(e, c)); s2.F[0].seen[e] = 1; B.go(s2); s2.coins = 2;
  for (let i = 0; i < 200 && s2.phase === 'fight'; i++) { s2.hp = 1; s2.F[0].hp[c] = 3; r = B.roll(s2); }
  assert.ok(r.dead); assert.equal(s2.coins, 0); assert.equal(r.lost, 2);
  assert.ok(B.wake(s2)); assert.equal(s2.at, e);
});

test('pipburrow stall: 4 upgrades in order, only at the stall, only with the coins', () => {
  assert.deepEqual(B.SHOP.map((x) => [x.id, x.cost]), [['club', 6], ['lid', 5], ['blade', 15], ['clover', 8]]);
  const s = B.newRun('B1007');
  assert.ok(B.atStall(s));
  assert.equal(B.buy(s), null, 'no coins');
  s.coins = 40;
  assert.equal(B.buy(s).id, 'club'); assert.equal(s.coins, 34); assert.equal(B.dmg(s), 2);
  assert.equal(B.buy(s).id, 'lid'); assert.ok(B.has(s, 'lid'));
  assert.equal(B.buy(s).id, 'blade'); assert.equal(B.dmg(s), 3);
  assert.equal(B.buy(s).id, 'clover'); assert.equal(B.buy(s), null, 'all bought');
  assert.equal(s.coins, 6); assert.equal(s.spent, 34);
  const s2 = B.newRun('B1007'); s2.coins = 99; s2.at = 5;
  assert.equal(B.buy(s2), null, 'away from the stall');
  // floor 2 has its own stall where the ladder lands
  const m = B.make('B1007'); s2.fl = 1; s2.at = m.floors[1].start; assert.ok(B.atStall(s2));
});

test('pipburrow Pile Up: 2-6 add, a 1 (not the first roll) drops to 0 and costs a coin, 21 pays, one go per nook', () => {
  const s = B.newRun('B1007'), f = B.make('B1007').floors[0], c = findRoom(f, (r) => r.kind === 'dice');
  assert.equal(B.PILE_GOAL, 21);
  at(s, 0, c, 0); s.coins = 3;
  assert.ok(B.canPile(s)); B.pileStart(s); assert.equal(s.phase, 'pile');
  const want = face;
  s.dice = want(1); let r = B.pileRoll(s); assert.ok(!r.bust, 'the first roll cannot bust'); assert.equal(r.n, 0);
  for (const v of [6, 6, 5]) { s.dice = want(v); r = B.pileRoll(s); }
  assert.equal(r.n, 17);
  s.dice = want(4); r = B.pileRoll(s);
  assert.ok(r.win); assert.equal(r.n, 21); assert.equal(s.coins, 3 + B.PILE_PAY); assert.equal(s.phase, 'walk');
  assert.ok(!B.canPile(s), 'one go per nook');
  // a bust: 0 and a coin; walking away costs nothing
  const c2 = findRoom(f, (rm, i) => rm.kind === 'dice' && i !== c);
  at(s, 0, c2, 0); const before = s.coins; B.pileStart(s);
  s.dice = want(5); B.pileRoll(s); s.dice = want(1); r = B.pileRoll(s);
  assert.ok(r.bust); assert.equal(s.coins, before - 1); assert.equal(s.phase, 'walk'); assert.ok(!B.canPile(s));
  const s3 = B.newRun('B1007'); at(s3, 0, c, 0); s3.coins = 0; B.pileStart(s3); s3.dice = want(6); B.pileRoll(s3); s3.dice = want(1);
  assert.equal(B.pileRoll(s3).lost, 0, 'never below 0 coins');
  const s4 = B.newRun('B1007'); at(s4, 0, c, 0); s4.coins = 2; B.pileStart(s4); B.pileRoll(s4);
  const e = B.pileStop(s4); assert.equal(s4.coins, 2); assert.equal(e.t, 'pilestop'); assert.ok(!B.canPile(s4));
});

test('pipburrow marks: x, ? and walls on both sides of an edge', () => {
  const s = B.newRun('B1007');
  assert.equal(B.cycleMark(s, 0, 8), 'X'); assert.equal(B.cycleMark(s, 0, 8), '?'); assert.equal(B.cycleMark(s, 0, 8), '');
  assert.ok(B.mark(s, 1, 3, 'X')); assert.equal(s.F[1].notes[3], 'X'); assert.ok(!B.mark(s, 1, 3, 'Q'));
  assert.equal(B.markWall(s, 0, 8, 1), true);
  assert.equal(s.F[0].walls[8] >> 1 & 1, 1); assert.equal(s.F[0].walls[9] >> 3 & 1, 1);
  assert.equal(B.markWall(s, 0, 9, 3), false, 'the same edge from the other side rubs it out');
  assert.equal(s.F[0].walls[8], 0);
  assert.equal(B.markWall(s, 0, 0, 0), null, 'the outer edge');
});

test('pipburrow score: rooms + 3 a foe + coins (kept and spent) + 10 Gloom + 10 every room + 10 every foe', () => {
  const s = B.newRun('B1007');
  let sc = B.score(s);
  assert.equal(sc.total, 1, 'one room seen');
  s.coins = 4; s.spent = 6;
  s.F[0].seen.fill(1); s.F[1].seen.fill(1);
  sc = B.score(s);
  assert.equal(sc.rows.find((r) => r.id === 'allrooms').pts, 10);
  assert.equal(sc.total, 98 + 10 + 10);
  const m = B.make('B1007');
  m.floors.forEach((f, fi) => f.rooms.forEach((r, c) => { if (r.foe) s.F[fi].hp[c] = 0; }));
  s.gloom = true;
  sc = B.score(s);
  assert.equal(sc.rows.find((r) => r.id === 'foes').n, 13);
  assert.equal(sc.total, 98 + 13 * 3 + 10 + 10 + 10 + 10);
});

test('pipburrow save: a JSON round trip resumes; a broken or old save is refused', () => {
  const s = B.newRun('B1007');
  B.turn(s, 2); B.go(s);
  const back = B.load(JSON.stringify(s));
  assert.deepEqual(back, JSON.parse(JSON.stringify(s)));
  assert.equal(B.load('{'), null);
  assert.equal(B.load(Object.assign({}, s, { v: 0 })), null, 'an older version');
  assert.equal(B.load(Object.assign({}, s, { v: 2 })), null, 'a newer version');
  assert.equal(B.load(Object.assign({}, s, { at: 99 })), null);
  assert.equal(B.load(Object.assign({}, s, { phase: 'fight', fight: null })), null);
  assert.equal(B.load(Object.assign({}, s, { F: [s.F[0]] })), null);
  assert.equal(B.load(Object.assign({}, s, { code: 'b 1' })), null);
});

test('pipburrow words: the screen reader line says what the view shows', () => {
  const s = B.newRun('B1007');
  const t = B.describe(s);
  assert.match(t, /^Facing (north|east|south|west)\. /);
  assert.match(t, /Left: (a door|wall)\. Right: (a door|wall)\./);
  // agrees with the maze
  const L = (s.face + 3) % 4;
  assert.equal(/Left: a door/.test(t), B.passable(B.door(s, s.at, L), false));
});

test('pipburrow bot: a known seed is won the same way twice; the bot escapes every seed', () => {
  const a = Bot.play('B1007'), b = Bot.play('B1007');
  assert.ok(a.won); assert.deepEqual(a.acts, b.acts); assert.equal(a.score.total, b.score.total);
  let deaths = 0, rooms = 0;
  for (const code of CODES.slice(0, 120)) {
    const r = Bot.play(code);
    assert.ok(r.won, code + ' escaped');
    deaths += r.s.deaths; rooms += r.score.rows[0].n;
  }
  assert.ok(deaths / 120 < 2.5, 'upgrades keep deaths low: ' + deaths / 120);
  assert.equal(rooms / 120, 98, 'every room is reachable');
  // without upgrades it is much harder
  let d2 = 0; for (const code of CODES.slice(0, 40)) d2 += Bot.play(code, { noshop: true }).s.deaths;
  assert.ok(d2 / 40 > 3, 'no upgrades: ' + d2 / 40);
});
