# Letter Sums

Crack the digits of a letter addition; four levels, hints, codes, daily, an optional no-solution twist.

Folder `games/letters/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).

## How to play and rules

A cryptarithm: an addition written in letters, like a school worksheet.

```
   SEND
 + MORE
 ------
  MONEY
```

Each letter is a different digit, the same letter is always the same digit,
and no number starts with 0. Tap a letter key, then a digit (or type A-J, then
0-9; Backspace clears; Enter checks). A digit another letter holds is grey with
that letter on it; tapping it moves the digit to the selected letter. **Undo**
takes back a step. Only addition ships; the solver is written so subtraction
(A - B = C is C + B = A), multiplication and long division can be added later.

**Every puzzle has exactly one answer.** `letters.js` picks real numbers from a
small set of digits, adds them, maps the digits to random letters A-J, then the
solver must find exactly one answer, or the puzzle is thrown away and the next
is tried. The solver goes column by column from the right with the carry: it
tries digits only for the letters on top, and the letter below is then fixed
(`(sum + carry) % 10`), so it never tries all 10! maps. Everything comes from
a seeded `mulberry32`, so a code always builds the same puzzle.

| Level | Rows added | Digits per number | Letters |
|---|---|---|---|
| 1 | 2 | 3-4 | 4-5 |
| 2 | 2 | 4-5 | 6-7 |
| 3 | 2 | 5-6 | 8-9 |
| 4 | 3 | 4-5 | 8-10 |

More letters means fewer repeats to lean on, longer numbers mean more columns,
and three rows give carries up to 2, so each level asks more.

**Generation time** (node on the build host, 100 codes per level, twist on):
p95 is under 20 ms at every level (see `REPORT-v1.5.0.md`); a phone 3-5x slower
is under 100 ms, so nothing is precomputed.

**Check** says how many of the letters you have filled are wrong, never which
ones; a wrong Check is a mistake. When every letter is filled it checks by
itself (free). **Hint** gives one column-logic hint for where you are, such as
"The answer is one digit longer than the numbers you add, so its first letter,
M, must be 1" or "Look at the tens column: E can only be 2, 5 or 7". The hint
comes from the solver: each letter starts with 0-9 (1-9 if it leads), each
column keeps only values that can add up with some carry, a letter left with
one digit takes it from the others, repeat. That only removes values no answer
can use, so a hint never contradicts the answer. **Reveal** shows one letter's
digit and locks it (Undo cannot go back past it). Both count as hints, shown in
the status line, the result and Stats. The same hint twice is counted once.

**No-solution twist** (setting, off by default, `og.letters.settings`): about 1
in 6 new puzzles has NO answer. The generator makes one by changing a single
letter of a real puzzle to another letter it already has, and keeps it only if
the solver proves there is no answer. Press **No solution**: right is a win,
wrong is a mistake and play goes on. Twist codes carry an `N` (`S2N-01234`) so a
friend gets the same puzzle whatever their setting. With the twist, Check counts
columns that do not add up (and only when every letter is filled), because
"wrong letters" means nothing when there is no answer. Reveal on a no-answer
puzzle says so (a hint). The daily never has the twist.

**Codes:** `S<level>-<seed>`, like `S2-01234` (S = sum). Enter # takes `S2-01234`,
`s2 1234` or `S21234`. `?p=S2-01234` links open it, offline too. **Daily**: one
puzzle per level from the local date (FNV hash, like Sudoku). **Share**: the code
and a link; the result share has time and hints, no letters or digits.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.letters.v1`
(the code and your letters; the puzzle is rebuilt from the code) and reopened
paused. Effects: a small pop on the digits of a column when it becomes fully
filled (right or wrong, so it tells nothing), confetti on a win. Stats: played,
solved, best time per level, hints used, streak.

## Files

```
games/letters/          index.html, letters.css, letters.js (solver, generator, codes, hints), letters-ui.js
```

## Tests

Run from the repo root.

```sh
# Letter Sums: solve, check, taken digits, hint, reveal, twist, pause/save, codes, daily, stats, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-letters.js /tmp/letters-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
