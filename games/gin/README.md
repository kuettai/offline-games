# Gin Rummy

Two players, one deck. Make sets and runs, then knock. Play the computer (Easy, Medium, Hard) or a friend on one phone.

Folder `games/gin/`, menu group **Card games**. Back to the [main README](../../README.md).
Our own rules code, computer player and card art (inline SVG suits, as FreeCell).

## Rules

| Rule | What it does |
|---|---|
| Deal | 10 cards each, one card face up on the pile, 31 in the stock. The deal swaps each hand; the other player goes first. |
| A turn | Take the top card of the stock or the pile, then throw one on the pile. Not the card you just took from the pile. |
| Set, run | 3-4 of one rank; 3+ in a row in one suit. A is low (A 2 3, never Q K A). |
| Deadwood | Cards in no meld: A 1, 2-10 face value, J Q K 10. |
| Knock | Throw a card leaving 10 or less deadwood. Both lay down; the defender lays off onto the knocker's melds. Knocker scores the gap. |
| Gin | Knock with 0: +25, no lay offs. |
| Undercut | Defender's deadwood is the same or lower: defender scores the gap +25. |
| Draw hand | 2 cards left in the stock and no knock: no score. |
| Game | First to 100: +100 game bonus, then +25 to each player for each hand they won (box bonus). |

Not used: the first-upcard refusal step, big gin, shutout double. Melds and lay offs are worked out for you
(`Gin.best`: least deadwood over every split; `Gin.defend`: own melds plus every set of lay offs, least deadwood).

## Play

- Tap the stock or the pile to take a card (keys S, D). Tap a card to pick it (it lifts), tap it again or the pile to
  throw it, or drag it onto the pile. Knock (key K) throws the picked card and knocks; it reads Gin! at 0.
- The hand is sorted into its best melds (a green line under each), loose cards after. The line under the table shows
  the deadwood, and after a draw the best throw or the picked one.
- No undo, in both modes: the stock is face down, so a take-back would show the next card.
- Two players: a cover ("Pass to Player 2", "Show my hand") hides the table between turns and on reopening. The other
  hand is only ever drawn face down. Both hands are shown at a knock.

## The computer (`Gin.think`, in `gin-worker.js`)

It gets `Gin.view(hand, 1)`: its own cards, the pile and the public log. Stock cards the other player took stay hidden.

| Level | Draw | Throw | Knock |
|---|---|---|---|
| Easy | The pile card only if it makes a meld. | Often the highest loose card, 45% a random loose one. | At 5 or less. |
| Medium | The pile card if it lowers deadwood by 3+ or makes a meld. | Least deadwood, then the highest card. | At 10 or less. |
| Hard | One look ahead: the pile card for sure against the stock card on average (over the unseen cards). | Least deadwood plus the expected deadwood after the next draw, minus cards you took (same rank, next in suit) and plus ranks you passed on. | At 10 or less; with 12 or fewer in the stock, only at 5 or less. |

Seeded play, 600-1000 hands, both seats: Hard about +4 points a hand over Medium and +9 over Easy; Medium about +9
over Easy. `tests/logic-gin.test.js` checks the order on 120 hands. A Hard move takes about 5 ms.

## Save and stats

`og.gin.v1`: mode, level, each hand's seed, dealer and move tokens (`s`, `p`, `x<card>`, `k<card>`); replayed on load.
Stats (`gin`): games, wins vs the computer, best winning margin per level, won and lost per level, two-player games,
hands won, gins, undercuts.

## Tests

`tests/logic-gin.test.js` (meld finder against brute force, deadwood, lay offs, knock / gin / undercut, draw hand,
bonuses, the view, bot legal and in time, Hard beats Easy and Medium) and `tests/e2e-gin.js` (390 + 320, light and dark,
knock panel, game end and stats, save and reload, the pass cover, offline with the worker, 0 outside requests).
