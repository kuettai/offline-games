# Crazy Eights

Match the top card's suit or rank; 8s are wild and name a suit. First to play every card wins the round.
Against 1-3 computer players (Easy, Medium, Hard) or a friend on one phone.

Folder `games/eights/`, menu group **Card games**. Back to the [main README](../../README.md).
The old public-domain shedding game; our own rules code and card art (inline SVG suits, as FreeCell).
No special cards beyond the 8.

## Rules

| Part | Rule |
|---|---|
| Deal | 1 deck. 2 players: 7 cards each; 3 or 4 players: 5 each. The top of the stock starts the pile (an 8 goes back in) |
| Play | One card of the asked suit or the top card's rank, or any 8 |
| 8 | Wild: name a suit. The next player must play that suit, or an 8. An 8 as your last card just ends the round |
| No card fits | Draw until one fits (default), or Draw 1: draw one, play it if it fits, else Pass. You only draw when no card fits |
| Stock empty | The pile under its top card is shuffled into a new stock. Nothing left to draw and no card fits: Pass |
| Blocked | Everyone passes with nothing to draw: the fewest points wins the round |
| Points | When a hand is empty, the others add their cards left: 8 = 50, J Q K = 10, A = 1, 2-10 = the number |
| Game | To 100 (default): when someone reaches 100, the lowest score wins. Or One round |

The next round starts with the next player. Rounds use the game's own random (mulberry32, its state in the save).

## Computer players (`eights.js` botMove, no DOM)

| Level | Plays | Names after an 8 |
|---|---|---|
| Easy | Any card that fits, at random | A random suit |
| Medium | A normal card first, from its longest suit; an 8 only when stuck | Its longest suit |
| Hard | As Medium, but dumps high cards first, likes a suit the next player had to draw on (`lacks`), plays an 8 early when the next player is down to 1-2 cards | Its longest suit, then one the next player lacks |

A player who draws when a suit is asked has none of it (draws stop at the first card that fits): every
player sees that, and Hard uses it. Seeded games, 2 players, one round (600 each, `tests/logic-eights.test.js`):
Hard and Medium win about 63% against Easy; Easy against Easy about 50%.

## Screen

- The table: the other players (name, card backs, cards left, score; the one to play underlined), the
  stock (tap to draw) and the pile, with a suit chip when an 8 named one.
- The line under it says whose turn it is and what fits. Your hand below is sorted by suit, 8s last.
  Cards that fit sit up; the rest sit lower and grey. Tap one to play, or drag it to the pile.
  A big hand wraps into rows; each card shows at least 44 px.
- Draw (turns into Pass when that is the move), New game (the box: computer or a friend, 1-3 computers,
  level, Draw till one fits / Draw 1, To 100 / One round; the last choices kept in `og.eights.settings`).
- Computers play one step every 0.7 s (0.25 s with reduced motion); cards slide from the hand or a fan
  to the pile and from the stock (no slide with reduced motion).
- Round end: a box with each player's round points and total; Next round, or New game when the game ends.
  See table closes it: the bar then shows Next round and Scores (the box again) instead of Draw; at game end, Scores and
  New game. A reload between rounds opens the box again.

**2 players on one phone:** after each turn a full cover, "Pass to Player 2", with what was just played,
the top card and both counts. The hand is not in the page under the cover. "I'm Player 2" shows that
player's hand. A reload under the cover stays covered.

Save `og.eights.v1`: `{ v, mode, level, g (the whole game), cover, rec }`. Stats `eights`: played, won vs
the computer, win %, streaks, wins by level, 2-player games. Menu Continue: "vs computer, Round 2".

## Files

```
games/eights/   index.html (suit symbols, boxes), eights.css, eights.js (rules, bots, sims), eights-ui.js
```

## Tests

```sh
node --test tests/logic-eights.test.js   # deal, legal plays, 8 suit pick, draw rules, stock reshuffle, blocked round, scoring, bots legal, Hard/Medium beat Easy
NODE_PATH=/path/to/node_modules E2E_PORTS=8700-8799 node tests/e2e-eights.js <outDir>
# New game box, tap / bad tap, computer reply, 8 + suit box, draw until / draw 1 + Pass, reload, round + game end,
# stats, 2-player cover (hand gone, reload), 390 + 320 fit and 44 px, dark, menu card, precache, offline
```
