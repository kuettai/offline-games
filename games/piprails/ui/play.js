// Pip Rails UI, part 5: the map screen (Player, Flip + play, Solo): card taps or flips, rings, Normal / Quick Click,
// keys, Undo and Skip.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$, MAP = R.MAP;
  var pv = null, kb = -1;   // the previewed move (Normal Click) and the key-picked target index
  var pk = null;   // pick from (v1.336.0): { to, moves } while the player picks the stop a stretch connects from

  function flips() { return U.G.role !== 'player'; }   // this phone flips the cards (Solo, Flip + play)
  function color() { var S = U.G.sheet; return A.LINE[S.order[Math.min(3, S.round)]]; }
  function targets() {
    var S = U.G.sheet, seen = {}, out = [];
    R.moves(S).forEach(function (m) { if (!seen[m.to]) { seen[m.to] = 1; out.push(m); } });
    return out;
  }
  // The cards-left tray (this phone flips): the 11 cards, the flipped ones faded and ticked, over the map (it never moves it).
  U.trayOpen = false;
  function trayHTML(lf) {
    function row(kind) {
      return '<div class="drow">' + lf.cards.filter(function (c) { return c.kind === kind; }).map(function (c) {
        var n = (kind === 'express' ? 'Express ' : 'Local ') + R.cardName(c.id) + (c.flipped ? ', flipped' : ', to come');
        return '<span class="tcard' + (c.flipped ? ' out' : '') + '" role="img" aria-label="' + n + '" data-tcard="' + c.id + '">' + A.cardSvg(R.card(c.id)) + (c.flipped ? '<i aria-hidden="true">&#10003;</i>' : '') + '</span>';
      }).join('') + '</div>';
    }
    var kinds = lf.kinds || null, D = R.DATA;
    if (!kinds) { kinds = {}; lf.cards.forEach(function (c) { var t = R.card(c.id).t, k = kinds[t] || (kinds[t] = { left: 0 }); if (!c.flipped) k.left++; }); }
    var counts = R.SHAPES.concat(['any', 'branch']).map(function (t) {
      var nm = t === 'any' ? D.wildName : t === 'branch' ? D.switchName : D.shapeNames[t];
      return '<span class="kc' + (kinds[t].left ? '' : ' out') + '">' + U.esc(nm) + ' <b>' + kinds[t].left + '</b></span>';
    }).join('');
    return '<p class="tcap"><b>' + lf.left + '</b> of 11 to come &middot; Express <b>' + lf.express + '</b>/5 &middot; the 5th ends it</p><p class="kcs">' + counts + '</p>' + row('local') + row('express');
  }
  U.toggleTray = function (open) { U.trayOpen = open == null ? !U.trayOpen : !!open; U.renderPlay(); };
  U.cancelPreview = function () { if (pv || pk) { pv = null; pk = null; kb = -1; if (U.view === 'v-play') U.renderPlay(); } };
  U.fromPick = function () { return pk; };

  U.renderPlay = function () {
    var G = U.G, S = G.sheet, H = G.host;
    if (S.phase === 'over') { U.showEnd(); return; }
    var ex = R.expressSpent(S), col = S.order[S.round];
    $('p-status').innerHTML = (window.OGPipSeat ? OGPipSeat.html('sm') : '') + 'Round <b>' + (S.round + 1) + '</b>/4 &middot; <span class="lc"><i style="background:' + A.LINE[col] + '"></i>' + U.cap(col) + ' line</span>';
    $('p-roofs').innerHTML = U.roofs(ex);
    // cards: tiles to tap (Player) or the flipped card + Flip (this phone flips)
    $('v-play').classList.toggle('player', !flips());
    $('p-deck').hidden = flips();
    $('p-strip').hidden = !flips();
    if (!flips()) {
      var plf = R.sheetLeft(S);
      $('p-deck').innerHTML = U.deckHTML(S.spent, S.card ? [S.card] : [], plf);
      $('p-deck').setAttribute('aria-description', R.SHAPES.concat(['any', 'branch']).map(function (t) {
        return (t === 'any' ? R.DATA.wildName : t === 'branch' ? R.DATA.switchName : R.DATA.shapeNames[t]) + ' ' + plf.kinds[t].left + ' left';
      }).join(', '));
      $('p-tray').hidden = !U.trayOpen;
      if (U.trayOpen) $('p-tray').innerHTML = trayHTML(plf);
    }
    else {
      var fl = R.hostFlipped(H), last = fl[fl.length - 1];
      $('p-cardbtn').innerHTML = last ? A.cardSvg(R.card(last), 'cardart') : '<span class="nocard">?</span>';
      $('p-cardbtn').disabled = !last;
      $('p-cardinfo').innerHTML = last ? '<b>' + R.cardName(last) + '</b> ' + (R.card(last).kind === 'express' ? 'Express' : 'Local') + (S.branch || (fl.length > 1 && R.card(fl[fl.length - 2]).t === 'branch') ? '<br><small>after a ' + U.esc(R.DATA.switchName) + '</small>' : '') : 'Round ' + (S.round + 1) + ': tap Flip';
      $('p-flip').disabled = !!S.card || S.phase !== 'play' || R.hostRoundOver(H);
      var lf = R.hostLeft(H);
      $('p-left').innerHTML = '<b>' + lf.left + '</b> left &middot; Express <b>' + lf.express + '</b> / ' + lf.expressEnd + ' <span aria-hidden="true">' + (U.trayOpen ? '&#9652;' : '&#9662;') + '</span>';
      $('p-left').setAttribute('aria-label', lf.left + ' cards left this round. Express ' + lf.express + ' of ' + lf.expressEnd + '. ' + (U.trayOpen ? 'Hide' : 'Show') + ' the cards');
      $('p-left').setAttribute('aria-expanded', U.trayOpen ? 'true' : 'false');
      $('p-tray').hidden = !U.trayOpen;
      if (U.trayOpen) $('p-tray').innerHTML = trayHTML(lf);
    }
    // the card history row (v1.222.0) and the Simpang banner
    $('p-hist').innerHTML = U.histRowHTML(S);
    $('p-hist').setAttribute('aria-label', U.histRowLabel(S));
    var fork = S.branch && S.phase === 'play';
    $('p-fork').hidden = !fork;
    $('p-fork').innerHTML = fork ? U.forkHTML(S.card ? 'play' : flips() ? 'flip' : 'wait') : '';
    $('p-map').innerHTML = U.mapStateHTML(S, false);
    $('p-map').hidden = !$('p-map').innerHTML;
    $('mapbox').classList.toggle('tall', R.DATA.H > R.DATA.W);
    var ms = R.moves(S);
    if (pv && !ms.some(function (m) { return m.link === pv.link; })) pv = null;
    if (pk) { pk.moves = R.fromChoices(S, pk.to); if (pk.moves.length < 2) pk = null; }   // Undo, Skip or a new card end it
    var hl = U.playHl ? R.highlight(S, { k: U.playHl }) : null;
    U.drawMap($('map'), S, { moves: pk ? pk.moves : ms, preview: pv, color: color(), hl: hl, forks: hl || pk ? [] : U.forkStops(S, ms), from: pk ? pk.moves : null });
    $('v-play').classList.toggle('picking', !!pk);   // the bar stands in for Undo / Skip (css/map.css)
    U.paintFrom(pk);
    // hint
    var hint;
    if (S.phase === 'roundEnd') hint = 'Round over.';
    else if (pk) hint = 'From which stop? Tap ' + pk.moves.map(function (m, i) { return i + 1; }).join(pk.moves.length > 2 ? ', ' : ' or ') + '.';
    else if (pv) hint = 'Preview: ' + R.stopName(pv.to) + (pv.ok ? ', from ' + R.stopName(pv.from) : '') + (MAP.links[pv.link].flys.length ? ', over a flyover' : '') + '. Tap it again or Confirm.';
    else if (S.branch && !S.card) hint = R.DATA.switchName + (flips() ? '! Flip for the next card.' : '! Now tap the next card the host flips.');
    else if (!S.card) hint = flips() ? 'Tap Flip for the next card.' : 'Tap the card the host flipped.';
    else if (S.step === 1) hint = R.DATA.wildName + ': one more stretch from ' + R.stopName(S.mid) + ', to any stop. Or Skip.';
    else if (!ms.length) hint = R.cardName(S.card) + ': no stop fits. Tap Skip.';
    else hint = R.cardName(S.card) + (S.branch ? ' (' + R.DATA.switchName + ': from any stop of the line)' : '') + ': tap a ringed stop, or Skip.';
    $('p-hint').textContent = hint;
    $('p-undo').disabled = !R.canUndo(S) || S.phase !== 'play';
    $('p-skip').disabled = !S.card || S.phase !== 'play';
    $('p-ok').hidden = !pv;
    // screen readers: a button per reachable stop
    $('p-targets').innerHTML = targets().map(function (m) { return '<button type="button" data-to="' + m.to + '" data-link="' + m.link + '">' + U.esc(R.stopName(m.to)) + '</button>'; }).join('');
    $('p-lines').innerHTML = U.lineScoresHTML(S);
    $('p-bonus').innerHTML = U.bonusHTML(S, U.playHl);
    $('p-cap').textContent = hl ? hl.say : '';
    $('p-goals').innerHTML = G.goals.length ? 'Goals: ' + G.goals.map(function (id) { var g = R.goal(id); return '<span title="' + U.esc(g.text) + '">' + g.name + '</span>'; }).join(' &middot; ') : '';
    U.save();
    U.zoomApply();
    if (S.phase === 'roundEnd' && !U.isOpen('sheet')) U.openSheet();
  };
  // A tall map (8 x 12) held upright: as big as the screen allows with every control still on it.
  U.fitMap = function () {
    var box = $('mapbox');
    if (!box.classList.contains('tall') || innerWidth > innerHeight || U.view !== 'v-play') { box.style.maxWidth = ''; return; }
    box.style.maxWidth = '200px';
    var v = $('v-play'), rest = v.offsetTop + v.offsetHeight - box.offsetHeight, ar = R.DATA.H + 0.4, w = (innerHeight - rest - 14) * (R.DATA.W + 0.4) / ar;
    box.style.maxWidth = Math.max(140, Math.min(box.parentNode.clientWidth, Math.floor(w))) + 'px';
  };
  if (typeof window !== 'undefined') window.addEventListener('resize', function () { if (U.G && U.G.sheet && U.view === 'v-play') U.zoomApply(); });

  // Place a move: Quick Click places it; Normal Click previews it first (the same stop again, Confirm or Enter places it).
  U.tapMove = function (m, chosen) {
    U.playHl = null;
    if (!m) { U.cancelPreview(); return; }
    var two = R.needsFrom(U.G.sheet, m.to);
    if (pv && pv.to === m.to && !chosen && (pv.ok || !two)) { place(pv); return; }   // the previewed stop again: place the stretch previewed
    // 2 or more stops of the line reach it: the player picks the one it connects from (ui/from.js paints the pick)
    if (!chosen && two) {
      pv = null; kb = -1; pk = { to: m.to, moves: R.fromChoices(U.G.sheet, m.to) };
      U.renderPlay();
      U.say(R.stopName(m.to) + ': connect from which stop? ' + pk.moves.map(function (x, i) { return (i + 1) + ', ' + R.stopName(x.from); }).join('; '));
      return;
    }
    pk = null;
    if (chosen) m = { link: m.link, from: m.from, to: m.to, ok: 1 };   // a picked source: no second ask
    if (U.set.click === 'normal' && !(pv && pv.to === m.to && pv.link === m.link)) {
      pv = m; U.renderPlay();
      U.say('Preview: ' + R.stopName(m.to) + ', tap again to place');
      return;
    }
    place(m);
  };
  // pick from: the move from stop `from` (a chip, a mark on the map or a key); Normal previews it, Quick places it
  U.chooseFrom = function (from) {
    if (!pk) return;
    var m = pk.moves.filter(function (x) { return x.from === from; })[0];
    if (m) U.tapMove(m, true);
  };
  function place(m) {
    var S = U.G.sheet;
    pv = null; kb = -1; pk = null;
    if (!R.draw(S, m.link)) return;
    U.renderPlay();
    U.animateLast($('map'), m.link);
    U.say('Placed: ' + R.stopName(m.to));
  }
  U.confirm = function () { if (pv && !pv.ok && R.needsFrom(U.G.sheet, pv.to)) U.tapMove(pv); else if (pv) place(pv); };

  U.pickCard = function (id) {
    var S = U.G.sheet;
    if (!R.canPick(S, id)) { if (S.card) U.toast('Draw or Skip first.'); else if (S.spent.indexOf(id) >= 0) U.toast('That card was used this round.'); return; }
    pv = null; pk = null; U.playHl = null;
    R.pick(S, id);
    U.renderPlay();
  };
  U.flipHere = function () {
    var G = U.G, S = G.sheet, H = G.host;
    if (S.card || S.phase !== 'play') return;
    U.playHl = null; pk = null;
    var got = R.hostFlip(H);
    got.forEach(function (id) { R.pick(S, id); });
    U.renderPlay();
    var art = $('p-cardbtn').querySelector('.cardart');
    if (art && window.FX) FX.flip(art);
    U.say(got.map(R.cardName).join(', then '));
  };
  U.undoBtn = function () {
    var G = U.G, S = G.sheet;
    pv = null; pk = null; U.playHl = null;
    if (!R.undo(S)) return;
    if (flips()) G.host.n = Math.min(G.host.n, S.spent.length);   // undoing a card un-flips it
    U.renderPlay();
  };
  U.skipBtn = function () { pv = null; pk = null; U.playHl = null; if (R.skip(U.G.sheet)) U.renderPlay(); };

  // Vale, random stairs: a player taps the set the host shows (one tap mirrors it).
  U.pickStairs = function (set) {
    var S = U.G.sheet;
    if (!R.setStairs(S, set)) return;
    pv = null; U.renderPlay();
    U.say(R.STAIR_NAMES[set] + ' stairs open');
  };
  // map taps and keys
  U.wirePlay = function () {
    $('p-map').addEventListener('click', function (e) { var b = e.target.closest('[data-set]'); if (b) U.pickStairs(b.getAttribute('data-set')); });
    $('p-deck').addEventListener('click', function (e) { if (e.target.closest('[data-left]')) U.toggleTray(); });
    $('p-bonus').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-hl]');
      if (!b) return;
      var k = b.getAttribute('data-hl');
      U.playHl = U.playHl === k ? null : k;
      pv = null;
      U.renderPlay();
      var nb = $('p-bonus').querySelector('[data-hl="' + k + '"]');
      if (nb) nb.focus();
    });
    $('map').addEventListener('click', function (e) {
      if (U.trayOpen) { U.toggleTray(false); return; }
      var S = U.G && U.G.sheet;
      if (!S || !S.card) return;
      if (pk) {   // a numbered source picks it; the asked stop again keeps the pick; another ringed stop asks anew
        var src = U.stopAt($('map'), e, pk.moves.map(function (x) { return x.from; }));
        if (src != null) { U.chooseFrom(src); return; }
        var t = U.moveAt($('map'), e, R.moves(S));
        if (t && t.to === pk.to) return;
        pk = null;
        if (!t) { U.renderPlay(); U.say('Cancelled'); return; }
        U.tapMove(t); return;
      }
      U.tapMove(U.moveAt($('map'), e, R.moves(S)));
    });
    $('p-targets').addEventListener('click', function (e) {
      var b = e.target.closest('button[data-link]');
      if (!b) return;
      var m = R.moves(U.G.sheet).filter(function (x) { return x.link === +b.getAttribute('data-link'); })[0];
      U.tapMove(m);
    });
    $('mapbox').addEventListener('keydown', function (e) {
      var S = U.G && U.G.sheet;
      if (!S || !S.card || e.target.closest('.zoombtn')) return;
      var ts = pk ? pk.moves : targets();
      if (e.key === 'Escape') { if (pv || pk) { e.preventDefault(); U.cancelPreview(); U.say('Cancelled'); } return; }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (pv && !pv.ok && R.needsFrom(S, pv.to)) { U.tapMove(pv); return; }   // 2 ways: ask first
        if (pv) { place(pv); return; }
        if (pk) { if (kb >= 0 && ts[kb]) U.chooseFrom(ts[kb].from); return; }
        if (kb >= 0 && ts[kb]) U.tapMove(ts[kb]);
        return;
      }
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d || !ts.length) return;
      e.preventDefault();
      kb = (kb + d + ts.length) % ts.length;
      if (pk) { U.paintFrom(pk, kb); U.say((kb + 1) + ', from ' + R.stopName(ts[kb].from) + ', Enter to pick'); return; }
      pv = ts[kb];   // the key-picked stop shows as a preview in both modes; Enter places it
      U.renderPlay();
      U.say(R.needsFrom(S, pv.to) ? R.stopName(pv.to) + ', 2 or more ways: Enter to pick where it connects from' : (U.set.click === 'normal' ? 'Preview: ' : '') + R.stopName(pv.to) + (U.set.click === 'normal' ? ', tap again to place' : ', Enter to place'));
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
