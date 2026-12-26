// Pip Farm UI: the field of dice, chores, the harvest, the shop, goals, replant, pause and the away panel.
// Saves in og.pipfarm.v1 (PipFarm.readSave). While open, one light timer checks the harvest
// (one a minute); while hidden or closed nothing runs: the time away is paid from the saved
// time when the page comes back (PipFarm.away, at most 8 hours).
// v1.207.0 (offline-apps-design/pipfarm-harvest): a tap on a plot is a chore (PipFarm.chore): it rolls that die, pays
// it, marks the plot Tended for the next harvest and rests it (a watering can fills). Tend, Space and Enter work on the
// next ready plot. The harvest comes in as one calm wave a minute, with a countdown ring.
// Reduced motion: no tumble, no wave, no ring (the text stays); only the numbers change.
// v1.189.0: the depth parts (pf-events-ui.js, pf-seeds-ui.js, pf-day-ui.js) hook in through P.ui.on(name, fn):
// draw, field, roll (r: a chore, r.chore = plot, or a harvest, r.harvest), tick (dt), away (r, open) -> extra Welcome back text, collect, buy (id), trade (t),
// replant (r), hide. P.ui.plotTap = fn(i) takes a plot tap first (an event); true means it was used.
(function () {
  'use strict';
  var KEY = 'og.pipfarm.v1';
  var P = PipFarm;
  var $ = function (id) { return document.getElementById(id); };
  var field = $('field'), pipsEl = $('pips'), bonusEl = $('bonus'), pauseBtn = $('pause'), msgEl = $('msg');
  var panel = $('panel'), pnTitle = $('pn-title'), pnText = $('pn-text'), goBtn = $('go'), noBtn = $('no');
  var rollBtn = $('roll'), autoEl = $('auto'), autoFill = $('auto-fill'), autoText = $('auto-text');
  var tradeEl = $('trade'), trNote = $('tr-note'), M = window.OGMail;
  var shopEl = $('shop'), rpText = $('rp-text'), rpBtn = $('rp'), goalList = $('goal-list'), goalsSum = $('goals-sum'), live = $('live');
  var PLAY_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>';
  var PAUSE_ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5v14M16 5v14"/></svg>';
  var ROLL_REST = 350;          // ms between two taps: the dice settle
  var SHOW_AWAY = 60 * 1000;    // away longer than this: the Welcome back panel

  if (window.Stats && !Stats.get(P.STATS.id)) Stats.register(P.STATS);
  var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };

  var s = P.fresh(), last = null, lastTap = 0, timer = null, panelKind = null, lastLoop = 0;
  var hooks = {};
  function on(name, fn) { (hooks[name] = hooks[name] || []).push(fn); }
  function emit(name, a, b) { return (hooks[name] || []).map(function (fn) { return fn(a, b); }).filter(function (x) { return x; }); }
  function today() { return M.today(); }
  function setWeather() { s.wx = P.quests.weatherOf(today()).id; }

  function save() { try { localStorage.setItem(KEY, P.toSave(s)); } catch (e) { /* not saved */ } }
  function load() { var raw = null; try { raw = localStorage.getItem(KEY); } catch (e) { raw = null; } s = P.readSave(raw); }

  // ---- drawing ----
  // v1.205.0: each plot is tilled soil with a crop that grows with the face (ui/plots.js); Rich soil darkens the soil.
  // how: 'wave' (a harvest), 'chore' (with plot: one plot's die drops in), or nothing (no motion).
  function drawField(how, plot) {
    var h = '', tw = last ? last.twins : [], lk = last ? last.lucky : [], L = P.plots, now = Date.now(), nt = 0, nl = 0;
    var count = [0, 0, 0, 0, 0, 0, 0];
    s.faces.forEach(function (v) { count[v]++; });
    for (var i = 0; i < P.MAX_DICE; i++) {
      if (i < s.faces.length) {
        var v = s.faces[i], t = tw.indexOf(i) >= 0, l = lk.indexOf(i) >= 0, td = !!s.tend[i], cd = s.cd[i] > now ? s.cd[i] - now : 0;
        var lo = P.locked(s, i), kp = lo && P.kept(s, i);
        if (td) nt++;
        if (lo) nl++;
        h += L.dug(v, (t ? ' twin' : '') + (l ? ' lucky' : ''),
          (t ? ' data-t="' + (s.lv.pair >= 2 && count[v] >= 3 ? 3 : 2) + '"' : '') + (l ? ' data-x="' + (1 + s.lv.lucky) + '"' : ''),
          i, (td ? ' tended' : '') + (lo ? ' locked' : '') + (kp ? ' kept' : '') + (how === 'chore' && plot === i ? ' tend-now' : ''), cd ? P.CHORE_REST - cd : -1);
      } else h += L.empty();
    }
    field.innerHTML = h;
    field.dataset.soil = String(L.soilBand(s.lv.soil));
    field.setAttribute('aria-label', 'Your field: ' + s.faces.join(', ') + (nt ? '. ' + nt + ' tended' : '') + (nl ? '. ' + nl + ' locked 6' + (nl > 1 ? 's' : '') + ' till the harvest' : '') + '. Tap a plot for a chore.');
    field.classList.remove('rolled', 'wave');
    if (how === 'wave' && !mq.matches) { void field.offsetWidth; field.classList.add('wave'); }
    else if (how === 'tap' && !mq.matches) { void field.offsetWidth; field.classList.add('rolled'); }
    emit('field');
  }
  function drawTop() {
    pipsEl.textContent = P.fmt(s.pips);
    pipsEl.title = Math.floor(s.pips).toLocaleString();
    bonusEl.textContent = '+' + P.bonus(s) + '%';
  }
  function drawShop() {
    var h = '';
    P.UPGRADES.forEach(function (u) {
      var l = s.lv[u.id], c = P.price(s, u.id), full = c == null;
      var now = u.id === 'dice' ? P.says('dice', l) : l ? P.says(u.id, l) : 'Not yet';
      var next = full ? 'Full' : 'Next: ' + P.says(u.id, l + 1);
      h += '<div class="up' + (full ? ' max' : '') + '" data-id="' + u.id + '"><div class="what"><b>' + u.name + '</b><small>' +
        (u.id === 'dice' ? '' : 'Lv ' + l) + '</small><span>' + now + (full ? '' : ' \u00b7 ' + next) + '</span></div>' +
        '<button class="btn" type="button" data-buy="' + u.id + '"' + (full || s.pips < c ? ' disabled' : '') +
        ' aria-label="' + (full ? u.name + ': full' : 'Buy ' + u.name + ' for ' + Math.round(c).toLocaleString() + ' pips') + '">' +
        (full ? 'Full' : P.fmt(c)) + '</button></div>';
    });
    shopEl.innerHTML = h;
  }
  function refreshShop() {   // after each roll: only which buttons can be bought
    shopEl.querySelectorAll('button[data-buy]').forEach(function (b) {
      var c = P.price(s, b.dataset.buy);
      b.disabled = c == null || s.pips < c;
    });
  }
  function seedWord(n) { return n + (n === 1 ? ' seed' : ' seeds'); }
  // v1.189.0 the seed bag: seeds that do not fit become Gold seed progress (pf-seeds.js).
  function drawReplant() {
    var v = P.seeds.preview(s), k = v.k;
    rpBtn.disabled = k < 1 || panelKind != null;
    rpBtn.textContent = k < 1 ? 'Replant' : v.fit ? 'Replant for ' + seedWord(v.fit) : 'Replant for ' + (v.gold ? v.gold + ' Gold ' + (v.gold === 1 ? 'seed' : 'seeds') : 'Gold seed progress');
    var t;
    if (k < 1) t = 'This field has earned ' + P.fmt(s.field) + ' pips. At ' + P.fmt(P.REPLANT_AT) + ' you can replant for a seed.';
    else if (v.extra === 0) t = 'This field gives ' + seedWord(k) + ' (+' + (k * P.SEED_PCT) + '%). ' + P.fmt(P.nextSeedAt(s)) + ' pips in this field gives one more.';
    else t = 'This field gives ' + seedWord(k) + '. ' + (v.fit ? v.fit + ' fit in the bag; the other ' + v.extra : 'The bag is full: all ' + k) +
      ' go to Gold seeds (' + P.seeds.EXTRA_GOLD + ' extra = 1)' + (v.gold ? ': +' + v.gold + ' Gold' : '') + ', ' + v.spare + ' of ' + P.seeds.EXTRA_GOLD + ' kept.';
    rpText.textContent = t;
    emit('replantcard');
  }
  // v1.167.0 Trade: a row a game; Sent for the rest of the day; what waits in its mailbox.
  function store() { try { return localStorage; } catch (e) { return null; } }
  function unitOf(t, n) { return n === 1 ? t.unit : t.units || t.unit; }
  function drawTrade() {
    var day = M.today(), st = store(), price = P.tradePrice(s, day);
    tradeEl.innerHTML = P.TRADES.map(function (t) {
      var sent = P.tradedToday(s, t.id, day), wait = st ? M.peek(st, t.id) : 0;
      return '<div class="up' + (sent ? ' sent' : '') + '" data-tr="' + t.id + '"><div class="what"><b>' + t.name + '</b><small>' + t.n + ' ' + unitOf(t, t.n) + '</small><span>' +
        (sent ? 'Sent today. Next trade tomorrow.' : '1 trade a day for this game') + '</span>' +
        (wait ? '<em>Waiting: ' + wait + ' ' + unitOf(t, wait) + '. Open ' + t.name + ' to collect.</em>' : '') + '</div>' +
        '<button class="btn" type="button" data-trade="' + t.id + '"' + (sent || s.pips < price ? ' disabled' : '') +
        ' aria-label="' + (sent ? t.name + ': sent today' : 'Trade ' + P.fmt(price) + ' pips for ' + t.n + ' ' + unitOf(t, t.n) + ' in ' + t.name) + '">' +
        (sent ? 'Sent' : P.fmt(price)) + '</button></div>';
    }).join('');
    var n = P.tradesToday(s, day), ht = $('ht-trade');
    if (ht) ht.textContent = 'Trade: pips buy a small gift in another game: ' + P.TRADES.map(function (t) { return t.n + ' ' + unitOf(t, t.n) + ' in ' + t.name; }).join(', ') +
      '. The first trade of the day costs ' + P.fmt(P.TRADE_PRICE) + '; each more trade that day costs ' + P.TRADE_STEP + ' times the one before. Each game takes 1 trade a day; the gift waits until you open that game.';
    trNote.textContent = 'Today\u2019s trade ' + (n + 1) + ' costs ' + P.fmt(price) + '; each trade today costs ' + P.TRADE_STEP + ' times the one before. ' +
      'Each game takes 1 trade a day; a gift waits until you open that game.';
  }
  function refreshTrade() {
    var day = M.today();
    tradeEl.querySelectorAll('button[data-trade]').forEach(function (b) { b.disabled = !P.canTrade(s, b.dataset.trade, day); });
  }
  function doTrade(id) {
    if (s.paused || panelKind) return;
    var t = P.trade(s, id, M.today());
    if (!t) return;
    save();                                  // the trade is paid and marked first, so it is never paid twice
    var st = store(), ok = st && M.send(st, t.id, t.n);
    drawTop(); refreshShop(); drawTrade();
    emit('trade', t);
    msgEl.innerHTML = ok ? 'Sent <b>' + t.n + ' ' + t.unit + '</b> to ' + t.name + '.' : 'Could not send: storage is full.';
    live.textContent = ok ? 'Sent ' + t.n + ' ' + t.unit + ' to ' + t.name + '. Open ' + t.name + ' to collect.' : 'Could not send.';
  }
  tradeEl.addEventListener('click', function (e) { var b = e.target.closest('button[data-trade]'); if (b && !b.disabled) doTrade(b.dataset.trade); });
  function drawGoals() {
    goalList.innerHTML = P.GOALS.map(function (g) {
      var d = s.goals.indexOf(g.id) >= 0;
      return '<li class="' + (d ? 'done' : '') + '">' + g.name + (g.hint ? ' <span class="muted">(' + g.hint + ')</span>' : '') + (d ? '<span class="sr-only"> (done)</span>' : '') + '</li>';
    }).join('');
    goalsSum.textContent = s.goals.length + ' of ' + P.GOALS.length + ' \u00b7 +' + P.GOAL_PCT + '% each';
  }
  // The countdown ring to the next harvest: one CSS animation a minute (started at the right point), no timer of its own.
  function drawAuto() {
    autoEl.hidden = !s.lv.auto;
    if (!s.lv.auto) return;
    var n = P.harvestRolls(s);
    autoText.textContent = 'Harvest: ' + (Math.round(n * 10) / 10) + ' rolls each minute';
    var ring = autoFill.parentNode;
    ring.hidden = mq.matches;
    if (mq.matches) return;
    var done = Math.min(P.HARVEST_MS, Math.max(0, Date.now() - s.at));
    autoFill.style.animation = 'none';
    void autoFill.getBoundingClientRect();
    autoFill.style.animation = '';
    autoFill.style.animationDelay = (-done) + 'ms';
    autoFill.style.animationPlayState = s.paused ? 'paused' : 'running';
    ring.dataset.left = String(Math.ceil((P.HARVEST_MS - done) / 1000));
  }
  function drawAll() { drawTop(); drawField(); drawShop(); drawReplant(); drawTrade(); drawGoals(); drawAuto(); setPause(); drawTend(); emit('draw'); }
  function setPause() {
    pauseBtn.setAttribute('aria-pressed', s.paused ? 'true' : 'false');
    pauseBtn.setAttribute('aria-label', s.paused ? 'Resume' : 'Pause');
    pauseBtn.innerHTML = s.paused ? PLAY_ICON : PAUSE_ICON;
    rollBtn.disabled = s.paused || panelKind != null;
  }
  // The Tend button: which plot it works on next (or that all are resting).
  function drawTend() {
    var i = P.nextChore(s, Date.now()), six = i < 0 && allSix();
    rollBtn.textContent = i < 0 ? (six ? 'All 6s locked' : 'Cans filling') : 'Tend';
    rollBtn.setAttribute('aria-label', i < 0 ? (six ? 'Every plot is a locked 6 till the harvest' : 'Every can is filling') : 'Tend plot ' + (i + 1));
  }
  // v1.209.0: every plot is a locked 6 (no chore can run till the harvest).
  function allSix() { for (var i = 0; i < P.nDice(s); i++) if (!P.locked(s, i)) return false; return true; }
  function lockSay() {
    var ms = P.HARVEST_MS - Math.max(0, Date.now() - s.at), t = Math.max(1, Math.ceil(ms / 1000));
    return 'Locked 6: chores skip it till the harvest (' + t + ' s).';
  }

  // ---- the panel: paused, welcome back, replant ask ----
  function showPanel(kind, title, text, go, no) {
    panelKind = kind;
    pnTitle.textContent = title; pnText.textContent = text; goBtn.textContent = go;
    noBtn.hidden = !no; if (no) noBtn.textContent = no;
    panel.hidden = false;
    rollBtn.disabled = true; rpBtn.disabled = true;
    live.textContent = title + '. ' + text;
    goBtn.focus({ preventScroll: true });
  }
  function hidePanel() { panelKind = null; panel.hidden = true; setPause(); drawReplant(); }
  goBtn.addEventListener('click', function () {
    var k = panelKind;
    hidePanel();
    if (k === 'away') emit('collect');
    if (k === 'paused') resume();
    else if (k === 'replant') doReplant();
  });
  noBtn.addEventListener('click', function () { hidePanel(); });

  // ---- play ----
  function say(r) {
    var bits = [];
    if (r.harvest) {
      if (r.twins.length) bits.push(s.lv.pair >= 2 && r.top >= 3 ? 'best: three of a kind' : 'best: a pair');
      if (r.lucky.length) bits.push('lucky 6');
      msgEl.innerHTML = 'Harvest: +<b>' + P.fmt(r.pay) + '</b> pips \u00b7 ' + r.n + ' rolls' + (r.tended ? ' \u00b7 ' + r.tended + ' tended' : '') +
        (r.kept ? ' \u00b7 ' + r.kept + ' kept 6' + (r.kept > 1 ? 's' : '') : '') +
        (bits.length ? ' \u00b7 ' + bits.join(', ') : '');
      return;
    }
    if (r.lucky.indexOf(r.chore) >= 0) bits.push('lucky 6');
    if (r.twins.indexOf(r.chore) >= 0) bits.push('pair');
    msgEl.innerHTML = (r.kept ? 'Kept 6! ' : s.lv.auto ? 'Tended: ' : 'Rolled: ') + '+<b>' + P.fmt(r.pay) + '</b> pips' + (bits.length ? ' \u00b7 ' + bits.join(', ') : '') +
      (r.kept ? ' \u00b7 a 6 in the first ' + P.KEEP_ROLLS + ' harvest rolls' : '');
  }
  function goalsGot(got) {
    if (!got || !got.length) return;
    drawGoals(); drawTop();
    var t = got.map(function (g) { return g.name; }).join(', ');
    live.textContent = 'Goal done: ' + t + '. Bonus +' + P.bonus(s) + '%.';
    msgEl.innerHTML = 'Goal done: <b>' + t + '</b> \u00b7 +' + P.GOAL_PCT + '%';
    if (window.FX && FX.vibrate) FX.vibrate(20);
  }
  // After a chore or a harvest: tell the parts, draw, save.
  function after(r, how, plot) {
    last = r;
    emit('roll', r);
    drawField(how, plot); drawTop(); refreshShop(); refreshTrade(); drawReplant(); drawTend();
    say(r);
    goalsGot(r.got);
    field.dataset.rolls = String(s.rolls);
    save();
    return r;
  }
  function harvestNow() { var h = P.harvest(s); after(h, 'wave'); drawAuto(); return h; }
  // A chore on plot i (i < 0: the next ready plot). A resting plot says how long it still rests.
  function chore(i) {
    if (s.paused || panelKind) return;
    var t = Date.now();
    if (t - lastTap < ROLL_REST) return;
    if (i < 0) i = P.nextChore(s, t);
    if (i < 0 || i >= P.nDice(s)) { if (i < 0) msgEl.textContent = allSix() ? 'Every plot is a locked 6. The harvest frees them.' : 'Every can is filling. Wait a few seconds.'; return; }
    if (P.locked(s, i)) { msgEl.textContent = lockSay(); return; }
    if (!P.choreReady(s, i, t)) { msgEl.textContent = 'Wait ' + Math.ceil((s.cd[i] - t) / 1000) + ' s: the can is filling.'; return; }
    lastTap = t;
    after(P.chore(s, i, t), 'chore', i);
  }
  function buy(id) {
    if (s.paused || panelKind) return;
    var r = P.buy(s, id, Date.now());
    if (!r) return;
    if (id === 'dice') last = null;
    emit('buy', id);
    drawAll();
    msgEl.textContent = P.UPGRADES.filter(function (u) { return u.id === id; })[0].name + ': ' + P.says(id, s.lv[id]) + '.';
    goalsGot(r.got);
    save();
    var b = shopEl.querySelector('button[data-buy="' + id + '"]');
    if (b && !b.disabled) b.focus({ preventScroll: true });
  }

  // The harvest while the page is open: one a minute, rolled for real; a gap of 2 minutes or more is paid as time away.
  var tendAt = 0;
  function tick() {
    if (s.paused || document.visibilityState === 'hidden') return;
    var now = Date.now();
    if (now - tendAt >= 1000) { tendAt = now; drawTend(); }
    if (!s.lv.auto) return;
    if (now - s.at >= P.HARVEST_MS * 2) { catchUp(false); return; }
    if (now - s.at >= P.HARVEST_MS) { s.at += P.HARVEST_MS; harvestNow(); }
  }
  // One light timer: the auto-roller, then the parts (events count only open, visible, unpaused time; at most 1 s a beat).
  function beat() {
    var now = Date.now(), dt = lastLoop ? Math.min(1000, Math.max(0, now - lastLoop)) : 0;
    lastLoop = now;
    tick();
    if (s.paused || panelKind || document.visibilityState === 'hidden') return;
    var d = today();
    if (P.quests.rollover(s, d)) { setWeather(); drawAll(); save(); }
    emit('tick', dt);
  }
  function start() { if (!timer) { lastLoop = Date.now(); timer = setInterval(beat, 250); } }
  function stop() { if (timer) { clearInterval(timer); timer = null; } }

  // Pay the time away (opening the page, or coming back to it). Shows Welcome back after a minute or more.
  function catchUp(open) {
    if (s.paused) return;
    setWeather();
    P.quests.rollover(s, today());
    var had = s.goals.length, r = P.away(s, Date.now());
    var got = P.GOALS.filter(function (g) { return s.goals.indexOf(g.id) >= 0; }).slice(had);
    var extra = emit('away', r, open);
    drawAll();
    save();
    if (r.ms >= SHOW_AWAY && s.life > 0 && !panelKind) {
      showPanel('away', 'Welcome back', 'You were away ' + P.dur(r.ms) + (r.capped ? ' (' + P.dur(r.cap) + ' at most)' : '') + '. ' +
        (s.lv.auto ? r.harvests.toLocaleString() + ' harvests came in (' + r.rolls.toLocaleString() + ' rolls): +' + P.fmt(r.gain) + ' pips.' : 'Buy Harvest size to earn while you are away.') +
        (extra.length ? ' ' + extra.join(' ') : ''), 'Collect');
    } else {
      if (r.gain > 0) msgEl.innerHTML = 'While you were away: +<b>' + P.fmt(r.gain) + '</b> pips';
      emit('collect');
    }
    if (got.length) goalsGot(got);
    if (open && !r.ms && !s.life) msgEl.textContent = 'Tap a plot to roll its die.';
  }

  function pause() {
    if (s.paused) return;
    tick();
    s.paused = true;
    stop();
    save();
    drawAuto(); setPause();
    showPanel('paused', 'Resting', 'Your farm rests. Nothing grows while it rests.', 'Resume');
  }
  function resume() {
    if (!s.paused) return;
    s.paused = false;
    s.at = Date.now();
    save();
    if (panelKind === 'paused') hidePanel();
    setPause(); drawAuto(); drawReplant();
    start();
  }

  function askReplant() {
    var v = P.seeds.preview(s), k = v.k;
    if (k < 1 || s.paused || panelKind) return;
    var was = P.bonus(s), now = was + v.fit * P.SEED_PCT;
    showPanel('replant', 'Replant?', 'Start a new field with one die and no upgrades. ' +
      (v.fit ? 'You get ' + seedWord(v.fit) + (v.extra ? ' (' + v.extra + ' more do not fit: Gold seed progress)' : '') : 'The bag is full: ' + k + ' extra seeds go to Gold seeds' + (v.gold ? ' (+' + v.gold + ')' : '')) +
      '. You keep goals, guards and Gold seeds: bonus +' + was + '% \u2192 +' + now + '%.', 'Replant', 'Keep growing');
  }
  function doReplant() {
    var r = P.replant(s, Date.now());
    if (!r) return;
    Stats.record('pipfarm', { result: 'end', score: Math.floor(r.field), level: 'all', extra: { seeds: r.seeds } });
    s = r.s; last = null;
    emit('replant', r);
    drawAll();
    msgEl.innerHTML = 'Replanted: +<b>' + r.fit + '</b> ' + (r.fit === 1 ? 'seed' : 'seeds') + (r.gold ? ', +<b>' + r.gold + '</b> Gold' : '') + '. Bonus +' + P.bonus(s) + '%.';
    live.textContent = msgEl.textContent;
    save();
  }

  // ---- input ----
  function plotOf(el) { var p = el && el.closest ? el.closest('.plot') : null; return p ? Array.prototype.indexOf.call(field.children, p) : -1; }
  field.addEventListener('pointerdown', function (e) {
    if (e.button !== 0) return;
    e.preventDefault();
    var i = plotOf(e.target);
    if (P.ui.plotTap && !s.paused && !panelKind && P.ui.plotTap(i)) return;
    if (i >= 0) chore(i);
  });
  field.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); chore(-1); } });
  rollBtn.addEventListener('click', function () { chore(-1); });
  pauseBtn.addEventListener('click', function () { if (s.paused) resume(); else pause(); });
  shopEl.addEventListener('click', function (e) { var b = e.target.closest('button[data-buy]'); if (b) buy(b.dataset.buy); });
  rpBtn.addEventListener('click', askReplant);
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target && e.target.tagName) || '';
    if (e.key === ' ' && !/^(BUTTON|SUMMARY|A|INPUT)$/.test(tag)) { e.preventDefault(); chore(-1); }
    else if (e.key === 'p' || e.key === 'P') { if (s.paused) resume(); else pause(); }
    else if (e.key === 'Escape') { if (s.paused) resume(); else if (panelKind) hidePanel(); }
  });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') { stop(); emit('hide'); save(); }
    else { catchUp(false); if (!s.paused) start(); }
  });
  document.addEventListener('og:exit', function () { stop(); emit('hide'); save(); });
  if (mq.addEventListener) mq.addEventListener('change', drawAuto);

  function say2(html, words) { msgEl.innerHTML = html; live.textContent = words || msgEl.textContent; }
  P.ui = { get s() { return s; }, get panel() { return panelKind; }, tick: tick, beat: beat, save: save, on: on, emit: emit, today: today,
    drawAll: drawAll, chore: chore, harvestNow: harvestNow, drawTop: drawTop, drawField: drawField, drawShop: drawShop, refreshShop: refreshShop, drawReplant: drawReplant, drawTrade: drawTrade,
    drawGoals: drawGoals, goalsGot: goalsGot, say: say2, plotTap: null, get reduced() { return mq.matches; } };

  // Start once every part has hooked in (the part scripts come after this one; DOMContentLoaded waits for them).
  function boot() {
    load();
    setWeather();
    drawAll();
    if (s.paused) showPanel('paused', 'Resting', 'Your farm rests. Nothing grows while it rests.', 'Resume');
    else { catchUp(true); start(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
