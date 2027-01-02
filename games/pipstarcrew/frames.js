// Pip Star Crew chapter frames (page glue, after games/rpg/ui/boot.js): puts the chapter's frame id on the game
// (#rp data-frame) on the town, shop, talk, dungeon, route, Book and Skiff screens, and takes it off for fights, loot,
// scenes, Gear, Order and the title. The look is in games/rpg/scenario/star/css/frames*.css. Panels rise in once when a
// screen opens and when a talk starts; none of that when motion is calm (reduced motion or Effects off).
(function (root) {
  'use strict';
  var ui = root.RPGUI, doc = root.document;
  if (!ui || !doc) return;
  var IDS = { 1: 'ember', 2: 'well', 3: 'salt', 4: 'lab', 5: 'moon', 6: 'drift' };
  var FRAMED = { route: 1, place: 1, dungeon: 1, book: 1, travel: 1 };
  var RISE_MS = 900;

  ui.frameId = function (S, D) {
    if (!S) return '';
    var m = S.map && (S.map.id || S.map), M = D && D.maps && D.maps[m];
    return IDS[(M && M.chapter) || S.ch] || '';
  };
  function rise(box) {
    if (!box || ui.calm()) return;
    var all = box.querySelectorAll('.rp-card, .rp-tools');
    for (var i = 0; i < all.length; i++) all[i].style.animationDelay = Math.min(i, 8) * 50 + 'ms';
    box.classList.add('fr-in');
    clearTimeout(box.frT);
    box.frT = setTimeout(function () { box.classList.remove('fr-in'); }, RISE_MS);
  }
  // a tap or key ends the rise at once: on the screen and on the talk box inside it
  function end(x) { clearTimeout(x.frT); x.classList.remove('fr-in'); }
  function stop(e) { var b = e.currentTarget; end(b); Array.prototype.forEach.call(b.querySelectorAll('.fr-in'), end); }

  var show = ui.show;
  ui.show = function (name, arg) {
    var rp = ui.$('rp'), id = FRAMED[name] ? ui.frameId(ui.S, ui.D) : '';
    if (rp) { if (id) rp.setAttribute('data-frame', id); else rp.removeAttribute('data-frame'); }
    var r = show.apply(this, arguments);
    if (id && ui.cur === name) {
      var sc = doc.querySelector('.scr[data-scr="' + name + '"]');
      if (sc && !sc.frWired) { sc.frWired = true; sc.addEventListener('pointerdown', stop); sc.addEventListener('keydown', stop); }
      rise(sc);
    }
    return r;
  };
  var talk = ui.talk;
  if (talk) ui.talk = function () {
    var r = talk.apply(this, arguments), box = ui.$('dg-talk');
    if (box && ui.$('rp').hasAttribute('data-frame')) { box.classList.add('tk-box'); rise(box); }
    return r;
  };
})(typeof window !== 'undefined' ? window : globalThis);
