# Design: Newsprint

The newspaper puzzle page, on a phone. Paper, black ink, a blue pencil, and one red.

## Principles
- Calm. Motion is feedback only: a 120 ms press, the 2048 tile slide, and the small effects in `js/fx.js` (one switch turns them off; reduced motion keeps only colour and opacity cues). No nags.
- Print logic: what the puzzle gives is printed (serif, bold, ink); what you write is pencil (sans, regular, blue). Two cues, not colour alone.
- One spot colour. Red means "look here": a mistake (also struck through), the Daily tag, or a big 2048 tile.
- Zero external requests. System fonts only. No images beyond the app icons. Icons are one inline SVG set.
- Size: the whole app may grow to 10-30 MB (so bundled puzzle lists are fine); v1.6.0 ships about 494 KB.

## Colour tokens (`css/common.css`)
| Token | Light | Dark (night edition) | Use |
|---|---|---|---|
| --bg | #ebebe8 | #121212 | page, theme-color |
| --card | #f8f8f6 | #1c1c1b | board, keys, buttons, panels |
| --card-2 | #e1e1dc | #262624 | spare surface |
| --fg | #111111 | #ededE8 | text, givens, box lines, rules |
| --muted | #4a4a47 | #a9a9a2 | secondary text, labels |
| --line | #bdbdb6 | #3d3d3a | hairlines, button borders |
| --accent / --accent-fg | #111111 / #f8f8f6 | #ededE8 / #121212 | selected cell, primary button, Continue bar |
| --accent-soft | #d6dde6 | #2b3440 | same-digit highlight, text selection |
| --pencil | #24548a | #92b9e6 | entered digits, notes, caret, cell focus ring |
| --spot / --danger | #b3201e | #ff7a70 | mistakes, Daily tag |
| --spot-fg | #ffffff | #121212 | text on spot |
| --ok | #1d6b3c | #7ad69c | reserved |

Row/column/box highlight is `color-mix(in srgb, var(--fg) 6%, var(--card))`.

Every text pair is 4.5:1 or more in both modes. The lowest is 2048 tile 512 in light (4.98). Ratios are listed in `REPORT-newsprint.md` and come from `offline-apps-design/tools/contrast.mjs final`.

## Type
- `--font`: system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif
- `--serif`: "Iowan Old Style", "Palatino Linotype", Charter, "Bitstream Charter", Georgia, "Noto Serif", serif
- `--mono`: ui-monospace, "SF Mono", Menlo, Consolas, "Roboto Mono", monospace (puzzle codes only)
- Masthead (h1): serif 700, 1.6rem in games, 2.3rem on the menu (1.3 / 1.9rem at 360px and below).
- Exit (v1.12.0): the first thing in every game's masthead, top left: a paper button (44px tall), a door-with-arrow icon and the word Exit, label "Exit to menu". Sea Battle's cover carries the same button at the same left edge.
- Menu entry title: serif 700, 1.7rem. Intro: serif italic 1.05rem, muted. Body: sans 1rem.
- Sudoku timer: serif 700, 2rem, tabular. Puzzle code: mono 700, 1.15rem, never wraps.
- Numbers people compare (timer, score, code, Continue time): tabular-nums.
- Minimum functional text: 12px.

## Shape and space
- Radius 4px everywhere (2px on 2048 tiles and board). Hairline 1px borders.
- Double rule (3px double) under every masthead, under the Paused title, and above the menu footer.
- Touch targets: 44px minimum (buttons, pause, footer). Pad keys 52px tall; tools and pad use the full row width (300px at a 320px screen, keys 30px wide).
- Shadow: one soft layer in light, a 1px dark one in dark; only on panels and the update banner.

## Components
- Menu (v1.8.0, drawn from `js/menu.js`): intro line; Continue = one row per game in progress, latest first: an ink bar "Continue: <game> <code> <time> ->" (52px), then paper rows with a hairline border (44px, the label muted); every row ends in a 44px × after a hairline rule, which hides that row (Undo toast 4 s, the ink toast with an underlined bold Undo). The code hides at 420px and below, the word "Continue:" (visually) at 360px and below, so the game name keeps its room; Today = serif heading with an ink rule and "n of 11", then a row of paper chips (44px, hairline border, scrolls sideways when it must); not-done chips first in menu order, solved-today chips after them: no box, muted .85rem text and a 3px pencil tick, still 44px tall. All done: the row and count give way to one muted line "(tick) All 11 done today" with a chevron that opens the done chips; groups = a full-width heading button (serif 1.2rem, muted count, chevron that turns -90deg when folded in 180ms, none with reduced motion, ink rule under it, hairline when folded). Cards: a ruled 2-column index (hairlines between, no boxes), icon 44px (40 at 360px), serif title 1.25rem, muted subtitle .85rem, a pencil "n-day streak" line when there is one; a lone card in a group takes the row with the icon beside the text; under 300px one per row. Footer: one small bar under a double rule, Stats | Effects | Auto Light Dark, then offline status, version and Check for updates (44px targets; the theme switch keeps 64px segments).
- Sudoku status row: left stack "Puzzle [Daily]" / code / "Mistakes: n"; right: big timer and a 44px pause button (pause icon, play icon while paused, pressed = ink).
- Sudoku grid: paper board, 3px ink frame, 2px box lines, 1px hairlines. Given = serif bold ink, a little larger. Entered = sans pencil blue. Notes = small pencil. Selected = solid ink with paper text. Mistake = spot red plus a 2px strike.
- Paused panel: opaque paper cover over the board, serif "Paused" with a double rule, a Puzzle/Level/Time/Mistakes list, an ink "Resume" button with a play icon. Pad hidden.
- Number pad: nine paper keys, serif bold 1.6rem. Completed digits fade (inactive).
- Buttons: paper with a hairline border, ink border on hover; primary and pressed are ink with paper text.
- Icons: inline SVG, 24px viewBox, 2px stroke (pause 3px), round caps, `currentColor`, 1.15em.
- 2048: ink board. Light tiles step paper -> dark grey for 2-64 (luminance 0.94, 0.76, 0.54, 0.33, 0.14, 0.04), then pale red -> deep red for 128-1024, and 2048 as an ink tile with a red inset ring. Tiles 8 and up are bold, 2 and 4 semibold. Numbers in serif.
- 2048 dark: near-black board, empty cells #1a1a19. Tiles get LIGHTER as they grow (2 = #3a3a35 up to 64 = #e3e3dc), then dark reds lightening to coral, and 2048 as a paper tile with a coral ring. Nothing glares.
- Chinese chess: paper board, 1px ink lines and a 2.5px frame (SVG, non-scaling strokes), muted corner marks at cannon and soldier points, river words muted. Pieces are round paper discs (dark: #2a2a28) with a 2px outer ring and a thin inner ring in the side's ink: Red uses --spot, Black --fg. Characters in a system CJK serif (Kaiti/Songti, then Noto CJK), half the cell. Selected = accent-soft fill + 3px pencil outline; targets = pencil dot (empty) or dashed pencil ring (capture); last move = muted corner brackets; check = 3px spot ring plus a "Check" tag. Discs are 95% of a cell: 32.7px at 320px.
- Score boxes: paper with an ink hairline, 12px uppercase muted label, serif value.

## Dark mode
Auto (default) follows `prefers-color-scheme`; the footer switch can force Light or Dark (`js/theme.js` sets `html[data-theme]` before first paint, and every dark token lives under `:root[data-theme="dark"]`). Same layout, ink and paper swapped. Every page, 2048 included, uses the dark tokens. `theme-color` metas follow the page: #ebebe8 light, #121212 dark.

## Fonts on each platform
iOS shows Iowan Old Style and SF; Android shows Noto Serif and Roboto; Windows shows Palatino Linotype or Georgia and Segoe UI. A desktop Linux with no serif font installed falls back to whatever `serif` maps to (on the build host that was DejaVu Sans Mono); the screenshots in the report were taken with Noto Serif loaded for rendering only.

## Effects (v1.4.0)
- Material: pencil and paper. Flecks are 2-5 px slips in ink, pencil and the spot red (paper on the 2048 ink board); confetti is paper slips falling for about 2 s. No glow halos, no gold, no sound.
- Timing: pop 220 ms, glow 520 ms, sweep 420 ms with 28 ms steps, flip 260 ms with 90 ms steps, badge in 240 ms / out 180 ms. Ease `cubic-bezier(0.16, 1, 0.3, 1)`.
- Badge: paper, 1px ink border, pencil serif italic ("Combo x3"), beside the Sudoku timer. Banner: serif bold between two double rules, centred over the board ("512!", "Checkmate").
- Sudoku Assist: done = `--fg` 16% into paper (dark 17%); can't-go = `--pencil` 8% wash (dark 9%) plus 1px pencil hatching every 6px at 135deg (65% / 50%: 3.2:1 / 3.1:1 against paper). Done vs paper is 1.41:1 light, 1.63:1 dark; a solid fill cannot reach 3:1 and keep pencil digits at 4.5:1 (pencil on done is 5.2:1 / 5.1:1), so the hatching carries the 3:1 cue for the can't-go cells and done relies on the tint. Pad key of the chosen digit: 3px pencil underline. Assist tag: outlined ink tag (not red). v1.20.0: a locked right digit (Assist) carries a padlock mask in its top right corner, 24% of a cell (8px min), `currentColor` at 80%. Short hints ("Erase first", the lock line) use the ink toast for 2.5 s. Stats: a Normal | Assist header row (muted .85rem, right) over Sudoku's best-time table.

## Letter Sums (v1.5.0)
- Worksheet: a paper sheet with a 1px ink frame. The sum is right-aligned in mono bold ink (the printed puzzle), a serif "+" before the last row, and a 3px ink rule under it. Your digit sits under each letter in pencil (sans 500); an empty slot is a dotted hairline. A revealed digit is printed (serif bold ink). The selected letter is `--accent-soft` everywhere it appears.
- Letter keys: up to 5 a row, the letter in serif bold, its digit in pencil below (an en dash when empty). Selected = ink. Digit pad: 5 x 2 (1-5, 6-0), serif bold; a digit another letter holds is `--card-2` and muted with that letter in small pencil mono at its corner; the selected letter's own digit is ink.
- Hint line under the sheet: serif italic, muted for the rules line, pencil for a hint. Check is the one ink button; No solution sits beside it only on twist codes. Twist tag: outlined ink tag, like Assist.

## Hidden Sums (v1.6.0)
- Tabs: Division | Multiplication as one ruled segmented control (1px ink frame, serif bold 1.05rem, 44px tall); the chosen tab is ink with paper text.
- Worksheet: a paper sheet with a 1px ink frame, one grid column per place value, right-aligned. Slots are `--cw` square (44px max; set from the sheet width so the widest Level 4 fits 320px: 29px slots for a 7-digit dividend with a 2-digit divisor). Printed clues: serif bold ink, 0.66 of a slot. Boxes: a 1px `--muted` square 2px inside the slot (so neighbours never share a line; the whole slot is the tap target), your digit in pencil sans 500. Selected box: solid ink with paper digit. Hinted box: a 2px pencil ring. Revealed: serif bold ink in its box.
- Division: the bracket is a drawn SVG curve (3px ink, non-scaling) in a column 0.55 of a slot wide; the bar is a 3px ink rule over the dividend from the bracket. Each step has a 2px ink rule under its product, as wide as the number above it.
- Multiplication: a serif `x` before the bottom number and a `+` before the last partial row, both in a full-width first column; 2px ink rules across the sheet under the bottom number and under the partial rows.
- Hint line, status row, pad, tools and the Paused cover are as in Letter Sums.

## CalcuDoku, Futoshiki, Skyscrapers (v1.7.0)
- One play screen (`css/latin.css`), laid out like Sudoku: status row, board, Undo / Erase / Notes / New, a 1..n pad (serif bold, 52px tall), Daily / Enter puzzle # / Share, How to play, Effects. Cells: printed numbers serif bold ink, yours pencil sans 500; selected solid ink; same row/column `--rel`; same digit `--accent-soft`; a wrong digit spot red with a 2px strike; a row/column duplicate a 2px inset spot ring on both cells. Board is 94vw up to 440px, at least 270px; type is sized from `--cell`.
- CalcuDoku: paper board with a 3px ink frame, 1px `--line` hairlines inside a cage and 2px ink lines between cages. The target sits in the cage's first cell, top left: serif bold ink, 0.25 of a cell (at least 11px), with the sign (+ − × ÷); a broken cage's label is spot red and struck through. Digits sit 12% low so they clear the label; notes start a third down.
- Futoshiki: paper board with a 3px ink frame; cells are boxed in a 1px ink square with gaps of 0.4 of a cell between them; the signs are drawn SVG chevrons (13/100 stroke, round caps, ink) pointing at the smaller cell, spot red when broken. 7 x 7 cells are 28px at 320 x 640.
- Skyscrapers: the grid has a 3px ink frame and 1px hairlines; edge clues sit outside it on the page in serif bold ink (0.42 of a cell), struck through in spot red when a full line disagrees. Clue tracks are 0.65 of a cell.
- How to play: a `<details>` with a serif summary and chevron, the rules in three short lines and a 120px solved 3 x 3 example drawn by the same board code.

## Nonogram (v1.9.0)
- Grid: paper squares with 1px `--line` hairlines, a 2px ink frame and 2px ink lines every 5 squares. Filled = solid `--pencil` (you wrote it). X = a small muted cross (52% of the square, 2px strokes). Keyboard square: 3px ink outline (a paper inner ring on a filled square). Row and column under the finger: `--rel`, their clues an 8% ink wash.
- Clues: printed, so serif bold ink, 12-17px (12px at 15 × 15), tabular. Row clues right-aligned beside the grid (track measured from the widest), column clues stacked, bottom-aligned. A matched line: its clue goes `--muted` 55% into paper and regular weight (a done state, like the faded pad keys). An empty line shows 0, already grey.
- Wrong (Check, or Show mistakes): a 2px spot ring; a wrong filled square turns spot red with a paper diagonal strike, a wrong X turns its cross red. Shape plus colour.
- Fill / Mark X: one two-part ruled control, 44px, the chosen part ink.
- Solved: hairlines fade out and each square fades to its picture colour in 420 ms, staggered top left to bottom right (18-30 ms a step, none with reduced motion); empty squares become `--print` (paper; #d6d6cf in dark, so dark-ink pictures still read on the night edition). Title under the grid in serif italic bold.
- Gallery: 44px thumbnails on paper, solved ones solid-bordered with the picture and its name, the rest dashed with their number.
- Squares: 48px max; at 320px 27px for 10 × 10 and 18px for 15 × 15.

- v1.13.0: Level (Normal / Hard) is a row of two 44px buttons, the chosen one ink, with "This puzzle: Hard" in muted small text and Zoom (magnifier icon) at the right; Zoom shows only when squares would be under 22px. Zoomed: 30px squares in a ruled strip with a `--line` border that scrolls both ways; the clue rows are sticky on paper. Move joins Fill / Mark X as a third part of the same ruled control. Grey finished clues is a settings toggle like Show mistakes.

## Middle Letter, Codewords, Word Hunt (v1.10.0)
- One play screen (`css/wordgames.css`): status row as in Sudoku (code + Daily tag left, big serif timer and 44px pause right), a serif italic message line (muted; pencil for a good word, spot for a rejected one), tools in rows of 3-4, Effects, How to play, key hint. Found words: a ruled list in columns under a 1px ink rule, words in pencil, capitalised; pangrams and long words bold ink, revealed or missed words muted.
- Middle Letter: seven flat-top hexagons (94px wide max, 26vw; 84px at 320px), paper with a 1.5px ink outline; the centre is solid ink with a paper letter. Letters serif bold 0.38 of a cell. Tap = `--accent-soft` for 120 ms. The word you type: sans 600 1.9rem in pencil, the centre letter ink, a letter not in the hive muted and struck; a pencil caret. Rank: serif name, a hairline track with 10 ticks (reached = ink dots, current = a 2px ink ring) and the score in a ruled box.
- Codewords: the grid is ink with 1px gaps (night edition: #050505 black squares, #2a2a28 white squares, `--line` gaps); 440px max, 22px squares at 13 × 13 on 320px. The number sits top left in muted sans (8px minimum; it moves to the middle, 10px minimum, while the square is empty). Your letter is pencil sans 600; given and hinted letters serif bold ink; the selected square ink; every square with its number `--accent-soft`; wrong after Check spot red, struck. Key: the numbers in up to 13 columns, letter under each. Letter keys: a QWERTY layout, 44-46px tall; a letter in use is `--card-2` and muted, with its number in small pencil.
- Word Hunt: the grid is a paper tray with a 3px ink frame; tiles are paper (`--bg`) with a 1px ink border, serif bold 0.42 of a tile (Qu 0.34). Tiles on the path are solid ink; the last one has a 3px pencil ring; a 6px pencil line at 55% joins the tile centres. Timer turns spot red in the last 15 s. Mode switch: one 3-part ruled control, the chosen part ink.
- Minimum text: the Codewords square numbers are 11px or more (v1.11.0). Squares are at least 26px; a grid wider than the screen (13 × 13 under ~360px) pans sideways in its own strip, which follows the selected square, while the keys stay put. Under 34px a square puts its letter bottom right, clear of the number.
- Codewords helpers (v1.11.0): the selected word is `--accent-soft` with a 2px `--accent` inset ring; the selected square keeps ink with a 3px `--accent-soft` inner ring so it never reads as a black square. Check red: spot text, struck, and an 18% spot tint on the square (14% and a spot border on its number key and letter key). Word helper line: the pattern in sans 600 ink, fitting words in serif bold pencil, plain text (not buttons). Letter guide: 26 serif bold letters in English order, used ones muted at 40%.

## Two-player games (v1.11.0): Cup Cover, Five Moves, Sea Battle
- Player identity, the same in all three: Player 1 = `--pencil` + a circle, Player 2 = `--spot` + a triangle, on pieces, trays, bands, covers and dialogs. Never colour alone. Pencil is now also a player colour in these games.
- Turn band: full width under the masthead, `color-mix(player 10%, --bg)`, a 3px solid edge in the player colour, serif bold 1.25rem, text 70% player into `--fg`, an 18-22px marker before "Player N’s turn" (curly apostrophe). Win: "Player N wins" plus the reason in muted sans.
- Legal targets: an ink/pencil dot on an empty square, a dashed ring on a capture or cover. Last move: corner marks.
- Cup Cover: cups seen from above as inline SVG, three diameters (17/29/42 of 100) with 1/2/3 rim rings; win row tint + 4px ring.
- Five Moves: leader bigger and solid with a paper core, pawns outlined; triangles point forward for their owner; home squares an inset square in the owner's colour.
- Sea Battle: sea = paper squares with 1px `--line` gaps and a 2px ink frame; own ship `--fg` 20% (dark 24%) with a 2px ink outline; hit = `--spot` with a `--spot-fg` cross; miss = ink dot; sunk = 3px ink outline; aim = `--accent-soft` + 3px pencil ring. Cover: player 6% into `--bg`, 12px top edge, 64px marker, serif 2rem title, reveal button in the player colour with a 650 ms hold fill.
- Sea Battle New game (v1.12.0): two mode cards side by side (2px `--line` border, serif 1.2rem title, 30px drawn icon; picked = 3px pencil border, pencil 9% wash, a pencil tick disc top right). Rules = radio rows (18px ring, pencil dot when picked; Ships may touch a square box) with a bold title and one muted line, 1px `--line` rules between rows, serif legends. Setup loadout = one row per ship: name + blocks left, pencil icon + bold weapon name + muted ×uses right. Battle: weapons in a dock (2px ink frame, player 5% wash) with a serif "Your weapons" label, the buttons and Fire together; buttons share the row by content width (min 44px) and scroll sideways if needed. Pity banner = 2px player border, player 14% wash, serif bold with the marker. Scan marks: Radar = pencil ring, Sonar = rounded square with a thicker bottom, Scout = ring with a tick (yes) or dash (no); Depth charge preview = pencil 14% wash + dashed ring.
- Sea Battle defenses (v1.15.0): marks drawn in a 10 × 10 box at 68% of a square, stroke 1.2 (sea mine = ball with horns, AA turret = dome with two barrels); the owner's live turret rows = a 135° pencil hatch (20% / card, 5px); used up = pencil mark in a 1.5px card + 1.5px pencil ring; destroyed = muted mark struck by a 2px `--spot` bar. Defense tray = buttons like the ship tray with an 18px mark. Attack type marks = 9-11px muted glyphs (Air plane, Underwater waves, Gun shell, Scan rings), top right of each weapon button and after the name in the loadout. Sub strike preview = the 3 squares as a preview plus a pencil 9% wash and a thin pencil bar on each square its shots may run. From v1.20.0 games the bars reach only 3 squares above and below the spot. Effects: AA = spot glow + spot/ink flecks; mine = pencil glow + pencil flecks (reduced motion: the glow only).
- Sea Battle weapons: picker = one row of 5 equal buttons under the target sea (icon 20px, name, uses left; pressed = 2px pencil border + `--accent-soft`; lost = name struck in `--spot`). Preview = pencil 22% wash + 2px pencil ring (Radar 12% + 1px: it scans, it does not fire); Torpedo path = a pencil chevron per square in its travel direction. Radar result = the count in a pencil ring on the centre square (corner badge when that square is marked). Salvo pick = pencil 14% + 3px ring, numbered. Enemy weapons = icon + ×N in pencil beside each ship in the list. Drawn SVG icons, stroke 2.

## v1.13.0: Middle Letter hints and Codewords clues
- Middle Letter hints grid: a plain table, first letters in mono caps down the side, lengths across in muted 600, zero cells a faint dash, totals bold with an ink rule above the last row. Bonus words: a small serif heading "Bonus words" with a muted note "real words, no points", words in muted (not pencil) so they read as kept but not scored. Easy / Classic: two 44px buttons after a "New hives" label, as Nonogram's Level.
- Codewords clue: a box the width of the grid under the status line, 1px `--line` border with a 4% ink tint (no side bar), "ACROSS (6)" in small muted caps, the clue in the serif at 1.05rem. All clues: two lists (one column under 560px), each clue a 44px row button with the word's pattern in pencil sans (letters you have, dots for the rest) and the clue in serif; the selected word's row has an 8% ink wash. Clues: Off / On tap / All clues buttons in a row like the other choices.

## Map Rivals (v1.16.0)
- Map: one canvas in a 2px ink frame, as tall as wide (at most 100dvh − 330px, at least 260px); about 10 squares across at the default zoom (32px at 320, 38px at 390). Squares part with 70% `--line` hairlines.
- Terrain as pencil sketches (Rough.js, a fixed seed per drawing, 3 variants by square): field = paper with grass ticks; forest = `--fg` 7% (dark 8%) with two hatched trees; mountain = `--fg` 13% (15%) with hatched peaks; shallow = `--pencil` 16% (20%) with 2 waves; ocean = `--pencil` 30% (34%) with 3 waves. Resources sit bottom left (fruit bush, animal, fish, ore), so a unit there leaves them in sight.
- Land: each kingdom's squares get a 8% (dark 10%) wash of its colour and a dashed border in it. Cities: 1-3 sketched houses by level, a hatched wall, level pips (filled ink squares, a serif number past 5) and a flag on an ink pole: a disc for Player 1, a pennant (triangle) for Player 2; capitals add a small ink crown. Villages are two muted huts.
- Units: a paper token ringed 2.4px in the player colour, an ink drawing (sword, bow, horse, shield, boat), the player's marker (circle / triangle) top left, health in a paper tag bottom right (spot red and red border when hurt). Done units at 55%.
- Fog: never seen = `--card-2` with a fine muted cross-hatch; seen before = the last-known square under a 50% paper wash with sparse diagonals (shape + tone, not colour alone).
- Selection: 3px pencil square; moves = pencil dots on a paper halo; attack targets = dashed ink rings, the aimed one solid spot red with a paper tag over it ("−4  back −2").
- Mini-map: 4px a square, 1.5px ink frame, the view as an ink box; bottom left, top left while the selection is under it. Zoom: two 44px paper buttons bottom right.
- Panel under the map: serif title, muted stats line, a ruled top; Train buttons 4 across (2 at 360px and below), locked ones `--card-2` with the reason; level rewards as 3 pencil-bordered buttons. Techs: a paper sheet over the map, 3 branch columns; learned = ink with a tick, affordable = 2px pencil border, too dear = plain, locked = `--card-2` with a lock.
- Band, cover, end screen and record follow the two-player look above.

## Pip Climb (v1.17.0)
- Status row as Sudoku: muted "Floor 2 · Room 3" + the red Daily tag, the run code in mono 700, Turn / Floor in serif right, a 44px Pause.
- Foe: a 92px paper box with a Rough.js pencil sketch (64px at 360px and below), serif name, a 14px ink health bar in a 1.5px frame; damage dealt this turn is a red hatch from the new end to the turn's start, with "−5" in spot red. Next move: a spot-red chip with a 4px left rule ("Next: Bite 4"); guard and a netted foe use the calm line style. Guard and Burn are small bordered tags beside "Health".
- You: serif "You", a pencil health bar, a pencil "Block N" chip.
- Gear: 2 columns of paper cards, a 3px top rule (ink = attack, pencil = defence, muted = tool; v1.24.0: replaced by the type strip, below); serif name, the dice that fit in a mono tag (any, 1–3, 2+, 6, odd, even); a 60px dashed slot (46px at 320); a die that fits lights the slot (3px pencil, 12% pencil wash), the rest drop to 55%. A used card is 50%. Cleaver shows its two halves.
- Dice: paper squares with a 2px ink frame and a 2px ink drop, ink pips; 52px (40px at 360px and below). Lifted: tilted, raised, a 3px pencil ring. A dragged die follows the finger 34px above it. Dice drop in on each roll (none with reduced motion). The tray and End turn stick to the bottom under a double rule.
- Map: 40px paper squares on dotted paths; done = ink, You = ink with a pencil ring, can go = dashed pencil, picked = solid pencil with a wash, boss 48px with a spot crown. Legend under it, then your health, dice and gear chips, and one ink button naming the room.
- Pick, run over, share box, On this code table: as the mock (`offline-apps-design/mock-roguelite/`). The practice hint is a pencil box with a 4px left rule; the hinted card and die get a pencil ring.
- v1.19.0: elite rooms are a spot-red square with a skull; a key mark is a 18px paper circle on a room's top-right corner; a chest you cannot open greys its icon. Gold / keys / re-rolls are chips under your health. Re-roll is a pencil outline button over End turn (44px); picked dice tilt up with a pencil wash. Camp upgrades you cannot pay for are dashed at 55%. An elite's art box has a 3px double spot frame and an Elite tag.
- v1.19.0 motion: numbers float up 28px in 380ms then fade (spot red hurt, pencil blue "−3 blocked", ok green heal; 800 weight with a paper halo). Health bars have a red lag bar under them (drains .28s after .12s). Foe shake 280ms, lean 200ms, screen jolt 200ms, die fly-in 300ms. All off with Effects; reduced motion keeps only colour and fades.
- v1.19.0 danger levels: 7 equal 44px buttons under New run (0-5, Zen); picked = 3px spot border; locked = dashed with a lock. Artifacts: 44px ink-ringed circles in a row under your health; tap to read.
- v1.23.0 light only: Pip Climb always uses the light tokens (`<html data-theme-only="light">`, read by `js/theme.js`), even when the app theme is Dark; both `theme-color` metas are #ebebe8. No dark checks or screenshots for Pip Climb. Other games keep dark mode.
- v1.23.0 class colours: a touch of colour on class icons only (never on text or borders). Warrior `--cls-warrior` #8a2d1f (brick, 7.98:1 on --card #f8f8f6, 7.1:1 on --bg), kept apart from the foe/damage red `--spot` #b3201e; Archer `--cls-archer` #2f6b3a (forest, 6.01:1 on --card, 5.35:1 on --bg); v1.26.0 Mage `--cls-mage` #6a3d9a (purple, 7.2:1 on --card, 5.8:1 on --card-2). The Mage's Aura chip, mana bar, Mana Well slot and spell cost boxes use the purple too (shape: dashed Aura box, a diamond mana mark); Mute is a dashed ink chip. Tinted: the class's weapons, kit cards and reward cards (gear cards, map gear chips, drop chips, reward picks) and the class pick chips on the cover. Ink: Herbs, artifacts, statuses, curses (their own red mark). `prefers-contrast: more` and forced colours: ink, no tint. Set with `svg[data-tint]` (`ic(name, cls)`, `D.cardCls`).
- v1.24.0 card types: a 14px strip down the left of every gear card (fight cards, reward and camp picks, the Gear list; 15px squares in How to play and the glossary), with a 10px paper tag shape in it: Attack `--ty-atk` #b85c00 orange with a spike (4.32:1 on --card, the paper tag 4.6:1; kept apart from the foe red --spot #b3201e and the Warrior brick), Defense `--pencil` #24548a (the block blue) with a shield, Utility `--ty-util` #6b6b66 grey with a ring (5.04:1). Two types: the strip splits in half with a 2px paper line, each half its own tag. This replaces the 3px top rule of v1.17 (ink/pencil/muted). Class icon tints stay. `prefers-contrast: more`: ink strips, the shapes stay; forced colours: CanvasText strips with Canvas shapes. At 360 and below the strip is 10px with 8px tags, so names like Magic Quiver+ still fit in 2 lines at 320.
- v1.24.0 Gear list (`#gearsheet`): a Gear button (wide, under the gear chips) on the map and at a camp. Each card is a paper row: type strip, a 44px dot grip (36px at 360 and below), icon, serif name, need tag, the card text in muted, and 44px up / down arrow buttons (stacked at 360 and below). A dragged row has a 2px pencil frame and a light pencil wash. Done (primary) or Escape goes back.
- v1.25.0 slim type marks (replaces the 14px strip and its tag boxes above): a 4px colour strip down the left (split in two with a 2px paper line for two types), no shapes in it; the shape is a 12px mark in the type colour after the card name (`.tym`; no box), the same in reward / camp picks, the Gear list, the How to play tables and the legend, and the glossary. A fight card whose name is 11+ letters (Fire Arrow+, Thorn Shield, Dual Swords++) shows its mark under the need tag instead (`.mk-r`), so names keep their 2 lines at 320. Cards are back to their v1.23 size (measured at 320: the same heights within 2px). `prefers-contrast: more`: ink strip, ink marks (the shapes tell the types); forced colours: CanvasText.
- v1.25.0 locked starting weapon: in the Gear list a 44px lock icon takes the grip's place and the row has no arrow buttons ("Locked"); in the drop list its chip is disabled with a lock. After the floor 1 / 2 boss the reward banner shows a framed line "Sword+ !" (the weapon icon, serif bold) that pops in once (.45 s, none with reduced motion).
- v1.25.0 Danger levels table (How to play `.lvtable`, the glossary): Level, Its rule, All in effect, Points.
- v1.24.0 Long Bow: its slot shows every die on it plus one dashed "+?" box; the boxes wrap (34px, 28px at 360 and below).
- v1.23.0 Magic Quiver card: three 0.74rem rows (range in mono, arrow name, effect); the row the lifted or dragged die picks fills spot red with paper text; the preview line says the result. Fits at 320 px.

## Tile Crawler (v1.18.0)
- Status row as Pip Climb: muted "Floor 3 of 8" + the red Daily tag, the run code in mono 700; hearts (22px, 19px at 360px and below; lost = muted outline) and a 44px Pause right. Under it a serif italic message line: ink for what happened, spot red when a step would hit you.
- Board: one SVG of pointy-top hexes (radius 4, 61 tiles), paper with `--line` edges; about 34px a hex at 390, 32px at 320. Pit = solid ink (dark: black with a dashed grey edge); rock = `--fg` 16% with a pencil-line peak; stairs = paper with a 2.5px ink edge and a step glyph.
- Danger: a 45° spot hatch over a 14% spot wash plus a 1.5px spot edge (shape + colour, not colour alone). Archer lines that reach you or a tile next to you add a dotted spot line. A bomb is an ink ball with its fuse in a disc: spot red at 1 (its 7 tiles are red), paper with an ink ring at 2.
- You = a paper disc in a 3px pencil ring with the javelin drawn in it while you hold it; foes = ink discs with a paper glyph (sword, bow, bomb, the Keeper's shield, bigger, with 3 spot pips for its blows). Sleeping (guide) = dashed muted disc and a small z; skipping a turn = a dashed edge.
- Moves: pencil dots; a dot on a red tile is a paper ring in spot red. Picked = a 3.5px pencil hex edge plus a paper tag with an ink hairline ("Charge: kills", "Safe"; spot text and edge when it costs a heart); foes the step beats get a dashed ink ring. Bash targets are dashed rings. Throw shows a dotted pencil line to where the javelin stops.
- Skills: three equal paper buttons (58px, 52px at 360px), icon, name, a muted state line (ready / in 2 turns / javelin in hand); armed = pressed ink. Guide box: paper with an ink hairline and a 3px pencil left rule, "STEP 2 OF 5" in small caps, the hint, Skip guide.
- Gift, going down (a 3px ink rail with dots: done = ink, next = pencil with a ring, floor 8 marked "boss" in spot), run over, share box and On this code: as the mock (`offline-apps-design/mock-roguelite/tile.html`). How to play: 96 × 64 pictures of the same hexes beside each rule.
