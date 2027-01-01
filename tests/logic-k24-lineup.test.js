// Knights24 party order tests (engine/lineup.js, RPG-RULES 8): the player's rows and places, saved per knight, used at
// the fight start; a knight back from the bench takes their place again; a new knight goes last; old saves unchanged.
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/k24/index.js');
const D = RPG.k24D;
const K24UI = require('../games/rpg/k24/ui/screens.js');
for (const f of require('../games/rpg/k24/ui/files.js')) require('../games/rpg/k24/ui/' + f);

function party5() {   // aled, then four joins through the game's own join (flow.join places them)
  const st = K24UI.fresh(D);
  for (const h of ['hedda', 'ewan', 'tansy', 'rook']) { delete st.seats[h]; K24UI.flow.join(D, st, h); }
  return st;
}
const rows = (st) => RPG.k24Party(st);

test('an old save (no lineup) keeps its rows; join and apply change nothing', () => {
  const st = party5(), before = JSON.stringify(rows(st));
  assert.strictEqual(st.party.length, 5);
  assert.strictEqual(st.lineup, undefined);
  assert.strictEqual(RPG.k24LineupApply(D, st), false);
  assert.strictEqual(JSON.stringify(rows(st)), before);
  const b = RPG.k24StartFight(D, st, 'lowferry_g1');
  assert.deepStrictEqual(b.rows.heroes, rows(st));
});

test('set rows: saved per knight, and the fight starts in them', () => {
  const st = party5();
  const r = RPG.k24SetLineup(D, st, ['ewan', 'aled', 'rook'], ['tansy', 'hedda']);
  assert.deepStrictEqual(r, { ok: true, why: '' });
  assert.deepStrictEqual(st.party, ['ewan', 'aled', 'rook', 'tansy', 'hedda']);
  assert.deepStrictEqual(st.lineup, ['ewan', 'aled', 'rook', 'tansy', 'hedda']);
  assert.deepStrictEqual(st.lineupRow, { ewan: 'front', aled: 'front', rook: 'front', tansy: 'back', hedda: 'back' });
  const back = JSON.parse(JSON.stringify(st));
  const b = RPG.k24StartFight(D, back, 'lowferry_g1');
  assert.deepStrictEqual(b.rows.heroes, { front: ['ewan', 'aled', 'rook'], back: ['tansy', 'hedda'] });
});

test('row rules hold: front 1-3, back 0-2, same knights, not split', () => {
  const st = party5(), was = JSON.stringify(rows(st));
  assert.strictEqual(RPG.k24SetLineup(D, st, [], ['aled', 'hedda']).ok, false);
  assert.strictEqual(RPG.k24SetLineup(D, st, ['aled', 'hedda', 'ewan', 'tansy'], ['rook']).ok, false);
  assert.strictEqual(RPG.k24SetLineup(D, st, ['aled'], ['hedda', 'ewan', 'tansy', 'rook']).ok, false);
  assert.strictEqual(RPG.k24SetLineup(D, st, ['aled', 'hedda'], ['ewan']).ok, false);
  assert.strictEqual(RPG.k24SetLineup(D, st, ['aled', 'hedda', 'ewan'], ['tansy', 'wyn']).ok, false);
  assert.strictEqual(JSON.stringify(rows(st)), was);
  assert.strictEqual(st.lineup, undefined);
  assert.strictEqual(RPG.k24SetLineup(D, st, ['aled', 'hedda'], ['ewan', 'tansy']).ok, false, 'a knight left out');
  const ok = RPG.k24SetLineup(D, st, ['aled'], ['hedda', 'ewan']);
  assert.strictEqual(ok.ok, false);
});

test('bench and back: the knight takes their own row and place again; a new knight goes last', () => {
  const st = party5();
  RPG.k24SetLineup(D, st, ['ewan', 'aled', 'rook'], ['tansy', 'hedda']);
  // Ewan to the bench (Muster), then back (Muster "Add to party" puts him in the first free slot, then the order applies)
  RPG.k24SetParty(D, st, ['aled', 'rook'], ['tansy', 'hedda']); RPG.k24LineupNote(st);
  assert.deepStrictEqual(st.lineup, ['ewan', 'aled', 'rook', 'tansy', 'hedda'], 'the bench keeps his place');
  RPG.k24SetParty(D, st, ['aled', 'rook', 'ewan'], ['tansy', 'hedda']);
  assert.ok(RPG.k24LineupApply(D, st));
  assert.deepStrictEqual(rows(st), { front: ['ewan', 'aled', 'rook'], back: ['tansy', 'hedda'] });
  // Tansy benched, a back-row knight is put in her back-row place: he goes after Hedda; Tansy back later takes the back
  RPG.k24SetParty(D, st, ['ewan', 'aled', 'rook'], ['hedda']); RPG.k24LineupNote(st);
  st.heroes.wyn = JSON.parse(JSON.stringify(st.heroes.hedda));
  RPG.k24SetParty(D, st, ['ewan', 'aled', 'rook'], ['hedda', 'wyn']); RPG.k24LineupApply(D, st);
  assert.deepStrictEqual(rows(st), { front: ['ewan', 'aled', 'rook'], back: ['hedda', 'wyn'] });
});

test('a saved row that is full now: the newest knight moves, the front row is never empty', () => {
  const st = party5();
  RPG.k24SetLineup(D, st, ['ewan', 'aled', 'rook'], ['tansy', 'hedda']);
  st.lineupRow.tansy = 'front'; st.lineupRow.hedda = 'front';
  RPG.k24LineupApply(D, st);
  const r = rows(st);
  assert.strictEqual(r.front.length, 3); assert.strictEqual(r.back.length, 2);
  assert.deepStrictEqual(r.front, ['ewan', 'aled', 'rook']);
  for (const h of ['ewan', 'aled', 'rook', 'tansy', 'hedda']) st.lineupRow[h] = 'back';
  RPG.k24LineupApply(D, st);
  const r2 = rows(st);
  assert.ok(r2.front.length >= 1 && r2.front.length <= 3 && r2.back.length <= 2);
});

test('split groups: no order change; the party before the split comes back', () => {
  const st = party5();
  RPG.k24SetLineup(D, st, ['ewan', 'aled', 'rook'], ['tansy', 'hedda']);
  assert.ok(RPG.k24Split(D, st, [['ewan', 'aled'], ['rook', 'tansy', 'hedda']]).ok);
  assert.strictEqual(RPG.k24SetLineup(D, st, st.formation.front, st.formation.back).ok, false);
  assert.strictEqual(RPG.k24LineupApply(D, st), false);
  RPG.k24Rejoin(st);
  assert.deepStrictEqual(rows(st), { front: ['ewan', 'aled', 'rook'], back: ['tansy', 'hedda'] });
});
