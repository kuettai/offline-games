# Cup Cover

Tic-tac-toe with cups; a bigger cup covers a smaller one; 3 × 3 or 4 × 4.

Folder `games/stacktac/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone. The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Tic-tac-toe with cups. Each player has two small, two medium and two large
cups. On your turn, put a cup from your tray on an empty square or on a
smaller cup (yours or theirs), or move one of your top cups. Covered cups show
again when the top cup leaves. Three in a row wins. If lifting a cup shows the
other player's row, they win, unless the same cup lands on that row. The same
position three times is a draw. **4 × 4** variant: three of each size, four in
a row. Rotate each turn or Face-to-face view, undo, resign
(`og.stacktac.v1`, `og.stacktac.settings`). Stats: games, Player 1 wins,
Player 2 wins, draws, longest game.

## Files

```
games/stacktac/         index.html, stacktac.css, stacktac.js (rules), stacktac-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-stacktac.test.js   # cover rules, reveal rule, repetition draw, 4 x 4, undo, replay
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-stacktac.js /tmp/stacktac-out /tmp/stacktac-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
