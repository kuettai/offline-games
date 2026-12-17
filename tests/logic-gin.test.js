// Gin Rummy rules and the computer. Run: node --test tests/logic-gin.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../games/gin/gin.js');

const T = (s) => s.split(' ').map(G.card);
const names = (l) => l.map(G.short).join(' ');

test('gin: card values, names', () => {
  assert.equal(G.value(G.card('AS')), 1);
  assert.equal(G.value(G.card('10H')), 10);
  assert.equal(G.value(G.card('KC')), 10);
  assert.equal(G.name(G.card('QD')), 'Q of diamonds');
  assert.equal(G.deck(7).length, 52);
  assert.deepEqual([...G.deck(7)].sort((a, b) => a - b), [...Array(52).keys()], 'a deck holds each card once');
  assert.deepEqual(G.deck(7), G.deck(7), 'same seed, same deck');
});

test('gin: meld finder', () => {
  assert.ok(G.isMeld(T('7S 7H 7D')) && G.isMeld(T('7S 7H 7D 7C')) && G.isMeld(T('4H 5H 6H 7H')));
  assert.ok(!G.isMeld(T('4H 5H 6D')) && !G.isMeld(T('QS KS AS')) && !G.isMeld(T('7S 7H')), 'mixed suits, K-A wrap, two cards');
  assert.ok(G.isMeld(T('AS 2S 3S')), 'A is low');
  let b = G.best(T('7S 7H 7D 4H 5H 6H 9C 10C JC 3D'));
  assert.equal(b.dw, 3);
  assert.equal(b.melds.length, 3);
  assert.deepEqual(names(b.dead), '3\u2666');
  // The 7 of hearts fits the set and the run: the finder takes the split with the least deadwood.
  assert.equal(G.best(T('7S 7H 7D 4H 5H 6H 8H')).dw, 8, 'set of 7s + run 4-5-6H, 8H loose (not run 4-8H with 7S 7D loose)');
  assert.equal(G.best(T('7S 7D 7H 5H 6H 8H')).dw, 14, 'run 5-8H, 7S 7D loose (not the set with 5 6 8 loose)');
  assert.equal(G.best(T('7S 7D 7H 5H 6H')).dw, 11, 'the set, 5H 6H loose (not run 5-7H with 7S 7D loose)');
});

test('gin: meld finder takes the least deadwood (brute force check)', () => {
  // Small brute force: try every way to split the cards into melds and loose cards.
  const brute = (cards) => {
    let best = G.sum(cards);
    const go = (left, dw) => {
      if (dw >= best && left.length) return;
      best = Math.min(best, dw + G.sum(left));
      for (const m of G.allMelds(left)) if (m.includes(left[0])) go(left.filter((c) => !m.includes(c)), dw);
      if (left.length) go(left.slice(1), dw + G.value(left[0]));
    };
    go(cards, 0);
    return best;
  };
  const r = G.rng(99);
  for (let i = 0; i < 300; i++) {
    // Hands rich in melds: draw from 2 suits and 6 ranks.
    const pool = [];
    for (let s = 0; s < 4; s++) for (let k = 3; k < 9; k++) pool.push(s * 13 + k);
    for (let j = pool.length - 1; j > 0; j--) { const k = Math.floor(r() * (j + 1)); [pool[j], pool[k]] = [pool[k], pool[j]]; }
    const hand = pool.slice(0, 10 + (i % 2));
    const b = G.best(hand);
    assert.equal(b.dw, brute(hand), names(hand));
    assert.equal(b.dw, G.sum(b.dead));
    assert.ok(b.melds.every(G.isMeld));
    assert.equal(b.melds.flat().length + b.dead.length, hand.length);
  }
});

test('gin: lay offs', () => {
  const k = [T('4H 5H 6H'), T('9S 9D 9C')];
  assert.ok(G.fits(k[0], G.card('3H')) && G.fits(k[0], G.card('7H')) && !G.fits(k[0], G.card('8H')));
  assert.ok(G.fits(k[1], G.card('9H')) && !G.fits(T('9S 9D 9C 9H'), G.card('9H')));
  // 7H then 8H: a run grows, so the 8 fits after the 7.
  const d = G.defend(T('7H 8H 9H KS QC 2D 3C JD'), k);
  assert.equal(d.dw, 10 + 10 + 2 + 3 + 10, 'own run 7-8-9H counts 0');
  assert.deepEqual(G.layAll([T('4H 5H 6H')], T('8H 7H')).map((l) => G.short(l[0])), ['7\u2665', '8\u2665'], 'the 8 fits once the 7 is on');
  const d2 = G.defend(T('7H 8H KS QC 2D 3C 9H JD AC 5C'), [T('4H 5H 6H'), T('9S 9D 9C')]);
  assert.equal(d2.dw, 10 + 10 + 2 + 3 + 10 + 1 + 5, 'every heart is laid off or melded: 7H 8H 9H');
  const d3 = G.defend(T('7H 8H KS QC 2D 3C 9H JD AC'), [T('4H 5H 6H'), T('10S 10D 10C')]);
  assert.equal(d3.dw, 10 + 10 + 2 + 3 + 10 + 1);
  // Laying off beats a meld when it frees more: 3H lays off, and 3S 3D stay loose either way.
  const d4 = G.defend(T('3H 2C 9S'), [T('4H 5H 6H'), T('9D 9C 9H')]);
  assert.equal(d4.dw, 2, '3H onto 4-5-6H, 9S onto the 9s');
  assert.equal(d4.lay.length, 2);
});

test('gin: knock, gin and undercut scoring', () => {
  const end = (kh, dh) => {
    const h = { hands: [kh, dh] };
    return G.settle(h, 0);
  };
  let r = end(T('7S 7H 7D 4H 5H 6H 9C 10C JC 3D'), T('KS KH KD AS 4D 6S 9D 2C 2H 8S'));
  assert.equal(r.k.dw, 3);
  assert.equal(r.d.dw, 1 + 4 + 6 + 9 + 2 + 2 + 8);
  assert.equal(r.pts, r.d.dw - 3);
  assert.equal(r.winner, 0);
  r = end(T('7S 7H 7D 4H 5H 6H 9C 10C JC QC'), T('KS KH KD AS 4D 6S 9D 2C 3H 8S'));
  assert.ok(r.gin);
  assert.equal(r.pts, 25 + 1 + 4 + 6 + 9 + 2 + 3 + 8, 'gin: 25 + all of the deadwood, 3H not laid off');
  assert.equal(r.d.lay.length, 0);
  r = end(T('7S 7H 7D 4H 5H 6H 9C 10C JC 2D'), T('KS KH KD QS QH QD AS AH AC AD'));
  assert.ok(r.undercut);
  assert.equal(r.winner, 1);
  assert.equal(r.pts, 25 + 2 - 0);
  // A tie is an undercut too.
  r = end(T('7S 7H 7D 4H 5H 6H 9C 10C JC 5D'), T('KS KH KD QS QH QD AS AH AC 5C'));
  assert.ok(r.undercut && r.pts === 25);
});

test('gin: a hand plays by the rules', () => {
  const h = G.deal(42, 0);
  assert.equal(h.hands[0].length, 10);
  assert.equal(h.hands[1].length, 10);
  assert.equal(h.stock.length, 31);
  assert.equal(h.pile.length, 1);
  assert.equal(h.turn, 1, 'the non-dealer goes first');
  assert.equal(G.discard(h, h.hands[1][0], false), 'turn', 'take a card first');
  const up = h.pile[0];
  assert.equal(G.draw(h, 'pile'), '');
  assert.equal(G.draw(h, 'stock'), 'turn', 'one card a turn');
  assert.equal(G.discard(h, up, false), 'took', 'not the card just taken');
  assert.equal(G.discard(h, h.hands[0][0], false), 'have');
  const big = G.deadwood(h.hands[1]);
  if (big > 20) assert.equal(G.discard(h, h.hands[1][0], true), 'knock', 'no knock over 10');
  assert.equal(G.discard(h, h.hands[1][0], false), '');
  assert.equal(h.turn, 0);
  // Replay from tokens gives the same hand.
  const r = G.replay(42, 0, h.moves);
  assert.deepEqual(r.hands, h.hands);
  assert.equal(r.ok, h.moves.length);
  assert.equal(G.replay(42, 0, ['s', 'x99']).ok, 1, 'a bad token stops the replay');
});

test('gin: stock down to 2 cards is a draw hand', () => {
  const h = G.deal(5, 1);
  let n = 0;
  while (!h.end && n++ < 200) {
    G.draw(h, 'stock');
    // Throw the card just taken: nobody ever knocks.
    G.discard(h, h.hands[h.turn][h.hands[h.turn].length - 1], false);
  }
  assert.ok(h.end && h.end.draw);
  assert.equal(h.stock.length, 2);
  assert.equal(h.end.pts, 0);
});

test('gin: game to 100, game bonus, box bonus', () => {
  const t = G.tally([{ winner: 0, pts: 40 }, { winner: 1, pts: 30 }, { draw: true, winner: -1, pts: 0 }, { winner: 0, pts: 65 }]);
  assert.deepEqual(t.score, [105, 30]);
  assert.ok(t.over);
  assert.equal(t.winner, 0);
  assert.deepEqual(t.bonus.box, [50, 25]);
  assert.deepEqual(t.final, [105 + 100 + 50, 30 + 25]);
  assert.ok(!G.tally([{ winner: 0, pts: 99 }]).over);
});

test('gin: the view hides the other hand and stock cards', () => {
  const h = G.deal(11, 0);
  G.draw(h, 'stock');
  const v0 = G.view(h, 0);
  assert.equal(v0.log[0].c, -1, 'player 0 does not see the stock card player 1 took');
  assert.ok(!('hands' in v0) && !('stock' in v0));
  assert.equal(G.view(h, 1).log[0].c, h.hands[1][10]);
});

test('gin: the computer plays legal moves, in time, at every level', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    let slow = 0;
    for (let s = 1; s <= 12; s++) {
      const h = G.deal(s * 31, s % 2), rand = G.rng(s);
      let n = 0;
      while (!h.end && n++ < 300) {
        const v = G.view(h, h.turn), t0 = Date.now(), a = G.think(v, lv, rand);
        slow = Math.max(slow, Date.now() - t0);
        const why = typeof a === 'string' ? G.draw(h, a) : G.discard(h, a.c, a.knock);
        assert.equal(why, '', lv + ' made an illegal move: ' + JSON.stringify(a));
      }
      assert.ok(h.end, 'the hand ends');
    }
    assert.ok(slow < 500, lv + ': slowest move ' + slow + ' ms');
  }
});

test('gin: Hard beats Easy and Medium over seeded hands', () => {
  const net = (a, b, n) => {
    let p = 0;
    for (let s = 1; s <= n; s++) for (const seat of [0, 1]) {
      const lv = seat ? [b, a] : [a, b], h = G.autoHand(s * 7919, s % 2, lv, G.rng(s));
      if (h.end.winner >= 0) p += (h.end.winner === seat ? 1 : -1) * h.end.pts;
    }
    return p / n / 2;
  };
  const he = net('hard', 'easy', 60), hm = net('hard', 'medium', 60), me = net('medium', 'easy', 60);
  assert.ok(he > 4, 'Hard over Easy: ' + he.toFixed(2) + ' points a hand');
  assert.ok(me > 2, 'Medium over Easy: ' + me.toFixed(2));
  assert.ok(hm > 0, 'Hard over Medium: ' + hm.toFixed(2));
});
