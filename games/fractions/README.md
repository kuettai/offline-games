# Fraction Pieces

School fraction puzzles as bar or pizza pieces: cut, fill and balance; P4, P5, P6 and Challenge, codes, daily, hints.

Folder `games/fractions/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).
Design: `offline-apps-design/maths-p46/bars-fractions/README.md` (with the user's picks in `../BUILD-BRIEF.md`).

## How to play and rules

Each puzzle shows a sum or a job on the card at the top. Two ways to play, switched under the card:

| Mode | How |
|---|---|
| **Steps** | Pick a size to cut the bars into (6ths, 8ths, 12ths, 24ths ...). When every bar cuts evenly, the bits line up and the working lines appear: at **P4 and P5** the game fills them in (`2/3 = 8/12`, `1/4 = 3/12`, `8/12 + 3/12 = 11/12`); at **P6 and Challenge** you type each blank. Then type the answer and OK. On tray puzzles you tap pieces from the tray instead; they snap in. |
| **Type answer** | Skip the steps: type the answer, OK. Fill the whole and Fewest are Steps only (Type answer is greyed, no pad). |

Answers: a whole number, or a fraction with the `/` key (`11/12`, improper `65/24` for mixed sums). An equal
fraction counts, with a note: `4/6` gives "Counts. Simplest is 2/3." A wrong answer shakes the box ("Not yet");
try again as often as you like, each wrong try is counted in the stats. Pizza view (the Bars / Pizza switch) is only
on Fill the whole and Equal fractions; bars read better everywhere else.

| Style | Level | You do | Answer |
|---|---|---|---|
| Fill the whole | P4 | Fill 1 whole exactly with n pieces from a tray (one family: 2-4-8, 3-6-12, 5-10, plus decoys) | the pieces, one answer |
| Equal fractions | P4 | `3/4 = ?/8`, or back to the smaller size `6/8 = ?/4` | the missing number |
| Add and take | P4 | related sizes, `1/4 + 1/2` | a fraction |
| Fraction of a set | P4 | `2/3 of 18 beads`: share into groups, take some | a number |
| Mixed numbers | P4 | `2 3/4 = ?/4`, or `11/4 = ? 3/4` | a number |
| Add and take | P5 | unlike sizes, common size up to 24, `2/3 + 1/4` | a fraction |
| Mixed numbers | P5 | `2 3/8 + 1/3` | a fraction |
| Balance | P5 | left `1 1/2`, right `5/6 + ?`: add pieces to the right until level, or type the gap | a fraction |
| Fraction x whole | P5 | `2/3 x 6` | a number or fraction |
| Divide by a fraction | P6 | how many `1/4` pieces fill `2 1/2`? | a number |
| Fraction / whole | P6 | `3/4 / 3` | a fraction |
| Ratio of pieces | P6 | a bar of 10 bits, red : blue = 2 : 3; how many red (or blue, or more)? | a number |
| Balance, fewest | Challenge | make both sides the same with the fewest unit pieces (1/2 1/3 1/4 1/6 1/8 1/12, as many as you like) | any set of the fewest pieces |
| Fill 2 wholes | Challenge | fill 2 wholes with exactly n pieces | the pieces, one answer |
| Balance | Challenge | 2-3 pieces left, 2 right, the gap | a fraction |

**Hint** (H): 1 a dashed red ring on the next part, 2 the tool to use glows and one line says why, 3 it does that
step (picks the cut, types the line, places the piece, or puts the answer in the box for you to OK). Hints are
counted. **Undo** (U) takes back the last cut, line or piece. **Show answer** ends the puzzle as not solved.

### Worked examples (each one is checked in `tests/logic-fractions.test.js`)

| | Puzzle | Answer |
|---|---|---|
| P4 a | Fill 1 with 4 pieces from 1/2, 1/4, 1/4, 1/8 x3, 1/3 | 1/2 + 1/4 + 1/8 + 1/8 (the only way) |
| P4 b | 3/4 = ?/8 | **6** |
| P4 c | 2/3 of 18 beads | 18 / 3 = 6 in each group, **12** |
| P4 d | 2 3/4 = ?/4 | **11** |
| P5 a | 2/3 + 1/4 | 8/12 + 3/12 = **11/12** |
| P5 b | Left 1 1/2, right 5/6 + ? | **2/3** |
| P5 c | 2/3 x 6 | **4** |
| P6 a | How many 1/4 pieces fill 2 1/2? | **10** |
| P6 b | Bar of 10 bits, red : blue = 2 : 3, red? | 5 parts of 2, **4** |
| P6 c | 3/4 / 3 | 9/12 / 3 = **3/12 = 1/4** |
| C a | Left 2 1/4, right 3/4 + 5/6 + ?, fewest pieces | gap 2/3: 1/2 + 1/6, **2** pieces |
| C b | Fill 2 wholes with 6 pieces from 1/2, 1/3 x3, 1/4 x3, 1/6 x2 | 1/2 + 1/4 + 1/4 and 1/3 x3 (the only set) |

## Generator and checks

All maths is in whole bits of one common size (the LCD), so there are no float errors (`fractions.js`, no DOM).
A code picks a style allowed at its level and its numbers from a seeded `mulberry32`; the puzzle is kept only if
`valid()` passes, else the next draw is tried:

| Check | Why |
|---|---|
| Fill: exactly one answer with n pieces (`fillAnswers`, a bounded subset count over the tray) | fair; a decoy never makes a second answer |
| Fewest: the minimum is known (`fewest`, coin change), 2-4 pieces; any set of that size wins | ties are fine |
| Common size <= 24, a fitting cut among the 4 sizes and at least one that does not fit | bits stay readable |
| Every working line has a whole answer, and the last line gives the answer | the steps are true |
| Typed answer: whole when it should be, not whole for fraction sums, not printed in the puzzle | no copying |

**Codes:** `4-01234`, `5-`, `6-`, `C-` and five digits. **# Code** takes `c 77` or `5-1234`; `?p=6-00042` links
open it, offline too. **Daily**: one puzzle a level from the local date (FNV hash, like Letter Sums), the same for
everyone. **Share**: the code and a link.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.fracs.v1` (code, mode, view, the steps as
`acts`, the typed box, tries, hints, time; the board is rebuilt from the code) and reopened paused. The mode and
view you last used are kept in `og.fracs.settings`. Stats: played, solved, streak, best time per level, solved with
no hints, solved with Steps, hints used, wrong tries, answers shown. Leaving a started puzzle for a new one counts
as not solved. Effects: a pop on a cut that fits and a line typed, a snap on each piece, confetti on a win; reduced
motion turns the shake, snap and beam swing off. The level picker shows **Challenge** whole at 320 px (smaller type, as
Bar Models); tray pieces are at least 44 px wide, so the 1/12 label fits at 320 px.

## Files

```
games/fractions/        index.html, fractions.css, fractions.js (rules, generator, solvers, codes), fractions-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-fractions.test.js   # fractions, answers, 600 codes a level, lines, tray solver, codes, daily, README examples
# Steps + Type solves, wrong shake, P6 typed lines, hints 1-3, Fill (pizza) + save/reload paused, Fewest, Show answer,
# keys, pause, Enter #, daily, 390 + 320 light + dark, reduced motion, Continue, stats, precache, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8700-8799 node tests/e2e-fractions.js <outDir>
```
