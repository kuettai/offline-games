// Crazy Eights UI: the table, your hand (tap or drag a card to the pile), the stock, the suit box after an 8,
// computer turns, the pass-the-phone cover for 2 players, rounds and scores, the New game box, save, stats.
(function () {
  'use strict';
  var E = window.Eights;
  var KEY = 'og.eights.v1', SET_KEY = 'og.eights.settings';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var tableEl = $('table'), oppsEl = $('opps'), stockEl = $('stock'), pileEl = $('pile'), pileTop = $('pile-top'), pileUnder = $('pile-under');
  var chipEl = $('chip'), handEl = $('hand'), turnMain = $('turn-main'), turnSub = $('turn-sub'), scoresEl = $('scores');
  var drawBtn = $('drawbtn'), newBtn = $('new'), nextBtn = $('nextbtn'), scoresBtn = $('scoresbtn'), setupEl = $('setup'), suitOv = $('suit-ov'), ov = $('overlay'), coverEl = $('cover'), toastEl = $('toast');
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var BOTS = ['Owl', 'Fox', 'Bee'];
  var LEVELS = { easy: 1, medium: 1, hard: 1 };

  var set = readSet();
  var S = null;        // saved: { v, mode: 'cpu'|'two', level, g (Eights state), cover, rec }
  var botTimer = 0, toastTimer = 0, roundTimer = 0;
  var botRng = Math.random;

  function readSet() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(SET_KEY)); } catch (e) { /* ignore */ }
    s = s || {};
    return { mode: s.mode === 'two' ? 'two' : 'cpu', bots: s.bots >= 1 && s.bots <= 3 ? s.bots | 0 : 1, level: LEVELS[s.level] ? s.level : 'medium',
      draw: s.draw === 'one' ? 'one' : 'until', to: s.to === 0 ? 0 : 100 };
  }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  function save() { if (S) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || !E.valid(s.g)) return null;
      s.mode = s.mode === 'two' ? 'two' : 'cpu';
      if (s.mode === 'two' && s.g.n !== 2) return null;
      s.level = LEVELS[s.level] ? s.level : 'medium';
      s.cover = !!s.cover && s.mode === 'two';
      return s;
    } catch (e) { return null; }
  }

  // ---- who is who ----
  var G = function () { return S.g; };
  function two() { return S.mode === 'two'; }
  function human(p) { return two() || p === 0; }
  function nameOf(p) { return two() ? 'Player ' + (p + 1) : p === 0 ? 'You' : BOTS[p - 1]; }
  // The hand on show: yours, or in 2 players the one whose turn it is (none under the cover).
  function viewer() { return two() ? (S.g.phase === 'play' || S.g.phase === 'suit' ? S.g.turn : S.view || 0) : 0; }
  function myTurn() { var g = G(); return (g.phase === 'play' || g.phase === 'suit') && human(g.turn) && !S.cover; }

  // ---- drawing ----
  function cardHTML(c, tag, extra) {
    var r = E.rank(c), s = E.suit(c);
    return '<' + tag + ' class="pc' + (E.red(c) ? ' red' : '') + (r > 10 ? ' face' : '') + (extra || '') + '" data-c="' + c + '"' +
      (tag === 'button' ? ' type="button"' : '') + '><span class="rk" aria-hidden="true">' + E.RANKS[r] + '</span><svg class="su" aria-hidden="true"><use href="#su' + s + '"/></svg>' +
      '<svg class="big" aria-hidden="true"><use href="#su' + s + '"/></svg></' + tag + '>';
  }
  function suitChip(s) { return '<svg aria-hidden="true"><use href="#su' + s + '"/></svg>' + E.SUITS[s].charAt(0).toUpperCase() + E.SUITS[s].slice(1); }
  // Hand layout: card width from the hand width; each visible strip at least 44 px; rows when it is full.
  function layout(n) {
    var W = handEl.clientWidth || 360;
    var cw = Math.max(50, Math.min(64, Math.floor(W / 6)));
    var per = Math.max(1, Math.floor((W - cw) / 44) + 1);
    var rows = Math.max(1, Math.ceil(n / per)), perRow = Math.ceil(n / rows);
    var rowStep = Math.round(cw * 0.62);
    return { cw: cw, W: W, rows: rows, perRow: perRow, rowStep: rowStep, h: (rows - 1) * rowStep + cw * 1.4 + 14 };
  }
  function sortHand(h) {
    return h.slice().sort(function (a, b) {
      var a8 = E.rank(a) === 8, b8 = E.rank(b) === 8;
      if (a8 !== b8) return a8 ? 1 : -1;
      return E.suit(a) - E.suit(b) || E.rank(a) - E.rank(b);
    });
  }
  function render(anim) {
    var before = anim ? snap() : null;
    var g = G(), v = viewer(), lock = !myTurn();
    // Other players.
    var others = [];
    for (var i = 1; i < g.n; i++) others.push((v + i) % g.n);
    oppsEl.innerHTML = others.map(function (p) {
      var k = g.hands[p].length, f = '';
      for (var j = 0; j < Math.min(k, 7); j++) f += '<i style="left:' + j * 7 + 'px"></i>';
      return '<div class="opp' + (g.turn === p && (g.phase === 'play' || g.phase === 'suit') ? ' on' : '') + '" data-p="' + p + '" aria-label="' + nameOf(p) + ', ' + k + (k === 1 ? ' card' : ' cards') + ', ' + g.scores[p] + ' points">' +
        '<div class="fan" aria-hidden="true">' + f + '</div><b aria-hidden="true">' + nameOf(p) + '</b><span class="sub" aria-hidden="true">' + k + (k === 1 ? ' card' : ' cards') + ' \u00b7 ' + g.scores[p] + '</span></div>';
    }).join('');
    // Stock and pile.
    var dn = E.drawable(g), canD = myTurn() && g.phase === 'play' && E.canDraw(g);
    stockEl.classList.toggle('empty', !g.stock.length);
    stockEl.classList.toggle('can', canD);
    stockEl.disabled = !canD;
    $('stock-n').textContent = g.stock.length + ' left';
    stockEl.setAttribute('aria-label', 'Stock, ' + g.stock.length + ' cards' + (canD ? '. Draw a card' : ''));
    var t = E.top(g), under = g.pile.length > 1 ? g.pile[g.pile.length - 2] : null;
    pileTop.innerHTML = cardHTML(t, 'span', '');
    pileUnder.innerHTML = under == null ? '' : cardHTML(under, 'span', ' under');
    var asked = E.rank(t) === 8 && g.phase !== 'suit';
    var chipWas = chipEl.hidden ? -1 : +chipEl.dataset.s;
    chipEl.hidden = !asked;
    if (asked) {
      chipEl.innerHTML = suitChip(g.suit); chipEl.dataset.s = g.suit;
      if (chipWas !== g.suit && anim && !REDUCED) { chipEl.classList.remove('new'); void chipEl.offsetWidth; chipEl.classList.add('new'); }
    }
    pileEl.setAttribute('aria-label', 'Pile: ' + E.name(t) + (asked ? ', ' + E.SUITS[g.suit] + ' asked' : ''));
    // The hand.
    var showHand = !(two() && S.cover);
    var hand = showHand ? sortHand(g.hands[v]) : [];
    var L = layout(hand.length);
    handEl.style.setProperty('--cw', L.cw + 'px');
    handEl.style.height = L.h + 'px';
    var html = '';
    hand.forEach(function (c, k) {
      var row = Math.floor(k / L.perRow), col = k - row * L.perRow, inRow = Math.min(L.perRow, hand.length - row * L.perRow);
      var step = inRow > 1 ? Math.min(L.cw + 6, (L.W - L.cw) / (inRow - 1)) : 0;
      var x0 = (L.W - (step * (inRow - 1) + L.cw)) / 2;
      var ok = !lock && g.phase === 'play' && E.fits(g, c);
      html += cardHTML(c, 'button', ok ? ' ok' : ' no').replace('data-c=', 'style="left:' + Math.round(x0 + col * step) + 'px;top:' + (row * L.rowStep + (ok ? 0 : 12)) +
        'px;z-index:' + (k + 1) + '" aria-label="' + E.name(c) + (ok ? ', can play' : '') + '"' + (ok ? '' : ' aria-disabled="true"') + ' data-c=');
    });
    handEl.innerHTML = html;
    handEl.setAttribute('aria-label', two() ? nameOf(v) + "'s hand" : 'Your hand');
    // Words.
    var w = words();
    turnMain.textContent = w[0]; turnSub.textContent = w[1];
    scoresEl.innerHTML = (function () {
      var s = '';
      for (var p = 0; p < g.n; p++) s += '<span>' + nameOf(p) + ' <b>' + g.scores[p] + '</b></span>';
      return s + '<span>' + (g.opts.to ? 'To ' + g.opts.to : 'One round') + ' \u00b7 Round ' + g.round + '</span>';
    })();
    var pass = myTurn() && g.phase === 'play' && E.canPass(g);
    drawBtn.querySelector('span').textContent = pass ? 'Pass' : 'Draw';
    drawBtn.disabled = !(canD || pass);
    drawBtn.classList.toggle('go', canD || pass);
    // Between rounds (and at game end) the box can be closed to see the table: these buttons are the way on.
    var end = g.phase === 'round' || g.phase === 'game';
    drawBtn.hidden = end;
    nextBtn.hidden = g.phase !== 'round';
    scoresBtn.hidden = !end;
    drawBtn.parentNode.classList.toggle('three', g.phase === 'round');
    renderCover();
    if (before) flip(before, anim);
  }
  function words() {
    var g = G(), p = g.turn, me = nameOf(p);
    if (g.phase === 'game' || g.phase === 'round') {
      var r = g.result, w = nameOf(r.winner);
      return [g.phase === 'game' ? nameOf(r.game) + (r.game === 0 && !two() ? ' win the game!' : ' wins the game!') : (r.winner === 0 && !two() ? 'You win the round!' : w + ' wins the round.'),
        (r.blocked ? 'No one could play: fewest points won. ' : '') + (g.phase === 'game' ? 'Tap New game to play again.' : 'Tap Next round to go on.')];
    }
    var tp = E.top(g), ask = E.rank(tp) === 8 ? E.SUITS[g.suit] : E.SUITS[g.suit] + ' or a ' + E.RANKS[E.rank(tp)];
    if (!human(p)) return [me + (g.phase === 'suit' ? ' is naming a suit\u2026' : ' is thinking\u2026'), ''];
    var head = two() ? me + ', your turn' : 'Your turn';
    if (g.phase === 'suit') return [head, 'Name a suit for your 8.'];
    if (E.legal(g).length) return [head, (g.drew ? 'You drew the ' + E.name(g.hands[p][g.hands[p].length - 1]) + '. ' : '') + 'Play ' + ask + (E.rank(tp) === 8 ? ' or an 8.' : ', or an 8.')];
    if (E.canDraw(g)) return [head, g.drew ? 'Still no card fits: draw again.' : 'No card fits: draw from the stock.'];
    return [head, g.drew ? 'It does not fit: pass.' : 'No card fits and the stock is empty: pass.'];
  }
  // Card boxes before a change, for the slide.
  function snap() {
    var m = {};
    handEl.querySelectorAll('.pc').forEach(function (e) { m['h' + e.dataset.c] = e.getBoundingClientRect(); });
    oppsEl.querySelectorAll('.opp').forEach(function (e) { m['o' + e.dataset.p] = e.querySelector('.fan').getBoundingClientRect(); });
    m.stock = stockEl.getBoundingClientRect();
    return m;
  }
  function slide(el, from, dur, back) {
    if (REDUCED || !el || !from || !el.animate) return;
    var now = el.getBoundingClientRect(), dx = from.left - now.left, dy = from.top - now.top, sc = from.width / (now.width || 1);
    el.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sc + ')', transformOrigin: '0 0' }, { transform: 'none', transformOrigin: '0 0' }],
      { duration: dur || 260, easing: 'cubic-bezier(.2,.7,.3,1)' });
  }
  // anim: { kind: 'play'|'draw', p, c }
  function flip(b, a) {
    if (a.kind === 'play') slide(pileTop.firstChild, b['h' + a.c] || b['o' + a.p], 280);
    else if (a.kind === 'draw') {
      var el = handEl.querySelector('.pc[data-c="' + a.c + '"]');
      if (el && human(a.p)) slide(el, b.stock, 280);
      else {
        var fan = oppsEl.querySelector('.opp[data-p="' + a.p + '"] .fan i:last-child');
        if (fan) slide(fan, b.stock, 260);
      }
    }
  }
  function renderCover() {
    var g = G();
    var on = two() && S.cover && (g.phase === 'play' || g.phase === 'suit');
    coverEl.hidden = !on;
    tableEl.inert = on;
    if (!on) return;
    var p = g.turn, o = (p + 1) % 2, l = g.last;
    $('cv-title').textContent = 'Pass to ' + nameOf(p);
    $('cv-go').textContent = 'I\u2019m ' + nameOf(p);
    var txt = l && l.p === o ? nameOf(o) + (l.kind === 'play' ? ' played the ' + E.name(l.c) + (l.suit != null ? ' and named ' + E.SUITS[l.suit] : '') + '.' : l.kind === 'pass' ? ' passed.' : ' drew a card.') + ' '
      : 'Round ' + g.round + '. ';
    $('cv-text').textContent = txt + nameOf(p) + ' has ' + g.hands[p].length + ' cards, ' + nameOf(o) + ' has ' + g.hands[o].length + '.';
    $('cv-top').innerHTML = cardHTML(E.top(g), 'span', '');
    $('cv-small').textContent = nameOf(o) + ', look away now.';
  }

  // ---- moves ----
  function after(anim) {
    var g = G();
    if (two() && (g.phase === 'play' || g.phase === 'suit') && anim && anim.turnFrom != null && anim.turnFrom !== g.turn) S.cover = true;
    save();
    render(S.cover ? null : anim);
    if (g.phase === 'suit' && human(g.turn) && !S.cover) openSuit();
    if (g.phase === 'round' || g.phase === 'game') endShown();
    schedule();
    if (S.cover) setTimeout(function () { $('cv-go').focus(); }, 0);
  }
  function act(fn, kind, c) {
    var g = G(), p = g.turn, e = fn();
    if (e) return e;
    after({ kind: kind, p: p, c: c != null ? c : g.last && g.last.c, turnFrom: p });
    return '';
  }
  function tapCard(c) {
    var g = G();
    if (!myTurn() || g.phase !== 'play') return;
    if (!E.fits(g, c)) {
      var tp = E.top(g);
      toast('That card does not fit. Play ' + (E.rank(tp) === 8 ? 'a ' + E.SUIT1[g.suit] : 'a ' + E.SUIT1[g.suit] + ' or a ' + E.RANKS[E.rank(tp)]) + ', or an 8.');
      var el = handEl.querySelector('.pc[data-c="' + c + '"]');
      if (el) { el.classList.remove('nudge'); void el.offsetWidth; el.classList.add('nudge'); }
      return;
    }
    act(function () { return E.play(g, c); }, 'play', c);
  }
  function drawOrPass() {
    var g = G();
    if (!myTurn() || g.phase !== 'play') return;
    if (E.canDraw(g)) act(function () { return E.draw(g); }, 'draw');
    else if (E.canPass(g)) act(function () { return E.pass(g); }, 'pass');
    else if (E.legal(g).length) toast('A card fits: play it. You draw only when none fits.');
  }
  function openSuit() {
    suitOv.classList.add('show');
    var best = 0, n = [0, 0, 0, 0];
    G().hands[G().turn].forEach(function (c) { if (E.rank(c) !== 8) n[E.suit(c)]++; });
    for (var s = 1; s < 4; s++) if (n[s] > n[best]) best = s;
    suitOv.querySelector('[data-s="' + best + '"]').focus();
  }
  suitOv.addEventListener('click', function (e) {
    var b = e.target.closest('[data-s]');
    if (!b || G().phase !== 'suit' || !myTurn()) return;
    suitOv.classList.remove('show');
    var g = G(), p = g.turn;
    E.pickSuit(g, +b.dataset.s);
    after({ kind: 'suit', p: p, turnFrom: p });
  });

  // Computer turns, one step at a time so they can be followed.
  function schedule() {
    clearTimeout(botTimer);
    var g = G();
    if (g.phase !== 'play' && g.phase !== 'suit') return;
    if (human(g.turn)) return;
    var m = E.botMove(g, S.level, botRng);
    var wait = REDUCED ? 250 : m.t === 'draw' && g.drew ? 380 : m.t === 'suit' ? 450 : 700;
    botTimer = setTimeout(function () {
      var p = g.turn, c = m.c;
      if (m.t === 'play') {
        E.play(g, c);
        if (g.phase === 'suit') { E.pickSuit(g, m.s); }
      } else E.doBot(g, m);
      after({ kind: m.t === 'draw' ? 'draw' : 'play', p: p, c: m.t === 'draw' ? g.hands[p][g.hands[p].length - 1] : c, turnFrom: p });
      if (m.t === 'play' && E.rank(c) === 8 && g.phase === 'play') toast(nameOf(p) + ' plays an 8 and names ' + E.SUITS[g.suit] + '.');
    }, wait);
  }

  // ---- round and game end ----
  function endShown() {
    var g = G(), r = g.result;
    if (g.phase === 'game' && !S.rec) {
      S.rec = true; save();
      if (window.Stats) {
        if (two()) Stats.record('eights', { result: 'end', level: 'two', extra: { two: 1 } });
        else {
          var ex = {}; ex[S.level] = r.game === 0 ? 1 : 0;
          Stats.record('eights', { result: r.game === 0 ? 'win' : 'loss', level: S.level, extra: ex });
        }
      }
      if (FX && (two() || r.game === 0)) setTimeout(function () { FX.confetti(); FX.vibrate(30); }, REDUCED ? 0 : 500);
    }
    clearTimeout(roundTimer);
    roundTimer = setTimeout(showResult, REDUCED ? 0 : 700);
  }
  function showResult() {
    var g = G(), r = g.result;
    if (!r) return;
    var game = g.phase === 'game';
    $('ov-title').textContent = game ? (two() || r.game !== 0 ? nameOf(r.game) + ' wins!' : 'You win!') : (two() || r.winner !== 0 ? nameOf(r.winner) + ' wins the round' : 'You win the round!');
    $('ov-text').textContent = (r.blocked ? 'No one could play, so the fewest points won. ' : nameOf(r.winner) + (r.winner === 0 && !two() ? ' played' : ' played') + ' every card. ') +
      (game ? (g.opts.to ? 'Someone reached ' + g.opts.to + ': lowest score wins.' : '') : 'Points left in hands are added.');
    var rows = '';
    for (var p = 0; p < g.n; p++) rows += '<tr' + (p === (game ? r.game : r.winner) ? ' class="win"' : '') + '><td>' + nameOf(p) + '</td><td>+' + r.add[p] + '</td><td>' + g.scores[p] + '</td></tr>';
    $('ov-rows').innerHTML = rows;
    $('ov-next').textContent = game ? 'New game' : 'Next round';
    ov.classList.add('show');
    $('ov-next').focus();
  }
  function goOn() {
    ov.classList.remove('show');
    var g = G();
    if (g.phase === 'game') { openSetup(); return; }
    if (g.phase !== 'round') return;
    E.nextRound(g);
    if (two()) S.cover = true;
    after(null);
  }
  function closeResult() { ov.classList.remove('show'); var b = nextBtn.hidden ? scoresBtn : nextBtn; if (!b.hidden) b.focus(); }
  $('ov-next').addEventListener('click', goOn);
  nextBtn.addEventListener('click', goOn);
  scoresBtn.addEventListener('click', showResult);
  $('ov-close').addEventListener('click', closeResult);
  $('cv-go').addEventListener('click', function () {
    S.cover = false; save(); render(null);
    var g = G();
    if (g.phase === 'suit') openSuit();
    else { var f = handEl.querySelector('.pc.ok') || drawBtn; if (f && !f.disabled) f.focus(); }
  });

  // ---- new game ----
  function inProgress() { return S && (S.g.phase === 'play' || S.g.phase === 'suit') && (S.g.round > 1 || S.g.pile.length > 1 || S.g.drew > 0); }
  function newGame() {
    clearTimeout(botTimer); clearTimeout(roundTimer);
    ov.classList.remove('show'); suitOv.classList.remove('show');
    var n = set.mode === 'two' ? 2 : set.bots + 1;
    S = { v: 1, mode: set.mode, level: set.level, g: E.create(n, { draw: set.draw, to: set.to }), cover: set.mode === 'two', rec: false };
    after(null);
  }
  var pick = {};
  function openSetup() {
    pick = { mode: set.mode, bots: String(set.bots), level: set.level, draw: set.draw, to: String(set.to) };
    drawSetup();
    setupEl.classList.add('show');
    var on = setupEl.querySelector('.btn[aria-pressed="true"]');
    (on || $('su-go')).focus();
  }
  function drawSetup() {
    setupEl.querySelectorAll('.seg .btn').forEach(function (bt) { bt.setAttribute('aria-pressed', String(pick[bt.dataset.k]) === bt.dataset.v ? 'true' : 'false'); });
    $('su-cpu').hidden = pick.mode !== 'cpu';
  }
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    pick[bt.dataset.k] = bt.dataset.v;
    drawSetup();
  });
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    set = { mode: pick.mode === 'two' ? 'two' : 'cpu', bots: +pick.bots || 1, level: LEVELS[pick.level] ? pick.level : 'medium', draw: pick.draw === 'one' ? 'one' : 'until', to: pick.to === '0' ? 0 : 100 };
    saveSet();
    setupEl.classList.remove('show');
    newGame();
  });
  $('su-x').addEventListener('click', function () { setupEl.classList.remove('show'); if (!S) newGame(); else newBtn.focus(); });
  newBtn.addEventListener('click', openSetup);

  // ---- input ----
  drawBtn.addEventListener('click', drawOrPass);
  stockEl.addEventListener('click', drawOrPass);
  // Press a card: a drag starts after 6 px; let go over the pile to play it. No drag: a tap.
  var drag = null, dragged = 0;
  handEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.pc');
    if (!el || e.button > 0 || !myTurn()) return;
    drag = { el: el, c: +el.dataset.c, x: e.clientX, y: e.clientY, on: false, id: e.pointerId, over: false };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old browsers */ }
  });
  handEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (dx * dx + dy * dy < 36 || drag.el.classList.contains('no')) return;
      drag.on = true; drag.el.classList.add('drag');
    }
    drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    var r = pileEl.getBoundingClientRect(), over = e.clientX > r.left - 20 && e.clientX < r.right + 20 && e.clientY > r.top - 20 && e.clientY < r.bottom + 30;
    if (over !== drag.over) { drag.over = over; pileEl.classList.toggle('drop-ok', over); }
    e.preventDefault();
  });
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    pileEl.classList.remove('drop-ok');
    if (!d.on) return;   // a tap: the click that follows plays it (so no box opened here gets that click)
    dragged = Date.now();
    var from = d.el.getBoundingClientRect();
    if (d.over && !cancel) {
      var g = G(), p = g.turn;
      if (!E.play(g, d.c)) {
        after({ kind: 'play', p: p, c: d.c, turnFrom: p });
        return;
      }
    }
    d.el.classList.remove('drag'); d.el.style.transform = '';
    slide(d.el, from, 160);
  }
  handEl.addEventListener('pointerup', function (e) { endDrag(e, false); });
  handEl.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  handEl.addEventListener('click', function (e) {
    // A tap, or Enter / Space on a card button. Not the click at the end of a drag.
    if (Date.now() - dragged < 400) return;
    var el = e.target.closest('.pc');
    if (el) { tapCard(+el.dataset.c); var f = handEl.querySelector('.pc.ok') || drawBtn; if (f && !f.disabled && document.activeElement === document.body) f.focus(); }
  });
  document.addEventListener('keydown', function (e) {
    if (!S) return;
    if (e.key === 'Escape') {
      if (setupEl.classList.contains('show')) { setupEl.classList.remove('show'); if (!S) newGame(); return; }
      if (ov.classList.contains('show')) { closeResult(); return; }
    }
    if (setupEl.classList.contains('show') || ov.classList.contains('show') || suitOv.classList.contains('show') || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === 'd' || e.key === 'D') && myTurn()) { drawOrPass(); e.preventDefault(); }
  });
  function toast(msg) {
    toastEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.textContent = ''; }, 3500);
  }
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (S) render(null); }, 100); });
  window.addEventListener('pagehide', save);
  document.addEventListener('og:exit', function () { clearTimeout(botTimer); save(); });

  // ---- start ----
  S = load();
  if (S) {
    render(null);
    var g0 = G();
    if (g0.phase === 'suit' && human(g0.turn) && !S.cover) openSuit();
    if (g0.phase === 'round' || g0.phase === 'game') showResult();
    schedule();
  } else {
    openSetup();
    S = { v: 1, mode: set.mode, level: set.level, g: E.create(set.mode === 'two' ? 2 : set.bots + 1, { draw: set.draw, to: set.to }), cover: set.mode === 'two', rec: false };
    render(null);
    S = null;
    setupEl.classList.add('show');
  }
  // Tests drive the computer with a fixed random (window.__e8rng).
  if (window.__e8rng) botRng = window.__e8rng;
})();
