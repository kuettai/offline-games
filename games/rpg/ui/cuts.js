// RPG UI: plays cut-scenes (ui/cut-player.js, scene data in scenario/<x>/cuts/*.js) over the game in a navy overlay.
// - Story: a scene with `cut: 'id'` plays that cut-scene before its comic panels (ui/story-player.js calls ui.cutPlay).
// - Combos: the combo's manga burst `combo_<combo id>` plays when the combo is first unlocked (a scene's gives.book, or
//   the first use in a fight). "Combo scenes: First time only" (default since v1.339.0: each use now plays the
//   combo's own small effect, ui/combo-fx.js) plays it once; "Always" plays it on every use. The setting is a preference (localStorage <save key>.prefs), shown in the Book when combos are on.
// - Seen flag: S.cuts[id] = true when a cut-scene ends or is skipped. Tap, Enter, Space or Escape skips.
// - Calm (reduced motion or Effects off): stills, tap for the next; a combo shows one still and moves on by itself.
(function (root) {
  'use strict';
  // Pure rule (node-tested): does a combo burst play? Only while not seen yet, unless pref is 'always'.
  var Rule = { combo: function (pref, seen) { return !seen || pref === 'always'; } };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Rule; return; }
  var ui = root.RPGUI, doc = root.document, RPG = root.RPG;
  ui.cutRule = Rule;

  ui.prefs = function () {
    var p = null;
    try { p = JSON.parse(localStorage.getItem(ui.key() + '.prefs') || 'null'); } catch (e) { p = null; }
    return p && typeof p === 'object' ? p : {};
  };
  ui.setPref = function (k, v) {
    var p = ui.prefs(); p[k] = v;
    try { localStorage.setItem(ui.key() + '.prefs', JSON.stringify(p)); } catch (e) { /* storage off: this visit only */ }
  };
  function scene(id) { return root.RPGCutScenes && root.RPGCutScenes[id]; }
  function seen(id) { return !!(ui.S && ui.S.cuts && ui.S.cuts[id]); }
  function mark(id) { if (!ui.S) return; ui.S.cuts = ui.S.cuts || {}; ui.S.cuts[id] = true; ui.save(); }

  // Play cut-scene `id`, then call done(). No scene by that id: done() at once.
  ui.cutPlay = function (id, done, o) {
    var S = scene(id);
    if (!S || !root.RPGCut) return done && done();
    o = o || {};
    if (ui.art) root.RPGCut.artRoot = ui.art;
    var calm = ui.calm(), back = doc.activeElement, ended = false, autoT = 0;
    var wrap = doc.createElement('div'); wrap.className = 'cs-wrap';
    wrap.innerHTML = '<div class="cs-fit"><div class="cs-stage' + (S.style === 'stop' ? ' stop' : '') + (calm ? ' calm' : '') + '" tabindex="0" role="img" aria-label="' + ui.esc(S.aria || S.id) + '"></div>' +
      '<span class="cs-skip" aria-hidden="true">Tap to skip</span><span class="cs-still" aria-hidden="true"></span></div>';
    doc.body.appendChild(wrap);
    var fit = wrap.firstChild, stage = fit.firstChild, still = fit.lastChild;
    function size() {
      var s = Math.min(1, (root.innerWidth - 16) / 390, (root.innerHeight - 16) / 693);
      stage.style.setProperty('--cs-s', s); fit.style.width = Math.round(390 * s) + 'px'; fit.style.height = Math.round(693 * s) + 'px';
    }
    size(); root.addEventListener('resize', size);
    if (S.style === 'stop') stage.style.setProperty('--grainimg', root.RPGCut.grain(doc));
    var stills = o.oneStill && calm ? { stills: [S.stills[S.stills.length - 1]] } : null;
    var P = root.RPGCut.play(stage, stills ? Object.assign({}, S, stills) : S, { style: S.style || 'anime', onEnd: finish,
      onStill: function (i, n) { still.textContent = n > 1 ? 'Still ' + (i + 1) + ' of ' + n + ' · tap' : 'Tap to go on'; } });
    stage.insertBefore(stage.querySelector('.cs-in'), stage.firstChild);
    function finish() {
      if (ended) return; ended = true;
      clearTimeout(autoT); P.stop(); root.removeEventListener('resize', size);
      mark(id); wrap.remove();
      if (back && back.focus && doc.contains(back)) try { back.focus({ preventScroll: true }); } catch (e) { /* gone */ }
      if (done) done();
    }
    function tap(e) { if (e) { e.preventDefault(); e.stopPropagation(); } if (!ended && !P.tap(calm)) finish(); }
    wrap.addEventListener('click', tap);
    stage.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') tap(e); });
    P.start(calm);
    if (calm && stills) autoT = setTimeout(finish, 1800);
    try { stage.focus({ preventScroll: true }); } catch (e) { /* old browser */ }
    ui.cutNow = { id: id, tap: tap, end: finish };
    return P;
  };

  // A combo's burst, as a promise (the fight waits for it before the combo's hit).
  ui.comboCut = function (cid) {
    var id = 'combo_' + cid;
    if (!scene(id) || !Rule.combo(ui.prefs().combo, seen(id))) return Promise.resolve();
    return new Promise(function (r) { ui.cutPlay(id, r, { oneStill: true }); });
  };
  // A scene that unlocks combos (gives.book) plays each new combo's burst after its panels, once.
  var after = ui.afterScene;
  ui.afterScene = function (sid) {
    var sc = ui.D.scenes[sid], book = (sc && sc.gives && sc.gives.book) || [];
    var todo = book.filter(function (c) { return !ui.S.book[c] && scene('combo_' + c) && !seen('combo_' + c); });
    (function next() {
      if (!todo.length) return after(sid);
      ui.cutPlay('combo_' + todo.shift(), next, { oneStill: true });
    })();
  };

  // The Book's settings card (only when the scenario has combos).
  ui.cutSettings = function () {
    if (!RPG.combosOn(ui.D)) return '';
    var first = ui.prefs().combo !== 'always';
    return '<h3 class="rp-h">Settings</h3><div class="rp-card rp-pad cs-set" role="group" aria-label="Combo scenes"><b>Combo scenes</b>' +
      '<button class="rp-btn sm" type="button" data-cutpref="always" aria-pressed="' + !first + '">Always</button>' +
      '<button class="rp-btn sm" type="button" data-cutpref="first" aria-pressed="' + first + '">First time only</button></div>';
  };
  ui.cutSettingsWire = function (el) {
    Array.prototype.forEach.call(el.querySelectorAll('[data-cutpref]'), function (b) {
      b.onclick = function () {
        ui.setPref('combo', b.getAttribute('data-cutpref'));
        Array.prototype.forEach.call(el.querySelectorAll('[data-cutpref]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        ui.toast(b.getAttribute('data-cutpref') === 'first' ? 'Combo scenes play the first time only.' : 'Combo scenes play every time.');
      };
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
