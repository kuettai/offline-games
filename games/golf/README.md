# Golf

Golf solitaire: clear 7 columns of 5 face-up cards onto one waste pile, one rank up or down. Tap or drag,
draw, undo, hint, deal codes, daily, 9 holes.

Folder `games/golf/`, menu group **Card games**. Back to the [main README](../../README.md).
Our own take on the old public-domain Golf patience: our own rules code and card art (inline SVG suits,
copied from FreeCell). Design: `offline-apps-design/cards/golf/README.md`.

## How to play and rules

35 cards are dealt face up in 7 columns of 5. One card starts the **waste**; the other 16 are the **stock**.

- Play the **bottom card** of a column (the one nearest you) onto the waste when it is one rank up or down
  from the waste's top card: a 5 or a 7 on a 6. Suit does not matter. Playable cards are lit.
- **K and A do not touch**, so only a Q goes on a K. The option **K and A connect** lets them (off by default).
- **Draw**: tap the stock (or D). Its next card goes on the waste. A draw ends the **streak** (cards played
  in a row), shown beside the waste.
- The round ends by itself when the columns are clear, or the stock is empty and nothing fits.
- **Score**: cards left in the columns, lower is better. Clearing all 35 scores minus the stock left.
- **9 holes** (option): nine deals in a row, scores add up. Hole n plays code `seed + (n - 1) x 7919`, so
  one code (`?p=G-01234&h=9`) shares the whole game.
  Close the round box to look at the board: the New deal button then reads Next hole (New 9 holes after
  the last), also after a reload.
- **Undo** (button, U, Ctrl+Z) takes back plays as far back as the last draw. A draw stays: it showed the
  next stock card. There is no Restart for the same reason.
- **Hint** (H) lights the first move of a line that clears the deal from here. When none is left it says
  so and lights the play that leaves the most plays after it, else a draw.
- Options change the next deal. With no move made yet, they apply to the current deal at once.

**Every deal can be cleared.** A code seeds a shuffle (`mulberry32`); `golf.js` runs a depth-first search
(each board once: column heights, cards drawn and the waste's rank; at most 60,000 boards) for a line that
clears it without K-A. If none is found the seed shuffles again (about 1 shuffle in 5 passes, 5.7 on average; 1,000 deals took
43 ms each on average, 346 ms at worst). A save keeps the number of shuffles (`tries`), so a reload needs no search.

## Saves, stats

- `og.golf.v1`: `{ code, tries, daily, moves (column numbers and 'd'), wrap, nine: { start, hole, scores },
  over, hints, recorded, opts: { wrap, nine }, best: { one, nine } }`. The board is rebuilt from the moves.
- Stats `golf`: played, Cleared, Clear %, day streak; sums: cards cleared, hints used, 9-hole games. A round
  left unfinished for a new one counts as played. The shared stats keep the highest score as best, so Golf
  keeps its own lowest scores (one deal, 9 holes) in its save and shows them at the round end.
- Daily: one deal a day (`dailyCode`, FNV hash of the local date), the same for everyone, never 9 holes.

## Tests

`tests/logic-golf.test.js` (rules, deal, score, undo rule, every deal clears, hints clear a deal, codes) and
`tests/e2e-golf.js` (menu card, the board, lit cards, tap, drag, bad taps, hint, a win by the answer,
undo rule, reload, D key, options, 9 holes to hole 2, Enter #, daily, 390 + 320 light and dark, 44 px,
aria labels, Continue, stats page, precache, offline, 0 outside requests).
