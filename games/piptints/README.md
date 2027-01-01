# Pip Tints

Colour by number. Pick a number, fill its spots, and the picture comes alive. Thirteen pictures of our own, Easy to Hard.
Light only (an art game).

Folder `games/piptints/`, menu group **Pictures**. Back to the [main README](../../README.md).

## How to play and rules

Our own code, name, words and pictures. The idea is the colour-by-number book, also played as phone apps; nothing
is taken from those apps (no names, art or terms).

- **Pictures**: Red Apple (19 spots, Easy), Sail Away (37, Easy), Nap Time (64, Medium), Dusk Light (85, Medium),
  Reef Day (120, Hard), the big three: Balloon Day (240, Hard), Harbour Town (300, Hard), Garden Day (362, Hard),
  and the huge five: Snow Town (533), Camp Night (536), Market Day (543), Space Trip (835), Rose Window (895), all Hard.
  Level by spots: under 45 Easy, under 100 Medium, else Hard (`PipTints.level`).
- **Fill**: pick a number in the paint pots; its spots turn grey. Tap a grey spot to fill it. A drag that starts on a
  grey spot paints every grey spot it crosses. A spot of another number does not fill and says its number. No
  mistakes count. When a number is done its pot gets a tick and the next number is picked.
- **Zoom**: two fingers zoom and move; a one-finger drag that does not start on a grey spot moves the picture; the
  mouse wheel zooms at the pointer; + / &minus; / whole picture buttons and keys. Up to 10x, or the picture's own
  `zoom` (the big eight: 16x, so every spot is a 44 px square or more at 320 wide; on the huge five a 2 x 2 cell
  block, 48 px, fits inside every spot). Numbers smaller than
  7 px on screen hide until you zoom in.
- **Hint**: glides to the smallest spot left of the chosen number (else of any number) and makes it blink.
- **Done**: lines and numbers go, then the picture fills again in the order you coloured it (about 2 s), confetti,
  and a box: Next picture, Pictures, See it. Effects off or reduced motion: no replay.
- **Save**: `og.piptints.v1` = `{ cur, name, p: { id: { o: fills in order, h: hints, ms: time, d: done, wasDone } } }`,
  written after every fill. A picture in progress opens again on reload; the menu's Continue shows it.
  `?p=<id>` opens a picture.
- **Stats** `piptints`: pictures done (wins), streaks, best time per level, new pictures done, hints.

## Pictures as data

A picture is `{ id, name, w: 200, h: 200, zoom (optional, most zoom; default 10), colors, shapes: [[colour index, polygon], ...] }`, painted bottom first.
Each shape is one spot; the part you see is what is left on top. Shapes come from the helpers in
`PipTints.S` (rect, ell, circle, arc, star, leaf, wave, blob, line, move, turn, flip, a seeded rand).
`PipTints.layout` paints them on a 1-unit grid (about 5 ms a picture in node), finds where each number goes and how
big, and marks any spot with under 3 cells on top as free (filled from the start). The tests ask for no free spots,
every colour used, and every number inside its own spot; on big pictures every spot is 6 cells or more, and on the
500+ pictures every spot holds a 2 x 2 block of its own cells. The huge five place some parts (snowflakes,
stars, moon rocks) from a seeded random and, in Space Trip, from a layout of the shapes drawn so far, so they fall
only on open sky or ground; the result never changes, so saves keep their spot numbers.

To add a picture: add one `(function () { ... P.push({...}) })()` block at the end of a pictures file (or a new
`data/pictures-11.js`, linked in `index.html` and `sw.js`, requiring the file before it). Never reorder or remove shapes of a shipped picture:
saves keep spot numbers.

## Files

| File | Job |
|---|---|
| `logic/piptints.js` | Shape helpers, layout, rules, save (pure; node tests) |
| `data/pictures-1.js`, `data/pictures-2.js` | The five first pictures |
| `data/pictures-3.js`, `-4.js`, `-5.js` | Balloon Day, Harbour Town, Garden Day (one big picture each) |
| `data/pictures-6.js` to `-10.js` | Snow Town, Camp Night, Market Day, Space Trip, Rose Window (one each) |
| `ui/view.js` | The SVG picture: zoom, pan, paint, pour fill, hint glide, done replay; picker thumbs |
| `ui/picker.js` | The picture cards |
| `ui/play.js` | The page: screens, palette, Hint, Start over, save, Stats |
| `css/piptints.css` | Styles (light only) |

Tests: `tests/logic-piptints.test.js`, `tests/e2e-piptints.js`.
