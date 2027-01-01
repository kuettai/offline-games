// Pip Parade page, part 5 of 5 (v1.190.0 split from ui.js): the end panel (XP, loot, errands), pause, the menu,
// keys, page hide, the test hooks (window.PQUI) and the boot (show Home, the one-time notes).
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, H = ui.H, KEY = ui.KEY, ST = ui.ST, U = ui.U, VS = ui.VS, farm = ui.farm, save = ui.save, wasReset = ui.wasReset; // fixed values from earlier parts
  // functions from the other parts (called at run time, so the order they load in does not matter)
  function advance() { return ui.advance.apply(this, arguments); }
  function back() { return ui.back.apply(this, arguments); }
  function busy() { return ui.busy.apply(this, arguments); }
  function captain() { return ui.captain.apply(this, arguments); }
  function esc() { return ui.esc.apply(this, arguments); }
  function gearRun() { return ui.gearRun.apply(this, arguments); }
  function heroOpen() { return ui.heroOpen.apply(this, arguments); }
  function land() { return ui.land.apply(this, arguments); }
  function levels() { return ui.levels.apply(this, arguments); }
  function lvOf() { return ui.lvOf.apply(this, arguments); }
  function newRun() { return ui.newRun.apply(this, arguments); }
  function openLib() { return ui.openLib.apply(this, arguments); }
  function pause() { return ui.pause.apply(this, arguments); }
  function read() { return ui.read.apply(this, arguments); }
  function resume() { return ui.resume.apply(this, arguments); }
  function say() { return ui.say.apply(this, arguments); }
  function show() { return ui.show.apply(this, arguments); }
  function shown() { return ui.shown.apply(this, arguments); }
  function skills() { return ui.skills.apply(this, arguments); }
  function stName() { return ui.stName.apply(this, arguments); }
  function starTotal() { return ui.starTotal.apply(this, arguments); }
  function starsHtml() { return ui.starsHtml.apply(this, arguments); }
  function start() { return ui.start.apply(this, arguments); }
  function store() { return ui.store.apply(this, arguments); }
  function tapAt() { return ui.tapAt.apply(this, arguments); }
  function write() { return ui.write.apply(this, arguments); }
  ui.closeOv = closeOv; ui.leaveFight = leaveFight; ui.finish = finish; ui.openOv = openOv; ui.pausePanel = pausePanel; ui.sheet = sheet;
  // ---- end, pause, menu ----------------------------------------------------------------------
  function finish() {
    pause();
    var won = ui.S.phase === 'won';
    ui.keepAfter(ui.S, won); // v1.195.0 Keepsakes (ui-keep.js)
    if (ui.S.cf != null) { ui.chuteFinish(won); return; } // a Laundry Chute floor (ui-chute.js)
    if (ui.S.hard) { ui.hardFinish(won); return; } // v1.194.0 a Hard stage or a Gauntlet fight (ui-hard.js)
    if (!U.recorded) {
      U.recorded = true;
      var before = starTotal();
      // v1.163.0: the day rule and loot (gear.js): full XP on a stage's first play / first win today, else +1; a first win drops gear.
      U.loot = PQGear.award(save.gear, ui.S.stage, won, ui.S.stars, PQ.xpGain(ui.S), PQGear.isBoss(ui.S.stage), Math.random, PQGear.today());
      var gain = U.loot.xp;
      U.newCharm = won && !save.stars[ui.S.stage] ? Object.keys(PQ.CHARMS).filter(function (k) { return PQ.CHARMS[k].from === ui.S.stage; })[0] || null : null; // v1.190.0
      // v1.254.0 the big-win card (js/bigwin.js): a world's boss won the first time, or a stage's first 3 stars.
      var was = save.stars[ui.S.stage] || 0, wd = PQ.WORLDS[ST[ui.S.stage].w];
      U.big = !won ? null : PQGear.isBoss(ui.S.stage) && !was ? { art: 'crown', title: 'World ' + (ST[ui.S.stage].w + 1) + ' cleared!', sub: wd ? wd.name : '' }
        : ui.S.stars === 3 && was < 3 ? { art: 'stars', stars: 3, title: '3 stars!', sub: stName(ui.S.stage) } : null;
      if (won) save.stars[ui.S.stage] = Math.max(save.stars[ui.S.stage] || 0, ui.S.stars);
      U.gain = ui.S.party.map(function (id) { var l0 = lvOf(id); save.heroes[id].xp += gain; return { id: id, xp: gain, up: lvOf(id) > l0 ? lvOf(id) : 0 }; });
      // v1.175.0: open heroes on the bench get PQ.BENCH of it, so a new party for the next world is not far behind
      var bench = Math.floor(gain * PQ.BENCH); U.bench = bench;
      if (bench) PQ.ALL.forEach(function (id) { if (ui.S.party.indexOf(id) < 0 && heroOpen(id)) save.heroes[id].xp += bench; });
      U.opened = PQ.ALL.filter(function (id) { return PQ.UNLOCK[id] > before && PQ.UNLOCK[id] <= starTotal() && (save.met || []).indexOf(id) < 0; });
      U.errs = PQErrUI.count(ui.S, won); // v1.187.0 Errands (errandsui.js)
      save.run = null; write(KEY, save);
      var ex = won ? { stars: ui.S.stars } : {}; if (won && ui.S.stage === ST.length - 1) ex.boss = 1; // the Dust King (the stats sum) if (U.loot.got) ex.loot = 1;
      if (window.Stats) Stats.record('pipparade', { result: won ? 'win' : 'loss', level: 's' + PQWorlds.code(ui.S.stage), extra: ex });
      // v1.226.0 Linked games milestone: a boss stage won pays +3 Pennies once (js/link.js).
      if (won && PQGear.isBoss(ui.S.stage) && window.Stats && Stats.link) Stats.link('pipparade', 'boss.s' + ui.S.stage);
      if (won && !(U.big && window.BigWin && BigWin.show(U.big)) && window.FX && FX.confetti) FX.confetti(40);   // the card has its own
      U.big = null;
      if (won && window.SFX) SFX.play('win');   // v1.253.0
    }
    var next = won && ui.S.stage + 1 < ST.length;
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + (won ? esc(stName(ui.S.stage)) + ' cleared!' : 'The party fell') + '</h2>' +
      (won ? starsHtml(ui.S.stars, 'bigstars') + PQGearUI.loot(U.loot, won, ui.S.stage, ui.S.stars) + '<p>' + ['', 'Won.', 'Won with all three standing.', 'All three standing and 60% HP or more.'][ui.S.stars] + '</p>'
        : '<span class="face">' + PQArt.svg(ST[ui.S.stage].n === 5 && ui.S.wave === ST[ui.S.stage].waves.length - 1 ? ST[ui.S.stage].waves[ui.S.wave][0] : 'bunny') + '</span><p>Wave ' + (ui.S.wave + 1) + ' of ' + ST[ui.S.stage].waves.length + '. Try a different charm, or wait for more 3-chains.</p>' + PQGearUI.loot(U.loot, won, ui.S.stage, ui.S.stars)) +
      '<div class="xpl">' + (U.gain || []).map(function (x) { return '<span class="c-' + x.id + '"><i class="face">' + PQArt.svg(x.id) + '</i>' + H[x.id].name + ' +' + x.xp + ' XP' + (x.up ? ' <b>Level ' + x.up + '!</b>' : '') + '</span>'; }).join('') + '</div>' + (U.bench ? '<p class="benchx">Heroes on the bench: +' + U.bench + ' XP each.</p>' : '') +
      PQErrUI.endNote(U.errs) + ui.keepNote() + (U.newCharm ? '<p class="opened">New charm: <b>' + esc(PQ.CHARMS[U.newCharm].name) + '</b>. ' + esc(PQ.CHARMS[U.newCharm].says) + '. Pick it under Charm.</p>' : '') + ((U.opened || []).length ? '<p class="opened">New hero: <b>' + U.opened.map(function (id) { return H[id].name + ' the ' + H[id].job; }).join(', ') + '</b>. Pick them on the home page.</p>' : '') +
      '<div class="row2">' + (next ? '<button class="gb go" type="button" id="ov-next">Next stage</button>' : '') + (U.loot && U.loot.got && U.loot.got.fresh ? '<button class="gb wear" type="button" id="ov-wear">Wear it</button>' : '') + '<button class="gb' + (next ? '' : ' go') + '" type="button" id="ov-again">' + (won ? 'Play again' : 'Try again') + '</button><button class="gb" type="button" id="ov-home">Home</button></div>';
    openOv();
    var st = ui.S.stage;
    if (next) $('ov-next').onclick = function () { closeOv(); U.stage = st + 1; start(newRun(st + 1, (Date.now() >>> 0))); };
    $('ov-again').onclick = function () { closeOv(); start(newRun(st, (Date.now() >>> 0) ^ 7)); };
    $('ov-home').onclick = function () { closeOv(); U.stage = next ? st + 1 : st; ui.S = null; show('home'); };
    if ($('ov-wear')) { var wid = U.loot.got.id; $('ov-wear').onclick = function () { closeOv(); U.stage = next ? st + 1 : st; ui.S = null; show('home'); PQGearUI.openFor(wid); }; }
  }
  function pausePanel() {
    if (!ui.S || U.view !== 'game' || ui.S.phase === 'won' || ui.S.phase === 'lost') return;
    pause();
    $('ov-panel').innerHTML = '<h2 id="ov-h">Paused</h2><p>' + esc($('room').textContent) + ', wave ' + (ui.S.wave + 1) + ' of ' + PQ.stageOf(ui.S).waves.length + '. Saved.</p>' +
      '<div class="row2"><button class="gb go" type="button" id="ov-go">Resume</button><button class="gb" type="button" id="ov-how">How to play</button><button class="gb" type="button" id="ov-lib">Library</button><button class="gb" type="button" id="ov-quit">Home</button>' +
      (land() ? '<button class="gb" type="button" id="ov-exit">Exit</button>' : '') + '</div>';
    openOv();
    $('ov-go').onclick = function () { closeOv(); resume(); };
    $('ov-how').onclick = function () { closeOv(); ui.backTo = 'game'; show('how'); };
    $('ov-lib').onclick = function () { closeOv(); openLib('heroes'); };
    $('ov-quit').onclick = function () { closeOv(); store(); ui.S = null; show('home'); };
    // to the menu, as the app bar's Exit does (js/app.js: og:exit saves; pagehide marks it recent). Not a click on that
    // button: in a fight it reads Back (to the world's map)
    if ($('ov-exit')) $('ov-exit').onclick = function () { store(); var a = document.querySelector('header.bar a[data-exit]'); try { document.dispatchEvent(new Event('og:exit')); } catch (e) { /* still go */ } if (a) location.href = a.href; };
  }
  // The fight's Back (the header's Back, the phone's back; Esc keeps opening the pause panel): save, close any panel,
  // to the home on this world's map, where Continue picks the fight up. A fight that ended: its end panel's Home.
  function leaveFight() {
    if (PQGearUI.isOpen()) PQGearUI.close();
    $('sheet').hidden = true; closeOv();
    if (ui.S && ui.S.phase !== 'won' && ui.S.phase !== 'lost') { pause(); store(); }
    ui.S = null; show('home');
  }
  $('b-pause').addEventListener('click', pausePanel);
  function openOv() { $('ov').hidden = false; var b = $('ov-panel').querySelector('button'); if (b) b.focus(); }
  function closeOv() { $('ov').hidden = true; }
  $('b-menu').addEventListener('click', function () {
    var inGame = U.view === 'game' && ui.S && ui.S.phase !== 'won' && ui.S.phase !== 'lost';
    if (inGame) pause();
    sheet('Pip Parade', [
      inGame ? { t: 'Resume', go: resume } : null,
      { t: 'Home', go: function () { if (ui.S) store(); ui.S = null; show('home'); } },
      { t: 'How to play', go: function () { ui.backTo = inGame ? 'game' : 'home'; show('how'); } },
      { t: 'Library', go: function () { openLib('heroes'); } },
      inGame ? { t: 'Give up', go: function () { if (confirm('Give up this fight? It counts as a loss.')) { ui.S.heroes.forEach(function (h) { h.hp = 0; h.down = 1; }); ui.S.phase = 'lost'; finish(); } else resume(); } } : null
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
      if (PQGearUI.isOpen()) { e.preventDefault(); PQGearUI.close(); return; }   // v1.169.1 preventDefault: the Back's Esc (js/app.js) waits
      if (U.view === 'lib' && $('sheet').hidden) { back(ui.libFrom); return; }
      if (!$('sheet').hidden) { e.preventDefault(); $('sheet').hidden = true; if (U.view === 'game' && ui.S) resume(); return; }
      if (!$('ov').hidden) { if ($('ov-go')) $('ov-go').click(); return; }
      if (U.view === 'game') pausePanel(); return;
    }
    if (U.view !== 'game' || !ui.S || !$('ov').hidden || !$('sheet').hidden || PQGearUI.isOpen()) return;
    var k = e.key.toLowerCase();
    if (/^[1-8]$/.test(k)) { tapAt(+k - 1); e.preventDefault(); }
    else if (k === 'c') $('b-charm').click();
    else if (k === 'p') pausePanel();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && ui.S && !U.paused) pausePanel(); });
  window.addEventListener('pagehide', function () { if (ui.S) store(); });
  // Skins L1: the Looks sheet (js/look-row.js 'oglooks') holds a fight while it is open, and goes on when it closes.
  var lookHeld = false;
  window.addEventListener('oglooks', function (e) { if (e.detail && e.detail.open) { lookHeld = !!ui.S && !U.paused; if (lookHeld) pause(); } else if (lookHeld) { lookHeld = false; resume(); } });

  window.PQUI = { get: function () { return ui.S; },
    // tests (v1.162.0): the show queue and its counts; bars = [key, shown HP, engine HP]
    feel: function () { var b = []; if (ui.S) { ui.S.heroes.forEach(function (h) { var v = VS['h-' + h.id]; if (v && v.hp) b.push(['h-' + h.id, Math.round(shown(v)), h.hp]); }); PQ.live(ui.S).forEach(function (f) { var v = VS['f-' + f.uid]; if (v && v.hp) b.push(['f-' + f.uid, Math.round(shown(v)), f.hp]); }); }
      var bz = []; for (var k in VS) if (VS[k].mv || VS[k].q) bz.push(k + ':' + VS[k].q + (VS[k].mv ? VS[k].mv.m : ''));
      return { bz: bz, shows: U.shows ? U.shows.length : 0, busy: ui.S ? busy() : false, vt: U.vt, stat: U.stat, bars: b }; }, advance: function (sec) { advance(sec); }, save: function () { return read(KEY); }, pause: pause,
    // tests: time moves only by advance(); start(stage, charm, seed) opens a fight with that seed.
    // tests (v1.164.0): the backdrop's key, spot step, walk anims running, boss flag
    bg: function () { var g = U.bg; return g ? { key: g.key, boss: g.boss, step: g.B.step, fw: g.B.fw, tile: g.B.tile, band: g.B.band, amb: g.B.amb.length, anims: g.anims.length, wv: g.wv } : null; },
    manual: function () { U.manual = true; pause(); }, start: function (st, ch, seed, party, sk, cap) { var p = party || save.party, k = sk || skills(); start(gearRun(PQ.newRun(st, ch, seed, p, levels(), k, cap === undefined ? captain() : cap, PQGear.stats(save.gear, p, k)))); if (U.manual) pause(); } };
  show('home');
  var note = [];
  if (wasReset) note.push('Stars were reset after the new worlds update. Your heroes, levels and gear are kept.'); // v1.175.1, once
  if (farm) note.push('Pip Farm sent you ' + farm + ' dust.'); // v1.167.0
  if (note.length) { var tt = $('pq-toast'), m = note.join(' '); tt.textContent = m; say(m); setTimeout(function () { tt.textContent = ''; }, wasReset ? 6000 : 3200); }
})();
