# Target Sums

Six numbers, one target: combine them with + − × ÷ to hit it exactly; Easy and Hard, codes, daily, show answer.

Folder `games/target/`, menu group **Maths puzzles**. Back to the [main README](../../README.md).

## How to play and rules

Make the target (100-999) from six numbers. Tap a number, a sign, then another
number: the two become one new number (it takes the second number's place). Each
number is used once, and every result must be a whole number above 0, so
subtract the smaller from the bigger and divide only when it goes in exactly. Hit
the target with any number on the board to win; you need not use all six. Keys:
1-6 pick a tile, `+ - * /` (or x) a sign, Esc clears the pick.

**Undo** takes back a step, **Reset** goes back to the six numbers. **Show
answer** ends the puzzle as not solved: it shows your **closest** number (the
nearest to the target you made at any time, Undo does not lose it) and one
shortest answer.

| Level | Numbers | Target | Shortest answer |
|---|---|---|---|
| Easy (`E-`) | 2 big (25 50 75 100), 4 small | 100-399 | 2+ steps |
| Hard (`H-`) | 1 big, 5 small | 250-999 | 3+ steps |

Small numbers come from two cards each of 1-10.

**Every puzzle has an answer.** `target.js` deals the numbers, then combines
them at random (no ×1 or ÷1); the first number made that fits the level's range,
and cannot be made in fewer steps than the level asks (`reach`, a small search),
becomes the target. So the path it was built from is a real answer. **Show
answer** gives the shortest one (`solve`: deeper one step at a time, each set
of numbers seen once). Node on the build host: generation p95 under 1 ms,
solving p95 under 8 ms (`tests/logic-target.test.js` checks p95 < 60 ms).

**Codes:** `E-01234` / `H-01234` from a seeded `mulberry32`. Enter # takes
`h 1234` or `E1234`; `?p=H-01234` links open it, offline too. **Daily**: one
puzzle per level from the local date (FNV hash, like Letter Sums). **Share**: the
code and a link; the result share has the target and time, not the answer.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.target.v1`
(the code, the steps and the closest; the board is rebuilt from the code) and
reopened paused. Effects: a small pop on each new number, confetti on a win.
Stats: played, solved, best time per level, answers shown, streak. Leaving a
started puzzle for a new one counts as not solved.

## Files

```
games/target/           index.html, target.css, target.js (rules, generator, solver, codes), target-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-target.test.js   # signs, steps, 600 codes solvable, daily, codes, save/load, speed
# play to a win, bad step, undo, reset, keys, save + paused, show answer, Enter #, daily, 390 + 320 px, Continue, stats, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8650-8674 node tests/e2e-target.js /tmp/target-shots
```
