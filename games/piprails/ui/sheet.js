// Pip Rails UI, part 6: the round score sheet, the final score, the host's scores board, stats and bests.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;

  // A score row that can be tapped: it shows what earned it on the map above (tap again to clear).
  function hrow(key, label, html, val, cls) {
    return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><td><button class="hlb" type="button" data-hl="' + key + '" aria-pressed="false" aria-label="' + U.esc(label) + ': show on the map">' + html + '</button></td><td>' + val + '</td></tr>';
  }
  function rowOf(key) {
    var p = key.split('.');
    return p[0] === 'line' ? { k: 'line', i: +p[1], part: p[2] } : p[0] === 'goal' ? { k: 'goal', id: p[1] } : { k: p[0] };
  }
  // Tap a row in table tb: highlight its map (svg), say what it shows in cap; a second tap clears.
  function wireHl(tb, svg, cap) {
    $(tb).addEventListener('click', function (e) {
      var b = e.target.closest('button[data-hl]');
      if (!b) return;
      var on = b.getAttribute('aria-pressed') !== 'true', S = U.G && U.G.sheet;
      if (!S) return;
      Array.prototype.forEach.call($(tb).querySelectorAll('button[data-hl]'), function (x) { x.setAttribute('aria-pressed', 'false'); });
      var hl = on ? R.highlight(S, rowOf(b.getAttribute('data-hl'))) : null;
      if (on) b.setAttribute('aria-pressed', 'true');
      U.drawMap($(svg), S, { hl: hl });
      $(cap).textContent = hl ? hl.say : 'Tap a row to see it on the map.';
    });
  }
  U.wireScores = function () { wireHl('sheet-table', 'sheet-map', 'sheet-cap'); wireHl('end-table', 'end-map', 'end-cap'); };

  U.openSheet = function () {
    var G = U.G, S = G.sheet, i = S.round, ls = R.lineScore(S.lines[i]), col = S.order[i], k = 'line.' + i;
    $('sheet-h').textContent = 'Round ' + (i + 1) + ' over';
    $('sheet-table').innerHTML =
      hrow(k + '.districts', 'Districts', 'Districts', ls.districts) +
      hrow(k + '.top', 'Most stops in one district', '&times; most stops in one district', ls.most) +
      hrow(k + '.mons', 'Landmarks', '+ landmarks &times; 2', ls.mons * 2) +
      (R.DATA.rule && R.DATA.rule !== 'gates' ? hrow(k + '.bonus', R.BONUS_NAME[R.DATA.rule], '+ ' + R.BONUS_NAME[R.DATA.rule].toLowerCase(), ls.bonus) : '') +
      hrow(k, U.cap(col) + ' line', '<i style="background:' + A.LINE[col] + '"></i>' + U.cap(col) + ' line', ls.total, 'sum');
    U.drawMap($('sheet-map'), S, { hl: null });
    $('sheet-cap').textContent = 'Tap a row to see it on the map.';
    var nx = S.order[i + 1];
    $('sheet-next').innerHTML = i >= 3 ? 'That was the last line.' : 'Next: ' + A.pencil(nx) + ' <b>' + U.cap(nx) + '</b>, from the ' + nx + ' stop.';
    $('sheet-pass').hidden = !(G.role === 'hostplay' && i < 3);
    $('sheet-go').textContent = i >= 3 ? 'See the final score' : 'Next round';
    U.open('sheet');
  };
  U.sheetGo = function () {
    var G = U.G, S = G.sheet;
    U.close('sheet');
    if (S.phase !== 'roundEnd') return;
    if (G.host) R.hostNextRound(G.host);
    if (!R.nextRound(S, { open: G.host ? G.host.open : null })) return;
    if (S.phase === 'over') { record(); U.showEnd(); return; }
    U.renderPlay();
  };
  U.sheetUndo = function () { U.close('sheet'); U.undoBtn(); };

  function best(k, v) { var b = U.get(U.BEST) || {}; if (!(b[k] >= v)) { b[k] = v; U.put(U.BEST, b); return true; } return false; }
  function record() {
    var G = U.G;
    if (G.recorded) return;
    G.recorded = true;
    var F = R.finalScore(G.sheet, G.role === 'solo');
    var nb = best(G.role === 'solo' ? 'solo' : 'all', F.total);
    best('line', F.best);
    if (window.Stats) Stats.record('piprails', { result: 'end', level: G.role === 'solo' ? 'solo' : 'all', score: F.total, timeMs: Date.now() - G.start,
      extra: { map: G.map, lines: 4, junctions: F.junc[2] + F.junc[3] + F.junc[4], goals: F.goals.filter(function (g) { return g.met; }).length } });
    if (nb) U.toast('New best score!');
    U.save();
  }
  U.recordHost = function () { U.save(); };

  U.showEnd = function () {
    var G = U.G;
    U.show('v-end', 'v-home');
    $('end-board').hidden = true;
    $('end-quests').hidden = true;
    if (!G.sheet) {   // the flip-only host
      $('end-h').textContent = 'Game over';
      $('end-sub').textContent = G.board ? 'Type each player\u2019s total. The best single line breaks a tie.' : 'Everyone reads their total. The best single line breaks a tie.';
      $('end-table').innerHTML = '';
      $('end-mapbox').hidden = true;
      if (G.board) board();
      return;
    }
    var F = R.finalScore(G.sheet, G.role === 'solo'), S = G.sheet, rows = '';
    F.lines.forEach(function (l, i) {
      rows += hrow('line.' + i, 'Line ' + (i + 1), '<i style="background:' + A.LINE[S.order[i]] + '"></i>Line ' + (i + 1) + ' <small>' + l.districts + ' &times; ' + l.most + (l.mons ? ' + ' + l.mons * 2 : '') + (l.bonus ? ' + ' + l.bonus : '') + '</small>', l.total);
    });
    rows += hrow('fly', 'Flyovers', 'Flyovers <small>' + F.fly.once + ' &times; 2, ' + F.fly.twice + ' &times; 6</small>', F.fly.pts);
    rows += hrow('junc', 'Junctions', 'Junctions <small>' + F.junc[2] + ' &times; 2, ' + F.junc[3] + ' &times; 5, ' + F.junc[4] + ' &times; 9</small>', F.junc.pts);
    F.goals.forEach(function (g) { rows += hrow('goal.' + g.id, 'Goal ' + R.goal(g.id).name, 'Goal: ' + R.goal(g.id).name + ' <small>' + (g.met ? 'met' : 'not met') + '</small>', g.met ? 10 : 0); });
    if (F.solo) rows += '<tr><td>Solo with goals</td><td>' + F.solo + '</td></tr>';
    rows += '<tr class="sum"><td>Total</td><td id="end-total">' + F.total + '</td></tr>';
    $('end-table').innerHTML = rows;
    $('end-mapbox').hidden = false;
    $('end-mapbox').classList.toggle('tall', R.DATA.H > R.DATA.W);
    U.drawMap($('end-map'), S, { hl: null });
    $('end-cap').textContent = 'Tap a row to see it on the map.';
    $('end-h').textContent = 'Final score: ' + F.total;
    $('end-sub').setAttribute('data-map', R.MAP_ID);
    var qh = U.questsAtEnd ? U.questsAtEnd(G) : '';
    $('end-quests').innerHTML = qh; $('end-quests').hidden = !qh; $('end-quests').classList.toggle('still', !(window.FX && FX.on()));
    if (G.role === 'solo') { var b = R.band(F.total); $('end-sub').innerHTML = '<b>' + b.name + '.</b> ' + b.text + ' Best line: ' + F.best + '.'; }
    else $('end-sub').textContent = 'Best line: ' + F.best + ' (it breaks a tie).';
    if (G.board) board();
  };

  // The host's optional scores board: type each player's total, see who won.
  function board() {
    var G = U.G, el = $('end-board');
    if (!G.scores.length) G.scores = [{ n: 'Player 1', s: '' }, { n: 'Player 2', s: '' }];
    el.hidden = false;
    var top = Math.max.apply(null, G.scores.map(function (x) { return +x.s || 0; }));
    el.innerHTML = '<h3>Scores board</h3>' + G.scores.map(function (x, i) {
      return '<div class="brow"><input aria-label="Name ' + (i + 1) + '" data-bn="' + i + '" value="' + U.esc(x.n) + '" maxlength="14"><input aria-label="Score ' + (i + 1) + '" data-bs="' + i + '" inputmode="numeric" value="' + U.esc(x.s) + '" maxlength="3">' +
        (top > 0 && +x.s === top ? '<b class="win">Winner</b>' : '<span></span>') + '</div>';
    }).join('') + '<button class="btn" type="button" id="b-addp"' + (G.scores.length >= 8 ? ' disabled' : '') + '>Add a player</button>';
  }
  U.wireBoard = function () {
    $('end-board').addEventListener('change', function (e) {
      var t = e.target, G = U.G;
      if (t.hasAttribute('data-bn')) G.scores[+t.getAttribute('data-bn')].n = t.value.slice(0, 14);
      if (t.hasAttribute('data-bs')) G.scores[+t.getAttribute('data-bs')].s = String(Math.max(0, Math.min(999, parseInt(t.value, 10) || 0)));
      U.save(); board();
    });
    $('end-board').addEventListener('click', function (e) {
      if (e.target.id !== 'b-addp') return;
      U.G.scores.push({ n: 'Player ' + (U.G.scores.length + 1), s: '' }); U.save(); board();
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
