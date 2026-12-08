# Tack Wheel

Tap to fire tacks into a turning wheel. Do not let two tacks touch.

Folder `games/tackwheel/`, menu group **Quick play**. Back to the [main README](../../README.md).

## How to play and rules

A wheel turns in the middle of the board. One tap anywhere (or Space) fires a
tack up from the bottom; it sticks where it lands and turns with the wheel. If
its head touches another tack's head (closer than `MIN_GAP`, about 7 degrees),
the try fails and the level starts again. Place every tack to clear it. The
number on the wheel is how many are left.

**Levels.** 100 levels, made once by a seeded generator (`make`, seed
`0x7ac1 + n * 7919`): a fixed list, pinned by a hash in the tests. Tacks to
place go from 6 to 17, tacks already in from 0 to 11, speed from about 1.5 to
3.6 radians a second. The wheel's motion: **steady**, **wobble** (speeds up and
slows down), **surge** (also turns back for a moment), **flip** (sweeps one way,
then the other, drifting on). Levels 1-8 are steady, 1-3 start empty. Every
level leaves room for twice its tacks, and a simple bot clears all 100 in the
tests. Clearing a level opens the next.

**Daily.** One level a day from the local date (`TackWheel.daily('yyyy-mm-dd')`),
middle to hard. The menu's Today chip opens it (`?daily`).

**Stars** by tries: first try 3, within 3 tries 2, else 1. The best is kept.

The wheel has its own clock that runs only while you play, and its turn is a
closed form of that clock (`angleAt`), so a level always turns the same way and
a tack lands at `angleAt(t + FLIGHT)`. **Reduced motion** (the phone setting):
the wheel runs at 60% speed and the board does not shake on a miss.

**Pause**: the button, **P** or **Esc**; also on its own when the page is
hidden, loses focus, or on Exit. Saved in `og.tackwheel.v1`:
`{ v: 1, best: { <level>: stars }, days: { <date>: stars }, cur: { lv, day, fails, pins, t }, at, paused }`
(`TackWheel.readSave` checks it; a bad try is dropped, stars are kept). Stats:
one record per level cleared (a miss is not a loss): levels cleared, streak,
highest level cleared, tries, tacks placed, Daily clears, and a stars chart.

## Files

```
games/tackwheel/        index.html, tackwheel.css, tackwheel.js (logic), tackwheel-ui.js (canvas, loop, input)
```

## Tests

Run from the repo root.

```sh
node --test tests/logic-tackwheel.test.js  # collision, motion, the 100 pinned levels (all cleared by a bot), Daily seeding, stars, save/load, menu + precache, size
# play, miss, pause + reload, levels, Daily, reduced motion, Exit, 390/320 px, offline, 0 outside requests:
NODE_PATH=/path/to/node_modules E2E_PORTS=8625-8649 node tests/e2e-tackwheel.js /tmp/tackwheel-out
```
