# Spot the Difference

Two drawn pictures that are almost the same. Tap each thing that changed. 8 themes in two looks, 9999
pictures a theme, codes, a Daily, Hint, stars.

Folder `games/spotdiff/`, menu group **Picture puzzles**. Back to the [main README](../../README.md).

Name check (Dec 2026): "Spot the Difference" is the plain name of the puzzle kind; many apps use it as a
plain phrase, and no one brand owns it. "Spot It" (a card game brand) is not used.

## How to play and rules

- The first picture is on top (left from 720 px wide), the changed one below (right). Tap a difference in
  **either** picture: it gets a green circle in both.
- Kinds of change: **gone**, **moved** (along its row; tap the old or the new spot, it counts once),
  **new colour** (Halftone: a tone two steps away), **new size**, **flipped**.
- A tap where nothing changed adds **5 s** and shows a red mark. A second tap within 250 ms costs nothing
  more. A tap on a difference already found costs nothing.
- **Hint** draws a big dashed ring round a part of the picture that holds the first difference not found
  yet (both pictures, 3 s) and adds **20 s**.
- **Par**: 20 s a difference (Ink Sketch), 25 s (Halftone Line). Stars from the time with penalties: par
  or less 3, up to twice par 2, else 1.
- **Pause** (button, P, or leaving the page) stops the clock and hides the pictures. A picture in progress
  is saved and reopens paused.

## Themes and styles

| Style | Themes | Differences | Smallest object that changes | Resize |
|---|---|---|---|---|
| Ink Sketch (colour) | Kitchen, Park, Garden, Playroom | 5-7 | 650 sq units | x1.42 or x0.6 |
| Halftone Line (one ink, dots; a bit harder) | Beach, Market, Harbour, Café | 5-6 | 560 sq units | x1.3 or x0.68 |

Units: the picture is 400 x 300. The theme list (Pictures) shows each theme with its style and the next
picture number.

## How a picture is made (`spotdiff.js`, no DOM)

`SpotDiff.makeLevel(theme, seed)`, seed 1-9999. The idea and code came from the approved samples
(`offline-apps-design/find-diff/`).

1. `mulberry32` from the seed, the try number and the theme's salt.
2. Each theme is rows (zones) with the kinds that may stand there and how many. Objects get a kind, an x,
   a size (0.92-1.08), a colour or tone, a flip and their own drawing seed; one is kept only when its box
   clears all others by 5 units. At most 2 of a kind.
3. Pick the differences (at least 4 kinds): only big enough objects; no two circles overlap; nothing
   leaves the picture; a move goes far enough that the old and new spots do not touch; hung things
   (Market lanterns) are never resized.
4. If a rule fails, try again (up to 60 tries). All 9999 seeds of all 8 themes pass (0-0.9 retries on
   average). The second picture is the first list with the changes applied.

Codes are `theme-NNNN` (for example `park-0123`; `?p=park-0123` opens one). A theme plays its pictures
in order; any code opens through the Pictures box. The Daily: FNV of the date picks the theme and seed.

## Drawing (`spotdiff-art.js`)

Rough.js (the one copy in `js/vendor/rough.min.js`) turns small shape lists into SVG paths. Each object
kind is one draw function in a local box; each theme one backdrop function. **Ink Sketch**: loose double
outlines, fills that slip past the line, hatched shadows, googly eyes. **Halftone Line**: one ink, tones
are dot patterns (`#sd-htl`, `#sd-htm` in `index.html`), thin outlines with one small gap, a soft wobble
filter. Colours are CSS variables, so light and dark themes both work. The SVG is built in the page in
about 20 ms (60-140 KB for both pictures); nothing is downloaded per picture.

Style ideas (not code or images) came from the `illustration-ink-sketch` and `illustration-halftone-line`
skills in MengTo/Skills (MIT).

## Save and Stats

- `og.spotdiff.v1`: `{ v: 1, best: { code: stars }, next: { theme: seed }, days: { date: stars },
  cur: null | { code, day, found: [diff index], t: ms (penalties in), wrong, hints }, at, paused }`.
  `SpotDiff.readSave` mends bad parts.
- Stats `spotdiff`: pictures cleared, day streaks, best time for Ink Sketch, Halftone Line and the Daily,
  totals of differences found, wrong taps, hints and Daily clears, and stars.

## Tests

- `tests/logic-spotdiff.test.js`: 500 seeds a theme (5-7 / 5-6 differences, 4 kinds, no overlap, inside,
  only the changed objects differ), same seed same level, codes, taps, stars, Daily over a year, save and
  load, every kind and theme draws, menu, Stats, precache, size, no outside addresses.
- `tests/e2e-spotdiff.js`: the whole game in a browser (see its header).

Reduced motion: circles appear without drawing in, the hint does not pulse.
