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
`og.fivemoves.settings`). **Face-to-face** (on by default since v1.22.0 when
nothing is saved; a saved choice is kept): Player 2's cards, the top turn band
and a copy of the hint line face Player 2; a copy of the band sits under Player
1's cards. The spare card sits with, and faces, the player who takes it next
(the player to move). Hint toasts, the end box's title and text and the win
banner show twice, one copy upside down (`js/facetoface.js`, `css/facetoface.css`). Stats: games, Player 1 wins, Player 2 wins, draws,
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
# Face-to-face in all three games: ON by default, P2 side turned, messages twice, OFF = v1.21.0 look, remembered:
NODE_PATH=/path/to/node_modules node tests/e2e-facetoface.js /tmp/ftf-shots [checkout of the release before]
```
