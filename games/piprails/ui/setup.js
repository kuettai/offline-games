// Pip Rails UI, part 3: the home screen and New game (role, first pencil, goals, scores board, click).
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;
  var pick = { role: null, first: null, goalsOn: true, goals: [], board: false };

  U.home = function () {
    var G = U.loadGame();
    U.G = G && !G.over ? G : null;
    var c = $('b-cont');
    c.hidden = !U.G;
    $('oldmap').hidden = !U.oldMap;
    if (U.G) $('cont-sub').textContent = U.ROLES[U.G.role] + ' · round ' + (U.G.round + 1) + '/4';
    var b = U.get(U.BEST) || {};
    var rows = [['Best game', b.all], ['Best solo', b.solo], ['Best line', b.line]];
    $('bests').innerHTML = rows.some(function (r) { return r[1] > 0; })
      ? rows.map(function (r) { return '<li><span>' + r[0] + '</span><b>' + (r[1] > 0 ? r[1] : '&ndash;') + '</b></li>'; }).join('')
      : '<li class="none">No games yet</li>';
    if (!$('cover').innerHTML) {
      $('cover').innerHTML = '<svg viewBox="-0.7 -0.7 10.4 10.4"></svg>';
      U.drawMap($('cover').firstChild, null, {});
    }
    U.show('v-home');
  };

  U.newSetup = function () {
    pick = { role: null, first: null, goalsOn: true, goals: [], board: false };
    $('pens').innerHTML = R.COLORS.map(function (c) {
      return '<button class="btn pen" type="button" data-pen="' + c + '" aria-pressed="false">' + A.pencil(c) + '<span>' + U.cap(c) + '</span></button>';
    }).join('');
    $('goalpick').innerHTML = R.GOALS.map(function (g) {
      return '<button class="btn gchip" type="button" data-goal="' + g.id + '" aria-pressed="false"><b>' + g.name + '</b><span>' + g.text + '</span></button>';
    }).join('');
    U.setClick(U.set.click);
    paint();
    U.show('v-setup', 'v-home');
  };

  function press(sel, attr, val) {
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (b) { b.setAttribute('aria-pressed', String(b.getAttribute(attr) === val)); });
  }
  function paint() {
    press('#roles [data-role]', 'data-role', pick.role);
    press('#pens [data-pen]', 'data-pen', pick.first);
    press('[data-goals]', 'data-goals', pick.goalsOn ? 'on' : 'off');
    press('[data-board]', 'data-board', pick.board ? 'on' : 'off');
    Array.prototype.forEach.call(document.querySelectorAll('#goalpick [data-goal]'), function (b) { b.setAttribute('aria-pressed', String(pick.goals.indexOf(b.getAttribute('data-goal')) >= 0)); });
    var r = pick.role, plays = r && r !== 'host';
    $('role-note').textContent = {
      solo: 'You flip the cards and play alone. Your score gets a rating.',
      host: 'This phone flips the cards and shows them big. Lay it in the middle of the table.',
      hostplay: 'This phone flips the cards and plays a map too. Tap the card to show it big.',
      player: 'Tap the card the host flips, then draw on your map.'
    }[r] || 'Pick one.';
    $('pen-panel').hidden = !plays;
    $('pen-note').textContent = pick.first
      ? U.cap(pick.first) + ' starts at the ' + pick.first + ' stop. Then ' + R.order(pick.first).slice(1).join(', ') + '. Same pencil as a friend? Fine: you each draw on your own map.'
      : 'It sets where your first line starts.';
    $('board-panel').hidden = !(r === 'host' || r === 'hostplay');
    var isPlayer = r === 'player';
    $('goalpick').hidden = !(isPlayer && pick.goalsOn);
    $('goal-note').textContent = !pick.goalsOn ? 'No goals this game.' : isPlayer ? 'Tap the 2 goals the host shows.' : r === 'solo' ? '2 random goals. Solo with goals: \u221210 at the end.' : '2 random goals, shown to everyone.';
    var ok = !!r && (!plays || !!pick.first) && (!isPlayer || !pick.goalsOn || pick.goals.length === 2);
    $('b-start').disabled = !ok;
  }

  U.startGame = function () {
    var r = pick.role, goals = [];
    if (pick.goalsOn) goals = r === 'player' ? pick.goals.slice() : R.dealGoals();
    var G = { v: 1, role: r, first: pick.first, goalsOn: pick.goalsOn, goals: goals, board: pick.board && (r === 'host' || r === 'hostplay'),
      sheet: r === 'host' ? null : R.newSheet(pick.first, goals), host: r === 'player' ? null : R.newHost(), start: Date.now(), recorded: false, scores: [] };
    U.G = G; U.save();
    U.show(U.playView());
    U.refresh();
  };

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('button');
    if (!t || !$('v-setup') || $('v-setup').hidden || !$('v-setup').contains(t)) return;
    if (t.hasAttribute('data-role')) pick.role = t.getAttribute('data-role');
    else if (t.hasAttribute('data-pen')) pick.first = t.getAttribute('data-pen');
    else if (t.hasAttribute('data-goals')) pick.goalsOn = t.getAttribute('data-goals') === 'on';
    else if (t.hasAttribute('data-board')) pick.board = t.getAttribute('data-board') === 'on';
    else if (t.hasAttribute('data-goal')) {
      var id = t.getAttribute('data-goal'), i = pick.goals.indexOf(id);
      if (i >= 0) pick.goals.splice(i, 1); else { pick.goals.push(id); if (pick.goals.length > 2) pick.goals.shift(); }
    } else return;
    paint();
  });
})(typeof window !== 'undefined' ? window : globalThis);
