// Chinese Chess openings: one opening. Walk: its moves slide in, then each 'why' step lights its pieces, draws its
// arrows and marks its points, with one sentence (Back / Next). Try it: you play your side's moves, the book replies
// come 400 ms later; Show me rings the piece and dots the point; a move off the line slides back. Done with no Show me
// marks it seen. Play from here: a vs computer game on the game page with the line already played (./?from=id&level=l).
(function () {
  'use strict';
  var U = window.XQOUI, XO = window.XiangqiOpenings, X = window.Xiangqi, B = window.XQOBoard, FXo = window.XQOFx;
  var $ = function (id) { return document.getElementById(id); };
  var boardEl = $('xo-board'), main = $('scr-walk'), V = B.mount(boardEl);
  var MOVE_MS = 320, REPLY_MS = 400, BACK_MS = 1200;
  var o = null, k = 0, mode = 'walk', st = null, sel = -1, busy = false, helped = false, seq = 0, hint = null, offLine = false;

  function still() { return !window.FX || !FX.on() || FX.reduced(); }
  function later(fn, ms) { var my = seq; setTimeout(function () { if (my === seq) fn(); }, ms); }
  function say(t) { $('xo-say').textContent = t; }
  function show(id, on) { $(id).hidden = !on; }
  function strip(kind, html) {
    var s = $('xo-strip');
    s.hidden = !kind; s.className = 'strip ' + (kind || '');
    if (kind) s.innerHTML = html;
  }
  function chips(n) {
    var h = '';
    XO.notes(o).forEach(function (m, i) {
      var c = i < n - 1 ? 'past' : i === n - 1 ? 'now' : '';
      h += '<span class="mc ' + c + '">' + (i % 2 ? '' : '<span class="n">' + (i / 2 + 1) + '.</span>') + '<span class="zh">' + m.zh + '</span><small>' + m.wxf + '</small></span>';
    });
    $('xo-moves').innerHTML = h;
  }
  function frame(which) {
    mode = which;
    main.dataset.mode = which;
    main.classList.toggle('modern', U.look() === 'modern' || U.look() === 'papercut');
    main.classList.toggle('flipped', o.side === 'b');
    main.classList.toggle('xo-still', still());   // Effects off or reduced motion: marks just show, no fades
    V.turn(o.side === 'b');
    $('xo-who').innerHTML = '<span class="gl' + (o.side === 'b' ? ' b' : '') + '" aria-hidden="true">' + (o.side === 'b' ? '\u5c07' : '\u5e25') + '</span>' +
      (o.side === 'b' ? 'You play Black \u00b7 <span class="zh" lang="zh-Hant">\u5f8c\u624b</span>' : 'You play Red \u00b7 <span class="zh" lang="zh-Hant">\u5148\u624b</span>') +
      '<span class="tag">' + U.esc(o.tag) + '</span>';
    show('xo-card', which === 'walk'); show('xo-legend', which === 'walk'); show('xo-nav', which === 'walk'); show('xo-act', which === 'walk');
    show('xo-try', which === 'try'); show('xo-done', which === 'done');
    if (which !== 'try') strip(null);
    FXo.clear();
    U.screen('walk');
  }

  // ---- walk ----
  // from: the moves on the board before (0 on a fresh open, so the line slides in from the start)
  function step(nk, animate, from) {
    seq++;
    if (from == null) from = o.steps[k].at;
    var m = XO.marks(o, nk);
    k = nk;
    var b = XO.stateAt(o, m.at).board;
    chips(m.at);
    var grow = animate && !still() && m.at > from && m.at - from <= 6, d0 = 0;
    boardEl.style.setProperty('--d0', '0ms');
    if (grow) {
      // the new moves slide in one by one, then the marks come
      var n = from;
      var one = function () {
        var bb = XO.stateAt(o, n + 1).board, mm = XO.mv(o.moves[n]);
        V.draw(bb, { last: mm }); V.slide(mm[0], mm[1], MOVE_MS - 40);
        FXo.add(V, [{ type: 'land', i: mm[1], delay: MOVE_MS - 60, life: 0.55 }]);
        n++;
        if (n < m.at) later(one, MOVE_MS); else later(marks, MOVE_MS + 60);
      };
      one();
    } else marks();
    function marks() {
      V.draw(b, { lit: m.lit, dots: m.dots, arrows: m.arrows, last: m.last, focus: true });
      if (!still()) {
        V.reveal();
        FXo.add(V, m.arrows.map(function (a, i) {
          return a[2] === 'hit' ? { type: 'spark', i: a[1], delay: 300 + i * 200 + 450, life: 0.45 } :
            a[2] === 'guard' ? { type: 'pulse', i: a[1], delay: 300 + i * 200 + 450, life: 0.6 } : null;
        }).filter(Boolean));
      }
    }
    $('xo-no').innerHTML = (nk + 1) + '<small>of ' + o.steps.length + '</small>';
    $('xo-text').textContent = m.say;
    $('xo-pips').innerHTML = o.steps.map(function (x, j) { return '<i class="' + (j <= nk ? 'on' : '') + '"></i>'; }).join('');
    $('xo-prev').disabled = nk === 0;
    var lastStep = nk === o.steps.length - 1;
    $('xo-next').innerHTML = lastStep ? U.IC.tick + ' Try it' : 'Next ' + U.IC.next;
    $('xo-next').dataset.last = lastStep ? '1' : '';
    boardEl.dataset.step = String(nk); boardEl.dataset.moves = String(m.at);
    say('Step ' + (nk + 1) + ' of ' + o.steps.length + '. ' + m.say + ' ' + V.arrowText(b, m.arrows));
    U.setBack(function () { seq++; U.showList(o.side); });
  }
  U.open = function (op, nk) {
    o = op; k = 0; mode = '';
    U.title(U.name(o, true), '');
    frame('walk');
    step(nk || 0, true, 0);
    setHash('o=' + o.id);
  };
  $('xo-prev').addEventListener('click', function () { if (k > 0) step(k - 1, false); });
  $('xo-next').addEventListener('click', function () { if ($('xo-next').dataset.last) U.tryIt(o); else step(k + 1, true); });
  $('xo-try-b').addEventListener('click', function () { U.tryIt(o); });
  $('xo-play-b').addEventListener('click', function () { U.done(o, false); });

  // ---- Try it ----
  function yourTurn() { return st.moves.length < o.moves.length && st.turn === o.side; }
  function drawTry() {
    var last = st.moves[st.moves.length - 1];
    V.draw(st.board, { last: last ? [last.f, last.t] : null, sel: sel, tgt: sel >= 0 && !busy ? X.targets(st, sel) : [],
      hint: hint ? hint[0] : -1, hintT: hint ? hint[1] : -1 });
    chips(st.moves.length);
    boardEl.dataset.moves = String(st.moves.length);
    boardEl.dataset.state = busy ? 'busy' : yourTurn() ? 'ready' : 'wait';
    $('xo-show').disabled = busy || !yourTurn();
    $('xo-again').disabled = busy || !st.moves.length;
  }
  function wantLine() {
    var n = XO.notes(o)[st.moves.length];
    return '<span class="zh" lang="zh-Hant">' + n.zh + '</span> (' + n.wxf + ')';
  }
  function yourMoveStrip() {
    strip('tip', U.IC.tip + '<span>Your move: ' + wantLine() + '<small>Tap the piece, then its point.</small></span>');
  }
  function theirs() {
    // the book reply, then your move again (or the end)
    if (st.moves.length >= o.moves.length) { later(function () { U.done(o, true); }, 700); return; }
    if (st.turn === o.side) { busy = false; yourMoveStrip(); drawTry(); return; }
    busy = true; drawTry();
    later(function () {
      var ft = XO.mv(o.moves[st.moves.length]);
      X.move(st, ft[0], ft[1]);
      drawTry(); V.slide(ft[0], ft[1]);
      FXo.add(V, [{ type: 'land', i: ft[1], delay: 220, life: 0.5 }]);
      say(XO.notes(o)[st.moves.length - 1].zh + ' played.');
      if (st.moves.length >= o.moves.length) { busy = true; drawTry(); later(function () { U.done(o, true); }, 700); return; }
      busy = false; yourMoveStrip(); drawTry();
    }, REPLY_MS);
  }
  U.tryIt = function (op) {
    o = op; seq++;
    st = X.create(); sel = -1; busy = false; helped = false; hint = null; offLine = false;
    U.title('Try it <span class="zh" lang="zh-Hant">' + o.zh + '</span>', '');
    frame('try');
    boardEl.style.setProperty('--d0', '0ms');
    if (st.turn === o.side) { yourMoveStrip(); drawTry(); } else { strip('tip', U.IC.tip + '<span>Red moves first.<small>Then it is your move.</small></span>'); drawTry(); theirs(); }
    U.setBack(function () { seq++; U.open(o, o.steps.length - 1); });
    setHash('t=' + o.id);
  };
  function tap(i) {
    if (mode !== 'try' || busy || !yourTurn()) return;
    var p = st.board[i];
    if (sel < 0 || (p && X.side(p) === o.side)) {
      sel = p && X.side(p) === o.side ? i : -1;
      FXo.add(V, sel >= 0 ? [{ type: 'tap', i: i, life: 0.4 }] : []);
      drawTry(); return;
    }
    if (X.targets(st, sel).indexOf(i) < 0) { sel = -1; drawTry(); return; }
    var want = XO.mv(o.moves[st.moves.length]), f = sel;
    sel = -1;
    X.move(st, f, i);
    hint = null;
    drawTry(); V.slide(f, i);
    FXo.add(V, [{ type: 'land', i: i, delay: 220, life: 0.5 }]);
    if (f === want[0] && i === want[1]) {
      strip('good', U.IC.tick + '<span><b>Right.</b> ' + wantLineAt(st.moves.length - 1) + '</span>');
      say('Right. ' + XO.notes(o)[st.moves.length - 1].zh);
      theirs();
      return;
    }
    // off the line: say what the book plays, then slide back
    busy = true; offLine = true;
    strip('bad', U.IC.bad + '<span><b>That can work too,</b> but this opening plays ' + wantLineAt(st.moves.length - 1) + '.<small>Your move slides back.</small></span>');
    say('That can work too, but this opening plays ' + XO.notes(o)[st.moves.length - 1].zh + '.');
    drawTry();
    later(function () {
      X.undo(st); busy = false; offLine = false;
      drawTry(); V.slide(i, f);
      yourMoveStrip();
    }, BACK_MS);
  }
  function wantLineAt(n) { var m = XO.notes(o)[n]; return '<span class="zh" lang="zh-Hant">' + m.zh + '</span> (' + m.wxf + ')'; }
  boardEl.addEventListener('click', function (e) {
    var b = e.target.closest('.pt');
    if (!b) return;
    V.focus = V.view(+b.dataset.i);
    tap(+b.dataset.i);
  });
  // Arrow keys move between points (in screen order); Enter or Space taps (a <button>).
  boardEl.addEventListener('keydown', function (e) {
    var d = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d || mode !== 'try') return;
    e.preventDefault();
    var v = V.focus + d;
    if (v < 0 || v > 89 || (Math.abs(d) === 1 && Math.floor(v / 9) !== Math.floor(V.focus / 9))) return;
    V.focus = v; drawTry();
    V.pts[V.view(v)].focus();
  });
  $('xo-show').addEventListener('click', function () {
    if (busy || !yourTurn()) return;
    helped = true;
    hint = XO.mv(o.moves[st.moves.length]); sel = -1;
    strip('tip', U.IC.tip + '<span>Your move: ' + wantLine() + '<small>The ring shows the piece. The dot shows where.</small></span>');
    drawTry();
  });
  $('xo-again').addEventListener('click', function () { U.tryIt(o); });

  // ---- done / Play from here ----
  U.done = function (op, played) {
    o = op; seq++;
    var noHelp = played && !helped;
    if (noHelp && !U.save.seen[o.id]) { U.save.seen[o.id] = 1; U.write(); }
    U.title(U.name(o, true), '');
    frame('done');
    var end = XO.stateAt(o, o.moves.length), last = end.moves[end.moves.length - 1];
    V.draw(end.board, { last: [last.f, last.t] });
    chips(o.moves.length + 1);
    boardEl.dataset.moves = String(o.moves.length); boardEl.dataset.state = 'done';
    if (played) strip(noHelp ? 'good' : 'tip', (noHelp ? U.IC.tick + '<span>You played the ' + U.esc(o.en) + ' with no help.<small>Marked seen in the list.</small></span>' :
      U.IC.tip + '<span>You played the line, with Show me.<small>Try it again with no help to mark it seen.</small></span>'));
    $('xo-done-p').textContent = 'Carry on this game against the computer, as ' + (o.side === 'b' ? 'Black' : 'Red') + '.';
    $('xo-done').classList.remove('pop'); void $('xo-done').offsetWidth; if (!still()) $('xo-done').classList.add('pop');
    say(played ? (noHelp ? 'Well played. ' : '') + 'Play from here against the computer: pick a level.' : 'Play from here against the computer: pick a level.');
    U.setBack(function () { seq++; U.showList(o.side); });
    setHash('d=' + o.id);
  };
  $('xo-done').addEventListener('click', function (e) {
    var b = e.target.closest('[data-level]');
    if (b) { location.href = './?from=' + o.id + '&level=' + b.dataset.level; return; }
    if (e.target.closest('#xo-replay')) U.open(o, 0);
    if (e.target.closest('#xo-nextop')) {
      var side = XO.LIST.filter(function (x) { return x.side === o.side; }), i = side.indexOf(o);
      U.open(side[(i + 1) % side.length], 0);
    }
  });

  // ---- open: #o=<id> a walkthrough, #t=<id> Try it, #d=<id> Play from here, else the list ----
  var hashSet = '';
  function setHash(h) {
    hashSet = '#' + h;
    if (location.hash !== hashSet) try { history.replaceState(history.state, '', hashSet); } catch (e) { /* ignore */ }
  }
  function route() {
    if (location.hash && location.hash === hashSet) return;
    var h = /^#([otd])=([a-z-]+)$/.exec(location.hash), op = h && XO.byId(h[2]);
    seq++;
    if (op && h[1] === 't') U.tryIt(op);
    else if (op && h[1] === 'd') U.done(op, false);
    else if (op) U.open(op, 0);
    else { var t = /^#tab=([rb])$/.exec(location.hash); U.showList(t ? t[1] : U.tab); }   // phone back: keep the tab the player was on
  }
  if (document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', route); else setTimeout(route, 0);
  window.addEventListener('hashchange', route);
  // For the browser test.
  window.XQOpenUI = { get st() { return st; }, get o() { return o; }, get k() { return k; }, get mode() { return mode; }, get busy() { return busy; }, get offLine() { return offLine; } };
})();
