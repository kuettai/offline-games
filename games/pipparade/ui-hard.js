// Pip Parade page, part 5 of 6 (v1.194.0; rules in hard.js and gauntlet.js): the world screen's Normal / Hard switch, the
// Hard map and stage card words, the Gauntlet card on Home, and the end of a Hard or Gauntlet run (XP, Hard stars, go on
// or take the loot). Saves: save.hstars (Hard stars by stage, never lowered), save.gnt = { best, runs, dust }.
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, H = ui.H, KEY = ui.KEY, ST = ui.ST, U = ui.U, save = ui.save;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  ui.hardOn = hardOn; ui.hardCtx = hardCtx; ui.renderHard = renderHard; ui.renderGaunt = renderGaunt; ui.hardFinish = hardFinish; ui.runMode = runMode; ui.runTag = runTag;
  if (!save.hstars || typeof save.hstars !== 'object') save.hstars = {};
  if (!save.gnt || typeof save.gnt !== 'object') save.gnt = { best: 0, runs: 0, dust: 0 };
  ['best', 'runs', 'dust'].forEach(function (k) { save.gnt[k] = Math.max(0, save.gnt[k] | 0); });
  // v1.195.0: a Gauntlet paused on its between-bosses panel (save.gpend = { k: bosses beaten, S: the won fight }) resumes from Home
  if (save.gpend && !(save.gpend.S && PQ.valid(PQ.fix(save.gpend.S)) && save.gpend.S.gk != null && save.gpend.k >= 1 && save.gpend.k < 4)) delete save.gpend;
  ui.write(KEY, save);
  function hardOn() { return U.world != null && !!U.hard && PQ.hardWorld(U.world, save.stars); }
  function runMode() { return hardOn() ? { hard: 1 } : null; }
  function runTag(S) { return S && S.gk != null ? ' · Gauntlet ' + (S.gk + 1) + '/4' : S && S.hard ? ' · Hard' : ''; }
  // worlds.js reads this on the Hard map: Hard stars, Hard opens, no daily loot
  function hardCtx() {
    var hs = save.hstars, open = function (i) { return PQ.hardOpen(i, save.stars, hs); };
    return { stars: function (i) { return hs[i] || 0; }, open: open,
      next: function (w) { for (var i = w * 5; i < w * 5 + 5; i++) if (open(i) && !hs[i]) return i; return null; },
      loot: function () { return 'none'; }, tag: function (w) { return PQGearUI.worldTag(w); } };
  }
  // The switch over the map (only once the world's Normal boss is beaten) and the Hard words on the stage card
  function renderHard() {
    var box = $('w-mode'), w = U.world, can = w != null && PQ.hardWorld(w, save.stars);
    if (!can) U.hard = 0;
    box.hidden = !can;
    box.innerHTML = can ? '<button class="gb sm" type="button" data-mode="0" aria-pressed="' + !U.hard + '">Normal</button><button class="gb sm hd" type="button" data-mode="1" aria-pressed="' + !!U.hard + '">Hard</button>' : '';
    $('stages').classList.toggle('hard', !!U.hard);
    var card = $('scard').firstChild;
    if (U.hard && card) { var sl = card.querySelector('.sloot'); if (sl) sl.remove(); } // Hard has no daily loot
    if (U.hard && card) card.insertAdjacentHTML('beforeend', '<p class="hnote"><b>Hard:</b> stronger foes, big hits come sooner, and a <b>Mousetrap</b> in every wave: a 3-chain into it snaps back at your hero. XP x' + PQ.HARD.xp + '.</p>');
  }
  // Home: the Gauntlet card (after the Dust King)
  function renderGaunt() {
    var g = $('gaunt'), on = PQ.gauntOpen(save.stars), b = save.gnt.best, p = save.gpend;
    if (p && on) { g.hidden = false; g.innerHTML = '<div class="pc gnt"><div class="gt"><b>Gauntlet paused</b><small>Boss ' + p.k + ' of 4 beaten. ' + PQ.gauntLoot(p.k) + ' dust waiting.</small></div><button class="gb go" type="button" id="b-gon">Go on</button><button class="gb" type="button" id="b-gtake">Take</button></div>'; return; }
    g.hidden = !on && !(save.stars[19] > 0); // shown from the Attic on (locked until the Dust King), so a new Home stays short
    if (g.hidden) { g.innerHTML = ''; return; }
    g.innerHTML = '<div class="pc gnt' + (on ? '' : ' lk') + '"><div class="gt"><b>Gauntlet</b><small>' + (on ? '4 Hard bosses in a row. After each: go on, or take the loot.' + (b ? ' Best: ' + b + ' of 4.' : '') : 'Beat 5.5 The Dust Throne to open') + '</small></div>' +
      (on ? '<button class="gb go" type="button" id="b-gaunt">Start</button>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var m = e.target.closest('#w-mode [data-mode]');
    if (m) { U.hard = +m.getAttribute('data-mode'); U.stage = U.world * 5; var c = U.hard ? hardCtx() : null; if (c && c.next(U.world) != null) U.stage = c.next(U.world); ui.renderHome(); var f = $('w-mode').querySelector('[aria-pressed="true"]'); if (f) f.focus(); return; }
    if (e.target.closest('#b-gaunt')) startGaunt();
    else if (e.target.closest('#b-gon') && save.gpend) goOn(PQ.fix(save.gpend.S));
    else if (e.target.closest('#b-gtake') && save.gpend) { take(save.gpend.k); ui.renderHome(); var f = $('b-gaunt'); if (f) f.focus(); }
  });
  function startGaunt() {
    var s = save; ui.start(ui.gearRun(PQ.gauntStart(s.charm, Date.now() >>> 0, s.party, ui.levels(), ui.skills(), ui.captain(), PQGear.stats(s.gear, s.party, ui.skills()))));
  }
  function xpTo(S, gain) {
    var before = ui.starTotal();
    U.gain = S.party.map(function (id) { var l0 = ui.lvOf(id); save.heroes[id].xp += gain; return { id: id, xp: gain, up: ui.lvOf(id) > l0 ? ui.lvOf(id) : 0 }; });
    var bench = Math.floor(gain * PQ.BENCH); U.bench = bench;
    if (bench) PQ.ALL.forEach(function (id) { if (S.party.indexOf(id) < 0 && ui.heroOpen(id)) save.heroes[id].xp += bench; });
    return before;
  }
  function xpRow() {
    return '<div class="xpl">' + (U.gain || []).map(function (x) { return '<span class="c-' + x.id + '"><i class="face">' + PQArt.svg(x.id) + '</i>' + H[x.id].name + ' +' + x.xp + ' XP' + (x.up ? ' <b>Level ' + x.up + '!</b>' : '') + '</span>'; }).join('') + '</div>' + (U.bench ? '<p class="benchx">Heroes on the bench: +' + U.bench + ' XP each.</p>' : '');
  }
  // The end of a Hard stage or a Gauntlet fight. Called from finish() (ui-end.js) for a run with S.hard.
  function hardFinish(won) {
    var S = ui.S, st = S.stage, g = S.gk != null, beaten = (S.gb || 0) + (won ? 1 : 0), last = g && beaten >= PQ.GAUNT.bosses.length;
    if (!U.recorded) {
      U.recorded = true;
      xpTo(S, PQ.xpGain(S));
      if (won && !g) save.hstars[st] = Math.max(save.hstars[st] || 0, S.stars);
      U.errs = PQErrUI.count(S, won);
      if (g && (!won || last)) endGaunt(won ? beaten : 0, beaten);
      if (g && won && !last) save.gpend = { k: beaten, S: JSON.parse(JSON.stringify(S)) }; else delete save.gpend; // a reload resumes the panel
      save.run = null; ui.write(KEY, save);
      if (window.Stats) Stats.record('pipparade', { result: won ? 'win' : 'loss', level: (g ? 'g' + (S.gk + 1) : 'h' + PQWorlds.code(st)), extra: won && !g ? { stars: S.stars } : {} });
      if (won && window.FX && FX.confetti) FX.confetti(30);
    }
    var head, body, btns;
    if (g) {
      var loot = PQ.gauntLoot(beaten);
      head = won ? (last ? 'Gauntlet cleared!' : 'Boss ' + beaten + ' of 4 beaten') : 'The Gauntlet ends';
      body = won ? (last ? '<p class="gloot">All four bosses. You take <b>' + loot + ' dust</b>.</p>' : '<p class="gloot">Loot so far: <b>' + loot + ' dust</b>. Next: <b>' + esc(PQ.FOES[ST[PQ.GAUNT.bosses[beaten]].waves[2][0]].name) + '</b>. Your party keeps its HP (+' + Math.round(PQ.GAUNT.rest * 100) + '%); a fallen hero stays down.</p>')
        : '<p class="gloot">Beaten at boss ' + (S.gk + 1) + ' of 4. The loot of this run is lost; XP stays.</p>';
      btns = won && !last ? '<button class="gb go" type="button" id="ov-goon">Go on</button><button class="gb" type="button" id="ov-take">Take ' + loot + ' dust</button>' : '<button class="gb go" type="button" id="ov-gagain">New Gauntlet</button><button class="gb" type="button" id="ov-home">Home</button>';
    } else {
      var next = won && st % 5 < 4;
      head = won ? esc(ui.stName(st)) + ' Hard cleared!' : 'The party fell';
      body = won ? ui.starsHtml(S.stars, 'bigstars') : '<p>Hard ' + esc(ui.stName(st)) + ', wave ' + (S.wave + 1) + ' of ' + ST[st].waves.length + '. Watch the Mousetrap: hit it with 1- and 2-chains.</p>';
      btns = (next ? '<button class="gb go" type="button" id="ov-hnext">Next Hard stage</button>' : '') + '<button class="gb' + (next ? '' : ' go') + '" type="button" id="ov-hagain">' + (won ? 'Play again' : 'Try again') + '</button><button class="gb" type="button" id="ov-home">Home</button>';
    }
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + head + '</h2>' + body + xpRow() + PQErrUI.endNote(U.errs) + (ui.keepNote ? ui.keepNote() : '') + '<div class="row2">' + btns + '</div>';
    ui.openOv();
    var home = function () { ui.closeOv(); U.stage = st; ui.S = null; ui.show('home'); };
    if ($('ov-home')) $('ov-home').onclick = home;
    if ($('ov-goon')) $('ov-goon').onclick = function () { ui.closeOv(); goOn(S); };
    if ($('ov-take')) $('ov-take').onclick = function () { take(beaten); ui.closeOv(); ui.S = null; U.world = null; ui.show('home'); };
    if ($('ov-gagain')) $('ov-gagain').onclick = function () { ui.closeOv(); startGaunt(); };
    if ($('ov-hnext')) $('ov-hnext').onclick = function () { ui.closeOv(); U.stage = st + 1; ui.start(ui.newRun(st + 1, Date.now() >>> 0, { hard: 1 })); };
    if ($('ov-hagain')) $('ov-hagain').onclick = function () { ui.closeOv(); ui.start(ui.newRun(st, (Date.now() >>> 0) ^ 7, { hard: 1 })); };
  }
  function goOn(S) { delete save.gpend; ui.write(KEY, save); ui.start(ui.gearRun(PQ.gauntNext(S, Date.now() >>> 0))); }
  function take(beaten) { delete save.gpend; endGaunt(beaten, beaten); ui.write(KEY, save); ui.say('You take ' + PQ.gauntLoot(beaten) + ' dust.'); }
  // A Gauntlet run ends: taken (beaten bosses' loot to the dust) or lost (nothing); the best is kept
  function endGaunt(taken, beaten) {
    save.gnt.runs++; save.gnt.best = Math.max(save.gnt.best, beaten);
    var d = PQ.gauntLoot(taken); if (d) { save.gear.dust = (save.gear.dust | 0) + d; save.gnt.dust += d; }
  }
})();
