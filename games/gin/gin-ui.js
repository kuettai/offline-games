// Gin Rummy UI: against the computer (Easy / Medium / Hard, in a Web Worker) or two players on one phone
// (a cover hides the hand between turns). Tap the stock or the pile to take a card; tap a card to pick it,
// again (or the pile) to throw it; drag works too. Knock throws the picked card and ends the hand.
// Saved after every move (og.gin.v1: each hand's seed, dealer and move tokens). No undo: the stock is hidden.
(function () {
  'use strict';
  var G = window.Gin, KEY = 'og.gin.v1', SET_KEY = 'og.gin.settings';
  var FX = window.FX || null;
  var $ = function (id) { return document.getElementById(id); };
  var tableEl = $('table'), handEl = $('hand'), oppEl = $('opp'), stockEl = $('stock'), pileEl = $('pile'), sayEl = $('say');
  var dwEl = $('dwline'), knockBtn = $('knock'), coverEl = $('cover'), setupEl = $('setup'), endEl = $('end'), statusEl = $('status');
  var LEVEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  var REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // S (saved): { v, mode: 'cpu'|'two', level, hands: [{ seed, dealer, moves }], cover: bool, rec: bool, seen: n hands whose end was shown }
  var S = null, H = null, results = [];   // H: the hand now (Gin.replay); results: ends of finished hands
  var sel = -1, think = { id: 0, on: false }, worker = null, workerBad = false, toastTimer = 0;
  var set = { mode: 'cpu', level: 'medium' };
  try { var s0 = JSON.parse(localStorage.getItem(SET_KEY)); if (s0) { if (s0.mode === 'two') set.mode = 'two'; if (LEVEL[s0.level]) set.level = s0.level; } } catch (e) { /* ignore */ }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }

  // ---- the 52 card faces, made once ----
  function face(c) {
    var el = document.createElement('button'), r = G.rank(c), su = G.suit(c);
    el.type = 'button';
    el.className = 'gc' + (G.red(c) ? ' red' : '') + (r > 9 ? ' face' : '');
    el.dataset.c = c;
    el.setAttribute('aria-label', G.name(c));
    el.innerHTML = '<span class="rk" aria-hidden="true">' + G.RANKS[r] + '</span><svg class="s1" aria-hidden="true"><use href="#su' + su + '"/></svg>' +
      '<svg class="big" aria-hidden="true"><use href="#su' + su + '"/></svg>';
    return el;
  }
  var cardEls = [];
  for (var c = 0; c < 52; c++) cardEls.push(face(c));
  function back() { var e = document.createElement('div'); e.className = 'gc back'; e.setAttribute('aria-hidden', 'true'); return e; }
  var stockBack = back();
  stockEl.insertBefore(stockBack, stockEl.firstChild);

  // ---- state ----
  function cpu() { return S.mode === 'cpu'; }
  function pname(p, cap) {
    if (cpu()) return p === 0 ? (cap === false ? 'you' : 'You') : (cap === false ? 'the computer' : 'Computer');
    return 'Player ' + (p + 1);
  }
  function cur() { return S.hands[S.hands.length - 1]; }
  function rebuild() {
    results = [];
    for (var i = 0; i < S.hands.length; i++) {
      var hd = S.hands[i], h = G.replay(hd.seed, hd.dealer, hd.moves);
      hd.moves = hd.moves.slice(0, h.ok);
      if (i < S.hands.length - 1 && !h.end) { S.hands = S.hands.slice(0, i + 1); }
      if (h.end) results.push(h.end);
      H = h;
      if (!h.end) break;
    }
  }
  function tally() { return G.tally(results); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || !Array.isArray(s.hands) || !s.hands.length) return null;
      s.mode = s.mode === 'two' ? 'two' : 'cpu';
      if (!LEVEL[s.level]) s.level = 'medium';
      s.hands = s.hands.filter(function (h) { return h && typeof h.seed === 'number' && (h.dealer === 0 || h.dealer === 1) && Array.isArray(h.moves); });
      if (!s.hands.length) return null;
      s.rec = !!s.rec; s.seen = +s.seen || 0; s.started = true;
      s.cover = s.mode === 'two';   // reopening a two-player game always starts covered
      return s;
    } catch (e) { return null; }
  }
  function seed() { return Math.floor(Math.random() * 4294967296) >>> 0; }
  function newGame(mode, level) {
    stopThink();
    S = { v: 1, mode: mode, level: level, hands: [{ seed: seed(), dealer: Math.random() < 0.5 ? 0 : 1, moves: [] }], cover: mode === 'two', rec: false, seen: 0, started: true };
    sel = -1;
    rebuild(); save();
    endEl.classList.remove('show');
    render({ deal: true });
    afterMove();
  }
  function nextHand() {
    var t = tally();
    if (t.over) { endEl.classList.remove('show'); openSetup(); return; }
    var last = cur();
    S.hands.push({ seed: seed(), dealer: 1 - last.dealer, moves: [] });
    S.cover = S.mode === 'two';
    sel = -1;
    rebuild(); save();
    endEl.classList.remove('show');
    render({ deal: true });
    afterMove();
  }

  // Who is looking at the table: in a two-player game the player to move (none while covered).
  function viewer() {
    if (cpu()) return 0;
    if (S.cover || H.end) return null;
    return H.turn;
  }
  function myTurn() { var v = viewer(); return v != null && !H.end && H.turn === v && !think.on; }

  // ---- drawing ----
  function sizes() {
    var w = handEl.clientWidth || 360;
    var cw = w < 300 ? 44 : w < 340 ? 48 : 54;
    return { w: w, cw: cw, gap: w < 300 ? 8 : 10 };
  }
  // The hand in its groups: the best melds first, then the loose cards (low to high).
  function groups(cards) {
    var b = G.best(cards);
    return { melds: b.melds, dead: b.dead, dw: b.dw };
  }
  function rects() {
    var out = {};
    cardEls.forEach(function (e, c) { if (e.isConnected) out[c] = e.getBoundingClientRect(); });
    return out;
  }
  // anim: { deal } for a new hand, { from: {card: rect} } for cards that arrive from a hidden place; null for none.
  function render(anim) {
    var before = !REDUCED && anim ? rects() : null;
    var v = viewer(), t = tally(), sc = t.score, h = H;
    // Scores
    [0, 1].forEach(function (p) {
      var el = $('pl' + p), who = pname(p) + (cpu() && p === 1 ? ' (' + LEVEL[S.level] + ')' : '');
      el.querySelector('.who').textContent = who;
      el.querySelector('b').textContent = sc[p];
      el.querySelector('i').style.width = Math.min(100, sc[p]) + '%';
      el.classList.toggle('turn', !h.end && h.turn === p);
      el.setAttribute('aria-label', who + ': ' + sc[p] + ' points');
    });
    $('meta').textContent = 'Hand ' + S.hands.length + ' \u00b7 to 100 \u00b7 ' + pname(h.dealer) + ' dealt';
    // The other hand: backs (the computer's, or the waiting player's).
    var other = cpu() ? 1 : v == null ? 1 - h.turn : 1 - v;
    var on = h.hands[other].length, ow = 30, ostep = Math.min(13, ((handEl.clientWidth || 340) - 40 - ow) / Math.max(1, on - 1));
    oppEl.style.setProperty('--ocw', ow + 'px');
    oppEl.style.width = (ow + ostep * Math.max(0, on - 1)) + 'px';
    oppEl.textContent = '';
    for (var i = 0; i < on; i++) { var bk = back(); bk.style.setProperty('--cw', ow + 'px'); bk.style.left = (i * ostep) + 'px'; oppEl.appendChild(bk); }
    oppEl.setAttribute('aria-label', (cpu() ? 'Computer' : pname(other)) + ': ' + on + ' cards');
    // Stock and pile
    $('stock-n').textContent = String(h.stock.length);
    stockEl.setAttribute('aria-label', 'Stock, ' + h.stock.length + ' cards' + (canDraw() ? '. Take the top card' : ''));
    var top = h.pile[h.pile.length - 1];
    [].slice.call(pileEl.querySelectorAll('.gc')).forEach(function (e) { if (+e.dataset.c !== top) e.remove(); });
    if (top != null && cardEls[top].parentNode !== pileEl) pileEl.appendChild(cardEls[top]);
    if (top != null) { var te = cardEls[top]; te.style.left = '0px'; te.style.top = '0px'; te.style.zIndex = 1; te.classList.remove('sel', 'new', 'dead'); te.tabIndex = -1; te.setAttribute('aria-hidden', 'true'); te.style.removeProperty('--cw'); }
    pileEl.setAttribute('aria-label', 'Pile' + (top != null ? ', top card ' + G.name(top) : ', empty') + (canDraw() ? '. Take it' : canThrowNow() && sel >= 0 ? '. Throw the picked card here' : ''));
    stockEl.classList.toggle('can', canDraw());
    pileEl.classList.toggle('can', canDraw() && top != null || canThrowNow() && sel >= 0);
    // Your hand
    [].slice.call(handEl.children).forEach(function (e) { if (e.classList.contains('mbar') || (e.classList.contains('gc') && (v == null || h.hands[v].indexOf(+e.dataset.c) < 0))) e.remove(); });
    var info = null;
    if (v != null) {
      var cards = h.hands[v], gr = groups(cards), z = sizes(), n = cards.length;
      info = gr;
      handEl.style.setProperty('--cw', z.cw + 'px');
      var ng = gr.melds.length + (gr.dead.length && gr.melds.length ? 1 : 0) - 1;
      var step = Math.min(z.cw + 3, (z.w - z.cw - z.gap * Math.max(0, ng)) / Math.max(1, n - 1));
      var list = [], x = 0, bars = [];
      gr.melds.forEach(function (m) { var x0 = x; m.forEach(function (c) { list.push([c, x, false]); x += step; }); bars.push([x0, x - 3]); x += z.gap; });
      gr.dead.forEach(function (c) { list.push([c, x, true]); x += step; });
      var total = list.length ? list[list.length - 1][1] + z.cw : 0, off = Math.max(0, (z.w - total) / 2);
      var lastDraw = h.log.length && h.log[h.log.length - 1].p === v && (h.log[h.log.length - 1].t === 's' || h.log[h.log.length - 1].t === 'p') ? h.log[h.log.length - 1].c : -1;
      list.forEach(function (o, k) {
        var e = cardEls[o[0]];
        if (e.parentNode !== handEl) handEl.appendChild(e);
        e.removeAttribute('aria-hidden');
        e.style.left = (o[1] + off) + 'px'; e.style.top = '14px'; e.style.zIndex = k + 1; e.style.removeProperty('--cw');
        e.classList.toggle('sel', o[0] === sel);
        e.classList.toggle('new', o[0] === lastDraw && h.phase === 'throw');
        e.classList.toggle('dead', o[2]);
        e.tabIndex = 0;
        e.setAttribute('aria-pressed', String(o[0] === sel));
        e.setAttribute('aria-label', G.name(o[0]) + (o[2] ? ', loose' : ', in a meld') + (o[0] === lastDraw && h.phase === 'throw' ? ', just taken' : ''));
      });
      bars.forEach(function (b) { var bar = document.createElement('div'); bar.className = 'mbar'; bar.style.left = (b[0] + off) + 'px'; bar.style.width = (b[1] - b[0]) + 'px'; handEl.appendChild(bar); });
      handEl.setAttribute('aria-label', (cpu() ? 'Your hand' : pname(v) + "'s hand") + ', deadwood ' + gr.dw);
    }
    // Cover (two players)
    coverEl.hidden = !(S.mode === 'two' && S.cover && !h.end);
    if (!coverEl.hidden) {
      var last = h.log[h.log.length - 1];
      $('cv-title').textContent = 'Pass to ' + pname(h.turn);
      $('cv-text').textContent = last && last.t === 'x' ? pname(last.p) + ' threw the ' + G.name(last.c) + '. Hand the phone over.'
        : pname(h.turn) + ' goes first this hand.';
      $('cv-go').textContent = 'Show my hand (' + pname(h.turn) + ')';
      $('cv-note').textContent = pname(1 - h.turn) + ': look away.';
    }
    tableEl.querySelectorAll('.opp, .mid, .hand').forEach(function (e) { e.inert = !coverEl.hidden; });
    // Words
    sayEl.innerHTML = sayText();
    var dw = '';
    if (info && !h.end) {
      if (h.phase === 'throw' && h.turn === v) {
        var pick = sel >= 0 ? sel : bestThrow(h.hands[v], h.took);
        var left = G.deadwood(h.hands[v].filter(function (x) { return x !== pick; }));
        dw = (sel < 0 ? 'Best throw ' : 'Throw ') + esc(G.short(pick)) + ': deadwood <b>' + left + '</b>';
      } else dw = 'Deadwood <b>' + info.dw + '</b>';
    }
    dwEl.innerHTML = dw;
    // Knock
    var kOk = myTurn() && h.phase === 'throw' && sel >= 0 && !G.canThrow(h, sel, true);
    knockBtn.disabled = !kOk;
    var kdw = kOk ? G.deadwood(h.hands[v].filter(function (x) { return x !== sel; })) : -1;
    knockBtn.textContent = kdw === 0 ? 'Gin!' : kOk ? 'Knock (deadwood ' + kdw + ')' : 'Knock';
    if (before) flip(before, anim);
  }
  function esc(t) { return String(t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }); }
  function bestThrow(hand, took) {
    var o = G.throws(hand, took).sort(function (a, b) { return a.dw - b.dw || G.value(b.c) - G.value(a.c); });
    return o[0].c;
  }
  function sayText() {
    var h = H, v = viewer();
    if (h.end) return h.end.draw ? 'Draw hand: only 2 cards left in the stock.' : esc(endHead(h.end)) + '.';
    if (cpu() && h.turn === 1) return '<span class="think">The computer is thinking\u2026</span>';
    if (v == null) return '';
    var you = cpu() ? 'Your turn' : pname(v) + ', your turn';
    if (h.phase === 'draw') return you + ': take a card from the stock or the pile.';
    return sel >= 0 ? 'Tap it again or the pile to throw it, or knock.' : 'Pick a card to throw.';
  }
  // Slide cards from where they were. A new hand deals its cards from the stock, one by one.
  function flip(before, anim) {
    var st = stockEl.getBoundingClientRect(), k = 0;
    cardEls.forEach(function (e, c) {
      if (!e.isConnected || !e.animate) return;
      var now = e.getBoundingClientRect(), a = before[c] || (anim.from && anim.from[c]) || (anim.deal || !before[c] ? st : null);
      if (anim.deal) a = st;
      if (!a) return;
      var dx = a.left - now.left, dy = a.top - now.top;
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
      var delay = anim.deal ? 60 * k++ : 0;
      e.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px)' }, { transform: e.classList.contains('sel') ? 'translateY(-14px)' : 'none' }],
        { duration: anim.deal ? 260 : 220, delay: delay, easing: 'ease-out', fill: 'backwards' });
    });
    if (anim.oppFrom) {
      var last = oppEl.lastChild;
      if (last && last.animate) {
        var n2 = last.getBoundingClientRect(), f = anim.oppFrom;
        last.animate([{ transform: 'translate(' + (f.left - n2.left) + 'px,' + (f.top - n2.top) + 'px)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
      }
    }
  }

  // ---- play ----
  function canDraw() { return myTurn() && H.phase === 'draw'; }
  function canThrowNow() { return myTurn() && H.phase === 'throw'; }
  function toast(msg) {
    statusEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { statusEl.textContent = ''; }, 3500);
  }
  function nudge(e) { if (!e) return; e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); }
  var WHY = { took: 'You just took that card from the pile: throw another one.', knock: 'To knock, your deadwood must be 10 or less after you throw.',
    empty: 'The pile is empty: take from the stock.', turn: 'Not now.', have: 'That card is not in your hand.' };
  // Play one move token for the player to move, then draw it (cards slide from where they came from).
  function doMove(tk) {
    var h = H, p = h.turn, st = stockEl.getBoundingClientRect(), pr = pileEl.getBoundingClientRect(), oppR = oppEl.getBoundingClientRect();
    var shown = viewer() === p;
    var why = G.play(h, tk);
    if (why) return why;
    cur().moves.push(tk);
    var anim = { from: {} };
    if (tk === 's' && shown) anim.from[h.hands[p][h.hands[p].length - 1]] = st;
    if (tk === 'p' && !shown) anim.oppFrom = pr;
    if (tk === 's' && !shown) anim.oppFrom = st;
    if ((tk[0] === 'x' || tk[0] === 'k') && !shown) anim.from[+tk.slice(1)] = oppR;
    sel = -1;
    if (h.end) results.push(h.end);
    if (S.mode === 'two' && tk[0] === 'x' && !h.end) S.cover = true;
    save();
    render(anim);
    if (h.end) setTimeout(handEnd, REDUCED ? 0 : 450);
    else afterMove();
    return '';
  }
  function afterMove() { if (cpu() && !H.end && H.turn === 1) startThink(); }
  function takeStock() {
    if (!canDraw()) { if (canThrowNow()) toast('You have your card: now throw one.'); return; }
    doMove('s');
  }
  function takePile() {
    if (canThrowNow() && sel >= 0) { throwCard(sel, false); return; }
    if (!canDraw()) { if (canThrowNow()) toast('Pick a card in your hand to throw on the pile.'); return; }
    var why = doMove('p');
    if (why) toast(WHY[why] || 'Not now.');
  }
  function throwCard(c, knock) {
    if (!canThrowNow()) return;
    var why = G.canThrow(H, c, knock);
    if (why) { toast(WHY[why] || 'Not now.'); nudge(cardEls[c]); return; }
    doMove((knock ? 'k' : 'x') + c);
  }
  function tapCard(c) {
    var v = viewer();
    if (v == null || H.end || H.hands[v].indexOf(c) < 0) return;
    if (H.turn !== v || think.on) { toast('Wait for the computer.'); return; }
    if (H.phase === 'draw') { toast('First take a card: tap the stock or the pile.'); nudge(stockEl); return; }
    if (sel === c) { throwCard(c, false); return; }
    if (c === H.took) { toast(WHY.took); nudge(cardEls[c]); return; }
    sel = c;
    render(null);
    cardEls[c].focus({ preventScroll: true });
  }

  // ---- the computer ----
  function getWorker() {
    if (worker || workerBad || typeof Worker === 'undefined') return worker;
    try {
      worker = new Worker('gin-worker.js');
      worker.onmessage = function (e) { answer(e.data.id, e.data.a); };
      worker.onerror = function () { workerBad = true; worker = null; if (think.on) runHere(think.id); };
    } catch (e) { workerBad = true; worker = null; }
    return worker;
  }
  function startThink() {
    if (!cpu() || H.end || H.turn !== 1) return;
    var id = ++think.id;
    think.on = true; think.t0 = Date.now(); think.n = cur().moves.length;
    render(null);
    var w = getWorker();
    if (w) w.postMessage({ id: id, view: G.view(H, 1), level: S.level });
    else runHere(id);
  }
  function runHere(id) {
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      answer(id, G.think(G.view(H, 1), S.level));
    }, 30);
  }
  function answer(id, a) {
    if (id !== think.id || !think.on || cur().moves.length !== think.n) return;
    var wait = Math.max(0, (REDUCED ? 250 : 650) - (Date.now() - think.t0));
    setTimeout(function () {
      if (id !== think.id || !think.on) return;
      think.on = false;
      var tk = typeof a === 'string' ? (a === 'pile' ? 'p' : 's') : a && (a.knock ? 'k' : 'x') + a.c;
      if (!tk || doMove(tk)) {
        // Should not happen: fall back to a plain legal move.
        doMove(H.phase === 'draw' ? 's' : 'x' + bestThrow(H.hands[1], H.took));
      }
    }, wait);
  }
  function stopThink() { think.id++; think.on = false; }

  // ---- the end of a hand ----
  function endHead(r) {
    if (r.draw) return 'Draw hand';
    if (r.gin) return (cpu() && r.knocker === 0 ? 'Gin! You' : 'Gin! ' + pname(r.knocker)) + ' went gin';
    if (r.undercut) return 'Undercut! ' + pname(r.winner) + ' ' + (cpu() && r.winner === 0 ? 'win' : 'wins');
    return pname(r.knocker) + ' knocked';
  }
  function grpHTML(cards, cls, laid) {
    return '<div class="grp ' + cls + '">' + cards.map(function (c) {
      var r = G.rank(c), isLaid = laid && laid.indexOf(c) >= 0;
      return '<span class="gc' + (G.red(c) ? ' red' : '') + (r > 9 ? ' face' : '') + (isLaid ? ' laid' : '') + '" role="img" aria-label="' + G.name(c) +
        (isLaid ? ', laid off' : '') + '"><span class="rk" aria-hidden="true">' + G.RANKS[r] + '</span><svg class="s1" aria-hidden="true"><use href="#su' + G.suit(c) + '"/></svg>' +
        '<svg class="big" aria-hidden="true"><use href="#su' + G.suit(c) + '"/></svg></span>';
    }).join('') + '</div>';
  }
  function layRow(p, melds, dead, dw, lay) {
    return '<p class="who">' + esc(pname(p)) + ' <b>deadwood ' + dw + '</b></p><div class="row-c">' +
      melds.map(function (m) { return grpHTML(m, 'meld', lay); }).join('') + (dead.length ? grpHTML(dead, 'dead') : '') + '</div>';
  }
  function handEnd() {
    if (!H.end) return;
    var r = H.end, t = tally(), prev = G.tally(results.slice(0, -1)).score;
    $('end-title').textContent = endHead(r);
    if (r.draw) {
      $('lay0').innerHTML = ''; $('lay1').innerHTML = '';
      $('end-sum').textContent = 'Only 2 cards left in the stock. Nobody scores.';
    } else {
      var k = r.knocker, d = 1 - k, laid = r.d.lay.map(function (l) { return l[0]; }), html = {};
      // The knocker's melds with the lay offs added.
      var km = r.k.melds.map(function (m) { return m.slice(); });
      r.d.lay.forEach(function (l) { km[l[1]].push(l[0]); });
      km.forEach(function (m) { m.sort(G.byRank); });
      html[k] = layRow(k, km, r.k.dead, r.k.dw, laid);
      html[d] = layRow(d, r.d.melds, r.d.dead, r.d.dw, null);
      $('lay0').innerHTML = html[0]; $('lay1').innerHTML = html[1];
      var to = ' to ' + (cpu() && r.winner === 0 ? 'you' : pname(r.winner, false));
      $('end-sum').textContent = r.gin ? 'Gin: 25 + ' + r.d.dw + ' = ' + r.pts + to
        : r.undercut ? 'Undercut: 25 + ' + r.k.dw + ' \u2212 ' + r.d.dw + ' = ' + r.pts + to
        : 'Knock: ' + r.d.dw + ' \u2212 ' + r.k.dw + ' = ' + r.pts + to;
      if (!REDUCED) endEl.querySelectorAll('.laid').forEach(function (e, i) {
        if (e.animate) e.animate([{ transform: 'translateY(-26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 320, delay: 300 + i * 220, easing: 'ease-out', fill: 'backwards' });
      });
    }
    var bon = $('end-bon');
    bon.hidden = !t.over;
    if (t.over) {
      bon.innerHTML = '<dt></dt><dd>' + esc(pname(0)) + '</dd><dd>' + esc(pname(1)) + '</dd>' +
        '<dt>Points</dt><dd>' + t.score[0] + '</dd><dd>' + t.score[1] + '</dd>' +
        '<dt>Game bonus</dt><dd>' + (t.winner === 0 ? G.GAME_BONUS : 0) + '</dd><dd>' + (t.winner === 1 ? G.GAME_BONUS : 0) + '</dd>' +
        '<dt>Box bonus</dt><dd>' + t.bonus.box[0] + '</dd><dd>' + t.bonus.box[1] + '</dd>' +
        '<dt>Total</dt><dd>' + t.final[0] + '</dd><dd>' + t.final[1] + '</dd>';
      $('end-title').textContent = t.winner < 0 ? 'A tied game' : cpu() ? (t.winner === 0 ? 'You win the game!' : 'The computer wins the game') : pname(t.winner) + ' wins the game!';
      record(t);
    }
    var es = $('end-scores').querySelectorAll('.pl');
    [0, 1].forEach(function (p) {
      es[p].querySelector('.who').textContent = pname(p);
      var b = es[p].querySelector('b'), to = t.score[p], from = prev[p];
      es[p].querySelector('i').style.width = Math.min(100, to) + '%';
      if (REDUCED || from === to) { b.textContent = to; return; }
      var t0 = 0;
      b.textContent = from;
      var step = function (now) { if (!t0) t0 = now; var q = Math.min(1, (now - t0) / 900), e = 1 - Math.pow(1 - q, 3); b.textContent = Math.round(from + (to - from) * e); if (q < 1) requestAnimationFrame(step); };
      setTimeout(function () { requestAnimationFrame(step); }, 500);
    });
    $('end-next').textContent = t.over ? 'New game' : 'Next hand';
    S.seen = results.length;
    save();
    endEl.classList.add('show');
    $('end-next').focus({ preventScroll: true });
    if (FX && (r.gin || r.undercut)) FX.vibrate(20);
    if (FX && t.over && (t.winner === 0 || !cpu() && t.winner >= 0)) setTimeout(function () { FX.confetti(); }, REDUCED ? 0 : 600);
  }
  // One record a finished game. Against the computer: a win or a loss at its level.
  function record(t) {
    if (S.rec || !window.Stats) return;
    S.rec = true;
    var ex = { hands: 0, gins: 0, undercuts: 0 }, me = function (p) { return !cpu() || p === 0; };
    results.forEach(function (r) {
      if (r.winner >= 0 && me(r.winner)) ex.hands++;
      if (r.gin && me(r.knocker)) ex.gins++;
      if (r.undercut && me(r.winner)) ex.undercuts++;
    });
    if (cpu()) {
      var won = t.winner === 0;
      ex[S.level + (won ? 'W' : 'L')] = 1;
      var rec = { result: won ? 'win' : 'loss', level: S.level, extra: ex };
      if (won) rec.score = t.final[0] - t.final[1];
      Stats.record('gin', rec);
    } else {
      ex.two = 1;
      Stats.record('gin', { result: 'end', level: 'two', extra: ex });
    }
  }

  // ---- drag a card from your hand to the pile ----
  var drag = null;
  handEl.addEventListener('pointerdown', function (e) {
    var el = e.target.closest('.gc');
    if (!el || e.button > 0) return;
    drag = { c: +el.dataset.c, el: el, x: e.clientX, y: e.clientY, on: false, id: e.pointerId };
    try { el.setPointerCapture(e.pointerId); } catch (er) { /* old browsers */ }
  });
  handEl.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) { if (dx * dx + dy * dy < 64 || !canThrowNow()) return; drag.on = true; drag.el.classList.add('drag'); }
    drag.el.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    pileEl.classList.toggle('drop-ok', overPile(e.clientX, e.clientY));
    e.preventDefault();
  });
  function overPile(x, y) { var r = pileEl.getBoundingClientRect(); return x >= r.left - 12 && x <= r.right + 12 && y >= r.top - 12 && y <= r.bottom + 12; }
  function endDrag(e, cancel) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag;
    drag = null;
    pileEl.classList.remove('drop-ok');
    d.el.classList.remove('drag'); d.el.style.transform = '';
    if (!d.on) { if (!cancel) tapCard(d.c); return; }
    if (!cancel && overPile(e.clientX, e.clientY)) throwCard(d.c, false);
    else render(null);
  }
  handEl.addEventListener('pointerup', function (e) { endDrag(e, false); });
  handEl.addEventListener('pointercancel', function (e) { endDrag(e, true); });
  handEl.addEventListener('click', function (e) {
    // Keyboard Enter / Space only: a pointer tap is handled on pointerup.
    if (e.detail !== 0) return;
    var el = e.target.closest('.gc');
    if (el) tapCard(+el.dataset.c);
  });

  // ---- New game box ----
  var pick = {};
  function openSetup() {
    pick = { mode: set.mode, level: set.level };
    drawSetup();
    setupEl.classList.add('show');
    var on = setupEl.querySelector('.btn[aria-pressed="true"]');
    (on || $('su-go')).focus();
  }
  function drawSetup() {
    setupEl.querySelectorAll('.seg .btn').forEach(function (bt) { bt.setAttribute('aria-pressed', pick[bt.dataset.k] === bt.dataset.v ? 'true' : 'false'); });
    $('su-cpu').hidden = pick.mode !== 'cpu';
  }
  function inProgress() { return S && S.started && !tally().over && (S.hands.length > 1 || cur().moves.length > 0); }
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.seg .btn');
    if (!bt) return;
    pick[bt.dataset.k] = bt.dataset.v;
    drawSetup();
  });
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    set.mode = pick.mode; set.level = pick.level; saveSet();
    setupEl.classList.remove('show');
    newGame(set.mode, set.level);
  });
  $('su-x').addEventListener('click', function () { setupEl.classList.remove('show'); if (!S.started) newGame(set.mode, set.level); $('new').focus(); });

  // ---- events ----
  stockEl.addEventListener('click', takeStock);
  pileEl.addEventListener('click', takePile);
  knockBtn.addEventListener('click', function () { if (sel >= 0) throwCard(sel, true); });
  $('new').addEventListener('click', openSetup);
  $('cv-go').addEventListener('click', function () {
    S.cover = false; save(); render(null);
    var f = handEl.querySelector('.gc'); if (f) f.focus({ preventScroll: true });
  });
  $('end-next').addEventListener('click', nextHand);
  $('end-close').addEventListener('click', function () { endEl.classList.remove('show'); $('new').focus(); });
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (S) render(null); }, 100); });
  document.addEventListener('og:exit', function () { stopThink(); if (S && S.started) save(); });
  window.addEventListener('pagehide', function () { if (S && S.started) save(); });
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || !S) return;
    if (setupEl.classList.contains('show')) { if (e.key === 'Escape') $('su-x').click(); return; }
    if (endEl.classList.contains('show')) { if (e.key === 'Escape') endEl.classList.remove('show'); return; }
    if (e.target.tagName === 'INPUT') return;
    var k = e.key.toLowerCase();
    if (k === 's') { takeStock(); e.preventDefault(); }
    else if (k === 'd') { takePile(); e.preventDefault(); }
    else if (k === 'k' && !knockBtn.disabled) { knockBtn.click(); e.preventDefault(); }
    else if (k === 'escape' && sel >= 0) { sel = -1; render(null); }
  });

  // ---- start ----
  S = load();
  if (S) {
    rebuild();
    render(null);
    if (H.end && S.seen < results.length) handEnd();
    else afterMove();
  } else {
    // A first visit: a dealt table, not saved, under the New game box.
    S = { v: 1, mode: set.mode, level: set.level, hands: [{ seed: seed(), dealer: 1, moves: [] }], cover: set.mode === 'two', rec: false, seen: 0, started: false };
    rebuild();
    render(null);
    openSetup();
  }
  // For the browser test.
  window.GinUI = { get S() { return S; }, get H() { return H; }, get thinking() { return think.on; }, get sel() { return sel; } };
})();
