// Logic tests for Tile Crawler (v1.18.0). Run: node --test tests/logic-tile.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const T = require('../games/tile/tile.js');

const at = T.at;
// A bare floor for rule tests: no pits or rocks, stairs far away, foes as given.
function bare(me, foes, extra = {}) {
  const st = T.newRun('P-12345');
  st.me = me; st.pits = []; st.rocks = []; st.bombs = []; st.stairs = at(4, -4);
  st.foes = foes.map((f, i) => Object.assign({ id: i + 1, hp: T.KINDS[f.k].hp, stun: 0, cd: 0 }, f));
  st.nextId = st.foes.length + 1;
  return Object.assign(st, extra);
}
// Pinned once (v1.18.0): changing these means existing codes give other floors.
const PIN_A = '54|8|2.36|38.45.18.21|foot9.foot11';
const PIN_B = '58|1|21.25.33.32|47.7.0.43|foot35.foot22';
const codes = (n) => Array.from({ length: n }, (_, i) => 'P-' + String((i * 7919 + 13) % 100000).padStart(5, '0'));

test('board: radius 4 has 61 tiles, neighbours, distances and lines', () => {
  assert.equal(T.N, 61);
  assert.equal(T.NB[at(0, 0)].filter((n) => n >= 0).length, 6);
  assert.equal(T.NB[at(4, -4)].filter((n) => n >= 0).length, 3);
  assert.equal(T.dist(at(0, 0), at(4, -4)), 4);
  assert.equal(T.dist(at(-4, 4), at(4, -4)), 8);
  assert.equal(T.lineDir(at(0, 0), at(3, 0)), 0);
  assert.equal(T.lineDir(at(0, 0), at(2, 1)), -1);
});

test('codes: parse, daily from the date, random has 5 digits', () => {
  assert.equal(T.parseCode(' p30517 '), 'P-30517');
  assert.equal(T.parseCode('P-261204'), 'P-261204');
  assert.equal(T.parseCode('P-1234'), null);
  assert.equal(T.parseCode('R-30517'), null);
  assert.equal(T.parseCode('P-261399'), null);   // no month 13
  assert.equal(T.dailyCode(new Date(2026, 11, 4)), 'P-261204');
  assert.equal(T.isDaily('P-261204'), true);
  assert.equal(T.isDaily('P-30517'), false);
  assert.equal(T.dayLabel('P-261204'), 'Fri 4 Dec');
  assert.match(T.randomCode(() => 0.000123), /^P-\d{5}$/);
});

test('seeded: the same code gives the same floors and the same run; another code differs', () => {
  for (const c of ['P-30517', 'P-261204', 'P-00000']) {
    for (let f = 1; f <= 8; f++) assert.deepEqual(T.makeFloor(c, f), T.makeFloor(c, f));
  }
  assert.notDeepEqual(T.makeFloor('P-30517', 1), T.makeFloor('P-30518', 1));
  const a = T.botRun('P-30517'), b = T.botRun('P-30517');
  assert.deepEqual({ ...a, started: 0 }, { ...b, started: 0 });
});

test('fair floors, 500 seeds x 8 floors: stairs reachable, nothing hits the start, 3+ safe first steps', () => {
  let worst = 0;
  for (const c of codes(500)) {
    for (let f = 1; f <= 8; f++) {
      const fl = T.makeFloor(c, f);
      worst = Math.max(worst, fl.attempt);
      assert.equal(T.unfair(fl), null, c + ' floor ' + f);
      const wd = T.walkDist(fl.start, fl.pits, fl.rocks);
      if (f < 8) {
        assert.ok(wd[fl.stairs] > 0, 'stairs reachable');
        assert.ok(T.dist(fl.start, fl.stairs) >= 6);
      } else {
        assert.equal(fl.stairs, -1);
        assert.ok(fl.foes.some((x) => x.k === 'boss' && wd[x.at] > 0));
      }
      fl.foes.forEach((x) => assert.ok(T.dist(x.at, fl.start) >= 4, 'foes start 4+ away'));
      const st = T.newRun(c);
      Object.assign(st, { me: fl.start, pits: fl.pits, rocks: fl.rocks, stairs: fl.stairs, foes: JSON.parse(JSON.stringify(fl.foes)), floor: f });
      assert.ok(T.legal(st).some((a) => T.act(st, a).st.hp === st.hp), c + ' floor ' + f + ' has a safe first move');
    }
  }
  assert.ok(worst < 400);
});

test('stab: from next-to-foe to next-to-foe beats it; arriving next to it does not', () => {
  const st = bare(at(0, 1), [{ k: 'foot', at: at(0, 0) }]);
  const r = T.act(st, { t: 'move', to: at(1, 0) });
  assert.equal(r.st.foes.length, 0);
  assert.equal(r.ev[0].how, 'stab');
  assert.equal(r.st.hp, 4);
  const st2 = bare(at(-1, 3), [{ k: 'foot', at: at(1, 0) }]);
  const r2 = T.act(st2, { t: 'move', to: at(0, 2) });     // not next to it yet: no stab
  assert.equal(r2.st.foes.length, 1);
  const st3 = bare(at(0, 2), [{ k: 'foot', at: at(1, 0) }]);
  const r3 = T.act(st3, { t: 'move', to: at(1, 1) });     // arrives next to it: it hits
  assert.equal(r3.st.foes.length, 1);
  assert.equal(r3.st.hp, 3);
});

test('lunge: a step straight at a foe 2 away beats it', () => {
  const st = bare(at(0, 2), [{ k: 'foot', at: at(0, 0) }]);
  const r = T.act(st, { t: 'move', to: at(0, 1) });
  assert.equal(r.st.foes.length, 0);
  assert.equal(r.ev[0].how, 'lunge');
  assert.equal(r.st.hp, 4);
});

test('Brute (foot): hits the 6 around it, danger marks them, it walks closer', () => {
  const st = bare(at(0, 3), [{ k: 'foot', at: at(0, 0) }]);
  const dz = T.danger(st);
  T.NB[at(0, 0)].forEach((n) => assert.equal(dz[n], true));
  assert.equal(dz[at(0, 2)], false);
  const r = T.act(st, { t: 'move', to: at(-1, 3) });
  assert.ok(T.dist(r.st.foes[0].at, r.st.me) < T.dist(at(0, 0), r.st.me));
});

test('Archer: a straight line 2-6 tiles, rocks stop it, next to it is safe', () => {
  const st = bare(at(0, 3), [{ k: 'arch', at: at(0, -1) }]);
  assert.equal(T.canHit(st, st.foes[0], at(0, 1)), true);
  assert.equal(T.canHit(st, st.foes[0], at(0, 4)), true);
  const far = bare(at(0, 4), [{ k: 'arch', at: at(0, -4) }]);
  assert.equal(T.canHit(far, far.foes[0], at(0, 2)), true);    // 6 away
  assert.equal(T.canHit(far, far.foes[0], at(0, 3)), false);   // 7 away
  assert.equal(T.canHit(st, st.foes[0], at(0, 0)), false);
  assert.equal(T.canHit(st, st.foes[0], at(1, 1)), false);
  st.rocks = [at(0, 1)];
  assert.equal(T.canHit(st, st.foes[0], at(0, 2)), false);
  st.rocks = [];
  const r = T.act(st, { t: 'move', to: at(0, 2) });
  assert.equal(r.st.hp, 3);
  assert.equal(r.ev.find((e) => e.e === 'hit').k, 'arch');
});

test('Sapper (bomb): throws next to you with fuse 2; at fuse 1 its 7 tiles are red; then it blows up', () => {
  const st = bare(at(0, 3), [{ k: 'bomb', at: at(0, 0), cd: 0 }]);
  let r = T.act(st, { t: 'move', to: at(1, 2) });
  const tb = r.ev.find((e) => e.e === 'throwbomb');
  assert.ok(tb);
  assert.equal(T.dist(tb.at, r.st.me), 1);
  assert.equal(r.st.bombs[0].fuse, 2);
  assert.equal(T.danger(r.st)[tb.at], false);
  const stay = T.moves(r.st).find((a) => T.dist(a.to, tb.at) === 1);
  r = T.act(r.st, stay);
  assert.equal(r.st.bombs[0].fuse, 1);
  const dz = T.danger(r.st);
  [tb.at].concat(T.NB[tb.at]).forEach((n) => { if (n >= 0) assert.equal(dz[n], true); });
  const inBlast = T.moves(r.st).find((a) => T.dist(a.to, tb.at) <= 1);
  const hp = r.st.hp, r2 = T.act(r.st, inBlast);
  assert.ok(r2.ev.some((e) => e.e === 'bomb'));
  assert.equal(r2.st.hp, hp - 2, 'v1.20.0: a bomb costs 2 hearts');
  assert.equal(r2.ev.find((e) => e.e === 'hit').n, 2);
  const out = T.moves(r.st).find((a) => T.dist(a.to, tb.at) >= 2 && !T.danger(r.st)[a.to]);
  if (out) assert.equal(T.act(r.st, out).st.hp, hp);
});

test('skills: Jump 2 then rest, Toss beats the first foe and is picked up, Shove pushes', () => {
  let st = bare(at(0, 3), [{ k: 'foot', at: at(-3, -1) }]);
  assert.ok(T.leaps(st).length > 0 && T.leaps(st).every((a) => T.dist(a.to, st.me) === 2));
  let r = T.act(st, { t: 'leap', to: at(0, 1) });
  assert.equal(r.st.cd.leap, 4);
  assert.equal(T.leaps(r.st).length, 0);
  st = bare(at(0, 3), [{ k: 'foot', at: at(0, 0) }]);
  r = T.act(st, { t: 'throw', d: 2 });
  assert.equal(r.st.foes.length, 0);
  assert.equal(r.st.spear, at(0, 0));
  assert.equal(T.throws(r.st).length, 0);
  r = T.act(r.st, { t: 'move', to: at(0, 2) });
  r = T.act(r.st, { t: 'move', to: at(0, 1) });
  r = T.act(r.st, { t: 'move', to: at(0, 0) });
  assert.equal(r.st.spear, -1);
  st = bare(at(0, 2), [{ k: 'foot', at: at(0, 1) }], { pits: [at(0, 0)] });
  r = T.act(st, { t: 'bash', d: 2 });
  assert.equal(r.st.foes.length, 0);
  assert.equal(r.ev[0].how, 'pit');
  st = bare(at(0, 2), [{ k: 'foot', at: at(0, 1) }]);
  r = T.act(st, { t: 'bash', d: 2 });
  assert.equal(r.st.foes[0].at, at(0, 0));
  assert.equal(r.st.hp, 4);
  assert.equal(r.st.cd.bash, 3);
});

test('Keeper (boss): 3 blows, calls a Brute every 5 turns, beating it wins', () => {
  const st = bare(at(0, 2), [{ k: 'boss', at: at(0, 0) }], { floor: 8, stairs: -1 });
  let r = T.act(st, { t: 'move', to: at(0, 1) });
  assert.equal(r.st.foes[0].hp, 2);
  assert.equal(r.st.hp, 4);
  r = T.act(r.st, { t: 'move', to: at(1, 0) });
  assert.equal(r.st.foes[0].hp, 1);
  r = T.act(r.st, { t: 'move', to: at(1, -1) });
  assert.equal(r.st.won, true);
  assert.equal(r.st.phase, 'over');
  assert.equal(T.score(r.st).won, 300);
  let s2 = bare(at(-4, 4), [{ k: 'boss', at: at(4, -4) }], { floor: 8, stairs: -1 });
  for (let i = 0; i < 5; i++) s2 = T.act(s2, T.moves(s2)[0]).st;
  assert.ok(s2.foes.some((f) => f.k === 'foot'));
});

test('foes choose the same way every time', () => {
  for (const c of codes(20)) {
    let a = T.newRun(c), b = T.newRun(c);
    for (let i = 0; i < 30 && a.phase === 'play'; i++) {
      const m = T.botPick(a);
      a = T.act(a, m).st; b = T.act(b, m).st;
      assert.deepEqual(a.foes, b.foes);
      assert.deepEqual(a.bombs, b.bombs);
    }
  }
});

test('preview is safe: act never changes the state it is given; illegal moves throw', () => {
  const st = T.newRun('P-30517'), copy = JSON.stringify(st);
  T.legal(st).forEach((a) => T.act(st, a));
  assert.equal(JSON.stringify(st), copy);
  assert.throws(() => T.act(st, { t: 'move', to: st.me }));
});

test('stairs: gift of 1 of 3 from the code, heal or take, then the next floor', () => {
  const st = T.newRun('P-30517');
  st.foes = [];
  st.me = T.NB[st.stairs].find((n) => n >= 0 && T.walkable(st, n));
  const r = T.act(st, { t: 'move', to: st.stairs });
  assert.equal(r.st.phase, 'gift');
  assert.equal(r.st.offer.length, 3);
  assert.equal(new Set(r.st.offer).size, 3);
  assert.equal(r.st.pts[0], 100 + 50 + 40);
  const g = T.takeGift(r.st, r.st.offer[0]);
  assert.equal(g.phase, 'depth');
  assert.equal(T.takeGift({ ...r.st, hp: 2 }, null).hp, 3);
  assert.throws(() => T.takeGift(r.st, 'nope'));
  const n = T.nextFloor(g);
  assert.equal(n.floor, 2);
  assert.equal(n.spear, -1);
  assert.equal(n.me, T.makeFloor('P-30517', 2).start);
  assert.deepEqual(T.floorFoes('P-30517', 8).includes('the Keeper'), true);
});

test('share text (js/run.js format) round-trips through Paste a result', () => {
  const st = T.botRun('P-261204');
  st.elapsed = 83000;
  const txt = T.shareText(st);
  assert.match(txt, /^Tile Crawler · Daily Fri 4 Dec\nCode P-261204\n(Won|Lost on floor \d) · [\d,]+ points · 1:23\n\d+ steps\nDepth [■□]{8}$/);
  const p = T.parseShare(txt);
  assert.equal(p.code, 'P-261204');
  assert.equal(p.floor, T.reached(st));
  assert.equal(p.score, T.score(st).total);
  assert.equal(p.steps, st.steps);
  assert.equal(p.won, !!st.won);
  assert.equal(p.time, '1:23');
  const lost = T.parseShare('Tile Crawler\nCode P-30517\nLost on floor 5 · 1,120 points · 9:05\n96 steps\nDepth ■■■■□□□□');
  assert.deepEqual([lost.code, lost.floor, lost.score, lost.steps, lost.won, lost.time], ['P-30517', 5, 1120, 96, false, '9:05']);
  assert.equal(T.parseShare('hello'), null);
  assert.equal(T.parseShare('Code R-30517\nWon · 5 points · 1:00'), null);   // a Pip Climb code
  assert.equal(T.parseShare('Code P-30517\nLost on floor 9 · 5 points · 1:00'), null);
});

test('codes and floors come from js/run.js: pinned floor 1 of P-30517 and P-261204', () => {
  const pin = (c) => { const f = T.makeFloor(c, 1); return [f.start, f.stairs, f.pits.join('.'), f.rocks.join('.'), f.foes.map((x) => x.k + x.at).join('.')].join('|'); };
  assert.equal(pin('P-30517'), PIN_A);
  assert.equal(pin('P-261204'), PIN_B);
  assert.notEqual(pin('P-00101'), pin('P-000101'));   // a daily and a random code with the same digits differ
});

test('guide: steps advance as each foe is beaten; you cannot lose there', () => {
  let st = T.guideRun();
  assert.equal(st.guide.step, 0);
  assert.ok(st.foes.every((f) => f.sleep));
  assert.ok(T.danger(st).every((d) => !d));
  const seen = {}, steps = new Set([0]);
  for (let i = 0; i < 300 && st.phase === 'play'; i++) {
    seen[st.me] = (seen[st.me] || 0) + 1;
    st = T.act(st, T.botPick(st, seen, true)).st;
    steps.add(st.guide.step);
    assert.ok(st.hp >= 1);
  }
  assert.equal(st.phase, 'guided');
  assert.deepEqual([...steps].sort(), [0, 1, 2, 3, 4]);
});

test('save: restore takes a saved run and refuses junk', () => {
  const st = T.newRun('P-30517');
  assert.deepEqual(T.restore(JSON.parse(JSON.stringify(st))), st);
  assert.equal(T.restore(null), null);
  assert.equal(T.restore({ v: 2 }), null);
  assert.equal(T.restore({ ...st, code: 'X' }), null);
  assert.equal(T.restore({ ...st, phase: 'odd' }), null);
});

test('balance: a one-move-deep bot over 120 seeds, per floor', () => {
  const n = 120, reach = new Array(9).fill(0);
  let wins = 0;
  for (const c of codes(n)) {
    const st = T.botRun(c);
    for (let f = 1; f <= T.reached(st); f++) reach[f]++;
    if (st.won) wins++;
  }
  const pct = reach.slice(1).map((x) => Math.round(100 * x / n));
  console.log('# bot reaches floors 1-8 (%): ' + pct.join(' ') + ' | wins ' + wins + '/' + n);
  assert.equal(pct[0], 100);
  assert.ok(pct[1] >= 95, 'floor 2 is easy to reach');
  for (let f = 1; f < 8; f++) assert.ok(pct[f] <= pct[f - 1]);
  assert.ok(wins / n < 0.6, 'v1.20.0: harder, the bot wins about 40-50% (was 83%)');
  assert.ok(wins / n > 0.3, 'runs can be won');
});

test('v1.20.0 harder: a Sapper throws again the next turn; a bomb at 1 heart ends the run, not below 0', () => {
  assert.equal(T.BOMBER_CD, 1);
  assert.equal(T.BOMB_HIT, 2);
  let st = bare(at(0, 3), [{ k: 'bomb', at: at(0, 0), cd: 0 }]);
  let r = T.act(st, { t: 'move', to: at(1, 2) });
  assert.ok(r.ev.some((e) => e.e === 'throwbomb'));
  const away = T.moves(r.st).find((a) => T.dist(a.to, at(0, 0)) >= 2 && T.dist(a.to, at(0, 0)) <= 4);
  r = T.act(r.st, away);
  assert.ok(r.ev.some((e) => e.e === 'throwbomb'), 'it throws again the very next turn');
  st = bare(at(0, 0), [], { hp: 1 });
  st.bombs = [{ at: at(1, 0), fuse: 1 }];
  r = T.act(st, { t: 'move', to: at(0, 1) });
  assert.equal(r.st.hp, 0);
  assert.equal(r.st.phase, 'over');
  // The guide still spares you from a bomb at 2 hearts or fewer.
  const g = T.guideRun(); g.hp = 2; g.bombs = [{ at: T.NB[g.me][0], fuse: 1 }];
  const step = T.moves(g).find((a) => T.dist(a.to, g.bombs[0].at) <= 1);
  r = T.act(g, step);
  assert.equal(r.st.hp, 2);
  assert.ok(r.ev.some((e) => e.e === 'hit' && e.spared));
});

test('v1.20.0: floors, foes and gifts for existing codes are unchanged (200 codes x 8 floors, pinned)', () => {
  const c = require('crypto').createHash('sha256');
  for (const code of codes(200)) {
    for (let f = 1; f <= 8; f++) {
      const fl = T.makeFloor(code, f);
      c.update(JSON.stringify([code, f, fl.start, fl.stairs, fl.pits, fl.rocks, fl.foes.map((x) => [x.k, x.at])]));
    }
    c.update(JSON.stringify(T.newRun(code) && [1, 2, 3, 4, 5, 6, 7].map((f) => T.offerGifts({ code, floor: f, max: 4, gifts: [] }))));
  }
  assert.equal(c.digest('hex').slice(0, 16), '35d33ebd519690a1', 'same as v1.19.2');
});
