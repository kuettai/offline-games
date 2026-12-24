// Pip Parade page, part 7 of 8 (v1.195.0; rules in keepsakes.js): the Keepsakes shelf (a line under the Home buttons
// opens it), the check after each run, the note when one is found, and the Night Owl secret (tap the Home title 7 times).
// Saves: save.keep = { id: date found } (never removed), save.keepc = { charm: 1 } (charms that have won a stage).
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, KEY = ui.KEY, U = ui.U, save = ui.save;
  ui.keepAfter = keepAfter; ui.keepNote = keepNote; ui.renderKeep = renderKeep; ui.openShelf = openShelf;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  save.keep = PQKeep.fix(save.keep);
  if (!save.keepc || typeof save.keepc !== 'object') save.keepc = {};
  ui.write(KEY, save);
  function count() { return Object.keys(save.keep).length; }
  function renderKeep() { var b = $('b-keep'); if (b) { b.querySelector('small').textContent = count() + '/' + PQKeep.LIST.length; b.setAttribute('aria-label', 'Keepsakes shelf, ' + count() + ' of ' + PQKeep.LIST.length + ' found'); } }
  // after a run (once): what was found. U.found is shown by keepNote() in the end panel.
  function keepAfter(S, won) {
    if (S.kept) return []; S.kept = 1;
    U.found = PQKeep.afterRun(save.keep, S, won, { charmsWon: save.keepc }, PQGear.today());
    if (U.found.length) ui.say('Keepsake found: ' + U.found.map(function (id) { return PQKeep.BY[id].name; }).join(', ') + '.');
    ui.write(KEY, save);
    return U.found;
  }
  function keepNote() { var f = U.found || []; return f.length ? '<p class="kfound"><span class="kic" aria-hidden="true"></span>Keepsake found: <b>' + f.map(function (id) { return esc(PQKeep.BY[id].name); }).join(', ') + '</b>. It is on your shelf.</p>' : ''; }
  function openShelf() {
    var html = PQKeep.LIST.map(function (k) {
      var got = save.keep[k.id] != null;
      return '<div class="pc kp' + (got ? ' got' : '') + '"><span class="kic" aria-hidden="true">' + (got ? '' : '?') + '</span><div><b>' + (got ? esc(k.name) : '?') + '</b><small>' + esc(got ? k.says : k.hint) + '</small></div></div>';
    }).join('');
    $('ov-panel').innerHTML = '<h2 id="ov-h">Keepsakes ' + count() + ' of ' + PQKeep.LIST.length + '</h2><p class="knote">Little things you found. They do nothing; they are just yours.</p><div class="kshelf">' + html + '</div><div class="row2"><button class="gb go" type="button" id="ov-kclose">Close</button></div>';
    ui.openOv();
    $('ov-kclose').onclick = function () { ui.closeOv(); var b = $('b-keep'); if (b) b.focus(); };
  }
  var taps = 0, tapT = 0;
  document.addEventListener('click', function (e) {
    if (e.target.closest('#b-keep')) { openShelf(); return; }
    if (e.target.closest('#h-home')) {
      var now = Date.now(); taps = now - tapT < 1500 ? taps + 1 : 1; tapT = now;
      if (taps >= 7) { taps = 0; var f = PQKeep.find(save.keep, 'owl', PQGear.today()); if (f.length) { ui.write(KEY, save); ui.say('Keepsake found: Night Owl.'); var t = $('pq-toast'); if (t) { t.textContent = 'Keepsake found: Night Owl.'; setTimeout(function () { t.textContent = ''; }, 3500); } renderKeep(); } }
    }
  });
})();
