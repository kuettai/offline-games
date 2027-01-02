# Chinese Chess

象棋. Play a friend on one phone or the computer (Easy, Medium, Hard), solve mate puzzles, or learn openings; full move rules, undo, rotate or face-to-face view.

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

**Big pieces** (XQ-1, in the View row, open from the start): with the Traditional look the characters are about a third bigger
and Black's pieces are solid dark discs, so the sides differ by fill too (`big` in `og.xiangqi.settings`).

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

**Puzzles** (v1.246.0, `puzzles.html`; design, mocks and shots in `offline-apps-design/new-ideas/xiangqi-puzzles/`):
the New game box's third mode, **Puzzles**, opens the puzzle page. You are always Red, at the bottom (a Black-to-move
position is turned round at build time). Types: Mate in 1, Mate in 2, Mate in 3, Mate in 4-5 and Defend (Black
threatens mate in 1, or in 2 for Hard; find the one safe move); an Old books row shows only when old-book puzzles ship
(none yet: the scans we found could not be read reliably). The list has today's puzzle (same on every phone, from the
date: Monday and Tuesday Easy, Wednesday to Friday Medium, the weekend Hard, never a Mate in 1) with a day streak,
then a row a type with solved count and stars; the header button is Back (v1.246.1), to the Chinese Chess page with the
New game box open (`./?new`); a type opens a grid of tiles (5 across, 4 under 360 px), all open.
Play: a goal line, Moves left, **Hint** (1: rings the piece, 2: also the point; each costs a star), **Retry** (back to
the start; stars already lost stay lost), **Show answer** after 3 wrong moves (plays the line; solved with 0 stars),
**Next** after solving. A good move: their stored reply plays 400 ms later. Any move that mates at once is always
good. A wrong move is played, the computer answers it (the worker, Medium, 300 ms) so you see why ("Their general
gets away", "Now they mate you", "Their X takes your Y"), then both slide back after 1.2 s. Stars: 3 clean, 2 with one
wrong move or one hint, 1 otherwise, 0 with Show answer; the best is kept in `og.xiangqi.puzzles`
(`{ v, best: { id: stars }, streak, bestStreak, last }`). Stats id `xiangqi-puzzle` (listed with Chinese Chess in
`js/menu/games.js` and `js/link-data.js`): a solved puzzle is a win there, so it stamps the Two players page and counts
as a day of Chinese Chess (Knight helm); never as a win vs the computer (Short Temper, the vs Hard big win). Weekly Tour
task `t5`: Solve 3 Chinese Chess puzzles. The phone never searches: every answer was worked out at build time.

How the puzzles are made (`tools/`, node, not shipped): `xiangqi-mine.js` has our computer play itself (seeded, depth 2-3
with noise) and keeps positions with a forced mate in 1-5 or a mate-in-1 threat; `xiangqi-puzzles.js` proves each with
the solver `xiangqi-mate.js` (exhaustive, no null move, no time limit, no draw by repeat; a side with no move loses)
and keeps it only if: mate in exactly n, one key move (or one piece to two points), Red not more than a chariot ahead,
the key move does not just take a free chariot, at most 2 from one game, at most 3 stalemate wins, no one mating piece
for more than half a type. Mate in 1 (v1.246.1): at most 4 of one mate kind (`X.matePattern`: the piece, its move
(file, rank, jump, up, side), and discovered or double check), at most 9 of one mating piece, no two with the same kind
and key move; `tools/xiangqi-m1-mix.js` remixes that group alone from `xiangqi-mine.js --m1` games, keeping ids. Defend: Red is not in check, has no mate of its own in 2, Black has a mate in 1, and only 1-2
moves (of one piece) stop it. A second source fills gaps: board positions (FEN only) from the MIT-licensed
wukong-xiangqi puzzle set (see credits.html), each proved again; a mate in 1 there with the other side to move also
makes a Defend. Stored per puzzle: the FEN, n, the tier, and `ok`, the tree of accepted moves (every move that still
mates in the moves left) with their reply that holds out longest (ties: the first in move order); Mate in 4-5 keeps
every key move but only the main line below it (`part`). `tests/logic-xiangqi-puzzles.test.js` proves every puzzle
again (about a minute). Rebuild: `node tools/xiangqi-mine.js --games 330 --seed 1 --out <scratch>/xq-gen.jsonl`, then
`node tools/xiangqi-puzzles.js --gen <scratch>/xq-gen.jsonl --wk <wukong json>` (about 13 minutes).

**Openings** (`openings.html`; design, mocks and shots in `offline-apps-design/new-ideas/xiangqi-openings/`): the New
game box's fourth mode, **Openings** (the four modes sit two by two), opens the openings page. The list has two tabs:
**Red · first 先手** (Central Cannon 中炮, Pawn Opening 仙人指路, Elephant Opening 飛相局, Horse Opening 起馬局) and
**Black · second 後手** (Screen Horses 屏風馬, Sandwiched Horses 反宮馬, Same-direction Cannons 順炮, Opposite-direction
Cannons 列炮, Cannon Below the Pawn 卒底炮). A row: a small board of the end position (moved pieces ringed gold; a
defence turned, Black at the bottom), the first move in Chinese notation and WXF (a defence: "vs 炮二平五 → 馬8進7"), one
line on its idea, the step count and a **seen** tick. An opening: the move chips, the board (turned for a defence),
a step card and Back / Next. Each step lights the pieces it is about (gold ring; the rest step down a tone), draws its
arrows (red with a head: can take; green with a round cap: guards; blue dashed: can go; grey dotted: looks at; a horse's
arrow bends through its leg point) and marks points (blue dot), with one sentence. Moving forward, the new moves slide
in, then the rings pop, the arrows draw on and a small canvas spark / pulse lands at their tips (Effects switch and
reduced motion: they just show). **Try it**: you play your side's moves, the book reply plays 400 ms later (a defence
starts with Red's move played for you); **Show me** rings the piece and marks its point; a legal move off the line
says what the book plays and slides back after 1.2 s; the whole line with no Show me marks it **seen**
(`og.xiangqi.openings` `{ v: 1, seen: { id: 1 } }`). **Play from here** (Easy / Medium / Hard) opens the game page
with `?from=<id>&level=<l>`: a vs computer game with the line already played, you on its side (asks first if a game is
in progress). No stars, no stats of its own; the game counts as a normal vs computer game. The header's Exit reads
Back on every screen (list: to the game with the New game box open) and Esc and the phone's back do the same; the page
does this itself, since `js/app.js` knows only `index.html` and `puzzles.html` as game pages. Every line and every
mark is checked with the rules in `tests/logic-xiangqi-openings.test.js` (`XiangqiOpenings.check`); notation
names 前 / 中 / 後 for like pieces on one file.

Characters use system fonts only: Kaiti / Songti / PingFang on iOS and macOS,
Noto CJK on Android, JhengHei / YaHei on Windows. All 14 piece characters
are in those fonts; a desktop with no CJK font shows boxes.

## Files

```
games/xiangqi/          index.html, xiangqi.css, xiangqi.js (rules + computer, no DOM), xiangqi-ui.js (board, view, save),
                        xiangqi-worker.js (the computer in a Web Worker; a puzzle sends its own start FEN)
                        Puzzles: puzzles.html, xiangqi-mate.js (solver, tools + tests only), xiangqi-puzzle.js (puzzle rules),
                        data/puzzles.js (data), xiangqi-puzzle-board.js (board view), xiangqi-puzzle-ui.js (list, tiles),
                        xiangqi-puzzle-play.js (play screen), xiangqi-puzzle.css, xiangqi-puzzle-play.css
                        Openings: openings.html, data/openings.js (the 9 lines and steps), xiangqi-openings.js (notation,
                        marks, checks, save; no DOM), xiangqi-openings-board.js (board view, turned for Black),
                        xiangqi-openings-fx.js (canvas sparks), xiangqi-openings-list.js (list, page state, Back),
                        xiangqi-openings-walk.js (walkthrough, Try it, Play from here), xiangqi-openings.css
```

## Tests

Run from the repo root.

```sh
# Chinese chess: moves, illegal move refused, undo, rotate, face-to-face, save + paused, stats, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-xiangqi.js /tmp/xiangqi-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
node --test tests/logic-xiangqi-puzzles.test.js   # every puzzle proved again, puzzle rules, daily, save
NODE_PATH=/path/to/node_modules node tests/e2e-xiangqi-puzzles.js /tmp/xqp-shots   # list, play, wrong move, hint, stars, offline
node --test tests/logic-xiangqi-openings.test.js   # every opening line legal, every mark true, notation, save
NODE_PATH=/path/to/node_modules node tests/e2e-xiangqi-openings.js /tmp/xqo-shots   # list, walk, Try it, Play from here, offline
node --test tests/logic-xiangqi.test.js   # perft (start + 7 published positions, depth 4), the computer, menu row
# Face-to-face in all three games: ON by default, P2 side turned, messages twice, OFF = v1.21.0 look, remembered:
NODE_PATH=/path/to/node_modules node tests/e2e-facetoface.js /tmp/ftf-shots [checkout of the release before]
```
