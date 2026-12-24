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
  if (!save || save.v !== 1) save = { v: 1, wv: 3, run: null, stars: {}, charm: 'light' };
  if (save.run) PQ.fix(save.run);
  if (save.run && !PQ.valid(save.run)) save.run = null;
  if (!save.stars) save.stars = {};
  // v1.140 proto: hero XP (kept across runs) and the picked party, added to the same v1 save.
  if (!save.heroes) save.heroes = {};
  PQ.ALL.forEach(function (id) { if (!save.heroes[id]) save.heroes[id] = { xp: 0 }; });
  if (!Array.isArray(save.party) || save.party.length !== 3) save.party = PQ.ORDER.slice();
  if (!save.skills) save.skills = {}; // v2 proto: the skill each hero brings (0-2)
  if (save.captain === undefined || (save.captain !== null && !H[save.captain])) save.captain = null; // v1.147.0: the crowned hero (old saves: none)
  // v1.175.0 worlds: 5 rooms became 5 worlds of 5 stages. v1.175.1: an old save, or one the v1.175.0 move gave wrong stars,
  // starts its stars again; worlds it reached stay open at x.1, heroes it opened stay open (PQ.toWorlds). XP and gear stay.
  PQ.toWorlds(save);
  var wasReset = !!save.reset; delete save.reset;
  save.gear = PQGear.fix(save.gear); // v1.163.0: the bag, worn gear, dust, pity and today's wins (old saves: an empty bag)
  PQGear.newDay(save.gear, PQGear.today());
  var farm = window.OGMail ? OGMail.take(localStorage, 'pipparade') : 0;   // v1.167.0 Pip Farm Trade (js/mail.js): dust once
  if (farm) save.gear.dust += farm;
  write(KEY, save);
  var S = null, U = { view: 'home', stage: 0, world: null, paused: true, acc: 0, last: 0, saveT: 0, recorded: false, raf: 0 };
  function feelReset() { // the show clock and everything on it (v1.162.0)
    U.vt = 0; U.shows = []; U.fl = []; U.cfx = []; U.orbs = []; U.shk = []; U.free = {}; U.seq = { n: 0 }; U.until = 0; U.flash = null; U.orbsFrom = null; U.endT = 0; U.ended = 0; U.cardSig = '';
    U.stat = { hits: 0, planned: 0, played: 0, nums: 0, shakes: 0, stops: [], amps: [] }; for (var k in VS) delete VS[k];
  }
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
    // v1.169.1 How to play and the Library: the header's Exit is Back (js/app.js OGBack), Esc and the phone's back too.
    // The Library keeps its own Esc (a card open: back to the list first).
    if (window.OGBack) { if (v === 'how') OGBack.set(function () { back(backTo); }); else if (v === 'lib') OGBack.set(function () { back(libFrom); }, { esc: false }); else if (v !== 'home') OGBack.clear(); } // home: renderHome sets it (a world's map)
    window.scrollTo(0, 0);
  }
  function unlocked(i) { return i === 0 || !!save.stars[i - 1] || (i % 5 === 0 && (save.wopen || []).indexOf(i / 5) >= 0); }
  function stName(i) { return PQWorlds.code(i) + ' ' + ST[i].name; }
  // v1.175.0: what worlds.js reads. next(w): the first open stage of world w not won yet (null: all won or none open).
  function worldCtx() {
    return { stars: function (i) { return save.stars[i] || 0; }, open: unlocked,
      next: function (w) { for (var i = w * 5; i < w * 5 + 5; i++) if (unlocked(i) && !save.stars[i]) return i; return null; },
      loot: function (i) { return PQGear.wonToday(save.gear, i) ? 'done' : PQGear.worldLoot(save.gear, i) ? 'loot' : 'xp'; },
      tag: function (w) { return PQGearUI.worldTag(w); } };
  }
  // v1.175.1 the home's Play: the first open stage not won yet, else the last open one
  function nextStage() { var last = 0; for (var i = 0; i < ST.length; i++) if (unlocked(i)) { if (!save.stars[i]) return i; last = i; } return last; }
  function openWorld(w) { U.world = w; renderHome(); window.scrollTo(0, 0); var f = $('stages').querySelector('.snode.sel') || $('b-worlds'); if (f) f.focus(); }
  function closeWorld() { var w = U.world; U.world = null; renderHome(); var f = $('worlds').querySelector('[data-w="' + w + '"]'); if (f) { f.focus(); if (f.scrollIntoView) f.scrollIntoView({ block: 'nearest', inline: 'center' }); } }
  function starTotal() { var n = 0; for (var k in save.stars) n += save.stars[k] || 0; return n; }
  function heroOpen(id) { return starTotal() >= PQ.UNLOCK[id] || (save.met || []).indexOf(id) >= 0; }
  function lvOf(id) { return PQ.levelOf(save.heroes[id].xp); }
  function levels() { var o = {}; PQ.ALL.forEach(function (id) { o[id] = lvOf(id); }); return o; }
  function xpBar(id) { var x = save.heroes[id].xp, l = lvOf(id), a = PQ.LEVELS[l - 1], b = PQ.LEVELS[l]; return b == null ? 100 : Math.round(100 * (x - a) / (b - a)); }
  function skOf(id) { var k = save.skills[id] | 0; return PQ.skillOpen(lvOf(id), k) ? k : 0; }
  function skills() { var o = {}; PQ.ALL.forEach(function (id) { o[id] = skOf(id); }); return o; }
  function capOpen(id) { return !!H[id] && lvOf(id) >= PQ.CAP.lv; }
  function captain() { return save.captain && save.party.indexOf(save.captain) >= 0 && capOpen(save.captain) ? save.captain : null; }
  // The run gets the party's gear stats (1 Epic counts) and the rarity marks its cards show (S.gm).
  function gearRun(S) { S.gm = PQGearUI.marks(S.party); return S; }
  function newRun(st, seed) { return gearRun(PQ.newRun(st, save.charm, seed, save.party, levels(), skills(), captain(), PQGear.stats(save.gear, save.party, skills()))); }
  function crown(cls) { return '<span class="' + (cls || 'crown') + '" aria-hidden="true">' + PQArt.svg('crown') + '</span>'; }
  function pips(n) { var s = ''; for (var i = 0; i < PQ.CAP.bar; i++) s += '<i class="' + (i < n ? 'on' : '') + '"></i>'; return '<span class="pips" aria-hidden="true">' + s + '</span>'; }
  function ultSays(id) { var u = PQ.ultText(id); return u.name + ': ' + u.says + '.'; }
  function chainSays(c, k, n) { var t = PQ.skillText(c, k); return (n > 1 ? 'x' + PQ.MUL[n] + ': ' : '') + t.says + (n === 3 ? '. 3-chain: ' + t.bonus : ''); }

  // ---- home ----------------------------------------------------------------------------------
  function starsHtml(n, cls) { var s = ''; for (var i = 0; i < 3; i++) s += '<i>' + PQArt.svg(i < n ? 'star' : 'starOff') + '</i>'; return '<span class="' + (cls || 'stars') + '" aria-hidden="true">' + s + '</span>'; }
  function renderHome() {
    if (!unlocked(U.stage)) U.stage = 0;
    PQGear.newDay(save.gear, PQGear.today()); // a new local date: every world has loot again
    // v1.175.0 worlds (worlds.js): the picker (U.world null), or a world's map, its stage card and the party setup
    var wc = worldCtx(), inW = U.world != null;
    $('wpick').hidden = inW; $('wsetup').hidden = !inW; $('h-home').hidden = inW;
    $('worlds').innerHTML = PQWorlds.picker(wc, PQWorlds.worldOf(U.stage));
    if (inW) {
      if (PQWorlds.worldOf(U.stage) !== U.world) U.stage = wc.next(U.world) != null ? wc.next(U.world) : U.world * 5;
      $('w-name').innerHTML = '<span class="sc wc-' + (U.world + 1) + '">' + (U.world + 1) + '</span> ' + esc(PQ.WORLDS[U.world].name);
      $('w-stars').innerHTML = '<span class="ti" aria-hidden="true">' + PQArt.svg('star') + '</span>' + PQWorlds.wStars(wc, U.world) + '/15';
      $('stages').innerHTML = PQWorlds.map(wc, U.world, U.stage);
      $('scard').innerHTML = PQWorlds.stageCard(U.stage, { party: save.party, sk: skills(), charm: save.charm, gear: PQGear.stats(save.gear, save.party, skills()) }) ;
      var ln = PQGearUI.stageSays(U.stage).replace(/^, /, ''); $('scard').firstChild.insertAdjacentHTML('beforeend', '<p class="sloot">' + PQGearUI.stageTag(U.stage) + ' ' + esc(ln.charAt(0).toUpperCase() + ln.slice(1)) + '.</p>');
    }
    $('daynote').innerHTML = PQGearUI.dayNote();
    $('gears').innerHTML = PQGearUI.gearRow();
    $('bag-n').textContent = PQGear.found(save.gear) + '/' + PQGear.IDS.length;
    $('b-bag').setAttribute('aria-label', 'Bag, ' + PQGear.found(save.gear) + ' of ' + PQGear.IDS.length + ' gear found, ' + save.gear.dust + ' dust');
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
    // v1.175.1 the hub: the party with its Captain (a tap opens the team setup) and Play on the next stage
    var tsort = save.party.slice().sort(function (x, y) { return H[x].role - H[y].role; });
    $('team').innerHTML = tsort.map(function (id) { return '<span class="tf c-' + id + '">' + (id === cap ? crown('capb') : '') + '<span class="face">' + PQArt.svg(id) + '</span><b>' + H[id].name + '</b><small>Lv ' + lvOf(id) + '</small></span>'; }).join('');
    $('b-team').setAttribute('aria-label', 'Your party: ' + tsort.map(function (id) { return H[id].name + ' level ' + lvOf(id) + (id === cap ? ', Captain' : ''); }).join(', ') + '. Change the party');
    var nx = nextStage(); $('b-play').textContent = 'Play ' + stName(nx);
    var psort = save.party.slice().sort(function (a, b) { return H[a].role - H[b].role; });
    $('l-cap').textContent = 'Captain: tap 1 hero for the crown (Lv ' + PQ.CAP.lv + '+)';
    var capAny = psort.some(capOpen); $('l-cap').hidden = !capAny; $('caps').hidden = !capAny; // v1.183.1: no row of 3 locked chips; the line below says it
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
    if (window.OGBack && U.view === 'home') { if (inW) OGBack.set(closeWorld); else if (OGBack.on) OGBack.clear(); } // a world's map: Back goes to the worlds
    var r = save.run;
    $('cont').hidden = !r || inW; $('b-play').hidden = !!r;
    if (r) { $('cont-what').textContent = 'Stage ' + stName(r.stage); $('cont-sub').textContent = 'Wave ' + (r.wave + 1) + ' of ' + ST[r.stage].waves.length + ' · ' + PQ.CHARMS[r.charm].name; }
  }
  $('stages').addEventListener('click', function (e) { var b = e.target.closest('[data-st]'); if (!b || b.disabled) return; U.stage = +b.getAttribute('data-st'); renderHome(); var f = $('stages').querySelector('[data-st="' + U.stage + '"]'); if (f) f.focus(); });
  $('worlds').addEventListener('click', function (e) {
    var b = e.target.closest('[data-w]'); if (!b) return; var w = +b.getAttribute('data-w');
    if (!unlocked(w * 5)) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); say('World ' + (w + 1) + ' is locked. Win ' + PQWorlds.code(w * 5 - 1) + ' ' + ST[w * 5 - 1].name + ' to open it.'); return; }
    openWorld(w);
  });
  $('b-worlds').addEventListener('click', closeWorld);
  $('b-play').addEventListener('click', function () { U.stage = nextStage(); openWorld(PQWorlds.worldOf(U.stage)); });
  $('b-team').addEventListener('click', function () { openWorld(PQWorlds.worldOf(U.stage)); var f = $('party').querySelector('[aria-pressed="true"]'); if (f) { f.focus(); if (f.scrollIntoView) f.scrollIntoView({ block: 'center' }); } });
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
  // Gear (v1.163.0, gearui.js): a slot on the gear row opens the sheet; the Bag button opens it on the bag.
  PQGearUI.init({ g: function () { return save.gear; }, party: function () { return save.party; }, lv: lvOf, sk: skOf, open: unlocked,
    write: function () { write(KEY, save); }, refresh: function () { if (U.view === 'home') renderHome(); }, say: function (t) { say(t); } });
  $('gears').addEventListener('click', function (e) { var b = e.target.closest('[data-gslot]'); if (!b) return; var p = b.getAttribute('data-gslot').split(':'); PQGearUI.open(p[0], +p[1]); });
  $('b-bag').addEventListener('click', function () { PQGearUI.openBag(); });
  $('b-how').addEventListener('click', function () { backTo = 'home'; show('how'); });
  var backTo = 'home';
  document.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { back(backTo); }); });

  // How to play (6 short lines) and the Library (v1.145.0). Both are built by library.js from the PQ tables.
  // libFrom: the view that opened the Library (home, how or game); Back goes there, and a fight comes back paused with its panel.
  $('how-body').innerHTML = PQLib.how();
  var lib = { tab: 'heroes', card: null }, libFrom = 'home';
  function libCtx() { return { stars: starTotal(), met: save.met || [], stageOpen: unlocked, level: lvOf, xp: function (id) { return save.heroes[id].xp; }, gear: save.gear }; }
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
    S = run; U.world = ST[S.stage].w; U.stage = S.stage; U.recorded = false; U.saveT = 0; S.fx = []; U.ids = []; U.cols = []; U.nid = 0; U.chains = {}; U.laneSig = '';
    $('lane').querySelectorAll('.blk, .blk-gone').forEach(function (el) { el.remove(); });
    save.run = S; write(KEY, save);
    show('game');
    $('room').textContent = stName(S.stage);
    $('scene').className = 'scene r' + (ST[S.stage].w + 1);
    $('cpic').innerHTML = PQArt.svg(S.charm);
    feelReset(); U.bg = null; bgPaint(); $('units').innerHTML = ''; $('floats').innerHTML = ''; $('orbs').innerHTML = ''; $('scene').style.transform = ''; $('scene')._tf = '';
    $('skill').textContent = 'Each block fires its hero\'s skill. 2 in a row: x2.2. 3 in a row: x3.6 and a bonus.';
    render(); resume();
    say(stName(S.stage) + '. ' + PQ.STAGES[S.stage].waves.length + ' waves. ' + PQWorlds.traits(S.stage).map(function (c) { return c.t; }).join(', ') + '.');
  }
  function resume() {
    if (U.manual) return;
    if (!S || S.phase === 'won' || S.phase === 'lost') return;
    U.paused = false; U.last = 0; cancelAnimationFrame(U.raf); U.raf = requestAnimationFrame(frame); kickV();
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
  // The end panel waits for the last swing and its numbers (at most 1.4 s); vloop opens it.
  function after() { fx(); render(); if ((S.phase === 'won' || S.phase === 'lost') && !U.endT) { U.endT = performance.now(); kickV(); } }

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
    if (!el) { el = document.createElement('div'); el.setAttribute('data-k', key); el.className = 'u ' + cls; el.innerHTML = '<div class="hpb"><s></s><u></u><i></i><b></b></div><span class="tag"></span><div class="pic"></div>'; el.style.setProperty('--bd', (-(U.nb = ((U.nb || 0) + 0.73) % 2.1)).toFixed(2) + 's'); $('units').appendChild(el); el._art = ''; }
    return el;
  }
  // ---- the room behind the fight (v1.164.0, bg.js; design block-quest/backgrounds) ---------------------------
  // far (the wall strip, a spot per wave), mid (edge props) and floor: built once per stage, theme, size or boss swap.
  // The walk moves them left at 30 / 60 / 100%; a shake moves far and mid less than the units; hit-stop holds the ambient.
  function bgBoss() { var w = ST[S.stage].waves[S.wave]; return !!w && w.indexOf('king') >= 0; } // the Attic's dark boss room (bg.js BOSS) is the Dust King's only
  function bgPaint(fade) {
    var sc = $('scene'), w = sc.clientWidth, h = sc.clientHeight; if (!S || !w || !h) return;
    var theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light', boss = bgBoss();
    var key = [ST[S.stage].w, theme, w, h, boss].join(); // v1.175.0: a room a world if (U.bg && U.bg.key === key) return;
    var B = PQBack.build(ST[S.stage].w, { theme: theme, w: w, h: h, n: ST[S.stage].waves.length, boss: boss, id: U.bgn = (U.bgn || 0) + 1 }), p = B.pal, wv = U.bg ? U.bg.wv : -1;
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
    g.fs.style.transform = bgX(S.phase === 'walk' && g.wv !== S.wave ? S.wave : S.wave + 1);
  }
  function bgWalk() { // called on each render: a new walk starts the scroll once; leaving the walk lands it
    var g = U.bg; if (!g) return;
    if (S.phase !== 'walk') { if (g.anims.length || g.wv !== S.wave) { g.wv = S.wave; bgRest(); } return; }
    if (busy() || g.wv === S.wave) return;
    if (g.boss !== bgBoss()) { bgPaint(true); g = U.bg; } // the Dust King's wave: the room turns as the party walks in
    g.wv = S.wave; if (calm()) { bgRest(); return; }
    var B = g.B, ms = Math.max(400, S.walk * 1000), D = B.step / PQBack.WALK[0], o = { duration: ms, easing: 'linear' };
    g.fs.style.transform = bgX(S.wave + 1);
    g.anims = [g.fs.animate([{ transform: bgX(S.wave) }, { transform: bgX(S.wave + 1) }], o),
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
  new MutationObserver(function () { if (S && U.view === 'game') bgPaint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  window.addEventListener('resize', function () { if (S && U.view === 'game' && !U.bgr) U.bgr = requestAnimationFrame(function () { U.bgr = 0; bgPaint(); }); });
  function setArt(el, id) { if (el._art !== id) { el._art = id; el.querySelector('.pic').innerHTML = PQArt.svg(id); } }
  function render() {
    if (!S) return;
    var sc = $('scene');
    if (S.phase !== 'walk') sc.classList.remove('walk'); else if (!busy()) sc.classList.add('walk'); // the walk waits for the last swing
    bgWalk();
    // waves
    var w = ST[S.stage].waves;
    $('waves').innerHTML = w.map(function (x, i) { return '<i class="' + (i < S.wave || S.phase === 'won' ? 'done' : i === S.wave ? 'on' : '') + (FO[x[0]].boss ? ' boss' : '') + '"></i>'; }).join('');
    $('waves').setAttribute('aria-label', 'Wave ' + (S.wave + 1) + ' of ' + w.length);
    var wf = PQ.live(S).filter(function (f) { return f.wind > 0 && !f.blk; })[0];
    $('capt').textContent = S.phase === 'walk' ? 'Walking…' : S.phase === 'fight' ? (wf ? FO[wf.kind].big.name + ' in ' + wf.wind.toFixed(1) + ' s: Guard!' : PQ.rage(S) > 1 ? 'Foes are angry!' : 'Wave ' + (S.wave + 1)) : '';
    $('capt').classList.toggle('alarm', !!wf);
    // party
    S.heroes.forEach(function (h) {
      var el = unitEl('h-' + h.id, 'h'); setArt(el, h.id);
      el.style.left = X(POS[S.heroes.indexOf(h)]) + '%';
      var v = vs('h-' + h.id); v.max = h.max; if (!v.hp || (!v.q && v.hp.b !== h.hp)) barTo(v, h.hp, 'sync');
      el.classList.toggle('down', !!h.down && !v.q);
      el.classList.toggle('ep', !!(S.gm && S.gm[h.id] === 'e')); // gear (v1.163.0): an Epic glows under the hero
      el.querySelector('.hpb b').style.width = Math.min(100, 100 * h.sh / h.max) + '%';
      el.querySelector('.tag').textContent = h.down ? 'Down' : h.sh ? 'Shield ' + h.sh : '';
    });
    // foes
    var live = PQ.live(S), pos = foePos(live), seen = {};
    live.forEach(function (f) {
      var d = FO[f.kind], el = unitEl('f-' + f.uid, 'f' + (d.boss ? ' boss' : '') + (d.row === 'b' ? ' back' : '')); seen['f-' + f.uid] = 1;
      if (!el._fb) { el._fb = 1; var bd = PQWorlds.foeBadge(f.kind); if (bd) el.insertAdjacentHTML('beforeend', '<span class="fbs" aria-hidden="true">' + bd + '</span>'); } // v1.175.0 armour / ward
      setArt(el, f.kind === 'lid' && !f.lid ? 'lidoff' : f.umb > 0 ? 'umbopen' : f.kind);
      var chg = d.charged && S.foes.some(function (x) { return x.hp > 0 && x.mine === f.uid; });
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
    sc.setAttribute('aria-label', 'Party: ' + S.heroes.map(function (h) { return H[h.id].name + ' ' + (h.down ? 'down' : h.hp + ' HP'); }).join(', ') +
      '. Foes: ' + (live.length ? live.map(function (f) { var fs = PQWorlds.foeSays(f.kind); return FO[f.kind].name + ' ' + f.hp + ' HP' + (fs ? ', ' + fs : '') + (f.lid ? ', lid up' : '') + (f.umb > 0 ? ', umbrella up' : '') + (f.stun > 0 ? ', stunned' : ''); }).join(', ') : 'none') + '.');
    renderPeek();
    // hero chips in the top bar (landscape; hidden in portrait) and hero cards: rebuilt only when their shape changes;
    // drawBars() fills the HP words and bars from the shown HP (they wait for the hit)
    var csig = S.heroes.map(function (h) { return h.id + (h.down && !vs('h-' + h.id).q ? 'd' : '') + (S.sk[h.id] | 0); }).join() + '|' + S.cap + S.star;
    if (U.cardSig !== csig) {
      U.cardSig = csig;
      $('hchips').innerHTML = S.heroes.map(function (h) {
        var c = h.id === S.cap, dn = h.down && !vs('h-' + h.id).q;
        return '<span class="hchip c-' + h.id + (dn ? ' down' : '') + (c ? ' capt' : '') + '" data-hc="' + h.id + '"><span class="face">' + PQArt.svg(h.id) + '</span><b></b>' +
          '<span class="hb"><s></s><i></i></span>' + (c ? crown() + pips(S.star) : '') + '<span class="sts"></span></span>';
      }).join('');
      $('heroes').innerHTML = S.heroes.map(function (h) {
        var c = h.id === S.cap, dn = h.down && !vs('h-' + h.id).q;
        return '<div class="pc hc c-' + h.id + (dn ? ' down' : '') + (c ? ' capt' + (S.star >= PQ.CAP.bar ? ' full' : '') : '') + '" data-hc="' + h.id + '"' + (c ? ' aria-label="Captain ' + H[h.id].name + ', ' + PQ.ULT[h.id].name + ' ' + S.star + ' of ' + PQ.CAP.bar + '"' : '') + '><span class="face">' + PQArt.svg(h.id) + '</span><h3>' + (c ? crown() : '') + H[h.id].name + ' <small>' + PQ.skillOf(S, h.id).name + '</small></h3><span class="hp"></span>' +
          '<span class="hpbar"><s></s><i></i></span>' + (c ? pips(S.star) : '') + PQGearUI.fightMark(S, h.id) + '<span class="sts" role="status"></span></div>';
      }).join('');
    }
    drawBars();
    renderStatus();
    renderLane();
    var full = S.meter >= PQ.METER, cb = $('b-charm');
    $('ring').style.setProperty('--p', Math.round(100 * S.meter / PQ.METER));
    cb.classList.toggle('full', full);
    cb.disabled = !full || S.phase !== 'fight';
    cb.setAttribute('aria-label', PQ.CHARMS[S.charm].name + ', charm ' + S.meter + ' of ' + PQ.METER + (full ? ', ready: ' + PQ.CHARMS[S.charm].says : ''));
  }
  // Each block keeps its element (by id), so it slides: in from the right, left to close a gap. A new chain glows.
  function laneSig() { return S.lane.join(',') + '|' + S.heroes.map(function (h) { return h.down + (h.daze > 0 ? 'z' : ''); }).join('') + '|' + (anyWind() ? 1 : 0); }
  // v1.175.0 statuses on the hero cards and chips: icon + number (stacks or seconds), and the stage element's resist
  // (gear + a shield up). Rebuilt only when the words change; a new status pops once.
  function renderStatus() {
    var el = PQ.WORLDS[ST[S.stage].w].el;
    S.heroes.forEach(function (h) {
      var st = PQWorlds.statusIcons(h), r = el && !h.down ? PQ.res(S, h, el) : 0;
      var html = st.html + (r ? '<span class="sti res" aria-hidden="true">' + PQArt.svg(el) + '<b>-' + Math.round(r * 100) + '%</b></span>' : '');
      var say = (st.say ? st.say : '') + (r ? (st.say ? ', ' : '') + PQ.EL[el].name + ' resist ' + Math.round(r * 100) + '%' : '');
      document.querySelectorAll('[data-hc="' + h.id + '"] .sts').forEach(function (b) {
        if (b._t === html) return;
        var before = b._k || ''; b._t = html; b.innerHTML = html; b._k = st.html.replace(/<b>[^<]*<\/b>/g, '');
        if (b.getAttribute('role')) b.setAttribute('aria-label', H[h.id].name + (say ? ': ' + say : ': no status'));
        if (!calm()) b.querySelectorAll('.sti:not(.res)').forEach(function (x) { var k = x.className.match(/s-\w+/); if (k && before.indexOf(k[0]) < 0) x.classList.add('pop'); });
      });
    });
  }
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
        var dz = PQ.hero(S, x.c).daze > 0; // v1.175.0 a dazed hero's blocks wait
        el.className = 'blk ' + x.c + ' g' + x.n + pc + (fresh ? ' snap' : '') + (wind && PQ.skillOf(S, x.c).guard ? ' guardme' : '') + (dz ? ' dz' : '');
        el.querySelector('.n').textContent = x.n > 1 && j === x.n - 1 ? 'x' + x.n : '';
        el.setAttribute('aria-label', H[x.c].name + ', ' + (x.n > 1 ? x.n + '-chain' : '1 block') + ', ' + PQ.skillOf(S, x.c).name + ' ' + chainSays(x.c, S.sk[x.c] | 0, x.n) +
          (wind && PQ.skillOf(S, x.c).guard ? '. Blocks the big attack now.' : '') + (dz ? '. ' + H[x.c].name + ' is dazed: it waits.' : ''));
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
      flyFrom(g.c.slice(1), gf); dropBlocks(gf, true);
      var gid = g.c.slice(1); $('skill').innerHTML = '<b>' + H[gid].name + ' · ' + esc(PQ.ULT[gid].name) + '!</b> ' + esc(PQ.ultText(gid).says) + '.';
      after(); return;
    }
    if (g) {
      var fired = U.ids.splice(g.at, g.n); U.cols.splice(g.at, g.n);
      flyFrom(g.c, fired); dropBlocks(fired, true);
      skillLine(g.c, g.n); after();
    }
  }
  // the hero's move picks these up and flies them in (the hit-stop now comes at the impact, PQFeel.STOP)
  function flyFrom(id, ids) { U.orbsFrom = calm() ? null : { id: 'h-' + id, rects: ids.map(function (b) { var el = blockEl(b); return el ? el.getBoundingClientRect() : null; }).filter(Boolean) }; }
  function skillLine(c, n) { $('skill').innerHTML = '<b>' + H[c].name + ' · ' + PQ.skillOf(S, c).name + (n > 1 ? ' x' + PQ.MUL[n] : '') + '</b> ' + esc(chainSays(c, S.sk[c] | 0, n).replace(/^x[\d.]+: /, '')); }
  $('lane').addEventListener('click', function (e) { var b = e.target.closest('.blk[data-i]'); if (b) tapAt(+b.getAttribute('data-i')); });
  $('lane').addEventListener('focusin', function (e) { var b = e.target.closest('[data-i]'); if (b && S) { var p = PQ.preview(S, +b.getAttribute('data-i')); if (p && p.gold) $('skill').innerHTML = 'Tap: <b>' + esc(p.name) + '</b> ' + esc(PQ.ultText(p.c.slice(1)).says) + '.'; else if (p) $('skill').innerHTML = 'Tap: <b>' + H[p.c].name + ' · ' + p.name + (p.n > 1 ? ' x' + PQ.MUL[p.n] : '') + '</b> ' + esc(chainSays(p.c, S.sk[p.c] | 0, p.n).replace(/^x[\d.]+: /, '')); } });
  $('b-charm').addEventListener('click', function () { if (S && (!U.paused || U.manual) && PQ.useCharm(S)) { $('skill').innerHTML = '<b>' + PQ.CHARMS[S.charm].name + '!</b> ' + esc(PQ.CHARMS[S.charm].says); after(); } });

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
    if (!S.fx || !S.fx.length) return;
    var q = S.fx; S.fx = [];
    var plan = PQFeel.plan(q, { now: U.vt, calm: calm(), free: U.free, seq: U.seq, foe: function (u) { var f = byUid(u); return f ? FO[f.kind] : null; },
      rank: function (key) { var i = 0; S.heroes.forEach(function (h, j) { if ('h-' + h.id === key) i = j; }); return i; } });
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
    else if (e.k === 'wave') { say('Wave ' + (e.w + 1) + '. ' + PQ.live(S).map(function (f) { return FO[f.kind].name; }).join(', ') + '.'); }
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
  function byUid(u) { for (var i = 0; i < S.foes.length; i++) if (S.foes[i].uid === u) return S.foes[i]; return null; }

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
    var f = key.charAt(0) === 'f' && S ? byUid(+key.slice(2)) : null, d = f && FO[f.kind];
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
    if (!calm()) PQ.live(S).forEach(function (f) { if (f.wind > 0 && !f.blk && FO[f.kind].big) { var el = uEl('f-' + f.uid); if (el) { motes = 1; drawMotes(g, ux(el), uy(el) + el.offsetHeight * .5, vs('f-' + f.uid).wp, vt, FO[f.kind].boss); } } });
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
    S.heroes.forEach(function (h) {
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
    if (!S || U.view !== 'game' || (U.paused && !U.manual && !U.endT)) { U.vlast = 0; return; }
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
    var vig = 0; PQ.live(S).forEach(function (f) { if (f.wind > 0 && !f.blk && FO[f.kind].big) vig = Math.max(vig, (FO[f.kind].big.all ? .32 : .18) * eio(vs('f-' + f.uid).wp)); });
    bo($('vign'), c ? 0 : vig); bgShake(tf ? sx : 0, tf ? sy : 0, hold, c ? 0 : vig);
    var fo = 0; if (U.flash) { if (vt >= U.flash.t0) fo = 1 - seg(vt, U.flash.t0, U.flash.d); if (vt > U.flash.t0 + U.flash.d) U.flash = null; }
    if (U.flash) $('flash').style.background = U.flash.col; bo($('flash'), fo);
    var cvs = drawCanvas(); drawFloats(); drawOrbs(); drawBars();
    if (S.phase === 'walk' && !busy()) { sc.classList.add('walk'); bgWalk(); }
    if (U.endT && !U.ended && (!busy() || performance.now() - U.endT > 1400)) { U.ended = 1; finish(); return; }
    var winding = PQ.live(S).some(function (f) { return f.wind > 0; });
    if (U.shows.length || vt < U.until || winding || cvs || U.fl.length || U.orbs.length || busy() || performance.now() < (U.stopUntil || 0) || sc._hold || sc._tf) U.vraf = requestAnimationFrame(vloop); else U.vlast = 0;
  }
  function bo(el, o) { var s = o > .001 ? o.toFixed(3) : '0'; if (el._o !== s) { el._o = s; el.style.opacity = s; } }
  function kickV() { if (!U.vraf && S) U.vraf = requestAnimationFrame(vloop); }

  // ---- end, pause, menu ----------------------------------------------------------------------
  function finish() {
    pause();
    var won = S.phase === 'won';
    if (!U.recorded) {
      U.recorded = true;
      var before = starTotal();
      // v1.163.0: the day rule and loot (gear.js): full XP on a stage's first play / first win today, else +1; a first win drops gear.
      U.loot = PQGear.award(save.gear, S.stage, won, S.stars, PQ.xpGain(S), PQGear.isBoss(S.stage), Math.random, PQGear.today());
      var gain = U.loot.xp;
      if (won) save.stars[S.stage] = Math.max(save.stars[S.stage] || 0, S.stars);
      U.gain = S.party.map(function (id) { var l0 = lvOf(id); save.heroes[id].xp += gain; return { id: id, xp: gain, up: lvOf(id) > l0 ? lvOf(id) : 0 }; });
      // v1.175.0: open heroes on the bench get PQ.BENCH of it, so a new party for the next world is not far behind
      var bench = Math.floor(gain * PQ.BENCH); U.bench = bench;
      if (bench) PQ.ALL.forEach(function (id) { if (S.party.indexOf(id) < 0 && heroOpen(id)) save.heroes[id].xp += bench; });
      U.opened = PQ.ALL.filter(function (id) { return PQ.UNLOCK[id] > before && PQ.UNLOCK[id] <= starTotal() && (save.met || []).indexOf(id) < 0; });
      save.run = null; write(KEY, save);
      var ex = won ? { stars: S.stars } : {}; if (won && S.stage === ST.length - 1) ex.boss = 1; // the Dust King (the stats sum) if (U.loot.got) ex.loot = 1;
      if (window.Stats) Stats.record('pipparade', { result: won ? 'win' : 'loss', level: 's' + PQWorlds.code(S.stage), extra: ex });
      if (won && window.FX && FX.confetti) FX.confetti(40);
    }
    var next = won && S.stage + 1 < ST.length;
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + (won ? esc(stName(S.stage)) + ' cleared!' : 'The party fell') + '</h2>' +
      (won ? starsHtml(S.stars, 'bigstars') + PQGearUI.loot(U.loot, won, S.stage, S.stars) + '<p>' + ['', 'Won.', 'Won with all three standing.', 'All three standing and 60% HP or more.'][S.stars] + '</p>'
        : '<span class="face">' + PQArt.svg(ST[S.stage].n === 5 && S.wave === ST[S.stage].waves.length - 1 ? ST[S.stage].waves[S.wave][0] : 'bunny') + '</span><p>Wave ' + (S.wave + 1) + ' of ' + ST[S.stage].waves.length + '. Try a different charm, or wait for more 3-chains.</p>' + PQGearUI.loot(U.loot, won, S.stage, S.stars)) +
      '<div class="xpl">' + (U.gain || []).map(function (x) { return '<span class="c-' + x.id + '"><i class="face">' + PQArt.svg(x.id) + '</i>' + H[x.id].name + ' +' + x.xp + ' XP' + (x.up ? ' <b>Level ' + x.up + '!</b>' : '') + '</span>'; }).join('') + '</div>' + (U.bench ? '<p class="benchx">Heroes on the bench: +' + U.bench + ' XP each.</p>' : '') +
      ((U.opened || []).length ? '<p class="opened">New hero: <b>' + U.opened.map(function (id) { return H[id].name + ' the ' + H[id].job; }).join(', ') + '</b>. Pick them on the home page.</p>' : '') +
      '<div class="row2">' + (next ? '<button class="gb go" type="button" id="ov-next">Next stage</button>' : '') + (U.loot && U.loot.got && U.loot.got.fresh ? '<button class="gb wear" type="button" id="ov-wear">Wear it</button>' : '') + '<button class="gb' + (next ? '' : ' go') + '" type="button" id="ov-again">' + (won ? 'Play again' : 'Try again') + '</button><button class="gb" type="button" id="ov-home">Home</button></div>';
    openOv();
    var st = S.stage;
    if (next) $('ov-next').onclick = function () { closeOv(); U.stage = st + 1; start(newRun(st + 1, (Date.now() >>> 0))); };
    $('ov-again').onclick = function () { closeOv(); start(newRun(st, (Date.now() >>> 0) ^ 7)); };
    $('ov-home').onclick = function () { closeOv(); U.stage = next ? st + 1 : st; S = null; show('home'); };
    if ($('ov-wear')) { var wid = U.loot.got.id; $('ov-wear').onclick = function () { closeOv(); U.stage = next ? st + 1 : st; S = null; show('home'); PQGearUI.openFor(wid); }; }
  }
  function pausePanel() {
    if (!S || U.view !== 'game' || S.phase === 'won' || S.phase === 'lost') return;
    pause();
    $('ov-panel').innerHTML = '<h2 id="ov-h">Paused</h2><p>' + esc(stName(S.stage)) + ', wave ' + (S.wave + 1) + ' of ' + ST[S.stage].waves.length + '. Saved.</p>' +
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
      if (PQGearUI.isOpen()) { e.preventDefault(); PQGearUI.close(); return; }   // v1.169.1 preventDefault: the Back's Esc (js/app.js) waits
      if (U.view === 'lib' && $('sheet').hidden) { back(libFrom); return; }
      if (!$('sheet').hidden) { e.preventDefault(); $('sheet').hidden = true; if (U.view === 'game' && S) resume(); return; }
      if (!$('ov').hidden) { if ($('ov-go')) $('ov-go').click(); return; }
      if (U.view === 'game') pausePanel(); return;
    }
    if (U.view !== 'game' || !S || !$('ov').hidden || !$('sheet').hidden || PQGearUI.isOpen()) return;
    var k = e.key.toLowerCase();
    if (/^[1-8]$/.test(k)) { tapAt(+k - 1); e.preventDefault(); }
    else if (k === 'c') $('b-charm').click();
    else if (k === 'p') pausePanel();
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && S && !U.paused) pausePanel(); });
  window.addEventListener('pagehide', function () { if (S) store(); });

  window.PQUI = { get: function () { return S; },
    // tests (v1.162.0): the show queue and its counts; bars = [key, shown HP, engine HP]
    feel: function () { var b = []; if (S) { S.heroes.forEach(function (h) { var v = VS['h-' + h.id]; if (v && v.hp) b.push(['h-' + h.id, Math.round(shown(v)), h.hp]); }); PQ.live(S).forEach(function (f) { var v = VS['f-' + f.uid]; if (v && v.hp) b.push(['f-' + f.uid, Math.round(shown(v)), f.hp]); }); }
      var bz = []; for (var k in VS) if (VS[k].mv || VS[k].q) bz.push(k + ':' + VS[k].q + (VS[k].mv ? VS[k].mv.m : ''));
      return { bz: bz, shows: U.shows ? U.shows.length : 0, busy: S ? busy() : false, vt: U.vt, stat: U.stat, bars: b }; }, advance: function (sec) { advance(sec); }, save: function () { return read(KEY); }, pause: pause,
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
