# Chinese Chess

象棋. Two players taking turns on one phone; full move rules, undo, rotate or face-to-face view.

Folder `games/xiangqi/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone. The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Xiangqi for two players on the same device, taking turns. No computer
opponent and no network. A 9 x 10 board with the river and both palaces;
round paper pieces with the traditional characters (Red 帥仕相俥傌炮兵 in the
red ink, Black 將士象車馬砲卒 in black ink). Tap a piece, then a marked point:
a dot is an empty point, a dashed ring is a capture. The last move has
corner marks on both points. A general in check gets a red ring and the turn
line says **Check**.

Rules (`xiangqi.js`, no DOM, tested in `tests/logic.test.js`): general and
advisors stay in the palace; the elephant moves two diagonally, cannot cross
the river and is blocked by a piece on its "eye"; the horse is blocked by a
piece on its "leg"; the chariot slides; the cannon slides and captures only by
jumping exactly one piece; the soldier goes forward, and also sideways once
across the river; the two generals may not face each other on an open file;
no move may leave your own general in check. The game ends on **checkmate**,
or **stalemate**, which is a loss for the side that cannot move (Asian
rules). It is a **draw** when the same position, with the same side to move,
comes up for the third time, or when one player offers a draw and the other
accepts. **Not implemented:** the full Asian rules on perpetual check and
perpetual chase (who must vary a repeating sequence); three repetitions are
simply a draw.

**View:** fixed (Red at the bottom), **Rotate each turn** (the board turns
round so the player to move sees it from their side), or **Face-to-face**
(phone flat between two players: the board stays put and Black's pieces, tray
and turn line are drawn upside down for the player opposite). Only one of
the two is on at a time (`og.xiangqi.settings`). Since v1.22.0 Face-to-face is
**on by default** when nothing is saved; a saved choice is kept. Face-to-face,
the shared messages show twice, one copy upside down for Black (`js/facetoface.js`,
`css/facetoface.css`, aria-hidden copies): hint toasts, the end box's title and
text (its buttons stay with Red), and the Checkmate banner (one over each half
of the board). "Check" is in both turn lines. Menus and dialogs face Red.

**Undo** takes back one move each tap, as far as the start. **Offer draw**
and **Resign** ask the other player / the player to move to confirm. **New**
asks first while a game is in progress. **Pause** (button, **P**, **Esc** to
resume) covers the board. The game is saved after every move as its move list
(`og.xiangqi.v1`) and replayed on open; a game in progress always opens
paused. Stats: games played, Red wins, Black wins, draws and the longest
game. A move is one player's move (one piece moved). A game left with **New**
is not counted.

Characters use system fonts only: Kaiti / Songti / PingFang on iOS and macOS,
Noto CJK on Android, JhengHei / YaHei on Windows. All 14 piece characters
are in those fonts; a desktop with no CJK font shows boxes.

## Files

```
games/xiangqi/          index.html, xiangqi.css, xiangqi.js (rules), xiangqi-ui.js (board, view, save)
```

## Tests

Run from the repo root.

```sh
# Chinese chess: moves, illegal move refused, undo, rotate, face-to-face, save + paused, stats, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-xiangqi.js /tmp/xiangqi-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
# Face-to-face in all three games: ON by default, P2 side turned, messages twice, OFF = v1.21.0 look, remembered:
NODE_PATH=/path/to/node_modules node tests/e2e-facetoface.js /tmp/ftf-shots [checkout of the release before]
```
