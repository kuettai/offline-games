# Word Hunt

Trace words on a 4 × 4 or 5 × 5 letter grid; 2 or 3 minutes, or relaxed.

Folder `games/wordhunt/`, menu group **Word**. Back to the [main README](../../README.md).

Its words come from the shared dictionary: see [the main README](../../README.md#middle-letter-codewords-word-hunt-the-shared-dictionary).

## How to play and rules

A 4 × 4 or 5 × 5 grid of letters. Make words of 3+ letters by joining tiles that
touch (across, down or corner to corner), each tile once; Qu is one tile.

- **Input**: drag across the tiles and let go; or tap tiles one by one and tap
  the last again (or Enter); or type the word (one path that spells it lights up).
  Only the middle of a tile counts while dragging, so corners are easy to cut.
- **Score**: 3 letters 1, 4 letters 2, 5 letters 4, 6 letters 6, 7 letters 9,
  8 letters 12, then 3 more a letter. Any accepted word counts (common or extra).
- **Modes** (for the next grid): 2 min, 3 min (the timer counts down, red in the
  last 15 s) or Relaxed (no clock; Finish ends it). At the end you see every
  common word in the grid, yours in pencil, plus any rarer ones you found.
- **Grids**: `G4-<seed>`, `G5-<seed>`. Our own dice (16, plus 9 more for 5 × 5),
  letters weighted by how often English uses them; the seed shuffles and rolls
  them, again until the grid holds 40 (4 × 4) or 90 (5 × 5) common words.
  The solver tests every dictionary word against the grid's letter counts and
  path-searches only the few that pass: p95 12 ms (4 × 4) and 39 ms (5 × 5) here.
- Pause (button, P unless the grid has a P, Esc; also when the page is hidden:
  the timed clock stops and the grid is covered). Save in `og.wordhunt.v1`,
  reopens paused. Stats: best score per size and mode, words found; a finished
  grid with a word is a win (and ticks Today for the daily).

## Files

```
css/wordgames.css       the play screen of Middle Letter, Codewords and Word Hunt
js/words/               words-data.js (the shared dictionary), dict.js (lookups, seeded random, dates), kit.js (clock, Share, Enter #)
games/wordhunt/         index.html, wordhunt.css, wordhunt.js (dice, solver, scores), wordhunt-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-words.test.js   # dictionary + blocklist, 100 hives, every Codewords grid valid and 50 per level unique, Easy band + crossings, v1.10.0 codes unchanged, smart hint, word helper, Word Hunt solver vs brute force, codes, daily, timing
# Middle Letter, Codewords, Word Hunt: menu cards + Today chips, play to the end, wrong words, pause/save, codes, daily, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-words.js /tmp/words-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
