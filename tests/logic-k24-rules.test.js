// Pip Knights24: RPG-RULES.md (owner, 2027-01-01) rules 1, 2, 5, 6 and 7. Rule 3 (towns) is in logic-k24-towns.test.js,
// rule 4 (dungeon room maps) in logic-k24-dgmap.test.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs'), path = require('path');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D, T = RPG.k24Tune;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);
const R = K24UI.roam;
const src = (f) => fs.readFileSync(path.join(__dirname, '../games/rpg/k24', f), 'utf8');
const fresh = () => { const st = K24UI.fresh(D); st.ch = 'ch1'; return st; };

test('rule 1: the Book is one tap away on boards, in dungeons and in towns', () => {
  assert.strictEqual(typeof K24UI.screens.book.open, 'function');
  assert.match(src('ui/board.js'), /K24UI\.bookBtn\(/, 'board top bar');
  assert.match(src('ui/town.js'), /K24UI\.topBook\(/, 'town top bar');
  assert.match(src('ui/dungeon.js'), /K24UI\.topBook\(|K24UI\.bookBtn\(/, 'dungeon top bar');
  const st = fresh(); st.duelBook = { du_brask: { 'Steady, steady...': 'guard', tic: true } };
  const du = K24UI.bookDuels(D, st);
  assert.strictEqual(du.length, 1); assert.deepStrictEqual(du[0].lines, [{ tell: '"Steady, steady..."', move: 'guard' }]);
});

test('rule 2: every battle item says what it does, short and long, in battle and in the bag', () => {
  for (const id of Object.keys(D.items)) {
    const I = K24UI.itemInfo(D, id);
    assert.ok(I.short.length > 4, id + ' short'); assert.ok(I.long.length > I.short.length, id + ' long');
  }
  assert.strictEqual(K24UI.itemInfo(D, 'herb').short, 'Heal 30 HP, one ally');
  assert.strictEqual(K24UI.itemInfo(D, 'mintleaf').short, 'Heal 50 HP, whole party');
  assert.match(K24UI.itemInfo(D, 'downfeather').short, /Wake a fallen ally at 30% HP/);
  assert.match(src('ui/fight5.js'), /K24UI\.itemInfo\(D, id\)/, 'battle item list uses the item text');
  assert.match(src('ui/fight5-menu.js'), /data-info=/, 'battle item list has an info button');
  const st = fresh(); st.bag = { herb: 2, iron: 1 };
  const bag = K24UI.bookBag(D, st);
  assert.deepStrictEqual(bag.map((r) => r.id), ['herb', 'iron']);
  assert.ok(bag.every((r) => r.short && r.long));
});

// a coarse picture of a board: which cells of a 4 x 4 grid hold stops, plus its box shape
function sig(B) {
  const G = R.geo(B), cells = new Array(16).fill(0);
  Object.values(B.stops).forEach((S) => { cells[Math.min(3, Math.floor(S.y / 25)) * 4 + Math.min(3, Math.floor(S.x / 25))] = 1; });
  return { box: G.W + 'x' + G.H, cells };
}
test('rule 5: every route board has its own shape; no two chapters look alike', () => {
  const ids = Object.keys(D.boards), shapes = ids.map((b) => D.boards[b].shape);
  ids.forEach((b, i) => assert.ok(shapes[i], b + ' has a shape'));
  assert.strictEqual(new Set(shapes).size, ids.length, 'shapes are all different: ' + shapes.join(', '));
  // boards in the same box: the 4 x 4 stop picture differs in at least 3 cells, or the links differ in kind (loop vs tree)
  const loops = (B) => B.edges.length - Object.keys(B.stops).length + 1;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
    const A = D.boards[ids[i]], B = D.boards[ids[j]], a = sig(A), b = sig(B);
    if (a.box !== b.box) continue;
    const diff = a.cells.reduce((n, c, k) => n + (c !== b.cells[k]), 0);
    assert.ok(diff >= 3 || loops(A) !== loops(B), ids[i] + ' vs ' + ids[j] + ': ' + diff + ' cells differ');
  }
  // the next chapter's first board is never the same box and shape as the last one's
  const order = ['ch1', 'ch2', 'ch3', 'ch4', 'ch5', 'void', 'ch6', 'ch7', 'ch8', 'ch9'];
  for (let i = 1; i < order.length; i++) {
    const prev = (D.chapters[order[i - 1]] || {}).boards || [], next = (D.chapters[order[i]] || {}).boards || [];
    if (!prev.length || !next.length) continue;
    assert.notStrictEqual(D.boards[prev[prev.length - 1]].shape, D.boards[next[0]].shape, order[i]);
  }
});

test('rule 5: stops keep room between them (tap targets do not overlap)', () => {
  for (const id of Object.keys(D.boards)) {
    if (id === 'b_landmap') continue;   // the paper land map is unchanged (K4)
    const B = D.boards[id], G = R.geo(B), P = Object.keys(B.stops).map((s) => G.xy(B.stops[s]));
    for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) assert.ok(Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) >= 55, id);
  }
});

test('rule 5: stop names do not sit on another stop or another name (board label rule of ui/board.js)', () => {
  for (const [id, B] of Object.entries(D.boards)) {
    if (id === 'b_landmap') continue;
    const G = R.geo(B), L = Object.entries(B.stops).map(([s, S]) => { const c = G.xy(S), w = (S.name || s).length * 7 + 6, ly = c[1] > G.H - 70 ? -31 : 37;
      return { s, c, box: [c[0] - w / 2, c[1] + ly - 11, c[0] + w / 2, c[1] + ly + 3] }; });
    const hit = (a, r) => a[0] < r[2] && a[2] > r[0] && a[1] < r[3] && a[3] > r[1];
    for (const x of L) for (const y of L) {
      if (x === y) continue;
      assert.ok(!hit(x.box, [y.c[0] - 20, y.c[1] - 20, y.c[0] + 20, y.c[1] + 20]), id + ': ' + x.s + ' name on ' + y.s);
      assert.ok(!(x.s < y.s && hit(x.box, y.box)), id + ': ' + x.s + ' and ' + y.s + ' names touch');
    }
  }
});

test('rule 6: a camp heals once, then needs 3 won fights or a new chapter', () => {
  const st = fresh(), key = RPG.k24CampKey('b_lowferry', 'landing'), h = st.party[0] || Object.keys(st.heroes)[0];
  delete st.rest;   // an old save has no rest part: every camp is ready
  assert.strictEqual(RPG.k24CampReady(D, st, key).ok, true);
  st.heroes[h].hp = 1;
  assert.strictEqual(RPG.k24CampUse(D, st, key).ok, true);
  assert.ok(st.heroes[h].hp > 1, 'healed');
  st.heroes[h].hp = 1;
  assert.deepStrictEqual(RPG.k24CampUse(D, st, key), { ok: false, left: T.campWins });
  assert.strictEqual(st.heroes[h].hp, 1, 'no second free heal');
  assert.match(RPG.k24CampLine(D, st, key), /3 more won fights/);
  const a = R.action(D, st, 'b_lowferry', 'landing', new Date(2027, 0, 1, 12), () => true);
  assert.ok(!a.rest && /fire is low/.test(a.toast), 'the board camp does not rest');
  RPG.k24CountWin(st); RPG.k24CountWin(st);
  assert.strictEqual(RPG.k24CampReady(D, st, key).left, 1);
  RPG.k24CountWin(st);
  assert.strictEqual(RPG.k24CampReady(D, st, key).ok, true, 'ready after 3 wins');
  RPG.k24CampUse(D, st, key); st.ch = 'ch2';
  assert.strictEqual(RPG.k24CampReady(D, st, key).ok, true, 'ready in the next chapter');
  // a real won fight counts
  const st2 = fresh(); const w0 = RPG.k24RestState(st2).wins;
  RPG.k24FinishFight(D, st2, { group: 'lowferry_g1', foes: [], over: 'win' });
  assert.strictEqual(RPG.k24RestState(st2).wins, w0 + 1);
  // every rest spot on a board is a camp under this rule; inns cost gold
  assert.ok(T.innMin > 0 && T.innGold > 0);
});

test('rule 7: a fight stop is a must-fight once, then 30% per pass, with a fought mark', () => {
  const st = fresh(), date = new Date(2027, 0, 1, 12);
  assert.strictEqual(T.passFight, 0.3);
  assert.strictEqual(RPG.k24PassFight(D, st, 'b_lowferry', 'reeds', 0.99), true, 'first time always');
  assert.strictEqual(R.quietPass(D, st, 'b_lowferry', 'reeds', date, 0.99), false);
  RPG.k24Won(D, st, 'b_lowferry', 'reeds');
  assert.strictEqual(RPG.k24Fought(st, 'b_lowferry', 'reeds'), true);
  assert.strictEqual(R.quietPass(D, st, 'b_lowferry', 'reeds', date, 0.29), false, 'roll under 30%: a fight');
  assert.strictEqual(R.quietPass(D, st, 'b_lowferry', 'reeds', date, 0.31), true, 'roll over 30%: quiet');
  assert.match(R.kindLine(D, st, 'b_lowferry', 'reeds', { kind: 'fight' }), /Fought/);
  let n = 0; for (let i = 0; i < 1000; i++) if (!R.quietPass(D, st, 'b_lowferry', 'reeds', date, (i + 0.5) / 1000)) n++;
  assert.strictEqual(n, 300);
  assert.match(src('ui/board.js'), /k24b-fought/, 'the board draws a fought mark');
  // a boss stop is not a plain fight stop
  assert.strictEqual(R.quietPass(D, st, 'b_foghollow', 'stagden', date, 0.99), false);
});
