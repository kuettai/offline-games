// Pip Knights24 army ui (K2): the War Room (K24UI.screens.armyPrep). Put 1-3 seats into each squad; the first seat
// leads and sets the kind, the others add half their troops and their feature. A pair in one squad unlocks a power,
// shown before you march (tap "★ name ▶" to watch its burst); a dashed chip hints a power one seat away.
// open(host, { st, battle, onMarch(prep), onBack() }). The picks are kept in st.armyPrep[battle] (plain JSON).
(function (root) {
  'use strict';
  var UI = root.K24UI = root.K24UI || { screens: {} };
  var K = UI.army = UI.army || {};
  var cur = null;
  function open(host, args) {
    var RPG = root.RPG, D = RPG.k24D, st = args.st || {}, bid = args.battle, B = D.army.battles[bid], esc = K.esc, roles = D.army.roles, max = D.army.tune.rules.maxSeats;
    var slots = (B.squads || 4) + (B.reserve ? B.reserve.max : 0);
    var bench = st.seats ? Object.keys(roles).filter(function (id) { return st.seats[id]; }) : [].concat.apply([], B.prep).filter(function (id, i, a) { return a.indexOf(id) === i; });
    var P = { squads: RPG.k24ArmyDefaultPrep(D, st, bid).map(function (s) { return s.members; }).slice(0, slots), on: 0 };
    while (P.squads.length < slots) P.squads.push([]);
    function kn(k) { return D.army.kinds[k] ? D.army.kinds[k].name : k; }
    function where(id) { for (var i = 0; i < P.squads.length; i++) if (P.squads[i].indexOf(id) >= 0) return i; return -1; }
    function prep() { return P.squads.map(function (m) { return { members: m.slice() }; }); }
    function save() { st.armyPrep = st.armyPrep || {}; st.armyPrep[bid] = prep().filter(function (s) { return s.members.length; }); }
    function render() {
      var h = '<div class="k24a k24a-prep"><header class="k24a-top"><div><h1>War Room</h1><small>' + esc(B.title) + '</small></div><span class="k24a-pill">' +
        (B.squads || 4) + ' squads' + (B.reserve ? ' + ' + B.reserve.max + ' reserves' : '') + ' · 1-' + max + ' seats</span></header>';
      h += '<p class="k24a-note">' + esc(B.intro || '') + '</p><div class="k24a-intel">';
      B.foes.filter(function (f) { return f.cmd || f.banner || f.kind === 'gate'; }).forEach(function (f) {
        var w = RPG.k24ArmyWeak(D, f);
        h += '<div class="k24a-card">' + K.img(K.face(K.look(D, f.who, 1, f), 'flat'), 'k24a-pt') + '<div><b>' + esc(f.name) + '</b><small>' + kn(f.kind) + ' · ' + f.troops + ' troops' + (f.banner ? ' · banner' : '') + '</small>' +
          '<small>' + (w.none ? '<span class="k24a-chip guard">' + esc(f.title || 'Guard') + '</span> no x1.5' : '<span class="k24a-chip weak">' + esc(w.text.replace('Weak to: ', 'weak: ')) + '</span>') + '</small>' +
          (f.kin && (st.seats ? st.seats[f.kin] : true) ? '<small class="k24a-kin">' + esc(K.name(D, f.kin)) + ' in the squad that breaks ' + esc(f.name) + ': freed, not beaten.</small>' : '') + '</div></div>';
      });
      h += '</div><div class="k24a-squads">';
      var nSq = 0, nPow = 0;
      P.squads.forEach(function (ids, i) {
        var I = RPG.k24ArmySquadInfo(D, st, ids, bid), lead = ids[0], res = i >= (B.squads || 4);
        if (I.ok) { nSq++; nPow += I.powers.length; }
        h += '<div class="k24a-sqd k24a-card' + (P.on === i ? ' on' : '') + '" data-sq="' + i + '" role="button" tabindex="0" aria-pressed="' + (P.on === i) + '">' +
          '<div class="k24a-hd"><b>' + (res ? 'Reserve ' + (i - (B.squads || 4) + 1) : 'Squad ' + (i + 1)) + (lead ? ': ' + esc(K.name(D, lead)) + '\u2019s ' + kn(I.kind) : '') + '</b><small>' + (P.on === i ? 'tap a seat below to add' : 'tap to fill') + '</small></div><div class="k24a-slots">';
        for (var j = 0; j < max; j++) {
          var id = ids[j];
          if (id) h += '<button class="k24a-slot full' + (j === 0 ? ' lead' : '') + '" data-out="' + id + '" aria-label="Take ' + esc(K.name(D, id)) + ' out">' + K.img(K.face(K.look(D, id, 0), 'smile'), 'k24a-pt') +
            '<b>' + (j === 0 ? '★ ' : '') + esc(K.name(D, id)) + '</b><em>' + kn(roles[id].role) + ' · ' + (j === 0 ? 'leads' : esc((D.army.feats[roles[id].role] || {}).name || '')) + '</em></button>';
          else h += '<div class="k24a-slot">' + (j === 0 ? 'leader seat' : '+ seat') + '</div>';
        }
        h += '</div>';
        if (ids.length) {
          h += '<div class="k24a-sum">Troops <b>' + I.sum.join(' + ') + (I.sum.length > 1 ? ' = ' + I.troops : '') + '</b>' + (I.sum.length > 1 ? ' <span class="k24a-note">(seats after the leader add half)</span>' : '') + '</div>';
          if (!I.ok) h += '<div class="k24a-warn">A ' + kn(I.kind) + ' seat cannot lead. Put a <b>Foot, Horse, Bow or Rune</b> seat first.</div>';
          h += '<div class="k24a-chips">';
          I.features.forEach(function (F) { h += '<span class="k24a-chip feat">' + esc(F.name) + ': ' + esc(F.text) + '</span>'; });
          I.powers.forEach(function (p) { h += '<button class="k24a-chip pow" data-watch="' + p + '">★ ' + esc(D.army.powers[p].name) + ' ▶</button>'; });
          h += '</div>';
          I.powers.forEach(function (p) { var Pw = D.army.powers[p]; h += '<div class="k24a-pv gold">★ <b>' + esc(Pw.name) + '</b> (' + Pw.pair.map(function (x) { return esc(K.name(D, x)); }).join(' + ') + ', once a battle): ' + esc(Pw.text) + '</div>'; });
          if (ids.length > 1 && I.ok) h += '<div class="k24a-acts"><button data-lead="' + i + '">Swap leader</button></div>';
        }
        h += '</div>';
      });
      h += '</div><div class="k24a-chips k24a-near">';
      RPG.k24ArmyNearPowers(D, st.seats ? st : null, prep()).forEach(function (n) {
        if (bench.indexOf(n.need) < 0) return;
        h += '<span class="k24a-chip near">Squad ' + (n.squad + 1) + ': + ' + esc(K.name(D, n.need)) + (n.needIn >= 0 ? ' (squad ' + (n.needIn + 1) + ')' : '') + ' = ' + esc(D.army.powers[n.power].name) + '</span>';
      });
      h += '</div><div class="k24a-h3">Seats at the Round Oak</div><div class="k24a-bench">';
      bench.forEach(function (id) {
        var w = where(id), r = roles[id], hurt = st.armyHurt && st.armyHurt[id];
        h += '<button class="k24a-seat' + (w >= 0 ? ' used' : '') + '" data-seat="' + id + '" aria-label="' + esc(K.name(D, id)) + ', ' + kn(r.role) + ', ' + RPG.k24ArmySeatTroops(D, st, id, bid) + ' troops' + (w >= 0 ? ', in squad ' + (w + 1) : '') + (hurt ? ', hurt' : '') + '">' +
          K.img(K.face(K.look(D, id, 0), hurt ? 'sad' : 'flat'), 'k24a-pt') + '<b>' + esc(K.name(D, id)) + '</b>' + kn(r.role) + ' ' + RPG.k24ArmySeatTroops(D, st, id, bid) + (hurt ? ' · hurt' : '') + '</button>';
      });
      h += '</div><div class="k24a-row2">' + (args.onBack ? '<button class="k24a-big ink" data-act="back">Back to the map</button>' : '') +
        '<button class="k24a-big" data-act="march"' + (nSq ? '' : ' disabled') + '>March: ' + nSq + ' squad' + (nSq === 1 ? '' : 's') + ', ' + nPow + ' power' + (nPow === 1 ? '' : 's') + '</button></div>' +
        '<p class="k24a-log" aria-live="polite"></p></div>';
      host.innerHTML = h;
    }
    function say(t) { var l = host.querySelector('.k24a-log'); if (l) l.textContent = t; }
    function click(e) {
      var b = e.target.closest('[data-watch],[data-out],[data-seat],[data-lead],[data-sq],[data-act]'); if (!b) return;
      if (b.dataset.watch) { e.stopPropagation(); K.burst(D, b.dataset.watch, K.look(D, B.foes[0].who, 1, B.foes[0]), null, { st: st }); return; }
      if (b.dataset.act === 'march') { save(); if (args.onMarch) args.onMarch(st.armyPrep[bid]); return; }
      if (b.dataset.act === 'back') { save(); args.onBack(); return; }
      if (b.dataset.out) { e.stopPropagation(); var w = where(b.dataset.out); P.squads[w].splice(P.squads[w].indexOf(b.dataset.out), 1); P.on = w; save(); render(); say(K.name(D, b.dataset.out) + ' back on the bench.'); return; }
      if (b.dataset.lead) {
        e.stopPropagation(); var q = P.squads[+b.dataset.lead], fight = q.filter(function (x) { return !D.army.kinds[roles[x].role].support; });
        if (fight.length > 1) { var nx = fight[(fight.indexOf(q[0]) + 1) % fight.length]; q.splice(q.indexOf(nx), 1); q.unshift(nx); }
        save(); render(); say(K.name(D, q[0]) + ' leads now.'); return;
      }
      if (b.dataset.seat) {
        var id = b.dataset.seat, w2 = where(id);
        if (w2 >= 0) { P.squads[w2].splice(P.squads[w2].indexOf(id), 1); save(); render(); say(K.name(D, id) + ' back on the bench.'); return; }
        var sq = P.squads[P.on];
        if (sq.length >= max) { say('This squad is full (' + max + ' seats). Tap another squad first.'); return; }
        sq.push(id); save(); render();
        var np = RPG.k24ArmySquadInfo(D, st, sq, bid).powers.filter(function (p) { return D.army.powers[p].pair.indexOf(id) >= 0; });
        say(K.name(D, id) + ' joins squad ' + (P.on + 1) + '.' + (np.length ? ' Power unlocked: ' + D.army.powers[np[0]].name + '!' : ''));
        return;
      }
      if (b.dataset.sq) { P.on = +b.dataset.sq; render(); }
    }
    function key(e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.sq) { e.preventDefault(); e.target.click(); } }
    host.addEventListener('click', click); host.addEventListener('keydown', key);
    render();
    cur = { close: function () { host.removeEventListener('click', click); host.removeEventListener('keydown', key); }, get: prep, P: P };
    return cur;
  }
  UI.screens.armyPrep = { open: open, close: function () { if (cur) cur.close(); cur = null; }, get cur() { return cur; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = UI;
})(typeof window !== 'undefined' ? window : globalThis);
