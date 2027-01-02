# Pip Games

Pip Games (repo: offline-games) is a small, ad-free game collection that installs as **one** home-screen app and
works fully offline. Plain HTML, CSS and JavaScript: no frameworks, no build
step, no external requests.

**Play it:** <https://kuettai.github.io/offline-games/>. Open it once, then use
your browser's "Add to Home Screen" or "Install app" to keep it offline.

It works offline because one service worker (`sw.js`) caches every app file on the first visit.

How the code is laid out (files by job, sizes, pages as markup, adding a file): [CODE-STRUCTURE.md](CODE-STRUCTURE.md).

## Games

Each game has its own README in its folder: how to play, rules, codes, levels, save keys, files and tests.
The home shows the player's own list, **My games**. **Categories** lists every game in these groups
(`GROUPS` in `js/menu/core.js`); see [My games and Categories](#my-games-and-categories).

| Game | Group | README | In one line |
|---|---|---|---|
| Sudoku | Number grids | [games/sudoku/README.md](games/sudoku/README.md) | Easy, Medium, Hard, Expert, Master, Extreme and Classic hard; notes, undo, mistake highlighting, puzzle codes, daily puzzle, timer, pause, best times. |
| CalcuDoku | Number grids | [games/calcudoku/README.md](games/calcudoku/README.md) | Cages with a target and + − × ÷; 4 × 4 to 7 × 7 with notes, codes, daily, timer and pause. |
| Futoshiki | Number grids | [games/futoshiki/README.md](games/futoshiki/README.md) | < and > signs; 4 × 4 to 7 × 7 with notes, codes, daily, timer and pause. |
| Skyscrapers | Number grids | [games/skyscrapers/README.md](games/skyscrapers/README.md) | Edge clues count the towers you see; 4 × 4 to 7 × 7 with notes, codes, daily, timer and pause. |
| Mine Sweep | Number grids | [games/tiptoe/README.md](games/tiptoe/README.md) | Find the hidden hazards by the numbers; every board is no-guess; square or hex, three levels, codes, daily. |
| Pip Tints | Pictures | [games/piptints/README.md](games/piptints/README.md) | Colour by number: pick a number, tap or drag over its grey spots; pinch zoom and pan, Hint finds a missed spot, saved as you go, a replay when a picture is done. Thirteen pictures of our own (19 to 895 spots). |
| Pip Naps | Number grids | [games/pipnaps/README.md](games/pipnaps/README.md) | One sleeping cat in every row, column and coloured patch, no two touching (corners too); 5 × 5, 7 × 7, 9 × 9, one answer each found with no guessing, 3 hearts, Hint with a reason, codes, daily. |
| Nonogram | Picture puzzles | [games/nonogram/README.md](games/nonogram/README.md) | Paint the hidden picture from row and column clues; 80 of our own pictures plus endless random patterns, 5 × 5 to 15 × 15. |
| Dot Lanes | Picture puzzles | [games/dotlanes/README.md](games/dotlanes/README.md) | Join each pair of matching dots; lanes never cross and fill every cell; 50 levels 5 × 5 to 9 × 9, one answer each, a Daily, Undo, Hint. |
| Spot the Difference | Picture puzzles | [games/spotdiff/README.md](games/spotdiff/README.md) | Find what changed between two drawn pictures; 8 themes in two looks (Ink Sketch, Halftone Line), picture codes, a Daily, Hint. |
| Pip Picnic | Picture puzzles | [games/pippicnic/README.md](games/pippicnic/README.md) | Ant-swarm colour order puzzle: tap a nest and its ants eat every pixel of their colour they can reach (other colours are walls); one swarm a nest, so a half-hidden colour strands crumbs; 5 test levels from Nonogram pictures, Undo, Retry, Hint; light only. |
| Hidden Sums | Maths puzzles | [games/hidden/README.md](games/hidden/README.md) | Fill in a long division or multiplication. |
| Letter Sums | Maths puzzles | [games/letters/README.md](games/letters/README.md) | Crack the digits of a letter addition; four levels, hints, codes, daily, an optional no-solution twist. |
| Target Sums | Maths puzzles | [games/target/README.md](games/target/README.md) | Six numbers, one target: combine them with + − × ÷ to hit it exactly; Easy and Hard, codes, daily, show answer. |
| Bar Models | Maths puzzles | [games/barmodels/README.md](games/barmodels/README.md) | P4-P6 word problems drawn as bars of equal units (model method); P4, P5, P6, Challenge; Steps or Type answer, 3 hints, codes, daily. |
| Angle Hunt | Maths puzzles | [games/anglehunt/README.md](games/anglehunt/README.md) | Find the angle x (at Challenge x, then y) with rule chips; P4, P5, P6, Challenge; Type answer or Steps, hints, codes, daily. |
| Shape Area | Maths puzzles | [games/shapearea/README.md](games/shapearea/README.md) | Find a missing side, area or perimeter; P4, P5, P6, Challenge; Type answer or Steps with rule chips, 3-step hints, codes, daily. |
| Fraction Pieces | Maths puzzles | [games/fractions/README.md](games/fractions/README.md) | School fraction puzzles as bar or pizza pieces: cut, fill and balance; P4, P5, P6 and Challenge, codes, daily, hints. |
| Word | Word games | [games/word/README.md](games/word/README.md) | Find a five-letter word in six tries; word codes, daily word, hard mode, share. |
| Middle Letter | Word games | [games/hive/README.md](games/hive/README.md) | Make words from seven letters, always using the centre one; ranks, hints. |
| Codewords | Word games | [games/codewords/README.md](games/codewords/README.md) | A crossword with no clues: each number is one letter; 9 × 9 to 13 × 13. |
| Word Hunt | Word games | [games/wordhunt/README.md](games/wordhunt/README.md) | Trace words on a 4 × 4 or 5 × 5 letter grid; 2 or 3 minutes, or relaxed. |
| Free Cells | Card games | [games/suitsort/README.md](games/suitsort/README.md) | 52 cards, 8 columns, 4 spare cells: sort each suit home A to K; tap or drag, undo, deal codes, daily, every deal winnable. |
| Crazy Eights | Card games | [games/eights/README.md](games/eights/README.md) | Match suit or rank, 8s are wild and name a suit; vs 1-3 computers (Easy, Medium, Hard) or 2 players on one phone with a pass screen; to 100 or one round. |
| Golf | Card games | [games/golf/README.md](games/golf/README.md) | Clear 7 columns of 5 by playing cards one rank up or down onto the waste; draw from 16; lowest score wins; hint, daily, 9 holes, every deal can be cleared. |
| Spider | Card games | [games/spider/README.md](games/spider/README.md) | 104 cards, 10 columns: build K to A runs of one suit; 1, 2 or 4 suits, tap or drag, deal, hint, undo, score, deal codes, a daily per level. |
| Klondike | Card games | [games/klondike/README.md](games/klondike/README.md) | Classic patience: 7 columns with face-down cards, stock and waste, Draw 1 or Draw 3, unlimited redeals; tap or drag, undo, hint, auto-finish, score and time, deal codes, daily, every deal winnable in Draw 1. |
| Gin Rummy | Card games | [games/gin/README.md](games/gin/README.md) | Two-player rummy: sets and runs, knock at 10 or less, gin, undercut, lay offs, game to 100 with bonuses; vs computer Easy / Medium / Hard (in a worker) or 2 players on one phone with a pass cover; no undo. |
| Pip Defenders | Card games | [games/pipdefenders/README.md](games/pipdefenders/README.md) | A solo hero card game: one house hero (Tin Knight, Fold Ninja, Kitchen Witch) against a villain (Dust King, Lady Mildew); two-sided hero, pay by discard, Standard and Expert. |
| Pip Flip | Card games | [games/pipflip/README.md](games/pipflip/README.md) | Push your luck: flip or stay, a second number is a bust, seven different numbers end the round; 62-card deck with Spare, Gust, Nap, Peek and bonus cards; Thorny mode (v1.216.0) adds 11 mean cards (Pinch, Knock, Nudge, Thorns, Sweep 7, Twin 12); 2-4 players on one phone, each a person or an Easy / Medium / Hard bot; to 100, 150 or 200. |
| Pip Rails | Card games | [games/piprails/README.md](games/piprails/README.md) | Flip and draw (v1.206.0: 5 maps, banner setup): 4 rail lines on one of 5 maps: our own Peninsular Malaysia (13 districts, 1-stop corners, gaps the track runs through, KL Sentral, 8 landmarks, flyovers) or 4 worlds of our own with a new rule each (arena runs, bridges with a toll, two gates, moving stairs), Paris-style scoring; tap a score row to see it on the map; a Library of every icon; Solo, or many phones with no link: a host flips (Flip only or Flip + play) and players tap the card; Normal or Quick Click; 2 shared goals. Light only. |
| Pip Atlas | Card games | [games/pipatlas/README.md](games/pipatlas/README.md) | Flip and draw a map: each card is a shape to draw on your own 11 x 11 map (2 maps, Green Vale and Misty Isles); 4 seasons score 2 of 4 goal cards each, coins and moles; Solo (beat the target), Pass the phone, or a Host phone and Player phones with one code; Today's map. Light only. |
| Pip Delve | Card games | [games/pipdelve/README.md](games/pipdelve/README.md) | A solo dungeon in one 44-card deck (the rules of Scoundrel by Zach Gage and Kurt Bieg; our own name, words and art): rooms of 4, pick 3, fight monsters bare-handed or with a weapon that dulls, one potion a room heals, run past a room (not twice in a row). Daily deal, deal codes, Easy (25 health, no monster Aces). |
| 2048 | Quick play | [games/2048/README.md](games/2048/README.md) | Swipe or arrow keys, best score, undo once. |
| Snake | Quick play | [games/snake/README.md](games/snake/README.md) | Swipe or keys, three speeds, walls or wrap, pause. |
| Hem In | Quick play | [games/fence/README.md](games/fence/README.md) | Fence the runner in on a hex board before it gets out; board codes, daily, Easy and Hard, one Undo. |
| Tack Wheel | Quick play | [games/tackwheel/README.md](games/tackwheel/README.md) | One tap fires a tack into a turning wheel; do not touch the others; 100 levels, daily, stars. |
| Car Park | Quick play | [games/carpark/README.md](games/carpark/README.md) | Slide cars and trucks to get the red car out of a 6 × 6 car park; 200 levels in 4 bands, a Daily, par and stars, Undo, Reset, Hint. |
| Roll Brick | Quick play | [games/rollbrick/README.md](games/rollbrick/README.md) | Tip a 1 × 1 × 2 brick around the floor and stand it up on the hole; cracked tiles, switches and bridges; 60 levels, a Daily, par and stars. |
| Pip Swap | Quick play | [games/pipswap/README.md](games/pipswap/README.md) | Swap sewing buttons to make 3 in a line; Zip, Snap and Spool specials and their combos; felt, thimbles, lint and knots; thread paths, needles and indigo cloth; 140 levels in 7 worlds, a Daily, stars; items (+3 Moves, from Pip Farm); no lives, no timers. |
| Pip Farm | Quick play | [games/pipfarm/README.md](games/pipfarm/README.md) | A calm idle dice game: tap a plot for a chore (+1 on its die; Tended plots pay more), one calm harvest a minute that also earns while away (8 h at most), buy dice and upgrades, goals, replant for seeds (a 60-seed bag, Gold seeds, a Seed stall), farm events you can stop (crows, mole, weeds, storm; guards), 3 daily quests, daily weather, and daily Trades (100M, then 5x each) for Pips, crumbs, dust or a +3 Moves item in Pip Climb, Bug Path, Pip Parade and Pip Swap; a farm scene (crops by face, a yard of buildings, guards in the field, sky by time and weather, a farm thing for each shop level); light only. |
| Pip Rows | Quick play | [games/piprows/README.md](games/piprows/README.md) | Our own roll-and-cross dice game: 2 white + 4 colour dice, cross numbers in 4 rows left to right, lock a row with its last box, 4 misses or 2 locks end it; you vs 1-3 Pip bots (Easy, Fair, Sharp) or pass the phone (2-5 people); tap a row or the big picks, Undo, Daily and R- codes; light and dark. |
| Pip Hatchery | Quick play | [games/piphatchery/README.md](games/piphatchery/README.md) | Dice-draft roll-and-write park: draft 2 dice a round, give each a job (Hatch, Forage, Stash, Craft, Echo), hatch 6 round beasts, place pens, huts and Big Builds on a 10 x 10 park (2 maps), lay paths and trace a tour each park day; 5 swipe panels; Solo (Pip blocks 2 dice and 2 jobs, goals, a target, starter park), Pass the phone, Host only / Host + Play / Player with one code; Today's park. Light only. |
| Pip Suds | Quick play | [games/pipsuds/README.md](games/pipsuds/README.md) | Bath-time bubble shooter: drag to aim, bounce off the walls, match 3 to pop, drop what hangs; 30 levels in 4 bands and Endless; a white mark on every colour; light mode only. |
| Pip Bricks | Quick play | [games/pipbricks/README.md](games/pipbricks/README.md) | A brick breaker: drag the bat, bounce Pip the ball, break toy blocks (1-3 hits, gifts, steel); 30 levels with stars, or Rising (new rows slide down, keep them off the red line); 6 power-ups (Wide, Triple, Slow, Catch, Fire, Life); keys too. Light only. |
| Pip Climb | Adventure | [games/dice/README.md](games/dice/README.md) | A dice roguelite: roll dice, put them on your gear, beat a foe a room, climb 3 floors; run codes, daily, a practice fight; a compact fight for short phones (v1.153.0); a Your progress page (v1.154.0); a max-threat Wyvern tune (v1.156.0); an item balance pass (v1.161.0); Long Bow, Crossbow and Spiked Shield tuned (v1.161.1); each floor's place behind the foe, a hit-stop by hit size, a foe tell and bow cards that name their extras (v1.166.0); switch a hero tree off for your runs, no refund (v1.168.0); the Short Bow deals 1 at least (v1.168.1); a fight that fits the screen, one Pause, tips that wrap (v1.168.2). |
| Pip Burrow | Adventure | [games/pipburrow/README.md](games/pipburrow/README.md) | A first-person pencil maze, 2 floors of 7 x 7 from a code: walk, turn, auto-map and your own marks, a key and a ladder, quick travel; one-die fights against a foe's 6-face strip (Back off, MUST foes), the Mole's stall, spin, dark and turning rooms, one-way flaps, map scraps, Pile Up to 21; the Gloom at the exit. Light only. |
| Tile Crawler | Adventure | [games/tile/README.md](games/tile/README.md) | A hex-board roguelite: one step a turn, beat foes by moving, see every blow coming, find the stairs down 8 floors; run codes, daily, a guided first floor. |
| Bug Path | Adventure | [games/bugpath/README.md](games/bugpath/README.md) | Tower defense on a paper sheet: build towers beside the pencil path and hold every wave. 21 towers, each with 2 upgrades and an A or B last pick; 23 bugs and 9 bosses with auras; 6 worlds of 5 stages (the Desk, the Garden, the Kitchen, the Attic, the Garage, the Roof), each with its own squares (water, split tiles, dark, oil, rain), its own themed page, board squares and small background motion (v1.165.0). Stars, Crumbs and a tower tree, 5 bases, Places, combos, hidden bugs, Elites and Leaders, trouble bugs, Swarm marks and a challenge on every stage. A Library of every tower, bug, combo, place, base and icon with mini animations, and a short How to play with an icon key (v1.151.0). Home is a house map: a room a world, a kid who walks to the stage you tap (v1.169.0). |
| Pip Parade | Adventure | [games/pipparade/README.md](games/pipparade/README.md) | Pick 3 of 6 heroes and 1 skill each; the party walks and fights on its own; tap hero blocks, or chains of 2 or 3, for skills; a charm, 5 stages, a boss, stars; a Library of every hero, foe and big hit; crown a Captain for a gold Ultimate block; every hero swings its own way and every hit lands with a freeze, a flinch and a trail; gear: a Tool and a Trinket for each hero, 22 items, loot from each stage's first win of the day (v1.163.0); each room its own backdrop, a new spot each wave, a dark Attic for the Dust King (v1.164.0); Relay (after a 3-chain the next hero hits one size bigger), a clock for each big hit that Shot, Volley, Frost and Trip push back, and Errands for XP (v1.187.0); four boss charms, a silver Trick block for every hero at Lv 5 and 9 levels (v1.190.0); Hard stages with a Mousetrap that snaps at 3-chains, and the Gauntlet: 4 bosses in a row, go on or take the loot (v1.194.0); the Laundry Chute: 10 floors a day, some heroes sit out by the local date, and a Keepsakes shelf of 12 secrets (v1.195.0). |
| Pip Swirl | Adventure | [games/pipswirl/README.md](games/pipswirl/README.md) | Drag one orb on a 6 x 5 board; every line of 3+ pops, each set a combo; 4 heroes hit for their own kind (Ember > Leaf > Wave, Sun and Moon); 15 heroes to earn with leader and board skills, 8 stages, shards, 8 places to build (Trials, Straight Maze, Notice Board quests, weekly Moon Gate, Boss Rush); smart aim, Gleam orbs, Danger warnings, a Steep path per stage with 4 trick foes; a daily 20-wave Long Climb; a Helper after 2 losses; Duo moves and Kin bonds; Bloom to Lv 4; an opt-in Swirl Rush; Timer 5 s, Calm or Tap path; light only. |
| Pip Star Crew (try-out) | Adventure | [games/rpg/README.md](games/rpg/README.md) | Chapter 1 of a sci-fi party RPG: a fixed route map with white circles, a walkable dungeon, turn-based fights (hit / crit rolls, techs never miss), the Freeze Lock combo, the Pump Golem boss, gear, layered story scenes |
| Chess | Two players | [games/chess/README.md](games/chess/README.md) | Play a friend on one phone or the computer (Easy, Medium, Hard), or solve mate puzzles; full rules, Shuffled start, undo, move list, face-to-face view. |
| Chinese Chess | Two players | [games/xiangqi/README.md](games/xiangqi/README.md) | 象棋. Play a friend on one phone or the computer (Easy, Medium, Hard), solve mate puzzles, or learn openings; full move rules, undo, rotate or face-to-face view. |
| Animal Chess | Two players | [games/animalchess/README.md](games/animalchess/README.md) | Dou Shou Qi (Jungle): lead one animal into the other den; Rat beats Elephant, Lion and Tiger jump the pools, traps; a friend on one phone or the computer (Easy, Medium, Hard); Elephant can take Rat option; threat marks and arrows. |
| Cup Cover | Two players | [games/stacktac/README.md](games/stacktac/README.md) | Tic-tac-toe with cups; a bigger cup covers a smaller one; 3 × 3 or 4 × 4. |
| Five Moves | Two players | [games/fivemoves/README.md](games/fivemoves/README.md) | A 5 × 5 board where five move cards say how pieces may move. |
| Sea Battle | Two players | [games/seabattle/README.md](games/seabattle/README.md) | Hide your ships, pass the phone, take turns firing. |
| Map Rivals | Two players | [games/kingdoms/README.md](games/kingdoms/README.md) | A small turn-based strategy game: grow cities, explore a fogged map, take the other capital. |
| Mancala | Two players | [games/mancala/README.md](games/mancala/README.md) | Two rows of pits: sow seeds round the board, fill your store; two players on one phone, or vs the computer (Easy, Hard). |
| Reversi | Two players | [games/reversi/README.md](games/reversi/README.md) | Trap and flip discs on an 8 × 8 board; a friend on one phone or the computer (Easy, Medium, Hard); legal-move dots, flips as a wave, passes, undo. |
| Gomoku | Two players | [games/gomoku/README.md](games/gomoku/README.md) | Five in a row on a 15 × 15 board; a friend on one phone or the computer (Easy, Medium, Hard); threat marks (Hints On / Off), move numbers, undo. |
| Pip Porch | Two players | [games/porch/README.md](games/porch/README.md) | Talk cards in three levels (First Look, Open Up, Look Back) and Wild cards: pass the phone (Group: one reads, all answer; or Pairs), face to face, or a solo journal; 601 cards in 13 categories you can turn off (v1.249.0). No scores. |

A **Stats** page shows played, wins, streaks and bests for every game.
Ideas for later are in [BACKLOG.md](BACKLOG.md).
The menu's ☰ > **Configuration** has an **Auto / Light / Dark** theme switch for the whole app (the footer until v1.204.0).

## Shared parts

Shared files and tools. Each game folder (`games/<id>/`) holds its own files; its README lists them.

```
index.html              menu: My games and Categories (v1.44.0)
manifest.webmanifest    the ONE web app manifest
sw.js                   the ONE service worker (precache + cache-first)
css/common.css          shared styles, light/dark (dark under html[data-theme="dark"])
css/latin.css           the play screen of CalcuDoku, Futoshiki and Skyscrapers
css/wordgames.css       the play screen of Middle Letter, Codewords and Word Hunt
css/facetoface.css      Face-to-face copies for Player 2 (Chess, Chinese Chess, Cup Cover, Five Moves)
js/theme.js             Auto / Light / Dark: sets data-theme on <html> before first paint (load it in <head>)
js/latin.js             shared Latin-square solver, random squares, codes and daily seeds
js/latin-ui.js          shared play screen for the three Latin-square games
js/menu/                the home menu, from one list, 7 parts in load order: core.js (keys, GROUPS), icons.js (ICONS),
                        games.js (TAGS, GAMES), lists.js (search, saved data, My games), updates.js (Recently updated, dots),
                        sheet.js (the game info sheet), draw.js (the page); js/menu.js is the node entry tests require.
                        gamelog.js (GameLog, pure): What's new by game, for the home and whatsnew/
css/updates.css         the home's search box, Recently updated, dots, (i) buttons and game sheet (v1.200.0)
tools/changelog-tag.js  tags plain What's new items with game ids (run it after adding an entry)
js/changelog.js         the What's new list for players (see Releasing)
js/changelog-old.js     older What's new versions, loaded on tap
js/app.js               registers the service worker, shows the update banner, wires each game's Exit
js/stats.js             shared stats for every game (Stats.record) + the list of registered games
js/words/               words-data.js (the shared dictionary), dict.js (lookups, seeded random, dates), kit.js (clock, Share, Enter #)
js/fx.js                shared effects (pop, glow, sweep, flip, bounce, pulse, burst, confetti, badge) + the Effects setting
js/pad.js, css/pad.css  the on-screen pad under the board (X-Pad or 2x2, Off), one app-wide setting og.pad.v1; Snake, Roll Brick, 2048, Pip Burrow
js/facetoface.js        Face-to-face: ON by default, upside-down copies of toasts, the end box text and the win banner
stats/                  the Stats page: one section per game, Reset per game
icons/                  icon.svg (source) + 192/512 PNGs + maskable PNGs
js/run.js               shared run codes (letter + 5 digits, Daily yymmdd), seeded hash, share text, pasted results, the On this code table
games/<id>/             one folder per game, with its own README.md
tests/                  node logic tests + headless browser test (not shipped)
tools/latin-pages.js    writes the three Latin-square index.html pages from one template (not shipped)
tools/latin-shots.js    screenshots of the three Latin-square games (not shipped)
tools/make-icons.js     renders icon PNGs from the SVGs (not shipped)
tools/sudoku-lists/     grader + list builder for the Sudoku lists (not shipped)
tools/word-lists/       builds games/word/words.js from the 12dicts lists (not shipped)
tools/words/            builds js/words/words-data.js from the 12dicts lists; block.txt; hive-common.js builds games/hive/common.js (not shipped)
tools/codewords/        builds games/codewords/lists.js and clues.js (WordNet + curated-clues.txt + names.js) (not shipped)
tools/tune-shots.js     screenshots of the v1.13.0 Nonogram, Middle Letter and Codewords changes (not shipped)
tools/dotlanes-levels.js writes the 50 Dot Lanes levels (games/dotlanes/dotlanes-levels.js) (not shipped)
tools/carpark/build.js  Car Park: writes games/carpark/levels.js, our own 200 levels (not shipped)
tools/rollbrick-levels.js writes the 60 Roll Brick levels (games/rollbrick/rollbrick-levels.js) (not shipped)
tools/pipswap-sim.js    Pip Swap levels: the greedy bot plays every level on many seeds and sets moves and star marks (--write) (not shipped)
tools/pipdefenders-sim.js Pip Defenders balance: the greedy bot (tools/pipdefenders-bot.js) plays each hero x villain x mode (not shipped)
tools/pipflip-sim.js    Pip Flip deck check: our number table vs n copies of n (bust %, stay rules, bot rounds to 150) (not shipped)
tools/piprails-starts.js Pip Rails start-area audit (every map and start; startfix.js and startpick.js fix and pick starts) (not shipped)
tools/piprails-sim.js    Pip Rails balance: a careful greedy solo bot plays seeded games (--map <id> [--stairs random] --games 200 --jobs 2 [--goals]): mean, bands, first pencil, best-line routes, the map rule (not shipped)
tools/pipatlas-sim.js    Pip Atlas solo targets: the casual bot (tools/pipatlas-bot.js) on every goal set of both maps (200 --jobs 2 [--write] [--skill careful]) (not shipped)
tools/pipdelve-sim.js    Pip Delve win % for the beginner, casual and careful bots (tools/pipdelve-bot.js) on Normal and Easy (500 [--slip 0.15]) (not shipped)
tools/piphatch-sim.js   Pip Hatchery balance: casual and careful bots (tools/piphatch-bot.js) on both maps and the starter deal; solo targets (300 [--write] [--seats]) (not shipped)
tools/pipparade-sim.js   Pip Parade balance: the bot (tools/pipparade-bot.js) plays each stage with each charm (not shipped)
tools/pipparade-casual-sim.js  Pip Parade v1.187.0: a casual first-time bot (tools/pipparade-casual.js), careers, set search (not shipped)
tools/pipswirl-sim.js   Pip Swirl balance: the route bot (tools/pipswirl-bot.js) plays a place with a team at K sets a turn (not shipped)
tools/rpg-star-sim.js   Pip Star Crew balance: the human-like bot (tools/rpg-star-bot.js) plays chapter 1 (not shipped); tools/rpg-check.js checks a scenario
tools/pipburrow-sim.js   Pip Burrow balance: the bot (tools/pipburrow-bot.js) plays seeded mazes, with and without upgrades (not shipped)
tools/dice-sim.js       Pip Climb balance: a greedy bot plays many codes (not shipped)
tools/b3-sim.js         Pip Climb v1.93.0 boss check: every run meets the forced boss; beat % per floor boss (not shipped)
tools/dice-msim.js      Pip Climb v1.33.0 balance matrix: every weapon, empty and full tree, levels, pacts (not shipped)
tools/dice-par.js       Pip Climb sims on worker threads (--jobs N), same numbers as one thread (not shipped)
tools/dice-journey.js   Pip Climb pacing: a regular-player bot climbs and buys boxes; runs to buy the trees (not shipped)
tools/dice-stats.js     Pip Climb: prints the Stats tables from exported stats files (not shipped)
tools/word-shots.js     screenshots of the three word games (not shipped)
BACKLOG.md              ideas for later
LICENSES.md             where the word lists come from, and their licence
```

## Run locally

```sh
cd offline-apps
python3 -m http.server 8765 --bind 127.0.0.1
```

Open <http://127.0.0.1:8765/>. Service workers need `localhost`/`127.0.0.1`
or HTTPS, so do not open the files with `file://`.

## Deploy

The app uses only relative paths, so it works at a domain root or in a
subfolder (for example `https://<user>.github.io/<repo>/`).

**GitHub Pages:** push these files to a repository (root of the branch, or a
`docs/` folder), then Settings → Pages → choose the branch and folder. Open the
Pages URL once while online; after that it works offline and can be installed
("Add to Home Screen" / "Install app").

**Any static host** (Netlify, Cloudflare Pages, S3 + CloudFront, nginx): upload
the folder as-is. It must be served over **HTTPS**. Serve `.webmanifest` as
`application/manifest+json` if the host lets you set types.

You can leave out `tests/`, `tools/`, the `README.md` files (root and each game folder), `CHANGELOG.md` and `REPORT.md` when uploading. Keep `LICENSES.md` with the app.

## Releasing

### Ship an update (new version number)

The service worker serves files from its cache first. After you change any
file, open `sw.js` and give `CACHE_VERSION` a new version number. Versions use
semver, `v<MAJOR>.<MINOR>.<BUG_FIX>`:

| Change | Bump | Example from `v1.1.0` |
|--------|------|-----------------------|
| Small fix | BUG_FIX | `v1.1.1` |
| New feature or new look | MINOR (BUG_FIX back to 0) | `v1.2.0` |
| Breaking: old puzzle codes stop working, or saved games are lost | MAJOR (others back to 0) | `v2.0.0` |

```js
const CACHE_VERSION = 'v1.1.1';   // was 'v1.1.0': a small fix
```

Then, last of all (after posters too), run `node tools/sw-files.js`: it writes `sw-files.json`, the hash and
size of every precached file. Since v1.250.0 an update downloads only the files whose hash changed, and the first
visit caches only the shell and My games (other games when first opened). See `CODE-STRUCTURE.md` section 7.
`tests/logic-sw.test.js` fails until the tool has run.

**Releasing** (since v1.13.0): add a section for it in `CHANGELOG.md` (for
developers) **and** an entry at the top of `js/changelog.js`
(`{ version, date, items }`: 1-5 short lines for players, no file names, commit
ids or test counts). Since v1.200.0 each item is `{ g: ['<game id>', ...], t: '<text>' }`: the games it
is about, or `'app'` for the app and home page. Write plain strings if you like, then run
`node tools/changelog-tag.js`: it tags every plain item by the game names in it and prints the ones it
could only tag `'app'`, for you to check. `tests/logic-gamelog.test.js` fails on an untagged item, an
unknown id, or a line that names a game it is not tagged with.
Since v1.202.0 a game's line can carry `h: '<3-6 words>'`, the hook on its Recently updated poster
(`{ g: ['pipswap'], h: 'New: 14 boss puzzles', t: '...' }`; the strip's 7 must have one), and `np: 1` on a line
that changed no play ("loads in smaller parts", "checks only", or a fix that only puts back what worked:
"fits again", tap sizes, tests): such a line stays on What's new but does not
put the game on the strip. **Then run `node tools/posters.js <poster library>`** (the library is
`offline-apps-design/posters/`, outside this repo: one webp per game, `<id>-<version>.webp` for a feature
poster, `recipes.js` and `make.js` to make them). It copies only the strip's 7 posters into `img/posters/`,
deletes the rest, writes `js/menu/posters.js` and the poster lines of `sw.js` (under 100 KB in all).
`tests/logic-posters.test.js` fails until it has run. The app's name is in `js/title.js`; after a rename run
`node tools/app-title.js` (`tests/logic-title.test.js`). Since v1.132.1 `js/changelog.js` keeps only the latest 10:
move the 11th (oldest) entry to the top of `js/changelog-old.js`, which the
What's new page loads when the player taps "Show older versions".
`tests/logic-changelog.test.js` fails when `CACHE_VERSION` has no entry there,
when `js/changelog.js` has more than 10, or when the two lists together are not
newest first with no repeats. That list is the
**What's new** page (`whatsnew/`, opened by the version link in the menu
footer), and after an update the menu shows a small "What's new in vX" card
once (`js/whatsnew-card.js`; Close or See all stores the version in
`og.whatsnew.seen`; a first visit with no saved games shows no card).

The version is only used as text (the
cache name `offline-games-<version>` and the footer), never compared as a
number, so any new string works; the rule is for people. The old `v1`..`v7`
builds count as history: live `v5` is `v1.0.0`.

How the update reaches users:

1. On the next online visit (or when the installed app comes back to the
   front), the browser sees the changed `sw.js` and installs the new worker.
   It downloads every `PRECACHE` file into a new `offline-games-<version>`
   cache. The old worker keeps serving the old files, so a game in progress
   never switches version under the player.
2. The new worker **waits**. Every page (menu and games) shows a small banner
   at the bottom: **New version ready - Reload** (the × hides it for now).
3. Tapping **Reload** tells the waiting worker to take over (`SKIP_WAITING`).
   It activates, deletes all older `offline-games-*` caches, and the page
   reloads once. Games are saved in `localStorage`, so they carry on.
4. If the user never taps, the new version starts the next time the app is
   fully closed and opened again.

**Check by hand.** The menu footer shows the version that is really cached
(for example `Version v1.1.0`; the service worker answers a `GET_VERSION`
message). Tap **Check for updates** to look for a new version now. It shows
`Checking…`, then `New version found` (the banner appears; tap **Reload**),
`You have the latest version`, or `You're offline. Try again when online.`
The check calls `registration.update()`, which fetches `sw.js` past the HTTP
cache (the default `updateViaCache: 'imports'`), so a fresh deploy is seen
even though GitHub Pages lets browsers cache `sw.js` for up to 10 minutes.

`tests/e2e-update.js` proves this end to end, offline included.

## Add a new game

1. Create `games/<name>/index.html`. Copy the head and header from
   `games/2048/index.html`: link `../../manifest.webmanifest`,
   `../../css/common.css`, `<script src="../../js/theme.js"></script>` in the
   `<head>` before the stylesheets (so the theme is set before first paint; dark
   colours go under `:root[data-theme="dark"]`, never `prefers-color-scheme`),
   the Exit link, and at the end
   `<script src="../../js/app.js" data-root="../../"></script>`.
   Do **not** add a manifest or service worker to the game.
   **Exit** is the first thing in `<header class="bar">`, the same markup in every game:
   `<a class="btn back exit" href="../../" aria-label="Exit to menu" data-exit>` + the exit icon + ` Exit</a>`
   (copy it from `games/2048/index.html`). `js/app.js` wires every `a[data-exit]`, and adds one to a header
   that has none. Tapping it fires `og:exit` on `document`, then opens the menu. Save and pause there,
   the same way as when the page is hidden:
   ```js
   document.addEventListener('og:exit', function () { stopClock(); save(); });
   ```
   `tests/logic.test.js` fails if a game page has no Exit link; `tests/e2e-exit.js` checks it sits at the
   same spot in every game and returns to the menu with the game saved. Bug Path draws its own top rows
   (its Home page and a compact stage header), so there both Exits are checked for every rule but the shared spot.
   A narrow-screen rule like `.bar .btn` must skip the Exit (`.bar .btn:not(.exit)`), or the Exit shrinks.
   **Back on sub-screens** (v1.169.1): a game with pages besides its home (a Library, How to play, a tree, stats;
   not a play screen) calls `OGBack.set(fn)` when one opens and `OGBack.clear()` on every other screen
   (`if (window.OGBack)`: `js/app.js` loads last). The header's Exit then reads "Back" (`.is-back`, aria-label Back)
   and runs `fn`, one level back; Esc and the phone's or browser's back run it too (one history entry, scroll kept).
   `{ esc: false }` keeps the game's own Esc; `{ header: false }` for a game with its own top Back (Bug Path's home
   shell). A game Esc handler that closes a sheet calls `e.preventDefault()`, so the Back's Esc waits. Used by Pip
   Climb, Pip Parade, Pip Defenders and Bug Path; `tests/e2e-exit.js` checks each page with all three ways back.
2. Put its CSS/JS in the same folder, split by job as [CODE-STRUCTURE.md](CODE-STRUCTURE.md) says (logic, data,
   screens, effects, styles; code files under about 40 KB). No CDN links or external fonts.
3. Add one entry to `GAMES` in `js/menu/games.js`: `id` (the folder), `name`, a short
   `sub`title, its `group` (one of `GROUPS`), `daily: true` if it has a Daily
   button, `stats` if its Stats ids are not just `[id]`, an `open(get)` that
   says what Continue shows for its saved game, and its icon in `ICONS` in `js/menu/icons.js` (an
   inline 64 x 64 SVG). The menu draws the card, the Categories daily mark and Continue from
   it; `tests/logic.test.js` fails if a game has no group or no entry.
   **A new game goes in Categories only.** It shows there by itself with a "New" mark and is not
   added to anyone's My games: do not add it to `DEFAULT_MINE`, and do not write `og.mygames.v1`.
   In the game's browser test, look for its menu card in Categories:
   `await page.goto(BASE + '#categories')`, then `a.card[href="games/<name>/"]`. On the front page
   (`BASE`) it is not there for a new player.
4. Add every new file to `PRECACHE` in `sw.js` (include both
   `./games/<name>/` and `./games/<name>/index.html`) and bump `CACHE_VERSION` (MINOR: a new game is a new feature).
5. Use a `localStorage` key starting with `og.<name>.` for saved state.
6. **Stats (required).** Load `../../js/stats.js` in the game page and call
   `Stats.record('<name>', { result, score, timeMs, level, extra })` once per
   finished game. `result` is `'win'`, `'loss'` or `'end'` (no winner, like
   2048 or Snake). Then register the game at the bottom of `js/stats.js`:
   ```js
   register({
     id: '<name>', name: 'My game', href: 'games/<name>/',
     fields: ['played', 'winPct', 'streak', 'bestStreak'],  // which totals to show
     best: 'score',                                         // or 'time', or null
     levels: [{ id: 'easy', label: 'Easy' }],               // best per level
     sums: [{ key: 'apples', label: 'Apples eaten' }],      // totals of extra.apples
     dist: { key: 'guesses', max: 6, label: 'Guesses' }     // a chart of extra.guesses on wins
   });
   ```
   The Stats page shows it with no other change. `tests/logic.test.js` fails
   if a game in the menu is not registered or never calls `Stats.record`.
   One game can register more than one entry (Hidden Sums: `hidden-div` and
   `hidden-mul`); each entry's `href` points into the game's folder, and may
   carry a query such as `games/hidden/?mode=M`.
7. Run the tests below; the browser test fails if any loaded file is missing
   from `PRECACHE`.

## My games and Categories

The home (v1.44.0) has two tabs. **My games** (the address with no `#`) shows Continue and the
player's own games, two cards a row. **Edit** turns them into rows with up, down and Remove (44 px buttons);
**Done** ends it. **Categories** (`#categories`, so Back returns to My games) lists every game by group, one
row a game: tapping the game opens it, **Add** / **Remove** puts it in or takes it out of My games (added
games go last). Continue still shows every game in progress. (Today, a row of daily chips, went in v1.204.0:
the daily mark in Categories and each game's own Daily button do that job; `?daily` on a game's address still
opens today's puzzle.)

**Categories v2 (v1.122.0).** At the top, a sticky row: a search box (`Search 43 games`) and a list / grid
switch. Typing searches **every** game (a chosen chip goes back to All): name starts first, then word starts
in the name, then the sub line, the Chinese name and a short hidden tag list (`TAGS` in `js/menu/games.js`, e.g.
`patience` for Klondike, Spider, Free Cells, Golf; `chess`; maths topics; `2 players`). No case, no accents.
`/` jumps to the box, Esc or the × clears it, Enter with one match opens it, no match shows "No games for
…" and **Clear search**. Under it, chips (`All 43`, then the groups with counts, `Menu.CHIPS`) in one row
that slides sideways; tapping one clears the search. **Recently played** (All, empty search only) shows the
last 4 games opened (`og.recent.v1`) with "5 min ago". The grid is 3 across (4 from 440 px); each tile has a
corner + / tick (44 px tap) that adds or removes it with a short toast. A small calendar marks a daily game
until today's daily is done (`Stats.dailyDone`). `og.cats.v1` = `{ chip, view }` (default All, List); the
search text is never kept. A live line says "Showing 6 games". Motion is short; reduced motion makes it
instant. Pure parts (`search`, `chipGames`, `recentGames`, `ago`, `catsPrefs`) are tested in
`tests/logic-cats.test.js`.

The list lives in `localStorage['og.mygames.v1']`: `{ ids: [<game id>, ...], seen: [<game id>, ...] }`.
`ids` is My games in order; unknown ids are dropped. A game not in `seen` and never opened (no
`og.recent.v1` time) has a **New** mark in Categories, and the Categories tab says "N new". Adding or
opening it clears the mark.

**First load (no `og.mygames.v1`).** A new player gets Sudoku, Pip Climb and Word (`DEFAULT_MINE`). A
player from before v1.44.0 keeps every game they used: one they opened (`og.recent.v1`), one with a save
(any `og.<id>.*` key) or one with Stats (played > 0). Those come first, opened last first, then the
defaults not already there. Every game then counts as seen. This runs once; after that the list is the
player's. `js/whatsnew-card.js` does not count `og.mygames.v1` as "played before", so a first visit
still shows no What's new card.

**Home v2 (v1.200.0).** My games starts with a **Search all games** box (it opens Categories with the
cursor in its search), then Continue, **Recently updated**, My games. Recently updated is one row
of 7 tiles you can slide: the 7 games changed last in What's new (`GameLog.strip`, from the item tags,
newest first), each with **New** (that version brings the game in) or **Updated** and the date; a tap opens
the game. The index of every game's last change is kept in `og.updates.v1` for the version, so the home
reads `js/changelog-old.js` once after an update. A red **dot** marks a game you played that changed
since: `og.gamelog.v1` keeps the app version when you last opened it from the home (or read its news);
for a game played before v1.200.0 the day of `og.recent.v1` counts. Every My games card and Categories
row has an **(i)** button: the **game sheet** (a dialog from the bottom) with Play, a star (in My games or
not), and the game's own What's new (last 3 versions, then **All N updates** = `whatsnew/?game=<id>`).
Categories has two more chips after All: **My games** (in its order) and **Recent** (last 12 opened).
`whatsnew/` has a **Show** box: All games, one game, or App and home (`?game=app`).

**Home v3 (v1.204.0).** The ☰ sheet holds My games, Categories, What's new, **Stats** (`stats/`),
**Configuration** and **About** (the footer: the name, the line, version, Credits, Check for updates).
Configuration is its own small modal sheet (`#cfg-sheet`): Effects (+ Vibrate) and Auto / Light / Dark.
`js/fx.js` and `js/theme.js` wire its buttons by their `data-` attributes, so the saved values
(`og.fx.v1`, `og.theme.v1`) are the same as before. Focus starts on Effects, stays in the sheet, and Esc,
the × or the backdrop close it, focus back on ☰. Notes: `../offline-apps-design/home-v3/v3/`.

## Continue rows and Exit

The menu shows one Continue row per game in progress, the one opened last
first. At most 3 rows (v1.204.0): with 4 or more, 2 rows and an "N more in progress" row that shows the rest. Each row has an × (`Hide Continue for <game>`). It hides that row only;
the saved game stays.

The hidden rows live in `localStorage['og.continue.hidden.v1']`:
`{ "<game id>": "<stamp>" }`. The stamp is a short hash of the raw saved
text that the game's `open()` read (its `og.<game>.*` keys), not counting the
`paused` flag, since opening a game pauses it. While the save is the same, the
row stays hidden. Play the game again and the save changes, so the row comes
back. Undo (4 s) removes the entry.

Exit (top left in every game) fires `og:exit`, the game saves and pauses, and
the menu opens. On a game's sub-screen (Library, How to play, tree, stats) the same
button is Back, to the game's home (v1.169.1, `OGBack`). See step 1 of Add a new game.

## Stats

`js/stats.js` keeps every game's numbers in one key, `og.stats.v1`
(`{ v: 1, games: { <id>: { played, won, streak, bestStreak, lastDay, best, sums, dist } } }`).
Win % is won / played. The streak counts days in a row (local date) with a win,
or a finished game for games with no win; a loss ends it, and it shows 0 once a
whole day passes without one. Best score is the highest, best time the lowest
(wins only), per level. A game passes `daily: true` when it wins today's daily
puzzle; that stores `dailyDay`, and `Stats.dailyDone(id)` marks the daily as done (the calendar mark in Categories goes).

Older builds kept their own bests in `og.sudoku.best` and `og.2048.best`. Those
games still write them, and Stats merges them in on every read (best of both),
so no old best is lost. **Reset** on the Stats page asks first, then clears that
game's stats and its old best key.

## Linked games (v1.223.0)

One shared coin, the **Pip Penny**, a **Pip Passport** (`passport/`) and gifts between games. Design, mocks and shots:
`offline-apps-design/linked-games/`. No game talks to another: every game already calls `Stats.record`, and
`js/stats.js` hands each record to `OGLink.note` (`js/link.js`, pure logic; tables in `js/link-data.js`). One key,
`og.link.v1`, owned by the Passport.

- Pays: first win of the day in a game +1, a daily +1 more, 3 dailies in one page +3 (at most 20 a day); a first win
  ever: its stamp, +5; a full page +15. A loss pays nothing. A clock set back pays nothing until it passes the last day.
- Maths dailies: the first of the day puts 1 Snap in the Rewards box, the 3rd different Maths game 1 Spool. Claim posts
  them to `og.mail.v1` (`pipswapsnap`, `pipswapspool`); opening Pip Swap claims them too. Pip Farm's `pipswap` box is apart.
- Home (`js/menu/rewards.js`, `js/link-ui.js`, `css/rewards.css`): the coin chip left of Search with a red badge
  (items to claim), a Passport row in ☰, the Rewards card under Continue (only when items wait). Its x hides it for now;
  it comes back with a new item or the next day, and the Passport has Rewards at its top.
- The Maths game pages load `js/link-toast.js`: "+1 Snap for Pip Swap" with Open.
- Configuration: Linked games On (default) / Off. Off hides the chip, badge, row and card and stops new rewards; you
  keep what you have. Every page that loads `js/stats.js` loads `js/mail.js`, `js/link-data.js` and `js/link.js` first
  (`tests/logic-link.test.js` checks it, and that `GAMES` matches the menu).

### Phase 2 (v1.226.0): only-way links

- **Opens** (`D.OPENS`, `og.link.v1.open`): a won record can open something in another game, once and for good:
  6 Pip Climb pacts (one a class) and 3 Bug Path boxes (Common row 11, Pen Pals). The rules are in `wins()` of
  `js/link.js` (levels and `extra` the games already send; Car Park adds `link: <level id>`). The game reads the open
  key and copies it into its own save (Pip Climb `M.linkSync` into `st.ach`, Bug Path `save.link`), then it is bought
  with that game's own coin. Switch off: nothing new opens; what is open stays.
- **`Stats.link(game, key)`** (`js/stats.js` -> `OGLink.mark`): Pip Rails solo quests (`q.<world>.<quest>`, prizes at 2,
  4 and 8 a world, `D.RAILS`; `games/piprails/ui/link.js` tells every done quest on load and after a Solo game),
  milestones once each (`D.MARKS`: Pip Swap and Pip Parade bosses, Bug Path worlds, Pip Climb classes), Pip Farm's
  Trade row (`pipfarm`, `trade`: 2 Pennies once a day). One-time pays are outside the day cap.
- The task pages (Chess, Chinese Chess, Animal Chess, Gomoku, Word, Nonogram, Car Park, Sudoku) load `js/link-toast.js`
  too: "<name> is open" with Open. The Passport lists every open with its task, progress and Go.

### Phase 3 (v1.227.0): Weekly Tour, day streak, Pip hints

Design and mocks: `offline-apps-design/linked-games/phase3/`. Logic is part 2 of `OGLink`, `js/link-week.js` (every page
that loads `js/link.js` loads it right after; node loads it from `js/link.js`). Tables in `js/link-data.js` (`TOUR` ...).

- **Weekly Tour**: 5 tasks a week from 5 of the 8 pages, picked by a seeded shuffle of the ISO week key (`2026-W53`), so
  every phone has the same week. A task only reads what `Stats.record` sends (games, a win, the daily, a count, Word
  guesses). +2 a task and +10 for all 5, outside the day cap. One swap a week for 4 Pennies (the next task of that page).
- **Day streak**: a day with any win or finished game. Every 7th day +5 (inside the cap). A **freeze** (8, hold 2) saves
  one missed day at the next win.
- **Pip hint** (2, 3 buys a day, hold 9): in Sudoku and the Latin trio (the grids with no Hint of their own),
  `js/link-hint.js` + `css/link-hint.css`. It fills one right digit (the picked cell, or the easiest open one). Never in
  a daily or a Sudoku Challenge. Helped: Sudoku turns Assist on for that game; the Latin trio records level `s<n>-h` (its
  own Stats column) and `extra.hints`.
- Passport: `js/passport-week.js`, `css/passport-week.css` (Tour card with a 5-stop trail, Streak card, the Pip hint
  tile). The pages with `js/link-toast.js` say "Tour task done: +2".
- Switch off pauses it all: nothing ticks, no buys, no hints in games, and on again skips the off days for the streak.
- Not yet: the missed daily (DESIGN 3.2) moved to Phase 4.

### Phase 4 (v1.228.0): Pip Town, the Pip avatar, missed dailies

Design and mocks: `offline-apps-design/linked-games/phase4/`. Logic is part 3 of `OGLink`, `js/link-town.js` (every page
that loads `js/link-week.js` loads it right after; node loads it from `js/link.js`). Tables in `js/link-data.js`
(`TOWN_KINDS`, `TOWN_STAGES`, `WEAR`, `LATE*`). Art (inline SVG only): `js/town-art.js` (Pip and its looks) and
`js/town-pop-art.js` (buildings and sky; the Town page and Home load it after `js/town-art.js`).

v1.296.0 art restyle (design and mocks: `offline-apps-design/new-ideas/art-restyle/pip-town/`): Pip in an **Outlined
Cartoon** look, soft pass (a warm-brown ink line, round button eyes with two white shines, a small open smile, rosy
cheeks, white shine slivers; same body, feet, cheeks and every hat, coat, badge and frame in the same place) and Pip Town in **Bold
Pop** (one navy outline, navy blocks stepped down-right, bright roofs, navy hatching on the shade side; the hatch is cut
to each shape in code, so no SVG ids). Style ideas (not code or images) came from the `illustration-outlined-cartoon`
and `illustration-bold-pop` skills in MengTo/Skills (MIT).

- **Play days**: a local day with a win or a finished game in a game (`pd`), counted from v1.228.0; old saves start from
  the stamp day and the daily sticks. Dailies won in all: `dn`.
- **Pip Town** (`town/`, `js/town-ui.js`, `css/town.css`, light only): one street a Passport page, one lot a game.
  Build (needs the stamp, 30), Light up (5 play days, 40), Raise the flag (12, 60). Home card: `js/menu/town-card.js`,
  `css/town-card.css`, shown once you have a stamp.
- **Pip avatar**: hat, coat, badge (`own`, `wear`; ids `avatar.<slot>.<name>`, the shape the Phase 5 Collection uses).
  Shop items once each (outside the 3 items a day); earned ones land at the next win, or show Claim when an old save
  already meets the task. No game reads them: looks never change play (tested).
- **Missed dailies** (3, 1 a day): Sudoku, the Latin trio and Target Sums. The Passport card (`js/passport-late.js`,
  `css/passport-late.css`) buys a ticket for a day in the last 7 with no daily win and opens `games/<id>/?late=<day>`;
  `js/link-late.js` plays that day's daily and the game puts `extra.late` on the win: a late stick, no daily tick or pay.
- Switch off pauses play days, earned looks, builds and buys; the town, the look and tickets stay.

## Effects

`js/fx.js` (about 10 KB, no libraries, no images or sounds) draws small celebrations:
a pop and a pencil glow, a sweep along a row, tile flips, a row hop, a pulse,
short flecks of ink and pencil (one shared canvas), paper confetti, and a small
badge or banner.

- **Effects** (menu ☰ > Configuration, and the Sudoku settings row): on by default, saved in
  `og.fx.v1` as `{ on, haptic }`. Off means no effects at all: no nodes added, no animations.
- **Vibrate** (menu ☰ > Configuration, only where the phone supports `navigator.vibrate`): off by
  default. A short buzz on a combo, a win, a check or a new best. Needs Effects on.
- **Reduced motion** (the phone's "reduce motion" setting): nothing moves and there are no
  flecks or confetti. Pops become a short fade, sweeps run all at once, badges only fade in.
- Effects never block a tap (`pointer-events: none`), run after the move is made and
  saved, and never change game rules or timing. The Sudoku timer and the Snake step
  are untouched. Word waits for its flips before the result opens, and Chinese chess
  shows its Checkmate banner before the dialog; both only when Effects is on.
- Everything cleans itself up: the canvas is removed when the last fleck fades, and
  each badge is removed after it fades.

| Game | Effect |
|---|---|
| Sudoku | correct digit: pop + glow. Combo: flecks + "Combo xN" badge by the timer. Full row/column/box: a sweep. Solved: confetti, then the dialog |
| 2048 | merged tile: glow (the pop was already there). First 512, 1024, 2048 tile in a game: "512!" banner + flecks (2048 also confetti). Passing the best you started with: Best flashes once |
| Word | tiles flip one by one; a win makes the row hop; the result shows the win streak with a flame |
| Snake | flecks where the apple was; Best flashes once when this game passes it |
| Chinese chess | capture: the taken piece shakes, cracks and fades, then the mover lands; check: the board shakes, "Check! 将军" pops up, the general glows; threat marks (v1.111.0): a ring and "!" on a piece that can be taken for free, a dashed ring if you can take back, tap for arrows from the attackers, a check strip naming the piece; the ! button sets Off / Mine / Both and Soft / Strong; checkmate: a banner |

The Sudoku combo rule and Sudoku Assist are in [games/sudoku/README.md](games/sudoku/README.md).

## Two-player games: one look

Chinese Chess, Animal Chess, Cup Cover, Five Moves, Sea Battle, Map Rivals and Mancala are played by two
people on one phone (Mancala can also be played vs the computer). The v1.11.0 games, Map Rivals and Mancala share one player look:
**Player 1** is pencil blue with a **circle**, **Player 2** is the spot red
with a **triangle** (never colour alone). A full-width **turn band** under the
masthead says "Player 1’s turn" in the mover's colour, with their marker.
Each saves its game after every move, opens a game in progress paused, and
pauses on P / Esc and when the page is hidden.

## Middle Letter, Codewords, Word Hunt: the shared dictionary

`js/words/words-data.js` (754 KB, 311 KB gzipped) is built by
`node tools/words/build.js <folder>` from four public-domain 12dicts files
(sources and licence in `LICENSES.md`). Two lists, each one sorted string per
word length, looked up by binary search (`js/words/dict.js`), so nothing is
split at load:

- **common** (36,877 words, 3-15 letters): words in 3 ESL dictionaries that at
  least 3 of 12 dictionaries list, plus their plain inflections (plays, played,
  playing) when the word is in 4+ dictionaries and the form is in `2of4brif`.
  These are the answers: Hive sets, Codewords grids, the Word Hunt "every word" list.
- **extra** (50,324 more): every other lower-case word in the files. Accepted
  when you type it (Word Hunt scores it; Hive says it is not in this hive's list).
- **Blocked**: `tools/words/block.txt`. `!word` (slurs, insults, crude words) is
  in neither list, so it is never accepted. A plain `word` (fine to type, but
  not wanted as an answer: bodies, death, drugs, religion) is in extra only.
  Each entry also blocks its usual endings (-s, -es, -ed, -ing, -er, -y ...).
  `tests/logic-words.test.js` checks both.

Hive and Word Hunt codes are seeds that run over this dictionary, so **rebuilding
it changes what those codes show**: treat a rebuild as a MAJOR bump. Codewords
grids are stored whole, so they never change. The Word game keeps its own
`games/word/words.js`.

## Theme: Auto / Light / Dark

The menu footer has a three-way switch. **Auto** (the default) follows the
phone's light or dark setting, live. **Light** and **Dark** force it on every
page. The choice is in `og.theme.v1` (`light` or `dark`; nothing saved means
Auto).

`js/theme.js` runs in each page's `<head>` before the stylesheets (a normal,
blocking script, so there is no flash). It sets `data-theme="light"` or
`"dark"` on `<html>` and both `theme-color` metas to the page colour. Every
dark colour in the CSS sits under `:root[data-theme="dark"]`; no stylesheet
uses `prefers-color-scheme`. Pages that draw on a canvas listen for the
`themechange` event (Snake redraws); effects read the colours when they run.
Pip Climb, Bug Path and Pip Farm (v1.205.0) are light only: `<html data-theme-only="light">` pins
the light theme whatever the switch says, and the theme-color meta is `#ebebe8`. House rule: an art-led game is light only.

## Tests

Run from the repo root. Each game's README lists its own logic and browser tests;
these are the shared ones.
[tests/TESTING.md](tests/TESTING.md) has the fast, quiet commands every build should use.

```sh
node --test --test-concurrency=1 tests/*.test.js   # every logic test, one file at a time (the timing tests need the CPU to themselves)
node --test tests/logic.test.js     # Sudoku, 2048, Word, Snake, Chinese chess, Letter Sums, Hidden Sums rules, stats math, migration, every menu game registered
node --test tests/logic-changelog.test.js  # What's new: CACHE_VERSION has an entry, newest first, short items
node --test tests/logic-words.test.js   # dictionary + blocklist, 100 hives, every Codewords grid valid and 50 per level unique, Easy band + crossings, v1.10.0 codes unchanged, smart hint, word helper, Word Hunt solver vs brute force, codes, daily, timing
# Headless browser test (needs the Playwright package and its Chromium):
NODE_PATH=/path/to/node_modules node tests/e2e.js /tmp/e2e-shots
# Stats page, stats from each game, new games, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-games.js /tmp/games-shots
# Effects: setting, reduced motion, Sudoku combo + Assist, one effect per game, clean-up:
NODE_PATH=/path/to/node_modules node tests/e2e-fx.js /tmp/fx-shots
# Theme switch: each choice on every page, after navigation and reload, Auto follows the system, no flash, keyboard, 320 px:
NODE_PATH=/path/to/node_modules node tests/e2e-theme.js /tmp/theme-shots
# What's new: footer link, current version first, card once after an update, Close remembers, 320 px dark, keyboard, offline:
NODE_PATH=/path/to/node_modules node tests/e2e-whatsnew.js /tmp/whatsnew-shots
# Home menu: My games (defaults, edit, move, remove, empty), Categories (groups, Add / Remove, New, search, chips,
# grid / list kept, grid + / tick, Recently played, daily mark, 390 + 320 light + dark), migration,
# ?daily opens each daily, Continue picks the latest game (3 rows at most), ☰ Stats + Configuration, 290-390 px, offline:
NODE_PATH=/path/to/node_modules E2E_PORT=8590 node tests/e2e-menu.js <outDir> [shotsDir]
# Exit in every game (same spot, saves, menu) and the x on Continue rows (hide, reload, Undo, comes back when played):
NODE_PATH=/path/to/node_modules node tests/e2e-exit.js /tmp/exit-out [/tmp/exit-shots]
# Update path: serves a copy, bumps CACHE_VERSION, taps the banner:
NODE_PATH=/path/to/node_modules node tests/e2e-update.js /tmp/update-shots
```

The browser test serves the parent folder on 127.0.0.1 so the app runs from a
subfolder, checks SW registration and caching, plays both games, stops the
server, goes offline and reloads every page.

Icons: edit `icons/icon.svg` / `icons/icon-maskable.svg`, then
`NODE_PATH=/path/to/node_modules node tools/make-icons.js`.

## More docs

- [CODE-STRUCTURE.md](CODE-STRUCTURE.md): the house rules for code: files by job, sizes, pages as markup
- [CHANGELOG.md](CHANGELOG.md): every version, for developers
- [DESIGN.md](DESIGN.md): the Newsprint look and its design rules
- [LICENSES.md](LICENSES.md): the third-party library (Rough.js) and word data, and their licences
- [BACKLOG.md](BACKLOG.md): ideas for later
