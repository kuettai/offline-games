# Bug Path

Tower defense on a paper sheet on a wood desk (Adventure). Bugs walk a fixed path to your store; build towers beside it. Hold 20 waves to win a map. Design: `offline-apps-design/tower-defense/README.md`.

| File | What |
|---|---|
| `bugpath.js` | All rules and numbers (towers, bugs, maps, waves, save). No DOM. |
| `bugpath-ui.js` | Canvas drawing, the step loop (1x / 2x), taps, pause, maps, save. |
| `bugpath.css`, `index.html` | The page. Light only, like Pip Climb (`<html data-theme-only="light">`). |
| `tools/bugpath-sim.js` | Bot sim (not shipped): `node tools/bugpath-sim.js 200 1,2,3`. |

## Rules

- Board 7 x 11. Start with 180 gold and 20 lives. A bug that gets in bites off its Bite in lives.
- Gold: each kill pays the bug's gold; each wave held pays 25 + 5 x wave.
- A tower built between waves sells for all its gold until the next wave starts; after that (or built in a wave), 70%.
- Towers shoot the bug furthest along the path. Shells block Pins. Only Pin and Lamp hit flyers. Hidden bugs need a Lamp or Sharp Eye, and a Lamp lets every tower in its light see them. Bosses feel half the Glue.
- Health grows 5% a wave, times the map's factor.

| Tower | Cost | Range | Hit | Every | Upgrade 1 | Upgrade 2 |
|---|---|---|---|---|---|---|
| Pin | 50 | 2.2 | 1 (point) | 0.5 s | Quick Pins 45: 0.3 s | Sharp Eye 70: hit 2, range 2.7, sees hidden |
| Ink Pot | 90 | 2.0 | 2, splash 0.9 | 1.5 s | Big Blot 70: hit 3, splash 1.3 | Heavy Ink 130: hit 6, 1.3 s |
| Glue | 60 | 1.8 | 50% slow 2 s, 2 bugs | 1.0 s | Thick Glue 50: 65%, 3 bugs | Acid Glue 90: 2 a second |
| Lamp | 80 | 2.0 | 1, jumps to 3 | 0.8 s | Bright Lamp 60: range 2.8 | Arc Lamp 120: hit 2, jumps to 5 |
| Stamp | 120 | 1.5 | 8 | 2.0 s | Heavy Stamp 90: hit 14 | Quake 150: all within 0.8, 1.7 s |

Bugs: Ant, Mite (fast), Beetle (shell), Moth (flies), Shade (hidden), Roach (2 Ants), Grub (a Roach), Nurse Ant (heals), Snail (tough, a Beetle). Bosses at waves 5, 10, 15, 20: Queen Ant, Stag Beetle (shell), Moth Mother (flies), Hive Queen (heals).

## Maps

Each map has its own wave list. Map 1 opens map 2, map 2 opens map 3.

| Map | Path | Health factor |
|---|---|---|
| 1 Switchback | top gate, 3 bends down | 1 |
| 2 Spiral | left gate, winds in to the middle | 1.2 (more bugs too) |
| 3 Two Gates | two gates; bugs take turns | 0.76 (fewer bugs too) |

Bot sim, 200 runs a bot (`node tools/bugpath-sim.js 200`), win %:

| Bot | Map 1 | Map 2 | Map 3 |
|---|---|---|---|
| Smart | 74 | 74.5 | 72.5 |
| Random | 35.5 | 42 | 35.5 |
| Pins only | 0 | 0 | 0 |
| No upgrades | 0 | 0 | 0 |
| No Lamp | 0 | 8.5 | 0 |

## Look (v1.96.0)

UI only (`bugpath-ui.js`); `bugpath.js`, the rules, the waves, the save and the bot sims are unchanged.

- **Desk background** (World 1, from `offline-apps-design/bug-path-2/maps`): wood, a paper sheet turned a little, pencil
  scribbles on free squares, an eraser and a pencil; the road is a pencil hatch on `#d6cfbd` with a 2 px `#4e4a40` edge
  (6.4:1 against the paper; the e2e checks >= 3:1), a 10% grid, IN and the store. `deskArt` paints it once per map, tile
  size and pixel ratio into an offscreen canvas; each frame draws that one image.
- **Effects** (smooth style, from `offline-apps-design/bug-path-2/anim` and the canvas-game-fx recipes): `harvest()`
  reads each engine `s.fx` event once (a WeakSet) and starts a UI effect with its own life; towers built or upgraded,
  bugs that come, die or leave the glue are found by comparing ids. Pin needle + star + damage, Ink lob + blot + stain,
  Glue blob, Lamp chain sparks, Stamp thump + 2 px shake, smooth boom on Heavy Ink and Quake, kill pop + a coin to Gold,
  shell cracks and a shell break, build pop + upgrade ring, boss banner + heavy steps, life lost red edge + the Lives box
  shakes, wave held confetti (`js/fx.js`). From the bug's state: walk cycle (legs from distance walked), glue wobble +
  strings + an ice shell (shards when it ends), Acid Glue burns, Moth shadow and bob, Shade fade (clear inside a Lamp's
  light, a dashed ring when seen) with the Lamp's light drawn while a Shade is out.
- **Reduced motion**: each effect is one still frame; no shake, no flying coins, no walk or wobble.
- **Budget**: 48 effects, 6 coins, 4 booms, 8 burning bugs drawn with flames; pixel ratio capped at 2; gradients are
  cached sprites (the Lamp's light is two flat discs: a big cached image gave 150 ms spikes). Headless Chromium,
  wave 19 with 11 bugs: about 0.2 ms a frame, 0.6-0.9 ms with the CPU slowed 4x.
- For later worlds: Hopper jump, Weevil dig, Spider web (their bugs are not in the game yet), poison bubbles.

## Save

`og.bugpath.v1` = `{ v: 1, best: { map: { won, wave, lives } }, run }`. The run (map, wave, lives, gold, towers with fresh marks) is saved between waves only: leaving in a wave starts it again from before it. `BugPath.readSave` mends any stored value. Speed: `og.bugpath.settings`. Stats `bugpath`: runs, maps held, most lives kept per map, waves held, bugs stopped.

## Tests

`tests/logic-bugpath.test.js`, `tests/e2e-bugpath.js`.
