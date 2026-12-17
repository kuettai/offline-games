# Klondike

Classic patience: 7 columns, face-down cards that turn over, a stock and a waste, 4 home piles A to K.
Draw 1 or Draw 3, unlimited redeals. Tap or drag, undo, hint, auto-finish, score and time, deal codes, daily.

Folder `games/klondike/`, menu group **Card games**, next to FreeCell. Back to the [main README](../../README.md).
Our own take on the old public-domain patience game: our own rules code and card art (inline SVG suits),
built on FreeCell's look and code (`games/suitsort/`).

## How to play and rules

| Part | Rule |
|---|---|
| Deal | 7 columns of 1, 2 .. 7 cards; only the top card of each is face up. The other 24 are the **stock**, top left. |
| Columns | A card goes on one a rank higher of the other colour (red 6 on black 7). Face-up cards move together from any face-up card. Only a K (or a run led by a K) goes in an empty column. |
| Turn over | When the last face-up card leaves a column, the card under it turns face up by itself. |
| Home | One suit each, A up to K, one card at a time, from a column top or the waste. A home card may come back down to a column. |
| Stock | Tap it: 1 card (Draw 1) or 3 (Draw 3, fanned) go onto the **waste**; only the top waste card plays. Empty: tap to turn the waste back over, as often as you like. |
| Win | All 52 cards home. |

- **Tap** a card: home, else a column it fits (the one with the most face-up cards), else an empty column (a K
  not already at the bottom of its column). The cards on it move too. Tap the stock (or press D) to turn it.
- **Drag** a face-up card (and the cards on it) onto any pile; a good spot lights up. A bad drop slides back with a reason.
- **Auto-finish**: once every column card is face up, the rest go home by themselves (turning the stock as
  needed), only when that wins. It is part of the move: Undo takes it back too.
- **Hint** (button, H): lights one good move and says it: a card home, a move that turns a card over, a K to an
  empty column, the waste to a column, a part of a run that frees a card for home, else the stock (only when a
  card in it can play). Nothing helps: "No moves left".
- **Undo** (button, U, Ctrl+Z), **Restart** goes back to the deal.
- **Draw 1 / Draw 3** button (saved in `og.klondike.draw`): a deal with no move yet switches at once, else the
  next deal uses it. A game stays one mode.
- **Score** (standard, no time bonus): +10 a card home, +5 waste to a column, +5 a card turned over, -15 a card
  back from home, -100 (Draw 1) or -20 (Draw 3) each time the waste turns back over; never below 0.

**Every deal can be won in Draw 1.** A code seeds a shuffle (`mulberry32`); `klondike.js` runs a small solver
(best-first search; it sees the face-down cards; at most 20,000 boards) on it in Draw 1. If the solver gives
up, the same seed shuffles again (about 30% of seeds, at most a few times), so each deal has a known answer.
Draw 3 uses the same deal, which may not always be winnable. A save keeps the number of shuffles (`tries`),
so a reload rebuilds the deal without solving. Node on the build host: p50 about 12 ms, p90 about 250 ms.

**Codes:** `K-01234` (Enter # takes `1234`, `#1234` or `k 1234`); `?p=K-01234` links open it, offline too.
**Daily**: one deal from the local date (FNV hash). **Share**: the code and a link.

Timer, **Pause** (button, P, Esc), pause when hidden, saved in `og.klondike.v1`
(`{ code, tries, draw, daily, moves, elapsed, paused, won }`; the board is rebuilt from the moves) and reopened paused.
Stats: played, won, win %, streaks, best time for Draw 1 and Draw 3. Leaving a started deal for a new one counts as a loss.

Motion (none with reduced motion): a new deal flies from the stock, moved cards slide, a turned card flips,
auto-finish cards go home one by one; a win cascades the home cards down the screen and back, then confetti.
Cards are as wide as a column (about 49 px at 390 px wide, 38 px at 320); long columns squeeze down.

## Files

```
games/klondike/         index.html (suit symbols), klondike.css, klondike.js (rules, solver, codes), klondike-ui.js
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-klondike.test.js   # moves, turn over, stock and redeal, score, auto-finish, tap, hint, 100 deals solved and replayed, skipped deals, codes, daily, save/load, speed
# stock, hint, tap, bad drop, face-down tap, undo, restart, the solver's answer played to a win, Draw 3, reload paused, keys, Enter #, daily, 390 + 320 light and dark, 44 px, Continue, stats, offline:
NODE_PATH=/path/to/node_modules E2E_PORTS=8650-8674 node tests/e2e-klondike.js <outDir>
```
