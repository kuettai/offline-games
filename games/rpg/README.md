# games/rpg: a reusable party-RPG engine (first scenario: Pip Star Crew, a try-out)

Plain classic scripts, one IIFE a file, no build step. Design: `offline-apps-design/new-ideas/star-rpg/`.

| Folder | Job | Global |
|---|---|---|
| `engine/` | pure rules, node-testable (no DOM, storage or timers): odds, stats + EXP, combos, fights + bosses, route map, dungeons, gear, story player, save, fight words (log lines, HP bands, looks, move cards), towns (talk scripts, riddle jobs, event choices), party (joins, guests, leaving, the next chapter, the player's party order when `rules.lineup`: `st.lineup`, Star Crew only) | `RPG` (`engine/rpg.js` is the node entry; its PARTS match the page tags) |
| `ui/` | one screen a file: shell (router, save), story-player (+ event choices), route, town (places, end), gear (+ Book, move cards), loot, fight, fight-fx (log, bars), fight-anim (canvas looks, hurt shake), combo-fx (a scenario's per-combo effect, `RPGComboFxArt`), talk (town people), dungeon (+ walkable towns), boot | `RPGUI` |
| `art/kit.js` | the Outline Pop drawing kit | `RPGArt` |
| `css/` | styles by part, linked after `css/common.css`; light mode only | |
| `scenario/star/` | Pip Star Crew data and art, one file per job | `RPGStarParts`, `RPGStarArt`, `RPGScenario` |

The page is `games/pipstarcrew/index.html` (the Home id `pipstarcrew`), so the app's game paths, Continue,
Stats and per-game caching work with no change to the shell. `sw-files.json` groups `games/rpg/` files with the
games whose page loads them.

Rules: engine, ui, art kit and css never name scenario content (tested). Code files under 40 KB.
Nothing is random except fight rolls (hit, crit, status), seeded per save + fight + round.

Elements on foe moves (v1.339.0): a foe move may carry `el`; worn gear with `resist: { frost: 0.5, spark: 1.25 }` scales
that hit (`RPG.gearResist`, engine/gear.js: the best cut counts, times the worst raise). A move with no `el` is unchanged.
Tests: `tests/logic-rpg-star-resist.test.js`, `tests/e2e-rpg-star-resist.js`; sims with a resist-wearing player:
`STAR_RESIST=1 node tools/rpg-star-ch5-sim.js 200` (`tools/rpg-star-resist.js`).

How to build a scenario with several helpers: `SCENARIO-KIT.md`.

Tests and tools: `tests/logic-rpg.test.js` (engine, fake scenario), `tests/logic-rpg-star.test.js` (Star data,
maps, story words, lean balance), `tests/logic-rpg-town.test.js` (towns, talk, riddles, events, log, bars, cards), `tests/logic-rpg-party.test.js` (joins, guests, chapters, Cover, Roar), `tests/logic-rpg-lineup.test.js` + `tests/e2e-rpg-star-order.js` (party order), `tests/logic-rpg-star-ch2.test.js` + `tests/e2e-rpg-star-ch2.js` (chapter 2), `tests/e2e-rpg-star.js` (browser, 390 + 320), `tools/rpg-check.js` (scenario
check), `tools/rpg-star-sim.js` + `tools/rpg-star-bot.js` (human-like bot, win % and level at the boss; ch2: `tools/rpg-star-ch2-sim.js` + `-bot.js`).
