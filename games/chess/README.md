# Chess

Play a friend on one phone, or the computer (Easy, Medium, Hard). Full rules, a Shuffled start, undo, move list.

Folder `games/chess/`, menu group **Two players**. Back to the [main README](../../README.md).

Our own code and our own piece drawings (inline SVG symbols in `index.html`). No outside requests.

## How to play and rules

Tap a piece, then a marked square: a dot is a free square, a ring is a capture. The last move is tinted
on both squares; a king in check gets a red ring and the turn line says **Check**. Coordinates sit on the
left column and the bottom row.

Rules (`chess.js`, no DOM): every normal move, **castling** (tap the king, then its end square or the
rook), **en passant**, **promotion** with a choice of queen, rook, bishop or knight (a small box over the
board; Cancel takes the pawn back). The game ends on **checkmate**, or is a draw on **stalemate**, the
**same position 3 times** (pieces, side to move, castling rights and an en passant capture that is really
there), **50 moves** each with no pawn move or capture (drawn at once, no claim), **too few pieces**
(K v K, K + one knight or bishop v K, or only bishops all on one colour), or an accepted **draw offer**.
**Resign** asks first.

**Shuffled start** (in the New game box): the back row is one of the 960 Chess960 rows (numbered 0-959
the usual way, `Chess.shuffled(n)`; 518, the normal start, is never picked), the same for both sides.
Castling follows the Chess960 rule: the king ends on g / c and the rook on f / d, every square either
crosses or lands on must be empty but for those two, and the king may not be in check on any square it
crosses. The number shows under the board and is saved.

**Two players:** Undo takes back one move each tap. Offer draw asks the other player. View: fixed (White at
the bottom), **Rotate each turn**, or **Face-to-face** (on by default, `js/facetoface.js`): Black's pieces,
tray and turn line are drawn upside down, and toasts, the end box and the Checkmate banner show twice.

**Against the computer** (`Chess.think`): alpha-beta (negamax, PVS, null move, a 128k-entry table,
killers and history, quiescence on captures) with simple piece-square tables and a bishop-pair bonus.
It runs in a Web Worker (`chess-worker.js`); with no worker it runs on the page. Easy searches 1 move
with large random noise (±260), Medium 3 moves with small noise (±35, 350 ms cap), Hard deepens until
700 ms (depth 7-8 on a laptop). Mates are never thrown away by the noise. The reply waits at least
350 ms. Pick White or Black; as Black the board is turned and the computer opens. Undo takes back your
last move and its reply. Pausing stops the thinking. Offer draw: it says yes only when it stands at least
0.6 pawns worse.

**Save:** `og.chess.v1` = `{ v, mode: 'two'|'cpu', level, you, n, moves: ['e2e4', 'e7e8q', 'O-O', ...],
result, paused, rec }`, written after every move and replayed on open (a bad token: start fresh). A game in
progress opens paused. `og.chess.settings` keeps the view and the last New game choices. Stats `chess`:
games played, White wins, Black wins, draws, and wins against the computer per level.

## Files

```
games/chess/   index.html (page + piece symbols), chess.css, chess.js (rules + computer), chess-ui.js (board, save), chess-worker.js
```

## Tests

```sh
node --test tests/logic-chess.test.js   # perft (start + 5 known positions, one Chess960), castling, en passant, promotion, names, end rules, all 960 starts, the computer (legal, in time, mate in 1), save / load, menu row
NODE_PATH=/path/to/node_modules E2E_PORTS=8625-8649 node tests/e2e-chess.js <outDir>   # 61 checks: menu card, play, castle, promote, mate, views, pause, computer, Shuffled start, 390/320, dark, offline, 0 outside requests
```
