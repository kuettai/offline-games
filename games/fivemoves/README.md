# Five Moves

A 5 × 5 board where five move cards say how pieces may move.

Folder `games/fivemoves/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone. The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

A 5 × 5 board. Each player has a leader and four pawns, and holds two of
five move cards from our own deck of 16. Play a card to move a piece the way
the card shows, then swap that card for the spare. Win by taking the other
leader or by moving your leader onto their home square. With no legal move you
pass and still swap a card. Deal codes `U-nnnnn` (Enter # or a link), undo,
offer draw, resign, Rotate each turn or Face-to-face (`og.fivemoves.v1`,
`og.fivemoves.settings`). Stats: games, Player 1 wins, Player 2 wins, draws,
longest game.

## Files

```
games/fivemoves/        index.html, fivemoves.css, fivemoves.js (logic), fivemoves-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-fivemoves.test.js  # every card for both players, captures, both wins, swap, pass, pinned deals, 300 random games
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-fivemoves.js /tmp/fivemoves-out /tmp/fivemoves-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
