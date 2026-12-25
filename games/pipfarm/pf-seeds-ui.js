// Pip Farm seeds UI (v1.189.0): the seed bag on the Replant card, and the Seed stall (seed packet, Bigger bag, perks).
// Logic: pf-seeds.js. Hooks: P.ui.on (pipfarm-ui.js).
(function () {
  'use strict';
  var P = PipFarm, S = P.seeds, U = P.ui;
  var $ = function (id) { return document.getElementById(id); };
  var bagEl = $('bag'), stall = $('stall'), sum = $('st-sum');
  var SEED = '<i class="seedg" aria-hidden="true"></i>';
  function st() { return U.s; }
  function gold(n) { return n + ' Gold'; }

  function drawBag() {
    var s = st(), pct = Math.min(100, Math.round(100 * s.seeds / s.bag));
    bagEl.innerHTML = '<div class="bag-row"><span>Seed bag</span><b>' + s.seeds + ' / ' + s.bag + ' (+' + s.seeds * P.SEED_PCT + '%)</b></div>' +
      '<div class="bag-bar" role="progressbar" aria-label="Seed bag" aria-valuemin="0" aria-valuemax="' + s.bag + '" aria-valuenow="' + s.seeds + '"><i style="width:' + pct + '%"></i></div>' +
      '<div class="gold"><span>' + SEED + '<b>' + s.gold + '</b> Gold ' + (s.gold === 1 ? 'seed' : 'seeds') + '</span><span>Acorns <b>' + s.acorns + ' of ' + P.events.ACORN_GOLD + '</b></span>' +
      '<span>Extra seeds <b>' + s.spare + ' of ' + S.EXTRA_GOLD + '</b></span></div>';
  }
  function row(id, name, small, says, btn, can, label, cls) {
    return '<div class="up' + (cls ? ' ' + cls : '') + '" data-st="' + id + '"><div class="what"><b>' + name + '</b><small>' + small + '</small><span>' + says + '</span></div>' +
      '<button class="btn" type="button" data-stall="' + id + '"' + (can ? '' : ' disabled') + ' aria-label="' + label + '">' + btn + '</button></div>';
  }
  function drawStall() {
    var s = st(), d = U.today(), ps = S.packetState(s, d), pp = S.packetPrice(s), h = '';
    var psay = { auto: 'Needs Harvest size', done: 'Bought today. Next one tomorrow.', full: 'Bag full. Get a Bigger bag first.', ok: '1 seed into the bag', poor: '1 seed into the bag' }[ps];
    h += row('packet', 'Seed packet', '1 a day', psay, ps === 'done' ? 'Bought' : P.fmt(pp), ps === 'ok', ps === 'ok' || ps === 'poor' ? 'Buy a seed packet for ' + pp.toLocaleString() + ' pips' : 'Seed packet: ' + psay, ps === 'done' ? 'sent' : '');
    var bc = S.bagCost(s);
    h += row('bag', 'Bigger bag', SEED + bc, 'Room ' + s.bag + ' \u00b7 Next: ' + (s.bag + S.BAG_STEP), gold(bc), S.canBag(s), 'Buy a Bigger bag for ' + bc + ' Gold seeds');
    S.STALL.forEach(function (p) {
      var own = !!s.perk[p.id], need = p.need && !p.need(s);
      h += row(p.id, p.name, own ? 'Owned' : SEED + p.gold, p.says, own ? 'Owned' : gold(p.gold), !own && S.canPerk(s, p.id),
        own ? p.name + ': owned' : 'Buy ' + p.name + ' for ' + p.gold + ' Gold seeds' + (need ? ' (not yet: ' + p.says + ')' : ''), own ? 'max' : '');
    });
    stall.innerHTML = h;
    sum.textContent = s.gold + ' Gold';
  }
  function refresh() {
    var s = st(), d = U.today();
    stall.querySelectorAll('button[data-stall]').forEach(function (b) {
      var id = b.dataset.stall;
      b.disabled = id === 'packet' ? S.packetState(s, d) !== 'ok' : id === 'bag' ? !S.canBag(s) : !S.canPerk(s, id);
    });
  }
  stall.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-stall]'), s = st();
    if (!b || b.disabled || s.paused || U.panel) return;
    var id = b.dataset.stall, r;
    if (id === 'packet') { r = S.buyPacket(s, U.today()); if (r) { U.say('Seed packet: +1 seed (-' + P.fmt(r.cost) + ' pips).'); U.emit('packet'); } }
    else if (id === 'bag') { r = S.buyBag(s); if (r) U.say('Bigger bag: room for ' + r.bag + ' seeds.'); }
    else { r = S.buyPerk(s, id); if (r) U.say(r.perk.name + ': ' + r.perk.says + '.'); }
    if (!r) return;
    U.drawAll(); U.save();
    if (r.got && r.got.length) U.goalsGot(r.got);
    var nb = stall.querySelector('button[data-stall="' + id + '"]'); if (nb && !nb.disabled) nb.focus({ preventScroll: true });
  });
  var n = 0;
  U.on('draw', function () { drawBag(); drawStall(); });
  U.on('replantcard', drawBag);
  U.on('roll', function (r) { if (++n % 4 === 0 || r.harvest) refresh(); });
  U.on('stop', function () { drawBag(); drawStall(); });
})();
