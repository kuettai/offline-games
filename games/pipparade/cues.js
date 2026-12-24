// Pip Parade fight cues (v1.187.0; design offline-apps-design/pipparade/cq-mechanics): the Relay (a bar over the lane
// that runs down, lit blocks with the size they will fire at) and Tick back (a clock by each foe that has a big hit: how
// long until it winds up; a "+1.5 s" pop when a skill pushes it back). Reads the run; writes only its own marks.
// PQCues.render(S) each frame the fight draws; PQCues.said(e, float, say, skill) for the engine's relay / tick events
// (true when it took the event); PQCues.clockSays(f) for the scene's words.
(function (root) {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function ring(f) { // f 0-1: how far the clock has run toward the wind-up
    var c = 37.7, d = (Math.max(0, Math.min(1, f)) * c).toFixed(1);
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6" class="ct"/><circle cx="8" cy="8" r="6" class="cr" stroke-dasharray="' + d + ' ' + c + '" transform="rotate(-90 8 8)"/></svg>';
  }
  function secs(x) { return x >= 10 ? Math.round(x) + ' s' : (Math.round(x * 2) / 2).toFixed(1).replace(/\.0$/, '') + ' s'; }
  // A foe's clock: shown while its next big hit is on the way (not while it winds up, is stunned, or is beaten).
  function clockOf(f) { var d = PQ.FOES[f.kind], b = d && d.big; if (!b || f.hp <= 0 || f.wind > 0) return null; return { t: f.big, f: 1 - Math.min(1, f.big / b.every), name: b.name, held: f.stun > 0 }; }
  function clockSays(f) { var c = clockOf(f); return c ? ', ' + c.name + ' in ' + secs(c.t) + (c.held ? ' (held)' : '') : ''; }
  function foes(S) {
    var units = $('units'); if (!units) return;
    PQ.live(S).forEach(function (f) {
      var el = units.querySelector('[data-k="f-' + f.uid + '"]'); if (!el) return;
      var c = clockOf(f), ck = el.querySelector('.clk');
      if (!c) { if (ck) ck.remove(); return; }
      if (!ck) { ck = document.createElement('span'); ck.className = 'clk'; ck.setAttribute('aria-hidden', 'true'); el.appendChild(ck); }
      var sig = secs(c.t) + '|' + Math.round(c.f * 20) + (c.held ? 'h' : '') + (c.t <= 2 ? 'n' : '');
      if (ck._s === sig) return;
      ck._s = sig; ck.className = 'clk' + (c.t <= 2 ? ' near' : '') + (c.held ? ' held' : '');
      ck.innerHTML = ring(c.f) + '<b>' + secs(c.t) + '</b>';
    });
  }
  // The lane: while the Relay is lit, every other hero's block group glows; its last block says the size it fires at.
  function lane(S) {
    var on = S.phase === 'fight' && S.relayT > 0, bar = $('rlybar'), ln = $('lane'); if (!ln) return;
    if (bar) { bar.hidden = !on; if (on) { bar.firstChild.style.width = Math.round(100 * S.relayT / PQ.RELAY.t) + '%'; // over the lane only (a turned phone has the charm beside it)
      bar.style.left = ln.offsetLeft + 'px'; bar.style.width = ln.offsetWidth + 'px'; bar.style.top = Math.max(0, ln.offsetTop - 5) + 'px'; } }
    var g = PQ.groups(S.lane);
    ln.querySelectorAll('.blk[data-i]').forEach(function (el) {
      var i = +el.getAttribute('data-i'), x = null;
      for (var k = 0; k < g.length; k++) if (i >= g[k].at && i < g[k].at + g[k].n) x = g[k];
      var lit = on && x && !PQ.special(x.c) && x.c !== S.relayH, to = lit ? Math.min(3, x.n + 1) : 0, last = lit && i === x.at + x.n - 1;
      el.classList.toggle('rly', !!lit);
      var b = el.querySelector('.rup');
      if (last) { if (!b) { b = document.createElement('span'); b.className = 'rup'; b.setAttribute('aria-hidden', 'true'); el.appendChild(b); } b.textContent = 'x' + to; }
      else if (b) b.remove();
      var al = el.getAttribute('aria-label') || '', base = al.replace(/\. Relay: fires as a \d-chain\.$/, '');
      var want = lit ? base + '. Relay: fires as a ' + to + '-chain.' : base;
      if (al !== want) el.setAttribute('aria-label', want);
    });
  }
  function render(S) { if (!S) return; lane(S); foes(S); }
  // Engine events: relayon (a 3-chain lit it), relay (a group fired one bigger), relayoff (it ran out), tick (a clock pushed back).
  function said(e, float, say, skill) {
    var H = PQ.HEROES;
    if (e.k === 'relayon') { if (skill) skill.insertAdjacentHTML('beforeend', ' <b class="rlyw">Relay! Tap another hero: one size bigger.</b>'); say('Relay on: the next other hero fires one size bigger.'); return true; }
    if (e.k === 'relay') { float('h-' + e.h, 'Relay x' + e.n, 'big rlyf'); say(H[e.h].name + ' Relay: a ' + e.n + '-chain.'); return true; }
    if (e.k === 'relayoff') return true;
    if (e.k === 'silver') { float('h-' + e.h, 'Trick ready', 'big trf'); say(H[e.h].name + ': a silver Trick block is in the lane.'); return true; } // v1.190.0
    if (e.k === 'snap') { float('h-' + e.h, 'Snap!', 'big snapf'); say('Snap! The Mousetrap bit ' + H[e.h].name + '. Hit it with 1- and 2-chains.'); return true; } // v1.194.0
    if (e.k === 'trick') { float('h-' + e.h, 'Trick!', 'big trf'); return true; }
    if (e.k === 'tick') { float('f-' + e.u, '+' + e.n + ' s', 'tickf'); return true; } // the clock's words in the scene label say the rest
    return false;
  }
  // v1.175.0 statuses on the hero cards and chips: icon + number (stacks or seconds), and the stage element's resist
  // (gear + a shield up). Rebuilt only when the words change; a new status pops once.
  function status(S, calm) {
    var el = PQ.WORLDS[PQ.STAGES[S.stage].w].el;
    S.heroes.forEach(function (h) {
      var st = PQWorlds.statusIcons(h), r = el && !h.down ? PQ.res(S, h, el) : 0;
      var html = st.html + (r ? '<span class="sti res" aria-hidden="true">' + PQArt.svg(el) + '<b>-' + Math.round(r * 100) + '%</b></span>' : '');
      var say = (st.say ? st.say : '') + (r ? (st.say ? ', ' : '') + PQ.EL[el].name + ' resist ' + Math.round(r * 100) + '%' : '');
      document.querySelectorAll('[data-hc="' + h.id + '"] .sts').forEach(function (b) {
        if (b._t === html) return;
        var before = b._k || ''; b._t = html; b.innerHTML = html; b._k = st.html.replace(/<b>[^<]*<\/b>/g, '');
        if (b.getAttribute('role')) b.setAttribute('aria-label', PQ.HEROES[h.id].name + (say ? ': ' + say : ': no status'));
        if (!calm) b.querySelectorAll('.sti:not(.res)').forEach(function (x) { var k = x.className.match(/s-\w+/); if (k && before.indexOf(k[0]) < 0) x.classList.add('pop'); });
      });
    });
  }
  var PQCues = { status: status, render: render, said: said, clockOf: clockOf, clockSays: clockSays, secs: secs };
  root.PQCues = PQCues;
})(this);
