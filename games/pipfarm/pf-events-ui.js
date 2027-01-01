// Pip Farm events UI (v1.189.0): warnings on the plots, the bar under the field (a button does the same as a tap, for
// keys and screen readers), guards and Rebuild in the Guards section, and the Farm events On/Off switch (How to play).
// Logic: pf-events.js. Hooks: P.ui.on (pipfarm-ui.js). v1.205.0: the plot gets warn / rest / weedy / flat classes, and
// every outcome (warn, hit, guarded, stopped, miss) is emitted as 'evout' (o) for the scene and fx (ui/fx.js).
(function () {
  'use strict';
  var P = PipFarm, E = P.events, U = P.ui;
  var $ = function (id) { return document.getElementById(id); };
  var bar = $('ev-bar'), text = $('ev-text'), go = $('ev-go'), field = $('field');
  var sec = $('guards-sec'), list = $('guards'), note = $('gd-note'), sw = $('ev-on');
  var rt = null, lastSec = -1, slow = 0;
  var ICON = {
    crows: '<path d="M2 12q4-7 8-1q4-6 8 0"/><path d="M12 15q3-4 6 0q3-3 5 1" opacity=".6"/>',
    mole: '<path d="M4 18q8-10 16 0z"/><circle cx="12" cy="13" r="1.5" fill="currentColor"/>',
    weeds: '<path d="M12 20v-9M12 13q-5-1-6-6q5 0 6 6M12 11q4-1 5-5q-5 0-5 5"/>',
    storm: '<path d="M6 15h11a4 4 0 0 0 0-8 6 6 0 0 0-11 1 3.5 3.5 0 0 0 0 7z"/><path d="m12 15-2 4h3l-2 4"/>'
  };
  function icon(id) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[id] + '</svg>'; }
  function rng() { return Math.random(); }
  function s() { return U.s; }
  function day() { return U.today(); }
  function fresh() { rt = E.start(s(), rng); }
  function plotName(i) { return 'plot ' + (i + 1); }
  function plotsName(c) { return c.plots.length === 1 ? plotName(c.plots[0]) : 'plots ' + c.plots.map(function (i) { return i + 1; }).join(' and '); }

  // ---- the warning: plot badges and the bar ----
  function decorate() {
    if (!rt) return;
    var S = s(), plots = field.children, c = rt.cur, n = P.nDice(S);
    if (c && c.plots) c.plots.forEach(function (i) {
      var p = plots[i]; if (!p) return;
      var d = p.querySelector('.die'); if (d) d.classList.add('warn');
      var k = E.KIND[c.kind], need = k.taps - (c.hits[i] || 0);
      if (need <= 0) { if (d) d.classList.remove('warn'); return; }
      p.classList.add('warn');
      p.insertAdjacentHTML('afterbegin', '<span class="ev-tag" data-ev="' + k.id + '" aria-hidden="true">' + k.name + (k.taps > 1 ? ' x' + need : '') + ' <b>' + secs() + '</b></span>');
    });
    rt.rests.forEach(function (x) {
      var p = plots[x.i], d = p && p.querySelector('.die');
      if (!d) return;
      d.classList.add(x.f ? 'weedy' : 'rest'); p.classList.add(x.f ? 'weedy' : 'rest');
      p.insertAdjacentHTML('beforeend', '<span class="rest-tag" aria-hidden="true">' + (x.f ? 'weedy' : 'rests') + ' ' + Math.max(1, Math.ceil((x.until - rt.clock) / 60000)) + ' min</span>');
    });
    for (var j = 0; j < Math.min(S.flat, P.MAX_DICE - n); j++) {
      var g = plots[n + j] && plots[n + j].querySelector('.gap');
      if (g) { g.classList.add('flat'); g.textContent = 'flat'; g.parentNode.classList.add('flat'); }
    }
    if (rt.rests.length || S.flat) field.setAttribute('aria-label', field.getAttribute('aria-label') +
      (rt.rests.length ? ' ' + rt.rests.length + ' resting.' : '') + (S.flat ? ' ' + S.flat + ' flattened: Rebuild in Guards.' : ''));
  }
  function secs() { return rt && rt.cur ? Math.max(0, Math.ceil(rt.cur.left / 1000)) + ' s' : ''; }
  function drawBar() {
    var c = rt && rt.cur;
    bar.hidden = !c;
    document.body.classList.toggle('pf-ev', !!c);
    if (!c) { lastSec = -1; return; }
    bar.style.top = ($('wrap').offsetTop + 4) + 'px';   // used on short phones only, where the sign floats over the sky (css/scene.css)
    var k = E.KIND[c.kind], t = E.nextTarget(rt);
    var what = k.id === 'storm' ? 'A storm is coming. Tap Cover to cover the field.' :
      k.id === 'mole' ? 'A mole! Tap ' + plotName(c.plots[0]) + ' twice.' :
      k.id === 'weeds' ? 'Weeds! Tap ' + plotsName(c) + ' to pull them.' : 'Crows! Tap ' + plotName(c.plots[0]) + ' to shoo them.';
    text.innerHTML = icon(k.id) + '<span>' + what + '</span> <b class="ev-t" aria-hidden="true">' + secs() + '</b>';
    go.dataset.ev = k.id;
    go.textContent = k.id === 'storm' ? 'Cover' : (k.id === 'mole' ? 'Dig at ' : k.id === 'weeds' ? 'Pull at ' : 'Shoo at ') + plotName(t);
    lastSec = Math.ceil(c.left / 1000);
  }
  function tickBar() {
    if (!rt || !rt.cur) return;
    var n = Math.ceil(rt.cur.left / 1000);
    if (n === lastSec) return;
    lastSec = n;
    var t = bar.querySelector('.ev-t'); if (t) t.textContent = secs();
    field.querySelectorAll('.ev-tag b').forEach(function (b) { b.textContent = secs(); });
  }

  // ---- outcomes ----
  function after(redraw) {
    if (redraw) U.drawAll(); else { U.drawTop(); U.refreshShop(); U.drawTrade(); U.drawField(false); drawGuards(); }
    drawBar();
    U.save();
  }
  function acorn(r) { return '+' + r.acorns + (r.acorns === 1 ? ' acorn' : ' acorns') + ' (' + s().acorns + ' of ' + E.ACORN_GOLD + ')' + (r.gold ? ', +1 Gold seed' : ''); }
  function handle(outs) {
    var redraw = false;
    outs.forEach(function (o) {
      U.emit('evout', o);
      if (o.type === 'warn') {
        U.say('<b>' + o.kind.name + '!</b> ' + o.kind.say, o.kind.name + ' on your field! ' + o.kind.say + ' ' + o.kind.warn + ' seconds.');
        if (window.FX && FX.vibrate) FX.vibrate(15);
      } else if (o.type === 'guarded') {
        U.say(o.by + ' kept the ' + o.kind.name.toLowerCase() + ' off: +<b>' + P.fmt(o.r.pay) + '</b> pips, ' + acorn(o.r) + '.');
        U.emit('stop'); if (o.got.length) U.goalsGot(o.got);
      } else if (o.type === 'stopped') {
        U.say((o.kind.id === 'storm' ? 'Covered! ' : o.kind.id === 'weeds' ? 'Pulled! ' : 'Shoo! ') + '+<b>' + P.fmt(o.r.pay) + '</b> pips, ' + acorn(o.r) + '.');
        U.emit('stop'); if (o.got.length) U.goalsGot(o.got);
      } else if (o.type === 'miss') {
        if (o.kind.id === 'storm') {
          U.say(o.flat ? 'The storm flattened a die. Rebuild it in Guards for half price.' : 'The storm passed. No harm this time.');
          redraw = o.flat;
        } else U.say(o.kind.miss + ': <b>-' + P.fmt(o.loss) + '</b> pips. ' + (o.plots.length > 1 ? 'Two plots pay less' : 'The plot rests') + ' for 10 min.');
      }
    });
    if (outs.length) after(redraw);
  }
  function tapAt(i) {
    if (!rt || !rt.cur) return false;
    var o = E.tap(rt, s(), i);
    if (!o) return false;
    if (o.type === 'hit') { U.emit('evout', o); U.say('Again! Once more on ' + plotName(i) + '.'); after(false); }
    else handle([o]);
    return true;
  }
  U.plotTap = function (i) { return i >= 0 && tapAt(i); };
  go.addEventListener('click', function () { if (rt && rt.cur && !U.s.paused && !U.panel) tapAt(E.nextTarget(rt)); });

  // ---- guards and Rebuild ----
  var LV = ['Not yet', 'Lv 1', 'Lv 2', 'Lv 3'];
  function drawGuards() {
    var S = s(), show = S.lv.auto >= 1 && P.nDice(S) + S.flat >= E.MIN_DICE;
    sec.hidden = !show;
    if (!show) return;
    var h = '';
    if (S.flat > 0) {
      var rc = E.rebuildPrice(S);
      h += '<div class="up" data-g="rebuild"><div class="what"><b>Rebuild</b><small>' + S.flat + ' flat</small><span>A die the storm flattened, half price</span></div>' +
        '<button class="btn" type="button" data-guard="rebuild"' + (E.canRebuild(S) ? '' : ' disabled') + ' aria-label="Rebuild a die for ' + Math.round(rc || 0).toLocaleString() + ' pips">' + P.fmt(rc || 0) + '</button></div>';
    }
    E.GUARDS.forEach(function (g) {
      var l = S.guard[g.id], c = E.guardPrice(S, g.id), full = c == null, ev = E.KIND[g.ev].name.toLowerCase();
      h += '<div class="up' + (full ? ' max' : '') + '" data-g="' + g.id + '"><div class="what"><b>' + g.name + '</b><small>' + LV[l] + '</small><span>' +
        (l ? 'Stops ' + Math.round(E.BLOCK[l] * 100) + '% of ' + ev : 'Stops some ' + ev) + (full ? '' : ' \u00b7 Next: ' + Math.round(E.BLOCK[l + 1] * 100) + '%') + '</span></div>' +
        '<button class="btn" type="button" data-guard="' + g.id + '"' + (full || S.pips < c ? ' disabled' : '') +
        ' aria-label="' + (full ? g.name + ': full' : 'Buy ' + g.name + ' for ' + Math.round(c).toLocaleString() + ' pips') + '">' + (full ? 'Full' : P.fmt(c)) + '</button></div>';
    });
    list.innerHTML = h;
    note.textContent = S.ev.on ? 'Guards are kept when you replant. Weeding Lv 2 pulls half the weeds. Events today: ' + (E.DAY_MAX - E.left(S, day())) + ' of ' + E.DAY_MAX + '.'
      : 'Farm events are off (How to play). Guards wait until you turn them on.';
  }
  function refreshGuards() {
    var S = s();
    list.querySelectorAll('button[data-guard]').forEach(function (b) {
      b.disabled = b.dataset.guard === 'rebuild' ? !E.canRebuild(S) : !E.canGuard(S, b.dataset.guard);
    });
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-guard]'), S = s();
    if (!b || b.disabled || S.paused || U.panel) return;
    var id = b.dataset.guard, r;
    if (id === 'rebuild') { r = E.rebuild(S); if (r) { U.say('Rebuilt a die: -' + P.fmt(r.cost) + ' pips.'); U.drawAll(); } }
    else { r = E.buyGuard(S, id); if (r) { U.say(E.GUARD[id].name + ': ' + LV[S.guard[id]] + '.'); U.emit('buy', id); U.drawAll(); if (r.got.length) U.goalsGot(r.got); } }
    if (r) { U.save(); var nb = list.querySelector('button[data-guard="' + id + '"]'); if (nb && !nb.disabled) nb.focus({ preventScroll: true }); }
  });

  // ---- the switch ----
  function drawSwitch() { var o = s().ev.on; sw.textContent = o ? 'On' : 'Off'; sw.setAttribute('aria-pressed', o ? 'true' : 'false'); sw.setAttribute('aria-label', 'Farm events: ' + (o ? 'on' : 'off')); }
  sw.addEventListener('click', function () {
    var S = s(); S.ev.on = !S.ev.on;
    if (!S.ev.on) { E.close(rt, S); } else fresh();
    U.save(); U.drawAll(); drawBar();
    U.say('Farm events ' + (S.ev.on ? 'on.' : 'off. No events, no acorns.'));
  });

  // ---- hooks ----
  U.on('field', decorate);
  U.on('draw', function () { if (!rt) fresh(); drawGuards(); drawSwitch(); drawBar(); });
  U.on('roll', function (r) { slow++; if (r.harvest || slow % 4 === 0) refreshGuards(); });
  U.on('tick', function (dt) {
    if (!rt) fresh();
    var hadRest = rt.rests.length;
    handle(E.step(rt, s(), dt, day(), rng));
    tickBar();
    if (hadRest !== rt.rests.length) U.drawField(false);
  });
  // Coming back: a fresh clock (the first event 3-6 min away); after 2 h+ away one event may wait for Collect.
  U.on('away', function (r) {
    fresh();
    var k = E.onReturn(rt, s(), r.ms, day(), rng);
    return k ? k.name + ' wait' + (k.id === 'crows' || k.id === 'weeds' ? '' : 's') + ' on your field: the warning starts when you collect.' : '';
  });
  U.on('collect', function () { if (rt) handle(E.release(rt, s(), day(), rng)); });
  U.on('hide', function () { if (rt) { E.close(rt, s()); drawBar(); } });
  U.on('replant', function () { fresh(); });
  U.on('buy', function () { refreshGuards(); });
  P.evUi = { get rt() { return rt; }, fresh: fresh, drawBar: drawBar };
})();
