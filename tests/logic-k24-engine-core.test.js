// Pip Knights24 engine: duel, party / split / catch-up, Smithy, gear, stats, EXP (OWNER: K1).
const test = require('node:test');
const assert = require('node:assert');

const { RPG, fixture, save } = require('./logic-k24-engine-fixture.js');

test('duel: the DESIGN 6.3 worked example (Rook yields at 4 / 0)', () => {
  const D = fixture(), st = save(); st.heroes.aled.lv = 1;
  const s = RPG.k24DuelStart(D, st, 'du_rook', { bluffs: false });
  assert.deepStrictEqual(s.grit, { me: 5, foe: 5 });
  const want = [[5, 4], [5, 3], [4, 3], [4, 1], [4, 0]];
  ['cut', 'guard', 'cut', 'lunge', 'cut'].forEach((m, i) => {
    const t = RPG.k24DuelTell(D, s);
    assert.ok(t.line);
    RPG.k24DuelRound(D, s, m);
    assert.deepStrictEqual([s.grit.me, s.grit.foe], want[i], 'exchange ' + (i + 1));
  });
  assert.strictEqual(s.over, 'win');
  assert.strictEqual(s.book['Come on, then.'], 'guard');
  RPG.k24DuelSave(st, s);
  assert.strictEqual(st.duelBook.du_rook['Watch my hands.'], 'cut');
  assert.ok(st.flags.duel_du_rook);
});

test('duel: Grit by level, Focus from clashes, Read shows the move, Flash +1', () => {
  assert.strictEqual(RPG.k24DuelGrit(1), 5); assert.strictEqual(RPG.k24DuelGrit(9), 6); assert.strictEqual(RPG.k24DuelGrit(60), 9);
  const D = fixture(), st = save(); st.heroes.aled.lv = 1;
  const s = RPG.k24DuelStart(D, st, 'du_rook');
  RPG.k24DuelRound(D, s, 'lunge'); RPG.k24DuelRound(D, s, 'cut');   // clash, clash
  assert.strictEqual(s.focus, 2);
  assert.ok(RPG.k24DuelRead(s));
  assert.strictEqual(RPG.k24DuelTell(D, s).read, 'guard');
  RPG.k24DuelRound(D, s, 'lunge');   // win 2, focus 1
  assert.strictEqual(s.grit.foe, 3);
});

test('duel: bluffs flag on = line + tic plays the move it beats; off = every line is true', () => {
  const D = fixture(), st = save(); st.heroes.aled.lv = 1;
  const on = RPG.k24DuelStart(D, st, 'du_rook5', { bluffs: true }), off = RPG.k24DuelStart(D, st, 'du_rook5', { bluffs: false });
  for (let i = 0; i < 2; i++) { RPG.k24DuelRound(D, on, 'guard'); RPG.k24DuelRound(D, off, 'guard'); }
  const t = RPG.k24DuelTell(D, on);
  assert.strictEqual(t.line, 'Come on, then.'); assert.strictEqual(t.tic, true); assert.strictEqual(t.ticName, 'wink');
  assert.strictEqual(RPG.k24DuelRound(D, on, 'lunge').foeMove, 'cut');
  assert.strictEqual(RPG.k24DuelTell(D, off).tic, false);
  assert.strictEqual(RPG.k24DuelRound(D, off, 'lunge').foeMove, 'guard');
  assert.strictEqual(RPG.k24DuelStart(D, st, 'du_rook5', {}).bluffs, false, 'default from D.rules.duelBluffs');
});

test('duel: points over 8 rounds, guard mode, poses, lost duel retries at full Grit with the Book kept', () => {
  const D = fixture(), st = save(); st.heroes.aled.lv = 1;
  const p = RPG.k24DuelStart(D, st, 'du_linnet1');
  for (let i = 0; i < 8 && !p.over; i++) RPG.k24DuelRound(D, p, 'guard');
  assert.ok(p.over);
  const g = RPG.k24DuelStart(D, st, 'du_linnet3');
  for (let i = 0; i < 4; i++) RPG.k24DuelRound(D, g, 'cut');
  assert.strictEqual(g.over, 'win');
  const h = RPG.k24DuelStart(D, st, 'du_horne'), t = RPG.k24DuelTell(D, h);
  assert.deepStrictEqual([t.line, t.pose], ['', 'helm tilt']);
  const l = RPG.k24DuelStart(D, st, 'du_rook');
  for (let i = 0; i < 20 && !l.over; i++) RPG.k24DuelRound(D, l, 'guard');
  assert.strictEqual(l.over, 'lose');
  const again = RPG.k24DuelRetry(D, st, l);
  assert.strictEqual(again.grit.me, 5); assert.strictEqual(again.losses, 1);
  assert.ok(Object.keys(again.book).length > 0);
});

test('duel bot: a human-like reader wins Rook within 1-3 tries', () => {
  const D = fixture();
  let tries = 0;
  for (let i = 0; i < 30; i++) { const st = save({ seed: 'd' + i }); st.heroes.aled.lv = 1; const r = RPG.k24BotDuel(D, st, 'du_rook'); assert.ok(r.win); tries += r.tries; }
  assert.ok(tries / 30 <= 3, 'mean tries ' + tries / 30);
});

test('party: any 5 in 3 front / 2 back, Aled not forced, checks; bench catch-up = party level - 1', () => {
  const D = fixture(), st = save();
  assert.strictEqual(RPG.k24SetParty(D, st, [], ['wyn']).ok, false);
  assert.strictEqual(RPG.k24SetParty(D, st, ['ewan', 'rook', 'hedda', 'wyn'], []).why, 'the front row holds 3');
  assert.strictEqual(RPG.k24SetParty(D, st, ['ewan', 'ewan'], []).why, 'ewan is picked twice');
  assert.strictEqual(RPG.k24SetParty(D, st, ['ewan', 'linnet'], []).why, 'linnet has not joined');
  const r = RPG.k24SetParty(D, st, ['ewan', 'rook', 'tansy'], ['hedda', 'wyn']);
  assert.ok(r.ok, r.why);
  assert.deepStrictEqual(st.party, ['ewan', 'rook', 'tansy', 'hedda', 'wyn']);
  assert.deepStrictEqual(r.ups, [{ hero: 'tansy', from: 2, to: 9 }]);
  assert.strictEqual(st.heroes.tansy.lv, 9);
  assert.deepStrictEqual(RPG.k24Party(st), { front: ['ewan', 'rook', 'tansy'], back: ['hedda', 'wyn'] });
  assert.strictEqual(RPG.k24CatchUp(st, 'aled'), 10, 'never lower than now');
});

test('split party into 2-3 groups, switch group, rejoin restores', () => {
  const D = fixture(), st = save();
  assert.strictEqual(RPG.k24Split(D, st, [['aled']]).ok, false);
  assert.strictEqual(RPG.k24Split(D, st, [['aled', 'ewan'], ['ewan']]).ok, false);
  assert.ok(RPG.k24Split(D, st, [['aled', 'hedda'], ['ewan', 'wyn'], ['rook']]).ok);
  assert.deepStrictEqual(st.party, ['aled', 'hedda']);
  assert.deepStrictEqual(st.formation, { front: ['aled'], back: ['hedda'] });
  assert.ok(RPG.k24SplitGo(D, st, 2).ok);
  assert.deepStrictEqual(st.party, ['rook']);
  const b = RPG.k24StartFight(D, st, 'g_rats');
  assert.deepStrictEqual(Object.keys(b.hs), ['rook']);
  RPG.k24Rejoin(st);
  assert.deepStrictEqual(st.party, ['aled', 'ewan', 'rook', 'hedda', 'wyn']);
  assert.strictEqual(st.split, undefined);
});

test('Smithy: gold + materials, cap by smith tier, raises the weapon level and ATK', () => {
  const D = fixture(), st = save();
  let c = RPG.k24SmithCost(D, st, 'aled');
  assert.deepStrictEqual([c.next, c.gold, c.mats, c.ok, c.why], [1, 100, { fenwood: 2 }, false, 'not enough gold']);
  st.gold = 500;
  assert.strictEqual(RPG.k24SmithCost(D, st, 'aled').why, 'needs 2 fenwood');
  st.bag.fenwood = 2;
  const atk0 = RPG.k24HeroStats(D, st, 'aled').atk;
  assert.deepStrictEqual(RPG.k24SmithUp(D, st, 'aled'), { ok: true, why: '', lv: 1 });
  assert.strictEqual(st.gold, 400); assert.strictEqual(RPG.k24BagCount(st, 'fenwood'), 0);
  assert.strictEqual(RPG.k24HeroStats(D, st, 'aled').atk, atk0 + 3);
  st.heroes.aled.wlv = 4; st.gold = 99999;
  assert.strictEqual(RPG.k24SmithCost(D, st, 'aled').why, 'needs a better smith');
  st.smithTier = 1;
  assert.ok(RPG.k24SmithCost(D, st, 'aled').ok);
  st.heroes.aled.wlv = 5;
  assert.strictEqual(RPG.k24SmithCost(D, st, 'aled').why, 'max level');
  assert.strictEqual(RPG.k24SmithCost(D, st, 'ewan').why, 'no weapon');
});

test('gear: slots Head / Body / Shield (some) / 1-2 Acc; equip from the bag; stats include gear and growth', () => {
  const D = fixture(), st = save({ bag: { cap: 1, mail: 1, kite: 2, boots: 1, ring: 1 } });
  assert.deepStrictEqual(RPG.k24GearSlots(D, 'aled'), ['head', 'body', 'acc1']);
  assert.deepStrictEqual(RPG.k24GearSlots(D, 'ewan'), ['head', 'body', 'shield', 'acc1']);
  assert.deepStrictEqual(RPG.k24GearSlots(D, 'rook'), ['head', 'body', 'acc1', 'acc2']);
  assert.strictEqual(RPG.k24Equip(D, st, 'aled', 'shield', 'kite').why, 'no shield for this hero');
  assert.strictEqual(RPG.k24Equip(D, st, 'aled', 'head', 'mail').why, 'goes in body');
  assert.strictEqual(RPG.k24Equip(D, st, 'rook', 'acc1', 'cap').why, 'not an accessory');
  assert.strictEqual(RPG.k24Equip(D, st, 'aled', 'acc1', 'herb').why, 'not an accessory');
  const s0 = RPG.k24HeroStats(D, st, 'ewan');
  assert.strictEqual(s0.atk, 18 + 2 * 9); assert.strictEqual(s0.hp, 70 + 7 * 9);
  assert.ok(RPG.k24Equip(D, st, 'ewan', 'shield', 'kite').ok);
  assert.ok(RPG.k24Equip(D, st, 'ewan', 'body', 'mail').ok);
  assert.ok(RPG.k24Equip(D, st, 'ewan', 'acc1', 'boots').ok);
  const s1 = RPG.k24HeroStats(D, st, 'ewan');
  assert.strictEqual(s1.def, s0.def + 7); assert.strictEqual(s1.spd, s0.spd + 1);
  assert.strictEqual(RPG.k24BagCount(st, 'kite'), 1);
  assert.ok(RPG.k24Equip(D, st, 'ewan', 'shield', null).ok);
  assert.strictEqual(RPG.k24BagCount(st, 'kite'), 2);
  assert.ok(RPG.k24Equip(D, st, 'rook', 'acc2', 'ring').ok);
  assert.strictEqual(RPG.k24HeroStats(D, st, 'rook').pct, 10);
});

test('EXP and levels: the party levels up and gains HP', () => {
  const D = fixture(), st = save(); st.heroes.aled.lv = 1; st.heroes.aled.hp = 60;
  const ups = RPG.k24AddExp(D, st, 50);
  assert.ok(ups.some((u) => u.hero === 'aled' && u.to > 1));
  assert.ok(st.heroes.aled.hp > 60);
});

test('the real k24D loads and its sample fight runs a round', () => {
  const R = require('../games/rpg/k24/index.js'), D = R.k24D;
  const st = { seed: 's', party: ['aled'], heroes: { aled: { lv: 1, exp: 0 } }, flags: {}, bag: {} };
  const b = R.k24StartFight(D, st, 'lowferry_g1');
  assert.strictEqual(b.foes.length, 2);
  const ev = R.k24PlayRound(D, st, b, R.k24BotOrders(D, st, b));
  assert.ok(Array.isArray(ev) && ev.length > 0);
});
