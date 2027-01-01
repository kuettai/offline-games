// Pip Climb weapon fx (v1.345.0, design offline-apps-design/new-ideas/pipclimb-weapon-fx): one short drawn effect a play,
// from the card you played to the foe portrait (a heal or a block: on your bar), then a mark of its own that fades.
// One fixed canvas over the fight, one rAF loop that sleeps when nothing plays. UI only: it reads where the portrait,
// your bar and the card are, and the event lists the fight UI already builds; it never touches game state, so the
// rules, the sims and the bot do not change. Speed (og.dice.speed.v1, PF.k()): Normal full, Fast half, Off none;
// reduced motion and the app's Effects switch are Off. The number stamps (dice-fx.js) still land at the hit.
// The looks: ui/wfx-looks.js, ui/wfx-looks2.js (helpers ui/wfx-draw.js).
(function () {
  'use strict';
  var cv = document.createElement('canvas'); cv.id = 'wfx-cv'; cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  var g = cv.getContext('2d'), W = 1, H = 1, dpr = 1, defs = {}, order = [], live = [], raf = 0, tail = 0, seedN = 0, played = [];
  function k() { return window.PF ? PF.k() : 0; }
  function fit() {
    W = document.documentElement.clientWidth; H = window.innerHeight; dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  function $(q) { return document.querySelector(q); }
  function box(el) {
    if (!el) return null;
    var r = el.getBoundingClientRect();
    if (!r.width || !r.height) return null;
    return { x: r.left, y: r.top, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  }
  // A box kept inside the screen (4 px in): on a short phone the fight scrolls, and the foe or your bar can sit
  // above the top edge. The look then lands at that edge, right under where the foe is, so it always shows.
  function vis(b) {
    var y = Math.max(4, Math.min(b.y, H - 4 - b.h)) - b.y;
    return y ? { x: b.x, y: b.y + y, w: b.w, h: b.h, cx: b.cx, cy: b.cy + y } : b;
  }
  function sq(b, n) { return { x: b.cx - n / 2, y: b.cy - n / 2, w: n, h: n, cx: b.cx, cy: b.cy }; }
  var fightEl = null;
  function fight() { return fightEl || (fightEl = document.getElementById('fight')); }
  // Where things are, in viewport px. src: the card played (kept above the sticky dice row); o.at 'me': the effect
  // lands on your bar instead (a foe die's Time Bomb, Vesicle), from the portrait.
  function view(d, o) {
    var foe = box($('#fight #foe-art')), me = box($('#fight #me-hpbox'));
    if (!foe || !me) return null;
    foe = vis(foe); me = vis(me);
    var blk = vis(box($('#fight #me-block')) || me), tray = box($('#fight #trayrow')) || box($('#fight #hand'));
    var src = d.src === 'me' ? me : d.src === 'blk' ? blk : d.src === 'foe' ? foe : (o.c != null && box($('#fight .eq[data-c="' + o.c + '"]'))) || me;
    var lim = (tray ? tray.y : H) - 14;
    if (src.cy > lim) src = { x: src.x, y: lim - 10, w: src.w, h: 20, cx: src.cx, cy: lim };
    var v = { W: W, H: H, s: foe.h / 48, foe: foe, row: vis(box($('#fight .foe')) || foe), me: me, blk: blk, src: src };
    if (o.at === 'me') { v.src = foe; v.foe = sq(me, foe.w); }
    return v;
  }
  function shakeXY(now) {
    var x = 0, y = 0;
    live.forEach(function (f) {
      var d = defs[f.id]; if (!d.shake || now < f.t0) return;
      var ms = now - f.t0 - d.hit * f.len; if (ms < 0 || ms > 140) return;
      var a = 3 * (1 - ms / 140), i = Math.floor(ms / 16);
      x += (rnd(i) - 0.5) * 2 * a; y += (rnd(i + 50) - 0.5) * 2 * a;
    });
    return [Math.max(-3, Math.min(3, x)), Math.max(-3, Math.min(3, y))];
  }
  function clear() { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); }
  function frame(now) {
    raf = 0;
    var fe = fight();
    if (!fe || !fe.classList.contains('on')) { skip(); return; }
    clear();
    var sh = shakeXY(now);
    fe.style.transform = sh[0] || sh[1] ? 'translate(' + sh[0].toFixed(1) + 'px,' + sh[1].toFixed(1) + 'px)' : '';
    g.setTransform(dpr, 0, 0, dpr, dpr * sh[0], dpr * sh[1]);
    live = live.filter(function (f) {
      if (now < f.t0) return true;
      var p = Math.min(1, (now - f.t0) / f.len);
      g.save(); try { defs[f.id].draw(g, p, f.v, f); } catch (e) { setTimeout(function () { throw e; }); p = 1; } g.restore();
      return p < 1;
    });
    if (live.length) raf = requestAnimationFrame(frame);
    else { clear(); fe.style.transform = ''; }
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  // One effect. o: { c: the card index, at: 'me', delay: ms at Normal }. Returns when its hit lands, in ms at Normal
  // (post() stamps the numbers then), or 0 when nothing plays (Off, reduced motion, no fight on screen).
  // Many in one turn: each starts when the one before lands; with more in the queue each gets shorter (down to 60%);
  // nothing starts more than 1.6 s out (past that the gaps squeeze, nothing drops). A new play joins the chain.
  function run(id, o) {
    o = o || {};
    var d = defs[id], s = k(), fe = fight();
    if (!d || !s || !fe || !fe.classList.contains('on')) return 0;
    var v = view(d, o); if (!v) return 0;
    var now = performance.now(), n = live.length, len = d.len * s * Math.max(0.6, 1 - 0.07 * n);
    var t0 = Math.max(now + (o.delay || 0) * s, live.length ? tail : 0);
    t0 = Math.min(t0, now + Math.max(0, 1600 * s - len));
    tail = t0 + len * Math.max(d.hit, 0.45);
    live.push({ id: id, t0: t0, len: len, v: v, seed: ++seedN });
    played.push(id); if (played.length > 40) played.shift();
    kick();
    return Math.round((t0 - now + len * d.hit) / s);
  }
  function skip() {
    var had = live.length > 0;
    live = []; tail = 0; if (raf) cancelAnimationFrame(raf); raf = 0; clear();
    var fe = fight(); if (fe && had) fe.style.transform = '';
    return had;
  }

  // ---- Which look a play gets (the design's table; other attack cards take their family's look) ----
  var CARD = { sword: 'sword', dual: 'dual', long: 'long', fire: 'fire', short: 'short', longbow: 'longbow', cross: 'cross', acid: 'acid',
    mace: 'mace', bash: 'bash', tower: 'tower', spiked: 'spiked', bomb: 'bomb', hands: 'hands',
    spark: 'jolt', ujolt: 'jolt', arc: 'arc', overload: 'arc', siphon: 'arc', fireball: 'fireball', lance: 'lance', shatter: 'lance' };
  var FAM = {
    sword: ['daggers', 'spite', 'sstrike', 'stair', 'forkaxe', 'spear', 'eight', 'retaliate', 'shapestrike'],
    short: ['bow', 'quick', 'volley', 'magic', 'sling', 'snag', 'prey', 'wear', 'burr', 'ladder', 'higharrow', 'forked'],
    fire: ['fan', 'torch', 'firearrow', 'coalspill', 'flarecut', 'hotguard', 'nettle'],
    mace: ['hammer', 'blow2', 'stagram', 'spikebash', 'hoofstorm', 'roottap'],
    claw: ['claw', 'fang'], jolt: ['moon'], spiked: ['thorns', 'bramble']
  };
  Object.keys(FAM).forEach(function (l) { FAM[l].forEach(function (id) { if (!CARD[id]) CARD[id] = l; }); });
  var WELL = { oak: 'arc', firestaff: 'fireball', rune: 'lance', storm: 'jolt' }, BEAST = { bear: 'claw', wolf: 'wolf', wyvern: 'wyvern', owl: 'claw' };
  var BOX = ['sword', 'short', 'block', 'arc'];   // the Armsmaster's four pages, for a form with no look of its own
  function has(ev, re) { return ev.some(function (e) { return re.test(e.k); }); }
  // The look for a play of card gc (as it was before the play; ev: its events). The Armsmaster's form plays its own look (its id); a Druid claw
  // follows the beast (s.weapon); a spell with no look of its own takes its well's. Util cards get none.
  function look(s, gc, ev) {
    var id = gc && gc.id;
    if (!id) return null;
    if (has(ev, /^transform$/)) return ev.some(function (e) { return e.k === 'transform' && e.owl; }) ? 'owl' : null;
    var hit = has(ev, /^(dmg|burned)$/) || (has(ev, /^burn$/) && CARD[id] === 'fire');
    if (id === 'claw' && hit) return BEAST[s.weapon] || 'claw';
    if (id === 'tower' || id === 'spiked') return has(ev, /^(block|thorns|dmg)$/) ? CARD[id] : null;
    if (hit) return CARD[id] || (gc.box != null ? BOX[gc.box] : null) || (WELL[s.weapon] && window.D && D.card(gc).spell ? WELL[s.weapon] : null) || 'sword';
    if (has(ev, /^heal$/)) return 'heal';
    if (has(ev, /^(block|aura)$/)) return 'block';
    return null;
  }
  // A play (place() or cast() in ui/play.js) of card gc from slot c: its look. Returns the hit time (ms at Normal) or 0.
  function play(s, gc, c, ev) { var id = look(s, gc, ev || []); return id ? run(id, { c: c }) : 0; }

  // A tap, Space, Enter or Esc while effects play ends them now. A tap on a die, a card or a button still does its
  // job (the player never waits: the next play joins the chain). The foe turn's skip (dice-fx.js) clears them too.
  window.addEventListener('pointerdown', function (e) {
    if (!live.length) return;
    if (e.defaultPrevented || !(e.target.closest && e.target.closest('.die, .kdie, .eq, button, [data-kz]'))) skip();   // prevented: the foe turn's skip took it
  }, true);
  window.addEventListener('keydown', function (e) {
    if (!live.length) return;
    var t = document.activeElement, act = t && t.closest && t.closest('.die, .kdie, .eq, button');
    if (e.defaultPrevented || e.key === 'Escape' || ((e.key === 'Enter' || e.key === ' ') && !act)) skip();
  }, true);
  if (window.PF && PF.skip) { var pfSkip = PF.skip; PF.skip = function () { skip(); return pfSkip.apply(this, arguments); }; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) skip(); });
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (mq && mq.addEventListener) mq.addEventListener('change', function () { if (mq.matches) skip(); });
  window.addEventListener('resize', fit);
  fit();
  function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  // A frame p of look id, drawn into a new canvas with an m px margin round the screen (what would be cut lands in
  // the margin): the e2e's 320 check.
  function render(id, p, m, o) {
    var d = defs[id], v = d && view(d, o || {}); if (!v) return null;
    var c = document.createElement('canvas'); c.width = W + 2 * m; c.height = H + 2 * m;
    var x = c.getContext('2d'); x.translate(m, m); x.save(); d.draw(x, p, v, { seed: 0 }); x.restore();
    return c;
  }
  // One still frame p of look id on the fight canvas (the e2e's shots); the next play or a skip clears it.
  function still(id, p, o) {
    var d = defs[id], v = d && view(d, o || {}); if (!v) return false;
    skip(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.save(); d.draw(g, p, v, { seed: 0 }); g.restore();
    return true;
  }
  window.WFX = {
    add: function (id, d) { if (d.hit == null) d.hit = 0.4; if (!defs[id]) order.push(id); defs[id] = d; },
    def: function (id) { return defs[id]; }, ids: function () { return order.slice(); },
    run: run, play: play, look: look, skip: skip, render: render, still: still, rnd: rnd, canvas: cv,
    busy: function () { return live.length > 0; }, played: function () { return played.slice(); }
  };
})();
