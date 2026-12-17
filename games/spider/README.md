# Spider

104 cards, 10 columns: build eight runs from K down to A, each of one suit. 1, 2 or 4 suits, tap or drag,
deal, hint, undo, score, deal codes, daily.

Folder `games/spider/`, menu group **Card games**. Back to the [main README](../../README.md).
Our own take on the old public-domain Spider solitaire idea: our own rules code, and FreeCell's card art
(inline SVG suits), copied into this folder.

## How to play and rules

Two decks, 104 cards (8 runs of A-K). **1 suit**: all spades (the default level); **2 suits**: 4 runs of spades,
4 of hearts; **4 suits**: 2 runs of each suit.

- 54 cards are dealt to 10 columns (6, 6, 6, 6, then 5 each); only the top card is face up. The other 50 are
  the **stock**, top left: 5 deals of 10.
- A card goes on one a rank higher, **any suit**. Any card or run goes in an empty column.
- Only a **run of one suit**, down in rank, moves together.
- A full **K down to A of one suit** on top of a column goes **home** by itself (top row, 8 slots).
- A face-down card left on top turns face up by itself. Both are part of the move: one Undo takes back all.
- **Deal**: tap the stock (or D) to put one card face up on each column. Not while a column is empty.
- **Tap** a face-up card: its run goes on a card one rank higher of the same suit (the longest run there
  first), else any suit, else an empty column (not for a card alone in its column). No spot: a short message.
- **Drag** a card and the run on it onto any column; a good spot lights up. A bad drop slides back.
- **Hint** (button, H): lights a card (and its run) and where it goes, and says it in words. Order: a move that
  sends a run home, one that turns a card over, one that empties a column, one that joins the same suit, any
  move off a card it does not follow; else Deal; else "No useful moves".
- **Score**: 500 at the start, -1 a move (a deal too), -1 an Undo, +100 a run home.
- **Undo** (button, U, Ctrl+Z), **Restart** (back to the deal, score from 500 again).

Deals are not all winnable. Most 1-suit deals are; 4 suits is hard and some deals cannot be won. `spider.js`
has a small best-first solver (moves worth something, plus deals; at most 30,000 boards) for the tests:
it wins 16 of the first 20 1-suit seeds, in under 0.5 s each.

**Codes:** `SP1-01234` (level, then a seed 0-99999). Enter # takes `SP2-1234`, `2-1234`, or a bare number
(your level). `?p=SP1-01234` links open it, offline too. **Daily**: one deal a day for each level, from the
local date (FNV hash). **Share**: the code and a link. A level button starts a new deal at that level (it
asks first mid-game); the level is kept in `og.spider.level`.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.spider.v1`
(`{ code, ns, daily, moves, undos, hints, elapsed, paused, won }`; the board is rebuilt from the moves) and
reopened paused. Moves slide, dealt cards fly from the stock 35 ms apart, a run home flies A first, a turned
card flips; confetti on a win. All of it is off with reduced motion.
Stats: played, won, win %, streaks, best score per level, hints used. Leaving a started deal counts as a loss.

10 columns fit at 320 px: cards 29 px wide (35 at 390, up to 50), rank and suit on one line in the corner
(the 14 px a covered card shows), face-down cards 6 px apart. Long columns squeeze to about 60% of the screen.

## Files

```
games/spider/   index.html (suit symbols), spider.css, spider.js (rules, hint, solver, codes), spider-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-spider.test.js   # suits per level, the deal, codes, daily, moves, runs, flip, deal rule, run home, tap choice, hint, solver + replay
# menu, tap, face-down tap, hint, deal, undo, restart, the solver's answer played by drag and stock taps to a win,
# levels, reload paused, keys, Enter #, daily, 390 + 320 px light and dark, Continue, stats, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8650-8674 node tests/e2e-spider.js <outDir>
```
