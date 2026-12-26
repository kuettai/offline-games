# Chinese Chess

象棋. Play a friend on one phone or the computer (Easy, Medium, Hard); full move rules, undo, rotate or face-to-face view.

Folder `games/xiangqi/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone, or against the computer. The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Xiangqi for two players on the same device, taking turns, or against the
computer. No network. The **New game** box (opens on a first visit, and from
**New**) picks **Two players** or **vs computer**, the computer's level and
your side (Red or Black); the last choice is kept in `og.xiangqi.settings`. A 9 x 10 board with the river and both palaces;
round paper pieces with the traditional characters (Red 帥仕相俥傌炮兵 in the
red ink, Black 將士象車馬砲卒 in black ink). Tap a piece, then a marked point:
a dot is an empty point, a dashed ring is a capture. The last move has
corner marks on both points. A general in check gets a red ring and the turn
line says **Check**.

Effects (v1.91.0, `xiangqi-ui.js` + `xiangqi.css`, off with the app's Effects switch; no rule or computer-timing
change): a capture draws a copy of the taken piece over its point that shakes, cracks and fades (520 ms), then the
mover slides in from its old point and lands. A check shakes the board a little, pops up **Check! 将军** and the
general glows until the check ends. Threat marks (v1.111.0, issue #25) mark the pieces of
the side to move that the other side can take with a legal move now (not the general: that is check). Against the
computer they show on your turn only, and they are only the legal-move check, so they say nothing of the computer's
plans. `X.threats(board, side)` (`xiangqi.js`) lists each piece with its attackers, the piece a cannon jumps, and
whether the side can take back on that point after each capture; **free** = some attacker takes it with no
take-back, else **guarded**. `X.checkers(board, side)` lists the pieces that give check. The **!** button by the
turn line opens the Threat marks sheet: **Threats** Off / Mine / Both and **Marks** Soft / Strong, kept in
`og.xiangqi.settings` as `threat` ('off' / 'mine' / 'both', default 'mine') and `marks` ('soft' / 'strong', default
'strong'); an old `threat: true` reads as Mine, `false` as Off. Strong: free = thick solid ring + round "!" tag,
guarded = thin dashed ring, and the turn line says "! N free"; Both adds a blue ring + square "+" on the pieces the
side to move can take. Soft is the old soft glow (red, blue for Both). Shapes, not colour alone. Tap a marked piece
(it is also picked): an arrow from each attacker, under the discs, and a dotted ring on the piece a cannon jumps. In
check a red strip above the board says "Check! by cannon" (the checking piece; "and" for a double check), with a
line from the checker to the general; other marks stay; the turn line's Check tag is kept for screen readers only;
face-to-face the strip turns to Black when Black is in check. Motion: a new ring pops in (one overshoot), the tag
pops, a free ring pulses once, arrows draw on in 0.35 s; reduced motion or Effects off: they just show. A hidden live region says captures and checks ("Red cannon takes Black soldier
on e7. Check! ..."). Reduced motion: no shake or slide; the crack shows still and fades, the general's glow is still.

**Pieces: Traditional | Modern** (v1.214.0): in the New game box and in a row under the board, kept in
`og.xiangqi.settings` as `look` ('trad', the default and every old save, or 'modern'). Modern draws each piece as a
small unit seen from above (general: crowned helmet and cape; advisor: round hat and scroll; elephant: ears, trunk,
tusks; horse: long body and head; chariot: a cart with two wheels and a shaft; cannon: barrel on a carriage; soldier:
helmet, shield and spear), facing the other side, on a cream token with a team ring, and a clean sand board with a
blue river band and tinted palaces (light and dark). `xiangqi-art.js` holds the SVG (one hidden `<symbol>` sprite, used
with `<use>`; inline styles on `--xu` team colour / `--xd` cut-out colour, since page CSS cannot reach into `<use>`) and
`parseLook`; `xiangqi-modern.css` the looks. Every disc carries both the character and the unit and CSS shows one, so
effects, threat marks and trays need no change. How to play lists which unit is which piece. Mocks:
`offline-apps-design/xiangqi-modern/` (three looks; A Tokens picked).

**Modern board scenery** (v1.218.0): the Modern board is a meadow camp. Lawn stripes, grass tufts and four bushes on
cell centres (each 7.07 from the nearest point), a river right across with a plank bridge on the middle file and reeds
at the ends, and two flags at each palace's back corners in that side's colour (swapped when the board is turned).
Night colours in the dark theme. The river shimmers and the flags wave a few times when the board opens; none under
reduced motion or still effects. `xiangqi-scene.js` draws it into the board SVG's `.mod` group (under the lines and
the points, never taking a tap); `xiangqi-scene.css` colours and moves it. Traditional is unchanged. Mocks:
`offline-apps-design/xiangqi-modern/scenery/` (A Meadow camp, B Dry plain, C Spring garden; A picked).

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

**Against the computer** (since v1.65.0): `xiangqi.js` holds its own fast
board (typed arrays, move tables, make / unmake) next to the rules, and
`xiangqi-worker.js` runs it in a Web Worker so the page never freezes (on the
page itself if a worker cannot start). Alpha-beta with iterative deepening,
a 128k-entry table, quiescence on captures, checks extended, null move, and
move order table move / captures (most valuable victim first) / two killers /
history. Values: chariot 900, cannon 450, horse 400, advisor and elephant
200, soldier 100 on its own side and about 160-260 across the river, plus a
table for each piece (central cannon, horse ahead of the river, chariot near
the palace). **Easy** looks 1 move ahead with noise (220), **Medium** 4
moves with a little noise (30), **Hard** deepens for 700 ms (depth 7-8 on a
laptop). It never misses or walks into a mate in one. Against the computer
the board is fixed with your side at the bottom (no Rotate or Face-to-face),
**Undo** takes back your last move and its reply, Pause and leaving the page
stop its thinking, and it accepts a draw only when it is clearly worse (by
1.5 soldiers or more). **Repetition:** kept simple and fair. The same
position 3 times is a draw for both sides; inside its search the computer
scores any repeat as a draw, so it steers away from repeating when it is
ahead. The full Asian rules on perpetual check and perpetual chase are not
modelled.

**Undo** takes back one move each tap, as far as the start. **Offer draw**
and **Resign** ask the other player / the player to move to confirm. **New**
asks first while a game is in progress. **Pause** (button, **P**, **Esc** to
resume) covers the board. The game is saved after every move as its move list
(`og.xiangqi.v1`) and replayed on open; a game in progress always opens
paused; saves from before v1.65.0 (no mode) open as two-player games.
Stats: games played, Red wins, Black wins, draws, the longest game, and
wins against the computer at each level. A move is one player's move (one piece moved). A game left with **New**
is not counted.

Characters use system fonts only: Kaiti / Songti / PingFang on iOS and macOS,
Noto CJK on Android, JhengHei / YaHei on Windows. All 14 piece characters
are in those fonts; a desktop with no CJK font shows boxes.

## Files

```
games/xiangqi/          index.html, xiangqi.css, xiangqi.js (rules + computer, no DOM), xiangqi-ui.js (board, view, save),
                        xiangqi-worker.js (the computer in a Web Worker)
```

## Tests

Run from the repo root.

```sh
# Chinese chess: moves, illegal move refused, undo, rotate, face-to-face, save + paused, stats, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-xiangqi.js /tmp/xiangqi-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
node --test tests/logic-xiangqi.test.js   # perft (start + 7 published positions, depth 4), the computer, menu row
# Face-to-face in all three games: ON by default, P2 side turned, messages twice, OFF = v1.21.0 look, remembered:
NODE_PATH=/path/to/node_modules node tests/e2e-facetoface.js /tmp/ftf-shots [checkout of the release before]
```
