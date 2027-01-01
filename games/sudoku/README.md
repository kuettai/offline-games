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
so a friend comparing times can see it. Code: `Sudoku.assistShade()`.
v1.347.0: Assist shading (and its lock) does **not** mark a game: a win with it on is a plain win (plain best,
no tag in the result). Only a **Next trick** tap or a **Pip hint** marks a game helped (`S.helped`): its win keeps
its own best as `<level>-assist`, says "with hints", and goes to Stats with `extra: { assist: true }` (counted as
`sums.assist`, shown as "Solved with hints"). Old saves: `S.helped` comes from their `tricks`/`phints` counts;
old `-assist` bests stay as they are.

v1.20.0: with Assist on, a **right digit is locked** (a small padlock): it cannot be changed
or erased, and tapping a number on it says "Assist: this digit is right, so it stays."
A wrong digit works as in normal play. (v1.20.0-v1.346: a game that had Assist on at any time kept its
own best as `<level>-assist`; since v1.347.0 only helped games do, see above.)
The Stats page shows Normal and Helped columns. Bests from before v1.20.0 stay Normal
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

## Cross (v1.233.0, Linked games Phase 7)

**Cross** (last but one in the level list): rows, columns, boxes and both long diagonals each hold 1-9; the diagonals are
tinted (light and dark). Its own pure file `sudoku-cross.js` (`SudokuCross`: solver with the diagonals, generator,
`C-12345` seed codes, units for the done sweep and Assist), so `generate()`, `solve()`, the lists and every old code stay
the same. About 28 givens, one answer. No daily, no Challenge. Stats level `cross`. A gated mode: 5 wins at Expert, Master
or Extreme open it (a win there records `extra.top`; an old Expert+ best counts 1), or a Futoshiki 7 x 7 win (link), or
30 Pennies, in the Passport Collection (`sudoku.mode.cross`, `js/mode-gate.js`). Locked: the pick reads "Cross (locked)"
and a `C-` code says the task instead of starting. Do not change `solveX`, `generate` or the seed mix in
`sudoku-cross.js`: shared C codes would change (`tests/logic-link7.test.js` pins two).

## Challenge (v1.226.0)

The Challenge button deals a Master or Extreme list puzzle run through `transform` with a fresh random seed
(`Sudoku.challengeDeal`), so no code and no remembered answer. Assist is off and locked; Mistakes shows "n of 2"; a 3rd
mistake ends the try (`Sudoku.challengeState`, saved as `lost`, so a reload does not reset it); leaving it for another
game loses it; the next try is a new deal. A clean win records `extra: { challenge: true }`, which opens Pip Climb's
Marked Deck pact (Linked games, `js/link.js`). Stats and bests count it as its level.

## Pip hint (v1.227.0)

With Linked games on and a Pip hint token held (bought in the Pip Passport, 2 Pennies), a **Pip hint** button shows under
the number pad (`js/link-hint.js`). It fills one right digit: the picked cell when it is empty or wrong, else the open cell
with the most filled peers. It is hidden in a daily, a Challenge, a paused or solved game. A hinted game counts as helped ("with hints")
(its own best, Stats "Solved with hints") and records `extra.hints`.

## Sudoku Learn (v1.244.0)

**Learn** (next to Challenge) opens 27 lessons, one solving trick each, in 6 chapters. All are open; Next up points at
the first not tried. A lesson: **Show** (3-5 frames), **Try it** (one move on a new board), **Check**, **Practice**
(3 boards, then A real puzzle: a list code or a live level; W-Wing, empty rectangle, unique rectangle and the ring get
a 4th board instead). A placing trick is tap cell, tap digit; a clearing trick is tap each cell that loses notes, then
Check. Hint: area, then trick cells, then plays it. Progress: `og.sudoku.learn` `{ v, l: { id: { t, p } }, at }`.

- Stepper: `sudoku-steps.js` (pure). `Steps.next(g, c)` returns `{ trick, digit, cells, area, place, clear }`.
  `Steps.grade` must equal `tools/sudoku-lists/grader.js` on the lists (test).
- Positions: `node tools/sudoku-tutorial/build.js` rewrites `data/lesson-grids.js` (seeded, same output each run).
- **Next trick** (under the pad): tap 1 names the trick, tap 2 lights it, tap 3 plays it. Fresh candidates from the
  right digits (never the player's notes), less the notes it cleared before (`tk` in the save). A wrong digit is
  shown first. Counts as Assist (`extra.tricks`). Not in a daily, Challenge, Cross, paused or solved.
- Passport: Chalk board paper (10 lessons tried), and Cross opens when every chapter 4 lesson is tried.
- **Helpers earned in Learn** (v1.286.0, `sudoku-helpers-ui.js`, in More). Locked, the button says which lesson opens
  it and opens that lesson. Open, it is a toggle, off until turned on; the first time back in play a toast says it
  opened. Neither counts as a hint.
  - **Ring count** (lesson 28, Phistomefel ring; `sudoku-ring.js`, pure): a strip under the board with each digit's
    count in the 4 corner boxes and in the ring; a column lights when they differ and cells are open. Placed digits
    only. `og.sudoku.ring`. On a short phone it takes its room from the gaps and the keys (44 px), so the keys stay on.
  - **UR finder** (lesson Unique rectangle; `sudoku-ur.js`, pure): a Find UR button under the pad lights a type 1
    unique rectangle in the player's OWN notes (never solver candidates) and strikes the pair in the cell that can
    lose it; tap again for the next. Changes nothing. None: "No unique rectangle in your notes", plus "add notes
    first" when empty cells have no notes. Off in a Challenge. `og.sudoku.ur`.
