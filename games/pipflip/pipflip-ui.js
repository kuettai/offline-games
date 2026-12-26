// Pip Flip UI: a DOM row per player, the line (aria-live) and bust chip, the deck, Flip and Stay; picks for Gust,
// Nap and a second Spare; Take or Bury for Peek; bots one step at a time; the round box; New game; save; stats.
// Motion (a flip in an arc, bust shake, Seven row wave and stars) only with motion allowed and the Effects switch on.
(function () {
  'use strict';
  var E = window.PipFlip, PF = window.PF, PFT = window.PFT, FX = window.FX || null;
  var KEY = 'og.pipflip.v1', SET_KEY = 'og.pipflip.settings';
  var $ = function (id) { return document.getElementById(id); };
  var rowsEl = $('rows'), sayEl = $('say'), chipEl = $('chip'), peekEl = $('peekc'), deckEl = $('deck'), rinfo = $('rinfo');
  var bFlip = $('b-flip'), bStay = $('b-stay'), bTake = $('b-take'), bBury = $('b-bury'), bNext = $('b-next'), bScores = $('b-scores');
  var setupEl = $('setup'), ov = $('overlay'), stripEl = $('strip'), toastEl = $('toast'), vPlay = $('v-play'), vHow = $('v-how');
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var SHAPES = ['circle', 'square', 'triangle', 'diamond'];
  var PCOL = [['#c2571a', '#24548a', '#2f7a46', '#7a3e9e'], ['#f0a060', '#92b9e6', '#7ad69c', '#c9a0f0']];
  var LV = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  // Table view (2 players): B[0] is the near half (Player 1, upright), B[1] the far half (Player 2, turned 180 deg).
  var farEl = $('t-far'), nearEl = $('t-near'), midEl = $('t-mid'), rowFar = $('row-far'), bView = $('b-view');
  var deckHome = deckEl.parentNode, deckNext = deckEl.nextSibling;
  var B = [{ flip: bFlip, stay: bStay, take: bTake, bury: bBury, next: bNext, scores: bScores, say: sayEl, chip: chipEl, peek: peekEl, side: nearEl },
    { flip: $('b2-flip'), stay: $('b2-stay'), take: $('b2-take'), bury: $('b2-bury'), next: $('b2-next'), scores: $('b2-scores'), say: $('say2'), chip: $('chip2'), peek: $('peekc2'), side: farEl }];

  var set = readSet();
  var S = null;          // saved: { v: 1, g (PipFlip state), rec, sevens }
  var timer = 0, boxTimer = 0, toastTimer = 0, stripTimer = 0, lockUntil = 0, lastStrip = '';
  var botRng = Math.random;
  var fast = !!window.__pfFast;

  function dark() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 1 : 0; }
  function reduced() { return !!(mq && mq.matches); }
  function motion() { return !reduced() && (!FX || FX.on()); }
  function readSet() {
    var s = null;
    try { s = JSON.parse(localStorage.getItem(SET_KEY)); } catch (e) { /* ignore */ }
    s = s || {};
    var seats = E.cleanSeats([0, 1, 2, 3].map(function (i) {
      var x = (s.seats || [])[i] || {};
      return { name: x.name, bot: x.bot != null ? x.bot : i === 0 ? '' : 'medium' };
    }));
    return { n: s.n >= 2 && s.n <= 4 ? s.n | 0 : 2, seats: seats, to: E.TARGETS.indexOf(+s.to) >= 0 ? +s.to : 150, chip: s.chip !== false, view: s.view === 'table' ? 'table' : 'same', mean: s.mean === true };
  }
  function saveSet() { try { localStorage.setItem(SET_KEY, JSON.stringify(set)); } catch (e) { /* ignore */ } }
  function save() { if (S) try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* storage full or blocked */ } }
  function load() {
    try {
      var s = JSON.parse(localStorage.getItem(KEY));
      if (!s || !E.valid(s.g)) return null;
      s.g.seats = E.cleanSeats(s.g.seats);
      s.rec = !!s.rec; s.sevens = s.sevens | 0;
      return s;
    } catch (e) { return null; }
  }

  // ---- who is who ----
  function G() { return S.g; }
  function nm(p) { return G().seats[p].name; }
  function isBot(p) { return !!G().seats[p].bot; }
  function col(p) { return PCOL[dark()][p]; }
  function person(p) { return p >= 0 && !isBot(p); }
  function waitingOnPerson() { var g = G(), a = E.actor(g); return (g.phase === 'go' || g.phase === 'pick' || g.phase === 'peek') && person(a); }
  function a1(c) { return typeof c === 'number' ? (c === 8 || c === 11 ? 'an ' : 'a ') + c : (c === 'x2' ? 'a \u00d72' : E.isMod(c) ? 'a ' + c : 'a ' + E.cardName(c)); }

  // ---- drawing ----
  function tbl() { return !!S && set.view === 'table' && G().n === 2; }
  function applyView() {
    var t = tbl(), two = !!S && G().n === 2;
    document.documentElement.classList.toggle('pf-tbl', t);
    farEl.hidden = midEl.hidden = !t;
    if (t && deckEl.parentNode !== $('t-deck')) $('t-deck').appendChild(deckEl);
    else if (!t && deckEl.parentNode !== deckHome) deckHome.insertBefore(deckEl, deckNext);
    bView.hidden = !two;
    bView.setAttribute('aria-pressed', t ? 'true' : 'false');
    if (!t) { rowFar.innerHTML = ''; nearEl.classList.remove('mine', 'idle'); farEl.classList.remove('mine', 'idle'); }
  }
  function cardW() {
    var g = G(), W = rowsEl.clientWidth || Math.min(innerWidth, 560) - 20;
    var land = innerHeight < 500 && innerWidth > innerHeight;
    var rowW = land ? (W - 6) / 2 : W;
    var cw = Math.floor(Math.min(g.n === 4 ? 46 : 54, (rowW - 20 - 18) / 7));
    if (land) cw = Math.min(cw, g.n === 4 ? 30 : 36);
    else if (tbl() && innerHeight < 700) cw = Math.min(cw, 42);
    return Math.max(24, cw);
  }
  function rowHtml(p) {
    var g = G(), h = g.hands[p], a = E.actor(g), pk = g.phase === 'pick' ? g.pick : null;
    var canPick = pk && pk.opts.indexOf(p) >= 0 && person(pk.p);
    var cls = 'prow';
    if (h.st === 'bust') cls += ' bust';
    if (h.st === 'seven') cls += ' seven';
    if (pk && person(pk.p)) cls += canPick ? ' pick' : ' nopick';
    if (a === p && (g.phase === 'go' || g.phase === 'peek' || g.phase === 'auto' || (g.phase === 'pick' && !person(pk.p)))) cls += ' on';
    var state = h.st === 'stay' ? 'Stayed' : h.st === 'bust' ? 'Bust' : h.st === 'seven' ? 'Seven row' : a === p && g.phase === 'go' ? 'Flipping' : '';
    var tag = canPick ? '<span class="tag go">Tap to pick</span>'
      : state ? '<span class="tag ' + { Stayed: 'stay', Bust: 'bust', 'Seven row': 'seven', Flipping: 'go' }[state] + '">' + state + '</span>' : '';
    var rp = E.roundPoints(h), done = g.phase === 'round' || g.phase === 'game';
    var label = nm(p) + ', ' + SHAPES[p] + (isBot(p) ? ', ' + LV[g.seats[p].bot] + ' bot' : '') + (state ? ', ' + state.toLowerCase() : '') +
      ', ' + h.nums.length + (h.nums.length === 1 ? ' number' : ' numbers') + (h.spare ? ', a Spare' : '') + ', ' + (h.st === 'bust' ? 'bust, 0' : rp) + ' this round, total ' + g.scores[p] +
      (canPick ? '. Pick ' + nm(p) : '');
    var cards = '';
    h.nums.forEach(function (c) { cards += PF.cardHtml(c, { attrs: ' data-k="n' + c + '"' }); });
    if (h.dup != null) cards += PF.cardHtml(h.dup, { dup: 1, attrs: ' data-k="d"' });
    if (h.mods.length || h.spare) cards += '<span class="sep"></span>';
    h.mods.forEach(function (c) { cards += PF.cardHtml(c, { attrs: ' data-k="m' + c + '"' }); });
    if (h.spare) cards += PF.cardHtml('spare', { attrs: ' data-k="s"' });
    var tagName = canPick ? 'button' : 'div';
    return '<' + tagName + ' class="' + cls + '" data-p="' + p + '" style="--pc:' + col(p) + '"' + (canPick ? ' type="button"' : ' role="group"') + ' aria-label="' + esc(label) + '">' +
      '<div class="who" aria-hidden="true"><i class="badge s' + p + '"></i><b>' + esc(nm(p)) + '</b>' + (isBot(p) ? '<span class="bot">bot</span>' : '') + tag +
      '<span class="rs">' + (h.st === 'bust' ? '0' : '+' + rp) + '</span><span class="tot">' + (done ? g.scores[p] : g.scores[p]) + '</span></div>' +
      '<div class="cards">' + cards + '</div>' +
      (h.st === 'seven' && done ? '<span class="banner b-seven stay" aria-hidden="true">+15 Seven row!</span>' : '') +
      '</' + tagName + '>';
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function render() {
    var g = G();
    applyView();
    var t = tbl();
    document.documentElement.style.setProperty('--cw', cardW() + 'px');
    var html = '';
    for (var p = 0; p < g.n; p++) if (!t || p === 0) html += rowHtml(p);
    rowsEl.innerHTML = html;
    if (t) rowFar.innerHTML = rowHtml(1);
    var info = 'Round ' + g.round + ' \u00b7 to ' + g.opts.to + (g.opts.mean ? ' \u00b7 Thorny' : '');
    rinfo.textContent = info;
    $('deck-n').textContent = g.deck.length ? g.deck.length + ' left' : 'shuffle';
    deckEl.classList.toggle('low', g.deck.length < 3);
    midEl.querySelectorAll('.tinfo').forEach(function (el) { el.textContent = info + ' \u00b7 ' + (g.deck.length ? g.deck.length + ' cards left' : 'the deck is shuffled next'); });
    var a = E.actor(g), me = person(a), done = g.phase === 'round' || g.phase === 'game';
    var live = g.phase === 'go' || g.phase === 'peek' || g.phase === 'pick';
    // The bust chip: the one to flip now. In Table view it and the Peek card sit on the acting half only.
    var showChip = g.opts.chip && g.phase === 'go' && g.hands[g.turn].nums.length > 0;
    var pb = showChip ? Math.round(E.bustChance(g, g.turn) * 100) : 0, sp = showChip && g.hands[g.turn].spare;
    (t ? [0, 1] : [0]).forEach(function (s) {
      var b = B[s], mine = !t || a === s;
      var go = g.phase === 'go' && me && mine, pk = g.phase === 'peek' && me && mine, pkk = g.phase === 'pick' && me && mine;
      b.flip.hidden = b.stay.hidden = pk || done;
      b.take.hidden = b.bury.hidden = !pk;
      b.flip.disabled = b.stay.disabled = !go;
      b.next.hidden = b.scores.hidden = !done;
      b.next.textContent = g.phase === 'game' ? 'New game' : 'Next round';
      b.chip.hidden = !(showChip && mine);
      if (!b.chip.hidden) {
        b.chip.textContent = 'Bust ' + pb + '%' + (sp ? ' \u00b7 Spare' : '');
        b.chip.className = 'risk' + (pb < 15 || sp ? ' lo' : '');
        b.chip.setAttribute('aria-label', 'Bust chance ' + pb + '%' + (sp ? ', your Spare saves you' : ''));
      }
      b.peek.hidden = !pk && !pkk;
      if (pk) b.peek.innerHTML = PF.cardHtml(g.peek.c);
      else if (pkk) b.peek.innerHTML = PF.cardHtml(g.pick.k);
      if (t) {
        b.side.style.setProperty('--pc', col(s));
        b.side.classList.toggle('mine', live && a === s && me);
        b.side.classList.toggle('idle', (g.phase === 'go' || g.phase === 'peek' || g.phase === 'auto') && a !== s);
      }
    });
    B[1].say.textContent = t ? sayEl.textContent : '';
  }
  function prompt() {
    var g = G(), a = E.actor(g);
    if (g.phase === 'game') return nm(g.result.winner) + ' wins with ' + g.scores[g.result.winner] + '!';
    if (g.phase === 'round') return g.result.tie ? 'A tie at the top: one more round.' : 'Round ' + g.round + ' is over.';
    if (g.phase === 'auto' || a < 0) return '';
    if (!person(a)) return nm(a) + (g.phase === 'pick' ? ' is picking\u2026' : ' is thinking\u2026');
    var h = g.hands[a];
    if (g.phase === 'go') return nm(a) + ': ' + h.nums.length + (h.nums.length === 1 ? ' number' : ' numbers') + ', +' + E.roundPoints(h) + '. Flip or stay?';
    if (g.phase === 'peek') return 'Peek: the next card is ' + a1(g.peek.c) + '. Take it or bury it?';
    var k = g.pick.k;
    return k === 'gust' ? 'Gust! ' + nm(a) + ', pick who flips 3 cards.' : k === 'nap' ? 'Nap! ' + nm(a) + ', pick who stays now.' : k === 'spare' ? 'A second Spare! ' + nm(a) + ', pick who gets it.' : PFT.prompt(k, nm(a));
  }
  function evText(ev) {
    var g = G(), out = [];
    ev.forEach(function (e) {
      var who = e.p != null ? nm(e.p) : '';
      if (e.t === 'card') {
        var h = g.hands[e.p];
        if (e.why === 'gust' || e.why === 'nudge') out.push(who + ' flips ' + a1(e.c) + (e.why === 'gust' ? ' (Gust).' : ' (Nudge).'));
        else if (e.why === 'deal') out.push(who + ' gets ' + a1(e.c) + '.');
        else if (e.why === 'take') out.push(who + ' takes ' + a1(e.c) + '.');
        else out.push(who + ' flips ' + a1(e.c) + '.');
        if (E.isMod(e.c) && h) out.push('A bonus card: never a bust.');
      } else if (e.t === 'bust') out.push('Bust! ' + who + ' has two ' + e.c + 's: 0 this round.');
      else if (e.t === 'save') out.push(who + '\u2019s Spare saves a second ' + e.c + '.');
      else if (e.t === 'seven') out.push('Seven row! ' + who + ' gets +15, and the round ends for everyone.');
      else if (e.t === 'stay') out.push(who + (e.nudge ? ' must stay now, with ' : ' stays with ') + E.roundPoints(g.hands[e.p]) + '.');
      else if (e.t === 'nap') out.push(nm(e.by) + ' plays Nap: ' + (e.by === e.p ? nm(e.p) + ' stays' : who + ' stays now') + '.');
      else if (e.t === 'gust') out.push(nm(e.by) + ' plays Gust: ' + who + ' flips 3.');
      else if (e.t === 'spare') out.push(who + ' keeps a Spare.');
      else if (e.t === 'give') out.push(nm(e.by) + ' gives a Spare to ' + who + '.');
      else if (e.t === 'toss') out.push(e.k === 'spare' ? 'No one can take the Spare: it is thrown away.' : 'The ' + E.cardName(e.k) + ' has no one to hit.');
      else if (e.t === 'bury') out.push(who + ' buries the card.');
      else if (e.t === 'shuffle') out.push('The deck ran out: the used cards are shuffled in.');
      else { var tx = PFT.ev(e, nm); if (tx) out.push(tx); }
    });
    return out.join(' ');
  }
  function say(ev) {
    var t = evText(ev || []), p = prompt();
    sayEl.textContent = (t ? t + ' ' : '') + p;
    B[1].say.textContent = tbl() ? sayEl.textContent : '';
  }

  // ---- motion ----
  function targetFor(e) {
    var row = vPlay.querySelector('.prow[data-p="' + e.p + '"]');
    if (!row) return null;
    var k = E.isNum(e.c) ? (G().hands[e.p].dup === e.c && G().hands[e.p].st === 'bust' ? 'd' : 'n' + e.c) : E.isMod(e.c) ? 'm' + e.c : e.c === 'spare' ? 's' : '';
    var el = k ? row.querySelector('.pc[data-k="' + k + '"]') : null;
    return { row: row, el: el };
  }
  function fly(c, to, cb) {
    var from = deckEl.querySelector('.pc:last-of-type').getBoundingClientRect();
    var r = to.el ? to.el.getBoundingClientRect() : to.row.getBoundingClientRect();
    var w = to.el ? r.width : from.width * 1.1, h = to.el ? r.height : w * 1.36;
    var x = to.el ? r.left : r.left + r.width / 2 - w / 2, y = to.el ? r.top : r.top + r.height / 2 - h / 2;
    var d = document.createElement('div');
    // Table view: a card for the far hand flies turned, so it lands the right way up for Player 2.
    var turn = tbl() && !!to.row.closest('.tside.far');
    d.className = 'fly';
    d.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;--cw:' + w + 'px' + (turn ? ';transform:rotate(180deg)' : '');
    d.innerHTML = '<div class="fi" style="position:absolute;inset:0;transform-style:preserve-3d">' + PF.cardHtml(0, { back: 1 }) + PF.cardHtml(c, { cls: 'fb' }) + '</div>';
    document.body.appendChild(d);
    if (to.el) to.el.classList.add('hide');
    var dx = (from.left - x) * (turn ? -1 : 1), dy = (from.top - y) * (turn ? -1 : 1), fr = [];
    for (var i = 0; i <= 4; i++) {
      var t = i / 4, ease = 1 - Math.pow(1 - t, 2);
      fr.push({ offset: i === 4 ? 1 : t * 0.85, transform: 'translate(' + (dx * (1 - ease)).toFixed(1) + 'px,' + (dy * (1 - ease) - Math.sin(Math.PI * ease) * 40).toFixed(1) + 'px) rotateY(' + (180 * ease) + 'deg) scale(' + (i === 3 ? 1.08 : i === 0 ? 0.9 : 1) + ')' });
    }
    fr[4] = { offset: 0.85, transform: 'translate(0px,0px) rotateY(180deg) scale(1.08)' };
    fr.push({ offset: 1, transform: 'translate(0px,0px) rotateY(180deg) scale(1)' });
    var an = d.firstChild.animate ? d.firstChild.animate(fr, { duration: 900, easing: 'linear' }) : null;
    var end = function () { d.remove(); if (to.el) to.el.classList.remove('hide'); if (cb) cb(); };
    if (an) an.onfinish = end; else end();
  }
  // Returns how long the motion for these events takes (ms).
  function animate(ev) {
    if (!motion() || !ev.length) return 0;
    var cards = ev.filter(function (e) { return e.t === 'card'; });
    var bust = ev.filter(function (e) { return e.t === 'bust'; })[0], seven = ev.filter(function (e) { return e.t === 'seven'; })[0];
    var save = ev.filter(function (e) { return e.t === 'save'; })[0];
    // Thorny: a short banner on the row a Pinch, Knock, Thorn or Sweep 7 hit.
    var tb = ev.map(PFT.banner).filter(Boolean)[0];
    if (tb) setTimeout(function () { var r = vPlay.querySelector('.prow[data-p="' + tb.p + '"]'); if (r) banner(r, tb.text, 'b-thorn'); }, cards.length ? 900 : 0);
    if (!cards.length) return tb ? 700 : 0;
    var c = cards[cards.length - 1], to = targetFor(c);
    if (!to) return 0;
    fly(c.c, to, function () {
      var row = vPlay.querySelector('.prow[data-p="' + c.p + '"]');
      if (!row) return;
      if (bust) {
        row.classList.add('shake');
        var dp = row.querySelector('.pc[data-k="d"]');
        if (dp) dp.classList.add('wob', 'ring');
        banner(row, 'Bust!', 'b-bust');
        if (FX) FX.vibrate(30);
      } else if (seven) {
        row.querySelectorAll('.pc.num').forEach(function (el, i) { el.style.setProperty('--i', i); });
        row.classList.add('wave', 'glow');
        banner(row, '+15 Seven row!', 'b-seven');
        if (FX) { FX.burst(row, 30, 1.4, ['--pf-gold', '--pf-gold2', '--pencil']); FX.vibrate(40); }
        countUp(row.querySelector('.rs'), E.roundPoints(G().hands[c.p]));
      } else if (save) banner(row, 'Saved by a Spare', 'b-seven');
    });
    return 900 + (bust ? 1100 : seven ? 2000 : save ? 600 : 0);
  }
  function banner(row, text, cls) {
    var b = document.createElement('span');
    b.className = 'banner pop ' + cls; b.setAttribute('aria-hidden', 'true'); b.textContent = text;
    row.appendChild(b);
    setTimeout(function () { b.remove(); }, 1150);
  }
  function countUp(el, to) {
    if (!el) return;
    var t0 = performance.now(), from = Math.max(0, to - 40);
    (function tick(t) {
      var k = Math.min(1, (t - t0) / 900);
      el.textContent = '+' + Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }
  function strip() {
    var g = G();
    if (g.phase !== 'go' || tbl()) return;
    var key = g.round + ':' + g.turn + ':' + g.deck.length + ':' + g.discard.length;
    if (key === lastStrip) return;
    lastStrip = key;
    var p = g.turn;
    stripEl.style.setProperty('--pc', col(p));
    stripEl.innerHTML = '<i class="badge s' + p + '" style="--pc:' + col(p) + '"></i>' + esc(nm(p)) + '\u2019s go';
    stripEl.classList.add('show');
    clearTimeout(stripTimer);
    if (motion() && stripEl.animate) stripEl.animate([{ opacity: 0, transform: 'translateX(-80%)' }, { opacity: 1, transform: 'translateX(-50%)', offset: 0.3 }, { opacity: 1, transform: 'translateX(-50%)', offset: 0.75 }, { opacity: 0, transform: 'translateX(-30%)' }], { duration: 600, easing: 'ease-out' });
    stripTimer = setTimeout(function () { stripEl.classList.remove('show'); }, 600);
  }

  // ---- the flow ----
  function after(ev) {
    var g = G();
    (ev || []).forEach(function (e) { if (e.t === 'seven' && person(e.p)) S.sevens++; });
    save();
    render();
    say(ev);
    var wait = animate(ev || []);
    lockUntil = Date.now() + (fast ? 0 : wait);
    if (g.phase === 'go') strip();
    if (g.phase === 'round' || g.phase === 'game') endShown(wait);
    schedule(wait);
    if (waitingOnPerson() && document.activeElement === document.body) focusNext();
  }
  function focusNext() {
    var g = G(), b = B[tbl() ? E.actor(g) : 0];
    var el = g.phase === 'go' ? b.flip : g.phase === 'peek' ? b.take : g.phase === 'pick' ? vPlay.querySelector('button.prow') : null;
    if (el && !el.disabled && !vPlay.hidden && !setupEl.classList.contains('show')) el.focus({ preventScroll: true });
  }
  function schedule(wait) {
    clearTimeout(timer);
    if (!S || !vHow.hidden) return;
    var g = G();
    if (g.phase === 'round' || g.phase === 'game') return;
    var a = E.actor(g);
    if (g.phase !== 'auto' && person(a)) return;
    var d = fast ? 10 : reduced() ? 250 : Math.max(700, (wait || 0) + 100);
    if (!motion() && !fast) d = reduced() ? 250 : 700;
    timer = setTimeout(function () {
      var g2 = G();
      if (g2.phase === 'auto') E.step(g2);
      else E.doMove(g2, E.botMove(g2, botRng));
      after(g2.ev);
    }, d);
  }
  function busy() { return Date.now() < lockUntil; }
  function act(fn) {
    if (!S || busy()) return;
    var g = G();
    if (!waitingOnPerson()) return;
    if (fn(g)) return;
    after(g.ev);
  }
  // Each half's buttons act only for its own seat (Table view); Same side has the near set only.
  B.forEach(function (b, s) {
    var mine = function (fn) { return function (g) { return tbl() && E.actor(g) !== s ? 'side' : fn(g); }; };
    b.flip.addEventListener('click', function () { act(mine(function (g) { return E.flip(g); })); });
    b.stay.addEventListener('click', function () { act(mine(function (g) { return E.stay(g); })); });
    b.take.addEventListener('click', function () { act(mine(function (g) { return E.take(g); })); });
    b.bury.addEventListener('click', function () { act(mine(function (g) { return E.bury(g); })); });
  });
  vPlay.addEventListener('click', function (e) {
    var r = e.target.closest('button.prow');
    if (!r) return;
    var q = +r.dataset.p;
    act(function (g) { return g.phase === 'pick' ? E.pick(g, q) : 'phase'; });
  });

  // ---- round and game end ----
  function endShown(wait) {
    var g = G();
    if (g.phase === 'game' && !S.rec) {
      S.rec = true; save();
      record();
      if (FX && person(g.result.winner)) setTimeout(function () { FX.confetti(); FX.vibrate(30); }, (wait || 0) + (reduced() ? 0 : 400));
    }
    clearTimeout(boxTimer);
    boxTimer = setTimeout(showResult, fast ? 0 : reduced() ? 0 : (wait || 0) + 700);
  }
  function record() {
    var g = G();
    if (!window.Stats) return;
    var people = [], bots = [];
    g.seats.forEach(function (s, i) { (s.bot ? bots : people).push(i); });
    if (!people.length) return;
    var ex = { sevens: S.sevens };
    if (!bots.length) { ex.table = 1; Stats.record('pipflip', { result: 'end', level: 'table', extra: ex }); return; }
    var top = bots.map(function (i) { return E.LEVELS.indexOf(g.seats[i].bot); }).reduce(function (a, b) { return Math.max(a, b); }, 0), lv = E.LEVELS[top];
    var won = person(g.result.winner);
    ex[lv] = won ? 1 : 0;
    Stats.record('pipflip', { result: won ? 'win' : 'loss', level: lv, score: g.scores[g.result.winner], extra: ex });
  }
  function showResult() {
    var g = G(), r = g.result;
    if (!r || (g.phase !== 'round' && g.phase !== 'game')) return;
    var game = g.phase === 'game';
    $('ov-title').textContent = game ? nm(r.winner) + ' wins!' : r.tie ? 'Round ' + g.round + ': a tie' : 'Round ' + g.round;
    var txt = r.seven >= 0 ? nm(r.seven) + ' made a Seven row (+15). ' : r.why === 'empty' ? 'The cards ran out. ' : 'Everyone stayed or went bust. ';
    if (game) txt += nm(r.winner) + ' reached ' + g.opts.to + ' with the top total.';
    else if (r.tie) txt += 'Two players share the top total: one more round.';
    $('ov-text').textContent = txt;
    var order = []; for (var p = 0; p < g.n; p++) order.push(p);
    order.sort(function (x, y) { return g.scores[y] - g.scores[x] || x - y; });
    $('ov-rows').innerHTML = order.map(function (q) {
      return '<tr' + (game && q === r.winner ? ' class="win"' : '') + ' style="--pc:' + col(q) + '"><td><i class="badge s' + q + '" aria-hidden="true"></i> ' + esc(nm(q)) +
        '<div class="meter" aria-hidden="true"><i style="width:' + Math.min(100, Math.round(g.scores[q] / g.opts.to * 100)) + '%"></i></div></td><td>' +
        (g.hands[q].st === 'bust' ? 'Bust' : '+' + r.add[q]) + '</td><td>' + g.scores[q] + '</td></tr>';
    }).join('');
    $('ov-next').textContent = game ? 'New game' : 'Next round: ' + nm((g.start + 1) % g.n) + ' starts';
    copyResult();
    ov.classList.add('show');
    $('ov-next').focus();
  }
  // Table view: the box faces Player 1; a turned copy of its words and table sits above it for Player 2.
  function copyResult() {
    var panel = ov.querySelector('.panel'), copy = ov.querySelector('.pf-copy');
    if (!tbl()) { if (copy) copy.remove(); return; }
    if (!copy) {
      copy = document.createElement('div');
      copy.className = 'pf-copy';
      copy.setAttribute('aria-hidden', 'true');
      ov.insertBefore(copy, panel);
    }
    copy.textContent = '';
    ['h2', 'p', 'table'].forEach(function (tag) {
      var c = panel.querySelector(tag).cloneNode(true);
      c.removeAttribute('id');
      c.querySelectorAll('[id]').forEach(function (x) { x.removeAttribute('id'); });
      copy.appendChild(c);
    });
  }
  function goOn() {
    ov.classList.remove('show');
    var g = G();
    if (g.phase === 'game') { openSetup(); return; }
    if (g.phase !== 'round') return;
    E.nextRound(g);
    lastStrip = '';
    after(g.ev);
  }
  function closeResult() { ov.classList.remove('show'); if (!bNext.hidden) bNext.focus(); }
  $('ov-next').addEventListener('click', goOn);
  B.forEach(function (b) { b.next.addEventListener('click', goOn); b.scores.addEventListener('click', showResult); });
  bView.addEventListener('click', function () {
    set.view = set.view === 'table' ? 'same' : 'table';
    saveSet();
    lastStrip = '';
    if (S) { render(); if (waitingOnPerson()) focusNext(); else bView.focus(); }
  });
  $('ov-close').addEventListener('click', closeResult);

  // ---- new game ----
  var pick = null;
  function inProgress() { var g = S && S.g; return g && g.phase !== 'game' && (g.round > 1 || g.discard.length || g.hands.some(function (h) { return h.nums.length + h.mods.length > 1; })); }
  function openSetup() {
    pick = { n: set.n, seats: set.seats.map(function (s) { return { name: s.name, bot: s.bot }; }), to: set.to, chip: set.chip, view: set.view, mean: set.mean };
    drawSetup();
    setupEl.classList.add('show');
    $('su-go').focus();
  }
  function drawSetup() {
    $('su-view').hidden = pick.n !== 2;
    setupEl.querySelectorAll('.panel > .seg .btn, #su-view .seg .btn').forEach(function (bt) {
      var v = bt.dataset.k === 'chip' || bt.dataset.k === 'mean' ? (pick[bt.dataset.k] ? '1' : '0') : String(pick[bt.dataset.k]);
      bt.setAttribute('aria-pressed', v === bt.dataset.v ? 'true' : 'false');
    });
    var html = '';
    for (var i = 0; i < pick.n; i++) {
      var s = pick.seats[i];
      html += '<div class="seat" style="--pc:' + col(i) + '"><i class="badge s' + i + '" aria-hidden="true"></i>' +
        '<input type="text" maxlength="12" data-i="' + i + '" value="' + esc(s.name) + '" aria-label="Player ' + (i + 1) + ' name (' + SHAPES[i] + ')" autocomplete="off" spellcheck="false">' +
        '<div class="seg" role="group" aria-label="Player ' + (i + 1) + '"><button class="btn" type="button" data-i="' + i + '" data-w="person" aria-pressed="' + !s.bot + '">Person</button>' +
        '<button class="btn" type="button" data-i="' + i + '" data-w="bot" aria-pressed="' + !!s.bot + '">Bot</button></div>' +
        '<div class="seg lv" role="group" aria-label="Player ' + (i + 1) + ' bot level"' + (s.bot ? '' : ' hidden') + '>' +
        E.LEVELS.map(function (l) { return '<button class="btn" type="button" data-i="' + i + '" data-l="' + l + '" aria-pressed="' + (s.bot === l) + '">' + LV[l] + '</button>'; }).join('') + '</div></div>';
    }
    $('su-seats').innerHTML = html;
  }
  setupEl.addEventListener('input', function (e) {
    var inp = e.target.closest('input[data-i]');
    if (inp) pick.seats[+inp.dataset.i].name = inp.value;
  });
  setupEl.addEventListener('click', function (e) {
    var bt = e.target.closest('.btn');
    if (!bt || !pick) return;
    if (bt.dataset.k) {
      if (bt.dataset.k === 'chip' || bt.dataset.k === 'mean') pick[bt.dataset.k] = bt.dataset.v === '1';
      else if (bt.dataset.k === 'view') pick.view = bt.dataset.v;
      else pick[bt.dataset.k] = +bt.dataset.v;
    } else if (bt.dataset.w) {
      var s = pick.seats[+bt.dataset.i];
      s.bot = bt.dataset.w === 'bot' ? (s.bot || 'medium') : '';
    } else if (bt.dataset.l) pick.seats[+bt.dataset.i].bot = bt.dataset.l;
    else return;
    var f = bt.dataset.w || bt.dataset.l ? '[data-i="' + bt.dataset.i + '"][data-' + (bt.dataset.w ? 'w' : 'l') + '="' + (bt.dataset.w || bt.dataset.l) + '"]' : null;
    drawSetup();
    if (f) { var nb = setupEl.querySelector('.btn' + f); if (nb) nb.focus(); }
  });
  function newGame() {
    clearTimeout(timer); clearTimeout(boxTimer);
    ov.classList.remove('show');
    S = { v: 1, g: E.create(set.seats.slice(0, set.n), { to: set.to, chip: set.chip, mean: set.mean }), rec: false, sevens: 0 };
    // Tests: window.__pfTop puts these cards on top of the deck (first named, first dealt).
    if (window.__pfTop) window.__pfTop.slice().reverse().forEach(function (c) { var d = S.g.deck, i = d.indexOf(c); if (i >= 0) { d.splice(i, 1); d.push(c); } });
    lastStrip = '';
    after([]);
  }
  $('su-go').addEventListener('click', function () {
    if (inProgress() && !window.confirm('Start a new game? This game will be lost.')) return;
    set = { n: pick.n, seats: E.cleanSeats(pick.seats), to: pick.to, chip: pick.chip, view: pick.view, mean: pick.mean };
    saveSet();
    setupEl.classList.remove('show');
    newGame();
  });
  function closeSetup() { setupEl.classList.remove('show'); if (!S) newGame(); else { $('new').focus(); schedule(0); } }
  $('su-x').addEventListener('click', closeSetup);
  $('new').addEventListener('click', function () { clearTimeout(timer); openSetup(); });

  // ---- How to play (a sub-screen: the header's Exit reads Back) ----
  function howCards() {
    var nums = '', i;
    for (i = 0; i <= 12; i++) nums += i + '\u00d7' + E.COPIES[i] + (i < 12 ? ', ' : '');
    var rows = [
      [[0, 5, 12], '<b>Numbers 0-12</b> (' + E.fullDeck().filter(E.isNum).length + '). Bigger numbers score more, but there are more of them, so they bust you more. Copies: ' + nums + '.'],
      [['spare'], '<b>Spare</b> (3). Keep it: your next bust is saved, and the Spare and the second card go away. A second Spare goes to a player still in who has none (you pick), or is thrown away.'],
      [['gust'], '<b>Gust</b> (3). Pick a player still in (you too). They flip <b>3 cards</b> right now, one by one. A bust stops it.'],
      [['nap'], '<b>Nap</b> (3). Pick a player still in (you too). They stay now and keep their points.'],
      [['peek'], '<b>Peek</b> (3). See the next card. Take it (as if you flipped it) or bury it at the bottom. Your go ends either way.'],
      [['+2', '+4', '+6'], '<b>+2, +3, +4, +5, +6</b> (1 each). Bonus cards: add the points. Never a duplicate, never a bust, not part of a Seven row.'],
      [['x2'], '<b>\u00d72</b> (1). Bonus card: doubles your numbers (not the + cards). Never a duplicate, never a bust, not part of a Seven row.']
    ];
    $('how-ct').textContent = 'The cards (' + E.fullDeck().length + ')';
    var cardRow = function (r) { return '<div class="how-card"><span class="cs">' + r[0].map(function (c) { return PF.cardHtml(c); }).join('') + '</span><span>' + r[1] + '</span></div>'; };
    $('how-cards').innerHTML = rows.map(cardRow).join('');
    $('how-thorny').innerHTML = PFT.HOW.map(cardRow).join('');
    $('how-win').textContent = 'When a round ends with someone at ' + (S ? G().opts.to : 150) + ' or more, the top total wins. A tie plays one more round. Pick 100, 150 or 200 in New game.';
  }
  var howFrom = '';
  function showHow() {
    clearTimeout(timer);
    howFrom = setupEl.classList.contains('show') ? 'setup' : ov.classList.contains('show') ? 'ov' : '';
    setupEl.classList.remove('show'); ov.classList.remove('show');
    howCards();
    vPlay.hidden = true; vHow.hidden = false; $('deco').hidden = true;
    window.scrollTo(0, 0);
    if (window.OGBack) OGBack.set(hideHow);
    $('how-back').focus({ preventScroll: true });
  }
  function hideHow() {
    if (vHow.hidden) return;
    vHow.hidden = true; vPlay.hidden = false; $('deco').hidden = false;
    if (window.OGBack) OGBack.clear();
    $('b-how').focus({ preventScroll: true });
    if (howFrom === 'setup') { setupEl.classList.add('show'); $('su-go').focus({ preventScroll: true }); }
    else if (howFrom === 'ov') showResult();
    howFrom = '';
    if (S) { render(); if (!setupEl.classList.contains('show')) schedule(0); }
  }
  $('b-how').addEventListener('click', function () { if (vHow.hidden) showHow(); else hideHow(); });
  $('how-back').addEventListener('click', hideHow);

  // ---- keys ----
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      if (setupEl.classList.contains('show')) { closeSetup(); return; }
      if (ov.classList.contains('show')) { closeResult(); return; }
    }
    if (!S || !vHow.hidden || setupEl.classList.contains('show') || ov.classList.contains('show') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.tagName === 'INPUT') return;
    var g = G(), k = e.key.toLowerCase();
    if (!waitingOnPerson()) return;
    var b = B[tbl() ? E.actor(g) : 0];
    if (g.phase === 'go' && (k === 'f' || k === 's')) { (k === 'f' ? b.flip : b.stay).click(); e.preventDefault(); }
    else if (g.phase === 'peek' && (k === 't' || k === 'b')) { (k === 't' ? b.take : b.bury).click(); e.preventDefault(); }
    else if (g.phase === 'pick' && k >= '1' && k <= '4') {
      var q = +k - 1;
      if (g.pick.opts.indexOf(q) >= 0) { act(function (g2) { return E.pick(g2, q); }); e.preventDefault(); }
    }
  });
  function toast(msg) {
    toastEl.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.textContent = ''; }, 3500);
  }

  // ---- the doodles in the free space ----
  function deco() {
    var d = dark(), ink = d ? '#3d3d3a' : '#c9c9c0', pipc = d ? '#92b9e6' : '#24548a';
    $('deco').innerHTML =
      '<svg style="left:6px;top:96px" width="34" height="34" viewBox="0 0 34 34"><g fill="' + ink + '"><circle cx="9" cy="9" r="3"/><circle cx="25" cy="9" r="3"/><circle cx="17" cy="17" r="3"/><circle cx="9" cy="25" r="3"/><circle cx="25" cy="25" r="3"/></g></svg>' +
      '<svg style="right:10px;bottom:120px" width="26" height="26" viewBox="0 0 24 24"><path fill="' + ink + '" d="M12 2l2.6 6.2 6.6.6-5 4.4 1.5 6.5L12 16.3 6.3 19.7l1.5-6.5-5-4.4 6.6-.6z"/></svg>' +
      '<svg style="left:8px;bottom:60px" width="30" height="30" viewBox="0 0 30 30"><g fill="' + ink + '"><circle cx="11" cy="11" r="5"/><circle cx="19" cy="11" r="5"/><circle cx="11" cy="19" r="5"/><circle cx="19" cy="19" r="5"/><rect x="14" y="20" width="2" height="9"/></g></svg>' +
      '<svg class="pip" style="left:50%;bottom:0;margin-left:-20px;opacity:.85" width="40" height="30" viewBox="0 0 40 30"><ellipse cx="20" cy="30" rx="17" ry="16" fill="' + (d ? '#2b3440' : '#d6dde6') + '" stroke="' + pipc + '" stroke-width="1.5"/><circle cx="14" cy="22" r="2" fill="' + pipc + '"/><circle cx="26" cy="22" r="2" fill="' + pipc + '"/><path d="M17 27q3 2 6 0" stroke="' + pipc + '" fill="none" stroke-width="1.4"/></svg>';
  }
  deco();
  window.addEventListener('themechange', function () { deco(); if (S) { render(); if (!vHow.hidden) howCards(); } });
  var resizeTimer = 0;
  window.addEventListener('resize', function () { clearTimeout(resizeTimer); resizeTimer = setTimeout(function () { if (S) render(); }, 100); });
  window.addEventListener('pagehide', save);
  document.addEventListener('og:exit', function () { clearTimeout(timer); save(); });

  // ---- start ----
  if (window.__pfrng) botRng = window.__pfrng;
  S = load();
  if (S) {
    render();
    say([]);
    var g0 = G();
    if (g0.phase === 'round' || g0.phase === 'game') showResult();
    schedule(0);
  } else {
    S = { v: 1, g: E.create(set.seats.slice(0, set.n), { to: set.to, chip: set.chip, mean: set.mean }), rec: false, sevens: 0 };
    render();
    say([]);
    S = null;
    openSetup();
  }
  // Tests: read the state and step on.
  window.__pf = { get S() { return S; }, after: function () { after([]); }, toast: toast };
})();
