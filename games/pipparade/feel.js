// Pip Parade fight feel (v1.162.0): turns one batch of engine fx events into timed shows for the page.
// No DOM and no state of its own: PQFeel.plan(events, ctx) returns shows sorted by `at` (ms on the page's show clock).
// The engine has already dealt every hit; the page only waits to SHOW it: a swing, then the impact, then the number and bar.
// Each target event (hit, hurt, heal, fheal, shield, lid, down, fall) gives exactly one show, so fast taps never lose or
// double a hit. Design: offline-apps-design/block-quest/battle-feel/README.md.
(function (root) {
  'use strict';
  var STOP = [0, 40, 70, 120], KNOCK = [0, 10, 16, 26], SHAKE = [0, 0, 2, 4], ANT = [0, 90, 110, 160];
  var MOVE = { pip: 'dash', tuff: 'stomp', nip: 'blink', peg: 'shot', zap: 'bolt', brew: 'hop' };
  var BACKLOG = 500; // a hero tapped again waits for its last impact, at most this long
  // ms from the cue start to the first impact, by motion and chain size (1-3)
  function impactAt(m, n) {
    var a = ANT[n] || 0;
    return m === 'dash' ? a + 110 : m === 'stomp' ? a + 120 : m === 'blink' ? 160 : m === 'shot' ? a + 30 + 170 : m === 'bolt' ? a + 60 + 60 : 110 + 240;
  }
  var TARGET = { hit: 1, hurt: 1, heal: 1, fheal: 1, shield: 1, lid: 1, down: 1, fall: 1 };
  // An auto hit is pushed before its 'auto' event; move each 'auto' in front of its hit so it opens the cue.
  function order(ev) {
    var out = ev.slice(), i, j;
    for (i = 0; i < out.length; i++) {
      if (out[i].k !== 'auto') continue;
      for (j = i - 1; j >= 0 && !(out[j].k === 'hit' && out[j].auto); j--) if (!TARGET[out[j].k]) { j = -1; break; }
      if (j >= 0) { var a = out.splice(i, 1)[0]; out.splice(j, 0, a); }
    }
    return out;
  }
  // ctx: { now, calm, free: { key: ms }, seq: { n }, foe(uid) -> FOES def, rank(key) -> 0 front.. }
  function plan(ev, c) {
    var out = [], cur = null, now = c.now, calm = !!c.calm;
    c.free = c.free || {}; c.seq = c.seq || { n: 0 };
    function cue(actor, m, p, imp, o) {
      o = o || {};
      var start = now;
      if (actor && c.free[actor] > now) start = Math.min(c.free[actor], now + BACKLOG);
      if (calm) { start = now; imp = 0; }
      cur = { start: start, at: start + imp, p: p, stop: calm ? 0 : o.stop || 0, kb: o.kb || 0, shake: calm ? 0 : o.shake || 0, quiet: !!o.quiet,
        stag: o.stag == null ? 40 : o.stag, sweep: o.sweep || null, tg: {}, nt: 0, first: true, gold: !!o.gold, mv: null, actor: actor, m: m };
      if (actor) {
        c.free[actor] = cur.at + cur.stop;
        cur.mv = { at: start, k: 'move', u: actor, m: m, p: p, imp: calm ? 0 : imp, stop: cur.stop, to: null };
        out.push(cur.mv);
      }
      return cur;
    }
    function when(key) {
      if (!cur) cue(null, null, 1, 0, { kb: 6, stag: 0 }); // a hit with no cue (Static Storm ticks, a test): shown now
      if (cur.tg[key] == null) { cur.tg[key] = calm ? cur.start : cur.sweep ? cur.sweep(key) : cur.at + cur.stag * cur.nt; cur.nt++; if (cur.mv && !cur.mv.to) cur.mv.to = key; }
      return cur.tg[key];
    }
    function imp(key, e, num, cls) {
      var at = when(key), first = cur.first && !cur.quiet, s = { at: at, k: 'imp', u: key, e: e, num: num, cls: cls, p: cur.quiet ? 0 : cur.p, quiet: cur.quiet,
        stop: first ? cur.stop : 0, shake: first ? cur.shake : 0, kb: cur.kb, gold: cur.gold, by: cur.actor, m: cur.m, seq: ++c.seq.n };
      if (first) cur.first = false;
      out.push(s);
    }
    order(ev).forEach(function (e) {
      var k = e.k, d;
      if (k === 'skill') cue('h-' + e.h, MOVE[e.h] || 'dash', e.n, impactAt(MOVE[e.h], e.n), { stop: STOP[e.n], kb: KNOCK[e.n], shake: SHAKE[e.n], stag: MOVE[e.h] === 'bolt' ? 40 : 30 });
      else if (k === 'ult') { cue('h-' + e.h, 'ult', 3, 380, { stop: 120, kb: 26, shake: 4, gold: 1, stag: 60 }); out.push({ at: now, k: 'now', e: e }); out.push({ at: cur.at, k: 'gold' }); }
      else if (k === 'auto') cue('h-' + e.h, 'auto', 0, 90, { kb: 3, quiet: 1 });
      else if (k === 'act') {
        d = c.foe ? c.foe(e.u) : null;
        if (d && d.heal) cue('f-' + e.u, 'squeeze', 1, 300, { kb: 0 });
        else if (d && d.far) cue('f-' + e.u, 'pea', 1, 400, { kb: 8 });
        else cue('f-' + e.u, 'bonk', 1, 380, { kb: 10, shake: 1 });
      }
      else if (k === 'big') {
        d = c.foe ? c.foe(e.u) : null;
        var all = !!(d && d.big && d.big.all), b = e.blk;
        cue('f-' + e.u, all ? 'storm' : 'bigbonk', 3, all ? 100 : 220, { stop: b ? 0 : 80, shake: b ? 2 : 5, kb: b ? 4 : 12, stag: 0,
          sweep: all ? function (key) { return cur.start + 100 + 90 * (c.rank ? c.rank(key) : 0); } : null });
        out.push({ at: now, k: 'now', e: e });
      }
      else if (k === 'charm') { cue(null, null, 2, 150, { kb: 10, shake: 2, stag: 40 }); out.push({ at: now, k: 'now', e: e }); }
      else if (k === 'hit' && when('f-' + e.u) >= 0) imp('f-' + e.u, e, e.crit ? (e.n ? 'Crit ' + e.n : 'KO!') : String(e.n), e.auto || (cur && cur.quiet) ? 'sm' : e.crit ? 'crit' : (cur ? cur.p : 1) >= 3 || e.n >= 40 ? 'huge' : 'dmg');
      else if (k === 'dot') cue(null, null, 1, 0, { quiet: 1, kb: 0, stag: 0 }); // v1.175.0 a DoT tick: its hurts show at once, quiet
      else if (k === 'hurt') imp('h-' + e.h, e, e.n ? '-' + e.n : e.soak ? 'Shield' : '0', 'hurtn' + (e.el ? ' el-' + e.el : '') + (e.dot ? ' dotn' : ''));
      else if (k === 'heal') { if (e.n) imp('h-' + e.h, e, '+' + e.n, 'heal'); }
      else if (k === 'fheal') imp('f-' + e.u, e, '+' + e.n, 'heal');
      else if (k === 'shield') out.push({ at: when('h-' + e.h), k: 'tag', u: 'h-' + e.h, num: 'Shield', cls: 'sh', e: e });
      else if (k === 'lid') out.push({ at: when('f-' + e.u), k: 'tag', u: 'f-' + e.u, num: 'Lid off!', cls: 'big', e: e });
      else if (k === 'down') out.push({ at: when('f-' + e.u) + (calm ? 0 : 120), k: 'die', u: 'f-' + e.u, e: e });
      else if (k === 'fall') out.push({ at: when('h-' + e.h) + (calm ? 0 : 120), k: 'now', e: e });
      else out.push({ at: now, k: 'now', e: e });
    });
    return out.sort(function (a, b) { return a.at - b.at || 0; });
  }
  var PQFeel = { plan: plan, impactAt: impactAt, STOP: STOP, KNOCK: KNOCK, SHAKE: SHAKE, ANT: ANT, MOVE: MOVE, BACKLOG: BACKLOG };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQFeel;
  else root.PQFeel = PQFeel;
})(this);
