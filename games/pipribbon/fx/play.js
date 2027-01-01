// Pip Ember & Ribbon move effects: plays each hero move's own drawing (fx/moves-*.js, window.RPGRibbonMoveFx) on the
// fight stage in place of the 8 shared looks (games/rpg/ui/fight-anim.js). Ribbon page only: it wraps three calls at
// load time, so Pip Star Crew and Knights24 never see it.
// - RPG.actLook(D, e): unchanged result; it only notes the event being played (fight-fx calls it just before play).
// - RPGUI.anim.play(o): when that event is a Ribbon move or state with a drawing, draw it on its own canvas and call
//   o.hit() at the drawing's hit beat (pops, HP bars and the log land then). Anything else: the shared look, after
//   the running drawing's ending has been seen. One cast = one drawing: the later hits of a multi-hit move, and the
//   other foes or heroes of an all-foe / party move, show only their pops.
// - RPGUI.fx.play(ev, b): the round ends after the last drawing ends (and the stage scrolls back if it was moved).
// - RPGUI.anim.skip(): a tap on the stage stops the drawing at once.
// Calm (reduced motion or Effects off, ui.calm()): one still frame for 0.5 s, no shake; the numbers still show.
// Reads no rules, changes no state.
(function (root) {
  'use strict';
  var SLOT = { soren: 0, lila: 1, dob: 2, bram: 3, queen: 3 };                 // the fx hero slots (GUIDE 7)
  var PLAIN = { soren: 'hit_soren', lila: 'hit_lila', dob: 'hit_dob', bram: 'hit_bram' };
  var ROW = { emberarc: 1, galespin: 1, icechorus: 1, dawnlight: 1 };
  var PARTY = { encore: 1, lullaby: 1, wallup: 1, lastwall: 1 };
  var TO = { 'hero:0': 0, 'hero:1': 1, 'hero:2': 2, 'hero:3': 3 };
  var STATE = { daze: 'bind', burn: 'burn', soot: 'soot' };
  // Pure rules (node-tested): the drawing for one event, given the ids that have one.
  // Returns null or { id, key, hero, steps, foe (uid) | ally (hero id) | row | party }.
  function Rules() {
    var R = { steps: {}, pass: {}, last: '', weak: {} };
    R.reset = function () { R.steps = {}; R.pass = {}; R.last = ''; R.weak = {}; };
    R.pick = function (e, has) {
      if (!e || !e.t) return null;
      var t = e.t, id = null, o = null;
      if (t === 'steps' || t === 'surge') R.steps[e.hero] = e.n;
      if (t === 'pass') { R.pass[e.hero] = e.target; return null; }
      if (t === 'hit') { id = e.tech || PLAIN[e.hero]; if (id && has(id)) o = { foe: e.foe }; }
      else if (t === 'tech') { id = e.tech; if (has(id)) o = ROW[id] ? { row: true, foe: e.foe } : { foe: e.foe }; }
      else if (t === 'heal' || t === 'buff' || t === 'calm') { id = e.tech; if (id && has(id)) o = PARTY[id] ? { party: true } : { ally: e.target }; }
      else if (t === 'cheer' && e.hero === 'wes' && e.foe != null) { id = 'lamptoss'; if (has(id)) o = { foe: e.foe }; }
      if (o) {
        var key = e.hero + '|' + id;
        o.id = id; o.hero = e.hero; o.key = key;
        if (id === 'passbeat') o.ally = R.pass[e.hero] || e.hero;
        if (key === R.last) { o.follow = true; return o; }
        R.last = key; o.steps = R.steps[e.hero] || 0; delete R.steps[e.hero];
        return o;
      }
      // state layers: drawn on their own, never part of a cast
      if (t === 'surge' && has('surge') && SLOT[e.hero] === 0) return { id: 'surge', hero: e.hero, ally: e.hero, steps: e.n, key: 'surge' };
      if (t === 'status' && STATE[e.status] && has(STATE[e.status])) {
        var st = { id: STATE[e.status], hero: e.from || '', steps: 0, key: 'st' };
        if (e.foe != null) st.foe = e.foe; else st.on = e.hero;
        return st;
      }
      if (t === 'knot' && e.hero && has('weakhit') && !R.weak[R.last]) { R.weak[R.last] = true; return { id: 'weakhit', hero: e.hero, foe: e.foe, steps: 0, key: 'weak' }; }
      return null;
    };
    return R;
  }
  var api = { Rules: Rules, SLOT: SLOT, TO: TO };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }

  var RPG = root.RPG, ui = root.RPGUI, doc = root.document, M = root.RPGRibbonMoveFx;
  if (!RPG || !ui || !ui.anim || !ui.fx || !M || !M.fx) return;
  var rules = Rules(), job = null, tail = Promise.resolve(), stop = null, sy0 = null;
  var A = ui.anim, oLook = RPG.actLook, oPlay = A.play, oSkip = A.skip, oRound = ui.fx.play;
  function has(id) { return !!M.fx[id]; }
  function now() { return root.performance ? root.performance.now() : Date.now(); }

  RPG.actLook = function (D, e) { job = rules.pick(e, has); return oLook.apply(this, arguments); };

  // ---- stage boxes (the same boxes the approved fx.html measured) ----
  function box(x, y, w, h) { return { x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2 }; }
  function span(L) {
    if (!L.length) return box(0, 0, 0, 0);
    var l = Math.min.apply(null, L.map(function (b) { return b.x; })), t = Math.min.apply(null, L.map(function (b) { return b.y; }));
    var r = Math.max.apply(null, L.map(function (b) { return b.x + b.w; })), d = Math.max.apply(null, L.map(function (b) { return b.y + b.h; }));
    return box(l, t, r - l, d - t);
  }
  function view(stage, j) {
    var R = stage.getBoundingClientRect(), W = stage.clientWidth, H = stage.clientHeight;
    function rel(el) { var r = el.getBoundingClientRect(); return box(r.left - R.left, r.top - R.top, r.width, r.height); }
    function heroBox(el) { var r = el.getBoundingClientRect(), top = r.top - R.top; return box(r.left - R.left, top, r.width, Math.max(1, Math.min(H, r.bottom - R.top) - top)); }
    var fe = Array.prototype.slice.call(stage.querySelectorAll('.fg-foe')), foes = [], live = [], aim = -1;
    fe.forEach(function (el) {
      var b = rel(el.querySelector('svg') || el);
      if (j.foe != null && el.getAttribute('data-foe') === String(j.foe)) aim = foes.length;
      foes.push(b);
      if (!el.classList.contains('down') && !el.classList.contains('gone')) live.push(b);
    });
    var he = {}, hs = Array.prototype.map.call(stage.querySelectorAll('.fg-hero'), function (el) { var b = heroBox(el); he[el.getAttribute('data-hero')] = b; return b; });
    if (!hs.length) return null;
    if (j.on != null) { if (!he[j.on]) return null; foes = [he[j.on]]; aim = 0; }   // a state on a hero: drawn on that hero
    else if (j.row) aim = foes.length >> 1;
    else if (j.foe != null && aim < 0) return null;
    if (j.id === 'lamptoss' && aim > 0) { foes.unshift(foes.splice(aim, 1)[0]); aim = 0; }   // its drawing aims at foes[0]
    if (aim < 0) aim = foes.length >> 1;
    var me = he[j.hero] || hs[0], slots = [];
    for (var i = 0; i < 4; i++) {
      var id = Object.keys(he).filter(function (h) { return SLOT[h] === i; })[0];
      slots[i] = id ? he[id] : me;
    }
    if (SLOT[j.hero] != null) slots[SLOT[j.hero]] = me;
    var D = M.fx[j.id], to = D && TO[D.target];
    if (j.ally != null && to != null) slots[to] = he[j.ally] || me;
    return { s: W / 390, W: W, H: H, gy: H * 230 / 330, calm: ui.calm(), foes: foes, row: span(live.length ? live : foes), heroes: slots,
      party: span(hs), things: [span(hs)], stage: box(0, 0, W, H), steps: Math.max(0, Math.min(3, j.steps | 0)), aim: aim };
  }

  // ---- the canvas (z 3, before the pops layer so numbers stay on top) ----
  function canvas(stage) {
    var cv = stage.querySelector('canvas.rfx-cv');
    if (!cv) {
      cv = doc.createElement('canvas'); cv.className = 'rfx-cv'; cv.setAttribute('aria-hidden', 'true');
      cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
      stage.insertBefore(cv, stage.querySelector('.fg-fx'));
    }
    var d = Math.min(2, root.devicePixelRatio || 1);
    cv.width = Math.max(1, Math.round(stage.clientWidth * d)); cv.height = Math.max(1, Math.round(stage.clientHeight * d));
    return { cv: cv, g: cv.getContext('2d'), d: d };
  }
  // the fx.html shake: 150 ms after the hit, 3s px, the stage layers and the drawing move together
  function shakeXY(F, p, s) {
    if (!F.shake) return [0, 0];
    var ms = (p - (F.hit || 0.5)) * F.len;
    if (ms < 0 || ms > 150) return [0, 0];
    var k = 1 - ms / 150, amp = 3 * s * k, f = Math.floor(ms / 16);
    var r = function (i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
    return [(r(f) - 0.5) * 2 * amp, (r(f + 50) - 0.5) * 2 * amp];
  }
  function layers(stage, sh) {
    var tr = sh[0] || sh[1] ? 'translate(' + sh[0].toFixed(2) + 'px,' + sh[1].toFixed(2) + 'px)' : '';
    ['.fg-bg', '.fg-foes', '.fg-heroes'].forEach(function (q) { var e = stage.querySelector(q); if (e) e.style.transform = tr; });
  }
  function paint(c, F, p, v, sh) {
    c.g.setTransform(1, 0, 0, 1, 0, 0); c.g.clearRect(0, 0, c.cv.width, c.cv.height);
    if (F == null) return;
    c.g.setTransform(c.d, 0, 0, c.d, c.d * sh[0], c.d * sh[1]);
    c.g.save(); F.draw(c.g, p, p * F.len / 1000, v); c.g.restore();
  }
  // Draw job j; resolves at its hit beat; `tail` resolves when it has ended.
  function draw(j, o) {
    var stage = A.stage || doc.getElementById('fg-stage'), F = M.fx[j.id], v = stage && view(stage, j);
    if (!v) return null;
    var c = canvas(stage);
    if (!c.g) return null;
    if (sy0 == null && stage.getBoundingClientRect().top < 0 && stage.scrollIntoView) { sy0 = root.scrollY; stage.scrollIntoView({ block: 'start' }); }
    stage.setAttribute('data-rfx', j.id);
    var hitDone = false, ended = false, raf = 0, timer = 0, t0 = now(), onEnd, onHit = function () {};
    function hit() { if (!hitDone) { hitDone = true; if (o.hit) o.hit(); } onHit(); }
    function end() {
      if (ended) return; ended = true;
      if (raf) root.cancelAnimationFrame(raf); if (timer) clearTimeout(timer);
      paint(c, null); layers(stage, [0, 0]); stage.removeAttribute('data-rfx'); stop = null; hit(); onEnd();
    }
    tail = new Promise(function (r) { onEnd = r; });
    stop = end;
    if (ui.calm()) {   // one still, then clear
      paint(c, F, F.still != null ? F.still : F.hit, v, [0, 0]); hit();
      timer = setTimeout(end, 500);
      return Promise.resolve();
    }
    return new Promise(function (resolve) {
      onHit = resolve;   // at the hit beat, or at once when the drawing is stopped (a tap skips the round)
      function frame() {
        raf = 0;
        if (A.fast) return end();
        var p = Math.min(1, (now() - t0) / F.len), sh = shakeXY(F, p, v.s);
        layers(stage, sh); paint(c, F, p, v, sh);
        if (p >= F.hit) hit();
        if (p >= 1) return end();
        raf = root.requestAnimationFrame(frame);
      }
      raf = root.requestAnimationFrame(frame);
    });
  }

  A.play = function (o) {
    var j = job; job = null;
    if (j && j.follow) { if (o.hit) o.hit(); return Promise.resolve(); }   // the rest of a cast: its pop only
    if (A.fast) return oPlay.call(A, o);
    var self = this;
    return tail.then(function () {
      if (A.fast) return oPlay.call(self, o);
      var p = j && has(j.id) ? draw(j, o) : null;
      return p || oPlay.call(self, o);
    });
  };
  A.skip = function () { var r = oSkip.apply(this, arguments); if (stop) stop(); return r; };
  ui.fx.play = function (ev, b) {
    rules.reset(); job = null;
    return oRound.call(this, ev, b).then(function () { return tail; }).then(function () {
      if (sy0 != null) { root.scrollTo(root.scrollX, sy0); sy0 = null; }
    });
  };
  ui.moveFx = { rules: rules, has: has };
})(typeof window !== 'undefined' ? window : globalThis);
