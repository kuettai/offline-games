// Pip Swirl Long Climb screens: the place card (today's 20-wave ladder, reward pick, Start) and the end card.
// ps-ui.js calls these with its helpers (ctx); the rules are in ps-climb.js. window.PSClimbUI. Light only.
(function () {
  'use strict';
  var PS = window.PipSwirl, C = window.PSClimb, A = window.PSArt;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // 20 cells: cleared today (green), the next one (dark edge), rest waves (a small +), the best wave (gold line).
  function ladder(c, today, at) {
    var last = c.day === today ? c.last : 0, h = '<ol class="ladder" aria-label="Today\u2019s climb: ' + last + ' of ' + C.WAVES + ' waves cleared, best ' + c.best + '">';
    for (var w = 1; w <= C.WAVES; w++) {
      var cls = (w <= last ? 'done' : '') + (at && w === at ? ' now' : '') + (w % C.REST.every === 0 && w < C.WAVES ? ' rest' : '') + (w === c.best ? ' best' : '');
      h += '<li class="' + cls.trim() + '" aria-label="Wave ' + w + (w <= last ? ', cleared' : '') + (w % C.REST.every === 0 && w < C.WAVES ? ', then heal 30%' : '') + (w === c.best ? ', your best' : '') + '">' + w + '</li>';
    }
    return h + '</ol>';
  }
  function card(x) {
    var prog = x.prog, c = C.state(prog), today = x.today, can = C.canStart(prog, today), last = c.day === today ? c.last : 0;
    x.panel('<h2 id="ov-h">' + A.tag('place:climb', 28) + ' Long Climb</h2>' +
      '<p>' + esc(C.PLACE.twist) + ' Team HP carries over.</p>' + ladder(c, today, can ? 1 : 0) +
      '<p class="clt"><span class="tag">Best: wave ' + c.best + '</span> <span class="tag gold">Every 5 waves: ' + x.sh(prog.pick, '+' + C.SH, 14) + '</span> <span class="tag gold">All 20: ' + x.sh('C', '+' + C.CREST, 14) + '</span></p>' +
      (can ? '' : '<p class="cldone" id="cl-done">Today\u2019s climb is done: ' + last + ' wave' + (last === 1 ? '' : 's') + '. Come back tomorrow.</p>') +
      x.pickSeg() + '<div class="lab">Team</div>' + x.teamLine('climb') +
      '<p class="small">One try a day. Leave any time (Pause) and keep what you earned. No energy, no clock.</p>' +
      '<div class="row2"><button class="btn primary" type="button" data-act="climb"' + (can ? '' : ' disabled') + '>Start the climb</button><button class="btn" type="button" data-act="team">Team</button><button class="btn" type="button" data-act="close">Close</button></div>', function (act, b) {
      if (act === 'pick') { prog.pick = b.getAttribute('data-pick'); x.write(); card(x); return; }
      x.closePanel();
      if (act === 'climb' && C.start(prog, today)) { x.write(); x.startFight('climb'); }
      if (act === 'team') x.show('team');
    });
  }
  // The end of a climb (won, lost or left): what it gave.
  function result(x, st, out) {
    var top = out.cleared >= C.WAVES, gain = Object.keys(out.sh).map(function (k) { return x.sh(k, '+' + out.sh[k], 16); }).join(' ') + (out.cr ? ' ' + x.sh('C', '+' + out.cr, 16) : '');
    x.panel('<h2 id="ov-h">' + (top ? 'You reached the top!' : 'The climb is over') + '</h2>' + ladder(C.state(x.prog), x.today, 0) +
      '<ul class="rl">' + out.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' + (gain ? '<p class="gain">' + gain + '</p>' : '<p class="small">Clear 5 waves for the first reward.</p>') +
      '<p class="small">A new climb tomorrow.</p><div class="row2"><button class="btn primary" type="button" data-act="camp">Camp</button></div>', function () {
      x.closePanel(); x.stop(); x.show('camp');
    });
    x.say((top ? 'You reached the top. ' : 'The climb is over. ') + out.lines.join('. ') + '.');
  }
  // The Pause button's leave line in a climb: 'Leave (keep +6)'.
  function leaveText(st) { var e = C.earned(st.wave); return 'Leave (keep +' + e.sh + ')'; }
  // The Places list line for the climb.
  function line(prog, today) {
    var c = C.state(prog), can = C.canStart(prog, today);
    return '<span class="pv">' + (can ? 'Today\u2019s climb is ready' : '\u2713 Climbed today: ' + (c.day === today ? c.last : 0) + ' waves') + ' \u00b7 best ' + c.best + '</span>';
  }
  window.PSClimbUI = { card: card, result: result, leaveText: leaveText, line: line, ladder: ladder };
  void PS;
})();
