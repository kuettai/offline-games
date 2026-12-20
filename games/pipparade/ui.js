// Pip Parade page: home (stage + charm), the fight (scene, party, block lane, charm), pause, end, How to play, save.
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
  if (save.run && !PQ.valid(save.run)) save.run = null;
  if (!save.stars) save.stars = {};
  var S = null, U = { view: 'home', stage: 0, paused: true, acc: 0, last: 0, saveT: 0, recorded: false, raf: 0 };
  PQArt.defs();
  PQArt.fill(document);

  function store() { if (S) save.run = S.phase !== 'won' && S.phase !== 'lost' ? S : null; write(KEY, save); }
  function show(v) {
    U.view = v;
    ['home', 'game', 'how'].forEach(function (k) { $('v-' + k).hidden = k !== v; });
    if (v === 'home') renderHome();
    window.scrollTo(0, 0);
  }
  function unlocked(i) { return i === 0 || !!save.stars[i - 1]; }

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
    var r = save.run;
    $('cont').hidden = !r;
    if (r) { $('cont-what').textContent = 'Stage ' + (r.stage + 1) + ': ' + ST[r.stage].name; $('cont-sub').textContent = 'Wave ' + (r.wave + 1) + ' of ' + ST[r.stage].waves.length + ' · ' + PQ.CHARMS[r.charm].name; }
  }
  $('stages').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b || b.disabled) return; U.stage = +b.getAttribute('data-st'); renderHome(); var f = $('stages').querySelector('[data-st="' + U.stage + '"]'); if (f) f.focus(); });
  $('charms').addEventListener('click', function (e) { var b = e.target.closest('[data-ch]'); if (!b) return; save.charm = b.getAttribute('data-ch'); write(KEY, save); renderHome(); var f = $('charms').querySelector('[data-ch="' + save.charm + '"]'); if (f) f.focus(); });
  $('b-start').addEventListener('click', function () {
    if (save.run && !confirm('Start a new fight? The one in progress ends.')) return;
    start(PQ.newRun(U.stage, save.charm, (Date.now() ^ (Math.random() * 1e9)) >>> 0));
  });
  $('b-cont').addEventListener('click', function () { if (save.run) start(save.run); });
  $('b-how').addEventListener('click', function () { backTo = 'home'; show('how'); });
  var backTo = 'home';
  document.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { show(backTo); if (backTo === 'game') pause(); }); });

  // How to play tables from the data
  $('how-heroes').innerHTML = PQ.ORDER.map(function (id) { var h = H[id]; return '<tr><td>' + h.name + ' (' + h.job + ', HP ' + h.hp + ')</td><td>' + h.skills.map(function (s, i) { return '<b>' + (i + 1) + ': ' + s + '</b> ' + h.says[i]; }).join('<br>') + '</td></tr>'; }).join('');
  $('how-charms').innerHTML = Object.keys(PQ.CHARMS).map(function (k) { return '<tr><td>' + PQ.CHARMS[k].name + '</td><td>' + PQ.CHARMS[k].says + '</td></tr>'; }).join('');
  $('how-foes').innerHTML = Object.keys(FO).map(function (k) { var f = FO[k]; return '<tr><td>' + f.name + '</td><td>' + foeSays(k) + '</td></tr>'; }).join('');
  function foeSays(k) {
    return { bunny: 'Melee: hits the front hero.', flicker: 'Ranged: hits any hero.', lid: 'Shield: lid up = takes half. A 3-chain or Big Slam knocks it off.', medic: 'Healer: heals the most hurt foe.',
      king: 'Boss: big hits, a Dust Storm on everyone every 8 s (it glows red first), calls Dust Bunnies.' }[k];
  }

  // ---- the fight -----------------------------------------------------------------------------
  function start(run) {
    S = run; U.recorded = false; U.saveT = 0; S.fx = [];
    save.run = S; write(KEY, save);
    show('game');
    $('room').textContent = ST[S.stage].name;
    $('scene').className = 'scene r' + (S.stage + 1);
    $('cpic').innerHTML = PQArt.svg(S.charm);
    $('units').innerHTML = ''; $('floats').innerHTML = '';
    $('skill').textContent = 'Tap a block for its skill. Wait for 3 of a colour for the big one.';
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

  var POS = { brew: 12, peg: 26, pip: 40 };
  function foePos(list) {
    var out = {}, x = 60;
    list.forEach(function (f, i) { if (FO[f.kind].boss) { out[f.uid] = 66; x = 84; } else { out[f.uid] = x; x += list[0] && FO[list[0].kind].boss ? 11 : 14; } if (i > 3) out[f.uid] = 95; });
    return out;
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
    $('capt').textContent = S.phase === 'walk' ? 'Walking…' : S.phase === 'fight' ? (PQ.rage(S) > 1 ? 'Foes are angry!' : 'Wave ' + (S.wave + 1)) : '';
    // party
    S.heroes.forEach(function (h) {
      var el = unitEl('h-' + h.id, 'h'); setArt(el, h.id);
      el.style.left = POS[h.id] + '%';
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
      el.style.left = pos[f.uid] + '%';
      el.querySelector('.hpb i').style.width = (100 * f.hp / f.max) + '%';
      el.querySelector('.tag').textContent = f.stun > 0 ? 'Stunned' : f.lid ? 'Lid' : d.boss && f.warn ? 'Storm!' : '';
      el.classList.toggle('warn', !!(d.boss && f.warn));
    });
    $('units').querySelectorAll('.u.f').forEach(function (el) { if (!seen[el.getAttribute('data-k')]) { if (!el._gone) { el._gone = 1; el.classList.add('gone'); setTimeout(function () { el.remove(); }, calm() ? 0 : 400); } } });
    sc.setAttribute('aria-label', 'Party: ' + S.heroes.map(function (h) { return H[h.id].name + ' ' + (h.down ? 'down' : h.hp + ' HP'); }).join(', ') +
      '. Foes: ' + (live.length ? live.map(function (f) { return FO[f.kind].name + ' ' + f.hp + ' HP' + (f.lid ? ', lid up' : '') + (f.stun > 0 ? ', stunned' : ''); }).join(', ') : 'none') + '.');
    // hero cards
    $('heroes').innerHTML = S.heroes.map(function (h) {
      return '<div class="pc hc c-' + h.id + (h.down ? ' down' : '') + '"><span class="face">' + PQArt.svg(h.id) + '</span><h3>' + H[h.id].name + '</h3><span class="hp">' + (h.down ? 'Down' : h.hp + ' / ' + h.max + (h.sh ? ' +' + h.sh : '')) + '</span>' +
        '<span class="hpbar"><i style="width:' + (100 * h.hp / h.max) + '%"></i></span></div>';
    }).join('');
    renderLane();
    var full = S.meter >= PQ.METER, cb = $('b-charm');
    $('ring').style.setProperty('--p', Math.round(100 * S.meter / PQ.METER));
    cb.classList.toggle('full', full);
    cb.disabled = !full || S.phase !== 'fight';
    cb.setAttribute('aria-label', PQ.CHARMS[S.charm].name + ', charm ' + S.meter + ' of ' + PQ.METER + (full ? ', ready: ' + PQ.CHARMS[S.charm].says : ''));
  }
  function laneSig() { return S.lane.join(',') + '|' + S.heroes.map(function (h) { return h.down; }).join(''); }
  function renderLane() {
    var sig = laneSig();
    if (U.laneSig === sig) return;
    var focus = document.activeElement && document.activeElement.closest && document.activeElement.closest('#lane') ? +document.activeElement.getAttribute('data-i') : -1;
    U.laneSig = sig;
    var g = PQ.groups(S.lane), html = '';
    g.forEach(function (x) {
      for (var j = 0; j < x.n; j++) {
        var i = x.at + j, pc = x.n === 1 ? '' : j === 0 ? ' gs' : j === x.n - 1 ? ' ge' : ' gm';
        html += '<button class="blk ' + x.c + ' g' + x.n + pc + '" type="button" data-i="' + i + '" aria-label="' + H[x.c].name + ', ' + (x.n > 1 ? x.n + '-chain' : '1 block') + ', ' + H[x.c].skills[x.n - 1] + ': ' + H[x.c].says[x.n - 1] + '">' +
          '<span class="ic">' + PQArt.svg('b-' + x.c) + '</span>' + (x.n > 1 && j === x.n - 1 ? '<span class="n">x' + x.n + '</span>' : '') + '</button>';
      }
    });
    for (var k = S.lane.length; k < PQ.LANE; k++) html += '<span class="slot" aria-hidden="true"></span>';
    $('lane').innerHTML = html;
    if (focus >= 0) { var b = $('lane').querySelector('[data-i="' + Math.min(focus, S.lane.length - 1) + '"]'); if (b) b.focus(); }
  }
  function tapAt(i) {
    if (!S || (U.paused && !U.manual)) return;
    var g = PQ.tap(S, i);
    if (g) { skillLine(g.c, g.n); after(); }
  }
  function skillLine(c, n) { $('skill').innerHTML = '<b>' + H[c].name + ' · ' + H[c].skills[n - 1] + '</b> ' + esc(H[c].says[n - 1]); }
  $('lane').addEventListener('click', function (e) { var b = e.target.closest('[data-i]'); if (b) tapAt(+b.getAttribute('data-i')); });
  $('lane').addEventListener('focusin', function (e) { var b = e.target.closest('[data-i]'); if (b && S) { var p = PQ.preview(S, +b.getAttribute('data-i')); if (p) $('skill').innerHTML = 'Tap: <b>' + H[p.c].name + ' · ' + p.name + '</b> ' + esc(H[p.c].says[p.n - 1]); } });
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
  function fx() {
    if (!S.fx || !S.fx.length) return;
    var q = S.fx; S.fx = [];
    var said = q.filter(function (e) { return /^(fall|wake|wave|clear|call|warn)$/.test(e.k); });
    if (q.length > 24) q = q.slice(-24).concat(said.filter(function (e) { return q.indexOf(e) < q.length - 24; })); // a long jump (tests, a slow frame): only the latest pictures, every spoken line
    q.forEach(function (e) {
      if (e.k === 'hit') { float('f-' + e.u, e.n, e.auto ? 'dmg sm' : 'dmg'); jolt('f-' + e.u, 'hurt'); }
      else if (e.k === 'hurt') { if (e.n) float('h-' + e.h, '-' + e.n, 'hurtn'); jolt('h-' + e.h, 'hurt'); }
      else if (e.k === 'heal' && e.n) float('h-' + e.h, '+' + e.n, 'heal');
      else if (e.k === 'shield') float('h-' + e.h, 'Shield', 'sh');
      else if (e.k === 'auto' || e.k === 'skill') jolt('h-' + e.h, 'act');
      else if (e.k === 'act') jolt('f-' + e.u, 'act');
      else if (e.k === 'fheal') float('f-' + e.u, '+' + e.n, 'heal');
      else if (e.k === 'lid') float('f-' + e.u, 'Lid off!', 'big');
      else if (e.k === 'fall') { float('h-' + e.h, H[e.h].name + ' is down', 'big'); say(H[e.h].name + ' is down.'); }
      else if (e.k === 'wake') { float('h-' + e.h, H[e.h].name + ' is back!', 'big'); say(H[e.h].name + ' is back.'); }
      else if (e.k === 'warn') { float('f-' + e.u, 'Dust Storm in 2', 'big'); say('Dust Storm in 2 seconds.'); }
      else if (e.k === 'storm') { float(null, 'Dust Storm!', 'big'); if (window.FX && FX.flash) FX.flash($('scene')); }
      else if (e.k === 'charm') { float(null, PQ.CHARMS[e.c].name + '!', 'big'); if (window.FX && FX.burst) FX.burst($('scene'), 18); }
      else if (e.k === 'wave') { say('Wave ' + (e.w + 1) + '. ' + PQ.live(S).map(function (f) { return FO[f.kind].name; }).join(', ') + '.'); }
      else if (e.k === 'clear') say('Wave cleared. Walking on.');
      else if (e.k === 'call') say('The Dust King calls a Dust Bunny.');
    });
    while ($('floats').children.length > 14) $('floats').firstChild.remove();
  }
  function say(t) { $('live').textContent = t; }

  // ---- end, pause, menu ----------------------------------------------------------------------
  function finish() {
    pause();
    var won = S.phase === 'won';
    if (!U.recorded) {
      U.recorded = true;
      if (won) save.stars[S.stage] = Math.max(save.stars[S.stage] || 0, S.stars);
      save.run = null; write(KEY, save);
      var ex = won ? { stars: S.stars } : {}; if (won && S.stage === ST.length - 1) ex.boss = 1;
      if (window.Stats) Stats.record('pipparade', { result: won ? 'win' : 'loss', level: 's' + (S.stage + 1), extra: ex });
      if (won && window.FX && FX.confetti) FX.confetti(40);
    }
    var next = won && S.stage + 1 < ST.length;
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + (won ? ST[S.stage].name + ' cleared!' : 'The party fell') + '</h2>' +
      (won ? starsHtml(S.stars, 'bigstars') + '<p>' + ['', 'Won.', 'Won with all three standing.', 'All three standing and 60% HP or more.'][S.stars] + '</p>'
        : '<span class="face">' + PQArt.svg(S.stage === ST.length - 1 && S.wave === ST[S.stage].waves.length - 1 ? 'king' : 'bunny') + '</span><p>Wave ' + (S.wave + 1) + ' of ' + ST[S.stage].waves.length + '. Try a different charm, or wait for more 3-chains.</p>') +
      '<div class="row2">' + (next ? '<button class="gb go" type="button" id="ov-next">Next stage</button>' : '') + '<button class="gb' + (next ? '' : ' go') + '" type="button" id="ov-again">' + (won ? 'Play again' : 'Try again') + '</button><button class="gb" type="button" id="ov-home">Home</button></div>';
    openOv();
    var st = S.stage;
    if (next) $('ov-next').onclick = function () { closeOv(); U.stage = st + 1; start(PQ.newRun(st + 1, save.charm, (Date.now() >>> 0))); };
    $('ov-again').onclick = function () { closeOv(); start(PQ.newRun(st, save.charm, (Date.now() >>> 0) ^ 7)); };
    $('ov-home').onclick = function () { closeOv(); U.stage = next ? st + 1 : st; S = null; show('home'); };
  }
  function pausePanel() {
    if (!S || U.view !== 'game' || S.phase === 'won' || S.phase === 'lost') return;
    pause();
    $('ov-panel').innerHTML = '<h2 id="ov-h">Paused</h2><p>' + esc(ST[S.stage].name) + ', wave ' + (S.wave + 1) + ' of ' + ST[S.stage].waves.length + '. Saved.</p>' +
      '<div class="row2"><button class="gb go" type="button" id="ov-go">Resume</button><button class="gb" type="button" id="ov-how">How to play</button><button class="gb" type="button" id="ov-quit">Home</button></div>';
    openOv();
    $('ov-go').onclick = function () { closeOv(); resume(); };
    $('ov-how').onclick = function () { closeOv(); backTo = 'game'; show('how'); };
    $('ov-quit').onclick = function () { closeOv(); store(); S = null; show('home'); };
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
    manual: function () { U.manual = true; pause(); }, start: function (st, ch, seed) { start(PQ.newRun(st, ch, seed)); if (U.manual) pause(); } };
  show('home');
})();
