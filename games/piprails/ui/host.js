// Pip Rails UI, part 4: the host's table card (Flip only): the big card, the round's cards, goals, round end.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;

  // The round's 11 cards as tiles: Local on top, Express below; each column is one kind. lf (a Player phone): a count
  // of that kind left on each Local tile, and a 'left' pill in the free cell under the switch card (it opens the tray).
  U.deckHTML = function (spent, current, lf) {
    function row(kind) {
      return '<div class="drow">' + R.CARDS.filter(function (c) { return c.kind === kind; }).map(function (c) {
        var t = U.cardTile(c.id, current.indexOf(c.id) >= 0 ? 'now' : spent.indexOf(c.id) >= 0 ? 'spent' : '');
        if (lf && kind === 'local') {
          var k = lf.kinds[c.t];
          t = '<span class="tcell">' + t + '<b class="kleft' + (k.left ? '' : ' out') + '" aria-hidden="true">' + k.left + '</b></span>';
        }
        return t;
      }).join('') + (lf && kind === 'express' ? '<button class="leftpill" type="button" data-left aria-expanded="' + !!U.trayOpen + '" aria-controls="p-tray" aria-label="' + lf.left + ' cards left this round. Express ' + lf.express + ' of 5. ' + (U.trayOpen ? 'Hide' : 'Show') + ' the cards">' +
        '<b>' + lf.left + '</b> left<span>Ex ' + lf.express + '/5 ' + (U.trayOpen ? '&#9652;' : '&#9662;') + '</span></button>' : '') + '</div>';
    }
    return row('local') + row('express');
  };
  U.cycleHTML = function () { return R.COLORS.map(function (c) { return A.pencil(c, 'pencil big'); }).join('<span class="arrow">&rarr;</span>') + '<span class="arrow">&rarr;</span>' + A.pencil('blue', 'pencil big'); };

  U.renderHost = function () {
    var G = U.G, H = G.host, flipped = R.hostFlipped(H), ex = R.hostExpress(H), over = R.hostRoundOver(H);
    var last = flipped[flipped.length - 1], prev = flipped[flipped.length - 2];
    var cur = last ? (prev && R.card(prev).t === 'branch' ? [prev, last] : [last]) : [];
    $('h-status').innerHTML = H.over ? 'Game over' : 'Round <b>' + (H.round + 1) + '</b>/4 &middot; card <b>' + flipped.length + '</b>';
    $('h-roofs').innerHTML = H.over ? '' : U.roofs(ex) + '<span class="muted"> ' + ex + ' of 5 Express</span>';
    var big = '';
    if (H.over) big = '<div class="bigmsg"><h2>Game over</h2><p>Everyone: read your total.' + (G.board ? ' Then type the scores here.' : '') + '</p></div>';
    else if (!last) big = '<div class="bigmsg"><h2>Round ' + (H.round + 1) + '</h2><p>Line ' + (H.round + 1) + ' of 4. Tap <b>Flip next card</b>.</p></div>';
    else {
      big = (cur.length === 2 ? '<div class="pre">' + A.cardSvg(R.card(cur[0]), 'cardart sm') + '<span>' + U.esc(R.DATA.switchName) + '! The next card:</span></div>' : '') +
        A.cardSvg(R.card(last), 'cardart big') + '<p class="cname"><b>' + R.cardName(last) + '</b> <span>' + (R.card(last).kind === 'express' ? 'Express' : 'Local') + '</span></p>';
    }
    $('h-card').innerHTML = big;
    $('h-deck').innerHTML = H.over ? '' : U.deckHTML(flipped, cur);
    $('h-deck').hidden = H.over;
    $('h-goals').innerHTML = G.goals.length ? U.goalsHTML(G.goals) : '';
    $('h-map').innerHTML = U.mapStateHTML(H, true);
    $('h-round').hidden = !over || H.over;
    if (over && !H.over) {
      $('h-round-h').textContent = 'Round ' + (H.round + 1) + ' over';
      $('h-cycle').innerHTML = U.cycleHTML();
    }
    $('h-back').disabled = H.over || !H.n;
    $('h-flip').textContent = H.over ? (G.board ? 'Scores board' : 'New game') : over ? (H.round >= 3 ? 'End the game' : 'Start round ' + (H.round + 2)) : 'Flip next card';
    $('h-tip').textContent = H.over ? '' : over ? 'Wait until every phone shows the round score.' : last ? 'Players: tap this card on your phone, then draw.' : 'The deck is shuffled.';
    U.save();
  };

  U.hostFlipBtn = function () {
    var G = U.G, H = G.host;
    if (H.over) { if (G.board) U.showEnd(); else U.askNew(); return; }
    if (R.hostRoundOver(H)) {
      R.hostNextRound(H);
      if (H.over) U.recordHost();
      U.renderHost();
      return;
    }
    var got = R.hostFlip(H);
    U.renderHost();
    var art = $('h-card').querySelector('.cardart.big');
    if (art && window.FX && got.length) FX.flip(art);
    U.say(got.map(function (id) { return (R.card(id).kind === 'express' ? 'Express ' : 'Local ') + R.cardName(id); }).join(', then '));
  };
  U.hostBackBtn = function () { if (R.hostBack(U.G.host)) U.renderHost(); };
})(typeof window !== 'undefined' ? window : globalThis);
