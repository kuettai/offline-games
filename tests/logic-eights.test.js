// Crazy Eights rules and computer players. Run: node --test tests/logic-eights.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../games/eights/eights.js');

// A card from its name: card('7H') is the 7 of hearts.
const card = (t) => 'SHDC'.indexOf(t.slice(-1)) * 13 + ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'].indexOf(t.slice(0, -1));
// A made-up game: hands, the top card, then the stock (drawn first = first named).
function made(hands, top, opts, stockFirst) {
  const st = E.create(hands.length, opts || {}, 3);
  st.hands = hands.map((h) => h.map(card));
  st.pile = [card(top)];
  const used = new Set([].concat(...st.hands, st.pile, (stockFirst || []).map(card)));
  st.stock = [];
  for (let c = 0; c < 52; c++) if (!used.has(c)) st.stock.push(c);
  (stockFirst || []).slice().reverse().forEach((t) => st.stock.push(card(t)));
  st.suit = E.suit(st.pile[0]); st.turn = 0; st.drew = 0; st.phase = 'play';
  return st;
}

test('eights: deal 7 each for 2 players, 5 each for 3 or 4; no 8 to start; every card once', () => {
  for (let seed = 1; seed <= 300; seed++) {
    for (const n of [2, 3, 4]) {
      const st = E.create(n, {}, seed);
      assert.ok(st.hands.every((h) => h.length === (n === 2 ? 7 : 5)));
      assert.notEqual(E.rank(E.top(st)), 8, 'the start card is never an 8');
      assert.equal(st.suit, E.suit(E.top(st)));
      assert.ok(E.valid(st));
    }
  }
  assert.deepEqual(E.create(2, {}, 9).hands, E.create(2, {}, 9).hands, 'same seed, same deal');
});

test('eights: legal plays are the same suit, the same rank, or an 8', () => {
  const st = made([['5C', '7H', '8S', 'KD', '9S'], ['2D']], '7C');
  assert.deepEqual(E.legal(st).map(E.name).sort(), ['5 of clubs', '7 of hearts', '8 of spades'].sort());
  assert.equal(E.play(st, card('KD')), 'fit');
  assert.equal(E.play(st, card('2D')), 'card', 'not in your hand');
  assert.equal(E.play(st, card('7H')), '');
  assert.equal(st.suit, 1); assert.equal(st.turn, 1); assert.equal(E.top(st), card('7H'));
});

test('eights: an 8 names the suit the next player must follow', () => {
  const st = made([['8S', '3C', '10C'], ['4H', '6D', 'AC']], '7H');
  assert.equal(E.play(st, card('8S')), '');
  assert.equal(st.phase, 'suit');
  assert.equal(st.turn, 0, 'still your turn until you name a suit');
  assert.equal(E.play(st, card('3C')), 'phase');
  assert.equal(E.pickSuit(st, 3), '');
  assert.equal(st.suit, 3); assert.equal(st.turn, 1); assert.equal(st.phase, 'play');
  assert.deepEqual(E.legal(st).map(E.name), ['A of clubs'], 'only a club (or an 8) fits now, not an 8-rank match');
  // An 8 as your last card ends the round at once: no suit to name.
  const s2 = made([['8D'], ['4H']], '7H');
  assert.equal(E.play(s2, card('8D')), '');
  assert.equal(s2.phase, 'round');
});

test('eights: draw until one fits (default), only when none fits', () => {
  const st = made([['2S', '3S'], ['4D']], '7H', {}, ['9S', 'KD', '5H', 'QH']);
  const fit = made([['7S'], ['4D']], '7H');
  assert.equal(E.draw(fit), 'fits', 'no drawing while a card fits');
  assert.ok(E.canDraw(st));
  assert.equal(E.draw(st), ''); assert.equal(E.draw(st), '');
  assert.equal(E.draw(st), '');
  assert.equal(st.hands[0].length, 5);
  assert.equal(E.draw(st), 'fits', 'the 5 of hearts fits: stop drawing');
  assert.equal(st.turn, 0, 'still your turn');
  assert.ok(st.lacks[0][1], 'you drew on hearts: the others know you have none');
  assert.equal(E.play(st, card('5H')), '');
  assert.ok(!st.lacks[0][1]);
});

test('eights: draw 1 then pass (option)', () => {
  const st = made([['2S', '3S'], ['4D']], '7H', { draw: 'one' }, ['9S', 'QH']);
  assert.ok(!E.canPass(st));
  assert.equal(E.draw(st), '');
  assert.equal(E.draw(st), 'draw', 'one card only');
  assert.ok(E.canPass(st));
  assert.equal(E.pass(st), '');
  assert.equal(st.turn, 1);
  // If the drawn card fits you may play it.
  const s2 = made([['2S'], ['4D']], '7H', { draw: 'one' }, ['QH']);
  E.draw(s2);
  assert.equal(E.play(s2, card('QH')), '');
});

test('eights: an empty stock takes the pile under the top card; nothing left: pass; all pass: blocked', () => {
  const st = made([['2S'], ['4D']], '7H');
  st.pile = st.stock.splice(0, st.stock.length).concat(st.pile);   // all but the hands on the pile
  const below = st.pile.length - 1;
  E.draw(st);
  assert.equal(st.pile.length, 1);
  assert.equal(st.stock.length, below - 1);
  assert.equal(E.top(st), card('7H'));
  assert.ok(E.valid(st));
  // Two players, nothing fits for either, nothing to draw.
  const x = made([['2S', 'KS'], ['3S']], '7H');
  x.stock = []; x.pile = [card('7H')];
  assert.ok(!E.canDraw(x) && E.canPass(x));
  assert.equal(E.pass(x), '');
  assert.equal(x.turn, 1);
  assert.equal(E.pass(x), '');
  assert.equal(x.phase, 'round');
  assert.equal(x.result.winner, 1, '3 points beats 12');
  assert.ok(x.result.blocked);
});

test('eights: scoring: the others add their cards left (8 = 50, faces 10, A = 1, pips); to 100, lowest wins', () => {
  assert.equal(E.points(card('8C')), 50);
  assert.equal(E.points(card('KD')), 10); assert.equal(E.points(card('JS')), 10); assert.equal(E.points(card('QH')), 10);
  assert.equal(E.points(card('AH')), 1); assert.equal(E.points(card('7S')), 7); assert.equal(E.points(card('10D')), 10);
  const st = made([['5C'], ['8D', 'KS', '3H'], ['AH', '2D']], '7C');
  E.play(st, card('5C'));
  assert.equal(st.phase, 'round');
  assert.deepEqual(st.result.add, [0, 63, 3]);
  assert.deepEqual(st.scores, [0, 63, 3]);
  assert.equal(E.nextRound(st), '');
  assert.equal(st.round, 2); assert.equal(st.turn, 1, 'the next player starts the next round');
  // To 100: someone reaches it, lowest total wins.
  const g = made([['5C'], ['8D', 'KS']], '7C', { to: 100 });
  g.scores = [80, 45];
  E.play(g, card('5C'));
  assert.equal(g.phase, 'game');
  assert.equal(g.result.game, 0);
  // One round: the round winner wins the game.
  const one = made([['5C'], ['2D']], '7C', { to: 0 });
  E.play(one, card('5C'));
  assert.equal(one.phase, 'game'); assert.equal(one.result.game, 0);
});

test('eights: computer moves are always legal, every level, 2-4 players', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    for (const n of [2, 3, 4]) {
      for (let seed = 1; seed <= 60; seed++) {
        const st = E.simGame(Array(n).fill(lv), { to: 100, draw: seed % 2 ? 'until' : 'one' }, seed);
        assert.equal(st.phase, 'game', lv + ' ' + n + ' seed ' + seed);
        assert.ok(E.valid(st));
        assert.ok(st.scores.some((x) => x >= 100));
      }
    }
  }
});

test('eights: Hard keeps its 8s and names its longest suit', () => {
  const st = made([['8S', '5C', 'KC', '2C'], ['4H', '6D']], '7C');
  const m = E.botMove(st, 'hard', () => 0.5);
  assert.equal(m.t, 'play');
  assert.notEqual(E.rank(m.c), 8, 'a club is played, the 8 is kept');
  assert.equal(m.c, card('KC'), 'the high club goes first');
  const s2 = made([['8S', '5D', 'KD', '2H'], ['4H', '6S']], '7C');
  const m2 = E.botMove(s2, 'hard', () => 0.5);
  assert.equal(m2.c, card('8S'));
  assert.equal(m2.s, 2, 'diamonds: its longest suit');
  const none = made([['2S', '3S'], ['4H']], '7H');
  assert.deepEqual(E.botMove(none, 'hard'), { t: 'draw' });
});

test('eights: over seeded games Hard beats Easy, and Medium beats Easy', () => {
  const rate = (a, b, N) => {
    let w = 0;
    for (let s = 1; s <= N; s++) if (E.simGame([a, b], { to: 0 }, s).result.game === 0) w++;
    return w / N;
  };
  const he = rate('hard', 'easy', 600), me = rate('medium', 'easy', 600), ee = rate('easy', 'easy', 600);
  assert.ok(he > 0.57, 'Hard v Easy ' + he);
  assert.ok(me > 0.55, 'Medium v Easy ' + me);
  assert.ok(ee > 0.42 && ee < 0.58, 'Easy v Easy is even ' + ee);
  // To 100 too: Hard wins most games against an Easy player.
  let w = 0;
  for (let s = 1; s <= 200; s++) if (E.simGame(['hard', 'easy'], { to: 100 }, s).result.game === 0) w++;
  assert.ok(w / 200 > 0.6, 'Hard v Easy to 100 ' + w / 200);
});
