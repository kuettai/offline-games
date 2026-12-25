// Pip Rails UI, part 6a: Solo quests. 8 a world (logic/quests.js); a finished Solo game marks the ones it meets, and
// they stay done (og.piprails.quests.v1). The world chooser shows "Quests 5 / 8" on each world and a Quests button
// opens the list; the final score lists them, with a tick that pops on the new ones.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, $ = U.$;
  U.QKEY = 'og.piprails.quests.v1';
  U.questRec = function () { var r = U.get(U.QKEY); return r && typeof r === 'object' ? r : {}; };
  var TIER = { 1: 'Easy', 2: 'Some tries', 3: 'Hard' };
  // The list of a world's quests: done ones ticked; fresh: the ids just done (their tick pops).
  U.questListHTML = function (map, fresh) {
    var m = U.questRec()[map] || {};
    return '<ul class="qlist">' + R.quests(map).map(function (q) {
      var done = !!m[q.id], isNew = fresh && fresh.indexOf(q.id) >= 0;
      return '<li class="q' + (done ? ' done' : '') + (isNew ? ' new' : '') + '" data-q="' + q.id + '"><span class="qt" aria-hidden="true">' + (done ? '&#10003;' : '') + '</span>' +
        '<span class="qx"><b>' + U.esc(q.name) + '</b> <small class="tier t' + q.tier + '">' + TIER[q.tier] + '</small><span>' + U.esc(q.text) + '</span></span>' +
        '<span class="sr-only">' + (done ? (isNew ? 'done in this game' : 'done') : 'not done yet') + '</span></li>';
    }).join('') + '</ul>';
  };
  U.questCountText = function (map) { var c = R.questCount(U.questRec(), map); return 'Quests ' + c[0] + ' / ' + c[1]; };
  // The world chooser: the counts on each world banner and the Quests button (Solo only: quests are a Solo thing).
  U.paintQuestChips = function (solo) {
    Array.prototype.forEach.call(document.querySelectorAll('#maps [data-map]'), function (b) {
      var c = b.querySelector('.qc'), id = b.getAttribute('data-map');
      if (!c) return;
      c.hidden = !solo;
      var n = R.questCount(U.questRec(), id);
      c.textContent = 'Quests ' + n[0] + ' / ' + n[1];
      c.classList.toggle('all', n[0] === n[1]);
    });
    var qb = $('b-quests'); if (qb) qb.hidden = !solo;
  };
  U.openQuests = function (map) {
    $('quests-h').textContent = R.MAPS[map].name + ': Solo quests';
    $('quests-count').textContent = U.questCountText(map) + ' done. Finish a Solo game on this world to tick them.';
    $('quests-list').innerHTML = U.questListHTML(map);
    U.open('quests');
  };
  // At the final score of a Solo game: mark the quests it met (once), and return the block for the end screen.
  U.questsAtEnd = function (G) {
    if (G.role !== 'solo' || !G.sheet || G.sheet.phase !== 'over') return '';
    if (!G.qDone) {
      var rec = U.questRec(), met = R.questsMet(G.sheet), day = new Date().toISOString().slice(0, 10);
      G.qNew = R.questsAdd(rec, G.map, met, day).map(function (q) { return q.id; });
      G.qDone = true;
      U.put(U.QKEY, rec);
      U.save();
      if (G.qNew.length) {
        var names = G.qNew.map(function (id) { return R.quests().filter(function (q) { return q.id === id; })[0].name; });
        setTimeout(function () { U.toast((names.length === 1 ? 'Quest done: ' : names.length + ' quests done: ') + names.join(', ')); U.say('Quest done: ' + names.join(', ')); }, 300);
      }
    }
    return '<h3 class="qh">' + U.esc(R.DATA.name) + ' quests <small>' + U.questCountText(G.map).replace('Quests ', '') + '</small></h3>' + U.questListHTML(G.map, G.qNew || []);
  };
  U.wireQuests = function () {
    var b = $('b-quests');
    if (b) b.addEventListener('click', function () { U.openQuests(U.carMapId ? U.carMapId() : R.MAP_ID); });
    $('quests-x').addEventListener('click', function () { U.close('quests'); });
    $('quests').addEventListener('click', function (e) { if (e.target === $('quests')) U.close('quests'); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
