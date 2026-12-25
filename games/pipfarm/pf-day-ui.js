// Pip Farm day UI (v1.189.0): the weather chip and the Today panel (3 daily quests, a reroll, the diary stamps).
// Logic: pf-quests.js. Hooks: P.ui.on (pipfarm-ui.js).
(function () {
  'use strict';
  var P = PipFarm, Q = P.quests, U = P.ui;
  var $ = function (id) { return document.getElementById(id); };
  var wx = $('wx'), list = $('dq'), sumEl = $('dq-sum'), chest = $('dq-chest'), stamps = $('stamps');
  var WX = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>',
    rain: '<path d="M6 14h11a4 4 0 0 0 0-8 6 6 0 0 0-11 1 3.5 3.5 0 0 0 0 7z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
    wind: '<path d="M3 8h11a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7"/>',
    calm: '<path d="M4 15h16M7 19h10"/><path d="M8 11a4 4 0 0 1 8 0"/>'
  };
  function st() { return U.s; }
  function drawWx() {
    var w = Q.weatherOf(U.today());
    wx.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + WX[w.id] + '</svg>' +
      '<b>' + w.name + ' today</b> <span>' + w.says + '</span>';
  }
  function name(s, q) { return q.id === 'earn' ? 'Earn ' + P.fmt(Q.target(s, q)) + ' pips today' : q.name; }
  function drawList() {
    var s = st(), dq = s.dq, left = Q.rerolls(s), h = '';
    dq.list.forEach(function (id, i) {
      var q = Q.BY[id], done = Q.isDone(s, id), t = Q.target(s, q), c = Math.min(t, Q.count(s, q));
      var bar = t > 1 ? '<span class="bar2" aria-hidden="true"><i style="width:' + Math.round(100 * c / t) + '%"></i></span>' : '';
      var sub = done ? 'Done' : (t > 1 ? (q.id === 'earn' ? P.fmt(c) + ' of ' + P.fmt(t) : c + ' of ' + t) + ' \u00b7 ' : '') + (q.hint ? q.hint + ' \u00b7 ' : '') + 'pays ' + Q.Q_MIN + ' min of pips';
      h += '<div class="q' + (done ? ' done' : '') + '" data-q="' + id + '"><span class="box" aria-hidden="true"></span><div class="what"><b>' + name(s, q) + '</b><span>' + sub + '</span>' + (done ? '' : bar) + '</div>' +
        (done ? '<span class="sr-only">(done)</span>' : '<button class="btn" type="button" data-rr="' + i + '"' + (left > 0 ? '' : ' disabled') + ' aria-label="Reroll ' + name(s, q) + ' (' + left + ' left today)">Reroll</button>') + '</div>';
    });
    list.innerHTML = h || '<p class="muted">New quests come tomorrow.</p>';
    var n = dq.done.length;
    sumEl.textContent = n + ' of ' + dq.list.length + ' done' + (left > 0 ? ' \u00b7 ' + left + ' reroll' : '');
    chest.textContent = dq.chest ? 'Chest opened today. New quests tomorrow.' : 'All 3: a chest (' + Q.CHEST_MIN + ' min of pips) and a stamp';
    var k = s.stamps % Q.STAMPS_GOLD, sh = '';
    for (var j = 0; j < Q.STAMPS_GOLD; j++) sh += '<i' + (j < k ? ' class="on"' : '') + '></i>';
    stamps.innerHTML = sh;
    stamps.setAttribute('aria-label', 'Diary: ' + k + ' of ' + Q.STAMPS_GOLD + ' stamps toward a Gold seed');
  }
  function show(outs) {
    if (!outs || !outs.length) return;
    var bits = outs.map(function (o) {
      return o.type === 'quest' ? 'Quest done: <b>' + name(st(), o.q) + '</b> +' + P.fmt(o.pay) :
        'All 3 done! Chest +' + P.fmt(o.pay) + ', stamp ' + (o.stamps % Q.STAMPS_GOLD || Q.STAMPS_GOLD) + ' of ' + Q.STAMPS_GOLD + (o.gold ? ', +1 Gold seed' : '');
    });
    U.say(bits.join(' \u00b7 '));
    U.drawTop(); U.refreshShop(); drawList(); U.save();
    var got = P.checkGoals(st(), null);
    if (got.length) U.goalsGot(got);
  }
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-rr]'), s = st();
    if (!b || b.disabled || s.paused || U.panel) return;
    var q = Q.reroll(s, +b.dataset.rr);
    if (!q) return;
    U.say('New quest: <b>' + name(s, q) + '</b>.');
    drawList(); U.save();
    var nb = list.querySelector('button[data-rr="' + b.dataset.rr + '"]'); if (nb && !nb.disabled) nb.focus({ preventScroll: true });
  });
  var n = 0;
  U.on('draw', function () { drawWx(); drawList(); });
  // A harvest: every roll in it counts (as each old auto-roll did); a chore counts once (a tap, and its field).
  U.on('roll', function (r) {
    var o = [];
    (r.list || [r]).forEach(function (x) { o = o.concat(Q.noteRoll(st(), x)); });
    if (o.length) show(o); else if (r.harvest || ++n % 3 === 0) drawList();
  });
  U.on('stop', function () { show(Q.note(st(), 'stops')); drawList(); });
  U.on('buy', function () { show(Q.note(st(), 'buys')); });
  U.on('trade', function () { show(Q.note(st(), 'trades')); });
  U.on('packet', function () { show(Q.note(st(), 'packet')); });
  U.on('away', function (r) { var o = Q.visit(st(), Date.now(), r.ms); setTimeout(function () { show(o); drawList(); }, 0); return ''; });
})();
