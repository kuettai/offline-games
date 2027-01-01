// Shared game stats for every game, in one versioned localStorage key.
//   Stats.record(gameId, { result: 'win' | 'loss' | 'end', score, timeMs, level, extra, daily })
// daily: true when the game won is today's daily puzzle (the menu's Today ticks; Stats.dailyDone).
// Per game: played, won, win %, current and best day streak, best score and
// best time per level, totals of numeric `extra` values, and a distribution
// (for example Word's guesses). Every game in the menu must be registered at
// the bottom of this file (tests/logic.test.js checks it).
(function (root) {
  'use strict';
  var KEY = 'og.stats.v1';
  var REG = [];
  var store = null;  // localStorage, or a stand-in set by tests

  function ls() {
    if (store) return store;
    try { return root.localStorage || null; } catch (e) { return null; }
  }

  // Local calendar day 'YYYY-MM-DD'.
  function dayKey(d) {
    d = d || new Date();
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
  }
  function dayBefore(key) {
    var p = key.split('-');
    return dayKey(new Date(+p[0], +p[1] - 1, +p[2] - 1));
  }

  function blank() { return { played: 0, won: 0, streak: 0, bestStreak: 0, lastDay: null, best: {}, sums: {}, dist: {} }; }

  function readAll() {
    var s = ls(), data = null;
    try { data = s && JSON.parse(s.getItem(KEY)); } catch (e) { data = null; }
    if (!data || data.v !== 1 || typeof data.games !== 'object' || !data.games) data = { v: 1, games: {} };
    if (migrate(data, s)) writeAll(data);
    return data;
  }
  function writeAll(data) {
    var s = ls();
    try { if (s) s.setItem(KEY, JSON.stringify(data)); } catch (e) { /* storage full or blocked */ }
  }
  function game(data, id) {
    var g = data.games[id], b = blank();
    if (!g || typeof g !== 'object') g = data.games[id] = b;
    for (var k in b) if (!(k in g)) g[k] = b[k];
    return g;
  }

  // Older builds kept their own bests: Sudoku times in og.sudoku.best
  // ({ level: ms }), 2048 score in og.2048.best. Those games still write them,
  // so merge on every read (best of both); nothing is ever lost.
  var LEGACY = {
    sudoku: { key: 'og.sudoku.best', merge: function (g, raw) {
      var o = JSON.parse(raw), ch = false;
      if (!o || typeof o !== 'object') return false;
      for (var lv in o) {
        var ms = +o[lv];
        if (!(ms > 0)) continue;
        var b = g.best[lv] || (g.best[lv] = {});
        if (!(b.timeMs > 0) || ms < b.timeMs) { b.timeMs = ms; ch = true; }
      }
      return ch;
    } },
    '2048': { key: 'og.2048.best', merge: function (g, raw) {
      var n = parseInt(raw, 10);
      if (!(n > 0)) return false;
      var b = g.best.all || (g.best.all = {});
      if (!(b.score >= n)) { b.score = n; return true; }
      return false;
    } }
  };
  function migrate(data, s) {
    if (!s) return false;
    var ch = false;
    for (var id in LEGACY) {
      var raw = null;
      try { raw = s.getItem(LEGACY[id].key); } catch (e) { raw = null; }
      if (raw == null) continue;
      try { if (LEGACY[id].merge(game(data, id), raw)) ch = true; } catch (e) { /* bad legacy value: skip */ }
    }
    return ch;
  }

  function reg(id) {
    for (var i = 0; i < REG.length; i++) if (REG[i].id === id) return REG[i];
    return null;
  }

  // Returns { newBestScore, newBestTime, stats } so a game can say "new best".
  function record(id, r, now) {
    r = r || {};
    var result = r.result === 'win' || r.result === 'loss' ? r.result : 'end';
    var data = readAll(), g = game(data, id), out = { newBestScore: false, newBestTime: false };
    var today = dayKey(now || new Date());
    g.played++;
    if (result === 'win') g.won++;
    // Day streak: days in a row with a win (or a finished game, for games
    // without wins). A loss ends it.
    if (result === 'loss') {
      g.streak = 0;
      g.lastDay = null;
    } else if (g.lastDay !== today) {
      g.streak = g.lastDay === dayBefore(today) ? g.streak + 1 : 1;
      g.lastDay = today;
    } else if (!g.streak) {
      g.streak = 1;
    }
    if (g.streak > g.bestStreak) g.bestStreak = g.streak;
    if (r.daily && result === 'win') g.dailyDay = today;
    var lv = r.level != null ? String(r.level) : 'all';
    var b = g.best[lv] || (g.best[lv] = {});
    if (typeof r.score === 'number' && isFinite(r.score) && !(b.score >= r.score)) {
      out.newBestScore = r.score > 0;
      b.score = r.score;
      if (result === 'win' && out.newBestScore) b.at = today;   // v1.252.0 History: the day of a best (older bests have none)
    }
    // A time only counts when the game was won (or has no wins at all).
    if (result !== 'loss' && r.timeMs > 0 && !(b.timeMs > 0 && b.timeMs <= r.timeMs)) {
      out.newBestTime = true;
      b.timeMs = r.timeMs;
      if (result === 'win') b.at = today;
    }
    if (!Object.keys(b).length) delete g.best[lv];
    var ex = r.extra || {};
    // A flag (true) counts games: e.g. Sudoku { assist: true } -> sums.assist = games played with Assist on.
    for (var k in ex) {
      var x = ex[k] === true ? 1 : ex[k];
      if (typeof x === 'number' && isFinite(x)) g.sums[k] = (g.sums[k] || 0) + x;
    }
    var def = reg(id);
    // maxes: the highest value of an extra on a win (Pip Climb: best danger level won).
    if (def && def.maxes && result === 'win') def.maxes.forEach(function (m) {
      if (typeof ex[m.key] !== 'number') return;
      var mx = g.max || (g.max = {});
      if (!(mx[m.key] >= ex[m.key])) mx[m.key] = ex[m.key];
    });
    if (def && def.dist && result === 'win' && typeof ex[def.dist.key] === 'number') {
      var dk = String(ex[def.dist.key]);
      g.dist[dk] = (g.dist[dk] || 0) + 1;
    }
    writeAll(data);
    out.stats = summary(id, now);
    // v1.223.0 Linked games: the Passport hears every game here (js/link.js); a page shows what came on 'oglink'.
    // v1.251.3 game first: on a game page the Passport files load after the game (tools/defer-meta.js). A record made before they
    // have run is paid once they have (DOMContentLoaded); the page hears 'oglink' then.
    function pay() {
      try {
        var L = root.OGLink, paid = L && ls() ? L.note(ls(), id, r, now) : null;
        if (paid) { out.link = paid; if (root.dispatchEvent && typeof CustomEvent === 'function') root.dispatchEvent(new CustomEvent('oglink', { detail: paid })); }
      } catch (e) { /* the Passport never breaks a game */ }
    }
    if (metaWait()) root.document.addEventListener('DOMContentLoaded', pay); else pay();
    // v1.230.0 every finished game: 'ogrecord' (js/look-row.js ends a Try it once today here)
    try { if (root.dispatchEvent && typeof CustomEvent === 'function') root.dispatchEvent(new CustomEvent('ogrecord', { detail: { id: id, result: result } })); } catch (e) { /* never breaks a game */ }
    return out;
  }

  // True while the page's Passport files (js/link.js, loaded after the game: tools/defer-meta.js) have not run yet.
  function metaWait() {
    var d = root.document;
    return !root.OGLink && !!d && d.readyState !== 'complete' && !!d.querySelector && !!d.querySelector('script[src$="js/link.js"]');
  }

  // v1.226.0 Linked games Phase 2: a game's one-line hook for a milestone (Stats.link('pipswap', 'boss.w2')), the Pip Farm
  // Trade row ('pipfarm', 'trade') and a Pip Rails solo quest ('piprails', 'q.shores.q3'). js/link.js pays it once; the
  // page hears 'oglink' like a record. Returns what it paid or null. Never breaks a game.
  function link(game, key, now) {
    if (metaWait()) { root.document.addEventListener('DOMContentLoaded', function () { link(game, key, now); }); return null; }
    try {
      var L = root.OGLink, paid = L && ls() ? L.mark(ls(), game, key, now) : null;
      if (paid && root.dispatchEvent && typeof CustomEvent === 'function') root.dispatchEvent(new CustomEvent('oglink', { detail: paid }));
      return paid;
    } catch (e) { return null; }
  }

  // Numbers for display. `streak` is 0 once a whole day has passed with no win.
  function summary(id, now) {
    var g = game(readAll(), id), today = dayKey(now || new Date());
    var live = g.lastDay === today || g.lastDay === dayBefore(today);
    return {
      played: g.played, won: g.won,
      winPct: g.played ? Math.round(100 * g.won / g.played) : 0,
      streak: live ? g.streak : 0, bestStreak: g.bestStreak,
      best: g.best, sums: g.sums, dist: g.dist, max: g.max || {}
    };
  }

  // True when today's daily puzzle of this game was solved (Stats.record with daily: true).
  function dailyDone(id, now) {
    var g = readAll().games[id];
    return !!(g && g.dailyDay && g.dailyDay === dayKey(now || new Date()));
  }

  function reset(id) {
    var data = readAll(), s = ls();
    delete data.games[id];
    if (LEGACY[id] && s) { try { s.removeItem(LEGACY[id].key); } catch (e) { /* ignore */ } }
    writeAll(data);
  }

  // def: { id, name, href, fields: [id or {id, label}], best: 'time'|'score',
  //        levels: [{ id, label }], sums: [{ key, label }], dist: { key, max, label },
  //        split: { suffix, label, main } (a second best column: level id + suffix) }
  function register(def) {
    if (!def || !def.id || reg(def.id)) throw new Error('Stats.register: missing or duplicate id');
    REG.push(def);
  }

  var Stats = {
    KEY: KEY, record: record, link: link, summary: summary, reset: reset, register: register,
    games: function () { return REG.slice(); }, get: reg, dayKey: dayKey, dailyDone: dailyDone,
    _setStorage: function (s) { store = s; }  // tests only
  };

  // ---- every game registers here ----
  // Field ids: played, won, winPct, streak, bestStreak. A label can be overridden.
  register({
    id: 'sudoku', name: 'Sudoku', href: 'games/sudoku/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time',
    levels: [{ id: 'easy', label: 'Easy' }, { id: 'medium', label: 'Medium' }, { id: 'khard', label: 'Hard' },
      { id: 'expert', label: 'Expert' }, { id: 'master', label: 'Master' }, { id: 'extreme', label: 'Extreme' },
      { id: 'hard', label: 'Classic hard' }, { id: 'cross', label: 'Cross' }],   // v1.233.0 Cross (Linked games Phase 7)
    // v1.20.0: helped games keep their own best times, as level '<id>-assist' (Sudoku.bestKey).
    // v1.347.0: helped = a Next trick or Pip hint; Assist shading alone is a plain win (labels only changed here).
    split: { suffix: '-assist', label: 'Helped', main: 'Normal' },
    sums: [{ key: 'assist', label: 'Solved with hints' }, { key: 'hints', label: 'Pip hints used' }]
  });
  register({
    id: '2048', name: '2048', href: 'games/2048/',
    fields: ['played', { id: 'won', label: 'Reached 2048' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Best score' }]
  });
  register({
    id: 'word', name: 'Word', href: 'games/word/',
    fields: ['played', 'winPct', 'streak', 'bestStreak'],
    best: null,
    dist: { key: 'guesses', max: 6, label: 'Guesses' }
  });
  register({
    id: 'snake', name: 'Snake', href: 'games/snake/',
    fields: ['played', 'streak', 'bestStreak'],
    best: 'score',
    levels: [{ id: 'slow', label: 'Slow' }, { id: 'normal', label: 'Normal' }, { id: 'fast', label: 'Fast' }],
    sums: [{ key: 'apples', label: 'Apples eaten' }]
  });
  // Tack Wheel: one record per level cleared (a miss is not a loss); best = the highest level cleared.
  register({
    id: 'tackwheel', name: 'Tack Wheel', href: 'games/tackwheel/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'tries', label: 'Tries' }, { key: 'tacks', label: 'Tacks placed' }, { key: 'daily', label: 'Daily clears' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  });
  // Spot the Difference: one record per picture cleared; best time per style and for the Daily.
  register({
    id: 'spotdiff', name: 'Spot the Difference', href: 'games/spotdiff/',
    fields: [{ id: 'played', label: 'Pictures cleared' }, 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'ink', label: 'Ink Sketch' }, { id: 'ht', label: 'Halftone Line' }, { id: 'fl', label: 'Flat' }, { id: 'oc', label: 'Outlined Cartoon' },
      { id: 'bp', label: 'Bold Pop' }, { id: 'li', label: 'Line Interior' }, { id: 'fb', label: 'Flat with Black' }, { id: 'daily', label: 'Daily' }],
    sums: [{ key: 'found', label: 'Differences found' }, { key: 'wrong', label: 'Wrong taps' }, { key: 'hints', label: 'Hints used' }, { key: 'daily', label: 'Daily clears' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  });
  // Pip Swap: one record per level won or lost (moves ran out); best = the longest chain; stars, Daily wins and
  // leftover moves turned into Zips summed.
  register({
    id: 'pipswap', name: 'Pip Swap', href: 'games/pipswap/',
    fields: [{ id: 'played', label: 'Levels played' }, { id: 'won', label: 'Levels won' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'chain', label: 'Best chain' }],
    sums: [{ key: 'stars', label: 'Stars won' }, { key: 'daily', label: 'Daily wins' }, { key: 'zips', label: 'Leftover Zips' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  });
  // Pip Picnic: one record per level cleared (getting stuck is not a loss); best = the highest level cleared.
  register({
    id: 'pippicnic', name: 'Pip Picnic', href: 'games/pippicnic/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'taps', label: 'Nests tapped' }, { key: 'undos', label: 'Undos' }]
  });
  // Roll Brick: one record per level cleared (a fall is not a loss); best = the highest level cleared.
  register({
    id: 'rollbrick', name: 'Roll Brick', href: 'games/rollbrick/',
    fields: [{ id: 'played', label: 'Levels cleared' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Highest level cleared' }],
    sums: [{ key: 'moves', label: 'Moves' }, { key: 'falls', label: 'Falls' }, { key: 'daily', label: 'Daily clears' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  });
  // Chess: one record per finished game. Against the computer a win is a win, a loss a loss.
  register({
    id: 'chess', name: 'Chess', href: 'games/chess/',
    fields: ['played'],
    best: null,
    sums: [{ key: 'white', label: 'White wins' }, { key: 'black', label: 'Black wins' }, { key: 'draws', label: 'Draws' },
      { key: 'easy', label: 'Beat the computer, Easy' }, { key: 'medium', label: 'Beat the computer, Medium' }, { key: 'hard', label: 'Beat the computer, Hard' }]
  });
  // v1.248.0 Chess puzzles (games/chess/puzzles.html): one game in the menu, its own counts here.
  register({
    id: 'chess-puzzle', name: 'Chess puzzles', href: 'games/chess/puzzles.html',
    fields: ['played', { id: 'won', label: 'Solved' }, 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'stars', label: 'Stars won' }, { key: 'hints', label: 'Hints used' }, { key: 'wrong', label: 'Wrong moves' }, { key: 'shown', label: 'Answers shown' }]
  });
  register({
    id: 'xiangqi', name: 'Chinese Chess', href: 'games/xiangqi/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'all', label: 'Longest game (moves)' }],
    sums: [{ key: 'red', label: 'Red wins' }, { key: 'black', label: 'Black wins' }, { key: 'draws', label: 'Draws' },
      { key: 'easy', label: 'Beat the computer, Easy' }, { key: 'medium', label: 'Beat the computer, Medium' }, { key: 'hard', label: 'Beat the computer, Hard' }]
  });
  // v1.246.0 Chinese Chess puzzles (games/xiangqi/puzzles.html): one game in the menu, its own counts here.
  register({
    id: 'xiangqi-puzzle', name: 'Chinese Chess puzzles', href: 'games/xiangqi/puzzles.html',
    fields: ['played', { id: 'won', label: 'Solved' }, 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'stars', label: 'Stars won' }, { key: 'hints', label: 'Hints used' }, { key: 'wrong', label: 'Wrong moves' }, { key: 'shown', label: 'Answers shown' }]
  });
  register({
    id: 'animalchess', name: 'Animal Chess', href: 'games/animalchess/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'all', label: 'Longest game (moves)' }],
    sums: [{ key: 'red', label: 'Red wins' }, { key: 'blue', label: 'Blue wins' }, { key: 'draws', label: 'Draws' },
      { key: 'easy', label: 'Beat the computer, Easy' }, { key: 'medium', label: 'Beat the computer, Medium' }, { key: 'hard', label: 'Beat the computer, Hard' }]
  });
  register({
    id: 'stacktac', name: 'Cup Cover', href: 'games/stacktac/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'all', label: 'Longest game, 3 x 3 (moves)' }, { id: 'big', label: 'Longest game, 4 x 4 (moves)' }],
    sums: [{ key: 'p1', label: 'Player 1 wins' }, { key: 'p2', label: 'Player 2 wins' }, { key: 'draws', label: 'Draws' }]
  });
  register({
    id: 'fivemoves', name: 'Five Moves', href: 'games/fivemoves/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'all', label: 'Longest game (moves)' }],
    sums: [{ key: 'p1', label: 'Player 1 wins' }, { key: 'p2', label: 'Player 2 wins' }, { key: 'draws', label: 'Draws' }]
  });
  // Sea Battle: score = the winner's accuracy % (higher is better), per fleet; vs computer only your wins set it.
  // Average shots to win = winShots / sinkWins (the game's end screen shows it; the Stats page has no averages).
  register({
    id: 'seabattle', name: 'Sea Battle', href: 'games/seabattle/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'classic', label: 'Best accuracy %, 10 × 10' }, { id: 'small', label: 'Best accuracy %, 8 × 8' },
      { id: 'tiny', label: 'Best accuracy %, 5 × 5 Classic' }],
    sums: [{ key: 'p1', label: 'Player 1 wins' }, { key: 'p2', label: 'Player 2 wins' },
      { key: 'sinkWins', label: 'Wins by sinking the fleet' }, { key: 'winShots', label: 'Shots in those wins' },
      { key: 'cpuEasy', label: 'Games vs computer, Easy' }, { key: 'cpuEasyWin', label: 'Wins vs computer, Easy' },
      { key: 'cpuFair', label: 'Games vs computer, Fair' }, { key: 'cpuFairWin', label: 'Wins vs computer, Fair' },
      { key: 'cpuSharp', label: 'Games vs computer, Sharp' }, { key: 'cpuSharpWin', label: 'Wins vs computer, Sharp' },
      { key: 'special', label: 'Special weapons games' }, { key: 'tiny', label: '5 × 5 Classic games' }, { key: 'salvo', label: 'Salvo games' },
      { key: 'again', label: 'Hit = shoot again games' }, { key: 'pity', label: 'Pity games' },
      { key: 'air', label: 'Air strikes' }, { key: 'scout', label: 'Scout planes' }, { key: 'cross', label: 'Cross bombs' }, { key: 'gun', label: 'Big gun shots' },
      { key: 'twin', label: 'Twin shots' }, { key: 'xbomb', label: 'X bombs' }, { key: 'radar', label: 'Radar scans' }, { key: 'sonar', label: 'Sonar scans' },
      { key: 'torpedo', label: 'Torpedoes' }, { key: 'depth', label: 'Depth charges' },
      { key: 'bomber', label: 'Bombers' }, { key: 'tbomber', label: 'Torpedo bombers' }, { key: 'atomic', label: 'Atomic bombs' },
      { key: 'dive', label: 'Dive bombs' }, { key: 'sub', label: 'Sub strikes' },
      { key: 'defenses', label: 'Games with defenses' }, { key: 'defTrig', label: 'Defenses set off' },
      { key: 'defNull', label: 'Attacks stopped by a defense' }, { key: 'defShot', label: 'Defenses destroyed' }]
  });
  // Map Rivals: score = the biggest empire (most cities the winner held), per map size.
  // Average turns = turns / played (the game's end screen shows it).
  register({
    id: 'kingdoms', name: 'Map Rivals', href: 'games/kingdoms/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'small', label: 'Biggest empire (cities), 11 × 11' }, { id: 'medium', label: 'Biggest empire (cities), 14 × 14' }],
    sums: [{ key: 'p1', label: 'Player 1 wins' }, { key: 'p2', label: 'Player 2 wins' }, { key: 'draws', label: 'Draws' },
      { key: 'turns', label: 'Turns played' }, { key: 'capital', label: 'Wins by taking the capital' }]
  });
  // Mancala: score = the most seeds in a store (two players: the winner's; vs computer: yours).
  register({
    id: 'mancala', name: 'Mancala', href: 'games/mancala/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'two', label: 'Most seeds, two players' }, { id: 'easy', label: 'Most seeds vs Easy' }, { id: 'hard', label: 'Most seeds vs Hard' }],
    sums: [{ key: 'p1', label: 'Player 1 wins' }, { key: 'p2', label: 'Player 2 wins' }, { key: 'cpuWin', label: 'Wins vs the computer' },
      { key: 'cpuLoss', label: 'Losses vs the computer' }, { key: 'draws', label: 'Draws' }]
  });
  // Gomoku: score = the moves in a game (longest game).
  register({
    id: 'gomoku', name: 'Gomoku', href: 'games/gomoku/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'all', label: 'Longest game (moves)' }],
    sums: [{ key: 'black', label: 'Black wins' }, { key: 'white', label: 'White wins' }, { key: 'draws', label: 'Draws' },
      { key: 'easy', label: 'Beat the computer, Easy' }, { key: 'medium', label: 'Beat the computer, Medium' }, { key: 'hard', label: 'Beat the computer, Hard' }]
  });
  // Reversi (games/reversi/): score = the winner's discs (two players), your discs (vs the computer).
  register({
    id: 'reversi', name: 'Reversi', href: 'games/reversi/',
    fields: ['played'],
    best: 'score', levels: [{ id: 'two', label: 'Most discs, two players' }, { id: 'easy', label: 'Most discs vs Easy' },
      { id: 'medium', label: 'Most discs vs Medium' }, { id: 'hard', label: 'Most discs vs Hard' }],
    sums: [{ key: 'black', label: 'Black wins' }, { key: 'white', label: 'White wins' }, { key: 'draws', label: 'Draws' },
      { key: 'easy', label: 'Beat the computer, Easy' }, { key: 'medium', label: 'Beat the computer, Medium' }, { key: 'hard', label: 'Beat the computer, Hard' }]
  });
  // Pip Porch: talk cards, no wins or scores. A finished talk is level 'pass' or 'face', a journal day 'journal'.
  register({
    id: 'porch', name: 'Pip Porch', href: 'games/porch/',
    fields: ['played'],
    sums: [{ key: 'talks', label: 'Talks finished' }, { key: 'cards', label: 'Cards answered' }, { key: 'journal', label: 'Journal days' }, { key: 'notes', label: 'Journal notes saved' }]
  });
  // Pip Climb: a run won = the Bone King beaten; best score over all runs.
  register({
    id: 'dice', name: 'Pip Climb', href: 'games/dice/',
    fields: ['played', { id: 'won', label: 'Runs won' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Best score' }],
    sums: [{ key: 'rooms', label: 'Rooms cleared' }, { key: 'foes', label: 'Foes beaten' }, { key: 'bosses', label: 'Bosses beaten' }, { key: 'daily', label: 'Daily runs' },
      { key: 'win_sword', label: 'Wins with Sword' }, { key: 'win_dual', label: 'Wins with Dual Swords' }, { key: 'win_long', label: 'Wins with Long Sword' }, { key: 'win_fire', label: 'Wins with Fire Sword' },
      { key: 'win_warrior', label: 'Wins as Warrior' }, { key: 'win_archer', label: 'Wins as Archer' }, { key: 'win_short', label: 'Wins with Short Bow' },
      { key: 'win_longbow', label: 'Wins with Long Bow' }, { key: 'win_cross', label: 'Wins with Crossbow' }, { key: 'win_acid', label: 'Wins with Acid Bow' },
      { key: 'firstwin', label: 'First wins with a new weapon (+Pips)' }],
    maxes: [{ key: 'level', label: 'Best level won' }]
  });
  // Tile Crawler: a run won = the Keeper beaten on floor 8; best score; deepest floor is on the game's cover.
  register({
    id: 'tile', name: 'Tile Crawler', href: 'games/tile/',
    fields: ['played', { id: 'won', label: 'Runs to the bottom' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Best score' }],
    sums: [{ key: 'floors', label: 'Floors cleared' }, { key: 'kills', label: 'Foes beaten' }, { key: 'daily', label: 'Daily runs' }]
  });

  // Pip Rails: a game = 4 lines scored on this phone; best per mode (a flip-only host scores nothing).
  register({
    id: 'piprails', name: 'Pip Rails', href: 'games/piprails/',
    fields: ['played', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Best score' }, { id: 'solo', label: 'Best solo score' }],
    sums: [{ key: 'junctions', label: 'Junctions built' }, { key: 'goals', label: 'Goals met' }]
  });

  // Pip Delve: a game = one dungeon; best score per mode (Normal, Easy, Daily on Easy rules, Hard Daily); rooms seen.
  register({
    id: 'pipdelve', name: 'Pip Delve', href: 'games/pipdelve/',
    fields: ['played', { id: 'won', label: 'Wins' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'normal', label: 'Normal' }, { id: 'easy', label: 'Easy' }, { id: 'daily', label: 'Daily' }, { id: 'dailyhard', label: 'Hard Daily' }],
    sums: [{ key: 'rooms', label: 'Rooms' }]
  });

  // Pip Atlas: a game = 4 seasons on this phone; a solo win = its target beaten; best per mode (a host scores nothing).
  register({
    id: 'pipatlas', name: 'Pip Atlas', href: 'games/pipatlas/',
    fields: ['played', { id: 'won', label: 'Solo targets beaten' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Best score' }, { id: 'solo', label: 'Best solo score' }],
    sums: [{ key: 'coins', label: 'Coins won' }, { key: 'daily', label: 'Daily maps beaten' }]
  });

  // Pip Hatchery: a game = 3 seasons on this phone; a solo win = its target beaten; table and pass games record 'end'.
  register({
    id: 'piphatchery', name: 'Pip Hatchery', href: 'games/piphatchery/',
    fields: ['played', { id: 'won', label: 'Solo targets beaten' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'solo', label: 'Best solo score' }, { id: 'pass', label: 'Best pass the phone' }, { id: 'table', label: 'Best at a table' }],
    sums: [{ key: 'beasts', label: 'Beasts hatched' }, { key: 'daily', label: 'Daily parks beaten' }, { key: 'table', label: 'Table games' }]
  });

  // Pip Bricks (games/pipbricks/): Levels = a win per level cleared (best = highest level), a loss when out of lives;
  // Rising = an 'end' with its score.
  register({
    id: 'pipbricks', name: 'Pip Bricks', href: 'games/pipbricks/',
    fields: ['played', { id: 'won', label: 'Levels cleared' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'levels', label: 'Highest level cleared' }, { id: 'rise', label: 'Best Rising score' }],
    sums: [{ key: 'bricks', label: 'Blocks broken' }]
  });

  // Pip Burrow: a win = out of the exit; best score per run; sums: deaths, foes, rooms.
  register({
    id: 'pipburrow', name: 'Pip Burrow', href: 'games/pipburrow/',
    fields: ['played', { id: 'won', label: 'Mazes escaped' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'all', label: 'Best score' }],
    sums: [{ key: 'rooms', label: 'Rooms seen' }, { key: 'foes', label: 'Foes beaten' }, { key: 'deaths', label: 'Falls' }]
  });

  // Bug Path: one record per run (a map held = a win); best = most lives kept on each map.
  register({
    id: 'bugpath', name: 'Bug Path', href: 'games/bugpath/',
    fields: ['played', { id: 'won', label: 'Stages held' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'map1', label: 'Switchback: most lives kept' }, { id: 'map2', label: 'Spiral: most lives kept' }, { id: 'map3', label: 'Two Gates: most lives kept' },
      { id: 'map4', label: 'Margin: most lives kept' }, { id: 'map5', label: 'Staple Run: most lives kept' },
      { id: 'map6', label: 'Lawn: most lives kept' }, { id: 'map7', label: 'Flower Bed: most lives kept' }, { id: 'map8', label: 'Pond Edge: most lives kept' },
      { id: 'map9', label: 'Hose Line: most lives kept' }, { id: 'map10', label: 'Mole Hill: most lives kept' },
      { id: 'map11', label: 'Counter: most lives kept' }, { id: 'map12', label: 'Sink: most lives kept' }, { id: 'map13', label: 'Stove: most lives kept' },
      { id: 'map14', label: 'Pantry: most lives kept' }, { id: 'map15', label: 'Big Kitchen: most lives kept' },
      { id: 'map16', label: 'Trunk Room: most lives kept' }, { id: 'map17', label: 'Rafters: most lives kept' }, { id: 'map18', label: 'Old Rug: most lives kept' },
      { id: 'map19', label: 'Chimney: most lives kept' }, { id: 'map20', label: 'Spider Loft: most lives kept' },
      { id: 'map21', label: 'Oil Stain: most lives kept' }, { id: 'map22', label: 'Tool Wall: most lives kept' }, { id: 'map23', label: 'Car Bay: most lives kept' },
      { id: 'map24', label: 'Paint Shelf: most lives kept' }, { id: 'map25', label: 'Big Garage: most lives kept' },
      { id: 'map26', label: 'Gutter Run: most lives kept' }, { id: 'map27', label: 'Skylight: most lives kept' }, { id: 'map28', label: 'Slate Cross: most lives kept' },
      { id: 'map29', label: 'Weather Vane: most lives kept' }, { id: 'map30', label: 'Storm Roof: most lives kept' }],
    sums: [{ key: 'waves', label: 'Waves held' }, { key: 'kills', label: 'Bugs stopped' }]
  });

  // Hem In: a win = the runner fenced in; best time per level; fewest fences is on the game's end box.
  register({
    id: 'fence', name: 'Hem In', href: 'games/fence/',
    fields: ['played', { id: 'won', label: 'Hemmed in' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'easy', label: 'Easy' }, { id: 'hard', label: 'Hard' }],
    sums: [{ key: 'fences', label: 'Fences placed' }, { key: 'daily', label: 'Daily boards' }]
  });

  // Car Park: every finish is a win; best time per band; stars and hints summed.
  register({
    id: 'carpark', name: 'Car Park', href: 'games/carpark/',
    fields: [{ id: 'won', label: 'Lots cleared' }, 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'easy', label: 'Easy' }, { id: 'medium', label: 'Medium' }, { id: 'hard', label: 'Hard' }, { id: 'expert', label: 'Expert' }, { id: 'daily', label: 'Daily' }],
    sums: [{ key: 'stars', label: 'Stars won' }, { key: 'hints', label: 'Hints used' }, { key: 'daily', label: 'Daily lots' }]
  });

  // Pip Farm: an idle game with no end; one record per replant (a finished field): best field, seeds.
  register({
    id: 'pipfarm', name: 'Pip Farm', href: 'games/pipfarm/',
    fields: [{ id: 'played', label: 'Replants' }],
    best: 'score', levels: [{ id: 'all', label: 'Best field (pips)' }],
    sums: [{ key: 'seeds', label: 'Seeds earned' }]
  });

  // Pip Rows: a solo game is won with the top score (a tie counts); best score per bot skill. Pass the phone: 'end'.
  register({
    id: 'piprows', name: 'Pip Rows', href: 'games/piprows/',
    fields: ['played', 'won', 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'easy', label: 'Best score vs Easy' }, { id: 'fair', label: 'Best score vs Fair' }, { id: 'sharp', label: 'Best score vs Sharp' }, { id: 'table', label: 'Top score, pass the phone' }],
    sums: [{ key: 'win_easy', label: 'Wins vs Easy' }, { key: 'win_fair', label: 'Wins vs Fair' }, { key: 'win_sharp', label: 'Wins vs Sharp' },
      { key: 'locks', label: 'Rows you locked' }, { key: 'misses', label: 'Misses' }, { key: 'table', label: 'Pass-the-phone games' }, { key: 'daily', label: 'Daily games' }]
  });

  register({
    id: 'letters', name: 'Letter Sums', href: 'games/letters/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time',
    levels: [{ id: 'l1', label: 'Level 1' }, { id: 'l2', label: 'Level 2' }, { id: 'l3', label: 'Level 3' }, { id: 'l4', label: 'Level 4' }],
    sums: [{ key: 'hints', label: 'Hints used' }]
  });
  // Free Cells: best time; moves = moves made in won deals.
  register({
    id: 'suitsort', name: 'Free Cells', href: 'games/suitsort/',
    fields: ['played', { id: 'won', label: 'Sorted' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'all', label: 'Best time' }]
  });
  // Crazy Eights: one record per finished game. Against the computer a win is a win; 2 players just count.
  register({
    id: 'eights', name: 'Crazy Eights', href: 'games/eights/',
    fields: ['played', { id: 'won', label: 'Won vs computer' }, 'winPct', 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'easy', label: 'Beat the computer, Easy' }, { key: 'medium', label: 'Beat the computer, Medium' }, { key: 'hard', label: 'Beat the computer, Hard' }, { key: 'two', label: '2-player games' }]
  });
  // Golf: a win is a deal cleared. Lower scores are better, so the game keeps its own best score.
  register({
    id: 'golf', name: 'Golf', href: 'games/golf/',
    fields: ['played', { id: 'won', label: 'Cleared' }, 'winPct', 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'cleared', label: 'Cards cleared' }, { key: 'hints', label: 'Hints used' }, { key: 'nine', label: '9-hole games' }]
  });
  // Spider: best score per level (1, 2 or 4 suits); hints used.
  register({
    id: 'spider', name: 'Spider', href: 'games/spider/',
    fields: ['played', { id: 'won', label: 'Won' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 's1', label: '1 suit' }, { id: 's2', label: '2 suits' }, { id: 's4', label: '4 suits' }, { id: 'two', label: 'Red & Black' }],   // v1.238.0 the Red & Black mode
    sums: [{ key: 'hints', label: 'Hints used' }]
  });
  // Klondike: best time per draw mode; moves = moves made in won deals.
  register({
    id: 'klondike', name: 'Klondike', href: 'games/klondike/',
    fields: ['played', 'won', 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'd1', label: 'Draw 1' }, { id: 'd3', label: 'Draw 3' }]
  });
  // Gin Rummy: one record per finished game. Against the computer a win or a loss at its level; best = winning margin.
  register({
    id: 'gin', name: 'Gin Rummy', href: 'games/gin/',
    fields: ['played', { id: 'won', label: 'Won vs computer' }, 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'easy', label: 'Best win, Easy' }, { id: 'medium', label: 'Best win, Medium' }, { id: 'hard', label: 'Best win, Hard' }],
    sums: [{ key: 'easyW', label: 'Won vs Easy' }, { key: 'easyL', label: 'Lost vs Easy' }, { key: 'mediumW', label: 'Won vs Medium' }, { key: 'mediumL', label: 'Lost vs Medium' },
      { key: 'hardW', label: 'Won vs Hard' }, { key: 'hardL', label: 'Lost vs Hard' }, { key: 'two', label: 'Two-player games' },
      { key: 'hands', label: 'Hands won' }, { key: 'gins', label: 'Gins' }, { key: 'undercuts', label: 'Undercuts' }]
  });
  // Pip Flip: one record per finished game with a person in it. Against bots a win is a person winning; level = the
  // hardest bot. All-person games just count (table).
  register({
    id: 'pipflip', name: 'Pip Flip', href: 'games/pipflip/',
    fields: ['played', { id: 'won', label: 'Won vs bots' }, 'winPct', 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'easy', label: 'Beat Easy bots' }, { key: 'medium', label: 'Beat Medium bots' }, { key: 'hard', label: 'Beat Hard bots' }, { key: 'table', label: 'All-person games' }, { key: 'sevens', label: 'Seven rows' }]
  });
  // Pip Defenders: a win beats the villain's last stage; level = mode (std, exp); sums count wins per hero.
  register({
    id: 'pipdefenders', name: 'Pip Defenders', href: 'games/pipdefenders/',
    fields: ['played', { id: 'won', label: 'Villains beaten' }, 'winPct', 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'tin', label: 'Wins as Tin Knight' }, { key: 'ninja', label: 'Wins as Fold Ninja' }, { key: 'witch', label: 'Wins as Kitchen Witch' }, { key: 'expert', label: 'Expert wins' }]
  });
  // Pip Star Crew (try-out): one record per chapter cleared; best = the lead hero's level at the end.
  register({
    id: 'pipstarcrew', name: 'Pip Star Crew', href: 'games/pipstarcrew/',
    fields: [{ id: 'played', label: 'Chapters cleared' }],
    best: 'score', levels: [{ id: 'all', label: 'Level at the end' }]
  });
  // Pip Ember & Ribbon: one record per chapter cleared; best = the lead hero's level at the end.
  register({
    id: 'pipribbon', name: 'Pip Ember & Ribbon', href: 'games/pipribbon/',
    fields: [{ id: 'played', label: 'Chapters cleared' }],
    best: 'score', levels: [{ id: 'all', label: 'Level at the end' }]
  });
  // Pip Knights24: one record per chapter cleared; best = the lead hero's level at the end.
  register({
    id: 'pipknights24', name: 'Pip Knights24', href: 'games/pipknights24/',
    fields: [{ id: 'played', label: 'Chapters cleared' }],
    best: 'score', levels: [{ id: 'all', label: 'Level at the end' }]
  });
  // Pip Swirl: a fight is a win or a loss (level = the place id); a quest is an 'end' (level quest).
  register({
    id: 'pipswirl', name: 'Pip Swirl', href: 'games/pipswirl/',
    fields: ['played', { id: 'won', label: 'Fights won' }, 'winPct', 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'firstClears', label: 'First clears' }, { key: 'stars', label: 'Stars earned' }, { key: 'combos8', label: 'Fights with an 8+ combo' }, { key: 'quests', label: 'Quests done' }]
  });
  // Pip Parade: a win clears one stage (level = s1..s5 before v1.175.0, then s1.1..s5.5); sums: stars earned, Dust King beaten.
  register({
    id: 'pipparade', name: 'Pip Parade', href: 'games/pipparade/',
    fields: ['played', { id: 'won', label: 'Stages won' }, 'winPct', 'streak', 'bestStreak'],
    best: null,
    sums: [{ key: 'stars', label: 'Stars earned' }, { key: 'boss', label: 'Dust King beaten' }]
  });
  // Target Sums: best time per level; answers shown = puzzles given up with Show answer.
  register({
    id: 'target', name: 'Target Sums', href: 'games/target/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'l1', label: 'Easy' }, { id: 'l2', label: 'Hard' }],
    sums: [{ key: 'gaveup', label: 'Answers shown' }]
  });
  // Bar Models: best time per level; with the model = solved in Steps (Model built).
  register({
    id: 'barmodels', name: 'Bar Models', href: 'games/barmodels/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'p4', label: 'P4' }, { id: 'p5', label: 'P5' }, { id: 'p6', label: 'P6' }, { id: 'c', label: 'Challenge' }],
    sums: [{ key: 'nohint', label: 'Solved with no hints' }, { key: 'model', label: 'Solved with the model' }, { key: 'hints', label: 'Hints used' }, { key: 'gaveup', label: 'Answers shown' }]
  });
  // Shape Area: best time per level; clean = solved with no hints.
  register({
    id: 'shapearea', name: 'Shape Area', href: 'games/shapearea/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'l4', label: 'P4' }, { id: 'l5', label: 'P5' }, { id: 'l6', label: 'P6' }, { id: 'lC', label: 'Challenge' }],
    sums: [{ key: 'clean', label: 'Solved with no hints' }, { key: 'hints', label: 'Hints used' }, { key: 'wrong', label: 'Wrong tries' }, { key: 'gaveup', label: 'Answers shown' }]
  });
  // Fraction Pieces: best time per level; hints, wrong tries, Steps and no-hint solves.
  register({
    id: 'fractions', name: 'Fraction Pieces', href: 'games/fractions/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'l4', label: 'P4' }, { id: 'l5', label: 'P5' }, { id: 'l6', label: 'P6' }, { id: 'lC', label: 'Challenge' }],
    sums: [{ key: 'nohint', label: 'Solved with no hints' }, { key: 'steps', label: 'Solved with Steps' }, { key: 'hints', label: 'Hints used' },
      { key: 'tries', label: 'Wrong tries' }, { key: 'gaveup', label: 'Answers shown' }]
  });
  // Hidden Sums: one game in the menu, two entries here so Division and
  // Multiplication keep their own counts, streaks and best times.
  var HIDDEN_LEVELS = [{ id: 'l1', label: 'Level 1' }, { id: 'l2', label: 'Level 2' }, { id: 'l3', label: 'Level 3' }, { id: 'l4', label: 'Level 4' }];
  register({
    id: 'hidden-div', name: 'Hidden Sums: Division', href: 'games/hidden/?mode=D',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: HIDDEN_LEVELS, sums: [{ key: 'hints', label: 'Hints used' }]
  });
  register({
    id: 'hidden-mul', name: 'Hidden Sums: Multiplication', href: 'games/hidden/?mode=M',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: HIDDEN_LEVELS, sums: [{ key: 'hints', label: 'Hints used' }]
  });
  // Angle Hunt: best time per level; wrong tries and answers shown are counted.
  register({
    id: 'anglehunt', name: 'Angle Hunt', href: 'games/anglehunt/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'l4', label: 'P4' }, { id: 'l5', label: 'P5' }, { id: 'l6', label: 'P6' }, { id: 'lC', label: 'Challenge' }],
    sums: [{ key: 'clean', label: 'Solved with no hints' }, { key: 'hints', label: 'Hints used' }, { key: 'wrong', label: 'Wrong tries' }, { key: 'gaveup', label: 'Answers shown' }]
  });

  // CalcuDoku, Futoshiki, Skyscrapers (js/latin-ui.js): best time per grid size.
  var SIZE_LEVELS = [{ id: 's4', label: '4 × 4' }, { id: 's5', label: '5 × 5' }, { id: 's6', label: '6 × 6' }, { id: 's7', label: '7 × 7' }];
  [['calcudoku', 'CalcuDoku'], ['futoshiki', 'Futoshiki'], ['skyscrapers', 'Skyscrapers']].forEach(function (g) {
    register({
      id: g[0], name: g[1], href: 'games/' + g[0] + '/',
      fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
      best: 'time', levels: SIZE_LEVELS, sums: [{ key: 'mistakes', label: 'Mistakes' }, { key: 'hints', label: 'Pip hints used' }],
      split: { suffix: '-h', label: 'Pip hint', main: 'Normal' }   // v1.227.0 wins with a Pip hint keep their own best
    });
  });

  // Nonogram (games/nonogram/): best time per size; pictures = list pictures collected (each counts once).
  register({
    id: 'nonogram', name: 'Nonogram', href: 'games/nonogram/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 's5', label: '5 × 5' }, { id: 's10', label: '10 × 10' }, { id: 's15', label: '15 × 15' },
      { id: 's20', label: '20 × 20' }, { id: 's25', label: '25 × 25' },
      { id: 'h10', label: 'Hard 10 × 10' }, { id: 'h15', label: 'Hard 15 × 15' }, { id: 'h20', label: 'Hard 20 × 20' }, { id: 'h25', label: 'Hard 25 × 25' }],
    sums: [{ key: 'pictures', label: 'Pictures collected' }, { key: 'random', label: 'Random patterns solved' }, { key: 'hard', label: 'Hard puzzles solved' }, { key: 'checks', label: 'Checks used' }]
  });

  // Mine Sweep (games/tiptoe/): best time per level and shape; a hazard stepped on is a loss.
  register({
    id: 'tiptoe', name: 'Mine Sweep', href: 'games/tiptoe/',
    fields: ['played', { id: 'won', label: 'Cleared' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'sE', label: 'Easy' }, { id: 'sM', label: 'Medium' }, { id: 'sH', label: 'Hard' },
      { id: 'hE', label: 'Easy Hex' }, { id: 'hM', label: 'Medium Hex' }, { id: 'hH', label: 'Hard Hex' }],
    sums: [{ key: 'hex', label: 'Hex fields cleared' }]
  });

  // Pip Naps (games/pipnaps/): best time per level; three cats in wrong cells (out of hearts) is a loss.
  register({
    id: 'pipnaps', name: 'Pip Naps', href: 'games/pipnaps/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'easy', label: 'Easy 5 \u00d7 5' }, { id: 'medium', label: 'Medium 7 \u00d7 7' }, { id: 'hard', label: 'Hard 9 \u00d7 9' }],
    sums: [{ key: 'hints', label: 'Hints used' }, { key: 'mistakes', label: 'Mistakes' }, { key: 'daily', label: 'Daily boards' }]
  });

  // Pip Tints (games/piptints/): a finished picture is a win; best time per level (by spots); new pictures done.
  register({
    id: 'piptints', name: 'Pip Tints', href: 'games/piptints/',
    fields: ['played', { id: 'won', label: 'Pictures done' }, 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'easy', label: 'Easy' }, { id: 'medium', label: 'Medium' }, { id: 'hard', label: 'Hard' }],
    sums: [{ key: 'pictures', label: 'New pictures done' }, { key: 'hints', label: 'Hints used' }]
  });

  // Pip Suds (games/pipsuds/): one record per board; Levels: a clear is a win (best = the highest level cleared),
  // the wall past the line is a loss; Endless: an end with its score (best = the Endless score).
  register({
    id: 'pipsuds', name: 'Pip Suds', href: 'games/pipsuds/',
    fields: [{ id: 'played', label: 'Boards played' }, { id: 'won', label: 'Levels cleared' }, 'winPct', 'streak', 'bestStreak'],
    best: 'score', levels: [{ id: 'level', label: 'Highest level cleared' }, { id: 'endless', label: 'Endless best' }],
    sums: [{ key: 'popped', label: 'Bubbles popped' }, { key: 'dropped', label: 'Bubbles dropped' }, { key: 'stars', label: 'Stars won' }],
    dist: { key: 'stars', max: 3, label: 'Stars' }
  });

  // Dot Lanes (games/dotlanes/): best time per size and for the Daily; leaving a board with lines on it is a loss.
  register({
    id: 'dotlanes', name: 'Dot Lanes', href: 'games/dotlanes/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 's5', label: '5 × 5' }, { id: 's6', label: '6 × 6' }, { id: 's7', label: '7 × 7' },
      { id: 's8', label: '8 × 8' }, { id: 's9', label: '9 × 9' }, { id: 'daily', label: 'Daily 7 × 7' }],
    sums: [{ key: 'hints', label: 'Hints used' }]
  });

  // Middle Letter: a puzzle counts as solved at Brilliant (score and time then); leaving one before that is a loss.
  register({
    id: 'hive', name: 'Middle Letter', href: 'games/hive/',
    fields: ['played', { id: 'won', label: 'Reached Brilliant' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'all', label: 'Time to Brilliant' }],
    sums: [{ key: 'pangrams', label: 'Pangrams found' }, { key: 'hints', label: 'Hints used' }]
  });
  register({
    id: 'codewords', name: 'Codewords', href: 'games/codewords/',
    fields: ['played', { id: 'won', label: 'Solved' }, 'winPct', 'streak', 'bestStreak'],
    best: 'time', levels: [{ id: 'l4', label: 'Easy 9 × 9' }, { id: 'l1', label: 'Medium 9 × 9' }, { id: 'l2', label: 'Hard 11 × 11' }, { id: 'l3', label: 'Expert 13 × 13' }],
    sums: [{ key: 'mistakes', label: 'Mistakes' }, { key: 'hints', label: 'Hints used' }]
  });
  // Word Hunt: a finished grid with at least one word counts as a win; best score per size and mode.
  register({
    id: 'wordhunt', name: 'Word Hunt', href: 'games/wordhunt/',
    fields: ['played', 'streak', 'bestStreak'],
    best: 'score',
    levels: [{ id: 's4-t2', label: '4 × 4, 2 min' }, { id: 's4-t3', label: '4 × 4, 3 min' }, { id: 's4-r', label: '4 × 4, relaxed' },
      { id: 's5-t2', label: '5 × 5, 2 min' }, { id: 's5-t3', label: '5 × 5, 3 min' }, { id: 's5-r', label: '5 × 5, relaxed' }],
    sums: [{ key: 'words', label: 'Words found' }]
  });

  if (typeof module !== 'undefined' && module.exports) module.exports = Stats;
  else root.Stats = Stats;
})(typeof window !== 'undefined' ? window : globalThis);
