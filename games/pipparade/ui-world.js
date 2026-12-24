// Pip Parade page, part 2 of 5 (v1.190.0 split from ui.js): Home, the world cards and a world's map, the party,
// Captain, gear and skills setup, the charm pick, Start, How to play and the Library's views and clicks.
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, FO = ui.FO, H = ui.H, KEY = ui.KEY, ST = ui.ST, U = ui.U, save = ui.save; // fixed values from earlier parts
  // functions from the other parts (called at run time, so the order they load in does not matter)
  function capOpen() { return ui.capOpen.apply(this, arguments); }
  function captain() { return ui.captain.apply(this, arguments); }
  function closeWorld() { return ui.closeWorld.apply(this, arguments); }
  function crown() { return ui.crown.apply(this, arguments); }
  function esc() { return ui.esc.apply(this, arguments); }
  function heroOpen() { return ui.heroOpen.apply(this, arguments); }
  function land() { return ui.land.apply(this, arguments); }
  function lvOf() { return ui.lvOf.apply(this, arguments); }
  function newRun() { return ui.newRun.apply(this, arguments); }
  function nextStage() { return ui.nextStage.apply(this, arguments); }
  function openWorld() { return ui.openWorld.apply(this, arguments); }
  function pausePanel() { return ui.pausePanel.apply(this, arguments); }
  function say() { return ui.say.apply(this, arguments); }
  function show() { return ui.show.apply(this, arguments); }
  function skOf() { return ui.skOf.apply(this, arguments); }
  function skills() { return ui.skills.apply(this, arguments); }
  function stName() { return ui.stName.apply(this, arguments); }
  function starTotal() { return ui.starTotal.apply(this, arguments); }
  function start() { return ui.start.apply(this, arguments); }
  function unlocked() { return ui.unlocked.apply(this, arguments); }
  function worldCtx() { return ui.worldCtx.apply(this, arguments); }
  function write() { return ui.write.apply(this, arguments); }
  function xpBar() { return ui.xpBar.apply(this, arguments); }
  ui.back = back; ui.libCtx = libCtx; ui.openLib = openLib; ui.renderHome = renderHome; ui.renderLib = renderLib; ui.starsHtml = starsHtml;
  // ---- home ----------------------------------------------------------------------------------
  function starsHtml(n, cls) { var s = ''; for (var i = 0; i < 3; i++) s += '<i>' + PQArt.svg(i < n ? 'star' : 'starOff') + '</i>'; return '<span class="' + (cls || 'stars') + '" aria-hidden="true">' + s + '</span>'; }
  function renderHome() {
    if (!unlocked(U.stage)) U.stage = 0;
    PQGear.newDay(save.gear, PQGear.today()); // a new local date: every world has loot again
    // v1.175.0 worlds (worlds.js): the picker (U.world null), or a world's map, its stage card and the party setup
    var wc = worldCtx(), inW = U.world != null;
    $('wpick').hidden = inW; $('wsetup').hidden = !inW; $('h-home').hidden = inW;
    $('worlds').innerHTML = PQWorlds.picker(wc, PQWorlds.worldOf(U.stage));
    if (inW) $('gaunt').hidden = true; else ui.renderGaunt(); // v1.194.0 the Gauntlet card
    if (inW) $('chute').hidden = true; else ui.renderChute(); // v1.195.0 the Laundry Chute card (ui-chute.js)
    ui.renderKeep(); // the Keepsakes count
    if (inW) {
      if (PQWorlds.worldOf(U.stage) !== U.world) U.stage = wc.next(U.world) != null ? wc.next(U.world) : U.world * 5;
      $('w-name').innerHTML = '<span class="sc wc-' + (U.world + 1) + '">' + (U.world + 1) + '</span> ' + esc(PQ.WORLDS[U.world].name);
      $('w-stars').innerHTML = '<span class="ti" aria-hidden="true">' + PQArt.svg('star') + '</span>' + PQWorlds.wStars(wc, U.world) + '/15';
      $('stages').innerHTML = PQWorlds.map(wc, U.world, U.stage);
      $('scard').innerHTML = PQWorlds.stageCard(U.stage, { party: save.party, sk: skills(), charm: save.charm, gear: PQGear.stats(save.gear, save.party, skills()) }) ;
      PQErrUI.render();
      var ln = PQGearUI.stageSays(U.stage).replace(/^, /, ''); $('scard').firstChild.insertAdjacentHTML('beforeend', '<p class="sloot">' + PQGearUI.stageTag(U.stage) + ' ' + esc(ln.charAt(0).toUpperCase() + ln.slice(1)) + '.</p>');
      ui.renderHard(); // v1.194.0 Normal / Hard (ui-hard.js), after the stage card's loot line
    }
    $('daynote').innerHTML = PQGearUI.dayNote();
    $('gears').innerHTML = PQGearUI.gearRow();
    $('bag-n').textContent = PQGear.found(save.gear) + '/' + PQGear.IDS.length;
    $('b-bag').setAttribute('aria-label', 'Bag, ' + PQGear.found(save.gear) + ' of ' + PQGear.IDS.length + ' gear found, ' + save.gear.dust + ' dust');
    if (!PQ.charmOpen(save.charm, save.stars)) save.charm = 'light'; // v1.190.0 boss charms open with their boss's first win
    $('charms').innerHTML = Object.keys(PQ.CHARMS).map(function (k) {
      var c = PQ.CHARMS[k], on = PQ.charmOpen(k, save.stars), from = c.from != null ? PQWorlds.code(c.from) : '';
      return '<button class="pc ch' + (on ? '' : ' lk') + '" type="button" data-ch="' + k + '" aria-pressed="' + (save.charm === k) + '"' + (on ? '' : ' disabled aria-label="' + esc(c.name) + ', locked: beat ' + from + ' to open"') + '><span class="face">' + PQArt.svg(k) + '</span><div><h3>' + esc(c.name) + '</h3><p>' + (on ? esc(c.says) : 'Beat ' + from + ' to open') + '</p></div></button>';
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
  PQErrUI.init({ save: function () { return save; }, write: function () { write(KEY, save); }, refresh: function () { if (U.view === 'home') renderHome(); }, say: function (t) { say(t); },
    ctx: function () { return { open: PQ.ALL.filter(heroOpen), level: lvOf, skOpen: function (id, k) { return PQ.skillOpen(lvOf(id), k); }, stars: function (i) { return save.stars[i] || 0; }, world: U.world != null ? U.world : PQWorlds.worldOf(U.stage) }; } });
  $('gears').addEventListener('click', function (e) { var b = e.target.closest('[data-gslot]'); if (!b) return; var p = b.getAttribute('data-gslot').split(':'); PQGearUI.open(p[0], +p[1]); });
  $('b-bag').addEventListener('click', function () { PQGearUI.openBag(); });
  $('b-how').addEventListener('click', function () { ui.backTo = 'home'; show('how'); });
  ui.backTo = 'home';
  document.querySelectorAll('[data-back]').forEach(function (b) { b.addEventListener('click', function () { back(ui.backTo); }); });

  // How to play (6 short lines) and the Library (v1.145.0). Both are built by library.js from the PQ tables.
  // libFrom: the view that opened the Library (home, how or game); Back goes there, and a fight comes back paused with its panel.
  $('how-body').innerHTML = PQLib.how();
  var lib = { tab: 'heroes', card: null }; ui.libFrom = 'home';
  function libCtx() { return { stars: starTotal(), met: save.met || [], stageOpen: unlocked, level: lvOf, xp: function (id) { return save.heroes[id].xp; }, gear: save.gear }; }
  function renderLib() { $('v-lib').innerHTML = PQLib.page(libCtx(), lib, land()); }
  function openLib(tab) { if (U.view !== 'lib') ui.libFrom = U.view; lib.tab = tab || 'heroes'; lib.card = null; show('lib'); }
  function back(to) { show(to); if (to === 'game') { if (ui.S && ui.S.phase !== 'won' && ui.S.phase !== 'lost') pausePanel(); else show('home'); } }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-lib]'); if (b) openLib(b.getAttribute('data-lib')); });
  $('v-lib').addEventListener('click', function (e) {
    var t = e.target.closest('[data-tab],[data-card],[data-list],#lib-back'); if (!t) return;
    var focus = null;
    if (t.id === 'lib-back') { back(ui.libFrom); return; }
    if (t.hasAttribute('data-tab')) { lib.tab = t.getAttribute('data-tab'); lib.card = null; focus = '[data-tab="' + lib.tab + '"]'; }
    else if (t.hasAttribute('data-card')) { lib.card = t.getAttribute('data-card'); focus = land() ? '[data-card="' + lib.card + '"]' : '[data-list]'; }
    else { focus = '[data-card="' + lib.card + '"]'; lib.card = null; }
    renderLib();
    var f = $('v-lib').querySelector(focus); if (f) f.focus();
    if (!land() && t.hasAttribute('data-card')) window.scrollTo(0, 0);
  });

})();
