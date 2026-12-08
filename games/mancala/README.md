# Mancala

Two rows of pits, seeds sown round the board: fill your store. Two players on one phone, or you vs the computer.

Folder `games/mancala/`, menu group **Two players**. Back to the [main README](../../README.md).

Our own code and drawings, from the old public-domain family of sowing games (Kalah-style rules).
Name: "Mancala" is the plain name of the whole game family, used by many games, so it is shown as is. "Seed Pits" was dropped (a mancala game by maveleaflabs on itch.io and GamePix, and a table in a Fortnite map).
The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

- Each player has six pits in the row on their side and a store on their right. Every pit starts with 4 seeds (48 in all).
- On your turn, tap a pit on your side with seeds. All its seeds are dropped one a slot, anticlockwise, into your own
  store as you pass it, never into the other player's store. 13 seeds go all the way round, back into the pit you picked.
- **Last seed in your store:** you go again.
- **Last seed in an empty pit on your side, and the pit across has seeds:** both go to your store. Across empty: nothing is taken.
- **End:** when either row is empty after a move, each player's seeds left in their row go to their own store. Most seeds wins; equal is a draw.

Modes (the three buttons under the board, `og.mancala.settings`): **2 players** (Player 1 blue + dot, bottom row;
Player 2 red + triangle, top row; **Face-to-face** on by default: the band, Player 2's name and numbers, toasts, the end box and
the win banner face Player 2) and **Computer: Easy / Hard** (you are the bottom row and go first). Easy plays a random pit half the
time, else the pit that puts the most seeds in its store now. Hard looks 7 moves ahead (minimax with alpha-beta, store difference).

The seeds drop one pit at a time (170 ms a step, input waits); with reduced motion the move lands at once. The pit picked is dashed,
the pit a seed just fell in is washed blue, taken seeds red. Undo (two players: one move; vs computer: back to your last turn), Resign,
New, Pause (P / Esc, when hidden, on Exit). Saved after every move in `og.mancala.v1` (`{ mode, moves, result, paused, rec }`,
the board is replayed), reopened paused. Stats: games, wins for each side, wins and losses vs the computer, draws, most seeds per mode.

## Files

```
games/mancala/         index.html, mancala.css, mancala.js (rules + computer), mancala-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-mancala.test.js   # sowing, skip the other store, 13-seed lap, extra turn, capture, end + sweep, replay/undo/resign, computer legal moves, Hard beats Easy
# Menu card, sowing, wrong side, extra turn, capture, end + stats, undo, paused reopen, animation, Easy + Hard, Continue, 390 + 320 px, Exit, offline, 0 outside requests:
NODE_PATH=/path/to/node_modules E2E_PORTS=8650-8674 node tests/e2e-mancala.js <outDir>
```
