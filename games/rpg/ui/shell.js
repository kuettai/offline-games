// RPG UI part 1: window.RPGUI, the screen router, the save (localStorage, autosave on every change of place),
// small DOM helpers, the toast, the title screen. Reads the engine (window.RPG) and the scenario (window.RPGScenario).
// Screens are <section class="scr" data-scr="..."> in the page; each ui file fills its own section.
(function (root) {
  'use strict';
  var RPG = root.RPG, doc = root.document;
  var ui = root.RPGUI = root.RPGUI || {};
  ui.screens = ui.screens || {};

  ui.$ = function (id) { return doc.getElementById(id); };
  ui.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  ui.calm = function () { return (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) || doc.documentElement.classList.contains('fx-off'); };
  // The app-wide Effects switch (js/fx.js, og.fx.v1 { on: false }) sets html.fx-off here: on load, when another tab
  // or the Configuration page changes it, when the page comes back from the cache, and after any in-page Effects toggle.
  ui.fxSync = function () {
    var off = false;
    try { var s = JSON.parse(root.localStorage.getItem('og.fx.v1')); off = !!(s && s.on === false); } catch (e) { /* default: on */ }
    doc.documentElement.classList[off ? 'add' : 'remove']('fx-off');
    return off;
  };
  if (doc && doc.documentElement) {
    ui.fxSync();
    root.addEventListener('storage', function (e) { if (!e.key || e.key === 'og.fx.v1') ui.fxSync(); });
    root.addEventListener('pageshow', ui.fxSync);
    doc.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-fx-toggle]')) setTimeout(ui.fxSync, 0); });
  }
  ui.wait = function (ms) { return new Promise(function (r) { setTimeout(r, ui.calm() ? 0 : ms); }); };
  ui.top = function (title, sub, pill) {
    return '<div class="rp-top"><div><b class="rp-title">' + ui.esc(title) + '</b>' + (sub ? '<div class="rp-sub">' + ui.esc(sub) + '</div>' : '') + '</div>' +
      (pill != null ? '<span class="rp-pill">' + ui.esc(pill) + '</span>' : '') + '</div>';
  };
  // RPG-RULES 1: Gear and Book in a thin bar right under the screen title, above the map, so they are on screen
  // without scrolling at 320 x 568 (ids: <p>-gear, <p>-book; extra: more buttons for the same bar; <p>-order, the Party order screen, when rules.lineup).
  // Order is the icon button Knights24 uses (games/rpg/k24/ui/order.js): up / down arrows, the word for screen readers.
  var ORDER_IC = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 20V5M3 9l4-4 4 4M17 4v15M13 15l4 4 4-4"/></svg>';
  ui.tools = function (p, extra) {
    return '<div class="rp-tools"><button class="rp-btn sm" id="' + p + '-gear" type="button">Gear</button><button class="rp-btn sm" id="' + p + '-book" type="button">Book</button>' + (extra || '') +
      (RPG.lineupOn && RPG.lineupOn(ui.D) ? '<button class="rp-btn sm rp-orderbtn" id="' + p + '-order" type="button" aria-label="Party order: who stands where" title="Party order">' + ORDER_IC + '<span class="rp-sr">Order</span></button>' : '') + '</div>';
  };
  ui.gold = function () { return ui.S.gold + ' gold'; };
  ui.bar = function (v, max, cls) { var p = max ? Math.max(0, Math.min(100, Math.round(v * 100 / max))) : 0; if (cls === 'hp') cls += ' b-' + RPG.hpBand(v, max); return '<span class="rp-bar ' + (cls || '') + '"><i style="width:' + p + '%"></i></span>'; };
  ui.name = function (id) { var D = ui.D; var x = D.items[id] || D.gear[id] || D.techs[id] || D.foes[id] || D.heroes[id] || D.combos[id]; return x ? x.name : id; };

  // A gear item's small icon (the scenario's art.gearIcon), or '' for items and scenarios with none.
  ui.icon = function (id) {
    var g = ui.D.gear[id], A = ui.art;
    return g && A && A.gearIcon ? '<span class="gi-w">' + A.gearIcon(id, g.slot) + '</span>' : '';
  };
  var toastT = 0;
  ui.toast = function (msg) {
    var t = ui.$('rp-toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  };
  ui.say = function (msg) { var l = ui.$('rp-live'); if (l) l.textContent = msg; };

  // ---- save ----
  ui.key = function () { return ui.def.save; };
  ui.save = function () {
    try { localStorage.setItem(ui.key(), RPG.saveText(ui.S)); } catch (e) { /* storage full or off: play on */ }
  };
  ui.load = function () {
    var t = null;
    try { t = localStorage.getItem(ui.key()); } catch (e) { t = null; }
    return t ? RPG.loadSave(ui.D, t) : null;
  };

  // ---- router ----
  ui.cur = null;
  ui.show = function (name, arg) {
    var all = doc.querySelectorAll('.scr');
    for (var i = 0; i < all.length; i++) all[i].hidden = all[i].getAttribute('data-scr') !== name;
    ui.cur = name;
    doc.body.setAttribute('data-rp', name);
    if (ui.S && ['route', 'dungeon', 'fight'].indexOf(name) >= 0) { ui.S.screen = name; ui.save(); }
    var sc = ui.screens[name];
    if (sc && sc.show) sc.show(arg);
    root.scrollTo(0, 0);
  };
  // Where a loaded game resumes: a pending scene, a fight, a dungeon or the route map.
  ui.resume = function () {
    var S = ui.S;
    if (S.pending) return ui.play(S.pending.scene, S.pending.then);
    if (S.fight) return ui.show('fight');
    if (S.done && S.screen === 'end') return ui.show('end');
    if (S.dg) return ui.show('dungeon');
    ui.show('route');
  };
  // Play a scene, then go on to `then` (a screen name). Saved as pending so a reload plays it again.
  ui.play = function (scene, then) {
    ui.S.pending = { scene: scene, then: then || 'route' };
    ui.save();
    ui.show('story', scene);
  };
  ui.afterScene = function (scene) {
    var then = ui.S.pending ? ui.S.pending.then : 'route';
    RPG.sceneEnd(ui.D, ui.S, scene);
    ui.S.pending = null;
    if (then === 'boss') return ui.screens.dungeon.bossFight();
    if (then === 'end' && RPG.endingNext(ui.D, ui.S, scene)) return ui.play(RPG.endingNext(ui.D, ui.S, scene), 'end');   // the ending, scene by scene
    if (then === 'end') {
      ui.S.done = true; ui.S.screen = 'end';
      if (ui.onChapterEnd) ui.onChapterEnd(ui.S);   // the page's hook (games/<id>/hooks.js), after the end scenes' gives
      ui.save(); return ui.show('end');
    }
    ui.save();
    ui.show(then);
  };
  // The chapter is cleared: move the save to the next chapter's map and play its opening scene.
  ui.nextChapter = function () {
    var open = RPG.nextChapter(ui.D, ui.S);
    if (open === false) return;
    ui.save();
    if (open) return ui.play(open, 'route');
    ui.show('route');
  };
  ui.newGame = function () {
    ui.S = RPG.newGame(ui.D, 'g' + Date.now().toString(36));
    ui.save();
    ui.play(ui.D.start.scene, 'route');
  };

  // ---- title ----
  ui.screens.title = { show: function () {
    var T = ui.D.text, has = !!ui.load(), el = doc.querySelector('[data-scr="title"]');
    el.innerHTML = '<div class="rp-hero">' + ui.D.start.party.map(function (h) { return ui.art.hero[h](); }).join('') + '</div>' +
      '<div class="rp-card rp-titlebox"><h2>' + ui.esc(T.title) + ' <span class="rp-tag">' + ui.esc(T.tag) + '</span></h2>' +
      '<p class="rp-sub">' + ui.esc(T.sub) + '</p><p>' + ui.esc(T.blurb) + '</p></div>' +
      '<div class="rp-row">' + (has ? '<button class="rp-btn go" id="t-cont" type="button">Continue</button>' : '') +
      '<button class="rp-btn' + (has ? '' : ' go') + '" id="t-new" type="button">' + (has ? 'New game' : 'Start') + '</button></div>' +
      '<details class="rp-card rp-help"><summary>How to play</summary>' + T.help.map(function (h) { return '<p>' + ui.esc(h) + '</p>'; }).join('') + '</details>';
    if (has) ui.$('t-cont').onclick = function () { ui.S = ui.load(); ui.resume(); };
    ui.$('t-new').onclick = function () {
      if (has && !root.confirm('Start again? Your saved game will be replaced.')) return;
      ui.newGame();
    };
  } };

  ui.start = function (def) {
    ui.def = def; ui.D = def.data; ui.art = def.art;
    root.addEventListener('og:exit', function () { if (ui.S) ui.save(); });
    root.addEventListener('pagehide', function () { if (ui.S) ui.save(); });
    ui.S = null;
    ui.show('title');
  };
})(typeof window !== 'undefined' ? window : globalThis);
