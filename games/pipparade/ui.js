// Pip Parade page: home (stage + charm), the fight (scene, party, block lane, charm), pause, end, How to play, Library (library.js builds it), save.
// Time runs in PQ.TICK steps from requestAnimationFrame; paused when a panel is open or the page is hidden.
// Test hooks: window.PQUI = { get, advance(sec), save }.
(function () {
  'use strict';
  var KEY = 'og.pipparade.v1', H = PQ.HEROES, FO = PQ.FOES, ST = PQ.STAGES;
  var $ = function (id) { return document.getElementById(id); };
  var calm = function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); };
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* full or blocked: play on */ } }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var save = read(KEY);
  if (!save || save.v !== 1) save = { v: 1, run: null, stars: {}, charm: 'light' };
  if (save.run) PQ.fix(save.run);
  if (save.run && !PQ.valid(save.run)) save.run = null;
  if (!save.stars) save.stars = {};
  // v1.140 proto: hero XP (kept across runs) and the picked party, added to the same v1 save.
  if (!save.heroes) save.heroes = {};
  PQ.ALL.forEach(function (id) { if (!save.heroes[id]) save.heroes[id] = { xp: 0 }; });
  if (!Array.isArray(save.party) || save.party.length !== 3) save.party = PQ.ORDER.slice();
  if (!save.skills) save.skills = {}; // v2 proto: the skill each hero brings (0-2)
  if (save.captain === undefined || (save.captain !== null && !H[save.captain])) save.captain = null; // v1.147.0: the crowned hero (old saves: none)
  write(KEY, save);
  var S = null, U = { view: 'home', stage: 0, paused: true, acc: 0, last: 0, saveT: 0, recorded: false, raf: 0 };
  PQArt.defs();
  PQArt.fill(document);

  function store() { if (S) save.run = S.phase !== 'won' && S.phase !== 'lost' ? S : null; write(KEY, save); }
  // Landscape: a turned phone (short and wide). The CSS has the same query; the page adds the next-wave peek,
  // keeps units at their portrait spots in px, and puts Exit in the pause panel (the app bar is hidden in a fight).
  var landQ = window.matchMedia ? matchMedia('(orientation: landscape) and (max-height: 500px)') : null;
  function land() { return !!(landQ && landQ.matches); }
  if (landQ) { var onLand = function () { U.laneSig = ''; if (U.view === 'home') renderHome(); if (U.view === 'lib') renderLib(); if (S) render(); }; if (landQ.addEventListener) landQ.addEventListener('change', onLand); else if (landQ.addListener) landQ.addListener(onLand); }
  function show(v) {
    U.view = v; document.body.setAttribute('data-view', v);
    ['home', 'game', 'how', 'lib'].forEach(function (k) { $('v-' + k).hidden = k !== v; });
    if (v === 'home') renderHome();
    if (v === 'lib') renderLib();
    window.scrollTo(0, 0);
  }
  function unlocked(i) { return i === 0 || !!save.stars[i - 1]; }
  function starTotal() { var n = 0; for (var k in save.stars) n += save.stars[k] || 0; return n; }
  function heroOpen(id) { return starTotal() >= PQ.UNLOCK[id]; }
  function lvOf(id) { return PQ.levelOf(save.heroes[id].xp); }
  function levels() { var o = {}; PQ.ALL.forEach(function (id) { o[id] = lvOf(id); }); return o; }
  function xpBar(id) { var x = save.heroes[id].xp, l = lvOf(id), a = PQ.LEVELS[l - 1], b = PQ.LEVELS[l]; return b == null ? 100 : Math.round(100 * (x - a) / (b - a)); }
  function skOf(id) { var k = save.skills[id] | 0; return PQ.skillOpen(lvOf(id), k) ? k : 0; }
  function skills() { var o = {}; PQ.ALL.forEach(function (id) { o[id] = skOf(id); }); return o; }
  function capOpen(id) { return !!H[id] && lvOf(id) >= PQ.CAP.lv; }
  function captain() { return save.captain && save.party.indexOf(save.captain) >= 0 && capOpen(save.captain) ? save.captain : null; }
  function newRun(st, seed) { return PQ.newRun(st, save.charm, seed, save.party, levels(), skills(), captain()); }
  function crown(cls) { return '<span class="' + (cls || 'crown') + '" aria-hidden="true">' + PQArt.svg('crown') + '</span>'; }
  function pips(n) { var s = ''; for (var i = 0; i < PQ.CAP.bar; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="pips" aria-hidden="true">' + s + '</span>'; }
  function ultSays(id) { var u = PQ.ultText(id); return u.name + ': ' + u.says + '.'; }
  function chainSays(c, k, n) { var t = PQ.skillText(c, k); return (n > 1 ? 'x' + PQ.MUL[n] + ': ' : '') + t.says + (n === 3 ? '. 3-chain: ' + t.bonus : ''); }

  // ---- home ----------------------------------------------------------------------------------
  function starsHtml(n, cls) { var s = ''; for (var i = 0; i < 3; i++) s += '<i>' + PQArt.svg(i < n ? 'star' : 'starOff') + '</i>'; return '<span class="' + (cls || 'stars') + '" aria-hidden="true">' + s + '</span>'; }
  function renderHome() {
    if (!unlocked(U.stage)) U.stage = 0;
    $('stages').innerHTML = ST.map(function (s, i) {
      var on = unlocked(i), n = save.stars[i] || 0;
      return '<button class="pc st" type="button" data-st="' + i + '" aria-pressed="' + (i === U.stage) + '"' + (on ? '' : ' disabled') +
        ' aria-label="Stage ' + (i + 1) + ', ' + s.name + (on ? (n ? ', ' + n + ' of 3 stars' : ', not won yet') : ', locked') + '">' +
        '<b>' + (i + 1) + '</b><small>' + esc(s.name) + '</small>' + (on ? starsHtml(n) : '<span class="lock">Locked</span>') + '</button>';
    }).join('');
    $('charms').innerHTML = Object.keys(PQ.CHARMS).map(function (k) {
      var c = PQ.CHARMS[k];
      return '<button class="pc ch" type="button" data-ch="' + k + '" aria-pressed="' + (save.charm === k) + '"><span class="face">' + PQArt.svg(k) + '</span><div><h3>' + esc(c.name) + '</h3><p>' + esc(c.says) + '</p></div></button>';
    }).join('');
    save.party = save.party.filter(heroOpen);
    if (save.captain && !captain()) save.captain = null; // left the party
    var cap = captain();
    $('party').innerHTML = PQ.ALL.map(function (id) {
      var h = H[id], on = heroOpen(id), sel = save.party.indexOf(id) >= 0, l = lvOf(id);
      return '<button class="pc pk c-' + id + '" type="button" data-hero="' + id + '" aria-pressed="' + sel + '"' + (on ? '' : ' disabled') +
        ' aria-label="' + h.name + ', ' + h.job + (on ? ', level ' + l + (sel ? ', in the party' : '') + (id === cap ? ', Captain' : '') : ', locked, needs ' + PQ.UNLOCK[id] + ' stars') + '">' + (id === cap ? crown('capb') : '') +
        '<span class="face">' + PQArt.svg(id) + '</span><b>' + h.name + '</b><small>' + (on ? h.job + ' · Lv ' + l : PQ.UNLOCK[id] + ' stars') + '</small>' +
        (on ? '<span class="xp"><i style="width:' + xpBar(id) + '%"></i></span>' : '<span class="lock">Locked</span>') + '</button>';
    }).join('');
    document.querySelector('#v-home .party').innerHTML = save.party.slice().sort(function (x, y) { return H[y].role - H[x].role; }).map(function (id) { return '<span>' + PQArt.svg(id) + '</span>'; }).join('');
    var psort = save.party.slice().sort(function (a, b) { return H[a].role - H[b].role; });
    $('l-cap').textContent = 'Captain: tap 1 hero for the crown (Lv ' + PQ.CAP.lv + '+)';
    $('caps').innerHTML = psort.map(function (id) {
      var on = capOpen(id), u = PQ.ultText(id);
      return '<button class="pc cp c-' + id + '" type="button" data-cap="' + id + '" aria-pressed="' + (id === cap) + '"' + (on ? '' : ' disabled') +
        ' aria-label="Captain ' + H[id].name + (on ? ', Ultimate ' + u.name + '. ' + u.says : ', opens at level ' + PQ.CAP.lv) + '">' + (id === cap ? crown() : '') +
        '<span class="face">' + PQArt.svg(id) + '</span><b>' + H[id].name + '</b><small>' + (on ? esc(u.name) : 'Opens at Lv ' + PQ.CAP.lv) + '</small></button>';
    }).join('');
    $('ultd').innerHTML = cap ? '<b>' + esc(PQ.ultText(cap).name) + '</b>: ' + esc(PQ.ultText(cap).says) + '. ' + H[cap].name + ' blocks come a bit more often. Use ' + PQ.CAP.bar + ' ' + H[cap].name + ' blocks: a gold block drops in. Tap it to fire.'
      : psort.some(capOpen) ? 'No Captain. Tap a hero above to crown one.' : 'A hero at Lv ' + PQ.CAP.lv + ' can be Captain and gets an Ultimate.';
    var bigs = {}; ST[U.stage].waves.forEach(function (w) { w.forEach(function (k) { if (FO[k].big) bigs[FO[k].big.name] = 1; }); });
    var sorted = save.party.slice().sort(function (a, b) { return H[a].role - H[b].role; });
    $('skills').innerHTML = sorted.map(function (id) {
      var l = lvOf(id), cur = skOf(id), t = PQ.skillText(id, cur);
      return '<div class="pc skr c-' + id + '"><span class="face">' + PQArt.svg(id) + '</span><div class="sko" role="group" aria-label="' + H[id].name + ' skill">' +
        H[id].sk.map(function (q, k) {
          var on = PQ.skillOpen(l, k), tt = PQ.skillText(id, k);
          return '<button type="button" class="skb' + (q.guard ? ' gd' : '') + '" data-sk="' + id + ':' + k + '" aria-pressed="' + (k === cur) + '"' + (on ? '' : ' disabled') +
            ' aria-label="' + H[id].name + ': ' + tt.name + (on ? (q.guard ? ', guard' : '') + ', ' + tt.says + '. 3-chain: ' + tt.bonus : ', opens at level ' + PQ.SK_LV[k]) + '">' +
            (q.guard ? '<i class="gi">' + PQArt.svg('shieldIc') + '</i>' : '') + '<b>' + tt.name + '</b>' + (on ? '' : '<small>Lv ' + PQ.SK_LV[k] + '</small>') + '</button>';
        }).join('') + '</div><p class="skd"><b>' + t.name + '</b> ' + esc(t.says) + '. <span>3-chain: ' + esc(t.bonus) + '.</span></p></div>';
    }).join('');
    var names = Object.keys(bigs), guarded = sorted.some(function (id) { return H[id].sk[skOf(id)].guard; });
    $('skwarn').hidden = !names.length || guarded;
    $('skwarn').textContent = 'No guard skill in the party: ' + names.join(' and ') + ' will land in full.';
    $('l-party').textContent = 'Party ' + save.party.length + ' / 3 · ' + starTotal() + ' stars';
    $('b-start').disabled = save.party.length !== 3;
    var sn = PQLib.seen(libCtx()); $('lib-n').textContent = sn[0] + '/' + sn[1]; $('b-lib').setAttribute('aria-label', 'Library, ' + sn[0] + ' of ' + sn[1] + ' seen');
    var r = save.run;
    $('cont').hidden = !r;
    if (r) { $('cont-what').textContent = 'Stage ' + (r.stage + 1) + ': ' + ST[r.stage].name; $('cont-sub').textContent = 'Wave ' + (r.wave + 1) + ' of ' + ST[r.stage].waves.length + ' · ' + PQ.CHARMS[r.charm].name; }
  }
  $('stages').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b || b.disabled) return; U.stage = +b.getAttribute('data-st'); renderHome(); var f = $('stages').querySelector('[data-st="' + U.stage + '"]'); if (f) f.focus(); });
  $('party').addEventListener('click', function (e) {
    var b = e.target.closest('[data-hero]'); if (!b || b.disabled) return;
    var id = b.getAttribute('data-hero'), k = save.party.indexOf(id);
    if (k >= 0) save.party.splice(k, 1); else if (save.party.length < 3) save.party.push(id); else { say('The party is full. Tap a hero to take it out first.'); return; }
    write(KEY, save); renderHome(); var f = $('party').querySelector('[data-hero="' + id + '"]'); if (f) f.focus();
  });
  $('caps').addEventListener('click', function (e) {
    var b = e.target.closest('[data-cap]'); if (!b || b.disabled) return;
    var id = b.getAttribute('data-cap'); save.captain = save.captain === id ? null : id;
    write(KEY, save); renderHome(); var f = $('caps').querySelector('[data-cap="' + id + '"]'); if (f) f.focus();
  });
  $('skills').addEventListener('click', function (e) {
    var b = e.target.closest('[data-sk]'); if (!b || b.disabled) return;
    var p = b.getAttribute('data-sk').split(':'); save.skills[p[0]] = +p[1];
    write(KEY, save); renderHome(); var f = $('skills').querySelector('[data-sk="' + p[0] + ':' + p[1] + '"]'); if (f) f.focus();
  });
  $('charms').addEventListener('click', function (e) { var b = e.target.closest('[data-ch]'); if (!b) return; save.charm = b.getAttribute('data-ch'); write(KEY, save); renderHome(); var f = $('charms').querySelector('[data-ch="' + save.charm + '"]'); if (f) f.focus(); });
  $('b-start').addEventListener('click', function () {
    if (save.run && !confirm('Start a new fight? The one in progress ends.')) return;
    if (save.party.length !== 3) return;
    start(newRun(U.stage, (Date.now() ^ (Math.random() * 1e9)) >>> 0));
  });
  $('b-cont').addEventListener('click', function () { if (save.run) start(save.run); });
  $('b-how').addEventListener('click', function () { backTo = 'home'; show('how'); });
  var backTo = 'home';
  document.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { back(backTo); }); });

  // How to play (6 short lines) and the Library (v1.145.0). Both are built by library.js from the PQ tables.
  // libFrom: the view that opened the Library (home, how or game); Back goes there, and a fight comes back paused with its panel.
  $('how-body').innerHTML = PQLib.how();
  var lib = { tab: 'heroes', card: null }, libFrom = 'home';
  function libCtx() { return { stars: starTotal(), stageOpen: unlocked, level: lvOf, xp: function (id) { return save.heroes[id].xp; } }; }
  function renderLib() { $('v-lib').innerHTML = PQLib.page(libCtx(), lib, land()); }
  function openLib(tab) { if (U.view !== 'lib') libFrom = U.view; lib.tab = tab || 'heroes'; lib.card = null; show('lib'); }
  function back(to) { show(to); if (to === 'game') { if (S && S.phase !== 'won' && S.phase !== 'lost') pausePanel(); else show('home'); } }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-lib]'); if (b) openLib(b.getAttribute('data-lib')); });
  $('v-lib').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab],[data-card],[data-list],#lib-back'); if (!t) return;
    var focus = null;
    if (t.id === 'lib-back') { back(libFrom); return; }
    if (t.hasAttribute('data-tab')) { lib.tab = t.getAttribute('data-tab'); lib.card = null; focus = '[data-tab="' + lib.tab + '"]'; }
    else if (t.hasAttribute('data-card')) { lib.card = t.getAttribute('data-card'); focus = land() ? '[data-card="' + lib.card + '"]' : '[data-list]'; }
    else { focus = '[data-card="' + lib.card + '"]'; lib.card = null; }
    renderLib();
    var f = $('v-lib').querySelector(focus); if (f) f.focus();
    if (!land() && t.hasAttribute('data-card')) window.scrollTo(0, 0);
  });

  // ---- the fight -----------------------------------------------------------------------------
  function start(run) {
    S = run; U.recorded = false; U.saveT = 0; S.fx = []; U.ids = []; U.cols = []; U.nid = 0; U.chains = {}; U.laneSig = '';
    $('lane').querySelectorAll('.blk, .blk-gone').forEach(function (el) { el.remove(); });
    save.run = S; write(KEY, save);
    show('game');
    $('room').textContent = ST[S.stage].name;
    $('scene').className = 'scene r' + (S.stage + 1);
    $('cpic').innerHTML = PQArt.svg(S.charm);
    $('units').innerHTML = ''; $('floats').innerHTML = '';
    $('skill').textContent = 'Each block fires its hero\'s skill. 2 in a row: x2.2. 3 in a row: x3.6 and a bonus.';
    render(); resume();
    say(ST[S.stage].name + '. ' + PQ.STAGES[S.stage].waves.length + ' waves.');
  }
  function resume() {
    if (U.manual) return;
    if (!S || S.phase === 'won' || S.phase === 'lost') return;
    U.paused = false; U.last = 0; cancelAnimationFrame(U.raf); U.raf = requestAnimationFrame(frame);
  }
  function pause() { U.paused = true; cancelAnimationFrame(U.raf); if (S) store(); }
  function frame(t) {
    if (U.paused || !S) return;
    if (!U.last) U.last = t;
    if (t < (U.stopUntil || 0)) { U.last = t; U.raf = requestAnimationFrame(frame); return; } // hit-stop: time holds for a blink
    U.acc += Math.min(0.25, (t - U.last) / 1000); U.last = t;
    var n = 0;
    while (U.acc >= PQ.TICK - 1e-6 && n < 3) { U.acc -= PQ.TICK; advance(PQ.TICK); n++; }
    if (!U.paused) U.raf = requestAnimationFrame(frame);
  }
  function advance(sec) {
    if (!S) return;
    var steps = Math.round(sec / PQ.TICK);
    for (var k = 0; k < steps && S.phase !== 'won' && S.phase !== 'lost'; k++) {
      PQ.tick(S);
      if ((U.saveT += PQ.TICK) >= 1 - 1e-6) { U.saveT = 0; store(); }
    }
    after();
  }
  function after() { fx(); render(); if (S.phase === 'won' || S.phase === 'lost') finish(); }

  var POS = [40, 26, 12]; // front to back
  function foePos(list) {
    var out = {}, x = 60;
    list.forEach(function (f, i) { if (FO[f.kind].boss) { out[f.uid] = 66; x = 84; } else { out[f.uid] = x; x += list[0] && FO[list[0].kind].boss ? 11 : 14; } if (i > 3) out[f.uid] = 95; });
    return out;
  }
  // Portrait spots are % of a 370 px room. In a wider landscape room the units keep those px spots (the floor ahead is free).
  var PORT_W = 370;
  function X(p) { if (!land()) return p; var w = $('scene').clientWidth || PORT_W; return Math.round(p * PORT_W / w * 10) / 10; }
  // Landscape only: the next wave waits, faded, past a door on the free floor (walking: the wave about to come).
  function renderPeek() {
    var pk = $('peek'), w = ST[S.stage].waves, k = S.phase === 'walk' ? S.wave : S.wave + 1;
    var on = land() && (S.phase === 'walk' || S.phase === 'fight') && k < w.length, sw = $('scene').clientWidth || PORT_W;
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
    html += '<span class="nexttag" style="left:' + (100 * (door + 62 + last) / 2 / sw).toFixed(1) + '%">' + (S.phase === 'walk' ? 'Coming up' : 'Next wave') + '</span>';
    pk.innerHTML = html;
  }
  function unitEl(key, cls) {
    var el = $('units').querySelector('[data-k="' + key + '"]');
    if (!el) { el = document.createElement('div'); el.setAttribute('data-k', key); el.className = 'u ' + cls; el.innerHTML = '<div class="hpb"><i></i><b></b></div><span class="tag"></span><div class="pic"></div>'; $('units').appendChild(el); el._art = ''; }
    return el;
  }
  function setArt(el, id) { if (el._art !== id) { el._art = id; el.querySelector('.pic').innerHTML = PQArt.svg(id); } }
  function render() {
    if (!S) return;
    var sc = $('scene');
    sc.classList.toggle('walk', S.phase === 'walk');
    // waves
    var w = ST[S.stage].waves;
    $('waves').innerHTML = w.map(function (x, i) { return '<i class="' + (i < S.wave || S.phase === 'won' ? 'done' : i === S.wave ? 'on' : '') + (x[0] === 'king' ? ' boss' : '') + '"></i>'; }).join('');
    $('waves').setAttribute('aria-label', 'Wave ' + (S.wave + 1) + ' of ' + w.length);
    var wf = PQ.live(S).filter(function (f) { return f.wind > 0 && !f.blk; })[0];
    $('capt').textContent = S.phase === 'walk' ? 'Walking…' : S.phase === 'fight' ? (wf ? FO[wf.kind].big.name + ' in ' + wf.wind.toFixed(1) + ' s: Guard!' : PQ.rage(S) > 1 ? 'Foes are angry!' : 'Wave ' + (S.wave + 1)) : '';
    $('capt').classList.toggle('alarm', !!wf);
    // party
    S.heroes.forEach(function (h) {
      var el = unitEl('h-' + h.id, 'h'); setArt(el, h.id);
      el.style.left = X(POS[S.heroes.indexOf(h)]) + '%';
      el.classList.toggle('down', !!h.down);
      el.querySelector('.hpb i').style.width = (100 * h.hp / h.max) + '%';
      el.querySelector('.hpb b').style.width = Math.min(100, 100 * h.sh / h.max) + '%';
      el.querySelector('.tag').textContent = h.down ? 'Down' : h.sh ? 'Shield ' + h.sh : '';
    });
    // foes
    var live = PQ.live(S), pos = foePos(live), seen = {};
    live.forEach(function (f) {
      var d = FO[f.kind], el = unitEl('f-' + f.uid, 'f' + (d.boss ? ' boss' : '')); seen['f-' + f.uid] = 1;
      setArt(el, f.kind === 'lid' && !f.lid ? 'lidoff' : f.kind);
      el.style.left = X(pos[f.uid]) + '%';
      el.querySelector('.hpb i').style.width = (100 * f.hp / f.max) + '%';
      el.querySelector('.tag').textContent = f.stun > 0 ? 'Stunned' : f.wind > 0 ? (f.blk ? 'Blocked' : d.big.name + '!') : f.lid ? 'Lid' : '';
      el.classList.toggle('warn', f.wind > 0 && !f.blk);
      el.classList.toggle('blk', f.wind > 0 && !!f.blk);
      var wb = el.querySelector('.wind');
      if (f.wind > 0) {
        if (!wb) { wb = document.createElement('div'); wb.className = 'wind'; wb.innerHTML = '<span class="wi">' + PQArt.svg('warn') + '</span><span class="wt"><i></i></span>'; el.appendChild(wb); }
        wb.querySelector('.wi').innerHTML = PQArt.svg(f.blk ? 'shieldIc' : 'warn');
        wb.querySelector('i').style.width = Math.round(100 * (1 - f.wind / d.big.wind)) + '%';
      } else if (wb) wb.remove();
    });
    $('units').querySelectorAll('.u.f').forEach(function (el) { if (!seen[el.getAttribute('data-k')]) { if (!el._gone) { el._gone = 1; el.classList.add('gone'); setTimeout(function () { el.remove(); }, calm() ? 0 : 400); } } });
    sc.setAttribute('aria-label', 'Party: ' + S.heroes.map(function (h) { return H[h.id].name + ' ' + (h.down ? 'down' : h.hp + ' HP'); }).join(', ') +
      '. Foes: ' + (live.length ? live.map(function (f) { return FO[f.kind].name + ' ' + f.hp + ' HP' + (f.lid ? ', lid up' : '') + (f.stun > 0 ? ', stunned' : ''); }).join(', ') : 'none') + '.');
    renderPeek();
    // hero chips in the top bar (landscape; hidden in portrait)
    $('hchips').innerHTML = S.heroes.map(function (h) {
      var c = h.id === S.cap;
      return '<span class="hchip c-' + h.id + (h.down ? ' down' : '') + (c ? ' capt' : '') + '"><span class="face">' + PQArt.svg(h.id) + '</span><b>' + (h.down ? 'Down' : h.hp + (h.sh ? '<small>+' + h.sh + '</small>' : '')) + '</b>' +
        '<span class="hb"><i style="width:' + (100 * h.hp / h.max) + '%"></i></span>' + (c ? crown() + pips(S.star) : '') + '</span>';
    }).join('');
    // hero cards
    $('heroes').innerHTML = S.heroes.map(function (h) {
      var c = h.id === S.cap;
      return '<div class="pc hc c-' + h.id + (h.down ? ' down' : '') + (c ? ' capt' + (S.star >= PQ.CAP.bar ? ' full' : '') : '') + '"' + (c ? ' aria-label="Captain ' + H[h.id].name + ', ' + PQ.ULT[h.id].name + ' ' + S.star + ' of ' + PQ.CAP.bar + '"' : '') + '><span class="face">' + PQArt.svg(h.id) + '</span><h3>' + (c ? crown() : '') + H[h.id].name + ' <small>' + PQ.skillOf(S, h.id).name + '</small></h3><span class="hp">' + (h.down ? 'Down' : h.hp + ' / ' + h.max + (h.sh ? ' +' + h.sh : '')) + '</span>' +
        '<span class="hpbar"><i style="width:' + (100 * h.hp / h.max) + '%"></i></span>' + (c ? pips(S.star) : '') + '</div>';
    }).join('');
    renderLane();
    var full = S.meter >= PQ.METER, cb = $('b-charm');
    $('ring').style.setProperty('--p', Math.round(100 * S.meter / PQ.METER));
    cb.classList.toggle('full', full);
    cb.disabled = !full || S.phase !== 'fight';
    cb.setAttribute('aria-label', PQ.CHARMS[S.charm].name + ', charm ' + S.meter + ' of ' + PQ.METER + (full ? ', ready: ' + PQ.CHARMS[S.charm].says : ''));
  }
  // Each block keeps its element (by id), so it slides: in from the right, left to close a gap. A new chain glows.
  function laneSig() { return S.lane.join(',') + '|' + S.heroes.map(function (h) { return h.down; }).join('') + '|' + (anyWind() ? 1 : 0); }
  function anyWind() { return PQ.live(S).some(function (f) { return f.wind > 0 && !f.blk; }); }
  function syncIds() { // match the old blocks to the new lane, left to right; what is left over at the end is new
    var ids = [], j = 0, gone = [];
    for (var i = 0; i < S.lane.length; i++) {
      while (j < U.cols.length && U.cols[j] !== S.lane[i]) gone.push(U.ids[j++]);
      if (j < U.cols.length) ids.push(U.ids[j++]); else ids.push(++U.nid);
    }
    while (j < U.cols.length) gone.push(U.ids[j++]);
    U.ids = ids; U.cols = S.lane.slice();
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
    var g = PQ.groups(S.lane), wind = anyWind(), chains = {}, lane = $('lane'), slid = false;
    g.forEach(function (x) {
      var key = U.ids.slice(x.at, x.at + x.n).join('.');
      if (x.n > 1) chains[key] = 1;
      var fresh = x.n > 1 && !U.chains[key];
      for (var j = 0; j < x.n; j++) {
        var i = x.at + j, id = U.ids[i], el = blockEl(id), pc = x.n === 1 ? '' : j === 0 ? ' gs' : j === x.n - 1 ? ' ge' : ' gm';
        if (!el) {
          el = document.createElement('button'); el.type = 'button'; el.setAttribute('data-b', id);
          el.innerHTML = PQ.isGold(x.c) ? '<span class="ic">' + PQArt.svg('b-' + x.c.slice(1)) + '</span>' + crown('gc') + '<span class="ul">ULT</span><span class="n"></span>'
            : '<span class="ic">' + PQArt.svg('b-' + x.c) + '</span><span class="n"></span>';
          el.style.setProperty('--i', PQ.LANE); lane.appendChild(el); void el.offsetWidth; // start off the right end
        } else if (+el.getAttribute('data-i') !== i) slid = true;
        el.style.setProperty('--i', i);
        el.setAttribute('data-i', i);
        if (PQ.isGold(x.c)) { // the Captain's gold block: never chains; Iron Hug waits for a wind-up
          var gid = x.c.slice(1), ready = PQ.canUlt(S, gid) || (S.phase === 'walk' && !PQ.ULT[gid].wind);
          el.className = 'blk gold g1' + (ready ? '' : ' wait') + (wind && PQ.ULT[gid].wind ? ' guardme' : '');
          el.setAttribute('aria-label', 'Gold block: ' + H[gid].name + ' Ultimate, ' + ultSays(gid) + (ready ? '' : ' Waits for a big attack.'));
          continue;
        }
        el.className = 'blk ' + x.c + ' g' + x.n + pc + (fresh ? ' snap' : '') + (wind && PQ.skillOf(S, x.c).guard ? ' guardme' : '');
        el.querySelector('.n').textContent = x.n > 1 && j === x.n - 1 ? 'x' + x.n : '';
        el.setAttribute('aria-label', H[x.c].name + ', ' + (x.n > 1 ? x.n + '-chain' : '1 block') + ', ' + PQ.skillOf(S, x.c).name + ' ' + chainSays(x.c, S.sk[x.c] | 0, x.n) +
          (wind && PQ.skillOf(S, x.c).guard ? '. Blocks the big attack now.' : ''));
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
    if (!S || (U.paused && !U.manual)) return;
    var p = PQ.preview(S, i), g = PQ.tap(S, i);
    if (!g && p && p.gold) { var gi = p.c.slice(1); $('skill').innerHTML = '<b>' + esc(p.name) + '</b> ' + (S.phase !== 'fight' ? 'fires in a fight.' : PQ.ULT[gi].wind ? 'only while a big attack winds up. Keep it for the next red bar.' : ''); return; }
    if (g && PQ.isGold(g.c)) {
      var gf = U.ids.splice(g.at, 1); U.cols.splice(g.at, 1);
      if (window.FX && FX.burst && !calm()) { var ge = blockEl(gf[0]); if (ge) FX.burst(ge, 22, 1.4); }
      dropBlocks(gf, true); hitStop(90);
      var gid = g.c.slice(1); $('skill').innerHTML = '<b>' + H[gid].name + ' · ' + esc(PQ.ULT[gid].name) + '!</b> ' + esc(PQ.ultText(gid).says) + '.';
      after(); return;
    }
    if (g) {
      var fired = U.ids.splice(g.at, g.n); U.cols.splice(g.at, g.n);
      if (window.FX && FX.burst && !calm()) { var el = blockEl(fired[fired.length - 1]); if (el) FX.burst(el, 6 + g.n * 5, 0.6 + g.n * 0.3); }
      dropBlocks(fired, true);
      if (g.n === 3) hitStop(70);
      skillLine(g.c, g.n); after();
    }
  }
  function skillLine(c, n) { $('skill').innerHTML = '<b>' + H[c].name + ' · ' + PQ.skillOf(S, c).name + (n > 1 ? ' x' + PQ.MUL[n] : '') + '</b> ' + esc(chainSays(c, S.sk[c] | 0, n).replace(/^x[\d.]+: /, '')); }
  $('lane').addEventListener('click', function (e) { var b = e.target.closest('.blk[data-i]'); if (b) tapAt(+b.getAttribute('data-i')); });
  $('lane').addEventListener('focusin', function (e) { var b = e.target.closest('[data-i]'); if (b && S) { var p = PQ.preview(S, +b.getAttribute('data-i')); if (p && p.gold) $('skill').innerHTML = 'Tap: <b>' + esc(p.name) + '</b> ' + esc(PQ.ultText(p.c.slice(1)).says) + '.'; else if (p) $('skill').innerHTML = 'Tap: <b>' + H[p.c].name + ' · ' + p.name + (p.n > 1 ? ' x' + PQ.MUL[p.n] : '') + '</b> ' + esc(chainSays(p.c, S.sk[p.c] | 0, p.n).replace(/^x[\d.]+: /, '')); } });
  $('b-charm').addEventListener('click', function () { if (S && (!U.paused || U.manual) && PQ.useCharm(S)) { $('skill').innerHTML = '<b>' + PQ.CHARMS[S.charm].name + '!</b> ' + esc(PQ.CHARMS[S.charm].says); after(); } });

  // ---- effects -------------------------------------------------------------------------------
  function at(key) {
    var el = $('units').querySelector('[data-k="' + key + '"]');
    return el ? parseFloat(el.style.left) : 50;
  }
  function float(key, text, cls) {
    var d = document.createElement('span'); d.className = 'fl ' + cls; d.textContent = text;
    var x = key ? at(key) + (Math.random() * 8 - 4) : 50; if (/big/.test(cls)) x = Math.max(24, Math.min(76, x)); d.style.left = x + '%'; d.style.top = (key ? 18 + Math.random() * 14 : 40) + '%';
    $('floats').appendChild(d); setTimeout(function () { d.remove(); }, calm() ? 700 : 950);
  }
  function jolt(key, cls) {
    var el = $('units').querySelector('[data-k="' + key + '"]'); if (!el || calm()) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  }
  function hitStop(ms) { if (calm()) return; U.stopUntil = performance.now() + ms; }
  function shake(big) {
    if (calm()) return; var sc = $('scene');
    sc.classList.remove('shake', 'shake2'); void sc.offsetWidth; sc.classList.add(big ? 'shake2' : 'shake');
  }
  function fx() {
    if (!S.fx || !S.fx.length) return;
    var q = S.fx; S.fx = [];
    var said = q.filter(function (e) { return /^(fall|wake|wave|clear|call|wind|block|broke|gold|ult)$/.test(e.k); });
    if (q.length > 24) q = q.slice(-24).concat(said.filter(function (e) { return q.indexOf(e) < q.length - 24; })); // a long jump (tests, a slow frame): only the latest pictures, every spoken line
    q.forEach(function (e) {
      if (e.k === 'hit') {
        var bigHit = e.n >= 40 || e.crit;
        float('f-' + e.u, e.crit ? 'Crit ' + e.n : e.n, e.auto ? 'dmg sm' : bigHit ? 'dmg huge' + (e.crit ? ' crit' : '') : 'dmg'); jolt('f-' + e.u, 'hurt');
        if (bigHit && !e.auto) { hitStop(70); shake(); }
      }
      else if (e.k === 'hurt') { if (e.n) float('h-' + e.h, '-' + e.n, 'hurtn'); jolt('h-' + e.h, 'hurt'); }
      else if (e.k === 'heal' && e.n) float('h-' + e.h, '+' + e.n, 'heal');
      else if (e.k === 'shield') float('h-' + e.h, 'Shield', 'sh');
      else if (e.k === 'auto' || e.k === 'skill') jolt('h-' + e.h, 'act');
      else if (e.k === 'act') jolt('f-' + e.u, 'act');
      else if (e.k === 'fheal') float('f-' + e.u, '+' + e.n, 'heal');
      else if (e.k === 'lid') float('f-' + e.u, 'Lid off!', 'big');
      else if (e.k === 'fall') { float('h-' + e.h, H[e.h].name + ' is down', 'big'); say(H[e.h].name + ' is down.'); }
      else if (e.k === 'wake') { float('h-' + e.h, H[e.h].name + ' is back!', 'big'); say(H[e.h].name + ' is back.'); }
      else if (e.k === 'wind') { var wf = byUid(e.u); float('f-' + e.u, e.name + '!', 'big warnf'); say(FO[wf ? wf.kind : 'king'].name + ' winds up ' + e.name + (e.all ? ' on everyone' : '') + '. Guard now.'); }
      else if (e.k === 'block') { float('f-' + e.u, 'Blocked!', 'big blockf'); say('Blocked.'); }
      else if (e.k === 'broke') { float('f-' + e.u, 'Broken!', 'big blockf'); say('The big attack is broken.'); }
      else if (e.k === 'big') {
        float(null, e.name + (e.blk ? ': blocked' : '!'), 'big' + (e.blk ? ' blockf' : ' warnf'));
        if (!e.blk) { hitStop(80); shake(true); if (window.FX && FX.flash) FX.flash($('scene'), 'rgba(229,72,77,.35)'); } else shake();
      }
      else if (e.k === 'gold') { float('h-' + e.h, 'Gold block!', 'big goldf'); say('Gold block: ' + H[e.h].name + ' ' + PQ.ULT[e.h].name + ' is ready.'); }
      else if (e.k === 'ult') {
        var bn = document.createElement('div'); bn.className = 'ultban'; bn.innerHTML = crown() + '<b>' + esc(H[e.h].name + ' · ' + e.name) + '!</b><small>' + esc(PQ.ultText(e.h).says) + '</small>';
        $('floats').querySelectorAll('.ultban').forEach(function (x) { x.remove(); }); $('floats').appendChild(bn); setTimeout(function () { bn.remove(); }, calm() ? 1100 : 1500);
        say(H[e.h].name + ' fires ' + e.name + '.');
        if (!calm()) { if (window.FX && FX.flash) FX.flash($('scene'), 'rgba(245,197,66,.45)'); if (window.FX && FX.burst) FX.burst($('scene'), 24); shake(); }
      }
      else if (e.k === 'charm') { float(null, PQ.CHARMS[e.c].name + '!', 'big'); if (window.FX && FX.burst) FX.burst($('scene'), 18); }
      else if (e.k === 'wave') { say('Wave ' + (e.w + 1) + '. ' + PQ.live(S).map(function (f) { return FO[f.kind].name; }).join(', ') + '.'); }
      else if (e.k === 'clear') say('Wave cleared. Walking on.');
      else if (e.k === 'call') say('The Dust King calls a Dust Bunny.');
    });
    while ($('floats').children.length > 14) $('floats').firstChild.remove();
  }
  function say(t) { $('live').textContent = t; }
  function byUid(u) { for (var i = 0; i < S.foes.length; i++) if (S.foes[i].uid === u) return S.foes[i]; return null; }

  // ---- end, pause, menu ----------------------------------------------------------------------
  function finish() {
    pause();
    var won = S.phase === 'won';
    if (!U.recorded) {
      U.recorded = true;
      var before = starTotal(), gain = PQ.xpGain(S);
      if (won) save.stars[S.stage] = Math.max(save.stars[S.stage] || 0, S.stars);
      U.gain = S.party.map(function (id) { var l0 = lvOf(id); save.heroes[id].xp += gain; return { id: id, xp: gain, up: lvOf(id) > l0 ? lvOf(id) : 0 }; });
      U.opened = PQ.ALL.filter(function (id) { return PQ.UNLOCK[id] > before && PQ.UNLOCK[id] <= starTotal(); });
      save.run = null; write(KEY, save);
      var ex = won ? { stars: S.stars } : {}; if (won && S.stage === ST.length - 1) ex.boss = 1;
      if (window.Stats) Stats.record('pipparade', { result: won ? 'win' : 'loss', level: 's' + (S.stage + 1), extra: ex });
      if (won && window.FX && FX.confetti) FX.confetti(40);
    }
    var next = won && S.stage + 1 < ST.length;
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + (won ? ST[S.stage].name + ' cleared!' : 'The party fell') + '</h2>' +
      (won ? starsHtml(S.stars, 'bigstars') + '<p>' + ['', 'Won.', 'Won with all three standing.', 'All three standing and 60% HP or more.'][S.stars] + '</p>'
        : '<span class="face">' + PQArt.svg(S.stage === ST.length - 1 && S.wave === ST[S.stage].waves.length - 1 ? 'king' : 'bunny') + '</span><p>Wave ' + (S.wave + 1) + ' of ' + ST[S.stage].waves.length + '. Try a different charm, or wait for more 3-chains.</p>') +
      '<div class="xpl">' + (U.gain || []).map(function (x) { return '<span class="c-' + x.id + '"><i class="face">' + PQArt.svg(x.id) + '</i>' + H[x.id].name + ' +' + x.xp + ' XP' + (x.up ? ' <b>Level ' + x.up + '!</b>' : '') + '</span>'; }).join('') + '</div>' +
      ((U.opened || []).length ? '<p class="opened">New hero: <b>' + U.opened.map(function (id) { return H[id].name + ' the ' + H[id].job; }).join(', ') + '</b>. Pick them on the home page.</p>' : '') +
      '<div class="row2">' + (next ? '<button class="gb go" type="button" id="ov-next">Next stage</button>' : '') + '<button class="gb' + (next ? '' : ' go') + '" type="button" id="ov-again">' + (won ? 'Play again' : 'Try again') + '</button><button class="gb" type="button" id="ov-home">Home</button></div>';
    openOv();
    var st = S.stage;
    if (next) $('ov-next').onclick = function () { closeOv(); U.stage = st + 1; start(newRun(st + 1, (Date.now() >>> 0))); };
    $('ov-again').onclick = function () { closeOv(); start(newRun(st, (Date.now() >>> 0) ^ 7)); };
    $('ov-home').onclick = function () { closeOv(); U.stage = next ? st + 1 : st; S = null; show('home'); };
  }
  function pausePanel() {
    if (!S || U.view !== 'game' || S.phase === 'won' || S.phase === 'lost') return;
    pause();
    $('ov-panel').innerHTML = '<h2 id="ov-h">Paused</h2><p>' + esc(ST[S.stage].name) + ', wave ' + (S.wave + 1) + ' of ' + ST[S.stage].waves.length + '. Saved.</p>' +
      '<div class="row2"><button class="gb go" type="button" id="ov-go">Resume</button><button class="gb" type="button" id="ov-how">How to play</button><button class="gb" type="button" id="ov-lib">Library</button><button class="gb" type="button" id="ov-quit">Home</button>' +
      (land() ? '<button class="gb" type="button" id="ov-exit">Exit</button>' : '') + '</div>';
    openOv();
    $('ov-go').onclick = function () { closeOv(); resume(); };
    $('ov-how').onclick = function () { closeOv(); backTo = 'game'; show('how'); };
    $('ov-lib').onclick = function () { closeOv(); openLib('heroes'); };
    $('ov-quit').onclick = function () { closeOv(); store(); S = null; show('home'); };
    if ($('ov-exit')) $('ov-exit').onclick = function () { store(); var a = document.querySelector('[data-exit]'); if (a) a.click(); }; // the app bar's own Exit (js/app.js saves)
  }
  $('b-pause').addEventListener('click', pausePanel);
  function openOv() { $('ov').hidden = false; var b = $('ov-panel').querySelector('button'); if (b) b.focus(); }
  function closeOv() { $('ov').hidden = true; }
  $('b-menu').addEventListener('click', function () {
    var inGame = U.view === 'game' && S && S.phase !== 'won' && S.phase !== 'lost';
    if (inGame) pause();
    sheet('Pip Parade', [
      inGame ? { t: 'Resume', go: resume } : null,
      { t: 'Home', go: function () { if (S) store(); S = null; show('home'); } },
      { t: 'How to play', go: function () { backTo = inGame ? 'game' : 'home'; show('how'); } },
      { t: 'Library', go: function () { openLib('heroes'); } },
      inGame ? { t: 'Give up', go: function () { if (confirm('Give up this fight? It counts as a loss.')) { S.heroes.forEach(function (h) { h.hp = 0; h.down = 1; }); S.phase = 'lost'; finish(); } else resume(); } } : null
    ].filter(Boolean));
  });
  function sheet(title, opts) {
    var sh = $('sheet');
    sh.innerHTML = '<h2 id="sheet-h">' + esc(title) + '</h2><div class="row">' + opts.map(function (o, i) { return '<button class="gb' + (i === 0 ? ' go' : '') + '" type="button" data-o="' + i + '">' + esc(o.t) + '</button>'; }).join('') + '</div>';
    sh.hidden = false;
    sh.querySelectorAll('[data-o]').forEach(function (b) { b.addEventListener('click', function () { sh.hidden = true; var o = opts[+b.getAttribute('data-o')]; if (o.go) o.go(); }); });
    var f = sh.querySelector('[data-o]'); if (f) f.focus();
  }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') {
      if (U.view === 'lib' && $('sheet').hidden) { back(libFrom); return; }
      if (!$('sheet').hidden) { $('sheet').hidden = true; if (U.view === 'game' && S) resume(); return; }
      if (!$('ov').hidden) { if ($('ov-go')) $('ov-go').click(); return; }
      if (U.view === 'game') pausePanel(); return;
    }
    if (U.view !== 'game' || !S || !$('ov').hidden || !$('sheet').hidden) return;
    var k = e.key.toLowerCase();
    if (/^[1-8]$/.test(k)) { tapAt(+k - 1); e.preventDefault(); }
    else if (k === 'c') $('b-charm').click();
    else if (k === 'p') pausePanel();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !U.paused) pausePanel(); });
  window.addEventListener('pagehide', function () { if (S) store(); });

  window.PQUI = { get: function () { return S; }, advance: function (sec) { advance(sec); }, save: function () { return read(KEY); }, pause: pause,
    // tests: time moves only by advance(); start(stage, charm, seed) opens a fight with that seed.
    manual: function () { U.manual = true; pause(); }, start: function (st, ch, seed, party, sk, cap) { start(PQ.newRun(st, ch, seed, party, levels(), sk || skills(), cap === undefined ? captain() : cap)); if (U.manual) pause(); } };
  show('home');
})();
