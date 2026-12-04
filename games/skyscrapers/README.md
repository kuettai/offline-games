# Skyscrapers

Edge clues count the towers you see; 4 × 4 to 7 × 7 with notes, codes, daily, timer and pause.

Folder `games/skyscrapers/`, menu group **Number grids**. Back to the [main README](../../README.md).

CalcuDoku, Futoshiki and Skyscrapers share one solver, play screen and code scheme, so this section is the same in all three READMEs.

## CalcuDoku, Futoshiki, Skyscrapers

Three Latin-square puzzles: an n × n grid where every row and every column
holds 1 to n once. Sizes 4 × 4 to 7 × 7 (the size menu is the level).

- **CalcuDoku**: thick ink lines split the grid into cages. A cage's numbers
  make its target with its sign (+ − × ÷; a cage with no sign is just that
  number). − and ÷ only on two cells, in either order. × targets stay at 999 or
  less so a label fits a 7 × 7 cell at 320 px.
- **Futoshiki**: a sign between two cells points at the smaller one. Some
  puzzles also print a few numbers.
- **Skyscrapers**: each cell is a tower 1 to n tall; a number at the edge says
  how many towers you see from there (a taller one hides those behind it). Some
  7 × 7 puzzles also print a few towers. Clues are small grey numbers in a ring
  with an arrow into their line; heights are big numbers with a stack of floors
  beside them (Tower view, on by default, `og.skyscrapers.tower.v1`; a solid bar
  on 6 × 6 and 7 × 7). Tap a clue to light its line and see "sees 2 of 3" so far
  (`Skyscrapers.seenSoFar`: counts up to the first empty cell), a tick when a
  full line matches, red when it does not.

**Every puzzle has exactly one answer.** `js/latin.js` has one solver for all
three: each cell keeps a bitmask of the digits still possible; it repeats
"a fixed digit leaves its row and column", "a digit with one place in a line
goes there" and each game's own pruning (cage tuples, sign bounds, the line
permutations that fit an edge clue), then branches on the cell with the fewest
digits. The generator (all from a seeded `mulberry32`): a random Latin square,
then every clue (CalcuDoku: random cages; Futoshiki: every sign; Skyscrapers:
every edge clue). While the solver finds a second answer, a clue is added where
the two differ (a cage is cut there, or a number is printed). Then clues are
taken away in a random order while the answer stays unique, down to the
size's floor; a removal is kept only if the puzzle with that clue turned
around (the other sign, another count, another digit) has no answer at all.

| Size | CalcuDoku cages (singles) | Futoshiki signs (givens) | Skyscrapers edge clues (givens) |
|---|---|---|---|
| 4 × 4 | 7.7 (1.9) | 6.1 (0.9) | 10.0 (0.6) |
| 5 × 5 | 10.6 (2.0) | 9.9 (0.5) | 11.0 (0.8) |
| 6 × 6 | 13.8 (1.5) | 15.4 (1.3) | 12.0 (2.4) |
| 7 × 7 | 18.1 (1.6) | 22.3 (2.2) | 14.1 (5.1) |

Averages over 100 codes per size. Floors in `LEVELS` of each game's file.

**Generation time** (node on the build host, p95 of 100 codes): at most 12 ms
(CalcuDoku 7 × 7), 26 ms (Futoshiki 7 × 7) and 39 ms (Skyscrapers 7 × 7); a
phone 3-5x slower stays under 200 ms, so nothing is precomputed. The logic test
fails if any size's p95 passes 60 ms.

**Codes:** `<letter><size>-<seed>`: `C5-01234` CalcuDoku, `F5-01234` Futoshiki,
`T5-01234` Skyscrapers (T for towers: K is Sudoku's Hard). Enter # takes
`C5-01234`, `c5 1234` or `C501234`; `?p=` links open them, offline too. **Daily**:
one per game and size from the local date (FNV hash). Do not change
`mulberry32`, `shuffle`, `randomSquare`, `solve()` in `js/latin.js` or any
`generate()`/`LEVELS`: old codes would build other puzzles
(`tests/logic-latin.test.js` pins six).

**Play** (`js/latin-ui.js`, the same as Sudoku): tap a cell, then a number (or
arrows and digits), Notes (N), Undo (U), Erase (Backspace). A digit that is not
the answer is red and struck through and counts a mistake; the same digit twice
in a row or column puts a red ring on both; a broken cage, sign or edge clue
turns red (struck through for cages and clues). Timer, **Pause** (button, P,
Esc), pause when hidden, saved in `og.<game>.v1` (the code and your digits) and
reopened paused. Effects as in Sudoku: pop + glow on a right digit, combo
(3+ right in 10 s), a sweep along a finished row or column, confetti on a win.
**How to play** opens a short text with a solved 3 × 3 example. Stats per game:
played, solved, best time per size, mistakes, streak.

## Files

```
css/latin.css           the play screen of CalcuDoku, Futoshiki and Skyscrapers
js/latin.js             shared Latin-square solver, random squares, codes and daily seeds
js/latin-ui.js          shared play screen for the three Latin-square games
games/skyscrapers/      index.html, skyscrapers.js (edge clues, generator), skyscrapers-ui.js
tools/latin-pages.js    writes the three Latin-square index.html pages from one template (not shipped)
tools/latin-shots.js    screenshots of the three Latin-square games (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-latin.test.js   # Latin-square solver, 100 codes per size unique, pinned codes, daily, broken clues, timing
# CalcuDoku, Futoshiki, Skyscrapers: solve, wrong entry, clash, broken clue, notes, undo, pause/save, codes, daily, stats, 320 px, offline,
# Skyscrapers clue tags, Tower view, tap-a-clue count, How to play row:
NODE_PATH=/path/to/node_modules node tests/e2e-latin.js /tmp/latin-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
