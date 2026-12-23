// Pip Defenders page: home (pick hero, villain, mode), the board, the Library and How to play.
// The rules are in pipdefenders.js; this file only draws and turns taps into PD.act calls.
// Save: og.pipdefenders.v1 = { v: 1, run: <state or null>, best: { 'hero-villain-mode': { w, l } } }.
// Settings: og.pipdefenders.settings = { hero, villain, mode }.
(function () {
  'use strict';
  var PD = window.PipDefenders, C = PD.Cards, P = C.P, E = C.E, H = C.H, V = C.V;
  var KEY = PD.KEY, SKEY = 'og.pipdefenders.settings';
  var $ = function (id) { return document.getElementById(id); };
  var S = null, save = { v: 1, run: null, best: {} }, set = { hero: 'tin', villain: 'dust', mode: 'std' };
  var U = { sel: null, pay: [], tgt: null, busy: false, logN: 0, recorded: false }, FAST = false;
  var calm = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  var ICON = { b: 'Button', p: 'Pin', d: 'Bead', s: 'Star' };
  var TYPE = { ally: 'Ally', event: 'Event', upgrade: 'Upgrade', support: 'Support', resource: 'Resource', minion: 'Minion', treachery: 'Treachery', side: 'Side scheme', attach: 'Attachment', chore: 'Chore' };

  // ---- storage --------------------------------------------------------------------------------
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked: play on */ } }
  function load() {
    var s = read(KEY); if (s && s.v === 1) { save.best = s.best && typeof s.best === 'object' ? s.best : {}; save.run = PD.valid(s.run) ? s.run : null; }
    var t = read(SKEY); if (t) { if (H[t.hero]) set.hero = t.hero; if (V[t.villain]) set.villain = t.villain; if (t.mode === 'exp' || t.mode === 'std') set.mode = t.mode; }
  }
  function store() { save.run = S && !S.over ? S : null; write(KEY, save); }

  // ---- small html helpers ---------------------------------------------------------------------
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function ics(res) { return res.split('').map(function (c) { return '<i class="ri ' + c + '"></i>'; }).join(''); }
  function pic(id, cls) { return '<span class="' + (cls || 'pic') + '" data-art="' + id + '"></span>'; }
  function aspCls(c) { return 'a-' + (c.asp === 'plain' ? 'plain' : c.asp); }
  function big(c) { return c.asp === 'own' || c.ty === 'ally'; }   // signature cards and allies get a full picture
  function resWords(res) { var n = {}; res.split('').forEach(function (c) { n[c] = (n[c] || 0) + 1; }); return Object.keys(n).map(function (k) { return n[k] + ' ' + ICON[k] + (n[k] > 1 ? 's' : ''); }).join(', '); }
  function allyStats(c) { return '<span class="st cq">Swing ' + c.sw[0] + ' <b>\u2212' + c.sw[1] + '</b></span><span class="st cq">Tidy ' + c.td[0] + ' <b>\u2212' + c.td[1] + '</b></span>'; }

  // ---- views ----------------------------------------------------------------------------------
  function show(v) {
    ['home', 'game', 'lib', 'how'].forEach(function (x) { $('v-' + x).hidden = x !== v; });
    U.view = v; closeSheet();
    if (v === 'home') renderHome();
    if (v === 'game') render();
    // v1.169.1 the Library and How to play: the header's Exit is Back (js/app.js OGBack), Esc and the phone's back too
    if (window.OGBack) { if (v === 'lib' || v === 'how') OGBack.set(goBack); else OGBack.clear(); }
    window.scrollTo(0, 0);
  }
  var backTo = 'home';
  function goBack() { show(backTo === 'game' && S && !S.over ? 'game' : 'home'); }

  // ---- home -----------------------------------------------------------------------------------
  function renderHome() {
    $('heroes').innerHTML = Object.keys(H).map(function (k) {
      var h = H[k];
      return '<button class="pc opt" type="button" data-hero="' + k + '" aria-pressed="' + (set.hero === k) + '">' + pic(h.hero.art, 'face') + '<h3>' + h.nm + '</h3><p>' + C.ASPECTS[h.asp] + ' · HP ' + h.hp + '</p></button>';
    }).join('');
    $('villains').innerHTML = Object.keys(V).map(function (k) {
      var v = V[k];
      return '<button class="pc opt" type="button" data-vil="' + k + '" aria-pressed="' + (set.villain === k) + '">' + pic(v.stages[0].art, 'face') + '<h3>' + v.nm + '</h3><p>' + v.where + '</p></button>';
    }).join('');
    document.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === set.mode)); });
    var r = save.run, c = $('cont');
    c.hidden = !r;
    if (r) {
      $('cont-face').setAttribute('data-art', H[r.hero].hero.art); $('cont-face').removeAttribute('data-done');
      $('cont-what').textContent = H[r.hero].nm + ' vs ' + V[r.villain].nm;
      $('cont-sub').textContent = (r.mode === 'exp' ? 'Expert' : 'Standard') + ' · Round ' + r.round;
    }
    var b = save.best[set.hero + '-' + set.villain + '-' + set.mode];
    $('best').textContent = b ? 'This pick: ' + b.w + (b.w === 1 ? ' win, ' : ' wins, ') + b.l + (b.l === 1 ? ' loss.' : ' losses.') : 'Not played yet with this pick.';
    PipArt.fill($('v-home'));
  }
  $('heroes').addEventListener('click', function (e) { var b = e.target.closest('[data-hero]'); if (b) { set.hero = b.getAttribute('data-hero'); write(SKEY, set); renderHome(); } });
  $('villains').addEventListener('click', function (e) { var b = e.target.closest('[data-vil]'); if (b) { set.villain = b.getAttribute('data-vil'); write(SKEY, set); renderHome(); } });
  document.querySelectorAll('[data-mode]').forEach(function (b) { b.addEventListener('click', function () { set.mode = b.getAttribute('data-mode'); write(SKEY, set); renderHome(); }); });
  $('b-start').addEventListener('click', function () {
    if (save.run && !confirm('Start a new game? The game in progress ends.')) return;
    newGame();
  });
  $('b-cont').addEventListener('click', function () { S = save.run; U.logN = S.log.length; U.recorded = false; show('game'); resume(); });
  $('b-lib').addEventListener('click', function () { backTo = 'home'; show('lib'); renderLib(); });
  $('b-how').addEventListener('click', function () { backTo = 'home'; show('how'); });
  function newGame() {
    S = PD.newGame({ hero: set.hero, villain: set.villain, mode: set.mode, seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0 });
    U = { sel: null, pay: [], tgt: null, busy: false, logN: 0, recorded: false, fast: FAST };
    store(); show('game');
    banner(H[S.hero].nm + ' vs ' + V[S.villain].nm, true);
  }

  // ---- the board --------------------------------------------------------------------------------
  function render() {
    if (!S || U.view !== 'game') return;
    var st = PD.stageDef(S), vl = V[S.villain], h = H[S.hero], sd = PD.side(S), hs = S.id.side === 'hero';
    // caption
    var over = !!S.over, ph = over ? 'Over' : S.phase === 'villain' ? 'Villain' : 'You';
    $('ph').textContent = ph; $('ph').className = 'ph' + (ph === 'Villain' ? ' v' : ph === 'Over' ? ' o' : '');
    $('capt').textContent = S.over ? S.over.why : U.tgt ? U.tgt.say : S.log[S.log.length - 1] || '';
    // villain
    var vb = $('vil');
    vb.innerHTML = '<span class="stage">' + S.vil.stages.map(function (x, i) { return '<i class="' + (i === S.vil.at ? 'on' : i < S.vil.at ? 'done' : '') + '">' + (i < S.vil.at ? '\u2713' : ['I', 'II', 'III'][x]) + '</i>'; }).join('') + '</span>' +
      '<span class="t">Villain</span><h3>' + st.nm + '</h3>' + pic(st.art, 'pic big-pic') +
      '<div class="hp"><b>' + S.vil.hp + '</b><span>/ ' + S.vil.max + '</span>' + (S.vil.tough ? ' <span class="tough"><i></i></span>' : '') + '</div><div class="hpbar"><i style="width:' + (100 * S.vil.hp / S.vil.max).toFixed(1) + '%"></i></div>' +
      '<div class="stats"><span class="st">Swing ' + PD.vatk(S) + '</span><span class="st">Mess ' + PD.vsch(S) + '</span></div>' +
      (S.vil.att.length ? '<div class="atts">' + S.vil.att.map(function (a) { return '<span class="att" role="button" tabindex="0" data-att="' + a.u + '" aria-label="' + esc(E[a.c].nm + '. ' + E[a.c].txt) + '">' + esc(E[a.c].nm) + '</span>'; }).join('') + '</div>' : '');
    vb.setAttribute('data-t', 'v');
    vb.setAttribute('aria-label', st.nm + ', villain, ' + S.vil.hp + ' of ' + S.vil.max + ' HP, Swing ' + PD.vatk(S) + ', schemes ' + PD.vsch(S) + (S.vil.tough ? ', Tough' : ''));
    var accel = S.main.accel + S.main.extra + PD.pass(S, 'accel');
    var mb = $('mainsch');
    if (!mb.querySelector('.dial')) mb.innerHTML = '<span class="t">Main scheme</span><h3 id="main-nm"></h3><div class="dial" id="dial"></div><div class="plus" id="accel"></div>';
    $('main-nm').textContent = vl.main.nm; PipArt.dial($('dial'), S.main.mess, S.main.max); $('accel').textContent = '+' + accel + ' each round';
    mb.setAttribute('data-t', 'main'); mb.setAttribute('aria-label', vl.main.nm + ', main scheme, ' + S.main.mess + ' of ' + S.main.max + ' mess, plus ' + accel + ' each round');
    $('sides').innerHTML = S.sides.length ? S.sides.map(function (s) {
      var e = E[s.c];
      return '<button class="pc side" type="button" data-t="s:' + s.u + '" data-enc="' + s.c + '" aria-label="' + esc(e.nm + ', side scheme, ' + s.mess + ' mess. ' + e.txt) + '"><span class="t">Side scheme</span><h3>' + esc(e.nm) + '</h3><span class="chip"><i class="mess"></i> ' + s.mess + '</span></button>';
    }).join('') : '<div class="pc side none">No side schemes</div>';
    // minions + piles
    $('minions').innerHTML = S.minions.length ? S.minions.map(function (m) {
      var e = E[m.c];
      return '<button class="pc minion" type="button" data-t="m:' + m.u + '" data-enc="' + m.c + '" aria-label="' + esc(e.nm + ', minion, ' + m.hp + ' HP, Swing ' + e.atk + ', Mess ' + e.sch) + '"><span class="t">Minion</span><h3>' + esc(e.nm) + '</h3>' + pic(e.art) +
        '<div class="hp"><b>' + m.hp + '</b><span>/ ' + (e.hp + PD.pass(S, 'minionHp')) + '</span></div><div class="stats"><span class="st">Swing ' + e.atk + '</span><span class="st">Mess ' + e.sch + '</span></div></button>';
    }).join('') : '<p class="nomin">No minions on you.</p>';
    $('edeck-n').textContent = S.edeck.length; $('disc-n').textContent = S.discard.length;
    $('edeck').setAttribute('aria-label', 'Encounter deck, ' + S.edeck.length + ' cards'); $('pdisc').setAttribute('aria-label', 'Your discard, ' + S.discard.length + ' cards; deck ' + S.deck.length);
    // hero
    var hb = $('hero');
    hb.className = 'pc hero' + (hs ? '' : ' ae') + (S.id.ex ? ' used' : '');
    hb.innerHTML = '<span class="form">' + (hs ? 'Hero' : 'Alter-ego') + '</span><span class="t">' + (hs ? C.ASPECTS[h.asp] : 'Alter-ego') + '</span><h3>' + sd.nm + '</h3>' + pic(sd.art, 'pic big-pic') +
      '<div class="hp"><b>' + S.id.hp + '</b><span>/ ' + S.id.max + '</span>' + (S.id.tough ? ' <span class="tough"><i></i>Tough</span>' : '') + '</div><div class="hpbar"><i style="width:' + (100 * S.id.hp / S.id.max).toFixed(1) + '%"></i></div>' +
      '<div class="stats">' + (hs ? '<span class="st">Tidy ' + PD.tidyOf(S) + '</span><span class="st">Swing ' + PD.swingOf(S) + '</span><span class="st">Block ' + PD.blockOf(S) + '</span>'
        : '<span class="st">Rest ' + PD.restOf(S) + '</span><span class="st">Hand ' + sd.hand + '</span>' + (S.id.noRest ? '<span class="st">No Rest</span>' : '')) + '</div>';
    hb.setAttribute('aria-label', sd.nm + ', ' + (hs ? 'hero side' : 'alter-ego side') + ', ' + S.id.hp + ' of ' + S.id.max + ' HP' + (S.id.ex ? ', used' : ', ready') + '. ' + sd.ptxt);
    hb.setAttribute('data-t', 'id');
    // allies and gear
    var al = PD.allies(S), gear = S.play.filter(function (c) { return P[c.c].ty !== 'ally'; });
    $('stack').innerHTML = (al.length ? al.map(function (a) {
      var c = P[a.c], mx = c.hp;
      return '<button class="pc ally' + (a.ex ? ' used' : '') + '" type="button" data-ally="' + a.u + '" data-t="a:' + a.u + '" aria-label="' + esc(c.nm + ', ally, ' + a.hp + ' HP, Swing ' + c.sw[0] + ' then takes ' + c.sw[1] + ', Tidy ' + c.td[0] + ' then takes ' + c.td[1] + (a.ex ? ', used' : ', ready')) + '">' +
        '<span class="t">Ally</span><h3>' + esc(c.nm) + '</h3>' + pic(c.art) + '<div class="hp"><b>' + a.hp + '</b><span>/ ' + Math.max(mx, a.hp) + '</span></div><div class="stats">' + allyStats(c) + '</div></button>';
    }).join('') : '<div class="slot">Allies go here</div>');
    $('gear').innerHTML = gear.map(function (g) {
        var c = P[g.c];
        return '<button class="pc' + (g.ex ? ' used' : '') + '" type="button" data-gear="' + g.u + '" aria-label="' + esc(c.nm + ', ' + c.ty + '. ' + c.txt + (c.use ? (g.ex ? ' Used.' : ' Ready to use.') : '')) + '"><span class="t">' + TYPE[c.ty] + (c.use ? (g.ex ? ' · used' : ' · use') : '') + '</span><h3>' + esc(c.nm) + '</h3></button>';
      }).join('');
    // hand
    renderHand();
    // pay bar, buttons, tip, log
    renderPay(); renderActs();
    var lg = $('log'); lg.innerHTML = S.log.slice(-16).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    // target highlights
    document.querySelectorAll('#v-game [data-t]').forEach(function (el) { el.classList.toggle('pick-t', !!(U.tgt && U.tgt.list.indexOf(el.getAttribute('data-t')) >= 0)); });
    PipArt.fill($('v-game'));
  }
  function renderHand() {
    var sel = U.sel && U.sel.k === 'play' ? U.sel.i : -1;
    $('hand').style.gridTemplateColumns = 'repeat(' + Math.max(5, S.hand.length) + ', minmax(0, 1fr))'; $('hand').classList.toggle('six', S.hand.length > 5);
    $('hand').innerHTML = S.hand.map(function (cid, i) {
      var c = P[cid], paid = U.pay.indexOf(i) >= 0, can = PD.canPlay(S, i);
      var cls = 'hc ' + aspCls(c) + (i === sel ? ' play' : '') + (paid ? ' paid' : '') + (U.sel && i !== sel && !paid ? '' : (!U.sel && !can && c.ty !== 'resource' ? ' dim' : ''));
      var label = c.nm + ', ' + TYPE[c.ty] + (c.ty === 'resource' ? '' : ', cost ' + PD.costOf(S, cid)) + ', pays ' + resWords(c.res) + (c.need ? ', needs a ' + ICON[c.need] : '') + '. ' + c.txt + (paid ? ' Picked to pay.' : '');
      return '<button class="' + cls + '" type="button" data-i="' + i + '" aria-label="' + esc(label) + '"' + (U.sel ? ' aria-pressed="' + paid + '"' : '') + '>' + (c.ty === 'resource' ? '' : '<span class="cost">' + PD.costOf(S, cid) + '</span>') +
        '<span class="nm">' + esc(c.nm) + '</span><span class="ty">' + TYPE[c.ty] + '</span>' + pic(c.art, 'mini' + (big(c) ? '' : ' sm')) + '<span class="ics">' + ics(c.res) + '</span>' + (paid ? '<span class="tick">\u2713</span>' : '') + '</button>';
    }).join('');
  }
  function payNeed() {
    var s = U.sel; if (!s) return null;
    if (s.k === 'play') { var cid = S.hand[s.i]; return { cost: PD.costOf(S, cid), need: P[cid].need, skip: s.i, name: P[cid].nm, verb: 'Play' }; }
    if (s.k === 'cut') return { cost: E[s.c].cut, need: null, skip: -1, name: E[s.c].nm, verb: 'Take off' };
    if (s.k === 'chore') return { cost: 2, need: null, skip: -1, name: E[S.pend.c].nm, verb: 'Pay for' };
    return null;
  }
  function renderPay() {
    var n = payNeed(), bar = $('pay');
    bar.hidden = !n;
    if (!n) return;
    var got = PD.payValue(S, U.pay), ok = PD.payOk(S, U.pay, n.cost, n.need, n.skip);
    $('pay-what').innerHTML = esc(n.verb) + ' <b>' + esc(n.name) + '</b>. ' + (n.cost ? 'Tap cards to pay' + (n.need ? ' (one ' + ICON[n.need] + ' or Star)' : '') + '.' : 'Free.');
    var icons = ''; U.pay.forEach(function (k) { icons += ics(P[S.hand[k]].res); });
    $('meter').innerHTML = icons + '&nbsp;' + got + '/' + n.cost;
    $('b-pay').disabled = !ok; $('b-pay').textContent = n.cost ? 'Pay' : 'Play';
  }
  function renderActs() {
    var m = PD.moves(S), has = function (t) { return m.some(function (x) { return x.t === t; }); }, hs = S.id.side === 'hero';
    var lock = U.busy || !!U.sel || !!U.tgt || S.phase !== 'player' || !!S.pend || !!S.peek || !!S.over;
    var a1 = $('b-a1'), a2 = $('b-a2');
    if (hs) { a1.textContent = 'Swing'; a1.disabled = lock || !has('swing'); a2.textContent = 'Tidy'; a2.disabled = lock || !has('tidy'); a2.hidden = false; }
    else {
      a1.textContent = 'Rest'; a1.disabled = lock || !has('rest');
      a2.textContent = S.hero === 'tin' ? 'Key Turn' : S.hero === 'ninja' ? 'Doodle' : 'Pantry'; a2.disabled = lock || !has('power');
    }
    a1.setAttribute('data-k', hs ? 'swing' : 'rest'); a2.setAttribute('data-k', hs ? 'tidy' : 'power');
    $('b-flip').disabled = lock || !has('flip');
    $('b-undo').disabled = lock || !S.hist.length;
    $('b-end').disabled = lock;
    var tip = '';
    if (S.over) tip = S.over.why;
    else if (U.tgt) tip = U.tgt.say + ' Esc to cancel.';
    else if (S.phase === 'player' && !U.sel) tip = hs ? 'Hero side: foes swing at you in the villain phase.' : 'Alter-ego side: foes add mess in the villain phase.';
    if (S.hero === 'witch' && !hs && !S.id.power) tip += ' Pantry: your next ally costs 1 less.';
    $('tip').textContent = tip;
  }

  // ---- taps -------------------------------------------------------------------------------------
  function act(a, quiet) {
    if (!S || S.over) return false;
    var before = snap(), r = PD.act(S, a, { manual: true });
    if (!r.ok) { if (!quiet) say(r.why); return false; }
    U.sel = null; U.pay = []; U.tgt = null;
    after(before);
    return true;
  }
  function after(before) {
    store(); render(); fx(before);
    announce();
    if (S.over) return finish();
    if (S.phase === 'villain' && !S.pend) playVillain();
    else if (S.pend) askPend();
    else if (S.peek) askPeek();
  }
  function say(s) { $('capt').textContent = s; $('live').textContent = s; }
  function announce() { var s = S.log.slice(U.logN); U.logN = S.log.length; if (s.length) $('live').textContent = s.slice(-3).join(' '); }

  $('hand').addEventListener('click', function (e) {
    var b = e.target.closest('[data-i]'); if (!b || U.busy || !S || S.over) return;
    var i = +b.getAttribute('data-i');
    if (U.tgt) return;
    if (U.sel) {
      if (U.sel.k === 'play' && U.sel.i === i) { cancelSel(); return; }
      var k = U.pay.indexOf(i); if (k >= 0) U.pay.splice(k, 1); else U.pay.push(i);
      render(); return;
    }
    if (S.phase !== 'player' || S.pend || S.peek) return;
    if (!PD.canPlay(S, i)) { closeup(S.hand[i], 'p', why(i)); return; }
    U.sel = { k: 'play', i: i }; U.pay = [];
    autoPay(); render();
  });
  function why(i) {
    var c = P[S.hand[i]];
    if (c.ty === 'resource') return 'Resource cards only pay for other cards.';
    if (S.phase !== 'player') return 'Wait for your turn.';
    if (c.side && c.side !== S.id.side) return c.side === 'hero' ? 'Flip to the hero side to play this.' : 'Alter-ego side only.';
    if (c.ty === 'ally' && PD.allies(S).length >= 3) return '3 allies at most.';
    if (c.fx === 'readyId') return 'Your hero is ready already.';
    if (c.fx === 'heal') return 'You have full HP.';
    if (c.fx === 'readyAlly') return 'No used ally to ready.';
    return 'Not enough other cards to pay ' + PD.costOf(S, S.hand[i]) + '.';
  }
  function autoPay() {   // a cost of 0 needs nothing; otherwise the player picks
    var n = payNeed(); if (n && n.cost === 0) U.pay = [];
  }
  function cancelSel() { U.sel = null; U.pay = []; U.tgt = null; render(); if (S && S.pend && S.pend.k === 'chore') askPend(); }
  $('b-pcancel').addEventListener('click', cancelSel);
  $('b-pay').addEventListener('click', function () {
    var s = U.sel, n = payNeed(); if (!s || !n || !PD.payOk(S, U.pay, n.cost, n.need, n.skip)) return;
    var pay = U.pay.slice();
    if (s.k === 'cut') { act({ t: 'cut', u: s.u, pay: pay }); return; }
    if (s.k === 'chore') { act({ t: 'chore', pay: pay }); return; }
    var cid = S.hand[s.i], c = P[cid], kind = PD.targetKind(c.fx);
    withTarget(kind, c.nm, function (t) { return act({ t: 'play', i: s.i, pay: pay, target: t }); });
  });
  // Pick a target when there is a choice; one choice goes straight through.
  function withTarget(kind, name, go) {
    if (!kind) { go(undefined); return; }
    var list = PD.targets(S, kind);
    if (!list.length) { say('No target for ' + name + '.'); return; }
    if (list.length === 1) { go(list[0]); return; }
    U.tgt = { list: list, go: go, say: name + ': pick ' + (kind === 'foe' ? 'a foe' : kind === 'scheme' ? 'a scheme' : 'an ally') + '.' };
    render(); say(U.tgt.say);
    var first = document.querySelector('#v-game .pick-t'); if (first) first.focus();
  }
  $('v-game').addEventListener('click', function (e) {
    if (!S) return;
    var att = e.target.closest('[data-att]');
    if (att && !U.tgt) { e.stopPropagation(); attTap(+att.getAttribute('data-att')); return; }
    var t = e.target.closest('[data-t]');
    if (U.tgt && t && U.tgt.list.indexOf(t.getAttribute('data-t')) >= 0) { var go = U.tgt.go; U.tgt = null; go(t.getAttribute('data-t')); return; }
    if (U.tgt) return;
    if (U.busy) return;
    var al = e.target.closest('[data-ally]'); if (al) { allyTap(+al.getAttribute('data-ally')); return; }
    var g = e.target.closest('[data-gear]'); if (g) { gearTap(+g.getAttribute('data-gear')); return; }
    var en = e.target.closest('[data-enc]'); if (en) { closeup(en.getAttribute('data-enc'), 'e'); return; }
    if (e.target.closest('#vil')) { stageCard(); return; }
    if (e.target.closest('#mainsch')) { closeupHtml(schemeCard()); return; }
    if (e.target.closest('#hero')) { closeupHtml(heroCard()); return; }
    if (e.target.closest('#edeck')) { say('Encounter deck: ' + S.edeck.length + ' cards. Its discard: ' + S.edisc.length + '.'); return; }
    if (e.target.closest('#pdisc')) { say('Your deck: ' + S.deck.length + ' cards. Discard: ' + S.discard.length + '.'); return; }
  });
  $('v-game').addEventListener('keydown', function (e) { var a = e.target.closest && e.target.closest('[data-att]'); if (a && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); attTap(+a.getAttribute('data-att')); } });
  function attTap(u) {
    var a = null; S.vil.att.forEach(function (x) { if (x.u === u) a = x; });
    if (!a) return;
    if (S.phase !== 'player' || U.sel || U.busy) { closeup(a.c, 'e'); return; }
    U.sel = { k: 'cut', u: u, c: a.c }; U.pay = []; render(); say('Pay ' + E[a.c].cut + ' to take ' + E[a.c].nm + ' off.');
  }
  function allyTap(u) {
    var a = PD.find(S, u); if (!a) return;
    var c = P[a.c];
    if (S.phase !== 'player' || a.ex || U.sel || S.pend || S.peek) { closeup(a.c, 'p'); return; }
    sheet(c.nm, 'Swing ' + c.sw[0] + ' or Tidy ' + c.td[0] + '. Then it takes ' + c.sw[1] + '.', [
      { t: 'Swing ' + c.sw[0], go: function () { withTarget('foe', c.nm, function (t) { return act({ t: 'aswing', u: u, target: t }); }); } },
      { t: 'Tidy ' + c.td[0], go: function () { withTarget('scheme', c.nm, function (t) { return act({ t: 'atidy', u: u, target: t }); }); } },
      { t: 'Card', go: function () { closeup(a.c, 'p'); } }, { t: 'Cancel' }]);
  }
  function gearTap(u) {
    var g = PD.find(S, u); if (!g) return;
    var c = P[g.c];
    if (!c.use || g.ex || S.phase !== 'player' || U.sel || S.pend || S.peek) { closeup(g.c, 'p'); return; }
    var kind = PD.targetKind(c.use.fx);
    if (c.use.fx === 'brew' && !PD.allies(S).length) kind = null;
    withTarget(kind, c.nm, function (t) { return act({ t: 'use', u: u, target: t }); });
  }
  function heroAct(k) {
    if (U.busy || U.sel || U.tgt || !S || S.phase !== 'player') return;
    if (k === 'swing') withTarget('foe', 'Swing', function (t) { return act({ t: 'swing', target: t }); });
    else if (k === 'tidy') withTarget('scheme', 'Tidy', function (t) { return act({ t: 'tidy', target: t }); });
    else act({ t: k });
  }
  $('b-a1').addEventListener('click', function () { heroAct(this.getAttribute('data-k')); });
  $('b-a2').addEventListener('click', function () { heroAct(this.getAttribute('data-k')); });
  $('b-flip').addEventListener('click', function () {
    if (U.busy || U.sel || U.tgt) return;
    var h = $('hero');
    if (!calm()) { h.style.transition = 'transform .18s ease-in'; h.style.transform = 'perspective(700px) rotateY(90deg)'; setTimeout(function () { act({ t: 'flip' }); var h2 = $('hero'); h2.style.transform = 'perspective(700px) rotateY(-90deg)'; requestAnimationFrame(function () { h2.style.transition = 'transform .25s ease-out'; h2.style.transform = ''; }); }, 180); }
    else act({ t: 'flip' });
  });
  $('b-undo').addEventListener('click', function () { if (!U.busy && !U.sel) act({ t: 'undo' }); });
  $('b-end').addEventListener('click', function () { if (!U.busy && !U.sel && !U.tgt) act({ t: 'end' }); });
  $('b-menu').addEventListener('click', function () {
    var inGame = U.view === 'game' && S && !S.over;
    sheet('Pip Defenders', '', [
      { t: 'New game', go: function () { show('home'); } },
      { t: 'Card Library', go: function () { backTo = U.view === 'game' ? 'game' : 'home'; show('lib'); renderLib(); } },
      { t: 'How to play', go: function () { backTo = U.view === 'game' ? 'game' : 'home'; show('how'); } },
      inGame ? { t: 'Give up', go: function () { if (confirm('Give up this game? It counts as a loss.')) { S.over = { win: false, why: 'You gave up.', round: S.round }; S.phase = 'over'; finish(); } } } : null,
      { t: 'Close' }].filter(Boolean));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if ($('ov').hidden === false) { e.preventDefault(); closeOv(); return; } if (!$('sheet').hidden && !sheetKeep) { e.preventDefault(); closeSheet(); return; } if (U.sel || U.tgt) cancelSel(); return; }   // v1.169.1 preventDefault: the Back's Esc (js/app.js) waits its turn
    if (U.view !== 'game' || !S || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || !$('ov').hidden || !$('sheet').hidden) return;
    var k = e.key.toLowerCase(), hs = S.id.side === 'hero';
    if (k === 's' && hs) heroAct('swing'); else if (k === 't' && hs) heroAct('tidy'); else if (k === 'r' && !hs) heroAct('rest');
    else if (k === 'f') $('b-flip').click(); else if (k === 'u') $('b-undo').click(); else if (k === 'e') $('b-end').click();
  });

  // ---- the villain phase, one step at a time ---------------------------------------------------
  function playVillain() {
    if (U.busy) return;
    U.busy = true; renderActs();
    (function tick() {
      if (!S || S.over || S.pend || !S.vq.length) { U.busy = false; after2(); return; }
      var before = snap(), n = S.log.length;
      PD.advance(S); store(); render(); fx(before); announce();
      var moved = S.log.length > n;
      setTimeout(tick, moved && !U.fast ? (calm() ? 260 : 620) : 0);
    })();
  }
  function after2() { if (!S) return; render(); if (S.over) finish(); else if (S.pend) askPend(); else if (S.phase === 'player') { banner('Round ' + S.round, true); } }
  function resume() { if (S.over) finish(); else if (S.phase === 'villain' && !S.pend) playVillain(); else if (S.pend) askPend(); else if (S.peek) askPeek(); }
  function askPend() {
    var p = S.pend; if (!p) return;
    if (p.k === 'block') {
      var opts = PD.blockers(S).map(function (w) {
        if (w === 'id') { var left = Math.max(0, p.dmg - PD.blockOf(S)); return { t: H[S.hero].hero.nm + ' (take ' + left + ')', go: function () { act({ t: 'block', who: 'id' }); } }; }
        var a = PD.find(S, +w.slice(2)); return { t: P[a.c].nm + ' (' + a.hp + ' HP)', go: function () { act({ t: 'block', who: w }); } };
      });
      opts.push({ t: 'Take ' + p.dmg, go: function () { act({ t: 'block', who: null }); } });
      sheet(p.who + ' swings ' + p.dmg + '.', 'Block with your hero (it is used next turn) or a ready ally, or take it.', opts, true);
    } else if (p.k === 'chore') {
      var e = E[p.c];
      sheet('Chore: ' + e.nm, e.txt + ' Paying removes it for good.', [
        { t: 'Pay 2', go: function () { U.sel = { k: 'chore' }; U.pay = []; render(); say('Tap cards worth 2 to pay for ' + e.nm + '.'); } },
        { t: 'Take it', go: function () { act({ t: 'chore' }); } },
        { t: 'Card', go: function () { closeup(p.c, 'e', '', askPend); } }], true);
    }
  }
  function askPeek() {
    var e = E[S.peek];
    sheet('Doodle: ' + e.nm, 'The top encounter card. ' + e.txt, [
      { t: 'Put at the bottom', go: function () { act({ t: 'doodle', bottom: true }); } },
      { t: 'Keep on top', go: function () { act({ t: 'doodle', bottom: false }); } }], true);
  }
  function finish() {
    render(); store();
    if (!U.recorded && S.over) {
      U.recorded = true;
      var k = S.hero + '-' + S.villain + '-' + S.mode, b = save.best[k] || (save.best[k] = { w: 0, l: 0 });
      if (S.over.win) b.w++; else b.l++;
      save.run = null; write(KEY, save);
      var ex = {}; if (S.over.win) { ex[S.hero] = 1; if (S.mode === 'exp') ex.expert = 1; }
      if (window.Stats) Stats.record('pipdefenders', { result: S.over.win ? 'win' : 'loss', level: S.mode, extra: ex });
      if (S.over.win && window.FX && FX.confetti) FX.confetti(40);
    }
    var w = S.over.win;
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + (w ? 'You win!' : 'Not this time') + '</h2><span class="face" data-art="' + (w ? H[S.hero].hero.art : PD.stageDef(S).art) + '" style="display:block;width:96px;height:76px;margin:0 auto 6px"></span>' +
      '<p>' + esc(S.over.why) + ' Round ' + S.over.round + '.</p><div class="row2"><button class="gb go" type="button" id="ov-again">Play again</button><button class="gb" type="button" id="ov-home">Home</button><button class="gb" type="button" id="ov-board">See board</button></div>';
    openOv();
    $('ov-again').onclick = function () { closeOv(); newGame(); };
    $('ov-home').onclick = function () { closeOv(); S = null; show('home'); };
    $('ov-board').onclick = closeOv;
  }

  // ---- sheets, close-ups, overlays ------------------------------------------------------------
  var sheetKeep = false;
  function sheet(title, text, opts, keep) {
    var sh = $('sheet'); sheetKeep = !!keep;
    sh.innerHTML = '<h2 id="sheet-h">' + esc(title) + '</h2>' + (text ? '<p>' + esc(text) + '</p>' : '') + '<div class="row">' + opts.map(function (o, i) { return '<button class="gb' + (i === 0 ? ' go' : '') + '" type="button" data-o="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>';
    sh.hidden = false;
    sh.querySelectorAll('[data-o]').forEach(function (b) { b.addEventListener('click', function () { var o = opts[+b.getAttribute('data-o')]; sh.hidden = true; if (o.go) o.go(); }); });
    var f = sh.querySelector('[data-o]'); if (f) f.focus();
  }
  function closeSheet() { if (!sheetKeep) $('sheet').hidden = true; }
  function openOv() { $('ov').hidden = false; PipArt.fill($('ov')); var b = $('ov-panel').querySelector('button'); if (b) b.focus(); }
  var ovThen = null;
  function closeOv() { $('ov').hidden = true; var t = ovThen; ovThen = null; if (t) t(); }
  $('ov').addEventListener('click', function (e) { if (e.target === $('ov') || e.target.closest('[data-close]')) closeOv(); });
  function cardHtml(id, kind, n) {
    if (kind === 'p') {
      var c = P[id], hero = c.asp === 'own' ? Object.keys(H).filter(function (k) { return H[k].deck.indexOf(id) >= 0; }).map(function (k) { return H[k].nm; })[0] : C.ASPECTS[c.asp];
      return '<div class="big ' + aspCls(c) + '"><span class="kind">' + TYPE[c.ty] + '</span>' + (c.ty === 'resource' ? '' : '<span class="cost">' + c.cost + '</span>') +
        '<h3>' + esc(c.nm) + '</h3><div class="who">' + esc(hero) + (c.side ? ' · ' + (c.side === 'hero' ? 'Hero side' : 'Alter-ego side') : '') + '</div><div class="bigpic" data-art="' + c.art + '"></div>' +
        '<div class="txt">' + (c.ty === 'ally' ? '<div class="stats" style="margin:0 0 4px">' + allyStats(c) + '<span class="st">HP ' + c.hp + '</span></div>' : '') + esc(c.txt) + (c.need ? ' <b>Needs a ' + ICON[c.need] + ' (or Star) in the payment.</b>' : '') + '</div>' +
        '<div class="foot"><span>' + ics(c.res) + '</span><span>' + (n ? n + ' in deck' : 'Pays ' + resWords(c.res)) + '</span></div></div>';
    }
    var e = E[id];
    return '<div class="big ' + (e.ty === 'chore' ? 'cho' : 'enc') + '"><span class="kind">' + TYPE[e.ty] + '</span><h3>' + esc(e.nm) + '</h3><div class="who">Encounter' + (e.rival ? ' · Rival' : '') + '</div>' +
      '<div class="bigpic" data-art="' + e.art + '"></div><div class="txt">' + (e.ty === 'minion' ? '<div class="stats" style="margin:0 0 4px"><span class="st">HP ' + e.hp + '</span><span class="st">Swing ' + e.atk + '</span><span class="st">Mess ' + e.sch + '</span></div>' : '') +
      (e.ty === 'side' ? '<div class="stats" style="margin:0 0 4px"><span class="st">Mess ' + e.mess + '</span></div>' : '') + esc(e.txt) + '</div><div class="foot"><span>Boost +' + (e.boost || 0) + '</span><span>' + (n ? n + ' in the set' : '') + '</span></div></div>';
  }
  function closeup(id, kind, note, then) { closeupHtml(cardHtml(id, kind) + (note ? '<p>' + esc(note) + '</p>' : ''), then); }
  function closeupHtml(html, then) { ovThen = then || null; $('ov-panel').innerHTML = '<h2 id="ov-h" class="sr-only">Card</h2>' + html + '<button class="gb" type="button" data-close>Close</button>'; openOv(); }
  function stageCard() {
    var vl = V[S.villain];
    closeupHtml(S.vil.stages.map(function (x, i) {
      var st = vl.stages[x];
      return '<div class="big t-vil" style="' + (i !== S.vil.at ? 'opacity:.7' : '') + '"><span class="kind">Villain · stage ' + ['I', 'II', 'III'][x] + '</span><h3>' + st.nm + '</h3><div class="who">' + vl.where + '</div><div class="bigpic" data-art="' + st.art + '"></div>' +
        '<div class="txt"><div class="stats" style="margin:0 0 4px"><span class="st">HP ' + st.hp + '</span><span class="st">Swing ' + st.atk + '</span><span class="st">Mess ' + st.sch + '</span></div>' + esc(st.txt || 'Beat this stage to reach the next.') + '</div></div>';
    }).join('') + S.vil.att.map(function (a) { return cardHtml(a.c, 'e'); }).join(''));
  }
  function schemeCard() {
    var m = V[S.villain].main;
    return '<div class="big enc"><span class="kind">Main scheme</span><h3>' + m.nm + '</h3><div class="who">' + V[S.villain].nm + '</div><div class="bigpic" data-art="' + m.art + '"></div><div class="txt">Starts with ' + m.start +
      ' mess. Gets +' + m.accel + ' each round, more with some side schemes. If it reaches ' + m.max + ', you lose.</div></div>';
  }
  function heroCard() {
    var h = H[S.hero];
    return ['hero', 'ae'].map(function (s) {
      var d = h[s];
      return '<div class="big a-' + (s === 'hero' ? 'guard' : 'fair') + '"><span class="kind">' + (s === 'hero' ? 'Hero side' : 'Alter-ego side') + '</span><h3>' + d.nm + '</h3><div class="who">' + h.nm + ' · HP ' + h.hp + '</div><div class="bigpic" data-art="' + d.art + '"></div>' +
        '<div class="txt"><div class="stats" style="margin:0 0 4px">' + (s === 'hero' ? '<span class="st">Tidy ' + d.tidy + '</span><span class="st">Swing ' + d.swing + '</span><span class="st">Block ' + d.block + '</span>' : '<span class="st">Rest ' + d.rest + '</span>') + '<span class="st">Hand ' + d.hand + '</span></div>' + esc(d.ptxt) + '</div></div>';
    }).join('');
  }

  // ---- library --------------------------------------------------------------------------------
  var LIB = [];
  Object.keys(H).forEach(function (k) { LIB.push({ id: 'h-' + k, nm: H[k].nm, cards: count(H[k].deck), note: H[k].nm + '\u2019s preset deck (' + H[k].deck.length + ' cards). Rival: ' + E[H[k].rival.minion].nm + '. Chore: ' + E[H[k].chore].nm + '.', extra: [H[k].rival.minion, H[k].rival.side, H[k].rival.treach[0], H[k].chore] }); });
  Object.keys(V).forEach(function (k) { LIB.push({ id: 'v-' + k, nm: V[k].nm, enc: count(V[k].set), vil: k, note: V[k].nm + ': 3 stages, the main scheme, and the ' + V[k].set.length + ' cards of the set.' }); });
  LIB.push({ id: 'house', nm: 'House set', enc: count(C.HOUSE), note: 'In every game: ' + C.HOUSE.length + ' cards.' });
  LIB.push({ id: 'expert', nm: 'Expert', enc: count(C.EXPERT), note: 'Added in Expert: ' + C.EXPERT.length + ' hard cards.' });
  function count(list) { var o = {}; list.forEach(function (c) { o[c] = (o[c] || 0) + 1; }); return o; }
  var libAt = 0;
  function renderLib() {
    $('lib-tabs').innerHTML = LIB.map(function (t, i) { return '<button class="gb" type="button" role="tab" aria-selected="' + (i === libAt) + '" data-tab="' + i + '">' + esc(t.nm) + '</button>'; }).join('');
    var t = LIB[libAt], h = '';
    $('lib-note').textContent = t.note;
    if (t.vil) h += V[t.vil].stages.map(function (st, i) { return '<button class="tile t-vil" type="button" data-stage="' + t.vil + ':' + i + '" aria-label="' + esc(st.nm + ', villain stage') + '"><span class="nm">' + st.nm + '</span><span class="ty">Stage ' + ['I', 'II', 'III'][i] + '</span>' + pic(st.art, 'mini') + '</button>'; }).join('') +
      '<button class="tile t-enc" type="button" data-mainof="' + t.vil + '" aria-label="' + esc(V[t.vil].main.nm + ', main scheme') + '"><span class="nm">' + V[t.vil].main.nm + '</span><span class="ty">Main scheme</span>' + pic(V[t.vil].main.art, 'mini') + '</button>';
    if (t.cards) h += Object.keys(t.cards).map(function (id) { var c = P[id]; return '<button class="tile ' + aspCls(c) + '" type="button" data-lp="' + id + '" aria-label="' + esc(c.nm + ', ' + TYPE[c.ty] + ', ' + t.cards[id] + ' in deck') + '">' + (c.ty === 'resource' ? '' : '<span class="cost">' + c.cost + '</span>') + '<span class="nm">' + esc(c.nm) + '</span><span class="ty">' + TYPE[c.ty] + '</span>' + pic(c.art, 'mini' + (big(c) ? '' : ' sm')) + '<span class="ics">' + ics(c.res) + '</span><span class="n">\u00d7' + t.cards[id] + '</span></button>'; }).join('');
    var enc = t.enc || (t.extra ? count(t.extra) : null);
    if (enc) h += Object.keys(enc).map(function (id) { var e = E[id]; return '<button class="tile ' + (e.ty === 'chore' ? 't-cho' : 't-enc') + '" type="button" data-le="' + id + '" aria-label="' + esc(e.nm + ', ' + TYPE[e.ty]) + '"><span class="nm">' + esc(e.nm) + '</span><span class="ty">' + TYPE[e.ty] + '</span>' + pic(e.art, 'mini') + '<span class="n">\u00d7' + enc[id] + '</span></button>'; }).join('');
    $('tiles').innerHTML = h; PipArt.fill($('v-lib'));
  }
  $('lib-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-tab]'); if (b) { libAt = +b.getAttribute('data-tab'); renderLib(); } });
  $('tiles').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-lp')) closeup(b.getAttribute('data-lp'), 'p');
    if (b.hasAttribute('data-le')) closeup(b.getAttribute('data-le'), 'e');
    if (b.hasAttribute('data-mainof')) { var keep = S; S = { villain: b.getAttribute('data-mainof') }; closeupHtml(schemeCard()); S = keep; }
    if (b.hasAttribute('data-stage')) {
      var p = b.getAttribute('data-stage').split(':'), st = V[p[0]].stages[+p[1]];
      closeupHtml('<div class="big t-vil"><span class="kind">Villain · stage ' + ['I', 'II', 'III'][+p[1]] + '</span><h3>' + st.nm + '</h3><div class="who">' + V[p[0]].where + '</div><div class="bigpic" data-art="' + st.art + '"></div><div class="txt"><div class="stats" style="margin:0 0 4px"><span class="st">HP ' + st.hp + '</span><span class="st">Swing ' + st.atk + '</span><span class="st">Mess ' + st.sch + '</span></div>' + esc(st.txt || (+p[1] === 0 ? 'Standard only.' : '')) + '</div></div>');
    }
  });

  // ---- effects: compare before and after, then draw on one canvas --------------------------------
  function snap() {
    if (!S) return null;
    var o = { vhp: S.vil.hp, vat: S.vil.at, hp: S.id.hp, mess: S.main.mess, m: {}, a: {}, s: {}, minions: S.minions.length, sides: S.sides.length };
    S.minions.forEach(function (m) { o.m[m.u] = m.hp; }); PD.allies(S).forEach(function (a) { o.a[a.u] = a.hp; }); S.sides.forEach(function (s) { o.s[s.u] = s.mess; });
    return o;
  }
  function centre(el) { if (!el) return null; var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  function fx(b) {
    if (!b || !S || U.view !== 'game') return;
    var vc = centre($('vil')), hc = centre($('hero')), dc = centre($('dial'));
    if (S.vil.at !== b.vat) { add('shards', vc, 1); banner(PD.stageDef(S).nm); }
    else if (S.vil.hp < b.vhp) { add('hit', vc, .6, '\u2212' + (b.vhp - S.vil.hp)); bump('vil'); }
    if (S.id.hp < b.hp) { add('hit', hc, .6, '\u2212' + (b.hp - S.id.hp), '#c62f35'); bump('hero'); }
    if (S.id.hp > b.hp) add('heal', hc, 1, '+' + (S.id.hp - b.hp));
    if (S.main.mess > b.mess && dc) add('specks', { x: vc.x, y: vc.y, x1: dc.x, y1: dc.y }, .9);
    if (S.main.mess < b.mess && dc) add('puff', dc, .5);
    S.minions.forEach(function (m) { var el = document.querySelector('[data-t="m:' + m.u + '"]'); if (b.m[m.u] == null) add('puff', centre(el), .5); else if (m.hp < b.m[m.u]) add('hit', centre(el), .55, '\u2212' + (b.m[m.u] - m.hp)); });
    PD.allies(S).forEach(function (a) { var el = document.querySelector('[data-t="a:' + a.u + '"]'); if (b.a[a.u] != null && a.hp < b.a[a.u]) add('hit', centre(el), .55, '\u2212' + (b.a[a.u] - a.hp), '#c62f35'); });
    if (S.minions.length < b.minions && !Object.keys(b.m).every(function (u) { return S.minions.some(function (m) { return m.u === +u; }); })) add('puff', vc, .5);
  }
  function bump(id) { var el = $(id); if (!el || calm()) return; el.classList.remove('hurt'); void el.offsetWidth; el.classList.add('hurt'); }
  function banner(text, cool) {
    var b = document.createElement('div'); b.className = 'banner' + (cool ? ' cool' : ''); b.textContent = text; b.setAttribute('aria-hidden', 'true');
    $('main').appendChild(b); setTimeout(function () { b.remove(); }, calm() ? 900 : 1700);
  }
  var cv = $('pd-fx'), g = cv.getContext('2d'), list = [], raf = 0, last = 0, dpr = 1;
  function add(type, at, life, text, col) {
    if (!at || calm()) return;
    list.push({ type: type, x: at.x, y: at.y, x1: at.x1, y1: at.y1, t0: performance.now(), life: life * 1000, text: text, col: col });
    if (list.length > 40) list.shift();
    if (!raf) { size(); raf = requestAnimationFrame(frame); }
  }
  function size() { dpr = Math.min(2, window.devicePixelRatio || 1); cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr); cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px'; }
  function eo(p) { return 1 - (1 - p) * (1 - p); }
  function rn(i) { var x = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return x - Math.floor(x); }
  function frame(now) {
    raf = 0; last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight);
    list = list.filter(function (f) { return now - f.t0 < f.life; });
    list.forEach(function (f) { var p = Math.min(1, (now - f.t0) / f.life); g.save(); DRAW[f.type](f, p); g.restore(); });
    if (list.length) raf = requestAnimationFrame(frame); else g.clearRect(0, 0, innerWidth, innerHeight);
  }
  function text(f, p, col, y0) {
    if (!f.text) return;
    g.globalAlpha = Math.min(1, 2 * (1 - p)); g.font = '800 18px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 4; g.strokeStyle = '#fff';
    var y = f.y - (y0 || 16) - 22 * eo(p); g.strokeText(f.text, f.x, y); g.fillStyle = col; g.fillText(f.text, f.x, y);
  }
  var DRAW = {
    hit: function (f, p) {
      var r = 8 + 22 * eo(p), a = 1 - p, gr = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 1.3);
      gr.addColorStop(0, 'rgba(255,214,107,' + (.7 * a) + ')'); gr.addColorStop(1, 'rgba(255,138,138,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(f.x, f.y, r * 1.3, 0, 7); g.fill();
      g.strokeStyle = f.col || '#e5484d'; g.globalAlpha = a; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath();
      for (var i = 0; i < 6; i++) { var an = i * 1.047 + .3; g.moveTo(f.x + Math.cos(an) * r * .45, f.y + Math.sin(an) * r * .45); g.lineTo(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r); }
      g.stroke(); text(f, p, f.col || '#e5484d');
    },
    heal: function (f, p) {
      for (var i = 0; i < 9; i++) {
        var q = Math.min(1, Math.max(0, p * 1.4 - i * .05)), x = f.x + (rn(i) - .5) * 70, y = f.y + 10 - q * 46 - rn(i + 9) * 10, s = 4 + 3 * rn(i + 3);
        g.globalAlpha = Math.sin(q * Math.PI); g.fillStyle = i % 2 ? '#0f9b8e' : '#5fd4c4'; g.fillRect(x - s, y - 1.5, s * 2, 3); g.fillRect(x - 1.5, y - s, 3, s * 2);
      }
      text(f, p, '#0f9b8e', 0);
    },
    specks: function (f, p) {
      for (var i = 0; i < 7; i++) {
        var q = Math.min(1, Math.max(0, (p - i * .05) / .7)); if (q <= 0 || q >= 1) continue;
        var e = eo(q), x = f.x + (f.x1 - f.x) * e, y = f.y + (f.y1 - f.y) * e - Math.sin(e * Math.PI) * (24 + 10 * rn(i));
        g.globalAlpha = 1 - q * .3; g.fillStyle = '#9a93a8'; g.beginPath(); g.arc(x, y, 3.5 + rn(i + 2) * 2, 0, 7); g.fill();
      }
    },
    shards: function (f, p) {
      for (var i = 0; i < 14; i++) {
        var an = i / 14 * 6.283 + rn(i), sp = 50 + 60 * rn(i + 4), x = f.x + Math.cos(an) * sp * eo(p), y = f.y + Math.sin(an) * sp * eo(p) + 60 * p * p, s = 5 + 6 * rn(i + 8);
        g.globalAlpha = 1 - p; g.fillStyle = ['#ffffff', '#ffd36b', '#c3d0ff', '#ff9a9a'][i % 4];
        g.save(); g.translate(x, y); g.rotate(an + p * 6); g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .7, s * .6); g.lineTo(-s * .6, s * .4); g.closePath(); g.fill(); g.restore();
      }
    },
    puff: function (f, p) { for (var i = 0; i < 7; i++) { var an = i / 7 * 6.283, r = 30 * eo(p); g.globalAlpha = .5 * (1 - p); g.fillStyle = '#c3d0ff'; g.beginPath(); g.arc(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r * .6, 6 * (1 - p * .5), 0, 7); g.fill(); } }
  };
  addEventListener('resize', function () { if (raf) size(); });

  // ---- start ----------------------------------------------------------------------------------
  load();
  // Test hooks (e2e): read the state, and set one up.
  window.PDUI = { state: function () { return S; }, fast: function (on) { U.fast = !!on; FAST = !!on; }, view: function () { return U.view; }, busy: function () { return U.busy; },
    setup: function (st) { S = st; U = { sel: null, pay: [], tgt: null, busy: false, logN: st.log.length, recorded: false, fast: FAST }; store(); show('game'); resume(); } };
  show('home');
  if (/[?&]continue\b/.test(location.search) && save.run) $('b-cont').click();
})();
