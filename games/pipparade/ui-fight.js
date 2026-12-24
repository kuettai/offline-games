// Pip Parade page, part 3 of 5 (v1.190.0 split from ui.js): the fight: start, the frame loop, the scene's units,
// the room behind it (bg.js), hero cards, the block lane and taps.
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, FO = ui.FO, H = ui.H, KEY = ui.KEY, ST = ui.ST, U = ui.U, calm = ui.calm, save = ui.save; // fixed values from earlier parts
  // functions from the other parts (called at run time, so the order they load in does not matter)
  function back() { return ui.back.apply(this, arguments); }
  function barTo() { return ui.barTo.apply(this, arguments); }
  function bo() { return ui.bo.apply(this, arguments); }
  function busy() { return ui.busy.apply(this, arguments); }
  function chainSays() { return ui.chainSays.apply(this, arguments); }
  function crown() { return ui.crown.apply(this, arguments); }
  function drawBars() { return ui.drawBars.apply(this, arguments); }
  function esc() { return ui.esc.apply(this, arguments); }
  function feelReset() { return ui.feelReset.apply(this, arguments); }
  function fx() { return ui.fx.apply(this, arguments); }
  function kickV() { return ui.kickV.apply(this, arguments); }
  function land() { return ui.land.apply(this, arguments); }
  function pips() { return ui.pips.apply(this, arguments); }
  function say() { return ui.say.apply(this, arguments); }
  function show() { return ui.show.apply(this, arguments); }
  function stName() { return ui.stName.apply(this, arguments); }
  function store() { return ui.store.apply(this, arguments); }
  function ultSays() { return ui.ultSays.apply(this, arguments); }
  function vs() { return ui.vs.apply(this, arguments); }
  function write() { return ui.write.apply(this, arguments); }
  ui.X = X; ui.advance = advance; ui.after = after; ui.anyWind = anyWind; ui.bgAmp = bgAmp; ui.bgBoss = bgBoss; ui.bgPaint = bgPaint; ui.bgRest = bgRest; ui.bgShake = bgShake; ui.bgWalk = bgWalk; ui.bgX = bgX; ui.blockEl = blockEl; ui.dropBlocks = dropBlocks; ui.flyFrom = flyFrom; ui.foePos = foePos; ui.frame = frame; ui.laneSig = laneSig; ui.pause = pause; ui.pop = pop; ui.render = render; ui.renderLane = renderLane; ui.renderPeek = renderPeek; ui.renderStatus = renderStatus; ui.resume = resume; ui.setArt = setArt; ui.skillLine = skillLine; ui.start = start; ui.syncIds = syncIds; ui.tapAt = tapAt; ui.tpips = tpips; ui.unitEl = unitEl;
  // ---- the fight -----------------------------------------------------------------------------
  function start(run) {
    ui.S = run; U.world = ST[ui.S.stage].w; U.stage = ui.S.stage; U.recorded = false; U.saveT = 0; ui.S.fx = []; U.ids = []; U.cols = []; U.nid = 0; U.chains = {}; U.laneSig = '';
    $('lane').querySelectorAll('.blk, .blk-gone').forEach(function (el) { el.remove(); });
    save.run = ui.S; write(KEY, save);
    show('game');
    $('room').textContent = ui.S.cf != null ? 'Chute ' + (ui.S.cf % 10 + 1) + ' ' + PQ.stageOf(ui.S).name : stName(ui.S.stage) + ui.runTag(ui.S); // v1.195.0 a Chute floor
    $('scene').className = 'scene r' + (ST[ui.S.stage].w + 1);
    $('cpic').innerHTML = PQArt.svg(ui.S.charm);
    feelReset(); U.bg = null; bgPaint(); $('units').innerHTML = ''; $('floats').innerHTML = ''; $('orbs').innerHTML = ''; $('scene').style.transform = ''; $('scene')._tf = '';
    $('skill').textContent = 'Each block fires its hero\'s skill. 2 in a row: x2.2. 3 in a row: x3.6 and a bonus.';
    render(); resume();
    say($('room').textContent + '. ' + PQ.stageOf(ui.S).waves.length + ' waves. ' + PQWorlds.traits(ui.S.stage).map(function (c) { return c.t; }).join(', ') + '.');
  }
  function resume() {
    if (U.manual) return;
    if (!ui.S || ui.S.phase === 'won' || ui.S.phase === 'lost') return;
    U.paused = false; U.last = 0; cancelAnimationFrame(U.raf); U.raf = requestAnimationFrame(frame); kickV();
  }
  function pause() { U.paused = true; cancelAnimationFrame(U.raf); if (ui.S) store(); }
  function frame(t) {
    if (U.paused || !ui.S) return;
    if (!U.last) U.last = t;
    if (t < (U.stopUntil || 0)) { U.last = t; U.raf = requestAnimationFrame(frame); return; } // hit-stop: time holds for a blink
    U.acc += Math.min(0.25, (t - U.last) / 1000); U.last = t;
    var n = 0;
    while (U.acc >= PQ.TICK - 1e-6 && n < 3) { U.acc -= PQ.TICK; advance(PQ.TICK); n++; }
    if (!U.paused) U.raf = requestAnimationFrame(frame);
  }
  function advance(sec) {
    if (!ui.S) return;
    var steps = Math.round(sec / PQ.TICK);
    for (var k = 0; k < steps && ui.S.phase !== 'won' && ui.S.phase !== 'lost'; k++) {
      PQ.tick(ui.S);
      if ((U.saveT += PQ.TICK) >= 1 - 1e-6) { U.saveT = 0; store(); }
    }
    after();
  }
  // The end panel waits for the last swing and its numbers (at most 1.4 s); vloop opens it.
  function after() { fx(); render(); if ((ui.S.phase === 'won' || ui.S.phase === 'lost') && !U.endT) { U.endT = performance.now(); kickV(); } }

  var POS = [40, 26, 12]; // front to back
  // v1.175.0 rows: the front row from 58%, the back row behind it (from 79%, a gap first); squeezed to fit by 95%.
  function foePos(list) {
    var out = {}, x = 58, xs = [], back = false;
    list.forEach(function (f) {
      var d = FO[f.kind];
      if (d.row === 'b' && !back) { back = true; x = Math.max(x + 3, 79); }
      if (d.boss) { x = Math.max(x, 64); xs.push([f.uid, x]); x += 20; } else { xs.push([f.uid, x]); x += back ? 12 : 13; }
    });
    var last = xs.length ? xs[xs.length - 1][1] : 0, k = last > 95 ? (95 - 58) / (last - 58) : 1;
    xs.forEach(function (p) { out[p[0]] = Math.round((58 + (p[1] - 58) * k) * 10) / 10; });
    return out;
  }
  // Portrait spots are % of a 370 px room. In a wider landscape room the units keep those px spots (the floor ahead is free).
  var PORT_W = 370;
  function X(p) { if (!land()) return p; var w = $('scene').clientWidth || PORT_W; return Math.round(p * PORT_W / w * 10) / 10; }
  // Landscape only: the next wave waits, faded, past a door on the free floor (walking: the wave about to come).
  function renderPeek() {
    var pk = $('peek'), w = PQ.stageOf(ui.S).waves, k = ui.S.phase === 'walk' ? ui.S.wave : ui.S.wave + 1;
    var on = land() && (ui.S.phase === 'walk' || ui.S.phase === 'fight') && k < w.length, sw = $('scene').clientWidth || PORT_W;
    var sig = on ? k + '|' + sw : '';
    if (pk._sig === sig) return;
    pk._sig = sig;
    if (!on) { pk.innerHTML = ''; return; }
    var door = PORT_W + 40, html = '<i class="door" style="left:' + (100 * door / sw).toFixed(1) + '%"></i>', x = door + 62, last = x;
    w[k].forEach(function (kind) {
      var boss = !!FO[kind].boss; if (boss) x += 22;
      if (x > sw - 34) return;
      html += '<div class="u ghost' + (boss ? ' boss' : '') + '" style="left:' + (100 * x / sw).toFixed(1) + '%"><div class="pic">' + PQArt.svg(kind) + '</div></div>';
      last = x; x += boss ? 96 : 54;
    });
    html += '<span class="nexttag" style="left:' + (100 * (door + 62 + last) / 2 / sw).toFixed(1) + '%">' + (ui.S.phase === 'walk' ? 'Coming up' : 'Next wave') + '</span>';
    pk.innerHTML = html;
  }
  function unitEl(key, cls) {
    var el = $('units').querySelector('[data-k="' + key + '"]');
    if (!el) { el = document.createElement('div'); el.setAttribute('data-k', key); el.className = 'u ' + cls; el.innerHTML = '<div class="hpb"><s></s><u></u><i></i><b></b></div><span class="tag"></span><div class="pic"></div>'; el.style.setProperty('--bd', (-(U.nb = ((U.nb || 0) + 0.73) % 2.1)).toFixed(2) + 's'); $('units').appendChild(el); el._art = ''; }
    return el;
  }
  // ---- the room behind the fight (v1.164.0, bg.js; design block-quest/backgrounds) ---------------------------
  // far (the wall strip, a spot per wave), mid (edge props) and floor: built once per stage, theme, size or boss swap.
  // The walk moves them left at 30 / 60 / 100%; a shake moves far and mid less than the units; hit-stop holds the ambient.
  function bgBoss() { var w = PQ.stageOf(ui.S).waves[ui.S.wave]; return !!w && w.indexOf('king') >= 0; } // the Attic's dark boss room (bg.js BOSS) is the Dust King's only
  function bgPaint(fade) {
    var sc = $('scene'), w = sc.clientWidth, h = sc.clientHeight; if (!ui.S || !w || !h) return;
    var theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', boss = bgBoss();
    var key = [ST[ui.S.stage].w, theme, w, h, boss].join(); // v1.175.0: a room a world if (U.bg && U.bg.key === key) return;
    var B = PQBack.build(ST[ui.S.stage].w, { theme: theme, w: w, h: h, n: PQ.stageOf(ui.S).waves.length, boss: boss, id: U.bgn = (U.bgn || 0) + 1 }), p = B.pal, wv = U.bg ? U.bg.wv : -1;
    var am = B.amb.map(function (a) { return '<i class="am a-' + a.t + (a.m ? ' m' : '') + '" style="left:' + Math.round(a.x) + 'px;top:' + Math.round(a.y) + 'px' + (a.s ? ';--s:' + Math.round(a.s) + 'px' : '') + (a.dl ? ';animation-delay:-' + a.dl + 's' : '') + '"></i>'; }).join('');
    var bd = document.createElement('div'); bd.className = 'bd'; bd.setAttribute('aria-hidden', 'true');
    bd.style.cssText = 'height:' + B.fy + 'px;--bgg:' + p.g + ';--bghi:' + p.hi + ';--bgk:' + p.k + ';--bga:' + p.a;
    bd.innerHTML = '<div class="bdf"><div class="bds" style="width:' + B.fw + 'px">' + B.far + am + '</div></div><div class="bdm"><div class="bds">' + B.mid + '</div></div>';
    var fl = sc.querySelector('.floor'), old = sc.querySelector('.bd');
    sc.insertBefore(bd, fl); fl.innerHTML = '<div class="bds">' + B.floor + '</div>';
    if (old) { if (fade && !calm()) { old.classList.add('out'); setTimeout(function () { old.remove(); }, 650); } else old.remove(); }
    sc.classList.add('bdon'); sc.classList.toggle('bdboss', boss);
    U.bg = { key: key, B: B, boss: boss, far: bd.querySelector('.bdf'), mid: bd.querySelector('.bdm'), fs: bd.querySelector('.bdf .bds'), ms: bd.querySelector('.bdm .bds'), ls: fl.querySelector('.bds'), haze: bd.querySelector('.a-haze'), wv: wv, anims: [], tf: '' };
    bgRest();
  }
  function bgX(k) { return 'translateX(' + (-k * U.bg.B.step).toFixed(1) + 'px)'; } // the far strip at spot k
  function bgRest() { // the far strip's spot: the wave's own in a fight, the one before it until its walk starts
    var g = U.bg; if (!g) return; g.anims.forEach(function (a) { a.cancel(); }); g.anims = [];
    g.fs.style.transform = bgX(ui.S.phase === 'walk' && g.wv !== ui.S.wave ? ui.S.wave : ui.S.wave + 1);
  }
  function bgWalk() { // called on each render: a new walk starts the scroll once; leaving the walk lands it
    var g = U.bg; if (!g) return;
    if (ui.S.phase !== 'walk') { if (g.anims.length || g.wv !== ui.S.wave) { g.wv = ui.S.wave; bgRest(); } return; }
    if (busy() || g.wv === ui.S.wave) return;
    if (g.boss !== bgBoss()) { bgPaint(true); g = U.bg; } // the Dust King's wave: the room turns as the party walks in
    g.wv = ui.S.wave; if (calm()) { bgRest(); return; }
    var B = g.B, ms = Math.max(400, ui.S.walk * 1000), D = B.step / PQBack.WALK[0], o = { duration: ms, easing: 'linear' };
    g.fs.style.transform = bgX(ui.S.wave + 1);
    g.anims = [g.fs.animate([{ transform: bgX(ui.S.wave) }, { transform: bgX(ui.S.wave + 1) }], o),
      g.ms.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(' + (-D * PQBack.WALK[1]).toFixed(1) + 'px)' }], o),
      g.ls.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-' + B.tile + 'px)' }], { duration: ms * B.tile / D, iterations: D / B.tile, easing: 'linear' })];
  }
  function bgShake(sx, sy, hold, vig) { // far and mid take back part of the scene's shake
    var g = U.bg; if (!g) return;
    var k = g.boss ? PQBack.BOSS_SHAKE : PQBack.SHAKE, f = function (q) { return 'translate(' + (-(1 - q) * sx).toFixed(1) + 'px,' + (-(1 - q) * sy).toFixed(1) + 'px)'; }, t = sx || sy ? f(k[0]) : '';
    if (g.tf !== t) { g.tf = t; g.far.style.transform = t; g.mid.style.transform = t ? f(k[1]) : ''; }
    var sc = $('scene'); if (sc._hold !== hold) { sc._hold = hold; sc.classList.toggle('hold', hold); }
    if (g.haze) bo(g.haze, .22 + vig);
  }
  function bgAmp(s) { var a = s.shake; return U.bg && U.bg.boss && s.by && s.by.charAt(0) === 'f' ? Math.min(PQBack.AMP_CAP, a * PQBack.BOSS_AMP) : a; }
  new MutationObserver(function () { if (ui.S && U.view === 'game') bgPaint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', function () { if (ui.S && U.view === 'game' && !U.bgr) U.bgr = requestAnimationFrame(function () { U.bgr = 0; bgPaint(); }); });
  function setArt(el, id) { if (el._art !== id) { el._art = id; el.querySelector('.pic').innerHTML = PQArt.svg(id); } }
  function render() {
    if (!ui.S) return;
    var sc = $('scene');
    if (ui.S.phase !== 'walk') sc.classList.remove('walk'); else if (!busy()) sc.classList.add('walk'); // the walk waits for the last swing
    bgWalk();
    // waves
    var w = PQ.stageOf(ui.S).waves;
    $('waves').innerHTML = w.map(function (x, i) { return '<i class="' + (i < ui.S.wave || ui.S.phase === 'won' ? 'done' : i === ui.S.wave ? 'on' : '') + (FO[x[0]].boss ? ' boss' : '') + '"></i>'; }).join('');
    $('waves').setAttribute('aria-label', 'Wave ' + (ui.S.wave + 1) + ' of ' + w.length);
    var wf = PQ.live(ui.S).filter(function (f) { return f.wind > 0 && !f.blk; })[0];
    $('capt').textContent = ui.S.phase === 'walk' ? 'Walking…' : ui.S.phase === 'fight' ? (wf ? FO[wf.kind].big.name + ' in ' + wf.wind.toFixed(1) + ' s: Guard!' : PQ.rage(ui.S) > 1 ? 'Foes are angry!' : 'Wave ' + (ui.S.wave + 1)) : '';
    $('capt').classList.toggle('alarm', !!wf);
    // party
    ui.S.heroes.forEach(function (h) {
      var el = unitEl('h-' + h.id, 'h'); setArt(el, h.id);
      el.style.left = X(POS[ui.S.heroes.indexOf(h)]) + '%';
      var v = vs('h-' + h.id); v.max = h.max; if (!v.hp || (!v.q && v.hp.b !== h.hp)) barTo(v, h.hp, 'sync');
      el.classList.toggle('down', !!h.down && !v.q);
      el.classList.toggle('ep', !!(ui.S.gm && ui.S.gm[h.id] === 'e')); // gear (v1.163.0): an Epic glows under the hero
      el.querySelector('.hpb b').style.width = Math.min(100, 100 * h.sh / h.max) + '%';
      el.querySelector('.tag').textContent = h.down ? 'Down' : h.sh ? 'Shield ' + h.sh : '';
    });
    // foes
    var live = PQ.live(ui.S), pos = foePos(live), seen = {};
    live.forEach(function (f) {
      var d = FO[f.kind], el = unitEl('f-' + f.uid, 'f' + (d.boss ? ' boss' : '') + (d.row === 'b' ? ' back' : '')); seen['f-' + f.uid] = 1;
      if (!el._fb) { el._fb = 1; var bd = PQWorlds.foeBadge(f.kind); if (bd) el.insertAdjacentHTML('beforeend', '<span class="fbs" aria-hidden="true">' + bd + '</span>'); } // v1.175.0 armour / ward
      setArt(el, f.kind === 'lid' && !f.lid ? 'lidoff' : f.umb > 0 ? 'umbopen' : f.kind);
      var chg = d.charged && ui.S.foes.some(function (x) { return x.hp > 0 && x.mine === f.uid; });
      el.classList.toggle('umb', f.umb > 0);
      el.style.left = X(pos[f.uid]) + '%';
      var v = vs('f-' + f.uid); v.max = f.max; if (!v.hp || (!v.q && v.hp.b !== f.hp)) barTo(v, f.hp, 'sync');
      el.querySelector('.tag').textContent = f.stun > 0 ? 'Stunned' : f.wind > 0 ? (f.blk ? 'Blocked' : d.big.name + '!') : f.umb > 0 ? 'Umbrella' : chg ? 'Charged' : f.lid ? 'Lid' : '';
      el.classList.toggle('warn', f.wind > 0 && !f.blk);
      el.classList.toggle('blk', f.wind > 0 && !!f.blk);
      var wb = el.querySelector('.wind');
      if (f.wind > 0) {
        if (!wb) { wb = document.createElement('div'); wb.className = 'wind'; wb.innerHTML = '<span class="wi">' + PQArt.svg('warn') + '</span><span class="wt"><i></i></span>'; el.appendChild(wb); }
        wb.querySelector('.wi').innerHTML = PQArt.svg(f.blk ? 'shieldIc' : 'warn');
        wb.querySelector('i').style.width = Math.round(100 * (1 - f.wind / d.big.wind)) + '%';
      } else if (wb) wb.remove();
    });
    $('units').querySelectorAll('.u.f').forEach(function (el) { var k = el.getAttribute('data-k'); if (!seen[k]) { var v = vs(k); el.classList.remove('warn', 'blk'); var wb = el.querySelector('.wind'); if (wb) wb.remove();
      if (!v.die && !v.q && !U.shows.some(function (s) { return s.u === k; })) { v.die = U.vt || 1; kickV(); } } }); // a beaten foe stays for its last hit, then pops
    sc.setAttribute('aria-label', 'Party: ' + ui.S.heroes.map(function (h) { return H[h.id].name + ' ' + (h.down ? 'down' : h.hp + ' HP'); }).join(', ') +
      '. Foes: ' + (live.length ? live.map(function (f) { var fs = PQWorlds.foeSays(f.kind); return FO[f.kind].name + ' ' + f.hp + ' HP' + (fs ? ', ' + fs : '') + (f.lid ? ', lid up' : '') + (f.umb > 0 ? ', umbrella up' : '') + (f.stun > 0 ? ', stunned' : '') + PQCues.clockSays(f); }).join(', ') : 'none') + '.');
    renderPeek();
    // hero chips in the top bar (landscape; hidden in portrait) and hero cards: rebuilt only when their shape changes;
    // drawBars() fills the HP words and bars from the shown HP (they wait for the hit)
    var csig = ui.S.heroes.map(function (h) { return h.id + (h.down && !vs('h-' + h.id).q ? 'd' : '') + (ui.S.sk[h.id] | 0); }).join() + '|' + ui.S.cap + ui.S.star + JSON.stringify(ui.S.tr || {});
    if (U.cardSig !== csig) {
      U.cardSig = csig;
      $('hchips').innerHTML = ui.S.heroes.map(function (h) {
        var c = h.id === ui.S.cap, dn = h.down && !vs('h-' + h.id).q;
        return '<span class="hchip c-' + h.id + (dn ? ' down' : '') + (c ? ' capt' : '') + '" data-hc="' + h.id + '"><span class="face">' + PQArt.svg(h.id) + '</span><b></b>' +
          '<span class="hb"><s></s><i></i></span>' + (c ? crown() + pips(ui.S.star) : '') + tpips(h.id) + '<span class="sts"></span></span>';
      }).join('');
      $('heroes').innerHTML = ui.S.heroes.map(function (h) {
        var c = h.id === ui.S.cap, dn = h.down && !vs('h-' + h.id).q;
        return '<div class="pc hc c-' + h.id + (dn ? ' down' : '') + (c ? ' capt' + (ui.S.star >= PQ.CAP.bar ? ' full' : '') : '') + '" data-hc="' + h.id + '"' + (c ? ' aria-label="Captain ' + H[h.id].name + ', ' + PQ.ULT[h.id].name + ' ' + ui.S.star + ' of ' + PQ.CAP.bar + '"' : '') + '><span class="face">' + PQArt.svg(h.id) + '</span><h3>' + (c ? crown() : '') + H[h.id].name + ' <small>' + PQ.skillOf(ui.S, h.id).name + '</small></h3><span class="hp"></span>' +
          '<span class="hpbar"><s></s><i></i></span>' + (c ? pips(ui.S.star) : '') + tpips(h.id) + PQGearUI.fightMark(ui.S, h.id) + '<span class="sts" role="status"></span></div>';
      }).join('');
    }
    drawBars();
    renderStatus();
    renderLane(); PQCues.render(ui.S);
    var full = ui.S.meter >= PQ.METER, cb = $('b-charm');
    $('ring').style.setProperty('--p', Math.round(100 * ui.S.meter / PQ.METER));
    cb.classList.toggle('full', full);
    cb.disabled = !full || ui.S.phase !== 'fight';
    cb.setAttribute('aria-label', PQ.CHARMS[ui.S.charm].name + ', charm ' + ui.S.meter + ' of ' + PQ.METER + (full ? ', ready: ' + PQ.CHARMS[ui.S.charm].says : ''));
  }
  // Each block keeps its element (by id), so it slides: in from the right, left to close a gap. A new chain glows.
  // v1.190.0 Tricks: a hero at Lv 5+ (not the Captain) fills 1 of TRICK.bar silver pips per block used
  function tpips(id) { var n = ui.S.tr && ui.S.tr[id]; if (n == null) return ''; var t = ''; for (var i = 0; i < PQ.TRICK.bar; i++) t += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="pips sv" aria-label="Trick ' + n + ' of ' + PQ.TRICK.bar + '">' + t + '</span>'; }
  function laneSig() { return ui.S.lane.join(',') + '|' + ui.S.heroes.map(function (h) { return h.down + (h.daze > 0 ? 'z' : ''); }).join('') + '|' + (anyWind() ? 1 : 0); }
  function renderStatus() { PQCues.status(ui.S, calm()); } // v1.175.0 status icons (moved to cues.js in v1.187.0)
  function anyWind() { return PQ.live(ui.S).some(function (f) { return f.wind > 0 && !f.blk; }); }
  function syncIds() { // match the old blocks to the new lane, left to right; what is left over at the end is new
    var ids = [], j = 0, gone = [];
    for (var i = 0; i < ui.S.lane.length; i++) {
      while (j < U.cols.length && U.cols[j] !== ui.S.lane[i]) gone.push(U.ids[j++]);
      if (j < U.cols.length) ids.push(U.ids[j++]); else ids.push(++U.nid);
    }
    while (j < U.cols.length) gone.push(U.ids[j++]);
    U.ids = ids; U.cols = ui.S.lane.slice();
    return gone;
  }
  function blockEl(id) { return $('lane').querySelector('[data-b="' + id + '"]'); }
  function dropBlocks(list, fired) {
    list.forEach(function (id) {
      var el = blockEl(id); if (!el) return;
      el.className = 'blk-gone' + (fired ? ' fired' : ''); el.removeAttribute('data-i'); el.disabled = true; el.tabIndex = -1;
      setTimeout(function () { el.remove(); }, calm() ? 0 : 260);
    });
  }
  function renderLane() {
    var sig = laneSig();
    if (U.laneSig === sig) return;
    U.laneSig = sig;
    dropBlocks(syncIds(), false);
    var g = PQ.groups(ui.S.lane), wind = anyWind(), chains = {}, lane = $('lane'), slid = false;
    g.forEach(function (x) {
      var key = U.ids.slice(x.at, x.at + x.n).join('.');
      if (x.n > 1) chains[key] = 1;
      var fresh = x.n > 1 && !U.chains[key];
      for (var j = 0; j < x.n; j++) {
        var i = x.at + j, id = U.ids[i], el = blockEl(id), pc = x.n === 1 ? '' : j === 0 ? ' gs' : j === x.n - 1 ? ' ge' : ' gm';
        if (!el) {
          el = document.createElement('button'); el.type = 'button'; el.setAttribute('data-b', id);
          el.innerHTML = PQ.isGold(x.c) ? '<span class="ic">' + PQArt.svg('b-' + x.c.slice(1)) + '</span>' + crown('gc') + '<span class="ul">ULT</span><span class="n"></span>'
            : PQ.isSilver(x.c) ? '<span class="ic">' + PQArt.svg('b-' + x.c.slice(1)) + '</span><span class="ul">TRICK</span><span class="n"></span>'
            : '<span class="ic">' + PQArt.svg('b-' + x.c) + '</span><span class="n"></span>';
          el.style.setProperty('--i', PQ.LANE); lane.appendChild(el); void el.offsetWidth; // start off the right end
        } else if (+el.getAttribute('data-i') !== i) slid = true;
        el.style.setProperty('--i', i);
        el.setAttribute('data-i', i);
        if (PQ.isGold(x.c)) { // the Captain's gold block: never chains; Iron Hug waits for a wind-up
          var gid = x.c.slice(1), ready = PQ.canUlt(ui.S, gid) || (ui.S.phase === 'walk' && !PQ.ULT[gid].wind);
          el.className = 'blk gold g1' + (ready ? '' : ' wait') + (wind && PQ.ULT[gid].wind ? ' guardme' : '');
          el.setAttribute('aria-label', 'Gold block: ' + H[gid].name + ' Ultimate, ' + ultSays(gid) + (ready ? '' : ' Waits for a big attack.'));
          continue;
        }
        if (PQ.isSilver(x.c)) { // v1.190.0 a hero's silver Trick block: its skill as a 3-chain, never chains
          var sid = x.c.slice(1), sdz = PQ.hero(ui.S, sid).daze > 0;
          el.className = 'blk silver c-' + sid + ' g1' + (ui.S.phase !== 'fight' || sdz ? ' wait' : '') + (wind && PQ.skillOf(ui.S, sid).guard ? ' guardme' : '');
          el.setAttribute('aria-label', 'Silver block: ' + H[sid].name + ' Trick, ' + PQ.skillOf(ui.S, sid).name + ' as a 3-chain: ' + chainSays(sid, ui.S.sk[sid] | 0, 3).replace(/^x[\d.]+: /, '') + (sdz ? '. ' + H[sid].name + ' is dazed: it waits.' : ''));
          continue;
        }
        var dz = PQ.hero(ui.S, x.c).daze > 0; // v1.175.0 a dazed hero's blocks wait
        el.className = 'blk ' + x.c + ' g' + x.n + pc + (fresh ? ' snap' : '') + (wind && PQ.skillOf(ui.S, x.c).guard ? ' guardme' : '') + (dz ? ' dz' : '');
        el.querySelector('.n').textContent = x.n > 1 && j === x.n - 1 ? 'x' + x.n : '';
        el.setAttribute('aria-label', H[x.c].name + ', ' + (x.n > 1 ? x.n + '-chain' : '1 block') + ', ' + PQ.skillOf(ui.S, x.c).name + ' ' + chainSays(x.c, ui.S.sk[x.c] | 0, x.n) +
          (wind && PQ.skillOf(ui.S, x.c).guard ? '. Blocks the big attack now.' : '') + (dz ? '. ' + H[x.c].name + ' is dazed: it waits.' : ''));
      }
      if (fresh && slid && !calm()) pop(blockEl(U.ids[x.at + x.n - 1]));
    });
    U.chains = chains;
  }
  function pop(el) { // a tiny spark where a chain snapped together
    if (!el) return;
    var p = document.createElement('i'); p.className = 'pop'; p.style.left = el.offsetLeft + el.offsetWidth / 2 + 'px';
    $('lane').appendChild(p); setTimeout(function () { p.remove(); }, 450);
  }
  function tapAt(i) {
    if (!ui.S || (U.paused && !U.manual)) return;
    var p = PQ.preview(ui.S, i), g = PQ.tap(ui.S, i);
    if (!g && p && p.gold) { var gi = p.c.slice(1); $('skill').innerHTML = '<b>' + esc(p.name) + '</b> ' + (ui.S.phase !== 'fight' ? 'fires in a fight.' : PQ.ULT[gi].wind ? 'only while a big attack winds up. Keep it for the next red bar.' : ''); return; }
    if (g && PQ.isGold(g.c)) {
      var gf = U.ids.splice(g.at, 1); U.cols.splice(g.at, 1);
      flyFrom(g.c.slice(1), gf); dropBlocks(gf, true);
      var gid = g.c.slice(1); $('skill').innerHTML = '<b>' + H[gid].name + ' · ' + esc(PQ.ULT[gid].name) + '!</b> ' + esc(PQ.ultText(gid).says) + '.';
      after(); return;
    }
    if (g && PQ.isSilver(g.c)) {
      var sf = U.ids.splice(g.at, 1), si = g.c.slice(1); U.cols.splice(g.at, 1);
      flyFrom(si, sf); dropBlocks(sf, true); skillLine(si, 3); $('skill').insertAdjacentHTML('afterbegin', '<b class="trw">Trick!</b> '); after(); return;
    }
    if (g) {
      var fired = U.ids.splice(g.at, g.n); U.cols.splice(g.at, g.n);
      flyFrom(g.c, fired); dropBlocks(fired, true);
      skillLine(g.c, g.n); after();
    }
  }
  // the hero's move picks these up and flies them in (the hit-stop now comes at the impact, PQFeel.STOP)
  function flyFrom(id, ids) { U.orbsFrom = calm() ? null : { id: 'h-' + id, rects: ids.map(function (b) { var el = blockEl(b); return el ? el.getBoundingClientRect() : null; }).filter(Boolean) }; }
  function skillLine(c, n) { $('skill').innerHTML = '<b>' + H[c].name + ' · ' + PQ.skillOf(ui.S, c).name + (n > 1 ? ' x' + PQ.MUL[n] : '') + '</b> ' + esc(chainSays(c, ui.S.sk[c] | 0, n).replace(/^x[\d.]+: /, '')); }
  $('lane').addEventListener('click', function (e) { var b = e.target.closest('.blk[data-i]'); if (b) tapAt(+b.getAttribute('data-i')); });
  $('lane').addEventListener('focusin', function (e) { var b = e.target.closest('[data-i]'); if (b && ui.S) { var p = PQ.preview(ui.S, +b.getAttribute('data-i')); if (p && p.gold) $('skill').innerHTML = 'Tap: <b>' + esc(p.name) + '</b> ' + esc(PQ.ultText(p.c.slice(1)).says) + '.'; else if (p && p.silver) $('skill').innerHTML = 'Tap: <b>' + H[p.c.slice(1)].name + ' Trick · ' + p.name + ' x' + PQ.MUL[3] + '</b> ' + esc(chainSays(p.c.slice(1), ui.S.sk[p.c.slice(1)] | 0, 3).replace(/^x[\d.]+: /, '')); else if (p) $('skill').innerHTML = 'Tap: <b>' + H[p.c].name + ' · ' + p.name + (p.n > 1 ? ' x' + PQ.MUL[p.n] : '') + '</b> ' + esc(chainSays(p.c, ui.S.sk[p.c] | 0, p.n).replace(/^x[\d.]+: /, '')); } });
  $('b-charm').addEventListener('click', function () { if (ui.S && (!U.paused || U.manual) && PQ.useCharm(ui.S)) { $('skill').innerHTML = '<b>' + PQ.CHARMS[ui.S.charm].name + '!</b> ' + esc(PQ.CHARMS[ui.S.charm].says); after(); } });

})();
