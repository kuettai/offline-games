// Linked games (v1.223.0, offline-apps-design/linked-games/DESIGN.md section 7): the tables only. Who is in which
// Passport page, the stamp glyph of each game, what pays what, the caps and the shop. No logic: js/link.js reads it.
// GAMES must match js/menu/games.js (id, group, stats ids): tests/logic-link.test.js checks it.
(function (root) {
  'use strict';
  var D = {
    // Passport pages, in the Home Categories order.
    PAGES: [
      { id: 'grids', name: 'Grids' }, { id: 'pics', name: 'Pictures' }, { id: 'maths', name: 'Maths' }, { id: 'word', name: 'Word' },
      { id: 'cards', name: 'Cards' }, { id: 'quick', name: 'Quick' }, { id: 'adventure', name: 'Adventure' }, { id: 'two', name: 'Two players' }
    ],
    // [game id, page, name, glyph on the stamp, stats ids when not just the game id]
    GAMES: [
      ['sudoku', 'grids', 'Sudoku', '9'], ['calcudoku', 'grids', 'CalcuDoku', '+'], ['futoshiki', 'grids', 'Futoshiki', '<'],
      ['skyscrapers', 'grids', 'Skyscrapers', '\u2302'], ['tiptoe', 'grids', 'Mine Sweep', '\u2691'], ['pipnaps', 'grids', 'Pip Naps', '\u263e'],
      ['nonogram', 'pics', 'Nonogram', '\u25a6'], ['dotlanes', 'pics', 'Dot Lanes', '\u2022'], ['spotdiff', 'pics', 'Spot the Difference', '\u25ce'], ['pippicnic', 'pics', 'Pip Picnic', '\u2740'], ['piptints', 'pics', 'Pip Tints', '\u25d1'],
      ['hidden', 'maths', 'Hidden Sums', '\u00f7', ['hidden-div', 'hidden-mul']], ['letters', 'maths', 'Letter Sums', 'AB'],
      ['target', 'maths', 'Target Sums', '\u25ce'], ['barmodels', 'maths', 'Bar Models', '\u25ad'], ['anglehunt', 'maths', 'Angle Hunt', '\u2220'],
      ['shapearea', 'maths', 'Shape Area', '\u25b3'], ['fractions', 'maths', 'Fraction Pieces', '\u00bd'],
      ['word', 'word', 'Word', 'W'], ['hive', 'word', 'Middle Letter', '\u2b21'], ['codewords', 'word', 'Codewords', '#'], ['wordhunt', 'word', 'Word Hunt', '\u2315'],
      ['suitsort', 'cards', 'Free Cells', '\u2660'], ['eights', 'cards', 'Crazy Eights', '8'], ['golf', 'cards', 'Golf', '\u26f3'],
      ['spider', 'cards', 'Spider', '\u2663'], ['klondike', 'cards', 'Klondike', 'K'], ['gin', 'cards', 'Gin Rummy', '\u2666'],
      ['pipdefenders', 'cards', 'Pip Defenders', '\u26e8'], ['pipflip', 'cards', 'Pip Flip', '\u2665'], ['piprails', 'cards', 'Pip Rails', '\u2261'],
      ['pipatlas', 'cards', 'Pip Atlas', '\u2316'], ['pipdelve', 'cards', 'Pip Delve', '\u2694'],
      ['2048', 'quick', '2048', '2k'], ['snake', 'quick', 'Snake', 'S'], ['fence', 'quick', 'Hem In', '\u2b22'], ['tackwheel', 'quick', 'Tack Wheel', '\u25d4'],
      ['carpark', 'quick', 'Car Park', 'P'], ['rollbrick', 'quick', 'Roll Brick', '\u25a0'], ['pipswap', 'quick', 'Pip Swap', '\u25c9'], ['pipfarm', 'quick', 'Pip Farm', '\u2698'], ['piprows', 'quick', 'Pip Rows', '\u2716'],
      ['piphatchery', 'quick', 'Pip Hatchery', '\u2b2e'],
      ['pipbricks', 'quick', 'Pip Bricks', '\u25ac'],
      ['pipsuds', 'quick', 'Pip Suds', '\u25cb'],
      ['chess', 'two', 'Chess', '\u265e', ['chess', 'chess-puzzle']], ['xiangqi', 'two', 'Chinese Chess', '\u5e25', ['xiangqi', 'xiangqi-puzzle']], ['animalchess', 'two', 'Animal Chess', '\u2740'],
      ['stacktac', 'two', 'Cup Cover', '\u00d7'], ['fivemoves', 'two', 'Five Moves', '5'], ['seabattle', 'two', 'Sea Battle', '\u2693'],
      ['kingdoms', 'two', 'Map Rivals', '\u2691'], ['mancala', 'two', 'Mancala', '\u2237'], ['gomoku', 'two', 'Gomoku', '\u25cf'], ['reversi', 'two', 'Reversi', '\u25d0'],
      ['porch', 'two', 'Pip Porch', '\u201c'],
      ['dice', 'adventure', 'Pip Climb', '\u2684'], ['pipburrow', 'adventure', 'Pip Burrow', '\u2229'], ['tile', 'adventure', 'Tile Crawler', '\u2b23'],
      ['pipribbon', 'adventure', 'Pip Ember & Ribbon', '\u273f'],
      ['pipknights24', 'adventure', 'Pip Knights24', '\u2299'],
      ['bugpath', 'adventure', 'Bug Path', '\u2731'], ['pipparade', 'adventure', 'Pip Parade', '\u2691'], ['pipswirl', 'adventure', 'Pip Swirl', '\u25cc'], ['pipstarcrew', 'adventure', 'Pip Star Crew', '\u2605']
    ],
    // Games whose games/<id>/status.js says if they are out yet (OGGameStatus[id].soon). Every page that loads this file
    // loads those status files first. While soon (or the file is missing) js/link.js leaves the game out of everything:
    // stamps, page totals, Pip Town, the Book. It joins once status.js says playable (tests/logic-pipknights24.test.js).
    STATUS: ['pipknights24'],
    // Pip Pennies. CAP: most a day from play (first win, daily, 3 dailies in a page). Stamps and pages are on top.
    PAY: { first: 1, daily: 1, cat3: 3, stamp: 5, page: 15 },
    // Games that give a stamp only, never Pennies or other rewards (Pip Porch: talking must not be a farm). A stamp-only
    // game does not hold back its page: the page is full when every other game in it has its stamp.
    STAMP_ONLY: ['porch'],
    CAP: 20,
    // Maths dailies: the 1st of the day sends a Snap, the 3rd different game a Spool (DESIGN 7.2; Q3 same day).
    MATHS: 'maths', SPOOL_AT: 3,
    // Items that wait in the Rewards box for Claim, and the og.mail.v1 box each goes to (Pip Swap takes them).
    ITEMS: [
      { id: 'snap', name: 'Snap', many: 'Snaps', game: 'pipswap', box: 'pipswapsnap' },
      { id: 'spool', name: 'Spool', many: 'Spools', game: 'pipswap', box: 'pipswapspool' }
    ],
    // The Passport shop: Pennies for Pip Swap items, sent straight to the game's mail box. BUY_CAP buys a day in all.
    SHOP: [
      { id: 'snap', name: 'Snap', price: 4, box: 'pipswapsnap' },
      { id: 'spool', name: 'Spool', price: 6, box: 'pipswapspool' },
      { id: 'moves3', name: '+3 Moves', price: 5, box: 'pipswap' }
    ],
    BUY_CAP: 3,
    LOG_MAX: 40, STICKS: 7,
    // ---- Phase 2 (v1.226.0, DESIGN.md 4): opens won in one game for another (the user's only-way links). Kept for good,
    // paid once, never sold. u: the short id (log), key: the og.link.v1 open key the other game reads, game: where it opens.
    // from: the games whose wins open it, when more than go (the Link Book, js/link-book.js; tests/logic-linkbook.test.js checks them).
    // How each is won is in js/link.js (WINS); the task words here are the Passport's.
    OPENS: [
      { u: 'temper', key: 'dice.pact.p-temper', game: 'dice', name: 'Short Temper', what: 'Warrior pact', task: 'Beat the computer on Medium or Hard in Chess, Chinese Chess, Animal Chess or Gomoku', go: 'chess', from: ['chess', 'xiangqi', 'animalchess', 'gomoku'] },
      { u: 'steady', key: 'dice.pact.p-steady', game: 'dice', name: 'Steady Draw', what: 'Archer pact', task: 'Solve a Word in 4 guesses or fewer', go: 'word' },
      { u: 'spark', key: 'dice.pact.p-spark', game: 'dice', name: 'Spark Well', what: 'Mage pact', task: 'Finish 2 solo quests on Sundered Shores in Pip Rails', go: 'piprails' },
      { u: 'spite', key: 'dice.pact.p-spite', game: 'dice', name: 'Last Grudge', what: 'Guardian pact', task: 'Win 5 different Car Park levels in Medium or harder', go: 'carpark' },
      { u: 'bloom', key: 'dice.pact.p-bloom', game: 'dice', name: 'Late Bloom', what: 'Druid pact', task: 'Paint any 10 \u00d7 10 Nonogram picture', go: 'nonogram' },
      { u: 'marked', key: 'dice.pact.p-marked', game: 'dice', name: 'Marked Deck', what: 'Magician pact', task: 'Win a Sudoku Challenge (Assist off, 2 mistakes at most, first try)', go: 'sudoku' },
      { u: 'tally', key: 'bugpath.box.tally', game: 'bugpath', name: 'Tally', what: 'Bug Path box', task: 'Win a Hard Target Sums', go: 'target' },
      { u: 'ruler', key: 'bugpath.box.ruler', game: 'bugpath', name: 'Ruler', what: 'Bug Path box', task: 'Win a P6 or Challenge Angle Hunt or Shape Area', go: 'anglehunt', from: ['anglehunt', 'shapearea'] },
      { u: 'sparekey', key: 'bugpath.box.sparekey', game: 'bugpath', name: 'Spare Key', what: 'Bug Path box', task: 'Finish 4 solo quests on Pebble Wilds in Pip Rails', go: 'piprails' }
    ],
    CARPARK_N: 5, CARPARK_BANDS: ['medium', 'hard', 'expert'],
    // Keepsakes: stickers on a Passport page, frames; 'soon' ones are kept now and shown in their game in a later update.
    // to: where it goes for the Link Book (a game, or 'pip' for your Pip); none: the Passport.
    LOOKS: [
      { id: 'durian', name: 'Durian sticker', page: 'cards' }, { id: 'anvil', name: 'Anvil sticker', page: 'cards' },
      { id: 'crown', name: 'Crown sticker', page: 'cards' }, { id: 'star', name: 'Star sticker', page: 'cards' },
      { id: 'klsentral', name: 'KL Sentral Passport frame', frame: true }, { id: 'railpass', name: 'Rail Pass page prize', frame: true },
      { id: 'leaf', name: 'Leaf pencil for Pip Rails', soon: true, to: 'piprails' }, { id: 'banner', name: 'Banner hat for your Pip', to: 'pip' },
      { id: 'starcliff', name: 'Starcliff door frame for Pip Climb', soon: true, to: 'dice' }
    ],
    // Pip Rails solo quests (8 a world, kept by the game): prizes at 2, 4 and 8 in a world, and at all 40. One-time, outside the cap.
    RAILS: {
      my: [{ n: 2, coins: 3 }, { n: 4, look: 'durian' }, { n: 8, coins: 10, look: 'klsentral' }],
      wilds: [{ n: 2, coins: 3 }, { n: 4, open: 'sparekey' }, { n: 8, coins: 10, look: 'leaf' }],
      shores: [{ n: 2, open: 'spark' }, { n: 4, coins: 5 }, { n: 8, coins: 10, look: 'anvil' }],
      realms: [{ n: 2, coins: 3 }, { n: 4, look: 'crown' }, { n: 8, coins: 10, look: 'banner' }],
      vale: [{ n: 2, coins: 3 }, { n: 4, look: 'star' }, { n: 8, coins: 10, look: 'starcliff' }],
      kite: [{ n: 2, coins: 3 }, { n: 4, coins: 5 }, { n: 8, coins: 10 }]   // v1.238.0 Kite Coast (Phase 7.2); RAILS_ALL stays 40
    },
    RAILS_WORLD: { my: 'Malaysia', wilds: 'Pebble Wilds', shores: 'Sundered Shores', realms: 'Banner Realms', vale: 'Hollowmere Vale', kite: 'Kite Coast' },
    RAILS_ALL: { n: 40, coins: 25, look: 'railpass' }, RAILS_PER: 8,
    // Big-game milestones (Stats.link(game, key)): game.kind -> Pennies, once a key (pipswap.boss.w2). Outside the cap.
    MARKS: { 'pipswap.boss': 3, 'pipparade.boss': 3, 'bugpath.world': 5, 'dice.class': 3 },
    // Pip Farm's Trade row: pips for Pennies, once a local day (the farm takes its trade slot).
    TRADE: 2,
    // ---- Phase 3 (v1.227.0, offline-apps-design/linked-games/phase3/NOTES.md): js/link-week.js reads these.
    // Weekly Tour: 5 tasks a week from 5 different pages, picked from the ISO week key. A task matches a won Stats.record:
    // st: stats ids (or pg: any game on that page), d: the daily only, n: how many wins, x: [extra key, min, max]. go: the game page.
    TOUR: [
      { id: 'g1', page: 'grids', text: 'Win the Sudoku daily', st: ['sudoku'], d: 1, go: 'sudoku' },
      { id: 'g2', page: 'grids', text: 'Win a CalcuDoku', st: ['calcudoku'], go: 'calcudoku' },
      { id: 'g3', page: 'grids', text: 'Win a Futoshiki or Skyscrapers', st: ['futoshiki', 'skyscrapers'], go: 'futoshiki' },
      { id: 'g4', page: 'grids', text: 'Win 2 Mine Sweep games', st: ['tiptoe'], n: 2, go: 'tiptoe' },
      { id: 'p1', page: 'pics', text: 'Win the Nonogram daily', st: ['nonogram'], d: 1, go: 'nonogram' },
      { id: 'p2', page: 'pics', text: 'Solve 2 Dot Lanes', st: ['dotlanes'], n: 2, go: 'dotlanes' },
      { id: 'p3', page: 'pics', text: 'Win a Spot the Difference', st: ['spotdiff'], go: 'spotdiff' },
      { id: 'p4', page: 'pics', text: 'Win 3 Picture games', pg: 'pics', n: 3, go: 'nonogram' },
      { id: 'm1', page: 'maths', text: 'Win the Target Sums daily', st: ['target'], d: 1, go: 'target' },
      { id: 'm2', page: 'maths', text: 'Solve an Angle Hunt or Shape Area', st: ['anglehunt', 'shapearea'], go: 'anglehunt' },
      { id: 'm3', page: 'maths', text: 'Win 3 Maths games', pg: 'maths', n: 3, go: 'hidden' },
      { id: 'm4', page: 'maths', text: 'Solve a Bar Models', st: ['barmodels'], go: 'barmodels' },
      { id: 'w1', page: 'word', text: 'Solve a Word in 4 guesses or fewer', st: ['word'], x: ['guesses', 1, 4], go: 'word' },
      { id: 'w2', page: 'word', text: 'Solve a Codewords', st: ['codewords'], go: 'codewords' },
      { id: 'w3', page: 'word', text: 'Win a Word Hunt', st: ['wordhunt'], go: 'wordhunt' },
      { id: 'w4', page: 'word', text: 'Win the Middle Letter daily', st: ['hive'], d: 1, go: 'hive' },
      { id: 'c1', page: 'cards', text: 'Win a Golf deal', st: ['golf'], go: 'golf' },
      { id: 'c2', page: 'cards', text: 'Win a Klondike', st: ['klondike'], go: 'klondike' },
      { id: 'c3', page: 'cards', text: 'Win a Free Cells deal', st: ['suitsort'], go: 'suitsort' },
      { id: 'c4', page: 'cards', text: 'Beat a bot at Crazy Eights or Gin Rummy', st: ['eights', 'gin'], go: 'eights' },
      { id: 'q1', page: 'quick', text: 'Win the Car Park daily', st: ['carpark'], d: 1, go: 'carpark' },
      { id: 'q2', page: 'quick', text: 'Clear 3 Roll Brick levels', st: ['rollbrick'], n: 3, go: 'rollbrick' },
      { id: 'q3', page: 'quick', text: 'Win 3 Pip Swap levels', st: ['pipswap'], n: 3, go: 'pipswap' },
      { id: 'q4', page: 'quick', text: 'Win 2 Hem In games', st: ['fence'], n: 2, go: 'fence' },
      { id: 'a1', page: 'adventure', text: 'Win a Pip Climb run', st: ['dice'], go: 'dice' },
      { id: 'a2', page: 'adventure', text: 'Win 2 Bug Path stages', st: ['bugpath'], n: 2, go: 'bugpath' },
      { id: 'a3', page: 'adventure', text: 'Win 2 Pip Parade stages', st: ['pipparade'], n: 2, go: 'pipparade' },
      { id: 'a4', page: 'adventure', text: 'Win a Tile Crawler', st: ['tile'], go: 'tile' },
      { id: 't1', page: 'two', text: 'Beat the computer at Chess', st: ['chess'], go: 'chess' },
      { id: 't2', page: 'two', text: 'Beat the computer at Mancala', st: ['mancala'], go: 'mancala' },
      { id: 't3', page: 'two', text: 'Beat the computer at Gomoku or Animal Chess', st: ['gomoku', 'animalchess'], go: 'gomoku' },
      { id: 't4', page: 'two', text: 'Beat the computer at Chinese Chess', st: ['xiangqi'], go: 'xiangqi' },
      { id: 't5', page: 'two', text: 'Solve 3 Chinese Chess puzzles', st: ['xiangqi-puzzle'], n: 3, go: 'xiangqi' },   // v1.246.0
      { id: 't6', page: 'two', text: 'Solve 3 Chess puzzles', st: ['chess-puzzle'], n: 3, go: 'chess' }   // v1.248.0
    ],
    TOUR_N: 5, TOUR_PAY: 2, TOUR_ALL: 10, TOUR_RR: 4,
    // Day streak: a day with any win or finished game. Every STREAK_AT days: +STREAK_PAY (inside the day cap).
    STREAK_AT: 7, STREAK_PAY: 5,
    // Streak freeze: FREEZE Pennies, hold FREEZE_MAX; each saves one missed day at the next win.
    FREEZE: 8, FREEZE_MAX: 2,
    // Pip hint: HINT Pennies, HINT_BUY buys a day, hold HINT_MAX. Used in the grids with no Hint button of their own.
    HINT: 2, HINT_BUY: 3, HINT_MAX: 9, HINT_GAMES: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers'],
    // ---- Phase 4 (v1.228.0, offline-apps-design/linked-games/phase4/NOTES.md): js/link-town.js reads these.
    // Pip Town, the Pip avatar wardrobe (ids <avatar>.<slot>.<name>, the shape the Phase 5 Collection uses) and missed dailies.
    // One street a Passport page (same order), one building kind a street. name: what the lot is called.
    TOWN_KINDS: {
      grids: { kind: 'tower', name: 'Number tower' }, pics: { kind: 'gallery', name: 'Gallery' }, maths: { kind: 'school', name: 'School' },
      word: { kind: 'library', name: 'Library' }, cards: { kind: 'cardhouse', name: 'Card house' }, quick: { kind: 'arcade', name: 'Arcade' },
      adventure: { kind: 'keep', name: 'Keep' }, two: { kind: 'hall', name: 'Game hall' }
    },
    // Stages 1 Built, 2 Lit, 3 Flag: Pennies and play days needed (stage 1 also needs the game's stamp).
    TOWN_STAGES: [
      null,
      { id: 'build', name: 'Build', price: 30, days: 0 },
      { id: 'grow', name: 'Light up', price: 40, days: 5 },
      { id: 'flag', name: 'Raise the flag', price: 60, days: 12 }
    ],
    PD_MAX: 999,
    // The wardrobe. slot: hat | coat | badge. price: in the Passport shop (once). need: earned, never sold:
    //   { pd: [game ids], n } play days in those games together; { dn: n } dailies won; { stamps: n }; { pages: n }; { look: id }.
    SLOTS: ['hat', 'coat', 'badge'],
    WEAR: [
      { id: 'avatar.hat.beanie', name: 'Beanie', price: 10 },
      { id: 'avatar.hat.party', name: 'Party hat', price: 15 },
      { id: 'avatar.hat.knight', name: 'Knight helm', need: { pd: ['chess', 'xiangqi', 'animalchess'], n: 5 }, task: 'Play 5 days of Chess, Chinese Chess or Animal Chess', go: 'chess' },
      { id: 'avatar.hat.chef', name: 'Chef hat', need: { pd: ['pipfarm'], n: 5 }, task: 'Play Pip Farm on 5 days', go: 'pipfarm' },
      { id: 'avatar.hat.banner', name: 'Banner hat', need: { look: 'banner' }, task: 'Pip Rails: 8 solo quests on Banner Realms', go: 'piprails' },
      { id: 'avatar.hat.wizard', name: 'Wizard hat', need: { pd: ['word', 'hive'], n: 5 }, task: 'Play 5 days of Word or Middle Letter', go: 'word' },
      // v1.239.0 Phase 8: festival pieces. need { fest }: that festival's task (js/link-fest.js); price: the base, sold at x2 out of season.
      { id: 'avatar.hat.kite', name: 'Kite cap', fest: 'kite', need: { fest: 'kite' }, price: 20, task: 'Kite Week (1-7 Mar): 5 wins in 3 different groups', go: '' },
      { id: 'avatar.hat.lion', name: 'Lion hat', fest: 'cny', need: { fest: 'cny' }, price: 20, task: 'Chinese New Year (15 days from New Year day): win on 5 different days', go: '' },   // v1.240.0
      { id: 'avatar.hat.umbrella', name: 'Umbrella hat', fest: 'rain', need: { fest: 'rain' }, price: 20, task: 'Rain Week (1-7 Jun): 5 daily puzzle wins', go: '' },
      { id: 'avatar.coat.rain', name: 'Raincoat', price: 15 },
      { id: 'avatar.coat.lab', name: 'Lab coat', need: { pd: ['hidden', 'letters', 'target', 'barmodels', 'anglehunt', 'shapearea', 'fractions'], n: 5 }, task: 'Play 5 days of Maths games', go: 'target' },
      { id: 'avatar.coat.vest', name: 'Card vest', need: { pd: ['suitsort', 'eights', 'golf', 'spider', 'klondike', 'gin', 'pipdefenders', 'pipflip', 'piprails', 'pipatlas', 'pipdelve'], n: 5 }, task: 'Play 5 days of Card games', go: 'klondike' },
      { id: 'avatar.coat.cape', name: 'Climber\u2019s cape', need: { pd: ['dice'], n: 5 }, task: 'Play Pip Climb on 5 days', go: 'dice' },
      { id: 'avatar.coat.sailor', name: 'Sailor coat', need: { pd: ['seabattle'], n: 3 }, task: 'Play Sea Battle on 3 days', go: 'seabattle' },
      { id: 'avatar.coat.snow', name: 'Snow coat', fest: 'snow', need: { fest: 'snow' }, price: 20, task: 'Snow Week (15-21 Dec): wins in 7 different games', go: '' },
      { id: 'avatar.badge.penny', name: 'Penny badge', price: 20 },
      { id: 'avatar.badge.lantern', name: 'Lantern badge', fest: 'lantern', need: { fest: 'lantern' }, price: 20, task: 'Lantern Week (1-7 Sep): 5 card or two-player wins', go: '' },
      { id: 'avatar.badge.daily', name: 'Daily badge', need: { dn: 30 }, task: 'Win 30 daily puzzles', go: '' },
      { id: 'avatar.badge.stamp', name: 'Stamp badge', need: { stamps: 25 }, task: 'Collect 25 Passport stamps', go: '' },
      { id: 'avatar.badge.gold', name: 'Gold page', need: { pages: 1 }, task: 'Fill a Passport page', go: '' },
      { id: 'avatar.badge.brick', name: 'Brick badge', need: { pd: ['rollbrick'], n: 10 }, task: 'Play Roll Brick on 10 days', go: 'rollbrick' }
    ],
    // Missed dailies: a daily from the last LATE_DAYS days (not today) with no daily win yet. LATE Pennies, LATE_BUY a day.
    LATE: 3, LATE_BUY: 1, LATE_DAYS: 7,
    LATE_GAMES: ['sudoku', 'calcudoku', 'futoshiki', 'skyscrapers', 'target', 'nonogram', 'codewords', 'letters'],   // v1.230.0 +3
    // v1.230.0 Phase 5.1: big wins give that game's Pip Town lot a free next stage (1 a week, one held). A row: stats ids
    // and a test on the won record: ex (an extra flag), lv (the level matches), exlv (extra.level at least).
    BIG: [
      { st: ['chess', 'xiangqi', 'gomoku', 'animalchess'], ex: 'hard', text: 'a win vs Hard' },
      { st: ['mancala'], lv: /^hard$/, text: 'a win vs Hard' },
      { st: ['sudoku'], lv: /^(expert|master|extreme)/, text: 'an Expert, Master or Extreme win' },
      { st: ['dice'], exlv: 3, text: 'a run won at L3 or higher' },
      { st: ['pipparade'], lv: /^h\d+\.5$/, text: 'a Hard boss won' }
    ]
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.OGLinkData = D;
})(typeof window !== 'undefined' ? window : globalThis);
