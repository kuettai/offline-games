# Pip Burrow

A solo maze crawl in first person, drawn in pencil. Walk a seeded maze room by room, map it, find the key, climb down
the ladder, and on floor 2 beat the Gloom that stands in the exit. Fights are one d6 roll at a time against the foe's
6-face strip. Light only (pencil on paper), like Pip Climb and Bug Path. Group: Adventure, next to Pip Climb.

Our own game, names, foes, words and art. The idea came from a pocket roll-and-write maze game the user shared; we kept
only the genre and some mechanics (a d6 face table per foe, soft death, fast travel, a push-your-luck nook) and wrote
our own rules. It reuses the Pip dice look (paper die, ink frame, round pips, Rough.js pencil lines), not Pip Climb's
systems. Design: `offline-apps-design/maze-game/README.md`.

## Files

| File | What |
|---|---|
| `index.html` | Home, the walk, the big map, How to play, the end card |
| `burrow.js` | Rules (no DOM; node tests load it): maze per code, moves, fights, stall, Pile Up, map scraps, marks, score, save check |
| `art.js` | Drawing: the first-person view, the map, die faces, foes, the compass (Rough.js from `js/vendor`) |
| `ui.js` | The screen: one requestAnimationFrame loop, input (buttons, swipe, keys), cards, save |
| `pipburrow.css` | Layout for 390 x 844, 320 x 568 and 844 x 390 |

Not shipped: `tools/pipburrow-bot.js` (plays a whole run, lists every press) and `tools/pipburrow-sim.js`.

## Rules

| Part | Rule |
|---|---|
| Maze | Code `B1007` = the same maze, foes, loot and dice. 2 floors of 7 x 7. A backtracker tree, then about 16% extra doors (at least 2). Floor 1 starts top left; floor 2 starts under the ladder. |
| Lock and key | One gold door per floor, into the ladder room (floor 1) or the exit room (floor 2). The key is in another far dead end, never behind the lock. |
| Moves | Go, Left, Right, Round. Turning is free. With the shared on-screen pad on (`js/pad.js`, v1.313.0; X-Pad on touch screens) up is Go, left / right turn, down is Round, and Mark and Travel stay as buttons; Off shows the old 6 buttons. Quick Travel: tap a seen room on the big map; the way must pass only seen rooms with no living foe, and never the turning room. |
| Auto-map | Entering a room inks its 4 sides. Your marks: ✕, ? and walls (pencil blue). |
| Foes | Floor 1: Grub, Toadstool, Moth (6). Floor 2: Moth, Toadstool, Crab (7) and the Gloom in the exit. Every third is MUST (no Back off). No foe can be walked past. |
| A roll | The face lights on the strip: hit (Twig 1, Club 2, Blade 3), miss, or lose hearts. Pot Lid stops the first ouch each fight. Clover: an ouch waits for Take it or Re-roll, once a fight. |
| Back off | To the room you came from, facing away. The foe keeps its lost hearts. |
| Heart 0 | -5 coins (not below 0), 10 hearts, wake in the room you came from or any seen room with no living foe. |
| Stall | Where each floor starts: Club 6, Pot Lid 5, Blade 15, Clover 8, bought in order, for this maze. |
| Chests | 4 per floor, 1-4 coins. Foes drop 1-3 (Grub 1, Toadstool 2, Moth 2, Crab 3). |
| Spin room (3 a floor) | The needle spins, the words leave out the facing, the map shows a dot for Pip and a ? in the room; its sides are not inked. |
| Flap (2 a floor) | A loop door made one way. The other side is a wall with no handle. A flap is only ever on a loop, so the tree keeps every room reachable both ways. |
| Dark room (2 on floor 2) | "Too dark." A step into a wall is a bump, and the map draws that wall. |
| Turning room (1 on floor 2) | An inner room with 3 doors. Each entry turns it a quarter clockwise and Pip with it. It is picked so all 4 turns keep every room reachable and the locked room shut; never next to the locked room or the start. |
| Map scrap (1 a floor) | A chest with a row and a column to pick from; the strip's sides are inked (not counted as seen). |
| Pile Up (2 a floor) | Roll: 2-6 add, a 1 drops the pile to 0 and costs a coin (not the first roll); 21 pays 4 coins. Walk away any time for free. One go per nook. |
| Score | 1 a room seen, 3 a foe, 1 a coin kept or spent at the stall, 10 for the Gloom, +10 every room seen, +10 every foe beaten. Best score per code on this phone. |

## Bot (500 codes, `node tools/pipburrow-sim.js 500`)

| Setup | Won | Rooms | Falls | 0 falls | 3+ falls | Score |
|---|---|---|---|---|---|---|
| Upgrades on | 500 of 500 | 98 of 98 | 1.16 | 19.8% | 5.8% | 212 |
| No upgrades (300) | 300 of 300 | 98 | 4.98 | 0% | 99% | 192 |

About 108 steps, 65 turns, 14 travels and 60 fight rolls a run.

## Save and stats

`og.pipburrow.v1`: the whole run as JSON, `v: 1`. A save of another version or a broken one is refused (a fresh home).
`og.pipburrow.best.v1`: best score per code. Stats `pipburrow`: a win = out of the exit; best score; rooms, foes, falls.
Starting a new maze over one in progress asks first and counts it as a loss.

## Access

The message line is `aria-live`: it says what the view shows, from the maze ("Facing west. The hall goes on 2 rooms.
Left: a door. Right: wall. A chest 2 ahead."). Fights read the strip in words and each roll. Spin and dark rooms say only
what Pip can know. The big map has a text list. Keys: arrows or WASD, Space roll, B back off, Enter the button on the
view, M map; on the map arrows move a box, Enter uses the tool, Shift + arrow marks a wall, X marks a dead end.
Reduced motion or Effects off: steps, turns and rolls land at once, no shake or flying coins; the words stay the same.

Tests: `tests/logic-pipburrow.test.js`, `tests/e2e-pipburrow.js` (it replays the bot's win of B1007 through the screen).
