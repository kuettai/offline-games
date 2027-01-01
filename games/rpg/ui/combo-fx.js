// RPG UI: a short effect on the battle stage each time a combo fires (the drawings: window.RPGComboFxArt, from a
// scenario file such as scenario/star/art/combo-fx.js; a scenario without one gets nothing new).
// - ui/fight-fx.js calls ui.comboFx(e, ev, i) for a combo event, after the combo's burst cut-scene (if any). It
//   resolves true at the effect's hit beat (the damage pops then show while the tail plays out), or false when no
//   effect played (setting off, no drawing, or the round was skipped), so the old combo ring plays instead.
// - Targets: the foes the combo really hit (its own event, then its area events; Nap Time: the foes it sent off).
// - Tap the stage or a foe on it: the round skips (ui.anim.fast) and the effect stops at once.
// - If the stage top is above the screen (small phones), it scrolls into view first and back when the effect ends.
// - Calm (reduced motion or Effects off): one still frame for 0.5 s, no shake.
// - Setting "Combo effects: On / Off" in the Book (localStorage <save key>.prefs, key comboFx), default On.
(function (root) {
  'use strict';
  // Pure rules (node-tested).
  var Rule = {
    on: function (pref) { return pref !== 'off'; },
    // foe uids a combo event at ev[i] covers, the picked one first
    targets: function (ev, i) {
      var e = ev[i], out = [];
      if (e.foe != null) out.push(e.foe);
      for (var j = i + 1; j < ev.length; j++) {
        var x = ev[j];
        if (x.t === 'combo') break;
        if ((x.t === 'area' && x.id === e.id) || (e.sleep && x.t === 'ko' && x.left)) { if (out.indexOf(x.foe) < 0) out.push(x.foe); }
      }
      return out;
    },
    // does an event belong to a combo whose effect already drew it (its look is then skipped)?
    covered: function (e, done) { return !!((e.t === 'area' && done[e.id]) || (e.combo && done[e.combo])); }
  };
  if (typeof module !== 'undefined' && module.exports) { module.exports = Rule; return; }
  var ui = root.RPGUI, doc = root.document;
  ui.comboFxRule = Rule;
  var cv = null, g = null, raf = 0;

  function now() { return root.performance ? root.performance.now() : Date.now(); }
  function box(el, R) { var r = el.getBoundingClientRect(); return { x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height }; }
  function sizeTo(stage) {
    cv = stage.querySelector('canvas.cfx-cv');
    if (!cv) { cv = doc.createElement('canvas'); cv.className = 'cfx-cv'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv); }
    var r = stage.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1);
    cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d);
    g = cv.getContext('2d');
    if (g) g.setTransform(d, 0, 0, d, 0, 0);
    return r;
  }
  function clear(r) { if (g) g.clearRect(-4, -4, r.width + 8, r.height + 8); }
  function shake(stage) { stage.classList.remove('shake'); void stage.offsetWidth; stage.classList.add('shake'); }

  // The effect for combo event e (ev[i] in this round). Resolves true at the hit beat, false if nothing played.
  ui.comboFx = function (e, ev, i) {
    var A = root.RPGComboFxArt, F = A && A.fx[e.id], stage = ui.$ && ui.$('fg-stage');
    if (!F || !stage || !Rule.on(ui.prefs().comboFx) || (ui.anim && ui.anim.fast)) return Promise.resolve(false);
    if (raf) { root.cancelAnimationFrame(raf); raf = 0; }
    // small screens: if the stage top is above the screen, bring the stage into view, and scroll back after
    var sy0 = root.scrollY, moved = false;
    if (stage.getBoundingClientRect().top < 0 && stage.scrollIntoView) { stage.scrollIntoView({ block: 'start' }); moved = root.scrollY !== sy0; }
    function back() { if (moved) { moved = false; root.scrollTo(root.scrollX, sy0); } }
    var R = sizeTo(stage);
    if (!g) return Promise.resolve(false);
    var foes = Rule.targets(ev, i).map(function (u) { return stage.querySelector('[data-foe="' + u + '"]'); }).filter(Boolean).map(function (el) { return box(el, R); });
    var heroes = [], from = [];
    Array.prototype.forEach.call(stage.querySelectorAll('[data-hero]'), function (el) {
      var b = box(el, R);
      if (!el.classList.contains('down')) heroes.push(b);
      if ((e.heroes || []).indexOf(el.getAttribute('data-hero')) >= 0) from.push(b);
    });
    var v = { W: R.width, H: R.height, s: R.width / 390, foes: foes, heroes: heroes, from: from };
    if (ui.fx && ui.fx.banner) ui.fx.banner(ui.D.combos[e.id].name + '!');
    stage.setAttribute('data-cfx', e.id);
    if (ui.calm()) {   // one still, then on
      clear(R); g.save(); F.draw(g, F.still, v); g.restore();
      return new Promise(function (r) { setTimeout(function () { clear(R); stage.removeAttribute('data-cfx'); back(); r(true); }, ui.anim && ui.anim.fast ? 0 : 500); });
    }
    return new Promise(function (resolve) {
      var t0 = now(), hitDone = false, shook = F.shake < 0;
      function end(ok) { clear(R); raf = 0; stage.removeAttribute('data-cfx'); back(); if (!hitDone) { hitDone = true; resolve(ok); } }
      function frame() {
        raf = 0;
        if (ui.anim && ui.anim.fast) return end(true);   // the round was skipped: stop, the pops show at once
        var p = Math.min(1, (now() - t0) / F.len);
        clear(R); g.save(); F.draw(g, p, v); g.restore();
        if (!shook && p >= F.shake) { shook = true; shake(stage); }
        if (!hitDone && p >= F.hit) { hitDone = true; resolve(true); }
        if (p >= 1) return end(true);
        raf = root.requestAnimationFrame(frame);
      }
      raf = root.requestAnimationFrame(frame);
    });
  };

  // The Book's settings card gets a second row.
  var cs = ui.cutSettings, csw = ui.cutSettingsWire;
  if (cs) ui.cutSettings = function () {
    var h = cs(), off = !Rule.on(ui.prefs().comboFx);
    if (!h || !root.RPGComboFxArt) return h;
    return h + '<div class="rp-card rp-pad cs-set" role="group" aria-label="Combo effects"><b>Combo effects</b>' +
      '<button class="rp-btn sm" type="button" data-fxpref="on" aria-pressed="' + !off + '">On</button>' +
      '<button class="rp-btn sm" type="button" data-fxpref="off" aria-pressed="' + off + '">Off</button></div>';
  };
  if (csw) ui.cutSettingsWire = function (el) {
    csw(el);
    Array.prototype.forEach.call(el.querySelectorAll('[data-fxpref]'), function (b) {
      b.onclick = function () {
        var v = b.getAttribute('data-fxpref');
        ui.setPref('comboFx', v);
        Array.prototype.forEach.call(el.querySelectorAll('[data-fxpref]'), function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        ui.toast(v === 'off' ? 'Combo effects are off.' : 'Each combo plays its own effect.');
      };
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
