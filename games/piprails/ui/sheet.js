// Pip Rails UI, part 6: the round score sheet, the final score, the host's scores board, stats and bests.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;

  U.openSheet = function () {
    var G = U.G, S = G.sheet, i = S.round, ls = R.lineScore(S.lines[i]), col = S.order[i];
    $('sheet-h').textContent = 'Round ' + (i + 1) + ' over';
    $('sheet-table').innerHTML =
      '<tr><td>Districts</td><td>' + ls.districts + '</td></tr>' +
      '<tr><td>&times; most stops in one district</td><td>' + ls.most + '</td></tr>' +
      '<tr><td>+ landmarks &times; 2</td><td>' + ls.mons * 2 + '</td></tr>' +
      '<tr class="sum"><td><i style="background:' + A.LINE[col] + '"></i>' + U.cap(col) + ' line</td><td>' + ls.total + '</td></tr>';
    var nx = S.order[i + 1];
    $('sheet-next').innerHTML = i >= 3 ? 'That was the last line.' : 'Next: ' + A.pencil(nx) + ' <b>' + U.cap(nx) + '</b>, from the ' + nx + ' stop.';
    $('sheet-pass').hidden = !(G.role === 'hostplay' && i < 3);
    $('sheet-go').textContent = i >= 3 ? 'See the final score' : 'Next round';
    U.open('sheet');
  };
  U.sheetGo = function () {
    var G = U.G, S = G.sheet;
    U.close('sheet');
    if (!R.nextRound(S)) return;
    if (G.host) R.hostNextRound(G.host);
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
      extra: { lines: 4, junctions: F.junc[2] + F.junc[3] + F.junc[4], goals: F.goals.filter(function (g) { return g.met; }).length } });
    if (nb) U.toast('New best score!');
    U.save();
  }
  U.recordHost = function () { U.save(); };

  U.showEnd = function () {
    var G = U.G;
    U.show('v-end', 'v-home');
    $('end-board').hidden = true;
    if (!G.sheet) {   // the flip-only host
      $('end-h').textContent = 'Game over';
      $('end-sub').textContent = G.board ? 'Type each player\u2019s total. The best single line breaks a tie.' : 'Everyone reads their total. The best single line breaks a tie.';
      $('end-table').innerHTML = '';
      if (G.board) board();
      return;
    }
    var F = R.finalScore(G.sheet, G.role === 'solo'), S = G.sheet, rows = '';
    F.lines.forEach(function (l, i) {
      rows += '<tr><td><i style="background:' + A.LINE[S.order[i]] + '"></i>Line ' + (i + 1) + ' <small>' + l.districts + ' &times; ' + l.most + (l.mons ? ' + ' + l.mons * 2 : '') + '</small></td><td>' + l.total + '</td></tr>';
    });
    rows += '<tr><td>Flyovers <small>' + F.fly.once + ' &times; 2, ' + F.fly.twice + ' &times; 6</small></td><td>' + F.fly.pts + '</td></tr>';
    rows += '<tr><td>Junctions <small>' + F.junc[2] + ' &times; 2, ' + F.junc[3] + ' &times; 5, ' + F.junc[4] + ' &times; 9</small></td><td>' + F.junc.pts + '</td></tr>';
    F.goals.forEach(function (g) { rows += '<tr><td>Goal: ' + R.goal(g.id).name + ' <small>' + (g.met ? 'met' : 'not met') + '</small></td><td>' + (g.met ? 10 : 0) + '</td></tr>'; });
    if (F.solo) rows += '<tr><td>Solo with goals</td><td>' + F.solo + '</td></tr>';
    rows += '<tr class="sum"><td>Total</td><td id="end-total">' + F.total + '</td></tr>';
    $('end-table').innerHTML = rows;
    $('end-h').textContent = 'Final score: ' + F.total;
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
