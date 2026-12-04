# Codewords

A crossword with no clues: each number is one letter; 9 × 9 to 13 × 13.

Folder `games/codewords/`, menu group **Word**. Back to the [main README](../../README.md).

Its words come from the shared dictionary: see [the main README](../../README.md#middle-letter-codewords-word-hunt-the-shared-dictionary).

## How to play and rules

A crossword where each number is a letter, with clues (v1.13.0). Each number stands for one letter, and no two
numbers share a letter. A few letters are given; every run of 2+ white squares,
across and down, is a common word.

- **Levels** (v1.11.0; Easy is the default for a new player):

  | Level | Code | Grid | Letters given | Words |
  |---|---|---|---|---|
  | Easy | `Q8-<n>` (v1.13.0) | 9 × 9 | 8-9 | as Q4, every word clued; names of 4-6 letters allowed |
  | Medium | `Q9-<n>` (v1.13.0) | 9 × 9 | 6+ | common, 3-9 letters, every word clued; names allowed |
  | (v1.11.0 Easy) | `Q4-<n>` | 9 × 9 | 8-9 | 3-6 letters, very common (`tools/codewords/easy-words.txt`), each word crosses 2+ others (3-letter words 1+) |
  | (v1.11.0 Medium) | `Q5-<n>` | 9 × 9 | 6+ | common, 3-9 letters |
  | Hard | `Q6-<n>` | 11 × 11 | 5 | common, 3-11 letters |
  | Expert | `Q7-<n>` | 13 × 13 | 4 | common, 3-13 letters |
  | (v1.10.0) | `Q1-<n>`, `Q2-<n>`, `Q3-<n>` | 9, 11, 13 | 4+, 3+, 2+ | as Medium, Hard, Expert |

  Q5/Q6/Q7 entry n is the SAME grid, numbers and answer as Q1/Q2/Q3 entry n,
  with more letters given (the most frequent hidden letters). Old Q1-Q3 codes
  still play exactly the v1.10.0 puzzle and show as Medium, Hard, Expert.
  Stats best times: `l4` Easy, `l1` Medium, `l2` Hard, `l3` Expert (Q1 and Q5 share `l1`).
- **Easy band**: 12dicts has no frequency list, so "very common" is a word in
  3esl.txt, listed by all 12 dictionaries in 2of12full.txt and used in 2+ of its
  multi-word entries ("ball" in "beach ball"), plus its -s/-es/-ed/-d forms in
  the common list: 2,063 words of 3-6 letters, made once by build.js.
- **Lists**: `games/codewords/lists.js`, 300 grids per level, built by
  `node tools/codewords/build.js <count> [12dicts dir]`: words from the common list are placed
  so they cross (a new letter may not touch another word side-on), until the
  grid has enough different letters (18 / 22 / 25) and white squares (50-52%).
  Then the solver (`Codewords.solve`, over the whole accepted list, common and
  extra) adds given letters until it finds exactly one answer. **APPEND-ONLY**:
  a code `Q<level>-<n>` is entry n; add grids by running the tool with a bigger
  count (it continues from `tools/codewords/seeds.json`). Numbers are given to
  letters in an order fixed by the level and entry.
- **Play**: tap a square or a number in the key, then a letter (or type it).
  Every square with that number fills in. A letter already used moves. Undo,
  Clear, Check (wrong letters go red in the grid, the number key and the letter
  keys, and the line names them; each counts a mistake), Hint (smart: the
  number not yet right with the most gain, 10 per word it finishes + 3 per word
  it touches + 1 per square; it is locked and counts a hint).
- **Clues** (v1.13.0): `games/codewords/clues.js`, one clue per grid word (8,786 of
  9,179 words in all lists; every word in Q8 and Q9). Made by
  `node tools/codewords/build.js <count> --wordnet <WordNet 3.0 dict dir>`: our own
  clue (`tools/codewords/curated-clues.txt`, all Easy-band base words, and the same
  clue put in the word's form: CATS "Purring pets", WALKED "Went on foot"), else a
  name's category clue (`tools/codewords/names.js`: "Country in ASEAN", "Capital of
  Peru"), else WordNet: the most-used sense (SemCor tag counts, then WordNet's
  order), its gloss up to the first ';', cut at a clause edge to 40 characters, or
  its synonyms; senses with crude or offensive words, slang or a capitalised name
  are skipped; a clue never holds the answer or its stem (tested). Words with no
  good clue are left out of new grids. **Clue mode** (`og.codewords.prefs.clue`):
  Off, **On tap** (default: tap a word in the grid, its clue shows under the grid;
  1 hint for each new word's clue; picking a number shows none) or **All clues**
  (Across and Down lists with the word's pattern; 1 hint once per puzzle; tap a clue
  to pick its word). Old grids show "No clue" for the 4% of words without one.
  Names (Q8, Q9) are also accepted by the solver that proves one answer.
- **Pattern helper** (the v1.11.0 word helper; off by default since v1.13.0, kept
  per level in `og.codewords.prefs.pattern`): tap a square to light up its word (tap again for the
  other way); the line under the grid lists up to 8 common words that fit the
  word's numbers and your letters (`Codewords.fits`), then "and N more". Plain
  text: it never fills the grid. **Letter guide**: E T A O I N S H R D L C U M W
  F G Y P B V K J X Q Z, letters in your key dimmed.
- **Readable at 320 px**: squares are at least 26px, so numbers are 11px or
  more. A grid wider than the screen (13 × 13 below ~360px) pans sideways inside
  its own strip and scrolls to the selected square; the keys never move. Squares
  under 34px put the letter bottom right, clear of the number. Arrows move,
  Enter checks, Esc pauses (P is a letter here).
- Daily (per level, Easy to Expert): entry (day × 37 + level × 11) mod 300 for the local date. Stats: best
  time per level, mistakes, hints. Save in `og.codewords.v1`, reopens paused.

## Files

```
css/wordgames.css       the play screen of Middle Letter, Codewords and Word Hunt
js/words/               words-data.js (the shared dictionary), dict.js (lookups, seeded random, dates), kit.js (clock, Share, Enter #)
games/codewords/        index.html, codewords.css, codewords.js (solver, numbers, codes), lists.js (APPEND-ONLY), clues.js, codewords-ui.js
tools/codewords/        builds games/codewords/lists.js and clues.js (WordNet + curated-clues.txt + names.js) (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-tune.test.js    # v1.13.0: Nonogram Hard (100 seeds per size unique + difficulty floor), 20/25 sizes, old N/R codes; Hive common band, bonus, B codes, old V letters; Codewords clues for every Q8/Q9 word, none holds its answer, Q8/Q9 unique, old Q4-Q7 codes
node --test tests/logic-words.test.js   # dictionary + blocklist, 100 hives, every Codewords grid valid and 50 per level unique, Easy band + crossings, v1.10.0 codes unchanged, smart hint, word helper, Word Hunt solver vs brute force, codes, daily, timing
# Middle Letter, Codewords, Word Hunt: menu cards + Today chips, play to the end, wrong words, pause/save, codes, daily, stats, 320 px, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-words.js /tmp/words-shots
# Codewords easier: Easy by default, word helper, red Check, smart hint, solve, old codes, 11px numbers at 320, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-codewords.js /tmp/codewords-out
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
