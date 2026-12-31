// Pip Knights24 roam screens (K6-C): board, duel, cut, voidenter helpers (pure parts, no DOM).
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);
const R = K24UI.roam, DK = K24UI.duelKit, CK = K24UI.cutKit;
const has = () => true;   // every screen exists after the K6 merge

test('roam screens register', () => {
  for (const n of ['board', 'duel', 'cut', 'voidenter']) assert.strictEqual(typeof K24UI.screens[n].open, 'function', n);
});

test('board: real K4 boards, stand-in only for an empty id', () => {
  assert.strictEqual(R.dFor(D, 'b_lowferry').preview, false);
  const fb = R.dFor(D, 'b_nope'); assert.strictEqual(fb.preview, true); assert.ok(fb.D.boards.b_nope.stops.a);
  assert.strictEqual(D.boards.b_nope, undefined, 'shadow D never writes the real one');
});

test('board: layout keeps every stop inside the board, side strips run wide', () => {
  for (const id of Object.keys(D.boards)) {
    const B = D.boards[id], G = R.geo(B);
    for (const s of Object.keys(B.stops)) { const c = G.xy(B.stops[s]); assert.ok(c[0] >= 0 && c[0] <= G.W && c[1] >= 0 && c[1] <= G.H, id + ' ' + s); }
  }
  assert.strictEqual(R.geo(D.boards.b_fenedge).W, 640);
  assert.strictEqual(R.style(D.boards.b_void), 'V');
});

test('board: night clock forces, night-only stops show only at night', () => {
  assert.strictEqual(R.night(R.date('1')), true);
  assert.strictEqual(R.night(R.date('0')), false);
  const st = K24UI.demo(D, 'ch3');
  const day = R.stops(D, st, 'b_fenedge', R.date('0'), 'reedgate').map((x) => x.id);
  const night = R.stops(D, st, 'b_fenedge', R.date('1'), 'reedgate').map((x) => x.id);
  assert.ok(!day.includes('crypt')); assert.ok(night.includes('crypt'));
});

test('board: a locked path names who opens it', () => {
  const st = K24UI.demo(D, 'ch1'); delete st.flags.c1_seed;
  const lk = R.lockTo(D, st, 'b_lowferry', 'brask', 'fenroad', R.date('0'));
  assert.ok(lk && lk.hint && lk.whoName === 'Hedda');
});

test('board: Go maps stops to screens', () => {
  const st = K24UI.demo(D, 'ch1'), d = R.date('0');
  RPG.k24EnterBoard(D, st, 'b_lowferry');
  const f = R.action(D, st, 'b_lowferry', 'reeds', d, has);
  assert.strictEqual(f.screen, 'fight5'); assert.strictEqual(f.args.group, 'lowferry_g1'); assert.strictEqual(f.args.back.screen, 'board');
  const e = R.action(D, st, 'b_lowferry', 'fenroad', d, has);
  assert.strictEqual(e.screen, 'board'); assert.strictEqual(e.args.board, 'b_fenedge');
  const c = R.action(D, st, 'b_lowferry', 'landing', d, has); assert.ok(c.rest);
  assert.match(R.lootLine({ items: ['herb'], gold: 20 }), /20 gold/);
});

test('duel: K1 rounds are real (preview resolver stays off); K3 bluff.at becomes a visible tic', () => {
  const st = K24UI.demo(D, 'ch2'), s = RPG.k24DuelStart(D, st, 'du_brask', { bluffs: false });
  const r = RPG.k24DuelRound(D, s, 'lunge');
  assert.strictEqual(DK.stub(r), false);
  assert.strictEqual(DK.dFor(D, 'du_brask').stand, false);
  const g = DK.dFor(D, 'du_sedge', true), Q = D.duels.du_sedge;
  const s2 = RPG.k24DuelStart(g.D, st, 'du_sedge', { bluffs: true }); RPG.k24DuelRound(g.D, s2, 'cut'); RPG.k24DuelRound(g.D, s2, 'guard');
  const T = RPG.k24DuelTell(g.D, s2); assert.strictEqual(T.tic, true); assert.strictEqual(DK.hint(T, s2).tag, 'Tic');
  const r3 = RPG.k24DuelRound(g.D, s2, 'guard'); assert.strictEqual(r3.foeMove, Q.script[2], 'the true move is kept');
  assert.strictEqual(DK.dFor(D, 'du_sedge', false).D, D, 'bluffs off: real data as written');
});

test('duel: preview resolver plays the triangle to an end', () => {
  const s = { id: 'du_brask', ex: 1, grit: { me: 5, foe: 4 }, focus: 0 };
  let r; for (let i = 0; i < 6 && !s.over; i++) r = DK.previewRound(D, s, 'lunge');
  assert.ok(s.over); assert.strictEqual(r.preview, true);
});

test('cut: ch1_open has a preview cut and talk lines; set steps apply', () => {
  const S = CK.cutFor(D, 'ch1_open'); assert.ok(S && S.layers.length && S.stills.length === 3);
  for (const L of S.layers) { const id = L.art.split(':')[0].split('.'); assert.strictEqual(typeof CK.ART[id[0]][id[1]], 'function', L.art); }
  assert.ok(CK.talk(D, 'ch1_open').length >= 1);
  const st = K24UI.fresh(D); CK.finish(D, st, 'ch1_open'); assert.ok(st.flags.c1_start || RPG.k24SceneEnd);
});
