// Pip Defenders rules: setup, paying, exhaust, flip, consequential harm, stages, mess loss, boost,
// chores, rivals, undo, save, and that the greedy bot finishes every matchup.
const test = require('node:test');
const assert = require('node:assert/strict');
const PD = require('../games/pipdefenders/pipdefenders.js');
const Bot = require('../tools/pipdefenders-bot.js');
const { P, E, H, V } = PD.Cards;

const G = (o) => PD.newGame(Object.assign({ hero: 'tin', villain: 'dust', mode: 'std', seed: 7 }, o));
// Put given cards in the hand (replacing it), so a test does not depend on the shuffle.
function hand(S, ids) { S.hand = ids.slice(); return S; }
const idx = (S, id) => S.hand.indexOf(id);

test('pipdefenders: data is whole (every card named in decks and sets exists, art ids set)', () => {
  for (const k in H) {
    const h = H[k];
    assert.ok(h.deck.length >= 24, k + ' deck size');
    h.deck.forEach((c) => assert.ok(P[c], k + ' deck card ' + c));
    [h.rival.minion, h.rival.side, h.chore].concat(h.rival.treach).forEach((c) => assert.ok(E[c], k + ' rival/chore ' + c));
    assert.equal(E[h.chore].ty, 'chore');
  }
  for (const k in V) {
    assert.equal(V[k].stages.length, 3);
    V[k].set.forEach((c) => assert.ok(E[c], k + ' set ' + c));
  }
  PD.Cards.HOUSE.concat(PD.Cards.EXPERT).forEach((c) => assert.ok(E[c], c));
  for (const id in P) { const c = P[id]; assert.ok(c.nm && c.txt && c.art && typeof c.cost === 'number' && /^[bpds]+$/.test(c.res), id); if (c.ty === 'ally') assert.ok(c.sw && c.td && c.hp, id); }
  for (const id in E) assert.ok(E[id].nm && E[id].txt && E[id].art, id);
});

test('pipdefenders: a new game starts on the alter-ego with its hand size; modes pick the stages', () => {
  const S = G();
  assert.equal(S.id.side, 'ae'); assert.equal(S.hand.length, H.tin.ae.hand); assert.equal(S.round, 1);
  assert.deepEqual(S.vil.stages, [0, 1]); assert.equal(S.vil.hp, V.dust.stages[0].hp);
  assert.ok(S.edeck.includes('oilcan'), 'the chore is in the encounter deck');
  assert.ok(!S.edeck.includes('rug'), 'no Expert cards in Standard');
  const X = G({ mode: 'exp' });
  assert.deepEqual(X.vil.stages, [1, 2]); assert.equal(X.vil.hp, V.dust.stages[1].hp);
  PD.Cards.EXPERT.forEach((c) => assert.ok(X.edeck.includes(c), c));
  assert.equal(JSON.stringify(G()), JSON.stringify(G()), 'same seed, same game');
});

test('pipdefenders: pay by discard (cost, icons, Star counts, need, no paying with itself)', () => {
  const S = hand(G(), ['soldier', 'tincan', 'note', 'lance', 'pincush', 'buttonjar']);
  const i = idx(S, 'soldier');
  assert.equal(PD.act(S, { t: 'play', i, pay: [idx(S, 'note')] }).ok, false, '1 icon does not pay 2');
  assert.equal(PD.act(S, { t: 'play', i, pay: [i] }).ok, false, 'a card cannot pay for itself');
  const r = PD.act(S, { t: 'play', i, pay: [idx(S, 'tincan')] });
  assert.ok(r.ok, r.why);
  assert.ok(S.play.some((c) => c.c === 'soldier')); assert.ok(S.discard.includes('tincan')); assert.equal(S.hand.length, 4);
  // Lance Charge needs a Pin (a Star counts) and the hero side.
  S.id.flipped = false; PD.act(S, { t: 'flip' });
  const T = hand(S, ['lance', 'buttonjar', 'pincush', 'note']);
  assert.equal(PD.act(T, { t: 'play', i: 0, pay: [1], target: 'v' }).ok, false, 'Buttons only: no Pin');
  const hp = T.vil.hp;
  assert.ok(PD.act(T, { t: 'play', i: 0, pay: [2], target: 'v' }).ok);
  assert.equal(T.vil.hp, hp - 4);
});

test('pipdefenders: exhaust and flip (once a turn), Swing, Tidy, Rest', () => {
  const S = G();
  assert.equal(PD.act(S, { t: 'swing' }).ok, false, 'no Swing on the alter-ego');
  S.id.hp = 5; assert.ok(PD.act(S, { t: 'rest' }).ok); assert.equal(S.id.hp, 9); assert.ok(S.id.ex);
  assert.equal(PD.act(S, { t: 'rest' }).ok, false, 'used');
  assert.ok(PD.act(S, { t: 'flip' }).ok); assert.equal(S.id.side, 'hero');
  assert.equal(PD.act(S, { t: 'flip' }).ok, false, 'once a turn');
  assert.equal(PD.act(S, { t: 'swing' }).ok, false, 'still used after the flip');
  const T = G(); PD.act(T, { t: 'flip' }); const hp = T.vil.hp;
  assert.ok(PD.act(T, { t: 'swing', target: 'v' }).ok); assert.equal(T.vil.hp, hp - H.tin.hero.swing);
  const U = G(); PD.act(U, { t: 'flip' }); U.main.mess = 5;
  assert.ok(PD.act(U, { t: 'tidy', target: 'main' }).ok); assert.equal(U.main.mess, 5 - H.tin.hero.tidy);
});

test('pipdefenders: allies take their listed harm after Swing or Tidy; harm can break them', () => {
  const S = hand(G(), ['soldier', 'tincan']);
  PD.act(S, { t: 'play', i: 0, pay: [1] });
  const a = PD.allies(S)[0], hp = S.vil.hp;
  assert.ok(PD.act(S, { t: 'aswing', u: a.u, target: 'v' }).ok);
  assert.equal(S.vil.hp, hp - P.soldier.sw[0]); assert.equal(a.hp, P.soldier.hp - P.soldier.sw[1]); assert.ok(a.ex);
  a.ex = false; S.main.mess = 4;
  PD.act(S, { t: 'atidy', u: a.u, target: 'main' });
  assert.equal(S.main.mess, 3); assert.equal(PD.allies(S).length, 0, '2 HP, two harms: it breaks'); assert.ok(S.discard.includes('soldier'));
});

test('pipdefenders: villain phase on each side; blocks; Shield Up; the round ends and all ready', () => {
  // Alter-ego: the villain schemes (+ boost), no attack.
  const S = G(); S.edeck.push('gust'); S.edeck.push('sock');   // boost = Lost Sock (1), then reveal Gust
  const m0 = S.main.mess;
  PD.act(S, { t: 'end' });
  assert.equal(S.phase, 'player'); assert.equal(S.round, 2);
  assert.equal(S.main.mess, m0 + V.dust.main.accel + V.dust.stages[0].sch + 1 + 2, 'accel + scheme + boost + Gust');
  // Hero side: the villain swings, the player blocks with the hero.
  const T = G(); PD.act(T, { t: 'flip' }); T.edeck.push('creak'); T.edeck.push('fluff');   // boost Fluff Pile (0), then Creaky Floor
  PD.act(T, { t: 'end' });
  assert.equal(T.pend && T.pend.k, 'block'); assert.equal(T.pend.dmg, V.dust.stages[0].atk);
  const vhp = T.vil.hp, hp = T.id.hp;
  assert.ok(PD.act(T, { t: 'block', who: 'id' }).ok);
  assert.equal(T.id.hp, hp, 'Block 3 stops the 2; Shield Up gives Tough, which stops Creaky Floor\'s 1');
  assert.equal(T.id.tough, 0, 'the Tough is spent');
  assert.equal(T.vil.hp, vhp - 1, 'Shield Up hits back 1');
  assert.ok(T.id.ex, 'blocking uses the hero for the next turn');
  assert.equal(T.phase, 'player');
});

test('pipdefenders: a stage break brings the next stage (with its effect); the last stage wins', () => {
  const S = G(); PD.act(S, { t: 'flip' });
  S.vil.hp = 2; hand(S, []); S.play.push({ u: 99, c: 'soldier', ex: false, hp: 2 });
  PD.act(S, { t: 'swing', target: 'v' });
  assert.equal(S.vil.at, 1); assert.equal(S.vil.hp, V.dust.stages[1].hp);
  assert.equal(PD.allies(S).length, 0, 'Stomp: 2 to each ally');
  S.vil.hp = 1; S.id.ex = false;
  PD.act(S, { t: 'swing', target: 'v' });
  assert.ok(S.over && S.over.win);
  assert.equal(PD.act(S, { t: 'end' }).ok, false, 'nothing after the end');
  const M = G({ villain: 'mildew', mode: 'exp' }); M.vil.hp = 1; PD.act(M, { t: 'flip' }); PD.act(M, { t: 'swing', target: 'v' });
  assert.equal(M.vil.tough, 1, 'Lady Mildew III comes in Tough');
  const hp = M.vil.hp; M.id.ex = false; PD.act(M, { t: 'swing', target: 'v' }); assert.equal(M.vil.hp, hp, 'Tough stops one hit');
});

test('pipdefenders: a full main scheme loses; HP 0 loses', () => {
  const S = G(); S.main.mess = S.main.max - 1; S.edeck.push('sock');
  PD.act(S, { t: 'end' });
  assert.ok(S.over && !S.over.win && /mess/.test(S.over.why));
  const T = G(); PD.act(T, { t: 'flip' }); T.id.hp = 1; T.edeck.push('sock'); T.edeck.push('bunny');
  PD.act(T, { t: 'end' }); PD.act(T, { t: 'block', who: null });
  assert.ok(T.over && !T.over.win && /HP/.test(T.over.why));
});

test('pipdefenders: boost icons come from the flipped card and go to the encounter discard', () => {
  const S = G(); PD.act(S, { t: 'flip' }); S.edeck.push('sock'); S.edeck.push('sneeze');   // boost Sneeze (2)
  PD.act(S, { t: 'end' });
  assert.equal(S.pend.dmg, V.dust.stages[0].atk + E.sneeze.boost);
  assert.ok(S.edisc.includes('sneeze'));
});

test('pipdefenders: chores: pay 2 to remove for good, or take the effect', () => {
  const S = G(); S.edeck.push('oilcan'); S.edeck.push('sock');   // boost Lost Sock, then the chore
  PD.act(S, { t: 'end' });
  assert.equal(S.pend.k, 'chore');
  hand(S, ['note', 'tidyup', 'buttonjar']);
  assert.equal(PD.act(S, { t: 'chore', pay: [0] }).ok, false, '1 icon is not 2');
  assert.ok(PD.act(S, { t: 'chore', pay: [2] }).ok);
  assert.ok(S.removed.includes('oilcan')); assert.ok(!S.edisc.includes('oilcan'));
  const T = G(); T.edeck.push('oilcan'); T.edeck.push('sock'); PD.act(T, { t: 'end' });
  PD.act(T, { t: 'chore' });
  assert.ok(T.id.noRest); assert.ok(T.edisc.includes('oilcan'));
  T.id.hp = 3; assert.equal(PD.act(T, { t: 'rest' }).ok, false, 'Oil Can: no Rest');
  const N = G({ hero: 'ninja' }); N.edeck.push('ironed'); N.edeck.push('sock'); PD.act(N, { t: 'end' }); PD.act(N, { t: 'chore' });
  assert.ok(N.id.ex, 'Ironed Flat: starts used');
});

test('pipdefenders: Old Grudge brings the rival set once, then surges', () => {
  const S = G(); S.edeck.push('sock'); S.edeck.push('grudge'); S.edeck.push('sock');
  PD.act(S, { t: 'end' });
  assert.ok(S.rivalIn); assert.ok(S.minions.some((m) => m.c === 'rustrat')); assert.ok(S.sides.some((s) => s.c === 'leaky'));
  assert.equal(S.edeck.filter((c) => c === 'drip').length, 2);
});

test('pipdefenders: undo inside the turn, until a draw', () => {
  const S = hand(G(), ['soldier', 'tincan', 'note']);
  const before = JSON.stringify(S.hand);
  PD.act(S, { t: 'play', i: 0, pay: [1] });
  assert.ok(PD.act(S, { t: 'undo' }).ok);
  assert.equal(JSON.stringify(S.hand), before); assert.equal(S.play.length, 0);
  PD.act(S, { t: 'flip' }); PD.act(S, { t: 'flip' });
  assert.equal(S.hist.length, 1);
  const T = G(); PD.act(T, { t: 'flip' }); assert.equal(T.hist.length, 1); PD.act(T, { t: 'undo' });
  assert.ok(PD.act(T, { t: 'power' }).ok);   // Key Turn draws: no undo past it
  assert.equal(T.hist.length, 0); assert.equal(PD.act(T, { t: 'undo' }).ok, false);
  PD.act(T, { t: 'end' }); assert.equal(PD.act(T, { t: 'undo' }).ok, false, 'not after End turn');
});

test('pipdefenders: save round trip, manual villain steps, and valid()', () => {
  const S = G({ hero: 'witch', villain: 'mildew' });
  PD.act(S, { t: 'end' }, { manual: true });
  assert.equal(S.phase, 'villain'); assert.ok(S.vq.length);
  const R = JSON.parse(JSON.stringify(S));
  assert.ok(PD.valid(R));
  while (PD.advance(R)) { /* one step at a time */ }
  if (R.pend) PD.act(R, R.pend.k === 'block' ? { t: 'block', who: null } : { t: 'chore' }, { manual: true });
  while (PD.advance(R)) { /* rest */ }
  PD.run(S); if (S.pend) { PD.act(S, S.pend.k === 'block' ? { t: 'block', who: null } : { t: 'chore' }); }
  assert.equal(R.round, S.round); assert.equal(R.main.mess, S.main.mess, 'step by step = all at once');
  assert.equal(PD.valid({ v: 2 }), false); assert.equal(PD.valid(null), false);
});

test('pipdefenders: the bot finishes every hero x villain x mode (no stuck states)', () => {
  for (const hero of Object.keys(H)) for (const villain of Object.keys(V)) for (const mode of ['std', 'exp']) {
    for (let s = 0; s < 4; s++) {
      const r = Bot.playGame({ hero, villain, mode, seed: 50 + s });
      assert.ok(r.S.over, `${hero}/${villain}/${mode}/${s} ended (${r.why})`);
    }
  }
});
