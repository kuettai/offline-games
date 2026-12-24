// Pip Parade page, part 4 of 5 (v1.188.0 split from ui.js): fight feel (v1.162.0): shows from the engine's fx,
// moves, hit-stop, numbers, bars, canvas sparks.
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, FO = ui.FO, H = ui.H, U = ui.U, calm = ui.calm; // fixed values from earlier parts
  // functions from the other parts (called at run time, so the order they load in does not matter)
  function bgAmp() { return ui.bgAmp.apply(this, arguments); }
  function bgShake() { return ui.bgShake.apply(this, arguments); }
  function bgWalk() { return ui.bgWalk.apply(this, arguments); }
  function crown() { return ui.crown.apply(this, arguments); }
  function esc() { return ui.esc.apply(this, arguments); }
  function finish() { return ui.finish.apply(this, arguments); }
  function pop() { return ui.pop.apply(this, arguments); }
  ui.act = act; ui.apply = apply; ui.barTo = barTo; ui.bo = bo; ui.busy = busy; ui.bw = bw; ui.byUid = byUid; ui.cl = cl; ui.drawBars = drawBars; ui.drawCanvas = drawCanvas; ui.drawFloats = drawFloats; ui.drawMotes = drawMotes; ui.drawOrbs = drawOrbs; ui.ei = ei; ui.eio = eio; ui.eo = eo; ui.float = float; ui.fx = fx; ui.gold3 = gold3; ui.hitStop = hitStop; ui.kickV = kickV; ui.lerp = lerp; ui.orb = orb; ui.play = play; ui.pose = pose; ui.ring = ring; ui.said = said; ui.say = say; ui.seg = seg; ui.shown = shown; ui.sparks = sparks; ui.startMove = startMove; ui.trail = trail; ui.tw = tw; ui.uEl = uEl; ui.ux = ux; ui.uy = uy; ui.vloop = vloop; ui.vs = vs;
  // ---- fight feel (v1.162.0) -----------------------------------------------------------------
  // The engine deals each hit at the tap. PQFeel.plan turns its fx events into shows on a show clock (U.vt, ms): the
  // hero winds up and travels, then the impact shows the number, the flinch and the bar (a pale trail drains after).
  // Hit-stop holds the show clock and the game clock together. One rAF loop (vloop) draws while anything moves.
  // Reduced motion: every show plays at once, no transform, no shake, no stop; numbers sit still; bars jump.
  var VS = {}, GOLD = 'rgba(245,165,36,';
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function seg(t, a, d) { return d > 0 ? cl((t - a) / d) : t >= a ? 1 : 0; }
  function lerp(a, b, u) { return a + (b - a) * u; }
  function eo(u) { return 1 - Math.pow(1 - u, 3); }
  function ei(u) { return u * u * u; }
  function eio(u) { return u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function vs(key) { return VS[key] || (VS[key] = { q: 0, seq: 0, hp: null, tr: null, lead: null, mv: null, rx: [], die: 0, max: 1, wp: 0 }); }
  function act(until) { if (until > U.until) U.until = until; kickV(); }
  function tw(t) { if (!t) return 0; return lerp(t.a, t.b, (t.e || eo)(seg(U.vt, t.t0, t.d))); }
  function shown(v) { return v.hp ? tw(v.hp) : 0; }
  function trail(v) { return v.tr ? Math.max(tw(v.tr), shown(v)) : shown(v); }
  function barTo(v, to, kind, stop) {
    var vt = U.vt, c = calm();
    if (!v.hp) { v.hp = { a: to, b: to, t0: vt, d: 0 }; return; }
    var cur = shown(v);
    if (kind === 'hit') { v.tr = { a: Math.max(trail(v), cur), b: to, t0: vt + (c ? 400 : (stop || 0) + 260), d: c ? 0 : 420, e: eio }; v.hp = { a: cur, b: to, t0: vt, d: c ? 0 : 80 }; v.lead = null; }
    else if (kind === 'heal') { v.lead = { v: to, until: vt + (c ? 0 : 520) }; v.hp = { a: cur, b: to, t0: vt + (c ? 0 : 120), d: c ? 0 : 380 }; v.tr = null; }
    else { v.hp = { a: cur, b: to, t0: vt, d: c ? 0 : 250, e: eio }; v.tr = null; }
    act(vt + 1100);
  }
  function uEl(key) { return $('units').querySelector('[data-k="' + key + '"]'); }
  function ux(el) { return el ? el.offsetLeft : 0; } // left is the centre (translateX(-50%))
  function uy(el) { return el ? el.offsetTop : 0; }
  function busy() { if (U.shows.length) return true; for (var k in VS) if (VS[k].mv || VS[k].q) return true; return false; }

  // shows from the engine's fx batch
  function fx() {
    if (!ui.S.fx || !ui.S.fx.length) return;
    var q = ui.S.fx; ui.S.fx = [];
    var plan = PQFeel.plan(q, { now: U.vt, calm: calm(), free: U.free, seq: U.seq, foe: function (u) { var f = byUid(u); return f ? FO[f.kind] : null; },
      rank: function (key) { var i = 0; ui.S.heroes.forEach(function (h, j) { if ('h-' + h.id === key) i = j; }); return i; } });
    plan.forEach(function (s) { if (s.k === 'imp') { vs(s.u).q++; U.stat.planned++; } });
    q.forEach(function (e) { if (e.k === 'hit') U.stat.hits++; });
    U.shows = U.shows.concat(plan).sort(function (a, b) { return a.at - b.at; });
    if (U.shows.length > 160) U.shows.splice(0, U.shows.length - 160).forEach(play); // a long jump (tests, a slow tab): play the oldest at once
    while (U.shows.length && U.shows[0].at <= U.vt) play(U.shows.shift()); // what does not wait (words, banners; everything under reduced motion) shows now
    kickV();
  }
  function play(s) {
    var c = calm(), vt = U.vt;
    if (s.k === 'now') { said(s.e); return; }
    if (s.k === 'gold') { U.flash = { t0: vt, d: c ? 0 : 420, col: GOLD + '.45)' }; if (!c) sparks($('scene').clientWidth / 2, $('scene').clientHeight * .45, 20, 'gold', 520); act(vt + 520); return; }
    var el = uEl(s.u), v = vs(s.u);
    if (s.k === 'move') { startMove(s, el, v); return; }
    if (s.k === 'tag') { float(s.u, s.num, s.cls); return; }
    if (s.k === 'die') { var f = s.u.charAt(0) === 'f' ? byUid(+s.u.slice(2)) : null; if (el && (!f || f.hp <= 0) && !v.die) { v.die = vt || 1; if (!c) ring(ux(el), uy(el) + el.offsetHeight - 6, '200,190,215', 420); act(vt + 360); } return; }
    if (s.k !== 'imp') return;
    v.q = Math.max(0, v.q - 1); U.stat.played++;
    var e = s.e, hero = s.u.charAt(0) === 'h', heal = e.k === 'heal' || e.k === 'fheal';
    if (e.hp != null && s.seq > v.seq) { v.seq = s.seq; barTo(v, e.hp, heal ? 'heal' : 'hit', s.stop); }
    if (!el) return;
    float(s.u, s.num, s.cls, s);
    var x = ux(el), y = uy(el) + el.offsetHeight * .55, hug = hero && e.k === 'hurt' && !e.n && !e.soak;
    if (heal) { v.rx.push({ t0: vt, stop: 0, kb: 0, col: 'green' }); if (!c) ring(x, uy(el) + el.offsetHeight - 6, '70,190,110', 500); }
    else if (!hug) {
      v.rx.push({ t0: vt, stop: s.stop, kb: s.quiet ? 2 : s.kb, dir: hero ? -1 : 1, col: hero ? 'red' : 'white', big: s.p });
      if (!c) sparks(x + (hero ? 14 : -14), y, s.quiet ? 4 : [6, 7, 10, 16][s.p] || 7, hero ? 'red' : s.gold || s.p === 3 ? 'gold' : 'white', s.quiet ? 220 : 320);
      if (!c && s.m === 'bolt' && s.by) { var b = uEl(s.by); if (b) U.cfx.push({ k: 'bolt', t0: vt, d: 160, x0: ux(b) + 12, y0: uy(b) + 30, x1: x, y1: y }); }
    } else if (!c) ring(x, y, '141,164,255', 400);
    if (s.stop && !c) hitStop(s.stop);
    if (s.shake && !c) { var amp = bgAmp(s); U.shk.push({ t0: vt + s.stop, amp: amp, d: amp >= 4 ? 300 : 200 }); U.stat.shakes++; U.stat.amps.push(amp); }
    act(vt + (s.stop || 0) + 1000);
  }
  // the spoken lines and banners that do not wait for a swing (same words as before v1.162.0)
  function said(e) {
    if (PQCues.said(e, float, say, $('skill'))) return; // v1.187.0 Relay and Tick back (cues.js)
    if (e.k === 'fall') { float('h-' + e.h, H[e.h].name + ' is down', 'big'); say(H[e.h].name + ' is down.'); }
    else if (e.k === 'wake') { float('h-' + e.h, H[e.h].name + ' is back!', 'big'); say(H[e.h].name + ' is back.'); }
    else if (e.k === 'wind') { var wf = byUid(e.u); float('f-' + e.u, e.name + '!', 'big warnf'); say(FO[wf ? wf.kind : 'king'].name + ' winds up ' + e.name + (e.all ? ' on everyone' : '') + '. Guard now.'); }
    else if (e.k === 'block') { float('f-' + e.u, 'Blocked!', 'big blockf'); say('Blocked.'); }
    else if (e.k === 'broke') { float('f-' + e.u, 'Broken!', 'big blockf'); say('The big attack is broken.'); }
    else if (e.k === 'big') {
      float(null, e.name + (e.blk ? ': blocked' : '!'), 'big' + (e.blk ? ' blockf' : ' warnf'));
      if (!e.blk && !calm()) { U.flash = { t0: U.vt + 100, d: 420, col: 'rgba(229,72,77,.32)' }; act(U.vt + 600); }
    }
    else if (e.k === 'gold') { float('h-' + e.h, 'Gold block!', 'big goldf'); say('Gold block: ' + H[e.h].name + ' ' + PQ.ULT[e.h].name + ' is ready.'); }
    else if (e.k === 'ult') {
      var bn = document.createElement('div'); bn.className = 'ultban'; bn.innerHTML = crown() + '<b>' + esc(H[e.h].name + ' · ' + e.name) + '!</b><small>' + esc(PQ.ultText(e.h).says) + '</small>';
      $('floats').querySelectorAll('.ultban').forEach(function (x) { x.remove(); }); $('floats').appendChild(bn); setTimeout(function () { bn.remove(); }, calm() ? 1100 : 1500);
      say(H[e.h].name + ' fires ' + e.name + '.');
    }
    else if (e.k === 'charm') {
      float(null, PQ.CHARMS[e.c].name + '!', 'big');
      if (!calm()) { U.flash = { t0: U.vt, d: 360, col: e.c === 'light' ? 'rgba(255,246,200,.6)' : 'rgba(140,230,170,.4)' }; sparks($('scene').clientWidth / 2, $('scene').clientHeight * .4, 16, 'gold', 500); act(U.vt + 600); }
    }
    else if (e.k === 'wave') { say('Wave ' + (e.w + 1) + '. ' + PQ.live(ui.S).map(function (f) { return FO[f.kind].name; }).join(', ') + '.'); }
    else if (e.k === 'clear') say('Wave cleared. Walking on.');
    else if (e.k === 'call') { var cf = byUid(e.u); say('The ' + FO[e.by || 'king'].name + ' calls a ' + (cf ? FO[cf.kind].name : 'foe') + '.'); }
    // v1.175.0 statuses, cleaning, the umbrella
    else if (e.k === 'st') { var q = PQ.STATUS[e.s]; float('h-' + e.h, q.name + (q.dot ? ' ' + e.n : ''), 'sm el-' + q.el); if (q.dot ? e.n === 1 || e.n === PQ.STACKS : true) say(H[e.h].name + ': ' + q.name + (q.dot ? ' ' + e.n : '') + '.'); }
    else if (e.k === 'clean') { float('h-' + e.h, 'Clean!', 'sh'); say(H[e.h].name + ' is clean.'); }
    else if (e.k === 'umb') { float('f-' + e.u, 'Umbrella up!', 'big warnf'); say('Umbrella up: hits land at ' + Math.round(PQ.UMB * 100) + '%. A lid-off 3-chain closes it.'); }
    else if (e.k === 'umboff') { float('f-' + e.u, 'Umbrella off!', 'big blockf'); say('The umbrella is off.'); }
    else if (e.k === 'globe') { float('f-' + e.u, 'Snow Globe!', 'big blockf'); say('The Snow Globe guards the big attack.'); } // gear (v1.163.0)
    else if (e.k === 'feather') { float('h-' + e.h, 'Feather: 1 HP', 'big'); say(H[e.h].name + '\u2019s Feather leaves 1 HP.'); }
  }
  function say(t) { $('live').textContent = t; }
  function byUid(u) { for (var i = 0; i < ui.S.foes.length; i++) if (ui.S.foes[i].uid === u) return ui.S.foes[i]; return null; }

  // moves: a pose by the age a (ms) of the move; dx > 0 is toward the other side; reach in px to the target
  function startMove(s, el, v) {
    if (!el || calm()) { v.mv = null; return; }
    if (s.m === 'auto' && v.mv && v.mv.m !== 'auto' && U.vt - v.mv.at < v.mv.end) return; // an auto hit never cuts a tapped swing
    var t = s.to ? uEl(s.to) : null, hero = s.u.charAt(0) === 'h', d = hero ? 1 : -1, gap = (el.offsetWidth + (t ? t.offsetWidth : 60)) * .42;
    var reach = t && (s.to.charAt(0) !== s.u.charAt(0)) ? Math.max(0, d * (ux(t) - ux(el)) - gap) : 0;
    var m = { m: s.m, at: U.vt, imp: s.imp, stop: s.stop, p: s.p, dir: d, reach: reach, reach2: reach + gap * 2 + 10, end: s.imp + s.stop + 380 };
    v.mv = m;
    var x0 = ux(el), y0 = uy(el) + el.offsetHeight * .5, x1 = t ? ux(t) : x0 + d * 80;
    if (s.m === 'shot') U.cfx.push({ k: 'arrow', t0: U.vt + s.imp - 170, d: 170, x0: x0 + 14, x1: x1 - 16, y: y0 });
    else if (s.m === 'pea') U.cfx.push({ k: 'pea', t0: U.vt + s.imp - 200, d: 200, x0: x0 - 14, x1: x1 + 14, y: y0, col: '127,207,74' });
    else if (s.m === 'squeeze' && t) U.cfx.push({ k: 'pea', t0: U.vt + 80, d: 220, x0: x0, x1: x1, y: y0 - 10, col: '120,220,150', arc: 30 });
    else if (s.m === 'hop' && t) U.cfx.push({ k: 'pea', t0: U.vt + 110, d: 240, x0: x0, x1: x1, y: y0 - 10, col: '120,220,150', arc: 34, big: 1 });
    else if (s.m === 'storm') U.cfx.push({ k: 'wave', t0: U.vt + 100, d: 300, x0: x0 - 30, y: uy(el) + el.offsetHeight });
    if (hero && U.orbsFrom && U.orbsFrom.id === s.u) { U.orbsFrom.rects.forEach(function (r, i) { orb(r, el, i, s.u.slice(2)); }); U.orbsFrom = null; } // the tapped blocks fly in
    act(U.vt + m.end + 50);
  }
  function gold3(P, a, m, c) { if (m.p === 3) { P.glow = a < c + m.stop ? cl(a / Math.max(1, c - 100)) : 1 - seg(a, c + m.stop, 300); P.gc = GOLD; } }
  var MOVES = {
    dash: function (P, a, m) { var ant = Math.max(1, m.imp - 110), c = m.imp, r = m.reach;
      if (a < ant) { var u = eo(a / ant); P.dx = -7 * u; P.sx = 1 + .1 * u; P.sy = 1 - .1 * u; }
      else if (a < c) { P.dx = lerp(-7, r, ei((a - ant) / 110)); P.sx = 1.06; P.sy = .96; }
      else if (a < c + m.stop + 40) { P.dx = r; P.sx = .94; P.sy = 1.06; }
      else P.dx = lerp(r, 0, eo(seg(a, c + m.stop + 40, 260)));
      if (a >= c - 50 && a < c + m.stop + 150) P.slash = seg(a, c - 50, m.stop + 200);
      gold3(P, a, m, c); },
    stomp: function (P, a, m) { var ant = Math.max(1, m.imp - 120), c = m.imp, r = m.reach;
      if (a < ant) { var u = eo(a / ant); P.sx = 1 + .12 * u; P.sy = 1 - .14 * u; }
      else if (a < c) { var v = eio((a - ant) / 120); P.dx = r * v; P.dy = -18 * Math.sin(Math.PI * v); }
      else if (a < c + m.stop + 60) { P.dx = r; P.sx = 1.14; P.sy = .86; }
      else { var w = seg(a, c + m.stop + 60, 280); P.dx = lerp(r, 0, eo(w)); P.dy = -6 * Math.sin(Math.PI * w); }
      gold3(P, a, m, c); },
    blink: function (P, a, m) { var c = m.imp, r = m.reach ? m.reach2 : 0;
      if (a < 60) P.op = 1 - a / 60;
      else if (a < c + m.stop + 80) { P.dx = r; P.op = seg(a, 60, 50); P.flip = r ? 1 : 0; if (a >= c) { P.sx = .9; P.sy = 1.08; } }
      else if (a < c + m.stop + 140) { P.dx = r; P.op = 1 - seg(a, c + m.stop + 80, 60); P.flip = r ? 1 : 0; }
      else P.op = seg(a, c + m.stop + 140, 120);
      gold3(P, a, m, c); },
    shot: function (P, a, m) { var lean = Math.max(1, m.imp - 170), u = a < lean ? eo(a / lean) : 1 - eo(seg(a, lean, 140)); P.dx = -6 * u; P.sx = 1 - .05 * u; P.sy = 1 + .05 * u; gold3(P, a, m, m.imp); },
    bolt: function (P, a, m) { var ch = Math.max(1, m.imp - 60), u = a < ch ? eo(a / ch) : 1 - eo(seg(a, m.imp, 200)); P.dy = -5 * u; P.sy = 1 + .04 * u; P.glow = u; P.gc = m.p === 3 ? GOLD : 'rgba(242,140,40,'; },
    hop: function (P, a, m) { if (a < 220) { var w = Math.sin(Math.PI * a / 220); P.dy = -14 * w; P.sy = 1 + .06 * w; P.sx = 1 - .03 * w; } gold3(P, a, m, m.imp); },
    auto: function (P, a) { P.dx = 4 * Math.sin(Math.PI * cl(a / 260)); },
    ult: function (P, a, m) { var c = m.imp;
      if (a < c) { var u = eio(a / c); P.sx = P.sy = 1 + .14 * u; P.dy = -5 * u; P.glow = u; }
      else if (a < c + m.stop + 60) { P.dx = 14; P.sx = P.sy = 1.08; P.glow = 1; }
      else { var w = eo(seg(a, c + m.stop + 60, 300)); P.dx = lerp(14, 0, w); P.sx = P.sy = lerp(1.08, 1, w); P.glow = 1 - w; }
      P.gc = GOLD; },
    bonk: function (P, a, m) { var tell = Math.max(1, m.imp - 120), c = m.imp, r = m.reach;
      if (a < tell) { var u = eo(a / tell); P.dx = -9 * u; P.sx = 1 + .1 * u; P.sy = 1 - .12 * u; P.red = Math.sin(a / 40) > 0 ? .35 * (1 - seg(a, tell - 60, 60)) : 0; }
      else if (a < c) { var v = ei((a - tell) / 120); P.dx = lerp(-9, r, v); P.dy = -10 * Math.sin(Math.PI * v); }
      else if (a < c + 50) P.dx = r;
      else P.dx = lerp(r, 0, eo(seg(a, c + 50, 300))); },
    bigbonk: function (P, a, m) { var c = m.imp, r = m.reach;
      if (a < 100) { P.white = 1 - a / 100; P.sx = 1.12; P.sy = .92; }
      else if (a < c) { var v = (a - 100) / (c - 100); P.dx = lerp(0, r, ei(v)); P.dy = -12 * Math.sin(Math.PI * v); }
      else if (a < c + m.stop + 40) P.dx = r;
      else P.dx = lerp(r, 0, eo(seg(a, c + m.stop + 40, 300))); },
    storm: function (P, a) { if (a < 100) { P.white = 1 - a / 100; P.sx = 1.12; P.sy = .92; } else P.dx = 16 * (a < 220 ? eo((a - 100) / 120) : 1 - eio(seg(a, 320, 300))); },
    pea: function (P, a, m) { var u = a < m.imp - 200 ? eo(a / Math.max(1, m.imp - 200)) : 1 - eo(seg(a, m.imp - 200, 140)); P.dx = -5 * u; P.sx = 1 + .1 * u; P.sy = 1 - .1 * u; },
    squeeze: function (P, a) { var w = Math.sin(Math.PI * cl(a / 300)); P.sx = 1 + .12 * w; P.sy = 1 - .1 * w; }
  };
  function pose(key, v, el) {
    var P = { dx: 0, dy: 0, sx: 1, sy: 1, op: 1, white: 0, red: 0, green: 0, glow: 0, gc: '', flip: 0, slash: -1 }, vt = U.vt, c = calm(), m = v.mv;
    if (m) { var a = vt - m.at; if (a > m.end) v.mv = null; else if (!c) { MOVES[m.m](P, a, m); P.dx *= m.dir; } }
    v.rx = v.rx.filter(function (r) { // the flinch: flash, squash in the stop, knock-back, back home
      var b = vt - r.t0; if (b > (r.stop || 0) + 520) return false; if (b < 0) return true;
      var fl = r.col === 'green' ? 1 - b / 500 : b < r.stop ? 1 : Math.max(0, 1 - (b - r.stop) / (r.col === 'red' ? 160 : 120));
      if (r.col === 'green') P.green = Math.max(P.green, fl); else if (r.col === 'red') P.red = Math.max(P.red, fl); else P.white = Math.max(P.white, fl);
      if (c || !r.kb) return true;
      if (b < r.stop) { P.sx *= .86; P.sy *= 1.1; return true; }
      var q = b - r.stop; P.dx += r.dir * r.kb * (q < 110 ? eo(q / 110) : 1 - eio(seg(q, 170, 300)));
      var sq = Math.max(0, 1 - q / 160) * (r.kb > 4 ? 1 : .4); P.sx *= 1 - .14 * sq; P.sy *= 1 + .1 * sq;
      return true;
    });
    var f = key.charAt(0) === 'f' && ui.S ? byUid(+key.slice(2)) : null, d = f && FO[f.kind];
    if (f && f.hp > 0 && f.wind > 0 && d.big) { // a big attack builds: grow, red glow, tremble in the last 0.5 s
      var p = 1 - f.wind / d.big.wind; v.wp = c ? p : lerp(v.wp, p, .2);
      if (!f.blk) { if (!c) { var g = 1 + (d.boss ? .1 : .07) * eio(v.wp); P.sx *= g; P.sy *= g; if (v.wp > .8) P.dx += 1.8 * (v.wp - .8) / .2 * Math.sin(vt * .09); } P.glow = Math.max(P.glow, .45 + .55 * v.wp); P.gc = P.gc || 'rgba(229,72,77,'; }
      else { P.glow = Math.max(P.glow, .8); P.gc = 'rgba(62,99,221,'; }
    } else v.wp = 0;
    if (v.die) { var u = seg(vt, v.die, c ? 0 : 340); P.op *= 1 - u; if (!c) { P.sx *= 1 + .25 * u; P.sy *= 1 - .35 * u; } }
    if (P.slash >= 0 && !c) U.cfx.push({ k: 'slash', t0: vt, d: 0, x: ux(el) + P.dx + 22, y: uy(el) + el.offsetHeight * .5, u: P.slash, big: m ? m.p : 1, once: 1 });
    return P;
  }
  function apply(el, P) {
    var pic = el.querySelector('.pic'), c = calm();
    var tf = c || (!P.dx && !P.dy && P.sx === 1 && P.sy === 1 && !P.flip) ? '' : 'translate(' + P.dx.toFixed(1) + 'px,' + P.dy.toFixed(1) + 'px) scale(' + (P.sx * (P.flip ? -1 : 1)).toFixed(3) + ',' + P.sy.toFixed(3) + ')';
    var flt = [];
    if (P.white > .01) flt.push('brightness(' + (1 + 1.4 * P.white).toFixed(2) + ')');
    if (P.red > .01) flt.push('drop-shadow(0 0 6px rgba(229,72,77,' + (.9 * P.red).toFixed(2) + ')) saturate(' + (1 + P.red).toFixed(2) + ')');
    if (P.green > .01) flt.push('drop-shadow(0 0 7px rgba(70,200,110,' + (.85 * P.green).toFixed(2) + '))');
    if (P.glow > .01) flt.push('drop-shadow(0 0 8px ' + P.gc + (.9 * P.glow).toFixed(2) + '))');
    var fs = flt.join(' '), op = P.op < .999 ? P.op.toFixed(3) : '';
    if (pic._tf !== tf) { pic._tf = tf; pic.style.transform = tf; }
    if (pic._f !== fs) { pic._f = fs; pic.style.filter = fs; }
    if (pic._o !== op) { pic._o = op; pic.style.opacity = op; }
  }

  // numbers: at the hit, above the head, outlined; they pop during the stop, rise and fade; stacked when they land close
  function float(key, text, cls, s) {
    var d = document.createElement('span'), el = key ? uEl(key) : null, sc = $('scene'), vt = U.vt;
    d.className = 'fl ' + cls; d.textContent = text;
    var big = /big/.test(cls), x = el ? ux(el) : sc.clientWidth / 2, y = el ? uy(el) - 4 : sc.clientHeight * .36;
    if (big) x = Math.max(70, Math.min(sc.clientWidth - 70, x));
    var k = 0; U.fl.forEach(function (f) { if (f.key === key && vt - f.t0 < 450 && f.big === big) k++; });
    d.style.left = x + 'px'; d.style.top = Math.max(2, y - 17 * k - (big ? 20 : 0)) + 'px';
    $('floats').appendChild(d);
    U.fl.push({ el: d, key: key, t0: vt, stop: s ? s.stop : 0, pop: !!(s && !s.quiet && s.p >= 1), big: big, life: calm() ? 900 : big ? 1300 : 1000 });
    if (key && s && s.k === 'imp') U.stat.nums++;
    while (U.fl.length > 18) U.fl.shift().el.remove();
    act(vt + 1300);
  }
  function drawFloats() {
    var vt = U.vt, c = calm();
    U.fl = U.fl.filter(function (f) {
      var a = vt - f.t0; if (a > f.life) { f.el.remove(); return false; }
      var tf = 'translate(-50%,-12px)', op = 1;
      if (!c) {
        var s = f.pop ? (a < f.stop ? 1.5 : lerp(1.5, 1, eo(seg(a, f.stop, 140)))) : lerp(.85, 1, eo(seg(a, 0, 90)));
        var y = -(f.big ? 10 : f.pop ? 26 : 16) * eo(seg(a, f.stop, f.life - 240));
        tf = 'translate(-50%,' + y.toFixed(1) + 'px) scale(' + s.toFixed(3) + ')'; op = Math.min(f.pop ? 1 : seg(a, 0, 60), 1 - seg(a, f.life - 280, 280));
      }
      if (f.el._tf !== tf) { f.el._tf = tf; f.el.style.transform = tf; } f.el.style.opacity = op.toFixed(3);
      return true;
    });
  }
  // the fx canvas inside the scene: sparks, slash, arrow, pea, bubble, bolt, dust wave, rings, motes
  function sparks(x, y, n, col, d) { U.cfx.push({ k: 'spark', t0: U.vt, d: d || 320, x: x, y: y, n: Math.min(16, n), col: col }); act(U.vt + (d || 320)); }
  function ring(x, y, col, d) { U.cfx.push({ k: 'ring', t0: U.vt, d: d, x: x, y: y, col: col }); act(U.vt + d); }
  function drawCanvas() {
    var cv = $('fxc'), sc = $('scene'), w = sc.clientWidth, h = sc.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1), g = cv.getContext('2d'), vt = U.vt;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    var motes = 0;
    if (!calm()) PQ.live(ui.S).forEach(function (f) { if (f.wind > 0 && !f.blk && FO[f.kind].big) { var el = uEl('f-' + f.uid); if (el) { motes = 1; drawMotes(g, ux(el), uy(el) + el.offsetHeight * .5, vs('f-' + f.uid).wp, vt, FO[f.kind].boss); } } });
    if (calm()) U.cfx = [];
    U.cfx = U.cfx.filter(function (f) {
      var a = vt - f.t0; if (a < 0) return true; if (f.d && a > f.d) return false;
      var u = f.d ? a / f.d : f.u, i, an, r;
      g.save();
      if (f.k === 'spark') {
        for (i = 0; i < f.n; i++) { an = i / f.n * Math.PI * 2 + .3; r = 5 + 24 * eo(u) * (.6 + ((i * 7) % 5) / 10);
          g.strokeStyle = (f.col === 'gold' ? 'rgba(255,200,60,' : f.col === 'red' ? 'rgba(255,110,110,' : 'rgba(255,255,255,') + (1 - u) + ')';
          g.lineWidth = 3 * (1 - u) + .5; g.beginPath(); g.moveTo(f.x + Math.cos(an) * r * .5, f.y + Math.sin(an) * r * .5); g.lineTo(f.x + Math.cos(an) * r, f.y + Math.sin(an) * r); g.stroke(); }
        g.strokeStyle = 'rgba(28,26,58,' + (.25 * (1 - u)) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(f.x, f.y, 4 + 26 * eo(u), 0, 7); g.stroke();
      } else if (f.k === 'slash') {
        g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,' + ((1 - u) * .95) + ')'; g.shadowColor = f.big === 3 ? 'rgba(245,165,36,.9)' : 'rgba(62,99,221,.6)'; g.shadowBlur = 8; g.lineWidth = 3 + f.big * 1.5;
        var e = eo(Math.min(1, u * 2)); g.beginPath(); g.arc(f.x - 6, f.y + 4, 20 + f.big * 3, -3.2 + 1.6 * e, -2.2 + 1.6 * e); g.stroke();
      } else if (f.k === 'arrow') {
        g.translate(lerp(f.x0, f.x1, u), f.y - 9 * Math.sin(Math.PI * u)); g.rotate(-.3 * Math.cos(Math.PI * u));
        g.strokeStyle = '#8a5a2b'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(-14, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#5b5f6e'; g.beginPath(); g.moveTo(10, 0); g.lineTo(4, -3.5); g.lineTo(4, 3.5); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.moveTo(-38, 0); g.lineTo(-16, 0); g.stroke();
      } else if (f.k === 'pea') {
        var px = lerp(f.x0, f.x1, eio(u)), py = f.y - (f.arc || 6) * Math.sin(Math.PI * u), pr = f.big ? 6 : 4.5;
        g.fillStyle = 'rgba(' + f.col + ',.9)'; g.beginPath(); g.arc(px, py, pr, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(px - 1.5, py - 1.5, pr * .35, 0, 7); g.fill();
      } else if (f.k === 'bolt') {
        g.strokeStyle = 'rgba(255,214,120,' + (1 - u) + ')'; g.shadowColor = 'rgba(242,140,40,.9)'; g.shadowBlur = 10; g.lineWidth = 3 * (1 - u) + 1; g.beginPath(); g.moveTo(f.x0, f.y0);
        for (i = 1; i <= 6; i++) g.lineTo(lerp(f.x0, f.x1, i / 6) + (i < 6 ? ((i * 37) % 11 - 5) : 0), lerp(f.y0, f.y1, i / 6) + (i < 6 ? (i % 2 ? -8 : 8) : 0));
        g.stroke();
      } else if (f.k === 'ring') {
        g.strokeStyle = 'rgba(' + f.col + ',' + (1 - u) + ')'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(f.x, f.y, 12 + 22 * eo(u), 4 + 6 * eo(u), 0, 0, 7); g.stroke();
      } else if (f.k === 'wave') {
        var fx0 = lerp(f.x0, -30, eio(u)); g.globalAlpha = 1 - seg(a, f.d * .75, f.d * .25);
        for (i = 0; i < 9; i++) { g.fillStyle = 'rgba(150,140,170,.55)'; g.beginPath(); g.arc(fx0 + (i % 3) * 14, f.y - 10 - i * 7, 10 + (i % 4) * 3, 0, 7); g.fill(); }
        g.fillStyle = 'rgba(160,150,180,.22)'; g.fillRect(fx0, f.y - 80, Math.max(0, f.x0 - fx0), 80);
      }
      g.restore();
      return !f.once;
    });
    return motes || U.cfx.length > 0;
  }
  function drawMotes(g, x, y, p, t, boss) {
    var n = (boss ? 6 : 3) + Math.floor((boss ? 12 : 6) * p), i;
    for (i = 0; i < n; i++) { var an = i / 18 * Math.PI * 2 + t * .004 * (1 + p), rr = lerp(boss ? 80 : 50, boss ? 34 : 24, eio(p)) + ((i * 11) % 9);
      g.fillStyle = 'rgba(140,130,165,' + (.3 + .45 * p).toFixed(2) + ')'; g.beginPath(); g.arc(x + Math.cos(an) * rr, y + Math.sin(an) * rr * .55, 2.5 + (i % 3), 0, 7); g.fill(); }
  }
  // the tapped blocks fly as small orbs from the lane to their hero (a fixed layer over the page)
  function orb(r, heroEl, i, id) {
    var o = document.createElement('i'); o.className = 'orb c-' + id; $('orbs').appendChild(o);
    var hr = heroEl.getBoundingClientRect();
    U.orbs.push({ el: o, t0: U.vt + i * 25, x0: r.left + r.width / 2, y0: r.top + r.height / 2, x1: hr.left + hr.width / 2, y1: hr.top + hr.height * .6 });
    act(U.vt + 260);
  }
  function drawOrbs() {
    var vt = U.vt;
    U.orbs = U.orbs.filter(function (o) { var u = seg(vt, o.t0, 160); if (u >= 1 || calm()) { o.el.remove(); return false; }
      var e = eio(u), x = lerp(o.x0, o.x1, e), y = lerp(o.y0, o.y1, e) - 30 * Math.sin(Math.PI * e);
      o.el.style.transform = 'translate(' + (x - 6).toFixed(1) + 'px,' + (y - 6).toFixed(1) + 'px) scale(' + (1 - .4 * e).toFixed(2) + ')'; o.el.style.opacity = vt < o.t0 ? '0' : '1'; return true; });
  }
  function hitStop(ms) { if (calm()) return; U.stopUntil = Math.max(U.stopUntil || 0, performance.now() + ms); U.stat.stops.push(ms); }
  // bars: the fight bars (front, pale trail, green heal lead), the hero cards and the landscape chips, from the shown HP
  function bw(el, f) { if (!el) return; var w = (100 * Math.max(0, Math.min(1, f))).toFixed(1) + '%'; if (el._w !== w) { el._w = w; el.style.width = w; } }
  function drawBars() {
    for (var key in VS) {
      var v = VS[key], el = uEl(key); if (!el || !v.hp) continue;
      var m = v.max || 1, b = el.querySelector('.hpb');
      bw(b.querySelector('i'), shown(v) / m); bw(b.querySelector('s'), trail(v) / m); bw(b.querySelector('u'), v.lead && U.vt < v.lead.until ? v.lead.v / m : 0);
    }
    ui.S.heroes.forEach(function (h) {
      var v = VS['h-' + h.id]; if (!v || !v.hp) return;
      var a = shown(v), t = trail(v), dn = h.down && !v.q;
      document.querySelectorAll('[data-hc="' + h.id + '"]').forEach(function (c) {
        var card = c.classList.contains('hc');
        bw(c.querySelector(card ? '.hpbar i' : '.hb i'), a / h.max); bw(c.querySelector(card ? '.hpbar s' : '.hb s'), t / h.max);
        var tx = c.querySelector(card ? '.hp' : 'b'), html = dn ? 'Down' : card ? Math.round(a) + ' / ' + h.max + (h.sh ? ' +' + h.sh : '') : Math.round(a) + (h.sh ? '<small>+' + h.sh + '</small>' : '');
        if (tx && tx._t !== html) { tx._t = html; tx.innerHTML = html; }
      });
    });
  }
  function vloop(ts) {
    U.vraf = 0;
    if (!ui.S || U.view !== 'game' || (U.paused && !U.manual && !U.endT)) { U.vlast = 0; return; }
    var dt = U.vlast ? Math.min(50, ts - U.vlast) : 0; U.vlast = ts;
    if (performance.now() >= (U.stopUntil || 0)) U.vt += dt; // hit-stop: the show clock holds with the game clock
    var vt = U.vt, c = calm();
    while (U.shows.length && U.shows[0].at <= vt) play(U.shows.shift());
    var sc = $('scene'), sx = 0, sy = 0;
    U.shk = U.shk.filter(function (k) { var a = vt - k.t0; if (a > k.d) return false; if (a >= 0) { var z = k.amp * (1 - a / k.d); sx += z * Math.sin(a * .12); sy += z * Math.cos(a * .09) * .5; } return true; });
    var tf = c || (!sx && !sy) ? '' : 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px)'; if (sc._tf !== tf) { sc._tf = tf; sc.style.transform = tf; }
    var hold = !c && performance.now() < (U.stopUntil || 0);
    Object.keys(VS).forEach(function (key) {
      var v = VS[key], el = uEl(key); if (!el) { if (!v.q && key.charAt(0) === 'f') delete VS[key]; return; }
      apply(el, pose(key, v, el));
      if (v.die && vt - v.die > (c ? 0 : 340)) { el.remove(); delete VS[key]; }
    });
    var vig = 0; PQ.live(ui.S).forEach(function (f) { if (f.wind > 0 && !f.blk && FO[f.kind].big) vig = Math.max(vig, (FO[f.kind].big.all ? .32 : .18) * eio(vs('f-' + f.uid).wp)); });
    bo($('vign'), c ? 0 : vig); bgShake(tf ? sx : 0, tf ? sy : 0, hold, c ? 0 : vig);
    var fo = 0; if (U.flash) { if (vt >= U.flash.t0) fo = 1 - seg(vt, U.flash.t0, U.flash.d); if (vt > U.flash.t0 + U.flash.d) U.flash = null; }
    if (U.flash) $('flash').style.background = U.flash.col; bo($('flash'), fo);
    var cvs = drawCanvas(); drawFloats(); drawOrbs(); drawBars();
    if (ui.S.phase === 'walk' && !busy()) { sc.classList.add('walk'); bgWalk(); }
    if (U.endT && !U.ended && (!busy() || performance.now() - U.endT > 1400)) { U.ended = 1; finish(); return; }
    var winding = PQ.live(ui.S).some(function (f) { return f.wind > 0; });
    if (U.shows.length || vt < U.until || winding || cvs || U.fl.length || U.orbs.length || busy() || performance.now() < (U.stopUntil || 0) || sc._hold || sc._tf) U.vraf = requestAnimationFrame(vloop); else U.vlast = 0;
  }
  function bo(el, o) { var s = o > .001 ? o.toFixed(3) : '0'; if (el._o !== s) { el._o = s; el.style.opacity = s; } }
  function kickV() { if (!U.vraf && ui.S) U.vraf = requestAnimationFrame(vloop); }

  ui.VS = VS; // values the later parts read
})();
