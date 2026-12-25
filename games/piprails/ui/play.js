// Pip Rails UI, part 5: the map screen (Player, Flip + play, Solo): card taps or flips, rings, Normal / Quick Click,
// keys, Undo and Skip.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$, MAP = R.MAP;
  var pv = null, kb = -1;   // the previewed move (Normal Click) and the key-picked target index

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
    return '<p class="tcap"><b>' + lf.left + '</b> of 11 to come &middot; 5th Express ends it</p>' + row('local') + row('express');
  }
  U.toggleTray = function (open) { U.trayOpen = open == null ? !U.trayOpen : !!open; U.renderPlay(); };
  U.cancelPreview = function () { if (pv) { pv = null; if (U.view === 'v-play') U.renderPlay(); } };

  U.renderPlay = function () {
    var G = U.G, S = G.sheet, H = G.host;
    if (S.phase === 'over') { U.showEnd(); return; }
    var ex = R.expressSpent(S), col = S.order[S.round];
    $('p-status').innerHTML = 'Round <b>' + (S.round + 1) + '</b>/4 &middot; <span class="lc"><i style="background:' + A.LINE[col] + '"></i>' + U.cap(col) + ' line</span>';
    $('p-roofs').innerHTML = U.roofs(ex);
    // cards: tiles to tap (Player) or the flipped card + Flip (this phone flips)
    $('p-deck').hidden = flips();
    $('p-strip').hidden = !flips();
    if (!flips()) $('p-deck').innerHTML = U.deckHTML(S.spent, S.card ? [S.card] : []);
    else {
      var fl = R.hostFlipped(H), last = fl[fl.length - 1];
      $('p-cardbtn').innerHTML = last ? A.cardSvg(R.card(last), 'cardart') : '<span class="nocard">?</span>';
      $('p-cardbtn').disabled = !last;
      $('p-cardinfo').innerHTML = last ? '<b>' + R.cardName(last) + '</b> ' + (R.card(last).kind === 'express' ? 'Express' : 'Local') + (S.branch || (fl.length > 1 && R.card(fl[fl.length - 2]).t === 'branch') ? '<br><small>after a Simpang</small>' : '') : 'Round ' + (S.round + 1) + ': tap Flip';
      $('p-flip').disabled = !!S.card || S.phase !== 'play' || R.hostRoundOver(H);
      var lf = R.hostLeft(H);
      $('p-left').innerHTML = '<b>' + lf.left + '</b> left &middot; Express <b>' + lf.express + '</b> / ' + lf.expressEnd + ' <span aria-hidden="true">' + (U.trayOpen ? '&#9652;' : '&#9662;') + '</span>';
      $('p-left').setAttribute('aria-label', lf.left + ' cards left this round. Express ' + lf.express + ' of ' + lf.expressEnd + '. ' + (U.trayOpen ? 'Hide' : 'Show') + ' the cards');
      $('p-left').setAttribute('aria-expanded', U.trayOpen ? 'true' : 'false');
      $('p-tray').hidden = !U.trayOpen;
      if (U.trayOpen) $('p-tray').innerHTML = trayHTML(lf);
    }
    if (!flips()) $('p-tray').hidden = true;
    var ms = R.moves(S);
    if (pv && !ms.some(function (m) { return m.link === pv.link; })) pv = null;
    U.drawMap($('map'), S, { moves: ms, preview: pv, color: color() });
    // hint
    var hint;
    if (S.phase === 'roundEnd') hint = 'Round over.';
    else if (pv) hint = 'Preview: ' + R.stopName(pv.to) + (MAP.links[pv.link].flys.length ? ', over a flyover' : '') + '. Tap it again or Confirm.';
    else if (S.branch && !S.card) hint = flips() ? 'Simpang! Flip for the next card.' : 'Simpang! Now tap the next card the host flips.';
    else if (!S.card) hint = flips() ? 'Tap Flip for the next card.' : 'Tap the card the host flipped.';
    else if (S.step === 1) hint = 'Jalan-Jalan: one more stretch from ' + R.stopName(S.mid) + ', to any stop. Or Skip.';
    else if (!ms.length) hint = R.cardName(S.card) + ': no stop fits. Tap Skip.';
    else hint = R.cardName(S.card) + (S.branch ? ' (Simpang: from any stop of the line)' : '') + ': tap a ringed stop, or Skip.';
    $('p-hint').textContent = hint;
    $('p-undo').disabled = !R.canUndo(S) || S.phase !== 'play';
    $('p-skip').disabled = !S.card || S.phase !== 'play';
    $('p-ok').hidden = !pv;
    // screen readers: a button per reachable stop
    $('p-targets').innerHTML = targets().map(function (m) { return '<button type="button" data-to="' + m.to + '" data-link="' + m.link + '">' + U.esc(R.stopName(m.to)) + '</button>'; }).join('');
    $('p-lines').innerHTML = U.lineScoresHTML(S);
    $('p-goals').innerHTML = G.goals.length ? 'Goals: ' + G.goals.map(function (id) { var g = R.goal(id); return '<span title="' + U.esc(g.text) + '">' + g.name + '</span>'; }).join(' &middot; ') : '';
    U.save();
    if (S.phase === 'roundEnd' && !U.isOpen('sheet')) U.openSheet();
  };

  // Place a move: Quick Click places it; Normal Click previews it first (the same stop again, Confirm or Enter places it).
  U.tapMove = function (m) {
    if (!m) { U.cancelPreview(); return; }
    if (U.set.click === 'normal' && !(pv && pv.to === m.to && pv.link === m.link)) {
      pv = m; U.renderPlay();
      U.say('Preview: ' + R.stopName(m.to) + ', tap again to place');
      return;
    }
    place(m);
  };
  function place(m) {
    var S = U.G.sheet;
    pv = null; kb = -1;
    if (!R.draw(S, m.link)) return;
    U.renderPlay();
    U.animateLast($('map'), m.link);
    U.say('Placed: ' + R.stopName(m.to));
  }
  U.confirm = function () { if (pv) place(pv); };

  U.pickCard = function (id) {
    var S = U.G.sheet;
    if (!R.canPick(S, id)) { if (S.card) U.toast('Draw or Skip first.'); else if (S.spent.indexOf(id) >= 0) U.toast('That card was used this round.'); return; }
    pv = null;
    R.pick(S, id);
    U.renderPlay();
  };
  U.flipHere = function () {
    var G = U.G, S = G.sheet, H = G.host;
    if (S.card || S.phase !== 'play') return;
    var got = R.hostFlip(H);
    got.forEach(function (id) { R.pick(S, id); });
    U.renderPlay();
    var art = $('p-cardbtn').querySelector('.cardart');
    if (art && window.FX) FX.flip(art);
    U.say(got.map(R.cardName).join(', then '));
  };
  U.undoBtn = function () {
    var G = U.G, S = G.sheet;
    pv = null;
    if (!R.undo(S)) return;
    if (flips()) G.host.n = Math.min(G.host.n, S.spent.length);   // undoing a card un-flips it
    U.renderPlay();
  };
  U.skipBtn = function () { pv = null; if (R.skip(U.G.sheet)) U.renderPlay(); };

  // map taps and keys
  U.wirePlay = function () {
    $('map').addEventListener('click', function (e) {
      if (U.trayOpen) { U.toggleTray(false); return; }
      var S = U.G && U.G.sheet;
      if (!S || !S.card) return;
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
      if (!S || !S.card) return;
      var ts = targets();
      if (e.key === 'Escape') { if (pv) { e.preventDefault(); U.cancelPreview(); U.say('Cancelled'); } return; }
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (pv) { place(pv); return; }
        if (kb >= 0 && ts[kb]) U.tapMove(ts[kb]);
        return;
      }
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d || !ts.length) return;
      e.preventDefault();
      kb = (kb + d + ts.length) % ts.length;
      pv = ts[kb];   // the key-picked stop shows as a preview in both modes; Enter places it
      U.renderPlay();
      U.say((U.set.click === 'normal' ? 'Preview: ' : '') + R.stopName(pv.to) + (U.set.click === 'normal' ? ', tap again to place' : ', Enter to place'));
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
