# Scenario kit: how to build an RPG scenario with several helpers at once

A scenario (like Pip Star Crew, `scenario/star/`) is **data + art + one small join file**. The engine
(`engine/`), the screens (`ui/`), the art kit (`art/kit.js`) and the styles (`css/`) never name a hero, foe,
place, item or combo. So helpers can each own one job's files and never edit the same file.

Check your work any time: `node tools/rpg-check.js star` (or your scenario's folder name). It fails on a missing
or unknown id, a bad reference, a broken map rule, or a chest or door that cannot be reached.

## 1. Who owns which file

| Job | Owns (only these) | Never edits |
|---|---|---|
| Ids (the lead) | `ids.js` | anything else |
| Heroes | `heroes.js` | other data |
| Skills (techs, combos, status, EXP numbers) | `skills.js` | other data |
| Items and gear | `items.js` | other data |
| Foes | `foes.js` | bosses |
| Bosses | `bosses/<boss>.js`, one file a boss | foes.js |
| Route maps | `maps/<chapter>.js`, one file a chapter | dungeons, scenes |
| Dungeons | `dungeons/<dungeon>.js`, one file a dungeon | maps |
| Towns | `towns/<town>.js`, one file a town (walkable rooms with people) | maps, jobs |
| People | `people.js` (names and tag colours of town and scene people) | towns |
| Story text | `scenes/<chapter>.js`, one file a chapter; `text.js` | art |
| Jobs and shops | `jobs.js` | maps |
| Story art | `art/heroes.js` (back views, walking views + faces), `art/places.js` (icons, backgrounds, tile colours, element colours), `art/people.js` (town sprites + faces, town tiles) | data |
| Foe art | `art/foes.js` | data |
| Boss art | `art/bosses/<boss>.js`, one file a boss | data |
| Join (the lead) | `star.js`, `index.js` (the node file list), the page `games/<id>/index.html`, `sw.js` precache lines | data |

New chapter: a new `maps/chN.js`, `dungeons/<name>.js`, `scenes/chN.js`, `bosses/<boss>.js`, `art/bosses/<boss>.js`,
and a `towns/<town>.js` when the chapter has a new town. Pip Star Crew keeps each later chapter's one-table files in
a `chN/` folder (`ch2/heroes.js`, `ch2/foes.js`, ...; `art/ch2/`), listed in `chN/files.js`; their ids go in `ids.js`
after a `/* chN */` mark. The lead adds each new file to `index.js` FILES, the page's script tags (same order) and `sw.js`.

## 2. Ids

- Every id lives in **`ids.js` first**. Add it there, then define it in your file. A helper who needs an id
  from another job (a map names a foe group) asks the lead to add it, and uses only ids that are in `ids.js`.
- Ids are lower case letters, digits and `_` (`g_crab2`, `pumpgolem`). Unique inside their table.
  Two files defining the same id is an error ("foes 'x' is already in foes.js").
- Ids are never shown to players; `name` is.
- The tables: `heroes techs combos status foes groups bosses items gear maps dungeons scenes jobs shops towns people`.
  Single values (one file sets each): `start` (heroes.js), `exp`, `rules` (skills.js: `enPerWin`, `combos: true` turns combos on), `text` (text.js).
- Status ids the engine knows: `daze`, `burn`, `frozen` (their names and numbers come from `skills.js`). Any other status works from its data: `last: true` (Chill) makes a hero act last in the strip for `rounds` rounds.

## 3. File format

Every data file is one IIFE that pushes `{ file, <table>: { id: {...} } }`:

```js
(function (root) {
  'use strict';
  var T = { file: 'foes.js', foes: { /* id: {...} */ }, groups: { /* id: {...} */ } };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
```

Art files add to `root.RPGStarArt = { hero, face, foe, place, placeFill, bg, tiles, tileSets, npc, elColors }` and build with
`root.RPGArt` (`art/kit.js`: `sh`, `circ`, `rect`, `tube`, `line`, `wrap`, `backBody`, `backHead`, `frontBody`, `frontHead`,
`sideBody`, `sideHead`, `faceLeft`, `face`, `badge`). Walking: `walk[heroId](dir)` (dir `up` = the back view, `down` front, `left` / `right`
side views, same viewBox as the back view); a hero with no walk art walks with the back view. Route maps: `mapBg[look](W, H, y)` and
`mapDeco[kind]()` (a prop drawn round 0,0, about 30 px).
Every art function returns an SVG string. Light mode only. No outside images.

### Shapes, by table

| Table | Shape |
|---|---|
| heroes | `{ name, role, color, base: {hp, atk, def, aim, dodge, will, en}, grow: {...per level}, learn: [[lv, techId]], gear: {weapon, armor, charm}, join (level a later hero joins at), guest (true: fixed gear, no EXP, no combo) }` |
| start | `{ chapter, map, party: [heroId], level, gold, items: {itemId: n}, scene }` |
| techs | `{ name, kind: 'tech'|'skill', el, cost (EN) or uses (per rest), power | heal | en (EN back) | raise (% HP: a fallen hero gets up) | buff ('half', 'cover': the user takes the hits meant for that hero, 'cut' + cut: N% less damage, 'quick': one slot sooner next round, even past a pin) + rounds | cure (true: every status, or a list), debuff: { atk: -20 } + rounds (atk / def / hp in %, aim / dodge / will in points), leave (chance %: a plain foe falls asleep and leaves, never a boss or elite), unshell (rounds a part's shell is off), field ('door': out of fights, back to the dungeon door), hits, mult, status + base (land %), sure, target: 'foe'|'foes' (every foe)|'hero'|'heroes' (every hero), base (tier: the tech it counts as), text, info (Gear card line, else text), look, hit (a set hit % for a skill's hits, e.g. 70) }` |
| combos | `{ name, parts: [techId], first (optional: the part that must lead), mult, effect: 'freeze', rounds, area: 'all' (every foe and part), pierce, status + base, debuff + rounds, text }` (only with `rules.combos`) |
| status | `{ name, rounds, pct, last, text }` |
| foes | `{ name, lv, hp, atk, def, aim, dodge, will, el: {frost: 1.5}, fast (pin after N heroes), gold, exp (else from lv), drop: [ids], elite, moves: [{ name, power, target: front|lowest|last|all, status, base, wait, look }] }`; boss parts add `part, core, boss, hard (Hit x while not frozen), breakBy: 'tech' (Hits do nothing; techs and combos hurt it), counter: { power, name } (hits back at a hero whose Hit struck it), helper` |
| groups | `{ foes: [foeId], boss: bossId }` |
| bosses | `{ name, lv, big: { name, at, every, warn, pct, pierce, status, base, needs: partFoeId or [ids] (any one broken stops it), hint }, spawn: { part, below (%), foe, max, text (the log line), hint (a tip shown while helpers can come) }, ground: { part, below (%), parts: [ids], text } (at or under below% the parts fall off), dive: { part, below (%), rounds, text } (no part can be picked and none acts for that many rounds, from the next one), phases: [{ below (% of the core), big (rounds after the phase starts to the big move) or a new name, every, status (+ base: on every hero once; alone: the big move's status), text }], teach: comboId }` |
| items | `{ name, heal, en, cure, raise (true: 1 HP, or a %), book (a combo id: getting it fills the Combo Book), price, use (usable in fights), key, junk (only good for selling: no use, not key, no job need), text }` |
| gear | `{ name, slot: weapon|armor|charm, grade: c|r|e|l (data only, never shown), who: [heroId], hp, atk, def, aim, dodge, will, en, tech, price }`; icon: `art.gearIcon(id, slot)` |
| maps | `{ name, leg, start, boss, main: [sceneId], chapter, from (the map before: the next chapter), open (scene on arrival), bg (fight stage: 'fight' + Bg art), end: { title, text }, scenery: { look (mapBg key), deco: [[kind, x, row]] } (placed by hand clear of places and paths), places: { id: { row, x (0..1), kind, name, group, scene, shop, town, chest: {items, gold}, flag, item, job, text, none, dungeon } }, links: [[a, b]] }`; kind `town` with `town` = a walkable town; kind `event` with `scene` |
| dungeons | `{ name, bg (fight stage), rooms: [{ name, start, exit, tiles: [strings], doors: [{at, to, toAt}], foes: [{id, group, route: [[x, y]], sight}], chests: {id: {at, items, gold}}, sw: {at, text}, pad, camp, boss: {at, group, scene, after} }] }` |
| scenes | `{ bg, main, title, actors: { heroId or personId: { at, enter, from, to } }, lines: [{ who (heroId, personId or 'say'), pose, text }], gives: { book, flags, items, gold, join: [hero], guest: [hero], leave: [hero] }, choice: [{ label, note, cost: { hp: pct }, gives: { items, gold, flags, exp, book }, say }] }` |
| jobs | `{ name, client, text, need: { flag } | { flags: [..] } | { won: placeId } | { asks: [{ q, opts: [3], right }] } | { items: [ids] or { id: n } }, reward: { gold, exp, items, book }, scene (played after the turn-in), thanks, wait, after, wrong }` |
| shops | `{ name, stock: [ids] }` |
| towns | `{ name, look (tile set key), rooms: [{ name, look (the room's own tile set, e.g. 'inside'), start, exit, tiles, doors, npcs: { id: { at, who (personId), lines: [text], does: shop|rest|jobs, shop, job } } }] }` |
| people | `{ name, color }` |

Tiles: `#` wall, `.` floor, `D` door, `E` exit, `G` gate (opens with the room's switch), `X` cracked wall.
Any other letter is solid; towns draw `H` (house, a roof on its top row), `w` (well), `s` (shelf), `b` (bed), `c` (table), `p` (pipes),
`f` (fence). A `D` under an `H` is a house door; a `D` on the room's edge is a gate with an arrow out.

## 3b. Towns, people, events, the fight log (ch1 v2)

**Walkable towns.** A map place `{ kind: 'town', town: 'ember' }` opens the town's first room (the only one with the `E` exit);
more rooms join it by doors, both ways, arriving next to the door back (a house you walk into, a gate to another side of town).
Each room is a walkable room (the dungeon view,
with `ui.art.tileSets[town.look]`). People stand on solid tiles; walk up and press A (or tap them) to talk. The
talk panel shows the person's face (`art.face[id]`), name tag (`people[id].color`) and one line at a time.
After the last line: `does: 'shop'` opens the shop, `'rest'` rests the party, `'jobs'` opens the Job Board list;
`job: id` makes the person the job's client (talk = take it; talk again = `wait` line; when met = turn in;
after = `after` line). The green `E` tile goes back to the route map. Teach the basics with plain `lines`.
Art: `art.npc[personId]()` (front view, viewBox `0 0 40 48`), `art.face[personId](pose)` (viewBox `0 0 96 120`).

**Riddle jobs.** `need: { asks: [{ q, opts: [a, b, c], right }] }`. The client asks in order; a wrong pick says
`wrong` and starts over (no cost). All right = the job pays at once. Put every answer in some town talk.

**Route-map events.** `{ kind: 'event', scene }`: a layered scene (background, faces slide in, bubbles pop).
No dead-end costs: every event gives something set by hand (`gives`) or ends with a fixed `choice`.
A choice with a `cost` must give something; one choice must cost nothing. A free choice that gives nothing
("walk round") leaves the event to play again; any other choice plays it once. `gives.flags` can meet a job
(`need: { flag }`); the map shows a job pin on a place with `job` while that job is taken.
`trap` places are gone (the check refuses them).

**The fight log and looks.** The log line for every fight event comes from `RPG.logLine` (engine/words.js), e.g.
`Sand Crab A uses Pinch on Kip: 12 damage.` (two foes of one kind get A / B). It stays under the fight (last 3
lines; tap for the whole fight). HP bars drain to each event's `hp` and change colour by % left (green > 50,
yellow > 25, orange > 10, red). Animations by `RPG.actLook`: Hits slash, multi-hit skills shoot, one-hit skills
bonk, techs cast + orb + burst, heals spark, Ward-like buffs ring, combos burst, a boss big move bands the stage.
A tech or foe move may set `look` (`slash bite shot bonk beam burst heal shield combo`). Element colours come
from `art.elColors` (`{ frost: '#4fe3ec' }`). Anything hit shakes; a crit shakes more; a miss shows "Miss".

**The Gear page** has three tabs a hero: Gear (stats, slots, bag), Skills (Hit, Guard and the `kind: 'skill'` moves) and Techs
(the EN techs); tapping a move shows `RPG.techInfo`: cost or uses,
target, power / heal / effect, element, status chance, can it miss, and the combo it is part of (hidden until found).

## 3d. Chapter 3 additions (integrate-ch3)

- **Combos are a scenario switch**: `rules.combos: true` (Pip Star Crew). Off by default: no combo joins, no Combo Book,
  no combo hints or cards.
- **learnAdd**: a later chapter adds techs to an older hero with `learnAdd: { heroId: [[lv, techId]] }` in its `chN/` file;
  star.js merges them, learned from chapter N on (`[lv, tech, N]`), so old chapters play the same.
- **Boss parts** live in `engine/parts.js` (one system: shells, counters, ground, dive, phases, big move, spawn); shared
  fight effects (statuses, debuffs, cut and quick buffs, field techs) in `engine/effects.js`.
- **Boss hints**: put a person at the boss dungeon's way in (room 0 `npcs`, on a floor tile next to the start) who says
  how the boss works, and one town person with a one-line tip (Old Gus at the Pump Works, Wade at the Wreck).
- **Shops** preview gear on each hero (`RPG.gearPreview`, `RPG.gearNotes`; Buy + equip: `RPG.buyEquip`).
- **Fights** open with a short intro (stage, foes, heroes rise, then menus; a tap skips it), a met foe in a room plays an
  encounter flash first, and the win screen plays in (drops, gold, EXP bars, level-up gains). Reduced motion: all at once.

## 3e. Chapter 4 additions (integrate-ch4)

- **Targets**: a tech, skill or combo with `target: 'machines'` hits every foe with `machine: true` (none: "finds no
  machine to hit"). A skill with `power` and no `hits` / `mult` does tech-style damage (Overload); with `hits` it hits
  like a skill and its `power` only counts in combos (Cannon).
- **Skill fields**: `peek: true` (Scan: HP, weak spots, next move, attack elements; the foe's HP shows from then on; `peekWords` sets its card's Effect line), `powerdown: true`
  (every machine that is not a boss part or an elite leaves and pays its EXP), `buff: 'def'` + `pct` (Shield Wall). A
  skill with neither `cost` nor `uses` is free with no limit.
- **Statuses**: `noTech: true` (Hush): no techs for `rounds` rounds (skills, Hit and items work; a hushed tech joins no
  combo; the Tech button reads Hushed). Any `cure: true` clears it.
- **Combo effects**: `effect: 'haven'` + `heal` + `rounds` (heal every hero, then half damage and no status this round
  and the next `rounds`), `effect: 'sleep'` (every foe but a boss part or an elite leaves), `target: 'foes'` /
  `'machines'`, `breaks: 'shield'`.
- **Boss sheet**: `shield: { part, guards, cut, breakBy, text, broke }` (the guarded part takes `cut` x damage while
  the shield part stands; a combo or fight item listed in `breakBy` drops it at once), `regrow: { once, of, below,
  parts, text }`, `survive: { rounds, noLose, after, text }` (a hold-out: won after `rounds`; heroes never below 1 HP;
  `after` plays once; `{n}` in text = rounds left). A foe with `untouchable` takes no damage and stands in the middle.
- **Items**: `breaks: 'shield'` + `use` = a fight key item (kept; shown only while a shield it breaks is up).
- **People**: `when: { flag }` (only there once the flag is set), `gives: { book, items, gold, flags }` (once, the
  first talk); jobs: `opens: { flag }` (on the Job Board only once the flag is set).
- **Field tech** `field: 'light'` (Lamp): on the route map, once a map; every white circle shows what it holds.

## 3f. Chapter 5 additions (integrate-ch5)

- **Away**: a scene's `gives.away: [heroId]` takes a hero out of the party with gear and level kept (`heroes[h].away`);
  a later `gives.join` brings them back. A combo whose part only an away hero knows shows "Locked: X is away." in the
  Combo Book (`RPG.comboAway`).
- **Weak point**: a part with `opens: [partIds]` cannot be picked (or hit by a sweep) until any listed part breaks
  ("Sealed"), then takes x2 from everything ("Weak x2"; `RPG.dmgFactor`).
- **Combos**: `effect: 'renew'` = every hero healed (`heal: 'full'` or a heal power), EN +`en`, DEF +`def`% for
  `rounds`. Gear `combo: N` adds N% to the combo damage of the heroes who wear it.
- **Route links**: a third entry `{ need: itemId }` opens the link only while the party holds that item.
- **Dungeons**: `walls: [{ at, needTech, text, hint }]` on an 'X' tile: only a hero who knows `needTech` breaks it (pays
  its EN), else A shows `hint`. A chest's `learn: { hero: techId }` teaches a tech (`heroes[h].extra`, a loot note).
- **Field techs**: `field: 'scout'` (Survey) lights the room's hidden spots (X walls, secret chests) once a visit;
  `field: 'ice'` is used by A at a wall, not a button. A field tech with power / hits / heal stays in the fight menu.
- **Items**: a reviving item uses `raise: pct`.

## 3g. Chapter 6 additions (integrate-ch6)

- **Forms**: a boss sheet's `forms: [sheetIds]` are fought in a row in one fight (no rest; HP, EN, statuses kept; no Run).
  When a form's core falls, `b.over` is `'form'`; the ui plays the next sheet's `between` scene (once) and calls
  `RPG.nextForm`. A later sheet's `join: heroId` brings that hero in (a hero back from away starts at
  `heroes.X.back` or party average - 1), and `en: N` gives every hero up N EN. Only the last form should pay EXP.
- **Regrow**: `foes.X.regrow: 'allInRound'` (or `groups.X.regrow`) = those foes come back at full HP at the round's end
  unless every one of them is down then.
- **Shield** with no `part`: held by every part with `shield: true`, guards the core; `breakBy` may be one id. A combo
  with `effect: 'unshield'` drops it. Combos may set `power` (instead of the parts' sum) and `all: true` (every foe).
- **Calm**: a sheet with `calm: true` is won by calming: the log says "goes quiet", the win says "Quiet at last."
- `plainMult` = `hitMult`. Skills: `buff: 'cover', all: true` covers every ally. Gear `guard: statusId` blocks it.
- **Switches**: `sw: { at, flag, text }` sets a flag; `sw: [{ at, order, text }]` + `wrong` + `swScene` = press in
  order, a wrong press resets, the last one plays the scene. Rooms may have `floor: N` (shown in the title).
- **Scenes**: `gives.learn: { hero: [techIds] }`. Maps: `ending: [sceneIds]` play one by one after the last boss's
  `after` scene; `end.credits: [lines]` roll on the end screen.

## 3h. Knots, Steps, cheers and town moves (Pip Ember & Ribbon, engine 4a)

Each is a scenario switch: Star Crew sets none of these and plays exactly as before (same sims, same art).

- **Knots** (`rules.knots: true`, `rules.undone: { rounds, mult }`; `engine/knots.js`): foes and parts `knots: N`,
  `weak: [kinds]`; kinds are a move's `arm` (weapons and hitting skills: `sword fan shield drum`) or `el`. A plain Hit
  uses the worn weapon's `arm`. A landed hit with a weak kind cuts 1 Knot (each hit of a multi-hit move); resist
  (`el`) is not weak. At 0: Undone (loses its next action, x`mult` this round and the next, then the Knots grow back).
  Weak kinds show `?` until a hit of that kind lands on that foe id (`st.weak`). Foe moves: `knot`, `knotAll`,
  `heal` (% max HP, self), `shade` (Surge bar pips), `mirror: true`. Boss sheets: phase `knot`, `calmCut`, `quiet:
  { techs, cut, text }`, `linked: { knot, text }`, `lastStand: { name, warn, pct, text }`, `mirror: heroId`, `feed:
  { atk }`, `noCheer`. An Undone core (or boss part, with no core) cancels that round's big move and spawn.
- **Steps** (`rules.steps: true`, `rules.step: { start, gain, max, spend, power }`; `engine/steps.js`): an order's
  `act.steps = n` (1..spend): +1 hit a Step on a Hit or a hitting skill, x`power[n-1]` on a tech with power or heal.
  `act.surge = n`: a hero with `surge: { hpPct, bar, rounds, mult, cut }` pays HP instead; at `bar` Surges he is
  Shaded (x`mult`, weak hits cut `cut`, hits the foe with the most HP, no heals). Techs: `calm: true` (ends Shaded
  on the target), `calm: 'self'`, skills `pass: true` (give all Steps to the target hero). The ui: `ui/fight-steps.js`.
- **Cheers** (`engine/cheer.js`): a hero with `guest, cheer, act: { name, power | heal, el?, arm?, target, text }`
  rides along outside the party (`st.cheer`), acts at the end of the strip, shares the extra slot with guests,
  and goes home at an inn rest (`RPG.innRest`), when a guest joins, or sits out a `noCheer` boss.
- **Town moves** (`rules.moves: { read, challenge, charm, show }` = owner hero ids; `engine/moves.js`, `ui/moves.js`):
  an npc's `moves: { read: { rank, text, gives }, challenge: { rank, group, ... }, charm: { rank, cheer, ... },
  show: { rank, leave, ... } }`; `heroes.X.moves[move]` = `[[lv, rank]]`; scene `gives.rank: { read: 1 }`. Pays once
  per person (`who`, else the npc key). `tools/rpg-check.js` checks every move resolves and that no job needs
  something only a move gives.
- **Chapter start party**: `maps.X.party: { only: [heroIds], lv }` (new game and `RPG.nextChapter`).
- **Mid bosses**: only the dungeon on the map's `boss` place (or a boss room with `boss.end: true`) ends the chapter.
  Any other dungeon boss plays its `after` scene and the party goes back to the route map. A route place may set
  `after: sceneId` (played once after its fight's first win). The page's `onChapterEnd` hook runs after the end
  scenes' gives, as the end screen opens.
- **Art hooks**: `RPGArt.theme({ ink, sw, ex, exInk, exOp, tone, P })` and `RPGPortrait.theme({ ink, ow, shade,
  back, eye: 'almond', soft, blush, mouth })`, portrait poses `curse` and `sleep`, part layer `'x'` (over the face)
  and `p[5]` (the poses a part shows in). Load order: `art/kit.js`, `art/portrait.js`, the scenario's theme file,
  then its art; `ui/cut-player.js` before any art file that registers cut fx. The cut player has no default art
  table (`RPGCut.artRoot`, set by `ui/cuts.js`) and inks with `root.RPGCutInk` when set. Foe drawers get
  `{ frozen, undone }`. `css/rpg2.css` skins a page with `<html class="rpg2">`.

## 3i. Sell all (shops)

- **Sell all is a scenario switch, ON by default**: `rules.enableJunkSellAll`. Missing = on (every new RPG gets it);
  `false` = off (Pip Knights24 sets false: it has its own shop and no Sell tab). Shared code only: `engine/gear.js`
  (`RPG.sellAll`, `RPG.junkTotal`, `RPG.sellJunk`, `RPG.sellAllOn`) and the Sell tab in `ui/town.js`.
- On: the Sell tab shows **Sell all junk +N g** on top (every `junk: true` stack, hidden when none) and **Sell all +N g**
  beside the single sell on each stack of 2+, then a line "Sold n items, +N g.". Key items and items a job that is not
  done still needs (`need.items`) are never sold by Sell all.
- Mark an item `junk: true` only when selling is its only use: no `use`, `heal`, `en`, `raise`, `book`, `fight`, not `key`,
  not in any job `need`. Gear is never junk.

## 3c. Chapters and the party (ch2)

- A chapter ends with its boss place's dungeon boss. The end screen shows the map's `end` words and, when a map
  names this one as `from`, a button to the next chapter (also on the route map). `RPG.nextChapter` moves the save
  to that map's start and plays its `open` scene; gold, items, bag, Combo Book, flags, jobs and levels stay.
- `gives.join` adds a hero at max(`join`, party average - 1); `gives.guest` adds a guest at `join`; `gives.leave`
  takes a hero out (their gear goes to the bag) or sends a guest home.

## 3j. The loot screen (rpg-loot-variety)

Built once in the shared code: `engine/loot-look.js` (pure), `art/loot-art.js`, `ui/loot.js`, `ui/loot-fx.js`,
`css/loot.css`. Each part is a scenario switch in `rules` that is **on when missing**, so a new game gets it; a game
that should not have it sets `false`.

| Switch | On (default) | `false` |
|---|---|---|
| `rules.lootStage` | The strip on top shows where the loot came from: the fight's own stage art (`'fight' + Bg`, the same `bg` the fight used; a chest uses its dungeon or map `bg`), a banner with the place name (sign = road, plaque = dungeon, crown = boss, tag = town job, roll = story find), a chest for the kind of fight (pouch = normal fight or find or duel, crate = a group with an `elite` foe, chest = map or dungeon chest, boss chest = a boss, parcel = a job), the first 2 party heroes from behind (`art.hero`), and up to 5 leftovers from the drops. | The old sky strip with one chest. |
| `rules.lootMoves` | Only news that changes the team moves, one moment at a time, max 3: the boss chest (lid opens), the best gear (common: the icon pops; grade `r`/`e`: an orbit round its row), each level up (a frame on the hero's EXP card, the hero hops). Potions, junk, gold and key items are plain lines that show at once. Effects off or reduced motion: one still frame of each moment. | The old play: rows drop in one by one, gold counts up, a Level up pop. |

Data, all optional:

- Item `left: 'pebble' | 'glass' | 'puff' | 'bolt' | 'petal' | 'flame' | 'feather' | 'icebit'`: the bit it leaves
  on the ground when it drops (`RPGLootArt.bit`). A scenario art file may add or redraw one (`RPGLootArt.bit.x = fn`),
  or redraw a chest (`RPGLootArt.chest.crate = fn`).
- Scenario art `lootMark: 'petal'` (default stars): the shape the moments draw. Colours come from the page's CSS
  variables (`--n`, `--lemon`, `--pink`, `--mint`, `--cream`, `--paper`).
- A `ui.loot(o)` caller may pass `o.src = { kind, bg, title, sub }` (kind: `fight | elite | boss | chest | job |
  find | duel`). A caller with none gets a chest, or a job when `then` goes back to a town place.

Knights24: it loads the shared engine, so `RPG.lootTier`, `RPG.lootMoments` and `RPG.lootLook` are there for its own
win panel (`k24/ui/fight5.js`); it does not use `ui/loot.js`, so neither switch changes it today.

## 4. Rules the check enforces

- Every id in a file is in `ids.js`, and every id in `ids.js` is defined somewhere; nothing defined twice.
- Every reference resolves (groups -> foes, drops -> items or gear, places -> scenes / groups / shops / jobs,
  dungeon chests and bosses, boss parts, combo parts, start).
- Route maps (DESIGN 7.1): every path from start to boss passes the `main` scenes in order; no more than 3 fights
  in a row; a chest and a camp or town on the map; no traps (events instead).
- Towns: every person's `who`, `shop`, `job` resolves; `does` is shop / rest / jobs; no foes; every person and the
  exit can be reached. Events: a costly choice gives something; one choice is free. Riddle answers are valid.
- Dungeons: every chest, door and the boss can be reached (switches pressed, cracked walls open); foes walk on floor.
- Story words (in `tests/logic-rpg-star.test.js`): under 12 words a bubble, kid-safe, no names from the source series.
- Engine, ui, art kit and css name nothing from any scenario (`tests/logic-rpg.test.js`).

## 5. Merging the helpers' work

1. Each helper works on their own branch and touches only their files (section 1).
2. The lead merges them, adds any new file to `index.js`, the page tags and `sw.js`, then runs
   `node tools/rpg-check.js star`, `node --test tests/logic-rpg.test.js tests/logic-rpg-star.test.js`,
   `node tests/logic-rpg-town.test.js` (via `node --test`), `node tools/rpg-star-sim.js 200` and `node tests/e2e-rpg-star.js`.
