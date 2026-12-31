// Home menu, part 3: TAGS (hidden search words) and GAMES, the one list of games. A new game adds ONE entry here.
(function (root) {
  'use strict';
  var priv = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.MenuParts;   // names shared between the menu parts
  var ICONS = priv.ICONS, PipFmt = priv.PipFmt, hints = priv.hints, mmss = priv.mmss, timed = priv.timed;
  // Hidden search words (Categories search only, never shown).
  var TWO = '2 players two players friend pass and play';
  // Spot the Difference look codes (games/spotdiff/spotdiff-looks.js short names), for its Continue line.
  var SPOT_LOOKS = { ink: 'Ink Sketch', ht: 'Halftone', fl: 'Flat', oc: 'Cartoon', bp: 'Bold Pop', li: 'Line', fb: 'Flat Black' };
  var TAGS = {
    sudoku: 'numbers logic', calcudoku: 'numbers maths cages', futoshiki: 'numbers logic', skyscrapers: 'numbers logic towers', tiptoe: 'mines minesweeper logic',
    pipnaps: 'cats logic queens star battle regions colours colors no touching',
    pipribbon: 'rpg party fantasy prince dancer knots steps story chapters turn based',
    pipknights24: 'rpg party fantasy knights castle runes duels army story chapters',
    nonogram: 'picture logic paint', dotlanes: 'lines pairs paths', spotdiff: 'differences picture find', pippicnic: 'ants colours colors pixel picture food order levels',
    piptints: 'colouring coloring paint picture numbers fill relax art',
    hidden: 'maths math division multiplication long division', letters: 'maths math addition cryptarithm alphametic',
    target: 'maths math arithmetic countdown add subtract multiply divide', barmodels: 'maths math word problems model',
    anglehunt: 'maths math angles geometry triangle', shapearea: 'maths math area perimeter geometry shapes',
    fractions: 'maths math fractions halves quarters',
    word: 'letters guess five', hive: 'letters spelling', codewords: 'crossword cipher letters', wordhunt: 'word search letters',
    suitsort: 'solitaire patience cards freecell', golf: 'solitaire patience cards', spider: 'solitaire patience cards', klondike: 'solitaire patience cards',
    eights: 'cards wild', gin: 'rummy cards ' + TWO, pipdefenders: 'card game cards solo strategy heroes deck deckbuilder villain', pipflip: 'cards push your luck bots ' + TWO, piprails: 'trains rail map malaysia flip write ' + TWO,
    pipatlas: 'map drawing flip write shapes seasons ' + TWO,
    pipdelve: 'cards solo dungeon roguelike monsters weapons potions crawl',
    '2048': 'numbers slide merge', snake: 'arcade', fence: 'trap cat', tackwheel: 'arcade timing', carpark: 'sliding puzzle cars traffic', rollbrick: 'block roll puzzle', pipswap: 'match 3 swap buttons sewing levels puzzle',
    pipfarm: 'idle clicker dice farm', piprows: 'dice roll and write cross bots ' + TWO,
    piphatchery: 'dice roll write draft park beasts ' + TWO,
    pipbricks: 'arcade brick breaker paddle ball bricks blocks bounce levels',
    pipsuds: 'bubble shooter bubbles pop aim shoot match 3 arcade levels endless bath',
    chess: 'chess ' + TWO, xiangqi: 'chess xiangqi ' + TWO, animalchess: 'chess jungle dou shou qi ' + TWO,
    stacktac: 'tic tac toe noughts crosses ' + TWO, fivemoves: 'cards strategy ' + TWO, seabattle: 'ships guess ' + TWO,
    kingdoms: 'strategy map ' + TWO, mancala: 'oware sowing ' + TWO, gomoku: 'five in a row gobang renju ' + TWO,
    reversi: 'discs flip corners board ' + TWO,
    porch: 'talk questions party journal ' + TWO,
    dice: 'roguelite roguelike dungeon dice', pipburrow: 'maze labyrinth dungeon crawler first person map dice', tile: 'roguelike dungeon hex', bugpath: 'tower defence defense bugs', pipparade: 'rpg party heroes blocks chain match action adventure boss', pipswirl: 'orbs match puzzle rpg heroes drag combo', pipstarcrew: 'rpg party scifi space story combo dungeon boss levels tryout'
  };
  var GAMES = [
    { id: 'sudoku', name: 'Sudoku', sub: 'Six levels, Easy to Extreme.', group: 'grids', daily: true, open: timed('og.sudoku.v1') },
    { id: 'calcudoku', name: 'CalcuDoku', sub: 'Cages add up to their target.', group: 'grids', daily: true, open: timed('og.calcudoku.v1') },
    { id: 'futoshiki', name: 'Futoshiki', sub: 'Numbers with < and > signs.', group: 'grids', daily: true, open: timed('og.futoshiki.v1') },
    { id: 'skyscrapers', name: 'Skyscrapers', sub: 'Edge clues count the towers.', group: 'grids', daily: true, open: timed('og.skyscrapers.v1') },
    { id: 'tiptoe', name: 'Mine Sweep', sub: 'Find the hidden hazards. No guessing.', group: 'grids', daily: true,
      open: function (get) {
        var s = get('og.tiptoe.v1');
        return s && s.code && !s.over && s.moves > 0 ? { code: s.code, time: mmss(s.elapsed) } : null;
      } },
    { id: 'pipnaps', name: 'Pip Naps', sub: 'One cat a row, column and patch. No touching.', group: 'grids', daily: true,
      open: function (get) {
        var s = get('og.pipnaps.v1');
        return s && s.code && !s.result && s.taps > 0 ? { code: s.code, time: mmss(s.elapsed) } : null;
      } },
    { id: 'nonogram', name: 'Nonogram', sub: 'Paint the hidden picture.', group: 'pics', daily: true, open: timed('og.nonogram.v1') },
    { id: 'dotlanes', name: 'Dot Lanes', sub: 'Join each pair. Fill every cell.', group: 'pics', daily: true,
      open: function (get) {
        var s = get('og.dotlanes.v1');
        return s && s.id && !s.over && s.moves > 0 ? { code: s.label || '', time: mmss(s.elapsed) } : null;
      } },
    { id: 'spotdiff', name: 'Spot the Difference', sub: 'Find what changed in the second picture.', group: 'pics', daily: true,
      open: function (get) {
        var s = get('og.spotdiff.v1'), c = s && s.cur;
        if (!c || typeof c.code !== 'string' || !((c.found && c.found.length) || c.t >= 1000)) return null;
        // v1.296.0 'park-0123-fl' (a theme in another look) shows 'Park 123 Flat', not the raw look code.
        var m = /^([a-z]+)-(\d{4})(?:-([a-z]{2,3}))?$/.exec(c.code), lk = m && m[3] ? SPOT_LOOKS[m[3]] || m[3] : '';
        return { code: c.day ? 'Daily' : m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) + ' ' + (+m[2]) + (lk ? ' ' + lk : '') : c.code, time: mmss(c.t) };
      } },
    { id: 'pippicnic', name: 'Pip Picnic', sub: 'Tap ant nests in the right order to eat a pixel picnic.', group: 'pics',
      open: function (get) {
        var s = get('og.pippicnic.v1');
        return s && s.taps && s.taps.length ? { code: 'Level ' + s.cur, time: s.taps.length + (s.taps.length === 1 ? ' tap' : ' taps') } : null;
      } },
    { id: 'piptints', name: 'Pip Tints', sub: 'Tap a number, fill its spots, watch the picture come alive.', group: 'pics',
      open: function (get) {
        var s = get('og.piptints.v1'), p = s && s.cur && s.p && s.p[s.cur];
        return p && p.o && p.o.length && !p.d ? { code: s.name || '', time: mmss(p.ms || 0) } : null;
      } },
    { id: 'hidden', name: 'Hidden Sums', sub: 'Fill in the long division or multiplication.', group: 'maths', daily: true,
      stats: ['hidden-div', 'hidden-mul'],
      open: function (get) {
        // Two tabs, two saves: the tab last used first.
        var set = get('og.hidden.settings'), first = set && set.mode === 'M' ? 'M' : 'D';
        return timed('og.hidden.' + first + '.v1', hints)(get) || timed('og.hidden.' + (first === 'M' ? 'D' : 'M') + '.v1', hints)(get);
      } },
    { id: 'letters', name: 'Letter Sums', sub: 'Crack the digits behind the letters.', group: 'maths', daily: true, open: timed('og.letters.v1', hints) },
    { id: 'target', name: 'Target Sums', sub: 'Six numbers, one target.', group: 'maths', daily: true, open: timed('og.target.v1', function (s) { return s.steps && s.steps.length > 0; }) },
    { id: 'barmodels', name: 'Bar Models', sub: 'Draw the story as bars, P4 to P6.', group: 'maths', daily: true, open: timed('og.bars.v1', function (s) { return s.hints > 0 || s.tries > 0; }) },
    { id: 'anglehunt', name: 'Angle Hunt', sub: 'Find the angle x, P4 to Challenge.', group: 'maths', daily: true, open: timed('og.anglehunt.v1', function (s) { return (s.lines && s.lines.length > 0) || s.hints > 0; }) },
    { id: 'shapearea', name: 'Shape Area', sub: 'Find the side, the area or the perimeter.', group: 'maths', daily: true,
      open: timed('og.shapearea.v1', function (s) { return (s.hist && s.hist.length > 0) || s.hints > 0 || s.wrong > 0; }) },
    { id: 'fractions', name: 'Fraction Pieces', sub: 'Cut, fill and balance fraction pieces.', group: 'maths', daily: true, open: timed('og.fracs.v1', function (s) { return (s.acts && s.acts.length > 0) || !!s.buf; }) },
    { id: 'word', name: 'Word', sub: 'Five letters, six tries.', group: 'word', daily: true,
      open: function (get) {
        var s = get('og.word.v1');
        return s && !s.done && s.code && s.rows && s.rows.length ? { code: s.code, time: s.rows.length + '/6' } : null;
      } },
    { id: 'hive', name: 'Middle Letter', sub: 'Seven letters, one in the middle.', group: 'word', daily: true,
      open: function (get) {
        var s = get('og.hive.v1');
        return s && !s.full && s.code && s.found && s.found.length ? { code: s.code, time: s.found.length + (s.found.length === 1 ? ' word' : ' words') } : null;
      } },
    { id: 'codewords', name: 'Codewords', sub: 'Each number is one letter.', group: 'word', daily: true, open: timed('og.codewords.v1', hints) },
    { id: 'wordhunt', name: 'Word Hunt', sub: 'Trace words on a letter grid.', group: 'word', daily: true,
      open: function (get) {
        var s = get('og.wordhunt.v1');
        return s && !s.over && s.code && s.found && s.found.length ? { code: s.code, time: s.found.length + (s.found.length === 1 ? ' word' : ' words') } : null;
      } },
    { id: 'suitsort', name: 'Free Cells', sub: 'Sort a deck home with four spare cells.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.suitsort.v1');
      return s && s.code && !s.won && s.moves && s.moves.length ? { code: s.code, time: mmss(s.elapsed) } : null;
    } },
    { id: 'eights', name: 'Crazy Eights', sub: 'Match suit or rank; 8s are wild.', group: 'cards', open: function (get) {
      var s = get('og.eights.v1'), g = s && s.g;
      return g && (g.phase === 'play' || g.phase === 'suit') && (g.round > 1 || g.pile.length > 1) ? { code: s.mode === 'two' ? '2 players' : 'vs computer', time: 'Round ' + g.round } : null;
    } },
    { id: 'golf', name: 'Golf', sub: 'Clear seven columns one rank up or down.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.golf.v1');
      if (!s || !s.code || !s.moves) return null;
      if (s.nine && s.nine.scores && (s.moves.length || s.nine.scores.length) && !(s.over && s.nine.scores.length >= 9)) return { code: s.nine.start || s.code, time: 'Hole ' + s.nine.hole + '/9' };
      return !s.over && s.moves.length ? { code: s.code, time: s.moves.length + (s.moves.length === 1 ? ' move' : ' moves') } : null;
    } },
    { id: 'spider', name: 'Spider', sub: 'Build K to A runs of one suit, 1, 2 or 4 suits.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.spider.v1');
      return s && s.code && !s.won && s.moves && s.moves.length ? { code: s.code, time: mmss(s.elapsed) } : null;
    } },
    { id: 'klondike', name: 'Klondike', sub: 'Classic patience: turn the stock, build down.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.klondike.v1');
      return s && s.code && !s.won && s.moves && s.moves.length ? { code: s.code, time: mmss(s.elapsed) } : null;
    } },
    { id: 'gin', name: 'Gin Rummy', sub: 'Sets, runs and a knock. Play the computer or a friend.', group: 'cards', open: function (get) {
      var s = get('og.gin.v1');
      if (!s || !s.hands || !s.hands.length) return null;
      var h = s.hands[s.hands.length - 1];
      return h && h.moves && (h.moves.length || s.hands.length > 1) && !s.rec ? { code: s.mode === 'two' ? '2 players' : 'vs computer', time: 'Hand ' + s.hands.length } : null;
    } },
    { id: 'pipdefenders', name: 'Pip Defenders', sub: 'Solo hero cards: beat the villain before the mess wins.', group: 'cards', open: function (get) {
      var s = get('og.pipdefenders.v1'), r = s && s.run, hn = { tin: 'Tin Knight', ninja: 'Fold Ninja', witch: 'Kitchen Witch' }, vn = { dust: 'Dust King', mildew: 'Lady Mildew' };
      return r && !r.over && hn[r.hero] && vn[r.villain] ? { code: hn[r.hero] + ' vs ' + vn[r.villain], time: 'Round ' + r.round } : null;
    } },
    { id: 'pipflip', name: 'Pip Flip', sub: 'Flip or stay: a second number is a bust. 2-4 players or bots.', group: 'cards', open: function (get) {
      var s = get('og.pipflip.v1'), g = s && s.g;
      return g && g.phase !== 'game' && g.n && (g.round > 1 || (g.discard && g.discard.length) || (g.hands || []).some(function (h) { return h.nums.length + h.mods.length + (h.spare ? 1 : 0) > 1 || h.st !== 'in'; })) ? { code: g.n + ' players', time: 'Round ' + g.round } : null;
    } },
    { id: 'piprails', name: 'Pip Rails', sub: 'Flip a card, draw rail lines across Malaysia. 1 or more phones.', group: 'cards', open: function (get) {
      var s = get('og.piprails.v1'), who = { solo: 'Solo', host: 'Host', hostplay: 'Host + play', player: 'Player' };
      return s && s.v === 1 && !s.over && who[s.role] ? { code: who[s.role], time: 'Round ' + ((s.round || 0) + 1) + '/4' } : null;
    } },
    { id: 'pipatlas', name: 'Pip Atlas', sub: 'Flip a card, draw its shape on your map. 4 seasons, 1 or more phones.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.pipatlas.v1'), who = { solo: 'Solo', pass: 'Pass the phone', host: 'Host', player: 'Player' }, sn = ['Spring', 'Summer', 'Autumn', 'Winter'];
      return s && s.v === 1 && s.phase !== 'over' && who[s.mode] && sn[s.si] ? { code: who[s.mode], time: sn[s.si] } : null;
    } },
    { id: 'pipdelve', name: 'Pip Delve', sub: 'A dungeon in one deck: fight, arm, heal, get out alive.', group: 'cards', daily: true, open: function (get) {
      var s = get('og.pipdelve.v1');
      return s && s.code && !s.over && s.moves && s.moves.length ? { code: s.code, time: s.moves.length + (s.moves.length === 1 ? ' card' : ' cards') } : null;
    } },
    { id: '2048', name: '2048', sub: 'Slide and merge to 2048.', group: 'quick',
      open: function (get) {
        var s = get('og.2048.v1');
        return s && s.score > 0 && !s.recorded ? { code: '', time: 'Score ' + s.score } : null;
      } },
    { id: 'snake', name: 'Snake', sub: 'Eat apples, grow longer.', group: 'quick',
      open: function (get) {
        var s = get('og.snake.v1');  // only kept while a game is paused
        return s && s.st && !s.st.over ? { code: '', time: 'Length ' + (s.st.snake ? s.st.snake.length : 0) } : null;
      } },
    { id: 'fence', name: 'Hem In', sub: 'Fence the runner in before it gets out.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.fence.v1');
        return s && s.code && !s.result && s.moves && s.moves.length ? { code: s.code, time: 'Fence ' + s.moves.length } : null;
      } },
    { id: 'tackwheel', name: 'Tack Wheel', sub: 'Tap to stick tacks in a turning wheel.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.tackwheel.v1'), c = s && s.cur;
        return c && c.pins && (c.pins.length || c.fails) ? { code: c.lv === 'daily' ? 'Daily' : 'Level ' + c.lv, time: c.pins.length + (c.pins.length === 1 ? ' tack' : ' tacks') } : null;
      } },
    { id: 'carpark', name: 'Car Park', sub: 'Slide the cars, free the red one.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.carpark.v1');
        return s && s.id && !s.won && s.hist && s.hist.length ? { code: /^L\d+$/.test(s.id) ? 'Level ' + s.id.slice(1) : s.id, time: 'Move ' + s.hist.length } : null;
      } },
    { id: 'rollbrick', name: 'Roll Brick', sub: 'Tip the brick into the hole.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.rollbrick.v1'), c = s && s.cur;
        return c && typeof c.path === 'string' && c.path.length ? { code: c.lv === 'daily' ? 'Daily' : 'Level ' + c.lv, time: c.path.length + (c.path.length === 1 ? ' move' : ' moves') } : null;
      } },
    { id: 'pipswap', name: 'Pip Swap', sub: 'Swap buttons to make 3 in a line. 140 levels.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.pipswap.v1'), c = s && s.cur;
        return c && !c.over && c.used > 0 ? { code: c.id === 'daily' ? 'Daily' : 'Level ' + c.id, time: c.moves + (c.moves === 1 ? ' move left' : ' moves left') } : null;
      } },
    { id: 'pipfarm', name: 'Pip Farm', sub: 'Roll dice, grow pips, even while away.', group: 'quick',
      open: function (get) {
        var s = get('og.pipfarm.v1');
        return s && s.life > 0 ? { code: s.seeds ? s.seeds + (s.seeds === 1 ? ' seed' : ' seeds') : '', time: PipFmt(s.pips) + ' pips' } : null;
      } },
    { id: 'piprows', name: 'Pip Rows', sub: 'Roll 6 dice, cross numbers left to right. Bots or friends.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.piprows.v1'), G = s && s.G;
        return G && G.code && !G.over && G.n > 0 ? { code: G.code, time: 'Turn ' + (G.n + 1) } : null;
      } },
    { id: 'piphatchery', name: 'Pip Hatchery', sub: 'Draft dice, hatch round beasts, build a park. 3 seasons, 1 or more phones.', group: 'quick', daily: true,
      open: function (get) {
        var s = get('og.piphatchery.v1'), G = s && s.G, who = { solo: 'Solo', pass: 'Pass the phone', hostplay: 'Host + Play', player: 'Player' }, sn = ['Spring', 'Summer', 'Autumn'];
        if (s && s.v === 1 && !G && s.host && !s.host.over) return { code: 'Host only', time: 'Round ' + (s.host.r + 1) + '/6' };
        return s && s.v === 1 && G && G.phase !== 'over' && who[G.mode] ? { code: who[G.mode], time: sn[Math.floor(G.r / 2)] || '' } : null;
      } },
    { id: 'pipbricks', name: 'Pip Bricks', sub: 'Bounce Pip off your bat, break the blocks. 30 levels or Rising.', group: 'quick',
      open: function (get) {
        var s = get('og.pipbricks.v1'), c = s && s.cur;  // kept while a game is paused
        return c && c.launched && !c.over && !c.won ? { code: c.mode === 'rise' ? 'Rising' : 'Level ' + c.level, time: 'Score ' + c.score } : null;
      } },
    { id: 'pipsuds', name: 'Pip Suds', sub: 'Aim and shoot soap bubbles. Match 3 to pop. 30 levels and Endless.', group: 'quick',
      open: function (get) {
        var s = get('og.pipsuds.v1'), c = s && s.cur;
        return c && c.g && !c.over && c.shots > 0 ? { code: c.mode === 'endless' ? 'Endless' : 'Level ' + c.level, time: c.score + ' points' } : null;
      } },
    { id: 'chess', name: 'Chess', sub: 'Play a friend, the computer or puzzles.', group: 'two',
      stats: ['chess', 'chess-puzzle'],
      open: function (get) {
        var s = get('og.chess.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + (Math.floor(s.moves.length / 2) + 1) } : null;
      } },
    { id: 'xiangqi', name: 'Chinese Chess', zh: '象棋', sub: 'Play a friend, the computer or puzzles.', group: 'two',
      stats: ['xiangqi', 'xiangqi-puzzle'],
      open: function (get) {
        var s = get('og.xiangqi.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'animalchess', name: 'Animal Chess', sub: 'Lead an animal into the other den.', group: 'two',
      open: function (get) {
        var s = get('og.animalchess.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'stacktac', name: 'Cup Cover', sub: 'Big cups cover small ones.', group: 'two',
      open: function (get) {
        var s = get('og.stacktac.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.n === 4 ? '4x4' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'fivemoves', name: 'Five Moves', sub: 'Two players, five cards.', group: 'two',
      open: function (get) {
        var s = get('og.fivemoves.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.code || '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'seabattle', name: 'Sea Battle', sub: 'Hidden ships. Pass the phone.', group: 'two',
      open: function (get) {
        var s = get('og.seabattle.v1');
        if (!s || s.phase === 'over' || !s.shots) return null;
        if (s.phase === 'setup') return (s.turn === 1 || (s.draft && s.draft.length)) ? { code: '', time: 'Placing ships' } : null;
        return { code: '', time: 'Shot ' + (s.shots[0].length + s.shots[1].length) };
      } },
    { id: 'kingdoms', name: 'Map Rivals', sub: 'Grow, explore, take the capital.', group: 'two',
      open: function (get) {
        var s = get('og.kingdoms.v1');
        return s && s.phase === 'play' && s.code ? { code: s.code, time: 'Turn ' + s.round } : null;
      } },
    { id: 'mancala', name: 'Mancala', sub: 'Sow seeds round, fill your store.', group: 'two',
      open: function (get) {
        var s = get('og.mancala.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'two' ? '' : s.mode === 'hard' ? 'vs Hard' : 'vs Easy', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'gomoku', name: 'Gomoku', sub: 'Get five in a row first.', group: 'two',
      open: function (get) {
        var s = get('og.gomoku.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs computer' : '', time: 'Move ' + s.moves.length } : null;
      } },
    { id: 'reversi', name: 'Reversi', sub: 'Trap and flip discs. Most discs wins.', group: 'two',
      open: function (get) {
        var s = get('og.reversi.v1');
        return s && !s.result && s.moves && s.moves.length ? { code: s.mode === 'cpu' ? 'vs ' + (s.level === 'hard' ? 'Hard' : s.level === 'medium' ? 'Medium' : 'Easy') : '', time: 'Move ' + (s.moves.length + 1) } : null;
      } },
    { id: 'porch', name: 'Pip Porch', sub: 'Talk cards for 2-8, or a solo journal.', group: 'two',
      open: function (get) {
        var s = get('og.porch.v1'), t = s && s.talk;
        return t && t.v === 1 && !t.done && t.answered > 0 ? { code: ['First Look', 'Open Up', 'Look Back'][(t.lv | 0) - 1] || '', time: t.answered + (t.answered === 1 ? ' card' : ' cards') } : null;
      } },
    { id: 'dice', name: 'Pip Climb', sub: 'Roll dice, beat foes, climb 3 floors.', group: 'adventure', daily: true,
      open: function (get) {
        var s = get('og.dice.v2');
        return s && s.code && s.phase && s.phase !== 'over' ? { code: s.code, time: 'Floor ' + s.floor } : null;
      } },
    { id: 'pipburrow', name: 'Pip Burrow', sub: 'Walk a pencil maze, map it, roll to beat foes.', group: 'adventure',
      open: function (get) {
        var s = get('og.pipburrow.v1');
        return s && s.v === 1 && s.code && s.phase !== 'won' && s.steps > 0 ? { code: s.code, time: 'Floor ' + (s.fl + 1) } : null;
      } },
    { id: 'tile', name: 'Tile Crawler', sub: 'One step a turn on a hex board. 8 floors.', group: 'adventure', daily: true,
      open: function (get) {
        var s = get('og.tile.v1');
        return s && s.code && s.code !== 'guide' && ['play', 'gift', 'depth'].indexOf(s.phase) >= 0 ? { code: s.code, time: 'Floor ' + s.floor } : null;
      } },
    { id: 'bugpath', name: 'Bug Path', sub: 'Build towers, stop the bugs.', group: 'adventure',
      open: function (get) {
        var s = get('og.bugpath.v2') || get('og.bugpath.v1'), r = s && s.run, names = { 1: 'Switchback', 2: 'Spiral', 3: 'Two Gates', 4: 'Margin', 5: 'Staple Run', 6: 'Lawn', 7: 'Flower Bed', 8: 'Pond Edge', 9: 'Hose Line', 10: 'Mole Hill', 11: 'Counter', 12: 'Sink', 13: 'Stove', 14: 'Pantry', 15: 'Big Kitchen', 16: 'Trunk Room', 17: 'Rafters', 18: 'Old Rug', 19: 'Chimney', 21: 'Oil Stain', 22: 'Tool Wall', 23: 'Car Bay', 24: 'Paint Shelf', 25: 'Big Garage', 26: 'Gutter Run', 27: 'Skylight', 28: 'Slate Cross', 29: 'Weather Vane', 30: 'Storm Roof', 20: 'Spider Loft' };
        return r && names[r.map] && (r.wave > 0 || (r.towers && r.towers.length)) ? { code: names[r.map], time: 'Wave ' + (r.wave + 1) } : null;
      } },
    { id: 'pipparade', name: 'Pip Parade', sub: 'Tap block chains, lead Pip and friends.', group: 'adventure',
      open: function (get) {
        // v1.175.0: 5 worlds x 5 stages (stage i: world i / 5, number i % 5 + 1); a save from before has no wv and no run
        var s = get('og.pipparade.v1'), r = s && s.wv >= 2 && s.run, names = ['Hallway', 'Kitchen', 'Bathroom', 'Stairs', 'Attic'], w = r ? Math.floor(r.stage / 5) : -1;
        return r && names[w] && r.phase !== 'won' && r.phase !== 'lost' ? { code: 'Stage ' + (w + 1) + '.' + (r.stage % 5 + 1) + ': ' + names[w], time: 'Wave ' + (r.wave + 1) } : null;
      } },
    { id: 'pipswirl', name: 'Pip Swirl', sub: 'Drag one orb, pop lines, your heroes hit.', group: 'adventure',
      open: function (get) {
        var s = get('og.pipswirl.v1'), r = s && s.run, names = { s1: 'Meadow', s2: 'Brook', s3: 'Mill', s4: 'Bramble', s5: 'Lantern Path', s6: 'Cloud Steps', s7: 'Moon Pool', s8: 'Sun Peak',
          trialL: 'Leaf Trial', trialW: 'Wave Trial', trialE: 'Ember Trial', trialG: 'Glow Trial', maze: 'Straight Maze', gate: 'Moon Gate', rush: 'Boss Rush' };
        return r && !r.over && names[r.place] ? { code: names[r.place], time: 'Wave ' + ((r.wave | 0) + 1) } : null;
      } },
    // v1.313.0: Pip Ember & Ribbon, the second story on the RPG engine (chapters 1-2 so far). Page games/pipribbon/, code games/rpg/.
    { id: 'pipribbon', name: 'Pip Ember & Ribbon', sub: 'A prince and a dancer. Cut Knots, save Steps.', group: 'adventure',
      open: function (get) {
        var s = get('og.pipribbon.v1'), h = s && s.heroes && s.party && s.heroes[s.party[0]];
        return h && !s.done ? { code: 'Chapter ' + (s.ch || 1), time: 'Lv ' + h.lv } : null;
      } },
    // v1.301.0: Pip Star Crew, a try-out of a party RPG (chapter 1 only). Its page is games/pipstarcrew/, its code games/rpg/.
    { id: 'pipstarcrew', name: 'Pip Star Crew', sub: 'Try-out: chapter 1 of a sci-fi party RPG.', group: 'adventure',
      open: function (get) {
        var s = get('og.pipstarcrew.v1'), h = s && s.heroes && s.party && s.heroes[s.party[0]];
        return h && !s.done ? { code: 'Chapter ' + (s.ch || 1), time: 'Lv ' + h.lv } : null;
      } },
    // v1.321.0: Pip Knights24, the third story on the RPG engine. Page games/pipknights24/, code games/rpg/.
    // status: true: Soon or playable, the sub line and Continue come from games/pipknights24/status.js (own() below).
    { id: 'pipknights24', name: 'Pip Knights24', sub: 'Raise a lost castle with 24 knights.', group: 'adventure', status: true,
      open: function () { return null; } }
  ];
  // A game with status: true keeps its changing state in its own folder (games/<id>/status.js sets OGGameStatus[id];
  // index.html loads it before this file), so its releases touch no shared line. soon: the menu marks it "Soon".
  function own(g) {
    var st = (root.OGGameStatus || {})[g.id];
    if (!st && typeof module !== 'undefined' && module.exports) try { st = require('../../games/' + g.id + '/status.js'); } catch (e) { st = null; }
    if (!st) return;
    g.soon = !!st.soon;
    if (st.sub) g.sub = st.sub;
    if (!g.soon && typeof st.open === 'function') g.open = st.open;
  }
  GAMES.forEach(function (g) {
    g.url = 'games/' + g.id + '/';
    if (!g.stats) g.stats = [g.id];
    g.icon = ICONS[g.id];
    g.tags = TAGS[g.id] || '';
    if (g.status) own(g);
  });


  priv.GAMES = GAMES; priv.TAGS = TAGS;
})(typeof window !== 'undefined' ? window : globalThis);
