# Looks: house rules

A **look** is one cosmetic pick inside one game: a board, a card back, a piece set, a paper, a tile set.
A **kind** is one row of looks (Board, Pieces, Back, Paper ...). Looks never change play.
Plan and research: `offline-apps-design/new-ideas/skins-plan/PLAN.md` (sections 4.2 to 4.7) and `REVIEW.md`.
`tests/logic-looks-contrast.test.js` checks the rules marked **(test)**.

## 1. One system

- Every look is a row in the Collection table (`js/collect-data.js`, `js/collect-looks.js`). Its id is
  `<game>.<kind>.<name>`. Ids, class names and save keys never change: owned looks live by item id in `og.link.v1`.
- Every game shows its looks through `js/look-row.js`. A game wires it one of four ways:

| Wiring | How | Games |
|---|---|---|
| (a) game JS | `OGLookRow.attach({ main, el: #looks ... })`: class `bd-` / `st-` / `pc-<name>` on the game's `main`. Chinese Chess uses `mount()` and its own render. | Chess, Gomoku, Mancala, Animal Chess, Chinese Chess |
| (b) page box | `<div class="looks lk-page" data-look-game data-look-key data-look-rec>` and `js/looks-auto.js`: class `lk-<kind>-<name>` on `<html>` | card games, Word, Mine Sweep, Sudoku, Pip Farm |
| (c) canvas | as (b), and the page draws again on `oglook` | Pip Swap, Bug Path |
| (d) scene layer | as (b), and `games/pipparade/looks.js` draws the layer | Pip Parade |

- A family shares one save, like the card back: one key, one game id in the table, and the same box on each page
  with its own `data-look-rec` (Stats ids).

## 2. Where the picker sits: a Looks button, one tap

| Part | Rule |
|---|---|
| Button | A palette icon and the word "Looks", **in the top bar**, so no game loses board height (owner ruling 2027-01-01). |
| Bar with an empty end slot | An empty `<span>`, or no third item: the button takes the slot (icon + word; icon only at 360 px and less). 11 games: Chinese Chess, Chess, Gomoku, Animal Chess, Mancala, Crazy Eights, Pip Farm, Klondike, Spider, Gin Rummy, Golf. |
| Bar with its own end control | The button (icon only, 44 px) goes just before it (`.lk-end`): Pip Flip, Word, Pip Parade, Pip Swap, Bug Path. Beside a `<select>` (Sudoku, Mine Sweep) the bar is tight (`.lk-tight`): Exit shows its icon only. |
| Fallback | A bar with no room: a 0-height row under it, the button floating at the right end of the first row, never over the board or a control (check by box overlap at 390 and 320). No game needs it today: every bar fits, so it is not built. |
| Markup | Add `data-look-sheet` to the game's looks box. `js/look-row.js` builds the button and the sheet and moves the box in. A page whose top bar is not `header.bar` names it: `data-look-bar="#home .hr1"` (Bug Path's Home). |
| Sheet | Drops from just under the top bar, over the board (`position: fixed`). The board never moves. |
| Inside | At most 2 kinds, then the message line (task, Try it once today, Claim). So at 320 x 568 the lower board still shows a pick while the sheet is open. |
| Pick | Goes on at once, the board redraws behind; the sheet stays open. A pick never ends or resets a game. |
| Close | X, Esc, or a tap outside. After X or Esc, focus goes back to the Looks button; a tap outside leaves focus where the tap went (by design). While open, keys belong to the sheet. |
| Timed games | The sheet fires `oglooks` `{ open: true/false }` on `window`. A game with a clock or a live loop listens: it stops the clock (Sudoku, Klondike, Spider, Mine Sweep) or holds and goes on (Bug Path, Pip Parade). |
| Dot | A gold dot on the button: a look is Ready to claim, or a saved look was put back (its message waits in the sheet, so the page does not move). |
| 320 px | No sideways page scroll. Rows scroll sideways inside the sheet. |
| Old row | A box without `data-look-sheet` still draws the row in place. |

## 3. A look is a set of variables, plus optional art

A look's class sets **variables**, a day block then a night block, and the night block sets variables only **(test)**.
The rules under it read the variables. Keep the class names; add variables under them.

| Kind | Variables |
|---|---|
| Board | `--bd-a`, `--bd-b` (two surfaces), `--bd-line`, `--bd-edge`, `--bd-rim`, `--bd-mark`, `--bd-ink`, `--bd-pit` |
| Pieces / Stones / Seeds | `--pc-a-fill`, `--pc-a-line`, `--pc-b-fill`, `--pc-b-line`, `--pc-ink`, `--pc-edge` |
| Back | `--cb-a` (the back), `--cb-m` (the motif tile), `--cb-rim`: written by `tools/card-backs-css.js` from `BACKS` in `js/collect-art6.js`. Never edit `css/card-backs.css` by hand **(test)**. |
| Paper | `--pp-bg`, `--pp-line`, `--pp-edge`, `--pp-given`, `--pp-user` |
| Tiles | `--tl-bg`, `--tl-grain`, `--tl-edge`, `--tl-fg`, `--tl-on` |
| Field (Pip Farm) | `--grass`, `--grass-d` |

- The game keeps its own variable names (`--lt`, `--paper`, `--disc`, `--wd`); a short alias rule maps them:
  `html:root .ch.bd-marble { --lt: var(--bd-a); }`. The `html:root` prefix keeps the alias above the game's own
  night rule (`:root[data-theme="dark"] .ch { ... }`), so the night look still wins.
- **Art** (a drawing on the board, a hazard picture, the headland of a field) keeps its own palette: scenery classes
  (`.dp-*`, `.ll-*`), data-URI pictures, canvas drawings (`collect-art*.js`, a game's `oglook` redraw). No image files,
  no fonts, no outside requests.
- Use plain colours. A `color-mix()` needs the same property with a plain colour just before it **(test)**.
- A light + dark game needs both blocks. A light-only game needs the day block only.

## 4. Size (old phones)

| Thing | Budget |
|---|---|
| One look's CSS | 1 KB or less |
| One look's art code | 3 KB or less |
| One game's looks files | 15 KB or less |
| `js/look-row.js` | under 40 KB (CODE-STRUCTURE.md) |
| A pick | One redraw. No layout shift. No new canvas. |

Every new file goes in the `sw.js` precache and `sw-files.json`, and in each game's `<head>`, in the same commit.

## 5. Contrast and access (a test, not a wish)

Each look is checked against **its own surface** only (pieces vs squares, lines vs paper, motif vs back). App
chrome (`--line` on `--card`) belongs to the High contrast work.

| Check | Bar |
|---|---|
| Text on the look (digits, letters, glyphs on a piece) | 4.5 : 1 **(test)** |
| Lines vs paper, pieces vs surface, motif vs back, move marks | 3 : 1 **(test)** |
| Ready ring and Try marks (`--lk-gold`, `--lk-gold-t` in `css/look-row.css`) | 3 : 1 and 4.5 : 1 on `--card` **(test)** |
| Two players' pieces | differ by shape or mark, not hue alone (checked by eye in the mock) |
| Colour-blind | pairs checked under deuteranopia and protanopia simulation |
| High contrast | `html[data-contrast="more"]` draws every look's default; the pick and the save stay **(test)** |
| Forced colours | `(forced-colors: active)`: the same as High contrast, the default shows |
| Reduced motion | a moving look shows one still frame |

Every test pair uses the worst stop of a gradient. Each new look also gets one 320 and one 390 screenshot, light
(and dark where the game has it).

**Known gaps** (older looks, kept pixel for pixel in the step that moved them to variables; listed in `KNOWN` in the
test, which fails if one gets worse, or passes and is still listed):

| Look | Pair | Now |
|---|---|---|
| Chinese Chess Lantern pieces | gold glyph on the red disc highlight | 2.89 |
| Chinese Chess Meadow camp board | lines on the meadow | 2.38 |
| Mancala Stone board | pale seeds in a grey pit | 2.89 |
| Card back Gold | motif on the back, light / dark | 2.06 / 2.65 |

## 6. Unlocks

| Rule | Example |
|---|---|
| One free look per kind, always. | Chess: Classic board. |
| Every look can be earned in its own game. | Chess Marble: win 3 vs Medium or Hard. |
| Tasks are milestones, not long counts. Top count 40. | "Beat a World 3 boss", not "win 200". |
| Pennies buy "sooner", 10 to 25. Never the only way. | Marble: 20 Pennies. |
| Festival looks come back each year. Out of season: 2x price. | Kite back: 25, or 50 outside Kite Week. |
| Try it once today stays. | |
| No money, no ads, no streak needed. | |
| Light-only art games stay light: no dark value, no High contrast; their sheet uses the light card colours. | |
