// Pip Farm scene (v1.205.0): the sky canvas (time of day from the clock, weather from the date), the buildings that are
// buttons (Board -> Today, Barn -> Shop, Stall -> Seed stall, Mail -> Trade), the guards on the headland at their level,
// the fence level, and the storm's big Cover button. Reads the state; buys nothing. Hooks: P.ui.on (pipfarm-ui.js).
// The sky is drawn only when its band, the weather or the size changes: nothing moves while the farm is idle.
(function () {
  'use strict';
  var P = PipFarm, U = P.ui, A = window.PipFarmArt, E = P.events, Q = P.quests;
  var $ = function (id) { return document.getElementById(id); };
  var skyCv = $('sky'), farm = $('farm'), cover = $('ev-cover'), go = $('ev-go');
  var scare = $('g-scare'), barrel = $('g-barrel'), water = $('g-water'), head = $('headland');
  var bBoard = $('b-board-n'), bDot = $('b-barn-dot'), bStall = $('b-stall-n'), bMail = $('b-mail-u'), bMailBtn = $('b-mail');
  var skyKey = '', LV = ['not yet', 'Lv 1', 'Lv 2', 'Lv 3'];

  function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function setAttr(el, k, v) { if (el && el.getAttribute(k) !== v) el.setAttribute(k, v); }

  // ---- the sky ----
  function drawSky(force) {
    var r = skyCv.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (!w || !h) return;
    var b = A.band(new Date().getHours()), wx = U.s.wx || 'calm', dpr = Math.min(2, window.devicePixelRatio || 1);
    var lk = (document.documentElement.className.match(/\blk-field-(\w+)/) || [])[1] || 'meadow';   // v1.346.0: the field look
    var k = [w, h, dpr, b, wx, lk].join(',');
    if (k === skyKey && !force) return;
    skyKey = k;
    skyCv.width = Math.round(w * dpr); skyCv.height = Math.round(h * dpr);
    var g = skyCv.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round';
    A.sky(g, w, h, b, wx, lk);
    skyCv.dataset.band = b;
  }

  // ---- buildings ----
  function drawBuildings() {
    var s = U.s, day = U.today();
    setText(bBoard, s.dq.list.length ? s.dq.done.length + '/' + s.dq.list.length : '');
    setText(bStall, String(s.gold));
    var shop = P.UPGRADES.some(function (u) { var c = P.price(s, u.id); return c != null && s.pips >= c; });
    if (bDot.hidden === shop) bDot.hidden = !shop;
    var mail = P.TRADES.some(function (t) { return P.canTrade(s, t.id, day); });
    setAttr(bMail, 'href', mail ? '#pf-mail-up' : '#pf-mail');
    setAttr(bMailBtn, 'aria-label', 'Mail: trade pips for gifts' + (mail ? ' (a trade is ready)' : ''));
    setAttr($('b-barn'), 'aria-label', 'Barn: the shop' + (shop ? ' (something to buy)' : ''));
    setAttr($('b-board'), 'aria-label', 'Board: today\u2019s quests, ' + s.dq.done.length + ' of ' + s.dq.list.length + ' done');
    setAttr($('b-stall'), 'aria-label', 'Stall: the seed stall, ' + s.gold + ' Gold ' + (s.gold === 1 ? 'seed' : 'seeds'));
  }
  document.querySelector('.yard').addEventListener('click', function (e) {
    var b = e.target.closest('button[data-go]');
    if (!b) return;
    var sec = $(b.dataset.go), h = sec && sec.querySelector('h2');
    if (!sec) return;
    if (sec.tagName === 'DETAILS') sec.open = true;
    sec.scrollIntoView({ behavior: U.reduced ? 'auto' : 'smooth', block: 'start' });
    if (h) { h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
  });

  // ---- guards and fence ----
  function drawGuards() {
    var s = U.s, open = s.lv.auto >= 1 && P.nDice(s) + s.flat >= E.MIN_DICE, g = s.guard;
    setAttr(farm, 'data-fence', String(g.fence));
    scare.toggleAttribute('hidden', !open && !g.scare);   // an SVG element has no .hidden property
    scare.style.setProperty('--lv', String(g.scare));
    setAttr(scare.querySelector('use'), 'href', g.scare ? (g.scare >= P.props.BY.coat.at ? '#pf-scare2' : '#pf-scare') : '#pf-post');   // v1.221.0: the coat
    water.toggleAttribute('hidden', !g.barrel);
    barrel.style.setProperty('--lv', String(g.barrel));
    setAttr(barrel.querySelector('use'), 'href', g.barrel >= 3 ? '#pf-barrel3' : '#pf-barrel');
    var things = P.props.props(s).map(function (p) { return p.name; });   // v1.221.0: the farm things (ui/props.js)
    setAttr(head, 'aria-label', 'Guards: Scarecrow ' + LV[g.scare] + ', Fence ' + LV[g.fence] + ', Rain barrel ' + LV[g.barrel] + '.' +
      (things.length ? ' On the farm: ' + things.join(', ') + '.' : ''));
  }
  function wobble(id) {
    var el = id === 'scare' ? scare : id === 'barrel' ? barrel : null;
    if (!el || U.reduced) return;
    el.classList.remove('g-on'); void el.getBoundingClientRect(); el.classList.add('g-on');
  }

  // ---- the storm's Cover button ----
  function drawCover() {
    var rt = P.evUi && P.evUi.rt, c = rt && rt.cur, on = !!(c && c.kind === 'storm');
    if (cover.hidden === on) cover.hidden = !on;
    if (on) setText(cover.querySelector('b'), Math.max(0, Math.ceil(c.left / 1000)) + ' s');
  }
  cover.addEventListener('click', function () { go.click(); });

  // ---- hooks ----
  U.on('draw', function () { drawSky(false); drawBuildings(); drawGuards(); drawCover(); });
  ['roll', 'trade', 'buy', 'stop', 'packet', 'collect'].forEach(function (n) { U.on(n, function () { drawBuildings(); }); });
  U.on('field', drawCover);
  U.on('tick', function () { drawCover(); if (new Date().getSeconds() < 1) drawSky(false); });
  U.on('evout', function (o) { if (o.type === 'guarded') wobble(o.kind.guard); drawCover(); });
  window.addEventListener('resize', function () { drawSky(false); P.plots.forget(); });
  P.scene = { drawSky: drawSky, drawBuildings: drawBuildings, drawGuards: drawGuards };
})();
