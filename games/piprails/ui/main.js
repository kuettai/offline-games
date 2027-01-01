// Pip Rails UI, part 8 (last): wires the buttons and starts the page on the home screen.
(function (root) {
  'use strict';
  var U = root.RailsUI, $ = U.$;
  function on(id, fn) { var el = $(id); if (el) el.addEventListener('click', fn); }

  U.askNew = function () {
    if (U.G && U.G.lesson && U.endLesson) { U.endLesson(); U.home(); }   // New game from the lesson: back to the saved game, if any
    U.close('menu'); if (U.G && !U.G.over) U.open('ask'); else U.newSetup(); };
  var howFrom = 'v-home';
  function how() { howFrom = U.view === 'v-how' ? howFrom : U.view; U.close('menu'); U.fillHowKey(); U.show('v-how', howFrom); }

  on('b-cont', function () { if (!U.G) return; U.show(U.playView()); U.refresh(); });
  on('b-new', U.askNew);
  on('b-how', how);
  on('b-lib', U.openLib);
  on('m-lib', U.openLib);
  on('lib-back', U.libBack);
  on('oldmap-x', function () { U.oldMap = false; $('oldmap').hidden = true; });
  on('how-back', function () { U.show(howFrom); if (howFrom === 'v-home') U.home(); else U.refresh(); });
  on('b-start', U.startGame);
  on('b-menu', U.openMenu);
  on('m-close', function () { U.close('menu'); });
  on('m-how', how);
  on('m-new', U.askNew);
  on('ask-yes', function () { U.close('ask'); U.clearGame(); U.newSetup(); });
  on('ask-no', function () { U.close('ask'); });
  on('h-flip', U.hostFlipBtn);
  on('h-back', U.hostBackBtn);
  on('p-flip', U.flipHere);
  on('p-undo', U.undoBtn);
  on('p-skip', U.skipBtn);
  on('p-ok', U.confirm);
  on('p-left', function () { U.toggleTray(); });
  on('p-tray', function () { U.toggleTray(false); });
  on('p-cardbtn', function () {
    var H = U.G && U.G.host, fl = H ? U.R.hostFlipped(H) : [], last = fl[fl.length - 1];
    if (!last) return;
    $('bigcard-art').innerHTML = U.A.cardSvg(U.R.card(last), 'cardart big') + '<p class="cname"><b>' + U.R.cardName(last) + '</b></p>';
    U.open('bigcard');
  });
  on('bigcard-x', function () { U.close('bigcard'); });
  on('sheet-go', U.sheetGo);
  on('sheet-undo', U.sheetUndo);
  on('end-new', function () { U.clearGame(); U.newSetup(); });
  on('end-home', function () { if (U.G && U.G.over) U.clearGame(); U.home(); });
  $('p-deck').addEventListener('click', function (e) { var b = e.target.closest('[data-card]'); if (b) U.pickCard(b.getAttribute('data-card')); });
  // the Click setting, wherever its buttons are (setup and the menu)
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-click]');
    if (b) { U.setClick(b.getAttribute('data-click')); return; }
    // Normal Click: a tap anywhere off the map (and off Confirm) cancels the preview
    var path = e.composedPath ? e.composedPath() : [];
    if (U.view === 'v-play' && [$('mapbox'), $('p-ok'), $('p-targets'), $('p-from')].every(function (el) { return path.indexOf(el) < 0; })) U.cancelPreview();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && U.isOpen('mapview')) { e.preventDefault(); U.closeMapView(); return; }
    if (e.key === 'Escape' && U.isOpen('whelp')) { e.preventDefault(); U.closeWorldHelp(); }
    if (e.key === 'Escape') ['menu', 'bigcard', 'ask', 'quests', 'hist'].forEach(function (id) { if (U.isOpen(id)) { e.preventDefault(); U.close(id); } });
    if (e.key === 'Escape' && U.trayOpen && U.view === 'v-play') { e.preventDefault(); e.stopPropagation(); U.toggleTray(false); $('p-left').focus(); }
  }, true);
  U.wirePlay();
  U.wireFrom();
  U.wireHistory();
  U.wireZoom();
  U.wireMapView();
  U.wireSetup();
  U.wireQuests();
  U.wireWorldHelp();
  U.wireBoard();
  U.wireScores();
  function keep() { U.save(); }
  document.addEventListener('og:exit', keep);
  document.addEventListener('visibilitychange', function () { if (document.hidden) keep(); });
  // overlays close on a tap outside the panel
  ['menu', 'bigcard'].forEach(function (id) { $(id).addEventListener('click', function (e) { if (e.target === $(id)) U.close(id); }); });

  // test hook (read-only view of the game)
  window.__rails = { get: function () { return U.G; }, set: function () { return U.set; } };
  U.home();
})(typeof window !== 'undefined' ? window : globalThis);
