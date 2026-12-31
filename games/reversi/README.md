# Reversi

Trap and flip discs on an 8 x 8 board. Play a friend on one phone or the computer (Easy, Medium, Hard).

Folder `games/reversi/`, menu group **Two players**. Back to the [main README](../../README.md).

Name: "Reversi" is the plain name of the game, used by many apps, so it is shown as is. The brand name of the
boxed game is never used, in the app or its search words. Our own art and words.
Design and mocks: `offline-apps-design/new-ideas/reversi/` (DESIGN.md, mock.html, anim.html, REPORT.md).
Laid out like [Mancala](../mancala/README.md): turn band, Pause, Undo / Resign / New, the view row (Hints,
Face-to-face, in More on a phone), How to play; the New game box is like [Gomoku](../gomoku/README.md)'s.

## Rules

Black moves first. Start: White d4 and e5, Black e4 and d5. A move puts a disc on an empty square that traps a
straight run of the other colour (across, down or on a slant) between it and one of your discs; every trapped run
flips. A move must flip at least one disc. A side with no move passes (on its own, with a banner on the board for
1.3 s). Neither side can move (often a full board): the game ends; most discs wins, equal is a draw. Empty squares
are not counted. Resign gives the other side the win.

## Screen

- **Score pills** above the board: each side's disc and name (You / Computer, or Black / White) and its count; the
  side to move has a ring. The move number sits between them (hidden at 360 px wide and less).
- **Board**: green felt squares on ink lines, 4 star points. Black ink and paper-white discs, so they read in light
  and dark theme (the felt is darker at night) and in forced colours. A tap on a square with a dot plays at once
  (a square is 35 px at 320 wide). A tap elsewhere: a toast, no move.
- **Hints** (default On; view row and New game box): a dot on each square the side to move can play.
- **Last move**: a small red dot on the last disc; the discs it flipped have a faint gold ring until the next move.
- **Face-to-face** (two players, on by default): White's turn line and score pill are upside down at the top; the
  pass banner faces the side that plays again; toasts and the end box show twice (`js/facetoface.js`).
- Keys: arrows move over the squares, Enter or Space plays, U undoes, P pauses.

**Effects** (`reversi-fx.js`, off with the Effects switch): the new disc drops in (a bit big, settles, 200 ms);
each flipped disc turns over on its edge (260 ms, the colour changes when it is flat), the nearest first, 50 ms
apart, like a wave. At the end the winner's discs pulse row by row and a banner shows the result. Reduced motion:
a short fade, no turning. The game waits for the motion before the computer moves or a pass shows
(`#board[data-busy]`).

## The computer (`reversi-ai.js`, no DOM, no clock)

`ReversiAI.pick(board, side, level, rnd)`; `rnd` is a 0..1 random function (tests pass a seeded one).

- **Easy** (a first-time player can win): 45% of its moves are any legal square; else it takes a free corner 40%
  of the time, else the move with the most flips (a beginner's habit) with noise.
- **Medium**: square values (corners good, squares next to an empty corner bad) plus mobility and frontier,
  2 moves ahead, small noise.
- **Hard**: alpha-beta 5 moves ahead (150 000 node cap), a perfect end search at 10 empty squares (300 000 cap).
  About 30 ms a move at most on the build machine.

Bot matches (`node tools/reversi-sim.js 200`, seeded): see the REPORT in the design folder. Easy beats a random
player about 70%; a casual "human" bot (takes corners 70%, else most flips, 20% careless) beats Easy about 60%;
Medium beats Easy and the human bot 95-100%; Hard beats Medium about 95%.

Against the computer you pick Black (first) or White. **Undo** takes back your last move and the computer's reply
(two players: one move).

## Save and stats

**Save** `og.reversi.v1`: `{ mode: 'two'|'cpu', level, you: 1|2, moves: [square, ...], result (resign only),
paused, rec }`, replayed on open (passes are found again by the rules); a game in progress opens paused. Choices
for the next game: `og.reversi.settings` `{ mode, level, you, hints, ftf }`.
**Stats** `reversi`: games played, most discs per mode (two players, vs Easy / Medium / Hard), Black wins, White
wins, draws, wins vs the computer per level.

## Files

```
games/reversi/  index.html (markup), reversi.css (page), reversi-board.css (board, discs), reversi.js (rules, no DOM),
                reversi-ai.js (computer, no DOM), reversi-fx.js (effects), reversi-ui.js (board, setup, save)
tools/reversi-sim.js   bot matches (dev-only)
```

## Tests

```sh
node --test tests/logic-reversi.test.js   # start, flips in 8 directions, edges, passes, end + count, draw, undo, replay,
                                          # resign; the computer picks legal moves, takes corners; level win rates
NODE_PATH=/path/to/node_modules node tests/e2e-reversi.js $KIROCREW_SCRATCH/reversi-shots   # menu, move, reply, undo,
                                          # pass, end, Stats, Hints, Face-to-face, flips, light + dark, 390 + 320, offline
```
