# Sea Battle

Hide your ships, pass the phone, take turns firing.

Folder `games/seabattle/`, menu group **Two players**. Back to the [main README](../../README.md).

Played by two people on one phone. The shared two-player look is in the [main README](../../README.md#two-player-games-one-look).

## How to play and rules

Hidden ships for two players passing one phone. Classic 10 × 10 fleet
(5, 4, 3, 3, 2) or Small 8 × 8 (4, 3, 3, 2). Options: ships may touch, hit =
shoot again (both off by default). Each player places ships (tap or drag,
Rotate, Random, Clear, Ready). Between turns a full-screen cover hides both
boards: hold the button (or tap twice) to show yours. Tap a square on the
other sea, then tap again or press Fire. No undo (hidden information). The
game is saved after every change (`og.seabattle.v1`) and always reopens on a
cover. Stats: games, Player 1 wins, Player 2 wins, best accuracy per fleet.

New game opens a screen with two big cards, **Classic** and **Special weapons**
(Special for a first game, then the last choice), and the rules with one line
each: fleet, Ships may touch, **Turn rule** (one of Normal, Salvo, Hit = shoot
again, Pity; they never mix) and, for Special, **Weapon draw** (Same for both,
or Each player own).

Special weapons: each ship carries one of two weapons, drawn at random from
the game's seed and shown on the setup screen. Carrier: Air strike (3 in a
line) or Scout plane (a row or column: yes/no, is a ship square not hit yet
there). Battleship: Cross bomb (a + of 5) or Big gun (2 × 2). Cruiser: Twin
shot (two single shots) or X bomb (centre + 4 diagonals). Submarine: Radar
(2 uses, a 3 × 3 count) or Sonar (2 uses, a column count). Destroyer: Torpedo
(along a row, stops at the first ship square not hit yet) or Depth charge
(3 random new squares of a 3 × 3). Radar, Sonar and Scout only tell. A weapon
is lost when its ship sinks; the Small fleet has no Carrier.

Turn rules: Salvo = shots a turn equal to your ships afloat, fired together.
Hit = shoot again = a hit gives another go. Pity = when your ship is sunk, your
next turn has 2 shots (never more), with a banner in your colour. Save format
v3; v2 saves resume with their v1.11.0 weapons (Salvo + hit-again read as
Salvo), v1 saves as Classic. Stats add Special, Salvo, Hit = shoot again and
Pity games and uses of each weapon; best accuracy counts Classic-mode games only.

v1.15.0 adds **Defenses** (Special weapons, on by default: sea mines 0-3 and AA
turrets 0-2 per player, hidden on empty water after the ships; a mine stops the
first Underwater attack that reaches it, a turret the first Air attack on its 2
rows; a shot destroys either) and **attack types** (Air, Underwater, Gun, Scan).
New games draw from weapon pool v2, which adds Bomber, Torpedo bomber and the
rare Atomic bomb (Carrier), Dive bomb (Battleship) and Sub strike (Submarine).
Save format v4; v3 saves keep pool v1 with Defenses off.

v1.20.0: in a new game each Sub strike shot walks **at most 4 squares**, the start square
included (`cfg.subWalk = 4`, `SeaBattle.SUB_WALK`). A game saved before v1.20.0 has no
`subWalk`, so its shots still run to the edge until it ends. Hits on a first use on a fresh
10 × 10 sea: 1.18 (was 1.52).

v1.215.0 adds **5 × 5 Classic**, a third card on New game: a 5 × 5 sea, 3 ships (Cruiser 3,
Submarine 2, Destroyer 2), ships never touch, one shot a turn, no weapons or defenses (fleet
`tiny`; `SB.config` forces Classic, Normal and no touching for it). The card is saved as
`mode: 'tiny'` in `og.seabattle.settings`, so the 10 × 10 / 8 × 8 pick stays for the other cards.
Stats: level `tiny` keeps its own best accuracy; sum `tiny` counts its games.

## Files

```
games/seabattle/        index.html, seabattle.css, seabattle.js (rules), seabattle-ui.js + seabattle-ui-setup, -battle, -turn, -end.js (the screens in 5 parts, in load order; shared names window.SeaBattleUI)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-seabattle.test.js  # placement, 500 random seeds x 4 rule sets, shots, sunk, win, all 10 weapons' squares at edges, radar/sonar/scout, twin, depth charge from the seed, the draw, turn rules, Pity, salvo, save v1/v2/v3
# Cup Cover, Five Moves, Sea Battle: play to a win, illegal moves, undo, views, save + paused, pause, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle.js /tmp/seabattle-out /tmp/seabattle-shots
# Sea Battle Defenses + new attacks (placement, hidden after the cover, each trigger and message, stats, offline):
NODE_PATH=/path/to/node_modules node tests/e2e-seabattle-defenses.js /tmp/seabattle-def-out /tmp/seabattle-def-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
