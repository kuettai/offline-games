// Five Moves UI: two players on one device. Pick a card and a piece (either
// order), then a marked square. Undo, offer a draw, resign, new game, deal codes,
// pause (P/Esc, and by itself when the page is hidden). Saved after every move
// (og.fivemoves.v1: deal code + move list) and reopened paused.
// View: fixed, "Rotate each turn" (the player to move is always at the bottom) or
// "Face-to-face" (board fixed, the top player's cards and turn words upside down).
(function () {
  'use strict';
  var KEY = 'og.fivemoves.v1', SET_KEY = 'og.fivemoves.settings';
  var F = FiveMoves;
  var $ = function (id) { return document.getElementById(id); };
  var main = $('fm'), boardEl = $('board'), panel = $('panel'), pnText = $('pn-text');
  var band = $('band'), handTop = $('hand-top'), handBot = $('hand-bot'), msgEl = $('msg');
  var bandBot = $('band-bot'), msgTop = $('msg-top');  // face-to-face copies for Player 1 / Player 2
  var pauseBtn = $('pause'), undoBtn = $('undo'), drawBtn = $('draw'), resignBtn = $('resign'), newBtn = $('new');
  var passBtn = $('pass'), enterBtn = $('enter'), codeEl = $('code');
  var rotBtn = $('rotate'), ftfBtn = $('ftf'), ov = $('overlay');
  var FILES = 'abcde';
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  // Player marks: never colour alone. Player 1 a circle, Player 2 a triangle.
  var SHAPE = {
    1: { body: '<circle class="body" cx="12" cy="12" r="9.5"/>', core: '<circle class="core" cx="12" cy="12" r="3.6"/>' },
    2: { body: '<path class="body" d="M12 2.2 22.4 20.6H1.6z" stroke-linejoin="round"/>', core: '<path class="core" d="M12 10.2 15.6 16.6H8.4z"/>' }
  };
  function mark(side, cls) {
    return '<svg class="mk p' + side + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' +
      (side === 1 ? '<circle cx="12" cy="12" r="8.5" fill="currentColor"/>' : '<path d="M12 3 21.5 19.5h-19z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>') + '</svg>';
  }
  function who(side) { return 'Player ' + side; }

  // Make sure Stats knows this game (js/stats.js gets the same entry when the game joins the menu).
  if (window.Stats && !Stats.get(F.STATS.id)) Stats.register(F.STATS);

  var st, selCard = -1, selPiece = -1, pendT = -1, paused = false, rec = false, focusView = 22;
  var set = { rotate: false, ftf: false };
  try {
    var s0 = JSON.parse(localStorage.getItem(SET_KEY));
    if (s0) { set.rotate = !!s0.rotate; }
  } catch (e) { s0 = null; }
  // Face-to-face is ON until the player saves another choice.
  set.ftf = FaceToFace.initial(s0);

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({
        code: st.code, seed: st.seed, moves: F.record(st), result: st.result, paused: paused, rec: rec
      }));
    } catch (e) { /* storage full or blocked */ }
  }
  function load() {
    try {
      var g = JSON.parse(localStorage.getItem(KEY));
      if (!g || !Array.isArray(g.moves) || typeof g.seed !== 'number') return false;
      st = F.replay(g.seed, g.moves);
      if (st.moves.length !== g.moves.length) return false;  // corrupt: start fresh
      // Resign and agreed draws are not in the move list.
      if (!st.result && g.result && (g.result.reason === 'resign' || g.result.reason === 'agreed')) st.result = g.result;
      rec = !!g.rec;
      // A game in progress always opens paused.
      paused = !st.result && st.moves.length > 0;
      return true;
    } catch (e) { return false; }
  }

  // ---- drawing ----
  var sqs = [];
  for (var i = 0; i < 25; i++) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sq'; b.tabIndex = -1;
    boardEl.appendChild(b);
    sqs.push(b);
  }
  function bottomSide() { return set.rotate && st.turn === 2 ? 2 : 1; }
  function flipped() { return bottomSide() === 2; }
  function view(idx) { return flipped() ? 24 - idx : idx; }  // board index -> screen position
  function where(idx) { return FILES[idx % 5] + (5 - Math.floor(idx / 5)); }

  function piece(p, up) {
    var s = F.owner(p), m = F.isMaster(p), sh = SHAPE[s];
    return '<svg class="pc p' + s + (m ? ' m' : '') + (up ? ' up' : '') + '" viewBox="0 0 24 24" aria-hidden="true">' +
      sh.body + (m ? sh.core : '') + '</svg>';
  }
  function pieceName(p) { return who(F.owner(p)) + (F.isMaster(p) ? ' leader' : ' pawn'); }

  // A card: its name, a 5 x 5 picture (middle = the piece, black squares = where it may go), and its mark.
  function patSvg(card) {
    var g = '', mv = '';
    for (var r = 0; r < 5; r++) for (var c = 0; c < 5; c++) g += 'M' + (c * 10 + 1) + ',' + (r * 10 + 1) + 'h8v8h-8z';
    card.m.forEach(function (d) { mv += '<rect class="mv" x="' + ((2 + d[0]) * 10 + 1) + '" y="' + ((2 - d[1]) * 10 + 1) + '" width="8" height="8"/>'; });
    return '<svg class="pat" viewBox="0 0 51 51" aria-hidden="true"><path class="g" d="' + g + '"/>' + mv +
      '<rect class="me" x="21.7" y="21.7" width="6.6" height="6.6"/><circle class="dot" cx="25" cy="25" r="1.6"/></svg>';
  }
  function describe(card) {
    return card.m.map(function (d) {
      var parts = [];
      if (d[1]) parts.push((Math.abs(d[1]) === 2 ? 'two ' : '') + (d[1] > 0 ? 'forward' : 'back'));
      if (d[0]) parts.push((Math.abs(d[0]) === 2 ? 'two ' : '') + (d[0] > 0 ? 'right' : 'left'));
      return parts.join(' and ');
    }).join(', ');
  }
  function cardEl(id, opts) {
    var card = F.card(id), el = document.createElement('button');
    el.type = 'button';
    el.className = 'card' + (opts.cls ? ' ' + opts.cls : '');
    el.dataset.card = id;
    el.innerHTML = '<span class="nm"></span>' + patSvg(card) +
      '<svg class="who mk p' + card.who + '" viewBox="0 0 24 24" aria-hidden="true">' +
      (card.who === 1 ? '<circle cx="12" cy="12" r="8.5" fill="currentColor"/>' : '<path d="M12 3 21.5 19.5h-19z" fill="currentColor"/>') + '</svg>';
    el.firstChild.textContent = card.name;
    return el;
  }

  // What the selected piece can reach: { square: [slots] }.
  function reachMap() {
    var out = {};
    if (selPiece < 0 || st.result) return out;
    [0, 1].forEach(function (slot) {
      if (selCard >= 0 && slot !== selCard) return;
      F.targets(st, slot, selPiece).forEach(function (t) { (out[t] = out[t] || []).push(slot); });
    });
    return out;
  }

  function render() {
    var over = !!st.result, bot = bottomSide(), top = F.other(bot);
    var rm = reachMap(), last = st.moves[st.moves.length - 1];
    main.classList.toggle('ftf', set.ftf);
    FaceToFace.apply(set.ftf);
    boardEl.dataset.flipped = flipped() ? '1' : '0';
    boardEl.dataset.moves = String(st.moves.length);
    boardEl.dataset.turn = String(st.turn);
    sqs.forEach(function (el, pos) {
      var idx = flipped() ? 24 - pos : pos, p = st.board[idx], t = rm[idx];
      el.dataset.i = String(idx);
      var temple = idx === F.TEMPLE[1] ? 1 : idx === F.TEMPLE[2] ? 2 : 0;
      el.className = 'sq' + (temple ? ' temple t' + temple : '') + (idx === selPiece ? ' sel' : '') +
        (t ? ' tgt' + (p ? ' cap' : '') + (idx === pendT ? ' pend' : '') : '') +
        (last && !last.pass && (idx === last.f || idx === last.t) ? ' last' : '');
      el.innerHTML = (last && !last.pass && (idx === last.f || idx === last.t) ? '<span class="lm"></span>' : '') +
        (p ? piece(p, F.owner(p) === top) : '');
      el.tabIndex = pos === focusView ? 0 : -1;
      el.setAttribute('aria-label', (p ? pieceName(p) : 'empty') + ', ' + where(idx) +
        (temple ? ', ' + who(temple) + ' home square' : '') + (idx === selPiece ? ', selected' : '') +
        (t ? (p ? ', take' : ', move here') : ''));
    });
    fillHand(handTop, top, true);
    fillHand(handBot, bot, false);

    band.className = 'band' + (over ? (st.result.winner ? ' p' + st.result.winner : '') : ' p' + st.turn) +
      ((over ? st.result.winner : st.turn) === top ? ' up' : '');
    band.innerHTML = '<span>' + bandText() + '</span>';
    // Face-to-face: the top band always faces Player 2, and a copy under the board faces Player 1.
    if (set.ftf && band.className.indexOf(' up') < 0) band.className += ' up';
    bandBot.className = band.className.replace(/ up/g, '') + ' bot-band';
    bandBot.innerHTML = band.innerHTML;

    var started = st.moves.length > 0, mustPass = !over && !F.canMove(st);
    undoBtn.disabled = paused || over || !started;
    drawBtn.disabled = resignBtn.disabled = paused || over || !started;
    pauseBtn.disabled = over || !started;
    pauseBtn.setAttribute('aria-pressed', paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = paused ? PLAY_ICON : PAUSE_ICON;
    passBtn.hidden = !mustPass || paused;
    passBtn.disabled = selCard < 0;
    passBtn.textContent = selCard >= 0 ? 'Pass: give ' + F.card(st.hands[st.turn][selCard]).name : 'Pass';
    panel.hidden = !paused;
    if (paused) pnText.textContent = 'Move ' + (st.moves.length + 1) + '. ' + who(st.turn) + '\u2019s turn.';
    msgEl.textContent = msgTop.textContent = message(mustPass);
    codeEl.textContent = st.code;
    rotBtn.setAttribute('aria-pressed', set.rotate ? 'true' : 'false');
    ftfBtn.setAttribute('aria-pressed', set.ftf ? 'true' : 'false');
  }
  function fillHand(el, side, isTop) {
    el.textContent = '';
    el.dataset.side = String(side);
    el.setAttribute('aria-label', who(side) + '\u2019s cards');
    var mine = !st.result && st.turn === side;
    // Cards are drawn for their holder: a top card's picture is turned (or, face-to-face, the whole card).
    var turnCls = isTop ? (set.ftf ? ' up' : ' turned') : '';
    st.hands[side].forEach(function (id, slot) {
      var c = cardEl(id, { cls: 'p' + side + turnCls + (mine ? '' : ' idle') + (mine && slot === selCard ? ' sel' : '') +
        (mine && pendT >= 0 && selCard < 0 && (reachMap()[pendT] || []).indexOf(slot) >= 0 ? ' pick' : '') });
      c.dataset.side = String(side); c.dataset.slot = String(slot);
      c.setAttribute('aria-pressed', mine && slot === selCard ? 'true' : 'false');
      c.setAttribute('aria-label', who(side) + ' card ' + F.card(id).name + ': ' + describe(F.card(id)) + (mine ? '' : ' (not your turn)'));
      el.appendChild(c);
    });
    // The spare waits beside the player who will take it: the player to move.
    var spareSide = st.result ? (st.moves.length ? st.moves[st.moves.length - 1].side : st.first) : st.turn;
    if (spareSide === side) {
      var sp = cardEl(st.spare, { cls: 'spare idle' + turnCls });
      sp.dataset.side = 'spare';
      sp.insertAdjacentHTML('beforeend', '<span class="tag">Spare</span>');
      sp.setAttribute('aria-label', 'Spare card ' + F.card(st.spare).name + ': ' + describe(F.card(st.spare)) +
        '. ' + who(side) + ' takes it after this move.');
      el.appendChild(sp);
    } else {
      var gap = document.createElement('span');
      gap.setAttribute('aria-hidden', 'true');
      el.appendChild(gap);
    }
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function bandText() {
    var r = st.result;
    if (r) return (r.winner ? mark(r.winner) + esc(who(r.winner) + ' wins') : 'Draw') + ' <span class="over">' + esc(reason(r)) + '</span>';
    return mark(st.turn) + esc(who(st.turn) + '\u2019s turn');
  }
  function reason(r) {
    var loser = r.winner ? who(F.other(r.winner)) : '';
    return { master: 'Took the leader.', temple: 'Reached the home square.', resign: loser + ' resigned.', agreed: 'Draw agreed.' }[r.reason] || '';
  }
  function message(mustPass) {
    if (st.result) return st.moves.length + ' moves. Deal ' + st.code + '.';
    if (paused) return '';
    if (mustPass) return 'No piece can move. Pick a card to give away.';
    if (pendT >= 0) return 'Both cards reach there. Pick one.';
    if (selCard < 0 && selPiece < 0) return 'Pick a card and a piece.';
    if (selCard >= 0 && selPiece < 0) return F.card(st.hands[st.turn][selCard]).name + ': now pick a piece.';
    return 'Tap a marked square.';
  }

  // ---- play ----
  // Face-to-face: the same words at the top, upside down, for Player 2 (js/facetoface.js).
  var toast = FaceToFace.toast();
  function clearSel() { selCard = -1; selPiece = -1; pendT = -1; }

  function tapSquare(idx) {
    if (paused || st.result) return;
    var p = st.board[idx], rm = reachMap();
    if (selPiece >= 0 && rm[idx]) {
      if (rm[idx].length === 1) { play(rm[idx][0], selPiece, idx); return; }
      pendT = idx;  // both cards reach it: the player picks the card
      render();
      return;
    }
    pendT = -1;
    if (F.owner(p) === st.turn) {
      selPiece = selPiece === idx ? -1 : idx;
      if (selPiece >= 0 && !Object.keys(reachMap()).length) {
        toast(selCard >= 0 ? F.card(st.hands[st.turn][selCard]).name + ' gives this piece no move.' : 'This piece has no move.');
      }
    } else {
      if (selPiece >= 0) toast('Not a legal move.');
      else if (p) toast(who(st.turn) + '\u2019s turn.');
      selPiece = -1;
    }
    render();
  }
  function tapCard(el) {
    if (paused || st.result) return;
    if (el.dataset.side === 'spare') { toast('The spare card. ' + who(st.turn) + ' takes it after this move.'); return; }
    var side = +el.dataset.side, slot = +el.dataset.slot;
    if (side !== st.turn) { toast(who(st.turn) + '\u2019s turn.'); return; }
    if (pendT >= 0 && selPiece >= 0 && F.targets(st, slot, selPiece).indexOf(pendT) >= 0) { play(slot, selPiece, pendT); return; }
    pendT = -1;
    selCard = selCard === slot ? -1 : slot;
    render();
  }
  function play(slot, f, t) {
    var m = F.move(st, slot, f, t);
    clearSel();
    if (!m) { toast('Not a legal move.'); render(); return; }
    focusView = view(t);
    save();
    render();
    var banner = effects(m);
    if (st.result) finish(banner ? 1300 : 0);
  }
  // Effects only, after the move is made and drawn: flecks on a take, the new card turns in, a banner on a win.
  function effects(m) {
    var FX = window.FX;
    if (!FX) return false;
    var sq = sqs[view(m.t)];
    if (m.x) { FX.burst(sq, 9, 0.55); FX.pop(sq.querySelector('.pc'), 0.08); FX.vibrate(15); }
    if (st.result) {
      FX.vibrate(30);
      FX.confetti(70);
      return !!FaceToFace.badge(boardEl, st.result.reason === 'temple' ? 'Home reached' : 'Leader taken', { place: 'over', ms: 1100 });
    }
    var got = document.querySelector('.card[data-side="' + m.side + '"][data-slot="' + m.slot + '"]');
    if (got) FX.glow(got);
    return false;
  }
  // wait: ms before the dialog opens, so the win banner is seen first (effects only).
  function finish(wait) {
    var r = st.result;
    if (!rec) {
      rec = true;
      Stats.record('fivemoves', { result: 'end', score: st.moves.length, extra: {
        p1: r.winner === 1 ? 1 : 0, p2: r.winner === 2 ? 1 : 0, draws: r.winner ? 0 : 1 } });
    }
    save();
    render();
    var title = $('ov-title');
    title.className = r.winner ? 'p' + r.winner : '';
    title.innerHTML = r.winner ? mark(r.winner) + esc(who(r.winner) + ' wins') : 'Draw';
    $('ov-text').textContent = reason(r) + ' ' + st.moves.length + ' moves.';
    FaceToFace.dialog(ov);
    var show = function () { if (st.result !== r) return; ov.classList.add('show'); $('ov-new').focus(); };
    if (wait) setTimeout(show, wait); else show();
  }
  function newGame(seed) {
    st = F.create(seed); clearSel(); paused = false; rec = false;
    focusView = 22;
    ov.classList.remove('show');
    save(); render();
  }
  function inProgress() { return st.moves.length > 0 && !st.result; }
  function setPaused(v, quiet) {
    if (v && !inProgress()) return;
    if (v === paused) return;
    paused = v; clearSel();
    save(); render();
    if (!quiet) (paused ? $('resume') : pauseBtn).focus({ preventScroll: true });
  }

  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.sq');
    if (!b) return;
    focusView = sqs.indexOf(b);
    tapSquare(+b.dataset.i);
    sqs[focusView].focus({ preventScroll: true });
  });
  // Arrow keys move between squares (in screen order); Enter or Space taps.
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -5, ArrowDown: 5, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d) return;
    e.preventDefault();
    var v = focusView + d;
    if (v < 0 || v > 24 || (Math.abs(d) === 1 && Math.floor(v / 5) !== Math.floor(focusView / 5))) return;
    focusView = v;
    render();
    sqs[v].focus();
  });
  [handTop, handBot].forEach(function (h) {
    h.addEventListener('click', function (e) {
      var c = e.target.closest('.card');
      if (!c) return;
      var keep = { side: c.dataset.side, slot: c.dataset.slot };
      tapCard(c);
      // Keep focus on the same card after it is redrawn.
      var again = document.querySelector('.card[data-side="' + keep.side + '"]' + (keep.slot != null ? '[data-slot="' + keep.slot + '"]' : ''));
      if (again && document.activeElement !== again && e.detail === 0) again.focus({ preventScroll: true });
    });
  });
  passBtn.addEventListener('click', function () {
    if (selCard < 0 || paused) return;
    var side = st.turn, name = F.card(st.hands[side][selCard]).name;
    if (!F.pass(st, selCard)) return;
    clearSel(); save(); render();
    toast(who(side) + ' could not move and gave away ' + name + '.');
  });
  undoBtn.addEventListener('click', function () { if (F.undo(st)) { clearSel(); save(); render(); } });
  newBtn.addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    newGame();
  });
  enterBtn.addEventListener('click', function () {
    var t = window.prompt('Deal code, like U-01234:', '');
    if (t == null) return;
    var seed = F.parseCode(t);
    if (seed == null) { toast('Not a deal code. Codes look like U-01234.'); return; }
    if (inProgress() && !window.confirm('Start deal ' + F.code(seed) + '? This game will be lost.')) return;
    newGame(seed);
  });
  drawBtn.addEventListener('click', function () {
    var a = who(st.turn), b = who(F.other(st.turn));
    if (!window.confirm(a + ' offers a draw. ' + b + ', do you accept?')) return;
    F.agreeDraw(st); finish();
  });
  resignBtn.addEventListener('click', function () {
    var a = who(st.turn), b = who(F.other(st.turn));
    if (!window.confirm(a + ': resign this game? ' + b + ' wins.')) return;
    F.resign(st, st.turn); finish();
  });
  pauseBtn.addEventListener('click', function () { setPaused(!paused); });
  $('resume').addEventListener('click', function () { setPaused(false); });
  $('ov-new').addEventListener('click', function () { newGame(); });
  $('ov-close').addEventListener('click', function () { ov.classList.remove('show'); newBtn.focus(); });
  rotBtn.addEventListener('click', function () { set.rotate = !set.rotate; if (set.rotate) set.ftf = false; saveSet(); render(); });
  ftfBtn.addEventListener('click', function () { set.ftf = !set.ftf; if (set.ftf) set.rotate = false; saveSet(); render(); });
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && ov.classList.contains('show')) { ov.classList.remove('show'); return; }
    if (e.key === 'p' || e.key === 'P' || (e.key === 'Escape' && paused)) { e.preventDefault(); setPaused(!paused); return; }
    if ((e.key === 'u' || e.key === 'U') && !undoBtn.disabled) { e.preventDefault(); undoBtn.click(); }
  });
  // Leaving the page (another app, the screen off) pauses the game.
  document.addEventListener('visibilitychange', function () { if (document.hidden) setPaused(true, true); });
  document.addEventListener('og:exit', function () { setPaused(true, true); });

  // How to play: one card drawn by the same code.
  var ex = cardEl('lantern', { cls: 'idle' });
  ex.tabIndex = -1; ex.setAttribute('aria-hidden', 'true');
  $('howto-card').appendChild(ex);

  if (!load()) st = F.create();
  render();
  if (st.result && !rec) finish();
})();
