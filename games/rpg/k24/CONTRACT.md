# Pip Knights24 build contract (frozen 2027-01-01)

Branch `crew/OfflineAppsBuilder/k24-contract`, off origin/main 2b230e58. Six lines (K1-K6) start from this branch at
once. Each line writes only in its own folder. The integrator (KI) merges the line branches, owns the shared files
below and is the only one who tunes numbers and touches release files.

Rules from DESIGN.md sec 15 (1-21) and build/REVIEW-R0.md apply. Where they differ, this file wins on folders and names:
all Knights24 code AND data live in `games/rpg/k24/` (not `games/rpg/scenario/knights24/`, as R0 had it).

## 1. Folder owners (one writer each)

| Line | Owns (write only here) | Tests it owns |
|---|---|---|
| KI integrator | `games/rpg/k24/{k24,ids,tune,files,index}.js`, `CONTRACT.md`, `tests/logic-k24-contract.test.js`, release files (`sw.js`, `sw-files.json`, CHANGELOG, `js/changelog*.js`, version), `tools/rpg-k24-*.js`, `tests/e2e-pipknights24*.js` | contract |
| K1 engine core | `games/rpg/k24/engine/` (rows, runes, unite, duel, party5, smithy, gear5, damage, battle, + new files) | `tests/logic-k24-engine*.test.js` |
| K2 army | `games/rpg/k24/army/` (rules, foe AI, its own data: roles, powers, battles; map / prep / burst ui; `army.css`) | `tests/logic-k24-army*.test.js` |
| K3 story | `games/rpg/k24/story/` (people, seats + recruit conditions + hints, bonds, duel lines, `chN.js` ch1-ch9, `void.js`, `text*.js`) | `tests/logic-k24-story*.test.js` |
| K4 world | `games/rpg/k24/world/` (route boards `chN.js`, dungeons, foe group placement, night stops, back-visits, fallen towns, Void D board) | `tests/logic-k24-world*.test.js` |
| K5 data | `games/rpg/k24/data/` (hero stats, weapons + levels, items, armor, accessories, materials, runes, Unite numbers, foes, bosses, drops) | `tests/logic-k24-data*.test.js` |
| K6 screens | `games/rpg/k24/ui/`, `games/rpg/k24/css/`, `games/pipknights24/play.html`, `games/pipknights24/play-hooks.js` | `tests/logic-k24-ui*.test.js` |

Nobody edits: `games/rpg/engine|ui|css|art` (read and load them, never change them), Star Crew, Ribbon,
`games/pipknights24/index.html` and `status.js` (the placeholder item owns those until it lands), the shared linked-games and stamp-book scripts.

Each folder has its own `files.js` (page order, node only). The owner adds every new file there; `games/rpg/k24/files.js`
joins them, and the contract test checks play.html loads exactly that list. A new CSS file: tell KI (KI owns `files.js` CSS list).

## 2. Lane rules

1. Write only in your folder. Read anything. A need in someone else's folder goes into your report, not their file.
2. New ids: put them in your folder's `ids-more.js` with `RPG.k24IdsMore('places', ['newid'])` and add that file first in your `files.js`.
   Never edit `ids.js`; KI folds `ids-more.js` into it at merge.
3. No k24 file changes an existing `RPG.*` function when it loads. Logic files only add `RPG.k24*` names
   (ui files add to `window.K24UI`). The contract test fails on anything else. The only swap is in `play-hooks.js` (sec 6).
4. Numbers that two lines share (damage, rune uses, cooldowns, catch-up, smithy cost, night hours) are in `tune.js`:
   read `RPG.k24Tune`, never copy a number. Ask KI to change one. Numbers only one line uses stay in that line's data.
5. Code rules: split by job (pure logic / data / one ui file per screen / fx / css by part). Code files under ~40 KB,
   hard cap 80 KB (data files exempt, but split per chapter). No inline script or style in html. Light mode only,
   390 and 320 wide. Fully offline: no fetch, no outside request (cast `bonds.json` is copied into `story/bonds.js`).
6. Every new file gets listed for the sw.js precache: KI runs `node tools/sw-files.js` last, at ship time.
7. Commit WIP on your branch after each finished part (`crew/OfflineAppsBuilder/k24-<line>`, off this branch).
   Push your branch; only KI merges. Keep sims lean: `--jobs 2`, 200 codes, one suite at a time.
8. Your stub's exported names and shapes are frozen. You may ADD names and fields. Renaming or removing one needs a
   CONTRACT.md change by KI.

## 3. How play.html loads

Plain `<script defer>` tags, in this order. No modules, no bundler, no inline script.

1. Shared engine, read-only: `../rpg/engine/{core,chance,stats,combo,battle,effects,parts,forms,knots,steps,route,dungeon,gear,story,save,words,words-knots,town,moves,party,cheer}.js` (same list as `engine/rpg.js` PARTS).
2. `../rpg/art/kit.js` (back-view bodies; K6 may add other shared `games/rpg/art` or `games/rpg/ui` files read-only).
3. `../rpg/k24/` `k24.js`, `ids.js`, `tune.js`, then `data/` (K5), `story/` (K3), `world/` (K4), `engine/` (K1), `army/` (K2), `ui/` (K6), each folder in its `files.js` order.
4. `play-hooks.js` last: the page swap (sec 6), then opens the first screen.

CSS: `../../css/common.css`, then `../rpg/k24/css/k24.css` and the other k24 sheets in `files.js` CSS order.
Node: `require('games/rpg/k24/index.js')` loads the shared engine plus every k24 file in the same order and returns `RPG`;
the scenario def is `RPG.k24D`. Data files fill it with `RPG.k24Add(table, { id: entry })` (throws on a duplicate or an
id that `ids.js` does not list).

## 4. Data shapes (`RPG.k24D`)

`D.rules = { rows: true, unite: true, runes: 'k24', combos: false, knots: false, steps: false, duelBluffs }`. Save key `og.pipknights24.v1`.

| Table (owner) | Shape |
|---|---|
| `heroes[id]` (K5) | `{ hp, atk, def, aim, dodge, will, spd, reach: 'S'\|'M'\|'L', shield: bool, accs: 1\|2, rune: fixedRuneId\|null, grow: { hp, atk, def, spd }, row: 'front'\|'back' }` |
| `weapons[heroId]` (K5) | `{ name, reach, lv: [{ atk, mats: { matId: n } }] }`; index = Smithy level, 0 = base. One fixed weapon per hero (15.13) |
| `people[id]` (K3) | `{ name, rune, side: 'foe'\|'ally'\|'npc' }` |
| `seats[seatId]` (K3) | `{ no, chapter, room, squad, join: { flag\|seats\|item\|duel\|job\|hero\|night }, rune, main, hint: [vague, board, stop], late: { chapter, board, stop, job }\|null }` |
| `bonds[uniteId]` (K3, from cast `bonds.json`) | `{ heroes: [ids], room, flag, night: bool, scene }`; lit = `st.flags['bond_' + id]` |
| `unites[id]` (K5) | `{ heroes, rows: { hero: 'front'\|'back'\|'any' }, reach, mult, cd: rounds\|'once', effect, down: null\|'skip'\|'open'\|'once'\|{ cast: hero } }` |
| `duels[id]` (K3) | `{ grit, script: [move], tells: { cut, guard, lunge }, bluff: { from, tic }\|null, rounds, win: 'grit'\|'points'\|'guard' }` |
| `chapters[chN]` (K3) | `{ title, lv: [lo, hi], start: sceneId, boards: [boardIds], end: flag }`; `scenes[id] = { bg, title, actors, lines: [{ who, text, pose }], gives: { flags, seats, items, take, gold, then }, steps }`. Settled at the join: `lines` + `gives` are the source; `story.js` builds `steps` from them once (read-only, for screens that want the step shape) |
| `boards[id]` (K4) | engine `route.js` board + `{ style: 'A'\|'B'\|'C', place, chapter, stops, edges, looks: [[flag, scenery]] }`; stops / edges may carry `when`, `gone`, `night: true`, `need: { hero, hint }` |
| `dungeons[id]` (K4) | `{ name, chapter, boss, bg, map }`: a room graph (`world/dg-rooms.js` shape, RPG-RULES 4), rules in `world/dgmap.js` |
| `groups[place_gN]` (K4 places, K5 stats via `foes`) | `{ foes: [{ id, row: 'front'\|'back' }], boss? }` |
| `night[id]`, `gone[id]` (K4) | `{ board, stop, seat, rumour }`; `{ place, after: flag, to: placeId, rumour }` (15.9, 15.11) |
| `foes[id]` (K5, bosses too) | `{ lv, hp, atk, def, aim, dodge, will, spd, row, reach, el: { el: mult }, gold, exp, drop: [ids], moves: [{ name, power, target, reach? }], rune: claspRule\|null }` |
| `bosses[id]` (K5) | `{ foe, group, chapter, lvAt, target: [winLo, winHi] }` |
| `runes[id]` (K5) | spell: `{ kind: 'spell', el, fixed: heroId\|null, price, levels: [4 x { name, target: foe1\|foeRow\|foeAll\|ally1\|allyRow\|allyAll, power?, heal?, status? }] }`; attach: `{ kind: 'attach', on: 'weapon'\|'body', pct, effect, text: '25% to counter', price }` |
| `items / armor / accs / mats` (K5) | `{ heal\|cure\|raise, price, target, battle }` / `{ slot: head\|body\|shield, def, mods, price, who }` / `{ mods, pct, price }` / `{ price, from: [foe or zone ids] }` |
| `army.roles / powers / battles` (K2) | as battles-v2/REPORT.md "Engine plan": roles `{ role, troops }`, powers `{ pair, effect: { type: flat\|mult\|shred\|half\|heal\|area, ... }, colour, word }`, battles `{ chapter, cols, rows, map, start, foes, turns, goal, hints }` |

Save state (`st`, plain JSON): `heroes[id] = { lv, exp, hp, wlv, gear: { slot: id }, runes: { head, rhand, lhand, weapon } }`,
`party`, `formation: { front: [3], back: [2] }`, `split: [[ids]...]`, `seats: { id: true }`, `flags`, `bag`, `gold`, `smithTier`,
`army`, `armyPrep`, `duelBook: { duelId: { line: move } }`.
`bag` is one table `{ id: count }` for items, armor, accessories, materials and loose runes (ids never clash). Join adds:
`seen: { sceneId: true }`, `jobs: { jobId: 'done' }`, `world` (K4 `k24World`), `dg: { dungeonId: { at, seen, won, chest, keys, levers, boss } }` (old `{ won, chest, boss }` saves move over in `RPG.k24DgState`), `ch` (from flags, `K24UI.flow.sync`).

## 5. Frozen API (all on `RPG`, pure, node-testable)

| Line | Names |
|---|---|
| K1 | `k24Damage(att, def, opts)`, `k24Reach(reach, fromRow, targetRow, foeFrontAlive)`, `k24Rows`, `k24StepUp`, `k24RuneSlots(D, st, hero)`, `k24Attach(D, st, hero, slot, runeId)`, `k24RuneUses(lv)`, `k24SpellOpen(lv)`, `k24UniteState(D, st, b, id, byHero)`, `k24UniteCd(mult)`, `k24UniteCast(D, st, b, id, target, ev)`, `k24DuelStart(D, st, id, opts)`, `k24DuelTell(D, s)`, `k24DuelRound(D, s, move)`, `k24DuelGrit(lv)`, `k24Party(st)`, `k24SetParty(D, st, front, back)`, `k24Split(D, st, groups)`, `k24Rejoin(st)`, `k24CatchUp(st, hero)`, `k24SmithCost(D, st, hero)`, `k24SmithUp(D, st, hero)`, `k24GearSlots(D, hero)`, `k24Equip(D, st, hero, slot, id)`, `k24HeroStats(D, st, hero)`, `k24StartFight(D, st, groupId, opts)`, `k24PlayRound(D, st, b, orders)` |
| K2 | `k24ArmyStart(D, st, battleId, prep)`, `k24ArmySquadInfo(D, st, members)`, `k24ArmyNearPowers(D, st, prep)`, `k24ArmyReach(D, A, sq)`, `k24ArmyTargets(D, A, sq)`, `k24ArmyPreview(D, A, sq, tgt)`, `k24ArmyMove(D, A, sq, col, row)`, `k24ArmyAttack(D, A, sq, tgt)`, `k24ArmyCast(D, A, sq, power, tgt)`, `k24ArmyFoePhase(D, A)`, `k24ArmyPlan(D, A)`, `k24ArmyEnd(D, st)`; ui: `K24UI.screens.army`, `K24UI.screens.armyPrep` |
| K3 | `k24CanJoin(D, st, seat) -> { ok, why }`, `k24SeatHint(D, st, seat, layer)`, `k24SeatCount(st)`, `k24BondsLit(D, st)`; `k24SeatWhere(D, st, seat)` is THE seat rule (state, board, stop, hint) |
| K4 | `k24IsNight(date)`, `k24StopShown(D, st, board, stop, date)`, `k24PlaceGone(D, st, place)`, `k24BackVisits(D, st)`; `k24SeatStopsNow(D, st, seat, date)` is the board lookup (renamed at the join from K4's clashing `k24SeatWhere`) |
| K5 | data only (tables above) |
| K6 | `K24UI.open(name, host, args)`; `K24UI.screens.<name> = { open(host, args), close() }` for castle, rooms, smithy, runehall, seatboard, muster, fight5, duel, board, menus |
| KI | `k24Add(table, entries)`, `k24IdsMore(list, ids)`, `k24Ids`, `k24Tune`, `k24D`; ui `K24UI.flow` (stop, back, sceneNext, join, sync), `K24UI.screens.dungeon`, `K24UI.screens.choice`; story table `armyScenes[battle] = { win }` |

Orders for `k24PlayRound`: `[{ hero, act: { type: 'attack'|'rune'|'item'|'defend'|'shift'|'run'|'unite', rune, spellLv, item, unite, target, withHero } }]`.
Returns an event list like `engine/battle.js` (`{ t: 'hit'|'spell'|'heal'|'unite'|'stepup'|'shift'|..., ... }`). The fight
object `b` is plain JSON: `{ group, boss, round, no, foes: [{ uid, id, hp, max, row, st, down }], hs, over, log, rows: { heroes }, unite: { cd } }`.

### k24Damage (shape frozen; numbers in tune.js, KI tunes)

```
RPG.k24Damage(att, def, opts) -> { dmg, steps: [[label, value]] }
att  = { atk, lv, weaponAtk, weaponLv, reach: 'S'|'M'|'L', row, el, pct }
def  = { def, row: 'front'|'back', guard, open, weak: { el: mult } }
opts = { kind: 'hit'|'spell'|'unite', power, spellLv, mult, crit, atkSum }
hit:   (atk + weaponAtk * 8% * weaponLv) - floor(def / 2)      crit: (atk - floor(def / 4)) * 1.6
spell: power * (1 + 10% * (lv - 1))                             never misses, never crits
unite: atkSum * mult - floor(def / 2)                           never crits (UNITE.md: (24+18) x1.6 - 4 = 63)
then:  x mult (hit) · Short on back row x0.5 · +pct% · x weak[el] · guard x0.5 · open x1.25 · min 1 (0 only if weak[el] = 0)
```
Miss and crit are rolled by the caller (`RPG.hitPct`, `RPG.critPct`, seeded `RPG.roundRng`); reach by `k24Reach` first.

## 6. Can a page swap in its own round logic without editing games/rpg/engine/battle.js? Yes.

Checked 2027-01-01 against main 2b230e58:

- `RPG.startFight` and `RPG.playRound` are plain properties of the global `RPG` (`engine/battle.js:18`, `:380`).
- The shared screen looks them up at call time: `games/rpg/ui/fight.js:11` `RPG.startFight(...)`, `:204` `RPG.playRound(...)`.
  Nothing caches them. So a page can reassign them after the engine loads.
- The round's inner steps (`heroAct`, `foeAct`, `comboAct`, `endRound`) are private closures in battle.js. They cannot be
  patched one by one. So k24 owns its WHOLE round loop: `RPG.k24PlayRound` (K1, `k24/engine/battle.js`). It may call
  the public helpers: `RPG.roundRng`, `hitPct`, `critPct`, `landPct`, `elemMult`, `liveFoes`, `liveHeroes`, `foeByUid`,
  `fightRewards`, `finishFight`, `addExp`, `copy`.
- **The hook:** `games/pipknights24/play-hooks.js` (page only, loaded last):
  `RPG.k24Base = { startFight, playRound }; RPG.startFight = RPG.k24StartFight; RPG.playRound = RPG.k24PlayRound;`
  Star Crew and Ribbon never load it, and node sims require `engine/rpg.js` without it, so their 6 sims cannot move.
- Do NOT override `RPG.hitDamage` / `rollHit` (chance.js): battle.js and other screens read them too. Use `k24Damage`.
- Plan for K6: build `ui/fight5.js` on battle-ui-v2 that calls `RPG.k24*` directly. The swap is only a safety net in case
  a shared screen (dungeon, route) starts a fight through `RPG.startFight`.

## 7. Scope of the overnight preview

- **ch1-3 deep:** full story, ch2 duel (both bluff modes behind `D.rules.duelBluffs`), ch3 army battle (one map, 2-3
  powers), castle with 4 rooms (Smithy, Rune Hall, Inn, Round Oak), 1 night stop, 1 fallen-town move.
- **ch4-9 main path:** each chapter gets one route board, one dungeon and one boss, with short story beats. Main seats only, about 12 of 24.
- **Void D:** one short board plus the Corve fight.
- **Balance:** lean human-like bot, `--jobs 2`, 200 codes. ch1-3 bosses at 60-80% at the expected level; ch4-9 one smoke run each.
- Everything else goes in the final REPORT.md as "not in preview".

## 8. Screens (K6): battle-ui-v2 replaces v1

Build the fight screen on `rpg3-knights/battle-ui-v2/` (REPORT.md + src/), not battle-ui v1:
layout A; bodies from `games/rpg/art/kit.js` back views (themed with `RPGArt.theme`) plus slim hero strips; foe rows
overlap (back ~20% below the line, front ~30% above it; `FAR = 0.2`, `NEAR = 0.3`); back-row foe name + HP on top;
the rule everywhere: **a row's name + HP sits on the side nobody covers** (front-row hero strips above the bodies,
back-row strips below). Tap boxes follow the same rule. Split `fight5.js` (layout + DOM) from `fight5-art.js` (drawing).

## 9. Tests

```
node --test tests/logic-k24-*.test.js
```
Each line runs its own file plus `logic-k24-contract.test.js` before every push. Lane: GAME (gate-pick says
`games: pipknights24 rpg`). Note R0 a2: gate-pick reads any `games/rpg/` path as game "rpg"; that is right here because
k24 touches no shared engine file. Any edit under `games/rpg/{engine,ui,css,art}` is a FULL gate, night only.

## 10. Known open points

- Settled at the join (2027-01-01): one id set (cast names: `gloamwell`, `banwick`, `hask`, `harl`, `du_banwick`, `du_hask`,
  `n_gloamcrypt`; every `ids-more.js` folded into `ids.js`); boss ids keep `hask` for Warden Hask (boss and person share it).
- Weapon ATK has one knob: K5's `weapons[h].lv[n].atk` (whole ATK at level n). `tune.weaponLvPct` is 0.
- Duel bluffs: the engine reads K3's `bluff.at` (exchange numbers) and pose-only tells itself.
- `play.html` and every k24 file are in the sw.js precache list (`node tools/sw-files.js` re-run at ship time after the version bump).
