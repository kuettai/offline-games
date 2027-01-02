// RPG UI: the Book's Jobs part (rules.travel, engine/travel.js RPG.jobList), first in the Book (RPG-RULES 1).
// Every taken or ready job of every chapter: its state, who and where to turn it in, and where its spot is.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI;
  var HINT = { ring: 'Marked on the map', fog: 'Not found yet', trip: 'Side trip from that town', past: 'Ride the Skiff there' };
  ui.journal = function () {
    var D = ui.D, S = ui.S;
    if (!RPG.travelOn(D)) return '';
    var J = RPG.jobList(D, S), rows = J.list.map(function (x) {
      var town = x.town ? D.towns[x.town].name + ' (Ch ' + x.ch + ')' : '';
      var who = (x.state === 'ready' ? 'Turn in to ' : '') + x.client + (town ? ' · ' + town : '');
      return '<div class="rp-card rp-line jr-job" data-jr="' + x.job + '"><div><b>' + ui.esc(D.jobs[x.job].name) + '</b><small><span class="jr-st jr-' + x.state + '">' +
        (x.state === 'ready' ? 'Ready' : 'Taken') + '</span> ' + ui.esc(who + (x.where ? ' · ' + HINT[x.where] : '')) + '</small></div></div>';
    }).join('');
    return '<h3 class="rp-h">Jobs</h3>' + (rows || '<p class="rp-note">No open jobs. Talk to people in town to find some.</p>') +
      (J.done ? '<p class="rp-note jr-done">Done: ' + J.done + '</p>' : '');
  };
})(typeof window !== 'undefined' ? window : globalThis);
