// Pip Parade page, part 6 of 8 (v1.195.0; rules in chute.js): the Laundry Chute card on Home (today's floor, today's ban,
// the best), its start, and the end of a floor (XP, dust on a first clear today, the next floor). Saves: save.chute =
// { day, done (floors cleared today), best (never lowered) }. The day is the device's local date (PQGear.today()).
(function () {
  'use strict';
  var ui = window.PipParadeUI;
  var $ = ui.$, H = ui.H, KEY = ui.KEY, U = ui.U, save = ui.save;
  ui.renderChute = renderChute; ui.chuteFinish = chuteFinish; ui.chuteState = state;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function state() { save.chute = PQ.chuteDay(save.chute, PQGear.today()); return save.chute; }
  state(); ui.write(KEY, save);
  function banned(f) { return PQ.chuteBan(PQGear.today(), f); }
  function clash(f) { var b = banned(f); return save.party.filter(function (id) { return b.indexOf(id) >= 0; }); }
  function face(id) { return '<span class="cban c-' + id + '"><i class="face">' + PQArt.svg(id) + '</i>' + H[id].name + '</span>'; }
  function renderChute() {
    var box = $('chute'), on = PQ.chuteOpen(save.stars);
    box.hidden = !on && !(save.stars[10] > 0); // from the Bathroom on; open after 3.5
    if (box.hidden) { box.innerHTML = ''; return; }
    if (!on) { box.innerHTML = '<div class="pc chc lk"><div class="ct"><b>Laundry Chute</b><small>A tower of 10 floors. Beat 3.5 The Tub to open.</small></div></div>'; return; }
    var c = state(), f = Math.min(c.done, PQ.CHUTE_RULES.floors - 1), all = c.done >= PQ.CHUTE_RULES.floors, b = banned(f), cl = clash(f);
    box.innerHTML = '<div class="pc chc"><div class="ct"><b>Laundry Chute</b><small>' + (all ? 'All 10 floors done today. Come back tomorrow.' : 'Floor ' + (f + 1) + ' of 10: ' + esc(PQ.CHUTE[f].name) + '.') + ' Best: ' + c.best + '.</small>' +
      '<span class="cbans"><span class="cl">Sits out today' + (f >= PQ.CHUTE_RULES.two ? ' (floors 6-10)' : '') + ':</span>' + b.map(face).join('') + '</span>' +
      (cl.length && !all ? '<small class="cwarn">' + cl.map(function (id) { return H[id].name; }).join(' and ') + ' sit' + (cl.length > 1 ? '' : 's') + ' out today: change your party.</small>' : '') + '</div>' +
      (all ? '' : cl.length ? '<button class="gb" type="button" id="b-chparty">Change party</button>' : '<button class="gb go" type="button" id="b-chute">Floor ' + (f + 1) + '</button>') + '</div>';
  }
  document.addEventListener('click', function (e) {
    if (e.target.closest('#b-chute')) startFloor(state().done);
    else if (e.target.closest('#b-chparty')) $('b-team').click();
  });
  function startFloor(f) {
    if (f >= PQ.CHUTE_RULES.floors || clash(f).length) return;
    var s = save; ui.start(ui.gearRun(PQ.chuteStart(f, PQGear.today(), s.charm, Date.now() >>> 0, s.party, ui.levels(), ui.skills(), ui.captain(), PQGear.stats(s.gear, s.party, ui.skills()))));
  }
  function chuteFinish(won) {
    var S = ui.S, f = S.cf % PQ.CHUTE_RULES.floors, c = state(), dust = 0;
    if (!U.recorded) {
      U.recorded = true;
      var gain = PQ.xpGain(S);
      U.gain = S.party.map(function (id) { var l0 = ui.lvOf(id); save.heroes[id].xp += gain; return { id: id, xp: gain, up: ui.lvOf(id) > l0 ? ui.lvOf(id) : 0 }; });
      if (won) { dust = PQ.chuteWin(c, f); if (dust) save.gear.dust = (save.gear.dust | 0) + dust; }
      U.cdust = dust;
      U.errs = PQErrUI.count(S, won);
      save.run = null; ui.write(KEY, save);
      if (window.Stats) Stats.record('pipparade', { result: won ? 'win' : 'loss', level: 'c' + (f + 1), extra: {} });
      if (won && window.FX && FX.confetti) FX.confetti(30);
    }
    var next = won && f + 1 < PQ.CHUTE_RULES.floors && f + 1 === c.done, nb = next ? clash(f + 1) : [];
    $('ov-panel').innerHTML = '<h2 id="ov-h">' + (won ? 'Floor ' + (f + 1) + ' cleared!' : 'The party fell') + '</h2>' +
      '<p class="gloot">' + esc(PQ.CHUTE[f].name) + (won ? (U.cdust ? '. +' + U.cdust + ' dust (first clear today).' : '.') + (f === 9 ? ' The bottom of the Chute!' : '') : ', floor ' + (f + 1) + '. Try another party or charm.') + '</p>' +
      (nb.length ? '<p class="cwarn">' + nb.map(function (id) { return H[id].name; }).join(' and ') + ' sit' + (nb.length > 1 ? '' : 's') + ' out from floor 6: change your party on Home.</p>' : '') +
      '<div class="xpl">' + (U.gain || []).map(function (x) { return '<span class="c-' + x.id + '"><i class="face">' + PQArt.svg(x.id) + '</i>' + H[x.id].name + ' +' + x.xp + ' XP' + (x.up ? ' <b>Level ' + x.up + '!</b>' : '') + '</span>'; }).join('') + '</div>' +
      PQErrUI.endNote(U.errs) + (ui.keepNote ? ui.keepNote() : '') +
      '<div class="row2">' + (next && !nb.length ? '<button class="gb go" type="button" id="ov-cnext">Floor ' + (f + 2) + '</button>' : '') + (won ? '' : '<button class="gb go" type="button" id="ov-cagain">Try again</button>') + '<button class="gb" type="button" id="ov-home">Home</button></div>';
    ui.openOv();
    $('ov-home').onclick = function () { ui.closeOv(); ui.S = null; U.world = null; ui.show('home'); };
    if ($('ov-cnext')) $('ov-cnext').onclick = function () { ui.closeOv(); startFloor(f + 1); };
    if ($('ov-cagain')) $('ov-cagain').onclick = function () { ui.closeOv(); startFloor(f); };
  }
})();
