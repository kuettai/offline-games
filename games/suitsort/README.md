# Suit Sort

52 cards, 8 columns, 4 spare cells: sort each suit home from A to K. Tap or drag, undo, deal codes, daily.

Folder `games/suitsort/`, menu group **Card games**. Back to the [main README](../../README.md).
Our own take on the old public-domain free-cell solitaire idea: our own rules code and card art (inline SVG suits).

## How to play and rules

The deck is dealt face up into 8 columns (7, 7, 7, 7, 6, 6, 6, 6). Top left are 4 **cells** (one card
each), top right 4 **home** piles, one a suit, built from A up to K. Win: all 52 cards home.

- In a column, a card goes on one a rank higher of the other colour (red 6 on black 7). Any card goes in an empty column.
- One card moves at a time. A **run** (cards in order, colours swapping) on top of a column moves as a
  whole when there is room: at most `(free cells + 1) x 2 ^ (empty columns)`, not counting the column moved to.
  Runs never go to a cell or home.
- **Tap** a card: it goes to home, else a column it fits (the one with the longest run), else an empty
  column (not for a card alone in its column), else a cell. The run from the tapped card up moves with it.
  No spot: a short message says why (buried, too many cards for the room, no place).
- **Drag** a card (and the run on it) onto any pile; a good spot lights up. A bad drop slides back with a message.
- After each move, **safe cards go home by themselves**: an A or 2, or a card whose two other-colour
  cards one rank lower are already home. Once every column runs down in rank (nothing stuck), all the
  rest go home (**auto-finish**). These auto moves are part of the move: Undo takes back both.
- **Undo** (button, U, Ctrl+Z) takes back a move; **Restart** goes back to the deal. No moves left:
  the hint line says so.

**Every deal can be won.** A code seeds a shuffle (`mulberry32`); `suitsort.js` runs a small solver
(best-first search, each board seen once, cells and columns in any order counted as one, at most
20,000 boards) on it. If the solver gives up, the same seed shuffles again (about 0.5% of seeds), so
the deal you get always has a known answer. A save keeps the number of shuffles (`tries`), so a reload
rebuilds the deal without solving. Node on the build host: p50 about 15 ms, slow deals up to about 1 s.

**Codes:** `S-01234` (Enter # takes `1234`, `#1234` or `s 1234`); `?p=S-01234` links open it, offline
too. **Daily**: one deal from the local date (FNV hash, like Letter Sums). **Share**: the code and a link.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.suitsort.v1`
(`{ code, tries, daily, moves, elapsed, paused, won }`; the board is rebuilt from the moves) and
reopened paused. Moving cards slide into place (not with reduced motion); confetti on a win.
Stats: played, sorted, win %, streaks, best time. Leaving a started deal for a new one counts as not sorted.

Cards are as wide as a column (31 px at 320 px wide, 40 px at 390): the corner shows rank and suit,
the only part a covered card shows; long columns squeeze down so they stay on screen.

## Files

```
games/suitsort/         index.html (suit symbols), suitsort.css, suitsort.js (rules, solver, codes), suitsort-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-suitsort.test.js   # moves, run limit, settle and auto-finish, tap choice, 120 deals solved and replayed, skipped deals, codes, daily, save/load, speed
# tap, drag, bad drop, undo, restart, the solver's answer played by drag to a win, reload paused, keys, Enter #, daily, 390 + 320 px, Continue, stats, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8650-8674 node tests/e2e-suitsort.js /tmp/suitsort-shots
```
