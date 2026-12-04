# Sudoku

Easy, Medium, Hard, Expert, Master, Extreme and Classic hard; notes, undo, mistake highlighting, puzzle codes, daily puzzle, timer, pause, best times.

Folder `games/sudoku/`, menu group **Number grids**. Back to the [main README](../../README.md).

## Sudoku levels and puzzle codes

| Level | Code | How the puzzle is made |
|---|---|---|
| Easy | `E-48213` | live, from the seed (40 givens) |
| Medium | `M-48213` | live, from the seed (32 givens) |
| Hard | `K-0212` | list `games/sudoku/lists/hard.js`, index 212 |
| Expert | `X-0212` | list `expert.js` |
| Master | `S-0212` | list `master.js` |
| Extreme | `Z-0212` | list `extreme.js` |
| Classic hard | `H-48213` | live, from the seed (24 givens): the old Hard, kept so old links work |

List levels are graded by the hardest solving technique a person needs
(see `tools/sudoku-lists/grader.js`). Each list has 300 puzzles, each checked
for one solution and its grade. The daily for a list level is
`D-YYYYMMDD-X`: puzzle `day % 300` of the list, with digits, rows and columns
shuffled by the date, so it is the same for everyone that day.

**The lists are append-only. Never reorder, remove or edit an entry**: a code
is an index, so that would change every shared code and the daily. To add
puzzles, run `node tools/sudoku-lists/build.js 400` (the new size). It keeps
every entry and appends new ones (it continues the seed walk saved in
`tools/sudoku-lists/seeds.json`). Then bump `CACHE_VERSION` (MINOR). A code past the
end of an older app's list shows "not in this version, update the app".

Do not change `generate()`, `DIFFICULTIES`, `shuffle`, `mulberry32` or
`solve()` in `sudoku.js`: the E, M and H codes would build other puzzles.
`tests/fixtures/main-codes.json` pins them.
Breaking old codes on purpose is a MAJOR bump (for example `v2.0.0`).

## Sudoku pause

The **Pause** button next to the timer (or the **P** key) stops the clock and
covers the board with a **Paused** panel: puzzle code, level, time and
mistakes, and a big **Resume** button (**P** or **Esc** also resume). The
number pad is hidden, and digits, erase, notes and undo do nothing while paused.

The pause is saved with the game (`paused` in `og.sudoku.v1`), so a reload or
reopening the app stays paused at the same time. Opening the app with an
unsolved game always starts paused, so the clock waits for the player.
Leaving the page (tab switch, screen off) still only stops the clock: coming
back resumes it unless the player had pressed Pause.

While a game is in progress, the menu's Sudoku card shows
`Continue: <code> <mm:ss>`.

## Sudoku combo rule

A **combo** is 3 or more correct entries within any 10 seconds, with no wrong entry
in between.

- "Correct" means the digit you put in matches the solution. Wrong entries keep the
  red strike-through and get no effect.
- The window slides: the combo number is how many correct entries you made in the
  last 10 seconds (an entry exactly 10 s old has dropped out). 3 shows "Combo x3",
  a 4th inside the window shows "Combo x4", and so on, each a little bigger. If you
  slow down, older entries drop out and the next quick entries start again.
- A wrong entry resets it to nothing.
- Notes, erases and undo do not count and do not reset it.
- **Each cell counts once** (v1.20.0): only the first time a cell gets its right digit.
  Putting the same right digit back after an erase or undo adds nothing and resets
  nothing (`Sudoku.countEntry`, saved as `counted` in `og.sudoku.v1`; an older save
  marks the right digits already on the board as counted).
- Wall-clock time (`Date.now()`), not the game timer. The combo is not saved.
- Code: `Sudoku.comboStep()` in `games/sudoku/sudoku.js`; tests in `tests/logic.test.js`.

## Sudoku Assist

**Assist** (Sudoku settings row, under the number pad): off by default, saved in
`og.sudoku.settings`. Two kinds of shading:

1. **Done (darker paper):** a whole row, column or 3x3 box is shaded once all 9 of its
   cells hold the right digit (givens plus your entries). A wrong digit keeps it
   unshaded. A part-filled row is not shaded.
2. **Where the digit cannot go (pale pencil wash with fine hatching):** the chosen
   digit is the selected cell's digit, or, on an empty cell, the last digit you
   tapped or typed (its pad key is underlined). Every row, column and box that
   already has that digit on the board is shaded. The clear cells left are where it
   can go.

Overlaps do not get darker: done wins over the wash, and the same-digit highlight and
the selected cell win over both. The wash is lighter than done and also hatched, so the
two differ by more than colour. With Assist on, the status line shows an **Assist** tag,
so a friend comparing times can see it, and the finished game is recorded in Stats with
`extra: { assist: true }` (counted as `sums.assist`, shown as "Solved with Assist"). Code: `Sudoku.assistShade()`.

v1.20.0: with Assist on, a **right digit is locked** (a small padlock): it cannot be changed
or erased, and tapping a number on it says "Assist: this digit is right, so it stays."
A wrong digit works as in normal play. A game that had Assist on at any time keeps its
**own best time**, as level `<level>-assist` (`Sudoku.bestKey`) in `og.sudoku.best` and Stats;
the Stats page shows Normal and Assist columns. Bests from before v1.20.0 stay Normal
(no old record says whether Assist was used).

## Sudoku: no overwrite (v1.20.0)

A digit never replaces another one you wrote. Tapping or typing a number on a cell
that holds your digit does nothing and shows "Erase first: tap Erase, or press and hold
the square." for 2.5 s. The words are the same for a right or a wrong digit, so it never
tells. **Press and hold** a cell (550 ms, under 12 px of movement) to clear it, like Erase.
Notes and Undo work as before. Code: `Sudoku.blockEntry()`.

## Files

```
games/sudoku/           index.html, sudoku.css, sudoku.js (logic), sudoku-ui.js
games/sudoku/lists/     pre-made puzzle lists for Hard, Expert, Master, Extreme (APPEND-ONLY)
tools/sudoku-lists/     grader + list builder for the Sudoku lists (not shipped)
```

## Tests

Run from the repo root.

```sh
# Effects: setting, reduced motion, Sudoku combo + Assist, one effect per game, clean-up:
NODE_PATH=/path/to/node_modules node tests/e2e-fx.js /tmp/fx-shots
# Sudoku v1.20.0: Erase first, press and hold, Assist lock, combo once, Assist bests + Stats, old save:
NODE_PATH=/path/to/node_modules node tests/e2e-sudoku.js /tmp/sudoku-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
