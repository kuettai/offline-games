# Shape Area

Find a missing side, an area or a perimeter: rectangles and L-shapes, triangles and shaded parts, circles and part circles; P4, P5, P6 and Challenge, Type answer or Steps, 3-step hints, codes, daily.

Folder `games/shapearea/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).
Design: `offline-apps-design/maths-p46/angles-area/` (README, mockups) and the picks in `maths-p46/BUILD-BRIEF.md`.

## How to play

The card asks for one thing (Challenge: **x**, then **y**). The figure says
**Not drawn to scale**, like exam papers: sides are drawn up to about 10% off.
The unit is printed for you: cm for a length, cm² for an area.

| Mode | How it works |
|---|---|
| Type answer | Type the number on the pad, press OK. Wrong: the answer line shakes, "Not yet", try again (no limit; wrong tries count in stats only). |
| Steps | Tap a rule chip. It fills the next part it can (tap a letter on the figure first to pick that part). P4-P5: the game does the sum and writes the line. P6 and Challenge: the line shows `= ?` and you type the answer. A chip that does not fit says why and counts as a wrong try. |

Each level shows the same chips for every puzzle, so the chip list never gives the answer away.

| Chip | Rule | From |
|---|---|---|
| Opposite sides = | Opposite sides of a rectangle match; in an L-shape the long side = the two short ones | P4 |
| Add sides + | Perimeter: add all sides (and back: half the perimeter = l + b) | P4 |
| Rectangle l × b | Area = length × breadth (and back: side = area ÷ length) | P4 |
| Square s × s | Area = side × side (and back: the side from the area) | P4 |
| Triangle ½ b h | Area = ½ × base × height, the height can be outside (and back: height) | P5 |
| Take away big − small | Shaded = big − small | P5 |
| Cut up parts | Split into parts, add the parts | P5 |
| Circle π r² | Area of a circle; the radius is half the diameter | P6 |
| Round edge 2 π r | Length round a circle (π × d; and back: d = length ÷ π) | P6 |
| Part circle ÷ 2, ÷ 4 | Half and quarter circles, their area and curved edge | P6 |

**Hints** (each counts): 1 a dashed ring on the next part (named in words when
it is not drawn, like "Rectangle"), 2 the chip to use glows and one line why, 3
the step is done for you. Then it starts again on the next part.
**Undo** takes back a step or a typed answer. **Show answer** writes all the
working and counts as not solved.

## Levels

| Level | Steps | Shapes | Numbers |
|---|---|---|---|
| P4 (`4-`) | 1-3 | rectangles, squares, L-shapes | whole cm, sides ≤ 20 |
| P5 (`5-`) | 1-3 | triangles (height inside or outside), shaded = big − small, cut up, house shapes | whole numbers |
| P6 (`6-`) | 1-3 | circles, half and quarter circles, rings, a circle cut from a rectangle | up to 2 decimals |
| Challenge (`C-`) | 3-5 | x then y: circle in a square, four quarters, track, leaf, mixes | up to 2 decimals |

The card always says which π: **Take π = 22/7** when the radius is a multiple of
7, **Take π = 3.14** otherwise. Worked examples (all in `tests/logic-shapearea.test.js`):

| Level | Puzzle | Working |
|---|---|---|
| P4 | rectangle, side 12 cm, area 96 cm² | 96 ÷ 12 = **8 cm** |
| P4 | L-shape 10 × 8, top 4, right 3 | a = 10 − 4 = 6, b = 8 − 3 = 5; 10 + 8 + 4 + 5 + 6 + 3 = **36 cm** |
| P5 | base 14, height 9 (outside) | ½ × 14 × 9 = **63 cm²** |
| P5 | shaded triangle in 16 × 10 | ½ × 16 × 10 = **80 cm²** |
| P6 | circle r = 7 | 22/7 × 7 × 7 = **154 cm²** |
| P6 | quarter circle r = 14, perimeter | 2 × 22/7 × 14 ÷ 4 = 22; 22 + 14 + 14 = **50 cm** |
| Challenge | leaf in a 10 cm square | 3.14 × 10 × 10 ÷ 4 = 78.5; 78.5 + 78.5 − 100 = **57 cm²** |
| Challenge | square 196 cm², circle fits | x × x = 196, so x = **14 cm**; r = 7; 22/7 × 7 × 7 = 154; y = 196 − 154 = **42 cm²** |

## Generator and solver

`logic/*.js`, 5 parts in load order: core + P4, p5-p6, challenge, solve, codes (no DOM; `shapearea.js` is the node entry tests require). A puzzle is a **template** (a figure with named parts
and rules between them, 34 in all, 8-9 a level) plus numbers from a seeded
`mulberry32`. The template's rules work out every part. Then **the solver**,
which knows only the level's chips, starts from the given parts and fills every
part a chip can fill, round by round; the rules it needed are the steps. A
puzzle is kept only when:

| Check | Why |
|---|---|
| the targets fill with the level's chips | it can be solved at this level |
| the step count is in the level's band | P4 1-3, Challenge 3-5 |
| every given part is used | no extra numbers |
| every number is whole (P4-P5) or has at most 2 decimals (P6, Challenge) | easy to type |
| a target is not a given number | no copying |
| sides ≥ 2 cm, no triangle angle under 14°, not longer than 3.4 × its height | the drawing looks right |
| no two labels touch, all inside the card (a box test) | readable at 320 px |

Otherwise the next numbers from the same seed are tried. The chips are all
straight sums, so a puzzle the solver fills has exactly one answer. The P6
note: the design's band says 2-3 steps, but its own example (circle r = 7) is 1
step, so P6 is 1-3.

**Codes:** `4-00000` to `C-99999`. # Code takes `c 22051` or `4#6133`; `?p=4-06133`
links open it, offline too. **Daily**: one puzzle per level from the local date
(FNV hash, like Letter Sums), the same for everyone. **Save**
(`og.shapearea.v1`): the code, the mode, the steps and typed answers, the
hints, wrong tries and time; the figure is rebuilt from the code. Reopening a
game starts paused.

**Stats** (`shapearea`): played, solved, streak, best time per level, solved
with no hints, hints, wrong tries, answers shown.

## Tests

- `tests/logic-shapearea.test.js`: 600 codes a level built, solvable with only
  the level's chips, in band, every given used, number rules, labels apart;
  many distinct puzzles and every template used; the π rule; codes and daily;
  the checker; Steps chips and their reasons; hints fill the puzzle in exactly
  its step count; the worked examples above; no NaN in the figure; speed.
- `tests/e2e-shapearea.js`: 390 + 320, light and dark; Type answer and Steps full
  solves (P4, P6 typed lines, Challenge x then y); wrong answer shake; hints 1-3;
  undo; show answer; save and reload; pause; daily; # Code; level picker
  ("Challenge" fits at 320); reduced motion; stats page; offline; 0 outside requests.
