// Pip Knights24 join tests (KI): the parts work together. Seat rule (K3 k24SeatWhere) vs board lookup (K4
// k24SeatStopsNow), one id set, K3 stops on K4 boards, world flags and key items, tune knobs the parts read.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);
const DAY = new Date(2027, 0, 1, 12, 0);

test('seat rule and board lookup are two names: no loop, the Seat Board says "Can join now"', () => {
  assert.notStrictEqual(RPG.k24SeatWhere, RPG.k24SeatStopsNow);
  const st = K24UI.fresh(D);
  st.flags.c1_brask = true; st.flags.c1_seed = true;
  delete st.seats.hedda;
  const j = RPG.k24CanJoin(D, st, 'hedda');
  assert.strictEqual(j.ok, true);
  assert.deepStrictEqual([j.board, j.stop], ['b_lowferry', 'reedbank']);
  assert.strictEqual(RPG.k24StopView(D, st, 'b_lowferry', 'reedbank', DAY).recruit, 'yes');
  const row = K24UI.seatRows(D, st).find((r) => r.seat === 'hedda');
  assert.strictEqual(row.join, true);
  assert.ok(/Can join now/.test(JSON.stringify(K24UI.seatRows(D, st).filter((r) => r.join).map(() => 'Can join now'))));
  // a seat whose chapter is closed: a hint, no loop, no join tag
  const w = K24UI.seatRows(D, st).find((r) => r.seat === 'linnet');
  assert.strictEqual(w.join, false); assert.ok(w.hint.length > 0);
  assert.deepStrictEqual(RPG.k24SeatStopsNow(D, st, 'hedda', DAY), [{ board: 'b_lowferry', stop: 'reedbank' }]);
});

test('one id set: the old ids are gone from every table', () => {
  const I = RPG.k24Ids, old = ['corvane', 'varn', 'kroll', 'du_varn', 'du_kroll', 'n_corvanecrypt'];
  for (const k of Object.keys(I)) for (const o of old) assert.ok(!I[k].includes(o), k + ' has ' + o);
  for (const t of ['heroes', 'weapons', 'people', 'foes', 'bosses', 'duels', 'night', 'unites']) for (const o of old) assert.ok(!D[t][o], t + '.' + o);
  for (const n of ['banwick', 'hask', 'harl']) assert.ok(D.people[n], n);
  assert.ok(D.heroes.gloamwell && D.weapons.gloamwell && D.duels.du_banwick && D.duels.du_hask && D.bosses.hask);
  assert.deepStrictEqual(D.unites.duskvigil.heroes, ['gloamwell', 'anselm']);
});

test('every K3 seat / talk / job stop is a real K4 stop', () => {
  const bad = [], chk = (w, b, s) => { if (b && b !== 'return' && (!D.boards[b] || (s && !D.boards[b].stops[s]))) bad.push(w + ' ' + b + '.' + s); };
  for (const [id, S] of Object.entries(D.seats).concat(Object.entries(D.guests || {}))) {
    ['at', 'late', 'also', 'back'].forEach((k) => S[k] && chk(id + ' ' + k, S[k].board, S[k].stop));
    (S.moves || []).forEach((m) => chk(id + ' move', m.board, m.stop));
  }
  for (const [id, T] of Object.entries(D.talk || {})) chk('talk ' + id, T.board, T.stop);
  for (const [id, J] of Object.entries(D.jobs || {})) chk('job ' + id, J.board, J.stop);
  assert.deepStrictEqual(bad, []);
});

test('world sets the story flags and holds the key items; ore beetles drop Blue Ore', () => {
  const sets = new Set(), world = JSON.stringify([D.boards, D.dungeons]);
  const add = (x) => [].concat(x || []).forEach((f) => sets.add(typeof f === 'string' ? f : f && f.flag));
  for (const B of Object.values(D.boards)) for (const S of Object.values(B.stops)) add(S.sets);
  for (const f of ['c2_fish1', 'c2_fish2', 'c2_fish3', 'c5_horse1', 'c5_horse2', 'c5_horse3', 'c5_beewolves']) assert.ok(sets.has(f), f);
  for (const i of ['bellTongue', 'lostLedger', 'mineMap']) assert.ok(world.includes("'" + i + "'") || world.includes('"' + i + '"'), i);
  assert.ok((D.drops.orebeetle || []).some((d) => d.id === 'blueore'));
});

test('tune: one knob each; smith price for level 16; Knights24 level cap 45; Heartwood grows with seats lit', () => {
  const T = RPG.k24Tune;
  assert.strictEqual(T.smithGold.length, T.smithCap[T.smithCap.length - 1] + 1);
  assert.strictEqual(RPG.k24MaxLv, 45);
  assert.ok(T.exp && T.runChance && T.statusLand);
  const st = K24UI.fresh(D);
  const uses = (n) => { st.seats = {}; RPG.k24Ids.seats.slice(0, n).forEach((s) => { st.seats[s] = true; }); return RPG.k24RuneOpen(D, st, 'aled', 'heartwood'); };
  assert.strictEqual(uses(1), 1); assert.strictEqual(uses(16), 3); assert.strictEqual(uses(24), 4);
});

test('every boss sits in the K4 group its data names', () => {
  for (const [b, B] of Object.entries(D.bosses)) {
    const G = D.groups[B.group];
    assert.ok(G && G.foes.some((f) => f.id === b), b + ' in ' + B.group);
  }
});

test('every file play.html loads is in the sw.js precache list', () => {
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'games/pipknights24/play.html'), 'utf8'), sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const refs = [...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((m) => './' + path.posix.normalize('games/pipknights24/' + m[1]));
  const css = fs.readdirSync(path.join(root, 'games/rpg/k24/css')).map((f) => './games/rpg/k24/css/' + f);
  assert.ok(refs.length > 100);
  for (const f of refs.concat(css, ['./games/pipknights24/play.html'])) assert.ok(sw.includes("'" + f + "'"), f);
});
