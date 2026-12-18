# Angle Hunt

Find the marked angle x in a school geometry figure (at Challenge: x, then y); P4, P5, P6 and Challenge, Type answer or Steps with rule chips, 3-stage hints, codes, daily.

Folder `games/anglehunt/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).
Design: `offline-apps-design/maths-p46/angles-area/` (README, mockups) and the build brief `maths-p46/BUILD-BRIEF.md` (the user's picks).

## How to play

The card says **Find x.** (or **Find x, then y.**), the level and the step count. The figure is drawn
in code from true numbers bent by up to 10 degrees, and says **Not drawn to scale**, like exam papers.
Printed angles are in ink, angles to find are blue letters (a, b, c ...), x and y are red.

| Mode | How it works |
|---|---|
| Type answer | Type the degrees on the pad, press OK. Wrong: the line shakes, "Not yet", a wrong try (no limit). At Challenge x first, then y. |
| Steps | Tap an angle on the figure, then a rule chip (either order). If the rule gives that angle from what is known, the line is written (`a = 180° − 115° = 65°`) and the angle fills in with a pop. At **P6 and Challenge** the line ends `= ?` and you type its answer. A rule that does not fit gives a reason ("Triangle 180° needs the other angles in this triangle first") and a wrong try. |

Each level shows the same chips for every puzzle, so the list never gives the answer away:
P4 Line 180°, Point 360°, Opposite =, Right 90°; P5 adds Triangle 180°, Isosceles = =, Equilateral 60°,
4 sides 360° (with parallelogram pairs); P6 adds Radius = =; Challenge adds Parallel Z F C.

**Hint** (3 stages, each counts): 1 rings the next angle to find, 2 also lights its chip and gives the
rule, 3 fills it in like a step. On a P6 `= ?` line a hint fills that line. **Undo** takes back the last
line. **Show answer** writes every step and ends the puzzle as not solved. Units are printed for you.

## Levels

| Level | Steps | Figures |
|---|---|---|
| P4 (`4-`) | 1 | straight lines with 1-2 rays, angles at a point (3 or 4, or with a right angle), crossing lines, a right angle split by a ray; free angles mostly in 5s |
| P5 (`5-`) | 2 | triangle on a line (outside angles), isosceles, equilateral on a line, 4-sided shape with outside angles, parallelogram, right-angled triangle, crossing lines over a triangle (plain and isosceles) |
| P6 (`6-`) | 3 | circle with radii (with and without BC), square with an equilateral triangle inside (no numbers given), triangle split by AD = DC, plus the P5 figures with 3-step picks |
| Challenge (`C-`) | 3-6, x then y | parallel lines with a triangle (plain and EF = EG), triangles in triangles, circle, square + equilateral, mixes |

## Generator and solver (`anglehunt.js`)

A **template** is a figure with named angles, their values from the free numbers, the **relations**
between them (sum to 180/360/90 with a chip, equal, equilateral 60, isosceles base = (180 − top) ÷ 2) and
a drawing. The **solver** knows only the level's chips: from the printed angles it fills every angle a
chip can give, round by round. For each template and level, every pick of up to 3 printed angles, x (and y)
is worked once (`configs`) and kept when x fills in, the step count is in the band, every printed angle is
used, and (Challenge) y comes after x. A puzzle (`generate`) is a seeded template, pick and numbers, kept
when every angle used is a whole number in 15°-175°, x is not a printed number, and the drawing's
labels touch nothing (a box test on every label and point name against the others, the lines, ticks and
the frame). Otherwise it tries the next numbers. All chips are straight sums, so a filled x is the one answer.

**Codes:** `4-00000` to `C-99999` from `mulberry32`. **Daily**: one per level from the local date
(FNV-1a, like Letter Sums), the same for everyone. **Save** (`og.anglehunt.v1`): the code, the lines, hints,
wrong tries, time; the figure is rebuilt from the code. Mode and level: `og.anglehunt.settings`.
**Stats** (`anglehunt`): played, solved, streaks, best time per level, solved with no hints, hints, wrong tries, answers shown.

## Worked examples (tests/logic-anglehunt.test.js checks each)

| Level | Figure | Given | Steps | Answer |
|---|---|---|---|---|
| P4 | AOB a straight line, one ray | 48° | x = 180° − 48° | **132°** |
| P4 | three rays at a point, one right angle | 125° | x = 360° − 90° − 125° | **145°** |
| P5 | triangle ABC on line DCBE | 70° at C, 115° outside at B | a = 180° − 115° = 65°; x = 180° − 65° − 70° | **45°** |
| P5 | AB = AC | base 52° | a = 52°; x = 180° − 52° − 52° | **76°** |
| P6 | circle, centre O, diameter AC | 34° at A | a = 34°; b = 180° − 34° − 34° = 112°; x = 180° − 112° | **68°** |
| P6 | square ABCD, equilateral DEC inside | none | a = 60°; b = 90° − 60° = 30°; x = (180° − 30°) ÷ 2 | **75°** |
| Challenge | AD = DC, BDCE a line | 72° at B, 46° at A | a = 62°; b = 118°; x = (180° − 118°) ÷ 2 = **31°**; y = 180° − 31° | **149°** |
| Challenge | AB ∥ CD, triangle EFG | 50° (AEF), 108° (EGD) | x = 180° − 108° = **72°**; a = 72°; y = 180° − 50° − 72° | **58°** |

## Tests

- `tests/logic-anglehunt.test.js`: 600 codes per level solvable, in band, every check, ≥ 450 distinct and ≥ 7 figures;
  same code same puzzle; 40 dailies per level valid; the checker's reasons and lines; hints follow the plan; the examples above.
- `tests/e2e-anglehunt.js`: menu card, Type answer (wrong shake, x then y, Solved), Steps at P5 (wrong rule, undo, full solve)
  and P6 (hints 1-3, `= ?` lines typed, wrong line), save and reload paused, Show answer, Enter #, Daily,
  390 + 320 light and dark (no sideways scroll, chips fit and 44 px, "Challenge" fits the picker), reduced motion,
  menu Continue, stats page, precache, 0 outside requests, offline loads.

Not done: stars (no chip for the star rule), and angle parts adding up inside one angle (no chip), so the design's
Challenge a "y = 46° + 31°" is a y = outside angle here.
