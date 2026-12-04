# Hidden Sums

Fill in a long division or multiplication.

Folder `games/hidden/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).

## How to play and rules

Skeleton sums: a whole worked long division or long multiplication, set out
the school way and right-aligned, with most digits hidden in boxes and a few
printed as clues. Two tabs, **Division** and **Multiplication**; each keeps its
own game, so switching tabs never loses one (an unfinished game opens paused).

```
     1 2 3 6            # # 7
 7 ) 8 6 5 3          x   # #
     7                -------
     -                # # # #
     1 6            # # # 2
     1 4            ---------
     ---            # # # # #
       2 5
       2 1
       ---
         4 3
         4 2
         ---
           1
```

Each box is one digit, and digits can repeat (unlike Letter Sums). No number
of two or more digits starts with 0. The shape is part of the puzzle: how long
every row is and where it sits. Division: quotient on top, divisor left of the
bracket, dividend under the bar; each step's product under the current number,
a rule, then the difference with the next digit brought down; the last row is
the remainder. Multiplication: top x bottom, one partial product row per bottom
digit (each shifted one place left), a rule, the sum. Every quotient digit and
every bottom digit is 1-9, so there is always a row per digit (the standard
layout).

Tap a box (or use the arrow keys), then a digit (or type 0-9); Backspace or
**Clear** empties it; **Undo** takes back a step.

**Every puzzle has exactly one answer.** `hidden.js` picks two numbers from a
seeded `mulberry32`, works the sum, and starts with every box hidden. While the
solver finds another pair of numbers that fits the shape and clues, it prints
one digit where that other pair differs (a seeded pick, preferring rows with no
clue yet), which rules it out. Level 4 and Multiplication Level 1 then drop
every clue the answer does not need. The solver never tries every dividend:
for each divisor it keeps only the quotient digits whose product row has the
right length and clues, picks the remainder, then builds the quotient from its
last digit up. With the lower quotient digits and the remainder known, the
difference above them is fixed, so each partial row and each dividend digit is
checked as soon as its quotient digit is chosen. Multiplication: for each top
number, each bottom digit's row is checked on its own, then the rows are
combined, with answer clues checked from the right as rows are added.
`tests/logic.test.js` checks the solver against brute force on the small levels.

| Level | Division | Multiplication | Clues |
|---|---|---|---|
| 1 | 4-digit / 1-digit | 2-digit x 2-digit | M1: only those needed |
| 2 | 5-digit / 1-digit | 3-digit x 2-digit | as added |
| 3 | 5-6 digit / 2-digit | 4-digit x 2-digit | as added |
| 4 | 6-7 digit / 2-digit | 3-4 digit x 3-digit | only those needed |

Multiplication Level 1 is 2 x 2, not 3 x 1: a 3 x 1 sum needs about half its
digits printed before only one answer fits, so little is left to do. A 3-digit
divisor was tried for Division Level 4: p95 684 ms and up to 40 s in node, too
slow to make on a phone, so Level 4 stays at 2 digits.

**Generation time** (node on the build host, 100 codes per level): p95 is
20 ms or less at every level (Division 0.2 / 0.3 / 3.2 / 5.6 ms, Multiplication
0.2 / 0.7 / 9.4 / 19.5 ms; see `REPORT-v1.6.0.md`). A phone 3-5x slower stays
under 100 ms, so nothing is precomputed.

**Check** says how many filled boxes are wrong, never which; a wrong Check is a
mistake. When every box is filled it checks by itself (free). **Hint** gives one
step of the working for the first box (in working order) still empty or wrong,
with that box as `?`: "Step 2: 7 x ? = 42", "Step 3: 25 - 21 = 4, then bring down
the 3: ?", "Last digit, row 1: 4 x ? ends in 2. So ? is 3 or 8.", "Add the rows: 2289 +
13080 = ?". It is built from the answer, so it never contradicts it. **Reveal**
fills one box (the selected one if it is not right yet, else the hinted one)
and locks it. Both count as hints; the same hint twice is counted once.

**Codes:** `D<level>-<seed>` (division) and `M<level>-<seed>` (multiplication),
like `D2-01234`. Enter # takes `D2-01234`, `d2 1234` or `D201234`. `?p=D2-01234`
links open it on the right tab, offline too; `?mode=M` opens the Multiplication
tab. **Daily**: one puzzle per mode and level from the local date. **Share**: the
code and a link; the result share has the time and hints, no digits.

Timer, **Pause** (button, P, Esc), pause when the page is hidden, saved in
`og.hidden.D.v1` / `og.hidden.M.v1` (the code and your digits; the puzzle is
rebuilt from the code) and reopened paused; the tab is in `og.hidden.settings`.
Effects: a small pop on a number's boxes when the last of them is filled (right
or wrong, so it tells nothing), confetti on a win. Stats: two entries,
`hidden-div` and `hidden-mul`, so the modes keep their own played, solved,
best time per level, hints used and streak.

## Files

```
games/hidden/           index.html, hidden.css, hidden.js (solver, generator, codes, hints), hidden-ui.js
```

## Tests

Run from the repo root.

```sh
# Hidden Sums: both tabs, solve, check, hint, reveal, keys, row pop, pause/save, codes, daily, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-hidden.js /tmp/hidden-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
