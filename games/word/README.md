# Word

Find a five-letter word in six tries; word codes, daily word, hard mode, share.

Folder `games/word/`, menu group **Word**. Back to the [main README](../../README.md).

## How to play and rules

Five letters, six tries. After each guess every letter shows two cues, so it
works without colour: **green square** = right letter, right place; **yellow
circle** = in the word, other place; **flat grey** = not in the word. A letter
typed twice only gets as many hints as the word has. The keys repeat the hint
(with a small square or dot mark). Type on the screen keys or a keyboard
(letters, Enter, Backspace). **Hard** (before the first guess): every hint so
far must be used. Each key press is saved, so leaving the app never loses a game.

Codes are `W-<n>`: answer number `n` in `games/word/words.js`. A link
`./games/word/?p=W-123` opens that word, offline too. So does **Enter word #**
(type `W-123` or just `123`); a code past the end of the list says to update
the app. The **daily** word comes
from the local date: day `d` since 2026-01-01 is answer `d % 1972` (1972 = the
v1.2.0 list size, fixed in `word.js` as `DAILY_N`), so it is the same for
everyone and never changes when words are added. **Share** gives the emoji grid
and the code, never the letters (`Word W-123 4/6`, `*` for hard mode).
Stats: played, win %, streak and a guesses chart. Starting another word mid-game counts as a loss.

Word lists: 1,972 answers (common words from 3 ESL dictionaries that at least
3 of 12 dictionaries list) and 2,984 more accepted guesses, all from the
public-domain **12dicts** lists by Alan Beale (see `LICENSES.md`). A few
answers are left out on purpose (`tools/word-lists/deny.txt`). `words.js` is
25 KB, 13.7 KB gzipped.

**The answer list is append-only**, like the Sudoku lists: never reorder,
remove or edit an answer, or every `W-` code changes. To add answers, download
the three source files (URLs in `tools/word-lists/build.js`) and run
`node tools/word-lists/build.js <folder>`: it keeps every answer in place and
appends new ones. Removing an answer is a MAJOR bump.

## Files

```
games/word/             index.html, word.css, words.js (lists, APPEND-ONLY), word.js (logic), word-ui.js
tools/word-lists/       builds games/word/words.js from the 12dicts lists (not shipped)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic.test.js     # shared: menu, stats, Exit, and the rules of the older games
```
