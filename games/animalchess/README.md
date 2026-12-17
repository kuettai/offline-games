# Animal Chess

Dou Shou Qi, also called Jungle. Lead one animal into the other den. Play a friend on one phone or the computer (Easy, Medium, Hard).

New in v1.115.0. Folder `games/animalchess/`, menu group **Two players**. Back to the [main README](../../README.md).

Name: "Animal Chess" is a plain genre name many apps share, with no brand clash. Our own code and drawings: every
animal is drawn on a canvas (no images, no fonts for the pieces). Design: `offline-apps-design/animal-chess/`.

## Board and rules

7 x 9 squares. Red at the bottom, Blue at the top. Two pools of 2 x 3 water squares (b4-c6, e4-f6). Each side has a
den (d1 Red, d9 Blue) and three traps round it (c1, e1, d2 and c9, e9, d8). **Blue moves first.**

Start: Red Tiger a1, Lion g1, Cat b2, Dog f2, Elephant a3, Wolf c3, Leopard e3, Rat g3; Blue the same turned round.
Ranks: Rat 1, Cat 2, Dog 3, Wolf 4, Leopard 5, Tiger 6, Lion 7, Elephant 8.

| Rule | What it does |
|---|---|
| Move | One step up, down, left or right. |
| Take | Step onto a foe of the same rank or lower. |
| Rat vs Elephant | The Rat may take the Elephant, from land only. |
| Elephant can take Rat | A **New game option**, default **On** (the main rule): the Elephant may take the Rat on land. Off = the variant: it may not. Kept in the save (`ert`) and in `og.animalchess.settings`; shown in How to play and the info line; the computer plays by it. |
| Water | Only the Rat may go in. A Rat in the water is taken only by a Rat in the water, and takes nothing on land. |
| Jump | Lion and Tiger jump a pool in a straight line, up-down or across, both ways, and may take where they land. A Rat of either side in the water on that line blocks the jump. |
| Trap | An animal in a trap next to the foe's den has rank 0: any foe animal may take it. A trapped animal still takes with its own rank. Your own traps do nothing to you. |
| Den | You may not enter your own den. |
| Win | Step into the foe den, take all foe animals, or the foe has no move. |
| Draw | The same position (same side to move) 3 times, or 100 moves in a row with no take, or an accepted draw offer. |

Rules in `animalchess.js` (no DOM), tested in `tests/logic-animalchess.test.js`.

## Modes and view

The **New game** box (first visit, and **New**) picks **Two players** or **vs computer**, the level (Easy, Medium,
Hard), your side (Red or Blue) and **Elephant can take Rat** (On / Off). Choices are kept in `og.animalchess.settings`.
Two players: **Face-to-face** on by default (Blue drawn upside down, the turn line, toasts, end box and banner shown
twice, `js/facetoface.js`), or **Rotate each turn**. Vs computer the board is fixed with your side at the bottom; Undo
takes your move and its reply; a draw offer is taken only when the computer stands clearly worse.

Save: `og.animalchess.v1` = `{ v, mode, level, you, ert, moves: [[from, to], ...], result, paused, rec }`, replayed on
open; a game in progress opens paused. Stats `animalchess`: played, Red wins, Blue wins, draws, wins per level, longest game.

## Threats

The **Threats** switch: **Off / Marks / Arrows** (default Arrows, kept in settings). Marks: a thick red ring with a white
gap (pulses, still under reduced motion) and a red "!" triangle on each of your animals a foe can take now; the den gets
a red dashed box and "!" when a foe stands next to it; the turn line has red chips ("▲ 2 in danger", "▲ Den in danger").
Arrows adds a red arrow from each animal that can take it. Against the computer it shows on your turn only; two players:
the side to move. A hidden live region says the move and the danger ("1 of Blue's animals can be taken: Leopard on c7 by
Tiger on c3.").

## Look and motion

`animalchess-draw.js` draws the grass board in two greens, the pools with wave lines, traps as a net in a ring of stakes,
dens as a burrow with a flag in the side colour, a-g / 1-9 in the corners. Pieces are round paper discs with an animal
face, a red or blue ring, and a rank badge: a circle on Red, a rounded square on Blue (not colour alone); 6 has a line
under it; a piece in a foe trap shows an amber 0. Hints: a dot (move), a dashed ring (take), a dotted arc (jump), a red
X where a Rat blocks a jump. Last move: corner marks. The page is a soft sage with a leaf, paw prints and grass.

Motion (off with the app's Effects switch; reduced motion: each step lands at once, no pulse, no bits): slide 240 ms,
jump arc 620 ms with a shadow, take: the taken animal swells and fades with a ring and 8 bits (550 ms), trap glow 1.2 s,
a win banner. One canvas frame loop runs only while something moves (the threat pulse at a slow rate).

## Computer

`animalchess.js` holds a fast board (Int8Array(63), rank + 16 for Blue, make / unmake, Zobrist keys) next to the rules;
`animalchess-worker.js` runs it in a Web Worker (on the page if a worker cannot start). Negamax alpha-beta with iterative
deepening, a 64k table, killers, history and quiescence on takes, as in Chess. A move into the den is a win at once; a
foe next to your den in quiescence means no standing pat (only a take can stop it). A repeat or 100 quiet moves scores
as a draw in the search. Values: Elephant 1000, Lion 900, Tiger 800, Leopard 450, Rat 400, Wolf 350, Dog 300, Cat 200,
plus a pull towards the foe den. Levels: Easy depth 1 + noise 260, Medium depth 4 + noise 40, Hard 700 ms deepening.

## Files

`index.html`, `animalchess.css`, `animalchess.js` (rules + computer), `animalchess-draw.js` (canvas drawing),
`animalchess-ui.js` (page), `animalchess-worker.js`. Tests: `tests/logic-animalchess.test.js`, `tests/e2e-animalchess.js`.
