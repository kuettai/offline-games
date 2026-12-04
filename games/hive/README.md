# Middle Letter

Make words from seven letters, always using the centre one; ranks, hints.

Folder `games/hive/`, menu group **Word**. Back to the [main README](../../README.md).

Its words come from the shared dictionary: see [the main README](../../README.md#middle-letter-codewords-word-hunt-the-shared-dictionary).

## How to play and rules

Seven letters in a honeycomb. Make words of 4 or more letters from them; every
word uses the centre letter; letters can repeat. Tap the cells or type;
Delete, Shuffle (Space), Enter.

- **Score**: 4 letters = 1, longer = 1 a letter, a pangram (all seven letters) 7 more.
- **Common words only** (v1.13.0): a hive is scored and ranked on its answers in
  the common band (`games/hive/common.js`, 15,470 words, built by
  `tools/words/hive-common.js`): a base word in 3esl, listed by all 12
  dictionaries in 2of12full and either used in a multi-word entry there or at most
  5 letters, with its plain forms; or a base word tagged 10+ times in WordNet's
  sense-tagged texts. Pangrams always score. A V hive with fewer than 10 such words
  is topped up with its shortest other answers. Any other valid word that fits is a
  **bonus word**: kept (`bonus` in the save), listed apart, no points.
- **Ranks** (share of the puzzle's common-word total; v1.13.0, lower): Starter 0,
  Warming up 2%, Busy 5%, Good 8%, Strong 12%, Sharp 18%, Great 26%, Superb 38%,
  Brilliant 55%, Full hive 100%. Old V shares keep their letters, but their rank may
  differ (fewer words count, lower thresholds).
  Brilliant finishes the puzzle (Stats records it then: a win, its time and
  score, pangrams, hints); Full hive is every word.
- **Easy hives** (v1.13.0): `B-<seed>`. A pangram from the common band, its letters
  tried as the centre in a seeded order until the hive has 12-25 common words.
  The default for a new player; **Easy / Classic** under the found words picks what
  New and Daily give (`og.hive.prefs`). p95 3 ms here.
- **Puzzles**: `V-<seed>` (00000-99999). The seed picks a common word of 7+ letters
  with exactly 7 different letters (no S, so no plain plurals), then tries its
  letters as the centre in a seeded order until the answer set (every common
  word that fits) has 20-60 words. p95 under 1 ms here; the word table is built
  once per page (14 ms). **Daily**: a seed from the local date (FNV hash).
- **Hints**: a grid of the words left by first letter and length, with totals
  (v1.13.0), and a table by their first two letters (opening it counts one hint
  per puzzle). **Show first letter** gives the first letter and length of the
  shortest word left not shown yet (a hint). **Reveal a word** shows the shortest
  one left, for no points, and counts a hint.
- Effects: a pop on the score and the word, a burst and "Pangram!" banner on a
  pangram, a rank badge when you go up, confetti at Brilliant and Full hive.
- Timer, Pause (button; Esc; P when P is not a letter; also when the page is
  hidden), save in `og.hive.v1`, reopens paused. Share gives the code, rank,
  score and word count, never the words. Leaving a hive before Brilliant counts
  as a loss.

## Files

```
css/wordgames.css       the play screen of Middle Letter, Codewords and Word Hunt
js/words/               words-data.js (the shared dictionary), dict.js (lookups, seeded random, dates), kit.js (clock, Share, Enter #)
games/hive/             index.html, hive.css, hive.js (puzzles, checks, ranks, hints), common.js (the common band), hive-ui.js
tools/words/            builds js/words/words-data.js from the 12dicts lists; block.txt; hive-common.js builds games/hive/common.js (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-tune.test.js    # v1.13.0: Nonogram Hard (100 seeds per size unique + difficulty floor), 20/25 sizes, old N/R codes; Hive common band, bonus, B codes, old V letters; Codewords clues for every Q8/Q9 word, none holds its answer, Q8/Q9 unique, old Q4-Q7 codes
node --test tests/logic-words.test.js   # dictionary + blocklist, 100 hives, every Codewords grid valid and 50 per level unique, Easy band + crossings, v1.10.0 codes unchanged, smart hint, word helper, Word Hunt solver vs brute force, codes, daily, timing
# Middle Letter, Codewords, Word Hunt: menu cards + Today chips, play to the end, wrong words, pause/save, codes, daily, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-words.js /tmp/words-shots
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
