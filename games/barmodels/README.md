# Bar Models

School word problems for P4 to P6, solved the model-method way: draw the story as bars cut into equal units, then work out one unit. Levels P4, P5, P6 and Challenge; codes, daily, hints, show answer.

Folder `games/barmodels/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).
Design: `offline-apps-design/maths-p46/bars-fractions/` (README, mocks) and `maths-p46/BUILD-BRIEF.md` (the user's picks).

## How to play

Read the story; the red **?** is what it asks. Two ways to answer (the switch under the story):

| Mode | How |
|---|---|
| **Steps** | Build the model, tap **Check**. A right model solves itself at P4 and P5 (the lines appear one by one, each unit fills with its value, the ? turns into the answer). At P6 and Challenge you type each line (`1 unit = 46 ÷ 2 = [  ]`). Win with the **Model built** badge. |
| **Type answer** | Skip the model: type the number, OK. Win with no badge. |

| Tool | Does |
|---|---|
| + Bar | A new bar. Pick who it is from the chips (names from the story, plus "Raj after" for before-after stories) |
| Units | − n + for the picked bar (1-6 at P4, 10 at P5, 15 at P6 and Challenge). All units are one size |
| + Bit | A piece that is not a unit (Mei's 14 more). Type its number |
| Brace | Tap the first and the last part of one bar, or a part on two bars for a total; a name braces its whole bar. Then type a number from the story, or **?** |
| Check | Reads the model. Wrong: the first wrong part gets a red ring and one line, a wrong try |

Tap a bit or a brace to label it again; ⌫ on an empty answer removes it. **Remove** in the bar panel drops a bar.
Wrong answers shake, say "Not yet" and count as a wrong try (stats only; no limit).

**Hints**, 3 a puzzle: (1) a dashed red ring on the next part, (2) the tool to use glows with one line why, (3) it does that step.
After Check, a hint rings the line, then says where its number comes from, then fills it. In Type answer, hints give the working one line at a time, never the answer. **Show answer** builds the model and ends the puzzle as not solved.

## The model check

The story is a few amounts (`Ali = 3u`, `Ben = 1u`, `Ali + Ben = 48`). The check looks for one unit size that makes every bar its person's true amount
(a blank bit takes the rest), every label true for what it covers, every story number on the model, and the one **?** on the asked amount.
Labels must be numbers printed in the story, so a model cannot carry a worked-out number. Any order of bars counts, and any whole multiple of the
units (6 and 2 units for Ali and Ben, 1 unit = 6); the lines then use your units.

## Levels and types

| Level | Types | Units |
|---|---|---|
| P4 | n times as many + total; n more + total (a bit); n times as many + difference | ≤ 6 |
| P5 | before-after (same at first, one gives away); ratio with the total or the difference; a fraction used, the rest known | ≤ 10 |
| P6 | fraction of the rest (1/a, then b/c of the rest); percentage + difference; both change (same at first, both give away, then n times) | ≤ 15 |
| Challenge | transfer of a fraction, then the same; transfer of a number, then n times (bars for "after"); ratio, one gives, then the same; fraction of the rest with bag/shoes bars | ≤ 15 |

Money is whole dollars only. Stories say "Not drawn to scale". The name "Bar Models" is the school term; the trademarked series name is never used.

## Generator

`barmodels.js`: a seeded `mulberry32` from the code picks a type for the level, two names with different first letters, a thing and a **unit value**;
every story number is made from these, so every answer and step is whole. Each type also builds the game's own model and the working lines.
A puzzle is kept only if: its own model passes the check, every line is a whole number 1-9999, the step count fits the level (P4 2-3, P5 and P6 3, Challenge 3-4),
the answer is not a number in the story, a bit is 0.3-0.9 of a unit, and a unit is at least 18 px wide at 320 px (names go above long bars).

## Worked examples (2 a level, 4 at Challenge)

| Code | Story | Working | Answer |
|---|---|---|---|
| `4-00037` | Kim has 4 times as many cards as Dan. Kim has 81 more cards than Dan. How many cards does Kim have? | 3 units = 81 → 1 unit = 81 ÷ 3 = 27 → Kim = 4 units = 4 × 27 = 108 | **108** |
| `4-00074` | Ali has 14 more marbles than Lina. They have 106 marbles altogether. How many marbles does Lina have? | 2 units = 106 − 14 = 92 → 1 unit = 92 ÷ 2 = 46 | **46** |
| `5-00037` | Tom and Raj had the same number of beads. Tom gave away 9 beads. Then Raj had 4 times as many beads as Tom. How many beads did Raj have? | 3 units = 9 → 1 unit = 9 ÷ 3 = 3 → Raj = 4 units = 4 × 3 = 12 | **12** |
| `5-00074` | Tom gave away 2/5 of his stickers. He had 39 stickers left. How many stickers did Tom have at first? | 3 units = 39 → 1 unit = 39 ÷ 3 = 13 → At first = 5 units = 5 × 13 = 65 | **65** |
| `6-00037` | 25% of the people at a show are adults. The rest are children. There are 46 more children than adults. How many people are there in all? | Each unit is 25%. Difference = 3 − 1 = 2 → 1 unit = 46 ÷ 2 = 23 → In all = 4 units = 4 × 23 = 92 | **92** |
| `6-00074` | Lina and Sam had the same number of beads. Lina gave away 12 beads and Sam gave away 58 beads. Then Lina had 3 times as many beads as Sam. How many beads did Sam have left? | 2 units = 58 − 12 = 46 → 1 unit = 46 ÷ 2 = 23 → Sam left = 1 unit = 23 | **23** |
| `C-00037` | The ratio of Lina’s beads to Omar’s was 9 : 5. Lina gave 24 beads to Omar. Then they had the same number. How many beads did they have altogether? | Difference = 9 − 5 = 4 units; half of it is given = 2 → 1 unit = 24 ÷ 2 = 12 → Altogether = 14 units = 14 × 12 = 168 | **168** |
| `C-00111` | Lily and Mei had 288 pens altogether. Lily gave 1/7 of her pens to Mei. Then they had the same number. How many pens did Mei have at first? | Lily = 7 units, after = 6, so Mei = 6 − 1 = 5 → 12 units = 288, 1 unit = 24 → Mei = 5 units = 120 | **120** |
| `C-00296` | Mei and Lily had 152 beads altogether. Mei gave 21 beads to Lily. Then Lily had 3 times as many beads as Mei. How many beads did Mei have at first? | After: Mei 1 unit + Lily 3 units = 4 → 1 unit = 152 ÷ 4 = 38 → Mei at first = 1 unit + 21 = 59 | **59** |
| `C-00740` | Kim spent 1/2 of her money on a bag and 3/5 of the rest on shoes. The bag cost $32 more than the shoes. How much did the shoes cost? | Units in the whole = 2 × 5 = 10 → Bag = 5 units, shoes = 3 × 1 = 3 → Difference = 2 units = $32, 1 unit = 16 → Shoes = 3 units = 48 | **$48** |

## Codes, daily, save, stats

**Codes** `4-00000` to `C-99999` (# Code takes `c 42`, `P6-7`), and `?p=4-01234` links, offline too. **Daily**: one puzzle a level from the local date
(FNV hash), the same for everyone. **Share**: the code and a link. Timer, **Pause** (button, P, Esc), pause when hidden; saved in `og.bars.v1`
(code, mode, model, undo list, lines typed, tries, hints, time) and reopened paused. Stats (`barmodels`): played, solved, best time per level,
streak, solved with no hints, solved with the model, hints used, answers shown. Leaving a started puzzle for a new one counts as not solved.

## Files

```
games/barmodels/   index.html, barmodels.css, barmodels.js (codes, generator, checker, lines, hints), barmodels-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-barmodels.test.js   # codes, daily, 600 codes a level pass every check, the checker (order, scale, wrong parts), hints reach the model, README examples
NODE_PATH=/path/to/node_modules E2E_PORTS=8650-8674 node tests/e2e-barmodels.js <outDir>   # 390 + 320, light + dark, both modes, hints, shake, save, offline
```
